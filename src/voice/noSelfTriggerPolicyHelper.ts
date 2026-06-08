/**
 * No-self-trigger policy helper (S5, DEC-117 follow-up
 * `WP-VOICE-S5-AEC-NO-SELF-TRIGGER-HELPER-DEC-AND-IMPLEMENT`).
 *
 * A PURE, INERT, metadata-only decision helper that answers a single narrow
 * question for a hypothetical future runtime audible smoke: given explicit
 * metadata about Joi's own playback window(s) and an ASR input signal, should
 * the input be treated as potential self-audio?
 *
 * Boundary (DEC-117 / DEC-084 / DEC-105):
 *  - NO real AEC, NO acoustic fingerprinting, NO DSP, NO audio bytes processed.
 *  - NO microphone access, NO I/O, NO timers, NO global singleton, NO randomness.
 *  - The decision is metadata/timing only (window start/end, source kind, ids,
 *    ASR segment timestamp, optional safety margins, AEC-trust + playback-enabled
 *    flags supplied by the caller).
 *  - This NEVER drops user input and NEVER enables runtime playback:
 *    every decision carries `runtime_enabled_remains_false: true`.
 *  - This is NOT wired into any runtime (no `DuplexOrchestrator`, no provider
 *    interface, no endpoint / WebSocket / public UI change). It is a library
 *    function only.
 *
 * Complements (does not replace) `noSelfTriggerPolicy.ts`
 * (`evaluateNoSelfTriggerPolicy`), which is the richer risk/echo policy. This
 * helper is the focused playback-window-overlap decision the DEC-117 readiness
 * gate described, with the explicit five-value vocabulary.
 */

export const NO_SELF_TRIGGER_HELPER_VERSION = "no-self-trigger-policy-helper-v1" as const;

/** Joi's own output channels that can produce self-audio. */
export type SelfAudioChannel = "main_voice" | "micro_response";

/** The kind of ASR/uplink input signal being judged. */
export type NoSelfTriggerInputKind =
  | "vad"
  | "asr_partial"
  | "asr_final"
  | "interruption_candidate";

/** Explicit five-value decision vocabulary (DEC-117). */
export type NoSelfTriggerHelperDecisionKind =
  | "allow"
  | "suppress_self_audio_window"
  | "uncertain"
  | "requires_aec"
  | "blocked_runtime_playback";

export type NoSelfTriggerHelperReason =
  | "runtime_playback_not_enabled"
  | "insufficient_input_metadata"
  | "insufficient_window_metadata"
  | "no_overlapping_self_audio_window"
  | "same_request_or_turn_as_active_playback"
  | "overlap_but_aec_trusted"
  | "input_within_active_self_audio_window"
  | "input_within_closed_self_audio_window"
  | "margin_band_overlap_requires_aec";

/**
 * A known self-audio playback window (Joi's own output). `end_ms === null`
 * means the window is still open / active (playback has not ended). All times
 * are caller-supplied monotonic-style milliseconds; this helper never reads a
 * clock.
 */
export interface SelfAudioPlaybackWindow {
  readonly channel: SelfAudioChannel;
  readonly source_kind: string;
  readonly request_id?: string | null;
  readonly turn_id?: string | null;
  readonly asset_id?: string | null;
  readonly start_ms: number;
  /** `null` => active / not yet ended. */
  readonly end_ms: number | null;
}

/** The ASR / uplink input segment to judge. */
export interface NoSelfTriggerInputSegment {
  readonly kind: NoSelfTriggerInputKind;
  /** Segment start timestamp (ms). */
  readonly start_ms: number;
  /** Segment end timestamp (ms); defaults to `start_ms` when omitted. */
  readonly end_ms?: number | null;
  readonly request_id?: string | null;
  readonly turn_id?: string | null;
}

/** Optional guard bands around each playback window (echo pre-roll / tail). */
export interface NoSelfTriggerSafetyMargins {
  readonly pre_roll_ms?: number;
  readonly post_roll_ms?: number;
}

export interface NoSelfTriggerHelperInput {
  readonly input: NoSelfTriggerInputSegment;
  readonly playback_windows: readonly SelfAudioPlaybackWindow[];
  readonly safety_margins?: NoSelfTriggerSafetyMargins;
  /**
   * Whether runtime audible playback is enabled. Defaults to `false` (inert).
   * When `false`, there is no authorized self-audio, so the helper returns
   * `blocked_runtime_playback` and makes no overlap judgement.
   */
  readonly runtime_playback_enabled?: boolean;
  /** Whether a trusted AEC is available to disambiguate overlap. Default false. */
  readonly aec_trusted?: boolean;
}

