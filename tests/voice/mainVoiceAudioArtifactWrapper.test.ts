import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  MAIN_VOICE_AUDIO_ARTIFACT_WRAPPER_VERSION,
  buildMainVoiceAudioArtifactRequestId,
  wrapMainVoiceAudioArtifactFailure,
  wrapMainVoiceAudioArtifactResult,
} from "../../src/voice/mainVoiceAudioArtifactWrapper.js";
import { hashMainVoiceText } from "../../src/voice/mainVoiceAudioLifecycle.js";

describe("main voice audio artifact wrapper", () => {
  it("wraps an artifact-only result into a completed lifecycle observation without storing raw text", () => {
    const privateText = "private main voice text should not be serialized";
    const observation = wrapMainVoiceAudioArtifactResult({
      request_id: "req-a5b-001",
      session_id: "session-a5b",
      turn_id: "turn-a5b",
      provider: "cosyvoice3-opc-a2-v1",
      text: privateText,
      requested_at_ms: 1000,
      provider_started_at_ms: 1100,
      completed_at_ms: 1700,
      playable_at_ms: 1900,
      artifact_path: "/tmp/joi-main-voice/session-a5b/turn-a5b.wav",
      artifact_url: "/audio/tts-audio/session-a5b/turn-a5b.wav",
      audio_format: "audio/wav",
      sample_rate: 24000,
      channels: 1,
      byte_length: 2048,
      audio_duration_ms: 1200,
      synthesis_time_ms: 600,
      route_head_latency_ms: 40,
    });

    expect(observation.schema_version).toBe(MAIN_VOICE_AUDIO_ARTIFACT_WRAPPER_VERSION);
    expect(observation.state).toBe("completed");
    expect(observation.fallback_reason).toBe("artifact_route_offline_transport");
    expect(observation.stop_reason).toBe("artifact_only_completed");
    expect(observation.total_audio_chunks).toBe(1);
    expect(observation.text_length).toBe(privateText.length);
    expect(observation.text_hash).toBe(hashMainVoiceText(privateText));
    expect(observation.metrics).toEqual({
      synthesis_time_ms: 600,
      audio_duration_ms: 1200,
      rtf: 0.5,
      route_head_latency_ms: 40,
      first_playable_at_ms: 900,
    });
    expect(observation.lifecycle.artifact_fallback?.stop_reason).toBe("artifact_only_completed");
    expect(JSON.stringify(observation)).not.toContain(privateText);
  });

  it("accepts pre-redacted text metadata when raw text is unavailable", () => {
    const textHash = hashMainVoiceText("already redacted source");
    const observation = wrapMainVoiceAudioArtifactResult({
      session_id: "session-a5b",
      turn_id: "turn-redacted",
      provider: "cosyvoice3-opc-a2-v1",
      text_length: 23,
      text_hash: textHash,
      requested_at_ms: 100,
      provider_started_at_ms: 100,
      completed_at_ms: 250,
      artifact_url: "/audio/tts-audio/session-a5b/turn-redacted.wav",
      audio_format: "audio/wav",
      sample_rate: 24000,
      channels: 1,
      byte_length: 1024,
      synthesis_time_ms: 150,
    });

    expect(observation.request_id).toBe(buildMainVoiceAudioArtifactRequestId("session-a5b", "turn-redacted"));
    expect(observation.text_length).toBe(23);
    expect(observation.text_hash).toBe(textHash);
    expect(observation.artifact_url).toBe("/audio/tts-audio/session-a5b/turn-redacted.wav");
  });

  it("does not require audio duration when CosyVoice returns only artifact bytes", () => {
    const observation = wrapMainVoiceAudioArtifactResult({
      session_id: "session-a5b",
      turn_id: "turn-no-duration",
      provider: "cosyvoice3-opc-a2-v1",
      text: "duration is unknown",
      requested_at_ms: 10,
      provider_started_at_ms: 10,
      completed_at_ms: 42,
      artifact_path: "/tmp/joi-main-voice/session-a5b/turn-no-duration.wav",
      audio_format: "audio/wav",
      sample_rate: 24000,
      channels: 1,
      byte_length: 512,
    });

    expect(observation.state).toBe("completed");
    expect(observation.metrics.synthesis_time_ms).toBe(32);
    expect(observation.metrics.audio_duration_ms).toBeUndefined();
    expect(observation.metrics.rtf).toBeUndefined();
  });

  it("records failure observations with an internal error code", () => {
    const observation = wrapMainVoiceAudioArtifactFailure({
      request_id: "req-a5b-fail",
      session_id: "session-a5b",
      turn_id: "turn-fail",
      provider: "cosyvoice3-opc-a2-v1",
      text: "failed text should not leak",
      requested_at_ms: 1000,
      provider_started_at_ms: 1005,
      failed_at_ms: 1200,
      error_code: "artifact_write_failed",
      phase: "provider_starting",
      artifact_path: "/tmp/joi-main-voice/session-a5b/turn-fail.wav",
    });

    expect(observation.state).toBe("failed");
    expect(observation.error_code).toBe("artifact_write_failed");
    expect(observation.stop_reason).toBe("failed");
    expect(observation.metrics.synthesis_time_ms).toBe(195);
    expect(JSON.stringify(observation)).not.toContain("failed text should not leak");
  });

  it("keeps the wrapper internal and avoids external transport contract changes", async () => {
    const providerInterface = await readFile(new URL("../../src/providers/interfaces.ts", import.meta.url), "utf8");
    const serverTypes = await readFile(new URL("../../src/types.ts", import.meta.url), "utf8");
    const ttsChunkIx = serverTypes.indexOf('type: "tts_chunk"');
    const ttsChunkSnippet = serverTypes.slice(ttsChunkIx, ttsChunkIx + 500);

    expect(providerInterface).toContain("streamSpeak(");
    expect(providerInterface).not.toContain("MainVoiceAudioArtifactObservation");
    expect(providerInterface).not.toContain("audioBytes");
    expect(ttsChunkIx).toBeGreaterThanOrEqual(0);
    expect(ttsChunkSnippet).toContain("text: string; isFinal: boolean");
    expect(ttsChunkSnippet).not.toContain("speech.data");
    expect(ttsChunkSnippet).not.toContain("speech.completed");
  });
});
