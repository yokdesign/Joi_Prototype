# VOICE TTS First-audio Optimization Predecision / VOICE TTS 首音频优化预决策

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / 文档编号 | Docs/227_VOICE_TTS_First_Audio_Optimization_Predecision_zh.md |
| Status / 状态 | Plan-only · Predecision · Non-frozen · No implementation authorization |
| WP / 工作包 | WP-VOICE-TTS-FIRST-AUDIO-OPTIMIZATION-PREDECISION-01 |
| Baseline / 基线 | 307dde155534454748e75dd8a90764f3975273d6 (`307dde1 feat(voice): add TTS first-audio latency diagnostics`) |
| Date / 日期 | 2026-06-14（UTC+8） |
| Execution side / 执行端 | Win11 Codex -> HIMO-KL-JOI |
| Repo / 仓库 | /home/agent/Joi_Prototype |
| Decision class / 决策类别 | Docs-only predecision · NOT DEC · no runtime authorization |
| Related docs / 相关文档 | Docs 219, 221, 222, 223, 226; DEC-140 |
| Frozen impact / 冻结影响 | none |

## 1. 目的 / Purpose

本文为 `WP-VOICE-TTS-FIRST-AUDIO-OPTIMIZATION-PREDECISION-01` 归档一个仅文档的预决策。它基于 Doc 226 的 TTS 首音频诊断证据，选择下一步优化路线，但不实现任何 TTS 优化、streaming、provider 行为变更或 runtime contract 变更。

This document archives a docs-only predecision for `WP-VOICE-TTS-FIRST-AUDIO-OPTIMIZATION-PREDECISION-01`. It uses the TTS first-audio evidence from Doc 226 to select the next optimization route, but it implements no TTS optimization, streaming, provider behavior change, or runtime contract change.

本预决策的目标不是证明“哪个实现已经可用”，而是缩小下一轮工程问题：先验证 first playable chunk 是否能在当前 artifact route 边界内安全提前，还是必须直接进入 R2 streaming contract 设计。

The goal of this predecision is not to claim that any implementation is ready. It narrows the next engineering question: first prove whether a first playable chunk can safely arrive earlier within the current artifact-route boundary, or whether the project must move directly into R2 streaming contract design.

## 2. 基线证据 / Baseline Evidence

基线为 `307dde1`，即 `WP-VOICE-TTS-FIRST-AUDIO-LATENCY-DIAGNOSTICS-01` 已进入 `origin/main` 后的状态。该基线只增加诊断字段，不改变 CosyVoice 行为、chunk size、timeout、音色、格式、provider interface、ASR、LLM、WebSocket schema 或播放语义。

The baseline is `307dde1`, after `WP-VOICE-TTS-FIRST-AUDIO-LATENCY-DIAGNOSTICS-01` landed on `origin/main`. That baseline only adds diagnostic fields and changes no CosyVoice behavior, chunk size, timeout, voice, format, provider interface, ASR, LLM, WebSocket schema, or playback semantics.

Doc 226 runtime smoke `debug-lu6vl7` 给出关键证据：5/5 自动出声，`audio_artifact_missing=0`，`autoplay_rejected=0`，raw audio / PCM / base64 / blob absent。第三句 ASR final 约 `810ms`，LLM 约 `11473ms`，TTS artifact ready 约 `36665ms`，ASR-final 到 playback 约 `49895.9ms`。

Doc 226 runtime smoke `debug-lu6vl7` provides the key evidence: 5/5 autoplay, `audio_artifact_missing=0`, `autoplay_rejected=0`, and raw audio / PCM / base64 / blob absent. Turn 3 had ASR final around `810ms`, LLM around `11473ms`, TTS artifact readiness around `36665ms`, and ASR-final to playback around `49895.9ms`.

第三句的首个 TTS chunk 在约 `5102ms` 完成，但当前 artifact-after-completion path 仍等待 7 个 chunk 全部串行合成、WAV merge 和 artifact write 后才允许浏览器播放。因此瓶颈不是 ASR、endpointing 或浏览器 playback start，而是当前 TTS artifact-after-completion 架构与 CosyVoice 长回复合成路径。

The first TTS chunk for Turn 3 completed around `5102ms`, but the current artifact-after-completion path still waited for all seven chunks to finish sequential synthesis, WAV merge, and artifact write before browser playback could start. The bottleneck is therefore not ASR, endpointing, or browser playback start; it is the current TTS artifact-after-completion architecture plus the CosyVoice long-response synthesis path.

