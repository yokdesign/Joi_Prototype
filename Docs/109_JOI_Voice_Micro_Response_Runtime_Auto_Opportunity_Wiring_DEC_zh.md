# Doc 109 — JOI Voice Micro-response Runtime Auto Opportunity Wiring DEC / JOI 语音微回应运行时自动机会接线决策

状态：已决策并随本 Goal 落地最小实现。本文档属于 `WP-VOICE-DUPLEX-09M-N-MICRO-RESPONSE-RUNTIME-AUTO-OPPORTUNITY-WIRING-GOAL`，执行端为 Win11 Codex → HIMO-KL-JOI，基线为 `df0954f`，DEC 编号为 `DEC-098`。

Status: decided and paired with the minimal implementation in this Goal. This document belongs to `WP-VOICE-DUPLEX-09M-N-MICRO-RESPONSE-RUNTIME-AUTO-OPPORTUNITY-WIRING-GOAL`, executed from Win11 Codex to HIMO-KL-JOI, with baseline `df0954f`, and uses `DEC-098`.

## 1. 上下文 / Context

09I 已经提供 metadata-only 的 runtime dry-run opportunity primitive，09K-L 已经提供 explicit opportunity-to-scheduler bridge，09G/09E 已经提供 record-only metrics instrumentation 与 per-session lifecycle，09C 已经提供 precomputed snapshot summary attachment。当前缺口是：这些模块仍然依赖人工或测试显式调用，真实 runtime 尚未有一个受 gate 控制的自动机会接线点。

09I already provides the metadata-only runtime dry-run opportunity primitive, 09K-L already provides the explicit opportunity-to-scheduler bridge, 09G/09E already provide record-only metrics instrumentation plus a per-session lifecycle, and 09C already provides precomputed snapshot summary attachment. The remaining gap is that these modules still depend on manual or test-only explicit calls; the real runtime does not yet have a gate-controlled automatic opportunity wiring point.

本 Goal 的目标不是打开播放，也不是把微回应发送给客户端；目标是决定 runtime 是否可以在安全条件下自动构造 opportunity，并在明确 gate 开启时显式调用 dry-run bridge，形成一次内部 dry-run-only 结果。若 runtime hook 不够安全，则本 Goal 必须降级为 pure internal coordinator。

The Goal is not to enable playback and not to send micro-responses to the client. The goal is to decide whether runtime may automatically construct an opportunity under safe conditions and, when explicit gates are enabled, call the dry-run bridge to produce one internal dry-run-only result. If the runtime hook is not safe enough, this Goal must downgrade to a pure internal coordinator.

## 2. 问题 / Problem

当前系统已经具备 opportunity → scheduler bridge → evidence trace → optional record-only metrics → explicit precomputed snapshot attachment 的模块链路，但缺少一个统一 coordinator 来执行 gate 顺序、输入边界、no-op 行为和 side-effect sentinel。没有这个 coordinator，未来 live runtime hook 会被迫直接拼接 09I、09K-L、09G 和 09C，容易把 scheduler、metrics 或 snapshot 的权限边界混在一起。

The current system already has the module chain for opportunity → scheduler bridge → evidence trace → optional record-only metrics → explicit precomputed snapshot attachment, but it lacks a single coordinator that owns gate order, input boundaries, no-op behavior, and side-effect sentinels. Without this coordinator, a future live runtime hook would have to manually compose 09I, 09K-L, 09G, and 09C, increasing the chance of mixing scheduler, metrics, or snapshot permissions.

同时，`src/orchestrator/duplexOrchestrator.ts` 是 frozen-sensitive runtime path；它的现有 lifecycle 与 `tts_chunk`、`turn_finished`、debug snapshot、Phase-1 backchannel / pause-fill 和 playback state 紧密相邻。本轮只读探测没有发现一个已经存在、独立、inert、不会写 client/debug/session visible state 的 dry-run result holder。

At the same time, `src/orchestrator/duplexOrchestrator.ts` is a frozen-sensitive runtime path. Its existing lifecycle sits directly beside `tts_chunk`, `turn_finished`, debug snapshots, Phase-1 backchannel / pause-fill, and playback state. This read-only probe did not find an existing, isolated, inert dry-run result holder that can avoid writing client/debug/session-visible state.

## 3. 当前探测 / Current Findings

当前 runtime / orchestrator 有清晰的 turn lifecycle：`startSession(...)`、`ingestAudio(...)`、`injectTextTurn(...)`、`handleTurnActions(...)`、`runAssistantTurn(...)`、interrupt handlers、`tryBackchannel(...)`、`tryPauseFill(...)`、`getSnapshot(...)`、`sendDebugSnapshot(...)` 和 `cleanupSession(...)`。这些 surface 可提供稳定 `sessionId` / `turnId`，并可从 `SessionRecord` 读取 `duplexState`、`userTurnState`、`speechPlaybackState` 与 `safetyFallbackState`。

