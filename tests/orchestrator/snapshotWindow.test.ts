/**
 * DEC-132 / Doc 213 R1-A — pure pushed-snapshot windowing.
 */
import { describe, it, expect } from "vitest";
import type { SessionRecord, TurnRecord } from "../../src/types.js";
import {
  SNAPSHOT_PUSH_FULL_DETAIL_TURNS,
  SNAPSHOT_PUSH_MAX_EVENTS,
  SNAPSHOT_PUSH_TURN_TEXT_PREVIEW_CHARS,
  windowSessionForPush,
} from "../../src/orchestrator/snapshotWindow.js";

function turn(id: string, visemeLen: number): TurnRecord {
  return {
    turnId: id,
    traceId: `t:${id}`,
    status: "completed",
    userText: "u".repeat(120),
    assistantText: "a".repeat(400),
    startedAt: 0,
    finishedAt: 1,
    transcript: {
      schema_version: "1.0",
      timestamp_ms: 0,
      confidence: 0.8,
      session_id: "s",
      turn_id: id,
      text_partial: "u".repeat(120),
      text_final: "u".repeat(120),
      is_final: true,
      language: "zh-CN",
      segment_start_ms: 0,
      segment_end_ms: 1,
      source_type: "voice",
    },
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
    responsePayload: {
      schema_version: "1.0",
      timestamp_ms: 0,
      confidence: 0.8,
      session_id: "s",
      turn_id: id,
      response_id: `${id}-response`,
      text: "reply".repeat(200),
      sentence_segments: Array(40).fill("segment"),
      delivery_style: "soft",
      interruptible: true,
      is_backchannel_candidate: false,
    },
    metrics: {},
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
    const s = session([turn("a", 10)], 2);
    const w = windowSessionForPush(s);
    expect(w.events.length).toBe(2);
  });

  it("summarizes every turn by default so pushed snapshots stay tiny in long sessions", () => {
    const turns = [turn("a", 80), turn("b", 80), turn("c", 80), turn("d", 80), turn("e", 80)];
    const w = windowSessionForPush(turns ? session(turns, 5) : session([], 0));
    // R1-A formal validation showed that keeping the latest 3 full runtime turns
    // still made debug_snapshot dominate downlink bytes. Proactive pushes now
    // carry text/metric summaries for every turn; explicit getSnapshot stays full.
    for (const t of w.turns) {
      expect((t as any).avatarControlPacket).toBeUndefined();
      expect((t as any).responsePayload).toBeUndefined();
      expect(t.userText.length).toBeLessThanOrEqual(SNAPSHOT_PUSH_TURN_TEXT_PREVIEW_CHARS);
      expect(t.assistantText.length).toBeLessThanOrEqual(SNAPSHOT_PUSH_TURN_TEXT_PREVIEW_CHARS);
    }
    expect(w.turns[4].assistantText.length).toBeGreaterThan(0);
  });

  it("does not mutate the input session/turns", () => {
    const turns = [turn("a", 80), turn("b", 80), turn("c", 80), turn("d", 80)];
    const s = session(turns, 100);
    windowSessionForPush(s);
    expect((s.turns[0] as any).avatarControlPacket.speech.viseme_stream.length).toBe(80);
    expect(s.events.length).toBe(100);
  });

  it("returns the same reference when there are no turns and no event windowing needed", () => {
    const s = session([], 2);
    expect(windowSessionForPush(s)).toBe(s);
  });

  it("respects custom options", () => {
    const turns = [turn("a", 80), turn("b", 80), turn("c", 80)];
    const w = windowSessionForPush(session(turns, 100), { maxEvents: 5, fullDetailTurns: 1 });
    expect(w.events.length).toBe(5);
    expect((w.turns[0] as any).avatarControlPacket).toBeUndefined();
    expect((w.turns[1] as any).avatarControlPacket).toBeUndefined();
    const v = (t: TurnRecord) => (t as any).avatarControlPacket.speech.viseme_stream.length;
    expect(v(w.turns[2])).toBe(80); // only last 1 kept
  });

  it("materially reduces serialized bytes for aged pushed snapshots", () => {
    const turns = Array.from({ length: 18 }, (_, i) => turn(`t${i}`, 240));
    const full = session(turns, 200);
    const windowed = windowSessionForPush(full);
    const fullBytes = Buffer.byteLength(JSON.stringify(full));
    const windowedBytes = Buffer.byteLength(JSON.stringify(windowed));
    expect(windowedBytes / fullBytes).toBeLessThan(0.085);
  });

  it("the default push-window constants are tight enough for formal R1-D", () => {
    expect(SNAPSHOT_PUSH_FULL_DETAIL_TURNS).toBe(0);
    expect(SNAPSHOT_PUSH_MAX_EVENTS).toBeLessThanOrEqual(12);
    expect(SNAPSHOT_PUSH_TURN_TEXT_PREVIEW_CHARS).toBeLessThanOrEqual(48);
  });
});
