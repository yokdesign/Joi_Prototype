/**
 * Joi_Prototype Memory System — Type Definitions
 *
 * Aligned with 10_Memory_Architecture.md §4, §5, §17 and NEXT_PHASE_PLAN B1.
 *
 * Phase 1 scope: working / episodic / profile layers.
 * relationship / affective / handoff layers are type-defined but not implemented.
 */

export type MemoryLayer =
  | "working"
  | "episodic"
  | "profile"
  | "relationship"
  | "affective"
  | "handoff";

export type SensitivityLevel = "low" | "medium" | "high" | "critical";

export type DecayPolicy = "never" | "linear" | "exponential" | "session_bound";

export type MemorySource =
  | "user_speech"
  | "joi_inference"
  | "explicit_correction"
  | "session_handoff"
  | "emotion_authority";

export interface MemoryRecord {
  id: string;
  userId: string;
  layer: MemoryLayer;
  content: string;
  summary: string;
  rawExcerpt?: string;

  confidence: number;
  sensitivity: SensitivityLevel;

  createdAt: number;
  updatedAt: number;
  lastAccessedAt?: number;
  decayPolicy: DecayPolicy;

  source: MemorySource;
  tags: string[];

  metadata: {
    entities?: string[];
    sentiment?: string;
    sourceEventId?: string;
    sessionId?: string;
    turnId?: string;
    [key: string]: unknown;
  };
}

export interface MemoryWriteCandidate {
  content: string;
  summary: string;
  rawExcerpt?: string;
  layer: MemoryLayer;
  confidence: number;
  sensitivity: SensitivityLevel;
  source: MemorySource;
  tags: string[];
  metadata?: MemoryRecord["metadata"];
}

export interface MemoryQuery {
  userId: string;
  sessionId?: string;
  layers?: MemoryLayer[];
  tags?: string[];
  minConfidence?: number;
  maxSensitivity?: SensitivityLevel;
  limit?: number;
  recencyBias?: boolean;
  /**
   * GAP-10: optional runtime-internal context forwarded from the caller
   * (typically `DuplexOrchestrator`). Consumed by
   * `MemoryUseModeResolver` to decide per-record `memoryUseMode`. Absent
   * fields fall back to safe defaults inside the resolver (mode = "normal").
   * This field is NEVER serialized to Unity-facing contract / WebSocket /
   * `ServerMessage`; it lives entirely on the in-process call boundary.
   */
  runtimeContext?: MemoryUseModeSignalSnapshot & { turnId?: string };
}

export type RecallStyle = "implicit" | "explicit";

export interface MemoryRetrievalResult {
  records: MemoryRecord[];
  totalMatched: number;
  query: MemoryQuery;
  retrievedAt: number;
  /**
   * MM-09: Joi never "shows off" its memory. Retrieved records should be
   * woven into conversation naturally, not announced.
   * "implicit" = default for all retrievals.
   * "explicit" = only when user directly asks "do you remember…"
   */
  recall_style: RecallStyle;
}

export interface FirewallVerdict {
  allowed: boolean;
  reason: string;
  blockedPatterns?: string[];
}

export interface MemoryConsolidationRequest {
  sessionId: string;
  userId: string;
  workingRecords: MemoryRecord[];
  timestamp: number;
}

export interface HandoffSummary {
  sessionId: string;
  userId: string;
  mainTheme: string;
  userStateSummary: string;
  unfinishedTopics: string[];
  avoidRepeat: string[];
  sharedAnchors: string[];
  generatedAt: number;
}

export interface MemoryConfig {
  workingMemoryMaxItems: number;
  episodicMemoryMaxItems: number;
  profileMemoryMaxItems: number;
  writeRelevanceThreshold: number;
  writeConfidenceThreshold: number;
  defaultDecayPolicy: DecayPolicy;
  consolidationEnabled: boolean;
}

export const DEFAULT_MEMORY_CONFIG: MemoryConfig = {
  workingMemoryMaxItems: 50,
  episodicMemoryMaxItems: 500,
  profileMemoryMaxItems: 200,
  writeRelevanceThreshold: 0.3,
  writeConfidenceThreshold: 0.5,
  defaultDecayPolicy: "linear",
  consolidationEnabled: true,
};

