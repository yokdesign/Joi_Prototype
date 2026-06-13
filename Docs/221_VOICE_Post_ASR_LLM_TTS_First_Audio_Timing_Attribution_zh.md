# VOICE Post-ASR LLM/TTS First-audio Timing Attribution / VOICE 后 ASR LLM/TTS 首音频计时归因

| 字段 / Field | 值 / Value |
| --- | --- |
| Status / 状态 | Implementation Record + Short Smoke Evidence · Non-frozen |
| WP / 工作包 | WP-VOICE-POST-ASR-LLM-TTS-FIRST-AUDIO-TIMING-ATTRIBUTION-01 |
| Baseline / 基线 | 093144eb4a201a877895ecf0ddcc6c8bf8f2db1c |
| Date / 日期 | 2026-06-13（UTC+8） |
| Execution side / 执行端 | Win11 Codex -> HIMO-KL-JOI |
| Repo / 仓库 | /home/agent/Joi_Prototype |
| Decision class / 决策类别 | Dev/debug instrumentation record · NOT DEC · No runtime behavior change |
| Related docs / 相关文档 | Docs/218, Docs/219, Docs/220 |

## 1. 目的 / Purpose

本文归档 `WP-VOICE-POST-ASR-LLM-TTS-FIRST-AUDIO-TIMING-ATTRIBUTION-01` 的实现和短测证据。Doc 220 已经把旧的 ASR-final 延迟虚高问题收敛到 client marker 与 server ASR timing 的冲突；本轮继续把 ASR final 之后的等待拆到 LLM、TTS、artifact ready、autoplay 和 playback start。

This document archives the implementation and short-smoke evidence for `WP-VOICE-POST-ASR-LLM-TTS-FIRST-AUDIO-TIMING-ATTRIBUTION-01`. Doc 220 already narrowed the old inflated ASR-final latency to a conflict between client markers and server ASR timing; this round decomposes the post-ASR wait into LLM, TTS, artifact readiness, autoplay, and playback start.

本文只记录 dev/debug attribution instrumentation。它不改变 ASR、endpointing、TTS、LLM、provider routing、registry、WebSocket schema、runtime behavior、OPC、R2 streaming、AudioWorklet、Memory runtime、Unity、no-headset 或噪声处理。

This document records dev/debug attribution instrumentation only. It changes no ASR, endpointing, TTS, LLM, provider routing, registry, WebSocket schema, runtime behavior, OPC, R2 streaming, AudioWorklet, Memory runtime, Unity, no-headset behavior, or noise handling.

## 2. 问题 / Problem

Owner 仍然感到实时语音延迟偏高，但 Doc 220 的证据显示 SenseVoice provider 推理本体只有几十毫秒，server-observed `speechEndToAsrFinalMs` 也明显低于旧 client-derived 数值。因此下一步不能继续把所有慢感都归因给 ASR final，而必须观察 ASR final 之后的路径。

The Owner still perceives realtime voice latency as high, but Doc 220 showed SenseVoice provider inference in tens of milliseconds and server-observed `speechEndToAsrFinalMs` much lower than the old client-derived values. Therefore the next step must not attribute all perceived slowness to ASR finalization; it must observe the path after ASR final.

旧 `latency.turnTimelines[]` 对 LLM request、LLM first token、TTS request、TTS first audio、artifact ready 和 playback start 的字段不完整。某些真实 bundle 中还出现了 wall-clock timestamp 与 browser performance timestamp 混用，以及同一 generation 的 artifact marks 落在下一 cycle 导致归因丢失的问题。

The old `latency.turnTimelines[]` did not fully populate LLM request, LLM first token, TTS request, TTS first audio, artifact ready, and playback start fields. Some real bundles also mixed wall-clock timestamps with browser performance timestamps, and artifact marks for the same generation could land in the next cycle, causing attribution loss.

## 3. 实现范围 / Implementation Scope

实现只触碰 Owner Continuous dev/debug latency export。核心改动位于 `public/debug-console-owner-continuous-voice.js`，测试覆盖位于 `tests/ui/debugConsoleOwnerContinuousVoice.test.ts`。

The implementation only touches the Owner Continuous dev/debug latency export. The core change is in `public/debug-console-owner-continuous-voice.js`, with test coverage in `tests/ui/debugConsoleOwnerContinuousVoice.test.ts`.

