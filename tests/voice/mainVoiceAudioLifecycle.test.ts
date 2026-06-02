import { describe, expect, it } from "vitest";
import {
  MAIN_VOICE_AUDIO_LIFECYCLE_VERSION,
  MainVoiceAudioLifecycleError,
  acceptMainVoiceAudioChunk,
  awaitFirstMainVoiceAudioChunk,
  calculateMainVoiceAudioMetrics,
  cancelMainVoiceAudio,
  completeMainVoiceAudio,
  createMainVoiceAudioRequest,
  failMainVoiceAudio,
  fallbackMainVoiceAudioToArtifact,
  hashMainVoiceText,
  startMainVoiceAudioLifecycle,
  startMainVoiceAudioProvider,
  timeoutMainVoiceAudio,
} from "../../src/voice/mainVoiceAudioLifecycle.js";
import type {
  MainVoiceAudioChunkInput,
  MainVoiceAudioLifecycleErrorCode,
  MainVoiceAudioLifecycleSnapshot,
  MainVoiceAudioRequest,
} from "../../src/voice/mainVoiceAudioLifecycle.js";

function makeRequest(overrides: Partial<Parameters<typeof createMainVoiceAudioRequest>[0]> = {}): MainVoiceAudioRequest {
  return createMainVoiceAudioRequest({
    request_id: "req-a4d-001",
    session_id: "session-a4d",
    turn_id: "turn-a4d",
    provider: "cosyvoice3",
    text: "private synthesis text must not leak",
    requested_at_ms: 1000,
    preferred_mode: "streaming_candidate",
    audio_format: "audio/wav",
    sample_rate: 24000,
    channels: 1,
    ...overrides,
  });
}

function makeChunkingLifecycle(): MainVoiceAudioLifecycleSnapshot {
  return awaitFirstMainVoiceAudioChunk(startMainVoiceAudioProvider(startMainVoiceAudioLifecycle(makeRequest()), 1100), 1150);
}

function chunk(
  chunk_index: number,
  emitted_at_ms: number,
  overrides: Partial<MainVoiceAudioChunkInput> = {},
): MainVoiceAudioChunkInput {
  return {
    chunk_index,
    is_last_chunk: false,
    audio_format: "audio/wav",
    sample_rate: 24000,
    channels: 1,
    byte_length: 400,
    audio_duration_ms: 500,
    emitted_at_ms,
    ...overrides,
  };
}

function expectLifecycleError(fn: () => unknown, code: MainVoiceAudioLifecycleErrorCode): void {
  try {
    fn();
    throw new Error("expected lifecycle error");
  } catch (error) {
    expect(error).toBeInstanceOf(MainVoiceAudioLifecycleError);
    expect((error as MainVoiceAudioLifecycleError).code).toBe(code);
  }
}

