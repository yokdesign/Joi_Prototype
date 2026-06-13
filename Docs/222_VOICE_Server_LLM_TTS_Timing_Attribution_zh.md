# VOICE Server LLM/TTS Provider Timing Attribution / VOICE 服务端 LLM/TTS Provider 计时归因

| 字段 / Field | 值 / Value |
| --- | --- |
| Status / 状态 | Implementation Record + Short Smoke Evidence · Frozen Exception DEC-137 |
| WP / 工作包 | WP-VOICE-SERVER-LLM-TTS-PROVIDER-TIMING-INSTRUMENTATION-01 |
| Baseline / 基线 | 33a484152df7635e4f37d6a3022b0d2aae515863 |
| Date / 日期 | 2026-06-14（UTC+8） |
| Execution side / 执行端 | Win11 Codex -> HIMO-KL-JOI |
| Repo / 仓库 | /home/agent/Joi_Prototype |
| Decision class / 决策类别 | Dev/debug instrumentation record · DEC-137 frozen exception · No runtime behavior change |
| Related docs / 相关文档 | Docs/218, Docs/219, Docs/220, Docs/221 |

## 1. 目的 / Purpose

本文归档 `WP-VOICE-SERVER-LLM-TTS-PROVIDER-TIMING-INSTRUMENTATION-01` 的实现边界。Doc 221 已经在浏览器侧把 post-ASR 等待拆到 LLM、TTS、artifact ready 和 playback start 的近似区间；本轮继续把服务端 LLM/TTS provider timing 作为可审计证据写入现有 Owner Continuous export。

This document archives the implementation boundary for `WP-VOICE-SERVER-LLM-TTS-PROVIDER-TIMING-INSTRUMENTATION-01`. Doc 221 already decomposed post-ASR waiting on the browser side into approximate LLM, TTS, artifact-ready, and playback-start intervals; this round adds server-side LLM/TTS provider timing as auditable evidence in the existing Owner Continuous export.

本文不是 latency fix，也不是产品级低延迟验收。它只补测量链路，让下一轮能判断慢点更接近 LLM generation、TTS synthesis、artifact readiness 还是 browser playback scheduling。

This is not a latency fix and not product-grade low-latency acceptance. It only improves measurement so the next round can decide whether the slow point is closer to LLM generation, TTS synthesis, artifact readiness, or browser playback scheduling.

## 2. 问题 / Problem

Owner 最近的五句短测显示 JOI 能自动出声、waveform UI 可见、无明显拆轮或无声，但第三句体感明显更慢。Doc 221 的 browser-side attribution 已经显示 ASR final 往往不是主瓶颈，但仍缺少服务端 LLM/TTS provider 的真实 timing。

The Owner's recent five-turn short smoke showed JOI autoplay, visible waveform UI, and no obvious split-turn or silence, but the third turn felt clearly slower. Doc 221 browser-side attribution already showed that ASR final is often not the main bottleneck, but true server-side LLM/TTS provider timing was still missing.

如果没有 provider timing，`latency.turnTimelines[]` 只能把 LLM 完成、TTS artifact ready、first audio 和 playback start 混成近似。这样会让下一步优化方向不清楚，甚至可能把 TTS 合成慢误读成 LLM 慢或 playback 慢。

Without provider timing, `latency.turnTimelines[]` can only approximate LLM completion, TTS artifact readiness, first audio, and playback start. That makes the next optimization target unclear and can misread slow TTS synthesis as slow LLM or slow playback.

## 3. 决策 / Decision

DEC-137 授权一个最小 frozen exception：只允许 `src/orchestrator/duplexOrchestrator.ts` 在既有 `turn_finished.payload.transcript` 中附加 bounded、debug-only 的 `responseTiming` metadata。该 metadata 不是新的 WebSocket message，也不修改 `ServerMessage` / `ClientMessage` 类型定义。

DEC-137 authorizes a minimal frozen exception: only `src/orchestrator/duplexOrchestrator.ts` may attach bounded, debug-only `responseTiming` metadata inside the existing `turn_finished.payload.transcript`. This metadata is not a new WebSocket message and does not modify the `ServerMessage` / `ClientMessage` type definitions.

前端 Owner Continuous latency export 优先读取该服务端 `responseTiming`。当服务端 evidence 不完整时，前端仍保留 Doc 221 的 browser-side fallback，并通过 warning 和 completeness 字段明确说明证据缺口。

