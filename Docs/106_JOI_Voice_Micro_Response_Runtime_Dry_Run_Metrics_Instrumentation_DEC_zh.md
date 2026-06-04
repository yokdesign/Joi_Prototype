# Doc 106 — JOI 微响应运行期 dry-run 指标插桩 DEC / JOI Micro-response Runtime Dry-run Metrics Instrumentation DEC

状态：Accepted · DEC-095 · Docs-only · No implementation。

Status: Accepted · DEC-095 · Docs-only · No implementation.

日期：2026-06-04。

Date: 2026-06-04.

关联 WP：`WP-VOICE-DUPLEX-09F-MICRO-RESPONSE-RUNTIME-DRY-RUN-METRICS-INSTRUMENTATION-DEC`。

Related WP: `WP-VOICE-DUPLEX-09F-MICRO-RESPONSE-RUNTIME-DRY-RUN-METRICS-INSTRUMENTATION-DEC`.

基线：`fbe8c3f`。

Baseline: `fbe8c3f`.

执行端：Win11 Codex -> HIMO-KL-JOI。

Execution side: Win11 Codex -> HIMO-KL-JOI.

决策分类：`DEC-only`、`docs-only`、`runtime metrics instrumentation decision`、`runtime/client contract sensitive`、`no implementation`、`no src/public/tests diff`。

Decision class: `DEC-only`, `docs-only`, `runtime metrics instrumentation decision`, `runtime/client contract sensitive`, `no implementation`, and `no src/public/tests diff`.

## 1. 背景 / Context

08M 已提供 micro-response dry-run scheduler，08N-O 已提供 redaction-safe evidence trace，08Q 已提供 trace metrics collector，08W 已提供 `source="runtime_export"` summary exporter，09C 已提供 precomputed summary attachment helper，09D / DEC-094 已决定 per-session lifecycle，09E 已实现 default-off / inert lifecycle holder。

08M provides the micro-response dry-run scheduler, 08N-O provide redaction-safe evidence traces, 08Q provides the trace metrics collector, 08W provides the `source="runtime_export"` summary exporter, 09C provides the precomputed summary attachment helper, 09D / DEC-094 decided the per-session lifecycle, and 09E implemented a default-off / inert lifecycle holder.

当前缺口不是 storage，而是 instrumentation 边界：未来真实 runtime 中，谁可以把 micro-response dry-run 的结果写入 09E per-session collector，以及写入动作是否允许触发 scheduler、provider、mixer、no-self-trigger、playback、WebSocket、endpoint 或 debug snapshot side effect。

The current gap is not storage but instrumentation boundary: in the future live runtime, who may write micro-response dry-run results into the 09E per-session collector, and whether that write may trigger the scheduler, provider, mixer, no-self-trigger policy, playback, WebSocket, endpoint, or debug snapshot side effects.

## 2. 问题 / Problem

项目已经有 per-session runtime metrics lifecycle holder，但没有授权的 runtime instrumentation。若后续实现者直接在 runtime 中调用 dry-run scheduler 并写入 metrics，就会把“指标记录”升级成“runtime dry-run opportunity creation”，从而跨过 provider、mixer、no-self-trigger 与 conversation-state 边界。

The project already has a per-session runtime metrics lifecycle holder, but it has no authorized runtime instrumentation. If a future implementer directly calls the dry-run scheduler from runtime and writes metrics, metrics recording would be upgraded into runtime dry-run opportunity creation, crossing provider, mixer, no-self-trigger, and conversation-state boundaries.

本 DEC 需要决定写入对象是 raw decision、evidence trace、summary 还是 metrics snapshot；写入路径是否需要 gate；默认是否关闭；以及 instrumentation 是否可以读取 raw transcript、audio、OPC path、provider raw logs 或用户私有内容。

This DEC must decide whether the write input is a raw decision, an evidence trace, a summary, or a metrics snapshot; whether the write path needs a gate; whether it is disabled by default; and whether instrumentation may read raw transcripts, audio, OPC paths, provider raw logs, or user private content.

本 DEC 也必须防止误解：metrics instrumentation 不是 playback approval，dry-run allow 不是 audio start，debug snapshot read 不是 metrics write，recording a trace 不是 client event。

This DEC must also prevent misunderstanding: metrics instrumentation is not playback approval, dry-run allow is not audio start, debug snapshot read is not metrics write, and recording a trace is not a client event.

## 3. 当前运行期插桩发现 / Current Runtime Instrumentation Findings

