/**
 * Live-Mic PTT Capture-Integrity Baseline — pure report helpers (dev-only).
 *
 * Planned by Docs/194 for `STAGE-VOICE-OWNER-LIVE-MIC-CAPTURE-INTEGRITY-PTT-
 * BASELINE`. These are PURE functions used by the dev-only browser live-mic PTT
 * baseline panel and mirrored by the browser module
 * `public/debug-console-owner-continuous-voice.js`. They answer one lowest-level
 * question — "is the browser live-mic path sending clean, bounded, single-
 * instance, correctly-sampled audio into ASR?" — by deriving a capture-integrity
 * report from per-chunk METADATA only (sequence + timestamp + a light checksum +
 * energy). They NEVER touch raw audio payload.
 *
 * Governance invariants:
 * - INERT: no I/O, no clock, no audio payload, no playback. Not wired into the
 *   frozen runtime (`src/orchestrator/**`, `src/duplex/**`, `src/types.ts`,
 *   `src/providers/interfaces.ts`). Pure decision/derivation math only.
 * - Never enables production/default playback and sets no runtime flag.
 */

export const LIVE_MIC_CAPTURE_INTEGRITY_REPORT_VERSION =
  "live-mic-capture-integrity-report-v1" as const;

/** |PCM16 sample| at/above this is treated as clipping (near full-scale 32768). */
export const LIVE_MIC_CLIPPING_PCM16_THRESHOLD = 32000 as const;

/** Mean-abs frame energy (0..32768) below this counts the frame as silence. */
export const LIVE_MIC_SILENCE_ENERGY_THRESHOLD = 80 as const;

/**
 * A duplicate-frame suspect requires the frame energy to be at least this so two
 * identical SILENT frames (legitimately all-zero) are not flagged. Only repeated
 * non-trivial frames (a sign of double-instance uplink / a stuck buffer) count.
 */
export const LIVE_MIC_DUPLICATE_MIN_ENERGY = 120 as const;

/** Chunk count for a single PTT utterance above this is implausible (~80s @50/s). */
export const LIVE_MIC_EXTREME_CHUNK_COUNT = 4000 as const;

export interface LiveMicChunkMeta {
  /** Monotonic per-session sequence number (expected strictly increasing). */
  seq: number;
  /** Monotonic timestamp (ms) when the chunk was emitted to the uplink. */
  tMs: number;
  /** Lightweight order-sensitive checksum of the PCM16 frame (no audio payload). */
  checksum: number;
  /** Mean absolute amplitude of the frame (0..32768). */
  energy: number;
  /** Peak absolute amplitude of the frame (0..32768); optional. */
  peak?: number;
}

export interface LiveMicCaptureIntegrityReport {
  chunkCount: number;
  /** chunkCount / span seconds; null when the span is non-positive/unknown. */
  chunksPerSec: number | null;
  /** True when every chunk seq strictly increases (no reorder/replay). */
  seqMonotonic: boolean;
  /** Count of consecutive identical non-silent frames (double-uplink suspicion). */
  duplicateFrameSuspect: number;
  energy: { min: number; max: number; mean: number };
  clippingCount: number;
  /** silentFrames / chunkCount; null when there are no chunks. */
  silenceRatio: number | null;
  /** lastTMs - firstTMs; null when fewer than 2 chunks. */
  spanMs: number | null;
}

export interface DegenerateTextFlags {
  /** A single character repeated >= 4 times in a row (e.g. 我我我我). */
  repeatedCharRun: boolean;
  /** A short token (1-3 chars) repeated >= 4 times in a row (e.g. 在在在在). */
  repeatedTokenRun: boolean;
  /** >70% of the (trimmed) text is punctuation / symbols. */
  mostlyPunctuation: boolean;
  /** The trimmed text is empty. */
  emptyFinal: boolean;
}

/**
 * Lifecycle status of one PTT phrase attempt's ASR result.
 * - `awaiting`: the utterance was sent; no `text_final` received yet.
 * - `received`: a non-empty, non-degenerate transcript arrived.
 * - `empty`: a transcript arrived but was empty after trimming.
 * - `degenerate`: a transcript arrived but tripped a degenerate-text flag.
 * - `timeout`: no `text_final` arrived within the bounded wait window.
 */
export type AsrAttemptStatus =
  | "awaiting"
  | "received"
  | "empty"
  | "timeout"
  | "degenerate";

/**
 * Classify a resolved ASR transcript for one phrase attempt. PURE: the verdict
 * is derived only from the transcript + its degenerate flags (never suppressed).
 * `timeout`/`awaiting` are lifecycle states set by the caller, not here.
 */
export function classifyAsrAttemptStatus(
  asrText: string,
  flags?: DegenerateTextFlags,
): AsrAttemptStatus {
  const degenerate = flags ?? detectDegenerateText(asrText);
  if (degenerate.emptyFinal) return "empty";
  if (
    degenerate.repeatedCharRun ||
    degenerate.repeatedTokenRun ||
    degenerate.mostlyPunctuation
  ) {
    return "degenerate";
  }
  return "received";
}

