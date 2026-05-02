import type {
  AvatarControlPacket,
  AvatarDebugNote,
  AvatarIntent,
  AvatarRuntimeSnapshot,
  DuplexStateSnapshot,
  LocalFeedback,
  SafetyFallbackState,
  SpeechPlaybackState
} from "../types.js";
import type { Phase1Mode, Phase1Preset } from "../config/phase1.js";
import { resolveSafetyBehavior } from "../orchestrator/safetyGuard.js";

export class AvatarRuntimeController {
  private snapshot: AvatarRuntimeSnapshot;

  constructor(mode: Phase1Mode, preset: Phase1Preset, sessionId: string) {
    this.snapshot = {
      schema_version: "1.0",
      timestamp_ms: Date.now(),
      session_id: sessionId,
      mode,
      gaze_mode: "neutral_hold",
      expression_preset: "soft_attention",
      gesture_preset: "listen_hold",
      fallback_level: "level_0",
      speaking: false,
      notes: [`preset=${preset.avatar.debugLabel}`]
    };
  }

  apply(params: {
    duplex: DuplexStateSnapshot;
    playback: SpeechPlaybackState;
    safety: SafetyFallbackState;
    avatarIntent?: AvatarIntent;
    avatarControlPacket?: AvatarControlPacket;
    localFeedback?: LocalFeedback;
  }): AvatarRuntimeSnapshot {
    const { duplex, playback, safety, avatarIntent, avatarControlPacket, localFeedback } = params;
    const notes: AvatarDebugNote[] = [];

    let gazeMode: AvatarRuntimeSnapshot["gaze_mode"] = "neutral_hold";
    let expression: AvatarRuntimeSnapshot["expression_preset"] = "soft_attention";
    let gesture: AvatarRuntimeSnapshot["gesture_preset"] = "listen_hold";
    let speaking = playback.state === "playing" || playback.state === "starting";

    if (duplex.state === "speaking") {
      gazeMode = "speaking_engage";
      expression = avatarIntent?.expression_preset ?? "gentle_warmth";
      gesture = avatarIntent?.gesture_preset ?? "speaking_micro_motion";
      notes.push("speaking_response");
    } else if (duplex.state === "yield") {
      gazeMode = "yield_soft_retreat";
      expression = "yield_listening_reset";
      gesture = "gentle_reset";
      notes.push("yield_listening_reset");
    } else if (duplex.state === "backchannel") {
      gazeMode = "listening_focus";
      expression = avatarIntent?.expression_preset ?? "gentle_warmth";
      gesture = localFeedback?.avatar_response === "soft_nod" ? "soft_nod" : "none";
      notes.push("backchannel_brief");
    } else if (duplex.state === "fallback") {
      gazeMode = "fallback_safe_gaze";
      expression = "yield_listening_reset";
      gesture = "none";
      notes.push("fallback_safe_mode");
    } else if (duplex.state === "thinking") {
      // H2: Thinking state — use cover action overrides if available via localFeedback
      gazeMode = "listening_focus";
      expression = "soft_attention";
      gesture = "listen_hold";
      if (localFeedback) {
        if (isGesture(localFeedback.avatar_response)) gesture = localFeedback.avatar_response;
        if (isExpression(localFeedback.avatar_response)) expression = localFeedback.avatar_response;
        if (localFeedback.gaze_shift) gazeMode = localFeedback.gaze_shift as typeof gazeMode;
      }
      notes.push("thinking_processing");
    } else if (duplex.state === "interrupted" || duplex.state === "speaking_yielding") {
      gazeMode = "yield_soft_retreat";
      expression = "tentative_pause";
      gesture = "gentle_reset";
      notes.push(duplex.state === "interrupted" ? "interrupted_yield" : "speaking_yielding");
    } else if (duplex.state === "recovering") {
      gazeMode = "listening_focus";
      expression = "gentle_warmth";
      gesture = "soft_nod";
      notes.push("recovering_continuity");
    } else {
      gazeMode = duplex.state === "listening" ? "listening_focus" : "neutral_hold";
      expression = localFeedback && isExpression(localFeedback.avatar_response)
        ? localFeedback.avatar_response
        : "soft_attention";
      gesture = localFeedback && isGesture(localFeedback.avatar_response)
        ? localFeedback.avatar_response
        : "listen_hold";
      notes.push("listening_presence");
      notes.push("breathing:active");
    }

    const safetyBehavior = resolveSafetyBehavior(safety);
    if (safety.safety_mode !== "normal") {
      gazeMode = "fallback_safe_gaze";
      expression = safetyBehavior.avatarCap === "minimal" ? "yield_listening_reset" : "quiet_concern";
      if (gesture !== "gentle_reset") gesture = safetyBehavior.avatarCap === "minimal" ? "none" : "listen_hold";
      speaking = speaking && safety.duplex_permission !== "disabled" && safetyBehavior.allowFullResponse;
      notes.push(`safety=${safety.risk_flag}`);
      notes.push(`avatar_cap=${safetyBehavior.avatarCap}`);
    }

    if (avatarControlPacket?.gesture.preset) {
      gesture = avatarControlPacket.gesture.preset;
    }

    this.snapshot = {
      ...this.snapshot,
      timestamp_ms: Date.now(),
      gaze_mode: gazeMode,
      expression_preset: expression,
      gesture_preset: gesture,
      fallback_level: safety.fallback_level,
      speaking,
      notes
    };
    return this.snapshot;
  }

  getSnapshot(): AvatarRuntimeSnapshot {
    return this.snapshot;
  }
}

function isExpression(value: string): value is AvatarRuntimeSnapshot["expression_preset"] {
  return [
    "soft_attention",
    "gentle_warmth",
    "quiet_concern",
    "tentative_pause",
    "yield_listening_reset"
  ].includes(value);
}

function isGesture(value: string): value is AvatarRuntimeSnapshot["gesture_preset"] {
  return ["soft_nod", "slight_tilt", "listen_hold", "gentle_reset", "speaking_micro_motion", "none"].includes(
    value
  );
}
