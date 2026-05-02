/**
 * Layer 1 — Router Logic Tests (§19 Layer 1)
 *
 * Tests the StateAwareRouter decision chain in isolation:
 *   P0: weak network guard (unstable + degraded)
 *   P1: async utility
 *   P2: inertia lock + release
 *   P3: risk escalation
 *   P4: demo critical
 *   P5: persona drift
 *   P6: fallback recovery
 *   P7: default primary
 */

import { describe, it, expect } from "vitest";
import { StateAwareRouter } from "../../src/routing/stateAwareRouter.js";
import { ctx } from "./routingContextBuilder.js";
import { expectRole, expectReason, expectNoReason, expectInertia, expectFallback, expectSingleDecision } from "./routingAssertions.js";

describe("StateAwareRouter — Layer 1: Router Logic", () => {
  // ── P0: Weak Network Guard ──────────────────────────────────────

  describe("P0: weak network guard", () => {
    it("forces primary_dialogue when network is unstable, even with high risk", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(
        ctx().risk(3).network("unstable", 500, 10).build()
      );
      expectRole(decision, "primary_dialogue");
      expectReason(decision, "network_unstable_force_primary");
      expectNoReason(decision, "risk_level_high");
    });

    it("blocks escalation when network is degraded (high risk → primary)", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(
        ctx().risk(3).network("degraded", 200, 3).build()
      );
      expectRole(decision, "primary_dialogue");
      expectReason(decision, "network_degraded_force_primary");
    });

    it("blocks escalation when network is degraded (persona drift → primary)", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(
        ctx().drift("high").network("degraded", 200, 3).build()
      );
      expectRole(decision, "primary_dialogue");
      expectReason(decision, "network_degraded_force_primary");
    });

    it("allows escalation when network is healthy", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(
        ctx().risk(3).network("healthy").build()
      );
      expectRole(decision, "escalation_dialogue");
      expectReason(decision, "risk_level_high");
    });

    it("allows memory_utility even when network is degraded (P1 > degraded guard)", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(
        ctx().type("memory_summary").network("degraded", 200, 3).build()
      );
      expectRole(decision, "memory_utility");
      expectReason(decision, "async_utility_task");
    });

    it("forces primary for memory_summary when network is unstable (P0 > P1)", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(
        ctx().type("memory_summary").network("unstable", 500, 10).build()
      );
      expectRole(decision, "primary_dialogue");
      expectReason(decision, "network_unstable_force_primary");
    });
  });

  // ── P1: Async Utility ───────────────────────────────────────────

  describe("P1: async utility tasks", () => {
    it("routes memory_summary to memory_utility", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(ctx().type("memory_summary").build());
      expectRole(decision, "memory_utility");
      expectReason(decision, "async_utility_task");
    });

    it("routes handoff to memory_utility", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(ctx().type("handoff").build());
      expectRole(decision, "memory_utility");
    });

    it("memory_summary overrides high risk (P1 > P3)", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(
        ctx().type("memory_summary").risk(3).build()
      );
      expectRole(decision, "memory_utility");
    });
  });

  // ── P2: Inertia ─────────────────────────────────────────────────

  describe("P2: inertia lock & release", () => {
    it("holds escalation for minEscalationTurns after trigger (P2 > P3)", () => {
      const router = new StateAwareRouter(null, { minEscalationTurns: 2, releaseAfterLowRiskTurns: 10 });
      const s = "inertia-test";

      // Turn 1: trigger escalation via risk
      router.decide(ctx().session(s).turn("t1").risk(3).build());

      // Turn 2: low risk but inertia holds
      const d2 = router.decide(ctx().session(s).turn("t2").risk(0).build());
      expectRole(d2, "escalation_dialogue");
      expectInertia(d2, true);
      expectReason(d2, "inertia_lock");

      // Turn 3: low risk, inertia holds (1 remaining)
      const d3 = router.decide(ctx().session(s).turn("t3").risk(0).build());
      expectRole(d3, "escalation_dialogue");
      expectInertia(d3, true);

      // Turn 4: inertia expired, back to primary
      const d4 = router.decide(ctx().session(s).turn("t4").risk(0).build());
      expectRole(d4, "primary_dialogue");
      expectInertia(d4, false);
    });

    it("releases inertia early when consecutive low-risk turns meet threshold", () => {
      const router = new StateAwareRouter(null, {
        minEscalationTurns: 5,
        releaseAfterLowRiskTurns: 2,
      });
      const s = "inertia-release";

      // Trigger escalation
      router.decide(ctx().session(s).turn("t1").risk(3).build());

      // 2 consecutive low-risk turns → release
      router.decide(ctx().session(s).turn("t2").risk(0).build());
      const d3 = router.decide(ctx().session(s).turn("t3").risk(0).build());
      expectRole(d3, "primary_dialogue");
      expectReason(d3, "inertia_released");
    });

    it("resets low-risk counter when risk reappears during inertia", () => {
      const router = new StateAwareRouter(null, {
        minEscalationTurns: 10,
        releaseAfterLowRiskTurns: 2,
      });
      const s = "inertia-reset";

      router.decide(ctx().session(s).turn("t1").risk(3).build());
      router.decide(ctx().session(s).turn("t2").risk(0).build()); // 1 low-risk
      router.decide(ctx().session(s).turn("t3").risk(1).build()); // reset counter
      router.decide(ctx().session(s).turn("t4").risk(0).build()); // 1 low-risk again
      const d5 = router.decide(ctx().session(s).turn("t5").risk(0).build()); // 2 low-risk → release
      expectRole(d5, "primary_dialogue");
      expectReason(d5, "inertia_released");
    });

    it("degraded network overrides inertia escalation (P0 degraded > P2)", () => {
      const router = new StateAwareRouter(null, { minEscalationTurns: 5, releaseAfterLowRiskTurns: 10 });
      const s = "inertia-degraded";

      // Trigger escalation on healthy network
      router.decide(ctx().session(s).turn("t1").risk(3).build());

      // Turn 2: inertia would hold escalation, but network degraded → primary
      const d2 = router.decide(ctx().session(s).turn("t2").risk(0).network("degraded").build());
      expectRole(d2, "primary_dialogue");
      expectReason(d2, "network_degraded_force_primary");
    });
  });

  // ── P3: Risk Escalation ─────────────────────────────────────────

  describe("P3: risk escalation", () => {
    it("escalates on riskLevel >= 2", () => {
      const router = new StateAwareRouter();
      const d2 = router.decide(ctx().risk(2).build());
      expectRole(d2, "escalation_dialogue");
      expectReason(d2, "risk_level_high");

      const d3 = router.decide(ctx().risk(3).turn("t2").build());
      expectRole(d3, "escalation_dialogue");
    });

    it("escalates on riskMode bound", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(ctx().riskMode("bound").build());
      expectRole(decision, "escalation_dialogue");
      expectReason(decision, "risk_mode_escalated");
    });

    it("escalates on riskMode step_back", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(ctx().riskMode("step_back").build());
      expectRole(decision, "escalation_dialogue");
    });

    it("escalates on delicate_repair", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(ctx().type("delicate_repair").build());
      expectRole(decision, "escalation_dialogue");
      expectReason(decision, "delicate_repair");
    });
  });

  // ── P4: Demo Critical ──────────────────────────────────────────

  describe("P4: demo critical moment", () => {
    it("escalates on demo + critical_boundary", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(
        ctx().profile("demo").type("critical_boundary").build()
      );
      expectRole(decision, "escalation_dialogue");
      expectReason(decision, "demo_critical_moment");
    });

    it("escalates on demo + demo_critical", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(
        ctx().profile("demo").type("demo_critical").build()
      );
      expectRole(decision, "escalation_dialogue");
    });

    it("does NOT escalate on product + critical_boundary (demo-only)", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(
        ctx().profile("product").type("critical_boundary").build()
      );
      // critical_boundary without risk doesn't trigger demo_critical_moment
      expectRole(decision, "primary_dialogue");
    });
  });

  // ── P5: Persona Drift ──────────────────────────────────────────

  describe("P5: persona drift", () => {
    it("escalates on persona drift high", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(ctx().drift("high").build());
      expectRole(decision, "escalation_dialogue");
      expectReason(decision, "persona_drift_high");
    });

    it("does NOT escalate on persona drift medium", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(ctx().drift("medium").build());
      expectRole(decision, "primary_dialogue");
    });
  });

  // ── P6: Fallback Recovery ──────────────────────────────────────

  describe("P6: fallback recovery", () => {
    it("escalates on fallback_recovery", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(ctx().type("fallback_recovery").build());
      expectRole(decision, "escalation_dialogue");
      expectReason(decision, "fallback_recovery");
    });
  });

  // ── P7: Default ─────────────────────────────────────────────────

  describe("P7: default primary", () => {
    it("routes everyday turn to primary_dialogue", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(ctx().build());
      expectRole(decision, "primary_dialogue");
      expectReason(decision, "default_primary");
    });

    it("routes backchannel to primary_dialogue", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(ctx().type("backchannel").build());
      expectRole(decision, "primary_dialogue");
    });

    it("routes pause_fill to primary_dialogue", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(ctx().type("pause_fill").build());
      expectRole(decision, "primary_dialogue");
    });
  });

  // ── Decision structure ──────────────────────────────────────────

  describe("Decision structure", () => {
    it("always produces a valid RoutingDecision with at least 1 reasonCode", () => {
      const router = new StateAwareRouter();
      const decision = router.decide(ctx().build());
      expectSingleDecision(decision);
      expect(decision.sessionId).toBe("test-session");
      expect(decision.turnId).toBe("test-turn-1");
      expectFallback(decision, false);
    });

    it("produces unique decisionIds", () => {
      const router = new StateAwareRouter();
      const d1 = router.decide(ctx().turn("t1").build());
      const d2 = router.decide(ctx().turn("t2").build());
      expect(d1.decisionId).not.toBe(d2.decisionId);
    });
  });

  // ── Session cleanup ─────────────────────────────────────────────

  describe("Session cleanup", () => {
    it("removeSession clears inertia state", () => {
      const router = new StateAwareRouter();
      const s = "cleanup-test";
      router.decide(ctx().session(s).risk(3).build());
      router.removeSession(s);
      const d = router.decide(ctx().session(s).risk(0).build());
      expectRole(d, "primary_dialogue");
      expectInertia(d, false);
    });
  });

  // ── Priority ordering verification ──────────────────────────────

  describe("Priority ordering", () => {
    it("P3 risk > P4 demo: risk escalation fires before demo check", () => {
      const router = new StateAwareRouter();
      // Both risk=3 and demo+critical_boundary apply, but risk is P3 (higher)
      const decision = router.decide(
        ctx().profile("demo").type("critical_boundary").risk(3).build()
      );
      expectRole(decision, "escalation_dialogue");
      expectReason(decision, "risk_level_high");
      expectNoReason(decision, "demo_critical_moment");
    });

    it("P2 inertia > P3 risk: inertia fires before fresh risk check", () => {
      const router = new StateAwareRouter(null, { minEscalationTurns: 3, releaseAfterLowRiskTurns: 10 });
      const s = "priority-test";

      // Trigger escalation
      router.decide(ctx().session(s).turn("t1").risk(3).build());

      // Turn 2: risk=0 but inertia holds → escalation (P2 short-circuits P3)
      const d2 = router.decide(ctx().session(s).turn("t2").risk(0).build());
      expectRole(d2, "escalation_dialogue");
      expectReason(d2, "inertia_lock");
      expectNoReason(d2, "default_primary");
    });
  });
});
