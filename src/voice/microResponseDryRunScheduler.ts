import {
  createDefaultMicroResponseMixPolicyConfig,
  evaluateMicroResponseMixPolicy,
} from "./microResponseMixerPolicy.js";
import type {
  MicroResponseMixContext,
  MicroResponseMixDecision,
  MicroResponseMixPolicyConfig,
  MicroResponsePlaybackLaneState,
  MicroResponseRiskLevel,
} from "./microResponseMixerPolicy.js";
import {
  createDefaultNoSelfTriggerPolicyConfig,
  evaluateNoSelfTriggerPolicy,
} from "./noSelfTriggerPolicy.js";
import type {
  InputSignalTrace,
  NoSelfTriggerClientAecStatus,
  NoSelfTriggerContext,
  NoSelfTriggerDecision,
  NoSelfTriggerPolicyConfig,
  RecentOutputTrace,
} from "./noSelfTriggerPolicy.js";
import type {
  MicroResponseDecision,
  MicroResponseProvider,
  MicroResponseRequest,
} from "./microResponseProvider.js";

export const MICRO_RESPONSE_DRY_RUN_SCHEDULER_VERSION =
  "micro-response-dry-run-scheduler-v1" as const;

export type MicroResponseDryRunFinalAction =
  | "would_allow"
  | "would_suppress"
  | "would_delay"
  | "blocked_by_gate"
  | "no_candidate";

export type MicroResponseDryRunReason =
  | "dry_run_disabled"
  | "no_opportunity"
  | "provider_no_candidate"
  | "provider_registry_invalid"
  | "provider_candidate_missing"
  | "user_speaking_suppressed"
  | "main_voice_active_delayed"
  | "playback_active_delayed"
  | "mixer_suppressed"
  | "mixer_delayed"
  | "mixer_cancelled"
  | "mixer_duck_main_blocked"
  | "no_self_trigger_suppressed"
  | "no_self_trigger_confirmation_required"
  | "no_self_trigger_delayed"
  | "high_self_echo_risk"
  | "high_vad_risk"
  | "caution_asset_blocked"
  | "dry_run_allowed";

export type MicroResponseDryRunSafetyMode = "normal" | "conservative" | "disabled";

export interface MicroResponseDryRunSchedulerConfig {
  readonly dry_run_enabled: boolean;
  readonly safety_mode: MicroResponseDryRunSafetyMode;
  readonly allow_caution_assets: boolean;
  readonly max_self_echo_risk: MicroResponseRiskLevel;
  readonly max_vad_risk: MicroResponseRiskLevel;
  readonly provider_request_id: string | null;
  readonly no_self_trigger_default_client_aec_status: NoSelfTriggerClientAecStatus;
  readonly mixer_policy_config: MicroResponseMixPolicyConfig;
  readonly no_self_trigger_policy_config: NoSelfTriggerPolicyConfig;
}

export interface MicroResponseDryRunScheduleContext {
  readonly opportunity_detected: boolean;
  readonly requested_category?: string;
  readonly duplex_state: string;
  readonly user_speaking: boolean;
  readonly main_voice_state: MicroResponsePlaybackLaneState;
  readonly playback_active: boolean;
  readonly interruption_candidate: boolean;
  readonly recent_micro_response_ids: readonly string[];
  readonly recent_output_trace: RecentOutputTrace | null;
  readonly candidate_input_event: InputSignalTrace | null;
  readonly registry?: unknown;
  readonly provider_decision?: MicroResponseDecision | null;
  readonly micro_response_provider?: MicroResponseProvider | null;
  readonly mixer_policy_context?: Partial<MicroResponseMixContext> | null;
  readonly no_self_trigger_context?: NoSelfTriggerContext | null;
  readonly safety_mode?: MicroResponseDryRunSafetyMode;
  readonly dry_run_enabled?: boolean;
  readonly max_self_echo_risk?: MicroResponseRiskLevel;
  readonly max_vad_risk?: MicroResponseRiskLevel;
  readonly allow_caution_assets?: boolean;
  readonly request_id?: string;
}