The frontend Owner Continuous latency export prefers this server `responseTiming`. When server evidence is incomplete, the frontend keeps the Doc 221 browser-side fallback and explicitly reports the evidence gap through warning and completeness fields.

## 4. 新增服务端字段 / Added Server Fields

| Field / 字段 | Meaning / 含义 |
| --- | --- |
| `llmRequestStartedAt` / `llmRequestEndedAt` | 中文：服务端进入和完成 LLM 生成循环的时间。<br>English: server timestamps for entering and completing the LLM generation loop. |
| `llmRequestDurationMs` | 中文：服务端观测到的 LLM request 总耗时。<br>English: server-observed total LLM request duration. |
| `llmFirstTokenAt` / `llmStartToFirstTokenMs` | 中文：若 streaming chunk 可见，则记录第一个 LLM chunk 的时间和等待。<br>English: when streaming chunks are observable, records the first LLM chunk time and wait. |
| `llmFirstTokenToCompleteMs` | 中文：第一个 LLM chunk 到文本完成之间的时间。<br>English: duration from first LLM chunk to text completion. |
| `assistantTextReadyAt` / `asrFinalToAssistantTextReadyMs` | 中文：assistant text 可用时间，以及 ASR final 到该时间的等待。<br>English: assistant-text readiness time and the wait from ASR final to that point. |
| `ttsRequestStartedAt` / `ttsRequestEndedAt` | 中文：服务端进入和完成 TTS synthesis / artifact pipeline 的时间。<br>English: server timestamps for entering and completing the TTS synthesis / artifact pipeline. |
| `ttsRequestDurationMs` | 中文：服务端观测到的 TTS request 总耗时。<br>English: server-observed total TTS request duration. |
| `ttsFirstChunkStartedAt` / `ttsFirstChunkCompletedAt` | 中文：若 provider callback 可见，则记录首个音频 chunk 的开始和完成时间。<br>English: when provider callbacks are observable, records first audio chunk start and completion times. |
| `ttsRequestToFirstChunkMs` | 中文：TTS request 到首个音频 chunk 的等待。<br>English: wait from TTS request to the first audio chunk. |
| `ttsChunkCount` / `ttsChunkDurationsMs` | 中文：有界 chunk 计数和 duration 摘要，不导出音频内容。<br>English: bounded chunk count and duration summary, with no audio content exported. |
| `audioArtifactReadyAt` / `asrFinalToArtifactReadyMs` | 中文：WAV artifact ready 时间，以及 ASR final 到 artifact ready 的总等待。<br>English: WAV artifact readiness time and total wait from ASR final to artifact readiness. |
| `dominantPostAsrLatencyBucket` / `dominantPostAsrLatencyMs` | 中文：当前证据中最大的 post-ASR 等待 bucket 与耗时。<br>English: largest post-ASR wait bucket and duration in the current evidence. |
| `postAsrTimingCompleteness` / `postAsrLatencyWarning` | 中文：证据完整度和缺口提示。<br>English: evidence completeness and gap warning. |

## 5. Export 语义 / Export Semantics

`responseTiming` 只进入已有 transcript metadata，并由 `latency.turnTimelines[]` 派生诊断字段。现有 `logs`、`playbackRecords`、`turnTranscripts`、latency export 和 downlink export 保持 additive，不重命名旧字段。

`responseTiming` only enters existing transcript metadata and is used to derive diagnostic fields in `latency.turnTimelines[]`. Existing `logs`, `playbackRecords`, `turnTranscripts`, latency export, and downlink export remain additive; old fields are not renamed.

导出仍然禁止 raw audio、PCM、base64 audio、audio blob、provider secret、API key、token 或 prompt/audio private payload。`ttsChunkDurationsMs` 只记录数值摘要，不携带任何音频样本。

The export still forbids raw audio, PCM, base64 audio, audio blobs, provider secrets, API keys, tokens, or prompt/audio private payloads. `ttsChunkDurationsMs` records numeric summaries only and carries no audio samples.

## 6. 验证计划 / Validation Plan

目标测试必须证明前端优先使用 server `responseTiming`，并且当该 metadata 存在时不会回退到旧的 browser-only 近似。orchestrator 测试必须证明 `turn_finished` envelope 不新增顶层字段，而 `transcript.responseTiming` 包含 bounded timing evidence。

Targeted tests must prove that the frontend prefers server `responseTiming` and does not fall back to the old browser-only approximation when that metadata exists. The orchestrator test must prove that the `turn_finished` envelope gains no new top-level field, while `transcript.responseTiming` contains bounded timing evidence.

