# Doc 97 — JOI Voice Micro-response Runtime Trace Summary Export DEC / JOI Voice Micro-response Runtime Trace Summary Export DEC

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc file | `Docs/97_JOI_Voice_Micro_Response_Runtime_Trace_Summary_Export_DEC_zh.md` |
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

本文件的目的，是记录 `runtime trace summary export decision` 的稳定治理含义，并在不改变历史技术结论的前提下，使当前读者能先看到成对的中文正文与英文对应段落。

The purpose of this file is to record the stable governance meaning of the runtime trace summary export decision, while letting current readers first see paired Chinese body text and English counterpart paragraphs without changing the historical technical conclusion.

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

# JOI Voice Micro-response Runtime Trace Summary Export DEC（Doc 97）

> WP: `WP-VOICE-DUPLEX-08V-MICRO-RESPONSE-RUNTIME-TRACE-SUMMARY-EXPORT-DEC`
> DEC: `DEC-089`
> Status: Accepted · Docs-only · Non-runtime
> Applicable baseline: `9bb133a`
> Date: 2026-06-04（UTC+8）

## 1. Context

08Q 已建立 internal-only `microResponseTraceMetricsCollector`，能够把 micro-response dry-run evidence trace / summary 聚合为 redaction-safe metrics summary，并通过 `formatMicroResponseTraceMetricsForDebug(...)` 产出 Debug Console 友好的 summary shape。

08S 已建立 read-only Debug Console observer。08T / DEC-088 决定 observer 的 source boundary：先走 fixture source，runtime trace summary export deferred to 08V。08U 已完成 dev-only / fixture-backed summary source，能让 observer 显示安全 fixture payload，但当前仍没有真实 runtime source、没有 endpoint、没有 WebSocket / `ServerMessage` / `ClientMessage`、没有 Debug Console live path。

## 2. Problem

需要决定 micro-response dry-run trace metrics 未来是否可以从 runtime 内部安全导出为 redaction-safe summary，以及该 export 是否能复用 08Q collector。

本 DEC 要避免三类风险：

- 把 runtime metrics export 误当成 playback 或 scheduling decision。
- 为了让 Debug Console 看到 live data 而擅自新增 endpoint / WebSocket / client-visible contract。
- 把 raw trace、raw transcript、raw audio、OPC path、private text、provider log 暴露给 browser 或 client。

## 3. Options

### Option A: keep fixture-only

继续保持 08U 状态。Debug Console 只看 fixture data，不接 runtime。

优点：最安全，零 runtime surface。
缺点：无法观察真实 dry-run metrics，不利于后续验证 micro-response scheduler / provider / mixer / no-self-trigger 的 runtime behavior evidence。

### Option B: internal runtime summary exporter primitive

新增 internal-only exporter primitive。runtime 内部可把 08Q collector 或 snapshot 转换成 redaction-safe summary object。

约束：不新增 endpoint；不改 WebSocket；不发 client event；不改变 scheduler decision；不触发 micro-response；不播放音频；不暴露 raw trace；只输出 summary。

结论：接受，作为 08W 的推荐实现方向。

### Option C: existing debug snapshot / internal debug state integration

未来若 repo 已有 internal debug snapshot surface，可以把 Option B 的 redaction-safe summary 合入 existing debug snapshot / internal debug state。

约束：只有在不新增 client-visible schema field、不改 `ServerMessage` / `ClientMessage`、不改 WebSocket contract、不新增 endpoint 的情况下才可考虑。若需要任何 contract change，必须 HARD STOP 并进入新 DEC。

结论：可作为未来集成方向，但不属于 08W 的默认实现。

### Option D: dev-only endpoint

新增 endpoint 供 Debug Console fetch runtime summary。

结论：deferred。Endpoint 是新 contract / governance surface，需要独立 DEC。

### Option E: WebSocket / ServerMessage push

通过 WebSocket 或 `ServerMessage` 推送 summary。

结论：rejected/deferred。它会变成 client-visible contract，必须另开 DEC。

### Option F: playback-coupled export

只在真实 micro-response playback 时导出 summary。

结论：rejected。当前 micro-response 尚未允许 playback；dry-run export 不能依赖 playback，也不能暗示音频已开始。

## 4. Decision

选择 **Option B：internal runtime summary exporter primitive** 作为下一步实现方向。

08W 可以实现一个 internal-only exporter，把 08Q collector / snapshot 转换成 observer-safe redaction-safe summary。08W 不接 Debug Console live path，不新增 endpoint，不改 WebSocket schema，不改 `ServerMessage` / `ClientMessage`，不接 playback，不接 Unity，不读取 audio，不访问 OPC。

Option C 保留为后续可选集成方向：只有在完全复用 existing internal debug state 且 zero client contract change 时，才可被后续 WP 评估。Option D / E / F 在当前阶段 rejected or deferred。

