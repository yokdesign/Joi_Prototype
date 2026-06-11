/**
 * DEC-132 / Doc 213 R1-A — pure pushed-snapshot windowing.
 */
import { describe, it, expect } from "vitest";
import type { SessionRecord, TurnRecord } from "../../src/types.js";
import {
  SNAPSHOT_PUSH_FULL_DETAIL_TURNS,
  SNAPSHOT_PUSH_MAX_EVENTS,
  windowSessionForPush,
} from "../../src/orchestrator/snapshotWindow.js";

function turn(id: string, visemeLen: number): TurnRecord {
  return {
    turnId: id,
    traceId: `t:${id}`,
    status: "completed",
    userText: "u",
    assistantText: "a",
    startedAt: 0,
    finishedAt: 1,
    avatarControlPacket: {
      schema_version: "1.0",
      timestamp_ms: 0,
      confidence: 0.8,
      session_id: "s",
      turn_id: id,
      emotion: { valence: 0, arousal: 0 },
      original_emotion: { valence: 0, arousal: 0 },
      face: { smile: 0, brow_down: 0, blink: 0 },
      gaze: { target: "x", intensity: 0 },
      gesture: { preset: "p", weight: 0 },
      speech: { viseme_stream: Array(visemeLen).fill("MID"), energy: 0.5 },
    },
  } as unknown as TurnRecord;
}

function session(turns: TurnRecord[], eventCount: number): SessionRecord {
  return {
    id: "s",
    seq: 1,
    mode: "pilot",
    traceCounter: 0,
    turns,
    events: Array.from({ length: eventCount }, (_, i) => ({ event_name: "e", seq: i }) as never),
    duplexState: {} as never,
    userTurnState: {} as never,
    speechPlaybackState: {} as never,
    safetyFallbackState: {} as never,
    sessionSummary: {} as never,
    avatarRuntimeSnapshot: {} as never,
    freezeCoreDecisions: {},
  } as unknown as SessionRecord;
}

describe("windowSessionForPush (pure)", () => {
  it("keeps the same top-level field set and turns.length (no turn dropped)", () => {
    const s = session([turn("a", 80), turn("b", 80), turn("c", 80), turn("d", 80), turn("e", 80)], 200);
    const w = windowSessionForPush(s);
    expect(Object.keys(w).sort()).toEqual(Object.keys(s).sort());
    expect(w.turns.length).toBe(5);
    expect(w.id).toBe("s");
  });

  it("truncates events to the trailing window", () => {
    const w = windowSessionForPush(session([turn("a", 10)], 200));
    expect(w.events.length).toBe(SNAPSHOT_PUSH_MAX_EVENTS);
    // kept the TAIL
    expect((w.events[w.events.length - 1] as any).seq).toBe(199);
  });

  it("does not touch events when already within the window", () => {
    const s = session([turn("a", 10)], 10);
    const w = windowSessionForPush(s);
    expect(w.events.length).toBe(10);
  });

  it("empties viseme_stream on older turns but keeps it on the latest N", () => {
    const turns = [turn("a", 80), turn("b", 80), turn("c", 80), turn("d", 80), turn("e", 80)];
    const w = windowSessionForPush(turns ? session(turns, 5) : session([], 0));
    // older turns (a,b) trimmed; latest 3 (c,d,e) full
    const v = (t: TurnRecord) => (t as any).avatarControlPacket.speech.viseme_stream.length;
    expect(v(w.turns[0])).toBe(0); // a trimmed
    expect(v(w.turns[1])).toBe(0); // b trimmed
    expect(v(w.turns[2])).toBe(80); // c kept (within last 3)
    expect(v(w.turns[3])).toBe(80); // d kept
    expect(v(w.turns[4])).toBe(80); // e kept
  });

  it("does not mutate the input session/turns", () => {
    const turns = [turn("a", 80), turn("b", 80), turn("c", 80), turn("d", 80)];
    const s = session(turns, 100);
    windowSessionForPush(s);
    expect((s.turns[0] as any).avatarControlPacket.speech.viseme_stream.length).toBe(80);
    expect(s.events.length).toBe(100);
  });

  it("returns the same reference when nothing needs windowing", () => {
    const s = session([turn("a", 80)], 10);
    expect(windowSessionForPush(s)).toBe(s);
  });

  it("respects custom options", () => {
    const turns = [turn("a", 80), turn("b", 80), turn("c", 80)];
    const w = windowSessionForPush(session(turns, 100), { maxEvents: 5, fullDetailTurns: 1 });
    expect(w.events.length).toBe(5);
    const v = (t: TurnRecord) => (t as any).avatarControlPacket.speech.viseme_stream.length;
    expect(v(w.turns[0])).toBe(0); // a trimmed
    expect(v(w.turns[1])).toBe(0); // b trimmed
    expect(v(w.turns[2])).toBe(80); // only last 1 kept
  });

  it("the default full-detail-turns constant is small", () => {
    expect(SNAPSHOT_PUSH_FULL_DETAIL_TURNS).toBeLessThanOrEqual(3);
  });
});
