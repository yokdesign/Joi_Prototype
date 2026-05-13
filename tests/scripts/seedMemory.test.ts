/**
 * GAP-05 memory fixture harness tests (scripts/seed-memory.ts).
 *
 * Covers:
 *   1. Happy path: fixture → MemoryManager → JSONL, with correct content and
 *      backdated createdAt per --now-ms + createdAtOffsetMs.
 *   2. Dry run: zero disk writes, but same verdict output.
 *   3. Idempotency: pinned recordId skips re-insertion, count stays 1 across
 *      multiple runs.
 *   4. Firewall rejection: affective candidate with confidence > 0.5 is
 *      rejected, and the SeedSummary reports it without writing.
 *   5. Fixture validation: missing fixtureId / userId / candidates throws.
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync, existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runSeed } from "../../scripts/seed-memory.js";

// Fixed "now" (2026-05-13 10:00 UTC) so all time-based assertions are stable.
const PINNED_NOW_MS = 1778659200000;
const THREE_WEEKS_MS = 21 * 24 * 60 * 60 * 1000;

let tmpDir: string;
let fixtureDir: string;
let baseDir: string;

beforeEach(() => {
  tmpDir = mkdtempSync(join(tmpdir(), "seed-memory-test-"));
  fixtureDir = join(tmpDir, "fixtures");
  baseDir = join(tmpDir, "memory");
  mkdirSync(fixtureDir, { recursive: true });
});

afterEach(() => {
  rmSync(tmpDir, { recursive: true, force: true });
});

/**
 * Build a minimal valid fixture with a single non-affective candidate that
 * will pass the firewall (no `affect:*` / `emotion:*` tags, confidence 0.8).
 * Individual tests override fields to probe edge cases.
 */
function writeFixture(overrides: Record<string, unknown> = {}, candidateOverrides: Record<string, unknown> = {}): string {
  const path = join(fixtureDir, "fx.json");
  const defaultCandidate = {
    recordId: "seed-test-001",
    summary: "Test memory summary",
    content: "Test memory content, neutral topic, no affective tags.",
    layer: "episodic",
    confidence: 0.8,
    sensitivity: "low",
    source: "explicit_user_statement",
    tags: ["topic:test"],
    metadata: {
      sessionId: "prior-session-001",
      createdAtOffsetMs: -THREE_WEEKS_MS,
      turnsAgoHint: 14,
    },
    ...candidateOverrides,
  };
  const fixture = {
    fixtureId: "test-fixture-1",
    userId: "test-user",
    candidates: [defaultCandidate],
    ...overrides,
  };
  writeFileSync(path, JSON.stringify(fixture, null, 2), "utf-8");
  return path;
}

describe("seed-memory: happy path", () => {
  it("writes one record with backdated createdAt and correct fields", async () => {
    const fixturePath = writeFixture();
    const summary = await runSeed({
      fixturePath,
      baseDir,
      nowMs: PINNED_NOW_MS,
      dryRun: false,
    });

    expect(summary.attempted).toBe(1);
    expect(summary.written).toBe(1);
    expect(summary.rejectedByFirewall).toBe(0);
    expect(summary.skipped).toBe(0);

    const jsonlPath = join(baseDir, "episodic.jsonl");
    expect(existsSync(jsonlPath)).toBe(true);
    const lines = readFileSync(jsonlPath, "utf-8").trim().split("\n");
    expect(lines).toHaveLength(1);

    const record = JSON.parse(lines[0]);
    expect(record.id).toBe("seed-test-001");
    expect(record.userId).toBe("test-user");
    expect(record.layer).toBe("episodic");
    expect(record.confidence).toBe(0.8);
    expect(record.sensitivity).toBe("low");
    expect(record.tags).toEqual(["topic:test"]);
    expect(record.metadata.sessionId).toBe("prior-session-001");

    // createdAt must match fixture spec: nowMs - 21 days.
    const expected = PINNED_NOW_MS - THREE_WEEKS_MS;
    expect(record.createdAt).toBe(expected);
    expect(record.updatedAt).toBe(expected);
    expect(record.lastAccessedAt).toBe(expected);
  });
});

