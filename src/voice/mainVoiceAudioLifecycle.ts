import { createHash } from "node:crypto";

export const MAIN_VOICE_AUDIO_LIFECYCLE_VERSION = "main-voice-audio-lifecycle-v1" as const;

export type MainVoiceAudioState =
  | "requested"
  | "provider_starting"
  | "first_chunk_pending"
  | "chunking"
  | "completed"
  | "failed"
  | "cancelled"
  | "artifact_fallback"
  | "timed_out";

export type MainVoiceAudioStopReason =
  | "completed"
  | "artifact_only_completed"
  | "artifact_fallback"
  | "failed"
  | "cancelled"
  | "timed_out"
  | "barge_in"
  | "turn_superseded"
  | "session_closed"
  | "owner_stop"
  | "provider_cancelled";

export type MainVoiceAudioErrorCode =
  | "provider_timeout"
  | "provider_unreachable"
  | "synthesis_failed"
  | "artifact_write_failed"
  | "invalid_audio"
  | "route_unavailable"
  | "invalid_state"
  | "invalid_chunk"
  | "cancelled";

export type MainVoiceAudioLifecycleErrorCode =
  | "E_REQUIRED_FIELD"
  | "E_INVALID_NUMBER"
  | "E_INVALID_STATE_TRANSITION"
  | "E_CHUNK_INDEX_OUT_OF_ORDER"
  | "E_CHUNK_AFTER_LAST"
  | "E_AUDIO_CHUNK_EMPTY"
  | "E_COMPLETION_HAS_NO_AUDIO"
  | "E_ARTIFACT_FALLBACK_MISSING_REFERENCE";

export class MainVoiceAudioLifecycleError extends Error {
  readonly code: MainVoiceAudioLifecycleErrorCode;

  constructor(code: MainVoiceAudioLifecycleErrorCode, field?: string) {
    super(field ? `${code}:${field}` : code);
    this.name = "MainVoiceAudioLifecycleError";
    this.code = code;
  }
}

export interface MainVoiceAudioRequest {
  readonly schema_version: typeof MAIN_VOICE_AUDIO_LIFECYCLE_VERSION;
  readonly request_id: string;
  readonly session_id: string;
  readonly turn_id: string;
  readonly provider: string;
  readonly text_length: number;
  readonly text_hash: string;
  readonly requested_at_ms: number;
  readonly output_intent: "main_voice";
  readonly preferred_mode: "artifact_only" | "streaming_candidate" | "artifact_fallback_allowed";
  readonly audio_format?: string;
  readonly sample_rate?: number;
  readonly channels?: number;
}

export interface MainVoiceAudioChunk {
  readonly schema_version: typeof MAIN_VOICE_AUDIO_LIFECYCLE_VERSION;
  readonly request_id: string;
  readonly session_id: string;
  readonly turn_id: string;
  readonly provider: string;
  readonly chunk_index: number;
  readonly is_last_chunk: boolean;
  readonly audio_format: string;
  readonly sample_rate: number;
  readonly channels: number;
  readonly byte_length: number;
  readonly audio_duration_ms: number;
  readonly emitted_at_ms: number;
  readonly inter_chunk_latency_ms?: number;
}

export interface MainVoiceAudioMetrics {
  readonly synthesis_time_ms?: number;
  readonly audio_duration_ms?: number;
  readonly rtf?: number;
  readonly time_to_first_audio_ms?: number;
  readonly inter_chunk_latency_ms?: readonly number[];
  readonly route_head_latency_ms?: number;
  readonly first_playable_at_ms?: number;
}

export interface MainVoiceAudioCompleted {
  readonly schema_version: typeof MAIN_VOICE_AUDIO_LIFECYCLE_VERSION;
  readonly request_id: string;
  readonly session_id: string;
  readonly turn_id: string;
  readonly provider: string;
  readonly total_audio_chunks: number;
  readonly text_length: number;
  readonly text_hash: string;
  readonly audio_format: string;
  readonly sample_rate: number;
  readonly channels: number;
  readonly byte_length: number;
  readonly synthesis_time_ms?: number;
  readonly audio_duration_ms?: number;
  readonly rtf?: number;
  readonly time_to_first_audio_ms?: number;
  readonly first_playable_at_ms?: number;
  readonly artifact_url?: string;
  readonly artifact_path?: string;
  readonly stop_reason: MainVoiceAudioStopReason;
}

