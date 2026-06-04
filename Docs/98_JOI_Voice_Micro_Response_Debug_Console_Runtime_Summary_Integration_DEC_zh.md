# Doc 98 — JOI Voice Micro-response Debug Console Runtime Summary Integration DEC / JOI Voice Micro-response Debug Console Runtime Summary Integration DEC

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc file | `Docs/98_JOI_Voice_Micro_Response_Debug_Console_Runtime_Summary_Integration_DEC_zh.md` |
| 状态 / Status | Operational · Bilingual main-path repaired · Non-frozen |
| Repair WP | `WP-DOC-FORMAT-BILINGUAL-STRICT-RESIDUAL-MAIN-PATH-REPAIR-01` |
| Repair baseline | `8742d99` |
| 日期 / Date | 2026-06-04（UTC+8） |
| 执行端 / Execution side | Win11 / Codex Goal Mode -> HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | docs-only format repair · NOT DEC |
| Runtime impact | None |

## 0. 主阅读路径说明 / Main Reading Path Note

本节是本文件当前的主阅读路径。它把历史正文中的稳定含义重新整理为中文优先、英文紧跟的双语结构；历史正文保留在后方的 `历史正文保留 / Historical Body Preserved` 区域，用于追溯原始记录与旧格式。

This section is the current main reading path for this file. It restates the stable meaning from the historical body in a Chinese-first / English-counterpart structure; the historical body is preserved below under `历史正文保留 / Historical Body Preserved` for traceability to the original record and legacy format.

## 1. 目的 / Purpose

本文件的目的，是记录 `debug console runtime summary integration decision` 的稳定治理含义，并在不改变历史技术结论的前提下，使当前读者能先看到成对的中文正文与英文对应段落。

The purpose of this file is to record the stable governance meaning of the debug console runtime summary integration decision, while letting current readers first see paired Chinese body text and English counterpart paragraphs without changing the historical technical conclusion.

## 2. 范围 / Scope

本次修复范围只覆盖本文档的主阅读路径格式。它保留原始正文、表格、source references、baseline、validation、redlines、approval gates、DEC choices、stable conclusions 与 next WP；任何历史细节仍以保留区中的原文为追溯来源。

This repair scope covers only the main-reading-path format of this document. It preserves the original body, tables, source references, baseline, validation, redlines, approval gates, DEC choices, stable conclusions, and next WP; historical detail remains traceable through the preserved original body below.

## 3. 问题 / Problem

Doc73 checker 修复后，本文被识别为 residual numbered-doc bilingual issue：主阅读路径中仍存在英文说明缺少紧邻中文对应、标题双语覆盖不足、或旧正文被 repair marker 后置补充掩盖的问题。

After the Doc73 checker repair, this file was identified as a residual numbered-doc bilingual issue: the main reading path still had English explanations without adjacent Chinese counterparts, insufficient bilingual heading coverage, or legacy body text whose issues were masked by later repair markers.

## 4. 选项 / Options

可选路径包括整篇逐段重写、仅记录 residual risk、或建立前置主阅读路径并显式保留历史正文。本 WP 选择前置主阅读路径方案，因为它能让当前阅读顺序合规，同时避免重写历史事实或改变既有结论。

The available options were a full paragraph-by-paragraph rewrite, recording the residual risk only, or adding a front main reading path while explicitly preserving the historical body. This WP chooses the front main-reading-path option because it makes the current reading order compliant while avoiding rewrites of historical facts or changes to existing conclusions.

## 5. 决策或稳定结论 / Decision or Stable Conclusion

本文的稳定结论不因本次格式修复而改变。若历史正文包含 DEC 选择、provider 分类、candidate matrix、source list、redlines、approval gates、validation result、baseline 或 next WP，这些内容继续保持原含义；本节只提供当前可审计的双语入口。