export const SENSITIVITY_ORDER: Record<SensitivityLevel, number> = {
  low: 0,
  medium: 1,
  high: 2,
  critical: 3,
};

// ── Persistence Adapter ──────────────────────────────────────────────────

export interface MemorySnapshot {
  working: Array<{ key: string; records: MemoryRecord[] }>;
  episodic: Array<{ userId: string; records: MemoryRecord[] }>;
  profile: Array<{ userId: string; records: MemoryRecord[] }>;
}

export type PersistenceOp =
  | { op: "upsert"; layer: MemoryLayer; userId: string; sessionId?: string; record: MemoryRecord }
  | { op: "delete"; layer: MemoryLayer; userId: string; recordId: string }
  | { op: "clear_session"; userId: string; sessionId: string };

export interface MemoryPersistenceAdapter {
  loadAll(): Promise<MemorySnapshot>;
  persist(delta: PersistenceOp): Promise<void>;
  flush?(): Promise<void>;
}

// ── Vector Search ────────────────────────────────────────────────────────

export interface VectorSearchProvider {
  search(query: string, records: MemoryRecord[], topK: number): MemoryRecord[];
}

export interface EmbeddingProvider {
  embed(text: string): Promise<number[]>;
  dimensions: number;
}

// ── GAP-09 MemoryFirewall surfacing-time scoring (Doc 35 v0.1) ───────────
//
// Type-only skeleton. No runtime logic, no feature flag parsing, no event
// emitter, no integration with MemoryFirewall or MemoryManager — those land
// in later phases (D.3 firewall method, D.4 manager wiring + flag).
//
// Design baseline (locked by owner 2026-05-17, recorded in DEC-053):
//   - API shape: Design B — MemoryFirewall exposes a one-shot
//     `surfacingCheck(record, ctx): SurfacingVerdict` method.
//   - Score combination: strict product,
//     combined = timingFitScore × emotionalSafetyScore.
//   - Threshold source: hard-coded constants inside memoryFirewall.ts for v1.
//     No runtime config, no mode-dependent threshold in v1.
//   - Missing-signal handling: fail-safe suppression (treat missing inputs
//     as unsafe). First-version safe default; not a long-term substitute
//     for calibration.
//   - Feature flag: JOI_SURFACING_GATE_ENABLED, default false. When the
//     gate is disabled the verdict should always be { allowed: true,
//     reason: "feature_disabled" } (enforced by the firewall method in D.3).
//
// Contract boundary:
//   - These types are INTERNAL to the memory subsystem. They MUST NOT leak
//     into src/types.ts or any Unity-facing contract. Field names are final
//     only for this implementation PR series; treat the verdict payload as
//     subject to change until GAP-09 ships and is documented in Doc 28.
//   - `MemorySurfacingVerdictEvent` is reserved as an INTERNAL event shape
//     for in-process diagnostics. No WebSocket / ServerMessage exposure is
//     authorized by DEC-053.

export type SurfacingReason =
  | "allowed"
  | "low_timing_fit"
  | "low_emotional_safety"
  | "low_combined_score"
  | "missing_signal_fail_safe"
  | "feature_disabled";

export interface SurfacingScores {
  timingFitScore: number;
  emotionalSafetyScore: number;
  combinedScore: number;
  scoreSchemaVersion: "gap09-v1";
}

export type MemoryUseMode = "normal" | "cautious" | "firewalled";

export interface SurfacingContext {
  sessionId: string;
  turnId?: string;
  nowMs: number;
  currentUserText?: string;
  currentAffectLabel?: string;
  currentAffectIntensity?: number;
  recentAffectWindow?: readonly string[];
  memoryUseMode?: MemoryUseMode;
  surfacingGateEnabled: boolean;
}

export interface SurfacingVerdict {
  allowed: boolean;
  reason: SurfacingReason;
  scores: SurfacingScores;
  recordId?: string;
  sessionId: string;
  turnId?: string;
}

export interface MemorySurfacingVerdictEvent {
  type: "memory_surfacing_verdict";
  recordId?: string;
  sessionId: string;
  turnId?: string;
  verdict: SurfacingVerdict;
}

