# VOICE TTS First-audio Latency Diagnostics / VOICE TTS 首音频延迟诊断

| 字段 / Field | 值 / Value |
| --- | --- |
| Status / 状态 | Implementation Record + Runtime Smoke Completed · Frozen Exception DEC-140 |
| WP / 工作包 | WP-VOICE-TTS-FIRST-AUDIO-LATENCY-DIAGNOSTICS-01 |
| Baseline / 基线 | 5c77b89e... (`5c77b89 fix(voice): export LLM finish diagnostics`) |
| Date / 日期 | 2026-06-14（UTC+8） |
| Execution side / 执行端 | Win11 Codex -> HIMO-KL-JOI |
| Repo / 仓库 | /home/agent/Joi_Prototype |
| Decision class / 决策类别 | Dev/debug instrumentation record · DEC-140 frozen exception · No runtime behavior change |
| Related docs / 相关文档 | Docs/219, Docs/220, Docs/221, Docs/222, Docs/223, Docs/225 |

## 1. 目的 / Purpose

本文归档 `WP-VOICE-TTS-FIRST-AUDIO-LATENCY-DIAGNOSTICS-01` 的实现边界。上一轮已经证明 LLM finish / usage / truncation diagnostics 进入 auto-export，并且长回复没有 token 截断；剩余主要慢点落在 TTS synthesis / first-audio attribution 上。

This document archives the implementation boundary for `WP-VOICE-TTS-FIRST-AUDIO-LATENCY-DIAGNOSTICS-01`. The previous round proved that LLM finish / usage / truncation diagnostics reached auto-export and that the long reply was not token-truncated; the remaining main slowdown sits in TTS synthesis / first-audio attribution.

本 WP 只补诊断字段，不优化 TTS，不实现 streaming，不改变 CosyVoice 参数、chunk size、timeout、音色、输出格式或播放语义。

This WP only adds diagnostic fields. It does not optimize TTS, implement streaming, or change CosyVoice parameters, chunk size, timeout, voice, output format, or playback semantics.

## 2. 问题 / Problem

之前的 `ttsRequestToFirstChunkMs` 近似来自 server/browser artifact readiness 和文本 chunk callback，无法证明 CosyVoice 的真实第一段音频何时完成，也无法区分第一 chunk 合成、后续 chunk 合成、WAV merge、artifact write 或 artifact-after-completion 架构限制。

The previous `ttsRequestToFirstChunkMs` was approximated from server/browser artifact readiness and text chunk callbacks. It could not prove when the first real CosyVoice audio segment completed, and it could not separate first chunk synthesis, later chunk synthesis, WAV merge, artifact write, or the artifact-after-completion architectural limitation.

如果继续只看最终 WAV artifact，长回复慢感会被粗略归为 `tts_synthesis`，但工程上不知道慢在第一段、后续段、合并、写盘，还是当前离线 artifact route 必须等完整 WAV 才能播放。

If we continue looking only at the final WAV artifact, long-reply slowness is broadly labeled `tts_synthesis`, but engineering cannot tell whether the delay is in the first segment, later segments, merge, disk write, or the current offline artifact route that requires the complete WAV before playback.

## 3. 决策 / Decision

DEC-140 授权一个最小 frozen exception：`src/orchestrator/duplexOrchestrator.ts` 只读取 TTS provider 的可选 diagnostics getter，并把有界 TTS timing metadata 附加到既有 `turn_finished.payload.transcript.responseTiming`。这不是新 WebSocket message，也不是 schema change。

DEC-140 authorizes a minimal frozen exception: `src/orchestrator/duplexOrchestrator.ts` only reads an optional diagnostics getter from the TTS provider and appends bounded TTS timing metadata to the existing `turn_finished.payload.transcript.responseTiming`. This is not a new WebSocket message and not a schema change.

非冻结 `CosyVoiceTtsProvider` 记录每个合成 chunk 的开始/结束、WAV merge、artifact write 和 artifact ready；Debug Console 将这些字段投影到既有 `latency.turnTimelines[]`。

The non-frozen `CosyVoiceTtsProvider` records each synthesis chunk start/end, WAV merge, artifact write, and artifact readiness. The Debug Console projects those fields into the existing `latency.turnTimelines[]`.

## 4. 新增字段 / Added Fields

