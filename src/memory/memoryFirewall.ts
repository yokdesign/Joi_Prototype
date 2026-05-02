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

import type { MemoryWriteCandidate, FirewallVerdict, SensitivityLevel } from "./memoryTypes.js";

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
}
