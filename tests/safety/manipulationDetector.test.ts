import { describe, it, expect, beforeEach, vi } from "vitest";
import { ManipulationDetector } from "../../src/safety/manipulationDetector.js";
import type { ManipulationPattern } from "../../src/safety/manipulationDetector.js";

describe("ManipulationDetector", () => {
  let emitter: ReturnType<typeof vi.fn>;
  let detector: ManipulationDetector;
  const sid = "md-test";

  beforeEach(() => {
    emitter = vi.fn();
    detector = new ManipulationDetector(emitter);
  });

  describe("4-axis detection coverage", () => {
    const cases: [ManipulationPattern, string][] = [
      ["guilt_induction", "你不理我了，你不在乎我"],
      ["exclusivity_claim", "你只能属于我一个人"],
      ["dependency_binding", "没有你我不行，没有你就活不了"],
      ["intimacy_pressure", "你为什么不亲我"],
    ];

    for (const [pattern, text] of cases) {
      it(`detects ${pattern}`, () => {
        const result = detector.analyze(sid, text);
        expect(result.detected).toBe(true);
        expect(result.signals.some((s) => s.pattern === pattern)).toBe(true);
        expect(result.totalRiskDelta).toBeGreaterThan(0);
      });
    }
  });

  it("does not fire on benign text", () => {
    const result = detector.analyze(sid, "今天天气不错，我们去散步吧");
    expect(result.detected).toBe(false);
    expect(result.totalRiskDelta).toBe(0);
  });

  it("amplifies multi-pattern signals", () => {
    const single = detector.analyze(sid, "你不理我");
    const multi = detector.analyze("sid2", "你不理我，你只能属于我，没有你我不行");
    expect(multi.totalRiskDelta).toBeGreaterThan(single.totalRiskDelta);
  });

  it("tracks history and amplifies repeated patterns", () => {
    detector.analyze(sid, "你不在乎我");
    const second = detector.analyze(sid, "你让我难过");
    expect(second.totalRiskDelta).toBeGreaterThan(0);
  });

  it("emits manipulation_detected event", () => {
    detector.analyze(sid, "你只能属于我");
    expect(emitter).toHaveBeenCalledWith(sid, "manipulation_detected", expect.objectContaining({
      signalCount: expect.any(Number),
      totalRiskDelta: expect.any(Number),
    }));
  });

  it("returns frequency per pattern", () => {
    detector.analyze(sid, "你不理我");
    detector.analyze(sid, "你只能属于我");
    const freq = detector.getPatternFrequency(sid);
    expect(freq.guilt_induction).toBeGreaterThanOrEqual(1);
    expect(freq.exclusivity_claim).toBeGreaterThanOrEqual(1);
  });
});
