/**
 * Layer 3 — Routing Events Tests (§19 Layer 3)
 *
 * Validates:
 *   - routing.decision.made schema compliance
 *   - routing.inertia.applied schema (roleHeld, reasonCodes)
 *   - routing.fallback schema (originalRole, dueTo enum, reasonCodes)
 *   - routing.provider.unavailable schema (reason enum)
 *   - Event deduplication
 *   - Single decision per turn atomicity
 */

import { describe, it, expect } from "vitest";
import {
  validateRoutingDecisionMade,
  validateRoutingInertiaApplied,
  validateRoutingFallback,
  validateRoutingProviderUnavailable,
} from "../../src/routing/routingEventSchemas.js";
import { RoutingEventEmitter } from "../../src/routing/routingEventEmitter.js";
import { StateAwareRouter } from "../../src/routing/stateAwareRouter.js";
import { ctx } from "./routingContextBuilder.js";
import type { RoutingDecision } from "../../src/routing/routingTypes.js";

describe("Routing Events — Layer 3", () => {
  // ── Schema validation ───────────────────────────────────────────

  describe("routing.decision.made schema", () => {
    it("validates a correct payload", () => {
      const result = validateRoutingDecisionMade({
        decisionId: "550e8400-e29b-41d4-a716-446655440000",
        sessionId: "s1",
        turnId: "t1",
        selectedRole: "primary_dialogue",
        selectedProviderId: "default-primary_dialogue",
        reasonCodes: ["default_primary"],
        usedInertia: false,
        fallbackApplied: false,
        rawRole: "primary_dialogue",
        networkHealthLevel: "healthy",
        riskLevel: 0,
        turnType: "everyday",
        runProfile: "product",
      });
      expect(result.success).toBe(true);
    });

    it("rejects empty reasonCodes", () => {
      const result = validateRoutingDecisionMade({
        decisionId: "550e8400-e29b-41d4-a716-446655440000",
        sessionId: "s1",
        turnId: "t1",
        selectedRole: "primary_dialogue",
        selectedProviderId: "p1",
        reasonCodes: [],
        usedInertia: false,
        fallbackApplied: false,
        rawRole: "primary_dialogue",
        networkHealthLevel: "healthy",
        riskLevel: 0,
        turnType: "everyday",
        runProfile: "product",
      });
      expect(result.success).toBe(false);
    });

    it("rejects invalid role", () => {
      const result = validateRoutingDecisionMade({
        decisionId: "550e8400-e29b-41d4-a716-446655440000",
        sessionId: "s1",
        turnId: "t1",
        selectedRole: "invalid_role",
        selectedProviderId: "p1",
        reasonCodes: ["default_primary"],
        usedInertia: false,
        fallbackApplied: false,
        rawRole: "primary_dialogue",
        networkHealthLevel: "healthy",
        riskLevel: 0,
        turnType: "everyday",
        runProfile: "product",
      });
      expect(result.success).toBe(false);
    });

    it("accepts new reason codes (network_degraded_force_primary)", () => {
      const result = validateRoutingDecisionMade({
        decisionId: "550e8400-e29b-41d4-a716-446655440000",
        sessionId: "s1",
        turnId: "t1",
        selectedRole: "primary_dialogue",
        selectedProviderId: "p1",
        reasonCodes: ["network_degraded_force_primary"],
        usedInertia: false,
        fallbackApplied: false,
        rawRole: "escalation_dialogue",
        networkHealthLevel: "degraded",
        riskLevel: 3,
        turnType: "everyday",
        runProfile: "product",
      });
      expect(result.success).toBe(true);
    });
  });

  describe("routing.inertia.applied schema (§18 §9)", () => {
    it("validates a correct payload with roleHeld and reasonCodes", () => {
      const result = validateRoutingInertiaApplied({
        decisionId: "550e8400-e29b-41d4-a716-446655440000",
        sessionId: "s1",
        turnId: "t1",
        roleHeld: "escalation_dialogue",
        selectedProviderId: "e1",
        turnsRemainingBefore: 2,
        turnsRemainingAfter: 1,
        reasonCodes: ["inertia_lock"],
      });
      expect(result.success).toBe(true);
    });

    it("rejects missing reasonCodes", () => {
      const result = validateRoutingInertiaApplied({
        decisionId: "550e8400-e29b-41d4-a716-446655440000",
        sessionId: "s1",
        turnId: "t1",
        roleHeld: "escalation_dialogue",
        turnsRemainingBefore: 2,
        turnsRemainingAfter: 1,
        // reasonCodes missing
      });
      expect(result.success).toBe(false);
    });
  });

  describe("routing.fallback schema (§18 §10)", () => {
    it("validates a correct payload with originalRole, dueTo enum, reasonCodes", () => {
      const result = validateRoutingFallback({
        decisionId: "550e8400-e29b-41d4-a716-446655440000",
        originDecisionId: "550e8400-e29b-41d4-a716-446655440000",
        sessionId: "s1",
        turnId: "t1",
        originalRole: "escalation_dialogue",
        originalProviderId: "e1",
        fallbackRole: "primary_dialogue",
        fallbackProviderId: "p1",
        reasonCodes: ["escalation_provider_down", "fallback_primary"],
        dueTo: "provider_down",
      });
      expect(result.success).toBe(true);
    });

    it("rejects free-form dueTo string", () => {
      const result = validateRoutingFallback({
        decisionId: "550e8400-e29b-41d4-a716-446655440000",
        originDecisionId: "550e8400-e29b-41d4-a716-446655440000",
        sessionId: "s1",
        turnId: "t1",
        originalRole: "escalation_dialogue",
        fallbackRole: "primary_dialogue",
        reasonCodes: ["escalation_provider_down"],
        dueTo: "some random error string",
      });
      expect(result.success).toBe(false);
    });

    it("rejects missing reasonCodes", () => {
      const result = validateRoutingFallback({
        decisionId: "550e8400-e29b-41d4-a716-446655440000",
        originDecisionId: "550e8400-e29b-41d4-a716-446655440000",
        sessionId: "s1",
        turnId: "t1",
        originalRole: "escalation_dialogue",
        fallbackRole: "primary_dialogue",
        dueTo: "provider_down",
      });
      expect(result.success).toBe(false);
    });
  });

  describe("routing.provider.unavailable schema", () => {
    it("validates a correct payload with reason enum", () => {
      const result = validateRoutingProviderUnavailable({
        providerId: "e1",
        role: "escalation_dialogue",
        previousHealth: "degraded",
        currentHealth: "down",
        consecutiveFailures: 5,
        reason: "hard_failure",
      });
      expect(result.success).toBe(true);
    });

    it("rejects missing reason", () => {
      const result = validateRoutingProviderUnavailable({
        providerId: "e1",
        role: "escalation_dialogue",
        previousHealth: "degraded",
        currentHealth: "down",
        consecutiveFailures: 5,
      });
      expect(result.success).toBe(false);
    });
  });

  // ── Event emitter deduplication ─────────────────────────────────

  describe("RoutingEventEmitter deduplication", () => {
    it("does not emit duplicate decision for same decisionId", () => {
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

    it("emits for different decisionIds", () => {
      const events: string[] = [];
      const emitter = new RoutingEventEmitter(
        (_sid, eventName) => { events.push(eventName); }
      );

      const router = new StateAwareRouter();
      const d1 = router.decide(ctx().turn("t1").build());
      const d2 = router.decide(ctx().turn("t2").build());

      emitter.emitDecisionMade(d1, ctx().turn("t1").build());
      emitter.emitDecisionMade(d2, ctx().turn("t2").build());

      expect(events.filter((e) => e === "routing_decision_made")).toHaveLength(2);
    });
  });

  // ── Single decision per turn ────────────────────────────────────

  describe("Single decision per turn atomicity", () => {
    it("each turn produces exactly one RoutingDecision", () => {
      const router = new StateAwareRouter();
      const decisions: RoutingDecision[] = [];

      for (let i = 0; i < 5; i++) {
        decisions.push(router.decide(ctx().turn(`t${i}`).build()));
      }

      const ids = new Set(decisions.map((d) => d.decisionId));
      expect(ids.size).toBe(5);
    });
  });
});
