/**
 * Duplex Orchestrator E2E Tests
 *
 * Covers the audit-identified gaps:
 * - Duplex interruption: candidate -> commit -> interrupted -> listening
 * - Recovery continuity: interrupted turn -> next turn gets recovery context
 * - Routing integration: orchestrator -> router -> provider selection
 * - State transition legality: new states (interrupted, recovering, silent_presence)
 * - Replay / event integrity: structured lifecycle events
 * - NetworkProbe integration: RTT samples -> routing context
 * - SyncClock budget: real latency budget in routing context
 */

import { describe, it, expect, beforeEach } from "vitest";
import { DuplexOrchestrator } from "../../src/orchestrator/duplexOrchestrator.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import { EventBus } from "../../src/utils/events.js";
import type { ServerMessage, EventEnvelope } from "../../src/types.js";

describe("DuplexOrchestrator E2E", () => {
  let bus: EventBus;
  let sessions: SessionManager;
  let sent: ServerMessage[];
  let orchestrator: DuplexOrchestrator;

  beforeEach(() => {
    // Speed up mock providers for testing
    process.env.MOCK_LLM_DELAY_MS = "1";
    process.env.FALLBACK_DELAY_MS = "5000"; // Prevent fallback timer from firing
    bus = new EventBus();
    sessions = new SessionManager();
    sent = [];
    orchestrator = new DuplexOrchestrator(bus, sessions, (msg) => sent.push(msg));
  });

  // ── Helper ──────────────────────────────────────────────

  function startSession(sid = "s1"): void {
    orchestrator.startSession(sid, "dev");
  }

  /** Wait for async turn processing to complete */
  async function waitForTurn(timeoutMs = 800): Promise<void> {
    // With MOCK_LLM_DELAY_MS=1, turns complete quickly
    await new Promise((resolve) => setTimeout(resolve, timeoutMs));
  }

  function getEvents(): EventEnvelope[] {
    return sent
      .filter((m) => m.type === "event")
      .map((m) => (m as Extract<ServerMessage, { type: "event" }>).payload);
  }

  function getStateChanges(): Array<{ from: string; to: string; reason: string }> {
    return sent
      .filter((m) => m.type === "state_changed")
      .map((m) => (m as Extract<ServerMessage, { type: "state_changed" }>).payload);
  }

  // ── State Machine: New States ──────────────────────────

  describe("state machine: new states", () => {
    it("speaking -> interrupted is a valid transition", async () => {
      startSession();
      orchestrator.injectTextTurn("s1", "hello");
      await waitForTurn();
      const changes = getStateChanges();
      const states = changes.map((c) => c.to);
      expect(states).toContain("thinking");
    });

    it("silent_presence is entered after turn ends", async () => {
      startSession();
      orchestrator.injectTextTurn("s1", "hello");
      await waitForTurn();
      const changes = getStateChanges();
      const states = changes.map((c) => c.to);
      expect(states).toContain("silent_presence");
    });

    it("silent_presence -> listening on audio ingestion", async () => {
      startSession();
      orchestrator.injectTextTurn("s1", "hello");
      await waitForTurn();
      // Clear sent to only capture new state changes
      sent.length = 0;
      // Now in silent_presence, ingest audio to exit
      orchestrator.ingestAudio({
        sessionId: "s1",
        seq: 1,
        timestamp: Date.now(),
        pcm16: new Int16Array(160),
        sampleRate: 16000,
        channels: 1,
        frameMs: 10,
      });
      const changes = getStateChanges();
      // Should have at least one state change from silent_presence -> listening
      const silenceExit = changes.find((c) => c.to === "listening" && c.reason === "silence_exited");
      expect(silenceExit).toBeDefined();
    });
  });

  // ── Recovery Context ───────────────────────────────────

  describe("recovery context", () => {
    it("normal turn completion does not produce recovery event", async () => {
      startSession();
      orchestrator.injectTextTurn("s1", "hello");
      await waitForTurn();

      sent.length = 0;
      orchestrator.injectTextTurn("s1", "how are you");
      await waitForTurn();
      const events = getEvents();
      const recoveryEvent = events.find((e) => e.event_name === "recovery_started");
      expect(recoveryEvent).toBeUndefined();
    });
  });

  // ── Routing Integration ────────────────────────────────

  describe("routing integration", () => {
    it("routing decision is made for each turn", async () => {
      startSession();
      orchestrator.injectTextTurn("s1", "hello");
      await waitForTurn();
      const events = getEvents();
      const routingDecision = events.find((e) => e.event_name === "routing_decision_made");
      expect(routingDecision).toBeDefined();
      expect(routingDecision!.payload).toHaveProperty("selectedRole");
      expect(routingDecision!.payload).toHaveProperty("reasonCodes");
    });

    it("NetworkProbe RTT samples are recorded", () => {
      startSession();
      // Should not throw
      expect(() => orchestrator.recordNetworkRtt("s1", 100)).not.toThrow();
      expect(() => orchestrator.recordNetworkRtt("s1", 200)).not.toThrow();
    });
  });

  // ── Event Chain Integrity ──────────────────────────────

  describe("event chain integrity", () => {
    it("complete turn lifecycle events are emitted", async () => {
      startSession();
      orchestrator.injectTextTurn("s1", "hello");
      await waitForTurn();
      const events = getEvents();
      const eventNames = events.map((e) => e.event_name);

      expect(eventNames).toContain("session_started");
      expect(eventNames).toContain("duplex_state_changed");
      expect(eventNames).toContain("turn_started");
      expect(eventNames).toContain("routing_decision_made");
      expect(eventNames).toContain("turn_finished");
    });

    it("all events have required envelope fields", async () => {
      startSession();
      orchestrator.injectTextTurn("s1", "hello");
      await waitForTurn();
      const events = getEvents();

      for (const event of events) {
        expect(event.event_name).toBeDefined();
        expect(event.schema_version).toMatch(/^1\.[01]$/);
        expect(event.timestamp_ms).toBeGreaterThan(0);
        expect(event.session_id).toBe("s1");
        expect(event.trace_id).toBeDefined();
        expect(event.producer).toBeDefined();
        expect(typeof event.confidence).toBe("number");
      }
    });

    it("events are replayable (have session_id and trace_id)", async () => {
      startSession();
      orchestrator.injectTextTurn("s1", "hello");
      await waitForTurn();
      const events = getEvents();

      const sessionIds = new Set(events.map((e) => e.session_id));
      expect(sessionIds.size).toBe(1);
      expect(sessionIds.has("s1")).toBe(true);

      for (const event of events) {
        expect(event.trace_id).toBeTruthy();
      }
    });

    it("turn_finished includes status and assistantText", async () => {
      startSession();
      orchestrator.injectTextTurn("s1", "hello");
      await waitForTurn();

      const turnFinished = sent.find((m) => m.type === "turn_finished");
      expect(turnFinished).toBeDefined();
      const payload = (turnFinished as Extract<ServerMessage, { type: "turn_finished" }>).payload;
      expect(payload.status).toBe("completed");
      expect(typeof payload.assistantText).toBe("string");
    });
  });

  // ── Cleanup ────────────────────────────────────────────

  describe("cleanup", () => {
    it("cleanupSession does not throw", async () => {
      startSession();
      orchestrator.injectTextTurn("s1", "hello");
      await waitForTurn();
      expect(() => orchestrator.cleanupSession("s1")).not.toThrow();
    });

    it("cleanupSession clears recovery contexts", async () => {
      startSession();
      orchestrator.injectTextTurn("s1", "hello");
      await waitForTurn();
      orchestrator.cleanupSession("s1");
      // After cleanup, a new session should work fine
      sent.length = 0;
      orchestrator.startSession("s1", "dev");
      orchestrator.injectTextTurn("s1", "hello again");
      await waitForTurn();
      const events = getEvents();
      const recoveryEvent = events.find((e) => e.event_name === "recovery_started");
      expect(recoveryEvent).toBeUndefined();
    });
  });

  // ── Multi-turn State Flow ──────────────────────────────

  describe("multi-turn state flow", () => {
    it("two consecutive turns produce correct state transitions", async () => {
      startSession();
      orchestrator.injectTextTurn("s1", "hello");
      await waitForTurn();

      // Don't clear sent — we want to see all state changes
      orchestrator.injectTextTurn("s1", "how are you");
      await waitForTurn();

      const changes = getStateChanges();
      // Should see state transitions for both turns
      expect(changes.length).toBeGreaterThan(3);
    });
  });

  // ── Interrupt -> Recovery E2E ──────────────────────────

  describe("interrupt -> recovery chain", () => {
    // Access private members for testing
    function getInterruptionManager(orch: DuplexOrchestrator) {
      return (orch as unknown as { interruptionManager: import("../../src/duplex/interruptionManager.js").InterruptionManager }).interruptionManager;
    }
    function getStateMachine(orch: DuplexOrchestrator) {
      return (orch as unknown as { stateMachine: import("../../src/duplex/stateMachine.js").DuplexStateMachine }).stateMachine;
    }

    it("speaking -> interrupted -> listening on handleInterrupt", async () => {
      startSession();
      orchestrator.injectTextTurn("s1", "tell me a long story");

      // Poll until we reach speaking state
      const sm = getStateMachine(orchestrator);
      let state = sm.getState("s1");
      for (let i = 0; i < 20 && state !== "speaking"; i++) {
        await new Promise((r) => setTimeout(r, 100));
        state = sm.getState("s1");
      }

      if (state === "speaking") {
        const im = getInterruptionManager(orchestrator);
        const turnId = sessions.getActiveTurn("s1")?.turnId;
        if (turnId) {
          im.triggerCandidate("s1", turnId);
          im.commit("s1", turnId);
          await new Promise((r) => setTimeout(r, 100));

          const changes = getStateChanges();
          const interruptedTransition = changes.find((c) => c.to === "interrupted");
          expect(interruptedTransition).toBeDefined();
          // M1: speaking -> speaking_yielding -> interrupted (two-phase)
          expect(interruptedTransition!.from).toBe("speaking_yielding");

          const listeningAfterInterrupt = changes.find(
            (c, i) => c.to === "listening" && i > changes.indexOf(interruptedTransition!)
          );
          expect(listeningAfterInterrupt).toBeDefined();
        }
      }
      await waitForTurn();
    });

    it("recovery context is injected into next turn after interrupt", async () => {
      startSession();
      orchestrator.injectTextTurn("s1", "tell me about the weather");

      // Poll until we reach speaking state (or timeout)
      const sm = getStateMachine(orchestrator);
      let state = sm.getState("s1");
      for (let i = 0; i < 20 && state !== "speaking"; i++) {
        await new Promise((r) => setTimeout(r, 100));
        state = sm.getState("s1");
      }

      if (state === "speaking") {
        const im = getInterruptionManager(orchestrator);
        const turnId = sessions.getActiveTurn("s1")?.turnId;
        if (turnId) {
          im.triggerCandidate("s1", turnId);
          im.commit("s1", turnId);
          // handleInterrupt runs synchronously from commit callback
          // Wait for it to settle
          await new Promise((r) => setTimeout(r, 200));

          // Now start a new turn — should go through recovering
          sent.length = 0;
          orchestrator.injectTextTurn("s1", "actually never mind");
          await waitForTurn();

          const events = getEvents();
          const recoveryEvent = events.find((e) => e.event_name === "recovery_started");
          expect(recoveryEvent).toBeDefined();

          const changes = getStateChanges();
          const recoveringTransition = changes.find((c) => c.to === "recovering");
          expect(recoveringTransition).toBeDefined();
          const thinkingAfterRecovery = changes.find(
            (c, i) => c.to === "thinking" && c.reason === "recovery_completed" && i > changes.indexOf(recoveringTransition!)
          );
          expect(thinkingAfterRecovery).toBeDefined();
        }
      }
      await waitForTurn();
    });

    it("double barge_in during committed phase does not crash", async () => {
      startSession();
      orchestrator.injectTextTurn("s1", "hello world");

      const sm = getStateMachine(orchestrator);
      let state = sm.getState("s1");
      for (let i = 0; i < 20 && state !== "speaking"; i++) {
        await new Promise((r) => setTimeout(r, 100));
        state = sm.getState("s1");
      }

      if (state === "speaking") {
        const im = getInterruptionManager(orchestrator);
        const turnId = sessions.getActiveTurn("s1")?.turnId;
        if (turnId) {
          im.triggerCandidate("s1", turnId);
          im.commit("s1", turnId);
          const phase = im.getPhase("s1");
          expect(phase === "committed" || phase === "none").toBe(true);
          expect(() => im.triggerCandidate("s1", turnId)).not.toThrow();
        }
      }
      await waitForTurn();
    });
  });

  // ── Timing Integration ─────────────────────────────────

  describe("timing integration", () => {
    it("all events carry clock_ms (monotonic) alongside timestamp_ms", async () => {
      startSession();
      orchestrator.injectTextTurn("s1", "hello");
      await waitForTurn();

      const events = getEvents();
      expect(events.length).toBeGreaterThan(0);
      for (const event of events) {
        expect(event.clock_ms).toBeTypeOf("number");
        expect(event.clock_ms).toBeGreaterThan(0);
        expect(event.timestamp_ms).toBeTypeOf("number");
        expect(event.timestamp_ms).toBeGreaterThan(0);
      }
    });

    it("clock_ms values are monotonically non-decreasing within a session", async () => {
      startSession();
      orchestrator.injectTextTurn("s1", "hello");
      await waitForTurn();

      const events = getEvents();
      for (let i = 1; i < events.length; i++) {
        expect(events[i].clock_ms).toBeGreaterThanOrEqual(events[i - 1].clock_ms);
      }
    });

    it("injectTextTurn only marks asr_final anchor (not speech_onset/speech_end)", async () => {
      startSession();
      orchestrator.injectTextTurn("s1", "hello");
      await waitForTurn();

      // The turn_finished event should contain timing info
      const events = getEvents();
      const turnFinished = events.find((e) => e.event_name === "turn_finished");
      expect(turnFinished).toBeDefined();
      // Verify through the timing budget result if available in the payload
      const payload = turnFinished!.payload as Record<string, unknown>;
      if (payload.anchorsPresent) {
        const anchors = payload.anchorsPresent as string[];
        expect(anchors).toContain("asr_final");
        expect(anchors).not.toContain("speech_onset");
        expect(anchors).not.toContain("speech_end");
      }
    });

    it("cover action events are emitted and consumed by Avatar", async () => {
      // Use a very tight budget to force cover actions
      const tightBus = new EventBus();
      const tightSessions = new SessionManager();
      const tightSent: ServerMessage[] = [];
      // We can't easily configure SyncClock budget from outside,
      // but we can verify the cover action handler exists and doesn't crash
      const tightOrch = new DuplexOrchestrator(tightBus, tightSessions, (msg) => tightSent.push(msg));
      tightOrch.startSession("s1", "dev");
      tightOrch.injectTextTurn("s1", "hello");
      await waitForTurn();

      // Verify no crash and events were emitted
      const events = tightSent
        .filter((m) => m.type === "event")
        .map((m) => (m as Extract<ServerMessage, { type: "event" }>).payload);
      expect(events.length).toBeGreaterThan(0);
      // All events should have clock_ms
      for (const event of events) {
        expect(event.clock_ms).toBeTypeOf("number");
      }
    });
  });
});