完整验证需要运行 targeted unit tests、`npm run build`、`npm run docs:check-bilingual`、`git diff --check`，以及 `JOI_FROZEN_EXCEPTION=DEC-137_SERVER_LLM_TTS_TIMING_ATTRIBUTION npm run after:verify`。

Full validation must run targeted unit tests, `npm run build`, `npm run docs:check-bilingual`, `git diff --check`, and `JOI_FROZEN_EXCEPTION=DEC-137_SERVER_LLM_TTS_TIMING_ATTRIBUTION npm run after:verify`.

## 7. 短测证据 / Short Smoke Evidence

本轮 refreshed smoke 使用 session `debug-1525u0`，auto-export manifest 位于 `/tmp/joi-owner-continuous-exports/latest/manifest.json`，四件套位于 `/tmp/joi-owner-continuous-exports/debug-1525u0/1781370278362/`。manifest 显示 8 个 transcript turns、6 条 playback records、`snapshotBytesRatio=0.8958512314293389`。

This refreshed smoke used session `debug-1525u0`, with the auto-export manifest at `/tmp/joi-owner-continuous-exports/latest/manifest.json` and the four-file bundle under `/tmp/joi-owner-continuous-exports/debug-1525u0/1781370278362/`. The manifest reported 8 transcript turns, 6 playback records, and `snapshotBytesRatio=0.8958512314293389`.

本轮 instrumentation 目标通过：`latency.turnTimelines[]` 中出现 server LLM/TTS timing evidence，`llmTimingStatus=observed`、`ttsTimingStatus=observed`、`postAsrTimingCompleteness=complete` 出现在 6 个可播放 turn 中；`audio_artifact_ready=6`、`audio_artifact_missing=0`、`playback_autoplay_attempt=6`、`playback_record_start=6`、`playback_end_natural=5`、`autoplay_rejected=0`，四个 JSON 未发现 raw audio / PCM / base64 / blob。

The instrumentation target passed: server LLM/TTS timing evidence appeared in `latency.turnTimelines[]`, with `llmTimingStatus=observed`, `ttsTimingStatus=observed`, and `postAsrTimingCompleteness=complete` on the six playable turns. The bundle had `audio_artifact_ready=6`, `audio_artifact_missing=0`, `playback_autoplay_attempt=6`, `playback_record_start=6`, `playback_end_natural=5`, `autoplay_rejected=0`, and no raw audio / PCM / base64 / blob in the four JSON files.

本轮也拆出三个非本 WP 修复范围的问题。第一，Turn 3 的长回复在进入 TTS 前已经不完整：`assistantText` 与 `ttsRequestText` 完全相同，均为 508 字，并都停在 `- 播放缓冲:`；该 turn 的 audio artifact ready、`played=true`、`playback_end_natural` 均成立。因此这不是 audio playback 截断，而是 LLM 输出/stream 在 TTS 前已被截断或提前结束。当前四件套没有 provider `finish_reason` / token usage / max-token evidence，无法区分 provider token cap、LLM stream cutoff 或 orchestration stop condition。

The smoke also exposed three issues outside this WP's fix scope. First, the long Turn 3 reply was already incomplete before TTS: `assistantText` and `ttsRequestText` were identical, both 508 characters, and both ended at `- 播放缓冲:`. The same turn had audio artifact ready, `played=true`, and `playback_end_natural`. Therefore this was not audio playback truncation; the LLM output/stream had already been truncated or ended early before TTS. The current four-file bundle does not include provider `finish_reason` / token usage / max-token evidence, so it cannot distinguish provider token cap, LLM stream cutoff, or orchestration stop condition.

第二，延迟主因在本轮可观测字段中非常清楚：ASR provider timing 约 346–475ms；普通 turn 的 LLM 约 2.5–3.2s，TTS 约 1.8–5.2s；Turn 3 的 LLM 约 12.85s，TTS 约 44.85s，`ttsRequestToFirstChunkMs=42188ms`，`asrFinalToPlaybackStartMs≈57170ms`，dominant bucket 为 `tts_synthesis`。这说明当前 artifact route 对长回复仍近似 offline，不能提供早首音频。

