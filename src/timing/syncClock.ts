/**
 * syncClock.ts
 *
 * 统一同步时钟 — Joi Phase 1 的时序中枢。
 * 来源：05_Sync_Clock 2, 3, 5, 8
 *
 * 职责：
 * 1. 为每个 turn 维护时间锚点序列
 * 2. 监控 Timing Budget（ASR / LLM / TTS / 总预算）
 * 3. 超预算时发射掩护动作事件
 * 4. 生成 TimingBudgetResult 供 KPI 报告使用
 */

import { performance } from "node:perf_hooks";
import type {
  TimingAnchor,
  TimingAnchorName,
  TimingBudgetConfig,
  TimingBudgetResult,
  CoverActionType,
  CoverActionEvent,
  BudgetExceededEvent
} from "./timingTypes.js";
import { DEFAULT_TIMING_BUDGET } from "./timingTypes.js";

/** 事件发射回调，由外部注入 */
export type TimingEventEmitter = (
  sessionId: string,
  eventName: "timing_budget_exceeded" | "timing_cover_action",
  payload: Record<string, unknown>
) => void;

/** 单个 turn 的时序追踪状态 */
interface TurnTimingState {
  sessionId: string;
  turnId: string;
  anchors: Map<TimingAnchorName, TimingAnchor>;
  coverActionsEmitted: Set<CoverActionType>;
  finalized: boolean;
}

export class SyncClock {
  private readonly turns = new Map<string, TurnTimingState>();
  private readonly budget: TimingBudgetConfig;
  private readonly emitEvent: TimingEventEmitter;

  /** monotonic 基准偏移（clockMs = performance.now() 时的值） */
  private readonly baseClockMs: number;
  private readonly baseWallMs: number;

  constructor(
    emitEvent: TimingEventEmitter,
    budget: Partial<TimingBudgetConfig> = {}
  ) {
    this.emitEvent = emitEvent;
    this.budget = { ...DEFAULT_TIMING_BUDGET, ...budget };
    this.baseClockMs = performance.now();
    this.baseWallMs = Date.now();
  }

  /** 获取当前 monotonic 时间（ms） */
  now(): number {
    return performance.now();
  }

  /** 获取当前墙钟时间（ms） */
  wallNow(): number {
    return Date.now();
  }

  // ── Turn 生命周期 ──────────────────────────────────────

  /** 开始追踪一个 turn 的时序 */
  startTurn(sessionId: string, turnId: string): void {
    const key = this.turnKey(sessionId, turnId);
    this.turns.set(key, {
      sessionId,
      turnId,
      anchors: new Map(),
      coverActionsEmitted: new Set(),
      finalized: false
    });
  }

  /** 记录一个时间锚点 */
  markAnchor(sessionId: string, turnId: string, name: TimingAnchorName): TimingAnchor {
    const state = this.getTurnState(sessionId, turnId);
    const anchor: TimingAnchor = {
      name,
      clockMs: this.now(),
      wallClockMs: this.wallNow()
    };
    state.anchors.set(name, anchor);

    // 每次记录锚点后检查是否需要发射超预算/掩护事件
    this.checkBudget(state);

    return anchor;
  }

  /** 结束 turn 追踪，生成 budget 结果 */
  finalizeTurn(sessionId: string, turnId: string): TimingBudgetResult {
    const state = this.getTurnState(sessionId, turnId);
    state.finalized = true;

    const speechEnd = state.anchors.get("speech_end");
    const asrFinal = state.anchors.get("asr_final");
    const llmFirst = state.anchors.get("llm_first_delta");
    const ttsFirst = state.anchors.get("tts_first_chunk");

    const asrActualMs = (speechEnd && asrFinal) ? asrFinal.clockMs - speechEnd.clockMs : null;
    const llmActualMs = (asrFinal && llmFirst) ? llmFirst.clockMs - asrFinal.clockMs : null;
    const ttsActualMs = (llmFirst && ttsFirst) ? ttsFirst.clockMs - llmFirst.clockMs : null;
    const totalActualMs = (speechEnd && ttsFirst) ? ttsFirst.clockMs - speechEnd.clockMs : null;

    const result: TimingBudgetResult = {
      sessionId,
      turnId,
      asrActualMs,
      llmActualMs,
      ttsActualMs,
      totalActualMs,
      asrExceeded: asrActualMs !== null && asrActualMs > this.budget.asrMs,
      llmExceeded: llmActualMs !== null && llmActualMs > this.budget.llmMs,
      ttsExceeded: ttsActualMs !== null && ttsActualMs > this.budget.ttsMs,
      totalExceeded: totalActualMs !== null && totalActualMs > this.budget.totalMs,
      anchors: Array.from(state.anchors.values()),
      anchorsPresent: Array.from(state.anchors.keys()),
      timestamp_ms: this.wallNow()
    };

    return result;
  }

