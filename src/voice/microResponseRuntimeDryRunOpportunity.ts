export const MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_VERSION =
  "micro-response-runtime-dry-run-opportunity-v1" as const;

export const MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE =
  "JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED" as const;

export type MicroResponseRuntimeDryRunOpportunitySource =
  | "manual_explicit"
  | "runtime_state";

export type MicroResponseRuntimeDryRunOpportunitySourceEvent =
  | "manual_explicit"
  | "runtime_state"
  | "short_pause"
  | "long_pause"
  | "speech_ended"
  | "turn_started"
  | "speaking_started"
  | "speaking_stopped"
  | "turn_finished"
  | "fallback_entered"
  | "interrupt_candidate_received"
  | "interrupt_cancelled"
  | "barge_in_detected";

export type MicroResponseRuntimeDryRunOpportunityMainVoiceState =
  | "idle"
  | "starting"
  | "playing"
  | "ending"
  | "unknown";

export type MicroResponseRuntimeDryRunOpportunitySafetyMode =
  | "normal"
  | "boundary_safe"
  | "high_risk_safe"
  | "conservative"
  | "disabled"
  | "unknown";

export type MicroResponseRuntimeDryRunOpportunityAction =
  | "would_create_opportunity"
  | "blocked_by_gate"
  | "blocked_user_speaking"
  | "blocked_main_voice_active"
  | "blocked_interruption_candidate"
  | "blocked_playback_active"
  | "blocked_invalid_input"
  | "blocked_safety_risk";

export type MicroResponseRuntimeDryRunOpportunityReason =
  MicroResponseRuntimeDryRunOpportunityAction;

export interface MicroResponseRuntimeDryRunOpportunityGate {
  readonly env_var: typeof MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE;
  readonly enabled: boolean;
}

export interface MicroResponseRuntimeDryRunOpportunityInput {
  readonly sessionId?: string;
  readonly turnId?: string;
  readonly source: MicroResponseRuntimeDryRunOpportunitySource;
  readonly source_event?: MicroResponseRuntimeDryRunOpportunitySourceEvent;
  readonly main_voice_state?: MicroResponseRuntimeDryRunOpportunityMainVoiceState;
  readonly playback_active?: boolean;
  readonly user_speaking?: boolean;
  readonly user_speaking_confidence?: number;
  readonly interruption_candidate?: boolean;
  readonly recent_micro_response_ids?: readonly string[];
  readonly recent_output_trace_summary?: Readonly<Record<string, unknown>> | null;
  readonly requested_category?: string;
  readonly safety_mode?: MicroResponseRuntimeDryRunOpportunitySafetyMode;
  readonly risk_flag?: string;
  readonly created_at_ms?: number;
}

export interface MicroResponseRuntimeDryRunOpportunitySafeStateSummary {
  readonly main_voice_state: MicroResponseRuntimeDryRunOpportunityMainVoiceState;
  readonly playback_active: boolean;
  readonly user_speaking: boolean;
  readonly user_speaking_confidence: number | null;
  readonly interruption_candidate: boolean;
  readonly recent_micro_response_ids: readonly string[];
  readonly recent_output_trace_summary: Readonly<Record<string, unknown>> | null;
  readonly safety_mode: MicroResponseRuntimeDryRunOpportunitySafetyMode;
  readonly risk_flag: string | null;
}

export interface MicroResponseRuntimeDryRunOpportunityContext {
  readonly version: typeof MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_VERSION;
  readonly context_type: "micro_response_runtime_dry_run_opportunity_context";
  readonly opportunity_id: string;
  readonly source: MicroResponseRuntimeDryRunOpportunitySource;
  readonly source_event: MicroResponseRuntimeDryRunOpportunitySourceEvent;
  readonly sessionId: string;
  readonly turnId: string | null;
  readonly created_at_ms: number;
  readonly requested_category: string | null;
  readonly reason: MicroResponseRuntimeDryRunOpportunityReason;
  readonly state: MicroResponseRuntimeDryRunOpportunitySafeStateSummary;
  readonly dry_run_only: true;
  readonly metadata_only: true;
  readonly observer_safe: true;
  readonly no_scheduler_call: true;
  readonly no_provider_call: true;
  readonly no_mixer_call: true;
  readonly no_no_self_trigger_call: true;
  readonly no_metrics_write: true;
  readonly no_playback: true;
  readonly no_client_event: true;
  readonly runtime_effect: false;
  readonly playback_started: false;
  readonly client_event_emitted: false;
}