Second, the latency root was clear in the newly observable fields: ASR provider timing was about 346–475ms; normal turns had LLM around 2.5–3.2s and TTS around 1.8–5.2s; Turn 3 had LLM around 12.85s, TTS around 44.85s, `ttsRequestToFirstChunkMs=42188ms`, `asrFinalToPlaybackStartMs≈57170ms`, and dominant bucket `tts_synthesis`. This shows the current artifact route remains offline-like for long replies and cannot provide early first audio.

第三，turn lifecycle 中有两次 punctuation-only `。` 被 `min_content_suppressed`，以及一次 generation 5 的 `owner_live_barge_in`。generation 5 的短回复 `好，你说吧。我听着。` 开始播放约 1.2s 后被 barge-in commit 停止，随后记录 `chunks_sent_after_barge_in` 直到下一 turn 注册；这解释了 Owner 感到中途打断/没有完整回复的一个具体实例。四件套不含 raw audio，所以不能判定该 barge-in 是真实说话、鼠标声还是环境瞬态，只能确认它满足了当前 energy threshold。

Third, the turn lifecycle had two punctuation-only `。` turns suppressed by `min_content_suppressed`, plus one generation-5 `owner_live_barge_in`. The short generation-5 reply `好，你说吧。我听着。` was stopped by a barge-in commit about 1.2s after playback start, then `chunks_sent_after_barge_in` continued until the next turn registered. This explains one concrete case where the Owner perceived mid-turn interruption / incomplete reply. The four-file bundle has no raw audio, so it cannot determine whether that barge-in was true speech, a mouse click, or an environmental transient; it can only confirm that the current energy threshold was met.

Downlink 不是本轮主要根因：`serverEventToClientReceiveMs.p95=692ms`、`max=999ms`、`clientProcessMs.p95≈0.3ms`、full render p95≈1.4ms，且 lag growth 为 false。`snapshotBytesRatio` 仍高，但没有出现分钟级下行队列堆积。

Downlink was not the main root cause in this smoke: `serverEventToClientReceiveMs.p95=692ms`, `max=999ms`, `clientProcessMs.p95≈0.3ms`, full-render p95≈1.4ms, and lag growth was false. `snapshotBytesRatio` remained high, but there was no minute-scale downlink queue buildup.

## 8. Redlines / 红线

- 不改 WebSocket schema、`ServerMessage`、`ClientMessage`、`src/types.ts` 或 provider interface。
  Do not modify the WebSocket schema, `ServerMessage`, `ClientMessage`, `src/types.ts`, or provider interfaces.
- 不改 ASR、endpointing、min-content gate、VAD、TTS/LLM provider behavior、registry 或 playback semantics。
  Do not modify ASR, endpointing, the min-content gate, VAD, TTS/LLM provider behavior, registry, or playback semantics.
- 不实现 R2 streaming、AudioWorklet、Unity、Memory runtime、noise suppression、AEC 或 no-headset gate。
  Do not implement R2 streaming, AudioWorklet, Unity, Memory runtime, noise suppression, AEC, or the no-headset gate.
- 不导出 raw audio、PCM、base64、audio blob、secret、token 或 private payload。
  Do not export raw audio, PCM, base64, audio blobs, secrets, tokens, or private payloads.
- 不触 Walla WEM，不编辑 Google Drive mirror，不提交音频、模型或二进制。
  Do not touch Walla WEM, do not edit the Google Drive mirror, and do not commit audio, model, or binary files.

## 9. 后续 WP / Follow-up WPs

若短测显示 dominant bucket 是 `tts_synthesis`，下一步应进入 `WP-VOICE-TTS-FIRST-AUDIO-LATENCY-DIAGNOSTICS-01`，重点分析 CosyVoice provider first-audio、chunking、merge 和 artifact ready。若 dominant bucket 是 `llm_generation`，下一步应分析 LLM request / first-token / completion。

If the smoke shows the dominant bucket is `tts_synthesis`, the next step should be `WP-VOICE-TTS-FIRST-AUDIO-LATENCY-DIAGNOSTICS-01`, focusing on CosyVoice provider first-audio, chunking, merge, and artifact readiness. If the dominant bucket is `llm_generation`, the next step should analyze LLM request / first-token / completion.

若 dominant bucket 仍落在 playback start 或证据不完整，应先补 browser scheduling / downlink / artifact-readiness 证据，而不是直接调 endpointing 或替换 provider。

If the dominant bucket still sits in playback start or the evidence is incomplete, the next step should improve browser scheduling / downlink / artifact-readiness evidence before tuning endpointing or replacing providers.
