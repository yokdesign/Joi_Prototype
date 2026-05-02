import { describe, it, expect, beforeEach, vi } from "vitest";
import { GradientDeescalation } from "../../src/safety/gradientDeescalation.js";

describe("GradientDeescalation", () => {
  let emitter: ReturnType<typeof vi.fn>;
  let gd: GradientDeescalation;
  const sid = "gd-test";

  beforeEach(() => {
    emitter = vi.fn();
    gd = new GradientDeescalation(emitter, {
      observeMinTurns: 1,
      softenMinTurns: 1,
      boundMinTurns: 1,
      stepBackMinTurns: 1,
    });
  });

  it("starts at normal stage", () => {
    expect(gd.getStage(sid)).toBe("normal");
    expect(gd.getRiskLevel(sid)).toBe(0);
  });

  it("escalates normal -> observe with sufficient risk", () => {
    const r = gd.processTurn(sid, 0.5);
    expect(r.stageChanged).toBe(true);
    expect(r.to).toBe("observe");
  });

  it("escalates through all 4 stages sequentially", () => {
    gd.processTurn(sid, 0.5);
    expect(gd.getStage(sid)).toBe("observe");

    gd.processTurn(sid, 0.5);
    expect(gd.getStage(sid)).toBe("soften");

    gd.processTurn(sid, 0.5);
    expect(gd.getStage(sid)).toBe("bound");

    gd.processTurn(sid, 0.5);
    expect(gd.getStage(sid)).toBe("step_back");
  });

  it("de-escalates when risk drops", () => {
    gd.processTurn(sid, 0.5);
    gd.processTurn(sid, 0.5);
    expect(gd.getStage(sid)).toBe("soften");

    // Low risk for enough turns to decay
    for (let i = 0; i < 10; i++) {
      gd.processTurn(sid, 0);
    }
    expect(["normal", "observe"]).toContain(gd.getStage(sid));
  });

  it("forceStage bypasses normal escalation rules", () => {
    const snap = gd.forceStage(sid, "step_back");
    expect(snap.stage).toBe("step_back");
    expect(snap.riskLevel).toBe(3);
  });

  it("getBehavior returns correct properties per stage", () => {
    const normalBehavior = gd.getBehavior(sid);
    expect(normalBehavior.reduceProactivity).toBe(false);

    gd.forceStage(sid, "bound");
    const boundBehavior = gd.getBehavior(sid);
    expect(boundBehavior.reduceProactivity).toBe(true);
    expect(boundBehavior.emotionOverride).toBe("warmly_bounded");
  });

  it("emits stage change events", () => {
    gd.processTurn(sid, 0.5);
    expect(emitter).toHaveBeenCalledWith(sid, "deescalation_stage_changed", expect.objectContaining({
      from: "normal",
      to: "observe",
    }));
  });
});
