import {
  sanitizeDebugSnapshotDiagnostics,
} from "../debug/debugSnapshot.js";
import type {
  DebugSnapshotDiagnostics,
} from "../debug/debugSnapshot.js";

export const MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_VERSION =
  "micro-response-manual-review-descriptor-source-v1" as const;

export const MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENV_GATE =
  "JOI_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENABLED" as const;

export const MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENV_GATE =
  "JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED" as const;

export const MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENV_GATE =
  "JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED" as const;

export const MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENV_GATE =
  "JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED" as const;

export const MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENV_GATE =
  "JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED" as const;

export const MICRO_RESPONSE_RUNTIME_PLAYBACK_RESERVED_ENV_GATE =
  "JOI_MICRO_RESPONSE_PLAYBACK_ENABLED" as const;

export const MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_DIAGNOSTICS_KEY =
  "micro_response_manual_review_descriptor" as const;

const ROUTE_PREFIX = "/audio/tts-audio/micro_response_dev/" as const;
const SAFE_ID_RE = /^[A-Za-z0-9_-]+$/u;
const SAFE_WAV_FILE_RE = /^[A-Za-z0-9_-]+\.wav$/u;

export type MicroResponseManualReviewDescriptorSourceStatus =
  | "disabled"
  | "absent"
  | "blocked_not_staged"
  | "blocked_unsafe_descriptor"
  | "blocked_invalid_url"
  | "blocked_missing_gates"
  | "ready";

export interface MicroResponseManualReviewDescriptorSourceEnvGate {
  readonly env_var: string;
  readonly enabled: boolean;
  readonly required: boolean;
}

export interface MicroResponseManualReviewDescriptorSourceGates {
  readonly source: MicroResponseManualReviewDescriptorSourceEnvGate;
  readonly file_staging: MicroResponseManualReviewDescriptorSourceEnvGate;
  readonly review_asset_staging: MicroResponseManualReviewDescriptorSourceEnvGate;
  readonly dev_only_playback: MicroResponseManualReviewDescriptorSourceEnvGate;
  readonly client_visible_audio: MicroResponseManualReviewDescriptorSourceEnvGate;
  readonly runtime_playback_reserved: MicroResponseManualReviewDescriptorSourceEnvGate;
}

export interface MicroResponseManualReviewDescriptorSourceInput {
  readonly env?: Readonly<Record<string, string | undefined | null>>;
  readonly playbackDescriptorResult?: unknown;
  readonly reviewAssetStagingResult?: unknown;
  readonly fileStagingResult?: unknown;
}

export interface MicroResponseManualReviewSafeDescriptor {
  readonly registryId: string;
  readonly stagedFileName: string;
  readonly playbackUrl: string;
  readonly routeKind: "existing-tts-audio-transport";
  readonly devOnly: true;
  readonly manualOnly: true;
  readonly clientVisibleAudio: true;
  readonly runtimeTriggered: false;
  readonly playbackStarted: false;
  readonly audioGenerated: false;
  readonly generatedAudio: false;
  readonly bytes: number | null;
  readonly stagedAtMs: number | null;
}

export interface MicroResponseManualReviewDescriptorRedaction {
  readonly redacted: true;
  readonly strategy: "manual_review_descriptor_allowlist_only";
  readonly raw_source_path_omitted: true;
  readonly raw_destination_path_omitted: true;
  readonly raw_audio_omitted: true;
  readonly transcript_omitted: true;
  readonly prompt_text_omitted: true;
  readonly provider_payload_omitted: true;
  readonly message_payload_omitted: true;
  readonly full_registry_metadata_omitted: true;
}

