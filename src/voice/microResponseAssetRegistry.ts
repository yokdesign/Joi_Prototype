export const MICRO_RESPONSE_ASSET_REGISTRY_PRIMITIVES_VERSION =
  "micro-response-asset-registry-primitives-v1" as const;

export type MicroResponseRiskLevel = "low" | "medium_low" | "medium" | "high" | "unknown";

export type MicroResponseSuppressionReason =
  | "safety_mode_disabled"
  | "category_mismatch"
  | "tier_not_allowed"
  | "duration_too_long"
  | "self_echo_risk_too_high"
  | "vad_risk_too_high"
  | "cooldown_active"
  | "recently_used"
  | "caution_not_allowed"
  | "deferred_not_allowed"
  | "default_presence_i_am_here_blocked"
  | "conservative_mode_context_limited";

export interface MicroResponseAssetRegistry {
  readonly registry_id: string;
  readonly version: string;
  readonly status: string;
  readonly wp: string;
  readonly decision: string;
  readonly decision_doc: string;
  readonly updated_at?: string;
  readonly generated_at?: string;
  readonly repo_baseline: string;
  readonly audio_storage_policy: string;
  readonly runtime_enabled_default: false;
  readonly client_visible_default: false;
  readonly entries: readonly MicroResponseAssetEntry[];
  readonly caution_entries?: readonly MicroResponseAssetEntry[];
  readonly deferred_entries?: readonly MicroResponseDeferredAsset[];
  readonly excluded_assets?: readonly MicroResponseExcludedAsset[];
  readonly runtime_contract?: Record<string, unknown>;
  readonly governance_notes?: readonly string[];
}

export interface MicroResponseAssetEntry {
  readonly registry_id: string;
  readonly asset_id: string;
  readonly category: string;
  readonly text_label: string;
  readonly text_hash: string;
  readonly source_wp: string;
  readonly source_mtr: string;
  readonly source_eval_status: string;
  readonly owner_listening_status: string;
  readonly registry_tier: string;
  readonly registry_status: string;
  readonly local_audio_path: string;
  readonly audio_sha256: string;
  readonly metrics_sha256?: string | null;
  readonly duration_ms: number;
  readonly sample_rate: number;
  readonly channels: number;
  readonly audio_format: string;
  readonly provider: string;
  readonly generation_route: string;
  readonly safety_label: string;
  readonly self_echo_risk: MicroResponseRiskLevel | string;
  readonly vad_risk: MicroResponseRiskLevel | string;
  readonly recommended_gain: string;
  readonly ducking_need: string;
  readonly trigger_context: readonly string[];
  readonly suppression_context: readonly string[];
  readonly min_cooldown_ms: number;
  readonly runtime_enabled: false;
  readonly client_visible: false;
  readonly registry_dec: string;
  readonly notes: string;
  readonly rtf?: number | null;
}

export interface MicroResponseDeferredAsset extends Partial<MicroResponseAssetEntry> {
  readonly registry_id: string;
  readonly asset_id: string;
  readonly text_label: string;
  readonly registry_status: string;
  readonly runtime_enabled: false;
  readonly client_visible: false;
}

export interface MicroResponseExcludedAsset {
  readonly asset_id: string;
  readonly text_label: string;
  readonly source_wp?: string;
  readonly source_mtr?: string;
  readonly local_audio_path?: string;
  readonly audio_sha256?: string;
  readonly metrics_sha256?: string;
  readonly duration_ms?: number;
  readonly exclusion_status: string;
  readonly exclusion_reason: string;
}

export interface MicroResponseRegistryValidationIssue {
  readonly code: string;
  readonly path: string;
  readonly message: string;
}

export interface MicroResponseRegistryValidationResult {
  readonly ok: boolean;
  readonly errors: readonly MicroResponseRegistryValidationIssue[];
  readonly warnings: readonly MicroResponseRegistryValidationIssue[];
}