export interface MicroResponseRuntimeDryRunOpportunityIssue {
  readonly code: string;
  readonly path: string;
  readonly message: string;
}

export interface MicroResponseRuntimeDryRunOpportunityValidationResult {
  readonly ok: boolean;
  readonly errors: readonly MicroResponseRuntimeDryRunOpportunityIssue[];
  readonly warnings: readonly MicroResponseRuntimeDryRunOpportunityIssue[];
}

export interface MicroResponseRuntimeDryRunOpportunityOptions {
  readonly envLike?: Readonly<Record<string, string | undefined | null>>;
  readonly allow_disabled_for_test?: boolean;
  readonly now?: () => number;
}

export interface MicroResponseRuntimeDryRunOpportunityDecision {
  readonly version: typeof MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_VERSION;
  readonly decision_type: "micro_response_runtime_dry_run_opportunity_decision";
  readonly dry_run_only: true;
  readonly metadata_only: true;
  readonly observer_safe: true;
  readonly no_scheduler_call: true;
  readonly no_provider_call: true;
  readonly no_mixer_call: true;
  readonly no_no_self_trigger_call: true;
  readonly no_metrics_write: true;
  readonly no_playback: true;
  readonly no_client_event: true;
  readonly runtime_effect: false;
  readonly playback_started: false;
  readonly client_event_emitted: false;
  readonly action: MicroResponseRuntimeDryRunOpportunityAction;
  readonly reason: MicroResponseRuntimeDryRunOpportunityReason;
  readonly would_create_opportunity: boolean;
  readonly context: MicroResponseRuntimeDryRunOpportunityContext | null;
  readonly validation: MicroResponseRuntimeDryRunOpportunityValidationResult;
}

const OPC_LOCAL_PATH_MARKER = ["/data", "joi-voice-lab"].join("/");

const ALLOWED_SOURCES = new Set<MicroResponseRuntimeDryRunOpportunitySource>([
  "manual_explicit",
  "runtime_state",
]);

const ALLOWED_SOURCE_EVENTS = new Set<MicroResponseRuntimeDryRunOpportunitySourceEvent>([
  "manual_explicit",
  "runtime_state",
  "short_pause",
  "long_pause",
  "speech_ended",
  "turn_started",
  "speaking_started",
  "speaking_stopped",
  "turn_finished",
  "fallback_entered",
  "interrupt_candidate_received",
  "interrupt_cancelled",
  "barge_in_detected",
]);

const ALLOWED_MAIN_VOICE_STATES = new Set<MicroResponseRuntimeDryRunOpportunityMainVoiceState>([
  "idle",
  "starting",
  "playing",
  "ending",
  "unknown",
]);

const ALLOWED_SAFETY_MODES = new Set<MicroResponseRuntimeDryRunOpportunitySafetyMode>([
  "normal",
  "boundary_safe",
  "high_risk_safe",
  "conservative",
  "disabled",
  "unknown",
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
  "base64_audio",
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
  "private_user_content",
  "credential",
  "credentials",
]);

const SIDE_EFFECT_TRUE_KEYS = new Set([
  "scheduler_called",
  "provider_called",
  "mixer_called",
  "no_self_trigger_called",
  "metrics_written",
  ["debug", "snapshot", "attached"].join("_"),
  [["diag", "nostics"].join(""), "attached"].join("_"),
  "endpoint_called",
  "websocket_emitted",
  "client_event_sent",
]);

const REQUIRED_TRUE_FLAGS = [
  "dry_run_only",
  "metadata_only",
  "observer_safe",
  "no_scheduler_call",
  "no_provider_call",
  "no_mixer_call",
  "no_no_self_trigger_call",
  "no_metrics_write",
  "no_playback",
  "no_client_event",
] as const;

