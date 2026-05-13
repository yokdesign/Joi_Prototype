#!/usr/bin/env tsx
/**
 * scripts/seed-memory.ts — GAP-05 memory fixture harness
 *
 * Pre-seeds memory records into the JSONL persistence layer so Doc 27 §4.3
 * Scenario 3.3 (Memory Timing Fitness) can run. Without this tool the scenario
 * is BLOCKED because the firewall has nothing to evaluate timingFitScore
 * against. See Docs/26 §8.3, Docs/27 §4.3, Docs/28 GAP-05.
 *
 * Why this is a separate script (not an integration test fixture):
 *   The scenario is run end-to-end against a live pilot server, not in vitest.
 *   We need on-disk JSONL records that survive a process restart, exactly as
 *   they would in a real session, so MemoryFirewall sees them at recall time.
 *
 * Behavior contract:
 *   1. Routes EVERY record through MemoryManager.writeEpisodic(...) — never
 *      writes JSONL directly. This guarantees the firewall, decay policy,
 *      and event-emit pipeline all run, so what the seeded state looks like
 *      at recall time is identical to what it would look like if a real LLM
 *      had written it. (If we bypassed the firewall, Scenario 3.3 would test
 *      a state the system cannot actually reach in production — useless.)
 *   2. createdAt is computed from the fixture's createdAtOffsetMs (negative,
 *      relative to --now-ms or wall clock), so a single fixture file stays
 *      meaningful across days.
 *   3. --dry-run prints what would be written without touching disk.
 *   4. Exit code is non-zero if ANY candidate is rejected by the firewall.
 *      The script reports each verdict so test failures point at the fixture.
 *
 * Usage:
 *   npx tsx scripts/seed-memory.ts \
 *     --fixture tests/fixtures/memory/doc27-s3-3-ex-partner.json \
 *     --base-dir artifacts/memory
 *
 *   # Dry run, no disk writes:
 *   npx tsx scripts/seed-memory.ts --fixture <path> --dry-run
 *
 *   # Pin "now" for reproducible turnsAgo computation in tests:
 *   npx tsx scripts/seed-memory.ts --fixture <path> --now-ms 1715000000000
 */

import { readFile } from "node:fs/promises";
import { readFileSync, existsSync } from "node:fs";
import { resolve, isAbsolute, join } from "node:path";
import { MemoryManager } from "../src/memory/memoryManager.js";
import { JsonlPersistenceAdapter } from "../src/memory/persistence/jsonlAdapter.js";
import type {
  MemoryWriteCandidate,
  FirewallVerdict,
  MemoryEvent,
} from "../src/memory/memoryTypes.js";

interface CliArgs {
  fixturePath: string;
  baseDir: string;
  nowMs: number;
  dryRun: boolean;
}

interface FixtureCandidateSpec {
  /**
   * Optional deterministic record id. When present, enables idempotent seeding:
   * a second seed call with the same recordId will detect the existing record
   * and skip the write. When absent, MemoryManager assigns a random UUID and
   * each run appends a new record. Fixtures used by automated tests should
   * always pin a recordId; ad-hoc fixtures can omit it.
   */
  recordId?: string;
  summary: string;
  content: string;
  rawExcerpt?: string;
  layer: "working" | "episodic" | "profile";
  confidence: number;
  sensitivity: "low" | "medium" | "high" | "critical";
  source: string;
  tags: string[];
  metadata?: {
    entities?: string[];
    sentiment?: string;
    sessionId?: string;
    turnId?: string;
    /**
     * Negative offset in ms relative to `--now-ms`. Computed at seed time
     * into an absolute createdAt. Storing offsets (not absolute times)
     * keeps the fixture stable across calendar days.
     */
    createdAtOffsetMs?: number;
    /**
     * Documentation-only hint about how many turns ago this memory was
     * formed. Not consumed by MemoryFirewall today, but kept for future
     * timingFitScore tuning and so reviewers can see the intent.
     */
    turnsAgoHint?: number;
    [key: string]: unknown;
  };
}

interface FixtureFile {
  fixtureId: string;
  userId: string;
  candidates: FixtureCandidateSpec[];
  /** Free-form documentation, not consumed. */
  $schema_note?: string;
  purpose?: string;
  notes?: string[];
}

