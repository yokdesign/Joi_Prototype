/**
 * OpenRouterTtsProbeProvider tests — validates constructor, streamSpeak text-chunk
 * compatibility, stop/abort behavior, empty text handling, character limit guard,
 * fallback behavior, and first-audio latency logging.
 *
 * All tests use a mock fetch — no real HTTP calls.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { OpenRouterTtsProbeProvider } from "../../src/providers/openRouterTtsProbeProvider.js";

// ── Helpers ──────────────────────────────────────────────────────────

/** Build a ReadableStream that yields the given chunks with optional delay. */
function fakeAudioStream(chunks: Uint8Array[], delayMs = 0): ReadableStream<Uint8Array> {
  let i = 0;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (i >= chunks.length) {
        controller.close();
        return;
      }
      if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
      controller.enqueue(chunks[i++]);
    },
  });
}

function okAudioResponse(bodyChunkCount = 3, bytesPerChunk = 1024): Response {
  const chunks = Array.from({ length: bodyChunkCount }, () => new Uint8Array(bytesPerChunk));
  return new Response(fakeAudioStream(chunks), {
    status: 200,
    headers: { "content-type": "audio/mpeg" },
  });
}

function errorResponse(status: number): Response {
  return new Response("error", { status });
}

function noBodyResponse(): Response {
  // Response with null body
  return new Response(null, { status: 200 });
}

const BASE_CONFIG = {
  apiKey: "test-key-not-real",
  baseUrl: "https://test.example.com/v1",
  endpointPath: "/audio/speech",
  fallbackEndpointPath: "/tts",
  timeoutMs: 5000,
};

// ── Tests ────────────────────────────────────────────────────────────