| Field / 字段 | Meaning / 含义 |
| --- | --- |
| `ttsProvider`, `ttsVoice`, `ttsFormat` | 中文：安全 provider/voice/format 标签；不包含 endpoint、key、secret。<br>English: safe provider/voice/format labels without endpoint, key, or secret. |
| `ttsInputCharLength`, `ttsInputPreview` | 中文：TTS 输入长度与有界预览；仅用于诊断，不导出 raw prompt。<br>English: TTS input length and bounded preview for diagnostics only, not raw-prompt export. |
| `ttsChunkingStartedAt`, `ttsChunkingCompletedAt`, `ttsChunkCount`, `ttsChunkCharLengths`, `ttsChunkingStrategy` | 中文：文本切分摘要，用于判断长文本是否进入多段合成。<br>English: text chunking summary used to tell whether long text entered multi-call synthesis. |
| `ttsFirstChunkStartedAt`, `ttsFirstChunkCompletedAt`, `ttsRequestToFirstChunkStartMs`, `ttsRequestToFirstChunkCompleteMs`, `ttsFirstChunkDurationMs` | 中文：第一段 CosyVoice HTTP 合成的真实开始/完成 timing；不是可播放首音频。<br>English: true start/completion timing for the first CosyVoice HTTP synthesis segment; not necessarily playable first audio. |
| `ttsChunkDurationP50Ms`, `ttsChunkDurationP95Ms`, `ttsChunkDurationMaxMs`, `ttsSlowestChunkIndex`, `ttsSlowestChunkDurationMs`, `ttsSlowestChunkCharLength` | 中文：chunk synthesis 分布和最慢段定位。<br>English: chunk synthesis distribution and slowest-segment location. |
| `ttsMergeStartedAt`, `ttsMergeCompletedAt`, `ttsMergeDurationMs` | 中文：WAV merge timing。<br>English: WAV merge timing. |
| `ttsArtifactWriteStartedAt`, `ttsArtifactWriteCompletedAt`, `ttsArtifactWriteDurationMs`, `audioArtifactReadyAt` | 中文：artifact 写入与可下载就绪 timing。<br>English: artifact write and downloadable-readiness timing. |
| `ttsRequestToArtifactReadyMs`, `ttsFirstChunkCompleteToArtifactReadyMs`, `ttsCompleteToArtifactReadyMs` | 中文：从请求/第一段完成/TTS 合成完成到最终 artifact ready 的间隔。<br>English: intervals from request / first segment completion / TTS synthesis completion to final artifact readiness. |
| `dominantTtsLatencyBucket`, `ttsLatencyWarning`, `ttsFirstAudioAvailableDuringSynthesis` | 中文：TTS 内部主导慢点、架构提示，以及当前路径是否能在合成中提供可播放首音频。<br>English: dominant internal TTS bottleneck, architectural warning, and whether the current path can provide playable first audio during synthesis. |

## 5. 架构结论 / Architectural Finding

当前路径仍是 artifact-after-completion：CosyVoice 分段合成完成后才进行 WAV merge 和 artifact write，浏览器只能在最终 WAV artifact ready 后播放。`ttsFirstAudioAvailableDuringSynthesis=false` 是刻意暴露的事实，不是失败状态。

The current path remains artifact-after-completion: CosyVoice segments are synthesized first, then WAV merge and artifact write happen, and the browser can only play after the final WAV artifact is ready. `ttsFirstAudioAvailableDuringSynthesis=false` is an intentionally exposed fact, not a failure state.

因此，本 WP 能证明“第一段音频 bytes 何时合成完成”和“用户何时能听到”之间存在结构性间隔。优化这个间隔需要后续 TTS first-audio optimization 或 R2 streaming predecision，不能在本 WP 内偷偷实现。

Therefore this WP can prove the structural gap between when the first audio bytes finish synthesizing and when the user can hear anything. Optimizing that gap requires a later TTS first-audio optimization or R2 streaming predecision and must not be smuggled into this WP.

## 6. 安全与隐私 / Safety And Privacy

本 WP 不导出 raw audio、PCM、base64 audio、WAV bytes、audio blob、API key、token、provider raw request body、raw memory dump 或 full prompt。artifact observation 中的 TTS diagnostics 会去除文本 preview；provider getter 与 latency export 只保留有界预览。

