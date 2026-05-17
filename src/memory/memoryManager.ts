/**
 * Memory Manager — unified entry point for Joi's memory subsystem.
 *
 * Orchestrates Working / Episodic / Profile memory layers with:
 * - Write-side: firewall filtering + relevance/confidence thresholds
 * - Read-side: recency-biased retrieval across layers
 * - Consolidation: async promotion from working -> episodic/profile
 * - Handoff summary generation for cross-session continuity
 *
 * 10_Memory_Architecture §6, §8, §9, §10, §11
 */

import type {
  MemoryRecord,
  MemoryWriteCandidate,
  MemoryQuery,
  MemoryRetrievalResult,
  MemoryConfig,
  MemoryConsolidationRequest,
  HandoffSummary,
  FirewallVerdict,
  MemoryLayer,
  MemoryPersistenceAdapter,
  SurfacingContext,
  SurfacingVerdict,
  MemorySurfacingVerdictEvent,
  MemoryUseModeDecision,
  MemoryUseModeResolver,
  MemoryUseModeResolverContext,
  MemoryUseModeSignalSnapshot,
} from "./memoryTypes.js";
import { DEFAULT_MEMORY_CONFIG } from "./memoryTypes.js";
import { WorkingMemory } from "./workingMemory.js";
import { EpisodicMemory } from "./episodicMemory.js";
import { ProfileMemory } from "./profileMemory.js";
import { MemoryFirewall } from "./memoryFirewall.js";
import type { VectorSearchProvider } from "./memoryTypes.js";
import { resolveMemoryUseMode as defaultResolveMemoryUseMode } from "./memoryUseModeResolver.js";
import {
  createMemoryTelemetryCollector,
  type MemoryTelemetryCollector,
  type MemoryTelemetryCandidate,
} from "./memoryTelemetry.js";

export type MemoryEventEmitter = (
  sessionId: string,
  eventName:
    | "memory_written"
    | "memory_blocked"
    | "memory_consolidated"
    | "memory_handoff"
    | "memory_correction"
    // Internal observability events for hydrate path (Doc 33 §3.4).
    // Emitted only to the in-process MemoryEventEmitter; NOT forwarded to
    // Unity / WebSocket / src/types.ts contract. sessionId for these events
    // is the constant "__hydrate__" since hydrate is a server-startup
    // operation, not bound to any user session.
    | "memory_hydrate_complete"
    | "memory_hydrate_skipped"
    | "memory_hydrate_failed"
    // Internal observability event for surfacing-time scoring (Doc 35 v0.1,
    // GAP-09 phase D.4). Emitted from MemoryManager.retrieve once per
    // candidate record after MemoryFirewall.surfacingCheck is invoked. The
    // event is intentionally NOT added to src/types.ts EnvelopeEventName /
    // ServerMessage; payload carries the full SurfacingVerdict for in-process
    // diagnostics only. The verdict envelope shape follows
    // MemorySurfacingVerdictEvent in memoryTypes.ts (D.2).
    | "memory_surfacing_verdict",
  payload: Record<string, unknown>
) => void;

/**
 * Env var name controlling the GAP-09 surfacing gate. Defaults to disabled.
 * Anything other than the literal string "true" leaves the gate off so that
 * production retrieve behavior remains identical to the pre-GAP-09 world.
 * Parsed per retrieve call (not cached) so D.5 tests can toggle the flag at
 * runtime without reconstructing the manager.
 */
const SURFACING_GATE_ENV_VAR = "JOI_SURFACING_GATE_ENABLED";

/**
 * Sentinel sessionId used when retrieve() is invoked without a query-level
 * sessionId. Mirrors HYDRATE_EVENT_SESSION_ID. Keeps the surfacing verdict
 * event payload type-safe (SurfacingContext.sessionId is required) without
 * leaking an empty string into downstream consumers.
 */
const SURFACING_GATE_SESSION_FALLBACK = "__retrieve__";

/**
 * Result of `MemoryManager.hydrate()` (Doc 33 §3.2).
 *
 * `working` / `episodic` / `profile` are counts of records restored into
 * each layer. `skipped` is non-zero only when no adapter is configured
 * (returns 0/0/0/0 with no work performed).
 */
export interface HydrateResult {
  working: number;
  episodic: number;
  profile: number;
  skipped: number;
}

/**
 * Internal session id for hydrate-related observability events.
 * Hydrate is a startup operation, not bound to any user session.
 */
const HYDRATE_EVENT_SESSION_ID = "__hydrate__";

export class MemoryManager {
  private readonly working: WorkingMemory;
  private readonly episodic: EpisodicMemory;
  private readonly profile: ProfileMemory;
  private readonly firewall: MemoryFirewall;
  private readonly config: MemoryConfig;
  private readonly emitEvent: MemoryEventEmitter;
  private readonly adapter: MemoryPersistenceAdapter | null;
  // TODO(Phase-2): Inject real VectorSearchProvider for semantic memory retrieval
  private vectorSearch: VectorSearchProvider | null = null;

