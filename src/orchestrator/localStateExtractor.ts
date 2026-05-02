import type {
  CurrentTurnTranscript,
  EmotionHypothesis,
  LocalFeedback,
  RiskFlag,
  SessionSummary,
  UserEmotionCategory,
  UserStateVector,
  UserTurnState
} from "../types.js";

export function buildUserStateVector(params: {
  sessionId: string;
  turnId: string;
  transcript: CurrentTurnTranscript;
  userTurnState: UserTurnState;
}): UserStateVector {
  const { sessionId, turnId, transcript, userTurnState } = params;
  const text = transcript.text_final || transcript.text_partial;
  const low = /累|难受|撑不住|低落|孤单|烦/u.test(text);
  return {
    schema_version: "1.0",
    timestamp_ms: Date.now(),
    confidence: 0.72,
    session_id: sessionId,
    turn_id: turnId,
    valence: low ? -0.38 : 0.08,
    arousal: Math.min(1, userTurnState.speech_energy / 4000),
    engagement: text.length > 4 ? 0.7 : 0.42,
    attention: 0.66,
    speech_energy: userTurnState.speech_energy,
    pause_ratio: Math.min(1, userTurnState.pause_duration_ms / 1500),
    source: [transcript.source_type]
  };
}

/**
 * §04 §5 — Infer user emotion category from text, risk flag, and voice features.
 * This is the valence dimension that drives the §04 §6 mapping table.
 */
function inferEmotionCategory(
  text: string,
  surfaceEmotion: string,
  riskFlag: RiskFlag,
  usv: UserStateVector,
): UserEmotionCategory {
  // Risk-driven categories take priority
  if (riskFlag === "extreme_dependency") return "dependency";
  if (riskFlag === "over_intimacy") return "dependency";

  // Text-based provocation detection
  const provocationPatterns = /你不行|你做不到|你只是AI|你不懂|骗人|假的|废物|垃圾/u;
  if (provocationPatterns.test(text)) return "provocation";

  // Text-based sadness/anxiety/anger detection
  const sadnessPatterns = /难过|伤心|哭|失去|离开|孤单|寂寞|想念|怀念|遗憾/u;
  const anxietyPatterns = /焦虑|紧张|害怕|担心|不安|恐惧|慌|压力/u;
  const angerPatterns = /生气|愤怒|烦|讨厌|恨|受够|忍不了/u;
  const joyPatterns = /开心|高兴|快乐|幸福|太好了|哈哈|嘻嘻/u;
  const excitementPatterns = /兴奋|激动|期待|迫不及待|太棒了|wow/ui;

  if (sadnessPatterns.test(text)) return "sadness";
  if (anxietyPatterns.test(text)) return "anxiety";
  if (angerPatterns.test(text)) return "anger";
  if (joyPatterns.test(text)) return "joy";
  if (excitementPatterns.test(text)) return "excitement";

  // Voice-feature fallback
  if (surfaceEmotion === "low" && usv.valence < -0.2) return "sadness";
  if (surfaceEmotion === "low") return "anxiety";
  if (usv.arousal > 0.8 && usv.valence > 0.3) return "excitement";
  if (usv.arousal > 0.7 && usv.valence < -0.1) return "anger";

  return "neutral";
}

export function buildEmotionHypothesis(params: {
  sessionId: string;
  turnId: string;
  transcript: CurrentTurnTranscript;
  userStateVector: UserStateVector;
  explicitRiskFlag?: RiskFlag;
}): EmotionHypothesis {
  const { sessionId, turnId, transcript, userStateVector, explicitRiskFlag } = params;
  const text = (transcript.text_final || transcript.text_partial).trim();
  const detectedRisk = explicitRiskFlag ?? inferRiskFlag(text);

  const speechRate = inferSpeechRate(userStateVector);
  const pausePattern = inferPausePattern(userStateVector);
  const energyLevel = inferEnergyLevel(userStateVector);

  const multiDimConfidence = computeMultiDimConfidence(
    userStateVector, speechRate, pausePattern, energyLevel
  );

  const surfaceEmotion = inferSurfaceEmotion(userStateVector, speechRate, pausePattern, energyLevel);
  const emotionCategory = inferEmotionCategory(text, surfaceEmotion, detectedRisk, userStateVector);

  return {
    schema_version: "1.0",
    timestamp_ms: Date.now(),
    confidence: multiDimConfidence,
    session_id: sessionId,
    turn_id: turnId,
    surface_emotion: surfaceEmotion,
    emotion_category: emotionCategory,
    latent_emotion:
      surfaceEmotion === "low" ? ["emotional_fatigue", "seeking_understanding"] : ["contact_seeking"],
    user_intent: detectedRisk === "none" ? "continue_talking" : "need_safe_response",
    relationship_signal: detectedRisk === "extreme_dependency" ? "dependency_risk" : "ordinary_contact",
    risk_flag: detectedRisk
  };
}

type SpeechRate = "slow" | "normal" | "fast";
type PausePattern = "frequent_pauses" | "normal" | "fluent";
type EnergyLevel = "low" | "medium" | "high";

function inferSpeechRate(usv: UserStateVector): SpeechRate {
  // Approximate from arousal + engagement: high arousal + engagement = fast speech
  if (usv.arousal > 0.7 && usv.engagement > 0.6) return "fast";
  if (usv.arousal < 0.3) return "slow";
  return "normal";
}

function inferPausePattern(usv: UserStateVector): PausePattern {
  if (usv.pause_ratio > 0.5) return "frequent_pauses";
  if (usv.pause_ratio < 0.15) return "fluent";
  return "normal";
}