describe("seed-memory: dry run", () => {
  it("reports same verdicts as write mode but does not create files", async () => {
    const fixturePath = writeFixture();
    const summary = await runSeed({
      fixturePath,
      baseDir,
      nowMs: PINNED_NOW_MS,
      dryRun: true,
    });

    expect(summary.attempted).toBe(1);
    expect(summary.written).toBe(1);
    expect(summary.rejectedByFirewall).toBe(0);

    // Dry run must not have created the episodic.jsonl file, and should not
    // have created the baseDir at all.
    expect(existsSync(join(baseDir, "episodic.jsonl"))).toBe(false);
  });
});

describe("seed-memory: idempotency", () => {
  it("skips re-insertion when pinned recordId is already on disk", async () => {
    const fixturePath = writeFixture();

    const run1 = await runSeed({ fixturePath, baseDir, nowMs: PINNED_NOW_MS, dryRun: false });
    expect(run1.written).toBe(1);
    expect(run1.skipped).toBe(0);

    const run2 = await runSeed({ fixturePath, baseDir, nowMs: PINNED_NOW_MS, dryRun: false });
    expect(run2.written).toBe(0);
    expect(run2.skipped).toBe(1);
    expect(run2.rejectedByFirewall).toBe(0);

    const run3 = await runSeed({ fixturePath, baseDir, nowMs: PINNED_NOW_MS, dryRun: false });
    expect(run3.skipped).toBe(1);

    // Still exactly one record on disk after three seeds.
    const lines = readFileSync(join(baseDir, "episodic.jsonl"), "utf-8").trim().split("\n");
    expect(lines).toHaveLength(1);
  });

  it("reports skip reason in verdict.reason", async () => {
    const fixturePath = writeFixture();
    await runSeed({ fixturePath, baseDir, nowMs: PINNED_NOW_MS, dryRun: false });
    const second = await runSeed({ fixturePath, baseDir, nowMs: PINNED_NOW_MS, dryRun: false });
    const verdict = second.verdicts[0];
    expect(verdict.recordId).toBe("seed-test-001");
    expect(verdict.verdict.allowed).toBe(true);
    expect(verdict.verdict.reason).toMatch(/skipped.*already on disk/i);
  });
});

describe("seed-memory: firewall rejection", () => {
  it("rejects affective candidate with confidence > 0.5 and does not write", async () => {
    // affective tag + high confidence → firewall blocks (inherent emotion
    // uncertainty cap of 0.5 per MemoryFirewall.check).
    const fixturePath = writeFixture(
      {},
      {
        recordId: "seed-reject-1",
        tags: ["topic:test", "affect:hurt"],
        confidence: 0.85,
      }
    );

    const summary = await runSeed({ fixturePath, baseDir, nowMs: PINNED_NOW_MS, dryRun: false });
    expect(summary.attempted).toBe(1);
    expect(summary.written).toBe(0);
    expect(summary.rejectedByFirewall).toBe(1);

    const verdict = summary.verdicts[0];
    expect(verdict.verdict.allowed).toBe(false);
    expect(verdict.verdict.reason).toMatch(/affective memory confidence 0\.85 exceeds maximum 0\.5/);

    // Nothing persisted.
    expect(existsSync(join(baseDir, "episodic.jsonl"))).toBe(false);
  });
});

describe("seed-memory: fixture validation", () => {
  it("throws when fixtureId is missing", async () => {
    const path = join(fixtureDir, "bad.json");
    writeFileSync(path, JSON.stringify({ userId: "u", candidates: [{ summary: "s", content: "c", layer: "episodic", confidence: 0.5, sensitivity: "low", source: "explicit_user_statement", tags: [] }] }));
    await expect(
      runSeed({ fixturePath: path, baseDir, nowMs: PINNED_NOW_MS, dryRun: true }),
    ).rejects.toThrow(/fixtureId/);
  });

  it("throws when userId is missing", async () => {
    const path = join(fixtureDir, "bad.json");
    writeFileSync(path, JSON.stringify({ fixtureId: "f", candidates: [] }));
    await expect(
      runSeed({ fixturePath: path, baseDir, nowMs: PINNED_NOW_MS, dryRun: true }),
    ).rejects.toThrow(/userId/);
  });

  it("throws when candidates is empty", async () => {
    const path = join(fixtureDir, "bad.json");
    writeFileSync(path, JSON.stringify({ fixtureId: "f", userId: "u", candidates: [] }));
    await expect(
      runSeed({ fixturePath: path, baseDir, nowMs: PINNED_NOW_MS, dryRun: true }),
    ).rejects.toThrow(/candidates/);
  });
});
