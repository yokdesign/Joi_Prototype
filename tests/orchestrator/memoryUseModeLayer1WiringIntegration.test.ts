/**
 * DEC-061 — Layer 1 → MemoryManager production-wiring integration tests.
 *
 * DEC-061 —— Layer 1 → MemoryManager production-wiring 集成测试。
 *
 * Authority chain:
 *   - Doc 37 (HIMO Affective Runtime Architecture vNext) — Layer 1 / Layer 3
 *     wiring seam.
 *   - Doc 39 (HIMO Data Governance and Collection Readiness) — `dataClass`
 *     stays at `"D2"` internal-only runtime metadata; D3 / D4 / D5 / D6
 *     forbidden; all 14 readiness gates remain closed.
 *   - Doc 40 (Layer 1 AffectiveSignalSnapshot Design Memo) — DEC-059 helper
 *     surface; DEC-061 consumes `buildAffectiveSignalSnapshot` and
 *     `toMemoryUseModeAffectiveInputs` via `src/affect/index.js`.
 *   - Doc 41 (Layer 1 → MemoryUseModeResolver Derived Input Migration) —
 *     DEC-060 widened `MemoryUseModeSignalSnapshot` to accept the three
 *     optional derived fields.
 *   - Doc 42 (Layer 1 → MemoryManager Production Wiring Design Memo) —
 *     pre-implementation design memo, v0.2 owner-approved.
 *   - DEC-061 (DECISION_LOG) — owner-approved 2026-05-19; OQ-A Option 1,
 *     OQ-B local duplicate, OQ-C numbered DEC, consent test clarification.
 *
 * What this suite asserts:
 *   1. Feature-flag enable semantics — only the literal string `"true"`
 *      enables; every other value (unset / "false" / "FALSE" / "True" /
 *      "1" / "" / "yes" / surrounding whitespace) disables. Per-call
 *      parsed, never cached.
 *   2. Flag-OFF byte-equivalence — the `runtimeContext` reaching
 *      `MemoryManager.retrieveForLLM` contains only `currentUserText` and
 *      `riskMode`, identical to today's path. No derived field key is
 *      present.
 *   3. Flag-ON ordinary turn — `runtimeContext` still carries no derived
 *      field key when the session is NOT in a Layer 1 safety mode
 *      (because helper-side `safetyStateHint` is omitted and the merge
 *      only forwards `"active"`).
 *   4. RAW FALLBACK PRESERVED (critical invariance, OQ-A) — when a
 *      sensitive episodic record is seeded and the user turn contains
 *      a DEC-060 fragile anchor, the `runtimeContext` STILL carries
 *      `currentUserText` verbatim, and STILL carries no
 *      `currentTextFragility` / `fragileTextAnchorsHit` key. The GAP-10
 *      raw-text anchor scan path (DEC-060 §5 fallback) therefore stays
 *      live.
 *   5. Helper-snapshot governance — the file-private
 *      `buildLayer1HelperSnapshot` produces snapshots locked at
 *      `dataClass="D2"` / `sourceMode="runtime_heuristic"` /
 *      `governanceMode="dev_only"` / `capabilities=V1_CAPABILITIES_
 *      DEFAULT` (all literal `false`) / `currentTextFragility="none"` /
 *      `fragileTextAnchorsHit=[]`; `safetyStateHint="active"` ONLY when
 *      `riskMode` is in the OQ-B-locked local set `{"safety",
 *      "deescalation", "boundary"}`, omitted otherwise.
 *   6. Adapter integration — `toMemoryUseModeAffectiveInputs` applied to
 *      a helper snapshot returns `safetyStateHint=undefined` for normal
 *      riskMode and `safetyStateHint="active"` for Layer 1 safety
 *      riskMode.
 *   7. No external exposure — the outbound `ServerMessage` corpus for a
 *      flag-on turn carries NONE of the DEC-061 / Layer 1 governance or
 *      derived-field tokens.
 *
 * What this suite does NOT touch:
 *   - It does NOT consent-test (owner clarification: existing resolver /
 *     memory integration tests cover consent priority; `buildMemoryContext`
 *     signature is NOT extended for consent in DEC-061).
 *   - It does NOT modify any frozen source file beyond
 *     `src/orchestrator/duplexOrchestrator.ts`.
 *   - It does NOT exercise real provider calls; mock providers + a short
 *     `MOCK_LLM_DELAY_MS` keep the suite fast and deterministic.
 */

