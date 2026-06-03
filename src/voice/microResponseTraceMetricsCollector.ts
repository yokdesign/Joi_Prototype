import {
  redactMicroResponseDryRunTrace,
  summarizeMicroResponseDryRunTrace,
  validateMicroResponseDryRunEvidenceTrace,
} from "./microResponseDryRunEvidenceTrace.js";
import type {
  MicroResponseDryRunEvidenceTrace,
  MicroResponseDryRunTraceSummary,
  MicroResponseDryRunTraceValidationIssue,
  MicroResponseDryRunTraceValidationResult,
} from "./microResponseDryRunEvidenceTrace.js";
import type {
  MicroResponseDryRunFinalAction,
  MicroResponseDryRunReason,
} from "./microResponseDryRunScheduler.js";

export const MICRO_RESPONSE_TRACE_METRICS_COLLECTOR_VERSION =
  "micro-response-trace-metrics-collector-v1" as const;

export type MicroResponseTraceMetricsInput =
  | MicroResponseDryRunEvidenceTrace
  | MicroResponseDryRunTraceSummary;

export type MicroResponseTraceMetricsRedactionStatus =
  | "redaction_safe"
  | "summary_only"
  | "validation_error";

export interface MicroResponseTraceMetricsCounter {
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
}

export type MicroResponseTraceMetricsReasonBreakdown = Readonly<Record<string, number>>;

export interface MicroResponseTraceMetricsValidationIssue {
  readonly code: string;
  readonly path: string;
  readonly message: string;
}

export interface MicroResponseTraceMetricsValidationResult {
  readonly ok: boolean;
  readonly errors: readonly MicroResponseTraceMetricsValidationIssue[];
  readonly warnings: readonly MicroResponseTraceMetricsValidationIssue[];
}

export interface MicroResponseTraceMetricsRecord {
  readonly source: "evidence_trace" | "trace_summary";
  readonly trace_id: string | null;
  readonly final_action: MicroResponseDryRunFinalAction;
  readonly reason: MicroResponseDryRunReason | string;
  readonly step_count: number;
  readonly selected_asset_id: string | null;
  readonly selected_category: string | null;
  readonly telemetry_labels: readonly string[];
  readonly suppression_reasons: readonly string[];
  readonly redaction_status: MicroResponseTraceMetricsRedactionStatus;
  readonly validation_errors: readonly MicroResponseTraceMetricsValidationIssue[];
  readonly validation_warnings: readonly MicroResponseTraceMetricsValidationIssue[];
  readonly runtime_effect: boolean;
  readonly playback_started: boolean;
  readonly client_event_emitted: boolean;
}

export interface MicroResponseTraceMetricsSnapshot {
  readonly version: typeof MICRO_RESPONSE_TRACE_METRICS_COLLECTOR_VERSION;
  readonly snapshot_type: "micro_response_trace_metrics_snapshot";
  readonly dry_run_only: true;
  readonly runtime_effect: false;
  readonly playback_started: false;
  readonly client_event_emitted: false;
  readonly trace_count: number;
  readonly counters: MicroResponseTraceMetricsCounter;
  readonly final_action_breakdown: MicroResponseTraceMetricsReasonBreakdown;
  readonly reason_breakdown: MicroResponseTraceMetricsReasonBreakdown;
  readonly telemetry_label_breakdown: MicroResponseTraceMetricsReasonBreakdown;
  readonly selected_category_breakdown: MicroResponseTraceMetricsReasonBreakdown;
  readonly selected_asset_id_breakdown: MicroResponseTraceMetricsReasonBreakdown;
  readonly suppression_reason_breakdown: MicroResponseTraceMetricsReasonBreakdown;
  readonly redaction_status: MicroResponseTraceMetricsRedactionStatus;
  readonly validation: MicroResponseTraceMetricsValidationResult;
}

export interface MicroResponseTraceMetricsSummary extends MicroResponseTraceMetricsSnapshot {
  readonly summary_type: "micro_response_trace_metrics_summary";
}