export interface MainVoiceAudioFailed {
  readonly schema_version: typeof MAIN_VOICE_AUDIO_LIFECYCLE_VERSION;
  readonly request_id: string;
  readonly session_id: string;
  readonly turn_id: string;
  readonly provider: string;
  readonly error_code: MainVoiceAudioErrorCode;
  readonly phase?: MainVoiceAudioState;
  readonly stop_reason: MainVoiceAudioStopReason;
  readonly synthesis_time_ms?: number;
  readonly time_to_first_audio_ms?: number;
  readonly artifact_path?: string;
  readonly failed_at_ms: number;
}

export interface MainVoiceAudioCancelled {
  readonly schema_version: typeof MAIN_VOICE_AUDIO_LIFECYCLE_VERSION;
  readonly request_id: string;
  readonly session_id: string;
  readonly turn_id: string;
  readonly provider: string;
  readonly stop_reason: MainVoiceAudioStopReason;
  readonly cancelled_at_ms: number;
  readonly chunks_emitted: number;
  readonly artifact_path?: string;
}

export interface MainVoiceAudioArtifactFallback {
  readonly schema_version: typeof MAIN_VOICE_AUDIO_LIFECYCLE_VERSION;
  readonly request_id: string;
  readonly session_id: string;
  readonly turn_id: string;
  readonly provider: string;
  readonly artifact_path?: string;
  readonly artifact_url?: string;
  readonly audio_format: string;
  readonly sample_rate?: number;
  readonly channels?: number;
  readonly byte_length?: number;
  readonly audio_duration_ms?: number;
  readonly synthesis_time_ms?: number;
  readonly route_head_latency_ms?: number;
  readonly first_playable_at_ms?: number;
  readonly stop_reason: "artifact_fallback" | "artifact_only_completed";
}

export interface MainVoiceAudioLifecycleSnapshot {
  readonly state: MainVoiceAudioState;
  readonly request: MainVoiceAudioRequest;
  readonly chunks: readonly MainVoiceAudioChunk[];
  readonly metrics: MainVoiceAudioMetrics;
  readonly provider_started_at_ms?: number;
  readonly first_chunk_pending_at_ms?: number;
  readonly completed?: MainVoiceAudioCompleted;
  readonly failed?: MainVoiceAudioFailed;
  readonly cancelled?: MainVoiceAudioCancelled;
  readonly artifact_fallback?: MainVoiceAudioArtifactFallback;
  readonly timed_out_at_ms?: number;
  readonly timed_out_phase?: MainVoiceAudioState;
  readonly stop_reason?: MainVoiceAudioStopReason;
}

export interface CreateMainVoiceAudioRequestInput {
  readonly request_id: string;
  readonly session_id: string;
  readonly turn_id: string;
  readonly provider: string;
  readonly text?: string;
  readonly text_length?: number;
  readonly text_hash?: string;
  readonly requested_at_ms?: number;
  readonly preferred_mode?: MainVoiceAudioRequest["preferred_mode"];
  readonly audio_format?: string;
  readonly sample_rate?: number;
  readonly channels?: number;
}

export interface MainVoiceAudioChunkInput {
  readonly chunk_index: number;
  readonly is_last_chunk: boolean;
  readonly audio_format: string;
  readonly sample_rate: number;
  readonly channels: number;
  readonly byte_length: number;
  readonly audio_duration_ms: number;
  readonly emitted_at_ms: number;
}

export interface MainVoiceAudioMetricsInput {
  readonly synthesis_start_at_ms?: number;
  readonly synthesis_completed_at_ms?: number;
  readonly synthesis_time_ms?: number;
  readonly audio_duration_ms?: number;
  readonly first_chunk_at_ms?: number;
  readonly chunk_emitted_at_ms?: readonly number[];
  readonly route_head_started_at_ms?: number;
  readonly route_head_completed_at_ms?: number;
  readonly route_head_latency_ms?: number;
  readonly request_started_at_ms?: number;
  readonly playable_at_ms?: number;
  readonly first_playable_at_ms?: number;
  readonly time_to_first_audio_ms?: number;
  readonly inter_chunk_latency_ms?: readonly number[];
  readonly rtf?: number;
}

