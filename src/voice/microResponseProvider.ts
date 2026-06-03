import {
  explainMicroResponseSuppression,
  filterMicroResponseCandidates,
  listActiveMicroResponseAssets,
  listDeferredMicroResponseAssets,
  listExcludedMicroResponseAssets,
  parseMicroResponseAssetRegistry,
  selectMicroResponseCandidate,
  validateMicroResponseAssetRegistry,
} from "./microResponseAssetRegistry.js";
import type {
  MicroResponseAssetEntry,
  MicroResponseAssetRegistry,
  MicroResponseRegistryValidationIssue,
  MicroResponseRegistryValidationResult,
  MicroResponseRiskLevel,
  MicroResponseSelectionContext,
  MicroResponseSuppressedAsset,
  MicroResponseSuppressionReason,
} from "./microResponseAssetRegistry.js";

export const MICRO_RESPONSE_PROVIDER_VERSION = "micro-response-provider-v1" as const;

export type MicroResponseProviderStatusCode = "ready" | "invalid";
export type MicroResponseDecisionReason = "selected" | "no_candidate" | "registry_invalid";
export type MicroResponseProviderRuntimeSideEffect = "none";
export type MicroResponseProviderSuppressionReason =
  | MicroResponseSuppressionReason
  | MicroResponseDecisionReason
  | "caution_reroll_required"
  | "not_default_selectable";

export interface MicroResponseProviderConfig {
  readonly provider_id?: string;
  readonly defaultContext?: MicroResponseSelectionContext;
}

export interface MicroResponseRequest extends MicroResponseSelectionContext {
  readonly request_id?: string;
}

export interface MicroResponseProviderValidation {
  readonly ok: boolean;
  readonly registry_valid: boolean;
  readonly provider_ready: boolean;
  readonly errors: readonly MicroResponseRegistryValidationIssue[];
  readonly warnings: readonly MicroResponseRegistryValidationIssue[];
}

export interface MicroResponseCandidate {
  readonly asset_id: string;
  readonly registry_id: string;
  readonly category: string;
  readonly text_label: string;
  readonly local_audio_path: string;
  readonly audio_sha256: string;
  readonly duration_ms: number;
  readonly self_echo_risk: MicroResponseRiskLevel | string;
  readonly vad_risk: MicroResponseRiskLevel | string;
  readonly recommended_gain: string;
  readonly ducking_need: string;
  readonly runtime_enabled: false;
  readonly client_visible: false;
  readonly caution: boolean;
  readonly deferred: boolean;
  readonly selection_reason: string;
}

export interface MicroResponseProviderSuppression {
  readonly asset_id: string;
  readonly registry_id: string;
  readonly category: string | null;
  readonly text_label: string;
  readonly local_audio_path: string | null;
  readonly audio_sha256: string | null;
  readonly duration_ms: number | null;
  readonly self_echo_risk: MicroResponseRiskLevel | string | null;
  readonly vad_risk: MicroResponseRiskLevel | string | null;
  readonly recommended_gain: string | null;
  readonly ducking_need: string | null;
  readonly reasons: readonly MicroResponseProviderSuppressionReason[];
  readonly suppression_reason: readonly MicroResponseProviderSuppressionReason[];
  readonly runtime_enabled: false;
  readonly client_visible: false;
  readonly caution: boolean;
  readonly deferred: boolean;
}

export interface MicroResponseDecision {
  readonly selected: boolean;
  readonly reason: MicroResponseDecisionReason;
  readonly selection_reason: string;
  readonly suppression_reason: readonly MicroResponseProviderSuppressionReason[];
  readonly request_id: string | null;
  readonly candidate: MicroResponseCandidate | null;
  readonly candidates: readonly MicroResponseCandidate[];
  readonly suppressed: readonly MicroResponseProviderSuppression[];
  readonly asset_id: string | null;
  readonly registry_id: string | null;
  readonly category: string | null;
  readonly text_label: string | null;
  readonly local_audio_path: string | null;
  readonly audio_sha256: string | null;
  readonly duration_ms: number | null;
  readonly self_echo_risk: MicroResponseRiskLevel | string | null;
  readonly vad_risk: MicroResponseRiskLevel | string | null;
  readonly recommended_gain: string | null;
  readonly ducking_need: string | null;
  readonly runtime_enabled: false;
  readonly client_visible: false;
  readonly caution: boolean;
  readonly deferred: boolean;
  readonly validation: MicroResponseProviderValidation;
  readonly runtime_side_effect: MicroResponseProviderRuntimeSideEffect;
}

