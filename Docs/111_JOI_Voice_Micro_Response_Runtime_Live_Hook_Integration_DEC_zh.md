# Doc 111 — JOI Voice Micro-response Runtime Live Hook Integration DEC / JOI 语音微回应运行时实时挂钩集成决策

状态：已决策并随本 Goal 落地最小安全实现。本文件属于 `WP-VOICE-DUPLEX-09Q-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-DEC-AND-SAFE-INTEGRATION-GOAL`，执行端为 Win11 Codex → HIMO-KL-JOI，基线为 `c8a78e8`，DEC 编号为 `DEC-100`。

Status: decided and paired with the minimal safe implementation in this Goal. This document belongs to `WP-VOICE-DUPLEX-09Q-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-DEC-AND-SAFE-INTEGRATION-GOAL`, executed from Win11 Codex to HIMO-KL-JOI, with baseline `c8a78e8`, and uses `DEC-100`.

## 1. 上下文 / Context

09M-N 已经提供 default-off 的 runtime auto opportunity coordinator：它接受 redaction-safe runtime summary，按 gate 构造 09I opportunity，并在 scheduler gate 开启时显式调用 09K-L dry-run bridge。09P 已经提供 isolated in-memory result sink：它是 explicit instance、bounded、allow-list sanitized、non-client-visible、non-session-payload，并拒绝 raw transcript、audio、path、client/server/debug/session/provider payload。

09M-N already provides a default-off runtime auto-opportunity coordinator: it accepts a redaction-safe runtime summary, constructs the 09I opportunity under gate control, and explicitly calls the 09K-L dry-run bridge when the scheduler gate is enabled. 09P already provides an isolated in-memory result sink: it is explicit-instance based, bounded, allow-list sanitized, non-client-visible, non-session-payload, and rejects raw transcript, audio, path, client/server/debug/session/provider payloads.

09O 的决策是 sink first, live hook later。09P 已经完成 sink primitive，因此本轮可以讨论下一层连接：是否能把 safe runtime state summary、09M-N coordinator 与 09P sink 串起来，同时仍不暴露到 endpoint、WebSocket、`ClientMessage` / `ServerMessage`、debug snapshot payload、playback/audio、Unity、OPC、TTS inference、raw storage 或 `/data/joi-voice-lab/**`。

09O decided sink first, live hook later. Because 09P has now completed the sink primitive, this round may discuss the next connection layer: whether the safe runtime state summary, 09M-N coordinator, and 09P sink can be composed while still exposing nothing to endpoints, WebSocket, `ClientMessage` / `ServerMessage`, debug snapshot payloads, playback/audio, Unity, OPC, TTS inference, raw storage, or `/data/joi-voice-lab/**`.

## 2. 问题 / Problem

如果本轮直接修改 `src/orchestrator/duplexOrchestrator.ts`，就会进入 frozen-sensitive runtime path。该文件靠近 `SessionRecord`、`debug_snapshot`、`tts_chunk`、event envelope、playback state、pause-fill/backchannel 与 WebSocket server lifecycle；即使所有 gate 默认关闭，也需要 frozen exception ledger、明确 hook point、retention / cleanup policy 与 no-exposure tests。

If this round directly modifies `src/orchestrator/duplexOrchestrator.ts`, it enters a frozen-sensitive runtime path. That file sits near `SessionRecord`, `debug_snapshot`, `tts_chunk`, event envelopes, playback state, pause-fill/backchannel logic, and the WebSocket server lifecycle; even with all gates default-off, it would require a frozen-exception ledger, a precise hook point, retention / cleanup policy, and no-exposure tests.

如果本轮完全不实现，则 09M-N 与 09P 仍然只能在测试或人工显式调用中相遇。这样安全，但会让后续真正 runtime hook 缺少一个可验证的 adapter 层，未来更容易把 orchestrator、scheduler、sink 与 debug/client surface 混在一起。

If this round implements nothing, 09M-N and 09P can still meet only through tests or manual explicit calls. That is safe, but it leaves the future real runtime hook without a verified adapter layer, increasing the chance that orchestrator, scheduler, sink, and debug/client surfaces become mixed later.

