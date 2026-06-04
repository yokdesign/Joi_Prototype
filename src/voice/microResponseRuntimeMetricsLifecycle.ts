import {
  createMicroResponseTraceMetricsCollector,
  recordMicroResponseDryRunTrace,
  resetMicroResponseTraceMetricsCollector,
  summarizeMicroResponseDryRunMetrics,
  validateMicroResponseTraceMetricsSnapshot,
} from "./microResponseTraceMetricsCollector.js";
import type {
  MicroResponseTraceMetricsCollector,
  MicroResponseTraceMetricsInput,
  MicroResponseTraceMetricsSummary,
} from "./microResponseTraceMetricsCollector.js";
import {
  createEmptyMicroResponseRuntimeTraceSummary,
  exportMicroResponseRuntimeTraceSummary,
  validateMicroResponseRuntimeTraceSummary,
} from "./microResponseRuntimeTraceSummaryExporter.js";
import type {
  MicroResponseRuntimeTraceSummaryExport,
  MicroResponseRuntimeTraceSummaryExportOptions,
  MicroResponseRuntimeTraceSummaryExportValidationIssue,
} from "./microResponseRuntimeTraceSummaryExporter.js";

export const MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_VERSION =
  "micro-response-runtime-metrics-lifecycle-v1" as const;

export const MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_ENV_GATE =
  "JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED" as const;

export const MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_DEFAULT_MAX_SESSIONS = 128;

export type MicroResponseRuntimeMetricsLifecycleStatus =
  | "created"
  | "existing"
  | "recorded"
  | "recorded_with_validation_error"
  | "exported"
  | "reset"
  | "disposed"
  | "absent"
  | "disabled"
  | "rejected";

export interface MicroResponseRuntimeMetricsLifecycleGate {
  readonly env_var: typeof MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_ENV_GATE;
  readonly enabled: boolean;
}

export interface MicroResponseRuntimeMetricsLifecycleOptions {
  readonly envLike?: Readonly<Record<string, string | undefined | null>>;
  readonly enabled?: boolean;
  readonly max_sessions?: number;
  readonly source_label?: string;
  readonly now?: () => Date | string;
}

export interface MicroResponseRuntimeMetricsLifecycleAccessOptions
  extends MicroResponseRuntimeTraceSummaryExportOptions {
  readonly allow_disabled?: boolean;
}

export interface MicroResponseRuntimeMetricsLifecycleIssue {
  readonly source: "lifecycle" | "collector" | "exporter";
  readonly code: string;
  readonly path: string;
  readonly message: string;
}

export interface MicroResponseRuntimeMetricsLifecycleValidationResult {
  readonly ok: boolean;
  readonly errors: readonly MicroResponseRuntimeMetricsLifecycleIssue[];
  readonly warnings: readonly MicroResponseRuntimeMetricsLifecycleIssue[];
}

export interface MicroResponseRuntimeMetricsLifecycleResult<T> {
  readonly ok: boolean;
  readonly status: MicroResponseRuntimeMetricsLifecycleStatus;
  readonly value: T;
  readonly validation: MicroResponseRuntimeMetricsLifecycleValidationResult;
}

export interface MicroResponseRuntimeMetricsSessionState {
  readonly session_id: string;
  readonly created_at: string;
  updated_at: string;
  readonly collector: MicroResponseTraceMetricsCollector;
}

export interface MicroResponseRuntimeMetricsLifecycle {
  readonly version: typeof MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_VERSION;
  readonly lifecycle_type: "micro_response_runtime_metrics_lifecycle";
  readonly dry_run_only: true;
  readonly no_audio_playback: true;
  readonly observer_safe: true;
  readonly runtime_effect: false;
  readonly playback_started: false;
  readonly client_event_emitted: false;
  readonly enabled: boolean;
  readonly max_sessions: number;
  readonly source_label: string;
  readonly created_at: string;
  updated_at: string;
  readonly sessions: Map<string, MicroResponseRuntimeMetricsSessionState>;
}