只读探测显示，`evaluateMicroResponseDryRunSchedule(...)` 当前只出现在 `src/voice/microResponseDryRunScheduler.ts` 与 voice tests 中；`src/orchestrator/**` 没有调用它。因此 micro-response dry-run scheduler 尚未接入 runtime。

Readonly probing shows that `evaluateMicroResponseDryRunSchedule(...)` currently appears only in `src/voice/microResponseDryRunScheduler.ts` and voice tests; `src/orchestrator/**` does not call it. Therefore the micro-response dry-run scheduler is not connected to runtime.

只读探测显示，`buildMicroResponseDryRunEvidenceTrace(...)` 当前只出现在 `src/voice/microResponseDryRunEvidenceTrace.ts` 与 voice tests 中；runtime 中没有自动生成 evidence trace。

Readonly probing shows that `buildMicroResponseDryRunEvidenceTrace(...)` currently appears only in `src/voice/microResponseDryRunEvidenceTrace.ts` and voice tests; runtime does not automatically produce evidence traces.

只读探测显示，`createMicroResponseRuntimeMetricsLifecycle(...)` 与 `recordMicroResponseDryRunTraceForSession(...)` 当前只出现在 09E lifecycle module 与 tests 中；`DuplexOrchestrator` 没有持有 lifecycle，也没有 runtime write path。

Readonly probing shows that `createMicroResponseRuntimeMetricsLifecycle(...)` and `recordMicroResponseDryRunTraceForSession(...)` currently appear only in the 09E lifecycle module and tests; `DuplexOrchestrator` does not hold the lifecycle and has no runtime write path.

当前可参考的 runtime telemetry 模式是 `MemoryTelemetryCollector`：它是 in-process collector，由 runtime owner 持有，通过 gate 控制，错误被吞掉，不进入 `ServerMessage`，且 `memory_surfacing_verdict` 在 orchestrator event bridge 中保持 internal-only。

The current reference pattern for runtime telemetry is `MemoryTelemetryCollector`: it is an in-process collector owned by the runtime owner, controlled by a gate, swallows errors, does not enter `ServerMessage`, and keeps `memory_surfacing_verdict` internal-only in the orchestrator event bridge.

当前可参考的 gate 模式是 literal `"true"` only：`JOI_SURFACING_GATE_ENABLED`、`JOI_LAYER1_PRODUCTION_WIRING_ENABLED` 与 09E 的 `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED` 都把 missing、empty、`"1"`、`"yes"` 或 mixed-case true 视为 disabled。

The current reference gate pattern is literal `"true"` only: `JOI_SURFACING_GATE_ENABLED`, `JOI_LAYER1_PRODUCTION_WIRING_ENABLED`, and 09E's `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED` all treat missing, empty, `"1"`, `"yes"`, or mixed-case true as disabled.

当前 per-session lifecycle 连接点存在但未接线：`SessionManager` 有 per-session state boundary，`DuplexOrchestrator` 有 `startSession(...)`、`cleanupSession(...)` 和多个 per-session maps；这些是未来连接点，但 09F 不授权修改它们。

Current per-session lifecycle connection points exist but are not wired: `SessionManager` has a per-session state boundary, and `DuplexOrchestrator` has `startSession(...)`, `cleanupSession(...)`, and several per-session maps. These are future connection points, but 09F authorizes no change to them.

未来 record-only implementation 可能只触碰新的 voice helper 与对应 tests；若真正把 runtime write path 接入 session lifecycle，则可能触碰 `src/orchestrator/duplexOrchestrator.ts` 或 authorized scheduler call site，并需要新的 implementation WP 与 tests。

A future record-only implementation may only need a new voice helper and corresponding tests; if it actually wires a runtime write path into session lifecycle, it may touch `src/orchestrator/duplexOrchestrator.ts` or an authorized scheduler call site, and will require a new implementation WP and tests.

会改变 runtime behavior 的实现包括：自动 opportunity detector、runtime 中调用 scheduler、provider、mixer、no-self-trigger、snapshot request 触发 dry-run、playback-coupled metrics、WebSocket/client event、endpoint 或 session conversation state mutation。

Implementations that would change runtime behavior include: automatic opportunity detectors, runtime calls to scheduler, provider, mixer, no-self-trigger, dry-run triggered by snapshot requests, playback-coupled metrics, WebSocket/client events, endpoints, or session conversation-state mutation.

只属于 observation-only metrics recording 的实现是：在 gate 开启且 caller 已经拥有 redaction-safe evidence trace 或 validated trace summary 时，把该对象写入 09E lifecycle，并只导出 already-existing summary。