The runtime / orchestrator currently has clear turn lifecycle surfaces: `startSession(...)`, `ingestAudio(...)`, `injectTextTurn(...)`, `handleTurnActions(...)`, `runAssistantTurn(...)`, interrupt handlers, `tryBackchannel(...)`, `tryPauseFill(...)`, `getSnapshot(...)`, `sendDebugSnapshot(...)`, and `cleanupSession(...)`. These surfaces can provide stable `sessionId` / `turnId`, and `SessionRecord` exposes `duplexState`, `userTurnState`, `speechPlaybackState`, and `safetyFallbackState`.

可读信号足以形成 redaction-safe runtime summary：Main Voice state 可由 playback state 映射，`playback_active` 可从 `speechPlaybackState.state` 判断，`user_speaking` 可从 `userTurnState.state` 判断，`interruption_candidate` 可从 interruption phase 或 handler 语义判断，`safety_mode` 与 `risk_flag` 可由 `safetyFallbackState` 读取。

The readable signals are sufficient to form a redaction-safe runtime summary: Main Voice state can be mapped from playback state, `playback_active` can be derived from `speechPlaybackState.state`, `user_speaking` can be derived from `userTurnState.state`, `interruption_candidate` can be derived from interruption phase or handler semantics, and `safety_mode` plus `risk_flag` can be read from `safetyFallbackState`.

但是当前 runtime 没有现成的 09E lifecycle holder 注入点，也没有一个不会影响 debug snapshot、client payload、session event log 或 playback state 的 live dry-run result sink。若在本轮直接修改 `DuplexOrchestrator`，就需要 frozen exception ledger，并且必须先决定 dry-run result 在 runtime 中如何保存、导出、过期与隐藏；这些都超出本 Goal 的最小安全实现。

However, the current runtime has no existing 09E lifecycle holder injection point and no live dry-run result sink that avoids debug snapshot, client payload, session event log, or playback-state effects. Directly modifying `DuplexOrchestrator` in this round would require a frozen exception ledger and would first need decisions on how dry-run results are stored, exported, expired, and hidden in runtime; those decisions exceed the minimal safe implementation for this Goal.

## 4. 选项 / Options

Option A：继续 explicit manual bridge only。保持 09K-L 状态，最安全，但 runtime 仍不会产生自动 dry-run opportunity。

Option A: keep the explicit manual bridge only. This preserves the current 09K-L state and is safest, but runtime still produces no automatic dry-run opportunities.

Option B：default-off runtime hook creates opportunity only。runtime hook 在 gate 开启时只构造 opportunity context，不调用 scheduler；这比直接 scheduler 更安全，但没有打通 evidence trace 与 metrics 链路。

Option B: let a default-off runtime hook create opportunity only. The runtime hook would construct only the opportunity context when the gate is enabled and would not call the scheduler; this is safer than direct scheduler wiring but does not complete the evidence trace and metrics chain.

Option C：default-off runtime hook creates opportunity and calls explicit bridge。gate 开启时 runtime 从安全状态构造 opportunity context，再显式调用 09K-L bridge；仍然 dry-run-only，不播放、不发 client event、不改 endpoint/WebSocket，metrics 仍需独立 metrics gate。

Option C: let a default-off runtime hook create an opportunity and call the explicit bridge. When gates are enabled, runtime would construct the opportunity context from safe state and explicitly call the 09K-L bridge; it remains dry-run-only, does not play audio, does not emit client events, changes no endpoint/WebSocket surface, and metrics still require the independent metrics gate.

Option D：runtime hook auto-runs dry-run and auto-records metrics without explicit gates。此选项拒绝，因为它把 opportunity、scheduler 与 metrics 权限合并，违背 09I / 09K-L / 09G 的分层边界。

Option D: let the runtime hook auto-run dry-run and auto-record metrics without explicit gates. This option is rejected because it merges opportunity, scheduler, and metrics permissions, violating the layered boundaries of 09I / 09K-L / 09G.

Option E：runtime hook triggers playback。此选项拒绝，因为 dry-run decision 不是 audio start，opportunity 不是 playback permission，本 Goal 明确禁止 micro-response playback。

Option E: let the runtime hook trigger playback. This option is rejected because a dry-run decision is not audio start, an opportunity is not playback permission, and this Goal explicitly forbids micro-response playback.

## 5. 决策 / Decision

本 DEC 选择 **Option C-compatible internal coordinator first, live runtime hook deferred**。本轮实现 `src/voice/microResponseRuntimeAutoOpportunityWiring.ts`，它可以在 explicit caller 传入 redaction-safe runtime summary 后，按 gate 顺序构造 09I opportunity、在 scheduler gate 开启时显式调用 09K-L bridge，并在 `recordMetrics=true` 且 metrics gate / lifecycle 同时满足时通过 09G 记录 metrics。

