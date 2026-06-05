# Doc 115 — JOI Voice Micro-response Debug Console Live Snapshot Observer DEC / JOI 语音微回应 Debug Console 实时快照观察器决策

Status: Accepted for Option B safe UI implementation / 状态：接受 Option B 安全 UI 实现
DEC: DEC-104
WP: WP-VOICE-DUPLEX-09W-MICRO-RESPONSE-DEBUG-CONSOLE-LIVE-SNAPSHOT-OBSERVER-DEC-AND-SAFE-IMPLEMENT-GOAL
Baseline: e697a29 feat(voice): attach micro-response summary diagnostics
Execution side: Win11 Codex -> HIMO-KL-JOI
Date: 2026-06-05

## 1. 摘要 / Summary

本 DEC 决定 Debug Console 可以新增一个只读 micro-response dry-run 诊断卡片，数据源只能是既有 `debug_snapshot.payload.diagnostics.micro_response_sink_summary`。该 UI 不新增 endpoint，不改变 WebSocket schema，不改变 `ClientMessage` / `ServerMessage`，不改变 `SessionRecord` / `session.payload`，不触发 scheduler/coordinator/live hook，不播放音频，不读取或展示 raw sink records。

This DEC decides that the Debug Console may add a read-only micro-response dry-run diagnostics card whose only data source is the existing `debug_snapshot.payload.diagnostics.micro_response_sink_summary`. The UI must add no endpoint, change no WebSocket schema, change no `ClientMessage` / `ServerMessage`, change no `SessionRecord` / `session.payload`, trigger no scheduler/coordinator/live hook, play no audio, and read or render no raw sink records.

选择 Option B：基于现有 snapshot diagnostics 和既有 Debug Console extension slot 实现最小只读卡片。Option D 的 endpoint/stream/WebSocket 方案和 Option E 的 raw trace records 展示方案明确拒绝。

The selected option is Option B: implement the smallest read-only card using the existing snapshot diagnostics and existing Debug Console extension slot. Option D, which would add endpoint/stream/WebSocket behavior, and Option E, which would render raw trace records, are explicitly rejected.

## 2. 背景 / Background

09R-R2 已经把 runtime live hook 的 dry-run 结果写入每会话 09P sink；09T 增加了 `micro_response_sink_summary` 的 redaction-safe summary source；09U / DEC-103 授权 09V 把该 summary 接入 live `debug_snapshot.payload.diagnostics`；09V 的落地提交为 `e697a29`。

09R-R2 already wrote runtime live-hook dry-run results into the per-session 09P sink; 09T added the redaction-safe `micro_response_sink_summary` source; 09U / DEC-103 authorized 09V to attach that summary to live `debug_snapshot.payload.diagnostics`; 09V landed at commit `e697a29`.

09V 的集成边界是只读：读取已有 sink，不创建 sink，不修改 sink，不触发 scheduler/coordinator/live hook，不改变 endpoint/WebSocket/client/server schema，也没有修改 public UI。本 WP 只评估是否可以把已有 diagnostics 安全地显示在 Debug Console 页面。

The 09V integration boundary is read-only: it reads an existing sink, creates no sink, mutates no sink, triggers no scheduler/coordinator/live hook, changes no endpoint/WebSocket/client/server schema, and did not modify public UI. This WP only evaluates whether the existing diagnostics can be safely displayed on the Debug Console page.

## 3. 当前状态 / Current State

`src/voice/microResponseDebugSnapshotSinkSummarySource.ts` 定义了 diagnostics namespace `micro_response_sink_summary`。其 payload 已经包含 `dry_run_only: true`、`observer_safe: true`、`summary_only: true`、`raw_records_exposed: false`、`no_audio_playback: true`、`no_provider_call: true`、`no_network_request: true`、`no_file_io: true`、`scheduler_called: false`、`coordinator_called: false`、`live_hook_called: false`、`runtime_effect: false`、`playback_started: false`、`client_event_emitted: false` 等哨兵字段。

`src/voice/microResponseDebugSnapshotSinkSummarySource.ts` defines the diagnostics namespace `micro_response_sink_summary`. Its payload already includes sentinel fields such as `dry_run_only: true`, `observer_safe: true`, `summary_only: true`, `raw_records_exposed: false`, `no_audio_playback: true`, `no_provider_call: true`, `no_network_request: true`, `no_file_io: true`, `scheduler_called: false`, `coordinator_called: false`, `live_hook_called: false`, `runtime_effect: false`, `playback_started: false`, and `client_event_emitted: false`.