const REQUIRED_FALSE_FLAGS = [
  "runtime_effect",
  "playback_started",
  "client_event_emitted",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function issue(code: string, path: string, message: string): MicroResponseRuntimeDryRunOpportunityIssue {
  return { code, path, message };
}

function validation(
  errors: readonly MicroResponseRuntimeDryRunOpportunityIssue[] = [],
  warnings: readonly MicroResponseRuntimeDryRunOpportunityIssue[] = [],
): MicroResponseRuntimeDryRunOpportunityValidationResult {
  return { ok: errors.length === 0, errors, warnings };
}

function makeDecision(
  action: MicroResponseRuntimeDryRunOpportunityAction,
  context: MicroResponseRuntimeDryRunOpportunityContext | null,
  validationResult: MicroResponseRuntimeDryRunOpportunityValidationResult = validation(),
): MicroResponseRuntimeDryRunOpportunityDecision {
  return {
    version: MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_VERSION,
    decision_type: "micro_response_runtime_dry_run_opportunity_decision",
    dry_run_only: true,
    metadata_only: true,
    observer_safe: true,
    no_scheduler_call: true,
    no_provider_call: true,
    no_mixer_call: true,
    no_no_self_trigger_call: true,
    no_metrics_write: true,
    no_playback: true,
    no_client_event: true,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    action,
    reason: action,
    would_create_opportunity: action === "would_create_opportunity",
    context,
    validation: validationResult,
  };
}

function normalizeSource(value: unknown): MicroResponseRuntimeDryRunOpportunitySource {
  return value === "runtime_state" ? "runtime_state" : "manual_explicit";
}

function normalizeSourceEvent(
  value: unknown,
  source: MicroResponseRuntimeDryRunOpportunitySource,
): MicroResponseRuntimeDryRunOpportunitySourceEvent {
  if (typeof value === "string" && ALLOWED_SOURCE_EVENTS.has(value as MicroResponseRuntimeDryRunOpportunitySourceEvent)) {
    return value as MicroResponseRuntimeDryRunOpportunitySourceEvent;
  }
  return source;
}

function normalizeMainVoiceState(value: unknown): MicroResponseRuntimeDryRunOpportunityMainVoiceState {
  if (typeof value === "string" && ALLOWED_MAIN_VOICE_STATES.has(value as MicroResponseRuntimeDryRunOpportunityMainVoiceState)) {
    return value as MicroResponseRuntimeDryRunOpportunityMainVoiceState;
  }
  return "unknown";
}

function normalizeSafetyMode(value: unknown): MicroResponseRuntimeDryRunOpportunitySafetyMode {
  if (typeof value === "string" && ALLOWED_SAFETY_MODES.has(value as MicroResponseRuntimeDryRunOpportunitySafetyMode)) {
    return value as MicroResponseRuntimeDryRunOpportunitySafetyMode;
  }
  return "unknown";
}

function boundedNumber(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.max(0, Math.min(1, value));
}

function safeString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function safeStringArray(value: unknown): readonly string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .map((item) => item.trim());
}

function isRawTextLikeKey(normalizedKey: string): boolean {
  if (
    normalizedKey === "context_type" ||
    normalizedKey.endsWith("_hash") ||
    normalizedKey.endsWith("_length") ||
    normalizedKey.endsWith("_label")
  ) {
    return false;
  }
  return (
    normalizedKey === "text" ||
    normalizedKey.startsWith("text_") ||
    normalizedKey.endsWith("_text") ||
    normalizedKey.includes("_text_")
  );
}

function collectForbiddenFields(
  value: unknown,
  path = "$",
): MicroResponseRuntimeDryRunOpportunityIssue[] {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectForbiddenFields(item, `${path}[${index}]`));
  }
  if (!isRecord(value)) {
    if (typeof value === "string" && value.includes(OPC_LOCAL_PATH_MARKER)) {
      return [
        issue(
          "E_OPC_LOCAL_PATH_PRESENT",
          path,
          "Opportunity input/context must not retain OPC-local paths.",
        ),
      ];
    }
    return [];
  }

  const errors: MicroResponseRuntimeDryRunOpportunityIssue[] = [];
  for (const [key, nestedValue] of Object.entries(value)) {
    const nestedPath = `${path}.${key}`;
    const normalizedKey = key.toLowerCase();

    if (FORBIDDEN_EXACT_KEYS.has(normalizedKey)) {
      errors.push(
        issue(
          "E_FORBIDDEN_FIELD_PRESENT",
          nestedPath,
          "Opportunity input/context contains a forbidden raw, audio, provider, prompt, or local-path field.",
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
          "E_RAW_TRANSCRIPT_FIELD_PRESENT",
          nestedPath,
          "Opportunity input/context must not contain raw transcript fields.",
        ),
      );
    }

    if (isRawTextLikeKey(normalizedKey)) {
      errors.push(
        issue(
          "E_RAW_TEXT_FIELD_PRESENT",
          nestedPath,
          "Opportunity input/context must not retain raw or long text fields.",
        ),
      );
    }

    if (normalizedKey.includes("audio") && normalizedKey !== "no_audio_playback") {
      errors.push(
        issue(
          "E_AUDIO_FIELD_PRESENT",
          nestedPath,
          "Opportunity input/context must not contain audio payload, URL, path, or binary fields.",
        ),
      );
    }

    if (normalizedKey === "runtime_effect" && nestedValue !== false) {
      errors.push(issue("E_RUNTIME_EFFECT_CLAIM", nestedPath, "Opportunity context must keep runtime_effect=false."));
    }
    if (normalizedKey === "playback_started" && nestedValue !== false) {
      errors.push(issue("E_PLAYBACK_STARTED_CLAIM", nestedPath, "Opportunity context must keep playback_started=false."));
    }
    if (normalizedKey === "client_event_emitted" && nestedValue !== false) {
      errors.push(
        issue("E_CLIENT_EVENT_EMITTED_CLAIM", nestedPath, "Opportunity context must keep client_event_emitted=false."),
      );
    }
    if (SIDE_EFFECT_TRUE_KEYS.has(normalizedKey) && nestedValue === true) {
      errors.push(
        issue(
          "E_SIDE_EFFECT_CLAIM",
          nestedPath,
          "Opportunity input/context must not claim scheduler, provider, metrics, snapshot, endpoint, or client side effects.",
        ),
      );
    }

    errors.push(...collectForbiddenFields(nestedValue, nestedPath));
  }
  return errors;
}

