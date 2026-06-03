import type { MicroResponseRiskLevel as RegistryMicroResponseRiskLevel } from "./microResponseAssetRegistry.js";

export const NO_SELF_TRIGGER_POLICY_VERSION = "no-self-trigger-policy-v1" as const;

export type NoSelfTriggerAction =
  | "allow_user_input"
  | "suppress_as_self_echo"
  | "require_confirmation"
  | "delay_decision";

export type NoSelfTriggerReason =
  | "no_recent_output_low_risk"
  | "same_transcript_hash_as_last_output"
  | "micro_response_short_input_self_echo_window"
  | "micro_response_recently_played_short_input"
  | "main_voice_active_short_input"
  | "output_active_aec_unavailable_short_input"
  | "client_aec_untrusted_output_active"
  | "asr_partial_output_active_delay"
  | "self_echo_risk_high"
  | "vad_risk_high"
  | "recent_output_high_risk"
  | "long_input_or_high_user_confidence_requires_confirmation"
  | "self_echo_window_expired_low_risk"
  | "recent_output_window_expired_requires_confirmation"
  | "input_time_before_output_trace";

export type NoSelfTriggerConfidence = number;

export type NoSelfTriggerRiskLevel = RegistryMicroResponseRiskLevel;

export type NoSelfTriggerInputSignalKind =
  | "vad"
  | "asr_partial"
  | "asr_final"
  | "interruption_candidate"
  | "user_feedback_candidate";

export type NoSelfTriggerOutputChannel = "main_voice" | "micro_response" | "none" | "unknown";

export type NoSelfTriggerClientAecStatus = "active" | "disabled" | "unavailable" | "unknown";

export interface RecentOutputTrace {
  readonly channel: NoSelfTriggerOutputChannel;
  readonly asset_id: string | null;
  readonly text_hash: string | null;
  readonly started_at_ms: number | null;
  readonly ended_at_ms: number | null;
  readonly playback_gain: number | null;
  readonly self_echo_risk: NoSelfTriggerRiskLevel | string;
  readonly vad_risk: NoSelfTriggerRiskLevel | string;
  readonly active: boolean;
}

export interface InputSignalTrace {
  readonly event_time_ms: number;
  readonly signal_kind: NoSelfTriggerInputSignalKind;
  readonly candidate_transcript_hash: string | null;
  readonly candidate_transcript_length: number | null;
  readonly user_speaking_confidence?: number | null;
}

export interface NoSelfTriggerContext {
  readonly input_event_time_ms: number;
  readonly input_signal_kind: NoSelfTriggerInputSignalKind;
  readonly output_active: boolean;
  readonly last_output_channel: NoSelfTriggerOutputChannel;
  readonly last_output_asset_id: string | null;
  readonly last_output_text_hash: string | null;
  readonly last_output_started_at_ms: number | null;
  readonly last_output_ended_at_ms: number | null;
  readonly playback_gain: number | null;
  readonly self_echo_risk: NoSelfTriggerRiskLevel | string;
  readonly vad_risk: NoSelfTriggerRiskLevel | string;
  readonly aec_available: boolean;
  readonly client_aec_status: NoSelfTriggerClientAecStatus;
  readonly candidate_transcript_hash: string | null;
  readonly candidate_transcript_length: number | null;
  readonly micro_response_recently_played: boolean;
  readonly main_voice_recently_played: boolean;
  readonly user_speaking_confidence?: number | null;
  readonly allow_experimental_overlap?: boolean;
  readonly recent_output_trace?: RecentOutputTrace | null;
  readonly input_signal_trace?: InputSignalTrace | null;
}

export interface NoSelfTriggerPolicyConfig {
  readonly self_echo_window_ms: number;
  readonly recent_output_window_ms: number;
  readonly short_input_max_transcript_length: number;
  readonly very_short_input_max_transcript_length: number;
  readonly long_input_min_transcript_length: number;
  readonly high_user_speaking_confidence: number;
  readonly medium_user_speaking_confidence: number;
  readonly require_confirmation_for_medium_risk: boolean;
  readonly allow_experimental_overlap: boolean;
}

export interface NoSelfTriggerDecision {
  readonly action: NoSelfTriggerAction;
  readonly reason: NoSelfTriggerReason;
  readonly confidence: NoSelfTriggerConfidence;
  readonly suppression_window_ms: number;
  readonly matched_output_asset_id: string | null;
  readonly matched_output_channel: NoSelfTriggerOutputChannel;
  readonly telemetry_labels: readonly string[];
  readonly should_drop_input: false;
  readonly runtime_enabled_remains_false: true;
}