该 summary 的允许展示字段包括 status、available、observer gate 状态、record_count、max_records、latest_status、status_breakdown、final_action_breakdown、validation_error_count 和 redaction metadata。它明确省略 raw records、transcript、audio、path、client/server payload、session payload。

The summary allowlist includes status, availability, observer gate state, record_count, max_records, latest_status, status_breakdown, final_action_breakdown, validation_error_count, and redaction metadata. It explicitly omits raw records, transcript, audio, path, client/server payload, and session payload.

## 4. Debug Console 表面发现 / Debug Console Surface Finding

`public/debug.html` 已经在收到 `debug_snapshot` WebSocket message 后调用 `updateState(snapshotMessage)`，并在该函数内从同一份 snapshot 驱动多个只读视觉层，包括 Runtime Flow、Face Card、Insight Cards、Raw Debug JSON、Cockpit 和 Joi State Narrative。页面已经有 `debugConsoleExtensionSlot` 隐藏挂载区。

`public/debug.html` already calls `updateState(snapshotMessage)` when it receives a `debug_snapshot` WebSocket message, and that function already drives several read-only visual layers from the same snapshot, including Runtime Flow, Face Card, Insight Cards, Raw Debug JSON, Cockpit, and Joi State Narrative. The page already has a hidden `debugConsoleExtensionSlot` mount area.

`public/debug-console-extension-slot.js` 已经提供 inert extension slot API：`createDebugConsoleExtensionSlot`、`registerDebugConsoleExtension`、`renderDebugConsoleExtensions`、`validateDebugConsoleExtensionPayload`。该模块默认不发网络请求，不接 WebSocket，不播放音频，并在 payload validation 中拒绝 audio、raw transcript、OPC path、client/server message、endpoint 等字段。

`public/debug-console-extension-slot.js` already provides an inert extension slot API: `createDebugConsoleExtensionSlot`, `registerDebugConsoleExtension`, `renderDebugConsoleExtensions`, and `validateDebugConsoleExtensionPayload`. The module sends no network requests by default, does not attach to WebSocket, does not play audio, and rejects fields such as audio, raw transcript, OPC path, client/server message, and endpoint during payload validation.

因此，repo 证据支持一个纯 public/UI 的 Option B：在 `updateState` 内把已经收到的 snapshot 交给一个只读 observer module，由该 module 只读取 `payload.diagnostics.micro_response_sink_summary` 并渲染 allowlist 字段。

Therefore, repo evidence supports a pure public/UI Option B: pass the already received snapshot from `updateState` into a read-only observer module, and let that module only read `payload.diagnostics.micro_response_sink_summary` and render allowlisted fields.

## 5. 问题 / Problem

Owner 需要在 Debug Console 页面看到 micro-response runtime dry-run trace 的安全 live snapshot 摘要，但不能把 internal trace observer 升级成 client-visible runtime feature，也不能新增 endpoint、WebSocket event、message schema、session payload 或音频播放行为。

The Owner needs to see a safe live snapshot summary of micro-response runtime dry-run traces on the Debug Console page, without promoting the internal trace observer into a client-visible runtime feature and without adding endpoints, WebSocket events, message schemas, session payload, or audio playback behavior.

核心问题不是“能否展示数据”，而是“展示是否只能消费已有 diagnostics，并且是否能证明它不会读取 raw records、不会触发 runtime、不会改变 contract”。

The core question is not whether data can be displayed, but whether the display can consume only existing diagnostics and prove that it does not read raw records, trigger runtime behavior, or change contracts.

## 6. 逐项回答 / Required Answers

