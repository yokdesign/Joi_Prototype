# Doc 84 — JOI Voice Internal Streaming Audio Pipeline Wiring Plan / JOI Voice 内部 Streaming Audio Pipeline 接线计划

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc file | `Docs/84_JOI_Voice_Internal_Streaming_Audio_Pipeline_Wiring_Plan_zh.md` |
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

本文件的目的，是记录 `internal streaming audio pipeline wiring plan` 的稳定治理含义，并在不改变历史技术结论的前提下，使当前读者能先看到成对的中文正文与英文对应段落。

The purpose of this file is to record the stable governance meaning of the internal streaming audio pipeline wiring plan, while letting current readers first see paired Chinese body text and English counterpart paragraphs without changing the historical technical conclusion.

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

# 主阅读说明 / 84_JOI_Voice_Internal_Streaming_Audio_Pipeline_Wiring_Plan_zh

> 本文是 `WP-VOICE-RT-P-A5-INTERNAL-STREAMING-AUDIO-PIPELINE-WIRING-PLAN` 的 docs-only wiring plan。它规划 A4D internal Main Voice audio lifecycle primitive 未来如何接入 Runtime pipeline；本 WP 不实现 pipeline，不修改 `src/**`、`public/**`、`tests/**`，不新增 endpoint，不改 WebSocket schema，不改 `ServerMessage` / `ClientMessage`，不改 provider interface，不接 Unity。
>
> This is the docs-only wiring plan for `WP-VOICE-RT-P-A5-INTERNAL-STREAMING-AUDIO-PIPELINE-WIRING-PLAN`. It plans how the A4D internal Main Voice audio lifecycle primitive may later be wired into the Runtime pipeline. This WP implements no pipeline, changes no `src/**`, `public/**`, or `tests/**`, adds no endpoint, changes no WebSocket schema, changes no `ServerMessage` / `ClientMessage`, changes no provider interface, and connects no Unity surface.

## 主阅读路径双语修复 / Main Reading Path Bilingual Repair (2026-06-04)

### 目的 / Purpose

本文规划 A4D internal Main Voice audio lifecycle 如何与现有 text-only TTS path、CosyVoice artifact write path、GAP-04 artifact route 与 Debug Console `HEAD` probe 对齐。

This document plans how the A4D internal Main Voice audio lifecycle aligns with the existing text-only TTS path, CosyVoice artifact write path, GAP-04 artifact route, and Debug Console `HEAD` probe.

### 范围 / Scope

本文只规划 internal wiring proposal、adapter placement、artifact fallback rule、metrics placement、privacy/redaction 与 future implementation gates。它不改变当前 runtime pipeline。

This document only plans the internal wiring proposal, adapter placement, artifact fallback rule, metrics placement, privacy/redaction, and future implementation gates. It does not change the current runtime pipeline.

### 建议 / Recommendation

建议先用 artifact wrapper / provider-internal lifecycle 记录 redaction-safe audio metadata 与 latency metrics，同时继续让 artifact route 成为唯一 client-visible audio path。

The recommendation is to first use an artifact wrapper / provider-internal lifecycle to record redaction-safe audio metadata and latency metrics, while keeping the artifact route as the only client-visible audio path.

### 红线 / Redlines

本文不改 provider interface、response pipeline behavior、WebSocket/client schema、endpoint、Debug Console streaming observer、Unity、micro-response、mixer/ducking、AEC/no-self-trigger 或 runtime streaming transport。

This document changes no provider interface, response-pipeline behavior, WebSocket/client schema, endpoint, Debug Console streaming observer, Unity, micro-response, mixer/ducking, AEC/no-self-trigger, or runtime streaming transport.

### 验收 / Validation

验收标准是 existing pipeline map、future internal chain、metrics plan、privacy/redaction policy、file impact map 与 future gates 可追踪，并且所有实施仍需独立 WP。

The acceptance criteria are that the existing pipeline map, future internal chain, metrics plan, privacy/redaction policy, file impact map, and future gates are traceable, and all implementation still requires a separate WP.

### 后续 WP / Next WP

后续推荐实现 internal artifact wrapper；client-visible streaming、Unity 与 runtime playback 继续保持 gated。

The recommended next WP is internal artifact wrapper implementation; client-visible streaming, Unity, and runtime playback remain gated.

