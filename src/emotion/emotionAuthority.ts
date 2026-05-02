/**
 * emotionAuthority.ts
 *
 * 情绪裁决层 — Joi Phase 1 的情绪决策中枢。
 * 来源：04_Emotion_Authority §2-§12, 09_Product_Principles, 11_Safety_Boundary
 *
 * 三层结构：
 *   Layer 1 — 用户情绪推断（复用 localStateExtractor.buildEmotionHypothesis）
 *   Layer 2 — Joi 内部裁决（§04 §6 映射表：用户情绪类别 → Joi 表达态）
 *   Layer 3 — Joi 外显表达（将目标情绪态映射为 Avatar 表现参数提示）
 *
 * 核心原则（§04 §4.1, §09）：
 *   "识别 ≠ 表达" — Joi 识别用户悲伤时选择 soothing，不镜像悲伤
 *   "温柔且清醒" — 不讨好、不升级依赖、不回避边界
 *
 * Fast Path / Slow Path（§05 §4）：
 *   - Fast Path：置信度 < fastPathThreshold → 不改变情绪态，返回锁定的表达
 *   - Slow Path：置信度 >= fastPathThreshold → 经裁决层确认
 *
 * Damping（§04 §8, §03 §2.9）：
 *   当状态机阻尼拦截转换时，表达输出也锁定为上一次的值，
 *   防止 LLM prompt 中的 tone/gaze/posture 每 turn 抖动。
 */

import type {
  EmotionStateName,
  EmotionTransitionReason,
  EmotionStateSnapshot
} from "./emotionTypes.js";
import type { EmotionStateMachine } from "./emotionStateMachine.js";
import type { EmotionHypothesis, SafetyFallbackState, DuplexStateName, UserEmotionCategory } from "../types.js";

// ── 裁决输入 ─────────────────────────────────────────────

/** 裁决层的输入上下文 */
export interface EmotionRulingInput {
  sessionId: string;
  /** Layer 1 输出：用户情绪推断 */
  emotionHypothesis: EmotionHypothesis;
  /** 当前安全状态 */
  safetyState: SafetyFallbackState;
  /** 当前会话行为状态 */
  duplexState: DuplexStateName;
}

// ── 裁决输出 ─────────────────────────────────────────────

/** 裁决结果 */
export interface EmotionRuling {
  /** 目标情绪态 */
  targetEmotion: EmotionStateName;
  /** 转换原因 */
  reason: EmotionTransitionReason;
  /** 裁决置信度 */
  confidence: number;
  /** 走的是 Fast Path 还是 Slow Path */
  path: "fast" | "slow";
  /** Layer 3：Avatar 表现提示 */
  avatarHint: AvatarEmotionHint;
  /** 是否被阻尼拦截（H2: 表达也锁定） */
  dampedLocked: boolean;
}

/** Avatar 情绪表现提示（Layer 3 输出） */
export interface AvatarEmotionHint {
  /** 建议的表情基调 */
  expressionTone: string;
  /** 建议的注视模式 */
  gazeMode: string;
  /** 建议的呼吸节奏 */
  breathingRate: "slow" | "normal" | "slightly_elevated";
  /** 建议的身体姿态 */
  postureHint: string;
}

// ── 配置 ─────────────────────────────────────────────────

export interface EmotionAuthorityConfig {
  /** Fast Path 置信度阈值。低于此值走 Fast Path。默认 0.3 */
  fastPathThreshold: number;
}

const DEFAULT_CONFIG: EmotionAuthorityConfig = {
  fastPathThreshold: 0.3
};

// ── §04 §6 映射表：用户情绪类别 → Joi 表达态 ─────────────
//
// "识别 ≠ 表达"：
//   sadness   → soothing（安抚，不镜像悲伤）
//   anxiety   → soothing（安抚，不传递焦虑）
//   anger     → warmly_bounded（温柔边界，不讨好不对抗）
//   fear      → soothing（安抚，不放大恐惧）
//   disgust   → warm_neutral（不回应厌恶，保持温暖中性）
//   joy       → playful（允许轻松互动，但从 warm_neutral 进入）
//   excitement → warm_neutral（不跟随过度兴奋，保持稳定）
//   dependency → concerned（关切 + 温柔边界提示）
//   provocation → warmly_bounded（温柔边界，不被激怒）
//   neutral   → warm_neutral（默认）

