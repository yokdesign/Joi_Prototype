# Doc 83 — JOI Voice Internal Streaming Audio Lifecycle Plan / JOI Voice 内部 Streaming Audio 生命周期计划

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc file | `Docs/83_JOI_Voice_Internal_Streaming_Audio_Lifecycle_Plan_zh.md` |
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

本文件的目的，是记录 `internal streaming audio lifecycle plan` 的稳定治理含义，并在不改变历史技术结论的前提下，使当前读者能先看到成对的中文正文与英文对应段落。

The purpose of this file is to record the stable governance meaning of the internal streaming audio lifecycle plan, while letting current readers first see paired Chinese body text and English counterpart paragraphs without changing the historical technical conclusion.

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

# 主阅读说明 / 83_JOI_Voice_Internal_Streaming_Audio_Lifecycle_Plan_zh

> 本文是 `WP-VOICE-RT-P-A4C-INTERNAL-STREAMING-AUDIO-LIFECYCLE-PLAN` 的 docs-only lifecycle plan。它只定义 Runtime 内部 Main Voice streaming audio 生命周期，不实现 transport，不修改 `src/**`、`public/**`、`tests/**`，不暴露 client contract，不改 WebSocket schema，不改 `ServerMessage` / `ClientMessage`，不改 provider interface，不新增 endpoint。
>
> This is the docs-only lifecycle plan for `WP-VOICE-RT-P-A4C-INTERNAL-STREAMING-AUDIO-LIFECYCLE-PLAN`. It defines only the Runtime-internal Main Voice streaming audio lifecycle. It implements no transport, changes no `src/**`, `public/**`, or `tests/**`, exposes no client contract, changes no WebSocket schema, changes no `ServerMessage` / `ClientMessage`, changes no provider interface, and adds no endpoint.

## 主阅读路径双语修复 / Main Reading Path Bilingual Repair (2026-06-04)

### 目的 / Purpose

本文规划 internal Main Voice audio lifecycle，用来表达 request、chunk、completion、failure、cancel、timeout、artifact fallback 与 latency metrics。它是 runtime-internal planning，不是 client-visible streaming transport。

This document plans an internal Main Voice audio lifecycle for request, chunk, completion, failure, cancel, timeout, artifact fallback, and latency metrics. It is runtime-internal planning, not client-visible streaming transport.

### 范围 / Scope

生命周期对象包括 `MainVoiceAudioRequest`、`MainVoiceAudioChunk`、`MainVoiceAudioCompleted`、`MainVoiceAudioFailed`、`MainVoiceAudioCancelled`、`MainVoiceAudioMetrics` 与 `MainVoiceAudioArtifactFallback`。这些对象只描述内部语义和 redaction-safe metadata。

Lifecycle objects include `MainVoiceAudioRequest`, `MainVoiceAudioChunk`, `MainVoiceAudioCompleted`, `MainVoiceAudioFailed`, `MainVoiceAudioCancelled`, `MainVoiceAudioMetrics`, and `MainVoiceAudioArtifactFallback`. These objects describe only internal semantics and redaction-safe metadata.

### 建议 / Recommendation

建议先实现 internal lifecycle skeleton，并保持 A3 artifact route 作为 offline-style fallback。NVIDIA TTS NIM 的 offline/streaming、chunk/completion 与 latency metrics 只作为工程参照，不引入 NVIDIA runtime。

The recommendation is to implement the internal lifecycle skeleton first while keeping the A3 artifact route as the offline-style fallback. NVIDIA TTS NIM offline/streaming, chunk/completion, and latency metrics are used only as engineering references, without introducing NVIDIA runtime.

### 红线 / Redlines

本文不改 WebSocket schema、endpoint、provider interface、Unity、Debug Console transport、runtime playback、micro-response、mixer、AEC、OPC、inference、audio generation、reference audio、voice clone、NIM、Docker 或 model download。

