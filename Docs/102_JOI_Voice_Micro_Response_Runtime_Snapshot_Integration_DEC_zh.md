# Doc 102 — 微反应 Runtime Snapshot 集成 DEC / Micro-response Runtime Snapshot Integration DEC

| 字段 / Field | 值 / Value |
| --- | --- |
| WP | `WP-VOICE-DUPLEX-08Z-MICRO-RESPONSE-RUNTIME-SNAPSHOT-INTEGRATION-DEC` |
| DEC | `DEC-091` |
| 状态 / Status | Accepted · DEC-only · Docs-only · No implementation |
| 日期 / Date | 2026-06-04（UTC+8） |
| 执行端 / Execution side | Win11 Codex -> HIMO-KL-JOI |
| Repo | `/home/agent/Joi_Prototype` |
| Baseline | `d70d08e` |
| 分类 / Classification | runtime/client contract sensitive · no `src/**` / `public/**` / `tests/**` diff |

## 1. 背景 / Context

08Q 已建立 micro-response dry-run trace metrics collector；08W 已建立 internal-only runtime summary exporter primitive；08S / 08U / 08Y 已建立 Debug Console observer、fixture source 与 dev-only explicit manual runtime_export source。当前 micro-response 仍是 dry-run / observation-only，不允许 playback、client event、WebSocket push、endpoint 或 runtime behavior change。

08Q has established the micro-response dry-run trace metrics collector; 08W has established an internal-only runtime summary exporter primitive; 08S / 08U / 08Y have established the Debug Console observer, fixture source, and dev-only explicit manual runtime_export source. Micro-response remains dry-run / observation-only today, with no playback, client event, WebSocket push, endpoint, or runtime behavior change authorized.

08X / DEC-090 选择了 dev-only explicit global injection / manual adapter 作为 immediate path，并把真实 runtime snapshot / internal debug state integration 留给 08Z 决定。08Z 的任务不是实现 adapter，而是决定当前 repo 是否存在可零 contract change 承载 08W summary 的 snapshot surface。

08X / DEC-090 selected the dev-only explicit global injection / manual adapter as the immediate path and deferred true runtime snapshot / internal debug state integration to 08Z. The job of 08Z is not to implement an adapter, but to decide whether the current repo has a snapshot surface that can carry the 08W summary with zero contract change.

## 2. 问题 / Problem

问题是：`source="runtime_export"` 的 redaction-safe micro-response summary 是否可以在未来进入 HIMO Runtime debug snapshot / internal state surface，并继续保持 observation-only、dry-run-only、no playback、no endpoint、no WebSocket schema change 与 no client event。

The problem is whether a `source="runtime_export"` redaction-safe micro-response summary may later enter the HIMO Runtime debug snapshot / internal state surface while still remaining observation-only, dry-run-only, no-playback, no-endpoint, no-WebSocket-schema-change, and no-client-event.

如果当前 snapshot surface 是封闭 contract，或者 Debug Console 会把新增字段作为 raw debug JSON 直接暴露，那么本 WP 必须拒绝直接 integration，并要求先建立独立 runtime debug snapshot surface DEC / WP。

If the current snapshot surface is a closed contract, or if Debug Console would expose a new field directly through raw debug JSON, this WP must reject direct integration and require a separate runtime debug snapshot surface DEC / WP first.

## 3. 当前 Snapshot Surface 只读发现 / Current Snapshot Surface Findings

