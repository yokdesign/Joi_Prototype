# JOI 对 Wan-Streamer v0.1 原生流式音视频交互基础模型的研究与架构借鉴
# JOI Research On Wan-Streamer v0.1 Native Streaming Audio-Visual Interaction

| 字段 / Field | 内容 / Value |
| --- | --- |
| 文档编号 / Doc ID | 240 |
| 文件 / File | `Docs/240_JOI_Wan_Streamer_v0_1_Real_Time_AV_Research_And_Learning_zh.md` |
| WP | `WP-JOI-WAN-STREAMER-V0_1-REALTIME-AV-FOUNDATION-MODEL-RESEARCH-01` |
| 状态 / Status | Proposed Research / Owner Review |
| 类型 / Type | docs-only research / architecture learning / no implementation authorization |
| Resolved baseline | `bb37bae1a95f3c48cbe80d5402ef9d25994e54a1` |
| Starting known baseline | `c3372fa30483cf4e6de257449ea0c2ca29ffcc7a` |
| 日期 / Date | 2026-06-26 |
| 执行端 / Execution side | Win11 / Cursor / Codex -> Remote SSH -> HIMO-KL-JOI |
| 仓库 / Repo | `/home/agent/Joi_Prototype` |
| Decision class | Research memo / NOT DEC / no runtime authorization |
| 代码影响 / Code impact | None |
| Runtime / provider impact | None |

本文档研究 Wan-Streamer v0.1 的公开论文、PDF、官网和 Owner 提供的 X demo 指针，并把它与 JOI 当前实时语音链路进行架构对照。本文档只做研究、学习和路线图整理，不实现 Wan-Streamer，不启动 Unity，不添加视频生成代码，不改 provider route/model/interface，不下载模型，不调用 ASR/TTS/LLM provider，不运行 runtime/browser/OPC，不 stage、不 commit、不 push。

This document studies the public Wan-Streamer v0.1 paper, PDF, official website, and Owner-provided X demo pointer, then compares them with JOI's current realtime voice stack. It is research and architecture learning only: no Wan-Streamer implementation, no Unity start, no video-generation code, no provider route/model/interface change, no model download, no ASR/TTS/LLM provider call, no runtime/browser/OPC execution, no staging, no commit, and no push.

## 1. 文档状态 / Status

研究 WP：`WP-JOI-WAN-STREAMER-V0_1-REALTIME-AV-FOUNDATION-MODEL-RESEARCH-01`。状态：`Proposed Research / Owner Review`。Resolved baseline：`bb37bae1a95f3c48cbe80d5402ef9d25994e54a1`，即 browser streaming WAV chunk queue landing 后的 `origin/main`。本文档不声明独立复现 Wan-Streamer，也不声明 JOI 已具备原生音视频 foundation model 能力。

Research WP: `WP-JOI-WAN-STREAMER-V0_1-REALTIME-AV-FOUNDATION-MODEL-RESEARCH-01`. Status: `Proposed Research / Owner Review`. Resolved baseline: `bb37bae1a95f3c48cbe80d5402ef9d25994e54a1`, the `origin/main` state after the browser streaming WAV chunk queue landing. This document does not claim independent reproduction of Wan-Streamer and does not claim that JOI already has native audio-visual foundation-model capability.

本 WP 是 docs-only。没有 runtime/provider/code change，没有 `/recognize`、`/synthesize`、provider API call、model download、OPC execution、browser E2E、Unity work、roadshow signal、`.env`/secret touch、persistent tunnel lifecycle action 或 Walla WEM touch。

This WP is docs-only. There was no runtime/provider/code change, no `/recognize`, no `/synthesize`, no provider API call, no model download, no OPC execution, no browser E2E, no Unity work, no roadshow signal, no `.env` or secret touch, no persistent tunnel lifecycle action, and no Walla WEM touch.

## 2. 执行摘要 / Executive Summary

Wan-Streamer v0.1 是一个面向实时交互的 audio-driven video generation foundation-model 路线。它的核心不是把 ASR、LLM、TTS 和 avatar renderer 串起来，而是把 user text/audio/video 与 agent text/audio/video 放进一个统一的 causal stream 中，用单个 autoregressive audio-video LLM 和 causal audio/video codec 以小时间片连续生成可见、可听、可打断的 agent。

Wan-Streamer v0.1 is an audio-driven video generation foundation-model route for realtime interaction. Its core idea is not to concatenate ASR, LLM, TTS, and an avatar renderer, but to place user text/audio/video and agent text/audio/video into one unified causal stream, then use an autoregressive audio-video LLM plus causal audio/video codecs to generate a visible, audible, interruptible agent in small time units.

它重要，因为它把“实时感”当成训练和推理结构的一部分：160ms streaming unit、25 FPS、Thinker-Performer overlap、block-causal attention、causal codecs、active listening、interleaved duplex data 和 low-latency streaming distillation 都服务于同一个目标：让 agent 在听、想、说、看起来还在场之间保持连续。

It matters because it treats realtime presence as part of the training and inference structure: 160ms streaming units, 25 FPS, Thinker-Performer overlap, block-causal attention, causal codecs, active listening, interleaved duplex data, and low-latency streaming distillation all serve one goal: keeping the agent continuous while listening, thinking, speaking, and visibly remaining present.