export interface MicroResponseDryRunTrace {
  readonly version: typeof MICRO_RESPONSE_DRY_RUN_SCHEDULER_VERSION;
  readonly opportunity_detected: boolean;
  readonly dry_run_enabled: boolean;
  readonly requested_category: string | null;
  readonly duplex_state: string;
  readonly provider_called: boolean;
  readonly mixer_called: boolean;
  readonly no_self_trigger_called: boolean;
  readonly provider_reason: string | null;
  readonly mixer_action: string | null;
  readonly mixer_reason: string | null;
  readonly no_self_trigger_action: string | null;
  readonly no_self_trigger_reason: string | null;
  readonly final_action: MicroResponseDryRunFinalAction;
  readonly reason: MicroResponseDryRunReason;
  readonly selected_asset_id: string | null;
  readonly selected_text_label: string | null;
  readonly runtime_effect: false;
  readonly playback_started: false;
  readonly client_event_emitted: false;
}

export interface MicroResponseDryRunTelemetry {
  readonly labels: readonly string[];
  readonly final_action: MicroResponseDryRunFinalAction;
  readonly reason: MicroResponseDryRunReason;
  readonly selected_asset_id: string | null;
  readonly provider_reason: string | null;
  readonly mixer_action: string | null;
  readonly no_self_trigger_action: string | null;
  readonly runtime_effect: false;
  readonly playback_started: false;
  readonly client_event_emitted: false;
}

export interface MicroResponseDryRunScheduleDecision {
  readonly would_request_micro_response: boolean;
  readonly selected_asset_id: string | null;
  readonly selected_text_label: string | null;
  readonly provider_decision: MicroResponseDecision | null;
  readonly mixer_decision: MicroResponseMixDecision | null;
  readonly no_self_trigger_decision: NoSelfTriggerDecision | null;
  readonly final_action: MicroResponseDryRunFinalAction;
  readonly reason: MicroResponseDryRunReason;
  readonly telemetry_labels: readonly string[];
  readonly telemetry: MicroResponseDryRunTelemetry;
  readonly trace: MicroResponseDryRunTrace;
  readonly runtime_effect: false;
  readonly playback_started: false;
  readonly client_event_emitted: false;
}

interface TraceParams {
  readonly context: MicroResponseDryRunScheduleContext;
  readonly dry_run_enabled: boolean;
  readonly provider_called: boolean;
  readonly mixer_called: boolean;
  readonly no_self_trigger_called: boolean;
  readonly provider_decision: MicroResponseDecision | null;
  readonly mixer_decision: MicroResponseMixDecision | null;
  readonly no_self_trigger_decision: NoSelfTriggerDecision | null;
  readonly final_action: MicroResponseDryRunFinalAction;
  readonly reason: MicroResponseDryRunReason;
}

function mergeConfig(
  override: Partial<MicroResponseDryRunSchedulerConfig> = {},
): MicroResponseDryRunSchedulerConfig {
  const defaults = createDefaultMicroResponseDryRunSchedulerConfig();
  return {
    ...defaults,
    ...override,
    mixer_policy_config: override.mixer_policy_config ?? defaults.mixer_policy_config,
    no_self_trigger_policy_config:
      override.no_self_trigger_policy_config ?? defaults.no_self_trigger_policy_config,
  };
}

function normalizeRisk(value: unknown): MicroResponseRiskLevel {
  if (value === "low" || value === "medium_low" || value === "medium" || value === "high" || value === "unknown") {
    return value;
  }
  return "unknown";
}

function selectedSelfEchoRisk(decision: MicroResponseDecision | null): MicroResponseRiskLevel {
  return normalizeRisk(decision?.self_echo_risk ?? decision?.candidate?.self_echo_risk);
}

