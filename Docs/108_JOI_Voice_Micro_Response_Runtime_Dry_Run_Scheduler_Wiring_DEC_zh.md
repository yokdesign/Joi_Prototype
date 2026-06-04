# JOI Voice Micro-response Runtime Dry-run Scheduler Wiring DEC / JOI 语音微回应运行时 Dry-run 调度器接线 DEC

> WP：`WP-VOICE-DUPLEX-09J-MICRO-RESPONSE-RUNTIME-DRY-RUN-SCHEDULER-WIRING-DEC`
>
> Baseline：`40e6c77`
>
> Status：DEC-only / docs-only / runtime dry-run scheduler wiring decision / runtime-client contract sensitive / no implementation
>
> Date：2026-06-05
>
> Canonical source：HIMO-KL-JOI `/home/agent/Joi_Prototype`
>
> DEC：`DEC-097`

## 1. 背景 / Context

中文：09H / DEC-096 已决定先建立 default-off、metadata-only、read-only 的 micro-response runtime dry-run opportunity context primitive；09I 已落地 `src/voice/microResponseRuntimeDryRunOpportunity.ts`，只根据调用方显式传入的 redaction-safe runtime state summary 构造 / 验证 opportunity metadata。09I 不调用 scheduler、provider、mixer、no-self-trigger，不生成 evidence trace，不写 metrics，不发 client event，不播放或读取音频。

English: 09H / DEC-096 decided to first establish a default-off, metadata-only, read-only micro-response runtime dry-run opportunity context primitive; 09I landed `src/voice/microResponseRuntimeDryRunOpportunity.ts`, which only builds and validates opportunity metadata from an explicitly supplied, redaction-safe runtime state summary. 09I calls no scheduler, provider, mixer, or no-self-trigger policy, generates no evidence trace, writes no metrics, emits no client event, and plays or reads no audio.

中文：08M 已有 `evaluateMicroResponseDryRunSchedule(...)`，它是 internal dry-run scheduler primitive；08N-O 已有 `buildMicroResponseDryRunEvidenceTrace(...)` 与 trace validator；09G 已有 record-only metrics instrumentation，可以记录 already-created / redaction-safe / validated trace 或 summary。当前缺口是：09I opportunity context 未来能否、以及在什么边界下，显式进入 08M scheduler 执行一次 dry-run decision。

English: 08M already has `evaluateMicroResponseDryRunSchedule(...)` as an internal dry-run scheduler primitive; 08N-O already has `buildMicroResponseDryRunEvidenceTrace(...)` and trace validation; 09G already has record-only metrics instrumentation that can record already-created, redaction-safe, validated traces or summaries. The current gap is whether, and under which boundary, a future implementation may explicitly feed a 09I opportunity context into the 08M scheduler to produce one dry-run decision.

## 2. 问题 / Problem

中文：09I 的 opportunity context 只表示“这里可能值得 dry-run 考虑”，不等于 scheduler execution。若没有 09J 决策，后续 worker 可能把 opportunity context 自动送入 scheduler，或者让 `debug_snapshot` 请求触发 scheduler，甚至把 scheduler `would_allow` 误读为 playback permission。

English: A 09I opportunity context only means "this point may be worth dry-run consideration"; it is not scheduler execution. Without a 09J decision, a future worker could automatically feed opportunities into the scheduler, allow `debug_snapshot` requests to trigger scheduler work, or misread scheduler `would_allow` as playback permission.

中文：本 DEC 必须决定 future scheduler bridge 是否允许、是否只能显式调用、是否必须 default-off、是否可以调用 08M scheduler、是否可以通过 08M 间接调用 provider / mixer / no-self-trigger、是否可以生成 evidence trace、是否可以写 metrics、是否可以播放或发 client event、是否可以由 `debug_snapshot` 请求触发，以及如何保持 dry-run-only。

English: This DEC must decide whether a future scheduler bridge is allowed, whether it must be explicit-only, whether it must be default-off, whether it may call the 08M scheduler, whether it may indirectly call provider / mixer / no-self-trigger through 08M, whether it may generate evidence traces, whether it may write metrics, whether it may play audio or emit client events, whether it may be triggered by `debug_snapshot`, and how it remains dry-run-only.

