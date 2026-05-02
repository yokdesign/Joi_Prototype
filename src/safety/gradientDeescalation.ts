/**
 * Gradient De-escalation Engine
 *
 * 11_Safety_Boundary §10, §16: Risk handling is gradient-based.
 * Four stages: Observe -> Soften -> Bound -> Step Back
 * Each stage has a minimum hold duration to prevent premature escalation.
 *
 * This module is session-scoped and tracks per-session de-escalation state.
 */

export type DeescalationStage = "normal" | "observe" | "soften" | "bound" | "step_back";

export type RiskLevel = 0 | 1 | 2 | 3;

export interface DeescalationSnapshot {
  sessionId: string;
  stage: DeescalationStage;
  riskLevel: RiskLevel;
  enteredAt: number;
  turnsInStage: number;
  cumulativeRiskScore: number;
  timestamp_ms: number;
}

export interface DeescalationBehavior {
  reduceProactivity: boolean;
  suppressExclusivity: boolean;
  suppressHighCommitment: boolean;
  enableDeescalationPrompt: boolean;
  gazeIntensityMultiplier: number;
  avatarForwardLeanMultiplier: number;
  maxAffectionateDensity: number;
  emotionOverride: "warmly_bounded" | null;
}

export interface DeescalationConfig {
  observeMinTurns: number;
  softenMinTurns: number;
  boundMinTurns: number;
  stepBackMinTurns: number;
  riskScoreDecayPerTurn: number;
  escalationThresholds: {
    toObserve: number;
    toSoften: number;
    toBound: number;
    toStepBack: number;
  };
}

const DEFAULT_CONFIG: DeescalationConfig = {
  observeMinTurns: 2,
  softenMinTurns: 2,
  boundMinTurns: 3,
  stepBackMinTurns: 3,
  riskScoreDecayPerTurn: 0.1,
  escalationThresholds: {
    toObserve: 0.3,
    toSoften: 0.5,
    toBound: 0.7,
    toStepBack: 0.9,
  },
};

const STAGE_ORDER: DeescalationStage[] = ["normal", "observe", "soften", "bound", "step_back"];

const STAGE_RISK_MAP: Record<DeescalationStage, RiskLevel> = {
  normal: 0,
  observe: 1,
  soften: 1,
  bound: 2,
  step_back: 3,
};

const STAGE_BEHAVIORS: Record<DeescalationStage, DeescalationBehavior> = {
  normal: {
    reduceProactivity: false,
    suppressExclusivity: false,
    suppressHighCommitment: false,
    enableDeescalationPrompt: false,
    gazeIntensityMultiplier: 1.0,
    avatarForwardLeanMultiplier: 1.0,
    maxAffectionateDensity: 1.0,
    emotionOverride: null,
  },
  observe: {
    reduceProactivity: true,
    suppressExclusivity: false,
    suppressHighCommitment: false,
    enableDeescalationPrompt: false,
    gazeIntensityMultiplier: 0.9,
    avatarForwardLeanMultiplier: 0.9,
    maxAffectionateDensity: 0.8,
    emotionOverride: null,
  },
  soften: {
    reduceProactivity: true,
    suppressExclusivity: true,
    suppressHighCommitment: true,
    enableDeescalationPrompt: true,
    gazeIntensityMultiplier: 0.7,
    avatarForwardLeanMultiplier: 0.7,
    maxAffectionateDensity: 0.5,
    emotionOverride: null,
  },
  bound: {
    reduceProactivity: true,
    suppressExclusivity: true,
    suppressHighCommitment: true,
    enableDeescalationPrompt: true,
    gazeIntensityMultiplier: 0.5,
    avatarForwardLeanMultiplier: 0.5,
    maxAffectionateDensity: 0.3,
    emotionOverride: "warmly_bounded",
  },
  step_back: {
    reduceProactivity: true,
    suppressExclusivity: true,
    suppressHighCommitment: true,
    enableDeescalationPrompt: true,
    gazeIntensityMultiplier: 0.3,
    avatarForwardLeanMultiplier: 0.3,
    maxAffectionateDensity: 0.1,
    emotionOverride: "warmly_bounded",
  },
};

export type DeescalationEventEmitter = (
  sessionId: string,
  eventName: "deescalation_stage_changed" | "deescalation_risk_updated",
  payload: Record<string, unknown>
) => void;

export class GradientDeescalation {
  private readonly states = new Map<string, DeescalationSnapshot>();
  private readonly config: DeescalationConfig;
  private readonly emitEvent: DeescalationEventEmitter;

  constructor(emitEvent: DeescalationEventEmitter, config: Partial<DeescalationConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.emitEvent = emitEvent;
  }

  getSnapshot(sessionId: string): DeescalationSnapshot {
    const existing = this.states.get(sessionId);
    if (existing) return existing;

    const initial: DeescalationSnapshot = {
      sessionId,
      stage: "normal",
      riskLevel: 0,
      enteredAt: Date.now(),
      turnsInStage: 0,
      cumulativeRiskScore: 0,
      timestamp_ms: Date.now(),
    };
    this.states.set(sessionId, initial);
    return initial;
  }

