# Doc 229 — VOICE LLM + TTS Streaming Vertical Slice Prototype

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/229_VOICE_LLM_TTS_Streaming_Vertical_Slice_Prototype_zh.md` |
| 状态 / Status | Operational · Implementation record · RUNTIME EVIDENCE PASS / DEC-141 AFTER VERIFY PASS / AWAITING OWNER COMMIT AUTHORIZATION |
| WP | `WP-VOICE-LLM-TTS-STREAMING-VERTICAL-SLICE-PROTOTYPE-01` |
| Baseline / 基线 | `48463f8 docs(voice): add first playable chunk precheck` |
| 日期 / Date | 2026-06-14 |
| 执行端 / Execution side | Win11 Codex -> HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | Implementation prototype · NOT DEC · no default behavior change |
| Runtime impact | Behind explicit flags only |
| Code impact | Debug voice provider/client instrumentation and playback queue only |
| DECISION_LOG impact | None |

## 1. 目的 / Purpose

本 WP 在 Doc 228 的 precheck 之后，实现一个极小、behind-flag、debug-only 的 LLM + TTS streaming vertical slice prototype。目标是验证“首个可播放 TTS segment 是否可以早于最终 merged WAV artifact 被浏览器播放”，并保持现有 final artifact 路线可回滚。

This WP implements a tiny, behind-flag, debug-only LLM + TTS streaming vertical slice prototype after the Doc 228 precheck. The goal is to verify whether the first playable TTS segment can be played by the browser before the final merged WAV artifact, while keeping the existing final-artifact route as the rollback path.

本 WP 不把 streaming 设为默认，不声明 R2 streaming 已可用，不改变 product-grade voice 状态，也不改变 Doc 218 / DEC-136 的 headphone debug baseline acceptance 范围。

This WP does not make streaming the default, does not claim R2 streaming is available, does not change product-grade voice status, and does not change the Doc 218 / DEC-136 headphone debug baseline acceptance scope.

## 2. 启用条件 / Enablement Conditions

默认情况下，JOI 仍然使用 current final-WAV artifact-after-completion route。未显式开启 flag 时，CosyVoice 只写最终 `<turn>.wav` artifact，浏览器仍按 turn-level final artifact 播放。

By default, JOI still uses the current final-WAV artifact-after-completion route. Without explicit flags, CosyVoice writes only the final `<turn>.wav` artifact, and the browser continues to play turn-level final artifacts.

原型需要两个显式开关同时配合：浏览器 URL 使用 `?ttsStreamingVerticalSliceV0=1`，服务端本地 runtime 使用 `JOI_TTS_STREAMING_VERTICAL_SLICE_V0=1`。这是 debug-only gate，不应进入 production default。

The prototype requires two explicit switches in combination: the browser URL uses `?ttsStreamingVerticalSliceV0=1`, and the local server runtime uses `JOI_TTS_STREAMING_VERTICAL_SLICE_V0=1`. This is a debug-only gate and must not become a production default.

## 3. 实现摘要 / Implementation Summary

`CosyVoiceTtsProvider` 在 flag 开启时，会把每个成功的 CosyVoice synthesis chunk 先写成 segment-level WAV artifact，例如 `<turn>-seg-000.wav`。这些 segment artifact 仍通过现有 `/audio/tts-audio/<sessionId>/<filename>` 路由访问，并继续要求安全路径约束与 `HEAD` / `GET` 一致性。

When the flag is enabled, `CosyVoiceTtsProvider` writes each successful CosyVoice synthesis chunk as a segment-level WAV artifact first, for example `<turn>-seg-000.wav`. These segment artifacts are still accessed through the existing `/audio/tts-audio/<sessionId>/<filename>` route and continue to require safe path constraints and `HEAD` / `GET` consistency.

Provider 仍然在所有 chunk 完成后合并并写入最终 `<turn>.wav` artifact。`audio_artifact_ready` 继续表示最终 merged artifact ready，不被重新定义为 first segment ready。

The provider still merges all chunks and writes the final `<turn>.wav` artifact after all chunks complete. `audio_artifact_ready` continues to mean final merged artifact readiness and is not redefined as first segment readiness.

前端在 `ttsStreamingVerticalSliceV0=1` 时复用既有 `tts_chunk` message 的文本 chunk 时序，不改 `ServerMessage` / `ClientMessage`。浏览器根据 session、turn 和 segment index 推导 segment artifact URL，先 `HEAD` 验证，再按顺序排队播放。

When `ttsStreamingVerticalSliceV0=1`, the frontend reuses the existing `tts_chunk` message text-chunk timing and does not change `ServerMessage` / `ClientMessage`. The browser derives the segment artifact URL from session, turn, and segment index, validates it with `HEAD`, then queues playback in order.

## 4. 契约边界 / Contract Boundaries

本实现没有新增 endpoint，没有修改 WebSocket schema，没有修改 provider interface，也没有修改 ASR、endpointing、LLM prompt、memory injection、registry、TTS voice、CosyVoice chunking policy 或 model route。

This implementation adds no endpoint, changes no WebSocket schema, changes no provider interface, and changes no ASR, endpointing, LLM prompt, memory injection, registry, TTS voice, CosyVoice chunking policy, or model route.

前端 segment playback evidence 独立于最终 `playbackRecords[]`。segment 播放成功只记录在 `segmentPlaybackRecords[]`，不会伪造 turn-level `played=true`，也不会让未播放的 final artifact 被标记为已播放。

Frontend segment playback evidence is separate from final `playbackRecords[]`. A successful segment playback is recorded only in `segmentPlaybackRecords[]`; it does not fake turn-level `played=true` and does not mark an unplayed final artifact as played.

如果 segment 已经播放，最终 merged artifact ready 后不会再次自动播放整段，从而避免重复播报。最终 artifact 仍作为完整 artifact 存在，可用于回滚、下载和对照。

If segments have already played, the final merged artifact is not auto-played again when it becomes ready, preventing duplicate speech. The final artifact still exists as the complete artifact for rollback, download, and comparison.

## 5. 导出字段 / Export Fields

Owner Continuous export 现在保留 `segmentPlaybackRecords[]`，并在 `latency.turnTimelines[]` 中暴露 segment-level readiness/playback metadata。字段包括 `streamingVoiceEnabled`、`segmentPlaybackRecordCount`、`segmentArtifactCount`、`ttsFirstSegmentArtifactReadyAt`、`ttsFirstSegmentPlaybackStartedAt`、`ttsFirstSegmentReadyToPlaybackStartMs` 和 `segmentPlaybackTruthStatus`。

Owner Continuous export now preserves `segmentPlaybackRecords[]` and exposes segment-level readiness/playback metadata in `latency.turnTimelines[]`. Fields include `streamingVoiceEnabled`, `segmentPlaybackRecordCount`, `segmentArtifactCount`, `ttsFirstSegmentArtifactReadyAt`, `ttsFirstSegmentPlaybackStartedAt`, `ttsFirstSegmentReadyToPlaybackStartMs`, and `segmentPlaybackTruthStatus`.

Provider diagnostics 也会暴露有界的 segment artifact metadata：segment index、安全的 `audioUri`、byte count、artifact-ready timestamp 和有界 text preview。它不导出 raw audio bytes、PCM、base64、Blob、provider raw request、provider raw response、prompt body、API key、token、secret 或 base URL secret。

Provider diagnostics also expose bounded segment artifact metadata: segment index, safe `audioUri`, byte count, artifact-ready timestamp, and bounded text preview. It does not export raw audio bytes, PCM, base64, Blob, provider raw request, provider raw response, prompt body, API key, token, secret, or base URL secret.

## 6. 回滚行为 / Rollback Behavior

关闭 `ttsStreamingVerticalSliceV0` 或关闭 `JOI_TTS_STREAMING_VERTICAL_SLICE_V0` 后，系统回到既有 final-WAV artifact-after-completion route。默认路径不会生成 segment artifacts，也不会启用 segment playback queue。

Disabling `ttsStreamingVerticalSliceV0` or `JOI_TTS_STREAMING_VERTICAL_SLICE_V0` returns the system to the existing final-WAV artifact-after-completion route. The default path does not generate segment artifacts and does not enable the segment playback queue.

如果 runtime smoke 发现 segment 播放乱序、重复播放、barge-in 后继续播放、false `played=true`、raw-audio export、原生 audio controls 回归或明显听感损伤，应立即关闭 flag 并回退到 final artifact route。

If runtime smoke finds segment playback reordering, duplicate playback, playback continuing after barge-in, false `played=true`, raw-audio export, visible native audio controls returning, or obvious listening-quality damage, the flag should be turned off immediately and the system should fall back to the final artifact route.

## 7. 验证计划 / Validation Plan

本 WP 必须先通过 targeted unit/UI tests、build、docs check 和 `after:verify`，再进入 Win11 本地浏览器的安静耳机 runtime smoke。Codex 内置浏览器不能用于麦克风授权。

This WP must pass targeted unit/UI tests, build, docs check, and `after:verify` before entering quiet-headphone runtime smoke in the Win11 local browser. The Codex in-app browser cannot be used for microphone authorization.

runtime smoke URL 应为 `http://127.0.0.1:8894/?ownerContinuousVoiceV0=1&ownerContinuousAutoExportV0=1&downlinkLagV0=1&realtimeLatencyV0=1&ttsStreamingVerticalSliceV0=1`，服务端只允许在需要加载本地代码时重启 HIMO local `8894`，并显式带 `TTS_PROVIDER=cosyvoice`、`ASR_PROVIDER=sensevoice`、`LLM_PROVIDER=real` 和 `JOI_TTS_STREAMING_VERTICAL_SLICE_V0=1`。

