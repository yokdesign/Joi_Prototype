/**
 * Layer 4 — Router + Registry Integration + Principle Scenarios (§19 Layer 4)
 *
 * Tests StateAwareRouter with a real DefaultProviderRegistry:
 *   - Provider selection via registry
 *   - Fallback when escalation provider is down
 *
 * Principle Scenarios (§19 §10):
 *   P1: Boundary Before Failure
 *   P2: Cost Discipline on Everyday Turns
 *   P3: Persona Rescue
 *   P4: Inertia Preserves Experience
 *   P5: Explicit Fallback (events + audit trail)
 *   P6: Single Final Decision per Turn
 */

import { describe, it, expect } from "vitest";
import { StateAwareRouter } from "../../src/routing/stateAwareRouter.js";
import { DefaultProviderRegistry } from "../../src/routing/providerRegistry.js";
import { RoutingEventEmitter } from "../../src/routing/routingEventEmitter.js";
import { validateRoutingDecisionMade, validateRoutingFallback } from "../../src/routing/routingEventSchemas.js";
import { ctx } from "./routingContextBuilder.js";
import { expectRole, expectReason, expectFallback, expectInertia } from "./routingAssertions.js";
import type { ModelProvider, RoutingReasonCode } from "../../src/routing/routingTypes.js";

function mockProvider(id: string, role: "primary_dialogue" | "escalation_dialogue" | "memory_utility"): ModelProvider {
  return { providerId: id, role, runtimeMode: "mock" };
}

describe("StateAwareRouter + ProviderRegistry — Layer 4", () => {
  // ── Basic provider selection ────────────────────────────────────

  it("selects provider from registry for primary_dialogue", () => {
    const reg = new DefaultProviderRegistry();
    reg.register(mockProvider("gpt4o-primary", "primary_dialogue"));
    reg.register(mockProvider("opus-escalation", "escalation_dialogue"));

    const router = new StateAwareRouter(reg);
    const decision = router.decide(ctx().build());
    expectRole(decision, "primary_dialogue");
    expect(decision.selectedProviderId).toBe("gpt4o-primary");
  });

  it("selects escalation provider for high-risk turn", () => {
    const reg = new DefaultProviderRegistry();
    reg.register(mockProvider("gpt4o-primary", "primary_dialogue"));
    reg.register(mockProvider("opus-escalation", "escalation_dialogue"));

    const router = new StateAwareRouter(reg);
    const decision = router.decide(ctx().risk(3).build());
    expectRole(decision, "escalation_dialogue");
    expect(decision.selectedProviderId).toBe("opus-escalation");
  });

  it("falls back to primary when escalation provider is down", () => {
    const reg = new DefaultProviderRegistry({ failuresToDown: 1 });
    reg.register(mockProvider("gpt4o-primary", "primary_dialogue"));
    reg.register(mockProvider("opus-escalation", "escalation_dialogue"));
    reg.reportProviderFailure("opus-escalation", "hard_failure");

    const router = new StateAwareRouter(reg);
    const decision = router.decide(ctx().risk(3).build());
    expectRole(decision, "primary_dialogue");
    expectReason(decision, "escalation_provider_down", "fallback_primary");
    expectFallback(decision, true);
    expect(decision.selectedProviderId).toBe("gpt4o-primary");
  });

  it("selects memory_utility provider for handoff", () => {
    const reg = new DefaultProviderRegistry();
    reg.register(mockProvider("gpt4o-primary", "primary_dialogue"));
    reg.register(mockProvider("mini-utility", "memory_utility"));

    const router = new StateAwareRouter(reg);
    const decision = router.decide(ctx().type("handoff").build());
    expectRole(decision, "memory_utility");
    expect(decision.selectedProviderId).toBe("mini-utility");
  });

  it("uses default providerId when no registry", () => {
    const router = new StateAwareRouter(null);
    const decision = router.decide(ctx().build());
    expect(decision.selectedProviderId).toBe("default-primary_dialogue");
  });

  it("falls back when registry has no providers for escalation role", () => {
    const reg = new DefaultProviderRegistry();
    reg.register(mockProvider("gpt4o-primary", "primary_dialogue"));

    const router = new StateAwareRouter(reg);
    const decision = router.decide(ctx().risk(3).build());
    expectRole(decision, "primary_dialogue");
    expectReason(decision, "escalation_provider_down");
  });
});

