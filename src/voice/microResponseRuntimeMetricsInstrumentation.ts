import type {
  MicroResponseDryRunEvidenceTrace,
  MicroResponseDryRunTraceSummary,
  MicroResponseDryRunTraceValidationIssue,
} from "./microResponseDryRunEvidenceTrace.js";
import {
  validateMicroResponseDryRunEvidenceTrace,
} from "./microResponseDryRunEvidenceTrace.js";
import {
  isMicroResponseRuntimeMetricsLifecycleEnabled,
  MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_ENV_GATE,
  recordMicroResponseDryRunTraceForSession,
  resolveMicroResponseRuntimeMetricsLifecycleGate,
} from "./microResponseRuntimeMetricsLifecycle.js";
import type {
  MicroResponseRuntimeMetricsLifecycle,
  MicroResponseRuntimeMetricsLifecycleGate,
  MicroResponseRuntimeMetricsLifecycleIssue,
} from "./microResponseRuntimeMetricsLifecycle.js";
import type {
  MicroResponseRuntimeTraceSummaryExport,
  MicroResponseRuntimeTraceSummaryExportOptions,
} from "./microResponseRuntimeTraceSummaryExporter.js";

export const MICRO_RESPONSE_RUNTIME_METRICS_INSTRUMENTATION_VERSION =
  "micro-response-runtime-metrics-instrumentation-v1" as const;

export const MICRO_RESPONSE_RUNTIME_METRICS_INSTRUMENTATION_ENV_GATE =
  MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_ENV_GATE;

export type MicroResponseRuntimeMetricsInstrumentationInput =
  | MicroResponseDryRunEvidenceTrace
  | MicroResponseDryRunTraceSummary;

export type MicroResponseRuntimeMetricsInstrumentationStatus =
  | "recorded"
  | "gate_disabled"
  | "invalid_input"
  | "lifecycle_disabled"
  | "lifecycle_rejected"
  | "lifecycle_validation_failed";

export interface MicroResponseRuntimeMetricsInstrumentationIssue {
  readonly source: "instrumentation" | "trace" | "lifecycle";
  readonly code: string;
  readonly path: string;
  readonly message: string;
}

export interface MicroResponseRuntimeMetricsInstrumentationValidationResult {
  readonly ok: boolean;
  readonly errors: readonly MicroResponseRuntimeMetricsInstrumentationIssue[];
  readonly warnings: readonly MicroResponseRuntimeMetricsInstrumentationIssue[];
}

export interface MicroResponseRuntimeMetricsInstrumentationOptions
  extends MicroResponseRuntimeTraceSummaryExportOptions {
  readonly envLike?: Readonly<Record<string, string | undefined | null>>;
  readonly allow_disabled_for_test?: boolean;
}

export interface MicroResponseRuntimeMetricsInstrumentationResult {
  readonly version: typeof MICRO_RESPONSE_RUNTIME_METRICS_INSTRUMENTATION_VERSION;
  readonly instrumentation_type: "micro_response_runtime_metrics_record_only_instrumentation";
  readonly dry_run_only: true;
  readonly record_only: true;
  readonly no_audio_playback: true;
  readonly observer_safe: true;
  readonly runtime_effect: false;
  readonly playback_started: false;
  readonly client_event_emitted: false;
  readonly recorded: boolean;
  readonly status: MicroResponseRuntimeMetricsInstrumentationStatus;
  readonly session_id: string | null;
  readonly summary: MicroResponseRuntimeTraceSummaryExport | null;
  readonly validation: MicroResponseRuntimeMetricsInstrumentationValidationResult;
}

const OPC_LOCAL_PATH_MARKER = ["/data", "joi-voice-lab"].join("/");

const FINAL_ACTIONS = new Set([
  "would_allow",
  "would_suppress",
  "would_delay",
  "blocked_by_gate",
  "no_candidate",
]);

const FORBIDDEN_EXACT_KEYS = new Set([
  "raw_transcript",
  "transcript",
  "raw_user_text",
  "user_text",
  "raw_text",
  "message",
  "utterance",
  "prompt_text",
  "prompt_wav",
  "reference_audio",
  "reference_wav",
  "source_wav",
  "real_speech",
  "voice_clone",
  "raw_trace",
  "raw_trace_dump",
  "audio_base64",
  "base64_audio",
  "raw_audio",
  "audio_bytes",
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
]);

