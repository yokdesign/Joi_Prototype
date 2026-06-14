import {
  completeMainVoiceAudio,
  createMainVoiceAudioRequest,
  failMainVoiceAudio,
  fallbackMainVoiceAudioToArtifact,
  startMainVoiceAudioLifecycle,
  startMainVoiceAudioProvider,
} from "./mainVoiceAudioLifecycle.js";
import type {
  MainVoiceAudioErrorCode,
  MainVoiceAudioLifecycleSnapshot,
  MainVoiceAudioMetrics,
  MainVoiceAudioState,
  MainVoiceAudioStopReason,
} from "./mainVoiceAudioLifecycle.js";

export const MAIN_VOICE_AUDIO_ARTIFACT_WRAPPER_VERSION = "main-voice-artifact-wrapper-v1" as const;

export type MainVoiceAudioArtifactFallbackReason = "artifact_route_offline_transport";

export interface MainVoiceAudioArtifactWrapperInput {
  readonly request_id?: string;
  readonly session_id: string;
  readonly turn_id: string;
  readonly provider: string;
  readonly text?: string;
  readonly text_length?: number;
  readonly text_hash?: string;
  readonly requested_at_ms?: number;
  readonly provider_started_at_ms?: number;
  readonly completed_at_ms?: number;
  readonly artifact_path?: string;
  readonly artifact_url?: string;
  readonly audio_format: string;
  readonly sample_rate: number;
  readonly channels: number;
  readonly byte_length: number;
  readonly audio_duration_ms?: number;
  readonly synthesis_time_ms?: number;
  readonly route_head_started_at_ms?: number;
  readonly route_head_completed_at_ms?: number;
  readonly route_head_latency_ms?: number;
  readonly playable_at_ms?: number;
  readonly first_playable_at_ms?: number;
  readonly fallback_reason?: MainVoiceAudioArtifactFallbackReason;
  readonly tts_diagnostics?: Record<string, unknown>;
}

export interface MainVoiceAudioArtifactFailureWrapperInput {
  readonly request_id?: string;
  readonly session_id: string;
  readonly turn_id: string;
  readonly provider: string;
  readonly text?: string;
  readonly text_length?: number;
  readonly text_hash?: string;
  readonly requested_at_ms?: number;
  readonly provider_started_at_ms?: number;
  readonly failed_at_ms?: number;
  readonly error_code: MainVoiceAudioErrorCode;
  readonly phase?: MainVoiceAudioState;
  readonly synthesis_time_ms?: number;
  readonly artifact_path?: string;
  readonly fallback_reason?: MainVoiceAudioArtifactFallbackReason;
}

export interface MainVoiceAudioArtifactObservation {
  readonly schema_version: typeof MAIN_VOICE_AUDIO_ARTIFACT_WRAPPER_VERSION;
  readonly request_id: string;
  readonly session_id: string;
  readonly turn_id: string;
  readonly provider: string;
  readonly state: MainVoiceAudioState;
  readonly fallback_reason: MainVoiceAudioArtifactFallbackReason;
  readonly stop_reason?: MainVoiceAudioStopReason;
  readonly error_code?: MainVoiceAudioErrorCode;
  readonly artifact_path?: string;
  readonly artifact_url?: string;
  readonly audio_format?: string;
  readonly sample_rate?: number;
  readonly channels?: number;
  readonly byte_length?: number;
  readonly total_audio_chunks?: number;
  readonly text_length: number;
  readonly text_hash: string;
  readonly metrics: MainVoiceAudioMetrics;
  readonly lifecycle: MainVoiceAudioLifecycleSnapshot;
  readonly tts_diagnostics?: Record<string, unknown>;
}

export function wrapMainVoiceAudioArtifactResult(
  input: MainVoiceAudioArtifactWrapperInput,
): MainVoiceAudioArtifactObservation {
  const now = Date.now();
  const requestedAtMs = input.requested_at_ms ?? input.provider_started_at_ms ?? now;
  const providerStartedAtMs = input.provider_started_at_ms ?? requestedAtMs;
  const completedAtMs = input.completed_at_ms ?? now;
  const request = createRequest(input, requestedAtMs);
  const providerStarting = startMainVoiceAudioProvider(startMainVoiceAudioLifecycle(request), providerStartedAtMs);
  const fallback = fallbackMainVoiceAudioToArtifact(providerStarting, {
    artifact_path: input.artifact_path,
    artifact_url: input.artifact_url,
    audio_format: input.audio_format,
    sample_rate: input.sample_rate,
    channels: input.channels,
    byte_length: input.byte_length,
    audio_duration_ms: input.audio_duration_ms,
    synthesis_time_ms: input.synthesis_time_ms,
    route_head_started_at_ms: input.route_head_started_at_ms,
    route_head_completed_at_ms: input.route_head_completed_at_ms,
    route_head_latency_ms: input.route_head_latency_ms,
    request_started_at_ms: requestedAtMs,
    playable_at_ms: input.playable_at_ms ?? completedAtMs,
    first_playable_at_ms: input.first_playable_at_ms,
    stop_reason: "artifact_only_completed",
  });
  const completed = completeMainVoiceAudio(fallback, {
    completed_at_ms: completedAtMs,
    stop_reason: "artifact_only_completed",
  });

  return toObservation(completed, input.fallback_reason ?? "artifact_route_offline_transport", input.tts_diagnostics);
}

