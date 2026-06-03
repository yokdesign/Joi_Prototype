import type {
  MicroResponseDryRunFinalAction,
  MicroResponseDryRunReason,
  MicroResponseDryRunScheduleContext,
  MicroResponseDryRunScheduleDecision,
} from "./microResponseDryRunScheduler.js";

export const MICRO_RESPONSE_DRY_RUN_EVIDENCE_TRACE_VERSION =
  "micro-response-dry-run-evidence-trace-v1" as const;

export type MicroResponseDryRunTraceStepKind =
  | "opportunity_detected"
  | "opportunity_blocked"
  | "provider_candidate_selected"
  | "provider_no_candidate"
  | "provider_skipped"
  | "mixer_allowed"
  | "mixer_suppressed"
  | "mixer_delayed"
  | "mixer_duck_main_blocked"
  | "mixer_skipped"
  | "no_self_trigger_allowed"
  | "no_self_trigger_suppressed"
  | "no_self_trigger_requires_confirmation"
  | "no_self_trigger_delayed"
  | "no_self_trigger_skipped"
  | "final_would_allow"
  | "final_would_suppress"
  | "final_would_delay"
  | "final_blocked_by_gate"
  | "final_no_candidate";

export type MicroResponseDryRunTraceStepStatus = "passed" | "blocked" | "skipped" | "warning";

export interface MicroResponseDryRunTraceStep {
  readonly step_id: string;
  readonly step_kind: MicroResponseDryRunTraceStepKind;
  readonly status: MicroResponseDryRunTraceStepStatus;
  readonly reason: string;
  readonly input_summary: Readonly<Record<string, unknown>>;
  readonly output_summary: Readonly<Record<string, unknown>>;
  readonly telemetry_labels: readonly string[];
}

export interface MicroResponseDryRunTraceOutcome {
  readonly final_action: MicroResponseDryRunFinalAction;
  readonly reason: MicroResponseDryRunReason;
  readonly selected_asset_id: string | null;
  readonly selected_registry_id: string | null;
  readonly selected_text_label: string | null;
  readonly runtime_effect: false;
  readonly playback_started: false;
  readonly client_event_emitted: false;
}

export interface MicroResponseDryRunTraceRedaction {
  readonly redacted: true;
  readonly strategy: "metadata_allowlist_and_sensitive_field_omission";
  readonly text_policy: "short_micro_response_text_label_only";
  readonly sensitive_context_omitted: boolean;
  readonly audio_payload_omitted: boolean;
  readonly opc_local_paths_omitted: boolean;
  readonly retained_fields: readonly string[];
  readonly removed_fields: readonly string[];
  readonly notes: readonly string[];
}

export interface MicroResponseDryRunEvidenceTrace {
  readonly version: typeof MICRO_RESPONSE_DRY_RUN_EVIDENCE_TRACE_VERSION;
  readonly trace_type: "micro_response_dry_run_evidence";
  readonly source: "micro_response_dry_run_scheduler";
  readonly trace_id: string;
  readonly context_summary: Readonly<Record<string, unknown>>;
  readonly outcome: MicroResponseDryRunTraceOutcome;
  readonly steps: readonly MicroResponseDryRunTraceStep[];
  readonly telemetry_labels: readonly string[];
  readonly redaction: MicroResponseDryRunTraceRedaction;
  readonly runtime_effect: false;
  readonly playback_started: false;
  readonly client_event_emitted: false;
}

export interface MicroResponseDryRunTraceSummary {
  readonly final_action: MicroResponseDryRunFinalAction;
  readonly selected_asset_id: string | null;
  readonly selected_text_label: string | null;
  readonly main_blocking_reason: MicroResponseDryRunReason | null;
  readonly runtime_effect: false;
  readonly playback_started: false;
  readonly client_event_emitted: false;
  readonly key_telemetry_labels: readonly string[];
  readonly step_count: number;
  readonly redacted: boolean;
}

