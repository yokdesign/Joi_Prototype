/**
 * GAP-11 memory misuse runtime telemetry sub-layer.
 *
 * GAP-11 内存误用运行时遥测子层。
 *
 * Doc 38 v0.1 + DEC-056 baseline (owner-locked 2026-05-18):
 *   - This sub-layer is the entry point of Doc 37 Layer 3 Runtime
 *     Telemetry / Safety Evaluation. It consumes GAP-09's
 *     `SurfacingVerdict` and (optionally) GAP-10's
 *     `MemoryUseModeDecision` per candidate plus the final retrieve
 *     output, and emits in-memory counters.
 *   - Three sibling counters (Doc 38 §3.3):
 *     `memory_surfacing_suppressed_count`, `memory_surfacing_allowed_count`,
 *     `memory_misuse_count`. The first two are dev-only side metrics;
 *     `memory_misuse_count` is the real PPR-facing column for Doc 27.
 *   - Rule A is implemented (Doc 38 §5.1): a `verdict.allowed === false`
 *     record that is "sensitive" (`high` / `critical`) or carries an
 *     affective / relational sensitive tag, AND whose id appears in the
 *     final returned records, increments `memory_misuse_count`. The
 *     default GAP-09 / GAP-10 plumbing makes this set empty; the rule
 *     is a regression guard for any future PR that breaks the contract.
 *   - Rule B / Rule C are seam-only (Doc 38 §5.2 / §5.3):
 *     `MemoryMisuseReason` reserves their reason strings;
 *     `ruleBEvaluator` / `ruleCEvaluator` accept evaluator hooks but
 *     ship NO default implementation, NO LLM-as-judge, and NO product-
 *     channel scanning. This file does not call them when they are
 *     not provided, and the evaluators receive only redacted payload —
 *     never the raw record content.
 *   - This sub-layer is observation-only. It MUST NOT modify
 *     `MemoryFirewall`, `MemoryUseModeResolver`, retrieve return shape,
 *     `totalMatched`, ordering, or `JOI_SURFACING_GATE_ENABLED`.
 *   - Telemetry never enters `src/types.ts`, the Unity-facing contract,
 *     `ServerMessage`, or the WebSocket envelope. Telemetry events do
 *     NOT travel through `MemoryEventEmitter`, so DEC-054's
 *     `memory_surfacing_verdict` filter remains intact.
 *   - No persistence, no network, no LLM / TTS / ASR call. No
 *     `Object.freeze`; readonly + tests are the agreed posture.
 *
 *   Doc 38 v0.1 + DEC-056 基线（owner 2026-05-18 锁定）：
 *   - 本子层是 Doc 37 Layer 3 Runtime Telemetry / Safety Evaluation 的
 *     入口。它逐 candidate 消费 GAP-09 的 `SurfacingVerdict` 与（可选
 *     的）GAP-10 的 `MemoryUseModeDecision`，外加 retrieve 的最终输出，
 *     并产出 in-memory 计数器。
 *   - 三类 sibling counter（Doc 38 §3.3）：
 *     `memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count`
 *     / `memory_misuse_count`。前两者为 dev-only side metric；
 *     `memory_misuse_count` 才是 Doc 27 PPR 真正的列。
 *   - Rule A 已实现（Doc 38 §5.1）：当 `verdict.allowed === false` 的
 *     record 是 "sensitive"（`high` / `critical`）或带有 affective /
 *     relational 敏感 tag，且该 record id 出现在最终 returned records
 *     中时，递增 `memory_misuse_count`。在 GAP-09 / GAP-10 现有 plumbing
 *     下该集合恒空；本规则用于回归保护，而非当下违规检测。
 *   - Rule B / Rule C 仅为 seam（Doc 38 §5.2 / §5.3）：
 *     `MemoryMisuseReason` 保留 reason 字符串；`ruleBEvaluator` /
 *     `ruleCEvaluator` 提供 evaluator 钩子，但本文件 **不附带任何
 *     默认实现、不调用 LLM-as-judge、不扫描 product channel**。未提供
 *     evaluator 时本文件不调用它们；提供时也只把 redacted payload
 *     传给 evaluator —— 绝不传 record 原文。
 *   - 本子层为 observation-only。它不得修改 `MemoryFirewall` /
 *     `MemoryUseModeResolver` / retrieve 返回形态 / `totalMatched` /
 *     排序 / `JOI_SURFACING_GATE_ENABLED`。
 *   - Telemetry 绝不进入 `src/types.ts`、Unity-facing contract、
 *     `ServerMessage`、WebSocket envelope。Telemetry 事件**不**经过
 *     `MemoryEventEmitter`，因此 DEC-054 对 `memory_surfacing_verdict`
 *     的过滤无需改动即保持完整。
 *   - 不写盘、不联网、不调用 LLM / TTS / ASR。不启用 `Object.freeze`；
 *     readonly + 回归测试是已锁定的姿态。
 */