## 3. Repo evidence / 仓库证据

`src/voice/microResponseRuntimeAutoOpportunityWiring.ts` 已经是 coordinator-only：结果包含 `coordinator_only: true`、`live_runtime_hook: false`、`debug_snapshot_attached: false`、`runtime_effect: false`、`playback_started: false`、`client_event_emitted: false`。它不自动接入 runtime，而是只在 explicit caller 传入 safe summary 后运行。

`src/voice/microResponseRuntimeAutoOpportunityWiring.ts` is already coordinator-only: its result includes `coordinator_only: true`, `live_runtime_hook: false`, `debug_snapshot_attached: false`, `runtime_effect: false`, `playback_started: false`, and `client_event_emitted: false`. It does not auto-wire into runtime and runs only when an explicit caller supplies a safe summary.

`src/voice/microResponseRuntimeDryRunResultSink.ts` 已经能接收 safe bridge-like result summary，并在 sanitizer 中只保留 metadata allow-list。它不导入 orchestrator、WebSocket、debug、providers、types、filesystem 或 path 模块，也不会写文件、发网络请求、生成或播放音频。

`src/voice/microResponseRuntimeDryRunResultSink.ts` can already accept a safe bridge-like result summary and keeps only metadata through an allow-list sanitizer. It imports no orchestrator, WebSocket, debug, providers, types, filesystem, or path modules, and it does not write files, make network requests, generate audio, or play audio.

`src/orchestrator/duplexOrchestrator.ts` 提供可读 session / turn / playback / safety state，但它仍是 runtime frozen-sensitive 邻域。当前仓库没有授权本 WP 在该文件中建立 live hook，也没有新增 frozen-exception ledger 的 Owner 授权。

`src/orchestrator/duplexOrchestrator.ts` provides readable session / turn / playback / safety state, but it remains a runtime frozen-sensitive neighborhood. The current repository state does not authorize this WP to create a live hook in that file, and there is no Owner authorization in this WP to add a frozen-exception ledger.

## 4. Minimal live hook definition / 最小 live hook 定义

本线的最小安全 “live hook” 不是 runtime 自动挂钩，而是一个 pure internal adapter/coordinator：它接受已经脱敏的 runtime state summary 和显式注入的 09P sink instance，检查 live hook gate、sink gate、opportunity gate、scheduler gate，然后显式调用 09M-N coordinator，并把 sanitizer 可接受的 safe summary 写入 09P sink。

The minimal safe "live hook" in this line is not an automatic runtime hook. It is a pure internal adapter/coordinator: it accepts an already-redacted runtime state summary plus an explicitly injected 09P sink instance, checks the live hook gate, sink gate, opportunity gate, and scheduler gate, then explicitly calls the 09M-N coordinator and writes a sanitizer-acceptable safe summary into the 09P sink.

它明确不意味着播放音频、不意味着 micro-response user-heard event、不意味着 `DuplexOrchestrator` 自动调用、不意味着 debug snapshot 可见、不意味着 endpoint/WebSocket/client contract 变化、不意味着 provider/TTS/OPC 参与、不意味着 raw transcript/audio/path/message payload 被保存。

It explicitly does not mean audio playback, a micro-response user-heard event, an automatic `DuplexOrchestrator` call, debug snapshot visibility, endpoint/WebSocket/client contract changes, provider/TTS/OPC involvement, or storage of raw transcript/audio/path/message payloads.

## 5. Options / 选项

Option A — DEC-only, no implementation。此选项最安全，但在 09P sink 已经落地后过于保守；它不能验证 09M-N → 09P 的最小组合方式，也无法为后续 orchestrator WP 提供可复用 adapter evidence。

Option A — DEC-only, no implementation. This is safest, but after the 09P sink has landed it is too conservative; it does not verify the minimal 09M-N → 09P composition and does not provide reusable adapter evidence for a later orchestrator WP.