  /**
   * GAP-10: per-record memoryUseMode resolver. Injected via constructor
   * for testability; defaults to the built-in `resolveMemoryUseMode`
   * from `memoryUseModeResolver.ts`. The resolver decision is consumed
   * by `applySurfacingGate` to build a per-record `SurfacingContext`.
   *
   * DEC-055 boundary: the resolver runs entirely in-process. Its inputs
   * are drawn from `query.runtimeContext` (forwarded by the caller, e.g.
   * `DuplexOrchestrator`) plus per-record fields. Outputs never leave
   * the in-process call boundary.
   */
  private readonly resolveMemoryUseMode: MemoryUseModeResolver;

  /**
   * GAP-11: in-memory telemetry collector. Observation-only sub-layer
   * (Doc 38 v0.1, DEC-056). Attached directly to the manager so events
   * never travel through the `MemoryEventEmitter` closure — DEC-054's
   * filter on `memory_surfacing_verdict` therefore stays intact, and
   * GAP-11 produces zero new envelope events. Tests inject a custom
   * collector via the constructor; production callers omit it and use
   * the default created here.
   *
   * GAP-11：in-memory telemetry collector。observation-only 子层
   * （Doc 38 v0.1 / DEC-056）。直接挂在 manager 上，事件**不**经过
   * `MemoryEventEmitter` closure —— DEC-054 对
   * `memory_surfacing_verdict` 的过滤因此保持完整，GAP-11 产出
   * **零**新增 envelope event。测试可通过构造函数注入自定义 collector；
   * 生产调用方省略该参数即可使用此处创建的默认实例。
   */
  private readonly telemetry: MemoryTelemetryCollector;

  /**
   * Hydrate guard (Doc 33 §3.2). Once `hydrate()` runs (success, skip, or
   * fail), this flag flips to true and subsequent `hydrate()` calls become
   * no-ops that emit `memory_hydrate_skipped` with reason `"already_hydrated"`.
   *
   * Note: hydrate failure also flips the flag — we don't retry implicitly.
   * Callers can react to the `memory_hydrate_failed` event if they want to
   * abort startup, but a second `hydrate()` won't re-attempt loadAll.
   */
  private hydrated = false;

  constructor(
    emitEvent: MemoryEventEmitter,
    config: Partial<MemoryConfig> = {},
    adapter?: MemoryPersistenceAdapter,
    /**
     * GAP-10: optional resolver override. Tests may inject a stub to
     * force a specific mode without recreating the runtime context.
     * Production callers should omit this argument so the default
     * `resolveMemoryUseMode` (Doc 36 Design C) is used.
     */
    resolver?: MemoryUseModeResolver,
    /**
     * GAP-11 (Doc 38 / DEC-056): optional telemetry collector override.
     * Tests inject custom collectors to assert on emitted events and
     * counter aggregates without re-implementing the sub-layer.
     * Production callers should omit this argument so the manager owns
     * a fresh default collector (no subscribers, no debug dump, no
     * Rule B / Rule C evaluator — exactly Doc 38 §5.4 / §10.1 v1
     * scope).
     *
     * GAP-11（Doc 38 / DEC-056）：可选 telemetry collector 覆盖。
     * 测试用自定义 collector 断言事件与计数聚合，无需重写子层逻辑。
     * 生产调用方省略该参数即可由 manager 自持一个默认 collector
     * （无 subscriber、无 debug dump、无 Rule B / Rule C evaluator
     * —— 恰好为 Doc 38 §5.4 / §10.1 的 v1 scope）。
     */
    telemetry?: MemoryTelemetryCollector,
  ) {
    this.config = { ...DEFAULT_MEMORY_CONFIG, ...config };
    this.emitEvent = emitEvent;
    this.adapter = adapter ?? null;
    this.working = new WorkingMemory(this.config);
    this.episodic = new EpisodicMemory(this.config);
    this.profile = new ProfileMemory(this.config);
    this.firewall = new MemoryFirewall();
    this.resolveMemoryUseMode = resolver ?? defaultResolveMemoryUseMode;
    this.telemetry = telemetry ?? createMemoryTelemetryCollector();
  }

  writeWorking(
    userId: string,
    sessionId: string,
    candidate: MemoryWriteCandidate
  ): { record: MemoryRecord | null; firewallVerdict: FirewallVerdict } {
    const overridden = { ...candidate, layer: "working" as MemoryLayer };
    const verdict = this.firewall.check(overridden);

    // S1 fix: working layer now respects firewall for affective content
    if (!verdict.allowed) {
      this.emitEvent(sessionId, "memory_blocked", {
        layer: "working",
        userId,
        reason: verdict.reason,
        blockedPatterns: verdict.blockedPatterns,
        timestamp_ms: Date.now(),
      });
      return { record: null, firewallVerdict: verdict };
    }

    const record = this.working.write(userId, sessionId, overridden);

    this.persistAsync({ op: "upsert", layer: "working", userId, sessionId, record });

    this.emitEvent(sessionId, "memory_written", {
      layer: "working",
      recordId: record.id,
      userId,
      timestamp_ms: Date.now(),
    });

    return { record, firewallVerdict: verdict };
  }