const ALLOWED_TEXT_KEYS = new Set([
  "selected_text_label",
  "text_label",
  "text_policy",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function issue(
  source: MicroResponseRuntimeMetricsInstrumentationIssue["source"],
  code: string,
  path: string,
  message: string,
): MicroResponseRuntimeMetricsInstrumentationIssue {
  return { source, code, path, message };
}

function validation(
  errors: readonly MicroResponseRuntimeMetricsInstrumentationIssue[] = [],
  warnings: readonly MicroResponseRuntimeMetricsInstrumentationIssue[] = [],
): MicroResponseRuntimeMetricsInstrumentationValidationResult {
  return { ok: errors.length === 0, errors, warnings };
}

function result(
  status: MicroResponseRuntimeMetricsInstrumentationStatus,
  sessionId: string | null,
  summary: MicroResponseRuntimeTraceSummaryExport | null,
  validationResult: MicroResponseRuntimeMetricsInstrumentationValidationResult = validation(),
): MicroResponseRuntimeMetricsInstrumentationResult {
  return {
    version: MICRO_RESPONSE_RUNTIME_METRICS_INSTRUMENTATION_VERSION,
    instrumentation_type: "micro_response_runtime_metrics_record_only_instrumentation",
    dry_run_only: true,
    record_only: true,
    no_audio_playback: true,
    observer_safe: true,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    recorded: status === "recorded" || status === "lifecycle_validation_failed",
    status,
    session_id: sessionId,
    summary,
    validation: validationResult,
  };
}

function traceIssueToInstrumentationIssue(
  item: MicroResponseDryRunTraceValidationIssue,
): MicroResponseRuntimeMetricsInstrumentationIssue {
  return issue("trace", item.code, item.path, item.message);
}

function lifecycleIssueToInstrumentationIssue(
  item: MicroResponseRuntimeMetricsLifecycleIssue,
): MicroResponseRuntimeMetricsInstrumentationIssue {
  return issue("lifecycle", item.code, item.path, item.message);
}

function isEvidenceTrace(value: unknown): value is MicroResponseDryRunEvidenceTrace {
  return isRecord(value) && value.trace_type === "micro_response_dry_run_evidence";
}

function isTraceSummary(value: unknown): value is MicroResponseDryRunTraceSummary {
  return (
    isRecord(value) &&
    typeof value.final_action === "string" &&
    typeof value.step_count === "number" &&
    Array.isArray(value.key_telemetry_labels)
  );
}

function collectForbiddenFields(
  value: unknown,
  path = "$",
): MicroResponseRuntimeMetricsInstrumentationIssue[] {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectForbiddenFields(item, `${path}[${index}]`));
  }
  if (!isRecord(value)) {
    if (typeof value === "string" && value.includes(OPC_LOCAL_PATH_MARKER)) {
      return [
        issue(
          "instrumentation",
          "E_OPC_LOCAL_PATH_PRESENT",
          path,
          "Instrumentation input must not retain OPC-local paths.",
        ),
      ];
    }
    return [];
  }

  const errors: MicroResponseRuntimeMetricsInstrumentationIssue[] = [];
  for (const [key, nestedValue] of Object.entries(value)) {
    const nestedPath = `${path}.${key}`;
    const normalizedKey = key.toLowerCase();

    if (FORBIDDEN_EXACT_KEYS.has(normalizedKey)) {
      errors.push(
        issue(
          "instrumentation",
          "E_FORBIDDEN_FIELD_PRESENT",
          nestedPath,
          "Instrumentation input contains a forbidden raw, audio, provider, prompt, or local-path field.",
        ),
      );
    }

    if (
      normalizedKey.includes("transcript") &&
      !normalizedKey.endsWith("_hash") &&
      !normalizedKey.endsWith("_length")
    ) {
      errors.push(
        issue(
          "instrumentation",
          "E_RAW_TRANSCRIPT_FIELD_PRESENT",
          nestedPath,
          "Instrumentation input must not contain raw transcript fields.",
        ),
      );
    }

    if (
      normalizedKey.includes("text") &&
      !ALLOWED_TEXT_KEYS.has(normalizedKey) &&
      !normalizedKey.endsWith("_hash") &&
      !normalizedKey.endsWith("_length") &&
      typeof nestedValue === "string" &&
      nestedValue.length > 32
    ) {
      errors.push(
        issue(
          "instrumentation",
          "E_LONG_TEXT_FIELD_PRESENT",
          nestedPath,
          "Instrumentation input must not retain unredacted long text.",
        ),
      );
    }

    if (normalizedKey === "selected_text_label" && typeof nestedValue === "string" && nestedValue.length > 32) {
      errors.push(
        issue(
          "instrumentation",
          "E_TEXT_LABEL_TOO_LONG",
          nestedPath,
          "Instrumentation input may retain only short micro-response text labels.",
        ),
      );
    }

    if (normalizedKey === "runtime_effect" && nestedValue !== false) {
      errors.push(
        issue("instrumentation", "E_RUNTIME_EFFECT_NOT_FALSE", nestedPath, "Runtime effect must remain false."),
      );
    }
    if (normalizedKey === "playback_started" && nestedValue !== false) {
      errors.push(
        issue("instrumentation", "E_PLAYBACK_STARTED_NOT_FALSE", nestedPath, "Playback must remain false."),
      );
    }
    if (normalizedKey === "client_event_emitted" && nestedValue !== false) {
      errors.push(
        issue("instrumentation", "E_CLIENT_EVENT_EMITTED_NOT_FALSE", nestedPath, "Client event emission must remain false."),
      );
    }

    errors.push(...collectForbiddenFields(nestedValue, nestedPath));
  }
  return errors;
}