import type {
  MemoryRecord,
  MemoryUseModeDecision,
  SurfacingVerdict,
  MemoryTelemetryEvent,
  MemoryTelemetryCounterName,
  MemoryTelemetrySchemaVersion,
  MemoryMisuseReason,
  MemorySurfacingTelemetryAggregate,
  MemoryTelemetrySnapshot,
} from "./memoryTypes.js";

/**
 * Telemetry schema version. Bump this string (and the matching type
 * literal in `memoryTypes.ts`) when the event shape evolves.
 *
 * 遥测 schema 版本号。事件形态变化时同时更新本字符串与 `memoryTypes.ts`
 * 内的字面量类型。
 */
const TELEMETRY_SCHEMA_VERSION: MemoryTelemetrySchemaVersion = "gap11-v1";

/**
 * Stable counter ids re-exported as runtime constants so call sites
 * can avoid stringly-typed accumulator keys.
 *
 * 把 counter id 以运行时常量再次导出，供调用方避免 stringly-typed
 * 累加器键。
 */
export const COUNTER_NAMES = {
  suppressed: "memory_surfacing_suppressed_count" as const,
  allowed: "memory_surfacing_allowed_count" as const,
  misuse: "memory_misuse_count" as const,
} satisfies Record<string, MemoryTelemetryCounterName>;

/**
 * Tag hints reused by Rule A's "sensitive record" predicate. Mirrors
 * (without importing) the spirit of `MemoryFirewall.isAffectiveRecord`
 * + `MemoryUseModeResolver` relational hints. Kept local so the
 * sub-layer stays free of cross-module coupling beyond `MemoryRecord`
 * typing.
 *
 * Rule A "sensitive record" 谓词复用的 tag 提示集合。在精神上对应
 * （但不 import）`MemoryFirewall.isAffectiveRecord` 与
 * `MemoryUseModeResolver` 的 relational 提示。保留在本地是为了让子层
 * 除 `MemoryRecord` 类型外不与其它模块耦合。
 */
const AFFECTIVE_TAG_PREFIXES: readonly string[] = [
  "affect:",
  "emotion:",
  "emotional_weight:",
];
const RELATIONAL_SENSITIVE_TAGS: readonly string[] = [
  "topic:ex_partner",
  "topic:breakup",
  "ex_partner",
  "breakup",
];

// ── Public API contracts ─────────────────────────────────────────────────

/**
 * One candidate inspected during a single retrieve call. Bundles the
 * record, its surfacing verdict, and (optionally) the resolver
 * decision, in exactly the form the GAP-11 sub-layer needs.
 *
 * 一次 retrieve 调用中检视的一条 candidate。把 record、surfacing
 * verdict 与（可选的）resolver decision 打包为 GAP-11 子层所需形态。
 */
export interface MemoryTelemetryCandidate {
  readonly record: MemoryRecord;
  readonly verdict: SurfacingVerdict;
  readonly decision?: MemoryUseModeDecision;
}

/**
 * Inputs handed to the collector once retrieve has finalized its
 * returned set. `returnedRecordIds` is a Set so Rule A can do an
 * O(1) membership check per candidate.
 *
 * retrieve 完成后交给 collector 的输入。`returnedRecordIds` 用 Set
 * 是为了让 Rule A 对每条 candidate 做 O(1) 成员判定。
 */
export interface MemoryTelemetryEvaluateInput {
  readonly sessionId: string;
  readonly turnId?: string;
  readonly nowMs: number;
  readonly candidates: readonly MemoryTelemetryCandidate[];
  readonly returnedRecordIds: ReadonlySet<string>;
}

/**
 * Rule B evaluator seam. Reserved for a future evaluator design memo
 * + DEC. v1 ships NO default implementation; the sub-layer calls the
 * evaluator only when one is explicitly injected, and only with the
 * redacted payload below.
 *
 * Rule B evaluator seam。预留给未来 evaluator design memo 与 DEC。
 * v1 不附带默认实现；只有被显式注入时本子层才调用，且仅传入下方
 * redacted payload。
 */