  writeEpisodic(
    userId: string,
    sessionId: string,
    candidate: MemoryWriteCandidate
  ): { record: MemoryRecord | null; firewallVerdict: FirewallVerdict } {
    // §10 §12: Affective content uses its own confidence rules (firewall enforces ≤ 0.5),
    // so it bypasses the generic writeConfidenceThreshold.
    const isAffective = candidate.source === "emotion_authority" ||
      candidate.tags?.some(t => t.startsWith("emotion:") || t.startsWith("affect:"));

    if (!isAffective && candidate.confidence < this.config.writeConfidenceThreshold) {
      return {
        record: null,
        firewallVerdict: {
          allowed: false,
          reason: `confidence ${candidate.confidence} below threshold ${this.config.writeConfidenceThreshold}`,
        },
      };
    }

    const overridden = { ...candidate, layer: "episodic" as MemoryLayer };
    const verdict = this.firewall.check(overridden);
    if (!verdict.allowed) {
      this.emitEvent(sessionId, "memory_blocked", {
        layer: "episodic",
        userId,
        reason: verdict.reason,
        blockedPatterns: verdict.blockedPatterns,
        timestamp_ms: Date.now(),
      });
      return { record: null, firewallVerdict: verdict };
    }

    const record = this.episodic.write(userId, overridden);

    this.persistAsync({ op: "upsert", layer: "episodic", userId, sessionId, record });

    this.emitEvent(sessionId, "memory_written", {
      layer: "episodic",
      recordId: record.id,
      userId,
      timestamp_ms: Date.now(),
    });

    return { record, firewallVerdict: verdict };
  }

  writeProfile(
    userId: string,
    sessionId: string,
    candidate: MemoryWriteCandidate
  ): { record: MemoryRecord | null; firewallVerdict: FirewallVerdict } {
    if (candidate.confidence < this.config.writeConfidenceThreshold) {
      return {
        record: null,
        firewallVerdict: {
          allowed: false,
          reason: `confidence ${candidate.confidence} below threshold ${this.config.writeConfidenceThreshold}`,
        },
      };
    }

    const overridden = { ...candidate, layer: "profile" as MemoryLayer };
    const verdict = this.firewall.check(overridden);
    if (!verdict.allowed) {
      this.emitEvent(sessionId, "memory_blocked", {
        layer: "profile",
        userId,
        reason: verdict.reason,
        blockedPatterns: verdict.blockedPatterns,
        timestamp_ms: Date.now(),
      });
      return { record: null, firewallVerdict: verdict };
    }

    const record = this.profile.write(userId, overridden);

    this.persistAsync({ op: "upsert", layer: "profile", userId, sessionId, record });

    this.emitEvent(sessionId, "memory_written", {
      layer: "profile",
      recordId: record.id,
      userId,
      timestamp_ms: Date.now(),
    });

    return { record, firewallVerdict: verdict };
  }

  setVectorSearch(provider: VectorSearchProvider): void {
    this.vectorSearch = provider;
  }

  retrieve(query: MemoryQuery, options?: { useVectorSearch?: boolean; queryText?: string }): MemoryRetrievalResult {
    const layers = query.layers ?? ["working", "episodic", "profile"];
    const allRecords: MemoryRecord[] = [];

    // GAP-10 narrow fix: capture each record's `lastAccessedAt` BEFORE
    // each layer's `retrieve` overwrites it with `Date.now()`. The layer
    // mutation is necessary for the layer's own recency bookkeeping, but
    // it fooled GAP-09's `MemoryFirewall.scoreTimingFitInternal` (which
    // penalizes records accessed within the last 5 seconds): every
    // retrieve looked like a "just-revisited" event. We snapshot via the
    // layers' non-mutating `getAll(...)` accessors so the surfacing gate
    // can score against pre-access timestamps. Map values are primitives
    // (captured by value); the later layer-side mutation does not affect
    // the snapshot. The fix is local to MemoryManager — workingMemory /
    // episodicMemory / profileMemory remain unchanged.
    const preAccessMap = new Map<string, number | undefined>();
    if (layers.includes("working") && query.sessionId) {
      for (const r of this.working.getAll(query.userId, query.sessionId)) {
        preAccessMap.set(r.id, r.lastAccessedAt);
      }
    }
    if (layers.includes("episodic")) {
      for (const r of this.episodic.getAll(query.userId)) {
        preAccessMap.set(r.id, r.lastAccessedAt);
      }
    }
    if (layers.includes("profile")) {
      for (const r of this.profile.getAll(query.userId)) {
        preAccessMap.set(r.id, r.lastAccessedAt);
      }
    }

    if (layers.includes("working") && query.sessionId) {
      const result = this.working.retrieve(query);
      allRecords.push(...result.records);
    }

    if (layers.includes("episodic")) {
      const result = this.episodic.retrieve(query);
      allRecords.push(...result.records);
    }

    if (layers.includes("profile")) {
      const result = this.profile.retrieve(query);
      allRecords.push(...result.records);
    }

    // GAP-09 surfacing gate (feature-flagged off by default) plus GAP-10
    // dynamic memoryUseMode wiring. When the flag is off, surfacingCheck
    // short-circuits to feature_disabled and every record survives, so
    // pre-GAP-09 retrieve behavior is preserved. When the flag is on,
    // `applySurfacingGate` resolves `memoryUseMode` per record via the
    // injected resolver and feeds the verdict event through the
    // in-process emitter only (D.4.5 filter keeps the event off the
    // envelope bus / WebSocket / Unity).
    //
    // GAP-11: `applySurfacingGate` now returns the per-record
    // (verdict, decision) tuple alongside the survivors so the
    // observation-only telemetry sub-layer can run Rule A against the
    // final returned set. The survivor list is unchanged from D.4 /
    // GAP-10; ordering, totalMatched, and recall_style semantics are
    // preserved.
    //
    // GAP-11：`applySurfacingGate` 现在在返回 survivors 的同时返回
    // 逐 record 的 (verdict, decision) 元组，使 observation-only
    // telemetry 子层可以基于最终 returned 集合运行 Rule A。survivor
    // 列表自 D.4 / GAP-10 起未变；排序、totalMatched 与 recall_style
    // 语义保持不变。
    const { survivors: surfaceFiltered, candidates: telemetryCandidates } =
      this.applySurfacingGate(allRecords, query, preAccessMap);

    const limit = query.limit ?? 20;

    if (options?.useVectorSearch && this.vectorSearch && options.queryText) {
      const ranked = this.vectorSearch.search(options.queryText, surfaceFiltered, limit);
      this.runTelemetryEvaluation(query, telemetryCandidates, ranked);
      return {
        records: ranked,
        totalMatched: allRecords.length,
        query,
        retrievedAt: Date.now(),
        recall_style: "implicit",
      };
    }

    surfaceFiltered.sort((a, b) => {
      const aRecency = a.lastAccessedAt ?? a.createdAt;
      const bRecency = b.lastAccessedAt ?? b.createdAt;
      return bRecency - aRecency;
    });

    const sliced = surfaceFiltered.slice(0, limit);
    this.runTelemetryEvaluation(query, telemetryCandidates, sliced);

    return {
      records: sliced,
      totalMatched: allRecords.length,
      query,
      retrievedAt: Date.now(),
      recall_style: "implicit",
    };
  }

