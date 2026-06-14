# VOICE LLM Finish Reason / Token Truncation Diagnostics / VOICE LLM 完成原因与 token 截断诊断

| 字段 / Field | 值 / Value |
| --- | --- |
| Status / 状态 | Implementation Record + Runtime Validation Deferred · Frozen Exception DEC-138 |
| WP / 工作包 | WP-VOICE-LLM-FINISH-REASON-TOKEN-TRUNCATION-DIAGNOSTICS-01 |
| Baseline / 基线 | 72a5a027d9d96367a7c9fbced4c402c6468bcf76 |
| Date / 日期 | 2026-06-14（UTC+8） |
| Execution side / 执行端 | Win11 Codex -> HIMO-KL-JOI |
| Repo / 仓库 | /home/agent/Joi_Prototype |
| Decision class / 决策类别 | Dev/debug instrumentation record · DEC-138 frozen exception · No runtime behavior change |
| Related docs / 相关文档 | Docs/218, Docs/219, Docs/220, Docs/221, Docs/222 |

## 1. 目的 / Purpose

本文归档 `WP-VOICE-LLM-FINISH-REASON-TOKEN-TRUNCATION-DIAGNOSTICS-01` 的实现边界。Doc 222 已经证明长回复慢点主要落在 post-ASR 的 LLM/TTS 链路，并发现一次长回复在进入 TTS 前已经停止在 `- 播放缓冲:`。

This document archives the implementation boundary for `WP-VOICE-LLM-FINISH-REASON-TOKEN-TRUNCATION-DIAGNOSTICS-01`. Doc 222 already showed that long-reply slowness sits in the post-ASR LLM/TTS path and found one long reply that had already stopped at `- 播放缓冲:` before TTS.

本 WP 不修复延迟、不改变 LLM 文本、不改变 TTS 行为。它只补充可审计 metadata，让下一轮能判断输出是否因为 provider finish reason、token cap、stream cutoff、local truncation heuristic 或 TTS handoff 变化而不完整。

This WP does not fix latency, change LLM text, or change TTS behavior. It only adds auditable metadata so the next round can determine whether incomplete output came from provider finish reason, token cap, stream cutoff, a local truncation heuristic, or a TTS handoff change.

## 2. 问题 / Problem

上一轮证据显示 `assistantText` 与 `ttsRequestText` 完全相同，并且都停在 `- 播放缓冲:`。这说明音频播放并不是截断源头，但当时四件套没有 `finish_reason`、usage、max token 或 stop sequence，因此无法继续归因。

The previous evidence showed that `assistantText` and `ttsRequestText` were identical and both ended at `- 播放缓冲:`. That proved audio playback was not the truncation source, but the four-file bundle did not contain `finish_reason`, usage, max tokens, or stop sequence, so attribution could not continue.

如果继续只看最终文字和 TTS artifact，长回复截断会被误读成 TTS 问题、播放问题或 ASR 问题。需要在不改变 runtime 行为的前提下，把 LLM completion metadata 作为 debug-only evidence 写入现有 export。

If we keep looking only at final text and TTS artifacts, long-reply truncation can be misread as a TTS, playback, or ASR problem. The system needs LLM completion metadata as debug-only evidence in the existing export without changing runtime behavior.

## 3. 决策 / Decision

DEC-138 授权一个最小 frozen exception：只允许 `src/orchestrator/duplexOrchestrator.ts` 继续在既有 `turn_finished.payload.transcript.responseTiming` 内追加 bounded debug-only metadata。非冻结的 `RealLLMProvider` 可捕获 OpenAI-compatible streaming completion metadata；Debug Console 前端可把字段映射到现有 `latency.turnTimelines[]`。

DEC-138 authorizes a minimal frozen exception: only `src/orchestrator/duplexOrchestrator.ts` may continue appending bounded debug-only metadata inside the existing `turn_finished.payload.transcript.responseTiming`. The non-frozen `RealLLMProvider` may capture OpenAI-compatible streaming completion metadata, and the Debug Console frontend may map the fields into existing `latency.turnTimelines[]`.

