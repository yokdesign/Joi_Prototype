/**
 * Episodic Memory — concrete events and interaction episodes.
 *
 * 10_Memory_Architecture §4.2: "Concrete events and interaction episodes."
 *
 * Cross-turn / cross-session storage. Records persist beyond a single session
 * and support decay, recency-biased retrieval, and correction.
 */

import { randomUUID } from "node:crypto";
import type {
  MemoryRecord,
  MemoryQuery,
  MemoryRetrievalResult,
  MemoryWriteCandidate,
  MemoryConfig,
  DecayPolicy,
} from "./memoryTypes.js";
import { DEFAULT_MEMORY_CONFIG, SENSITIVITY_ORDER } from "./memoryTypes.js";

export class EpisodicMemory {
  private readonly records = new Map<string, MemoryRecord[]>();
  private readonly maxItems: number;
  private readonly defaultDecay: DecayPolicy;

  constructor(config: Partial<MemoryConfig> = {}) {
    this.maxItems = config.episodicMemoryMaxItems ?? DEFAULT_MEMORY_CONFIG.episodicMemoryMaxItems;
    this.defaultDecay = config.defaultDecayPolicy ?? DEFAULT_MEMORY_CONFIG.defaultDecayPolicy;
  }

  write(userId: string, candidate: MemoryWriteCandidate): MemoryRecord {
    const now = Date.now();
    const record: MemoryRecord = {
      id: randomUUID(),
      userId,
      layer: "episodic",
      content: candidate.content,
      summary: candidate.summary,
      rawExcerpt: candidate.rawExcerpt,
      confidence: candidate.confidence,
      sensitivity: candidate.sensitivity,
      createdAt: now,
      updatedAt: now,
      lastAccessedAt: now,
      decayPolicy: this.defaultDecay,
      source: candidate.source,
      tags: candidate.tags,
      metadata: candidate.metadata ?? {},
    };

    const bucket = this.records.get(userId) ?? [];
    bucket.push(record);

    if (bucket.length > this.maxItems) {
      this.evictLowestValue(bucket);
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

    filtered = this.applyDecay(filtered);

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

  private applyDecay(records: MemoryRecord[]): MemoryRecord[] {
    const now = Date.now();
    const ONE_DAY = 86_400_000;

    return records.filter((r) => {
      if (r.decayPolicy === "never") return true;
      if (r.decayPolicy === "session_bound") return true;

      const ageMs = now - r.createdAt;
      const ageDays = ageMs / ONE_DAY;

      if (r.decayPolicy === "linear") {
        const decayed = r.confidence - ageDays * 0.01;
        return decayed > 0.1;
      }

      if (r.decayPolicy === "exponential") {
        const decayed = r.confidence * Math.exp(-0.02 * ageDays);
        return decayed > 0.1;
      }

      return true;
    });
  }

  private evictLowestValue(bucket: MemoryRecord[]): void {
    let lowestIdx = 0;
    let lowestScore = Infinity;

    for (let i = 0; i < bucket.length; i++) {
      const r = bucket[i];
      const recency = r.lastAccessedAt ?? r.createdAt;
      const score = r.confidence * 0.5 + (recency / Date.now()) * 0.5;
      if (score < lowestScore) {
        lowestScore = score;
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
   * run firewall, do NOT apply decay (decay is applied at retrieve time per
   * Doc 33 Risk 5). Eviction policy matches `write()` — `evictLowestValue`
   * (confidence × recency weighted score, lowest evicted).
   *
   * Returns `true` on restore. Episodic records are user-scoped (no sessionId
   * required), so restore always succeeds at the layer level provided
   * `record.userId` is non-empty.
   */
  restore(record: MemoryRecord): boolean {
    if (typeof record.userId !== "string" || record.userId.length === 0) {
      return false;
    }
    const bucket = this.records.get(record.userId) ?? [];
    bucket.push(record);
    if (bucket.length > this.maxItems) {
      this.evictLowestValue(bucket);
    }
    this.records.set(record.userId, bucket);
    return true;
  }
}