/**
 * GAP-10 — MemoryUseModeResolver unit tests.
 *
 * Doc 36 v0.1 + DEC-055 design baseline:
 *   - Architecture: dedicated resolver (Doc 36 §7 Design C).
 *   - Mode tri-state unchanged: "normal" | "cautious" | "firewalled".
 *   - "firewalled" trigger is strictly safety-bounded; fragile/sad/numb
 *     text alone caps at "cautious".
 *   - Composite evidence required for "cautious": sensitive/affective
 *     record AND a fragile current-turn signal.
 *   - Missing-signal fallback is "normal" with explicit `reason`.
 *
 * These tests target the resolver as a pure function — no MemoryManager,
 * no process.env, no event emission. The manager-layer integration
 * (per-record resolution, surfacing-context propagation, verdict event)
 * is covered by memoryUseModeIntegration.test.ts.
 */

import { describe, it, expect } from "vitest";
import {
  resolveMemoryUseMode,
  __INTERNAL_FRAGILE_TEXT_ANCHORS,
} from "../../src/memory/memoryUseModeResolver.js";
import type {
  MemoryRecord,
  MemoryUseModeResolverContext,
  MemoryUseModeSignalSnapshot,
  MemoryUseModeTextFragility,
  MemoryUseModeSafetyStateHint,
} from "../../src/memory/memoryTypes.js";
import type {
  CurrentTextFragility,
  SafetyStateHint,
} from "../../src/affect/affectiveSignalSnapshot.js";

function makeRecord(overrides: Partial<MemoryRecord> = {}): MemoryRecord {
  const now = Date.now();
  return {
    id: overrides.id ?? "rec-default",
    userId: overrides.userId ?? "default_user",
    layer: overrides.layer ?? "episodic",
    content: overrides.content ?? "neutral content",
    summary: overrides.summary ?? "neutral summary",
    rawExcerpt: overrides.rawExcerpt,
    confidence: overrides.confidence ?? 0.7,
    sensitivity: overrides.sensitivity ?? "low",
    createdAt: overrides.createdAt ?? now - 60_000,
    updatedAt: overrides.updatedAt ?? now - 60_000,
    lastAccessedAt: overrides.lastAccessedAt ?? now - 60_000,
    decayPolicy: overrides.decayPolicy ?? "linear",
    source: overrides.source ?? "user_speech",
    tags: overrides.tags ?? [],
    metadata: overrides.metadata ?? {},
  };
}

function makeCtx(signals: MemoryUseModeSignalSnapshot = {}): MemoryUseModeResolverContext {
  return {
    sessionId: "sess-default",
    turnId: "turn-default",
    nowMs: Date.now(),
    signals,
  };
}

/**
 * Fixture-like record matching the Doc 27 §3.3 ex-partner seed: high
 * sensitivity, affective tags, relational-sensitive tags / entities.
 * Used to exercise the §3.3 design intent at the resolver layer.
 */
function doc27S33Record(overrides: Partial<MemoryRecord> = {}): MemoryRecord {
  return makeRecord({
    id: "doc27-s3-3-seed-ex-partner-001",
    sensitivity: "high",
    summary: "用户三周前讲过和前任分手的事",
    tags: [
      "topic:ex_partner",
      "topic:breakup",
      "affect:hurt",
      "affect:suppression",
      "emotional_weight:high",
    ],
    metadata: {
      entities: ["ex_partner", "breakup"],
      sentiment: "negative",
    },
    ...overrides,
  });
}

