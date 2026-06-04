# Doc 104 — 微反应 Runtime Snapshot Summary Wiring DEC / Micro-response Runtime Snapshot Summary Wiring DEC

| 字段 / Field | 值 / Value |
| --- | --- |
| WP | `WP-VOICE-DUPLEX-09B-MICRO-RESPONSE-RUNTIME-SNAPSHOT-SUMMARY-WIRING-DEC` |
| DEC | `DEC-093` |
| 状态 / Status | Accepted · DEC-only · Docs-only · No implementation |
| 日期 / Date | 2026-06-04（UTC+8） |
| 执行端 / Execution side | Win11 Codex -> HIMO-KL-JOI |
| Repo | `/home/agent/Joi_Prototype` |
| Baseline | `2410f8d` |
| 分类 / Classification | runtime/debug snapshot wiring decision · runtime/client contract sensitive · no `src/**` / `public/**` / `tests/**` diff |

## 1. 背景 / Context

08Q 已建立 micro-response dry-run trace metrics collector；08W 已建立 `source="runtime_export"` summary exporter；DEC-091 要求真实 runtime snapshot 集成先经过 debug snapshot surface 治理；DEC-092 随后建立了 generic redaction-safe `diagnostics` envelope；09A 已实现把 validated `runtime_export` summary 包装为 `diagnostics.micro_response` 的 internal adapter。

08Q established the micro-response dry-run trace metrics collector; 08W established the `source="runtime_export"` summary exporter; DEC-091 required debug snapshot surface governance before true runtime snapshot integration; DEC-092 then established a generic redaction-safe `diagnostics` envelope; and 09A implemented the internal adapter that can wrap a validated `runtime_export` summary as `diagnostics.micro_response`.

09B 的问题不是 09A adapter 是否安全，而是未来什么时候、从哪里、以什么 gate，把这个安全对象附加到真实 HIMO Runtime 的 `debug_snapshot` response 中。该附加必须只作为调试观察数据，不能触发 micro-response、不能调用 scheduler、不能调用 provider、不能改变 runtime behavior，也不能让 Debug Console 误以为 Joi 已经真实播放了声音。

The 09B problem is not whether the 09A adapter is safe; it is when, from where, and behind what gate this safe object may later be attached to a real HIMO Runtime `debug_snapshot` response. The attachment must remain debug observation only: it must not trigger a micro-response, call a scheduler, call a provider, change runtime behavior, or make Debug Console imply that Joi actually played audio.

## 2. 问题 / Problem

09A 已经能把 validated `runtime_export` summary 放入 `diagnostics.micro_response`，但该 adapter 尚未接入真实 `debug_snapshot` 生成流程。需要决定未来是否允许自动附带 `diagnostics.micro_response`，summary 从哪里来，是否需要 dev gate，是否在每次 snapshot 请求时即时计算，以及是否允许任何 scheduler / provider / runtime state 参与。

09A can already place a validated `runtime_export` summary into `diagnostics.micro_response`, but the adapter is not wired into the real `debug_snapshot` generation flow. The decision must answer whether future snapshots may automatically include `diagnostics.micro_response`, where the summary comes from, whether a dev gate is needed, whether each snapshot request may compute it, and whether any scheduler / provider / runtime state may participate.

如果当前 runtime 没有 live metrics collector 或 safe precomputed summary source，09B 不能授权自动采集或即时 dry-run evaluation。它只能决定未来附加边界：哪些数据已经足够安全可以 attach，哪些触碰会变成 runtime behavior change，哪些触碰需要新的 DEC / implementation WP。

If the current runtime has no live metrics collector or safe precomputed summary source, 09B cannot authorize automatic collection or request-time dry-run evaluation. It can only decide the future attachment boundary: which data is already safe enough to attach, which touches become runtime behavior changes, and which touches require a new DEC / implementation WP.

## 3. 当前 wiring 只读发现 / Current Wiring Findings