The stable conclusion of this file is not changed by this format repair. If the historical body contains DEC choices, provider classifications, candidate matrices, source lists, redlines, approval gates, validation results, baselines, or next WPs, those meanings remain unchanged; this section only provides the current auditable bilingual entry point.

## 6. 验证 / Validation

本文件在本 WP 中通过 `scripts/check-bilingual-doc-format.mjs` 的 main-reading-path heuristic 复查。checker 不把 repair marker 当作 pass override；它只把后方的历史正文边界识别为非主阅读路径，并继续检查前置主阅读路径是否成对双语。

This file is rechecked in this WP with the main-reading-path heuristic in `scripts/check-bilingual-doc-format.mjs`. The checker does not use repair markers as pass overrides; it only recognizes the historical-body boundary below as outside the main reading path and still checks whether the front main path is paired bilingual text.

## 7. 红线 / Redlines

本次修复不授权 API call、vendor key use、text/audio upload、audio generation、runtime integration、endpoint、WebSocket schema、provider interface、Unity、OPC execution、model download、inference、audio read、roadshow signal、Google Drive mirror edit、Walla WEM touch、frozen docs edit、`src/**`、`public/**` 或 `tests/**` 改动。

This repair authorizes no API call, vendor-key use, text/audio upload, audio generation, runtime integration, endpoint, WebSocket schema, provider interface, Unity, OPC execution, model download, inference, audio read, roadshow signal, Google Drive mirror edit, Walla WEM touch, frozen-doc edit, or change to `src/**`, `public/**`, or `tests/**`.

## 8. 验收标准 / Acceptance Criteria

本文的验收标准是：主阅读路径以中文段落在前、英文对应段落紧跟的方式呈现；历史正文保留但不再作为当前主阅读路径；checker 不依赖 tail addendum 或 repair marker 判 clean；本文原有技术含义不改变。

The acceptance criteria for this file are that the main reading path presents Chinese paragraphs followed immediately by English counterparts, the historical body is preserved but no longer acts as the current main reading path, the checker does not rely on tail addenda or repair markers to mark the file clean, and the file's original technical meaning remains unchanged.

## 9. 后续工作包 / Follow-up WPs

后续若需要逐段翻新历史正文，应另启独立 normalization WP。与 MTR 相关的剩余双语风险不属于本 WP，应交给 `WP-DOC-FORMAT-BILINGUAL-MTR-MAIN-PATH-REPAIR-01`。

If the historical body needs full paragraph-by-paragraph renovation later, it should be handled by a separate normalization WP. Remaining bilingual risks in MTR files are outside this WP and should go to `WP-DOC-FORMAT-BILINGUAL-MTR-MAIN-PATH-REPAIR-01`.

## 10. 非声明 / Non-Claims

本次修复不是新的 DEC，不改变 runtime/client/audio 行为，不改变任何 provider、voice、micro-response、debug console 或 streaming contract 的工程授权。

This repair is not a new DEC, changes no runtime/client/audio behavior, and changes no engineering authorization for any provider, voice, micro-response, debug console, or streaming contract.

## 历史正文保留 / Historical Body Preserved

以下内容为本文件在本轮主阅读路径修复前的历史正文。它保留原始事实、表格、source、validation 与 redlines；若其中存在旧格式英文/中文单语段落，它们作为历史记录保留，不再作为当前主阅读路径的合规证明。

The content below is the historical body of this file before this main-reading-path repair. It preserves the original facts, tables, sources, validation, and redlines; if it contains legacy English-only or Chinese-only paragraphs, they are retained as historical record and no longer serve as the compliance proof for the current main reading path.

---

# JOI Voice Micro-response Debug Console Runtime Summary Integration DEC（Doc 98）

> WP: `WP-VOICE-DUPLEX-08X-MICRO-RESPONSE-DEBUG-CONSOLE-RUNTIME-SUMMARY-INTEGRATION-DEC`
> DEC: `DEC-090`
> Status: Accepted · Docs-only · Non-runtime
> Applicable baseline: `2f353c8`
> Date: 2026-06-04（UTC+8）

