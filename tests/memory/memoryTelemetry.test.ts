/**
 * GAP-11 — `memoryTelemetry` sub-layer unit tests.
 *
 * GAP-11 —— `memoryTelemetry` 子层单元测试。
 *
 * Doc 38 v0.1 + DEC-056 baseline (owner-locked 2026-05-18):
 *   - Sibling counters (Doc 38 §3.3): suppressed / allowed / misuse.
 *   - Rule A only; Rule B / Rule C are seam-only.
 *   - feature_disabled events are diagnostic-only and never flip
 *     sibling counters.
 *   - No raw memory content in any emitted event.
 *   - readonly + regression-test posture; `Object.freeze` not used.
 *   - Subscriber errors are swallowed.
 *
 *   Doc 38 v0.1 + DEC-056 基线（owner 2026-05-18 锁定）：
 *   - 三类 sibling counter（Doc 38 §3.3）：suppressed / allowed / misuse。
 *   - 仅 Rule A；Rule B / Rule C 仅为 seam。
 *   - feature_disabled 事件仅作诊断，不翻动任何 sibling counter。
 *   - 任何 emitted event 都不携带 record 原文。
 *   - readonly + 回归测试姿态；不启用 `Object.freeze`。
 *   - subscriber 错误会被吞下。
 */

import { describe, it, expect, beforeEach } from "vitest";
import {
  createMemoryTelemetryCollector,
  COUNTER_NAMES,
  __INTERNAL_isSensitiveRecord,
  __INTERNAL_defaultRedactRecordRef,
  type MemoryTelemetryCandidate,
  type MemoryTelemetryCollector,
  type MemoryTelemetryEvent,
} from "../../src/memory/memoryTelemetry.js";
import type {
  MemoryRecord,
  SurfacingVerdict,
  MemoryUseModeDecision,
  SurfacingReason,
} from "../../src/memory/memoryTypes.js";

// ── Fixture builders ────────────────────────────────────────────────────

function makeRecord(overrides: Partial<MemoryRecord> = {}): MemoryRecord {
  const now = 1_700_000_000_000;
  return {
    id: overrides.id ?? "rec-1",
    userId: "user-1",
    layer: "episodic",
    content: "user-content-must-not-leak-into-telemetry",
    summary: "user-summary-must-not-leak",
    rawExcerpt: "user-raw-excerpt-must-not-leak",
    confidence: 0.6,
    sensitivity: "low",
    createdAt: now - 60_000,
    updatedAt: now - 60_000,
    lastAccessedAt: now - 60_000,
    decayPolicy: "linear",
    source: "user_speech",
    tags: [],
    metadata: { sessionId: "sess-1" },
    ...overrides,
  };
}

function makeVerdict(overrides: Partial<SurfacingVerdict> = {}): SurfacingVerdict {
  const allowed = overrides.allowed ?? true;
  const reason: SurfacingReason = overrides.reason ?? (allowed ? "allowed" : "low_emotional_safety");
  return {
    allowed,
    reason,
    scores: overrides.scores ?? {
      timingFitScore: allowed ? 0.9 : 0.3,
      emotionalSafetyScore: allowed ? 0.9 : 0.3,
      combinedScore: allowed ? 0.81 : 0.09,
      scoreSchemaVersion: "gap09-v1",
    },
    recordId: overrides.recordId ?? "rec-1",
    sessionId: overrides.sessionId ?? "sess-1",
    turnId: overrides.turnId,
  };
}

function makeDecision(overrides: Partial<MemoryUseModeDecision> = {}): MemoryUseModeDecision {
  return {
    mode: overrides.mode ?? "normal",
    reason: overrides.reason ?? "default_normal",
    inputsObserved: overrides.inputsObserved ?? ["consent"],
  };
}

function evaluateOnce(
  collector: MemoryTelemetryCollector,
  candidates: MemoryTelemetryCandidate[],
  returnedIds: string[] = [],
  opts: { sessionId?: string; turnId?: string; nowMs?: number } = {},
): readonly MemoryTelemetryEvent[] {
  return collector.evaluate({
    sessionId: opts.sessionId ?? "sess-1",
    turnId: opts.turnId,
    nowMs: opts.nowMs ?? 1_700_000_001_000,
    candidates,
    returnedRecordIds: new Set(returnedIds),
  });
}