The implementation that remains observation-only metrics recording is: when the gate is enabled and the caller already has a redaction-safe evidence trace or validated trace summary, write that object into the 09E lifecycle and only export an already-existing summary.

## 4. 选项 / Options

**Option A：继续 no runtime instrumentation。** 保持 09E 状态，lifecycle 存在但不写入。这是最安全路径，但无法得到真实 runtime dry-run metrics。

**Option A: continue with no runtime instrumentation.** Keep the 09E state, where the lifecycle exists but receives no writes. This is the safest path, but it cannot produce real runtime dry-run metrics.

**Option B：record-only instrumentation for already-created evidence traces。** 只允许未来授权调用方把已经存在、已脱敏、已验证的 dry-run evidence trace 或 trace summary 写入 per-session lifecycle；instrumentation 不调用 scheduler、provider、mixer、no-self-trigger，不生成新的 dry-run decision。这是推荐路径。

**Option B: record-only instrumentation for already-created evidence traces.** Only a future authorized caller may write an already existing, redacted, validated dry-run evidence trace or trace summary into the per-session lifecycle; instrumentation calls no scheduler, provider, mixer, or no-self-trigger policy and creates no new dry-run decision. This is the recommended path.

**Option C：DryRunScheduler returns trace and records into lifecycle when explicitly called by authorized runtime path。** 该路径仍可安全，但它进入 runtime dry-run execution path，需要更强 gate、runtime tests 与后续 DEC。

**Option C: DryRunScheduler returns a trace and records into lifecycle when explicitly called by an authorized runtime path.** This path can still be safe, but it enters the runtime dry-run execution path and needs stronger gating, runtime tests, and a later DEC.

**Option D：runtime opportunity detector automatically runs dry-run scheduler and records metrics。** 这是实际 runtime behavior instrumentation，需要决定机会检测、调用频率、session state、suppression semantics 与 failure handling；当前 deferred。

**Option D: runtime opportunity detector automatically runs the dry-run scheduler and records metrics.** This is real runtime behavior instrumentation and must decide opportunity detection, call frequency, session state, suppression semantics, and failure handling; it is deferred now.

**Option E：snapshot request triggers dry-run and records metrics。** 当前拒绝；debug request must not compute decisions, mutate metrics, or turn observability into runtime work.

**Option E: snapshot request triggers dry-run and records metrics.** This is rejected now; a debug request must not compute decisions, mutate metrics, or turn observability into runtime work.

**Option F：playback-coupled metrics recording。** 当前拒绝；micro-response playback 尚未授权，metrics record 不能成为 playback 或 client event 的旁路。

**Option F: playback-coupled metrics recording.** This is rejected now; micro-response playback is not authorized, and metrics recording must not become a side door for playback or client events.

## 5. 决策 / Decision

采用 **Option B：record-only instrumentation for already-created redaction-safe evidence traces** 作为未来下一步实现方向。09F 本身不实现 instrumentation，只决定边界。

Adopt **Option B: record-only instrumentation for already-created redaction-safe evidence traces** as the future next implementation direction. 09F itself implements no instrumentation and only decides the boundary.

未来 09G implementation 只能增加 record-only helper / boundary：它只接受 already-created、redaction-safe、validated 的 evidence trace 或 trace summary，并通过 09E lifecycle 的 existing record API 写入 per-session collector。

The future 09G implementation may only add a record-only helper / boundary: it accepts only an already-created, redaction-safe, validated evidence trace or trace summary, and writes it into the per-session collector through the existing 09E lifecycle record API.

Option C 与 Option D 延后到后续 runtime dry-run opportunity DEC；Option E 与 Option F 当前拒绝。

Option C and Option D are deferred to later runtime dry-run opportunity DECs; Option E and Option F are rejected now.

## 6. Gate 策略 / Gate Strategy

未来 instrumentation gate 使用 `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true`，与 09E lifecycle gate 保持一致。该 gate 默认关闭，只接受 literal `"true"`，并允许 tests 通过显式 override 覆盖。

Future instrumentation uses the `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true` gate, aligned with the 09E lifecycle gate. The gate is disabled by default, accepts only the literal `"true"`, and allows tests to use explicit override.

gate 只允许记录 already-created safe trace into lifecycle；它不调用 scheduler，不触发 provider、mixer、no-self-trigger，不触发 playback，不发 WebSocket / client event，不创建 endpoint，也不授权 debug snapshot live attachment。