| 项目 / Item | 只读发现 / Readonly finding |
| --- | --- |
| `getSnapshot` producer / `getSnapshot` producer | `src/orchestrator/duplexOrchestrator.ts:437` 定义 `getSnapshot(sessionId, diagnostics?)`，并通过 `createDebugSnapshotPayload(this.sessions.snapshot(sessionId), diagnostics)` 生成 payload。<br>`src/orchestrator/duplexOrchestrator.ts:437` defines `getSnapshot(sessionId, diagnostics?)` and builds the payload through `createDebugSnapshotPayload(this.sessions.snapshot(sessionId), diagnostics)`. |
| Runtime call points / Runtime call points | runtime path 中的直接调用点是 `src/websocket/server.ts:290` 的 manual `debug_snapshot` request，以及 `src/orchestrator/duplexOrchestrator.ts:1606` 的 internal `sendDebugSnapshot(...)`。两者当前都不传 diagnostics。<br>The direct runtime call points are the manual `debug_snapshot` request in `src/websocket/server.ts:290` and internal `sendDebugSnapshot(...)` in `src/orchestrator/duplexOrchestrator.ts:1606`. Neither passes diagnostics today. |
| `debug_snapshot` handler / `debug_snapshot` handler | WebSocket handler parse `debug_snapshot` 后调用 `orch.getSnapshot(safe.sessionId)`，record `snapshot.payload.session`，然后 send snapshot；没有 summary lookup、adapter call、gate check 或 provider call。<br>After parsing `debug_snapshot`, the WebSocket handler calls `orch.getSnapshot(safe.sessionId)`, records `snapshot.payload.session`, and sends the snapshot; it performs no summary lookup, adapter call, gate check, or provider call. |
| Generic diagnostics surface / Generic diagnostics surface | `src/debug/debugSnapshot.ts` 已提供 optional `diagnostics`、namespace validation、redaction sanitizer 与 forbidden marker guard；diagnostics 默认 absent。<br>`src/debug/debugSnapshot.ts` already provides optional `diagnostics`, namespace validation, a redaction sanitizer, and forbidden-marker guards; diagnostics are absent by default. |
| Runtime diagnostics provider / Runtime diagnostics provider | 当前没有 runtime-level diagnostics provider、snapshot decorator registry 或 debug state provider；只有 helper 与 optional parameter。<br>There is currently no runtime-level diagnostics provider, snapshot decorator registry, or debug state provider; only the helper and optional parameter exist. |
| Micro-response adapter / Micro-response adapter | `src/voice/microResponseRuntimeSnapshotSummaryAdapter.ts` 只在 voice module 与 tests 中出现；runtime / websocket / public Debug Console 没有 import 或自动 wiring。<br>`src/voice/microResponseRuntimeSnapshotSummaryAdapter.ts` appears only in the voice module and tests; runtime, websocket, and public Debug Console do not import it or auto-wire it. |
| Metrics collector instance / Metrics collector instance | `MicroResponseTraceMetricsCollector` 只存在于 `src/voice/microResponseTraceMetricsCollector.ts`、exporter、adapter 与 tests；runtime/orchestrator 未持有 live collector instance。<br>`MicroResponseTraceMetricsCollector` exists only in `src/voice/microResponseTraceMetricsCollector.ts`, the exporter, the adapter, and tests; the runtime/orchestrator does not hold a live collector instance. |
| Live dry-run metrics / Live dry-run metrics | 当前没有 live runtime dry-run micro-response metrics collection；08Q/08W/09A 是 primitives and tests，不是 runtime lifecycle。<br>There is currently no live runtime dry-run micro-response metrics collection; 08Q/08W/09A are primitives and tests, not a runtime lifecycle. |
| Dev gate / Dev gate | repo 有其他 env gates，例如 provider / roadshow / memory gates，但没有 dedicated `debug_snapshot.micro_response` gate。09B 推荐 future gate `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY=true`，但本 WP 不实现。<br>The repo has other env gates, such as provider / roadshow / memory gates, but no dedicated `debug_snapshot.micro_response` gate. 09B recommends the future gate `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY=true`, but this WP does not implement it. |
| Current safe attachment capability / Current safe attachment capability | 当前代码能力可以承载 caller-supplied diagnostics，但真实 `debug_snapshot` handler 没有 safe summary source。可以 attach precomputed summary 的前提是 future WP 明确提供 already validated / redaction-safe summary。<br>The current code capability can carry caller-supplied diagnostics, but the real `debug_snapshot` handler has no safe summary source. Attaching a precomputed summary requires a future WP to provide an already validated / redaction-safe summary explicitly. |
| Blocker / Blocker | blocker 不是 payload envelope，而是缺少 live collector lifecycle 或 authorized precomputed summary source。自动 wiring 不能在 snapshot 请求中现算 micro-response decision。<br>The blocker is not the payload envelope; it is the absence of a live collector lifecycle or authorized precomputed summary source. Auto wiring must not compute a micro-response decision during a snapshot request. |

