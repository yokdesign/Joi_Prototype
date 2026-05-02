/**
 * DefaultModelRouter — legacy router kept for backward compatibility.
 * Replaced by StateAwareRouter as the default in DuplexOrchestrator.
 *
 * @deprecated Use StateAwareRouter instead.
 */

import { randomUUID } from "node:crypto";
import type {
  ModelRouter,
  RoutedModelRole,
  RoutingContext,
  RoutingDecision,
  RoutingReasonCode,
  RoutingInertiaState,
} from "./routingTypes.js";

export interface RouterConfig {
  minEscalationTurns?: number;
}

export class DefaultModelRouter implements ModelRouter {
  private readonly minEscalationTurns: number;
  private readonly escalationLocks = new Map<string, number>();

  constructor(config: RouterConfig = {}) {
    this.minEscalationTurns = config.minEscalationTurns ?? 2;
  }

  decide(ctx: RoutingContext): RoutingDecision {
    const reasonCodes: RoutingReasonCode[] = [];
    const raw = this.rawPick(ctx, reasonCodes);

    const remaining = this.escalationLocks.get(ctx.sessionId) ?? 0;
    let selectedRole: RoutedModelRole = raw;
    let usedInertia = false;

    if (raw === "escalation_dialogue") {
      this.escalationLocks.set(ctx.sessionId, this.minEscalationTurns);
    } else if (remaining > 0) {
      this.escalationLocks.set(ctx.sessionId, remaining - 1);
      selectedRole = "escalation_dialogue";
      usedInertia = true;
      reasonCodes.push("inertia_lock");
    }

    const inertiaState: RoutingInertiaState = {
      currentRole: (this.escalationLocks.get(ctx.sessionId) ?? 0) > 0 ? "escalation_dialogue" : null,
      turnsRemaining: this.escalationLocks.get(ctx.sessionId) ?? 0,
      consecutiveLowRiskTurns: 0,
    };

    return {
      decisionId: randomUUID(),
      sessionId: ctx.sessionId,
      turnId: ctx.turnId,
      selectedRole,
      selectedProviderId: `default-${selectedRole}`,
      reasonCodes,
      usedInertia,
      fallbackApplied: false,
      debug: {
        rawRole: raw,
        inertiaState,
        networkHealth: ctx.networkHealth,
        evaluatedAt: Date.now(),
      },
    };
  }

  private rawPick(ctx: RoutingContext, reasons: RoutingReasonCode[]): RoutedModelRole {
    if (ctx.turnType === "memory_summary" || ctx.turnType === "handoff") {
      reasons.push("async_utility_task");
      return "memory_utility";
    }

    if (ctx.networkHealth.level === "unstable") {
      reasons.push("network_unstable_force_primary");
      return "primary_dialogue";
    }

    if (ctx.runProfile === "demo" && (ctx.turnType === "critical_boundary" || ctx.turnType === "demo_critical")) {
      reasons.push("demo_critical_moment");
      return "escalation_dialogue";
    }

    if (ctx.riskLevel >= 2) {
      reasons.push("risk_level_high");
      return "escalation_dialogue";
    }

    if (ctx.personaDriftRisk === "high") {
      reasons.push("persona_drift_high");
      return "escalation_dialogue";
    }

    if (ctx.turnType === "delicate_repair") {
      reasons.push("delicate_repair");
      return "escalation_dialogue";
    }

    if (ctx.riskMode === "bound" || ctx.riskMode === "step_back") {
      reasons.push("risk_mode_escalated");
      return "escalation_dialogue";
    }

    reasons.push("default_primary");
    return "primary_dialogue";
  }

  removeSession(sessionId: string): void {
    this.escalationLocks.delete(sessionId);
  }
}