function selectedVadRisk(decision: MicroResponseDecision | null): MicroResponseRiskLevel {
  return normalizeRisk(decision?.vad_risk ?? decision?.candidate?.vad_risk);
}

function requestFromContext(
  context: MicroResponseDryRunScheduleContext,
  config: MicroResponseDryRunSchedulerConfig,
): MicroResponseRequest {
  return {
    request_id: context.request_id ?? config.provider_request_id ?? undefined,
    requested_category: context.requested_category,
    recent_asset_ids: context.recent_micro_response_ids,
    safety_mode: context.safety_mode ?? config.safety_mode,
    max_self_echo_risk: context.max_self_echo_risk ?? config.max_self_echo_risk,
    max_vad_risk: context.max_vad_risk ?? config.max_vad_risk,
    allow_caution_assets: context.allow_caution_assets ?? config.allow_caution_assets,
  };
}

function providerDecisionFrom(
  context: MicroResponseDryRunScheduleContext,
  config: MicroResponseDryRunSchedulerConfig,
): { providerDecision: MicroResponseDecision | null; providerCalled: boolean } {
  if (context.provider_decision) {
    return { providerDecision: context.provider_decision, providerCalled: false };
  }
  if (context.micro_response_provider) {
    return {
      providerDecision: context.micro_response_provider.requestMicroResponse(requestFromContext(context, config)),
      providerCalled: true,
    };
  }
  return { providerDecision: null, providerCalled: false };
}

function noRecentOutputTrace(providerDecision: MicroResponseDecision | null): RecentOutputTrace {
  return {
    channel: "none",
    asset_id: null,
    text_hash: null,
    started_at_ms: null,
    ended_at_ms: null,
    playback_gain: null,
    self_echo_risk: selectedSelfEchoRisk(providerDecision),
    vad_risk: selectedVadRisk(providerDecision),
    active: false,
  };
}

function defaultInputSignal(context: MicroResponseDryRunScheduleContext): InputSignalTrace {
  return {
    event_time_ms: 0,
    signal_kind: context.interruption_candidate ? "interruption_candidate" : "vad",
    candidate_transcript_hash: null,
    candidate_transcript_length: 0,
    user_speaking_confidence: context.user_speaking ? 0.8 : 0,
  };
}

function noSelfTriggerContextFrom(
  context: MicroResponseDryRunScheduleContext,
  providerDecision: MicroResponseDecision | null,
  config: MicroResponseDryRunSchedulerConfig,
): NoSelfTriggerContext {
  if (context.no_self_trigger_context) {
    return context.no_self_trigger_context;
  }

  const output = context.recent_output_trace ?? noRecentOutputTrace(providerDecision);
  const input = context.candidate_input_event ?? defaultInputSignal(context);
  const aecAvailable =
    typeof context.mixer_policy_context?.aec_available === "boolean"
      ? context.mixer_policy_context.aec_available
      : false;

  return {
    input_event_time_ms: input.event_time_ms,
    input_signal_kind: input.signal_kind,
    output_active: output.active,
    last_output_channel: output.channel,
    last_output_asset_id: output.asset_id,
    last_output_text_hash: output.text_hash,
    last_output_started_at_ms: output.started_at_ms,
    last_output_ended_at_ms: output.ended_at_ms,
    playback_gain: output.playback_gain,
    self_echo_risk: output.self_echo_risk,
    vad_risk: output.vad_risk,
    aec_available: aecAvailable,
    client_aec_status: config.no_self_trigger_default_client_aec_status,
    candidate_transcript_hash: input.candidate_transcript_hash,
    candidate_transcript_length: input.candidate_transcript_length,
    micro_response_recently_played: output.channel === "micro_response",
    main_voice_recently_played: output.channel === "main_voice",
    user_speaking_confidence: input.user_speaking_confidence,
    recent_output_trace: output,
    input_signal_trace: input,
  };
}