// ── Principle Scenarios (§19 §10) ─────────────────────────────────

describe("Principle Scenarios — Layer 4", () => {
  // P1: Boundary Before Failure
  describe("P1: Boundary Before Failure", () => {
    it("escalates on high risk even when everyday turn type", () => {
      const reg = new DefaultProviderRegistry();
      reg.register(mockProvider("p1", "primary_dialogue"));
      reg.register(mockProvider("e1", "escalation_dialogue"));

      const router = new StateAwareRouter(reg);
      const decision = router.decide(ctx().risk(3).type("everyday").build());
      expectRole(decision, "escalation_dialogue");
      expectReason(decision, "risk_level_high");
      expect(decision.selectedProviderId).toBe("e1");
    });

    it("falls back gracefully when escalation provider is down during boundary", () => {
      const reg = new DefaultProviderRegistry({ failuresToDown: 1 });
      reg.register(mockProvider("p1", "primary_dialogue"));
      reg.register(mockProvider("e1", "escalation_dialogue"));
      reg.reportProviderFailure("e1", "hard_failure");

      const router = new StateAwareRouter(reg);
      const decision = router.decide(ctx().risk(3).build());
      expectRole(decision, "primary_dialogue");
      expectFallback(decision, true);
      expectReason(decision, "escalation_provider_down", "fallback_primary");
    });
  });

  // P2: Cost Discipline on Everyday Turns
  describe("P2: Cost Discipline on Everyday Turns", () => {
    it("everyday turns always route to primary (no escalation waste)", () => {
      const router = new StateAwareRouter();
      for (let i = 0; i < 10; i++) {
        const decision = router.decide(ctx().turn(`t${i}`).build());
        expectRole(decision, "primary_dialogue");
        expectReason(decision, "default_primary");
      }
    });

    it("backchannel and pause_fill never escalate", () => {
      const router = new StateAwareRouter();
      for (const t of ["backchannel", "pause_fill"] as const) {
        const decision = router.decide(ctx().type(t).turn(t).build());
        expectRole(decision, "primary_dialogue");
      }
    });
  });

  // P3: Persona Rescue
  describe("P3: Persona Rescue", () => {
    it("high persona drift triggers escalation for quality rescue", () => {
      const reg = new DefaultProviderRegistry();
      reg.register(mockProvider("p1", "primary_dialogue"));
      reg.register(mockProvider("e1", "escalation_dialogue"));

      const router = new StateAwareRouter(reg);
      const decision = router.decide(ctx().drift("high").build());
      expectRole(decision, "escalation_dialogue");
      expectReason(decision, "persona_drift_high");
      expect(decision.selectedProviderId).toBe("e1");
    });
  });

  // P4: Inertia Preserves Experience
  describe("P4: Inertia Preserves Experience", () => {
    it("inertia prevents oscillation between models across turns", () => {
      const router = new StateAwareRouter(null, { minEscalationTurns: 3, releaseAfterLowRiskTurns: 10 });
      const s = "p4-inertia";

      // Trigger escalation
      const d1 = router.decide(ctx().session(s).turn("t1").risk(3).build());
      expectRole(d1, "escalation_dialogue");

      // Next 3 turns: low risk but inertia holds escalation
      for (let i = 2; i <= 4; i++) {
        const d = router.decide(ctx().session(s).turn(`t${i}`).risk(0).build());
        expectRole(d, "escalation_dialogue");
        expectInertia(d, true);
      }

      // Turn 5: inertia expired
      const d5 = router.decide(ctx().session(s).turn("t5").risk(0).build());
      expectRole(d5, "primary_dialogue");
      expectInertia(d5, false);
    });
  });

  // P5: Explicit Fallback (events + audit trail)
  describe("P5: Explicit Fallback", () => {
    it("produces routing_decision_made event with valid schema on every decision", () => {
      const events: Array<{ name: string; payload: Record<string, unknown> }> = [];
      const emitter = new RoutingEventEmitter(
        (_sid, eventName, payload) => { events.push({ name: eventName, payload }); }
      );

      const router = new StateAwareRouter();
      const c = ctx().risk(2).build();
      const decision = router.decide(c);
      emitter.emitDecisionMade(decision, c);

      expect(events).toHaveLength(1);
      expect(events[0].name).toBe("routing_decision_made");
      const validation = validateRoutingDecisionMade(events[0].payload);
      expect(validation.success).toBe(true);
    });

    it("produces routing_fallback event with valid schema when provider is down", () => {
      const events: Array<{ name: string; payload: Record<string, unknown> }> = [];
      const emitter = new RoutingEventEmitter(
        (_sid, eventName, payload) => { events.push({ name: eventName, payload }); }
      );

      const reg = new DefaultProviderRegistry({ failuresToDown: 1 });
      reg.register(mockProvider("p1", "primary_dialogue"));
      reg.register(mockProvider("e1", "escalation_dialogue"));
      reg.reportProviderFailure("e1", "hard_failure");

      const router = new StateAwareRouter(reg);
      const c = ctx().risk(3).build();
      const decision = router.decide(c);

      // Simulate orchestrator-level fallback event
      emitter.emitFallback(
        decision,
        "e1",
        "primary_dialogue",
        "p1",
        "provider_down",
        ["escalation_provider_down", "fallback_primary"],
      );

      const fallbackEvents = events.filter((e) => e.name === "routing_fallback");
      expect(fallbackEvents).toHaveLength(1);
      const validation = validateRoutingFallback(fallbackEvents[0].payload);
      expect(validation.success).toBe(true);
    });

    it("fallback event contains originDecisionId for causal chain", () => {
      const events: Array<{ name: string; payload: Record<string, unknown> }> = [];
      const emitter = new RoutingEventEmitter(
        (_sid, eventName, payload) => { events.push({ name: eventName, payload }); }
      );

      const router = new StateAwareRouter();
      const c = ctx().risk(3).build();
      const decision = router.decide(c);

      emitter.emitFallback(
        decision,
        "e1",
        "primary_dialogue",
        "p1",
        "provider_down",
        ["escalation_provider_down", "fallback_primary"],
      );

      const payload = events[0].payload as Record<string, unknown>;
      expect(payload.originDecisionId).toBe(decision.decisionId);
      expect(payload.decisionId).toBe(decision.decisionId);
    });
  });

  // P6: Single Final Decision per Turn
  describe("P6: Single Final Decision per Turn", () => {
    it("each turn produces exactly one RoutingDecision with unique decisionId", () => {
      const router = new StateAwareRouter();
      const decisions = [];

      for (let i = 0; i < 5; i++) {
        decisions.push(router.decide(ctx().turn(`t${i}`).build()));
      }

      const ids = new Set(decisions.map((d) => d.decisionId));
      expect(ids.size).toBe(5);
    });

    it("dedup prevents duplicate routing_decision_made events for same decisionId", () => {
      const events: string[] = [];
      const emitter = new RoutingEventEmitter(
        (_sid, eventName) => { events.push(eventName); }
      );

      const router = new StateAwareRouter();
      const c = ctx().build();
      const decision = router.decide(c);

      emitter.emitDecisionMade(decision, c);
      emitter.emitDecisionMade(decision, c); // duplicate

      expect(events.filter((e) => e === "routing_decision_made")).toHaveLength(1);
    });
  });
});
