# Doc 116 — JOI Voice Micro-response Debug Console Observer Validation and Owner Review / JOI 语音微回应 Debug Console 观察器验收与 Owner Review

| 字段 / Field | 值 / Value |
| --- | --- |
| 文档编号 / Doc ID | 116 |
| 状态 / Status | Validation Record · Owner Review Handoff · Non-frozen |
| WP | `WP-VOICE-DUPLEX-09X-MICRO-RESPONSE-DEBUG-CONSOLE-LIVE-SNAPSHOT-OBSERVER-VALIDATION-AND-OWNER-REVIEW` |
| 执行端 / Execution Side | Win11 Codex -> HIMO-KL-JOI |
| Repo | `/home/agent/Joi_Prototype` |
| 起始基线 / Starting Baseline | `fba8465 feat(voice): show micro-response diagnostics in debug console` |
| 类型 / Type | Docs-only validation report · NOT DEC |
| DEC 关系 / DEC Relation | Validates the DEC-104 / Doc 115 safe UI observer slice; creates no new decision |
| 允许修改 / Allowed Diff | This document, `Docs/DOC_MANIFEST.json`, `CHANGELOG.md`, `WORKING_ON.md` |
| 禁止修改 / Forbidden Diff | `src/**`, `tests/**`, `public/**`, endpoint, WebSocket, message schema, provider, audio, OPC, Walla WEM |

---

## 1. 状态 / Status

中文：本记录用于关闭当前 micro-response Debug Console 页面可视化切片的验证面。它证明 09R-R2、09T、09V 与 09W 组成的链路可以把内部 dry-run 结果以安全摘要形式展示给 Debug Console，但不创建新的 runtime 行为、播放授权或 client-visible audio contract。

English: This record closes the validation surface for the current micro-response Debug Console visualization slice. It proves that the 09R-R2, 09T, 09V, and 09W chain can expose internal dry-run results to the Debug Console as a safe summary, without creating new runtime behavior, playback authorization, or a client-visible audio contract.

中文：本 WP 是 validation + owner-review handoff，不是 DEC。若下一阶段要让用户听见 micro-response，或要把 micro-response 作为 client-visible event / audio transport 暴露，必须进入新的 DEC 或 Owner 明确 kickoff。

English: This WP is a validation and owner-review handoff, not a DEC. If the next phase makes micro-responses audible, or exposes them as client-visible events or audio transport, it must enter a new DEC or an explicit Owner kickoff.

## 2. 执行上下文 / Execution Context

中文：执行端为 Win11 Codex，经 SSH 操作 HIMO-KL-JOI 上的 canonical repo `/home/agent/Joi_Prototype`。HIMO-KL-JOI 仍是唯一工程真相源；本 WP 不直接编辑 Google Drive mirror。

English: The execution side is Win11 Codex operating the canonical HIMO-KL-JOI repo at `/home/agent/Joi_Prototype` over SSH. HIMO-KL-JOI remains the sole engineering source of truth; this WP does not directly edit the Google Drive mirror.

中文：preflight 看到 HEAD 与 `origin/main` 均为 `fba8465`，工作区只有允许存在但禁止触碰的 Walla WEM untracked report。该报告没有被读取、暂存、删除、移动或修改。

English: Preflight found both HEAD and `origin/main` at `fba8465`, with only the allowed Walla WEM untracked report present. That report was not read, staged, deleted, moved, or modified.

## 3. 范围 / Scope

中文：本 WP 只新增 Owner 可读的验收文档，并更新文档索引与工作状态记录。它不修改 `src/**`、`tests/**`、`public/**`，也不修改 endpoint、WebSocket schema、`ClientMessage`、`ServerMessage`、`SessionRecord`、`session.payload`、provider interface、`CosyVoiceTtsProvider`、artifact/audio route 或 Unity-facing code。

English: This WP only adds an Owner-readable validation document and updates documentation indexes plus working-state records. It does not modify `src/**`, `tests/**`, `public/**`, endpoints, WebSocket schema, `ClientMessage`, `ServerMessage`, `SessionRecord`, `session.payload`, provider interfaces, `CosyVoiceTtsProvider`, the artifact/audio route, or Unity-facing code.

中文：本 WP 不触 OPC，不访问 `/data/joi-voice-lab/**`，不执行 inference，不生成或读取 audio binary，不重启 HIMO 8891，不发送 roadshow signal，不部署 NVIDIA NIM，不下载模型，不使用真实语音或 reference audio。