| # | 中文回答 | English answer |
|---|---|---|
| 1 | 页面应展示 `micro_response_sink_summary` 的只读 dry-run 摘要状态、计数、breakdown 和安全哨兵。 | The page should show the read-only dry-run summary state, counts, breakdowns, and safety sentinels from `micro_response_sink_summary`. |
| 2 | UI 只消费 `debug_snapshot.payload.diagnostics.micro_response_sink_summary`。 | The UI only consumes `debug_snapshot.payload.diagnostics.micro_response_sink_summary`. |
| 3 | 不需要新 endpoint。 | No new endpoint is needed. |
| 4 | 不需要 WebSocket schema/message 变化。 | No WebSocket schema/message change is needed. |
| 5 | 不需要 `ClientMessage` / `ServerMessage` 变化。 | No `ClientMessage` / `ServerMessage` change is needed. |
| 6 | 不需要 `SessionRecord` / `session.payload` 变化。 | No `SessionRecord` / `session.payload` change is needed. |
| 7 | 不需要新 server runtime behavior。 | No new server runtime behavior is needed. |
| 8 | 不需要 `DuplexOrchestrator` 变化。 | No `DuplexOrchestrator` change is needed. |
| 9 | 需要最小 `public/**` 变化：script include、snapshot refresh hook、observer module。 | Minimal `public/**` changes are needed: script include, snapshot refresh hook, and observer module. |
| 10 | 本 WP 允许 `public/**`，因为 Option B 已被本 DEC 授权且不触 contract。 | This WP allows `public/**` because Option B is authorized by this DEC and does not touch contracts. |
| 11 | 已有 Debug Console 文件是 `public/debug.html`，已有 extension slot 和 micro-response observer 栈。 | The existing Debug Console file is `public/debug.html`, with an existing extension slot and micro-response observer stack. |
| 12 | 已有 `debugConsoleExtensionSlot` 和 `public/debug-console-extension-slot.js`。 | Existing surfaces are `debugConsoleExtensionSlot` and `public/debug-console-extension-slot.js`. |
| 13 | 可展示 status、available、observer_gate_enabled、record_count、max_records、latest_status、status_breakdown、final_action_breakdown、validation_error_count、redaction metadata 和安全 false/true 哨兵。 | Allowlisted fields are status, available, observer_gate_enabled, record_count, max_records, latest_status, status_breakdown, final_action_breakdown, validation_error_count, redaction metadata, and safety true/false sentinels. |
| 14 | 禁止展示 raw records、record ids、transcript、user/assistant text、audio、audio path、provider payload、scheduler payload、client/server message、WebSocket payload、session payload、OPC path、logs、stack traces。 | Forbidden fields include raw records, record ids, transcript, user/assistant text, audio, audio path, provider payload, scheduler payload, client/server message, WebSocket payload, session payload, OPC path, logs, and stack traces. |
| 15 | diagnostics key 缺失时显示 absent/empty state，不报错。 | When the diagnostics key is absent, show an absent/empty state and do not throw. |
| 16 | observer gate off 时显示 disabled state。 | When the observer gate is off, show a disabled state. |
| 17 | sink absent 或 empty 时显示 absent/empty state 和 record count 0。 | When the sink is absent or empty, show an absent/empty state and record count 0. |
| 18 | records 存在时只显示 count/status/breakdown/sentinels。 | When records exist, show only count/status/breakdown/sentinels. |
| 19 | 通过 allowlist rendering、recursive denylist validation、string marker checks 和测试断言避免 raw trace/transcript/audio 曝露。 | Raw trace/transcript/audio exposure is prevented through allowlist rendering, recursive denylist validation, string marker checks, and tests. |
| 20 | 测试必须证明无 endpoint/WS/schema 变化、无 scheduler/coordinator/live hook 调用、无 raw records/ids/text/audio/path/session/client/server payload 渲染、snapshot 不被 mutation。 | Tests must prove no endpoint/WS/schema change, no scheduler/coordinator/live hook call, no raw records/ids/text/audio/path/session/client/server payload rendering, and no snapshot mutation. |
| 21 | deferred work 包括 micro-response runtime panel 深化、registry DEC、Unity 接入、streaming transport、audio mixer/AEC/no-self-trigger runtime 可视化。 | Deferred work includes deeper micro-response runtime panels, registry DEC, Unity integration, streaming transport, and audio mixer/AEC/no-self-trigger runtime visualization. |

## 7. 选项 / Options

### Option A — 不做 UI visualization / No UI Visualization Yet

继续只让 diagnostics 存在于 payload 中，通过 raw debug JSON 或测试读取；不新增任何 public UI。该方案最保守，但 Owner 无法在 Debug Console 中直接看到可读摘要。

Keep diagnostics available only inside the payload, readable through raw debug JSON or tests, and add no public UI. This is the most conservative option, but the Owner cannot directly see a readable summary in the Debug Console.

### Option B — 用既有 snapshot payload 实现只读 Debug Console diagnostics card / Implement Read-only Debug Console Diagnostics Card Using Existing Snapshot Payload

