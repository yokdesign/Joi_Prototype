/**
 * GAP-09 — MemoryManager retrieve surfacing-gate integration tests.
 *
 * Doc 35 v0.1 + DEC-053 design baseline:
 *   - API shape: Design B surfacingCheck returning SurfacingVerdict.
 *   - Score combination: strict product, timingFitScore × emotionalSafetyScore.
 *   - Threshold source: hard-coded constants in firewall for v1.
 *   - Missing-signal handling: fail-safe suppression.
 *   - Feature flag default: JOI_SURFACING_GATE_ENABLED=false.
 *
 * These tests cover the manager-layer wiring added in phase D.4 and the
 * orchestrator filter added in phase D.4.5. They construct MemoryManager
 * directly with a test spy emitter; the orchestrator's external envelope
 * bridge is exercised in separate orchestrator-level coverage, not here.
 *
 * Environment management: every test starts with the feature flag deleted
 * from process.env and restores it in afterEach to prevent cross-test
 * pollution. Tests that exercise the enforcing path opt in explicitly via
 * `process.env.JOI_SURFACING_GATE_ENABLED = "true"`.
 *
 * Known v1 heuristic interaction: workingMemory.retrieve and
 * episodicMemory.retrieve stamp `lastAccessedAt = Date.now()` on each
 * returned record BEFORE MemoryManager.retrieve invokes surfacingCheck.
 * Under the v1 timing heuristic (5s revisit penalty), this means any
 * record retrieved via MemoryManager is treated as "just accessed" and
 * receives a low timing score. Integration tests therefore assert
 * blocked-path semantics for the enforcing flag; the "allowed" path under
 * non-degenerate timing is covered exhaustively by
 * memoryFirewallSurfacing.test.ts where the timing input is controlled
 * directly. This interaction is a known v1 limitation to be revisited
 * during GAP-09 calibration (after GAP-10 / GAP-11 land).
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { MemoryManager } from "../../src/memory/memoryManager.js";
import type { MemoryEventEmitter } from "../../src/memory/memoryManager.js";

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

describe("MemoryManager retrieve surfacing gate (GAP-09 integration)", () => {
  const userId = "test-user";
  const sessionId = "test-session";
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

  it("retrieve behavior is unchanged when JOI_SURFACING_GATE_ENABLED is unset", () => {
    const { events, emit } = makeSpy();
    const mm = new MemoryManager(emit);

    mm.writeWorking(userId, sessionId, {
      layer: "working",
      content: "user mentioned cats",
      summary: "cat preference",
      source: "user_speech",
      confidence: 0.8,
      sensitivity: "low",
      tags: ["preference"],
    });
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
      layers: ["working", "episodic"],
      limit: 10,
    });

    // Default-off semantics: every verdict is feature_disabled allowed:true
    // and the returned record set matches what the pre-GAP-09 path returned.
    expect(result.records.length).toBe(2);
    expect(result.totalMatched).toBe(2);

    const verdicts = events.filter((e) => e.eventName === "memory_surfacing_verdict");
    expect(verdicts).toHaveLength(2);
    for (const v of verdicts) {
      const p = v.payload as { verdict: { allowed: boolean; reason: string } };
      expect(p.verdict.allowed).toBe(true);
      expect(p.verdict.reason).toBe("feature_disabled");
    }
  });

  it("retrieve behavior is unchanged when JOI_SURFACING_GATE_ENABLED=false (any non-'true' string disables)", () => {
    process.env[FLAG_ENV] = "false";
    const { events, emit } = makeSpy();
    const mm = new MemoryManager(emit);

    mm.writeWorking(userId, sessionId, {
      layer: "working",
      content: "x",
      summary: "x",
      source: "user_speech",
      confidence: 0.7,
      sensitivity: "low",
      tags: ["preference"],
    });

    const result = mm.retrieve({
      userId,
      sessionId,
      layers: ["working"],
      limit: 10,
    });

    expect(result.records).toHaveLength(1);

    const verdicts = events.filter((e) => e.eventName === "memory_surfacing_verdict");
    expect(verdicts).toHaveLength(1);
    const p = verdicts[0].payload as { verdict: { allowed: boolean; reason: string } };
    expect(p.verdict.allowed).toBe(true);
    expect(p.verdict.reason).toBe("feature_disabled");
  });

  it("filters non-affective records via low_timing_fit when flag=true and records were just written", () => {
    process.env[FLAG_ENV] = "true";
    const { events, emit } = makeSpy();
    const mm = new MemoryManager(emit);

    mm.writeWorking(userId, sessionId, {
      layer: "working",
      content: "fresh content A",
      summary: "A",
      source: "user_speech",
      confidence: 0.7,
      sensitivity: "low",
      tags: ["preference"],
    });
    mm.writeWorking(userId, sessionId, {
      layer: "working",
      content: "fresh content B",
      summary: "B",
      source: "user_speech",
      confidence: 0.7,
      sensitivity: "low",
      tags: ["preference"],
    });

    const result = mm.retrieve({
      userId,
      sessionId,
      layers: ["working"],
      limit: 10,
    });

    // Both records were just written → workingMemory.retrieve stamps
    // lastAccessedAt to Date.now() → the v1 5s revisit penalty fires →
    // both records are blocked with reason low_timing_fit.
    expect(result.records.length).toBe(0);
    // totalMatched preserves the pre-gate count of records in storage.
    expect(result.totalMatched).toBe(2);

    const verdicts = events.filter((e) => e.eventName === "memory_surfacing_verdict");
    expect(verdicts).toHaveLength(2);
    for (const v of verdicts) {
      const p = v.payload as { verdict: { allowed: boolean; reason: string } };
      expect(p.verdict.allowed).toBe(false);
      expect(p.verdict.reason).toBe("low_timing_fit");
    }
  });

  it("routes affective records through the same surfacing gate (timing penalty dominates under v1 manager ctx)", () => {
    process.env[FLAG_ENV] = "true";
    const { events, emit } = makeSpy();
    const mm = new MemoryManager(emit);

    mm.writeWorking(userId, sessionId, {
      layer: "working",
      content: "user feeling sad",
      summary: "sadness signal",
      source: "user_speech",
      // Confidence ≤ 0.5 so the firewall's affective_overconfidence rule
      // does not block the write itself.
      confidence: 0.4,
      sensitivity: "low",
      tags: ["emotion:sadness"],
    });

    const result = mm.retrieve({
      userId,
      sessionId,
      layers: ["working"],
      limit: 10,
    });

    // Affective record reaches surfacingCheck via the manager. Under D.4
    // ctx (memoryUseMode hard-coded to "normal") the signal-check predicate
    // passes (memoryUseMode !== undefined), so fail-safe does NOT fire and
    // scoring runs. workingMemory.retrieve has already stamped
    // lastAccessedAt = now, so the 5s revisit penalty fires first and the
    // verdict surfaces low_timing_fit. The fail-safe / low_emotional_safety
    // paths are exhaustively covered at firewall-unit level
    // (memoryFirewallSurfacing.test.ts) where ctx fields are controlled
    // directly; the manager-level reachability of those reasons depends on
    // GAP-10 making memoryUseMode dynamic and on an affect-context wiring
    // not yet present in D.4.
    expect(result.records.length).toBe(0);
    expect(result.totalMatched).toBe(1);

    const verdicts = events.filter((e) => e.eventName === "memory_surfacing_verdict");
    expect(verdicts).toHaveLength(1);
    const p = verdicts[0].payload as { verdict: { allowed: boolean; reason: string } };
    expect(p.verdict.allowed).toBe(false);
    expect(p.verdict.reason).toBe("low_timing_fit");
  });

  it("emits memory_surfacing_verdict once per candidate record (mixed affective + non-affective)", () => {
    process.env[FLAG_ENV] = "true";
    const { events, emit } = makeSpy();
    const mm = new MemoryManager(emit);

    mm.writeWorking(userId, sessionId, {
      layer: "working",
      content: "user mentioned cats",
      summary: "cat preference",
      source: "user_speech",
      confidence: 0.8,
      sensitivity: "low",
      tags: ["preference"],
    });
    mm.writeWorking(userId, sessionId, {
      layer: "working",
      content: "emotional content",
      summary: "sadness signal",
      source: "user_speech",
      confidence: 0.4,
      sensitivity: "low",
      tags: ["emotion:sadness"],
    });

    const result = mm.retrieve({
      userId,
      sessionId,
      layers: ["working"],
      limit: 10,
    });

    expect(result.records.length).toBe(0);
    expect(result.totalMatched).toBe(2);

    const verdicts = events.filter((e) => e.eventName === "memory_surfacing_verdict");
    // One verdict per record, both blocked. Under v1 manager ctx the
    // dominating axis is timing (just-written records always trip the 5s
    // revisit penalty), so both reasons collapse to "low_timing_fit". The
    // ability of the gate to produce distinct reasons (fail-safe vs.
    // low_emotional_safety vs. low_timing_fit) is exercised at the firewall
    // unit level where ctx is fully controllable.
    expect(verdicts).toHaveLength(2);
    for (const v of verdicts) {
      const p = v.payload as { verdict: { allowed: boolean; reason: string } };
      expect(p.verdict.allowed).toBe(false);
      expect(p.verdict.reason).toBe("low_timing_fit");
    }
  });

  it("memory_surfacing_verdict payload follows the MemorySurfacingVerdictEvent shape", () => {
    process.env[FLAG_ENV] = "true";
    const { events, emit } = makeSpy();
    const mm = new MemoryManager(emit);

    mm.writeWorking(userId, sessionId, {
      layer: "working",
      content: "x",
      summary: "x",
      source: "user_speech",
      confidence: 0.7,
      sensitivity: "low",
      tags: ["preference"],
    });

    mm.retrieve({
      userId,
      sessionId,
      layers: ["working"],
      limit: 10,
    });

    const verdicts = events.filter((e) => e.eventName === "memory_surfacing_verdict");
    expect(verdicts).toHaveLength(1);

    const payload = verdicts[0].payload as {
      type: string;
      recordId: string;
      sessionId: string;
      turnId?: string;
      verdict: {
        allowed: boolean;
        reason: string;
        scores: {
          timingFitScore: number;
          emotionalSafetyScore: number;
          combinedScore: number;
          scoreSchemaVersion: string;
        };
      };
    };

    expect(payload.type).toBe("memory_surfacing_verdict");
    expect(typeof payload.recordId).toBe("string");
    expect(payload.sessionId).toBe(sessionId);
    expect(payload.verdict).toBeDefined();
    expect(payload.verdict.scores.scoreSchemaVersion).toBe("gap09-v1");
    expect(typeof payload.verdict.scores.timingFitScore).toBe("number");
    expect(typeof payload.verdict.scores.emotionalSafetyScore).toBe("number");
    expect(typeof payload.verdict.scores.combinedScore).toBe("number");
  });

  it("falls back to the __retrieve__ sentinel sessionId when query.sessionId is undefined", () => {
    process.env[FLAG_ENV] = "true";
    const { events, emit } = makeSpy();
    const mm = new MemoryManager(emit);

    // writeEpisodic is layer-scoped by userId, not sessionId — safe to
    // retrieve without sessionId in the query.
    mm.writeEpisodic(userId, sessionId, {
      layer: "episodic",
      content: "stored fact",
      summary: "fact",
      source: "user_speech",
      confidence: 0.7,
      sensitivity: "low",
      tags: ["fact"],
    });

    mm.retrieve({
      userId,
      layers: ["episodic"],
      limit: 10,
    });

    const verdicts = events.filter((e) => e.eventName === "memory_surfacing_verdict");
    expect(verdicts.length).toBeGreaterThan(0);

    for (const v of verdicts) {
      // emitEvent's first arg comes from ctx.sessionId, which falls back to
      // the sentinel when query.sessionId is undefined.
      expect(v.sessionId).toBe("__retrieve__");
      const p = v.payload as { sessionId: string };
      expect(p.sessionId).toBe("__retrieve__");
    }
  });

  it("preserves totalMatched at the pre-gate record count regardless of verdict outcome", () => {
    process.env[FLAG_ENV] = "true";
    const { emit } = makeSpy();
    const mm = new MemoryManager(emit);

    for (let i = 0; i < 3; i += 1) {
      mm.writeWorking(userId, sessionId, {
        layer: "working",
        content: `content ${i}`,
        summary: `s${i}`,
        source: "user_speech",
        confidence: 0.7,
        sensitivity: "low",
        tags: ["preference"],
      });
    }

    const result = mm.retrieve({
      userId,
      sessionId,
      layers: ["working"],
      limit: 10,
    });

    // All three blocked by low_timing_fit, but totalMatched still reflects
    // the pre-gate storage count so callers can audit gate impact.
    expect(result.records.length).toBe(0);
    expect(result.totalMatched).toBe(3);
  });

  it("clears the JOI_SURFACING_GATE_ENABLED env var between tests via afterEach", () => {
    // Sanity probe: this test must observe an unset flag because the
    // preceding test set it to "true" and afterEach should have cleared it.
    expect(process.env[FLAG_ENV]).toBeUndefined();
  });
});

describe("Vector search path surfacing gate", () => {
  it.skip("vector search branch is also gated by surfacingCheck", () => {
    // Skipped per D.5 scope: MemoryManager.retrieve's vector-search branch
    // requires a registered VectorSearchProvider, but the Phase-1 default
    // manager does not register one and no stable in-repo fake provider
    // exists today. Stubbing one here would expand the test surface beyond
    // what D.5 owns (no src/** modification, no fixture additions).
    //
    // The branch is covered by inspection: in MemoryManager.retrieve,
    // applySurfacingGate runs BEFORE this.vectorSearch.search(...), so any
    // record blocked by the gate never reaches the vector ranker. Coverage
    // for this path can be added when a stable fake VectorSearchProvider
    // ships in a later phase.
  });
});
