# Doc 81 — JOI Voice A4 Duplex TTS Wiring Plan / JOI Voice A4 Duplex TTS 接线计划

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc file | `Docs/81_JOI_Voice_A4_Duplex_TTS_Wiring_Plan_zh.md` |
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

本文件的目的，是记录 `duplex TTS wiring plan` 的稳定治理含义，并在不改变历史技术结论的前提下，使当前读者能先看到成对的中文正文与英文对应段落。

The purpose of this file is to record the stable governance meaning of the duplex TTS wiring plan, while letting current readers first see paired Chinese body text and English counterpart paragraphs without changing the historical technical conclusion.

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

# 81_JOI_Voice_A4_Duplex_TTS_Wiring_Plan_zh

> 本文是 `WP-VOICE-RT-P-A4-DUPLEX-TTS-WIRING-PLAN` 的 docs-only wiring plan。A4 **不是实现 WP**：不修改 `src/**`、不改 WebSocket schema、不改 `ServerMessage` / `ClientMessage`、不改 provider interface、不新增 endpoint、不接 Unity、不启动 OPC、不运行推理、不生成音频。
>
> This document is the docs-only wiring plan for `WP-VOICE-RT-P-A4-DUPLEX-TTS-WIRING-PLAN`. A4 is **not an implementation WP**: it changes no `src/**`, no WebSocket schema, no `ServerMessage` / `ClientMessage`, no provider interface, no endpoint, no Unity integration, no OPC execution, no inference, and no audio generation.

## 1. 文档状态 / Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/81_JOI_Voice_A4_Duplex_TTS_Wiring_Plan_zh.md` |
| 状态 / Status | Operational · Wiring Plan · Non-frozen · Docs-only |
| WP | `WP-VOICE-RT-P-A4-DUPLEX-TTS-WIRING-PLAN` |
| Applicable Base | `95a2540` (`feat(voice): add main voice audio artifact transport`) |
| 日期 / Date | 2026-06-02 (UTC+8) |
| 执行端 / Execution side | Win11 / Codex GPT-5.5 → HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | Plan-only; implementation HARD STOP for streaming until DEC |
| NVIDIA scope | Design reference only; no NVIDIA runtime / NIM deployment / Docker / model download |

## 2. 一句话结论 / One-line Conclusion

A4 的结论是“双轨”：短期 Main Voice 继续走 A3 的 **offline-style artifact route**；未来 realtime Main Voice 必须预留 **streaming-style chunk transport**，但实际实现会触发 `ServerMessage` / provider interface / endpoint 边界，必须先走 DEC。

A4 concludes with a two-track plan: short-term Main Voice continues through A3's **offline-style artifact route**; future realtime Main Voice should reserve a **streaming-style chunk transport**, but implementing it would cross `ServerMessage` / provider-interface / endpoint boundaries and therefore requires a DEC first.

## 3. 当前 contract 审计 / Current Contract Audit

当前 runtime contract 仍是 text-first：`StreamingTTSProvider.streamSpeak(sessionId, turnId, text, onChunk)` 的 callback 只传 `chunk: string`、`isFinal`、`timestamp`。`ServerMessage.type = "tts_chunk"` 的 payload 也只包含 `{ turnId, text, isFinal, playbackState }`，没有 audio bytes、audio URL、chunk metadata 或 streaming completion metadata。`turn_finished` 只携带 turn 完成状态、assistantText、transcript 和 responsePayload。

The current runtime contract remains text-first: `StreamingTTSProvider.streamSpeak(sessionId, turnId, text, onChunk)` only emits `chunk: string`, `isFinal`, and `timestamp`. `ServerMessage.type = "tts_chunk"` likewise carries only `{ turnId, text, isFinal, playbackState }`, with no audio bytes, audio URL, chunk metadata, or streaming completion metadata. `turn_finished` carries turn completion status, assistantText, transcript, and responsePayload.

A2 `CosyVoiceTtsProvider` 已经能把 OPC 返回 WAV 写入 gitignored `artifacts/tts-audio/<sessionId>/<turnId>.wav`，并保持 text-only `tts_chunk` contract。A3 已经让 Debug Console 在 `turn_finished` 后用既有 `sessionId + turnId` 推导 `/audio/tts-audio/<sessionId>/<turnId>.wav`，经 `HEAD` 探测后用 visible `<audio>` 控件播放。

