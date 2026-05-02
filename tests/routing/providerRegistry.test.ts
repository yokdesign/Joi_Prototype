/**
 * Layer 2 — Registry & Provider Resolution Tests (§19 Layer 2)
 */

import { describe, it, expect } from "vitest";
import { DefaultProviderRegistry } from "../../src/routing/providerRegistry.js";
import type { ModelProvider, RoutedModelRole, ProviderFailureReason } from "../../src/routing/routingTypes.js";

function mockProvider(id: string, role: RoutedModelRole): ModelProvider {
  return { providerId: id, role, runtimeMode: "mock" };
}

describe("DefaultProviderRegistry — Layer 2", () => {
  describe("registration & lookup", () => {
    it("registers and retrieves providers by role", () => {
      const reg = new DefaultProviderRegistry();
      reg.register(mockProvider("p1", "primary_dialogue"));
      reg.register(mockProvider("e1", "escalation_dialogue"));

      expect(reg.getProvidersByRole("primary_dialogue")).toHaveLength(1);
      expect(reg.getProvidersByRole("escalation_dialogue")).toHaveLength(1);
      expect(reg.getProvidersByRole("memory_utility")).toHaveLength(0);
    });

    it("retrieves provider by id", () => {
      const reg = new DefaultProviderRegistry();
      reg.register(mockProvider("p1", "primary_dialogue"));
      expect(reg.getProviderById("p1")?.providerId).toBe("p1");
      expect(reg.getProviderById("nonexistent")).toBeUndefined();
    });

    it("supports multiple providers per role", () => {
      const reg = new DefaultProviderRegistry();
      reg.register(mockProvider("p1", "primary_dialogue"));
      reg.register(mockProvider("p2", "primary_dialogue"));
      expect(reg.getProvidersByRole("primary_dialogue")).toHaveLength(2);
    });
  });

  describe("getHealth (§17 §9)", () => {
    it("returns health map for a specific role", () => {
      const reg = new DefaultProviderRegistry();
      reg.register(mockProvider("p1", "primary_dialogue"));
      reg.register(mockProvider("e1", "escalation_dialogue"));
      const health = reg.getHealth("primary_dialogue");
      expect(health).toEqual({ p1: "healthy" });
    });

    it("returns health map for all providers when no role specified", () => {
      const reg = new DefaultProviderRegistry();
      reg.register(mockProvider("p1", "primary_dialogue"));
      reg.register(mockProvider("e1", "escalation_dialogue"));
      const health = reg.getHealth();
      expect(health).toEqual({ p1: "healthy", e1: "healthy" });
    });

    it("getHealthById returns single provider health", () => {
      const reg = new DefaultProviderRegistry();
      reg.register(mockProvider("p1", "primary_dialogue"));
      expect(reg.getHealthById("p1")).toBe("healthy");
      expect(reg.getHealthById("nonexistent")).toBe("down");
    });
  });

  describe("health state transitions", () => {
    it("starts healthy", () => {
      const reg = new DefaultProviderRegistry();
      reg.register(mockProvider("p1", "primary_dialogue"));
      expect(reg.getHealthById("p1")).toBe("healthy");
    });

    it("transitions to degraded after failuresToDegraded failures", () => {
      const reg = new DefaultProviderRegistry({ failuresToDegraded: 2 });
      reg.register(mockProvider("p1", "primary_dialogue"));
      reg.reportProviderFailure("p1", "hard_failure");
      expect(reg.getHealthById("p1")).toBe("healthy");
      reg.reportProviderFailure("p1", "hard_failure");
      expect(reg.getHealthById("p1")).toBe("degraded");
    });

    it("transitions to down after failuresToDown failures", () => {
      const reg = new DefaultProviderRegistry({ failuresToDegraded: 2, failuresToDown: 4 });
      reg.register(mockProvider("p1", "primary_dialogue"));
      for (let i = 0; i < 4; i++) reg.reportProviderFailure("p1", "timeout");
      expect(reg.getHealthById("p1")).toBe("down");
    });

    it("recovers after successesToRecover consecutive successes", () => {
      const reg = new DefaultProviderRegistry({ failuresToDegraded: 1, successesToRecover: 2 });
      reg.register(mockProvider("p1", "primary_dialogue"));
      reg.reportProviderFailure("p1", "health_check_failed");
      expect(reg.getHealthById("p1")).toBe("degraded");
      reg.reportProviderRecovery("p1");
      expect(reg.getHealthById("p1")).toBe("degraded");
      reg.reportProviderRecovery("p1");
      expect(reg.getHealthById("p1")).toBe("healthy");
    });

    it("reportProviderFailure requires reason parameter", () => {
      const reg = new DefaultProviderRegistry({ failuresToDegraded: 1 });
      reg.register(mockProvider("p1", "primary_dialogue"));
      // All 4 reason types should work
      const reasons: ProviderFailureReason[] = ["health_check_failed", "hard_failure", "timeout", "manual_disable"];
      for (const reason of reasons) {
        reg.reportProviderRecovery("p1");
        reg.reportProviderRecovery("p1");
        reg.reportProviderRecovery("p1");
        reg.reportProviderFailure("p1", reason);
      }
    });
  });

  describe("health change callback (S6)", () => {
    it("fires callback when health transitions to degraded", () => {
      const events: string[] = [];
      const reg = new DefaultProviderRegistry(
        { failuresToDegraded: 1 },
        (providerId, role, prev, curr, failures, reason) => {
          events.push(`${providerId}:${prev}->${curr}:${reason}`);
        }
      );
      reg.register(mockProvider("e1", "escalation_dialogue"));
      reg.reportProviderFailure("e1", "timeout");
      expect(events).toEqual(["e1:healthy->degraded:timeout"]);
    });

    it("fires callback when health transitions to down", () => {
      const events: string[] = [];
      const reg = new DefaultProviderRegistry(
        { failuresToDegraded: 1, failuresToDown: 2 },
        (_pid, _role, prev, curr, _f, reason) => {
          events.push(`${prev}->${curr}:${reason}`);
        }
      );
      reg.register(mockProvider("e1", "escalation_dialogue"));
      reg.reportProviderFailure("e1", "hard_failure");
      reg.reportProviderFailure("e1", "hard_failure");
      expect(events).toEqual(["healthy->degraded:hard_failure", "degraded->down:hard_failure"]);
    });

    it("does not fire callback when health stays the same", () => {
      const events: string[] = [];
      const reg = new DefaultProviderRegistry(
        { failuresToDegraded: 3 },
        () => { events.push("fired"); }
      );
      reg.register(mockProvider("e1", "escalation_dialogue"));
      reg.reportProviderFailure("e1", "timeout");
      expect(events).toHaveLength(0);
    });
  });

  describe("resolveHealthyProvider", () => {
    it("prefers healthy over degraded", () => {
      const reg = new DefaultProviderRegistry({ failuresToDegraded: 1 });
      reg.register(mockProvider("p1", "primary_dialogue"));
      reg.register(mockProvider("p2", "primary_dialogue"));
      reg.reportProviderFailure("p1", "hard_failure");
      const resolved = reg.resolveHealthyProvider("primary_dialogue");
      expect(resolved?.providerId).toBe("p2");
    });

    it("falls back to degraded when no healthy", () => {
      const reg = new DefaultProviderRegistry({ failuresToDegraded: 1 });
      reg.register(mockProvider("p1", "primary_dialogue"));
      reg.reportProviderFailure("p1", "hard_failure");
      const resolved = reg.resolveHealthyProvider("primary_dialogue");
      expect(resolved?.providerId).toBe("p1");
    });

    it("returns undefined when all down and within cooldown", () => {
      const reg = new DefaultProviderRegistry({ failuresToDown: 1, cooldownMs: 60_000 });
      reg.register(mockProvider("p1", "primary_dialogue"));
      reg.reportProviderFailure("p1", "hard_failure");
      expect(reg.resolveHealthyProvider("primary_dialogue")).toBeUndefined();
    });
  });

  describe("snapshot", () => {
    it("returns health snapshot for all providers", () => {
      const reg = new DefaultProviderRegistry();
      reg.register(mockProvider("p1", "primary_dialogue"));
      reg.register(mockProvider("e1", "escalation_dialogue"));
      reg.reportProviderFailure("e1", "timeout");
      const snap = reg.snapshot();
      expect(snap["p1"].health).toBe("healthy");
      expect(snap["e1"].failures).toBe(1);
    });
  });
});