本决策不新增 WebSocket message，不修改 `ServerMessage` / `ClientMessage` / `src/types.ts`，不修改 provider interface，不改变 prompt、memory、routing policy、ASR、TTS、LLM 输出策略或 playback semantics。

This decision adds no WebSocket message, modifies no `ServerMessage` / `ClientMessage` / `src/types.ts`, changes no provider interface, and changes no prompt, memory, routing policy, ASR, TTS, LLM output policy, or playback semantics.

## 4. 新增字段 / Added Fields

| Field / 字段 | Meaning / 含义 |
| --- | --- |
| `llmProvider`, `llmModel`, `llmRoute` | 中文：安全的 provider/model/route 标签，不含 key、base URL 或 request body。<br>English: safe provider/model/route labels without keys, base URL, or request body. |
| `llmMaxOutputTokens`, `llmTimeoutMs` | 中文：配置层输出上限与可见 timeout 配置；不可见时为 `null`。<br>English: configured output cap and visible timeout config; `null` when not available. |
| `llmFinishReason`, `llmStopReason`, `llmStopSequence` | 中文：provider completion stop metadata；不可见时为 `null`。<br>English: provider completion stop metadata; `null` when not visible. |
| `llmUsageInputTokens`, `llmUsageOutputTokens`, `llmUsageTotalTokens`, `llmUsageStatus` | 中文：token usage 摘要；`observed` / `not_observed_provider_black_box` / `not_available`。<br>English: token usage summary with `observed` / `not_observed_provider_black_box` / `not_available`. |
| `llmOutputCharLength`, `llmOutputPreview`, `llmOutputEndingPreview` | 中文：有界文本长度与预览，用于判断输出尾部形态。<br>English: bounded text length and previews for judging output endings. |
| `llmOutputLooksTruncated`, `llmOutputTruncationReason` | 中文：只读 heuristic，可能值包括 `finish_reason_length`、`max_tokens_reached`、`stop_sequence`、`timeout`、`local_truncation`、`unknown`、`not_truncated`。<br>English: read-only heuristic with values such as `finish_reason_length`, `max_tokens_reached`, `stop_sequence`, `timeout`, `local_truncation`, `unknown`, and `not_truncated`. |
| `assistantTextCharLength`, `ttsRequestTextCharLength`, `assistantTextEqualsTtsRequestText` | 中文：判断进入 TTS 前后文字是否一致。<br>English: checks whether text before and into TTS is identical. |
| `ttsRequestTextPreview`, `llmToTtsTextChanged`, `llmToTtsTextChangeReason` | 中文：有界 TTS handoff 预览与变化原因。<br>English: bounded TTS handoff preview and text-change reason. |

## 5. 安全与隐私 / Safety And Privacy

所有预览都保持有界；本 WP 不导出 raw prompt、provider request body、API key、token、base URL、raw audio、PCM、base64 audio 或 audio blob。`stream_options.include_usage` 只请求 provider 返回 usage metadata，不改变 prompt、temperature、model、routing 或 max token 策略。

All previews stay bounded. This WP does not export raw prompts, provider request bodies, API keys, tokens, base URLs, raw audio, PCM, base64 audio, or audio blobs. `stream_options.include_usage` only asks the provider for usage metadata and does not change the prompt, temperature, model, routing, or max-token policy.

## 6. 验证 / Validation

目标测试覆盖 provider finish/usage capture、orchestrator `responseTiming` additive metadata、frontend latency export mapping、bounded preview/no secret guard、TTS handoff equality、以及既有 timing 字段不回退。本轮完成 code-level validation：targeted unit tests、build、docs bilingual check、`Docs/DOC_MANIFEST.json` parse、`git diff --check`、以及 `JOI_FROZEN_EXCEPTION=DEC-138_LLM_FINISH_REASON_TRUNCATION_DIAGNOSTICS npm run after:verify`。

Targeted tests cover provider finish/usage capture, additive orchestrator `responseTiming` metadata, frontend latency-export mapping, bounded preview / no-secret guards, TTS handoff equality, and preservation of existing timing fields. This round completes code-level validation: targeted unit tests, build, docs bilingual check, `Docs/DOC_MANIFEST.json` parse, `git diff --check`, and `JOI_FROZEN_EXCEPTION=DEC-138_LLM_FINISH_REASON_TRUNCATION_DIAGNOSTICS npm run after:verify`.