This document changes no WebSocket schema, endpoint, provider interface, Unity, Debug Console transport, runtime playback, micro-response, mixer, AEC, OPC, inference, audio generation, reference audio, voice clone, NIM, Docker, or model download.

### 验收 / Validation

验收标准是 lifecycle semantics、state machine、metadata、latency metrics、future gates 与 redlines 清晰，且任何 future implementation 仍需独立 WP 授权。

The acceptance criteria are that lifecycle semantics, state machine, metadata, latency metrics, future gates, and redlines are clear, and any future implementation still requires separate WP authorization.

### 后续 WP / Next WP

后续推荐进入 internal lifecycle implementation 或 pipeline wrapper plan，但 client-visible transport 必须继续等待独立 DEC。

The recommended next work is internal lifecycle implementation or pipeline wrapper planning, while client-visible transport must continue to wait for a separate DEC.

## 文档状态 / 1. Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/83_JOI_Voice_Internal_Streaming_Audio_Lifecycle_Plan_zh.md` |
| WP | `WP-VOICE-RT-P-A4C-INTERNAL-STREAMING-AUDIO-LIFECYCLE-PLAN` |
| Status | Operational · Lifecycle Plan · Non-frozen · Docs-only |
| Applicable Base | `63e8d23` (`dec(voice): decide streaming audio contract direction`) |
| Date | 2026-06-02 (UTC+8) |
| Execution side | Win11 / Codex GPT-5.5 → HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision basis | `DEC-080` / A4B Option C |
| Implementation scope | None in this WP |
| Frozen impact | None |

## 生命周期目的 / 2. Lifecycle Purpose

A4C 定义一个 Runtime 内部 Main Voice streaming audio lifecycle。目标不是立刻把音频 chunk 暴露给 browser、Unity 或 WebSocket client，而是在任何 client-visible contract 之前，先统一内部请求、chunk、完成、失败、取消、fallback 与指标词汇。

A4C defines a Runtime-internal Main Voice streaming audio lifecycle. The goal is not to expose audio chunks to the browser, Unity, or WebSocket clients immediately; the goal is to standardize internal request, chunk, completion, failure, cancellation, fallback, and metrics vocabulary before any client-visible contract.

为什么需要 internal lifecycle：

- A2/A3 已经能通过完整 WAV artifact 证明 offline-style transport，但不能表达 first audio、inter-chunk timing、chunk ordering 或 synthesis completion。
- A4B / DEC-080 已接受 Option C：先建立 internal chunk abstraction，暂缓 client schema。
- 直接实现 WebSocket audio chunk message 会同时触碰 `ServerMessage`、`ClientMessage`、client playback buffer、provider output shape、endpoint / binary-frame choice 与 Unity-facing boundary。
- Internal lifecycle 可先统一 evidence、metrics、adapter placement 与 fallback 规则，让后续 implementation WP 有清晰边界。

Why this lifecycle is needed:

- A2/A3 already prove offline-style transport through complete WAV artifacts, but they do not express first audio, inter-chunk timing, chunk ordering, or synthesis completion.
- A4B / DEC-080 accepted Option C: create the internal chunk abstraction first and defer client schema.
- Direct WebSocket audio chunk implementation would touch `ServerMessage`, `ClientMessage`, client playback buffering, provider output shape, endpoint / binary-frame choice, and Unity-facing boundaries at once.
- An internal lifecycle lets JOI standardize evidence, metrics, adapter placement, and fallback rules before a later implementation WP changes contracts.

A3 artifact route must remain. It is the offline-style fallback and debug evidence route: provider writes a complete runtime-local artifact, the existing `/audio/tts-audio/<sessionId>/<turnId>.wav` route serves it, and Debug Console probes it with `HEAD` before playback. This route remains useful for provider quality checks, Owner listening, regression evidence, and graceful fallback when streaming is unavailable or unauthorized.