The gate only permits recording an already-created safe trace into the lifecycle. It does not call the scheduler, trigger provider, mixer, or no-self-trigger, trigger playback, emit WebSocket / client events, create endpoints, or authorize live debug snapshot attachment.

当 gate 关闭时，metrics write 必须 no-op 或返回 disabled result；不得隐式创建 collector、不得排队重试、不得把数据写到文件、不得外发 telemetry。

When the gate is disabled, metrics writes must no-op or return a disabled result; they must not implicitly create collectors, queue retries, write data to files, or emit external telemetry.

## 7. 插桩输入边界 / Instrumentation Input Boundary

未来 instrumentation 只允许输入 redaction-safe evidence trace、already-created dry-run decision summary、validated trace summary；首选输入是 `microResponseDryRunEvidenceTrace` 产生并通过现有 validator 验证的 evidence trace。

Future instrumentation may only accept a redaction-safe evidence trace, an already-created dry-run decision summary, or a validated trace summary. The preferred input is an evidence trace produced by `microResponseDryRunEvidenceTrace` and validated by the existing validator.

禁止输入 raw transcript、raw user text、long user text、raw trace dump、raw audio、audio bytes/base64、local audio path、OPC logs、`/data/joi-voice-lab/**` raw path、provider raw request/response、`prompt_wav`、reference audio、real speech 或任何 user private content。

Forbidden inputs include raw transcript, raw user text, long user text, raw trace dump, raw audio, audio bytes/base64, local audio path, OPC logs, raw `/data/joi-voice-lab/**` path, provider raw request/response, `prompt_wav`, reference audio, real speech, or any user private content.

metrics collector 的输出仍必须保持 dry-run-only、redaction-safe、`runtime_effect=false`、`playback_started=false`、`client_event_emitted=false`；任何非零 side-effect counter 都是 validation failure，不是 runtime evidence。

Metrics collector output must remain dry-run-only, redaction-safe, `runtime_effect=false`, `playback_started=false`, and `client_event_emitted=false`; any non-zero side-effect counter is a validation failure, not runtime evidence.

## 8. 运行期行为规则 / Runtime Behavior Rule

插桩不得请求 micro-response、不得调用 provider、不得调用 mixer、不得调用 no-self-trigger、不得调用 scheduler（除非 future DEC 明确授权 Option C）、不得触发 playback、不得发出 WebSocket event、不得创建 endpoint、不得改变 session conversation state、不得写入 raw user content、也不得读取 audio files。

Instrumentation must not request a micro-response, call the provider, call the mixer, call no-self-trigger, call the scheduler unless a future DEC explicitly authorizes Option C, trigger playback, emit WebSocket events, create endpoints, alter session conversation state, write raw user content, or read audio files.

instrumentation 必须 observation-only。它可以记录一个已经存在且通过验证的 trace，但不得把 recording step 变成 decision step、scheduling step、playback step 或 client-visible step。

Instrumentation must be observation-only. It may record an already existing and validated trace, but it must not turn the recording step into a decision step, scheduling step, playback step, or client-visible step.

debug snapshot request 是 read path，不是 write path。snapshot request 可以在未来授权后读取 already-existing summary，但不得计算 micro-response decisions，也不得写入 metrics。

A debug snapshot request is a read path, not a write path. It may, after future authorization, read an already-existing summary, but it must not compute micro-response decisions or write metrics.

## 9. 与 09E / 09C 的关系 / Relationship With 09E And 09C

09E lifecycle holder 仍是 storage boundary；09F 只决定哪些东西可以写入它，不改变 09E 代码，也不要求 09E 自动接 runtime。

The 09E lifecycle holder remains the storage boundary; 09F only decides what may write into it, changes no 09E code, and does not require 09E to auto-wire into runtime.

09C precomputed snapshot summary wiring 仍是 read/export path precedent：future implementation should use 09E lifecycle export plus 09C-style snapshot attachment only after a separate WP authorizes that read path。

The 09C precomputed snapshot summary wiring remains the read/export path precedent: a future implementation should use 09E lifecycle export plus 09C-style snapshot attachment only after a separate WP authorizes that read path.

`debug_snapshot` 不得导致 metrics writes。若未来附加 live summary，它必须被视为 already authorized / precomputed diagnostics input，而不是要求计算或记录新 dry-run decision 的请求。

`debug_snapshot` must not cause metrics writes. If a future live summary is attached, it must be treated as already authorized / precomputed diagnostics input, not as a request to compute or record a new dry-run decision.