新增字段是 additive 的 JSON export 字段，不改现有 `logs`、`playbackRecords`、`turnTranscripts`，也不新增 endpoint 或 WebSocket message。导出仍然不包含 raw audio、PCM、base64 audio 或 audio blob。

The new fields are additive JSON export fields. They do not rename existing `logs`, `playbackRecords`, or `turnTranscripts`, and they add no endpoint or WebSocket message. The export still contains no raw audio, PCM, base64 audio, or audio blob.

## 4. 新增字段 / Added Fields

| Field / 字段 | Meaning / 含义 |
| --- | --- |
| `asrFinalToLlmRequestStartMs` | 中文：ASR final 到 LLM request anchor 的等待；当前 client 路径以 ASR final 作为非 streaming LLM request anchor。<br>English: wait from ASR final to the LLM request anchor; the current client path anchors non-streaming LLM request at ASR final. |
| `llmRequestStartedAt` / `llmCompletedAt` | 中文：LLM 区间的开始与完成 anchor。<br>English: start and completion anchors for the LLM interval. |
| `llmRequestDurationMs` / `llmDurationMs` | 中文：从 ASR final anchor 到 assistant text ready 的非 streaming LLM 等待。<br>English: non-streaming LLM wait from the ASR-final anchor to assistant-text readiness. |
| `llmFirstTokenAt` / `llmTimingStatus` | 中文：当前非 streaming client export 无法观察 first token，状态显式为 `not_observed_non_streaming`。<br>English: the current non-streaming client export cannot observe first token, so the status is explicitly `not_observed_non_streaming`. |
| `assistantTextReadyAt` / `asrFinalToAssistantTextReadyMs` | 中文：assistant text 可用的时间和 ASR final 到该时间的等待。<br>English: assistant-text readiness time and the wait from ASR final to that point. |
| `ttsRequestStartedAt` / `ttsCompletedAt` | 中文：TTS request 到 artifact-ready 之间的 artifact-route 近似区间。<br>English: artifact-route approximation for the interval from TTS request to artifact readiness. |
| `ttsRequestDurationMs` / `ttsDurationMs` | 中文：从 assistant text ready 到 WAV artifact ready 的等待。<br>English: wait from assistant-text readiness to WAV artifact readiness. |
| `ttsFirstChunkStartedAt` / `ttsTimingStatus` | 中文：当前 artifact route 不能观察 first chunk，状态显式为 `artifact_observed_first_chunk_not_observed`。<br>English: the current artifact route cannot observe first chunk, so the status is explicitly `artifact_observed_first_chunk_not_observed`. |
| `asrFinalToArtifactReadyMs` | 中文：ASR final 到音频 artifact ready 的总等待。<br>English: total wait from ASR final to audio artifact readiness. |
| `asrFinalToPlaybackStartMs` | 中文：ASR final 到 browser playback start 的总等待。<br>English: total wait from ASR final to browser playback start. |
| `dominantPostAsrLatencyBucket` | 中文：当前可见 bucket 中最大的等待来源，例如 `llm_generation`、`tts_synthesis`、`playback_start`。<br>English: largest currently visible wait bucket, such as `llm_generation`, `tts_synthesis`, or `playback_start`. |
| `postAsrLatencyWarning` | 中文：不可观察或缺失证据的明确 warning。<br>English: explicit warnings for unobservable or missing evidence. |

## 5. 归因语义 / Attribution Semantics

本轮不假装拥有 streaming LLM first-token 证据。当前 LLM 路径是非 streaming text-ready 观察，因此 `llmFirstTokenAt` 保持 `null`，`llmTimingStatus` 使用 `not_observed_non_streaming`，避免把未知 first-token 伪装成已观测。

This round does not pretend to have streaming LLM first-token evidence. The current LLM path observes non-streaming text readiness, so `llmFirstTokenAt` remains `null` and `llmTimingStatus` is `not_observed_non_streaming`, avoiding a false claim that first-token timing was observed.

本轮也不假装拥有 TTS first chunk 证据。当前 Main Voice 仍通过 existing WAV artifact route 承载，client 只能看到 `tts_audio_uri_received` / artifact ready / download / playback，因此 `ttsTimingStatus` 使用 `artifact_observed_first_chunk_not_observed`。

This round also does not pretend to have TTS first-chunk evidence. Main Voice still uses the existing WAV artifact route, so the client can only observe `tts_audio_uri_received` / artifact readiness / download / playback. Therefore `ttsTimingStatus` is `artifact_observed_first_chunk_not_observed`.

