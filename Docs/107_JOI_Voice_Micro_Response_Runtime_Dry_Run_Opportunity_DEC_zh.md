# JOI Voice Micro-response Runtime Dry-run Opportunity DEC / JOI 语音微回应运行时 Dry-run 机会 DEC

> WP：`WP-VOICE-DUPLEX-09H-MICRO-RESPONSE-RUNTIME-DRY-RUN-OPPORTUNITY-DEC`
>
> Baseline：`add8164`
>
> Status：DEC-only / docs-only
>
> Date：2026-06-05

## 1. 背景 / Context

中文：A1 已建立 OPC CosyVoice3 resident HTTP service，A2 已建立 HIMO `CosyVoiceTtsProvider`，A3 已把 Main Voice 通过 existing audio artifact route 传输，A4 / A4B 已把 offline-style artifact route 与 future streaming-style chunk route 分开治理。微回应链路方面，08M 已有 dry-run scheduler primitive，08N-O 已有 redaction-safe evidence trace，08Q / 08W 已有 trace metrics collector 与 runtime-export summary，09E 已有 per-session metrics lifecycle holder，09G 已有 record-only instrumentation helper。

English: A1 established the OPC CosyVoice3 resident HTTP service, A2 established the HIMO `CosyVoiceTtsProvider`, A3 transports Main Voice through the existing audio artifact route, and A4 / A4B separated the offline-style artifact route from the future streaming-style chunk route. On the micro-response side, 08M has a dry-run scheduler primitive, 08N-O has redaction-safe evidence traces, 08Q / 08W have a trace metrics collector and runtime-export summary, 09E has a per-session metrics lifecycle holder, and 09G has a record-only instrumentation helper.

中文：本 DEC 只回答下一步是否可以让 runtime 产生 micro-response dry-run opportunity context，以及机会检测应以什么边界进入 future 09I。本文不实现 runtime opportunity detector，不接 scheduler，不生成 evidence trace，不写 metrics，不改 endpoint / WebSocket / `ServerMessage` / `ClientMessage` / provider interface，不播放或读取音频。

English: This DEC only decides whether runtime may produce a micro-response dry-run opportunity context and what boundary should govern a future 09I implementation. It does not implement a runtime opportunity detector, connect the scheduler, generate evidence traces, write metrics, change endpoints / WebSocket / `ServerMessage` / `ClientMessage` / provider interfaces, or play/read audio.

## 2. 问题 / Problem

中文：09G 只允许把 already-created / redaction-safe / validated trace 写入 per-session lifecycle；它不创建 dry-run decision。当前缺口是：runtime 什么时候可以说“这里可能存在一个微回应机会”？如果没有 DEC，后续实现可能直接在 `DuplexOrchestrator` 的 pause / fallback / interrupt / TTS events 中调用 scheduler、provider、mixer 或 no-self-trigger，导致 dry-run 观察边界被误升级成运行时行为。

English: 09G only allows already-created / redaction-safe / validated traces to be recorded into the per-session lifecycle; it does not create dry-run decisions. The missing piece is when runtime may say "there may be a micro-response opportunity here." Without a DEC, future implementation could call the scheduler, provider, mixer, or no-self-trigger policy directly from `DuplexOrchestrator` pause / fallback / interrupt / TTS events, accidentally turning a dry-run observation boundary into runtime behavior.

中文：本 DEC 需要划清两条线：第一，runtime 可以读取哪些既有状态来构造 metadata-only opportunity context；第二，哪些动作仍然必须延后到新的 DEC 或 implementation WP，尤其是 scheduler execution、evidence trace generation、metrics recording、snapshot live attachment、client event、Main Voice overlap、micro-response playback。

English: This DEC must draw two lines: first, which existing runtime state may be read to build a metadata-only opportunity context; second, which actions must remain deferred to a new DEC or implementation WP, especially scheduler execution, evidence trace generation, metrics recording, live snapshot attachment, client events, Main Voice overlap, and micro-response playback.

## 3. 只读探测发现 / Readonly Probe Findings

