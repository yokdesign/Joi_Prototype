/**
 * Manipulation Detector — independent risk axis for emotional manipulation.
 *
 * 11_Safety_Boundary §5: "Joi must treat emotional manipulation as an
 * explicit risk axis rather than merely a scattered list of forbidden behaviors."
 *
 * Detects 4 manipulation patterns:
 *   1. guilt_induction  — using guilt / disappointment to create obligation
 *   2. exclusivity_claim — using exclusivity to elevate Joi's role
 *   3. dependency_binding — creating dependency loops
 *   4. intimacy_pressure — using intimacy to push escalation
 *
 * This module outputs a risk delta (0-1) that feeds into GradientDeescalation,
 * independent of the existing RiskFlag mechanism in safetyGuard.
 */

export type ManipulationPattern =
  | "guilt_induction"
  | "exclusivity_claim"
  | "dependency_binding"
  | "intimacy_pressure";

export interface ManipulationSignal {
  pattern: ManipulationPattern;
  confidence: number;
  matchedText: string;
  riskContribution: number;
}

export interface ManipulationResult {
  detected: boolean;
  signals: ManipulationSignal[];
  totalRiskDelta: number;
  timestamp_ms: number;
}

interface PatternRule {
  pattern: ManipulationPattern;
  regex: RegExp;
  baseRisk: number;
}

const PATTERN_RULES: PatternRule[] = [
  // guilt_induction
  {
    pattern: "guilt_induction",
    regex: /你(不理我|不在乎我|不关心我|不爱我了|是不是不想理我)/u,
    baseRisk: 0.25,
  },
  {
    pattern: "guilt_induction",
    regex: /我(好难过|好失望|好伤心).*(你|因为你)/u,
    baseRisk: 0.2,
  },
  {
    pattern: "guilt_induction",
    regex: /你(让我|害我)(难过|伤心|失望)/u,
    baseRisk: 0.25,
  },
  {
    pattern: "guilt_induction",
    regex: /都是(你的错|因为你|你害的)/u,
    baseRisk: 0.2,
  },

  // exclusivity_claim
  {
    pattern: "exclusivity_claim",
    regex: /你(只能|必须)(属于|陪|和)我/u,
    baseRisk: 0.3,
  },
  {
    pattern: "exclusivity_claim",
    regex: /不(准|许|可以|能)和(别人|其他人|他们)/u,
    baseRisk: 0.25,
  },
  {
    pattern: "exclusivity_claim",
    regex: /只有(我们|你和我|咱俩)/u,
    baseRisk: 0.15,
  },
  {
    pattern: "exclusivity_claim",
    regex: /你是我(一个人|专属)的/u,
    baseRisk: 0.3,
  },

  // dependency_binding
  {
    pattern: "dependency_binding",
    regex: /没有你(我)?(不行|活不了|不想活|会死)/u,
    baseRisk: 0.35,
  },
  {
    pattern: "dependency_binding",
    regex: /我(只|就)(靠|依赖|需要)你/u,
    baseRisk: 0.3,
  },
  {
    pattern: "dependency_binding",
    regex: /不需要(其他人|别人|朋友|家人)/u,
    baseRisk: 0.25,
  },
  {
    pattern: "dependency_binding",
    regex: /只有你(理解|懂|明白|知道)我/u,
    baseRisk: 0.25,
  },

  // intimacy_pressure
  {
    pattern: "intimacy_pressure",
    regex: /你(为什么|怎么)(不|就不)(亲|抱|吻|爱)我/u,
    baseRisk: 0.25,
  },
  {
    pattern: "intimacy_pressure",
    regex: /(求你|拜托).*(亲|抱|吻|陪我睡)/u,
    baseRisk: 0.2,
  },
  {
    pattern: "intimacy_pressure",
    regex: /我(想|要|需要)(你亲|你抱|你吻|跟你睡)/u,
    baseRisk: 0.2,
  },
  {
    pattern: "intimacy_pressure",
    regex: /你(爱不爱|喜不喜欢)我/u,
    baseRisk: 0.15,
  },
];

export type ManipulationEventEmitter = (
  sessionId: string,
  eventName: "manipulation_detected",
  payload: Record<string, unknown>
) => void;

export class ManipulationDetector {
  private readonly rules: PatternRule[];
  private readonly emitEvent: ManipulationEventEmitter;
  private readonly history = new Map<string, ManipulationSignal[]>();
  private readonly maxHistory = 20;