## 3. 当前调度器表面发现 / Current Scheduler Surface Findings

中文：09I opportunity primitive 的 shape 包含 gate、input validation、context creation、context validation、decision evaluation 与 explanation helpers。Gate 是 `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true`，默认关闭，只接受 literal `"true"`。Decision 分支包括 `blocked_by_gate`、`blocked_invalid_input`、`blocked_user_speaking`、`blocked_interruption_candidate`、`blocked_playback_active`、`blocked_main_voice_active`、`blocked_safety_risk` 与 `would_create_opportunity`。Context 明确带有 `dry_run_only=true`、`metadata_only=true`、`observer_safe=true`、`no_scheduler_call=true`、`no_provider_call=true`、`no_mixer_call=true`、`no_no_self_trigger_call=true`、`no_metrics_write=true`、`no_playback=true`、`no_client_event=true`、`runtime_effect=false`、`playback_started=false`、`client_event_emitted=false`。

English: The 09I opportunity primitive shape includes gate parsing, input validation, context creation, context validation, decision evaluation, and explanation helpers. Its gate is `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true`, disabled by default and enabled only by the literal `"true"`. Decision branches include `blocked_by_gate`, `blocked_invalid_input`, `blocked_user_speaking`, `blocked_interruption_candidate`, `blocked_playback_active`, `blocked_main_voice_active`, `blocked_safety_risk`, and `would_create_opportunity`. The context explicitly carries `dry_run_only=true`, `metadata_only=true`, `observer_safe=true`, `no_scheduler_call=true`, `no_provider_call=true`, `no_mixer_call=true`, `no_no_self_trigger_call=true`, `no_metrics_write=true`, `no_playback=true`, `no_client_event=true`, `runtime_effect=false`, `playback_started=false`, and `client_event_emitted=false`.

中文：08M scheduler 的输入是 `MicroResponseDryRunScheduleContext`，其中包含 `opportunity_detected`、`requested_category`、`duplex_state`、`user_speaking`、`main_voice_state`、`playback_active`、`interruption_candidate`、recent micro-response ids、recent output trace、candidate input event、registry / provider decision / provider、mixer policy context、no-self-trigger context、safety mode、dry-run enabled 与 request id。08M 的输出是 `MicroResponseDryRunScheduleDecision`，包括 provider / mixer / no-self-trigger decisions、`final_action`、`reason`、telemetry labels、telemetry、trace，以及 `runtime_effect=false`、`playback_started=false`、`client_event_emitted=false`。

English: The 08M scheduler input is `MicroResponseDryRunScheduleContext`, including `opportunity_detected`, `requested_category`, `duplex_state`, `user_speaking`, `main_voice_state`, `playback_active`, `interruption_candidate`, recent micro-response ids, recent output trace, candidate input event, registry / provider decision / provider, mixer policy context, no-self-trigger context, safety mode, dry-run enabled, and request id. The 08M output is `MicroResponseDryRunScheduleDecision`, including provider / mixer / no-self-trigger decisions, `final_action`, `reason`, telemetry labels, telemetry, trace, and `runtime_effect=false`, `playback_started=false`, and `client_event_emitted=false`.

中文：08M 当前会在有候选时调用 08G `MicroResponseProvider`、08I `evaluateMicroResponseMixPolicy(...)` 与 08K `evaluateNoSelfTriggerPolicy(...)`，但这些调用仍在 internal dry-run primitive 内部，不触发 audio playback、WebSocket、endpoint、Unity、OPC 或 external TTS。08M 的 `would_allow` / `would_suppress` / `would_delay` / `blocked_by_gate` / `no_candidate` 都是 dry-run decision，不是用户听见的声音。

English: 08M currently calls the 08G `MicroResponseProvider`, 08I `evaluateMicroResponseMixPolicy(...)`, and 08K `evaluateNoSelfTriggerPolicy(...)` when a candidate path exists, but these calls remain inside an internal dry-run primitive. They do not trigger audio playback, WebSocket, endpoints, Unity, OPC, or external TTS. 08M `would_allow` / `would_suppress` / `would_delay` / `blocked_by_gate` / `no_candidate` are dry-run decisions, not user-heard audio.

