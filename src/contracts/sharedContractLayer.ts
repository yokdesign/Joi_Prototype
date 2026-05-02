/**
 * Shared Contract Layer — types exported for both Agent Core and Presentation Layer (Unity).
 *
 * This module formalizes the boundary between the Node.js Agent Core and
 * any external presentation client (Unity, Web, etc.), providing a single
 * import surface for all cross-boundary types.
 *
 * schema_version: "1.1" — includes emotion state and memory summary fields.
 */

// ── Re-exports from core types ────────────────────────────────────

export type {
  DuplexStateName,
  DuplexReason,
  SafetyMode,
  RiskFlag,
  DuplexPermission,
  FallbackLevel,
  AvatarExpressionPreset,
  AvatarGesturePreset,
  AvatarIntent,
  AvatarControlPacket,
  AvatarRuntimeSnapshot,
  SafetyFallbackState,
  DuplexStateSnapshot,
  SpeechPlaybackState,
  SpeechPlaybackStatus,
  StopReason,
  LocalFeedback,
  EnvelopeEventName,
  EventEnvelope,
  TurnStatus,
} from "../types.js";

export type { EmotionStateName } from "../emotion/emotionTypes.js";

// ── Contract version ──────────────────────────────────────────────

export const SCHEMA_VERSION = "1.1" as const;

// ── Cross-boundary snapshot (superset sent to presentation layer) ─

export type PresentationSnapshot = {
  schema_version: typeof SCHEMA_VERSION;
  timestamp_ms: number;
  session_id: string;

  duplex_state: import("../types.js").DuplexStateName;
  duplex_reason: import("../types.js").DuplexReason;

  emotion_state: import("../emotion/emotionTypes.js").EmotionStateName;

  safety_mode: import("../types.js").SafetyMode;
  risk_flag: import("../types.js").RiskFlag;
  duplex_permission: import("../types.js").DuplexPermission;
  avatar_restriction_level: "full" | "reduced" | "minimal";

  avatar: {
    gaze_mode: import("../types.js").AvatarIntent["gaze_mode"];
    expression_preset: import("../types.js").AvatarExpressionPreset;
    gesture_preset: import("../types.js").AvatarGesturePreset;
    intensity: number;
    speaking: boolean;
  };

  memory_summary?: {
    active_topics: string[];
    emotional_trend: string;
    relationship_stage: number;
  };

  connection_status: "connected" | "degraded" | "disconnected";
};

// ── Connection lifecycle messages ─────────────────────────────────

export type ConnectionLostMessage = {
  type: "connection_lost";
  timestamp_ms: number;
  session_id: string;
  reason: "heartbeat_timeout" | "websocket_close" | "network_error" | "server_shutdown";
  last_known_state: {
    duplex_state: import("../types.js").DuplexStateName;
    emotion_state: import("../emotion/emotionTypes.js").EmotionStateName;
  };
};

export type ConnectionRestoredMessage = {
  type: "connection_restored";
  timestamp_ms: number;
  session_id: string;
  recovery_snapshot: PresentationSnapshot;
};

// ── Local degradation behavior (what the client should do offline) ─

export type LocalDegradationConfig = {
  breathing_enabled: boolean;
  gaze_mode: "soft_attention" | "neutral_hold";
  expression_preset: "soft_attention";
  gesture_preset: "none";
  speaking: false;
  max_offline_duration_ms: number;
};

export const DEFAULT_LOCAL_DEGRADATION: LocalDegradationConfig = {
  breathing_enabled: true,
  gaze_mode: "soft_attention",
  expression_preset: "soft_attention",
  gesture_preset: "none",
  speaking: false,
  max_offline_duration_ms: 30_000,
};

// ── Heartbeat ─────────────────────────────────────────────────────

export type HeartbeatMessage = {
  type: "heartbeat";
  timestamp_ms: number;
  session_id: string;
  seq: number;
};

export type HeartbeatAckMessage = {
  type: "heartbeat_ack";
  timestamp_ms: number;
  session_id: string;
  server_time_ms: number;
};

export const HEARTBEAT_INTERVAL_MS = 5_000;
export const HEARTBEAT_TIMEOUT_MS = 15_000;