export interface MicroResponseRuntimeMetricsLifecycleSessionSnapshot {
  readonly session_id: string;
  readonly trace_count: number;
  readonly redaction_status: MicroResponseTraceMetricsSummary["redaction_status"];
  readonly validation_ok: boolean;
}

export interface MicroResponseRuntimeMetricsLifecycleSnapshot {
  readonly version: typeof MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_VERSION;
  readonly snapshot_type: "micro_response_runtime_metrics_lifecycle_snapshot";
  readonly dry_run_only: true;
  readonly no_audio_playback: true;
  readonly observer_safe: true;
  readonly runtime_effect: false;
  readonly playback_started: false;
  readonly client_event_emitted: false;
  readonly enabled: boolean;
  readonly session_count: number;
  readonly max_sessions: number;
  readonly sessions: readonly MicroResponseRuntimeMetricsLifecycleSessionSnapshot[];
  readonly validation: MicroResponseRuntimeMetricsLifecycleValidationResult;
}

function nowIso(now?: () => Date | string): string {
  const value = now?.();
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === "string" && value.length > 0) {
    return value;
  }
  return new Date().toISOString();
}

function issue(
  source: MicroResponseRuntimeMetricsLifecycleIssue["source"],
  code: string,
  path: string,
  message: string,
): MicroResponseRuntimeMetricsLifecycleIssue {
  return { source, code, path, message };
}

function validation(
  errors: readonly MicroResponseRuntimeMetricsLifecycleIssue[] = [],
  warnings: readonly MicroResponseRuntimeMetricsLifecycleIssue[] = [],
): MicroResponseRuntimeMetricsLifecycleValidationResult {
  return { ok: errors.length === 0, errors, warnings };
}

function result<T>(
  ok: boolean,
  status: MicroResponseRuntimeMetricsLifecycleStatus,
  value: T,
  validationResult: MicroResponseRuntimeMetricsLifecycleValidationResult = validation(),
): MicroResponseRuntimeMetricsLifecycleResult<T> {
  return { ok, status, value, validation: validationResult };
}

function exporterIssueToLifecycleIssue(
  item: MicroResponseRuntimeTraceSummaryExportValidationIssue,
): MicroResponseRuntimeMetricsLifecycleIssue {
  return issue("exporter", item.code, item.path, item.message);
}

function validSessionId(sessionId: string): MicroResponseRuntimeMetricsLifecycleValidationResult {
  if (typeof sessionId !== "string" || sessionId.length === 0) {
    return validation([
      issue("lifecycle", "E_SESSION_ID_REQUIRED", "$.sessionId", "A non-empty sessionId is required."),
    ]);
  }
  return validation();
}

function isAccessEnabled(
  lifecycle: MicroResponseRuntimeMetricsLifecycle,
  options: MicroResponseRuntimeMetricsLifecycleAccessOptions,
): boolean {
  return lifecycle.enabled || options.allow_disabled === true;
}

function emptySummary(
  lifecycle: MicroResponseRuntimeMetricsLifecycle,
  options: MicroResponseRuntimeMetricsLifecycleAccessOptions = {},
): MicroResponseRuntimeTraceSummaryExport {
  return createEmptyMicroResponseRuntimeTraceSummary({
    source_label: options.source_label ?? lifecycle.source_label,
    updated_at: options.updated_at,
    now: options.now,
  });
}

function exportCollector(
  lifecycle: MicroResponseRuntimeMetricsLifecycle,
  collector: MicroResponseTraceMetricsCollector,
  options: MicroResponseRuntimeMetricsLifecycleAccessOptions = {},
): MicroResponseRuntimeTraceSummaryExport {
  return exportMicroResponseRuntimeTraceSummary(collector, {
    source_label: options.source_label ?? lifecycle.source_label,
    updated_at: options.updated_at,
    now: options.now,
  });
}

function validateRuntimeExport(
  summary: MicroResponseRuntimeTraceSummaryExport,
): MicroResponseRuntimeMetricsLifecycleValidationResult {
  const exportValidation = validateMicroResponseRuntimeTraceSummary(summary);
  return validation(
    exportValidation.errors.map(exporterIssueToLifecycleIssue),
    exportValidation.warnings.map(exporterIssueToLifecycleIssue),
  );
}