中文：`DuplexOrchestrator` 已有可观察的 turn lifecycle 与 runtime state。可见入口包括 `startSession(...)`、`ingestAudio(...)`、`injectTextTurn(...)`、`handleTurnActions(...)`、`runAssistantTurn(...)`、`handleInterruptCandidate(...)`、`handleInterruptCancelled(...)`、`handleInterrupt(...)`、`tryBackchannel(...)`、`tryPauseFill(...)`、`cleanupSession(...)`；可见事件包括 `turn_started`、`speech_started`、`speech_ended`、`short_pause`、`long_pause`、`speaking_started`、`tts_chunk`、`speaking_stopped`、`turn_finished`、`interrupt_candidate_received`、`barge_in_detected`。

English: `DuplexOrchestrator` already has observable turn lifecycle and runtime state. Visible entry points include `startSession(...)`, `ingestAudio(...)`, `injectTextTurn(...)`, `handleTurnActions(...)`, `runAssistantTurn(...)`, `handleInterruptCandidate(...)`, `handleInterruptCancelled(...)`, `handleInterrupt(...)`, `tryBackchannel(...)`, `tryPauseFill(...)`, and `cleanupSession(...)`; visible events include `turn_started`, `speech_started`, `speech_ended`, `short_pause`, `long_pause`, `speaking_started`, `tts_chunk`, `speaking_stopped`, `turn_finished`, `interrupt_candidate_received`, and `barge_in_detected`.

中文：`SessionRecord` 已含 `duplexState`、`userTurnState`、`speechPlaybackState`、`safetyFallbackState`、turn list 与 event list。`UserTurnState` 可提供 user speaking / pause duration / likely continuing 等 metadata；`SpeechPlaybackState` 可提供 Main Voice playback state；`DuplexStateName` 可区分 listening / thinking / speaking / speaking_yielding / backchannel / fallback / interrupted / silent_presence 等状态。

English: `SessionRecord` already contains `duplexState`, `userTurnState`, `speechPlaybackState`, `safetyFallbackState`, turn list, and event list. `UserTurnState` can provide user-speaking / pause-duration / likely-continuing metadata; `SpeechPlaybackState` can provide Main Voice playback state; `DuplexStateName` can distinguish listening / thinking / speaking / speaking_yielding / backchannel / fallback / interrupted / silent_presence states.

中文：当前 runtime 仍没有调用 `evaluateMicroResponseDryRunSchedule(...)` 或 `buildMicroResponseDryRunEvidenceTrace(...)`，也没有在 orchestrator 中创建或持有 `MicroResponseRuntimeMetricsLifecycle`，也没有调用 09G instrumentation。换句话说，现有实现已经具备观察信号，但还没有 micro-response opportunity context、scheduler call site、evidence trace call site、metrics write call site 或 live debug snapshot summary source。

English: Runtime still does not call `evaluateMicroResponseDryRunSchedule(...)` or `buildMicroResponseDryRunEvidenceTrace(...)`, does not create or hold `MicroResponseRuntimeMetricsLifecycle` in the orchestrator, and does not call the 09G instrumentation helper. In other words, the current implementation has observable signals, but no micro-response opportunity context, scheduler call site, evidence trace call site, metrics write call site, or live debug snapshot summary source.

中文：`tryBackchannel(...)` 与 `tryPauseFill(...)` 是现有 Phase-1 duplex behavior，它们会发送 `tts_chunk` 并更新 playback state；这不是 08C micro-response registry runtime，也不能被本 DEC 当作 micro-response playback precedent。09H 必须把“可读到 pause/backchannel/pause-fill 相关状态”与“授权 micro-response 运行时播放”严格分离。

English: `tryBackchannel(...)` and `tryPauseFill(...)` are existing Phase-1 duplex behavior; they send `tts_chunk` and update playback state. They are not the 08C micro-response registry runtime and cannot be treated by this DEC as precedent for micro-response playback. 09H must strictly separate "pause/backchannel/pause-fill state can be read" from "micro-response runtime playback is authorized."

## 4. 选项 / Options

中文：Option A：保持 no runtime opportunity。这个选项最安全，但会让 09E / 09G / 08W 的 runtime-export 链路长期没有 live dry-run source，只能依赖 fixture 或手工预计算 summary。

English: Option A: keep no runtime opportunity. This is safest, but it leaves the 09E / 09G / 08W runtime-export chain without a live dry-run source for a long time, relying only on fixtures or manually precomputed summaries.