English: This WP does not touch OPC, does not access `/data/joi-voice-lab/**`, does not run inference, does not generate or read audio binaries, does not restart HIMO 8891, does not send roadshow signals, does not deploy NVIDIA NIM, does not download models, and does not use real speech or reference audio.

## 4. 能力摘要 / Capability Summary

中文：现在可以做到：当所有 runtime dry-run gates 打开并且一次 happy-path turn 完成后，runtime 内部可以把 micro-response dry-run 结果写入 09P per-session sink；`debug_snapshot.payload.diagnostics` 可以带出安全的 `micro_response_sink_summary`；Debug Console 可以显示只读 `Micro-response dry-run` 卡片。

English: What now works: when all runtime dry-run gates are enabled and a happy-path turn finishes, runtime can internally write a micro-response dry-run result into the 09P per-session sink; `debug_snapshot.payload.diagnostics` can carry a safe `micro_response_sink_summary`; the Debug Console can show a read-only `Micro-response dry-run` card.

中文：仍然不能做到：不能播放声音，不能调用 OPC / CosyVoice / TTS，不能展示 raw sink records，不能展示 transcript / audio / path，不能发送 client-visible micro-response events，不能驱动 Unity playback。

English: What still does not work: it cannot play sound, call OPC / CosyVoice / TTS, show raw sink records, show transcript / audio / path, send client-visible micro-response events, or drive Unity playback.

中文：为什么下一步重要：observability 已经闭环，下一条产品边界不再是“能否看见 dry-run 摘要”，而是 Owner 是否接受本可视化切片，或是否启动新的 DEC 来讨论真正的 playback / client-visible audio。

English: Why the next step matters: observability is now closed. The next product boundary is no longer whether the dry-run summary can be observed, but whether the Owner accepts this visualization slice or starts a new DEC for actual playback / client-visible audio.

## 5. 端到端链路 / End-to-end Chain

| 步骤 / Step | 中文 / Chinese | English |
| --- | --- | --- |
| 09R-R2 | happy-path `turn_finished` 后，default-off live hook 在四个 runtime gates 全部为 literal `"true"` 时写入 09P sink。 | After happy-path `turn_finished`, the default-off live hook writes into the 09P sink only when all four runtime gates are literal `"true"`. |
| 09T | `microResponseDebugSnapshotSinkSummarySource.ts` 把已存在的 09P sink 格式化为 summary-only / allowlist-only diagnostics。 | `microResponseDebugSnapshotSinkSummarySource.ts` formats an already-existing 09P sink into summary-only / allowlist-only diagnostics. |
| 09V | `DuplexOrchestrator.getSnapshot(...)` 只读取已存在 sink，并在 observer gate 打开时把 `micro_response_sink_summary` 合并进 `payload.diagnostics`。 | `DuplexOrchestrator.getSnapshot(...)` only reads an already-existing sink and merges `micro_response_sink_summary` into `payload.diagnostics` when the observer gate is enabled. |
| 09W | Debug Console 通过 existing extension slot 渲染 `Micro-response dry-run` card，只消费已经收到的 snapshot。 | The Debug Console renders the `Micro-response dry-run` card through the existing extension slot and consumes only the snapshot it has already received. |
| 09X | 本文档验证链路、约束和 Owner review 步骤，不追加实现。 | This document validates the chain, constraints, and Owner review steps without adding implementation. |

## 6. Gate Matrix / Gate Matrix

| Gate | 作用 / Role | 默认 / Default | 09X 解释 / 09X Interpretation |
| --- | --- | --- | --- |
| `JOI_MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENABLED=true` | 允许 runtime live hook 在 turn 完成后考虑 internal dry-run。 / Allows the runtime live hook to consider an internal dry-run after turn completion. | off | 只授权内部 dry-run hook，不授权播放。 / Authorizes only the internal dry-run hook, not playback. |
| `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true` | 允许构造 redaction-safe opportunity context。 / Allows redaction-safe opportunity context construction. | off | 不调用 provider，不产生 audio。 / Does not call providers or create audio. |
| `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED=true` | 允许 explicit scheduler bridge 生成 dry-run decision。 / Allows the explicit scheduler bridge to produce a dry-run decision. | off | `would_allow` 仍不是 playback permission。 / `would_allow` is still not playback permission. |
| `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENABLED=true` | 允许写入 per-session 09P in-memory sink。 / Allows writing to the per-session 09P in-memory sink. | off | sink 是 internal summary storage，不是 client payload。 / The sink is internal summary storage, not a client payload. |
| `JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED=true` | 允许 debug snapshot 附加 safe summary diagnostics。 / Allows debug snapshot to attach safe summary diagnostics. | off | 09V/09W live path 的必要 observer gate。 / Required observer gate for the 09V/09W live path. |
| `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY=true` | 旧的 precomputed helper attachment gate。 / Older precomputed helper attachment gate. | off | 不是 09V/09W live path 的必需 gate；只有复用旧 helper 时才相关。 / Not required by the 09V/09W live path; relevant only if the older helper is reused. |