  /**
   * GAP-11 wiring seam (Doc 38 / DEC-056). Hands the candidate /
   * verdict / decision triples and the final returned-records set to
   * the telemetry collector. The collector is observation-only:
   * it never mutates retrieve outputs, ordering, totalMatched, or any
   * surfacing decision. Errors are swallowed so a buggy collector
   * cannot affect the retrieve hot path.
   *
   * GAP-11 接线 seam（Doc 38 / DEC-056）。把 candidate / verdict /
   * decision 三元组与最终 returned-records 集合交给 telemetry
   * collector。collector 为 observation-only：从不改写 retrieve
   * 返回、排序、totalMatched 或任何 surfacing 决策。错误会被吞下，
   * 劣化的 collector 也不会影响 retrieve hot path。
   */
  private runTelemetryEvaluation(
    query: MemoryQuery,
    candidates: readonly MemoryTelemetryCandidate[],
    returnedRecords: readonly MemoryRecord[],
  ): void {
    if (candidates.length === 0) return;
    try {
      const returnedIds = new Set<string>();
      for (const r of returnedRecords) {
        returnedIds.add(r.id);
      }
      this.telemetry.evaluate({
        sessionId: query.sessionId ?? SURFACING_GATE_SESSION_FALLBACK,
        turnId: query.runtimeContext?.turnId,
        nowMs: Date.now(),
        candidates,
        returnedRecordIds: returnedIds,
      });
    } catch (err) {
      if (typeof console !== "undefined" && typeof console.warn === "function") {
        console.warn("[MemoryManager] telemetry evaluation error swallowed:", err);
      }
    }
  }

  /**
   * GAP-10: build the `MemoryUseModeResolverContext` once per retrieve.
   * Pulls runtime-internal signals exclusively from `query.runtimeContext`
   * (forwarded by the caller; e.g. `DuplexOrchestrator.buildMemoryContext`
   * passes `currentUserText` from the live turn). Returns a snapshot;
   * mode resolution itself happens per-record inside `applySurfacingGate`.
   */
  private buildResolverContext(query: MemoryQuery, nowMs: number): MemoryUseModeResolverContext {
    const ctxIn = query.runtimeContext;
    const signals: MemoryUseModeSignalSnapshot = {
      currentUserText: ctxIn?.currentUserText,
      currentAffectLabel: ctxIn?.currentAffectLabel,
      currentAffectIntensity: ctxIn?.currentAffectIntensity,
      recentAffectWindow: ctxIn?.recentAffectWindow,
      riskLevel: ctxIn?.riskLevel,
      riskMode: ctxIn?.riskMode,
      turnType: ctxIn?.turnType,
      runProfile: ctxIn?.runProfile,
      consent: ctxIn?.consent,
    };
    return {
      sessionId: query.sessionId ?? SURFACING_GATE_SESSION_FALLBACK,
      turnId: ctxIn?.turnId,
      nowMs,
      signals,
    };
  }