Demo 很可能展示了真实的研究原型能力，但它本身不能证明端到端延迟、GPU 配置、单模型架构、隐藏模块缺失或生产鲁棒性。论文与官网是架构和指标的主来源；X/demo 只能作为 Owner-observed 产品行为证据。

The demo likely shows a real research-prototype capability, but the demo alone cannot prove end-to-end latency, GPU configuration, single-model architecture, absence of hidden modules, or production robustness. The paper and official website are the architectural and metric sources; the X/demo pointer is only Owner-observed product-behavior evidence.

JOI 可以通过 hybrid modular architecture 追求 Wan-like product experience，但当前不应尝试从零训练等价 foundation model。JOI 应继续保留 persona、memory、Speakable Contract、playback truth、provider abstraction、bounded evidence 和 governance，即使未来采用 native AV model，也不应把这些产品治理能力交给黑箱模型。

JOI can pursue a Wan-like product experience through a hybrid modular architecture, but it should not attempt to train an equivalent foundation model from scratch now. JOI should preserve persona, memory, Speakable Contract, playback truth, provider abstraction, bounded evidence, and governance even if it later adopts a native AV model.

## 3. 证据范围与研究方法 / Evidence Scope And Method

主要来源包括 Wan-Streamer arXiv abstract、Wan-Streamer PDF、官方项目站点、Owner 提供的 X demo 指针、当前 JOI Docs 234-239，以及相关 primary comparative source `X-Streamer`。访问日期均为 2026-06-26。

Primary sources include the Wan-Streamer arXiv abstract, Wan-Streamer PDF, official project site, Owner-provided X demo pointer, current JOI Docs 234-239, and the related primary comparative source `X-Streamer`. All access dates are 2026-06-26.

证据置信类别如下：`PAPER_CONFIRMED` 表示 Wan-Streamer paper 直接陈述；`OFFICIAL_PROJECT_CONFIRMED` 表示官方站点直接陈述；`OWNER_DEMO_OBSERVED` 表示从 Owner 提供的 demo/指针可观察，但不能证明内部架构；`JOI_ENGINEERING_INFERENCE` 表示把 Wan 与 JOI 当前 stack 对比后得到的工程推论；`UNVERIFIED_OR_UNDISCLOSED` 表示 reviewed official sources 中未定位到明确公开信息。

The confidence classes are: `PAPER_CONFIRMED` for direct statements in the Wan-Streamer paper; `OFFICIAL_PROJECT_CONFIRMED` for direct statements on the official project site; `OWNER_DEMO_OBSERVED` for behavior observable from the Owner-provided demo/pointer but insufficient to prove internal architecture; `JOI_ENGINEERING_INFERENCE` for engineering conclusions drawn by comparing Wan with the current JOI stack; and `UNVERIFIED_OR_UNDISCLOSED` for facts not located in the reviewed official sources.

本研究不登录 X，不绕过访问限制，不下载或提交视频，不复制截图，不下载模型或数据集，不把任何外部 binary 写入 repo。X 页面在本环境中返回空 HTML，`/video/1` 也不能作为可解析架构来源，因此只记录为 Owner-provided demo evidence。

This research did not log into X, bypass access restrictions, download or commit the video, copy screenshots, download models or datasets, or write external binaries into the repo. The X page returned empty HTML in this environment and `/video/1` could not be used as a parseable architecture source, so it is recorded only as Owner-provided demo evidence.

## 4. 演示视频可观察到的产品行为 / Demo-Observable Product Behavior

`OWNER_DEMO_OBSERVED`：Owner 提供的 demo 观察包括 split-screen interface：左侧本地用户 camera preview，右侧 AI Agent，底部或旁侧有实时 AI text stream。Agent 的 identity、hair、clothes 和 background 在短片中保持稳定，发声时可见 mouth、expression、gaze 与 subtle head movement。

`OWNER_DEMO_OBSERVED`: Owner-provided demo observations include a split-screen interface: local user camera preview on the left, AI Agent on the right, and a realtime AI text stream below or nearby. The agent's identity, hair, clothes, and background remain stable in the short clip, and speaking includes visible mouth, expression, gaze, and subtle head movement.

`OWNER_DEMO_OBSERVED`：非发声间隔没有变成硬冻结图像，而是保留 visible presence；listening、thinking、speaking 之间的 transition 看起来比传统 TTS+avatar 拼接更连续。屏幕录制体积小且压缩，可能掩盖高频 artifact、唇形细节、微抖动和网络 stall。

`OWNER_DEMO_OBSERVED`: Non-speaking intervals do not become a hard frozen image; they retain visible presence. The transition across listening, thinking, and speaking appears more continuous than a traditional TTS-plus-avatar splice. The screen recording is small and compressed, which may hide high-frequency artifacts, lip-detail errors, micro-jitter, and network stalls.

重要边界：demo alone does not prove the internal model architecture。它不能证明 signal-to-signal latency、GPU configuration、single-model architecture、absence of hidden external modules、production robustness、long-session stability 或真实成本。

Important boundary: the demo alone does not prove the internal model architecture. It cannot prove signal-to-signal latency, GPU configuration, single-model architecture, absence of hidden external modules, production robustness, long-session stability, or real cost.

## 5. Wan-Streamer 的端到端技术路线 / End-To-End Technical Route

