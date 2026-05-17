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
} from "../../src/memory/memoryTypes.js";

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
});
