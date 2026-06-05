import {
  sanitizeDebugSnapshotDiagnostics,
} from "../debug/debugSnapshot.js";
import type {
  DebugSnapshotDiagnostics,
  RedactionSafeDebugPayload,
} from "../debug/debugSnapshot.js";
import {
  formatMicroResponseRuntimeDryRunResultSinkSummary,
} from "./microResponseRuntimeDryRunResultSink.js";
import type {
  MicroResponseRuntimeDryRunResultSink,
  MicroResponseRuntimeDryRunResultSinkSummary,
} from "./microResponseRuntimeDryRunResultSink.js";

export const MICRO_RESPONSE_DEBUG_SNAPSHOT_SINK_SUMMARY_SOURCE_VERSION =
  "micro-response-debug-snapshot-sink-summary-source-v1" as const;

export const MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENV_GATE =
  "JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED" as const;

export const MICRO_RESPONSE_DEBUG_SNAPSHOT_SINK_SUMMARY_DIAGNOSTICS_NAMESPACE =
  "micro_response_sink_summary" as const;

export type MicroResponseDebugSnapshotSinkSummaryStatus =
  | "observer_disabled"
  | "sink_absent"
  | "summary_available"
  | "summary_rejected";

export type MicroResponseDebugSnapshotSinkSummaryDiagnosticsStatus =
  | "attached"
  | "absent"
  | "rejected";

export type MicroResponseDebugSnapshotSinkSummarySourceEnv = Readonly<
  Record<string, string | undefined | null>
>;

export interface MicroResponseDebugTraceObserverGate {
  readonly env_var: typeof MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENV_GATE;
  readonly enabled: boolean;
}

export interface MicroResponseDebugSnapshotSinkSummaryRedaction {
  readonly redacted: true;
  readonly strategy: "summary_allowlist_only";
  readonly raw_records_omitted: true;
  readonly transcript_omitted: true;
  readonly audio_omitted: true;
  readonly path_omitted: true;
  readonly client_server_payload_omitted: true;
  readonly session_payload_omitted: true;
}

export interface MicroResponseDebugSnapshotSinkSummaryPayload {
  readonly version: typeof MICRO_RESPONSE_DEBUG_SNAPSHOT_SINK_SUMMARY_SOURCE_VERSION;
  readonly summary_type: "micro_response_debug_snapshot_sink_summary";
  readonly source: "micro_response_runtime_dry_run_result_sink";
  readonly status: MicroResponseDebugSnapshotSinkSummaryStatus;
  readonly available: boolean;
  readonly observer_gate_env_var: typeof MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENV_GATE;
  readonly observer_gate_enabled: boolean;
  readonly dry_run_only: true;
  readonly observer_safe: true;
  readonly summary_only: true;
  readonly raw_records_exposed: false;
  readonly non_client_visible: true;
  readonly non_session_payload: true;
  readonly no_audio_playback: true;
  readonly no_provider_call: true;
  readonly no_network_request: true;
  readonly no_file_io: true;
  readonly scheduler_called: false;
  readonly coordinator_called: false;
  readonly live_hook_called: false;
  readonly runtime_effect: false;
  readonly playback_started: false;
  readonly client_event_emitted: false;
  readonly debug_snapshot_attached: false;
  readonly sink_enabled: boolean | null;
  readonly record_count: number;
  readonly max_records: number;
  readonly latest_status: string | null;
  readonly status_breakdown: Readonly<Record<string, number>>;
  readonly final_action_breakdown: Readonly<Record<string, number>>;
  readonly validation_error_count: number;
  readonly redaction: MicroResponseDebugSnapshotSinkSummaryRedaction;
}

export interface MicroResponseDebugSnapshotSinkSummarySourceInput {
  readonly sink?: MicroResponseRuntimeDryRunResultSink | null;
  readonly env?: MicroResponseDebugSnapshotSinkSummarySourceEnv;
}

export interface MicroResponseDebugSnapshotSinkSummaryValidationIssue {
  readonly code: string;
  readonly path: string;
  readonly message: string;
}

export interface MicroResponseDebugSnapshotSinkSummaryValidationResult {
  readonly ok: boolean;
  readonly issues: readonly MicroResponseDebugSnapshotSinkSummaryValidationIssue[];
}

export interface MicroResponseDebugSnapshotSinkSummaryDiagnosticsResult {
  readonly ok: boolean;
  readonly status: MicroResponseDebugSnapshotSinkSummaryDiagnosticsStatus;
  readonly value: DebugSnapshotDiagnostics | null;
  readonly issues: readonly MicroResponseDebugSnapshotSinkSummaryValidationIssue[];
  readonly warnings: readonly MicroResponseDebugSnapshotSinkSummaryValidationIssue[];
}