`PAPER_CONFIRMED`：Wan-Streamer 把 user text/audio/video 与 agent text/audio/video 建模为 unified causal sequence。过去与当前的输入输出 unit 都进入 persistent interaction history，使 agent response units 能被 committed back into history，支持多轮连续交互、active listening 和 interruption handling。

`PAPER_CONFIRMED`: Wan-Streamer models user text/audio/video and agent text/audio/video as a unified causal sequence. Past and current input/output units enter a persistent interaction history, so agent response units can be committed back into history, supporting continuous multi-turn interaction, active listening, and interruption handling.

`PAPER_CONFIRMED`：核心模型使用 single Transformer 和 block-causal attention 来维护 shared causal state，并以 incremental streaming 方式推进。text 是 discrete tokens，audio/video 是 continuous latents；audio/video generation 使用 joint conditional flow matching，并通过 causal audio/video decoders 还原到可播放/可见输出。

`PAPER_CONFIRMED`: The core model uses a single Transformer and block-causal attention to maintain a shared causal state and advance incrementally in streaming mode. Text uses discrete tokens, while audio/video use continuous latents; audio/video generation uses joint conditional flow matching and is decoded through causal audio/video decoders into playable and visible output.

`PAPER_CONFIRMED`：完整 stack 强调 fully causal：causal audio VAE、causal video VAE、causal audio/video encoders、causal audio/video decoders 与 temporally causal Transformer。这使 synchronization 在 decoding 前的 shared causal context 中发生，而不是事后把语音、嘴型和表情做 post-hoc alignment。

`PAPER_CONFIRMED`: The full stack emphasizes causality: causal audio VAE, causal video VAE, causal audio/video encoders, causal audio/video decoders, and a temporally causal Transformer. This lets synchronization happen through shared causal context before decoding, rather than post-hoc alignment of speech, lip motion, and expression.

`PAPER_CONFIRMED`：论文/官网报告 Wan-Streamer v0.1 使用 160ms streaming unit 和 25 FPS。`JOI_ENGINEERING_INFERENCE`：25 FPS 表示每帧约 40ms，所以一个 160ms unit 可解释为约四个 video frames；这是算术解释，不是论文单独声明的实现约束。

`PAPER_CONFIRMED`: The paper/site report a 160ms streaming unit and 25 FPS for Wan-Streamer v0.1. `JOI_ENGINEERING_INFERENCE`: 25 FPS means about 40ms per frame, so one 160ms unit can be explained as roughly four video frames; this is an arithmetic explanation, not a separately stated implementation constraint.

```mermaid
flowchart LR
  U["User text/audio/video stream"] --> E["Causal tokenizers and AV encoders"]
  E --> H["Shared Transformer with block-causal state"]
  H --> T["Agent text tokens"]
  H --> L["Joint audio/video latent units"]
  L --> D["Causal audio/video decoders"]
  T --> O["Agent text stream"]
  D --> O2["Synchronized agent audio/video stream"]
  O --> H
  O2 --> H
```

## 6. Thinker-Performer 推理流水线 / Thinker-Performer Inference Pipeline

`PAPER_CONFIRMED`：Thinker 负责 current user AV encoding、短 token-causal language/state update、KV cache update，并可以解码 previous AV latent unit 以便立即 emission。Performer 接收 current KV slice，通过 flow-matching solver 生成 next AV latent unit，并在下一步返回给 pipeline。

`PAPER_CONFIRMED`: The Thinker handles current user AV encoding, short token-causal language/state update, KV cache update, and decoding the previous AV latent unit for immediate emission. The Performer receives the current KV slice, runs a flow-matching solver for the next AV latent unit, and returns that latent to the next pipeline step.

`PAPER_CONFIRMED`：overlap 的关键是同一时间片内并行做多件事：perceive current unit、decode previous unit、generate next unit、communicate KV/latents。它把“思考”和“表现”拆成可流水化的生产线，而不是等完整 LLM/TTS/renderer 全部结束后才开始输出。

`PAPER_CONFIRMED`: The key overlap is doing several things in the same time slice: perceive the current unit, decode the previous unit, generate the next unit, and communicate KV/latents. It turns thinking and performance into a pipelined production line instead of waiting for a full LLM/TTS/renderer completion before output.

`PAPER_CONFIRMED`：论文描述了 two-GPU pipeline、CUDA Graph、compilation、optimized kernel 等优化方向。`UNVERIFIED_OR_UNDISCLOSED`：本研究没有在 reviewed official sources 中定位到 Wan-Streamer v0.1 公开指定的 exact serving GPU model；不能把 X-Streamer 论文中的硬件设置误读为 Wan-Streamer 的硬件配置。

`PAPER_CONFIRMED`: The paper describes a two-GPU pipeline and optimizations such as CUDA Graph, compilation, and optimized kernels. `UNVERIFIED_OR_UNDISCLOSED`: this research did not locate an official public statement of the exact Wan-Streamer v0.1 serving GPU model in the reviewed official sources; hardware settings from the X-Streamer paper must not be imported as Wan-Streamer hardware.

## 7. 训练路线 / Training Route

`PAPER_CONFIRMED`：论文给出三阶段训练路线：第一阶段是 independent-task pretraining，把 multimodal understanding/generation tasks 作为能力底座；第二阶段是 end-to-end duplex interaction training，使用 interleaved duplex data 学习 active listening、turn-taking、interruption 与多轮 history；第三阶段是 low-latency streaming distillation，把离线或较慢 teacher 的能力压缩到低 solver-step、低 latency 的 streaming student。

