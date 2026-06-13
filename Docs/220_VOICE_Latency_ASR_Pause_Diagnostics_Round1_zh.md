# VOICE Latency / ASR Pause Diagnostics Round 1 / VOICE 延迟与 ASR 停顿诊断第一轮

| 字段 / Field | 值 / Value |
| --- | --- |
| Status / 状态 | Diagnostics Record · Docs-only · Non-frozen |
| WP / 工作包 | WP-VOICE-LATENCY-ASR-PAUSE-DIAGNOSTICS-01 |
| Baseline / 基线 | 07ac5a20cdab3a3d334e553403e3a54479e92890 |
| Date / 日期 | 2026-06-13（UTC+8） |
| Execution side / 执行端 | Win11 Codex -> HIMO-KL-JOI |
| Repo / 仓库 | /home/agent/Joi_Prototype |
| Decision class / 决策类别 | Diagnostic record · NOT DEC · No implementation authorization |
| Related docs / 相关文档 | Docs/218, Docs/219, Docs/214, Docs/215 |

## 1. 目的 / Purpose

本文归档 Post R1-D 之后的第一轮 latency / ASR pause diagnostics。目标是把正式 R1-D 的高延迟事实与后续 instrumentation smoke 的细分计时证据合并，给下一轮低延迟实现或复测提供清晰入口。

This document archives the first latency / ASR pause diagnostic round after R1-D. The goal is to combine the high-latency facts from the formal R1-D retest with the segmented timing evidence from later instrumentation smoke, so the next low-latency implementation or retest has a clear entry point.

本文不授权代码修改、runtime smoke、8894 重启、OPC / tunnel / provider service 重启、provider 替换、ASR/TTS/LLM/registry/WebSocket schema 修改、Memory runtime、Unity、R2 streaming、AudioWorklet、降噪或 no-headset 实现。

This document authorizes no code change, runtime smoke, 8894 restart, OPC / tunnel / provider-service restart, provider replacement, ASR/TTS/LLM/registry/WebSocket schema change, Memory runtime, Unity, R2 streaming, AudioWorklet, denoising, or no-headset implementation.

## 2. 证据来源 / Evidence Sources

正式 R1-D headphone debug baseline 来自 Doc 218 / DEC-136，session `debug-2fx716`，turn count `27`，playbackRecords `25`，playable `25/25`，`audio_artifact_missing=0`，`HEAD 404 opus=0`，`autoplay_rejected=0`，`speechEndToAsrFinalMs` p50 `4476.6ms`，p95 `19541.8ms`，`snapshotBytesRatio=0.9270`。

The formal R1-D headphone debug baseline comes from Doc 218 / DEC-136, session `debug-2fx716`, with turn count `27`, playbackRecords `25`, playable `25/25`, `audio_artifact_missing=0`, `HEAD 404 opus=0`, `autoplay_rejected=0`, `speechEndToAsrFinalMs` p50 `4476.6ms`, p95 `19541.8ms`, and `snapshotBytesRatio=0.9270`.

后续 instrumentation smoke 来自 `/tmp/joi-owner-continuous-exports/latest/manifest.json`，session `debug-zndt50`，auto-export version `owner-continuous-auto-export-v1`，turn count `5`，playbackRecords `4`，`snapshotBytesRatio=0.8688250050735278`，四个 JSON 导出均在 `/tmp/joi-owner-continuous-exports/debug-zndt50/1781356689878/` 下。

The later instrumentation smoke comes from `/tmp/joi-owner-continuous-exports/latest/manifest.json`, session `debug-zndt50`, auto-export version `owner-continuous-auto-export-v1`, turn count `5`, playbackRecords `4`, `snapshotBytesRatio=0.8688250050735278`, with the four JSON exports under `/tmp/joi-owner-continuous-exports/debug-zndt50/1781356689878/`.

## 3. 关键观测 / Key Observations

最新短测不是 formal 25-turn latency acceptance test，不能替代正式 R1-D 指标。但它包含 `latency.turnTimelines[]`、server-side ASR provider timing、mic/capture readiness 和 min-content suppression evidence，因此足以做第一轮归因方向判断。

