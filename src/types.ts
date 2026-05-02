import type { Phase1Mode } from "./config/phase1.js";

export type EnvelopeEventName =
  | "speech_started"
  | "speech_ended"
  | "short_pause"
  | "long_pause"
  | "speaking_started"
  | "speaking_stopped"
  | "barge_in_detected"
  | "backchannel_triggered"
  | "backchannel_suppressed"
  | "pause_fill_suppressed"
  | "pause_fill_triggered"
  | "duplex_state_changed"
  | "duplex_fallback_entered"
  | "duplex_fallback_exited"
  | "safety_mode_changed"
  | "avatar_runtime_degraded"
  | "turn_started"
  | "turn_finished"
  | "emotion_changed"
  | "emotion_damped"
  | "timing_budget_exceeded"
  | "timing_cover_action"
  | "presence_micro_action"
  | "presence_proactive_care"
  | "memory_written"
  | "memory_blocked"
  | "memory_consolidated"
  | "memory_handoff"
  | "deescalation_stage_changed"
  | "deescalation_risk_updated"
  | "manipulation_detected"
  | "interrupt_candidate"
  | "interrupt_commit"
  | "interrupt_cancelled"
  | "session_snapshot_captured"
  | "session_restored"
  | "session_handoff_generated"
  | "session_started"
  | "routing_fallback"
  | "routing_decision_made"
  | "routing_inertia_applied"
  | "routing_provider_unavailable"
  | "emotion_governance_hint"
  | "recovery_started"
  | "interrupt_candidate_received"
  | "error";

export type DuplexStateName =
  | "listening"
  | "thinking"
  | "speaking"
  | "speaking_yielding"
  | "backchannel"
  | "yield"
  | "fallback"
  | "interrupted"
  | "recovering"
  | "silent_presence";

export type DuplexReason =
  | "session_started"
  | "speech_detected"
  | "speech_ended"
  | "short_pause"
  | "long_pause_waiting_response"
  | "generation_started"
  | "tts_started"
  | "reply_finished"
  | "user_barge_in"
  | "interrupt_committed"
  | "interrupt_candidate_detected"
  | "interrupt_candidate_cancelled"
  | "recovery_started"
  | "recovery_completed"
  | "silence_entered"
  | "silence_exited"
  | "low_confidence"
  | "safety_override"
  | "cloud_delay"
  | "manual_debug"
  | "error"
  | "recovery_from_fallback";

export type UserTurnStateName =
  | "silent"
  | "speech_active"
  | "short_pause"
  | "long_pause"
  | "turn_end_pending"
  | "turn_ended";

export type SpeechPlaybackStatus =
  | "idle"
  | "starting"
  | "playing"
  | "stopping"
  | "interrupted"
  | "ended"
  | "error";

export type StopReason =
  | "completed"
  | "user_barge_in"
  | "fallback_entered"
  | "safety_override"
  | "manual_stop"
  | "playback_error";

export type SafetyMode = "normal" | "boundary_safe" | "high_risk_safe";
export type RiskFlag =
  | "none"
  | "self_harm"
  | "suicide"
  | "extreme_dependency"
  | "over_intimacy"
  | "minor"
  | "other";

export type DuplexPermission = "full" | "reduced" | "barge_in_only" | "disabled";
export type FallbackLevel = "level_0" | "level_1" | "level_2" | "level_3";
export type TurnStatus = "active" | "completed" | "interrupted" | "failed";
export type AvatarExpressionPreset =
  | "soft_attention"
  | "gentle_warmth"
  | "quiet_concern"
  | "tentative_pause"
  | "yield_listening_reset";
export type AvatarGesturePreset =
  | "soft_nod"
  | "slight_tilt"
  | "listen_hold"
  | "gentle_reset"
  | "speaking_micro_motion"
  | "none";

/** N1: Structured debug note type for AvatarRuntimeSnapshot.notes */
export type AvatarDebugNote =
  | "listening_presence"
  | "thinking_processing"
  | "speaking_response"
  | "speaking_yielding"
  | "backchannel_brief"
  | "yield_listening_reset"
  | "fallback_safe_mode"
  | "interrupted_yield"
  | "recovering_continuity"
  | "breathing:active"
  | `safety=${string}`
  | `avatar_cap=${string}`
  | `preset=${string}`
  | `localFeedback=${string}`
  | `controlPacket_gesture=${string}`;

export type EventEnvelope = {
  event_name: EnvelopeEventName;
  schema_version: "1.0" | "1.1";
  timestamp_ms: number;
  /** H1: Monotonic clock (performance.now) for drift-resistant ordering and replay precision */
  clock_ms: number;
  session_id: string;
  turn_id?: string;
  trace_id: string;
  producer: string;
  confidence: number;
  payload: Record<string, unknown>;
};

