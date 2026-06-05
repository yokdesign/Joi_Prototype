export const MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_VERSION =
  "micro-response-runtime-dry-run-result-sink-v1" as const;

export const MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_RECORD_VERSION =
  "micro-response-runtime-dry-run-result-record-v1" as const;

export const MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENV_GATE =
  "JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENABLED" as const;

export const MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_DEFAULT_MAX_RECORDS = 64;
export const MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_HARD_MAX_RECORDS = 512;

export type MicroResponseRuntimeDryRunResultSinkStatus =
  | "recorded"
  | "disabled"
  | "rejected"
  | "cleared";

export interface MicroResponseRuntimeDryRunResultSinkGate {
  readonly env_var: typeof MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENV_GATE;
  readonly enabled: boolean;
}

export interface MicroResponseRuntimeDryRunResultSinkIssue {
  readonly code: string;
  readonly path: string;
  readonly message: string;
}

export interface MicroResponseRuntimeDryRunResultSinkValidationResult {
  readonly ok: boolean;
  readonly errors: readonly MicroResponseRuntimeDryRunResultSinkIssue[];
  readonly warnings: readonly MicroResponseRuntimeDryRunResultSinkIssue[];
}

export interface MicroResponseRuntimeDryRunResultGateStateSummary {
  readonly opportunity_enabled: boolean | null;
  readonly scheduler_enabled: boolean | null;
  readonly metrics_enabled: boolean | null;
  readonly result_sink_enabled: boolean | null;
}

export interface MicroResponseRuntimeDryRunResultMetricsSummary {
  readonly trace_count: number | null;
  readonly dry_run_total: number | null;
  readonly validation_ok: boolean | null;
  readonly redaction_status: string | null;
  readonly runtime_effect_count: number;
  readonly playback_started_count: number;
  readonly client_event_emitted_count: number;
}

export interface MicroResponseRuntimeDryRunResultEvidenceSummary {
  readonly trace_id: string | null;
  readonly final_action: string | null;
  readonly step_count: number | null;
  readonly redacted: boolean | null;
  readonly validation_ok: boolean | null;
}

export interface MicroResponseRuntimeDryRunResultRecord {
  readonly version: typeof MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_RECORD_VERSION;
  readonly record_type: "micro_response_runtime_dry_run_result_record";
  readonly record_id: string;
  readonly created_at_ms: number;
  readonly source: string;
  readonly request_id: string | null;
  readonly session_id: string | null;
  readonly turn_id: string | null;
  readonly status: string;
  readonly final_action: string | null;
  readonly reason: string | null;
  readonly selected_asset_id: string | null;
  readonly selected_category: string | null;
  readonly selected_text_label: string | null;
  readonly gate_state: MicroResponseRuntimeDryRunResultGateStateSummary;
  readonly metrics_summary: MicroResponseRuntimeDryRunResultMetricsSummary;
  readonly evidence_summary: MicroResponseRuntimeDryRunResultEvidenceSummary;
  readonly validation_status: {
    readonly ok: boolean;
    readonly error_count: number;
    readonly warning_count: number;
  };
  readonly redaction: {
    readonly redacted: true;
    readonly strategy: "metadata_allowlist_only";
    readonly payload_omitted: true;
    readonly transcript_omitted: true;
    readonly audio_omitted: true;
    readonly path_omitted: true;
    readonly client_server_payload_omitted: true;
    readonly session_payload_omitted: true;
  };
  readonly dry_run_only: true;
  readonly non_client_visible: true;
  readonly non_session_payload: true;
  readonly runtime_effect: false;
  readonly playback_started: false;
  readonly client_event_emitted: false;
  readonly debug_snapshot_attached: false;
}

export interface MicroResponseRuntimeDryRunResultSinkSummary {
  readonly version: typeof MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_VERSION;
  readonly summary_type: "micro_response_runtime_dry_run_result_sink_summary";
  readonly dry_run_only: true;
  readonly non_client_visible: true;
  readonly non_session_payload: true;
  readonly enabled: boolean;
  readonly record_count: number;
  readonly max_records: number;
  readonly latest_record_id: string | null;
  readonly latest_status: string | null;
  readonly status_breakdown: Readonly<Record<string, number>>;
  readonly final_action_breakdown: Readonly<Record<string, number>>;
  readonly validation_error_count: number;
  readonly runtime_effect: false;
  readonly playback_started: false;
  readonly client_event_emitted: false;
  readonly debug_snapshot_attached: false;
}

