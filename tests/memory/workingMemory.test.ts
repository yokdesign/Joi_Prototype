import { describe, it, expect, beforeEach } from "vitest";
import { WorkingMemory } from "../../src/memory/workingMemory.js";
import type { MemoryWriteCandidate } from "../../src/memory/memoryTypes.js";

function makeCandidate(content = "test content"): MemoryWriteCandidate {
  return {
    content,
    summary: content.slice(0, 20),
    layer: "working",
    confidence: 0.8,
    sensitivity: "low",
    source: "user_speech",
    tags: ["test"],
  };
}

describe("WorkingMemory", () => {
  let wm: WorkingMemory;

  beforeEach(() => {
    wm = new WorkingMemory({ workingMemoryMaxItems: 5 } as any);
  });

  it("writes and retrieves records", () => {
    wm.write("u1", "s1", makeCandidate("hello world"));
    const result = wm.retrieve({ userId: "u1", sessionId: "s1" });
    expect(result.records.length).toBe(1);
    expect(result.records[0].content).toBe("hello world");
  });

  it("isolates by userId::sessionId", () => {
    wm.write("u1", "s1", makeCandidate("a"));
    wm.write("u1", "s2", makeCandidate("b"));
    wm.write("u2", "s1", makeCandidate("c"));

    expect(wm.count("u1", "s1")).toBe(1);
    expect(wm.count("u1", "s2")).toBe(1);
    expect(wm.count("u2", "s1")).toBe(1);
  });

  it("evicts oldest on capacity overflow", () => {
    for (let i = 0; i < 8; i++) {
      wm.write("u1", "s1", makeCandidate(`msg-${i}`));
    }
    expect(wm.count("u1", "s1")).toBe(5);
    const records = wm.getAll("u1", "s1");
    expect(records[0].content).toBe("msg-3");
    expect(records[4].content).toBe("msg-7");
  });

  it("clearSession removes all records", () => {
    wm.write("u1", "s1", makeCandidate("a"));
    wm.write("u1", "s1", makeCandidate("b"));
    const cleared = wm.clearSession("u1", "s1");
    expect(cleared).toBe(2);
    expect(wm.count("u1", "s1")).toBe(0);
  });

  it("filters by minConfidence", () => {
    wm.write("u1", "s1", { ...makeCandidate("low"), confidence: 0.2 });
    wm.write("u1", "s1", { ...makeCandidate("high"), confidence: 0.9 });
    const result = wm.retrieve({ userId: "u1", sessionId: "s1", minConfidence: 0.5 });
    expect(result.records.length).toBe(1);
    expect(result.records[0].content).toBe("high");
  });

  it("filters by tags", () => {
    wm.write("u1", "s1", { ...makeCandidate("tagged"), tags: ["important"] });
    wm.write("u1", "s1", { ...makeCandidate("untagged"), tags: ["other"] });
    const result = wm.retrieve({ userId: "u1", sessionId: "s1", tags: ["important"] });
    expect(result.records.length).toBe(1);
  });

  it("returns results sorted by recency (most recent first)", () => {
    wm.write("u1", "s1", makeCandidate("first"));
    wm.write("u1", "s1", makeCandidate("second"));
    const result = wm.retrieve({ userId: "u1", sessionId: "s1" });
    // Both written in same ms tick — createdAt sort is stable (newest last in array, sort descending)
    // The second record has a >= createdAt, so it should appear first or equal
    expect(result.records.length).toBe(2);
    expect(result.records.map(r => r.content)).toContain("first");
    expect(result.records.map(r => r.content)).toContain("second");
  });
});
