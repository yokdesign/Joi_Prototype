/**
 * StateAwareRouter — implements ModelRouter (§16 / §17).
 *
 * Decision priority chain (§16 §9, §17 §11.4):
 *   P0: Weak network guard (unstable → force primary; degraded → block escalation)
 *   P1: Async utility tasks → memory_utility
 *   P2: Routing inertia → hold escalation_dialogue
 *   P3: Risk escalation (riskLevel >= 2 / riskMode bound|step_back / delicate_repair)
 *   P4: Demo critical moment
 *   P5: Persona drift high
 *   P6: Fallback recovery
 *   P7: Default → primary_dialogue
 *
 * Inertia (§16 §10):
 *   Once escalation_dialogue is entered, locked for minEscalationTurns.
 *   Released when consecutiveLowRiskTurns >= releaseAfterLowRiskTurns
 *   AND raw decision is NOT escalation.
 *
 * Provider resolution (§17 §9):
 *   Uses ProviderRegistry.resolveHealthyProvider() for the selected role.
 *   If no healthy provider → fallback to primary_dialogue + escalation_provider_down reason.
 */

import { randomUUID } from "node:crypto";
import type {
  ModelRouter,
  RoutedModelRole,
  RoutingContext,
  RoutingDecision,
  RoutingReasonCode,
  RoutingInertiaState,
  ProviderRegistry,
} from "./routingTypes.js";

export interface StateAwareRouterConfig {
  /** Minimum turns to hold escalation after entering. Default: 2 */
  minEscalationTurns?: number;
  /** Consecutive low-risk turns before inertia is released. Default: 2 */
  releaseAfterLowRiskTurns?: number;
}

interface SessionInertia {
  turnsRemaining: number;
  consecutiveLowRiskTurns: number;
}

export class StateAwareRouter implements ModelRouter {
  private readonly minEscalationTurns: number;
  private readonly releaseAfterLowRiskTurns: number;
  private readonly sessions = new Map<string, SessionInertia>();
  private readonly registry: ProviderRegistry | null;

  constructor(
    registry: ProviderRegistry | null = null,
    config: StateAwareRouterConfig = {}
  ) {
    this.registry = registry;
    this.minEscalationTurns = config.minEscalationTurns ?? 2;
    this.releaseAfterLowRiskTurns = config.releaseAfterLowRiskTurns ?? 2;
  }

  decide(ctx: RoutingContext): RoutingDecision {
    const reasonCodes: RoutingReasonCode[] = [];
    const inertia = this.getOrCreateInertia(ctx.sessionId);
    const inertiaBefore = inertia.turnsRemaining;

    // ── Unified priority chain (§16 §9) ──────────────────────────

    let selectedRole: RoutedModelRole;
    let usedInertia = false;
    let networkBlockedEscalation = false;

    // P0: Weak network guard (§16 §11)
    if (ctx.networkHealth.level === "unstable") {
      reasonCodes.push("network_unstable_force_primary");
      selectedRole = "primary_dialogue";
    } else {
      // Track if degraded blocks escalation (checked later)
      networkBlockedEscalation = ctx.networkHealth.level === "degraded";

      // P1: Async utility tasks
      if (ctx.turnType === "memory_summary" || ctx.turnType === "handoff") {
        reasonCodes.push("async_utility_task");
        selectedRole = "memory_utility";
      }
      // P2: Routing inertia (§16 §10) — before risk escalation
      else if (inertia.turnsRemaining > 0) {
        const isLowRisk = ctx.riskLevel === 0
          && (ctx.riskMode === "normal" || ctx.riskMode === "observe")
          && ctx.personaDriftRisk === "low";

        if (isLowRisk) {
          inertia.consecutiveLowRiskTurns++;
        } else {
          inertia.consecutiveLowRiskTurns = 0;
        }

        if (inertia.consecutiveLowRiskTurns >= this.releaseAfterLowRiskTurns) {
          // Release inertia
          inertia.turnsRemaining = 0;
          inertia.consecutiveLowRiskTurns = 0;
          reasonCodes.push("inertia_released");
          // Fall through to P3+ for fresh decision
          selectedRole = this.pickFromP3(ctx, reasonCodes, networkBlockedEscalation);
        } else {
          // Hold inertia
          inertia.turnsRemaining--;
          usedInertia = true;

          if (networkBlockedEscalation) {
            // Degraded network overrides inertia escalation
            reasonCodes.push("network_degraded_force_primary");
            selectedRole = "primary_dialogue";
          } else {
            reasonCodes.push("inertia_lock");
            selectedRole = "escalation_dialogue";
          }
        }
      }
      // P3+: Fresh decision
      else {
        selectedRole = this.pickFromP3(ctx, reasonCodes, networkBlockedEscalation);
      }
    }

    // Update inertia: if we just decided escalation (not via inertia), start lock
    if (selectedRole === "escalation_dialogue" && !usedInertia) {
      inertia.turnsRemaining = this.minEscalationTurns;
      inertia.consecutiveLowRiskTurns = 0;
    }

    // Track low-risk for non-inertia turns
    if (!usedInertia && inertia.turnsRemaining === 0) {
      const isLowRisk = ctx.riskLevel === 0
        && (ctx.riskMode === "normal" || ctx.riskMode === "observe")
        && ctx.personaDriftRisk === "low";
      if (isLowRisk) {
        inertia.consecutiveLowRiskTurns++;
      } else {
        inertia.consecutiveLowRiskTurns = 0;
      }
    }

    // ── Provider resolution (§17 §9) ─────────────────────────────

    let selectedProviderId = `default-${selectedRole}`;
    let fallbackApplied = false;

    if (this.registry) {
      const provider = this.registry.resolveHealthyProvider(selectedRole);
      if (provider) {
        selectedProviderId = provider.providerId;
      } else if (selectedRole !== "primary_dialogue") {
        // No healthy provider for non-primary role → fallback
        const primaryProvider = this.registry.resolveHealthyProvider("primary_dialogue");
        if (primaryProvider) {
          reasonCodes.push("escalation_provider_down");
          reasonCodes.push("fallback_primary");
          selectedRole = "primary_dialogue";
          selectedProviderId = primaryProvider.providerId;
          fallbackApplied = true;
        }
      }
    }

    // ── Build decision ───────────────────────────────────────────

    const inertiaState: RoutingInertiaState = {
      currentRole: inertia.turnsRemaining > 0 ? "escalation_dialogue" : null,
      turnsRemaining: inertia.turnsRemaining,
      consecutiveLowRiskTurns: inertia.consecutiveLowRiskTurns,
    };

    return {
      decisionId: randomUUID(),
      sessionId: ctx.sessionId,
      turnId: ctx.turnId,
      selectedRole,
      selectedProviderId,
      reasonCodes,
      usedInertia,
      fallbackApplied,
      debug: {
        rawRole: selectedRole,
        inertiaState,
        networkHealth: ctx.networkHealth,
        evaluatedAt: Date.now(),
      },
    };
  }

