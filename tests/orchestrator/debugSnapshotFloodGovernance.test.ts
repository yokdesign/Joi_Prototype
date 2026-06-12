/**
 * WP-VOICE-REALTIME-DUPLEX-SNAPSHOT-FLOOD-P0-IMPLEMENT — DEC-131 rule 10
 * (Doc 200 defect 4 / Doc 201 P0). Fresh implementation on baseline c88a21e.
 *
 * Before this WP, `handleTurnActions` pushed a FULL session debug_snapshot
 * unconditionally on the high-frequency actions — `user_turn_state` (one per
 * audio frame in continuous mode) / `transcript_partial` / `local_feedback` /
 * `duplex_state_changed` — measured live at ~33 snapshots/s = 93% of all
 * downlink messages (the `debug-tq2d17` minutes-level outage).
 *
 * These tests pin the governed behavior:
 *  1. frame-rate actions can no longer emit one snapshot per action;
 *  2. the throttle window reopens after the longer R1-A snapshot cadence;
 *  3. explicit client requests (getSnapshot) stay unthrottled;
 *  4. turn-level lifecycle pushes (session_started / turn finish) stay intact;
 *  5. JOI_SNAPSHOT_PUSH_LEGACY=1 restores the legacy per-action flood;
 *  6. the snapshot payload shape is unchanged (no WS schema change);
 *  7. throttle state is per-session and cleaned by cleanupSession.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { DuplexOrchestrator } from "../../src/orchestrator/duplexOrchestrator.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import { EventBus } from "../../src/utils/events.js";
import type { AudioFrame, ServerMessage } from "../../src/types.js";

describe("DEC-131 rule 10 — debug_snapshot flood governance (Doc 201 P0)", () => {
  let bus: EventBus;
  let sessions: SessionManager;
  let sent: ServerMessage[];
  let orchestrator: DuplexOrchestrator;

  beforeEach(() => {
    process.env.MOCK_LLM_DELAY_MS = "1";
    process.env.FALLBACK_DELAY_MS = "5000";
    delete process.env.JOI_SNAPSHOT_PUSH_LEGACY;
    bus = new EventBus();
    sessions = new SessionManager();
    sent = [];
    orchestrator = new DuplexOrchestrator(bus, sessions, (msg) => sent.push(msg));
  });

  afterEach(() => {
    delete process.env.JOI_SNAPSHOT_PUSH_LEGACY;
    vi.restoreAllMocks();
  });

  function snapshotsFor(sessionId?: string): ServerMessage[] {
    return sent.filter(
      (m) => m.type === "debug_snapshot" && (sessionId === undefined || m.sessionId === sessionId),
    );
  }

  /** A loud speech frame far above every preset rmsThreshold. */
  function loudFrame(sessionId: string, seq: number): AudioFrame {
    const pcm16 = new Int16Array(160);
    pcm16.fill(9000);
    return {
      sessionId,
      seq,
      timestamp: Date.now(),
      pcm16,
      sampleRate: 16000,
      channels: 1,
      frameMs: 10,
    };
  }

  function ingestLoudFrames(sessionId: string, count: number): void {
    for (let i = 0; i < count; i++) {
      orchestrator.ingestAudio(loudFrame(sessionId, i + 1));
    }
  }

  it("50 back-to-back speech frames emit at most a couple of snapshots (was >=1 per frame)", () => {
    orchestrator.startSession("s1", "dev");
    sent.length = 0;
    ingestLoudFrames("s1", 50);
    // Throttled lane: one push opens the window, everything else in the same
    // second is dropped. Allow <=2 for the window boundary.
    expect(snapshotsFor("s1").length).toBeLessThanOrEqual(2);
  });

  it("keeps high-frequency pushes quiet through 1.1s and reopens after the longer R1-A cadence", () => {
    let now = 1_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    orchestrator.startSession("s1", "dev");
    sent.length = 0;
    ingestLoudFrames("s1", 10);
    const burst1 = snapshotsFor("s1").length;
    expect(burst1).toBeLessThanOrEqual(2);

    now += 1100;
    ingestLoudFrames("s1", 10);
    expect(snapshotsFor("s1").length).toBe(burst1);

    now += 1500;
    ingestLoudFrames("s1", 10);
    const burst2 = snapshotsFor("s1").length;
    expect(burst2).toBeGreaterThan(burst1);
    expect(burst2).toBeLessThanOrEqual(burst1 + 2);
  });

  it("explicit getSnapshot requests are never throttled and stay well-formed", () => {
    orchestrator.startSession("s1", "dev");
    // Burn the throttled window first with frame-rate actions.
    ingestLoudFrames("s1", 10);
    const first = orchestrator.getSnapshot("s1");
    const second = orchestrator.getSnapshot("s1");
    expect(first.type).toBe("debug_snapshot");
    expect(second.type).toBe("debug_snapshot");
    if (first.type === "debug_snapshot" && second.type === "debug_snapshot") {
      expect(first.payload.session.id).toBe("s1");
      expect(second.payload.session.id).toBe("s1");
    }
  });

  it("turn-level lifecycle snapshots still push (session_started + finished turn)", async () => {
    orchestrator.startSession("s1", "dev");
    // session_started rides the unthrottled lane.
    expect(snapshotsFor("s1").length).toBeGreaterThanOrEqual(1);
    sent.length = 0;
    orchestrator.injectTextTurn("s1", "给我讲个故事");
    await new Promise((r) => setTimeout(r, 800));
    expect(sent.filter((m) => m.type === "turn_finished").length).toBeGreaterThanOrEqual(1);
    expect(snapshotsFor("s1").length).toBeGreaterThanOrEqual(1);
  });

  it("JOI_SNAPSHOT_PUSH_LEGACY=1 restores the legacy per-action flood (comparison mode)", () => {
    process.env.JOI_SNAPSHOT_PUSH_LEGACY = "1";
    orchestrator.startSession("s1", "dev");
    sent.length = 0;
    ingestLoudFrames("s1", 20);
    expect(snapshotsFor("s1").length).toBeGreaterThanOrEqual(10);
  });

  it("snapshot payload top-level shape is unchanged (no WS schema change)", () => {
    orchestrator.startSession("s1", "dev");
    const snap = orchestrator.getSnapshot("s1");
    expect(snap.type).toBe("debug_snapshot");
    if (snap.type === "debug_snapshot") {
      expect(snap.payload).toHaveProperty("session");
      expect(snap.payload.session).toHaveProperty("turns");
      expect(snap.payload.session).toHaveProperty("events");
      expect(snap.payload.session).toHaveProperty("freezeCoreDecisions");
      expect(typeof snap.seq).toBe("number");
      expect(typeof snap.timestamp).toBe("number");
    }
  });

  it("throttle state is per-session: one session's burned window does not starve another", () => {
    orchestrator.startSession("s1", "dev");
    orchestrator.startSession("s2", "dev");
    sent.length = 0;
    ingestLoudFrames("s1", 5);
    ingestLoudFrames("s2", 5);
    // Each session gets its own throttled push (>=1 each), neither floods.
    expect(snapshotsFor("s1").length).toBeGreaterThanOrEqual(1);
    expect(snapshotsFor("s2").length).toBeGreaterThanOrEqual(1);
    expect(snapshotsFor("s1").length).toBeLessThanOrEqual(2);
    expect(snapshotsFor("s2").length).toBeLessThanOrEqual(2);
  });

  it("cleanupSession clears the throttle entry so a re-joined session starts fresh", () => {
    orchestrator.startSession("s1", "dev");
    sent.length = 0;
    ingestLoudFrames("s1", 5); // burns s1's window
    const before = snapshotsFor("s1").length;
    orchestrator.cleanupSession("s1");
    orchestrator.startSession("s1", "dev");
    sent.length = 0;
    ingestLoudFrames("s1", 5);
    // After cleanup the window is fresh: the first frame pushes again.
    expect(snapshotsFor("s1").length).toBeGreaterThanOrEqual(1);
    expect(before).toBeLessThanOrEqual(2);
  });
});
