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

/**
 * Required consecutive above-threshold frames before a live barge-in commits.
 * A short debounce (~3 frames @ 20ms ≈ 60ms) avoids committing on transient
 * playback bleed that survives browser AEC.
 */
export const OWNER_CONTINUOUS_VOICE_BARGE_IN_REQUIRED_FRAMES = 3 as const;

export interface LiveBargeInDecision {
  readonly state: "idle" | "armed" | "candidate" | "commit" | "suppressed";
  /** Running count of consecutive above-threshold frames after this frame. */
  readonly consecutiveAbove: number;
  /** True only on the frame that crosses the debounce threshold. */
  readonly commit: boolean;
}

/**
 * Live barge-in decision for a single frame WHILE JOI playback is active.
 *
 * Critical invariant (the whole point of the fix): no-self-trigger must NOT
 * mean "mute all mic input during playback". Capture keeps running; this
 * function decides whether the current frame is silence/bleed (suppressed) or
 * sustained Owner speech (candidate → commit). When playback is inactive it is
 * idle (no barge-in), and the caller's normal capture gate applies instead.
 *
 * `consecutiveAbove` is the running count BEFORE this frame; the returned
 * `consecutiveAbove` is the updated count the caller should carry forward.
 */
export function evaluateLiveBargeIn(args: {
  playbackActive: boolean;
  energy: number;
  threshold: number;
  consecutiveAbove: number;
  requiredConsecutive?: number;
}): LiveBargeInDecision {
  const required =
    args.requiredConsecutive ?? OWNER_CONTINUOUS_VOICE_BARGE_IN_REQUIRED_FRAMES;
  if (!args.playbackActive) {
    return { state: "idle", consecutiveAbove: 0, commit: false };
  }
  const above = args.energy >= args.threshold;
  if (!above) {
    // Silence / low-energy (incl. residual playback bleed) during playback is
    // suppressed and resets the run — it never starts a fake user turn.
    return { state: "suppressed", consecutiveAbove: 0, commit: false };
  }
  const next = args.consecutiveAbove + 1;
  if (next >= required) {
    return { state: "commit", consecutiveAbove: next, commit: true };
  }
  return { state: "candidate", consecutiveAbove: next, commit: false };
}

/**
 * Echo-aware live barge-in (DEC-128/130 dev-client surface,
 * WP-VOICE-OWNER-CONTINUOUS-FALSE-BARGE-IN-AND-LATENCY-MARKER-FIX, "D").
 *
 * The plain `evaluateLiveBargeIn` above commits a barge-in on `requiredFrames`
 * (3 @ 20ms ≈ 60ms) above the SAME energy threshold used for normal speech.
 * Real-session evidence (owner log, all 3 playbacks ending `owner_live_barge_in`
 * with `barge_in_candidate` energy 600–1267 while playback was active) showed
 * residual playback bleed surviving browser AEC repeatedly crossed that low bar,
 * so JOI interrupted ITSELF and never finished a sentence.
 *
 * This stricter, echo-aware variant adds four guards while PRESERVING a genuine
 * Owner barge-in (sustained loud speech still commits):
 *  1. grace period — for `graceMs` after playback starts (bleed is strongest at
 *     onset) no commit is allowed;
 *  2. echo-aware threshold — during playback the commit threshold is the higher
 *     of `playbackThresholdOverride` or `baseThreshold * energyMultiplier`, so
 *     ordinary bleed below it never accumulates;
 *  3. frames-to-commit — `framesToCommit` (6 @ 20ms ≈ 120ms) sustained frames are
 *     required, so a single spike cannot commit;
 *  4. cooldown — for `cooldownMs` after the last commit, re-commit is blocked.
 *
 * PURE: the caller passes elapsed-time deltas (this module never reads a clock).
 * `suppressedFalseBarge` is true when a frame WAS above the base speech threshold
 * but the guard deliberately declined to commit — the observable "false barge-in
 * suppressed" signal the caller logs.
 */
export const OWNER_CONTINUOUS_VOICE_PLAYBACK_BARGE_IN_GRACE_MS = 1000 as const;
export const OWNER_CONTINUOUS_VOICE_PLAYBACK_BARGE_IN_FRAMES_TO_COMMIT =
  6 as const;
export const OWNER_CONTINUOUS_VOICE_PLAYBACK_BARGE_IN_ENERGY_MULTIPLIER =
  2 as const;