function validateInputShape(input: unknown): MicroResponseRuntimeDryRunOpportunityValidationResult {
  const errors: MicroResponseRuntimeDryRunOpportunityIssue[] = [];
  if (!isRecord(input)) {
    return validation([
      issue("E_INPUT_NOT_OBJECT", "$", "Opportunity input must be an object containing redaction-safe runtime metadata."),
    ]);
  }

  if (typeof input.sessionId !== "string" || input.sessionId.trim().length === 0) {
    errors.push(issue("E_SESSION_ID_REQUIRED", "$.sessionId", "Opportunity input requires a non-empty sessionId."));
  }
  if (typeof input.source !== "string" || !ALLOWED_SOURCES.has(input.source as MicroResponseRuntimeDryRunOpportunitySource)) {
    errors.push(issue("E_SOURCE_INVALID", "$.source", "Opportunity input source must be manual_explicit or runtime_state."));
  }
  if (
    input.source_event !== undefined &&
    (typeof input.source_event !== "string" ||
      !ALLOWED_SOURCE_EVENTS.has(input.source_event as MicroResponseRuntimeDryRunOpportunitySourceEvent))
  ) {
    errors.push(issue("E_SOURCE_EVENT_INVALID", "$.source_event", "Opportunity source_event is not allowed."));
  }
  if (
    input.main_voice_state !== undefined &&
    (typeof input.main_voice_state !== "string" ||
      !ALLOWED_MAIN_VOICE_STATES.has(input.main_voice_state as MicroResponseRuntimeDryRunOpportunityMainVoiceState))
  ) {
    errors.push(issue("E_MAIN_VOICE_STATE_INVALID", "$.main_voice_state", "main_voice_state is not allowed."));
  }
  if (
    input.safety_mode !== undefined &&
    (typeof input.safety_mode !== "string" ||
      !ALLOWED_SAFETY_MODES.has(input.safety_mode as MicroResponseRuntimeDryRunOpportunitySafetyMode))
  ) {
    errors.push(issue("E_SAFETY_MODE_INVALID", "$.safety_mode", "safety_mode is not allowed."));
  }

  errors.push(...collectForbiddenFields(input));
  return validation(errors);
}

function createOpportunityId(
  input: MicroResponseRuntimeDryRunOpportunityInput,
  sourceEvent: MicroResponseRuntimeDryRunOpportunitySourceEvent,
  createdAtMs: number,
): string {
  const sessionId = safeString(input.sessionId) ?? "missing-session";
  const turnPart = safeString(input.turnId) ?? "no-turn";
  return `micro_response_opportunity:${sessionId}:${turnPart}:${sourceEvent}:${createdAtMs}`;
}

function isSafetyRisk(input: MicroResponseRuntimeDryRunOpportunityInput): boolean {
  if (input.safety_mode === "disabled" || input.safety_mode === "high_risk_safe") return true;
  if (typeof input.risk_flag === "string" && input.risk_flag !== "" && input.risk_flag !== "none") return true;
  return false;
}

function isMainVoiceActive(state: MicroResponseRuntimeDryRunOpportunityMainVoiceState): boolean {
  return state === "starting" || state === "playing";
}