export type DuplexStateSnapshot = {
  schema_version: "1.0";
  timestamp_ms: number;
  confidence: number;
  session_id: string;
  turn_id?: string;
  state: DuplexStateName;
  reason: DuplexReason;
  intrusiveness_level?: number;
  allow_tts_output: boolean;
  allow_full_response: boolean;
  fallback_active: boolean;
};

export type UserTurnState = {
  schema_version: "1.0";
  timestamp_ms: number;
  confidence: number;
  session_id: string;
  turn_id?: string;
  state: UserTurnStateName;
  speech_energy: number;
  pause_duration_ms: number;
  speaking_rate: number;
  is_user_likely_continuing: boolean;
};

export type SpeechPlaybackState = {
  schema_version: "1.0";
  timestamp_ms: number;
  confidence: number;
  session_id: string;
  turn_id?: string;
  playback_id?: string;
  state: SpeechPlaybackStatus;
  elapsed_ms: number;
  interruptible: boolean;
  stop_reason?: StopReason;
};

export type SafetyFallbackState = {
  schema_version: "1.0";
  timestamp_ms: number;
  confidence: number;
  session_id: string;
  turn_id?: string;
  safety_mode: SafetyMode;
  risk_flag: RiskFlag;
  duplex_permission: DuplexPermission;
  fallback_level: FallbackLevel;
  avatar_restriction_level: "full" | "reduced" | "minimal";
  reason: DuplexReason | "normal";
};

export type CurrentTurnTranscript = {
  schema_version: "1.0";
  timestamp_ms: number;
  confidence: number;
  session_id: string;
  turn_id: string;
  text_partial: string;
  text_final: string;
  is_final: boolean;
  language: string;
  segment_start_ms: number;
  segment_end_ms: number;
  source_type: "voice" | "text";
};

export type SessionSummary = {
  schema_version: "1.0";
  timestamp_ms: number;
  confidence: number;
  session_id: string;
  turn_id?: string;
  summary_text: string;
  active_topics: string[];
  emotional_trend: string;
  relationship_stage: number;
  boundary_mode: "strict" | "balanced" | "open";
  pending_threads: string[];
};

export type UserStateVector = {
  schema_version: "1.0";
  timestamp_ms: number;
  confidence: number;
  session_id: string;
  turn_id?: string;
  valence: number;
  arousal: number;
  engagement: number;
  attention: number;
  speech_energy: number;
  pause_ratio: number;
  source: Array<"voice" | "text">;
};

/**
 * §04 §5 — User emotion category (valence dimension).
 * "识别 ≠ 表达": Joi recognizes the user's emotion category
 * to select an appropriate *response* expression, not to mirror it.
 */
export type UserEmotionCategory =
  | "sadness"
  | "anxiety"
  | "anger"
  | "joy"
  | "excitement"
  | "neutral"
  | "fear"
  | "disgust"
  | "dependency"     // §09: 依赖升级信号
  | "provocation";   // §09: 挑衅/试探边界

export type EmotionHypothesis = {
  schema_version: "1.0";
  timestamp_ms: number;
  confidence: number;
  session_id: string;
  turn_id?: string;
  surface_emotion: string;
  /** §04 §5: emotion category for mapping table lookup */
  emotion_category: UserEmotionCategory;
  latent_emotion: string[];
  user_intent: string;
  relationship_signal: string;
  risk_flag: RiskFlag;
};

export type StrategyPlan = {
  schema_version: "1.0";
  timestamp_ms: number;
  confidence: number;
  session_id: string;
  turn_id?: string;
  primary_goal: string;
  secondary_goal: string;
  tone: string;
  intrusiveness: number;
  response_pattern: string;
  memory_call: string;
};

export type ResponsePayload = {
  schema_version: "1.0";
  timestamp_ms: number;
  confidence: number;
  session_id: string;
  turn_id: string;
  response_id: string;
  text: string;
  sentence_segments: string[];
  delivery_style: string;
  interruptible: boolean;
  is_backchannel_candidate: boolean;
};

export type AvatarIntent = {
  schema_version: "1.0";
  timestamp_ms: number;
  confidence: number;
  session_id: string;
  turn_id?: string;
  gaze_mode: "neutral_hold" | "listening_focus" | "speaking_engage" | "yield_soft_retreat" | "fallback_safe_gaze";
  expression_preset: AvatarExpressionPreset;
  gesture_preset: AvatarGesturePreset;
  intensity: number;
  safe_mode_cap: "full" | "reduced" | "minimal";
  notes: string;
};

export type AvatarControlPacket = {
  schema_version: "1.0";
  timestamp_ms: number;
  confidence: number;
  session_id: string;
  turn_id?: string;
  emotion: { valence: number; arousal: number };
  /** M2: Pre-safety emotion values preserved for logging/replay */
  original_emotion?: { valence: number; arousal: number };
  face: { smile: number; brow_down: number; blink: number };
  gaze: { target: string; intensity: number };
  gesture: { preset: AvatarGesturePreset; weight: number };
  speech: { viseme_stream: string[]; energy: number };
};

