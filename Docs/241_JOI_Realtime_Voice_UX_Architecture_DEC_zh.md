# JOI Realtime Voice UX Architecture DEC
# JOI 实时语音体验架构 DEC

| 字段 / Field | 内容 / Value |
| --- | --- |
| 文档编号 / Doc ID | 241 |
| 文件 / File | `Docs/241_JOI_Realtime_Voice_UX_Architecture_DEC_zh.md` |
| WP | `WP-JOI-VOICE-REALTIME-UX-ARCHITECTURE-DEC-01` |
| DEC | `DEC-152_VOICE_REALTIME_UX_ARCHITECTURE` |
| 状态 / Status | Proposed / Owner Review |
| 类型 / Type | docs-only / DEC-only / realtime voice UX architecture governance |
| 基线 / Baseline | `2ba3c91da1f1171d4cfdc0aebe8c196095b26ad7` |
| 最新预期提交 / Latest expected commit | `2ba3c91 fix(voice): attribute streaming first playable latency` |
| 执行侧 / Execution side | Win11 Codex -> Remote SSH -> HIMO-KL-JOI |
| 仓库 / Repo | `/home/agent/Joi_Prototype` |
| 代码影响 / Code impact | None in this WP |
| 运行时影响 / Runtime impact | None in this WP |

## 1. Decision Summary

JOI 的下一阶段实时语音体验架构不应立即推翻当前 CosyVoice3 streaming / HTMLAudio segment queue 路线。当前证据已经把重复播放、lane replay、prefix replay、ended segment replay 等问题基本清零；真正仍阻塞产品体验的是 first playable 暴露过晚、边界破音证据未闭环、长文本拼接感、以及叙事交互策略不像真人对话。

本 DEC 决定采用分层推进：

1. 先修 `server -> browser first segment relay`，让已经生成的 streaming segment 尽快到达浏览器并可播放。
2. 同时单独开 click/pop audio artifact triage，不把 Owner 听到的 `咔` 声直接当作 clipping 事实。
3. 修完 relay 后做一次真实 E2E。若 HTMLAudio queue 的 seam 指标仍无法解释 Owner 听感，再进入 WebAudio scheduler 或 PCM/sample stream pipeline。
4. 讲故事像朗读的问题进入 narrative handoff / persona policy DEC，不混入 TTS pipeline bugfix。

## 2. Current Evidence

最近多轮 CosyVoice3 streaming E2E 与 offline analyzer 已形成以下证据链：

- `duplicate audioUri groups = 0`。
- `lane replay overlap = 0`。
- `prefix duplicate = 0`。
- `early -> main replay = 0`。
- `segment replay after ended = 0`。
- `playback_ready` server consumption observed。
- streaming playback truth observed。
- artifact fallback not unexpectedly used。
- first playable latency attribution 已 landed 于 `2ba3c91`。
- 历史 long-form turn `50a9c0b6-3f33-4272-965a-3a6751b2c72c` 显示 `asrFinalToFirstActualPlaybackStartMs=25326`。
- 同一 long-form turn 显示 server first chunk -> browser first segment ready `14343ms`。
- 同一 long-form turn 显示 browser first segment ready 只比 final artifact 早 `156ms`。
- `firstPlayableBlocker=STREAMING_SEGMENTS_BUFFERED_UNTIL_FINAL_ARTIFACT`。
- Owner 明确报告每轮听到类似 `咔` / click / pop artifact，但当前历史 bundle 没有 WAV 文件，因此只能记录为 audio-boundary suspect evidence missing，不能直接判定 clipping。
- Owner 明确报告长文本仍有卡顿感，讲故事像朗读，不像人在交流。

## 3. What Is Already Solved

以下问题不应继续作为当前主阻塞重复排查：

- duplicate audioUri playback 已有防线。
- lane replay overlap 已有防线。
- early TTS -> final/main replay 已有 continuation handoff 与 reconciliation 防线。
- first sentence prefix duplicate 已有防线。
- ended segment 再次入队 / 再次 playback truth 已有生命周期防线。
- playback truth server consumption 已可观测。
- streaming segment playback truth 已可观测。
- first playable attribution 已能区分 server chunk ready、browser segment ready、browser queue/start lag。

这些已解决项的意义是：不要再把所有体感延迟与卡顿默认归因为 queue duplicate 或 replay bug。下一阶段必须把注意力转向真正的 first segment relay、audio boundary artifact、和叙事 UX 策略。

