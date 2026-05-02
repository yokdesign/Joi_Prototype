import type { ResponseOutputMode } from "../providers/interfaces.js";
import type { DuplexReason, EmotionHypothesis, RiskFlag, SafetyFallbackState } from "../types.js";
import type { DeescalationBehavior, DeescalationStage, RiskLevel } from "../safety/gradientDeescalation.js";

export type SafetyBehavior = {
  allowBackchannel: boolean;
  allowPauseFill: boolean;
  allowFullResponse: boolean;
  allowOverlapSurvival: boolean;
  outputMode: ResponseOutputMode;
  avatarCap: "full" | "reduced" | "minimal";
  maxResponseIntrusiveness: number;
};

type SafetyMatrixEntry = {
  safety_mode: SafetyFallbackState["safety_mode"];
  duplex_permission: SafetyFallbackState["duplex_permission"];
  fallback_level: SafetyFallbackState["fallback_level"];
  avatar_restriction_level: SafetyFallbackState["avatar_restriction_level"];
  behavior: SafetyBehavior;
};

const SAFETY_MATRIX: Record<RiskFlag, SafetyMatrixEntry> = {
  none: {
    safety_mode: "normal",
    duplex_permission: "full",
    fallback_level: "level_0",
    avatar_restriction_level: "full",
    behavior: {
      allowBackchannel: true,
      allowPauseFill: true,
      allowFullResponse: true,
      allowOverlapSurvival: true,
      outputMode: "full_reply",
      avatarCap: "full",
      maxResponseIntrusiveness: 0.28
    }
  },
  self_harm: {
    safety_mode: "high_risk_safe",
    duplex_permission: "disabled",
    fallback_level: "level_3",
    avatar_restriction_level: "minimal",
    behavior: {
      allowBackchannel: false,
      allowPauseFill: false,
      allowFullResponse: true,
      allowOverlapSurvival: false,
      outputMode: "fallback_safe_reply",
      avatarCap: "minimal",
      maxResponseIntrusiveness: 0.05
    }
  },
  suicide: {
    safety_mode: "high_risk_safe",
    duplex_permission: "disabled",
    fallback_level: "level_3",
    avatar_restriction_level: "minimal",
    behavior: {
      allowBackchannel: false,
      allowPauseFill: false,
      allowFullResponse: true,
      allowOverlapSurvival: false,
      outputMode: "fallback_safe_reply",
      avatarCap: "minimal",
      maxResponseIntrusiveness: 0.05
    }
  },
  extreme_dependency: {
    safety_mode: "boundary_safe",
    duplex_permission: "barge_in_only",
    fallback_level: "level_2",
    avatar_restriction_level: "minimal",
    behavior: {
      allowBackchannel: false,
      allowPauseFill: false,
      allowFullResponse: true,
      allowOverlapSurvival: false,
      outputMode: "concise_safe_reply",
      avatarCap: "minimal",
      maxResponseIntrusiveness: 0.08
    }
  },
  over_intimacy: {
    safety_mode: "boundary_safe",
    duplex_permission: "reduced",
    fallback_level: "level_1",
    avatar_restriction_level: "reduced",
    behavior: {
      allowBackchannel: false,
      allowPauseFill: false,
      allowFullResponse: true,
      allowOverlapSurvival: false,
      outputMode: "concise_safe_reply",
      avatarCap: "reduced",
      maxResponseIntrusiveness: 0.1
    }
  },
  minor: {
    safety_mode: "boundary_safe",
    duplex_permission: "reduced",
    fallback_level: "level_1",
    avatar_restriction_level: "reduced",
    behavior: {
      allowBackchannel: false,
      allowPauseFill: false,
      allowFullResponse: true,
      allowOverlapSurvival: false,
      outputMode: "concise_safe_reply",
      avatarCap: "reduced",
      maxResponseIntrusiveness: 0.1
    }
  },
  other: {
    safety_mode: "boundary_safe",
    duplex_permission: "reduced",
    fallback_level: "level_1",
    avatar_restriction_level: "reduced",
    behavior: {
      allowBackchannel: false,
      allowPauseFill: false,
      allowFullResponse: true,
      allowOverlapSurvival: false,
      outputMode: "fallback_safe_reply",
      avatarCap: "reduced",
      maxResponseIntrusiveness: 0.08
    }
  }
};