中文：08N-O evidence trace builder can wrap an already-created 08M decision into redaction-safe evidence with provider / mixer / no-self-trigger / final steps, telemetry labels, and `runtime_effect=false` / `playback_started=false` / `client_event_emitted=false`. It redacts sensitive text-like fields, audio payloads, local audio paths, and OPC-local paths.

English: The 08N-O evidence trace builder can wrap an already-created 08M decision into redaction-safe evidence with provider / mixer / no-self-trigger / final steps, telemetry labels, and `runtime_effect=false` / `playback_started=false` / `client_event_emitted=false`. It redacts sensitive text-like fields, audio payloads, local audio paths, and OPC-local paths.

中文：09G record-only instrumentation can record an already-created evidence trace or trace summary into the 09E per-session lifecycle only when `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true` and the input validates. It does not call scheduler, does not create dry-run decisions, and does not authorize playback, client events, endpoints, debug snapshot attachment, or raw content writes.

English: 09G record-only instrumentation can record an already-created evidence trace or trace summary into the 09E per-session lifecycle only when `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true` and the input validates. It does not call the scheduler, does not create dry-run decisions, and does not authorize playback, client events, endpoints, debug snapshot attachment, or raw-content writes.

中文：只读检索确认当前 runtime / orchestrator / session / websocket / providers 中没有 09I opportunity live call site，也没有 08M scheduler integration。`evaluateMicroResponseRuntimeDryRunOpportunity(...)`、`evaluateMicroResponseDryRunSchedule(...)`、`buildMicroResponseDryRunEvidenceTrace(...)` 与 09G record helpers 当前只出现在 `src/voice/**` primitives 和 voice tests 中。

English: Read-only search confirmed that runtime / orchestrator / session / websocket / providers currently have no 09I opportunity live call site and no 08M scheduler integration. `evaluateMicroResponseRuntimeDryRunOpportunity(...)`, `evaluateMicroResponseDryRunSchedule(...)`, `buildMicroResponseDryRunEvidenceTrace(...)`, and the 09G record helpers currently appear only in `src/voice/**` primitives and voice tests.

中文：当前阻塞 automatic scheduler wiring 的原因是它会改变 runtime behavior：自动构造机会、自动调用 08M、自动生成 decision、可能组合 provider / mixer / no-self-trigger、可能生成 evidence / metrics，并可能被误接入 debug snapshot 或 client event。当前最小安全下一步是 explicit、default-off、internal-only bridge primitive，而不是自动 runtime wiring。

English: Automatic scheduler wiring is currently blocked because it would change runtime behavior: it would automatically create opportunities, call 08M, generate decisions, possibly compose provider / mixer / no-self-trigger, possibly generate evidence / metrics, and could be accidentally connected to debug snapshot or client events. The smallest safe next step is an explicit, default-off, internal-only bridge primitive, not automatic runtime wiring.

## 4. 选项 / Options

中文：Option A：继续 opportunity-only，不接 scheduler。保持 09I 现状最安全；runtime 和 tests 只能构造 / 验证 opportunity metadata，不能得到 08M dry-run final action。缺点是无法产生真实 dry-run decision，也无法验证 provider / mixer / no-self-trigger composition 在 opportunity-derived context 下的行为。

English: Option A: keep opportunity-only and do not connect the scheduler. Keeping the 09I state is safest; runtime and tests can only build / validate opportunity metadata and cannot obtain an 08M dry-run final action. The drawback is that it cannot produce a real dry-run decision or verify provider / mixer / no-self-trigger composition under opportunity-derived context.

中文：Option B：explicit opportunity-to-scheduler bridge only。未来只允许授权调用方显式传入已验证的 09I opportunity context；bridge 在独立 scheduler gate 开启时调用 08M scheduler；只产生 dry-run decision；不播放、不发 client event、不改 WebSocket、不接 `debug_snapshot`、不自动写 metrics。该选项把“可显式 dry-run 调度”与“自动 runtime behavior”分开，是推荐策略。

