/**
 * Routing assertion helpers — test utilities for routing decisions (§19).
 */

import { expect } from "vitest";
import type { RoutingDecision, RoutedModelRole, RoutingReasonCode } from "../../src/routing/routingTypes.js";

export function expectRole(decision: RoutingDecision, role: RoutedModelRole) {
  expect(decision.selectedRole).toBe(role);
}

export function expectReason(decision: RoutingDecision, ...codes: RoutingReasonCode[]) {
  for (const code of codes) {
    expect(decision.reasonCodes).toContain(code);
  }
}

export function expectNoReason(decision: RoutingDecision, ...codes: RoutingReasonCode[]) {
  for (const code of codes) {
    expect(decision.reasonCodes).not.toContain(code);
  }
}

export function expectInertia(decision: RoutingDecision, active: boolean) {
  expect(decision.usedInertia).toBe(active);
}

export function expectFallback(decision: RoutingDecision, applied: boolean) {
  expect(decision.fallbackApplied).toBe(applied);
}

export function expectSingleDecision(decision: RoutingDecision) {
  expect(decision.decisionId).toBeTruthy();
  expect(decision.reasonCodes.length).toBeGreaterThanOrEqual(1);
}