A2's `CosyVoiceTtsProvider` already writes OPC-returned WAV bytes to gitignored `artifacts/tts-audio/<sessionId>/<turnId>.wav` while preserving the text-only `tts_chunk` contract. A3 already lets the Debug Console derive `/audio/tts-audio/<sessionId>/<turnId>.wav` from the existing `sessionId + turnId` after `turn_finished`, probe it with `HEAD`, and play it through visible `<audio>` controls.

## 4. NVIDIA TTS NIM 设计参照吸收 / NVIDIA TTS NIM Reference Absorption

本文只吸收 Owner 提供的 NVIDIA TTS NIM 工程亮点作为设计参照，不把 NVIDIA runtime、NIM service、Docker image、模型权重、API 调用、vendor key 或任何外部部署引入 JOI。

This document only absorbs the Owner-provided NVIDIA TTS NIM engineering highlights as design references. It introduces no NVIDIA runtime, NIM service, Docker image, model weights, API calls, vendor keys, or external deployment into JOI.

| NIM-style idea / 设计点 | JOI A4 absorption / A4 吸收方式 | Current action / 当前动作 |
| --- | --- | --- |
| Offline vs Streaming dual mode | A3 artifact route = offline-style transport; future realtime voice = streaming-style chunk transport | Docs-only planning; no runtime change |
| `speech.data`-like server event | Future chunk event concept for audio bytes or playable audio chunk references | DEC-required; not implemented |
| `speech.completed`-like completion event | Future explicit synthesis-completion event with final metrics | DEC-required; not implemented |
| Chunk metadata | Reserve `request_id`, `chunk_index`, `is_last_chunk`, `total_audio_chunks`, `text_length`, `synthesis_time_ms`, `audio_duration_ms`, `rtf` | Plan field list only |
| Latency metrics | Reserve `time_to_first_audio_ms`, `inter_chunk_latency_ms`, `synthesis_time_ms`, `audio_duration_ms`, `route_head_latency_ms`, `first_playable_at_ms` | Plan metric list only |
| Voice cloning / prompt audio | Explicitly rejected | No reference audio; no prompt_wav; no clone/adaptation/fine-tune |

## 5. 双模式路线 / Dual-mode Route

### 5.1 Offline-style route（当前可用）

Offline-style route 是当前允许的短期路径：TTS provider 完整合成一段 WAV → runtime-local artifact 落盘 → 现有 `/audio/tts-audio/<sessionId>/<turnId>.wav` route 只读提供 → 客户端在 `turn_finished` 后以 `HEAD` 检测并播放。这个路径不新增 endpoint，不改变 WS schema，不传输二进制 WebSocket frame，不接 Unity。

The offline-style route is the current allowed short-term path: the TTS provider synthesizes one complete WAV → writes a runtime-local artifact → the existing `/audio/tts-audio/<sessionId>/<turnId>.wav` route serves it read-only → the client probes and plays it after `turn_finished`. This path adds no endpoint, changes no WS schema, sends no binary WebSocket frame, and does not connect Unity.

A4 对 offline route 的建议是继续把它作为 Main Voice 的 dev/debug transport，用于验证 provider 质量、route health、playback readiness、A2/A3 稳定性，以及 Owner 主观听感流程。它不是 realtime co-presence；它是可治理、可回退、可审计的音频落盘回放路径。

A4 recommends keeping the offline route as the Main Voice dev/debug transport for validating provider quality, route health, playback readiness, A2/A3 stability, and Owner listening workflows. It is not realtime co-presence; it is a governable, fallback-friendly, auditable artifact playback path.

### 5.2 Streaming-style route（未来预留，DEC required）

Streaming-style route 是未来 realtime Main Voice 的目标形态：服务端在合成过程中逐块发出 audio chunk event，并在最后发出 completion event。该路线能够降低 perceived latency、支持 time-to-first-audio 指标、暴露 inter-chunk latency，并为未来更真实的 co-presence 语音做准备。