export interface MicroResponseManualReviewDescriptorPayload {
  readonly version: typeof MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_VERSION;
  readonly descriptorKey: typeof MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_DIAGNOSTICS_KEY;
  readonly descriptorType: "micro_response_manual_review_descriptor";
  readonly source: "micro_response_manual_review_descriptor_source";
  readonly status: MicroResponseManualReviewDescriptorSourceStatus;
  readonly reason: string;
  readonly gateEnabled: boolean;
  readonly gates: MicroResponseManualReviewDescriptorSourceGates;
  readonly missingGateEnvVars: readonly string[];
  readonly assetId: string | null;
  readonly registryId: string | null;
  readonly label: string | null;
  readonly category: string | null;
  readonly durationMs: number | null;
  readonly audioSha256Prefix: string | null;
  readonly staged: boolean;
  readonly devOnly: true;
  readonly manualOnly: true;
  readonly clientVisibleAudio: true;
  readonly generatedAudio: false;
  readonly runtimeTriggered: false;
  readonly playbackStarted: false;
  readonly audioRead: false;
  readonly audioCopied: false;
  readonly audioGenerated: false;
  readonly stagingTriggered: false;
  readonly fileStagingTriggered: false;
  readonly clientEventEmitted: false;
  readonly safeDescriptor: MicroResponseManualReviewSafeDescriptor | null;
  readonly sourceChain: {
    readonly playback_descriptor_available: boolean;
    readonly review_asset_staged: boolean;
    readonly file_staged: boolean;
  };
  readonly redaction: MicroResponseManualReviewDescriptorRedaction;
}

export interface MicroResponseManualReviewDescriptorValidationIssue {
  readonly code: string;
  readonly path: string;
  readonly message: string;
}

export interface MicroResponseManualReviewDescriptorValidationResult {
  readonly ok: boolean;
  readonly issues: readonly MicroResponseManualReviewDescriptorValidationIssue[];
}

export interface MicroResponseManualReviewDescriptorDiagnosticsResult {
  readonly ok: boolean;
  readonly status: "attached" | "rejected";
  readonly value: DebugSnapshotDiagnostics | null;
  readonly issues: readonly MicroResponseManualReviewDescriptorValidationIssue[];
  readonly warnings: readonly MicroResponseManualReviewDescriptorValidationIssue[];
}

const REQUIRED_GATE_KEYS = [
  ["file_staging", MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENV_GATE],
  ["review_asset_staging", MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENV_GATE],
  ["dev_only_playback", MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENV_GATE],
  ["client_visible_audio", MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENV_GATE],
] as const;

const FORBIDDEN_KEY_COMPACTS = new Set([
  "rawsourcepath",
  "sourcepath",
  "operatorsourcepath",
  "rawdestinationpath",
  "destinationpath",
  "destinationfilepath",
  "localaudiopath",
  "audiopath",
  "audiofile",
  "opcpath",
  "providerpayload",
  "rawaudio",
  "audiobytes",
  "audiobase64",
  "base64audio",
  "rawtranscript",
  "transcript",
  "rawtext",
  "prompt",
  "prompttext",
  "promptwav",
  "referenceaudio",
  "clientmessage",
  "servermessage",
  "sessionrecord",
  "sessionpayload",
  "web" + "socketpayload",
  "rawregistrymetadata",
  "fullregistrymetadata",
  "stacktrace",
  "log",
  "logs",
]);

const FORBIDDEN_VALUE_MARKERS = [
  "/data/",
  "/data\\",
  "joi-voice-lab",
  "audio_base64",
  "base64_audio",
  "raw_audio",
  "audio_bytes",
  "prompt_wav",
  "reference_audio",
  "secret transcript",
  "web" + "socket",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOwn(value: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function literalTrue(value: string | undefined | null): boolean {
  return value === "true";
}

function compactKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/gu, "");
}

function stringField(record: Record<string, unknown>, key: string): string | null {
  const value = record[key];
  return typeof value === "string" && value.length > 0 ? value : null;
}

function boolField(record: Record<string, unknown>, key: string): boolean | null {
  const value = record[key];
  return typeof value === "boolean" ? value : null;
}