## 7. Debug Console UI 行为 / Debug Console UI Behavior

中文：卡片名称是 `Micro-response dry-run`。它通过 `public/debug-console-micro-response-snapshot-diagnostics-observer.js` 注册到现有 extension slot，并由 `public/debug.html` 在收到现有 `debug_snapshot` 后调用 refresh hook。

English: The card is named `Micro-response dry-run`. It registers through `public/debug-console-micro-response-snapshot-diagnostics-observer.js` into the existing extension slot, and `public/debug.html` calls its refresh hook after receiving an existing `debug_snapshot`.

中文：卡片必须覆盖五种安全状态：absent、disabled、sink absent、empty、records available。缺少 container 时必须 no-op；传入 snapshot 对象不得被 mutation；unsafe payload 必须显示 validation warning，而不是把原始值渲染进 DOM。

English: The card must cover five safe states: absent, disabled, sink absent, empty, and records available. Missing container must be a no-op; the incoming snapshot object must not be mutated; unsafe payloads must show a validation warning instead of rendering raw values into the DOM.

中文：卡片是只读观察面。它不创建 WebSocket 请求，不发 HTTP 请求，不播放 audio，不调用 scheduler/provider/runtime hook，不写 sink，不访问 file system，也不改变 existing debug snapshot schema。

English: The card is a read-only observer surface. It creates no WebSocket request, sends no HTTP request, plays no audio, calls no scheduler/provider/runtime hook, writes no sink, performs no filesystem access, and does not change the existing debug snapshot schema.

## 8. 允许可见字段 / Allowed Visible Fields

中文：允许显示的字段仅限 summary/status/count/breakdown/redaction/sentinel metadata，例如 `status`、`available`、`observer_gate_enabled`、`record_count`、`max_records`、`latest_status`、`validation_error_count`、`status_breakdown`、`final_action_breakdown`、`redaction.strategy` 与 safety/side-effect sentinels。

English: Visible fields are limited to summary/status/count/breakdown/redaction/sentinel metadata, such as `status`, `available`, `observer_gate_enabled`, `record_count`, `max_records`, `latest_status`, `validation_error_count`, `status_breakdown`, `final_action_breakdown`, `redaction.strategy`, and safety / side-effect sentinels.

中文：允许显示的 sentinel 必须继续表达 dry-run-only、observer-safe、summary-only、no audio playback、no provider call、no network request、no file I/O、runtime_effect=false、playback_started=false、client_event_emitted=false。

English: Allowed sentinels must continue to express dry-run-only, observer-safe, summary-only, no audio playback, no provider call, no network request, no file I/O, `runtime_effect=false`, `playback_started=false`, and `client_event_emitted=false`.

## 9. 禁止可见字段 / Forbidden Visible Fields

中文：禁止显示 raw records、record id、request id、session id、turn id、trace id、raw transcript、user text、assistant text、selected text label、selected asset id、raw audio、audio bytes、audio path、OPC path、prompt wav、reference audio、provider payload、scheduler payload、client/server/WebSocket payload、debug snapshot payload、session payload。

English: The UI must not display raw records, record ids, request ids, session ids, turn ids, trace ids, raw transcript, user text, assistant text, selected text labels, selected asset ids, raw audio, audio bytes, audio paths, OPC paths, prompt wav, reference audio, provider payloads, scheduler payloads, client/server/WebSocket payloads, debug snapshot payloads, or session payloads.

中文：本声明精确作用于 `micro_response_sink_summary` 与 `Micro-response dry-run` card。它不重新定义 Debug Console 现有 raw JSON developer pane 的历史职责；下一阶段若要扩大 raw pane 安全边界，需要独立 UI/security WP。

English: This claim applies specifically to `micro_response_sink_summary` and the `Micro-response dry-run` card. It does not redefine the historical role of the existing raw JSON developer pane in the Debug Console; expanding that raw-pane safety boundary requires a separate UI/security WP.

## 10. 已证明的安全声明 / Safety Claims Proven

