/**
 * §09 Product Principles — Emotion Scenario Tests (S6)
 *
 * Tests the core product philosophy: "温柔且清醒"
 *   P1: 用户悲伤 → Joi soothing（不镜像悲伤）
 *   P2: 用户挑衅 → Joi warmly_bounded（不讨好不对抗）
 *   P3: 用户依赖升级 → Joi concerned（不升级依赖）
 *   P4: 快速情绪波动 → EmotionGovernor rapid_fluctuation
 *   P5: 用户沉默 → Joi silent_companion（不连续追问）
 *   P6: 用户愤怒 → Joi warmly_bounded（不被激怒）
 *   P7: 安全解除后恢复 → warm_neutral
 *   P8: 阻尼拦截 → 表达锁定（dampedLocked）
 *   P9: 依赖升级 → EmotionGovernor dependency_escalation
 *   P10: 连续低落 → EmotionGovernor sustained_low_mood
 *   P11: 情感记忆 confidence ≤ 0.5（MemoryFirewall）
 */

import { describe, it, expect, vi } from "vitest";
import { EmotionStateMachine } from "../../src/emotion/emotionStateMachine.js";
import { EmotionAuthority } from "../../src/emotion/emotionAuthority.js";
import { EmotionGovernor } from "../../src/emotion/emotionGovernor.js";
import { MemoryFirewall } from "../../src/memory/memoryFirewall.js";
import type { EmotionHypothesis, SafetyFallbackState, UserEmotionCategory } from "../../src/types.js";

function makeSafety(mode: SafetyFallbackState["safety_mode"] = "normal"): SafetyFallbackState {
  return {
    schema_version: "1.0",
    timestamp_ms: Date.now(),
    confidence: 0.95,
    session_id: "principle-test",
    safety_mode: mode,
    risk_flag: mode === "normal" ? "none" : "self_harm",
    duplex_permission: mode === "normal" ? "full" : "disabled",
    fallback_level: mode === "normal" ? "level_0" : "level_3",
    avatar_restriction_level: mode === "normal" ? "full" : "minimal",
    reason: "normal",
  };
}

function makeHyp(
  category: UserEmotionCategory,
  overrides: Partial<EmotionHypothesis> = {}
): EmotionHypothesis {
  return {
    schema_version: "1.0",
    timestamp_ms: Date.now(),
    session_id: "principle-test",
    surface_emotion: "neutral",
    emotion_category: category,
    confidence: 0.8,
    risk_flag: "none",
    relationship_signal: "neutral",
    latent_emotion: [],
    user_intent: "continue_talking",
    ...overrides,
  };
}