A3 artifact route 仍必须保留。它是 offline-style fallback 与 debug evidence 路线：provider 写完整 runtime-local artifact，既有 `/audio/tts-audio/<sessionId>/<turnId>.wav` route 提供文件，Debug Console 用 `HEAD` 探测后播放。该路线继续用于 provider 质量检查、Owner 听感、回归证据，以及 streaming 不可用或未授权时的降级路径。

Client schema is deferred because current `tts_chunk` is text-first, `turn_finished` is a conversation-turn event rather than a synthesis-completion event, and the existing provider interface does not carry audio bytes or chunk metadata. A4C does not redefine those contracts.

Client schema 暂缓，因为当前 `tts_chunk` 是 text-first，`turn_finished` 是 conversation-turn event 而不是 synthesis-completion event，现有 provider interface 也不承载 audio bytes 或 chunk metadata。A4C 不重新定义这些 contract。

## 关系 / 3. Relationship With Existing A1-A4B

| 已有阶段 / Existing phase | A4C relationship |
| --- | --- |
| A1 OPC CosyVoice3 resident HTTP inference service | A1 provides the resident TTS service that can synthesize Main Voice audio. A4C does not call it, start it, probe it, or change it. |
| A2 HIMO `CosyVoiceTtsProvider` | A2 provides the current HIMO provider that calls A1 and writes full WAV artifacts. A4C treats it as the offline artifact provider and does not change `StreamingTTSProvider`. |
| A3 Main Voice audio artifact transport | A3 provides the current client-visible offline-style transport through the existing audio artifact route. A4C keeps it as fallback and debug evidence. |
| A4 Duplex TTS wiring plan | A4 established the offline vs streaming dual-mode direction and identified that streaming implementation needs DEC. |
| A4B / DEC-080 | A4B approved internal abstraction first, deferred client schema, and reserved chunk/completion metadata plus latency vocabulary. A4C expands that decision into a lifecycle plan. |

A4C only defines lifecycle semantics. It does not implement runtime streaming, does not change code, and does not authorize A4D implementation.

## 生命周期对象 / 4. Lifecycle Objects

The names below are conceptual internal object names. They are not current TypeScript types and must not be added to `src/**` in this WP.

以下名称是概念性内部对象名，不是当前 TypeScript 类型；本 WP 不得把它们加入 `src/**`。

### 主阅读说明 / 4.1 MainVoiceAudioRequest

Purpose: one internal request to synthesize Main Voice audio for a specific conversation turn or approved voice output.

| Field | Requirement |
| --- | --- |
| `request_id` | Required unique internal synthesis request id. |
| `session_id` | Required session id. |
| `turn_id` | Required turn id when tied to a conversation turn. |
| `provider` | Required provider label, for example `cosyvoice3-opc-artifact` or future provider names. |
| `text_length` | Required character length or normalized length of synthesized text. |
| `text_hash` | Required redaction-safe hash of text; raw private text must not be placed in generic lifecycle evidence. |
| `requested_at_ms` | Internal monotonic timestamp for request creation. |
| `output_intent` | `main_voice`; micro-response is out of scope. |
| `preferred_mode` | `artifact_only`, `streaming_candidate`, or `artifact_fallback_allowed`. |
| `audio_format` | Requested / expected format when known, for example `wav` or future chunk format. |
| `sample_rate` | Requested / expected sample rate when known. |
| `channels` | Requested / expected channel count when known. |

### 主阅读说明 / 4.2 MainVoiceAudioChunk

Purpose: one internal ordered audio chunk belonging to a `MainVoiceAudioRequest`. In A4C this is lifecycle design only; no bytes are emitted over WebSocket.