export interface MicroResponseDebugSnapshotSinkSummarySourceOptions {
  readonly env?: MicroResponseDebugSnapshotSinkSummarySourceEnv;
}

export interface MicroResponseDebugSnapshotSinkSummarySource {
  readonly version: typeof MICRO_RESPONSE_DEBUG_SNAPSHOT_SINK_SUMMARY_SOURCE_VERSION;
  readonly source_type: "micro_response_debug_snapshot_sink_summary_source";
  read(input?: Omit<MicroResponseDebugSnapshotSinkSummarySourceInput, "env"> & {
    readonly env?: MicroResponseDebugSnapshotSinkSummarySourceEnv;
  }): MicroResponseDebugSnapshotSinkSummaryPayload;
  createDiagnostics(input?: Omit<MicroResponseDebugSnapshotSinkSummarySourceInput, "env"> & {
    readonly env?: MicroResponseDebugSnapshotSinkSummarySourceEnv;
  }): MicroResponseDebugSnapshotSinkSummaryDiagnosticsResult;
}

const EMPTY_BREAKDOWN: Readonly<Record<string, number>> = Object.freeze({});

const FORBIDDEN_KEY_COMPACTS = new Set([
  "rawtranscript",
  "transcript",
  "rawusertext",
  "usertext",
  "rawtext",
  "longtext",
  "rawtrace",
  "recordid",
  "latestrecordid",
  "requestid",
  "sessionid",
  "turnid",
  "traceid",
  "selectedassetid",
  "selectedtextlabel",
  "audiobase64",
  "base64audio",
  "rawaudio",
  "audiobytes",
  "audiopath",
  "audiofile",
  "localaudiopath",
  "opcpath",
  "promptwav",
  "referenceaudio",
  "clientmessage",
  "servermessage",
  "debugsnapshot",
  "sessionpayload",
  "payload",
  "message",
  "messages",
]);

const FORBIDDEN_VALUE_MARKERS = [
  "/data/joi-voice-lab/",
  "audio_base64",
  "base64_audio",
  "raw_audio",
  "audio_bytes",
  "prompt_wav",
  "reference_audio",
  "secret transcript",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function issue(
  code: string,
  path: string,
  message: string,
): MicroResponseDebugSnapshotSinkSummaryValidationIssue {
  return { code, path, message };
}

function compactKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/gu, "");
}

function sortedBreakdown(input: Readonly<Record<string, number>>): Readonly<Record<string, number>> {
  const entries = Object.entries(input)
    .filter(([, value]) => Number.isFinite(value))
    .sort(([left], [right]) => left.localeCompare(right));
  return Object.fromEntries(entries);
}

function forbiddenValueMarker(value: string): string | null {
  const lower = value.toLowerCase();
  return FORBIDDEN_VALUE_MARKERS.find((marker) => lower.includes(marker)) ?? null;
}

function scanForbiddenFields(
  value: unknown,
  path = "$",
  key = "",
  depth = 0,
): MicroResponseDebugSnapshotSinkSummaryValidationIssue[] {
  const issues: MicroResponseDebugSnapshotSinkSummaryValidationIssue[] = [];

  if (key.length > 0 && FORBIDDEN_KEY_COMPACTS.has(compactKey(key))) {
    issues.push(issue(
      "E_FORBIDDEN_FIELD_PRESENT",
      path,
      "Debug snapshot sink summary must not expose raw records, ids, transcript, audio, path, client/server, debug, or session payload fields.",
    ));
  }

  if (typeof value === "string") {
    const marker = forbiddenValueMarker(value);
    if (marker !== null) {
      issues.push(issue(
        "E_FORBIDDEN_VALUE_PRESENT",
        path,
        `Debug snapshot sink summary must not expose forbidden marker: ${marker}`,
      ));
    }
  }

  if (Array.isArray(value)) {
    if (depth >= 8) return issues;
    value.forEach((item, index) => {
      issues.push(...scanForbiddenFields(item, `${path}[${index}]`, String(index), depth + 1));
    });
    return issues;
  }

  if (!isRecord(value) || depth >= 8) {
    return issues;
  }

  for (const [childKey, childValue] of Object.entries(value)) {
    issues.push(...scanForbiddenFields(childValue, `${path}.${childKey}`, childKey, depth + 1));
  }
  return issues;
}

