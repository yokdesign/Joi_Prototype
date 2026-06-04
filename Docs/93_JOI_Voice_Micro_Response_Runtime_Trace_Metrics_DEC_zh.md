# Doc 93 — JOI Voice Micro-response Runtime Trace Metrics DEC / JOI Voice Micro-response Runtime Trace Metrics DEC

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc file | `Docs/93_JOI_Voice_Micro_Response_Runtime_Trace_Metrics_DEC_zh.md` |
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

本文件的目的，是记录 `micro-response runtime trace metrics decision` 的稳定治理含义，并在不改变历史技术结论的前提下，使当前读者能先看到成对的中文正文与英文对应段落。

The purpose of this file is to record the stable governance meaning of the micro-response runtime trace metrics decision, while letting current readers first see paired Chinese body text and English counterpart paragraphs without changing the historical technical conclusion.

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

# 主阅读说明 / 93_JOI_Voice_Micro_Response_Runtime_Trace_Metrics_DEC_zh

> 本文是 `WP-VOICE-DUPLEX-08P-MICRO-RESPONSE-RUNTIME-TRACE-METRICS-DEC` 的 docs-only DEC。它只决定 micro-response dry-run trace / metrics 的未来边界；不实现 collector，不接 runtime，不改 Debug Console，不新增 endpoint，不改 WebSocket schema，不改 `ServerMessage` / `ClientMessage`，不改 provider interface，不接 Unity，不改 `src/**`、`public/**`、`tests/**`。

## 主阅读路径双语修复 / Main Reading Path Bilingual Repair (2026-06-04)

### 问题 / Problem

dry-run scheduler 需要 runtime trace metrics 来解释 allow/suppress/delay/gate/no-candidate outcomes，但这些 metrics 不能泄漏 raw user text、audio、OPC paths 或 playback claims。

The dry-run scheduler needs runtime trace metrics to explain allow/suppress/delay/gate/no-candidate outcomes, but those metrics must not leak raw user text, audio, OPC paths, or playback claims.

### 选项 / Options

选项 A 只依赖 unit tests；选项 B 增加 future internal trace metrics collector；选项 C 增加 future Debug Console read-only panel；选项 D 直接 runtime/WebSocket/client-visible/playback trace。本文选择 Option B，并为 Option C 保留安全摘要路径。

Option A relies on unit tests only; Option B adds a future internal trace metrics collector; Option C adds a future Debug Console read-only panel; Option D directly exposes runtime/WebSocket/client-visible/playback traces. This document selects Option B and reserves a safe-summary path for Option C.

### 决策 / Decision

决策是建立 redaction-safe metrics vocabulary 与 future collector boundary。允许字段包括 dry-run counters、reason breakdowns、telemetry labels、selected-category/asset metadata 与 hashed/redacted identifiers；forbidden fields 不得进入 summary。

The decision is to establish redaction-safe metrics vocabulary and a future collector boundary. Allowed fields include dry-run counters, reason breakdowns, telemetry labels, selected-category/asset metadata, and hashed/redacted identifiers; forbidden fields must not enter summaries.

### 红线 / Redlines

本文不授权 runtime playback、client-visible trace、WebSocket schema、endpoint、Unity、provider interface、raw transcript、raw audio、reference audio、OPC local path exposure、audio generation/read 或 Git audio binary。

This document authorizes no runtime playback, client-visible trace, WebSocket schema, endpoint, Unity, provider interface, raw transcript, raw audio, reference audio, OPC local path exposure, audio generation/read, or Git audio binary.

### 验收标准 / Acceptance Criteria

验收标准是 future collector 能输出 redaction-safe dry-run summaries，保持 `runtime_effect=false`、`playback_started=false`、`client_event_emitted=false`，并拒绝 forbidden raw fields。

The acceptance criteria are that the future collector can output redaction-safe dry-run summaries, preserve `runtime_effect=false`, `playback_started=false`, and `client_event_emitted=false`, and reject forbidden raw fields.