| Field | Requirement |
| --- | --- |
| `request_id` | Required. |
| `session_id` | Required. |
| `turn_id` | Required when tied to a conversation turn. |
| `provider` | Required. |
| `chunk_index` | Required; zero-based vs one-based convention must be locked before implementation. |
| `is_last_chunk` | Required boolean. |
| `audio_format` | Required when audio is materialized. |
| `sample_rate` | Required when audio is materialized. |
| `channels` | Required when audio is materialized. |
| `byte_length` | Required when bytes or a chunk file are materialized. |
| `audio_duration_ms` | Chunk duration or cumulative duration; exact convention must be locked before implementation. |
| `emitted_at_ms` | Internal monotonic timestamp. |
| `inter_chunk_latency_ms` | Required after the first chunk when measured; unavailable for the first chunk. |

### 主阅读说明 / 4.3 MainVoiceAudioCompleted

Purpose: internal completion record for a synthesis lifecycle. It is not the same as `turn_finished`.

| Field | Requirement |
| --- | --- |
| `request_id` | Required. |
| `session_id` | Required. |
| `turn_id` | Required when tied to a conversation turn. |
| `provider` | Required. |
| `total_audio_chunks` | Required when chunking occurred; may be `1` for artifact-only normalization. |
| `text_length` | Required. |
| `text_hash` | Required. |
| `audio_format` | Required if audio was produced. |
| `sample_rate` | Required if audio was produced. |
| `channels` | Required if audio was produced. |
| `byte_length` | Required total byte length if audio was produced. |
| `synthesis_time_ms` | Required measured provider synthesis time when available. |
| `audio_duration_ms` | Required when audio was produced. |
| `rtf` | Required when both synthesis time and audio duration are available. |
| `time_to_first_audio_ms` | Required for streaming; unavailable for pure artifact-only unless measured as first available audio. |
| `first_playable_at_ms` | Required only when measured by route/client path. |
| `artifact_url` / `artifact_path` | Required if artifact fallback or artifact-only route was used. |
| `stop_reason` | Required closed reason, for example `completed`. |

### 主阅读说明 / 4.4 MainVoiceAudioFailed

Purpose: internal failure record when synthesis or audio preparation cannot produce usable Main Voice audio.

| Field | Requirement |
| --- | --- |
| `request_id` | Required. |
| `session_id` | Required. |
| `turn_id` | Required when tied to a conversation turn. |
| `provider` | Required. |
| `error_code` | Required closed code, for example `provider_timeout`, `provider_unreachable`, `synthesis_failed`, `artifact_write_failed`, `invalid_audio`, or `route_unavailable`. |
| `stop_reason` | Required, for example `failed`. |
| `synthesis_time_ms` | Required if measured before failure. |
| `time_to_first_audio_ms` | Required if failure happened after first chunk; otherwise unavailable. |
| `artifact_path` | Only if a partial or failed artifact exists and governance allows recording the path. |

### 主阅读说明 / 4.5 MainVoiceAudioCancelled

Purpose: internal cancellation record when runtime policy or user interruption cancels a pending or active Main Voice synthesis lifecycle.

| Field | Requirement |
| --- | --- |
| `request_id` | Required. |
| `session_id` | Required. |
| `turn_id` | Required when tied to a conversation turn. |
| `provider` | Required. |
| `stop_reason` | Required closed reason, for example `barge_in`, `turn_superseded`, `session_closed`, `owner_stop`, or `provider_cancelled`. |
| `cancelled_at_ms` | Internal monotonic timestamp. |
| `chunks_emitted` | Required count if any chunks existed internally. |
| `artifact_path` | Only if a complete or partial fallback artifact exists and is allowed to be referenced. |

### 主阅读说明 / 4.6 MainVoiceAudioMetrics

Purpose: one internal metrics bundle that can be attached to completed, failed, cancelled, or fallback outcomes.

| Metric | Requirement |
| --- | --- |
| `synthesis_time_ms` | Provider request start → synthesis complete or failure. |
| `audio_duration_ms` | Playable audio duration. |
| `rtf` | `synthesis_time_ms / audio_duration_ms`; unavailable if either input is unavailable. |
| `time_to_first_audio_ms` | Provider request start → first audio chunk available. |
| `inter_chunk_latency_ms` | Array or summary for consecutive chunk deltas. |
| `route_head_latency_ms` | Client/debug `HEAD` start → artifact route response. |
| `first_playable_at_ms` | Request/turn start → client/debug surface has playable source. |