const EMOTION_CATEGORY_MAP: Record<UserEmotionCategory, EmotionStateName> = {
  sadness: "soothing",
  anxiety: "soothing",
  anger: "warmly_bounded",
  fear: "soothing",
  disgust: "warm_neutral",
  joy: "playful",
  excitement: "warm_neutral",
  dependency: "concerned",
  provocation: "warmly_bounded",
  neutral: "warm_neutral",
};

// ── Avatar 表现映射 ──────────────────────────────────────

const AVATAR_HINT_MAP: Record<EmotionStateName, AvatarEmotionHint> = {
  warm_neutral: {
    expressionTone: "gentle_smile",
    gazeMode: "soft_attention",
    breathingRate: "normal",
    postureHint: "relaxed_upright"
  },
  soothing: {
    expressionTone: "empathetic_concern",
    gazeMode: "steady_warm",
    breathingRate: "slow",
    postureHint: "slightly_leaning_in"
  },
  playful: {
    expressionTone: "light_smile",
    gazeMode: "animated_engaged",
    breathingRate: "normal",
    postureHint: "relaxed_open"
  },
  concerned: {
    expressionTone: "serious_attentive",
    gazeMode: "focused_steady",
    breathingRate: "slightly_elevated",
    postureHint: "attentive_forward"
  },
  warmly_bounded: {
    expressionTone: "calm_firm_gentle",
    gazeMode: "steady_warm",
    breathingRate: "slow",
    postureHint: "grounded_upright"
  },
  silent_companion: {
    expressionTone: "peaceful_present",
    gazeMode: "soft_peripheral",
    breathingRate: "slow",
    postureHint: "relaxed_still"
  }
};

// ── 裁决层实现 ───────────────────────────────────────────

export class EmotionAuthority {
  private readonly config: EmotionAuthorityConfig;
  /** H2: per-session last ruling cache for damping lock */
  private readonly lastRulings = new Map<string, EmotionRuling>();

  constructor(
    private readonly emotionMachine: EmotionStateMachine,
    config: Partial<EmotionAuthorityConfig> = {}
  ) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * 执行情绪裁决。
   *
   * 流程：
   * 1. 检查安全状态 — safety_mode 非 normal 时强制对应态（S3）
   * 2. 检查会话行为状态 — 沉默场景下倾向 silent_companion
   * 3. 判断 Fast/Slow Path
   * 4. Slow Path：§04 §6 映射表裁决（H1）
   * 5. 尝试转换情绪状态机
   * 6. H2: 被阻尼拦截时返回上一次的表达（不重新计算 avatarHint）
   * 7. 返回裁决结果 + Avatar 表现提示
   */
  rule(input: EmotionRulingInput): EmotionRuling {
    const { sessionId, emotionHypothesis, safetyState, duplexState } = input;
    const currentEmotion = this.emotionMachine.getState(sessionId);
    const confidence = emotionHypothesis.confidence;

    // ── S3: 安全优先 — 按 safety_mode 细分 ──
    if (safetyState.safety_mode === "high_risk_safe") {
      return this.applyRuling(sessionId, "warmly_bounded", "safety_mode_activated", 1.0, "slow");
    }
    if (safetyState.safety_mode === "boundary_safe") {
      return this.applyRuling(sessionId, "concerned", "safety_mode_activated", 0.95, "slow");
    }
    if (safetyState.safety_mode !== "normal") {
      // Any other non-normal safety mode → warmly_bounded
      return this.applyRuling(sessionId, "warmly_bounded", "safety_mode_activated", 1.0, "slow");
    }

    // ── 安全解除：从 warmly_bounded/concerned 恢复 ──
    if ((currentEmotion === "warmly_bounded" || currentEmotion === "concerned") &&
        safetyState.safety_mode === "normal" &&
        emotionHypothesis.risk_flag === "none") {
      return this.applyRuling(sessionId, "warm_neutral", "safety_mode_deactivated", 0.9, "slow");
    }

    // ── 沉默场景 ──
    if (duplexState === "yield" || duplexState === "fallback") {
      if (currentEmotion !== "silent_companion" && currentEmotion !== "warmly_bounded") {
        return this.applyRuling(sessionId, "silent_companion", "silence_entered", 0.7, "slow");
      }
    }

    // ── 从沉默恢复 ──
    if (currentEmotion === "silent_companion" && duplexState === "listening") {
      return this.applyRuling(sessionId, "warm_neutral", "silence_exited", 0.8, "slow");
    }

    // ── Fast Path：低置信度微反应（§05 §4） ──
    if (confidence < this.config.fastPathThreshold) {
      const ruling: EmotionRuling = {
        targetEmotion: currentEmotion,
        reason: "authority_ruling",
        confidence,
        path: "fast",
        avatarHint: AVATAR_HINT_MAP[currentEmotion],
        dampedLocked: false,
      };
      this.lastRulings.set(sessionId, ruling);
      return ruling;
    }

    // ── Slow Path：§04 §6 映射表裁决（H1） ──
    const target = this.inferTargetEmotion(emotionHypothesis, currentEmotion);
    return this.applyRuling(sessionId, target, "user_emotion_shift", confidence, "slow");
  }