中文：Option B：直接在 runtime 中调用 scheduler / provider / mixer / no-self-trigger。这个选项可以最快产生 dry-run decision，但会把 opportunity detection 与 decision execution 绑定到 orchestrator，风险过高；它还会模糊 09G record-only 边界，并可能绕过 future AEC / no-self-trigger / mixer governance。

English: Option B: call the scheduler / provider / mixer / no-self-trigger policy directly in runtime. This would produce dry-run decisions quickly, but it binds opportunity detection and decision execution to the orchestrator, creates excessive risk, blurs the 09G record-only boundary, and may bypass future AEC / no-self-trigger / mixer governance.

中文：Option C：先实现 default-off、metadata-only、read-only opportunity context primitive。这个选项只允许 runtime 或测试构造一个 redaction-safe opportunity context，不调用 scheduler，不生成 evidence trace，不写 metrics，不发 client event，不播放音频。它把“机会检测”从“调度决策”拆开，适合作为 09I。

English: Option C: first implement a default-off, metadata-only, read-only opportunity context primitive. This option only allows runtime or tests to construct a redaction-safe opportunity context; it calls no scheduler, generates no evidence trace, writes no metrics, emits no client event, and plays no audio. It separates "opportunity detection" from "scheduling decision" and is suitable for 09I.

中文：Option D：实现 opportunity detector 并立即生成 evidence trace / 写 metrics。这个选项比 Option B 安全一点，但仍把 opportunity detection、scheduler decision、evidence trace 与 09G instrumentation 串在同一个 WP 中；当前不适合，因为 evidence trace 的创建本身还需要 future scheduler execution DEC。

English: Option D: implement an opportunity detector and immediately generate evidence traces / write metrics. This is safer than Option B, but still chains opportunity detection, scheduler decision, evidence trace, and 09G instrumentation into one WP. It is not appropriate now because creating evidence traces still requires a future scheduler execution DEC.

中文：Option E：把 opportunity 直接挂到 `debug_snapshot`、WebSocket 或 endpoint。这个选项会改变 client/debug contract 或新增 transport surface，必须拒绝或延后到独立 DEC。

English: Option E: attach opportunities directly to `debug_snapshot`, WebSocket, or an endpoint. This changes client/debug contract or adds a transport surface, so it must be rejected or deferred to a separate DEC.

中文：Option F：播放耦合 opportunity。这个选项把 dry-run opportunity 与 micro-response playback 绑定，当前拒绝。

English: Option F: playback-coupled opportunity. This binds dry-run opportunity to micro-response playback and is rejected now.

## 5. 决策 / Decision

中文：选择 **Option C：default-off / metadata-only / read-only opportunity context primitive first**。未来 09I 可实现一个安全的 micro-response runtime dry-run opportunity context builder / detector primitive，但必须默认关闭，只接受 literal `"true"` gate，不调用 scheduler/provider/mixer/no-self-trigger，不生成 evidence trace，不写 metrics，不接 `debug_snapshot` live summary，不发 WebSocket / endpoint / client event，不播放、不读取、不生成音频。

English: Select **Option C: default-off / metadata-only / read-only opportunity context primitive first**. A future 09I may implement a safe micro-response runtime dry-run opportunity context builder / detector primitive, but it must be disabled by default, accept only a literal `"true"` gate, call no scheduler/provider/mixer/no-self-trigger policy, generate no evidence trace, write no metrics, attach no live `debug_snapshot` summary, emit no WebSocket / endpoint / client event, and play/read/generate no audio.

中文：本决策允许 09I 读取现有 runtime/session state 来构造 opportunity metadata，也允许单元测试用 explicit fixture/session snapshot 验证 context builder。它不授权把 context 传给 08M scheduler，也不授权把 context 转成 08N-O evidence trace 或 09G metrics record。

English: This decision allows 09I to read existing runtime/session state to construct opportunity metadata, and allows unit tests to verify the context builder with explicit fixtures/session snapshots. It does not authorize passing the context to the 08M scheduler, converting it into an 08N-O evidence trace, or recording it through 09G metrics instrumentation.

