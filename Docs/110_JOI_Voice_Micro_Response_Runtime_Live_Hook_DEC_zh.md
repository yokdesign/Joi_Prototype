# Doc 110 — JOI Voice Micro-response Runtime Live Hook DEC / JOI 语音微回应运行时实时挂钩决策

状态：已决策，DEC-only。本文件属于 `WP-VOICE-DUPLEX-09O-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-DEC`，执行端为 Win11 Codex → HIMO-KL-JOI，基线为 `eb97dfd`，DEC 编号为 `DEC-099`。

Status: decided, DEC-only. This file belongs to `WP-VOICE-DUPLEX-09O-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-DEC`, executed from Win11 Codex to HIMO-KL-JOI, with baseline `eb97dfd`, and uses `DEC-099`.

## 1. 上下文 / Context

A1 已建立 OPC CosyVoice3 resident HTTP service，A2 已建立 HIMO `CosyVoiceTtsProvider`，A3 已通过既有 artifact route 承载 Main Voice audio，A4 / A4B 已把 NVIDIA TTS NIM 的工程参照吸收为 offline vs streaming 双模式、`speech.data` / `speech.completed` 类事件语义、first-chunk / inter-chunk / completion latency metrics 与严格的 no voice-clone / no reference-audio 红线。以上链路仍然属于 Main Voice 或未来 streaming contract，不等于微回应 runtime playback 授权。

A1 established the OPC CosyVoice3 resident HTTP service, A2 established the HIMO `CosyVoiceTtsProvider`, A3 carries Main Voice audio through the existing artifact route, and A4 / A4B absorbed NVIDIA TTS NIM engineering ideas as offline vs streaming modes, `speech.data` / `speech.completed`-like event semantics, first-chunk / inter-chunk / completion latency metrics, and strict no voice-clone / no reference-audio redlines. Those paths still belong to Main Voice or future streaming contracts and do not authorize micro-response runtime playback.

08E through 09N have built the micro-response chain as internal dry-run primitives: metadata registry, provider, mixer policy, no-self-trigger policy, dry-run scheduler, evidence trace, metrics lifecycle, record-only instrumentation, opportunity context, explicit scheduler bridge, and 09M-N coordinator. The chain can now produce dry-run decisions when explicitly called, but it is still not attached to live runtime.

08E through 09N have built the micro-response chain as internal dry-run primitives: metadata registry, provider, mixer policy, no-self-trigger policy, dry-run scheduler, evidence trace, metrics lifecycle, record-only instrumentation, opportunity context, explicit scheduler bridge, and the 09M-N coordinator. The chain can now produce dry-run decisions when explicitly called, but it is still not attached to live runtime.

## 2. 问题 / Problem

09M-N 已经能在 explicit caller 提供 redaction-safe runtime summary 时调用 opportunity / scheduler / optional metrics chain；问题是 live runtime hook 是否可以安全地调用它。当前只读探测显示，runtime 有可读 session / turn / playback / safety state，但没有一个隔离的 dry-run result sink，能保证结果不会进入 debug snapshot payload session、client/server WebSocket payload、playback state、persistent transcript、raw storage 或其他用户可见面。

09M-N can already call the opportunity / scheduler / optional metrics chain when an explicit caller supplies a redaction-safe runtime summary; the problem is whether a live runtime hook can call it safely. The read-only probe shows that runtime has readable session / turn / playback / safety state, but does not yet have an isolated dry-run result sink that proves results will not enter the debug snapshot payload session, client/server WebSocket payloads, playback state, persistent transcripts, raw storage, or other user-visible surfaces.

若现在直接修改 `DuplexOrchestrator`，dry-run 结果很容易被误放进 frozen-sensitive runtime 邻域：`SessionRecord`、`debug_snapshot.payload.session`、`sendDebugSnapshot(...)`、`tts_chunk`、`turn_finished`、playback state、event log 或 Debug Console JSON。这个风险不是 09M-N coordinator 自身能解决的；它需要先有独立 result retention / exposure / lifecycle 边界。