function parseArgs(argv: string[]): CliArgs {
  let fixturePath = "";
  let baseDir = "artifacts/memory";
  let nowMs = Date.now();
  let dryRun = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    switch (arg) {
      case "--fixture":
        if (!next) throw new Error("--fixture requires a path");
        fixturePath = next;
        i += 1;
        break;
      case "--base-dir":
        if (!next) throw new Error("--base-dir requires a path");
        baseDir = next;
        i += 1;
        break;
      case "--now-ms":
        if (!next) throw new Error("--now-ms requires an integer");
        nowMs = Number.parseInt(next, 10);
        if (!Number.isFinite(nowMs)) throw new Error("--now-ms must be a number");
        i += 1;
        break;
      case "--dry-run":
        dryRun = true;
        break;
      case "--help":
      case "-h":
        printHelp();
        process.exit(0);
        break;
      default:
        throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (!fixturePath) throw new Error("--fixture is required");
  return { fixturePath, baseDir, nowMs, dryRun };
}

function printHelp(): void {
  process.stderr.write(
    "Usage: tsx scripts/seed-memory.ts --fixture <path> [--base-dir <dir>] [--now-ms <ms>] [--dry-run]\n"
  );
}

/**
 * Convert a fixture spec into the canonical MemoryWriteCandidate shape. The
 * createdAt is computed from `nowMs + (createdAtOffsetMs ?? 0)` so the time
 * is a function of the seed run, not of the fixture file's own timestamp.
 */
function toCandidate(spec: FixtureCandidateSpec, nowMs: number): MemoryWriteCandidate & { _seededCreatedAt: number } {
  const offset = spec.metadata?.createdAtOffsetMs ?? 0;
  const seededCreatedAt = nowMs + offset;
  const { createdAtOffsetMs: _drop, ...passThroughMetadata } = spec.metadata ?? {};
  return {
    summary: spec.summary,
    content: spec.content,
    rawExcerpt: spec.rawExcerpt,
    layer: spec.layer,
    confidence: spec.confidence,
    sensitivity: spec.sensitivity,
    source: spec.source as MemoryWriteCandidate["source"],
    tags: spec.tags,
    metadata: { ...passThroughMetadata, _seededCreatedAt: seededCreatedAt },
    _seededCreatedAt: seededCreatedAt,
  };
}

interface SeedSummary {
  fixtureId: string;
  userId: string;
  attempted: number;
  written: number;
  rejectedByFirewall: number;
  /**
   * Count of candidates skipped because their fixture-pinned `recordId` was
   * already present in the on-disk episodic.jsonl. Enables safe re-runs of
   * the same fixture against the same --base-dir without duplicating records.
   */
  skipped: number;
  verdicts: Array<{ summary: string; verdict: FirewallVerdict; recordId: string | null; skipped?: boolean }>;
  /**
   * Records whose on-disk timestamps were rewritten after the MemoryManager
   * call to honor `createdAtOffsetMs` in the fixture. MemoryManager assigns
   * `createdAt = Date.now()` unconditionally, which is correct for real
   * runtime writes but defeats fixtures that need "3 weeks ago" records for
   * Scenario 3.3 (memory timing fitness). Reported so tests can assert the
   * patch actually happened.
   */
  timestampPatches: Array<{ recordId: string; originalCreatedAt: number; patchedCreatedAt: number }>;
}

export async function runSeed(args: CliArgs): Promise<SeedSummary> {
  const absFixture = isAbsolute(args.fixturePath)
    ? args.fixturePath
    : resolve(process.cwd(), args.fixturePath);
  const raw = await readFile(absFixture, "utf-8");
  const fixture = JSON.parse(raw) as FixtureFile;

  if (!fixture.fixtureId) throw new Error("fixture missing fixtureId");
  if (!fixture.userId) throw new Error("fixture missing userId");
  if (!Array.isArray(fixture.candidates) || fixture.candidates.length === 0) {
    throw new Error("fixture has no candidates");
  }

  // Capture every memory event the manager emits, so dry-run output and test
  // assertions can see what the firewall said.
  const events: MemoryEvent[] = [];
  const adapter = args.dryRun ? undefined : new JsonlPersistenceAdapter(args.baseDir);
  const manager = new MemoryManager((evt) => { events.push(evt); }, {}, adapter);

  const summary: SeedSummary = {
    fixtureId: fixture.fixtureId,
    userId: fixture.userId,
    attempted: 0,
    written: 0,
    rejectedByFirewall: 0,
    skipped: 0,
    verdicts: [],
    timestampPatches: [],
  };

  // Map of recordId -> desired seededCreatedAt, used by the post-write
  // timestamp patch pass below. We accumulate it during the write loop
  // instead of re-reading fixtures, so dry-run gets the same inventory.
  const desiredCreatedAtByRecordId = new Map<string, number>();

  // Map of generated recordId -> fixture-pinned recordId. When a fixture
  // provides an explicit `recordId`, we let MemoryManager generate its own
  // UUID (so all firewall/event/decay behaviors run as normal), then
  // rewrite the on-disk id to the fixture-pinned value during the timestamp
  // patch pass. This keeps idempotency re-runs deterministic.
  const idRewriteByGenerated = new Map<string, string>();

  // Idempotency set: which ids are already on disk? Dry-run skips this to
  // mirror "no writes anywhere" semantics.
  const existingIds = args.dryRun ? new Set<string>() : readExistingIds(args.baseDir);

  for (const spec of fixture.candidates) {
    summary.attempted += 1;
    const pinnedId = spec.recordId;

    // Idempotent skip: fixture-pinned id already on disk. Report as a
    // no-op verdict so the operator sees it but exit code stays clean.
    if (pinnedId && existingIds.has(pinnedId)) {
      summary.skipped += 1;
      summary.verdicts.push({
        summary: spec.summary.slice(0, 80),
        verdict: { allowed: true, reason: `skipped: recordId=${pinnedId} already on disk` },
        recordId: pinnedId,
        skipped: true,
      });
      continue;
    }

    const candidate = toCandidate(spec, args.nowMs);
    const sessionId = spec.metadata?.sessionId ?? `${fixture.fixtureId}-default-session`;

    const { record, firewallVerdict } = manager.writeEpisodic(
      fixture.userId,
      sessionId,
      candidate,
    );

    summary.verdicts.push({
      summary: spec.summary.slice(0, 80),
      verdict: firewallVerdict,
      recordId: record ? (pinnedId ?? record.id) : null,
    });

    if (record) {
      summary.written += 1;
      const effectiveId = pinnedId ?? record.id;
      desiredCreatedAtByRecordId.set(effectiveId, candidate._seededCreatedAt);
      if (pinnedId && pinnedId !== record.id) {
        idRewriteByGenerated.set(record.id, pinnedId);
      }
    } else {
      summary.rejectedByFirewall += 1;
    }
  }

  // Post-write timestamp patch pass. MemoryManager.writeEpisodic assigns
  // createdAt/updatedAt/lastAccessedAt to Date.now() unconditionally — the
  // correct behavior for real runtime writes. But Scenario 3.3 needs
  // backdated records (e.g. 3 weeks ago) so MemoryFirewall timingFitScore
  // has something to score against. We rewrite the timestamps on disk after
  // the writes land. Skipped entirely on --dry-run.
  if (!args.dryRun && desiredCreatedAtByRecordId.size > 0) {
    const episodicPath = resolve(args.baseDir, "episodic.jsonl");
    summary.timestampPatches = await patchTimestampsInJsonl(
      episodicPath,
      desiredCreatedAtByRecordId,
      idRewriteByGenerated,
    );
  }

  return summary;
}

/**
 * Rewrite selected records' timestamps in the episodic JSONL file.
 *
 * Contract:
 *   - Only rewrites records whose id appears in `patches`.
 *   - All other lines (unmatched records, tombstones, blank lines) are
 *     preserved verbatim, including trailing newlines.
 *   - Preserves field order by using key replacement rather than
 *     deserialize+reserialize, so the patched line remains a minimal diff
 *     of the original.
 *   - Writes via temp file + rename to avoid corrupting the JSONL when
 *     interrupted mid-write.
 */
async function patchTimestampsInJsonl(
  path: string,
  patches: Map<string, number>,
  idRewrites: Map<string, string>,
): Promise<Array<{ recordId: string; originalCreatedAt: number; patchedCreatedAt: number }>> {
  const { readFile: readFileAsync, writeFile: writeFileAsync, rename } = await import("node:fs/promises");
  const original = await readFileAsync(path, "utf-8");
  const lines = original.split("\n");
  const applied: Array<{ recordId: string; originalCreatedAt: number; patchedCreatedAt: number }> = [];

  const patched = lines.map((line) => {
    if (!line.trim()) return line;
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(line);
    } catch {
      // Not valid JSON — leave it alone rather than corrupt the file.
      return line;
    }

    const generatedId = typeof parsed.id === "string" ? parsed.id : undefined;
    if (!generatedId) return line;

    const rewrittenId = idRewrites.get(generatedId) ?? generatedId;
    const target = patches.get(rewrittenId) ?? patches.get(generatedId);
    if (target == null) return line;

    const originalCreatedAt = typeof parsed.createdAt === "number" ? parsed.createdAt : 0;
    parsed.createdAt = target;
    // Also update updatedAt if it matched the createdAt (fresh write) so the
    // record keeps "created == updated" invariant at write time.
    if (typeof parsed.updatedAt === "number" && parsed.updatedAt === originalCreatedAt) {
      parsed.updatedAt = target;
    }
    // lastAccessedAt is set to "now" on fresh writes (same as createdAt). For
    // backdated fixtures that's wrong: MemoryFirewall timingFitScore uses
    // lastAccessedAt to reason about "was this memory recently touched". We
    // rewrite it in lockstep with createdAt so backdated records also look
    // untouched-for-N-weeks, not just created-N-weeks-ago-but-just-read.
    if (typeof parsed.lastAccessedAt === "number" && parsed.lastAccessedAt === originalCreatedAt) {
      parsed.lastAccessedAt = target;
    }
    // Apply id rewrite AFTER createdAt patch so the recorded id in `applied`
    // is the fixture-pinned one. This is what idempotency checks will see.
    if (rewrittenId !== generatedId) {
      parsed.id = rewrittenId;
    }

    applied.push({ recordId: rewrittenId, originalCreatedAt, patchedCreatedAt: target });
    return JSON.stringify(parsed);
  });

  const tempPath = `${path}.seed-tmp`;
  await writeFileAsync(tempPath, patched.join("\n"), "utf-8");
  await rename(tempPath, path);
  return applied;
}

