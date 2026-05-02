import type {
  AudioFrame,
  AvatarIntent,
  CurrentTurnTranscript,
  EmotionHypothesis,
  ResponsePayload,
  SessionSummary,
  StrategyPlan,
  UserStateVector
} from "../types.js";

export const PROVIDER_INTERFACE_VERSION = "1.1" as const;

export interface StreamingASRProvider {
  readonly providerVersion?: string;
  pushFrame(sessionId: string, turnId: string, frame: AudioFrame): CurrentTurnTranscript;
  flushFinal(sessionId: string, turnId: string, timestamp: number): CurrentTurnTranscript;
  reset(sessionId: string, turnId: string): void;
}

export type ResponseOutputMode =
  | "full_reply"
  | "concise_safe_reply"
  | "backchannel_only"
  | "pause_fill_only"
  | "fallback_safe_reply";

export type LLMReplyInput = {
  sessionId: string;
  turnId: string;
  userText: string;
  userStateVector?: UserStateVector;
  emotionHypothesis?: EmotionHypothesis;
  sessionSummary?: SessionSummary;
  outputMode?: ResponseOutputMode;
  /** §10 §9: Retrieved memory context for prompt injection */
  memoryContext?: MemoryContextForLLM;
};

/** Memory records retrieved for LLM prompt injection (§10 §9) */
export type MemoryContextForLLM = {
  /** Recent working memory from current session */
  recentTurns: string[];
  /** Relevant episodic memories from past sessions */
  episodicRecalls: string[];
  /** Stable user profile facts */
  profileFacts: string[];
  /** Handoff summary from previous session (if any) */
  handoffSummary?: string;
};

export type LLMReplyChunk = {
  strategyPlan: StrategyPlan;
  responsePayload: ResponsePayload;
  avatarIntent: AvatarIntent;
  transcript: CurrentTurnTranscript;
};

export interface StreamingLLMProvider {
  readonly providerVersion?: string;
  streamReply(input: LLMReplyInput): AsyncGenerator<LLMReplyChunk>;
  abort(sessionId: string, turnId: string): void;
}

export interface StreamingTTSProvider {
  readonly providerVersion?: string;
  streamSpeak(
    sessionId: string,
    turnId: string,
    text: string,
    onChunk?: (chunk: string, isFinal: boolean, timestamp: number) => void
  ): Promise<void>;
  stop(sessionId: string, turnId: string): void;
}

export type ProviderSet = {
  asr?: StreamingASRProvider;
  llm?: StreamingLLMProvider;
  tts?: StreamingTTSProvider;
  /** Escalation dialogue model — used for high-risk / high-value turns */
  escalationLlm?: StreamingLLMProvider;
  /** Cheap async utility model — used for memory consolidation, summaries */
  utilityLlm?: StreamingLLMProvider;
};