const RISK_RANK: Record<NoSelfTriggerRiskLevel, number> = {
  low: 0,
  medium_low: 1,
  medium: 2,
  high: 3,
  unknown: 4,
};

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function nonNegativeNumberOrNull(value: unknown): number | null {
  return isFiniteNumber(value) && value >= 0 ? value : null;
}

function normalizeRisk(value: unknown): NoSelfTriggerRiskLevel {
  if (value === "low" || value === "medium_low" || value === "medium" || value === "high" || value === "unknown") {
    return value;
  }
  return "unknown";
}

function worseRisk(a: unknown, b: unknown): NoSelfTriggerRiskLevel {
  const normalizedA = normalizeRisk(a);
  const normalizedB = normalizeRisk(b);
  return RISK_RANK[normalizedA] >= RISK_RANK[normalizedB] ? normalizedA : normalizedB;
}

function confidence(value: number): NoSelfTriggerConfidence {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(1, value));
}

function recentOutputFromContext(context: NoSelfTriggerContext): RecentOutputTrace {
  if (context.recent_output_trace) {
    return context.recent_output_trace;
  }
  return {
    channel: context.last_output_channel,
    asset_id: context.last_output_asset_id,
    text_hash: context.last_output_text_hash,
    started_at_ms: context.last_output_started_at_ms,
    ended_at_ms: context.last_output_ended_at_ms,
    playback_gain: context.playback_gain,
    self_echo_risk: context.self_echo_risk,
    vad_risk: context.vad_risk,
    active: context.output_active,
  };
}

function inputSignalFromContext(context: NoSelfTriggerContext): InputSignalTrace {
  if (context.input_signal_trace) {
    return context.input_signal_trace;
  }
  return {
    event_time_ms: context.input_event_time_ms,
    signal_kind: context.input_signal_kind,
    candidate_transcript_hash: context.candidate_transcript_hash,
    candidate_transcript_length: context.candidate_transcript_length,
    user_speaking_confidence: context.user_speaking_confidence,
  };
}

function hasOutputTrace(output: RecentOutputTrace): boolean {
  return output.channel !== "none" && (output.active || output.started_at_ms !== null || output.ended_at_ms !== null);
}

function outputStartedAfterInput(inputTimeMs: number, output: RecentOutputTrace): boolean {
  return output.started_at_ms !== null && inputTimeMs < output.started_at_ms;
}

function elapsedSinceOutputEndMs(inputTimeMs: number, output: RecentOutputTrace): number | null {
  if (output.ended_at_ms !== null) {
    return inputTimeMs - output.ended_at_ms;
  }
  if (output.started_at_ms !== null) {
    return inputTimeMs - output.started_at_ms;
  }
  return null;
}

function isWithinRecentOutputWindow(inputTimeMs: number, output: RecentOutputTrace, config: NoSelfTriggerPolicyConfig): boolean {
  if (!hasOutputTrace(output) || outputStartedAfterInput(inputTimeMs, output)) {
    return false;
  }
  if (output.active) {
    return true;
  }
  const elapsed = elapsedSinceOutputEndMs(inputTimeMs, output);
  return elapsed !== null && elapsed >= 0 && elapsed <= config.recent_output_window_ms;
}

export function isWithinSelfEchoWindow(
  inputTimeMs: number,
  outputTrace: RecentOutputTrace,
  config: NoSelfTriggerPolicyConfig = createDefaultNoSelfTriggerPolicyConfig(),
): boolean {
  if (!hasOutputTrace(outputTrace) || outputStartedAfterInput(inputTimeMs, outputTrace)) {
    return false;
  }
  if (outputTrace.active) {
    return true;
  }
  const elapsed = elapsedSinceOutputEndMs(inputTimeMs, outputTrace);
  return elapsed !== null && elapsed >= 0 && elapsed <= config.self_echo_window_ms;
}

function transcriptLength(input: InputSignalTrace): number {
  const length = nonNegativeNumberOrNull(input.candidate_transcript_length);
  if (length !== null) {
    return length;
  }
  return input.signal_kind === "vad" ? 0 : Number.POSITIVE_INFINITY;
}

function isShortInput(input: InputSignalTrace, config: NoSelfTriggerPolicyConfig): boolean {
  return transcriptLength(input) <= config.short_input_max_transcript_length;
}

function isVeryShortInput(input: InputSignalTrace, config: NoSelfTriggerPolicyConfig): boolean {
  return transcriptLength(input) <= config.very_short_input_max_transcript_length;
}

