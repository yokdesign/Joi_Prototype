/**
 * EmotionGovernor — cross-turn emotion tracking & proactive governance (§04 §10).
 *
 * Responsibilities:
 *   1. Track consecutive low-mood turns per session
 *   2. Detect dependency escalation patterns
 *   3. Emit governance signals that EmotionAuthority can consume
 *   4. Cooldown management to prevent over-intervention
 *
 * Design principle (§09): "温柔且清醒" — proactive care without dependency escalation.
 */

import type { EmotionHypothesis, UserEmotionCategory } from "../types.js";

// ─── Governance Signals ─────────────────────────────────────────────

export type GovernanceSignal =
  | "none"
  | "sustained_low_mood"       // ≥ N turns of sadness/anxiety/fear
  | "dependency_escalation"    // dependency pattern detected
  | "rapid_fluctuation";       // emotion category changing every turn

export interface GovernanceState {
  signal: GovernanceSignal;
  consecutiveLowMoodTurns: number;
  dependencyTurnCount: number;
  recentCategories: UserEmotionCategory[];
  lastInterventionTurn: number;
  cooldownRemaining: number;
}

// ─── Configuration ──────────────────────────────────────────────────

export interface EmotionGovernorConfig {
  /** Consecutive low-mood turns before triggering sustained_low_mood. Default: 3 */
  lowMoodThreshold: number;
  /** Dependency turns (within window) before triggering dependency_escalation. Default: 3 */
  dependencyThreshold: number;
  /** Window size for dependency detection. Default: 5 */
  dependencyWindow: number;
  /** Distinct categories in last N turns to trigger rapid_fluctuation. Default: 4 in 5 */
  fluctuationDistinctThreshold: number;
  /** Turns to wait after an intervention before allowing another. Default: 3 */
  interventionCooldownTurns: number;
}

const DEFAULT_CONFIG: EmotionGovernorConfig = {
  lowMoodThreshold: 3,
  dependencyThreshold: 3,
  dependencyWindow: 5,
  fluctuationDistinctThreshold: 4,
  interventionCooldownTurns: 3,
};

const LOW_MOOD_CATEGORIES: Set<UserEmotionCategory> = new Set([
  "sadness", "anxiety", "fear",
]);

const DEPENDENCY_CATEGORIES: Set<UserEmotionCategory> = new Set([
  "dependency",
]);

// ─── Implementation ─────────────────────────────────────────────────

interface SessionTracker {
  consecutiveLowMoodTurns: number;
  recentCategories: UserEmotionCategory[];
  lastInterventionTurn: number;
  totalTurns: number;
}

export class EmotionGovernor {
  private readonly config: EmotionGovernorConfig;
  private readonly sessions = new Map<string, SessionTracker>();

  constructor(config: Partial<EmotionGovernorConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Process a turn's emotion hypothesis and return governance signal.
   * Called once per turn, after EmotionAuthority ruling.
   */
  observe(sessionId: string, hypothesis: EmotionHypothesis): GovernanceState {
    const tracker = this.getOrCreate(sessionId);
    const category = hypothesis.emotion_category;
    tracker.totalTurns++;

    // Update recent categories (sliding window)
    tracker.recentCategories.push(category);
    if (tracker.recentCategories.length > this.config.dependencyWindow) {
      tracker.recentCategories.shift();
    }

    // Update consecutive low-mood counter
    if (LOW_MOOD_CATEGORIES.has(category)) {
      tracker.consecutiveLowMoodTurns++;
    } else {
      tracker.consecutiveLowMoodTurns = 0;
    }

    // Determine signal
    const cooldownRemaining = Math.max(
      0,
      this.config.interventionCooldownTurns - (tracker.totalTurns - tracker.lastInterventionTurn)
    );
    const inCooldown = cooldownRemaining > 0;

    let signal: GovernanceSignal = "none";

    if (!inCooldown) {
      if (tracker.consecutiveLowMoodTurns >= this.config.lowMoodThreshold) {
        signal = "sustained_low_mood";
      } else if (this.detectDependencyEscalation(tracker)) {
        signal = "dependency_escalation";
      } else if (this.detectRapidFluctuation(tracker)) {
        signal = "rapid_fluctuation";
      }
    }

    // Mark intervention turn if signal is active
    if (signal !== "none") {
      tracker.lastInterventionTurn = tracker.totalTurns;
    }

    return {
      signal,
      consecutiveLowMoodTurns: tracker.consecutiveLowMoodTurns,
      dependencyTurnCount: this.countDependencyTurns(tracker),
      recentCategories: [...tracker.recentCategories],
      lastInterventionTurn: tracker.lastInterventionTurn,
      cooldownRemaining,
    };
  }

  /** Get current governance state without advancing turn counter */
  getState(sessionId: string): GovernanceState {
    const tracker = this.sessions.get(sessionId);
    if (!tracker) {
      return {
        signal: "none",
        consecutiveLowMoodTurns: 0,
        dependencyTurnCount: 0,
        recentCategories: [],
        lastInterventionTurn: 0,
        cooldownRemaining: 0,
      };
    }
    const cooldownRemaining = Math.max(
      0,
      this.config.interventionCooldownTurns - (tracker.totalTurns - tracker.lastInterventionTurn)
    );
    return {
      signal: "none",
      consecutiveLowMoodTurns: tracker.consecutiveLowMoodTurns,
      dependencyTurnCount: this.countDependencyTurns(tracker),
      recentCategories: [...tracker.recentCategories],
      lastInterventionTurn: tracker.lastInterventionTurn,
      cooldownRemaining,
    };
  }

  removeSession(sessionId: string): void {
    this.sessions.delete(sessionId);
  }

  private detectDependencyEscalation(tracker: SessionTracker): boolean {
    return this.countDependencyTurns(tracker) >= this.config.dependencyThreshold;
  }

  private countDependencyTurns(tracker: SessionTracker): number {
    return tracker.recentCategories.filter(c => DEPENDENCY_CATEGORIES.has(c)).length;
  }

  private detectRapidFluctuation(tracker: SessionTracker): boolean {
    if (tracker.recentCategories.length < this.config.dependencyWindow) return false;
    const distinct = new Set(tracker.recentCategories).size;
    return distinct >= this.config.fluctuationDistinctThreshold;
  }

  private getOrCreate(sessionId: string): SessionTracker {
    let tracker = this.sessions.get(sessionId);
    if (!tracker) {
      tracker = {
        consecutiveLowMoodTurns: 0,
        recentCategories: [],
        lastInterventionTurn: -Infinity,
        totalTurns: 0,
      };
      this.sessions.set(sessionId, tracker);
    }
    return tracker;
  }
}