This WP exports no raw audio, PCM, base64 audio, WAV bytes, audio blobs, API keys, tokens, provider raw request bodies, raw memory dumps, or full prompts. TTS diagnostics attached to artifact observations remove text previews; the provider getter and latency export keep only bounded previews.

## 7. 验证 / Validation

已新增并通过目标测试：`tests/providers/cosyVoiceTtsProvider.test.ts` 覆盖 provider diagnostics 与 artifact observation redaction；`tests/orchestrator/serverResponseTimingAttribution.test.ts` 覆盖可选 TTS diagnostics getter 到 `responseTiming`；`tests/ui/debugConsoleOwnerContinuousVoice.test.ts` 覆盖 `latency.turnTimelines[]` 投影与 no raw-audio guard。

Targeted tests have been added and passed: `tests/providers/cosyVoiceTtsProvider.test.ts` covers provider diagnostics and artifact-observation redaction; `tests/orchestrator/serverResponseTimingAttribution.test.ts` covers the optional TTS diagnostics getter into `responseTiming`; `tests/ui/debugConsoleOwnerContinuousVoice.test.ts` covers `latency.turnTimelines[]` projection and no raw-audio guards.

扩展目标测试、build、docs check 和 `after:verify` 结果将在本 WP checkpoint 中记录。Runtime smoke 已在耳机模式和 Win11 本地浏览器中完成；Codex 内置浏览器仍不适合作为麦克风授权环境。

Expanded targeted tests, build, docs check, and `after:verify` results are recorded in the WP checkpoint. Runtime smoke was completed in a headphone browser session using the Win11 local browser; the Codex in-app browser remains unsuitable for microphone authorization.

## 8. 运行时验证 / Runtime Smoke

已执行：Owner 使用 Win11 本地浏览器打开 `?ownerContinuousVoiceV0=1&ownerContinuousAutoExportV0=1&downlinkLagV0=1&realtimeLatencyV0=1`，在耳机模式下完成五句短测。Owner 听感结论是五句均自动出声，第三句和第四句延迟明显，第三句接近 45 秒；没有无声、截断或怪声。

Completed: the Owner used the Win11 local browser with `?ownerContinuousVoiceV0=1&ownerContinuousAutoExportV0=1&downlinkLagV0=1&realtimeLatencyV0=1` and ran the five-turn short smoke in headphone mode. The subjective result was that all five replies autoplayed, Turn 3 and Turn 4 were slow, Turn 3 felt close to 45 seconds, and there was no silence, truncation, or odd noise.

| Evidence / 证据 | Value / 值 |
| --- | --- |
| Session / 会话 | `debug-lu6vl7` |
| Capture / 捕获 | `owner-auto-mqdktlfz-spuad6` |
| Manifest / 清单 | `/tmp/joi-owner-continuous-exports/latest/manifest.json` |
| Bundle / 四件套 | `/tmp/joi-owner-continuous-exports/debug-lu6vl7/1781429344092/` |
| HTTP latest endpoints / latest HTTP 端点 | manifest / transcript / log / latency / downlink all returned `200` valid JSON |
| Turn count / 轮次 | `5` |
| Playback records / 播放记录 | `5`, all `played=true`, all with `audioUri`, `startedAt`, and `endedAt` |
| Playback endings / 播放结束 | `5/5 playback_end_natural` |
| `audio_artifact_missing` | `0` |
| `autoplay_rejected` | `0` |
| `snapshotBytesRatio` | `0.8704943985697697` |
| Raw audio export / 原始音频导出 | absent: no raw audio / PCM / base64 / blob keys observed |

| Turn / 轮次 | ASR final / ASR 完成 | LLM duration / LLM 耗时 | TTS request / TTS 耗时 | First chunk complete / 首段完成 | Artifact ready / artifact 就绪 | ASR-final to playback / ASR 完成到播放 | Dominant TTS bucket / TTS 主导桶 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | `332ms` | `3385ms` | `4200ms` | `4199ms` | `4200ms` | `9823.9ms` | `first_chunk_synthesis` |
| 2 | `333ms` | `2351ms` | `2331ms` | `2331ms` | `2331ms` | `6922.7ms` | `first_chunk_synthesis` |
| 3 | `810ms` | `11473ms` | `36665ms` | `5102ms` | `36665ms` | `49895.9ms` | `artifact_after_completion_architecture` |
| 4 | `467ms` | `8619ms` | `22426ms` | `5562ms` | `22426ms` | `33146.2ms` | `artifact_after_completion_architecture` |
| 5 | `337ms` | `3576ms` | `5392ms` | `5391ms` | `5392ms` | `11198.5ms` | `first_chunk_synthesis` |