Metrics must be measured. Missing values must be represented as unavailable / absent, not fabricated as zero.

### 主阅读说明 / 4.7 MainVoiceAudioArtifactFallback

Purpose: normalize A3 artifact-only transport as a first-class fallback outcome without pretending it is realtime streaming.

| Field | Requirement |
| --- | --- |
| `request_id` | Required. |
| `session_id` | Required. |
| `turn_id` | Required. |
| `provider` | Required. |
| `artifact_path` | Required internal filesystem path when available. |
| `artifact_url` | Required client-visible URL only when using the existing A3 route. |
| `audio_format` | Required. |
| `sample_rate` | Required if known. |
| `channels` | Required if known. |
| `byte_length` | Required if known. |
| `audio_duration_ms` | Required if measured. |
| `synthesis_time_ms` | Required if measured. |
| `route_head_latency_ms` | Required only if measured by client/debug path. |
| `first_playable_at_ms` | Required only if measured. |
| `stop_reason` | `artifact_fallback` or `artifact_only_completed`. |

## 状态机 / 5. State Machine

A4C recommends the following internal Main Voice audio lifecycle states. These states are not `DuplexStateName` values and must not be added to public runtime schema in this WP.

| State | Meaning | Allowed next states |
| --- | --- | --- |
| `requested` | Runtime accepted an internal Main Voice audio request. | `provider_starting`, `cancelled` |
| `provider_starting` | Provider adapter or artifact path preparation begins. | `first_chunk_pending`, `artifact_fallback`, `failed`, `cancelled`, `timed_out` |
| `first_chunk_pending` | Streaming-capable path is waiting for first audio; artifact-only path may normalize this as waiting for first playable artifact. | `chunking`, `artifact_fallback`, `failed`, `cancelled`, `timed_out` |
| `chunking` | One or more internal audio chunks are available or being emitted internally. | `chunking`, `completed`, `artifact_fallback`, `failed`, `cancelled`, `timed_out` |
| `completed` | Synthesis lifecycle completed successfully with final metrics. | terminal |
| `failed` | Synthesis lifecycle failed and no authorized fallback succeeded. | terminal |
| `cancelled` | Request was cancelled by runtime policy, session closure, interruption, or owner/operator stop. | terminal |
| `artifact_fallback` | Streaming path unavailable or unauthorized; complete artifact route is used as fallback / debug evidence. | `completed`, `failed`, `cancelled`, `timed_out` |
| `timed_out` | Provider or route wait exceeded the authorized timeout. | `artifact_fallback`, `failed`, `cancelled` |

Recommended transition discipline:

- `turn_finished` remains the conversation-turn lifecycle event.
- `completed` in this lifecycle means TTS synthesis lifecycle completed, not conversation turn completed.
- `artifact_fallback` is explicit, not hidden inside `completed`.
- `timed_out` distinguishes provider timeout from route/playback timeout in future metrics.
- `cancelled` preserves `stop_reason` so interruption and owner-stop evidence are not collapsed.

## 必需元数据 / 6. Required Metadata

A4C reserves the following required metadata vocabulary for future internal implementation. Exact TypeScript names and optionality must be locked in a later implementation WP.

