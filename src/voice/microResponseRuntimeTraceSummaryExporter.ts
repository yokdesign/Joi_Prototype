import {
  summarizeMicroResponseDryRunMetrics,
  validateMicroResponseTraceMetricsSnapshot,
} from "./microResponseTraceMetricsCollector.js";
import type {
  MicroResponseTraceMetricsCollector,
  MicroResponseTraceMetricsCounter,
  MicroResponseTraceMetricsReasonBreakdown,
  MicroResponseTraceMetricsRedactionStatus,
  MicroResponseTraceMetricsSnapshot,
  MicroResponseTraceMetricsSummary,
  MicroResponseTraceMetricsValidationIssue,
} from "./microResponseTraceMetricsCollector.js";

export const MICRO_RESPONSE_RUNTIME_TRACE_SUMMARY_EXPORT_VERSION =
  "micro-response-runtime-trace-summary-export-v1" as const;

export type MicroResponseRuntimeTraceSummaryExportSource = "runtime_export";

export type MicroResponseRuntimeTraceSummaryExportRedactionStatus =
  | MicroResponseTraceMetricsRedactionStatus
  | "runtime_export_summary_only";

export type MicroResponseRuntimeTraceSummaryExportInput =
  | MicroResponseTraceMetricsCollector
  | MicroResponseTraceMetricsSnapshot
  | MicroResponseTraceMetricsSummary;

export interface MicroResponseRuntimeTraceSummaryExportOptions {
  readonly source_label?: string;
  readonly updated_at?: string;
  readonly now?: () => Date | string;
}

export interface MicroResponseRuntimeTraceSummaryExportValidationIssue {
  readonly code: string;
  readonly path: string;
  readonly message: string;
}

export interface MicroResponseRuntimeTraceSummaryExportValidationResult {
  readonly ok: boolean;
  readonly errors: readonly MicroResponseRuntimeTraceSummaryExportValidationIssue[];
  readonly warnings: readonly MicroResponseRuntimeTraceSummaryExportValidationIssue[];
}

export interface MicroResponseRuntimeTraceSummaryExportValidationSummary {
  readonly ok: boolean;
  readonly error_count: number;
  readonly warning_count: number;
}

export interface MicroResponseRuntimeTraceSummaryExport {
  readonly summary_version: typeof MICRO_RESPONSE_RUNTIME_TRACE_SUMMARY_EXPORT_VERSION;
  readonly export_type: "micro_response_runtime_trace_summary_export";
  readonly debug_summary_type: "micro_response_trace_metrics_debug_summary";
  readonly source: MicroResponseRuntimeTraceSummaryExportSource;
  readonly source_label: string;
  readonly dry_run_only: true;
  readonly no_audio_playback: true;
  readonly observer_safe: true;
  readonly runtime_effect: false;
  readonly playback_started: false;
  readonly client_event_emitted: false;
  readonly trace_count: number;
  readonly updated_at: string;
  readonly redaction_status: MicroResponseRuntimeTraceSummaryExportRedactionStatus;
  readonly validation: MicroResponseRuntimeTraceSummaryExportValidationSummary;
  readonly counters: MicroResponseTraceMetricsCounter;
  readonly dry_run_total: number;
  readonly would_allow_count: number;
  readonly would_suppress_count: number;
  readonly would_delay_count: number;
  readonly blocked_by_gate_count: number;
  readonly no_candidate_count: number;
  readonly suppress_by_user_speaking_count: number;
  readonly suppress_by_main_voice_active_count: number;
  readonly suppress_by_self_echo_risk_count: number;
  readonly suppress_by_vad_risk_count: number;
  readonly caution_asset_suppressed_count: number;
  readonly trace_validation_error_count: number;
  readonly provider_no_candidate_count: number;
  readonly mixer_suppressed_count: number;
  readonly no_self_trigger_suppressed_count: number;
  readonly runtime_effect_count: number;
  readonly playback_started_count: number;
  readonly client_event_emitted_count: number;
  readonly final_action_breakdown: MicroResponseTraceMetricsReasonBreakdown;
  readonly reason_breakdown: MicroResponseTraceMetricsReasonBreakdown;
  readonly telemetry_label_breakdown: MicroResponseTraceMetricsReasonBreakdown;
  readonly selected_category_breakdown: MicroResponseTraceMetricsReasonBreakdown;
  readonly selected_asset_id_breakdown: MicroResponseTraceMetricsReasonBreakdown;
  readonly suppression_reason_breakdown: MicroResponseTraceMetricsReasonBreakdown;
  readonly display_labels: readonly [
    "Dry-run only",
    "No audio playback",
    "Runtime effect: false",
    "Client event emitted: false",
    "source: runtime_export",
  ];
  readonly note: "dry_run_runtime_export_only_no_runtime_or_client_event";
}

