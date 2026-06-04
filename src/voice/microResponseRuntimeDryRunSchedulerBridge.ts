import {
  evaluateMicroResponseDryRunSchedule,
} from "./microResponseDryRunScheduler.js";
import type {
  MicroResponseDryRunScheduleContext,
  MicroResponseDryRunScheduleDecision,
  MicroResponseDryRunSchedulerConfig,
} from "./microResponseDryRunScheduler.js";
import {
  buildMicroResponseDryRunEvidenceTrace,
  summarizeMicroResponseDryRunTrace,
  validateMicroResponseDryRunEvidenceTrace,
} from "./microResponseDryRunEvidenceTrace.js";
import type {
  MicroResponseDryRunEvidenceTrace,
  MicroResponseDryRunTraceSummary,
  MicroResponseDryRunTraceValidationResult,
} from "./microResponseDryRunEvidenceTrace.js";
import {
  recordExistingMicroResponseDryRunTraceForSession,
  resolveMicroResponseRuntimeMetricsInstrumentationGate,
} from "./microResponseRuntimeMetricsInstrumentation.js";
import type {
  MicroResponseRuntimeMetricsInstrumentationOptions,
  MicroResponseRuntimeMetricsInstrumentationResult,
} from "./microResponseRuntimeMetricsInstrumentation.js";
import type {
  MicroResponseRuntimeMetricsLifecycle,
} from "./microResponseRuntimeMetricsLifecycle.js";
import {
  validateMicroResponseRuntimeDryRunOpportunityContext,
} from "./microResponseRuntimeDryRunOpportunity.js";
import type {
  MicroResponseRuntimeDryRunOpportunityContext,
  MicroResponseRuntimeDryRunOpportunityValidationResult,
} from "./microResponseRuntimeDryRunOpportunity.js";

export const MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_VERSION =
  "micro-response-runtime-dry-run-scheduler-bridge-v1" as const;

export const MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE =
  "JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED" as const;

export type MicroResponseRuntimeDryRunSchedulerBridgeReason =
  | "blocked_by_gate"
  | "blocked_invalid_input"
  | "blocked_scheduler_disabled"
  | "executed"
  | "executed_metrics_recorded"
  | "executed_metrics_skipped"
  | "executed_metrics_rejected";

export type MicroResponseRuntimeDryRunSchedulerBridgeMetricsStatus =
  | "not_requested"
  | "gate_disabled"
  | "missing_lifecycle"
  | "missing_evidence_trace"
  | "trace_invalid"
  | "recorded"
  | "rejected";

export interface MicroResponseRuntimeDryRunSchedulerBridgeGate {
  readonly env_var: typeof MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE;
  readonly enabled: boolean;
}

export interface MicroResponseRuntimeDryRunSchedulerBridgeIssue {
  readonly code: string;
  readonly path: string;
  readonly message: string;
}

export interface MicroResponseRuntimeDryRunSchedulerBridgeValidationResult {
  readonly ok: boolean;
  readonly errors: readonly MicroResponseRuntimeDryRunSchedulerBridgeIssue[];
  readonly warnings: readonly MicroResponseRuntimeDryRunSchedulerBridgeIssue[];
  readonly opportunity_validation: MicroResponseRuntimeDryRunOpportunityValidationResult | null;
}

export interface MicroResponseRuntimeDryRunSchedulerBridgeInput {
  readonly opportunity_context: MicroResponseRuntimeDryRunOpportunityContext;
  readonly schedule_context?: Partial<MicroResponseDryRunScheduleContext> | null;
  readonly request_id?: string | null;
}

export interface MicroResponseRuntimeDryRunSchedulerBridgeOptions {
  readonly envLike?: Readonly<Record<string, string | undefined | null>>;
  readonly scheduler_enabled?: boolean;
  readonly scheduler_config?: Partial<MicroResponseDryRunSchedulerConfig>;
  readonly recordMetrics?: boolean;
  readonly metricsLifecycle?: MicroResponseRuntimeMetricsLifecycle | null;
  readonly metricsSessionId?: string | null;
  readonly metricsEnvLike?: Readonly<Record<string, string | undefined | null>>;
  readonly metricsOptions?: MicroResponseRuntimeMetricsInstrumentationOptions;
}