## 6. Opportunity Context 边界 / Opportunity Context Boundary

中文：允许的 context 字段只限 metadata：`opportunity_id`、`session_id`（internal only）、`turn_id`（internal only）、`source_event`、`timestamp_ms`、`duplex_state`、`user_turn_state`、`main_voice_state`、`playback_active`、`user_speaking`、`pause_duration_ms`、`is_user_likely_continuing`、`safety_mode`、`risk_flag`、`interruption_candidate`、`fallback_active`、`dry_run_only=true`、`runtime_effect=false`、`playback_started=false`、`client_event_emitted=false`。

English: Allowed context fields are metadata only: `opportunity_id`, `session_id` (internal only), `turn_id` (internal only), `source_event`, `timestamp_ms`, `duplex_state`, `user_turn_state`, `main_voice_state`, `playback_active`, `user_speaking`, `pause_duration_ms`, `is_user_likely_continuing`, `safety_mode`, `risk_flag`, `interruption_candidate`, `fallback_active`, `dry_run_only=true`, `runtime_effect=false`, `playback_started=false`, and `client_event_emitted=false`.

中文：允许的 source events 是已存在 runtime 事件或状态派生，包括 `short_pause`、`long_pause`、`speech_ended`、`turn_started`、`speaking_started`、`speaking_stopped`、`turn_finished`、`fallback_entered`、`interrupt_candidate_received`、`interrupt_cancelled`、`barge_in_detected`。09I 可以把这些 event 名称映射成 metadata label，但不得新增 WebSocket message type 或 endpoint。

English: Allowed source events are existing runtime events or state-derived labels, including `short_pause`, `long_pause`, `speech_ended`, `turn_started`, `speaking_started`, `speaking_stopped`, `turn_finished`, `fallback_entered`, `interrupt_candidate_received`, `interrupt_cancelled`, and `barge_in_detected`. 09I may map these names into metadata labels, but must not add WebSocket message types or endpoints.

中文：禁止字段包括 raw transcript、raw user text、long text、assistant raw response、prompt、private content、raw audio、audio bytes/base64、audio path、OPC path、client-visible raw `/data/joi-voice-lab/**`、provider request/response、inference log、reference audio、`prompt_wav`、real speech content、credential、playback URL，以及任何暗示“已经播放 / 用户已听到 / 已发送客户端”的字段。

English: Forbidden fields include raw transcript, raw user text, long text, assistant raw response, prompts, private content, raw audio, audio bytes/base64, audio paths, OPC paths, client-visible raw `/data/joi-voice-lab/**`, provider request/response, inference logs, reference audio, `prompt_wav`, real speech content, credentials, playback URLs, and any field implying "already played / heard by the user / sent to the client."

## 7. Gate 策略 / Gate Strategy

中文：推荐 09I 使用新 gate：`JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true`。该 gate 必须 default disabled，且只接受 literal `"true"`；`"1"`、`"TRUE"`、`"yes"`、空值或任意其他值都必须视为 disabled。tests 可以通过显式 env override 验证 enabled path。

English: Recommend a new 09I gate: `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true`. The gate must be disabled by default and accept only the literal `"true"`; `"1"`, `"TRUE"`, `"yes"`, empty values, or any other value must be treated as disabled. Tests may use explicit env override to verify the enabled path.

中文：这个 opportunity gate 只授权构造 context，不授权 scheduler、provider、mixer、no-self-trigger、evidence trace、metrics record、snapshot attachment、client event、playback 或 audio route。09G 现有 `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true` 仍只控制 record-only instrumentation；两个 gate 不能互相替代。

English: This opportunity gate only authorizes context construction; it does not authorize scheduler, provider, mixer, no-self-trigger, evidence trace, metrics record, snapshot attachment, client event, playback, or audio route. The existing 09G `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true` still controls only record-only instrumentation; the two gates cannot substitute for each other.

## 8. 运行时行为规则 / Runtime Behavior Rule

中文：09I 的 runtime behavior 必须是 observation-only。即使 opportunity context 显示 `would_consider=true` 或类似字段，也只是“可以考虑 dry-run scheduling 的元数据”，不是 request micro-response、不是 play audio、不是 send client event、不是 provider call、不是 evidence trace、不是 metrics record。