export interface MicroResponseRuntimeDryRunResultSinkRecordResult {
  readonly ok: boolean;
  readonly status: MicroResponseRuntimeDryRunResultSinkStatus;
  readonly value: MicroResponseRuntimeDryRunResultRecord | null;
  readonly validation: MicroResponseRuntimeDryRunResultSinkValidationResult;
}

export interface MicroResponseRuntimeDryRunResultSinkOptions {
  readonly maxRecords?: number;
  readonly now?: () => number;
  readonly enabled?: boolean;
}

export interface MicroResponseRuntimeDryRunResultSink {
  readonly version: typeof MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_VERSION;
  readonly sink_type: "micro_response_runtime_dry_run_result_sink";
  readonly dry_run_only: true;
  readonly in_memory_only: true;
  readonly explicit_instance_only: true;
  readonly non_client_visible: true;
  readonly non_session_payload: true;
  readonly runtime_effect: false;
  readonly playback_started: false;
  readonly client_event_emitted: false;
  readonly debug_snapshot_attached: false;
  readonly enabled: boolean;
  readonly max_records: number;
  record(input: unknown): MicroResponseRuntimeDryRunResultSinkRecordResult;
  latest(): MicroResponseRuntimeDryRunResultRecord | null;
  list(): readonly MicroResponseRuntimeDryRunResultRecord[];
  clear(): MicroResponseRuntimeDryRunResultSinkRecordResult;
  summary(): MicroResponseRuntimeDryRunResultSinkSummary;
}

interface SanitizerOptions {
  readonly createdAtMs?: number;
  readonly sequence?: number;
}

const OPC_LOCAL_PATH_MARKER = ["/data", "joi-voice-lab"].join("/");

const FORBIDDEN_EXACT_KEYS = new Set([
  "rawTranscript",
  "raw_transcript",
  "transcript",
  "rawUserTranscript",
  "raw_user_transcript",
  "rawUserText",
  "raw_user_text",
  "userText",
  "user_text",
  "rawAssistantText",
  "raw_assistant_text",
  "assistantText",
  "assistant_text",
  "persistentTranscript",
  "persistent_transcript",
  "rawAudio",
  "raw_audio",
  "audio",
  "audioBytes",
  "audio_bytes",
  "audioBase64",
  "audio_base64",
  "base64Audio",
  "base64_audio",
  "audioPath",
  "audio_path",
  "audioFile",
  "audio_file",
  "audioUrl",
  "audio_url",
  "wav",
  "mp3",
  "filePath",
  "file_path",
  "path",
  "localPath",
  "local_path",
  "opcPath",
  "opc_path",
  "clientMessage",
  "client_message",
  "serverMessage",
  "server_message",
  "debugSnapshot",
  "debug_snapshot",
  "sessionPayload",
  "session_payload",
  "payload",
  "messages",
  "message",
  "text",
  "rawText",
  "raw_text",
  "prompt",
  "promptText",
  "prompt_text",
  "promptWav",
  "prompt_wav",
  "referenceAudio",
  "reference_audio",
  "referenceWav",
  "reference_wav",
  "providerPayload",
  "provider_payload",
  "providerRawRequest",
  "provider_raw_request",
  "providerRawResponse",
  "provider_raw_response",
  "privateMemory",
  "private_memory",
  "profileText",
  "profile_text",
  "personalityProfile",
  "personality_profile",
]);

const TRUE_SIDE_EFFECT_KEYS = new Set([
  "runtime_effect",
  "runtimeEffect",
  "playback_started",
  "playbackStarted",
  "client_event_emitted",
  "clientEventEmitted",
  "debug_snapshot_attached",
  "debugSnapshotAttached",
  "websocket_emitted",
  "webSocketEmitted",
  "client_event_sent",
  "clientEventSent",
  "endpoint_called",
  "endpointCalled",
  "provider_called",
  "providerCalled",
  "tts_called",
  "ttsCalled",
  "audio_generated",
  "audioGenerated",
]);

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function issue(
  code: string,
  path: string,
  message: string,
): MicroResponseRuntimeDryRunResultSinkIssue {
  return { code, path, message };
}