export interface MicroResponseRuntimeDryRunSchedulerBridgeResult {
  readonly version: typeof MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_VERSION;
  readonly bridge_type: "micro_response_runtime_dry_run_scheduler_bridge";
  readonly dry_run_only: true;
  readonly explicit_bridge_call: true;
  readonly executed: boolean;
  readonly reason: MicroResponseRuntimeDryRunSchedulerBridgeReason;
  readonly gate: MicroResponseRuntimeDryRunSchedulerBridgeGate;
  readonly validation: MicroResponseRuntimeDryRunSchedulerBridgeValidationResult;
  readonly opportunity_context: MicroResponseRuntimeDryRunOpportunityContext | null;
  readonly scheduler_called: boolean;
  readonly scheduler_call_authorized: boolean;
  readonly opportunity_no_scheduler_call_acknowledged: boolean;
  readonly dry_run_decision: MicroResponseDryRunScheduleDecision | null;
  readonly evidence_trace: MicroResponseDryRunEvidenceTrace | null;
  readonly evidence_trace_validation: MicroResponseDryRunTraceValidationResult | null;
  readonly trace_summary: MicroResponseDryRunTraceSummary | null;
  readonly metrics_requested: boolean;
  readonly metrics_recording_status: MicroResponseRuntimeDryRunSchedulerBridgeMetricsStatus;
  readonly metrics_recorded: boolean;
  readonly metrics_record_result: MicroResponseRuntimeMetricsInstrumentationResult | null;
  readonly runtime_effect: false;
  readonly playback_started: false;
  readonly client_event_emitted: false;
  readonly debug_snapshot_attached: false;
}

type BridgeInputLike =
  | MicroResponseRuntimeDryRunOpportunityContext
  | MicroResponseRuntimeDryRunSchedulerBridgeInput;

const OPC_LOCAL_PATH_MARKER = ["/data", "joi-voice-lab"].join("/");

const FORBIDDEN_EXACT_KEYS = new Set([
  "raw_transcript",
  "transcript",
  "raw_user_transcript",
  "raw_user_text",
  "user_text",
  "raw_assistant_text",
  "assistant_text",
  "assistant_raw_response",
  "long_text",
  "raw_text",
  "text",
  "message",
  "utterance",
  "prompt",
  "prompt_text",
  "prompt_wav",
  "reference_audio",
  "reference_wav",
  "source_wav",
  "real_speech",
  "voice_clone",
  "raw_trace",
  "raw_trace_dump",
  "raw_audio",
  "audio_bytes",
  "audio_base64",
  "base64_audio",
  "local_audio_path",
  "audio_path",
  "audio_file",
  "audio_url",
  "playback_url",
  "opc_path",
  "opc_log",
  "opc_logs",
  "provider_raw_request",
  "provider_raw_response",
  "raw_provider_request",
  "raw_provider_response",
  "private_user_content",
  "credential",
  "credentials",
]);

