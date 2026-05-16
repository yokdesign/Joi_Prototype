/**
 * Profile Memory — stable preferences, names, habits, and boundaries.
 *
 * 10_Memory_Architecture §4.3: "Stable preferences, names, habits, and boundaries."
 *
 * Profile records have long lifetimes, low decay, and support explicit correction.
 * They are user-scoped (not session-scoped).
 */

import { randomUUID } from "node:crypto";
import type {
  MemoryRecord,
  MemoryQuery,
  MemoryRetrievalResult,
  MemoryWriteCandidate,
  MemoryConfig,
} from "./memoryTypes.js";
import { DEFAULT_MEMORY_CONFIG, SENSITIVITY_ORDER } from "./memoryTypes.js";

export class ProfileMemory {
  private readonly records = new Map<string, MemoryRecord[]>();
  private readonly maxItems: number;

  constructor(config: Partial<MemoryConfig> = {}) {
    this.maxItems = config.profileMemoryMaxItems ?? DEFAULT_MEMORY_CONFIG.profileMemoryMaxItems;
  }

  write(userId: string, candidate: MemoryWriteCandidate): MemoryRecord {
    const now = Date.now();
    const record: MemoryRecord = {
      id: randomUUID(),
      userId,
      layer: "profile",
      content: candidate.content,
      summary: candidate.summary,
      rawExcerpt: candidate.rawExcerpt,
      confidence: candidate.confidence,
      sensitivity: candidate.sensitivity,
      createdAt: now,
      updatedAt: now,
      lastAccessedAt: now,
      decayPolicy: "never",
      source: candidate.source,
      tags: candidate.tags,
      metadata: candidate.metadata ?? {},
    };

    const bucket = this.records.get(userId) ?? [];

    const existing = this.findDuplicate(bucket, candidate);
    if (existing) {
      existing.content = candidate.content;
      existing.summary = candidate.summary;
      existing.confidence = Math.max(existing.confidence, candidate.confidence);
      existing.updatedAt = now;
      existing.lastAccessedAt = now;
      if (candidate.source === "explicit_correction") {
        existing.source = "explicit_correction";
      }
      return existing;
    }

    bucket.push(record);

    if (bucket.length > this.maxItems) {
      this.evictLowestConfidence(bucket);
    }

    this.records.set(userId, bucket);
    return record;
  }

  retrieve(query: MemoryQuery): MemoryRetrievalResult {
    const bucket = this.records.get(query.userId) ?? [];

    let filtered = bucket.filter((r) => {
      if (query.minConfidence !== undefined && r.confidence < query.minConfidence) return false;
      if (query.maxSensitivity !== undefined) {
        if (SENSITIVITY_ORDER[r.sensitivity] > SENSITIVITY_ORDER[query.maxSensitivity]) return false;
      }
      if (query.tags && query.tags.length > 0) {
        if (!query.tags.some((t) => r.tags.includes(t))) return false;
      }
      return true;
    });

    filtered.sort((a, b) => b.confidence - a.confidence);

    const limit = query.limit ?? 20;
    const sliced = filtered.slice(0, limit);

    sliced.forEach((r) => {
      r.lastAccessedAt = Date.now();
    });

    return {
      records: sliced,
      totalMatched: filtered.length,
      query,
      retrievedAt: Date.now(),
      recall_style: "implicit",
    };
  }

  correct(userId: string, recordId: string, patch: { content?: string; summary?: string; confidence?: number }): boolean {
    const bucket = this.records.get(userId);
    if (!bucket) return false;
    const record = bucket.find((r) => r.id === recordId);
    if (!record) return false;

    if (patch.content !== undefined) record.content = patch.content;
    if (patch.summary !== undefined) record.summary = patch.summary;
    if (patch.confidence !== undefined) record.confidence = patch.confidence;
    record.updatedAt = Date.now();
    record.source = "explicit_correction";
    return true;
  }

  getAll(userId: string): MemoryRecord[] {
    return [...(this.records.get(userId) ?? [])];
  }

  count(userId: string): number {
    return (this.records.get(userId) ?? []).length;
  }

  remove(userId: string, recordId: string): boolean {
    const bucket = this.records.get(userId);
    if (!bucket) return false;
    const idx = bucket.findIndex((r) => r.id === recordId);
    if (idx === -1) return false;
    bucket.splice(idx, 1);
    return true;
  }

  private findDuplicate(bucket: MemoryRecord[], candidate: MemoryWriteCandidate): MemoryRecord | undefined {
    if (candidate.tags.length === 0) return undefined;
    return bucket.find((r) =>
      r.tags.length > 0 && r.tags.some((t) => candidate.tags.includes(t)) && r.summary === candidate.summary
    );
  }

  private evictLowestConfidence(bucket: MemoryRecord[]): void {
    let lowestIdx = 0;
    let lowestConf = Infinity;

    for (let i = 0; i < bucket.length; i++) {
      if (bucket[i].confidence < lowestConf) {
        lowestConf = bucket[i].confidence;
        lowestIdx = i;
      }
    }

    bucket.splice(lowestIdx, 1);
  }

  /**
   * Restore a record from persistence — bypass the write path entirely.
   *
   * Doc 33 §3.1: keep the original id, createdAt, updatedAt, lastAccessedAt,
   * confidence, sensitivity, tags, metadata. Do NOT regenerate id, do NOT
   * run firewall, do NOT apply decay, do NOT emit event, do NOT run
   * `findDuplicate` merge (write path's de-duplication is intentional for
   * fresh writes; on hydrate we restore exactly what disk has). Eviction
   * policy matches `write()` — `evictLowestConfidence`.
   *
   * Returns `true` on restore. Profile records are user-scoped, so restore
   * always succeeds at the layer level provided `record.userId` is non-empty.
   */
  restore(record: MemoryRecord): boolean {
    if (typeof record.userId !== "string" || record.userId.length === 0) {
      return false;
    }
    const bucket = this.records.get(record.userId) ?? [];
    bucket.push(record);
    if (bucket.length > this.maxItems) {
      this.evictLowestConfidence(bucket);
    }
    this.records.set(record.userId, bucket);
    return true;
  }
}
