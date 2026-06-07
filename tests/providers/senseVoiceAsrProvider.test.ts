/**
 * SenseVoiceAsrProvider tests (DEC-114, roadmap S1).
 * Uses an injected recognizer so no network/process is touched.
 */
import { describe, it, expect, vi } from "vitest";
import {
  SenseVoiceAsrProvider,
  createSenseVoiceAsrProvider,
  stripSenseVoiceTags,
  type SenseVoiceAsrRecognizer,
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
