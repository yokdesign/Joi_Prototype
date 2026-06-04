# Doc 96 — JOI Voice Micro-response Debug Summary Source DEC / JOI Voice Micro-response Debug Summary Source DEC

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc file | `Docs/96_JOI_Voice_Micro_Response_Debug_Summary_Source_DEC_zh.md` |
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

本文件的目的，是记录 `debug summary source boundary decision` 的稳定治理含义，并在不改变历史技术结论的前提下，使当前读者能先看到成对的中文正文与英文对应段落。

The purpose of this file is to record the stable governance meaning of the debug summary source boundary decision, while letting current readers first see paired Chinese body text and English counterpart paragraphs without changing the historical technical conclusion.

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

# JOI Voice Micro-response Debug Summary Source DEC（Doc 96）

> WP: `WP-VOICE-DUPLEX-08T-MICRO-RESPONSE-DEBUG-SUMMARY-SOURCE-DEC`
> DEC: `DEC-088`
> Status: Accepted · Docs-only · Non-runtime
> Applicable baseline: `6d90ef5`
> Date: 2026-06-04（UTC+8）

## 1. Context

A1 已在 OPC 建立 CosyVoice3 resident HTTP inference service；A2 在 HIMO 建立 `CosyVoiceTtsProvider`；A3 已把 Main Voice 音频通过 existing audio artifact route 运输；A4 / A4B 已把 offline artifact transport 与未来 streaming chunk contract 分开治理。

Micro-response 侧，08E-B 到 08S 已形成一条 metadata-only / dry-run-only 链路：registry、internal provider、mixer policy、no-self-trigger policy、dry-run scheduler、redaction-safe evidence trace、trace metrics collector、Debug Console extension slot，以及 08S 的 read-only trace observer。

08S observer 目前只读取已经存在于 debug page 运行时上下文中的 redaction-safe summary，例如 `window.__joiDebugConsoleMicroResponseTraceSummary`。它不定义 summary 的官方来源，不接 runtime，不接 endpoint，不改 WebSocket，也不播放音频。

## 2. Problem

08S observer 已存在，但没有官方 payload source。若不先决定 source boundary，后续实现容易发生三类误用：

- 把 dry-run summary 当成真实播放事件。
- 为了让 Debug Console 有数据而擅自新增 endpoint / WebSocket message / `ServerMessage` / `ClientMessage`。
- 把 raw transcript、raw audio、OPC path、runtime trace 或 private text 直接暴露给浏览器。

08T 的问题不是“如何实现数据源”，而是“未来哪一种数据源路径可以在不破坏合约的情况下进入下一步实现”。

## 3. Options

### Option A: manual / fixture-only payload

在 dev/debug-only 范围内提供 fixture-backed source adapter。fixture 只包含 redaction-safe summary，并由 observer 读取后渲染。它不从 runtime 拉取数据，不做 network request，不改 endpoint，不改 WebSocket schema。

优点：最安全；可立即验证 observer formatter、empty state、redaction guard、wording guard。
缺点：不是 live runtime evidence；只能证明 UI observer 接收合法 payload 的方式正确。

### Option B: existing debug snapshot adapter

未来若现有 debug snapshot 内部已经有稳定、合法、redacted summary surface，可以建立一个 adapter，把 existing snapshot 的安全子集映射给 08S observer。

优点：可能复用现有 debug snapshot 节奏。
风险：如果需要新增 snapshot 字段、WebSocket message、client schema 或 runtime emitter，则已经越过 08T 边界，必须先 HARD STOP 并进入新的 DEC。

### Option C: internal trace metrics collector export

未来让 08Q collector 通过一个 internal-only export 产出 Debug Console summary。该 export 必须是 redaction-safe summary，不是 raw trace dump。

优点：最终能接近真实 dry-run metrics source。
风险：它会接近 runtime trace boundary，需要先有 `WP-VOICE-DUPLEX-08V-MICRO-RESPONSE-RUNTIME-TRACE-SUMMARY-EXPORT-DEC` 决定 export surface、生命周期、采样与 redaction 规则。