| Metadata | A4C rule |
| --- | --- |
| `request_id` | Required on every lifecycle object. |
| `session_id` | Required whenever a session exists. |
| `turn_id` | Required for Main Voice tied to a conversation turn. |
| `provider` | Required provider label. |
| `chunk_index` | Required on chunks; convention must be consistent. |
| `is_last_chunk` | Required on chunks. |
| `text_length` | Required on request/completion; raw text should not be repeated in chunk metadata. |
| `text_hash` | Required redaction-safe hash for correlation; hash algorithm / salt policy requires future implementation decision. |
| `audio_format` | Required when audio is produced or requested. |
| `sample_rate` | Required when known; do not fabricate if provider does not report it. |
| `channels` | Required when known. |
| `byte_length` | Required when bytes or artifact size are known. |
| `artifact_url` | Allowed only for existing A3 artifact route or future authorized route. |
| `artifact_path` | Allowed only for runtime-local / evidence-local path, not public logs by default. |
| `synthesis_time_ms` | Required if measured. |
| `audio_duration_ms` | Required if measured. |
| `rtf` | Required if computable from measured values. |
| `time_to_first_audio_ms` | Required for future streaming; unavailable for current artifact-only path unless measured as first available audio. |
| `inter_chunk_latency_ms` | Required for future streaming; absent for single artifact-only output. |
| `first_playable_at_ms` | Required only when measured by route/client/debug path. |
| `error_code` | Required for failures; must be closed-set in implementation. |
| `stop_reason` | Required for completed / failed / cancelled / fallback outcomes. |

Metadata governance:

- Metadata must be redaction-safe.
- Raw private user text must not be copied into generic audio lifecycle evidence.
- Audio bytes, WAV files, model weights, or binary chunks must not enter Git.
- `artifact_path` stays runtime-local or evidence-local and must not imply public availability.
- Missing metrics are unavailable, not zero.

## NVIDIA 设计吸收 / 7. NVIDIA Design Absorption

A4C absorbs NVIDIA TTS NIM ideas only as engineering reference.

| NIM-style idea | A4C absorption |
| --- | --- |
| Offline vs streaming dual mode | A3 artifact route is modeled as offline-style artifact fallback; future internal chunks model streaming-style lifecycle. |
| `speech.data`-like chunk event | Internal `MainVoiceAudioChunk` is the JOI-owned conceptual equivalent. No WebSocket event is added. |
| `speech.completed`-like completion event | Internal `MainVoiceAudioCompleted` is the JOI-owned conceptual equivalent. It does not replace `turn_finished`. |
| First-chunk latency | Reserved as `time_to_first_audio_ms`. |
| Inter-chunk latency | Reserved as `inter_chunk_latency_ms`. |
| Completion metadata | Reserved in `MainVoiceAudioCompleted` and `MainVoiceAudioMetrics`. |

A4C explicitly does not absorb:

- zero-shot voice cloning.
- audio prompt.
- reference audio.
- real user voice.
- NVIDIA runtime.
- NVIDIA TTS NIM deployment.
- Docker / NGC workflow.
- model download.
- vendor API call or vendor key.

## 关系 / 8. Relationship With Micro-response

A4C only handles Main Voice. It does not define a micro-response channel.

A4C 只处理 Main Voice，不定义 micro-response channel。

Required separation:

- Micro-response remains asset-first per Doc 58.
- Micro-response must not be implemented inside the Main Voice lifecycle.
- Main Voice chunking must not become a hidden path for `嗯`, soft laugh, breath, or pause-fill assets.
- A4C does not implement mixer, ducking, AEC, no-self-trigger, co-laughter, or micro-response scheduling.
- Docs 53-58 remain the design bundle for realtime co-presence / micro-response / AEC, but A4C does not promote their candidate event names into runtime schema.

## 未来实施 gates / 9. Future Implementation Gates

The following require future DEC or explicit Owner authorization before implementation:

| Future change | Gate |
| --- | --- |
| Modify provider interface | Future DEC or DEC-080 implementation extension. |
| Modify `ServerMessage` / `ClientMessage` | Future client contract DEC. |
| Add WebSocket audio chunk contract | Future streaming client contract DEC. |
| Add client-facing endpoint | Future endpoint / transport DEC. |
| Add Debug Console streaming observer | Owner UI WP; DEC if it changes runtime schema or endpoint. |
| Add Unity playback contract | Separate Unity-facing contract DEC. |
| Implement audio mixer | Separate mixer/runtime DEC. |
| Implement AEC / no-self-trigger | Separate AEC/no-self-trigger DEC or implementation kickoff after DEC. |
| Implement micro-response channel | Separate micro-response / mixer / AEC DEC. |
| NVIDIA NIM OPC spike | Separate Owner kickoff + DEC; not authorized by A4C. |

