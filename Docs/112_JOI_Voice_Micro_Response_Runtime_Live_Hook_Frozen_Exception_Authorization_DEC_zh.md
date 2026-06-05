# Doc 112 — JOI Voice Micro-response Runtime Live Hook Frozen Exception Authorization DEC / JOI 语音微回应运行时实时挂钩冻结例外授权决策

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/112_JOI_Voice_Micro_Response_Runtime_Live_Hook_Frozen_Exception_Authorization_DEC_zh.md` |
| 状态 / Status | Operational · DEC · Frozen-exception authorization · Non-frozen doc |
| WP | `WP-VOICE-DUPLEX-09R-FROZEN-EXCEPTION-LEDGER-AUTHORIZATION-DEC` |
| Baseline / Applicable Base | `787b960` |
| 日期 / Date | 2026-06-05 |
| 执行端 / Execution side | Win11 Codex -> HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | `DEC-101` · governance authorization only |
| Frozen impact | Creates one narrow frozen-exception ledger for a future implementation WP; this WP changes no runtime source. |

## 0. 一句话定义 / One-line Definition

本 DEC 只为下一轮 `09R-R2` runtime live hook implementation 准备治理授权：它创建一个窄 frozen-exception allowlist，让未来 WP 可以在严格 gate、测试与 redline 下触碰 `src/orchestrator/duplexOrchestrator.ts`；本 WP 不实现 hook。

This DEC only prepares governance authorization for the next `09R-R2` runtime live hook implementation: it creates a narrow frozen-exception allowlist so a future WP may touch `src/orchestrator/duplexOrchestrator.ts` under strict gates, tests, and redlines; this WP does not implement the hook.

## 1. 上下文 / Context

09M-N / DEC-098 已经建立 default-off 的 runtime auto opportunity coordinator。09O / DEC-099 选择先做 isolated dry-run result sink。09P 已经完成 explicit-instance in-memory result sink。09Q / DEC-100 已经完成 pure live-hook adapter/coordinator，但它明确没有接入 `DuplexOrchestrator`，也没有创建 frozen-exception ledger。

09M-N / DEC-098 established the default-off runtime auto-opportunity coordinator. 09O / DEC-099 selected the isolated dry-run result sink first. 09P completed the explicit-instance in-memory result sink. 09Q / DEC-100 completed the pure live-hook adapter/coordinator, but it explicitly did not attach to `DuplexOrchestrator` and did not create a frozen-exception ledger.

上一轮 `WP-VOICE-DUPLEX-09R-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-FROZEN-PATH-IMPLEMENT` 正确 HARD STOP，因为 DEC-100 只授权 adapter/coordinator，真正 runtime hook 仍需要 frozen-exception ledger、明确 hook point、retention / cleanup policy 与 behavior-preservation tests。

The previous `WP-VOICE-DUPLEX-09R-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-FROZEN-PATH-IMPLEMENT` correctly HARD STOPPED because DEC-100 authorized only the adapter/coordinator. A real runtime hook still requires a frozen-exception ledger, a precise hook point, a retention / cleanup policy, and behavior-preservation tests.

## 2. 问题 / Problem

`src/orchestrator/duplexOrchestrator.ts` 位于 repo frozen patterns 内，并且靠近 `SessionRecord`、`debug_snapshot`、event envelope、`tts_chunk`、playback state、pause-fill/backchannel 与 WebSocket lifecycle。即使未来 hook 默认关闭且只做 dry-run，也不能在没有 explicit ledger 的情况下修改该文件。

`src/orchestrator/duplexOrchestrator.ts` is inside the repo frozen patterns and sits next to `SessionRecord`, `debug_snapshot`, event envelopes, `tts_chunk`, playback state, pause-fill/backchannel behavior, and the WebSocket lifecycle. Even if the future hook is default-off and dry-run-only, that file must not be modified without an explicit ledger.

当前缺口不是代码能力，而是治理授权。09Q 已经证明 adapter、gate chain 与 sink 可以在 `src/voice/**` 内安全组合；下一步要证明的是：是否允许一个后续 WP 把这个 adapter 以最小方式挂入 orchestrator lifecycle，并且在 gates off 时保持 byte-equivalent 行为。

The current gap is governance authorization, not code capability. 09Q has already proven that the adapter, gate chain, and sink can be safely composed inside `src/voice/**`; the next proof is whether a later WP may attach that adapter minimally to the orchestrator lifecycle while preserving byte-equivalent behavior when gates are off.

## 3. 冻结例外机制 / Frozen Exception Mechanism

`bash scripts/joi-after-action-gate.sh verify` 默认会拒绝任何 modified frozen path。例外只在调用方显式设置 `JOI_FROZEN_EXCEPTION=<ID>` 时激活，并且 `scripts/gate/frozen-exceptions/<ID>.txt` 必须存在；该文件每个非注释行都是精确路径，不能使用 wildcard、目录前缀或 broad glob。

`bash scripts/joi-after-action-gate.sh verify` rejects any modified frozen path by default. An exception activates only when the caller explicitly sets `JOI_FROZEN_EXCEPTION=<ID>`, and `scripts/gate/frozen-exceptions/<ID>.txt` must exist; each non-comment line in that file is an exact path, with no wildcard, directory prefix, or broad glob.

该机制还把 `src/types.ts` 与 `src/providers/interfaces.ts` 定为永久冻结：它们不能进入任何 allowlist。已有 active examples 包括 `DEC-052_GAP-08_PATH_A`、`DEC-072_GAP-02_SINGLE_STREAMSPEAK_PER_TURN`、`DEC-073_GAP-02_TTS_THROW_CLEANUP` 与 `DEC-092_RUNTIME_DEBUG_SNAPSHOT_EXTENSION_SURFACE`。

The mechanism also permanently freezes `src/types.ts` and `src/providers/interfaces.ts`: they must never appear in any allowlist. Existing active examples include `DEC-052_GAP-08_PATH_A`, `DEC-072_GAP-02_SINGLE_STREAMSPEAK_PER_TURN`, `DEC-073_GAP-02_TTS_THROW_CLEANUP`, and `DEC-092_RUNTIME_DEBUG_SNAPSHOT_EXTENSION_SURFACE`.

## 4. 选项 / Options

Option A — No frozen exception。保持 09Q adapter-only 状态，不创建 ledger，不允许 runtime hook 触碰 frozen path，直到出现新的 non-frozen hook point。该方案最安全，但会阻塞当前 micro-response runtime dry-run line。

Option A — No frozen exception. Keep the 09Q adapter-only state, create no ledger, and do not allow the runtime hook to touch a frozen path until a new non-frozen hook point exists. This is safest, but it blocks the current micro-response runtime dry-run line.

Option B — Authorize a narrow frozen exception ledger for 09R-R2。创建一个精确 allowlist，仅授权未来 implementation WP 在默认关闭、dry-run-only、内部 sink-only 的边界下最小修改 `src/orchestrator/duplexOrchestrator.ts`，并要求配套测试与 gate validation。本 WP 仍不实现 hook。

Option B — Authorize a narrow frozen exception ledger for 09R-R2. Create an exact allowlist that authorizes only a future implementation WP to minimally modify `src/orchestrator/duplexOrchestrator.ts` under default-off, dry-run-only, internal sink-only boundaries, with required tests and gate validation. This WP still does not implement the hook.

Option C — Authorize broad orchestrator refactor。一次性重构 orchestrator 或扩展 broader runtime surfaces 会引入不必要风险，并可能把 micro-response dry-run 议题混入 playback、debug、client 和 provider contracts。该选项拒绝。

Option C — Authorize broad orchestrator refactor. Refactoring the orchestrator or broadening runtime surfaces would introduce unnecessary risk and could mix the micro-response dry-run topic with playback, debug, client, and provider contracts. This option is rejected.

Option D — Immediate runtime hook without ledger。直接修改 frozen path 而不创建 allowlist 会违反 gate 机制，也违反上一轮 HARD STOP 结论。该选项必须拒绝。

Option D — Immediate runtime hook without ledger. Directly modifying the frozen path without an allowlist violates the gate mechanism and the previous HARD STOP finding. This option must be rejected.

## 5. 决策 / Decision

本 DEC 选择 **Option B — Authorize a narrow frozen exception ledger for 09R-R2**。仓库机制清晰支持 DEC-specific exact-path ledger，Owner kickoff 已限定本 WP 为 DEC + frozen exception ledger authorization only，因此可以创建一个窄 allowlist。

This DEC selects **Option B — Authorize a narrow frozen exception ledger for 09R-R2**. The repository mechanism clearly supports DEC-specific exact-path ledgers, and the Owner kickoff scopes this WP as DEC plus frozen exception ledger authorization only, so a narrow allowlist may be created.

新例外 ID 为 `DEC-101_09R_MICRO_RESPONSE_RUNTIME_LIVE_HOOK`。未来实现 WP 必须使用 `JOI_FROZEN_EXCEPTION=DEC-101_09R_MICRO_RESPONSE_RUNTIME_LIVE_HOOK` 运行 gate；如果未设置该 env var，任何 `src/orchestrator/duplexOrchestrator.ts` 修改仍应被 gate 拒绝。

The new exception ID is `DEC-101_09R_MICRO_RESPONSE_RUNTIME_LIVE_HOOK`. The future implementation WP must run the gate with `JOI_FROZEN_EXCEPTION=DEC-101_09R_MICRO_RESPONSE_RUNTIME_LIVE_HOOK`; without that env var, any modification to `src/orchestrator/duplexOrchestrator.ts` should still be rejected by the gate.

## 6. 未来允许文件 / Future Allowed Files

本 ledger 的 frozen allowlist 只包含 `src/orchestrator/duplexOrchestrator.ts`。这是未来 09R-R2 唯一被 frozen exception bypass 的 runtime 文件；它只允许新增最小默认关闭 dry-run live hook 调用点与必要 cleanup/retention holder，不允许广泛重构。

The frozen allowlist in this ledger contains only `src/orchestrator/duplexOrchestrator.ts`. This is the only runtime file that the future 09R-R2 frozen exception bypasses; it permits only the smallest default-off dry-run live hook call point plus necessary cleanup/retention holder, not a broad refactor.

未来 09R-R2 implementation WP 可在非冻结范围内新增或修改聚焦测试，例如 `tests/voice/microResponseRuntimeLiveHookOrchestratorIntegration.test.ts` 或 repo-native orchestrator integration test。`CHANGELOG.md` 与 `WORKING_ON.md` 可按常规治理更新；若实现需要新的 DEC doc 或 MTR，应由该 WP 明确授权。

The future 09R-R2 implementation WP may add or modify focused tests in non-frozen scope, such as `tests/voice/microResponseRuntimeLiveHookOrchestratorIntegration.test.ts` or a repo-native orchestrator integration test. `CHANGELOG.md` and `WORKING_ON.md` may be updated through normal governance; any new DEC doc or MTR must be explicitly authorized by that WP.

## 7. 必须保持禁止 / Must Remain Forbidden

未来 09R-R2 不得修改 endpoint、route、WebSocket schema、`ClientMessage`、`ServerMessage`、`src/types.ts`、`src/providers/interfaces.ts`、provider interface、`CosyVoiceTtsProvider`、artifact route、Debug Console UI、`public/**`、Unity-facing code、OPC scripts、`/data/joi-voice-lab/**`、`package.json` 或 `package-lock.json`。

Future 09R-R2 must not modify endpoints, routes, WebSocket schema, `ClientMessage`, `ServerMessage`, `src/types.ts`, `src/providers/interfaces.ts`, provider interfaces, `CosyVoiceTtsProvider`, the artifact route, Debug Console UI, `public/**`, Unity-facing code, OPC scripts, `/data/joi-voice-lab/**`, `package.json`, or `package-lock.json`.

未来 09R-R2 不得引入 playback、audio output、TTS inference、OPC access、CosyVoice invocation、real speech、reference audio、`prompt_wav`、voice clone/adaptation/fine-tune、raw transcript storage、raw audio storage、client-visible micro-response event 或 debug snapshot-triggered scheduler execution。

Future 09R-R2 must not introduce playback, audio output, TTS inference, OPC access, CosyVoice invocation, real speech, reference audio, `prompt_wav`, voice clone/adaptation/fine-tune, raw transcript storage, raw audio storage, client-visible micro-response events, or debug snapshot-triggered scheduler execution.

## 8. 暂定 hook 边界 / Tentative Hook Boundary

未来 hook point 暂定为 assistant-turn lifecycle 中的一个内部位置：在已有 session / turn / playback / safety state 可读、但不处于 debug snapshot request path、client send path、provider interface path 或 audio emission path 的位置，构造 redaction-safe summary 并调用 09Q coordinator。

The tentative future hook point is an internal point in the assistant-turn lifecycle: a place where session / turn / playback / safety state is readable, but not in the debug snapshot request path, client send path, provider interface path, or audio emission path, so it can build a redaction-safe summary and call the 09Q coordinator.

推荐 R2 优先评估 happy-path turn completion 后、`sendDebugSnapshot(...)` 之前或相邻的 internal lifecycle seam，但实际位置必须由 R2 的 tests 证明。任何把 scheduler 绑定到 `getSnapshot(...)` / `sendDebugSnapshot(...)` 的做法都不被授权。

R2 should preferably evaluate an internal lifecycle seam after happy-path turn completion and before or near `sendDebugSnapshot(...)`, but the actual position must be proven by R2 tests. Any approach that binds scheduler execution to `getSnapshot(...)` / `sendDebugSnapshot(...)` is not authorized.

## 9. 必须证明 / Required Proof Before Acceptance

未来 implementation 必须证明 gates off 时行为 byte-equivalent：不调用 09M-N、不写 sink、不写 metrics、不改变 session payload、不改变 debug snapshot payload、不发送 client event、不改变 playback state、不改变 turn_finished / tts_chunk / event envelope 顺序。

The future implementation must prove byte-equivalent behavior when gates are off: no 09M-N call, no sink write, no metrics write, no session payload change, no debug snapshot payload change, no client event, no playback-state change, and no change to `turn_finished` / `tts_chunk` / event envelope ordering.

未来 implementation 必须证明 gates on 时仍是 dry-run-only：只写 09P explicit in-memory sink 的 sanitized metadata，不播放音频、不发 WebSocket message、不改 Debug Console UI、不把 result 暴露给 `debug_snapshot.payload.session` 或 client-visible payload。

The future implementation must prove that gates-on behavior remains dry-run-only: it may write only sanitized metadata into the explicit 09P in-memory sink, with no audio playback, no WebSocket message, no Debug Console UI change, and no exposure through `debug_snapshot.payload.session` or any client-visible payload.

## 10. Env var 与 gate chain / Env Var and Gate Chain

未来 implementation 的 frozen gate env var 是 `JOI_FROZEN_EXCEPTION=DEC-101_09R_MICRO_RESPONSE_RUNTIME_LIVE_HOOK`。这个 env var 只让 after-action gate 在精确 allowlist 范围内接受 frozen-path diff；它不启用 runtime behavior。

The future implementation frozen-gate env var is `JOI_FROZEN_EXCEPTION=DEC-101_09R_MICRO_RESPONSE_RUNTIME_LIVE_HOOK`. This env var only lets the after-action gate accept frozen-path diffs within the exact allowlist; it does not enable runtime behavior.

未来 runtime dry-run attempt 仍必须同时满足 `JOI_MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENABLED=true`、`JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENABLED=true`、explicit enabled sink、`JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true` 与 `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED=true`。metrics gate 仍只是 optional record-only permission。

A future runtime dry-run attempt must still satisfy `JOI_MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENABLED=true`, `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENABLED=true`, an explicit enabled sink, `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true`, and `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED=true`. The metrics gate remains only optional record-only permission.

## 11. 客户端可见性 / Client Visibility

未来 R2 不得让 micro-response dry-run result 成为 client-visible behavior。它不得新增 `ServerMessage` / `ClientMessage` variant，不得复用现有 message 夹带 dry-run result，不得新增 endpoint，不得把 dry-run result 塞进 `debug_snapshot` 的 session payload 或 diagnostics payload。

Future R2 must not make micro-response dry-run results client-visible. It must not add a `ServerMessage` / `ClientMessage` variant, smuggle dry-run results through an existing message, add an endpoint, or place dry-run results into the `debug_snapshot` session payload or diagnostics payload.

未来若需要 Debug Console observer、runtime summary attachment、client-visible micro-response playback、mixer/ducking 或 AEC/no-self-trigger execution，必须走独立 DEC 与 Owner kickoff。本 DEC 不预授权这些路线。

If a future Debug Console observer, runtime summary attachment, client-visible micro-response playback, mixer/ducking, or AEC/no-self-trigger execution is needed, it must go through a separate DEC and Owner kickoff. This DEC pre-authorizes none of those routes.

## 12. Mandatory Tests / 强制测试

未来 09R-R2 必须覆盖：gate-off byte-equivalence、literal-`\"true\"` gate behavior、missing sink no-op、disabled sink no-op、invalid safe-summary no-op、debug snapshot request does not execute scheduler、no client messages emitted、no playback/audio side effect、sink retention cleanup on session cleanup, and no raw transcript/audio/path payload entering sink。

Future 09R-R2 must cover gate-off byte equivalence, literal-`\"true\"` gate behavior, missing-sink no-op, disabled-sink no-op, invalid safe-summary no-op, debug snapshot requests not executing the scheduler, no client messages emitted, no playback/audio side effect, sink retention cleanup on session cleanup, and no raw transcript/audio/path payload entering the sink.

未来 09R-R2 还必须覆盖 existing orchestrator behavior-preservation tests：happy path、failure path、interrupt path 或 repo-native minimal subset。若某个 path 无法在 scope 内可靠证明，R2 必须 HARD STOP 或缩小 hook point。

Future 09R-R2 must also cover existing orchestrator behavior-preservation tests: happy path, failure path, interrupt path, or a repo-native minimal subset. If any path cannot be proven reliably within scope, R2 must HARD STOP or narrow the hook point.

## 13. Validation Commands / 验证命令

未来 R2 至少必须运行 targeted hook tests、relevant orchestrator regression tests、`npm run docs:check-bilingual`、`python3 -m json.tool Docs/DOC_MANIFEST.json`、`git diff --check`、`git diff --cached --check`、`JOI_FROZEN_EXCEPTION=DEC-101_09R_MICRO_RESPONSE_RUNTIME_LIVE_HOOK npm run after:verify`、forbidden surface guards、redline term scan 与 audio/model/binary guard。

Future R2 must run at least targeted hook tests, relevant orchestrator regression tests, `npm run docs:check-bilingual`, `python3 -m json.tool Docs/DOC_MANIFEST.json`, `git diff --check`, `git diff --cached --check`, `JOI_FROZEN_EXCEPTION=DEC-101_09R_MICRO_RESPONSE_RUNTIME_LIVE_HOOK npm run after:verify`, forbidden surface guards, redline-term scans, and audio/model/binary guards.

若 R2 修改了 runtime behavior 或 orchestrator file，`npm run build` 与 full unit tests 也必须运行；任何 failure 都不能用本 DEC 豁免。若 failure 与 Walla WEM 未跟踪报告无关，必须修复或 HARD STOP。

If R2 modifies runtime behavior or the orchestrator file, `npm run build` and full unit tests must also run; this DEC does not waive any failure. If a failure is unrelated to the Walla WEM untracked report, R2 must fix it or HARD STOP.

## 14. Rollback and HARD STOP / 回滚与硬停

如果未来 R2 发现 hook 需要修改 `src/types.ts`、`src/providers/interfaces.ts`、endpoint、WebSocket schema、provider interface、`CosyVoiceTtsProvider`、artifact route、`public/**`、`package.json`、`package-lock.json` 或 OPC path，则必须 HARD STOP，并回到 DEC 重新授权。

If future R2 finds that the hook requires modifying `src/types.ts`, `src/providers/interfaces.ts`, endpoints, WebSocket schema, provider interfaces, `CosyVoiceTtsProvider`, the artifact route, `public/**`, `package.json`, `package-lock.json`, or OPC paths, it must HARD STOP and return to DEC authorization.

如果 future R2 无法证明 gate-off byte-equivalence、无法阻止 debug/client/session exposure、无法实现 cleanup/retention、或 after-action gate 需要 broad allowlist，必须 HARD STOP。rollback 应只撤销 R2 的 implementation commit；本 DEC 与 ledger 可保留为 rejected-attempt 证据，除非 Owner 要求归档或删除 ledger。

If future R2 cannot prove gate-off byte equivalence, cannot prevent debug/client/session exposure, cannot implement cleanup/retention, or needs a broad allowlist for the after-action gate, it must HARD STOP. Rollback should revert only the R2 implementation commit; this DEC and ledger may remain as rejected-attempt evidence unless the Owner requests ledger archival or deletion.

## 15. Redlines / 红线

本 WP 不修改 `src/**`、`tests/**`、`public/**`、endpoint、route、WebSocket schema、`ServerMessage`、`ClientMessage`、provider interface、`CosyVoiceTtsProvider`、artifact route、Debug Console UI、Unity-facing code、OPC scripts、`/data/joi-voice-lab/**`、`package.json` 或 `package-lock.json`。

This WP changes no `src/**`, `tests/**`, `public/**`, endpoints, routes, WebSocket schema, `ServerMessage`, `ClientMessage`, provider interfaces, `CosyVoiceTtsProvider`, artifact route, Debug Console UI, Unity-facing code, OPC scripts, `/data/joi-voice-lab/**`, `package.json`, or `package-lock.json`.

本 WP 不实现 runtime hook，不重启 HIMO 8891，不触 OPC，不执行 inference，不读/写/生成 audio，不使用 real speech、reference audio 或 `prompt_wav`，不做 voice clone/adaptation/fine-tune，不触 Walla WEM，不直接编辑 Google Drive mirror。

This WP implements no runtime hook, restarts no HIMO 8891 runtime, touches no OPC, performs no inference, reads/writes/generates no audio, uses no real speech, reference audio, or `prompt_wav`, performs no voice clone/adaptation/fine-tune, touches no Walla WEM, and does not directly edit the Google Drive mirror.

## 16. Acceptance Criteria / 完成标准

本 WP 完成标准是：新增本 DEC 文档，追加 `DECISION_LOG.md` 中的 `DEC-101`，更新 `Docs/DOC_MANIFEST.json`、`CHANGELOG.md` 与 `WORKING_ON.md`，创建窄 frozen-exception ledger，并通过 docs bilingual check、manifest parse、diff checks、after:verify 与 forbidden-surface guards。

This WP is complete when this DEC document is added, `DEC-101` is appended to `DECISION_LOG.md`, `Docs/DOC_MANIFEST.json`, `CHANGELOG.md`, and `WORKING_ON.md` are updated, a narrow frozen-exception ledger is created, and docs bilingual check, manifest parse, diff checks, after:verify, and forbidden-surface guards pass.

本 WP 的完成不等于 runtime hook 已经实现。它只解锁下一轮 `WP-VOICE-DUPLEX-09R-R2-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-FROZEN-PATH-IMPLEMENT` 在严格 allowlist 与 gate 下尝试实现。

Completion of this WP does not mean the runtime hook is implemented. It only unlocks the next `WP-VOICE-DUPLEX-09R-R2-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-FROZEN-PATH-IMPLEMENT` to attempt implementation under the strict allowlist and gate.

## 17. Next WP / 后续 WP

推荐下一步是 `WP-VOICE-DUPLEX-09R-R2-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-FROZEN-PATH-IMPLEMENT`。该 WP 必须从本 DEC 与 ledger 出发，使用 `JOI_FROZEN_EXCEPTION=DEC-101_09R_MICRO_RESPONSE_RUNTIME_LIVE_HOOK`，并只实现 default-off、dry-run-only、internal sink-only live hook。

The recommended next step is `WP-VOICE-DUPLEX-09R-R2-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-FROZEN-PATH-IMPLEMENT`. That WP must start from this DEC and ledger, use `JOI_FROZEN_EXCEPTION=DEC-101_09R_MICRO_RESPONSE_RUNTIME_LIVE_HOOK`, and implement only a default-off, dry-run-only, internal sink-only live hook.

## 18. References / 参考

本 DEC 参考 `Docs/109_JOI_Voice_Micro_Response_Runtime_Auto_Opportunity_Wiring_DEC_zh.md`、`Docs/110_JOI_Voice_Micro_Response_Runtime_Live_Hook_DEC_zh.md`、`Docs/111_JOI_Voice_Micro_Response_Runtime_Live_Hook_Integration_DEC_zh.md`、`scripts/joi-after-action-gate.sh` 与现有 `scripts/gate/frozen-exceptions/**` allowlist precedent。

This DEC references `Docs/109_JOI_Voice_Micro_Response_Runtime_Auto_Opportunity_Wiring_DEC_zh.md`, `Docs/110_JOI_Voice_Micro_Response_Runtime_Live_Hook_DEC_zh.md`, `Docs/111_JOI_Voice_Micro_Response_Runtime_Live_Hook_Integration_DEC_zh.md`, `scripts/joi-after-action-gate.sh`, and the existing `scripts/gate/frozen-exceptions/**` allowlist precedents.