在现有 Debug Console extension slot 中新增只读 observer card。该 card 只消费 `debug_snapshot.payload.diagnostics.micro_response_sink_summary`，不请求新数据，不发 WebSocket，不新增 endpoint，不改 server/client message，不改 session payload，不触发 scheduler，不创建或修改 sink。

Add a read-only observer card inside the existing Debug Console extension slot. The card only consumes `debug_snapshot.payload.diagnostics.micro_response_sink_summary`, requests no new data, sends no WebSocket message, adds no endpoint, changes no server/client message, changes no session payload, triggers no scheduler, and creates or mutates no sink.

### Option C — 等待独立 public/UI 授权后再实现 / Implement UI Only After Separate Public/UI Authorization

如果 Debug Console public surface 需要单独治理或冻结例外，本 WP 应只写 DEC 并推迟 UI。当前 repo 证据显示 `public/**` 已在本 WP 允许范围内，且现有 extension slot 正是为这种安全挂载面准备，因此无需选择该方案。

If the Debug Console public surface required separate governance or a frozen exception, this WP should remain DEC-only and defer UI. Current repo evidence shows `public/**` is allowed for this WP and the existing extension slot was prepared for this safe mount surface, so this option is not selected.

### Option D — 新增 endpoint / stream / WebSocket event / Add Endpoint, Stream, or WebSocket Event

该方案会把 internal diagnostics 变成新 contract surface，违反本 WP 红线，也会扩大 runtime/client coupling。必须拒绝。

This option would turn internal diagnostics into a new contract surface, violates this WP's redlines, and expands runtime/client coupling. It must be rejected.

### Option E — 展示 raw trace records / Show Raw Trace Records

该方案会暴露 record ids、raw text、audio/path/message/session payload 的风险，违反 09T/09V redaction boundary。必须拒绝。

This option risks exposing record ids, raw text, audio/path/message/session payload, and violates the 09T/09V redaction boundary. It must be rejected.

## 8. 决策 / Decision

选择 Option B。本 WP 授权最小 public/UI 实现：新增一个只读 Debug Console observer module，并在 `public/debug.html` 中加入 script include 与小型 snapshot refresh hook。该 hook 只能把已经收到的 `snapshotMessage` 交给 observer module；observer module 只能读取 diagnostics summary allowlist 字段。

Option B is selected. This WP authorizes the smallest public/UI implementation: add a read-only Debug Console observer module and add a script include plus a small snapshot refresh hook in `public/debug.html`. The hook may only pass the already received `snapshotMessage` to the observer module; the observer module may only read allowlisted diagnostics summary fields.

本决策不授权任何 server/runtime/provider/audio/OPC/Unity/contract 变化。不授权 micro-response runtime implementation，不授权 audio playback，不授权 endpoint，不授权 WebSocket schema/message 变化，不授权 raw sink record exposure。

This decision authorizes no server/runtime/provider/audio/OPC/Unity/contract change. It does not authorize micro-response runtime implementation, audio playback, endpoint additions, WebSocket schema/message changes, or raw sink record exposure.

## 9. 决策理由 / Rationale

Option B 成立是因为数据已经通过 09V 进入既有 `debug_snapshot` diagnostics，Debug Console 已经消费同一类 snapshot，且 extension slot 已经提供只读、安全挂载和 duplicate id 防护。实现不需要改变 backend contract，只需要 public-side selected-field rendering。

Option B is valid because the data already enters existing `debug_snapshot` diagnostics through 09V, the Debug Console already consumes the same class of snapshot, and the extension slot already provides read-only safe mounting and duplicate-id protection. Implementation does not require backend contract changes; it only requires public-side selected-field rendering.

这比 raw JSON 更安全，因为 card 可以固定 allowlist、主动隐藏 raw records，并对 forbidden fields 做递归扫描。若未来 summary shape 漂移，UI 应进入 validation warning 或 absent/empty state，而不是直接展示 payload。

This is safer than raw JSON because the card can fix an allowlist, actively hide raw records, and recursively scan for forbidden fields. If the summary shape drifts later, the UI should enter validation warning or absent/empty state instead of directly rendering payload.

## 10. 允许实现边界 / Allowed Implementation Boundary

允许新增 `public/debug-console-micro-response-snapshot-diagnostics-observer.js` 或等价命名的 public module。允许在 `public/debug.html` 中新增 script include、最小 refresh hook，并在 existing extension slot 中渲染 card。