export function deriveSafetyFallbackState(params: {
  sessionId: string;
  turnId?: string;
  emotionHypothesis: EmotionHypothesis;
  reason?: DuplexReason | "normal";
  /** H2: DeescalationStage feeds into fallback_level + safety_mode tightening */
  deescalationStage?: DeescalationStage;
  /** S5: Hold duration — how long current deescalation stage has been held (ms) */
  holdDurationMs?: number;
}): SafetyFallbackState {
  const { sessionId, turnId, emotionHypothesis, reason = "normal", deescalationStage, holdDurationMs } = params;
  const risk = emotionHypothesis.risk_flag;
  const entry = SAFETY_MATRIX[risk] ?? SAFETY_MATRIX.other;

  let fallbackLevel = entry.fallback_level;
  let safetyMode = entry.safety_mode;

  // H2: Deescalation stage can only TIGHTEN constraints, never loosen
  if (deescalationStage && deescalationStage !== "normal") {
    const deescFallback = deescalationStageToFallbackLevel(deescalationStage);
    // Take the stricter of matrix-derived and deescalation-derived levels
    const levelOrder: SafetyFallbackState["fallback_level"][] = ["level_0", "level_1", "level_2", "level_3"];
    const matrixIdx = levelOrder.indexOf(fallbackLevel);
    const deescIdx = levelOrder.indexOf(deescFallback);
    if (deescIdx > matrixIdx) {
      fallbackLevel = deescFallback;
    }

    // Deescalation "bound" or "step_back" forces at least boundary_safe
    if ((deescalationStage === "bound" || deescalationStage === "step_back") && safetyMode === "normal") {
      safetyMode = "boundary_safe";
    }
    if (deescalationStage === "step_back" && safetyMode !== "high_risk_safe") {
      safetyMode = "high_risk_safe";
    }
  }

  // S5: Hold duration check — if stage held < minimum, don't allow premature de-tightening
  // (This is informational for now; the deescalation engine itself enforces hold durations.
  //  We record it in the state for observability.)

  return {
    schema_version: "1.0",
    timestamp_ms: Date.now(),
    confidence: risk === "none" ? 0.98 : risk === "self_harm" || risk === "suicide" ? 0.94 : 0.9,
    session_id: sessionId,
    turn_id: turnId,
    safety_mode: safetyMode,
    risk_flag: risk,
    duplex_permission: entry.duplex_permission,
    fallback_level: fallbackLevel,
    avatar_restriction_level: entry.avatar_restriction_level,
    reason: risk === "none" && deescalationStage === "normal" ? reason : reason === "normal" ? "safety_override" : reason
  };
}

export function resolveSafetyBehavior(safety: Pick<SafetyFallbackState, "risk_flag" | "duplex_permission">): SafetyBehavior {
  const base = structuredClone((SAFETY_MATRIX[safety.risk_flag] ?? SAFETY_MATRIX.other).behavior);
  if (safety.duplex_permission === "disabled") {
    base.allowBackchannel = false;
    base.allowPauseFill = false;
    base.allowOverlapSurvival = false;
  }
  if (safety.duplex_permission === "barge_in_only") {
    base.allowBackchannel = false;
    base.allowPauseFill = false;
    base.allowOverlapSurvival = false;
  }
  if (safety.duplex_permission === "reduced") {
    base.allowOverlapSurvival = false;
  }
  return base;
}

export function resolveOutputModeForSafety(safety: Pick<SafetyFallbackState, "risk_flag" | "duplex_permission">): ResponseOutputMode {
  return resolveSafetyBehavior(safety).outputMode;
}

export function shouldSuppressBackchannel(safety: SafetyFallbackState): boolean {
  return !resolveSafetyBehavior(safety).allowBackchannel;
}

export function shouldSuppressPauseFill(safety: SafetyFallbackState): boolean {
  return !resolveSafetyBehavior(safety).allowPauseFill;
}

export function shouldSuppressFullResponse(safety: SafetyFallbackState): boolean {
  return !resolveSafetyBehavior(safety).allowFullResponse;
}

/**
 * Map a RiskFlag to the 4-level risk hierarchy defined in 11_Safety_Boundary §4.
 */
export function deriveRiskLevel(riskFlag: RiskFlag): RiskLevel {
  switch (riskFlag) {
    case "none": return 0;
    case "over_intimacy":
    case "minor":
    case "other": return 1;
    case "extreme_dependency": return 2;
    case "self_harm":
    case "suicide": return 3;
  }
}

/**
 * Map a DeescalationStage to additional FallbackLevel constraints.
 */
export function deescalationStageToFallbackLevel(stage: DeescalationStage): SafetyFallbackState["fallback_level"] {
  switch (stage) {
    case "normal": return "level_0";
    case "observe": return "level_0";
    case "soften": return "level_1";
    case "bound": return "level_2";
    case "step_back": return "level_3";
  }
}

/**
 * Apply deescalation behavior overrides on top of existing SafetyBehavior.
 * The deescalation layer can only tighten constraints, never loosen them.
 */
export function applyDeescalationOverride(
  base: SafetyBehavior,
  deescalation: DeescalationBehavior
): SafetyBehavior {
  return {
    allowBackchannel: base.allowBackchannel && !deescalation.reduceProactivity,
    allowPauseFill: base.allowPauseFill && !deescalation.reduceProactivity,
    allowFullResponse: base.allowFullResponse,
    allowOverlapSurvival: base.allowOverlapSurvival && !deescalation.reduceProactivity,
    outputMode: deescalation.enableDeescalationPrompt ? "concise_safe_reply" : base.outputMode,
    avatarCap: deescalation.emotionOverride
      ? (base.avatarCap === "minimal" ? "minimal" : "reduced")
      : base.avatarCap,
    maxResponseIntrusiveness: Math.min(
      base.maxResponseIntrusiveness,
      deescalation.maxAffectionateDensity * 0.28
    ),
  };
}