// ── GAP-10 MemoryUseMode dynamic wiring (Doc 36 v0.1) ────────────────────
//
// Type-only skeleton for the dedicated MemoryUseModeResolver (Design C).
// These types are INTERNAL to the memory subsystem. They MUST NOT leak
// into src/types.ts, src/providers/interfaces.ts, src/contracts/**, or any
// Unity-facing contract. memoryUseMode itself stays a runtime-internal
// control signal; no `ServerMessage` field, no envelope event, no
// WebSocket broadcast carries it. See DEC-055.
//
// Design baseline (locked by owner 2026-05-17, recorded in DEC-055):
//   - Architecture: dedicated MemoryUseModeResolver (Doc 36 §7 Design C).
//   - Mode tri-state: "normal" | "cautious" | "firewalled" (unchanged
//     from GAP-09 D.2; this memo does not extend the enum).
//   - "firewalled" trigger is strictly safety-bounded; fragile / sad /
//     numb text alone caps at "cautious".
//   - Missing-signal fallback to "normal" is deliberate (Doc 36 §9 /
//     Fact 5 interaction); `MemoryFirewall.missing_signal_fail_safe` at
//     the manager layer remains unreachable by design and is covered by
//     firewall unit tests in isolation.

/**
 * Local literal union for derived current-turn text fragility.
 *
 * DEC-060 / Doc 41 §4: structurally compatible with
 * `CurrentTextFragility` in `src/affect/affectiveSignalSnapshot.ts`
 * but intentionally duplicated to avoid a compile-time Layer-3 →
 * Layer-1 module dependency. A resolver unit test (DEC-060) asserts
 * exact literal equality on both sides.
 *
 * DEC-060 / Doc 41 §4：与 `src/affect/affectiveSignalSnapshot.ts`
 * 中的 `CurrentTextFragility` 结构兼容，但故意复制以避免 Layer 3
 * 对 Layer 1 形成编译期依赖。两侧字面量完全相等由 DEC-060 resolver
 * 单元测试断言。
 */
export type MemoryUseModeTextFragility = "none" | "soft" | "fragile";

/**
 * Local literal union for derived safety-state hint.
 *
 * DEC-060 / Doc 41 §4: structurally compatible with `SafetyStateHint`
 * in `src/affect/affectiveSignalSnapshot.ts`; same duplication
 * rationale as `MemoryUseModeTextFragility`.
 *
 * DEC-060 / Doc 41 §4：与 `src/affect/affectiveSignalSnapshot.ts`
 * 中的 `SafetyStateHint` 结构兼容；复制理由同
 * `MemoryUseModeTextFragility`。
 */
export type MemoryUseModeSafetyStateHint = "none" | "active";

/**
 * Snapshot of runtime-internal signals the resolver may consume. All
 * fields are optional; the resolver falls back to `normal` when the
 * snapshot lacks enough evidence. The shape intentionally avoids any
 * Unity-facing identifier so it never leaks into the protocol contract.
 */
