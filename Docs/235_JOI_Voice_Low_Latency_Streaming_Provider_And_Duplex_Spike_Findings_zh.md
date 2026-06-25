# JOI Voice Low-Latency Streaming Provider And Duplex Spike Findings
# JOI 低延迟流式 Provider 与 Duplex Spike 结论

| 字段 / Field | 内容 / Value |
| --- | --- |
| 文档编号 / Doc ID | 235 |
| 文件 / File | `Docs/235_JOI_Voice_Low_Latency_Streaming_Provider_And_Duplex_Spike_Findings_zh.md` |
| WP | `WP-JOI-VOICE-LOW-LATENCY-STREAMING-PROVIDER-AND-DUPLEX-SPIKE-BUNDLE-01` |
| 状态 / Status | Review Ready / No Commit |
| 类型 / Type | multi-phase spike bundle / evidence-backed findings / docs-only landing package |
| 基线 / Baseline | `23e336f84bfd1b5131635e91e7d102f85e128dd5` |
| 最新预期提交 / Latest expected commit | `23e336f feat(voice): add synthetic TTFA harness` |
| 执行侧 / Execution side | Win11 / Cursor / Codex -> Remote SSH -> HIMO-KL-JOI |
| 仓库 / Repo | `/home/agent/Joi_Prototype` |
| 运行时影响 / Runtime impact | None |
| Provider 影响 / Provider impact | None |

本文档汇总四个低延迟语音 spike 子问题的有界证据：CosyVoice streaming feasibility、LLM first-token attribution、second low-TTFA provider need、以及 full-duplex barge-in/cancel readiness。本文档不集成 provider，不改变默认 runtime，不改变 ASR/TTS/LLM route/model/interface，不运行 browser/OPC smoke，不修改 `.env`，不触碰 persistent HIMO->OPC tunnels，也不触碰 Walla WEM。

This document summarizes bounded evidence for four low-latency voice spike questions: CosyVoice streaming feasibility, LLM first-token attribution, second low-TTFA provider need, and full-duplex barge-in/cancel readiness. It does not integrate a provider, change default runtime behavior, change ASR/TTS/LLM routes/models/interfaces, run browser/OPC smoke, modify `.env`, touch persistent HIMO->OPC tunnels, or touch Walla WEM.

## 1. Status / 状态

状态：Review Ready / No Commit。当前 WP 已完成 evidence-backed findings，等待 Owner review 与单独 landing authorization。

Status: Review Ready / No Commit. The current WP has produced evidence-backed findings and waits for Owner review plus separate landing authorization.

本次只新增/更新文档与治理索引：Doc 235、`Docs/DOC_MANIFEST.json`、`CHANGELOG.md`、`WORKING_ON.md`、`Docs/AI_HANDOFF.md`。没有修改 `src/**`、`public/**`、`tests/**`，没有 stage/commit/push。

This WP only adds/updates documentation and governance indexes: Doc 235, `Docs/DOC_MANIFEST.json`, `CHANGELOG.md`, `WORKING_ON.md`, and `Docs/AI_HANDOFF.md`. It does not modify `src/**`, `public/**`, or `tests/**`, and does not stage, commit, or push.

## 2. Scope And Governance / 范围与治理

本 WP 覆盖以下子问题：

- `WP-JOI-TTS-COSYVOICE-STREAMING-FEASIBILITY-SPIKE-01`
- `WP-JOI-VOICE-LLM-FIRST-TOKEN-LATENCY-NETWORK-ATTRIBUTION-01`
- `WP-JOI-TTS-SECOND-PROVIDER-LOW-TTFA-SPIKE-01`
- `WP-JOI-FULL-DUPLEX-BARGE-IN-CANCEL-MINIMAL-DEMO-HARDENING-01`

治理边界：

- 不改变默认 runtime route。
- 不改变 provider interface。
- 不把任何 second provider 接入生产 runtime。
- 不把 Gemma 接入 JOI runtime。
- 不打印 `.env`、secrets、raw prompt、raw memory、provider messages、provider request body 或 raw audio。
- 不读取、不修改、不 stage、不删除 Walla WEM。
- 不运行 `/recognize`。
- 只运行了有界 `/synthesize` metadata probe 与有界 real LLM timing probe。

Governance boundaries:

- No default runtime route change.
- No provider interface change.
- No second provider production integration.
- No Gemma wiring into JOI runtime.
- No `.env`, secrets, raw prompt, raw memory, provider messages, provider request body, or raw audio printed.
- No Walla WEM read, modification, staging, or deletion.
- No `/recognize` call.
- Only bounded `/synthesize` metadata probe and bounded real LLM timing probe were run.

## 3. Evidence Sources / 证据来源

| Evidence | Path / Scope | Notes |
| --- | --- | --- |
| Preflight log | `/tmp/joi-low-latency-bundle-preflight-20260625T165706Z.log` | HEAD = origin/main = baseline; dirty state only allowed Walla WEM |
| Doc 234 | `Docs/234_JOI_TTS_First_Audio_TTFA_And_Provider_Spike_DEC_zh.md` | Defines target bands and prior E2E basis |
| Synthetic TTFA harness | `/tmp/joi-low-latency-bundle-ttfa-harness.json` | Existing harness; no real provider calls |
| Latest bounded E2E analyzer | `/tmp/joi-e2e-asr-abort-guard-rerun-analysis/20260625T151000Z/analysis.json` | `debug-kob8pc`; bounded metrics only |
| CosyVoice probe | `/tmp/joi-low-latency-bundle-provider-probes-20260625T165959Z/` | 1 fixed short `/synthesize` metadata probe |
| LLM timing probes | `/tmp/joi-low-latency-bundle-llm-probe-20260625T170103Z/` and `/tmp/joi-low-latency-bundle-llm-probe-20260625T170146Z/` | 2 tiny real-provider streaming probes; metadata only |
| Code inspection | `src/providers/cosyVoiceTtsProvider.ts`, `src/providers/providerFactory.ts`, `src/providers/openRouterTtsProbeProvider.ts`, `src/providers/realLlmProvider.ts` | No source changes |

No evidence source contains raw audio, base64, raw provider body, raw prompt, raw memory, or secrets in this document.

## 4. Latency Target Table / 延迟目标带

| Metric | Green | Yellow | Red / Failure |
| --- | ---: | ---: | ---: |
| speech end -> first semantic audio | `<1000ms` | `1000-1800ms` | `>1800ms` |
| TTS request -> first playable audio | `<500ms` | `500-1000ms` | `>1000ms` |
| segment queue gap | `<250ms` | `250-800ms` | `>800-1000ms` |
| mid-turn gap | n/a | n/a | `>2000ms` hard failure |
| cancel / barge-in effective latency | `<150ms` | `150-300ms` | `>300ms` |

最新 analyzer 的有界基线仍明显不在 Green：ASR final p50 约 `344ms`，`asrFinalToTranscriptFinalMs` p50 约 `2217ms`，LLM first token p50 约 `1908ms`，TTS first artifact p50 约 `3387ms`。

The latest bounded analyzer baseline is still far from Green: ASR final p50 is about `344ms`, `asrFinalToTranscriptFinalMs` p50 about `2217ms`, LLM first token p50 about `1908ms`, and TTS first artifact p50 about `3387ms`.

## 5. Phase 1: CosyVoice Streaming Feasibility / CosyVoice 流式可行性

### 5.1 Current Provider Behavior / 当前 provider 行为

`CosyVoiceTtsProvider` 当前执行路径是 artifact-first：

- 默认 endpoint path 为 `/synthesize`。
- 文本先按 `COSYVOICE_TTS_MAX_CHARS` / default `80` 拆为 synthesis chunks。
- 每个 synthesis chunk 串行调用 `trySynthesize(...)`。
- `trySynthesize(...)` 使用 `fetch` POST JSON body，然后执行 `await response.arrayBuffer()`。
- 只有完整 WAV bytes 到手后，才写 segment artifact 或最终 merged artifact。
- `JOI_TTS_STREAMING_VERTICAL_SLICE_V0` 只是在每个完整 chunk artifact 写完后暴露 segment artifact；这不是 provider true streaming。

The current `CosyVoiceTtsProvider` path is artifact-first:

- The default endpoint path is `/synthesize`.
- Text is split by `COSYVOICE_TTS_MAX_CHARS` / default `80`.
- Each synthesis chunk calls `trySynthesize(...)` sequentially.
- `trySynthesize(...)` POSTs JSON via `fetch`, then waits for `await response.arrayBuffer()`.
- Segment or merged artifacts are written only after complete WAV bytes are available.
- `JOI_TTS_STREAMING_VERTICAL_SLICE_V0` exposes segment artifacts after complete chunk artifacts are written; it is not provider true streaming.