## 验收标准 / 10. Acceptance Criteria

A4C is complete only if:

- A docs-only lifecycle plan is added.
- `Docs/DOC_MANIFEST.json` parses successfully.
- No `src/**`, `public/**`, or `tests/**` files are modified.
- No endpoint, WebSocket schema, `ServerMessage`, `ClientMessage`, or provider interface is changed.
- No runtime streaming is implemented.
- No OPC execution, inference, audio generation, model download, NVIDIA runtime, NIM, Docker, real speech, reference audio, `prompt_wav`, voice clone, adaptation, or fine-tune occurs.
- Walla WEM remains untouched.
- Frozen docs `Docs/00_*` through `Docs/26_*` remain untouched.
- `git diff --check` passes.
- `git diff --cached --check` passes if staged.
- `npm run after:verify` passes.
- Build and unit tests pass if run by repo convention.

## 红线 / 11. Redlines and Non-claims

This WP does not implement streaming audio. It does not add `MainVoiceAudioRequest` or any other object to code. It does not expose client contract. It does not reinterpret `tts_chunk` as audio. It does not reinterpret `turn_finished` as synthesis completion. It does not connect Unity. It does not implement micro-response, audio mixer, AEC, or no-self-trigger. It does not touch OPC. It does not run inference or generate audio. It does not deploy NVIDIA NIM. It does not use Docker. It does not download models. It does not use real speech, reference audio, prompt audio, or `prompt_wav`. It does not do voice clone, speaker adaptation, or fine-tune. It does not touch Walla WEM or the Google Drive mirror.

本文不实现 streaming audio，不把 `MainVoiceAudioRequest` 或任何对象加入代码，不暴露 client contract，不把 `tts_chunk` 重新解释为 audio，不把 `turn_finished` 重新解释为 synthesis completion，不接 Unity，不实现 micro-response / audio mixer / AEC / no-self-trigger，不触 OPC，不运行 inference，不生成 audio，不部署 NVIDIA NIM，不 Docker，不下载模型，不使用 real speech / reference audio / prompt audio / `prompt_wav`，不做 voice clone / speaker adaptation / fine-tune，不触 Walla WEM，不编辑 Google Drive mirror。

## 推荐下一 WP / 12. Recommended Next WPs

1. `WP-VOICE-RT-P-A4D-INTERNAL-STREAMING-AUDIO-LIFECYCLE-IMPLEMENT`
   - Only after explicit Owner implementation kickoff.
   - May add internal-only lifecycle types/adapters if authorized.
   - Must not expose client schema.

2. `WP-VOICE-RT-P-A5-OFFLINE-DUPLEX-SMOKE-RUNBOOK`
   - Exercise the current A2/A3 artifact route in a controlled dev smoke if runtime env/tunnel is authorized.
   - No schema change.

3. `WP-VOICE-RT-P-A6-STREAMING-CLIENT-CONTRACT-DEC`
   - Decide outward transport: WebSocket JSON, WebSocket binary, SSE, HTTP chunked route, or artifact-only.
   - Required before any client-visible streaming implementation.

4. `WP-VOICE-DUPLEX-MICRO-RESPONSE-MIXER-AEC-DEC`
   - Separate DEC for micro-response, mixer, ducking, AEC, and no-self-trigger.

5. `WP-VOICE-NVIDIA-NIM-REFERENCE-SPIKE-DEC`（optional, only if Owner explicitly requests）
   - Design/reference spike only unless a separate DEC authorizes runtime/deployment.
   - A4C does not authorize NIM, Docker, NGC, or model download.