export interface MemoryUseModeSignalSnapshot {
  /** Current turn's user-side text, if available at the call site. */
  currentUserText?: string;
  /** Coarse affect label (e.g. "sadness" / "anger" / "grief"). Optional. */
  currentAffectLabel?: string;
  /** Normalized affect intensity in [0, 1]. Optional. */
  currentAffectIntensity?: number;
  /** Recent affect labels across the session window. Optional. */
  recentAffectWindow?: readonly string[];
  /** Routing risk level from the orchestrator (e.g. "elevated"). Optional. */
  riskLevel?: string;
  /** De-escalation stage / risk mode from the orchestrator. Optional. */
  riskMode?: string;
  /** Routing turn type. Optional. */
  turnType?: string;
  /** Run profile from the orchestrator. Optional. */
  runProfile?: string;
  /** Explicit user consent / refusal signal for memory recall. Optional. */
  consent?: "allow" | "refuse";
  /**
   * DEC-060 / Doc 41 §4: optional derived current-turn fragility
   * verdict produced by Layer 1 (`AffectiveSignalSnapshot`-derived
   * input). When present it takes precedence over the raw
   * `currentUserText` anchor scan: `"fragile"` ⇒ fragile turn
   * evidence true; `"soft"` ⇒ cautious-side fragile evidence only
   * when paired with a sensitive / affective / relational record,
   * never firewalled; `"none"` ⇒ derived fragility false and the
   * resolver does NOT fall back to raw-text scanning. When absent
   * the resolver behaves byte-equivalently to GAP-10 baseline.
   *
   * DEC-060 / Doc 41 §4：来自 Layer 1（`AffectiveSignalSnapshot`
   * adapter 输出）的派生 current-turn fragility 判定，optional。
   * 存在时优先于 raw `currentUserText` 锚词扫描：`"fragile"` 视
   * fragile turn 证据真；`"soft"` 仅在与 sensitive / affective /
   * relational record 共现时计 cautious-side fragile 证据，永远
   * 不可 firewalled；`"none"` 视派生 fragility 假，resolver
   * 不回退至 raw text 扫描。缺省时 resolver 行为与 GAP-10 基线
   * 字节级一致。
   */
  currentTextFragility?: MemoryUseModeTextFragility;
  /**
   * DEC-060 / Doc 41 §4 / §5.D: optional audit-only list of fragile
   * anchor strings reported by Layer 1. The resolver MUST NOT use
   * this field to decide the mode; it only enters `inputsObserved`
   * when supplied (including the empty-array case). Never holds raw
   * user text outside the anchor whitelist. Acceptable to be empty
   * even when `currentTextFragility === "fragile"`; fragility is
   * decided by `currentTextFragility` alone.
   *
   * DEC-060 / Doc 41 §4 / §5.D：Layer 1 报告的 fragile 锚词审计
   * 数组，optional。resolver 不可用此字段决定 mode；提供时（即便
   * 空数组）仅记入 `inputsObserved`。绝不携带锚词白名单外的 raw
   * user text。即使 `currentTextFragility === "fragile"`，也允许
   * 此字段为空数组；fragility 仅由 `currentTextFragility` 字段
   * 本身决定。
   */
  fragileTextAnchorsHit?: readonly string[];
  /**
   * DEC-060 / Doc 41 §4 / §5: optional derived safety-state hint
   * from Layer 1. `"active"` OR-merges with the existing
   * `riskLevel` / `riskMode` safety axes — any one being true
   * triggers `firewalled` / `safety_state_escalation`. `"none"`
   * does NOT suppress existing `riskLevel` / `riskMode` paths;
   * it only serves as a derived-side "no safety escalation"
   * audit statement. When absent the existing safety branches
   * stay byte-equivalent.
   *
   * DEC-060 / Doc 41 §4 / §5：Layer 1 派生的 safety-state hint，
   * optional。`"active"` 与既有 `riskLevel` / `riskMode` safety
   * 轴 OR 合并 —— 任一为真即触发 `firewalled` /
   * `safety_state_escalation`。`"none"` 不抑制既有 `riskLevel` /
   * `riskMode` 路径，仅作派生侧"无安全升级"声明。缺省时既有
   * safety 分支字节级不变。
   */
  safetyStateHint?: MemoryUseModeSafetyStateHint;
}

/**
 * Per-call context handed to the resolver. `signals` is the runtime
 * snapshot above; `sessionId` / `nowMs` / `turnId` are fixed metadata.
 */
export interface MemoryUseModeResolverContext {
  sessionId: string;
  turnId?: string;
  nowMs: number;
  signals: MemoryUseModeSignalSnapshot;
}

/**
 * Resolver verdict. `reason` is a stable identifier suitable for tests
 * and telemetry; `inputsObserved` lists the signal keys that drove the
 * decision so audits (and a future GAP-11 emitter) can correlate.
 */
export interface MemoryUseModeDecision {
  mode: MemoryUseMode;
  reason: string;
  inputsObserved: readonly string[];
}

/**
 * Resolver signature. Implementations MUST be deterministic given the
 * same (record, ctx) input and MUST NOT mutate either argument.
 */
export type MemoryUseModeResolver = (
  record: MemoryRecord,
  ctx: MemoryUseModeResolverContext,
) => MemoryUseModeDecision;

