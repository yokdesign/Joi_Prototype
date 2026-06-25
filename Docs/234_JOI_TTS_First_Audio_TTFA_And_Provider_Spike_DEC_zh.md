# JOI TTS First Audio TTFA And Provider Spike DEC
# JOI TTS 首音频 TTFA 与 Provider Spike 决策计划

| 字段 / Field | 内容 / Value |
| --- | --- |
| 文档编号 / Doc ID | 234 |
| 文件 / File | `Docs/234_JOI_TTS_First_Audio_TTFA_And_Provider_Spike_DEC_zh.md` |
| WP | `WP-JOI-TTS-FIRST-AUDIO-TTFA-AND-CONTINUATION-GAP-PROVIDER-SPIKE-DEC-01` |
| 状态 / Status | Proposed / Owner Review |
| 类型 / Type | docs-only / spike-design / evidence-synthesis / no-runtime |
| 基线 / Baseline | `e01eacd77d66ffc590c2f07f45e86f75fec32d06` |
| 最新预期提交 / Latest expected commit | `e01eacd fix(voice): classify ASR abort empty turns` |
| 执行侧 / Execution side | Win11 / Cursor / Codex -> Remote SSH -> HIMO-KL-JOI |
| 仓库 / Repo | `/home/agent/Joi_Prototype` |
| 运行时影响 / Runtime impact | None |
| Provider 影响 / Provider impact | None |

本文档是一个 DEC / spike plan。它不授权 provider integration，不授权 route/model/interface change，不授权 runtime/browser/OPC smoke，不调用 `/recognize` 或 `/synthesize`，不调用任何外部 provider API，不下载模型，不修改 `.env`，不触碰 persistent HIMO->OPC tunnels，也不把 Gemma 接入 JOI runtime。

This document is a DEC / spike plan. It does not authorize provider integration, route/model/interface changes, runtime/browser/OPC smoke, `/recognize`, `/synthesize`, external provider API calls, model downloads, `.env` changes, persistent HIMO->OPC tunnel lifecycle actions, or wiring Gemma into the JOI runtime.

## 1. Status / 状态

状态：Proposed / Owner Review。范围：docs-only / spike-design / evidence-synthesis。当前 WP 只把最新 E2E 证据转化为下一阶段 TTS first-audio / TTFA / continuation gap provider spike 的治理边界。

Status: Proposed / Owner Review. Scope: docs-only / spike-design / evidence-synthesis. This WP only converts the latest E2E evidence into governance boundaries for the next TTS first-audio / TTFA / continuation-gap provider spike stage.

本文件不消耗新的 runtime frozen exception，不修改 `DECISION_LOG.md`，不改变 DEC-145/146/148/149/150/151 的既有 safety gates。后续如果要正式选择 provider、改变 provider interface、接入 external API、或把某个 provider 设为默认，必须另开 Owner 授权 WP 与 DEC。

This file does not consume a runtime frozen exception, does not modify `DECISION_LOG.md`, and does not relax DEC-145/146/148/149/150/151 safety gates. Any later provider selection, provider-interface change, external API call, or default-provider promotion requires a separate Owner-authorized WP and DEC.

## 2. Problem Statement / 问题陈述

当前 JOI realtime voice chain 的机械正确性已经明显改善：ASR abort / timeout / failed-empty 与 true empty 已可区分；Early TTS segment playback、`continuation_tts` lane、final/main duplicate reconciliation、parenthetical aside suppression、scaffold-tail protection 都有较好的 evidence baseline。

The current JOI realtime voice chain has improved mechanically: ASR abort / timeout / failed-empty can be distinguished from true empty; Early TTS segment playback, the `continuation_tts` lane, final/main duplicate reconciliation, parenthetical-aside suppression, and scaffold-tail protection now have usable evidence baselines.

剩余产品阻塞不是“能不能出声”，而是“speech end -> first audible semantic audio 是否足够快”和“多段 TTS 是否像一个自然连续的人在说话”。当前 CosyVoice artifact path 能让 Early TTS 先发一段，但它仍依赖短文本 HTTP `/synthesize` artifact 完成后才有可播放音频；长文本与后续段落仍会暴露明显等待。

The remaining product blocker is no longer whether JOI can speak. It is whether speech end -> first audible semantic audio is fast enough, and whether multi-segment TTS feels like one continuous speaker. The current CosyVoice artifact path can play an Early TTS segment, but it still depends on short-text HTTP `/synthesize` artifacts becoming ready; long responses and later segments still expose obvious waits.

