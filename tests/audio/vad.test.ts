/**
 * RMSVAD tests (DEC-115, roadmap S2): adaptive hysteretic VAD.
 * A frame filled with a constant value V has RMS == |V|, so frames give exact RMS.
 */
import { describe, it, expect } from "vitest";
import { RMSVAD } from "../../src/audio/vad.js";
import type { AudioFrame } from "../../src/types.js";

function frame(rms: number, frameMs = 20): AudioFrame {
  const pcm = new Int16Array(100).fill(rms);
  return { sessionId: "s", seq: 0, timestamp: 0, pcm16: pcm, sampleRate: 16000, channels: 1, frameMs };
}

describe("RMSVAD legacy (non-adaptive, default)", () => {
  it("starts speech after minSpeechMsToStart above the fixed threshold and ends after silence", () => {
    const vad = new RMSVAD({ rmsThreshold: 550, minSpeechMsToStart: 120, silenceMsToEnd: 500 });
    let started = false;
    for (let i = 0; i < 6; i++) started = vad.evaluate(frame(2000)).isSpeechStart || started;
    expect(started).toBe(true);
    let ended = false;
    for (let i = 0; i < 25; i++) ended = vad.evaluate(frame(0)).isSpeechEnd || ended;
    expect(ended).toBe(true);
  });

  it("a 700-rms frame DOES start speech in legacy mode (above fixed 550)", () => {
    const vad = new RMSVAD({ rmsThreshold: 550, minSpeechMsToStart: 40 });
    vad.evaluate(frame(700));
    expect(vad.evaluate(frame(700)).isSpeechStart).toBe(true);
  });
});

describe("RMSVAD adaptive noise floor (DEC-115)", () => {
  it("raises the start threshold above ambient noise so mid-level energy no longer false-starts", () => {
    const vad = new RMSVAD({
      adaptive: true,
      noiseFloorAlpha: 0.5,
      speechFactor: 2.5,
      rmsThreshold: 550,
      minSpeechMsToStart: 40,
    });
    // Build a noise floor ~400 (below the fixed 550) over several non-speech frames.
    for (let i = 0; i < 5; i++) vad.evaluate(frame(400));
    // 700 would have started speech in legacy mode, but adaptive start threshold is
    // max(550, 400*2.5=1000)=1000, so 700 must NOT start speech.
    let started = false;
    for (let i = 0; i < 5; i++) started = vad.evaluate(frame(700)).isSpeechStart || started;
    expect(started).toBe(false);
    // Clear speech well above the adaptive threshold does start.
    let realStart = false;
    for (let i = 0; i < 3; i++) realStart = vad.evaluate(frame(3000)).isSpeechStart || realStart;
    expect(realStart).toBe(true);
  });
});

describe("RMSVAD adaptive hysteresis (DEC-115)", () => {
  it("keeps speech active through a brief dip below the start threshold (above the end threshold)", () => {
    const vad = new RMSVAD({
      adaptive: true,
      rmsThreshold: 550,
      speechFactor: 2.5,
      endHysteresis: 0.6, // end threshold = 550 * 0.6 = 330
      minSpeechMsToStart: 20,
      noiseFloorAlpha: 0.05,
    });
    expect(vad.evaluate(frame(2000)).isSpeechStart).toBe(true);
    // 400 is below the 550 start threshold but above the 330 end threshold:
    // in adaptive mode it stays speech_active (no silence accrual / no premature end).
    const d = vad.evaluate(frame(400));
    expect(d.state).toBe("speech_active");
    expect(d.pauseDurationMs).toBe(0);
    expect(d.isSpeechEnd).toBe(false);
  });

  it("legacy mode accrues silence on the same dip (contrast)", () => {
    // In legacy mode the 400-rms frame is below the fixed 550 threshold, so it counts
    // as silence and accrues pauseDurationMs (the adaptive case keeps it at 0).
    const vad = new RMSVAD({ rmsThreshold: 550, minSpeechMsToStart: 20 });
    vad.evaluate(frame(2000));
    const d = vad.evaluate(frame(400));
    expect(d.pauseDurationMs).toBeGreaterThan(0);
  });
});

describe("RMSVAD adaptive barge-in onset robustness (DEC-115)", () => {
  it("an ambient-level noise burst does not produce a speech start (prevents false barge-in)", () => {
    const vad = new RMSVAD({
      adaptive: true,
      noiseFloorAlpha: 0.5,
      speechFactor: 2.5,
      rmsThreshold: 550,
      minSpeechMsToStart: 40,
    });
    for (let i = 0; i < 6; i++) vad.evaluate(frame(500)); // floor ~500 -> start threshold ~1250
    let falseStart = false;
    for (let i = 0; i < 8; i++) falseStart = vad.evaluate(frame(900)).isSpeechStart || falseStart;
    expect(falseStart).toBe(false);
  });
});
