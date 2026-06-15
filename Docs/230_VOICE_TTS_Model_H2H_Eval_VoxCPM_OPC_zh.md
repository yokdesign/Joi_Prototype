# VOICE TTS Model H2H Eval: VoxCPM / VoxCPM2 vs OPC Deployed TTS

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/230_VOICE_TTS_Model_H2H_Eval_VoxCPM_OPC_zh.md` |
| Status / 状态 | Evaluation design · Research-only · Docs-only · No runtime test |
| WP | `WP-VOICE-TTS-MODEL-H2H-EVAL-VOXCPM-OPC-WORKER-B-01` |
| Baseline / 基线 | `48463f8 docs(voice): add first playable chunk precheck` |
| Date / 日期 | 2026-06-15（UTC+8） |
| Execution side / 执行端 | MacBook Pro Codex / Worker-B -> Remote SSH -> HIMO-KL-JOI |
| Repo / 仓库 | `/home/agent/Joi_Prototype_workerB_macbook_tts_h2h_voxcpm_opc` |
| Branch / 分支 | `worker/macbook/voice-tts-model-h2h-eval-voxcpm-opc-01` |
| Decision class / 决策类别 | NOT DEC · Evaluation design only · No provider or runtime authorization |
| Canonical source / 唯一工程真相源 | HIMO-KL-JOI `/home/agent/Joi_Prototype` |

## 1. Status / Scope

本文是一个 TTS model head-to-head evaluation design。它只定义如何比较 OpenBMB VoxCPM / VoxCPM2 与 JOI 当前 OPC deployed TTS baseline，不执行任何 TTS、不下载模型、不运行 browser voice smoke、不重启服务、不修改 JOI runtime code。

本 WP 不接受任何模型优劣结论。VoxCPM / VoxCPM2 的公开 README、model card、demo page 或 paper claim 只能作为待验证假设；是否优于 OPC baseline，必须等待 JOI-local same-text、same-or-comparable-hardware、same-reference-policy、repeated-run evidence。

本 WP 与当前 suspended / blocked 的 `WP-VOICE-LLM-TTS-STREAMING-VERTICAL-SLICE-PROTOTYPE-01` 完全分离。该 suspended WP 的 browser segment playback bug、dirty WIP、runtime smoke blocker 和服务状态不进入本评估设计，也不被本文件解释为模型性能证据。

## 2. Why this evaluation exists

JOI 需要的 TTS 不是普通朗读器。长期关系型 AI 需要短句能贴近、长句能稳定、中文自然、情绪柔软、身份一致，并且能在 provider evidence、playbackRecords、fallback governance 和 no-raw-audio export 边界内被验证。

当前 voice track 的主要延迟事实来自 Doc 226 / 227 / 228：慢点集中在 TTS artifact-after-completion 与 first playable audio 之前，而不是简单的 ASR final 或 browser playback start。因此任何候选模型都不能只看 README 的 RTF，也必须看 `textReadyToFirstPlayableMs`、first playable evidence、浏览器真实播放记录、fallback 行为和 JOI provider integration risk。

本评估存在的目的，是在不接入 runtime 的前提下，把未来 H2H benchmark 的文本集、指标、记录模板和验收边界先定清楚，避免因为 demo 听起来好而绕过 JOI 的证据治理。

## 3. Current JOI TTS baseline

当前 baseline 应定义为 JOI 当前 OPC deployed TTS route 实际服务的模型与参数，而不是文档中曾出现过的某个模型名。Worker-B 本环境没有执行 OPC 查询、没有读取 `.env`、没有跑 TTS，因此 exact OPC model / version / checkpoint / voice seed / sample rate / chunk policy 均标记为 `TO VERIFY`。

可引用的现有 JOI 事实是：Doc 226 记录了当前 CosyVoice artifact 路径的 TTS first-audio diagnostics，且 runtime smoke `debug-lu6vl7` 证明 final WAV artifact route 能产生 truthful playback records。但这不等于本 WP 已验证 OPC 当前部署模型的精确版本，也不等于 VoxCPM 或其他模型已经进入 JOI runtime。

Baseline 记录时必须填写：`engine`、`version`、`deployment`、`gpu`、`sample_rate`、`mode`、`streaming_mode`、`reference_audio`、`provider route`、`fallback route`。如果任何字段无法通过 Owner 授权的只读方式确认，必须写 `TO VERIFY`，不得猜测。

## 4. Candidate models

| Candidate / 候选 | Public claim / 公开 claim | Expected JOI relevance / 可能相关性 | Unknowns / 未知项 | Required evidence / 必要证据 |
| --- | --- | --- | --- | --- |
| OPC deployed TTS model | JOI 当前可用 baseline，真实 runtime 已能通过 artifact route 出声；exact model/version 在本 WP 中 `TO VERIFY`。 | 这是唯一已接入 JOI provider / playbackRecords / fallback / export governance 的比较基线。 | precise model、checkpoint、voice seed、sample rate、chunk behavior、OPC service status、first playable behavior。 | 同一文本集、同一或可比硬件、多轮重复、latency timeline、human score、failure log、no raw audio export audit。 |
| OpenBMB VoxCPM-0.5B | 官方 model card / demo page 声称 tokenizer-free TTS、context-aware expressive speech、zero-shot voice cloning、Chinese/English corpus、RTX 4090 上 RTF as low as 0.17、Apache-2.0。 | 可能适合中文关系表达、短句柔软度、上下文感知 prosody、低延迟实验。 | JOI reference audio policy、真实中文短句自然度、long text stability、markdown normalization、streaming API reality、OPC deployment cost、fallback integration。 | 在 JOI 文本集上跑 OPC baseline vs VoxCPM-0.5B，记录 first playable、RTF、quality score、工程风险、失败案例。 |
| OpenBMB VoxCPM2 | 官方 GitHub / HF / demo page 声称 2B parameters、30 languages、48kHz output、Voice Design、Controllable / Ultimate cloning、context-aware synthesis、RTX 4090 RTF around 0.30 或 Nano-vLLM 加速约 0.13、Apache-2.0。 | 可能适合 multilingual / dialect、voice design、关系型语气与更高采样率输出；也可能增加部署复杂度。 | 2B 模型在 OPC 的 cold start、VRAM、warm latency、streaming path、JOI provider wrapper effort、48kHz 到现有 playback/export path 的适配风险。 | 与 OPC baseline 同文本、同硬件或可比硬件、同 reference policy、重复运行；必须证明 `textReadyToFirstPlayableMs`、quality、fallback 与 export 全部可接受。 |

## 5. Public claims vs JOI-local evidence

| claim source | claimed capability | possible JOI relevance | evidence required before acceptance | risk of over-reading README claims |
| --- | --- | --- | --- | --- |
| OpenBMB / VoxCPM GitHub README | tokenizer-free diffusion autoregressive TTS，VoxCPM2 最新主版本支持 multilingual、voice design、controllable cloning、48kHz output。 | 可能提升表达力、音色设计与多语言鲁棒性。 | JOI 同文本集 H2H，人耳评分，latency evidence，provider integration proof。 | README claim 是项目能力，不代表 JOI 场景、JOI 声线或当前 OPC 硬件表现。 |
| Hugging Face `openbmb/VoxCPM-0.5B` | context-aware expressive speech、zero-shot voice cloning、RTF as low as 0.17 on RTX 4090、Apache-2.0。 | 可能成为轻量候选，适合先做低成本 spike。 | 在 JOI 短句、关系型表达、长文本、markdown normalization 上重复运行。 | RTF 不等于 first playable；zero-shot cloning 不等于 JOI voice identity acceptable。 |
| Hugging Face `openbmb/VoxCPM2` | 2B、30 languages、48kHz、context-aware synthesis、RTF around 0.30 standard / 0.13 Nano-vLLM、VRAM about 8GB、Apache-2.0。 | 可能提供更强表达和更好高采样率质量。 | OPC cold/warm latency、first playable、浏览器播放、fallback、license/deploy review。 | 更大模型可能更慢、更复杂；HF 参数不自动等于 JOI production fit。 |
| VoxCPM / VoxCPM2 demo pages | 展示 context-aware、emotional、dialect、cross-lingual 或 cloning examples。 | 可指导测试文本和听感维度。 | JOI-local audio samples、blind or at least structured human score、failure cases。 | Demo sample 是精选样本；不能替代同文本、同硬件、同 policy benchmark。 |

公开资料来源包括：`https://github.com/OpenBMB/VoxCPM`、`https://huggingface.co/openbmb/VoxCPM-0.5B`、`https://huggingface.co/openbmb/VoxCPM2`、`https://openbmb.github.io/VoxCPM-demopage/`、`https://openbmb.github.io/voxcpm2-demopage/`。这些来源只提供 public claim，不提供 JOI-local acceptance evidence。