function isOpportunityAccessEnabled(options: MicroResponseRuntimeDryRunOpportunityOptions = {}): boolean {
  return options.allow_disabled_for_test === true || isMicroResponseRuntimeDryRunOpportunityEnabled(options.envLike ?? process.env);
}

export function isMicroResponseRuntimeDryRunOpportunityEnabled(
  envLike: Readonly<Record<string, string | undefined | null>> = process.env,
): boolean {
  return envLike[MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE] === "true";
}

export function resolveMicroResponseRuntimeDryRunOpportunityGate(
  envLike: Readonly<Record<string, string | undefined | null>> = process.env,
): MicroResponseRuntimeDryRunOpportunityGate {
  return {
    env_var: MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE,
    enabled: isMicroResponseRuntimeDryRunOpportunityEnabled(envLike),
  };
}

export function createMicroResponseRuntimeDryRunOpportunityNoop(
  reason: Exclude<MicroResponseRuntimeDryRunOpportunityAction, "would_create_opportunity"> = "blocked_by_gate",
  validationResult: MicroResponseRuntimeDryRunOpportunityValidationResult = validation(),
): MicroResponseRuntimeDryRunOpportunityDecision {
  return makeDecision(reason, null, validationResult);
}

export function validateMicroResponseRuntimeDryRunOpportunityInput(
  input: unknown,
): MicroResponseRuntimeDryRunOpportunityValidationResult {
  return validateInputShape(input);
}

export function createMicroResponseRuntimeDryRunOpportunityContext(
  input: MicroResponseRuntimeDryRunOpportunityInput,
  options: MicroResponseRuntimeDryRunOpportunityOptions = {},
): MicroResponseRuntimeDryRunOpportunityContext {
  const source = normalizeSource(input.source);
  const sourceEvent = normalizeSourceEvent(input.source_event, source);
  const createdAtMs = input.created_at_ms ?? options.now?.() ?? Date.now();
  const mainVoiceState = normalizeMainVoiceState(input.main_voice_state);
  const safetyMode = normalizeSafetyMode(input.safety_mode);

  return {
    version: MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_VERSION,
    context_type: "micro_response_runtime_dry_run_opportunity_context",
    opportunity_id: createOpportunityId(input, sourceEvent, createdAtMs),
    source,
    source_event: sourceEvent,
    sessionId: safeString(input.sessionId) ?? "",
    turnId: safeString(input.turnId),
    created_at_ms: createdAtMs,
    requested_category: safeString(input.requested_category),
    reason: "would_create_opportunity",
    state: {
      main_voice_state: mainVoiceState,
      playback_active: input.playback_active === true,
      user_speaking: input.user_speaking === true,
      user_speaking_confidence: boundedNumber(input.user_speaking_confidence),
      interruption_candidate: input.interruption_candidate === true,
      recent_micro_response_ids: safeStringArray(input.recent_micro_response_ids),
      recent_output_trace_summary: isRecord(input.recent_output_trace_summary) ? input.recent_output_trace_summary : null,
      safety_mode: safetyMode,
      risk_flag: safeString(input.risk_flag),
    },
    dry_run_only: true,
    metadata_only: true,
    observer_safe: true,
    no_scheduler_call: true,
    no_provider_call: true,
    no_mixer_call: true,
    no_no_self_trigger_call: true,
    no_metrics_write: true,
    no_playback: true,
    no_client_event: true,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
  };
}