Adding `public/debug-console-micro-response-snapshot-diagnostics-observer.js` or an equivalent public module is allowed. Adding a script include, the smallest refresh hook in `public/debug.html`, and rendering a card in the existing extension slot are allowed.

允许新增或扩展 UI tests，更新 `DECISION_LOG.md`、`Docs/DOC_MANIFEST.json`、`CHANGELOG.md`、`WORKING_ON.md` 和本 DEC 文档。所有 staging 必须使用明确文件列表。

Adding or extending UI tests and updating `DECISION_LOG.md`, `Docs/DOC_MANIFEST.json`, `CHANGELOG.md`, `WORKING_ON.md`, and this DEC document are allowed. All staging must use explicit file lists.

## 11. 禁止实现边界 / Forbidden Implementation Boundary

禁止修改 `src/orchestrator/duplexOrchestrator.ts`、server runtime、endpoint/route、WebSocket schema、`ClientMessage`、`ServerMessage`、`SessionRecord`、`session.payload`、provider interface、`CosyVoiceTtsProvider`、artifact/audio route、Unity-facing code、OPC scripts、`/data/joi-voice-lab/**`、package dependencies、frozen exception ledger、Google Drive mirror 或 Walla WEM 报告。

Changing `src/orchestrator/duplexOrchestrator.ts`, server runtime, endpoint/route, WebSocket schema, `ClientMessage`, `ServerMessage`, `SessionRecord`, `session.payload`, provider interface, `CosyVoiceTtsProvider`, artifact/audio route, Unity-facing code, OPC scripts, `/data/joi-voice-lab/**`, package dependencies, frozen exception ledger, Google Drive mirror, or the Walla WEM report is forbidden.

禁止 UI 发起新的 fetch、XHR、WebSocket send、scheduler/coordinator/live hook 调用、audio element 创建、playback、TTS provider call、model/inference/audio generation、OPC access 或 roadshow signal。

The UI must not issue new fetch calls, XHR, WebSocket sends, scheduler/coordinator/live hook calls, audio element creation, playback, TTS provider calls, model/inference/audio generation, OPC access, or roadshow signals.

## 12. UI 数据契约 / UI Data Contract

UI 输入为完整 `snapshotMessage`，但 observer module 只能读取 `snapshotMessage.payload.diagnostics.micro_response_sink_summary`。如果路径缺失、类型不匹配或 validation 失败，UI 应显示 absent/validation warning，而不是渲染原始对象。

The UI input is the full `snapshotMessage`, but the observer module may only read `snapshotMessage.payload.diagnostics.micro_response_sink_summary`. If the path is missing, the type does not match, or validation fails, the UI should show absent/validation warning instead of rendering the raw object.

UI 不得把 summary 写回 snapshot，不得修改 `payload`、`session`、`diagnostics` 或任何 runtime object。测试必须验证输入 snapshot 不被 mutation。

The UI must not write the summary back to the snapshot, and must not modify `payload`, `session`, `diagnostics`, or any runtime object. Tests must verify that the input snapshot is not mutated.

## 13. 字段 Allowlist / Field Allowlist

允许显示：`status`、`available`、`observer_gate_enabled`、`observer_gate_env_var`、`record_count`、`max_records`、`latest_status`、`status_breakdown`、`final_action_breakdown`、`validation_error_count`、`redaction.strategy`、`redaction.raw_records_omitted`、`redaction.transcript_omitted`、`redaction.audio_omitted`、`redaction.path_omitted`、`redaction.client_server_payload_omitted`、`redaction.session_payload_omitted`、`dry_run_only`、`observer_safe`、`summary_only`、`raw_records_exposed`、`no_audio_playback`、`no_provider_call`、`no_network_request`、`no_file_io`、`scheduler_called`、`coordinator_called`、`live_hook_called`、`runtime_effect`、`playback_started`、`client_event_emitted`。

Allowed fields are: `status`, `available`, `observer_gate_enabled`, `observer_gate_env_var`, `record_count`, `max_records`, `latest_status`, `status_breakdown`, `final_action_breakdown`, `validation_error_count`, `redaction.strategy`, `redaction.raw_records_omitted`, `redaction.transcript_omitted`, `redaction.audio_omitted`, `redaction.path_omitted`, `redaction.client_server_payload_omitted`, `redaction.session_payload_omitted`, `dry_run_only`, `observer_safe`, `summary_only`, `raw_records_exposed`, `no_audio_playback`, `no_provider_call`, `no_network_request`, `no_file_io`, `scheduler_called`, `coordinator_called`, `live_hook_called`, `runtime_effect`, `playback_started`, and `client_event_emitted`.