### 5.2 Bounded Probe Result / 有界探针结果

One fixed short non-sensitive `/synthesize` probe was run against the existing healthy local route `127.0.0.1:18897`.

| Field | Value |
| --- | --- |
| `/synthesize` calls | `1` |
| HTTP status | `200` |
| Content type | `audio/wav` |
| Content length | `109484` bytes |
| `time_starttransfer` | about `1.54s` |
| `time_total` | about `1.74s` |
| Body storage | `/tmp/joi-low-latency-bundle-provider-probes-20260625T165959Z/cosyvoice-synthesize.wav` |
| Raw audio printed | No |
| Base64 / PCM printed | No |

This proves the service can return first response bytes before total download completes for this tiny request, but the current JOI provider cannot consume them as playable audio because it waits for the full `arrayBuffer()`. The response also carries `Content-Length`, not an observed SSE/WebSocket/chunk protocol. No current code path was found that parses partial WAV bytes into playable audio before the artifact is complete.

该探针证明服务端对这个极短请求的首字节可以早于完整下载完成，但当前 JOI provider 无法把这些首字节作为可播放音频消费，因为它等待完整 `arrayBuffer()`。响应也带 `Content-Length`，未观察到 SSE/WebSocket/chunk protocol。当前代码没有发现把 partial WAV bytes 在 artifact 完成前解析成 playable audio 的路径。

### 5.3 Phase 1 Classification / Phase 1 分类

| Question | Finding |
| --- | --- |
| `cosyvoiceMode` | `artifact` |
| `firstByteBeforeFullArtifact` | `true` at HTTP metadata level for one tiny probe |
| `firstPlayableBeforeFullArtifact` | `false` for current JOI provider path |
| `streamingEndpointFound` | `false` |
| `currentProviderBlocksOnArtifact` | `true` |
| `cosyvoiceRealtimeFeasibility` | `limited` |
| `artifact ceiling` | Can improve queue gaps via shorter chunks/prefetch, but cannot reliably meet `<500ms` TTS first playable or `<1000ms` speech-end -> first semantic audio |

Conclusion: current CosyVoice artifact mode is not enough for product-level realtime. A CosyVoice true-streaming adaptation may be worth one focused spike if local-first remains a hard product preference, but this WP found no existing streaming endpoint/path in current code or service metadata.

结论：当前 CosyVoice artifact mode 不足以支撑产品级 realtime。如果 local-first 仍是硬偏好，可以开一个 CosyVoice true-streaming adaptation spike；但本 WP 没有在当前代码或服务 metadata 中发现已存在的 streaming endpoint/path。

## 6. Phase 2: LLM First-token Attribution / LLM 首 token 归因

### 6.1 Existing Runtime Evidence / 既有运行证据

Latest bounded analyzer evidence from `debug-kob8pc`:

| Metric | Count | p50 | p90 | Max |
| --- | ---: | ---: | ---: | ---: |
| `speechEndToAsrFinalMs` | 10 | `344ms` | `359ms` | `360ms` |
| `asrFinalToTranscriptFinalMs` | 10 | `2217ms` | `2252ms` | `2259ms` |
| `transcriptFinalToLlmRequestMs` | 10 | `6ms` | `10ms` | `12ms` |
| `llmRequestToFirstTokenMs` | 10 | `1908ms` | `2298ms` | `2504ms` |
| `llmRequestToFinalMs` | 10 | `3320ms` | `5091ms` | `6541ms` |
| `ttsRequestToFirstArtifactMs` | 10 | `3387ms` | `6693ms` | `7971ms` |

This shows local transcript-final -> LLM request dispatch is very small (`p50 6ms`), while first token and final response are much larger.

这说明本地 transcript-final -> LLM request dispatch 很小（`p50 6ms`），而 first token 与 final response 明显更大。

### 6.2 Tiny Real-provider Probe / 极小 real-provider 探针

Two bounded tiny streaming calls were made through the existing configured OpenAI-compatible route. They printed no response text, no request body, no prompt from JOI runtime, no provider messages, no model env value, and no secrets.

| Probe | HTTP | First body chunk | First delta | Done | Body chunks | Delta chunks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `20260625T170103Z` | `200` | `3376ms` | `3376ms` | `3436ms` | 9 | 1 |
| `20260625T170146Z` | `200` | `2045ms` | `2051ms` | `2233ms` | 7 | 1 |