The latest short smoke is not a formal 25-turn latency acceptance test and cannot replace the formal R1-D metrics. However, it includes `latency.turnTimelines[]`, server-side ASR provider timing, mic/capture readiness, and min-content suppression evidence, so it is sufficient for a first attribution-direction decision.

| Metric / 指标 | Latest smoke value / 最新短测值 | Interpretation / 解释 |
| --- | --- | --- |
| ASR provider infer duration / ASR provider 推理耗时 | 中文：5 个 turn 为 `42.9-54.4ms`，均值约 `50.7ms`。<br>English: five turns were `42.9-54.4ms`, mean about `50.7ms`. | 中文：SenseVoice provider 推理本体不是秒级延迟主因。<br>English: SenseVoice provider inference itself is not the seconds-level latency driver. |
| `speechEndToAsrFinalMs` | 中文：3 个有值 turn 为 `2142.4ms`、`3035.3ms`、`4946.6ms`，均值约 `3374.8ms`。<br>English: three populated turns were `2142.4ms`, `3035.3ms`, and `4946.6ms`, mean about `3374.8ms`. | 中文：延迟主要落在 speech-end 到 ASR final / turn finalization / orchestration 区间，而不是 provider compute。<br>English: the latency mainly sits between speech-end and ASR final / turn finalization / orchestration, not provider compute. |
| Turn 3 `嗯。` / 第三轮 `嗯。` | 中文：ASR final 正确为 `嗯。`，但 `minContentSuppressed=true`，reason `filler_only`，无 JOI 回复。<br>English: ASR final was correctly `嗯。`, but `minContentSuppressed=true`, reason `filler_only`, with no JOI reply. | 中文：这是当前 min-content 语义，而不是 autoplay 或 TTS failure。<br>English: this is current min-content semantics, not an autoplay or TTS failure. |
| Playback / 播放 | 中文：4 个 playback records 均为自然结束，`audio_artifact_missing=0`，`autoplay_rejected=0`。<br>English: four playback records ended naturally, with `audio_artifact_missing=0` and `autoplay_rejected=0`. | 中文：本轮不指向 artifact/playback correctness regression。<br>English: this round does not indicate an artifact/playback correctness regression. |
| Raw audio export / 原始音频导出 | 中文：未发现 raw audio / PCM / base64 / blob。<br>English: no raw audio / PCM / base64 / blob was found. | 中文：auto-export 证据仍符合治理边界。<br>English: auto-export evidence remains inside the governance boundary. |

## 4. 初步归因 / Preliminary Attribution

第一轮结论是：当前秒级 ASR-final 延迟不应优先归咎于 SenseVoice provider 推理本体。最新短测显示 provider infer 只有几十毫秒，而 `speechEndToAsrFinalMs` 是数秒级，因此下一步应拆解 speech-end detection、deferred ASR final polling、turn finalization、snapshot/downlink backpressure 与 client-side marker pairing。

The Round 1 conclusion is that the current seconds-level ASR-final latency should not be primarily attributed to SenseVoice provider inference itself. The latest short smoke shows provider inference in tens of milliseconds while `speechEndToAsrFinalMs` is seconds-level, so the next step should decompose speech-end detection, deferred ASR-final polling, turn finalization, snapshot/downlink backpressure, and client-side marker pairing.

正式 R1-D 的 p95 `19541.8ms` 仍然没有被解释。因为该正式复测发生在最新 ASR provider timing / first-utterance diagnostics 完整落地之前，当前不能把短测的 5-turn 数值外推为正式 p95 已解决。

The formal R1-D p95 of `19541.8ms` remains unexplained. Because that formal retest happened before the latest ASR provider timing / first-utterance diagnostics fully landed, the 5-turn short-smoke values must not be extrapolated into a claim that the formal p95 is solved.

第 21 句类 pause/repetition 问题仍需要新的正式 bundle。新 bundle 必须包含 `turnTimelines[]`、ASR provider timing、partial/final sequence preview、min-content suppression fields、downlink byte/ratio evidence，以及 transcript/log/latency/downlink 四件套。

