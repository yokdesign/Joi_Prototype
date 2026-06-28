import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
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

function joiWavChunkFrame(index: number, bytes: Uint8Array): Uint8Array {
  const header = new TextEncoder().encode(`JOI-CHUNK ${index} ${bytes.byteLength} wav\n`);
  const out = new Uint8Array(header.byteLength + bytes.byteLength);
  out.set(header, 0);
  out.set(bytes, header.byteLength);
  return out;
}

function streamingWavFrameResponse(chunks: Uint8Array[]): Response {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      chunks.forEach((chunk, index) => controller.enqueue(joiWavChunkFrame(index, chunk)));
      controller.close();
    },
  });
  return new Response(body, {
    status: 200,
    headers: { "content-type": "application/x-joi-wav-chunks" },
  });
}

function deferred<T = void>(): { promise: Promise<T>; resolve: (value: T | PromiseLike<T>) => void } {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>((innerResolve) => { resolve = innerResolve; });
  return { promise, resolve };
}

function delayedStreamingWavFrameResponse(chunks: Uint8Array[]): { response: Response; releaseRemaining: () => void } {
  const release = deferred<void>();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      if (chunks[0]) controller.enqueue(joiWavChunkFrame(0, chunks[0]));
      await release.promise;
      for (let index = 1; index < chunks.length; index += 1) {
        controller.enqueue(joiWavChunkFrame(index, chunks[index]));
      }
      controller.close();
    },
    cancel() {
      release.resolve();
    },
  });
  return {
    response: new Response(body, {
      status: 200,
      headers: { "content-type": "application/x-joi-wav-chunks" },
    }),
    releaseRemaining: () => release.resolve(),
  };
}

async function waitForPredicate(predicate: () => boolean, timeoutMs = 150): Promise<boolean> {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (predicate()) return true;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  return predicate();
}

function streamingWavFrameResponseWithIndexes(entries: Array<{ index: number; chunk: Uint8Array }>): Response {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      entries.forEach((entry) => controller.enqueue(joiWavChunkFrame(entry.index, entry.chunk)));
      controller.close();
    },
  });
  return new Response(body, {
    status: 200,
    headers: { "content-type": "application/x-joi-wav-chunks" },
  });
}

function pcm16Wav(samples: number[]): Uint8Array {
  const dataBytes = samples.length * 2;
  const bytes = new Uint8Array(44 + dataBytes);
  const view = new DataView(bytes.buffer);
  const writeAscii = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i += 1) bytes[offset + i] = value.charCodeAt(i);
  };
  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 24000, true);
  view.setUint32(28, 24000 * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, "data");
  view.setUint32(40, dataBytes, true);
  for (let i = 0; i < samples.length; i += 1) {
    view.setInt16(44 + i * 2, samples[i], true);
  }
  return bytes;
}

function wavDataByteLength(bytes: Uint8Array): number {
  for (let offset = 12; offset + 8 <= bytes.byteLength;) {
    const id = String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);
    const size = new DataView(bytes.buffer, bytes.byteOffset + offset + 4, 4).getUint32(0, true);
    if (id === "data") return size;
    offset += 8 + size + (size % 2);
  }
  return 0;
}

function wavSamples(bytes: Uint8Array): number[] {
  for (let offset = 12; offset + 8 <= bytes.byteLength;) {
    const id = String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);
    const size = new DataView(bytes.buffer, bytes.byteOffset + offset + 4, 4).getUint32(0, true);
    const start = offset + 8;
    if (id === "data") {
      const view = new DataView(bytes.buffer, bytes.byteOffset + start, size);
      const samples: number[] = [];
      for (let i = 0; i + 1 < size; i += 2) samples.push(view.getInt16(i, true));
      return samples;
    }
    offset += 8 + size + (size % 2);
  }
  return [];
}

function countLeadingBelowThreshold(samples: number[], threshold = 180): number {
  let count = 0;
  for (const sample of samples) {
    if (Math.abs(sample) > threshold) break;
    count += 1;
  }
  return count;
}

function countTrailingBelowThreshold(samples: number[], threshold = 180): number {
  let count = 0;
  for (let i = samples.length - 1; i >= 0; i -= 1) {
    if (Math.abs(samples[i]) > threshold) break;
    count += 1;
  }
  return count;
}

