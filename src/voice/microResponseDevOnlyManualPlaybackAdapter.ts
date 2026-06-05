import type {
  MicroResponseAssetEntry,
  MicroResponseAssetRegistry,
  MicroResponseDeferredAsset,
  MicroResponseExcludedAsset,
} from "./microResponseAssetRegistry.js";

export const MICRO_RESPONSE_DEV_ONLY_MANUAL_PLAYBACK_ADAPTER_VERSION =
  "micro-response-dev-only-manual-playback-adapter-v1" as const;

export const MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENV_GATE =
  "JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED" as const;

export const MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENV_GATE =
  "JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED" as const;

export const MICRO_RESPONSE_RUNTIME_PLAYBACK_RESERVED_ENV_GATE =
  "JOI_MICRO_RESPONSE_PLAYBACK_ENABLED" as const;

const DEFAULT_ROUTE_PREFIX = "/audio/tts-audio/" as const;
const DEFAULT_ROUTE_SESSION_ID = "micro_response_dev" as const;
const SAFE_ROUTE_SESSION_ID_RE = /^[A-Za-z0-9_-]+$/;
const SAFE_ROUTE_FILENAME_RE = /^[A-Za-z0-9_-]+\.(mp3|wav|opus)$/;
const SAFE_REVIEW_OWNER_STATUS_RE = /(OWNER_ACCEPTED|OWNER_RETAINED|OWNER_REVIEW_AUTHORIZED)/;
const UNSAFE_REVIEW_STATUS_RE = /(rejected|excluded|deferred|problem|duration_overflow|generation_failed|incomplete)/i;

export type MicroResponseDevOnlyManualPlaybackStatus =
  | "disabled"
  | "blocked_not_dev"
  | "blocked_not_manual"
  | "blocked_runtime_triggered"
  | "blocked_unknown_asset"
  | "blocked_unapproved_asset"
  | "blocked_unsafe_route"
  | "blocked_generation_forbidden"
  | "available";

export type MicroResponseDevOnlyManualPlaybackDisabledReason =
  | "dev_only_playback_gate_off"
  | "client_visible_audio_gate_off";

export type MicroResponseDevOnlyManualPlaybackRequestedOperation =
  | "descriptor_only"
  | "generate"
  | "synthesize"
  | "copy_audio"
  | "read_audio"
  | "provider"
  | "opc"
  | "tts"
  | "inference";

export interface MicroResponseDevOnlyManualPlaybackGate {
  readonly env_var:
    | typeof MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENV_GATE
    | typeof MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENV_GATE
    | typeof MICRO_RESPONSE_RUNTIME_PLAYBACK_RESERVED_ENV_GATE;
  readonly enabled: boolean;
}

export interface MicroResponseDevOnlyManualPlaybackGates {
  readonly dev_only_playback: MicroResponseDevOnlyManualPlaybackGate;
  readonly client_visible_audio: MicroResponseDevOnlyManualPlaybackGate;
  readonly runtime_playback_reserved: MicroResponseDevOnlyManualPlaybackGate;
}

export interface MicroResponseDevOnlyManualPlaybackRequest {
  readonly assetId: string;
  readonly mode: "dev" | string;
  readonly manual?: boolean;
  readonly runtimeTriggered?: boolean;
  readonly requestedOperation?: MicroResponseDevOnlyManualPlaybackRequestedOperation;
}

export interface MicroResponseDevOnlyManualPlaybackAdapterOptions {
  readonly registry: MicroResponseAssetRegistry;
  readonly approvedAssetIds: readonly string[];
  readonly envLike?: Readonly<Record<string, string | undefined | null>>;
  readonly routePrefix?: string;
  readonly routeSessionId?: string;
  readonly routeFilenamesByAssetId?: Readonly<Record<string, string>>;
}