The runtime-smoke URL should be `http://127.0.0.1:8894/?ownerContinuousVoiceV0=1&ownerContinuousAutoExportV0=1&downlinkLagV0=1&realtimeLatencyV0=1&ttsStreamingVerticalSliceV0=1`. The server may only restart HIMO local `8894` if needed to load local code, and must explicitly use `TTS_PROVIDER=cosyvoice`, `ASR_PROVIDER=sensevoice`, `LLM_PROVIDER=real`, and `JOI_TTS_STREAMING_VERTICAL_SLICE_V0=1`.

## 8. 最终验证状态 / Final Validation Status

Status: `RUNTIME EVIDENCE PASS / DEC-141 AFTER VERIFY PASS / AWAITING OWNER COMMIT AUTHORIZATION`.

状态：`RUNTIME EVIDENCE PASS / DEC-141 AFTER VERIFY PASS / AWAITING OWNER COMMIT AUTHORIZATION`。

Runtime evidence was collected across the segment-playback diagnostic chain. The original runtime smoke was blocked because `segmentPlaybackRecords=0` and `streamingVoiceEnabled=false`. The restored workstate then proved the flag path was armed, with `streamingVoiceRequested=true`, `streamingVoiceEnabled=true`, and `segmentPlaybackRecords=1`, but playback remained false because the segment was canceled by owner-armed autoplay rejection: `streaming_segment_canceled_autoplay_rejected`.

