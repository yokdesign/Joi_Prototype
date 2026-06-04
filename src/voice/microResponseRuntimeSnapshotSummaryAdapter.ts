import {
  createDebugSnapshotPayload,
  sanitizeDebugSnapshotDiagnostics,
  validateDebugSnapshotDiagnostics,
} from "../debug/debugSnapshot.js";
import type {
  DebugSnapshotDiagnostics,
  DebugSnapshotPayload,
  RedactionSafeDebugPayload,
} from "../debug/debugSnapshot.js";
import type { SessionRecord } from "../types.js";
import {
  formatMicroResponseRuntimeTraceSummaryForDebug,
  validateMicroResponseRuntimeTraceSummary,
} from "./microResponseRuntimeTraceSummaryExporter.js";
import type {
  MicroResponseRuntimeTraceSummaryDebugPayload,
  MicroResponseRuntimeTraceSummaryExport,
  MicroResponseRuntimeTraceSummaryExportValidationIssue,
} from "./microResponseRuntimeTraceSummaryExporter.js";

export const MICRO_RESPONSE_RUNTIME_SNAPSHOT_SUMMARY_ADAPTER_VERSION =
  "micro-response-runtime-snapshot-summary-adapter-v1" as const;

export const MICRO_RESPONSE_RUNTIME_SNAPSHOT_DIAGNOSTICS_NAMESPACE = "micro_response" as const;

export type MicroResponseRuntimeSnapshotSummaryAdapterIssueSource =
  | "adapter"
  | "runtime_export"
  | "debug_snapshot";

export interface MicroResponseRuntimeSnapshotSummaryAdapterIssue {
  readonly code: string;
  readonly path: string;
  readonly message: string;
  readonly source: MicroResponseRuntimeSnapshotSummaryAdapterIssueSource;
}

export interface MicroResponseRuntimeSnapshotSummaryAdapterResult<T> {
  readonly ok: boolean;
  readonly value?: T;
  readonly issues: readonly MicroResponseRuntimeSnapshotSummaryAdapterIssue[];
  readonly warnings: readonly MicroResponseRuntimeSnapshotSummaryAdapterIssue[];
}

export type MicroResponseRuntimeSnapshotSummaryValidationResult =
  MicroResponseRuntimeSnapshotSummaryAdapterResult<MicroResponseRuntimeTraceSummaryDebugPayload>;

export interface MicroResponseRuntimeDebugSnapshotPayloadOptions {
  readonly diagnostics?: DebugSnapshotDiagnostics;
}

const FORBIDDEN_KEY_COMPACTS = new Set([
  "rawtranscript",
  "transcript",
  "rawusertext",
  "usertext",
  "rawtext",
  "longtext",
  "rawtrace",
  "audiobase64",
  "base64audio",
  "rawaudio",
  "audiobytes",
  "localaudiopath",
  "audiopath",
  "audiofile",
  "opcpath",
  "promptwav",
  "referenceaudio",
  "sourcewav",
  "playbackurl",
  "playedaudiourl",
]);

const FORBIDDEN_VALUE_MARKERS = [
  "/data/joi-voice-lab/",
  "audio_base64",
  "base64_audio",
  "raw_audio",
  "audio_bytes",
  "prompt_wav",
  "reference_audio",
  "playback_url",
  "played_audio_url",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOwn(value: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function compactKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/gu, "");
}

function adapterIssue(
  source: MicroResponseRuntimeSnapshotSummaryAdapterIssueSource,
  code: string,
  path: string,
  message: string,
): MicroResponseRuntimeSnapshotSummaryAdapterIssue {
  return { source, code, path, message };
}

function okResult<T>(
  value: T,
  warnings: readonly MicroResponseRuntimeSnapshotSummaryAdapterIssue[] = [],
): MicroResponseRuntimeSnapshotSummaryAdapterResult<T> {
  return { ok: true, value, issues: [], warnings };
}