function touch(
  lifecycle: MicroResponseRuntimeMetricsLifecycle,
  state: MicroResponseRuntimeMetricsSessionState | null,
  options: MicroResponseRuntimeMetricsLifecycleAccessOptions = {},
): void {
  const updatedAt = nowIso(options.now);
  lifecycle.updated_at = updatedAt;
  if (state) {
    state.updated_at = updatedAt;
  }
}

export function isMicroResponseRuntimeMetricsLifecycleEnabled(
  envLike: Readonly<Record<string, string | undefined | null>> = {},
): boolean {
  return envLike[MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_ENV_GATE] === "true";
}

export function resolveMicroResponseRuntimeMetricsLifecycleGate(
  envLike: Readonly<Record<string, string | undefined | null>> = {},
): MicroResponseRuntimeMetricsLifecycleGate {
  return {
    env_var: MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_ENV_GATE,
    enabled: isMicroResponseRuntimeMetricsLifecycleEnabled(envLike),
  };
}

export function createMicroResponseRuntimeMetricsLifecycle(
  options: MicroResponseRuntimeMetricsLifecycleOptions = {},
): MicroResponseRuntimeMetricsLifecycle {
  const createdAt = nowIso(options.now);
  return {
    version: MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_VERSION,
    lifecycle_type: "micro_response_runtime_metrics_lifecycle",
    dry_run_only: true,
    no_audio_playback: true,
    observer_safe: true,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    enabled: options.enabled ?? isMicroResponseRuntimeMetricsLifecycleEnabled(options.envLike ?? {}),
    max_sessions: options.max_sessions ?? MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_DEFAULT_MAX_SESSIONS,
    source_label: options.source_label ?? "Runtime metrics lifecycle",
    created_at: createdAt,
    updated_at: createdAt,
    sessions: new Map(),
  };
}

export function getExistingMicroResponseMetricsCollectorForSession(
  lifecycle: MicroResponseRuntimeMetricsLifecycle,
  sessionId: string,
): MicroResponseTraceMetricsCollector | null {
  return lifecycle.sessions.get(sessionId)?.collector ?? null;
}

export function getMicroResponseMetricsCollectorForSession(
  lifecycle: MicroResponseRuntimeMetricsLifecycle,
  sessionId: string,
  options: MicroResponseRuntimeMetricsLifecycleAccessOptions = {},
): MicroResponseRuntimeMetricsLifecycleResult<MicroResponseTraceMetricsCollector | null> {
  const sessionValidation = validSessionId(sessionId);
  if (!sessionValidation.ok) {
    return result(false, "rejected", null, sessionValidation);
  }
  if (!isAccessEnabled(lifecycle, options)) {
    return result(false, "disabled", null);
  }

  const existing = lifecycle.sessions.get(sessionId);
  if (existing) {
    return result(true, "existing", existing.collector);
  }

  if (lifecycle.sessions.size >= lifecycle.max_sessions) {
    return result(false, "rejected", null, validation([
      issue("lifecycle", "E_MAX_SESSIONS_EXCEEDED", "$.sessions", "Maximum micro-response metrics sessions exceeded."),
    ]));
  }

  const createdAt = nowIso(options.now);
  const state: MicroResponseRuntimeMetricsSessionState = {
    session_id: sessionId,
    created_at: createdAt,
    updated_at: createdAt,
    collector: createMicroResponseTraceMetricsCollector(),
  };
  lifecycle.sessions.set(sessionId, state);
  touch(lifecycle, state, options);
  return result(true, "created", state.collector);
}