export interface CompleteMainVoiceAudioInput {
  readonly completed_at_ms: number;
  readonly audio_format?: string;
  readonly sample_rate?: number;
  readonly channels?: number;
  readonly byte_length?: number;
  readonly audio_duration_ms?: number;
  readonly synthesis_time_ms?: number;
  readonly first_playable_at_ms?: number;
  readonly route_head_latency_ms?: number;
  readonly stop_reason?: MainVoiceAudioStopReason;
}

export interface FailMainVoiceAudioInput {
  readonly error_code: MainVoiceAudioErrorCode;
  readonly failed_at_ms: number;
  readonly phase?: MainVoiceAudioState;
  readonly synthesis_time_ms?: number;
  readonly artifact_path?: string;
}

export interface CancelMainVoiceAudioInput {
  readonly stop_reason: Exclude<
    MainVoiceAudioStopReason,
    "completed" | "artifact_only_completed" | "artifact_fallback" | "failed" | "timed_out"
  >;
  readonly cancelled_at_ms: number;
  readonly artifact_path?: string;
}

export interface ArtifactFallbackInput {
  readonly artifact_path?: string;
  readonly artifact_url?: string;
  readonly audio_format: string;
  readonly sample_rate?: number;
  readonly channels?: number;
  readonly byte_length?: number;
  readonly audio_duration_ms?: number;
  readonly synthesis_time_ms?: number;
  readonly route_head_started_at_ms?: number;
  readonly route_head_completed_at_ms?: number;
  readonly route_head_latency_ms?: number;
  readonly request_started_at_ms?: number;
  readonly playable_at_ms?: number;
  readonly first_playable_at_ms?: number;
  readonly stop_reason?: "artifact_fallback" | "artifact_only_completed";
}

export interface TimeoutMainVoiceAudioInput {
  readonly timed_out_at_ms: number;
  readonly phase?: MainVoiceAudioState;
  readonly synthesis_time_ms?: number;
}

export const MAIN_VOICE_AUDIO_ALLOWED_TRANSITIONS: Record<MainVoiceAudioState, readonly MainVoiceAudioState[]> = {
  requested: ["provider_starting", "cancelled", "timed_out"],
  provider_starting: ["first_chunk_pending", "artifact_fallback", "failed", "cancelled", "timed_out"],
  first_chunk_pending: ["chunking", "artifact_fallback", "failed", "cancelled", "timed_out"],
  chunking: ["chunking", "completed", "artifact_fallback", "failed", "cancelled", "timed_out"],
  completed: [],
  failed: [],
  cancelled: [],
  artifact_fallback: ["completed", "failed", "cancelled", "timed_out"],
  timed_out: ["artifact_fallback", "failed", "cancelled"],
};

