/**
 * AffectiveSignalSnapshot — Layer 1 v1（DEC-059 / Doc 40 v0.1）。
 *
 * AffectiveSignalSnapshot — Layer 1 v1 (DEC-059 / Doc 40 v0.1).
 *
 * 工程归属：HIMO Core Runtime → Affective Signal Layer（Layer 1）。
 * 它向 Layer 2（Feeling / Policy State）提供低维、版本化、只读、
 * internal-only 的输入侧信号束；它本身**不是分类器**，不输出 affect
 * label，不输出 ML 概率分布。
 *
 * Engineering home: HIMO Core Runtime → Affective Signal Layer (Layer 1).
 * It supplies Layer 2 (Feeling / Policy State) with a low-dimensional,
 * versioned, readonly, internal-only bundle of input-side signals. It is
 * **not a classifier**; it emits no affect label and no ML probability
 * distribution.
 *
 * 治理（与 Doc 39 / Doc 40 强约束）：
 * Governance (hard constraints from Doc 39 / Doc 40):
 *   - v1 仅接受 synthetic / dev_mock / runtime_heuristic 输入。
 *     v1 only accepts synthetic / dev_mock / runtime_heuristic inputs.
 *   - v1 数据类只允许 D0 / D1 / D2；D3 / D4 / D5 / D6 全部拒收。
 *     v1 data classes only allow D0 / D1 / D2; D3 / D4 / D5 / D6 are all rejected.
 *   - v1 governance mode 仅允许 synthetic_only / dev_only。
 *     v1 governance mode only allows synthetic_only / dev_only.
 *   - 不存储任何 raw user text / raw audio / raw video / face embedding /
 *     gaze vector；builder 必须显式拒绝任何此类 key（详见 builder）。
 *     Never store any raw user text / raw audio / raw video / face embedding /
 *     gaze vector; the builder explicitly rejects such keys (see builder).
 *   - 不进入 `src/types.ts`、不进入 `ServerMessage`、不进入 WebSocket
 *     envelope、不进入 Unity-facing contract（boundary regression 兜底）。
 *     Never enters `src/types.ts`, `ServerMessage`, the WebSocket envelope,
 *     or the Unity-facing contract (a boundary regression backs this).
 *   - 不接 LLM / TTS / ASR / vendor；不发起任何网络调用；不读写盘外资源。
 *     Never calls LLM / TTS / ASR / vendor; performs no network call; writes
 *     no disk resource beyond local fixtures.
 *
 * Schema 版本策略：
 * Schema versioning policy:
 *   - 字面量常量 `AFFECTIVE_SIGNAL_SCHEMA_VERSION = "affective-signal-v1"`
 *     必填；任何接收真实 D3 / D4 / D5 信号、引入 classifier、扩大
 *     `sourceMode` / `dataClass` / `governanceMode` 集合的改动都必须 bump
 *     到 v2 并由独立 DEC 立案。
 *     The literal constant `AFFECTIVE_SIGNAL_SCHEMA_VERSION =
 *     "affective-signal-v1"` is mandatory; any change that ingests real
 *     D3 / D4 / D5 signals, introduces a classifier, or expands the
 *     `sourceMode` / `dataClass` / `governanceMode` set must bump to v2 and
 *     be authorized by a separate DEC.
 */

/* ── Schema version ─────────────────────────────────────────────────── */
/* ── 模式版本 ──────────────────────────────────────────────────────── */

export const AFFECTIVE_SIGNAL_SCHEMA_VERSION = "affective-signal-v1" as const;

export type AffectiveSignalSchemaVersion =
  typeof AFFECTIVE_SIGNAL_SCHEMA_VERSION;

/* ── Governance literals ────────────────────────────────────────────── */
/* ── 治理字面量集合 ────────────────────────────────────────────────── */

/**
 * v1 允许的 sourceMode 集合。`"future_real_user"` 不在此集合内：未来接入
 * 真实用户数据需要 schema v2 + 独立 DEC。
 *
 * v1 allowed sourceMode set. `"future_real_user"` is intentionally absent:
 * real-user ingestion requires schema v2 + a separate DEC.
 */
export type AffectiveSignalSourceMode =
  | "synthetic"
  | "dev_mock"
  | "runtime_heuristic";

/**
 * v1 数据类。D3 / D4 / D5 / D6 在 v1 类型与 builder 双重拒收。
 *
 * v1 data classes. D3 / D4 / D5 / D6 are double-rejected by both the v1 type
 * and the builder.
 */
export type AffectiveSignalDataClass = "D0" | "D1" | "D2";

/**
 * v1 governance mode 集合。`"product"` 等真实运行模式未授权。
 *
 * v1 governance-mode set. Real production modes such as `"product"` are not
 * authorized.
 */
export type AffectiveSignalGovernanceMode = "synthetic_only" | "dev_only";

/* ── Derived-only affective fields ──────────────────────────────────── */
/* ── 派生字段（不存原文） ─────────────────────────────────────────── */

/**
 * 派生的脆弱度分级（v1）。由 synthetic / dev_mock 显式提供，绝不从真实
 * 用户原文派生。"none" / "soft" / "fragile" 三档。
 *
 * Derived fragility tier (v1). Supplied explicitly by synthetic / dev_mock;
 * never derived from real user text. Three tiers: "none" / "soft" / "fragile".
 */
export type CurrentTextFragility = "none" | "soft" | "fragile";

/**
 * 静默时长分桶（v1）。短 / 中 / 长 粗粒度桶，避免精确时延落到 D2 以上。
 *
 * Silence-duration buckets (v1). Coarse short / medium / long buckets,
 * preventing precise latency from drifting above D2.
 */
export type SilenceDurationBucket = "short" | "medium" | "long";