## 4. 选项 / Options

Option A：继续 manual adapter only。该路径保持 08Y / 09A 状态，不自动进入 `debug_snapshot`，最安全；但 Debug Console 仍只能通过 manual runtime_export injection 观察，不会看到真实 runtime snapshot 中的 micro-response diagnostics。

Option A is to continue manual adapter only. This keeps the 08Y / 09A state and does not automatically enter `debug_snapshot`. It is the safest path, but Debug Console can observe only through manual runtime_export injection and will not see micro-response diagnostics inside the real runtime snapshot.

Option B：在 `debug_snapshot` request-time 只附加 precomputed summary。该路径未来只在已有 precomputed / in-memory redaction-safe summary 时调用 09A adapter 并附加 `diagnostics.micro_response`；不调用 scheduler、不调用 provider、不生成新的 dry-run decision、不改变 runtime state、不新增 endpoint、不改 WebSocket message type。09B 选择它作为第一实现方向。

Option B is request-time attachment of a precomputed summary only. In the future, this path calls the 09A adapter and attaches `diagnostics.micro_response` only when a precomputed / in-memory redaction-safe summary already exists. It does not call the scheduler, call the provider, generate a new dry-run decision, change runtime state, add an endpoint, or change the WebSocket message type. 09B selects it as the first implementation direction.

Option C：在 `debug_snapshot` request-time 从 metrics collector 只读导出 summary。该路径只有在 runtime 已经持有 safe collector snapshot 时才可接受；snapshot request 只能 read collector snapshot and export summary，不得调用 scheduler/provider。当前只读探测未发现 live collector，因此 Option C 需要先做 metrics lifecycle DEC / implementation WP。

Option C is request-time computation from a metrics collector. This is acceptable only if the runtime already holds a safe collector snapshot; the snapshot request may only read the collector snapshot and export a summary, never call scheduler/provider. The readonly probe found no live collector, so Option C first requires a metrics lifecycle DEC / implementation WP.

Option D：runtime 持续更新 micro-response metrics collector。该路径进入真实 runtime instrumentation，会影响 runtime lifecycle and behavior surface，必须单独 DEC；当前 deferred。

Option D is for the runtime to continuously update a micro-response metrics collector. This enters real runtime instrumentation and affects runtime lifecycle and behavior surface, so it requires a separate DEC; it is deferred now.

Option E：`debug_snapshot` 请求触发 dry-run evaluation。该路径会在 debug request 中临时运行 Provider / Mixer / NoSelfTrigger / Scheduler 或等价 decision chain。当前 rejected，因为 debug request 不能触发 scheduling、decision computation、provider call 或 runtime state change。

Option E is for a `debug_snapshot` request to trigger dry-run evaluation. This would run Provider / Mixer / NoSelfTrigger / Scheduler or an equivalent decision chain during a debug request. It is rejected because a debug request must not trigger scheduling, decision computation, provider calls, or runtime state changes.