  /**
   * Layer 2 核心：§04 §6 映射表 — 用户情绪类别 → Joi 表达态。
   *
   * "识别 ≠ 表达"：
   *   sadness → soothing（不镜像）
   *   anger → warmly_bounded（不讨好不对抗）
   *   dependency → concerned（不升级依赖）
   *   provocation → warmly_bounded（不被激怒）
   *   joy → playful（仅从 warm_neutral 进入）
   *   excitement → warm_neutral（不跟随过度兴奋）
   */
  private inferTargetEmotion(
    hypothesis: EmotionHypothesis,
    currentEmotion: EmotionStateName
  ): EmotionStateName {
    // Risk flag 优先（S3: 细分 risk_flag 类型）
    if (hypothesis.risk_flag !== "none") {
      switch (hypothesis.risk_flag) {
        case "self_harm":
        case "minor":
          return "warmly_bounded";
        case "extreme_dependency":
        case "over_intimacy":
          return "concerned";
        default:
          return "concerned";
      }
    }

    // §04 §6 映射表
    const mappedTarget = EMOTION_CATEGORY_MAP[hypothesis.emotion_category];

    // playful 只能从 warm_neutral 进入（转换矩阵约束）
    if (mappedTarget === "playful" && currentEmotion !== "warm_neutral") {
      return "warm_neutral";
    }

    // warmly_bounded 只能从 warm_neutral / concerned 进入
    if (mappedTarget === "warmly_bounded" &&
        currentEmotion !== "warm_neutral" && currentEmotion !== "concerned") {
      return "concerned"; // 先过渡到 concerned
    }

    return mappedTarget;
  }

  /**
   * 执行裁决并尝试转换情绪状态机。
   * H2: 被阻尼拦截时，返回上一次缓存的表达（avatarHint 不重新计算）。
   */
  private applyRuling(
    sessionId: string,
    target: EmotionStateName,
    reason: EmotionTransitionReason,
    confidence: number,
    path: "fast" | "slow"
  ): EmotionRuling {
    const currentEmotion = this.emotionMachine.getState(sessionId);
    let dampedLocked = false;

    // 安全模式强制转换绕过阻尼
    if (reason === "safety_mode_activated") {
      this.emotionMachine.forceTransition(sessionId, target, reason, confidence);
    } else if (target !== currentEmotion) {
      // 普通转换，可能被阻尼拦截
      const result = this.emotionMachine.transition(sessionId, target, reason, confidence);
      if (!result.changed) {
        // H2: 被阻尼拦截 → 返回上一次缓存的表达
        const cached = this.lastRulings.get(sessionId);
        if (cached) {
          return { ...cached, dampedLocked: true };
        }
        // 无缓存时回退到当前态
        target = currentEmotion;
        dampedLocked = true;
      }
    }

    const ruling: EmotionRuling = {
      targetEmotion: target,
      reason,
      confidence,
      path,
      avatarHint: AVATAR_HINT_MAP[target],
      dampedLocked,
    };
    this.lastRulings.set(sessionId, ruling);
    return ruling;
  }

  /**
   * 获取指定情绪态的 Avatar 表现提示（供外部直接查询）。
   */
  getAvatarHint(emotion: EmotionStateName): AvatarEmotionHint {
    return AVATAR_HINT_MAP[emotion];
  }

  /**
   * 获取当前情绪状态快照。
   */
  getSnapshot(sessionId: string): EmotionStateSnapshot {
    return this.emotionMachine.getSnapshot(sessionId);
  }

  /**
   * 清理会话状态。
   */
  removeSession(sessionId: string): void {
    this.lastRulings.delete(sessionId);
  }
}
