/**
 * DEC-131 rule 8 / Doc 213 R1-B — server min-content gate (pure).
 * Must stay in exact parity with the client evaluateMinContentGatePure.
 */
import { describe, it, expect } from "vitest";
import {
  evaluateMinContentGate,
  isMinContentGateEnabled,
  MIN_CONTENT_FILLERS,
} from "../../src/orchestrator/minContentGate.js";

describe("evaluateMinContentGate (pure)", () => {
  it("suppresses an empty / whitespace-only final", () => {
    expect(evaluateMinContentGate("").reason).toBe("empty");
    expect(evaluateMinContentGate("   ").reason).toBe("empty");
    expect(evaluateMinContentGate("").suppress).toBe(true);
  });

  it("suppresses a punctuation-only final (lone 。 from a breath/silence)", () => {
    // NOTE: the strip regex is kept in EXACT parity with the client gate, which
    // does not cover U+2026 (…); only the chars below are stripped on both sides.
    for (const p of ["。", "，", "。。。", "？", "！", ".", "?!"]) {
      const r = evaluateMinContentGate(p);
      expect(r.suppress, p).toBe(true);
      expect(r.reason, p).toBe("punctuation_only");
    }
  });

  it("suppresses a single non-lexical filler", () => {
    for (const f of MIN_CONTENT_FILLERS) {
      const r = evaluateMinContentGate(f);
      expect(r.suppress, f).toBe(true);
      expect(r.reason, f).toBe("filler_only");
    }
    // filler + trailing punctuation still suppressed
    expect(evaluateMinContentGate("嗯。").reason).toBe("filler_only");
    expect(evaluateMinContentGate(" Um... ").reason).toBe("filler_only");
  });

  it("ACCEPTS meaningful single words (好 / 停 / 对 / 在) — never suppressed", () => {
    for (const word of ["好", "停", "对", "在", "好。", "对！"]) {
      const r = evaluateMinContentGate(word);
      expect(r.suppress, word).toBe(false);
      expect(r.reason, word).toBe("accept");
    }
  });

  it("ACCEPTS real short commands (在吗 / 等一下 / 继续 / 讲故事)", () => {
    for (const cmd of ["在吗", "等一下", "继续", "讲故事", "在吗？"]) {
      expect(evaluateMinContentGate(cmd).suppress, cmd).toBe(false);
    }
  });

  it("ACCEPTS a normal long Chinese sentence", () => {
    const s = "现在我说一个稍微长一点的句子，中间会有一点停顿，但它不应该被切成两轮。";
    expect(evaluateMinContentGate(s).suppress).toBe(false);
    expect(evaluateMinContentGate(s).reason).toBe("accept");
  });

  it("does NOT suppress a filler embedded in a longer utterance", () => {
    expect(evaluateMinContentGate("嗯我知道了").suppress).toBe(false);
  });

  it("filler table is intentionally tiny and excludes meaningful words", () => {
    expect(MIN_CONTENT_FILLERS).not.toContain("好");
    expect(MIN_CONTENT_FILLERS).not.toContain("对");
    expect(MIN_CONTENT_FILLERS).not.toContain("在");
    expect(MIN_CONTENT_FILLERS.length).toBeLessThanOrEqual(12);
  });

  it("kill-switch: JOI_MIN_CONTENT_GATE=off disables; otherwise enabled", () => {
    expect(isMinContentGateEnabled({} as NodeJS.ProcessEnv)).toBe(true);
    expect(isMinContentGateEnabled({ JOI_MIN_CONTENT_GATE: "off" } as never)).toBe(false);
    expect(isMinContentGateEnabled({ JOI_MIN_CONTENT_GATE: "on" } as never)).toBe(true);
  });
});