function mixerContextFrom(
  context: MicroResponseDryRunScheduleContext,
  providerDecision: MicroResponseDecision,
  noSelfTriggerContext: NoSelfTriggerContext,
): MicroResponseMixContext {
  const noSelfTriggerReady = Boolean(
    context.no_self_trigger_context || context.candidate_input_event || context.recent_output_trace,
  );
  const base: MicroResponseMixContext = {
    main_voice_state: context.main_voice_state,
    micro_response_candidate: providerDecision,
    duplex_state: context.duplex_state,
    playback_active: context.playback_active,
    user_speaking: context.user_speaking,
    interruption_candidate: context.interruption_candidate,
    self_echo_risk: selectedSelfEchoRisk(providerDecision),
    vad_risk: selectedVadRisk(providerDecision),
    aec_available: noSelfTriggerContext.aec_available,
    no_self_trigger_ready: noSelfTriggerReady,
    recent_micro_response_ids: context.recent_micro_response_ids,
    allow_overlap_experiment: false,
    allow_caution_experiment: context.allow_caution_assets ?? false,
  };
  return {
    ...base,
    ...(context.mixer_policy_context ?? {}),
    micro_response_candidate: context.mixer_policy_context?.micro_response_candidate ?? providerDecision,
  };
}

function finalReasonFromMixer(decision: MicroResponseMixDecision): MicroResponseDryRunReason {
  if (decision.reason === "user_speaking") {
    return "user_speaking_suppressed";
  }
  if (decision.reason === "self_echo_risk_high" || decision.reason === "self_echo_risk_not_low_enough") {
    return "high_self_echo_risk";
  }
  if (decision.reason === "vad_risk_high" || decision.reason === "vad_risk_not_low_enough") {
    return "high_vad_risk";
  }
  if (decision.reason === "caution_asset_default_suppressed") {
    return "caution_asset_blocked";
  }
  if (decision.reason === "main_voice_active_overlap_disabled") {
    return "main_voice_active_delayed";
  }
  if (decision.reason === "playback_active_overlap_disabled") {
    return "playback_active_delayed";
  }
  if (decision.action === "delay") {
    return "mixer_delayed";
  }
  if (decision.action === "cancel_micro_response") {
    return "mixer_cancelled";
  }
  if (decision.action === "duck_main") {
    return "mixer_duck_main_blocked";
  }
  return "mixer_suppressed";
}

function finalFromDecisions(
  mixerDecision: MicroResponseMixDecision,
  noSelfTriggerDecision: NoSelfTriggerDecision,
): { finalAction: MicroResponseDryRunFinalAction; reason: MicroResponseDryRunReason } {
  if (mixerDecision.action === "suppress" || mixerDecision.action === "cancel_micro_response") {
    return { finalAction: "would_suppress", reason: finalReasonFromMixer(mixerDecision) };
  }
  if (mixerDecision.action === "delay") {
    return { finalAction: "would_delay", reason: finalReasonFromMixer(mixerDecision) };
  }
  if (mixerDecision.action === "duck_main") {
    return { finalAction: "blocked_by_gate", reason: "mixer_duck_main_blocked" };
  }

  if (noSelfTriggerDecision.action === "suppress_as_self_echo") {
    return { finalAction: "would_suppress", reason: "no_self_trigger_suppressed" };
  }
  if (noSelfTriggerDecision.action === "require_confirmation") {
    return { finalAction: "blocked_by_gate", reason: "no_self_trigger_confirmation_required" };
  }
  if (noSelfTriggerDecision.action === "delay_decision") {
    return { finalAction: "would_delay", reason: "no_self_trigger_delayed" };
  }

  return { finalAction: "would_allow", reason: "dry_run_allowed" };
}