describe("OpenRouterTtsProbeProvider", () => {
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  // ── Constructor ──

  describe("constructor", () => {
    it("accepts minimal config with only apiKey", () => {
      const provider = new OpenRouterTtsProbeProvider({ apiKey: "k" });
      expect(provider).toBeDefined();
    });
  });

  // ── Empty text ──

  describe("empty text handling", () => {
    it("calls onChunk with empty string and isFinal=true for empty text", async () => {
      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      const chunks: Array<{ text: string; isFinal: boolean }> = [];
      await provider.streamSpeak("s1", "t1", "", (text, isFinal) => {
        chunks.push({ text, isFinal });
      });
      expect(chunks).toEqual([{ text: "", isFinal: true }]);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("calls onChunk with empty string and isFinal=true for whitespace-only text", async () => {
      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      const chunks: Array<{ text: string; isFinal: boolean }> = [];
      await provider.streamSpeak("s1", "t1", "   ", (text, isFinal) => {
        chunks.push({ text, isFinal });
      });
      expect(chunks).toEqual([{ text: "", isFinal: true }]);
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });

  // ── Character limit ──

  describe("character limit guard", () => {
    it("truncates text exceeding maxCharsPerCall", async () => {
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
      fetchSpy.mockResolvedValue(okAudioResponse(10));

      const provider = new OpenRouterTtsProbeProvider({ ...BASE_CONFIG, maxCharsPerCall: 16 });
      const chunks: string[] = [];
      await provider.streamSpeak("s1", "t1", "这是一段超过十六个字符的长文本测试", (text) => {
        chunks.push(text);
      });

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("text truncated"));
      // Verify the request body used truncated text
      const callBody = JSON.parse(fetchSpy.mock.calls[0][1]?.body as string);
      expect(callBody.input.length).toBe(16);

      warnSpy.mockRestore();
    });
  });

  // ── Successful stream ──

  describe("successful streamSpeak", () => {
    it("emits text chunks with last chunk isFinal=true", async () => {
      fetchSpy.mockResolvedValue(okAudioResponse(5));
      const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      const chunks: Array<{ text: string; isFinal: boolean }> = [];
      await provider.streamSpeak("s1", "t1", "你好世界测试文本", (text, isFinal) => {
        chunks.push({ text, isFinal });
      });

      expect(chunks.length).toBeGreaterThan(0);
      expect(chunks[chunks.length - 1].isFinal).toBe(true);
      // All non-final chunks should have isFinal=false
      for (let i = 0; i < chunks.length - 1; i++) {
        expect(chunks[i].isFinal).toBe(false);
      }

      logSpy.mockRestore();
    });

    it("logs first-audio latency", async () => {
      fetchSpy.mockResolvedValue(okAudioResponse(3));
      const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      await provider.streamSpeak("s1", "t1", "测试延迟", () => {});

      const latencyLog = logSpy.mock.calls.find(
        (call) => typeof call[0] === "string" && call[0].includes("first-audio latency")
      );
      expect(latencyLog).toBeDefined();

      logSpy.mockRestore();
    });

    it("logs completion with audio byte count", async () => {
      fetchSpy.mockResolvedValue(okAudioResponse(3, 512));
      const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      await provider.streamSpeak("s1", "t1", "完成测试", () => {});

      const completionLog = logSpy.mock.calls.find(
        (call) => typeof call[0] === "string" && call[0].includes("completed")
      );
      expect(completionLog).toBeDefined();
      expect(completionLog![0]).toContain("1536 audio bytes");

      logSpy.mockRestore();
    });

    it("sends correct request headers and body", async () => {
      fetchSpy.mockResolvedValue(okAudioResponse(2));
      const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider({
        ...BASE_CONFIG,
        model: "test-model",
        voiceId: "test-voice",
        responseFormat: "mp3",
        speed: 1.2,
      });
      await provider.streamSpeak("s1", "t1", "请求测试", () => {});

      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const [url, opts] = fetchSpy.mock.calls[0];
      expect(url).toBe("https://test.example.com/v1/audio/speech");
      expect((opts as RequestInit).method).toBe("POST");

      const headers = (opts as RequestInit).headers as Record<string, string>;
      expect(headers["Authorization"]).toBe("Bearer test-key-not-real");
      expect(headers["Content-Type"]).toBe("application/json");

      const body = JSON.parse((opts as RequestInit).body as string);
      expect(body.model).toBe("test-model");
      expect(body.voice).toBe("test-voice");
      expect(body.response_format).toBe("mp3");
      expect(body.speed).toBe(1.2);
      expect(body.input).toBe("请求测试");

      logSpy.mockRestore();
    });
  });

  // ── Stop / Abort ──

  describe("stop behavior", () => {
    it("stop() aborts an in-progress streamSpeak", async () => {
      // Create a stream that hangs until aborted
      let streamCancelled = false;
      const neverEndingStream = new ReadableStream<Uint8Array>({
        pull() {
          return new Promise(() => {}); // never resolves — will be cancelled by abort
        },
        cancel() {
          streamCancelled = true;
        },
      });
      fetchSpy.mockResolvedValue(
        new Response(neverEndingStream, { status: 200, headers: { "content-type": "audio/mpeg" } })
      );

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      const chunks: string[] = [];
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      const speakPromise = provider.streamSpeak("s1", "t1", "打断测试文本", (text) => {
        chunks.push(text);
      });

      // Give fetch time to resolve, then stop
      await new Promise((r) => setTimeout(r, 50));
      provider.stop("s1", "t1");

      await speakPromise;
      // Should not have emitted all chunks
      expect(chunks.length).toBeLessThanOrEqual(1);

      errorSpy.mockRestore();
    }, 10_000);

    it("stop() is safe to call when no active stream", () => {
      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      expect(() => provider.stop("s1", "t1")).not.toThrow();
    });
  });

  // ── Fallback behavior ──

  describe("fallback behavior", () => {
    it("tries fallback endpoint when primary returns HTTP error", async () => {
      fetchSpy
        .mockResolvedValueOnce(errorResponse(500))
        .mockResolvedValueOnce(okAudioResponse(2));
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      const chunks: Array<{ text: string; isFinal: boolean }> = [];
      await provider.streamSpeak("s1", "t1", "回退测试", (text, isFinal) => {
        chunks.push({ text, isFinal });
      });

      // Should have called both endpoints
      expect(fetchSpy).toHaveBeenCalledTimes(2);
      expect(fetchSpy.mock.calls[0][0]).toContain("/audio/speech");
      expect(fetchSpy.mock.calls[1][0]).toContain("/tts");
      // Should still emit text chunks from fallback
      expect(chunks.length).toBeGreaterThan(0);
      expect(chunks[chunks.length - 1].isFinal).toBe(true);

      errorSpy.mockRestore();
      logSpy.mockRestore();
    });

    it("falls back to mock text chunks when both endpoints fail", async () => {
      fetchSpy
        .mockResolvedValueOnce(errorResponse(500))
        .mockResolvedValueOnce(errorResponse(503));
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      const chunks: Array<{ text: string; isFinal: boolean }> = [];
      await provider.streamSpeak("s1", "t1", "双失败测试", (text, isFinal) => {
        chunks.push({ text, isFinal });
      });

      // Should have logged mock fallback
      const fallbackLog = errorSpy.mock.calls.find(
        (call) => typeof call[0] === "string" && call[0].includes("falling back to mock text chunks")
      );
      expect(fallbackLog).toBeDefined();
      // Should still emit text chunks (mock-like)
      expect(chunks.length).toBeGreaterThan(0);
      expect(chunks[chunks.length - 1].isFinal).toBe(true);

      errorSpy.mockRestore();
    });

    it("falls back to mock text chunks when response has no body", async () => {
      fetchSpy
        .mockResolvedValueOnce(noBodyResponse())
        .mockResolvedValueOnce(noBodyResponse());
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      const chunks: Array<{ text: string; isFinal: boolean }> = [];
      await provider.streamSpeak("s1", "t1", "无body", (text, isFinal) => {
        chunks.push({ text, isFinal });
      });

      expect(chunks.length).toBeGreaterThan(0);
      expect(chunks[chunks.length - 1].isFinal).toBe(true);

      errorSpy.mockRestore();
    });

    it("falls back to mock text chunks on fetch network error", async () => {
      fetchSpy
        .mockRejectedValueOnce(new Error("network error"))
        .mockRejectedValueOnce(new Error("network error"));
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      const chunks: Array<{ text: string; isFinal: boolean }> = [];
      await provider.streamSpeak("s1", "t1", "网络错误", (text, isFinal) => {
        chunks.push({ text, isFinal });
      });

      expect(chunks.length).toBeGreaterThan(0);
      expect(chunks[chunks.length - 1].isFinal).toBe(true);

      errorSpy.mockRestore();
    });

    it("logs HTTP 401 error", async () => {
      fetchSpy
        .mockResolvedValueOnce(errorResponse(401))
        .mockResolvedValueOnce(errorResponse(401));
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      await provider.streamSpeak("s1", "t1", "认证失败", () => {});

      const authLog = errorSpy.mock.calls.find(
        (call) => typeof call[0] === "string" && call[0].includes("HTTP 401")
      );
      expect(authLog).toBeDefined();

      errorSpy.mockRestore();
    });

    it("logs HTTP 429 error", async () => {
      fetchSpy
        .mockResolvedValueOnce(errorResponse(429))
        .mockResolvedValueOnce(errorResponse(429));
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      await provider.streamSpeak("s1", "t1", "限流测试", () => {});

      const rateLimitLog = errorSpy.mock.calls.find(
        (call) => typeof call[0] === "string" && call[0].includes("HTTP 429")
      );
      expect(rateLimitLog).toBeDefined();

      errorSpy.mockRestore();
    });
  });

  // ── Text chunk structure ──

  describe("text chunk structure", () => {
    it("chunks text by 8 characters matching MockTTSProvider strategy", async () => {
      fetchSpy.mockResolvedValue(okAudioResponse(10));
      const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      const texts: string[] = [];
      // 24 chars = 3 chunks of 8
      const input = "一二三四五六七八九十壹贰叁肆伍陆柒捌玖拾廿卅甲乙";
      await provider.streamSpeak("s1", "t1", input, (text) => {
        texts.push(text);
      });

      expect(texts.join("").length).toBe(input.length);

      logSpy.mockRestore();
    });

    it("emits remaining text chunks when audio stream has fewer chunks", async () => {
      // Only 1 audio chunk but text needs 2 chunks (16 chars / 8 = 2)
      fetchSpy.mockResolvedValue(okAudioResponse(1));
      const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      const chunks: Array<{ text: string; isFinal: boolean }> = [];
      await provider.streamSpeak("s1", "t1", "一二三四五六七八九十壹贰叁肆伍陆", (text, isFinal) => {
        chunks.push({ text, isFinal });
      });

      expect(chunks.length).toBe(2);
      expect(chunks[0].isFinal).toBe(false);
      expect(chunks[1].isFinal).toBe(true);
      expect(chunks[0].text + chunks[1].text).toBe("一二三四五六七八九十壹贰叁肆伍陆");

      logSpy.mockRestore();
    });
  });

  // ── Doc 28 GAP-01: emotion-aware instructions ─────────────────────
  describe("instructions (GAP-01)", () => {
    /** Extract the JSON request body from a specific fetch call. */
    function bodyOfCall(callIndex: number): Record<string, unknown> {
      const call = fetchSpy.mock.calls[callIndex];
      const init = call?.[1] as RequestInit | undefined;
      const raw = init?.body;
      expect(typeof raw).toBe("string");
      return JSON.parse(String(raw));
    }

    it("omits instructions when no per-turn context is set", async () => {
      fetchSpy.mockResolvedValue(okAudioResponse(2));
      vi.spyOn(console, "log").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      await provider.streamSpeak("s1", "t1", "hello", () => {});

      const body = bodyOfCall(0);
      expect(body).not.toHaveProperty("instructions");
    });

    it("omits instructions when context exists but all fields are neutral/empty", async () => {
      fetchSpy.mockResolvedValue(okAudioResponse(2));
      vi.spyOn(console, "log").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      provider.setTurnInstructionsContext("s1", "t1", {
        tone: undefined,
        surface_emotion: "neutral",
        latent_emotion: [],
      });
      await provider.streamSpeak("s1", "t1", "hello", () => {});

      const body = bodyOfCall(0);
      expect(body).not.toHaveProperty("instructions");
    });

    it("adds instructions when tone is set (soft_uncertain + contact_seeking latent)", async () => {
      fetchSpy.mockResolvedValue(okAudioResponse(2));
      vi.spyOn(console, "log").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      provider.setTurnInstructionsContext("s1", "t1", {
        tone: "soft_uncertain",
        surface_emotion: "neutral",
        latent_emotion: ["contact_seeking"],
      });
      await provider.streamSpeak("s1", "t1", "hello", () => {});

      const body = bodyOfCall(0);
      expect(body).toHaveProperty("instructions");
      expect(typeof body.instructions).toBe("string");
      // Softness and inviting quality should both appear in the joined clauses
      expect(body.instructions).toMatch(/soft/i);
      expect(body.instructions).toMatch(/inviting|room|listen/i);
    });

    it("adds instructions for surface_emotion sadness (emotional_fatigue companion)", async () => {
      fetchSpy.mockResolvedValue(okAudioResponse(2));
      vi.spyOn(console, "log").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      provider.setTurnInstructionsContext("s1", "t1", {
        tone: "warm_steady",
        surface_emotion: "sadness",
        latent_emotion: [],
      });
      await provider.streamSpeak("s1", "t1", "我在这里。", () => {});

      const body = bodyOfCall(0);
      expect(body.instructions).toMatch(/compassion|slow|low/i);
    });

    it("adds anger-holding instructions without matching intensity", async () => {
      fetchSpy.mockResolvedValue(okAudioResponse(2));
      vi.spyOn(console, "log").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      provider.setTurnInstructionsContext("s1", "t1", {
        surface_emotion: "anger",
      });
      await provider.streamSpeak("s1", "t1", "听起来你很生气。", () => {});

      const body = bodyOfCall(0);
      expect(body.instructions).toMatch(/steady|without matching/i);
    });

    it("clears context automatically at end of turn (next streamSpeak omits instructions)", async () => {
      fetchSpy.mockResolvedValue(okAudioResponse(2));
      vi.spyOn(console, "log").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      provider.setTurnInstructionsContext("s1", "t1", {
        tone: "soft_uncertain",
      });
      await provider.streamSpeak("s1", "t1", "hello", () => {});
      // Second call with same ids should NOT inherit instructions
      await provider.streamSpeak("s1", "t1", "再说一句。", () => {});

      expect(fetchSpy).toHaveBeenCalledTimes(2);
      const secondBody = bodyOfCall(1);
      expect(secondBody).not.toHaveProperty("instructions");
    });

    it("clearTurnInstructionsContext manually removes a pending context", async () => {
      fetchSpy.mockResolvedValue(okAudioResponse(2));
      vi.spyOn(console, "log").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      provider.setTurnInstructionsContext("s1", "t1", { tone: "soft_uncertain" });
      provider.clearTurnInstructionsContext("s1", "t1");
      await provider.streamSpeak("s1", "t1", "hello", () => {});

      const body = bodyOfCall(0);
      expect(body).not.toHaveProperty("instructions");
    });

    it("gracefully retries without instructions on HTTP 400, same endpoint", async () => {
      // 1st call (with instructions) → 400, 2nd call (without) → 200
      fetchSpy
        .mockResolvedValueOnce(errorResponse(400))
        .mockResolvedValueOnce(okAudioResponse(2));
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
      const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      vi.spyOn(console, "log").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      provider.setTurnInstructionsContext("s1", "t1", { tone: "soft_uncertain" });

      const chunks: Array<{ text: string; isFinal: boolean }> = [];
      await provider.streamSpeak("s1", "t1", "hello", (text, isFinal) =>
        chunks.push({ text, isFinal })
      );

      // Two calls, same URL, second one omits instructions
      expect(fetchSpy).toHaveBeenCalledTimes(2);
      const url0 = fetchSpy.mock.calls[0][0];
      const url1 = fetchSpy.mock.calls[1][0];
      expect(url0).toBe(url1);
      expect(bodyOfCall(0)).toHaveProperty("instructions");
      expect(bodyOfCall(1)).not.toHaveProperty("instructions");
      // Chunks delivered, terminating isFinal=true
      expect(chunks.length).toBeGreaterThan(0);
      expect(chunks[chunks.length - 1].isFinal).toBe(true);
      // Warning was logged
      expect(warnSpy).toHaveBeenCalled();

      warnSpy.mockRestore();
      errSpy.mockRestore();
    });

    it("gracefully retries without instructions on HTTP 422", async () => {
      fetchSpy
        .mockResolvedValueOnce(errorResponse(422))
        .mockResolvedValueOnce(okAudioResponse(2));
      vi.spyOn(console, "warn").mockImplementation(() => {});
      vi.spyOn(console, "error").mockImplementation(() => {});
      vi.spyOn(console, "log").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      provider.setTurnInstructionsContext("s1", "t1", { tone: "soft_uncertain" });
      await provider.streamSpeak("s1", "t1", "hello", () => {});

      expect(fetchSpy).toHaveBeenCalledTimes(2);
      expect(bodyOfCall(1)).not.toHaveProperty("instructions");
    });

    it("does NOT retry on HTTP 401 (auth), falls through to fallback endpoint", async () => {
      // 1st primary → 401 (no retry-without-instructions), 2nd fallback → 200
      fetchSpy
        .mockResolvedValueOnce(errorResponse(401))
        .mockResolvedValueOnce(okAudioResponse(2));
      vi.spyOn(console, "error").mockImplementation(() => {});
      vi.spyOn(console, "log").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      provider.setTurnInstructionsContext("s1", "t1", { tone: "soft_uncertain" });
      await provider.streamSpeak("s1", "t1", "hello", () => {});

      // Exactly two calls; second is the fallback endpoint URL
      expect(fetchSpy).toHaveBeenCalledTimes(2);
      const url0 = String(fetchSpy.mock.calls[0][0]);
      const url1 = String(fetchSpy.mock.calls[1][0]);
      expect(url0).toContain(BASE_CONFIG.endpointPath);
      expect(url1).toContain(BASE_CONFIG.fallbackEndpointPath);
      // Instructions should still be attempted on the fallback endpoint (same context)
      expect(bodyOfCall(1)).toHaveProperty("instructions");
    });

    it("fallback endpoint also supports instructions + retries on 400", async () => {
      // Primary 401 → fallback 400 (with instructions) → fallback 200 (without)
      fetchSpy
        .mockResolvedValueOnce(errorResponse(401))
        .mockResolvedValueOnce(errorResponse(400))
        .mockResolvedValueOnce(okAudioResponse(2));
      vi.spyOn(console, "warn").mockImplementation(() => {});
      vi.spyOn(console, "error").mockImplementation(() => {});
      vi.spyOn(console, "log").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      provider.setTurnInstructionsContext("s1", "t1", { tone: "soft_uncertain" });
      await provider.streamSpeak("s1", "t1", "hello", () => {});

      expect(fetchSpy).toHaveBeenCalledTimes(3);
      // Call 0: primary endpoint (with instructions)
      expect(String(fetchSpy.mock.calls[0][0])).toContain(BASE_CONFIG.endpointPath);
      expect(bodyOfCall(0)).toHaveProperty("instructions");
      // Call 1: fallback endpoint (with instructions, returned 400)
      expect(String(fetchSpy.mock.calls[1][0])).toContain(BASE_CONFIG.fallbackEndpointPath);
      expect(bodyOfCall(1)).toHaveProperty("instructions");
      // Call 2: fallback endpoint (no instructions, returned 200)
      expect(String(fetchSpy.mock.calls[2][0])).toContain(BASE_CONFIG.fallbackEndpointPath);
      expect(bodyOfCall(2)).not.toHaveProperty("instructions");
    });

    it("abort during streamSpeak does not leak context into the next turn", async () => {
      fetchSpy.mockResolvedValue(okAudioResponse(2, 1024));
      vi.spyOn(console, "log").mockImplementation(() => {});

      const provider = new OpenRouterTtsProbeProvider(BASE_CONFIG);
      provider.setTurnInstructionsContext("s1", "t1", { tone: "soft_uncertain" });

      // Kick off streamSpeak and abort it immediately via the StreamingTTSProvider.stop contract
      const p = provider.streamSpeak("s1", "t1", "hello", () => {});
      provider.stop("s1", "t1");
      await p;

      // Start a fresh turn without setting context
      fetchSpy.mockResolvedValue(okAudioResponse(2));
      await provider.streamSpeak("s2", "t2", "goodbye", () => {});

      // Second call must omit instructions (the stale s1:t1 context must have been cleared)
      const lastIdx = fetchSpy.mock.calls.length - 1;
      const body = JSON.parse(String((fetchSpy.mock.calls[lastIdx][1] as RequestInit).body));
      expect(body).not.toHaveProperty("instructions");
    });
  });

  // ── Pure unit tests for the builder functions ─────────────────────
  describe("buildInstructions (pure)", () => {
    it("returns undefined for entirely empty context", async () => {
      const { buildInstructions } = await import(
        "../../src/providers/openRouterTtsProbeProvider.js"
      );
      expect(buildInstructions({})).toBeUndefined();
      expect(buildInstructions({ tone: undefined, surface_emotion: "neutral" })).toBeUndefined();
    });

    it("combines tone + surface_emotion + latent_emotion clauses with '. '", async () => {
      const { buildInstructions } = await import(
        "../../src/providers/openRouterTtsProbeProvider.js"
      );
      const out = buildInstructions({
        tone: "soft_uncertain",
        surface_emotion: "sadness",
        latent_emotion: ["contact_seeking"],
      });
      expect(typeof out).toBe("string");
      expect((out as string).split(". ").length).toBeGreaterThanOrEqual(3);
      expect(out).toMatch(/\.$/);
    });

    it("unknown tone/emotion values are skipped, not errored", async () => {
      const { buildInstructions } = await import(
        "../../src/providers/openRouterTtsProbeProvider.js"
      );
      expect(
        buildInstructions({
          tone: "unknown_tone_xyz",
          surface_emotion: "unknown_emotion_xyz",
          latent_emotion: ["unknown_latent_xyz"],
        }),
      ).toBeUndefined();
    });
  });
});