export interface MicroResponseCandidateList {
  readonly candidates: readonly MicroResponseCandidate[];
  readonly suppressed: readonly MicroResponseProviderSuppression[];
  readonly count: number;
  readonly active_count: number;
  readonly excluded_count: number;
  readonly caution_count: number;
  readonly deferred_count: number;
  readonly validation: MicroResponseProviderValidation;
  readonly runtime_enabled: false;
  readonly client_visible: false;
  readonly runtime_side_effect: MicroResponseProviderRuntimeSideEffect;
}

export interface MicroResponseProviderStatus {
  readonly provider_id: string;
  readonly version: typeof MICRO_RESPONSE_PROVIDER_VERSION;
  readonly status: MicroResponseProviderStatusCode;
  readonly registry_id: string | null;
  readonly registry_version: string | null;
  readonly active_count: number;
  readonly excluded_count: number;
  readonly caution_count: number;
  readonly deferred_count: number;
  readonly runtime_enabled: false;
  readonly client_visible: false;
  readonly validation: MicroResponseProviderValidation;
  readonly runtime_side_effect: MicroResponseProviderRuntimeSideEffect;
}

export interface MicroResponseProvider {
  requestMicroResponse(context?: MicroResponseRequest): MicroResponseDecision;
  listAvailableMicroResponses(context?: MicroResponseRequest): MicroResponseCandidateList;
  explainSuppression(context?: MicroResponseRequest): readonly MicroResponseProviderSuppression[];
  validateRegistry(): MicroResponseRegistryValidationResult;
  validate(): MicroResponseProviderValidation;
  getStatus(): MicroResponseProviderStatus;
}

const DEFAULT_PROVIDER_ID = "joi_micro_response_provider_internal_metadata_v1";

function isCautionEntry(entry: MicroResponseAssetEntry): boolean {
  return (
    entry.registry_status.includes("caution") ||
    entry.registry_status.includes("reroll_required") ||
    entry.registry_tier.includes("caution") ||
    entry.registry_tier.includes("reroll_required")
  );
}

function isDeferredEntry(entry: MicroResponseAssetEntry): boolean {
  return entry.registry_status.includes("deferred") || entry.registry_tier.includes("deferred");
}

function isSelectableDeferredEntry(entry: unknown): entry is MicroResponseAssetEntry {
  if (typeof entry !== "object" || entry === null) {
    return false;
  }
  const candidate = entry as Partial<MicroResponseAssetEntry>;
  return (
    typeof candidate.registry_id === "string" &&
    typeof candidate.asset_id === "string" &&
    typeof candidate.category === "string" &&
    typeof candidate.text_label === "string" &&
    typeof candidate.local_audio_path === "string" &&
    typeof candidate.audio_sha256 === "string" &&
    typeof candidate.duration_ms === "number" &&
    typeof candidate.self_echo_risk === "string" &&
    typeof candidate.vad_risk === "string" &&
    typeof candidate.recommended_gain === "string" &&
    typeof candidate.ducking_need === "string" &&
    candidate.runtime_enabled === false &&
    candidate.client_visible === false
  );
}

function makeProviderValidation(result: MicroResponseRegistryValidationResult): MicroResponseProviderValidation {
  return {
    ok: result.ok,
    registry_valid: result.ok,
    provider_ready: result.ok,
    errors: result.errors,
    warnings: result.warnings,
  };
}

function makeRegistryValidationResult(
  errors: readonly MicroResponseRegistryValidationIssue[],
  warnings: readonly MicroResponseRegistryValidationIssue[] = [],
): MicroResponseRegistryValidationResult {
  return { ok: errors.length === 0, errors, warnings };
}

function mergeSelectionContext(
  defaultContext: MicroResponseSelectionContext | undefined,
  request: MicroResponseRequest | undefined,
): MicroResponseSelectionContext {
  const { request_id: _requestId, ...requestContext } = request ?? {};
  return { ...(defaultContext ?? {}), ...requestContext };
}

function requestIdFrom(request: MicroResponseRequest | undefined): string | null {
  return typeof request?.request_id === "string" && request.request_id.length > 0 ? request.request_id : null;
}

function selectionReasonFor(entry: MicroResponseAssetEntry): string {
  if (isCautionEntry(entry)) {
    return "selected_metadata_caution_reroll_required_not_default_selectable";
  }
  if (isDeferredEntry(entry)) {
    return "selected_metadata_deferred_candidate";
  }
  return "selected_metadata_candidate";
}

function candidateFromEntry(entry: MicroResponseAssetEntry): MicroResponseCandidate {
  return {
    asset_id: entry.asset_id,
    registry_id: entry.registry_id,
    category: entry.category,
    text_label: entry.text_label,
    local_audio_path: entry.local_audio_path,
    audio_sha256: entry.audio_sha256,
    duration_ms: entry.duration_ms,
    self_echo_risk: entry.self_echo_risk,
    vad_risk: entry.vad_risk,
    recommended_gain: entry.recommended_gain,
    ducking_need: entry.ducking_need,
    runtime_enabled: false,
    client_visible: false,
    caution: isCautionEntry(entry),
    deferred: isDeferredEntry(entry),
    selection_reason: selectionReasonFor(entry),
  };
}