export interface MicroResponseSelectionContext {
  readonly requested_category?: string;
  readonly allowed_tiers?: readonly string[];
  readonly max_duration_ms?: number;
  readonly max_self_echo_risk?: MicroResponseRiskLevel;
  readonly max_vad_risk?: MicroResponseRiskLevel;
  readonly cooldown_asset_ids?: readonly string[];
  readonly recent_asset_ids?: readonly string[];
  readonly safety_mode?: "normal" | "conservative" | "disabled";
  readonly allow_caution_assets?: boolean;
  readonly allow_deferred_assets?: boolean;
}

export interface MicroResponseSuppressedAsset {
  readonly registry_id: string;
  readonly asset_id: string;
  readonly text_label: string;
  readonly reasons: readonly MicroResponseSuppressionReason[];
}

export interface MicroResponseSelectionResult {
  readonly selected: MicroResponseAssetEntry | null;
  readonly candidates: readonly MicroResponseAssetEntry[];
  readonly suppressed: readonly MicroResponseSuppressedAsset[];
  readonly caution: boolean;
  readonly runtime_side_effect: "none";
  readonly explanation: string;
}

const FORBIDDEN_AUDIO_PAYLOAD_FIELDS = new Set(["audio_base64", "base64_audio", "raw_audio", "audio_bytes"]);
const PROHIBITED_ACTIVE_TEXTS = new Set(["嗯嗯。", "我在听。"]);
const RISK_RANK: Record<MicroResponseRiskLevel, number> = {
  low: 0,
  medium_low: 1,
  medium: 2,
  high: 3,
  unknown: 4,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

function isBooleanFalse(value: unknown): value is false {
  return value === false;
}

function isNonNegativeFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function makeIssue(code: string, path: string, message: string): MicroResponseRegistryValidationIssue {
  return { code, path, message };
}

function mergeValidationResults(results: readonly MicroResponseRegistryValidationResult[]): MicroResponseRegistryValidationResult {
  const errors = results.flatMap((result) => result.errors);
  const warnings = results.flatMap((result) => result.warnings);
  return { ok: errors.length === 0, errors, warnings };
}

function findForbiddenAudioPayloadFields(value: unknown, path = "$"): MicroResponseRegistryValidationIssue[] {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => findForbiddenAudioPayloadFields(item, `${path}[${index}]`));
  }
  if (!isRecord(value)) {
    return [];
  }

  const issues: MicroResponseRegistryValidationIssue[] = [];
  for (const [key, nestedValue] of Object.entries(value)) {
    const nestedPath = `${path}.${key}`;
    if (FORBIDDEN_AUDIO_PAYLOAD_FIELDS.has(key)) {
      issues.push(
        makeIssue("E_FORBIDDEN_AUDIO_PAYLOAD_FIELD", nestedPath, "Registry metadata must not contain embedded audio payload fields."),
      );
    }
    issues.push(...findForbiddenAudioPayloadFields(nestedValue, nestedPath));
  }
  return issues;
}

function getRiskRank(value: unknown): number {
  if (value === "low" || value === "medium_low" || value === "medium" || value === "high" || value === "unknown") {
    return RISK_RANK[value];
  }
  return RISK_RANK.unknown;
}

function riskAllowed(value: unknown, maxRisk: MicroResponseRiskLevel): boolean {
  return getRiskRank(value) <= RISK_RANK[maxRisk];
}

function idMatches(entry: MicroResponseAssetEntry, ids: readonly string[] | undefined): boolean {
  if (!ids || ids.length === 0) {
    return false;
  }
  return ids.includes(entry.registry_id) || ids.includes(entry.asset_id);
}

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

function isSelectableDeferredEntry(entry: MicroResponseDeferredAsset): entry is MicroResponseAssetEntry {
  return (
    isString(entry.registry_id) &&
    isString(entry.asset_id) &&
    isString(entry.category) &&
    isString(entry.text_label) &&
    isString(entry.text_hash) &&
    isString(entry.source_mtr) &&
    isString(entry.safety_label) &&
    isString(entry.self_echo_risk) &&
    isString(entry.vad_risk) &&
    isNonNegativeFiniteNumber(entry.min_cooldown_ms) &&
    entry.runtime_enabled === false &&
    entry.client_visible === false
  );
}