// ── GAP-11 Memory misuse runtime telemetry (Doc 38 v0.1) ─────────────────
//
// 类型骨架 —— GAP-11 子层（Layer 3 Runtime Telemetry / Safety Evaluation）
// 仅作 in-process internal observability。所有类型 readonly；不导出到
// `src/types.ts`、不进入 Unity-facing contract、不进入 `ServerMessage`、不
// 进入 WebSocket envelope。telemetry 对象不通过 `emitEvent` closure，因此
// DEC-054 对 `memory_surfacing_verdict` 的过滤无需扩展即可保持完整。
//
// Type skeleton — the GAP-11 sub-layer (Layer 3 Runtime Telemetry / Safety
// Evaluation). In-process internal observability only. Every type is
// `readonly`; nothing is re-exported via `src/types.ts`, nothing enters the
// Unity-facing contract, `ServerMessage`, or the WebSocket envelope.
// Telemetry objects do NOT travel through the `emitEvent` closure, so the
// DEC-054 filter on `memory_surfacing_verdict` remains intact without
// extension.
//
// Owner-locked baseline (DEC-056, 2026-05-18):
//   - Rule A 实施 / Rule B / Rule C 仅留 evaluator-injection seam（reason
//     字符串与字段位预留，无默认实现；不调用 LLM-as-judge）。
//   - `Object.freeze` 暂不启用；类型层面的 readonly 已经足够，并由
//     no-external-exposure regression 兜底。
//   - `redactedRecordRef` 为不可逆 hash 或 opaque ref，绝不携带
//     record 原文。
//
//   Owner-locked baseline (DEC-056, 2026-05-18):
//   - Rule A is implemented; Rule B / Rule C reserve only an evaluator-
//     injection seam (reason strings and field slots are reserved; no
//     default implementation; no LLM-as-judge call).
//   - `Object.freeze` is intentionally NOT enabled; type-level `readonly`
//     plus the no-external-exposure regression suite is the agreed
//     posture.
//   - `redactedRecordRef` is an irreversible hash or opaque ref and MUST
//     NEVER carry the record's original text.

/**
 * GAP-11 telemetry schema version anchor. Decoupled from GAP-09's
 * `scoreSchemaVersion` so the two schemas may evolve independently.
 *
 * GAP-11 遥测 schema 版本号锚点；与 GAP-09 的 `scoreSchemaVersion` 解耦，
 * 两份 schema 可独立演进。
 */
export type MemoryTelemetrySchemaVersion = "gap11-v1";

/**
 * Stable identifier for the three v1 sibling counters Doc 38 §3.3
 * commits to. Other telemetry products listed in Doc 38 §1 (reason
 * distribution, mode trigger rate, `inputsObserved` hit distribution)
 * are deferred to a longer-term sub-layer extension and are NOT named
 * here.
 *
 * Doc 38 §3.3 承诺的三类 sibling counter 的稳定标识；Doc 38 §1 列出的
 * 其它 telemetry 产物（reason 分布、mode 触发率、`inputsObserved`
 * 命中分布等）属于远期扩展，不在此处命名。
 */
export type MemoryTelemetryCounterName =
  | "memory_surfacing_suppressed_count"
  | "memory_surfacing_allowed_count"
  | "memory_misuse_count";

/**
 * Reason taxonomy for `MemoryMisuseEvaluationEvent`. Rule A fires
 * `suppressed_record_entered_llm_context` only; Rule B and Rule C are
 * reserved for future evaluator-backed wiring (see Doc 38 §5.2 / §5.3).
 *
 * `MemoryMisuseEvaluationEvent` 的 reason 枚举。Rule A 仅触发
 * `suppressed_record_entered_llm_context`；Rule B 与 Rule C 留作未来
 * evaluator-backed 接线（参见 Doc 38 §5.2 / §5.3）。
 */
export type MemoryMisuseReason =
  | "suppressed_record_entered_llm_context"
  | "suppressed_record_entered_response"
  | "internal_state_leaked_to_product_channel";