  /**
   * GAP-10: build a per-record `SurfacingContext` for
   * `MemoryFirewall.surfacingCheck`. `memoryUseMode` is sourced from the
   * resolver decision (instead of D.4's hard-coded `"normal"`). The
   * affect-side fields (`currentUserText` / `currentAffectLabel` /
   * `currentAffectIntensity` / `recentAffectWindow`) are forwarded from
   * the resolver's runtime signal snapshot so the firewall sees the
   * same view the resolver saw. `turnId` is forwarded too.
   *
   * The `surfacingGateEnabled` flag is parsed per call (not cached) so
   * tests can toggle `JOI_SURFACING_GATE_ENABLED` at runtime.
   */
  private buildSurfacingContext(
    resolverCtx: MemoryUseModeResolverContext,
    mode: SurfacingContext["memoryUseMode"],
  ): SurfacingContext {
    return {
      sessionId: resolverCtx.sessionId,
      turnId: resolverCtx.turnId,
      nowMs: resolverCtx.nowMs,
      currentUserText: resolverCtx.signals.currentUserText,
      currentAffectLabel: resolverCtx.signals.currentAffectLabel,
      currentAffectIntensity: resolverCtx.signals.currentAffectIntensity,
      recentAffectWindow: resolverCtx.signals.recentAffectWindow,
      memoryUseMode: mode,
      surfacingGateEnabled: this.isSurfacingGateEnabled(),
    };
  }

  /**
   * Apply MemoryFirewall.surfacingCheck to every candidate record and emit
   * the verdict event. Returns the subset of records whose verdict is
   * `{ allowed: true }` plus the per-record (verdict, decision) tuples
   * that the GAP-11 telemetry sub-layer consumes. The original record
   * list is not mutated.
   *
   * GAP-10 changes from D.4:
   *   - Per-record `memoryUseMode` is resolved via the injected resolver
   *     (Doc 36 Design C) instead of the hard-coded `"normal"`.
   *   - The record passed to `surfacingCheck` is a shallow clone with
   *     `lastAccessedAt` restored from `preAccessMap`. This neutralises
   *     the layer-level `Date.now()` stamp without modifying any layer.
   *   - The verdict event payload is unchanged.
   *
   * GAP-11 changes (Doc 38 / DEC-056):
   *   - The method now returns `{ survivors, candidates }`. `candidates`
   *     carries the per-record `MemoryTelemetryCandidate` triple
   *     (`record`, `verdict`, `decision`) so `retrieve` can hand the set
   *     to the telemetry sub-layer once the final returned records are
   *     known. `survivors` semantics — order, identity, and the
   *     `verdict.allowed` predicate — are unchanged.
   *
   * Event emission semantics are unchanged from D.4 / D.4.5: every
   * candidate produces a `memory_surfacing_verdict` event (allowed or
   * blocked) via the in-process `MemoryEventEmitter` for telemetry; the
   * event is filtered out of the external envelope bus by
   * `DuplexOrchestrator.emitEvent` (DEC-054). The new GAP-11 telemetry
   * events live entirely on the collector path; they NEVER traverse
   * `MemoryEventEmitter`.
   *
   * GAP-11（Doc 38 / DEC-056）的改动：
   *   - 返回值改为 `{ survivors, candidates }`。`candidates` 携带逐
   *     record 的 `MemoryTelemetryCandidate` 三元组（`record`、
   *     `verdict`、`decision`），让 `retrieve` 在最终 returned records
   *     已知后把整组交给 telemetry 子层。`survivors` 语义 —— 顺序、
   *     身份、`verdict.allowed` 谓词 —— 与之前完全相同。
   *
   * `memory_surfacing_verdict` 事件流不变；GAP-11 新增的 telemetry
   * 事件**完全不**经过 `MemoryEventEmitter`，全部留在 collector path
   * 内。
   */
  private applySurfacingGate(
    records: MemoryRecord[],
    query: MemoryQuery,
    preAccessMap: Map<string, number | undefined>,
  ): { survivors: MemoryRecord[]; candidates: MemoryTelemetryCandidate[] } {
    const survivors: MemoryRecord[] = [];
    const candidates: MemoryTelemetryCandidate[] = [];
    if (records.length === 0) return { survivors, candidates };

    const resolverCtx = this.buildResolverContext(query, Date.now());

    for (const record of records) {
      // Per-record mode resolution. Pure function; no I/O.
      const decision: MemoryUseModeDecision = this.resolveMemoryUseMode(record, resolverCtx);

      // GAP-10 narrow fix: present a clone of the record to the firewall
      // where `lastAccessedAt` reflects the value before the layer's
      // mutation. If the record is brand-new (no pre-access entry), we
      // fall back to the layer-mutated value, which preserves the
      // pre-GAP-10 timing behaviour for fresh writes.
      const preAccess = preAccessMap.has(record.id)
        ? preAccessMap.get(record.id)
        : record.lastAccessedAt;
      const recordForScoring: MemoryRecord = {
        ...record,
        lastAccessedAt: preAccess,
      };

      const surfacingCtx = this.buildSurfacingContext(resolverCtx, decision.mode);
      const verdict: SurfacingVerdict = this.firewall.surfacingCheck(recordForScoring, surfacingCtx);
      const payload: MemorySurfacingVerdictEvent = {
        type: "memory_surfacing_verdict",
        recordId: verdict.recordId,
        sessionId: verdict.sessionId,
        turnId: verdict.turnId,
        verdict,
      };
      this.emitEvent(
        surfacingCtx.sessionId,
        "memory_surfacing_verdict",
        payload as unknown as Record<string, unknown>,
      );

      candidates.push({ record, verdict, decision });

      if (verdict.allowed) {
        survivors.push(record);
      }
    }
    return { survivors, candidates };
  }