This DEC selects **Option C-compatible internal coordinator first, with the live runtime hook deferred**. This round implements `src/voice/microResponseRuntimeAutoOpportunityWiring.ts`, which can accept a redaction-safe runtime summary from an explicit caller, construct a 09I opportunity in gate order, explicitly call the 09K-L bridge when the scheduler gate is enabled, and record through 09G only when `recordMetrics=true` and both the metrics gate and lifecycle are supplied.

本轮不修改 `src/orchestrator/**`，不创建 frozen exception ledger，不实现 live runtime hook。原因是 runtime 虽然有可读状态和 lifecycle surfaces，但尚无独立的 dry-run result holder / lifecycle owner / retention policy；直接接进 `DuplexOrchestrator` 会把本应 inert 的 dry-run 链路放进 frozen-sensitive playback/client/debug 邻域。

This round does not modify `src/orchestrator/**`, does not create a frozen exception ledger, and does not implement the live runtime hook. The reason is that runtime has readable state and lifecycle surfaces, but still lacks an isolated dry-run result holder, lifecycle owner, and retention policy; wiring directly into `DuplexOrchestrator` would place an inert dry-run chain next to frozen-sensitive playback/client/debug paths.

## 6. Gate 策略 / Gate Strategy

Opportunity gate 为 `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true`，默认关闭且只接受 literal `"true"`。它只授权构造 opportunity context，不授权 scheduler、metrics、snapshot attachment、client event 或 playback。

The opportunity gate is `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true`; it is disabled by default and accepts only the literal `"true"`. It authorizes only opportunity context construction and does not authorize scheduler calls, metrics, snapshot attachment, client events, or playback.

Scheduler bridge gate 为 `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED=true`，默认关闭且只接受 literal `"true"`。它只授权通过 explicit bridge function 调用 09K-L，不授权自动 runtime hook、client event、endpoint、WebSocket message 或音频路线。

The scheduler bridge gate is `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED=true`; it is disabled by default and accepts only the literal `"true"`. It authorizes only a call through the explicit 09K-L bridge function and does not authorize an automatic runtime hook, client events, endpoints, WebSocket messages, or audio routes.

Metrics gate 为 `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true`，默认关闭且只接受 literal `"true"`。它只授权把 already-created / redaction-safe / validated evidence trace 或 trace summary 写入已显式提供的 09E lifecycle；scheduler gate 不是 metrics permission。

The metrics gate is `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true`; it is disabled by default and accepts only the literal `"true"`. It authorizes only writing an already-created, redaction-safe, validated evidence trace or trace summary into an explicitly supplied 09E lifecycle; the scheduler gate is not metrics permission.

## 7. Runtime 行为边界 / Runtime Behavior Boundary

Auto opportunity wiring 在本轮是 coordinator-only。它不得 request real playback，不得发送 client event，不得修改 user-visible conversation state，不得创建 endpoint，不得改变 WebSocket schema 或 message type，不得调用 OPC / TTS / ASR，不得读取音频文件，不得保存 raw transcript/audio。

Auto opportunity wiring is coordinator-only in this round. It must not request real playback, emit client events, mutate user-visible conversation state, create endpoints, change WebSocket schema or message types, call OPC / TTS / ASR, read audio files, or store raw transcript/audio.

`debug_snapshot` 读取不是 opportunity creation，metrics record 不是 client event，dry-run scheduler decision 不是 audio start，opportunity context 也不是 playback permission。任何未来 live hook 若需要把结果写入 debug/runtime/client surface，必须开新 DEC。

A `debug_snapshot` read is not opportunity creation, a metrics record is not a client event, a dry-run scheduler decision is not audio start, and an opportunity context is not playback permission. Any future live hook that needs to write results into debug/runtime/client surfaces must open a new DEC.

## 8. Implementation 范围 / Implementation Scope

本 Goal 允许并完成 internal coordinator：新增 `src/voice/microResponseRuntimeAutoOpportunityWiring.ts` 与 `tests/voice/microResponseRuntimeAutoOpportunityWiring.test.ts`。Coordinator API 包含 gate helper、no-op result、input validation、opportunity evaluation、dry-run bridge runner 与 observer-safe formatting。

This Goal permits and completes the internal coordinator: it adds `src/voice/microResponseRuntimeAutoOpportunityWiring.ts` and `tests/voice/microResponseRuntimeAutoOpportunityWiring.test.ts`. The coordinator API includes the gate helper, no-op result, input validation, opportunity evaluation, dry-run bridge runner, and observer-safe formatting.