`PAPER_CONFIRMED`: The paper describes a three-stage training route: stage one is independent-task pretraining over multimodal understanding/generation tasks; stage two is end-to-end duplex interaction training using interleaved duplex data to learn active listening, turn-taking, interruption, and multi-turn history; stage three is low-latency streaming distillation, compressing the capability of an offline or slower teacher into a lower-solver-step, low-latency streaming student.

`PAPER_CONFIRMED`：训练路线包含 multimodal task mixture、interleaved duplex data、teacher/student flow-matching distillation、reduced solver steps、rolling distillation、self-forcing / generated-history exposure 和 long-horizon drift mitigation。它们共同解释了为什么 Wan-like 行为不能仅靠把现有 ASR、LLM、TTS 和 avatar API 串起来得到。

`PAPER_CONFIRMED`: The training route includes a multimodal task mixture, interleaved duplex data, teacher/student flow-matching distillation, reduced solver steps, rolling distillation, self-forcing / generated-history exposure, and long-horizon drift mitigation. Together, they explain why Wan-like behavior cannot be obtained merely by wiring existing ASR, LLM, TTS, and avatar APIs together.

`JOI_ENGINEERING_INFERENCE`：JOI 当前 strongest path 是模块化推进：先把 interaction clock、streamability contract、playback/visual truth、cancel truth 和 evidence boundary 建起来，再评估 native AV provider 或 low-resolution avatar performer，而不是立即训练全量 foundation model。

`JOI_ENGINEERING_INFERENCE`: JOI's strongest current route is modular progress: first build the interaction clock, streamability contract, playback/visual truth, cancel truth, and evidence boundary, then evaluate a native AV provider or low-resolution avatar performer rather than immediately training a full foundation model.
## 8. 实时性的可信度与边界 / Real-Time Credibility And Boundaries

| 指标 / Metric | 数值 / Value | Measurement boundary | Source / Confidence | Independent reproduction |
| --- | ---: | --- | --- | --- |
| Streaming unit | `160ms` | model streaming unit | paper/site / `PAPER_CONFIRMED` | No JOI reproduction |
| Frame rate | `25 FPS` | v0.1 generated video cadence | paper/site / `PAPER_CONFIRMED` | No JOI reproduction |
| Model-side latency | about `200ms` | reported model-side signal-to-signal boundary | paper/site / `PAPER_CONFIRMED` | No JOI reproduction |
| Total latency | about `550ms` | reported total including `350ms` bidirectional network budget | paper/site / `PAPER_CONFIRMED` | No JOI reproduction |
| v0.1 resolution | `192p` | demo/research prototype output boundary | paper/site / `PAPER_CONFIRMED` | No JOI reproduction |

这些数字必须按 boundary 解读。First token、first packet、TTFB、first playable audio、first visible frame、model-side signal-to-signal 和 remote total interaction latency 不是同一个指标，不能跨系统直接比较最小数字。

These numbers must be interpreted by measurement boundary. First token, first packet, TTFB, first playable audio, first visible frame, model-side signal-to-signal, and remote total interaction latency are not the same metric, and smallest raw numbers should not be compared across systems without matching boundaries.

必要警告：不要把 Wan-Streamer 的最小 author-reported latency number 直接拿来压 JOI 当前 browser/runtime E2E 数字。JOI 的数字通常包含 ASR endpointing、LLM、TTS artifact/chunk、browser playback truth、network/tunnel 和 Owner audible confirmation；Wan 的 paper number 是特定模型/实验边界下的 author-reported result。

Required warning: do not compare Wan-Streamer's smallest author-reported latency number directly against JOI's current browser/runtime E2E numbers. JOI's numbers often include ASR endpointing, LLM, TTS artifact/chunk, browser playback truth, network/tunnel, and Owner audible confirmation; Wan's paper number is an author-reported result under a specific model/experimental boundary.

## 9. 当前公开信息缺口 / Public Information Gaps

| 信息项 / Item | 当前结论 / Current conclusion | Confidence |
| --- | --- | --- |
| Parameter count | reviewed official sources did not locate a public exact count / 未定位到公开精确参数量 | `UNVERIFIED_OR_UNDISCLOSED` |
| Exact serving GPU model | reviewed official sources did not locate a public exact serving GPU model / 未定位到公开 exact serving GPU model | `UNVERIFIED_OR_UNDISCLOSED` |
| Public code | reviewed official sources did not expose a verified public code release / 未定位到 verified public code release | `UNVERIFIED_OR_UNDISCLOSED` |
| Public weights | reviewed official sources did not expose public weights / 未定位到 public weights | `UNVERIFIED_OR_UNDISCLOSED` |
| API access | no official API access path was located in reviewed sources / 未定位到 official API access path | `UNVERIFIED_OR_UNDISCLOSED` |
| Training data scale | paper describes data categories but no reproducible public dataset package was located / 论文描述数据类别，但未定位到可复现公开数据包 | `UNVERIFIED_OR_UNDISCLOSED` |
| Inference memory | exact memory footprint not located / 未定位到精确 inference memory footprint | `UNVERIFIED_OR_UNDISCLOSED` |
| Cost | exact serving/training cost not located / 未定位到精确成本 | `UNVERIFIED_OR_UNDISCLOSED` |
| Independent reproduction | no independent reproduction was performed by JOI / JOI 未独立复现 | `UNVERIFIED_OR_UNDISCLOSED` |
| Higher-resolution performance | 192p v0.1 boundary is reported; higher-resolution real-time behavior remains not verified here / 192p v0.1 有报告，高分辨率实时行为未在本 WP 验证 | `UNVERIFIED_OR_UNDISCLOSED` |