export interface MicroResponseRuntimeTraceSummaryDebugPayload extends MicroResponseRuntimeTraceSummaryExport {
  readonly validation: MicroResponseRuntimeTraceSummaryExportValidationSummary;
  readonly safety_warning: string | null;
}

export interface MicroResponseRuntimeTraceSummaryExporter {
  readonly version: typeof MICRO_RESPONSE_RUNTIME_TRACE_SUMMARY_EXPORT_VERSION;
  readonly source: MicroResponseRuntimeTraceSummaryExportSource;
  readonly source_label: string;
  exportSummary(input: MicroResponseRuntimeTraceSummaryExportInput): MicroResponseRuntimeTraceSummaryExport;
  createEmptySummary(options?: MicroResponseRuntimeTraceSummaryExportOptions): MicroResponseRuntimeTraceSummaryExport;
  validate(summary: unknown): MicroResponseRuntimeTraceSummaryExportValidationResult;
  formatForDebug(summary: MicroResponseRuntimeTraceSummaryExport): MicroResponseRuntimeTraceSummaryDebugPayload;
}

type CounterKey = keyof MicroResponseTraceMetricsCounter;

const SOURCE: MicroResponseRuntimeTraceSummaryExportSource = "runtime_export";
const DEFAULT_SOURCE_LABEL = "Runtime export";
const OPC_PATH_PREFIX = ["/data", "joi-voice-lab"].join("/");
const DISPLAY_LABELS: MicroResponseRuntimeTraceSummaryExport["display_labels"] = [
  "Dry-run only",
  "No audio playback",
  "Runtime effect: false",
  "Client event emitted: false",
  "source: runtime_export",
];

const REQUIRED_COUNTER_KEYS: readonly CounterKey[] = [
  "dry_run_total",
  "would_allow_count",
  "would_suppress_count",
  "would_delay_count",
  "blocked_by_gate_count",
  "no_candidate_count",
  "suppress_by_user_speaking_count",
  "suppress_by_main_voice_active_count",
  "suppress_by_self_echo_risk_count",
  "suppress_by_vad_risk_count",
  "caution_asset_suppressed_count",
  "trace_validation_error_count",
  "provider_no_candidate_count",
  "mixer_suppressed_count",
  "no_self_trigger_suppressed_count",
  "runtime_effect_count",
  "playback_started_count",
  "client_event_emitted_count",
];

const SIDE_EFFECT_COUNTER_KEYS: readonly CounterKey[] = [
  "runtime_effect_count",
  "playback_started_count",
  "client_event_emitted_count",
];

const BREAKDOWN_FIELDS: readonly (keyof Pick<
  MicroResponseRuntimeTraceSummaryExport,
  | "final_action_breakdown"
  | "reason_breakdown"
  | "telemetry_label_breakdown"
  | "selected_category_breakdown"
  | "selected_asset_id_breakdown"
  | "suppression_reason_breakdown"
>)[] = [
  "final_action_breakdown",
  "reason_breakdown",
  "telemetry_label_breakdown",
  "selected_category_breakdown",
  "selected_asset_id_breakdown",
  "suppression_reason_breakdown",
];