export interface MicroResponseTraceMetricsCollector {
  readonly version: typeof MICRO_RESPONSE_TRACE_METRICS_COLLECTOR_VERSION;
  readonly collector_type: "micro_response_trace_metrics_collector";
  readonly dry_run_only: true;
  readonly records: MicroResponseTraceMetricsRecord[];
}

export interface MicroResponseTraceMetricsCollectorOptions {
  readonly initial_traces?: readonly MicroResponseTraceMetricsInput[];
}

export interface MicroResponseTraceMetricsRecordOptions {
  readonly source?: "evidence_trace" | "trace_summary";
}

export interface MicroResponseTraceMetricsDebugSummary {
  readonly debug_summary_type: "micro_response_trace_metrics_debug_summary";
  readonly dry_run_only: true;
  readonly runtime_effect: false;
  readonly playback_started: false;
  readonly client_event_emitted: false;
  readonly trace_count: number;
  readonly counters: MicroResponseTraceMetricsCounter;
  readonly final_action_breakdown: MicroResponseTraceMetricsReasonBreakdown;
  readonly reason_breakdown: MicroResponseTraceMetricsReasonBreakdown;
  readonly telemetry_label_breakdown: MicroResponseTraceMetricsReasonBreakdown;
  readonly selected_category_breakdown: MicroResponseTraceMetricsReasonBreakdown;
  readonly selected_asset_id_breakdown: MicroResponseTraceMetricsReasonBreakdown;
  readonly suppression_reason_breakdown: MicroResponseTraceMetricsReasonBreakdown;
  readonly redaction_status: MicroResponseTraceMetricsRedactionStatus;
  readonly validation: {
    readonly ok: boolean;
    readonly error_count: number;
    readonly warning_count: number;
  };
  readonly note: "dry_run_metrics_only_no_runtime_or_client_event";
}

type MutableCounters = { -readonly [K in keyof MicroResponseTraceMetricsCounter]: MicroResponseTraceMetricsCounter[K] };

const AUDIO_PATH_PREFIX = ["/data", "joi-voice-lab"].join("/");
const FORBIDDEN_AUDIO_FIELDS = new Set(["audio_base64", "base64_audio", "raw_audio", "audio_bytes"]);
const FORBIDDEN_LOCAL_PATH_FIELDS = new Set(["local_audio_path", "audio_path", "audio_file", "opc_path"]);
const EFFECT_COUNTERS: readonly (keyof MicroResponseTraceMetricsCounter)[] = [
  "runtime_effect_count",
  "playback_started_count",
  "client_event_emitted_count",
];

