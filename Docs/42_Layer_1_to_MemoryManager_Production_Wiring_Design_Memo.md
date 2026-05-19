# Doc 42 — Layer 1 至 MemoryManager production wiring 设计 memo
# Doc 42 — Layer 1 to MemoryManager Production Wiring Design Memo

## §0 文档状态
## §0 Document Status

Operational · Implementation Design Memo · Pre-implementation · Non-frozen · NOT implementation approval · Gated by Doc 39 / Doc 40 / Doc 41.

本 memo 仅为未来 DEC-061 implementation 的前置设计文档；其本身不是实施授权、不是 DEC、不消耗 DEC-061 编号。任何对 `src/**` / `tests/**` / `scripts/**` / `DECISION_LOG.md` / `Docs/DOC_MANIFEST.json` 的修改都必须由独立 DEC-061 立案、并通过 `bash scripts/joi-after-action-gate.sh commit` 走 gate 流程。本 memo 不接真实用户数据、不启动多模态采集、不构建训练数据集、不引入 classifier、不调用 LLM / TTS / ASR / vendor / 任何外部服务、不发起任何网络请求、不写盘外资源、不修改 `src/types.ts` / `src/providers/interfaces.ts` / `ServerMessage` / WebSocket envelope / Unity-facing contract。本 memo 不访问 `process.env`；未来 DEC-061 implementation 仅可通过 isolated feature-flag helper 读取 `JOI_LAYER1_PRODUCTION_WIRING_ENABLED`，且 flag 默认 `false`。

This memo is the pre-implementation design document for a future DEC-061 only; it is not an implementation authorization, not a DEC, and does not consume the DEC-061 number. Any change under `src/**` / `tests/**` / `scripts/**` / `DECISION_LOG.md` / `Docs/DOC_MANIFEST.json` must be authorized by a separate DEC-061 and committed through `bash scripts/joi-after-action-gate.sh commit`. This memo ingests no real-user data, starts no multimodal capture, builds no training dataset, introduces no classifier, calls no LLM / TTS / ASR / vendor / external service, performs no network request, writes no disk resource, and does not modify `src/types.ts` / `src/providers/interfaces.ts` / `ServerMessage` / WebSocket envelope / the Unity-facing contract. This memo does not read `process.env`; a future DEC-061 implementation may only read `JOI_LAYER1_PRODUCTION_WIRING_ENABLED` through an isolated feature-flag helper, with the flag defaulting to `false`.

非主张：本 memo 不主张 runtime 行为已改变、不主张已完成 Scenario 3.3、不主张已完成 Round-2A、不主张已进行 official measurement、不主张已满足 PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法合规。本 memo 不是法律意见。TML interaction model 仍仅为 research candidate，不进入 DEC-061 scope。

Non-claims: this memo does not claim runtime behavior has changed, does not claim Scenario 3.3 has passed, does not claim Round-2A has been completed, does not claim any official measurement has been performed, does not claim PIPL / DSL / CSL / Generative-AI Interim Measures compliance. This memo is not legal advice. The TML interaction model remains a research candidate only and stays outside DEC-061 scope.

## §1 为什么需要 DEC-061
## §1 Why DEC-061 Exists

DEC-059 已在 `src/affect/**` 落地 Layer 1 v1 synthetic / dev-only `AffectiveSignalSnapshot` 与 derived-only adapter `toMemoryUseModeAffectiveInputs`。DEC-060 已在 `src/memory/memoryUseModeResolver.ts` 与 `src/memory/memoryTypes.ts` additively 接受三个 optional 派生字段（`currentTextFragility` / `fragileTextAnchorsHit` / `safetyStateHint`），并由 45 个 resolver unit + 18 个 integration（含 6 个 adapter→resolver direct）case 验证。然而 Layer 1 派生输入在 production 数据流中仍**没有**任何 consumer：`src/orchestrator/duplexOrchestrator.ts` 的 `buildMemoryContext`（行 1352-1362）当前仅把 `currentUserText` 与 `riskMode` 灌入 `MemoryManager.retrieveForLLM` 的 `runtimeContext`，三个派生字段、`currentAffectLabel` / `currentAffectIntensity` / `recentAffectWindow` / `consent` / `riskLevel` 全部未传。

DEC-059 has landed Layer 1 v1 synthetic / dev-only `AffectiveSignalSnapshot` and the derived-only adapter `toMemoryUseModeAffectiveInputs` under `src/affect/**`. DEC-060 has additively wired three optional derived fields (`currentTextFragility` / `fragileTextAnchorsHit` / `safetyStateHint`) into `src/memory/memoryUseModeResolver.ts` and `src/memory/memoryTypes.ts`, covered by 45 resolver unit cases and 18 integration cases (including 6 adapter→resolver direct cases). However, the Layer 1 derived inputs still have NO consumer on the production data flow: `buildMemoryContext` in `src/orchestrator/duplexOrchestrator.ts` (lines 1352-1362) currently forwards only `currentUserText` and `riskMode` into `MemoryManager.retrieveForLLM`'s `runtimeContext`; the three derived fields plus `currentAffectLabel` / `currentAffectIntensity` / `recentAffectWindow` / `consent` / `riskLevel` are never propagated.

Doc 41 §6 与 §11 OQ6 已锁定：production wiring 必须由独立的 DEC-061（+ 本 Doc 42 候选 memo）立案，不可由 DEC-060 顺手扩张。DEC-060 锁定结束语明确把 `MemoryManager.buildSurfacingContext` 与 `DuplexOrchestrator.runtimeContext` 接入工作推迟至 DEC-061。DEC-061 因此是 Layer 1 → Layer 3 在 production 路径上唯一的合法授权入口。

Doc 41 §6 and §11 OQ6 already lock the rule: production wiring must be authorized by a separate DEC-061 (plus this Doc 42 candidate memo) and cannot ride on DEC-060. The DEC-060 closing statement explicitly defers wiring of `MemoryManager.buildSurfacingContext` and `DuplexOrchestrator.runtimeContext` to DEC-061. DEC-061 is therefore the only legitimate authorization entry for Layer 1 → Layer 3 on the production path.

## §2 基线
## §2 Baseline

基线 commit：`86c9163`（origin/main，HEAD；Post-DEC-060 qualitative observation 已通过四组核查：763 passed / 1 skipped 零回归、production-path 静默、permanently-frozen contract 未被触碰、Doc 39 §15 14 项 readiness gate 全闭）。

Baseline commit: `86c9163` (origin/main, HEAD; the Post-DEC-060 qualitative observation has passed four read-only checks: 763 passed / 1 skipped with zero regression, production-path silence verified, permanently-frozen contract untouched, all 14 Doc 39 §15 readiness gates closed).

DEC-060 已交付的 production-path 邻接事实：
- `RoutingContext.memoryUseMode` 在 `src/routing/routingTypes.ts:63` 自 baseline commit `3ac113a` 起就存在；当前 `DuplexOrchestrator` 仍硬编码为 `"normal"`（`duplexOrchestrator.ts:1322`），因为 `src/routing/**` 没有 reader、改这里需另立 DEC（DEC-055 锁定）。
- `MemoryManager.retrieveForLLM`（`memoryManager.ts:776-801`）已支持 `runtimeContext?: MemoryUseModeSignalSnapshot & { turnId?: string }` 参数；DEC-060 在 `MemoryUseModeSignalSnapshot` 上 additively 接入了三个 optional 派生字段，因此 production caller 只要愿意，今天即可灌入派生字段而无需再扩 type。
- `MemoryManager.buildSurfacingContext`（`memoryManager.ts:510`）目前从 `resolverCtx.signals` 仅消费 `currentUserText` / `currentAffectLabel` / `currentAffectIntensity` / `recentAffectWindow`；它**不**消费三个 DEC-060 派生字段。这是 DEC-061 实施期可能需要扩展的次要接缝（参见 §11 OQ4）。
- `src/orchestrator/duplexOrchestrator.ts` 与 `src/memory/memoryManager.ts` 当前都 **没有** import `AffectiveSignalSnapshot` / `toMemoryUseModeAffectiveInputs`（由 Stage 1 Grep 确认）。

Production-path adjacency facts already shipped by DEC-060:
- `RoutingContext.memoryUseMode` has existed in `src/routing/routingTypes.ts:63` since baseline commit `3ac113a`; the current `DuplexOrchestrator` still hard-codes it to `"normal"` (`duplexOrchestrator.ts:1322`) because no reader lives in `src/routing/**` and editing that line would require a separate DEC (locked by DEC-055).
- `MemoryManager.retrieveForLLM` (`memoryManager.ts:776-801`) already accepts `runtimeContext?: MemoryUseModeSignalSnapshot & { turnId?: string }`; DEC-060 additively widened `MemoryUseModeSignalSnapshot` with three optional derived fields, so a production caller could in principle feed them today without any further type change.
- `MemoryManager.buildSurfacingContext` (`memoryManager.ts:510`) currently consumes from `resolverCtx.signals` only `currentUserText` / `currentAffectLabel` / `currentAffectIntensity` / `recentAffectWindow`; it does NOT consume the three DEC-060 derived fields. This is a secondary seam that DEC-061 implementation may need to extend (see §11 OQ4).
- Neither `src/orchestrator/duplexOrchestrator.ts` nor `src/memory/memoryManager.ts` currently imports `AffectiveSignalSnapshot` or `toMemoryUseModeAffectiveInputs` (verified by Stage 1 Grep).