export const OWNER_CONTINUOUS_VOICE_BARGE_IN_COOLDOWN_MS = 800 as const;

export interface EchoAwareBargeInDecision {
  readonly state:
    | "idle"
    | "grace"
    | "cooldown"
    | "below_playback_threshold"
    | "candidate"
    | "commit";
  readonly commit: boolean;
  /** Running count of consecutive above-(playback)-threshold frames. */
  readonly consecutiveAbove: number;
  /** The effective (echo-aware) threshold used for this decision. */
  readonly effectiveThreshold: number;
  readonly reason:
    | "playback_inactive"
    | "grace_period"
    | "cooldown"
    | "below_playback_threshold"
    | "accumulating"
    | "commit";
  /**
   * True when the frame was above the BASE speech threshold but the guard chose
   * not to commit (grace / cooldown / below the higher playback threshold). The
   * caller records this as `false_barge_in_suppressed` for observability.
   */
  readonly suppressedFalseBarge: boolean;
}

export function evaluateEchoAwareBargeIn(args: {
  playbackActive: boolean;
  energy: number;
  baseThreshold: number;
  consecutiveAbove: number;
  msSincePlaybackStart: number | null;
  msSinceLastCommit: number | null;
  graceMs?: number;
  cooldownMs?: number;
  framesToCommit?: number;
  energyMultiplier?: number;
  playbackThresholdOverride?: number;
}): EchoAwareBargeInDecision {
  const graceMs =
    args.graceMs ?? OWNER_CONTINUOUS_VOICE_PLAYBACK_BARGE_IN_GRACE_MS;
  const cooldownMs =
    args.cooldownMs ?? OWNER_CONTINUOUS_VOICE_BARGE_IN_COOLDOWN_MS;
  const framesToCommit =
    args.framesToCommit ??
    OWNER_CONTINUOUS_VOICE_PLAYBACK_BARGE_IN_FRAMES_TO_COMMIT;
  const multiplier =
    args.energyMultiplier ??
    OWNER_CONTINUOUS_VOICE_PLAYBACK_BARGE_IN_ENERGY_MULTIPLIER;
  const effectiveThreshold =
    typeof args.playbackThresholdOverride === "number" &&
    args.playbackThresholdOverride > 0
      ? args.playbackThresholdOverride
      : args.baseThreshold * multiplier;

  if (!args.playbackActive) {
    return {
      state: "idle",
      commit: false,
      consecutiveAbove: 0,
      effectiveThreshold,
      reason: "playback_inactive",
      suppressedFalseBarge: false,
    };
  }

  const aboveBase = args.energy >= args.baseThreshold;

  // 1. Grace period right after playback onset — bleed is strongest here.
  if (
    typeof args.msSincePlaybackStart === "number" &&
    args.msSincePlaybackStart < graceMs
  ) {
    return {
      state: "grace",
      commit: false,
      consecutiveAbove: 0,
      effectiveThreshold,
      reason: "grace_period",
      suppressedFalseBarge: aboveBase,
    };
  }

  // 4. Cooldown after a recent commit — avoid repeated re-triggers.
  if (
    typeof args.msSinceLastCommit === "number" &&
    args.msSinceLastCommit < cooldownMs
  ) {
    return {
      state: "cooldown",
      commit: false,
      consecutiveAbove: 0,
      effectiveThreshold,
      reason: "cooldown",
      suppressedFalseBarge: aboveBase,
    };
  }

  // 2. Echo-aware threshold — below the higher bar resets the run; if it was
  //    above the base speech threshold it is a suppressed false-barge candidate.
  if (args.energy < effectiveThreshold) {
    return {
      state: "below_playback_threshold",
      commit: false,
      consecutiveAbove: 0,
      effectiveThreshold,
      reason: "below_playback_threshold",
      suppressedFalseBarge: aboveBase,
    };
  }

  // 3. Frames-to-commit — sustained evidence required; a single spike cannot.
  const next = args.consecutiveAbove + 1;
  if (next >= framesToCommit) {
    return {
      state: "commit",
      commit: true,
      consecutiveAbove: next,
      effectiveThreshold,
      reason: "commit",
      suppressedFalseBarge: false,
    };
  }
  return {
    state: "candidate",
    commit: false,
    consecutiveAbove: next,
    effectiveThreshold,
    reason: "accumulating",
    suppressedFalseBarge: false,
  };
}