## 6. Evaluation dimensions

| Dimension / 维度 | 评估问题 |
| --- | --- |
| latency | 是否真正缩短 `textReadyToFirstPlayableMs`，而不是只让离线 RTF 更低。 |
| expressive quality | 语气是否自然、有层次，而不是只清晰。 |
| relationship presence | 是否像 JOI 在陪 Owner 推进事情，而不是播报员朗读。 |
| emotional softness | 安抚句是否柔和、克制、不机械、不夸张。 |
| Chinese naturalness | 普通话、轻停顿、语气词、工程中文是否自然。 |
| short reply quality | 极短句是否能说得稳，不吞字、不突兀、不拖长。 |
| long reply stability | 长文本是否保持音色、节奏和完整性，不漂移、不重复、不崩坏。 |
| markdown / structured text robustness | 输入 markdown、列表、状态枚举时，是否能 speech-normalize，而不是逐符号朗读。 |
| streaming support reality | 是否真的能产出可播放 first chunk，并被浏览器 queue 消费，而不是 server 侧伪 streaming。 |
| provider integration risk | 是否需要改 provider interface、schema、endpoint、runtime contract 或 frozen path。 |
| fallback compatibility | 失败时是否能退回当前 text/audio fallback，不破坏 turn closure。 |
| evidence export compatibility | 是否能进入现有 provider / playbackRecords / latency export 证据链，且不导出 raw audio。 |
| license / deployment risk | license、模型来源、OPC 部署、依赖、VRAM、冷启动是否可接受。 |