## 7. 运行时验证延期 / Runtime Validation Deferred

Owner 已说明当前环境不适合做语音测试。因此本 WP 不运行 browser voice smoke，不要求 Owner 说话，也不把当前噪声环境产生的数据用于 R1-D、latency 或 ASR 判断。运行时验证状态为 deferred。

The Owner stated that the current environment is unsuitable for voice testing. Therefore this WP runs no browser voice smoke, asks for no Owner speech, and does not use data from the current noisy environment for R1-D, latency, or ASR judgment. Runtime validation is deferred.

后续必须在安静环境与耳机模式下另起 quiet-room browser smoke，读取 auto-export 四件套，确认 `latency.turnTimelines[]` 中新增 LLM finish/usage/truncation 字段真实可见、raw audio absent、autoplay/playback evidence 可信，再决定是否进入 LLM output-cap diagnostics 或 `WP-VOICE-TTS-FIRST-AUDIO-LATENCY-DIAGNOSTICS-01`。

A later quiet-room browser smoke with headphones must read the auto-export bundle and confirm that the new LLM finish / usage / truncation fields are visible in `latency.turnTimelines[]`, raw audio remains absent, and autoplay/playback evidence is trustworthy before deciding whether to enter LLM output-cap diagnostics or `WP-VOICE-TTS-FIRST-AUDIO-LATENCY-DIAGNOSTICS-01`.

## 7a. 导出接线修复 / Export Wiring Fix

后续综合 smoke `debug-0gw9gf` 暴露了一个接线缺口：memory evidence 与 TTS timing 字段已经出现在真实 auto-export 中，但 `llmFinishReason`、`llmUsageStatus`、`llmOutputLooksTruncated` 和 `assistantTextEqualsTtsRequestText` 等 LLM completion 字段在四件套中均为缺失。

A later combined smoke, `debug-0gw9gf`, exposed a wiring gap: memory evidence and TTS timing fields were already present in the real auto-export bundle, but LLM completion fields such as `llmFinishReason`, `llmUsageStatus`, `llmOutputLooksTruncated`, and `assistantTextEqualsTtsRequestText` were absent across the four-file bundle.

只读检查确认 server / provider 层已经把这些字段写入既有 `turn_finished.payload.transcript.responseTiming`，Debug Console 也已经把 `responseTiming` 合并进 turn diagnostics。真正缺口在 `buildLatencyTurnTimelines()`：它输出了 timing/status 字段，却遗漏了既有 diagnostics 上的 LLM finish / usage / truncation / TTS handoff 字段。

Read-only inspection confirmed that the server / provider layer already writes these fields into the existing `turn_finished.payload.transcript.responseTiming`, and the Debug Console already merges `responseTiming` into turn diagnostics. The actual gap is in `buildLatencyTurnTimelines()`: it emits timing/status fields but omitted the LLM finish / usage / truncation / TTS handoff fields already present on diagnostics.

修复策略是只补 client-side export projection：把既有 bounded diagnostics 字段映射进 `latency.turnTimelines[]`，并用 UI export 回归测试锁定。该修复不改变 LLM prompt、model、routing、provider behavior、ASR/TTS behavior、memory runtime、WebSocket schema、playback semantics、raw prompt/secret export 或 raw-audio export。

The fix is limited to client-side export projection: map the existing bounded diagnostics into `latency.turnTimelines[]` and lock the behavior with a UI export regression test. It changes no LLM prompt, model, routing, provider behavior, ASR/TTS behavior, memory runtime, WebSocket schema, playback semantics, raw prompt / secret export, or raw-audio export.

本小节不改变 Doc 223 的原始技术结论：runtime/browser voice validation 仍需要在安静耳机环境中完成；本次修复的 acceptance 标准是 auto-export 中 LLM finish / usage / truncation 字段真实可见，且 memory/TTS/playback evidence 不回退。

This section does not change Doc 223's original technical conclusion: runtime/browser voice validation still must be completed in a quiet headphone environment. The acceptance criterion for this fix is that the LLM finish / usage / truncation fields are visible in auto-export while memory/TTS/playback evidence does not regress.

