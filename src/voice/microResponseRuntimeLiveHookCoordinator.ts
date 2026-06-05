import {
  MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE,
  resolveMicroResponseRuntimeDryRunOpportunityGate,
} from "./microResponseRuntimeDryRunOpportunity.js";
import {
  MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE,
  resolveMicroResponseRuntimeDryRunSchedulerBridgeGate,
} from "./microResponseRuntimeDryRunSchedulerBridge.js";
import {
  MICRO_RESPONSE_RUNTIME_METRICS_INSTRUMENTATION_ENV_GATE,
  resolveMicroResponseRuntimeMetricsInstrumentationGate,
} from "./microResponseRuntimeMetricsInstrumentation.js";
import {
  MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENV_GATE,
  resolveMicroResponseRuntimeDryRunResultSinkGate,
} from "./microResponseRuntimeDryRunResultSink.js";
import type {
  MicroResponseRuntimeDryRunResultSink,
  MicroResponseRuntimeDryRunResultSinkRecordResult,
} from "./microResponseRuntimeDryRunResultSink.js";
import {
  runMicroResponseRuntimeAutoOpportunityDryRun,
  validateMicroResponseRuntimeAutoOpportunityWiringInput,
} from "./microResponseRuntimeAutoOpportunityWiring.js";
import type {
  MicroResponseRuntimeAutoOpportunityWiringInput,
  MicroResponseRuntimeAutoOpportunityWiringOptions,
  MicroResponseRuntimeAutoOpportunityWiringResult,
  MicroResponseRuntimeAutoOpportunityWiringValidationResult,
} from "./microResponseRuntimeAutoOpportunityWiring.js";

export const MICRO_RESPONSE_RUNTIME_LIVE_HOOK_COORDINATOR_VERSION =
  "micro-response-runtime-live-hook-coordinator-v1" as const;

export const MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE =
  "JOI_MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENABLED" as const;

export type MicroResponseRuntimeLiveHookCoordinatorStatus =
  | "blocked_by_live_hook_gate"
  | "blocked_by_result_sink_gate"
  | "blocked_missing_result_sink"
  | "blocked_result_sink_disabled"
  | "blocked_by_opportunity_gate"
  | "blocked_by_scheduler_gate"
  | "blocked_invalid_input"
  | "blocked_by_dry_run_error"
  | "dry_run_completed_sink_recorded"
  | "dry_run_completed_sink_rejected";

export interface MicroResponseRuntimeLiveHookGate {
  readonly env_var: typeof MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE;
  readonly enabled: boolean;
}

export interface MicroResponseRuntimeLiveHookGateState {
  readonly live_hook: MicroResponseRuntimeLiveHookGate;
  readonly result_sink: ReturnType<typeof resolveMicroResponseRuntimeDryRunResultSinkGate>;
  readonly opportunity: ReturnType<typeof resolveMicroResponseRuntimeDryRunOpportunityGate>;
  readonly scheduler: ReturnType<typeof resolveMicroResponseRuntimeDryRunSchedulerBridgeGate>;
  readonly metrics: ReturnType<typeof resolveMicroResponseRuntimeMetricsInstrumentationGate>;
}

export interface MicroResponseRuntimeLiveHookCoordinatorOptions {
  readonly envLike?: Readonly<Record<string, string | undefined | null>>;
  readonly metricsEnvLike?: Readonly<Record<string, string | undefined | null>>;
  readonly now?: () => number;
  readonly resultSink?: MicroResponseRuntimeDryRunResultSink | null;
  readonly runScheduler?: boolean;
  readonly scheduler_enabled?: boolean;
  readonly scheduler_config?: MicroResponseRuntimeAutoOpportunityWiringOptions["scheduler_config"];
  readonly recordMetrics?: boolean;
  readonly metricsLifecycle?: MicroResponseRuntimeAutoOpportunityWiringOptions["metricsLifecycle"];
  readonly metricsSessionId?: string | null;
  readonly metricsOptions?: MicroResponseRuntimeAutoOpportunityWiringOptions["metricsOptions"];
  readonly runAutoOpportunity?: (
    input: MicroResponseRuntimeAutoOpportunityWiringInput,
    options: MicroResponseRuntimeAutoOpportunityWiringOptions,
  ) => MicroResponseRuntimeAutoOpportunityWiringResult;
}

export interface MicroResponseRuntimeLiveHookCoordinatorResult {
  readonly version: typeof MICRO_RESPONSE_RUNTIME_LIVE_HOOK_COORDINATOR_VERSION;
  readonly coordinator_type: "micro_response_runtime_live_hook_coordinator";
  readonly dry_run_only: true;
  readonly adapter_only: true;
  readonly live_runtime_hook: false;
  readonly orchestrator_hook: false;
  readonly runtime_wired: false;
  readonly status: MicroResponseRuntimeLiveHookCoordinatorStatus;
  readonly gates: MicroResponseRuntimeLiveHookGateState;
  readonly validation: MicroResponseRuntimeAutoOpportunityWiringValidationResult;
  readonly auto_opportunity_result: MicroResponseRuntimeAutoOpportunityWiringResult | null;
  readonly result_sink_record_result: MicroResponseRuntimeDryRunResultSinkRecordResult | null;
  readonly result_sink_recorded: boolean;
  readonly runtime_effect: false;
  readonly playback_started: false;
  readonly client_event_emitted: false;
  readonly debug_snapshot_attached: false;
}