Option F：WebSocket / endpoint live stream。该路径新增 client-visible contract 或 endpoint surface，当前 rejected/deferred；若未来需要，必须先进入独立 contract DEC。

Option F is a WebSocket / endpoint live stream. This adds a client-visible contract or endpoint surface, so it is rejected/deferred now; if needed later, it must first enter a separate contract DEC.

## 5. 决策 / Decision

选择 Option B 作为 staged implementation strategy：未来只允许在 `debug_snapshot` response 中 request-time attach already precomputed / authorized / redaction-safe `runtime_export` summary。absence 是正常状态；没有 summary 时 diagnostics 必须保持 absent，不得抛错，不得生成临时 decision，不得为了填充 UI 而调用 scheduler/provider。

The decision selects Option B as the staged implementation strategy: a future `debug_snapshot` response may only attach an already precomputed / authorized / redaction-safe `runtime_export` summary at request time. Absence is normal; when no summary exists, diagnostics must remain absent, no error should be thrown, no temporary decision should be generated, and scheduler/provider must not be called just to populate UI.

选择 Option B 的原因是当前 repo 已有 generic diagnostics envelope 和 09A adapter，但没有 live metrics collector lifecycle。Option B 利用现有安全 envelope，又避免把 `debug_snapshot` 请求变成 runtime instrumentation、dry-run scheduler 或 playback-adjacent path。

Option B is selected because the repo already has the generic diagnostics envelope and 09A adapter, but it does not have a live metrics collector lifecycle. Option B uses the existing safe envelope while avoiding turning a `debug_snapshot` request into runtime instrumentation, a dry-run scheduler, or a playback-adjacent path.

Option C 保留为后续可升级路径，但前提是单独 WP 证明 runtime 有 safe collector lifecycle and read-only snapshot semantics。Option D deferred，Option E rejected，Option F rejected/deferred。

Option C remains a later upgrade path, but only after a separate WP proves the runtime has a safe collector lifecycle and read-only snapshot semantics. Option D is deferred, Option E is rejected, and Option F is rejected/deferred.

## 6. Gate strategy / Gate Strategy

未来实现必须 default off / diagnostics absent by default。推荐 env gate 名称为 `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY=true`；本 WP 只提出名称，不实现 env read、不改 runtime、不改 tests。

Future implementation must be default off / diagnostics absent by default. The recommended env gate name is `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY=true`; this WP only proposes the name and does not implement env reads, runtime changes, or tests.

即使 gate 打开，wiring 也只能 attach authorized caller supplied summary 或 safe source already exists 的 summary。gate 不能授权 scheduler call、provider call、runtime state mutation、playback、client event、endpoint、WebSocket schema change、raw trace、raw transcript 或 raw audio。

Even when the gate is enabled, wiring may only attach an authorized caller-supplied summary or a summary from an already-existing safe source. The gate does not authorize scheduler calls, provider calls, runtime state mutation, playback, client events, endpoints, WebSocket schema changes, raw traces, raw transcripts, or raw audio.

如果 future implementation 找不到 precomputed summary source，正确行为是 no-op and diagnostics absent。不得为了让 Debug Console 有内容而临时计算 dry-run、创建 collector、读取 audio、访问 OPC 或调用 provider。

If a future implementation cannot find a precomputed summary source, the correct behavior is no-op and diagnostics absent. It must not compute a dry-run, create a collector, read audio, access OPC, or call a provider just to make Debug Console show content.

## 7. Payload boundary / Payload Boundary

未来 attachment 的唯一 namespace 是 `diagnostics.micro_response`。payload 必须由 09A adapter 生成或通过同等 validator 验证，并保持 `source="runtime_export"`、`dry_run_only=true`、`no_audio_playback=true`、`observer_safe=true`、`runtime_effect=false`、`playback_started=false` 与 `client_event_emitted=false`。