## §3 选择方案
## §3 Chosen Approach

本 memo 默认锁定 **Approach B style additive production wiring + dual-default feature flag**：

- 在 `DuplexOrchestrator` 内部新增一个 internal helper（推荐位置：`buildMemoryContext` 内）构造 synthetic / placeholder `AffectiveSignalSnapshot`（`sourceMode="runtime_heuristic"`，`dataClass="D2"` —— internal-only runtime metadata，process-local 用毕即 GC，详见 §10 与 §11 OQ3，`governanceMode="dev_only"`），不接入真实多模态信号、不引入 classifier、不调用任何外部服务。
- 立即调用 DEC-059 既有的 `toMemoryUseModeAffectiveInputs(snapshot)` 派生视图。
- 在 v1 仅将派生视图中的 `safetyStateHint` additively 灌入 `MemoryUseModeSignalSnapshot`；`currentTextFragility` 与 `fragileTextAnchorsHit` 在 v1 一律保持 undefined，**不输出**任何 `"none"` / `"soft"` / `"fragile"` 或空数组，以保留 resolver 对 raw `currentUserText` 的 fragile fallback 通路（DEC-060 §5 锁定语义：派生 `"none"` 会压制 raw 锚词扫描，因此若默认输出 `"none"` 会破坏 flag-on 下既有 GAP-10 fragile raw path）。任何让 helper 输出 `currentTextFragility` / `fragileTextAnchorsHit` 的升级必须另立 design memo + 独立 DEC（参见 §11 OQ1），不属于 DEC-061。既有 `currentUserText` 与 `riskMode` 全部保留。
- 由新引入的 feature flag `JOI_LAYER1_PRODUCTION_WIRING_ENABLED`（默认 `false`）控制；flag-off 时，`buildMemoryContext` 返回的 `runtimeContext` 与今天 byte-equivalent，整套 DEC-060 之前的 GAP-10 production 行为保持不变。
- 仿照 GAP-09 `JOI_SURFACING_GATE_ENABLED` 的 "any non-'true' disables" 语义；flag 解析必须 per-call（不缓存），以便集成测试可在同一进程内 toggle。

This memo defaults to locking **Approach B style additive production wiring + dual-default feature flag**:

- Inside `DuplexOrchestrator`, introduce an internal helper (recommended location: inside `buildMemoryContext`) that constructs a synthetic / placeholder `AffectiveSignalSnapshot` (`sourceMode="runtime_heuristic"`, `dataClass="D2"` — internal-only runtime metadata, process-local and GCed after use, see §10 and §11 OQ3, `governanceMode="dev_only"`), without ingesting any real multimodal signal, introducing any classifier, or calling any external service.
- Immediately call the DEC-059 adapter `toMemoryUseModeAffectiveInputs(snapshot)` to derive the view.
- In v1 additively feed only `safetyStateHint` from the derived view into `MemoryUseModeSignalSnapshot`; `currentTextFragility` and `fragileTextAnchorsHit` must stay undefined in v1 and must never be emitted as `"none"` / `"soft"` / `"fragile"` or `[]`, so that the resolver's raw-`currentUserText` fragile fallback path stays intact (DEC-060 §5 locked semantics: a derived `"none"` suppresses the raw anchor scan, so a default emission of `"none"` would break the existing GAP-10 fragile raw path under flag-on). Any upgrade that lets the helper emit `currentTextFragility` / `fragileTextAnchorsHit` must be authorized by a separate design memo and a separate DEC (see §11 OQ1) and is not part of DEC-061. The existing `currentUserText` and `riskMode` remain in place.
- Gate the entire path with a new feature flag `JOI_LAYER1_PRODUCTION_WIRING_ENABLED` (default `false`); when flag-off, `buildMemoryContext`'s returned `runtimeContext` is byte-equivalent to today and the entire GAP-10 production behavior pre-DEC-060 stays intact.
- Mirror the GAP-09 `JOI_SURFACING_GATE_ENABLED` "any non-'true' disables" semantic; flag parsing must be per-call (not cached) so integration tests can toggle within a single process.

被拒绝的替代方案：
- Approach A —— 直接修改 `src/types.ts` 或 `src/providers/interfaces.ts` 暴露 Layer 1 → Layer 5 端到端字段：触碰永久冻结路径，永不可入 allowlist，直接拒绝。
- Approach C —— 让 `src/affect/**` 内部直接调用 `resolveMemoryUseMode` / `MemoryManager`：违反 DEC-059 锁定的 Layer 1 不依赖 `src/memory/**` 不变量，直接拒绝。
- Approach D —— 在 production 路径接入 raw-text 启发式构造 `AffectiveSignalSnapshot`（即把 12 锚词扫描搬到 orchestrator 端）：可能在 v1 引入 D1 数据流路径，需要先关闭 Doc 39 §15 对应 readiness gate；本 memo 不推荐在 v1 启动此路径，保留为 §11 OQ1 候选。
- Approach E —— 引入 classifier / VAD / MoE 派生 Layer 1：超出 DEC-061 scope，需要独立 design memo + 独立 DEC + Doc 39 readiness gate 关闭流程，拒绝。

Rejected alternatives:
- Approach A — modify `src/types.ts` or `src/providers/interfaces.ts` to expose end-to-end Layer 1 → Layer 5 fields: touches permanently-frozen paths, never eligible for any allowlist; rejected outright.
- Approach C — let `src/affect/**` directly call `resolveMemoryUseMode` / `MemoryManager`: violates the DEC-059 invariant that Layer 1 has no `src/memory/**` dependency; rejected outright.
- Approach D — wire raw-text heuristic snapshot construction on the production path (i.e. move the 12-anchor scan into the orchestrator): potentially introduces a D1 data-flow path in v1 and requires closing the matching Doc 39 §15 readiness gate first; this memo does NOT recommend launching this in v1, kept as §11 OQ1 candidate.
- Approach E — introduce classifier / VAD / MoE to derive Layer 1: exceeds DEC-061 scope, requires a separate design memo + separate DEC + a Doc 39 readiness-gate closing workflow; rejected.

## §4 类型变更
## §4 Proposed Type Changes

DEC-061 implementation **不需要**新增任何公开类型；DEC-060 已经把 `MemoryUseModeSignalSnapshot` 的三个 optional 派生字段加好。可能的内部类型变更范围如下：

DEC-061 implementation does NOT need to add any new public type; DEC-060 has already added the three optional derived fields to `MemoryUseModeSignalSnapshot`. The possible internal type-change scope is:

- `src/orchestrator/duplexOrchestrator.ts` 内可新增 private helper signature（如 `buildLayer1PlaceholderSnapshot(turnInputs): AffectiveSignalSnapshot`）；该 helper 是 file-private、不对外暴露、不进入 `src/types.ts`。
  Inside `src/orchestrator/duplexOrchestrator.ts`, a private helper signature may be added (such as `buildLayer1PlaceholderSnapshot(turnInputs): AffectiveSignalSnapshot`); the helper is file-private, not exported, and never enters `src/types.ts`.
- `src/memory/memoryManager.ts` 的 `buildSurfacingContext` 是否需要将派生字段透传给 `SurfacingContext` 由 §11 OQ4 决定；如需透传，则需为 `SurfacingContext` 在 `memoryTypes.ts` 内加 3 个 optional 字段（与 DEC-060 风格一致），并扩 DEC-061 allowlist 包含 `memoryTypes.ts`。
  Whether `buildSurfacingContext` in `src/memory/memoryManager.ts` must propagate the derived fields into `SurfacingContext` is decided by §11 OQ4; if propagation is needed, three optional fields must be added to `SurfacingContext` inside `memoryTypes.ts` (DEC-060 style) and the DEC-061 allowlist must include `memoryTypes.ts`.
- 永久冻结接口（`src/types.ts` / `src/providers/interfaces.ts` / `ServerMessage` / WebSocket envelope / Unity contract）**不**变。
  Permanently-frozen interfaces (`src/types.ts` / `src/providers/interfaces.ts` / `ServerMessage` / WebSocket envelope / Unity contract) stay unchanged.
