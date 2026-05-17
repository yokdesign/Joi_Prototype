/**
 * GAP-10 — DuplexOrchestrator memoryUseMode wiring seam tests.
 *
 * Doc 36 v0.1 + DEC-055 design baseline:
 *   - `memoryUseMode` is runtime-internal: no Unity-facing contract
 *     field, no `ServerMessage` payload, no envelope event, no
 *     WebSocket broadcast carries it.
 *   - The GAP-09 `memory_surfacing_verdict` event is internal-only
 *     (DEC-054 filter in `DuplexOrchestrator.emitEvent`). GAP-10 must
 *     not regress that filter.
 *   - The orchestrator forwards the live turn's `userText` into
 *     `MemoryManager.retrieveForLLM(..., runtimeContext)` so the
 *     resolver can see fragile-text signal at the manager layer.
 *
 * These tests construct a full DuplexOrchestrator + EventBus +
 * SessionManager, mirror the existing orchestrator E2E test setup, and
 * inspect every outbound `ServerMessage` for forbidden surface area.
 * They do NOT exercise real provider calls.
 */

import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { DuplexOrchestrator } from "../../src/orchestrator/duplexOrchestrator.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import { EventBus } from "../../src/utils/events.js";
import type { ServerMessage, EventEnvelope } from "../../src/types.js";

const FLAG_ENV = "JOI_SURFACING_GATE_ENABLED";

describe("DuplexOrchestrator memoryUseMode wiring (GAP-10 seam)", () => {
  let bus: EventBus;
  let sessions: SessionManager;
  let sent: ServerMessage[];
  let orchestrator: DuplexOrchestrator;
  let savedFlag: string | undefined;

  beforeEach(() => {
    process.env.MOCK_LLM_DELAY_MS = "1";
    process.env.FALLBACK_DELAY_MS = "5000";
    savedFlag = process.env[FLAG_ENV];
    bus = new EventBus();
    sessions = new SessionManager();
    sent = [];
    orchestrator = new DuplexOrchestrator(bus, sessions, (msg) => sent.push(msg));
  });

  afterEach(() => {
    if (savedFlag === undefined) {
      delete process.env[FLAG_ENV];
    } else {
      process.env[FLAG_ENV] = savedFlag;
    }
  });

  async function waitForTurn(timeoutMs = 800): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, timeoutMs));
  }

  function getEvents(): EventEnvelope[] {
    return sent
      .filter((m) => m.type === "event")
      .map((m) => (m as Extract<ServerMessage, { type: "event" }>).payload);
  }

  function dumpAllPayloads(): string {
    // JSON-stringify every outbound ServerMessage so the regex test
    // can scan the full surface area, including nested fields.
    return JSON.stringify(sent);
  }

  // ── Negative-exposure contract (flag off, default config) ──────────

  it("default config: no outbound ServerMessage mentions memoryUseMode", async () => {
    orchestrator.startSession("s1", "dev");
    orchestrator.injectTextTurn("s1", "心里突然有点堵，不知道为什么");
    await waitForTurn();

    const corpus = dumpAllPayloads();
    expect(corpus).not.toMatch(/memoryUseMode/);
  });

  it("default config: no outbound envelope event has name memory_surfacing_verdict", async () => {
    orchestrator.startSession("s1", "dev");
    orchestrator.injectTextTurn("s1", "心里突然有点堵，不知道为什么");
    await waitForTurn();

    const events = getEvents();
    const surfacingEvents = events.filter((e) => e.name === "memory_surfacing_verdict");
    expect(surfacingEvents).toHaveLength(0);
  });

  // ── Negative-exposure contract (flag on) ───────────────────────────

  it("flag on: no outbound ServerMessage mentions memoryUseMode even when gate is enforcing", async () => {
    process.env[FLAG_ENV] = "true";
    orchestrator.startSession("s2", "dev");
    orchestrator.injectTextTurn("s2", "心里突然有点堵，不知道为什么");
    await waitForTurn();

    const corpus = dumpAllPayloads();
    expect(corpus).not.toMatch(/memoryUseMode/);
  });

  it("flag on: memory_surfacing_verdict event remains internal-only (DEC-054 filter holds)", async () => {
    process.env[FLAG_ENV] = "true";
    orchestrator.startSession("s3", "dev");
    orchestrator.injectTextTurn("s3", "心里突然有点堵，不知道为什么");
    await waitForTurn();

    const events = getEvents();
    const surfacingEvents = events.filter((e) => e.name === "memory_surfacing_verdict");
    expect(surfacingEvents).toHaveLength(0);
  });

  // ── Smoke: turn still completes when the gate is enforcing ─────────

  it("flag on: turn still completes end-to-end with the surfacing gate enabled", async () => {
    process.env[FLAG_ENV] = "true";
    orchestrator.startSession("s4", "dev");
    orchestrator.injectTextTurn("s4", "心里突然有点堵，不知道为什么");
    await waitForTurn();

    // Any turn completion is enough — we assert at least one state
    // transition reached `silent_presence` (terminal idle), matching
    // the assertion shape in duplexOrchestrator.test.ts.
    const stateChanges = sent
      .filter((m) => m.type === "state_changed")
      .map((m) => (m as Extract<ServerMessage, { type: "state_changed" }>).payload);
    const states = stateChanges.map((c) => c.to);
    expect(states).toContain("silent_presence");
  });
});
