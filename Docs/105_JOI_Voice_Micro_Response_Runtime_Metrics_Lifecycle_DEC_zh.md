# Doc 105 — JOI 微响应运行期指标生命周期 DEC / JOI Micro-response Runtime Metrics Lifecycle DEC

状态：Accepted · DEC-094 · Docs-only · No implementation。

Status: Accepted · DEC-094 · Docs-only · No implementation.

日期：2026-06-04。

Date: 2026-06-04.

关联 WP：`WP-VOICE-DUPLEX-09D-MICRO-RESPONSE-RUNTIME-METRICS-LIFECYCLE-DEC`。

Related WP: `WP-VOICE-DUPLEX-09D-MICRO-RESPONSE-RUNTIME-METRICS-LIFECYCLE-DEC`.

基线：`5e45631`。

Baseline: `5e45631`.

## 1. 背景 / Context

08Q 已提供 micro-response dry-run trace metrics collector，08W 已提供 redaction-safe `source="runtime_export"` summary exporter，DEC-092 已给 `debug_snapshot.payload` 建立可扩展的 `diagnostics` envelope，09A 已提供 `diagnostics.micro_response` adapter，09C 已实现“已有预计算 summary 时才附加”的 internal-only wiring。

08Q already provides the micro-response dry-run trace metrics collector, 08W provides the redaction-safe `source="runtime_export"` summary exporter, DEC-092 gives `debug_snapshot.payload` an extensible `diagnostics` envelope, 09A provides the `diagnostics.micro_response` adapter, and 09C implements internal-only wiring that attaches a summary only when an already precomputed summary is supplied.

当前缺口是 live runtime 中没有微响应指标 collector 的 lifecycle：没有明确每个 session 是否拥有独立 collector、谁负责创建、何时 reset / dispose、哪些路径可以写入 dry-run trace、以及 `debug_snapshot` 何时可以读取 summary。

The current gap is that the live runtime has no lifecycle for a micro-response metrics collector: it is not yet defined whether each session owns its own collector, who creates it, when it resets / disposes, which paths may write dry-run traces, or when `debug_snapshot` may read a summary.

本 DEC 只决定 lifecycle 边界，不实现 runtime lifecycle，不接 scheduler，不改 WebSocket schema，不新增 endpoint，不播放音频，也不改变 09C 已落地的 precomputed summary helper。

This DEC only decides the lifecycle boundary. It implements no runtime lifecycle, connects no scheduler, changes no WebSocket schema, adds no endpoint, plays no audio, and does not change the 09C precomputed summary helper that already landed.

## 2. 问题 / Problem

如果没有 lifecycle DEC，后续 09E 可能会把 collector 做成 global singleton、在 `debug_snapshot` 请求时临时创建、或让 scheduler 自动写 metrics。这些方向会带来 session 泄漏、跨用户指标串扰、snapshot request side effect、以及 micro-response dry-run 被误解为 playback approval 的风险。

Without a lifecycle DEC, a future 09E could accidentally make the collector a global singleton, create it during `debug_snapshot` requests, or let the scheduler write metrics automatically. Those directions would create risks of session leakage, cross-user metric bleed, snapshot-request side effects, and dry-run micro-response metrics being misunderstood as playback approval.

项目需要一个先行决策：collector 应该按 session 隔离，还是 process-global；创建与清理由谁负责；写入权限是否仅限 future authorized dry-run instrumentation；debug snapshot 是读取已有 summary，还是可以触发计算。

The project needs an upfront decision: whether the collector is per-session or process-global; who owns creation and cleanup; whether writes are limited to future authorized dry-run instrumentation; and whether debug snapshot only reads an existing summary or may trigger computation.

## 3. 只读发现 / Readonly Findings

`SessionManager` 已经通过 `sessions.ensure(sessionId, mode)` 与 `snapshot(sessionId)` 建立 per-session state boundary，但没有 extension bag，也没有 micro-response collector holder。

`SessionManager` already provides a per-session state boundary through `sessions.ensure(sessionId, mode)` and `snapshot(sessionId)`, but it has no extension bag and no micro-response collector holder.

`DuplexOrchestrator` 是当前 runtime lifecycle 的自然 owner：它调用 `startSession(...)`、维护 per-session maps，并在 `cleanupSession(...)` 清理多个 per-session holder；但当前没有微响应 metrics cleanup。

