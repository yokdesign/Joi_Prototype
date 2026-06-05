import { copyFile, lstat, mkdir, realpath } from "node:fs/promises";
import { join, resolve, sep } from "node:path";

import {
  MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENV_GATE,
  MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENV_GATE,
} from "./microResponseDevOnlyManualPlaybackAdapter.js";
import { MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENV_GATE } from "./microResponseReviewAssetStaging.js";

export const MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_VERSION = "micro-response-review-asset-file-staging-v1" as const;
export const MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENV_GATE =
  "JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED" as const;

export type MicroResponseReviewAssetFileStagingStatus =
  | "disabled"
  | "blocked_review_asset_staging_gate"
  | "blocked_dev_only_playback_gate"
  | "blocked_client_visible_audio_gate"
  | "blocked_not_dev"
  | "blocked_not_manual"
  | "blocked_operator_not_confirmed"
  | "blocked_unknown_asset"
  | "blocked_not_review_staged"
  | "blocked_missing_owner_acceptance"
  | "blocked_missing_retained_evidence"
  | "blocked_missing_review_authorization"
  | "blocked_unsafe_metadata"
  | "blocked_unsafe_source"
  | "blocked_unsafe_destination"
  | "blocked_forbidden_data_path"
  | "blocked_non_wav"
  | "blocked_symlink"
  | "blocked_too_large"
  | "blocked_existing_destination"
  | "staged";

export interface MicroResponseReviewAssetFileStagingGate {
  readonly env_var: typeof MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENV_GATE;
  readonly enabled: boolean;
}

export interface MicroResponseReviewAssetFileStagingContext {
  readonly mode: "dev" | "runtime" | "test" | string;
  readonly manual: boolean;
  readonly operatorConfirmed: boolean;
}

export interface MicroResponseReviewAssetFileStagingInput {
  readonly registryId: string;
  readonly operatorSourcePath: string;
  readonly reviewAssetStagingResult: unknown;
  readonly context: MicroResponseReviewAssetFileStagingContext;
  readonly env?: Readonly<Record<string, string | undefined>>;
}

export interface MicroResponseReviewAssetFileStagingOptions {
  readonly stagingRoot?: string;
  readonly maxBytes?: number;
  readonly now?: () => number;
  readonly repoRoot?: string;
}

export interface MicroResponseReviewAssetFileStagingDescriptor {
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
  readonly bytes: number;
  readonly stagedAtMs: number;
}

export interface MicroResponseReviewAssetFileStagingResult {
  readonly version: typeof MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_VERSION;
  readonly status: MicroResponseReviewAssetFileStagingStatus;
  readonly registryId: string;
  readonly staged: boolean;
  readonly reason: string;
  readonly gates: {
    readonly file_staging: MicroResponseReviewAssetFileStagingGate;
    readonly review_asset_staging: boolean;
    readonly dev_only_playback: boolean;
    readonly client_visible_audio: boolean;
  };
  readonly safeDescriptor: MicroResponseReviewAssetFileStagingDescriptor | null;
  readonly sourcePathExposed: false;
  readonly destinationPathExposed: false;
  readonly rawPathExposed: false;
  readonly fileCopied: boolean;
  readonly audioGenerated: false;
  readonly runtimeTriggered: false;
  readonly playbackStarted: false;
  readonly clientEventEmitted: false;
}

export interface MicroResponseReviewAssetFileStager {
  stageFile(input: MicroResponseReviewAssetFileStagingInput): Promise<MicroResponseReviewAssetFileStagingResult>;
}

const DEFAULT_MAX_BYTES = 2 * 1024 * 1024;
const ROUTE_PREFIX = "/audio/tts-audio/micro_response_dev/" as const;
const DEFAULT_STAGING_ROOT = join(process.cwd(), "artifacts", "tts-audio", "micro_response_dev");
const FORBIDDEN_LAB_PATH = ["/data", "joi-voice-lab"].join("/");
const SAFE_REGISTRY_ID_RE = /^[A-Za-z0-9_-]+$/;