The streaming-style route is the future target for realtime Main Voice: the server emits audio chunk events during synthesis and emits a completion event at the end. This can lower perceived latency, expose time-to-first-audio and inter-chunk latency, and prepare for more realistic co-presence voice.

但是，在当前仓库中，streaming-style route **不能**在 A4 内实现。它至少需要新增或改变以下任一项：`ServerMessage` union、新的 server event discriminant、provider callback shape、client playback buffer contract，或一个新的 streaming endpoint/SSE/WebSocket binary route。根据 Owner 红线，实际实现必须 HARD STOP 并走 DEC。

However, in the current repository, the streaming-style route **cannot** be implemented inside A4. It would require at least one of the following: `ServerMessage` union changes, a new server event discriminant, provider callback shape changes, a client playback-buffer contract, or a new streaming endpoint/SSE/WebSocket binary route. Per Owner redline, actual implementation must HARD STOP and go through DEC first.

## 6. Future Event Semantics（设计草案，非实现）

> 注意：本节是 future DEC 的候选语义，不是当前 schema。不得据此修改 `src/types.ts` 或客户端协议。
>
> Note: this section is a future-DEC candidate semantic shape, not the current schema. It must not be used to modify `src/types.ts` or the client protocol in this WP.

### 6.1 Audio chunk event（类似 `speech.data`）

候选语义：每个 chunk event 表示同一 request 的一个可排序 audio chunk。payload 的核心不是文本，而是音频 chunk 或可播放 chunk reference。必须包含 metadata，至少覆盖：

Candidate semantic: each chunk event represents one sortable audio chunk for the same request. The payload is audio chunk data or a playable chunk reference, not text. Metadata must include at least:

```text
request_id
chunk_index
is_last_chunk
total_audio_chunks
text_length
synthesis_time_ms
audio_duration_ms
rtf
```

### 6.2 Completion event（类似 `speech.completed`）

候选语义：completion event 表示该 request 的 synthesis stream 完成，包含 final summary、total chunks、最终 audio duration、synthesis time、RTF、错误/降级状态、artifact fallback path（如有）。它不能替代 `turn_finished`；它是 TTS synthesis lifecycle 的完成事件，而 `turn_finished` 是 conversation turn lifecycle 的完成事件。

Candidate semantic: the completion event marks completion of the synthesis stream for a request and includes final summary, total chunks, final audio duration, synthesis time, RTF, error/degradation status, and artifact fallback path if any. It must not replace `turn_finished`; it completes the TTS synthesis lifecycle, while `turn_finished` completes the conversation-turn lifecycle.

## 7. Latency Metrics Plan

A4 建议把 voice latency 分成 synthesis、route、playback 三层，不把它们混成一个模糊总延迟。

A4 recommends separating voice latency into synthesis, route, and playback layers instead of collapsing them into one vague latency number.

| Metric | Layer | Definition / 定义 | Current availability |
| --- | --- | --- | --- |
| `time_to_first_audio_ms` | streaming synthesis | request accepted → first audio chunk available | Future streaming only; DEC required |
| `inter_chunk_latency_ms` | streaming synthesis | delta between consecutive audio chunks | Future streaming only; DEC required |
| `synthesis_time_ms` | synthesis | provider request start → synthesis complete | A1/A2 can approximate offline; future standardized metric requires DEC if emitted over WS |
| `audio_duration_ms` | output | playable audio duration | A1/A2 metrics exist out-of-band; future WS emission requires DEC |
| `route_head_latency_ms` | artifact route | client HEAD start → HEAD response received | A3 debug client can measure locally in future UI-only work, but schema emission requires DEC |
| `first_playable_at_ms` | playback | turn/request start → client has a playable audio source | Future client metric; publishing to runtime/WS requires DEC |

## 8. DEC Need / HARD STOP 判定

A4 的关键判定：**任何 realtime streaming chunk transport 实现都需要 DEC**。

A4's key determination: **any realtime streaming chunk transport implementation requires a DEC**.