function emptyValidation(): MicroResponseRuntimeAutoOpportunityWiringValidationResult {
  return {
    ok: true,
    errors: [],
    warnings: [],
    opportunity_validation: null,
    bridge_validation: null,
  };
}

function gateStateFor(
  envLike: Readonly<Record<string, string | undefined | null>> = {},
  metricsEnvLike?: Readonly<Record<string, string | undefined | null>>,
): MicroResponseRuntimeLiveHookGateState {
  return {
    live_hook: resolveMicroResponseRuntimeLiveHookGate(envLike),
    result_sink: resolveMicroResponseRuntimeDryRunResultSinkGate(envLike),
    opportunity: resolveMicroResponseRuntimeDryRunOpportunityGate(envLike),
    scheduler: resolveMicroResponseRuntimeDryRunSchedulerBridgeGate(envLike),
    metrics: resolveMicroResponseRuntimeMetricsInstrumentationGate(metricsEnvLike ?? envLike),
  };
}

function makeResult(
  status: MicroResponseRuntimeLiveHookCoordinatorStatus,
  gates: MicroResponseRuntimeLiveHookGateState,
  validation: MicroResponseRuntimeAutoOpportunityWiringValidationResult = emptyValidation(),
  details: Partial<MicroResponseRuntimeLiveHookCoordinatorResult> = {},
): MicroResponseRuntimeLiveHookCoordinatorResult {
  const sinkRecordResult = details.result_sink_record_result ?? null;
  return {
    version: MICRO_RESPONSE_RUNTIME_LIVE_HOOK_COORDINATOR_VERSION,
    coordinator_type: "micro_response_runtime_live_hook_coordinator",
    dry_run_only: true,
    adapter_only: true,
    live_runtime_hook: false,
    orchestrator_hook: false,
    runtime_wired: false,
    status,
    gates,
    validation,
    auto_opportunity_result: details.auto_opportunity_result ?? null,
    result_sink_record_result: sinkRecordResult,
    result_sink_recorded: details.result_sink_recorded ?? sinkRecordResult?.ok ?? false,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    debug_snapshot_attached: false,
  };
}

function validationCodes(
  validation: MicroResponseRuntimeAutoOpportunityWiringValidationResult,
): {
  readonly ok: boolean;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
} {
  return {
    ok: validation.ok,
    errors: validation.errors.map((item) => item.code),
    warnings: validation.warnings.map((item) => item.code),
  };
}

function safeRecordInputFor(
  input: MicroResponseRuntimeAutoOpportunityWiringInput,
  gates: MicroResponseRuntimeLiveHookGateState,
  autoResult: MicroResponseRuntimeAutoOpportunityWiringResult,
): Readonly<Record<string, unknown>> {
  return {
    source: "runtime-live-hook-coordinator-dry-run",
    request_id: [input.sessionId ?? "unknown-session", input.turnId ?? "unknown-turn"].join(":"),
    session_id: input.sessionId ?? null,
    turn_id: input.turnId ?? null,
    status: autoResult.status,
    final_action:
      autoResult.bridge_result?.trace_summary?.final_action ??
      autoResult.bridge_result?.dry_run_decision?.final_action ??
      autoResult.status,
    reason:
      autoResult.bridge_result?.trace_summary?.main_blocking_reason ??
      autoResult.bridge_result?.dry_run_decision?.reason ??
      autoResult.status,
    gates: {
      live_hook: gates.live_hook,
      result_sink: gates.result_sink,
      opportunity: gates.opportunity,
      scheduler: gates.scheduler,
      metrics: gates.metrics,
    },
    bridge_result: autoResult.bridge_result
      ? {
          trace_summary: autoResult.bridge_result.trace_summary,
          evidence_trace_validation: autoResult.bridge_result.evidence_trace_validation,
        }
      : null,
    metrics_record_result: autoResult.metrics_record_result
      ? { summary: autoResult.metrics_record_result.summary }
      : null,
    validation: validationCodes(autoResult.validation),
    dry_run_only: true,
    non_client_visible: true,
    non_session_payload: true,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    debug_snapshot_attached: false,
  };
}

