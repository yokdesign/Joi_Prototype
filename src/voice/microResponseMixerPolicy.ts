import type { MicroResponseRiskLevel as RegistryMicroResponseRiskLevel } from "./microResponseAssetRegistry.js";
import type { MicroResponseCandidate, MicroResponseDecision } from "./microResponseProvider.js";

export const MICRO_RESPONSE_MIXER_POLICY_VERSION = "micro-response-mixer-policy-v1" as const;

export type MicroResponseRiskLevel = RegistryMicroResponseRiskLevel;

export type MicroResponsePlaybackLaneState =
  | "idle"
  | "starting"
  | "playing"
  | "ending"
  | "ducking"
  | "stopping"
  | "ended"
  | "unknown";

export type MicroResponseMixAction = "allow" | "suppress" | "delay" | "duck_main" | "cancel_micro_response";

export type MicroResponseMixReason =
  | "candidate_missing"
  | "provider_no_candidate"
  | "registry_invalid"
  | "candidate_runtime_enabled_not_false"
  | "candidate_client_visible_not_false"
  | "asset_rejected_or_excluded"
  | "asset_deferred"
  | "recent_duplicate_asset"
  | "duplex_interrupted_cancel"
  | "user_speaking"
  | "interruption_candidate"
  | "self_echo_risk_high"
  | "vad_risk_high"
  | "self_echo_risk_not_low_enough"
  | "vad_risk_not_low_enough"
  | "caution_asset_default_suppressed"
  | "main_voice_active_overlap_disabled"
  | "playback_active_overlap_disabled"
  | "aec_unavailable_overlap_blocked"
  | "no_self_trigger_unready_overlap_blocked"
  | "overlap_allowed_requires_duck_main"
  | "idle_low_risk_allowed";

export type MicroResponseRequiredAecState = "not_required" | "aec_available" | "no_self_trigger_ready";

export interface MicroResponseDuckingPlan {
  readonly target_gain: number;
  readonly fade_ms: number;
  readonly max_overlap_ms: number;
  readonly required_aec_state: MicroResponseRequiredAecState;
}

export interface MicroResponseMixCandidateMetadata
  extends Pick<
    MicroResponseCandidate,
    | "asset_id"
    | "registry_id"
    | "category"
    | "text_label"
    | "duration_ms"
    | "self_echo_risk"
    | "vad_risk"
    | "runtime_enabled"
    | "client_visible"
    | "caution"
    | "deferred"
    | "selection_reason"
  > {
  readonly registry_status?: string;
  readonly registry_tier?: string;
  readonly owner_listening_status?: string;
  readonly exclusion_status?: string;
}

export type MicroResponseMixCandidateInput =
  | MicroResponseMixCandidateMetadata
  | MicroResponseCandidate
  | MicroResponseDecision
  | null
  | undefined;

export interface MicroResponseMixContext {
  readonly main_voice_state: MicroResponsePlaybackLaneState;
  readonly micro_response_candidate: MicroResponseMixCandidateInput;
  readonly duplex_state: string;
  readonly playback_active: boolean;
  readonly user_speaking: boolean;
  readonly interruption_candidate: boolean;
  readonly self_echo_risk: MicroResponseRiskLevel | string;
  readonly vad_risk: MicroResponseRiskLevel | string;
  readonly aec_available: boolean;
  readonly no_self_trigger_ready: boolean;
  readonly recent_micro_response_ids: readonly string[];
  readonly allow_overlap_experiment?: boolean;
  readonly allow_caution_experiment?: boolean;
}

export interface MicroResponseMixPolicyConfig {
  readonly allow_overlap_experiment: boolean;
  readonly allow_caution_experiment: boolean;
  readonly duplicate_suppression_enabled: boolean;
  readonly max_immediate_self_echo_risk: MicroResponseRiskLevel;
  readonly max_immediate_vad_risk: MicroResponseRiskLevel;
  readonly main_voice_active_action: "suppress" | "delay";
  readonly ducking_plan: MicroResponseDuckingPlan;
}

export interface MicroResponseMixDecision {
  readonly action: MicroResponseMixAction;
  readonly reason: MicroResponseMixReason;
  readonly selected_asset_id: string | null;
  readonly target_gain: number | null;
  readonly fade_ms: number | null;
  readonly max_overlap_ms: number;
  readonly required_aec_state: MicroResponseRequiredAecState;
  readonly telemetry_labels: readonly string[];
  readonly safe_to_play_now: boolean;
  readonly runtime_enabled_remains_false: true;
  readonly ducking_plan: MicroResponseDuckingPlan | null;
}