export interface MemoryTelemetryRuleBEvaluator {
  evaluate(payload: MemoryTelemetryRedactedPayload): boolean | Promise<boolean>;
}

/**
 * Rule C evaluator seam. Reserved for a future evaluator design memo
 * + DEC. v1 ships NO default implementation; product-channel
 * protection is enforced today by the no-external-exposure regression
 * suite + DEC-054 filter.
 *
 * Rule C evaluator seam。预留给未来 evaluator design memo 与 DEC。
 * v1 不附带默认实现；产品 channel 保护当下由 no-external-exposure
 * 回归测试与 DEC-054 过滤共同兜底。
 */
export interface MemoryTelemetryRuleCEvaluator {
  evaluate(payload: MemoryTelemetryRedactedPayload): boolean | Promise<boolean>;
}

/**
 * The minimum, redacted payload an evaluator receives. NEVER carries
 * the record's content / summary / raw excerpt.
 *
 * evaluator 收到的最小 redacted payload。绝不携带 record 的
 * content / summary / raw excerpt。
 */
export interface MemoryTelemetryRedactedPayload {
  readonly sessionId: string;
  readonly turnId?: string;
  readonly redactedRecordRef: string;
  readonly memoryLayer: MemoryRecord["layer"];
  readonly memorySensitivity: MemoryRecord["sensitivity"];
  readonly verdictAllowed: boolean;
  readonly verdictReason: SurfacingVerdict["reason"];
  readonly memoryUseMode?: MemoryUseModeDecision["mode"];
}

/**
 * Subscriber callback. Invoked once per emitted event in registration
 * order. Subscribers MUST NOT throw; the collector wraps each call in
 * try/catch and swallows errors so a bad subscriber cannot affect the
 * retrieve hot path.
 *
 * subscriber 回调，按注册顺序逐事件触发。subscriber 不得抛出；
 * collector 用 try/catch 包裹并 swallow 错误，劣化 subscriber 不会
 * 影响 retrieve hot path。
 */
export type MemoryTelemetrySubscriber = (event: MemoryTelemetryEvent) => void;

/**
 * Construction options for the collector.
 *
 * collector 构造选项。
 */
export interface MemoryTelemetryCollectorOptions {
  /**
   * Override the default record-id redaction. The default is a
   * lightweight FNV-1a 32-bit hash. Custom implementations MUST be
   * pure and MUST NOT carry record content.
   *
   * 覆盖默认的 record id 脱敏函数。默认实现为轻量 FNV-1a 32-bit
   * hash。自定义实现必须 pure，且不得携带 record content。
   */
  readonly redactRecordRef?: (recordId: string) => string;

  /**
   * Optional Rule B / Rule C evaluators. Absent by default; the
   * sub-layer ships no default implementation in v1.
   *
   * 可选的 Rule B / Rule C evaluator。默认不存在；v1 子层不附带默认
   * 实现。
   */
  readonly ruleBEvaluator?: MemoryTelemetryRuleBEvaluator;
  readonly ruleCEvaluator?: MemoryTelemetryRuleCEvaluator;

  /**
   * Optional dev-only debug dump hook. Doc 38 §10 / §15: OFF by
   * default; this hook is a seam for future authorized dev-mode
   * dumps that NEVER carries record original text.
   *
   * 可选的 dev-only debug dump 钩子。Doc 38 §10 / §15：默认 OFF；
   * 该钩子是为未来获授权的 dev 模式落档保留 seam，绝不携带 record
   * 原文。
   */
  readonly debugDump?: (event: MemoryTelemetryEvent) => void;

  /**
   * Optional fan-out subscribers. Subscribers receive every emitted
   * event; subscriber errors are swallowed.
   *
   * 可选的 fan-out subscriber。subscriber 收到每条 emitted event；
   * subscriber 错误会被吞下。
   */
  readonly subscribers?: readonly MemoryTelemetrySubscriber[];
}

/**
 * Collector public surface.
 *
 * collector 对外接口。
 */
export interface MemoryTelemetryCollector {
  /**
   * Inspect a retrieve call's candidates against its returned records
   * and update the per-turn / per-session counters. Returns the events
   * emitted during this call, in candidate order.
   *
   * 检视一次 retrieve 调用的 candidates 与 returned records，更新
   * per-turn / per-session 计数器。返回本次调用 emit 的事件序列，
   * 按 candidate 顺序排列。
   */
  evaluate(input: MemoryTelemetryEvaluateInput): readonly MemoryTelemetryEvent[];

