import {
  evaluateMicroResponseRuntimeDryRunOpportunity,
  MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE,
  resolveMicroResponseRuntimeDryRunOpportunityGate,
  validateMicroResponseRuntimeDryRunOpportunityInput,
} from "./microResponseRuntimeDryRunOpportunity.js";
import type {
  MicroResponseRuntimeDryRunOpportunityDecision,
  MicroResponseRuntimeDryRunOpportunityInput,
  MicroResponseRuntimeDryRunOpportunitySourceEvent,
  MicroResponseRuntimeDryRunOpportunityValidationResult,
} from "./microResponseRuntimeDryRunOpportunity.js";
import {
  MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE,
  resolveMicroResponseRuntimeDryRunSchedulerBridgeGate,
  runMicroResponseDryRunFromOpportunity,
} from "./microResponseRuntimeDryRunSchedulerBridge.js";
import type {
  MicroResponseRuntimeDryRunSchedulerBridgeResult,
  MicroResponseRuntimeDryRunSchedulerBridgeValidationResult,
} from "./microResponseRuntimeDryRunSchedulerBridge.js";
import {
  MICRO_RESPONSE_RUNTIME_METRICS_INSTRUMENTATION_ENV_GATE,
  resolveMicroResponseRuntimeMetricsInstrumentationGate,
} from "./microResponseRuntimeMetricsInstrumentation.js";
import type {
  MicroResponseRuntimeMetricsInstrumentationOptions,
  MicroResponseRuntimeMetricsInstrumentationResult,
} from "./microResponseRuntimeMetricsInstrumentation.js";
import type {
  MicroResponseRuntimeMetricsLifecycle,
} from "./microResponseRuntimeMetricsLifecycle.js";
import type {
  MicroResponseDryRunSchedulerConfig,
} from "./microResponseDryRunScheduler.js";

export const MICRO_RESPONSE_RUNTIME_AUTO_OPPORTUNITY_WIRING_VERSION =
  "micro-response-runtime-auto-opportunity-wiring-v1" as const;

export type MicroResponseRuntimeAutoOpportunityWiringStatus =
  | "blocked_by_opportunity_gate"
  | "blocked_invalid_input"
  | "blocked_no_opportunity"
  | "opportunity_created"
  | "blocked_by_scheduler_gate"
  | "blocked_scheduler_disabled"
  | "dry_run_executed"
  | "dry_run_executed_metrics_recorded"
  | "dry_run_executed_metrics_skipped"
  | "dry_run_executed_metrics_rejected";

export interface MicroResponseRuntimeAutoOpportunityWiringInput {
  readonly sessionId?: string;
  readonly turnId?: string;
  readonly source_event?: MicroResponseRuntimeDryRunOpportunitySourceEvent;
  readonly main_voice_state?: MicroResponseRuntimeDryRunOpportunityInput["main_voice_state"];
  readonly playback_active?: boolean;
  readonly user_speaking?: boolean;
  readonly user_speaking_confidence?: number;
  readonly interruption_candidate?: boolean;
  readonly recent_micro_response_ids?: readonly string[];
  readonly recent_output_trace_summary?: Readonly<Record<string, unknown>> | null;
  readonly requested_category?: string;
  readonly safety_mode?: MicroResponseRuntimeDryRunOpportunityInput["safety_mode"];
  readonly risk_flag?: string;
  readonly created_at_ms?: number;
}

export interface MicroResponseRuntimeAutoOpportunityWiringIssue {
  readonly code: string;
  readonly path: string;
  readonly message: string;
}

export interface MicroResponseRuntimeAutoOpportunityWiringValidationResult {
  readonly ok: boolean;
  readonly errors: readonly MicroResponseRuntimeAutoOpportunityWiringIssue[];
  readonly warnings: readonly MicroResponseRuntimeAutoOpportunityWiringIssue[];
  readonly opportunity_validation: MicroResponseRuntimeDryRunOpportunityValidationResult | null;
  readonly bridge_validation: MicroResponseRuntimeDryRunSchedulerBridgeValidationResult | null;
}

