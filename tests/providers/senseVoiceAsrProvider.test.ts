/**
 * SenseVoiceAsrProvider tests (DEC-114, roadmap S1).
 * Uses an injected recognizer so no network/process is touched.
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import {
  SenseVoiceAsrProvider,
  createSenseVoiceAsrProvider,
  stripSenseVoiceTags,
  type SenseVoiceAsrRecognizer,
  type SenseVoiceAsrRecognizeResult,
} from "../../src/providers/senseVoiceAsrProvider.js";
import type { AudioFrame } from "../../src/types.js";

function frame(values: number[], timestamp: number, seq: number): AudioFrame {
  return {
    sessionId: "s1",
    seq,
    timestamp,
    pcm16: Int16Array.from(values),
    sampleRate: 24000,
    channels: 1,
    frameMs: 20,
  };
}

describe("stripSenseVoiceTags", () => {
  it("removes <|...|> rich tags", () => {
    expect(stripSenseVoiceTags("<|zh|><|NEUTRAL|><|Speech|><|withitn|>没关系。")).toBe("没关系。");
  });

  it("removes emotion/event emoji and trims", () => {
    expect(stripSenseVoiceTags("  你好😊  ")).toBe("你好");
  });

  it("keeps plain text untouched", () => {
    expect(stripSenseVoiceTags("我在听。")).toBe("我在听。");
  });
});

describe("SenseVoiceAsrProvider", () => {
  it("buffers frames and recognizes the concatenated utterance at flushFinal", () => {
    const seen: { length: number; sampleRate: number } = { length: 0, sampleRate: 0 };
    const recognizer: SenseVoiceAsrRecognizer = (pcm16, sampleRate) => {
      seen.length = pcm16.length;
      seen.sampleRate = sampleRate;
      return { text: "<|zh|><|NEUTRAL|>你好。", raw: "raw" };
    };
    const provider = new SenseVoiceAsrProvider({ sampleRate: 24000, recognizer });

    const p1 = provider.pushFrame("s1", "t1", frame([1, 2, 3], 1000, 0));
    expect(p1.is_final).toBe(false);
    expect(p1.text_partial).toBe("");
    expect(p1.segment_start_ms).toBe(1000);

    provider.pushFrame("s1", "t1", frame([4, 5], 1020, 1));

    const fin = provider.flushFinal("s1", "t1", 2000);
    expect(fin.is_final).toBe(true);
    expect(fin.text_final).toBe("你好。");
    expect(fin.text_partial).toBe("你好。");
    expect(fin.confidence).toBeGreaterThan(0);
    expect(fin.segment_start_ms).toBe(1000);
    expect(fin.segment_end_ms).toBe(2000);
    expect(seen.length).toBe(5);
    expect(seen.sampleRate).toBe(24000);
  });

  it("does not strip tags when stripTags=false", () => {
    const recognizer: SenseVoiceAsrRecognizer = () => ({ text: "<|zh|>你好。" });
    const provider = new SenseVoiceAsrProvider({ recognizer, stripTags: false });
    provider.pushFrame("s1", "t1", frame([1], 100, 0));
    expect(provider.flushFinal("s1", "t1", 200).text_final).toBe("<|zh|>你好。");
  });

  it("attaches bounded server ASR timing diagnostics to synchronous finals", () => {
    const recognizer: SenseVoiceAsrRecognizer = () => ({ text: "你好。", inferMs: 42 });
    const provider = new SenseVoiceAsrProvider({ recognizer, stripTags: false });
    provider.pushFrame("s1", "t1", frame([1], 1000, 0));

    const nowSpy = vi.spyOn(Date, "now");
    nowSpy.mockReturnValueOnce(2100).mockReturnValueOnce(2142);

    const final = provider.flushFinal("s1", "t1", 2000) as ReturnType<SenseVoiceAsrProvider["flushFinal"]> & {
      asrTiming?: Record<string, unknown>;
    };

    expect(final.text_final).toBe("你好。");
    expect(final.asrTiming).toMatchObject({
      speechEndedAt: 2000,
      asrRequestStartedAt: 2100,
      asrRequestEndedAt: 2142,
      asrRequestDurationMs: 42,
      speechEndToAsrRequestStartMs: 100,
      asrRequestStartToFinalMs: 42,
      asrProviderDurationMs: 42,
      asrProviderTimingStatus: "observed_provider_infer_ms_only",
      finalMergeSource: "provider_final",
      partialCountAtFinal: 0,
    });
    expect(JSON.stringify(final.asrTiming)).not.toMatch(/audio_b64|pcm16Base64|audioBase64|rawAudio|audioBlob/);
  });

  it("returns empty final text and does not call recognizer when no frames were pushed", () => {
    const recognizer = vi.fn<SenseVoiceAsrRecognizer>(() => ({ text: "should-not-run" }));
    const provider = new SenseVoiceAsrProvider({ recognizer });
    const fin = provider.flushFinal("s1", "t1", 500);
    expect(fin.text_final).toBe("");
    expect(fin.confidence).toBe(0);
    expect(recognizer).not.toHaveBeenCalled();
  });

  it("isolates buffers across turns", () => {
    const recognizer: SenseVoiceAsrRecognizer = (pcm16) => ({ text: `n=${pcm16.length}` });
    const provider = new SenseVoiceAsrProvider({ recognizer });
    provider.pushFrame("s1", "t1", frame([1, 1, 1], 100, 0));
    provider.pushFrame("s1", "t2", frame([2], 100, 0));
    expect(provider.flushFinal("s1", "t1", 200).text_final).toBe("n=3");
    expect(provider.flushFinal("s1", "t2", 200).text_final).toBe("n=1");
  });

  it("reset clears a turn buffer so flushFinal yields empty text", () => {
    const recognizer = vi.fn<SenseVoiceAsrRecognizer>(() => ({ text: "x" }));
    const provider = new SenseVoiceAsrProvider({ recognizer });
    provider.pushFrame("s1", "t1", frame([9, 9], 100, 0));
    provider.reset("s1", "t1");
    const fin = provider.flushFinal("s1", "t1", 200);
    expect(fin.text_final).toBe("");
    expect(recognizer).not.toHaveBeenCalled();
  });

  it("flushFinal clears the buffer (second flush is empty)", () => {
    const recognizer = vi.fn<SenseVoiceAsrRecognizer>(() => ({ text: "你好" }));
    const provider = createSenseVoiceAsrProvider({ recognizer });
    provider.pushFrame("s1", "t1", frame([1, 2], 100, 0));
    expect(provider.flushFinal("s1", "t1", 200).text_final).toBe("你好");
    expect(provider.flushFinal("s1", "t1", 300).text_final).toBe("");
    expect(recognizer).toHaveBeenCalledTimes(1);
  });
});

describe("SenseVoiceAsrProvider non-blocking async recognition (DEC-118)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("flushFinal does NOT block the event loop for an async recognizer (flush pending)", async () => {
    let resolved = false;
    const recognizer: SenseVoiceAsrRecognizer = () =>
      new Promise((res) =>
        setTimeout(() => {
          resolved = true;
          res({ text: "<|zh|>你好。" });
        }, 10),
      );
    const provider = new SenseVoiceAsrProvider({ recognizer });
    provider.pushFrame("s1", "t1", frame([1, 2, 3], 100, 0));

    const flush = provider.flushFinal("s1", "t1", 200);
    // Returned synchronously BEFORE the async recognition settled => event loop not blocked.
    expect(resolved).toBe(false);
    expect(flush.is_final).toBe(false);
    expect(flush.text_final).toBe("");

    // The true final is available via the async bridge.
    const fin = await provider.awaitFinal("s1", "t1");
    expect(resolved).toBe(true);
    expect(fin.is_final).toBe(true);
    expect(fin.text_final).toBe("你好。");
    expect(fin.confidence).toBeGreaterThan(0);
  });

  it("carries server ASR timing diagnostics through async awaitFinal", async () => {
    let settle: ((value: SenseVoiceAsrRecognizeResult) => void) | undefined;
    const recognizer: SenseVoiceAsrRecognizer = () =>
      new Promise<SenseVoiceAsrRecognizeResult>((resolve) => {
        settle = resolve;
      });
    const provider = new SenseVoiceAsrProvider({ recognizer, stripTags: false });
    provider.pushFrame("s1", "t1", frame([1, 2, 3], 1000, 0));

    let now = 2100;
    vi.spyOn(Date, "now").mockImplementation(() => now);

    const pending = provider.flushFinal("s1", "t1", 2000) as ReturnType<SenseVoiceAsrProvider["flushFinal"]> & {
      asrTiming?: Record<string, unknown>;
    };
    expect(pending.is_final).toBe(false);
    expect(pending.asrTiming).toMatchObject({
      speechEndedAt: 2000,
      asrRequestStartedAt: 2100,
      asrRequestEndedAt: null,
      asrRequestTimingStatus: "request_pending",
      asrProviderTimingStatus: "not_observed_provider_black_box",
    });

    now = 2190;
    settle?.({ text: "你好。", inferMs: 75 });
    const final = await provider.awaitFinal("s1", "t1") as Awaited<ReturnType<SenseVoiceAsrProvider["awaitFinal"]>> & {
      asrTiming?: Record<string, unknown>;
    };

    expect(final.text_final).toBe("你好。");
    expect(final.asrTiming).toMatchObject({
      asrRequestStartedAt: 2100,
      asrRequestEndedAt: 2190,
      asrRequestDurationMs: 90,
      speechEndToAsrRequestStartMs: 100,
      asrRequestStartToFinalMs: 90,
      asrProviderDurationMs: 75,
      asrRequestTimingStatus: "observed",
      asrProviderTimingStatus: "observed_provider_infer_ms_only",
    });
  });

  it("keeps same-turn audio across an async interim flush when speech resumes", async () => {
    const seenLengths: number[] = [];
    const recognizer: SenseVoiceAsrRecognizer = async (pcm16) => {
      seenLengths.push(pcm16.length);
      return { text: pcm16.length >= 5 ? "前半句。后半句。" : "前半句。" };
    };
    const provider = new SenseVoiceAsrProvider({ recognizer, stripTags: false });

    provider.pushFrame("s1", "t1", frame([1, 1, 1], 100, 0));
    provider.flushFinal("s1", "t1", 200);

    provider.pushFrame("s1", "t1", frame([2, 2], 300, 1));
    provider.flushFinal("s1", "t1", 400);

    const fin = await provider.awaitFinal("s1", "t1");
    expect(fin.text_final).toBe("前半句。后半句。");
    expect(seenLengths).toContain(3);
    expect(seenLengths).toContain(5);
  });

  it("merges same-turn async interim text segments when recognizer returns tail-only text", async () => {
    const recognitions = ["如果我在这里停一下。", "然后继续说系统应该知道我还没说完。"];
    const recognizer: SenseVoiceAsrRecognizer = async () => ({ text: recognitions.shift() ?? "" });
    const provider = new SenseVoiceAsrProvider({ recognizer, stripTags: false });

    provider.pushFrame("s1", "t1", frame([1, 1, 1], 100, 0));
    provider.flushFinal("s1", "t1", 200);
    await new Promise((resolve) => setImmediate(resolve));

    provider.pushFrame("s1", "t1", frame([2, 2], 300, 1));
    provider.flushFinal("s1", "t1", 400);

    const fin = await provider.awaitFinal("s1", "t1");
    expect(fin.text_final).toBe("如果我在这里停一下。然后继续说系统应该知道我还没说完。");
  });

  it("deduplicates cumulative async text when punctuation changes at the continuation boundary", async () => {
    const recognitions = [
      "现在我说一个稍长一点的句子。",
      "现在我说一个稍长一点的句子，中间会有一些停顿。",
      "现在我说一个稍长一点的句子，中间会有一些停顿，它不应该被切成两轮。",
    ];
    const recognizer: SenseVoiceAsrRecognizer = async () => ({ text: recognitions.shift() ?? "" });
    const provider = new SenseVoiceAsrProvider({ recognizer, stripTags: false });

    provider.pushFrame("s1", "t1", frame([1], 100, 0));
    provider.flushFinal("s1", "t1", 200);
    await new Promise((resolve) => setImmediate(resolve));

    provider.pushFrame("s1", "t1", frame([2], 300, 1));
    provider.flushFinal("s1", "t1", 400);
    await new Promise((resolve) => setImmediate(resolve));

    provider.pushFrame("s1", "t1", frame([3], 500, 2));
    provider.flushFinal("s1", "t1", 600);

    const fin = await provider.awaitFinal("s1", "t1");
    expect(fin.text_final).toBe(
      "现在我说一个稍长一点的句子，中间会有一些停顿，它不应该被切成两轮。"
    );
  });

  it("awaitFinal returns the sync final immediately for a synchronous recognizer", async () => {
    const provider = new SenseVoiceAsrProvider({ recognizer: () => ({ text: "在。" }) });
    provider.pushFrame("s1", "t1", frame([1], 100, 0));
    expect(provider.flushFinal("s1", "t1", 200).text_final).toBe("在。");
    const fin = await provider.awaitFinal("s1", "t1");
    expect(fin.text_final).toBe("在。");
  });

  it("awaitFinal times out without hanging when recognition never settles", async () => {
    const recognizer: SenseVoiceAsrRecognizer = () =>
      new Promise<SenseVoiceAsrRecognizeResult>(() => {
        /* never resolves */
      });
    const provider = new SenseVoiceAsrProvider({ recognizer });
    provider.pushFrame("s1", "t1", frame([1, 2], 100, 0));
    provider.flushFinal("s1", "t1", 200);
    const r = await provider.awaitFinal("s1", "t1", 20);
    expect(r.is_final).toBe(false);
    expect(r.text_final).toBe("");
  });

  it("reset invalidates an in-flight async recognition", async () => {
    let settle: ((v: SenseVoiceAsrRecognizeResult) => void) | undefined;
    const recognizer: SenseVoiceAsrRecognizer = () =>
      new Promise<SenseVoiceAsrRecognizeResult>((res) => {
        settle = res;
      });
    const provider = new SenseVoiceAsrProvider({ recognizer });
    provider.pushFrame("s1", "t1", frame([7], 100, 0));
    provider.flushFinal("s1", "t1", 200);
    provider.reset("s1", "t1");
    // Late resolution after reset must not surface.
    settle?.({ text: "too-late" });
    const r = await provider.awaitFinal("s1", "t1", 20);
    expect(r.text_final).toBe("");
  });

  it("isolates async finals across turns", async () => {
    const recognizer: SenseVoiceAsrRecognizer = (pcm16) =>
      Promise.resolve({ text: `n=${pcm16.length}` });
    const provider = new SenseVoiceAsrProvider({ recognizer, stripTags: false });
    provider.pushFrame("s1", "t1", frame([1, 1, 1], 100, 0));
    provider.pushFrame("s1", "t2", frame([2], 100, 0));
    provider.flushFinal("s1", "t1", 200);
    provider.flushFinal("s1", "t2", 200);
    expect((await provider.awaitFinal("s1", "t1")).text_final).toBe("n=3");
    expect((await provider.awaitFinal("s1", "t2")).text_final).toBe("n=1");
  });

  it("default recognizer uses non-blocking fetch and parses the OPC response (real provider path)", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ text: "<|zh|><|NEUTRAL|>你好。", infer_ms: 42 }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    const provider = new SenseVoiceAsrProvider({
      baseUrl: "http://127.0.0.1:18900",
      endpointPath: "/recognize",
    });
    provider.pushFrame("s1", "t1", frame([1, 2, 3], 100, 0));
    const flush = provider.flushFinal("s1", "t1", 200);
    expect(flush.is_final).toBe(false); // non-blocking pending

    const fin = await provider.awaitFinal("s1", "t1");
    expect(fin.text_final).toBe("你好。");
    expect(fin.is_final).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:18900/recognize");
    expect(init.method).toBe("POST");
    const body = JSON.parse(init.body as string) as { audio_b64: string; sample_rate: number };
    expect(typeof body.audio_b64).toBe("string");
    expect(body.sample_rate).toBe(24000);
  });

  it("default recognizer falls back to empty text on fetch error", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("connection refused");
      }),
    );
    const provider = new SenseVoiceAsrProvider();
    provider.pushFrame("s1", "t1", frame([1, 2], 100, 0));
    provider.flushFinal("s1", "t1", 200);
    const fin = await provider.awaitFinal("s1", "t1");
    expect(fin.text_final).toBe("");
    expect(fin.confidence).toBe(0);
  });

  it("default recognizer marks timeout aborts as bounded ASR failure evidence", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchMock = vi.fn((_url: string, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          const error = new Error("This operation was aborted");
          error.name = "AbortError";
          reject(error);
        });
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const provider = new SenseVoiceAsrProvider({ timeoutMs: 5 });
    provider.pushFrame("s1", "t1", frame([1, 2], 100, 0));
    provider.flushFinal("s1", "t1", 200);
    const finalPromise = provider.awaitFinal("s1", "t1", 100) as Promise<Awaited<ReturnType<SenseVoiceAsrProvider["awaitFinal"]>> & {
      asrTiming?: Record<string, unknown>;
    }>;

    await vi.advanceTimersByTimeAsync(10);
    const fin = await finalPromise;

    expect(fin.text_final).toBe("");
    expect(fin.asrTiming).toMatchObject({
      asrErrorClass: "timeout",
      asrAbortDetected: true,
      asrTimeoutDetected: true,
      asrEmptyAfterFailure: true,
      asrRequestTimingStatus: "observed",
    });
    expect(JSON.stringify(fin.asrTiming)).not.toMatch(/audio_b64|pcm16Base64|audioBase64|rawAudio|audioBlob/);
  });

  it("async recognizer rejection marks abort evidence without changing the provider interface", async () => {
    const recognizer: SenseVoiceAsrRecognizer = async () => {
      const error = new Error("This operation was aborted");
      error.name = "AbortError";
      throw error;
    };
    const provider = new SenseVoiceAsrProvider({ recognizer });
    provider.pushFrame("s1", "t1", frame([1, 2], 100, 0));
    provider.flushFinal("s1", "t1", 200);

    const fin = await provider.awaitFinal("s1", "t1") as Awaited<ReturnType<SenseVoiceAsrProvider["awaitFinal"]>> & {
      asrTiming?: Record<string, unknown>;
    };

    expect(fin.text_final).toBe("");
    expect(fin.asrTiming).toMatchObject({
      asrErrorClass: "abort",
      asrAbortDetected: true,
      asrTimeoutDetected: false,
      asrEmptyAfterFailure: true,
    });
  });

  it("default recognizer falls back to empty text on non-OK HTTP status", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: false, status: 503, json: async () => ({}) })),
    );
    const provider = new SenseVoiceAsrProvider();
    provider.pushFrame("s1", "t1", frame([1, 2], 100, 0));
    provider.flushFinal("s1", "t1", 200);
    expect((await provider.awaitFinal("s1", "t1")).text_final).toBe("");
  });
});
