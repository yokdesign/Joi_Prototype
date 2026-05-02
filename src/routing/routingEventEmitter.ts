/**
 * RoutingEventEmitter — structured routing event emission (§18).
 *
 * Wraps the orchestrator's generic recordEvent to produce validated,
 * deduplicated routing events with proper schema enforcement.
 */

import type {
  RoutingDecision,
  RoutedModelRole,
  ProviderHealthState,
  ProviderFailureReason,
  RoutingReasonCode,
} from "./routingTypes.js";
import type { RoutingContext } from "./routingTypes.js";
import {
  validateRoutingDecisionMade,
  validateRoutingInertiaApplied,
  validateRoutingFallback,
  validateRoutingProviderUnavailable,
} from "./routingEventSchemas.js";

export type RoutingEventCallback = (
  sessionId: string,
  eventName: string,
  payload: Record<string, unknown>,
  producer: string,
  confidence: number,
  turnId?: string,
  traceId?: string
) => void;

export class RoutingEventEmitter {
  private readonly emit: RoutingEventCallback;
  /** Track last emitted decisionId per session to prevent duplicates */
  private readonly lastDecisionIds = new Map<string, string>();

  constructor(emit: RoutingEventCallback) {
    this.emit = emit;
  }

  emitDecisionMade(decision: RoutingDecision, ctx: RoutingContext, traceId?: string): void {
    // Dedup: skip if same decisionId already emitted for this session
    if (this.lastDecisionIds.get(ctx.sessionId) === decision.decisionId) return;
    this.lastDecisionIds.set(ctx.sessionId, decision.decisionId);

    const payload = {
      decisionId: decision.decisionId,
      sessionId: decision.sessionId,
      turnId: decision.turnId,
      selectedRole: decision.selectedRole,
      selectedProviderId: decision.selectedProviderId,
      reasonCodes: decision.reasonCodes,
      usedInertia: decision.usedInertia,
      fallbackApplied: decision.fallbackApplied,
      rawRole: decision.debug?.rawRole ?? decision.selectedRole,
      networkHealthLevel: ctx.networkHealth.level,
      riskLevel: ctx.riskLevel,
      turnType: ctx.turnType,
      runProfile: ctx.runProfile,
    };

    const result = validateRoutingDecisionMade(payload);
    if (!result.success) {
      console.warn("[routing] decision.made schema validation failed:", result.error.issues);
    }

    this.emit(
      decision.sessionId,
      "routing_decision_made",
      payload as unknown as Record<string, unknown>,
      "model_router",
      0.95,
      decision.turnId,
      traceId
    );
  }

  /** §18 §9 — aligned field names: roleHeld, reasonCodes */
  emitInertiaApplied(
    decision: RoutingDecision,
    turnsRemainingBefore: number,
    turnsRemainingAfter: number,
    traceId?: string
  ): void {
    const payload = {
      decisionId: decision.decisionId,
      sessionId: decision.sessionId,
      turnId: decision.turnId,
      roleHeld: decision.selectedRole,
      selectedProviderId: decision.selectedProviderId,
      turnsRemainingBefore,
      turnsRemainingAfter,
      reasonCodes: decision.reasonCodes,
    };

    const result = validateRoutingInertiaApplied(payload);
    if (!result.success) {
      console.warn("[routing] inertia.applied schema validation failed:", result.error.issues);
    }

    this.emit(
      decision.sessionId,
      "routing_inertia_applied",
      payload as unknown as Record<string, unknown>,
      "model_router",
      0.90,
      decision.turnId,
      traceId
    );
  }

  /** §18 §10 — aligned field names: originalRole, dueTo enum, reasonCodes */
  emitFallback(
    decision: RoutingDecision,
    originalProviderId: string,
    fallbackRole: RoutedModelRole,
    fallbackProviderId: string,
    dueTo: "provider_down" | "provider_degraded" | "timeout" | "manual_override",
    reasonCodes: RoutingReasonCode[],
    traceId?: string
  ): void {
    const payload = {
      decisionId: decision.decisionId,
      originDecisionId: decision.originDecisionId ?? decision.decisionId,
      sessionId: decision.sessionId,
      turnId: decision.turnId,
      originalRole: decision.selectedRole,
      originalProviderId,
      fallbackRole,
      fallbackProviderId,
      reasonCodes,
      dueTo,
    };

    const result = validateRoutingFallback(payload);
    if (!result.success) {
      console.warn("[routing] fallback schema validation failed:", result.error.issues);
    }

    this.emit(
      decision.sessionId,
      "routing_fallback",
      payload as unknown as Record<string, unknown>,
      "model_router",
      0.88,
      decision.turnId,
      traceId
    );
  }

  /** §18 — emitted when provider health transitions to down */
  emitProviderUnavailable(
    sessionId: string,
    providerId: string,
    role: RoutedModelRole,
    previousHealth: ProviderHealthState,
    currentHealth: ProviderHealthState,
    consecutiveFailures: number,
    reason: ProviderFailureReason,
    traceId?: string
  ): void {
    const payload = {
      providerId,
      role,
      previousHealth,
      currentHealth,
      consecutiveFailures,
      reason,
    };

    const result = validateRoutingProviderUnavailable(payload);
    if (!result.success) {
      console.warn("[routing] provider.unavailable schema validation failed:", result.error.issues);
    }

    this.emit(
      sessionId,
      "routing_provider_unavailable",
      payload as unknown as Record<string, unknown>,
      "model_router",
      0.85,
      undefined,
      traceId
    );
  }

  removeSession(sessionId: string): void {
    this.lastDecisionIds.delete(sessionId);
  }
}