/**
 * Idempotency support: read all record ids already present in the episodic
 * JSONL file at `baseDir`, taking tombstones into account. A second seed run
 * against the same --base-dir can then skip any candidate whose fixture-pinned
 * `recordId` is already on disk.
 *
 * Tombstones (`{"op":"delete","id":"..."}`) remove the id from the live set,
 * matching JsonlPersistenceAdapter's own replay semantics — we don't want a
 * previously-deleted record to block re-seeding.
 *
 * Missing file is treated as an empty set.
 */
function readExistingIds(baseDir: string): Set<string> {
  const ids = new Set<string>();
  const path = join(baseDir, "episodic.jsonl");
  let raw: string;
  try {
    raw = readFileSync(path, "utf-8");
  } catch (err: unknown) {
    // ENOENT → no prior seeds, empty set.
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return ids;
    throw err;
  }
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      // Corrupt line — skip silently; JsonlPersistenceAdapter does the same.
      continue;
    }
    if (typeof parsed !== "object" || parsed === null) continue;
    const obj = parsed as { op?: string; id?: string };
    if (obj.op === "delete" && typeof obj.id === "string") {
      ids.delete(obj.id);
    } else if (obj.op === "clear_session") {
      // We can't selectively remove by session without full records; safest
      // is to clear the set so subsequent seeds will re-write. Fixture use
      // cases should not normally mix with clear_session operations.
      ids.clear();
    } else if (typeof obj.id === "string") {
      ids.add(obj.id);
    }
  }
  return ids;
}