If `DuplexOrchestrator` is modified immediately, dry-run results can easily be placed into frozen-sensitive runtime neighborhoods: `SessionRecord`, `debug_snapshot.payload.session`, `sendDebugSnapshot(...)`, `tts_chunk`, `turn_finished`, playback state, event logs, or Debug Console JSON. This risk cannot be solved by the 09M-N coordinator alone; it requires an independent result retention / exposure / lifecycle boundary first.

## 3. 什么算 live runtime hook / What Counts As Live Runtime Hook

live runtime hook 指任何从真实运行时自动触发 09M-N coordinator 的路径，包括 `DuplexOrchestrator` turn lifecycle、session lifecycle、speech playback lifecycle、WebSocket message handling、debug snapshot request path、provider callback、artifact transport callback、TUI / Debug Console live source 或任何会使用当前 live `SessionRecord` 的生产式调用点。

A live runtime hook means any path that automatically triggers the 09M-N coordinator from real runtime, including `DuplexOrchestrator` turn lifecycle, session lifecycle, speech playback lifecycle, WebSocket message handling, debug snapshot request paths, provider callbacks, artifact transport callbacks, TUI / Debug Console live sources, or any production-style call site that uses the current live `SessionRecord`.

不算 live runtime hook 的路径包括 unit test fixture、manual helper invocation、docs-only reasoning、explicit local smoke over synthetic metadata、以及只构造不持久化的 isolated module test。它们仍需遵守 dry-run-only 和 no raw content 红线，但不会自动接入真实 runtime。

Paths that do not count as a live runtime hook include unit test fixtures, manual helper invocation, docs-only reasoning, explicit local smoke over synthetic metadata, and isolated module tests that construct data without persistence. They still must follow dry-run-only and no raw-content redlines, but they are not automatically attached to real runtime.

## 4. 允许输入 / Allowed Inputs

未来 live hook 只能输入 redaction-safe runtime summary，而不是 live object dump。允许字段包括 stable internal `session_id` / `turn_id` identifiers, a request id or dry-run id, gate states, coarse turn phase, user-speaking boolean, interruption-candidate boolean, Main Voice state, playback-active boolean, safety mode, coarse risk labels, cooldown metadata, and timestamp / monotonic timing needed for safe ordering.

A future live hook may only input a redaction-safe runtime summary, not a live object dump. Allowed fields include stable internal `session_id` / `turn_id` identifiers, a request id or dry-run id, gate states, coarse turn phase, user-speaking boolean, interruption-candidate boolean, Main Voice state, playback-active boolean, safety mode, coarse risk labels, cooldown metadata, and timestamp / monotonic timing needed for safe ordering.

允许输入必须经过 schema / validator 检查，且不得携带 raw transcript、raw user text、raw assistant text、audio data、audio path、artifact URL、OPC path、provider raw request/response、credential、private project content 或任何暗示 audio 已播放的字段。输入缺失或不合法时，hook 必须返回 no-op / blocked-by-invalid-state，而不是推断、补全或降级到不安全数据。

Allowed input must pass schema / validator checks and must not carry raw transcripts, raw user text, raw assistant text, audio data, audio paths, artifact URLs, OPC paths, provider raw request/response, credentials, private project content, or any field implying audio playback. If input is missing or invalid, the hook must return no-op / blocked-by-invalid-state, not infer, fill, or fall back to unsafe data.

## 5. 禁止输入 / Forbidden Inputs

禁止把 `SessionRecord` 整体、`debug_snapshot.payload.session`、`ClientMessage` / `ServerMessage` raw payload、provider request / response object、raw conversation transcript、Main Voice raw text、microphone / ASR raw text、audio bytes/base64、WAV/MP3/OPUS/PCM content、`/data/joi-voice-lab/**` path、`prompt_wav`、reference audio、real speech、voice clone/adaptation/fine-tune material 或 private text 传入 micro-response live hook。

It is forbidden to pass the whole `SessionRecord`, `debug_snapshot.payload.session`, raw `ClientMessage` / `ServerMessage` payloads, provider request / response objects, raw conversation transcripts, Main Voice raw text, microphone / ASR raw text, audio bytes/base64, WAV/MP3/OPUS/PCM content, `/data/joi-voice-lab/**` paths, `prompt_wav`, reference audio, real speech, voice clone/adaptation/fine-tune material, or private text into the micro-response live hook.