export function recordMicroResponseDryRunTraceForSession(
  lifecycle: MicroResponseRuntimeMetricsLifecycle,
  sessionId: string,
  trace: MicroResponseTraceMetricsInput,
  options: MicroResponseRuntimeMetricsLifecycleAccessOptions = {},
): MicroResponseRuntimeMetricsLifecycleResult<MicroResponseRuntimeTraceSummaryExport> {
  const collectorResult = getMicroResponseMetricsCollectorForSession(lifecycle, sessionId, options);
  if (!collectorResult.ok || !collectorResult.value) {
    return result(collectorResult.ok, collectorResult.status, emptySummary(lifecycle, options), collectorResult.validation);
  }

  try {
    recordMicroResponseDryRunTrace(collectorResult.value, trace);
  } catch (error) {
    return result(false, "rejected", emptySummary(lifecycle, options), validation([
      issue(
        "collector",
        "E_TRACE_RECORD_FAILED",
        "$.trace",
        error instanceof Error ? error.message : String(error),
      ),
    ]));
  }

  const state = lifecycle.sessions.get(sessionId) ?? null;
  touch(lifecycle, state, options);
  const summary = exportCollector(lifecycle, collectorResult.value, options);
  const exportValidation = validateRuntimeExport(summary);
  return result(
    exportValidation.ok,
    exportValidation.ok ? "recorded" : "recorded_with_validation_error",
    summary,
    exportValidation,
  );
}

export function exportMicroResponseMetricsSummaryForSession(
  lifecycle: MicroResponseRuntimeMetricsLifecycle,
  sessionId: string,
  options: MicroResponseRuntimeMetricsLifecycleAccessOptions = {},
): MicroResponseRuntimeMetricsLifecycleResult<MicroResponseRuntimeTraceSummaryExport> {
  const sessionValidation = validSessionId(sessionId);
  if (!sessionValidation.ok) {
    return result(false, "rejected", emptySummary(lifecycle, options), sessionValidation);
  }
  if (!isAccessEnabled(lifecycle, options)) {
    return result(true, "disabled", emptySummary(lifecycle, options));
  }

  const collector = getExistingMicroResponseMetricsCollectorForSession(lifecycle, sessionId);
  if (!collector) {
    return result(true, "absent", emptySummary(lifecycle, options));
  }

  const summary = exportCollector(lifecycle, collector, options);
  const exportValidation = validateRuntimeExport(summary);
  return result(exportValidation.ok, "exported", summary, exportValidation);
}

export function resetMicroResponseMetricsForSession(
  lifecycle: MicroResponseRuntimeMetricsLifecycle,
  sessionId: string,
  options: MicroResponseRuntimeMetricsLifecycleAccessOptions = {},
): MicroResponseRuntimeMetricsLifecycleResult<MicroResponseRuntimeTraceSummaryExport> {
  const sessionValidation = validSessionId(sessionId);
  if (!sessionValidation.ok) {
    return result(false, "rejected", emptySummary(lifecycle, options), sessionValidation);
  }
  if (!isAccessEnabled(lifecycle, options)) {
    return result(true, "disabled", emptySummary(lifecycle, options));
  }

  const state = lifecycle.sessions.get(sessionId);
  if (!state) {
    return result(true, "absent", emptySummary(lifecycle, options));
  }

  resetMicroResponseTraceMetricsCollector(state.collector);
  touch(lifecycle, state, options);
  const summary = exportCollector(lifecycle, state.collector, options);
  const exportValidation = validateRuntimeExport(summary);
  return result(exportValidation.ok, "reset", summary, exportValidation);
}

export function disposeMicroResponseMetricsForSession(
  lifecycle: MicroResponseRuntimeMetricsLifecycle,
  sessionId: string,
  options: MicroResponseRuntimeMetricsLifecycleAccessOptions = {},
): MicroResponseRuntimeMetricsLifecycleResult<boolean> {
  const sessionValidation = validSessionId(sessionId);
  if (!sessionValidation.ok) {
    return result(false, "rejected", false, sessionValidation);
  }
  if (!isAccessEnabled(lifecycle, options)) {
    return result(true, "disabled", false);
  }
  const deleted = lifecycle.sessions.delete(sessionId);
  touch(lifecycle, null, options);
  return result(true, deleted ? "disposed" : "absent", deleted);
}

export function listMicroResponseMetricsSessions(
  lifecycle: MicroResponseRuntimeMetricsLifecycle,
): readonly string[] {
  return Array.from(lifecycle.sessions.keys());
}