export interface MicroResponseDryRunTraceValidationIssue {
  readonly code: string;
  readonly path: string;
  readonly message: string;
}

export interface MicroResponseDryRunTraceValidationResult {
  readonly ok: boolean;
  readonly errors: readonly MicroResponseDryRunTraceValidationIssue[];
  readonly warnings: readonly MicroResponseDryRunTraceValidationIssue[];
}

type BuildContext = Partial<MicroResponseDryRunScheduleContext> & Readonly<Record<string, unknown>>;

interface RedactionStats {
  readonly removedFields: Set<string>;
  audioPayloadOmitted: boolean;
  opcLocalPathsOmitted: boolean;
  sensitiveContextOmitted: boolean;
}

const OMIT = Symbol("omit_redacted_field");
const OPC_AUDIO_PATH_MARKER = "/data/joi-voice-lab/";
const FORBIDDEN_AUDIO_PAYLOAD_FIELDS = new Set(["audio_base64", "base64_audio", "raw_audio", "audio_bytes"]);
const FORBIDDEN_LOCAL_AUDIO_FIELDS = new Set(["local_audio_path", "audio_path", "audio_file", "opc_path"]);
const FINAL_STEP_KINDS = new Set<MicroResponseDryRunTraceStepKind>([
  "final_would_allow",
  "final_would_suppress",
  "final_would_delay",
  "final_blocked_by_gate",
  "final_no_candidate",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function label(key: string, value: unknown): string {
  return typeof value === "string" ? `${key}:${value}` : key;
}

function traceIdFor(decision: MicroResponseDryRunScheduleDecision): string {
  return [
    "micro_response_dry_run",
    decision.final_action,
    decision.reason,
    decision.selected_asset_id ?? "none",
  ].join(":");
}

function finalStepKind(action: MicroResponseDryRunFinalAction): MicroResponseDryRunTraceStepKind {
  switch (action) {
    case "would_allow":
      return "final_would_allow";
    case "would_suppress":
      return "final_would_suppress";
    case "would_delay":
      return "final_would_delay";
    case "blocked_by_gate":
      return "final_blocked_by_gate";
    case "no_candidate":
      return "final_no_candidate";
  }
}

function finalStepStatus(action: MicroResponseDryRunFinalAction): MicroResponseDryRunTraceStepStatus {
  switch (action) {
    case "would_allow":
      return "passed";
    case "would_delay":
      return "warning";
    case "would_suppress":
    case "blocked_by_gate":
    case "no_candidate":
      return "blocked";
  }
}

function contextSummary(
  decision: MicroResponseDryRunScheduleDecision,
  context: BuildContext | undefined,
): Readonly<Record<string, unknown>> {
  return {
    opportunity_detected: context?.opportunity_detected ?? decision.trace.opportunity_detected,
    requested_category: context?.requested_category ?? decision.trace.requested_category,
    duplex_state: context?.duplex_state ?? decision.trace.duplex_state,
    user_speaking: context?.user_speaking ?? null,
    main_voice_state: context?.main_voice_state ?? null,
    playback_active: context?.playback_active ?? null,
    interruption_candidate: context?.interruption_candidate ?? null,
    recent_micro_response_count: context?.recent_micro_response_ids?.length ?? null,
    has_recent_output_trace: Boolean(context?.recent_output_trace),
    has_candidate_input_event: Boolean(context?.candidate_input_event),
    safety_mode: context?.safety_mode ?? null,
    dry_run_enabled: context?.dry_run_enabled ?? decision.trace.dry_run_enabled,
    sensitive_context_omitted: true,
  };
}

function opportunityStep(
  decision: MicroResponseDryRunScheduleDecision,
  context: BuildContext | undefined,
): MicroResponseDryRunTraceStep {
  const blocked = !decision.trace.opportunity_detected || decision.reason === "dry_run_disabled";
  return {
    step_id: "01_opportunity",
    step_kind: blocked ? "opportunity_blocked" : "opportunity_detected",
    status: blocked ? "blocked" : "passed",
    reason: blocked ? decision.reason : "opportunity_available",
    input_summary: {
      opportunity_detected: context?.opportunity_detected ?? decision.trace.opportunity_detected,
      dry_run_enabled: context?.dry_run_enabled ?? decision.trace.dry_run_enabled,
      safety_mode: context?.safety_mode ?? null,
    },
    output_summary: {
      requested_category: context?.requested_category ?? decision.trace.requested_category,
      final_action_if_blocked: blocked ? decision.final_action : null,
    },
    telemetry_labels: ["stage:opportunity", label("status", blocked ? "blocked" : "passed")],
  };
}

function providerStep(decision: MicroResponseDryRunScheduleDecision): MicroResponseDryRunTraceStep {
  const provider = decision.provider_decision;
  if (!provider) {
    return {
      step_id: "02_provider",
      step_kind: "provider_skipped",
      status: "skipped",
      reason: "provider_not_invoked",
      input_summary: {
        requested_category: decision.trace.requested_category,
        provider_called: decision.trace.provider_called,
      },
      output_summary: {
        selected: false,
        scheduler_reason: decision.reason,
      },
      telemetry_labels: ["stage:provider", "status:skipped"],
    };
  }

  const candidate = provider.candidate;
  return {
    step_id: "02_provider",
    step_kind: provider.selected ? "provider_candidate_selected" : "provider_no_candidate",
    status: provider.selected ? "passed" : "blocked",
    reason: provider.selected ? provider.selection_reason : provider.reason,
    input_summary: {
      requested_category: decision.trace.requested_category,
      provider_called: decision.trace.provider_called,
    },
    output_summary: {
      selected: provider.selected,
      provider_reason: provider.reason,
      asset_id: candidate?.asset_id ?? provider.asset_id,
      registry_id: candidate?.registry_id ?? provider.registry_id,
      category: candidate?.category ?? provider.category,
      text_label: candidate?.text_label ?? provider.text_label,
      duration_ms: candidate?.duration_ms ?? provider.duration_ms,
      self_echo_risk: candidate?.self_echo_risk ?? provider.self_echo_risk,
      vad_risk: candidate?.vad_risk ?? provider.vad_risk,
      caution: candidate?.caution ?? provider.caution,
      deferred: candidate?.deferred ?? provider.deferred,
      runtime_enabled: provider.runtime_enabled,
      client_visible: provider.client_visible,
      candidates_count: provider.candidates.length,
      suppressed_count: provider.suppressed.length,
      validation_ok: provider.validation.ok,
      runtime_side_effect: provider.runtime_side_effect,
    },
    telemetry_labels: ["stage:provider", label("reason", provider.reason)],
  };
}

function mixerStep(decision: MicroResponseDryRunScheduleDecision): MicroResponseDryRunTraceStep {
  const mixer = decision.mixer_decision;
  if (!mixer) {
    return {
      step_id: "03_mixer",
      step_kind: "mixer_skipped",
      status: "skipped",
      reason: "mixer_not_invoked",
      input_summary: {
        selected_asset_id: decision.selected_asset_id,
      },
      output_summary: {
        scheduler_reason: decision.reason,
      },
      telemetry_labels: ["stage:mixer", "status:skipped"],
    };
  }

  const stepKind: MicroResponseDryRunTraceStepKind =
    mixer.action === "allow"
      ? "mixer_allowed"
      : mixer.action === "delay"
        ? "mixer_delayed"
        : mixer.action === "duck_main"
          ? "mixer_duck_main_blocked"
          : "mixer_suppressed";
  const status: MicroResponseDryRunTraceStepStatus =
    mixer.action === "allow" ? "passed" : mixer.action === "delay" ? "warning" : "blocked";

  return {
    step_id: "03_mixer",
    step_kind: stepKind,
    status,
    reason: mixer.reason,
    input_summary: {
      selected_asset_id: decision.selected_asset_id,
      selected_text_label: decision.selected_text_label,
    },
    output_summary: {
      action: mixer.action,
      reason: mixer.reason,
      safe_to_play_now: mixer.safe_to_play_now,
      required_aec_state: mixer.required_aec_state,
      target_gain: mixer.target_gain,
      fade_ms: mixer.fade_ms,
      max_overlap_ms: mixer.max_overlap_ms,
      runtime_enabled_remains_false: mixer.runtime_enabled_remains_false,
    },
    telemetry_labels: ["stage:mixer", ...mixer.telemetry_labels],
  };
}

function noSelfTriggerStep(decision: MicroResponseDryRunScheduleDecision): MicroResponseDryRunTraceStep {
  const noSelf = decision.no_self_trigger_decision;
  if (!noSelf) {
    return {
      step_id: "04_no_self_trigger",
      step_kind: "no_self_trigger_skipped",
      status: "skipped",
      reason: "no_self_trigger_not_invoked",
      input_summary: {
        selected_asset_id: decision.selected_asset_id,
      },
      output_summary: {
        scheduler_reason: decision.reason,
      },
      telemetry_labels: ["stage:no_self_trigger", "status:skipped"],
    };
  }

  const stepKind: MicroResponseDryRunTraceStepKind =
    noSelf.action === "allow_user_input"
      ? "no_self_trigger_allowed"
      : noSelf.action === "suppress_as_self_echo"
        ? "no_self_trigger_suppressed"
        : noSelf.action === "require_confirmation"
          ? "no_self_trigger_requires_confirmation"
          : "no_self_trigger_delayed";
  const status: MicroResponseDryRunTraceStepStatus =
    noSelf.action === "allow_user_input" ? "passed" : noSelf.action === "delay_decision" ? "warning" : "blocked";

  return {
    step_id: "04_no_self_trigger",
    step_kind: stepKind,
    status,
    reason: noSelf.reason,
    input_summary: {
      selected_asset_id: decision.selected_asset_id,
    },
    output_summary: {
      action: noSelf.action,
      reason: noSelf.reason,
      confidence: noSelf.confidence,
      suppression_window_ms: noSelf.suppression_window_ms,
      matched_output_asset_id: noSelf.matched_output_asset_id,
      matched_output_channel: noSelf.matched_output_channel,
      should_drop_input: noSelf.should_drop_input,
      runtime_enabled_remains_false: noSelf.runtime_enabled_remains_false,
    },
    telemetry_labels: ["stage:no_self_trigger", ...noSelf.telemetry_labels],
  };
}

function finalStep(decision: MicroResponseDryRunScheduleDecision): MicroResponseDryRunTraceStep {
  return {
    step_id: "05_final",
    step_kind: finalStepKind(decision.final_action),
    status: finalStepStatus(decision.final_action),
    reason: decision.reason,
    input_summary: {
      provider_reason: decision.provider_decision?.reason ?? null,
      mixer_action: decision.mixer_decision?.action ?? null,
      no_self_trigger_action: decision.no_self_trigger_decision?.action ?? null,
    },
    output_summary: {
      final_action: decision.final_action,
      reason: decision.reason,
      selected_asset_id: decision.selected_asset_id,
      selected_text_label: decision.selected_text_label,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
    },
    telemetry_labels: ["stage:final", label("final_action", decision.final_action), label("reason", decision.reason)],
  };
}

function outcomeFrom(decision: MicroResponseDryRunScheduleDecision): MicroResponseDryRunTraceOutcome {
  return {
    final_action: decision.final_action,
    reason: decision.reason,
    selected_asset_id: decision.selected_asset_id,
    selected_registry_id: decision.provider_decision?.registry_id ?? null,
    selected_text_label: decision.selected_text_label,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
  };
}

function defaultRedaction(): MicroResponseDryRunTraceRedaction {
  return {
    redacted: true,
    strategy: "metadata_allowlist_and_sensitive_field_omission",
    text_policy: "short_micro_response_text_label_only",
    sensitive_context_omitted: true,
    audio_payload_omitted: false,
    opc_local_paths_omitted: false,
    retained_fields: [
      "asset_id",
      "registry_id",
      "category",
      "selected_text_label",
      "reason",
      "telemetry_labels",
      "final_action",
      "provider_summary",
      "mixer_summary",
      "no_self_trigger_summary",
    ],
    removed_fields: [],
    notes: [
      "Evidence trace is metadata-only.",
      "Full user text, transcripts, local audio paths, audio payloads, and OPC logs are not retained.",
    ],
  };
}

export function buildMicroResponseDryRunEvidenceTrace(
  decision: MicroResponseDryRunScheduleDecision,
  context?: BuildContext,
): MicroResponseDryRunEvidenceTrace {
  const trace: MicroResponseDryRunEvidenceTrace = {
    version: MICRO_RESPONSE_DRY_RUN_EVIDENCE_TRACE_VERSION,
    trace_type: "micro_response_dry_run_evidence",
    source: "micro_response_dry_run_scheduler",
    trace_id: traceIdFor(decision),
    context_summary: contextSummary(decision, context),
    outcome: outcomeFrom(decision),
    steps: [
      opportunityStep(decision, context),
      providerStep(decision),
      mixerStep(decision),
      noSelfTriggerStep(decision),
      finalStep(decision),
    ],
    telemetry_labels: [
      MICRO_RESPONSE_DRY_RUN_EVIDENCE_TRACE_VERSION,
      "internal_evidence_only",
      "redaction_safe",
      "runtime_effect:false",
      "playback_started:false",
      "client_event_emitted:false",
      ...decision.telemetry_labels,
    ],
    redaction: defaultRedaction(),
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
  };
  return redactMicroResponseDryRunTrace(trace);
}

function isAllowedShortTextKey(key: string, value: string): boolean {
  return (key === "text_label" || key === "selected_text_label") && value.length <= 16;
}

function isSensitiveTextKey(key: string): boolean {
  const normalized = key.toLowerCase();
  if (normalized === "text_policy") {
    return false;
  }
  return (
    (normalized.includes("text") && !normalized.endsWith("_hash")) ||
    normalized.includes("transcript") ||
    normalized.includes("prompt") ||
    normalized.includes("utterance") ||
    normalized.includes("message")
  );
}

function redactString(key: string, value: string, stats: RedactionStats): unknown {
  if (value.includes(OPC_AUDIO_PATH_MARKER)) {
    stats.opcLocalPathsOmitted = true;
    stats.removedFields.add(key);
    return "[redacted-opc-local-path]";
  }
  if (isAllowedShortTextKey(key, value)) {
    return value;
  }
  if (isSensitiveTextKey(key)) {
    stats.sensitiveContextOmitted = true;
    stats.removedFields.add(key);
    return `[redacted-text:length=${value.length}]`;
  }
  if (value.length > 120) {
    stats.sensitiveContextOmitted = true;
    stats.removedFields.add(key);
    return `[redacted-long-string:length=${value.length}]`;
  }
  return value;
}

function redactValue(key: string, value: unknown, stats: RedactionStats): unknown | typeof OMIT {
  if (FORBIDDEN_AUDIO_PAYLOAD_FIELDS.has(key)) {
    stats.audioPayloadOmitted = true;
    stats.removedFields.add(key);
    return OMIT;
  }
  if (FORBIDDEN_LOCAL_AUDIO_FIELDS.has(key)) {
    stats.opcLocalPathsOmitted = true;
    stats.removedFields.add(key);
    return OMIT;
  }
  if (typeof value === "string") {
    return redactString(key, value, stats);
  }
  if (Array.isArray(value)) {
    return value
      .map((item, index) => redactValue(`${key}[${index}]`, item, stats))
      .filter((item) => item !== OMIT);
  }
  if (isRecord(value)) {
    const redacted: Record<string, unknown> = {};
    for (const [nestedKey, nestedValue] of Object.entries(value)) {
      const next = redactValue(nestedKey, nestedValue, stats);
      if (next !== OMIT) {
        redacted[nestedKey] = next;
      }
    }
    return redacted;
  }
  return value;
}

export function redactMicroResponseDryRunTrace(
  trace: MicroResponseDryRunEvidenceTrace,
): MicroResponseDryRunEvidenceTrace {
  const stats: RedactionStats = {
    removedFields: new Set<string>(),
    audioPayloadOmitted: false,
    opcLocalPathsOmitted: false,
    sensitiveContextOmitted: true,
  };
  const redacted = redactValue("trace", trace, stats) as MicroResponseDryRunEvidenceTrace;
  return {
    ...redacted,
    outcome: {
      ...redacted.outcome,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
    },
    redaction: {
      ...defaultRedaction(),
      audio_payload_omitted: stats.audioPayloadOmitted,
      opc_local_paths_omitted: stats.opcLocalPathsOmitted,
      sensitive_context_omitted: stats.sensitiveContextOmitted,
      removed_fields: Array.from(stats.removedFields).sort(),
    },
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
  };
}

export function summarizeMicroResponseDryRunTrace(
  trace: MicroResponseDryRunEvidenceTrace,
): MicroResponseDryRunTraceSummary {
  return {
    final_action: trace.outcome.final_action,
    selected_asset_id: trace.outcome.selected_asset_id,
    selected_text_label: trace.outcome.selected_text_label,
    main_blocking_reason: trace.outcome.final_action === "would_allow" ? null : trace.outcome.reason,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    key_telemetry_labels: trace.telemetry_labels.slice(0, 12),
    step_count: trace.steps.length,
    redacted: trace.redaction.redacted,
  };
}

function issue(code: string, path: string, message: string): MicroResponseDryRunTraceValidationIssue {
  return { code, path, message };
}

function collectForbiddenFields(value: unknown, path = "$"): MicroResponseDryRunTraceValidationIssue[] {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectForbiddenFields(item, `${path}[${index}]`));
  }
  if (!isRecord(value)) {
    if (typeof value === "string" && value.includes(OPC_AUDIO_PATH_MARKER)) {
      return [issue("E_OPC_LOCAL_PATH_PRESENT", path, "Trace must not retain OPC-local audio paths.")];
    }
    return [];
  }
  const issues: MicroResponseDryRunTraceValidationIssue[] = [];
  for (const [key, nestedValue] of Object.entries(value)) {
    const nestedPath = `${path}.${key}`;
    if (FORBIDDEN_AUDIO_PAYLOAD_FIELDS.has(key)) {
      issues.push(issue("E_AUDIO_PAYLOAD_FIELD_PRESENT", nestedPath, "Trace must not contain audio payload fields."));
    }
    if (FORBIDDEN_LOCAL_AUDIO_FIELDS.has(key)) {
      issues.push(issue("E_LOCAL_AUDIO_PATH_FIELD_PRESENT", nestedPath, "Trace must not contain local audio path fields."));
    }
    issues.push(...collectForbiddenFields(nestedValue, nestedPath));
  }
  return issues;
}

