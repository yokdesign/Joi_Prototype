import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CosyVoiceTtsProvider } from "../../src/providers/cosyVoiceTtsProvider.js";
import type { MainVoiceAudioArtifactObservation } from "../../src/voice/mainVoiceAudioArtifactWrapper.js";

const WAV_BYTES = new Uint8Array([82, 73, 70, 70, 4, 0, 0, 0, 87, 65, 86, 69]);

function okWavResponse(bytes: Uint8Array = WAV_BYTES): Response {
  return new Response(bytes, {
    status: 200,
    headers: { "content-type": "audio/wav" },
  });
}

describe("CosyVoiceTtsProvider", () => {
  let fetchSpy: ReturnType<typeof vi.spyOn>;
  let tmpRoot: string;

  beforeEach(async () => {
    fetchSpy = vi.spyOn(globalThis, "fetch");
    tmpRoot = await mkdtemp(join(tmpdir(), "joi-cosyvoice-tts-"));
  });

  afterEach(async () => {
    fetchSpy.mockRestore();
    await rm(tmpRoot, { recursive: true, force: true });
  });

  it("emits a final empty chunk for empty text without calling OPC", async () => {
    const provider = new CosyVoiceTtsProvider({ audioRootDir: tmpRoot });
    const chunks: Array<{ text: string; isFinal: boolean }> = [];

    await provider.streamSpeak("s1", "t1", "   ", (text, isFinal) => {
      chunks.push({ text, isFinal });
    });

    expect(chunks).toEqual([{ text: "", isFinal: true }]);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("posts to the local CosyVoice service, writes wav artifact, and preserves text chunks", async () => {
    fetchSpy.mockResolvedValue(okWavResponse());
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const observations: MainVoiceAudioArtifactObservation[] = [];
    const provider = new CosyVoiceTtsProvider({
      baseUrl: "http://127.0.0.1:18897/",
      endpointPath: "synthesize",
      audioRootDir: tmpRoot,
      speed: 0.9,
      timeoutMs: 5000,
      artifactLifecycleObserver: (observation) => observations.push(observation),
    });
    const chunks: Array<{ text: string; isFinal: boolean }> = [];

    await provider.streamSpeak("session-1", "turn-1", "hello world", (text, isFinal) => {
      chunks.push({ text, isFinal });
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, opts] = fetchSpy.mock.calls[0];
    expect(url).toBe("http://127.0.0.1:18897/synthesize");
    expect((opts as RequestInit).method).toBe("POST");
    const body = JSON.parse((opts as RequestInit).body as string);
    expect(body).toEqual({ text: "hello world", request_id: "session-1-turn-1", speed: 0.9 });

    const written = await readFile(join(tmpRoot, "session-1", "turn-1.wav"));
    expect(Array.from(written)).toEqual(Array.from(WAV_BYTES));
    expect(observations).toHaveLength(1);
    expect(observations[0]).toMatchObject({
      state: "completed",
      fallback_reason: "artifact_route_offline_transport",
      stop_reason: "artifact_only_completed",
      provider: "cosyvoice3-opc-a2-v1",
      artifact_path: join(tmpRoot, "session-1", "turn-1.wav"),
      artifact_url: "/audio/tts-audio/session-1/turn-1.wav",
      audio_format: "audio/wav",
      sample_rate: 24000,
      channels: 1,
      byte_length: WAV_BYTES.byteLength,
      total_audio_chunks: 1,
      text_length: "hello world".length,
    });
    expect(observations[0].metrics.synthesis_time_ms).toBeGreaterThanOrEqual(0);
    expect(observations[0].metrics.first_playable_at_ms).toBeGreaterThanOrEqual(0);
    expect(observations[0].lifecycle.artifact_fallback?.stop_reason).toBe("artifact_only_completed");
    expect(JSON.stringify(observations[0])).not.toContain("hello world");
    expect(chunks.map((chunk) => chunk.text).join("")).toBe("hello world");
    expect(chunks[chunks.length - 1].isFinal).toBe(true);
    expect(logSpy.mock.calls.join("\n")).not.toContain("hello world");
    logSpy.mockRestore();
  });

  it("defaults to the canonical OPC service port 8897 (Doc 141 port reconciliation)", async () => {
    fetchSpy.mockResolvedValue(okWavResponse());
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const provider = new CosyVoiceTtsProvider({ audioRootDir: tmpRoot });

    await provider.streamSpeak("s1", "t1", "hi", () => {});

    expect(fetchSpy.mock.calls[0][0]).toBe("http://127.0.0.1:8897/synthesize");
    logSpy.mockRestore();
  });

  it("strips stage directions before sending text to OPC", async () => {
    fetchSpy.mockResolvedValue(okWavResponse());
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const provider = new CosyVoiceTtsProvider({ audioRootDir: tmpRoot });

    await provider.streamSpeak("s1", "t1", "*softly* hello", () => {});

    const body = JSON.parse(fetchSpy.mock.calls[0][1]?.body as string);
    expect(body.text).toBe("hello");
    logSpy.mockRestore();
  });

  it("truncates long text before sending to OPC", async () => {
    fetchSpy.mockResolvedValue(okWavResponse());
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const provider = new CosyVoiceTtsProvider({ audioRootDir: tmpRoot, maxCharsPerCall: 5 });

    await provider.streamSpeak("s1", "t1", "abcdefgh", () => {});

    const body = JSON.parse(fetchSpy.mock.calls[0][1]?.body as string);
    expect(body.text).toBe("abcde");
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("text truncated"));
    warnSpy.mockRestore();
    logSpy.mockRestore();
  });

  it("falls back to mock-like text chunks when OPC is unreachable", async () => {
    fetchSpy.mockRejectedValue(new Error("connection refused"));
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const observations: MainVoiceAudioArtifactObservation[] = [];
    const provider = new CosyVoiceTtsProvider({
      audioRootDir: tmpRoot,
      timeoutMs: 50,
      artifactLifecycleObserver: (observation) => observations.push(observation),
    });
    const chunks: Array<{ text: string; isFinal: boolean }> = [];

    await provider.streamSpeak("s1", "t1", "fallback text", (text, isFinal) => {
      chunks.push({ text, isFinal });
    });

    expect(chunks.map((chunk) => chunk.text).join("")).toBe("fallback text");
    expect(chunks[chunks.length - 1].isFinal).toBe(true);
    expect(observations).toEqual([]);
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("falling back to text chunks"));
    warnSpy.mockRestore();
  });
});