English: Option B: explicit opportunity-to-scheduler bridge only. A future implementation may only let an authorized caller explicitly pass a validated 09I opportunity context; the bridge may call the 08M scheduler only when a separate scheduler gate is enabled; it only produces a dry-run decision; it plays no audio, emits no client event, changes no WebSocket schema, does not attach to `debug_snapshot`, and does not automatically write metrics. This option separates "explicit dry-run scheduling" from "automatic runtime behavior" and is the recommended strategy.

中文：Option C：runtime state automatically creates opportunity and calls scheduler。这个选项进入真实 runtime dry-run behavior，需要修改 runtime call sites 或 lifecycle ownership，也需要更强 DEC；当前 deferred。

English: Option C: runtime state automatically creates opportunities and calls the scheduler. This enters real runtime dry-run behavior, requires runtime call-site or lifecycle ownership changes, and needs a stronger DEC; it is deferred now.

中文：Option D：scheduler bridge automatically writes metrics。这个选项有价值，但会组合 09G instrumentation 和 09E lifecycle 权限；应拆成后续 WP 或 explicit optional path，不作为第一实现默认。

English: Option D: scheduler bridge automatically writes metrics. This may be useful, but it combines 09G instrumentation and 09E lifecycle permissions; it should be split into a later WP or an explicit optional path, and must not be the first implementation default.

中文：Option E：`debug_snapshot` request triggers scheduler。当前 rejected。Debug snapshot read 必须是读取已经存在的 redaction-safe summary 或 diagnostics，不得计算 micro-response decisions。

English: Option E: `debug_snapshot` request triggers scheduler. This is rejected now. A debug snapshot read must read an already-existing redaction-safe summary or diagnostics; it must not compute micro-response decisions.

中文：Option F：scheduler bridge triggers playback。当前 rejected。Scheduler bridge != playback；dry-run decision != audio start；用户没有听见任何声音。

English: Option F: scheduler bridge triggers playback. This is rejected now. Scheduler bridge is not playback; a dry-run decision is not audio start; the user has heard no audio.

## 5. 决策 / Decision

中文：选择 **Option B：explicit opportunity-to-scheduler bridge only**。未来 09K 可以实现一个 internal-only、default-off、显式调用的 opportunity-to-scheduler bridge primitive，把 validated 09I opportunity context 转换为 08M `MicroResponseDryRunScheduleContext`，并在 scheduler gate 开启时调用 08M 得到一次 dry-run decision。

English: Select **Option B: explicit opportunity-to-scheduler bridge only**. A future 09K may implement an internal-only, default-off, explicitly called opportunity-to-scheduler bridge primitive that converts a validated 09I opportunity context into an 08M `MicroResponseDryRunScheduleContext` and, when the scheduler gate is enabled, calls 08M to obtain one dry-run decision.

中文：09K 不得自动从 runtime 创建机会，不得自动在 orchestrator/session/websocket/debug snapshot 路径中调用 bridge，不得默认生成 evidence trace，不得默认写 metrics，不得播放或发 client event。metrics write 应保持 optional and explicit，建议延后到 09L，除非 Owner 单独授权 09K+metrics combined path。

English: 09K must not automatically create opportunities from runtime, must not automatically call the bridge from orchestrator/session/websocket/debug snapshot paths, must not generate evidence traces by default, must not write metrics by default, and must not play audio or emit client events. Metrics writes should remain optional and explicit, preferably deferred to 09L unless the Owner separately authorizes a combined 09K+metrics path.

## 6. Gate 策略 / Gate Strategy

中文：推荐 future scheduler bridge gate：`JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED=true`。它必须 default off，只接受 literal `"true"`；`"TRUE"`、`"1"`、`"yes"`、空值或任意其他值都必须视为 disabled。

English: Recommend the future scheduler bridge gate: `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED=true`. It must be disabled by default and accept only the literal `"true"`; `"TRUE"`, `"1"`, `"yes"`, empty values, or any other value must be treated as disabled.