function numberField(record: Record<string, unknown>, key: string): number | null {
  const value = record[key];
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

function issue(
  code: string,
  path: string,
  message: string,
): MicroResponseManualReviewDescriptorValidationIssue {
  return { code, path, message };
}

function forbiddenValueMarker(value: string): string | null {
  const lower = value.toLowerCase().replace(/\\/gu, "/");
  return FORBIDDEN_VALUE_MARKERS.find((marker) => lower.includes(marker)) ?? null;
}

function scanForbiddenFields(
  value: unknown,
  path = "$",
  key = "",
  depth = 0,
): readonly MicroResponseManualReviewDescriptorValidationIssue[] {
  const issues: MicroResponseManualReviewDescriptorValidationIssue[] = [];

  if (key.length > 0 && FORBIDDEN_KEY_COMPACTS.has(compactKey(key))) {
    issues.push(issue(
      "E_FORBIDDEN_FIELD_PRESENT",
      path,
      "Manual review descriptor source must not consume raw path, audio, transcript, prompt, message, provider, registry blob, stack, or log fields.",
    ));
  }

  if (typeof value === "string") {
    const marker = forbiddenValueMarker(value);
    if (marker !== null) {
      issues.push(issue(
        "E_FORBIDDEN_VALUE_PRESENT",
        path,
        `Manual review descriptor source must not consume forbidden value marker: ${marker}`,
      ));
    }
  }

  if (Array.isArray(value)) {
    if (depth >= 8) return issues;
    value.forEach((item, index) => {
      issues.push(...scanForbiddenFields(item, `${path}[${index}]`, String(index), depth + 1));
    });
    return issues;
  }

  if (!isRecord(value) || depth >= 8) {
    return issues;
  }

  for (const [childKey, childValue] of Object.entries(value)) {
    issues.push(...scanForbiddenFields(childValue, `${path}.${childKey}`, childKey, depth + 1));
  }
  return issues;
}

function safeText(value: string | null, fallback: string | null = null): string | null {
  if (value === null) return fallback;
  if (forbiddenValueMarker(value) !== null) return fallback;
  return value.slice(0, 96);
}

function makeGate(envVar: string, env: Readonly<Record<string, string | undefined | null>>, required: boolean) {
  return {
    env_var: envVar,
    enabled: literalTrue(env[envVar]),
    required,
  };
}

function missingRequiredGates(gates: MicroResponseManualReviewDescriptorSourceGates): readonly string[] {
  return REQUIRED_GATE_KEYS
    .filter(([key]) => !gates[key].enabled)
    .map(([, envVar]) => envVar);
}

function safeBase(
  status: MicroResponseManualReviewDescriptorSourceStatus,
  reason: string,
  gates: MicroResponseManualReviewDescriptorSourceGates,
  sourceChain = {
    playback_descriptor_available: false,
    review_asset_staged: false,
    file_staged: false,
  },
): MicroResponseManualReviewDescriptorPayload {
  return {
    version: MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_VERSION,
    descriptorKey: MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_DIAGNOSTICS_KEY,
    descriptorType: "micro_response_manual_review_descriptor",
    source: "micro_response_manual_review_descriptor_source",
    status,
    reason,
    gateEnabled: gates.source.enabled,
    gates,
    missingGateEnvVars: missingRequiredGates(gates),
    assetId: null,
    registryId: null,
    label: null,
    category: null,
    durationMs: null,
    audioSha256Prefix: null,
    staged: false,
    devOnly: true,
    manualOnly: true,
    clientVisibleAudio: true,
    generatedAudio: false,
    runtimeTriggered: false,
    playbackStarted: false,
    audioRead: false,
    audioCopied: false,
    audioGenerated: false,
    stagingTriggered: false,
    fileStagingTriggered: false,
    clientEventEmitted: false,
    safeDescriptor: null,
    sourceChain,
    redaction: {
      redacted: true,
      strategy: "manual_review_descriptor_allowlist_only",
      raw_source_path_omitted: true,
      raw_destination_path_omitted: true,
      raw_audio_omitted: true,
      transcript_omitted: true,
      prompt_text_omitted: true,
      provider_payload_omitted: true,
      message_payload_omitted: true,
      full_registry_metadata_omitted: true,
    },
  };
}

function decodeUrlForSafety(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

function validatePlaybackUrl(value: unknown): readonly MicroResponseManualReviewDescriptorValidationIssue[] {
  const issues: MicroResponseManualReviewDescriptorValidationIssue[] = [];
  if (typeof value !== "string" || value.length === 0) {
    return [issue("E_PLAYBACK_URL_INVALID", "$.safeDescriptor.playbackUrl", "Playback URL must be a non-empty string.")];
  }
  const decoded = decodeUrlForSafety(value);
  const lower = value.toLowerCase();
  const decodedLower = (decoded ?? "").toLowerCase();

  if (!value.startsWith(ROUTE_PREFIX)) {
    issues.push(issue("E_PLAYBACK_URL_INVALID", "$.safeDescriptor.playbackUrl", "Playback URL must use the micro_response_dev route prefix."));
  }
  if (decoded === null) {
    issues.push(issue("E_PLAYBACK_URL_INVALID", "$.safeDescriptor.playbackUrl", "Playback URL must be decodable."));
  }
  if (
    value.includes("..") ||
    value.includes("\\") ||
    lower.includes("%2e") ||
    lower.includes("%2f") ||
    lower.includes("%5c") ||
    lower.includes("%00") ||
    decodedLower.includes("..") ||
    decodedLower.includes("\\") ||
    decodedLower.includes("/data") ||
    decodedLower.includes("://") ||
    decodedLower.includes("file:") ||
    decodedLower.includes("\0")
  ) {
    issues.push(issue("E_PLAYBACK_URL_INVALID", "$.safeDescriptor.playbackUrl", "Playback URL contains a forbidden path or traversal marker."));
  }
  const fileName = value.slice(ROUTE_PREFIX.length);
  if (!SAFE_WAV_FILE_RE.test(fileName)) {
    issues.push(issue("E_PLAYBACK_URL_INVALID", "$.safeDescriptor.playbackUrl", "Playback URL filename must be a sanitized .wav registry id."));
  }
  return issues;
}

function readNestedRecord(record: Record<string, unknown>, key: string): Record<string, unknown> | null {
  const value = record[key];
  return isRecord(value) ? value : null;
}

function sourceChainFrom(input: MicroResponseManualReviewDescriptorSourceInput) {
  const playbackResult = isRecord(input.playbackDescriptorResult) ? input.playbackDescriptorResult : null;
  const playbackDescriptor = playbackResult ? readNestedRecord(playbackResult, "descriptor") : null;
  const reviewResult = isRecord(input.reviewAssetStagingResult) ? input.reviewAssetStagingResult : null;
  const safeAsset = reviewResult ? readNestedRecord(reviewResult, "safeAsset") : null;
  const fileResult = isRecord(input.fileStagingResult) ? input.fileStagingResult : null;
  const safeDescriptor = fileResult ? readNestedRecord(fileResult, "safeDescriptor") : null;

  const playbackReady = playbackResult?.status === "available" && playbackDescriptor !== null;
  const reviewReady = reviewResult?.status === "staged" && reviewResult?.stageable === true && safeAsset !== null;
  const fileReady = fileResult?.status === "staged" && fileResult?.staged === true && safeDescriptor !== null;

  return {
    playbackResult,
    playbackDescriptor,
    reviewResult,
    safeAsset,
    fileResult,
    safeDescriptor,
    sourceChain: {
      playback_descriptor_available: playbackReady,
      review_asset_staged: reviewReady,
      file_staged: fileReady,
    },
  };
}

function sourceInputsPresent(input: MicroResponseManualReviewDescriptorSourceInput): boolean {
  return input.playbackDescriptorResult !== undefined ||
    input.reviewAssetStagingResult !== undefined ||
    input.fileStagingResult !== undefined;
}

function validateMatchingIds(
  playbackDescriptor: Record<string, unknown>,
  safeAsset: Record<string, unknown>,
  safeDescriptor: Record<string, unknown>,
): readonly MicroResponseManualReviewDescriptorValidationIssue[] {
  const playbackRegistryId = stringField(playbackDescriptor, "registryId");
  const assetRegistryId = stringField(safeAsset, "registryId");
  const stagedRegistryId = stringField(safeDescriptor, "registryId");
  const assetId = stringField(playbackDescriptor, "assetId");
  const safeAssetId = stringField(safeAsset, "assetId");
  const ids = [playbackRegistryId, assetRegistryId, stagedRegistryId].filter((item): item is string => item !== null);
  const issues: MicroResponseManualReviewDescriptorValidationIssue[] = [];

  if (ids.length !== 3 || new Set(ids).size !== 1 || !SAFE_ID_RE.test(ids[0] ?? "")) {
    issues.push(issue("E_REGISTRY_ID_INVALID", "$.registryId", "10C, 10D, and 10F registry ids must match and be safe."));
  }
  if (!assetId || !safeAssetId || assetId !== safeAssetId || !SAFE_ID_RE.test(assetId)) {
    issues.push(issue("E_ASSET_ID_INVALID", "$.assetId", "10C and 10D asset ids must match and be safe."));
  }
  return issues;
}

function validateSafeFlags(
  safeDescriptor: Record<string, unknown>,
): readonly MicroResponseManualReviewDescriptorValidationIssue[] {
  const issues: MicroResponseManualReviewDescriptorValidationIssue[] = [];
  for (const key of ["devOnly", "manualOnly", "clientVisibleAudio"]) {
    if (safeDescriptor[key] !== true) {
      issues.push(issue("E_SAFE_FLAG_INVALID", `$.safeDescriptor.${key}`, `${key} must be true.`));
    }
  }
  for (const key of ["runtimeTriggered", "playbackStarted", "audioGenerated", "generatedAudio"]) {
    if (hasOwn(safeDescriptor, key) && safeDescriptor[key] !== false) {
      issues.push(issue("E_SIDE_EFFECT_FLAG_INVALID", `$.safeDescriptor.${key}`, `${key} must be false.`));
    }
  }
  return issues;
}

export function isMicroResponseManualReviewDescriptorSourceEnabled(
  env: Readonly<Record<string, string | undefined | null>> = process.env,
): boolean {
  return literalTrue(env[MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENV_GATE]);
}

export function resolveMicroResponseManualReviewDescriptorSourceGates(
  env: Readonly<Record<string, string | undefined | null>> = process.env,
): MicroResponseManualReviewDescriptorSourceGates {
  return {
    source: makeGate(MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENV_GATE, env, true),
    file_staging: makeGate(MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENV_GATE, env, true),
    review_asset_staging: makeGate(MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENV_GATE, env, true),
    dev_only_playback: makeGate(MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENV_GATE, env, true),
    client_visible_audio: makeGate(MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENV_GATE, env, true),
    runtime_playback_reserved: makeGate(MICRO_RESPONSE_RUNTIME_PLAYBACK_RESERVED_ENV_GATE, env, false),
  };
}

export function formatMicroResponseManualReviewDescriptor(
  input: MicroResponseManualReviewDescriptorSourceInput = {},
): MicroResponseManualReviewDescriptorPayload {
  const gates = resolveMicroResponseManualReviewDescriptorSourceGates(input.env ?? process.env);
  if (!gates.source.enabled) {
    return safeBase("disabled", "manual review descriptor source gate is disabled", gates);
  }
  if (missingRequiredGates(gates).length > 0) {
    return safeBase("blocked_missing_gates", "required upstream descriptor gates are disabled", gates);
  }
  if (!sourceInputsPresent(input)) {
    return safeBase("absent", "manual review descriptor source input is absent", gates);
  }

  const forbiddenIssues = [
    ...scanForbiddenFields(input.playbackDescriptorResult, "$.playbackDescriptorResult"),
    ...scanForbiddenFields(input.reviewAssetStagingResult, "$.reviewAssetStagingResult"),
    ...scanForbiddenFields(input.fileStagingResult, "$.fileStagingResult"),
  ];
  if (forbiddenIssues.length > 0) {
    const chain = sourceChainFrom(input);
    if (chain.safeDescriptor !== null && validatePlaybackUrl(chain.safeDescriptor.playbackUrl).length > 0) {
      return safeBase("blocked_invalid_url", "safe descriptor playback URL is invalid", gates, chain.sourceChain);
    }
    return safeBase("blocked_unsafe_descriptor", "source input contains forbidden raw fields or values", gates);
  }

  const chain = sourceChainFrom(input);
  if (!chain.sourceChain.playback_descriptor_available ||
    !chain.sourceChain.review_asset_staged ||
    !chain.sourceChain.file_staged ||
    chain.playbackDescriptor === null ||
    chain.safeAsset === null ||
    chain.safeDescriptor === null) {
    return safeBase("blocked_not_staged", "10C, 10D, and 10F safe source results are not all ready", gates, chain.sourceChain);
  }

  const validationIssues = [
    ...validateMatchingIds(chain.playbackDescriptor, chain.safeAsset, chain.safeDescriptor),
    ...validateSafeFlags(chain.safeDescriptor),
    ...validatePlaybackUrl(chain.safeDescriptor.playbackUrl),
  ];
  const stagedFileName = stringField(chain.safeDescriptor, "stagedFileName");
  if (!stagedFileName || !SAFE_WAV_FILE_RE.test(stagedFileName)) {
    validationIssues.push(issue("E_STAGED_FILENAME_INVALID", "$.safeDescriptor.stagedFileName", "Staged filename must be a sanitized .wav registry id."));
  }
  if (validationIssues.some((item) => item.code === "E_PLAYBACK_URL_INVALID" || item.code === "E_STAGED_FILENAME_INVALID")) {
    return safeBase("blocked_invalid_url", "safe descriptor playback URL is invalid", gates, chain.sourceChain);
  }
  if (validationIssues.length > 0) {
    return safeBase("blocked_unsafe_descriptor", "safe source descriptor failed validation", gates, chain.sourceChain);
  }

  const playbackUrl = stringField(chain.safeDescriptor, "playbackUrl");
  const registryId = stringField(chain.safeDescriptor, "registryId");
  const assetId = stringField(chain.playbackDescriptor, "assetId");
  const label = safeText(stringField(chain.playbackDescriptor, "label") ?? stringField(chain.safeAsset, "label"));
  const category = safeText(stringField(chain.playbackDescriptor, "category") ?? stringField(chain.safeAsset, "category"));

  if (!playbackUrl || !registryId || !assetId || !label || !category || !stagedFileName) {
    return safeBase("blocked_unsafe_descriptor", "safe descriptor is missing required allowlist fields", gates, chain.sourceChain);
  }

  return {
    ...safeBase("ready", "manual review descriptor is ready for future diagnostics attachment", gates, chain.sourceChain),
    assetId,
    registryId,
    label,
    category,
    durationMs: numberField(chain.playbackDescriptor, "durationMs") ?? numberField(chain.safeAsset, "durationMs"),
    audioSha256Prefix: safeText(stringField(chain.playbackDescriptor, "audioSha256Prefix") ?? stringField(chain.safeAsset, "audioSha256Prefix")),
    staged: true,
    safeDescriptor: {
      registryId,
      stagedFileName,
      playbackUrl,
      routeKind: "existing-tts-audio-transport",
      devOnly: true,
      manualOnly: true,
      clientVisibleAudio: true,
      runtimeTriggered: false,
      playbackStarted: false,
      audioGenerated: false,
      generatedAudio: false,
      bytes: numberField(chain.safeDescriptor, "bytes"),
      stagedAtMs: numberField(chain.safeDescriptor, "stagedAtMs"),
    },
  };
}

export function validateMicroResponseManualReviewDescriptorPayload(
  payload: unknown,
): MicroResponseManualReviewDescriptorValidationResult {
  const issues: MicroResponseManualReviewDescriptorValidationIssue[] = [];
  if (!isRecord(payload)) {
    return {
      ok: false,
      issues: [issue("E_PAYLOAD_NOT_OBJECT", "$", "Manual review descriptor payload must be an object.")],
    };
  }

  if (payload.version !== MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_VERSION) {
    issues.push(issue("E_VERSION_INVALID", "$.version", "Unexpected manual review descriptor source version."));
  }
  if (payload.descriptorKey !== MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_DIAGNOSTICS_KEY) {
    issues.push(issue("E_DESCRIPTOR_KEY_INVALID", "$.descriptorKey", "Unexpected manual review descriptor key."));
  }
  if (payload.descriptorType !== "micro_response_manual_review_descriptor") {
    issues.push(issue("E_DESCRIPTOR_TYPE_INVALID", "$.descriptorType", "Unexpected manual review descriptor type."));
  }
  for (const key of ["devOnly", "manualOnly", "clientVisibleAudio"]) {
    if (payload[key] !== true) {
      issues.push(issue("E_TRUE_SENTINEL_INVALID", `$.${key}`, `${key} must be true.`));
    }
  }
  for (const key of [
    "generatedAudio",
    "runtimeTriggered",
    "playbackStarted",
    "audioRead",
    "audioCopied",
    "audioGenerated",
    "stagingTriggered",
    "fileStagingTriggered",
    "clientEventEmitted",
  ]) {
    if (payload[key] !== false) {
      issues.push(issue("E_FALSE_SENTINEL_INVALID", `$.${key}`, `${key} must be false.`));
    }
  }
  issues.push(...scanForbiddenFields(payload));

  const safeDescriptor = readNestedRecord(payload, "safeDescriptor");
  if (payload.status === "ready") {
    if (!safeDescriptor) {
      issues.push(issue("E_SAFE_DESCRIPTOR_MISSING", "$.safeDescriptor", "Ready payload must include safeDescriptor."));
    } else {
      issues.push(...validatePlaybackUrl(safeDescriptor.playbackUrl));
      issues.push(...validateSafeFlags(safeDescriptor));
    }
  } else if (safeDescriptor !== null) {
    issues.push(...validatePlaybackUrl(safeDescriptor.playbackUrl));
  }

  return { ok: issues.length === 0, issues };
}

function debugIssueToDescriptorIssue(input: { readonly reason: string; readonly path: string; readonly detail: string }):
MicroResponseManualReviewDescriptorValidationIssue {
  return issue(`DEBUG_${input.reason.toUpperCase()}`, input.path, input.detail);
}

export function createMicroResponseManualReviewDescriptorDiagnostics(
  input: MicroResponseManualReviewDescriptorSourceInput = {},
): MicroResponseManualReviewDescriptorDiagnosticsResult {
  const payload = formatMicroResponseManualReviewDescriptor(input);
  const validation = validateMicroResponseManualReviewDescriptorPayload(payload);
  if (!validation.ok) {
    return { ok: false, status: "rejected", value: null, issues: validation.issues, warnings: [] };
  }

  const diagnosticsInput = {
    [MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_DIAGNOSTICS_KEY]: payload,
  };
  const sanitized = sanitizeDebugSnapshotDiagnostics(diagnosticsInput);
  if (!sanitized.ok || sanitized.diagnostics === undefined) {
    return {
      ok: false,
      status: "rejected",
      value: null,
      issues: sanitized.issues.map(debugIssueToDescriptorIssue),
      warnings: [],
    };
  }

  return {
    ok: true,
    status: "attached",
    value: sanitized.diagnostics,
    issues: [],
    warnings: [],
  };
}