function failResult<T>(
  issues: readonly MicroResponseRuntimeSnapshotSummaryAdapterIssue[],
  warnings: readonly MicroResponseRuntimeSnapshotSummaryAdapterIssue[] = [],
): MicroResponseRuntimeSnapshotSummaryAdapterResult<T> {
  return { ok: false, issues, warnings };
}

function exportIssueToAdapterIssue(
  issue: MicroResponseRuntimeTraceSummaryExportValidationIssue,
  source: MicroResponseRuntimeSnapshotSummaryAdapterIssueSource,
): MicroResponseRuntimeSnapshotSummaryAdapterIssue {
  return adapterIssue(source, issue.code, issue.path, issue.message);
}

function debugIssueToAdapterIssue(
  issue: { readonly reason: string; readonly path: string; readonly detail: string },
): MicroResponseRuntimeSnapshotSummaryAdapterIssue {
  return adapterIssue(
    "debug_snapshot",
    `DEBUG_${issue.reason.toUpperCase()}`,
    issue.path,
    issue.detail,
  );
}

function isDirectRuntimeSummaryCandidate(value: unknown): boolean {
  return (
    isRecord(value) &&
    (value.source === "runtime_export" ||
      value.export_type === "micro_response_runtime_trace_summary_export" ||
      value.debug_summary_type === "micro_response_trace_metrics_debug_summary")
  );
}

function diagnosticsFromSnapshotLike(value: unknown): unknown {
  if (!isRecord(value)) return undefined;
  if (isRecord(value.payload)) {
    return value.payload.diagnostics;
  }
  return value.diagnostics;
}

function snapshotSummaryCandidate(value: unknown): {
  readonly present: boolean;
  readonly value?: unknown;
  readonly issues: readonly MicroResponseRuntimeSnapshotSummaryAdapterIssue[];
} {
  if (isDirectRuntimeSummaryCandidate(value)) {
    return { present: true, value, issues: [] };
  }

  const diagnostics = diagnosticsFromSnapshotLike(value);
  if (diagnostics === undefined) {
    return { present: false, issues: [] };
  }
  if (!isRecord(diagnostics)) {
    return {
      present: false,
      issues: [
        adapterIssue(
          "adapter",
          "SNAPSHOT_DIAGNOSTICS_NOT_OBJECT",
          "$.diagnostics",
          "Snapshot diagnostics must be a plain object.",
        ),
      ],
    };
  }
  if (!hasOwn(diagnostics, MICRO_RESPONSE_RUNTIME_SNAPSHOT_DIAGNOSTICS_NAMESPACE)) {
    return { present: false, issues: [] };
  }
  return {
    present: true,
    value: diagnostics[MICRO_RESPONSE_RUNTIME_SNAPSHOT_DIAGNOSTICS_NAMESPACE],
    issues: [],
  };
}

function forbiddenValueMarker(value: string): string | null {
  const lower = value.toLowerCase();
  return FORBIDDEN_VALUE_MARKERS.find((marker) => lower.includes(marker)) ?? null;
}

function scanAdapterForbiddenFields(
  value: unknown,
  path = "$",
  key = "",
  depth = 0,
): MicroResponseRuntimeSnapshotSummaryAdapterIssue[] {
  const issues: MicroResponseRuntimeSnapshotSummaryAdapterIssue[] = [];
  if (key.length > 0 && FORBIDDEN_KEY_COMPACTS.has(compactKey(key))) {
    issues.push(adapterIssue(
      "adapter",
      "ADAPTER_FORBIDDEN_FIELD_PRESENT",
      path,
      "Snapshot micro-response diagnostics must not contain raw transcript, raw trace, audio, reference, playback URL, or local path fields.",
    ));
  }

  if (typeof value === "string") {
    const marker = forbiddenValueMarker(value);
    if (marker !== null) {
      issues.push(adapterIssue(
        "adapter",
        "ADAPTER_FORBIDDEN_VALUE_PRESENT",
        path,
        `Snapshot micro-response diagnostics must not contain forbidden marker: ${marker}`,
      ));
    }
  }

  if (Array.isArray(value)) {
    if (depth >= 8) return issues;
    value.forEach((item, index) => {
      issues.push(...scanAdapterForbiddenFields(item, `${path}[${index}]`, String(index), depth + 1));
    });
    return issues;
  }

  if (!isRecord(value) || depth >= 8) {
    return issues;
  }

  for (const [childKey, childValue] of Object.entries(value)) {
    issues.push(...scanAdapterForbiddenFields(childValue, `${path}.${childKey}`, childKey, depth + 1));
  }
  return issues;
}