因此，继续只在当前 artifact orchestration 上加小修，可能无法可靠达到产品级 TTFA。下一步需要一个受控 provider spike 阶段：先用统一 evidence harness 测量，再判断 CosyVoice streaming/local adaptation、第二低 TTFA TTS provider、realtime voice provider、以及 LLM first-token/opening strategy 的优先级。

Therefore, continuing to add local orchestration fixes on top of artifact mode may not reliably reach product-grade TTFA. The next step should be a controlled provider-spike stage: first measure with a shared evidence harness, then decide the order for CosyVoice streaming/local adaptation, a second low-TTFA TTS provider, a realtime voice provider, and LLM first-token/opening strategy.

## 3. Evidence Summary / 证据摘要

最新 E2E 来源：`WP-JOI-EARLY-TTS-ASR-ABORT-GUARD-E2E-RERUN-01`。

- Session: `debug-kob8pc`
- Export: `/tmp/joi-owner-continuous-exports/debug-kob8pc/1782400683494/`
- Analysis: `/tmp/joi-e2e-asr-abort-guard-rerun-analysis/20260625T151000Z/analysis.json`
- Classification: `PASS_ASR_ABORT_GUARD_E2E_CLEAN_AND_PROVIDER_TTFA_REMAINS_BOTTLENECK`

有界指标如下，不包含 raw transcript、raw prompt、provider body、secrets 或 raw audio。

| Metric | Latest bounded value |
| --- | --- |
| Turn count | `10` |
| Segment lanes | `early_tts=8`, `continuation_tts=7`, `main_tts=12` |
| ASR empty / abort classes | none observed |
| ASR final p50 | about `344ms` |
| LLM first token p50 | about `1.9s` |
| LLM final p50 | about `3.3s` |
| TTS first artifact p50 | about `3.5s` |
| TTS final artifact p50 | about `3.5s` |
| TTS final artifact p95 | about `14s` |
| Worst TTS artifact turn | about `20s` |
| Early -> continuation gap p50 | about `616ms` |
| Continuation -> main gap p50 | about `314ms` |
| Worst observed continuation -> main gap | about `1722ms` |
| Duplicate / scaffold / parenthetical leakage | none observed in latest analysis |

结论：ASR 现在不是主要瓶颈。Browser playback startup 也不是主要瓶颈。主要等待在 LLM first/final token、CosyVoice first/final artifact generation、以及 continuation/main segment queue 是否能提前准备好。

Conclusion: ASR is not the main bottleneck now. Browser playback startup is also not the main bottleneck. The main waits are LLM first/final token, CosyVoice first/final artifact generation, and whether continuation/main segment queue can be prepared before the previous segment ends.

## 4. Product Targets / 产品目标带

以下目标是 proposed thresholds，不是最终法律。它们用于下一阶段 spike 的 pass/fail 分类。

The thresholds below are proposed thresholds, not final law. They are intended for the next spike stage pass/fail classification.

| Band | Speech end -> first semantic audio | Meaning |
| --- | --- | --- |
| Green | `<1000ms` for most normal turns | 产品级即时接话感 |
| Yellow | `1000-1800ms` | 可接受但仍明显等待，适合内部 demo |
| Red | `>1800ms` for common turns | 产品阻塞，常规对话会显慢 |
| Hard failure | mid-turn gap `>2000ms` after early audio | 说到一半突然停顿，破坏人类对话感 |

配套目标：continuation segment 应该在上一段播放期间完成 prefetch；如果不能完成，evidence 必须标记 `playbackUnderrunCount` 或 `segmentQueueGapMs`，不能把 gap 伪装为自然停顿。

Companion target: a continuation segment should prefetch while the previous segment is playing. If it cannot, evidence must record `playbackUnderrunCount` or `segmentQueueGapMs` instead of treating the gap as a natural pause.

## 5. Candidate Technical Paths / 候选技术路线

### A. Keep CosyVoice Artifact Mode And Optimize Orchestration

继续使用当前本地 CosyVoice artifact path，优化 chunk 与 queue 行为。

可能动作：更短 first chunk；更保守的 first-speakable chunk；continuation 与 remainder 并行 synthesis；在 LLM stream 仍进行时预合成 continuation；上一段播放时预取下一段；更清晰地区分 `early_tts`、`continuation_tts`、`main_tts` 的 queue ownership。

优点：保留当前本地路线、现有音色、现有 evidence/export、安全契约和 OPC 部署；不需要外部 provider 依赖。