## 3. 当前瓶颈 / Current Bottleneck

当前 Main Voice 音频路径是 offline-style artifact transport：服务端最终生成一个完整 WAV artifact，客户端只在该 artifact ready 后下载并播放。该路径可靠、容易导出证据、也符合当前 playback truthfulness，但长回复会把用户等待时间绑定到完整合成完成时间。

The current Main Voice audio path is offline-style artifact transport: the server produces a complete WAV artifact, and the client downloads and plays only after that artifact is ready. This path is reliable, easy to export as evidence, and aligned with playback truthfulness, but it ties user wait time to full synthesis completion for long replies.

Doc 226 证明第一 chunk 合成完成时间与用户可听时间之间存在结构性间隔。只要客户端只接受最终 WAV artifact，first chunk 即使在 5 秒左右完成，也不会变成 first playable audio。

Doc 226 proves a structural gap between first-chunk synthesis completion and user-audible time. As long as the client only accepts the final WAV artifact, a first chunk that finishes around five seconds still cannot become first playable audio.

## 4. Option A：保留 artifact-after-completion 但降低 chunk 成本 / Keep Artifact-after-completion And Reduce Chunk Cost

Option A 维持现有最终 WAV artifact contract，只尝试降低每个 chunk 的合成成本或减少 chunk 数量。潜在手段包括减少长回复、调整文本切分策略、减少 LLM 输出长度，或后续单独评估 CosyVoice 合成速度问题。

Option A keeps the current final-WAV artifact contract and only tries to reduce each chunk's synthesis cost or reduce the number of chunks. Possible levers include shorter replies, different text splitting, lower LLM output length, or a later separate evaluation of CosyVoice synthesis speed.

优点是风险最低：不改变 playback order、不改变 artifact route、不改变客户端播放模型，也最容易维持 auto-export 与 playbackRecords 的真实性。缺点是它无法消除 artifact-after-completion 的结构性等待，只能把等待变短。

The advantage is low risk: playback order, artifact route, and the client playback model remain unchanged, and auto-export plus playbackRecords stay easy to keep truthful. The disadvantage is that it cannot remove the structural artifact-after-completion wait; it can only make the wait shorter.

该选项适合作为保守优化或兜底，但不应作为唯一低延迟路线。若目标是显著降低用户感知首音频延迟，它只能是辅助措施。

This option is suitable as a conservative optimization or fallback, but it should not be the only low-latency route. If the goal is a meaningful reduction in perceived first-audio latency, it is only a supporting measure.

## 5. Option B：first playable chunk / chunk-level playback queue

Option B 在不直接承诺 true streaming 的前提下，探索“第一段可播放 artifact”或 chunk-level playback queue。核心问题是：CosyVoice 第一个 chunk 完成后，能否被安全写成一个可下载、可排序、可中断、可导出的短音频 artifact，并让客户端先播放它，同时后续 chunk 继续合成。

Option B explores a first playable artifact or chunk-level playback queue without immediately committing to true streaming. The core question is whether the first completed CosyVoice chunk can be safely written as a downloadable, ordered, interruptible, exportable short audio artifact that the client can play while later chunks continue synthesizing.

该路线可能在保持 HTTP artifact 语义的同时，把 Turn 3 的用户首音频等待从约 `49.9s` 降到更接近首 chunk 完成时间加少量路由开销。它是当前证据下最有价值的最小实验，因为它直接验证 Doc 226 暴露的结构性 gap。

This route may preserve HTTP artifact semantics while reducing Turn 3 user-perceived first-audio wait from about `49.9s` toward first-chunk completion plus small route overhead. It is the most valuable minimal experiment under the current evidence because it directly tests the structural gap exposed by Doc 226.

风险集中在 contract 和 truthfulness：chunk 顺序必须稳定，后续 chunk 失败不能伪造 completed playback，中断时不能继续播放旧 chunk，export 必须区分 partial playback、completed playback、interrupted chunk、missing chunk 与 final artifact。

The risks concentrate around contract and truthfulness: chunk order must be stable, later chunk failure must not fake completed playback, interruption must not keep playing stale chunks, and export must distinguish partial playback, completed playback, interrupted chunks, missing chunks, and final artifacts.

## 6. Option C：true TTS streaming / R2 streaming

Option C 进入真正的 streaming audio route，例如 server event 发送 audio chunks，客户端边收边播，completion event 给出总量与指标。这与早前 A4 / streaming contract discussion 方向一致，但会跨过更大的 contract 边界。