### Option D: new endpoint

新增 dev endpoint 让 Debug Console fetch micro-response summary。

结论：08T 不接受。任何新 endpoint 都是 contract surface 变化，必须独立 DEC。不得在 08U 中实现。

### Option E: WebSocket / ServerMessage push

新增 WebSocket audio/debug chunk message 或 `ServerMessage` 推送 micro-response summary。

结论：08T 不接受。任何 WebSocket schema、`ServerMessage`、`ClientMessage` 改动都必须先 HARD STOP，并进入独立 streaming/debug contract DEC。

### Option F: playback-coupled event

把 micro-response summary 绑定到播放、音频 transport、mixer 或 client playback event。

结论：拒绝。当前 micro-response 仍为 dry-run / observation-only，不能通过 playback-coupled event 暗示真实触发或用户听到了音频。

## 4. Decision

采用 staged path：

1. Immediate decision：选择 **Option A** 作为下一步实现边界。08U 只能实现 dev-only / fixture-backed source adapter，不接 runtime，不新增 endpoint，不改 WebSocket schema，不改 `ServerMessage` / `ClientMessage`，不读音频，不播放音频。
2. Conditional future：Option B 只可在“完全复用既有 snapshot 且不新增 contract field”的条件下作为后续适配方向。如果发现需要 schema / message / endpoint / runtime emitter 改动，必须 HARD STOP。
3. Later decision：Option C 进入后续 `WP-VOICE-DUPLEX-08V-MICRO-RESPONSE-RUNTIME-TRACE-SUMMARY-EXPORT-DEC`。08V 决定 runtime trace summary export 是否存在、如何 redaction、谁消费、是否进入 debug snapshot。
4. Rejected or deferred：Option D / E / F 不属于 08U 可实现范围。

## 5. Contract Impact

08T immediate impact 为 none。

- 不新增 endpoint。
- 不改 WebSocket schema。
- 不改 `ServerMessage` / `ClientMessage`。
- 不改 provider interface。
- 不接 Unity。
- 不接 runtime trace emitter。
- 不改变 Debug Console 到 runtime 的通信 contract。

如果未来 08U 发现现有 route 不足以承载 fixture-backed source adapter，必须停止并输出 gap，而不是修改 contract。

## 6. Provider Impact

08T 不修改 `CosyVoiceTtsProvider`、`StreamingTTSProvider`、`src/providers/interfaces.ts` 或任何 TTS provider。Micro-response debug summary source 不是 TTS synthesis provider，也不是 Main Voice audio transport。

未来 source adapter 只能处理 already-redacted debug summary payload；不得调用 provider、不得触发 inference、不得读取 `/data/joi-voice-lab/**`、不得根据 observer 状态影响 scheduling。

## 7. Client / Debug Impact

08S observer 可继续作为 read-only consumer。08U 可以在独立 module 中提供 fixture source helper，使 Debug Console 在 dev/debug-only 条件下获得合法 payload。

08U 不得把业务逻辑塞回 `public/debug.html`；若需要 UI wiring，只能使用已有 Debug Console extension slot / observer module 机制，并保持 inert by default。

Debug Console 文案必须继续使用：

- `Dry-run only`
- `No audio playback`
- `Runtime effect: false`
- `Client event emitted: false`
- `Internal scheduling preview`

在真实 playback WP 之前，UI 不得使用会误导的 played / spoken / sent / heard / triggered audio 语义。中文同义文案也必须避免“已播放”“已发送给客户端”“用户已听到”“已触发语音”。

## 8. Payload Boundary

### Allowed fields

允许进入 fixture/debug summary 的字段必须是 redaction-safe summary：

