import { describe, expect, it } from "vitest";
import {
  OWNER_CONTINUOUS_VOICE_FRAME_HELPER_VERSION,
  OWNER_CONTINUOUS_VOICE_FRAME_SAMPLES,
  OWNER_CONTINUOUS_VOICE_TARGET_SAMPLE_RATE,
  downsampleTo24kMonoPcm16,
  evaluateCaptureGate,
  frameEnergy,
  ownerContinuousVoiceAudioConstraints,
  shouldSuppressInput,
  sliceIntoFrames,
} from "../../src/voice/ownerContinuousVoiceFrameHelper.js";

describe("WP-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-CORE-IMPLEMENT frame helper (DEC-128)", () => {
  it("exposes stable constants", () => {
    expect(OWNER_CONTINUOUS_VOICE_FRAME_HELPER_VERSION).toBe("owner-continuous-voice-frame-helper-v1");
    expect(OWNER_CONTINUOUS_VOICE_TARGET_SAMPLE_RATE).toBe(24000);
    expect(OWNER_CONTINUOUS_VOICE_FRAME_SAMPLES).toBe(480);
  });

  it("requires the AEC constraints mandated by DEC-128", () => {
    const c = ownerContinuousVoiceAudioConstraints();
    expect(c.audio.echoCancellation).toBe(true);
    expect(c.audio.noiseSuppression).toBe(true);
    expect(c.audio.autoGainControl).toBe(true);
    expect(c.audio.channelCount).toBe(1);
  });

  it("downsamples 48000 Hz to 24000 Hz at half the length", () => {
    const input = new Float32Array(960); // 20ms @ 48kHz
    for (let i = 0; i < input.length; i++) input[i] = Math.sin((i / 48000) * 2 * Math.PI * 440);
    const out = downsampleTo24kMonoPcm16(input, 48000);
    expect(out.length).toBe(480); // 20ms @ 24kHz
    expect(out).toBeInstanceOf(Int16Array);
  });

  it("passes through when already at 24000 Hz", () => {
    const input = new Float32Array([0, 0.5, -0.5, 1, -1]);
    const out = downsampleTo24kMonoPcm16(input, 24000);
    expect(out.length).toBe(5);
    expect(out[0]).toBe(0);
    expect(out[3]).toBe(32767);
    expect(out[4]).toBe(-32767);
  });

  it("returns empty for invalid or empty input", () => {
    expect(downsampleTo24kMonoPcm16(new Float32Array(0), 48000).length).toBe(0);
    expect(downsampleTo24kMonoPcm16(new Float32Array([0.1]), 0).length).toBe(0);
  });

  it("slices into whole 480-sample frames, dropping the remainder", () => {
    const samples = new Int16Array(480 * 3 + 7);
    const frames = sliceIntoFrames(samples);
    expect(frames).toHaveLength(3);
    expect(frames[0].length).toBe(480);
    expect(sliceIntoFrames(new Int16Array(100))).toHaveLength(0);
  });

  it("computes mean-absolute energy", () => {
    expect(frameEnergy(new Int16Array(0))).toBe(0);
    expect(frameEnergy(new Int16Array([100, -100, 100, -100]))).toBe(100);
  });

  describe("shouldSuppressInput (no-self-trigger)", () => {
    it("accepts when playback is inactive", () => {
      const d = shouldSuppressInput({ playbackActive: false, localSpeechDetected: false });
      expect(d.suppress).toBe(false);
      expect(d.reason).toBe("playback_inactive_accept");
    });
    it("suppresses self-trigger when JOI plays and no live speech", () => {
      const d = shouldSuppressInput({ playbackActive: true, localSpeechDetected: false });
      expect(d.suppress).toBe(true);
      expect(d.reason).toBe("self_trigger_suppressed");
    });
    it("accepts a live-speech barge-in while JOI plays", () => {
      const d = shouldSuppressInput({ playbackActive: true, localSpeechDetected: true });
      expect(d.suppress).toBe(false);
      expect(d.reason).toBe("live_speech_barge_in_accept");
    });
  });

  describe("evaluateCaptureGate", () => {
    it("push-to-talk sends only while held", () => {
      expect(evaluateCaptureGate({ mode: "push_to_talk", pttHeld: true, energy: 0, threshold: 600, playbackActive: false }).send).toBe(true);
      expect(evaluateCaptureGate({ mode: "push_to_talk", pttHeld: false, energy: 9999, threshold: 600, playbackActive: false }).send).toBe(false);
    });
    it("continuous sends only above threshold when idle", () => {
      expect(evaluateCaptureGate({ mode: "continuous", pttHeld: false, energy: 700, threshold: 600, playbackActive: false }).reason).toBe("continuous_above_threshold");
      expect(evaluateCaptureGate({ mode: "continuous", pttHeld: false, energy: 100, threshold: 600, playbackActive: false }).reason).toBe("continuous_below_threshold");
    });
    it("continuous suppresses self-trigger during playback below threshold", () => {
      const d = evaluateCaptureGate({ mode: "continuous", pttHeld: false, energy: 100, threshold: 600, playbackActive: true });
      expect(d.send).toBe(false);
      expect(d.reason).toBe("self_trigger_suppressed");
    });
  });
});