Option C moves into a true streaming audio route, such as server events carrying audio chunks, client playback while receiving, and a completion event with totals and metrics. This aligns with the earlier A4 / streaming contract discussion direction, but it crosses a larger contract boundary.

该选项能从架构上解决 offline artifact route 的首音频等待，但需要重新定义 chunk event、completion event、latency metrics、client buffering、barge-in interruption、export evidence、autoplay arming、failure semantics 与 rollback path。若需要修改 WebSocket schema、ServerMessage、ClientMessage、provider interface 或 endpoint，应先 HARD STOP 并另起 DEC。

This option can architecturally solve the first-audio wait of the offline artifact route, but it requires a new definition for chunk events, completion events, latency metrics, client buffering, barge-in interruption, export evidence, autoplay arming, failure semantics, and rollback. If it requires changing WebSocket schema, ServerMessage, ClientMessage, provider interfaces, or endpoints, the work must HARD STOP and start a separate DEC.

R2 streaming 不应在本 predecision 后直接实现。它应在 first playable chunk 的 contract 边界被理解后，再由 `WP-VOICE-R2-STREAMING-PREDECISION` 或等价 DEC-prep 处理。

R2 streaming should not be implemented directly after this predecision. It should be handled by `WP-VOICE-R2-STREAMING-PREDECISION` or an equivalent DEC-prep WP after the first playable chunk contract boundary is understood.

## 7. Option D：LLM response length policy before TTS

Option D 在 TTS 前控制 LLM 回复长度或结构，避免长回复触发多 chunk 串行合成。它不是 TTS 架构优化，而是通过减少输入规模降低总等待。

Option D controls LLM response length or structure before TTS, avoiding long replies that trigger multi-chunk sequential synthesis. It is not a TTS architecture optimization; it reduces total wait by reducing input size.

该路线对 Owner 体验可能有帮助，因为 JOI 的长解释会直接推高 TTS artifact ready 时间。它也可能改善对话节奏，让 JOI 先短答、再按需展开。

This route may help the Owner experience because JOI's long explanations directly increase TTS artifact-ready time. It may also improve conversational rhythm by having JOI answer briefly first and expand only when needed.

风险是损伤 presence：过度限制长度会让 JOI 显得敷衍、机械或失去安抚能力。该路线应该作为单独 WP 评估“低延迟语音模式下的回复长度策略”，而不是混入 TTS artifact 路线。

The risk is damage to presence: excessive length restriction can make JOI feel dismissive, mechanical, or less comforting. This route should be evaluated as a separate WP for response-length policy in low-latency voice mode, not mixed into the TTS artifact route.

## 8. Option E：CosyVoice prosody / artifact diagnostics

Option E 不优先降延迟，而是专门检查 CosyVoice chunk 边界、prosody breaks、怪音、拖音、断句与合并 artifact 的听感风险。它回答“分块与合并是否损伤声音质量”。

Option E does not primarily reduce latency. It specifically checks CosyVoice chunk boundaries, prosody breaks, odd noise, dragging, phrasing, and merged-artifact listening risks. It answers whether chunking and merging damage voice quality.

该选项与 Option B 强相关：如果 first playable chunk 需要更细的 chunk 或更早播放，prosody 和情绪连续性风险会上升。先做质量诊断可以降低后续实现中的听感回归风险。

This option is strongly related to Option B: if first playable chunk work requires smaller chunks or earlier playback, prosody and emotional continuity risks increase. Doing quality diagnostics first can reduce listening-regression risk in later implementation.

它不应阻塞所有 latency work，但应作为 first playable chunk prototype 的并行或紧随其后的验证门，尤其要覆盖中文柔和语气、慢速表达、句末情绪和多 chunk 拼接点。

It should not block all latency work, but it should become a parallel or immediate validation gate for the first playable chunk prototype, especially covering soft Mandarin tone, slow expression, sentence-final emotion, and multi-chunk joins.

## 9. 架构风险 / Architecture Risks