## 4. What Is Still Failing

当前仍失败或未达到产品级体验的点：

- 长对话首响高，Owner 体感仍需等待 1-2 秒甚至更久，长文本更明显。
- `STREAMING_SEGMENTS_BUFFERED_UNTIL_FINAL_ARTIFACT` 表明 first playable 不是在 server 生成后立即暴露到 browser。
- server first streaming chunk 到 browser first playable segment ready 之间存在大延迟。
- 每轮疑似 click/pop `咔` 声，需要 WAV/sample-level 证据闭环。
- 长文本 streaming 仍有卡顿感，听起来像拼接。
- 深沉语音偶发机械噪音，不应和呼吸声/齿音混淆。
- 讲故事时 JOI 往往只是讲完内容就结束，像朗读或看书，不像和人在交流。

## 5. Root-Cause Classification

当前 root-cause 分类如下：

1. First playable relay failure: server 侧 chunk 已较早产生，但 browser 侧 first segment ready 接近 final artifact，说明中间 relay/exposure 过晚。
2. Browser queue not primary for the observed long-form blocker: `firstStreamingSegmentReadyToActualPlaybackStartMs=569` 说明 browser ready -> actual start 不是主要的 14s 级缺口。
3. Audio boundary artifact unresolved: Owner 听到 `咔`，但 waveform 证据仍缺失。不能直接写成 clipping。若未来 WAV 证据显示 segment start/end discontinuity，应归入 `COSYVOICE3_CHUNK_BOUNDARY_AUDIO_ARTIFACT`；若 WAV 文件独立干净但切换时破音，应归入 `BROWSER_SEGMENT_TRANSITION_CLICK_ARTIFACT`。
4. HTMLAudio queue has diminishing returns: duplicate/replay/seam guard 已修多轮，继续只调 queue 可能不能解决 first playable relay 或 sample-level artifact。
5. Narrative UX policy gap: 讲故事像朗读是 conversational handoff / persona / interaction policy 问题，不是纯 TTS pipeline bug。

## 6. Architecture Options

### Option A: 继续在现有 HTMLAudio segment queue 上短期修补

解决什么：
- 修复重复入队、已结束 segment replay、基础 queue scheduling、基本 preload 与 playback truth。
- 适合快速回归、低风险修补、保持当前 debug.html 与 Owner Continuous 证据路径。

不解决什么：
- 不解决 server chunk 到 browser first segment 暴露过晚。
- 不解决 sample-level click/pop。
- 不解决长故事像朗读。
- 不提供真正 sample-continuous 的音频调度。

工程成本：低。

风险：继续调 queue 容易产生局部收益错觉；如果核心瓶颈在 relay 或 waveform 边界，queue 修补会浪费时间。

是否影响 production default：否，若继续保持 behind-flag/debug-only。

是否需要 runtime E2E：需要。任何 audible queue 体验判断都必须 Owner 真实听感确认。

是否需要 Owner UX 验收：需要。

### Option B: 修 server -> browser first segment relay

解决什么：
- 直接针对 `STREAMING_SEGMENTS_BUFFERED_UNTIL_FINAL_ARTIFACT`。
- 目标是让 first streaming chunk/segment 一旦 server 生成，就尽快到达 browser 并进入 playable segment queue。
- 让 `serverFirstStreamingChunkToBrowserFirstSegmentReadyMs` 从秒级/十秒级下降到可接受范围。

不解决什么：
- 不直接修 click/pop。
- 不直接修 TTS 模型自然度、机械噪声、prosody。
- 不直接修讲故事的 conversational handoff。

工程成本：中。

风险：需要仔细区分 server streaming chunk、browser downlink、segment artifact URL、playback truth，不得伪造 first playable win。必须保留 no raw audio / no prompt / bounded evidence 规则。

是否影响 production default：不应影响。应保持 default-off / debug-presets / existing route。

是否需要 runtime E2E：需要。此问题只有真实 browser/downlink/playback 才能验收。

是否需要 Owner UX 验收：需要。

### Option C: WebAudio streaming seam scheduler

解决什么：
- 可以更精确调度相邻 segment 起止，降低 HTMLAudio element 切换不连续造成的 seam/click 风险。
- 可为未来 fade-in/fade-out、短 crossfade、sample-accurate scheduling 提供路径。

