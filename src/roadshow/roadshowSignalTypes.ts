/**
 * Roadshow Multimodal Signal v1 类型（DEC-062 / Doc 43 §3）。
 *
 * Roadshow Multimodal Signal v1 types (DEC-062 / Doc 43 §3).
 *
 * 严格 demo-only：本文件仅定义结构化、低维元数据契约。任何字段值都必须
 * 是封闭枚举或受限数值；任何 raw 内容（音频 / 视频 / 图像 / 人脸 / 生物特征
 * / depth / keypoints / 心率 / 皮电）严禁出现。`FORBIDDEN_RAW_KEYS` 与
 * DEC-059 `FORBIDDEN_RAW_CONTENT_KEYS` 同款风格、独立常量；validator
 * 会在 schema 校验之前先拒收任何 forbidden key（值无关）。
 *
 * Strictly demo-only: this file only defines the structured, low-dimensional
 * metadata contract. Every field is a closed enum or a bounded number; raw
 * content (audio / video / image / face / biometrics / depth / keypoints /
 * heart rate / GSR) is strictly forbidden. `FORBIDDEN_RAW_KEYS` mirrors
 * DEC-059's `FORBIDDEN_RAW_CONTENT_KEYS` style as an independent constant;
 * the validator rejects any forbidden key before schema validation
 * (value-agnostic).
 *
 * Boundary discipline (DEC-062 / Doc 43 §10)：本模块禁止被 `src/types.ts`
 * / `src/providers/interfaces.ts` / `src/contracts/**` / `src/orchestrator/**`
 * / `src/routing/**` / `src/duplex/**` / `src/affect/**` / `src/memory/**`
 * / `src/websocket/**` 引用；导出仅经由 `src/roadshow/index.ts` barrel，
 * 仅供 `src/roadshow/**` 与 `tests/roadshow/**` 消费。任何对该边界的扩展
 * 必须由独立 DEC 立案。
 *
 * Boundary discipline (DEC-062 / Doc 43 §10): this module must NOT be
 * imported by `src/types.ts` / `src/providers/interfaces.ts` /
 * `src/contracts/**` / `src/orchestrator/**` / `src/routing/**` /
 * `src/duplex/**` / `src/affect/**` / `src/memory/**` / `src/websocket/**`;
 * exports flow only through the `src/roadshow/index.ts` barrel and are
 * consumed only by `src/roadshow/**` and `tests/roadshow/**`. Any extension
 * of that boundary requires a separate DEC.
 */

/* ── Closed enum unions (Doc 43 §3) ──────────────────────────────────── */

export type RoadshowSource = "demo_simulator" | "apple_bridge";

export type RoadshowProximity =
  | "near"
  | "normal"
  | "far"
  | "absent"
  | "unknown";

export type RoadshowGaze = "toward_screen" | "away" | "unknown";

export type RoadshowPosture =
  | "leaning_in"
  | "neutral"
  | "leaning_back"
  | "unknown";

export type RoadshowSpeechPace =
  | "slow"
  | "normal"
  | "fast"
  | "interrupted"
  | "unknown";

export type RoadshowVoiceEnergy = "low" | "normal" | "high" | "unknown";

export type RoadshowSilence = "none" | "short" | "long";

export type RoadshowInteractionState =
  | "calm"
  | "low"
  | "anxious"
  | "angry"
  | "fragile"
  | "seeking_closeness"
  | "boundary";

/**
 * Doc 43 §8 / Owner OQ3：5 个 roadshow 场景 slug 在本 union 中冻结。
 * 新增 slug 必须先发布独立 DEC（不属于 DEC-062 v1 scope）。
 *
 * Doc 43 §8 / Owner OQ3: the five roadshow scenario slugs are frozen in this
 * union. Adding a new slug requires a separate DEC (NOT in DEC-062 v1 scope).
 */
export type RoadshowScenarioSlug =
  | "approach_screen"
  | "long_silence"
  | "fast_speech"
  | "fragile_memory"
  | "leaving_frame";

/* ── Closed-enum literal arrays (validator + tests consume these) ────── */
/* ── 封闭枚举字面量数组（validator 与测试消费） ───────────────────── */

export const ROADSHOW_SOURCE_VALUES: readonly RoadshowSource[] = [
  "demo_simulator",
  "apple_bridge",
] as const;

export const ROADSHOW_PROXIMITY_VALUES: readonly RoadshowProximity[] = [
  "near",
  "normal",
  "far",
  "absent",
  "unknown",
] as const;

export const ROADSHOW_GAZE_VALUES: readonly RoadshowGaze[] = [
  "toward_screen",
  "away",
  "unknown",
] as const;

export const ROADSHOW_POSTURE_VALUES: readonly RoadshowPosture[] = [
  "leaning_in",
  "neutral",
  "leaning_back",
  "unknown",
] as const;

export const ROADSHOW_SPEECH_PACE_VALUES: readonly RoadshowSpeechPace[] = [
  "slow",
  "normal",
  "fast",
  "interrupted",
  "unknown",
] as const;