本轮证据显示第三句并非 ASR 或浏览器 playback-start 慢：ASR final 约 `810ms`，artifact-ready 到 playback-start 约 `2.9ms`。第三句慢点来自 LLM 约 `11.5s` 加 TTS artifact-after-completion 约 `36.7s`；首个 CosyVoice chunk 在约 `5.1s` 已合成完成，但当前离线 artifact route 直到 7 个 chunk 串行合成、merge 和 write 后才可播放。

The evidence shows that Turn 3 was not slow because of ASR or browser playback-start: ASR final took about `810ms`, and artifact-ready to playback-start took about `2.9ms`. The delay came from about `11.5s` of LLM time plus about `36.7s` of TTS artifact-after-completion time; the first CosyVoice chunk finished around `5.1s`, but the current offline artifact route was not playable until all seven chunks were synthesized sequentially, merged, and written.

第四句同样落在 artifact-after-completion 架构桶：LLM 约 `8.6s`，TTS artifact ready 约 `22.4s`，第一 chunk 约 `5.6s` 已完成但仍需等待 4 个 chunk 完整合成与最终 artifact 写入。

Turn 4 landed in the same artifact-after-completion architectural bucket: LLM took about `8.6s`, TTS artifact readiness took about `22.4s`, and the first chunk finished around `5.6s` but still had to wait for all four chunks and the final artifact write.

## 9. 红线 / Redlines

- 不改 ASR / endpointing / min-content / VAD / noise suppression。
  Do not change ASR / endpointing / min-content / VAD / noise suppression.
- 不改 CosyVoice 合成行为、chunk size、timeout、speed、音色或输出格式。
  Do not change CosyVoice synthesis behavior, chunk size, timeout, speed, voice, or output format.
- 不改 LLM prompt、memory、routing policy 或 provider interface。
  Do not change LLM prompts, memory, routing policy, or provider interfaces.
- 不改 WebSocket schema、`ServerMessage`、`ClientMessage` 或 `src/types.ts`。
  Do not change the WebSocket schema, `ServerMessage`, `ClientMessage`, or `src/types.ts`.
- 不实现 TTS streaming、R2 streaming、AudioWorklet、Unity、Memory runtime 或 no-headset gate。
  Do not implement TTS streaming, R2 streaming, AudioWorklet, Unity, Memory runtime, or the no-headset gate.
- 不导出 raw audio、PCM、base64、WAV bytes、audio blob、secret、token、raw prompt 或 provider request body。
  Do not export raw audio, PCM, base64, WAV bytes, audio blobs, secrets, tokens, raw prompts, or provider request bodies.

## 10. 后续 WP / Follow-up WPs

若 runtime smoke 证明 `dominantTtsLatencyBucket` 长期落在 `artifact_after_completion_architecture` 或 `later_chunk_synthesis`，下一步应在不改变当前基线的前提下规划 TTS first-audio optimization 或 R2 streaming predecision；若慢点集中在单个 chunk，则另起 CosyVoice chunk/prosody diagnostics。

If runtime smoke shows that `dominantTtsLatencyBucket` consistently lands on `artifact_after_completion_architecture` or `later_chunk_synthesis`, the next step should plan TTS first-audio optimization or an R2 streaming predecision without changing the current baseline. If the slowdown concentrates in a single chunk, start a separate CosyVoice chunk/prosody diagnostics WP.

本轮 smoke 已确认长回复慢点主要落在 `artifact_after_completion_architecture`，因此推荐下一步是 `WP-VOICE-TTS-FIRST-AUDIO-OPTIMIZATION-PREDECISION` 或 R2 streaming predecision，而不是继续调整 ASR、endpointing、LLM truncation 或浏览器播放。

This smoke confirmed that the long-reply slowdown mainly lands in `artifact_after_completion_architecture`, so the recommended next step is `WP-VOICE-TTS-FIRST-AUDIO-OPTIMIZATION-PREDECISION` or an R2 streaming predecision, not more ASR, endpointing, LLM truncation, or browser playback tuning.