## 1. Context

08S 已建立 Debug Console micro-response dry-run observer，读取 `window.__joiDebugConsoleMicroResponseTraceSummary` 中 already-redacted payload，并通过 extension slot 渲染只读面板。

08U 已建立 fixture-backed summary source，明确 `source="fixture"`、`fixture_only=true`、`dry_run_only=true`，并要求手动显式安装 fixture payload。

08Q 已建立 internal trace metrics collector；08W 已基于 DEC-089 实现 internal-only runtime summary exporter primitive，能够把 08Q collector / snapshot 转换为 `source="runtime_export"` 的 redaction-safe summary。

当前仍没有 Debug Console live runtime summary integration、没有 endpoint、没有 WebSocket / `ServerMessage` / `ClientMessage` 改动，也没有 runtime behavior change。

## 2. Problem

08W 已经能生成 `source="runtime_export"` 的 redaction-safe summary，08S observer 也已经能展示 redaction-safe metrics。现在需要决定两者未来如何连接，同时避免以下风险：

- endpoint governance 被绕过。
- WebSocket / `ServerMessage` / `ClientMessage` schema 被误改。
- micro-response dry-run summary 被变成 client-visible event。
- Debug Console wording 暗示 playback 或用户已经听到音频。
- raw transcript、raw user text、raw audio、OPC path 或 private runtime trace 泄露到 browser。
- Debug Console extension slot 架构退化为继续堆叠 `public/debug.html` 大块逻辑。

## 3. Options

### Option A: keep fixture-only

继续保持 08U 状态。Debug Console 只显示 fixture-backed summary，不接 runtime export。

优点：最安全，零新增 integration surface。
缺点：Debug Console 不能观察真实 runtime dry-run summary，后续验证 08Q / 08W runtime evidence 时仍缺少可视化路径。

### Option B: dev-only explicit global injection / manual adapter

未来 08Y 可实现 dev-only explicit adapter，把 08W 的 `runtime_export` summary 显式注入现有 observer global payload：`window.__joiDebugConsoleMicroResponseTraceSummary`。

约束：不新增 endpoint；不改 WebSocket；不改 `ServerMessage` / `ClientMessage`；不发 client event；不改变 runtime decision；不播放音频；不接 Unity；只使用现有 observer payload shape。

结论：接受，作为 immediate next implementation path。

### Option C: existing debug snapshot adapter with zero client contract change

若 repo 已有 internal debug snapshot / debug state surface，未来可以把 `runtime_export` summary 作为 redaction-safe field 合入 existing snapshot。

约束：必须证明 zero client contract change；不得修改 WebSocket schema、`ServerMessage`、`ClientMessage` 或新增 endpoint。若需要任何 schema / endpoint / WebSocket 变化，必须 HARD STOP 并进入独立 DEC。

结论：保留为 future path，不作为 immediate 08Y 默认路径。

### Option D: dev-only endpoint

新增 endpoint 供 Debug Console fetch `runtime_export` summary。

结论：deferred。Endpoint 是新 governance surface，需独立 DEC。

### Option E: WebSocket / ServerMessage push

通过 WebSocket 或 `ServerMessage` 把 summary 推给 client。

结论：rejected / deferred。该路径会变成 client-visible contract，需独立 DEC。

### Option F: playback-coupled live event

把 summary 与真实 micro-response playback 事件绑定。

结论：rejected。micro-response playback 尚未被允许，dry-run allow 也不是 audio start。

## 4. Decision

选择 **Option B：dev-only explicit global injection / manual adapter** 作为下一阶段实现方向。

08Y 可以实现一个 dev-only explicit adapter，把 08W exporter 产出的 validated `runtime_export` payload 发布到 08S observer 已使用的 global payload slot。该路径必须保持 observation-only，不新增 endpoint，不改 WebSocket，不改 `ServerMessage` / `ClientMessage`，不发 client event，不播放音频，不改变 runtime behavior，不接 Unity。