## 文档状态 / 1. Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/84_JOI_Voice_Internal_Streaming_Audio_Pipeline_Wiring_Plan_zh.md` |
| WP | `WP-VOICE-RT-P-A5-INTERNAL-STREAMING-AUDIO-PIPELINE-WIRING-PLAN` |
| Status | Operational · Pipeline Wiring Plan · Non-frozen · Docs-only |
| Applicable Base | `24b2ae4` (`feat(voice): add internal streaming audio lifecycle`) |
| Date | 2026-06-02 (UTC+8) |
| Execution side | Win11 / Codex GPT-5.5 → HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision basis | A4B / `DEC-080` Option C; A4C Doc 83; A4D internal primitive |
| Implementation scope | None in this WP |
| Frozen impact | None |

## pipeline 目的 / 2. Pipeline Purpose

A4D landed `src/voice/mainVoiceAudioLifecycle.ts`, but that primitive cannot be directly connected to runtime yet. It is a pure lifecycle utility: it can create redaction-safe request envelopes, validate state transitions, record internal chunks, complete/fail/cancel/timeout/fallback snapshots, and calculate latency metrics. It does not know when a JOI turn should create a Main Voice request, which provider owns synthesis, how artifact results should be normalized, where metrics should be emitted, or how cancellation should follow the duplex turn lifecycle.

A4D 已落地 `src/voice/mainVoiceAudioLifecycle.ts`，但它还不能直接接入 runtime。它只是纯 internal lifecycle utility：可以创建 redaction-safe request envelope、校验状态转移、记录内部 chunk、生成 completed / failed / cancelled / timed_out / artifact fallback snapshot，并计算 latency metrics。它并不知道 JOI turn 何时创建 Main Voice request、哪个 provider 负责 synthesis、artifact result 如何 normalize、metrics 该往哪里 emit，也不知道 cancellation 如何跟 duplex turn lifecycle 对齐。

A5 therefore stays as a wiring plan. It exists to decide where the internal primitive should sit before any implementation crosses runtime behavior, provider interface, WebSocket schema, endpoint, Debug Console, or Unity boundaries. The plan keeps DEC-080 Option C intact: build internal lifecycle discipline first, defer client schema.

因此 A5 先做 wiring plan。它的目的，是在任何实现跨过 runtime behavior、provider interface、WebSocket schema、endpoint、Debug Console 或 Unity 边界之前，先规划 internal primitive 的位置。本文保持 DEC-080 Option C：先建立 internal lifecycle discipline，暂缓 client schema。

The A3 artifact route remains the current only client-visible audio path. It is already implemented, route-guarded, measurable by `HEAD`, and compatible with A2 `CosyVoiceTtsProvider`. Future streaming work must preserve it as the offline-style fallback, benchmark baseline, and debug evidence route.

A3 artifact route 继续是当前唯一 client-visible audio path。它已经实现，带 route guard，可用 `HEAD` 测量，并兼容 A2 `CosyVoiceTtsProvider`。未来 streaming work 必须保留它作为 offline-style fallback、benchmark baseline 与 debug evidence route。

## 现有 pipeline map / 3. Existing Pipeline Map

### 主阅读说明 / 3.1 Text-only TTS path

Current runtime has a single Main Voice TTS call path:

1. `src/orchestrator/duplexOrchestrator.ts` collects the final LLM response payload.
2. After the LLM stream ends, it calls `responsePipeline.streamSpeak(sessionId, turnId, text, onChunk)` exactly once per turn.
3. `src/orchestrator/responsePipeline.ts` forwards the call to `StreamingTTSProvider.streamSpeak(...)`.
4. `onChunk` emits `ServerMessage.tts_chunk`.
5. `src/types.ts` defines `ServerMessage.tts_chunk.payload` as `{ turnId, text, isFinal, playbackState }`.

This is text-only. `tts_chunk` is not an audio chunk. It does not carry audio bytes, audio URL, chunk index, final synthesis metadata, or streaming audio metrics. `turn_finished` remains the conversation-turn lifecycle event, not TTS synthesis completion.

当前 runtime 只有一条 Main Voice TTS 调用路径：`duplexOrchestrator` 收集最终 LLM response payload，LLM stream 结束后每 turn 调用一次 `responsePipeline.streamSpeak(...)`，`responsePipeline` 转交给 `StreamingTTSProvider.streamSpeak(...)`，callback 发出 `ServerMessage.tts_chunk`。该路径是 text-only。`tts_chunk` 不是 audio chunk，不携带 audio bytes、audio URL、chunk index、final synthesis metadata 或 streaming audio metrics。

### 主阅读说明 / 3.2 CosyVoiceTtsProvider artifact path