function baseSummary(
  status: MicroResponseDebugSnapshotSinkSummaryStatus,
  gate: MicroResponseDebugTraceObserverGate,
  sinkSummary: MicroResponseRuntimeDryRunResultSinkSummary | null,
): MicroResponseDebugSnapshotSinkSummaryPayload {
  const available = status === "summary_available";
  return {
    version: MICRO_RESPONSE_DEBUG_SNAPSHOT_SINK_SUMMARY_SOURCE_VERSION,
    summary_type: "micro_response_debug_snapshot_sink_summary",
    source: "micro_response_runtime_dry_run_result_sink",
    status,
    available,
    observer_gate_env_var: gate.env_var,
    observer_gate_enabled: gate.enabled,
    dry_run_only: true,
    observer_safe: true,
    summary_only: true,
    raw_records_exposed: false,
    non_client_visible: true,
    non_session_payload: true,
    no_audio_playback: true,
    no_provider_call: true,
    no_network_request: true,
    no_file_io: true,
    scheduler_called: false,
    coordinator_called: false,
    live_hook_called: false,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    debug_snapshot_attached: false,
    sink_enabled: sinkSummary?.enabled ?? null,
    record_count: available ? sinkSummary?.record_count ?? 0 : 0,
    max_records: available ? sinkSummary?.max_records ?? 0 : sinkSummary?.max_records ?? 0,
    latest_status: available ? sinkSummary?.latest_status ?? null : null,
    status_breakdown: available ? sortedBreakdown(sinkSummary?.status_breakdown ?? EMPTY_BREAKDOWN) : EMPTY_BREAKDOWN,
    final_action_breakdown: available ? sortedBreakdown(sinkSummary?.final_action_breakdown ?? EMPTY_BREAKDOWN) : EMPTY_BREAKDOWN,
    validation_error_count: available ? sinkSummary?.validation_error_count ?? 0 : 0,
    redaction: {
      redacted: true,
      strategy: "summary_allowlist_only",
      raw_records_omitted: true,
      transcript_omitted: true,
      audio_omitted: true,
      path_omitted: true,
      client_server_payload_omitted: true,
      session_payload_omitted: true,
    },
  };
}

function result(
  ok: boolean,
  status: MicroResponseDebugSnapshotSinkSummaryDiagnosticsStatus,
  value: DebugSnapshotDiagnostics | null,
  issues: readonly MicroResponseDebugSnapshotSinkSummaryValidationIssue[] = [],
  warnings: readonly MicroResponseDebugSnapshotSinkSummaryValidationIssue[] = [],
): MicroResponseDebugSnapshotSinkSummaryDiagnosticsResult {
  return { ok, status, value, issues, warnings };
}

function debugIssueToSourceIssue(input: { readonly reason: string; readonly path: string; readonly detail: string }):
MicroResponseDebugSnapshotSinkSummaryValidationIssue {
  return issue(`DEBUG_${input.reason.toUpperCase()}`, input.path, input.detail);
}

export function isMicroResponseDebugTraceObserverEnabled(
  env: MicroResponseDebugSnapshotSinkSummarySourceEnv = process.env,
): boolean {
  return env[MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENV_GATE] === "true";
}

export function resolveMicroResponseDebugTraceObserverGate(
  env: MicroResponseDebugSnapshotSinkSummarySourceEnv = process.env,
): MicroResponseDebugTraceObserverGate {
  return {
    env_var: MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENV_GATE,
    enabled: isMicroResponseDebugTraceObserverEnabled(env),
  };
}

export function formatMicroResponseDebugSnapshotSinkSummary(
  input: MicroResponseDebugSnapshotSinkSummarySourceInput = {},
): MicroResponseDebugSnapshotSinkSummaryPayload {
  const gate = resolveMicroResponseDebugTraceObserverGate(input.env ?? process.env);
  if (!gate.enabled) {
    return baseSummary("observer_disabled", gate, null);
  }
  if (!input.sink) {
    return baseSummary("sink_absent", gate, null);
  }
  const sinkSummary = formatMicroResponseRuntimeDryRunResultSinkSummary(input.sink);
  return baseSummary("summary_available", gate, sinkSummary);
}