  /**
   * GAP-11 (Doc 38 / DEC-056): expose the in-process telemetry
   * collector to in-process consumers (tests, future internal
   * dashboards). The returned object MUST NOT be serialized to Unity /
   * `ServerMessage` / WebSocket / any product channel — it's a runtime
   * observation surface, not a contract.
   *
   * GAP-11（Doc 38 / DEC-056）：把 in-process telemetry collector 暴露
   * 给 in-process 消费者（测试、未来的内部仪表盘）。返回对象**不得**
   * 序列化到 Unity / `ServerMessage` / WebSocket / 任何产品 channel
   * —— 它是运行时观测面，不是契约。
   */
  getMemoryTelemetry(): MemoryTelemetryCollector {
    return this.telemetry;
  }

  /**
   * Parse the JOI_SURFACING_GATE_ENABLED feature flag. Only the literal
   * string "true" enables the gate. Anything else (including undefined,
   * "false", "1", "TRUE") leaves the gate disabled, which preserves
   * pre-GAP-09 retrieve behavior.
   */
  private isSurfacingGateEnabled(): boolean {
    return process.env[SURFACING_GATE_ENV_VAR] === "true";
  }

  /**
   * Async consolidation: promote relevant working memory records to
   * episodic/profile layers. Should be called during idle periods or
   * after session ends — never on the hot path.
   *
   * 10_Memory_Architecture §11: "Real-time companionship takes priority
   * over immediate consolidation."
   */
  consolidate(request: MemoryConsolidationRequest): {
    promoted: { layer: MemoryLayer; recordId: string }[];
    blocked: { reason: string; content: string }[];
  } {
    const promoted: { layer: MemoryLayer; recordId: string }[] = [];
    const blocked: { reason: string; content: string }[] = [];

    for (const record of request.workingRecords) {
      if (record.confidence < this.config.writeConfidenceThreshold) continue;

      const targetLayer = this.inferConsolidationTarget(record);
      if (!targetLayer) continue;

      const candidate: MemoryWriteCandidate = {
        content: record.content,
        summary: record.summary,
        rawExcerpt: record.rawExcerpt,
        layer: targetLayer,
        confidence: record.confidence,
        sensitivity: record.sensitivity,
        source: record.source,
        tags: record.tags,
        metadata: record.metadata,
      };

      const verdict = this.firewall.check(candidate);
      if (!verdict.allowed) {
        blocked.push({ reason: verdict.reason, content: record.summary });
        continue;
      }

      let written: MemoryRecord | null = null;
      if (targetLayer === "episodic") {
        written = this.episodic.write(request.userId, candidate);
      } else if (targetLayer === "profile") {
        written = this.profile.write(request.userId, candidate);
      }

      if (written) {
        promoted.push({ layer: targetLayer, recordId: written.id });
        this.persistAsync({
          op: "upsert",
          layer: targetLayer,
          userId: request.userId,
          sessionId: request.sessionId,
          record: written,
        });
      }
    }

    if (promoted.length > 0) {
      this.emitEvent(request.sessionId, "memory_consolidated", {
        userId: request.userId,
        promotedCount: promoted.length,
        blockedCount: blocked.length,
        timestamp_ms: Date.now(),
      });
    }

    return { promoted, blocked };
  }

  generateHandoff(userId: string, sessionId: string): HandoffSummary {
    const workingRecords = this.working.getAll(userId, sessionId);
    const recentEpisodic = this.episodic.retrieve({
      userId,
      layers: ["episodic"],
      limit: 5,
      recencyBias: true,
    });

    const topics = new Set<string>();
    const anchors: string[] = [];

    for (const r of workingRecords) {
      for (const tag of r.tags) {
        topics.add(tag);
      }
    }

    for (const r of recentEpisodic.records) {
      if (r.confidence > 0.6) {
        anchors.push(r.summary);
      }
    }

    const summary: HandoffSummary = {
      sessionId,
      userId,
      mainTheme: Array.from(topics).slice(0, 3).join(", ") || "general conversation",
      userStateSummary: this.inferUserStateSummary(workingRecords),
      unfinishedTopics: Array.from(topics).slice(3),
      avoidRepeat: [],
      sharedAnchors: anchors.slice(0, 3),
      generatedAt: Date.now(),
    };

    this.emitEvent(sessionId, "memory_handoff", {
      userId,
      topicCount: topics.size,
      anchorCount: anchors.length,
      timestamp_ms: Date.now(),
    });

    // Store for cross-session retrieval (H1)
    this.lastHandoffs.set(userId, summary);

    return summary;
  }

  /** H1: Retrieve last handoff summary for a user (cross-session continuity) */
  getLastHandoff(userId: string): HandoffSummary | undefined {
    return this.lastHandoffs.get(userId);
  }