  /**
   * P3-P7 decision chain — called when P0/P1/P2 don't short-circuit.
   */
  private pickFromP3(
    ctx: RoutingContext,
    reasons: RoutingReasonCode[],
    networkBlockedEscalation: boolean
  ): RoutedModelRole {
    // Helper: if escalation is the raw answer but network is degraded, downgrade
    const escalateOrDegrade = (reason: RoutingReasonCode): RoutedModelRole => {
      if (networkBlockedEscalation) {
        reasons.push("network_degraded_force_primary");
        return "primary_dialogue";
      }
      reasons.push(reason);
      return "escalation_dialogue";
    };

    // P3: Risk escalation
    if (ctx.riskLevel >= 2) {
      return escalateOrDegrade("risk_level_high");
    }
    if (ctx.riskMode === "bound" || ctx.riskMode === "step_back") {
      return escalateOrDegrade("risk_mode_escalated");
    }
    if (ctx.turnType === "delicate_repair") {
      return escalateOrDegrade("delicate_repair");
    }

    // P4: Demo critical moment
    if (ctx.runProfile === "demo" && (ctx.turnType === "critical_boundary" || ctx.turnType === "demo_critical")) {
      return escalateOrDegrade("demo_critical_moment");
    }

    // P5: Persona drift
    if (ctx.personaDriftRisk === "high") {
      return escalateOrDegrade("persona_drift_high");
    }

    // P6: Fallback recovery
    if (ctx.turnType === "fallback_recovery") {
      return escalateOrDegrade("fallback_recovery");
    }

    // P7: Default
    reasons.push("default_primary");
    return "primary_dialogue";
  }

  removeSession(sessionId: string): void {
    this.sessions.delete(sessionId);
  }

  /** Expose inertia state for observability / context assembly */
  getInertiaSnapshot(sessionId: string): RoutingInertiaState {
    const inertia = this.sessions.get(sessionId);
    if (!inertia) {
      return { currentRole: null, turnsRemaining: 0, consecutiveLowRiskTurns: 0 };
    }
    return {
      currentRole: inertia.turnsRemaining > 0 ? "escalation_dialogue" : null,
      turnsRemaining: inertia.turnsRemaining,
      consecutiveLowRiskTurns: inertia.consecutiveLowRiskTurns,
    };
  }

  private getOrCreateInertia(sessionId: string): SessionInertia {
    let inertia = this.sessions.get(sessionId);
    if (!inertia) {
      inertia = { turnsRemaining: 0, consecutiveLowRiskTurns: 0 };
      this.sessions.set(sessionId, inertia);
    }
    return inertia;
  }
}