export function wrapMainVoiceAudioArtifactFailure(
  input: MainVoiceAudioArtifactFailureWrapperInput,
): MainVoiceAudioArtifactObservation {
  const now = Date.now();
  const requestedAtMs = input.requested_at_ms ?? input.provider_started_at_ms ?? now;
  const providerStartedAtMs = input.provider_started_at_ms ?? requestedAtMs;
  const failedAtMs = input.failed_at_ms ?? now;
  const request = createRequest(input, requestedAtMs);
  const providerStarting = startMainVoiceAudioProvider(startMainVoiceAudioLifecycle(request), providerStartedAtMs);
  const failed = failMainVoiceAudio(providerStarting, {
    error_code: input.error_code,
    failed_at_ms: failedAtMs,
    phase: input.phase ?? "provider_starting",
    synthesis_time_ms: input.synthesis_time_ms,
    artifact_path: input.artifact_path,
  });

  return toObservation(failed, input.fallback_reason ?? "artifact_route_offline_transport");
}

export function buildMainVoiceAudioArtifactRequestId(sessionId: string, turnId: string): string {
  return `main-voice-artifact-${safeIdSegment(sessionId, "session")}-${safeIdSegment(turnId, "turn")}`.slice(0, 160);
}

type RequestInput = {
  readonly request_id?: string;
  readonly session_id: string;
  readonly turn_id: string;
  readonly provider: string;
  readonly text?: string;
  readonly text_length?: number;
  readonly text_hash?: string;
};

function createRequest(input: RequestInput, requestedAtMs: number) {
  return createMainVoiceAudioRequest({
    request_id: input.request_id ?? buildMainVoiceAudioArtifactRequestId(input.session_id, input.turn_id),
    session_id: input.session_id,
    turn_id: input.turn_id,
    provider: input.provider,
    text: input.text,
    text_length: input.text_length,
    text_hash: input.text_hash,
    requested_at_ms: requestedAtMs,
    preferred_mode: "artifact_fallback_allowed",
  });
}

function toObservation(
  lifecycle: MainVoiceAudioLifecycleSnapshot,
  fallbackReason: MainVoiceAudioArtifactFallbackReason,
  ttsDiagnostics?: Record<string, unknown>,
): MainVoiceAudioArtifactObservation {
  const completed = lifecycle.completed;
  const failed = lifecycle.failed;
  const fallback = lifecycle.artifact_fallback;

  return withoutUndefined({
    schema_version: MAIN_VOICE_AUDIO_ARTIFACT_WRAPPER_VERSION,
    request_id: lifecycle.request.request_id,
    session_id: lifecycle.request.session_id,
    turn_id: lifecycle.request.turn_id,
    provider: lifecycle.request.provider,
    state: lifecycle.state,
    fallback_reason: fallbackReason,
    stop_reason: lifecycle.stop_reason,
    error_code: failed?.error_code,
    artifact_path: completed?.artifact_path ?? fallback?.artifact_path ?? failed?.artifact_path,
    artifact_url: completed?.artifact_url ?? fallback?.artifact_url,
    audio_format: completed?.audio_format ?? fallback?.audio_format ?? lifecycle.request.audio_format,
    sample_rate: completed?.sample_rate ?? fallback?.sample_rate ?? lifecycle.request.sample_rate,
    channels: completed?.channels ?? fallback?.channels ?? lifecycle.request.channels,
    byte_length: completed?.byte_length ?? fallback?.byte_length,
    total_audio_chunks: completed?.total_audio_chunks,
    text_length: lifecycle.request.text_length,
    text_hash: lifecycle.request.text_hash,
    metrics: lifecycle.metrics,
    lifecycle,
    tts_diagnostics: ttsDiagnostics,
  });
}

function safeIdSegment(value: string, fallback: string): string {
  const cleaned = value.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 120);
  return cleaned || fallback;
}

function withoutUndefined<T extends Record<string, unknown>>(input: T): T {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) out[key] = value;
  }
  return out as T;
}