const TRUE_SIDE_EFFECT_KEYS = new Set([
  "runtime_effect",
  "playback_started",
  "client_event_emitted",
  "provider_called",
  "mixer_called",
  "no_self_trigger_called",
  "metrics_written",
  "endpoint_called",
  "websocket_emitted",
  "client_event_sent",
  "debug_snapshot_attached",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function issue(
  code: string,
  path: string,
  message: string,
): MicroResponseRuntimeDryRunSchedulerBridgeIssue {
  return { code, path, message };
}

function validation(
  errors: readonly MicroResponseRuntimeDryRunSchedulerBridgeIssue[] = [],
  warnings: readonly MicroResponseRuntimeDryRunSchedulerBridgeIssue[] = [],
  opportunityValidation: MicroResponseRuntimeDryRunOpportunityValidationResult | null = null,
): MicroResponseRuntimeDryRunSchedulerBridgeValidationResult {
  return {
    ok: errors.length === 0 && (opportunityValidation?.ok ?? true),
    errors,
    warnings,
    opportunity_validation: opportunityValidation,
  };
}

function collectForbiddenFields(
  value: unknown,
  path = "$",
  seen = new WeakSet<object>(),
): MicroResponseRuntimeDryRunSchedulerBridgeIssue[] {
  if (typeof value === "string") {
    return value.includes(OPC_LOCAL_PATH_MARKER)
      ? [
          issue(
            "E_OPC_LOCAL_PATH_PRESENT",
            path,
            "Bridge input must not contain OPC-local paths.",
          ),
        ]
      : [];
  }
  if (!isRecord(value)) {
    return [];
  }
  if (seen.has(value)) {
    return [];
  }
  seen.add(value);

  const errors: MicroResponseRuntimeDryRunSchedulerBridgeIssue[] = [];
  for (const [key, nested] of Object.entries(value)) {
    const nestedPath = `${path}.${key}`;
    if (FORBIDDEN_EXACT_KEYS.has(key)) {
      errors.push(issue("E_FORBIDDEN_FIELD_PRESENT", nestedPath, "Bridge input contains a forbidden raw field."));
    }
    if (TRUE_SIDE_EFFECT_KEYS.has(key) && nested === true) {
      errors.push(issue("E_SIDE_EFFECT_FIELD_TRUE", nestedPath, "Bridge input must not claim runtime, playback, client, or diagnostics side effects."));
    }
    errors.push(...collectForbiddenFields(nested, nestedPath, seen));
  }
  return errors;
}

function normalizeInput(input: BridgeInputLike): MicroResponseRuntimeDryRunSchedulerBridgeInput | null {
  if (!isRecord(input)) {
    return null;
  }
  if (input.context_type === "micro_response_runtime_dry_run_opportunity_context") {
    return {
      opportunity_context: input as unknown as MicroResponseRuntimeDryRunOpportunityContext,
    };
  }
  if (isRecord(input.opportunity_context)) {
    return input as unknown as MicroResponseRuntimeDryRunSchedulerBridgeInput;
  }
  return null;
}

function safeRequestId(input: MicroResponseRuntimeDryRunSchedulerBridgeInput): string {
  return input.request_id?.trim() || input.opportunity_context.opportunity_id;
}

function scheduleContextFromOpportunity(
  input: MicroResponseRuntimeDryRunSchedulerBridgeInput,
): MicroResponseDryRunScheduleContext {
  const opportunity = input.opportunity_context;
  const state = opportunity.state;
  const signalKind = opportunity.source_event === "interrupt_candidate_received"
    ? "interruption_candidate"
    : "vad";
  const base: MicroResponseDryRunScheduleContext = {
    opportunity_detected: true,
    requested_category: opportunity.requested_category ?? undefined,
    duplex_state: opportunity.source_event,
    user_speaking: state.user_speaking,
    main_voice_state: state.main_voice_state,
    playback_active: state.playback_active,
    interruption_candidate: state.interruption_candidate,
    recent_micro_response_ids: state.recent_micro_response_ids,
    recent_output_trace: null,
    candidate_input_event: {
      event_time_ms: opportunity.created_at_ms,
      signal_kind: signalKind,
      candidate_transcript_hash: null,
      candidate_transcript_length: 0,
      user_speaking_confidence: state.user_speaking_confidence,
    },
    safety_mode: state.safety_mode === "disabled"
      ? "disabled"
      : state.safety_mode === "normal"
        ? "normal"
        : "conservative",
    dry_run_enabled: true,
    request_id: safeRequestId(input),
  };

  return {
    ...base,
    ...(input.schedule_context ?? {}),
    request_id: input.schedule_context?.request_id ?? base.request_id,
  };
}

function result(
  reason: MicroResponseRuntimeDryRunSchedulerBridgeReason,
  gate: MicroResponseRuntimeDryRunSchedulerBridgeGate,
  validationResult: MicroResponseRuntimeDryRunSchedulerBridgeValidationResult,
  values: Partial<Omit<MicroResponseRuntimeDryRunSchedulerBridgeResult, "version" | "bridge_type" | "dry_run_only" | "explicit_bridge_call" | "reason" | "gate" | "validation" | "runtime_effect" | "playback_started" | "client_event_emitted" | "debug_snapshot_attached">> = {},
): MicroResponseRuntimeDryRunSchedulerBridgeResult {
  return {
    version: MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_VERSION,
    bridge_type: "micro_response_runtime_dry_run_scheduler_bridge",
    dry_run_only: true,
    explicit_bridge_call: true,
    executed: values.executed ?? false,
    reason,
    gate,
    validation: validationResult,
    opportunity_context: values.opportunity_context ?? null,
    scheduler_called: values.scheduler_called ?? false,
    scheduler_call_authorized: values.scheduler_call_authorized ?? false,
    opportunity_no_scheduler_call_acknowledged:
      values.opportunity_no_scheduler_call_acknowledged ?? false,
    dry_run_decision: values.dry_run_decision ?? null,
    evidence_trace: values.evidence_trace ?? null,
    evidence_trace_validation: values.evidence_trace_validation ?? null,
    trace_summary: values.trace_summary ?? null,
    metrics_requested: values.metrics_requested ?? false,
    metrics_recording_status: values.metrics_recording_status ?? "not_requested",
    metrics_recorded: values.metrics_recorded ?? false,
    metrics_record_result: values.metrics_record_result ?? null,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    debug_snapshot_attached: false,
  };
}

function metricStatusFor(
  bridgeInput: MicroResponseRuntimeDryRunSchedulerBridgeInput,
  trace: MicroResponseDryRunEvidenceTrace | null,
  traceValidation: MicroResponseDryRunTraceValidationResult | null,
  options: MicroResponseRuntimeDryRunSchedulerBridgeOptions,
): {
  readonly status: MicroResponseRuntimeDryRunSchedulerBridgeMetricsStatus;
  readonly record: MicroResponseRuntimeMetricsInstrumentationResult | null;
} {
  if (options.recordMetrics !== true) {
    return { status: "not_requested", record: null };
  }

  const metricsGate = resolveMicroResponseRuntimeMetricsInstrumentationGate(
    options.metricsEnvLike ?? options.envLike ?? {},
  );
  if (!metricsGate.enabled) {
    return { status: "gate_disabled", record: null };
  }
  if (!options.metricsLifecycle) {
    return { status: "missing_lifecycle", record: null };
  }
  if (!trace) {
    return { status: "missing_evidence_trace", record: null };
  }
  if (!traceValidation?.ok) {
    return { status: "trace_invalid", record: null };
  }

  const record = recordExistingMicroResponseDryRunTraceForSession(
    options.metricsLifecycle,
    options.metricsSessionId ?? bridgeInput.opportunity_context.sessionId,
    trace,
    {
      ...options.metricsOptions,
      envLike: options.metricsEnvLike ?? options.envLike,
    },
  );
  return {
    status: record.recorded ? "recorded" : "rejected",
    record,
  };
}

export function isMicroResponseRuntimeDryRunSchedulerBridgeEnabled(
  envLike: Readonly<Record<string, string | undefined | null>> = {},
): boolean {
  return envLike[MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE] === "true";
}

export function resolveMicroResponseRuntimeDryRunSchedulerBridgeGate(
  envLike: Readonly<Record<string, string | undefined | null>> = {},
): MicroResponseRuntimeDryRunSchedulerBridgeGate {
  return {
    env_var: MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE,
    enabled: isMicroResponseRuntimeDryRunSchedulerBridgeEnabled(envLike),
  };
}

export function validateMicroResponseRuntimeDryRunSchedulerBridgeInput(
  input: unknown,
): MicroResponseRuntimeDryRunSchedulerBridgeValidationResult {
  const bridgeInput = normalizeInput(input as BridgeInputLike);
  if (!bridgeInput) {
    return validation([
      issue("E_BRIDGE_INPUT_INVALID", "$", "Bridge input must be an opportunity context or an object with opportunity_context."),
    ]);
  }

  const errors: MicroResponseRuntimeDryRunSchedulerBridgeIssue[] = collectForbiddenFields(bridgeInput);
  const opportunityValidation = validateMicroResponseRuntimeDryRunOpportunityContext(
    bridgeInput.opportunity_context,
  );
  if (!opportunityValidation.ok) {
    errors.push(
      ...opportunityValidation.errors.map((item) =>
        issue(item.code, `$.opportunity_context${item.path.slice(1)}`, item.message)
      ),
    );
  }

  const opportunity = bridgeInput.opportunity_context;
  if (opportunity.no_scheduler_call !== true) {
    errors.push(issue("E_OPPORTUNITY_NO_SCHEDULER_FLAG_INVALID", "$.opportunity_context.no_scheduler_call", "09I opportunity context must still mark no_scheduler_call=true before the explicit bridge owns the scheduler call."));
  }
  if (opportunity.no_playback !== true || opportunity.no_client_event !== true) {
    errors.push(issue("E_OPPORTUNITY_TRANSPORT_FLAG_INVALID", "$.opportunity_context", "Bridge input must preserve no_playback and no_client_event flags."));
  }
  if (opportunity.dry_run_only !== true || opportunity.metadata_only !== true) {
    errors.push(issue("E_OPPORTUNITY_DRY_RUN_FLAGS_INVALID", "$.opportunity_context", "Bridge input must remain dry-run-only and metadata-only."));
  }
  if (bridgeInput.schedule_context !== undefined && bridgeInput.schedule_context !== null && !isRecord(bridgeInput.schedule_context)) {
    errors.push(issue("E_SCHEDULE_CONTEXT_INVALID", "$.schedule_context", "schedule_context must be an object when supplied."));
  }

  return validation(errors, [], opportunityValidation);
}

export function createMicroResponseRuntimeDryRunSchedulerBridgeNoop(
  reason: Exclude<MicroResponseRuntimeDryRunSchedulerBridgeReason, "executed" | "executed_metrics_recorded" | "executed_metrics_skipped" | "executed_metrics_rejected">,
  details?: MicroResponseRuntimeDryRunSchedulerBridgeValidationResult,
): MicroResponseRuntimeDryRunSchedulerBridgeResult {
  return result(
    reason,
    resolveMicroResponseRuntimeDryRunSchedulerBridgeGate({}),
    details ?? validation(),
  );
}

export function runMicroResponseDryRunFromOpportunity(
  input: BridgeInputLike,
  options: MicroResponseRuntimeDryRunSchedulerBridgeOptions = {},
): MicroResponseRuntimeDryRunSchedulerBridgeResult {
  const gate = resolveMicroResponseRuntimeDryRunSchedulerBridgeGate(options.envLike ?? {});
  const validationResult = validateMicroResponseRuntimeDryRunSchedulerBridgeInput(input);
  const bridgeInput = normalizeInput(input);

  if (!validationResult.ok || !bridgeInput) {
    return result("blocked_invalid_input", gate, validationResult);
  }
  if (!gate.enabled) {
    return result("blocked_by_gate", gate, validationResult, {
      opportunity_context: bridgeInput.opportunity_context,
      opportunity_no_scheduler_call_acknowledged: bridgeInput.opportunity_context.no_scheduler_call,
      metrics_requested: options.recordMetrics === true,
    });
  }
  if (options.scheduler_enabled === false) {
    return result("blocked_scheduler_disabled", gate, validationResult, {
      opportunity_context: bridgeInput.opportunity_context,
      opportunity_no_scheduler_call_acknowledged: bridgeInput.opportunity_context.no_scheduler_call,
      metrics_requested: options.recordMetrics === true,
    });
  }

  const scheduleContext = scheduleContextFromOpportunity(bridgeInput);
  const dryRunDecision = evaluateMicroResponseDryRunSchedule(
    scheduleContext,
    options.scheduler_config,
  );
  const evidenceTrace = buildMicroResponseDryRunEvidenceTrace(
    dryRunDecision,
    scheduleContext as Partial<MicroResponseDryRunScheduleContext> & Readonly<Record<string, unknown>>,
  );
  const evidenceValidation = validateMicroResponseDryRunEvidenceTrace(evidenceTrace);
  const traceSummary = evidenceValidation.ok ? summarizeMicroResponseDryRunTrace(evidenceTrace) : null;
  const metrics = metricStatusFor(bridgeInput, evidenceTrace, evidenceValidation, options);
  const reason: MicroResponseRuntimeDryRunSchedulerBridgeReason = metrics.status === "recorded"
    ? "executed_metrics_recorded"
    : options.recordMetrics === true
      ? metrics.status === "gate_disabled" || metrics.status === "missing_lifecycle"
        ? "executed_metrics_skipped"
        : "executed_metrics_rejected"
      : "executed";

  return result(reason, gate, validationResult, {
    executed: true,
    opportunity_context: bridgeInput.opportunity_context,
    scheduler_called: true,
    scheduler_call_authorized: true,
    opportunity_no_scheduler_call_acknowledged: bridgeInput.opportunity_context.no_scheduler_call,
    dry_run_decision: dryRunDecision,
    evidence_trace: evidenceTrace,
    evidence_trace_validation: evidenceValidation,
    trace_summary: traceSummary,
    metrics_requested: options.recordMetrics === true,
    metrics_recording_status: metrics.status,
    metrics_recorded: metrics.record?.recorded ?? false,
    metrics_record_result: metrics.record,
  });
}

export function formatMicroResponseRuntimeDryRunSchedulerBridgeResult(
  bridgeResult: MicroResponseRuntimeDryRunSchedulerBridgeResult,
): readonly string[] {
  return [
    `bridge:${bridgeResult.bridge_type}`,
    `executed:${bridgeResult.executed}`,
    `reason:${bridgeResult.reason}`,
    `scheduler_called:${bridgeResult.scheduler_called}`,
    `scheduler_call_authorized:${bridgeResult.scheduler_call_authorized}`,
    `dry_run_final_action:${bridgeResult.dry_run_decision?.final_action ?? "none"}`,
    `metrics_requested:${bridgeResult.metrics_requested}`,
    `metrics_recording_status:${bridgeResult.metrics_recording_status}`,
    `runtime_effect:${bridgeResult.runtime_effect}`,
    `playback_started:${bridgeResult.playback_started}`,
    `client_event_emitted:${bridgeResult.client_event_emitted}`,
    `debug_snapshot_attached:${bridgeResult.debug_snapshot_attached}`,
  ];
}
