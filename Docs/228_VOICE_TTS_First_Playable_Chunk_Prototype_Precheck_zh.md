# Doc 228 — VOICE TTS First Playable Chunk Prototype Precheck

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/228_VOICE_TTS_First_Playable_Chunk_Prototype_Precheck_zh.md` |
| 状态 / Status | Operational · Docs-only precheck · Non-frozen |
| WP | `WP-VOICE-TTS-FIRST-PLAYABLE-CHUNK-PROTOTYPE-PRECHECK` |
| Baseline / 基线 | `d89d2fe docs(voice): add TTS first-audio optimization predecision` |
| 日期 / Date | 2026-06-14 |
| 执行端 / Execution side | Win11 Codex -> HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | Docs-only decision-precheck · NOT DEC · no implementation authorization |
| Runtime impact | None |
| Code impact | None |
| DECISION_LOG impact | None |

## 1. 目的 / Purpose

本文预检查 JOI 是否可以从“等待完整 WAV artifact 后播放”推进到“first playable chunk / chunk-level playback queue”的最小原型路线。目标不是实现，而是把可行性、契约边界、证据要求、风险和回滚门槛写清楚，避免下一步在 runtime 中边写边改 contract。

This document prechecks whether JOI can move from “wait for the complete WAV artifact before playback” toward a minimal first playable chunk / chunk-level playback queue prototype. The goal is not implementation; it is to clarify feasibility, contract boundaries, evidence requirements, risks, and rollback gates before any runtime work changes contracts in motion.

本 WP 不改变任何 TTS、ASR、LLM、memory、WebSocket、endpoint、provider、CosyVoice 参数、前端播放、runtime 或测试行为。它只形成 Doc 228，供下一轮 Owner 决策使用。

This WP changes no TTS, ASR, LLM, memory, WebSocket, endpoint, provider, CosyVoice parameter, frontend playback, runtime, or test behavior. It only produces Doc 228 for the next Owner decision.

## 2. 基线证据 / Baseline Evidence

Doc 226 证明当前主要延迟不在 ASR final、不在 browser playback start，也不在 artifact route HEAD/GET。`debug-lu6vl7` 中第三句自动播放正常、`audio_artifact_missing=0`、`autoplay_rejected=0`、raw audio / PCM / base64 / blob absent，但用户等待接近 50 秒。

Doc 226 proved that the current main latency is not ASR finalization, browser playback start, or artifact-route HEAD/GET. In `debug-lu6vl7`, Turn 3 autoplay was valid, `audio_artifact_missing=0`, `autoplay_rejected=0`, and raw audio / PCM / base64 / blob were absent, but the user waited nearly 50 seconds.

该轮第三句的 first CosyVoice chunk 约 `5.1s` 完成，LLM 约 `11.5s`，TTS artifact ready 约 `36.7s`，ASR-final 到 playback start 约 `49.9s`。这说明首个音频 chunk 明显早于最终 artifact，但当前路径必须等待所有 chunk 串行合成、WAV merge 和最终 artifact write。

In that run, the first CosyVoice chunk completed at about `5.1s`, LLM took about `11.5s`, TTS artifact readiness took about `36.7s`, and ASR-final to playback start was about `49.9s`. This means the first audio chunk exists much earlier than the final artifact, but the current path waits for all chunks, WAV merge, and final artifact write.

Doc 227 因此推荐先做 first playable chunk precheck，再决定是否进入 R2 streaming predecision。本文就是该 precheck 的落地记录。

Doc 227 therefore recommended a first playable chunk precheck before deciding whether to enter an R2 streaming predecision. This document is that precheck record.

## 3. 当前完整 artifact 后播放契约 / Current Artifact-after-completion Contract

当前 `CosyVoiceTtsProvider.streamSpeak(...)` 会把 LLM 最终文本切成 synthesis chunks，串行调用 CosyVoice HTTP `/synthesize`，得到每段 WAV bytes 后先保存在内存数组中。全部 chunk 成功后，provider 才调用 `mergeWavChunks(...)` 合并成一个 WAV，并通过 `dumpAudioFile(...)` 写入 `artifacts/tts-audio/<session>/<turn>.wav`。

The current `CosyVoiceTtsProvider.streamSpeak(...)` splits the final LLM text into synthesis chunks, calls the CosyVoice HTTP `/synthesize` endpoint sequentially, and keeps each WAV byte payload in memory. Only after every chunk succeeds does the provider call `mergeWavChunks(...)` and write a single WAV to `artifacts/tts-audio/<session>/<turn>.wav` through `dumpAudioFile(...)`.

artifact route 已支持 `GET` 和 `HEAD`，路径为 `/audio/tts-audio/<sessionId>/<filename>`，并限制在 `artifacts/tts-audio/` 下。它当前允许 `.mp3`、`.wav`、`.opus` 扩展名，但 CosyVoice 主线实际生成 canonical `.wav`。

The artifact route supports `GET` and `HEAD` at `/audio/tts-audio/<sessionId>/<filename>` and constrains resolution under `artifacts/tts-audio/`. It currently permits `.mp3`, `.wav`, and `.opus` extensions, while the CosyVoice main path actually produces canonical `.wav`.

前端 Owner Continuous 路径当前是 turn-level playback model：`audio_artifact_ready` 代表一个可播放 turn artifact；`playbackRecords[]` 记录 `audioUri`、`played`、`startedAt`、`endedAt`、`playbackEndReason` 等 turn-level 事实。`played=true` 只在浏览器真实 `audio.play()` resolve 后记录。

The frontend Owner Continuous path is currently a turn-level playback model: `audio_artifact_ready` means a playable turn artifact; `playbackRecords[]` records turn-level facts such as `audioUri`, `played`, `startedAt`, `endedAt`, and `playbackEndReason`. `played=true` is recorded only after browser `audio.play()` resolves.

## 4. 首个可播放 chunk 可行性 / First Playable Chunk Feasibility

可行性结论是“谨慎可行，但只能先做极小 behind-flag 原型”。原因是 CosyVoice 每个 synthesis chunk 已经返回 WAV bytes，且 `mergeWavChunks(...)` 能解析各段 WAV 的 `fmt` / `data`，说明单段在格式上可以作为独立 WAV 检查和保存。

The feasibility conclusion is “cautiously feasible, but only as a tiny behind-flag prototype first.” The reason is that each CosyVoice synthesis chunk already returns WAV bytes, and `mergeWavChunks(...)` parses each chunk's `fmt` / `data`, which means each segment can be checked and saved as an individual WAV in principle.

但是当前 provider interface 只有 text callback：`streamSpeak(sessionId, turnId, text, onChunk)` 的 `onChunk` 传递的是文本 chunk 和 final flag，不传递音频 bytes、segment URL 或音频 metadata。因此任何真正让客户端提前知道 first playable segment 的实现，都必须谨慎处理 contract 边界。

However, the current provider interface only has a text callback: `streamSpeak(sessionId, turnId, text, onChunk)` passes text chunks and a final flag, not audio bytes, segment URLs, or audio metadata. Any implementation that lets the client know about a first playable segment earlier must therefore handle contract boundaries carefully.

最小安全路线不是直接做 WebSocket streaming，而是先把每个可播放 segment 写成临时/内部 WAV artifact，通过现有 artifact route 的 `HEAD` / `GET` 验证可播放性，并在 debug-only flag 下让浏览器按 index 排队播放。若实现发现必须新增 endpoint、改 WebSocket schema、改 `ServerMessage` / `ClientMessage`、改 provider interface，必须 HARD STOP 并升级到 DEC。

The safest minimal route is not direct WebSocket streaming. It is to write each playable segment as a temporary/internal WAV artifact, validate playability through the existing artifact route's `HEAD` / `GET`, and let the browser queue segments by index behind a debug-only flag. If implementation finds that it must add an endpoint, change WebSocket schema, change `ServerMessage` / `ClientMessage`, or change provider interfaces, it must HARD STOP and escalate to a DEC.

## 5. 播放队列契约 / Playback Queue Contract

chunk-level playback 不应把“整个 turn 已播放”简化为单条 `played=true`。建议引入两个层次：turn-level summary 和 segment-level records。turn-level summary 说明该回复是 `not_started`、`partial_played`、`completed`、`interrupted`、`failed` 或 `superseded`；segment-level records 说明每个 segment 的 `segmentIndex`、`audioUri`、`queuedAt`、`startedAt`、`endedAt`、`played`、`skipped`、`cancelled`、`failureReason`。

Chunk-level playback must not reduce “the whole turn played” into a single `played=true`. It should use two layers: a turn-level summary and segment-level records. The turn-level summary states whether the reply is `not_started`, `partial_played`, `completed`, `interrupted`, `failed`, or `superseded`; segment-level records state each segment's `segmentIndex`, `audioUri`, `queuedAt`, `startedAt`, `endedAt`, `played`, `skipped`, `cancelled`, and `failureReason`.

播放队列必须保证同一 turn 内 segment index 单调递增，不能并行播放多个 Main Voice segment，不能让旧 turn 的 delayed segment 进入新 turn，不能因为某个 segment 播放成功就把后续未播放 segment 标为 played。

The playback queue must guarantee monotonic segment index within one turn, must not play multiple Main Voice segments in parallel, must not allow delayed segments from old turns into a new turn, and must not mark later unplayed segments as played just because one segment played successfully.

为了保留现有 accepted baseline，默认路线仍应是 final-WAV artifact。first playable chunk 原型必须是 explicit flag，例如未来实现可使用 debug-only gate，而非默认启用。

To preserve the accepted baseline, the default route should remain final-WAV artifact playback. A first playable chunk prototype must be behind an explicit flag, for example a future debug-only gate, not enabled by default.

## 6. 打断与取消契约 / Barge-in And Interruption Contract

Owner barge-in 发生时，客户端必须停止当前正在播放的 segment，并清空同 turn 后续 queued segments。服务端若仍在合成后续 segments，必须把这些 segment 记录为 `audio_segment_not_expected` 或 `cancelled_after_barge_in`，而不是 `audio_artifact_missing`。

When Owner barge-in happens, the client must stop the currently playing segment and clear later queued segments for the same turn. If the server is still synthesizing later segments, those segments must be recorded as `audio_segment_not_expected` or `cancelled_after_barge_in`, not as `audio_artifact_missing`.

被打断的 turn 可以有 partial audio evidence：例如 segment 0 和 1 已自然播放，segment 2 正在播放时被 Owner 打断，segment 3 以后未播放且不再期待。该场景必须在 export 中保留，而不能折叠成一个模糊的 `playback_end_natural` 或 `played=true`。

An interrupted turn can have partial audio evidence: for example, segments 0 and 1 naturally played, segment 2 was interrupted by Owner, and segments 3+ were never played and are no longer expected. This case must remain visible in export and must not collapse into a vague `playback_end_natural` or `played=true`.

现有 `stop_playback`、`owner_live_barge_in`、`stale_turn_discarded`、`newer_turn_superseded` 语义应被保留。新增 segment 语义只能细化证据，不能降低现有 stop reason 的真实性。

Existing semantics such as `stop_playback`, `owner_live_barge_in`, `stale_turn_discarded`, and `newer_turn_superseded` should be preserved. New segment semantics may refine evidence, but must not weaken the truthfulness of existing stop reasons.

## 7. 自动导出证据要求 / Auto-export Evidence Requirements

auto-export 需要保持四件套 JSON 可验证：transcript、log、latency、downlink。若后续引入 segment playback，至少需要导出 `audioSegments[]`、`playbackSegmentRecords[]`、`firstPlayableSegmentReadyAt`、`firstPlayablePlaybackStartAt`、`finalArtifactReadyAt`、`segmentCountExpected`、`segmentCountReady`、`segmentCountPlayed`、`segmentCountCancelled`、`segmentCountMissing`。

Auto-export must keep the four JSON files verifiable: transcript, log, latency, and downlink. If segment playback is introduced later, it should export at least `audioSegments[]`, `playbackSegmentRecords[]`, `firstPlayableSegmentReadyAt`, `firstPlayablePlaybackStartAt`, `finalArtifactReadyAt`, `segmentCountExpected`, `segmentCountReady`, `segmentCountPlayed`, `segmentCountCancelled`, and `segmentCountMissing`.

`audio_artifact_ready` 不应被重定义为 first segment ready。建议保留 `audio_artifact_ready` 表示 final merged artifact ready，新增 `audio_segment_ready` 或 `first_playable_segment_ready` 表示 segment-level readiness。

`audio_artifact_ready` should not be redefined to mean first segment ready. It should remain final merged artifact readiness, while new `audio_segment_ready` or `first_playable_segment_ready` events represent segment-level readiness.

latency timeline 应新增 `timeToFirstPlayableSegmentMs`、`firstSegmentReadyToPlaybackStartMs`、`segmentInterPlaybackGapMs`、`finalArtifactLagAfterFirstPlayableMs`、`partialPlaybackReason`。这些字段必须是可缺省的 debug/export 字段，不得要求 raw audio。

The latency timeline should add `timeToFirstPlayableSegmentMs`, `firstSegmentReadyToPlaybackStartMs`, `segmentInterPlaybackGapMs`, `finalArtifactLagAfterFirstPlayableMs`, and `partialPlaybackReason`. These fields must be optional debug/export fields and must not require raw audio.

## 8. 安全与不导出原始音频约束 / Security And No-raw-audio Constraints

first playable chunk 原型只能导出 metadata 与 HTTP artifact URL。禁止导出 raw audio、PCM、base64 audio、WAV bytes、Blob、provider raw request、provider raw response、prompt body、secrets、token、API key、base URL secret 或真实音频内容。

A first playable chunk prototype may export only metadata and HTTP artifact URLs. It must not export raw audio, PCM, base64 audio, WAV bytes, Blob, provider raw requests, provider raw responses, prompt bodies, secrets, tokens, API keys, base-URL secrets, or real audio content.

artifact route 仍必须限制在 `artifacts/tts-audio/` 内，继续使用安全的 sessionId / filename 规则，继续支持 `HEAD` 与 `GET` 一致性。segment filename 应为 ASCII、可排序、不可路径穿越，例如 `<turn>-seg-000.wav`。

The artifact route must remain constrained under `artifacts/tts-audio/`, keep safe sessionId / filename rules, and keep `HEAD` / `GET` consistency. Segment filenames should be ASCII, sortable, and path-traversal safe, for example `<turn>-seg-000.wav`.

任何临时 segment artifact 的保留策略都必须继承现有 dev artifact 清理边界，不能把 audio binary 纳入 Git、auto-export JSON 或 docs。

Any temporary segment artifact retention policy must inherit the existing dev artifact cleanup boundaries and must not put audio binaries into Git, auto-export JSON, or docs.

## 9. 体验与韵律风险 / UX And Prosody Risks

提前播放 segment 可能显著降低首音频等待，但也可能暴露新的听感问题：segment 间停顿过长、语气断裂、句中断开、情绪不连续、尾音奇怪、后续 segment 失败导致回复半截停住。

Early segment playback may materially reduce first-audio wait, but it can expose new listening problems: long gaps between segments, tone discontinuity, mid-sentence cuts, emotional discontinuity, odd endings, or a reply stopping halfway when later segments fail.

因此最小原型的 Owner 验收不能只看 latency。它必须同时记录主观听感：是否更像 JOI 在自然回应，还是更像分段播报；中文柔和表达、慢速表达、句末情绪和多段拼接点都需要单独听评。

Therefore the minimal prototype cannot be accepted on latency alone. It must also record subjective listening quality: whether JOI feels like she is naturally responding or like she is playing segmented announcements; soft Mandarin expression, slow expression, sentence-final emotion, and multi-segment joins all require separate listening review.

若 first playable chunk 牺牲 JOI 的 presence，应该回退到 final-WAV artifact 路线，并优先做 response length policy 或 CosyVoice prosody diagnostics。

If first playable chunks damage JOI's presence, the route should roll back to final-WAV artifact playback and prioritize response length policy or CosyVoice prosody diagnostics.

## 10. 最小原型建议 / Minimal Prototype Proposal

建议下一实现 WP 只做 behind-flag、debug-only、headphone-browser prototype。默认仍使用 current final-WAV route；flag 打开后，CosyVoice 每个成功 synthesis chunk 可先写成 segment-level WAV artifact，并在严格 index 顺序下排入浏览器播放队列。

The recommended next implementation WP should be only a behind-flag, debug-only, headphone-browser prototype. The default route remains the current final-WAV route; when the flag is enabled, each successful CosyVoice synthesis chunk may be written as a segment-level WAV artifact and queued in strict index order for browser playback.

原型优先复用现有 artifact route，而不是新增 endpoint 或 true WebSocket audio streaming。若无法在不改 schema / endpoint / provider interface 的情况下传递 segment readiness，则该实现 WP 应停止并转为 `WP-VOICE-R2-STREAMING-PREDECISION-01` 或正式 DEC。

The prototype should prefer reusing the existing artifact route instead of adding endpoints or true WebSocket audio streaming. If segment readiness cannot be delivered without changing schema, endpoints, or provider interfaces, that implementation WP should stop and become `WP-VOICE-R2-STREAMING-PREDECISION-01` or a formal DEC.

建议原型只覆盖长回复路径，不改变短回复和 micro-response 行为，不改变 CosyVoice chunk size、timeout、speed、voice 或输出格式。它的目标是验证 contract，不是调参。

The prototype should cover only the long-reply path and should not change short replies or micro-response behavior, nor CosyVoice chunk size, timeout, speed, voice, or output format. Its goal is contract validation, not parameter tuning.

## 11. 回滚方案 / Rollback Plan

回滚必须简单：关闭 first-playable flag 后，系统回到现有 final-WAV artifact-after-completion 路线。关闭 flag 不应改变 `playbackRecords[]`、`audio_artifact_ready`、artifact route、auto-export 或 accepted headphone debug baseline。

Rollback must be simple: turning off the first-playable flag returns the system to the existing final-WAV artifact-after-completion route. Disabling the flag must not change `playbackRecords[]`, `audio_artifact_ready`, artifact route, auto-export, or the accepted headphone debug baseline.

若 segment playback 出现乱序、重复播放、无法停止、false `played=true`、barge-in 后继续播放、raw-audio export、原生 audio controls 回归、或明显 prosody seam，应立即回滚。

If segment playback shows reordering, duplicate playback, failure to stop, false `played=true`, playback continuing after barge-in, raw-audio export, visible native audio controls returning, or obvious prosody seams, it should be rolled back immediately.

## 12. 决策门槛 / Decision Gates

| Gate / 门 | 通过条件 / Pass condition |
| --- | --- |
| Contract gate / 契约门 | 中文：不改 WebSocket schema、endpoint、provider interface 时可以继续；若必须改，HARD STOP 转 DEC。<br>English: continue only if no WebSocket schema, endpoint, or provider-interface change is needed; if one is required, HARD STOP and move to DEC. |
| Truthfulness gate / 真实性门 | 中文：segment-level `played=true` 只在真实播放后记录；turn-level completed 只在全部必要 segment 播放或 final artifact 播放后记录。<br>English: segment-level `played=true` is recorded only after real playback; turn-level completed is recorded only after all required segments or the final artifact play. |
| Latency gate / 延迟门 | 中文：first playable playback start 应显著早于 final artifact ready，且 Owner 主观感知有改善。<br>English: first playable playback start should be materially earlier than final artifact readiness, and Owner should subjectively perceive improvement. |
| Interruption gate / 打断门 | 中文：Owner barge-in 后后续 segment 不再播放，export 能区分 played / cancelled / not expected。<br>English: after Owner barge-in, later segments do not play, and export distinguishes played / cancelled / not expected. |
| Evidence gate / 证据门 | 中文：auto-export 四件套能复盘每个 segment 的 ready、queue、play、end、cancel、missing。<br>English: the auto-export bundle can reconstruct each segment's ready, queue, play, end, cancel, and missing states. |
| Safety gate / 安全门 | 中文：无 raw audio / PCM / base64 / blob / prompt / secret 导出，无 Git binary。<br>English: no raw audio / PCM / base64 / blob / prompt / secret export and no Git binary. |
| Quality gate / 听感门 | 中文：JOI 中文柔和、情绪和慢速表达不因 segment seam 明显受损。<br>English: JOI's soft Mandarin, emotion, and slow expression are not visibly damaged by segment seams. |
| Rollback gate / 回滚门 | 中文：flag off 可恢复 current final-WAV route 且验证路径清晰。<br>English: flag-off restores the current final-WAV route with a clear validation path. |

## 13. 推荐下一步 / Recommended Next WP

推荐进入 `WP-VOICE-TTS-FIRST-PLAYABLE-CHUNK-PROTOTYPE-01`，但 kickoff 必须写明它是 tiny behind-flag prototype，并且第一阶段必须先做 RED tests / contract tests。若测试或代码阅读证明需要 schema、endpoint 或 provider interface 变更，则该 WP 必须停止并请求 Owner 开 DEC。

The recommended next step is `WP-VOICE-TTS-FIRST-PLAYABLE-CHUNK-PROTOTYPE-01`, but its kickoff must state that it is a tiny behind-flag prototype and that its first stage must be RED tests / contract tests. If tests or code reading proves that schema, endpoint, or provider-interface changes are needed, the WP must stop and ask the Owner for a DEC.

备选下一步是 `WP-VOICE-R2-STREAMING-PREDECISION-01`。如果 Owner 更倾向于一次性定义 streaming event contract，而不是先用 artifact route 做 segment prototype，则应走 R2 predecision。

The alternative next step is `WP-VOICE-R2-STREAMING-PREDECISION-01`. If the Owner prefers defining a streaming event contract directly instead of using the artifact route for a segment prototype first, R2 predecision should be chosen.

并行建议保留 `WP-VOICE-COSYVOICE-PROSODY-ARTIFACT-DIAGNOSTICS-01` 与 `WP-VOICE-LLM-RESPONSE-LENGTH-POLICY-01`。前者保护听感，后者降低长回复合成负担。

Keep `WP-VOICE-COSYVOICE-PROSODY-ARTIFACT-DIAGNOSTICS-01` and `WP-VOICE-LLM-RESPONSE-LENGTH-POLICY-01` as parallel candidates. The former protects listening quality, and the latter reduces long-reply synthesis load.

## 14. 非目标 / Non-goals

本 WP 不实现 first playable chunk、chunk playback queue、TTS streaming、R2 streaming、new endpoint、WebSocket schema change、provider interface change、CosyVoice 参数变更、ASR/endpointing 变更、LLM prompt/routing/memory 变更、runtime smoke、service restart 或 `.env` 修改。

This WP implements no first playable chunk, chunk playback queue, TTS streaming, R2 streaming, new endpoint, WebSocket schema change, provider interface change, CosyVoice parameter change, ASR/endpointing change, LLM prompt/routing/memory change, runtime smoke, service restart, or `.env` edit.

本 WP 不声明低延迟已解决，不声明 product-grade voice，不声明 no-headset/hands-free readiness，不声明 streaming route 已可用，不声明 segment playback 已安全，也不改变 Doc 218 / DEC-136 的 headphone debug baseline acceptance 范围。

This WP does not claim latency is solved, product-grade voice is achieved, no-headset / hands-free is ready, streaming route is available, segment playback is safe, or the Doc 218 / DEC-136 headphone debug baseline acceptance scope has changed.

## 15. 验证 / Validation

本 WP 的验证限于文档和常规 repo gates：`Docs/DOC_MANIFEST.json` JSON parse、`git diff --check`、`npm run docs:check-bilingual`、`npm run build` 和 `npm run after:verify`。不运行 browser voice smoke，不读取真实音频，不重启 runtime。

Validation for this WP is limited to documentation and normal repo gates: `Docs/DOC_MANIFEST.json` JSON parse, `git diff --check`, `npm run docs:check-bilingual`, `npm run build`, and `npm run after:verify`. It does not run browser voice smoke, read real audio, or restart runtime.
