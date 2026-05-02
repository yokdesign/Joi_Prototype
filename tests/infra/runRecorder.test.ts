import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { RunRecorder, loadRunArtifactBundle } from "../../src/logging/runRecorder.js";
import { rm, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { EventEnvelope } from "../../src/types.js";

function makeEnvelope(overrides: Partial<EventEnvelope> = {}): EventEnvelope {
  return {
    event_name: "duplex_state_changed",
    schema_version: "1.1",
    timestamp_ms: Date.now(),
    clock_ms: performance.now(),
    session_id: "s1",
    trace_id: "trace-001",
    producer: "test",
    confidence: 0.9,
    payload: {},
    ...overrides,
  };
}

describe("RunRecorder", () => {
  let recorder: RunRecorder;

  beforeEach(() => {
    recorder = new RunRecorder("test-project");
  });

  afterEach(async () => {
    await recorder.close();
    try {
      await rm(recorder.runDir, { recursive: true, force: true });
    } catch { /* ignore */ }
  });

  it("creates run directory and meta.json on init", async () => {
    recorder.recordEvent(makeEnvelope());
    await recorder.close();
    const metaRaw = await readFile(join(recorder.runDir, "meta.json"), "utf8");
    const meta = JSON.parse(metaRaw);
    expect(meta.runId).toBe(recorder.runId);
    expect(meta.project).toBe("test-project");
  });

  it("recordEvent writes valid JSONL to events.jsonl", async () => {
    recorder.recordEvent(makeEnvelope({ event_name: "turn_started" }));
    recorder.recordEvent(makeEnvelope({ event_name: "turn_finished" }));
    await recorder.close();

    const raw = await readFile(join(recorder.runDir, "events.jsonl"), "utf8");
    const lines = raw.trim().split("\n").map((l) => JSON.parse(l));
    expect(lines).toHaveLength(2);
    expect(lines[0].kind).toBe("event");
    expect(lines[0].envelope.event_name).toBe("turn_started");
    expect(lines[1].envelope.event_name).toBe("turn_finished");
  });

  it("recordMetrics writes valid JSONL to metrics.jsonl", async () => {
    recorder.recordMetrics("s1", {
      turnId: "t1",
      eotDelayMs: 120,
      firstTokenDelayMs: 80,
    });
    await recorder.close();

    const raw = await readFile(join(recorder.runDir, "metrics.jsonl"), "utf8");
    const lines = raw.trim().split("\n").map((l) => JSON.parse(l));
    expect(lines).toHaveLength(1);
    expect(lines[0].kind).toBe("metrics");
    expect(lines[0].payload.eotDelayMs).toBe(120);
  });

  it("close writes final meta with all sessions", async () => {
    recorder.recordEvent(makeEnvelope({ session_id: "s1" }));
    recorder.recordEvent(makeEnvelope({ session_id: "s2" }));
    await recorder.close();

    const metaRaw = await readFile(join(recorder.runDir, "meta.json"), "utf8");
    const meta = JSON.parse(metaRaw);
    expect(meta.sessions).toContain("s1");
    expect(meta.sessions).toContain("s2");
  });

  it("I/O errors do not throw (H2 graceful degradation)", async () => {
    // Force a bad path — enqueue should not throw
    const badRecorder = new RunRecorder("test-project");
    (badRecorder as any).eventsPath = "/nonexistent/deeply/nested/path/events.jsonl";
    // recordEvent is sync (enqueues), close awaits the queue
    badRecorder.recordEvent(makeEnvelope());
    await expect(badRecorder.close()).resolves.not.toThrow();
    // Clean up
    try { await rm(badRecorder.runDir, { recursive: true, force: true }); } catch { /* ignore */ }
  });

  it("EventLogRecord includes loggedAt timestamp", async () => {
    const before = Date.now();
    recorder.recordEvent(makeEnvelope());
    await recorder.close();

    const raw = await readFile(join(recorder.runDir, "events.jsonl"), "utf8");
    const record = JSON.parse(raw.trim());
    expect(record.loggedAt).toBeGreaterThanOrEqual(before);
    expect(record.loggedAt).toBeLessThanOrEqual(Date.now());
  });
});

describe("loadRunArtifactBundle", () => {
  let recorder: RunRecorder;

  beforeEach(() => {
    recorder = new RunRecorder("test-project");
  });

  afterEach(async () => {
    try {
      await rm(recorder.runDir, { recursive: true, force: true });
    } catch { /* ignore */ }
  });

  it("loads events sorted by clock_ms (M2)", async () => {
    // Write events with out-of-order clock_ms
    recorder.recordEvent(makeEnvelope({ event_name: "turn_started", clock_ms: 300 }));
    recorder.recordEvent(makeEnvelope({ event_name: "turn_finished", clock_ms: 100 }));
    recorder.recordEvent(makeEnvelope({ event_name: "duplex_state_changed", clock_ms: 200 }));
    await recorder.close();

    const bundle = await loadRunArtifactBundle(recorder.runId);
    expect(bundle.events).toHaveLength(3);
    expect(bundle.events[0].envelope.clock_ms).toBe(100);
    expect(bundle.events[1].envelope.clock_ms).toBe(200);
    expect(bundle.events[2].envelope.clock_ms).toBe(300);
  });

  it("loads meta correctly", async () => {
    recorder.recordEvent(makeEnvelope());
    await recorder.close();

    const bundle = await loadRunArtifactBundle(recorder.runId);
    expect(bundle.meta.runId).toBe(recorder.runId);
    expect(bundle.meta.project).toBe("test-project");
  });

  it("handles empty metrics and snapshots gracefully", async () => {
    recorder.recordEvent(makeEnvelope());
    await recorder.close();

    const bundle = await loadRunArtifactBundle(recorder.runId);
    expect(bundle.events).toHaveLength(1);
    expect(bundle.metrics).toHaveLength(0);
    expect(bundle.snapshots).toHaveLength(0);
  });
});