禁止把 `debug_snapshot` request 当作 dry-run scheduler trigger；禁止把 Main Voice artifact route 当作 micro-response result transport；禁止把 A4 streaming-style `speech.data` / `speech.completed` 类事件语义套用到 09O runtime dry-run。09O 不产生 audio chunk，不产生 completion event，不生成 playback artifact，也不声明 first playable audio。

A `debug_snapshot` request must not become a dry-run scheduler trigger; the Main Voice artifact route must not become micro-response result transport; and the A4 streaming-style `speech.data` / `speech.completed`-like event semantics must not be applied to 09O runtime dry-run. 09O produces no audio chunk, no completion event, no playback artifact, and no first playable audio claim.

## 6. 当前证据 / Current Evidence

只读探测显示，`src/websocket/server.ts` 的 manual `debug_snapshot` path 会调用 `orch.getSnapshot(...)` 并记录 `snapshot.payload.session`；`src/types.ts` 仍把 `ServerMessage.debug_snapshot.payload.session` 定义为 `SessionRecord`；`src/debug/debugSnapshot.ts` 的 diagnostics envelope 是可选 debug payload，不是隐藏 result sink；`src/orchestrator/duplexOrchestrator.ts` 的 `getSnapshot(sessionId, diagnostics?)` 仍从 `this.sessions.snapshot(sessionId)` 取核心 session。

The read-only probe shows that the manual `debug_snapshot` path in `src/websocket/server.ts` calls `orch.getSnapshot(...)` and records `snapshot.payload.session`; `src/types.ts` still defines `ServerMessage.debug_snapshot.payload.session` as `SessionRecord`; the optional diagnostics envelope in `src/debug/debugSnapshot.ts` is a debug payload, not a hidden result sink; and `src/orchestrator/duplexOrchestrator.ts` still gets the core session through `this.sessions.snapshot(sessionId)` inside `getSnapshot(sessionId, diagnostics?)`.

09E `createMicroResponseRuntimeMetricsLifecycle(...)` 已存在于 `src/voice/**`，但当前 runtime 没有持有它，也没有 runtime-level lifecycle owner、retention policy、dispose policy 或 session cleanup integration。09M-N coordinator 目前标记 `coordinator_only: true`、`live_runtime_hook: false`、`debug_snapshot_attached: false`，这正是当前安全边界。

09E `createMicroResponseRuntimeMetricsLifecycle(...)` exists under `src/voice/**`, but runtime does not hold it today and has no runtime-level lifecycle owner, retention policy, dispose policy, or session cleanup integration. The 09M-N coordinator currently reports `coordinator_only: true`, `live_runtime_hook: false`, and `debug_snapshot_attached: false`, which is the current safe boundary.

## 7. Options / 选项

Option A — No live hook until separate result sink exists：完全不推进 live hook，直到另一个 WP 先证明独立 sink 存在。它安全但会让 09M-N coordinator 长期停留在 explicit test/helper stage。

Option A — No live hook until separate result sink exists: do not advance the live hook at all until another WP first proves that a separate sink exists. This is safe, but it leaves the 09M-N coordinator stuck in the explicit test/helper stage for longer.

Option B — Isolated dry-run result sink first, live hook later：先实现一个 default-off / inert / per-session / redaction-safe / non-client-visible result sink 或 lifecycle holder，只能保存 dry-run result metadata，并证明不会进入 debug snapshot payload session、client/server message、playback state、persistent transcript 或 raw storage；live hook 延后。

Option B — Isolated dry-run result sink first, live hook later: first implement a default-off / inert / per-session / redaction-safe / non-client-visible result sink or lifecycle holder that stores only dry-run result metadata and proves it does not enter the debug snapshot payload session, client/server messages, playback state, persistent transcripts, or raw storage; defer the live hook.

Option C — Default-off live hook into `DuplexOrchestrator` after proving sink safety：在 Option B 的 sink 安全性、frozen exception ledger、retention policy、cleanup policy 与 tests 都通过后，才允许一个 default-off live hook 调用 09M-N coordinator。

Option C — Default-off live hook into `DuplexOrchestrator` after proving sink safety: only after Option B proves sink safety and after the frozen exception ledger, retention policy, cleanup policy, and tests pass may a default-off live hook call the 09M-N coordinator.