breakdown 字段只允许展示 key/count 聚合。key 必须经过安全文本处理；过长、疑似路径、疑似 raw payload marker 的 key 必须被 redacted 或拒绝。

Breakdown fields may only render key/count aggregates. Keys must pass safe text handling; overly long keys, path-like keys, or keys that look like raw payload markers must be redacted or rejected.

## 14. 字段 Denylist / Field Denylist

禁止读取或展示：`records`、`raw_records`、`record_id`、`latest_record_id`、`request_id`、`session_id`、`turn_id`、`trace_id`、`transcript`、`raw_transcript`、`user_text`、`assistant_text`、`raw_text`、`selected_text_label`、`selected_asset_id`、`audio`、`audio_base64`、`raw_audio`、`audio_bytes`、`audio_path`、`local_audio_path`、`audio_file`、`opc_path`、`prompt_wav`、`reference_audio`、`provider_payload`、`scheduler_payload`、`client_message`、`server_message`、`ws_payload`、`SessionRecord`、`session_payload`、`debug_snapshot`、logs、stack traces 和 `/data/joi-voice-lab/**`。

Forbidden fields include `records`, `raw_records`, `record_id`, `latest_record_id`, `request_id`, `session_id`, `turn_id`, `trace_id`, `transcript`, `raw_transcript`, `user_text`, `assistant_text`, `raw_text`, `selected_text_label`, `selected_asset_id`, `audio`, `audio_base64`, `raw_audio`, `audio_bytes`, `audio_path`, `local_audio_path`, `audio_file`, `opc_path`, `prompt_wav`, `reference_audio`, `provider_payload`, `scheduler_payload`, `client_message`, `server_message`, `ws_payload`, `SessionRecord`, `session_payload`, `debug_snapshot`, logs, stack traces, and `/data/joi-voice-lab/**`.

如果 summary 未来错误地带入 forbidden field，UI 必须显示 validation warning，并且不能把 forbidden value 放入 DOM text。

If the summary later accidentally contains a forbidden field, the UI must show a validation warning and must not put the forbidden value into DOM text.

## 15. 状态行为 / State Behavior

当 diagnostics 缺失或 `micro_response_sink_summary` 缺失时，UI 显示 `absent` 或 empty copy：“No micro-response dry-run summary available for this snapshot.”。

When diagnostics is missing or `micro_response_sink_summary` is missing, the UI shows `absent` or empty copy: “No micro-response dry-run summary available for this snapshot.”

当 `status` 为 `observer_disabled` 或 `observer_gate_enabled` 为 false 时，UI 显示 `disabled`，并提示需要启用 `JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED` 且经过 gated dry-run turn 才会有 summary。

When `status` is `observer_disabled` or `observer_gate_enabled` is false, the UI shows `disabled` and explains that `JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED` plus a gated dry-run turn is required to populate the summary.

当 `status` 为 `sink_absent` 或 `record_count` 为 0 时，UI 显示 `empty`，并保留 dry-run/no-audio/no-client-event badges。

When `status` is `sink_absent` or `record_count` is 0, the UI shows `empty` while retaining dry-run/no-audio/no-client-event badges.

当 `record_count` 大于 0 且 summary 通过 validation 时，UI 显示 `records available`、计数、latest status、status breakdown、final action breakdown、validation error count 和 redaction summary。

When `record_count` is greater than 0 and the summary passes validation, the UI shows `records available`, counts, latest status, status breakdown, final action breakdown, validation error count, and redaction summary.

## 16. Gate 行为 / Gate Behavior

UI 不拥有 gate，也不改变 gate；UI 只能显示 summary 中已有的 gate 状态。启用/关闭 `JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED` 仍由 runtime 侧治理和启动配置决定。

The UI does not own or change the gate; it only displays the gate state already present in the summary. Enabling or disabling `JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED` remains governed by runtime-side configuration.

UI 不得通过按钮、localStorage、query param、fetch、WebSocket 或 DOM 事件修改 micro-response gate。

The UI must not change the micro-response gate through buttons, localStorage, query parameters, fetch, WebSocket, or DOM events.

