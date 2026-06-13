# VOICE Latency / ASR Pause Diagnostics Round 1 / VOICE 延迟与 ASR 停顿诊断第一轮

| 字段 / Field | 值 / Value |
| --- | --- |
| Status / 状态 | Diagnostics Record + Attribution Instrumentation · Non-frozen |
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

## 8. Autonomous Round 01 Implementation / 自主第一轮实现

本轮在证据分析后选择 Path B：不调 endpointing 阈值、不降低 `silenceMsToEnd`、不替换 ASR provider，而是修正 latency attribution。原因是 `debug-csdhyx` 的慢 turn 内部出现冲突：server ASR timing 显示 speech-end 到 ASR final 约 `458ms`，但 client-derived `speechEndToAsrFinalMs` 显示 `13945.6ms`，说明 export attribution 会把错配的 client markers 误读为真实 ASR-final 延迟。

After evidence analysis, this round chose Path B: no endpointing threshold tuning, no `silenceMsToEnd` reduction, and no ASR provider replacement. Instead, it fixes latency attribution. The reason is an internal conflict in the slow `debug-csdhyx` turn: server ASR timing shows about `458ms` from speech-end to ASR final, while client-derived `speechEndToAsrFinalMs` shows `13945.6ms`, meaning export attribution can misread mismatched client markers as real ASR-final latency.

实现改动位于 `public/debug-console-owner-continuous-voice.js`，只影响 dev/debug latency export 的 `turnTimelines[]`。当 server `asrTiming` 为 `observed` 时，`speechEndToAsrFinalMs` 优先使用 server-observed timing；同时导出 `clientSpeechEndToAsrFinalMs`、`serverSpeechEndToAsrFinalMs`、`speechEndToAsrFinalSource`、`speechEndToAsrFinalConflictMs` 和 `latencyAttributionWarning`。如果 client/server 差异超过 `500ms`，标记 `client_server_speech_end_conflict`。

The implementation lives in `public/debug-console-owner-continuous-voice.js` and only affects the dev/debug latency export `turnTimelines[]`. When server `asrTiming` is `observed`, `speechEndToAsrFinalMs` prefers server-observed timing. The export also includes `clientSpeechEndToAsrFinalMs`, `serverSpeechEndToAsrFinalMs`, `speechEndToAsrFinalSource`, `speechEndToAsrFinalConflictMs`, and `latencyAttributionWarning`. If the client/server difference is greater than `500ms`, the warning is `client_server_speech_end_conflict`.

这不是 runtime 行为变更。它不改变 ASR、TTS、LLM、provider routing、registry、WebSocket schema、endpointing、min-content gate、playback、artifact readiness 或 autoplay 语义。它只让下一轮短 smoke / formal retest 可以判断“真的慢”还是“client marker 配对导致的虚高”。

This is not a runtime behavior change. It changes no ASR, TTS, LLM, provider routing, registry, WebSocket schema, endpointing, min-content gate, playback, artifact readiness, or autoplay semantics. It only lets the next short smoke / formal retest distinguish real latency from inflated latency caused by client-marker pairing.

## 9. Round 01 Next Smoke / 第一轮后的下一次短测

下一次短测仍使用安静环境 + 耳机 + auto-export 四件套。验收重点不只是 JOI 是否自动出声，而是 `latency.turnTimelines[]` 中是否出现：`speechEndToAsrFinalSource`、client/server 两套 ASR-final timing、冲突差值，以及必要时的 `client_server_speech_end_conflict`。

The next short smoke should still use a quiet environment, headphones, and the four-file auto-export bundle. The acceptance focus is not only whether JOI speaks automatically, but whether `latency.turnTimelines[]` contains `speechEndToAsrFinalSource`, both client and server ASR-final timings, the conflict delta, and `client_server_speech_end_conflict` when needed.

## 10. Round 01 Short Runtime Smoke / 第一轮短 runtime smoke

短测 session 为 `debug-31rnc8`，latest manifest 为 `/tmp/joi-owner-continuous-exports/latest/manifest.json`，实际导出目录为 `/tmp/joi-owner-continuous-exports/debug-31rnc8/1781360499727/`。本轮为安静环境 + 耳机模式 + auto-export 四件套，Owner 报告 5 句均自动出声，整体延迟仍偏大但每句差异不明显；没有明显拆成两轮，没有重复前半句，暂未出现明显识别不完整或错字，waveform UI 可见。

The short smoke session was `debug-31rnc8`, with latest manifest at `/tmp/joi-owner-continuous-exports/latest/manifest.json` and exported files under `/tmp/joi-owner-continuous-exports/debug-31rnc8/1781360499727/`. This was a quiet-environment, headphone-mode, four-file auto-export run. The Owner reported that all five turns autoplayed, overall latency was still high but similar across turns, no turn was obviously split into two, no repeated first half appeared, no obvious incomplete recognition or typo was observed, and the waveform UI was visible.

| Metric / 指标 | Value / 值 |
| --- | --- |
| turn count / 回合数 | `5` |
| playbackRecords / 播放记录 | `5` |
| `audio_artifact_ready` | `5` |
| `audio_artifact_missing` | `0` |
| `audio_artifact_not_expected` | `0` |
| `autoplay_rejected` | `0` |
| `min_content_suppressed` | `0` |
| raw audio / PCM / base64 / blob | absent / 不存在 |
| `snapshotBytesRatio` | `0.8575473212394907` |

新 attribution 字段已经在真实 auto-export 中出现。5 个 turn 的 `speechEndToAsrFinalSource` 均为 `server_asr_timing`，server-observed `speechEndToAsrFinalMs` 范围为 `362-1164ms`，ASR provider infer 范围约 `49.4-54.9ms`。4/5 个 turn 标记了 `client_server_speech_end_conflict`，旧 client-derived 值范围为约 `3820-10989ms`，明显高于 server-observed timing。

The new attribution fields appeared in the real auto-export. All five turns had `speechEndToAsrFinalSource=server_asr_timing`; server-observed `speechEndToAsrFinalMs` ranged from `362-1164ms`, and ASR provider inference was about `49.4-54.9ms`. Four out of five turns carried `client_server_speech_end_conflict`; the old client-derived values were about `3820-10989ms`, materially higher than the server-observed timing.

本轮结论更新：当前最大可行动瓶颈不是 SenseVoice provider compute，也不是已修正后的 ASR final 本身；更准确地说，旧 latency attribution 把 client marker 配对冲突误读成 ASR-final 慢。修正后，剩余体感延迟应继续向 ASR final 之后的 LLM / TTS / first-audio / playback-start 计时归因推进。当前 export 对 `llmDurationMs`、`ttsDurationMs`、`audioDownloadMs` 仍不够可靠，部分字段为 `null` 或出现负值，因此下一轮不应盲目调 endpointing，而应补 post-ASR timing attribution。

Updated conclusion: the current largest actionable bottleneck is not SenseVoice provider compute, and not ASR final itself after corrected attribution. More precisely, the old latency attribution could misread client-marker pairing conflicts as slow ASR finalization. After the fix, the remaining perceived latency should be attributed further into post-ASR LLM / TTS / first-audio / playback-start timing. The current export still does not reliably populate `llmDurationMs`, `ttsDurationMs`, or `audioDownloadMs`, with some fields `null` or negative, so the next round should not blindly tune endpointing and should instead add post-ASR timing attribution.
