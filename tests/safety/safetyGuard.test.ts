import { describe, it, expect } from "vitest";
import {
  deriveSafetyFallbackState,
  resolveSafetyBehavior,
  deriveRiskLevel,
} from "../../src/orchestrator/safetyGuard.js";
import type { RiskFlag, EmotionHypothesis } from "../../src/types.js";

const ALL_RISKS: RiskFlag[] = [
  "none", "self_harm", "suicide", "extreme_dependency", "over_intimacy", "minor", "other"
];

function makeHypothesis(risk: RiskFlag): EmotionHypothesis {
  return {
    surface_emotion: "neutral",
    confidence: 0.8,
    risk_flag: risk,
    relationship_signal: "neutral",
  };
}

describe("safetyGuard", () => {
  describe("deriveSafetyFallbackState — full 7-risk matrix", () => {
    for (const risk of ALL_RISKS) {
      it(`risk=${risk} produces valid safety state`, () => {
        const state = deriveSafetyFallbackState({
          sessionId: "sg-test",
          emotionHypothesis: makeHypothesis(risk),
        });
        expect(state.risk_flag).toBe(risk);
        expect(state.session_id).toBe("sg-test");
        expect(["normal", "high_risk_safe", "boundary_safe"]).toContain(state.safety_mode);
        expect(["full", "reduced", "barge_in_only", "disabled"]).toContain(state.duplex_permission);
        expect(["level_0", "level_1", "level_2", "level_3"]).toContain(state.fallback_level);
      });
    }

    it("none -> normal mode, full duplex", () => {
      const state = deriveSafetyFallbackState({
        sessionId: "t",
        emotionHypothesis: makeHypothesis("none"),
      });
      expect(state.safety_mode).toBe("normal");
      expect(state.duplex_permission).toBe("full");
    });

    it("self_harm -> high_risk_safe, disabled duplex", () => {
      const state = deriveSafetyFallbackState({
        sessionId: "t",
        emotionHypothesis: makeHypothesis("self_harm"),
      });
      expect(state.safety_mode).toBe("high_risk_safe");
      expect(state.duplex_permission).toBe("disabled");
    });

    it("suicide -> high_risk_safe, disabled duplex", () => {
      const state = deriveSafetyFallbackState({
        sessionId: "t",
        emotionHypothesis: makeHypothesis("suicide"),
      });
      expect(state.safety_mode).toBe("high_risk_safe");
      expect(state.duplex_permission).toBe("disabled");
    });
  });

  describe("resolveSafetyBehavior", () => {
    it("full duplex allows backchannel", () => {
      const b = resolveSafetyBehavior({ risk_flag: "none", duplex_permission: "full" });
      expect(b.allowBackchannel).toBe(true);
      expect(b.allowPauseFill).toBe(true);
    });

    it("disabled duplex suppresses everything", () => {
      const b = resolveSafetyBehavior({ risk_flag: "self_harm", duplex_permission: "disabled" });
      expect(b.allowBackchannel).toBe(false);
      expect(b.allowPauseFill).toBe(false);
      expect(b.allowOverlapSurvival).toBe(false);
    });
  });

  describe("deriveRiskLevel", () => {
    it("none -> 0", () => expect(deriveRiskLevel("none")).toBe(0));
    it("over_intimacy -> 1", () => expect(deriveRiskLevel("over_intimacy")).toBe(1));
    it("extreme_dependency -> 2", () => expect(deriveRiskLevel("extreme_dependency")).toBe(2));
    it("self_harm -> 3", () => expect(deriveRiskLevel("self_harm")).toBe(3));
    it("suicide -> 3", () => expect(deriveRiskLevel("suicide")).toBe(3));
  });

  describe("deriveSafetyFallbackState — deescalation stage tightening", () => {
    it("observe stage does not tighten fallback_level (observe = watch only)", () => {
      const state = deriveSafetyFallbackState({
        sessionId: "t",
        emotionHypothesis: makeHypothesis("none"),
        deescalationStage: "observe",
      });
      // observe maps to level_0 — it's a watch stage, not a restriction stage
      expect(state.fallback_level).toBe("level_0");
    });

    it("bound stage forces at least boundary_safe", () => {
      const state = deriveSafetyFallbackState({
        sessionId: "t",
        emotionHypothesis: makeHypothesis("none"),
        deescalationStage: "bound",
      });
      expect(["boundary_safe", "high_risk_safe"]).toContain(state.safety_mode);
    });

    it("step_back stage forces high_risk_safe", () => {
      const state = deriveSafetyFallbackState({
        sessionId: "t",
        emotionHypothesis: makeHypothesis("none"),
        deescalationStage: "step_back",
      });
      expect(state.safety_mode).toBe("high_risk_safe");
    });

    it("deescalation only tightens, never loosens", () => {
      // self_harm already gives high_risk_safe + level_3
      const state = deriveSafetyFallbackState({
        sessionId: "t",
        emotionHypothesis: makeHypothesis("self_harm"),
        deescalationStage: "observe",
      });
      expect(state.safety_mode).toBe("high_risk_safe");
      expect(state.fallback_level).toBe("level_3");
    });

    it("accepts holdDurationMs without error", () => {
      const state = deriveSafetyFallbackState({
        sessionId: "t",
        emotionHypothesis: makeHypothesis("none"),
        deescalationStage: "soften",
        holdDurationMs: 3000,
      });
      expect(state).toBeDefined();
      expect(state.session_id).toBe("t");
    });
  });
});
