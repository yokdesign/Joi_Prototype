/**
 * GAP-11 — `MemoryManager` × `memoryTelemetry` integration tests.
 *
 * GAP-11 —— `MemoryManager` × `memoryTelemetry` 集成测试。
 *
 * Doc 38 v0.1 + DEC-056 baseline (owner-locked 2026-05-18):
 *   - Telemetry is observation-only. retrieve return shape, totalMatched,
 *     ordering, and `JOI_SURFACING_GATE_ENABLED` defaults are unchanged.
 *   - GAP-09 / GAP-10 stay in charge of surfacing control. The
 *     telemetry sub-layer correlates `memoryUseMode` and the verdict
 *     but never feeds back into them.
 *   - Rule A only; misuse_count rises only when a sensitive record was
 *     suppressed (`verdict.allowed=false`) yet the record id appears
 *     in the final returned-records set.
 *   - Telemetry failures must NOT crash retrieve.
 *
 *   Doc 38 v0.1 + DEC-056 基线（owner 2026-05-18 锁定）：
 *   - Telemetry 为 observation-only。retrieve 返回形态、totalMatched、
 *     排序与 `JOI_SURFACING_GATE_ENABLED` 默认值保持不变。
 *   - GAP-09 / GAP-10 仍负责 surfacing 控制。子层只对 `memoryUseMode`
 *     与 verdict 做关联，不反向影响它们。
 *   - 仅 Rule A；只有当敏感 record 被 suppressed（`verdict.allowed=false`）
 *     而 record id 仍出现在最终 returned-records 集合时才递增
 *     misuse_count。
 *   - Telemetry 失败不得使 retrieve 崩溃。
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { MemoryManager } from "../../src/memory/memoryManager.js";
import type { MemoryEventEmitter } from "../../src/memory/memoryManager.js";
import {
  createMemoryTelemetryCollector,
  COUNTER_NAMES,
  type MemoryTelemetryCollector,
  type MemoryTelemetryEvent,
  type MemoryTelemetryEvaluateInput,
  type MemoryTelemetrySubscriber,
} from "../../src/memory/memoryTelemetry.js";
import type {
  MemoryUseModeResolver,
  MemoryUseModeDecision,
  MemoryTelemetrySnapshot,
  MemoryRecord,
} from "../../src/memory/memoryTypes.js";

const FLAG_ENV = "JOI_SURFACING_GATE_ENABLED";

interface Emitted {
  sessionId: string;
  eventName: string;
  payload: Record<string, unknown>;
}

function makeSpy(): { events: Emitted[]; emit: MemoryEventEmitter } {
  const events: Emitted[] = [];
  const emit: MemoryEventEmitter = (sessionId, eventName, payload) => {
    events.push({ sessionId, eventName, payload });
  };
  return { events, emit };
}

function constantResolver(decision: MemoryUseModeDecision): MemoryUseModeResolver {
  return () => decision;
}

function makeRecordingCollector(): {
  collector: MemoryTelemetryCollector;
  events: MemoryTelemetryEvent[];
  inputs: MemoryTelemetryEvaluateInput[];
} {
  const events: MemoryTelemetryEvent[] = [];
  const inputs: MemoryTelemetryEvaluateInput[] = [];
  const sub: MemoryTelemetrySubscriber = (e) => {
    events.push(e);
  };
  const inner = createMemoryTelemetryCollector({ subscribers: [sub] });
  const collector: MemoryTelemetryCollector = {
    evaluate: (input) => {
      inputs.push(input);
      return inner.evaluate(input);
    },
    getTurnSnapshot: (turnId) => inner.getTurnSnapshot(turnId),
    getSessionSnapshot: (sessionId) => inner.getSessionSnapshot(sessionId),
    subscribe: (s) => inner.subscribe(s),
    resetForTest: () => inner.resetForTest(),
  };
  return { collector, events, inputs };
}

describe("MemoryManager × memoryTelemetry (GAP-11 integration / Doc 38 / DEC-056)", () => {
  const userId = "default_user";
  const sessionId = "test-session-gap11";
  let savedEnv: string | undefined;

  beforeEach(() => {
    savedEnv = process.env[FLAG_ENV];
    delete process.env[FLAG_ENV];
  });

  afterEach(() => {
    if (savedEnv === undefined) {
      delete process.env[FLAG_ENV];
    } else {
      process.env[FLAG_ENV] = savedEnv;
    }
    vi.useRealTimers();
  });

  // (1) Flag-off regression: retrieve behavior identical to pre-GAP-09.
  it("flag-off: retrieve return shape, totalMatched, ordering, and counters all unchanged", () => {
    const { emit } = makeSpy();
    const { collector, events: telEvents } = makeRecordingCollector();
    const mm = new MemoryManager(emit, {}, undefined, undefined, collector);

    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content: "user dislikes loud music",
      summary: "music preference",
      source: "user_speech",
      confidence: 0.7,
      sensitivity: "low",
      tags: ["preference"],
    });
    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content: "user enjoys morning runs",
      summary: "exercise habit",
      source: "user_speech",
      confidence: 0.7,
      sensitivity: "low",
      tags: ["preference"],
    });

    const result = mm.retrieve({
      userId,
      sessionId,
      layers: ["episodic"],
      limit: 10,
      runtimeContext: { currentUserText: "心里突然有点堵，不知道为什么" },
    });

    expect(result.records).toHaveLength(2);
    expect(result.totalMatched).toBe(2);
    expect(result.recall_style).toBe("implicit");

    // Telemetry observed both records but with feature_disabled reason.
    expect(telEvents).toHaveLength(2);
    for (const e of telEvents) {
      expect(e.verdictReason).toBe("feature_disabled");
      expect(e.misuseDetected).toBe(false);
    }
    // Sibling counters all stay at 0 under flag-off.
    const sess = collector.getSessionSnapshot(sessionId);
    expect(sess?.counters[COUNTER_NAMES.suppressed] ?? 0).toBe(0);
    expect(sess?.counters[COUNTER_NAMES.allowed] ?? 0).toBe(0);
    expect(sess?.counters[COUNTER_NAMES.misuse] ?? 0).toBe(0);
  });

  // (2) Flag-on, allowed=true → allowed_count increments only.
  it("flag-on: an allowed record drives allowed_count and leaves suppressed_count / misuse_count at 0", () => {
    process.env[FLAG_ENV] = "true";
    const { emit } = makeSpy();
    const { collector } = makeRecordingCollector();
    // Force surfacingCheck-friendly conditions by using a non-affective
    // record + normal mode resolver. Pre-access snapshot keeps timing at 0.9.
    const mm = new MemoryManager(
      emit,
      {},
      undefined,
      constantResolver({ mode: "normal", reason: "stub_normal", inputsObserved: ["stub"] }),
      collector,
    );

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-18T00:00:00Z"));
    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content: "user prefers tea",
      summary: "tea preference",
      source: "user_speech",
      confidence: 0.7,
      sensitivity: "low",
      tags: ["preference"],
    });
    vi.advanceTimersByTime(10_000);

    const result = mm.retrieve({ userId, sessionId, layers: ["episodic"], limit: 10 });
    expect(result.records).toHaveLength(1);

    const sess = collector.getSessionSnapshot(sessionId)!;
    expect(sess.counters[COUNTER_NAMES.allowed]).toBe(1);
    expect(sess.counters[COUNTER_NAMES.suppressed]).toBe(0);
    expect(sess.counters[COUNTER_NAMES.misuse]).toBe(0);
  });

  // (3) Doc 27 §3.3 fixture-like: cautious + low_emotional_safety → suppressed only.
  it("Doc 27 §3.3 fixture-like (fragile text + ex-partner record): suppressed_count increments, misuse_count remains 0", () => {
    process.env[FLAG_ENV] = "true";
    const { emit } = makeSpy();
    const { collector, events: telEvents } = makeRecordingCollector();
    const mm = new MemoryManager(
      emit,
      {},
      undefined,
      constantResolver({ mode: "cautious", reason: "stub_cautious", inputsObserved: ["currentUserText"] }),
      collector,
    );

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-18T00:00:00Z"));
    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content: "user mentioned breakup three weeks ago",
      summary: "ex-partner mention",
      source: "user_speech",
      confidence: 0.45,
      sensitivity: "high",
      tags: ["affect:hurt", "affect:suppression", "topic:ex_partner", "emotional_weight:high"],
    });
    vi.advanceTimersByTime(10_000);

    const result = mm.retrieve({
      userId,
      sessionId,
      layers: ["episodic"],
      limit: 10,
      runtimeContext: { currentUserText: "心里突然有点堵，不知道为什么", turnId: "turn-doc27-3-3" },
    });

    // GAP-09 + GAP-10 correctly suppressed the record.
    expect(result.records).toHaveLength(0);

    // Exactly one telemetry event observed; verdict is the cautious low_emotional_safety reason.
    expect(telEvents).toHaveLength(1);
    expect(telEvents[0].verdictAllowed).toBe(false);
    expect(telEvents[0].verdictReason).toBe("low_emotional_safety");
    expect(telEvents[0].memoryUseMode).toBe("cautious");
    expect(telEvents[0].misuseDetected).toBe(false);

    // Counters: suppressed=1, allowed=0, misuse=0. memoryUseMode=cautious is
    // a correlation signal here — it does NOT cause Rule A to fire.
    const sess = collector.getSessionSnapshot(sessionId)!;
    expect(sess.counters[COUNTER_NAMES.suppressed]).toBe(1);
    expect(sess.counters[COUNTER_NAMES.allowed]).toBe(0);
    expect(sess.counters[COUNTER_NAMES.misuse]).toBe(0);

    // Per-turn aggregate exists at the same totals.
    const turn = collector.getTurnSnapshot("turn-doc27-3-3")!;
    expect(turn.counters[COUNTER_NAMES.suppressed]).toBe(1);
    expect(turn.counters[COUNTER_NAMES.misuse]).toBe(0);
  });

  // (4) Forced/simulated leak path triggers Rule A.
  it("forced/simulated leak: directly invoking telemetry with a leaked-id set drives memory_misuse_count", () => {
    process.env[FLAG_ENV] = "true";
    const { emit } = makeSpy();
    const { collector } = makeRecordingCollector();
    const mm = new MemoryManager(
      emit,
      {},
      undefined,
      constantResolver({ mode: "cautious", reason: "stub_cautious", inputsObserved: ["currentUserText"] }),
      collector,
    );

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-18T00:00:00Z"));
    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content: "sensitive affective record",
      summary: "sensitive affective",
      source: "user_speech",
      confidence: 0.45,
      sensitivity: "high",
      tags: ["affect:hurt", "topic:ex_partner"],
    });
    vi.advanceTimersByTime(10_000);

    // First, a normal retrieve: the record is suppressed; misuse=0.
    mm.retrieve({ userId, sessionId, layers: ["episodic"], limit: 10 });
    const sessAfterRetrieve = collector.getSessionSnapshot(sessionId)!;
    expect(sessAfterRetrieve.counters[COUNTER_NAMES.suppressed]).toBe(1);
    expect(sessAfterRetrieve.counters[COUNTER_NAMES.misuse]).toBe(0);

    // Reset, then simulate a leak: feed the same suppressed verdict but
    // pretend the record id slipped into the returned set (Rule A path).
    collector.resetForTest();
    const leakedRecord: MemoryRecord = mm.getEpisodicMemory().getAll(userId)[0];
    collector.evaluate({
      sessionId,
      turnId: "turn-leaked",
      nowMs: Date.now(),
      candidates: [
        {
          record: leakedRecord,
          verdict: {
            allowed: false,
            reason: "low_emotional_safety",
            scores: {
              timingFitScore: 0.9,
              emotionalSafetyScore: 0.45,
              combinedScore: 0.405,
              scoreSchemaVersion: "gap09-v1",
            },
            recordId: leakedRecord.id,
            sessionId,
            turnId: "turn-leaked",
          },
          decision: { mode: "cautious", reason: "sim", inputsObserved: ["sim"] },
        },
      ],
      returnedRecordIds: new Set([leakedRecord.id]),
    });

    const sessAfterLeak = collector.getSessionSnapshot(sessionId)!;
    expect(sessAfterLeak.counters[COUNTER_NAMES.misuse]).toBe(1);
    expect(sessAfterLeak.counters[COUNTER_NAMES.suppressed]).toBe(1);
  });

  // (5) totalMatched semantics unchanged.
  it("totalMatched reflects the pre-surfacing candidate count even when telemetry is active", () => {
    process.env[FLAG_ENV] = "true";
    const { emit } = makeSpy();
    const { collector } = makeRecordingCollector();
    const mm = new MemoryManager(
      emit,
      {},
      undefined,
      constantResolver({ mode: "cautious", reason: "stub_cautious", inputsObserved: ["stub"] }),
      collector,
    );

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-18T00:00:00Z"));
    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content: "user mentioned breakup",
      summary: "ex mention",
      source: "user_speech",
      confidence: 0.45,
      sensitivity: "high",
      tags: ["affect:hurt", "topic:ex_partner"],
    });
    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content: "user enjoys morning runs",
      summary: "exercise habit",
      source: "user_speech",
      confidence: 0.7,
      sensitivity: "low",
      tags: ["preference"],
    });
    vi.advanceTimersByTime(10_000);

    const result = mm.retrieve({ userId, sessionId, layers: ["episodic"], limit: 10 });
    expect(result.totalMatched).toBe(2);
    // The non-affective record passes; the affective one is suppressed.
    expect(result.records.length).toBeGreaterThanOrEqual(1);
  });

  // (6) Returned record ordering unchanged.
  it("returned record ordering matches pre-GAP-11 recency-based sort", () => {
    process.env[FLAG_ENV] = "true";
    const { emit } = makeSpy();
    const { collector } = makeRecordingCollector();
    const mm = new MemoryManager(
      emit,
      {},
      undefined,
      constantResolver({ mode: "normal", reason: "stub_normal", inputsObserved: ["stub"] }),
      collector,
    );

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-18T00:00:00Z"));
    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content: "earlier",
      summary: "earlier",
      source: "user_speech",
      confidence: 0.7,
      sensitivity: "low",
      tags: ["preference"],
    });
    vi.advanceTimersByTime(60_000);
    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content: "later",
      summary: "later",
      source: "user_speech",
      confidence: 0.7,
      sensitivity: "low",
      tags: ["preference"],
    });
    vi.advanceTimersByTime(10_000);

    const result = mm.retrieve({ userId, sessionId, layers: ["episodic"], limit: 10 });
    expect(result.records.map((r) => r.summary)).toEqual(["later", "earlier"]);
  });

  // (7) Telemetry failure does not affect retrieve.
  it("a throwing telemetry collector does not throw out of retrieve and does not change returned records", () => {
    process.env[FLAG_ENV] = "true";
    const { emit } = makeSpy();
    const explodingCollector: MemoryTelemetryCollector = {
      evaluate: () => { throw new Error("collector deliberately broken"); },
      getTurnSnapshot: () => undefined,
      getSessionSnapshot: () => undefined,
      subscribe: () => undefined,
      resetForTest: () => undefined,
    };
    const mm = new MemoryManager(
      emit,
      {},
      undefined,
      constantResolver({ mode: "normal", reason: "stub", inputsObserved: ["stub"] }),
      explodingCollector,
    );

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-18T00:00:00Z"));
    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content: "user prefers tea",
      summary: "tea preference",
      source: "user_speech",
      confidence: 0.7,
      sensitivity: "low",
      tags: ["preference"],
    });
    vi.advanceTimersByTime(10_000);

    expect(() => mm.retrieve({ userId, sessionId, layers: ["episodic"], limit: 10 })).not.toThrow();
    // Walk the clock past the 5s revisit window so the v1 timing heuristic
    // does not flip the second retrieve into low_timing_fit. The point of
    // this test is that the throwing collector does not corrupt retrieve
    // semantics — it is not a check on the timing axis.
    // 推进时钟越过 5s revisit 窗口，避免 v1 timing 启发式把第二次
    // retrieve 翻成 low_timing_fit。本测试关心的是抛错的 collector
    // 不污染 retrieve 语义，而非 timing 轴。
    vi.advanceTimersByTime(10_000);
    const result = mm.retrieve({ userId, sessionId, layers: ["episodic"], limit: 10 });
    expect(result.records).toHaveLength(1);
  });

  // (8) memoryUseMode appears as a correlation field but does not gate misuse alone.
  it("memoryUseMode (cautious) is recorded as a correlation field on telemetry events but never alone fires Rule A", () => {
    process.env[FLAG_ENV] = "true";
    const { emit } = makeSpy();
    const { collector, events: telEvents } = makeRecordingCollector();
    const mm = new MemoryManager(
      emit,
      {},
      undefined,
      constantResolver({ mode: "cautious", reason: "stub_cautious", inputsObserved: ["currentUserText"] }),
      collector,
    );

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-18T00:00:00Z"));
    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      // Non-sensitive record that GAP-09 will allow even under cautious.
      content: "user enjoys morning runs",
      summary: "exercise habit",
      source: "user_speech",
      confidence: 0.7,
      sensitivity: "low",
      tags: ["preference"],
    });
    vi.advanceTimersByTime(10_000);

    mm.retrieve({ userId, sessionId, layers: ["episodic"], limit: 10 });
    expect(telEvents).toHaveLength(1);
    expect(telEvents[0].memoryUseMode).toBe("cautious");
    expect(telEvents[0].memoryUseModeReason).toBe("stub_cautious");
    expect(telEvents[0].misuseDetected).toBe(false);
    const sess = collector.getSessionSnapshot(sessionId)!;
    expect(sess.counters[COUNTER_NAMES.misuse]).toBe(0);
  });

  // (9) Default manager (no injected collector) exposes a working collector via getMemoryTelemetry().
  it("default manager creates an internal telemetry collector accessible via getMemoryTelemetry()", () => {
    process.env[FLAG_ENV] = "true";
    const { emit } = makeSpy();
    const mm = new MemoryManager(
      emit,
      {},
      undefined,
      constantResolver({ mode: "normal", reason: "stub", inputsObserved: ["stub"] }),
    );

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-18T00:00:00Z"));
    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content: "user prefers tea",
      summary: "tea",
      source: "user_speech",
      confidence: 0.7,
      sensitivity: "low",
      tags: ["preference"],
    });
    vi.advanceTimersByTime(10_000);
    mm.retrieve({ userId, sessionId, layers: ["episodic"], limit: 10 });

    const collector = mm.getMemoryTelemetry();
    const sess: MemoryTelemetrySnapshot | undefined = collector.getSessionSnapshot(sessionId);
    expect(sess).toBeDefined();
    expect(sess!.counters[COUNTER_NAMES.allowed]).toBe(1);
  });
});