export interface MicroResponseDevOnlyManualPlaybackDescriptor {
  readonly status: "available";
  readonly assetId: string;
  readonly registryId: string;
  readonly label: string;
  readonly category: string;
  readonly durationMs: number;
  readonly audioSha256Prefix: string;
  readonly routeKind: "existing-tts-audio-transport";
  readonly playbackUrl: string;
  readonly devOnly: true;
  readonly manualOnly: true;
  readonly clientVisibleAudio: true;
  readonly generatedAudio: false;
  readonly runtimeTriggered: false;
  readonly playbackStarted: false;
  readonly audioRead: false;
  readonly audioCopied: false;
  readonly audioGenerated: false;
}

interface MicroResponseDevOnlyManualPlaybackBaseResult {
  readonly version: typeof MICRO_RESPONSE_DEV_ONLY_MANUAL_PLAYBACK_ADAPTER_VERSION;
  readonly status: MicroResponseDevOnlyManualPlaybackStatus;
  readonly gates: MicroResponseDevOnlyManualPlaybackGates;
  readonly descriptor: MicroResponseDevOnlyManualPlaybackDescriptor | null;
  readonly disabled_reasons: readonly MicroResponseDevOnlyManualPlaybackDisabledReason[];
  readonly devOnly: true;
  readonly manualOnly: boolean;
  readonly clientVisibleAudio: boolean;
  readonly generatedAudio: false;
  readonly runtimeTriggered: boolean;
  readonly playbackStarted: false;
  readonly audioRead: false;
  readonly audioCopied: false;
  readonly audioGenerated: false;
}

export interface MicroResponseDevOnlyManualPlaybackBlockedResult
  extends MicroResponseDevOnlyManualPlaybackBaseResult {
  readonly status: Exclude<MicroResponseDevOnlyManualPlaybackStatus, "available">;
  readonly descriptor: null;
  readonly reason: string;
}

export interface MicroResponseDevOnlyManualPlaybackAvailableResult
  extends MicroResponseDevOnlyManualPlaybackBaseResult {
  readonly status: "available";
  readonly descriptor: MicroResponseDevOnlyManualPlaybackDescriptor;
  readonly reason: "available";
  readonly manualOnly: true;
  readonly clientVisibleAudio: true;
  readonly runtimeTriggered: false;
}

export type MicroResponseDevOnlyManualPlaybackResult =
  | MicroResponseDevOnlyManualPlaybackBlockedResult
  | MicroResponseDevOnlyManualPlaybackAvailableResult;

export interface MicroResponseDevOnlyManualPlaybackAdapter {
  createDescriptor(request: MicroResponseDevOnlyManualPlaybackRequest): MicroResponseDevOnlyManualPlaybackResult;
}

type KnownAsset =
  | { readonly kind: "entry"; readonly entry: MicroResponseAssetEntry }
  | { readonly kind: "deferred"; readonly entry: MicroResponseDeferredAsset }
  | { readonly kind: "excluded"; readonly entry: MicroResponseExcludedAsset };

function isGateEnabled(
  envLike: Readonly<Record<string, string | undefined | null>>,
  envVar: string,
): boolean {
  return envLike[envVar] === "true";
}

export function resolveMicroResponseDevOnlyManualPlaybackGates(
  envLike: Readonly<Record<string, string | undefined | null>> = {},
): MicroResponseDevOnlyManualPlaybackGates {
  return {
    dev_only_playback: {
      env_var: MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENV_GATE,
      enabled: isGateEnabled(envLike, MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENV_GATE),
    },
    client_visible_audio: {
      env_var: MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENV_GATE,
      enabled: isGateEnabled(envLike, MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENV_GATE),
    },
    runtime_playback_reserved: {
      env_var: MICRO_RESPONSE_RUNTIME_PLAYBACK_RESERVED_ENV_GATE,
      enabled: isGateEnabled(envLike, MICRO_RESPONSE_RUNTIME_PLAYBACK_RESERVED_ENV_GATE),
    },
  };
}

function disabledReasonsFor(
  gates: MicroResponseDevOnlyManualPlaybackGates,
): readonly MicroResponseDevOnlyManualPlaybackDisabledReason[] {
  const reasons: MicroResponseDevOnlyManualPlaybackDisabledReason[] = [];
  if (!gates.dev_only_playback.enabled) {
    reasons.push("dev_only_playback_gate_off");
  }
  if (!gates.client_visible_audio.enabled) {
    reasons.push("client_visible_audio_gate_off");
  }
  return reasons;
}