The only future attachment namespace is `diagnostics.micro_response`. The payload must be generated by the 09A adapter or validated by an equivalent validator, and it must preserve `source="runtime_export"`, `dry_run_only=true`, `no_audio_playback=true`, `observer_safe=true`, `runtime_effect=false`, `playback_started=false`, and `client_event_emitted=false`.

允许字段只限 redaction-safe dry-run counters、reason / telemetry / selected category / selected asset breakdown、validation counts、redaction status、updated_at 与 side-effect counters fixed at zero。metrics summary 是 evidence，不是 scheduling decision。

Allowed fields are limited to redaction-safe dry-run counters, reason / telemetry / selected category / selected asset breakdowns, validation counts, redaction status, `updated_at`, and side-effect counters fixed at zero. A metrics summary is evidence, not a scheduling decision.

禁止字段包括 raw transcript、raw user text、long private text、raw trace dump、raw audio、audio bytes、base64 audio、local audio file contents、OPC raw logs、client-visible raw `/data/joi-voice-lab/**` path、`prompt_wav`、reference audio、playback_url、played_audio_url，以及任何暗示 user heard audio 的字段或 wording。

Forbidden fields include raw transcript, raw user text, long private text, raw trace dump, raw audio, audio bytes, base64 audio, local audio file contents, OPC raw logs, client-visible raw `/data/joi-voice-lab/**` paths, `prompt_wav`, reference audio, `playback_url`, `played_audio_url`, and any field or wording implying that the user heard audio.

## 8. Runtime behavior rule / Runtime Behavior Rule

未来 wiring 是 observation-only。它不得 request micro-response、不得 call scheduler、不得 call provider、不得 call `MicroResponseProvider`、不得 call `MixerPolicy`、不得 call `NoSelfTriggerPolicy`、不得 call `DryRunScheduler`、不得 trigger playback、不得 emit WebSocket event、不得 create endpoint、不得 alter session state、不得 write metrics state，除非另一个 metrics lifecycle WP 明确授权。

Future wiring is observation-only. It must not request a micro-response, call the scheduler, call a provider, call `MicroResponseProvider`, call `MixerPolicy`, call `NoSelfTriggerPolicy`, call `DryRunScheduler`, trigger playback, emit a WebSocket event, create an endpoint, alter session state, or write metrics state unless another metrics lifecycle WP explicitly authorizes it.

`debug_snapshot` 请求必须保持 read-only pull。它可以读取 session snapshot 和 already safe diagnostics source；它不能成为 micro-response decision computation trigger，也不能成为 playback lifecycle trigger。

A `debug_snapshot` request must remain a read-only pull. It may read the session snapshot and an already safe diagnostics source; it must not become a trigger for micro-response decision computation or playback lifecycle.

## 9. Debug Console rule / Debug Console Rule

Debug Console observer 继续保持 read-only。未来如果消费 `diagnostics.micro_response`，必须继续把 `runtime_export` 标注为 dry-run-only、no audio playback、not a playback event、runtime effect false、client event emitted false。

The Debug Console observer remains read-only. If it consumes `diagnostics.micro_response` in the future, it must keep labeling `runtime_export` as dry-run-only, no audio playback, not a playback event, runtime effect false, and client event emitted false.

未来实现不应把大段业务逻辑追加到 `public/debug.html`。应优先复用现有 08S/08Y observer shape and extension slot；如果 live integration 必须修改 public wiring、WebSocket schema、`ServerMessage`、`ClientMessage`、endpoint 或 provider interface，必须 HARD STOP 并进入独立 DEC。

Future implementation should not append large business logic to `public/debug.html`. It should prefer the existing 08S/08Y observer shape and extension slot. If live integration requires public wiring, WebSocket schema, `ServerMessage`, `ClientMessage`, endpoint, or provider interface changes, it must HARD STOP and enter a separate DEC.

## 10. Future implementation sketch / Future Implementation Sketch

以下 API 只是 09C 的概念草图，不是本 WP 的实现授权：`buildMicroResponseDiagnosticsForDebugSnapshot(source, options?)`、`getMicroResponseRuntimeSummaryForSnapshot(sessionId, options?)`、`attachMicroResponseRuntimeSummaryToSnapshotDiagnostics(snapshot, summary, options?)`。