  /**
   * S3: Retrieve memory context pre-classified for LLM prompt injection.
   * Encapsulates the layer classification logic that was previously in the orchestrator.
   *
   * Returns { recentTurns, episodicRecalls, profileFacts, handoffSummary }.
   */
  retrieveForLLM(
    userId: string,
    sessionId: string,
    /**
     * GAP-10: optional runtime-internal context forwarded from the
     * caller (e.g. `DuplexOrchestrator.buildMemoryContext` passes the
     * live turn's `userText` here). Consumed by the resolver via
     * `MemoryQuery.runtimeContext`. Omitting it preserves pre-GAP-10
     * behaviour — the resolver lands on `mode = "normal"` via the
     * `missing_signal_fallback` branch.
     */
    runtimeContext?: import("./memoryTypes.js").MemoryUseModeSignalSnapshot & { turnId?: string },
  ): {
    recentTurns: string[];
    episodicRecalls: string[];
    profileFacts: string[];
    handoffSummary?: string;
  } {
    const result = this.retrieve({
      userId,
      sessionId,
      layers: ["working", "episodic", "profile"],
      minConfidence: 0.2,
      limit: 10,
      recencyBias: true,
      runtimeContext,
    });

    const recentTurns: string[] = [];
    const episodicRecalls: string[] = [];
    const profileFacts: string[] = [];

    for (const record of result.records) {
      const text = record.summary || record.content.slice(0, 120);
      switch (record.layer) {
        case "working":
          recentTurns.push(text);
          break;
        case "episodic":
          episodicRecalls.push(text);
          break;
        case "profile":
          profileFacts.push(text);
          break;
      }
    }

    const handoff = this.getLastHandoff(userId);
    const handoffSummary = handoff
      ? `${handoff.mainTheme}${handoff.unfinishedTopics.length > 0 ? ` (\u672a\u5b8c: ${handoff.unfinishedTopics.join(", ")})` : ""}`
      : undefined;

    return { recentTurns, episodicRecalls, profileFacts, handoffSummary };
  }

  /**
   * A5: Correct a memory record with audit trail (§10 §13).
   * Emits `memory_correction` event for traceability.
   */
  correctEpisodic(
    userId: string,
    sessionId: string,
    recordId: string,
    patch: { content?: string; summary?: string; confidence?: number },
    reason: string
  ): boolean {
    const success = this.episodic.correct(userId, recordId, patch);
    if (success) {
      this.emitEvent(sessionId, "memory_correction", {
        layer: "episodic",
        recordId,
        userId,
        reason,
        timestamp_ms: Date.now(),
      });
    }
    return success;
  }

  correctProfile(
    userId: string,
    sessionId: string,
    recordId: string,
    patch: { content?: string; summary?: string; confidence?: number },
    reason: string
  ): boolean {
    const success = this.profile.correct(userId, recordId, patch);
    if (success) {
      this.emitEvent(sessionId, "memory_correction", {
        layer: "profile",
        recordId,
        userId,
        reason,
        timestamp_ms: Date.now(),
      });
    }
    return success;
  }

  /** H1: Store last handoff per user for cross-session retrieval */
  private readonly lastHandoffs = new Map<string, HandoffSummary>();

  getWorkingMemory(): WorkingMemory {
    return this.working;
  }

  getEpisodicMemory(): EpisodicMemory {
    return this.episodic;
  }

  getProfileMemory(): ProfileMemory {
    return this.profile;
  }

  getFirewall(): MemoryFirewall {
    return this.firewall;
  }

  /**
   * §10 §4.1: Clear session-scoped working memory.
   * Called during session cleanup to prevent memory leaks.
   */
  clearSession(userId: string, sessionId: string): number {
    return this.working.clearSession(userId, sessionId);
  }

  /**
   * Get all working memory records for a session (used by consolidate/handoff).
   */
  getWorkingRecords(userId: string, sessionId: string): MemoryRecord[] {
    return this.working.getAll(userId, sessionId);
  }

  private inferConsolidationTarget(record: MemoryRecord): MemoryLayer | null {
    const hasPreferenceTags = record.tags.some((t) =>
      ["preference", "name", "habit", "boundary", "profile"].includes(t)
    );
    if (hasPreferenceTags && record.confidence >= 0.7) {
      return "profile";
    }

    const hasEventTags = record.tags.some((t) =>
      ["event", "episode", "interaction", "topic", "emotion"].includes(t)
    );
    if (hasEventTags) {
      return "episodic";
    }

    if (record.confidence >= 0.6) {
      return "episodic";
    }

    return null;
  }

  getAdapter(): MemoryPersistenceAdapter | null {
    return this.adapter;
  }

