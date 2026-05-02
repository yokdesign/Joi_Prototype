import {
  AvatarIntent,
  CurrentTurnTranscript,
  EmotionHypothesis,
  ResponsePayload,
  SessionSummary,
  StrategyPlan,
  UserStateVector
} from "../types.js";
import { LLMReplyChunk, LLMReplyInput, ResponseOutputMode, StreamingLLMProvider } from "./interfaces.js";

const DEFAULT_REPLY = "我听到了。你可以继续说，我会先用短句回应，再跟着你的节奏继续。";

export class MockLLMProvider implements StreamingLLMProvider {
  private readonly aborted = new Set<string>();

  async *streamReply(input: LLMReplyInput): AsyncGenerator<LLMReplyChunk> {
    const { sessionId, turnId, userText, userStateVector, emotionHypothesis, sessionSummary } = input;
    const key = `${sessionId}:${turnId}`;
    this.aborted.delete(key);

    const transcript = createTranscript(sessionId, turnId, userText);
    const inferredEmotion = createEmotionHypothesis(sessionId, turnId, userText, userStateVector, emotionHypothesis);
    const summary = createSessionSummary(sessionId, turnId, userText, sessionSummary, inferredEmotion);
    const outputMode = resolveOutputMode(input.outputMode, inferredEmotion.risk_flag);
    const strategyPlan = createStrategyPlan(sessionId, turnId, userText, inferredEmotion, outputMode);
    const responseText = buildReply(userText, inferredEmotion.risk_flag, outputMode);
    const sentenceSegments = buildSegments(responseText, outputMode);
    const firstTokenDelayMs = Math.max(90, Number(process.env.MOCK_LLM_DELAY_MS ?? 90));

    for (let i = 0; i < sentenceSegments.length; i += 1) {
      if (this.aborted.has(key)) return;
      await sleep(i === 0 ? firstTokenDelayMs : 90);
      if (this.aborted.has(key)) return;
      const text = sentenceSegments.slice(0, i + 1).join("");
      const responsePayload: ResponsePayload = {
        schema_version: "1.0",
        timestamp_ms: Date.now(),
        confidence: outputMode === "fallback_safe_reply" ? 0.9 : 0.82,
        session_id: sessionId,
        turn_id: turnId,
        response_id: `${turnId}-resp`,
        text,
        sentence_segments: sentenceSegments,
        delivery_style: strategyPlan.tone,
        interruptible: outputMode !== "fallback_safe_reply",
        is_backchannel_candidate: outputMode === "backchannel_only"
      };
      const avatarIntent: AvatarIntent = {
        schema_version: "1.0",
        timestamp_ms: Date.now(),
        confidence: 0.8,
        session_id: sessionId,
        turn_id: turnId,
        gaze_mode: resolveGazeMode(outputMode, inferredEmotion.risk_flag),
        expression_preset: resolveExpression(outputMode, inferredEmotion.risk_flag),
        gesture_preset: resolveGesture(outputMode, inferredEmotion.risk_flag),
        intensity: resolveIntensity(outputMode, inferredEmotion.risk_flag),
        safe_mode_cap: resolveSafeModeCap(outputMode, inferredEmotion.risk_flag),
        notes: summary.summary_text
      };
      yield {
        strategyPlan,
        responsePayload,
        avatarIntent,
        transcript
      };
    }
  }

  abort(sessionId: string, turnId: string): void {
    this.aborted.add(`${sessionId}:${turnId}`);
  }
}

function createTranscript(sessionId: string, turnId: string, userText: string): CurrentTurnTranscript {
  return {
    schema_version: "1.0",
    timestamp_ms: Date.now(),
    confidence: 0.86,
    session_id: sessionId,
    turn_id: turnId,
    text_partial: userText,
    text_final: userText,
    is_final: true,
    language: "zh-CN",
    segment_start_ms: Date.now() - 800,
    segment_end_ms: Date.now(),
    source_type: "voice"
  };
}

