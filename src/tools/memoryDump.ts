/**
 * CLI: Dump current JSONL memory files to stdout as a human-readable summary.
 * Usage: npx tsx src/tools/memoryDump.ts [--dir artifacts/memory]
 */

import { JsonlPersistenceAdapter } from "../memory/persistence/jsonlAdapter.js";

async function main(): Promise<void> {
  const dirIdx = process.argv.indexOf("--dir");
  const dir = dirIdx >= 0 ? process.argv[dirIdx + 1] : "artifacts/memory";

  const adapter = new JsonlPersistenceAdapter(dir);
  const snapshot = await adapter.loadAll();

  console.log("=== Memory Dump ===\n");

  console.log(`Working Memory (${snapshot.working.length} buckets):`);
  for (const bucket of snapshot.working) {
    console.log(`  [${bucket.key}] ${bucket.records.length} records`);
    for (const r of bucket.records) {
      console.log(`    - ${r.id} | ${r.summary.slice(0, 80)} | conf=${r.confidence} sens=${r.sensitivity}`);
    }
  }

  console.log(`\nEpisodic Memory (${snapshot.episodic.length} users):`);
  for (const group of snapshot.episodic) {
    console.log(`  [${group.userId}] ${group.records.length} records`);
    for (const r of group.records) {
      console.log(`    - ${r.id} | ${r.summary.slice(0, 80)} | conf=${r.confidence}`);
    }
  }

  console.log(`\nProfile Memory (${snapshot.profile.length} users):`);
  for (const group of snapshot.profile) {
    console.log(`  [${group.userId}] ${group.records.length} records`);
    for (const r of group.records) {
      console.log(`    - ${r.id} | ${r.summary.slice(0, 80)} | conf=${r.confidence}`);
    }
  }

  const total =
    snapshot.working.reduce((s, b) => s + b.records.length, 0) +
    snapshot.episodic.reduce((s, g) => s + g.records.length, 0) +
    snapshot.profile.reduce((s, g) => s + g.records.length, 0);
  console.log(`\nTotal live records: ${total}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
