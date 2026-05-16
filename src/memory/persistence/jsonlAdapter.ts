/**
 * JSONL Persistence Adapter — stores MemoryRecords as append-only JSONL files.
 *
 * Storage layout:
 *   artifacts/memory/working.jsonl
 *   artifacts/memory/episodic.jsonl
 *   artifacts/memory/profile.jsonl
 *
 * Each line is either a MemoryRecord JSON or a tombstone:
 *   { "op": "delete", "id": "..." }
 *   { "op": "clear_session", "userId": "...", "sessionId": "..." }
 *
 * On loadAll(), the file is replayed to reconstruct live state.
 */

import { readFileSync, appendFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import type {
  MemoryPersistenceAdapter,
  MemorySnapshot,
  MemoryRecord,
  MemoryLayer,
  PersistenceOp,
} from "../memoryTypes.js";

type JournalEntry =
  | (MemoryRecord & { op?: undefined })
  | { op: "delete"; id: string }
  | { op: "clear_session"; userId: string; sessionId: string };

const LAYER_FILES: Record<string, string> = {
  working: "working.jsonl",
  episodic: "episodic.jsonl",
  profile: "profile.jsonl",
};

export class JsonlPersistenceAdapter implements MemoryPersistenceAdapter {
  private readonly dir: string;

  /**
   * Doc 33 §5.1 Risk 3: tracks how many malformed JSONL lines were skipped
   * during the most recent `loadAll(layer)` call, per layer. Hydrate path
   * (MemoryManager.hydrate) and tests can read this for diagnostics.
   * Cleared (delete entry) on a clean load; populated on malformed lines.
   */
  private readonly lastMalformedCounts = new Map<string, number>();

  /**
   * Public read-only accessor for the most recent malformed-line counts.
   * Returns the count for the given layer, or 0 if last load was clean.
   */
  getLastMalformedCount(layer: MemoryLayer | string): number {
    return this.lastMalformedCounts.get(layer) ?? 0;
  }

  constructor(baseDir = "artifacts/memory") {
    this.dir = baseDir;
    mkdirSync(this.dir, { recursive: true });
  }

  async loadAll(): Promise<MemorySnapshot> {
    const working = this.loadLayer("working");
    const episodic = this.loadLayer("episodic");
    const profile = this.loadLayer("profile");

    const workingMap = new Map<string, MemoryRecord[]>();
    for (const r of working) {
      const key = `${r.userId}::${r.metadata.sessionId ?? "default"}`;
      if (!workingMap.has(key)) workingMap.set(key, []);
      workingMap.get(key)!.push(r);
    }

    const episodicMap = new Map<string, MemoryRecord[]>();
    for (const r of episodic) {
      if (!episodicMap.has(r.userId)) episodicMap.set(r.userId, []);
      episodicMap.get(r.userId)!.push(r);
    }

    const profileMap = new Map<string, MemoryRecord[]>();
    for (const r of profile) {
      if (!profileMap.has(r.userId)) profileMap.set(r.userId, []);
      profileMap.get(r.userId)!.push(r);
    }

    return {
      working: Array.from(workingMap.entries()).map(([key, records]) => ({ key, records })),
      episodic: Array.from(episodicMap.entries()).map(([userId, records]) => ({ userId, records })),
      profile: Array.from(profileMap.entries()).map(([userId, records]) => ({ userId, records })),
    };
  }

  async persist(delta: PersistenceOp): Promise<void> {
    const layer = delta.op === "clear_session" ? "working" : delta.layer;
    const file = this.filePath(layer);

    if (delta.op === "upsert") {
      appendFileSync(file, JSON.stringify(delta.record) + "\n");
    } else if (delta.op === "delete") {
      appendFileSync(file, JSON.stringify({ op: "delete", id: delta.recordId }) + "\n");
    } else if (delta.op === "clear_session") {
      appendFileSync(file, JSON.stringify({ op: "clear_session", userId: delta.userId, sessionId: delta.sessionId }) + "\n");
    }
  }

  async flush(): Promise<void> {
    // JSONL is append-only, no buffering needed
  }

  private loadLayer(layer: string): MemoryRecord[] {
    const file = this.filePath(layer as MemoryLayer);
    if (!existsSync(file)) return [];

    const content = readFileSync(file, "utf-8");
    const lines = content.split("\n").filter((l) => l.trim().length > 0);

    const live = new Map<string, MemoryRecord>();
    const deletedIds = new Set<string>();
    const clearedSessions = new Set<string>();
    let malformedCount = 0;
    const malformedSamples: string[] = [];

    for (let lineNum = 0; lineNum < lines.length; lineNum++) {
      const line = lines[lineNum];
      try {
        const entry: JournalEntry = JSON.parse(line);

        if (entry.op === "delete") {
          deletedIds.add(entry.id);
          live.delete(entry.id);
        } else if (entry.op === "clear_session") {
          const key = `${entry.userId}::${entry.sessionId}`;
          clearedSessions.add(key);
          for (const [id, r] of live) {
            if (r.userId === entry.userId && r.metadata.sessionId === entry.sessionId) {
              live.delete(id);
            }
          }
        } else {
          const record = entry as MemoryRecord;
          if (!deletedIds.has(record.id)) {
            const sessionKey = `${record.userId}::${record.metadata.sessionId ?? ""}`;
            if (!clearedSessions.has(sessionKey)) {
              live.set(record.id, record);
            }
          }
        }
      } catch (err) {
        // Doc 33 §5.1 Risk 3: malformed JSONL lines must be observable, not silently dropped.
        malformedCount += 1;
        if (malformedSamples.length < 3) {
          const truncated = line.length > 80 ? line.slice(0, 80) + "..." : line;
          const errMsg = err instanceof Error ? err.message : String(err);
          malformedSamples.push(`L${lineNum + 1}: ${errMsg} | sample: ${truncated}`);
        }
      }
    }

    if (malformedCount > 0) {
      this.lastMalformedCounts.set(layer, malformedCount);
      console.warn(
        `[JsonlPersistenceAdapter] loadAll(${layer}): ${malformedCount} malformed line(s) skipped. ` +
          `Samples: ${malformedSamples.join(" || ")}`,
      );
    } else {
      this.lastMalformedCounts.delete(layer);
    }

    return Array.from(live.values());
  }

  private filePath(layer: MemoryLayer | string): string {
    const fileName = LAYER_FILES[layer] ?? `${layer}.jsonl`;
    return join(this.dir, fileName);
  }
}