实现修复了两类 attribution 误读：第一，post-ASR duration 使用 browser performance marks，避免把 server wall-clock ASR timestamps 与 browser-relative marks 相减；第二，同一 generation 的 marks 即使跨 cycle，也会合并到同一个 turn timeline。

The implementation fixes two attribution misreads. First, post-ASR durations use browser performance marks, avoiding subtraction between server wall-clock ASR timestamps and browser-relative marks. Second, marks for the same generation are joined into the same turn timeline even when they cross cycle boundaries.

## 6. 短测证据 / Short Smoke Evidence

Owner 的 5 句短测反馈是：五句都能够自动出声，第三句从识别到听到 JOI 的声音明显更慢；没有出现无声、没有文字、明显识别错误、结尾拆轮或重复前半句；waveform UI 可见。

The Owner's five-turn short-smoke feedback was: all five turns autoplayed, the third turn was noticeably slower from recognition to hearing JOI, and there was no silence, no missing text, no obvious recognition error, no end-of-turn split, and no repeated first half; the waveform UI was visible.

最新读取到的 auto-export latest bundle 是 session `debug-xwvyvx`，manifest 位于 `/tmp/joi-owner-continuous-exports/latest/manifest.json`，四个 JSON 文件位于 `/tmp/joi-owner-continuous-exports/debug-xwvyvx/1781364017971/`。该 bundle 有 5 个 `turnTimelines[]`、5 个 `playbackRecords`、`audio_artifact_ready=5`、`audio_artifact_missing=0`、`playback_autoplay_attempt=5`、`playback_record_start=5`、`playback_end_natural=5`、`autoplay_rejected=0`、`min_content_suppressed=0`，且未发现 raw audio / PCM / base64 / blob。

The latest auto-export bundle read by the worker was session `debug-xwvyvx`, with manifest at `/tmp/joi-owner-continuous-exports/latest/manifest.json` and the four JSON files under `/tmp/joi-owner-continuous-exports/debug-xwvyvx/1781364017971/`. The bundle contained 5 `turnTimelines[]`, 5 `playbackRecords`, `audio_artifact_ready=5`, `audio_artifact_missing=0`, `playback_autoplay_attempt=5`, `playback_record_start=5`, `playback_end_natural=5`, `autoplay_rejected=0`, `min_content_suppressed=0`, and no raw audio / PCM / base64 / blob.

该 bundle 也暴露了本轮最终修复的归因缺陷：Turn 1 出现巨大 `ttsRequestDurationMs`，部分后续 turn 的 artifact/playback timing 为 `null`。原因不是播放失败，而是 pre-fix export 把不同时间轴混算、且没有把同一 generation 的跨 cycle marks 合并。本轮新增的回归测试正是为了防止该类误读再次进入 latency report。

The same bundle exposed the attribution defect fixed by this round: Turn 1 had a huge `ttsRequestDurationMs`, and some later turns had `null` artifact/playback timing. The cause was not playback failure; it was the pre-fix export mixing different clocks and not joining cross-cycle marks for the same generation. The new regression tests were added specifically to prevent that misread from re-entering the latency report.

## 7. 验证 / Validation

目标回归测试已通过，覆盖跨 cycle post-ASR mark 合并，以及 wall-clock / browser-performance 时间轴隔离。四个相关测试面也已通过：Owner Continuous UI export、owner continuous export route、CosyVoice TTS provider、SenseVoice ASR provider。

Targeted regression tests passed for cross-cycle post-ASR mark joining and wall-clock / browser-performance separation. The four-file targeted unit surface also passed: Owner Continuous UI export tests, owner continuous export route tests, CosyVoice TTS provider tests, and SenseVoice ASR provider tests.

验证命令包括 `npm run test:unit -- tests/ui/debugConsoleOwnerContinuousVoice.test.ts -t 'joins post-ASR artifact marks|does not mix server wall-clock ASR timing'` 和 `npm run test:unit -- tests/ui/debugConsoleOwnerContinuousVoice.test.ts tests/websocket/ownerContinuousExportRoute.test.ts tests/providers/cosyVoiceTtsProvider.test.ts tests/providers/senseVoiceAsrProvider.test.ts`。