export interface MicroResponseRuntimeAutoOpportunityWiringGateState {
  readonly opportunity: ReturnType<typeof resolveMicroResponseRuntimeDryRunOpportunityGate>;
  readonly scheduler: ReturnType<typeof resolveMicroResponseRuntimeDryRunSchedulerBridgeGate>;
  readonly metrics: ReturnType<typeof resolveMicroResponseRuntimeMetricsInstrumentationGate>;
}

export interface MicroResponseRuntimeAutoOpportunityWiringOptions {
  readonly envLike?: Readonly<Record<string, string | undefined | null>>;
  readonly now?: () => number;
  readonly runScheduler?: boolean;
  readonly scheduler_enabled?: boolean;
  readonly scheduler_config?: Partial<MicroResponseDryRunSchedulerConfig>;
  readonly recordMetrics?: boolean;
  readonly metricsLifecycle?: MicroResponseRuntimeMetricsLifecycle | null;
  readonly metricsSessionId?: string | null;
  readonly metricsEnvLike?: Readonly<Record<string, string | undefined | null>>;
  readonly metricsOptions?: MicroResponseRuntimeMetricsInstrumentationOptions;
}

export interface MicroResponseRuntimeAutoOpportunityWiringResult {
  readonly version: typeof MICRO_RESPONSE_RUNTIME_AUTO_OPPORTUNITY_WIRING_VERSION;
  readonly wiring_type: "micro_response_runtime_auto_opportunity_wiring";
  readonly dry_run_only: true;
  readonly coordinator_only: true;
  readonly live_runtime_hook: false;
  readonly status: MicroResponseRuntimeAutoOpportunityWiringStatus;
  readonly gates: MicroResponseRuntimeAutoOpportunityWiringGateState;
  readonly validation: MicroResponseRuntimeAutoOpportunityWiringValidationResult;
  readonly opportunity_decision: MicroResponseRuntimeDryRunOpportunityDecision | null;
  readonly opportunity_created: boolean;
  readonly scheduler_call_requested: boolean;
  readonly scheduler_called: boolean;
  readonly metrics_requested: boolean;
  readonly metrics_recorded: boolean;
  readonly opportunity_gate_env: typeof MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE;
  readonly scheduler_gate_env: typeof MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE;
  readonly metrics_gate_env: typeof MICRO_RESPONSE_RUNTIME_METRICS_INSTRUMENTATION_ENV_GATE;
  readonly bridge_result: MicroResponseRuntimeDryRunSchedulerBridgeResult | null;
  readonly metrics_record_result: MicroResponseRuntimeMetricsInstrumentationResult | null;
  readonly runtime_effect: false;
  readonly playback_started: false;
  readonly client_event_emitted: false;
  readonly debug_snapshot_attached: false;
}

const OPC_LOCAL_PATH_MARKER = ["/data", "joi-voice-lab"].join("/");

const ALLOWED_INPUT_KEYS = new Set([
  "sessionId",
  "turnId",
  "source_event",
  "main_voice_state",
  "playback_active",
  "user_speaking",
  "user_speaking_confidence",
  "interruption_candidate",
  "recent_micro_response_ids",
  "recent_output_trace_summary",
  "requested_category",
  "safety_mode",
  "risk_flag",
  "created_at_ms",
]);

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
  "audio_path",
  "local_audio_path",
  "playback_url",
  "provider_raw_request",
  "provider_raw_response",
  "opc_path",
]);

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function issue(
  code: string,
  path: string,
  message: string,
): MicroResponseRuntimeAutoOpportunityWiringIssue {
  return { code, path, message };
}

function validation(
  errors: readonly MicroResponseRuntimeAutoOpportunityWiringIssue[] = [],
  warnings: readonly MicroResponseRuntimeAutoOpportunityWiringIssue[] = [],
  opportunityValidation: MicroResponseRuntimeDryRunOpportunityValidationResult | null = null,
  bridgeValidation: MicroResponseRuntimeDryRunSchedulerBridgeValidationResult | null = null,
): MicroResponseRuntimeAutoOpportunityWiringValidationResult {
  return {
    ok: errors.length === 0 && (opportunityValidation?.ok ?? true) && (bridgeValidation?.ok ?? true),
    errors,
    warnings,
    opportunity_validation: opportunityValidation,
    bridge_validation: bridgeValidation,
  };
}

