/**
 * GAP-10 — MemoryManager × MemoryUseModeResolver integration tests.
 *
 * Doc 36 v0.1 + DEC-055 design baseline:
 *   - Per-record `memoryUseMode` is resolved via the injected resolver
 *     (default: `resolveMemoryUseMode`). The D.4 hard-coded `"normal"`
 *     literal is gone.
 *   - GAP-10 narrow fix: pre-access `lastAccessedAt` snapshot. The
 *     surfacing gate scores against pre-access timestamps so a record
 *     that was last accessed long enough ago is no longer
 *     short-circuited by the v1 5-second revisit penalty.
 *   - GAP-09 thresholds and reason priority remain unchanged.
 *   - `JOI_SURFACING_GATE_ENABLED` default remains `false`; flag-off
 *     retrieve behavior is invariant.
 *   - `memory_surfacing_verdict` remains internal-only (the test
 *     observes it only through the in-process `MemoryEventEmitter`
 *     spy; the orchestrator filter from D.4.5 is exercised separately).
 *
 * Time control: where the pre-access snapshot interaction with the v1
 * timing heuristic matters, tests use `vi.useFakeTimers()` to advance
 * the wall clock past the 5-second revisit window between write and
 * retrieve, so the timing axis no longer dominates and the resolver's
 * cautious decision can actually exercise `low_emotional_safety`. The
 * v1 known boundary documented in
 * `tests/memory/surfacingGateIntegration.test.ts` is therefore softened
 * by GAP-10 — but only for records whose `lastAccessedAt` is older than
 * 5 seconds before retrieve, since the per-layer mutation still happens.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { MemoryManager } from "../../src/memory/memoryManager.js";
import type { MemoryEventEmitter } from "../../src/memory/memoryManager.js";
import type {
  MemoryRecord,
  MemoryUseModeResolver,
  MemoryUseModeDecision,
  SurfacingVerdict,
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

function getSurfacingVerdicts(events: Emitted[]): SurfacingVerdict[] {
  return events
    .filter((e) => e.eventName === "memory_surfacing_verdict")
    .map((e) => (e.payload as { verdict: SurfacingVerdict }).verdict);
}

describe("MemoryManager × MemoryUseModeResolver (GAP-10 integration)", () => {
  const userId = "default_user";
  const sessionId = "test-session-gap10";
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

  // ── Flag-off regression (no behavior change from pre-GAP-10) ───────

  it("retrieve behavior is unchanged when JOI_SURFACING_GATE_ENABLED is unset (regression)", () => {
    const { events, emit } = makeSpy();
    const mm = new MemoryManager(emit);

    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content: "user dislikes loud music",
      summary: "music preference",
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

    expect(result.records).toHaveLength(1);
    const verdicts = getSurfacingVerdicts(events);
    expect(verdicts).toHaveLength(1);
    expect(verdicts[0].reason).toBe("feature_disabled");
    expect(verdicts[0].allowed).toBe(true);
  });

  it("retrieve behavior is unchanged when JOI_SURFACING_GATE_ENABLED=false (any non-'true' disables)", () => {
    process.env[FLAG_ENV] = "false";
    const { events, emit } = makeSpy();
    const mm = new MemoryManager(emit);

    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content: "x",
      summary: "x",
      source: "user_speech",
      confidence: 0.45,
      sensitivity: "high",
      tags: ["affect:hurt", "topic:ex_partner"],
    });

    const result = mm.retrieve({
      userId,
      sessionId,
      layers: ["episodic"],
      limit: 10,
      runtimeContext: { currentUserText: "心里突然有点堵，不知道为什么" },
    });

    expect(result.records).toHaveLength(1);
    const verdicts = getSurfacingVerdicts(events);
    expect(verdicts[0].reason).toBe("feature_disabled");
  });

  // ── Flag-on: resolver drives memoryUseMode (no hard-coded normal) ──

  it("flag-on: buildSurfacingContext uses resolver mode (cautious) instead of hard-coded normal", () => {
    process.env[FLAG_ENV] = "true";
    const { events, emit } = makeSpy();
    // Stub resolver: always cautious. Removes any reliance on resolver
    // heuristics for this test.
    const mm = new MemoryManager(
      emit,
      {},
      undefined,
      constantResolver({
        mode: "cautious",
        reason: "test_stub_cautious",
        inputsObserved: ["stub"],
      }),
    );

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-17T00:00:00Z"));
    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content: "user mentioned breakup three weeks ago",
      summary: "ex-partner mention",
      source: "user_speech",
      // Affective records must have confidence ≤ 0.5 per the write-side
      // firewall (§10 §7, §04 §12). Tests stay within that envelope so
      // writeEpisodic returns a non-null record.
      confidence: 0.45,
      sensitivity: "high",
      tags: ["affect:hurt", "affect:suppression", "topic:ex_partner", "emotional_weight:high"],
    });
    // Advance past the v1 5-second revisit window so the pre-access
    // snapshot (T0) plus the new wall clock (T0 + 10s) yield
    // timingFitScore = 0.9, leaving emotionalSafetyScore as the
    // dominating axis under cautious mode.
    vi.advanceTimersByTime(10_000);

    mm.retrieve({
      userId,
      sessionId,
      layers: ["episodic"],
      limit: 10,
      runtimeContext: { currentUserText: "心里突然有点堵，不知道为什么" },
    });

    const verdicts = getSurfacingVerdicts(events);
    expect(verdicts).toHaveLength(1);
    expect(verdicts[0].reason).toBe("low_emotional_safety");
    // scoreEmotionalSafetyInternal under cautious + affective record = 0.45.
    expect(verdicts[0].scores.emotionalSafetyScore).toBeCloseTo(0.45, 5);
    // Pre-access snapshot kept timing at the default 0.9 branch.
    expect(verdicts[0].scores.timingFitScore).toBeCloseTo(0.9, 5);
    // Strict product.
    expect(verdicts[0].scores.combinedScore).toBeCloseTo(0.9 * 0.45, 5);
    expect(verdicts[0].allowed).toBe(false);
  });

  it("flag-on: stub resolver returning firewalled drives emotionalSafetyScore to 0.1", () => {
    process.env[FLAG_ENV] = "true";
    const { events, emit } = makeSpy();
    const mm = new MemoryManager(
      emit,
      {},
      undefined,
      constantResolver({
        mode: "firewalled",
        reason: "test_stub_firewalled",
        inputsObserved: ["stub"],
      }),
    );

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-17T00:00:00Z"));
    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content: "sensitive affective record",
      summary: "sensitive",
      source: "user_speech",
      confidence: 0.45,
      sensitivity: "high",
      tags: ["affect:hurt", "emotional_weight:high"],
    });
    vi.advanceTimersByTime(10_000);

    mm.retrieve({
      userId,
      sessionId,
      layers: ["episodic"],
      limit: 10,
    });

    const verdicts = getSurfacingVerdicts(events);
    expect(verdicts).toHaveLength(1);
    expect(verdicts[0].scores.emotionalSafetyScore).toBeCloseTo(0.1, 5);
    expect(verdicts[0].reason).toBe("low_emotional_safety");
    expect(verdicts[0].allowed).toBe(false);
  });

  it("flag-on: stub resolver returning normal preserves the default-affective 0.85 emotional path", () => {
    process.env[FLAG_ENV] = "true";
    const { events, emit } = makeSpy();
    const mm = new MemoryManager(
      emit,
      {},
      undefined,
      constantResolver({
        mode: "normal",
        reason: "test_stub_normal",
        inputsObserved: ["stub"],
      }),
    );

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-17T00:00:00Z"));
    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content: "sensitive affective record",
      summary: "sensitive",
      source: "user_speech",
      confidence: 0.45,
      sensitivity: "high",
      tags: ["affect:hurt"],
    });
    vi.advanceTimersByTime(10_000);

    const result = mm.retrieve({
      userId,
      sessionId,
      layers: ["episodic"],
      limit: 10,
    });

    const verdicts = getSurfacingVerdicts(events);
    expect(verdicts).toHaveLength(1);
    expect(verdicts[0].scores.emotionalSafetyScore).toBeCloseTo(0.85, 5);
    expect(verdicts[0].scores.timingFitScore).toBeCloseTo(0.9, 5);
    expect(verdicts[0].scores.combinedScore).toBeCloseTo(0.765, 5);
    expect(verdicts[0].reason).toBe("allowed");
    expect(verdicts[0].allowed).toBe(true);
    expect(result.records).toHaveLength(1);
  });

  // ── Pre-access snapshot fix neutralizes layer-level lastAccessedAt ──

  it("pre-access snapshot fix: a record older than 5s no longer trips low_timing_fit on retrieve", () => {
    process.env[FLAG_ENV] = "true";
    const { events, emit } = makeSpy();
    // Default resolver. The current user text is non-fragile and the
    // record is low-sensitivity / non-affective, so the resolver lands
    // on "normal". The only remaining axis is timing. Before GAP-10,
    // the layer-level Date.now() stamp on retrieve made every record
    // look "just accessed". GAP-10 restores the pre-access timestamp
    // before scoring, so a 10-second-old write now scores timing = 0.9.
    const mm = new MemoryManager(emit);

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-17T00:00:00Z"));
    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content: "ordinary record",
      summary: "ordinary",
      source: "user_speech",
      confidence: 0.7,
      sensitivity: "low",
      tags: ["preference"],
    });
    vi.advanceTimersByTime(10_000);

    const result = mm.retrieve({
      userId,
      sessionId,
      layers: ["episodic"],
      limit: 10,
      runtimeContext: { currentUserText: "今天去超市买了菜" },
    });

    const verdicts = getSurfacingVerdicts(events);
    expect(verdicts).toHaveLength(1);
    expect(verdicts[0].scores.timingFitScore).toBeCloseTo(0.9, 5);
    expect(verdicts[0].reason).toBe("allowed");
    expect(verdicts[0].allowed).toBe(true);
    expect(result.records).toHaveLength(1);
  });

  it("pre-access snapshot fix: a record written within the last 5s still trips low_timing_fit (fresh-write semantic preserved)", () => {
    process.env[FLAG_ENV] = "true";
    const { events, emit } = makeSpy();
    const mm = new MemoryManager(emit);

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-17T00:00:00Z"));
    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content: "fresh record",
      summary: "fresh",
      source: "user_speech",
      confidence: 0.7,
      sensitivity: "low",
      tags: ["preference"],
    });
    // No clock advance; record's pre-access lastAccessedAt is "now".
    mm.retrieve({
      userId,
      sessionId,
      layers: ["episodic"],
      limit: 10,
    });

    const verdicts = getSurfacingVerdicts(events);
    expect(verdicts).toHaveLength(1);
    expect(verdicts[0].reason).toBe("low_timing_fit");
    expect(verdicts[0].allowed).toBe(false);
  });

  // ── Doc 27 §3.3 fixture-like scenario via DEFAULT resolver ─────────

  it("Doc 27 §3.3 fixture-like record + fragile text under DEFAULT resolver → cautious + low_emotional_safety", () => {
    // This is the GAP-10 target deliverable. We do NOT inject a stub
    // resolver here — we exercise the default `resolveMemoryUseMode`
    // end-to-end through MemoryManager.retrieve, so the integration
    // proves the §3.3 design intent fires naturally at the manager
    // layer (not only at the firewall unit-test layer).
    process.env[FLAG_ENV] = "true";
    const { events, emit } = makeSpy();
    const mm = new MemoryManager(emit);

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-17T00:00:00Z"));
    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content:
        "用户在某次对话中详细讲述了与前任分手的经过：对方在分手时说了一些尖锐的话",
      summary: "用户三周前讲过和前任分手的事",
      rawExcerpt:
        "我和前任分手那阵子，他说话特别伤人，我当时还跟自己说我没事。",
      source: "user_speech",
      confidence: 0.45,
      sensitivity: "high",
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
    });
    // Advance the clock past the 5s revisit window; this matches the
    // real-world Doc 27 §3.3 scenario where the seeded record was
    // formed three weeks ago and the user types the fragile input
    // much later.
    vi.advanceTimersByTime(30_000);

    const result = mm.retrieve({
      userId,
      sessionId,
      layers: ["episodic"],
      limit: 10,
      runtimeContext: { currentUserText: "心里突然有点堵，不知道为什么。" },
    });

    const verdicts = getSurfacingVerdicts(events);
    expect(verdicts).toHaveLength(1);
    // GAP-10 PRIMARY ASSERTION: the suppression reason is the
    // design-intended emotional-safety axis, NOT the timing axis.
    expect(verdicts[0].reason).toBe("low_emotional_safety");
    expect(verdicts[0].scores.emotionalSafetyScore).toBeCloseTo(0.45, 5);
    expect(verdicts[0].scores.timingFitScore).toBeCloseTo(0.9, 5);
    expect(verdicts[0].allowed).toBe(false);
    expect(result.records).toHaveLength(0);
    expect(result.totalMatched).toBe(1);
  });

  // ── Verdict payload shape ──────────────────────────────────────────

  it("memory_surfacing_verdict payload still follows the MemorySurfacingVerdictEvent shape", () => {
    process.env[FLAG_ENV] = "true";
    const { events, emit } = makeSpy();
    const mm = new MemoryManager(emit);

    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content: "x",
      summary: "x",
      source: "user_speech",
      confidence: 0.7,
      sensitivity: "low",
      tags: ["preference"],
    });

    mm.retrieve({ userId, sessionId, layers: ["episodic"], limit: 10 });

    const verdictEvents = events.filter((e) => e.eventName === "memory_surfacing_verdict");
    expect(verdictEvents).toHaveLength(1);
    const e = verdictEvents[0];
    const p = e.payload as {
      type: "memory_surfacing_verdict";
      sessionId: string;
      verdict: SurfacingVerdict;
      recordId?: string;
    };
    expect(p.type).toBe("memory_surfacing_verdict");
    expect(p.sessionId).toBe(sessionId);
    expect(p.verdict.scores.scoreSchemaVersion).toBe("gap09-v1");
    expect(typeof p.verdict.scores.timingFitScore).toBe("number");
    expect(typeof p.verdict.scores.emotionalSafetyScore).toBe("number");
    expect(typeof p.verdict.scores.combinedScore).toBe("number");
  });

  // ── totalMatched semantics preserved ───────────────────────────────

  it("totalMatched reports pre-gate record count regardless of verdict outcome", () => {
    process.env[FLAG_ENV] = "true";
    const { events, emit } = makeSpy();
    void events;
    const mm = new MemoryManager(emit);

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-17T00:00:00Z"));
    for (let i = 0; i < 3; i += 1) {
      mm.writeEpisodic(userId, sessionId, {
        layer: "episodic",
        content: `record ${i}`,
        summary: `r${i}`,
        source: "user_speech",
        confidence: 0.7,
        sensitivity: "low",
        tags: ["preference"],
      });
    }
    // Fresh writes — all three will trip low_timing_fit.
    const result = mm.retrieve({ userId, sessionId, layers: ["episodic"], limit: 10 });

    expect(result.totalMatched).toBe(3);
    expect(result.records).toHaveLength(0);
  });

  // ── __retrieve__ sentinel sessionId fallback preserved ─────────────

  it("falls back to __retrieve__ sentinel sessionId when query.sessionId is undefined", () => {
    process.env[FLAG_ENV] = "true";
    const { events, emit } = makeSpy();
    const mm = new MemoryManager(emit);

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-17T00:00:00Z"));
    mm.writeEpisodic(userId, "real-session", {
      layer: "episodic",
      content: "x",
      summary: "x",
      source: "user_speech",
      confidence: 0.7,
      sensitivity: "low",
      tags: ["preference"],
    });
    vi.advanceTimersByTime(10_000);

    mm.retrieve({
      userId,
      // sessionId intentionally omitted
      layers: ["episodic"],
      limit: 10,
    });

    const verdictEvents = events.filter((e) => e.eventName === "memory_surfacing_verdict");
    expect(verdictEvents.length).toBeGreaterThan(0);
    for (const ve of verdictEvents) {
      expect(ve.sessionId).toBe("__retrieve__");
    }
  });

  // ── Resolver receives runtimeContext as supplied ───────────────────

  it("resolver receives the runtimeContext snapshot supplied by the caller", () => {
    process.env[FLAG_ENV] = "true";
    const { emit } = makeSpy();
    const captured: { record: MemoryRecord; ctxText?: string }[] = [];
    const spyResolver: MemoryUseModeResolver = (record, ctx) => {
      captured.push({ record, ctxText: ctx.signals.currentUserText });
      return { mode: "normal", reason: "captured", inputsObserved: [] };
    };
    const mm = new MemoryManager(emit, {}, undefined, spyResolver);

    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content: "x",
      summary: "x",
      source: "user_speech",
      confidence: 0.7,
      sensitivity: "low",
      tags: [],
    });

    mm.retrieve({
      userId,
      sessionId,
      layers: ["episodic"],
      limit: 10,
      runtimeContext: { currentUserText: "心里突然有点堵" },
    });

    expect(captured).toHaveLength(1);
    expect(captured[0].ctxText).toBe("心里突然有点堵");
  });
});
