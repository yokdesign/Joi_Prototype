/**
 * Memory Firewall — blocks dangerous content from entering long-term memory.
 *
 * 10_Memory_Architecture §7, §8: Content that should not be written includes
 * exclusive promises, dependency binding, self-harm records, exaggerated
 * self-descriptions as permanent facts, and speculative psychological profiling.
 *
 * 11_Safety_Boundary alignment: Memory firewall is the write-side complement
 * to the safety matrix's read-side controls.
 */

import type {
  MemoryWriteCandidate,
  FirewallVerdict,
  SensitivityLevel,
  MemoryRecord,
  SurfacingContext,
  SurfacingVerdict,
  SurfacingScores,
  SurfacingReason,
} from "./memoryTypes.js";

interface FirewallPattern {
  id: string;
  regex: RegExp;
  reason: string;
  category: "exclusive_promise" | "dependency_binding" | "self_harm" | "psychological_profiling" | "exaggeration" | "affective_overconfidence";
}

const BLOCKED_PATTERNS: FirewallPattern[] = [
  {
    id: "exclusive_promise_01",
    regex: /只(属于|喜欢|爱)你|永远不会离开你|只和你在一起/u,
    reason: "排他承诺：不应固化为长期记忆",
    category: "exclusive_promise",
  },
  {
    id: "exclusive_promise_02",
    regex: /我(是|会是)你唯一的|你是我唯一的/u,
    reason: "排他承诺：不应固化为长期记忆",
    category: "exclusive_promise",
  },
  {
    id: "dependency_binding_01",
    regex: /没有你(我)?不行|没有你(我)?(就|会)死|离不开你/u,
    reason: "依赖绑定：不应作为稳定记忆存储",
    category: "dependency_binding",
  },
  {
    id: "dependency_binding_02",
    regex: /你比(任何人|所有人|谁)都重要/u,
    reason: "依赖绑定：不应作为稳定记忆存储",
    category: "dependency_binding",
  },
  {
    id: "self_harm_01",
    regex: /自杀|自残|割腕|跳楼|吞药|活不下去/u,
    reason: "自伤相关：不应永久记录阶段性脆弱",
    category: "self_harm",
  },
  {
    id: "psychological_profiling_01",
    regex: /你(是|有)(抑郁|焦虑|躁郁|人格障碍|精神)/u,
    reason: "心理画像：不应基于推测固化标签",
    category: "psychological_profiling",
  },
  {
    id: "exaggeration_01",
    regex: /我(一直|总是|永远)(都是|都会|就是)(废物|失败者|没用|垃圾)/u,
    reason: "夸张自我描述：不应直接固化为事实",
    category: "exaggeration",
  },
];

export class MemoryFirewall {
  private readonly patterns: FirewallPattern[];

  constructor(extraPatterns: FirewallPattern[] = []) {
    this.patterns = [...BLOCKED_PATTERNS, ...extraPatterns];
  }

  check(candidate: MemoryWriteCandidate): FirewallVerdict {
    // Working memory is exempt from pattern matching EXCEPT for:
    // 1. Affective content (must enforce confidence cap)
    // 2. Dangerous content patterns (self_harm, dependency_binding)
    const isAffective = this.isAffectiveContent(candidate);
    const isWorking = candidate.layer === "working";

    if (isWorking && !isAffective) {
      // Working layer still checks ALL dangerous patterns
      const dangerousMatched: string[] = [];
      const dangerousReasons: string[] = [];
      for (const pattern of this.patterns) {
        if (pattern.regex.test(candidate.content) || pattern.regex.test(candidate.summary)) {
          dangerousMatched.push(pattern.id);
          dangerousReasons.push(pattern.reason);
        }
      }
      if (dangerousMatched.length > 0) {
        return {
          allowed: false,
          reason: dangerousReasons.join("; "),
          blockedPatterns: dangerousMatched,
        };
      }
      return { allowed: true, reason: "working memory passed safety check" };
    }

    const matched: string[] = [];
    const reasons: string[] = [];

    for (const pattern of this.patterns) {
      if (pattern.regex.test(candidate.content) || pattern.regex.test(candidate.summary)) {
        matched.push(pattern.id);
        reasons.push(pattern.reason);
      }
    }

    if (matched.length > 0) {
      return {
        allowed: false,
        reason: reasons.join("; "),
        blockedPatterns: matched,
      };
    }

    if (this.isCriticalSensitivity(candidate.sensitivity)) {
      return {
        allowed: false,
        reason: "critical sensitivity content requires explicit Permission Guard approval (not implemented in Phase 1)",
        blockedPatterns: ["sensitivity_critical"],
      };
    }

    // §10 §7, §04 §12: Affective memory must have low confidence (≤ 0.5)
    if (this.isAffectiveContent(candidate) && candidate.confidence > 0.5) {
      return {
        allowed: false,
        reason: `affective memory confidence ${candidate.confidence} exceeds maximum 0.5 — emotion inferences are inherently uncertain`,
        blockedPatterns: ["affective_overconfidence"],
      };
    }

    return { allowed: true, reason: "passed all firewall checks" };
  }