## 7. Latency metrics

| Metric | Definition / 定义 | Why it matters / 为什么重要 |
| --- | --- | --- |
| `textReadyToTtsRequestMs` | assistant text ready 到 TTS request 发起。 | 衡量 orchestration handoff，不归咎模型本身。 |
| `ttsRequestToFirstChunkMs` | TTS request 到第一段音频 chunk 生成完成或可读取。 | 衡量模型首段生成能力，但还不是可播放。 |
| `firstChunkToFirstPlayableMs` | 第一 chunk 生成后，到浏览器或 playback queue 证明 first playable。 | 区分 server synthesis 和 client playback reality。 |
| `textReadyToFirstPlayableMs` | assistant text ready 到第一段真实可播放音频。 | JOI 应优先优化的 Owner 体感首音频指标。 |
| `ttsTotalSynthesisMs` | TTS request 到全部音频生成完成。 | 衡量完整回复总成本，影响长句和 fallback。 |
| `RTF` | synthesis time / audio duration。 | 有用但不足；离线 RTF 不能替代 first playable。 |
| `firstPlayableBeforeFinalArtifactReady` | boolean，第一段可播放是否早于最终 artifact ready。 | 验证是否真正突破 artifact-after-completion 架构。 |

JOI 优先级应是 `textReadyToFirstPlayableMs`，不是单独的 RTF。一个模型即使 RTF 很低，只要 provider wrapper、artifact route、browser queue 或 fallback 让 Owner 仍要等 final artifact，体验上仍不合格。

## 8. Quality scoring metrics

所有 quality score 使用 1 到 5 分，5 代表最适合 JOI，1 代表不可接受。负向维度 `uncanny_or_mechanical_feeling` 也按“5 = 几乎没有机械/诡异感，1 = 明显机械/诡异”记录。

| Metric | 1 | 3 | 5 |
| --- | --- | --- | --- |
| `naturalness_cn` | 中文明显生硬或错读 | 基本自然但有机器腔 | 自然、稳定、像中文口语 |
| `short_reply_quality` | 极短句突兀、吞字或拖长 | 可用但不贴近 | 短、稳、轻、像 JOI 在场 |
| `emotional_softness` | 过度戏剧化或冷硬 | 情绪可辨但不细腻 | 柔软克制，有安抚感 |
| `relationship_presence` | 像泛用播报 | 偶尔有陪伴感 | 明确像在和 Owner 一起判断事情 |
| `prosody_control` | 停顿、重音失控 | 大体可控 | 停顿、轻重音与内容贴合 |
| `voice_identity_consistency` | 音色漂移明显 | 可接受但不稳 | 多轮身份稳定 |
| `long_text_stability` | 长文本重复、跳字、崩坏 | 长文本可用但偶有问题 | 长文本完整、节奏稳定 |
| `markdown_structured_text_robustness` | 逐符号朗读 markdown | 能读但不总是规范化 | 能转成适合说出口的版本 |
| `fatigue_over_multiple_turns` | 多轮后明显疲劳、刺耳或不想继续听 | 可持续但有疲劳感 | 多轮仍舒适 |
| `uncanny_or_mechanical_feeling` | 明显机械或诡异 | 偶有机器感 | 几乎无机械/诡异感 |