## 17. 只读与 No-trigger 规则 / Read-only and No-trigger Rules

observer module 只能执行 DOM rendering、validation 和局部 view normalization。它不得导入 runtime module，不得访问 scheduler/coordinator/live hook 名称，不得调用 provider，不得创建 audio element，不得播放或探测音频文件。

The observer module may only perform DOM rendering, validation, and local view normalization. It must not import runtime modules, access scheduler/coordinator/live hook names, call providers, create audio elements, or play/probe audio files.

`updateState` refresh hook 只允许调用 observer 的 refresh 函数，并在异常时 defensive no-op。它不得发送 message，不得 fetch，不得写盘，不得写 back into snapshot。

The `updateState` refresh hook may only call the observer refresh function and defensively no-op on errors. It must not send messages, fetch, write files, or write back into the snapshot.

## 18. Client/WebSocket/Session 隔离 / Client, WebSocket, and Session Isolation

本 WP 不新增 `debug_snapshot` 请求字段，不新增 WebSocket event，不新增 client-visible micro-response event，也不修改现有 WebSocket message discriminator。

This WP adds no `debug_snapshot` request field, no WebSocket event, no client-visible micro-response event, and no change to existing WebSocket message discriminators.

本 WP 不修改 `SessionRecord` 或 `session.payload`，也不把 micro-response dry-run summary 暴露为 session data。summary 仍然只属于 debug diagnostics。

This WP changes no `SessionRecord` or `session.payload`, and does not expose the micro-response dry-run summary as session data. The summary remains debug diagnostics only.

## 19. 测试要求 / Test Requirements

测试必须覆盖 diagnostics 缺失、summary key 缺失、disabled、sink absent、empty、records available、validation warning、unknown shape no crash 和 snapshot no mutation。测试还必须断言 UI 不渲染 raw records、record ids、transcript、audio/path、client/server/session payload 和 OPC path。

Tests must cover missing diagnostics, missing summary key, disabled, sink absent, empty, records available, validation warning, unknown shape no crash, and snapshot no mutation. Tests must also assert that the UI does not render raw records, record ids, transcript, audio/path, client/server/session payload, or OPC path.

静态测试必须断言新增 public module 不包含 `fetch(`、`XMLHttpRequest`、`WebSocket`、`new Audio`、`createElement("audio")`、`/api/`、scheduler/coordinator/live hook runtime terms、`ClientMessage`、`ServerMessage`、`CosyVoiceTtsProvider` 或 roadshow signal。

Static tests must assert that the new public module does not contain `fetch(`, `XMLHttpRequest`, `WebSocket`, `new Audio`, `createElement("audio")`, `/api/`, scheduler/coordinator/live hook runtime terms, `ClientMessage`, `ServerMessage`, `CosyVoiceTtsProvider`, or roadshow signals.

## 20. 验收标准 / Acceptance Criteria

本 DEC 的验收标准是：DEC-104 已记录；Doc115 已登记到 manifest；Debug Console 只读 card 可以在 diagnostics 缺失、summary 缺失、observer disabled、sink absent、empty 和 records available 情况下安全渲染；测试证明 raw records、ids、transcript、audio/path、client/server/session payload 不会进入 DOM。

The acceptance criteria for this DEC are: DEC-104 is recorded; Doc115 is registered in the manifest; the Debug Console read-only card renders safely when diagnostics is missing, the summary is missing, the observer is disabled, the sink is absent, the sink is empty, and records are available; tests prove that raw records, ids, transcript, audio/path, and client/server/session payload do not enter the DOM.

实现验收还要求：不修改 `src/**`，不新增 endpoint，不修改 WebSocket schema/message，不修改 `ClientMessage` / `ServerMessage`，不修改 `SessionRecord` / `session.payload`，不触发 scheduler/coordinator/live hook，不播放或读取音频，不访问 OPC 或 `/data/joi-voice-lab/**`。

Implementation acceptance also requires: no `src/**` change, no endpoint addition, no WebSocket schema/message change, no `ClientMessage` / `ServerMessage` change, no `SessionRecord` / `session.payload` change, no scheduler/coordinator/live hook trigger, no audio playback or read, and no OPC or `/data/joi-voice-lab/**` access.

## 21. 验证要求 / Validation Requirements

