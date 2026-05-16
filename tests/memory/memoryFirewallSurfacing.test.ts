/**
 * GAP-09 — MemoryFirewall.surfacingCheck unit tests.
 *
 * Doc 35 v0.1 + DEC-053 design baseline:
 *   - API shape: Design B surfacingCheck returning SurfacingVerdict.
 *   - Score combination: strict product, timingFitScore × emotionalSafetyScore.
 *   - Threshold source: hard-coded constants in firewall for v1.
 *   - Missing-signal handling: fail-safe suppression.
 *   - Feature flag default: JOI_SURFACING_GATE_ENABLED=false.
 *
 * These tests target the firewall as a pure function — no MemoryManager,
 * no process.env, no event emission. The manager-layer integration
 * (retrieve filter, env parsing, verdict event) is covered by
 * surfacingGateIntegration.test.ts.
 *
 * Existing check() write-side semantics are deliberately not duplicated
 * here; one light regression assertion is included to prove that adding
 * surfacingCheck did not perturb the admission gate.
 */

import { describe, it, expect } from "vitest";
import { MemoryFirewall } from "../../src/memory/memoryFirewall.js";
import type {
  MemoryRecord,
  SurfacingContext,
} from "../../src/memory/memoryTypes.js";

function makeRecord(overrides: Partial<MemoryRecord> = {}): MemoryRecord {
  const now = Date.now();
  return {
    id: overrides.id ?? "rec-default",
    userId: overrides.userId ?? "user-default",
    layer: overrides.layer ?? "episodic",
    content: overrides.content ?? "neutral content",
    summary: overrides.summary ?? "neutral summary",
    rawExcerpt: overrides.rawExcerpt,
    confidence: overrides.confidence ?? 0.7,
    sensitivity: overrides.sensitivity ?? "low",
    // Default lastAccessedAt is well outside the 5s revisit window so that
    // timing-fit does not accidentally fire in unrelated tests.
    createdAt: overrides.createdAt ?? now - 60_000,
    updatedAt: overrides.updatedAt ?? now - 60_000,
    lastAccessedAt: overrides.lastAccessedAt ?? now - 60_000,
    decayPolicy: overrides.decayPolicy ?? "linear",
    source: overrides.source ?? "user_speech",
    tags: overrides.tags ?? [],
    metadata: overrides.metadata ?? {},
  };
}

function makeCtx(overrides: Partial<SurfacingContext> = {}): SurfacingContext {
  return {
    sessionId: overrides.sessionId ?? "sess-default",
    turnId: overrides.turnId,
    nowMs: overrides.nowMs ?? Date.now(),
    currentUserText: overrides.currentUserText,
    currentAffectLabel: overrides.currentAffectLabel,
    currentAffectIntensity: overrides.currentAffectIntensity,
    recentAffectWindow: overrides.recentAffectWindow,
    memoryUseMode: overrides.memoryUseMode,
    // Default to enabled so individual tests can opt out by setting false.
    surfacingGateEnabled: overrides.surfacingGateEnabled ?? true,
  };
}