- `debug_summary_type`
- `trace_count`
- dry-run counters，例如 `dry_run_total`、`would_allow_count`、`would_suppress_count`、`would_delay_count`、`blocked_by_gate_count`、`no_candidate_count`
- suppression / delay / blocked reason breakdowns
- category / asset breakdowns，仅限 asset id、category、short safe text label
- validation status、error count、warning count
- redaction status
- `runtime_effect=false`
- `playback_started=false`
- `client_event_emitted=false`

### Redacted or hashed only

以下字段如未来需要，只能 redacted / hashed / counted：

- user input summary
- transcript-like content
- candidate transcript
- prompt / raw text longer than short label
- request correlation id
- local runtime diagnostic labels

### Forbidden fields

以下字段不得进入 fixture、observer payload、debug summary 或 browser-visible data：

- raw audio、audio bytes、base64 audio、PCM chunk、wav/flac/opus/mp3/m4a payload
- raw transcript、unredacted user text、private content
- reference audio、prompt_wav、real speech content
- OPC raw logs、raw inference logs、raw provider request / response
- client-visible raw `/data/joi-voice-lab/**` path
- API key、vendor credential、host secret
- any field implying playback or client event occurred

## 9. Runtime Behavior Rule

Micro-response debug summary source is observation-only。

- It must not schedule audio。
- It must not request playback。
- It must not emit client event。
- It must not send WebSocket message。
- It must not call an endpoint。
- It must not call TTS provider。
- It must not call OPC。
- It must not read or generate audio。
- It must not modify runtime state。

All runtime side-effect counters remain zero unless a future playback contract DEC explicitly changes that rule.

## 10. Future 08U Sketch

08U may implement only dev-only fixture source helpers such as：

```ts
createMicroResponseDebugSummaryFixtureSource(payload?)
loadMicroResponseDebugSummaryFixture()
validateMicroResponseDebugSummarySourcePayload(payload)
getMicroResponseDebugSummaryForObserver(source)
```

These are interface sketches, not 08T implementation. 08U must keep source adapter inert by default, no runtime, no endpoint, no WebSocket, no audio, no provider, no OPC.

## 11. Latency / Metrics Relationship

08T does not add live latency metrics. Fixture payload may include static examples only if they are redaction-safe and clearly marked dry-run.

Future 08V may decide how to export summary metrics from 08Q collector. Until then, `time_to_first_audio_ms`、`inter_chunk_latency_ms`、`route_head_latency_ms`、`first_playable_at_ms` and related audio transport metrics remain Main Voice / streaming contract concepts, not micro-response Debug Console playback evidence.

## 12. Redlines

- No `src/**` implementation in 08T.
- No `public/**` implementation in 08T.
- No `tests/**` implementation in 08T.
- No endpoint.
- No WebSocket schema change.
- No `ServerMessage` / `ClientMessage` change.
- No provider interface change.
- No Unity.
- No runtime trace emitter.
- No metrics transport.
- No observer payload wiring.
- No playback / microphone / ASR / VAD / AEC / DSP / mixer runtime.
- No OPC execution.
- No inference.
- No audio generation or audio read.
- No real speech, reference audio, `prompt_wav`, voice clone, adaptation, or fine-tune.
- No audio binary, raw logs, or raw metrics committed to Git.
- No Walla WEM touch.
- No roadshow signal.
- No HIMO 8891 restart.
- No Google Drive mirror edit.

## 13. Acceptance Criteria

08T is complete when：

- Doc96 records the source decision and staged path.
- `DECISION_LOG.md` contains `DEC-088`.
- `Docs/DOC_MANIFEST.json` lists Doc96 in `operational_docs`.
- `CHANGELOG.md` and `WORKING_ON.md` reflect docs-only completion.
- No `src/**` / `public/**` / `tests/**` diff exists.
- `Docs/DOC_MANIFEST.json` validates as JSON.
- repository checks pass with Walla WEM left untouched.

## 14. Follow-up WPs

Recommended next WP：

- `WP-VOICE-DUPLEX-08U-MICRO-RESPONSE-DEBUG-SUMMARY-FIXTURE-SOURCE-IMPLEMENT`

Future gated WPs：