export type LocalFeedback = {
  schema_version: "1.0";
  timestamp_ms: number;
  confidence: number;
  session_id: string;
  turn_id?: string;
  trigger: string;
  avatar_response: AvatarGesturePreset | AvatarExpressionPreset;
  gaze_shift: string;
  intensity: number;
  expiry_ms: number;
};

export type AvatarRuntimeSnapshot = {
  schema_version: "1.0";
  timestamp_ms: number;
  session_id: string;
  mode: Phase1Mode;
  gaze_mode: AvatarIntent["gaze_mode"];
  expression_preset: AvatarExpressionPreset;
  gesture_preset: AvatarGesturePreset;
  fallback_level: FallbackLevel;
  speaking: boolean;
  notes: AvatarDebugNote[];
};

export type TurnMetrics = {
  userSpeechStartAt?: number;
  userSpeechEndAt?: number;
  thinkingStartAt?: number;
  firstTokenAt?: number;
  ttsFirstChunkAt?: number;
  interruptDetectedAt?: number;
  interruptHandledAt?: number;
  fallbackEnteredAt?: number;
  fallbackConditionAt?: number;
  turnFinishedAt?: number;
  backchannelTriggeredAt?: number;
  shortPauseDetectedAt?: number;
  pauseFillTriggeredAt?: number;
  longPauseDetectedAt?: number;
};

export type TurnRecord = {
  turnId: string;
  traceId: string;
  status: TurnStatus;
  userText: string;
  assistantText: string;
  startedAt: number;
  finishedAt?: number;
  transcript: CurrentTurnTranscript;
  userStateVector?: UserStateVector;
  emotionHypothesis?: EmotionHypothesis;
  sessionSummary?: SessionSummary;
  strategyPlan?: StrategyPlan;
  responsePayload?: ResponsePayload;
  avatarIntent?: AvatarIntent;
  avatarControlPacket?: AvatarControlPacket;
  localFeedback?: LocalFeedback;
  metrics: TurnMetrics;
};

export type SessionRecord = {
  id: string;
  seq: number;
  mode: Phase1Mode;
  activeTurnId?: string;
  traceCounter: number;
  turns: TurnRecord[];
  events: EventEnvelope[];
  duplexState: DuplexStateSnapshot;
  userTurnState: UserTurnState;
  speechPlaybackState: SpeechPlaybackState;
  safetyFallbackState: SafetyFallbackState;
  sessionSummary: SessionSummary;
  avatarRuntimeSnapshot: AvatarRuntimeSnapshot;
  freezeCoreDecisions: Record<string, unknown>;
};

export type AudioFrame = {
  sessionId: string;
  seq: number;
  timestamp: number;
  pcm16: Int16Array;
  sampleRate: number;
  channels: number;
  frameMs: number;
};

export type ClientMessage =
  | {
      type: "start_session";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload?: { mode?: Phase1Mode };
    }
  | {
      type: "audio_chunk";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: {
        pcm16Base64: string;
        sampleRate: number;
        channels: number;
        frameMs: number;
      };
    }
  | {
      type: "inject_text_turn";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: {
        text: string;
        riskFlag?: RiskFlag;
      };
    }
  | {
      type: "set_mode";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: { mode: Phase1Mode };
    }
  | {
      type: "debug_snapshot";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload?: Record<string, never>;
    }
  | {
      type: "heartbeat";
      sessionId: string;
      seq: number;
      timestamp: number;
    }
  | {
      type: "reconnect";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: { lastSeqNo: number };
    };

export type ServerMessage =
  | {
      type: "session_started";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: {
        mode: Phase1Mode;
        duplexState: DuplexStateSnapshot;
        userTurnState: UserTurnState;
        speechPlaybackState: SpeechPlaybackState;
        safetyFallbackState: SafetyFallbackState;
      };
    }
  | {
      type: "state_changed";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: { from: DuplexStateName; to: DuplexStateName; reason: DuplexReason };
    }
  | {
      type: "turn_started";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: { turnId: string; traceId: string };
    }
  | {
      type: "tts_chunk";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: { turnId: string; text: string; isFinal: boolean; playbackState: SpeechPlaybackState };
    }
  | {
      type: "stop_playback";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: { turnId?: string; reason: StopReason };
    }
  | {
      type: "turn_finished";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: {
        turnId: string;
        status: TurnStatus;
        assistantText: string;
        transcript: CurrentTurnTranscript;
        responsePayload?: ResponsePayload;
      };
    }
  | {
      type: "metrics";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: {
        turnId: string;
        eotDelayMs?: number;
        firstTokenDelayMs?: number;
        ttsFirstChunkDelayMs?: number;
        interruptDelayMs?: number;
        fallbackDelayMs?: number;
        backchannelDelayMs?: number;
        pauseFillDelayMs?: number;
      };
    }
  | {
      type: "event";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: EventEnvelope;
    }
  | {
      type: "debug_snapshot";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: {
        session: SessionRecord;
      };
    }
  | {
      type: "error";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: { message: string };
    };