`DuplexOrchestrator` is the natural current owner for runtime lifecycle: it calls `startSession(...)`, keeps several per-session maps, and clears multiple per-session holders in `cleanupSession(...)`; however, it currently has no micro-response metrics cleanup.

`createDebugSnapshotPayload(session, diagnostics?)` 已支持 namespaced redaction-safe diagnostics，但 `sendDebugSnapshot(...)` 与 WebSocket `debug_snapshot` path 当前都不传 diagnostics。

`createDebugSnapshotPayload(session, diagnostics?)` already supports namespaced redaction-safe diagnostics, but `sendDebugSnapshot(...)` and the WebSocket `debug_snapshot` path do not currently pass diagnostics.

09C 的 `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY` gate 与 attachment helper 只处理 already authorized / precomputed / redaction-safe summary，不负责生成 live summary，也不拥有 collector lifecycle。

The 09C `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY` gate and attachment helper only handle an already authorized / precomputed / redaction-safe summary. They do not generate a live summary and do not own collector lifecycle.

08Q / 08W 的 collector 与 exporter 是纯内存、dry-run-only、redaction-safe 的 primitives；它们没有 runtime owner，也不读取音频、文本原文、OPC 路径或 provider raw logs。

The 08Q / 08W collector and exporter are in-memory, dry-run-only, redaction-safe primitives. They have no runtime owner and do not read audio, raw text, OPC paths, or provider raw logs.

`evaluateMicroResponseDryRunSchedule(...)` 仍只在 voice module 与 tests 中出现；runtime 尚未接入 scheduler，也没有自动写入 live dry-run metrics。

`evaluateMicroResponseDryRunSchedule(...)` still appears only in the voice module and tests. The runtime has not integrated the scheduler and does not automatically write live dry-run metrics.

## 4. 选项 / Options

**Option A：只保留 manual / precomputed summary。** 该方案最安全，但会让 09C 永远停在“外部调用方自己传入 summary”的层级，无法给真实 runtime dry-run instrumentation 提供 session lifecycle。

**Option A: keep manual / precomputed summary only.** This is the safest option, but it keeps 09C permanently at the level where an external caller supplies the summary and gives future real runtime dry-run instrumentation no session lifecycle.

**Option B：per-session lifecycle。** 每个 runtime session 拥有独立 collector，由 runtime lifecycle owner 创建、读取、reset、dispose；写入只能来自后续授权的 dry-run instrumentation；snapshot 只能读取已经存在的 summary。这是推荐的 staged future direction。

**Option B: per-session lifecycle.** Each runtime session owns an isolated collector, created, read, reset, and disposed by the runtime lifecycle owner; writes may only come from later authorized dry-run instrumentation; snapshot may only read an already existing summary. This is the recommended staged future direction.

**Option C：global process collector。** 该方案实现简单，但会引入跨 session 串扰、清理困难、debug snapshot 归属不清、以及 future multi-user/runtime shard 扩展风险，因此不推荐。

**Option C: global process collector.** This is simple to implement, but it introduces cross-session bleed, difficult cleanup, unclear debug snapshot ownership, and future multi-user / runtime-shard risks, so it is not recommended.

**Option D：`debug_snapshot` request-time 创建 collector。** 该方案可作为 fallback 只读空 summary，但不能作为主路径；snapshot request 不应创建 scheduler-side effects，也不能把“没有 holder”误转换成 live metrics。

**Option D: create the collector at `debug_snapshot` request time.** This can be a fallback for an empty read-only summary, but not the main path; snapshot requests must not create scheduler side effects or convert "no holder" into live metrics.

**Option E：runtime dry-run scheduler 自动写 metrics。** 该方案最终可能需要，但会触发 scheduler / provider / mixer / no-self-trigger / runtime behavior 边界，必须由独立 DEC 和实施 WP 决定。

**Option E: runtime dry-run scheduler writes metrics automatically.** This may eventually be needed, but it crosses scheduler / provider / mixer / no-self-trigger / runtime-behavior boundaries and must be decided by a separate DEC and implementation WP.

**Option F：playback-coupled lifecycle。** 该方案将 metrics lifecycle 绑定到音频播放或 client event，直接越过 micro-response playback、mixer、AEC/no-self-trigger 和 WebSocket contract 边界，拒绝。

**Option F: playback-coupled lifecycle.** This binds metrics lifecycle to audio playback or client events, directly crossing micro-response playback, mixer, AEC/no-self-trigger, and WebSocket contract boundaries, and is rejected.

## 5. 决策 / Decision