  /** 清理 turn 状态 */
  removeTurn(sessionId: string, turnId: string): void {
    this.turns.delete(this.turnKey(sessionId, turnId));
  }

  /**
   * H2: Get remaining latency budget for a turn (ms).
   * Returns the total budget minus elapsed time since speech_end.
   * If no speech_end anchor yet, returns the full budget.
   */
  getRemainingBudget(sessionId: string, turnId: string): number {
    const key = this.turnKey(sessionId, turnId);
    const state = this.turns.get(key);
    if (!state) return this.budget.totalMs;

    const speechEnd = state.anchors.get("speech_end");
    if (!speechEnd) return this.budget.totalMs;

    const elapsed = this.now() - speechEnd.clockMs;
    return Math.max(0, this.budget.totalMs - elapsed);
  }

  /** Get the configured total budget (ms) */
  getTotalBudget(): number {
    return this.budget.totalMs;
  }

  // ── Budget 检查与掩护 ──────────────────────────────────

  private checkBudget(state: TurnTimingState): void {
    if (state.finalized) return;

    const { sessionId, turnId, anchors, coverActionsEmitted } = state;
    const speechEnd = anchors.get("speech_end");
    if (!speechEnd) return; // 还没到 speech_end，不需要检查

    const now = this.now();
    const elapsed = now - speechEnd.clockMs;
    const asrFinal = anchors.get("asr_final");
    const llmFirst = anchors.get("llm_first_delta");

    // ASR 阶段超时检查
    if (!asrFinal && elapsed > this.budget.asrMs) {
      if (!coverActionsEmitted.has("thinking_pose")) {
        coverActionsEmitted.add("thinking_pose");
        this.emitCoverAction(sessionId, turnId, "thinking_pose", "asr", elapsed, this.budget.asrMs);
        this.emitBudgetExceeded(sessionId, turnId, "asr", elapsed, this.budget.asrMs);
      }
    }

    // LLM 阶段超时检查
    if (asrFinal && !llmFirst) {
      const llmElapsed = now - asrFinal.clockMs;
      if (llmElapsed > this.budget.llmMs) {
        if (!coverActionsEmitted.has("gaze_shift")) {
          coverActionsEmitted.add("gaze_shift");
          this.emitCoverAction(sessionId, turnId, "gaze_shift", "llm", llmElapsed, this.budget.llmMs);
        }
        if (!coverActionsEmitted.has("breathing_deepen")) {
          coverActionsEmitted.add("breathing_deepen");
          this.emitCoverAction(sessionId, turnId, "breathing_deepen", "llm", llmElapsed, this.budget.llmMs);
          this.emitBudgetExceeded(sessionId, turnId, "llm", llmElapsed, this.budget.llmMs);
        }
      }
    }

    // 总预算超时检查
    if (elapsed > this.budget.totalMs && !anchors.get("tts_first_chunk")) {
      if (!coverActionsEmitted.has("transition_phrase")) {
        coverActionsEmitted.add("transition_phrase");
        this.emitCoverAction(sessionId, turnId, "transition_phrase", "tts", elapsed, this.budget.totalMs);
        this.emitBudgetExceeded(sessionId, turnId, "total", elapsed, this.budget.totalMs);
      }
    }
  }

  private emitCoverAction(
    sessionId: string,
    turnId: string,
    action: CoverActionType,
    stage: "asr" | "llm" | "tts",
    elapsedMs: number,
    budgetMs: number
  ): void {
    const payload: CoverActionEvent = {
      sessionId,
      turnId,
      action,
      stage,
      elapsedMs: Math.round(elapsedMs),
      budgetMs,
      timestamp_ms: this.wallNow()
    };
    this.emitEvent(sessionId, "timing_cover_action", payload as unknown as Record<string, unknown>);
  }

  private emitBudgetExceeded(
    sessionId: string,
    turnId: string,
    stage: "asr" | "llm" | "tts" | "total",
    actualMs: number,
    budgetMs: number
  ): void {
    const payload: BudgetExceededEvent = {
      sessionId,
      turnId,
      stage,
      actualMs: Math.round(actualMs),
      budgetMs,
      timestamp_ms: this.wallNow()
    };
    this.emitEvent(sessionId, "timing_budget_exceeded", payload as unknown as Record<string, unknown>);
  }

  // ── 内部工具 ───────────────────────────────────────────

  private turnKey(sessionId: string, turnId: string): string {
    return `${sessionId}::${turnId}`;
  }

  private getTurnState(sessionId: string, turnId: string): TurnTimingState {
    const key = this.turnKey(sessionId, turnId);
    const state = this.turns.get(key);
    if (!state) {
      // 自动创建（容错：如果 startTurn 未被显式调用）
      this.startTurn(sessionId, turnId);
      return this.turns.get(key)!;
    }
    return state;
  }
}
