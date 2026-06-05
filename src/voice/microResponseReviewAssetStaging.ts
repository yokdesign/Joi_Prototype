export const MICRO_RESPONSE_REVIEW_ASSET_STAGING_VERSION = "micro-response-review-asset-staging-v1" as const;
export const MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENV_GATE = "JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED" as const;

export type MicroResponseReviewAssetStagingStatus =
  | "disabled"
  | "staged"
  | "blocked_not_dev"
  | "blocked_not_manual"
  | "blocked_unknown_asset"
  | "blocked_unapproved_asset"
  | "blocked_missing_owner_acceptance"
  | "blocked_not_retained"
  | "blocked_not_review_authorized"
  | "blocked_unapproved_registry_state"
  | "blocked_forbidden_path"
  | "blocked_generation_required"
  | "blocked_unsafe_metadata";

export interface MicroResponseReviewAssetStagingGate {
  readonly env_var: typeof MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENV_GATE;
  readonly enabled: boolean;
}

export interface MicroResponseReviewAssetStagingRequest {
  readonly assetId: string;
  readonly registryEntry?: unknown;
  readonly mode?: string;
  readonly manual?: boolean;
}

export interface MicroResponseReviewAssetStagingOptions {
  readonly envLike?: Readonly<Record<string, string | undefined>>;
  readonly knownAssetIds?: readonly string[];
  readonly approvedAssetIds?: readonly string[];
  readonly ownerAcceptedAssetIds?: readonly string[];
  readonly retainedAssetIds?: readonly string[];
  readonly reviewAuthorizedAssetIds?: readonly string[];
}

export interface MicroResponseReviewAssetStagingEvidence {
  readonly known: boolean;
  readonly approved: boolean;
  readonly ownerAccepted: boolean;
  readonly retained: boolean;
  readonly reviewAuthorized: boolean;
  readonly registryStateSafe: boolean;
  readonly metadataSafe: boolean;
  readonly devOnly: boolean;
  readonly manualOnly: boolean;
}

export interface MicroResponseReviewSafeAsset {
  readonly registryId: string;
  readonly assetId: string;
  readonly category: string;
  readonly label: string;
  readonly durationMs: number;
  readonly audioSha256Prefix: string;
}

export interface MicroResponseReviewAssetStagingResult {
  readonly version: typeof MICRO_RESPONSE_REVIEW_ASSET_STAGING_VERSION;
  readonly status: MicroResponseReviewAssetStagingStatus;
  readonly assetId: string;
  readonly stageable: boolean;
  readonly reason: string;
  readonly gate: MicroResponseReviewAssetStagingGate;
  readonly evidence: MicroResponseReviewAssetStagingEvidence;
  readonly safeAsset: MicroResponseReviewSafeAsset | null;
  readonly audioRead: false;
  readonly audioCopied: false;
  readonly audioGenerated: false;
  readonly runtimeTriggered: false;
  readonly playbackStarted: false;
  readonly clientEventEmitted: false;
}

export interface MicroResponseReviewAssetStaging {
  stageAsset(request: MicroResponseReviewAssetStagingRequest): MicroResponseReviewAssetStagingResult;
}

const DEFAULT_KNOWN_REVIEW_ASSET_IDS = [
  "micro_ack_zh_soft_001",
  "micro_presence_zh_soft_002",
  "micro_pause_zh_soft_001",
  "micro_neutral_zh_safe_001",
  "micro_concern_zh_soft_001",
  "micro_ack_zh_safe_001",
  "micro_ack_presence_zh_soft_001",
  "micro_presence_prompt_zh_soft_001",
] as const;

const SAFE_METADATA_KEYS = new Set([
  "registryid",
  "registry_id",
  "assetid",
  "asset_id",
  "category",
  "label",
  "registrystatus",
  "registry_status",
  "ownerstatus",
  "owner_listening_status",
  "tier",
  "registry_tier",
  "sourcestatus",
  "source_eval_status",
  "durationms",
  "duration_ms",
  "audiosha256",
  "audio_sha256",
  "runtime_enabled",
  "runtimeenabled",
  "client_visible",
  "clientvisible",
]);

const STATE_BLOCKLIST = ["rejected", "problem", "deferred", "caution", "reroll_required", "failed"];
const VALUE_GENERATION_BLOCKLIST = [
  "opc",
  "cosyvoice",
  "tts",
  "inference",
  "prompt_wav",
  "reference_audio",
  "voice clone",
  "synthesize",
  "copy_audio",
  "provider",
];
const KEY_GENERATION_BLOCKLIST = ["provider", "generation", "requestedoperation", "requested_operation"];
const KEY_PRIVACY_BLOCKLIST = ["transcript", "prompt", "payload", "message", "raw", "base64", "bytes"];
const FORBIDDEN_PATH_VALUE = ["/data", "joi-voice-lab"].join("/");

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeKey(key: string): string {
  return key.replace(/[-\s]/g, "").toLowerCase();
}