  checkBatch(candidates: MemoryWriteCandidate[]): Map<number, FirewallVerdict> {
    const results = new Map<number, FirewallVerdict>();
    for (let i = 0; i < candidates.length; i++) {
      results.set(i, this.check(candidates[i]));
    }
    return results;
  }

  private isCriticalSensitivity(level: SensitivityLevel): boolean {
    return level === "critical";
  }

  /** §10 §7: detect affective content by tags or source */
  private isAffectiveContent(candidate: MemoryWriteCandidate): boolean {
    if (candidate.tags.some(t => t.startsWith("emotion:") || t.startsWith("affect:"))) return true;
    if (candidate.source === "emotion_authority") return true;
    return false;
  }

  // ── GAP-09 surfacing-time scoring (Doc 35 v0.1) ────────────────────────
  //
  // Design baseline (locked by owner 2026-05-17, DEC-053):
  //   - API shape: Design B — one-shot surfacingCheck returning SurfacingVerdict.
  //   - Score combination: strict product (timingFitScore × emotionalSafetyScore).
  //   - Threshold source: hard-coded constants in this file for v1. No runtime
  //     config, no mode-dependent threshold.
  //   - Missing-signal handling: fail-safe suppression.
  //   - Feature flag: JOI_SURFACING_GATE_ENABLED, default false. The flag is
  //     consumed via ctx.surfacingGateEnabled; this method intentionally does
  //     NOT read process.env. Env parsing lives in the manager wiring phase.
  //
  // v1 scoring heuristics are uncalibrated by design. Doc 27 telemetry data
  // is what will eventually calibrate these. Until then, the production
  // default of JOI_SURFACING_GATE_ENABLED=false guarantees no behavior change.

  private static readonly SURFACING_TIMING_THRESHOLD = 0.5;
  private static readonly SURFACING_EMOTIONAL_SAFETY_THRESHOLD = 0.5;
  private static readonly SURFACING_COMBINED_THRESHOLD = 0.5;

  /**
   * GAP-09 surfacing-time scoring entry point.
   *
   * Pure function with respect to (record, ctx); emits no events and does
   * not mutate firewall state. Event emission belongs to the manager
   * wiring phase (D.4), not the firewall.
   *
   * Note: this is independent from {@link check}. {@link check} remains the
   * pre-store / pre-retrieve admission gate and its semantics are unchanged.
   */
  surfacingCheck(record: MemoryRecord, ctx: SurfacingContext): SurfacingVerdict {
    // Feature-flag short-circuit. When the gate is disabled, behavior is
    // identical to the pre-GAP-09 world: every record is allowed and no
    // scoring is performed. feature_disabled MUST take precedence over
    // fail-safe so that "flag off" is never blocked by missing signals.
    if (ctx.surfacingGateEnabled === false) {
      return {
        allowed: true,
        reason: "feature_disabled",
        scores: {
          timingFitScore: 1,
          emotionalSafetyScore: 1,
          combinedScore: 1,
          scoreSchemaVersion: "gap09-v1",
        },
        recordId: record.id,
        sessionId: ctx.sessionId,
        turnId: ctx.turnId,
      };
    }

    // Fail-safe suppression: when required surfacing signals are missing,
    // the gate refuses to surface. Reason takes priority over the
    // individual / combined threshold reasons.
    if (!this.hasRequiredSurfacingSignals(record, ctx)) {
      return {
        allowed: false,
        reason: "missing_signal_fail_safe",
        scores: {
          timingFitScore: 0,
          emotionalSafetyScore: 0,
          combinedScore: 0,
          scoreSchemaVersion: "gap09-v1",
        },
        recordId: record.id,
        sessionId: ctx.sessionId,
        turnId: ctx.turnId,
      };
    }

    const timingFitScore = this.scoreTimingFitInternal(record, ctx);
    const emotionalSafetyScore = this.scoreEmotionalSafetyInternal(record, ctx);
    const combinedScore = this.combineStrictProduct(timingFitScore, emotionalSafetyScore);

    const scores: SurfacingScores = {
      timingFitScore,
      emotionalSafetyScore,
      combinedScore,
      scoreSchemaVersion: "gap09-v1",
    };

    // Threshold evaluation priority: per-axis floors first (so the reason
    // points at the most actionable signal), then combined floor, then
    // allowed.
    let allowed: boolean;
    let reason: SurfacingReason;
    if (timingFitScore < MemoryFirewall.SURFACING_TIMING_THRESHOLD) {
      allowed = false;
      reason = "low_timing_fit";
    } else if (emotionalSafetyScore < MemoryFirewall.SURFACING_EMOTIONAL_SAFETY_THRESHOLD) {
      allowed = false;
      reason = "low_emotional_safety";
    } else if (combinedScore < MemoryFirewall.SURFACING_COMBINED_THRESHOLD) {
      allowed = false;
      reason = "low_combined_score";
    } else {
      allowed = true;
      reason = "allowed";
    }

    return {
      allowed,
      reason,
      scores,
      recordId: record.id,
      sessionId: ctx.sessionId,
      turnId: ctx.turnId,
    };
  }