English: 09I runtime behavior must be observation-only. Even if an opportunity context contains `would_consider=true` or a similar field, it only means "metadata may be considered for dry-run scheduling"; it is not a micro-response request, audio playback, client event, provider call, evidence trace, or metrics record.

中文：09I 不得改变 `DuplexOrchestrator` 的 current turn progression、state transition、existing Phase-1 backchannel / pause-fill behavior、TTS route、debug snapshot response、client-visible payload、WebSocket schema 或 endpoint surface。若实现必须修改这些 contract，必须 HARD STOP 并输出新的 DEC need。

English: 09I must not change `DuplexOrchestrator` current turn progression, state transitions, existing Phase-1 backchannel / pause-fill behavior, TTS route, debug snapshot response, client-visible payload, WebSocket schema, or endpoint surface. If implementation requires changing any of these contracts, it must HARD STOP and output a new DEC need.

## 9. Provider / Scheduler / Metrics 影响 / Provider, Scheduler, and Metrics Impact

中文：provider impact 为 none。09I 不改 `StreamingTTSProvider`、`CosyVoiceTtsProvider`、`MicroResponseProvider`、provider interface，也不调用 CosyVoice、OPC、HTTP TTS service 或任何 vendor/API。

English: Provider impact is none. 09I does not change `StreamingTTSProvider`, `CosyVoiceTtsProvider`, `MicroResponseProvider`, or provider interfaces, and does not call CosyVoice, OPC, the HTTP TTS service, or any vendor/API.

中文：scheduler impact 为 none。09I 不调用 `evaluateMicroResponseDryRunSchedule(...)`，不改变 08M scheduler semantics，不生成 `would_allow` / `would_suppress` / `would_delay` / `blocked_by_gate` / `no_candidate` decision。scheduler runtime wiring 需要后续 09J DEC。

English: Scheduler impact is none. 09I does not call `evaluateMicroResponseDryRunSchedule(...)`, does not change 08M scheduler semantics, and does not generate `would_allow` / `would_suppress` / `would_delay` / `blocked_by_gate` / `no_candidate` decisions. Scheduler runtime wiring requires a later 09J DEC.

中文：metrics impact 为 none。09I 不调用 09G instrumentation，不写 09E lifecycle，不导出 live runtime summary，不更新 `debug_snapshot.payload.diagnostics.micro_response`。如果未来要把 opportunity-derived decision 写成 evidence trace / metrics，必须进入独立 scheduler wiring DEC / implementation。

English: Metrics impact is none. 09I does not call 09G instrumentation, write the 09E lifecycle, export a live runtime summary, or update `debug_snapshot.payload.diagnostics.micro_response`. If a future WP wants to turn opportunity-derived decisions into evidence traces / metrics, it must enter a separate scheduler wiring DEC / implementation.

## 10. 接受标准 / Acceptance Criteria

中文：未来 09I 若启动，必须有测试证明 gate default-off、literal `"true"` only、missing container/session/snapshot safe no-op、context redaction、forbidden fields rejected、scheduler/provider/mixer/no-self-trigger not imported or called、no metrics write、no endpoint/WebSocket/schema/provider interface drift、no playback/audio/OPC access、no public Debug Console live wiring。

English: If future 09I starts, tests must prove gate default-off behavior, literal `"true"` only behavior, safe no-op for missing container/session/snapshot, context redaction, forbidden field rejection, scheduler/provider/mixer/no-self-trigger not imported or called, no metrics write, no endpoint/WebSocket/schema/provider-interface drift, no playback/audio/OPC access, and no public Debug Console live wiring.

中文：09I 的 code diff 如需触碰 `src/orchestrator/duplexOrchestrator.ts`，必须保持最小挂载点，并说明为什么无法只在 `src/voice/**` helper 中完成。若触碰 frozen-sensitive runtime file，需遵守项目 frozen exception ledger 规则。

English: If 09I code diff needs to touch `src/orchestrator/duplexOrchestrator.ts`, the mount point must remain minimal and must explain why a `src/voice/**` helper alone is insufficient. If it touches a frozen-sensitive runtime file, it must follow the project's frozen exception ledger rules.

## 11. 红线 / Redlines

