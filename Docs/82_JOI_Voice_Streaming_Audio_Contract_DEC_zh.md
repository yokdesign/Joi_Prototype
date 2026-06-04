# Doc 82 — JOI Voice Streaming Audio Contract DEC / JOI Voice Streaming Audio Contract DEC

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc file | `Docs/82_JOI_Voice_Streaming_Audio_Contract_DEC_zh.md` |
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

本文件的目的，是记录 `streaming audio contract decision` 的稳定治理含义，并在不改变历史技术结论的前提下，使当前读者能先看到成对的中文正文与英文对应段落。

The purpose of this file is to record the stable governance meaning of the streaming audio contract decision, while letting current readers first see paired Chinese body text and English counterpart paragraphs without changing the historical technical conclusion.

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

# 主阅读说明 / 82_JOI_Voice_Streaming_Audio_Contract_DEC_zh

> 本文是 `WP-VOICE-RT-P-A4B-STREAMING-AUDIO-CONTRACT-DEC` 的 DEC 文档。它只决定 streaming audio contract 的未来方向，不实现 runtime streaming，不修改 `src/**`、`public/**`、`tests/**`，不新增 endpoint，不改 WebSocket schema，不改 `ServerMessage` / `ClientMessage`，不改 provider interface，不接 Unity。
>
> This is the DEC document for `WP-VOICE-RT-P-A4B-STREAMING-AUDIO-CONTRACT-DEC`. It decides the future direction of the streaming audio contract only. It implements no runtime streaming, changes no `src/**`, `public/**`, or `tests/**`, adds no endpoint, changes no WebSocket schema, changes no `ServerMessage` / `ClientMessage`, changes no provider interface, and connects no Unity surface.

## 主阅读路径双语修复 / Main Reading Path Bilingual Repair (2026-06-04)

### 问题 / Problem

A3 artifact route 已能承载 offline-style Main Voice audio artifact，但 future realtime voice 需要预留 streaming-style chunk semantics。问题是是否现在修改 client-visible WebSocket contract，还是先建立内部 chunk abstraction。

The A3 artifact route can carry offline-style Main Voice audio artifacts, but future realtime voice needs reserved streaming-style chunk semantics. The problem is whether to change the client-visible WebSocket contract now or first create an internal chunk abstraction.

### 选项 / Options

选项 A 保持 artifact-only；选项 B 增加 WebSocket audio chunk messages；选项 C 先增加 internal chunk abstraction 并推迟 client schema。本文选择 Option C。

Option A keeps artifact-only transport; Option B adds WebSocket audio chunk messages; Option C adds an internal chunk abstraction first and defers client schema. This document selects Option C.

### 决策 / Decision

决策是保留 A3 artifact route 作为当前 client-visible transport，同时在内部准备 request/chunk/completion/failure/metrics 语义。任何 client-visible `speech.data` / `speech.completed` 等 WebSocket message 都必须等后续 DEC。

The decision is to keep the A3 artifact route as the current client-visible transport while preparing internal request/chunk/completion/failure/metrics semantics. Any client-visible WebSocket message such as `speech.data` or `speech.completed` must wait for a future DEC.

### 红线 / Redlines

本文不改 endpoint、WebSocket schema、`ServerMessage`、`ClientMessage`、provider interface、Unity、runtime streaming、NVIDIA NIM、Docker、model download、voice clone、reference audio 或 audio generation。

This document changes no endpoint, WebSocket schema, `ServerMessage`, `ClientMessage`, provider interface, Unity, runtime streaming, NVIDIA NIM, Docker, model download, voice clone, reference audio, or audio generation.

### 验收标准 / Acceptance Criteria

验收标准是：当前 artifact route 语义保持不变；streaming vocabulary 被记录为内部 future contract planning；latency metrics 与 completion metadata 被预留；所有 client-visible schema changes 保持 gated。

The acceptance criteria are that the current artifact-route semantics remain unchanged, streaming vocabulary is recorded as internal future contract planning, latency metrics and completion metadata are reserved, and all client-visible schema changes remain gated.

### 后续 WP / Follow-up WPs