| 风险 / Risk | 说明 / Notes |
| --- | --- |
| Playback order / 播放顺序 | 中文：chunk-level playback 必须保证 chunk index 单调、同一 turn 内不乱序、旧 turn chunk 不串入新 turn。<br>English: chunk-level playback must guarantee monotonic chunk index, no intra-turn reordering, and no stale chunk from an old turn entering a new turn. |
| Interruption / barge-in | 中文：Owner 打断后必须停止后续 chunk 播放与排队，且 export 要如实记录 interrupted / not expected。<br>English: after Owner interruption, later chunk playback and queueing must stop, and export must truthfully record interrupted / not expected states. |
| Artifact truthfulness / artifact 真实性 | 中文：不能因为 first chunk 播放成功就伪造 full reply played；partial playback 与 final artifact 必须分开。<br>English: a successfully played first chunk must not fake full-reply playback; partial playback and final artifact must remain distinct. |
| Autoplay policy / 自动播放策略 | 中文：浏览器自动播放仍依赖 Owner 手势与当前 arming；chunk playback 不得重新引入 visible native audio controls。<br>English: browser autoplay still depends on Owner gesture and current arming; chunk playback must not reintroduce visible native audio controls. |
| Export evidence / 导出证据 | 中文：auto-export 必须记录 chunk count、played chunks、missing chunks、interrupted chunks、first playable timing 和 final completion。<br>English: auto-export must record chunk count, played chunks, missing chunks, interrupted chunks, first-playable timing, and final completion. |
| No raw-audio export / 禁止原始音频导出 | 中文：即使引入 chunk metadata，也不得导出 raw audio / PCM / base64 / WAV bytes / blob。<br>English: even with chunk metadata, raw audio / PCM / base64 / WAV bytes / blobs must not be exported. |
| Voice quality / 语音质量 | 中文：分块提前播放可能暴露 prosody discontinuity、句子切断、情绪断裂或怪音。<br>English: early chunk playback may expose prosody discontinuity, sentence cuts, emotional discontinuity, or audio artifacts. |

## 10. 决策门 / Decision Gates

| Gate / 门 | Acceptance Question / 验收问题 |
| --- | --- |
| Latency gate / 延迟门 | 中文：first playable time 是否显著低于 final artifact ready time，且 Owner 主观听感有改善？<br>English: is first playable time materially lower than final artifact-ready time, and does the Owner subjectively feel improvement? |
| Playback truthfulness gate / 播放真实性门 | 中文：`played=true` 是否只在真实播放后出现，partial / interrupted / natural end 是否区分清楚？<br>English: does `played=true` appear only after real playback, with partial / interrupted / natural end clearly separated? |
| Artifact evidence gate / artifact 证据门 | 中文：每个 chunk 是否有稳定 id、index、duration、content type、ready timing、HEAD/GET 结果与 failure reason？<br>English: does every chunk have stable id, index, duration, content type, ready timing, HEAD/GET result, and failure reason? |
| UX / co-presence gate | 中文：更快首音频是否仍保留 JOI 的柔和、在场、自然节奏，而不是碎片化播报？<br>English: does faster first audio preserve JOI's softness, presence, and natural rhythm rather than becoming fragmented speech? |
| Rollback gate / 回滚门 | 中文：是否能一键回到 final-WAV artifact route，且不破坏当前 accepted headphone debug baseline？<br>English: can the system return to the final-WAV artifact route with one switch, without damaging the accepted headphone debug baseline? |

## 11. 推荐结论 / Recommended Conclusion

推荐采用两步路线。第一步不是直接实现 R2 streaming，而是先做 `WP-VOICE-TTS-FIRST-PLAYABLE-CHUNK-PROTOTYPE-PRECHECK`，验证 first chunk 能否作为 truthful、ordered、interruptible、exportable 的 first playable artifact 提前到达客户端。

The recommended path is two-step. Step one should not jump directly to R2 streaming; it should start with `WP-VOICE-TTS-FIRST-PLAYABLE-CHUNK-PROTOTYPE-PRECHECK` to prove whether the first chunk can become a truthful, ordered, interruptible, exportable first playable artifact earlier on the client.

第二步是 `WP-VOICE-R2-STREAMING-PREDECISION`。只有在 first playable chunk 的 contract、failure semantics、barge-in semantics、export evidence 和 autoplay policy 被理解后，才应讨论 true streaming 的 WebSocket/event/endpoint/provider 边界。

Step two is `WP-VOICE-R2-STREAMING-PREDECISION`. True streaming boundaries for WebSocket/events/endpoints/providers should be discussed only after first playable chunk contract, failure semantics, barge-in semantics, export evidence, and autoplay policy are understood.