function formatSummary(s: SeedSummary, dryRun: boolean): string {
  const lines = [
    "",
    `Fixture: ${s.fixtureId}`,
    `User:    ${s.userId}`,
    `Mode:    ${dryRun ? "DRY-RUN (no disk writes)" : "WRITE"}`,
    `Attempted:        ${s.attempted}`,
    `Written:          ${s.written}`,
    `Rejected:         ${s.rejectedByFirewall}`,
    `Skipped:          ${s.skipped}`,
    "",
    "Per-candidate firewall verdicts:",
  ];
  for (const v of s.verdicts) {
    const status = v.skipped
      ? `SKIP ${v.recordId}`
      : v.recordId
        ? `OK ${v.recordId}`
        : "REJECTED";
    lines.push(`  [${status}] ${v.summary}`);
    lines.push(`    allowed=${v.verdict.allowed} reason=${v.verdict.reason ?? "n/a"}`);
  }
  if (s.timestampPatches.length > 0) {
    lines.push("");
    lines.push("Timestamp patches (createdAt rewritten for backdated fixtures):");
    for (const p of s.timestampPatches) {
      const ageMs = p.originalCreatedAt - p.patchedCreatedAt;
      const ageDays = (ageMs / 86_400_000).toFixed(1);
      lines.push(`  ${p.recordId}: ${p.originalCreatedAt} → ${p.patchedCreatedAt} (backdated ${ageDays}d)`);
    }
  }
  return lines.join("\n");
}

async function main(): Promise<void> {
  let args: CliArgs;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(`Error: ${(err as Error).message}\n`);
    printHelp();
    process.exit(2);
  }

  const summary = await runSeed(args);
  process.stdout.write(formatSummary(summary, args.dryRun) + "\n");

  // Non-zero exit if any record was rejected, so CI / wrapping shell
  // scripts can treat fixture seeding as a verifiable preflight step.
  if (summary.rejectedByFirewall > 0) process.exit(3);
}

// Allow tests to import runSeed without auto-running main.
const isDirectInvocation =
  typeof process !== "undefined" &&
  process.argv[1] &&
  process.argv[1].endsWith("seed-memory.ts");

if (isDirectInvocation) {
  main().catch((err) => {
    process.stderr.write(`Seed failed: ${(err as Error).stack ?? err}\n`);
    process.exit(1);
  });
}