后续应先完成 internal lifecycle 与 provider wrapper，再由独立 DEC 判断是否进入 client-visible streaming audio transport。

Follow-up work should complete the internal lifecycle and provider wrapper first, then use a separate DEC to decide whether to enter client-visible streaming audio transport.

## 文档状态 / 1. Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/82_JOI_Voice_Streaming_Audio_Contract_DEC_zh.md` |
| DEC | `DEC-080` |
| WP | `WP-VOICE-RT-P-A4B-STREAMING-AUDIO-CONTRACT-DEC` |
| Status | Operational · DEC · Non-frozen · Docs-only landing |
| Applicable Base | `f1139a9` (`docs(voice): add A4 duplex TTS wiring plan`) |
| Date | 2026-06-02 (UTC+8) |
| Execution side | Win11 / Codex GPT-5.5 → HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Implementation scope | None in this WP |
| Frozen impact | None |

## 上下文 / 2. Context

A1 已在 OPC 建立 CosyVoice3 resident HTTP service。A2 已在 HIMO 侧实现 dev-gated `CosyVoiceTtsProvider`，调用 A1 并把完整 WAV 写入 gitignored `artifacts/tts-audio/<sessionId>/<turnId>.wav`。A3 已把 Main Voice audio transport 接到既有 artifact route：Debug Console 在 `turn_finished` 后用 `sessionId + turnId` 推导 `/audio/tts-audio/<sessionId>/<turnId>.wav` 并经 `HEAD` 探测后播放。A4 已形成 wiring plan：短期保持 offline-style artifact route，未来 realtime voice 需要 streaming-style chunk transport，但实现必须先 DEC。

A1 established the OPC-resident CosyVoice3 HTTP service. A2 implemented the dev-gated HIMO-side `CosyVoiceTtsProvider`, calling A1 and writing full WAV artifacts to gitignored `artifacts/tts-audio/<sessionId>/<turnId>.wav`. A3 connected Main Voice audio transport to the existing artifact route: after `turn_finished`, the Debug Console derives `/audio/tts-audio/<sessionId>/<turnId>.wav` from `sessionId + turnId`, probes it with `HEAD`, and plays it. A4 produced the wiring plan: short-term voice stays on offline-style artifact route; future realtime voice needs streaming-style chunk transport, but implementation requires a DEC first.

Docs 53-58 define the broader realtime co-presence / micro-response / AEC design bundle. They separate Main Voice from micro-response, identify the need for audio mixer and no-self-trigger protection, and repeatedly state that those concepts are design candidates only until a future contract decision. DEC-080 is scoped only to Main Voice streaming audio contract direction; it does not implement micro-response, mixer, AEC, or no-self-trigger.

Owner also required absorbing NVIDIA TTS NIM engineering references: offline vs streaming mode, `speech.data`-style chunk semantics, `speech.completed`-style completion semantics, first-chunk latency, inter-chunk latency, and completion metadata. This DEC absorbs those as design references only: no NVIDIA runtime, no NIM deployment, no Docker, no model download, no vendor API, no external dependency.

## 问题 / 3. Problem

The current JOI TTS contract is text-first. `StreamingTTSProvider.streamSpeak(...)` emits text chunks through a callback, and `ServerMessage.tts_chunk` carries text, `isFinal`, and playback state. That is sufficient for A2/A3 offline artifact playback, but insufficient for realtime audio chunk streaming because it cannot carry audio bytes, playable chunk references, request metadata, chunk indexes, final synthesis metadata, or latency metrics.

当前 JOI TTS contract 是 text-first。`StreamingTTSProvider.streamSpeak(...)` 通过 callback 发文本 chunk，`ServerMessage.tts_chunk` 携带 text、`isFinal` 与 playback state。它足以支撑 A2/A3 的 offline artifact playback，但不足以承载 realtime audio chunk streaming，因为它无法携带 audio bytes、可播放 chunk reference、request metadata、chunk index、final synthesis metadata 或 latency metrics。

If JOI directly adds WebSocket audio chunk messages now, the project crosses several hard boundaries at once: `ServerMessage` schema, client playback buffer contract, provider output contract, metrics schema, possible endpoint/binary-frame choices, and maybe Unity-facing behavior. Doing that before an internal abstraction exists would make the transport shape overly coupled to the first client implementation.