限制：当前 provider 调用的是 `/synthesize` artifact；`CosyVoiceTtsProvider` 仍按 chunk 发起 synthesis，segment artifact 只有在单个 synthesis 完成并写出后才可播放。它能改善队列，但不等于 true streaming first byte。

判断：可作为 P1/P2 局部优化，但如果目标是常规轮次 `<1000ms` first semantic audio，它很可能不够。

### B. CosyVoice Streaming / Local Streaming Adaptation

验证 CosyVoice3 或其服务封装是否能输出真正可播放的 incremental audio，而不是只返回完整 WAV artifact。

需要检查：服务端是否有 streaming/chunked response；是否能产生 first playable bytes；是否能安全暴露 cancellation；是否能保留当前 speakable contract、segment ids、playback truth、no raw audio export 策略。

限制：本 WP 不实现，不调用 `/synthesize`，不修改服务，不下载模型。后续 spike 只能做 read-only capability review 或 isolated synthetic harness。

判断：应作为 P1，因为它保留 local route；若没有 true streaming 能力，应明确记录 limitation，不再把 artifact segmentation 称为 provider streaming。

### C. Add Second TTS Provider With Low TTFA

引入第二个实验性 TTS provider，只用于 low-TTFA spike，不设为默认。

必要能力：true streaming 或 very low first playable audio；中文自然度可接受；支持 interruption/cancel 或至少支持短 segment prefetch；能接受 JOI 的 post-contract `speakableText`，不要求 raw prompt/provider messages；可输出 bounded timing evidence。

风险：外部 API 依赖、成本、隐私、provider lock-in、voice identity governance、网络稳定性、中文情绪与温柔感是否匹配。

判断：如果 CosyVoice local streaming 不成立，应作为 P2。所有 provider calls 必须另有 Owner authorization，且不得上传私有 JOI content。

### D. Realtime Voice Provider Path

把 external realtime voice provider 视为更低层的 voice transport，而不是替代 JOI runtime governance。

JOI 仍保留：Speakable Output Contract、Memory grounding、Playback Truth、Barge-in policy、No-self-trigger、Evidence analyzer、Privacy/retention、Owner UX gate。Realtime provider 只承担低延迟 audio transport / synthesis / optional speech loop 能力。

优点：理论上最接近低 TTFA、barge-in、streaming audio 的产品形态。

风险：架构侵入大；容易绕过 JOI contract；provider messages/body 与 raw prompt governance 更敏感；成本与 lock-in 更高。

判断：不应作为第一个 implementation。应先通过 synthetic harness 与 low-risk provider spike 明确指标，再决定是否开 realtime route DEC。

### E. LLM First-token / Opening Strategy Path

降低从 ASR final 到 first safe speakable chunk 的等待，而不是只优化 TTS。

可能动作：更短 first-speakable opening；bounded low-latency opening phrase；更早的 candidate verification；小模型/local persona candidate 后续评估；prompt/response policy 让第一句更快成为完整安全句。

限制：不得把 raw LLM delta 直接交给 TTS；不得绕过 DEC-145/146/148/149/150/151；不得在本 WP 接入 Gemma。

判断：应作为 P3，与 TTS provider spike 并行评估。当前 LLM first token p50 约 `1.9s`，本身已经超过 Green target，因此只换 TTS 也未必足够。


## 6. Options / 方案选项

本 DEC plan 不是 provider 选择决议，而是把下一阶段 spike 的可选路径明确化。Owner review 时可选择以下组合：

- Option A: 只优化当前 CosyVoice artifact orchestration。风险最低，但达成 Green TTFA 的概率最低。
- Option B: 先验证 CosyVoice local true-streaming feasibility。保留 local-first 路线，是推荐第一步。
- Option C: 允许一个 second-provider low-TTFA synthetic spike。需要 Owner 单独授权 provider calls 和 safe text set。
- Option D: 研究 realtime voice provider transport。潜在收益最大，但 governance 和架构侵入最高，不应直接替换 JOI runtime。
- Option E: 并行压缩 LLM first-token / opening chunk。因为当前 LLM first token p50 本身已超过 Green target，TTS provider spike 不能单独解决全部延迟。

Recommended option set: B + P0 harness first, then C if B confirms local artifact limitation, with E running as a separate LLM-opening spike. A may continue only as bounded orchestration cleanup. D requires a later dedicated realtime route DEC.

推荐组合：先做 P0 harness + B；如果 B 证明本地 artifact limitation，则进入 C；E 作为单独 LLM opening spike 并行规划。A 只能作为有界 orchestration cleanup 继续。D 需要后续独立 realtime route DEC。