## 10. 后续实现草图 / Future Implementation Sketch

09G 可以考虑下列 pseudo-interface，但本 DEC 不实现任何代码。

09G may consider the following pseudo-interface, but this DEC implements no code.

```ts
recordExistingMicroResponseDryRunTraceForSession(lifecycle, sessionId, trace, options?)
recordMicroResponseDryRunDecisionEvidenceForSession(lifecycle, sessionId, evidence, options?)
isMicroResponseRuntimeMetricsInstrumentationEnabled(envLike?)
validateMicroResponseRuntimeMetricsInstrumentationInput(input)
```

未来 09G 必须 default-off、record-only、不调用 scheduler/provider/mixer/no-self-trigger、不自动 attach 到 `debug_snapshot`、不改 WebSocket / endpoint / client behavior。

Future 09G must be default-off, record-only, call no scheduler / provider / mixer / no-self-trigger, not attach automatically to `debug_snapshot`, and change no WebSocket / endpoint / client behavior.

若未来需要让 scheduler 创建 trace 并写入 lifecycle，必须先进入 `WP-VOICE-DUPLEX-09H-MICRO-RESPONSE-RUNTIME-DRY-RUN-OPPORTUNITY-DEC` 或同等 DEC。

If the future needs the scheduler to create traces and write into the lifecycle, it must first enter `WP-VOICE-DUPLEX-09H-MICRO-RESPONSE-RUNTIME-DRY-RUN-OPPORTUNITY-DEC` or an equivalent DEC.

## 11. Contract / Provider / Client Impact

本 DEC immediate impact 为 none。不新增 endpoint，不改 WebSocket schema，不改 `ServerMessage` / `ClientMessage`，不改 provider interface，不改 `CosyVoiceTtsProvider`，不改 Debug Console，不接 Unity，不改 runtime behavior。

This DEC has no immediate impact. It adds no endpoint, changes no WebSocket schema, changes no `ServerMessage` / `ClientMessage`, changes no provider interface, changes no `CosyVoiceTtsProvider`, changes no Debug Console, connects no Unity, and changes no runtime behavior.

未来 Option B implementation 若只新增 internal record-only helper 与 tests，可以保持 client/runtime contract 不变。若触碰 `DuplexOrchestrator`、scheduler call site、debug snapshot live summary 或 WebSocket/client surface，则必须由后续 WP 重新授权。

A future Option B implementation can keep the client/runtime contract unchanged if it only adds an internal record-only helper and tests. If it touches `DuplexOrchestrator`, a scheduler call site, live debug snapshot summary, or any WebSocket/client surface, a later WP must authorize that change again.

## 12. 红线 / Redlines

指标插桩不等于 playback；指标记录不等于 client event；dry-run allow 不等于 audio start；`debug_snapshot` read 不等于 metrics write；snapshot request 不得计算 micro-response decisions。

Metrics instrumentation is not playback; metrics record is not a client event; dry-run allow is not audio start; debug snapshot read is not metrics write; snapshot requests must not compute micro-response decisions.

Option B 插桩不得调用 scheduler、provider、mixer、no-self-trigger、audio route、OPC、inference、ASR/VAD、AEC/DSP、microphone capture 或 `CosyVoiceTtsProvider`。

Option B instrumentation must not call the scheduler, provider, mixer, no-self-trigger, audio route, OPC, inference, ASR/VAD, AEC/DSP, microphone capture, or `CosyVoiceTtsProvider`.

09F 不改 `src/**`、`public/**`、`tests/**`；不新增 endpoint；不改 WebSocket schema；不改 `ServerMessage` / `ClientMessage`；不实现 instrumentation；不实现 live debug_snapshot attachment；不播放音频；不生成或读取 audio；不访问 `/data/joi-voice-lab/**`。

09F changes no `src/**`, `public/**`, or `tests/**`; adds no endpoint; changes no WebSocket schema; changes no `ServerMessage` / `ClientMessage`; implements no instrumentation; implements no live debug snapshot attachment; plays no audio; generates or reads no audio; and accesses no `/data/joi-voice-lab/**`.

09F 不触 OPC、不执行 inference、不使用 real speech / reference audio / `prompt_wav`、不做 voice clone / adaptation / fine-tune、不提交 audio binary / raw logs / raw metrics、不触 Walla WEM、不发 roadshow signal、不重启 HIMO 8891、不直接编辑 Google Drive mirror。