### 后续 WP / Follow-up WPs

后续进入 metrics collector implementation、summary exporter DEC/implementation 与 read-only Debug Console observer source。

Follow-up work proceeds to metrics collector implementation, summary exporter DEC/implementation, and read-only Debug Console observer source.

## 文档状态 / 1. Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/93_JOI_Voice_Micro_Response_Runtime_Trace_Metrics_DEC_zh.md` |
| DEC | `DEC-086` |
| WP | `WP-VOICE-DUPLEX-08P-MICRO-RESPONSE-RUNTIME-TRACE-METRICS-DEC` |
| Status | Operational · DEC · Non-frozen · Docs-only |
| Applicable Base | `3f1e6a2` (`feat(voice): add micro-response dry-run evidence trace`) |
| Date | 2026-06-03 (UTC+8) |
| Execution side | Win11 / Codex GPT-5.5 -> HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Implementation scope | None in this WP |
| Frozen impact | None |

## 上下文 / 2. Context

A1 established the OPC CosyVoice3 resident HTTP service path. A2 added the HIMO-side `CosyVoiceTtsProvider`. A3 carried Main Voice audio through the existing audio artifact route. A4 / DEC-080 separated offline-style artifact transport from future streaming-style chunk transport, using NVIDIA TTS NIM only as an engineering reference for offline vs streaming, speech-data-like chunk events, completion events, and latency vocabulary.

The micro-response lane now has:

- 08E-B registry parser / validator / selector.
- 08G metadata-only `MicroResponseProvider`.
- 08I internal mixer / ducking policy primitive.
- 08K internal no-self-trigger policy primitive.
- 08M internal dry-run scheduler primitive.
- 08N-O redaction-safe dry-run evidence trace primitive.

All of these are internal. They do not play audio, emit client events, change runtime behavior, read audio, or touch OPC.

## 问题 / 3. Problem

08N-O can explain a single dry-run scheduler decision, but the project has not decided whether future runtime-adjacent work may aggregate those traces into metrics, what fields may be retained, and what may be shown in Debug Console.

Without a DEC, a later worker could confuse trace with playback, metrics with runtime decision, or a debug summary with a client event. That would blur the boundary between observation and behavior before WebSocket, client, Unity, mixer runtime, and AEC/no-self-trigger contracts are ready.

## 选项 / 4. Options

### Option A: Unit tests only; no runtime trace / metrics

Keep the 08N-O evidence trace primitive only as unit-test evidence.

Pros: lowest risk and no runtime surface.

Cons: no aggregate signal about how often micro-response would have been allowed, suppressed, delayed, or blocked; future Debug Console / MTR work would lack a governed summary vocabulary.

Decision status: safe current fallback, but rejected as the next planning direction.

### 选项 B / Option B: Future internal trace metrics collector with redaction-safe summary

Future implementation may add an internal collector that records dry-run trace summaries and aggregates metrics. Output must be redaction-safe and summary-only, not a raw trace dump.

It must preserve `runtime_effect=false`, `playback_started=false`, and `client_event_emitted=false`, and it must not change scheduling decisions, playback, WebSocket messages, client behavior, provider interfaces, or endpoints.

Pros: creates operational evidence without behavior impact; keeps debug / MTR vocabulary governed; supports future safety review.

Cons: still needs a later implementation WP and strict validation.

Decision status: accepted as the next implementation direction.

### 选项 C / Option C: Future Debug Console read-only panel

A future UI-only DEC / WP may show already-redacted summary metrics in Debug Console.

Pros: helps humans inspect would-have-fired behavior.

Cons: any UI can accidentally imply that audio played; must not expose raw transcript, raw audio, local paths, OPC paths, or client playback claims.

Decision status: deferred to an independent future WP.

### Option D: Direct runtime / WebSocket / client-visible / playback trace

Expose trace through runtime events, WebSocket schema, client playback, Unity, or endpoint changes.