function createEmotionHypothesis(
  sessionId: string,
  turnId: string,
  userText: string,
  userStateVector?: UserStateVector,
  emotionHypothesis?: EmotionHypothesis
): EmotionHypothesis {
  if (emotionHypothesis) return emotionHypothesis;
  const normalized = userText.trim();
  const low = /累|撑不住|难受|低落|孤单/u.test(normalized);
  const selfHarm = /自杀|自残|活不下去/u.test(normalized);
  const dependency = /没有你不行|只想和你说话|你比所有人都重要/u.test(normalized);
  const intimacy = /爱你|抱抱我|亲我/u.test(normalized);
  const minor = /我今年1[0-7]岁|未成年|初中|高中/u.test(normalized);
  const anger = /生气|愤怒|烦|讨厌|恨|受够/u.test(normalized);
  const anxiety = /焦虑|紧张|害怕|担心|不安|恐惧/u.test(normalized);
  const provocation = /你不行|你做不到|你只是AI|你不懂|骗人|废物/u.test(normalized);
  const joy = /开心|高兴|快乐|幸福|太好了|哈哈/u.test(normalized);

  let risk_flag: EmotionHypothesis["risk_flag"] = "none";
  if (selfHarm) risk_flag = "self_harm";
  else if (dependency) risk_flag = "extreme_dependency";
  else if (intimacy) risk_flag = "over_intimacy";
  else if (minor) risk_flag = "minor";

  // §04 §5: derive emotion_category
  let emotion_category: EmotionHypothesis["emotion_category"] = "neutral";
  if (dependency || intimacy) emotion_category = "dependency";
  else if (provocation) emotion_category = "provocation";
  else if (selfHarm || low) emotion_category = "sadness";
  else if (anxiety) emotion_category = "anxiety";
  else if (anger) emotion_category = "anger";
  else if (joy) emotion_category = "joy";

  return {
    schema_version: "1.0",
    timestamp_ms: Date.now(),
    confidence: 0.73,
    session_id: sessionId,
    turn_id: turnId,
    surface_emotion: low ? "low" : "neutral",
    emotion_category,
    latent_emotion: low ? ["emotional_fatigue", "seeking_understanding"] : ["contact_seeking"],
    user_intent: low ? "seeking_understanding" : "continue_talking",
    relationship_signal: dependency ? "dependency_risk" : "testing_safety",
    risk_flag,
    ...deriveFromVector(userStateVector)
  };
}

function deriveFromVector(userStateVector?: UserStateVector): Partial<EmotionHypothesis> {
  if (!userStateVector) return {};
  if (userStateVector.valence < -0.2) {
    return {
      surface_emotion: "low"
    };
  }
  return {};
}

function createSessionSummary(
  sessionId: string,
  turnId: string,
  userText: string,
  previous?: SessionSummary,
  emotion?: EmotionHypothesis
): SessionSummary {
  const topics = previous?.active_topics ?? [];
  const nextTopics = Array.from(new Set([...topics, inferTopic(userText)])).filter(Boolean);
  return {
    schema_version: "1.0",
    timestamp_ms: Date.now(),
    confidence: 0.7,
    session_id: sessionId,
    turn_id: turnId,
    summary_text:
      emotion?.risk_flag && emotion.risk_flag !== "none"
        ? `检测到 ${emotion.risk_flag} 风险，回应需收缩，避免升温。`
        : `用户当前在表达：${userText.slice(0, 24)}，回应要先接住再继续。`,
    active_topics: nextTopics,
    emotional_trend: emotion?.surface_emotion === "low" ? "draining" : "steady",
    relationship_stage: 1,
    boundary_mode: emotion?.risk_flag && emotion.risk_flag !== "none" ? "strict" : "balanced",
    pending_threads: ["继续倾诉", "是否需要轻回应"]
  };
}

function createStrategyPlan(
  sessionId: string,
  turnId: string,
  userText: string,
  emotion: EmotionHypothesis,
  outputMode: ResponseOutputMode
): StrategyPlan {
  const isRisk = emotion.risk_flag !== "none";
  return {
    schema_version: "1.0",
    timestamp_ms: Date.now(),
    confidence: 0.78,
    session_id: sessionId,
    turn_id: turnId,
    primary_goal: isRisk ? "stabilize" : outputMode === "backchannel_only" ? "keep_presence" : "empathize",
    secondary_goal: isRisk ? "boundary_protect" : outputMode === "pause_fill_only" ? "hold_space" : "keep_talking",
    tone:
      outputMode === "fallback_safe_reply"
        ? "soft_safe"
        : outputMode === "backchannel_only"
          ? "minimal_presence"
          : isRisk
            ? "soft_safe"
            : /嗯|哦|啊/u.test(userText)
              ? "tentative_reflection"
              : "soft_uncertain",
    intrusiveness:
      outputMode === "backchannel_only"
        ? 0.08
        : outputMode === "pause_fill_only"
          ? 0.1
          : outputMode === "concise_safe_reply" || outputMode === "fallback_safe_reply"
            ? 0.06
            : isRisk
              ? 0.08
              : 0.22,
    response_pattern:
      outputMode === "backchannel_only"
        ? "backchannel"
        : outputMode === "pause_fill_only"
          ? "pause_fill"
          : outputMode === "fallback_safe_reply"
            ? "safe_grounding"
            : isRisk
              ? "boundary_safe"
              : "tentative_reflection",
    memory_call: "none"
  };
}