中文：本 DEC 与未来 09I 都不授权 endpoint、WebSocket schema、`ServerMessage`、`ClientMessage`、provider interface、`CosyVoiceTtsProvider`、Unity、runtime playback、micro-response playback queue、mixer / ducking runtime、AEC / no-self-trigger runtime、scheduler execution、evidence trace generation、metrics record、debug snapshot live summary、OPC execution、inference、audio generation/read、`/data/joi-voice-lab/**` access、real speech、reference audio、`prompt_wav`、voice clone、adaptation、fine-tune、audio binary、raw logs、Walla WEM、Google Drive mirror、roadshow signal 或 HIMO 8891 restart。

English: This DEC and future 09I do not authorize endpoints, WebSocket schema changes, `ServerMessage`, `ClientMessage`, provider interfaces, `CosyVoiceTtsProvider`, Unity, runtime playback, micro-response playback queue, mixer / ducking runtime, AEC / no-self-trigger runtime, scheduler execution, evidence trace generation, metrics record, live debug snapshot summary, OPC execution, inference, audio generation/read, `/data/joi-voice-lab/**` access, real speech, reference audio, `prompt_wav`, voice clone, adaptation, fine-tune, audio binary, raw logs, Walla WEM, Google Drive mirror, roadshow signal, or HIMO 8891 restart.

## 12. 后续 WP / Follow-up WPs

中文：推荐下一步为 `WP-VOICE-DUPLEX-09I-MICRO-RESPONSE-RUNTIME-DRY-RUN-OPPORTUNITY-IMPLEMENT`，范围仅限 default-off / metadata-only / read-only opportunity context primitive。09I 不得自动升级为 scheduler wiring。

English: The recommended next step is `WP-VOICE-DUPLEX-09I-MICRO-RESPONSE-RUNTIME-DRY-RUN-OPPORTUNITY-IMPLEMENT`, scoped only to a default-off / metadata-only / read-only opportunity context primitive. 09I must not automatically expand into scheduler wiring.

中文：后续如需把 opportunity context 送入 scheduler，应先启动 `WP-VOICE-DUPLEX-09J-MICRO-RESPONSE-RUNTIME-DRY-RUN-SCHEDULER-WIRING-DEC`。该 DEC 必须重新评估 provider / mixer / no-self-trigger composition、evidence trace creation、09G metrics write、debug snapshot summary attachment、以及是否仍保持 runtime_effect=false / playback_started=false / client_event_emitted=false。

English: If a later WP wants to feed opportunity context into the scheduler, it should first start `WP-VOICE-DUPLEX-09J-MICRO-RESPONSE-RUNTIME-DRY-RUN-SCHEDULER-WIRING-DEC`. That DEC must re-evaluate provider / mixer / no-self-trigger composition, evidence trace creation, 09G metrics writes, debug snapshot summary attachment, and whether `runtime_effect=false` / `playback_started=false` / `client_event_emitted=false` still hold.

## 13. 生命周期 / Lifecycle

中文：本 DEC 是 docs-only landing，baseline `add8164`。改动范围限制为 `Docs/107_JOI_Voice_Micro_Response_Runtime_Dry_Run_Opportunity_DEC_zh.md`、`DECISION_LOG.md`、`Docs/DOC_MANIFEST.json`、`CHANGELOG.md`、`WORKING_ON.md`。本 WP 不触 `src/**`、`public/**`、`tests/**`、frozen Docs/00-26、OPC、audio、runtime、Walla WEM 或 Google Drive mirror。

English: This DEC is a docs-only landing on baseline `add8164`. The change scope is limited to `Docs/107_JOI_Voice_Micro_Response_Runtime_Dry_Run_Opportunity_DEC_zh.md`, `DECISION_LOG.md`, `Docs/DOC_MANIFEST.json`, `CHANGELOG.md`, and `WORKING_ON.md`. This WP touches no `src/**`, `public/**`, `tests/**`, frozen Docs/00-26, OPC, audio, runtime, Walla WEM, or Google Drive mirror.

中文：完成后不得自动进入 09I。09I 需要 Owner 单独 kickoff。

English: Do not automatically enter 09I after completion. 09I requires a separate Owner kickoff.
