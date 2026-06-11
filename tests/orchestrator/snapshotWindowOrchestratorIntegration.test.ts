/**
 * DEC-132 / Doc 213 R1-A — orchestrator pushed-snapshot windowing.
 * Pushed debug_snapshot is WINDOWED (events tail + viseme trim on older turns);
 * explicit getSnapshot stays FULL; JOI_SNAPSHOT_PUSH_FULL=1 restores full pushes.
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { DuplexOrchestrator } from "../../src/orchestrator/duplexOrchestrator.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import { EventBus } from "../../src/utils/events.js";
import type { ServerMessage } from "../../src/types.js";
import { SNAPSHOT_PUSH_MAX_EVENTS, windowSessionForPush } from "../../src/orchestrator/snapshotWindow.js";

describe("DEC-132 R1-A orchestrator snapshot windowing", () => {
  let bus: EventBus;
  let sessions: SessionManager;
  let sent: ServerMessage[];
  let orch: DuplexOrchestrator;

  beforeEach(() => {
    process.env.MOCK_LLM_DELAY_MS = "1";
    process.env.FALLBACK_DELAY_MS = "5000";
    delete process.env.JOI_SNAPSHOT_PUSH_FULL;
    bus = new EventBus();
    sessions = new SessionManager();
    sent = [];
    orch = new DuplexOrchestrator(bus, sessions, (m) => sent.push(m));
  });
  afterEach(() => {
    delete process.env.JOI_SNAPSHOT_PUSH_FULL;
    delete process.env.JOI_SNAPSHOT_PUSH_LEGACY;
  });

  function pushedSnapshots(): Extract<ServerMessage, { type: "debug_snapshot" }>[] {
    return sent.filter((m): m is Extract<ServerMessage, { type: "debug_snapshot" }> => m.type === "debug_snapshot");
  }

  // 12 text turns produce > SNAPSHOT_PUSH_MAX_EVENTS (≈6 events/turn) so the
  // event-cap path is actually exercised.
  async function runTurns(sid: string, n: number): Promise<void> {
    orch.startSession(sid, "dev");
    for (let i = 0; i < n; i++) {
      orch.injectTextTurn(sid, `第${i}句测试`);
      await new Promise((r) => setTimeout(r, 60));
    }
  }

  const CORE_KEYS = ["id", "seq", "mode", "turns", "events", "freezeCoreDecisions"];

  it("every proactive push is bounded to the trailing event window", async () => {
    await runTurns("s1", 12);
    const snaps = pushedSnapshots();
    expect(snaps.length).toBeGreaterThan(0);
    for (const s of snaps) {
      expect(s.payload.session.events.length).toBeLessThanOrEqual(SNAPSHOT_PUSH_MAX_EVENTS);
    }
  });

  it("applying the push windowing (as sendDebugSnapshot does) to a >cap full session bounds it", async () => {
    await runTurns("s1", 12);
    const full = orch.getSnapshot("s1");
    expect(full.type).toBe("debug_snapshot");
    if (full.type === "debug_snapshot") {
      const fullEvents = full.payload.session.events.length;
      expect(fullEvents).toBeGreaterThan(SNAPSHOT_PUSH_MAX_EVENTS); // full is NOT capped
      // sendDebugSnapshot does exactly: windowSessionForPush(getSnapshot(...).session)
      const windowed = windowSessionForPush(full.payload.session);
      expect(windowed.events.length).toBe(SNAPSHOT_PUSH_MAX_EVENTS); // push IS capped
      expect(windowed.events.length).toBeLessThan(fullEvents);
    }
  });

  it("explicit getSnapshot stays FULL (not windowed): more events than a capped push", async () => {
    await runTurns("s1", 12);
    const full = orch.getSnapshot("s1");
    expect(full.type).toBe("debug_snapshot");
    if (full.type === "debug_snapshot") {
      expect(full.payload.session.events.length).toBeGreaterThan(SNAPSHOT_PUSH_MAX_EVENTS);
    }
  });

  it("JOI_SNAPSHOT_PUSH_FULL=1 restores full pushes (events not capped)", async () => {
    process.env.JOI_SNAPSHOT_PUSH_FULL = "1";
    await runTurns("s2", 12);
    const maxEvents = Math.max(...pushedSnapshots().map((s) => s.payload.session.events.length));
    expect(maxEvents).toBeGreaterThan(SNAPSHOT_PUSH_MAX_EVENTS);
  });

  it("windowing preserves the core top-level session fields on pushes", async () => {
    await runTurns("s1", 12);
    for (const push of pushedSnapshots()) {
      for (const k of CORE_KEYS) {
        expect(push.payload.session).toHaveProperty(k);
      }
    }
  });
});