/**
 * Lightweight order-sensitive FNV-1a-style checksum over PCM16 samples. Used to
 * detect duplicate/replayed frames. NOT a cryptographic hash and carries no
 * recoverable audio (it is a one-way digest of amplitudes).
 */
export function frameChecksum(frame: ArrayLike<number>): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < frame.length; i++) {
    const v = frame[i] | 0;
    h ^= v & 0xff;
    h = Math.imul(h, 16777619) >>> 0;
    h ^= (v >> 8) & 0xff;
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/**
 * Derive the capture-integrity report from an ordered list of per-chunk
 * metadata. Pure: no clock, no I/O, no audio payload.
 */
export function deriveLiveMicCaptureIntegrityReport(
  chunks: ReadonlyArray<LiveMicChunkMeta>,
  opts?: {
    silenceEnergyThreshold?: number;
    clippingThreshold?: number;
    duplicateMinEnergy?: number;
  },
): LiveMicCaptureIntegrityReport {
  const silenceThreshold = opts?.silenceEnergyThreshold ?? LIVE_MIC_SILENCE_ENERGY_THRESHOLD;
  const clippingThreshold = opts?.clippingThreshold ?? LIVE_MIC_CLIPPING_PCM16_THRESHOLD;
  const duplicateMinEnergy = opts?.duplicateMinEnergy ?? LIVE_MIC_DUPLICATE_MIN_ENERGY;

  const chunkCount = chunks.length;
  if (chunkCount === 0) {
    return {
      chunkCount: 0,
      chunksPerSec: null,
      seqMonotonic: true,
      duplicateFrameSuspect: 0,
      energy: { min: 0, max: 0, mean: 0 },
      clippingCount: 0,
      silenceRatio: null,
      spanMs: null,
    };
  }

  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  let silent = 0;
  let clipping = 0;
  let duplicates = 0;
  let monotonic = true;
  let prevSeq: number | null = null;
  let prevChecksum: number | null = null;

  for (let i = 0; i < chunkCount; i++) {
    const c = chunks[i];
    const energy = c.energy;
    if (energy < min) min = energy;
    if (energy > max) max = energy;
    sum += energy;
    if (energy < silenceThreshold) silent += 1;
    const peak = typeof c.peak === "number" ? c.peak : energy;
    if (peak >= clippingThreshold) clipping += 1;
    if (prevSeq !== null && !(c.seq > prevSeq)) monotonic = false;
    if (
      prevChecksum !== null &&
      c.checksum === prevChecksum &&
      energy >= duplicateMinEnergy
    ) {
      duplicates += 1;
    }
    prevSeq = c.seq;
    prevChecksum = c.checksum;
  }

  const firstT = chunks[0].tMs;
  const lastT = chunks[chunkCount - 1].tMs;
  const spanMs = chunkCount >= 2 ? lastT - firstT : null;
  const chunksPerSec = spanMs !== null && spanMs > 0
    ? (chunkCount - 1) / (spanMs / 1000)
    : null;

  return {
    chunkCount,
    chunksPerSec,
    seqMonotonic: monotonic,
    duplicateFrameSuspect: duplicates,
    energy: { min: min === Infinity ? 0 : min, max: max === -Infinity ? 0 : max, mean: sum / chunkCount },
    clippingCount: clipping,
    silenceRatio: silent / chunkCount,
    spanMs,
  };
}

/**
 * Classify an ASR transcript for degenerate output (repeated characters /
 * repeated tokens / mostly punctuation / empty). The flags are REPORTED, never
 * silently suppressed, so the Owner can see exactly what the capture produced.
 */
export function detectDegenerateText(text: string): DegenerateTextFlags {
  const raw = typeof text === "string" ? text : "";
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return {
      repeatedCharRun: false,
      repeatedTokenRun: false,
      mostlyPunctuation: false,
      emptyFinal: true,
    };
  }
  const noSpace = trimmed.replace(/\s+/g, "");
  // A single character repeated 4+ times in a row.
  const repeatedCharRun = /(.)\1{3,}/u.test(noSpace);
  // A 1-3 char token repeated 4+ times in a row (e.g. 在在在在 / 好的好的好的好的).
  const repeatedTokenRun = /(.{1,3}?)\1{3,}/u.test(noSpace);
  const core = noSpace.replace(
    /[!-\/:-@\[-`{-~\u3000-\u303f\uff00-\uffef]/g,
    "",
  );
  const mostlyPunctuation = noSpace.length > 0 && core.length / noSpace.length < 0.3;
  return {
    repeatedCharRun,
    repeatedTokenRun,
    mostlyPunctuation,
    emptyFinal: false,
  };
}