function hasStepPrefix(steps: readonly MicroResponseDryRunTraceStep[], prefix: string): boolean {
  return steps.some((step) => step.step_kind.startsWith(prefix));
}

export function validateMicroResponseDryRunEvidenceTrace(
  input: unknown,
): MicroResponseDryRunTraceValidationResult {
  const errors: MicroResponseDryRunTraceValidationIssue[] = [];
  const warnings: MicroResponseDryRunTraceValidationIssue[] = [];

  if (!isRecord(input)) {
    return {
      ok: false,
      errors: [issue("E_TRACE_NOT_OBJECT", "$", "Trace must be an object.")],
      warnings: [],
    };
  }

  const trace = input as Partial<MicroResponseDryRunEvidenceTrace>;
  const steps = Array.isArray(trace.steps) ? (trace.steps as MicroResponseDryRunTraceStep[]) : [];
  if (steps.length === 0) {
    errors.push(issue("E_STEPS_MISSING", "$.steps", "Trace must contain steps."));
  }

  const finalSteps = steps.filter((step) => FINAL_STEP_KINDS.has(step.step_kind));
  if (finalSteps.length === 0) {
    errors.push(issue("E_FINAL_STEP_MISSING", "$.steps", "Trace must include one final action step."));
  }

  const seenStepIds = new Set<string>();
  for (const [index, step] of steps.entries()) {
    if (typeof step.step_id !== "string" || step.step_id.length === 0) {
      errors.push(issue("E_STEP_ID_MISSING", `$.steps[${index}].step_id`, "Trace step must include step_id."));
      continue;
    }
    if (seenStepIds.has(step.step_id)) {
      errors.push(issue("E_DUPLICATE_STEP_ID", `$.steps[${index}].step_id`, `Duplicate step_id ${step.step_id}.`));
    }
    seenStepIds.add(step.step_id);
  }

  if (!hasStepPrefix(steps, "provider_")) {
    errors.push(issue("E_PROVIDER_PATH_MISSING", "$.steps", "Trace must include provider path evidence or a skipped provider step."));
  }
  if (!hasStepPrefix(steps, "mixer_")) {
    errors.push(issue("E_MIXER_PATH_MISSING", "$.steps", "Trace must include mixer path evidence or a skipped mixer step."));
  }
  if (!hasStepPrefix(steps, "no_self_trigger_")) {
    errors.push(
      issue("E_NO_SELF_TRIGGER_PATH_MISSING", "$.steps", "Trace must include no-self-trigger path evidence or a skipped step."),
    );
  }

  if (trace.runtime_effect !== false) {
    errors.push(issue("E_RUNTIME_EFFECT_NOT_FALSE", "$.runtime_effect", "Trace runtime_effect must be false."));
  }
  if (trace.playback_started !== false) {
    errors.push(issue("E_PLAYBACK_STARTED_NOT_FALSE", "$.playback_started", "Trace playback_started must be false."));
  }
  if (trace.client_event_emitted !== false) {
    errors.push(
      issue("E_CLIENT_EVENT_EMITTED_NOT_FALSE", "$.client_event_emitted", "Trace client_event_emitted must be false."),
    );
  }
  if (isRecord(trace.outcome)) {
    if (trace.outcome.runtime_effect !== false) {
      errors.push(issue("E_OUTCOME_RUNTIME_EFFECT_NOT_FALSE", "$.outcome.runtime_effect", "Outcome runtime_effect must be false."));
    }
    if (trace.outcome.playback_started !== false) {
      errors.push(
        issue("E_OUTCOME_PLAYBACK_STARTED_NOT_FALSE", "$.outcome.playback_started", "Outcome playback_started must be false."),
      );
    }
    if (trace.outcome.client_event_emitted !== false) {
      errors.push(
        issue(
          "E_OUTCOME_CLIENT_EVENT_EMITTED_NOT_FALSE",
          "$.outcome.client_event_emitted",
          "Outcome client_event_emitted must be false.",
        ),
      );
    }
  } else {
    errors.push(issue("E_OUTCOME_MISSING", "$.outcome", "Trace outcome must exist."));
  }

  if (!isRecord(trace.redaction) || trace.redaction.redacted !== true) {
    errors.push(issue("E_REDACTION_METADATA_MISSING", "$.redaction", "Trace must include redaction metadata."));
  }

  errors.push(...collectForbiddenFields(input));

  if (Array.isArray(trace.telemetry_labels) && trace.telemetry_labels.length === 0) {
    warnings.push(issue("W_TELEMETRY_LABELS_EMPTY", "$.telemetry_labels", "Trace has no telemetry labels."));
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
  };
}