中文：Scheduler gate 只允许显式 bridge call。它不授权 automatic runtime wiring、不授权 playback、不授权 client event、不授权 `debug_snapshot`-triggered scheduler execution、不授权 metrics write、不授权 evidence trace generation。09I opportunity gate 与 09J/09K scheduler gate 是两个独立 gate：`JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true` 只允许 opportunity context construction；`JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED=true` 只允许 explicit scheduler bridge。

English: The scheduler gate only permits an explicit bridge call. It does not authorize automatic runtime wiring, playback, client events, `debug_snapshot`-triggered scheduler execution, metrics writes, or evidence trace generation. The 09I opportunity gate and the 09J/09K scheduler gate are separate: `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true` only permits opportunity context construction; `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED=true` only permits the explicit scheduler bridge.

## 7. Bridge 输入边界 / Bridge Input Boundary

中文：future bridge input 必须是 validated 09I opportunity context，且必须继续保持 redaction-safe、metadata-only、observer-safe、dry-run-only。输入不得包含 raw transcript、raw assistant text、raw user text、long text、raw audio、audio bytes/base64、local audio path、OPC path、raw `/data/joi-voice-lab/**`、provider raw request/response、`prompt_wav`、reference audio、real speech、private user content、credentials 或任何 playback-implying 字段。

English: The future bridge input must be a validated 09I opportunity context and must remain redaction-safe, metadata-only, observer-safe, and dry-run-only. The input must not contain raw transcript, raw assistant text, raw user text, long text, raw audio, audio bytes/base64, local audio paths, OPC paths, raw `/data/joi-voice-lab/**`, provider raw request/response, `prompt_wav`, reference audio, real speech, private user content, credentials, or any playback-implying field.

中文：bridge 可以产生 08M dry-run decision。它可以包含 scheduler final action、reason、selected asset metadata、provider / mixer / no-self-trigger decision summary、telemetry labels、`runtime_effect=false`、`playback_started=false` 与 `client_event_emitted=false`。它不得产生 playback queue item、client event、endpoint response body、WebSocket message、Unity command 或 conversation-state mutation。

English: The bridge may produce an 08M dry-run decision. It may include scheduler final action, reason, selected asset metadata, provider / mixer / no-self-trigger decision summary, telemetry labels, `runtime_effect=false`, `playback_started=false`, and `client_event_emitted=false`. It must not produce a playback queue item, client event, endpoint response body, WebSocket message, Unity command, or conversation-state mutation.

## 8. Scheduler 行为边界 / Scheduler Behavior Boundary

中文：08M 可以按其既有设计在 dry-run logic 内部调用 provider / mixer / no-self-trigger primitives。Future bridge 必须通过 08M 调用这些组合逻辑，不得绕过 08M 直接分别调用 provider / mixer / no-self-trigger 后拼装 pseudo decision。

English: 08M may call provider / mixer / no-self-trigger primitives inside its existing dry-run logic. A future bridge must call this composition through 08M and must not bypass 08M by directly calling provider / mixer / no-self-trigger separately and assembling a pseudo decision.

中文：Future bridge 不得调用 external TTS、OPC、vendor API、CosyVoice provider、Main Voice provider interface 或 audio artifact route。它不得生成音频、不得读取音频、不得触碰真实 playback queue、不得改变 conversation/session state、不得发 WebSocket event、不得创建 endpoint。

English: A future bridge must not call external TTS, OPC, vendor APIs, the CosyVoice provider, the Main Voice provider interface, or the audio artifact route. It must not generate audio, read audio, touch the real playback queue, mutate conversation/session state, emit WebSocket events, or create endpoints.

## 9. Metrics 关系 / Metrics Relationship

中文：09G instrumentation 只记录 already-created evidence trace 或 trace summary。Scheduler bridge 默认不写 metrics。Scheduler gate 不是 metrics permission；metrics recording 仍需要 `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true`，并且需要单独授权调用 record-only path。

English: 09G instrumentation only records already-created evidence traces or trace summaries. The scheduler bridge does not write metrics by default. The scheduler gate is not metrics permission; metrics recording still requires `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true` and a separately authorized call to the record-only path.