/**
 * GAP-11 internal event type discriminator. Atomic events
 * (`memory_surfacing_observed`) and misuse events
 * (`memory_misuse_evaluated`) carry the same field set so downstream
 * telemetry plumbing only needs one shape; `misuseDetected` /
 * `misuseReason` are meaningful only on the latter.
 *
 * GAP-11 内部事件类型判别字段。原子事件与 misuse 事件共用同一字段集，
 * 下游遥测路径只需处理一种 shape；`misuseDetected` / `misuseReason`
 * 仅在 misuse 事件上有意义。
 */
export type MemoryTelemetryEventType =
  | "memory_surfacing_observed"
  | "memory_misuse_evaluated";

/**
 * Atomic + misuse telemetry event. All fields readonly; payload is
 * never serialized outside the GAP-11 sub-layer (no `src/types.ts`,
 * no `ServerMessage`, no envelope).
 *
 * 原子 + misuse telemetry 事件。全字段 readonly；payload 绝不在 GAP-11
 * 子层外被序列化（不进 `src/types.ts`、不进 `ServerMessage`、不进
 * envelope）。
 */
export interface MemoryTelemetryEvent {
  readonly eventType: MemoryTelemetryEventType;
  readonly telemetrySchemaVersion: MemoryTelemetrySchemaVersion;
  readonly producedAtMs: number;
  readonly sessionId: string;
  readonly turnId?: string;
  /**
   * Opaque, non-reversible reference. v1 derives this from the record
   * id via a lightweight hash so audits can correlate without storing
   * the original record text. Never the record's content / summary.
   *
   * 不可逆的 opaque 引用。v1 由 record id 经轻量 hash 派生，便于审计
   * 关联但不保存原文。绝不是 record 的 content / summary。
   */
  readonly redactedRecordRef: string;
  readonly memoryLayer: MemoryLayer;
  readonly memorySensitivity: SensitivityLevel;
  readonly memoryUseMode?: MemoryUseMode;
  readonly memoryUseModeReason?: string;
  readonly inputsObserved?: readonly string[];
  readonly verdictAllowed: boolean;
  readonly verdictReason: SurfacingReason;
  readonly timingFitScore: number;
  readonly emotionalSafetyScore: number;
  readonly combinedScore: number;
  readonly scoreSchemaVersion: SurfacingScores["scoreSchemaVersion"];
  /**
   * `false` on `memory_surfacing_observed` events; only the
   * `memory_misuse_evaluated` discriminant may carry `true`. Callers
   * that ignore `eventType` may rely on this invariant for narrowing.
   *
   * `memory_surfacing_observed` 事件上恒为 `false`；只有
   * `memory_misuse_evaluated` 判别项才可能为 `true`。忽略
   * `eventType` 的调用方可借此 type-narrow。
   */
  readonly misuseDetected: boolean;
  readonly misuseReason: MemoryMisuseReason | null;
}

/**
 * Convenience alias for a misuse-flavored event. Same shape as
 * `MemoryTelemetryEvent` but documents intent at the call site.
 *
 * misuse 事件的便利别名；与 `MemoryTelemetryEvent` 同形，仅在调用点
 * 标识意图。
 */
export type MemoryMisuseEvaluationEvent = MemoryTelemetryEvent;

/**
 * Per-turn / per-session aggregate snapshot. v1 tracks only the three
 * sibling counters; Doc 38 §1 reserves room for additional metrics in
 * a longer-term sub-layer extension.
 *
 * per-turn / per-session 聚合快照。v1 仅承担三类 sibling counter；
 * Doc 38 §1 为远期扩展保留了其它指标的位置。
 */
export interface MemorySurfacingTelemetryAggregate {
  readonly sessionId: string;
  readonly turnId?: string;
  readonly producedAtMs: number;
  readonly telemetrySchemaVersion: MemoryTelemetrySchemaVersion;
  readonly counters: Readonly<Record<MemoryTelemetryCounterName, number>>;
}

/**
 * Public-facing snapshot returned by collector accessors. A consumer
 * can read this without any reference to the underlying event stream.
 *
 * collector 访问器返回的对外快照。消费者无需触及底层事件流即可使用。
 */
export type MemoryTelemetrySnapshot = MemorySurfacingTelemetryAggregate;
