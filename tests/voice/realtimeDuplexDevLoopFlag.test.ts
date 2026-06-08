import { describe, expect, it } from "vitest";
import {
  REALTIME_DUPLEX_DEV_LOOP_V0_ENV_GATE,
  REALTIME_DUPLEX_DEV_LOOP_V0_VERSION,
  evaluateRealtimeDuplexDevLoopFlag,
  isRealtimeDuplexDevLoopV0Enabled,
} from "../../src/voice/realtimeDuplexDevLoopFlag.js";

describe("WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-CORE-IMPLEMENT realtimeDuplexDevLoopFlag", () => {
  it("defaults to OFF when the env gate is unset", () => {
    const decision = evaluateRealtimeDuplexDevLoopFlag({});
    expect(decision.enabled).toBe(false);
    expect(decision.rawValue).toBeUndefined();
    expect(decision.envGate).toBe("JOI_REALTIME_DUPLEX_DEV_LOOP_V0");
    expect(decision.version).toBe(REALTIME_DUPLEX_DEV_LOOP_V0_VERSION);
    expect(decision.productionPlaybackEnabled).toBe(false);
    expect(isRealtimeDuplexDevLoopV0Enabled({})).toBe(false);
  });

  it("enables only on the exact literal \"true\"", () => {
    expect(
      isRealtimeDuplexDevLoopV0Enabled({ [REALTIME_DUPLEX_DEV_LOOP_V0_ENV_GATE]: "true" }),
    ).toBe(true);
  });

  it("stays OFF for \"false\", truthy-looking, and arbitrary values", () => {
    for (const value of ["false", "1", "TRUE", "yes", "on", "enabled", " true", "true "]) {
      expect(
        isRealtimeDuplexDevLoopV0Enabled({ [REALTIME_DUPLEX_DEV_LOOP_V0_ENV_GATE]: value }),
      ).toBe(false);
    }
  });

  it("never reports production playback enabled regardless of the gate", () => {
    const on = evaluateRealtimeDuplexDevLoopFlag({
      [REALTIME_DUPLEX_DEV_LOOP_V0_ENV_GATE]: "true",
    });
    expect(on.enabled).toBe(true);
    expect(on.productionPlaybackEnabled).toBe(false);
  });

  it("defaults the env argument to an empty map", () => {
    expect(isRealtimeDuplexDevLoopV0Enabled()).toBe(false);
  });
});