Turn-21 style pause/repetition issues still require a new formal bundle. The new bundle must include `turnTimelines[]`, ASR provider timing, partial/final sequence previews, min-content suppression fields, downlink byte/ratio evidence, and the transcript/log/latency/downlink four-file export set.

## 5. 不改变的结论 / Unchanged Conclusions

R1-D headphone debug baseline 仍然 accepted，但只限耳机调试模式下的 artifact / playback / autoplay / auto-export correctness。本文不把当前系统提升为 product-grade realtime voice，也不接受 no-headset、noisy-room robustness、latency SLO、memory/co-presence、Unity 或 R2 streaming。

The R1-D headphone debug baseline remains accepted, but only for artifact / playback / autoplay / auto-export correctness in headphone debug mode. This document does not promote the current system to product-grade realtime voice and does not accept no-headset, noisy-room robustness, latency SLO, memory/co-presence, Unity, or R2 streaming.

`WP-VOICE-MIN-CONTENT-CONTEXT-AWARE-BACKCHANNEL-PLAN` 仍是 pending / not started。第三轮 `嗯。` 被 suppression 的证据支持该未来 WP 的必要性，但本文不改变 min-content gate 行为。

`WP-VOICE-MIN-CONTENT-CONTEXT-AWARE-BACKCHANNEL-PLAN` remains pending / not started. The Turn 3 `嗯。` suppression evidence supports the need for that future WP, but this document changes no min-content gate behavior.

## 6. 下一步 / Next Steps

下一步首选是 `VERIFY-VOICE-LATENCY-ASR-PAUSE-FORMAL-RETEST-WITH-TIMELINES`，在安静环境和耳机模式下跑 20-30 turn browser validation，并强制读取 auto-export latest bundle。该复测应以解释 p95 为目标，而不是以“是否能出声”为目标。

The preferred next step is `VERIFY-VOICE-LATENCY-ASR-PAUSE-FORMAL-RETEST-WITH-TIMELINES`, a 20-30 turn browser validation in a quiet environment with headphones, followed by reading the auto-export latest bundle. That retest should aim to explain p95, not merely verify that JOI can produce sound.

如果 formal retest 继续显示 provider infer 为几十毫秒而 `speechEndToAsrFinalMs` 为数秒到十几秒，则下一实现 WP 应优先检查 endpoint finalization / deferred ASR polling / turn lifecycle scheduling，而不是替换 ASR provider 或调整 TTS。

If the formal retest again shows provider inference in tens of milliseconds while `speechEndToAsrFinalMs` remains seconds to tens of seconds, the next implementation WP should prioritize endpoint finalization / deferred ASR polling / turn lifecycle scheduling, rather than replacing the ASR provider or tuning TTS.

如果 formal retest 中 `speechEndToAsrFinalMs` 已稳定下降，但 Owner 仍感到慢，则下一诊断应转向 LLM first token、CosyVoice request-to-first-audio、artifact download-to-playback start，以及 R2 streaming plan 的 first-audio strategy。

If the formal retest shows `speechEndToAsrFinalMs` has stabilized lower but the Owner still feels latency, the next diagnostic should shift to LLM first token, CosyVoice request-to-first-audio, artifact download-to-playback start, and the R2 streaming plan's first-audio strategy.

## 7. Redlines / 红线

- 不因本文修改 `src/**`、`public/**` 或 `tests/**`。
  Do not modify `src/**`, `public/**`, or `tests/**` because of this document.
- 不把 5-turn smoke 当成 formal latency acceptance。
  Do not treat the 5-turn smoke as formal latency acceptance.
- 不把 `filler_only` suppression 误报为 TTS/autoplay failure。
  Do not misreport `filler_only` suppression as TTS/autoplay failure.
- 不在 formal timeline evidence 之前替换 ASR provider。
  Do not replace the ASR provider before formal timeline evidence exists.
- 不触 Walla WEM，不编辑 Google Drive mirror。
  Do not touch Walla WEM and do not edit the Google Drive mirror.