export function createEmptyMicroResponseMetricsLifecycleSnapshot(
  lifecycle?: MicroResponseRuntimeMetricsLifecycle,
): MicroResponseRuntimeMetricsLifecycleSnapshot {
  const sessions = lifecycle
    ? Array.from(lifecycle.sessions.values()).map((state) => {
        const metrics = summarizeMicroResponseDryRunMetrics(state.collector);
        return {
          session_id: state.session_id,
          trace_count: metrics.trace_count,
          redaction_status: metrics.redaction_status,
          validation_ok: metrics.validation.ok,
        };
      })
    : [];

  const snapshot: MicroResponseRuntimeMetricsLifecycleSnapshot = {
    version: MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_VERSION,
    snapshot_type: "micro_response_runtime_metrics_lifecycle_snapshot",
    dry_run_only: true,
    no_audio_playback: true,
    observer_safe: true,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    enabled: lifecycle?.enabled ?? false,
    session_count: sessions.length,
    max_sessions: lifecycle?.max_sessions ?? MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_DEFAULT_MAX_SESSIONS,
    sessions,
    validation: validation(),
  };
  return {
    ...snapshot,
    validation: validateMicroResponseMetricsLifecycleSnapshot(snapshot),
  };
}

export function validateMicroResponseMetricsLifecycleSnapshot(
  snapshot: MicroResponseRuntimeMetricsLifecycleSnapshot,
): MicroResponseRuntimeMetricsLifecycleValidationResult {
  const errors: MicroResponseRuntimeMetricsLifecycleIssue[] = [];
  if (snapshot.runtime_effect !== false) {
    errors.push(issue("lifecycle", "E_RUNTIME_EFFECT_NOT_FALSE", "$.runtime_effect", "Lifecycle snapshot must not claim runtime effects."));
  }
  if (snapshot.playback_started !== false) {
    errors.push(issue("lifecycle", "E_PLAYBACK_STARTED_NOT_FALSE", "$.playback_started", "Lifecycle snapshot must not claim playback."));
  }
  if (snapshot.client_event_emitted !== false) {
    errors.push(issue("lifecycle", "E_CLIENT_EVENT_EMITTED_NOT_FALSE", "$.client_event_emitted", "Lifecycle snapshot must not claim client events."));
  }
  if (snapshot.session_count !== snapshot.sessions.length) {
    errors.push(issue("lifecycle", "E_SESSION_COUNT_MISMATCH", "$.session_count", "Lifecycle session_count must match sessions length."));
  }
  if (snapshot.session_count < 0 || snapshot.max_sessions < 0) {
    errors.push(issue("lifecycle", "E_NEGATIVE_COUNT", "$", "Lifecycle counts must be non-negative."));
  }
  for (const [index, item] of snapshot.sessions.entries()) {
    if (!item.session_id) {
      errors.push(issue("lifecycle", "E_SESSION_ID_REQUIRED", `$.sessions[${index}].session_id`, "Lifecycle snapshots must contain session ids only."));
    }
    if (item.trace_count < 0) {
      errors.push(issue("lifecycle", "E_NEGATIVE_TRACE_COUNT", `$.sessions[${index}].trace_count`, "Trace counts must be non-negative."));
    }
  }
  return validation(errors);
}

export function validateMicroResponseMetricsCollectorForSession(
  lifecycle: MicroResponseRuntimeMetricsLifecycle,
  sessionId: string,
): MicroResponseRuntimeMetricsLifecycleValidationResult {
  const collector = getExistingMicroResponseMetricsCollectorForSession(lifecycle, sessionId);
  if (!collector) {
    return validation();
  }
  const metrics = summarizeMicroResponseDryRunMetrics(collector);
  const collectorValidation = validateMicroResponseTraceMetricsSnapshot(metrics);
  return validation(
    collectorValidation.errors.map((item) => issue("collector", item.code, item.path, item.message)),
    collectorValidation.warnings.map((item) => issue("collector", item.code, item.path, item.message)),
  );
}