export interface MatchedSelfAudioWindow {
  readonly channel: SelfAudioChannel;
  readonly source_kind: string;
  readonly request_id: string | null;
  readonly turn_id: string | null;
  readonly asset_id: string | null;
  readonly start_ms: number;
  readonly end_ms: number | null;
  /** Overlap (ms) between the input segment and the margin-expanded window. */
  readonly overlap_ms: number;
  /** True when overlap touches the core window (not just the guard band). */
  readonly overlaps_core: boolean;
}

export interface NoSelfTriggerHelperDecision {
  readonly decision: NoSelfTriggerHelperDecisionKind;
  readonly reason: NoSelfTriggerHelperReason;
  readonly matched_window: MatchedSelfAudioWindow | null;
  readonly telemetry_labels: readonly string[];
  /** This helper never deletes user input. */
  readonly should_drop_input: false;
  /** This helper never enables runtime playback. */
  readonly runtime_enabled_remains_false: true;
  /** No audio bytes are processed. */
  readonly processes_audio: false;
  /** Pure function — no side effects. */
  readonly side_effect: "none";
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function nonNegative(value: unknown, fallback: number): number {
  return isFiniteNumber(value) && value >= 0 ? value : fallback;
}

function segmentEnd(input: NoSelfTriggerInputSegment): number {
  return isFiniteNumber(input.end_ms) ? Math.max(input.start_ms, input.end_ms) : input.start_ms;
}

function idsMatch(input: NoSelfTriggerInputSegment, window: SelfAudioPlaybackWindow): boolean {
  const reqMatch =
    typeof input.request_id === "string" &&
    input.request_id.length > 0 &&
    input.request_id === window.request_id;
  const turnMatch =
    typeof input.turn_id === "string" && input.turn_id.length > 0 && input.turn_id === window.turn_id;
  return reqMatch || turnMatch;
}

interface OverlapEval {
  readonly window: SelfAudioPlaybackWindow;
  readonly overlap_ms: number;
  readonly overlaps_core: boolean;
}

/**
 * Evaluate input/window overlap with margin-expanded bounds. Returns null when
 * the window has invalid metadata (cannot be judged).
 */
function evalOverlap(
  input: NoSelfTriggerInputSegment,
  window: SelfAudioPlaybackWindow,
  preRoll: number,
  postRoll: number,
): OverlapEval | null {
  if (!isFiniteNumber(window.start_ms)) {
    return null;
  }
  if (window.end_ms !== null && !isFiniteNumber(window.end_ms)) {
    return null;
  }
  const inStart = input.start_ms;
  const inEnd = segmentEnd(input);

  const coreStart = window.start_ms;
  const coreEnd = window.end_ms === null ? Number.POSITIVE_INFINITY : window.end_ms;
  const effStart = coreStart - preRoll;
  const effEnd = coreEnd === Number.POSITIVE_INFINITY ? Number.POSITIVE_INFINITY : coreEnd + postRoll;

  const overlapStart = Math.max(inStart, effStart);
  const overlapEnd = Math.min(inEnd, effEnd);
  const overlapMs = overlapEnd >= overlapStart ? overlapEnd - overlapStart : -1;
  if (overlapMs < 0) {
    return null;
  }
  const coreOverlap = Math.min(inEnd, coreEnd) >= Math.max(inStart, coreStart);
  return { window, overlap_ms: Number.isFinite(overlapMs) ? overlapMs : 0, overlaps_core: coreOverlap };
}

function toMatched(evalResult: OverlapEval): MatchedSelfAudioWindow {
  const { window } = evalResult;
  return {
    channel: window.channel,
    source_kind: window.source_kind,
    request_id: window.request_id ?? null,
    turn_id: window.turn_id ?? null,
    asset_id: window.asset_id ?? null,
    start_ms: window.start_ms,
    end_ms: window.end_ms,
    overlap_ms: evalResult.overlap_ms,
    overlaps_core: evalResult.overlaps_core,
  };
}

function decide(
  decision: NoSelfTriggerHelperDecisionKind,
  reason: NoSelfTriggerHelperReason,
  matched: MatchedSelfAudioWindow | null,
  extraLabels: readonly string[] = [],
): NoSelfTriggerHelperDecision {
  return {
    decision,
    reason,
    matched_window: matched,
    telemetry_labels: [
      NO_SELF_TRIGGER_HELPER_VERSION,
      "metadata_only",
      "no_audio_processing",
      "no_aec_dsp",
      "no_runtime_wiring",
      "should_drop_input_false",
      "runtime_enabled_remains_false",
      `decision:${decision}`,
      `reason:${reason}`,
      ...extraLabels,
    ],
    should_drop_input: false,
    runtime_enabled_remains_false: true,
    processes_audio: false,
    side_effect: "none",
  };
}

/**
 * Pure, inert metadata decision. Order of precedence:
 *  1. Invalid/missing input metadata        -> uncertain
 *  2. Runtime playback not enabled (default) -> blocked_runtime_playback
 *  3. No window with valid metadata          -> uncertain (only if windows were
 *     supplied but all invalid) else allow
 *  4. No overlapping window                  -> allow
 *  5. Same request/turn id as the window     -> suppress_self_audio_window
 *  6. Trusted AEC available                  -> allow
 *  7. Overlap touches the core window        -> suppress_self_audio_window
 *  8. Overlap only in the margin guard band  -> requires_aec
 */
export function evaluateNoSelfTriggerWindow(
  args: NoSelfTriggerHelperInput,
): NoSelfTriggerHelperDecision {
  const { input, playback_windows } = args;

  if (!input || !isFiniteNumber(input.start_ms)) {
    return decide("uncertain", "insufficient_input_metadata", null, ["missing_input_timestamp"]);
  }

  if (args.runtime_playback_enabled !== true) {
    return decide("blocked_runtime_playback", "runtime_playback_not_enabled", null, [
      "playback_default_off",
    ]);
  }

  const preRoll = nonNegative(args.safety_margins?.pre_roll_ms, 0);
  const postRoll = nonNegative(args.safety_margins?.post_roll_ms, 0);
  const windows = Array.isArray(playback_windows) ? playback_windows : [];

  if (windows.length === 0) {
    return decide("allow", "no_overlapping_self_audio_window", null, ["no_windows"]);
  }

  const overlaps: OverlapEval[] = [];
  let sawValidWindow = false;
  for (const w of windows) {
    const e = evalOverlap(input, w, preRoll, postRoll);
    if (e === null) {
      // Distinguish "no overlap" (valid window) from "invalid metadata".
      if (isFiniteNumber(w?.start_ms) && (w.end_ms === null || isFiniteNumber(w.end_ms))) {
        sawValidWindow = true; // valid window, simply no overlap
      }
      continue;
    }
    sawValidWindow = true;
    overlaps.push(e);
  }

  if (!sawValidWindow) {
    return decide("uncertain", "insufficient_window_metadata", null, ["all_windows_invalid"]);
  }

  if (overlaps.length === 0) {
    return decide("allow", "no_overlapping_self_audio_window", null);
  }

  // Pick the most-overlapping window deterministically; prefer core overlaps.
  overlaps.sort((a, b) => {
    if (a.overlaps_core !== b.overlaps_core) return a.overlaps_core ? -1 : 1;
    return b.overlap_ms - a.overlap_ms;
  });
  const best = overlaps[0];
  const matched = toMatched(best);

  if (idsMatch(input, best.window)) {
    return decide("suppress_self_audio_window", "same_request_or_turn_as_active_playback", matched, [
      `channel:${best.window.channel}`,
      "id_match",
    ]);
  }

  if (args.aec_trusted === true) {
    return decide("allow", "overlap_but_aec_trusted", matched, [
      `channel:${best.window.channel}`,
      "aec_trusted",
    ]);
  }

  if (best.overlaps_core) {
    const active = best.window.end_ms === null;
    return decide(
      "suppress_self_audio_window",
      active ? "input_within_active_self_audio_window" : "input_within_closed_self_audio_window",
      matched,
      [`channel:${best.window.channel}`, active ? "window_active" : "window_closed"],
    );
  }

  return decide("requires_aec", "margin_band_overlap_requires_aec", matched, [
    `channel:${best.window.channel}`,
    "guard_band_only",
  ]);
}
