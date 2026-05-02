/**
 * NetworkProbe unit tests
 */

import { describe, it, expect, beforeEach } from "vitest";
import { NetworkProbe } from "../../src/timing/networkProbe.js";

describe("NetworkProbe", () => {
  let probe: NetworkProbe;

  beforeEach(() => {
    probe = new NetworkProbe();
  });

  it("returns healthy when no samples", () => {
    const health = probe.getHealth("s1");
    expect(health.level).toBe("healthy");
    expect(health.rttMs).toBe(50);
    expect(health.packetLossPercent).toBe(0);
  });

  it("returns healthy for low RTT samples", () => {
    for (let i = 0; i < 5; i++) {
      probe.recordRtt("s1", 30 + Math.random() * 20);
    }
    const health = probe.getHealth("s1");
    expect(health.level).toBe("healthy");
    expect(health.rttMs).toBeLessThan(100);
  });

  it("returns degraded for high RTT samples", () => {
    for (let i = 0; i < 5; i++) {
      probe.recordRtt("s1", 250);
    }
    const health = probe.getHealth("s1");
    expect(health.level).toBe("degraded");
    expect(health.rttMs).toBeGreaterThanOrEqual(200);
  });

  it("returns unstable for very high RTT samples", () => {
    for (let i = 0; i < 5; i++) {
      probe.recordRtt("s1", 1200);
    }
    const health = probe.getHealth("s1");
    expect(health.level).toBe("unstable");
  });

  it("keeps only maxSamples (10) samples", () => {
    for (let i = 0; i < 20; i++) {
      probe.recordRtt("s1", 50);
    }
    const health = probe.getHealth("s1");
    expect(health.level).toBe("healthy");
  });

  it("isolates sessions", () => {
    probe.recordRtt("s1", 50);
    probe.recordRtt("s2", 1200);
    expect(probe.getHealth("s1").level).toBe("healthy");
    expect(probe.getHealth("s2").level).toBe("unstable");
  });

  it("removeSession clears data", () => {
    probe.recordRtt("s1", 1200);
    probe.removeSession("s1");
    expect(probe.getHealth("s1").level).toBe("healthy"); // back to default
  });

  it("custom config thresholds", () => {
    const custom = new NetworkProbe({ degradedRttMs: 100, downRttMs: 500 });
    for (let i = 0; i < 5; i++) {
      custom.recordRtt("s1", 150);
    }
    expect(custom.getHealth("s1").level).toBe("degraded");
  });
});