`src/providers/cosyVoiceTtsProvider.ts` preserves the current `StreamingTTSProvider` contract. When enabled by `TTS_PROVIDER=cosyvoice` and `JOI_COSYVOICE_TTS_ENABLED=true`, it:

- sanitizes stage directions;
- truncates text to the configured max chars;
- calls the A1 OPC CosyVoice3 resident HTTP service through the HIMO-local URL;
- receives a full WAV response;
- writes that WAV to `artifacts/tts-audio/<sessionId>/<turnId>.wav`;
- still emits text chunks through the existing callback so `tts_chunk` behavior remains compatible;
- falls back to text chunks when OPC synthesis is unavailable or returns unusable bytes.

This means A2 already produces audio out-of-band, but the runtime does not yet receive an internal `MainVoiceAudioCompleted` record. The provider writes the artifact and the client discovers it later through A3.

### 主阅读说明 / 3.3 Artifact route and Debug Console

`src/websocket/audioRoute.ts` serves only `GET` and `HEAD` on `/audio/tts-audio/<sessionId>/<filename>`, validates both path segments, and re-checks the resolved path under `artifacts/tts-audio`. `src/websocket/server.ts` mounts this existing GAP-04 route.

`public/debug.html` derives candidate URLs from the existing `sessionId + turnId` after `turn_finished`:

- `/audio/tts-audio/<sessionId>/<turnId>.wav`
- `/audio/tts-audio/<sessionId>/<turnId>.mp3`
- `/audio/tts-audio/<sessionId>/<turnId>.opus`

It probes candidates with `HEAD`, then exposes a visible `<audio>` control only when an artifact exists. It adds no endpoint, no autoplay, no WebSocket schema, no streaming playback buffer, no mixer, no micro-response channel, and no Unity behavior.

### 主阅读说明 / 3.4 What does not exist yet

Current runtime does not yet have:

- a Main Voice audio request factory in `responsePipeline` / `duplexOrchestrator`;
- an adapter that wraps `CosyVoiceTtsProvider` results in A4D lifecycle records;
- an internal metrics emitter for `time_to_first_audio_ms`, `inter_chunk_latency_ms`, `artifact_route_head_latency_ms`, or `first_playable_at_ms`;
- streaming audio chunks from provider to runtime;
- a client-visible streaming audio transport;
- a WebSocket audio chunk message;
- a Debug Console streaming observer;
- a Unity playback contract;
- micro-response channel, audio mixer / ducking, or AEC / no-self-trigger wiring.

## 未来内部 wiring proposal / 4. Future Internal Wiring Proposal

The recommended future path is internal lifecycle first, with artifact fallback preserved.

建议未来路径为 internal lifecycle first，并保留 artifact fallback。

### 主阅读说明 / 4.1 Proposed internal chain

Future implementation should use a chain like this:

1. `duplexOrchestrator` or `responsePipeline` creates a redaction-safe `MainVoiceAudioRequest` for the final Main Voice text. It must record only `text_length` and `text_hash`, not the full text in generic lifecycle evidence.
2. `responsePipeline` starts provider synthesis and transitions the lifecycle from `requested` to `provider_starting`.
3. If the provider remains artifact-only, the adapter normalizes the completed artifact as `artifact_fallback` or `artifact_only_completed`, then calls `completeMainVoiceAudio(...)`.
4. If a future provider produces internal chunks, the adapter records `first_chunk_pending`, then `chunking`, then `completed`.
5. Failure, cancellation, timeout, barge-in, turn supersession, or session close must map to `failMainVoiceAudio(...)`, `cancelMainVoiceAudio(...)`, or `timeoutMainVoiceAudio(...)`.
6. A metrics emitter or internal evidence writer records measured latency and outcome fields.
7. A3 artifact route remains the only client-visible path until a future DEC authorizes another transport.

### 主阅读说明 / 4.2 Proposed adapter placement

Preferred initial implementation shape:

- keep `StreamingTTSProvider` unchanged;
- add an internal wrapper/adaptor around `responsePipeline.streamSpeak(...)` or around provider invocation;
- use A4D lifecycle objects as internal evidence only;
- do not change `ServerMessage.tts_chunk`;
- do not change `ClientMessage`;
- do not change `CosyVoiceTtsProvider` public contract;
- preserve A3 artifact discovery.

This allows JOI to record lifecycle evidence before changing any client or provider contract.

### 主阅读说明 / 4.3 Artifact fallback rule

Artifact fallback is not a failure. It is a first-class outcome:

- `artifact_only_completed`: provider only supports full artifact and completes successfully.
- `artifact_fallback`: streaming was desired but unavailable, unauthorized, or failed safely into artifact route.
- `failed`: neither streaming nor authorized artifact fallback produced usable Main Voice audio.

For A2 `CosyVoiceTtsProvider`, the first future wiring should probably classify success as `artifact_only_completed`, not true streaming.

### 主阅读说明 / 4.4 Metrics and evidence placement

Future implementation can emit metrics to an internal evidence surface, MTRS record, or metrics collector. It must not publish new WebSocket fields without a DEC.

Potential internal evidence record:

```ts
type MainVoiceAudioEvidence = {
  request_id: string;
  session_id: string;
  turn_id: string;
  provider: string;
  mode: "artifact_only" | "streaming_candidate" | "artifact_fallback";
  text_length: number;
  text_hash: string;
  metrics: MainVoiceAudioMetrics;
  fallback_reason?: string;
  error_code?: string;
  stop_reason: string;
};
```

This shape is a planning example only. A5 does not add it to `src/**`.

## wiring 选项 / 5. Wiring Options

| Option | Description | Pros | Cons | Status |
| --- | --- | --- | --- | --- |
| A | Keep artifact-only, do not wire A4D lifecycle. | Zero runtime risk; current A2/A3 path remains stable. | No lifecycle evidence; no TTFA/inter-chunk vocabulary; A4D primitive remains unused. | Retain as fallback only; not recommended as next implementation. |
| B | A4D lifecycle only wraps artifact result. | Low implementation risk; no contract change; validates request/completed/fallback metrics. | Still no real streaming; cannot measure true inter-chunk latency. | Recommended first implementation candidate if Owner wants a safe A5B. |
| C | A4D lifecycle integrates inside provider/internal adapter without exposing client schema. | Prepares real streaming provider normalization; preserves DEC-080 Option C; keeps client contract stable. | Higher implementation complexity; needs careful cancellation/timeout semantics. | Recommended medium-term path after Option B evidence. |
| D | Direct WebSocket streaming audio now. | Closest to realtime playback. | Requires `ServerMessage` / client schema / endpoint or binary-frame decision / playback buffer / tests / Unity boundary; violates current WP. | Rejected / deferred until future DEC. |

## 推荐决策 / 6. Recommended Decision

A5 recommends:

1. Keep the A3 artifact route as the only current client-visible Main Voice audio transport.
2. Use A4D lifecycle internally before any client schema exposure.
3. First future implementation should be Option B or a narrow Option C:
   - Option B if Owner wants low-risk evidence over the current CosyVoice artifact path.
   - Option C only if the WP explicitly authorizes internal provider/response-pipeline wiring while preserving external contracts.
4. Do not modify `ServerMessage`, `ClientMessage`, WebSocket schema, endpoint surface, provider interface, Unity behavior, micro-response, mixer, or AEC in the next implementation unless a future DEC explicitly authorizes that scope.
5. Treat NVIDIA TTS NIM only as engineering reference: offline vs streaming dual mode, `speech.data`-like chunk semantics, `speech.completed`-like completion semantics, first-chunk latency, inter-chunk latency, and completion metadata. Do not introduce NVIDIA runtime, NIM, Docker, model download, vendor key, or external dependency.

## 主阅读说明 / 7. Required Future Implementation Gates

The following require future DEC or explicit Owner authorization before implementation:

| Future change | Required gate |
| --- | --- |
| Modify `src/providers/interfaces.ts` / provider interface | Future DEC or DEC-080 implementation extension. |
| Modify `responsePipeline` runtime behavior | Owner implementation WP; DEC if contract/behavior changes beyond internal evidence. |
| Modify `duplexOrchestrator` turn lifecycle behavior | Owner implementation WP; DEC if turn semantics or external message timing changes. |
| Modify `ServerMessage` / `ClientMessage` | Future client contract DEC. |
| Add WebSocket audio chunk contract | Future streaming client contract DEC. |
| Add any new endpoint or binary route | Future endpoint / transport DEC. |
| Debug Console streaming observer | Owner UI WP; DEC if runtime schema or endpoint changes. |
| Unity playback contract | Separate Unity-facing contract DEC. |
| Micro-response channel | Separate micro-response DEC; do not fold into Main Voice lifecycle. |
| Audio mixer / ducking | Separate mixer/runtime DEC. |
| AEC / no-self-trigger | Separate AEC/no-self-trigger DEC or implementation kickoff after DEC. |
| NVIDIA NIM OPC spike | Separate Owner kickoff + DEC; no Docker/model download/runtime in A5. |