Option B — Implement pure live-hook adapter/coordinator only。此选项新增 `src/voice/**` 内部模块，接受 safe summary 与显式 sink，不接 `DuplexOrchestrator`，不接 endpoint/WebSocket/debug/client/provider/audio/OPC；它可证明 gate chain、sink write、sanitization、invalid-state no-op 与 error conversion。

Option B — Implement pure live-hook adapter/coordinator only. This option adds an internal `src/voice/**` module that accepts a safe summary plus an explicit sink, without touching `DuplexOrchestrator`, endpoints, WebSocket, debug/client/provider/audio/OPC surfaces; it can prove the gate chain, sink writes, sanitization, invalid-state no-op behavior, and error conversion.

Option C — Default-off live hook integration into `DuplexOrchestrator`。此选项是未来方向，但当前仍需要 frozen exception ledger、hook point proof、retention/cleanup policy 与 orchestrator behavior-preservation tests。本 WP 没有足够授权直接进入该路径。

Option C — Default-off live hook integration into `DuplexOrchestrator`. This is the future direction, but it still requires a frozen-exception ledger, hook-point proof, retention/cleanup policy, and orchestrator behavior-preservation tests. This WP is not authorized enough to enter that path directly.

Option D — Immediate client-visible micro-response。此选项拒绝。当前路线仍是 dry-run/internal-only；任何 client-visible playback、audio route、WebSocket event、Unity event 或 debug-panel live observer 都需要后续独立 DEC 与 Owner kickoff。

Option D — Immediate client-visible micro-response. This option is rejected. The current line remains dry-run/internal-only; any client-visible playback, audio route, WebSocket event, Unity event, or debug-panel live observer requires a later independent DEC and Owner kickoff.

## 6. Decision / 决策

本 DEC 选择 **Option B — Implement pure live-hook adapter/coordinator only**。本轮新增 `src/voice/microResponseRuntimeLiveHookCoordinator.ts` 与对应测试；不修改 `src/orchestrator/**`，不创建 frozen exception ledger，不改 endpoint / route / WebSocket / `ClientMessage` / `ServerMessage` / provider interface / `CosyVoiceTtsProvider` / `public/**`。

This DEC selects **Option B — Implement pure live-hook adapter/coordinator only**. This round adds `src/voice/microResponseRuntimeLiveHookCoordinator.ts` and focused tests; it changes no `src/orchestrator/**`, creates no frozen-exception ledger, and changes no endpoint / route / WebSocket / `ClientMessage` / `ServerMessage` / provider interface / `CosyVoiceTtsProvider` / `public/**`.

选择 Option B 的理由是：09P 已证明 sink primitive 安全，可以接收 sanitized dry-run result；09M-N 已证明 coordinator 逻辑安全，可以处理 safe runtime summary；但 `DuplexOrchestrator` 仍属于 frozen-sensitive runtime path，尚无本 WP 授权的 exception ledger。因此最小安全路径是先建立内部 adapter，后续再由独立 WP 决定是否把 adapter 挂入 orchestrator。

Option B is selected because 09P has proven the sink primitive safe enough to receive sanitized dry-run results, and 09M-N has proven the coordinator logic safe enough to handle safe runtime summaries; however, `DuplexOrchestrator` remains a frozen-sensitive runtime path without an exception ledger authorized by this WP. The minimal safe path is therefore to establish the internal adapter first, then let a later WP decide whether to attach that adapter to the orchestrator.

## 7. Contract impact / 合约影响

本 DEC 和实现不改变任何 client-visible contract。没有新增 endpoint，没有改变 WebSocket schema，没有新增 `ServerMessage` 或 `ClientMessage` variant，没有修改 artifact route，没有修改 provider interface，也没有添加 streaming/audio event。

This DEC and implementation change no client-visible contract. They add no endpoint, change no WebSocket schema, add no `ServerMessage` or `ClientMessage` variant, change no artifact route, change no provider interface, and add no streaming/audio event.

09Q 的 live-hook coordinator 是内部函数调用面，不是 runtime event surface。它的 result 只返回给调用方并可写入显式传入的 09P sink；它不会被自动挂到 debug snapshot、session payload、event envelope、WebSocket queue、playback queue 或 persistent transcript。