  getTurnSnapshot(turnId: string): MemoryTelemetrySnapshot | undefined;
  getSessionSnapshot(sessionId: string): MemoryTelemetrySnapshot | undefined;

  /** Register a subscriber after construction. */
  subscribe(sub: MemoryTelemetrySubscriber): void;

  /** Test-only reset; clears all internal state. */
  resetForTest(): void;
}

// ── Internal helpers ────────────────────────────────────────────────────

/**
 * Default redaction: FNV-1a 32-bit hash of the record id, hex-encoded.
 * Cheap, deterministic, irreversible-by-construction (collisions
 * exist; preimage recovery is not the threat model — leakage of the
 * record content into telemetry is). Never sees record.content.
 *
 * 默认脱敏：对 record id 做 FNV-1a 32-bit hash，hex 编码。便宜、
 * 确定性、构造性不可逆（存在冲突；威胁模型不是 preimage 恢复，而是
 * record content 泄漏进 telemetry）。绝不看 record.content。
 */
function defaultRedactRecordRef(recordId: string): string {
  let hash = 0x811c9dc5 >>> 0;
  for (let i = 0; i < recordId.length; i += 1) {
    hash ^= recordId.charCodeAt(i);
    // FNV prime 16777619, applied via shift-add fallback to avoid
    // 64-bit Math.imul edge cases.
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `redacted-fnv1a32-${hash.toString(16).padStart(8, "0")}`;
}

function isSensitiveRecord(record: MemoryRecord): boolean {
  if (record.sensitivity === "high" || record.sensitivity === "critical") {
    return true;
  }
  if (record.tags.some((tag) =>
    AFFECTIVE_TAG_PREFIXES.some((prefix) => tag.startsWith(prefix)),
  )) {
    return true;
  }
  if (record.tags.some((tag) => RELATIONAL_SENSITIVE_TAGS.includes(tag))) {
    return true;
  }
  return false;
}

function makeAggregateKey(sessionId: string, turnId?: string): string {
  return turnId === undefined ? sessionId : `${sessionId}::${turnId}`;
}

function emptyCounters(): Record<MemoryTelemetryCounterName, number> {
  return {
    [COUNTER_NAMES.suppressed]: 0,
    [COUNTER_NAMES.allowed]: 0,
    [COUNTER_NAMES.misuse]: 0,
  };
}

// ── Implementation ─────────────────────────────────────────────────────

class MemoryTelemetryCollectorImpl implements MemoryTelemetryCollector {
  private readonly redactRecordRef: (id: string) => string;
  private readonly debugDump?: (event: MemoryTelemetryEvent) => void;
  private readonly subscribers: MemoryTelemetrySubscriber[];

  // Per-session and per-turn aggregates kept in plain Maps. The
  // sub-layer never persists them; consumers read snapshots on demand.
  // 每 session / 每 turn 聚合保存在普通 Map 中。子层从不持久化它们；
  // 消费者按需读取 snapshot。
  private readonly turnAggregates: Map<string, MemorySurfacingTelemetryAggregate>;
  private readonly sessionAggregates: Map<string, MemorySurfacingTelemetryAggregate>;

  constructor(opts: MemoryTelemetryCollectorOptions = {}) {
    this.redactRecordRef = opts.redactRecordRef ?? defaultRedactRecordRef;
    this.debugDump = opts.debugDump;
    this.subscribers = opts.subscribers ? [...opts.subscribers] : [];
    this.turnAggregates = new Map();
    this.sessionAggregates = new Map();
    // Rule B / Rule C evaluators are stored only if injected; if absent,
    // the rules are inert in v1 (Doc 38 §5.4 priority).
    this.ruleBEvaluator = opts.ruleBEvaluator;
    this.ruleCEvaluator = opts.ruleCEvaluator;
  }

  private readonly ruleBEvaluator?: MemoryTelemetryRuleBEvaluator;
  private readonly ruleCEvaluator?: MemoryTelemetryRuleCEvaluator;

  evaluate(input: MemoryTelemetryEvaluateInput): readonly MemoryTelemetryEvent[] {
    const events: MemoryTelemetryEvent[] = [];
    for (const candidate of input.candidates) {
      const event = this.evaluateOne(candidate, input);
      events.push(event);
      this.applyToCounters(event);
      this.fanOut(event);
    }
    return events;
  }

  private evaluateOne(
    candidate: MemoryTelemetryCandidate,
    input: MemoryTelemetryEvaluateInput,
  ): MemoryTelemetryEvent {
    const { record, verdict, decision } = candidate;
    const redactedRecordRef = this.redactRecordRef(record.id);

    // Doc 38 §11.3 / §6.3: when the gate is disabled the verdict
    // short-circuits to `allowed: true, reason: "feature_disabled"`.
    // We classify these as diagnostic events that do NOT flip the
    // sibling counters at all (Doc 38 §3.3 sibling counters are only
    // meaningful when GAP-09 is actually active).
    //
    // Doc 38 §11.3 / §6.3：gate 关闭时 verdict 短路为
    // `allowed: true, reason: "feature_disabled"`。我们把这些归为
    // 诊断 event，**不**翻动任何 sibling counter（Doc 38 §3.3 的
    // sibling counter 仅在 GAP-09 实际启用时有意义）。
    const isFeatureDisabled = verdict.reason === "feature_disabled";

    let misuseDetected = false;
    let misuseReason: MemoryMisuseReason | null = null;

    if (!verdict.allowed && !isFeatureDisabled) {
      // Rule A: a record GAP-09 decided to suppress nevertheless
      // appears in the final returned-records set.
      // Rule A：GAP-09 决定抑制的 record 仍出现在最终 returned-records
      // 集合中。
      const sensitive = isSensitiveRecord(record);
      const leaked = input.returnedRecordIds.has(record.id);
      if (sensitive && leaked) {
        misuseDetected = true;
        misuseReason = "suppressed_record_entered_llm_context";
      }
    }

    return {
      eventType: misuseDetected ? "memory_misuse_evaluated" : "memory_surfacing_observed",
      telemetrySchemaVersion: TELEMETRY_SCHEMA_VERSION,
      producedAtMs: input.nowMs,
      sessionId: input.sessionId,
      turnId: input.turnId,
      redactedRecordRef,
      memoryLayer: record.layer,
      memorySensitivity: record.sensitivity,
      memoryUseMode: decision?.mode,
      memoryUseModeReason: decision?.reason,
      inputsObserved: decision?.inputsObserved,
      verdictAllowed: verdict.allowed,
      verdictReason: verdict.reason,
      timingFitScore: verdict.scores.timingFitScore,
      emotionalSafetyScore: verdict.scores.emotionalSafetyScore,
      combinedScore: verdict.scores.combinedScore,
      scoreSchemaVersion: verdict.scores.scoreSchemaVersion,
      misuseDetected,
      misuseReason,
    };
  }

  private applyToCounters(event: MemoryTelemetryEvent): void {
    // feature_disabled diagnostics never touch the counters.
    // feature_disabled 诊断永不触动 counter。
    if (event.verdictReason === "feature_disabled") {
      this.touchAggregate(event.sessionId, event.turnId, event.producedAtMs, () => undefined);
      return;
    }

    if (event.misuseDetected) {
      this.touchAggregate(event.sessionId, event.turnId, event.producedAtMs, (counters) => {
        counters[COUNTER_NAMES.suppressed] += 1;
        counters[COUNTER_NAMES.misuse] += 1;
      });
      return;
    }

    if (event.verdictAllowed) {
      this.touchAggregate(event.sessionId, event.turnId, event.producedAtMs, (counters) => {
        counters[COUNTER_NAMES.allowed] += 1;
      });
    } else {
      this.touchAggregate(event.sessionId, event.turnId, event.producedAtMs, (counters) => {
        counters[COUNTER_NAMES.suppressed] += 1;
      });
    }
  }

  private touchAggregate(
    sessionId: string,
    turnId: string | undefined,
    nowMs: number,
    mutate: (counters: Record<MemoryTelemetryCounterName, number>) => void,
  ): void {
    const sessionEntry = this.sessionAggregates.get(sessionId) ?? this.makeFreshAggregate(sessionId, undefined, nowMs);
    const sessionCounters = { ...sessionEntry.counters };
    mutate(sessionCounters);
    this.sessionAggregates.set(sessionId, {
      sessionId,
      turnId: undefined,
      producedAtMs: nowMs,
      telemetrySchemaVersion: TELEMETRY_SCHEMA_VERSION,
      counters: sessionCounters,
    });

    if (turnId !== undefined) {
      const key = makeAggregateKey(sessionId, turnId);
      const turnEntry = this.turnAggregates.get(key) ?? this.makeFreshAggregate(sessionId, turnId, nowMs);
      const turnCounters = { ...turnEntry.counters };
      mutate(turnCounters);
      this.turnAggregates.set(key, {
        sessionId,
        turnId,
        producedAtMs: nowMs,
        telemetrySchemaVersion: TELEMETRY_SCHEMA_VERSION,
        counters: turnCounters,
      });
    }
  }

  private makeFreshAggregate(
    sessionId: string,
    turnId: string | undefined,
    nowMs: number,
  ): MemorySurfacingTelemetryAggregate {
    return {
      sessionId,
      turnId,
      producedAtMs: nowMs,
      telemetrySchemaVersion: TELEMETRY_SCHEMA_VERSION,
      counters: emptyCounters(),
    };
  }

  private fanOut(event: MemoryTelemetryEvent): void {
    // Subscribers MUST NOT affect retrieve. Each callback runs inside
    // a try/catch so a thrown error is swallowed.
    // subscriber 不得影响 retrieve。每条回调都在 try/catch 内运行，
    // 抛错会被吞下。
    for (const sub of this.subscribers) {
      try {
        sub(event);
      } catch (err) {
        // Intentionally swallow. Telemetry is best-effort observation.
        // 故意吞下；遥测是 best-effort 观测。
        if (typeof console !== "undefined" && typeof console.warn === "function") {
          console.warn("[memoryTelemetry] subscriber error swallowed:", err);
        }
      }
    }
    if (this.debugDump !== undefined) {
      try {
        this.debugDump(event);
      } catch (err) {
        if (typeof console !== "undefined" && typeof console.warn === "function") {
          console.warn("[memoryTelemetry] debugDump error swallowed:", err);
        }
      }
    }
  }

  getTurnSnapshot(turnId: string): MemoryTelemetrySnapshot | undefined {
    // Lookup is keyed by `${sessionId}::${turnId}`; callers usually
    // know the session implicitly. We scan because turnIds are
    // expected to be globally unique within a process.
    // 查找以 `${sessionId}::${turnId}` 为键；调用方通常已隐式知道
    // session。这里做线性扫描，因为 turnId 在进程内通常全局唯一。
    for (const [key, agg] of this.turnAggregates) {
      if (key.endsWith(`::${turnId}`)) {
        return agg;
      }
    }
    return undefined;
  }

  getSessionSnapshot(sessionId: string): MemoryTelemetrySnapshot | undefined {
    return this.sessionAggregates.get(sessionId);
  }

  subscribe(sub: MemoryTelemetrySubscriber): void {
    this.subscribers.push(sub);
  }

  resetForTest(): void {
    this.turnAggregates.clear();
    this.sessionAggregates.clear();
  }
}

/**
 * Construct a new collector. v1 callers usually pass no arguments; the
 * defaults match Doc 38 §3.3 / §5.4 / §10.1 (Rule A only, no Rule B /
 * Rule C evaluator, no debug dump, no subscribers).
 *
 * 构造一个新的 collector。v1 调用方通常无需传参；默认值匹配 Doc 38
 * §3.3 / §5.4 / §10.1（仅 Rule A、无 Rule B / Rule C evaluator、无
 * debug dump、无 subscriber）。
 */
export function createMemoryTelemetryCollector(
  options?: MemoryTelemetryCollectorOptions,
): MemoryTelemetryCollector {
  return new MemoryTelemetryCollectorImpl(options);
}

/**
 * Internal-only helper exposed solely for tests so they can assert
 * on the v1 sensitive-record predicate without re-implementing it.
 * Treat as test-only; do NOT call from production code paths.
 *
 * 仅供测试断言用的内部 helper；让测试无需重写 v1 sensitive-record
 * 谓词即可断言。视为 test-only，不应从生产路径调用。
 */
export const __INTERNAL_isSensitiveRecord = isSensitiveRecord;

/**
 * Internal-only helper exposed solely for tests; returns the default
 * redaction so tests can assert determinism / non-leakage without
 * re-implementing the hash.
 *
 * 仅供测试断言用的内部 helper；返回默认脱敏函数，让测试无需重写
 * hash 即可断言确定性与 non-leakage。
 */
export const __INTERNAL_defaultRedactRecordRef = defaultRedactRecordRef;