| 发现 / Finding | 结论 / Conclusion |
| --- | --- |
| 当前 debug snapshot 入口 / Current debug snapshot entry | `src/websocket/protocol.ts` 定义 incoming `debug_snapshot` schema，仅允许 optional empty payload。<br>`src/websocket/protocol.ts` defines the incoming `debug_snapshot` schema and allows only an optional empty payload. |
| 当前 server response / Current server response | `src/orchestrator/duplexOrchestrator.ts:getSnapshot(...)` 返回 `ServerMessage`，payload 为 `{ session: this.sessions.snapshot(sessionId) }`。<br>`src/orchestrator/duplexOrchestrator.ts:getSnapshot(...)` returns a `ServerMessage` whose payload is `{ session: this.sessions.snapshot(sessionId) }`. |
| 类型定义 / Type definition | `src/types.ts` 中 `ServerMessage.debug_snapshot.payload` 是封闭的 `{ session: SessionRecord }`；`SessionRecord` 也是封闭字段集合，没有 extension bag。<br>In `src/types.ts`, `ServerMessage.debug_snapshot.payload` is the closed shape `{ session: SessionRecord }`; `SessionRecord` is also a closed field set with no extension bag. |
| Snapshot clone behavior / Snapshot clone behavior | `src/session/sessionManager.ts:snapshot(...)` 返回 `structuredClone(this.ensure(sessionId))`，即现有 session record 的完整 clone。<br>`src/session/sessionManager.ts:snapshot(...)` returns `structuredClone(this.ensure(sessionId))`, meaning a full clone of the existing session record. |
| Debug Console consumption / Debug Console consumption | `public/debug.html` 对 `msg.type === "debug_snapshot"` 调用 `updateState(msg)`，并在 raw debug pane 中 `JSON.stringify(snapshot, null, 2)`。<br>`public/debug.html` calls `updateState(msg)` for `msg.type === "debug_snapshot"` and renders the raw debug pane with `JSON.stringify(snapshot, null, 2)`. |
| TUI observer behavior / TUI observer behavior | `src/tools/tui/ws.ts` 只在 opt-in pull mode 发送 `debug_snapshot`，并只抽取少量 known-safe scalar fields。<br>`src/tools/tui/ws.ts` sends `debug_snapshot` only in opt-in pull mode and extracts only a small set of known-safe scalar fields. |
| Redaction-safe generic surface / Redaction-safe generic surface | 当前 `debug_snapshot` 不是 redaction-safe generic payload surface；它包含完整 session，并被 Debug Console raw JSON 面板直接显示。<br>The current `debug_snapshot` is not a redaction-safe generic payload surface; it carries the full session and is directly displayed by the Debug Console raw JSON pane. |
| 是否需要新字段 / Whether a new field is needed | 若把 08W summary 合入现有 snapshot，必须新增字段到 `SessionRecord` 或 `ServerMessage.debug_snapshot.payload`。<br>Putting the 08W summary into the current snapshot would require adding a new field to `SessionRecord` or `ServerMessage.debug_snapshot.payload`. |
| 是否改变 client contract / Whether it changes client contract | 是。新增 typed field 会触及 `src/types.ts`、`ServerMessage` / `debug_snapshot` payload shape 与 Debug Console raw view。<br>Yes. A new typed field would touch `src/types.ts`, the `ServerMessage` / `debug_snapshot` payload shape, and the Debug Console raw view. |
| Gate / Gate | 当前 08Z 不能授权 implementation；需要独立 runtime debug snapshot surface DEC / WP 先定义 redaction-safe namespaced surface。<br>08Z cannot authorize implementation now; a separate runtime debug snapshot surface DEC / WP must first define a redaction-safe namespaced surface. |

## 4. 选项 / Options

Option A 是继续使用 manual adapter only。它保留 08Y 的 dev-only explicit global injection path，把 `source="runtime_export"` summary 只通过 already-approved observer global payload surface 进入 Debug Console，不接 runtime snapshot。

Option A is to keep manual adapter only. It preserves the 08Y dev-only explicit global injection path and lets `source="runtime_export"` summaries enter Debug Console only through the already-approved observer global payload surface, with no runtime snapshot integration.

Option B 是 zero-contract-change internal debug snapshot adapter。它只有在 repo 存在 redaction-safe namespaced snapshot extension surface、且无需修改 `ServerMessage` / `ClientMessage` / WebSocket / endpoint / provider interface 时才可接受。

Option B is a zero-contract-change internal debug snapshot adapter. It is acceptable only if the repo already has a redaction-safe namespaced snapshot extension surface and does not require modifying `ServerMessage`, `ClientMessage`, WebSocket, endpoint, or provider interface contracts.

Option C 是向现有 debug snapshot 添加 typed field。它会改变 `src/types.ts` 与 `debug_snapshot` payload shape，因此不是 08Z 可直接授权的 docs-only path。

Option C is to add a typed field to the existing debug snapshot. It would change `src/types.ts` and the `debug_snapshot` payload shape, so it is not a docs-only path that 08Z may directly authorize.

Option D 是新增 dev-only endpoint。它会新增 governance surface、endpoint surface 与 fetch path，需要独立 DEC；08Z 不接受它作为当前路径。