完成实现后必须运行 targeted UI tests、`npm run build`、`npm run test:unit`、`npm run docs:check-bilingual`、`python3 -m json.tool Docs/DOC_MANIFEST.json`、`git diff --check`、`git diff --cached --check`、`npm run after:verify`、forbidden surface guards 和 audio/model/binary guard。

After implementation, the required validation is targeted UI tests, `npm run build`, `npm run test:unit`, `npm run docs:check-bilingual`, `python3 -m json.tool Docs/DOC_MANIFEST.json`, `git diff --check`, `git diff --cached --check`, `npm run after:verify`, forbidden surface guards, and the audio/model/binary guard.

如果 redline term scan 因 DEC denylist 或测试 guard 出现合法命中，checkpoint 必须人工解释，不得把命中当作未检查。

If the redline term scan reports legitimate matches from DEC denylist or test guards, the checkpoint must explain the manual inspection instead of treating the matches as unchecked.

## 22. 红线 / Redlines

不新增 endpoint；不修改 WebSocket schema/message；不修改 `ClientMessage` / `ServerMessage`；不修改 `SessionRecord` / `session.payload`；不修改 `DuplexOrchestrator`；不修改 provider interface / `CosyVoiceTtsProvider`；不触 playback/audio/OPC/inference；不访问 `/data/joi-voice-lab/**`。

No endpoint may be added; no WebSocket schema/message may change; no `ClientMessage` / `ServerMessage` may change; no `SessionRecord` / `session.payload` may change; no `DuplexOrchestrator` may change; no provider interface / `CosyVoiceTtsProvider` may change; no playback/audio/OPC/inference may be touched; `/data/joi-voice-lab/**` must not be accessed.

不展示 raw transcript/audio/path/message payload；不展示 raw sink records；UI 不触发 runtime scheduling；不触 Walla WEM；不编辑 Google Drive mirror；不发 roadshow signal；不新增 npm dependency。

No raw transcript/audio/path/message payload may be shown; no raw sink records may be shown; the UI must not trigger runtime scheduling; Walla WEM must not be touched; Google Drive mirror must not be edited; no roadshow signal may be sent; no npm dependency may be added.

## 23. 后续工作 / Follow-up Work

建议下一 WP 为 `WP-VOICE-DUPLEX-09X-MICRO-RESPONSE-DEBUG-CONSOLE-LIVE-SNAPSHOT-OBSERVER-VALIDATION-AND-OWNER-REVIEW`，用于 Owner 在实际 Debug Console 中观察 09W 卡片，并决定是否进入更深的 registry / runtime panel / Unity-facing 可视化设计。

The recommended next WP is `WP-VOICE-DUPLEX-09X-MICRO-RESPONSE-DEBUG-CONSOLE-LIVE-SNAPSHOT-OBSERVER-VALIDATION-AND-OWNER-REVIEW`, where the Owner can observe the 09W card in the actual Debug Console and decide whether to move toward deeper registry, runtime panel, or Unity-facing visualization design.

streaming transport、audio mixer、AEC/no-self-trigger runtime visualization、micro-response registry DEC、Unity integration 和 production client exposure 都仍然 deferred，不能从本 DEC 推导为已授权。

Streaming transport, audio mixer, AEC/no-self-trigger runtime visualization, micro-response registry DEC, Unity integration, and production client exposure remain deferred and cannot be inferred as authorized by this DEC.

## 24. 参考 / References

- `Docs/113_JOI_Voice_Micro_Response_Debug_Console_Trace_Observer_DEC_zh.md`
- `Docs/114_JOI_Voice_Micro_Response_Debug_Snapshot_Summary_Integration_Authorization_DEC_zh.md`
- `src/voice/microResponseDebugSnapshotSinkSummarySource.ts`
- `tests/voice/microResponseDebugSnapshotSummaryIntegration.test.ts`
- `public/debug.html`
- `public/debug-console-extension-slot.js`
- `public/debug-console-micro-response-trace-observer.js`

- `Docs/113_JOI_Voice_Micro_Response_Debug_Console_Trace_Observer_DEC_zh.md`
- `Docs/114_JOI_Voice_Micro_Response_Debug_Snapshot_Summary_Integration_Authorization_DEC_zh.md`
- `src/voice/microResponseDebugSnapshotSinkSummarySource.ts`
- `tests/voice/microResponseDebugSnapshotSummaryIntegration.test.ts`
- `public/debug.html`
- `public/debug-console-extension-slot.js`
- `public/debug-console-micro-response-trace-observer.js`
