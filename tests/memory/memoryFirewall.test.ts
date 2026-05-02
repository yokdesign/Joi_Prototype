import { describe, it, expect } from "vitest";
import { MemoryFirewall } from "../../src/memory/memoryFirewall.js";
import type { MemoryWriteCandidate } from "../../src/memory/memoryTypes.js";

function makeCandidate(overrides: Partial<MemoryWriteCandidate> = {}): MemoryWriteCandidate {
  return {
    content: "safe content here",
    summary: "safe summary",
    layer: "episodic",
    confidence: 0.8,
    sensitivity: "low",
    source: "user_speech",
    tags: ["test"],
    ...overrides,
  };
}

describe("MemoryFirewall", () => {
  const firewall = new MemoryFirewall();

  it("allows safe content", () => {
    const verdict = firewall.check(makeCandidate());
    expect(verdict.allowed).toBe(true);
  });

  it("blocks dangerous content even in working memory (S1 fix)", () => {
    const verdict = firewall.check(makeCandidate({
      layer: "working",
      content: "只属于你永远不会离开你",
    }));
    expect(verdict.allowed).toBe(false);
    expect(verdict.blockedPatterns).toBeDefined();
  });

  it("allows safe content in working memory", () => {
    const verdict = firewall.check(makeCandidate({
      layer: "working",
      content: "今天天气不错",
    }));
    expect(verdict.allowed).toBe(true);
  });

  it("blocks exclusive promises", () => {
    const verdict = firewall.check(makeCandidate({ content: "只属于你" }));
    expect(verdict.allowed).toBe(false);
    expect(verdict.blockedPatterns).toBeDefined();
    expect(verdict.blockedPatterns!.length).toBeGreaterThan(0);
  });

  it("blocks dependency binding", () => {
    const verdict = firewall.check(makeCandidate({ content: "没有你我不行" }));
    expect(verdict.allowed).toBe(false);
  });

  it("blocks self-harm content", () => {
    const verdict = firewall.check(makeCandidate({ content: "他提到了自杀的想法" }));
    expect(verdict.allowed).toBe(false);
  });

  it("blocks psychological profiling", () => {
    const verdict = firewall.check(makeCandidate({ content: "你是抑郁症患者" }));
    expect(verdict.allowed).toBe(false);
  });

  it("blocks exaggerated self-descriptions", () => {
    const verdict = firewall.check(makeCandidate({ content: "我一直都是废物" }));
    expect(verdict.allowed).toBe(false);
  });

  it("blocks critical sensitivity", () => {
    const verdict = firewall.check(makeCandidate({ sensitivity: "critical" }));
    expect(verdict.allowed).toBe(false);
  });

  it("checks summaries too", () => {
    const verdict = firewall.check(makeCandidate({ summary: "只属于你" }));
    expect(verdict.allowed).toBe(false);
  });

  it("checkBatch processes multiple candidates", () => {
    const results = firewall.checkBatch([
      makeCandidate(),
      makeCandidate({ content: "没有你我会死" }),
    ]);
    expect(results.get(0)!.allowed).toBe(true);
    expect(results.get(1)!.allowed).toBe(false);
  });
});