不解决什么：
- 不自动解决 server -> browser first segment relay 过晚。
- 不自动解决 CosyVoice3 chunk 本身开头/结尾已有 discontinuity。
- 不解决 LLM opening latency。
- 不解决 narrative handoff。

工程成本：中高。

风险：引入 WebAudio 状态机、unlock gesture、buffer decode、clock drift、cancel/barge-in 复杂度；如果没有 WAV/sample-level 证据，可能过早复杂化。

是否影响 production default：不应立即影响。必须 default-off / debug-only 先验证。

是否需要 runtime E2E：需要。

是否需要 Owner UX 验收：强需要，因为 seam/click 是听感问题。

### Option D: true PCM / sample stream pipeline

解决什么：
- 从架构上消除 complete-WAV-per-chunk 拼接边界，将 TTS 输出视为连续 PCM/sample stream。
- 最适合长期解决边界 click/pop、buffer underrun、低延迟 first audio、sample-accurate cancellation。

不解决什么：
- 不自动解决 LLM first-token/first semantic chunk 慢。
- 不自动解决 JOI 讲故事像朗读。
- 不适合作为当前最小修复，除非证据证明 HTMLAudio/WAV chunk 路线不可救。

工程成本：高。

风险：需要 provider/transport/browser playback 重新设计，可能触及接口、runtime、证据格式和兼容性；必须单独 DEC 与分阶段 prototype。

是否影响 production default：未来可能影响，因此必须 default-off、实验路线、明确回滚。

是否需要 runtime E2E：需要，而且需要 sample-level evidence。

是否需要 Owner UX 验收：强需要。

### Option E: long-form narrative conversational handoff policy

解决什么：
- 解决讲故事像朗读、结束后不回到对话、缺少邀请/停顿/互动感的问题。
- 让 long-form 输出从 `read a story` 变为 `tell with the user present`，例如分段讲、适度停顿、在结尾自然回到对话。

不解决什么：
- 不解决 first playable relay latency。
- 不解决 click/pop 或 segment seam。
- 不解决 TTS 模型自然度。

工程成本：中。

风险：如果和 pipeline bugfix 混在一起，会让验收维度混乱。需要单独 policy/DEC、单独 prompt/output-contract 测试、单独 Owner UX 验收。

是否影响 production default：可能影响 voice personality / output policy，必须单独授权。

是否需要 runtime E2E：需要，但应在 pipeline 基础稳定后验收。

是否需要 Owner UX 验收：强需要。

## 7. Decision

本 DEC 推荐：短期不立刻推翻当前架构。

优先顺序：

1. 先做 server -> browser first segment relay fix。目标是让已经生成的 first segment 不再被 buffer 到 final artifact 附近才暴露给 browser。
2. 同时单独开 click/pop audio artifact triage。用 WAV/sample-level 证据判断是 CosyVoice3 chunk boundary、browser transition、还是 Owner 听感与 waveform 不一致。
3. relay fix 后跑一次真实 E2E。如果 first playable 明显改善但仍有 seam/click，则进入 WebAudio scheduler。若 WAV 证据显示 chunk 本身有边界问题，则进入 boundary smoothing 或 PCM pipeline predecision。
4. narrative / 讲故事体验单独进入 narrative handoff DEC，不混入 TTS pipeline bugfix。

## 8. Near-Term WP Sequence

1. `WP-JOI-COSYVOICE3-STREAMING-SERVER-TO-BROWSER-FIRST-SEGMENT-RELAY-FIX-01`
   - 目标：消除 `STREAMING_SEGMENTS_BUFFERED_UNTIL_FINAL_ARTIFACT`。
   - 主要指标：`serverFirstStreamingChunkToBrowserFirstSegmentReadyMs`、`asrFinalToFirstActualPlaybackStartMs`。

2. `WP-JOI-COSYVOICE3-BOUNDARY-CLICK-ARTIFACT-TRIAGE-01`
   - 目标：抓取带 WAV 的五件套/segment artifact，判断 click/pop 来源。
   - 主要指标：click/pop suspect count、segment boundary discontinuity count、transition delta。

3. `WP-JOI-COSYVOICE3-STREAMING-BROWSER-QUEUE-E2E-SMOKE-AFTER-RELAY-01`
   - 目标：真实 Owner 听感验收 relay 修复，不用 server-only evidence 伪造 UX pass。