function collectForbiddenFields(value: unknown, path = "$"): MicroResponseRuntimeAutoOpportunityWiringIssue[] {
  const errors: MicroResponseRuntimeAutoOpportunityWiringIssue[] = [];
  if (typeof value === "string") {
    if (value.includes(OPC_LOCAL_PATH_MARKER)) {
      errors.push(issue("E_FORBIDDEN_OPC_PATH", path, "OPC-local model/audio paths are forbidden."));
    }
    if (/^data:audio\//i.test(value) || value.length > 240) {
      errors.push(issue("E_FORBIDDEN_TEXT_OR_AUDIO_VALUE", path, "Long text-like or audio data values are forbidden."));
    }
    return errors;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      errors.push(...collectForbiddenFields(item, `${path}[${index}]`));
    });
    return errors;
  }
  if (!isRecord(value)) return errors;

  for (const [key, item] of Object.entries(value)) {
    const childPath = `${path}.${key}`;
    if (FORBIDDEN_EXACT_KEYS.has(key)) {
      errors.push(issue("E_FORBIDDEN_FIELD_PRESENT", childPath, `${key} is not allowed in runtime auto opportunity wiring input.`));
    }
    errors.push(...collectForbiddenFields(item, childPath));
  }
  return errors;
}

function validateAllowedInputKeys(input: Readonly<Record<string, unknown>>): MicroResponseRuntimeAutoOpportunityWiringIssue[] {
  return Object.keys(input)
    .filter((key) => !ALLOWED_INPUT_KEYS.has(key))
    .map((key) =>
      issue("E_UNKNOWN_FIELD_PRESENT", `$.${key}`, `${key} is outside the redaction-safe runtime summary boundary.`)
    );
}

function toOpportunityInput(
  input: MicroResponseRuntimeAutoOpportunityWiringInput,
): MicroResponseRuntimeDryRunOpportunityInput {
  return {
    sessionId: input.sessionId,
    turnId: input.turnId,
    source: "runtime_state",
    source_event: input.source_event ?? "runtime_state",
    main_voice_state: input.main_voice_state,
    playback_active: input.playback_active,
    user_speaking: input.user_speaking,
    user_speaking_confidence: input.user_speaking_confidence,
    interruption_candidate: input.interruption_candidate,
    recent_micro_response_ids: input.recent_micro_response_ids,
    recent_output_trace_summary: input.recent_output_trace_summary,
    requested_category: input.requested_category,
    safety_mode: input.safety_mode,
    risk_flag: input.risk_flag,
    created_at_ms: input.created_at_ms,
  };
}

function gatesFor(
  envLike: Readonly<Record<string, string | undefined | null>> = {},
  metricsEnvLike?: Readonly<Record<string, string | undefined | null>>,
): MicroResponseRuntimeAutoOpportunityWiringGateState {
  return {
    opportunity: resolveMicroResponseRuntimeDryRunOpportunityGate(envLike),
    scheduler: resolveMicroResponseRuntimeDryRunSchedulerBridgeGate(envLike),
    metrics: resolveMicroResponseRuntimeMetricsInstrumentationGate(metricsEnvLike ?? envLike),
  };
}

function statusFromBridge(
  bridgeResult: MicroResponseRuntimeDryRunSchedulerBridgeResult,
): MicroResponseRuntimeAutoOpportunityWiringStatus {
  switch (bridgeResult.reason) {
    case "executed_metrics_recorded":
      return "dry_run_executed_metrics_recorded";
    case "executed_metrics_skipped":
      return "dry_run_executed_metrics_skipped";
    case "executed_metrics_rejected":
      return "dry_run_executed_metrics_rejected";
    case "blocked_scheduler_disabled":
      return "blocked_scheduler_disabled";
    case "blocked_by_gate":
      return "blocked_by_scheduler_gate";
    case "blocked_invalid_input":
      return "blocked_invalid_input";
    case "executed":
    default:
      return "dry_run_executed";
  }
}

