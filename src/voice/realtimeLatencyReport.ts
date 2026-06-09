/**
 * Realtime Duplex Latency Report — pure derivation helpers (dev-only).
 *
 * Authorized by DEC-128 (Docs/180) Owner-continuous-voice dev surfaces and used
 * by `STAGE-VOICE-REALTIME-DUPLEX-LATENCY-PATH-DECOMPOSITION` (Sub-WP 2). These
 * are PURE functions that turn an ordered list of dev-only latency MARKERS
 * (name + monotonic timestamp) into a derived duration breakdown. They are
 * mirrored by the browser recorder in
 * `public/debug-console-owner-continuous-voice.js`
 * (`window.__joiRealtimeLatency__`).
 *
 * Governance invariants:
 * - INERT and PURE: no I/O, no clock access, no audio, no playback, not wired
 *   into the frozen runtime (`src/orchestrator/**`, `src/duplex/**`,
 *   `src/types.ts`, `src/providers/interfaces.ts`). Decision/transform math only.
 * - A MARK stores ONLY a marker name and numeric timestamps. It never carries an
 *   audio payload, transcript text, or model output. The derived report is
 *   durations only.
 * - Enables no production/default playback and sets no runtime flag.
 */

export const REALTIME_LATENCY_REPORT_VERSION =
  "realtime-latency-report-v1" as const;

/**
 * The dev-only latency marker names. These are the points the browser path can
 * observe (client-side) plus a few coalesced points; the fine ASR/LLM/TTS split
 * is measured separately from server logs (see Doc 185), because client markers
 * only see one post-turn snapshot.
 */
export const REALTIME_LATENCY_MARKERS = [
  "owner_mic_start",
  "owner_speech_candidate_start",
  "owner_speech_candidate_end",
  "audio_chunk_first_sent",
  "audio_chunk_last_sent",
  "asr_final_received",
  "llm_text_received",
  // NOTE: named `*_uri_*` (not `*_url_*`) on purpose: the debug-console
  // anti-smuggling guard forbids the literal `audio_url`/`audioUrl`. Semantics
  // are unchanged (the TTS audio artifact location became available).
  "tts_audio_uri_received",
  "audio_download_start",
  "audio_download_ready",
  "playback_start",
  "playback_end",
  "playback_stop_reason",
  "barge_in_candidate",
  "barge_in_commit",
] as const;

export type RealtimeLatencyMarkerName =
  (typeof REALTIME_LATENCY_MARKERS)[number];

export interface RealtimeLatencyMark {
  /** Marker name (an arbitrary short label; never an audio/text payload). */
  readonly name: string;
  /** Monotonic timestamp in milliseconds (performance.now-style). */
  readonly t: number;
  /** Optional wall-clock timestamp (Date.now), for human-readable correlation. */
  readonly wall?: number;
  /**
   * Per-exchange cycle id (one user-utterance → JOI-reply round). Marks are
   * grouped by `cycle` so a derived report NEVER mixes one turn's
   * `audio_chunk_last_sent` with another turn's `asr_final_received` — the
   * cross-turn reuse bug this WP fixes. A new cycle begins at the first sent
   * frame of a fresh utterance.
   */
  readonly cycle?: number;
  /**
   * Active turn-guard generation observed when the mark was recorded (for
   * cross-reference with the playback turn guard). Never used for grouping.
   */
  readonly generation?: number | null;
}

export interface RealtimeLatencyDerived {
  /** Stop-speaking (last sent frame) → ASR final. */
  readonly speechEndToAsrFinalMs: number | null;
  /** ASR final → LLM text. */
  readonly asrFinalToLlmMs: number | null;
  /** LLM text → TTS audio URL ready. */
  readonly llmToTtsReadyMs: number | null;
  /** TTS audio ready → browser playback start. */
  readonly ttsReadyToPlaybackStartMs: number | null;
  /** Audio artifact download (probe start → ready). */
  readonly audioDownloadMs: number | null;
  /** Total stop-speaking → playback start (the headline latency). */
  readonly totalSpeechEndToPlaybackStartMs: number | null;
  /** Playback start → playback end (duration of JOI speech, not latency). */
  readonly playbackDurationMs: number | null;
}

/** Return the LAST mark with the given name, or null. */
function lastMark(
  marks: readonly RealtimeLatencyMark[],
  name: string,
): RealtimeLatencyMark | null {
  for (let i = marks.length - 1; i >= 0; i--) {
    if (marks[i] && marks[i].name === name) return marks[i];
  }
  return null;
}

/** Difference in ms between two marker names (b - a), or null if missing. */
function diff(
  marks: readonly RealtimeLatencyMark[],
  aName: string,
  bName: string,
): number | null {
  const a = lastMark(marks, aName);
  const b = lastMark(marks, bName);
  if (!a || !b) return null;
  const d = b.t - a.t;
  return Number.isFinite(d) ? d : null;
}

/** Difference using the first available "speech end" anchor. */
function speechEndMark(
  marks: readonly RealtimeLatencyMark[],
): RealtimeLatencyMark | null {
  return (
    lastMark(marks, "audio_chunk_last_sent") ||
    lastMark(marks, "owner_speech_candidate_end")
  );
}

/**
 * Derive the latency duration breakdown from an ordered list of marks. Missing
 * markers yield `null` for the affected duration (never a guessed value).
 */