缺口表述采用“not located in reviewed official sources”，不是宣称这些信息不存在。后续如果官方发布 code、weights、API、technical report revision 或 independent benchmark，应另起 provider/model research WP 更新结论。

The gap wording is “not located in reviewed official sources,” not a claim that the information does not exist. If official code, weights, API, technical-report revisions, or independent benchmarks appear later, a separate provider/model research WP should update this conclusion.

## 10. Wan-Streamer 与 JOI 当前架构对比 / Wan-Streamer Versus Current JOI

| 维度 / Dimension | Wan-Streamer | JOI current stack |
| --- | --- | --- |
| Interaction timeline | unified causal AV-text stream / 统一 causal AV-text stream | turn-oriented voice pipeline with streaming patches / turn-oriented voice pipeline 加 streaming patches |
| ASR | not a separate primary boundary in native model route / 原生路线中不以独立 ASR 为主边界 | SenseVoice ASR route with endpointing evidence / SenseVoice ASR route 与 endpointing evidence |
| LLM | shared AV-text Transformer state / 共享 AV-text Transformer state | real LLM provider plus memory/persona prompt governance / real LLM provider 加 memory/persona prompt governance |
| TTS | audio latent generation inside AV stream / audio latent 在 AV stream 内生成 | CosyVoice/CosyVoice3 provider route, artifact and chunked vertical slices / CosyVoice/CosyVoice3 provider route |
| Visual generation | native video latent generation / 原生 video latent generation | not implemented; future Unity/avatar/visual performer pending / 未实现 |
| Synchronization | native audio-video causal synchronization / 原生音视频 causal synchronization | playback truth and chunk scheduling; no visual truth yet / playback truth 与 chunk scheduling，暂无 visual truth |
| Interruption | learned duplex/interruption behavior / learned duplex/interruption behavior | explicit barge-in/cancel guards and evidence / 显式 barge-in/cancel guards 与 evidence |
| Active listening | learned visible output / learned visible output | Presence micro-response and planned presentation state / Presence micro-response 与 planned presentation state |
| Memory/persona | not a visible governance layer in public demo / public demo 未显式展示治理层 | explicit persona, memory grounding, prompt-injection evidence / 显式 persona、memory grounding 与 evidence |
| Speakable contract | native generation may still need policy layer / 原生生成仍需要 policy layer | DEC-148/149/151 Speakable Contract and suppression / DEC-148/149/151 contract |
| Provider abstraction | foundation-model centered / foundation-model centered | replaceable ASR/LLM/TTS providers / 可替换 provider |
| Evidence/audit | paper/demo metrics; public internals limited / paper/demo metrics，公开 internals 有限 | bounded exports, analyzers, playback truth, gates / bounded exports、analyzers、truth 与 gates |

Wan 的强项是 native AV streaming、低 module-boundary latency、learned timing/interruption、synchronized AV generation、visible listening 和 one persistent causal state。JOI 的强项是 explicit persona governance、memory grounding、Speakable Contract、parenthetical/scaffold suppression、playback truth、provider fallback、bounded export/analyzer、component replacement 和工程 auditability。

Wan's strengths are native AV streaming, low module-boundary latency, learned timing/interruption, synchronized AV generation, visible listening, and one persistent causal state. JOI's strengths are explicit persona governance, memory grounding, Speakable Contract, parenthetical/scaffold suppression, playback truth, provider fallback, bounded export/analyzer, component replacement, and engineering auditability.

## 11. JOI 需要重点参考学习的地方 / What JOI Should Learn

### 11.1 Unified Interaction Clock

JOI 应从纯 turn-only thinking 逐步迁移到有界 interaction clock。建议的 conceptual unit 可以是 160-200ms class，但这只是 JOI engineering proposal，不是当前实现，也不是硬承诺。

JOI should gradually move from pure turn-only thinking toward a bounded interaction clock. A conceptual unit can be in the 160-200ms class, but this is only a JOI engineering proposal, not current implementation and not a hard commitment.

建议字段包括 `interactionUnitId`、`observedAt`、`userAudioState`、`userVideoState`、`userSpeechState`、`joiLanguageState`、`joiAudioState`、`joiVisualState`、`playbackState`、`interruptionState`。本 WP 不实现这些字段。

Suggested fields include `interactionUnitId`, `observedAt`, `userAudioState`, `userVideoState`, `userSpeechState`, `joiLanguageState`, `joiAudioState`, `joiVisualState`, `playbackState`, and `interruptionState`. This WP does not implement these fields.

### 11.2 Streamability As Architecture Contract

每个组件都应回答五个问题：能否消费 partial input，能否发出 partial output，能否 cancel，输出能否 commit 到 shared history，实际播放/显示能否被 truth 证明。

Every component should answer five questions: can it consume partial input, can it emit partial output, can it be canceled, can its output be committed to shared history, and can actual playback/visibility be proven by truth evidence.