function makeResult(
  status: MicroResponseRuntimeAutoOpportunityWiringStatus,
  gates: MicroResponseRuntimeAutoOpportunityWiringGateState,
  validationResult: MicroResponseRuntimeAutoOpportunityWiringValidationResult,
  details: Partial<MicroResponseRuntimeAutoOpportunityWiringResult> = {},
): MicroResponseRuntimeAutoOpportunityWiringResult {
  const bridgeResult = details.bridge_result ?? null;
  return {
    version: MICRO_RESPONSE_RUNTIME_AUTO_OPPORTUNITY_WIRING_VERSION,
    wiring_type: "micro_response_runtime_auto_opportunity_wiring",
    dry_run_only: true,
    coordinator_only: true,
    live_runtime_hook: false,
    status,
    gates,
    validation: validationResult,
    opportunity_decision: details.opportunity_decision ?? null,
    opportunity_created: details.opportunity_created ?? false,
    scheduler_call_requested: details.scheduler_call_requested ?? false,
    scheduler_called: details.scheduler_called ?? bridgeResult?.scheduler_called ?? false,
    metrics_requested: details.metrics_requested ?? bridgeResult?.metrics_requested ?? false,
    metrics_recorded: details.metrics_recorded ?? bridgeResult?.metrics_recorded ?? false,
    opportunity_gate_env: MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE,
    scheduler_gate_env: MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE,
    metrics_gate_env: MICRO_RESPONSE_RUNTIME_METRICS_INSTRUMENTATION_ENV_GATE,
    bridge_result: bridgeResult,
    metrics_record_result: details.metrics_record_result ?? bridgeResult?.metrics_record_result ?? null,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    debug_snapshot_attached: false,
  };
}

export function isMicroResponseRuntimeAutoOpportunityWiringEnabled(
  envLike: Readonly<Record<string, string | undefined | null>> = process.env,
): boolean {
  return envLike[MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE] === "true";
}

export function validateMicroResponseRuntimeAutoOpportunityWiringInput(
  input: unknown,
): MicroResponseRuntimeAutoOpportunityWiringValidationResult {
  if (!isRecord(input)) {
    return validation([
      issue("E_INPUT_NOT_OBJECT", "$", "Runtime auto opportunity wiring input must be an object."),
    ]);
  }

  const opportunityInput = toOpportunityInput(input as MicroResponseRuntimeAutoOpportunityWiringInput);
  const opportunityValidation = validateMicroResponseRuntimeDryRunOpportunityInput(opportunityInput);
  const errors = [
    ...validateAllowedInputKeys(input),
    ...collectForbiddenFields(input),
    ...opportunityValidation.errors.map((item) =>
      issue(item.code, `$.opportunity${item.path.slice(1)}`, item.message)
    ),
  ];
  const warnings = opportunityValidation.warnings.map((item) =>
    issue(item.code, `$.opportunity${item.path.slice(1)}`, item.message)
  );

  return validation(errors, warnings, opportunityValidation);
}

export function createMicroResponseRuntimeAutoOpportunityWiringNoop(
  status: Exclude<
    MicroResponseRuntimeAutoOpportunityWiringStatus,
    "opportunity_created" | "dry_run_executed" | "dry_run_executed_metrics_recorded" | "dry_run_executed_metrics_skipped" | "dry_run_executed_metrics_rejected"
  > = "blocked_by_opportunity_gate",
  details: MicroResponseRuntimeAutoOpportunityWiringValidationResult = validation(),
): MicroResponseRuntimeAutoOpportunityWiringResult {
  return makeResult(status, gatesFor({}), details);
}