## 5. Export Boundary

Future exporter 只能输出 redaction-safe summary。允许字段：

- `debug_summary_type`
- `source="runtime_export"` 或等价 runtime-export label
- `source_label`
- `dry_run_only=true`
- `runtime_effect=false`
- `playback_started=false`
- `client_event_emitted=false`
- `trace_count`
- `updated_at`
- `redaction_status`
- `validation.ok`
- `validation.error_count`
- `validation.warning_count`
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
- `provider_no_candidate_count`
- `mixer_suppressed_count`
- `no_self_trigger_suppressed_count`
- `runtime_effect_count`
- `playback_started_count`
- `client_event_emitted_count`
- reason breakdown
- telemetry label breakdown
- selected category breakdown
- selected asset id breakdown only if asset ids are registry ids / filenames already approved for metadata display
- suppression reason breakdown

在当前 dry-run-only 阶段，以下计数必须保持 0；若非 0，future exporter validation must fail：

- `runtime_effect_count`
- `playback_started_count`
- `client_event_emitted_count`

## 6. Redaction / Forbidden Fields

Future exporter must not export：

- raw transcript
- raw user text
- long user text
- raw trace dump
- raw audio
- audio bytes
- base64 audio
- local audio file contents
- OPC raw logs
- raw inference logs
- raw provider request / response
- client-visible raw `/data/joi-voice-lab/**` path
- `prompt_wav` / reference audio references
- real speech content
- API key / vendor credential / host secret
- any field or wording implying actual playback occurred

Transcript-like values may only appear as redacted / hashed / counted fields after a separate DEC explicitly allows that shape. 08W should prefer no transcript-like fields at all.

## 7. Runtime Behavior Rule

Runtime summary export is observation-only。

The exporter must not：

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
- mutate runtime state except an optional in-memory metrics snapshot if a later implementation WP stays internal-only and Owner-authorized

Metrics summary is evidence, not scheduling authority. `would_allow` does not mean audio start.

## 8. Future 08W Implementation Sketch

08W may implement internal-only APIs such as：

```ts
createMicroResponseRuntimeTraceSummaryExporter(options?)
exportMicroResponseRuntimeTraceSummary(metricsCollectorOrSnapshot)
validateMicroResponseRuntimeTraceSummary(summary)
formatMicroResponseRuntimeTraceSummaryForDebug(summary)
```

08W scope must remain：

- internal exporter primitive only
- no Debug Console live path
- no endpoint
- no WebSocket
- no `ServerMessage` / `ClientMessage`
- no playback
- no Unity
- no audio read
- no OPC
- no provider interface change

If 08W discovers it must modify endpoint / WebSocket / ServerMessage / ClientMessage / provider interface / Debug Console live wiring to be meaningful, it must HARD STOP and request a new DEC.

## 9. Relationship With 08U Fixture Source

08U fixture source remains useful for UI tests, empty-state validation, redaction validation, wording guard, and no-audio/no-network sentinel coverage.

08V does not remove or supersede fixture source. Future runtime export summary should match the same observer-safe payload shape as 08U where practical, so the observer can reason over fixture and runtime-export payloads consistently.

Fixture and runtime export must remain distinguishable：

- fixture: `source="fixture"`, `fixture_only=true`
- runtime export: `source="runtime_export"`, `fixture_only=false` or absent, `dry_run_only=true`

Runtime export must remain labeled dry-run-only until a future playback WP explicitly changes the micro-response lifecycle.

## 10. Debug Console Boundary

08V does not modify Debug Console。

Future Debug Console live data integration needs a separate WP. If integration can use existing extension slot and existing observer payload shape without endpoint / WebSocket / `ServerMessage` / `ClientMessage`, it may be considered in a future implementation or DEC. If it needs endpoint / WebSocket / `ServerMessage` / `ClientMessage`, a new DEC is required first.

## 11. Redlines

- runtime export != playback
- runtime export != WebSocket event
- runtime export != endpoint
- runtime export != client-visible contract
- metrics summary != scheduling decision
- dry-run allow != audio start
- no `src/**`, `public/**`, `tests/**` diff in 08V
- no runtime behavior change in 08V
- no endpoint / WebSocket schema / `ServerMessage` / `ClientMessage`
- no provider interface / `CosyVoiceTtsProvider`
- no Unity
- no OPC / inference / audio generation / audio read
- no `/data/joi-voice-lab/**` access
- no real speech / reference audio / `prompt_wav`
- no voice clone / adaptation / fine-tune
- no audio binary / raw logs / raw metrics committed to Git
- no Walla WEM touch
- no roadshow signal
- no HIMO 8891 restart
- no Google Drive mirror edit

## 12. Acceptance Criteria