function emptyCounters(): MutableCounters {
  return {
    dry_run_total: 0,
    would_allow_count: 0,
    would_suppress_count: 0,
    would_delay_count: 0,
    blocked_by_gate_count: 0,
    no_candidate_count: 0,
    suppress_by_user_speaking_count: 0,
    suppress_by_main_voice_active_count: 0,
    suppress_by_self_echo_risk_count: 0,
    suppress_by_vad_risk_count: 0,
    caution_asset_suppressed_count: 0,
    trace_validation_error_count: 0,
    provider_no_candidate_count: 0,
    mixer_suppressed_count: 0,
    no_self_trigger_suppressed_count: 0,
    runtime_effect_count: 0,
    playback_started_count: 0,
    client_event_emitted_count: 0,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCollector(value: unknown): value is MicroResponseTraceMetricsCollector {
  return isRecord(value) && value.collector_type === "micro_response_trace_metrics_collector" && Array.isArray(value.records);
}

function isEvidenceTrace(value: unknown): value is MicroResponseDryRunEvidenceTrace {
  return isRecord(value) && value.trace_type === "micro_response_dry_run_evidence" && isRecord(value.outcome);
}

function isTraceSummary(value: unknown): value is MicroResponseDryRunTraceSummary {
  return (
    isRecord(value) &&
    typeof value.final_action === "string" &&
    typeof value.step_count === "number" &&
    Array.isArray(value.key_telemetry_labels)
  );
}

function issue(code: string, path: string, message: string): MicroResponseTraceMetricsValidationIssue {
  return { code, path, message };
}

function traceIssueToMetricsIssue(issue: MicroResponseDryRunTraceValidationIssue): MicroResponseTraceMetricsValidationIssue {
  return {
    code: issue.code,
    path: issue.path,
    message: issue.message,
  };
}

function addBreakdown(target: Record<string, number>, key: string | null | undefined): void {
  const normalized = key && key.length > 0 ? key : "unknown";
  target[normalized] = (target[normalized] ?? 0) + 1;
}

function hasLabel(labels: readonly string[], fragment: string): boolean {
  return labels.some((label) => label.includes(fragment));
}

function stringValue(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function booleanValue(value: unknown): boolean {
  return value === true;
}

function collectStepTelemetry(trace: MicroResponseDryRunEvidenceTrace): readonly string[] {
  return trace.steps.flatMap((step) => step.telemetry_labels);
}

function selectedCategoryFromTrace(trace: MicroResponseDryRunEvidenceTrace): string | null {
  for (const step of trace.steps) {
    if (step.step_kind === "provider_candidate_selected" || step.step_kind === "provider_no_candidate") {
      const category = stringValue(step.output_summary.category);
      if (category) {
        return category;
      }
    }
  }
  return null;
}

function suppressionReasonsFromTrace(trace: MicroResponseDryRunEvidenceTrace): readonly string[] {
  if (trace.outcome.final_action === "would_allow") {
    return [];
  }
  const reasons = new Set<string>([trace.outcome.reason]);
  for (const step of trace.steps) {
    if (step.status === "blocked" || step.status === "warning") {
      reasons.add(`${step.step_id}:${step.reason}`);
    }
  }
  return Array.from(reasons);
}

function traceValidationFor(input: MicroResponseDryRunEvidenceTrace): MicroResponseTraceMetricsValidationResult {
  const validation = validateMicroResponseDryRunEvidenceTrace(input);
  return {
    ok: validation.ok,
    errors: validation.errors.map(traceIssueToMetricsIssue),
    warnings: validation.warnings.map(traceIssueToMetricsIssue),
  };
}

function summaryValidationFor(input: MicroResponseDryRunTraceSummary): MicroResponseTraceMetricsValidationResult {
  const errors: MicroResponseTraceMetricsValidationIssue[] = [];
  if (booleanValue((input as unknown as Record<string, unknown>).runtime_effect)) {
    errors.push(issue("E_RUNTIME_EFFECT_NOT_FALSE", "$.runtime_effect", "Trace summary must remain observation-only."));
  }
  if (booleanValue((input as unknown as Record<string, unknown>).playback_started)) {
    errors.push(issue("E_PLAYBACK_STARTED_NOT_FALSE", "$.playback_started", "Trace summary must not claim playback."));
  }
  if (booleanValue((input as unknown as Record<string, unknown>).client_event_emitted)) {
    errors.push(issue("E_CLIENT_EVENT_EMITTED_NOT_FALSE", "$.client_event_emitted", "Trace summary must not claim client events."));
  }
  return { ok: errors.length === 0, errors, warnings: [] };
}

function recordFromEvidenceTrace(input: MicroResponseDryRunEvidenceTrace): MicroResponseTraceMetricsRecord {
  const validation = traceValidationFor(input);
  const redacted = redactMicroResponseDryRunTrace(input);
  const summary = summarizeMicroResponseDryRunTrace(redacted);
  const original = input as unknown as Record<string, unknown>;
  const outcome = isRecord(original.outcome) ? original.outcome : {};
  const telemetryLabels = [
    ...redacted.telemetry_labels,
    ...collectStepTelemetry(redacted),
  ];
  return {
    source: "evidence_trace",
    trace_id: redacted.trace_id,
    final_action: summary.final_action,
    reason: summary.main_blocking_reason ?? redacted.outcome.reason,
    step_count: summary.step_count,
    selected_asset_id: summary.selected_asset_id,
    selected_category: selectedCategoryFromTrace(redacted),
    telemetry_labels: telemetryLabels,
    suppression_reasons: suppressionReasonsFromTrace(redacted),
    redaction_status: validation.ok ? "redaction_safe" : "validation_error",
    validation_errors: validation.errors,
    validation_warnings: validation.warnings,
    runtime_effect: booleanValue(original.runtime_effect) || booleanValue(outcome.runtime_effect),
    playback_started: booleanValue(original.playback_started) || booleanValue(outcome.playback_started),
    client_event_emitted: booleanValue(original.client_event_emitted) || booleanValue(outcome.client_event_emitted),
  };
}

function recordFromTraceSummary(input: MicroResponseDryRunTraceSummary): MicroResponseTraceMetricsRecord {
  const validation = summaryValidationFor(input);
  return {
    source: "trace_summary",
    trace_id: null,
    final_action: input.final_action,
    reason: input.main_blocking_reason ?? "dry_run_allowed",
    step_count: input.step_count,
    selected_asset_id: input.selected_asset_id,
    selected_category: null,
    telemetry_labels: input.key_telemetry_labels,
    suppression_reasons: input.main_blocking_reason ? [input.main_blocking_reason] : [],
    redaction_status: validation.ok ? "summary_only" : "validation_error",
    validation_errors: validation.errors,
    validation_warnings: validation.warnings,
    runtime_effect: booleanValue((input as unknown as Record<string, unknown>).runtime_effect),
    playback_started: booleanValue((input as unknown as Record<string, unknown>).playback_started),
    client_event_emitted: booleanValue((input as unknown as Record<string, unknown>).client_event_emitted),
  };
}

function recordFromInput(input: MicroResponseTraceMetricsInput): MicroResponseTraceMetricsRecord {
  if (isEvidenceTrace(input)) {
    return recordFromEvidenceTrace(input);
  }
  if (isTraceSummary(input)) {
    return recordFromTraceSummary(input);
  }
  throw new TypeError("Micro-response trace metrics collector only accepts evidence traces or trace summaries.");
}

function updateCounters(counters: MutableCounters, record: MicroResponseTraceMetricsRecord): void {
  counters.dry_run_total += 1;
  if (record.final_action === "would_allow") {
    counters.would_allow_count += 1;
  }
  if (record.final_action === "would_suppress") {
    counters.would_suppress_count += 1;
  }
  if (record.final_action === "would_delay") {
    counters.would_delay_count += 1;
  }
  if (record.final_action === "blocked_by_gate") {
    counters.blocked_by_gate_count += 1;
  }
  if (record.final_action === "no_candidate") {
    counters.no_candidate_count += 1;
  }
  if (record.reason === "user_speaking_suppressed" || hasLabel(record.telemetry_labels, "user_speaking")) {
    counters.suppress_by_user_speaking_count += 1;
  }
  if (record.reason === "main_voice_active_delayed" || hasLabel(record.telemetry_labels, "main_voice_active")) {
    counters.suppress_by_main_voice_active_count += 1;
  }
  if (
    record.reason === "high_self_echo_risk" ||
    record.reason === "no_self_trigger_suppressed" ||
    hasLabel(record.telemetry_labels, "self_echo")
  ) {
    counters.suppress_by_self_echo_risk_count += 1;
  }
  if (record.reason === "high_vad_risk" || hasLabel(record.telemetry_labels, "vad_risk")) {
    counters.suppress_by_vad_risk_count += 1;
  }
  if (record.reason === "caution_asset_blocked" || hasLabel(record.telemetry_labels, "caution_asset")) {
    counters.caution_asset_suppressed_count += 1;
  }
  if (record.reason === "provider_no_candidate" || hasLabel(record.telemetry_labels, "provider_reason:no_candidate")) {
    counters.provider_no_candidate_count += 1;
  }
  if (hasLabel(record.telemetry_labels, "mixer_suppressed") || hasLabel(record.telemetry_labels, "mixer_action:suppress")) {
    counters.mixer_suppressed_count += 1;
  }
  if (record.reason === "no_self_trigger_suppressed" || hasLabel(record.telemetry_labels, "no_self_trigger_action:suppress_as_self_echo")) {
    counters.no_self_trigger_suppressed_count += 1;
  }
  if (record.validation_errors.length > 0) {
    counters.trace_validation_error_count += 1;
  }
  if (record.runtime_effect) {
    counters.runtime_effect_count += 1;
  }
  if (record.playback_started) {
    counters.playback_started_count += 1;
  }
  if (record.client_event_emitted) {
    counters.client_event_emitted_count += 1;
  }
}

function summarizeRecords(records: readonly MicroResponseTraceMetricsRecord[]): MicroResponseTraceMetricsSummary {
  const counters = emptyCounters();
  const finalActionBreakdown: Record<string, number> = {};
  const reasonBreakdown: Record<string, number> = {};
  const telemetryLabelBreakdown: Record<string, number> = {};
  const selectedCategoryBreakdown: Record<string, number> = {};
  const selectedAssetIdBreakdown: Record<string, number> = {};
  const suppressionReasonBreakdown: Record<string, number> = {};
  const validationErrors: MicroResponseTraceMetricsValidationIssue[] = [];
  const validationWarnings: MicroResponseTraceMetricsValidationIssue[] = [];
  let redactionStatus: MicroResponseTraceMetricsRedactionStatus = "redaction_safe";

  for (const record of records) {
    updateCounters(counters, record);
    addBreakdown(finalActionBreakdown, record.final_action);
    addBreakdown(reasonBreakdown, record.reason);
    if (record.selected_category) {
      addBreakdown(selectedCategoryBreakdown, record.selected_category);
    }
    if (record.selected_asset_id) {
      addBreakdown(selectedAssetIdBreakdown, record.selected_asset_id);
    }
    for (const label of record.telemetry_labels) {
      addBreakdown(telemetryLabelBreakdown, label);
    }
    for (const reason of record.suppression_reasons) {
      addBreakdown(suppressionReasonBreakdown, reason);
    }
    validationErrors.push(...record.validation_errors);
    validationWarnings.push(...record.validation_warnings);
    if (record.redaction_status === "validation_error") {
      redactionStatus = "validation_error";
    } else if (redactionStatus !== "validation_error" && record.redaction_status === "summary_only") {
      redactionStatus = "summary_only";
    }
  }

  const snapshot: MicroResponseTraceMetricsSummary = {
    version: MICRO_RESPONSE_TRACE_METRICS_COLLECTOR_VERSION,
    snapshot_type: "micro_response_trace_metrics_snapshot",
    summary_type: "micro_response_trace_metrics_summary",
    dry_run_only: true,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    trace_count: records.length,
    counters,
    final_action_breakdown: finalActionBreakdown,
    reason_breakdown: reasonBreakdown,
    telemetry_label_breakdown: telemetryLabelBreakdown,
    selected_category_breakdown: selectedCategoryBreakdown,
    selected_asset_id_breakdown: selectedAssetIdBreakdown,
    suppression_reason_breakdown: suppressionReasonBreakdown,
    redaction_status: redactionStatus,
    validation: {
      ok: validationErrors.length === 0,
      errors: validationErrors,
      warnings: validationWarnings,
    },
  };
  const validation = validateMicroResponseTraceMetricsSnapshot(snapshot);
  return {
    ...snapshot,
    validation: {
      ok: snapshot.validation.ok && validation.ok,
      errors: [...snapshot.validation.errors, ...validation.errors],
      warnings: [...snapshot.validation.warnings, ...validation.warnings],
    },
    redaction_status:
      snapshot.redaction_status === "validation_error" || validation.errors.length > 0
        ? "validation_error"
        : snapshot.redaction_status,
  };
}

export function createMicroResponseTraceMetricsCollector(
  options: MicroResponseTraceMetricsCollectorOptions = {},
): MicroResponseTraceMetricsCollector {
  const collector: MicroResponseTraceMetricsCollector = {
    version: MICRO_RESPONSE_TRACE_METRICS_COLLECTOR_VERSION,
    collector_type: "micro_response_trace_metrics_collector",
    dry_run_only: true,
    records: [],
  };
  for (const trace of options.initial_traces ?? []) {
    recordMicroResponseDryRunTrace(collector, trace);
  }
  return collector;
}

export function recordMicroResponseDryRunTrace(
  collector: MicroResponseTraceMetricsCollector,
  trace: MicroResponseTraceMetricsInput,
  options?: MicroResponseTraceMetricsRecordOptions,
): MicroResponseTraceMetricsSummary;
export function recordMicroResponseDryRunTrace(
  trace: MicroResponseTraceMetricsInput,
  options?: MicroResponseTraceMetricsRecordOptions,
): MicroResponseTraceMetricsSummary;
export function recordMicroResponseDryRunTrace(
  first: MicroResponseTraceMetricsCollector | MicroResponseTraceMetricsInput,
  second?: MicroResponseTraceMetricsInput | MicroResponseTraceMetricsRecordOptions,
  _third: MicroResponseTraceMetricsRecordOptions = {},
): MicroResponseTraceMetricsSummary {
  if (isCollector(first)) {
    if (!second || isCollector(second)) {
      throw new TypeError("A micro-response trace or summary is required.");
    }
    first.records.push(recordFromInput(second as MicroResponseTraceMetricsInput));
    return summarizeMicroResponseDryRunMetrics(first);
  }
  const collector = createMicroResponseTraceMetricsCollector();
  collector.records.push(recordFromInput(first));
  return summarizeMicroResponseDryRunMetrics(collector);
}

export function summarizeMicroResponseDryRunMetrics(
  tracesOrCollector: MicroResponseTraceMetricsCollector | readonly MicroResponseTraceMetricsInput[] | readonly MicroResponseTraceMetricsRecord[],
): MicroResponseTraceMetricsSummary {
  if (isCollector(tracesOrCollector)) {
    return summarizeRecords(tracesOrCollector.records);
  }
  const records = tracesOrCollector.map((item) =>
    isEvidenceTrace(item) || isTraceSummary(item)
      ? recordFromInput(item)
      : (item as MicroResponseTraceMetricsRecord),
  );
  return summarizeRecords(records);
}

export function formatMicroResponseTraceMetricsForDebug(
  metrics: MicroResponseTraceMetricsSummary,
): MicroResponseTraceMetricsDebugSummary {
  return {
    debug_summary_type: "micro_response_trace_metrics_debug_summary",
    dry_run_only: true,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    trace_count: metrics.trace_count,
    counters: metrics.counters,
    final_action_breakdown: metrics.final_action_breakdown,
    reason_breakdown: metrics.reason_breakdown,
    telemetry_label_breakdown: metrics.telemetry_label_breakdown,
    selected_category_breakdown: metrics.selected_category_breakdown,
    selected_asset_id_breakdown: metrics.selected_asset_id_breakdown,
    suppression_reason_breakdown: metrics.suppression_reason_breakdown,
    redaction_status: metrics.redaction_status,
    validation: {
      ok: metrics.validation.ok,
      error_count: metrics.validation.errors.length,
      warning_count: metrics.validation.warnings.length,
    },
    note: "dry_run_metrics_only_no_runtime_or_client_event",
  };
}

function collectForbiddenSnapshotFields(value: unknown, path = "$"): MicroResponseTraceMetricsValidationIssue[] {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectForbiddenSnapshotFields(item, `${path}[${index}]`));
  }
  if (!isRecord(value)) {
    if (typeof value === "string" && value.includes(AUDIO_PATH_PREFIX)) {
      return [issue("E_OPC_LOCAL_PATH_PRESENT", path, "Metrics snapshot must not retain OPC-local paths.")];
    }
    return [];
  }
  const issues: MicroResponseTraceMetricsValidationIssue[] = [];
  for (const [key, nestedValue] of Object.entries(value)) {
    const nestedPath = `${path}.${key}`;
    const normalizedKey = key.toLowerCase();
    if (FORBIDDEN_AUDIO_FIELDS.has(key)) {
      issues.push(issue("E_AUDIO_PAYLOAD_FIELD_PRESENT", nestedPath, "Metrics snapshot must not contain audio payload fields."));
    }
    if (FORBIDDEN_LOCAL_PATH_FIELDS.has(key)) {
      issues.push(issue("E_LOCAL_AUDIO_PATH_FIELD_PRESENT", nestedPath, "Metrics snapshot must not contain local audio path fields."));
    }
    if (
      (normalizedKey.includes("transcript") && !normalizedKey.endsWith("_hash") && !normalizedKey.endsWith("_length")) ||
      normalizedKey === "raw_user_text" ||
      normalizedKey === "raw_text"
    ) {
      issues.push(issue("E_RAW_TRANSCRIPT_FIELD_PRESENT", nestedPath, "Metrics snapshot must not contain raw transcript or raw user text fields."));
    }
    if (normalizedKey.includes("text") && !normalizedKey.endsWith("_hash") && typeof nestedValue === "string" && nestedValue.length > 32) {
      issues.push(issue("E_LONG_TEXT_FIELD_PRESENT", nestedPath, "Metrics snapshot must not retain unredacted long text."));
    }
    issues.push(...collectForbiddenSnapshotFields(nestedValue, nestedPath));
  }
  return issues;
}

function validateBreakdownNonNegative(
  value: MicroResponseTraceMetricsReasonBreakdown,
  path: string,
): MicroResponseTraceMetricsValidationIssue[] {
  const issues: MicroResponseTraceMetricsValidationIssue[] = [];
  for (const [key, count] of Object.entries(value)) {
    if (!Number.isFinite(count) || count < 0) {
      issues.push(issue("E_NEGATIVE_BREAKDOWN_COUNT", `${path}.${key}`, "Metrics breakdown counts must be non-negative finite numbers."));
    }
  }
  return issues;
}

export function validateMicroResponseTraceMetricsSnapshot(
  snapshot: MicroResponseTraceMetricsSnapshot | MicroResponseTraceMetricsSummary,
): MicroResponseTraceMetricsValidationResult {
  const errors: MicroResponseTraceMetricsValidationIssue[] = [];
  const warnings: MicroResponseTraceMetricsValidationIssue[] = [];
  if (!isRecord(snapshot.counters) || typeof snapshot.counters.dry_run_total !== "number") {
    errors.push(issue("E_DRY_RUN_TOTAL_MISSING", "$.counters.dry_run_total", "Metrics snapshot must include dry_run_total."));
  }
  for (const counter of EFFECT_COUNTERS) {
    if (snapshot.counters[counter] !== 0) {
      errors.push(issue("E_RUNTIME_SIDE_EFFECT_COUNTER_NOT_ZERO", `$.counters.${counter}`, "Runtime/client side-effect counters must remain zero."));
    }
  }
  const finalActionTotal =
    (snapshot.final_action_breakdown.would_allow ?? 0) +
    (snapshot.final_action_breakdown.would_suppress ?? 0) +
    (snapshot.final_action_breakdown.would_delay ?? 0) +
    (snapshot.final_action_breakdown.blocked_by_gate ?? 0) +
    (snapshot.final_action_breakdown.no_candidate ?? 0);
  if (snapshot.counters.dry_run_total !== finalActionTotal) {
    warnings.push(issue("W_ACTION_TOTAL_MISMATCH", "$.final_action_breakdown", "dry_run_total should match the sum of final action counts."));
  }
  const breakdowns: readonly [string, MicroResponseTraceMetricsReasonBreakdown][] = [
    ["$.final_action_breakdown", snapshot.final_action_breakdown],
    ["$.reason_breakdown", snapshot.reason_breakdown],
    ["$.telemetry_label_breakdown", snapshot.telemetry_label_breakdown],
    ["$.selected_category_breakdown", snapshot.selected_category_breakdown],
    ["$.selected_asset_id_breakdown", snapshot.selected_asset_id_breakdown],
    ["$.suppression_reason_breakdown", snapshot.suppression_reason_breakdown],
  ];
  for (const [path, breakdown] of breakdowns) {
    errors.push(...validateBreakdownNonNegative(breakdown, path));
  }
  errors.push(...collectForbiddenSnapshotFields(snapshot));
  return {
    ok: errors.length === 0,
    errors,
    warnings,
  };
}

export function resetMicroResponseTraceMetricsCollector(
  collector: MicroResponseTraceMetricsCollector,
): MicroResponseTraceMetricsSummary {
  collector.records.length = 0;
  return summarizeMicroResponseDryRunMetrics(collector);
}