接受 **Option B：per-session lifecycle** 作为未来主方向；保留 Option A / 09C precomputed summary 作为当前已落地的安全 baseline；允许 Option D 仅作为“缺 holder 时返回 absent / empty / no-op”的 fallback；拒绝 Option C 与 Option F；Option E 延后到独立 scheduler instrumentation DEC。

Adopt **Option B: per-session lifecycle** as the future main direction; retain Option A / the 09C precomputed summary path as the current safe baseline; allow Option D only as an "absent / empty / no-op when the holder is missing" fallback; reject Option C and Option F; defer Option E to a separate scheduler instrumentation DEC.

09E 的 first implementation scope 应该只是 inert per-session lifecycle holder / record-only surface，默认 disabled。它可以建立 collector holder、read/reset/dispose API、redaction-safe export API 和 tests，但不能把 scheduler 自动接进来。

The first 09E implementation scope should be only an inert per-session lifecycle holder / record-only surface, disabled by default. It may establish the collector holder, read/reset/dispose APIs, redaction-safe export APIs, and tests, but must not automatically connect the scheduler.

自动 dry-run scheduler write、provider evaluation、mixer policy evaluation、no-self-trigger evaluation、以及 `debug_snapshot` live summary wiring 都必须分别经过后续授权。

Automatic dry-run scheduler writes, provider evaluation, mixer policy evaluation, no-self-trigger evaluation, and `debug_snapshot` live summary wiring all require later authorization.

## 6. 生命周期规则 / Lifecycle Rules

collector ownership 应归属于 runtime session lifecycle，而不是 browser client、Debug Console、global module singleton 或 scheduler module singleton。具体实现可由 `DuplexOrchestrator` 直接持有 per-session registry，或由一个注入到 orchestrator 的 dedicated lifecycle object 持有。

Collector ownership belongs to the runtime session lifecycle, not to the browser client, Debug Console, a global module singleton, or a scheduler module singleton. A concrete implementation may either let `DuplexOrchestrator` directly hold a per-session registry or inject a dedicated lifecycle object into the orchestrator.

初始化必须显式：future 09E 只能在 session start / ensure path 或 authorized lifecycle access path 中创建 holder；默认 gate 未开启时必须 absent / no-op。

Initialization must be explicit: future 09E may only create the holder in the session start / ensure path or in an authorized lifecycle access path; when the default gate is not enabled it must remain absent / no-op.

reset 必须是 per-session 操作，只能清理该 session 的 collector；不得清理全局 runtime metrics，不得影响 Main Voice、memory telemetry、debug snapshot session state 或 09C precomputed helper。

Reset must be a per-session operation and may only clear that session's collector. It must not clear global runtime metrics, Main Voice state, memory telemetry, debug snapshot session state, or the 09C precomputed helper.

dispose 必须跟随 session cleanup 或 explicit lifecycle disposal；session 清理后不得继续从该 collector 输出新 summary。

Dispose must follow session cleanup or explicit lifecycle disposal. After session cleanup, that collector must not continue producing new summaries.

record 权限必须最小化：只有 future authorized dry-run instrumentation path 可以调用 record；Debug Console、snapshot request、client message、playback code、audio transport、provider playback path 都不得直接写 metrics。

Record permission must be minimal: only a future authorized dry-run instrumentation path may call record. Debug Console, snapshot requests, client messages, playback code, audio transport, and provider playback paths must not write metrics directly.

read 权限必须是 observation-only：summary export 可以读取 existing collector snapshot 并通过 08W / 09A / 09C 形状进入 diagnostics，但读取不得触发 scheduler、provider、mixer、no-self-trigger 或 audio route probe。

Read permission must be observation-only: summary export may read an existing collector snapshot and enter diagnostics through the 08W / 09A / 09C shape, but reads must not trigger scheduler, provider, mixer, no-self-trigger, or audio route probes.

## 7. Gate 策略 / Gate Strategy

推荐新增 lifecycle gate：`JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true`。该 gate 只授权 per-session metrics lifecycle holder 与 record-only surface 的存在；它不授权 scheduler 自动写入、不授权 snapshot live attachment、不授权 playback、不授权 client event。

The recommended new lifecycle gate is `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true`. This gate only authorizes the existence of a per-session metrics lifecycle holder and record-only surface; it does not authorize automatic scheduler writes, snapshot live attachment, playback, or client events.

保留 09C 已定义的 snapshot summary gate：`JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY=true`。该 gate 只控制 precomputed / already authorized summary 是否可以被附加到 `debug_snapshot.payload.diagnostics.micro_response`。

