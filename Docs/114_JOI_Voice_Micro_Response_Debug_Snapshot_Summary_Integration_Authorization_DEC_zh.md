# Doc 114 — JOI Voice Micro-response Debug Snapshot Summary Integration Authorization DEC / JOI 语音微回应 Debug Snapshot Summary 集成授权决策

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/114_JOI_Voice_Micro_Response_Debug_Snapshot_Summary_Integration_Authorization_DEC_zh.md` |
| 状态 / Status | Operational · DEC · Frozen-exception authorization · Non-frozen doc |
| WP | `WP-VOICE-DUPLEX-09U-MICRO-RESPONSE-DEBUG-SNAPSHOT-SUMMARY-INTEGRATION-AUTHORIZATION-DEC` |
| Baseline / Applicable Base | `fe850ea` |
| 日期 / Date | 2026-06-05 |
| 执行端 / Execution side | Win11 Codex -> HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | `DEC-103` · governance authorization only |
| Frozen impact | Creates one narrow frozen-exception ledger for a future implementation WP; this WP changes no runtime source. |

## 0. 一句话定义 / One-line Definition

本 DEC 只授权下一轮 `09V` 在严格 frozen exception gate 下，把 09T 已完成的 `micro_response_sink_summary` 安全接入 live `debug_snapshot.payload.diagnostics`；本 WP 不实现 runtime 集成、不改 `src/**`、不改 WebSocket 或 Debug Console UI。

This DEC only authorizes the next `09V` implementation, under a strict frozen-exception gate, to attach the 09T `micro_response_sink_summary` source safely to live `debug_snapshot.payload.diagnostics`; this WP implements no runtime integration and changes no `src/**`, WebSocket surface, or Debug Console UI.

## 1. 上下文 / Context

DEC-101 与 09R-R2 已经在 `DuplexOrchestrator` 内完成 default-off、dry-run-only、internal sink-only 的 micro-response runtime live hook。该 hook 只有在完整 gate chain 开启时才创建并写入 per-session 09P in-memory dry-run result sink；`cleanupSession(...)` 会清理该 sink。

DEC-101 and 09R-R2 already landed the default-off, dry-run-only, internal sink-only micro-response runtime live hook inside `DuplexOrchestrator`. That hook creates and writes a per-session 09P in-memory dry-run result sink only when the full gate chain is enabled, and `cleanupSession(...)` clears that sink.

DEC-102 与 09T 已经完成 read-only diagnostics source：`src/voice/microResponseDebugSnapshotSinkSummarySource.ts` 可在 `JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED=true` 且显式传入已有 sink 时，生成 summary-only 的 `micro_response_sink_summary` diagnostics payload。

DEC-102 and 09T already completed the read-only diagnostics source: `src/voice/microResponseDebugSnapshotSinkSummarySource.ts` can generate a summary-only `micro_response_sink_summary` diagnostics payload when `JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED=true` and an already-existing sink is passed explicitly.

仓库也已经有 `src/debug/debugSnapshot.ts` 的 diagnostics envelope。该 envelope 是 dev/debug-only summary surface，不是 runtime decision、client command、provider call 或 playback signal；它会过滤 forbidden key/value，包括 raw transcript、audio、reference audio、prompt_wav 与 OPC-local path markers。

The repo also already has the diagnostics envelope in `src/debug/debugSnapshot.ts`. That envelope is a dev/debug-only summary surface, not a runtime decision, client command, provider call, or playback signal; it filters forbidden keys and values including raw transcript, audio, reference audio, `prompt_wav`, and OPC-local path markers.

## 2. 问题 / Problem

09T 仍未接入 live `debug_snapshot`，因为可用 live attachment 点位于 frozen / contract-sensitive 邻域。`src/websocket/server.ts` 当前只调用 `orch.getSnapshot(sessionId)`；它没有 09P sink 的访问权，也不应该为了 09U 改 WebSocket schema、client message、server message 或 endpoint。

09T is still not attached to live `debug_snapshot` because the available live attachment point sits in a frozen / contract-sensitive area. `src/websocket/server.ts` currently only calls `orch.getSnapshot(sessionId)`; it has no access to the 09P sink and should not change WebSocket schema, client messages, server messages, or endpoints for 09U.

真正能读取 existing per-session 09P sink 且不改外部 contract 的位置，是 `src/orchestrator/duplexOrchestrator.ts` 的 existing `getSnapshot(sessionId, diagnostics?)` 装配点。该文件在 frozen patterns 中，因此需要先做 DEC + precise frozen-exception ledger，而不能在 09U 直接实现。

The only place that can read the existing per-session 09P sink without changing the external contract is the existing `getSnapshot(sessionId, diagnostics?)` assembly point in `src/orchestrator/duplexOrchestrator.ts`. That file is inside frozen patterns, so a DEC plus precise frozen-exception ledger is required before implementation; 09U must not implement it directly.

## 3. 只读发现 / Readonly Findings

`debug_snapshot` 请求当前仍是 closed client request：`ClientMessage` 只允许 `type: "debug_snapshot"` 和 optional empty payload，`src/websocket/protocol.ts` 也只接受 empty object payload。本 DEC 不要求改变这个 request shape。

The `debug_snapshot` request remains a closed client request: `ClientMessage` only allows `type: "debug_snapshot"` with an optional empty payload, and `src/websocket/protocol.ts` only accepts an empty object payload. This DEC does not require changing that request shape.

`ServerMessage` 的 debug snapshot discriminant 仍是 existing `type: "debug_snapshot"`。虽然 frozen `src/types.ts` 仍只列出 `payload.session`，runtime helper `createDebugSnapshotPayload(...)` 已经可以 additively 返回 `diagnostics`；因此未来 09V 可通过 existing helper 装配 diagnostics，而不新增 server message discriminant。

The `ServerMessage` debug snapshot discriminant remains the existing `type: "debug_snapshot"`. Although frozen `src/types.ts` still lists only `payload.session`, the runtime helper `createDebugSnapshotPayload(...)` can already additively return `diagnostics`; therefore future 09V can assemble diagnostics through the existing helper without adding a server-message discriminant.

09T source 是 explicit-input only。它不会自己寻找 sink，不会创建 sink，不会调用 09M-N / 09K-L / 08M scheduler，不会写 metrics，不会读 audio，不会访问 OPC，也不会保存 raw records、ids、transcript、audio、path、client/server/debug/session payload。

The 09T source is explicit-input only. It does not find a sink by itself, create a sink, call 09M-N / 09K-L / the 08M scheduler, write metrics, read audio, access OPC, or store raw records, ids, transcripts, audio, paths, or client/server/debug/session payloads.

## 4. 选项 / Options

| 选项 / Option | 路线 / Route | 结论 / Outcome |
| --- | --- | --- |
| Option A | 保持 artifact/source-only，不接 live snapshot / Keep source-only with no live snapshot integration | 安全但无法让 Debug Snapshot 看到 09R-R2 sink summary；延后 / Safe but leaves Debug Snapshot unable to observe the 09R-R2 sink summary; deferred |
| Option B | 在 WebSocket handler 中装配 diagnostics / Assemble diagnostics inside the WebSocket handler | 拒绝；handler 无 sink access，容易诱导 contract/API 改动 / Rejected; the handler lacks sink access and would invite contract/API changes |
| Option C | 在 `DuplexOrchestrator.getSnapshot(...)` 内读取 existing sink 并装配 diagnostics / Read the existing sink inside `DuplexOrchestrator.getSnapshot(...)` and attach diagnostics | 采纳；需要窄 frozen exception ledger / Accepted; requires a narrow frozen-exception ledger |
| Option D | 新增 endpoint、message type、schema 或 provider/debug API / Add endpoint, message type, schema, or provider/debug API | 拒绝；越过 09U 红线 / Rejected; exceeds 09U redlines |
| Option E | 只做 public fixture / Debug Console fake-live UI / Use only public fixture or fake-live Debug Console UI | 拒绝；不能证明 runtime sink read-only integration / Rejected; does not prove read-only integration with the runtime sink |

## 5. 决策 / Decision

本 DEC 选择 **Option C — narrow frozen-exception authorized `getSnapshot(...)` diagnostics integration**。未来 implementation WP 可以在 `src/orchestrator/duplexOrchestrator.ts` 内，以最小改动读取 already-existing per-session 09P sink，并通过 09T helper 生成 `debug_snapshot.payload.diagnostics.micro_response_sink_summary`。

This DEC selects **Option C — narrow frozen-exception authorized `getSnapshot(...)` diagnostics integration**. A future implementation WP may make the smallest change inside `src/orchestrator/duplexOrchestrator.ts` to read an already-existing per-session 09P sink and use the 09T helper to produce `debug_snapshot.payload.diagnostics.micro_response_sink_summary`.

该决策不授权本 WP 做任何代码实现。它只新增 Doc114、追加 DEC-103、更新 manifest / changelog / working board，并创建 `DEC-103_09V_MICRO_RESPONSE_DEBUG_SNAPSHOT_SUMMARY_INTEGRATION` 的 frozen exception ledger。

This decision authorizes no code implementation in this WP. It only adds Doc114, appends DEC-103, updates the manifest / changelog / working board, and creates the frozen-exception ledger `DEC-103_09V_MICRO_RESPONSE_DEBUG_SNAPSHOT_SUMMARY_INTEGRATION`.

## 6. 授权的 future assembly point / Authorized Future Assembly Point

未来 09V 的首选 assembly point 是 existing `DuplexOrchestrator.getSnapshot(sessionId, diagnostics?)`。实现应在调用 `createDebugSnapshotPayload(...)` 前读取 already-existing sink，并把 09T diagnostics 与 caller-provided diagnostics 进行安全合并；如果没有可用 sink 或 gate 未开，则保持当前 payload 形状。

The preferred future 09V assembly point is the existing `DuplexOrchestrator.getSnapshot(sessionId, diagnostics?)`. The implementation should read the already-existing sink before calling `createDebugSnapshotPayload(...)`, safely merge the 09T diagnostics with caller-provided diagnostics, and preserve the current payload shape when no sink is available or the gate is off.

未来 09V 不得调用当前 lazy-create 的 `getMicroResponseRuntimeDryRunResultSink(sessionId)` 来响应 snapshot request，因为该 helper 会在 sink absent 时创建新 sink。snapshot path 只能使用 non-creating read，例如 direct `this.microResponseRuntimeDryRunResultSinks.get(sessionId)` 或一个只返回 existing sink 的 private helper。

Future 09V must not call the current lazy-creating `getMicroResponseRuntimeDryRunResultSink(sessionId)` in response to a snapshot request, because that helper creates a sink when none exists. The snapshot path may only use a non-creating read, such as direct `this.microResponseRuntimeDryRunResultSinks.get(sessionId)` or a private helper that returns only an existing sink.

## 7. Frozen Exception Scope / 冻结例外范围

新增 frozen exception ID 是 `DEC-103_09V_MICRO_RESPONSE_DEBUG_SNAPSHOT_SUMMARY_INTEGRATION`。该 ledger 只放行 future implementation WP 修改 `src/orchestrator/duplexOrchestrator.ts`；它不放行 `src/types.ts`、`src/providers/interfaces.ts`、`src/websocket/**`、`src/debug/debugSnapshot.ts`、`src/voice/**`、`public/**`、endpoint、provider、audio route 或 OPC scripts。

The new frozen exception ID is `DEC-103_09V_MICRO_RESPONSE_DEBUG_SNAPSHOT_SUMMARY_INTEGRATION`. The ledger only allows the future implementation WP to modify `src/orchestrator/duplexOrchestrator.ts`; it does not allow `src/types.ts`, `src/providers/interfaces.ts`, `src/websocket/**`, `src/debug/debugSnapshot.ts`, `src/voice/**`, `public/**`, endpoints, providers, audio routes, or OPC scripts.

未来 09V 可在非冻结范围内新增一个聚焦 test file，例如 `tests/voice/microResponseDebugSnapshotSinkSummaryIntegration.test.ts`，并常规更新 `CHANGELOG.md` / `WORKING_ON.md`。测试路径无需写入 frozen allowlist，除非未来 gate 规则改变。

Future 09V may add one focused non-frozen test file, such as `tests/voice/microResponseDebugSnapshotSinkSummaryIntegration.test.ts`, and may update `CHANGELOG.md` / `WORKING_ON.md` normally. Test paths do not need to enter the frozen allowlist unless future gate rules change.

## 8. Contract Impact / 合同影响

本 DEC 不授权修改 `ClientMessage`、`ServerMessage`、`src/types.ts`、`src/websocket/protocol.ts`、`src/websocket/server.ts`、endpoint、HTTP route、provider interface 或 artifact route。未来 09V 必须复用 existing `debug_snapshot` request / response discriminant，并仅通过 existing `payload.diagnostics` helper 增加 debug-only summary。

This DEC authorizes no change to `ClientMessage`, `ServerMessage`, `src/types.ts`, `src/websocket/protocol.ts`, `src/websocket/server.ts`, endpoints, HTTP routes, provider interfaces, or artifact routes. Future 09V must reuse the existing `debug_snapshot` request / response discriminant and add only a debug-only summary through the existing `payload.diagnostics` helper.

`debug_snapshot.payload.session` 必须保持 byte-equivalent。`micro_response_sink_summary` 只能出现在 `payload.diagnostics` namespace 中，不得进入 `SessionRecord`、turn record、event envelope、client message、server command、TTS chunk、audio artifact metadata 或 provider payload。

`debug_snapshot.payload.session` must remain byte-equivalent. `micro_response_sink_summary` may appear only under the `payload.diagnostics` namespace, never in `SessionRecord`, turn records, event envelopes, client messages, server commands, TTS chunks, audio artifact metadata, or provider payloads.

## 9. Env Gates / 环境门控

未来 09V 的 observer source gate 是 `JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED=true`，默认关闭且只接受 literal `"true"`。若实现选择复用 09C precomputed attachment helper 或 equivalent attachment gate，则 `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY=true` 也必须继续作为 attachment permission，不得被绕过。

The future 09V observer source gate is `JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED=true`; it is default-off and accepts only the literal `"true"`. If the implementation reuses the 09C precomputed attachment helper or an equivalent attachment gate, `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY=true` must also remain the attachment permission and must not be bypassed.

读取 summary 不需要开启 09R-R2 live-hook gates；如果 live-hook gates 未开启，自然不会存在 sink，snapshot path 应返回无 diagnostics 或 safe absent 状态。任何 snapshot request 都不得因为 observer gate 开启而创建 sink、执行 scheduler 或写入 result。

Reading the summary does not require enabling the 09R-R2 live-hook gates; if the live-hook gates are off, no sink naturally exists, and the snapshot path should return no diagnostics or a safe absent state. A snapshot request must never create a sink, execute the scheduler, or write a result because the observer gate is enabled.

## 10. Payload Shape / 载荷形状

future payload namespace 使用 09T 已定义的 `micro_response_sink_summary`。允许字段仅限 summary/count/status/breakdown/sentinel metadata，例如 `status`、`available`、`record_count`、`max_records`、`latest_status`、`status_breakdown`、`final_action_breakdown`、`validation_error_count`、`runtime_effect=false`、`playback_started=false`、`client_event_emitted=false` 与 `raw_records_exposed=false`。

The future payload namespace uses the 09T-defined `micro_response_sink_summary`. Allowed fields are limited to summary/count/status/breakdown/sentinel metadata, such as `status`, `available`, `record_count`, `max_records`, `latest_status`, `status_breakdown`, `final_action_breakdown`, `validation_error_count`, `runtime_effect=false`, `playback_started=false`, `client_event_emitted=false`, and `raw_records_exposed=false`.

禁止字段包括 raw records、sink instance、record list、record/request/session/turn/trace IDs、raw transcript、user/assistant text、audio/base64/path、OPC path、prompt/reference audio、scheduler input、provider payload、client/server/debug/session payload、exception stack、raw logs 与任何 playable artifact reference。

Forbidden fields include raw records, sink instances, record lists, record/request/session/turn/trace IDs, raw transcripts, user/assistant text, audio/base64/path values, OPC paths, prompt/reference audio, scheduler input, provider payloads, client/server/debug/session payloads, exception stacks, raw logs, and any playable artifact reference.

## 11. Debug Console Impact / Debug Console 影响

09U 不授权修改 `public/debug.html` 或任何 Debug Console module。未来 09V 也不需要改 public UI：它只让 existing `debug_snapshot` payload 有机会携带 redaction-safe diagnostics；是否渲染该 diagnostics 属于另一个 UI WP。

09U authorizes no change to `public/debug.html` or any Debug Console module. Future 09V also does not need to change public UI: it only allows the existing `debug_snapshot` payload to carry redaction-safe diagnostics; rendering that diagnostics belongs to a separate UI WP.

如果未来实现发现必须修改 Debug Console extension slot、observer UI、browser runtime、client parser 或 public asset，必须 HARD STOP 并开启新的 DEC / WP。09U 不预授权任何 UI 行为、播放行为或 client-visible trace stream。

If a future implementation finds that it must modify the Debug Console extension slot, observer UI, browser runtime, client parser, or public asset, it must HARD STOP and open a new DEC / WP. 09U pre-authorizes no UI behavior, playback behavior, or client-visible trace stream.

## 12. Provider / Audio / OPC Impact

本 DEC 不授权 provider、TTS、CosyVoice、audio artifact route、micro-response playback、mixer、AEC/no-self-trigger、Unity、OPC、`/data/joi-voice-lab/**`、inference、audio generation 或 audio read。`debug_snapshot` summary 只能观察 already-created metadata。

This DEC authorizes no provider, TTS, CosyVoice, audio artifact route, micro-response playback, mixer, AEC/no-self-trigger, Unity, OPC, `/data/joi-voice-lab/**`, inference, audio generation, or audio read. The `debug_snapshot` summary may only observe already-created metadata.

任何需要读取 WAV、解析 audio artifact、调用 provider、触发 scheduler、发送 client event、播放声音、连接 OPC 或访问 model path 的实现，都超出 09U / 09V 授权，必须 HARD STOP。

Any implementation that needs to read WAV files, parse audio artifacts, call a provider, trigger the scheduler, send a client event, play sound, connect to OPC, or access model paths exceeds 09U / 09V authorization and must HARD STOP.

## 13. Mandatory Future Tests / 强制后续测试

未来 09V 必须覆盖：gates off 时 `payload.session` byte-equivalent 且无 `micro_response_sink_summary`；observer gate on 但 no sink 时不创建 sink、不执行 scheduler、无 sink write；all required gates + existing sink 时只产生 summary-only diagnostics；caller-provided diagnostics 合并不互相覆盖或污染。

Future 09V must cover: with gates off, `payload.session` stays byte-equivalent and no `micro_response_sink_summary` appears; with the observer gate on but no sink, no sink is created, no scheduler executes, and no sink write occurs; with all required gates and an existing sink, only summary-only diagnostics is produced; caller-provided diagnostics are merged without overwrite or pollution.

未来 09V 还必须覆盖：不暴露 raw records / IDs / transcript / audio / path / session payload；不修改 `src/types.ts` / `src/websocket/**` / `public/**` / endpoint；`debug_snapshot` request 不调用 09M-N / 09K-L / 08M scheduler；session cleanup 后 snapshot 不再泄漏 stale sink summary。

Future 09V must also cover: no raw records / IDs / transcripts / audio / paths / session payloads are exposed; `src/types.ts` / `src/websocket/**` / `public/**` / endpoints stay unchanged; a `debug_snapshot` request does not call 09M-N / 09K-L / the 08M scheduler; after session cleanup, snapshots no longer leak stale sink summaries.

## 14. Validation Commands / 验证命令

未来 09V 至少必须运行 targeted integration tests、relevant orchestrator/debug snapshot regression tests、`npm run docs:check-bilingual`、`python3 -m json.tool Docs/DOC_MANIFEST.json`、`git diff --check`、`git diff --cached --check`、`JOI_FROZEN_EXCEPTION=DEC-103_09V_MICRO_RESPONSE_DEBUG_SNAPSHOT_SUMMARY_INTEGRATION npm run after:verify`、forbidden surface guards、redline-term scan 与 audio/model/binary guard。

Future 09V must run at least targeted integration tests, relevant orchestrator/debug-snapshot regression tests, `npm run docs:check-bilingual`, `python3 -m json.tool Docs/DOC_MANIFEST.json`, `git diff --check`, `git diff --cached --check`, `JOI_FROZEN_EXCEPTION=DEC-103_09V_MICRO_RESPONSE_DEBUG_SNAPSHOT_SUMMARY_INTEGRATION npm run after:verify`, forbidden-surface guards, redline-term scans, and audio/model/binary guards.

如果未来 09V 修改了 runtime source，`npm run build` 与 full unit tests 也必须通过。任何 failure 都不能由本 DEC 豁免；如果 failure 不是 Walla WEM 未跟踪报告导致，必须修复或 HARD STOP。

If future 09V modifies runtime source, `npm run build` and full unit tests must also pass. This DEC waives no failure; if a failure is not caused by the Walla WEM untracked report, it must be fixed or the WP must HARD STOP.

## 15. Rollout and Rollback / 发布与回滚

future rollout 默认关闭：没有 observer gate 时 live snapshots 保持当前行为。若 gate 开启后出现任何 diagnostics 异常，应关闭 `JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED`，并让 future implementation 回滚到无 diagnostics 的 existing snapshot path。

Future rollout is default-off: without the observer gate, live snapshots preserve current behavior. If diagnostics errors appear after the gate is enabled, disable `JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED` and have the future implementation fall back to the existing no-diagnostics snapshot path.

rollback 应只撤销 future 09V implementation commit。本 DEC 与 ledger 可以保留为 governance evidence，除非 Owner 要求 archive ledger 或明确撤销授权。

Rollback should revert only the future 09V implementation commit. This DEC and ledger may remain as governance evidence unless the Owner asks to archive the ledger or explicitly revoke the authorization.

## 16. HARD STOP 条件 / HARD STOP Conditions

如果未来实现需要改 `src/types.ts`、`src/providers/interfaces.ts`、`src/websocket/**`、endpoint、provider interface、`public/**`、Debug Console UI、audio artifact route、OPC scripts、`package.json`、`package-lock.json`、`src/debug/debugSnapshot.ts` 或 09T source itself，则必须 HARD STOP，回到新的 DEC。

If a future implementation needs to modify `src/types.ts`, `src/providers/interfaces.ts`, `src/websocket/**`, endpoints, provider interfaces, `public/**`, Debug Console UI, audio artifact routes, OPC scripts, `package.json`, `package-lock.json`, `src/debug/debugSnapshot.ts`, or the 09T source itself, it must HARD STOP and return to a new DEC.

如果未来实现无法在 snapshot path 上避免 sink creation、scheduler execution、sink write、metrics write、raw leakage、session payload pollution、client event、playback/audio side effect 或 stale sink exposure，也必须 HARD STOP。

If a future implementation cannot avoid sink creation, scheduler execution, sink writes, metrics writes, raw leakage, session payload pollution, client events, playback/audio side effects, or stale sink exposure on the snapshot path, it must also HARD STOP.

## 17. Redlines / 红线

本 WP 不修改 `src/**`、`tests/**`、`public/**`、endpoint、route、WebSocket schema、`ServerMessage`、`ClientMessage`、provider interface、`CosyVoiceTtsProvider`、artifact route、Debug Console UI、Unity-facing code、OPC scripts、`/data/joi-voice-lab/**`、`package.json` 或 `package-lock.json`。

This WP changes no `src/**`, `tests/**`, `public/**`, endpoints, routes, WebSocket schema, `ServerMessage`, `ClientMessage`, provider interfaces, `CosyVoiceTtsProvider`, artifact route, Debug Console UI, Unity-facing code, OPC scripts, `/data/joi-voice-lab/**`, `package.json`, or `package-lock.json`.

本 WP 不实现 runtime integration，不重启 HIMO 8891，不触 OPC，不执行 inference，不读/写/生成 audio，不使用 real speech、reference audio 或 `prompt_wav`，不做 voice clone/adaptation/fine-tune，不触 Walla WEM，不直接编辑 Google Drive mirror。

This WP implements no runtime integration, restarts no HIMO 8891 runtime, touches no OPC, performs no inference, reads/writes/generates no audio, uses no real speech, reference audio, or `prompt_wav`, performs no voice clone/adaptation/fine-tune, touches no Walla WEM, and does not directly edit the Google Drive mirror.

## 18. Acceptance Criteria / 完成标准

本 WP 完成标准是：新增本 DEC 文档，追加 `DECISION_LOG.md` 中的 `DEC-103`，更新 `Docs/DOC_MANIFEST.json`、`CHANGELOG.md` 与 `WORKING_ON.md`，创建窄 frozen-exception ledger，并通过 docs bilingual check、manifest parse、diff checks、after:verify 与 forbidden-surface guards。

This WP is complete when this DEC document is added, `DEC-103` is appended to `DECISION_LOG.md`, `Docs/DOC_MANIFEST.json`, `CHANGELOG.md`, and `WORKING_ON.md` are updated, a narrow frozen-exception ledger is created, and docs bilingual check, manifest parse, diff checks, after:verify, and forbidden-surface guards pass.

本 WP 的完成不等于 09T 已经 live-integrated。它只解锁下一轮 `WP-VOICE-DUPLEX-09V-MICRO-RESPONSE-DEBUG-SNAPSHOT-SUMMARY-INTEGRATION-IMPLEMENT` 在严格 allowlist 与 gate 下尝试实现。

Completion of this WP does not mean 09T is live-integrated. It only unlocks the next `WP-VOICE-DUPLEX-09V-MICRO-RESPONSE-DEBUG-SNAPSHOT-SUMMARY-INTEGRATION-IMPLEMENT` to attempt implementation under the strict allowlist and gate.

## 19. Next WP / 后续 WP

推荐下一步是 `WP-VOICE-DUPLEX-09V-MICRO-RESPONSE-DEBUG-SNAPSHOT-SUMMARY-INTEGRATION-IMPLEMENT`。该 WP 必须从本 DEC 与 ledger 出发，使用 `JOI_FROZEN_EXCEPTION=DEC-103_09V_MICRO_RESPONSE_DEBUG_SNAPSHOT_SUMMARY_INTEGRATION`，并只实现 read-only / existing-sink-only / default-off diagnostics attachment。

The recommended next step is `WP-VOICE-DUPLEX-09V-MICRO-RESPONSE-DEBUG-SNAPSHOT-SUMMARY-INTEGRATION-IMPLEMENT`. That WP must start from this DEC and ledger, use `JOI_FROZEN_EXCEPTION=DEC-103_09V_MICRO_RESPONSE_DEBUG_SNAPSHOT_SUMMARY_INTEGRATION`, and implement only read-only / existing-sink-only / default-off diagnostics attachment.

## 20. References / 参考

本 DEC 参考 `Docs/112_JOI_Voice_Micro_Response_Runtime_Live_Hook_Frozen_Exception_Authorization_DEC_zh.md`、`Docs/113_JOI_Voice_Micro_Response_Debug_Console_Trace_Observer_DEC_zh.md`、`src/debug/debugSnapshot.ts`、`src/orchestrator/duplexOrchestrator.ts`、`src/voice/microResponseDebugSnapshotSinkSummarySource.ts`、`src/websocket/server.ts`、`src/websocket/protocol.ts`、`tests/runtime/debugSnapshot.test.ts`、`tests/voice/microResponseDebugSnapshotSinkSummarySource.test.ts`、`scripts/joi-after-action-gate.sh` 与现有 `scripts/gate/frozen-exceptions/**` precedent。

This DEC references `Docs/112_JOI_Voice_Micro_Response_Runtime_Live_Hook_Frozen_Exception_Authorization_DEC_zh.md`, `Docs/113_JOI_Voice_Micro_Response_Debug_Console_Trace_Observer_DEC_zh.md`, `src/debug/debugSnapshot.ts`, `src/orchestrator/duplexOrchestrator.ts`, `src/voice/microResponseDebugSnapshotSinkSummarySource.ts`, `src/websocket/server.ts`, `src/websocket/protocol.ts`, `tests/runtime/debugSnapshot.test.ts`, `tests/voice/microResponseDebugSnapshotSinkSummarySource.test.ts`, `scripts/joi-after-action-gate.sh`, and the existing `scripts/gate/frozen-exceptions/**` precedents.
