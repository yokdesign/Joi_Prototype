import { CONTRACT_SINGLE_SOURCE, HARD_KPIS, PERSONA_BOUNDARY_BASELINE, TECHNICAL_SELECTION, PHASE1_PRESETS } from "./phase1.js";

export const CONTRACT_OBJECTS = [
  "CurrentTurnTranscript",
  "UserStateVector",
  "EmotionHypothesis",
  "SessionSummary",
  "StrategyPlan",
  "ResponsePayload",
  "AvatarIntent",
  "AvatarControlPacket",
  "LocalFeedback",
  "DuplexStateSnapshot",
  "UserTurnState",
  "SpeechPlaybackState",
  "SafetyFallbackState"
] as const;

export const EVENT_MANIFEST = [
  "speech_started",
  "speech_ended",
  "short_pause",
  "long_pause",
  "speaking_started",
  "speaking_stopped",
  "barge_in_detected",
  "backchannel_triggered",
  "backchannel_suppressed",
  "pause_fill_triggered",
  "duplex_state_changed",
  "duplex_fallback_entered",
  "duplex_fallback_exited",
  "safety_mode_changed",
  "avatar_runtime_degraded"
] as const;

export function getFreezeCoreArtifacts() {
  return {
    contractSingleSource: CONTRACT_SINGLE_SOURCE,
    personaBoundaryBaseline: PERSONA_BOUNDARY_BASELINE,
    hardKpis: HARD_KPIS,
    technicalSelection: TECHNICAL_SELECTION,
    targetModes: Object.keys(PHASE1_PRESETS),
    canonicalObjects: CONTRACT_OBJECTS,
    eventManifest: EVENT_MANIFEST
  };
}