function validation(
  errors: readonly MicroResponseRuntimeDryRunResultSinkIssue[] = [],
  warnings: readonly MicroResponseRuntimeDryRunResultSinkIssue[] = [],
): MicroResponseRuntimeDryRunResultSinkValidationResult {
  return { ok: errors.length === 0, errors, warnings };
}

function recordResult(
  ok: boolean,
  status: MicroResponseRuntimeDryRunResultSinkStatus,
  value: MicroResponseRuntimeDryRunResultRecord | null,
  validationResult: MicroResponseRuntimeDryRunResultSinkValidationResult = validation(),
): MicroResponseRuntimeDryRunResultSinkRecordResult {
  return { ok, status, value, validation: validationResult };
}

function collectForbiddenFields(
  value: unknown,
  path = "$",
  seen = new WeakSet<object>(),
): MicroResponseRuntimeDryRunResultSinkIssue[] {
  if (typeof value === "string") {
    if (value.includes(OPC_LOCAL_PATH_MARKER)) {
      return [issue("E_FORBIDDEN_OPC_PATH", path, "OPC-local paths must not enter the result sink.")];
    }
    if (/^data:audio\//i.test(value)) {
      return [issue("E_FORBIDDEN_AUDIO_DATA", path, "Audio data URIs must not enter the result sink.")];
    }
    if (value.length > 240) {
      return [issue("E_FORBIDDEN_LONG_TEXT_VALUE", path, "Long text-like values must not enter the result sink.")];
    }
    return [];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectForbiddenFields(item, `${path}[${index}]`, seen));
  }
  if (!isRecord(value)) {
    return [];
  }
  if (seen.has(value)) {
    return [];
  }
  seen.add(value);

  const errors: MicroResponseRuntimeDryRunResultSinkIssue[] = [];
  for (const [key, nested] of Object.entries(value)) {
    const nestedPath = `${path}.${key}`;
    if (FORBIDDEN_EXACT_KEYS.has(key)) {
      errors.push(issue("E_FORBIDDEN_FIELD_PRESENT", nestedPath, `${key} is outside the dry-run result sink allow-list.`));
    }
    if (TRUE_SIDE_EFFECT_KEYS.has(key) && nested === true) {
      errors.push(issue("E_SIDE_EFFECT_FIELD_TRUE", nestedPath, `${key} must remain false for dry-run result records.`));
    }
    errors.push(...collectForbiddenFields(nested, nestedPath, seen));
  }
  return errors;
}

function numberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function booleanOrNull(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

function safeString(value: unknown, maxLength = 120): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > maxLength) {
    return null;
  }
  if (trimmed.includes(OPC_LOCAL_PATH_MARKER) || /^data:audio\//i.test(trimmed)) {
    return null;
  }
  if (/[\\/]|\.\.(?:$|[\\/])/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function sourceFrom(input: Readonly<Record<string, unknown>>): string {
  return safeString(input.source, 80) ?? "runtime-auto-opportunity-dry-run";
}

function objectAt(input: Readonly<Record<string, unknown>>, key: string): Readonly<Record<string, unknown>> | null {
  const value = input[key];
  return isRecord(value) ? value : null;
}

function nestedRecord(
  value: Readonly<Record<string, unknown>> | null,
  key: string,
): Readonly<Record<string, unknown>> | null {
  if (!value) return null;
  const nested = value[key];
  return isRecord(nested) ? nested : null;
}

function nestedString(
  value: Readonly<Record<string, unknown>> | null,
  key: string,
  maxLength = 120,
): string | null {
  return value ? safeString(value[key], maxLength) : null;
}

function nestedNumber(value: Readonly<Record<string, unknown>> | null, key: string): number | null {
  return value ? numberOrNull(value[key]) : null;
}

function nestedBoolean(value: Readonly<Record<string, unknown>> | null, key: string): boolean | null {
  return value ? booleanOrNull(value[key]) : null;
}

function gateEnabledFrom(value: Readonly<Record<string, unknown>> | null, key: string): boolean | null {
  const nested = nestedRecord(value, key);
  if (nested) {
    return booleanOrNull(nested.enabled);
  }
  return nestedBoolean(value, key);
}

function sanitizeGateState(input: Readonly<Record<string, unknown>>): MicroResponseRuntimeDryRunResultGateStateSummary {
  const gateState = objectAt(input, "gate_state");
  const gates = objectAt(input, "gates");
  return {
    opportunity_enabled:
      gateEnabledFrom(gates, "opportunity") ??
      gateEnabledFrom(gateState, "opportunity") ??
      nestedBoolean(gateState, "opportunity_enabled"),
    scheduler_enabled:
      gateEnabledFrom(gates, "scheduler") ??
      gateEnabledFrom(gateState, "scheduler") ??
      nestedBoolean(gateState, "scheduler_enabled"),
    metrics_enabled:
      gateEnabledFrom(gates, "metrics") ??
      gateEnabledFrom(gateState, "metrics") ??
      nestedBoolean(gateState, "metrics_enabled"),
    result_sink_enabled:
      gateEnabledFrom(gates, "result_sink") ??
      gateEnabledFrom(gateState, "result_sink") ??
      nestedBoolean(gateState, "result_sink_enabled"),
  };
}

function sanitizeMetricsSummary(input: Readonly<Record<string, unknown>>): MicroResponseRuntimeDryRunResultMetricsSummary {
  const metricsSummary =
    objectAt(input, "metrics_summary") ??
    nestedRecord(objectAt(input, "metrics_record_result"), "summary");
  return {
    trace_count: nestedNumber(metricsSummary, "trace_count"),
    dry_run_total: nestedNumber(metricsSummary, "dry_run_total"),
    validation_ok: nestedBoolean(metricsSummary, "validation_ok"),
    redaction_status: nestedString(metricsSummary, "redaction_status", 80),
    runtime_effect_count: nestedNumber(metricsSummary, "runtime_effect_count") ?? 0,
    playback_started_count: nestedNumber(metricsSummary, "playback_started_count") ?? 0,
    client_event_emitted_count: nestedNumber(metricsSummary, "client_event_emitted_count") ?? 0,
  };
}

function traceSummaryFrom(input: Readonly<Record<string, unknown>>): Readonly<Record<string, unknown>> | null {
  return objectAt(input, "trace_summary") ?? nestedRecord(objectAt(input, "bridge_result"), "trace_summary");
}

function evidenceTraceFrom(input: Readonly<Record<string, unknown>>): Readonly<Record<string, unknown>> | null {
  return objectAt(input, "evidence_summary") ?? traceSummaryFrom(input);
}

function sanitizeEvidenceSummary(input: Readonly<Record<string, unknown>>): MicroResponseRuntimeDryRunResultEvidenceSummary {
  const evidence = evidenceTraceFrom(input);
  const validationRecord =
    objectAt(input, "evidence_trace_validation") ??
    nestedRecord(objectAt(input, "bridge_result"), "evidence_trace_validation");
  return {
    trace_id: nestedString(evidence, "trace_id", 120),
    final_action: nestedString(evidence, "final_action", 80),
    step_count: nestedNumber(evidence, "step_count"),
    redacted: nestedBoolean(evidence, "redacted"),
    validation_ok: nestedBoolean(validationRecord, "ok") ?? nestedBoolean(evidence, "validation_ok"),
  };
}

function validationStatusFrom(input: Readonly<Record<string, unknown>>): {
  readonly ok: boolean;
  readonly error_count: number;
  readonly warning_count: number;
} {
  const validationRecord = objectAt(input, "validation");
  const errors = Array.isArray(validationRecord?.errors) ? validationRecord.errors.length : 0;
  const warnings = Array.isArray(validationRecord?.warnings) ? validationRecord.warnings.length : 0;
  return {
    ok: nestedBoolean(validationRecord, "ok") ?? errors === 0,
    error_count: errors,
    warning_count: warnings,
  };
}

function candidateRecordFrom(input: Readonly<Record<string, unknown>>): Readonly<Record<string, unknown>> | null {
  return objectAt(input, "candidate") ?? objectAt(input, "decision") ?? traceSummaryFrom(input);
}

function normalizeMaxRecords(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_DEFAULT_MAX_RECORDS;
  }
  return Math.min(
    MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_HARD_MAX_RECORDS,
    Math.max(1, Math.floor(value)),
  );
}