const RISK_RANK: Record<MicroResponseRiskLevel, number> = {
  low: 0,
  medium_low: 1,
  medium: 2,
  high: 3,
  unknown: 4,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMicroResponseDecision(value: MicroResponseMixCandidateInput): value is MicroResponseDecision {
  return isRecord(value) && typeof value.selected === "boolean" && typeof value.reason === "string";
}

function normalizeRisk(value: unknown): MicroResponseRiskLevel {
  if (value === "low" || value === "medium_low" || value === "medium" || value === "high" || value === "unknown") {
    return value;
  }
  return "unknown";
}

function worseRisk(a: unknown, b: unknown): MicroResponseRiskLevel {
  const normalizedA = normalizeRisk(a);
  const normalizedB = normalizeRisk(b);
  return RISK_RANK[normalizedA] >= RISK_RANK[normalizedB] ? normalizedA : normalizedB;
}

function riskAbove(value: MicroResponseRiskLevel, maxRisk: MicroResponseRiskLevel): boolean {
  return RISK_RANK[value] > RISK_RANK[maxRisk];
}

function normalizeCandidate(
  input: MicroResponseMixCandidateInput,
): { candidate: MicroResponseMixCandidateMetadata | null; providerReason: "selected" | "no_candidate" | "registry_invalid" | null } {
  if (!input) {
    return { candidate: null, providerReason: null };
  }
  if (isMicroResponseDecision(input)) {
    if (!input.selected) {
      return { candidate: null, providerReason: input.reason };
    }
    return {
      candidate: input.candidate as MicroResponseMixCandidateMetadata | null,
      providerReason: input.reason,
    };
  }
  return { candidate: input as MicroResponseMixCandidateMetadata, providerReason: null };
}

function statusTextFor(candidate: MicroResponseMixCandidateMetadata): string {
  return [
    candidate.selection_reason,
    candidate.registry_status,
    candidate.registry_tier,
    candidate.owner_listening_status,
    candidate.exclusion_status,
  ]
    .filter((part): part is string => typeof part === "string")
    .join(" ")
    .toLowerCase();
}

function candidateIsRejected(candidate: MicroResponseMixCandidateMetadata): boolean {
  const status = statusTextFor(candidate);
  return (
    status.includes("rejected") ||
    status.includes("excluded") ||
    status.includes("problematic") ||
    status.includes("generation_failed") ||
    status.includes("tone_mismatch")
  );
}

function candidateIsDeferred(candidate: MicroResponseMixCandidateMetadata): boolean {
  return candidate.deferred || statusTextFor(candidate).includes("deferred");
}

function candidateIsCaution(candidate: MicroResponseMixCandidateMetadata): boolean {
  const status = statusTextFor(candidate);
  return (
    candidate.caution ||
    status.includes("caution") ||
    status.includes("reroll_required") ||
    status.includes("not_default_selectable")
  );
}

function candidateIdMatches(candidate: MicroResponseMixCandidateMetadata, ids: readonly string[]): boolean {
  return ids.includes(candidate.asset_id) || ids.includes(candidate.registry_id);
}

function mainVoiceNeedsOverlap(state: MicroResponsePlaybackLaneState): boolean {
  return state === "starting" || state === "playing" || state === "ending" || state === "ducking" || state === "stopping";
}

function makeDecision(
  action: MicroResponseMixAction,
  reason: MicroResponseMixReason,
  candidate: MicroResponseMixCandidateMetadata | null,
  requiredAecState: MicroResponseRequiredAecState,
  plan: MicroResponseDuckingPlan | null,
  extraLabels: readonly string[] = [],
): MicroResponseMixDecision {
  const safeToPlayNow = action === "allow" || action === "duck_main";
  return {
    action,
    reason,
    selected_asset_id: candidate?.asset_id ?? null,
    target_gain: plan?.target_gain ?? null,
    fade_ms: plan?.fade_ms ?? null,
    max_overlap_ms: plan?.max_overlap_ms ?? 0,
    required_aec_state: requiredAecState,
    telemetry_labels: [
      MICRO_RESPONSE_MIXER_POLICY_VERSION,
      "internal_policy_only",
      "runtime_enabled_remains_false",
      `action:${action}`,
      `reason:${reason}`,
      ...extraLabels,
    ],
    safe_to_play_now: safeToPlayNow,
    runtime_enabled_remains_false: true,
    ducking_plan: plan,
  };
}

export function createDefaultMicroResponseMixPolicyConfig(): MicroResponseMixPolicyConfig {
  return {
    allow_overlap_experiment: false,
    allow_caution_experiment: false,
    duplicate_suppression_enabled: true,
    max_immediate_self_echo_risk: "medium_low",
    max_immediate_vad_risk: "medium_low",
    main_voice_active_action: "delay",
    ducking_plan: {
      target_gain: 0.35,
      fade_ms: 120,
      max_overlap_ms: 450,
      required_aec_state: "no_self_trigger_ready",
    },
  };
}

export function evaluateMicroResponseMixPolicy(
  context: MicroResponseMixContext,
  config: MicroResponseMixPolicyConfig = createDefaultMicroResponseMixPolicyConfig(),
): MicroResponseMixDecision {
  const { candidate, providerReason } = normalizeCandidate(context.micro_response_candidate);
  const overlapExperiment = context.allow_overlap_experiment ?? config.allow_overlap_experiment;
  const cautionExperiment = context.allow_caution_experiment ?? config.allow_caution_experiment;

  if (!candidate) {
    const reason =
      providerReason === "registry_invalid" ? "registry_invalid" : providerReason === "no_candidate" ? "provider_no_candidate" : "candidate_missing";
    return makeDecision("suppress", reason, null, "not_required", null);
  }

  if (candidate.runtime_enabled !== false) {
    return makeDecision("suppress", "candidate_runtime_enabled_not_false", candidate, "not_required", null);
  }
  if (candidate.client_visible !== false) {
    return makeDecision("suppress", "candidate_client_visible_not_false", candidate, "not_required", null);
  }
  if (candidateIsRejected(candidate)) {
    return makeDecision("suppress", "asset_rejected_or_excluded", candidate, "not_required", null);
  }
  if (candidateIsDeferred(candidate)) {
    return makeDecision("suppress", "asset_deferred", candidate, "not_required", null);
  }
  if (config.duplicate_suppression_enabled && candidateIdMatches(candidate, context.recent_micro_response_ids)) {
    return makeDecision("suppress", "recent_duplicate_asset", candidate, "not_required", null);
  }
  if (context.duplex_state.includes("interrupted")) {
    return makeDecision("cancel_micro_response", "duplex_interrupted_cancel", candidate, "not_required", null);
  }
  if (context.user_speaking) {
    return makeDecision("suppress", "user_speaking", candidate, "not_required", null);
  }
  if (context.interruption_candidate) {
    return makeDecision("suppress", "interruption_candidate", candidate, "not_required", null);
  }

  const combinedSelfEchoRisk = worseRisk(context.self_echo_risk, candidate.self_echo_risk);
  const combinedVadRisk = worseRisk(context.vad_risk, candidate.vad_risk);

  if (combinedSelfEchoRisk === "high") {
    return makeDecision("suppress", "self_echo_risk_high", candidate, "not_required", null);
  }
  if (combinedVadRisk === "high") {
    return makeDecision("suppress", "vad_risk_high", candidate, "not_required", null);
  }
  if (riskAbove(combinedSelfEchoRisk, config.max_immediate_self_echo_risk)) {
    return makeDecision("suppress", "self_echo_risk_not_low_enough", candidate, "not_required", null);
  }
  if (riskAbove(combinedVadRisk, config.max_immediate_vad_risk)) {
    return makeDecision("suppress", "vad_risk_not_low_enough", candidate, "not_required", null);
  }

  const cautionLabels = candidateIsCaution(candidate) ? ["caution_asset"] : [];
  if (candidateIsCaution(candidate) && !cautionExperiment) {
    return makeDecision("suppress", "caution_asset_default_suppressed", candidate, "not_required", null, [
      ...cautionLabels,
      "caution_default_suppressed",
    ]);
  }

  const overlapNeeded = context.playback_active || mainVoiceNeedsOverlap(context.main_voice_state);
  if (overlapNeeded && !overlapExperiment) {
    return makeDecision(
      config.main_voice_active_action,
      mainVoiceNeedsOverlap(context.main_voice_state) ? "main_voice_active_overlap_disabled" : "playback_active_overlap_disabled",
      candidate,
      "not_required",
      null,
      cautionLabels,
    );
  }
  if (overlapNeeded && !context.aec_available) {
    return makeDecision("suppress", "aec_unavailable_overlap_blocked", candidate, "aec_available", null, cautionLabels);
  }
  if (overlapNeeded && !context.no_self_trigger_ready) {
    return makeDecision("suppress", "no_self_trigger_unready_overlap_blocked", candidate, "no_self_trigger_ready", null, cautionLabels);
  }
  if (overlapNeeded) {
    return makeDecision("duck_main", "overlap_allowed_requires_duck_main", candidate, "no_self_trigger_ready", config.ducking_plan, [
      ...cautionLabels,
      ...(cautionExperiment && candidateIsCaution(candidate) ? ["caution_experiment"] : []),
    ]);
  }

  return makeDecision("allow", "idle_low_risk_allowed", candidate, "not_required", null, [
    ...cautionLabels,
    ...(cautionExperiment && candidateIsCaution(candidate) ? ["caution_experiment"] : []),
  ]);
}

export function explainMicroResponseMixSuppression(
  context: MicroResponseMixContext,
  config: MicroResponseMixPolicyConfig = createDefaultMicroResponseMixPolicyConfig(),
): readonly MicroResponseMixReason[] {
  const decision = evaluateMicroResponseMixPolicy(context, config);
  return decision.safe_to_play_now ? [] : [decision.reason];
}

export function isMicroResponseOverlapAllowed(
  context: MicroResponseMixContext,
  config: MicroResponseMixPolicyConfig = createDefaultMicroResponseMixPolicyConfig(),
): boolean {
  return evaluateMicroResponseMixPolicy(context, config).action === "duck_main";
}
