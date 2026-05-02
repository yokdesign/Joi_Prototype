/**
 * EmotionGovernor — cross-turn proactive governance tests (§04 §10, §09).
 */

import { describe, it, expect } from "vitest";
import { EmotionGovernor } from "../../src/emotion/emotionGovernor.js";
import type { EmotionHypothesis, UserEmotionCategory } from "../../src/types.js";

function makeHyp(category: UserEmotionCategory): EmotionHypothesis {
  return {
    schema_version: "1.0",
    timestamp_ms: Date.now(),
    confidence: 0.7,
    session_id: "gov-test",
    surface_emotion: "neutral",
    emotion_category: category,
    latent_emotion: [],
    user_intent: "continue_talking",
    relationship_signal: "neutral",
    risk_flag: "none",
  };
}

describe("EmotionGovernor", () => {
  const sid = "gov-test";

  describe("sustained low mood detection", () => {
    it("triggers sustained_low_mood after threshold consecutive turns", () => {
      const gov = new EmotionGovernor({ lowMoodThreshold: 3 });
      gov.observe(sid, makeHyp("sadness"));
      gov.observe(sid, makeHyp("anxiety"));
      const s3 = gov.observe(sid, makeHyp("fear"));
      expect(s3.signal).toBe("sustained_low_mood");
      expect(s3.consecutiveLowMoodTurns).toBe(3);
    });

    it("resets counter on non-low-mood turn", () => {
      const gov = new EmotionGovernor({ lowMoodThreshold: 3 });
      gov.observe(sid, makeHyp("sadness"));
      gov.observe(sid, makeHyp("sadness"));
      gov.observe(sid, makeHyp("joy")); // reset
      const s4 = gov.observe(sid, makeHyp("sadness"));
      expect(s4.signal).toBe("none");
      expect(s4.consecutiveLowMoodTurns).toBe(1);
    });

    it("does not trigger during cooldown", () => {
      const gov = new EmotionGovernor({
        lowMoodThreshold: 2,
        interventionCooldownTurns: 2,
      });
      gov.observe(sid, makeHyp("sadness"));
      const s2 = gov.observe(sid, makeHyp("sadness")); // triggers
      expect(s2.signal).toBe("sustained_low_mood");

      // Next 2 turns are in cooldown
      const s3 = gov.observe(sid, makeHyp("sadness"));
      expect(s3.signal).toBe("none");
      expect(s3.cooldownRemaining).toBeGreaterThan(0);
    });
  });

  describe("dependency escalation detection", () => {
    it("triggers dependency_escalation after threshold turns in window", () => {
      const gov = new EmotionGovernor({
        dependencyThreshold: 3,
        dependencyWindow: 5,
        lowMoodThreshold: 10, // disable low mood
      });
      gov.observe(sid, makeHyp("dependency"));
      gov.observe(sid, makeHyp("neutral"));
      gov.observe(sid, makeHyp("dependency"));
      const s4 = gov.observe(sid, makeHyp("dependency"));
      expect(s4.signal).toBe("dependency_escalation");
      expect(s4.dependencyTurnCount).toBe(3);
    });
  });

  describe("rapid fluctuation detection", () => {
    it("triggers rapid_fluctuation when many distinct categories in window", () => {
      const gov = new EmotionGovernor({
        dependencyWindow: 5,
        fluctuationDistinctThreshold: 4,
        lowMoodThreshold: 10,
        dependencyThreshold: 10,
      });
      gov.observe(sid, makeHyp("joy"));
      gov.observe(sid, makeHyp("sadness"));
      gov.observe(sid, makeHyp("anger"));
      gov.observe(sid, makeHyp("neutral"));
      const s5 = gov.observe(sid, makeHyp("anxiety"));
      expect(s5.signal).toBe("rapid_fluctuation");
    });
  });

  describe("session cleanup", () => {
    it("removeSession clears all tracking state", () => {
      const gov = new EmotionGovernor({ lowMoodThreshold: 2 });
      gov.observe(sid, makeHyp("sadness"));
      gov.removeSession(sid);
      const s = gov.observe(sid, makeHyp("sadness"));
      expect(s.consecutiveLowMoodTurns).toBe(1);
      expect(s.signal).toBe("none");
    });
  });

  describe("getState (observability)", () => {
    it("returns current state without advancing turn counter", () => {
      const gov = new EmotionGovernor();
      gov.observe(sid, makeHyp("sadness"));
      const state = gov.getState(sid);
      expect(state.consecutiveLowMoodTurns).toBe(1);
      // Calling getState again should return same value
      const state2 = gov.getState(sid);
      expect(state2.consecutiveLowMoodTurns).toBe(1);
    });
  });
});
