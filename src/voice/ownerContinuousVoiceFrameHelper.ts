/**
 * Owner Continuous Voice (v0) — pure frame helpers (dev-only).
 *
 * Authorized by DEC-128 (Docs/180), planned by Docs/181. These are PURE
 * functions used by the dev-only browser live-mic experience and mirrored by
 * the browser module `public/debug-console-owner-continuous-voice.js`. They:
 *
 *   - downsample browser mic audio (Float32 PCM in [-1, 1], any input rate) to
 *     24000 Hz mono Int16 PCM to match the SenseVoice ASR provider's configured
 *     sample rate (`DEFAULT_SAMPLE_RATE = 24000`);
 *   - slice the Int16 stream into fixed 20ms / 480-sample frames;
 *   - decide whether a captured frame should be suppressed (no-self-trigger)
 *     or sent (push-to-talk vs gated continuous mode).
 *
 * Governance invariants (DEC-128):
 * - This module is INERT: it processes no real audio by itself, performs no I/O,
 *   reaches no clock, enables no playback, and is not wired into the frozen
 *   runtime (`src/orchestrator/**`, `src/duplex/**`, `src/types.ts`,
 *   `src/providers/interfaces.ts`). It is pure decision/transform math only.
 * - It never enables production/default playback and sets no runtime flag.
 */

export const OWNER_CONTINUOUS_VOICE_FRAME_HELPER_VERSION =
  "owner-continuous-voice-frame-helper-v1" as const;

/** Target sample rate: matches SenseVoiceAsrProvider DEFAULT_SAMPLE_RATE. */
export const OWNER_CONTINUOUS_VOICE_TARGET_SAMPLE_RATE = 24000 as const;

/** Frame size in samples: 20ms @ 24000 Hz mono. */
export const OWNER_CONTINUOUS_VOICE_FRAME_SAMPLES = 480 as const;

export type OwnerContinuousVoiceCaptureMode = "push_to_talk" | "continuous";

function clampSample(value: number): number {
  if (value > 1) return 1;
  if (value < -1) return -1;
  return value;
}

function floatToInt16(value: number): number {
  const clamped = clampSample(value);
  // Symmetric scaling; round to nearest, then clamp to the Int16 range.
  const scaled = Math.round(clamped * 32767);
  if (scaled > 32767) return 32767;
  if (scaled < -32768) return -32768;
  return scaled;
}

/**
 * Downsample Float32 PCM (mono, samples in [-1, 1]) at `inputSampleRate` to
 * 24000 Hz mono Int16 PCM via linear interpolation. If the input is already at
 * the target rate, it is converted to Int16 directly (passthrough).
 */
export function downsampleTo24kMonoPcm16(
  input: Float32Array,
  inputSampleRate: number,
): Int16Array {
  const target = OWNER_CONTINUOUS_VOICE_TARGET_SAMPLE_RATE;
  if (!(inputSampleRate > 0) || input.length === 0) {
    return new Int16Array(0);
  }
  if (inputSampleRate === target) {
    const passthrough = new Int16Array(input.length);
    for (let i = 0; i < input.length; i++) {
      passthrough[i] = floatToInt16(input[i]);
    }
    return passthrough;
  }

  const ratio = inputSampleRate / target;
  const outLength = Math.max(0, Math.floor(input.length / ratio));
  const out = new Int16Array(outLength);
  for (let i = 0; i < outLength; i++) {
    const srcPos = i * ratio;
    const left = Math.floor(srcPos);
    const right = Math.min(left + 1, input.length - 1);
    const frac = srcPos - left;
    const sample = input[left] * (1 - frac) + input[right] * frac;
    out[i] = floatToInt16(sample);
  }
  return out;
}

/**
 * Slice an Int16 stream into fixed-size frames. Only whole frames are returned;
 * any trailing remainder shorter than `frameSize` is dropped (the caller is
 * expected to carry remainder across calls if needed).
 */
export function sliceIntoFrames(
  samples: Int16Array,
  frameSize: number = OWNER_CONTINUOUS_VOICE_FRAME_SAMPLES,
): Int16Array[] {
  if (frameSize <= 0 || samples.length < frameSize) return [];
  const frames: Int16Array[] = [];
  for (let off = 0; off + frameSize <= samples.length; off += frameSize) {
    frames.push(samples.subarray(off, off + frameSize));
  }
  return frames;
}

/** Mean absolute amplitude (0..32768) of an Int16 frame; a cheap energy proxy. */
export function frameEnergy(frame: Int16Array): number {
  if (frame.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < frame.length; i++) {
    sum += Math.abs(frame[i]);
  }
  return sum / frame.length;
}

export interface SuppressInputDecision {
  readonly suppress: boolean;
  readonly reason:
    | "playback_inactive_accept"
    | "self_trigger_suppressed"
    | "live_speech_barge_in_accept";
}

/**
 * No-self-trigger decision: while JOI playback is active, suppress local input
 * UNLESS sustained live speech is detected (treated as a barge-in). When
 * playback is inactive, input is always accepted.
 */
export function shouldSuppressInput(args: {
  playbackActive: boolean;
  localSpeechDetected: boolean;
}): SuppressInputDecision {
  if (!args.playbackActive) {
    return { suppress: false, reason: "playback_inactive_accept" };
  }
  if (args.localSpeechDetected) {
    return { suppress: false, reason: "live_speech_barge_in_accept" };
  }
  return { suppress: true, reason: "self_trigger_suppressed" };
}

export interface ContinuousGateDecision {
  readonly send: boolean;
  readonly reason:
    | "push_to_talk_held"
    | "push_to_talk_released"
    | "continuous_above_threshold"
    | "continuous_below_threshold"
    | "self_trigger_suppressed";
}

/**
 * Combined capture gate. In push-to-talk mode, frames are sent only while the
 * button is held. In continuous mode, frames are sent only when energy exceeds
 * the threshold (local VAD gate to prevent runaway streaming) AND not suppressed
 * by the no-self-trigger guard.
 */
export function evaluateCaptureGate(args: {
  mode: OwnerContinuousVoiceCaptureMode;
  pttHeld: boolean;
  energy: number;
  threshold: number;
  playbackActive: boolean;
}): ContinuousGateDecision {
  if (args.mode === "push_to_talk") {
    return args.pttHeld
      ? { send: true, reason: "push_to_talk_held" }
      : { send: false, reason: "push_to_talk_released" };
  }
  const aboveThreshold = args.energy >= args.threshold;
  const suppression = shouldSuppressInput({
    playbackActive: args.playbackActive,
    localSpeechDetected: aboveThreshold,
  });
  if (suppression.suppress) {
    return { send: false, reason: "self_trigger_suppressed" };
  }
  return aboveThreshold
    ? { send: true, reason: "continuous_above_threshold" }
    : { send: false, reason: "continuous_below_threshold" };
}

/** The dev-only getUserMedia AEC constraints required by DEC-128. */
export function ownerContinuousVoiceAudioConstraints(): {
  audio: {
    echoCancellation: true;
    noiseSuppression: true;
    autoGainControl: true;
    channelCount: 1;
  };
} {
  return {
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      channelCount: 1,
    },
  };
}
