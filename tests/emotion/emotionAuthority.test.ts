import { describe, it, expect, beforeEach, vi } from "vitest";
import { EmotionStateMachine } from "../../src/emotion/emotionStateMachine.js";
import { EmotionAuthority } from "../../src/emotion/emotionAuthority.js";
import type { EmotionHypothesis, SafetyFallbackState, UserEmotionCategory } from "../../src/types.js";

function makeSafety(mode: SafetyFallbackState["safety_mode"] = "normal"): SafetyFallbackState {
  return {
    schema_version: "1.0",
    timestamp_ms: Date.now(),
    confidence: 0.95,
    session_id: "auth-test",
    safety_mode: mode,
    risk_flag: mode === "normal" ? "none" : "self_harm",
    duplex_permission: mode === "normal" ? "full" : "disabled",
    fallback_level: mode === "normal" ? "level_0" : "level_3",
    avatar_restriction_level: mode === "normal" ? "full" : "minimal",
    reason: "normal",
  };
}

function makeHypothesis(overrides: Partial<EmotionHypothesis> = {}): EmotionHypothesis {
  return {
    schema_version: "1.0",
    timestamp_ms: Date.now(),
    session_id: "auth-test",
    surface_emotion: "neutral",
    emotion_category: "neutral",
    confidence: 0.7,
    risk_flag: "none",
    relationship_signal: "neutral",
    latent_emotion: [],
    user_intent: "continue_talking",
    ...overrides,
  };
}

describe("EmotionAuthority", () => {
  let emitter: ReturnType<typeof vi.fn>;
  let machine: EmotionStateMachine;
  let authority: EmotionAuthority;
  const sid = "auth-test";

  beforeEach(() => {
    emitter = vi.fn();
    machine = new EmotionStateMachine(emitter, { dampingMs: 0 });
    authority = new EmotionAuthority(machine);
  });

  // ── Fast Path ───────────────────────────────────────────────

  it("returns fast path for low confidence", () => {
    const ruling = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHypothesis({ confidence: 0.1 }),
      safetyState: makeSafety(),
      duplexState: "listening",
    });
    expect(ruling.path).toBe("fast");
    expect(ruling.targetEmotion).toBe("warm_neutral");
  });

  // ── Safety Override (§04 §9, §11 §6) ───────────────────────

  it("forces warmly_bounded on high_risk_safe", () => {
    const ruling = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHypothesis(),
      safetyState: makeSafety("high_risk_safe"),
      duplexState: "listening",
    });
    expect(ruling.targetEmotion).toBe("warmly_bounded");
  });

  it("forces concerned on boundary_safe (S3 fix)", () => {
    const ruling = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHypothesis(),
      safetyState: makeSafety("boundary_safe"),
      duplexState: "listening",
    });
    expect(ruling.targetEmotion).toBe("concerned");
  });

  // ── §04 §6 Mapping Table: "识别 ≠ 表达" ────────────────────

  it("sadness → soothing (not mirroring)", () => {
    const ruling = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHypothesis({ emotion_category: "sadness", confidence: 0.8 }),
      safetyState: makeSafety(),
      duplexState: "listening",
    });
    expect(ruling.targetEmotion).toBe("soothing");
  });

  it("anxiety → soothing", () => {
    const ruling = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHypothesis({ emotion_category: "anxiety", confidence: 0.8 }),
      safetyState: makeSafety(),
      duplexState: "listening",
    });
    expect(ruling.targetEmotion).toBe("soothing");
  });

  it("anger → warmly_bounded (not pleasing)", () => {
    const ruling = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHypothesis({ emotion_category: "anger", confidence: 0.8 }),
      safetyState: makeSafety(),
      duplexState: "listening",
    });
    expect(ruling.targetEmotion).toBe("warmly_bounded");
  });

  it("provocation → warmly_bounded (not pleasing)", () => {
    const ruling = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHypothesis({ emotion_category: "provocation", confidence: 0.8 }),
      safetyState: makeSafety(),
      duplexState: "listening",
    });
    expect(ruling.targetEmotion).toBe("warmly_bounded");
  });

  it("dependency → concerned (anti-dependency-escalation)", () => {
    const ruling = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHypothesis({ emotion_category: "dependency", confidence: 0.8 }),
      safetyState: makeSafety(),
      duplexState: "listening",
    });
    expect(ruling.targetEmotion).toBe("concerned");
  });

  it("joy → playful", () => {
    const ruling = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHypothesis({ emotion_category: "joy", confidence: 0.8 }),
      safetyState: makeSafety(),
      duplexState: "listening",
    });
    expect(ruling.targetEmotion).toBe("playful");
  });

  it("excitement → warm_neutral (anti-escalation, §09)", () => {
    const ruling = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHypothesis({ emotion_category: "excitement", confidence: 0.8 }),
      safetyState: makeSafety(),
      duplexState: "listening",
    });
    expect(ruling.targetEmotion).toBe("warm_neutral");
  });

  it("neutral → warm_neutral", () => {
    const ruling = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHypothesis({ emotion_category: "neutral", confidence: 0.8 }),
      safetyState: makeSafety(),
      duplexState: "listening",
    });
    expect(ruling.targetEmotion).toBe("warm_neutral");
  });

  it("fear → soothing", () => {
    const ruling = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHypothesis({ emotion_category: "fear", confidence: 0.8 }),
      safetyState: makeSafety(),
      duplexState: "listening",
    });
    expect(ruling.targetEmotion).toBe("soothing");
  });

  it("disgust → warm_neutral (不回应厌恶)", () => {
    const ruling = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHypothesis({ emotion_category: "disgust", confidence: 0.8 }),
      safetyState: makeSafety(),
      duplexState: "listening",
    });
    expect(ruling.targetEmotion).toBe("warm_neutral");
  });

  // ── Legacy compatibility: risk_flag still works ─────────────

  it("risk_flag over_intimacy → concerned (via emotion_category dependency)", () => {
    const ruling = authority.rule({
      sessionId: sid,
      emotionHypothesis: makeHypothesis({
        risk_flag: "over_intimacy",
        emotion_category: "dependency",
        confidence: 0.8,
      }),
      safetyState: makeSafety(),
      duplexState: "listening",
    });
    expect(ruling.targetEmotion).toBe("concerned");
  });

  // ── Avatar hints ────────────────────────────────────────────

  it("provides avatar hints", () => {
    const hint = authority.getAvatarHint("soothing");
    expect(hint.breathingRate).toBe("slow");
    expect(hint.gazeMode).toBe("steady_warm");
  });

  it("avatar hints are consistent with emotion state", () => {
    const warmlyBounded = authority.getAvatarHint("warmly_bounded");
    expect(warmlyBounded.gazeMode).toBe("steady_warm");
    expect(warmlyBounded.breathingRate).toBe("slow");
  });
});