/**
 * 用户节奏 hint（v1）。慢于 / 等于 / 快于 当前会话基线。
 *
 * User pacing hint (v1). Slower than / equal to / faster than the current
 * session baseline.
 */
export type UserPacingHint = "slower" | "normal" | "faster";

/**
 * 安全状态 hint（v1）。"none" 表示无安全升级；"active" 表示已进入安全
 * 边界态（具体上游解析仍由 Layer 3 安全子层负责，Layer 1 只透传 hint）。
 *
 * Safety-state hint (v1). "none" means no safety escalation; "active" means
 * a safety boundary state is engaged (the actual upstream resolution stays
 * with the Layer 3 safety sub-layer; Layer 1 only forwards the hint).
 */
export type SafetyStateHint = "none" | "active";

/* ── Capability flags ──────────────────────────────────────────────── */
/* ── 能力标志位 ────────────────────────────────────────────────────── */

/**
 * v1 能力标志位。所有字段在类型层面强制 `false` 字面量；任何真值都被
 * 类型系统拒绝，并被 builder 在 runtime 再次拒绝（防止 dynamic input
 * 绕过类型）。这五个标志位的实际生产开启需要 schema v2 + Doc 39 §15
 * 对应 readiness gate 关闭 + 独立 DEC。
 *
 * v1 capability flags. Every field is the literal `false` at the type level;
 * any truthy value is rejected by the type system and re-rejected by the
 * builder at runtime (defense against dynamic input bypassing the types).
 * Real production activation of any of these five flags requires schema v2 +
 * closure of the corresponding Doc 39 §15 readiness gate + a separate DEC.
 */
export interface AffectiveSignalCapabilities {
  readonly realUserText: false;
  readonly realProsody: false;
  readonly realVisual: false;
  readonly realProximity: false;
  readonly trainingData: false;
}

/* ── Snapshot interface ─────────────────────────────────────────────── */
/* ── 快照接口 ──────────────────────────────────────────────────────── */

/**
 * Layer 1 v1 的对外快照（internal-only export — 在工程边界内可被
 * `src/affect/**` 之外的 HIMO Core Runtime 代码读取；但不得进入
 * `src/types.ts`、`ServerMessage`、WebSocket envelope、Unity-facing
 * contract）。所有字段均为 `readonly`；数组均为 `readonly string[]`。
 *
 * v1 Layer 1 outbound snapshot (internal-only export — readable by HIMO
 * Core Runtime code outside `src/affect/**` within engineering boundaries;
 * never permitted in `src/types.ts`, `ServerMessage`, the WebSocket
 * envelope, or the Unity-facing contract). Every field is `readonly`; every
 * array is `readonly string[]`.
 *
 * v1 不声明 `voiceProsodyPlaceholder` / `visualSignalPlaceholder`：永远
 * undefined 的字段无信息量；改由 `capabilities` 标志位承载"能力暂未启用"
 * 的语义。
 *
 * v1 declares no `voiceProsodyPlaceholder` / `visualSignalPlaceholder`:
 * fields that are always undefined carry no information; the
 * "capability-not-yet-enabled" semantics ride on the `capabilities` flags
 * instead.
 */
export interface AffectiveSignalSnapshot {
  /** v1 schema 版本字面量；必填。 v1 schema-version literal; mandatory. */
  readonly affectiveSignalSchemaVersion: AffectiveSignalSchemaVersion;
  /** 快照产出时刻（毫秒 epoch，由调用方注入）。Production timestamp (ms epoch, injected by caller). */
  readonly producedAtMs: number;
  /** 可选 turn id（仅用于内部关联）。Optional turn id (for internal correlation only). */
  readonly turnId?: string;
  /** 可选 session id（仅用于内部关联）。Optional session id (for internal correlation only). */
  readonly sessionId?: string;
  /** v1 sourceMode：仅允许 synthetic / dev_mock / runtime_heuristic。 v1 sourceMode: only synthetic / dev_mock / runtime_heuristic allowed. */
  readonly sourceMode: AffectiveSignalSourceMode;
  /** v1 dataClass：仅允许 D0 / D1 / D2。 v1 dataClass: only D0 / D1 / D2 allowed. */
  readonly dataClass: AffectiveSignalDataClass;
  /** v1 governance mode：synthetic_only / dev_only 之一。 v1 governance mode: one of synthetic_only / dev_only. */
  readonly governanceMode: AffectiveSignalGovernanceMode;
  /** 能力标志位（v1 强制全 false）。 Capability flags (forced all-false in v1). */
  readonly capabilities: AffectiveSignalCapabilities;
  /** 派生脆弱度分级；不存原文。Derived fragility tier; no raw text stored. */
  readonly currentTextFragility: CurrentTextFragility;
  /** 命中的脆弱锚词标签（symbolic id，不存原文）。Hit fragile-anchor labels (symbolic ids, no raw text). */
  readonly fragileTextAnchorsHit: readonly string[];
  /** 可选静默时长分桶。Optional silence-duration bucket. */
  readonly silenceDurationBucket?: SilenceDurationBucket;
  /** 可选：最近一次是否发生 interruption。Optional: whether an interruption recently occurred. */
  readonly interruptionRecent?: boolean;
  /** 可选 user pacing hint。Optional user pacing hint. */
  readonly userPacingHint?: UserPacingHint;
  /** 可选 safety-state hint。Optional safety-state hint. */
  readonly safetyStateHint?: SafetyStateHint;
  /** 置信度（[0, 1]，synthetic / dev_mock 默认 1）。Confidence in [0, 1]; default 1 for synthetic / dev_mock. */
  readonly confidence: number;
  /** 触发本次快照的 input key 列表（用于审计；symbolic id）。Input keys that drove this snapshot (for audit; symbolic ids). */
  readonly inputsObserved: readonly string[];
}