- `WP-VOICE-DUPLEX-08V-MICRO-RESPONSE-RUNTIME-TRACE-SUMMARY-EXPORT-DEC`
- `WP-VOICE-DUPLEX-08W-MICRO-RESPONSE-RUNTIME-TRACE-SUMMARY-EXPORT-IMPLEMENT`

08T 完成后不得自动进入 08U。

## Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本文的双语格式覆盖。它不改变本文的 DEC 编号、decision status、technical conclusion、redlines、baseline、validation result 或 follow-up WP。

This addendum repairs bilingual format coverage only. It does not change this document's DEC number, decision status, technical conclusion, redlines, baseline, validation result, or follow-up WP.

### A. 问题 / Problem

DEC-088 的问题是 08S observer 的 payload source 应该来自哪里，以及如何防止 fixture/debug summary 被误用成 runtime event。

DEC-088 asks where the 08S observer payload source should come from and how to prevent fixture/debug summaries from being mistaken for runtime events.

### B. 选项 / Options

本文原有 Options section 仍为权威记录；本附录不新增候选路线。Options 的治理含义是比较保守保留、内部抽象/metadata-only 路线、以及 endpoint / WebSocket / playback 等高风险路线，并明确哪些路线被接受、延后或拒绝。

The original Options section remains the authoritative record; this addendum adds no new candidate route. The governance meaning of the options is to compare conservative retention, internal-abstraction or metadata-only paths, and higher-risk endpoint / WebSocket / playback paths, then state which path is accepted, deferred, or rejected.

### C. 决策 / Decision

决策选择 manual / fixture-only payload 作为 immediate path，runtime export、endpoint、WebSocket push 与 playback-coupled source 均延后或拒绝。

The decision selects manual / fixture-only payload as the immediate path; runtime export, endpoints, WebSocket push, and playback-coupled sources are deferred or rejected.

### D. 红线 / Redlines

本文的红线继续有效：不得把 dry-run、metadata、debug summary 或 planning text 升级为 audio playback、client-visible event、runtime behavior、endpoint、WebSocket schema、provider interface、Unity integration、OPC execution、audio generation/read、real speech、reference audio、`prompt_wav`、voice clone/adaptation/fine-tune、Git binary 或 Walla WEM touch。

The document's redlines remain in force: dry-run evidence, metadata, debug summaries, or planning text must not be upgraded into audio playback, client-visible events, runtime behavior, endpoints, WebSocket schema, provider-interface changes, Unity integration, OPC execution, audio generation/read, real speech, reference audio, `prompt_wav`, voice clone/adaptation/fine-tune, Git binaries, or Walla WEM touch.

### E. 完成标准 / Acceptance Criteria

本文完成标准保持不变：决策边界已记录，follow-up WP 已明确，scope creep 被禁止，且任何进入实现、runtime、client contract 或 audio path 的工作都必须由后续 Owner kickoff / DEC 单独授权。

The acceptance criteria remain unchanged: the decision boundary is recorded, follow-up WPs are identified, scope creep is forbidden, and any work entering implementation, runtime, client contract, or audio paths must be separately authorized by a later Owner kickoff / DEC.

### F. 后续 / Follow-up

后续 08U 只能实现 fixture-backed adapter；runtime trace export 需进入 08V。

The 08U follow-up may implement only the fixture-backed adapter; runtime trace export must move to 08V.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `debug summary source DEC` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `debug summary source DEC`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：DEC 把 08S observer 的 source boundary 限制为 fixture/dev-only 或未来 safe runtime export，拒绝 raw transcript/audio/endpoint/WebSocket push。

The stable meaning of this document is that the DEC limits the 08S observer source boundary to fixture/dev-only data or a future safe runtime export, rejecting raw transcript/audio/endpoints/WebSocket push.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续 fixture source 必须显式标注 dry-run、no-audio-playback 与 not-live-runtime。

The follow-up fixture source must explicitly label itself as dry-run, no-audio-playback, and not-live-runtime.
