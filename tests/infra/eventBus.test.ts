import { describe, it, expect, vi } from "vitest";
import { EventBus } from "../../src/utils/events.js";
import type { EventEnvelope } from "../../src/types.js";

function makeEnvelope(overrides: Partial<EventEnvelope> = {}): EventEnvelope {
  return {
    event_name: "duplex_state_changed",
    schema_version: "1.1",
    timestamp_ms: Date.now(),
    clock_ms: 12345.67,
    session_id: "s1",
    trace_id: "trace-001",
    producer: "test",
    confidence: 0.9,
    payload: {},
    ...overrides,
  };
}

describe("EventBus", () => {
  it("emits and receives envelope events", () => {
    const bus = new EventBus();
    const listener = vi.fn();
    bus.on("envelope", listener);
    const env = makeEnvelope();
    bus.emit("envelope", env);
    expect(listener).toHaveBeenCalledWith(env);
  });

  it("off removes listener", () => {
    const bus = new EventBus();
    const listener = vi.fn();
    bus.on("envelope", listener);
    bus.off("envelope", listener);
    bus.emit("envelope", makeEnvelope());
    expect(listener).not.toHaveBeenCalled();
  });

  describe("dev-mode assertions", () => {
    it("passes valid envelopes in dev mode", () => {
      const bus = new EventBus();
      bus.setDevMode(true);
      expect(() => bus.emit("envelope", makeEnvelope())).not.toThrow();
    });

    it("throws on missing event_name in dev mode", () => {
      const bus = new EventBus();
      bus.setDevMode(true);
      const bad = makeEnvelope();
      (bad as any).event_name = "";
      expect(() => bus.emit("envelope", bad)).toThrow(/event_name/);
    });

    it("throws on missing clock_ms in dev mode", () => {
      const bus = new EventBus();
      bus.setDevMode(true);
      const bad = makeEnvelope();
      (bad as any).clock_ms = 0;
      expect(() => bus.emit("envelope", bad)).toThrow(/clock_ms/);
    });

    it("throws on missing session_id in dev mode", () => {
      const bus = new EventBus();
      bus.setDevMode(true);
      const bad = makeEnvelope();
      (bad as any).session_id = "";
      expect(() => bus.emit("envelope", bad)).toThrow(/session_id/);
    });

    it("throws on missing trace_id in dev mode", () => {
      const bus = new EventBus();
      bus.setDevMode(true);
      const bad = makeEnvelope();
      (bad as any).trace_id = "";
      expect(() => bus.emit("envelope", bad)).toThrow(/trace_id/);
    });

    it("does NOT throw in non-dev mode even with bad envelope", () => {
      const bus = new EventBus();
      // devMode is false by default
      const bad = makeEnvelope();
      (bad as any).clock_ms = 0;
      expect(() => bus.emit("envelope", bad)).not.toThrow();
    });
  });
});