- `src/routing/routingTypes.ts` **不**变；`RoutingContext.memoryUseMode` 仍由 routing 侧硬编码 `"normal"`（DEC-055 锁定，DEC-061 不顺手改 routing）。
  `src/routing/routingTypes.ts` stays unchanged; `RoutingContext.memoryUseMode` remains hard-coded `"normal"` on the routing side (locked by DEC-055; DEC-061 does not piggy-back on routing).

## §5 语义
## §5 Semantics

A. Flag default. `JOI_LAYER1_PRODUCTION_WIRING_ENABLED` 默认 `false`；flag 解析采用 GAP-09 风格的 "any non-'true' disables" 语义（即只有字面量字符串 `"true"` 才视为启用）；解析必须 per-call、不缓存。

A. Flag default. `JOI_LAYER1_PRODUCTION_WIRING_ENABLED` defaults to `false`; flag parsing uses the GAP-09 "any non-'true' disables" semantic (only the literal string `"true"` enables); parsing is per-call and not cached.

B. Flag-off invariance. Flag-off 时，`DuplexOrchestrator.buildMemoryContext` 返回的 `runtimeContext` 与今天**byte-equivalent**：仅包含 `currentUserText` 与 `riskMode`（当 `safetyFallbackState` 为字符串）；既有 GAP-09 / GAP-10 / GAP-11 / DEC-060 行为完全不变；既有 763 / 1 skipped 测试矩阵继续通过。

B. Flag-off invariance. With the flag off, `DuplexOrchestrator.buildMemoryContext` returns a `runtimeContext` byte-equivalent to today: only `currentUserText` and `riskMode` (when `safetyFallbackState` is a string); GAP-09 / GAP-10 / GAP-11 / DEC-060 behaviors stay unchanged; the existing 763 / 1 skipped test matrix keeps passing.

C. Flag-on construction. Flag-on 时，`buildMemoryContext` 调用 internal helper 构造一个 synthetic / placeholder `AffectiveSignalSnapshot`（`sourceMode="runtime_heuristic"`，`dataClass="D2"`（internal-only runtime metadata，详见 §10），`governanceMode="dev_only"`，`capabilities` 全为 `false`，所有禁用 raw-content key 都不出现，且 snapshot 内的 `currentTextFragility` / `fragileTextAnchorsHit` 字段保持 undefined），然后调用 `toMemoryUseModeAffectiveInputs(snapshot)` 得到 derived-only view，再**仅**把 `safetyStateHint` additively 写入 `runtimeContext`；`currentTextFragility` 与 `fragileTextAnchorsHit` 在 v1 不写入 `runtimeContext`（保持 undefined），既有 `currentUserText` 与 `riskMode` 全部保留。`AffectiveSignalSnapshot` 在 helper 内构造、用毕即被 GC，不进入任何长期存储、不写盘、不出 process、不进 telemetry、不进 training dataset。