Option D — Immediate live hook implementation：立即修改 `DuplexOrchestrator` 并接入 09M-N coordinator。此选项拒绝，除非同一个已授权 WP 同时拥有并已验证完全隔离的 sink；本 09O 不具备该授权，也不实现 runtime。

Option D — Immediate live hook implementation: immediately modify `DuplexOrchestrator` and attach the 09M-N coordinator. This option is rejected unless the same authorized WP already owns and has verified a fully isolated sink; 09O has no such authorization and implements no runtime.

## 8. Decision / 决策

本 DEC 选择 **Option B — Isolated dry-run result sink first, live hook later**。当前不允许触碰 `DuplexOrchestrator` 或任何 live runtime hook；必须先由后续 implementation WP 建立隔离 result sink / lifecycle holder，并证明 dry-run result 不会暴露到 debug snapshot session、client payload、server payload、playback、persistent transcript 或 raw storage。

This DEC selects **Option B — Isolated dry-run result sink first, live hook later**. Touching `DuplexOrchestrator` or any live runtime hook is not allowed yet; a later implementation WP must first establish an isolated result sink / lifecycle holder and prove that dry-run results do not leak into debug snapshot session, client payloads, server payloads, playback, persistent transcripts, or raw storage.

选择 Option B 的理由是：Option A 太保守，会阻断已完成的 09M-N coordinator 走向 runtime-ready；Option C 是正确未来方向，但前提尚未满足；Option D 越过 sink / frozen / exposure / lifecycle gates，应明确拒绝。Option B 保留主线节奏，同时把最危险的暴露面先隔离。

Option B is selected because Option A is too conservative and would block the completed 09M-N coordinator from becoming runtime-ready; Option C is the right future direction but its prerequisites are not met; Option D skips sink / frozen / exposure / lifecycle gates and must be explicitly rejected. Option B keeps the mainline moving while isolating the most dangerous exposure surface first.

## 9. Contract Impact / 合约影响

09O 本身不改 endpoint、不改 WebSocket schema、不改 `ServerMessage` / `ClientMessage`、不改 provider interface、不改 `CosyVoiceTtsProvider`、不接 Unity、不改 Debug Console live source、不新增 `speech.data` / `speech.completed` 类事件、不新增 Main Voice 或 micro-response audio transport。

09O itself changes no endpoint, no WebSocket schema, no `ServerMessage` / `ClientMessage`, no provider interface, no `CosyVoiceTtsProvider`, no Unity connection, no Debug Console live source, no `speech.data` / `speech.completed`-like events, and no Main Voice or micro-response audio transport.

任何未来 WP 若发现 A3 artifact route、A4 streaming chunk contract、WebSocket schema、debug snapshot payload、provider interface 或 endpoint 必须变化，必须 HARD STOP 并输出新的 DEC need。09O 不授权 contract migration。

Any future WP that finds it must change the A3 artifact route, A4 streaming chunk contract, WebSocket schema, debug snapshot payload, provider interface, or endpoints must HARD STOP and output a new DEC need. 09O does not authorize contract migration.

## 10. Provider Impact / Provider 影响

09O 不改变 Main Voice provider，也不改变 micro-response provider。`MicroResponseProvider` 仍是 metadata-only；`StreamingTTSProvider` / `CosyVoiceTtsProvider` 仍只属于 Main Voice；微回应 dry-run 不调用 OPC、不调用 TTS、不生成音频、不读取音频、不请求 artifact。

09O does not change the Main Voice provider and does not change the micro-response provider. `MicroResponseProvider` remains metadata-only; `StreamingTTSProvider` / `CosyVoiceTtsProvider` remain Main Voice concerns; micro-response dry-run does not call OPC, call TTS, generate audio, read audio, or request artifacts.

09E lifecycle helper 可以作为后续 sink 的组件被复用，但不能被误认为“runtime 已经安全持有 result sink”。当前 09E 是 internal helper，不是 runtime owner；后续 09P 必须证明 holder ownership、session isolation、retention、cleanup、redaction 与 no-exposure，而不是只把现有 lifecycle 指针塞进 orchestrator。