function emptySuppressionFromSelection(suppressed: MicroResponseSuppressedAsset): MicroResponseProviderSuppression {
  return {
    asset_id: suppressed.asset_id,
    registry_id: suppressed.registry_id,
    category: null,
    text_label: suppressed.text_label,
    local_audio_path: null,
    audio_sha256: null,
    duration_ms: null,
    self_echo_risk: null,
    vad_risk: null,
    recommended_gain: null,
    ducking_need: null,
    reasons: suppressed.reasons,
    suppression_reason: suppressed.reasons,
    runtime_enabled: false,
    client_visible: false,
    caution: false,
    deferred: false,
  };
}

function suppressionFromEntry(
  entry: MicroResponseAssetEntry,
  reasons: readonly MicroResponseProviderSuppressionReason[],
): MicroResponseProviderSuppression {
  return {
    asset_id: entry.asset_id,
    registry_id: entry.registry_id,
    category: entry.category,
    text_label: entry.text_label,
    local_audio_path: entry.local_audio_path,
    audio_sha256: entry.audio_sha256,
    duration_ms: entry.duration_ms,
    self_echo_risk: entry.self_echo_risk,
    vad_risk: entry.vad_risk,
    recommended_gain: entry.recommended_gain,
    ducking_need: entry.ducking_need,
    reasons,
    suppression_reason: reasons,
    runtime_enabled: false,
    client_visible: false,
    caution: isCautionEntry(entry),
    deferred: isDeferredEntry(entry),
  };
}

function suppressionFromSelection(
  suppressed: MicroResponseSuppressedAsset,
  entryById: ReadonlyMap<string, MicroResponseAssetEntry>,
): MicroResponseProviderSuppression {
  const entry = entryById.get(suppressed.registry_id) ?? entryById.get(suppressed.asset_id);
  return entry ? suppressionFromEntry(entry, suppressed.reasons) : emptySuppressionFromSelection(suppressed);
}

function poolForExplanation(registry: MicroResponseAssetRegistry): readonly MicroResponseAssetEntry[] {
  return [
    ...registry.entries,
    ...(registry.caution_entries ?? []),
    ...(registry.deferred_entries ?? []).filter(isSelectableDeferredEntry),
  ];
}

function entryMapFor(registry: MicroResponseAssetRegistry): ReadonlyMap<string, MicroResponseAssetEntry> {
  const entries = poolForExplanation(registry);
  return new Map(entries.flatMap((entry) => [[entry.registry_id, entry], [entry.asset_id, entry]]));
}

function noCandidateDecision(
  reason: MicroResponseDecisionReason,
  selectionReason: string,
  request: MicroResponseRequest | undefined,
  validation: MicroResponseProviderValidation,
  candidates: readonly MicroResponseCandidate[] = [],
  suppressed: readonly MicroResponseProviderSuppression[] = [],
): MicroResponseDecision {
  return {
    selected: false,
    reason,
    selection_reason: selectionReason,
    suppression_reason: [reason],
    request_id: requestIdFrom(request),
    candidate: null,
    candidates,
    suppressed,
    asset_id: null,
    registry_id: null,
    category: null,
    text_label: null,
    local_audio_path: null,
    audio_sha256: null,
    duration_ms: null,
    self_echo_risk: null,
    vad_risk: null,
    recommended_gain: null,
    ducking_need: null,
    runtime_enabled: false,
    client_visible: false,
    caution: false,
    deferred: false,
    validation,
    runtime_side_effect: "none",
  };
}

function selectedDecision(
  candidate: MicroResponseCandidate,
  request: MicroResponseRequest | undefined,
  validation: MicroResponseProviderValidation,
  candidates: readonly MicroResponseCandidate[],
  suppressed: readonly MicroResponseProviderSuppression[],
): MicroResponseDecision {
  const suppressionReason: MicroResponseProviderSuppressionReason[] = candidate.caution
    ? ["caution_reroll_required", "not_default_selectable"]
    : [];
  return {
    selected: true,
    reason: "selected",
    selection_reason: candidate.selection_reason,
    suppression_reason: suppressionReason,
    request_id: requestIdFrom(request),
    candidate,
    candidates,
    suppressed,
    asset_id: candidate.asset_id,
    registry_id: candidate.registry_id,
    category: candidate.category,
    text_label: candidate.text_label,
    local_audio_path: candidate.local_audio_path,
    audio_sha256: candidate.audio_sha256,
    duration_ms: candidate.duration_ms,
    self_echo_risk: candidate.self_echo_risk,
    vad_risk: candidate.vad_risk,
    recommended_gain: candidate.recommended_gain,
    ducking_need: candidate.ducking_need,
    runtime_enabled: false,
    client_visible: false,
    caution: candidate.caution,
    deferred: candidate.deferred,
    validation,
    runtime_side_effect: "none",
  };
}