const FORBIDDEN_EXACT_KEYS = new Set([
  "raw_transcript",
  "transcript",
  "raw_user_text",
  "raw_text",
  "audio_base64",
  "base64_audio",
  "raw_audio",
  "audio_bytes",
  "local_audio_path",
  "audio_path",
  "audio_file",
  "opc_path",
  "prompt_wav",
  "reference_audio",
  "source_wav",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCollector(value: unknown): value is MicroResponseTraceMetricsCollector {
  return isRecord(value) && value.collector_type === "micro_response_trace_metrics_collector" && Array.isArray(value.records);
}

function isMetricsSnapshot(value: unknown): value is MicroResponseTraceMetricsSnapshot | MicroResponseTraceMetricsSummary {
  return isRecord(value) && value.snapshot_type === "micro_response_trace_metrics_snapshot" && isRecord(value.counters);
}

function issue(
  code: string,
  path: string,
  message: string,
): MicroResponseRuntimeTraceSummaryExportValidationIssue {
  return { code, path, message };
}

function metricsIssueToExportIssue(
  item: MicroResponseTraceMetricsValidationIssue,
): MicroResponseRuntimeTraceSummaryExportValidationIssue {
  return {
    code: item.code,
    path: item.path,
    message: item.message,
  };
}

function uniqueIssues(
  issues: readonly MicroResponseRuntimeTraceSummaryExportValidationIssue[],
): readonly MicroResponseRuntimeTraceSummaryExportValidationIssue[] {
  const seen = new Set<string>();
  const result: MicroResponseRuntimeTraceSummaryExportValidationIssue[] = [];
  for (const item of issues) {
    const key = `${item.code}\u0000${item.path}\u0000${item.message}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(item);
  }
  return result;
}

function cloneCounters(counters: MicroResponseTraceMetricsCounter): MicroResponseTraceMetricsCounter {
  const result: Record<CounterKey, number> = {} as Record<CounterKey, number>;
  for (const key of REQUIRED_COUNTER_KEYS) {
    result[key] = Number.isFinite(counters[key]) ? counters[key] : 0;
  }
  return result;
}

function cloneBreakdown(value: MicroResponseTraceMetricsReasonBreakdown): MicroResponseTraceMetricsReasonBreakdown {
  return { ...value };
}

function sanitizeBreakdown(value: MicroResponseTraceMetricsReasonBreakdown): MicroResponseTraceMetricsReasonBreakdown {
  const result: Record<string, number> = {};
  for (const [key, count] of Object.entries(value)) {
    const safeKey = sanitizeText(key, "[redacted]");
    result[safeKey] = (result[safeKey] ?? 0) + (Number.isFinite(count) && count > 0 ? count : 0);
  }
  return result;
}

function numberValue(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function nonNegativeNumber(value: unknown): boolean {
  const number = numberValue(value);
  return number !== null && number >= 0;
}

function containsForbiddenRuntimeWording(value: string): boolean {
  const lower = value.toLowerCase();
  return [
    ["pl", "ayed"].join(""),
    ["sp", "oken"].join(""),
    ["sent", " to ", "client"].join(""),
    ["user", " heard"].join(""),
    ["triggered", " audio"].join(""),
    ["response", " was ", "played"].join(""),
  ].some((word) => lower.includes(word));
}

function sanitizeText(value: unknown, fallback: string): string {
  const text = typeof value === "string" && value.length > 0 ? value : fallback;
  if (text.includes(OPC_PATH_PREFIX) || containsForbiddenRuntimeWording(text)) {
    return "[redacted]";
  }
  if (text.length > 96) {
    return `${text.slice(0, 93)}...`;
  }
  return text;
}

function updatedAtFor(options: MicroResponseRuntimeTraceSummaryExportOptions): string {
  if (options.updated_at) {
    return options.updated_at;
  }
  const now = options.now?.();
  if (now instanceof Date) {
    return now.toISOString();
  }
  if (typeof now === "string" && now.length > 0) {
    return now;
  }
  return new Date().toISOString();
}

function sourceLabelFor(options: MicroResponseRuntimeTraceSummaryExportOptions): string {
  return sanitizeText(options.source_label, DEFAULT_SOURCE_LABEL);
}

function inputToMetricsSummary(
  input: MicroResponseRuntimeTraceSummaryExportInput,
): MicroResponseTraceMetricsSnapshot | MicroResponseTraceMetricsSummary {
  if (isCollector(input)) {
    return summarizeMicroResponseDryRunMetrics(input);
  }
  if (isMetricsSnapshot(input)) {
    return input;
  }
  throw new TypeError("Runtime trace summary exporter only accepts an 08Q collector or metrics snapshot.");
}

function validationSummaryFor(
  metrics: MicroResponseTraceMetricsSnapshot | MicroResponseTraceMetricsSummary,
): MicroResponseRuntimeTraceSummaryExportValidationSummary {
  const snapshotValidation = validateMicroResponseTraceMetricsSnapshot(metrics);
  const errors = uniqueIssues([
    ...metrics.validation.errors.map(metricsIssueToExportIssue),
    ...snapshotValidation.errors.map(metricsIssueToExportIssue),
  ]);
  const warnings = uniqueIssues([
    ...metrics.validation.warnings.map(metricsIssueToExportIssue),
    ...snapshotValidation.warnings.map(metricsIssueToExportIssue),
  ]);
  return {
    ok: errors.length === 0,
    error_count: errors.length,
    warning_count: warnings.length,
  };
}

function buildExport(
  metrics: MicroResponseTraceMetricsSnapshot | MicroResponseTraceMetricsSummary,
  options: MicroResponseRuntimeTraceSummaryExportOptions,
): MicroResponseRuntimeTraceSummaryExport {
  const counters = cloneCounters(metrics.counters);
  return {
    summary_version: MICRO_RESPONSE_RUNTIME_TRACE_SUMMARY_EXPORT_VERSION,
    export_type: "micro_response_runtime_trace_summary_export",
    debug_summary_type: "micro_response_trace_metrics_debug_summary",
    source: SOURCE,
    source_label: sourceLabelFor(options),
    dry_run_only: true,
    no_audio_playback: true,
    observer_safe: true,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    trace_count: metrics.trace_count,
    updated_at: updatedAtFor(options),
    redaction_status: metrics.redaction_status,
    validation: validationSummaryFor(metrics),
    counters,
    dry_run_total: counters.dry_run_total,
    would_allow_count: counters.would_allow_count,
    would_suppress_count: counters.would_suppress_count,
    would_delay_count: counters.would_delay_count,
    blocked_by_gate_count: counters.blocked_by_gate_count,
    no_candidate_count: counters.no_candidate_count,
    suppress_by_user_speaking_count: counters.suppress_by_user_speaking_count,
    suppress_by_main_voice_active_count: counters.suppress_by_main_voice_active_count,
    suppress_by_self_echo_risk_count: counters.suppress_by_self_echo_risk_count,
    suppress_by_vad_risk_count: counters.suppress_by_vad_risk_count,
    caution_asset_suppressed_count: counters.caution_asset_suppressed_count,
    trace_validation_error_count: counters.trace_validation_error_count,
    provider_no_candidate_count: counters.provider_no_candidate_count,
    mixer_suppressed_count: counters.mixer_suppressed_count,
    no_self_trigger_suppressed_count: counters.no_self_trigger_suppressed_count,
    runtime_effect_count: counters.runtime_effect_count,
    playback_started_count: counters.playback_started_count,
    client_event_emitted_count: counters.client_event_emitted_count,
    final_action_breakdown: cloneBreakdown(metrics.final_action_breakdown),
    reason_breakdown: cloneBreakdown(metrics.reason_breakdown),
    telemetry_label_breakdown: cloneBreakdown(metrics.telemetry_label_breakdown),
    selected_category_breakdown: cloneBreakdown(metrics.selected_category_breakdown),
    selected_asset_id_breakdown: cloneBreakdown(metrics.selected_asset_id_breakdown),
    suppression_reason_breakdown: cloneBreakdown(metrics.suppression_reason_breakdown),
    display_labels: DISPLAY_LABELS,
    note: "dry_run_runtime_export_only_no_runtime_or_client_event",
  };
}

function scanForbiddenFields(value: unknown, path = "$", key = "", depth = 0): MicroResponseRuntimeTraceSummaryExportValidationIssue[] {
  const issues: MicroResponseRuntimeTraceSummaryExportValidationIssue[] = [];
  const normalizedKey = key.toLowerCase();
  if (normalizedKey) {
    if (FORBIDDEN_EXACT_KEYS.has(normalizedKey)) {
      issues.push(issue("E_FORBIDDEN_FIELD_PRESENT", path, "Runtime export summary must not contain raw transcript, audio, reference, or local path fields."));
    }
    if (normalizedKey.includes("transcript") && !normalizedKey.endsWith("_hash") && !normalizedKey.endsWith("_length")) {
      issues.push(issue("E_RAW_TRANSCRIPT_FIELD_PRESENT", path, "Runtime export summary must not contain raw transcript fields."));
    }
    if (key.includes(OPC_PATH_PREFIX)) {
      issues.push(issue("E_OPC_LOCAL_PATH_PRESENT", path, "Runtime export summary must not expose OPC-local paths."));
    }
  }
  if (typeof value === "string") {
    if (value.includes(OPC_PATH_PREFIX)) {
      issues.push(issue("E_OPC_LOCAL_PATH_PRESENT", path, "Runtime export summary must not expose OPC-local paths."));
    }
    if (value.includes("prompt_wav") || value.includes("reference_audio")) {
      issues.push(issue("E_REFERENCE_AUDIO_REFERENCE_PRESENT", path, "Runtime export summary must not reference prompt_wav or reference audio."));
    }
    if (containsForbiddenRuntimeWording(value)) {
      issues.push(issue("E_PLAYBACK_IMPLYING_WORDING", path, "Runtime export summary wording must not imply audio output happened."));
    }
  }
  if ((!isRecord(value) && !Array.isArray(value)) || depth >= 8) {
    return issues;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      issues.push(...scanForbiddenFields(item, `${path}[${index}]`, String(index), depth + 1));
    });
    return issues;
  }
  for (const [childKey, nestedValue] of Object.entries(value)) {
    issues.push(...scanForbiddenFields(nestedValue, `${path}.${childKey}`, childKey, depth + 1));
  }
  return issues;
}

function validateBreakdown(
  summary: Record<string, unknown>,
  field: string,
): MicroResponseRuntimeTraceSummaryExportValidationIssue[] {
  const value = summary[field];
  if (!isRecord(value)) {
    return [issue("E_BREAKDOWN_MISSING", `$.${field}`, "Runtime export summary must include required breakdown records.")];
  }
  const issues: MicroResponseRuntimeTraceSummaryExportValidationIssue[] = [];
  for (const [key, count] of Object.entries(value)) {
    if (!nonNegativeNumber(count)) {
      issues.push(issue("E_NEGATIVE_BREAKDOWN_COUNT", `$.${field}.${key}`, "Breakdown counts must be non-negative finite numbers."));
    }
  }
  return issues;
}

function safeCounterFrom(summary: Record<string, unknown>, key: CounterKey): number | null {
  const topLevel = numberValue(summary[key]);
  if (topLevel !== null) {
    return topLevel;
  }
  const counters = isRecord(summary.counters) ? summary.counters : null;
  return counters ? numberValue(counters[key]) : null;
}

export function createEmptyMicroResponseRuntimeTraceSummary(
  options: MicroResponseRuntimeTraceSummaryExportOptions = {},
): MicroResponseRuntimeTraceSummaryExport {
  return buildExport(summarizeMicroResponseDryRunMetrics([]), options);
}

export function exportMicroResponseRuntimeTraceSummary(
  input: MicroResponseRuntimeTraceSummaryExportInput,
  options: MicroResponseRuntimeTraceSummaryExportOptions = {},
): MicroResponseRuntimeTraceSummaryExport {
  return buildExport(inputToMetricsSummary(input), options);
}

export function validateMicroResponseRuntimeTraceSummary(
  summary: unknown,
): MicroResponseRuntimeTraceSummaryExportValidationResult {
  if (!isRecord(summary)) {
    return {
      ok: false,
      errors: [issue("E_SUMMARY_NOT_OBJECT", "$", "Runtime export summary must be an object.")],
      warnings: [],
    };
  }
  const errors: MicroResponseRuntimeTraceSummaryExportValidationIssue[] = [];
  const warnings: MicroResponseRuntimeTraceSummaryExportValidationIssue[] = [];

  if (summary.source !== SOURCE) {
    errors.push(issue("E_SOURCE_NOT_RUNTIME_EXPORT", "$.source", "Runtime export summary source must be runtime_export."));
  }
  if (summary.dry_run_only !== true) {
    errors.push(issue("E_DRY_RUN_ONLY_NOT_TRUE", "$.dry_run_only", "Runtime export summary must remain dry-run only."));
  }
  if (summary.runtime_effect !== false) {
    errors.push(issue("E_RUNTIME_EFFECT_NOT_FALSE", "$.runtime_effect", "Runtime export summary must not claim runtime effects."));
  }
  if (summary.playback_started !== false) {
    errors.push(issue("E_PLAYBACK_STARTED_NOT_FALSE", "$.playback_started", "Runtime export summary must not claim audio playback."));
  }
  if (summary.client_event_emitted !== false) {
    errors.push(issue("E_CLIENT_EVENT_EMITTED_NOT_FALSE", "$.client_event_emitted", "Runtime export summary must not claim client events."));
  }
  if (summary.no_audio_playback !== true) {
    errors.push(issue("E_NO_AUDIO_PLAYBACK_NOT_TRUE", "$.no_audio_playback", "Runtime export summary must explicitly state no audio playback."));
  }
  if (summary.observer_safe !== true) {
    errors.push(issue("E_OBSERVER_SAFE_NOT_TRUE", "$.observer_safe", "Runtime export summary must be observer-safe."));
  }
  if (typeof summary.redaction_status !== "string" || summary.redaction_status.length === 0) {
    errors.push(issue("E_REDACTION_STATUS_MISSING", "$.redaction_status", "Runtime export summary must include redaction status."));
  }
  if (!isRecord(summary.counters)) {
    errors.push(issue("E_COUNTERS_MISSING", "$.counters", "Runtime export summary must include counters."));
  }

  for (const key of REQUIRED_COUNTER_KEYS) {
    const nestedValue = isRecord(summary.counters) ? numberValue(summary.counters[key]) : null;
    const topLevelValue = numberValue(summary[key]);
    if (nestedValue === null) {
      errors.push(issue("E_REQUIRED_COUNTER_MISSING", `$.counters.${key}`, "Runtime export summary must include every required counter."));
    } else if (nestedValue < 0) {
      errors.push(issue("E_NEGATIVE_COUNTER", `$.counters.${key}`, "Runtime export counters must be non-negative."));
    }
    if (topLevelValue === null) {
      errors.push(issue("E_REQUIRED_TOP_LEVEL_COUNTER_MISSING", `$.${key}`, "Runtime export summary must expose required counters at top level."));
    } else if (topLevelValue < 0) {
      errors.push(issue("E_NEGATIVE_COUNTER", `$.${key}`, "Runtime export counters must be non-negative."));
    }
    if (nestedValue !== null && topLevelValue !== null && nestedValue !== topLevelValue) {
      warnings.push(issue("W_COUNTER_MISMATCH", `$.${key}`, "Top-level counter should match counters object value."));
    }
  }

  for (const key of SIDE_EFFECT_COUNTER_KEYS) {
    const value = safeCounterFrom(summary, key);
    if (value !== null && value !== 0) {
      errors.push(issue("E_RUNTIME_SIDE_EFFECT_COUNTER_NOT_ZERO", `$.${key}`, "Runtime/client side-effect counters must remain zero."));
    }
  }

  for (const field of BREAKDOWN_FIELDS) {
    errors.push(...validateBreakdown(summary, field));
  }

  const dryRunTotal = safeCounterFrom(summary, "dry_run_total");
  const finalActionBreakdown = isRecord(summary.final_action_breakdown) ? summary.final_action_breakdown : null;
  if (dryRunTotal !== null && finalActionBreakdown) {
    const total = ["would_allow", "would_suppress", "would_delay", "blocked_by_gate", "no_candidate"].reduce(
      (sum, key) => sum + (numberValue(finalActionBreakdown[key]) ?? 0),
      0,
    );
    if (dryRunTotal !== total) {
      warnings.push(issue("W_ACTION_TOTAL_MISMATCH", "$.final_action_breakdown", "dry_run_total should match the sum of final action counts."));
    }
  }

  errors.push(...scanForbiddenFields(summary));
  return {
    ok: errors.length === 0,
    errors: uniqueIssues(errors),
    warnings: uniqueIssues(warnings),
  };
}

export function formatMicroResponseRuntimeTraceSummaryForDebug(
  summary: MicroResponseRuntimeTraceSummaryExport,
): MicroResponseRuntimeTraceSummaryDebugPayload {
  const validation = validateMicroResponseRuntimeTraceSummary(summary);
  const counters = isRecord(summary.counters) ? cloneCounters(summary.counters as unknown as MicroResponseTraceMetricsCounter) : cloneCounters(createEmptyMicroResponseRuntimeTraceSummary().counters);
  const payload: MicroResponseRuntimeTraceSummaryDebugPayload = {
    summary_version: MICRO_RESPONSE_RUNTIME_TRACE_SUMMARY_EXPORT_VERSION,
    export_type: "micro_response_runtime_trace_summary_export",
    debug_summary_type: "micro_response_trace_metrics_debug_summary",
    source: SOURCE,
    source_label: sanitizeText(summary.source_label, DEFAULT_SOURCE_LABEL),
    dry_run_only: true,
    no_audio_playback: true,
    observer_safe: true,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    trace_count: numberValue(summary.trace_count) ?? 0,
    updated_at: sanitizeText(summary.updated_at, "not provided"),
    redaction_status: typeof summary.redaction_status === "string" ? summary.redaction_status : "validation_error",
    validation: {
      ok: validation.ok && summary.validation?.ok !== false,
      error_count: validation.errors.length + (summary.validation?.ok === false ? Math.max(1, summary.validation.error_count) : 0),
      warning_count: validation.warnings.length + (summary.validation?.warning_count ?? 0),
    },
    counters,
    dry_run_total: counters.dry_run_total,
    would_allow_count: counters.would_allow_count,
    would_suppress_count: counters.would_suppress_count,
    would_delay_count: counters.would_delay_count,
    blocked_by_gate_count: counters.blocked_by_gate_count,
    no_candidate_count: counters.no_candidate_count,
    suppress_by_user_speaking_count: counters.suppress_by_user_speaking_count,
    suppress_by_main_voice_active_count: counters.suppress_by_main_voice_active_count,
    suppress_by_self_echo_risk_count: counters.suppress_by_self_echo_risk_count,
    suppress_by_vad_risk_count: counters.suppress_by_vad_risk_count,
    caution_asset_suppressed_count: counters.caution_asset_suppressed_count,
    trace_validation_error_count: counters.trace_validation_error_count,
    provider_no_candidate_count: counters.provider_no_candidate_count,
    mixer_suppressed_count: counters.mixer_suppressed_count,
    no_self_trigger_suppressed_count: counters.no_self_trigger_suppressed_count,
    runtime_effect_count: counters.runtime_effect_count,
    playback_started_count: counters.playback_started_count,
    client_event_emitted_count: counters.client_event_emitted_count,
    final_action_breakdown: sanitizeBreakdown(summary.final_action_breakdown ?? {}),
    reason_breakdown: sanitizeBreakdown(summary.reason_breakdown ?? {}),
    telemetry_label_breakdown: sanitizeBreakdown(summary.telemetry_label_breakdown ?? {}),
    selected_category_breakdown: sanitizeBreakdown(summary.selected_category_breakdown ?? {}),
    selected_asset_id_breakdown: sanitizeBreakdown(summary.selected_asset_id_breakdown ?? {}),
    suppression_reason_breakdown: sanitizeBreakdown(summary.suppression_reason_breakdown ?? {}),
    display_labels: DISPLAY_LABELS,
    note: "dry_run_runtime_export_only_no_runtime_or_client_event",
    safety_warning: validation.ok
      ? null
      : "Dry-run only validation warning: runtime/client/audio side-effect counters must remain zero.",
  };
  return payload;
}

export function createMicroResponseRuntimeTraceSummaryExporter(
  options: MicroResponseRuntimeTraceSummaryExportOptions = {},
): MicroResponseRuntimeTraceSummaryExporter {
  return {
    version: MICRO_RESPONSE_RUNTIME_TRACE_SUMMARY_EXPORT_VERSION,
    source: SOURCE,
    source_label: sourceLabelFor(options),
    exportSummary(input: MicroResponseRuntimeTraceSummaryExportInput): MicroResponseRuntimeTraceSummaryExport {
      return exportMicroResponseRuntimeTraceSummary(input, options);
    },
    createEmptySummary(nextOptions: MicroResponseRuntimeTraceSummaryExportOptions = {}): MicroResponseRuntimeTraceSummaryExport {
      return createEmptyMicroResponseRuntimeTraceSummary({ ...options, ...nextOptions });
    },
    validate(summary: unknown): MicroResponseRuntimeTraceSummaryExportValidationResult {
      return validateMicroResponseRuntimeTraceSummary(summary);
    },
    formatForDebug(summary: MicroResponseRuntimeTraceSummaryExport): MicroResponseRuntimeTraceSummaryDebugPayload {
      return formatMicroResponseRuntimeTraceSummaryForDebug(summary);
    },
  };
}