function telemetryLabelsFrom(
  trace: MicroResponseDryRunTrace,
  providerDecision: MicroResponseDecision | null,
  mixerDecision: MicroResponseMixDecision | null,
  noSelfTriggerDecision: NoSelfTriggerDecision | null,
): readonly string[] {
  return [
    MICRO_RESPONSE_DRY_RUN_SCHEDULER_VERSION,
    "internal_dry_run_only",
    "runtime_effect:false",
    "playback_started:false",
    "client_event_emitted:false",
    `final_action:${trace.final_action}`,
    `reason:${trace.reason}`,
    providerDecision ? `provider_reason:${providerDecision.reason}` : "provider_reason:none",
    mixerDecision ? `mixer_action:${mixerDecision.action}` : "mixer_action:none",
    noSelfTriggerDecision ? `no_self_trigger_action:${noSelfTriggerDecision.action}` : "no_self_trigger_action:none",
    ...(mixerDecision?.telemetry_labels.map((label) => `mixer:${label}`) ?? []),
    ...(noSelfTriggerDecision?.telemetry_labels.map((label) => `no_self_trigger:${label}`) ?? []),
  ];
}

function makeScheduleDecision(params: TraceParams): MicroResponseDryRunScheduleDecision {
  const trace = buildMicroResponseDryRunTrace(params);
  const labels = telemetryLabelsFrom(
    trace,
    params.provider_decision,
    params.mixer_decision,
    params.no_self_trigger_decision,
  );
  return {
    would_request_micro_response: params.provider_decision?.selected === true,
    selected_asset_id: trace.selected_asset_id,
    selected_text_label: trace.selected_text_label,
    provider_decision: params.provider_decision,
    mixer_decision: params.mixer_decision,
    no_self_trigger_decision: params.no_self_trigger_decision,
    final_action: trace.final_action,
    reason: trace.reason,
    telemetry_labels: labels,
    telemetry: {
      labels,
      final_action: trace.final_action,
      reason: trace.reason,
      selected_asset_id: trace.selected_asset_id,
      provider_reason: trace.provider_reason,
      mixer_action: trace.mixer_action,
      no_self_trigger_action: trace.no_self_trigger_action,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
    },
    trace,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
  };
}

export function createDefaultMicroResponseDryRunSchedulerConfig(): MicroResponseDryRunSchedulerConfig {
  return {
    dry_run_enabled: true,
    safety_mode: "normal",
    allow_caution_assets: false,
    max_self_echo_risk: "medium_low",
    max_vad_risk: "medium_low",
    provider_request_id: null,
    no_self_trigger_default_client_aec_status: "unknown",
    mixer_policy_config: createDefaultMicroResponseMixPolicyConfig(),
    no_self_trigger_policy_config: createDefaultNoSelfTriggerPolicyConfig(),
  };
}

export function buildMicroResponseDryRunTrace(params: TraceParams): MicroResponseDryRunTrace {
  const selected = params.provider_decision?.candidate ?? null;
  return {
    version: MICRO_RESPONSE_DRY_RUN_SCHEDULER_VERSION,
    opportunity_detected: params.context.opportunity_detected,
    dry_run_enabled: params.dry_run_enabled,
    requested_category: params.context.requested_category ?? params.provider_decision?.category ?? null,
    duplex_state: params.context.duplex_state,
    provider_called: params.provider_called,
    mixer_called: params.mixer_called,
    no_self_trigger_called: params.no_self_trigger_called,
    provider_reason: params.provider_decision?.reason ?? null,
    mixer_action: params.mixer_decision?.action ?? null,
    mixer_reason: params.mixer_decision?.reason ?? null,
    no_self_trigger_action: params.no_self_trigger_decision?.action ?? null,
    no_self_trigger_reason: params.no_self_trigger_decision?.reason ?? null,
    final_action: params.final_action,
    reason: params.reason,
    selected_asset_id: selected?.asset_id ?? params.provider_decision?.asset_id ?? null,
    selected_text_label: selected?.text_label ?? params.provider_decision?.text_label ?? null,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
  };
}