function addBreakdown(target: Record<string, number>, key: string | null | undefined): void {
  const normalized = key && key.length > 0 ? key : "unknown";
  target[normalized] = (target[normalized] ?? 0) + 1;
}

export function isMicroResponseRuntimeDryRunResultSinkEnabled(
  env: NodeJS.ProcessEnv | Readonly<Record<string, string | undefined | null>> = process.env,
): boolean {
  return env[MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENV_GATE] === "true";
}

export function resolveMicroResponseRuntimeDryRunResultSinkGate(
  env: NodeJS.ProcessEnv | Readonly<Record<string, string | undefined | null>> = process.env,
): MicroResponseRuntimeDryRunResultSinkGate {
  return {
    env_var: MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENV_GATE,
    enabled: isMicroResponseRuntimeDryRunResultSinkEnabled(env),
  };
}

export function validateMicroResponseRuntimeDryRunResultSinkInput(
  input: unknown,
): MicroResponseRuntimeDryRunResultSinkValidationResult {
  if (!isRecord(input)) {
    return validation([
      issue("E_INPUT_NOT_OBJECT", "$", "Dry-run result sink input must be an object."),
    ]);
  }
  return validation(collectForbiddenFields(input));
}

export function sanitizeMicroResponseRuntimeDryRunResult(
  input: unknown,
  options: SanitizerOptions = {},
): MicroResponseRuntimeDryRunResultRecord | null {
  const inputValidation = validateMicroResponseRuntimeDryRunResultSinkInput(input);
  if (!inputValidation.ok || !isRecord(input)) {
    return null;
  }

  const createdAtMs = options.createdAtMs ?? numberOrNull(input.created_at_ms) ?? 0;
  const source = sourceFrom(input);
  const candidate = candidateRecordFrom(input);
  const evidence = evidenceTraceFrom(input);
  const status = safeString(input.status, 100) ?? safeString(input.reason, 100) ?? "recorded";
  const finalAction =
    safeString(input.final_action, 80) ??
    nestedString(evidence, "final_action", 80);
  const reason =
    safeString(input.reason, 120) ??
    nestedString(evidence, "main_blocking_reason", 120) ??
    nestedString(evidence, "reason", 120);
  const selectedAssetId =
    safeString(input.selected_asset_id, 120) ??
    nestedString(candidate, "selected_asset_id", 120) ??
    nestedString(candidate, "asset_id", 120);
  const selectedTextLabel =
    safeString(input.selected_text_label, 80) ??
    nestedString(candidate, "selected_text_label", 80) ??
    nestedString(candidate, "text_label", 80);
  const recordId =
    safeString(input.record_id, 120) ??
    [
      "micro_response_dry_run_result",
      createdAtMs,
      options.sequence ?? 0,
    ].join(":");

  return {
    version: MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_RECORD_VERSION,
    record_type: "micro_response_runtime_dry_run_result_record",
    record_id: recordId,
    created_at_ms: createdAtMs,
    source,
    request_id: safeString(input.request_id, 120),
    session_id: safeString(input.session_id, 120) ?? safeString(input.sessionId, 120),
    turn_id: safeString(input.turn_id, 120) ?? safeString(input.turnId, 120),
    status,
    final_action: finalAction,
    reason,
    selected_asset_id: selectedAssetId,
    selected_category:
      safeString(input.selected_category, 80) ??
      nestedString(candidate, "selected_category", 80) ??
      nestedString(candidate, "category", 80),
    selected_text_label: selectedTextLabel,
    gate_state: sanitizeGateState(input),
    metrics_summary: sanitizeMetricsSummary(input),
    evidence_summary: sanitizeEvidenceSummary(input),
    validation_status: validationStatusFrom(input),
    redaction: {
      redacted: true,
      strategy: "metadata_allowlist_only",
      payload_omitted: true,
      transcript_omitted: true,
      audio_omitted: true,
      path_omitted: true,
      client_server_payload_omitted: true,
      session_payload_omitted: true,
    },
    dry_run_only: true,
    non_client_visible: true,
    non_session_payload: true,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    debug_snapshot_attached: false,
  };
}