function sourceShapeIssues(summary: Record<string, unknown>): MicroResponseRuntimeSnapshotSummaryAdapterIssue[] {
  const issues: MicroResponseRuntimeSnapshotSummaryAdapterIssue[] = [];
  if (summary.export_type !== "micro_response_runtime_trace_summary_export") {
    issues.push(adapterIssue(
      "adapter",
      "ADAPTER_EXPORT_TYPE_INVALID",
      "$.export_type",
      "Snapshot adapter only accepts the 08W micro-response runtime trace summary export shape.",
    ));
  }
  if (summary.debug_summary_type !== "micro_response_trace_metrics_debug_summary") {
    issues.push(adapterIssue(
      "adapter",
      "ADAPTER_DEBUG_SUMMARY_TYPE_INVALID",
      "$.debug_summary_type",
      "Snapshot adapter only accepts the 08W debug summary type.",
    ));
  }
  if (!isRecord(summary.validation) || summary.validation.ok !== true) {
    issues.push(adapterIssue(
      "adapter",
      "ADAPTER_SOURCE_VALIDATION_NOT_OK",
      "$.validation.ok",
      "Runtime export summary validation must be OK before snapshot diagnostics attachment.",
    ));
  }
  return issues;
}

export function validateMicroResponseRuntimeSnapshotSummary(
  input: unknown,
): MicroResponseRuntimeSnapshotSummaryValidationResult {
  const candidate = snapshotSummaryCandidate(input);
  if (candidate.issues.length > 0) {
    return failResult(candidate.issues);
  }
  if (!candidate.present) {
    return failResult([
      adapterIssue(
        "adapter",
        "ADAPTER_MICRO_RESPONSE_SUMMARY_MISSING",
        "$.diagnostics.micro_response",
        "Snapshot diagnostics do not contain a micro_response runtime export summary.",
      ),
    ]);
  }
  if (!isRecord(candidate.value)) {
    return failResult([
      adapterIssue(
        "adapter",
        "ADAPTER_SUMMARY_NOT_OBJECT",
        "$.diagnostics.micro_response",
        "Micro-response runtime snapshot summary must be an object.",
      ),
    ]);
  }

  const adapterIssues = [
    ...sourceShapeIssues(candidate.value),
    ...scanAdapterForbiddenFields(candidate.value),
  ];
  const runtimeValidation = validateMicroResponseRuntimeTraceSummary(candidate.value);
  const issues = [
    ...adapterIssues,
    ...runtimeValidation.errors.map((item) => exportIssueToAdapterIssue(item, "runtime_export")),
  ];
  const warnings = runtimeValidation.warnings.map((item) => exportIssueToAdapterIssue(item, "runtime_export"));

  if (issues.length > 0) {
    return failResult(issues, warnings);
  }

  const observerPayload = formatMicroResponseRuntimeTraceSummaryForDebug(
    candidate.value as unknown as MicroResponseRuntimeTraceSummaryExport,
  );
  const diagnosticsValidation = validateDebugSnapshotDiagnostics({
    [MICRO_RESPONSE_RUNTIME_SNAPSHOT_DIAGNOSTICS_NAMESPACE]: observerPayload as unknown as RedactionSafeDebugPayload,
  });
  if (!diagnosticsValidation.ok) {
    return failResult(diagnosticsValidation.issues.map(debugIssueToAdapterIssue), warnings);
  }

  return okResult(observerPayload, warnings);
}