function validateTraceSummary(
  input: MicroResponseDryRunTraceSummary,
): MicroResponseRuntimeMetricsInstrumentationValidationResult {
  const errors: MicroResponseRuntimeMetricsInstrumentationIssue[] = [];
  if (!FINAL_ACTIONS.has(input.final_action)) {
    errors.push(
      issue("instrumentation", "E_FINAL_ACTION_UNSUPPORTED", "$.final_action", "Trace summary final_action is unsupported."),
    );
  }
  if (!Number.isFinite(input.step_count) || input.step_count < 0) {
    errors.push(
      issue("instrumentation", "E_STEP_COUNT_INVALID", "$.step_count", "Trace summary step_count must be non-negative."),
    );
  }
  if (input.redacted !== true) {
    errors.push(
      issue("instrumentation", "E_REDACTED_NOT_TRUE", "$.redacted", "Trace summary must be marked redacted."),
    );
  }
  if (input.runtime_effect !== false) {
    errors.push(
      issue("instrumentation", "E_RUNTIME_EFFECT_NOT_FALSE", "$.runtime_effect", "Trace summary must remain observation-only."),
    );
  }
  if (input.playback_started !== false) {
    errors.push(
      issue("instrumentation", "E_PLAYBACK_STARTED_NOT_FALSE", "$.playback_started", "Trace summary must not claim playback."),
    );
  }
  if (input.client_event_emitted !== false) {
    errors.push(
      issue("instrumentation", "E_CLIENT_EVENT_EMITTED_NOT_FALSE", "$.client_event_emitted", "Trace summary must not claim client events."),
    );
  }
  errors.push(...collectForbiddenFields(input));
  return validation(errors);
}

function isInstrumentationEnabled(
  options: MicroResponseRuntimeMetricsInstrumentationOptions,
): boolean {
  return (
    options.allow_disabled_for_test === true ||
    isMicroResponseRuntimeMetricsLifecycleEnabled(options.envLike ?? {})
  );
}

function lifecycleOptions(
  options: MicroResponseRuntimeMetricsInstrumentationOptions,
): MicroResponseRuntimeTraceSummaryExportOptions & { readonly allow_disabled?: boolean } {
  return {
    source_label: options.source_label,
    updated_at: options.updated_at,
    now: options.now,
    allow_disabled: options.allow_disabled_for_test === true,
  };
}

export function isMicroResponseRuntimeMetricsInstrumentationEnabled(
  envLike: Readonly<Record<string, string | undefined | null>> = {},
): boolean {
  return isMicroResponseRuntimeMetricsLifecycleEnabled(envLike);
}

export function resolveMicroResponseRuntimeMetricsInstrumentationGate(
  envLike: Readonly<Record<string, string | undefined | null>> = {},
): MicroResponseRuntimeMetricsLifecycleGate {
  return resolveMicroResponseRuntimeMetricsLifecycleGate(envLike);
}