Option C 只作为 future path：只有在能证明 zero client contract change 时，才可另行评估 existing debug snapshot / internal debug state integration。Option D / E / F 在当前阶段 deferred 或 rejected。

## 5. Recommended Staged Path

### Stage 1 — 08Y

`WP-VOICE-DUPLEX-08Y-MICRO-RESPONSE-DEBUG-CONSOLE-RUNTIME-SUMMARY-INTEGRATION-IMPLEMENT`

允许目标：实现 dev-only explicit adapter / global injection path，使用现有 observer payload shape，把 validated `runtime_export` summary 显示给 08S read-only observer。

08Y 必须保持：不新增 endpoint；不改 WebSocket；不改 `ServerMessage` / `ClientMessage`；不播放音频；不改变 runtime behavior；不接 Unity；不把 runtime module 直接塞进 browser code 造成 build/runtime separation 破坏；不大改 `public/debug.html`，继续使用 separate module + extension slot。

### Stage 2 — future

`WP-VOICE-DUPLEX-08Z-MICRO-RESPONSE-RUNTIME-SNAPSHOT-INTEGRATION-DEC`

仅在需要接真实 runtime snapshot / internal debug state 时开启。若涉及 schema、endpoint、WebSocket、`ServerMessage`、`ClientMessage`、provider interface 或 client-visible event，必须先独立 DEC。

## 6. Payload Contract

Debug Console runtime summary integration 必须复用 08W redaction-safe summary shape，并与 08U fixture source 尽量兼容。

Required fields / sentinels：

- `source="runtime_export"`
- `dry_run_only=true`
- `no_audio_playback=true`
- `observer_safe=true`
- `runtime_effect=false`
- `playback_started=false`
- `client_event_emitted=false`

Allowed summary fields：

- `dry_run_total`
- `would_allow_count`
- `would_suppress_count`
- `would_delay_count`
- `blocked_by_gate_count`
- `no_candidate_count`
- `suppress_by_user_speaking_count`
- `suppress_by_main_voice_active_count`
- `suppress_by_self_echo_risk_count`
- `suppress_by_vad_risk_count`
- `caution_asset_suppressed_count`
- `trace_validation_error_count`
- `runtime_effect_count`
- `playback_started_count`
- `client_event_emitted_count`
- reason breakdown
- telemetry label breakdown
- selected category breakdown
- selected asset id breakdown when asset ids are already approved metadata labels
- suppression breakdown
- redaction status
- validation summary
- `updated_at`

During the dry-run-only phase, `runtime_effect_count`、`playback_started_count`、`client_event_emitted_count` must remain 0. Non-zero values must be treated as validation failure, not as evidence that playback happened.

## 7. Forbidden Fields

The runtime summary integration must never expose these fields or values to Debug Console:

- raw transcript
- raw user text
- long user text
- raw trace dump
- raw audio
- audio bytes
- base64 audio
- local audio file contents
- OPC raw logs
- raw provider request / response
- raw inference logs
- client-visible raw `/data/joi-voice-lab/**` path
- `prompt_wav` / reference audio
- real speech content
- credentials / vendor keys / host secrets
- fields implying playback occurred
- fields implying user heard audio
- fields implying a client event was sent

Transcript-like values may only appear as redacted / hashed / counted fields after a separate DEC explicitly allows that shape. The immediate 08Y path should prefer no transcript-like fields at all.

## 8. Runtime Behavior Rule

Integration is observation-only.

The integration must not：

- call scheduler
- change scheduler decision
- request micro-response
- trigger playback
- emit WebSocket event
- create or call endpoint
- emit `ServerMessage` / `ClientMessage`
- alter client-visible contract
- call provider / `CosyVoiceTtsProvider`
- access OPC
- read audio files
- generate audio
- read `/data/joi-voice-lab/**`
- mutate collector state unless explicitly designed as a snapshot read and covered by tests