如果现在直接新增 WebSocket audio chunk message，项目会一次跨过多个硬边界：`ServerMessage` schema、client playback buffer contract、provider output contract、metrics schema、可能的 endpoint/binary-frame 选择，以及潜在 Unity-facing 行为。在内部抽象尚未建立之前这么做，会让 transport shape 过早耦合到第一个 client 实现。

## 选项 / 4. Options

### 选项 A / Option A: keep artifact-only

Continue using A3's `/audio/tts-audio/<sessionId>/<turnId>.wav` route only. The provider synthesizes complete audio, writes an artifact, and the client plays after `turn_finished`.

继续只使用 A3 的 `/audio/tts-audio/<sessionId>/<turnId>.wav` route。provider 完整合成音频、写 artifact，客户端在 `turn_finished` 后播放。

Pros:

- No schema change.
- No endpoint change.
- No provider interface change.
- Strong governance and easy MTRS evidence.
- Compatible with A2/A3 today.

Cons:

- No first-audio streaming.
- Higher perceived latency.
- Cannot expose meaningful inter-chunk latency.
- Does not advance realtime co-presence beyond artifact playback.

Decision status: rejected as the final streaming-contract direction, retained as the short-term fallback and benchmark baseline.

### 选项 B / Option B: add WebSocket audio chunk messages

Add new `ServerMessage` discriminants now, similar in spirit to `speech.data` and `speech.completed`, and stream audio chunks to clients directly.

现在新增 `ServerMessage` discriminant，语义类似 `speech.data` 与 `speech.completed`，直接向客户端 streaming audio chunks。

Pros:

- Closest to a realtime client experience.
- Can expose first-chunk and inter-chunk metrics directly.
- Can avoid waiting for full artifact completion.

Cons:

- Directly violates this WP's no-schema-change boundary.
- Requires `ServerMessage` / client schema changes.
- Likely requires provider output-shape changes.
- Requires deciding JSON-base64 vs binary WebSocket vs SSE/HTTP stream too early.
- May entangle Unity/product renderer before governance is ready.

Decision status: rejected for now. May be revisited only after Option C produces an internal abstraction and a future implementation DEC explicitly authorizes client schema.

### 选项 C / Option C: add internal chunk abstraction first, defer client schema

Define a future internal Main Voice streaming lifecycle abstraction before exposing anything to WebSocket clients. The abstraction models chunk and completion semantics inspired by `speech.data` / `speech.completed`, but initially stays internal to runtime/provider orchestration and evidence. Client transport remains A3 artifact route until a later DEC authorizes outward schema.

先定义未来内部 Main Voice streaming lifecycle 抽象，再决定是否暴露给 WebSocket client。该抽象吸收 `speech.data` / `speech.completed` 的 chunk 和 completion 语义，但初期只存在于 runtime/provider orchestration 与 evidence 设计中。客户端 transport 在下一次 DEC 前仍保持 A3 artifact route。

Pros:

- Absorbs streaming engineering discipline without prematurely changing client schema.
- Lets JOI standardize metadata and metrics first.
- Keeps A3 artifact route as fallback.
- Allows provider-specific differences to normalize before public protocol design.
- Avoids coupling to Unity / browser / debug client too early.

Cons:

- Does not immediately deliver realtime client playback.
- Requires a follow-up implementation WP before any runtime benefit.
- Still needs a later DEC for any outward WebSocket or endpoint exposure.

Decision status: accepted.

## 决策 / 5. Decision

DEC-080 accepts **Option C: internal chunk abstraction first, defer client schema**.

DEC-080 接受 **Option C：先建立内部 chunk 抽象，暂缓客户端 schema**。

The accepted direction is:

1. Keep A3 artifact route as the only current client-visible Main Voice audio transport.
2. Define a future internal Main Voice streaming lifecycle with two semantic event families:
   - audio chunk event, similar in spirit to `speech.data`.
   - synthesis completion event, similar in spirit to `speech.completed`.