09F touches no OPC, performs no inference, uses no real speech / reference audio / `prompt_wav`, performs no voice clone / adaptation / fine-tune, commits no audio binary / raw logs / raw metrics, touches no Walla WEM, sends no roadshow signal, does not restart HIMO 8891, and does not directly edit the Google Drive mirror.

## 13. 验收标准 / Acceptance Criteria

本 WP 必须保持 DEC-only 与 docs-only；不得产生 `src/**`、`public/**` 或 `tests/**` diff；必须更新 `DECISION_LOG.md`、`Docs/DOC_MANIFEST.json`、`CHANGELOG.md` 与 `WORKING_ON.md`；`Docs/DOC_MANIFEST.json` 必须 parse pass。

This WP must remain DEC-only and docs-only; it must produce no `src/**`, `public/**`, or `tests/**` diff; it must update `DECISION_LOG.md`, `Docs/DOC_MANIFEST.json`, `CHANGELOG.md`, and `WORKING_ON.md`; `Docs/DOC_MANIFEST.json` must parse successfully.

本 DEC 必须记录 current instrumentation findings、selected option、gate strategy、input boundary、runtime behavior rule、09E / 09C relationship、future implementation path 与 redlines。

This DEC must record current instrumentation findings, the selected option, gate strategy, input boundary, runtime behavior rule, 09E / 09C relationship, future implementation path, and redlines.

验证必须包含 `npm run docs:check-bilingual`、`git diff --check`、`git diff --cached --check`、`npm run after:verify`、build、unit tests、staged audio/binary guard、forbidden path check、Walla WEM untouched、以及 no `src/**` / `public/**` / `tests/**` diff。

Validation must include `npm run docs:check-bilingual`, `git diff --check`, `git diff --cached --check`, `npm run after:verify`, build, unit tests, staged audio/binary guard, forbidden path check, Walla WEM untouched, and no `src/**` / `public/**` / `tests/**` diff.

## 14. 后续 WP / Follow-up WPs

推荐下一步：`WP-VOICE-DUPLEX-09G-MICRO-RESPONSE-RUNTIME-METRICS-RECORD-ONLY-INSTRUMENTATION-IMPLEMENT`，只实现 default-off / record-only helper，不自动接 runtime dry-run opportunity detector。

Recommended next step: `WP-VOICE-DUPLEX-09G-MICRO-RESPONSE-RUNTIME-METRICS-RECORD-ONLY-INSTRUMENTATION-IMPLEMENT`, limited to a default-off / record-only helper and not auto-wiring a runtime dry-run opportunity detector.

后续 DEC：`WP-VOICE-DUPLEX-09H-MICRO-RESPONSE-RUNTIME-DRY-RUN-OPPORTUNITY-DEC`，决定 real runtime 是否、何时、如何创建 dry-run opportunities。

Later DEC: `WP-VOICE-DUPLEX-09H-MICRO-RESPONSE-RUNTIME-DRY-RUN-OPPORTUNITY-DEC`, to decide whether, when, and how real runtime may create dry-run opportunities.

后续实施：`WP-VOICE-DUPLEX-09I-MICRO-RESPONSE-RUNTIME-DRY-RUN-OPPORTUNITY-IMPLEMENT`，只能在 09H 或同等 DEC 完成后启动。

Later implementation: `WP-VOICE-DUPLEX-09I-MICRO-RESPONSE-RUNTIME-DRY-RUN-OPPORTUNITY-IMPLEMENT`, only after 09H or an equivalent DEC completes.

## 15. 生命周期 / Lifecycle

本 DEC 为 docs-only landing，改动范围为 `Docs/106_JOI_Voice_Micro_Response_Runtime_Dry_Run_Metrics_Instrumentation_DEC_zh.md`、`DECISION_LOG.md`、`Docs/DOC_MANIFEST.json`、`CHANGELOG.md`、`WORKING_ON.md`。

This DEC is a docs-only landing, with scope limited to `Docs/106_JOI_Voice_Micro_Response_Runtime_Dry_Run_Metrics_Instrumentation_DEC_zh.md`, `DECISION_LOG.md`, `Docs/DOC_MANIFEST.json`, `CHANGELOG.md`, and `WORKING_ON.md`.

本 DEC 完成后不得继续进入 09G implementation，不得修改 runtime、client、tests、provider、WebSocket、endpoint、audio path 或 OPC。

After this DEC lands, 09G implementation must not start in the same WP, and runtime, client, tests, provider, WebSocket, endpoint, audio paths, and OPC must not be modified.