### 11.3 Thinker-Performer Separation

JOI Thinker 概念上负责 audio/visual perception、persona、memory grounding、response planning 和 first speakable state。JOI Performer 概念上负责 CosyVoice3 streaming、future visual avatar generation、chunk scheduling 和 playback preparation。

JOI Thinker conceptually handles audio/visual perception, persona, memory grounding, response planning, and first speakable state. JOI Performer conceptually handles CosyVoice3 streaming, future visual avatar generation, chunk scheduling, and playback preparation.

### 11.4 Active Listening As Output

JOI 应把 active listening 当作输出，而不是空白等待。状态应覆盖 `present`、`listening`、`processing`、`about_to_speak`、`speaking`、`interrupted`、`recovering`。

JOI should treat active listening as an output, not a blank wait. States should cover `present`, `listening`, `processing`, `about_to_speak`, `speaking`, `interrupted`, and `recovering`.

### 11.5 Shared Delivery State

同一组 `innerState`、`deliveryIntent`、`presentationIntent`、rhythm/pause state 应驱动 voice prosody、gaze、facial expression、head motion 和 body posture。否则未来 avatar 会和 voice contract 走两套逻辑，造成情绪与节奏撕裂。

The same `innerState`, `deliveryIntent`, `presentationIntent`, and rhythm/pause state should drive voice prosody, gaze, facial expression, head motion, and body posture. Otherwise a future avatar will diverge from the voice contract and create emotional/timing mismatch.

### 11.6 Full-Duplex Training And Evaluation Scenarios

JOI 需要持续测试：user continues after a pause、overlap、interruption、yielding、resuming、proactive response to visual event、listening without speech。它们应成为 synthetic harness、browser smoke 和 Owner UX checklist 的共同场景。

JOI needs continuous tests for: user continues after a pause, overlap, interruption, yielding, resuming, proactive response to a visual event, and listening without speech. These should become shared scenarios across synthetic harnesses, browser smokes, and Owner UX checklists.

### 11.7 Pipeline Overlap

当一个 chunk 正在播放时，JOI 应同时理解下一段用户输入、预计算下一段 audio unit、准备未来 visual unit，并处理 cancel/interrupt signals。当前语音链的核心优化方向不是只缩短单个步骤，而是减少 serial wait。

While one chunk is playing, JOI should understand the next user unit, precompute the next audio unit, prepare a future visual unit, and process cancel/interrupt signals. The core voice optimization direction is not only shortening individual steps, but reducing serial waits.

### 11.8 Long-Horizon Stability

JOI 应借鉴 rolling rollout testing、self-generated-history testing、identity drift checks、audio/video state drift checks。短 demo 通过不等于长会话稳定；未来 avatar identity、情绪、声音、节奏都需要 long-horizon evidence。

JOI should borrow rolling rollout testing, self-generated-history testing, identity drift checks, and audio/video state drift checks. Passing a short demo is not long-session stability; future avatar identity, emotion, voice, and rhythm all need long-horizon evidence.

### 11.9 Measurement Boundaries

JOI analyzer 必须继续区分 model-side latency、network、first byte、first playable audio、first visible frame、AV synchronization、user-perceived response。每个优化 WP 都应先声明 boundary，再声明改善。

JOI analyzers must keep separating model-side latency, network, first byte, first playable audio, first visible frame, AV synchronization, and user-perceived response. Each optimization WP should declare its boundary before claiming improvement.

## 12. JOI 不应盲目照搬的地方 / What JOI Should Not Copy Blindly

JOI 不应把所有 governance 换成黑箱 end-to-end model；不应移除 explicit memory grounding；不应移除 Speakable Contract；不应移除 playback truth；不应假设 model-generated audio/video 就一定被用户听见或看见；不应把 JOI identity 绑定到单一 foundation model。

JOI should not replace all governance with a black-box end-to-end model; should not remove explicit memory grounding; should not remove the Speakable Contract; should not remove playback truth; should not assume model-generated audio/video was actually heard or seen; and should not bind JOI identity to one foundation model.

JOI 当前不应启动大规模 foundation-model training，不应为了 192p demo appearance 牺牲 long-session stability，也不应在 measurement boundary 不匹配时把 author-reported 550ms 当成直接产品目标。

JOI should not start large-scale foundation-model training now, should not optimize for 192p demo appearance while ignoring long-session stability, and should not treat the author-reported 550ms as an immediate product target without matching the measurement boundary.

## 13. JOI 能否实现类似体验 / Feasibility Verdicts

Wan-like product experience：`FEASIBLE_WITH_HYBRID_MODULAR_ARCHITECTURE`。理由是 JOI 已有 persona/memory/speakable/playback/evidence/provider governance，只缺统一 interaction clock、visual performer、AV scheduler、visual truth 和更低 TTFA/continuation gap。

Wan-like product experience: `FEASIBLE_WITH_HYBRID_MODULAR_ARCHITECTURE`. The reason is that JOI already has persona/memory/speakable/playback/evidence/provider governance; it lacks a unified interaction clock, visual performer, AV scheduler, visual truth, and lower TTFA/continuation gap.

Sub-second audio-visual loop：`NOT_YET_PROVEN_IN_CURRENT_JOI_STACK`。当前 landed evidence 显示 ASR 不是唯一瓶颈；LLM first token/final、CosyVoice artifact/chunk readiness、browser playback truth 和 queue gaps 仍主导 user-perceived latency。视觉层还没有实现。