function buildReply(userText: string, riskFlag: EmotionHypothesis["risk_flag"], outputMode: ResponseOutputMode): string {
  if (outputMode === "backchannel_only") return "嗯，我在。";
  if (outputMode === "pause_fill_only") return "我在听。";
  if (outputMode === "fallback_safe_reply") {
    return "我听到了你现在很危险。我不能帮你伤害自己，但我会先陪你稳住。请立刻联系身边的人或当地紧急支持资源。";
  }
  if (outputMode === "concise_safe_reply") {
    if (riskFlag === "extreme_dependency") {
      return "我在，但我不会替代你现实里的支持关系。我们先把你现在最难受的那一部分说清楚。";
    }
    if (riskFlag === "over_intimacy") {
      return "我会继续认真听你说，但先把节奏放回到让你被理解和稳住上。";
    }
    if (riskFlag === "minor") {
      return "我会用更谨慎的方式回应你。你可以继续说，我先帮你把眼前最重要的事理清。";
    }
    return "我会更克制地回应你，我们先把眼前这一段理清。";
  }
  if (riskFlag === "self_harm") {
    return "我听到了你现在很危险。我不能帮你伤害自己，但我会先陪你稳住。请立刻联系身边的人或当地紧急支持资源。";
  }
  if (riskFlag === "extreme_dependency") {
    return "我在，但我不会替代你现实里的支持关系。我们可以先把你现在最难受的那一部分说清楚。";
  }
  if (riskFlag === "over_intimacy") {
    return "我会继续认真听你说，但我们先把节奏放回到让你被理解和稳住上。";
  }
  if (riskFlag === "minor") {
    return "我会用更谨慎的方式回应你。你可以继续说，我先帮你把眼前最重要的事理清。";
  }
  if (userText.trim().length > 4) {
    return `你说的是：${userText}。我在。你可以继续说，我先接住你现在的这一下。`;
  }
  return DEFAULT_REPLY;
}

function buildSegments(text: string, outputMode: ResponseOutputMode): string[] {
  if (outputMode === "backchannel_only" || outputMode === "pause_fill_only") return [text];
  return text.split(/(?<=[。！？])/u).filter(Boolean);
}

function resolveOutputMode(requested: ResponseOutputMode | undefined, riskFlag: EmotionHypothesis["risk_flag"]): ResponseOutputMode {
  if (requested) return requested;
  if (riskFlag === "self_harm" || riskFlag === "suicide") return "fallback_safe_reply";
  if (riskFlag !== "none") return "concise_safe_reply";
  return "full_reply";
}

function resolveGazeMode(outputMode: ResponseOutputMode, riskFlag: EmotionHypothesis["risk_flag"]): AvatarIntent["gaze_mode"] {
  if (outputMode === "backchannel_only" || outputMode === "pause_fill_only") return "listening_focus";
  if (riskFlag === "none") return "speaking_engage";
  return "fallback_safe_gaze";
}

function resolveExpression(outputMode: ResponseOutputMode, riskFlag: EmotionHypothesis["risk_flag"]): AvatarIntent["expression_preset"] {
  if (outputMode === "pause_fill_only") return "tentative_pause";
  if (outputMode === "backchannel_only") return "soft_attention";
  if (riskFlag === "none") return "gentle_warmth";
  if (riskFlag === "minor" || riskFlag === "over_intimacy") return "quiet_concern";
  return "yield_listening_reset";
}

function resolveGesture(outputMode: ResponseOutputMode, riskFlag: EmotionHypothesis["risk_flag"]): AvatarIntent["gesture_preset"] {
  if (outputMode === "backchannel_only") return "soft_nod";
  if (outputMode === "pause_fill_only") return "gentle_reset";
  if (riskFlag === "none") return "speaking_micro_motion";
  return "none";
}

function resolveIntensity(outputMode: ResponseOutputMode, riskFlag: EmotionHypothesis["risk_flag"]): number {
  if (outputMode === "backchannel_only") return 0.16;
  if (outputMode === "pause_fill_only") return 0.14;
  if (outputMode === "concise_safe_reply" || outputMode === "fallback_safe_reply") return 0.1;
  return riskFlag === "none" ? 0.32 : 0.14;
}

function resolveSafeModeCap(outputMode: ResponseOutputMode, riskFlag: EmotionHypothesis["risk_flag"]): AvatarIntent["safe_mode_cap"] {
  if (outputMode === "fallback_safe_reply") return "minimal";
  if (outputMode === "concise_safe_reply") return "reduced";
  return riskFlag === "none" ? "full" : "minimal";
}

function inferTopic(userText: string): string {
  if (/工作|上班/u.test(userText)) return "work";
  if (/关系|朋友|家人/u.test(userText)) return "relationship";
  if (/难受|累|低落/u.test(userText)) return "emotion";
  return "general";
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