3. Require metadata for each chunk/completion lifecycle, including `request_id`, `chunk_index`, `is_last_chunk`, `total_audio_chunks`, `text_length`, `synthesis_time_ms`, `audio_duration_ms`, and `rtf`.
4. Require latency metrics: `time_to_first_audio_ms`, `inter_chunk_latency_ms`, `synthesis_time_ms`, `audio_duration_ms`, `route_head_latency_ms`, and `first_playable_at_ms`.
5. Defer any outward `ServerMessage` / `ClientMessage` / WebSocket / endpoint / Unity exposure to a future DEC.

Accepted names for the future internal abstraction are conceptual, not current code names. The DEC recommends JOI-owned names such as `main_voice.audio_chunk` and `main_voice.completed` for internal lifecycle design rather than copying vendor names verbatim. Any actual TypeScript name must be chosen in a later implementation WP.

未来内部抽象名称当前只是概念，不是代码名。本 DEC 建议使用 JOI-owned 名称，例如 `main_voice.audio_chunk` 与 `main_voice.completed`，而不是照搬 vendor 名称。实际 TypeScript 命名必须在后续 implementation WP 中决定。

## 契约影响 / 6. Contract Impact

Immediate impact: none. This DEC changes no runtime contract.

即时影响：无。本 DEC 不改变 runtime contract。

Locked current-state invariants:

- No new endpoint.
- No WebSocket schema change.
- No `ServerMessage` change.
- No `ClientMessage` change.
- No provider interface change.
- No Unity-facing contract change.
- No `tts_chunk` reinterpretation as audio data.
- No `turn_finished` reinterpretation as synthesis completion.

Future contract rule:

- `turn_finished` remains the conversation-turn lifecycle event.
- future `main_voice.completed` / completion semantics, if implemented, must represent TTS synthesis lifecycle, not conversation-turn completion.
- future audio chunk metadata must be redaction-safe and must not include raw private text beyond governed synthetic/test content rules.
- future client-visible schema requires a fresh DEC extension or standalone DEC.

## Provider 影响 / 7. Provider Impact

Immediate provider impact: none. `StreamingTTSProvider` remains unchanged in this WP.

即时 provider 影响：无。本 WP 不修改 `StreamingTTSProvider`。

Future provider strategy:

- A2 `CosyVoiceTtsProvider` remains a valid offline artifact provider.
- Future streaming provider work should normalize provider-specific outputs into the accepted internal chunk lifecycle.
- Provider output should include or derive `request_id`, chunk order, finality, total chunks when known, audio duration, synthesis time, and RTF.
- If the existing `StreamingTTSProvider` cannot safely carry that lifecycle, prefer adding an adapter/internal service layer before changing the public provider interface.
- Any provider interface change requires a follow-up DEC or explicit DEC-080 implementation extension.

## 8. Client / Debug Impact

Immediate client/debug impact: none. A3 Debug Console artifact playback remains the only current client-visible Main Voice audio transport.

即时 client/debug 影响：无。A3 Debug Console artifact playback 仍是当前唯一 client-visible Main Voice audio transport。

Future debug client direction:

- Debug Console may display offline metrics from the artifact route (`route_head_latency_ms`, `first_playable_at_ms`) in a future UI-only WP only if it does not alter runtime schema.
- Streaming playback UI must not be added until a future DEC authorizes outward transport.
- Unity remains out of scope until a separate Unity-facing contract decision.

## 延迟指标 / 9. Latency Metrics

DEC-080 reserves the following metrics for future Main Voice evidence and streaming design:

| Metric | Meaning | Current use |
| --- | --- | --- |
| `time_to_first_audio_ms` | provider request start → first audio chunk available | future streaming only |
| `inter_chunk_latency_ms` | delta between consecutive audio chunks | future streaming only |
| `synthesis_time_ms` | provider request start → synthesis complete | A1/A2 offline evidence can approximate |
| `audio_duration_ms` | duration of synthesized playable audio | A1/A2 evidence already records similar values |
| `route_head_latency_ms` | client HEAD start → artifact route HEAD response | possible future A3 debug metric |
| `first_playable_at_ms` | request/turn start → client has playable source | future client metric |

Metric governance:

- Metrics must be measurements, not fabricated estimates.
- Missing metrics must be represented as absent / unavailable, not zero.
- Metrics must distinguish provider synthesis latency, artifact route latency, and client playback readiness.
- Publishing any metric over WebSocket schema requires a future DEC if it changes `ServerMessage`.

## 红线 / 10. Redlines

DEC-080 locks the following redlines:

- Do not add endpoint in this WP.
- Do not change WebSocket schema in this WP.
- Do not change `ServerMessage` / `ClientMessage` in this WP.
- Do not change provider interface in this WP.
- Do not connect Unity.
- Do not implement micro-response.
- Do not implement audio mixer.
- Do not implement AEC / no-self-trigger.
- Do not deploy NVIDIA TTS NIM.
- Do not introduce NVIDIA runtime.
- Do not use Docker.
- Do not execute OPC work.
- Do not run inference.
- Do not generate audio.
- Do not use zero-shot voice cloning.
- Do not use audio prompt / prompt_wav / reference audio.
- Do not read real speech.
- Do not do voice clone / adaptation / fine-tune.
- Do not touch Walla WEM.
- Do not edit Google Drive mirror.
- Do not touch frozen docs `Docs/00_*` to `Docs/26_*`.

## 后续 WP / 11. Follow-up WPs

Recommended sequence:

1. `WP-VOICE-RT-P-A4C-INTERNAL-STREAMING-AUDIO-LIFECYCLE-PLAN`
   - docs/design only or code implementation only if Owner explicitly allows.
   - Define internal type names, lifecycle states, metric evidence, and adapter placement.
   - No client schema.

2. `WP-VOICE-RT-P-A4D-INTERNAL-STREAMING-AUDIO-LIFECYCLE-IMPLEMENT`
   - only after Owner implementation kickoff.
   - May add internal-only abstractions if explicitly authorized.
   - Must not expose WebSocket/client schema without another DEC.

3. `WP-VOICE-RT-P-A5-OFFLINE-DUPLEX-SMOKE-RUNBOOK`
   - exercise current A2/A3 artifact route in controlled dev smoke if runtime env/tunnel is authorized.
   - no schema change.

4. `WP-VOICE-RT-P-A6-STREAMING-CLIENT-CONTRACT-DEC`
   - decide whether to expose streaming chunks outward via WebSocket JSON, WebSocket binary, SSE, HTTP chunked route, or remain artifact-only.
   - required before any client-visible streaming implementation.

5. `WP-VOICE-DUPLEX-MICRO-RESPONSE-MIXER-AEC-DEC`
   - separate DEC for micro-response, mixer, AEC, and no-self-trigger once Main Voice streaming evidence is stable.

## 非主张 / 12. Non-claims

This DEC does not implement streaming audio. It does not implement `speech.data` or `speech.completed`. It does not change A1, A2, A3, or A4 artifacts. It does not authorize NVIDIA runtime, NIM deployment, Docker, model download, inference, audio generation, real speech reading, voice cloning, reference audio, adaptation, fine-tune, Unity, micro-response, audio mixer, AEC, or production integration.

本文不实现 streaming audio，不实现 `speech.data` 或 `speech.completed`，不改变 A1/A2/A3/A4 已落成果，不授权 NVIDIA runtime、NIM deployment、Docker、model download、inference、audio generation、real speech reading、voice cloning、reference audio、adaptation、fine-tune、Unity、micro-response、audio mixer、AEC 或 production integration。

## 交叉引用 / 13. Cross-references

- `DECISION_LOG.md` DEC-079 — Voice runtime integration authorization.
- `Docs/77_JOI_Voice_Runtime_Integration_Plan_zh.md` — A1/A2/A3/A4 phase framework.
- `Docs/81_JOI_Voice_A4_Duplex_TTS_Wiring_Plan_zh.md` — A4 wiring plan and DEC-needed determination.
- `Docs/Manual_Test_Records/2026-06-02_wp-voice-rt-p-a1-opc-inference-service_cosyvoice3-service.md` — A1 evidence.
- `Docs/Manual_Test_Records/2026-06-02_wp-voice-rt-p-a2-cosyvoice-tts-provider_cosyvoice-provider.md` — A2 evidence.
- `Docs/Manual_Test_Records/2026-06-02_wp-voice-rt-p-a3-audio-transport_main-voice-artifact-route.md` — A3 evidence.
- `Docs/53_JOI_Voice_Realtime_CoPresence_Design.md` through `Docs/58_JOI_Voice_Synthetic_Micro_Response_Asset_Plan.md` — realtime co-presence / micro-response / AEC design bundle.
- `src/types.ts` and `src/providers/interfaces.ts` — current contracts; not modified by DEC-080.