describe("main voice internal audio lifecycle", () => {
  it("creates a redaction-safe request envelope without storing full text", () => {
    const text = "private synthesis text must not leak";
    const request = makeRequest({ text });
    const serialized = JSON.stringify(request);

    expect(request.schema_version).toBe(MAIN_VOICE_AUDIO_LIFECYCLE_VERSION);
    expect(request.output_intent).toBe("main_voice");
    expect(request.text_length).toBe(text.length);
    expect(request.text_hash).toBe(hashMainVoiceText(text));
    expect(serialized).not.toContain(text);
  });

  it("moves requested provider_starting first_chunk_pending chunking completed with latency metrics", () => {
    const requested = startMainVoiceAudioLifecycle(makeRequest());
    const providerStarting = startMainVoiceAudioProvider(requested, 1100);
    const firstChunkPending = awaitFirstMainVoiceAudioChunk(providerStarting, 1150);
    const firstChunk = acceptMainVoiceAudioChunk(firstChunkPending, chunk(0, 1250));
    const lastChunk = acceptMainVoiceAudioChunk(
      firstChunk,
      chunk(1, 1500, { is_last_chunk: true, byte_length: 600, audio_duration_ms: 700 }),
    );
    const completed = completeMainVoiceAudio(lastChunk, {
      completed_at_ms: 1700,
      first_playable_at_ms: 900,
    });

    expect(completed.state).toBe("completed");
    expect(completed.completed?.total_audio_chunks).toBe(2);
    expect(completed.completed?.byte_length).toBe(1000);
    expect(completed.completed?.audio_duration_ms).toBe(1200);
    expect(completed.completed?.synthesis_time_ms).toBe(600);
    expect(completed.completed?.time_to_first_audio_ms).toBe(150);
    expect(completed.completed?.first_playable_at_ms).toBe(900);
    expect(completed.completed?.rtf).toBe(0.5);
    expect(completed.metrics.inter_chunk_latency_ms).toEqual([250]);
  });

  it("records artifact fallback as an internal lifecycle state without transport schema exposure", () => {
    const providerStarting = startMainVoiceAudioProvider(startMainVoiceAudioLifecycle(makeRequest()), 1100);
    const fallback = fallbackMainVoiceAudioToArtifact(providerStarting, {
      artifact_path: "/tmp/joi-main-voice/req-a4d-001.wav",
      artifact_url: "/artifacts/tts-audio/session-a4d/turn-a4d.wav",
      audio_format: "audio/wav",
      sample_rate: 24000,
      channels: 1,
      byte_length: 2048,
      audio_duration_ms: 1200,
      synthesis_time_ms: 600,
      route_head_latency_ms: 40,
      first_playable_at_ms: 900,
      stop_reason: "artifact_fallback",
    });
    const completed = completeMainVoiceAudio(fallback, { completed_at_ms: 1700 });

    expect(fallback.state).toBe("artifact_fallback");
    expect(completed.completed?.artifact_url).toContain("/artifacts/tts-audio/");
    expect(completed.completed?.total_audio_chunks).toBe(1);
    expect(completed.completed?.rtf).toBe(0.5);
    expect(JSON.stringify(completed)).not.toContain("turn_finished");
    expect(JSON.stringify(completed)).not.toContain("speech.data");
    expect(JSON.stringify(completed)).not.toContain("speech.completed");
  });

  it("supports cancellable requested and chunking states", () => {
    const requestedCancel = cancelMainVoiceAudio(startMainVoiceAudioLifecycle(makeRequest()), {
      cancelled_at_ms: 1010,
      stop_reason: "owner_stop",
    });
    const chunkingCancel = cancelMainVoiceAudio(acceptMainVoiceAudioChunk(makeChunkingLifecycle(), chunk(0, 1250)), {
      cancelled_at_ms: 1300,
      stop_reason: "barge_in",
    });

    expect(requestedCancel.state).toBe("cancelled");
    expect(requestedCancel.cancelled?.stop_reason).toBe("owner_stop");
    expect(chunkingCancel.state).toBe("cancelled");
    expect(chunkingCancel.cancelled?.stop_reason).toBe("barge_in");
  });

  it("supports timeout from requested and first_chunk_pending states", () => {
    const requestedTimeout = timeoutMainVoiceAudio(startMainVoiceAudioLifecycle(makeRequest()), {
      timed_out_at_ms: 1500,
      phase: "requested",
    });
    const pendingTimeout = timeoutMainVoiceAudio(makeChunkingLifecycle(), {
      timed_out_at_ms: 1800,
      phase: "first_chunk_pending",
    });

    expect(requestedTimeout.state).toBe("timed_out");
    expect(requestedTimeout.timed_out_phase).toBe("requested");
    expect(pendingTimeout.state).toBe("timed_out");
    expect(pendingTimeout.timed_out_phase).toBe("first_chunk_pending");
  });

  it("supports failure from provider_starting and chunking states", () => {
    const providerFailure = failMainVoiceAudio(startMainVoiceAudioProvider(startMainVoiceAudioLifecycle(makeRequest()), 1100), {
      failed_at_ms: 1200,
      error_code: "provider_unreachable",
      phase: "provider_starting",
    });
    const chunkFailure = failMainVoiceAudio(acceptMainVoiceAudioChunk(makeChunkingLifecycle(), chunk(0, 1250)), {
      failed_at_ms: 1400,
      error_code: "invalid_audio",
      phase: "chunking",
    });

    expect(providerFailure.state).toBe("failed");
    expect(providerFailure.failed?.phase).toBe("provider_starting");
    expect(chunkFailure.state).toBe("failed");
    expect(chunkFailure.failed?.phase).toBe("chunking");
  });

  it("rejects out-of-order chunks and chunks after a final chunk", () => {
    const chunking = makeChunkingLifecycle();
    expectLifecycleError(() => acceptMainVoiceAudioChunk(chunking, chunk(1, 1250)), "E_CHUNK_INDEX_OUT_OF_ORDER");

    const completedChunks = acceptMainVoiceAudioChunk(chunking, chunk(0, 1250, { is_last_chunk: true }));
    expectLifecycleError(() => acceptMainVoiceAudioChunk(completedChunks, chunk(1, 1500)), "E_CHUNK_AFTER_LAST");
  });

  it("rejects empty or invalid audio chunks with controllable lifecycle errors", () => {
    const chunking = makeChunkingLifecycle();

    expectLifecycleError(() => acceptMainVoiceAudioChunk(chunking, chunk(0, 1250, { byte_length: 0 })), "E_AUDIO_CHUNK_EMPTY");
    expectLifecycleError(
      () => acceptMainVoiceAudioChunk(chunking, chunk(0, 1250, { audio_duration_ms: -1 })),
      "E_INVALID_NUMBER",
    );
  });

  it("calculates NIM-inspired latency metrics without enabling external streaming", () => {
    const metrics = calculateMainVoiceAudioMetrics({
      synthesis_start_at_ms: 100,
      synthesis_completed_at_ms: 700,
      audio_duration_ms: 1200,
      first_chunk_at_ms: 250,
      chunk_emitted_at_ms: [250, 500, 900],
      route_head_started_at_ms: 920,
      route_head_completed_at_ms: 960,
      request_started_at_ms: 100,
      playable_at_ms: 1000,
    });

    expect(metrics).toEqual({
      synthesis_time_ms: 600,
      audio_duration_ms: 1200,
      rtf: 0.5,
      time_to_first_audio_ms: 150,
      inter_chunk_latency_ms: [250, 400],
      route_head_latency_ms: 40,
      first_playable_at_ms: 900,
    });
  });
});
