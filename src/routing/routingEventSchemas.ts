/**
 * Routing event schemas — Zod validation for routing events (§18).
 *
 * Every routing event emitted by the system MUST pass through these schemas
 * to guarantee structural correctness and replay compatibility.
 */

import { z } from "zod";

// ─── Shared enums ───────────────────────────────────────────────────

const RoutedModelRoleSchema = z.enum([
  "primary_dialogue",
  "escalation_dialogue",
  "memory_utility",
  "evaluation",
]);

const RoutingReasonCodeSchema = z.enum([
  "network_degraded_force_primary",
  "network_unstable_force_primary",
  "async_utility_task",
  "inertia_lock",
  "inertia_released",
  "risk_level_high",
  "risk_mode_escalated",
  "demo_critical_moment",
  "persona_drift_high",
  "delicate_repair",
  "fallback_recovery",
  "default_primary",
  "escalation_provider_down",
  "fallback_primary",
]);

const NetworkHealthLevelSchema = z.enum(["healthy", "degraded", "unstable"]);
const ProviderHealthStateSchema = z.enum(["healthy", "degraded", "down"]);
const RunProfileSchema = z.enum(["demo", "product", "developer"]);
const TurnTypeSchema = z.enum([
  "everyday", "affective_ack", "critical_boundary", "delicate_repair",
  "memory_summary", "handoff", "backchannel", "pause_fill",
  "demo_critical", "fallback_recovery",
]);

const ProviderFailureReasonSchema = z.enum([
  "health_check_failed", "hard_failure", "timeout", "manual_disable",
]);

const FallbackDueToSchema = z.enum([
  "provider_down", "provider_degraded", "timeout", "manual_override",
]);

// ─── routing.decision.made (§18 §8) ────────────────────────────────

export const RoutingDecisionMadeSchema = z.object({
  decisionId: z.string().uuid(),
  sessionId: z.string(),
  turnId: z.string(),
  selectedRole: RoutedModelRoleSchema,
  selectedProviderId: z.string(),
  reasonCodes: z.array(RoutingReasonCodeSchema).min(1),
  usedInertia: z.boolean(),
  fallbackApplied: z.boolean(),
  rawRole: RoutedModelRoleSchema,
  networkHealthLevel: NetworkHealthLevelSchema,
  riskLevel: z.number().int().min(0).max(3),
  turnType: TurnTypeSchema,
  runProfile: RunProfileSchema,
});

// ─── routing.inertia.applied (§18 §9) ──────────────────────────────

export const RoutingInertiaAppliedSchema = z.object({
  decisionId: z.string().uuid(),
  sessionId: z.string(),
  turnId: z.string(),
  roleHeld: RoutedModelRoleSchema,
  selectedProviderId: z.string().optional(),
  turnsRemainingBefore: z.number().int().min(0),
  turnsRemainingAfter: z.number().int().min(0),
  reasonCodes: z.array(RoutingReasonCodeSchema).min(1),
});

// ─── routing.fallback (§18 §10) ────────────────────────────────────

export const RoutingFallbackSchema = z.object({
  decisionId: z.string().uuid(),
  originDecisionId: z.string().uuid(),
  sessionId: z.string(),
  turnId: z.string(),
  originalRole: RoutedModelRoleSchema,
  originalProviderId: z.string().optional(),
  fallbackRole: RoutedModelRoleSchema,
  fallbackProviderId: z.string().optional(),
  reasonCodes: z.array(RoutingReasonCodeSchema).min(1),
  dueTo: FallbackDueToSchema,
});

// ─── routing.provider.unavailable (§18) ─────────────────────────────

export const RoutingProviderUnavailableSchema = z.object({
  providerId: z.string(),
  role: RoutedModelRoleSchema,
  previousHealth: ProviderHealthStateSchema,
  currentHealth: ProviderHealthStateSchema,
  consecutiveFailures: z.number().int().min(0),
  reason: ProviderFailureReasonSchema,
});

// ─── Validation helpers ─────────────────────────────────────────────

export function validateRoutingDecisionMade(payload: unknown) {
  return RoutingDecisionMadeSchema.safeParse(payload);
}

export function validateRoutingInertiaApplied(payload: unknown) {
  return RoutingInertiaAppliedSchema.safeParse(payload);
}

export function validateRoutingFallback(payload: unknown) {
  return RoutingFallbackSchema.safeParse(payload);
}

export function validateRoutingProviderUnavailable(payload: unknown) {
  return RoutingProviderUnavailableSchema.safeParse(payload);
}