Option D is to add a dev-only endpoint. It would add a governance surface, endpoint surface, and fetch path, so it needs a separate DEC; 08Z does not accept it as the current path.

Option E 是 WebSocket / `ServerMessage` push。它会把 micro-response dry-run summary 变成 client-visible contract，当前拒绝，除非未来有独立 contract DEC。

Option E is WebSocket / `ServerMessage` push. It would turn the micro-response dry-run summary into a client-visible contract, so it is rejected unless a future standalone contract DEC approves it.

Option F 是 playback-coupled runtime event。它会把 dry-run summary 与真实播放语义绑定，当前拒绝；micro-response playback、mixer、AEC/no-self-trigger runtime 与 Unity 都未被授权。

Option F is a playback-coupled runtime event. It would bind the dry-run summary to real playback semantics and is rejected now; micro-response playback, mixer, AEC/no-self-trigger runtime, and Unity are not authorized.

## 5. 决策 / Decision

选择 Option A：manual adapter only，作为当前唯一授权路径。08Z 不授权 runtime snapshot adapter implementation，不授权新增 debug snapshot field，不授权 endpoint，不授权 WebSocket / ServerMessage push，不授权 playback-coupled runtime event。

The decision is Option A: manual adapter only, as the only currently authorized path. 08Z does not authorize runtime snapshot adapter implementation, a new debug snapshot field, endpoint, WebSocket / ServerMessage push, or playback-coupled runtime event.

选择原因是 readonly probe 证明当前 `debug_snapshot` surface 是封闭的 `{ session: SessionRecord }` shape，并且 Debug Console raw pane 会直接显示整份 snapshot。把 08W summary 合入该 surface 需要 contract field change，不能声称为 zero-contract-change。

The reason is that the readonly probe shows the current `debug_snapshot` surface is the closed `{ session: SessionRecord }` shape, and the Debug Console raw pane directly displays the full snapshot. Adding the 08W summary to that surface would require a contract field change and cannot be claimed as zero-contract-change.

## 6. Payload Boundary / Payload Boundary

未来任何被允许进入 snapshot-like surface 的 micro-response runtime summary 必须只包含 redaction-safe summary metadata，并且必须保留 `source="runtime_export"`、`dry_run_only=true`、`no_audio_playback=true`、`observer_safe=true`、`runtime_effect=false`、`playback_started=false` 与 `client_event_emitted=false`。

Any future micro-response runtime summary allowed into a snapshot-like surface must contain only redaction-safe summary metadata and must preserve `source="runtime_export"`, `dry_run_only=true`, `no_audio_playback=true`, `observer_safe=true`, `runtime_effect=false`, `playback_started=false`, and `client_event_emitted=false`.

允许字段只包括 dry-run counters、would allow / suppress / delay counts、gate / no-candidate counts、user-speaking / Main Voice active / self-echo / VAD / caution suppression counts、trace validation error count、runtime/playback/client-event side-effect counters fixed at zero、reason / telemetry / category breakdowns、redaction status 与 `updated_at`。

Allowed fields include only dry-run counters, would-allow / suppress / delay counts, gate / no-candidate counts, user-speaking / Main Voice active / self-echo / VAD / caution suppression counts, trace validation error count, runtime/playback/client-event side-effect counters fixed at zero, reason / telemetry / category breakdowns, redaction status, and `updated_at`.

禁止字段包括 raw transcript、raw user text、long text、raw trace dump、audio、audio bytes/base64、local audio content、OPC logs、client-visible raw `/data/joi-voice-lab/**` path、`prompt_wav`、reference audio、real voice material、playback URL、played/heard/sent-to-client implication 与任何 private text/audio/project content。

Forbidden fields include raw transcript, raw user text, long text, raw trace dump, audio, audio bytes/base64, local audio content, OPC logs, client-visible raw `/data/joi-voice-lab/**` path, `prompt_wav`, reference audio, real voice material, playback URL, played/heard/sent-to-client implication, and any private text/audio/project content.

## 7. Runtime Behavior Rule / Runtime Behavior Rule

未来 adapter 若被另一个 WP 授权，只能 expose already-redacted summary。它不得 call scheduler、不得 request micro-response、不得 trigger playback、不得 emit WebSocket event、不得 create/call endpoint、不得 alter runtime state、不得 read audio、不得 call provider、不得 access OPC。