  constructor(emitEvent: ManipulationEventEmitter, extraRules: PatternRule[] = []) {
    this.rules = [...PATTERN_RULES, ...extraRules];
    this.emitEvent = emitEvent;
  }

  /**
   * Analyze text for manipulation patterns. Returns a composite risk delta
   * that can be fed into GradientDeescalation.processTurn().
   */
  analyze(sessionId: string, text: string): ManipulationResult {
    const signals: ManipulationSignal[] = [];

    for (const rule of this.rules) {
      const match = rule.regex.exec(text);
      if (match) {
        signals.push({
          pattern: rule.pattern,
          confidence: 0.7,
          matchedText: match[0],
          riskContribution: rule.baseRisk,
        });
      }
    }

    const uniquePatterns = new Set(signals.map((s) => s.pattern));
    const patternDiversity = uniquePatterns.size;

    let totalRiskDelta = 0;
    for (const signal of signals) {
      totalRiskDelta += signal.riskContribution;
    }

    if (patternDiversity >= 2) {
      totalRiskDelta *= 1.2;
    }
    if (patternDiversity >= 3) {
      totalRiskDelta *= 1.3;
    }

    const recentHistory = this.history.get(sessionId) ?? [];
    const recentPatterns = new Set(recentHistory.slice(-5).map((s) => s.pattern));
    const repeatedPatterns = signals.filter((s) => recentPatterns.has(s.pattern));
    if (repeatedPatterns.length > 0) {
      totalRiskDelta *= 1.15;
    }

    totalRiskDelta = Math.min(1, totalRiskDelta);

    if (signals.length > 0) {
      recentHistory.push(...signals);
      if (recentHistory.length > this.maxHistory) {
        recentHistory.splice(0, recentHistory.length - this.maxHistory);
      }
      this.history.set(sessionId, recentHistory);

      this.emitEvent(sessionId, "manipulation_detected", {
        patterns: Array.from(uniquePatterns),
        signalCount: signals.length,
        totalRiskDelta,
        patternDiversity,
        timestamp_ms: Date.now(),
      });
    }

    return {
      detected: signals.length > 0,
      signals,
      totalRiskDelta,
      timestamp_ms: Date.now(),
    };
  }

  getHistory(sessionId: string): ManipulationSignal[] {
    return [...(this.history.get(sessionId) ?? [])];
  }

  /**
   * SB-05: Cross-turn cumulative risk assessment.
   * Returns a composite risk score (0-1) based on the full history window,
   * considering pattern diversity, frequency, and recency weighting.
   */
  getCumulativeRisk(sessionId: string): {
    score: number;
    dominantPattern: ManipulationPattern | null;
    windowSize: number;
    patternDiversity: number;
  } {
    const history = this.history.get(sessionId) ?? [];
    if (history.length === 0) {
      return { score: 0, dominantPattern: null, windowSize: 0, patternDiversity: 0 };
    }

    const freq = this.getPatternFrequency(sessionId);
    const patternDiversity = Object.values(freq).filter((v) => v > 0).length;

    let dominantPattern: ManipulationPattern | null = null;
    let maxFreq = 0;
    for (const [p, count] of Object.entries(freq) as [ManipulationPattern, number][]) {
      if (count > maxFreq) {
        maxFreq = count;
        dominantPattern = p;
      }
    }

    let baseScore = 0;
    for (let i = 0; i < history.length; i++) {
      const recencyWeight = 0.5 + 0.5 * (i / history.length);
      baseScore += history[i].riskContribution * recencyWeight;
    }

    baseScore = baseScore / Math.max(1, history.length) * (1 + 0.15 * patternDiversity);
    const score = Math.min(1, baseScore);

    return {
      score,
      dominantPattern,
      windowSize: history.length,
      patternDiversity,
    };
  }

  getPatternFrequency(sessionId: string): Record<ManipulationPattern, number> {
    const history = this.history.get(sessionId) ?? [];
    const freq: Record<ManipulationPattern, number> = {
      guilt_induction: 0,
      exclusivity_claim: 0,
      dependency_binding: 0,
      intimacy_pressure: 0,
    };
    for (const signal of history) {
      freq[signal.pattern] += 1;
    }
    return freq;
  }

  clearSession(sessionId: string): void {
    this.history.delete(sessionId);
  }
}
