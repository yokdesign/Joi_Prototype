/**
 * DEC-133 / Doc 211 — Continuous VAD onset pre-roll buffer (pure helpers).
 *
 * The server VAD requires `minSpeechMsToStart` of above-threshold audio before
 * it emits `speech_started`; the frames consumed during that debounce window
 * (the first character / soft onset consonant) reach the turn controller but
 * are never pushed to ASR, so the leading character is clipped. These PURE
 * helpers back a per-session ring buffer in `turnController` that retains the
 * most recent pre-onset frames so they can be flushed into the turn on the
 * `speech_started` commit.
 *
 * Pure: no clock, no I/O, no audio decoding — they only count `frameMs` and
 * move `AudioFrame` references between arrays. Mirrors the governance style of
 * the existing pure helpers (e.g. `src/voice/*`).
 */

import type { AudioFrame } from "../types.js";

/** Default pre-roll window (Doc 211 §3.2). */
export const ONSET_PRE_ROLL_DEFAULT_MS = 400 as const;

/** Hard upper bound for the pre-roll window (DEC-133 §3.2: ≤500ms). */
export const ONSET_PRE_ROLL_MAX_MS = 500 as const;

/** Env switch: `JOI_ONSET_PREROLL_MS=0` disables pre-roll (legacy behavior). */
export const ONSET_PRE_ROLL_ENV = "JOI_ONSET_PREROLL_MS" as const;

/**
 * Clamp a requested pre-roll duration to the authorized range. Non-positive /
 * non-finite values disable pre-roll (0); values above the max are capped.
 */
export function clampOnsetPreRollMs(ms: number): number {
  if (!Number.isFinite(ms) || ms <= 0) return 0;
  return Math.min(ONSET_PRE_ROLL_MAX_MS, Math.floor(ms));
}

/**
 * Resolve the configured pre-roll window from the environment. Unset / empty /
 * non-numeric falls back to the 400ms default; otherwise clamp to [0, 500].
 */
export function resolveOnsetPreRollMs(
  env: Record<string, string | undefined> = process.env,
): number {
  const raw = env[ONSET_PRE_ROLL_ENV];
  if (raw === undefined || raw === "") return ONSET_PRE_ROLL_DEFAULT_MS;
  const n = Number(raw);
  if (!Number.isFinite(n)) return ONSET_PRE_ROLL_DEFAULT_MS;
  return clampOnsetPreRollMs(n);
}

/**
 * Append one pre-onset frame to the buffer and trim the OLDEST frames so the
 * retained audio stays within `preRollMs`. Mutates and returns `buffer`.
 *
 * - `preRollMs <= 0`: pre-roll disabled — the buffer is emptied and stays empty.
 * - Otherwise: keep the most-recent suffix whose total `frameMs` covers up to
 *   `preRollMs` (bounded by one extra frame), always retaining ≥1 frame.
 */
export function appendOnsetPreRollFrame(
  buffer: AudioFrame[],
  frame: AudioFrame,
  preRollMs: number,
): AudioFrame[] {
  if (preRollMs <= 0) {
    if (buffer.length) buffer.length = 0;
    return buffer;
  }
  buffer.push(frame);
  let total = 0;
  for (const f of buffer) total += f.frameMs;
  // Drop the oldest while the buffer would still cover preRollMs without it.
  while (buffer.length > 1 && total - buffer[0].frameMs >= preRollMs) {
    total -= buffer[0].frameMs;
    buffer.shift();
  }
  return buffer;
}