export const ROADSHOW_VOICE_ENERGY_VALUES: readonly RoadshowVoiceEnergy[] = [
  "low",
  "normal",
  "high",
  "unknown",
] as const;

export const ROADSHOW_SILENCE_VALUES: readonly RoadshowSilence[] = [
  "none",
  "short",
  "long",
] as const;

export const ROADSHOW_INTERACTION_STATE_VALUES: readonly RoadshowInteractionState[] =
  [
    "calm",
    "low",
    "anxious",
    "angry",
    "fragile",
    "seeking_closeness",
    "boundary",
  ] as const;

export const ROADSHOW_SCENARIO_SLUGS: readonly RoadshowScenarioSlug[] = [
  "approach_screen",
  "long_silence",
  "fast_speech",
  "fragile_memory",
  "leaving_frame",
] as const;

/* ── RoadshowSignal v1 interface ─────────────────────────────────────── */

/**
 * RoadshowSignal v1（Doc 43 §3）。
 *
 * RoadshowSignal v1 (Doc 43 §3).
 *
 * - `source` v1 仅允许 `demo_simulator` / `apple_bridge`；其它取值拒收。
 *   `source` v1 only accepts `demo_simulator` / `apple_bridge`; other values
 *   are rejected.
 * - 8 个分类字段全部封闭枚举，每个都显式提供 `unknown` / `none` refuse-to-
 *   classify 出口。
 *   All 8 categorical fields are closed enums; each provides an explicit
 *   `unknown` / `none` refuse-to-classify exit.
 * - `confidence` 必须是有限数 [0, 1]；NaN / Infinity / 负数 / >1 拒收。
 *   `confidence` must be a finite number in [0, 1]; NaN / Infinity /
 *   negative / >1 are rejected.
 * - `timestampMs` 必须是非负有限数；不要求跨 emitter 单调。
 *   `timestampMs` must be a non-negative finite number; cross-emitter
 *   monotonicity is not required.
 * - `sessionId` / `turnId` 可选不透明字符串；空字符串拒收。
 *   `sessionId` / `turnId` are optional opaque strings; empty strings are
 *   rejected.
 */
export interface RoadshowSignal {
  readonly source: RoadshowSource;
  readonly timestampMs: number;
  readonly sessionId?: string;
  readonly turnId?: string;
  readonly proximity: RoadshowProximity;
  readonly gaze: RoadshowGaze;
  readonly posture: RoadshowPosture;
  readonly speechPace: RoadshowSpeechPace;
  readonly voiceEnergy: RoadshowVoiceEnergy;
  readonly silence: RoadshowSilence;
  readonly interactionState: RoadshowInteractionState;
  readonly confidence: number;
}

/* ── FORBIDDEN_RAW_KEYS (Doc 43 §4) ──────────────────────────────────── */

/**
 * Doc 43 §4 硬约束：以下任一 key 出现在 input payload 时，validator 必须
 * 在 schema 校验之前**先**拒收，与 value 无关。每个 key 必须在
 * `tests/roadshow/roadshowSignalContract.test.ts` 中有 named test case
 * 显式覆盖（owner 锁定），不允许 loop-over-array 式 silent 测试。
 *
 * Doc 43 §4 hard guarantee: whenever any of the following keys appears in
 * the input payload, the validator MUST reject it BEFORE schema validation,
 * value-agnostic. Each key must have a named test case in
 * `tests/roadshow/roadshowSignalContract.test.ts` (owner-locked); no
 * loop-over-array silent test is permitted.
 *
 * 该集合 = DEC-059 既有 forbidden-key set + roadshow 专属扩展子集（拦截
 * `apple_bridge` 未来可能过度共享的字段）。本集合**不**导入
 * `src/affect/**`；与 DEC-059 集合在审计上是 superset 但 type system
 * 上完全独立。
 *
 * This set = the existing DEC-059 forbidden-key set + a roadshow-specific
 * extension subset (blocking fields `apple_bridge` might over-share in
 * future). This set does NOT import from `src/affect/**`; it is an audit
 * superset of the DEC-059 set but is fully independent in the type system.
 */
export const FORBIDDEN_RAW_KEYS: readonly string[] = [
  // DEC-059 既有集合 / DEC-059 existing set
  "currentUserText",
  "rawUserText",
  "userText",
  "rawText",
  "transcript",
  "rawTranscript",
  "userMessage",
  "messageText",
  "rawAudio",
  "audioBuffer",
  "rawVideo",
  "videoFrame",
  "imageFrame",
  "faceEmbedding",
  "gazeVector",
  // Roadshow-specific 扩展 / Roadshow-specific extension
  "roadshowImageBuffer",
  "roadshowAudioBuffer",
  "roadshowVideoBuffer",
  "depthMap",
  "facialKeypoints",
  "boundingBoxes",
  "poseKeypoints",
  "cameraFrame",
  "microphoneSample",
  "lidarPoints",
  "eyeTrackingVector",
  "heartRate",
  "respirationRate",
  "galvanicSkinResponse",
] as const;