Runtime evidence 是沿着 segment-playback diagnostic chain 逐步收集的。最初 runtime smoke 被 blocked，因为 `segmentPlaybackRecords=0` 且 `streamingVoiceEnabled=false`。恢复 workstate 后，flag path 已被证实 arm：`streamingVoiceRequested=true`、`streamingVoiceEnabled=true`、`segmentPlaybackRecords=1`，但 playback 仍为 false，原因是 owner-armed autoplay rejection 触发了 `streaming_segment_canceled_autoplay_rejected`。

Segment playback diagnostics then identified the acceptance gap: autoplay rejection handling plus insufficient pending/current segment guard and final-artifact takeover instrumentation. The implementation added `recordSegmentPlaybackAttempt`, attempted/play/reject timestamps, `segmentPlaybackState`, pending/current segment guard, final artifact deferral metadata, owner-armed autoplay checks before segment play, and same-turn final-artifact deferral while a segment is pending/current.

Segment playback diagnostics 随后定位出验收缺口：autoplay rejection handling 不足，以及 pending/current segment guard 和 final-artifact takeover instrumentation 不足。实现侧补充了 `recordSegmentPlaybackAttempt`、attempt/play/reject timestamps、`segmentPlaybackState`、pending/current segment guard、final artifact deferral metadata、segment play 前的 owner-armed autoplay 检查，以及同一 turn segment pending/current 时的 final-artifact deferral。

