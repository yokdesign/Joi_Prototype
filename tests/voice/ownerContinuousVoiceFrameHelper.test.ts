import { describe, expect, it } from "vitest";
import {
  OWNER_CONTINUOUS_VOICE_BARGE_IN_COOLDOWN_MS,
  OWNER_CONTINUOUS_VOICE_BARGE_IN_REQUIRED_FRAMES,
  OWNER_CONTINUOUS_VOICE_FRAME_HELPER_VERSION,
  OWNER_CONTINUOUS_VOICE_FRAME_SAMPLES,
  OWNER_CONTINUOUS_VOICE_PLAYBACK_BARGE_IN_ENERGY_MULTIPLIER,
  OWNER_CONTINUOUS_VOICE_PLAYBACK_BARGE_IN_FRAMES_TO_COMMIT,
  OWNER_CONTINUOUS_VOICE_PLAYBACK_BARGE_IN_GRACE_MS,
  OWNER_CONTINUOUS_VOICE_TARGET_SAMPLE_RATE,
  downsampleTo24kMonoPcm16,
  evaluateCaptureGate,
  evaluateEchoAwareBargeIn,
  evaluateLiveBargeIn,
  evaluateMinContentGate,
  evaluatePlaybackTurnGuard,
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

  describe("evaluateLiveBargeIn (live barge-in fix, Sub-WP 2)", () => {
    it("exposes a small debounce window", () => {
      expect(OWNER_CONTINUOUS_VOICE_BARGE_IN_REQUIRED_FRAMES).toBe(3);
    });

    it("is idle (no barge-in) when playback is inactive", () => {
      const d = evaluateLiveBargeIn({ playbackActive: false, energy: 9999, threshold: 600, consecutiveAbove: 5 });
      expect(d.state).toBe("idle");
      expect(d.commit).toBe(false);
      expect(d.consecutiveAbove).toBe(0);
    });

    it("does NOT fully disable detection during playback (sustained speech commits)", () => {
      // playback active + strong speech across the debounce window -> commit
      let run = 0;
      let committed = false;
      for (let i = 0; i < 3; i++) {
        const d = evaluateLiveBargeIn({ playbackActive: true, energy: 5000, threshold: 600, consecutiveAbove: run });
        run = d.consecutiveAbove;
        if (d.commit) committed = true;
      }
      expect(committed).toBe(true);
    });

    it("suppresses silence / low-energy bleed during playback (no fake turn)", () => {
      const d = evaluateLiveBargeIn({ playbackActive: true, energy: 100, threshold: 600, consecutiveAbove: 2 });
      expect(d.state).toBe("suppressed");
      expect(d.commit).toBe(false);
      expect(d.consecutiveAbove).toBe(0); // run reset
    });

    it("first above-threshold frame during playback is a candidate, not a commit", () => {
      const d = evaluateLiveBargeIn({ playbackActive: true, energy: 5000, threshold: 600, consecutiveAbove: 0 });
      expect(d.state).toBe("candidate");
      expect(d.commit).toBe(false);
      expect(d.consecutiveAbove).toBe(1);
    });

    it("commits exactly when consecutive frames reach the required count", () => {
      const d2 = evaluateLiveBargeIn({ playbackActive: true, energy: 5000, threshold: 600, consecutiveAbove: 1 });
      expect(d2.commit).toBe(false); // -> 2
      const d3 = evaluateLiveBargeIn({ playbackActive: true, energy: 5000, threshold: 600, consecutiveAbove: 2 });
      expect(d3.commit).toBe(true); // -> 3 == required
      expect(d3.state).toBe("commit");
    });

    it("a single transient bleed frame between silence does not commit", () => {
      // one loud frame, then silence resets the run -> never reaches required
      let run = 0;
      const a = evaluateLiveBargeIn({ playbackActive: true, energy: 5000, threshold: 600, consecutiveAbove: run });
      run = a.consecutiveAbove; // 1
      const b = evaluateLiveBargeIn({ playbackActive: true, energy: 50, threshold: 600, consecutiveAbove: run });
      run = b.consecutiveAbove; // reset 0
      const c = evaluateLiveBargeIn({ playbackActive: true, energy: 5000, threshold: 600, consecutiveAbove: run });
      expect(c.commit).toBe(false); // only 1 again
    });

    it("respects a custom required-consecutive count", () => {
      const d = evaluateLiveBargeIn({ playbackActive: true, energy: 5000, threshold: 600, consecutiveAbove: 0, requiredConsecutive: 1 });
      expect(d.commit).toBe(true);
    });
  });

  describe("evaluateEchoAwareBargeIn (false barge-in fix, D)", () => {
    const base = {
      baseThreshold: 600,
      msSincePlaybackStart: 2000, // past grace by default
      msSinceLastCommit: null as number | null,
    };

    it("exposes the echo-aware guard constants", () => {
      expect(OWNER_CONTINUOUS_VOICE_PLAYBACK_BARGE_IN_GRACE_MS).toBe(1000);
      expect(OWNER_CONTINUOUS_VOICE_PLAYBACK_BARGE_IN_FRAMES_TO_COMMIT).toBe(6);
      expect(OWNER_CONTINUOUS_VOICE_PLAYBACK_BARGE_IN_ENERGY_MULTIPLIER).toBe(2);
      expect(OWNER_CONTINUOUS_VOICE_BARGE_IN_COOLDOWN_MS).toBe(800);
    });

    it("is idle when playback is inactive", () => {
      const d = evaluateEchoAwareBargeIn({
        ...base,
        playbackActive: false,
        energy: 9999,
        consecutiveAbove: 5,
      });
      expect(d.state).toBe("idle");
      expect(d.commit).toBe(false);
    });

    it("suppresses any barge-in during the grace window at playback onset", () => {
      const d = evaluateEchoAwareBargeIn({
        ...base,
        playbackActive: true,
        energy: 9000, // loud, but within grace
        consecutiveAbove: 5,
        msSincePlaybackStart: 300,
      });
      expect(d.state).toBe("grace");
      expect(d.commit).toBe(false);
      expect(d.consecutiveAbove).toBe(0);
      expect(d.suppressedFalseBarge).toBe(true); // above base => observable
    });

    it("uses an echo-aware threshold = base * multiplier; bleed above base but below it never commits", () => {
      let run = 0;
      let committed = false;
      for (let i = 0; i < 20; i++) {
        const d = evaluateEchoAwareBargeIn({
          ...base,
          playbackActive: true,
          energy: 900, // > base 600, < 1200 (echo-aware threshold)
          consecutiveAbove: run,
        });
        run = d.consecutiveAbove;
        if (d.commit) committed = true;
        expect(d.effectiveThreshold).toBe(1200);
        expect(d.reason).toBe("below_playback_threshold");
        expect(d.suppressedFalseBarge).toBe(true);
      }
      expect(committed).toBe(false);
    });

    it("a single spike does not commit (frames-to-commit not reached)", () => {
      const d = evaluateEchoAwareBargeIn({
        ...base,
        playbackActive: true,
        energy: 9000,
        consecutiveAbove: 0,
      });
      expect(d.state).toBe("candidate");
      expect(d.commit).toBe(false);
      expect(d.consecutiveAbove).toBe(1);
    });

    it("sustained loud Owner speech commits at the frames-to-commit count", () => {
      let run = 0;
      let committed = false;
      for (let i = 0; i < 6; i++) {
        const d = evaluateEchoAwareBargeIn({
          ...base,
          playbackActive: true,
          energy: 9000,
          consecutiveAbove: run,
        });
        run = d.consecutiveAbove;
        if (d.commit) committed = true;
      }
      expect(committed).toBe(true);
    });

    it("blocks a re-commit during the post-commit cooldown", () => {
      const d = evaluateEchoAwareBargeIn({
        ...base,
        playbackActive: true,
        energy: 9000,
        consecutiveAbove: 5,
        msSinceLastCommit: 200, // < 800ms cooldown
      });
      expect(d.state).toBe("cooldown");
      expect(d.commit).toBe(false);
      expect(d.consecutiveAbove).toBe(0);
    });

    it("honors a custom playback threshold override and custom frames-to-commit", () => {
      const below = evaluateEchoAwareBargeIn({
        ...base,
        playbackActive: true,
        energy: 4000,
        consecutiveAbove: 0,
        playbackThresholdOverride: 8000,
      });
      expect(below.effectiveThreshold).toBe(8000);
      expect(below.reason).toBe("below_playback_threshold");

      const commit = evaluateEchoAwareBargeIn({
        ...base,
        playbackActive: true,
        energy: 9000,
        consecutiveAbove: 0,
        framesToCommit: 1,
      });
      expect(commit.commit).toBe(true);
    });
  });

  describe("evaluatePlaybackTurnGuard (active voice-turn / generation guard, B)", () => {
    it("discards a stale OLDER turn (candidate generation < active)", () => {
      const d = evaluatePlaybackTurnGuard({ candidateGeneration: 1, activeGeneration: 3, playingGeneration: null });
      expect(d.allow).toBe(false);
      expect(d.reason).toBe("stale_turn_discarded");
      expect(d.supersededGeneration).toBeNull();
    });

    it("accepts the current active turn", () => {
      const d = evaluatePlaybackTurnGuard({ candidateGeneration: 3, activeGeneration: 3, playingGeneration: null });
      expect(d.allow).toBe(true);
      expect(d.reason).toBe("active_turn_accept");
      expect(d.supersededGeneration).toBeNull();
    });

    it("supersedes an OLDER still-playing generation (never silent preemption)", () => {
      const d = evaluatePlaybackTurnGuard({ candidateGeneration: 4, activeGeneration: 4, playingGeneration: 3 });
      expect(d.allow).toBe(true);
      expect(d.reason).toBe("active_turn_accept");
      expect(d.supersededGeneration).toBe(3);
    });

    it("does not supersede when the same generation is already playing", () => {
      const d = evaluatePlaybackTurnGuard({ candidateGeneration: 3, activeGeneration: 3, playingGeneration: 3 });
      expect(d.allow).toBe(true);
      expect(d.supersededGeneration).toBeNull();
    });

    it("a stale turn is discarded even if something older is playing (no supersede)", () => {
      const d = evaluatePlaybackTurnGuard({ candidateGeneration: 2, activeGeneration: 5, playingGeneration: 1 });
      expect(d.allow).toBe(false);
      expect(d.supersededGeneration).toBeNull();
    });
  });

  describe("evaluateMinContentGate (minimum content gate, C)", () => {
    it("suppresses empty / whitespace-only input", () => {
      expect(evaluateMinContentGate("").reason).toBe("empty");
      expect(evaluateMinContentGate("   ").reason).toBe("empty");
      expect(evaluateMinContentGate("").suppress).toBe(true);
    });

    it("suppresses pure punctuation (。, fullwidth, ascii)", () => {
      expect(evaluateMinContentGate("。").reason).toBe("punctuation_only");
      expect(evaluateMinContentGate("，。！？").suppress).toBe(true);
      expect(evaluateMinContentGate("...").suppress).toBe(true);
      expect(evaluateMinContentGate("、").suppress).toBe(true);
    });

    it("suppresses a single non-lexical filler (嗯。 -> 嗯)", () => {
      expect(evaluateMinContentGate("嗯。").reason).toBe("filler_only");
      expect(evaluateMinContentGate("嗯").suppress).toBe(true);
      expect(evaluateMinContentGate(" 呃 ").suppress).toBe(true);
      expect(evaluateMinContentGate("um").suppress).toBe(true);
      expect(evaluateMinContentGate("Hmm.").suppress).toBe(true);
    });

    it("does NOT suppress real short commands", () => {
      for (const phrase of ["在吗", "等一下", "继续", "讲故事", "你好", "在吗？"]) {
        const d = evaluateMinContentGate(phrase);
        expect(d.suppress, `should accept "${phrase}"`).toBe(false);
        expect(d.reason).toBe("accept");
      }
    });

    it("does NOT suppress meaningful single words or repeated fillers", () => {
      expect(evaluateMinContentGate("好").suppress).toBe(false);
      expect(evaluateMinContentGate("停").suppress).toBe(false);
      expect(evaluateMinContentGate("对").suppress).toBe(false);
      // two-char acknowledgement is not in the single-filler set
      expect(evaluateMinContentGate("嗯嗯").suppress).toBe(false);
    });

    it("tolerates non-string input", () => {
      expect(evaluateMinContentGate(undefined as unknown as string).suppress).toBe(true);
      expect(evaluateMinContentGate(null as unknown as string).reason).toBe("empty");
    });
  });
});
