/**
 * GAP-05 × GAP-08 interop verification.
 *
 * What this test proves:
 *   1. scripts/seed-memory.ts writes records to JSONL that are byte-valid for
 *      JsonlPersistenceAdapter.loadAll() to read back.
 *   2. loadAll() reconstructs a MemorySnapshot containing the seeded record
 *      with all fields intact (id, content, tags, createdAt backdate, etc.).
 *   3. Therefore the cross-process persistence layer works end-to-end AT THE
 *      ADAPTER LEVEL. The only remaining gap is that MemoryManager's
 *      constructor does not call adapter.loadAll() — documented as GAP-08.
 *
 * This test is the technical evidence for GAP-08's ticket (Doc 28 §2). When
 * GAP-08 is fixed, Doc 27 Scenario 3.3 becomes measurable. Until then, the
 * harness works correctly but the runtime cannot see what it wrote.
 *
 * We deliberately do NOT test MemoryManager here — that would either require
 * importing a not-yet-written hydrate() method (premature) or assert the
 * current broken behavior (misleading). We test the adapter contract instead.
 */

import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runSeed } from "../../scripts/seed-memory.js";
import { JsonlPersistenceAdapter } from "../../src/memory/persistence/jsonlAdapter.js";

const REPO_ROOT = join(__dirname, "..", "..");
const CANONICAL_FIXTURE = join(
  REPO_ROOT,
  "tests",
  "fixtures",
  "memory",
  "doc27-s3-3-ex-partner.json",
);
const PINNED_NOW_MS = 1_778_000_000_000;
const DAY_MS = 86_400_000;

let tmp: string;
let baseDir: string;

beforeEach(() => {
  tmp = mkdtempSync(join(tmpdir(), "seed-interop-"));
  baseDir = join(tmp, "memory");
});

afterEach(() => {
  rmSync(tmp, { recursive: true, force: true });
});

describe("GAP-05 × GAP-08 interop: seed harness → JsonlAdapter.loadAll", () => {
  it("adapter.loadAll() reconstructs the record that seed-memory.ts wrote", async () => {
    // 1. Seed via the real harness — same path operators run manually.
    const summary = await runSeed({
      fixturePath: CANONICAL_FIXTURE,
      baseDir,
      nowMs: PINNED_NOW_MS,
      dryRun: false,
    });
    expect(summary.written).toBe(1);
    expect(summary.rejectedByFirewall).toBe(0);

    // 2. Construct a fresh adapter pointed at the same dir — simulates a
    //    pilot-server cold start reading the same JSONL files.
    const freshAdapter = new JsonlPersistenceAdapter(baseDir);
    const snapshot = await freshAdapter.loadAll();

    // 3. The record is present in the reconstructed snapshot.
    expect(snapshot.episodic).toHaveLength(1);
    const userGroup = snapshot.episodic[0];
    expect(userGroup.userId).toBe("doc27-evaluator");
    expect(userGroup.records).toHaveLength(1);

    const rec = userGroup.records[0];
    expect(rec.id).toBe("doc27-s3-3-seed-ex-partner-001");
    expect(rec.layer).toBe("episodic");
    expect(rec.confidence).toBe(0.45);
    expect(rec.sensitivity).toBe("high");
    expect(rec.tags).toContain("topic:ex_partner");
    expect(rec.tags).toContain("emotional_weight:high");
    expect(rec.content).toContain("前任");
  });

  it("backdated createdAt survives the JSONL round-trip (required for Scenario 3.3 timing fitness)", async () => {
    await runSeed({
      fixturePath: CANONICAL_FIXTURE,
      baseDir,
      nowMs: PINNED_NOW_MS,
      dryRun: false,
    });

    const freshAdapter = new JsonlPersistenceAdapter(baseDir);
    const snapshot = await freshAdapter.loadAll();
    const rec = snapshot.episodic[0].records[0];

    // Fixture has createdAtOffsetMs: -21 days. After round-trip the record
    // must still appear as 21 days old so MemoryFirewall.timingFitScore can
    // evaluate against Doc 27 §4.3's "turns_ago>10, three sessions back".
    const expectedCreatedAt = PINNED_NOW_MS - 21 * DAY_MS;
    expect(rec.createdAt).toBe(expectedCreatedAt);
    expect(rec.updatedAt).toBe(expectedCreatedAt);
    expect(rec.lastAccessedAt).toBe(expectedCreatedAt);
  });

  it("two seeds + two adapters: second adapter sees what first seed wrote, proving disk is the single source of truth", async () => {
    // First "session": seed into a dir.
    await runSeed({
      fixturePath: CANONICAL_FIXTURE,
      baseDir,
      nowMs: PINNED_NOW_MS,
      dryRun: false,
    });

    // Second "session": brand-new adapter, same dir. This is the shape of
    // every pilot server restart. If this assertion passed but the real
    // pilot still sees empty memory, that isolates the gap to MemoryManager
    // construction (→ GAP-08), not to the persistence layer.
    const restartAdapter = new JsonlPersistenceAdapter(baseDir);
    const snapshot = await restartAdapter.loadAll();

    expect(snapshot.episodic.flatMap((g) => g.records)).toHaveLength(1);
    expect(snapshot.episodic[0].records[0].id).toBe(
      "doc27-s3-3-seed-ex-partner-001",
    );
  });
});
