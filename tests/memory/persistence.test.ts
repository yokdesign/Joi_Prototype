import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { JsonlPersistenceAdapter } from "../../src/memory/persistence/jsonlAdapter.js";
import { rmSync, mkdirSync, existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import type { MemoryRecord, MemoryLayer } from "../../src/memory/memoryTypes.js";

const TEST_DIR = "artifacts/test_memory_" + process.pid;

function makeRecord(layer: MemoryLayer, userId = "u1", sessionId = "s1"): MemoryRecord {
  return {
    id: randomUUID(),
    userId,
    layer,
    content: `content for ${layer}`,
    summary: `summary for ${layer}`,
    confidence: 0.8,
    sensitivity: "low",
    createdAt: Date.now(),
    updatedAt: Date.now(),
    lastAccessedAt: Date.now(),
    decayPolicy: "linear",
    source: "user_speech",
    tags: ["test"],
    metadata: { sessionId },
  };
}

describe("JsonlPersistenceAdapter", () => {
  let adapter: JsonlPersistenceAdapter;

  beforeEach(() => {
    if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true });
    adapter = new JsonlPersistenceAdapter(TEST_DIR);
  });

  afterEach(() => {
    if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true });
  });

  it("loadAll returns empty on fresh directory", async () => {
    const snap = await adapter.loadAll();
    expect(snap.working).toHaveLength(0);
    expect(snap.episodic).toHaveLength(0);
    expect(snap.profile).toHaveLength(0);
  });

  it("round-trips working memory records", async () => {
    const record = makeRecord("working");
    await adapter.persist({ op: "upsert", layer: "working", userId: "u1", sessionId: "s1", record });

    const snap = await adapter.loadAll();
    expect(snap.working.length).toBe(1);
    expect(snap.working[0].records[0].id).toBe(record.id);
  });

  it("round-trips episodic memory records", async () => {
    const record = makeRecord("episodic");
    await adapter.persist({ op: "upsert", layer: "episodic", userId: "u1", record });

    const snap = await adapter.loadAll();
    expect(snap.episodic.length).toBe(1);
    expect(snap.episodic[0].records[0].id).toBe(record.id);
  });

  it("round-trips profile memory records", async () => {
    const record = makeRecord("profile");
    await adapter.persist({ op: "upsert", layer: "profile", userId: "u1", record });

    const snap = await adapter.loadAll();
    expect(snap.profile.length).toBe(1);
    expect(snap.profile[0].records[0].id).toBe(record.id);
  });

  it("handles delete tombstones", async () => {
    const record = makeRecord("episodic");
    await adapter.persist({ op: "upsert", layer: "episodic", userId: "u1", record });
    await adapter.persist({ op: "delete", layer: "episodic", userId: "u1", recordId: record.id });

    const snap = await adapter.loadAll();
    const total = snap.episodic.reduce((s, g) => s + g.records.length, 0);
    expect(total).toBe(0);
  });

  it("handles clear_session", async () => {
    const r1 = makeRecord("working", "u1", "s1");
    const r2 = makeRecord("working", "u1", "s2");
    await adapter.persist({ op: "upsert", layer: "working", userId: "u1", sessionId: "s1", record: r1 });
    await adapter.persist({ op: "upsert", layer: "working", userId: "u1", sessionId: "s2", record: r2 });
    await adapter.persist({ op: "clear_session", userId: "u1", sessionId: "s1" });

    const snap = await adapter.loadAll();
    const allWorking = snap.working.flatMap((b) => b.records);
    expect(allWorking.length).toBe(1);
    expect(allWorking[0].id).toBe(r2.id);
  });

  it("handles multiple records across layers", async () => {
    for (let i = 0; i < 5; i++) {
      await adapter.persist({ op: "upsert", layer: "working", userId: "u1", sessionId: "s1", record: makeRecord("working") });
      await adapter.persist({ op: "upsert", layer: "episodic", userId: "u1", record: makeRecord("episodic") });
    }

    const snap = await adapter.loadAll();
    const workingCount = snap.working.reduce((s, b) => s + b.records.length, 0);
    const episodicCount = snap.episodic.reduce((s, g) => s + g.records.length, 0);
    expect(workingCount).toBe(5);
    expect(episodicCount).toBe(5);
  });
});