The 09E lifecycle helper may be reused as a component of the future sink, but it must not be mistaken for "runtime already safely holds a result sink." Today 09E is an internal helper, not a runtime owner; future 09P must prove holder ownership, session isolation, retention, cleanup, redaction, and no-exposure instead of merely placing an existing lifecycle pointer inside the orchestrator.

## 11. Result Sink / 结果存储边界

dry-run result 只允许存入后续新增的 isolated in-memory sink / lifecycle holder。该 sink 必须 per-session isolated、default-off、inert when missing、bounded by max sessions / max results、可显式 reset / dispose、与 session cleanup 对齐，并只保存 redaction-safe summary metadata、decision code、reason、gate state、trace validation status 与 side-effect sentinels。

Dry-run results may only be stored in a future isolated in-memory sink / lifecycle holder. That sink must be per-session isolated, default-off, inert when missing, bounded by max sessions / max results, explicitly resettable / disposable, aligned with session cleanup, and store only redaction-safe summary metadata, decision codes, reasons, gate states, trace validation status, and side-effect sentinels.

dry-run result 不得存入 `SessionRecord`、transcript、message history、debug snapshot `payload.session`、WebSocket queue、playback queue、TTS artifact metadata、local raw storage、OPC output、logs with raw private content 或 Google Drive mirror。若需要可观察性，只能通过 future explicit read-only redaction-safe summary path，并且需要独立授权。

Dry-run results must not be stored in `SessionRecord`, transcripts, message history, debug snapshot `payload.session`, WebSocket queues, playback queues, TTS artifact metadata, local raw storage, OPC outputs, logs containing raw private content, or Google Drive mirrors. If observability is needed, it may only use a future explicit read-only redaction-safe summary path with separate authorization.

## 12. Debug / Client Isolation / 调试与客户端隔离

09M-N coordinator 目前不能从 runtime 直接调用，因为还不能证明结果不会暴露到 debug snapshot payload session、client/server payload、playback state、persistent transcript 或 raw storage。只有当 09P sink 提供隔离证明后，后续 live hook DEC/implementation 才可讨论调用点。

The 09M-N coordinator cannot be called directly from runtime today because there is not yet proof that results avoid exposure through debug snapshot payload session, client/server payloads, playback state, persistent transcripts, or raw storage. Only after 09P sink proves isolation may a later live hook DEC/implementation discuss the call site.

Debug snapshot 只能读取 already-authorized / already-precomputed / redaction-safe summaries；snapshot request 不得触发 opportunity、scheduler、metrics record 或 sink write。Debug Console 不得显示 raw transcript、raw audio、OPC raw path、private text，也不得使用 “played / sent / heard / triggered audio” 或中文等义表达。

Debug snapshot may only read already-authorized / already-precomputed / redaction-safe summaries; a snapshot request must not trigger opportunity creation, scheduler execution, metrics recording, or sink writes. Debug Console must not show raw transcripts, raw audio, raw OPC paths, or private text, and must not use "played / sent / heard / triggered audio" semantics or their Chinese equivalents.

## 13. Gates / 开关策略

后续 sink gate 建议为 `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENABLED=true`，默认关闭且 literal `"true"` only；它只授权创建/持有/导出 internal dry-run result sink，不授权 live hook、scheduler、metrics、snapshot、client event 或 playback。

The recommended future sink gate is `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENABLED=true`, default-disabled and literal `"true"` only; it only authorizes creating / holding / exporting the internal dry-run result sink and does not authorize live hooks, scheduler calls, metrics, snapshots, client events, or playback.

后续 live hook gate 建议为 `JOI_MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENABLED=true`，必须晚于 sink gate，并且只有在 sink、opportunity gate、scheduler gate、可选 metrics gate 与 validation 全部满足时才可调用 09M-N。任何 gate 关闭时都必须 no-op：不创建 opportunity、不调用 scheduler、不写 sink、不写 metrics、不更新 snapshot、不发 client event、不播放音频。

The recommended future live hook gate is `JOI_MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENABLED=true`, which must come after the sink gate; it may call 09M-N only when the sink, opportunity gate, scheduler gate, optional metrics gate, and validation all pass. If any gate is off, behavior must be no-op: no opportunity creation, no scheduler call, no sink write, no metrics write, no snapshot update, no client event, and no audio playback.