Retain the snapshot summary gate already defined by 09C: `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY=true`. This gate only controls whether a precomputed / already authorized summary may be attached to `debug_snapshot.payload.diagnostics.micro_response`.

未来如果要让 live lifecycle summary 进入 `debug_snapshot`，09G 必须同时尊重 lifecycle gate 与 snapshot summary gate，或通过新的 DEC 明确为什么可以合并 gate。

If a future WP lets a live lifecycle summary enter `debug_snapshot`, 09G must respect both the lifecycle gate and the snapshot summary gate, or a new DEC must explicitly justify why the gates may be merged.

两个 gate 都必须默认 disabled，且只接受 literal `"true"`。missing、empty、`"1"`、`"yes"` 或其它值都必须视为 disabled。

Both gates must be disabled by default and must accept only the literal `"true"`. Missing, empty, `"1"`, `"yes"`, or any other value must be treated as disabled.

## 8. 与 09C 的关系 / Relation To 09C

09C 是“传入 already authorized / precomputed summary 后附加”的 helper，不拥有 live collector，也不应该在 snapshot request 中计算 metrics。09D 决定的是未来 summary 从哪里来，以及它的生命周期边界。

09C is a helper that attaches an already authorized / precomputed summary after it is supplied. It does not own a live collector and should not compute metrics during snapshot requests. 09D decides where a future summary may come from and what its lifecycle boundary is.

09E 可以建立 per-session lifecycle holder，但即使 09E 完成，也不得自动改变 09C 的行为。09G 才能在额外授权下把 live per-session summary 通过 09C 风格的 precomputed attachment path 接入 snapshot。

09E may establish the per-session lifecycle holder, but even after 09E lands it must not automatically change 09C behavior. Only 09G may, with additional authorization, wire a live per-session summary into snapshots through the 09C-style precomputed attachment path.

## 9. Future API Sketch / Future API Sketch

以下 API 名称只是 09E 的设计草图，不是本 DEC 的实现授权。

The following API names are only a design sketch for 09E and are not implementation authorization in this DEC.

```ts
createMicroResponseRuntimeMetricsLifecycle(options?)
getMicroResponseMetricsCollectorForSession(sessionId, options?)
recordMicroResponseDryRunTraceForSession(sessionId, trace)
exportMicroResponseMetricsSummaryForSession(sessionId)
resetMicroResponseMetricsForSession(sessionId)
```

这些 API 必须保持 dry-run-only、redaction-safe、no playback、no client event、no audio read、no raw transcript、no OPC path、no provider raw logs。

These APIs must remain dry-run-only, redaction-safe, no playback, no client event, no audio read, no raw transcript, no OPC path, and no provider raw logs.

## 10. Contract Impact / Contract Impact

本 DEC immediate contract impact 为 none。不新增 endpoint；不改 WebSocket schema；不改 `ServerMessage` / `ClientMessage`；不改 provider interface；不改 `SessionRecord`；不改 Debug Console；不接 Unity。

This DEC has no immediate contract impact. It adds no endpoint, changes no WebSocket schema, changes no `ServerMessage` / `ClientMessage`, changes no provider interface, changes no `SessionRecord`, changes no Debug Console, and connects no Unity.

未来 09E 若只新增 internal lifecycle primitive 与 tests，可以不改变外部 contract。若未来实现需要改 `DuplexOrchestrator`，必须保持 default disabled / inert，并通过 tests 证明 no endpoint / no schema / no playback / no client event。

Future 09E, if limited to an internal lifecycle primitive and tests, can avoid changing the external contract. If it needs to change `DuplexOrchestrator`, it must remain default disabled / inert and prove through tests that there is no endpoint, no schema change, no playback, and no client event.

## 11. Redlines / Redlines

本 DEC 不实现 lifecycle，不接 scheduler，不写 metrics，不生成 live summary，不改 `src/**`、`public/**` 或 `tests/**`，不新增 endpoint，不改 WebSocket schema，不改 `ServerMessage` / `ClientMessage`，不改 provider interface，不接 Unity。

This DEC implements no lifecycle, connects no scheduler, writes no metrics, generates no live summary, changes no `src/**`, `public/**`, or `tests/**`, adds no endpoint, changes no WebSocket schema, changes no `ServerMessage` / `ClientMessage`, changes no provider interface, and connects no Unity.