## 交叉引用 / 13. Cross-references

- `DECISION_LOG.md` DEC-080 — Streaming audio contract direction.
- `Docs/82_JOI_Voice_Streaming_Audio_Contract_DEC_zh.md` — A4B DEC accepting Option C.
- `Docs/81_JOI_Voice_A4_Duplex_TTS_Wiring_Plan_zh.md` — A4 wiring plan and DEC-needed determination.
- `Docs/77_JOI_Voice_Runtime_Integration_Plan_zh.md` — A1/A2/A3/A4 voice runtime integration framework.
- `Docs/Manual_Test_Records/2026-06-02_wp-voice-rt-p-a1-opc-inference-service_cosyvoice3-service.md` — A1 evidence.
- `Docs/Manual_Test_Records/2026-06-02_wp-voice-rt-p-a2-cosyvoice-tts-provider_cosyvoice-provider.md` — A2 evidence.
- `Docs/Manual_Test_Records/2026-06-02_wp-voice-rt-p-a3-audio-transport_main-voice-artifact-route.md` — A3 evidence.
- `Docs/53_JOI_Voice_Realtime_CoPresence_Design.md` through `Docs/58_JOI_Voice_Synthetic_Micro_Response_Asset_Plan.md` — realtime co-presence / micro-response / AEC design bundle.
- `src/types.ts` and `src/providers/interfaces.ts` — current contracts; not modified by A4C.

文档结束 / End of document.

##

Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本文的双语格式覆盖。它不改变本文的 technical conclusion、status、baseline、validation result、artifact status、redlines 或 follow-up WP。

This addendum repairs bilingual format coverage only. It does not change this document's technical conclusion, status, baseline, validation result, artifact status, redlines, or follow-up WP.

### A. 核心含义 / Core Meaning

本文把 DEC-080 Option C 展开为 internal Main Voice audio lifecycle plan，用于统一 future request、chunk、completion、failure、cancel 与 artifact fallback 语义。

This document expands DEC-080 Option C into an internal Main Voice audio lifecycle plan that standardizes future request, chunk, completion, failure, cancel, and artifact-fallback semantics.

### B. 边界 / Boundaries

本文不改变 runtime contract，不实现 streaming，也不让 lifecycle object 进入 client-visible schema。

It does not change the runtime contract, implement streaming, or expose lifecycle objects through client-visible schema.

### C. 红线 / Redlines

本文仍保持 docs-only / evidence-only / plan-only 边界；除非原文已经明确授权，否则不得把本文内容升级为 runtime behavior、endpoint、WebSocket schema、provider interface、Unity integration、OPC execution、audio generation/read、real speech、reference audio、`prompt_wav`、Git binary 或 Walla WEM touch。

This document keeps its docs-only / evidence-only / plan-only boundary. Unless the original document explicitly authorized it, its content must not be upgraded into runtime behavior, endpoint changes, WebSocket schema changes, provider-interface changes, Unity integration, OPC execution, audio generation/read, real speech, reference audio, `prompt_wav`, Git binaries, or Walla WEM touch.

### D. 后续 / Follow-up

实现 lifecycle primitive 仍需独立 Owner kickoff。

Implementing the lifecycle primitive still requires a separate Owner kickoff.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `internal streaming audio lifecycle plan` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `internal streaming audio lifecycle plan`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：内部 Main Voice audio lifecycle 只保留 request/chunk/completion/failure/cancel/metrics 语义，不成为 client-visible transport。

The stable meaning of this document is that the internal Main Voice audio lifecycle keeps only request/chunk/completion/failure/cancel/metrics semantics and does not become client-visible transport.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续 skeleton implementation 仍必须保持 internal-only、redaction-safe 与 schema-neutral。

The follow-up skeleton implementation must remain internal-only, redaction-safe, and schema-neutral.