文档结束 / End of document.

##

Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本文的双语格式覆盖。它不改变本文的 DEC 编号、decision status、technical conclusion、redlines、baseline、validation result 或 follow-up WP。

This addendum repairs bilingual format coverage only. It does not change this document's DEC number, decision status, technical conclusion, redlines, baseline, validation result, or follow-up WP.

### A. 问题 / Problem

DEC-080 的问题是如何在不立即改变 client contract 的情况下吸收 streaming audio 的工程纪律。

DEC-080 asks how JOI can absorb streaming-audio engineering discipline without immediately changing the client contract.

### B. 选项 / Options

本文原有 Options section 仍为权威记录；本附录不新增候选路线。Options 的治理含义是比较保守保留、内部抽象/metadata-only 路线、以及 endpoint / WebSocket / playback 等高风险路线，并明确哪些路线被接受、延后或拒绝。

The original Options section remains the authoritative record; this addendum adds no new candidate route. The governance meaning of the options is to compare conservative retention, internal-abstraction or metadata-only paths, and higher-risk endpoint / WebSocket / playback paths, then state which path is accepted, deferred, or rejected.

### C. 决策 / Decision

决策选择先建立 internal chunk abstraction，保留 A3 artifact route 作为短期 fallback 与 benchmark，不立即新增 WebSocket audio messages。

The decision selects an internal chunk abstraction first, keeps the A3 artifact route as short-term fallback and benchmark, and does not add WebSocket audio messages immediately.

### D. 红线 / Redlines

本文的红线继续有效：不得把 dry-run、metadata、debug summary 或 planning text 升级为 audio playback、client-visible event、runtime behavior、endpoint、WebSocket schema、provider interface、Unity integration、OPC execution、audio generation/read、real speech、reference audio、`prompt_wav`、voice clone/adaptation/fine-tune、Git binary 或 Walla WEM touch。

The document's redlines remain in force: dry-run evidence, metadata, debug summaries, or planning text must not be upgraded into audio playback, client-visible events, runtime behavior, endpoints, WebSocket schema, provider-interface changes, Unity integration, OPC execution, audio generation/read, real speech, reference audio, `prompt_wav`, voice clone/adaptation/fine-tune, Git binaries, or Walla WEM touch.

### E. 完成标准 / Acceptance Criteria

本文完成标准保持不变：决策边界已记录，follow-up WP 已明确，scope creep 被禁止，且任何进入实现、runtime、client contract 或 audio path 的工作都必须由后续 Owner kickoff / DEC 单独授权。

The acceptance criteria remain unchanged: the decision boundary is recorded, follow-up WPs are identified, scope creep is forbidden, and any work entering implementation, runtime, client contract, or audio paths must be separately authorized by a later Owner kickoff / DEC.

### F. 后续 / Follow-up

后续 outward schema、endpoint 或 binary transport 均需要新的 DEC。

Any later outward schema, endpoint, or binary transport requires a new DEC.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `streaming audio contract DEC` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `streaming audio contract DEC`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：DEC 选择先添加 internal chunk abstraction，暂缓 client schema；artifact-only 保持现状，WebSocket audio chunk messages 需未来 DEC。

The stable meaning of this document is that the DEC selects an internal chunk abstraction first and defers client schema changes; artifact-only remains current behavior, and WebSocket audio chunk messages require a future DEC.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续只能在 internal lifecycle / provider wrapper 中推进，不得直接扩展 ServerMessage 或 endpoint。

Follow-up work may proceed only through the internal lifecycle/provider wrapper and must not directly extend ServerMessage or endpoints.