export function hashMainVoiceText(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

export function createMainVoiceAudioRequest(input: CreateMainVoiceAudioRequestInput): MainVoiceAudioRequest {
  const hasText = typeof input.text === "string";
  const text_length = hasText
    ? input.text.length
    : requireNonNegativeInteger(input.text_length, "text_length");
  const text_hash = hasText
    ? hashMainVoiceText(input.text)
    : requireNonEmpty(input.text_hash, "text_hash");

  return {
    schema_version: MAIN_VOICE_AUDIO_LIFECYCLE_VERSION,
    request_id: requireNonEmpty(input.request_id, "request_id"),
    session_id: requireNonEmpty(input.session_id, "session_id"),
    turn_id: requireNonEmpty(input.turn_id, "turn_id"),
    provider: requireNonEmpty(input.provider, "provider"),
    text_length,
    text_hash,
    requested_at_ms: optionalNonNegative(input.requested_at_ms, "requested_at_ms") ?? Date.now(),
    output_intent: "main_voice",
    preferred_mode: input.preferred_mode ?? "artifact_fallback_allowed",
    audio_format: optionalNonEmpty(input.audio_format, "audio_format"),
    sample_rate: optionalPositiveInteger(input.sample_rate, "sample_rate"),
    channels: optionalPositiveInteger(input.channels, "channels"),
  };
}

export function startMainVoiceAudioLifecycle(request: MainVoiceAudioRequest): MainVoiceAudioLifecycleSnapshot {
  return {
    state: "requested",
    request,
    chunks: [],
    metrics: {},
  };
}

export function startMainVoiceAudioProvider(
  lifecycle: MainVoiceAudioLifecycleSnapshot,
  provider_started_at_ms = Date.now(),
): MainVoiceAudioLifecycleSnapshot {
  assertTransition(lifecycle.state, "provider_starting");
  return {
    ...lifecycle,
    state: "provider_starting",
    provider_started_at_ms: requireNonNegativeNumber(provider_started_at_ms, "provider_started_at_ms"),
  };
}

export function awaitFirstMainVoiceAudioChunk(
  lifecycle: MainVoiceAudioLifecycleSnapshot,
  first_chunk_pending_at_ms = Date.now(),
): MainVoiceAudioLifecycleSnapshot {
  assertTransition(lifecycle.state, "first_chunk_pending");
  return {
    ...lifecycle,
    state: "first_chunk_pending",
    first_chunk_pending_at_ms: requireNonNegativeNumber(first_chunk_pending_at_ms, "first_chunk_pending_at_ms"),
  };
}

export function acceptMainVoiceAudioChunk(
  lifecycle: MainVoiceAudioLifecycleSnapshot,
  input: MainVoiceAudioChunkInput,
): MainVoiceAudioLifecycleSnapshot {
  assertTransition(lifecycle.state, "chunking");
  const previous = lifecycle.chunks[lifecycle.chunks.length - 1];
  if (previous?.is_last_chunk) throw new MainVoiceAudioLifecycleError("E_CHUNK_AFTER_LAST", "is_last_chunk");

  const chunk_index = requireNonNegativeInteger(input.chunk_index, "chunk_index");
  if (chunk_index !== lifecycle.chunks.length) {
    throw new MainVoiceAudioLifecycleError("E_CHUNK_INDEX_OUT_OF_ORDER", "chunk_index");
  }

  const emitted_at_ms = requireNonNegativeNumber(input.emitted_at_ms, "emitted_at_ms");
  const chunk: MainVoiceAudioChunk = {
    schema_version: MAIN_VOICE_AUDIO_LIFECYCLE_VERSION,
    request_id: lifecycle.request.request_id,
    session_id: lifecycle.request.session_id,
    turn_id: lifecycle.request.turn_id,
    provider: lifecycle.request.provider,
    chunk_index,
    is_last_chunk: Boolean(input.is_last_chunk),
    audio_format: requireNonEmpty(input.audio_format, "audio_format"),
    sample_rate: requirePositiveInteger(input.sample_rate, "sample_rate"),
    channels: requirePositiveInteger(input.channels, "channels"),
    byte_length: requireNonNegativeInteger(input.byte_length, "byte_length"),
    audio_duration_ms: requireNonNegativeNumber(input.audio_duration_ms, "audio_duration_ms"),
    emitted_at_ms,
    inter_chunk_latency_ms: previous ? emitted_at_ms - previous.emitted_at_ms : undefined,
  };

  if (chunk.byte_length === 0) {
    throw new MainVoiceAudioLifecycleError("E_AUDIO_CHUNK_EMPTY", "byte_length");
  }

  if (chunk.inter_chunk_latency_ms !== undefined && chunk.inter_chunk_latency_ms < 0) {
    throw new MainVoiceAudioLifecycleError("E_INVALID_NUMBER", "inter_chunk_latency_ms");
  }

  const chunks = [...lifecycle.chunks, chunk];
  return {
    ...lifecycle,
    state: "chunking",
    chunks,
    metrics: {
      ...lifecycle.metrics,
      ...calculateMainVoiceAudioMetrics({
        synthesis_start_at_ms: lifecycle.provider_started_at_ms ?? lifecycle.request.requested_at_ms,
        first_chunk_at_ms: chunks[0]?.emitted_at_ms,
        chunk_emitted_at_ms: chunks.map((item) => item.emitted_at_ms),
        audio_duration_ms: sum(chunks.map((item) => item.audio_duration_ms)),
      }),
    },
  };
}

export function completeMainVoiceAudio(
  lifecycle: MainVoiceAudioLifecycleSnapshot,
  input: CompleteMainVoiceAudioInput,
): MainVoiceAudioLifecycleSnapshot {
  assertTransition(lifecycle.state, "completed");
  const completed_at_ms = requireNonNegativeNumber(input.completed_at_ms, "completed_at_ms");
  const summary = resolveCompletedAudioSummary(lifecycle, input);
  const metrics = {
    ...lifecycle.metrics,
    ...calculateMainVoiceAudioMetrics({
      synthesis_start_at_ms: lifecycle.provider_started_at_ms ?? lifecycle.request.requested_at_ms,
      synthesis_completed_at_ms: completed_at_ms,
      synthesis_time_ms: input.synthesis_time_ms,
      first_chunk_at_ms: lifecycle.chunks[0]?.emitted_at_ms,
      chunk_emitted_at_ms: lifecycle.chunks.map((chunk) => chunk.emitted_at_ms),
      audio_duration_ms: summary.audio_duration_ms,
      first_playable_at_ms: input.first_playable_at_ms ?? lifecycle.artifact_fallback?.first_playable_at_ms,
      route_head_latency_ms: input.route_head_latency_ms ?? lifecycle.artifact_fallback?.route_head_latency_ms,
    }),
  };

  const completed: MainVoiceAudioCompleted = {
    schema_version: MAIN_VOICE_AUDIO_LIFECYCLE_VERSION,
    request_id: lifecycle.request.request_id,
    session_id: lifecycle.request.session_id,
    turn_id: lifecycle.request.turn_id,
    provider: lifecycle.request.provider,
    total_audio_chunks: lifecycle.chunks.length || (lifecycle.artifact_fallback ? 1 : 0),
    text_length: lifecycle.request.text_length,
    text_hash: lifecycle.request.text_hash,
    audio_format: summary.audio_format,
    sample_rate: summary.sample_rate,
    channels: summary.channels,
    byte_length: summary.byte_length,
    synthesis_time_ms: metrics.synthesis_time_ms,
    audio_duration_ms: metrics.audio_duration_ms,
    rtf: metrics.rtf,
    time_to_first_audio_ms: metrics.time_to_first_audio_ms,
    first_playable_at_ms: metrics.first_playable_at_ms,
    artifact_url: lifecycle.artifact_fallback?.artifact_url,
    artifact_path: lifecycle.artifact_fallback?.artifact_path,
    stop_reason: input.stop_reason ?? (lifecycle.artifact_fallback ? lifecycle.artifact_fallback.stop_reason : "completed"),
  };

  return { ...lifecycle, state: "completed", metrics, completed, stop_reason: completed.stop_reason };
}

export function failMainVoiceAudio(
  lifecycle: MainVoiceAudioLifecycleSnapshot,
  input: FailMainVoiceAudioInput,
): MainVoiceAudioLifecycleSnapshot {
  assertTransition(lifecycle.state, "failed");
  const failed_at_ms = requireNonNegativeNumber(input.failed_at_ms, "failed_at_ms");
  const metrics = {
    ...lifecycle.metrics,
    ...calculateMainVoiceAudioMetrics({
      synthesis_start_at_ms: lifecycle.provider_started_at_ms ?? lifecycle.request.requested_at_ms,
      synthesis_completed_at_ms: failed_at_ms,
      synthesis_time_ms: input.synthesis_time_ms,
      first_chunk_at_ms: lifecycle.chunks[0]?.emitted_at_ms,
      chunk_emitted_at_ms: lifecycle.chunks.map((chunk) => chunk.emitted_at_ms),
    }),
  };

  const failed: MainVoiceAudioFailed = {
    schema_version: MAIN_VOICE_AUDIO_LIFECYCLE_VERSION,
    request_id: lifecycle.request.request_id,
    session_id: lifecycle.request.session_id,
    turn_id: lifecycle.request.turn_id,
    provider: lifecycle.request.provider,
    error_code: input.error_code,
    phase: input.phase,
    stop_reason: "failed",
    synthesis_time_ms: metrics.synthesis_time_ms,
    time_to_first_audio_ms: metrics.time_to_first_audio_ms,
    artifact_path: input.artifact_path,
    failed_at_ms,
  };

  return { ...lifecycle, state: "failed", metrics, failed, stop_reason: "failed" };
}

export function cancelMainVoiceAudio(
  lifecycle: MainVoiceAudioLifecycleSnapshot,
  input: CancelMainVoiceAudioInput,
): MainVoiceAudioLifecycleSnapshot {
  assertTransition(lifecycle.state, "cancelled");
  const cancelled_at_ms = requireNonNegativeNumber(input.cancelled_at_ms, "cancelled_at_ms");
  const cancelled: MainVoiceAudioCancelled = {
    schema_version: MAIN_VOICE_AUDIO_LIFECYCLE_VERSION,
    request_id: lifecycle.request.request_id,
    session_id: lifecycle.request.session_id,
    turn_id: lifecycle.request.turn_id,
    provider: lifecycle.request.provider,
    stop_reason: input.stop_reason,
    cancelled_at_ms,
    chunks_emitted: lifecycle.chunks.length,
    artifact_path: input.artifact_path ?? lifecycle.artifact_fallback?.artifact_path,
  };

  return {
    ...lifecycle,
    state: "cancelled",
    metrics: {
      ...lifecycle.metrics,
      ...calculateMainVoiceAudioMetrics({
        synthesis_start_at_ms: lifecycle.provider_started_at_ms ?? lifecycle.request.requested_at_ms,
        synthesis_completed_at_ms: cancelled_at_ms,
        first_chunk_at_ms: lifecycle.chunks[0]?.emitted_at_ms,
        chunk_emitted_at_ms: lifecycle.chunks.map((chunk) => chunk.emitted_at_ms),
      }),
    },
    cancelled,
    stop_reason: input.stop_reason,
  };
}

export function fallbackMainVoiceAudioToArtifact(
  lifecycle: MainVoiceAudioLifecycleSnapshot,
  input: ArtifactFallbackInput,
): MainVoiceAudioLifecycleSnapshot {
  assertTransition(lifecycle.state, "artifact_fallback");
  const artifact_path = optionalNonEmpty(input.artifact_path, "artifact_path");
  const artifact_url = optionalNonEmpty(input.artifact_url, "artifact_url");
  if (!artifact_path && !artifact_url) {
    throw new MainVoiceAudioLifecycleError("E_ARTIFACT_FALLBACK_MISSING_REFERENCE", "artifact_path");
  }

  const metrics = calculateMainVoiceAudioMetrics({
    synthesis_time_ms: input.synthesis_time_ms,
    audio_duration_ms: input.audio_duration_ms,
    route_head_started_at_ms: input.route_head_started_at_ms,
    route_head_completed_at_ms: input.route_head_completed_at_ms,
    route_head_latency_ms: input.route_head_latency_ms,
    request_started_at_ms: input.request_started_at_ms ?? lifecycle.request.requested_at_ms,
    playable_at_ms: input.playable_at_ms,
    first_playable_at_ms: input.first_playable_at_ms,
  });

  const fallback: MainVoiceAudioArtifactFallback = {
    schema_version: MAIN_VOICE_AUDIO_LIFECYCLE_VERSION,
    request_id: lifecycle.request.request_id,
    session_id: lifecycle.request.session_id,
    turn_id: lifecycle.request.turn_id,
    provider: lifecycle.request.provider,
    artifact_path,
    artifact_url,
    audio_format: requireNonEmpty(input.audio_format, "audio_format"),
    sample_rate: optionalPositiveInteger(input.sample_rate, "sample_rate"),
    channels: optionalPositiveInteger(input.channels, "channels"),
    byte_length: optionalPositiveInteger(input.byte_length, "byte_length"),
    audio_duration_ms: metrics.audio_duration_ms,
    synthesis_time_ms: metrics.synthesis_time_ms,
    route_head_latency_ms: metrics.route_head_latency_ms,
    first_playable_at_ms: metrics.first_playable_at_ms,
    stop_reason: input.stop_reason ?? "artifact_fallback",
  };

  return {
    ...lifecycle,
    state: "artifact_fallback",
    artifact_fallback: fallback,
    metrics: { ...lifecycle.metrics, ...metrics },
    stop_reason: fallback.stop_reason,
  };
}

export function timeoutMainVoiceAudio(
  lifecycle: MainVoiceAudioLifecycleSnapshot,
  input: TimeoutMainVoiceAudioInput,
): MainVoiceAudioLifecycleSnapshot {
  assertTransition(lifecycle.state, "timed_out");
  const timed_out_at_ms = requireNonNegativeNumber(input.timed_out_at_ms, "timed_out_at_ms");
  return {
    ...lifecycle,
    state: "timed_out",
    timed_out_at_ms,
    timed_out_phase: input.phase,
    metrics: {
      ...lifecycle.metrics,
      ...calculateMainVoiceAudioMetrics({
        synthesis_start_at_ms: lifecycle.provider_started_at_ms ?? lifecycle.request.requested_at_ms,
        synthesis_completed_at_ms: timed_out_at_ms,
        synthesis_time_ms: input.synthesis_time_ms,
        first_chunk_at_ms: lifecycle.chunks[0]?.emitted_at_ms,
        chunk_emitted_at_ms: lifecycle.chunks.map((chunk) => chunk.emitted_at_ms),
      }),
    },
    stop_reason: "timed_out",
  };
}

export function calculateMainVoiceAudioMetrics(input: MainVoiceAudioMetricsInput): MainVoiceAudioMetrics {
  const synthesis_time_ms = firstDefinedNonNegative(
    input.synthesis_time_ms,
    diffIfReady(input.synthesis_completed_at_ms, input.synthesis_start_at_ms),
  );
  const audio_duration_ms = optionalNonNegative(input.audio_duration_ms, "audio_duration_ms");
  const time_to_first_audio_ms = firstDefinedNonNegative(
    input.time_to_first_audio_ms,
    diffIfReady(input.first_chunk_at_ms, input.synthesis_start_at_ms),
  );
  const inter_chunk_latency_ms = input.inter_chunk_latency_ms
    ? validateMetricArray(input.inter_chunk_latency_ms, "inter_chunk_latency_ms")
    : diffSeries(input.chunk_emitted_at_ms ?? []);
  const route_head_latency_ms = firstDefinedNonNegative(
    input.route_head_latency_ms,
    diffIfReady(input.route_head_completed_at_ms, input.route_head_started_at_ms),
  );
  const first_playable_at_ms = firstDefinedNonNegative(
    input.first_playable_at_ms,
    diffIfReady(input.playable_at_ms, input.request_started_at_ms),
  );
  const rtf = firstDefinedNonNegative(
    input.rtf,
    synthesis_time_ms !== undefined && audio_duration_ms !== undefined && audio_duration_ms > 0
      ? synthesis_time_ms / audio_duration_ms
      : undefined,
  );

  return withoutUndefined({
    synthesis_time_ms,
    audio_duration_ms,
    rtf,
    time_to_first_audio_ms,
    inter_chunk_latency_ms: inter_chunk_latency_ms.length > 0 ? inter_chunk_latency_ms : undefined,
    route_head_latency_ms,
    first_playable_at_ms,
  });
}

function resolveCompletedAudioSummary(
  lifecycle: MainVoiceAudioLifecycleSnapshot,
  input: CompleteMainVoiceAudioInput,
): { audio_format: string; sample_rate: number; channels: number; byte_length: number; audio_duration_ms?: number } {
  const lastChunk = lifecycle.chunks[lifecycle.chunks.length - 1];
  const fallback = lifecycle.artifact_fallback;
  const audio_format = input.audio_format ?? lastChunk?.audio_format ?? fallback?.audio_format;
  const sample_rate = input.sample_rate ?? lastChunk?.sample_rate ?? fallback?.sample_rate;
  const channels = input.channels ?? lastChunk?.channels ?? fallback?.channels;
  const byte_length =
    input.byte_length ??
    (lifecycle.chunks.length > 0 ? sum(lifecycle.chunks.map((chunk) => chunk.byte_length)) : fallback?.byte_length);
  const audio_duration_ms =
    input.audio_duration_ms ??
    (lifecycle.chunks.length > 0
      ? sum(lifecycle.chunks.map((chunk) => chunk.audio_duration_ms))
      : fallback?.audio_duration_ms);

  if (!audio_format || sample_rate === undefined || channels === undefined || byte_length === undefined) {
    throw new MainVoiceAudioLifecycleError("E_COMPLETION_HAS_NO_AUDIO", "audio_summary");
  }

  return {
    audio_format: requireNonEmpty(audio_format, "audio_format"),
    sample_rate: requirePositiveInteger(sample_rate, "sample_rate"),
    channels: requirePositiveInteger(channels, "channels"),
    byte_length: requirePositiveInteger(byte_length, "byte_length"),
    audio_duration_ms: optionalNonNegative(audio_duration_ms, "audio_duration_ms"),
  };
}

function assertTransition(from: MainVoiceAudioState, to: MainVoiceAudioState): void {
  if (from === to && from === "chunking") return;
  if (!MAIN_VOICE_AUDIO_ALLOWED_TRANSITIONS[from].includes(to)) {
    throw new MainVoiceAudioLifecycleError("E_INVALID_STATE_TRANSITION", `${from}->${to}`);
  }
}

function requireNonEmpty(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new MainVoiceAudioLifecycleError("E_REQUIRED_FIELD", field);
  }
  return value;
}