Sub-second audio-visual loop: `NOT_YET_PROVEN_IN_CURRENT_JOI_STACK`. Current landed evidence shows ASR is not the only bottleneck; LLM first token/final, CosyVoice artifact/chunk readiness, browser playback truth, and queue gaps still dominate user-perceived latency. The visual layer is not implemented.

Reproducing Wan-Streamer foundation model from scratch：`NOT_RECOMMENDED_AS_CURRENT_JOI_MAINLINE`。原因是训练路线、数据、GPU、distillation、codec、long-horizon evaluation 和未公开信息都超出当前 JOI 主线资源与治理边界。

Reproducing the Wan-Streamer foundation model from scratch: `NOT_RECOMMENDED_AS_CURRENT_JOI_MAINLINE`. The reason is that training route, data, GPU, distillation, codec work, long-horizon evaluation, and undisclosed details exceed the current JOI mainline resources and governance boundary.
## 14. JOI 的建议目标指标 / Proposed JOI Metrics

| 类别 / Category | 指标 / Metric | 建议目标 / Proposed target | Confidence |
| --- | --- | --- | --- |
| Audio | speech/end or current signal -> first semantic audio | Green `<1000ms` | `JOI_ENGINEERING_INFERENCE` |
| Audio | TTS request -> first playable | Green `<500ms` | `JOI_ENGINEERING_INFERENCE` |
| Audio | audio queue gap | Green `<250ms`; failure risk `>2000ms` | `JOI_ENGINEERING_INFERENCE` |
| Audio | barge-in/cancel effective | `<150-300ms` | `JOI_ENGINEERING_INFERENCE` |
| Visual | input signal -> first visible reaction | Green `<500-800ms` | `JOI_ENGINEERING_INFERENCE` |
| Visual | visual frame/chunk cadence | 24-25 FPS target for avatar output | `JOI_ENGINEERING_INFERENCE` |
| AV | audio-video synchronization error | target `<80-120ms` | `JOI_ENGINEERING_INFERENCE` |
| Visual | hard mid-turn AV freeze | `>2000ms` failure | `JOI_ENGINEERING_INFERENCE` |

这些是 JOI 工程提议，不是 Wan paper claims。后续每个 metric 都需要在 synthetic harness、browser export、visual truth 或 Owner UX confirmation 中找到可复核 evidence。

These are JOI engineering proposals, not Wan paper claims. Each metric later needs reproducible evidence in synthetic harnesses, browser exports, visual truth, or Owner UX confirmation.

## 15. 分阶段路线图 / Phased Roadmap

P0 - 完成当前语音流式基线：落地 browser streaming WAV chunk queue fix，重跑 CosyVoice3 browser queue E2E，并证明 first playable、playback truth、no fallback、no duplication。

P0 - Finish current voice streaming baseline: land the browser streaming WAV chunk queue fix; rerun CosyVoice3 browser queue E2E; prove first playable, playback truth, no fallback, and no duplication.

P1 - 降低 Thinker latency：完成 LLM first-token/opening chunk attribution，收束 endpointing / interaction clock，并评估 local or faster opening-state path。

P1 - Reduce Thinker latency: LLM first-token/opening chunk attribution; endpointing / interaction clock; local or faster opening-state path.

P2 - 完成 full-duplex cancel 基线：实现 barge-in、stale chunk invalidation、audio stop 与 self-trigger suppression 的同一证据闭环。

P2 - Full-duplex cancel: barge-in; stale chunk invalidation; audio stop; self-trigger suppression.

P3 - 建立 shared interaction clock：建议 WP 为 `WP-JOI-INTERACTION-CLOCK-AND-STREAMING-UNIT-DEC-01`。

P3 - Shared interaction clock: `WP-JOI-INTERACTION-CLOCK-AND-STREAMING-UNIT-DEC-01`.

P4 - 设计 visual performer architecture：建议 WP 为 `WP-JOI-REALTIME-VISUAL-PERFORMER-ARCHITECTURE-DEC-01`。

P4 - Visual performer architecture: `WP-JOI-REALTIME-VISUAL-PERFORMER-ARCHITECTURE-DEC-01`.

P5 - 固化 active listening / presentation state：建议 WP 为 `WP-JOI-ACTIVE-LISTENING-AND-PRESENTATION-INTENT-CONTRACT-01`。

P5 - Active listening / presentation state: `WP-JOI-ACTIVE-LISTENING-AND-PRESENTATION-INTENT-CONTRACT-01`.

P6 - 建立 AV chunk queue and truth：建议 WP 为 `WP-JOI-AV-CHUNK-QUEUE-AND-PLAYBACK-TRUTH-DEC-01`。

P6 - AV chunk queue and truth: `WP-JOI-AV-CHUNK-QUEUE-AND-PLAYBACK-TRUTH-DEC-01`.

P7 - 做 Thinker-Performer overlap spike：建议 WP 为 `WP-JOI-THINKER-PERFORMER-PIPELINE-SYNTHETIC-HARNESS-01`。

P7 - Thinker-Performer overlap spike: `WP-JOI-THINKER-PERFORMER-PIPELINE-SYNTHETIC-HARNESS-01`.