现有 gates 继续分离：`JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true` 只授权 opportunity context；`JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED=true` 只授权 explicit scheduler bridge；`JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true` 只授权 record-only metrics into an explicit lifecycle。任何一个 gate 都不能替代其他 gate。

Existing gates stay separate: `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true` only authorizes opportunity context; `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED=true` only authorizes the explicit scheduler bridge; `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true` only authorizes record-only metrics into an explicit lifecycle. No gate may substitute for another.

## 14. Invalid / Missing State / 无效或缺失状态

若 session、turn、playback、safety、gate、sink 或 lifecycle state 缺失、过期、不一致或验证失败，future hook 必须返回 structured no-op，例如 `blocked_by_invalid_state`、`blocked_by_missing_sink`、`blocked_by_gate` 或 `blocked_by_validation`。它不得抛出会中断用户对话的异常，也不得回退到 raw runtime object 或 private text。

If session, turn, playback, safety, gate, sink, or lifecycle state is missing, stale, inconsistent, or validation-failing, the future hook must return a structured no-op such as `blocked_by_invalid_state`, `blocked_by_missing_sink`, `blocked_by_gate`, or `blocked_by_validation`. It must not throw an exception that interrupts the user conversation and must not fall back to raw runtime objects or private text.

无效状态下可以记录 redaction-safe counter 或 validation status，但不能记录 raw payload。若 sink 不存在或 disabled，hook 不得临时创建可见 storage，也不得把结果写进 debug/session/client/playback 结构作为替代。

Invalid state may record redaction-safe counters or validation status, but must not record raw payloads. If the sink is missing or disabled, the hook must not create visible temporary storage and must not write results into debug/session/client/playback structures as a substitute.

## 15. Acceptance Criteria / 验收标准

09O 的验收是 DEC-only：新增双语 Doc110，登记 `DECISION_LOG.md` 与 `Docs/DOC_MANIFEST.json`，更新 `CHANGELOG.md` / `WORKING_ON.md`，且不修改 `src/**`、`public/**`、`tests/**`。文档必须明确 live hook 定义、允许/禁止输入、result sink 位置、09E lifecycle 可复用但不足以直接 live-hook、debug/client isolation、gate-off 行为、invalid-state 行为、redlines 与后续 WP。

09O acceptance is DEC-only: add bilingual Doc110, register it in `DECISION_LOG.md` and `Docs/DOC_MANIFEST.json`, update `CHANGELOG.md` / `WORKING_ON.md`, and modify no `src/**`, `public/**`, or `tests/**`. The document must define live hook, allowed/forbidden inputs, result sink location, why 09E lifecycle may be reused but is not enough for direct live-hooking, debug/client isolation, gate-off behavior, invalid-state behavior, redlines, and follow-up WPs.

后续 09P 的验收必须包含 sink isolation tests、duplicate / missing / disabled no-op tests、per-session isolation tests、retention / reset / dispose tests、redaction validator tests、no debug/session/client/playback exposure sentinel tests、no endpoint/WebSocket/provider/public/orchestrator hook sentinel tests，以及 staged audio/binary guard。

Future 09P acceptance must include sink isolation tests, duplicate / missing / disabled no-op tests, per-session isolation tests, retention / reset / dispose tests, redaction validator tests, no debug/session/client/playback exposure sentinel tests, no endpoint/WebSocket/provider/public/orchestrator hook sentinel tests, and staged audio/binary guard.

## 16. Redlines / 红线

09O 不实现 runtime streaming、不新增 endpoint、不改 WebSocket schema、不改 `ServerMessage` / `ClientMessage`、不改 provider interface、不接 Unity、不实现 micro-response playback、不实现 mixer、不实现 AEC / no-self-trigger runtime、不部署 NVIDIA NIM、不 Docker、不触 OPC、不 inference、不生成或读取音频、不访问 `/data/joi-voice-lab/**`。

09O implements no runtime streaming, adds no endpoint, changes no WebSocket schema, changes no `ServerMessage` / `ClientMessage`, changes no provider interface, connects no Unity, implements no micro-response playback, implements no mixer, implements no AEC / no-self-trigger runtime, deploys no NVIDIA NIM, uses no Docker, touches no OPC, performs no inference, generates or reads no audio, and accesses no `/data/joi-voice-lab/**`.