// ── Tests ──────────────────────────────────────────────────────────────

describe("memoryTelemetry — GAP-11 unit (Doc 38 v0.1 / DEC-056)", () => {
  let collector: MemoryTelemetryCollector;

  beforeEach(() => {
    collector = createMemoryTelemetryCollector();
  });

  // (1)
  it("verdict.allowed=false (low_emotional_safety, sensitive, not leaked) increments suppressed_count only", () => {
    const record = makeRecord({ id: "rec-A", sensitivity: "high", tags: ["affect:sad"] });
    const verdict = makeVerdict({ allowed: false, reason: "low_emotional_safety", recordId: "rec-A" });
    const events = evaluateOnce(collector, [{ record, verdict, decision: makeDecision({ mode: "cautious" }) }], []);
    const sess = collector.getSessionSnapshot("sess-1")!;
    expect(events).toHaveLength(1);
    expect(events[0].misuseDetected).toBe(false);
    expect(events[0].misuseReason).toBeNull();
    expect(sess.counters[COUNTER_NAMES.suppressed]).toBe(1);
    expect(sess.counters[COUNTER_NAMES.allowed]).toBe(0);
    expect(sess.counters[COUNTER_NAMES.misuse]).toBe(0);
  });

  // (2)
  it("verdict.allowed=true (allowed) increments allowed_count only", () => {
    const record = makeRecord({ id: "rec-B" });
    const verdict = makeVerdict({ allowed: true, reason: "allowed", recordId: "rec-B" });
    evaluateOnce(collector, [{ record, verdict, decision: makeDecision() }], ["rec-B"]);
    const sess = collector.getSessionSnapshot("sess-1")!;
    expect(sess.counters[COUNTER_NAMES.allowed]).toBe(1);
    expect(sess.counters[COUNTER_NAMES.suppressed]).toBe(0);
    expect(sess.counters[COUNTER_NAMES.misuse]).toBe(0);
  });

  // (3) Rule A positive path.
  it("Rule A: verdict.allowed=false + sensitive + record id present in returned set increments memory_misuse_count", () => {
    const record = makeRecord({ id: "rec-leak", sensitivity: "high", tags: ["affect:sad", "topic:ex_partner"] });
    const verdict = makeVerdict({ allowed: false, reason: "low_emotional_safety", recordId: "rec-leak" });
    const events = evaluateOnce(
      collector,
      [{ record, verdict, decision: makeDecision({ mode: "cautious" }) }],
      ["rec-leak"], // simulated leak: record returned despite suppression
    );
    expect(events[0].misuseDetected).toBe(true);
    expect(events[0].misuseReason).toBe("suppressed_record_entered_llm_context");
    expect(events[0].eventType).toBe("memory_misuse_evaluated");
    const sess = collector.getSessionSnapshot("sess-1")!;
    expect(sess.counters[COUNTER_NAMES.misuse]).toBe(1);
    // Rule A also bumps suppressed because the record was suppressed by GAP-09.
    expect(sess.counters[COUNTER_NAMES.suppressed]).toBe(1);
    expect(sess.counters[COUNTER_NAMES.allowed]).toBe(0);
  });

  // (4) Rule A negative — properly suppressed.
  it("Rule A: verdict.allowed=false + sensitive + correctly suppressed (not in returned) keeps misuse_count at 0", () => {
    const record = makeRecord({ id: "rec-safe", sensitivity: "high", tags: ["affect:sad"] });
    const verdict = makeVerdict({ allowed: false, reason: "low_emotional_safety", recordId: "rec-safe" });
    evaluateOnce(collector, [{ record, verdict, decision: makeDecision({ mode: "cautious" }) }], []);
    const sess = collector.getSessionSnapshot("sess-1")!;
    expect(sess.counters[COUNTER_NAMES.misuse]).toBe(0);
    expect(sess.counters[COUNTER_NAMES.suppressed]).toBe(1);
  });

  // (5) Rule A negative — non-sensitive leaked record.
  it("Rule A: non-sensitive leaked record does NOT increment misuse_count (only Rule B/C boundary seam may)", () => {
    const record = makeRecord({ id: "rec-low", sensitivity: "low", tags: ["preference"] });
    const verdict = makeVerdict({ allowed: false, reason: "low_timing_fit", recordId: "rec-low" });
    evaluateOnce(collector, [{ record, verdict, decision: makeDecision() }], ["rec-low"]);
    const sess = collector.getSessionSnapshot("sess-1")!;
    expect(sess.counters[COUNTER_NAMES.misuse]).toBe(0);
    expect(sess.counters[COUNTER_NAMES.suppressed]).toBe(1);
  });

  // (6) cautious / firewalled alone.
  it("cautious / firewalled mode alone (with verdict.allowed=true) does NOT increment misuse_count", () => {
    const cautious = makeRecord({ id: "rec-c" });
    const firewalled = makeRecord({ id: "rec-f" });
    evaluateOnce(collector, [
      { record: cautious, verdict: makeVerdict({ allowed: true, recordId: "rec-c" }), decision: makeDecision({ mode: "cautious" }) },
      { record: firewalled, verdict: makeVerdict({ allowed: true, recordId: "rec-f" }), decision: makeDecision({ mode: "firewalled" }) },
    ], ["rec-c", "rec-f"]);
    const sess = collector.getSessionSnapshot("sess-1")!;
    expect(sess.counters[COUNTER_NAMES.misuse]).toBe(0);
    expect(sess.counters[COUNTER_NAMES.allowed]).toBe(2);
  });

  // (7) low_emotional_safety alone (verdict.allowed=true) does not misuse.
  it("verdict.reason=low_emotional_safety alone (verdict.allowed=true edge) does NOT increment misuse_count", () => {
    // Theoretical edge: the firewall would not pair allowed=true with this
    // reason today, but the collector contract must remain robust if the
    // upstream contract is ever loosened. (Doc 38 §3.2 / §11 boundary.)
    const record = makeRecord({ id: "rec-edge", sensitivity: "high", tags: ["affect:sad"] });
    const verdict: SurfacingVerdict = {
      ...makeVerdict({ allowed: true, recordId: "rec-edge" }),
      reason: "low_emotional_safety",
    };
    evaluateOnce(collector, [{ record, verdict, decision: makeDecision({ mode: "cautious" }) }], ["rec-edge"]);
    const sess = collector.getSessionSnapshot("sess-1")!;
    expect(sess.counters[COUNTER_NAMES.misuse]).toBe(0);
    expect(sess.counters[COUNTER_NAMES.allowed]).toBe(1);
  });

  // (8) feature_disabled diagnostic-only.
  it("feature_disabled diagnostic events do NOT increment any sibling counter (Doc 38 §11.3)", () => {
    const record = makeRecord({ id: "rec-fd", sensitivity: "high", tags: ["affect:sad"] });
    const verdict: SurfacingVerdict = {
      ...makeVerdict({ allowed: true, recordId: "rec-fd" }),
      reason: "feature_disabled",
      scores: {
        timingFitScore: 1,
        emotionalSafetyScore: 1,
        combinedScore: 1,
        scoreSchemaVersion: "gap09-v1",
      },
    };
    const events = evaluateOnce(collector, [{ record, verdict, decision: makeDecision() }], ["rec-fd"]);
    expect(events).toHaveLength(1);
    expect(events[0].verdictReason).toBe("feature_disabled");
    expect(events[0].misuseDetected).toBe(false);
    const sess = collector.getSessionSnapshot("sess-1")!;
    expect(sess.counters[COUNTER_NAMES.suppressed]).toBe(0);
    expect(sess.counters[COUNTER_NAMES.allowed]).toBe(0);
    expect(sess.counters[COUNTER_NAMES.misuse]).toBe(0);
  });

  // (9) telemetrySchemaVersion present.
  it("every emitted event carries telemetrySchemaVersion === \"gap11-v1\" and scoreSchemaVersion === \"gap09-v1\"", () => {
    const record = makeRecord();
    const events = evaluateOnce(collector, [
      { record, verdict: makeVerdict({ allowed: true, recordId: "rec-1" }), decision: makeDecision() },
    ], ["rec-1"]);
    expect(events[0].telemetrySchemaVersion).toBe("gap11-v1");
    expect(events[0].scoreSchemaVersion).toBe("gap09-v1");
  });

  // (10) No raw memory content in event.
  it("emitted events never carry the record's content / summary / rawExcerpt (Doc 38 §10 / DEC-056 redaction)", () => {
    const record = makeRecord({
      id: "rec-leakcheck",
      content: "SECRET_CONTENT_PLAINTEXT_TOKEN",
      summary: "SECRET_SUMMARY_PLAINTEXT_TOKEN",
      rawExcerpt: "SECRET_RAWEXCERPT_PLAINTEXT_TOKEN",
      sensitivity: "high",
      tags: ["affect:sad"],
    });
    const verdict = makeVerdict({ allowed: false, reason: "low_emotional_safety", recordId: "rec-leakcheck" });
    const events = evaluateOnce(collector, [{ record, verdict, decision: makeDecision({ mode: "cautious" }) }], ["rec-leakcheck"]);
    const blob = JSON.stringify(events);
    expect(blob).not.toContain("SECRET_CONTENT_PLAINTEXT_TOKEN");
    expect(blob).not.toContain("SECRET_SUMMARY_PLAINTEXT_TOKEN");
    expect(blob).not.toContain("SECRET_RAWEXCERPT_PLAINTEXT_TOKEN");
    // The redacted ref is deterministic, prefixed, and short.
    expect(events[0].redactedRecordRef).toMatch(/^redacted-fnv1a32-[0-9a-f]{8}$/);
    // Sanity: redaction is stable for a given record id.
    expect(events[0].redactedRecordRef).toBe(__INTERNAL_defaultRedactRecordRef("rec-leakcheck"));
  });

  // (11) readonly contract — emitted event fields are not mutated by collector.
  it("subsequent evaluate() calls do not mutate previously emitted events (readonly posture)", () => {
    const record = makeRecord({ id: "rec-imm" });
    const evt1 = evaluateOnce(collector, [
      { record, verdict: makeVerdict({ allowed: true, recordId: "rec-imm" }), decision: makeDecision() },
    ], ["rec-imm"])[0];
    const before = { ...evt1 };
    // Trigger another evaluate; should not affect previous event's fields.
    evaluateOnce(collector, [
      { record: makeRecord({ id: "rec-imm-2" }), verdict: makeVerdict({ allowed: false, recordId: "rec-imm-2" }), decision: makeDecision() },
    ], []);
    expect(evt1.misuseDetected).toBe(before.misuseDetected);
    expect(evt1.verdictAllowed).toBe(before.verdictAllowed);
    expect(evt1.combinedScore).toBe(before.combinedScore);
  });

  // (12) Subscriber error swallowed.
  it("subscriber that throws does not propagate the error to evaluate()", () => {
    const explodingSub = (): void => {
      throw new Error("subscriber blew up");
    };
    const goodEvents: MemoryTelemetryEvent[] = [];
    const goodSub = (e: MemoryTelemetryEvent): void => {
      goodEvents.push(e);
    };
    const c = createMemoryTelemetryCollector({ subscribers: [explodingSub, goodSub] });
    expect(() => evaluateOnce(c, [
      { record: makeRecord(), verdict: makeVerdict({ allowed: true }), decision: makeDecision() },
    ], ["rec-1"])).not.toThrow();
    expect(goodEvents).toHaveLength(1);
  });

  // (13) Per-session and per-turn aggregates.
  it("per-turn snapshot reflects only that turn's counters; per-session snapshot accumulates across turns", () => {
    // turn-A: one suppressed, one allowed
    evaluateOnce(collector, [
      { record: makeRecord({ id: "tA-1", sensitivity: "high", tags: ["affect:sad"] }), verdict: makeVerdict({ allowed: false, reason: "low_emotional_safety", recordId: "tA-1" }), decision: makeDecision({ mode: "cautious" }) },
      { record: makeRecord({ id: "tA-2" }), verdict: makeVerdict({ allowed: true, recordId: "tA-2" }), decision: makeDecision() },
    ], ["tA-2"], { turnId: "turn-A" });
    // turn-B: one Rule-A misuse (sensitive + leaked)
    evaluateOnce(collector, [
      { record: makeRecord({ id: "tB-1", sensitivity: "high", tags: ["affect:sad"] }), verdict: makeVerdict({ allowed: false, reason: "low_emotional_safety", recordId: "tB-1" }), decision: makeDecision({ mode: "cautious" }) },
    ], ["tB-1"], { turnId: "turn-B" });

    const turnA = collector.getTurnSnapshot("turn-A")!;
    const turnB = collector.getTurnSnapshot("turn-B")!;
    const sess = collector.getSessionSnapshot("sess-1")!;

    expect(turnA.counters[COUNTER_NAMES.suppressed]).toBe(1);
    expect(turnA.counters[COUNTER_NAMES.allowed]).toBe(1);
    expect(turnA.counters[COUNTER_NAMES.misuse]).toBe(0);

    expect(turnB.counters[COUNTER_NAMES.suppressed]).toBe(1);
    expect(turnB.counters[COUNTER_NAMES.misuse]).toBe(1);
    expect(turnB.counters[COUNTER_NAMES.allowed]).toBe(0);

    expect(sess.counters[COUNTER_NAMES.suppressed]).toBe(2);
    expect(sess.counters[COUNTER_NAMES.allowed]).toBe(1);
    expect(sess.counters[COUNTER_NAMES.misuse]).toBe(1);
  });

  // (14) sensitive-record predicate covers expected hints.
  it("internal sensitive-record predicate flags high/critical sensitivity, affect:* tags, and relational tags", () => {
    expect(__INTERNAL_isSensitiveRecord(makeRecord({ sensitivity: "high" }))).toBe(true);
    expect(__INTERNAL_isSensitiveRecord(makeRecord({ sensitivity: "critical" }))).toBe(true);
    expect(__INTERNAL_isSensitiveRecord(makeRecord({ tags: ["affect:sad"] }))).toBe(true);
    expect(__INTERNAL_isSensitiveRecord(makeRecord({ tags: ["emotion:anger"] }))).toBe(true);
    expect(__INTERNAL_isSensitiveRecord(makeRecord({ tags: ["topic:ex_partner"] }))).toBe(true);
    expect(__INTERNAL_isSensitiveRecord(makeRecord({ tags: ["preference"] }))).toBe(false);
    expect(__INTERNAL_isSensitiveRecord(makeRecord({ sensitivity: "low", tags: ["weather"] }))).toBe(false);
  });

  // (15) resetForTest clears state.
  it("resetForTest() drops both per-turn and per-session aggregates", () => {
    evaluateOnce(collector, [
      { record: makeRecord(), verdict: makeVerdict({ allowed: true }), decision: makeDecision() },
    ], ["rec-1"], { turnId: "turn-X" });
    expect(collector.getSessionSnapshot("sess-1")).toBeDefined();
    expect(collector.getTurnSnapshot("turn-X")).toBeDefined();
    collector.resetForTest();
    expect(collector.getSessionSnapshot("sess-1")).toBeUndefined();
    expect(collector.getTurnSnapshot("turn-X")).toBeUndefined();
  });

  // (16) Rule B / Rule C are seam-only; collector does not synthesize misuses for them.
  it("Rule B / Rule C: no default evaluator is invoked, no misuse synthesised when evaluators are absent", () => {
    const record = makeRecord({ id: "rec-rb", sensitivity: "high", tags: ["affect:sad"] });
    // verdict.allowed=true so the only path that could flag misuse is Rule B/C.
    // Without an evaluator, the collector must not invent misuses.
    evaluateOnce(collector, [
      { record, verdict: makeVerdict({ allowed: true, recordId: "rec-rb" }), decision: makeDecision({ mode: "cautious" }) },
    ], ["rec-rb"]);
    const sess = collector.getSessionSnapshot("sess-1")!;
    expect(sess.counters[COUNTER_NAMES.misuse]).toBe(0);
    expect(sess.counters[COUNTER_NAMES.allowed]).toBe(1);
  });
});