function summaryFor(
  records: readonly MicroResponseRuntimeDryRunResultRecord[],
  enabled: boolean,
  maxRecords: number,
): MicroResponseRuntimeDryRunResultSinkSummary {
  const statusBreakdown: Record<string, number> = {};
  const finalActionBreakdown: Record<string, number> = {};
  let validationErrorCount = 0;
  for (const record of records) {
    addBreakdown(statusBreakdown, record.status);
    addBreakdown(finalActionBreakdown, record.final_action);
    validationErrorCount += record.validation_status.error_count;
  }
  const latest = records.at(-1) ?? null;
  return {
    version: MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_VERSION,
    summary_type: "micro_response_runtime_dry_run_result_sink_summary",
    dry_run_only: true,
    non_client_visible: true,
    non_session_payload: true,
    enabled,
    record_count: records.length,
    max_records: maxRecords,
    latest_record_id: latest?.record_id ?? null,
    latest_status: latest?.status ?? null,
    status_breakdown: statusBreakdown,
    final_action_breakdown: finalActionBreakdown,
    validation_error_count: validationErrorCount,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    debug_snapshot_attached: false,
  };
}

export function formatMicroResponseRuntimeDryRunResultSinkSummary(
  sink: MicroResponseRuntimeDryRunResultSink,
): MicroResponseRuntimeDryRunResultSinkSummary {
  return sink.summary();
}

export function createMicroResponseRuntimeDryRunResultSink(
  options: MicroResponseRuntimeDryRunResultSinkOptions = {},
): MicroResponseRuntimeDryRunResultSink {
  const maxRecords = normalizeMaxRecords(options.maxRecords);
  const now = options.now ?? Date.now;
  const enabled = options.enabled ?? true;
  const records: MicroResponseRuntimeDryRunResultRecord[] = [];
  let sequence = 0;

  return {
    version: MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_VERSION,
    sink_type: "micro_response_runtime_dry_run_result_sink",
    dry_run_only: true,
    in_memory_only: true,
    explicit_instance_only: true,
    non_client_visible: true,
    non_session_payload: true,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    debug_snapshot_attached: false,
    enabled,
    max_records: maxRecords,
    record(input: unknown): MicroResponseRuntimeDryRunResultSinkRecordResult {
      if (!enabled) {
        return recordResult(false, "disabled", null);
      }
      const inputValidation = validateMicroResponseRuntimeDryRunResultSinkInput(input);
      const sanitized = sanitizeMicroResponseRuntimeDryRunResult(input, {
        createdAtMs: now(),
        sequence: sequence + 1,
      });
      if (!sanitized) {
        return recordResult(false, "rejected", null, inputValidation);
      }
      sequence += 1;
      records.push(sanitized);
      while (records.length > maxRecords) {
        records.shift();
      }
      return recordResult(true, "recorded", sanitized, inputValidation);
    },
    latest(): MicroResponseRuntimeDryRunResultRecord | null {
      return records.at(-1) ?? null;
    },
    list(): readonly MicroResponseRuntimeDryRunResultRecord[] {
      return records.slice();
    },
    clear(): MicroResponseRuntimeDryRunResultSinkRecordResult {
      records.splice(0, records.length);
      return recordResult(true, "cleared", null);
    },
    summary(): MicroResponseRuntimeDryRunResultSinkSummary {
      return summaryFor(records, enabled, maxRecords);
    },
  };
}

export function createMicroResponseRuntimeDryRunResultSinkNoop(): MicroResponseRuntimeDryRunResultSink {
  const records: readonly MicroResponseRuntimeDryRunResultRecord[] = [];
  return {
    version: MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_VERSION,
    sink_type: "micro_response_runtime_dry_run_result_sink",
    dry_run_only: true,
    in_memory_only: true,
    explicit_instance_only: true,
    non_client_visible: true,
    non_session_payload: true,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    debug_snapshot_attached: false,
    enabled: false,
    max_records: 0,
    record(): MicroResponseRuntimeDryRunResultSinkRecordResult {
      return recordResult(false, "disabled", null);
    },
    latest(): MicroResponseRuntimeDryRunResultRecord | null {
      return null;
    },
    list(): readonly MicroResponseRuntimeDryRunResultRecord[] {
      return records;
    },
    clear(): MicroResponseRuntimeDryRunResultSinkRecordResult {
      return recordResult(true, "cleared", null);
    },
    summary(): MicroResponseRuntimeDryRunResultSinkSummary {
      return summaryFor(records, false, 0);
    },
  };
}