function makeBlockedResult(
  status: Exclude<MicroResponseDevOnlyManualPlaybackStatus, "available">,
  gates: MicroResponseDevOnlyManualPlaybackGates,
  request: MicroResponseDevOnlyManualPlaybackRequest,
  reason: string,
): MicroResponseDevOnlyManualPlaybackBlockedResult {
  return {
    version: MICRO_RESPONSE_DEV_ONLY_MANUAL_PLAYBACK_ADAPTER_VERSION,
    status,
    gates,
    descriptor: null,
    disabled_reasons: status === "disabled" ? disabledReasonsFor(gates) : [],
    reason,
    devOnly: true,
    manualOnly: request.manual === true,
    clientVisibleAudio: gates.client_visible_audio.enabled,
    generatedAudio: false,
    runtimeTriggered: request.runtimeTriggered === true || request.mode !== "dev",
    playbackStarted: false,
    audioRead: false,
    audioCopied: false,
    audioGenerated: false,
  };
}

function makeAvailableResult(
  gates: MicroResponseDevOnlyManualPlaybackGates,
  descriptor: MicroResponseDevOnlyManualPlaybackDescriptor,
): MicroResponseDevOnlyManualPlaybackAvailableResult {
  return {
    version: MICRO_RESPONSE_DEV_ONLY_MANUAL_PLAYBACK_ADAPTER_VERSION,
    status: "available",
    gates,
    descriptor,
    disabled_reasons: [],
    reason: "available",
    devOnly: true,
    manualOnly: true,
    clientVisibleAudio: true,
    generatedAudio: false,
    runtimeTriggered: false,
    playbackStarted: false,
    audioRead: false,
    audioCopied: false,
    audioGenerated: false,
  };
}

function activeReviewEntries(registry: MicroResponseAssetRegistry): readonly MicroResponseAssetEntry[] {
  return [...registry.entries, ...(registry.caution_entries ?? [])];
}

function findKnownAsset(registry: MicroResponseAssetRegistry, assetId: string): KnownAsset | null {
  const entry = activeReviewEntries(registry).find(
    (candidate) => candidate.registry_id === assetId || candidate.asset_id === assetId,
  );
  if (entry) {
    return { kind: "entry", entry };
  }

  const deferred = (registry.deferred_entries ?? []).find(
    (candidate) => candidate.registry_id === assetId || candidate.asset_id === assetId,
  );
  if (deferred) {
    return { kind: "deferred", entry: deferred };
  }

  const excluded = (registry.excluded_assets ?? []).find((candidate) => candidate.asset_id === assetId);
  if (excluded) {
    return { kind: "excluded", entry: excluded };
  }

  return null;
}

function isEntryReviewApproved(
  entry: MicroResponseAssetEntry,
  approvedAssetIds: readonly string[],
): boolean {
  if (!approvedAssetIds.includes(entry.registry_id)) {
    return false;
  }
  const reviewText = [
    entry.owner_listening_status,
    entry.registry_status,
    entry.source_eval_status,
    entry.registry_tier,
  ].join(" ");
  return (
    entry.runtime_enabled === false &&
    entry.client_visible === false &&
    SAFE_REVIEW_OWNER_STATUS_RE.test(entry.owner_listening_status) &&
    !UNSAFE_REVIEW_STATUS_RE.test(reviewText)
  );
}

function requestedOperationForbidden(
  operation: MicroResponseDevOnlyManualPlaybackRequestedOperation | undefined,
): boolean {
  return operation !== undefined && operation !== "descriptor_only";
}