function makeProvider(
  registry: MicroResponseAssetRegistry | null,
  registryValidation: MicroResponseRegistryValidationResult,
  options: MicroResponseProviderConfig = {},
): MicroResponseProvider {
  const validation = makeProviderValidation(registryValidation);
  const providerId = options.provider_id ?? DEFAULT_PROVIDER_ID;

  return {
    requestMicroResponse(request: MicroResponseRequest = {}): MicroResponseDecision {
      if (!registry || !validation.ok) {
        return noCandidateDecision("registry_invalid", "registry_validation_failed", request, validation);
      }

      const context = mergeSelectionContext(options.defaultContext, request);
      const selection = selectMicroResponseCandidate(registry, context);
      const entryById = entryMapFor(registry);
      const candidates = selection.candidates.map(candidateFromEntry);
      const suppressed = selection.suppressed.map((entry) => suppressionFromSelection(entry, entryById));

      if (!selection.selected) {
        return noCandidateDecision("no_candidate", selection.explanation, request, validation, candidates, suppressed);
      }

      return selectedDecision(candidateFromEntry(selection.selected), request, validation, candidates, suppressed);
    },

    listAvailableMicroResponses(request: MicroResponseRequest = {}): MicroResponseCandidateList {
      if (!registry || !validation.ok) {
        return {
          candidates: [],
          suppressed: [],
          count: 0,
          active_count: 0,
          excluded_count: 0,
          caution_count: 0,
          deferred_count: 0,
          validation,
          runtime_enabled: false,
          client_visible: false,
          runtime_side_effect: "none",
        };
      }

      const context = mergeSelectionContext(options.defaultContext, request);
      const candidates = filterMicroResponseCandidates(registry, context).map(candidateFromEntry);
      const suppressed = this.explainSuppression(request);

      return {
        candidates,
        suppressed,
        count: candidates.length,
        active_count: listActiveMicroResponseAssets(registry).length,
        excluded_count: listExcludedMicroResponseAssets(registry).length,
        caution_count: registry.caution_entries?.length ?? 0,
        deferred_count: listDeferredMicroResponseAssets(registry).length,
        validation,
        runtime_enabled: false,
        client_visible: false,
        runtime_side_effect: "none",
      };
    },

    explainSuppression(request: MicroResponseRequest = {}): readonly MicroResponseProviderSuppression[] {
      if (!registry || !validation.ok) {
        return [];
      }

      const context = mergeSelectionContext(options.defaultContext, request);
      return poolForExplanation(registry)
        .map((entry) => suppressionFromEntry(entry, explainMicroResponseSuppression(entry, context)))
        .filter((entry) => entry.reasons.length > 0);
    },

    validateRegistry(): MicroResponseRegistryValidationResult {
      return registryValidation;
    },

    validate(): MicroResponseProviderValidation {
      return validation;
    },

    getStatus(): MicroResponseProviderStatus {
      return {
        provider_id: providerId,
        version: MICRO_RESPONSE_PROVIDER_VERSION,
        status: validation.ok ? "ready" : "invalid",
        registry_id: registry?.registry_id ?? null,
        registry_version: registry?.version ?? null,
        active_count: registry ? listActiveMicroResponseAssets(registry).length : 0,
        excluded_count: registry ? listExcludedMicroResponseAssets(registry).length : 0,
        caution_count: registry?.caution_entries?.length ?? 0,
        deferred_count: registry ? listDeferredMicroResponseAssets(registry).length : 0,
        runtime_enabled: false,
        client_visible: false,
        validation,
        runtime_side_effect: "none",
      };
    },
  };
}

export function createMicroResponseProvider(
  registry: MicroResponseAssetRegistry,
  options: MicroResponseProviderConfig = {},
): MicroResponseProvider {
  return makeProvider(registry, validateMicroResponseAssetRegistry(registry), options);
}

export function createMicroResponseProviderFromRegistryObject(
  registryObject: unknown,
  options: MicroResponseProviderConfig = {},
): MicroResponseProvider {
  try {
    const registry = parseMicroResponseAssetRegistry(registryObject);
    return createMicroResponseProvider(registry, options);
  } catch (error) {
    return makeProvider(
      null,
      makeRegistryValidationResult([
        {
          code: "E_REGISTRY_PARSE_FAILED",
          path: "$",
          message: error instanceof Error ? error.message : "Micro-response registry parse failed.",
        },
      ]),
      options,
    );
  }
}

export function validateMicroResponseProvider(provider: MicroResponseProvider): MicroResponseProviderValidation {
  return provider.validate();
}