## 9. Engineering scoring metrics

所有 engineering score 使用 1 到 5 分，5 代表更适合 JOI 工程落地，1 代表高风险或高成本。资源类指标按“越低风险越高分”记录，例如 `vram_usage=5` 表示在目标硬件上余量充足。

| Metric | 1 | 3 | 5 |
| --- | --- | --- | --- |
| `install_complexity` | 依赖复杂、容易污染环境 | 可控但需 runbook | 简单、可隔离、可复现 |
| `model_size` | 过大，影响分发/缓存 | 可接受 | 小或管理成本低 |
| `vram_usage` | 超出或逼近目标 GPU | 可运行但余量小 | 余量充足 |
| `cold_start_time` | 冷启动不可接受 | 可接受但慢 | 快且稳定 |
| `warm_inference_latency` | warm path 仍慢 | 中等 | 稳定低延迟 |
| `streaming_support_reality` | 只有 README claim | server chunk 可见但未播放 | first playable 被 playbackRecords 证明 |
| `provider_integration_risk` | 需要改接口/schema/frozen path | wrapper 可行但复杂 | 复用现有接口即可 |
| `evidence_export_compatibility` | 无法进入现有证据链 | 需少量 adapter | 与现有 timeline/playback/fallback 兼容 |
| `fallback_compatibility` | 失败会破坏 turn closure | 有 fallback 但不完整 | 失败路径治理清晰 |
| `operational_stability` | 易 crash / leak / 卡死 | 偶发风险 | 长时间稳定 |
| `license_risk` | license / model provenance 不清 | license 清楚但部署条款需复核 | license 与部署政策清楚且可接受 |

## 10. JOI-specific test text set

### A. 极短安抚句

- 嗯，我在。
- 别急，慢慢说。
- 我听到了。
- 你先不用撑着。
- 我陪你把这件事理清楚。

### B. 关系型表达

V，我知道你现在不是想听一个标准答案。你更在意的是，这件事到底是不是值得继续推进，以及它会不会把我们前面已经搭好的东西打乱。我们先别急着动代码，先把判断边界定清楚。

### C. 工程状态汇报

当前结论是 partial pass。服务端已经生成 segment WAV，但浏览器端还没有证明 segment-level playback queue 被真实消费。所以这个 WP 不能验收，也不能 push。

### D. Markdown / 结构化文本输入

```markdown
## 当前状态

* streamingVoiceEnabled=false
* segmentPlaybackRecords=0
* 不要 commit
* 不要 push

结论：SUSPENDED / BLOCKED BY OWNER ENVIRONMENT
```

Expected speech-normalized version:

当前状态是：streaming voice 没有启用，segment playback records 仍然是零。结论是：这个工作包仍然暂停，并且被 Owner 当前环境阻塞。不要提交，也不要推送。

### E. 长文本稳定性

我先把这件事拆开看。第一，当前模型是否快，不等于 JOI 是否能更早开口。第二，服务端能生成音频，不等于浏览器已经开始播放。第三，如果我们要换模型，不能绕过 provider evidence、playbackRecords 和 fallback 机制。否则即使 demo 听起来很好，也不能进入主线。

## 11. Result recording template

