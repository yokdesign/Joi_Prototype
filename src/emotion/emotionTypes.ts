/**
 * emotionTypes.ts
 *
 * 情绪表达状态机的类型定义。
 * 来源：03_State_Machine 2.2, 04_Emotion_Authority 2
 *
 * 情绪表达状态机与会话行为状态机（DuplexStateMachine）并行运行，
 * 各自独立转换，通过 EventBus 事件协调，不直接互相驱动。
 */

// ── 情绪态 ──────────────────────────────────────────────

/** Joi 的 6 种情绪表达态 */
export type EmotionStateName =
  | "warm_neutral"       // 温暖中性（默认态）
  | "soothing"           // 安抚 / 关怀
  | "playful"            // 轻松 / 俏皮
  | "concerned"          // 担忧 / 认真关切
  | "warmly_bounded"     // 温柔边界（安全降级时）
  | "silent_companion";  // 沉默陪伴

// ── 转换原因 ─────────────────────────────────────────────

/** 情绪态转换的触发原因 */
export type EmotionTransitionReason =
  | "user_emotion_shift"       // 用户情绪变化触发
  | "safety_mode_activated"    // 安全模式激活
  | "safety_mode_deactivated"  // 安全模式解除
  | "silence_entered"          // 进入沉默场景
  | "silence_exited"           // 退出沉默场景
  | "authority_ruling"         // 情绪裁决层主动裁决
  | "damping_expired"          // 阻尼时间到期后允许切换
  | "manual_debug";            // 调试手动触发

// ── 快照 ─────────────────────────────────────────────────

/** 情绪状态快照（可序列化、可恢复） */
export interface EmotionStateSnapshot {
  state: EmotionStateName;
  previousState: EmotionStateName;
  reason: EmotionTransitionReason;
  enteredAt: number;          // 进入当前态的时间戳（monotonic ms）
  dampingUntil: number;       // 阻尼保护截止时间（在此之前不允许切换）
  confidence: number;         // 触发本次转换的置信度 0-1
  timestamp_ms: number;       // 墙钟时间
}

// ── 事件 ─────────────────────────────────────────────────

/** 情绪状态变化事件（通过 EventBus 发射） */
export interface EmotionChangedEvent {
  sessionId: string;
  from: EmotionStateName;
  to: EmotionStateName;
  reason: EmotionTransitionReason;
  confidence: number;
  timestamp_ms: number;
}

/** 情绪阻尼拒绝事件（转换被阻尼机制拦截时发射） */
export interface EmotionDampedEvent {
  sessionId: string;
  attempted: EmotionStateName;
  current: EmotionStateName;
  reason: EmotionTransitionReason;
  dampingRemainingMs: number;
  timestamp_ms: number;
}

// ── 配置 ─────────────────────────────────────────────────

/** 情绪状态机配置 */
export interface EmotionConfig {
  /** 主情绪态最小持续时间（ms），防止抖动。默认 2000 */
  dampingMs: number;
  /** 初始情绪态。默认 warm_neutral */
  initialState: EmotionStateName;
}

export const DEFAULT_EMOTION_CONFIG: EmotionConfig = {
  dampingMs: 2000,
  initialState: "warm_neutral"
};