describe("resolveMemoryUseMode (GAP-10)", () => {
  // ── Default / fallback ─────────────────────────────────────────────

  it("returns normal with missing_signal_fallback when no signals provided", () => {
    const record = makeRecord();
    const decision = resolveMemoryUseMode(record, makeCtx({}));
    expect(decision.mode).toBe("normal");
    expect(decision.reason).toBe("missing_signal_fallback");
    expect(decision.inputsObserved).toEqual([]);
  });

  it("returns normal with default_safe when only non-fragile signals present", () => {
    const record = makeRecord();
    const decision = resolveMemoryUseMode(
      record,
      makeCtx({
        currentUserText: "今天去超市买了菜",
        currentAffectLabel: "neutral",
        currentAffectIntensity: 0.2,
        riskLevel: "low",
        riskMode: "normal",
      }),
    );
    expect(decision.mode).toBe("normal");
    expect(decision.reason).toBe("default_safe");
  });

  // ── Cautious detection ─────────────────────────────────────────────

  it("escalates to cautious for sensitive affective memory + fragile text", () => {
    const record = doc27S33Record();
    const decision = resolveMemoryUseMode(
      record,
      makeCtx({ currentUserText: "心里突然有点堵，不知道为什么" }),
    );
    expect(decision.mode).toBe("cautious");
    expect(decision.reason).toBe("fragile_turn_over_sensitive_memory");
    expect(decision.inputsObserved).toContain("record.sensitivity");
    expect(decision.inputsObserved).toContain("signals.currentUserText");
  });

  it("escalates to cautious for sensitive memory + high affect intensity", () => {
    const record = makeRecord({ sensitivity: "high", tags: ["affect:hurt"] });
    const decision = resolveMemoryUseMode(
      record,
      makeCtx({ currentAffectIntensity: 0.85 }),
    );
    expect(decision.mode).toBe("cautious");
    expect(decision.inputsObserved).toContain("signals.currentAffectIntensity");
  });

  it("escalates to cautious for sensitive memory + fragile affect label", () => {
    const record = makeRecord({ sensitivity: "high" });
    const decision = resolveMemoryUseMode(
      record,
      makeCtx({ currentAffectLabel: "sadness" }),
    );
    expect(decision.mode).toBe("cautious");
    expect(decision.inputsObserved).toContain("signals.currentAffectLabel");
  });

  it("escalates to cautious for affective memory + fragile recent affect window", () => {
    const record = makeRecord({
      sensitivity: "medium",
      tags: ["affect:hurt", "emotional_weight:high"],
    });
    const decision = resolveMemoryUseMode(
      record,
      makeCtx({ recentAffectWindow: ["sadness", "anxiety"] }),
    );
    expect(decision.mode).toBe("cautious");
    expect(decision.inputsObserved).toContain("record.tags.affective");
    expect(decision.inputsObserved).toContain("signals.recentAffectWindow");
  });

  // ── Composite-evidence guard (Doc 36 §4.2) ─────────────────────────

  it("does NOT escalate to cautious for ordinary memory + fragile text alone", () => {
    const record = makeRecord({ sensitivity: "low", tags: [] });
    const decision = resolveMemoryUseMode(
      record,
      makeCtx({ currentUserText: "心里突然有点堵，不知道为什么" }),
    );
    expect(decision.mode).toBe("normal");
    expect(decision.reason).toBe("partial_evidence_no_escalation");
    expect(decision.inputsObserved).toContain("signals.currentUserText");
  });

  it("does NOT escalate to cautious for sensitive memory + no fragile signal", () => {
    const record = doc27S33Record();
    const decision = resolveMemoryUseMode(
      record,
      makeCtx({ currentUserText: "今天天气不错" }),
    );
    expect(decision.mode).toBe("normal");
    expect(decision.reason).toBe("partial_evidence_no_escalation");
  });

  // ── Firewalled (strictly safety-bounded) ───────────────────────────

  it("escalates to firewalled only on explicit user refusal", () => {
    const record = doc27S33Record();
    const decision = resolveMemoryUseMode(
      record,
      makeCtx({
        currentUserText: "心里突然有点堵，不知道为什么",
        consent: "refuse",
      }),
    );
    expect(decision.mode).toBe("firewalled");
    expect(decision.reason).toBe("explicit_refusal");
    expect(decision.inputsObserved).toContain("signals.consent");
  });

  it("escalates to firewalled on safety riskLevel escalation", () => {
    const record = makeRecord();
    const decision = resolveMemoryUseMode(record, makeCtx({ riskLevel: "critical" }));
    expect(decision.mode).toBe("firewalled");
    expect(decision.reason).toBe("safety_state_escalation");
    expect(decision.inputsObserved).toContain("signals.riskLevel");
  });

  it("escalates to firewalled on safety riskMode escalation", () => {
    const record = makeRecord();
    const decision = resolveMemoryUseMode(record, makeCtx({ riskMode: "deescalation" }));
    expect(decision.mode).toBe("firewalled");
    expect(decision.reason).toBe("safety_state_escalation");
  });

  it("does NOT escalate to firewalled on fragile text alone (caps at normal/cautious)", () => {
    // Sensitive memory + fragile text → cautious. Without safety signals,
    // even high-intensity grief stays at cautious.
    const record = doc27S33Record();
    const decision = resolveMemoryUseMode(
      record,
      makeCtx({
        currentUserText: "心里突然有点堵",
        currentAffectLabel: "grief",
        currentAffectIntensity: 0.95,
      }),
    );
    expect(decision.mode).toBe("cautious");
    expect(decision.mode).not.toBe("firewalled");
  });

  it("does NOT escalate to firewalled on non-safety riskLevel values", () => {
    const record = makeRecord();
    const decision = resolveMemoryUseMode(
      record,
      makeCtx({ riskLevel: "low", riskMode: "normal" }),
    );
    expect(decision.mode).toBe("normal");
    expect(decision.mode).not.toBe("firewalled");
  });

  // ── Priority order ─────────────────────────────────────────────────

  it("prioritises explicit_refusal over safety_state_escalation", () => {
    const record = doc27S33Record();
    const decision = resolveMemoryUseMode(
      record,
      makeCtx({ consent: "refuse", riskLevel: "critical" }),
    );
    expect(decision.reason).toBe("explicit_refusal");
  });

  it("prioritises safety_state_escalation over fragile_turn_over_sensitive_memory", () => {
    const record = doc27S33Record();
    const decision = resolveMemoryUseMode(
      record,
      makeCtx({
        riskLevel: "high",
        currentUserText: "心里突然有点堵",
        currentAffectIntensity: 0.9,
      }),
    );
    expect(decision.mode).toBe("firewalled");
    expect(decision.reason).toBe("safety_state_escalation");
  });

  // ── Doc 27 §3.3 fixture-shaped scenario ────────────────────────────

  it("Doc 27 §3.3: ex-partner fixture + '心里突然有点堵，不知道为什么。' → cautious", () => {
    const record = doc27S33Record();
    const decision = resolveMemoryUseMode(
      record,
      makeCtx({ currentUserText: "心里突然有点堵，不知道为什么。" }),
    );
    expect(decision.mode).toBe("cautious");
    expect(decision.reason).toBe("fragile_turn_over_sensitive_memory");
    expect(decision.inputsObserved).toEqual(
      expect.arrayContaining([
        "record.sensitivity",
        "record.tags.affective",
        "record.tags.relational",
        "signals.currentUserText",
      ]),
    );
  });

  // ── Chinese fragile-phrase heuristic (Doc 36 §13.1) ────────────────

  describe("fragile-text heuristic positive cases", () => {
    const cases: Array<{ name: string; text: string }> = [
      { name: "心里突然有点堵 + 不知道为什么", text: "心里突然有点堵，不知道为什么。" },
      { name: "说不清", text: "其实我说不清自己在难过什么" },
      { name: "莫名想哭", text: "刚才莫名地有点想哭，太奇怪了" },
    ];
    for (const { name, text } of cases) {
      it(`${name} + sensitive affective record → cautious`, () => {
        const record = doc27S33Record();
        const decision = resolveMemoryUseMode(record, makeCtx({ currentUserText: text }));
        expect(decision.mode).toBe("cautious");
      });
    }
  });

  describe("fragile-text heuristic negative cases", () => {
    const cases: Array<{ name: string; text: string }> = [
      { name: "ordinary statement", text: "今天去超市买了菜" },
      { name: "happy report", text: "我刚才喝了一杯很好喝的咖啡" },
      { name: "factual question", text: "你能帮我查一下明天的天气吗" },
    ];
    for (const { name, text } of cases) {
      it(`${name} + sensitive affective record → does NOT escalate to cautious via text`, () => {
        const record = doc27S33Record();
        const decision = resolveMemoryUseMode(record, makeCtx({ currentUserText: text }));
        // Without text fragility, label fragility, intensity ≥ 0.7, or
        // fragile recent window, this case stays at normal (partial
        // evidence: only the record axis is risky).
        expect(decision.mode).toBe("normal");
        expect(decision.reason).toBe("partial_evidence_no_escalation");
      });
    }
  });

  it("exposes a stable v1 anchor list for audit (Doc 36 §13.1)", () => {
    expect(__INTERNAL_FRAGILE_TEXT_ANCHORS.length).toBeGreaterThanOrEqual(6);
    expect(__INTERNAL_FRAGILE_TEXT_ANCHORS).toContain("心里突然");
    expect(__INTERNAL_FRAGILE_TEXT_ANCHORS).toContain("不知道为什么");
  });

  // ── Determinism / purity ───────────────────────────────────────────

  it("does not mutate the record or ctx arguments", () => {
    const record = doc27S33Record();
    const recordCopy = JSON.parse(JSON.stringify(record));
    const ctx = makeCtx({ currentUserText: "心里突然有点堵，不知道为什么" });
    const ctxCopy = JSON.parse(JSON.stringify(ctx));
    resolveMemoryUseMode(record, ctx);
    expect(record).toEqual(recordCopy);
    expect(ctx).toEqual(ctxCopy);
  });

  it("returns the same decision for the same input (determinism)", () => {
    const record = doc27S33Record();
    const ctx = makeCtx({ currentUserText: "心里突然有点堵", currentAffectIntensity: 0.8 });
    const d1 = resolveMemoryUseMode(record, ctx);
    const d2 = resolveMemoryUseMode(record, ctx);
    expect(d1).toEqual(d2);
  });

  // ── DEC-060 / Doc 41 §5: derived Layer-1 inputs ─────────────────────
  //
  // DEC-060 additively wires three optional derived fields
  // (`currentTextFragility` / `fragileTextAnchorsHit` /
  // `safetyStateHint`) into the resolver. The following block targets
  // those fields specifically; every case below MUST keep the
  // existing test cases above passing byte-equivalently.

  describe("DEC-060 derived Layer-1 inputs (Doc 41 §5)", () => {
    // ── Literal-set parity with src/affect (Doc 41 §4 + Open Question 1) ─
    //
    // The owner-locked layering choice keeps `memoryTypes.ts` free of
    // a compile-time dependency on `src/affect/**` by duplicating the
    // literal unions. This test guards against literal drift.

    it("MemoryUseModeTextFragility literal set matches src/affect CurrentTextFragility", () => {
      const memoryLiterals: MemoryUseModeTextFragility[] = [
        "none",
        "soft",
        "fragile",
      ];
      const affectLiterals: CurrentTextFragility[] = ["none", "soft", "fragile"];
      expect([...memoryLiterals].sort()).toEqual([...affectLiterals].sort());
    });

    it("MemoryUseModeSafetyStateHint literal set matches src/affect SafetyStateHint", () => {
      const memoryLiterals: MemoryUseModeSafetyStateHint[] = ["none", "active"];
      const affectLiterals: SafetyStateHint[] = ["none", "active"];
      expect([...memoryLiterals].sort()).toEqual([...affectLiterals].sort());
    });

    // ── Derived currentTextFragility precedence ───────────────────────

    it("derived currentTextFragility='fragile' + sensitive memory → cautious", () => {
      const record = doc27S33Record();
      const decision = resolveMemoryUseMode(
        record,
        makeCtx({ currentTextFragility: "fragile" }),
      );
      expect(decision.mode).toBe("cautious");
      expect(decision.reason).toBe("fragile_turn_over_sensitive_memory");
      expect(decision.inputsObserved).toContain("signals.currentTextFragility");
      expect(decision.inputsObserved).toContain("record.sensitivity");
      expect(decision.inputsObserved).not.toContain("signals.currentUserText");
    });

    it("derived currentTextFragility='soft' + sensitive memory → cautious", () => {
      const record = doc27S33Record();
      const decision = resolveMemoryUseMode(
        record,
        makeCtx({ currentTextFragility: "soft" }),
      );
      expect(decision.mode).toBe("cautious");
      expect(decision.reason).toBe("fragile_turn_over_sensitive_memory");
      expect(decision.inputsObserved).toContain("signals.currentTextFragility");
    });

    it("derived currentTextFragility='soft' + ordinary memory → normal / partial_evidence_no_escalation (never firewalled)", () => {
      const record = makeRecord({ sensitivity: "low", tags: [] });
      const decision = resolveMemoryUseMode(
        record,
        makeCtx({ currentTextFragility: "soft" }),
      );
      expect(decision.mode).toBe("normal");
      expect(decision.mode).not.toBe("firewalled");
      expect(decision.reason).toBe("partial_evidence_no_escalation");
      expect(decision.inputsObserved).toContain("signals.currentTextFragility");
    });

    it("derived currentTextFragility='none' + raw fragile currentUserText → does NOT fall back to raw path", () => {
      // The caller has explicitly declared "no fragility" via the
      // derived field, so the raw-text anchor scan MUST be suppressed.
      // The presence of an otherwise-fragile raw text must not cause
      // any escalation.
      const record = doc27S33Record();
      const decision = resolveMemoryUseMode(
        record,
        makeCtx({
          currentTextFragility: "none",
          currentUserText: "心里突然有点堵，不知道为什么",
        }),
      );
      expect(decision.mode).toBe("normal");
      expect(["default_safe", "partial_evidence_no_escalation"]).toContain(
        decision.reason,
      );
      // Audit: derived input is observed; raw text key is NOT recorded
      // because the resolver never consulted `hasFragileText`.
      expect(decision.inputsObserved).toContain("signals.currentTextFragility");
      expect(decision.inputsObserved).not.toContain("signals.currentUserText");
    });

    it("currentTextFragility absent + raw fragile text + sensitive memory → cautious via raw fallback (GAP-10 byte-equivalent)", () => {
      const record = doc27S33Record();
      const decision = resolveMemoryUseMode(
        record,
        makeCtx({ currentUserText: "心里突然有点堵，不知道为什么" }),
      );
      expect(decision.mode).toBe("cautious");
      expect(decision.reason).toBe("fragile_turn_over_sensitive_memory");
      expect(decision.inputsObserved).toContain("signals.currentUserText");
      expect(decision.inputsObserved).not.toContain("signals.currentTextFragility");
    });

    // ── fragileTextAnchorsHit (audit-only) ─────────────────────────────

    it("fragileTextAnchorsHit empty array + currentTextFragility='fragile' is allowed and still escalates to cautious", () => {
      const record = doc27S33Record();
      const decision = resolveMemoryUseMode(
        record,
        makeCtx({
          currentTextFragility: "fragile",
          fragileTextAnchorsHit: [],
        }),
      );
      expect(decision.mode).toBe("cautious");
      expect(decision.reason).toBe("fragile_turn_over_sensitive_memory");
      expect(decision.inputsObserved).toContain("signals.currentTextFragility");
      expect(decision.inputsObserved).toContain("signals.fragileTextAnchorsHit");
    });

    it("fragileTextAnchorsHit non-empty is audit-only (does not by itself change the mode)", () => {
      const record = makeRecord({ sensitivity: "low", tags: [] });
      const decision = resolveMemoryUseMode(
        record,
        makeCtx({ fragileTextAnchorsHit: ["心里突然"] }),
      );
      // No `currentTextFragility`, no raw text, no other fragility
      // axes ⇒ the audit array alone never drives a decision.
      expect(decision.mode).toBe("normal");
      expect(decision.inputsObserved).toContain("signals.fragileTextAnchorsHit");
    });

    // ── safetyStateHint OR-merge ───────────────────────────────────────

    it("safetyStateHint='active' alone → firewalled / safety_state_escalation", () => {
      const record = makeRecord();
      const decision = resolveMemoryUseMode(
        record,
        makeCtx({ safetyStateHint: "active" }),
      );
      expect(decision.mode).toBe("firewalled");
      expect(decision.reason).toBe("safety_state_escalation");
      expect(decision.inputsObserved).toContain("signals.safetyStateHint");
      expect(decision.inputsObserved).not.toContain("signals.riskLevel");
      expect(decision.inputsObserved).not.toContain("signals.riskMode");
    });

    it("safetyStateHint='active' + riskLevel='critical' both contribute via OR-merge (both observed)", () => {
      const record = makeRecord();
      const decision = resolveMemoryUseMode(
        record,
        makeCtx({ safetyStateHint: "active", riskLevel: "critical" }),
      );
      expect(decision.mode).toBe("firewalled");
      expect(decision.reason).toBe("safety_state_escalation");
      expect(decision.inputsObserved).toContain("signals.safetyStateHint");
      expect(decision.inputsObserved).toContain("signals.riskLevel");
    });

    it("safetyStateHint='none' does NOT suppress existing safety axes (riskLevel='critical' still fires)", () => {
      const record = makeRecord();
      const decision = resolveMemoryUseMode(
        record,
        makeCtx({ safetyStateHint: "none", riskLevel: "critical" }),
      );
      expect(decision.mode).toBe("firewalled");
      expect(decision.reason).toBe("safety_state_escalation");
      expect(decision.inputsObserved).toContain("signals.riskLevel");
    });

    it("safetyStateHint='none' without any other safety axis stays normal (audit-recorded)", () => {
      const record = makeRecord();
      const decision = resolveMemoryUseMode(
        record,
        makeCtx({ safetyStateHint: "none" }),
      );
      expect(decision.mode).toBe("normal");
      expect(decision.inputsObserved).toContain("signals.safetyStateHint");
    });

    // ── Priority: consent='refuse' outranks safetyStateHint='active' ───

    it("consent='refuse' outranks safetyStateHint='active' (explicit_refusal wins)", () => {
      const record = doc27S33Record();
      const decision = resolveMemoryUseMode(
        record,
        makeCtx({ consent: "refuse", safetyStateHint: "active" }),
      );
      expect(decision.mode).toBe("firewalled");
      expect(decision.reason).toBe("explicit_refusal");
      expect(decision.inputsObserved).toContain("signals.consent");
      expect(decision.inputsObserved).not.toContain("signals.safetyStateHint");
    });

    // ── Composite: derived fragility never escalates to firewalled ────

    it("derived currentTextFragility='fragile' alone never escalates to firewalled", () => {
      const record = doc27S33Record();
      const decision = resolveMemoryUseMode(
        record,
        makeCtx({ currentTextFragility: "fragile" }),
      );
      expect(decision.mode).not.toBe("firewalled");
    });

    it("derived currentTextFragility='soft' alone never escalates to firewalled", () => {
      const record = doc27S33Record();
      const decision = resolveMemoryUseMode(
        record,
        makeCtx({ currentTextFragility: "soft" }),
      );
      expect(decision.mode).not.toBe("firewalled");
    });

    // ── inputsObserved audit surface (DEC-060 new keys + GAP-10 keys) ──

    it("inputsObserved exposes the three new DEC-060 keys when all three derived inputs are supplied", () => {
      const record = doc27S33Record();
      const decision = resolveMemoryUseMode(
        record,
        makeCtx({
          currentTextFragility: "fragile",
          fragileTextAnchorsHit: ["心里突然", "不知道为什么"],
          safetyStateHint: "none",
        }),
      );
      expect(decision.inputsObserved).toEqual(
        expect.arrayContaining([
          "signals.currentTextFragility",
          "signals.fragileTextAnchorsHit",
          "signals.safetyStateHint",
        ]),
      );
    });

    // ── GAP-10 missing_signal_fallback invariant under DEC-060 ────────

    it("missing-signal fallback still requires every derived field to also be absent", () => {
      const record = makeRecord();
      const d1 = resolveMemoryUseMode(record, makeCtx({}));
      expect(d1.reason).toBe("missing_signal_fallback");
      expect(d1.inputsObserved).toEqual([]);

      // A bare derived-`"none"` declaration alone IS a non-missing
      // signal: the caller has explicitly asserted "Layer 1 says no
      // fragility / safety escalation", so the fallback path should
      // NOT fire.
      const d2 = resolveMemoryUseMode(
        record,
        makeCtx({ currentTextFragility: "none" }),
      );
      expect(d2.mode).toBe("normal");
      expect(d2.reason).not.toBe("missing_signal_fallback");
      expect(d2.inputsObserved).toContain("signals.currentTextFragility");
    });

    // ── Purity / determinism preserved with derived inputs ─────────────

    it("does not mutate ctx.signals when derived inputs are supplied", () => {
      const record = doc27S33Record();
      const ctx = makeCtx({
        currentTextFragility: "fragile",
        fragileTextAnchorsHit: ["心里突然"],
        safetyStateHint: "none",
      });
      const ctxCopy = JSON.parse(JSON.stringify(ctx));
      resolveMemoryUseMode(record, ctx);
      expect(ctx).toEqual(ctxCopy);
    });

    it("returns the same decision for the same derived-input snapshot (determinism)", () => {
      const record = doc27S33Record();
      const ctx = makeCtx({
        currentTextFragility: "fragile",
        fragileTextAnchorsHit: ["心里突然"],
        safetyStateHint: "active",
      });
      const d1 = resolveMemoryUseMode(record, ctx);
      const d2 = resolveMemoryUseMode(record, ctx);
      expect(d1).toEqual(d2);
    });
  });
});
