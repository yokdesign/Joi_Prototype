/**
 * contractValidator.ts
 *
 * H2: Dev-mode cross-layer contract assertions.
 * Validates invariants at turn boundaries that span multiple subsystems.
 *
 * These checks run ONLY in dev/debug mode (controlled by caller).
 * Violations are logged as events, never thrown — they are diagnostic, not blocking.
 */

import type {
  DuplexStateName,
  DuplexStateSnapshot,
  SafetyFallbackState,
  AvatarRuntimeSnapshot,
} from "../types.js";

export interface ContractViolation {
  contract: string;
  message: string;
  severity: "error" | "warning";
}

/**
 * 1. Emotion-Behavior Separation: Avatar expression must not encode behavior state names.
 *    The emotion layer and behavior layer must remain independent.
 */
export function checkEmotionBehaviorSeparation(
  avatarSnapshot: AvatarRuntimeSnapshot,
  duplexState: DuplexStateName
): ContractViolation[] {
  const violations: ContractViolation[] = [];
  // Expression presets must not contain behavior state names
  const behaviorNames: DuplexStateName[] = [
    "listening", "thinking", "speaking", "speaking_yielding",
    "backchannel", "yield", "fallback", "interrupted", "recovering", "silent_presence"
  ];
  for (const name of behaviorNames) {
    if (avatarSnapshot.expression_preset.includes(name)) {
      violations.push({
        contract: "emotion_behavior_separation",
        message: `expression_preset "${avatarSnapshot.expression_preset}" contains behavior state name "${name}"`,
        severity: "warning",
      });
    }
  }
  return violations;
}

/**
 * 2. Safety Override Priority: When safety mode is non-normal,
 *    Avatar must not show high-arousal expressions.
 */
export function checkSafetyOverridePriority(
  avatarSnapshot: AvatarRuntimeSnapshot,
  safety: SafetyFallbackState
): ContractViolation[] {
  const violations: ContractViolation[] = [];
  if (safety.safety_mode !== "normal") {
    const highArousalExpressions = ["gentle_warmth"];
    if (highArousalExpressions.includes(avatarSnapshot.expression_preset)) {
      violations.push({
        contract: "safety_override_priority",
        message: `safety_mode="${safety.safety_mode}" but expression="${avatarSnapshot.expression_preset}" is high-arousal`,
        severity: "error",
      });
    }
    if (avatarSnapshot.speaking && safety.duplex_permission === "disabled") {
      violations.push({
        contract: "safety_override_priority",
        message: `duplex_permission=disabled but speaking=true`,
        severity: "error",
      });
    }
  }
  return violations;
}

/**
 * 3. State-Avatar Consistency: The Avatar snapshot should reflect the current behavior state.
 *    E.g., speaking state should have speaking=true when playback is active.
 */
export function checkStateAvatarConsistency(
  avatarSnapshot: AvatarRuntimeSnapshot,
  duplexState: DuplexStateName,
  duplexSnapshot: DuplexStateSnapshot
): ContractViolation[] {
  const violations: ContractViolation[] = [];
  // If state is fallback, Avatar should use fallback gaze
  if (duplexState === "fallback" && avatarSnapshot.gaze_mode !== "fallback_safe_gaze") {
    violations.push({
      contract: "state_avatar_consistency",
      message: `state=fallback but gaze_mode="${avatarSnapshot.gaze_mode}" (expected fallback_safe_gaze)`,
      severity: "warning",
    });
  }
  // If fallback_active, fallback_level should be non-zero
  if (duplexSnapshot.fallback_active && avatarSnapshot.fallback_level === "level_0") {
    violations.push({
      contract: "state_avatar_consistency",
      message: `fallback_active=true but avatar fallback_level=level_0`,
      severity: "warning",
    });
  }
  return violations;
}

/**
 * Run all contract checks. Returns empty array if all pass.
 */
export function validateContracts(params: {
  avatarSnapshot: AvatarRuntimeSnapshot;
  duplexState: DuplexStateName;
  duplexSnapshot: DuplexStateSnapshot;
  safety: SafetyFallbackState;
}): ContractViolation[] {
  return [
    ...checkEmotionBehaviorSeparation(params.avatarSnapshot, params.duplexState),
    ...checkSafetyOverridePriority(params.avatarSnapshot, params.safety),
    ...checkStateAvatarConsistency(params.avatarSnapshot, params.duplexState, params.duplexSnapshot),
  ];
}