08V is complete when：

- Doc97 records the runtime summary export decision.
- `DECISION_LOG.md` contains `DEC-089`.
- `Docs/DOC_MANIFEST.json` lists Doc97 in `operational_docs` and validates as JSON.
- `CHANGELOG.md` and `WORKING_ON.md` reflect docs-only completion.
- export strategy selects Option B for 08W.
- no `src/**` / `public/**` / `tests/**` diff exists.
- no runtime/client behavior change exists.
- no audio is generated or read.
- Walla WEM remains untouched.

## 13. Follow-up WPs

Recommended next WP：

- `WP-VOICE-DUPLEX-08W-MICRO-RESPONSE-RUNTIME-TRACE-SUMMARY-EXPORT-IMPLEMENT`

Optional later WPs：

- `WP-VOICE-DUPLEX-08X-MICRO-RESPONSE-DEBUG-CONSOLE-RUNTIME-SUMMARY-INTEGRATION-DEC`
- `WP-VOICE-DUPLEX-08Y-MICRO-RESPONSE-DEBUG-CONSOLE-RUNTIME-SUMMARY-INTEGRATION-IMPLEMENT`

08V 完成后不得自动进入 08W。

## Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本文的双语格式覆盖。它不改变本文的 DEC 编号、decision status、technical conclusion、redlines、baseline、validation result 或 follow-up WP。

This addendum repairs bilingual format coverage only. It does not change this document's DEC number, decision status, technical conclusion, redlines, baseline, validation result, or follow-up WP.

### A. 问题 / Problem

DEC-089 的问题是 08Q collector / snapshot 是否可以安全导出为 `source="runtime_export"` summary。

DEC-089 asks whether the 08Q collector / snapshot may safely export a `source="runtime_export"` summary.

### B. 选项 / Options

本文原有 Options section 仍为权威记录；本附录不新增候选路线。Options 的治理含义是比较保守保留、内部抽象/metadata-only 路线、以及 endpoint / WebSocket / playback 等高风险路线，并明确哪些路线被接受、延后或拒绝。

The original Options section remains the authoritative record; this addendum adds no new candidate route. The governance meaning of the options is to compare conservative retention, internal-abstraction or metadata-only paths, and higher-risk endpoint / WebSocket / playback paths, then state which path is accepted, deferred, or rejected.

### C. 决策 / Decision

决策选择 internal runtime summary exporter primitive，要求 redaction-safe、dry-run-only、side-effect counters 为零，并拒绝 endpoint、WebSocket、client-visible contract 与 playback。

The decision selects an internal runtime summary exporter primitive and requires redaction-safe, dry-run-only output with zero side-effect counters while rejecting endpoints, WebSocket changes, client-visible contracts, and playback.

### D. 红线 / Redlines

本文的红线继续有效：不得把 dry-run、metadata、debug summary 或 planning text 升级为 audio playback、client-visible event、runtime behavior、endpoint、WebSocket schema、provider interface、Unity integration、OPC execution、audio generation/read、real speech、reference audio、`prompt_wav`、voice clone/adaptation/fine-tune、Git binary 或 Walla WEM touch。

The document's redlines remain in force: dry-run evidence, metadata, debug summaries, or planning text must not be upgraded into audio playback, client-visible events, runtime behavior, endpoints, WebSocket schema, provider-interface changes, Unity integration, OPC execution, audio generation/read, real speech, reference audio, `prompt_wav`, voice clone/adaptation/fine-tune, Git binaries, or Walla WEM touch.

### E. 完成标准 / Acceptance Criteria

本文完成标准保持不变：决策边界已记录，follow-up WP 已明确，scope creep 被禁止，且任何进入实现、runtime、client contract 或 audio path 的工作都必须由后续 Owner kickoff / DEC 单独授权。

The acceptance criteria remain unchanged: the decision boundary is recorded, follow-up WPs are identified, scope creep is forbidden, and any work entering implementation, runtime, client contract, or audio paths must be separately authorized by a later Owner kickoff / DEC.

### F. 后续 / Follow-up

后续 08W 可以实现 exporter；Debug Console integration 需另开 08X/08Y。

The 08W follow-up may implement the exporter; Debug Console integration needs separate 08X/08Y work.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `runtime trace summary export DEC` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `runtime trace summary export DEC`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：DEC 允许 internal-only runtime summary exporter，把 collector snapshot 转为 redaction-safe summary，不发送给 client、不播放音频。

The stable meaning of this document is that the DEC allows an internal-only runtime summary exporter that converts collector snapshots into redaction-safe summaries without sending them to clients or playing audio.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续 exporter implementation 必须区分 `source="runtime_export"` 与 fixture source。

The follow-up exporter implementation must distinguish `source="runtime_export"` from fixture sources.