export function validateMicroResponseRuntimeDryRunOpportunityContext(
  context: unknown,
): MicroResponseRuntimeDryRunOpportunityValidationResult {
  const errors: MicroResponseRuntimeDryRunOpportunityIssue[] = [];
  if (!isRecord(context)) {
    return validation([
      issue("E_CONTEXT_NOT_OBJECT", "$", "Opportunity context must be an object."),
    ]);
  }

  if (context.version !== MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_VERSION) {
    errors.push(issue("E_VERSION_INVALID", "$.version", "Opportunity context version is invalid."));
  }
  if (context.context_type !== "micro_response_runtime_dry_run_opportunity_context") {
    errors.push(issue("E_CONTEXT_TYPE_INVALID", "$.context_type", "Opportunity context_type is invalid."));
  }
  if (typeof context.opportunity_id !== "string" || context.opportunity_id.length === 0) {
    errors.push(issue("E_OPPORTUNITY_ID_REQUIRED", "$.opportunity_id", "Opportunity context requires opportunity_id."));
  }
  if (typeof context.sessionId !== "string" || context.sessionId.trim().length === 0) {
    errors.push(issue("E_SESSION_ID_REQUIRED", "$.sessionId", "Opportunity context requires a non-empty sessionId."));
  }
  if (typeof context.source !== "string" || !ALLOWED_SOURCES.has(context.source as MicroResponseRuntimeDryRunOpportunitySource)) {
    errors.push(issue("E_SOURCE_INVALID", "$.source", "Opportunity context source is invalid."));
  }
  if (
    typeof context.source_event !== "string" ||
    !ALLOWED_SOURCE_EVENTS.has(context.source_event as MicroResponseRuntimeDryRunOpportunitySourceEvent)
  ) {
    errors.push(issue("E_SOURCE_EVENT_INVALID", "$.source_event", "Opportunity context source_event is invalid."));
  }
  if (context.reason !== "would_create_opportunity") {
    errors.push(issue("E_REASON_INVALID", "$.reason", "Allowed opportunity contexts must use would_create_opportunity."));
  }

  for (const flag of REQUIRED_TRUE_FLAGS) {
    if (context[flag] !== true) {
      errors.push(issue("E_REQUIRED_TRUE_FLAG_INVALID", `$.${flag}`, `${flag} must be true.`));
    }
  }
  for (const flag of REQUIRED_FALSE_FLAGS) {
    if (context[flag] !== false) {
      errors.push(issue("E_REQUIRED_FALSE_FLAG_INVALID", `$.${flag}`, `${flag} must be false.`));
    }
  }

  errors.push(...collectForbiddenFields(context));
  return validation(errors);
}

export function evaluateMicroResponseRuntimeDryRunOpportunity(
  input: MicroResponseRuntimeDryRunOpportunityInput,
  options: MicroResponseRuntimeDryRunOpportunityOptions = {},
): MicroResponseRuntimeDryRunOpportunityDecision {
  if (!isOpportunityAccessEnabled(options)) {
    return createMicroResponseRuntimeDryRunOpportunityNoop("blocked_by_gate");
  }

  const inputValidation = validateMicroResponseRuntimeDryRunOpportunityInput(input);
  if (!inputValidation.ok) {
    return createMicroResponseRuntimeDryRunOpportunityNoop("blocked_invalid_input", inputValidation);
  }

  if (input.user_speaking === true) {
    return createMicroResponseRuntimeDryRunOpportunityNoop("blocked_user_speaking");
  }
  if (input.interruption_candidate === true) {
    return createMicroResponseRuntimeDryRunOpportunityNoop("blocked_interruption_candidate");
  }
  if (input.playback_active === true) {
    return createMicroResponseRuntimeDryRunOpportunityNoop("blocked_playback_active");
  }

  const mainVoiceState = normalizeMainVoiceState(input.main_voice_state);
  if (isMainVoiceActive(mainVoiceState)) {
    return createMicroResponseRuntimeDryRunOpportunityNoop("blocked_main_voice_active");
  }
  if (isSafetyRisk(input)) {
    return createMicroResponseRuntimeDryRunOpportunityNoop("blocked_safety_risk");
  }

  const context = createMicroResponseRuntimeDryRunOpportunityContext(input, options);
  const contextValidation = validateMicroResponseRuntimeDryRunOpportunityContext(context);
  if (!contextValidation.ok) {
    return createMicroResponseRuntimeDryRunOpportunityNoop("blocked_invalid_input", contextValidation);
  }
  return makeDecision("would_create_opportunity", context, contextValidation);
}

export function explainMicroResponseRuntimeDryRunOpportunity(
  decisionOrContext: MicroResponseRuntimeDryRunOpportunityDecision | MicroResponseRuntimeDryRunOpportunityContext,
): readonly string[] {
  if ("decision_type" in decisionOrContext) {
    return [
      `action:${decisionOrContext.action}`,
      `reason:${decisionOrContext.reason}`,
      "dry_run_only:true",
      "metadata_only:true",
      "no_scheduler_call:true",
      "no_metrics_write:true",
      "no_playback:true",
      "no_client_event:true",
    ];
  }
  return [
    "action:would_create_opportunity",
    `source:${decisionOrContext.source}`,
    `source_event:${decisionOrContext.source_event}`,
    "dry_run_only:true",
    "metadata_only:true",
    "no_scheduler_call:true",
    "no_metrics_write:true",
    "no_playback:true",
    "no_client_event:true",
  ];
}