function hasLiteralTrue(value: string | undefined): boolean {
  return value === "true";
}

function includesId(ids: readonly string[] | undefined, assetId: string): boolean {
  return Array.isArray(ids) && ids.includes(assetId);
}

function getStringField(entry: Record<string, unknown>, ...keys: readonly string[]): string | null {
  for (const key of keys) {
    const value = entry[key];
    if (typeof value === "string" && value.length > 0) {
      return value;
    }
  }
  return null;
}

function getNumberField(entry: Record<string, unknown>, ...keys: readonly string[]): number | null {
  for (const key of keys) {
    const value = entry[key];
    if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
      return value;
    }
  }
  return null;
}

function getBooleanField(entry: Record<string, unknown>, ...keys: readonly string[]): boolean | null {
  for (const key of keys) {
    const value = entry[key];
    if (typeof value === "boolean") {
      return value;
    }
  }
  return null;
}

function valueContainsForbiddenPath(value: string): boolean {
  return value.toLowerCase().includes(FORBIDDEN_PATH_VALUE);
}

function valueRequiresGeneration(value: string): boolean {
  const lower = value.toLowerCase();
  return VALUE_GENERATION_BLOCKLIST.some((term) => lower.includes(term));
}

function keyRequiresGeneration(key: string): boolean {
  return KEY_GENERATION_BLOCKLIST.some((term) => key.includes(term));
}

function keyIsUnsafeMetadata(key: string): boolean {
  if (SAFE_METADATA_KEYS.has(key)) {
    return false;
  }
  if (key === "text" || key.includes("text")) {
    return true;
  }
  return KEY_PRIVACY_BLOCKLIST.some((term) => key.includes(term));
}

function scanMetadata(value: unknown): {
  readonly forbiddenPath: boolean;
  readonly generationRequired: boolean;
  readonly unsafeMetadata: boolean;
} {
  let forbiddenPath = false;
  let generationRequired = false;
  let unsafeMetadata = false;

  function scanNested(nested: unknown): void {
    if (typeof nested === "string") {
      if (valueContainsForbiddenPath(nested)) {
        forbiddenPath = true;
      }
      if (valueRequiresGeneration(nested)) {
        generationRequired = true;
      }
      return;
    }
    if (Array.isArray(nested)) {
      for (const item of nested) {
        scanNested(item);
      }
      return;
    }
    if (!isRecord(nested)) {
      return;
    }
    for (const [rawKey, nestedValue] of Object.entries(nested)) {
      const key = normalizeKey(rawKey);
      if (key.includes("path")) {
        forbiddenPath = true;
      }
      if (keyRequiresGeneration(key)) {
        generationRequired = true;
      }
      if (keyIsUnsafeMetadata(key)) {
        unsafeMetadata = true;
      }
      scanNested(nestedValue);
    }
  }

  scanNested(value);
  return { forbiddenPath, generationRequired, unsafeMetadata };
}

function registryStateSafe(entry: Record<string, unknown>): boolean {
  if (getBooleanField(entry, "runtime_enabled", "runtimeEnabled") === true) {
    return false;
  }
  if (getBooleanField(entry, "client_visible", "clientVisible") === true) {
    return false;
  }

  const statusText = [
    getStringField(entry, "registryStatus", "registry_status"),
    getStringField(entry, "ownerStatus", "owner_listening_status"),
    getStringField(entry, "tier", "registry_tier"),
    getStringField(entry, "sourceStatus", "source_eval_status"),
  ]
    .filter((item): item is string => item !== null)
    .join(" ")
    .toLowerCase();

  return !STATE_BLOCKLIST.some((term) => statusText.includes(term));
}

function idsMatch(assetId: string, entry: Record<string, unknown>): boolean {
  return [
    getStringField(entry, "registryId", "registry_id"),
    getStringField(entry, "assetId", "asset_id"),
  ].some((candidate) => candidate === assetId);
}

function makeEvidence(
  request: MicroResponseReviewAssetStagingRequest,
  options: MicroResponseReviewAssetStagingOptions,
  registrySafe: boolean,
  metadataSafe: boolean,
): MicroResponseReviewAssetStagingEvidence {
  return {
    known: includesId(options.knownAssetIds ?? DEFAULT_KNOWN_REVIEW_ASSET_IDS, request.assetId),
    approved: includesId(options.approvedAssetIds, request.assetId),
    ownerAccepted: includesId(options.ownerAcceptedAssetIds, request.assetId),
    retained: includesId(options.retainedAssetIds, request.assetId),
    reviewAuthorized: includesId(options.reviewAuthorizedAssetIds, request.assetId),
    registryStateSafe: registrySafe,
    metadataSafe,
    devOnly: request.mode === "dev",
    manualOnly: request.manual === true,
  };
}