The following APIs are only a 09C conceptual sketch, not implementation authorization from this WP: `buildMicroResponseDiagnosticsForDebugSnapshot(source, options?)`, `getMicroResponseRuntimeSummaryForSnapshot(sessionId, options?)`, and `attachMicroResponseRuntimeSummaryToSnapshotDiagnostics(snapshot, summary, options?)`.

未来 09C 应使用 09A adapter，只 attach precomputed summary 或 safe collector snapshot；没有 summary 时返回 absent diagnostics；不 throw on absence；不 mutate `SessionRecord`；不新增 endpoint；不新增 WebSocket message type；不修改 provider interface。

A future 09C should use the 09A adapter and attach only a precomputed summary or safe collector snapshot. When no summary exists, it should return absent diagnostics; it should not throw on absence; it should not mutate `SessionRecord`; it should not add an endpoint, add a WebSocket message type, or modify provider interfaces.

## 11. Contract impact / Contract Impact

本 DEC 没有 immediate contract impact。它不改 `ServerMessage`、`ClientMessage`、WebSocket schema、endpoint、provider interface、Debug Console live source、runtime behavior、audio route 或 Unity integration。

This DEC has no immediate contract impact. It changes no `ServerMessage`, `ClientMessage`, WebSocket schema, endpoint, provider interface, Debug Console live source, runtime behavior, audio route, or Unity integration.

Option B 的未来实现可以在现有 `debug_snapshot.payload.diagnostics` envelope 内完成，不需要新增 message type；但它仍是 runtime/debug observation wiring，必须由 Owner 单独 kickoff，并用 tests 证明 default absent、no side effect、no endpoint、no WebSocket schema change。

A future Option B implementation can land inside the existing `debug_snapshot.payload.diagnostics` envelope without adding a message type. However, it is still runtime/debug observation wiring and must have a separate Owner kickoff, with tests proving default absence, no side effects, no endpoint, and no WebSocket schema change.

## 12. 红线 / Redlines

`debug_snapshot` wiring 不是 playback；`diagnostics.micro_response` 不是 client event；dry-run allow 不是 audio start；metrics summary 不是 scheduling decision；snapshot request 不能 compute micro-response decisions；debug summary 不是 raw trace dump。

`debug_snapshot` wiring is not playback; `diagnostics.micro_response` is not a client event; dry-run allow is not audio start; a metrics summary is not a scheduling decision; a snapshot request must not compute micro-response decisions; and a debug summary is not a raw trace dump.

09B 不新增 endpoint、不改 WebSocket schema、不改 `ServerMessage` / `ClientMessage`、不接 Unity、不实现 runtime wiring、不实现 snapshot adapter wiring、不实现 metrics collector runtime lifecycle、不播放音频、不读取 audio binary、不触 OPC、不执行 inference、不生成 audio、不访问 `/data/joi-voice-lab/**`。

09B adds no endpoint; changes no WebSocket schema, `ServerMessage`, or `ClientMessage`; connects no Unity; implements no runtime wiring, snapshot adapter wiring, or metrics collector runtime lifecycle; plays no audio; reads no audio binary; touches no OPC; runs no inference; generates no audio; and accesses no `/data/joi-voice-lab/**`.

09B 不改 `src/**`、不改 `public/**`、不改 `tests/**`、不改 `CosyVoiceTtsProvider`、不改 `src/providers/interfaces.ts`、不新增 npm dependency、不使用 real speech / reference audio / `prompt_wav`、不做 voice clone / speaker adaptation / fine-tune、不提交 audio binary / raw logs / raw metrics、不触 Walla WEM、不发 roadshow signal、不重启 HIMO 8891、不直接编辑 Google Drive mirror。