export function formatMicroResponseRuntimeSnapshotSummaryForObserver(
  input: unknown,
): MicroResponseRuntimeSnapshotSummaryAdapterResult<MicroResponseRuntimeTraceSummaryDebugPayload> {
  return validateMicroResponseRuntimeSnapshotSummary(input);
}

export function createMicroResponseRuntimeSnapshotDiagnostics(
  summary: unknown,
): MicroResponseRuntimeSnapshotSummaryAdapterResult<DebugSnapshotDiagnostics> {
  const formatted = formatMicroResponseRuntimeSnapshotSummaryForObserver(summary);
  if (!formatted.ok || formatted.value === undefined) {
    return failResult(formatted.issues, formatted.warnings);
  }

  const diagnostics = {
    [MICRO_RESPONSE_RUNTIME_SNAPSHOT_DIAGNOSTICS_NAMESPACE]: formatted.value as unknown as RedactionSafeDebugPayload,
  };
  const sanitized = sanitizeDebugSnapshotDiagnostics(diagnostics);
  if (!sanitized.ok || sanitized.diagnostics === undefined) {
    return failResult(sanitized.issues.map(debugIssueToAdapterIssue), formatted.warnings);
  }
  return okResult(sanitized.diagnostics, formatted.warnings);
}

export function attachMicroResponseRuntimeSummaryToDebugSnapshotPayload(
  payload: DebugSnapshotPayload,
  summary: unknown,
): MicroResponseRuntimeSnapshotSummaryAdapterResult<DebugSnapshotPayload> {
  if (!isRecord(payload) || !isRecord(payload.session)) {
    return failResult([
      adapterIssue("adapter", "ADAPTER_DEBUG_SNAPSHOT_PAYLOAD_INVALID", "$", "Debug snapshot payload must contain a session object."),
    ]);
  }
  if (isRecord(payload.diagnostics) && hasOwn(payload.diagnostics, MICRO_RESPONSE_RUNTIME_SNAPSHOT_DIAGNOSTICS_NAMESPACE)) {
    return failResult([
      adapterIssue(
        "adapter",
        "ADAPTER_NAMESPACE_COLLISION",
        `$.diagnostics.${MICRO_RESPONSE_RUNTIME_SNAPSHOT_DIAGNOSTICS_NAMESPACE}`,
        "Refusing to overwrite an existing micro_response diagnostics namespace.",
      ),
    ]);
  }

  const diagnostics = createMicroResponseRuntimeSnapshotDiagnostics(summary);
  if (!diagnostics.ok || diagnostics.value === undefined) {
    return failResult(diagnostics.issues, diagnostics.warnings);
  }

  const merged = {
    ...(isRecord(payload.diagnostics) ? payload.diagnostics : {}),
    ...diagnostics.value,
  };
  const sanitized = sanitizeDebugSnapshotDiagnostics(merged);
  if (!sanitized.ok || sanitized.diagnostics === undefined) {
    return failResult(sanitized.issues.map(debugIssueToAdapterIssue), diagnostics.warnings);
  }

  return okResult({ ...payload, diagnostics: sanitized.diagnostics }, diagnostics.warnings);
}

export function createMicroResponseRuntimeDebugSnapshotPayload(
  session: SessionRecord,
  summary: unknown,
  options: MicroResponseRuntimeDebugSnapshotPayloadOptions = {},
): MicroResponseRuntimeSnapshotSummaryAdapterResult<DebugSnapshotPayload> {
  const basePayload = createDebugSnapshotPayload(session, options.diagnostics ?? {});
  return attachMicroResponseRuntimeSummaryToDebugSnapshotPayload(basePayload, summary);
}

export function extractMicroResponseRuntimeSummaryFromDebugSnapshot(
  input: unknown,
): MicroResponseRuntimeSnapshotSummaryAdapterResult<MicroResponseRuntimeTraceSummaryDebugPayload | null> {
  const candidate = snapshotSummaryCandidate(input);
  if (candidate.issues.length > 0) {
    return failResult(candidate.issues);
  }
  if (!candidate.present) {
    return okResult(null);
  }
  return validateMicroResponseRuntimeSnapshotSummary(candidate.value);
}