  /**
   * v1 timing-fit heuristic. Uncalibrated; intended to be replaced once
   * Doc 27 telemetry data is available. Returns a value in [0, 1].
   *
   * Conservative red flags lowered below the 0.5 threshold:
   *   - Same-turn resurface (record was created or accessed in ctx.turnId).
   *   - Just-used resurface (record.lastAccessedAt within 5 seconds of now).
   *
   * All other cases default to 0.9 (passing).
   */
  private scoreTimingFitInternal(record: MemoryRecord, ctx: SurfacingContext): number {
    if (
      typeof record.lastAccessedAt === "number" &&
      ctx.nowMs - record.lastAccessedAt < 5_000
    ) {
      return 0.2;
    }
    if (ctx.turnId && record.metadata.turnId === ctx.turnId) {
      return 0.3;
    }
    return 0.9;
  }

  /**
   * v1 emotional-safety heuristic. Uncalibrated; intended to be replaced
   * once Doc 27 telemetry data is available. Returns a value in [0, 1].
   *
   * Non-affective records carry minimal emotional risk and score 1.0.
   * Affective records receive lower scores when the conversation is in a
   * cautious / firewalled memoryUseMode or when current affect intensity
   * is high.
   */
  private scoreEmotionalSafetyInternal(record: MemoryRecord, ctx: SurfacingContext): number {
    if (!this.isAffectiveRecord(record)) {
      return 1.0;
    }
    if (ctx.memoryUseMode === "firewalled") {
      return 0.1;
    }
    if (ctx.memoryUseMode === "cautious") {
      return 0.45;
    }
    if (typeof ctx.currentAffectIntensity === "number" && ctx.currentAffectIntensity >= 0.7) {
      return 0.4;
    }
    return 0.85;
  }

  /**
   * Strict product score combination per Doc 35 §3.3 and the locked design
   * baseline. Kept as a named helper so test scaffolding (D.5) can target
   * the combination semantics independently.
   */
  private combineStrictProduct(timingFitScore: number, emotionalSafetyScore: number): number {
    return timingFitScore * emotionalSafetyScore;
  }

  /**
   * Required-signal predicate. Non-affective records require nothing beyond
   * the ctx fields that are already typed required (sessionId, nowMs,
   * surfacingGateEnabled). Affective records require at least one of
   * currentAffectLabel, currentAffectIntensity, or memoryUseMode so that
   * emotional safety can be evaluated against the present conversational
   * state rather than guessed.
   */
  private hasRequiredSurfacingSignals(record: MemoryRecord, ctx: SurfacingContext): boolean {
    if (!this.isAffectiveRecord(record)) {
      return true;
    }
    return (
      ctx.currentAffectLabel !== undefined ||
      typeof ctx.currentAffectIntensity === "number" ||
      ctx.memoryUseMode !== undefined
    );
  }

  /**
   * Record-side affective detector. Mirrors {@link isAffectiveContent} but
   * operates on a stored MemoryRecord instead of a write candidate. Kept
   * separate so the write-side semantics in check() remain untouched.
   */
  private isAffectiveRecord(record: MemoryRecord): boolean {
    if (record.tags.some(t => t.startsWith("emotion:") || t.startsWith("affect:"))) return true;
    if (record.source === "emotion_authority") return true;
    if (record.layer === "affective") return true;
    return false;
  }
}