function categoryMatches(entry: MicroResponseAssetEntry, requestedCategory: string | undefined): boolean {
  if (!requestedCategory) {
    return true;
  }
  if (entry.category === requestedCategory) {
    return true;
  }
  if (requestedCategory === "presence") {
    return entry.category.includes("presence") || entry.text_label.includes("听");
  }
  if (requestedCategory === "listening") {
    return entry.category.includes("presence") || entry.text_label.includes("听");
  }
  return false;
}

function tierRank(tier: string): number {
  if (tier.startsWith("tier_a")) {
    return 0;
  }
  if (tier.startsWith("tier_b")) {
    return 1;
  }
  if (tier.startsWith("tier_c")) {
    return 2;
  }
  return 3;
}

export function parseMicroResponseAssetRegistry(input: unknown): MicroResponseAssetRegistry {
  if (!isRecord(input)) {
    throw new TypeError("Micro-response asset registry must be an object.");
  }
  return input as unknown as MicroResponseAssetRegistry;
}

export function validateMicroResponseAssetEntry(entry: unknown, path = "$.entry"): MicroResponseRegistryValidationResult {
  const errors: MicroResponseRegistryValidationIssue[] = [];
  const warnings: MicroResponseRegistryValidationIssue[] = [];

  if (!isRecord(entry)) {
    return {
      ok: false,
      errors: [makeIssue("E_ENTRY_NOT_OBJECT", path, "Micro-response asset entry must be an object.")],
      warnings,
    };
  }

  const requiredStringFields = [
    "registry_id",
    "asset_id",
    "category",
    "text_label",
    "text_hash",
    "source_wp",
    "source_mtr",
    "source_eval_status",
    "owner_listening_status",
    "registry_tier",
    "registry_status",
    "local_audio_path",
    "audio_sha256",
    "audio_format",
    "provider",
    "generation_route",
    "safety_label",
    "self_echo_risk",
    "vad_risk",
    "recommended_gain",
    "ducking_need",
    "registry_dec",
    "notes",
  ];

  for (const field of requiredStringFields) {
    if (!isString(entry[field])) {
      errors.push(makeIssue("E_REQUIRED_STRING_FIELD", `${path}.${field}`, `${field} must be a non-empty string.`));
    }
  }

  for (const field of ["duration_ms", "sample_rate", "channels", "min_cooldown_ms"]) {
    if (!isNonNegativeFiniteNumber(entry[field])) {
      errors.push(makeIssue("E_REQUIRED_NUMBER_FIELD", `${path}.${field}`, `${field} must be a non-negative finite number.`));
    }
  }

  for (const field of ["trigger_context", "suppression_context"]) {
    if (!Array.isArray(entry[field]) || !(entry[field] as unknown[]).every(isString)) {
      errors.push(makeIssue("E_REQUIRED_STRING_ARRAY_FIELD", `${path}.${field}`, `${field} must be a string array.`));
    }
  }

  if (!isBooleanFalse(entry.runtime_enabled)) {
    errors.push(makeIssue("E_RUNTIME_ENABLED_NOT_FALSE", `${path}.runtime_enabled`, "Micro-response assets must stay runtime disabled."));
  }
  if (!isBooleanFalse(entry.client_visible)) {
    errors.push(makeIssue("E_CLIENT_VISIBLE_NOT_FALSE", `${path}.client_visible`, "Micro-response assets must stay client invisible."));
  }

  errors.push(...findForbiddenAudioPayloadFields(entry, path));

  const textLabel = entry.text_label;
  if (textLabel === "我在。") {
    const status = String(entry.registry_status ?? "");
    const tier = String(entry.registry_tier ?? "");
    if (!status.includes("caution") && !status.includes("reroll_required") && !tier.includes("caution")) {
      errors.push(
        makeIssue("E_I_AM_HERE_NOT_CAUTION", `${path}.text_label`, "`我在。` may only appear as caution / reroll_required."),
      );
    } else {
      warnings.push(
        makeIssue("W_I_AM_HERE_CAUTION", `${path}.text_label`, "`我在。` carries rejected same-text history and is not default-selectable."),
      );
    }
  }

  if (PROHIBITED_ACTIVE_TEXTS.has(String(textLabel))) {
    errors.push(makeIssue("E_PROHIBITED_ACTIVE_TEXT", `${path}.text_label`, `${textLabel} must not be an active candidate.`));
  }

  return { ok: errors.length === 0, errors, warnings };
}