原因：当前 `ServerMessage` 没有 audio chunk event；`tts_chunk` 是 text chunk，不是 audio chunk；provider interface 的 callback shape 无法携带 audio bytes、chunk metadata、request_id、RTF 或 completion summary；现有 `/audio/tts-audio/` route 是 file artifact route，不是 streaming endpoint。若实现 `speech.data` / `speech.completed` 风格语义，必须修改 schema/interface 或新增 endpoint 中至少一项。

Reason: the current `ServerMessage` has no audio chunk event; `tts_chunk` is text chunking, not audio chunking; the provider-interface callback cannot carry audio bytes, chunk metadata, request_id, RTF, or completion summary; the existing `/audio/tts-audio/` route is a file artifact route, not a streaming endpoint. Implementing `speech.data` / `speech.completed`-style semantics would require at least one schema/interface modification or a new endpoint.

因此，本 WP 只允许输出 wiring plan。后续若 Owner 要进入实现，推荐先启动 `WP-VOICE-RT-P-A4B-STREAMING-AUDIO-CONTRACT-DEC`，明确以下问题：

Therefore, this WP may only output a wiring plan. If Owner wants implementation later, first start `WP-VOICE-RT-P-A4B-STREAMING-AUDIO-CONTRACT-DEC` to decide:

- 是否新增 `ServerMessage` discriminants（例如 `speech_data` / `speech_completed` 或其他 JOI 命名，而不是直接偷渡到 `tts_chunk`）。
- 是否扩展 `StreamingTTSProvider`，还是新增 `StreamingAudioTTSProvider` adapter，避免破坏现有 mock/openrouter/cosyvoice providers。
- audio chunk 是 WebSocket JSON base64、WebSocket binary、SSE、HTTP chunked stream，还是仍保持 artifact-only。
- metadata 与 latency metrics 的 exact schema、redaction、MTRS evidence、测试门槛。
- Unity / product renderer 是否参与；如果参与，必须单独授权 Unity-facing contract。

## 9. Redlines

本 A4 以及后续 DEC 前置阶段必须遵守：

- 不吸收 zero-shot voice cloning。
- 不使用 audio prompt / prompt_wav / reference audio。
- 不读取真实语音。
- 不做 voice clone / adaptation / fine-tune。
- 不引入 NVIDIA runtime。
- 不部署 NVIDIA TTS NIM。
- 不使用 Docker。
- 不下载模型。
- 不运行推理，不生成音频。
- 不新增 endpoint。
- 不改 WebSocket schema。
- 不改 `ServerMessage` / `ClientMessage`。
- 不改 provider interface。
- 不接 Unity。
- 不实现 micro-response / mixer / AEC。
- 不触 Walla WEM，不编辑 Google Drive mirror，不修改 frozen docs `Docs/00_*` 到 `Docs/26_*`。

## 10. Recommended Next WPs

| Priority | WP | Purpose | DEC? |
| --- | --- | --- | --- |
| 1 | `WP-VOICE-RT-P-A4B-STREAMING-AUDIO-CONTRACT-DEC` | Decide streaming event schema, provider/interface strategy, transport shape, metrics schema, and renderer boundary | Yes |
| 2 | `WP-VOICE-RT-P-A5-OFFLINE-DUPLEX-SMOKE-RUNBOOK` | Run existing A2/A3 offline artifact route in a controlled dev smoke without code changes, if runtime env/tunnel is authorized | No schema DEC if no code/contract change |
| 3 | `WP-VOICE-RT-P-A6-VOICE-LATENCY-METRICS-PLAN` | Standardize offline + streaming metrics evidence across A1/A2/A3 and future DEC | Maybe, only if emitted over runtime contract |

## 11. 完成标准 / Acceptance Criteria

A4 完成标准：

- 明确 offline-style 与 streaming-style 的边界。
- 把 NVIDIA TTS NIM 工程亮点吸收为 design reference only。
- 明确列出 future streaming event metadata 与 latency metrics。
- 明确拒绝 zero-shot voice cloning / audio prompt / reference audio / real speech / clone / adaptation / fine-tune。
- 明确判定 realtime streaming implementation 需要 DEC。
- 不修改 runtime code、schema、provider interface、endpoint、Unity-facing contract。

## 12. 非声明 / Non-claims

