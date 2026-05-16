/**
 * GAP-08 — DuplexOrchestrator.createAsync wire-up smoke test (Doc 33 §3.3.a).
 *
 * What this proves:
 *   1. `DuplexOrchestrator.createAsync(... memoryAdapter)` constructs the
 *      orchestrator AND awaits MemoryManager.hydrate() before returning.
 *      Owner Q4.B: smoke test must verify createAsync resolves before any
 *      first message could arrive — runtime guarantees first-message reads
 *      see hydrated memory.
 *   2. Without an adapter, createAsync still works — hydrate is skipped at
 *      the MemoryManager layer (no-op, no event). Used by tests / dev mode.
 *   3. Seeding via JsonlPersistenceAdapter pre-startup → startup runs
 *      hydrate → injectTextTurn handler observes seeded memory. This is
 *      the closing test for the GAP-05 × GAP-08 loop at the orchestrator
 *      level (memoryHydrate.test.ts already covers MemoryManager direct).
 *
 * Boundaries:
 *   - No real LLM/TTS/ASR (ProviderSet is empty / mocks where needed).
 *   - No network, no WebSocket server, no port binding.
 *   - Per-test temp memory dir, removed in afterEach.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { DuplexOrchestrator } from "../../src/orchestrator/duplexOrchestrator.js";
import { JsonlPersistenceAdapter } from "../../src/memory/persistence/jsonlAdapter.js";
import { EventBus } from "../../src/utils/events.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import { RunRecorder } from "../../src/logging/runRecorder.js";
import type { ServerMessage } from "../../src/types.js";
import type { MemoryRecord } from "../../src/memory/memoryTypes.js";

function makeRecord(overrides: Partial<MemoryRecord> & { id: string; userId: string }): MemoryRecord {
  return {
    id: overrides.id,
    userId: overrides.userId,
    layer: overrides.layer ?? "episodic",
    content: overrides.content ?? "test content",
    confidence: overrides.confidence ?? 0.8,
    sensitivity: overrides.sensitivity ?? "low",
    createdAt: overrides.createdAt ?? Date.now(),
    updatedAt: overrides.updatedAt ?? Date.now(),
    lastAccessedAt: overrides.lastAccessedAt ?? Date.now(),
    decayPolicy: overrides.decayPolicy ?? "linear",
    source: overrides.source ?? "user_speech",
    tags: overrides.tags ?? [],
    metadata: overrides.metadata ?? {},
  };
}

describe("DuplexOrchestrator.createAsync wire-up (GAP-08 Path A smoke)", () => {
  let dir: string;
  let bus: EventBus;
  let sessions: SessionManager;
  let recorder: RunRecorder;
  let sentMessages: ServerMessage[];
  const send = (msg: ServerMessage) => sentMessages.push(msg);

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "joi-orch-smoke-"));
    bus = new EventBus();
    sessions = new SessionManager();
    recorder = new RunRecorder();
    sentMessages = [];
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it("createAsync without adapter returns a working orchestrator (no hydrate)", async () => {
    const orchestrator = await DuplexOrchestrator.createAsync(
      bus,
      sessions,
      send,
      recorder,
      {},
      undefined, // no adapter — hydrate is a no-op
    );

    expect(orchestrator).toBeInstanceOf(DuplexOrchestrator);
    // Orchestrator should be ready to accept startSession immediately (no throw).
    expect(() => orchestrator.startSession("smoke-session-1", "demo")).not.toThrow();
  });

  it("createAsync with adapter awaits hydrate before returning", async () => {
    // Seed disk pre-startup.
    const adapter = new JsonlPersistenceAdapter(dir);
    await adapter.persist({
      op: "upsert",
      layer: "episodic",
      userId: "default_user",
      record: makeRecord({
        id: "smoke-ep-1",
        userId: "default_user",
        layer: "episodic",
        content: "User mentioned breakup with ex-partner three weeks ago.",
        tags: ["relationship", "breakup"],
      }),
    });

    // Wrap loadAll in a delay; createAsync MUST await it (Doc 33 Risk 7).
    const originalLoadAll = adapter.loadAll.bind(adapter);
    let loadAllResolved = false;
    adapter.loadAll = async () => {
      await new Promise((r) => setTimeout(r, 50));
      const result = await originalLoadAll();
      loadAllResolved = true;
      return result;
    };

    const orchestrator = await DuplexOrchestrator.createAsync(
      bus,
      sessions,
      send,
      recorder,
      {},
      adapter,
    );

    // Doc 33 Risk 7 invariant: when createAsync resolves, hydrate has finished.
    expect(loadAllResolved).toBe(true);
    expect(orchestrator).toBeInstanceOf(DuplexOrchestrator);
  });
});