C. Flag-on construction. With the flag on, `buildMemoryContext` calls the internal helper to construct a synthetic / placeholder `AffectiveSignalSnapshot` (`sourceMode="runtime_heuristic"`, `dataClass="D2"` (internal-only runtime metadata, see §10), `governanceMode="dev_only"`, all `capabilities` literal `false`, none of the forbidden raw-content keys present, and the snapshot's `currentTextFragility` / `fragileTextAnchorsHit` fields left undefined), then calls `toMemoryUseModeAffectiveInputs(snapshot)` to obtain the derived-only view, and additively writes **only** `safetyStateHint` into `runtimeContext`; `currentTextFragility` and `fragileTextAnchorsHit` are NOT written into `runtimeContext` in v1 (they stay undefined), and the existing `currentUserText` and `riskMode` remain in place. The `AffectiveSignalSnapshot` lives only inside the helper, is GCed after use, never enters long-term storage, never hits disk, never leaves the process, never enters telemetry, never enters any training dataset.

D. Helper input policy (v1 锁定推荐). Helper 在 v1 不接收任何真实多模态信号；它只读 `DuplexOrchestrator` 内已存在的 in-process turn metadata（如 `safetyFallbackState`、`riskMode`），且**不**做 12 锚词扫描、**不**读 `userText` 做任何派生（避免在 production 路径上重复 resolver 的 raw-text 启发式，并避免把 raw-text 处理责任搬到 orchestrator helper）。v1 推荐 helper 输出严格收敛为：

- `currentTextFragility`: **始终 undefined**（绝不输出 `"none"`、绝不输出 `"soft"`、绝不输出 `"fragile"`）；以保留 resolver 对 raw `currentUserText` 的 fragile fallback 通路。DEC-060 §5 已锁定派生 `"none"` 压制 raw 锚词扫描，因此任何默认 `"none"` 输出都会破坏 flag-on 下既有 GAP-10 fragile raw path。
- `fragileTextAnchorsHit`: **始终 undefined**（绝不输出 `[]`、绝不输出任何锚词数组）；helper 不持有锚词扫描责任。
- `safetyStateHint`: 与既有 `riskMode` 一致——当 `riskMode` 指示 safety mode（即字符串值且语义为 active）时输出 `"active"`；否则输出 `"none"` 或保持 undefined（两者在 DEC-060 §5 下行为等价，均不抑制既有 safety）。

flag-on v1 因此**只**做一件 additive 事：把 orchestrator 已经持有的 safety 信号通过 `safetyStateHint` 字段重申进 resolver 的 OR-merge 通路，既不放大也不抑制现有决策路径，也不引入任何新的 raw-text / 多模态 / 派生 fragility 证据。owner 可在 §11 OQ1 阶段把 helper 升级到 raw-text-derived 或真正 Layer 1 signal 模式，但必须另立 design memo + 独立 DEC，不属于 DEC-061。

D. Helper input policy (v1 locked recommendation). The helper in v1 ingests no real multimodal signal; it reads only in-process turn metadata already present in `DuplexOrchestrator` (such as `safetyFallbackState`, `riskMode`), does NOT perform the 12-anchor scan, and does NOT read `userText` for any derivation (avoiding production-path duplication of the resolver's raw-text heuristic and avoiding moving raw-text handling responsibility into the orchestrator helper). The v1 recommended helper output is strictly:

- `currentTextFragility`: **always undefined** (never emits `"none"`, `"soft"`, or `"fragile"`); this preserves the resolver's raw-`currentUserText` fragile fallback path. DEC-060 §5 locks a derived `"none"` to suppress the raw anchor scan, so any default `"none"` emission would break the existing GAP-10 fragile raw path under flag-on.
- `fragileTextAnchorsHit`: **always undefined** (never emits `[]` or any anchor array); the helper holds no anchor-scan responsibility.
- `safetyStateHint`: aligned with the existing `riskMode` — when `riskMode` indicates safety mode (string value with active semantics) emit `"active"`; otherwise emit `"none"` or leave undefined (both behave equivalently under DEC-060 §5 and neither suppresses existing safety).

Flag-on v1 therefore performs exactly one additive thing: restating the safety signal already held by the orchestrator through the `safetyStateHint` field into the resolver's OR-merge path. It neither amplifies nor suppresses the existing decision path, and introduces no new raw-text / multimodal / derived fragility evidence. The owner may upgrade the helper to a raw-text-derived or real Layer 1 signal mode under §11 OQ1, but this requires a separate design memo and a separate DEC and is not part of DEC-061.

E. No new reason / no new decision branch. Resolver 端的 reason 集合不变（与 Doc 41 §5 一致）；DEC-061 不引入任何新 reason 字符串、不新增任何决策分支、不调阈值。

E. No new reason / no new decision branch. The resolver-side reason set stays unchanged (consistent with Doc 41 §5); DEC-061 introduces no new reason string, no new decision branch, no threshold tuning.

F. No external exposure. 派生字段绝不外泄到 `ServerMessage` / WebSocket envelope / Unity contract / TTS / ASR / vendor；既有 `tests/orchestrator/memoryUseModeWiring.test.ts` 与 `tests/orchestrator/memoryTelemetryBoundary.test.ts` 的 11 个 boundary case 必须 zero regression。

F. No external exposure. Derived fields never leak into `ServerMessage` / WebSocket envelope / Unity contract / TTS / ASR / vendor; the 11 boundary cases in `tests/orchestrator/memoryUseModeWiring.test.ts` and `tests/orchestrator/memoryTelemetryBoundary.test.ts` must show zero regression.

## §6 Adapter 契约
## §6 Adapter Contract

DEC-059 的 `toMemoryUseModeAffectiveInputs(snapshot)` 与 `buildAffectiveSignalSnapshot(input)` 在 DEC-061 期间**完全不变**。Adapter 输出的三个字段（`currentTextFragility` / `fragileTextAnchorsHit` / `safetyStateHint`）与 `MemoryUseModeSignalSnapshot` 的三个 DEC-060 派生字段同名同语义，因此 production caller 在 §3 锁定的 Approach 下不需要任何中间转换层。

DEC-059's `toMemoryUseModeAffectiveInputs(snapshot)` and `buildAffectiveSignalSnapshot(input)` stay completely unchanged during DEC-061. The three adapter-output fields (`currentTextFragility` / `fragileTextAnchorsHit` / `safetyStateHint`) align in name and semantics with the three DEC-060 derived fields on `MemoryUseModeSignalSnapshot`, so a production caller under the §3 Approach needs no intermediate conversion layer.

DEC-061 不重写 adapter、不在 `src/affect/**` 加方法、不修改 `affectiveSignalSnapshot.ts` 类型，不引入 builder 新参数；`tests/affect/**` 64 cases 全部继续守护 adapter 输出形状。

DEC-061 does not rewrite the adapter, add any method under `src/affect/**`, modify `affectiveSignalSnapshot.ts` types, or introduce new builder parameters; all 64 cases in `tests/affect/**` continue to guard the adapter output shape.

## §7 回归矩阵
## §7 Regression Matrix

| 场景 / Scenario | 期望 / Expectation | 变更类别 / Change Class | 测试要求 / Test Requirement |
|---|---|---|---|
| flag-off — `JOI_LAYER1_PRODUCTION_WIRING_ENABLED` unset | runtimeContext = today (`currentUserText` + `riskMode` only) | unchanged | 既有 18 `memoryUseModeIntegration` cases 必须继续通过；既有 11 orchestrator boundary cases 必须继续通过 |
| flag-off — `JOI_LAYER1_PRODUCTION_WIRING_ENABLED="false"` | 同上 (any non-'true' disables) | unchanged | 与上同 |
| flag-on — ordinary turn；helper 仅在 `riskMode` 指示 safety 时输出 `safetyStateHint`，`currentTextFragility` / `fragileTextAnchorsHit` 始终 undefined | runtimeContext = `currentUserText` + `riskMode` (+ optional `safetyStateHint`)；ordinary turn 上 resolver 行为与 DEC-060 baseline 等价（normal / default_safe 或 partial_evidence_no_escalation） | new additive | 新增 orchestrator integration case：flag-on + ordinary turn → normal / default_safe；显式断言 `runtimeContext.currentTextFragility === undefined` 且 `runtimeContext.fragileTextAnchorsHit === undefined` |
| flag-on — `riskMode` 指示 safety 时 helper 输出 `safetyStateHint="active"` | resolver 通过 safety OR-merge 触发 firewalled / safety_state_escalation | new additive | 新增 orchestrator integration case：flag-on + safety turn → firewalled / safety_state_escalation |
| **flag-on raw fallback preserved (critical invariance)** — caller 提供 raw fragile `currentUserText`（含 DEC-060 12 锚词之一）+ sensitive record + helper 不输出 `currentTextFragility`（undefined） | resolver 通过 `hasFragileText()` raw fallback 触发 cautious / fragile_turn_over_sensitive_memory | new additive — invariance assertion | 新增 orchestrator integration case，直接证明 helper undefined 策略未破坏 GAP-10 fragile raw path；这是 DEC-061 v1 的 critical 不变性，否则 flag-on 会静默压制 raw 锚词扫描 |
| flag-on — sensitive record + derived `currentTextFragility="fragile"` (helper 升级后) | resolver 触发 cautious / fragile_turn_over_sensitive_memory | 不属于 DEC-061；OQ1 推迟到独立 DEC | 推迟至 OQ1 独立 DEC 之后再立 case；DEC-061 v1 helper 永不输出 `currentTextFragility` |
| flag-on — `consent="refuse"` 仍优先于 `safetyStateHint="active"` | firewalled / explicit_refusal | unchanged priority | 新增 orchestrator integration case 断言 priority |
| flag-off invariance — Doc 27 §3.3 fixture-like end-to-end | cautious + low_emotional_safety suppression | unchanged | 既有 `memoryUseModeIntegration` Doc 27 §3.3 case 必须继续通过 byte-equivalent |
| boundary — `memoryUseMode` / `memory_surfacing_verdict` 不外泄 | no external surface | unchanged | 既有 5 `memoryUseModeWiring` + 6 `memoryTelemetryBoundary` cases 必须继续通过 zero regression |
| **DEC-059 affect boundary — static-text scan + export-closure scan**（v0.3 新增条目） | `src/orchestrator/duplexOrchestrator.ts` 作为 DEC-061 唯一 specified consumer 被授权出现 4 个 Layer 1 token（`AffectiveSignalSnapshot` / `currentTextFragility` / `fragileTextAnchorsHit` / `V1_CAPABILITIES_DEFAULT`）+ 1 条 import from `src/affect/index.js`；不放宽 `src/types.ts` / `src/providers/interfaces.ts` / `src/contracts/**` / `src/routing/**` / `src/duplex/**` 中任何 Layer 1 token 检测；不增加任何额外 consumer；不放宽 ServerMessage / WebSocket / Unity 边界 | new minimal exception | `tests/affect/affectiveSignalSnapshotBoundary.test.ts` 允许 DEC-061 specified consumer 例外修订（增加单一 consumer + 受限 token 白名单）；其它 8 个 affect boundary case + 其它 affect 测试文件 zero modification zero regression |
| 永久冻结 — `src/types.ts` / `src/providers/interfaces.ts` / `ServerMessage` / WebSocket envelope / Unity contract | 不变 | unchanged | gate verify 静默断言；DEC-061 allowlist 永不包含这些路径 |

## §8 测试计划
## §8 Testing Plan

DEC-061 implementation 阶段必须新增**一个**集成测试文件（建议命名 `tests/orchestrator/memoryUseModeLayer1WiringIntegration.test.ts`），覆盖：

- flag-off invariance：unset / `"false"` / `"FALSE"` / `"1"` / 任何非 `"true"` 字符串都禁用，`buildMemoryContext` 返回值与今天 byte-equivalent。
- flag-on baseline：helper 默认**不输出** `currentTextFragility`、**不输出** `fragileTextAnchorsHit`（两者均保持 undefined），仅在 `riskMode` 指示 safety 时输出 `safetyStateHint="active"`，否则 `safetyStateHint` 输出 `"none"` 或保持 undefined；resolver 在 ordinary turn 上行为与 DEC-060 baseline byte-equivalent（normal / default_safe）。Case 必须显式断言 `runtimeContext.currentTextFragility === undefined` 且 `runtimeContext.fragileTextAnchorsHit === undefined`。
- **flag-on raw fallback preserved（critical invariance）**：caller 提供 raw fragile `currentUserText`（含 DEC-060 12 锚词之一）+ sensitive memory record + helper 不输出 `currentTextFragility`（undefined），resolver **必须**通过 `hasFragileText()` raw fallback 仍然触发 cautious / fragile_turn_over_sensitive_memory；该 case 直接证明 helper undefined 策略未破坏 GAP-10 fragile raw path，否则 flag-on 会静默压制 raw 锚词扫描，属于 DEC-061 v1 的 critical 不变性。
- flag-on safety：当上游 `safetyFallbackState` 指示 safety mode 时，helper 输出 `safetyStateHint="active"`，resolver 触发 firewalled / safety_state_escalation。
- flag-on consent priority：当 caller 传 `consent="refuse"` 时，无论 `safetyStateHint` 取值，resolver 仍返回 explicit_refusal（即既有优先级保持）。
- flag-on boundary：派生字段不进入 outbound `ServerMessage` / envelope（仿照既有 `memoryUseModeWiring.test.ts` 的 boundary 断言风格）。

The DEC-061 implementation must add **one** integration test file (recommended name `tests/orchestrator/memoryUseModeLayer1WiringIntegration.test.ts`), covering:

- Flag-off invariance: unset / `"false"` / `"FALSE"` / `"1"` / any non-`"true"` string disables; `buildMemoryContext` returns a value byte-equivalent to today.
- Flag-on baseline: helper emits **no** `currentTextFragility`, **no** `fragileTextAnchorsHit` (both stay undefined), and emits `safetyStateHint="active"` only when `riskMode` indicates safety; otherwise `safetyStateHint` is `"none"` or left undefined; resolver behavior on ordinary turns stays byte-equivalent to the DEC-060 baseline (normal / default_safe). The case must explicitly assert `runtimeContext.currentTextFragility === undefined` and `runtimeContext.fragileTextAnchorsHit === undefined`.
- **Flag-on raw fallback preserved (critical invariance)**: caller supplies a raw fragile `currentUserText` (containing one of the DEC-060 12 anchors) + sensitive memory record + helper leaves `currentTextFragility` undefined; the resolver **must** still trigger cautious / fragile_turn_over_sensitive_memory via the `hasFragileText()` raw fallback. This case directly proves the helper-undefined policy does not break the GAP-10 fragile raw path — otherwise flag-on would silently suppress the raw anchor scan. This is a critical invariance for DEC-061 v1.
- Flag-on safety: when upstream `safetyFallbackState` indicates safety mode, the helper emits `safetyStateHint="active"` and the resolver triggers firewalled / safety_state_escalation.
- Flag-on consent priority: when the caller passes `consent="refuse"`, regardless of `safetyStateHint`, the resolver still returns explicit_refusal (existing priority preserved).
- Flag-on boundary: derived fields never enter outbound `ServerMessage` / envelope (mirroring the boundary-assertion style of the existing `memoryUseModeWiring.test.ts`).

DEC-061 implementation **不修改**：`tests/memory/memoryUseModeResolver.test.ts`（45 cases zero regression）、`tests/memory/memoryUseModeIntegration.test.ts`（18 cases zero regression；如新增 manager-side flag-on case 则 case 应放在 orchestrator integration 文件以隔离 scope）、`tests/orchestrator/memoryUseModeWiring.test.ts`（5 boundary cases zero regression）、`tests/orchestrator/memoryTelemetryBoundary.test.ts`（6 boundary cases zero regression）、`tests/memory/memoryFirewallSurfacing.test.ts`、`tests/memory/surfacingGateIntegration.test.ts`、`tests/memory/memoryTelemetry.test.ts`、`tests/memory/memoryTelemetryIntegration.test.ts`、`tests/affect/**` 中除 `tests/affect/affectiveSignalSnapshotBoundary.test.ts` 之外的全部文件（其它 56 cases zero regression）。

**`tests/affect/affectiveSignalSnapshotBoundary.test.ts` v0.3 例外（owner 锁定，参见 §13 v0.3 changelog）**：允许 DEC-061 implementation 对该文件做**最小化** boundary-test 修订，**仅**为容纳 DEC-061 specified consumer（`src/orchestrator/duplexOrchestrator.ts` 单一文件）。具体允许的最小修改：(1) 在 export-closure scan 内增加 `src/orchestrator/duplexOrchestrator.ts` 单文件例外（不放宽 `ALLOWED_OWNERS_PREFIXES` 到整个 `src/orchestrator/**`、不放宽 `src/contracts/**` / `src/routing/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**`）；(2) 在 BOUNDARY_DIRS 静态扫描内对 `src/orchestrator/duplexOrchestrator.ts` 单文件允许出现以下且**仅以下** 4 个 DEC-061 必需 token：`AffectiveSignalSnapshot`、`currentTextFragility`、`fragileTextAnchorsHit`、`V1_CAPABILITIES_DEFAULT`；(3) 不删除任何既有 boundary case、不放宽 `src/types.ts` / `src/providers/interfaces.ts` 的绝对边界、不允许任何 Layer 1 token 进入 `ServerMessage` / WebSocket envelope / Unity-facing contract（既有 dynamic envelope payload scan + 既有 manually-injected snapshot pollution-detection case 必须继续通过 byte-equivalent）。其它 8 个既有 affect boundary case 必须继续通过 zero regression。Full-suite invariant：DEC-061 commit 前 763 passed / 1 skipped；commit 后只允许（a）`tests/orchestrator/memoryUseModeLayer1WiringIntegration.test.ts` 新增 cases，（b）`tests/affect/affectiveSignalSnapshotBoundary.test.ts` 上述最小化 specified-consumer 例外修订；其它测试文件零修改、零回归。

DEC-061 implementation does NOT modify: `tests/memory/memoryUseModeResolver.test.ts` (45 cases zero regression), `tests/memory/memoryUseModeIntegration.test.ts` (18 cases zero regression; any manager-side flag-on case should be placed in the orchestrator integration file to isolate scope), `tests/orchestrator/memoryUseModeWiring.test.ts` (5 boundary cases zero regression), `tests/orchestrator/memoryTelemetryBoundary.test.ts` (6 boundary cases zero regression), `tests/memory/memoryFirewallSurfacing.test.ts`, `tests/memory/surfacingGateIntegration.test.ts`, `tests/memory/memoryTelemetry.test.ts`, `tests/memory/memoryTelemetryIntegration.test.ts`, every file under `tests/affect/**` other than `tests/affect/affectiveSignalSnapshotBoundary.test.ts` (the remaining 56 cases stay at zero regression).

**v0.3 exception for `tests/affect/affectiveSignalSnapshotBoundary.test.ts` (owner-locked, see §13 v0.3 changelog)**: DEC-061 implementation is allowed to make a **minimal** boundary-test revision in this single file, **solely** to accommodate the DEC-061 specified consumer (`src/orchestrator/duplexOrchestrator.ts` only). The minimum allowed edits are: (1) within the export-closure scan, add a single-file exception for `src/orchestrator/duplexOrchestrator.ts` (DO NOT relax `ALLOWED_OWNERS_PREFIXES` to all of `src/orchestrator/**`; DO NOT relax `src/contracts/**` / `src/routing/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**`); (2) within the BOUNDARY_DIRS static-text scan, allow the following and **only the following** 4 DEC-061-required tokens to appear in `src/orchestrator/duplexOrchestrator.ts` only: `AffectiveSignalSnapshot`, `currentTextFragility`, `fragileTextAnchorsHit`, `V1_CAPABILITIES_DEFAULT`; (3) DO NOT delete any existing boundary case, DO NOT relax the absolute boundary on `src/types.ts` / `src/providers/interfaces.ts`, and DO NOT permit any Layer 1 token to enter `ServerMessage` / the WebSocket envelope / the Unity-facing contract (the existing dynamic envelope payload scan and the existing manually-injected snapshot pollution-detection case must keep passing byte-equivalent). The other 8 existing affect boundary cases must keep passing with zero regression. Full-suite invariant: before DEC-061 the suite shows 763 passed / 1 skipped; after DEC-061 only (a) `tests/orchestrator/memoryUseModeLayer1WiringIntegration.test.ts` may add new cases, and (b) `tests/affect/affectiveSignalSnapshotBoundary.test.ts` may carry the minimal specified-consumer exception revision above; with zero modification and zero regression in any other test file.

## §9 Frozen 路径
## §9 Frozen Path

DEC-061 必须新建 frozen exception allowlist：`scripts/gate/frozen-exceptions/DEC-061_LAYER1_TO_MEMORY_MANAGER_PRODUCTION_WIRING.txt`。允许的 frozen 文件（最小集）：

DEC-061 must create a new frozen-exception allowlist: `scripts/gate/frozen-exceptions/DEC-061_LAYER1_TO_MEMORY_MANAGER_PRODUCTION_WIRING.txt`. Allowed frozen files (minimum set):

- `src/orchestrator/duplexOrchestrator.ts`
- 仅在 §11 OQ4 决定透传派生字段进 `SurfacingContext` 时：`src/memory/memoryManager.ts` + `src/memory/memoryTypes.ts`
  Only when §11 OQ4 decides to propagate derived fields into `SurfacingContext`: `src/memory/memoryManager.ts` + `src/memory/memoryTypes.ts`

允许的 test 文件（不在 frozen pattern 内，但仍列入 allowlist 以便审计）：

Allowed test files (not in the frozen pattern, but included in the allowlist for audit):

- `tests/orchestrator/memoryUseModeLayer1WiringIntegration.test.ts`（新建）
- `tests/affect/affectiveSignalSnapshotBoundary.test.ts`（v0.3 新增；仅允许 §8 中锁定的最小化 DEC-061 specified consumer 例外修订；不允许任何其它 boundary 放宽；其它 affect 测试文件 zero modification）
  `tests/affect/affectiveSignalSnapshotBoundary.test.ts` (added in v0.3; only the minimal DEC-061 specified-consumer exception revision locked in §8 is permitted; no other boundary relaxation is allowed; every other affect test file stays at zero modification)

明确禁止（DEC-061 allowlist 永不包含）：

Explicitly forbidden (never enters the DEC-061 allowlist):

- `src/types.ts`（永久冻结）
- `src/providers/interfaces.ts`（永久冻结）
- `src/contracts/**`
- `src/routing/**`（DEC-055 锁定 `RoutingContext.memoryUseMode` 不顺手改）
- `src/duplex/**`
- `src/emotion/**`
- `src/safety/**`
- `src/memory/memoryFirewall.ts`
- `src/memory/memoryTelemetry.ts`
- `src/memory/memoryUseModeResolver.ts`（DEC-060 已锁定；DEC-061 不再改）
- `src/affect/**`（DEC-059 锁定；DEC-061 不改 Layer 1）
- `tests/affect/**` 中除 `tests/affect/affectiveSignalSnapshotBoundary.test.ts` 之外的全部文件（v0.3 例外**仅限**该单一 boundary 文件；其它 affect 测试不可修改）
  Every file under `tests/affect/**` other than `tests/affect/affectiveSignalSnapshotBoundary.test.ts` (the v0.3 exception is **strictly limited** to that single boundary file; no other affect test file may be modified)
- `Docs/DOC_MANIFEST.json`（Doc 42 manifest 登记由后续独立 governance commit 完成）
- Doc 27 / 28 / 35 / 36 / 37 / 38 / 39 / 40 / 41 / 42 正文（包括本 memo 自身 —— DEC-061 implementation 不再修改 Doc 42 v0.3 正文）
  Doc 27 / 28 / 35 / 36 / 37 / 38 / 39 / 40 / 41 / 42 bodies (including this memo itself — the DEC-061 implementation commit does NOT further modify the Doc 42 v0.3 body)
- `Docs/Manus_Reports/**`
- `package.json` / `CHANGELOG.md`
- 任何 fixture / `.env` / `artifacts/` / `logs/` / untracked Walla WEM 文件

## §10 数据治理
## §10 Data Governance

DEC-061 v1 wiring 不引入任何新数据源：helper 在 v1 锁定为不接真实多模态信号、不做 raw-text 启发式（OQ1 推迟到独立 DEC），且只读 `DuplexOrchestrator` 内已存在的 in-process turn metadata（如 `riskMode` / `safetyFallbackState`）。

数据等级（`dataClass`）分层：

- **D0 — synthetic fixture / pure placeholder**：仅用于测试 fixture、单元测试中手写 `AffectiveSignalSnapshot`、文档示例；这些不进入 production 路径。
- **D2 — production code path internal-only runtime metadata**：由 `runtimeContext` / `safetyFallbackState` / turn metadata 派生出的、helper 在 production 路径上构造的 `AffectiveSignalSnapshot` 与派生 `safetyStateHint`，属 process-local、用毕即 GC、不写盘、不外泄、不进 telemetry、不进 training dataset。这是 DEC-061 v1 helper 在 production 路径上构造的 `AffectiveSignalSnapshot` 的 `dataClass` 锁定值。
- **D3 / D4 / D5 / D6**：DEC-061 v1 **全部禁止**——禁止真实用户文本以外的任何新数据源、禁止 raw audio / video / image / biometric、禁止 training dataset 构造、禁止跨会话存储新派生 artifact、禁止外泄。

既有 raw `currentUserText` 仍仅在 `MemoryUseModeSignalSnapshot` 内、由 caller 责任保管，分类不变（与 DEC-060 前后字节级一致）。`currentTextFragility` 与 `fragileTextAnchorsHit` 在 v1 不输出（保持 undefined），因此 helper **不引入任何新的 raw-text 处理责任**；任何让 helper 未来读取 raw text 做锚词扫描（潜在 D1 / D2 边界变更）或引入真实多模态信号（任一 D3 / D4 / D5 / D6）的升级，必须另立 design memo + 独立 DEC，并必须在升级前关闭对应 Doc 39 §15 readiness gate；不属于 DEC-061 scope。

DEC-061 v1 wiring introduces no new data source: the helper is locked to ingest no real multimodal signal, perform no raw-text heuristic in v1 (deferred to a separate DEC under OQ1), and read only in-process turn metadata already present in `DuplexOrchestrator` (such as `riskMode` / `safetyFallbackState`).

Data-class (`dataClass`) layering:

- **D0 — synthetic fixture / pure placeholder**: only used inside test fixtures, unit-test hand-written `AffectiveSignalSnapshot`, and documentation examples; never enters the production path.
- **D2 — production code path internal-only runtime metadata**: the `AffectiveSignalSnapshot` and the derived `safetyStateHint` built by the helper on the production path from `runtimeContext` / `safetyFallbackState` / turn metadata; process-local, GCed after use, never written to disk, never leaked, never entered into telemetry, never entered into any training dataset. This is the locked `dataClass` value for the helper-built `AffectiveSignalSnapshot` on the production path in DEC-061 v1.
- **D3 / D4 / D5 / D6**: **fully forbidden in DEC-061 v1** — no new data source beyond the existing real-user text, no raw audio / video / image / biometric, no training-dataset construction, no cross-session storage of new derived artifacts, no external leakage.

The existing raw `currentUserText` remains inside `MemoryUseModeSignalSnapshot` under caller responsibility with no classification change (byte-equivalent before and after DEC-060). `currentTextFragility` and `fragileTextAnchorsHit` are not emitted in v1 (stay undefined), so the helper **introduces no new raw-text handling responsibility**; any future upgrade that lets the helper read raw text for anchor scanning (a potential D1 / D2 boundary change) or that ingests real multimodal signals (any of D3 / D4 / D5 / D6) must be authorized by a separate design memo and a separate DEC, and must close the corresponding Doc 39 §15 readiness gate before the upgrade; it is not in DEC-061 scope.

DEC-061 不启用 real-user telemetry、不启动多模态采集（mic / camera / facial / gaze / posture / proximity 全部未接入）、不构建训练数据集（D6 不存在）、不接入 vendor、不调用 LLM / TTS / ASR、不发起任何网络请求、不写盘外资源、不让 Layer 1 snapshot 外泄到 `ServerMessage` / WebSocket / Unity-facing contract。Doc 39 §15 的 14 项 readiness gate 在 DEC-061 v1 期间保持全闭；任何 gate 关闭都必须由独立 DEC + 单独 owner 决策走流程。

DEC-061 enables no real-user telemetry, starts no multimodal capture (mic / camera / facial / gaze / posture / proximity all uningested), builds no training dataset (D6 does not exist), integrates no vendor, calls no LLM / TTS / ASR, performs no network request, writes no disk resource, and does not leak any Layer 1 snapshot into `ServerMessage` / WebSocket / the Unity-facing contract. The 14 readiness gates in Doc 39 §15 stay fully closed during DEC-061 v1; any gate closure must go through a separate DEC + a separate owner decision.

## §11 待 owner 决策
## §11 Open Questions

OQ1. `currentTextFragility` 在 DEC-061 v1 helper 输出中**始终 undefined**；未来某个 release 是否可以让 helper 输出 `currentTextFragility`？本 memo 锁定 v1 一律不输出，理由：(a) DEC-060 §5 已锁定派生 `"none"` 会压制 raw 锚词扫描，因此若默认输出 `"none"` 会破坏 flag-on 下既有 GAP-10 fragile raw path；(b) 输出 `"fragile"` 或 `"soft"` 需要独立 fragility 证据来源——要么 raw-text 锚词扫描（必然让 orchestrator 持有 raw text 启发式责任，潜在触发 Doc 39 §15 D1 处理 gate），要么真正 Layer 1 multimodal signal（必然触发 Doc 39 §15 D3 / D4 / D5 readiness gate）。任何让 helper 输出 `currentTextFragility` 的升级路径都必须另立 design memo + 新独立 DEC，并先关闭对应 Doc 39 §15 readiness gate；不属于 DEC-061。同理，任何让 helper 输出 `fragileTextAnchorsHit` 的升级路径也必须独立立案。

OQ1. `currentTextFragility` is **always undefined** in the DEC-061 v1 helper output; should a future release ever let the helper emit `currentTextFragility`? This memo locks v1 to never emit it, for two reasons: (a) DEC-060 §5 already locks derived `"none"` to suppress the raw anchor scan, so a default emission of `"none"` would break the existing GAP-10 fragile raw path under flag-on; (b) emitting `"fragile"` or `"soft"` requires an independent fragility evidence source — either raw-text anchor scanning (which forces the orchestrator to take on raw-text heuristic responsibility and potentially triggers the Doc 39 §15 D1 handling gate) or a real Layer 1 multimodal signal (which necessarily triggers Doc 39 §15 D3 / D4 / D5 readiness gates). Any upgrade path that lets the helper emit `currentTextFragility` must be authorized by a separate design memo and a separate new DEC, and must first close the corresponding Doc 39 §15 readiness gate; it is not part of DEC-061. By the same reasoning, any upgrade that lets the helper emit `fragileTextAnchorsHit` must also be authorized separately.

OQ2. Feature flag 命名是否锁定为 `JOI_LAYER1_PRODUCTION_WIRING_ENABLED`？候选替代命名：`JOI_MEMORY_LAYER1_WIRING_ENABLED` / `JOI_AFFECTIVE_LAYER1_PRODUCTION_ENABLED`。本 memo 推荐第一个，与 GAP-09 `JOI_SURFACING_GATE_ENABLED` 命名风格对齐。

OQ2. Is the feature flag locked to `JOI_LAYER1_PRODUCTION_WIRING_ENABLED`? Candidate alternatives: `JOI_MEMORY_LAYER1_WIRING_ENABLED` / `JOI_AFFECTIVE_LAYER1_PRODUCTION_ENABLED`. This memo recommends the first, aligned with the GAP-09 `JOI_SURFACING_GATE_ENABLED` naming style.

OQ3. Helper 在 production 路径上构造的 `AffectiveSignalSnapshot` 的 `dataClass` 锁定为 `"D2"`（internal-only runtime metadata），`sourceMode="runtime_heuristic"`，`governanceMode="dev_only"`，process-local 用毕即 GC，与 §10 数据治理分层一致。纯测试 fixture 与单元测试手写 snapshot 仍标 `"D0"`（synthetic placeholder）。DEC-061 v1 **严禁** `"D3"` / `"D4"` / `"D5"` / `"D6"`——禁止真实用户文本以外的新数据源、禁止 raw audio / video / image / biometric、禁止 training data；Doc 39 §15 readiness gates 在 DEC-061 v1 期间保持全闭。如未来需要把 helper 升级到读取 raw text 做锚词扫描（潜在 D1 / D2 边界变更）或引入真实多模态信号（任一 D3 / D4 / D5 / D6），必须另立 design memo + 独立 DEC，且必须在 §10 内补充 Doc 39 §15 对应 readiness gate 的关闭义务说明；不属于 DEC-061 scope。

OQ3. The `dataClass` of the `AffectiveSignalSnapshot` built by the helper on the production path is locked to `"D2"` (internal-only runtime metadata) in v1, with `sourceMode="runtime_heuristic"`, `governanceMode="dev_only"`, process-local and GCed after use, consistent with the §10 data-governance layering. Pure test fixtures and unit-test hand-written snapshots remain `"D0"` (synthetic placeholder). DEC-061 v1 **strictly forbids** `"D3"` / `"D4"` / `"D5"` / `"D6"` — no new data source beyond existing real-user text, no raw audio / video / image / biometric, no training data; Doc 39 §15 readiness gates remain fully closed during DEC-061 v1. Any future upgrade that lets the helper read raw text for anchor scanning (a potential D1 / D2 boundary change) or that ingests real multimodal signals (any of D3 / D4 / D5 / D6) must be authorized by a separate design memo and a separate DEC, and must add the corresponding Doc 39 §15 readiness-gate closure obligations in §10; it is not in DEC-061 scope.

OQ4. 是否同时扩展 `MemoryManager.buildSurfacingContext` 让 `SurfacingContext` 也透传三个派生字段？本 memo 推荐"暂不"——v1 只把派生字段送到 resolver，使其能驱动决策即可；让 `SurfacingContext` / `MemoryFirewall.surfacingCheck` 消费派生字段属于 GAP-09 score 算法的扩展，应由独立 DEC 立案。如 owner 决定 v1 就扩，则 DEC-061 allowlist 需要包含 `memoryManager.ts` + `memoryTypes.ts`，且必须新增 `SurfacingContext` 端到端 boundary case。

OQ4. Should `MemoryManager.buildSurfacingContext` be simultaneously extended so that `SurfacingContext` also carries the three derived fields? This memo recommends "not yet" — v1 forwards derived fields only to the resolver, which is enough to drive decisions; letting `SurfacingContext` / `MemoryFirewall.surfacingCheck` consume derived fields is a GAP-09 scoring-algorithm extension and should be authorized by a separate DEC. If the owner decides to extend in v1, the DEC-061 allowlist must include `memoryManager.ts` + `memoryTypes.ts`, and a new `SurfacingContext` end-to-end boundary case must be added.

OQ5. Doc 42 manifest 登记时机：本 memo 建议参照 Doc 38 / Doc 41 模式，由 DEC-061 implementation 会话之前的一次独立 governance commit（与可能的 DEC-060 allowlist archival 合并）完成；不在 DEC-061 implementation commit 内混合。

OQ5. When to register Doc 42 in `Docs/DOC_MANIFEST.json`: this memo recommends following the Doc 38 / Doc 41 pattern with a separate governance commit before the DEC-061 implementation session (optionally merged with a possible DEC-060 allowlist archival); not mixed into the DEC-061 implementation commit.

OQ6. TML interaction model 不进入 DEC-061 scope（重申）：TML 仍仅为 research candidate，不引入任何字段到 `MemoryUseModeSignalSnapshot` / `AffectiveSignalSnapshot` / `RoutingContext` / `ServerMessage` / Unity contract；如未来需要研究 TML Interaction Hint Spike，必须按 `Docs/Manus_Reports/TML_Interaction_Model_Research_Index.md` §4 路径独立立案。

OQ6. TML interaction model is excluded from DEC-061 scope (restated): TML remains a research candidate only and introduces no field into `MemoryUseModeSignalSnapshot` / `AffectiveSignalSnapshot` / `RoutingContext` / `ServerMessage` / the Unity contract; if a TML Interaction Hint Spike is ever pursued, it must be authorized separately following the `Docs/Manus_Reports/TML_Interaction_Model_Research_Index.md` §4 path.

## §12 非目标
## §12 Non-goals

- 不实施代码；本 memo 不创建任何 `src/**` / `tests/**` / `scripts/**` / `DECISION_LOG.md` / `Docs/DOC_MANIFEST.json` 改动。
  No implementation; this memo creates no `src/**` / `tests/**` / `scripts/**` / `DECISION_LOG.md` / `Docs/DOC_MANIFEST.json` change.
- 不修改任何永久冻结路径（`src/types.ts` / `src/providers/interfaces.ts` / `ServerMessage` / WebSocket envelope / Unity contract）；不修改 `src/routing/**` / `src/contracts/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**` / `src/affect/**` / `src/memory/memoryFirewall.ts` / `src/memory/memoryTelemetry.ts` / `src/memory/memoryUseModeResolver.ts`。
  Does not modify any permanently-frozen path (`src/types.ts` / `src/providers/interfaces.ts` / `ServerMessage` / WebSocket envelope / Unity contract); does not modify `src/routing/**` / `src/contracts/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**` / `src/affect/**` / `src/memory/memoryFirewall.ts` / `src/memory/memoryTelemetry.ts` / `src/memory/memoryUseModeResolver.ts`.
- 不接收真实用户数据；不启动多模态采集；不构建训练数据集；不引入 classifier / VAD / MoE；不调 vendor / LLM / TTS / ASR；不发起任何网络请求；不写盘外资源。
  No real-user data ingestion; no multimodal capture; no training dataset; no classifier / VAD / MoE; no vendor / LLM / TTS / ASR; no network request; no disk write.
- 不启用 real-user telemetry；不开启 envelope / WebSocket / Unity 任何新字段；不暴露派生字段到 product channel。
  No real-user telemetry enabled; no new envelope / WebSocket / Unity field opened; no derived-field exposure to any product channel.
- 不主张 Scenario 3.3 passed / Round-2A completed / official measurement / legal compliance（PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法）；本 memo 不是法律意见。
  Does not claim Scenario 3.3 passed / Round-2A completed / official measurement / legal compliance (PIPL / DSL / CSL / Generative-AI Interim Measures); this memo is not legal advice.
- 不消耗 DEC-061 编号；不预授权 DEC-061 implementation 会话；不预授权任何后续 DEC（如可能的 SurfacingContext 扩展 DEC、helper raw-text 升级 DEC、TML spike DEC 等）。
  Does not consume the DEC-061 number; does not pre-authorize the DEC-061 implementation session; does not pre-authorize any subsequent DEC (such as a possible SurfacingContext extension DEC, a helper raw-text upgrade DEC, or a TML spike DEC).

## §13 变更记录
## §13 Change Log

- v0.1 — 初稿，DEC-061 前置设计 memo；基线 `86c9163`；锁定 Approach B style additive production wiring + `JOI_LAYER1_PRODUCTION_WIRING_ENABLED` 默认 false；6 项 Open Questions 待 owner 决策。
  v0.1 — initial draft, pre-implementation design memo for DEC-061; baseline `86c9163`; locks Approach B style additive production wiring + `JOI_LAYER1_PRODUCTION_WIRING_ENABLED` default false; 6 Open Questions pending owner decision.
- v0.2 — owner review 后修订，修正两个 blocking issues 与一个 §0 小修：(1) v1 helper **不再输出** `currentTextFragility` / `fragileTextAnchorsHit`（两者均保持 undefined）；flag-on v1 仅 additive merge `safetyStateHint`，以保留 resolver 对 raw `currentUserText` 的 fragile fallback 通路（否则 DEC-060 §5 派生 `"none"` 压制语义会破坏 flag-on 下既有 GAP-10 fragile raw path）；OQ1 同步重写，明确任何 `currentTextFragility` 输出升级必须另立 design memo + 独立 DEC + 关闭对应 Doc 39 §15 readiness gate；(2) helper 在 production 路径上构造的 `AffectiveSignalSnapshot` `dataClass` 锁定为 `"D2"`（internal-only runtime metadata，process-local 用毕即 GC），纯测试 fixture 仍为 `"D0"`；DEC-061 v1 严禁 D3 / D4 / D5 / D6；OQ3 同步重写；§10 数据治理重排为 D0 / D2 / D3-D6 三段分层；(3) §0 process.env 措辞细化为「本 memo 不访问 `process.env`；未来 DEC-061 implementation 仅可通过 isolated feature-flag helper 读取 `JOI_LAYER1_PRODUCTION_WIRING_ENABLED`，且 flag 默认 false」。§7 regression matrix 与 §8 testing plan 同步新增「flag-on raw fallback preserved (critical invariance)」case，明确 caller 提供 raw fragile `currentUserText` + sensitive memory + helper undefined → resolver 仍走 `hasFragileText()` raw fallback → cautious / fragile_turn_over_sensitive_memory；并把原 ordinary turn case 改为显式断言 `runtimeContext.currentTextFragility === undefined` 且 `runtimeContext.fragileTextAnchorsHit === undefined`。基线仍为 `86c9163`；TML 仍 out of scope（OQ6）；SurfacingContext 仍暂不扩展（OQ4）；Doc 42 manifest 仍由独立 governance commit 登记（OQ5）；OQ2 flag 命名推荐不变。
  v0.2 — revised after owner review, addressing two blocking issues and one §0 minor fix: (1) the v1 helper **no longer emits** `currentTextFragility` / `fragileTextAnchorsHit` (both stay undefined); flag-on v1 only additively merges `safetyStateHint`, preserving the resolver's raw-`currentUserText` fragile fallback path (otherwise DEC-060 §5's derived-`"none"` suppression semantic would break the existing GAP-10 fragile raw path under flag-on); OQ1 is rewritten accordingly, making clear that any upgrade emitting `currentTextFragility` requires a separate design memo + a separate DEC + closure of the corresponding Doc 39 §15 readiness gate; (2) the `dataClass` of the helper-built `AffectiveSignalSnapshot` on the production path is locked to `"D2"` (internal-only runtime metadata, process-local and GCed after use); pure test fixtures remain `"D0"`; DEC-061 v1 strictly forbids D3 / D4 / D5 / D6; OQ3 is rewritten accordingly; §10 data governance is restructured into D0 / D2 / D3-D6 three-tier layering; (3) §0 process.env wording is refined to "this memo does not read `process.env`; a future DEC-061 implementation may only read `JOI_LAYER1_PRODUCTION_WIRING_ENABLED` through an isolated feature-flag helper, with the flag defaulting to false". §7 regression matrix and §8 testing plan add a "flag-on raw fallback preserved (critical invariance)" case, explicitly proving that caller-supplied raw fragile `currentUserText` + sensitive memory + helper-undefined → resolver still triggers cautious / fragile_turn_over_sensitive_memory via `hasFragileText()` raw fallback; and the original ordinary-turn case is amended to explicitly assert `runtimeContext.currentTextFragility === undefined` and `runtimeContext.fragileTextAnchorsHit === undefined`. Baseline remains `86c9163`; TML remains out of scope (OQ6); SurfacingContext remains not-yet-extended (OQ4); Doc 42 manifest still registered via a separate governance commit (OQ5); OQ2 flag-naming recommendation unchanged.
- v0.3 — owner review 后修订，仅修正一个 implementation-time blocker：v0.2 §7 / §8 锁定 `tests/affect/**`（64 cases zero regression）与 §9 frozen 路径段把 `src/affect/**` 列入禁修目录，但 DEC-059 时期写入 `tests/affect/affectiveSignalSnapshotBoundary.test.ts` 的两个 boundary 断言（static-text scan 的 `BOUNDARY_DIRS` 包含 `src/orchestrator/` + export-closure scan 的 `ALLOWED_OWNERS_PREFIXES` 仅含 `src/affect/` 与 `tests/affect/`）与 v0.2 OQ-A Option 1 锁定的"orchestrator 必须 import `src/affect/index.js` 并文档化派生字段名"在结构上不兼容；在 v0.2 现有 scope 下 DEC-061 implementation 必然引发 2 个 affect boundary case 回归，违反 v0.2 §8 的 zero-regression lock。v0.3 唯一变更：(a) §7 regression matrix 新增"DEC-059 affect boundary — static-text scan + export-closure scan"一行，授权 `src/orchestrator/duplexOrchestrator.ts` 作为 DEC-061 唯一 specified consumer 出现 4 个受限 token（`AffectiveSignalSnapshot` / `currentTextFragility` / `fragileTextAnchorsHit` / `V1_CAPABILITIES_DEFAULT`）+ 1 条 import；(b) §8 testing plan 把 `tests/affect/**`（64 cases zero regression）改为「除 `tests/affect/affectiveSignalSnapshotBoundary.test.ts` 之外的 56 cases zero regression + 该单一 boundary 文件允许 v0.3 锁定的最小化 specified-consumer 例外修订」；(c) §9 frozen 路径段允许的 test 文件增加 `tests/affect/affectiveSignalSnapshotBoundary.test.ts`，明确禁止段增加「`tests/affect/**` 中除该单一文件外全部禁修」，并补一句「Doc 42 v0.3 本 memo 自身在 DEC-061 implementation commit 中不再修改」。v0.3 不改 §1 / §2 / §3 / §4 / §5 / §6 / §10 / §11 / §12 中任何一个字；不放宽 `src/types.ts` / `src/providers/interfaces.ts` / `src/contracts/**` / `src/routing/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**` / `src/affect/**` / `src/memory/**` 任意一处；不放宽 ServerMessage / WebSocket envelope / Unity-facing contract；不允许 Layer 1 信号外泄到任何 product channel；其它 8 个 affect boundary case 必须继续通过 zero regression；既有 dynamic envelope payload scan + manually-injected snapshot pollution-detection 必须继续通过 byte-equivalent；TML 仍 out of scope（OQ6）；SurfacingContext 仍暂不扩展（OQ4）；Doc 42 manifest 仍由独立 governance commit 登记（OQ5，已在 commit `4a1d6a9` 完成）；OQ1 / OQ2 / OQ3 / OQ-A / OQ-B / OQ-C 决策不变；本 v0.3 不消耗 DEC-061 编号，仍仅是 pre-implementation 设计 memo。基线 commit：`4a1d6a9`（Governance Record — Register Doc 42 in DOC_MANIFEST）；v0.2 正文 commit：`1a6ca0c`。
  v0.3 — revised after owner review, addressing exactly one implementation-time blocker: v0.2 §7 / §8 locked `tests/affect/**` at 64 cases zero regression and §9 listed `src/affect/**` as do-not-modify, but the two DEC-059-era boundary assertions in `tests/affect/affectiveSignalSnapshotBoundary.test.ts` (the static-text scan whose `BOUNDARY_DIRS` includes `src/orchestrator/`, and the export-closure scan whose `ALLOWED_OWNERS_PREFIXES` is restricted to `src/affect/` and `tests/affect/`) are structurally incompatible with v0.2's OQ-A Option 1 lock that "the orchestrator must import from `src/affect/index.js` and document the derived field names"; under v0.2's existing scope, DEC-061 implementation inevitably triggers 2 affect boundary case regressions, violating v0.2 §8's zero-regression lock. v0.3 makes only these changes: (a) §7 regression matrix gains one new row "DEC-059 affect boundary — static-text scan + export-closure scan", authorising `src/orchestrator/duplexOrchestrator.ts` as the sole DEC-061 specified consumer to carry 4 restricted tokens (`AffectiveSignalSnapshot` / `currentTextFragility` / `fragileTextAnchorsHit` / `V1_CAPABILITIES_DEFAULT`) plus 1 import; (b) §8 testing plan rewrites `tests/affect/**` (64 cases zero regression) into "56 cases zero regression across `tests/affect/**` other than `tests/affect/affectiveSignalSnapshotBoundary.test.ts` + the v0.3-locked minimal specified-consumer exception revision permitted on that single boundary file"; (c) §9 frozen-path section adds `tests/affect/affectiveSignalSnapshotBoundary.test.ts` to the allowed test files, adds "every other file under `tests/affect/**` stays forbidden", and adds "the DEC-061 implementation commit does NOT further modify the Doc 42 v0.3 body itself". v0.3 does NOT change a single character of §1 / §2 / §3 / §4 / §5 / §6 / §10 / §11 / §12; does NOT relax `src/types.ts` / `src/providers/interfaces.ts` / `src/contracts/**` / `src/routing/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**` / `src/affect/**` / `src/memory/**` anywhere; does NOT relax `ServerMessage` / the WebSocket envelope / the Unity-facing contract; does NOT permit Layer 1 signal leakage into any product channel; the other 8 affect boundary cases must keep passing with zero regression; the existing dynamic envelope payload scan and the manually-injected snapshot pollution-detection case must keep passing byte-equivalent; TML remains out of scope (OQ6); SurfacingContext remains not-yet-extended (OQ4); Doc 42 manifest registration is still owned by the separate governance commit (OQ5, completed in commit `4a1d6a9`); decisions on OQ1 / OQ2 / OQ3 / OQ-A / OQ-B / OQ-C are unchanged; this v0.3 does NOT consume the DEC-061 number and remains a pre-implementation design memo. Baseline commit: `4a1d6a9` (Governance Record — Register Doc 42 in DOC_MANIFEST); the v0.2 body commit: `1a6ca0c`.