Even with tiny synthetic content, first delta stayed around `2.0-3.4s`. Therefore prompt/context size is not required to reproduce red first-token latency, though the full JOI system prompt, safety directive, session summary, and optional memory context can still add additional cost in real turns.

即使使用极小 synthetic content，first delta 仍在 `2.0-3.4s` 左右。因此，prompt/context size 不是复现 Red 级 first-token latency 的必要条件；但真实 turn 中完整 JOI system prompt、safety directive、session summary 与可选 memory context 仍可能进一步增加成本。

### 6.3 Phase 2 Classification / Phase 2 分类

| Candidate attribution | Judgment | Evidence |
| --- | --- | --- |
| Network-bound | `partial / mixed` | Probe delay occurs before first streamed body/delta; no DNS/TCP/TLS split was collected, so network cannot be isolated as primary |
| Provider/model TTFT-bound | `primary contributor` | Tiny real-provider first delta `2051-3376ms` |
| Prompt/context-bound | `secondary contributor` | Real turns include larger prompt/context; tiny probe proves context is not necessary for the red band |
| Local stream bridge-bound | `unlikely` | Existing code dispatch from transcript final to LLM request is about `6ms` p50; provider stream yields deltas directly from reader loop |
| Overall classification | `LLM_ATTRIBUTION_MIXED_PROVIDER_MODEL_NETWORK_BOUND` | Main delay is outside JOI local bridge; provider/model/network path is already red before full JOI context is considered |

Conclusion: JOI cannot reach product-grade first semantic audio by TTS optimization alone. The first safe speakable chunk needs a low-latency LLM/opening strategy, local/near-edge model candidate, or provider/model route decision in a separate governed WP.

结论：JOI 不能只靠 TTS 优化达到产品级首语义音频。第一句安全可说 chunk 需要低延迟 LLM/opening strategy、本地/近端模型候选，或单独治理 WP 下的 provider/model route decision。

## 7. Phase 3: Second Low-TTFA Provider Need / 第二低 TTFA Provider 需求

### 7.1 Existing Candidate Surface / 现有候选 surface

The repo already contains an experimental `OpenRouterTtsProbeProvider`. It:

- uses `response.body.getReader()`;
- logs first-audio latency on first streamed audio chunk;
- supports `AbortController` cancellation;
- can write bounded audio artifacts for evaluation;
- remains a probe/compatibility provider, not the current default runtime route.

仓库已经存在实验性 `OpenRouterTtsProbeProvider`。它使用 `response.body.getReader()`、记录 first-audio latency、支持 `AbortController` cancellation、可写 bounded audio artifacts 做评估，但它仍是 probe/compatibility provider，不是当前默认 runtime 路线。

Safe boolean-only env checks showed existing second-provider related configuration is present (`TTS_PROVIDER`, `TTS_API_KEY`, `TTS_BASE_URL`, `OPENROUTER_API_KEY` were non-empty), but this WP did not call a second TTS provider. No external TTS provider benchmark is claimed here.

安全 boolean-only env check 显示现有 second-provider 相关配置存在（`TTS_PROVIDER`、`TTS_API_KEY`、`TTS_BASE_URL`、`OPENROUTER_API_KEY` 非空），但本 WP 没有调用第二 TTS provider。本文档不声称完成了 external TTS benchmark。

### 7.2 Provider Matrix / Provider 矩阵

| Provider family | Mode | Expected first playable | Cancel support | Barge-in readiness | Chinese naturalness risk | Privacy risk | Integration risk | Evidence observability | JOI contract compatibility | Route change required | DEC before default |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Current CosyVoice `/synthesize` | artifact | red | partial via request abort only | partial / weak | low-medium | low | low | good | good | no | no for current path |
| CosyVoice true-streaming adaptation | streaming / unknown | yellow/unknown | partial/unknown | partial/unknown | low-medium | low | medium-high | must be built | good if post-contract text only | yes | yes |
| Existing OpenRouter/OpenAI-compatible TTS probe | streaming/chunked candidate | unknown, potentially yellow/green | partial via abort | partial | medium | medium-high | medium | good if bounded | partial/good | yes | yes |
| Realtime voice provider transport | realtime | potentially green | yes/partial | best candidate | medium | high | high | must be designed | risky unless JOI contract stays upstream | yes | yes |
| Local streaming TTS engine | streaming/unknown | unknown | unknown | partial | medium-high | low | high | must be built | good if local | yes | yes |