另外建议把 `WP-VOICE-LLM-RESPONSE-LENGTH-POLICY-01` 与 `WP-VOICE-COSYVOICE-PROSODY-ARTIFACT-DIAGNOSTICS-01` 作为并行候选：前者控制回复规模，后者保护声音质量。二者不应混入 first playable chunk 的 contract precheck。

Additionally, `WP-VOICE-LLM-RESPONSE-LENGTH-POLICY-01` and `WP-VOICE-COSYVOICE-PROSODY-ARTIFACT-DIAGNOSTICS-01` should remain parallel candidates: the former controls response size, and the latter protects voice quality. Neither should be mixed into the first playable chunk contract precheck.

## 12. 推荐下一 WP / Recommended Next WP

首选下一 WP：`WP-VOICE-TTS-FIRST-PLAYABLE-CHUNK-PROTOTYPE-PRECHECK`。

Primary next WP: `WP-VOICE-TTS-FIRST-PLAYABLE-CHUNK-PROTOTYPE-PRECHECK`.

该 WP 应先做 read-first contract audit，然后只在 Owner 授权后考虑最小实现。若 audit 发现必须新增 endpoint、改 WebSocket schema、改 `ServerMessage` / `ClientMessage`、改 provider interface 或改变 CosyVoice 行为，应 HARD STOP 并升级到 DEC。

That WP should start with a read-first contract audit and consider a minimal implementation only after Owner authorization. If the audit finds that it must add an endpoint, change WebSocket schema, change `ServerMessage` / `ClientMessage`, change provider interfaces, or alter CosyVoice behavior, it must HARD STOP and escalate to a DEC.

可选后续 WP：`WP-VOICE-R2-STREAMING-PREDECISION`、`WP-VOICE-LLM-RESPONSE-LENGTH-POLICY-01`、`WP-VOICE-COSYVOICE-PROSODY-ARTIFACT-DIAGNOSTICS-01`。

Optional follow-up WPs: `WP-VOICE-R2-STREAMING-PREDECISION`, `WP-VOICE-LLM-RESPONSE-LENGTH-POLICY-01`, and `WP-VOICE-COSYVOICE-PROSODY-ARTIFACT-DIAGNOSTICS-01`.

## 13. 非目标 / Non-goals

本 WP 不实现 TTS streaming、R2 streaming、chunk playback、new endpoint、WebSocket schema change、provider interface change、CosyVoice 参数变更、LLM prompt/routing/memory 变更、ASR/endpointing 变更、runtime smoke、8894/OPC/tunnel/provider restart 或 `.env` 修改。

This WP implements no TTS streaming, R2 streaming, chunk playback, new endpoint, WebSocket schema change, provider interface change, CosyVoice parameter change, LLM prompt/routing/memory change, ASR/endpointing change, runtime smoke, 8894/OPC/tunnel/provider restart, or `.env` edit.

本 WP 不创建 DEC、不编辑 `DECISION_LOG.md`，因为它只做 predecision 和路线收束。若下一步触碰 contract、endpoint、schema、frozen path 或 provider interface，必须另起 DEC 或 frozen-exception WP。

This WP creates no DEC and does not edit `DECISION_LOG.md`, because it only performs predecision and route narrowing. If the next step touches contracts, endpoints, schema, frozen paths, or provider interfaces, it must start a separate DEC or frozen-exception WP.

## 14. 验证 / Validation

本 WP 的验证仅限文档和常规 repo gate：`Docs/DOC_MANIFEST.json` JSON parse、`git diff --check`、`npm run docs:check-bilingual`、`npm run build` 和 `npm run after:verify`。不运行 browser voice smoke，不读取真实音频，不重启 runtime。

Validation for this WP is limited to documentation and normal repo gates: `Docs/DOC_MANIFEST.json` JSON parse, `git diff --check`, `npm run docs:check-bilingual`, `npm run build`, and `npm run after:verify`. It does not run browser voice smoke, read real audio, or restart runtime.

## 15. 非声明 / Non-claims

本文件不声明低延迟问题已解决，不声明 product-grade voice，不声明 no-headset/hands-free readiness，不声明 R2 streaming 可实现，不声明 chunk playback 安全可用，也不改变 Doc 218 / DEC-136 的 headphone debug baseline acceptance 范围。

This document does not claim that latency is solved, does not claim product-grade voice, does not claim no-headset / hands-free readiness, does not claim R2 streaming is feasible, does not claim chunk playback is safe, and does not change the headphone debug baseline acceptance scope from Doc 218 / DEC-136.