function isLongInput(input: InputSignalTrace, config: NoSelfTriggerPolicyConfig): boolean {
  return transcriptLength(input) >= config.long_input_min_transcript_length;
}

function userSpeakingConfidence(input: InputSignalTrace): number | null {
  return nonNegativeNumberOrNull(input.user_speaking_confidence);
}

function highUserConfidence(input: InputSignalTrace, config: NoSelfTriggerPolicyConfig): boolean {
  const value = userSpeakingConfidence(input);
  return value !== null && value >= config.high_user_speaking_confidence;
}

function mediumUserConfidence(input: InputSignalTrace, config: NoSelfTriggerPolicyConfig): boolean {
  const value = userSpeakingConfidence(input);
  return value !== null && value >= config.medium_user_speaking_confidence;
}

function sameTranscriptHash(input: InputSignalTrace, output: RecentOutputTrace): boolean {
  return (
    typeof input.candidate_transcript_hash === "string" &&
    input.candidate_transcript_hash.length > 0 &&
    typeof output.text_hash === "string" &&
    output.text_hash.length > 0 &&
    input.candidate_transcript_hash === output.text_hash
  );
}

function mainVoiceActive(context: NoSelfTriggerContext, output: RecentOutputTrace): boolean {
  return context.output_active && output.channel === "main_voice";
}

function clientAecTrusted(context: NoSelfTriggerContext): boolean {
  return context.aec_available && context.client_aec_status === "active";
}

function makeDecision(
  action: NoSelfTriggerAction,
  reason: NoSelfTriggerReason,
  output: RecentOutputTrace,
  config: NoSelfTriggerPolicyConfig,
  confidenceValue: number,
  extraLabels: readonly string[] = [],
): NoSelfTriggerDecision {
  return {
    action,
    reason,
    confidence: confidence(confidenceValue),
    suppression_window_ms: config.self_echo_window_ms,
    matched_output_asset_id: output.asset_id,
    matched_output_channel: output.channel,
    telemetry_labels: [
      NO_SELF_TRIGGER_POLICY_VERSION,
      "internal_policy_only",
      "metadata_only",
      "no_audio_processing",
      "no_aec_dsp",
      "no_runtime_wiring",
      "should_drop_input_false",
      "runtime_enabled_remains_false",
      `action:${action}`,
      `reason:${reason}`,
      ...extraLabels,
    ],
    should_drop_input: false,
    runtime_enabled_remains_false: true,
  };
}

export function createDefaultNoSelfTriggerPolicyConfig(): NoSelfTriggerPolicyConfig {
  return {
    self_echo_window_ms: 1400,
    recent_output_window_ms: 3200,
    short_input_max_transcript_length: 4,
    very_short_input_max_transcript_length: 2,
    long_input_min_transcript_length: 12,
    high_user_speaking_confidence: 0.78,
    medium_user_speaking_confidence: 0.55,
    require_confirmation_for_medium_risk: true,
    allow_experimental_overlap: false,
  };
}