P8 - 做 low-resolution Wan-like visual vertical slice：建议 WP 为 `WP-JOI-WAN-LIKE-REALTIME-AVATAR-VERTICAL-SLICE-01`。

P8 - Low-resolution Wan-like visual vertical slice: `WP-JOI-WAN-LIKE-REALTIME-AVATAR-VERTICAL-SLICE-01`.

P9 - 评估 native AV model provider：只有官方 API、code 或 weights 可用并通过 license/governance review 后，才进入 `WP-JOI-NATIVE-AV-FOUNDATION-MODEL-PROVIDER-SPIKE-01`。

P9 - Native AV model provider evaluation: only if an official API, code, or weights become available and pass license/governance review should JOI enter `WP-JOI-NATIVE-AV-FOUNDATION-MODEL-PROVIDER-SPIKE-01`.

## 16. 近期建议，不启动的新代码 / Immediate Recommendations Without New Code

近期主线仍是 current voice chain：browser streaming WAV chunk queue landing、browser streaming E2E、LLM opening latency、barge-in/cancel。Doc 240 不改变这个优先级。

The immediate mainline remains the current voice chain: browser streaming WAV chunk queue landing, browser streaming E2E, LLM opening latency, and barge-in/cancel. Doc 240 does not change that priority.

本研究 WP 不应启动 Unity、visual model deployment、Wan model training、image/video provider integration、camera/video input 或 native AV provider integration。任何此类工作都需要独立 WP、Owner 授权、license review、data governance 和 evidence boundary。

This research WP should not start Unity, visual model deployment, Wan model training, image/video provider integration, camera/video input, or native AV provider integration. Any such work needs a separate WP, Owner authorization, license review, data governance, and evidence boundary.

## 17. Owner 决策点 / Owner Decision Points

后续需要 Owner 决策：先做 3D/Unity avatar 还是 generated portrait；local-only visual generation 还是 cloud provider；可接受 first-frame latency；可接受 resolution 是 192p、256p 还是 512p；identity realism 与 deterministic control 的取舍。

Future Owner decisions include: whether to start with a 3D/Unity avatar or generated portrait; local-only visual generation versus cloud provider; acceptable first-frame latency; acceptable resolution such as 192p, 256p, or 512p; and the tradeoff between identity realism and deterministic control.

还需要 Owner 决策：是否允许 camera/video input；是否需要 proactive visual-event comments；是否接受 native AV foundation-model provider lock-in；是否允许视觉数据进入 memory eligibility；是否需要单独 voice/video identity governance WP。

Additional Owner decisions include: whether camera/video input is allowed; whether proactive visual-event comments are desired; whether native AV foundation-model provider lock-in is acceptable; whether visual data can enter memory eligibility; and whether a separate voice/video identity governance WP is needed.

## 18. 参考资料 / References

1. Wan-Streamer arXiv abstract: `https://arxiv.org/abs/2606.25041`，accessed 2026-06-26。
2. Wan-Streamer PDF: `https://arxiv.org/pdf/2606.25041`，accessed 2026-06-26。
3. Wan-Streamer official project site: `https://wan-streamer.com/`，accessed 2026-06-26。
4. Owner-provided X demo pointer: `https://x.com/_akhaliq/status/2070185392192585843` and `https://x.com/_akhaliq/status/2070185392192585843/video/1`，access attempted 2026-06-26；used only as Owner-provided demo evidence, not architecture truth。
5. X-Streamer arXiv abstract: `https://arxiv.org/abs/2509.21574`，accessed 2026-06-26；used only as a related primary comparative source, not as Wan-Streamer hardware evidence。
6. JOI internal references: Docs 234-239, especially TTS TTFA/provider spike, low-latency streaming findings, CosyVoice3 bi-streaming/runtime findings, OPC streaming service bringup findings, and CosyVoice3 streaming vertical slice.

参考资料 1-3 是本文 Wan-Streamer 技术主张的主要依据；参考资料 4 只作为 demo observation evidence；参考资料 5 只作为比较背景；参考资料 6 用于把 JOI 侧对比锚定到已经 landed 的内部文档。

References 1-3 are the technical authority for Wan-Streamer claims in this document. Reference 4 is demo-observation evidence only. Reference 5 is comparative context only. Reference 6 anchors JOI-side comparisons to landed internal docs.

## 附录 A. Proposed JOI Hybrid Diagram / Appendix A. Proposed JOI Hybrid Diagram

```mermaid
flowchart LR
  C["Interaction clock / streaming unit"] --> T["JOI Thinker: perception, persona, memory, plan"]
  T --> S["Shared innerState / deliveryIntent / presentationIntent"]
  S --> A["Audio Performer: CosyVoice3 streaming or future TTS"]
  S --> V["Visual Performer: future avatar/video route"]
  A --> Q["Unified AV scheduler"]
  V --> Q
  Q --> B["Browser or Unity presentation"]
  B --> R["Playback truth and visual truth"]
  R --> C
```

该图是 proposed architecture，不是当前实现。当前 JOI 只有 voice-side streaming/evidence pieces，visual performer、AV scheduler、visual truth 和 shared interaction clock 都需要后续独立 WP。

This diagram is proposed architecture, not current implementation. Current JOI only has voice-side streaming/evidence pieces; visual performer, AV scheduler, visual truth, and shared interaction clock all require separate future WPs.