function safeRoutePartsFor(
  entry: MicroResponseAssetEntry,
  options: MicroResponseDevOnlyManualPlaybackAdapterOptions,
): { readonly ok: true; readonly playbackUrl: string } | { readonly ok: false } {
  const routePrefix = options.routePrefix ?? DEFAULT_ROUTE_PREFIX;
  if (routePrefix !== DEFAULT_ROUTE_PREFIX) {
    return { ok: false };
  }

  const sessionId = options.routeSessionId ?? DEFAULT_ROUTE_SESSION_ID;
  const filename = options.routeFilenamesByAssetId?.[entry.registry_id] ?? `${entry.registry_id}.wav`;
  if (!SAFE_ROUTE_SESSION_ID_RE.test(sessionId) || !SAFE_ROUTE_FILENAME_RE.test(filename)) {
    return { ok: false };
  }

  return {
    ok: true,
    playbackUrl: `${routePrefix}${encodeURIComponent(sessionId)}/${encodeURIComponent(filename)}`,
  };
}

function descriptorFor(
  entry: MicroResponseAssetEntry,
  playbackUrl: string,
): MicroResponseDevOnlyManualPlaybackDescriptor {
  return {
    status: "available",
    assetId: entry.registry_id,
    registryId: entry.registry_id,
    label: entry.text_label,
    category: entry.category,
    durationMs: entry.duration_ms,
    audioSha256Prefix: entry.audio_sha256.slice(0, 12),
    routeKind: "existing-tts-audio-transport",
    playbackUrl,
    devOnly: true,
    manualOnly: true,
    clientVisibleAudio: true,
    generatedAudio: false,
    runtimeTriggered: false,
    playbackStarted: false,
    audioRead: false,
    audioCopied: false,
    audioGenerated: false,
  };
}

export function createMicroResponseDevOnlyManualPlaybackDescriptor(
  request: MicroResponseDevOnlyManualPlaybackRequest,
  options: MicroResponseDevOnlyManualPlaybackAdapterOptions,
): MicroResponseDevOnlyManualPlaybackResult {
  const gates = resolveMicroResponseDevOnlyManualPlaybackGates(options.envLike ?? {});
  if (!gates.dev_only_playback.enabled || !gates.client_visible_audio.enabled) {
    return makeBlockedResult("disabled", gates, request, "required dev-only manual playback gates are disabled");
  }
  if (request.mode !== "dev") {
    return makeBlockedResult("blocked_not_dev", gates, request, "manual review descriptors require dev mode");
  }
  if (request.runtimeTriggered === true) {
    return makeBlockedResult(
      "blocked_runtime_triggered",
      gates,
      request,
      "runtime-triggered playback descriptors are not authorized",
    );
  }
  if (request.manual !== true) {
    return makeBlockedResult("blocked_not_manual", gates, request, "manual review descriptors require manual intent");
  }
  if (requestedOperationForbidden(request.requestedOperation)) {
    return makeBlockedResult(
      "blocked_generation_forbidden",
      gates,
      request,
      "manual review descriptors must not request audio generation or transport-side effects",
    );
  }

  const known = findKnownAsset(options.registry, request.assetId);
  if (!known) {
    return makeBlockedResult("blocked_unknown_asset", gates, request, "selected asset id is not present in registry metadata");
  }
  if (known.kind !== "entry" || !isEntryReviewApproved(known.entry, options.approvedAssetIds)) {
    return makeBlockedResult("blocked_unapproved_asset", gates, request, "selected asset id is not approved for manual review");
  }

  const route = safeRoutePartsFor(known.entry, options);
  if (!route.ok) {
    return makeBlockedResult("blocked_unsafe_route", gates, request, "safe route descriptor could not be constructed");
  }

  return makeAvailableResult(gates, descriptorFor(known.entry, route.playbackUrl));
}

export function createMicroResponseDevOnlyManualPlaybackAdapter(
  options: MicroResponseDevOnlyManualPlaybackAdapterOptions,
): MicroResponseDevOnlyManualPlaybackAdapter {
  return {
    createDescriptor(request: MicroResponseDevOnlyManualPlaybackRequest): MicroResponseDevOnlyManualPlaybackResult {
      return createMicroResponseDevOnlyManualPlaybackDescriptor(request, options);
    },
  };
}