短 browser smoke `debug-rjpbte` 已完成该 acceptance check：`turnTimelines[]` 共 5 条，全部包含 `llmProvider`、`llmModel`、`llmFinishReason`、`llmUsageStatus`、token usage、`llmOutputLooksTruncated`、`llmOutputTruncationReason`、`assistantTextEqualsTtsRequestText` 与 memory evidence。5 条 playback record 全部 `played=true` 且自然结束，`audio_artifact_missing=0`，`audio_artifact_not_expected=0`，`autoplay_rejected=0`，raw audio / PCM / base64 / blob absent。

Short browser smoke `debug-rjpbte` completed that acceptance check: `turnTimelines[]` has 5 entries, and all include `llmProvider`, `llmModel`, `llmFinishReason`, `llmUsageStatus`, token usage, `llmOutputLooksTruncated`, `llmOutputTruncationReason`, `assistantTextEqualsTtsRequestText`, and memory evidence. All 5 playback records are `played=true` and ended naturally, with `audio_artifact_missing=0`, `audio_artifact_not_expected=0`, `autoplay_rejected=0`, and raw audio / PCM / base64 / blob absent.

该 smoke 还解释了 Owner 主观反馈中的第三句延迟：第三句 `llmFinishReason=stop`、`llmOutputLooksTruncated=false`、`assistantTextEqualsTtsRequestText=true`，但 `ttsRequestDurationMs` 约 31.4s、`ttsRequestToFirstChunkMs` 约 29.4s，dominant bucket 为 `tts_synthesis`。因此本轮主要慢点不在 ASR finalization、LLM finish truncation、artifact route 或 playback-start，而在长回复 TTS synthesis / first-audio latency。

The smoke also explains the Owner's subjective report that the third turn was slow: the third turn had `llmFinishReason=stop`, `llmOutputLooksTruncated=false`, and `assistantTextEqualsTtsRequestText=true`, but `ttsRequestDurationMs` was about 31.4s, `ttsRequestToFirstChunkMs` about 29.4s, and the dominant bucket was `tts_synthesis`. Therefore the main slowdown in this round is not ASR finalization, LLM finish truncation, the artifact route, or playback-start delay; it is long-response TTS synthesis / first-audio latency.

## 8. 红线 / Redlines

- 不改 ASR / endpointing / min-content / VAD / noise suppression。
  Do not change ASR / endpointing / min-content / VAD / noise suppression.
- 不改 TTS provider behavior、LLM prompt、memory、routing policy 或 provider interface。
  Do not change TTS provider behavior, LLM prompts, memory, routing policy, or provider interfaces.
- 不改 WebSocket schema、`ServerMessage`、`ClientMessage` 或 `src/types.ts`。
  Do not change the WebSocket schema, `ServerMessage`, `ClientMessage`, or `src/types.ts`.
- 不实现 R2 streaming、AudioWorklet、Unity、Memory runtime 或 no-headset gate。
  Do not implement R2 streaming, AudioWorklet, Unity, Memory runtime, or the no-headset gate.
- 不导出 raw audio、PCM、base64、audio blob、secret、token、raw prompt 或 provider request body。
  Do not export raw audio, PCM, base64, audio blobs, secrets, tokens, raw prompts, or provider request bodies.

## 9. 后续 WP / Follow-up WPs

若 smoke 显示 `finish_reason=length` 或 usage 接近 `llmMaxOutputTokens`，下一步应单独进入 LLM output cap / prompt-length diagnostics；若 finish reason 正常但长回复首音频仍慢，下一步应进入 `WP-VOICE-TTS-FIRST-AUDIO-LATENCY-DIAGNOSTICS-01`。两者都不应混入 ASR endpointing 或 noise work。

If the smoke shows `finish_reason=length` or usage near `llmMaxOutputTokens`, the next step should be a separate LLM output-cap / prompt-length diagnostics WP. If the finish reason is normal but long-reply first audio remains slow, the next step should be `WP-VOICE-TTS-FIRST-AUDIO-LATENCY-DIAGNOSTICS-01`. Neither path should be mixed with ASR endpointing or noise work.
