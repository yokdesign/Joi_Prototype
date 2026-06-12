/**
 * DEC-132 / Doc 203 / Doc 213 R1-A — pushed-snapshot windowing (pure helpers).
 *
 * Proactively-pushed `debug_snapshot` payloads carry the WHOLE session and grow
 * without bound (events + per-turn viseme streams), so an aged session pushes
 * 100–200KB+ each (snapshotBytesRatio ≈ 0.98). These PURE helpers produce a
 * WINDOWED shallow copy for the PUSH path while the explicit-request path
 * (`getSnapshot`) keeps the FULL session. Emission content-length only — the
 * top-level field set and the WebSocket schema are unchanged (windowed arrays
 * are a content-length bound, formally adjudicated by DEC-132 as NOT a schema
 * change).
 *
 * Pure: no clock, no I/O, no audio. Shallow-clones the session and trims the
 * two unbounded growers — `events` (tail) and older per-turn runtime artifacts —
 * while preserving every top-level field and the `TurnRecord` shape.
 * `turns.length` is preserved (no turn dropped) so consumers that read
 * `turns[turns.length - 1]` or map over turns keep working.
 */

import type { SessionRecord, TurnRecord } from "../types.js";

/** Pushed snapshots keep at most this many trailing events (UI renders ≤30). */
export const SNAPSHOT_PUSH_MAX_EVENTS = 50 as const;

/** Pushed snapshots keep full per-turn detail only for the latest N turns. */
export const SNAPSHOT_PUSH_FULL_DETAIL_TURNS = 3 as const;

/** Older turn summaries keep bounded diagnostic text, not full runtime blobs. */
export const SNAPSHOT_PUSH_TURN_TEXT_PREVIEW_CHARS = 64 as const;

/** Env switch: `JOI_SNAPSHOT_PUSH_FULL=1` pushes the FULL session (comparison). */
export const SNAPSHOT_PUSH_FULL_ENV = "JOI_SNAPSHOT_PUSH_FULL" as const;

export interface WindowSessionOptions {
  maxEvents?: number;
  fullDetailTurns?: number;
}

/** Summarize an older turn for pushed snapshots without carrying runtime blobs. */
function textPreview(text: string | undefined): string {
  const value = typeof text === "string" ? text : "";
  return value.length > SNAPSHOT_PUSH_TURN_TEXT_PREVIEW_CHARS
    ? value.slice(0, SNAPSHOT_PUSH_TURN_TEXT_PREVIEW_CHARS)
    : value;
}

function summarizeTranscriptForPush(turn: TurnRecord): TurnRecord["transcript"] {
  const transcript = turn.transcript;
  const finalText = textPreview(transcript.text_final || turn.userText || transcript.text_partial);
  const partialText = transcript.text_final ? "" : textPreview(transcript.text_partial || turn.userText);
  return {
    ...transcript,
    text_final: finalText,
    text_partial: partialText,
  };
}

function summarizeMetricsForPush(turn: TurnRecord): TurnRecord["metrics"] {
  return {
    userSpeechStartAt: turn.metrics.userSpeechStartAt,
    userSpeechEndAt: turn.metrics.userSpeechEndAt,
    thinkingStartAt: turn.metrics.thinkingStartAt,
    firstTokenAt: turn.metrics.firstTokenAt,
    ttsFirstChunkAt: turn.metrics.ttsFirstChunkAt,
    interruptDetectedAt: turn.metrics.interruptDetectedAt,
    interruptHandledAt: turn.metrics.interruptHandledAt,
    turnFinishedAt: turn.metrics.turnFinishedAt,
  };
}

function summarizeTurnForPush(turn: TurnRecord): TurnRecord {
  return {
    turnId: turn.turnId,
    traceId: turn.traceId,
    status: turn.status,
    userText: textPreview(turn.userText || turn.transcript.text_final || turn.transcript.text_partial),
    assistantText: "",
    startedAt: turn.startedAt,
    finishedAt: turn.finishedAt,
    transcript: summarizeTranscriptForPush(turn),
    metrics: summarizeMetricsForPush(turn),
  };
}

/**
 * Produce a WINDOWED shallow copy of the session for a proactive push: keep the
 * last `maxEvents` events, keep full detail for the last `fullDetailTurns`
 * turns and summarize older turns. Top-level fields and
 * `turns.length` are preserved. The input session is NOT mutated.
 */
export function windowSessionForPush(
  session: SessionRecord,
  options: WindowSessionOptions = {},
): SessionRecord {
  const maxEvents = options.maxEvents ?? SNAPSHOT_PUSH_MAX_EVENTS;
  const fullDetailTurns = options.fullDetailTurns ?? SNAPSHOT_PUSH_FULL_DETAIL_TURNS;

  const events = session.events.length > maxEvents
    ? session.events.slice(-maxEvents)
    : session.events;

  let turns = session.turns;
  if (fullDetailTurns >= 0 && turns.length > fullDetailTurns) {
    const cut = turns.length - fullDetailTurns;
    const older = turns.slice(0, cut).map(summarizeTurnForPush);
    const recent = turns.slice(cut);
    turns = [...older, ...recent];
  }

  if (events === session.events && turns === session.turns) {
    return session; // nothing to window
  }
  return { ...session, events, turns };
}
