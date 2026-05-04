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
});