## 7. Provider Evaluation Criteria / Provider 评估标准

下一阶段 provider/harness 必须使用统一指标，避免“听起来快一点”但不可复核。

- speech end -> first semantic audio
- LLM request -> first token
- first speakable chunk detected time
- TTS request -> first byte
- TTS request -> first playable audio
- TTS request -> first artifact
- first audio playback start
- continuation gap
- cancellation latency
- barge-in readiness
- stability under 6-10 turns
- quality / voice consistency
- Chinese naturalness
- softness / emotional fit
- privacy / deployment risk
- cost and operational constraints
- offline/local feasibility
- API lock-in risk
- evidence observability
- DEC-145/146/148/149/150/151 contract compatibility

最低要求：任何 provider spike 都必须能输出 bounded evidence；不能只用人工听感判断，也不能导出 raw audio/PCM/base64/provider body。

Minimum requirement: every provider spike must produce bounded evidence. It cannot rely only on manual listening, and it must not export raw audio, PCM, base64, or provider request bodies.

## 8. Spike Harness Design / Spike Harness 设计

建议先做 `WP-JOI-TTS-TTFA-SYNTHETIC-HARNESS-01`，在不接入生产 runtime 的情况下测 provider TTFA。

Harness 边界：

- 使用 synthetic text-to-audio TTFA 场景，不使用 JOI 私有记忆、raw prompt 或真实用户内容。
- 输出只写 `/tmp/joi-*`。
- 不打印 API key、provider body、raw prompt、raw memory、base64、PCM 或 raw audio。
- 每个 provider adapter 必须 behind experimental flag。
- 任何 provider 不得成为 default，除非后续 DEC 明确授权。
- 不改变 `src/providers/interfaces.ts`、runtime route、ASR/TTS/LLM model route 或 public debug console。
- 不触 Unity / Presentation Layer。
- 不发 roadshow signal。

Harness 应该区分四类 provider mode：`artifact`、`chunked`、`websocket`、`realtime`。如果 provider 只能返回最终 artifact，应明确标为 `artifact`，不得包装成 streaming。

The harness should distinguish four provider modes: `artifact`, `chunked`, `websocket`, and `realtime`. If a provider only returns final artifacts, it must be labeled `artifact`, not repackaged as streaming.

## 9. Required Evidence Fields / 必需证据字段

后续 spike 或 E2E export 至少需要以下 bounded fields：

- `providerName`
- `providerMode`: `artifact` / `chunked` / `websocket` / `realtime` / `unknown`
- `ttsFirstByteAt`
- `ttsFirstPlayableAt`
- `ttsFirstArtifactAt`
- `ttsChunkCount`
- `firstChunkDurationMs`
- `continuationPrefetchStartedAt`
- `continuationPrefetchReadyAt`
- `playbackUnderrunCount`
- `segmentQueueGapMs`
- `cancelRequestedAt`
- `cancelEffectiveAt`
- `streamingClaimClass`: `true_streaming` / `artifact_segmented` / `final_artifact_only` / `unknown`
- `ttsTtfaBand`: `green` / `yellow` / `red` / `hard_failure`

禁止字段：raw audio、PCM、base64、blob、raw prompt、raw memory、provider messages、provider request body、API key、private transcript blocks。文本 evidence 只能保留 bounded length/class/short preview，且不得输出长段私密内容。

Forbidden fields: raw audio, PCM, base64, blobs, raw prompt, raw memory, provider messages, provider request bodies, API keys, and private transcript blocks. Text evidence may only keep bounded length/class/short preview and must not print long private content.

## 10. Non-goals / 非目标

本 DEC WP 不做以下事项：

- provider integration
- runtime route change
- ASR change
- TTS/LLM provider interface change
- external provider API call
- model/package download
- Unity / Presentation Layer work
- memory/persona change
- Gemma runtime wiring
- `.env` edit or secret inspection
- `/recognize` or `/synthesize`
- runtime/browser/OPC smoke
- persistent tunnel kill/recreate/cleanup
- roadshow signal


## 11. Redlines / 红线

- 不把 raw LLM delta 直接交给 TTS。
- 不绕过 DEC-145/146/148/149/150/151 speakable safety gates。
- 不把 artifact segmentation 宣称为 true provider streaming。
- 不在没有 Owner 单独授权时调用 provider API。
- 不上传 JOI private text、memory context、audio、prompt、provider messages 或 request body。
- 不修改 `.env`，不打印 secrets。
- 不改变默认 runtime route/model/interface。
- 不 kill/recreate/cleanup persistent HIMO->OPC tunnels。
- 不把 Gemma 或 realtime provider 接入 JOI runtime。
- 不做 roadshow signal。