4. Conditional: `WP-JOI-BROWSER-WEBAUDIO-STREAMING-SEAM-SCHEDULER-01`
   - 进入条件：relay 已改善首响，但 seam/click 仍被 Owner 听到，且证据指向 browser transition 或 HTMLAudio limitation。

5. Conditional: `WP-JOI-VOICE-LONG-FORM-NARRATIVE-HANDOFF-DEC-01`
   - 进入条件：pipeline 指标达标但讲故事仍像朗读。

## 9. Stop / Pivot Criteria

- 如果 server -> browser relay fix 后 first playable 仍 > 2s：进入 LLM opening chunk / short-ack bridge，不继续只调 relay。
- 如果 click/pop 被证明来自 segment boundary：进入 WebAudio scheduler 或 PCM boundary smoothing。
- 如果 HTMLAudio seam 指标小但 Owner 仍听到破音：必须做 WAV/sample-level artifact triage，不继续调 queue。
- 如果长故事仍像朗读：进入 narrative handoff / persona policy，不继续归咎 TTS。
- 如果 duplicate audioUri groups 或 lane replay overlap 回归：暂停 UX 架构推进，先回归 streaming lifecycle/dedup。
- 如果任何修复需要 provider route/model/interface/default 改动：停止当前路线，单独开 provider/architecture DEC。

## 10. Non-Goals

本 DEC 不授权：

- runtime/browser/OPC E2E。
- `/recognize`、`/synthesize`、`/stream_synthesize` 调用。
- 修改 `src/`、`public/`、`tests/`。
- provider route/model/interface/default 改动。
- PCM pipeline 实现。
- WebAudio scheduler 实现。
- crossfade / fade-in / fade-out 修复。
- TTS 模型切换或 voice baseline 变更。
- narrative prompt/persona 实现。
- persistent tunnel lifecycle action。
- `.env` / secrets 读取或修改。
- Walla WEM 读取或修改。

## 11. Risks

- 过早上 WebAudio 可能掩盖真正的 server relay 问题。
- 只看 ms 指标可能忽略 Owner 听到的 click/pop 与机械噪声。
- 将 narrative 体验问题误归因给 TTS pipeline 会导致错误优化方向。
- 若 analyzer 没有 WAV 文件，不能证明 boundary artifact；必须明确 evidence missing。
- 真实 E2E 仍必须由 Owner 明确听感确认，不能用 export 自动推断 PASS_UX。

## 12. Acceptance Metrics

后续相关 WP 至少需要报告：

- `asrFinalToFirstActualPlaybackStartMs`。
- `serverFirstStreamingChunkToBrowserFirstSegmentReadyMs`。
- `firstStreamingSegmentReadyToActualPlaybackStartMs`。
- click/pop suspect count。
- segment boundary discontinuity count。
- playback transition discontinuity count。
- duplicate audioUri groups。
- lane replay overlap。
- segment replay after ended。
- artifact fallback unexpected used yes/no。
- playback_ready server consumption observed yes/no。
- streaming playback truth observed yes/no。
- story conversational handoff present yes/no。
- Owner UX score / Owner explicit audible confirmation。

Suggested target bands for near-term E2E:

- `asrFinalToFirstActualPlaybackStartMs <= 2000ms` for green, `<= 3000ms` for yellow, `> 3000ms` red.
- `serverFirstStreamingChunkToBrowserFirstSegmentReadyMs <= 500ms` green, `<= 1000ms` yellow, `> 1000ms` red.
- click/pop suspect count should be `0` for green after boundary triage/fix.
- duplicate audioUri groups, lane replay overlap, and segment replay after ended must remain `0`.

## 13. Owner UX Validation Plan

Owner UX validation must be explicit and separate from server/export evidence.

Required Owner checks:

1. Short conversational turn: first audible response should feel prompt and not replay old content.
2. Medium answer: no repeated first sentence, no single-character stutter, no obvious `咔` at segment boundaries.
3. Long-form/story answer: JOI should sound like she is telling the story to the user, not reading a book aloud; after story content, she should naturally hand back to the user.
4. Technical/noise check: if Owner hears click/pop, export must preserve enough bounded WAV/segment evidence for analyzer classification.
5. Pass rule: no `PASS_UX` or `PASS_AUDIBLE` without Owner explicit listening confirmation.

## 14. Status

Status: Proposed / Owner Review. This WP is docs-only / DEC-only. It does not implement relay, WebAudio, PCM streaming, boundary smoothing, or narrative handoff. Implementation requires separate Owner-authorized WPs.