If a future adapter is authorized by another WP, it may only expose an already-redacted summary. It must not call the scheduler, request a micro-response, trigger playback, emit a WebSocket event, create/call an endpoint, alter runtime state, read audio, call a provider, or access OPC.

08Z 明确区分 evidence 与 behavior：`would_allow_count` 是 dry-run evidence，不是 audio start；`runtime_export` 是 observation summary，不是 client event；Debug Console panel 是 internal developer view，不是 Unity / user-facing surface。

08Z explicitly separates evidence from behavior: `would_allow_count` is dry-run evidence, not audio start; `runtime_export` is an observation summary, not a client event; the Debug Console panel is an internal developer view, not a Unity / user-facing surface.

## 8. Debug Console Rule / Debug Console Rule

08S observer 与 08Y runtime summary source 继续保持 read-only、manual、dev-only、inert by default。UI 必须标注 runtime_export 为 dry-run-only / no audio playback / not a playback event，并避免 raw transcript、raw audio、raw path 与 playback-implying wording。

The 08S observer and 08Y runtime summary source remain read-only, manual, dev-only, and inert by default. UI must label runtime_export as dry-run-only / no audio playback / not a playback event, and must avoid raw transcript, raw audio, raw path, and playback-implying wording.

如果未来实现发现必须修改 `public/debug.html` 的 live snapshot reading method、observer payload wiring、WebSocket schema、`ServerMessage`、`ClientMessage`、endpoint 或 provider interface，必须 HARD STOP 并启动独立 DEC。

If a future implementation discovers it must modify `public/debug.html` live snapshot reading, observer payload wiring, WebSocket schema, `ServerMessage`, `ClientMessage`, endpoint, or provider interface, it must HARD STOP and start a separate DEC.

## 9. Future Implementation Sketch / Future Implementation Sketch

以下 API 只作为未来 runtime debug snapshot surface DEC 之后的概念草图，不是 08Z 授权实现。命名可以调整，但必须保持 no mutation by default、namespaced field、no new WebSocket message type、no endpoint 与 no playback。

The following APIs are only a conceptual sketch after a future runtime debug snapshot surface DEC; they are not implementation authorization from 08Z. Names may change, but the behavior must keep no mutation by default, a namespaced field, no new WebSocket message type, no endpoint, and no playback.

`attachMicroResponseRuntimeSummaryToDebugSnapshot(snapshot, summary, options?)` 应返回 copy-on-write snapshot 或 adapter view，不得默认 mutate 原 snapshot。`extractMicroResponseRuntimeSummaryFromDebugSnapshot(snapshot)` 应只读取 namespaced summary 并返回 sanitized result。

`attachMicroResponseRuntimeSummaryToDebugSnapshot(snapshot, summary, options?)` should return a copy-on-write snapshot or adapter view and must not mutate the original snapshot by default. `extractMicroResponseRuntimeSummaryFromDebugSnapshot(snapshot)` should only read a namespaced summary and return a sanitized result.

`validateMicroResponseRuntimeSnapshotSummary(snapshot)` 应验证 required sentinels、side-effect counters fixed at zero、forbidden fields 与 redaction status。`formatMicroResponseRuntimeSnapshotSummaryForObserver(snapshot)` 应只输出 08S observer-safe display payload。

`validateMicroResponseRuntimeSnapshotSummary(snapshot)` should validate required sentinels, side-effect counters fixed at zero, forbidden fields, and redaction status. `formatMicroResponseRuntimeSnapshotSummaryForObserver(snapshot)` should output only the 08S observer-safe display payload.

## 10. Contract Impact / Contract Impact

本 DEC 没有 immediate contract impact。它不改 `src/types.ts`、不改 `ServerMessage` / `ClientMessage`、不改 WebSocket schema、不新增 endpoint、不改 provider interface、不改 Debug Console live source、不改 runtime snapshot adapter、不接 Unity。

This DEC has no immediate contract impact. It changes no `src/types.ts`, `ServerMessage` / `ClientMessage`, WebSocket schema, endpoint, provider interface, Debug Console live source, runtime snapshot adapter, or Unity integration.

