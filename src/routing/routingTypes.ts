/**
 * Routing types — aligned with Docs 16-20.
 *
 * This file defines the complete type system for Joi's StateAwareRouter,
 * ProviderRegistry, RoutingDecision, and routing events.
 */

import type { DeescalationStage, RiskLevel } from "../safety/gradientDeescalation.js";

// ─── Run & Turn Classification ──────────────────────────────────────

export type RunProfile = "demo" | "product" | "developer";

export type TurnType =
  | "everyday"
  | "affective_ack"
  | "critical_boundary"
  | "delicate_repair"
  | "memory_summary"
  | "handoff"
  | "backchannel"
  | "pause_fill"
  | "demo_critical"
  | "fallback_recovery";

export type PersonaDriftRisk = "low" | "medium" | "high";

/** §16 §6 — aligned with MemoryFirewall modes */
export type MemoryUseMode = "normal" | "cautious" | "firewalled";

// ─── Network Health (§16 §11) ───────────────────────────────────────

/** §16 §11: healthy / degraded / unstable */
export type NetworkHealthLevel = "healthy" | "degraded" | "unstable";

export interface NetworkHealth {
  level: NetworkHealthLevel;
  rttMs: number;
  packetLossPercent: number;
}

// ─── Routing Inertia (§16 §10) ─────────────────────────────────────

export interface RoutingInertiaState {
  /** §16 §6: currentRole — the role being held by inertia */
  currentRole: RoutedModelRole | null;
  turnsRemaining: number;
  /** Extension: consecutive low-risk turns for smart release */
  consecutiveLowRiskTurns: number;
}

// ─── RoutingContext (§16 §6) ────────────────────────────────────────

export type RoutingContext = {
  sessionId: string;
  turnId: string;
  runProfile: RunProfile;
  riskLevel: RiskLevel;
  riskMode: DeescalationStage;
  turnType: TurnType;
  personaDriftRisk: PersonaDriftRisk;
  latencyBudgetRemainingMs: number;
  memoryUseMode: MemoryUseMode;
  networkHealth: NetworkHealth;
  routingInertiaState?: RoutingInertiaState;
};

// ─── Model Roles ────────────────────────────────────────────────────

export type RoutedModelRole =
  | "primary_dialogue"
  | "escalation_dialogue"
  | "memory_utility"
  | "evaluation";

// ─── Reason Codes (§18 §7) ─────────────────────────────────────────

export type RoutingReasonCode =
  | "network_degraded_force_primary"
  | "network_unstable_force_primary"
  | "async_utility_task"
  | "inertia_lock"
  | "inertia_released"
  | "risk_level_high"
  | "risk_mode_escalated"
  | "demo_critical_moment"
  | "persona_drift_high"
  | "delicate_repair"
  | "fallback_recovery"
  | "default_primary"
  | "escalation_provider_down"
  | "fallback_primary";

// ─── RoutingDecision (§17 §7) ──────────────────────────────────────

export interface RoutingDecision {
  decisionId: string;
  sessionId: string;
  turnId: string;
  selectedRole: RoutedModelRole;
  selectedProviderId: string;
  reasonCodes: RoutingReasonCode[];
  usedInertia: boolean;
  fallbackApplied: boolean;
  originDecisionId?: string;
  debug?: {
    rawRole: RoutedModelRole;
    inertiaState: RoutingInertiaState;
    networkHealth: NetworkHealth;
    evaluatedAt: number;
  };
}

// ─── ModelRouter Interface (§17) ────────────────────────────────────

export interface ModelRouter {
  decide(ctx: RoutingContext): RoutingDecision;
  /** Clear per-session routing state (e.g. escalation inertia). */
  removeSession?(sessionId: string): void;
}

// ─── Provider Types (§17 §8-9) ──────────────────────────────────────

export type ProviderRuntimeMode = "mock" | "real" | "escalated";

export type ProviderHealthState = "healthy" | "degraded" | "down";

export type ProviderFailureReason =
  | "health_check_failed"
  | "hard_failure"
  | "timeout"
  | "manual_disable";

export interface ProviderHealthConfig {
  /** Failures before transitioning to degraded. Default: 2 */
  failuresToDegraded: number;
  /** Failures before transitioning to down. Default: 5 */
  failuresToDown: number;
  /** Consecutive successes to recover from degraded/down. Default: 3 */
  successesToRecover: number;
  /** Cooldown before retrying a down provider (ms). Default: 30000 */
  cooldownMs: number;
}

export interface ModelProvider {
  readonly providerId: string;
  readonly role: RoutedModelRole;
  readonly runtimeMode: ProviderRuntimeMode;
  healthCheck?(): Promise<boolean>;
}

// ─── ProviderRegistry Interface (§17 §9) ────────────────────────────

export interface ProviderRegistry {
  register(provider: ModelProvider): void;
  getProvidersByRole(role: RoutedModelRole): ModelProvider[];
  getProviderById(id: string): ModelProvider | undefined;
  /** §17 §9: getHealth(role?) → Record<providerId, ProviderHealthState> */
  getHealth(role?: RoutedModelRole): Record<string, ProviderHealthState>;
  /** Convenience: single provider health lookup */
  getHealthById(providerId: string): ProviderHealthState;
  resolveHealthyProvider(role: RoutedModelRole): ModelProvider | undefined;
  /** §17 §9: reason is required for audit trail */
  reportProviderFailure(providerId: string, reason: ProviderFailureReason): void;
  reportProviderRecovery(providerId: string): void;
}

// ─── Routing Events (§18) ───────────────────────────────────────────

export interface RoutingDecisionMadePayload {
  decisionId: string;
  sessionId: string;
  turnId: string;
  selectedRole: RoutedModelRole;
  selectedProviderId: string;
  reasonCodes: RoutingReasonCode[];
  usedInertia: boolean;
  fallbackApplied: boolean;
  rawRole: RoutedModelRole;
  networkHealthLevel: NetworkHealthLevel;
  riskLevel: RiskLevel;
  turnType: TurnType;
  runProfile: RunProfile;
}

/** §18 §9 — field names aligned: roleHeld, reasonCodes required */
export interface RoutingInertiaAppliedPayload {
  decisionId: string;
  sessionId: string;
  turnId: string;
  roleHeld: RoutedModelRole;
  selectedProviderId?: string;
  turnsRemainingBefore: number;
  turnsRemainingAfter: number;
  reasonCodes: RoutingReasonCode[];
}

/** §18 §10 — field names aligned: originalRole, dueTo enum, reasonCodes required */
export interface RoutingFallbackPayload {
  decisionId: string;
  originDecisionId: string;
  sessionId: string;
  turnId: string;
  originalRole: RoutedModelRole;
  originalProviderId?: string;
  fallbackRole: RoutedModelRole;
  fallbackProviderId?: string;
  reasonCodes: RoutingReasonCode[];
  dueTo: "provider_down" | "provider_degraded" | "timeout" | "manual_override";
}

/** §18 — reason enum required */
export interface RoutingProviderUnavailablePayload {
  providerId: string;
  role: RoutedModelRole;
  previousHealth: ProviderHealthState;
  currentHealth: ProviderHealthState;
  consecutiveFailures: number;
  reason: ProviderFailureReason;
}