### 7.3 Phase 3 Classification / Phase 3 分类

Second provider spike is required if the product target remains speech-end -> first semantic audio `<1000ms` and TTS request -> first playable `<500ms`.

如果产品目标仍是 speech-end -> first semantic audio `<1000ms` 且 TTS request -> first playable `<500ms`，则必须开 second provider spike。

Current CosyVoice artifact mode can still be useful for baseline voice quality and local deployment, but it should no longer be treated as the only path to product-grade low latency.

当前 CosyVoice artifact mode 仍适合做 baseline voice quality 与本地部署，但不应继续被视为产品级低延迟的唯一路线。

## 8. Phase 4: Full-duplex Barge-in / Cancel Readiness / 全双工打断与取消就绪度

Full-duplex hardening depends on two things:

1. low enough first-audio and continuation queue latency;
2. truthful lane ownership and cancellation evidence for current / queued audio.

全双工 hardening 依赖两件事：

1. 足够低的 first-audio 与 continuation queue latency；
2. 对当前/queued audio 的真实 lane ownership 与 cancellation evidence。

Current state:

- Early TTS, `continuation_tts` lane, playback truth, and duplicate reconciliation are now mechanically better.
- Current first-audio path is still red because LLM first-delta and CosyVoice artifact readiness are both slow.
- Existing `stop()` / `AbortController` paths exist for current providers, but product-grade barge-in must also cancel queued segment artifacts and maintain playback truth.
- Hardening full-duplex before TTFA is improved risks making a slow system interruptible rather than making it conversational.

当前状态：

- Early TTS、`continuation_tts` lane、playback truth 与 duplicate reconciliation 已经机械上更稳。
- 当前 first-audio path 仍是 Red，因为 LLM first-delta 与 CosyVoice artifact readiness 都慢。
- 当前 provider 已有 `stop()` / `AbortController` path，但产品级 barge-in 还必须取消 queued segment artifacts 并保持 playback truth。
- 在 TTFA 改善前硬化 full-duplex，风险是把一个慢系统变成“可打断”，而不是变成自然对话。

Classification: `BLOCKED_BY_TTFA_AND_ARTIFACT_QUEUE`, with `READY_ONLY_FOR_SYNTHETIC_CANCEL_HARNESS` as the safe next validation mode.

分类：`BLOCKED_BY_TTFA_AND_ARTIFACT_QUEUE`，安全下一步只能是 `READY_ONLY_FOR_SYNTHETIC_CANCEL_HARNESS`。

## 9. Decision Matrix / 决策矩阵

| Question | Answer |
| --- | --- |
| Is CosyVoice artifact mode enough? | No. It can improve queue gaps but cannot reliably reach product TTFA targets. |
| Is CosyVoice streaming feasible today? | Unknown/limited. No existing streaming endpoint/path was found; one focused adaptation spike is needed if local-first remains mandatory. |
| Is LLM network latency a primary blocker? | Mixed. Network was not isolated, but the delay is outside the local bridge and before first body/delta. |
| Is provider/model TTFT a primary blocker? | Yes. Tiny real-provider calls still showed `2051-3376ms` first delta. |
| Is prompt/context size a primary blocker? | Not primary by itself, but it can amplify real-turn latency. Tiny prompts are already red. |
| Is local stream bridge the blocker? | Unlikely. Local transcript-final -> LLM request is about `6ms` p50 in latest bounded evidence. |
| Is a second TTS provider required? | Yes for product-grade low latency, unless CosyVoice true streaming adaptation proves low TTFA. |
| Is full-duplex hardening ready now? | Not for product demo. Only synthetic cancel/queue harness is appropriate until TTFA is Green/Yellow. |
| What should not happen next? | Do not blindly wire a new provider into default runtime; do not proceed to product barge-in before first-audio/queue latency is bounded. |

## 10. Recommended Next Implementation Order / 推荐下一步实现顺序

Recommended order:

1. `WP-JOI-VOICE-LLM-FIRST-TOKEN-LATENCY-OPENING-CHUNK-SPIKE-01`
   - Goal: reduce first safe speakable chunk latency or prove that current real provider/model route cannot meet product TTFA.
   - Reason: no TTS provider can speak before a verified safe speakable chunk exists; tiny real-provider first delta is already `>2s`.