function makeResult(
  request: MicroResponseReviewAssetStagingRequest,
  options: MicroResponseReviewAssetStagingOptions,
  status: MicroResponseReviewAssetStagingStatus,
  reason: string,
  evidence: MicroResponseReviewAssetStagingEvidence,
  safeAsset: MicroResponseReviewSafeAsset | null = null,
): MicroResponseReviewAssetStagingResult {
  return {
    version: MICRO_RESPONSE_REVIEW_ASSET_STAGING_VERSION,
    status,
    assetId: request.assetId,
    stageable: status === "staged",
    reason,
    gate: resolveMicroResponseReviewAssetStagingGate(options.envLike ?? {}),
    evidence,
    safeAsset,
    audioRead: false,
    audioCopied: false,
    audioGenerated: false,
    runtimeTriggered: false,
    playbackStarted: false,
    clientEventEmitted: false,
  };
}

function safeAssetFromEntry(assetId: string, entry: Record<string, unknown>): MicroResponseReviewSafeAsset {
  const registryId = getStringField(entry, "registryId", "registry_id") ?? assetId;
  const label = getStringField(entry, "label") ?? "review candidate";
  const category = getStringField(entry, "category") ?? "unknown";
  const durationMs = getNumberField(entry, "durationMs", "duration_ms") ?? 0;
  const audioSha256 = getStringField(entry, "audioSha256", "audio_sha256") ?? "";
  return {
    registryId,
    assetId,
    category,
    label,
    durationMs,
    audioSha256Prefix: audioSha256.slice(0, 12),
  };
}

export function resolveMicroResponseReviewAssetStagingGate(
  envLike: Readonly<Record<string, string | undefined>> = {},
): MicroResponseReviewAssetStagingGate {
  return {
    env_var: MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENV_GATE,
    enabled: hasLiteralTrue(envLike[MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENV_GATE]),
  };
}

export function stageMicroResponseReviewAsset(
  request: MicroResponseReviewAssetStagingRequest,
  options: MicroResponseReviewAssetStagingOptions = {},
): MicroResponseReviewAssetStagingResult {
  const entry = isRecord(request.registryEntry) ? request.registryEntry : null;
  const scan = entry
    ? scanMetadata(entry)
    : { forbiddenPath: false, generationRequired: false, unsafeMetadata: false };
  const registrySafe = entry ? registryStateSafe(entry) : false;
  const metadataSafe = !scan.forbiddenPath && !scan.generationRequired && !scan.unsafeMetadata;
  const evidence = makeEvidence(request, options, registrySafe, metadataSafe);

  if (!resolveMicroResponseReviewAssetStagingGate(options.envLike ?? {}).enabled) {
    return makeResult(request, options, "disabled", "review asset staging gate is disabled", evidence);
  }
  if (!evidence.devOnly) {
    return makeResult(request, options, "blocked_not_dev", "review asset staging is dev-only", evidence);
  }
  if (!evidence.manualOnly) {
    return makeResult(request, options, "blocked_not_manual", "review asset staging requires manual intent", evidence);
  }
  if (!entry || !evidence.known || !idsMatch(request.assetId, entry)) {
    return makeResult(request, options, "blocked_unknown_asset", "asset id is not known to the review staging candidate set", evidence);
  }
  if (!evidence.approved) {
    return makeResult(request, options, "blocked_unapproved_asset", "asset id is not explicitly approved for review staging", evidence);
  }
  if (scan.forbiddenPath) {
    return makeResult(request, options, "blocked_forbidden_path", "metadata contains a forbidden evidence path or path-shaped field", evidence);
  }
  if (scan.generationRequired) {
    return makeResult(request, options, "blocked_generation_required", "metadata implies provider, generation, or transfer work", evidence);
  }
  if (scan.unsafeMetadata) {
    return makeResult(request, options, "blocked_unsafe_metadata", "metadata contains raw text, prompt, payload, or embedded audio fields", evidence);
  }
  if (!evidence.registryStateSafe) {
    return makeResult(request, options, "blocked_unapproved_registry_state", "registry state is rejected, deferred, cautionary, or active", evidence);
  }
  if (!evidence.ownerAccepted) {
    return makeResult(request, options, "blocked_missing_owner_acceptance", "Owner acceptance is required before review staging", evidence);
  }
  if (!evidence.retained) {
    return makeResult(request, options, "blocked_not_retained", "retained carry-forward evidence is required before review staging", evidence);
  }
  if (!evidence.reviewAuthorized) {
    return makeResult(request, options, "blocked_not_review_authorized", "review authorization is required before review staging", evidence);
  }

  return makeResult(request, options, "staged", "safe metadata-only review asset staged", evidence, safeAssetFromEntry(request.assetId, entry));
}

export function createMicroResponseReviewAssetStaging(
  options: MicroResponseReviewAssetStagingOptions = {},
): MicroResponseReviewAssetStaging {
  return {
    stageAsset(request: MicroResponseReviewAssetStagingRequest): MicroResponseReviewAssetStagingResult {
      return stageMicroResponseReviewAsset(request, options);
    },
  };
}