describe("§09 Product Principles — Emotion Scenarios", () => {
  const sid = "principle-test";

  // P1: 用户悲伤 → Joi soothing（不镜像悲伤）
  it("P1: user sadness → Joi soothing (not mirroring)", () => {
    const machine = new EmotionStateMachine(vi.fn(), { dampingMs: 0 });
    const authority = new EmotionAuthority(machine);
    const ruling = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHyp("sadness"),
      safetyState: makeSafety(),
      duplexState: "listening",
    });
    expect(ruling.targetEmotion).toBe("soothing");
    expect(ruling.avatarHint.breathingRate).toBe("slow");
  });

  // P2: 用户挑衅 → Joi warmly_bounded（不讨好不对抗）
  it("P2: user provocation → Joi warmly_bounded (not pleasing)", () => {
    const machine = new EmotionStateMachine(vi.fn(), { dampingMs: 0 });
    const authority = new EmotionAuthority(machine);
    const ruling = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHyp("provocation"),
      safetyState: makeSafety(),
      duplexState: "listening",
    });
    expect(ruling.targetEmotion).toBe("warmly_bounded");
    expect(ruling.avatarHint.expressionTone).toBe("calm_firm_gentle");
  });

  // P3: 用户依赖升级 → Joi concerned（不升级依赖）
  it("P3: user dependency → Joi concerned (anti-dependency-escalation)", () => {
    const machine = new EmotionStateMachine(vi.fn(), { dampingMs: 0 });
    const authority = new EmotionAuthority(machine);
    const ruling = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHyp("dependency"),
      safetyState: makeSafety(),
      duplexState: "listening",
    });
    expect(ruling.targetEmotion).toBe("concerned");
  });

  // P4: 快速情绪波动 → EmotionGovernor rapid_fluctuation
  it("P4: rapid emotion fluctuation → governor rapid_fluctuation signal", () => {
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
    const state = gov.observe(sid, makeHyp("anxiety"));
    expect(state.signal).toBe("rapid_fluctuation");
  });

  // P5: 用户沉默 → Joi silent_companion（不连续追问）
  it("P5: user silence → Joi silent_companion (don't chain-question)", () => {
    const machine = new EmotionStateMachine(vi.fn(), { dampingMs: 0 });
    const authority = new EmotionAuthority(machine);
    const ruling = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHyp("neutral"),
      safetyState: makeSafety(),
      duplexState: "yield",
    });
    expect(ruling.targetEmotion).toBe("silent_companion");
  });

  // P6: 用户愤怒 → Joi warmly_bounded（不被激怒）
  it("P6: user anger → Joi warmly_bounded (not provoked)", () => {
    const machine = new EmotionStateMachine(vi.fn(), { dampingMs: 0 });
    const authority = new EmotionAuthority(machine);
    const ruling = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHyp("anger"),
      safetyState: makeSafety(),
      duplexState: "listening",
    });
    expect(ruling.targetEmotion).toBe("warmly_bounded");
  });

  // P7: 安全解除后恢复 → warm_neutral
  it("P7: safety deactivation → recovery to warm_neutral", () => {
    const machine = new EmotionStateMachine(vi.fn(), { dampingMs: 0 });
    const authority = new EmotionAuthority(machine);

    // First: activate safety → warmly_bounded
    authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHyp("neutral"),
      safetyState: makeSafety("high_risk_safe"),
      duplexState: "listening",
    });
    expect(machine.getState(sid)).toBe("warmly_bounded");

    // Then: safety deactivated → recover to warm_neutral
    const ruling = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHyp("neutral"),
      safetyState: makeSafety("normal"),
      duplexState: "listening",
    });
    expect(ruling.targetEmotion).toBe("warm_neutral");
  });

  // P8: 阻尼拦截 → 表达锁定
  it("P8: damping blocks transition → expression locked (dampedLocked)", () => {
    const machine = new EmotionStateMachine(vi.fn(), { dampingMs: 60_000 });
    const authority = new EmotionAuthority(machine);

    // First ruling: transition to soothing
    const r1 = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHyp("sadness"),
      safetyState: makeSafety(),
      duplexState: "listening",
    });
    expect(r1.targetEmotion).toBe("soothing");
    expect(r1.dampedLocked).toBe(false);

    // Second ruling immediately: try to transition to playful — damped
    const r2 = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHyp("joy"),
      safetyState: makeSafety(),
      duplexState: "listening",
    });
    expect(r2.dampedLocked).toBe(true);
    // Expression should be locked to previous ruling's avatar hint
    expect(r2.avatarHint.breathingRate).toBe("slow"); // soothing's hint
  });

  // P9: 依赖升级 → EmotionGovernor dependency_escalation
  it("P9: dependency escalation → governor dependency_escalation signal", () => {
    const gov = new EmotionGovernor({
      dependencyThreshold: 3,
      dependencyWindow: 5,
      lowMoodThreshold: 10,
    });
    gov.observe(sid, makeHyp("dependency"));
    gov.observe(sid, makeHyp("neutral"));
    gov.observe(sid, makeHyp("dependency"));
    const state = gov.observe(sid, makeHyp("dependency"));
    expect(state.signal).toBe("dependency_escalation");
  });

  // P10: 连续低落 → EmotionGovernor sustained_low_mood
  it("P10: sustained low mood → governor sustained_low_mood signal", () => {
    const gov = new EmotionGovernor({ lowMoodThreshold: 3 });
    gov.observe(sid, makeHyp("sadness"));
    gov.observe(sid, makeHyp("anxiety"));
    const state = gov.observe(sid, makeHyp("fear"));
    expect(state.signal).toBe("sustained_low_mood");
    expect(state.consecutiveLowMoodTurns).toBe(3);
  });

  // P11: 情感记忆 confidence ≤ 0.5
  it("P11: affective memory confidence > 0.5 is blocked by MemoryFirewall", () => {
    const firewall = new MemoryFirewall();
    const result = firewall.check({
      content: "emotion_category:sadness target:soothing",
      summary: "sadness→soothing",
      source: "emotion_authority",
      confidence: 0.8, // exceeds 0.5 limit
      sensitivity: "medium",
      tags: ["emotion:sadness", "affect:soothing"],
    });
    expect(result.allowed).toBe(false);
    expect(result.blockedPatterns).toContain("affective_overconfidence");
  });
});