function safeErrorRecordInputFor(
  input: MicroResponseRuntimeAutoOpportunityWiringInput,
  gates: MicroResponseRuntimeLiveHookGateState,
  validation: MicroResponseRuntimeAutoOpportunityWiringValidationResult,
): Readonly<Record<string, unknown>> {
  return {
    source: "runtime-live-hook-coordinator-dry-run",
    request_id: [input.sessionId ?? "unknown-session", input.turnId ?? "unknown-turn"].join(":"),
    session_id: input.sessionId ?? null,
    turn_id: input.turnId ?? null,
    status: "blocked_by_dry_run_error",
    final_action: "blocked_by_dry_run_error",
    reason: "dry_run_exception",
    gates: {
      live_hook: gates.live_hook,
      result_sink: gates.result_sink,
      opportunity: gates.opportunity,
      scheduler: gates.scheduler,
      metrics: gates.metrics,
    },
    validation: validationCodes(validation),
    dry_run_only: true,
    non_client_visible: true,
    non_session_payload: true,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    debug_snapshot_attached: false,
  };
}

export function isMicroResponseRuntimeLiveHookEnabled(
  envLike: Readonly<Record<string, string | undefined | null>> = process.env,
): boolean {
  return envLike[MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE] === "true";
}

export function resolveMicroResponseRuntimeLiveHookGate(
  envLike: Readonly<Record<string, string | undefined | null>> = process.env,
): MicroResponseRuntimeLiveHookGate {
  return {
    env_var: MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE,
    enabled: isMicroResponseRuntimeLiveHookEnabled(envLike),
  };
}

export function validateMicroResponseRuntimeLiveHookInput(
  input: unknown,
): MicroResponseRuntimeAutoOpportunityWiringValidationResult {
  return validateMicroResponseRuntimeAutoOpportunityWiringInput(input);
}

export function runMicroResponseRuntimeLiveHookCoordinator(
  input: MicroResponseRuntimeAutoOpportunityWiringInput,
  options: MicroResponseRuntimeLiveHookCoordinatorOptions = {},
): MicroResponseRuntimeLiveHookCoordinatorResult {
  const envLike = options.envLike ?? process.env;
  const gates = gateStateFor(envLike, options.metricsEnvLike);

  if (!gates.live_hook.enabled) {
    return makeResult("blocked_by_live_hook_gate", gates);
  }
  if (!gates.result_sink.enabled) {
    return makeResult("blocked_by_result_sink_gate", gates);
  }
  if (!options.resultSink) {
    return makeResult("blocked_missing_result_sink", gates);
  }
  if (!options.resultSink.enabled) {
    return makeResult("blocked_result_sink_disabled", gates);
  }
  if (!gates.opportunity.enabled) {
    return makeResult("blocked_by_opportunity_gate", gates);
  }
  if (!gates.scheduler.enabled) {
    return makeResult("blocked_by_scheduler_gate", gates);
  }

  const validation = validateMicroResponseRuntimeLiveHookInput(input);
  if (!validation.ok) {
    return makeResult("blocked_invalid_input", gates, validation);
  }

  const runAutoOpportunity = options.runAutoOpportunity ?? runMicroResponseRuntimeAutoOpportunityDryRun;
  const autoOptions: MicroResponseRuntimeAutoOpportunityWiringOptions = {
    envLike,
    metricsEnvLike: options.metricsEnvLike,
    now: options.now,
    runScheduler: options.runScheduler,
    scheduler_enabled: options.scheduler_enabled,
    scheduler_config: options.scheduler_config,
    recordMetrics: options.recordMetrics,
    metricsLifecycle: options.metricsLifecycle,
    metricsSessionId: options.metricsSessionId,
    metricsOptions: options.metricsOptions,
  };

  try {
    const autoResult = runAutoOpportunity(input, autoOptions);
    const recorded = options.resultSink.record(safeRecordInputFor(input, gates, autoResult));
    return makeResult(
      recorded.ok ? "dry_run_completed_sink_recorded" : "dry_run_completed_sink_rejected",
      gates,
      autoResult.validation,
      {
        auto_opportunity_result: autoResult,
        result_sink_record_result: recorded,
        result_sink_recorded: recorded.ok,
      },
    );
  } catch {
    const recorded = options.resultSink.record(safeErrorRecordInputFor(input, gates, validation));
    return makeResult("blocked_by_dry_run_error", gates, validation, {
      result_sink_record_result: recorded,
      result_sink_recorded: recorded.ok,
    });
  }
}

export function formatMicroResponseRuntimeLiveHookCoordinatorResult(
  result: MicroResponseRuntimeLiveHookCoordinatorResult,
): readonly string[] {
  return [
    `coordinator:${result.coordinator_type}`,
    `status:${result.status}`,
    `adapter_only:${result.adapter_only}`,
    `live_runtime_hook:${result.live_runtime_hook}`,
    `orchestrator_hook:${result.orchestrator_hook}`,
    `runtime_wired:${result.runtime_wired}`,
    `result_sink_recorded:${result.result_sink_recorded}`,
    `runtime_effect:${result.runtime_effect}`,
    `playback_started:${result.playback_started}`,
    `client_event_emitted:${result.client_event_emitted}`,
    `debug_snapshot_attached:${result.debug_snapshot_attached}`,
  ];
}
