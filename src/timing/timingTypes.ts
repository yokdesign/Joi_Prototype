/**
 * timingTypes.ts
 *
 * 统一时序系统的类型定义。
 * 来源：05_Sync_Clock 2, 3, 5, 13_Engineering_Checklist 4
 *
 * 核心概念：
 * - JoiTimedEvent：所有关键事件的统一时间基准
 * - TimingBudget：从 speech_end 到 tts_first_audio 的延迟预算
 * - TimingAnchor：pipeline 各阶段的时间锚点
 */

// ── JoiTimedEvent ────────────────────────────────────────

/** 统一事件时间基准。所有关键事件必须携带此结构。 */
export interface JoiTimedEvent {
  /** 事件类型标识 */
  eventType: string;
  /** 会话 ID */
  sessionId: string;
  /** turn ID */
  turnId: string;
  /** monotonic 时间（performance.now 基准，ms） */
  clockMs: number;
  /** 墙钟时间（Date.now，ms） */
  wallClockMs: number;
  /** 事件来源 */
  source: "local" | "remote";
}

/** 5-layer time field enrichment for full event traceability. */
export interface FiveLayerTimestamp {
  /** When the original event occurred (e.g., user speech onset) */
  event_time_ms: number;
  /** When the event was captured by the local layer (e.g., VAD detection) */
  capture_time_ms: number;
  /** When the event was processed by the pipeline stage */
  process_time_ms: number;
  /** When the event was emitted to downstream consumers */
  emit_time_ms: number;
  /** When the event was rendered/displayed (filled by presentation layer, -1 if unknown) */
  render_time_ms: number;
}

/** Creates a FiveLayerTimestamp with current time for all known layers. */
export function createFiveLayerTimestamp(eventTimeMs?: number): FiveLayerTimestamp {
  const now = Date.now();
  return {
    event_time_ms: eventTimeMs ?? now,
    capture_time_ms: now,
    process_time_ms: now,
    emit_time_ms: now,
    render_time_ms: -1,
  };
}

// ── Timing Anchor ────────────────────────────────────────

/** pipeline 各阶段的时间锚点名称 */
export type TimingAnchorName =
  | "speech_onset"        // 用户开始说话
  | "speech_end"          // 用户停止说话
  | "asr_partial"         // ASR 部分识别
  | "asr_final"           // ASR 最终识别
  | "llm_first_delta"     // LLM 第一个 token
  | "tts_first_chunk"     // TTS 第一个音频块
  | "lip_sync_frame"      // 口型同步帧
  | "expression_shift";   // 表情切换

/** 单个时间锚点记录 */
export interface TimingAnchor {
  name: TimingAnchorName;
  clockMs: number;
  wallClockMs: number;
}

// ── Timing Budget ────────────────────────────────────────

/** 延迟预算配置 */
export interface TimingBudgetConfig {
  /** 总预算：speech_end -> tts_first_chunk（ms）。默认 800 */
  totalMs: number;
  /** ASR 阶段预算（ms）。默认 200 */
  asrMs: number;
  /** LLM 阶段预算（ms）。默认 400 */
  llmMs: number;
  /** TTS 阶段预算（ms）。默认 200 */
  ttsMs: number;
}

export const DEFAULT_TIMING_BUDGET: TimingBudgetConfig = {
  totalMs: 800,
  asrMs: 200,
  llmMs: 400,
  ttsMs: 200
};

/** 单个 turn 的 timing budget 执行结果 */
export interface TimingBudgetResult {
  sessionId: string;
  turnId: string;
  /** 各阶段实际耗时 */
  asrActualMs: number | null;
  llmActualMs: number | null;
  ttsActualMs: number | null;
  totalActualMs: number | null;
  /** 各阶段是否超预算 */
  asrExceeded: boolean;
  llmExceeded: boolean;
  ttsExceeded: boolean;
  totalExceeded: boolean;
  /** 时间锚点记录 */
  anchors: TimingAnchor[];
  /** N2: Which anchors were actually recorded (distinguishes "not present" from "0ms") */
  anchorsPresent: TimingAnchorName[];
  timestamp_ms: number;
}

// ── 延迟掩护 ─────────────────────────────────────────────

/** 延迟掩护动作类型 */
export type CoverActionType =
  | "thinking_pose"       // ASR 超时 -> Avatar 进入思考姿态
  | "gaze_shift"          // LLM 超时 -> Avatar 视线微移
  | "breathing_deepen"    // LLM 超时 -> Avatar 呼吸加深
  | "transition_phrase";  // TTS 超时 -> 过渡语桥接

/** 延迟掩护事件 */
export interface CoverActionEvent {
  sessionId: string;
  turnId: string;
  action: CoverActionType;
  stage: "asr" | "llm" | "tts";
  elapsedMs: number;
  budgetMs: number;
  timestamp_ms: number;
}

// ── 超预算事件 ───────────────────────────────────────────

/** timing.budget_exceeded 事件 payload */
export interface BudgetExceededEvent {
  sessionId: string;
  turnId: string;
  stage: "asr" | "llm" | "tts" | "total";
  actualMs: number;
  budgetMs: number;
  timestamp_ms: number;
}