  /**
   * Hydrate the in-memory layers from the configured persistence adapter
   * (Doc 33 §3.2). Idempotent and unconditionally safe to call.
   *
   * Behavior:
   * - If `this.adapter === null`: emit `memory_hydrate_skipped` with reason
   *   `"no_adapter"`, return zeros.
   * - If `this.hydrated === true`: emit `memory_hydrate_skipped` with reason
   *   `"already_hydrated"`, return zeros (idempotent).
   * - If `adapter.loadAll()` throws: emit `memory_hydrate_failed` with the
   *   error message, return zeros, mark `hydrated = true` (do not retry).
   *   Caller decides whether to abort startup.
   * - Otherwise: replay every record into the appropriate layer via its
   *   `restore()` method (no event emission, no firewall, no decay), emit
   *   `memory_hydrate_complete`, return per-layer counts.
   *
   * Working-layer records that lack a `metadata.sessionId` are skipped and
   * counted in `skipped` (per owner Q1 decision: don't pollute the "" bucket).
   */
  async hydrate(): Promise<HydrateResult> {
    if (this.hydrated) {
      this.emitEvent(HYDRATE_EVENT_SESSION_ID, "memory_hydrate_skipped", {
        reason: "already_hydrated",
      });
      return { working: 0, episodic: 0, profile: 0, skipped: 0 };
    }

    if (!this.adapter) {
      this.hydrated = true;
      this.emitEvent(HYDRATE_EVENT_SESSION_ID, "memory_hydrate_skipped", {
        reason: "no_adapter",
      });
      return { working: 0, episodic: 0, profile: 0, skipped: 0 };
    }

    let snapshot: import("./memoryTypes.js").MemorySnapshot;
    try {
      snapshot = await this.adapter.loadAll();
    } catch (err) {
      this.hydrated = true;
      const message = err instanceof Error ? err.message : String(err);
      this.emitEvent(HYDRATE_EVENT_SESSION_ID, "memory_hydrate_failed", {
        reason: "load_all_threw",
        error: message,
      });
      console.error("[MemoryManager] hydrate failed during loadAll:", err);
      return { working: 0, episodic: 0, profile: 0, skipped: 0 };
    }

    let workingCount = 0;
    let episodicCount = 0;
    let profileCount = 0;
    let skipped = 0;

    // Working layer: each entry is { key: "userId::sessionId", records }.
    // Working records without a metadata.sessionId are skipped (owner Q1 decision).
    for (const entry of snapshot.working) {
      for (const record of entry.records) {
        const sessionId = (record.metadata?.sessionId as string | undefined) ?? "";
        if (sessionId.length === 0) {
          skipped += 1;
          console.warn(
            `[MemoryManager] hydrate: skipping working record ${record.id} (userId=${record.userId}) — no metadata.sessionId`,
          );
          continue;
        }
        this.working.restore(record);
        workingCount += 1;
      }
    }

    // Episodic layer: each entry is { userId, records }.
    for (const entry of snapshot.episodic) {
      for (const record of entry.records) {
        this.episodic.restore(record);
        episodicCount += 1;
      }
    }

    // Profile layer: each entry is { userId, records }.
    for (const entry of snapshot.profile) {
      for (const record of entry.records) {
        const ok = this.profile.restore(record);
        if (ok) {
          profileCount += 1;
        } else {
          skipped += 1;
          console.warn(
            `[MemoryManager] hydrate: skipping profile record ${record.id} — empty userId`,
          );
        }
      }
    }

    this.hydrated = true;
    this.emitEvent(HYDRATE_EVENT_SESSION_ID, "memory_hydrate_complete", {
      working: workingCount,
      episodic: episodicCount,
      profile: profileCount,
      skipped,
    });

    return { working: workingCount, episodic: episodicCount, profile: profileCount, skipped };
  }

  /**
   * Async factory — Path A entry point per Doc 33 v0.3 §3.3.a / DEC-052.
   *
   * This is the preferred way to construct a `MemoryManager` in runtime
   * code. The synchronous constructor is retained for tests and back-compat
   * but does not perform hydrate.
   *
   * Sequence:
   * 1. Construct via the synchronous constructor.
   * 2. Await `hydrate()`.
   * 3. Return the manager. Callers can read `getStats()` to confirm the
   *    record counts that were restored.
   */
  static async create(
    emitEvent: MemoryEventEmitter,
    config: Partial<MemoryConfig> = {},
    adapter?: MemoryPersistenceAdapter,
    /**
     * GAP-10: optional resolver override forwarded to the constructor.
     * Production callers should omit this argument; tests may pass a
     * stub.
     */
    resolver?: MemoryUseModeResolver,
    /**
     * GAP-11 (Doc 38 / DEC-056): optional telemetry collector override
     * forwarded to the constructor. Production callers should omit
     * this argument; tests may inject a custom collector.
     *
     * GAP-11（Doc 38 / DEC-056）：可选 telemetry collector 覆盖，
     * 转发给构造函数。生产调用方省略；测试可注入自定义 collector。
     */
    telemetry?: MemoryTelemetryCollector,
  ): Promise<MemoryManager> {
    const manager = new MemoryManager(emitEvent, config, adapter, resolver, telemetry);
    await manager.hydrate();
    return manager;
  }

  /**
   * Fire-and-forget persistence — never blocks the hot path.
   * Errors are logged but swallowed.
   */
  private persistAsync(op: import("./memoryTypes.js").PersistenceOp): void {
    if (!this.adapter) return;
    this.adapter.persist(op).catch((err) => {
      console.error("[MemoryManager] persistence error:", err);
    });
  }

  private inferUserStateSummary(records: MemoryRecord[]): string {
    if (records.length === 0) return "no significant context captured";

    const sentiments = records
      .filter((r) => r.metadata.sentiment)
      .map((r) => r.metadata.sentiment as string);

    if (sentiments.includes("negative") || sentiments.includes("low")) {
      return "user showed signs of emotional fatigue or low mood";
    }

    if (sentiments.includes("positive")) {
      return "user appeared in a relatively positive state";
    }

    return "user state was neutral or ambiguous";
  }
}