```yaml
model:
engine:
version:
deployment:
gpu:
sample_rate:
mode:
streaming_mode:
reference_audio:
text_case_id:

latency:
  text_ready_to_tts_request_ms:
  tts_request_to_first_chunk_ms:
  first_chunk_to_first_playable_ms:
  text_ready_to_first_playable_ms:
  tts_total_synthesis_ms:
  rtf:
  first_playable_before_final_artifact_ready:

quality_score_1_to_5:
  naturalness_cn:
  short_reply_quality:
  emotional_softness:
  relationship_presence:
  prosody_control:
  voice_identity_consistency:
  long_text_stability:
  markdown_structured_text_robustness:
  fatigue_over_multiple_turns:
  uncanny_or_mechanical_feeling:

engineering_score_1_to_5:
  install_complexity:
  model_size:
  vram_usage:
  cold_start_time:
  warm_inference_latency:
  streaming_support_reality:
  provider_integration_risk:
  evidence_export_compatibility:
  fallback_compatibility:
  operational_stability:
  license_risk:

failure_case:
  occurred:
  category:
  recoverable:
  fallback_used:
  raw_audio_exported: false

notes:
```

## 12. Acceptance criteria

在说 VoxCPM 或 VoxCPM2 优于 OPC baseline 前，至少需要满足以下证据：

- 使用同一套 test text，至少覆盖 A 到 E 五组。
- 使用同一硬件，或记录清楚可比硬件差异；不能把不同 GPU / 不同服务路径直接当公平 H2H。
- 使用相同或明确定义的 reference audio policy；如果 VoxCPM 使用 reference audio，而 OPC baseline 使用固定 voice seed，必须单独标注。
- 每个 case 重复运行多次，记录中位数、异常值和失败样本。
- 记录 `textReadyToFirstPlayableMs`、`ttsRequestToFirstChunkMs`、`firstChunkToFirstPlayableMs`、`ttsTotalSynthesisMs` 和 RTF。
- 至少有结构化 human quality scoring，不只写主观“好听”。
- 失败案例必须记录，包括 crash、超时、空音频、错读、吞字、重复、音色漂移、fallback。
- 不导出 raw prompt / secret / memory dump / raw audio / PCM / base64 / WAV blob。
- evidence 必须兼容 JOI provider / playbackRecords / fallback governance；否则只能称为离线 demo，不得称为 JOI-ready。

## 13. Non-goals

- 本 WP 不替换 CosyVoice / OPC TTS。
- 本 WP 不实现 VoxCPM provider。
- 本 WP 不修改 runtime contract。
- 本 WP 不修改 schema、endpoint、provider interface 或 frozen path。
- 本 WP 不解决当前 browser segment playback bug。
- 本 WP 不接受 streaming vertical slice。
- 本 WP 不运行 voice smoke。
- 本 WP 不下载模型、不调用 TTS inference、不生成音频、不访问 OPC container、不重启服务。
- 本 WP 不读取、不 stage、不修改、不删除 Walla WEM untracked report。
- 本 WP 不编辑 Google Drive mirror。

## 14. Separation from suspended streaming WP

当前 Win11 main 曾有 suspended / blocked streaming vertical-slice WIP，阻塞原因是 Owner 当前环境不适合 voice runtime smoke。该 WIP 的核心问题是 browser segment playback queue 是否真实消费 segment-level audio，以及 playback evidence 是否能闭环。

本 H2H eval design 不得把上述 browser segment playback bug 误读为模型性能。server-side fast synthesis 只能证明服务器生成快，不证明 Owner 听到第一段音频更早；只有 `firstChunkToFirstPlayableMs`、`textReadyToFirstPlayableMs`、playbackRecords 和 no-raw-audio export 同时成立，才可讨论 first playable 改善。

因此，本文件只准备评价标准和记录模板。当前 suspended WP 仍需未来 quiet-environment smoke 或独立 Owner 授权，不由本 WP 恢复、不由本 WP 验收、不由本 WP 合并。

## 15. Recommended next WP

未来若 Owner 授权，可以二选一启动：

- `WP-VOICE-TTS-MODEL-H2H-EVAL-RUN-OPC-VOXCPM-01`：按本文设计运行真正 H2H benchmark，先确认 OPC baseline，再比较 VoxCPM-0.5B / VoxCPM2。
- `WP-VOICE-TTS-VOXCPM-PROVIDER-SPIKE-01`：只在明确允许的 spike branch 中验证 provider wrapper 可行性，若触碰 schema、endpoint、provider interface、runtime contract 或 frozen path，必须 HARD STOP 转 DEC。

这两个都是 future tasks，均需要 Owner 显式授权。本 Doc 230 不预授权任何实现、部署、下载、OPC 操作、browser smoke 或 main merge。