## 12. Acceptance Criteria / 验收标准

本 DEC plan 的验收标准是 review package 层面的，不是 runtime PASS：

- Doc 234 明确记录最新 E2E bounded evidence 和 bottleneck classification。
- Product TTFA target bands 被定义为 proposed thresholds。
- CosyVoice artifact mode、CosyVoice streaming feasibility、second-provider low-TTFA spike、realtime voice transport、LLM first-token/opening path 均被比较。
- Provider evaluation criteria 与 required evidence fields 足以支撑可信 provider comparison。
- Non-goals 和 redlines 明确禁止本 WP 进行 integration、runtime、provider call、secret、tunnel 或 route changes。
- 下一步 WP 顺序明确，且第一步是 synthetic TTFA harness。
- `Docs/DOC_MANIFEST.json` 注册 Doc 234，并通过 JSON validation。
- `git diff --check`、`npm run build`、`JOI_FROZEN_EXCEPTION=DEC-150_FIRST_SPEAKABLE_CHUNK_EARLY_TTS npm run after:verify` 通过。

## 13. Proposed Next WPs / 建议后续 WP

1. `WP-JOI-TTS-TTFA-SYNTHETIC-HARNESS-01`
   建立 synthetic TTFA harness，先测 artifact/chunk/realtime provider 的可观测性和 first playable timing，不接入生产 runtime。

2. `WP-JOI-TTS-COSYVOICE-STREAMING-FEASIBILITY-SPIKE-01`
   只读/隔离验证 CosyVoice3 local route 是否支持 true incremental playable audio；如果不支持，正式记录 artifact limitation。

3. `WP-JOI-TTS-SECOND-PROVIDER-LOW-TTFA-SPIKE-01`
   在 Owner 授权 provider calls 后，选择一个低 TTFA 中文 TTS provider 做 synthetic safe-text spike；不得使用私有 JOI content。

4. `WP-JOI-VOICE-LLM-FIRST-TOKEN-LATENCY-OPENING-CHUNK-SPIKE-01`
   评估 LLM first token / first safe speakable chunk 的 prompt 与 policy 策略，不把 raw delta 直接给 TTS。

5. `WP-JOI-FULL-DUPLEX-BARGE-IN-CANCEL-MINIMAL-DEMO-HARDENING-01`
   只有当 first-audio latency 可接受或 bounded 后，再推进最小 barge-in/cancel demo hardening。

## 14. Recommendation / 推荐推进顺序

推荐顺序：

- P0: evidence/harness，先让 TTFA 与 gap 可比较。
- P1: CosyVoice streaming feasibility，优先证明本地路线是否还有真实 streaming 空间。
- P2: second-provider low TTFA spike，如果本地 artifact path 无法达到目标。
- P3: LLM first-token/opening strategy，解决 `~1.9s` first-token p50 已经超过 Green target 的问题。
- P4: barge-in/cancel，在 first-audio latency 有界后再做，否则 cancel UX 会被长等待和分段 gap 放大。

当前判断：CosyVoice artifact mode 仍可通过 orchestration 小幅优化，但不足以作为唯一产品级路线。JOI 需要至少进入一个 second-provider / true-streaming TTS spike，且 spike 之前必须先有统一 TTFA harness 与 provider-mode classification。

Current judgment: CosyVoice artifact mode can still be marginally optimized through orchestration, but it is not sufficient as the only product-grade path. JOI should enter at least one second-provider / true-streaming TTS spike, and that spike must be preceded by a shared TTFA harness and provider-mode classification.

## 15. Owner Decision Required / Owner 需要裁定

进入真实 provider spike 前，Owner 需要明确裁定：

1. 是否允许 external provider calls。
2. 优先 spike 哪个 provider family。
3. 低 TTFA 是否足以 justify provider dependency。
4. local-only 是否仍是硬要求，还是允许 hybrid route。
5. first semantic audio 的产品目标是 `<1s` 还是 `<1.5s`。
6. 是否允许 synthetic safe-text provider benchmark，不含 JOI 私有内容。
7. 是否允许后续 provider adapter behind experimental flag。
8. 是否把 realtime voice provider 作为 transport spike，而不是 runtime governance replacement。

在这些决策前，不应接入真实 provider，不应上传 JOI 私有文本/记忆/音频，不应改变默认 runtime route。

Before these decisions, no real provider should be integrated, no JOI private text/memory/audio should be uploaded, and the default runtime route should not change.