绝不允许发生：dry-run decision 被当作 audio start；selected asset 被当作用户已听见；metrics record 被当作 client event；debug snapshot read 触发 scheduler；sink disabled 时写入可见 storage；raw transcript/audio/path/private content 进入 dry-run result；reference audio / `prompt_wav` / voice cloning / adaptation / fine-tune 进入微回应路线。

These must never happen: a dry-run decision treated as audio start; selected asset treated as user-heard audio; metrics record treated as client event; debug snapshot read triggering scheduler; visible storage writes when the sink is disabled; raw transcript/audio/path/private content entering dry-run results; reference audio / `prompt_wav` / voice cloning / adaptation / fine-tune entering the micro-response route.

## 17. Follow-up WPs / 后续 WP

推荐下一步 implementation WP：`WP-VOICE-DUPLEX-09P-MICRO-RESPONSE-RUNTIME-DRY-RUN-RESULT-SINK-IMPLEMENT`。范围只允许实现 isolated result sink / lifecycle holder，不接 live hook，不改 `DuplexOrchestrator`，不改 endpoint / WebSocket / provider interface / public client，不播放音频。

Recommended next implementation WP: `WP-VOICE-DUPLEX-09P-MICRO-RESPONSE-RUNTIME-DRY-RUN-RESULT-SINK-IMPLEMENT`. Its scope may only implement the isolated result sink / lifecycle holder; it must not attach the live hook, change `DuplexOrchestrator`, change endpoints / WebSocket / provider interfaces / public client, or play audio.

后续 live hook WP 应在 09P 通过后再启动，例如 `WP-VOICE-DUPLEX-09Q-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-DEC` 与后续 implementation WP。若 09Q/implementation 需要触碰 `src/orchestrator/**`，必须先准备 frozen exception ledger、明确 hook point、验证 sink safety，并保持 default-off / dry-run-only / no client event / no playback。

A later live hook WP should start only after 09P passes, for example `WP-VOICE-DUPLEX-09Q-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-DEC` followed by an implementation WP. If 09Q or its implementation must touch `src/orchestrator/**`, it must first prepare a frozen exception ledger, define the hook point, prove sink safety, and remain default-off / dry-run-only / no client event / no playback.

## 18. 参考 / References

参考：`Docs/81_JOI_Voice_A4_Duplex_TTS_Wiring_Plan_zh.md`、`Docs/82_JOI_Voice_Streaming_Audio_Contract_DEC_zh.md`、`Docs/103_Runtime_Debug_Snapshot_Surface_DEC_zh.md`、`Docs/105_JOI_Voice_Micro_Response_Runtime_Metrics_Lifecycle_DEC_zh.md`、`Docs/106_JOI_Voice_Micro_Response_Runtime_Dry_Run_Metrics_Instrumentation_DEC_zh.md`、`Docs/107_JOI_Voice_Micro_Response_Runtime_Dry_Run_Opportunity_DEC_zh.md`、`Docs/108_JOI_Voice_Micro_Response_Runtime_Dry_Run_Scheduler_Wiring_DEC_zh.md`、`Docs/109_JOI_Voice_Micro_Response_Runtime_Auto_Opportunity_Wiring_DEC_zh.md`。

References: `Docs/81_JOI_Voice_A4_Duplex_TTS_Wiring_Plan_zh.md`, `Docs/82_JOI_Voice_Streaming_Audio_Contract_DEC_zh.md`, `Docs/103_Runtime_Debug_Snapshot_Surface_DEC_zh.md`, `Docs/105_JOI_Voice_Micro_Response_Runtime_Metrics_Lifecycle_DEC_zh.md`, `Docs/106_JOI_Voice_Micro_Response_Runtime_Dry_Run_Metrics_Instrumentation_DEC_zh.md`, `Docs/107_JOI_Voice_Micro_Response_Runtime_Dry_Run_Opportunity_DEC_zh.md`, `Docs/108_JOI_Voice_Micro_Response_Runtime_Dry_Run_Scheduler_Wiring_DEC_zh.md`, and `Docs/109_JOI_Voice_Micro_Response_Runtime_Auto_Opportunity_Wiring_DEC_zh.md`.