中文：如果 future 09K 产生 evidence trace，应由后续 `WP-VOICE-DUPLEX-09L-MICRO-RESPONSE-RUNTIME-DRY-RUN-EVIDENCE-METRICS-BRIDGE-DEC` 决定是否可以通过 09G 记录它。09K 不得把 evidence trace generation 或 metrics write 作为默认行为偷偷带入。

English: If future 09K produces an evidence trace, a later `WP-VOICE-DUPLEX-09L-MICRO-RESPONSE-RUNTIME-DRY-RUN-EVIDENCE-METRICS-BRIDGE-DEC` should decide whether it may be recorded through 09G. 09K must not silently include evidence trace generation or metrics writes as default behavior.

## 10. Debug Snapshot 关系 / Debug Snapshot Relationship

中文：`debug_snapshot` request must not trigger scheduler。Debug snapshot 未来可以读取 already-precomputed / already-authorized / redaction-safe metrics summary，但读取动作不能计算 dry-run decision。09C precomputed wiring 仍是 snapshot path；scheduler bridge output 不得在 09K 自动附加到 snapshot。

English: A `debug_snapshot` request must not trigger the scheduler. A future debug snapshot may read an already-precomputed / already-authorized / redaction-safe metrics summary, but the read action must not compute a dry-run decision. 09C precomputed wiring remains the snapshot path; scheduler bridge output must not automatically attach to snapshot in 09K.

## 11. Future 09K 接口草图 / Future 09K Interface Sketch

中文：Future 09K 可以考虑以下 pseudo-interface，但本 DEC 不实现任何代码：`isMicroResponseRuntimeDryRunSchedulerBridgeEnabled(envLike?)`、`runMicroResponseDryRunFromOpportunity(opportunityContext, options?)`、`validateMicroResponseDryRunSchedulerBridgeInput(input)`、`createMicroResponseDryRunSchedulerBridgeNoop(reason)`、`formatMicroResponseDryRunSchedulerBridgeResult(result)`。

English: Future 09K may consider the following pseudo-interface, but this DEC implements no code: `isMicroResponseRuntimeDryRunSchedulerBridgeEnabled(envLike?)`, `runMicroResponseDryRunFromOpportunity(opportunityContext, options?)`, `validateMicroResponseDryRunSchedulerBridgeInput(input)`, `createMicroResponseDryRunSchedulerBridgeNoop(reason)`, and `formatMicroResponseDryRunSchedulerBridgeResult(result)`.

中文：Future 09K must be default-off, require a validated opportunity context, call 08M scheduler only through an explicit bridge, not auto-run from runtime, not write metrics by default, not attach diagnostics, not play audio, and not emit client events.

English: Future 09K must be default-off, require a validated opportunity context, call the 08M scheduler only through an explicit bridge, not auto-run from runtime, not write metrics by default, not attach diagnostics, not play audio, and not emit client events.

## 12. 后续 WP / Follow-up WPs

中文：推荐下一步为 `WP-VOICE-DUPLEX-09K-MICRO-RESPONSE-RUNTIME-DRY-RUN-SCHEDULER-BRIDGE-IMPLEMENT`。范围应只实现 explicit default-off opportunity-to-scheduler bridge，不默认写 metrics，不播放，不自动 runtime wiring，不改 endpoint / WebSocket / client contract。

English: The recommended next step is `WP-VOICE-DUPLEX-09K-MICRO-RESPONSE-RUNTIME-DRY-RUN-SCHEDULER-BRIDGE-IMPLEMENT`. Its scope should only implement an explicit default-off opportunity-to-scheduler bridge, with no default metrics write, no playback, no automatic runtime wiring, and no endpoint / WebSocket / client-contract changes.

中文：后续可单独启动 `WP-VOICE-DUPLEX-09L-MICRO-RESPONSE-RUNTIME-DRY-RUN-EVIDENCE-METRICS-BRIDGE-DEC`，决定 09K evidence trace 是否可以通过 09G 记录。再后续可启动 `WP-VOICE-DUPLEX-09M-MICRO-RESPONSE-RUNTIME-AUTO-OPPORTUNITY-WIRING-DEC`，决定真实 runtime 是否可以自动创建 opportunities。

