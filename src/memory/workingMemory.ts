/**
 * Working Memory — current session short-lived context.
 *
 * 10_Memory_Architecture §4.1: "Short-lived context inside the current session window."
 * Records are session-scoped and evicted when capacity is exceeded (oldest first).
 */

import { randomUUID } from "node:crypto";
import type {
  MemoryRecord,
  MemoryQuery,
  MemoryRetrievalResult,
  MemoryWriteCandidate,
  MemoryConfig,
  SensitivityLevel,
} from "./memoryTypes.js";
import { DEFAULT_MEMORY_CONFIG, SENSITIVITY_ORDER } from "./memoryTypes.js";

export class WorkingMemory {
  private readonly records = new Map<string, MemoryRecord[]>();
  private readonly maxItems: number;

  constructor(config: Partial<MemoryConfig> = {}) {
    this.maxItems = config.workingMemoryMaxItems ?? DEFAULT_MEMORY_CONFIG.workingMemoryMaxItems;
  }

  write(userId: string, sessionId: string, candidate: MemoryWriteCandidate): MemoryRecord {
    const now = Date.now();
    const record: MemoryRecord = {
      id: randomUUID(),
      userId,
      layer: "working",
      content: candidate.content,
      summary: candidate.summary,
      rawExcerpt: candidate.rawExcerpt,
      confidence: candidate.confidence,
      sensitivity: candidate.sensitivity,
      createdAt: now,
      updatedAt: now,
      lastAccessedAt: now,
      decayPolicy: "session_bound",
      source: candidate.source,
      tags: candidate.tags,
      metadata: {
        ...candidate.metadata,
        sessionId,
      },
    };

    const key = this.storageKey(userId, sessionId);
    const bucket = this.records.get(key) ?? [];
    bucket.push(record);

    if (bucket.length > this.maxItems) {
      bucket.splice(0, bucket.length - this.maxItems);
    }

    this.records.set(key, bucket);
    return record;
  }

  retrieve(query: MemoryQuery): MemoryRetrievalResult {
    const key = this.storageKey(query.userId, query.sessionId ?? "");
    const bucket = this.records.get(key) ?? [];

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

    if (query.recencyBias !== false) {
      filtered.sort((a, b) => b.createdAt - a.createdAt);
    }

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

  getAll(userId: string, sessionId: string): MemoryRecord[] {
    return [...(this.records.get(this.storageKey(userId, sessionId)) ?? [])];
  }

  count(userId: string, sessionId: string): number {
    return (this.records.get(this.storageKey(userId, sessionId)) ?? []).length;
  }

  clearSession(userId: string, sessionId: string): number {
    const key = this.storageKey(userId, sessionId);
    const count = (this.records.get(key) ?? []).length;
    this.records.delete(key);
    return count;
  }

  private storageKey(userId: string, sessionId: string): string {
    return `${userId}::${sessionId}`;
  }
}