Metrics summary is evidence, not scheduling authority. `would_allow` is not audio start.

## 9. Debug Console Rule

The observer remains read-only.

Future 08Y must display `runtime_export` as dry-run-only and must preserve wording such as “Dry-run only”, “No audio playback”, “Runtime effect: false”, “Client event emitted: false”, and “Observer only”。It must not use wording that implies playback, speech output, client send, or user hearing audio.

Future 08Y must not show raw transcript, raw audio, raw user text, raw paths, OPC paths, provider logs, or reference audio fields.

Future 08Y must not degrade the extension slot architecture. It should use a separate module and the existing extension slot / observer payload surface. A large `public/debug.html` diff is not allowed; if a safe minimal hook cannot carry the work, 08Y must HARD STOP and request a new DEC or surface-debt WP.

## 10. Future Implementation Sketch

08Y may consider internal helper shapes such as：

```ts
installMicroResponseRuntimeSummaryDebugSource(summary, options?)
createMicroResponseRuntimeSummaryDebugAdapter(exporter, options?)
validateMicroResponseRuntimeSummaryDebugPayload(payload)
publishMicroResponseRuntimeSummaryToObserver(summary)
```

These names are sketches, not implementation approval beyond 08Y scope.

08Y should not import runtime modules directly into browser code if that violates build/runtime separation. It should use explicit dev-only payload injection or an adapter boundary. It must not create endpoint, WebSocket, client event, playback, or Unity behavior. It must not claim live runtime data unless the source is actually `runtime_export` and validation confirms the payload is observer-safe.

## 11. Contract / Provider / Client Impact

Immediate impact is **none**。

08X does not modify `src/**`, `public/**`, `tests/**`, `ServerMessage`, `ClientMessage`, WebSocket schema, provider interface, `CosyVoiceTtsProvider`, Unity boundary, endpoint surface, playback behavior, runtime state, audio route, or Debug Console implementation.

Any future need for endpoint / WebSocket / client-visible schema / provider interface / playback / Unity requires HARD STOP and a standalone DEC.

## 12. Follow-up WPs

Recommended next WP：

- `WP-VOICE-DUPLEX-08Y-MICRO-RESPONSE-DEBUG-CONSOLE-RUNTIME-SUMMARY-INTEGRATION-IMPLEMENT`

Optional future WPs：

- `WP-VOICE-DUPLEX-08Z-MICRO-RESPONSE-RUNTIME-SNAPSHOT-INTEGRATION-DEC`
- `WP-VOICE-DUPLEX-09A-MICRO-RESPONSE-RUNTIME-DRY-RUN-SCHEDULER-INTEGRATION-DEC`

08X 完成后不得自动进入 08Y。

## 13. Redlines

- runtime_export summary != playback
- Debug Console integration != client event
- global injection != endpoint
- dry-run allow != audio start
- metrics summary != scheduling decision
- no endpoint / WebSocket / Unity in 08X
- no `src/**`, `public/**`, `tests/**` diff in 08X
- no runtime behavior change in 08X
- no Debug Console live source implementation in 08X
- no debug snapshot adapter implementation in 08X
- no payload wiring implementation in 08X
- no audio generation / audio read
- no OPC / inference
- no `/data/joi-voice-lab/**` access
- no real speech / reference audio / `prompt_wav`
- no voice clone / speaker adaptation / fine-tune
- no audio binary / raw logs / raw metrics committed to Git
- no Walla WEM touch
- no roadshow signal
- no HIMO 8891 restart
- no Google Drive mirror edit

## 14. Acceptance Criteria

08X is complete when：