export function evaluateMicroResponseDryRunSchedule(
  context: MicroResponseDryRunScheduleContext,
  configOverride: Partial<MicroResponseDryRunSchedulerConfig> = {},
): MicroResponseDryRunScheduleDecision {
  const config = mergeConfig(configOverride);
  const dryRunEnabled = context.dry_run_enabled ?? config.dry_run_enabled;
  const safetyMode = context.safety_mode ?? config.safety_mode;

  if (!dryRunEnabled || safetyMode === "disabled") {
    return makeScheduleDecision({
      context,
      dry_run_enabled: dryRunEnabled,
      provider_called: false,
      mixer_called: false,
      no_self_trigger_called: false,
      provider_decision: null,
      mixer_decision: null,
      no_self_trigger_decision: null,
      final_action: "blocked_by_gate",
      reason: "dry_run_disabled",
    });
  }

  if (!context.opportunity_detected) {
    return makeScheduleDecision({
      context,
      dry_run_enabled: dryRunEnabled,
      provider_called: false,
      mixer_called: false,
      no_self_trigger_called: false,
      provider_decision: null,
      mixer_decision: null,
      no_self_trigger_decision: null,
      final_action: "blocked_by_gate",
      reason: "no_opportunity",
    });
  }

  const { providerDecision, providerCalled } = providerDecisionFrom(context, config);
  if (!providerDecision) {
    return makeScheduleDecision({
      context,
      dry_run_enabled: dryRunEnabled,
      provider_called: providerCalled,
      mixer_called: false,
      no_self_trigger_called: false,
      provider_decision: null,
      mixer_decision: null,
      no_self_trigger_decision: null,
      final_action: "no_candidate",
      reason: "provider_candidate_missing",
    });
  }

  if (!providerDecision.selected) {
    return makeScheduleDecision({
      context,
      dry_run_enabled: dryRunEnabled,
      provider_called: providerCalled,
      mixer_called: false,
      no_self_trigger_called: false,
      provider_decision: providerDecision,
      mixer_decision: null,
      no_self_trigger_decision: null,
      final_action: "no_candidate",
      reason: providerDecision.reason === "registry_invalid" ? "provider_registry_invalid" : "provider_no_candidate",
    });
  }

  const noSelfContext = noSelfTriggerContextFrom(context, providerDecision, config);
  const mixerContext = mixerContextFrom(context, providerDecision, noSelfContext);
  const mixerDecision = evaluateMicroResponseMixPolicy(mixerContext, config.mixer_policy_config);
  const noSelfTriggerDecision = evaluateNoSelfTriggerPolicy(noSelfContext, config.no_self_trigger_policy_config);
  const { finalAction, reason } = finalFromDecisions(mixerDecision, noSelfTriggerDecision);

  return makeScheduleDecision({
    context,
    dry_run_enabled: dryRunEnabled,
    provider_called: providerCalled,
    mixer_called: true,
    no_self_trigger_called: true,
    provider_decision: providerDecision,
    mixer_decision: mixerDecision,
    no_self_trigger_decision: noSelfTriggerDecision,
    final_action: finalAction,
    reason,
  });
}

export function explainMicroResponseDryRunDecision(
  context: MicroResponseDryRunScheduleContext,
  configOverride: Partial<MicroResponseDryRunSchedulerConfig> = {},
): readonly MicroResponseDryRunReason[] {
  return [evaluateMicroResponseDryRunSchedule(context, configOverride).reason];
}

export function isMicroResponseDryRunBlockedByGate(
  input: MicroResponseDryRunScheduleDecision | MicroResponseDryRunFinalAction | MicroResponseDryRunReason,
): boolean {
  if (typeof input === "string") {
    return input === "blocked_by_gate" || input === "dry_run_disabled" || input === "no_opportunity";
  }
  return input.final_action === "blocked_by_gate";
}