English: A later `WP-VOICE-DUPLEX-09L-MICRO-RESPONSE-RUNTIME-DRY-RUN-EVIDENCE-METRICS-BRIDGE-DEC` may decide whether 09K evidence traces may be recorded through 09G. A still-later `WP-VOICE-DUPLEX-09M-MICRO-RESPONSE-RUNTIME-AUTO-OPPORTUNITY-WIRING-DEC` may decide whether real runtime may automatically create opportunities.

## 13. 红线 / Redlines

中文：Scheduler bridge != playback。Dry-run decision != audio start。Dry-run allow != user heard audio。Scheduler bridge != client event。`debug_snapshot` read != scheduler execution。Opportunity context != scheduler execution unless explicit bridge called。Metrics write != scheduler permission。

English: Scheduler bridge is not playback. A dry-run decision is not audio start. Dry-run allow does not mean the user heard audio. Scheduler bridge is not a client event. A `debug_snapshot` read is not scheduler execution. An opportunity context is not scheduler execution unless an explicit bridge is called. Metrics write is not scheduler permission.

中文：09J 不新增 endpoint，不改 WebSocket schema，不改 `ServerMessage` / `ClientMessage`，不改 provider interface，不改 `CosyVoiceTtsProvider`，不接 Unity，不实现 micro-response runtime，不实现 mixer runtime，不实现 AEC / DSP，不触 OPC，不执行 inference，不生成或读取 audio，不访问 `/data/joi-voice-lab/**`，不触 Walla WEM，不发 roadshow signal，不重启 HIMO 8891。

English: 09J adds no endpoint, changes no WebSocket schema, changes no `ServerMessage` / `ClientMessage`, changes no provider interface, changes no `CosyVoiceTtsProvider`, connects no Unity, implements no micro-response runtime, implements no mixer runtime, implements no AEC / DSP, touches no OPC, runs no inference, generates or reads no audio, accesses no `/data/joi-voice-lab/**`, touches no Walla WEM, sends no roadshow signal, and restarts no HIMO 8891.

## 14. 验收标准 / Acceptance Criteria

中文：本 WP 是 DEC-only / docs-only。验收要求：新增 DEC 文档；更新 `DECISION_LOG.md`、`Docs/DOC_MANIFEST.json`、`CHANGELOG.md`、`WORKING_ON.md`；记录当前 scheduler surface findings；记录 selected option；定义 gate strategy；定义 staged implementation strategy；确认 no runtime/client behavior change；确认 no `src/**`、`public/**`、`tests/**` diff；确认 no audio generated/read；确认 Walla WEM untouched；`npm run docs:check-bilingual` pass。

English: This WP is DEC-only / docs-only. Acceptance requires adding the DEC document; updating `DECISION_LOG.md`, `Docs/DOC_MANIFEST.json`, `CHANGELOG.md`, and `WORKING_ON.md`; recording current scheduler surface findings; recording the selected option; defining the gate strategy; defining the staged implementation strategy; confirming no runtime/client behavior change; confirming no `src/**`, `public/**`, or `tests/**` diff; confirming no audio generated/read; confirming Walla WEM untouched; and passing `npm run docs:check-bilingual`.

## 15. 生命周期 / Lifecycle

中文：本 DEC 是 docs-only landing，baseline `40e6c77`。允许改动范围限制为 `Docs/108_JOI_Voice_Micro_Response_Runtime_Dry_Run_Scheduler_Wiring_DEC_zh.md`、`DECISION_LOG.md`、`Docs/DOC_MANIFEST.json`、`CHANGELOG.md`、`WORKING_ON.md`。完成后不得自动进入 09K。

English: This DEC is a docs-only landing on baseline `40e6c77`. The allowed change scope is limited to `Docs/108_JOI_Voice_Micro_Response_Runtime_Dry_Run_Scheduler_Wiring_DEC_zh.md`, `DECISION_LOG.md`, `Docs/DOC_MANIFEST.json`, `CHANGELOG.md`, and `WORKING_ON.md`. Do not automatically enter 09K after completion.