The 09Q live-hook coordinator is an internal function-call surface, not a runtime event surface. Its result is returned only to the caller and may be written only into the explicitly supplied 09P sink; it is not automatically attached to debug snapshots, session payloads, event envelopes, WebSocket queues, playback queues, or persistent transcripts.

## 8. Provider impact / Provider 影响

本轮不修改 Main Voice provider，不修改 `MicroResponseProvider`，不调用 `CosyVoiceTtsProvider`，不调用 OPC，不读/写音频，不生成 artifact，不进入 TTS inference。09M-N 的 scheduler bridge 仍只返回 metadata dry-run decision，不代表 audio start。

This round changes no Main Voice provider, changes no `MicroResponseProvider`, calls no `CosyVoiceTtsProvider`, calls no OPC, reads/writes no audio, generates no artifact, and enters no TTS inference. The 09M-N scheduler bridge still returns only a metadata dry-run decision and does not represent audio start.

metrics gate 仍只是可选 record-only metrics gate。即使 `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true`，也只影响 09M-N 内部的 already-authorized metrics path；它不替代 live hook gate、sink gate、opportunity gate 或 scheduler gate。

The metrics gate remains only an optional record-only metrics gate. Even if `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true`, it affects only the already-authorized 09M-N metrics path; it does not replace the live hook gate, sink gate, opportunity gate, or scheduler gate.

## 9. Gate chain / Gate 链

任何真实 dry-run attempt 必须同时满足 `JOI_MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENABLED=true`、`JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENABLED=true`、显式传入且 enabled 的 09P sink、`JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true`、`JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED=true`。任一 required gate 关闭时都必须 no-op，不调用 09M-N，不写 sink，不写 metrics，不触 debug/client/playback。

Any real dry-run attempt must satisfy `JOI_MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENABLED=true`, `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENABLED=true`, an explicitly supplied enabled 09P sink, `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true`, and `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED=true`. If any required gate is off, behavior must be no-op: no 09M-N call, no sink write, no metrics write, and no debug/client/playback effect.

`JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true` 保持 optional。它只影响 09M-N 的 record-only metrics 行为；live-hook adapter 不因为 metrics gate 关闭而失败，也不会因为 metrics gate 开启而获得更多 runtime 权限。

`JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true` remains optional. It only affects 09M-N record-only metrics behavior; the live-hook adapter does not fail merely because the metrics gate is off, and it gains no additional runtime permission when the metrics gate is on.

## 10. Invalid state and failure behavior / 无效状态与失败行为

当 runtime state 缺失、不是对象、含 unknown field、含 raw transcript/audio/path/message/provider/debug/session payload、含 `/data/joi-voice-lab/**` path 或其他 09M-N validation failure 时，adapter 必须返回 `blocked_invalid_input`，不调用 09M-N，不写 sink，不抛出到调用方。

When runtime state is missing, non-object, contains unknown fields, contains raw transcript/audio/path/message/provider/debug/session payloads, contains a `/data/joi-voice-lab/**` path, or fails any other 09M-N validation, the adapter must return `blocked_invalid_input`, not call 09M-N, not write the sink, and not throw into the caller.

当 09M-N 或 future injected dry-run runner 出现异常时，adapter 必须把异常转换为 safe internal status `blocked_by_dry_run_error`。若所有 required gates 与 sink 都可用，可以写入只含 status、reason、gate state、validation counts 与 false side-effect sentinels 的 sanitized error record；不得存储异常 message、stack、raw scheduler input 或 private payload。

When 09M-N or a future injected dry-run runner throws, the adapter must convert the failure into the safe internal status `blocked_by_dry_run_error`. If all required gates and the sink are available, it may write a sanitized error record containing only status, reason, gate state, validation counts, and false side-effect sentinels; it must not store the exception message, stack, raw scheduler input, or private payload.

## 11. Result sink storage / 结果存储