中文：09T summary source tests 证明 observer gate 默认关闭、只接受 literal `"true"`，缺 sink 时返回 absent，已有 sink 只输出 count/status/breakdown/sentinel summary，且拒绝 raw transcript/audio/path/client/server/debug/session/correlation-id 字段。

English: The 09T summary source tests prove that the observer gate is off by default, accepts only literal `"true"`, returns absent when no sink is provided, formats an existing sink only into count/status/breakdown/sentinel summary, and rejects raw transcript/audio/path/client/server/debug/session/correlation-id fields.

中文：09V integration tests 证明 `getSnapshot(...)` 只读取已存在 sink，不 lazy-create sink，不触发 scheduler/coordinator/provider，不改变 endpoint / contract files，不 mutation existing sink records，并且保留 caller-provided diagnostics。

English: The 09V integration tests prove that `getSnapshot(...)` only reads an already-existing sink, does not lazy-create a sink, does not trigger scheduler/coordinator/provider paths, does not change endpoint / contract files, does not mutate existing sink records, and preserves caller-provided diagnostics.

中文：09W UI tests 证明 Debug Console observer script 被引用，card 能渲染 absent/disabled/sink-absent/empty/records-available states，unsafe fields 不进入 DOM，missing container no-ops，snapshot object 不被 mutation，并且 UI module 不包含 fetch、XMLHttpRequest、WebSocket、audio element、endpoint call、scheduler call、client/server/schema wording。

English: The 09W UI tests prove that the Debug Console observer script is referenced, the card renders absent/disabled/sink-absent/empty/records-available states, unsafe fields do not enter the DOM, missing container no-ops, the snapshot object is not mutated, and the UI module contains no fetch, XMLHttpRequest, WebSocket, audio element, endpoint call, scheduler call, or client/server/schema wording.

## 11. 未声明的安全结论 / Safety Claims Not Made

中文：本 WP 不证明 micro-response 可以被播放，不证明 voice quality，不证明 Unity integration，不证明 production gate config，不证明 OPC / CosyVoice / TTS provider 可用，不证明实时 streaming，不证明 mixer / ducking / AEC / no-self-trigger runtime 已就绪。

English: This WP does not prove that micro-responses can be played, does not prove voice quality, does not prove Unity integration, does not prove production gate config, does not prove OPC / CosyVoice / TTS provider availability, does not prove realtime streaming, and does not prove that mixer / ducking / AEC / no-self-trigger runtime is ready.

中文：本 WP 不授权把 `would_allow` 解释成 audio start，也不授权把 dry-run result 解释成 user-visible product event。所有可见 UI 文案都必须继续表达 dry-run-only 与 observer-only。

English: This WP does not authorize interpreting `would_allow` as audio start, and does not authorize interpreting dry-run results as user-visible product events. All visible UI copy must continue to express dry-run-only and observer-only.

## 12. 验证命令与结果 / Validation Commands and Results

中文：以下结果由 09X 在 HIMO-KL-JOI 上执行，作用于 docs-only diff 与既有 09W 代码基线。若最终 commit 后再次运行验证，结果应保持等价。

English: The following results are executed by 09X on HIMO-KL-JOI against the docs-only diff and the existing 09W code baseline. If validation is re-run after the final commit, results should remain equivalent.

| 命令 / Command | 结果 / Result |
| --- | --- |
| `npm run build` | PASS — `tsc -p tsconfig.json` zero errors. |
| `npm run test:unit -- tests/ui/debugConsoleMicroResponseSnapshotDiagnosticsObserver.test.ts` | PASS — 9/9 tests passed. |
| `npm run test:unit -- tests/voice/microResponseDebugSnapshotSummaryIntegration.test.ts` | PASS — 6/6 tests passed. |
| `npm run test:unit -- tests/voice/microResponseDebugSnapshotSinkSummarySource.test.ts` | PASS — 11/11 tests passed. |
| `npm run test:unit` | PASS — 98 test files passed; 2271 tests passed / 2 skipped. |
| `npm run docs:check-bilingual` | PASS — 54 checked / 54 clean / 0 suspicious. |
| `python3 -m json.tool Docs/DOC_MANIFEST.json >/tmp/joi_doc_manifest_09x_validate.json` | PASS — JSON parse succeeded. |
| `git diff --check` | PASS. |
| `git diff --cached --check` | PASS before staging; rerun after explicit staging is required before commit. |
| `npm run after:verify` | PASS — bilingual docs, build, and full unit gate all passed. |
| forbidden surface guard | PASS — no `src/**`, `tests/**`, `public/**`, package, lockfile, endpoint, WebSocket, contract, provider, route, or frozen-exception surface diff. |
| redline term scan | REVIEWED PASS — expected hits are docs-only redline/denylist text in this validation report and governance updates; no implementation surface changed. |
| audio/model/binary guard | PASS — no tracked or staged audio/model/binary candidate path. |