2. `WP-JOI-TTS-SECOND-PROVIDER-LOW-TTFA-SPIKE-IMPLEMENT-01`
   - Goal: benchmark one explicitly authorized low-TTFA streaming/realtime TTS provider with fixed non-sensitive text, metadata only, and no default route switch.
   - Reason: current CosyVoice artifact first playable remains Red even after queue fixes.
3. Optional local-first branch: `WP-JOI-TTS-COSYVOICE-STREAMING-VERTICAL-SLICE-01`
   - Only if Owner wants to exhaust local CosyVoice streaming/service adaptation before external provider spike.
4. `WP-JOI-FULL-DUPLEX-BARGE-IN-CANCEL-SYNTHETIC-HARNESS-01`
   - Run after first-audio path has a credible Green/Yellow plan; do not treat it as product E2E pass.

推荐顺序：

1. `WP-JOI-VOICE-LLM-FIRST-TOKEN-LATENCY-OPENING-CHUNK-SPIKE-01`
   - 目标：降低第一句安全可说 chunk 的延迟，或证明当前 real provider/model route 无法满足产品 TTFA。
   - 原因：没有 verified safe speakable chunk，任何 TTS provider 都无法发出语义音频；极小 real-provider first delta 已经 `>2s`。
2. `WP-JOI-TTS-SECOND-PROVIDER-LOW-TTFA-SPIKE-IMPLEMENT-01`
   - 目标：在 Owner 明确授权下，用固定非敏感文本、metadata-only benchmark 一个 low-TTFA streaming/realtime TTS provider，不切默认 route。
   - 原因：当前 CosyVoice artifact first playable 即使在 queue fix 后仍是 Red。
3. 可选 local-first 分支：`WP-JOI-TTS-COSYVOICE-STREAMING-VERTICAL-SLICE-01`
   - 仅当 Owner 希望先穷尽本地 CosyVoice streaming/service adaptation。
4. `WP-JOI-FULL-DUPLEX-BARGE-IN-CANCEL-SYNTHETIC-HARNESS-01`
   - 在 first-audio path 有可信 Green/Yellow 方案后再做；不要把它当产品 E2E pass。

## 11. Owner Decisions Required / 需要 Owner 决策

Owner needs to decide:

- Whether low-latency priority is local-first or product-latency-first.
- Whether external low-TTFA TTS provider calls are allowed for a bounded spike.
- Whether the current real LLM provider/model route may be compared against a faster opening strategy or local/near-edge model candidate.
- Whether CosyVoice quality/noise/prosody remains a separate voice-quality track while latency is solved through transport/provider architecture.

Owner 需要决策：

- 低延迟优先级是 local-first 还是 product-latency-first。
- 是否允许 external low-TTFA TTS provider 进行有界 spike 调用。
- 是否允许当前 real LLM provider/model route 与更快 opening strategy 或本地/近端模型候选做对照。
- CosyVoice 音质/杂音/语气是否作为独立 voice-quality track，延迟问题则通过 transport/provider architecture 解决。

## 12. Non-goals And Things Not Changed / 非目标与未改变事项

This WP did not:

- change ASR/TTS/LLM provider routes, models, or interfaces;
- change default runtime behavior;
- modify `src/**`, `public/**`, or `tests/**`;
- run browser/runtime/OPC smoke;
- call `/recognize`;
- call any second TTS provider API;
- print `.env`, secrets, raw prompt, raw memory, provider messages, provider request body, raw audio, PCM, base64, or blob;
- kill, recreate, or clean persistent HIMO->OPC tunnels;
- stage, commit, or push;
- touch Walla WEM.

本 WP 没有：

- 改变 ASR/TTS/LLM provider routes、models 或 interfaces；
- 改变默认 runtime behavior；
- 修改 `src/**`、`public/**` 或 `tests/**`；
- 运行 browser/runtime/OPC smoke；
- 调用 `/recognize`；
- 调用任何 second TTS provider API；
- 打印 `.env`、secrets、raw prompt、raw memory、provider messages、provider request body、raw audio、PCM、base64 或 blob；
- kill、recreate 或 clean persistent HIMO->OPC tunnels；
- stage、commit 或 push；
- 触碰 Walla WEM。
