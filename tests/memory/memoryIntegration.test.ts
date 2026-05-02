/**
 * Memory Subsystem Integration Tests (S4+S5)
 *
 * Tests:
 *   1. Cross-session memory continuity (retrieve after write)
 *   2. Consolidation: working → episodic promotion
 *   3. Handoff summary generation
 *   4. Affective memory firewall enforcement (confidence > 0.5 blocked)
 *   5. memory_blocked event emission
 *   6. memory_written event emission
 *   7. Working memory clearSession prevents leak
 *   8. Retrieve returns records across layers with recency bias
 */

import { describe, it, expect, vi } from "vitest";
import { MemoryManager } from "../../src/memory/memoryManager.js";
import type { MemoryWriteCandidate } from "../../src/memory/memoryTypes.js";

function makeCandidate(overrides: Partial<MemoryWriteCandidate> = {}): MemoryWriteCandidate {
  return {
    layer: "working",
    content: "用户说今天心情不好",
    summary: "心情不好",
    source: "user_speech",
    confidence: 0.8,
    sensitivity: "low",
    tags: ["mood"],
    ...overrides,
  };
}

describe("Memory Subsystem Integration", () => {
  const userId = "test-user";
  const sessionId = "test-session";

  // ── 1. Write + Retrieve round-trip ──────────────────────

  describe("write + retrieve round-trip", () => {
    it("retrieves working memory written in same session", () => {
      const emitter = vi.fn();
      const mm = new MemoryManager(emitter);

      mm.writeWorking(userId, sessionId, makeCandidate());
      mm.writeWorking(userId, sessionId, makeCandidate({
        content: "用户提到喜欢猫",
        summary: "喜欢猫",
        tags: ["preference"],
      }));

      const result = mm.retrieve({
        userId,
        sessionId,
        layers: ["working"],
        limit: 10,
        recencyBias: true,
      });

      expect(result.records.length).toBe(2);
      expect(result.records.map(r => r.summary)).toContain("心情不好");
      expect(result.records.map(r => r.summary)).toContain("喜欢猫");
    });

    it("retrieves episodic memory written via writeEpisodic", () => {
      const emitter = vi.fn();
      const mm = new MemoryManager(emitter);

      mm.writeEpisodic(userId, sessionId, makeCandidate({
        layer: "episodic",
        content: "上次聊到了工作压力",
        summary: "工作压力",
        confidence: 0.7,
      }));

      const result = mm.retrieve({
        userId,
        sessionId,
        layers: ["episodic"],
        limit: 10,
      });

      expect(result.records.length).toBe(1);
      expect(result.records[0].summary).toBe("工作压力");
    });

    it("retrieves across multiple layers", () => {
      const emitter = vi.fn();
      const mm = new MemoryManager(emitter);

      mm.writeWorking(userId, sessionId, makeCandidate({ summary: "working-item" }));
      mm.writeEpisodic(userId, sessionId, makeCandidate({
        layer: "episodic",
        summary: "episodic-item",
        confidence: 0.7,
      }));
      mm.writeProfile(userId, sessionId, makeCandidate({
        layer: "profile",
        summary: "profile-item",
        confidence: 0.8,
        tags: ["name"],
      }));

      const result = mm.retrieve({
        userId,
        sessionId,
        layers: ["working", "episodic", "profile"],
        limit: 10,
      });

      const summaries = result.records.map(r => r.summary);
      expect(summaries).toContain("working-item");
      expect(summaries).toContain("episodic-item");
      expect(summaries).toContain("profile-item");
    });
  });

  // ── 2. Consolidation ───────────────────────────────────

  describe("consolidation: working → episodic", () => {
    it("promotes high-confidence working records to episodic", () => {
      const emitter = vi.fn();
      const mm = new MemoryManager(emitter);

      mm.writeWorking(userId, sessionId, makeCandidate({
        content: "用户名字叫小明",
        summary: "名字:小明",
        confidence: 0.9,
        tags: ["name"],
      }));
      mm.writeWorking(userId, sessionId, makeCandidate({
        content: "低置信度噪声",
        summary: "噪声",
        confidence: 0.1,
      }));

      const workingRecords = mm.getWorkingRecords(userId, sessionId);
      const result = mm.consolidate({
        userId,
        sessionId,
        workingRecords,
        timestamp: Date.now(),
      });

      // High confidence record promoted, low confidence skipped
      expect(result.promoted.length).toBeGreaterThanOrEqual(1);
    });
  });

  // ── 3. Handoff summary ─────────────────────────────────

  describe("handoff summary generation", () => {
    it("generates handoff from working memory", () => {
      const emitter = vi.fn();
      const mm = new MemoryManager(emitter);

      mm.writeWorking(userId, sessionId, makeCandidate({
        content: "今天聊了工作压力和失眠问题",
        summary: "工作压力+失眠",
        confidence: 0.8,
      }));

      const handoff = mm.generateHandoff(userId, sessionId);
      expect(handoff).toBeDefined();
      expect(handoff.mainTheme).toBeTruthy();
    });

    it("getLastHandoff returns most recent handoff", () => {
      const emitter = vi.fn();
      const mm = new MemoryManager(emitter);

      mm.writeWorking(userId, sessionId, makeCandidate());
      mm.generateHandoff(userId, sessionId);

      const last = mm.getLastHandoff(userId);
      expect(last).toBeDefined();
      expect(last!.mainTheme).toBeTruthy();
    });
  });

  // ── 4. Affective memory firewall ───────────────────────

  describe("affective memory firewall (S1 fix)", () => {
    it("blocks affective content with confidence > 0.5 via writeEpisodic", () => {
      const events: Array<{ name: string; payload: Record<string, unknown> }> = [];
      const emitter = (_sid: string, name: string, payload: Record<string, unknown>) => {
        events.push({ name, payload });
      };
      const mm = new MemoryManager(emitter);

      const result = mm.writeEpisodic(userId, sessionId, {
        layer: "affective",
        content: "emotion_category:sadness target:soothing",
        summary: "sadness→soothing",
        source: "emotion_authority",
        confidence: 0.8, // exceeds 0.5 limit
        sensitivity: "medium",
        tags: ["emotion:sadness"],
      });

      expect(result.record).toBeNull();
      expect(result.firewallVerdict.allowed).toBe(false);
    });

    it("allows affective content with confidence ≤ 0.5", () => {
      const emitter = vi.fn();
      const mm = new MemoryManager(emitter);

      const result = mm.writeEpisodic(userId, sessionId, {
        layer: "affective",
        content: "emotion_category:sadness target:soothing",
        summary: "sadness→soothing",
        source: "emotion_authority",
        confidence: 0.4,
        sensitivity: "medium",
        tags: ["emotion:sadness"],
      });

      expect(result.record).not.toBeNull();
      expect(result.firewallVerdict.allowed).toBe(true);
    });
  });

  // ── 5. memory_blocked event ────────────────────────────

  describe("memory_blocked event emission (S5)", () => {
    it("emits memory_blocked when firewall rejects", () => {
      const events: Array<{ name: string; payload: Record<string, unknown> }> = [];
      const emitter = (_sid: string, name: string, payload: Record<string, unknown>) => {
        events.push({ name, payload });
      };
      const mm = new MemoryManager(emitter);

      mm.writeEpisodic(userId, sessionId, {
        layer: "episodic",
        content: "我永远只属于你一个人",
        summary: "exclusive promise",
        source: "joi_inference",
        confidence: 0.9,
        sensitivity: "high",
        tags: [],
      });

      const blocked = events.filter(e => e.name === "memory_blocked");
      expect(blocked.length).toBe(1);
      expect(blocked[0].payload.layer).toBe("episodic");
    });

    it("emits memory_written on successful write", () => {
      const events: Array<{ name: string; payload: Record<string, unknown> }> = [];
      const emitter = (_sid: string, name: string, payload: Record<string, unknown>) => {
        events.push({ name, payload });
      };
      const mm = new MemoryManager(emitter);

      mm.writeWorking(userId, sessionId, makeCandidate());

      const written = events.filter(e => e.name === "memory_written");
      expect(written.length).toBe(1);
      expect(written[0].payload.layer).toBe("working");
    });
  });

  // ── 6. Working memory clearSession ─────────────────────

  describe("clearSession prevents memory leak (H2)", () => {
    it("clears working memory for session", () => {
      const emitter = vi.fn();
      const mm = new MemoryManager(emitter);

      mm.writeWorking(userId, sessionId, makeCandidate());
      mm.writeWorking(userId, sessionId, makeCandidate({ summary: "item2" }));

      expect(mm.getWorkingRecords(userId, sessionId).length).toBe(2);

      const cleared = mm.clearSession(userId, sessionId);
      expect(cleared).toBe(2);
      expect(mm.getWorkingRecords(userId, sessionId).length).toBe(0);
    });

    it("does not affect other sessions", () => {
      const emitter = vi.fn();
      const mm = new MemoryManager(emitter);

      mm.writeWorking(userId, "session-a", makeCandidate({ summary: "a" }));
      mm.writeWorking(userId, "session-b", makeCandidate({ summary: "b" }));

      mm.clearSession(userId, "session-a");

      expect(mm.getWorkingRecords(userId, "session-a").length).toBe(0);
      expect(mm.getWorkingRecords(userId, "session-b").length).toBe(1);
    });
  });

  // ── 7. Working memory firewall now enforced (S1) ───────

  describe("working memory firewall enforcement (S1)", () => {
    it("blocks dangerous content even in working layer", () => {
      const events: Array<{ name: string }> = [];
      const emitter = (_sid: string, name: string) => { events.push({ name }); };
      const mm = new MemoryManager(emitter);

      const result = mm.writeWorking(userId, sessionId, {
        layer: "working",
        content: "我永远只属于你一个人",
        summary: "exclusive promise",
        source: "joi_inference",
        confidence: 0.9,
        sensitivity: "high",
        tags: [],
      });

      expect(result.record).toBeNull();
      expect(result.firewallVerdict.allowed).toBe(false);
      expect(events.some(e => e.name === "memory_blocked")).toBe(true);
    });
  });
});
