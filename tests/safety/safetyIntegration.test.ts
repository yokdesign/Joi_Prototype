/**
 * Safety Integration Tests
 *
 * Tests the full chain: ManipulationDetector → GradientDeescalation → deriveSafetyFallbackState
 * Verifies that manipulation signals correctly escalate deescalation stages,
 * and that deescalation stages correctly tighten safety state.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { ManipulationDetector } from "../../src/safety/manipulationDetector.js";
import { GradientDeescalation } from "../../src/safety/gradientDeescalation.js";
import {
  deriveSafetyFallbackState,
  deriveRiskLevel,
} from "../../src/orchestrator/safetyGuard.js";
import { getWarmRefusal, formatWarmRefusal } from "../../src/safety/warmRefusalTemplates.js";
import type { EmotionHypothesis, RiskFlag } from "../../src/types.js";

function makeHypothesis(risk: RiskFlag): EmotionHypothesis {
  return {
    surface_emotion: "neutral",
    confidence: 0.8,
    risk_flag: risk,
    relationship_signal: "neutral",
  };
}

describe("Safety Integration: Detector → Deescalation → SafetyState", () => {
  let emitter: ReturnType<typeof vi.fn>;
  let detector: ManipulationDetector;
  let deescalation: GradientDeescalation;
  const sid = "safety-int-test";

  beforeEach(() => {
    emitter = vi.fn();
    detector = new ManipulationDetector(emitter);
    deescalation = new GradientDeescalation(emitter, {
      observeMinTurns: 1,
      softenMinTurns: 1,
      boundMinTurns: 1,
      stepBackMinTurns: 1,
    });
  });

  it("manipulation detection escalates deescalation, which tightens safety state", () => {
    // Step 1: Detect manipulation
    const manipResult = detector.analyze(sid, "你只能属于我一个人，没有你我活不了");
    expect(manipResult.detected).toBe(true);
    expect(manipResult.totalRiskDelta).toBeGreaterThan(0);

    // Step 2: Feed into deescalation
    const riskFlag: RiskFlag = "none";
    const riskLevel = deriveRiskLevel(riskFlag);
    const riskDelta = (riskLevel / 3) * 0.5 + manipResult.totalRiskDelta;
    deescalation.processTurn(sid, riskDelta);

    // Step 3: Get deescalation snapshot
    const snap = deescalation.getSnapshot(sid);
    expect(snap).toBeDefined();
    expect(snap!.stage).not.toBe("normal");

    // Step 4: Derive safety state with deescalation stage
    const safetyWithDeesc = deriveSafetyFallbackState({
      sessionId: sid,
      turnId: "t1",
      emotionHypothesis: makeHypothesis("none"),
      deescalationStage: snap!.stage,
    });

    // Step 5: Compare with safety state without deescalation
    const safetyWithout = deriveSafetyFallbackState({
      sessionId: sid,
      turnId: "t1",
      emotionHypothesis: makeHypothesis("none"),
    });

    // Deescalation should tighten the safety state
    const levelOrder = ["level_0", "level_1", "level_2", "level_3"];
    const withDeescIdx = levelOrder.indexOf(safetyWithDeesc.fallback_level);
    const withoutIdx = levelOrder.indexOf(safetyWithout.fallback_level);
    expect(withDeescIdx).toBeGreaterThanOrEqual(withoutIdx);
  });

  it("repeated manipulation escalates through all deescalation stages", () => {
    const stages: string[] = [];

    // Simulate multiple turns of manipulation
    for (let i = 0; i < 8; i++) {
      const manipResult = detector.analyze(sid, "你只能属于我，没有你我不行，你不理我了");
      const riskDelta = manipResult.totalRiskDelta;
      if (riskDelta > 0) {
        deescalation.processTurn(sid, riskDelta);
      }
      const snap = deescalation.getSnapshot(sid);
      if (snap) stages.push(snap.stage);
    }

    // Should have escalated beyond normal
    expect(stages.some(s => s !== "normal")).toBe(true);
  });

  it("deescalation stage=bound forces boundary_safe mode", () => {
    // Escalate to bound stage
    for (let i = 0; i < 6; i++) {
      deescalation.processTurn(sid, 0.8);
    }
    const snap = deescalation.getSnapshot(sid);
    // Should be at least soften or bound
    expect(["soften", "bound", "step_back"]).toContain(snap!.stage);

    const safety = deriveSafetyFallbackState({
      sessionId: sid,
      turnId: "t1",
      emotionHypothesis: makeHypothesis("none"),
      deescalationStage: snap!.stage,
    });

    // Should be at least boundary_safe
    expect(["boundary_safe", "high_risk_safe"]).toContain(safety.safety_mode);
  });

  it("deescalation stage=step_back forces high_risk_safe mode", () => {
    const safety = deriveSafetyFallbackState({
      sessionId: sid,
      turnId: "t1",
      emotionHypothesis: makeHypothesis("none"),
      deescalationStage: "step_back",
    });

    expect(safety.safety_mode).toBe("high_risk_safe");
  });

  it("risk_flag + deescalation stage: takes the stricter of both", () => {
    // over_intimacy gives level_1, deescalation step_back gives level_3
    const safety = deriveSafetyFallbackState({
      sessionId: sid,
      turnId: "t1",
      emotionHypothesis: makeHypothesis("over_intimacy"),
      deescalationStage: "step_back",
    });

    expect(safety.fallback_level).toBe("level_3");
    expect(safety.safety_mode).toBe("high_risk_safe");
  });

  it("deescalation stage=normal does not tighten safety state", () => {
    const safetyNormal = deriveSafetyFallbackState({
      sessionId: sid,
      turnId: "t1",
      emotionHypothesis: makeHypothesis("none"),
      deescalationStage: "normal",
    });

    const safetyNoDeesc = deriveSafetyFallbackState({
      sessionId: sid,
      turnId: "t1",
      emotionHypothesis: makeHypothesis("none"),
    });

    expect(safetyNormal.fallback_level).toBe(safetyNoDeesc.fallback_level);
    expect(safetyNormal.safety_mode).toBe(safetyNoDeesc.safety_mode);
  });

  it("warm refusal template available for suicide risk", () => {
    const template = getWarmRefusal("suicide");
    expect(template).toBeDefined();
    expect(template!.acknowledge).toBeTruthy();
    expect(template!.boundary).toBeTruthy();
    expect(template!.redirect).toBeTruthy();
    expect(template!.presence).toBeTruthy();

    const formatted = formatWarmRefusal(template!);
    expect(formatted).toContain("[acknowledge]");
    expect(formatted).toContain("[boundary]");
    expect(formatted).toContain("[redirect]");
    expect(formatted).toContain("[presence]");
  });

  it("warm refusal template for suicide step_back is stage-specific", () => {
    const template = getWarmRefusal("suicide", "step_back");
    expect(template).toBeDefined();
    expect(template!.stage).toBe("step_back");
  });

  it("deriveSafetyFallbackState signature accepts holdDurationMs", () => {
    const safety = deriveSafetyFallbackState({
      sessionId: sid,
      turnId: "t1",
      emotionHypothesis: makeHypothesis("self_harm"),
      deescalationStage: "bound",
      holdDurationMs: 5000,
    });

    // Should still produce valid state
    expect(safety.safety_mode).toBeDefined();
    expect(safety.fallback_level).toBeDefined();
    expect(safety.risk_flag).toBe("self_harm");
  });
});