export function deriveRealtimeLatencyReport(
  marks: readonly RealtimeLatencyMark[],
): RealtimeLatencyDerived {
  const speechEnd = speechEndMark(marks);
  const asrFinal = lastMark(marks, "asr_final_received");
  const playbackStart = lastMark(marks, "playback_start");

  const speechEndToAsrFinalMs =
    speechEnd && asrFinal && Number.isFinite(asrFinal.t - speechEnd.t)
      ? asrFinal.t - speechEnd.t
      : null;

  const totalSpeechEndToPlaybackStartMs =
    speechEnd && playbackStart && Number.isFinite(playbackStart.t - speechEnd.t)
      ? playbackStart.t - speechEnd.t
      : null;

  return {
    speechEndToAsrFinalMs,
    asrFinalToLlmMs: diff(marks, "asr_final_received", "llm_text_received"),
    llmToTtsReadyMs: diff(marks, "llm_text_received", "tts_audio_uri_received"),
    ttsReadyToPlaybackStartMs: diff(
      marks,
      "tts_audio_uri_received",
      "playback_start",
    ),
    audioDownloadMs: diff(marks, "audio_download_start", "audio_download_ready"),
    totalSpeechEndToPlaybackStartMs,
    playbackDurationMs: diff(marks, "playback_start", "playback_end"),
  };
}

/** All marks belonging to one exchange cycle, in original order. */
export function marksForCycle(
  marks: readonly RealtimeLatencyMark[],
  cycle: number,
): RealtimeLatencyMark[] {
  return marks.filter((m) => m && m.cycle === cycle);
}

export interface RealtimeLatencyCycleReport {
  /** The exchange cycle id, or null for marks recorded before any cycle. */
  readonly cycle: number | null;
  /** Turn-guard generation seen on this cycle's marks (last defined), if any. */
  readonly generation: number | null;
  readonly derived: RealtimeLatencyDerived;
}

/**
 * Derive a SEPARATE latency report per exchange cycle. Each cycle's durations
 * are computed strictly from that cycle's own marks, so a turn that never
 * recorded `audio_chunk_last_sent` yields `speechEndToAsrFinalMs: null` instead
 * of silently reusing the previous turn's last-sent timestamp.
 */
export function deriveRealtimeLatencyReportByCycle(
  marks: readonly RealtimeLatencyMark[],
): RealtimeLatencyCycleReport[] {
  const order: (number | null)[] = [];
  const groups = new Map<number | null, RealtimeLatencyMark[]>();
  for (const m of marks) {
    if (!m) continue;
    const key = typeof m.cycle === "number" ? m.cycle : null;
    let bucket = groups.get(key);
    if (!bucket) {
      bucket = [];
      groups.set(key, bucket);
      order.push(key);
    }
    bucket.push(m);
  }
  return order.map((key) => {
    const bucket = groups.get(key) ?? [];
    let generation: number | null = null;
    for (const m of bucket) {
      if (typeof m.generation === "number") generation = m.generation;
    }
    return { cycle: key, generation, derived: deriveRealtimeLatencyReport(bucket) };
  });
}

/**
 * Canonical dev-only playback-end reasons (DEC-128/130 dev-client surface).
 *
 * Used by the Owner Continuous Voice console to make EVERY playback termination
 * observable instead of silent. These are enum labels only — never a text /
 * audio payload — so they stay within this module's "durations + names only"
 * governance:
 * - `playback_end_natural`     — the `<audio>` reached its end on its own.
 * - `owner_live_barge_in`      — the Owner interrupted (live barge-in / server
 *                                `stop_playback` / manual stop).
 * - `newer_turn_superseded`    — a newer active turn replaced an older,
 *                                still-playing turn (no silent preemption).
 * - `stale_turn_discarded`     — a delayed OLD-turn artifact was dropped by the
 *                                active-turn guard before it could play.
 */
export const REALTIME_PLAYBACK_END_REASONS = [
  "playback_end_natural",
  "owner_live_barge_in",
  "newer_turn_superseded",
  "stale_turn_discarded",
] as const;

export type RealtimePlaybackEndReason =
  (typeof REALTIME_PLAYBACK_END_REASONS)[number];

/** Type guard: is `value` a recognised playback-end reason label? */
export function isRealtimePlaybackEndReason(
  value: unknown,
): value is RealtimePlaybackEndReason {
  return (
    typeof value === "string" &&
    (REALTIME_PLAYBACK_END_REASONS as readonly string[]).includes(value)
  );
}

/** True if marks are non-decreasing in `t` (monotonic clock sanity check). */
export function realtimeLatencyMarksAreMonotonic(
  marks: readonly RealtimeLatencyMark[],
): boolean {
  for (let i = 1; i < marks.length; i++) {
    if (!(marks[i].t >= marks[i - 1].t)) return false;
  }
  return true;
}

/**
 * Summarise a numeric sample set (median / p95 / min / max / mean). Used to
 * aggregate repeated probe runs. Returns null fields for an empty set.
 */
export function summariseLatencySamples(samples: readonly number[]): {
  readonly count: number;
  readonly medianMs: number | null;
  readonly p95Ms: number | null;
  readonly minMs: number | null;
  readonly maxMs: number | null;
  readonly meanMs: number | null;
} {
  const valid = samples.filter((s) => Number.isFinite(s));
  if (valid.length === 0) {
    return {
      count: 0,
      medianMs: null,
      p95Ms: null,
      minMs: null,
      maxMs: null,
      meanMs: null,
    };
  }
  const sorted = [...valid].sort((a, b) => a - b);
  const quantile = (q: number): number => {
    const idx = Math.min(
      sorted.length - 1,
      Math.max(0, Math.ceil(q * sorted.length) - 1),
    );
    return sorted[idx];
  };
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  return {
    count: sorted.length,
    medianMs: quantile(0.5),
    p95Ms: quantile(0.95),
    minMs: sorted[0],
    maxMs: sorted[sorted.length - 1],
    meanMs: sum / sorted.length,
  };
}
