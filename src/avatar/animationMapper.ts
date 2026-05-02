import type { AvatarControlPacket, AvatarIntent, SafetyFallbackState } from "../types.js";
import { resolveSafetyBehavior } from "../orchestrator/safetyGuard.js";
import { mapTextToVisemes } from "./lipSync.js";

export function buildAvatarControlPacket(params: {
  sessionId: string;
  turnId: string;
  avatarIntent: AvatarIntent;
  text: string;
  safety: SafetyFallbackState;
}): AvatarControlPacket {
  const { sessionId, turnId, avatarIntent, text, safety } = params;
  const safetyBehavior = resolveSafetyBehavior(safety);
  const restricted = safety.safety_mode !== "normal";

  // M2: Compute pre-safety emotion values for logging/replay
  const originalValence = avatarIntent.expression_preset === "gentle_warmth" ? 0.35 : 0.12;
  const originalArousal = Math.min(0.5, avatarIntent.intensity + 0.1);

  return {
    schema_version: "1.0",
    timestamp_ms: Date.now(),
    confidence: 0.82,
    session_id: sessionId,
    turn_id: turnId,
    emotion: {
      valence: restricted ? -0.05 : originalValence,
      arousal: restricted ? 0.08 : originalArousal
    },
    // M2: Pre-safety emotion preserved for downstream logging/replay
    original_emotion: { valence: originalValence, arousal: originalArousal },
    face: {
      smile: restricted ? 0.02 : avatarIntent.expression_preset === "gentle_warmth" ? 0.24 : 0.08,
      brow_down: avatarIntent.expression_preset === "quiet_concern" ? 0.22 : 0.06,
      blink: 0.12
    },
    gaze: {
      target: avatarIntent.gaze_mode,
      intensity: restricted ? 0.3 : 0.65
    },
    gesture: {
      preset:
        restricted && (safetyBehavior.avatarCap === "minimal" || avatarIntent.gesture_preset !== "gentle_reset")
          ? "none"
          : avatarIntent.gesture_preset,
      weight: restricted ? (safetyBehavior.avatarCap === "minimal" ? 0.08 : 0.12) : Math.max(0.18, avatarIntent.intensity)
    },
    speech: {
      viseme_stream: mapTextToVisemes(text),
      energy: restricted ? (safetyBehavior.avatarCap === "minimal" ? 0.12 : 0.18) : Math.min(0.72, 0.2 + text.length / 40)
    }
  };
}