describe("CosyVoiceTtsProvider", () => {
  let fetchSpy: ReturnType<typeof vi.spyOn>;
  let tmpRoot: string;
  let originalPcm16EdgeSilenceTrimGate: string | undefined;

  beforeEach(async () => {
    fetchSpy = vi.spyOn(globalThis, "fetch");
    tmpRoot = await mkdtemp(join(tmpdir(), "joi-cosyvoice-tts-"));
    originalPcm16EdgeSilenceTrimGate = process.env.JOI_COSYVOICE_PCM16_EDGE_SILENCE_TRIM_V0;
    delete process.env.JOI_COSYVOICE_PCM16_EDGE_SILENCE_TRIM_V0;
  });

  afterEach(async () => {
    fetchSpy.mockRestore();
    if (originalPcm16EdgeSilenceTrimGate === undefined) delete process.env.JOI_COSYVOICE_PCM16_EDGE_SILENCE_TRIM_V0;
    else process.env.JOI_COSYVOICE_PCM16_EDGE_SILENCE_TRIM_V0 = originalPcm16EdgeSilenceTrimGate;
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

  it("normalizes Markdown and list structure for TTS speech without changing emitted assistant text", async () => {
    const requestedTexts: string[] = [];
    fetchSpy.mockImplementation((_url, init) => {
      const body = JSON.parse(String((init as RequestInit).body));
      requestedTexts.push(body.text);
      return Promise.resolve(okWavResponse(pcm16Wav([requestedTexts.length])));
    });
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const provider = new CosyVoiceTtsProvider({ audioRootDir: tmpRoot, maxCharsPerCall: 200 });
    const assistantText = [
      "好的，我来解释一下这个语音播放流程：",
      "",
      "**主要角色：**",
      "（停顿）",
      "---",
      "此处停顿一下。",
      "",
      "1. **LLM（大语言模型）**",
      "   - 生成完整的文字回复",
      "   - 按标点或语义分段切分成小块",
      "",
      "```",
      "用户说话 → LLM 生成文字 → 分段 → TTS segment → 播放队列",
      "```",
    ].join("\n");
    const chunks: Array<{ text: string; isFinal: boolean }> = [];

    await provider.streamSpeak("s1", "t-markdown", assistantText, (text, isFinal) => {
      chunks.push({ text, isFinal });
    });

    const ttsText = requestedTexts.join("");
    expect(chunks.map((chunk) => chunk.text).join("")).toBe(assistantText);
    expect(ttsText).toContain("主要角色");
    expect(ttsText).toContain("LLM（大语言模型）");
    expect(ttsText).not.toContain("**");
    expect(ttsText).not.toContain("```");
    expect(ttsText).not.toContain("停顿");
    expect(ttsText).not.toContain("---");
    expect(ttsText).not.toContain("--");
    expect(ttsText).not.toMatch(/^\s*[-*•]/m);
    expect(ttsText).not.toMatch(/^\s*\d+[.、]/m);
    expect(ttsText).not.toContain("→");
    const diagnostics = provider.getLastSynthesisDiagnostics("s1", "t-markdown") as any;
    expect(diagnostics).toMatchObject({
      ttsSpeechNormalizationEnabled: true,
      ttsSpeechNormalizationChanged: true,
      ttsOriginalRequestTextCharLength: assistantText.length,
      ttsSpeechTextCharLength: ttsText.length,
      ttsMarkdownLikeInputDetected: true,
    });
    expect(diagnostics.ttsSpeechNormalizationRulesApplied).toEqual(expect.arrayContaining([
      "markdown_bold_marker",
      "code_fence",
      "list_marker",
      "symbol_arrow",
      "stage_direction_parenthetical",
      "stage_direction_phrase",
      "markdown_horizontal_rule",
    ]));
    expect(diagnostics.ttsSpeechTextPreview).not.toMatch(/\*\*|```|→|^\s*[-*•]|^\s*\d+[.、]/m);
    expect(JSON.stringify(diagnostics)).not.toMatch(/pcm16Base64|audioBase64|rawAudio|audioBlob|api[_-]?key|prompt/i);
    logSpy.mockRestore();
  });

  it("leaves plain TTS speech text mostly unchanged", async () => {
    fetchSpy.mockResolvedValue(okWavResponse());
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const provider = new CosyVoiceTtsProvider({ audioRootDir: tmpRoot });
    const plain = "好的，我在这里。你可以慢慢说。";

    await provider.streamSpeak("s1", "t-plain", plain, () => {});

    const body = JSON.parse(fetchSpy.mock.calls[0][1]?.body as string);
    expect(body.text).toBe(plain);
    const diagnostics = provider.getLastSynthesisDiagnostics("s1", "t-plain") as any;
    expect(diagnostics).toMatchObject({
      ttsSpeechNormalizationEnabled: true,
      ttsSpeechNormalizationChanged: false,
      ttsOriginalRequestTextCharLength: plain.length,
      ttsSpeechTextCharLength: plain.length,
      ttsMarkdownLikeInputDetected: false,
    });
    logSpy.mockRestore();
  });

  it("chunks long text above the single-call max and writes one merged wav artifact", async () => {
    const requestedTexts: string[] = [];
    fetchSpy.mockImplementation((_url, init) => {
      const body = JSON.parse(String((init as RequestInit).body));
      requestedTexts.push(body.text);
      return Promise.resolve(okWavResponse(pcm16Wav([requestedTexts.length, requestedTexts.length + 10])));
    });
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const observations: MainVoiceAudioArtifactObservation[] = [];
    const provider = new CosyVoiceTtsProvider({
      audioRootDir: tmpRoot,
      maxCharsPerCall: 18,
      artifactLifecycleObserver: (observation) => observations.push(observation),
    });
    const text = "第一段很温柔。第二段继续说明，中间停顿一下。第三段收尾。";

    await provider.streamSpeak("s1", "t-long", text, () => {});

    expect(fetchSpy.mock.calls.length).toBeGreaterThan(1);
    expect(requestedTexts.every((chunk) => chunk.length <= 18)).toBe(true);
    expect(requestedTexts.join("")).toBe(text);
    const written = await readFile(join(tmpRoot, "s1", "t-long.wav"));
    expect(wavDataByteLength(new Uint8Array(written))).toBe(requestedTexts.length * 4);
    expect(observations).toHaveLength(1);
    expect(observations[0]).toMatchObject({
      state: "completed",
      artifact_url: "/audio/tts-audio/s1/t-long.wav",
      text_length: text.length,
      total_audio_chunks: 1,
    });
    expect(observations[0].byte_length).toBe(written.byteLength);
    const diagnostics = (observations[0] as any).tts_diagnostics;
    expect(diagnostics).toMatchObject({
      ttsProvider: "cosyvoice3-opc-a2-v1",
      ttsFormat: "audio/wav",
      ttsInputCharLength: text.length,
      ttsChunkCount: requestedTexts.length,
      ttsChunkCharLengths: requestedTexts.map((chunk) => chunk.length),
      ttsChunkingStrategy: "punctuation_aware",
      ttsLongestChunkCharLength: Math.max(...requestedTexts.map((chunk) => chunk.length)),
      ttsSlowestChunkIndex: expect.any(Number),
      ttsSlowestChunkDurationMs: expect.any(Number),
      ttsFirstAudioAvailableDuringSynthesis: false,
      dominantTtsLatencyBucket: expect.any(String),
    });
    expect(diagnostics.ttsChunkingStartedAt).toEqual(expect.any(Number));
    expect(diagnostics.ttsChunkingCompletedAt).toEqual(expect.any(Number));
    expect(diagnostics.ttsFirstChunkStartedAt).toEqual(expect.any(Number));
    expect(diagnostics.ttsFirstChunkCompletedAt).toEqual(expect.any(Number));
    expect(diagnostics.ttsRequestToFirstChunkStartMs).toBeGreaterThanOrEqual(0);
    expect(diagnostics.ttsRequestToFirstChunkCompleteMs).toBeGreaterThanOrEqual(0);
    expect(diagnostics.ttsFirstChunkDurationMs).toBeGreaterThanOrEqual(0);
    expect(diagnostics.ttsMergeDurationMs).toBeGreaterThanOrEqual(0);
    expect(diagnostics.ttsArtifactWriteDurationMs).toBeGreaterThanOrEqual(0);
    expect(diagnostics.ttsRequestToArtifactReadyMs).toBeGreaterThanOrEqual(0);
    expect(diagnostics.ttsFirstChunkCompleteToArtifactReadyMs).toBeGreaterThanOrEqual(0);
    expect(JSON.stringify(diagnostics)).not.toMatch(/pcm16Base64|audioBase64|rawAudio|audioBlob|artifact_path|prompt|api[_-]?key/i);
    logSpy.mockRestore();
  });

  it("uses conservative default chunk sizes for long Chinese replies", async () => {
    const requestedTexts: string[] = [];
    fetchSpy.mockImplementation((_url, init) => {
      const body = JSON.parse(String((init as RequestInit).body));
      requestedTexts.push(body.text);
      return Promise.resolve(okWavResponse(pcm16Wav([requestedTexts.length])));
    });
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const provider = new CosyVoiceTtsProvider({ audioRootDir: tmpRoot });
    const text = "这是一段用于长回复合成验证的中文内容，需要保持完整并且不能因为单段太长而超时。".repeat(10);

    await provider.streamSpeak("s1", "t-default-long", text, () => {});

    expect(fetchSpy.mock.calls.length).toBeGreaterThanOrEqual(4);
    expect(requestedTexts.every((chunk) => chunk.length <= 80)).toBe(true);
    expect(requestedTexts.join("")).toBe(text);
    const written = await readFile(join(tmpRoot, "s1", "t-default-long.wav"));
    expect(wavDataByteLength(new Uint8Array(written))).toBe(requestedTexts.length * 2);
    logSpy.mockRestore();
  });

  it("keeps segment artifacts disabled by default and enables playable segment artifacts behind the vertical-slice flag", async () => {
    const requestedTexts: string[] = [];
    fetchSpy.mockImplementation((_url, init) => {
      const body = JSON.parse(String((init as RequestInit).body));
      requestedTexts.push(body.text);
      return Promise.resolve(okWavResponse(pcm16Wav([requestedTexts.length, requestedTexts.length + 20])));
    });
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const text = "第一段先出声。第二段继续说明。第三段收尾。";

    const defaultProvider = new CosyVoiceTtsProvider({
      audioRootDir: tmpRoot,
      maxCharsPerCall: 8,
    });
    await defaultProvider.streamSpeak("s1", "t-default", text, () => {});
    await expect(readFile(join(tmpRoot, "s1", "t-default-seg-000.wav"))).rejects.toThrow();

    requestedTexts.length = 0;
    const chunks: Array<{ text: string; isFinal: boolean; at: number }> = [];
    const streamingProvider = new CosyVoiceTtsProvider({
      audioRootDir: tmpRoot,
      maxCharsPerCall: 8,
      streamingVerticalSliceEnabled: true,
    });

    await streamingProvider.streamSpeak("s1", "t-stream", text, (chunk, isFinal, at) => {
      chunks.push({ text: chunk, isFinal, at });
    });

    expect(requestedTexts.length).toBeGreaterThan(1);
    expect(chunks.map((chunk) => chunk.text).join("")).toBe(text);
    expect(chunks[chunks.length - 1]).toMatchObject({ isFinal: true });
    const segment0 = await readFile(join(tmpRoot, "s1", "t-stream-seg-000.wav"));
    const segment1 = await readFile(join(tmpRoot, "s1", "t-stream-seg-001.wav"));
    const finalWav = await readFile(join(tmpRoot, "s1", "t-stream.wav"));
    expect(segment0.byteLength).toBeGreaterThan(0);
    expect(segment1.byteLength).toBeGreaterThan(0);
    expect(finalWav.byteLength).toBeGreaterThan(segment0.byteLength);
    const diagnostics = streamingProvider.getLastSynthesisDiagnostics("s1", "t-stream") as any;
    expect(diagnostics).toMatchObject({
      streamingVoiceEnabled: true,
      segmentArtifactCount: requestedTexts.length,
      ttsFirstAudioAvailableDuringSynthesis: true,
      finalMergedArtifactStatus: "ready",
    });
    expect(diagnostics.segmentArtifacts[0]).toMatchObject({
      chunkIndex: 0,
      audioUri: "/audio/tts-audio/s1/t-stream-seg-000.wav",
      audioFormat: "audio/wav",
    });
    expect(JSON.stringify(diagnostics)).not.toMatch(/pcm16Base64|audioBase64|rawAudio|audioBlob|api[_-]?key|prompt/i);
    logSpy.mockRestore();
  });

  it("does not overwrite a completed final artifact on duplicate same-turn synthesis", async () => {
    const requestedTexts: string[] = [];
    fetchSpy.mockImplementation((_url, init) => {
      const body = JSON.parse(String((init as RequestInit).body));
      requestedTexts.push(body.text);
      return Promise.resolve(okWavResponse(pcm16Wav([requestedTexts.length, requestedTexts.length + 100])));
    });
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const provider = new CosyVoiceTtsProvider({
      audioRootDir: tmpRoot,
      maxCharsPerCall: 8,
      streamingVerticalSliceEnabled: true,
    });

    await provider.streamSpeak("s1", "t-duplicate", "第一段先出声。第二段继续。", () => {});
    const firstFinal = await readFile(join(tmpRoot, "s1", "t-duplicate.wav"));
    const firstSegment = await readFile(join(tmpRoot, "s1", "t-duplicate-seg-000.wav"));

    await provider.streamSpeak("s1", "t-duplicate", "后来的短回复。", () => {});
    const finalAfterDuplicate = await readFile(join(tmpRoot, "s1", "t-duplicate.wav"));
    const segmentAfterDuplicate = await readFile(join(tmpRoot, "s1", "t-duplicate-seg-000.wav"));

    expect(fetchSpy.mock.calls.length).toBeGreaterThan(1);
    expect(Array.from(finalAfterDuplicate)).toEqual(Array.from(firstFinal));
    expect(Array.from(segmentAfterDuplicate)).toEqual(Array.from(firstSegment));
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("duplicate synthesis ignored"));
    logSpy.mockRestore();
    warnSpy.mockRestore();
  });

  it("records a failure observation when OPC synthesis falls back to text chunks", async () => {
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
    expect(observations).toHaveLength(1);
    expect(observations[0]).toMatchObject({
      state: "failed",
      error_code: "provider_unreachable",
      text_length: "fallback text".length,
    });
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("audio artifact unavailable"));
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("chunk=1/1"));
    warnSpy.mockRestore();
  });

  it("keeps the CosyVoice3 HTTP streaming adapter default-off even when a streaming URL is configured", async () => {
    fetchSpy.mockResolvedValue(okWavResponse());
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const provider = new CosyVoiceTtsProvider({
      audioRootDir: tmpRoot,
      baseUrl: "http://127.0.0.1:18897",
      cosyVoice3StreamingUrl: "http://127.0.0.1:18898/stream_synthesize",
    });

    await provider.streamSpeak("s-default-off", "t1", "Joi 在这里。", () => {});

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0][0]).toBe("http://127.0.0.1:18897/synthesize");
    const diagnostics = provider.getLastSynthesisDiagnostics("s-default-off", "t1") as any;
    expect(diagnostics).toMatchObject({
      providerMode: "cosyvoice3_artifact_wav",
      ttsProviderMode: "cosyvoice3_artifact_wav",
      cosyVoice3StreamingVerticalSliceEnabled: false,
      cosyVoice3StreamingUrlConfigured: true,
      artifactRouteUsed: true,
      cosyVoice3StreamingFallbackUsed: false,
    });
    logSpy.mockRestore();
  });

  it("leaves CosyVoice3 streaming chunk edge silence unchanged by default", async () => {
    const leadingSilence = Array(24_000).fill(0);
    const speech = Array.from({ length: 2_400 }, (_value, index) => (index % 2 === 0 ? 1200 : -1200));
    const trailingSilence = Array(14_400).fill(0);
    const noisyChunk = pcm16Wav([...leadingSilence, ...speech, ...trailingSilence]);
    fetchSpy.mockResolvedValue(streamingWavFrameResponse([noisyChunk]));
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const provider = new CosyVoiceTtsProvider({
      audioRootDir: tmpRoot,
      baseUrl: "http://127.0.0.1:18897",
      cosyVoice3StreamingVerticalSliceEnabled: true,
      cosyVoice3StreamingUrl: "http://127.0.0.1:18898/stream_synthesize",
    });

    await provider.streamSpeak("s-streaming-trim-default", "t1", "Joi 在这里。", () => {});

    const segment = await readFile(join(tmpRoot, "s-streaming-trim-default", "t1-seg-000.wav"));
    expect(wavDataByteLength(new Uint8Array(segment))).toBe(wavDataByteLength(noisyChunk));
    logSpy.mockRestore();
  });

  it("trims excessive leading and trailing low-energy silence from CosyVoice3 streaming chunks only when gated", async () => {
    process.env.JOI_COSYVOICE_PCM16_EDGE_SILENCE_TRIM_V0 = "true";
    const leadingSilence = Array(24_000).fill(0);
    const speech = Array.from({ length: 2_400 }, (_value, index) => (index % 2 === 0 ? 1200 : -1200));
    const trailingSilence = Array(14_400).fill(0);
    const noisyChunk = pcm16Wav([...leadingSilence, ...speech, ...trailingSilence]);
    fetchSpy.mockResolvedValue(streamingWavFrameResponse([noisyChunk]));
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const provider = new CosyVoiceTtsProvider({
      audioRootDir: tmpRoot,
      baseUrl: "http://127.0.0.1:18897",
      cosyVoice3StreamingVerticalSliceEnabled: true,
      cosyVoice3StreamingUrl: "http://127.0.0.1:18898/stream_synthesize",
    });

    await provider.streamSpeak("s-streaming-trim", "t1", "Joi 在这里。", () => {});

    const segment = await readFile(join(tmpRoot, "s-streaming-trim", "t1-seg-000.wav"));
    const finalWav = await readFile(join(tmpRoot, "s-streaming-trim", "t1.wav"));
    const originalDataBytes = wavDataByteLength(noisyChunk);
    const segmentDataBytes = wavDataByteLength(new Uint8Array(segment));

    expect(segmentDataBytes).toBeLessThan(originalDataBytes);
    expect(segmentDataBytes).toBeGreaterThanOrEqual(speech.length * 2);
    expect(segmentDataBytes).toBeLessThanOrEqual((speech.length + 6_000) * 2);
    expect(wavDataByteLength(new Uint8Array(finalWav))).toBe(segmentDataBytes);
    const diagnostics = provider.getLastSynthesisDiagnostics("s-streaming-trim", "t1") as any;
    expect(diagnostics.segmentArtifacts[0].byteLength).toBe(segment.byteLength);
    logSpy.mockRestore();
  });

  it("preserves short natural leading silence even when PCM16 edge trim is gated", async () => {
    process.env.JOI_COSYVOICE_PCM16_EDGE_SILENCE_TRIM_V0 = "true";
    const shortLeadingSilence = Array(4_800).fill(0);
    const speech = Array.from({ length: 2_400 }, (_value, index) => (index % 2 === 0 ? 1200 : -1200));
    const chunk = pcm16Wav([...shortLeadingSilence, ...speech]);
    fetchSpy.mockResolvedValue(streamingWavFrameResponse([chunk]));
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const provider = new CosyVoiceTtsProvider({
      audioRootDir: tmpRoot,
      cosyVoice3StreamingVerticalSliceEnabled: true,
      cosyVoice3StreamingUrl: "http://127.0.0.1:18898/stream_synthesize",
    });

    await provider.streamSpeak("s-streaming-short-leading", "t1", "Joi 在这里。", () => {});

    const segment = await readFile(join(tmpRoot, "s-streaming-short-leading", "t1-seg-000.wav"));
    expect(wavDataByteLength(new Uint8Array(segment))).toBe(wavDataByteLength(chunk));
    logSpy.mockRestore();
  });

  it("does not aggressively remove low-energy voiced PCM16 audio", async () => {
    process.env.JOI_COSYVOICE_PCM16_EDGE_SILENCE_TRIM_V0 = "true";
    const lowEnergyVoice = Array.from({ length: 12_000 }, (_value, index) => (index % 2 === 0 ? 120 : -120));
    const chunk = pcm16Wav(lowEnergyVoice);
    fetchSpy.mockResolvedValue(streamingWavFrameResponse([chunk]));
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const provider = new CosyVoiceTtsProvider({
      audioRootDir: tmpRoot,
      cosyVoice3StreamingVerticalSliceEnabled: true,
      cosyVoice3StreamingUrl: "http://127.0.0.1:18898/stream_synthesize",
    });

    await provider.streamSpeak("s-streaming-low-energy", "t1", "Joi 在这里。", () => {});

    const segment = await readFile(join(tmpRoot, "s-streaming-low-energy", "t1-seg-000.wav"));
    expect(wavDataByteLength(new Uint8Array(segment))).toBe(wavDataByteLength(chunk));
    logSpy.mockRestore();
  });

  it("preserves a trailing safety margin when gated PCM16 edge trim removes long trailing silence", async () => {
    process.env.JOI_COSYVOICE_PCM16_EDGE_SILENCE_TRIM_V0 = "true";
    const speech = Array.from({ length: 4_800 }, (_value, index) => (index % 2 === 0 ? 1200 : -1200));
    const trailingSilence = Array(24_000).fill(0);
    const chunk = pcm16Wav([...speech, ...trailingSilence]);
    fetchSpy.mockResolvedValue(streamingWavFrameResponse([chunk]));
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const provider = new CosyVoiceTtsProvider({
      audioRootDir: tmpRoot,
      cosyVoice3StreamingVerticalSliceEnabled: true,
      cosyVoice3StreamingUrl: "http://127.0.0.1:18898/stream_synthesize",
    });

    await provider.streamSpeak("s-streaming-trailing-margin", "t1", "Joi 在这里。", () => {});

    const segment = await readFile(join(tmpRoot, "s-streaming-trailing-margin", "t1-seg-000.wav"));
    const samples = wavSamples(new Uint8Array(segment));
    expect(wavDataByteLength(new Uint8Array(segment))).toBeLessThan(wavDataByteLength(chunk));
    expect(countTrailingBelowThreshold(samples)).toBeGreaterThanOrEqual(2_000);
    expect(countTrailingBelowThreshold(samples)).toBeLessThanOrEqual(3_600);
    logSpy.mockRestore();
  });

  it("leaves non-streaming artifact fallback WAV bytes unchanged by default", async () => {
    const leadingSilence = Array(24_000).fill(0);
    const speech = Array.from({ length: 2_400 }, (_value, index) => (index % 2 === 0 ? 1200 : -1200));
    const chunk = pcm16Wav([...leadingSilence, ...speech]);
    fetchSpy.mockResolvedValue(okWavResponse(chunk));
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const provider = new CosyVoiceTtsProvider({ audioRootDir: tmpRoot });

    await provider.streamSpeak("s-artifact-default", "t1", "Joi 在这里。", () => {});

    const finalWav = await readFile(join(tmpRoot, "s-artifact-default", "t1.wav"));
    expect(wavDataByteLength(new Uint8Array(finalWav))).toBe(wavDataByteLength(chunk));
    logSpy.mockRestore();
  });

  it("consumes complete WAV-per-chunk frames from the explicit CosyVoice3 streaming URL", async () => {
    const first = pcm16Wav([1, 2, 3]);
    const second = pcm16Wav([4, 5, 6]);
    fetchSpy.mockResolvedValue(streamingWavFrameResponse([first, second]));
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const provider = new CosyVoiceTtsProvider({
      audioRootDir: tmpRoot,
      baseUrl: "http://127.0.0.1:18897",
      cosyVoice3StreamingVerticalSliceEnabled: true,
      cosyVoice3StreamingUrl: "http://127.0.0.1:18898/stream_synthesize",
    });
    const chunks: Array<{ text: string; isFinal: boolean }> = [];

    await provider.streamSpeak("s-streaming", "t1", "Joi 在这里。", (text, isFinal) => {
      chunks.push({ text, isFinal });
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0][0]).toBe("http://127.0.0.1:18898/stream_synthesize");
    expect(chunks.map((chunk) => chunk.text).join("")).toBe("Joi 在这里。");
    expect(chunks[chunks.length - 1]).toMatchObject({ isFinal: true });
    const written = await readdir(join(tmpRoot, "s-streaming"));
    expect(written.sort()).toEqual(["t1-seg-000.wav", "t1-seg-001.wav", "t1.wav"]);
    const finalWav = await readFile(join(tmpRoot, "s-streaming", "t1.wav"));
    expect(wavDataByteLength(new Uint8Array(finalWav))).toBe(12);
    const diagnostics = provider.getLastSynthesisDiagnostics("s-streaming", "t1") as any;
    expect(diagnostics).toMatchObject({
      providerMode: "cosyvoice3_http_chunked_wav",
      ttsProviderMode: "cosyvoice3_http_chunked_wav",
      cosyVoice3StreamingVerticalSliceEnabled: true,
      cosyVoice3StreamingUrlConfigured: true,
      artifactRouteUsed: false,
      cosyVoice3StreamingFallbackUsed: false,
      chunkFormatClass: "wav_complete_per_chunk",
      ttsChunkCount: 2,
      segmentArtifactCount: 2,
      ttsFirstAudioAvailableDuringSynthesis: true,
      firstPlayableBeforeFullResponse: true,
      playbackUnderrunCount: 0,
    });
    expect(diagnostics.ttsFirstByteAt).toEqual(expect.any(Number));
    expect(diagnostics.ttsFirstChunkAt).toEqual(expect.any(Number));
    expect(diagnostics.ttsFirstPlayableAt).toEqual(expect.any(Number));
    expect(diagnostics.streamResponseCompletedAt).toEqual(expect.any(Number));
    expect(diagnostics.ttsRequestToFirstByteMs).toBeGreaterThanOrEqual(0);
    expect(diagnostics.ttsRequestToFirstPlayableMs).toBeGreaterThanOrEqual(0);
    expect(diagnostics.chunkSizeClasses).toEqual(["tiny", "tiny"]);
    expect(JSON.stringify(diagnostics)).not.toMatch(/pcm16Base64|audioBase64|rawAudio|audioBlob|api[_-]?key|provider request|provider body|raw prompt/i);
    expect((provider as any).getStreamingSegmentArtifact("s-streaming", "t1", 0)).toMatchObject({
      chunkIndex: 0,
      audioUri: "/audio/tts-audio/s-streaming/t1-seg-000.wav",
      providerMode: "cosyvoice3_http_chunked_wav",
      chunkFormatClass: "wav_complete_per_chunk",
      audioFormat: "audio/wav",
    });
    logSpy.mockRestore();
  });

  it("emits the first CosyVoice3 streaming callback as soon as the first segment is playable", async () => {
    const first = pcm16Wav([1, 2, 3]);
    const second = pcm16Wav([4, 5, 6]);
    const delayed = delayedStreamingWavFrameResponse([first, second]);
    fetchSpy.mockResolvedValue(delayed.response);
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const provider = new CosyVoiceTtsProvider({
      audioRootDir: tmpRoot,
      baseUrl: "http://127.0.0.1:18897",
      cosyVoice3StreamingVerticalSliceEnabled: true,
      cosyVoice3StreamingUrl: "http://127.0.0.1:18898/stream_synthesize",
    });
    const chunks: Array<{ text: string; isFinal: boolean; at: number }> = [];

    const speakPromise = provider.streamSpeak("s-streaming-relay", "t1", "Joi 在这里。", (text, isFinal, at) => {
      chunks.push({ text, isFinal, at });
    });
    const observedBeforeStreamCompletion = await waitForPredicate(() => chunks.length > 0);
    const writtenBeforeCompletion = await readdir(join(tmpRoot, "s-streaming-relay"));
    delayed.releaseRemaining();
    await speakPromise;

    expect(observedBeforeStreamCompletion).toBe(true);
    expect(chunks[0]).toMatchObject({ isFinal: false });
    expect(writtenBeforeCompletion).toContain("t1-seg-000.wav");
    expect(writtenBeforeCompletion).not.toContain("t1-seg-001.wav");
    expect(chunks.map((chunk) => chunk.text).join("")).toBe("Joi 在这里。");
    expect(chunks[chunks.length - 1]).toMatchObject({ isFinal: true });
    logSpy.mockRestore();
  });

  it("maps streaming segment lookups by callback order when CosyVoice3 chunk indexes are one-based", async () => {
    const first = pcm16Wav([1, 2, 3]);
    const second = pcm16Wav([4, 5, 6]);
    fetchSpy.mockResolvedValue(streamingWavFrameResponseWithIndexes([
      { index: 1, chunk: first },
      { index: 2, chunk: second },
    ]));
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const provider = new CosyVoiceTtsProvider({
      audioRootDir: tmpRoot,
      baseUrl: "http://127.0.0.1:18897",
      cosyVoice3StreamingVerticalSliceEnabled: true,
      cosyVoice3StreamingUrl: "http://127.0.0.1:18898/stream_synthesize",
    });

    await provider.streamSpeak("s-streaming-one-based", "t1", "Joi 在这里。", () => {});

    const firstArtifact = (provider as any).getStreamingSegmentArtifact("s-streaming-one-based", "t1", 0);
    const secondArtifact = (provider as any).getStreamingSegmentArtifact("s-streaming-one-based", "t1", 1);
    expect(firstArtifact).toMatchObject({
      chunkIndex: 1,
      audioUri: "/audio/tts-audio/s-streaming-one-based/t1-seg-001.wav",
    });
    expect(secondArtifact).toMatchObject({
      chunkIndex: 2,
      audioUri: "/audio/tts-audio/s-streaming-one-based/t1-seg-002.wav",
    });
    expect(secondArtifact.audioUri).not.toBe(firstArtifact.audioUri);
    logSpy.mockRestore();
  });

  it("falls back to the artifact route when the streaming adapter receives an unknown chunk format", async () => {
    fetchSpy
      .mockResolvedValueOnce(streamingWavFrameResponse([new Uint8Array([1, 2, 3, 4])]))
      .mockResolvedValueOnce(okWavResponse());
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const provider = new CosyVoiceTtsProvider({
      audioRootDir: tmpRoot,
      baseUrl: "http://127.0.0.1:18897",
      cosyVoice3StreamingVerticalSliceEnabled: true,
      cosyVoice3StreamingUrl: "http://127.0.0.1:18898/stream_synthesize",
    });

    await provider.streamSpeak("s-fallback", "t1", "Joi 在这里。", () => {});

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(fetchSpy.mock.calls[0][0]).toBe("http://127.0.0.1:18898/stream_synthesize");
    expect(fetchSpy.mock.calls[1][0]).toBe("http://127.0.0.1:18897/synthesize");
    const diagnostics = provider.getLastSynthesisDiagnostics("s-fallback", "t1") as any;
    expect(diagnostics).toMatchObject({
      providerMode: "cosyvoice3_artifact_wav",
      artifactRouteUsed: true,
      cosyVoice3StreamingFallbackUsed: true,
      cosyVoice3StreamingFallbackReason: "streaming_chunk_format_unknown",
      cosyVoice3StreamingErrorClass: "invalid_audio",
      streamingFallbackUsed: true,
      streamingFallbackReason: "streaming_chunk_format_unknown",
    });
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("CosyVoice3 streaming unavailable"));
    warnSpy.mockRestore();
    logSpy.mockRestore();
  });

});