本 Goal 不修改 `public/**`、`src/debug/debugSnapshot.ts`、`src/types.ts`、`src/providers/interfaces.ts`、`src/providers/cosyVoiceTtsProvider.ts` 或 `src/orchestrator/duplexOrchestrator.ts`。Snapshot summary attachment 仍保持 precomputed-only：只有 explicit caller 已经拿到 safe summary 时，才能继续调用 09C helper。

This Goal changes no `public/**`, `src/debug/debugSnapshot.ts`, `src/types.ts`, `src/providers/interfaces.ts`, `src/providers/cosyVoiceTtsProvider.ts`, or `src/orchestrator/duplexOrchestrator.ts`. Snapshot summary attachment remains precomputed-only: only an explicit caller that already holds a safe summary may continue into the 09C helper.

## 9. Redlines / 红线

红线：opportunity != playback；dry-run decision != audio start；metrics record != client event；debug_snapshot read != opportunity creation；scheduler gate != metrics permission；metrics gate != scheduler permission；snapshot attach != scheduler execution。

Redlines: opportunity is not playback; a dry-run decision is not audio start; a metrics record is not a client event; a debug snapshot read is not opportunity creation; the scheduler gate is not metrics permission; the metrics gate is not scheduler permission; snapshot attachment is not scheduler execution.

红线：不新增 endpoint，不改 WebSocket schema/message，不改 `ClientMessage` / `ServerMessage`，不改 provider interface，不接 Unity，不触 OPC/audio/inference，不读取 `/data/joi-voice-lab/**`，不使用 real speech / reference audio / `prompt_wav`，不新增 npm dependency，不触 Walla WEM，不编辑 Google Drive mirror。

Redlines: add no endpoint, change no WebSocket schema/message, change no `ClientMessage` / `ServerMessage`, change no provider interface, connect no Unity, touch no OPC/audio/inference, read no `/data/joi-voice-lab/**`, use no real speech / reference audio / `prompt_wav`, add no npm dependency, touch no Walla WEM, and edit no Google Drive mirror.

## 10. Acceptance Criteria / 验收标准

DEC 必须双语落地并登记 `DECISION_LOG.md` 与 `Docs/DOC_MANIFEST.json`；implementation 必须匹配本 DEC 的 coordinator-only 选择；tests 必须证明 gate-off no-op、opportunity-only stage、scheduler-gated bridge、metrics-gated record-only、unsafe input rejection、无 playback/client event/runtime mutation、无 endpoint/WebSocket/provider/public/orchestrator auto-wiring。

The DEC must land bilingually and be registered in `DECISION_LOG.md` plus `Docs/DOC_MANIFEST.json`; the implementation must match this DEC's coordinator-only choice; tests must prove gate-off no-op, opportunity-only staging, scheduler-gated bridge execution, metrics-gated record-only behavior, unsafe input rejection, no playback/client event/runtime mutation, and no endpoint/WebSocket/provider/public/orchestrator auto-wiring.

验证必须包括 targeted auto wiring tests、相关 09I / 09K-L / 09G / 09E / 09C tests、full unit tests、`npm run build`、`npm run docs:check-bilingual`、`npm run after:verify`、JSON parse、diff whitespace checks、forbidden path checks、staged audio/binary guard、Walla WEM untouched。

Validation must include targeted auto-wiring tests, related 09I / 09K-L / 09G / 09E / 09C tests, full unit tests, `npm run build`, `npm run docs:check-bilingual`, `npm run after:verify`, JSON parse, diff whitespace checks, forbidden path checks, staged audio/binary guard, and Walla WEM untouched.

## 11. Follow-up WPs / 后续 WP

推荐后续 `WP-VOICE-DUPLEX-09O-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-DEC`：只讨论是否建立 frozen-exception ledger、runtime-level 09E lifecycle holder、dry-run result retention policy、debug snapshot read-only exposure boundary，以及在何种 hook 上调用本 coordinator。

Recommended follow-up: `WP-VOICE-DUPLEX-09O-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-DEC`, limited to deciding whether to create a frozen-exception ledger, a runtime-level 09E lifecycle holder, a dry-run result retention policy, a read-only debug snapshot exposure boundary, and which hook may call this coordinator.

推荐后续 `WP-VOICE-DUPLEX-09P-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-IMPLEMENT`：仅在 09O 明确授权后，把本 coordinator 接入 chosen hook；仍然 default-off、dry-run-only、no playback、no endpoint、no WebSocket schema change、no client event。

Recommended follow-up: `WP-VOICE-DUPLEX-09P-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-IMPLEMENT`, only after 09O explicitly authorizes wiring this coordinator into a chosen hook; it must remain default-off, dry-run-only, no playback, no endpoint, no WebSocket schema change, and no client event.
