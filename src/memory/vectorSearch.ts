/**
 * Vector Search — mock implementation for memory retrieval ranking.
 *
 * MockVectorSearch uses character bigram Jaccard similarity as a
 * zero-dependency approximation. A real implementation would delegate
 * to EmbeddingProvider for dense vector similarity.
 *
 * 10_Memory_Architecture §7: "Retrieval should favor semantic relevance."
 */

import type { MemoryRecord, VectorSearchProvider, EmbeddingProvider } from "./memoryTypes.js";

function bigramSet(text: string): Set<string> {
  const s = new Set<string>();
  const normalized = text.toLowerCase();
  for (let i = 0; i < normalized.length - 1; i++) {
    s.add(normalized.slice(i, i + 2));
  }
  return s;
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export class MockVectorSearch implements VectorSearchProvider {
  search(query: string, records: MemoryRecord[], topK: number): MemoryRecord[] {
    const queryBigrams = bigramSet(query);

    const scored = records.map((record) => {
      const textBigrams = bigramSet(record.content + " " + record.summary);
      const sim = jaccardSimilarity(queryBigrams, textBigrams);
      const recencyBoost = 1 + Math.log1p((record.lastAccessedAt ?? record.createdAt) / 1e13);
      const confidenceBoost = record.confidence;
      return { record, score: sim * recencyBoost * confidenceBoost };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topK).map((s) => s.record);
  }
}

/**
 * Mock embedding provider — returns a fixed-dimension random-ish vector
 * derived from character codes. For testing only.
 */
export class MockEmbeddingProvider implements EmbeddingProvider {
  readonly dimensions = 64;

  async embed(text: string): Promise<number[]> {
    const vec = new Array<number>(this.dimensions).fill(0);
    for (let i = 0; i < text.length; i++) {
      vec[i % this.dimensions] += text.charCodeAt(i) / 65536;
    }
    const magnitude = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1;
    return vec.map((v) => v / magnitude);
  }
}