export function evaluateNoSelfTriggerPolicy(
  context: NoSelfTriggerContext,
  config: NoSelfTriggerPolicyConfig = createDefaultNoSelfTriggerPolicyConfig(),
): NoSelfTriggerDecision {
  const effectiveConfig = {
    ...config,
    allow_experimental_overlap: context.allow_experimental_overlap ?? config.allow_experimental_overlap,
  };
  const output = recentOutputFromContext(context);
  const input = inputSignalFromContext(context);
  const outputKnown = hasOutputTrace(output);
  const withinSelfEchoWindow = isWithinSelfEchoWindow(input.event_time_ms, output, effectiveConfig);
  const withinRecentOutputWindow =
    withinSelfEchoWindow || isWithinRecentOutputWindow(input.event_time_ms, output, effectiveConfig);
  const shortInput = isShortInput(input, effectiveConfig);
  const veryShortInput = isVeryShortInput(input, effectiveConfig);
  const longOrHighConfidence = isLongInput(input, effectiveConfig) || highUserConfidence(input, effectiveConfig);
  const mediumOrHighConfidence = mediumUserConfidence(input, effectiveConfig) || highUserConfidence(input, effectiveConfig);
  const combinedSelfEchoRisk = worseRisk(context.self_echo_risk, output.self_echo_risk);
  const combinedVadRisk = worseRisk(context.vad_risk, output.vad_risk);
  const trustedAec = clientAecTrusted(context);

  if (outputKnown && outputStartedAfterInput(input.event_time_ms, output)) {
    return makeDecision("allow_user_input", "input_time_before_output_trace", output, effectiveConfig, 0.82, [
      "trace_order_mismatch",
    ]);
  }

  if (sameTranscriptHash(input, output)) {
    return makeDecision("suppress_as_self_echo", "same_transcript_hash_as_last_output", output, effectiveConfig, 0.98, [
      "text_hash_match",
    ]);
  }

  if (!outputKnown && !context.micro_response_recently_played && !context.main_voice_recently_played) {
    if (combinedSelfEchoRisk === "high") {
      return makeDecision("require_confirmation", "self_echo_risk_high", output, effectiveConfig, 0.72, ["no_recent_output"]);
    }
    if (combinedVadRisk === "high") {
      return makeDecision("require_confirmation", "vad_risk_high", output, effectiveConfig, 0.7, ["no_recent_output"]);
    }
    return makeDecision("allow_user_input", "no_recent_output_low_risk", output, effectiveConfig, 0.9);
  }

  if (longOrHighConfidence && withinRecentOutputWindow) {
    return makeDecision(
      "require_confirmation",
      "long_input_or_high_user_confidence_requires_confirmation",
      output,
      effectiveConfig,
      0.76,
      ["preserve_possible_user_input"],
    );
  }

  if (combinedSelfEchoRisk === "high") {
    return makeDecision(
      shortInput && withinRecentOutputWindow ? "suppress_as_self_echo" : "require_confirmation",
      "self_echo_risk_high",
      output,
      effectiveConfig,
      shortInput ? 0.9 : 0.72,
      ["risk:self_echo_high"],
    );
  }

  if (combinedVadRisk === "high") {
    return makeDecision("require_confirmation", "vad_risk_high", output, effectiveConfig, 0.74, ["risk:vad_high"]);
  }

  if (context.output_active && input.signal_kind === "asr_partial" && !longOrHighConfidence) {
    return makeDecision("delay_decision", "asr_partial_output_active_delay", output, effectiveConfig, 0.66, [
      "wait_for_final_or_more_evidence",
    ]);
  }

  if (output.channel === "micro_response" && withinSelfEchoWindow && veryShortInput) {
    return makeDecision(
      "suppress_as_self_echo",
      "micro_response_short_input_self_echo_window",
      output,
      effectiveConfig,
      0.93,
      ["micro_response_recent_output"],
    );
  }

  if (context.micro_response_recently_played && veryShortInput && withinRecentOutputWindow) {
    return makeDecision(
      "suppress_as_self_echo",
      "micro_response_recently_played_short_input",
      output,
      effectiveConfig,
      0.9,
      ["block_recursive_micro_response"],
    );
  }

  if (context.output_active && !trustedAec && shortInput) {
    const reason =
      context.aec_available && context.client_aec_status !== "active"
        ? "client_aec_untrusted_output_active"
        : "output_active_aec_unavailable_short_input";
    return makeDecision("suppress_as_self_echo", reason, output, effectiveConfig, 0.84, [
      "aec_untrusted",
      `client_aec_status:${context.client_aec_status}`,
    ]);
  }

  if (mainVoiceActive(context, output) && shortInput) {
    return makeDecision("require_confirmation", "main_voice_active_short_input", output, effectiveConfig, 0.7, [
      "main_voice_active",
    ]);
  }

  if (withinSelfEchoWindow && shortInput) {
    return makeDecision("require_confirmation", "recent_output_high_risk", output, effectiveConfig, 0.68, [
      "within_self_echo_window",
    ]);
  }

  if (withinRecentOutputWindow && (combinedSelfEchoRisk === "medium" || combinedVadRisk === "medium" || mediumOrHighConfidence)) {
    return makeDecision(
      "require_confirmation",
      "recent_output_window_expired_requires_confirmation",
      output,
      effectiveConfig,
      0.64,
      ["recent_output_window"],
    );
  }

  if (withinRecentOutputWindow && !effectiveConfig.allow_experimental_overlap && context.output_active) {
    return makeDecision("require_confirmation", "recent_output_window_expired_requires_confirmation", output, effectiveConfig, 0.62, [
      "output_active_conservative",
    ]);
  }

  return makeDecision("allow_user_input", "self_echo_window_expired_low_risk", output, effectiveConfig, 0.86);
}

export function explainNoSelfTriggerDecision(
  context: NoSelfTriggerContext,
  config: NoSelfTriggerPolicyConfig = createDefaultNoSelfTriggerPolicyConfig(),
): readonly NoSelfTriggerReason[] {
  const decision = evaluateNoSelfTriggerPolicy(context, config);
  return decision.action === "allow_user_input" ? [] : [decision.reason];
}
