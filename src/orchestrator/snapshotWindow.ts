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
 * two unbounded growers — `events` (tail) and per-turn `viseme_stream` arrays
 * on all but the most-recent turns — while preserving every top-level field and
 * the `TurnRecord` shape (viseme_stream becomes [] on trimmed turns, never
 * removed). `turns.length` is preserved (no turn dropped) so consumers that
 * read `turns[turns.length - 1]` or map over turns keep working.
 */

import type { SessionRecord, TurnRecord } from "../types.js";

/** Pushed snapshots keep at most this many trailing events (UI renders ≤30). */
export const SNAPSHOT_PUSH_MAX_EVENTS = 50 as const;

/** Pushed snapshots keep full per-turn detail only for the latest N turns. */
export const SNAPSHOT_PUSH_FULL_DETAIL_TURNS = 3 as const;

/** Env switch: `JOI_SNAPSHOT_PUSH_FULL=1` pushes the FULL session (comparison). */
export const SNAPSHOT_PUSH_FULL_ENV = "JOI_SNAPSHOT_PUSH_FULL" as const;

export interface WindowSessionOptions {
  maxEvents?: number;
  fullDetailTurns?: number;
}

/**
 * Trim the heaviest per-turn payload (the viseme stream) off an older turn,
 * preserving the `TurnRecord` shape and every other field. Returns the turn
 * unchanged when there is nothing heavy to trim.
 */
function trimTurnForPush(turn: TurnRecord): TurnRecord {
  const acp = turn.avatarControlPacket;
  const speech = acp?.speech;
  if (acp && speech && Array.isArray(speech.viseme_stream) && speech.viseme_stream.length > 0) {
    const trimmedSpeech = { ...speech, viseme_stream: [] as typeof speech.viseme_stream };
    return {
      ...turn,
      avatarControlPacket: { ...acp, speech: trimmedSpeech },
    };
  }
  return turn;
}

/**
 * Produce a WINDOWED shallow copy of the session for a proactive push: keep the
 * last `maxEvents` events, keep full detail for the last `fullDetailTurns`
 * turns and trim the viseme stream off older turns. Top-level fields and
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
    const older = turns.slice(0, cut).map(trimTurnForPush);
    const recent = turns.slice(cut);
    turns = [...older, ...recent];
  }

  if (events === session.events && turns === session.turns) {
    return session; // nothing to window
  }
  return { ...session, events, turns };
}