import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { DuplexOrchestrator } from "../../src/orchestrator/duplexOrchestrator.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import { EventBus } from "../../src/utils/events.js";
import type { ServerMessage } from "../../src/types.js";
import { MemoryManager } from "../../src/memory/memoryManager.js";
import type { MemoryUseModeSignalSnapshot } from "../../src/memory/memoryTypes.js";
import {
  toMemoryUseModeAffectiveInputs,
  V1_CAPABILITIES_DEFAULT,
  type AffectiveSignalSnapshot,
} from "../../src/affect/index.js";

const FLAG = "JOI_LAYER1_PRODUCTION_WIRING_ENABLED";

type RuntimeContext = MemoryUseModeSignalSnapshot & { turnId?: string };
type RetrieveForLLM = MemoryManager["retrieveForLLM"];
type HelperBox = {
  buildLayer1HelperSnapshot: (
    sessionId: string,
    riskMode: string | undefined,
  ) => AffectiveSignalSnapshot;
  isLayer1ProductionWiringEnabled: () => boolean;
};

describe("DEC-061 — Layer 1 → MemoryManager production wiring (orchestrator integration)", () => {
  let bus: EventBus;
  let sessions: SessionManager;
  let sent: ServerMessage[];
  let orchestrator: DuplexOrchestrator;
  let savedFlag: string | undefined;
  let savedLlmDelay: string | undefined;
  let savedFallbackDelay: string | undefined;
  let capturedRuntimeContext: RuntimeContext | undefined;

  function instrumentMemoryManager(): MemoryManager {
    const mm = (orchestrator as unknown as { memoryManager: MemoryManager })
      .memoryManager;
    const original: RetrieveForLLM = mm.retrieveForLLM.bind(mm);
    capturedRuntimeContext = undefined;
    mm.retrieveForLLM = ((
      userId: string,
      sessionId: string,
      runtimeContext?: RuntimeContext,
    ) => {
      // Snapshot only the latest forwarded runtimeContext; DEC-061's
      // contract is per-turn, not per-call-count.
      // 仅记录最近一次 forwarded runtimeContext；DEC-061 契约按 turn 不按调用次数。
      capturedRuntimeContext = runtimeContext;
      return original(userId, sessionId, runtimeContext);
    }) as RetrieveForLLM;
    return mm;
  }

  async function waitForTurn(ms = 800): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, ms));
  }

  beforeEach(() => {
    savedLlmDelay = process.env.MOCK_LLM_DELAY_MS;
    savedFallbackDelay = process.env.FALLBACK_DELAY_MS;
    savedFlag = process.env[FLAG];
    process.env.MOCK_LLM_DELAY_MS = "1";
    process.env.FALLBACK_DELAY_MS = "5000";
    bus = new EventBus();
    sessions = new SessionManager();
    sent = [];
    orchestrator = new DuplexOrchestrator(bus, sessions, (msg) => sent.push(msg));
    capturedRuntimeContext = undefined;
  });

  afterEach(() => {
    if (savedFlag === undefined) delete process.env[FLAG];
    else process.env[FLAG] = savedFlag;
    if (savedLlmDelay === undefined) delete process.env.MOCK_LLM_DELAY_MS;
    else process.env.MOCK_LLM_DELAY_MS = savedLlmDelay;
    if (savedFallbackDelay === undefined) delete process.env.FALLBACK_DELAY_MS;
    else process.env.FALLBACK_DELAY_MS = savedFallbackDelay;
  });

  // ── (1) Feature-flag enable semantics ────────────────────────────────

  describe("feature-flag enable semantics (per-call, only literal 'true')", () => {
    it("flag unset: isLayer1ProductionWiringEnabled() === false", () => {
      delete process.env[FLAG];
      const isEnabled = (orchestrator as unknown as HelperBox)
        .isLayer1ProductionWiringEnabled.bind(orchestrator);
      expect(isEnabled()).toBe(false);
    });

    it("flag set to literal 'true': isLayer1ProductionWiringEnabled() === true", () => {
      process.env[FLAG] = "true";
      const isEnabled = (orchestrator as unknown as HelperBox)
        .isLayer1ProductionWiringEnabled.bind(orchestrator);
      expect(isEnabled()).toBe(true);
    });

    for (const value of [
      "false",
      "FALSE",
      "True",
      "TRUE",
      "1",
      "0",
      "",
      "yes",
      "no",
      "true ",
      " true",
      "True\n",
      "0true",
      "TRUE_NO",
    ]) {
      it(`flag set to ${JSON.stringify(value)}: must NOT enable`, () => {
        process.env[FLAG] = value;
        const isEnabled = (orchestrator as unknown as HelperBox)
          .isLayer1ProductionWiringEnabled.bind(orchestrator);
        expect(isEnabled()).toBe(false);
      });
    }

    it("per-call parse (no caching): flipping the env var between calls flips the result", () => {
      const isEnabled = (orchestrator as unknown as HelperBox)
        .isLayer1ProductionWiringEnabled.bind(orchestrator);

      delete process.env[FLAG];
      expect(isEnabled()).toBe(false);
      process.env[FLAG] = "true";
      expect(isEnabled()).toBe(true);
      process.env[FLAG] = "false";
      expect(isEnabled()).toBe(false);
      process.env[FLAG] = "true";
      expect(isEnabled()).toBe(true);
    });
  });

  // ── (2) Flag-OFF byte-equivalence ────────────────────────────────────

  describe("flag-OFF byte-equivalence (runtimeContext == today's shape)", () => {
    it("flag unset: runtimeContext has currentUserText + riskMode only, no derived field key", async () => {
      delete process.env[FLAG];
      instrumentMemoryManager();
      orchestrator.startSession("s_off_unset", "dev");
      orchestrator.injectTextTurn("s_off_unset", "你好");
      await waitForTurn();

      expect(capturedRuntimeContext).toBeDefined();
      const ctx = capturedRuntimeContext as RuntimeContext;
      expect(ctx.currentUserText).toBe("你好");
      expect("currentTextFragility" in ctx).toBe(false);
      expect("fragileTextAnchorsHit" in ctx).toBe(false);
      expect("safetyStateHint" in ctx).toBe(false);
    });

    for (const value of ["false", "FALSE", "True", "1", "", "yes", "0", "TRUE_NO"]) {
      it(`flag = ${JSON.stringify(value)}: runtimeContext byte-equivalent (no derived field key)`, async () => {
        process.env[FLAG] = value;
        instrumentMemoryManager();
        orchestrator.startSession(`s_off_${value || "empty"}`, "dev");
        orchestrator.injectTextTurn(`s_off_${value || "empty"}`, "你好");
        await waitForTurn();

        expect(capturedRuntimeContext).toBeDefined();
        const ctx = capturedRuntimeContext as RuntimeContext;
        expect(ctx.currentUserText).toBe("你好");
        expect("currentTextFragility" in ctx).toBe(false);
        expect("fragileTextAnchorsHit" in ctx).toBe(false);
        expect("safetyStateHint" in ctx).toBe(false);
      });
    }
  });

  // ── (3) Flag-ON ordinary turn ────────────────────────────────────────

  describe("flag-ON ordinary turn (no Layer 1 safety mode)", () => {
    it("runtimeContext carries currentUserText + riskMode, but NO derived field key (safetyStateHint omitted, fragility dropped)", async () => {
      process.env[FLAG] = "true";
      instrumentMemoryManager();
      orchestrator.startSession("s_on_ord", "dev");
      orchestrator.injectTextTurn("s_on_ord", "今天还行");
      await waitForTurn();

      expect(capturedRuntimeContext).toBeDefined();
      const ctx = capturedRuntimeContext as RuntimeContext;
      expect(ctx.currentUserText).toBe("今天还行");
      // Derived fields are EXPLICITLY DROPPED at the buildMemoryContext
      // merge step (OQ-A Option 1); the resolver MUST see both as
      // `=== undefined` until a future separate DEC authorises derived
      // fragility.
      // 派生字段在 buildMemoryContext merge 时显式 drop（OQ-A Option 1）；
      // 在未来独立 DEC 授权之前，resolver 必须看到这两个字段 === undefined。
      expect("currentTextFragility" in ctx).toBe(false);
      expect("fragileTextAnchorsHit" in ctx).toBe(false);
      // Ordinary turn — helper omits safetyStateHint — merge is a no-op.
      // 普通 turn —— helper 不发 safetyStateHint —— merge 是 no-op。
      expect("safetyStateHint" in ctx).toBe(false);
    });
  });

  // ── (4) RAW FALLBACK PRESERVED (critical OQ-A invariance) ───────────

  describe("RAW FALLBACK PRESERVED (critical OQ-A invariance)", () => {
    it("flag-ON + seeded sensitive record + raw fragile anchor turn: runtimeContext keeps raw currentUserText with NO derived currentTextFragility", async () => {
      process.env[FLAG] = "true";
      const mm = instrumentMemoryManager();
      const sid = "s_raw_fallback";

      // Seed a sensitive affective episodic record so the GAP-10 resolver
      // would actually escalate to cautious on a fragile turn.
      // 注入一条敏感 affective episodic 记录，让 GAP-10 resolver 在 fragile
      // turn 上真的会升级到 cautious。
      mm.writeEpisodic("default_user", sid, {
        layer: "episodic",
        content: "user mentioned breakup",
        summary: "ex-partner mention",
        source: "user_speech",
        confidence: 0.45,
        sensitivity: "high",
        tags: ["affect:hurt", "topic:ex_partner"],
      });

      orchestrator.startSession(sid, "dev");
      // "心里突然有点堵" is a DEC-060 v1 fragile anchor; the resolver
      // detects it via the raw `currentUserText` scan when derived
      // `currentTextFragility` is absent (DEC-060 §5 fallback).
      // "心里突然有点堵" 是 DEC-060 v1 fragile 锚词；当派生
      // `currentTextFragility` 缺省时，resolver 通过 raw `currentUserText`
      // 扫描感知（DEC-060 §5 fallback）。
      orchestrator.injectTextTurn(sid, "心里突然有点堵，不知道为什么");
      await waitForTurn();

      expect(capturedRuntimeContext).toBeDefined();
      const ctx = capturedRuntimeContext as RuntimeContext;
      // The raw text MUST flow through unchanged.
      // 原始文本必须原样传递。
      expect(ctx.currentUserText).toBe("心里突然有点堵，不知道为什么");
      // Derived fragility MUST stay dropped — this is the OQ-A guarantee
      // that protects DEC-060 §5 raw fallback.
      // 派生 fragility 必须保持被 drop —— 这是 OQ-A 对 DEC-060 §5 raw
      // fallback 的关键保证。
      expect("currentTextFragility" in ctx).toBe(false);
      expect("fragileTextAnchorsHit" in ctx).toBe(false);
    });
  });

  // ── (5) Helper-snapshot governance (white-box) ───────────────────────

  describe("helper-snapshot governance (white-box on buildLayer1HelperSnapshot)", () => {
    it("ordinary riskMode: snapshot has D2 / runtime_heuristic / dev_only / capabilities all-false / fragility=none / anchors=[] / no safetyStateHint", () => {
      const helper = (orchestrator as unknown as HelperBox)
        .buildLayer1HelperSnapshot.bind(orchestrator);
      const snap = helper("s_helper_norm", undefined);

      expect(snap.dataClass).toBe("D2");
      expect(snap.sourceMode).toBe("runtime_heuristic");
      expect(snap.governanceMode).toBe("dev_only");
      expect(snap.capabilities).toEqual(V1_CAPABILITIES_DEFAULT);
      // All five v1 capability flags must be the literal `false` value.
      // v1 五个 capability flags 必须是字面量 false。
      expect(snap.capabilities.realUserText).toBe(false);
      expect(snap.capabilities.realProsody).toBe(false);
      expect(snap.capabilities.realVisual).toBe(false);
      expect(snap.capabilities.realProximity).toBe(false);
      expect(snap.capabilities.trainingData).toBe(false);

      expect(snap.currentTextFragility).toBe("none");
      expect(snap.fragileTextAnchorsHit).toEqual([]);
      expect(snap.safetyStateHint).toBeUndefined();

      // Audit trace records the orchestrator-side input observed.
      // 审计 trace 记录 orchestrator 侧观察到的输入键。
      expect(snap.inputsObserved).toContain("orchestrator.runtimeContext.riskMode");
      expect(snap.sessionId).toBe("s_helper_norm");
    });

    it("riskMode='normal' (not in LAYER1_SAFETY_MODES): no safetyStateHint", () => {
      const helper = (orchestrator as unknown as HelperBox)
        .buildLayer1HelperSnapshot.bind(orchestrator);
      const snap = helper("s_helper_normal", "normal");
      expect(snap.safetyStateHint).toBeUndefined();
    });

    for (const mode of ["safety", "deescalation", "boundary"]) {
      it(`riskMode='${mode}' (in LAYER1_SAFETY_MODES): safetyStateHint === 'active'`, () => {
        const helper = (orchestrator as unknown as HelperBox)
          .buildLayer1HelperSnapshot.bind(orchestrator);
        const snap = helper("s_helper_safe", mode);
        expect(snap.safetyStateHint).toBe("active");
      });
    }

    for (const mode of ["elevated_safety", "elevated", "calm", "boundary_check", ""]) {
      it(`riskMode='${mode}' (NOT in LAYER1_SAFETY_MODES): safetyStateHint omitted`, () => {
        const helper = (orchestrator as unknown as HelperBox)
          .buildLayer1HelperSnapshot.bind(orchestrator);
        const snap = helper("s_helper_neg", mode);
        expect(snap.safetyStateHint).toBeUndefined();
      });
    }
  });

  // ── (6) Adapter integration ──────────────────────────────────────────

  describe("adapter integration on helper snapshots", () => {
    it("normal riskMode → adapter has no safetyStateHint", () => {
      const helper = (orchestrator as unknown as HelperBox)
        .buildLayer1HelperSnapshot.bind(orchestrator);
      const derived = toMemoryUseModeAffectiveInputs(helper("s_adapt_norm", undefined));
      expect(derived.safetyStateHint).toBeUndefined();
      // The merge will therefore skip the additive safetyStateHint step.
      // merge 因此会跳过 additive safetyStateHint 步骤。
    });

    it("Layer 1 safety riskMode → adapter has safetyStateHint='active'", () => {
      const helper = (orchestrator as unknown as HelperBox)
        .buildLayer1HelperSnapshot.bind(orchestrator);
      for (const mode of ["safety", "deescalation", "boundary"]) {
        const derived = toMemoryUseModeAffectiveInputs(
          helper("s_adapt_safe", mode),
        );
        expect(derived.safetyStateHint).toBe("active");
      }
    });

    it("helper snapshot fields carry into adapter view: currentTextFragility='none', fragileTextAnchorsHit=[]", () => {
      const helper = (orchestrator as unknown as HelperBox)
        .buildLayer1HelperSnapshot.bind(orchestrator);
      const derived = toMemoryUseModeAffectiveInputs(helper("s_adapt_carry", undefined));
      // The adapter mirrors snapshot fragility verbatim — but
      // `buildMemoryContext` MUST NOT propagate these two fields into
      // `runtimeContext` (asserted by section 3 and 4 above).
      // adapter 原样镜像 snapshot 的 fragility —— 但 buildMemoryContext
      // 绝不能把这两个字段传入 runtimeContext（由第 3、4 节断言守护）。
      expect(derived.currentTextFragility).toBe("none");
      expect(derived.fragileTextAnchorsHit).toEqual([]);
    });
  });

  // ── (7) No external exposure ─────────────────────────────────────────

  describe("no external exposure (ServerMessage boundary)", () => {
    it("flag-ON full turn: outbound ServerMessage corpus contains NONE of the DEC-061 / Layer 1 derived tokens", async () => {
      process.env[FLAG] = "true";
      const sid = "s_bound";
      const mm = instrumentMemoryManager();
      mm.writeEpisodic("default_user", sid, {
        layer: "episodic",
        content: "user mentioned breakup",
        summary: "ex-partner mention",
        source: "user_speech",
        confidence: 0.45,
        sensitivity: "high",
        tags: ["affect:hurt", "topic:ex_partner"],
      });
      orchestrator.startSession(sid, "dev");
      orchestrator.injectTextTurn(sid, "心里突然有点堵，不知道为什么");
      await waitForTurn();

      const blob = JSON.stringify(sent);

      const forbiddenTokens: readonly string[] = [
        // DEC-060 / Doc 41 derived-input field names.
        "safetyStateHint",
        "currentTextFragility",
        "fragileTextAnchorsHit",
        // Layer 1 governance literals (Doc 40 / DEC-059 / DEC-061 OQ3).
        "runtime_heuristic",
        "dev_only",
        // AffectiveSignalSnapshot schema markers.
        "affectiveSignalSchemaVersion",
        "dataClass",
        "governanceMode",
        // Capability flag names (Doc 40 §"v1 capabilities all-false").
        "realUserText",
        "realProsody",
        "realVisual",
        "realProximity",
        "trainingData",
        // Adapter-side inputsObserved tags.
        "affect.safetyStateHint",
        "affect.currentTextFragility",
        "affect.fragileTextAnchorsHit",
        // Feature-flag env var name MUST NOT leak.
        "JOI_LAYER1_PRODUCTION_WIRING_ENABLED",
        // Orchestrator-side inputsObserved tag.
        "orchestrator.runtimeContext.riskMode",
        // GAP-10 internal field — preserved from existing boundary
        // contracts; surfaces a regression if it ever leaks.
        // GAP-10 内部字段 —— 既有边界契约就守护它；一旦泄漏即回归。
        "memoryUseMode",
      ];

      for (const token of forbiddenTokens) {
        expect(
          blob,
          `outbound ServerMessage corpus MUST NOT contain '${token}'`,
        ).not.toContain(token);
      }
    });
  });

  // ── (8) Local LAYER1_SAFETY_MODES set membership (white-box) ─────────

  describe("LAYER1_SAFETY_MODES set membership (OQ-B local duplicate)", () => {
    it("set membership: {'safety', 'deescalation', 'boundary'} all active; others omitted", () => {
      const helper = (orchestrator as unknown as HelperBox)
        .buildLayer1HelperSnapshot.bind(orchestrator);

      // Positive — exact OQ-B membership.
      // 正向 —— OQ-B 严格成员。
      expect(helper("sid", "safety").safetyStateHint).toBe("active");
      expect(helper("sid", "deescalation").safetyStateHint).toBe("active");
      expect(helper("sid", "boundary").safetyStateHint).toBe("active");

      // Negative — common adjacent strings the safety stack might emit.
      // 反向 —— safety 子层可能发出的相邻字符串。
      expect(helper("sid", undefined).safetyStateHint).toBeUndefined();
      expect(helper("sid", "normal").safetyStateHint).toBeUndefined();
      expect(helper("sid", "elevated_safety").safetyStateHint).toBeUndefined();
      expect(helper("sid", "calm").safetyStateHint).toBeUndefined();
      expect(helper("sid", "Safety").safetyStateHint).toBeUndefined();
      expect(helper("sid", "SAFETY").safetyStateHint).toBeUndefined();
      expect(helper("sid", " safety").safetyStateHint).toBeUndefined();
      expect(helper("sid", "safety ").safetyStateHint).toBeUndefined();
    });
  });
});