/**
 * Active voice-turn / generation playback guard (DEC-128/130 dev-client surface).
 *
 * The Owner Continuous Voice dev console plays each turn's TTS artifact in the
 * shared `#turnAudio` element after `turn_finished`. Artifact lookup is async
 * (an HTTP HEAD probe), so a slow OLD-turn download can resolve AFTER a newer
 * turn has already started — silently setting `audio.src` over the newer turn
 * (stale playback) or letting a brand-new turn preempt a still-playing older
 * turn with no observable record. This PURE guard decides, for a delayed
 * playback action carrying the generation it was scheduled under, whether it may
 * proceed and whether it supersedes an older still-playing generation.
 *
 * Generations are a monotonic client-side counter: each new `turn_finished`
 * bumps the active generation. `candidateGeneration < activeGeneration` means a
 * newer turn has arrived → the candidate is stale and must be discarded.
 */
export interface PlaybackTurnGuardDecision {
  readonly allow: boolean;
  readonly reason: "active_turn_accept" | "stale_turn_discarded";
  /**
   * When `allow` is true and an OLDER generation is still playing, this is that
   * older generation — the caller must stop it OBSERVABLY (reason
   * `newer_turn_superseded`) before setting the new src (never silently). Null
   * when nothing older is playing.
   */
  readonly supersededGeneration: number | null;
}

export function evaluatePlaybackTurnGuard(args: {
  candidateGeneration: number;
  activeGeneration: number;
  playingGeneration: number | null;
}): PlaybackTurnGuardDecision {
  if (args.candidateGeneration < args.activeGeneration) {
    return {
      allow: false,
      reason: "stale_turn_discarded",
      supersededGeneration: null,
    };
  }
  const superseded =
    typeof args.playingGeneration === "number" &&
    args.playingGeneration < args.candidateGeneration
      ? args.playingGeneration
      : null;
  return {
    allow: true,
    reason: "active_turn_accept",
    supersededGeneration: superseded,
  };
}

/**
 * Minimum-content gate (DEC-128/130 dev-client surface).
 *
 * Pure, transcript-text classifier used to stop trivial inputs — empty,
 * pure-punctuation (`。`), or a single non-lexical filler (`嗯。` → `嗯`) — from
 * driving a full spoken reply on the dev console. It deliberately does NOT
 * suppress real short commands (`在吗` / `等一下` / `继续` / `讲故事`) or short
 * meaningful single words, so the filler set is intentionally tiny.
 *
 * Governance: this gate is the CLIENT-side equivalent only. A true uplink gate
 * that prevents the server turn entirely would touch the frozen VAD / turn
 * lifecycle (→ a separate server DEC); within DEC-128/130 the dev client gates
 * the spoken reply (and records `min_content_suppressed`) instead.
 */
export const OWNER_CONTINUOUS_VOICE_MIN_CONTENT_FILLERS: readonly string[] = [
  "嗯",
  "呃",
  "唔",
  "额",
  "uh",
  "um",
  "erm",
  "hmm",
  "mm",
  "mhm",
];

export interface MinContentGateDecision {
  readonly suppress: boolean;
  readonly reason: "empty" | "punctuation_only" | "filler_only" | "accept";
  /** The trimmed input. */
  readonly normalized: string;
  /** The input with all whitespace + punctuation removed (the "semantic core"). */
  readonly core: string;
}

/**
 * Strip whitespace and common CJK + ASCII punctuation, leaving only the
 * semantic core. Letters (CJK + Latin) and digits survive.
 */
function minContentCore(text: string): string {
  return text
    .replace(/\s+/g, "")
    .replace(
      // ASCII punctuation + the common CJK punctuation block + fullwidth forms.
      /[!-\/:-@\[-`{-~\u3000-\u303f\uff00-\uffef]/g,
      "",
    );
}

export function evaluateMinContentGate(rawText: unknown): MinContentGateDecision {
  const normalized = typeof rawText === "string" ? rawText.trim() : "";
  const core = minContentCore(normalized);
  if (normalized.length === 0) {
    return { suppress: true, reason: "empty", normalized, core };
  }
  if (core.length === 0) {
    return { suppress: true, reason: "punctuation_only", normalized, core };
  }
  const fillerSet = new Set(
    OWNER_CONTINUOUS_VOICE_MIN_CONTENT_FILLERS.map((f) => f.toLowerCase()),
  );
  if (fillerSet.has(core.toLowerCase())) {
    return { suppress: true, reason: "filler_only", normalized, core };
  }
  return { suppress: false, reason: "accept", normalized, core };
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