function optionalNonEmpty(value: unknown, field: string): string | undefined {
  if (value === undefined) return undefined;
  return requireNonEmpty(value, field);
}

function requireNonNegativeNumber(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new MainVoiceAudioLifecycleError("E_INVALID_NUMBER", field);
  }
  return value;
}

function optionalNonNegative(value: unknown, field: string): number | undefined {
  if (value === undefined) return undefined;
  return requireNonNegativeNumber(value, field);
}

function requirePositiveInteger(value: unknown, field: string): number {
  const n = requireNonNegativeInteger(value, field);
  if (n <= 0) throw new MainVoiceAudioLifecycleError("E_INVALID_NUMBER", field);
  return n;
}

function optionalPositiveInteger(value: unknown, field: string): number | undefined {
  if (value === undefined) return undefined;
  return requirePositiveInteger(value, field);
}

function requireNonNegativeInteger(value: unknown, field: string): number {
  const n = requireNonNegativeNumber(value, field);
  if (!Number.isInteger(n)) throw new MainVoiceAudioLifecycleError("E_INVALID_NUMBER", field);
  return n;
}

function diffIfReady(end?: number, start?: number): number | undefined {
  if (end === undefined || start === undefined) return undefined;
  const diff = end - start;
  if (diff < 0) throw new MainVoiceAudioLifecycleError("E_INVALID_NUMBER", "time_delta");
  return diff;
}

function diffSeries(values: readonly number[]): readonly number[] {
  if (values.length < 2) return [];
  const out: number[] = [];
  for (let i = 1; i < values.length; i += 1) {
    const diff = diffIfReady(values[i], values[i - 1]);
    if (diff !== undefined) out.push(diff);
  }
  return out;
}

function validateMetricArray(values: readonly number[], field: string): readonly number[] {
  return values.map((value) => requireNonNegativeNumber(value, field));
}

function firstDefinedNonNegative(...values: Array<number | undefined>): number | undefined {
  const found = values.find((value): value is number => value !== undefined);
  return found === undefined ? undefined : requireNonNegativeNumber(found, "metric");
}

function sum(values: readonly number[]): number {
  return values.reduce((acc, value) => acc + value, 0);
}

function withoutUndefined<T extends Record<string, unknown>>(input: T): T {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) out[key] = value;
  }
  return out as T;
}