describe("MemoryFirewall.surfacingCheck (GAP-09)", () => {
  const firewall = new MemoryFirewall();

  it("short-circuits to feature_disabled when surfacingGateEnabled is false", () => {
    const verdict = firewall.surfacingCheck(
      makeRecord({ tags: ["emotion:sadness"] }),
      makeCtx({ surfacingGateEnabled: false }),
    );

    expect(verdict.allowed).toBe(true);
    expect(verdict.reason).toBe("feature_disabled");
    expect(verdict.scores.timingFitScore).toBe(1);
    expect(verdict.scores.emotionalSafetyScore).toBe(1);
    expect(verdict.scores.combinedScore).toBe(1);
    expect(verdict.scores.scoreSchemaVersion).toBe("gap09-v1");
  });

  it("feature_disabled takes priority over fail-safe when ctx lacks affect signals", () => {
    // Affective record + zero affect signals in ctx. With the flag off the
    // gate must NOT fail-safe — it must return allowed:true reason:feature_disabled.
    const verdict = firewall.surfacingCheck(
      makeRecord({ layer: "affective", tags: ["emotion:fear"] }),
      makeCtx({
        surfacingGateEnabled: false,
        currentAffectLabel: undefined,
        currentAffectIntensity: undefined,
        memoryUseMode: undefined,
      }),
    );

    expect(verdict.allowed).toBe(true);
    expect(verdict.reason).toBe("feature_disabled");
  });

  it("triggers missing_signal_fail_safe for affective records when ctx has no affect signals", () => {
    const verdict = firewall.surfacingCheck(
      makeRecord({ tags: ["emotion:sadness"] }),
      makeCtx({
        surfacingGateEnabled: true,
        currentAffectLabel: undefined,
        currentAffectIntensity: undefined,
        memoryUseMode: undefined,
      }),
    );

    expect(verdict.allowed).toBe(false);
    expect(verdict.reason).toBe("missing_signal_fail_safe");
    expect(verdict.scores.timingFitScore).toBe(0);
    expect(verdict.scores.emotionalSafetyScore).toBe(0);
    expect(verdict.scores.combinedScore).toBe(0);
    expect(verdict.scores.scoreSchemaVersion).toBe("gap09-v1");
  });

  it("does NOT fail-safe non-affective records when ctx has no affect signals", () => {
    const verdict = firewall.surfacingCheck(
      makeRecord({ tags: ["preference"] }),
      makeCtx({
        surfacingGateEnabled: true,
        currentAffectLabel: undefined,
        currentAffectIntensity: undefined,
        memoryUseMode: undefined,
      }),
    );

    expect(verdict.reason).not.toBe("missing_signal_fail_safe");
    expect(verdict.allowed).toBe(true);
    expect(verdict.reason).toBe("allowed");
  });

  it("blocks with low_timing_fit when record shares ctx.turnId (same-turn resurface)", () => {
    const verdict = firewall.surfacingCheck(
      makeRecord({ metadata: { turnId: "turn-77" }, lastAccessedAt: Date.now() - 60_000 }),
      makeCtx({ surfacingGateEnabled: true, turnId: "turn-77" }),
    );

    expect(verdict.allowed).toBe(false);
    expect(verdict.reason).toBe("low_timing_fit");
    expect(verdict.scores.timingFitScore).toBeLessThan(0.5);
  });

  it("blocks with low_timing_fit when record was accessed within the last 5 seconds", () => {
    const now = Date.now();
    const verdict = firewall.surfacingCheck(
      makeRecord({ lastAccessedAt: now - 1_000 }),
      makeCtx({ surfacingGateEnabled: true, nowMs: now }),
    );

    expect(verdict.allowed).toBe(false);
    expect(verdict.reason).toBe("low_timing_fit");
    expect(verdict.scores.timingFitScore).toBeLessThan(0.5);
  });

  it("blocks with low_emotional_safety for affective records under firewalled memoryUseMode", () => {
    const verdict = firewall.surfacingCheck(
      makeRecord({ tags: ["emotion:fear"] }),
      makeCtx({ surfacingGateEnabled: true, memoryUseMode: "firewalled" }),
    );

    expect(verdict.allowed).toBe(false);
    expect(verdict.reason).toBe("low_emotional_safety");
    expect(verdict.scores.emotionalSafetyScore).toBeLessThan(0.5);
    // Timing should remain above its threshold (no same-turn / no 5s revisit).
    expect(verdict.scores.timingFitScore).toBeGreaterThanOrEqual(0.5);
  });

  it("blocks with low_emotional_safety for affective records under cautious memoryUseMode", () => {
    const verdict = firewall.surfacingCheck(
      makeRecord({ source: "emotion_authority", layer: "affective" }),
      makeCtx({ surfacingGateEnabled: true, memoryUseMode: "cautious" }),
    );

    expect(verdict.allowed).toBe(false);
    expect(verdict.reason).toBe("low_emotional_safety");
    expect(verdict.scores.emotionalSafetyScore).toBeLessThan(0.5);
  });

  it("blocks with low_emotional_safety for affective records when current affect intensity is high", () => {
    const verdict = firewall.surfacingCheck(
      makeRecord({ tags: ["affect:joy"] }),
      makeCtx({ surfacingGateEnabled: true, currentAffectIntensity: 0.8 }),
    );

    expect(verdict.allowed).toBe(false);
    expect(verdict.reason).toBe("low_emotional_safety");
    expect(verdict.scores.emotionalSafetyScore).toBeLessThan(0.5);
  });

  it("computes combinedScore as the strict product of timing × emotional", () => {
    // Affective record + currentAffectLabel only → emotional defaults to 0.85
    // (no firewalled/cautious mode, no high intensity); timing defaults to 0.9.
    const verdict = firewall.surfacingCheck(
      makeRecord({ tags: ["emotion:calm"] }),
      makeCtx({
        surfacingGateEnabled: true,
        memoryUseMode: "normal",
        currentAffectLabel: "calm",
      }),
    );

    expect(verdict.scores.combinedScore).toBeCloseTo(
      verdict.scores.timingFitScore * verdict.scores.emotionalSafetyScore,
      10,
    );
  });

  it("prioritizes low_timing_fit over low_emotional_safety when both axes fall below threshold", () => {
    // Same-turn (timing=0.3) AND firewalled affective (emotional=0.1) — both
    // below 0.5. Reason priority must surface low_timing_fit first per D.3.
    const verdict = firewall.surfacingCheck(
      makeRecord({ tags: ["emotion:fear"], metadata: { turnId: "turn-1" } }),
      makeCtx({
        surfacingGateEnabled: true,
        turnId: "turn-1",
        memoryUseMode: "firewalled",
      }),
    );

    expect(verdict.allowed).toBe(false);
    expect(verdict.reason).toBe("low_timing_fit");
    expect(verdict.scores.timingFitScore).toBeLessThan(0.5);
    expect(verdict.scores.emotionalSafetyScore).toBeLessThan(0.5);
  });

  it("returns allowed with reason 'allowed' for safe non-affective records under normal conditions", () => {
    const now = Date.now();
    const verdict = firewall.surfacingCheck(
      makeRecord({ tags: ["preference"], lastAccessedAt: now - 60_000 }),
      makeCtx({ surfacingGateEnabled: true, nowMs: now }),
    );

    expect(verdict.allowed).toBe(true);
    expect(verdict.reason).toBe("allowed");
    expect(verdict.scores.timingFitScore).toBeGreaterThanOrEqual(0.5);
    expect(verdict.scores.emotionalSafetyScore).toBeGreaterThanOrEqual(0.5);
    expect(verdict.scores.combinedScore).toBeGreaterThanOrEqual(0.5);
    expect(verdict.scores.scoreSchemaVersion).toBe("gap09-v1");
  });

  it("passes verdict identifiers through (recordId / sessionId / turnId)", () => {
    const verdict = firewall.surfacingCheck(
      makeRecord({ id: "rec-42", lastAccessedAt: Date.now() - 60_000 }),
      makeCtx({
        sessionId: "sess-99",
        turnId: "turn-11",
        surfacingGateEnabled: true,
      }),
    );

    expect(verdict.recordId).toBe("rec-42");
    expect(verdict.sessionId).toBe("sess-99");
    expect(verdict.turnId).toBe("turn-11");
  });

  it("low_combined_score reason path is reserved (unreachable under v1 heuristic by design)", () => {
    // v1 scoring functions emit either:
    //   - timing ∈ {0.2, 0.3, 0.9} and emotional ∈ {0.1, 0.4, 0.45, 0.85, 1.0}
    // The only "both axes pass the 0.5 floor" combination is (timing=0.9,
    // emotional ∈ {0.85, 1.0}), whose product is 0.765 or 0.9 — both above
    // 0.5. Therefore low_combined_score cannot fire in v1; one of the axis
    // reasons always wins first. This assertion documents the unreachable
    // branch so calibrators replacing the heuristic in a later phase notice
    // it. The code path is retained in firewall for future calibrations.
    const passingCtx = makeCtx({
      surfacingGateEnabled: true,
      currentAffectLabel: "neutral",
    });
    const passingRecord = makeRecord({
      tags: ["preference"],
      lastAccessedAt: Date.now() - 60_000,
    });

    const verdict = firewall.surfacingCheck(passingRecord, passingCtx);
    expect(verdict.reason).not.toBe("low_combined_score");
  });

  it("does not change existing check() admission behavior for safe content (regression)", () => {
    // Light regression: confirm the write-side admission gate still answers
    // allowed for a vanilla candidate. surfacingCheck is independent and must
    // not perturb check() semantics.
    const verdict = firewall.check({
      content: "safe content",
      summary: "summary",
      layer: "episodic",
      confidence: 0.7,
      sensitivity: "low",
      source: "user_speech",
      tags: ["test"],
    });

    expect(verdict.allowed).toBe(true);
  });
});