export function createMicroResponseRuntimeMetricsInstrumentationNoopResult(
  status: Exclude<MicroResponseRuntimeMetricsInstrumentationStatus, "recorded" | "lifecycle_validation_failed">,
  sessionId: string | null = null,
  validationResult: MicroResponseRuntimeMetricsInstrumentationValidationResult = validation(),
): MicroResponseRuntimeMetricsInstrumentationResult {
  return result(status, sessionId, null, validationResult);
}

export function validateMicroResponseRuntimeMetricsInstrumentationInput(
  input: unknown,
): MicroResponseRuntimeMetricsInstrumentationValidationResult {
  const genericErrors = collectForbiddenFields(input);

  if (isEvidenceTrace(input)) {
    const traceValidation = validateMicroResponseDryRunEvidenceTrace(input);
    return validation(
      [
        ...traceValidation.errors.map(traceIssueToInstrumentationIssue),
        ...genericErrors,
      ],
      traceValidation.warnings.map(traceIssueToInstrumentationIssue),
    );
  }

  if (isTraceSummary(input)) {
    const summaryValidation = validateTraceSummary(input);
    return validation(
      [
        ...summaryValidation.errors,
        ...genericErrors,
      ],
      summaryValidation.warnings,
    );
  }

  return validation([
    ...genericErrors,
    issue(
      "instrumentation",
      "E_UNSUPPORTED_INPUT",
      "$",
      "Instrumentation only accepts an existing redaction-safe evidence trace or trace summary.",
    ),
  ]);
}

export function recordExistingMicroResponseDryRunTraceForSession(
  lifecycle: MicroResponseRuntimeMetricsLifecycle,
  sessionId: string,
  trace: MicroResponseRuntimeMetricsInstrumentationInput,
  options: MicroResponseRuntimeMetricsInstrumentationOptions = {},
): MicroResponseRuntimeMetricsInstrumentationResult {
  if (typeof sessionId !== "string" || sessionId.length === 0) {
    return result(
      "invalid_input",
      null,
      null,
      validation([
        issue("instrumentation", "E_SESSION_ID_REQUIRED", "$.sessionId", "A non-empty sessionId is required."),
      ]),
    );
  }

  if (!isInstrumentationEnabled(options)) {
    return result("gate_disabled", sessionId, null);
  }

  const inputValidation = validateMicroResponseRuntimeMetricsInstrumentationInput(trace);
  if (!inputValidation.ok) {
    return result("invalid_input", sessionId, null, inputValidation);
  }

  const recorded = recordMicroResponseDryRunTraceForSession(
    lifecycle,
    sessionId,
    trace,
    lifecycleOptions(options),
  );

  if (recorded.status === "disabled") {
    return result(
      "lifecycle_disabled",
      sessionId,
      recorded.value,
      validation(
        recorded.validation.errors.map(lifecycleIssueToInstrumentationIssue),
        recorded.validation.warnings.map(lifecycleIssueToInstrumentationIssue),
      ),
    );
  }

  if (recorded.status === "recorded" && recorded.ok) {
    return result(
      "recorded",
      sessionId,
      recorded.value,
      validation(
        recorded.validation.errors.map(lifecycleIssueToInstrumentationIssue),
        recorded.validation.warnings.map(lifecycleIssueToInstrumentationIssue),
      ),
    );
  }

  return result(
    recorded.status === "recorded_with_validation_error" ? "lifecycle_validation_failed" : "lifecycle_rejected",
    sessionId,
    recorded.value,
    validation(
      recorded.validation.errors.map(lifecycleIssueToInstrumentationIssue),
      recorded.validation.warnings.map(lifecycleIssueToInstrumentationIssue),
    ),
  );
}

export function recordMicroResponseDryRunEvidenceForSession(
  lifecycle: MicroResponseRuntimeMetricsLifecycle,
  sessionId: string,
  evidence: MicroResponseDryRunEvidenceTrace,
  options: MicroResponseRuntimeMetricsInstrumentationOptions = {},
): MicroResponseRuntimeMetricsInstrumentationResult {
  return recordExistingMicroResponseDryRunTraceForSession(lifecycle, sessionId, evidence, options);
}

export function recordMicroResponseTraceSummaryForSession(
  lifecycle: MicroResponseRuntimeMetricsLifecycle,
  sessionId: string,
  summary: MicroResponseDryRunTraceSummary,
  options: MicroResponseRuntimeMetricsInstrumentationOptions = {},
): MicroResponseRuntimeMetricsInstrumentationResult {
  return recordExistingMicroResponseDryRunTraceForSession(lifecycle, sessionId, summary, options);
}