export function evaluateMicroResponseRuntimeAutoOpportunityWiring(
  input: MicroResponseRuntimeAutoOpportunityWiringInput,
  options: MicroResponseRuntimeAutoOpportunityWiringOptions = {},
): MicroResponseRuntimeAutoOpportunityWiringResult {
  const envLike = options.envLike ?? process.env;
  const gates = gatesFor(envLike, options.metricsEnvLike);

  if (!gates.opportunity.enabled) {
    return makeResult("blocked_by_opportunity_gate", gates, validation());
  }

  const inputValidation = validateMicroResponseRuntimeAutoOpportunityWiringInput(input);
  if (!inputValidation.ok) {
    return makeResult("blocked_invalid_input", gates, inputValidation);
  }

  const opportunityDecision = evaluateMicroResponseRuntimeDryRunOpportunity(
    toOpportunityInput(input),
    { envLike, now: options.now },
  );
  const resultValidation = validation(
    inputValidation.errors,
    inputValidation.warnings,
    opportunityDecision.validation,
  );

  if (!opportunityDecision.context) {
    return makeResult("blocked_no_opportunity", gates, resultValidation, {
      opportunity_decision: opportunityDecision,
      opportunity_created: false,
    });
  }

  return makeResult("opportunity_created", gates, resultValidation, {
    opportunity_decision: opportunityDecision,
    opportunity_created: true,
  });
}

export function runMicroResponseRuntimeAutoOpportunityDryRun(
  input: MicroResponseRuntimeAutoOpportunityWiringInput,
  options: MicroResponseRuntimeAutoOpportunityWiringOptions = {},
): MicroResponseRuntimeAutoOpportunityWiringResult {
  const evaluated = evaluateMicroResponseRuntimeAutoOpportunityWiring(input, options);
  const envLike = options.envLike ?? process.env;
  const gates = gatesFor(envLike, options.metricsEnvLike);

  if (!evaluated.opportunity_decision?.context) {
    return evaluated;
  }
  if (options.runScheduler === false || options.scheduler_enabled === false) {
    return makeResult("blocked_scheduler_disabled", gates, evaluated.validation, {
      opportunity_decision: evaluated.opportunity_decision,
      opportunity_created: true,
      scheduler_call_requested: options.runScheduler !== false,
      metrics_requested: options.recordMetrics === true,
    });
  }
  if (!gates.scheduler.enabled) {
    return makeResult("blocked_by_scheduler_gate", gates, evaluated.validation, {
      opportunity_decision: evaluated.opportunity_decision,
      opportunity_created: true,
      scheduler_call_requested: false,
      metrics_requested: options.recordMetrics === true,
    });
  }

  const bridgeResult = runMicroResponseDryRunFromOpportunity(
    evaluated.opportunity_decision.context,
    {
      envLike,
      scheduler_enabled: options.scheduler_enabled,
      scheduler_config: options.scheduler_config,
      recordMetrics: options.recordMetrics,
      metricsLifecycle: options.metricsLifecycle,
      metricsSessionId: options.metricsSessionId,
      metricsEnvLike: options.metricsEnvLike ?? envLike,
      metricsOptions: options.metricsOptions,
    },
  );
  const nextValidation = validation(
    evaluated.validation.errors,
    evaluated.validation.warnings,
    evaluated.validation.opportunity_validation,
    bridgeResult.validation,
  );

  return makeResult(statusFromBridge(bridgeResult), gates, nextValidation, {
    opportunity_decision: evaluated.opportunity_decision,
    opportunity_created: true,
    scheduler_call_requested: true,
    scheduler_called: bridgeResult.scheduler_called,
    metrics_requested: bridgeResult.metrics_requested,
    metrics_recorded: bridgeResult.metrics_recorded,
    bridge_result: bridgeResult,
    metrics_record_result: bridgeResult.metrics_record_result,
  });
}

export function formatMicroResponseRuntimeAutoOpportunityWiringResult(
  result: MicroResponseRuntimeAutoOpportunityWiringResult,
): readonly string[] {
  return [
    `wiring:${result.wiring_type}`,
    `status:${result.status}`,
    `coordinator_only:${result.coordinator_only}`,
    `live_runtime_hook:${result.live_runtime_hook}`,
    `opportunity_created:${result.opportunity_created}`,
    `scheduler_called:${result.scheduler_called}`,
    `metrics_recorded:${result.metrics_recorded}`,
    `runtime_effect:${result.runtime_effect}`,
    `playback_started:${result.playback_started}`,
    `client_event_emitted:${result.client_event_emitted}`,
    `debug_snapshot_attached:${result.debug_snapshot_attached}`,
  ];
}