未来如果 Owner 想让 runtime_export summary 进入真实 runtime debug snapshot，应先做 `WP-RUNTIME-DEBUG-SNAPSHOT-SURFACE-DEC`，定义 redaction-safe namespaced debug surface 与 raw JSON exposure rule，再决定是否进入 implementation。

If Owner later wants runtime_export summaries to enter a real runtime debug snapshot, the next step should first be `WP-RUNTIME-DEBUG-SNAPSHOT-SURFACE-DEC`, defining a redaction-safe namespaced debug surface and raw JSON exposure rule before any implementation is considered.

## 11. 红线 / Redlines

08Z 不实现 runtime streaming、不实现 snapshot adapter、不改 `src/**`、不改 `public/**`、不改 `tests/**`、不新增 endpoint、不改 WebSocket schema、不改 `ServerMessage` / `ClientMessage`、不接 Unity、不实现 playback、不实现 mixer、不实现 AEC/no-self-trigger、不触 OPC、不执行 inference、不生成或读取 audio。

08Z implements no runtime streaming, no snapshot adapter, no `src/**`, no `public/**`, no `tests/**`, no endpoint, no WebSocket schema, no `ServerMessage` / `ClientMessage`, no Unity, no playback, no mixer, no AEC/no-self-trigger, no OPC, no inference, and no audio generation or audio read.

08Z 不读取或上传 real speech / reference audio / `prompt_wav`，不做 voice clone / adaptation / fine-tune，不提交 audio binary / raw logs / raw metrics，不访问 `/data/joi-voice-lab/**`，不触 Walla WEM，不改 Google Drive mirror，不发 roadshow signal，不重启 HIMO 8891。

08Z reads or uploads no real speech, reference audio, or `prompt_wav`; performs no voice clone, adaptation, or fine-tune; commits no audio binary, raw logs, or raw metrics; accesses no `/data/joi-voice-lab/**`; touches no Walla WEM; edits no Google Drive mirror; sends no roadshow signal; and restarts no HIMO 8891.

## 12. 验收标准 / Acceptance Criteria

验收标准是新增本 DEC 文档、追加 `DEC-091`、更新 manifest / changelog / working note，并且所有正文按中文段落后跟英文对应段落的双语主阅读路径呈现。

The acceptance criteria are to add this DEC document, append `DEC-091`, update the manifest / changelog / working note, and present all body text in the bilingual main reading path with each Chinese paragraph followed by its English counterpart.

验证必须通过 `Docs/DOC_MANIFEST.json` parse、`npm run docs:check-bilingual`、`git diff --check`、`npm run after:verify`、build、unit tests、staged audio/binary guard、forbidden path check、Walla WEM untouched check，并确认 no `src/**` / `public/**` / `tests/**` diff。

Validation must pass `Docs/DOC_MANIFEST.json` parse, `npm run docs:check-bilingual`, `git diff --check`, `npm run after:verify`, build, unit tests, staged audio/binary guard, forbidden path check, Walla WEM untouched check, and confirmation of no `src/**`, `public/**`, or `tests/**` diff.

## 13. 后续工作包 / Follow-up WPs

推荐下一步不是 09A implementation，而是 `WP-RUNTIME-DEBUG-SNAPSHOT-SURFACE-DEC`。该 WP 应先定义 runtime debug snapshot 是否可以拥有 redaction-safe namespaced internal debug fields、raw Debug Console JSON 是否需要 redaction / gating、以及是否允许任何 typed payload extension。

The recommended next step is not 09A implementation, but `WP-RUNTIME-DEBUG-SNAPSHOT-SURFACE-DEC`. That WP should first define whether runtime debug snapshots may have redaction-safe namespaced internal debug fields, whether raw Debug Console JSON needs redaction / gating, and whether any typed payload extension is allowed.

只有在该 surface DEC 证明 Option B 可零 contract change 时，才可进入 `WP-VOICE-DUPLEX-09A-MICRO-RESPONSE-RUNTIME-SNAPSHOT-SUMMARY-ADAPTER-IMPLEMENT` 或等价 adapter implementation WP。

Only if that surface DEC proves Option B can be done with zero contract change may the project enter `WP-VOICE-DUPLEX-09A-MICRO-RESPONSE-RUNTIME-SNAPSHOT-SUMMARY-ADAPTER-IMPLEMENT` or an equivalent adapter implementation WP.