function literalTrue(value: string | undefined): boolean {
  return value === "true";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringField(record: Record<string, unknown>, key: string): string | null {
  const value = record[key];
  return typeof value === "string" && value.length > 0 ? value : null;
}

function boolField(record: Record<string, unknown>, key: string): boolean | null {
  const value = record[key];
  return typeof value === "boolean" ? value : null;
}

function normalizePathText(pathText: string): string {
  return pathText.replace(/\\/g, "/").toLowerCase();
}

function isForbiddenDataPath(pathText: string): boolean {
  const normalized = normalizePathText(pathText);
  return normalized === "/data" || normalized.startsWith("/data/") || normalized.includes(FORBIDDEN_LAB_PATH);
}

function isProtocolLike(value: string): boolean {
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(value);
}

function isSafeRegistryId(value: string): boolean {
  return SAFE_REGISTRY_ID_RE.test(value) && !value.includes("..") && !value.includes("%") && !isProtocolLike(value);
}

function pathWithSep(pathText: string): string {
  return pathText.endsWith(sep) ? pathText : `${pathText}${sep}`;
}

function isUnderDir(candidate: string, root: string): boolean {
  return candidate === root || candidate.startsWith(pathWithSep(root));
}

function gatesFor(env: Readonly<Record<string, string | undefined>> = {}) {
  return {
    file_staging: resolveMicroResponseReviewAssetFileStagingGate(env),
    review_asset_staging: literalTrue(env[MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENV_GATE]),
    dev_only_playback: literalTrue(env[MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENV_GATE]),
    client_visible_audio: literalTrue(env[MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENV_GATE]),
  } as const;
}

function makeResult(
  input: MicroResponseReviewAssetFileStagingInput,
  options: MicroResponseReviewAssetFileStagingOptions,
  status: MicroResponseReviewAssetFileStagingStatus,
  reason: string,
  descriptor: MicroResponseReviewAssetFileStagingDescriptor | null = null,
  fileCopied = false,
): MicroResponseReviewAssetFileStagingResult {
  return {
    version: MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_VERSION,
    status,
    registryId: input.registryId,
    staged: status === "staged",
    reason,
    gates: gatesFor(input.env ?? {}),
    safeDescriptor: descriptor,
    sourcePathExposed: false,
    destinationPathExposed: false,
    rawPathExposed: false,
    fileCopied,
    audioGenerated: false,
    runtimeTriggered: false,
    playbackStarted: false,
    clientEventEmitted: false,
  };
}

function reviewEvidenceStatus(input: MicroResponseReviewAssetFileStagingInput): MicroResponseReviewAssetFileStagingStatus | null {
  if (!isRecord(input.reviewAssetStagingResult)) {
    return "blocked_not_review_staged";
  }
  const result = input.reviewAssetStagingResult;
  const evidence = isRecord(result.evidence) ? result.evidence : {};
  if (boolField(evidence, "ownerAccepted") !== true) {
    return "blocked_missing_owner_acceptance";
  }
  if (boolField(evidence, "retained") !== true) {
    return "blocked_missing_retained_evidence";
  }
  if (boolField(evidence, "reviewAuthorized") !== true) {
    return "blocked_missing_review_authorization";
  }
  if (boolField(evidence, "metadataSafe") !== true) {
    return "blocked_unsafe_metadata";
  }
  if (result.status !== "staged" || result.stageable !== true || !isRecord(result.safeAsset)) {
    return "blocked_not_review_staged";
  }
  const safeRegistryId = stringField(result.safeAsset, "registryId");
  if (safeRegistryId !== input.registryId) {
    return "blocked_unknown_asset";
  }
  return null;
}

async function safeRealpath(pathText: string): Promise<string | null> {
  try {
    return await realpath(pathText);
  } catch {
    return null;
  }
}

async function sourceFileStatus(
  input: MicroResponseReviewAssetFileStagingInput,
  options: Required<Pick<MicroResponseReviewAssetFileStagingOptions, "maxBytes" | "repoRoot">>,
): Promise<{ readonly ok: false; readonly status: MicroResponseReviewAssetFileStagingStatus } | { readonly ok: true; readonly sourceRealPath: string; readonly bytes: number }> {
  if (!input.operatorSourcePath || isProtocolLike(input.operatorSourcePath)) {
    return { ok: false, status: "blocked_unsafe_source" };
  }
  if (isForbiddenDataPath(input.operatorSourcePath)) {
    return { ok: false, status: "blocked_forbidden_data_path" };
  }

  let sourceStat;
  try {
    sourceStat = await lstat(input.operatorSourcePath);
  } catch {
    return { ok: false, status: "blocked_unsafe_source" };
  }
  if (sourceStat.isSymbolicLink()) {
    return { ok: false, status: "blocked_symlink" };
  }
  if (!sourceStat.isFile()) {
    return { ok: false, status: "blocked_unsafe_source" };
  }

  const sourceRealPath = await safeRealpath(input.operatorSourcePath);
  const repoRealPath = await safeRealpath(options.repoRoot);
  if (!sourceRealPath || !repoRealPath || isUnderDir(sourceRealPath, repoRealPath)) {
    return { ok: false, status: "blocked_unsafe_source" };
  }
  if (isForbiddenDataPath(sourceRealPath)) {
    return { ok: false, status: "blocked_forbidden_data_path" };
  }
  if (!sourceRealPath.toLowerCase().endsWith(".wav")) {
    return { ok: false, status: "blocked_non_wav" };
  }
  if (sourceStat.size > options.maxBytes) {
    return { ok: false, status: "blocked_too_large" };
  }
  return { ok: true, sourceRealPath, bytes: sourceStat.size };
}

async function destinationStatus(
  registryId: string,
  options: Required<Pick<MicroResponseReviewAssetFileStagingOptions, "stagingRoot">>,
): Promise<
  | { readonly ok: false; readonly status: MicroResponseReviewAssetFileStagingStatus }
  | { readonly ok: true; readonly stagingRootRealPath: string; readonly destinationPath: string; readonly fileName: string }
> {
  const stagingRoot = resolve(options.stagingRoot);
  if (isForbiddenDataPath(stagingRoot) || isProtocolLike(stagingRoot)) {
    return { ok: false, status: "blocked_unsafe_destination" };
  }
  try {
    await mkdir(stagingRoot, { recursive: true });
  } catch {
    return { ok: false, status: "blocked_unsafe_destination" };
  }
  const stagingRootRealPath = await safeRealpath(stagingRoot);
  if (!stagingRootRealPath || isForbiddenDataPath(stagingRootRealPath)) {
    return { ok: false, status: "blocked_unsafe_destination" };
  }

  const fileName = `${registryId}.wav`;
  const destinationPath = resolve(stagingRootRealPath, fileName);
  if (!isUnderDir(destinationPath, stagingRootRealPath)) {
    return { ok: false, status: "blocked_unsafe_destination" };
  }
  try {
    await lstat(destinationPath);
    return { ok: false, status: "blocked_existing_destination" };
  } catch {
    return { ok: true, stagingRootRealPath, destinationPath, fileName };
  }
}

function stagedDescriptor(
  registryId: string,
  fileName: string,
  bytes: number,
  now: () => number,
): MicroResponseReviewAssetFileStagingDescriptor {
  return {
    registryId,
    stagedFileName: fileName,
    playbackUrl: `${ROUTE_PREFIX}${encodeURIComponent(fileName)}`,
    routeKind: "existing-tts-audio-transport",
    devOnly: true,
    manualOnly: true,
    clientVisibleAudio: true,
    runtimeTriggered: false,
    playbackStarted: false,
    audioGenerated: false,
    bytes,
    stagedAtMs: now(),
  };
}

export function resolveMicroResponseReviewAssetFileStagingGate(
  env: Readonly<Record<string, string | undefined>> = {},
): MicroResponseReviewAssetFileStagingGate {
  return {
    env_var: MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENV_GATE,
    enabled: literalTrue(env[MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENV_GATE]),
  };
}

export function isMicroResponseReviewAssetFileStagingEnabled(
  env: Readonly<Record<string, string | undefined>> = {},
): boolean {
  return resolveMicroResponseReviewAssetFileStagingGate(env).enabled;
}

export async function stageMicroResponseReviewAssetFile(
  input: MicroResponseReviewAssetFileStagingInput,
  options: MicroResponseReviewAssetFileStagingOptions = {},
): Promise<MicroResponseReviewAssetFileStagingResult> {
  const normalizedOptions = {
    stagingRoot: options.stagingRoot ?? DEFAULT_STAGING_ROOT,
    maxBytes: options.maxBytes ?? DEFAULT_MAX_BYTES,
    now: options.now ?? Date.now,
    repoRoot: options.repoRoot ?? process.cwd(),
  } as const;
  const gates = gatesFor(input.env ?? {});

  if (!gates.file_staging.enabled) {
    return makeResult(input, normalizedOptions, "disabled", "file staging gate is disabled");
  }
  if (!gates.review_asset_staging) {
    return makeResult(input, normalizedOptions, "blocked_review_asset_staging_gate", "review asset staging gate is disabled");
  }
  if (!gates.dev_only_playback) {
    return makeResult(input, normalizedOptions, "blocked_dev_only_playback_gate", "dev-only playback gate is disabled");
  }
  if (!gates.client_visible_audio) {
    return makeResult(input, normalizedOptions, "blocked_client_visible_audio_gate", "client-visible audio gate is disabled");
  }
  if (input.context.mode !== "dev") {
    return makeResult(input, normalizedOptions, "blocked_not_dev", "file staging is dev-only");
  }
  if (input.context.manual !== true) {
    return makeResult(input, normalizedOptions, "blocked_not_manual", "manual intent is required");
  }
  if (input.context.operatorConfirmed !== true) {
    return makeResult(input, normalizedOptions, "blocked_operator_not_confirmed", "operator confirmation is required");
  }
  if (!isSafeRegistryId(input.registryId)) {
    return makeResult(input, normalizedOptions, "blocked_unknown_asset", "registry id is not safe or known");
  }

  const reviewStatus = reviewEvidenceStatus(input);
  if (reviewStatus) {
    return makeResult(input, normalizedOptions, reviewStatus, "review asset staging evidence is not sufficient");
  }

  const source = await sourceFileStatus(input, normalizedOptions);
  if (!source.ok) {
    return makeResult(input, normalizedOptions, source.status, "operator source path is not safe for staging");
  }
  const destination = await destinationStatus(input.registryId, normalizedOptions);
  if (!destination.ok) {
    return makeResult(input, normalizedOptions, destination.status, "staging destination is not safe");
  }

  await copyFile(source.sourceRealPath, destination.destinationPath);
  return makeResult(
    input,
    normalizedOptions,
    "staged",
    "review asset file staged into local dev cache",
    stagedDescriptor(input.registryId, destination.fileName, source.bytes, normalizedOptions.now),
    true,
  );
}

export function createMicroResponseReviewAssetFileStager(
  options: MicroResponseReviewAssetFileStagingOptions = {},
): MicroResponseReviewAssetFileStager {
  return {
    stageFile(input: MicroResponseReviewAssetFileStagingInput): Promise<MicroResponseReviewAssetFileStagingResult> {
      return stageMicroResponseReviewAssetFile(input, options);
    },
  };
}