Validation commands included `npm run test:unit -- tests/ui/debugConsoleOwnerContinuousVoice.test.ts -t 'joins post-ASR artifact marks|does not mix server wall-clock ASR timing'` and `npm run test:unit -- tests/ui/debugConsoleOwnerContinuousVoice.test.ts tests/websocket/ownerContinuousExportRoute.test.ts tests/providers/cosyVoiceTtsProvider.test.ts tests/providers/senseVoiceAsrProvider.test.ts`.

文档落地后的完整验证仍需在最终 checkpoint 中报告 `git diff --check`、`npm run docs:check-bilingual`、`npm run build` 和 `npm run after:verify`。这些 gate 是本实现记录的验证 gate，不是 runtime 行为声明。

Full validation after documentation landing must still report `git diff --check`, `npm run docs:check-bilingual`, `npm run build`, and `npm run after:verify` in the final checkpoint. These gates are validation gates for this implementation record, not runtime behavior claims.

## 8. 结论 / Conclusion

本轮结论是：R1-D headphone debug baseline 的 autoplay / artifact correctness 没有被本轮推翻；Owner 仍感到延迟偏高，且第三句更慢，但现在 export 可以把 ASR final 之后的 LLM / TTS / first-audio / playback-start 区间显式拆开，而不是继续把慢感误报给 ASR final。

The conclusion of this round is that the R1-D headphone debug baseline for autoplay / artifact correctness is not overturned. The Owner still perceives latency as high, and the third turn was slower, but the export can now explicitly separate the LLM / TTS / first-audio / playback-start intervals after ASR final instead of misreporting the perceived slowness as ASR-final latency.

这不是 latency fix，也不是产品级低延迟验收。它是下一轮 latency debugging 的测量地基。下一步应在安静环境 + 耳机 + auto-export 四件套下重跑短测或 formal retest，读取新字段中的 dominant bucket，再决定是进入 LLM first-token、CosyVoice first-audio、artifact/playback start，还是继续 turn lifecycle / downlink 方向。

This is not a latency fix and not product-grade low-latency acceptance. It is the measurement foundation for the next latency debugging round. The next step should rerun a short smoke or formal retest in a quiet environment with headphones and the four-file auto-export bundle, read the new dominant bucket fields, and then decide whether to pursue LLM first-token, CosyVoice first-audio, artifact/playback start, or further turn lifecycle / downlink work.

## 9. Redlines / 红线

- 不因本文修改 ASR、endpointing、TTS、LLM、provider routing、registry 或 WebSocket schema。
  Do not modify ASR, endpointing, TTS, LLM, provider routing, registry, or WebSocket schema because of this document.
- 不把非 streaming LLM 路径伪装成已观测 first token。
  Do not pretend the non-streaming LLM path has observed first-token timing.
- 不把 artifact route 伪装成已观测 TTS first chunk。
  Do not pretend the artifact route has observed TTS first-chunk timing.
- 不把 5-turn smoke 当成 formal latency acceptance。
  Do not treat the five-turn smoke as formal latency acceptance.
- 不触 Walla WEM，不编辑 Google Drive mirror，不提交音频或二进制。
  Do not touch Walla WEM, do not edit the Google Drive mirror, and do not commit audio or binary files.

## 10. 后续 WP / Follow-up WPs

推荐下一步是 `VERIFY-VOICE-POST-ASR-TIMING-5TURN-REFRESHED-SMOKE`：刷新浏览器页面后，用相同 5 句短测确认最新 export 字段不再出现巨大 wall/performance 混算值，并记录第三句慢的 dominant bucket。

The recommended next step is `VERIFY-VOICE-POST-ASR-TIMING-5TURN-REFRESHED-SMOKE`: refresh the browser page, rerun the same five-turn short smoke, confirm the latest export fields no longer show huge wall/performance mixed values, and record the dominant bucket for the slower third turn.

若 refreshed smoke 显示 dominant bucket 落在 TTS，则后续实现 WP 应是 `WP-VOICE-TTS-FIRST-AUDIO-LATENCY-DIAGNOSTICS-01`。若 dominant bucket 落在 LLM，则后续应检查 LLM request / first-token route。若仍落在 playback start，则应检查 browser autoplay/playback scheduling。

If the refreshed smoke shows the dominant bucket is TTS, the follow-up implementation WP should be `WP-VOICE-TTS-FIRST-AUDIO-LATENCY-DIAGNOSTICS-01`. If the dominant bucket is LLM, the follow-up should inspect the LLM request / first-token route. If it remains playback start, the follow-up should inspect browser autoplay/playback scheduling.