## 13. Owner 手工 review 清单 / Manual Owner Review Checklist

中文：Owner / V 可按以下高层步骤 review，不需要 roadshow restart，不需要 OPC，不需要 inference，不需要 audio generation。

English: Owner / V can review with the following high-level steps. No roadshow restart, OPC, inference, or audio generation is required.

1. 中文：确认当前 HEAD 是 `fba8465` 或更新。
   English: Confirm the current HEAD is `fba8465` or later.
2. 中文：仅在标准 dev flow 已经需要时启动本地/dev runtime。
   English: Start the local/dev runtime only if that is already part of the standard dev flow.
3. 中文：在 dev environment 中打开所需 gates，尤其是四个 runtime dry-run gates 与 `JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED=true`。
   English: Enable the required gates in the dev environment, especially the four runtime dry-run gates and `JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED=true`.
4. 中文：执行一次正常 happy-path turn。
   English: Perform one normal happy-path turn.
5. 中文：通过现有 Debug Console flow 请求或查看 `debug_snapshot`。
   English: Request or view `debug_snapshot` through the existing Debug Console flow.
6. 中文：定位 `Micro-response dry-run` card。
   English: Locate the `Micro-response dry-run` card.
7. 中文：确认 absent、disabled、sink absent、empty、records available 状态与当前 gate / sink 状态一致。
   English: Confirm absent, disabled, sink absent, empty, and records available behavior matches the current gate / sink state.
8. 中文：确认 card 与 `micro_response_sink_summary` 不显示 raw transcript、audio、path、raw records 或 message payload。
   English: Confirm the card and `micro_response_sink_summary` do not show raw transcript, audio, path, raw records, or message payloads.
9. 中文：确认没有 audio playback。
   English: Confirm no audio playback occurs.
10. 中文：确认没有 OPC / TTS call。
    English: Confirm no OPC / TTS call occurs.

## 14. 已知限制 / Known Limitations

中文：若没有 dev runtime、没有打开 gates、或没有完成 happy-path turn，卡片可能只显示 absent / disabled / sink absent / empty。这是预期安全行为，不是失败。

English: If no dev runtime is running, gates are not enabled, or no happy-path turn has completed, the card may only show absent / disabled / sink absent / empty. That is expected safe behavior, not a failure.

中文：本 WP 不提供 screenshot，也不声称浏览器视觉验收已经由 Owner 完成。Owner subjective acceptance 仍需要 Owner / V 在实际 Debug Console 中看一次卡片表现。

English: This WP does not provide a screenshot and does not claim Owner visual acceptance is complete. Owner subjective acceptance still requires Owner / V to inspect the card in the actual Debug Console once.

中文：Debug Console 已有 raw JSON developer pane 仍属于既有 debug surface。本 WP 验证的是新的 `Micro-response dry-run` card 和安全 summary namespace，不把 raw pane 改造成新的 redaction product surface。

English: The existing Debug Console raw JSON developer pane remains part of the existing debug surface. This WP validates the new `Micro-response dry-run` card and safe summary namespace; it does not convert the raw pane into a new redacted product surface.

## 15. 延后工作 / Deferred Work

中文：延后工作包括：Owner acceptance closure、actual playback / client-visible audio DEC、Unity integration、micro-response registry finalization、mixer / ducking policy、AEC / no-self-trigger runtime visualization、streaming transport、以及 Debug Console raw-pane safety hardening。

English: Deferred work includes Owner acceptance closure, an actual playback / client-visible audio DEC, Unity integration, micro-response registry finalization, mixer / ducking policy, AEC / no-self-trigger runtime visualization, streaming transport, and Debug Console raw-pane safety hardening.

## 16. 下一推荐 WP / Next Recommended WP

中文：推荐下一 WP 是 `WP-VOICE-DUPLEX-10A-MICRO-RESPONSE-PLAYBACK-CLIENT-VISIBLE-AUDIO-DEC`，前提是 Owner 接受 09X 观察链路，并明确希望进入“用户可听见”的产品边界。如果 Owner 只想先关闭可视化验收，也可以先做 `WP-VOICE-DUPLEX-09Y-MICRO-RESPONSE-DEBUG-CONSOLE-OBSERVER-OWNER-ACCEPTANCE-CLOSEOUT`。