- Doc98 records the Debug Console runtime summary integration decision.
- `DECISION_LOG.md` contains `DEC-090`.
- `Docs/DOC_MANIFEST.json` lists Doc98 and validates as JSON.
- `CHANGELOG.md` and `WORKING_ON.md` reflect docs-only completion.
- integration strategy selects Option B for 08Y.
- staged path is defined.
- no `src/**` / `public/**` / `tests/**` diff exists.
- no runtime/client behavior change exists.
- no audio is generated or read.
- Walla WEM remains untouched.

## Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本文的双语格式覆盖。它不改变本文的 DEC 编号、decision status、technical conclusion、redlines、baseline、validation result 或 follow-up WP。

This addendum repairs bilingual format coverage only. It does not change this document's DEC number, decision status, technical conclusion, redlines, baseline, validation result, or follow-up WP.

### A. 问题 / Problem

DEC-090 的问题是 08W `runtime_export` summary 如何进入 Debug Console，而不变成 endpoint、WebSocket、client event 或 playback evidence。

DEC-090 asks how the 08W `runtime_export` summary can enter the Debug Console without becoming an endpoint, WebSocket event, client event, or playback evidence.

### B. 选项 / Options

本文原有 Options section 仍为权威记录；本附录不新增候选路线。Options 的治理含义是比较保守保留、内部抽象/metadata-only 路线、以及 endpoint / WebSocket / playback 等高风险路线，并明确哪些路线被接受、延后或拒绝。

The original Options section remains the authoritative record; this addendum adds no new candidate route. The governance meaning of the options is to compare conservative retention, internal-abstraction or metadata-only paths, and higher-risk endpoint / WebSocket / playback paths, then state which path is accepted, deferred, or rejected.

### C. 决策 / Decision

决策选择 dev-only explicit global injection / manual adapter，复用 08S observer payload surface，不接真实 runtime。

The decision selects a dev-only explicit global injection / manual adapter that reuses the 08S observer payload surface without connecting real runtime.

### D. 红线 / Redlines

本文的红线继续有效：不得把 dry-run、metadata、debug summary 或 planning text 升级为 audio playback、client-visible event、runtime behavior、endpoint、WebSocket schema、provider interface、Unity integration、OPC execution、audio generation/read、real speech、reference audio、`prompt_wav`、voice clone/adaptation/fine-tune、Git binary 或 Walla WEM touch。

The document's redlines remain in force: dry-run evidence, metadata, debug summaries, or planning text must not be upgraded into audio playback, client-visible events, runtime behavior, endpoints, WebSocket schema, provider-interface changes, Unity integration, OPC execution, audio generation/read, real speech, reference audio, `prompt_wav`, voice clone/adaptation/fine-tune, Git binaries, or Walla WEM touch.

### E. 完成标准 / Acceptance Criteria

本文完成标准保持不变：决策边界已记录，follow-up WP 已明确，scope creep 被禁止，且任何进入实现、runtime、client contract 或 audio path 的工作都必须由后续 Owner kickoff / DEC 单独授权。

The acceptance criteria remain unchanged: the decision boundary is recorded, follow-up WPs are identified, scope creep is forbidden, and any work entering implementation, runtime, client contract, or audio paths must be separately authorized by a later Owner kickoff / DEC.

### F. 后续 / Follow-up

08Y 可以实现手动 adapter；真实 runtime snapshot integration 需另开 08Z DEC。

08Y may implement the manual adapter; true runtime snapshot integration requires a separate 08Z DEC.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `debug console runtime summary integration DEC` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `debug console runtime summary integration DEC`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：DEC 选择 dev-only explicit global injection/manual adapter，将 safe runtime_export summary 显示在 existing observer，不新增 endpoint/WebSocket/client contract。

The stable meaning of this document is that the DEC selects a dev-only explicit global injection/manual adapter to show safe runtime_export summaries in the existing observer without adding endpoints, WebSocket, or client contract changes.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续 adapter implementation 必须手动注入、inert by default、拒绝 side-effect counters。

The follow-up adapter implementation must be manually injected, inert by default, and reject side-effect counters.