09P sink 中只允许保存 sanitized summary：status、final_action、reason、session/turn opaque IDs、gate enabled booleans、trace summary fields、evidence validation status、metrics summary counts、validation code counts 与 dry-run side-effect sentinels。`selected_text_label` 只允许作为 registry metadata label，不等同于用户已经听见音频。

The 09P sink may store only a sanitized summary: status, final_action, reason, opaque session/turn IDs, gate-enabled booleans, trace summary fields, evidence validation status, metrics summary counts, validation code counts, and dry-run side-effect sentinels. `selected_text_label` is allowed only as a registry metadata label and does not mean the user has heard audio.

09P sink 绝不保存 raw transcript、raw user text、raw assistant text、raw audio、audio bytes/base64、audio path、OPC path、client/server/debug/session payload、provider raw request/response、prompt text、`prompt_wav`、reference audio、real speech 或 voice clone/adaptation/fine-tune material。

The 09P sink must never store raw transcripts, raw user text, raw assistant text, raw audio, audio bytes/base64, audio paths, OPC paths, client/server/debug/session payloads, provider raw requests/responses, prompt text, `prompt_wav`, reference audio, real speech, or voice clone/adaptation/fine-tune material.

## 12. Tests and acceptance / 测试与验收

本轮测试必须证明 live hook gate 默认关闭且只接受 literal `"true"`；任一 required gate 关闭时 adapter no-op；missing/disabled sink no-op；invalid input no-op；safe input 才调用 09M-N；所有 gates 开启时只把 sanitized result 写入 09P sink；dry-run exception 转 safe status；多个 explicit sink instance 相互隔离；模块不导入 orchestrator/WebSocket/debug/provider/types/filesystem/audio/OPC/public surface。

This round's tests must prove that the live hook gate is default-off and accepts only literal `"true"`; the adapter no-ops when any required gate is off; missing/disabled sink no-ops; invalid input no-ops; only safe input calls 09M-N; when all gates are on, only a sanitized result is written to the 09P sink; dry-run exceptions become safe status; multiple explicit sink instances remain isolated; and the module imports no orchestrator/WebSocket/debug/provider/types/filesystem/audio/OPC/public surface.

## 13. Acceptance Criteria / 完成标准

完成标准包括 targeted live hook tests、09P sink tests、09M-N auto wiring tests、full unit tests、build、docs bilingual checker、manifest JSON parse、diff whitespace checks、after:verify、forbidden surface guard、redline term review、audio/model/binary guard，以及 Walla WEM untouched。

Acceptance criteria include targeted live-hook tests, 09P sink tests, 09M-N auto-wiring tests, full unit tests, build, docs bilingual checker, manifest JSON parse, diff whitespace checks, after:verify, forbidden surface guard, redline-term review, audio/model/binary guard, and Walla WEM untouched.

## 14. Redlines / 红线

09Q 不新增 endpoint，不改 WebSocket schema，不改 `ClientMessage` / `ServerMessage`，不改 provider interface，不改 `CosyVoiceTtsProvider`，不改 artifact route，不改 Debug Console UI，不改 `public/**`，不接 Unity，不触 OPC，不 inference，不读/写/生成音频，不访问 `/data/joi-voice-lab/**`，不使用 real speech / reference audio / `prompt_wav`，不做 voice clone / adaptation / fine-tune。

09Q adds no endpoint, changes no WebSocket schema, changes no `ClientMessage` / `ServerMessage`, changes no provider interface, changes no `CosyVoiceTtsProvider`, changes no artifact route, changes no Debug Console UI, changes no `public/**`, connects no Unity, touches no OPC, performs no inference, reads/writes/generates no audio, accesses no `/data/joi-voice-lab/**`, uses no real speech / reference audio / `prompt_wav`, and performs no voice clone / adaptation / fine-tune.

09Q 不修改 `src/orchestrator/**`，不创建 frozen exception ledger，不把 adapter 自动注册到 runtime，不把 sink 暴露到 debug snapshot、session payload、client/server payload、event log、playback queue 或 persistent transcript。Walla WEM 与 Google Drive mirror 不触碰。