本文不实现 realtime streaming；不实现 `speech.data` / `speech.completed`；不改 `tts_chunk`；不新增 endpoint；不改变 A2 provider；不改变 A3 artifact route；不授权 NVIDIA runtime/NIM/Docker/model download；不授权任何语音克隆、reference audio、真实语音读取、微调或生产接入。

This document does not implement realtime streaming; does not implement `speech.data` / `speech.completed`; does not change `tts_chunk`; adds no endpoint; changes neither the A2 provider nor the A3 artifact route; authorizes no NVIDIA runtime/NIM/Docker/model download; and authorizes no voice cloning, reference audio, real-speech reading, fine-tuning, or production integration.

## 13. 交叉引用 / Cross-references

- `Docs/77_JOI_Voice_Runtime_Integration_Plan_zh.md` — DEC-079 voice runtime integration plan.
- `Docs/Manual_Test_Records/2026-06-02_wp-voice-rt-p-a1-opc-inference-service_cosyvoice3-service.md` — A1 OPC service evidence.
- `Docs/Manual_Test_Records/2026-06-02_wp-voice-rt-p-a2-cosyvoice-tts-provider_cosyvoice-provider.md` — A2 provider evidence.
- `Docs/Manual_Test_Records/2026-06-02_wp-voice-rt-p-a3-audio-transport_main-voice-artifact-route.md` — A3 artifact route evidence.
- `src/types.ts` — current text-only `tts_chunk` and `turn_finished` contract; not modified by A4.
- `src/providers/interfaces.ts` — current text-only `StreamingTTSProvider`; not modified by A4.

文档结束 / End of document.

## Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本文的双语格式覆盖。它不改变本文的 technical conclusion、status、baseline、validation result、artifact status、redlines 或 follow-up WP。

This addendum repairs bilingual format coverage only. It does not change this document's technical conclusion, status, baseline, validation result, artifact status, redlines, or follow-up WP.

### A. 核心含义 / Core Meaning

本文确认 A4 只是一份 duplex TTS wiring plan：短期继续使用 A3 的 offline-style artifact route，未来 realtime Main Voice 才预留 streaming-style chunk transport。

This document confirms that A4 is only a duplex TTS wiring plan: short-term Main Voice stays on A3's offline-style artifact route, while future realtime Main Voice reserves a streaming-style chunk transport.

### B. 边界 / Boundaries

它不授权 streaming 实现，也不授权 WebSocket、endpoint、provider interface、Unity、OPC 或音频生成变更。

It authorizes no streaming implementation and no WebSocket, endpoint, provider-interface, Unity, OPC, or audio-generation change.

### C. 红线 / Redlines

本文仍保持 docs-only / evidence-only / plan-only 边界；除非原文已经明确授权，否则不得把本文内容升级为 runtime behavior、endpoint、WebSocket schema、provider interface、Unity integration、OPC execution、audio generation/read、real speech、reference audio、`prompt_wav`、Git binary 或 Walla WEM touch。

This document keeps its docs-only / evidence-only / plan-only boundary. Unless the original document explicitly authorized it, its content must not be upgraded into runtime behavior, endpoint changes, WebSocket schema changes, provider-interface changes, Unity integration, OPC execution, audio generation/read, real speech, reference audio, `prompt_wav`, Git binaries, or Walla WEM touch.

### D. 后续 / Follow-up

后续若需要 client-visible streaming，必须先进入独立 DEC。

Any later client-visible streaming work must first enter a standalone DEC.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `A4 duplex TTS wiring plan` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `A4 duplex TTS wiring plan`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：A4 只规划 offline artifact route 与未来 streaming-style chunk transport 的关系，吸收 NIM 工程语义但不引入 NVIDIA runtime、Docker、模型或部署。

The stable meaning of this document is that A4 only plans the relationship between the offline artifact route and a future streaming-style chunk transport, borrowing NIM engineering semantics without introducing NVIDIA runtime, Docker, models, or deployment.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续必须先完成 contract DEC 与 internal lifecycle，再考虑任何 client-visible streaming。

Follow-up work must complete the contract DEC and internal lifecycle before any client-visible streaming is considered.