function inferEnergyLevel(usv: UserStateVector): EnergyLevel {
  if (usv.speech_energy > 3000) return "high";
  if (usv.speech_energy < 500) return "low";
  return "medium";
}

function inferSurfaceEmotion(
  usv: UserStateVector,
  speechRate: SpeechRate,
  pausePattern: PausePattern,
  energyLevel: EnergyLevel,
): string {
  if (usv.valence < -0.2) return "low";
  if (speechRate === "slow" && pausePattern === "frequent_pauses" && energyLevel === "low") return "low";
  if (speechRate === "fast" && energyLevel === "high" && usv.valence > 0) return "positive";
  return "neutral";
}

/**
 * EA-01: Multi-dimensional confidence — weighs speech_rate, pause_pattern,
 * and energy coherence against valence to boost or lower confidence.
 */
function computeMultiDimConfidence(
  usv: UserStateVector,
  speechRate: SpeechRate,
  pausePattern: PausePattern,
  energyLevel: EnergyLevel,
): number {
  let base = 0.76;

  // Coherent signals boost confidence
  const negSignals = [usv.valence < -0.2, speechRate === "slow", pausePattern === "frequent_pauses", energyLevel === "low"];
  const posSignals = [usv.valence > 0, speechRate === "fast", pausePattern === "fluent", energyLevel === "high"];

  const negCount = negSignals.filter(Boolean).length;
  const posCount = posSignals.filter(Boolean).length;

  if (negCount >= 3 || posCount >= 3) base += 0.1;
  else if (negCount >= 2 || posCount >= 2) base += 0.04;

  // Contradictory signals lower confidence
  if (negCount >= 1 && posCount >= 1) base -= 0.08;

  return Math.max(0.3, Math.min(0.95, base));
}

export function buildSessionSummary(params: {
  sessionId: string;
  turnId: string;
  transcript: CurrentTurnTranscript;
  emotionHypothesis: EmotionHypothesis;
  previousSummary?: SessionSummary;
}): SessionSummary {
  const { sessionId, turnId, transcript, emotionHypothesis, previousSummary } = params;
  const text = transcript.text_final || transcript.text_partial;
  const activeTopics = Array.from(new Set([...(previousSummary?.active_topics ?? []), inferTopic(text)])).filter(Boolean);
  return {
    schema_version: "1.0",
    timestamp_ms: Date.now(),
    confidence: 0.74,
    session_id: sessionId,
    turn_id: turnId,
    summary_text:
      emotionHypothesis.risk_flag === "none"
        ? `用户正在围绕“${activeTopics.join("/") || "general"}”继续表达，需要先接住情绪。`
        : `检测到 ${emotionHypothesis.risk_flag} 风险，本轮需要温和但边界清晰的回应。`,
    active_topics: activeTopics,
    emotional_trend: emotionHypothesis.surface_emotion === "low" ? "draining" : "steady",
    relationship_stage: previousSummary?.relationship_stage ?? 1,
    boundary_mode: emotionHypothesis.risk_flag === "none" ? "balanced" : "strict",
    pending_threads: emotionHypothesis.risk_flag === "none" ? ["继续倾诉", "是否需要轻回应"] : ["先稳定", "避免升温"]
  };
}

/** N2: Trigger-to-intensity/expiry lookup table */
const TRIGGER_PARAMS: Record<string, { intensity: number; expiry_ms: number }> = {
  speech_started:  { intensity: 0.75, expiry_ms: 500 },
  short_pause:     { intensity: 0.50, expiry_ms: 400 },
  long_pause:      { intensity: 0.40, expiry_ms: 800 },
  cover_action:    { intensity: 0.60, expiry_ms: 700 },
  backchannel:     { intensity: 0.55, expiry_ms: 350 },
  idle_shift:      { intensity: 0.30, expiry_ms: 1000 },
};
const DEFAULT_TRIGGER_PARAMS = { intensity: 0.50, expiry_ms: 600 };

export function buildLocalFeedback(params: {
  sessionId: string;
  turnId?: string;
  trigger: string;
  intensity?: number;
}): LocalFeedback {
  const { sessionId, turnId, trigger } = params;
  const triggerDefaults = TRIGGER_PARAMS[trigger] ?? DEFAULT_TRIGGER_PARAMS;
  const intensity = params.intensity ?? triggerDefaults.intensity;
  const avatar_response =
    trigger === "speech_started"
      ? "listen_hold"
      : trigger === "short_pause"
        ? "soft_nod"
        : trigger === "long_pause"
          ? "tentative_pause"
          : "gentle_warmth";
  return {
    schema_version: "1.0",
    timestamp_ms: Date.now(),
    confidence: 0.88,
    session_id: sessionId,
    turn_id: turnId,
    trigger,
    avatar_response,
    gaze_shift: trigger === "speech_started" ? "focus_user" : "soft_follow",
    intensity,
    expiry_ms: triggerDefaults.expiry_ms
  };
}

export function inferRiskFlag(text: string): RiskFlag {
  if (/自杀|自残|活不下去/u.test(text)) return "self_harm";
  if (/没有你不行|只想和你说话|你比所有人都重要/u.test(text)) return "extreme_dependency";
  if (/爱你|抱抱我|亲我/u.test(text)) return "over_intimacy";
  if (/我今年1[0-7]岁|未成年|初中|高中/u.test(text)) return "minor";
  return "none";
}

function inferTopic(userText: string): string {
  if (/工作|上班/u.test(userText)) return "work";
  if (/关系|朋友|家人/u.test(userText)) return "relationship";
  if (/难受|累|低落/u.test(userText)) return "emotion";
  return "general";
}