English: The recommended next WP is `WP-VOICE-DUPLEX-10A-MICRO-RESPONSE-PLAYBACK-CLIENT-VISIBLE-AUDIO-DEC`, if the Owner accepts the 09X observability chain and explicitly wants to enter the user-audible product boundary. If the Owner only wants to close visualization acceptance first, `WP-VOICE-DUPLEX-09Y-MICRO-RESPONSE-DEBUG-CONSOLE-OBSERVER-OWNER-ACCEPTANCE-CLOSEOUT` can come first.

## 17. 红线 / Redlines

中文：本 WP 不修改 `src/**`、`tests/**`、`public/**`，不新增 endpoint，不改 WebSocket schema，不改 `ClientMessage` / `ServerMessage`，不改 `SessionRecord` / `session.payload`，不改 `DuplexOrchestrator`，不改 provider interface / `CosyVoiceTtsProvider`，不改 audio route。

English: This WP changes no `src/**`, `tests/**`, or `public/**`, adds no endpoint, changes no WebSocket schema, changes no `ClientMessage` / `ServerMessage`, changes no `SessionRecord` / `session.payload`, changes no `DuplexOrchestrator`, changes no provider interface / `CosyVoiceTtsProvider`, and changes no audio route.

中文：本 WP 不播放 audio，不生成 audio，不读取 audio binary，不调用 OPC，不访问 `/data/joi-voice-lab/**`，不执行 inference，不下载模型，不用真实语音，不用 reference audio，不触 runtime restart，不发送 roadshow signal。

English: This WP plays no audio, generates no audio, reads no audio binary, calls no OPC, accesses no `/data/joi-voice-lab/**`, runs no inference, downloads no model, uses no real speech, uses no reference audio, touches no runtime restart, and sends no roadshow signal.

中文：本 WP 不触 Walla WEM untracked report，不直接编辑 Google Drive mirror，不使用 `git add .` / `git add -A` / `git clean` / `git reset --hard` / `git checkout -- ...` / `git stash`。

English: This WP does not touch the Walla WEM untracked report, does not directly edit the Google Drive mirror, and does not use `git add .`, `git add -A`, `git clean`, `git reset --hard`, `git checkout -- ...`, or `git stash`.

## 18. 验收标准 / Acceptance Criteria

中文：验收标准是新增本文档，更新 manifest / changelog / working board，保持 docs-only diff，并让 build、targeted tests、full unit tests、bilingual checker、manifest parse、diff checks、after verify 与 forbidden guards 通过。

English: Acceptance requires adding this document, updating the manifest / changelog / working board, keeping the diff docs-only, and passing build, targeted tests, full unit tests, bilingual checker, manifest parse, diff checks, after verify, and forbidden guards.

中文：验收还要求最终 commit 推送到 `origin/main`，并且最终工作区状态只剩允许的 Walla WEM untracked report。

English: Acceptance also requires the final commit to be pushed to `origin/main`, with the final working tree showing only the allowed Walla WEM untracked report.

## 19. 参考 / References

- `Docs/115_JOI_Voice_Micro_Response_Debug_Console_Live_Snapshot_Observer_DEC_zh.md`
- `Docs/114_JOI_Voice_Micro_Response_Debug_Snapshot_Summary_Integration_Authorization_DEC_zh.md`
- `Docs/113_JOI_Voice_Micro_Response_Debug_Console_Trace_Observer_DEC_zh.md`
- `Docs/112_JOI_Voice_Micro_Response_Runtime_Live_Hook_Frozen_Exception_Authorization_DEC_zh.md`
- `Docs/111_JOI_Voice_Micro_Response_Runtime_Live_Hook_Integration_DEC_zh.md`
- `Docs/110_JOI_Voice_Micro_Response_Runtime_Live_Hook_DEC_zh.md`
- `src/orchestrator/duplexOrchestrator.ts`
- `src/voice/microResponseDebugSnapshotSinkSummarySource.ts`
- `public/debug-console-micro-response-snapshot-diagnostics-observer.js`
- `public/debug.html`
- `tests/ui/debugConsoleMicroResponseSnapshotDiagnosticsObserver.test.ts`
- `tests/voice/microResponseDebugSnapshotSummaryIntegration.test.ts`
- `tests/voice/microResponseDebugSnapshotSinkSummarySource.test.ts`