09Q changes no `src/orchestrator/**`, creates no frozen-exception ledger, does not auto-register the adapter into runtime, and does not expose the sink to debug snapshots, session payloads, client/server payloads, event logs, playback queues, or persistent transcripts. Walla WEM and the Google Drive mirror are untouched.

## 15. Deferred work / 后续延后事项

后续若要进入真正 runtime hook，推荐新 WP：`WP-VOICE-DUPLEX-09R-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-FROZEN-PATH-IMPLEMENT`。该 WP 必须先准备 frozen exception ledger，明确 hook point，证明 gate-off behavior byte-equivalent，证明 debug snapshot request 不触发 scheduler，证明 no endpoint/WebSocket/provider/public/audio changes，并证明 sink retention/cleanup 与 session lifecycle 对齐。

For a real runtime hook later, the recommended new WP is `WP-VOICE-DUPLEX-09R-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-FROZEN-PATH-IMPLEMENT`. That WP must first prepare a frozen-exception ledger, define the hook point, prove byte-equivalent gate-off behavior, prove debug snapshot requests do not trigger scheduler execution, prove no endpoint/WebSocket/provider/public/audio changes, and prove sink retention/cleanup alignment with session lifecycle.

后续若要 client-visible micro-response，需要独立路线：registry DEC、runtime scheduling DEC、mixer/ducking implementation、AEC/no-self-trigger implementation、audio transport DEC、Debug Console observer DEC 与 Owner listening governance 都必须逐步闭合。本 DEC 不授权这些内容。

For client-visible micro-responses later, a separate line is required: registry DEC, runtime scheduling DEC, mixer/ducking implementation, AEC/no-self-trigger implementation, audio transport DEC, Debug Console observer DEC, and Owner-listening governance must all close step by step. This DEC authorizes none of those items.

## 16. References / 参考

参考文档包括 `Docs/81_JOI_Voice_A4_Duplex_TTS_Wiring_Plan_zh.md`、`Docs/82_JOI_Voice_Streaming_Audio_Contract_DEC_zh.md`、`Docs/103_Runtime_Debug_Snapshot_Surface_DEC_zh.md`、`Docs/105_JOI_Voice_Micro_Response_Runtime_Metrics_Lifecycle_DEC_zh.md`、`Docs/106_JOI_Voice_Micro_Response_Runtime_Dry_Run_Metrics_Instrumentation_DEC_zh.md`、`Docs/107_JOI_Voice_Micro_Response_Runtime_Dry_Run_Opportunity_DEC_zh.md`、`Docs/108_JOI_Voice_Micro_Response_Runtime_Dry_Run_Scheduler_Wiring_DEC_zh.md`、`Docs/109_JOI_Voice_Micro_Response_Runtime_Auto_Opportunity_Wiring_DEC_zh.md`、`Docs/110_JOI_Voice_Micro_Response_Runtime_Live_Hook_DEC_zh.md`。

References include `Docs/81_JOI_Voice_A4_Duplex_TTS_Wiring_Plan_zh.md`, `Docs/82_JOI_Voice_Streaming_Audio_Contract_DEC_zh.md`, `Docs/103_Runtime_Debug_Snapshot_Surface_DEC_zh.md`, `Docs/105_JOI_Voice_Micro_Response_Runtime_Metrics_Lifecycle_DEC_zh.md`, `Docs/106_JOI_Voice_Micro_Response_Runtime_Dry_Run_Metrics_Instrumentation_DEC_zh.md`, `Docs/107_JOI_Voice_Micro_Response_Runtime_Dry_Run_Opportunity_DEC_zh.md`, `Docs/108_JOI_Voice_Micro_Response_Runtime_Dry_Run_Scheduler_Wiring_DEC_zh.md`, `Docs/109_JOI_Voice_Micro_Response_Runtime_Auto_Opportunity_Wiring_DEC_zh.md`, and `Docs/110_JOI_Voice_Micro_Response_Runtime_Live_Hook_DEC_zh.md`.