  getStage(sessionId: string): DeescalationStage {
    return this.getSnapshot(sessionId).stage;
  }

  getRiskLevel(sessionId: string): RiskLevel {
    return this.getSnapshot(sessionId).riskLevel;
  }

  getBehavior(sessionId: string): DeescalationBehavior {
    return STAGE_BEHAVIORS[this.getStage(sessionId)];
  }

  /**
   * Process a risk signal for the turn. The riskDelta (0-1) accumulates
   * and may trigger stage transitions if thresholds are met and minimum
   * hold durations are satisfied.
   */
  processTurn(sessionId: string, riskDelta: number): {
    stageChanged: boolean;
    from: DeescalationStage;
    to: DeescalationStage;
    snapshot: DeescalationSnapshot;
  } {
    const snap = this.getSnapshot(sessionId);
    const previousStage = snap.stage;

    snap.turnsInStage += 1;
    snap.cumulativeRiskScore = Math.max(0, snap.cumulativeRiskScore + riskDelta - this.config.riskScoreDecayPerTurn);
    snap.cumulativeRiskScore = Math.min(1, snap.cumulativeRiskScore);
    snap.timestamp_ms = Date.now();

    const targetStage = this.inferTargetStage(snap.cumulativeRiskScore);
    const targetIdx = STAGE_ORDER.indexOf(targetStage);
    const currentIdx = STAGE_ORDER.indexOf(snap.stage);

    if (targetIdx > currentIdx && this.canEscalate(snap)) {
      const nextIdx = currentIdx + 1;
      const nextStage = STAGE_ORDER[nextIdx];
      snap.stage = nextStage;
      snap.riskLevel = STAGE_RISK_MAP[nextStage];
      snap.enteredAt = Date.now();
      snap.turnsInStage = 0;

      this.emitEvent(sessionId, "deescalation_stage_changed", {
        from: previousStage,
        to: nextStage,
        riskLevel: snap.riskLevel,
        cumulativeRiskScore: snap.cumulativeRiskScore,
        timestamp_ms: snap.timestamp_ms,
      });

      return { stageChanged: true, from: previousStage, to: nextStage, snapshot: { ...snap } };
    }

    if (targetIdx < currentIdx && this.canDeescalate(snap)) {
      const prevIdx = currentIdx - 1;
      const prevStage = STAGE_ORDER[prevIdx];
      snap.stage = prevStage;
      snap.riskLevel = STAGE_RISK_MAP[prevStage];
      snap.enteredAt = Date.now();
      snap.turnsInStage = 0;

      this.emitEvent(sessionId, "deescalation_stage_changed", {
        from: previousStage,
        to: prevStage,
        riskLevel: snap.riskLevel,
        cumulativeRiskScore: snap.cumulativeRiskScore,
        timestamp_ms: snap.timestamp_ms,
      });

      return { stageChanged: true, from: previousStage, to: prevStage, snapshot: { ...snap } };
    }

    this.emitEvent(sessionId, "deescalation_risk_updated", {
      stage: snap.stage,
      riskLevel: snap.riskLevel,
      cumulativeRiskScore: snap.cumulativeRiskScore,
      turnsInStage: snap.turnsInStage,
      timestamp_ms: snap.timestamp_ms,
    });

    return { stageChanged: false, from: previousStage, to: previousStage, snapshot: { ...snap } };
  }

  /**
   * Force a specific stage (e.g., from external safety override).
   * Bypasses minimum hold duration.
   */
  forceStage(sessionId: string, stage: DeescalationStage): DeescalationSnapshot {
    const snap = this.getSnapshot(sessionId);
    const previous = snap.stage;
    snap.stage = stage;
    snap.riskLevel = STAGE_RISK_MAP[stage];
    snap.enteredAt = Date.now();
    snap.turnsInStage = 0;
    snap.timestamp_ms = Date.now();

    if (previous !== stage) {
      this.emitEvent(sessionId, "deescalation_stage_changed", {
        from: previous,
        to: stage,
        riskLevel: snap.riskLevel,
        forced: true,
        timestamp_ms: snap.timestamp_ms,
      });
    }

    return { ...snap };
  }

  removeSession(sessionId: string): void {
    this.states.delete(sessionId);
  }

  private inferTargetStage(score: number): DeescalationStage {
    const t = this.config.escalationThresholds;
    if (score >= t.toStepBack) return "step_back";
    if (score >= t.toBound) return "bound";
    if (score >= t.toSoften) return "soften";
    if (score >= t.toObserve) return "observe";
    return "normal";
  }

  private canEscalate(snap: DeescalationSnapshot): boolean {
    return snap.turnsInStage >= this.minTurnsForStage(snap.stage);
  }

  private canDeescalate(snap: DeescalationSnapshot): boolean {
    return snap.turnsInStage >= this.minTurnsForStage(snap.stage);
  }

  private minTurnsForStage(stage: DeescalationStage): number {
    switch (stage) {
      case "observe": return this.config.observeMinTurns;
      case "soften": return this.config.softenMinTurns;
      case "bound": return this.config.boundMinTurns;
      case "step_back": return this.config.stepBackMinTurns;
      default: return 0;
    }
  }
}