The one-segment runtime verify session `debug-1o8bja` proved browser segment playback with `segmentPlaybackRecords=1`, `attempted=true`, `played=true`, and `state=ended`, but it did not prove first segment playback before final artifact readiness. The multi-segment runtime verify session `debug-1a9yzn` still produced only one chunk, so it also did not prove early advantage.

One-segment runtime verify session `debug-1o8bja` 已证明浏览器 segment playback：`segmentPlaybackRecords=1`、`attempted=true`、`played=true`、`state=ended`，但它没有证明 first segment playback 早于 final artifact readiness。Multi-segment runtime verify session `debug-1a9yzn` 仍只生成一个 chunk，因此也没有证明 early advantage。

The final forced multi-chunk runtime smoke passed in session `debug-t51zn7`. Evidence export path: `/tmp/joi-owner-continuous-exports/debug-t51zn7/1781703901511`. The smoke recorded turn count `1`, `streamingVoiceRequested=true`, `streamingVoiceEnabled=true`, TTS chunk count `4`, chunk lengths `5, 7, 9, 10`, `segmentPlaybackRecords=4`, `playbackRecords=0`, and all four segment records `attempted=true`, `played=true`, `state=ended`.

最终 forced multi-chunk runtime smoke 在 session `debug-t51zn7` 通过。Evidence export path 为 `/tmp/joi-owner-continuous-exports/debug-t51zn7/1781703901511`。该 smoke 记录 turn count `1`、`streamingVoiceRequested=true`、`streamingVoiceEnabled=true`、TTS chunk count `4`、chunk lengths `5, 7, 9, 10`、`segmentPlaybackRecords=4`、`playbackRecords=0`，四个 segment record 均为 `attempted=true`、`played=true`、`state=ended`。

The first segment playback started at `1781703868601`; the final/audio artifact became ready at `1781703875920`; `ttsFirstSegmentPlaybackBeforeFinalArtifactReady=true`; lead time was `7319ms`. OPC TTS `request_count` increased from `6` to `10`, matching the four forced chunks, and OPC ASR stayed healthy. Raw audio / PCM / base64 / blob scan found `0` payload hits. Targeted tests passed (`5` files / `540` tests), build passed, and `git diff --check` passed.

First segment playback started at `1781703868601`；final/audio artifact ready at `1781703875920`；`ttsFirstSegmentPlaybackBeforeFinalArtifactReady=true`；lead time 为 `7319ms`。OPC TTS `request_count` 从 `6` 增至 `10`，与四个 forced chunks 匹配，OPC ASR 保持健康。Raw audio / PCM / base64 / blob scan 为 `0` payload hits。Targeted tests 通过（`5` files / `540` tests），build 通过，`git diff --check` 通过。

Acceptance statement: Streaming segment playback was proven in real browser playback path under deterministic multi-chunk mode.

验收陈述：在 deterministic multi-chunk 模式下，streaming segment playback 已经在真实浏览器播放路径中被证实。

Known limitations: the final pass used mock LLM output plus the real TTS/browser playback path; a live LLM can still produce one chunk for short replies; first-audio advantage depends on multi-chunk response shape. MemoryManager `EACCES` was observed separately and is not part of this WP acceptance unless it affects evidence persistence in a future WP.