export function validateMicroResponseAssetRegistry(registry: unknown): MicroResponseRegistryValidationResult {
  const errors: MicroResponseRegistryValidationIssue[] = [];
  const warnings: MicroResponseRegistryValidationIssue[] = [];

  if (!isRecord(registry)) {
    return {
      ok: false,
      errors: [makeIssue("E_REGISTRY_NOT_OBJECT", "$", "Micro-response asset registry must be an object.")],
      warnings,
    };
  }

  for (const field of ["registry_id", "version", "status"]) {
    if (!isString(registry[field])) {
      errors.push(makeIssue("E_REQUIRED_TOP_LEVEL_FIELD", `$.${field}`, `${field} must be present.`));
    }
  }

  if (!Array.isArray(registry.entries)) {
    errors.push(makeIssue("E_ENTRIES_NOT_ARRAY", "$.entries", "entries must be present and must be an array."));
  }

  if (!isBooleanFalse(registry.runtime_enabled_default)) {
    errors.push(
      makeIssue(
        "E_RUNTIME_ENABLED_DEFAULT_NOT_FALSE",
        "$.runtime_enabled_default",
        "runtime_enabled_default must be false.",
      ),
    );
  }
  if (!isBooleanFalse(registry.client_visible_default)) {
    errors.push(
      makeIssue(
        "E_CLIENT_VISIBLE_DEFAULT_NOT_FALSE",
        "$.client_visible_default",
        "client_visible_default must be false.",
      ),
    );
  }

  errors.push(...findForbiddenAudioPayloadFields(registry, "$"));

  const activeEntries = Array.isArray(registry.entries) ? registry.entries : [];
  const cautionEntries = Array.isArray(registry.caution_entries) ? registry.caution_entries : [];
  const excludedAssets = Array.isArray(registry.excluded_assets) ? registry.excluded_assets : [];
  const excludedAssetIds = new Set(
    excludedAssets.filter(isRecord).map((asset) => asset.asset_id).filter((assetId): assetId is string => typeof assetId === "string"),
  );

  for (const [index, entry] of activeEntries.entries()) {
    const entryRecord = isRecord(entry) ? entry : {};
    const entryResult = validateMicroResponseAssetEntry(entry, `$.entries[${index}]`);
    errors.push(...entryResult.errors);
    warnings.push(...entryResult.warnings);

    if (excludedAssetIds.has(String(entryRecord.asset_id))) {
      errors.push(
        makeIssue(
          "E_EXCLUDED_ASSET_IN_ACTIVE_ENTRIES",
          `$.entries[${index}].asset_id`,
          "Excluded asset ids must not appear in active entries.",
        ),
      );
    }
    if (String(entryRecord.registry_status ?? "").includes("rejected") || String(entryRecord.registry_status ?? "").includes("excluded")) {
      errors.push(
        makeIssue(
          "E_REJECTED_STATUS_IN_ACTIVE_ENTRIES",
          `$.entries[${index}].registry_status`,
          "Rejected / excluded assets must not appear in active entries.",
        ),
      );
    }
    if (entryRecord.text_label === "我在。") {
      errors.push(
        makeIssue(
          "E_I_AM_HERE_IN_ACTIVE_ENTRIES",
          `$.entries[${index}].text_label`,
          "`我在。` must not be a default active candidate.",
        ),
      );
    }
  }

  for (const [index, entry] of cautionEntries.entries()) {
    const entryResult = validateMicroResponseAssetEntry(entry, `$.caution_entries[${index}]`);
    errors.push(...entryResult.errors);
    warnings.push(...entryResult.warnings);
  }

  return mergeValidationResults([{ ok: errors.length === 0, errors, warnings }]);
}

export function listActiveMicroResponseAssets(registry: MicroResponseAssetRegistry): readonly MicroResponseAssetEntry[] {
  return registry.entries;
}

