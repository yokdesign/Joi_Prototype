/**
 * inferTurnType.ts
 *
 * S2: Extracted from duplexOrchestrator.buildRoutingContext.
 * Maps outputMode + riskLevel to a TurnType for routing decisions.
 *
 * Source: 16_StateAwareRouter §6 (RoutingContext assembler)
 */

import type { TurnType } from "./routingTypes.js";
import type { RiskLevel } from "../safety/gradientDeescalation.js";

/**
 * Infer the TurnType from the safety-resolved output mode and risk level.
 */
export function inferTurnType(outputMode: string, riskLevel: RiskLevel): TurnType {
  if (outputMode === "backchannel_only") return "backchannel";
  if (outputMode === "pause_fill_only") return "pause_fill";
  if (outputMode === "fallback_safe_reply") return "critical_boundary";
  if (outputMode === "concise_safe_reply" && riskLevel >= 2) return "critical_boundary";
  if (outputMode === "concise_safe_reply") return "affective_ack";
  return "everyday";
}