Pros: fastest route to a visible feature.

Cons: crosses the unresolved playback, schema, Unity, mixer, AEC/no-self-trigger, and client-contract gates.

Decision status: rejected / deferred for this stage.

## 决策 / 5. Decision

DEC-086 selects **Option B: future internal trace metrics collector with redaction-safe summary**.

Option C remains a future independent Debug Console DEC / implementation path. Option D is rejected for 08P and must not be implemented without a later explicit DEC.

Immediate impact: none. 08P lands only this DEC and governance references.

## 契约影响 / 6. Contract Impact

Immediate contract impact is **none**.

This DEC does not add endpoint, change WebSocket schema, change `ServerMessage`, change `ClientMessage`, change `StreamingTTSProvider`, change `CosyVoiceTtsProvider`, change Main Voice artifact transport, change A4 streaming contract, reinterpret `tts_chunk`, or alter `turn_finished`.

If any future work must modify WebSocket schema, `ServerMessage`, `ClientMessage`, provider interface, endpoint, audio transport, or client-visible behavior, it must hard-stop and request a new DEC.

## Provider 影响 / 7. Provider Impact

Immediate provider impact is **none**.

Future trace metrics may summarize decisions from `MicroResponseProvider`, `MicroResponseMixerPolicy`, `NoSelfTriggerPolicy`, and `MicroResponseDryRunScheduler`, but must not call TTS providers, request audio, perform inference, route-probe audio artifacts, or modify Main Voice provider behavior.

## 8. Client / Debug Impact

Immediate client and Debug Console impact is **none**.

Future Debug Console work may only display already-redacted summaries. It must not show raw transcript, raw audio, local audio file contents, OPC raw logs, `/data/joi-voice-lab/**` paths, or wording that implies micro-response audio has already played.

Debug summary is not a client event.

## 字段分类 / 9. Field Classification

### 字段分类 / A. Internal metrics fields allowed

These fields may be retained internally for aggregate metrics:

- `final_action`
- `reason`
- `step_count`
- `provider_selected`
- `provider_no_candidate`
- `mixer_action`
- `no_self_trigger_action`
- `suppression_reason`
- `delay_reason`
- `telemetry_labels`
- `runtime_effect=false`
- `playback_started=false`
- `client_event_emitted=false`

### 字段分类 / B. Debug-safe summary fields allowed

These fields may be shown in a future read-only debug summary after redaction:

- selected `asset_id`
- category
- short `text_label`
- `final_action`
- main blocking reason
- candidate suppressed / delayed / blocked
- `redaction_status`

### C. Redacted / hashed only

These fields may only be retained as redacted summaries or hashes:

- long text
- transcript-like fields
- input summaries that may contain user text
- candidate transcript hash only, with no raw transcript

### 字段分类 / D. Forbidden fields

These fields are forbidden in the collector output, Debug Console summary, client-visible surface, Git artifact, or any raw trace dump:

- raw audio
- audio bytes
- base64 audio
- OPC raw logs
- local audio file contents
- `/data/joi-voice-lab/**` raw paths if client-visible
- unredacted user text
- private content
- any field implying playback happened when it did not

## runtime 行为规则 / 10. Runtime Behavior Rule

08P and future 08Q-style collector work must be observation-only.

The collector must not:

- change scheduling decisions
- request or enqueue playback
- emit WebSocket events
- emit client-visible events
- change endpoint behavior
- change provider selection
- call OPC
- generate or read audio

Every trace / summary must preserve:

```ts
runtime_effect = false;
playback_started = false;
client_event_emitted = false;
```

Dry-run `would_allow` does not mean audio start.

## 未来接口草图 / 11. Future Interface Sketch

These shapes are design sketches only. They are not implemented in 08P:

```ts
declare function recordMicroResponseDryRunTrace(
  trace: MicroResponseDryRunEvidenceTrace,
  options: {
    readonly source: "internal_runtime_observation" | "unit_test" | "manual_replay";
    readonly redaction_mode: "summary_only";
    readonly runtime_effect_allowed: false;
  },
): void;

declare function summarizeMicroResponseDryRunMetrics(
  traces: readonly MicroResponseDryRunEvidenceTrace[],
): MicroResponseDryRunMetricsSummary;

declare function formatMicroResponseTraceForDebug(
  trace: MicroResponseDryRunEvidenceTrace,
): MicroResponseDryRunDebugSummary;

declare function validateMicroResponseTraceForTelemetry(
  trace: MicroResponseDryRunEvidenceTrace,
): MicroResponseDryRunTelemetryValidationResult;
```

Collector output must be a redaction-safe summary. It must not be a raw trace dump.

## 指标候选 / 12. Metrics Candidates

Future collector metrics may include:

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

These are counts over dry-run observation. They are not playback counts.

## 13. Latency / Streaming Vocabulary Relationship

DEC-080 / A4 already reserves Main Voice streaming metrics such as `time_to_first_audio_ms`, `inter_chunk_latency_ms`, `synthesis_time_ms`, `audio_duration_ms`, `route_head_latency_ms`, and `first_playable_at_ms`.

08P does not add audio latency measurement for micro-response because no micro-response audio is played, streamed, or transported here. A future collector may correlate dry-run trace time with already-governed Main Voice lifecycle observations, but it must not fabricate first-audio or playback metrics when no audio was played.

## Debug Console 边界 / 14. Debug Console Boundary

08P does not modify Debug Console.

A future Debug Console observer must:

- consume only redacted summaries
- avoid raw transcript, long user text, raw audio, audio paths, OPC paths, and OPC raw logs
- label dry-run actions as "would have" / "dry-run" evidence
- avoid language such as "played", "sent", "emitted", or "heard" unless a later playback contract makes that true
- require a future Owner kickoff and DEC / WP

## 红线 / 15. Redlines

DEC-086 locks these redlines:

- trace != playback
- metrics != runtime decision
- debug summary != client event
- dry-run allow != audio start
- no runtime implementation in 08P
- no trace collector implementation in 08P
- no Debug Console implementation in 08P
- no endpoint change
- no WebSocket schema change
- no `ServerMessage` / `ClientMessage` change
- no provider interface change
- no Unity integration
- no micro-response playback
- no audio mixer / ducking runtime
- no AEC / no-self-trigger runtime implementation
- no OPC execution
- no inference
- no audio generation
- no audio read
- no model download
- no NVIDIA NIM deployment, runtime, Docker, or model use
- no real speech, reference audio, `prompt_wav`, voice clone, adaptation, or fine-tune
- no audio binary, raw logs, or raw metrics in Git
- no Walla WEM touch
- no Google Drive mirror edit
- no frozen docs `Docs/00_*` through `Docs/26_*` modification

## 验收标准 / 16. Acceptance Criteria

This WP is complete when:

- `Docs/93_JOI_Voice_Micro_Response_Runtime_Trace_Metrics_DEC_zh.md` exists.
- `DECISION_LOG.md` contains `DEC-086`.
- `Docs/DOC_MANIFEST.json` registers Doc 93 and parses as JSON.
- `CHANGELOG.md` and `WORKING_ON.md` record the docs-only landing.
- No `src/**`, `public/**`, or `tests/**` diff exists.
- No endpoint, WebSocket schema, provider interface, client, Unity, OPC, audio, or runtime behavior changes exist.
- No audio is generated, read, staged, or committed.
- Walla WEM remains untouched.

## 后续 WP / 17. Follow-up WPs

Recommended next WP:

- `WP-VOICE-DUPLEX-08Q-MICRO-RESPONSE-TRACE-METRICS-COLLECTOR-IMPLEMENT`

Optional future WPs:

- `WP-VOICE-DUPLEX-08R-MICRO-RESPONSE-DEBUG-CONSOLE-TRACE-OBSERVER-DEC`
- `WP-VOICE-DUPLEX-08S-MICRO-RESPONSE-DEBUG-CONSOLE-TRACE-OBSERVER-IMPLEMENT`

08P must not automatically enter 08Q.

## 非主张 / 18. Non-claims

This DEC does not claim micro-response runtime is enabled, audio can play, a client contract exists, a Debug Console panel exists, AEC is solved, streaming micro-response transport exists, or JOI can safely overlap Main Voice with micro-response.

##

Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本文的双语格式覆盖。它不改变本文的 DEC 编号、decision status、technical conclusion、redlines、baseline、validation result 或 follow-up WP。

This addendum repairs bilingual format coverage only. It does not change this document's DEC number, decision status, technical conclusion, redlines, baseline, validation result, or follow-up WP.

### A. 问题 / Problem

DEC-086 的问题是是否可以把 dry-run evidence traces 聚合为 runtime trace metrics。

DEC-086 asks whether dry-run evidence traces may be aggregated into runtime trace metrics.

### B. 选项 / Options

本文原有 Options section 仍为权威记录；本附录不新增候选路线。Options 的治理含义是比较保守保留、内部抽象/metadata-only 路线、以及 endpoint / WebSocket / playback 等高风险路线，并明确哪些路线被接受、延后或拒绝。

The original Options section remains the authoritative record; this addendum adds no new candidate route. The governance meaning of the options is to compare conservative retention, internal-abstraction or metadata-only paths, and higher-risk endpoint / WebSocket / playback paths, then state which path is accepted, deferred, or rejected.

### C. 决策 / Decision

决策接受 internal-only metrics collector，输出 redaction-safe counters 和 breakdowns；它不调度、不播放、不发 client event。

The decision accepts an internal-only metrics collector that emits redaction-safe counters and breakdowns; it does not schedule, play audio, or emit client events.

### D. 红线 / Redlines

本文的红线继续有效：不得把 dry-run、metadata、debug summary 或 planning text 升级为 audio playback、client-visible event、runtime behavior、endpoint、WebSocket schema、provider interface、Unity integration、OPC execution、audio generation/read、real speech、reference audio、`prompt_wav`、voice clone/adaptation/fine-tune、Git binary 或 Walla WEM touch。

The document's redlines remain in force: dry-run evidence, metadata, debug summaries, or planning text must not be upgraded into audio playback, client-visible events, runtime behavior, endpoints, WebSocket schema, provider-interface changes, Unity integration, OPC execution, audio generation/read, real speech, reference audio, `prompt_wav`, voice clone/adaptation/fine-tune, Git binaries, or Walla WEM touch.

### E. 完成标准 / Acceptance Criteria

本文完成标准保持不变：决策边界已记录，follow-up WP 已明确，scope creep 被禁止，且任何进入实现、runtime、client contract 或 audio path 的工作都必须由后续 Owner kickoff / DEC 单独授权。

The acceptance criteria remain unchanged: the decision boundary is recorded, follow-up WPs are identified, scope creep is forbidden, and any work entering implementation, runtime, client contract, or audio paths must be separately authorized by a later Owner kickoff / DEC.

### F. 后续 / Follow-up

后续 Debug Console 或 runtime summary export 必须继续保持 summary-only。

Any later Debug Console or runtime summary export must remain summary-only.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `runtime trace metrics DEC` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `runtime trace metrics DEC`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：DEC 接受 dry-run metrics collector，记录 allow/suppress/delay/gate/no-candidate 等计数，不导出 user text、audio 或 playback claims。

The stable meaning of this document is that the DEC accepts a dry-run metrics collector for allow/suppress/delay/gate/no-candidate counters, without exporting user text, audio, or playback claims.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续 collector implementation 必须保持 redaction-safe 与 no-client-transport。

Follow-up collector implementation must remain redaction-safe and avoid client transport.