export function listExcludedMicroResponseAssets(registry: MicroResponseAssetRegistry): readonly MicroResponseExcludedAsset[] {
  return registry.excluded_assets ?? [];
}

export function listDeferredMicroResponseAssets(registry: MicroResponseAssetRegistry): readonly MicroResponseDeferredAsset[] {
  return registry.deferred_entries ?? [];
}

export function explainMicroResponseSuppression(
  entry: MicroResponseAssetEntry,
  context: MicroResponseSelectionContext = {},
): readonly MicroResponseSuppressionReason[] {
  const reasons: MicroResponseSuppressionReason[] = [];

  if (context.safety_mode === "disabled") {
    reasons.push("safety_mode_disabled");
  }
  if (!categoryMatches(entry, context.requested_category)) {
    reasons.push("category_mismatch");
  }
  if (context.allowed_tiers && !context.allowed_tiers.includes(entry.registry_tier)) {
    reasons.push("tier_not_allowed");
  }
  if (context.max_duration_ms !== undefined && entry.duration_ms > context.max_duration_ms) {
    reasons.push("duration_too_long");
  }
  if (!riskAllowed(entry.self_echo_risk, context.max_self_echo_risk ?? "medium")) {
    reasons.push("self_echo_risk_too_high");
  }
  if (!riskAllowed(entry.vad_risk, context.max_vad_risk ?? "medium")) {
    reasons.push("vad_risk_too_high");
  }
  if (idMatches(entry, context.cooldown_asset_ids)) {
    reasons.push("cooldown_active");
  }
  if (idMatches(entry, context.recent_asset_ids)) {
    reasons.push("recently_used");
  }
  if (isCautionEntry(entry) && !context.allow_caution_assets) {
    reasons.push("caution_not_allowed");
  }
  if (isDeferredEntry(entry) && !context.allow_deferred_assets) {
    reasons.push("deferred_not_allowed");
  }
  if (entry.text_label === "我在。" && !context.allow_caution_assets) {
    reasons.push("default_presence_i_am_here_blocked");
  }
  if (context.safety_mode === "conservative" && !entry.registry_tier.startsWith("tier_a")) {
    reasons.push("conservative_mode_context_limited");
  }

  return Array.from(new Set(reasons));
}

export function filterMicroResponseCandidates(
  registry: MicroResponseAssetRegistry,
  context: MicroResponseSelectionContext = {},
): readonly MicroResponseAssetEntry[] {
  const pool: MicroResponseAssetEntry[] = [...registry.entries];

  if (context.allow_caution_assets) {
    pool.push(...(registry.caution_entries ?? []));
  }

  if (context.allow_deferred_assets) {
    pool.push(...(registry.deferred_entries ?? []).filter(isSelectableDeferredEntry));
  }

  return pool
    .filter((entry) => explainMicroResponseSuppression(entry, context).length === 0)
    .sort((a, b) => tierRank(a.registry_tier) - tierRank(b.registry_tier) || a.duration_ms - b.duration_ms);
}

export function selectMicroResponseCandidate(
  registry: MicroResponseAssetRegistry,
  context: MicroResponseSelectionContext = {},
): MicroResponseSelectionResult {
  const pool: MicroResponseAssetEntry[] = [
    ...registry.entries,
    ...(context.allow_caution_assets ? registry.caution_entries ?? [] : []),
    ...(context.allow_deferred_assets ? (registry.deferred_entries ?? []).filter(isSelectableDeferredEntry) : []),
  ];
  const candidates = filterMicroResponseCandidates(registry, context);
  const selected = candidates[0] ?? null;
  const suppressed = pool
    .map((entry) => ({
      registry_id: entry.registry_id,
      asset_id: entry.asset_id,
      text_label: entry.text_label,
      reasons: explainMicroResponseSuppression(entry, context),
    }))
    .filter((entry) => entry.reasons.length > 0);
  const caution = selected ? isCautionEntry(selected) : false;

  return {
    selected,
    candidates,
    suppressed,
    caution,
    runtime_side_effect: "none",
    explanation: selected
      ? `Selected ${selected.registry_id} as a metadata-only dry-run candidate.`
      : "No metadata-only micro-response candidate matched the dry-run context.",
  };
}
