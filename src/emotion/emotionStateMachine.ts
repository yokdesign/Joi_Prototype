/**
 * emotionStateMachine.ts
 *
 * 情绪表达状态机 — 与会话行为状态机（DuplexStateMachine）并行运行。
 * 来源：03_State_Machine 2.2, 04_Emotion_Authority 5
 *
 * 核心特性：
 * 1. 独立于 DuplexStateMachine，各自管理各自的状态
 * 2. 受约束转换：只允许 allowedEmotionTransitions 中定义的合法路径
 * 3. 阻尼机制：主情绪态最小持续 dampingMs（默认 2000ms），防止抖动
 * 4. 通过回调发射 emotion_changed / emotion_damped 事件
 * 5. 快照可序列化，支持恢复
 */

import type {
  EmotionStateName,
  EmotionTransitionReason,
  EmotionStateSnapshot,
  EmotionChangedEvent,
  EmotionDampedEvent,
  EmotionConfig
} from "./emotionTypes.js";
import { DEFAULT_EMOTION_CONFIG } from "./emotionTypes.js";
import { allowedEmotionTransitions } from "./emotionTransitions.js";

/** 事件发射回调类型，由外部（orchestrator）注入 */
export type EmotionEventEmitter = (
  sessionId: string,
  eventName: "emotion_changed" | "emotion_damped",
  payload: Record<string, unknown>
) => void;

export class EmotionStateMachine {
  private readonly states = new Map<string, EmotionStateSnapshot>();
  private readonly config: EmotionConfig;
  private readonly emitEvent: EmotionEventEmitter;

  constructor(
    emitEvent: EmotionEventEmitter,
    config: Partial<EmotionConfig> = {}
  ) {
    this.emitEvent = emitEvent;
    this.config = { ...DEFAULT_EMOTION_CONFIG, ...config };
  }

  /** 获取或初始化会话的情绪状态 */
  getSnapshot(sessionId: string): EmotionStateSnapshot {
    let snap = this.states.get(sessionId);
    if (!snap) {
      const now = Date.now();
      snap = {
        state: this.config.initialState,
        previousState: this.config.initialState,
        reason: "authority_ruling",
        enteredAt: now,
        dampingUntil: now,  // 初始态无阻尼
        confidence: 1,
        timestamp_ms: now
      };
      this.states.set(sessionId, snap);
    }
    return snap;
  }

  /** 获取当前情绪态名称 */
  getState(sessionId: string): EmotionStateName {
    return this.getSnapshot(sessionId).state;
  }

  /**
   * 尝试转换情绪态。
   *
   * 返回 { changed, from, to, snapshot }。
   * - 如果转换非法，抛出错误。
   * - 如果被阻尼拦截，返回 changed=false 并发射 emotion_damped 事件。
   * - 如果成功，返回 changed=true 并发射 emotion_changed 事件。
   */
  transition(
    sessionId: string,
    next: EmotionStateName,
    reason: EmotionTransitionReason,
    confidence: number = 1
  ): { changed: boolean; from: EmotionStateName; to: EmotionStateName; snapshot: EmotionStateSnapshot } {
    const snap = this.getSnapshot(sessionId);
    const prev = snap.state;

    // 同态不需要转换
    if (prev === next) {
      return { changed: false, from: prev, to: next, snapshot: snap };
    }

    // 合法性检查
    const allowed = allowedEmotionTransitions[prev];
    if (!allowed.includes(next)) {
      throw new Error(`invalid_emotion_transition:${prev}->${next}:reason=${reason}`);
    }

    // 阻尼检查：当前态未过最小持续时间
    const now = Date.now();
    if (now < snap.dampingUntil) {
      const dampingRemainingMs = snap.dampingUntil - now;

      const dampedPayload: EmotionDampedEvent = {
        sessionId,
        attempted: next,
        current: prev,
        reason,
        dampingRemainingMs,
        timestamp_ms: now
      };
      this.emitEvent(sessionId, "emotion_damped", dampedPayload as unknown as Record<string, unknown>);

      return { changed: false, from: prev, to: prev, snapshot: snap };
    }

    // 执行转换
    const updated: EmotionStateSnapshot = {
      state: next,
      previousState: prev,
      reason,
      enteredAt: now,
      dampingUntil: now + this.config.dampingMs,
      confidence,
      timestamp_ms: now
    };
    this.states.set(sessionId, updated);

    // 发射变化事件
    const changedPayload: EmotionChangedEvent = {
      sessionId,
      from: prev,
      to: next,
      reason,
      confidence,
      timestamp_ms: now
    };
    this.emitEvent(sessionId, "emotion_changed", changedPayload as unknown as Record<string, unknown>);

    return { changed: true, from: prev, to: next, snapshot: updated };
  }

  /**
   * 强制转换（绕过阻尼）。
   * 仅用于安全模式激活等必须立即生效的场景。
   */
  forceTransition(
    sessionId: string,
    next: EmotionStateName,
    reason: EmotionTransitionReason,
    confidence: number = 1
  ): { changed: boolean; from: EmotionStateName; to: EmotionStateName; snapshot: EmotionStateSnapshot } {
    const snap = this.getSnapshot(sessionId);
    const prev = snap.state;

    if (prev === next) {
      return { changed: false, from: prev, to: next, snapshot: snap };
    }

    // 合法性仍然检查
    const allowed = allowedEmotionTransitions[prev];
    if (!allowed.includes(next)) {
      throw new Error(`invalid_emotion_transition(forced):${prev}->${next}:reason=${reason}`);
    }

    const now = Date.now();
    const updated: EmotionStateSnapshot = {
      state: next,
      previousState: prev,
      reason,
      enteredAt: now,
      dampingUntil: now + this.config.dampingMs,
      confidence,
      timestamp_ms: now
    };
    this.states.set(sessionId, updated);

    const changedPayload: EmotionChangedEvent = {
      sessionId,
      from: prev,
      to: next,
      reason,
      confidence,
      timestamp_ms: now
    };
    this.emitEvent(sessionId, "emotion_changed", changedPayload as unknown as Record<string, unknown>);

    return { changed: true, from: prev, to: next, snapshot: updated };
  }

  /** 从快照恢复情绪状态 */
  restoreSnapshot(sessionId: string, snapshot: EmotionStateSnapshot): void {
    this.states.set(sessionId, { ...snapshot });
  }

  /** 清理会话状态 */
  removeSession(sessionId: string): void {
    this.states.delete(sessionId);
  }
}