## 指标计划 / 8. Metrics Plan

Future wiring should preserve these metrics. All values must be measured. Missing values must stay absent / unavailable, not fabricated as zero.

| Metric | Definition | First likely source |
| --- | --- | --- |
| `request_created_at_ms` | internal Main Voice request creation time | `duplexOrchestrator` or `responsePipeline` |
| `provider_start_at_ms` | provider synthesis call start | provider adapter wrapper |
| `time_to_first_audio_ms` | provider start → first audio chunk available | future streaming provider; artifact-only may leave absent |
| `inter_chunk_latency_ms` | deltas between consecutive audio chunks | future streaming provider |
| `synthesis_time_ms` | provider start → synthesis complete/fail | A2/A1 wrapper can measure |
| `audio_duration_ms` | playable audio duration | provider metadata, WAV inspection, or OPC metrics if authorized |
| `rtf` | `synthesis_time_ms / audio_duration_ms` | derived only when both measured |
| `first_playable_at_ms` | request/turn start → client/debug has playable source | future client/debug metric |
| `artifact_route_head_latency_ms` | `HEAD` start → artifact route response | Debug Console / route probe evidence |
| `fallback_reason` | why artifact fallback occurred | internal adapter decision |
| `error_code` | closed failure code | A4D failure snapshot |
| `stop_reason` | completed / cancelled / failed / timed_out / artifact fallback reason | A4D outcome snapshot |

## 隐私与脱敏 / 9. Privacy And Redaction

Future wiring must preserve A4D privacy posture:

- Do not store complete private synthesis text in generic lifecycle evidence.
- Store only `text_length` and `text_hash` for correlation.
- Do not record real voice or real speech.
- Do not use reference audio, `prompt_wav`, audio prompt, or real-human voice sample.
- Do not put audio binary, WAV/MP3/OPUS, model weights, or provider payloads into Git.
- Keep artifacts and logs in gitignored runtime-local paths, for example `artifacts/tts-audio/**`.
- Keep OPC outputs / metrics outside Git unless summarized through approved MTRS text.
- Redact or avoid provider logs that would retain private text.
- Treat `artifact_path` as runtime-local evidence, not a public URL.

## 关系 / 10. Relationship With Micro-response, Mixer, And AEC

A5 is Main Voice only. Docs 53-58 remain design references for realtime co-presence, micro-response, provider split, AEC/no-self-trigger, and synthetic micro-response assets.

Main Voice lifecycle must not become a hidden micro-response channel. It must not carry soft laugh, breath, "嗯", "嗯哼", co-laughter, pause-fill assets, or asset-first micro-response playback. Those require separate governance because they imply a parallel audio lane, mixer/ducking policy, AEC/no-self-trigger protection, and likely new client behavior.

## 未来实施文件影响 map / 11. Future Implementation File Impact Map

This section is a planning map only; A5 changes none of these files.

| File / area | Future use | Contract risk |
| --- | --- | --- |
| `src/voice/mainVoiceAudioLifecycle.ts` | Extend or reuse A4D primitive for request/outcome evidence. | Internal-only if no exported contract changes. |
| `src/orchestrator/responsePipeline.ts` | Possible wrapper point for lifecycle request/provider timing. | Medium; runtime behavior timing may change. |
| `src/orchestrator/duplexOrchestrator.ts` | Possible source of Main Voice lifecycle request and cancellation mapping. | Medium/high; turn lifecycle and `tts_chunk` timing are sensitive. |
| `src/providers/cosyVoiceTtsProvider.ts` | Possible artifact-only lifecycle normalization and measured synthesis timing. | Low/medium if interface unchanged; high if provider contract changes. |
| `src/providers/interfaces.ts` | Future true streaming provider interface. | High; requires DEC. |
| `src/types.ts` | Future `ServerMessage` / `ClientMessage` audio chunk schema. | High; requires DEC and likely frozen-path review. |
| `src/websocket/audioRoute.ts` / `server.ts` | Future endpoint or transport choices. | High if new endpoint or method appears. |
| `src/metrics/**` | Future internal evidence metrics. | Internal unless published over protocol. |
| `public/debug.html` | Future metrics display or streaming observer. | UI-only if using existing data; high if new schema/endpoint needed. |
| `tests/**` | Future regression coverage. | Must match implementation scope. |

## 验收标准 / 12. Acceptance Criteria

A5 is complete only if:

- This plan is docs-only.
- `Docs/DOC_MANIFEST.json` includes Doc 84 and parses successfully.
- No `src/**` change.
- No `public/**` change.
- No `tests/**` change.
- No endpoint change.
- No WebSocket schema change.
- No `ServerMessage` / `ClientMessage` change.
- No provider interface change.
- No Unity integration.
- No runtime pipeline wiring.
- No real streaming audio transport.
- No micro-response channel.
- No audio mixer / ducking.
- No AEC / no-self-trigger implementation.
- No OPC execution.
- No inference.
- No audio generation.
- No NVIDIA runtime / NIM / Docker / model download.
- No real speech / reference audio / `prompt_wav`.
- No voice clone / speaker adaptation / fine-tune.
- No new npm dependency.
- Walla WEM untouched.
- Frozen docs `Docs/00_*` through `Docs/26_*` untouched.
- `git diff --check` passes.
- `npm run after:verify` passes.
- Build and unit tests pass if run by the gate.

## 非主张 / 13. Non-claims

This document does not implement A5B, A6, runtime streaming, WebSocket audio chunks, Debug Console streaming observer, Unity playback, micro-response, mixer, AEC, or NVIDIA NIM. It does not authorize model download, inference, audio generation, real voice use, reference audio, `prompt_wav`, voice cloning, speaker adaptation, fine-tune, OPC execution, Docker, vendor API use, vendor keys, or Google Drive mirror edits.

## 推荐下一 WP / 14. Recommended Next WP

Recommended next WP:

`WP-VOICE-RT-P-A5B-INTERNAL-LIFECYCLE-ARTIFACT-WRAPPER-IMPLEMENT`

Recommended scope for A5B, if Owner authorizes:

- internal-only implementation;
- no provider interface change;
- no WebSocket schema change;
- no endpoint change;
- no `public/**` change unless separately authorized;
- wrap the existing artifact-only A2/A3 path with A4D lifecycle evidence;
- record redaction-safe request/completion/fallback metrics;
- leave client-visible audio transport as A3 artifact route.

If Owner wants client-visible streaming instead, do not start A5B. Start a future `WP-VOICE-RT-P-A6-STREAMING-CLIENT-CONTRACT-DEC` first.

##

Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本文的双语格式覆盖。它不改变本文的 technical conclusion、status、baseline、validation result、artifact status、redlines 或 follow-up WP。

This addendum repairs bilingual format coverage only. It does not change this document's technical conclusion, status, baseline, validation result, artifact status, redlines, or follow-up WP.

### A. 核心含义 / Core Meaning

本文规划 internal streaming audio lifecycle 如何在现有 provider、artifact route 与 future debug evidence 之间布线。

This document plans how the internal streaming audio lifecycle would be wired among the existing provider, artifact route, and future debug evidence surfaces.

### B. 边界 / Boundaries

它只描述 pipeline staging，不修改 provider interface、WebSocket schema、endpoint、Debug Console 或 Unity。

It describes pipeline staging only and changes no provider interface, WebSocket schema, endpoint, Debug Console surface, or Unity boundary.

### C. 红线 / Redlines

本文仍保持 docs-only / evidence-only / plan-only 边界；除非原文已经明确授权，否则不得把本文内容升级为 runtime behavior、endpoint、WebSocket schema、provider interface、Unity integration、OPC execution、audio generation/read、real speech、reference audio、`prompt_wav`、Git binary 或 Walla WEM touch。

This document keeps its docs-only / evidence-only / plan-only boundary. Unless the original document explicitly authorized it, its content must not be upgraded into runtime behavior, endpoint changes, WebSocket schema changes, provider-interface changes, Unity integration, OPC execution, audio generation/read, real speech, reference audio, `prompt_wav`, Git binaries, or Walla WEM touch.

### D. 后续 / Follow-up

后续实现必须保持 internal-only，除非新的 DEC 明确打开 client transport。

Later implementation must remain internal-only unless a new DEC explicitly opens client transport.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `internal streaming audio pipeline wiring plan` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `internal streaming audio pipeline wiring plan`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：pipeline wiring 先包裹 artifact results 并收集 redaction-safe metrics，不能改变现有 text-only provider contract 或 client route。

The stable meaning of this document is that pipeline wiring first wraps artifact results and collects redaction-safe metrics; it must not change the existing text-only provider contract or client route.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续 wrapper implementation 必须保持 artifact fallback 与 no-client-schema-change 不变。

Follow-up wrapper implementation must preserve artifact fallback and no-client-schema-change.
