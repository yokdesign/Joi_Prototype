/**
 * silentPresenceController.ts
 *
 * 沉默陪伴控制器 — 管理 silent_presence 状态下的独立行为。
 * 来源：03_State_Machine 4.7, 09_Product_Principles 3.7
 *
 * 职责：
 * 1. 进入沉默后维持 Avatar 生命感（breathing / subtle gaze / soft_attention）
 * 2. 周期性触发微动作（gaze shift），防止 Avatar 变成"尸体"
 * 3. 长时间沉默后发射主动关怀事件（presence.proactive_care）
 * 4. 用户恢复活动时自动退出
 */

/** 沉默陪伴配置 */
export interface SilentPresenceConfig {
  /** 微动作间隔范围下限（ms）。默认 15000 */
  microActionMinMs: number;
  /** 微动作间隔范围上限（ms）。默认 30000 */
  microActionMaxMs: number;
  /** 主动关怀触发阈值（ms）。默认 60000 */
  proactiveCareThresholdMs: number;
}

const DEFAULT_CONFIG: SilentPresenceConfig = {
  microActionMinMs: 15_000,
  microActionMaxMs: 30_000,
  proactiveCareThresholdMs: 60_000
};

/** 微动作类型 */
export type MicroActionType =
  | "subtle_gaze_shift"
  | "breathing_rhythm_change"
  | "soft_posture_adjust";

/** 沉默陪伴事件 payload */
export interface SilentPresenceEvent {
  sessionId: string;
  action: MicroActionType | "proactive_care";
  elapsedSilenceMs: number;
  timestamp_ms: number;
}

/** 事件发射回调 */
export type PresenceEventEmitter = (
  sessionId: string,
  eventName: "presence_micro_action" | "presence_proactive_care",
  payload: Record<string, unknown>
) => void;

/** 单个会话的沉默追踪状态 */
interface SilenceState {
  sessionId: string;
  enteredAt: number;
  lastMicroActionAt: number;
  proactiveCareEmitted: boolean;
  nextMicroActionMs: number;
  active: boolean;
}

const MICRO_ACTIONS: MicroActionType[] = [
  "subtle_gaze_shift",
  "breathing_rhythm_change",
  "soft_posture_adjust"
];

export class SilentPresenceController {
  private readonly states = new Map<string, SilenceState>();
  private readonly config: SilentPresenceConfig;
  private readonly emitEvent: PresenceEventEmitter;
  private tickTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    emitEvent: PresenceEventEmitter,
    config: Partial<SilentPresenceConfig> = {}
  ) {
    this.emitEvent = emitEvent;
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /** 进入沉默陪伴状态 */
  enterSilence(sessionId: string): void {
    const now = Date.now();
    this.states.set(sessionId, {
      sessionId,
      enteredAt: now,
      lastMicroActionAt: now,
      proactiveCareEmitted: false,
      nextMicroActionMs: this.randomMicroInterval(),
      active: true
    });

    // 启动 tick（如果还没启动）
    if (!this.tickTimer) {
      this.tickTimer = setInterval(() => this.tick(), 5000);
    }
  }

  /** 退出沉默陪伴状态 */
  exitSilence(sessionId: string): void {
    this.states.delete(sessionId);

    // 如果没有活跃的沉默会话，停止 tick
    if (this.states.size === 0 && this.tickTimer) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
  }

  /** 检查会话是否处于沉默陪伴中 */
  isInSilence(sessionId: string): boolean {
    return this.states.has(sessionId);
  }

  /** 获取沉默持续时间（ms） */
  getSilenceDuration(sessionId: string): number {
    const state = this.states.get(sessionId);
    if (!state) return 0;
    return Date.now() - state.enteredAt;
  }

  /** 停止所有追踪（清理资源） */
  dispose(): void {
    if (this.tickTimer) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
    this.states.clear();
  }

  // ── 内部 tick ──────────────────────────────────────────

  private tick(): void {
    const now = Date.now();

    for (const state of this.states.values()) {
      if (!state.active) continue;

      const silenceMs = now - state.enteredAt;
      const sinceLast = now - state.lastMicroActionAt;

      // 微动作检查
      if (sinceLast >= state.nextMicroActionMs) {
        const action = MICRO_ACTIONS[Math.floor(Math.random() * MICRO_ACTIONS.length)];
        const payload: SilentPresenceEvent = {
          sessionId: state.sessionId,
          action,
          elapsedSilenceMs: silenceMs,
          timestamp_ms: now
        };
        this.emitEvent(
          state.sessionId,
          "presence_micro_action",
          payload as unknown as Record<string, unknown>
        );

        state.lastMicroActionAt = now;
        state.nextMicroActionMs = this.randomMicroInterval();
      }

      // 主动关怀检查
      if (!state.proactiveCareEmitted && silenceMs >= this.config.proactiveCareThresholdMs) {
        const payload: SilentPresenceEvent = {
          sessionId: state.sessionId,
          action: "proactive_care",
          elapsedSilenceMs: silenceMs,
          timestamp_ms: now
        };
        this.emitEvent(
          state.sessionId,
          "presence_proactive_care",
          payload as unknown as Record<string, unknown>
        );

        state.proactiveCareEmitted = true;
      }
    }
  }

  private randomMicroInterval(): number {
    const { microActionMinMs, microActionMaxMs } = this.config;
    return microActionMinMs + Math.random() * (microActionMaxMs - microActionMinMs);
  }
}