本 DEC 不播放音频，不实现 micro-response runtime，不实现 mixer / ducking，不实现 AEC / no-self-trigger，不访问 OPC，不执行 inference，不生成 audio，不读取 audio binary，不访问 `/data/joi-voice-lab/**`。

This DEC plays no audio, implements no micro-response runtime, implements no mixer / ducking, implements no AEC / no-self-trigger, accesses no OPC, performs no inference, generates no audio, reads no audio binary, and accesses no `/data/joi-voice-lab/**`.

本 DEC 不读取真实语音，不使用 reference audio / `prompt_wav`，不做 voice clone / adaptation / fine-tune，不提交 audio binary / raw metrics / OPC logs，不触 Walla WEM，不编辑 Google Drive mirror，不发 roadshow signal，不重启 HIMO 8891。

This DEC reads no real speech, uses no reference audio / `prompt_wav`, performs no voice clone / adaptation / fine-tune, commits no audio binary / raw metrics / OPC logs, touches no Walla WEM, edits no Google Drive mirror, sends no roadshow signal, and does not restart HIMO 8891.

## 12. Acceptance Criteria / Acceptance Criteria

本 DEC 完成后，项目应能明确回答：collector 是 per-session 而非 global；owner 是 runtime session lifecycle；默认 disabled / inert；snapshot request 不创建 scheduler side effects；dry-run writes 只能来自后续授权 instrumentation；09C 仍只是 precomputed attachment helper。

After this DEC, the project should be able to answer clearly: the collector is per-session rather than global; ownership belongs to runtime session lifecycle; default behavior is disabled / inert; snapshot requests create no scheduler side effects; dry-run writes only come from later authorized instrumentation; and 09C remains only a precomputed attachment helper.

本 DEC 完成后，09E 可以作为 implementation WP 被单独 kickoff，但 09E 不得自动接 scheduler，不得把 live summary 接入 `debug_snapshot`，不得改变 client contract。

After this DEC, 09E may be separately kicked off as an implementation WP, but 09E must not automatically connect the scheduler, must not wire live summaries into `debug_snapshot`, and must not change the client contract.

## 13. Follow-up WPs / Follow-up WPs

推荐下一步：`WP-VOICE-DUPLEX-09E-MICRO-RESPONSE-RUNTIME-METRICS-LIFECYCLE-IMPLEMENT`，只实现 default-off / inert per-session lifecycle holder 与 record-only API surface。

Recommended next step: `WP-VOICE-DUPLEX-09E-MICRO-RESPONSE-RUNTIME-METRICS-LIFECYCLE-IMPLEMENT`, limited to a default-off / inert per-session lifecycle holder and record-only API surface.

后续 DEC：`WP-VOICE-DUPLEX-09F-MICRO-RESPONSE-RUNTIME-DRY-RUN-METRICS-INSTRUMENTATION-DEC`，用于决定 scheduler/provider/mixer/no-self-trigger dry-run instrumentation 是否、何时、如何写入 metrics。

Later DEC: `WP-VOICE-DUPLEX-09F-MICRO-RESPONSE-RUNTIME-DRY-RUN-METRICS-INSTRUMENTATION-DEC`, to decide whether, when, and how scheduler / provider / mixer / no-self-trigger dry-run instrumentation may write metrics.

后续实施：`WP-VOICE-DUPLEX-09G-MICRO-RESPONSE-DEBUG-SNAPSHOT-LIVE-SUMMARY-WIRING-IMPLEMENT`，仅在 09E 与 09F 完成且 Owner 单独授权后，才可把 live summary 作为 already authorized / precomputed snapshot diagnostics 输入接入。

Later implementation: `WP-VOICE-DUPLEX-09G-MICRO-RESPONSE-DEBUG-SNAPSHOT-LIVE-SUMMARY-WIRING-IMPLEMENT`, only after 09E and 09F complete and Owner separately authorizes wiring live summaries as already authorized / precomputed snapshot diagnostics input.

## 14. Lifecycle / Lifecycle

本 DEC 为 docs-only landing，改动范围为 `Docs/105_JOI_Voice_Micro_Response_Runtime_Metrics_Lifecycle_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`。

This DEC is a docs-only landing, with scope limited to `Docs/105_JOI_Voice_Micro_Response_Runtime_Metrics_Lifecycle_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`.

本 DEC 完成后不得继续实现 09E，也不得修改 runtime、client、tests 或 audio path。

After this DEC lands, 09E must not be implemented in the same WP, and runtime, client, tests, and audio paths must not be changed.