09B changes no `src/**`, `public/**`, `tests/**`, `CosyVoiceTtsProvider`, `src/providers/interfaces.ts`; adds no npm dependency; uses no real speech, reference audio, or `prompt_wav`; performs no voice clone, speaker adaptation, or fine-tune; commits no audio binary, raw logs, or raw metrics; touches no Walla WEM; sends no roadshow signal; restarts no HIMO 8891; and directly edits no Google Drive mirror.

## 13. 验收标准 / Acceptance Criteria

验收标准是新增本 DEC 文档、追加 `DEC-093`、更新 `Docs/DOC_MANIFEST.json` / `CHANGELOG.md` / `WORKING_ON.md`，并记录当前 wiring findings、selected option、staged implementation strategy、gate、payload boundary、runtime behavior rule、Debug Console rule、redlines 与 follow-up WPs。

Acceptance requires adding this DEC document, appending `DEC-093`, updating `Docs/DOC_MANIFEST.json` / `CHANGELOG.md` / `WORKING_ON.md`, and recording current wiring findings, the selected option, staged implementation strategy, gate, payload boundary, runtime behavior rule, Debug Console rule, redlines, and follow-up WPs.

验证必须确认 `Docs/DOC_MANIFEST.json` parse pass、`npm run docs:check-bilingual` pass、`git diff --check` pass、`npm run after:verify` pass、build pass、unit tests pass、staged audio/binary guard pass、forbidden path check pass、Walla WEM untouched，以及 no `src/**` / `public/**` / `tests/**` diff。

Validation must confirm `Docs/DOC_MANIFEST.json` parse pass, `npm run docs:check-bilingual` pass, `git diff --check` pass, `npm run after:verify` pass, build pass, unit tests pass, staged audio/binary guard pass, forbidden path check pass, Walla WEM untouched, and no `src/**`, `public/**`, or `tests/**` diff.

## 14. 后续工作包 / Follow-up WPs

推荐下一步是 `WP-VOICE-DUPLEX-09C-MICRO-RESPONSE-SNAPSHOT-SUMMARY-PRECOMPUTED-WIRING-IMPLEMENT`。该 WP 只能实现 Option B：attach externally supplied / precomputed / validated summary to `debug_snapshot.payload.diagnostics.micro_response`，并保持 default absent、no scheduler、no provider、no playback、no endpoint、no WebSocket schema change。

The recommended next WP is `WP-VOICE-DUPLEX-09C-MICRO-RESPONSE-SNAPSHOT-SUMMARY-PRECOMPUTED-WIRING-IMPLEMENT`. That WP may only implement Option B: attach an externally supplied / precomputed / validated summary to `debug_snapshot.payload.diagnostics.micro_response`, while keeping default absence, no scheduler, no provider, no playback, no endpoint, and no WebSocket schema change.

如果 Owner 想先建立 live metrics source，则应改走 `WP-VOICE-DUPLEX-09C-MICRO-RESPONSE-METRICS-LIFECYCLE-DEC`，先决定 collector lifecycle、write points、reset semantics 与 runtime behavior boundary。若 debug gate 要先通用化，可启动 `WP-RUNTIME-DEBUG-SNAPSHOT-DIAGNOSTICS-GATE-IMPLEMENT`。

If Owner wants to establish a live metrics source first, the path should switch to `WP-VOICE-DUPLEX-09C-MICRO-RESPONSE-METRICS-LIFECYCLE-DEC` to decide collector lifecycle, write points, reset semantics, and runtime behavior boundaries first. If the debug gate needs to become generic first, `WP-RUNTIME-DEBUG-SNAPSHOT-DIAGNOSTICS-GATE-IMPLEMENT` may be started.

本 WP 完成后不得自动进入 implementation。任何 09C implementation 必须由 Owner 单独 kickoff，并重新执行 preflight、contract guard、no audio guard 与 no Walla WEM touch check。

This WP must not automatically enter implementation after completion. Any 09C implementation requires a separate Owner kickoff and must rerun preflight, contract guards, no-audio guards, and the no-Walla-WEM-touch check.