export function validateMicroResponseDebugSnapshotSinkSummaryPayload(
  payload: unknown,
): MicroResponseDebugSnapshotSinkSummaryValidationResult {
  const issues: MicroResponseDebugSnapshotSinkSummaryValidationIssue[] = [];
  if (!isRecord(payload)) {
    return {
      ok: false,
      issues: [issue("E_PAYLOAD_NOT_OBJECT", "$", "Debug snapshot sink summary must be an object.")],
    };
  }

  if (payload.version !== MICRO_RESPONSE_DEBUG_SNAPSHOT_SINK_SUMMARY_SOURCE_VERSION) {
    issues.push(issue("E_VERSION_INVALID", "$.version", "Unexpected debug snapshot sink summary version."));
  }
  if (payload.summary_type !== "micro_response_debug_snapshot_sink_summary") {
    issues.push(issue("E_SUMMARY_TYPE_INVALID", "$.summary_type", "Unexpected debug snapshot sink summary type."));
  }
  if (payload.source !== "micro_response_runtime_dry_run_result_sink") {
    issues.push(issue("E_SOURCE_INVALID", "$.source", "Unexpected debug snapshot sink summary source."));
  }
  if (payload.summary_only !== true || payload.raw_records_exposed !== false) {
    issues.push(issue("E_SUMMARY_ONLY_INVALID", "$.summary_only", "Sink summary source must remain summary-only."));
  }
  for (const key of [
    "dry_run_only",
    "observer_safe",
    "non_client_visible",
    "non_session_payload",
    "no_audio_playback",
    "no_provider_call",
    "no_network_request",
    "no_file_io",
  ]) {
    if (payload[key] !== true) {
      issues.push(issue("E_TRUE_SENTINEL_INVALID", `$.${key}`, `${key} must be true.`));
    }
  }
  for (const key of [
    "scheduler_called",
    "coordinator_called",
    "live_hook_called",
    "runtime_effect",
    "playback_started",
    "client_event_emitted",
    "debug_snapshot_attached",
  ]) {
    if (payload[key] !== false) {
      issues.push(issue("E_FALSE_SENTINEL_INVALID", `$.${key}`, `${key} must be false.`));
    }
  }
  if (typeof payload.record_count !== "number" || payload.record_count < 0) {
    issues.push(issue("E_RECORD_COUNT_INVALID", "$.record_count", "record_count must be a non-negative number."));
  }
  if (typeof payload.max_records !== "number" || payload.max_records < 0) {
    issues.push(issue("E_MAX_RECORDS_INVALID", "$.max_records", "max_records must be a non-negative number."));
  }
  if (!isRecord(payload.status_breakdown)) {
    issues.push(issue("E_STATUS_BREAKDOWN_INVALID", "$.status_breakdown", "status_breakdown must be an object."));
  }
  if (!isRecord(payload.final_action_breakdown)) {
    issues.push(issue("E_FINAL_ACTION_BREAKDOWN_INVALID", "$.final_action_breakdown", "final_action_breakdown must be an object."));
  }

  issues.push(...scanForbiddenFields(payload));
  return { ok: issues.length === 0, issues };
}

export function createMicroResponseDebugSnapshotSinkSummaryDiagnostics(
  input: MicroResponseDebugSnapshotSinkSummarySourceInput = {},
): MicroResponseDebugSnapshotSinkSummaryDiagnosticsResult {
  const summary = formatMicroResponseDebugSnapshotSinkSummary(input);
  if (!summary.available) {
    return result(true, "absent", null);
  }

  const validation = validateMicroResponseDebugSnapshotSinkSummaryPayload(summary);
  if (!validation.ok) {
    return result(false, "rejected", null, validation.issues);
  }

  const diagnosticsInput = {
    [MICRO_RESPONSE_DEBUG_SNAPSHOT_SINK_SUMMARY_DIAGNOSTICS_NAMESPACE]: summary,
  };
  const sanitized = sanitizeDebugSnapshotDiagnostics(diagnosticsInput);
  if (!sanitized.ok || sanitized.diagnostics === undefined) {
    return result(
      false,
      "rejected",
      null,
      sanitized.issues.map(debugIssueToSourceIssue),
    );
  }
  return result(true, "attached", sanitized.diagnostics);
}

export function createMicroResponseDebugSnapshotSinkSummarySource(
  options: MicroResponseDebugSnapshotSinkSummarySourceOptions = {},
): MicroResponseDebugSnapshotSinkSummarySource {
  return {
    version: MICRO_RESPONSE_DEBUG_SNAPSHOT_SINK_SUMMARY_SOURCE_VERSION,
    source_type: "micro_response_debug_snapshot_sink_summary_source",
    read(input: MicroResponseDebugSnapshotSinkSummarySourceInput = {}): MicroResponseDebugSnapshotSinkSummaryPayload {
      return formatMicroResponseDebugSnapshotSinkSummary({
        sink: input.sink,
        env: input.env ?? options.env,
      });
    },
    createDiagnostics(
      input: MicroResponseDebugSnapshotSinkSummarySourceInput = {},
    ): MicroResponseDebugSnapshotSinkSummaryDiagnosticsResult {
      return createMicroResponseDebugSnapshotSinkSummaryDiagnostics({
        sink: input.sink,
        env: input.env ?? options.env,
      });
    },
  };
}
