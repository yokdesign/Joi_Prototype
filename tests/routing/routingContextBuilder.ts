/**
 * RoutingContextBuilder — test helper for constructing RoutingContext (§19).
 *
 * Provides a fluent API to build RoutingContext instances with sensible defaults,
 * making routing tests concise and readable.
 */

import type { RoutingContext, TurnType, RunProfile, PersonaDriftRisk, MemoryUseMode, NetworkHealthLevel, RoutedModelRole } from "../../src/routing/routingTypes.js";
import type { DeescalationStage, RiskLevel } from "../../src/safety/gradientDeescalation.js";

export class RoutingContextBuilder {
  private ctx: RoutingContext = {
    sessionId: "test-session",
    turnId: "test-turn-1",
    runProfile: "product",
    riskLevel: 0 as RiskLevel,
    riskMode: "normal",
    turnType: "everyday",
    personaDriftRisk: "low",
    latencyBudgetRemainingMs: 800,
    memoryUseMode: "normal",
    networkHealth: { level: "healthy", rttMs: 50, packetLossPercent: 0 },
    routingInertiaState: { currentRole: null, turnsRemaining: 0, consecutiveLowRiskTurns: 0 },
  };

  session(id: string): this { this.ctx.sessionId = id; return this; }
  turn(id: string): this { this.ctx.turnId = id; return this; }
  profile(p: RunProfile): this { this.ctx.runProfile = p; return this; }
  risk(level: RiskLevel): this { this.ctx.riskLevel = level; return this; }
  riskMode(mode: DeescalationStage): this { this.ctx.riskMode = mode; return this; }
  type(t: TurnType): this { this.ctx.turnType = t; return this; }
  drift(d: PersonaDriftRisk): this { this.ctx.personaDriftRisk = d; return this; }
  latency(ms: number): this { this.ctx.latencyBudgetRemainingMs = ms; return this; }
  memory(m: MemoryUseMode): this { this.ctx.memoryUseMode = m; return this; }
  network(level: NetworkHealthLevel, rttMs = 50, packetLoss = 0): this {
    this.ctx.networkHealth = { level, rttMs, packetLossPercent: packetLoss };
    return this;
  }
  inertia(currentRole: RoutedModelRole | null, turnsRemaining = 0, consecutiveLowRisk = 0): this {
    this.ctx.routingInertiaState = { currentRole, turnsRemaining, consecutiveLowRiskTurns: consecutiveLowRisk };
    return this;
  }

  build(): RoutingContext { return { ...this.ctx }; }
}

export function ctx(): RoutingContextBuilder {
  return new RoutingContextBuilder();
}