已知限制：最终通过的 smoke 使用 mock LLM output 加真实 TTS/browser playback path；live LLM 对短回复仍可能只产生一个 chunk；first-audio advantage 取决于回复是否形成 multi-chunk shape。MemoryManager `EACCES` 是单独观察到的问题，不属于本 WP acceptance，除非它在未来 WP 中影响 evidence persistence。

Safety notes: no raw audio, PCM, base64, blob, provider raw request, provider raw response, prompt body, token, API key, or secret was exported. Walla WEM remained untouched. The Google Drive mirror remained untouched. No commit or push is performed by this landing WP.

安全记录：未导出 raw audio、PCM、base64、blob、provider raw request、provider raw response、prompt body、token、API key 或 secret。Walla WEM 保持 untouched。Google Drive mirror 保持 untouched。本 landing WP 不执行 commit 或 push。

Landing verification note: DEC-141 now authorizes the exact frozen exception ledger `scripts/gate/frozen-exceptions/DEC-141_LLM_TTS_STREAMING_VERTICAL_SLICE_LANDING.txt` for `src/orchestrator/duplexOrchestrator.ts`. Gate verification passed as `JOI_FROZEN_EXCEPTION=DEC-141_LLM_TTS_STREAMING_VERTICAL_SLICE_LANDING npm run after:verify`. Plain `npm run after:verify` remains intentionally blocked for frozen-path edits without an explicit exception. This landing WP remains uncommitted and unpushed until Owner authorizes commit / push.

Landing verification note：DEC-141 现在通过精确 frozen exception ledger `scripts/gate/frozen-exceptions/DEC-141_LLM_TTS_STREAMING_VERTICAL_SLICE_LANDING.txt` 授权 `src/orchestrator/duplexOrchestrator.ts`。Gate verification 已以 `JOI_FROZEN_EXCEPTION=DEC-141_LLM_TTS_STREAMING_VERTICAL_SLICE_LANDING npm run after:verify` 通过。对于未显式 exception 的 frozen-path edit，plain `npm run after:verify` 仍应保持阻塞。本 landing WP 在 Owner 授权 commit / push 前仍不提交、不推送。

## 9. 非目标 / Non-goals

本 WP 不实现 R2 streaming，不新增 public streaming event contract，不引入 audio bytes over WebSocket，不引入 NVIDIA NIM、不 Docker、不下载模型、不改 OPC provider service、不接 Unity、不实现 AudioWorklet、不实现 no-headset / hands-free、不做 noise suppression、不做 memory runtime fix。

This WP does not implement R2 streaming, add a public streaming event contract, send audio bytes over WebSocket, introduce NVIDIA NIM, use Docker, download models, change the OPC provider service, connect Unity, implement AudioWorklet, implement no-headset / hands-free, implement noise suppression, or fix memory runtime behavior.

本 WP 不声明低延迟已解决。它只验证 first playable segment 是否能以 truthful / ordered / interruptible / exportable / rollback-safe 的方式降低首音频等待。

This WP does not claim latency is solved. It only verifies whether first playable segments can reduce first-audio waiting in a truthful, ordered, interruptible, exportable, and rollback-safe way.

## 10. 后续项 / Follow-ups

Recommended next actions are separate WPs: archive the Owner landing decision and commit scope if approved; investigate the separate MemoryManager `EACCES` evidence-persistence warning; optionally clean `.env.example` naming for CosyVoice provider variables; run an observational live-LLM multi-turn smoke only after Owner authorizes a new browser smoke; keep TTS H2H or VoxCPM comparison as independent provider-evaluation work.

推荐后续项均应拆为独立 WP：如 Owner 批准，归档 landing decision 与 commit scope；单独排查 MemoryManager `EACCES` 证据持久化警告；可选清理 `.env.example` 中 CosyVoice provider 变量命名；仅在 Owner 授权新的 browser smoke 后再做 live-LLM multi-turn 观察；TTS H2H 或 VoxCPM 对比继续作为独立 provider-evaluation 工作。

