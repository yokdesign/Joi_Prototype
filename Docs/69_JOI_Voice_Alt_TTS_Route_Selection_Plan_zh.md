# 69_JOI_Voice_Alt_TTS_Route_Selection_Plan_zh

> 本文是 `WP-VOICE-OPC-06A-ALT-TTS-ROUTE-SELECTION-PLAN` 的 research-only / docs-only 路线选择计划。它在 CosyVoice built-in speaker inventory 被关闭后，为 JOI 下一阶段中文 TTS baseline 重新选择候选路线。

> This document is the research-only / docs-only route-selection plan for `WP-VOICE-OPC-06A-ALT-TTS-ROUTE-SELECTION-PLAN`. After closing the CosyVoice built-in speaker inventory, it re-selects candidate routes for the next JOI Chinese TTS baseline.

## 1. 文档状态 / Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Status | Operational · Route Selection Plan · Non-frozen |
| WP | `WP-VOICE-OPC-06A-ALT-TTS-ROUTE-SELECTION-PLAN` |
| Baseline | `5c1d87c` (`docs(voice): close CosyVoice built-in speaker baseline candidates`) |
| Date | 2026-06-01 |
| Execution side | Win11 / Codex → HIMO-KL-JOI |
| Repo | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | research-only · docs-only plan · NOT DEC · NOT model download authorization · NOT generation authorization · NOT provider/API authorization · NOT runtime authorization |
| Canonical source | HIMO-KL-JOI canonical repo; Doc 68 closes current CosyVoice built-in speaker inventory |
| Frozen impact | none |
| Does NOT change | runtime, source code, tests, public assets, model files, audio files, OPC files, vendor configuration |

本文只做路线选择与候选排序。它不下载模型，不连接 OPC，不运行 inference，不生成音频，不调用任何 vendor API，不使用 vendor key，不上传 JOI 文本/音频/项目私有内容，也不做 runtime integration。

This document only performs route selection and candidate ranking. It does not download models, connect to OPC, run inference, generate audio, call any vendor API, use vendor keys, upload JOI text/audio/private project content, or perform runtime integration.

## 2. 当前前提 / Current Premise

Doc 68 已经关闭当前 CosyVoice-300M-SFT built-in speaker inventory：`中文女` 被 Owner 听感淘汰，`粤语女` 不作为 fallback probe，当前 inventory 没有 JOI baseline speaker candidate。

Doc 68 closed the current CosyVoice-300M-SFT built-in speaker inventory: `中文女` was rejected by Owner listening evaluation, `粤语女` is not a fallback probe, and the current inventory has no JOI baseline speaker candidate.

JOI baseline voice 目标仍是普通话中文女性，风格应 gentle / soft / presence-first，避免播音腔、客服腔、机械腔、性感化、夸张表演和越界亲密感。

The JOI baseline voice target remains a Mandarin Chinese female voice with gentle / soft / presence-first delivery, avoiding announcer tone, customer-service tone, machine-like tone, sexualization, exaggerated acting, and boundary-crossing intimacy.

## 3. 路线结论 / Route Conclusion

推荐下一阶段不要只继续本地开源模型。短期应先引入云端/API provider 做受控听感 benchmark，同时保留本地开源路线作为 license / privacy / latency / offline fallback 的并行研究线。

The next stage should not stay exclusively on local open-source models. The short-term recommendation is to introduce controlled cloud/API provider listening benchmarks first, while keeping local open-source routes as a parallel research track for license, privacy, latency, and offline fallback.

理由是：JOI 当前瓶颈不是“能否生成中文 wav”，而是“是否存在符合 JOI 的柔和、自然、情绪克制、presence-first 的 baseline voice”。云端/API provider 更适合快速做 no-reference / default-speaker 听感对照；本地 open-source model 更适合后续 OPC 私有验证和长期自托管，但大多数高表现路线要么 license 不够清晰，要么依赖 prompt/reference voice，容易触发 voice governance。

The reason is that the current JOI bottleneck is not whether a Chinese wav can be generated, but whether a soft, natural, emotionally restrained, presence-first baseline voice exists. Cloud/API providers are better for rapid no-reference / default-speaker listening benchmarks. Local open-source models are better for later OPC private validation and long-term self-hosting, but many high-performing routes either have unclear/limited licenses or depend on prompt/reference voice, which triggers voice governance.

## 4. 短期推荐排序 / Short-term Ranking

| Rank | Candidate | Route | Short-term role | Why |
| --- | --- | --- | --- | --- |
| 1 | Azure Neural TTS | Cloud/API | Primary benchmark candidate | 中文女声 inventory 和 SSML / style / rate control 相对成熟；支持 no-reference 系统音色；适合慢速、温柔、empathetic / gentle / calm probe。 |
| 2 | MiniMax Speech / Hailuo route | Cloud/API | Chinese-emotion benchmark candidate | 中文语境和情绪 TTS 方向强；适合和 Azure/OpenAI 做听感对照；需单独确认 API policy、数据位置、商业条款。 |
| 3 | Alibaba Model Studio Qwen-TTS / CosyVoice API | Cloud/API | China-local streaming benchmark candidate | 提供系统音色、流式输入输出、语速/音高/音量/指令控制；但 clone/design route 必须隔离。 |
| 4 | OpenAI TTS / Realtime voice route | Cloud/API | Realtime architecture benchmark candidate | no-reference built-in voices、streaming/realtime integration path 清晰；但官方说明 TTS voices 目前偏英文优化，中文 baseline 需听感验证。 |
| 5 | ElevenLabs | Cloud/API | Expressive / micro-response benchmark candidate | 情绪、pacing、streaming 和大量 voice library 强；中文支持存在，但 voice library / clone / design 的治理风险较高。 |
| 6 | MeloTTS | Local/open-source | Local no-reference sanity candidate | MIT license 清晰、支持中文、可本地验证；表达力可能不足以成为 JOI baseline，但适合做低风险 local floor。 |
| 7 | ChatTTS | Local/open-source | Local expressive research candidate | 对话式 prosody、笑声/停顿控制适合 micro-response 探索；但 code AGPLv3+、model CC BY-NC 4.0，不适合短期 commercial/runtime baseline。 |
| 8 | Fish Speech | Local/open-source | High-quality local research candidate | 中文能力和 streaming 性能信号强；但 research license 与 voice/reference workflow 需要治理前置，不适合直接 baseline。 |
| 9 | IndexTTS2 | Local/open-source | Emotional/reference-route research candidate | 中文、情绪、时长控制方向强；但 zero-shot timbre/style prompt route 会触发 reference governance。 |
| 10 | GPT-SoVITS / F5-TTS / E2-TTS / OpenVoice | Local/open-source | Governance-gated future candidate | 声音相似度/clone/zero-shot 路线强，但通常需要 reference audio 或 few-shot/fine-tune，短期不适合作为 JOI baseline。 |

## 5. 评分矩阵 / Evaluation Matrix

分数 1-5：5 表示更符合 JOI 当前阶段。`Governance Risk` 分数越高表示风险越低；`Implementation Complexity` 分数越高表示越容易落地。

Scores are 1-5: 5 means better fit for the current JOI stage. Higher `Governance Risk` means lower risk; higher `Implementation Complexity` means easier landing.

| Candidate | Chinese Naturalness | Softness Potential | Emotional Fit | Presence Fit | No-reference Safety | Local Runtime Feasibility | Streaming Potential | Micro-response Fit | License Clarity | Governance Risk | Implementation Complexity |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Azure Neural TTS | 5 | 5 | 5 | 4 | 5 | 1 | 4 | 4 | 4 | 4 | 4 |
| MiniMax Speech / Hailuo | 5 | 4 | 5 | 4 | 4 | 1 | 5 | 5 | 3 | 3 | 3 |
| Alibaba Qwen-TTS / CosyVoice API | 5 | 4 | 5 | 4 | 4 | 1 | 5 | 4 | 3 | 3 | 3 |
| OpenAI TTS / Realtime | 3 | 4 | 4 | 4 | 5 | 1 | 5 | 5 | 4 | 4 | 4 |
| ElevenLabs | 4 | 5 | 5 | 4 | 4 | 1 | 5 | 5 | 3 | 3 | 3 |
| Google Cloud TTS | 4 | 4 | 3 | 4 | 5 | 1 | 4 | 4 | 4 | 4 | 4 |
| Tencent Cloud TTS | 4 | 3 | 3 | 3 | 5 | 1 | 4 | 3 | 3 | 4 | 4 |
| MeloTTS | 3 | 3 | 2 | 3 | 5 | 5 | 2 | 3 | 5 | 5 | 4 |
| ChatTTS | 4 | 3 | 4 | 4 | 4 | 5 | 3 | 5 | 2 | 2 | 3 |
| Fish Speech | 5 | 4 | 4 | 4 | 2 | 5 | 5 | 4 | 2 | 2 | 2 |
| IndexTTS2 | 5 | 4 | 5 | 4 | 2 | 5 | 3 | 4 | 2 | 2 | 2 |
| GPT-SoVITS | 4 | 4 | 3 | 3 | 1 | 5 | 3 | 3 | 4 | 1 | 2 |
| F5-TTS / E2-TTS | 4 | 4 | 3 | 4 | 1 | 5 | 3 | 4 | 2 | 1 | 2 |
| OpenVoice | 4 | 4 | 4 | 3 | 1 | 5 | 2 | 3 | 5 | 1 | 2 |

## 6. Must-answer Checklist

| Question | Answer |
| --- | --- |
| 1. 本地开源还是云端/API benchmark？ | 先云端/API 做听感 benchmark，同时本地开源并行研究。短期需要快速找到 JOI baseline 声音上限；本地路线留作 OPC 私有化验证。 |
| 2. 谁支持中文自然、柔和、情绪感、慢速表达？ | Azure、MiniMax、Alibaba、ElevenLabs、Google Chirp/WaveNet、Fish、IndexTTS2 最值得看；MeloTTS 可做低风险下限；OpenAI 需中文听感验证。 |
| 3. 谁支持 no-reference / default speaker？ | Azure、OpenAI、Google、Tencent、Alibaba system voices、MiniMax preset/system voices、ElevenLabs library/system voices、MeloTTS、ChatTTS。 |
| 4. 谁需要 reference audio / prompt voice？ | GPT-SoVITS、F5-TTS/E2-TTS、OpenVoice、IndexTTS2 timbre/style prompt、Fish Speech reference/clone flows、ElevenLabs clone/design、Alibaba clone/design、Azure personal/custom voice。 |
| 5. 谁适合 micro-response assets？ | ElevenLabs、OpenAI TTS、Azure、MiniMax、Alibaba、ChatTTS；本地后续可看 Fish/IndexTTS2，但 reference governance 未开前只能研究。 |
| 6. 谁适合 realtime / streaming？ | OpenAI Realtime、ElevenLabs Flash/WebSocket、Alibaba WebSocket、MiniMax streaming、Google Chirp 3 text streaming、Azure SDK streaming、Fish Speech SGLang route。 |
| 7. 谁 license 更清晰？ | Cloud provider 的 API terms 通常比开源权重更清晰但需合规/数据条款审查；本地中 MeloTTS/OpenVoice code MIT 清晰，GPT-SoVITS code MIT 清晰；ChatTTS model CC BY-NC、F5-TTS model CC-BY-NC、Fish research license、IndexTTS commercial contact/unclear更保守。 |
| 8. 谁能在 OPC 4×4090 本地验证？ | MeloTTS、ChatTTS、Fish Speech、IndexTTS2、GPT-SoVITS、F5-TTS/E2-TTS、OpenVoice 理论上可本地验证；本 WP 不连接 OPC、不下载模型、不运行。 |
| 9. 谁适合短期 JOI Voice baseline candidate？ | Azure Neural TTS、MiniMax、Alibaba Qwen-TTS/CosyVoice API、OpenAI TTS、ElevenLabs、Google TTS；本地短期只有 MeloTTS/ChatTTS 可做 no-reference sanity，不建议直接 baseline。 |
| 10. 是否需要新建 Voice Identity Governance WP？ | 需要。任何 reference audio、prompt voice、clone、voice design、speaker adaptation、fine-tune、personal/custom voice、voice library adoption 都应先进入独立 governance WP。 |

## 7. Candidate Notes

### 7.1 Azure Neural TTS

Azure 是短期 JOI benchmark 的首选之一，因为它有成熟中文 neural voice inventory、SSML、speaking style、style degree、role、rate/pitch/volume 控制，并且 no-reference 系统音色路线清楚。它适合测试 `gentle`、`calm`、`empathetic`、`assistant`、慢速等组合。

Azure is one of the strongest short-term JOI benchmark candidates because it has mature Chinese neural voices, SSML, speaking style, style degree, role, and rate/pitch/volume controls, while keeping a clear no-reference system-voice route. It is suitable for probing gentle, calm, empathetic, assistant-like, and slow delivery combinations.

风险是 provider terms、区域、数据处理和中文 voice 风格必须在 vendor benchmark WP 中单独确认。custom/personal voice 路线不属于本计划授权范围。

The risks are provider terms, region, data processing, and actual Chinese voice fit, all of which must be checked in a separate vendor benchmark WP. Custom/personal voice routes are not authorized by this plan.

### 7.2 MiniMax Speech / Hailuo

MiniMax 适合作为中文情绪 TTS benchmark 候选。公开资料显示其 speech route 面向多语言、中文和 streaming TTS；它对 JOI 的价值在于中文语境、情绪表达和短句 micro-response assets。

MiniMax is suitable as a Chinese emotional TTS benchmark candidate. Public materials indicate a speech route for multilingual, Chinese, and streaming TTS. Its JOI value is Chinese-language context, emotional delivery, and short micro-response assets.

风险是 license/API terms、数据位置、voice source、clone/design 功能边界需要单独核查。任何 voice clone 或 text-to-voice / voice design 都应在 governance WP 之后才可进入。

Risks include API terms, data location, voice source, and clone/design boundaries. Any voice clone or text-to-voice / voice design route must wait for a governance WP.

### 7.3 Alibaba Model Studio Qwen-TTS / CosyVoice API

Alibaba Model Studio 的 Qwen-TTS / CosyVoice API 路线适合中文、流式和系统音色 benchmark。公开文档描述 WebSocket real-time synthesis、streaming input/output、speech rate/pitch/volume/bitrate control，以及 instruction-based control。

The Alibaba Model Studio Qwen-TTS / CosyVoice API route is suitable for Chinese, streaming, and system-voice benchmarks. Public docs describe WebSocket real-time synthesis, streaming input/output, speech rate/pitch/volume/bitrate control, and instruction-based control.

风险是它同时提供 clone/design 等高治理风险能力，必须在 benchmark WP 中强制只使用 system/default voice，不使用 reference audio、voice clone、voice design 或 prompt voice。

The risk is that it also provides clone/design capabilities. Any benchmark WP must force system/default voices only and must not use reference audio, voice clone, voice design, or prompt voice.

### 7.4 OpenAI TTS / Realtime

OpenAI TTS / Realtime route 的优势是 built-in voices、streaming audio、Realtime API architecture 和未来 runtime integration path 清楚。它适合做 realtime architecture benchmark 和 micro-response latency benchmark。

The OpenAI TTS / Realtime route has clear built-in voices, streaming audio, Realtime API architecture, and future runtime integration path. It is suitable for realtime architecture and micro-response latency benchmarks.

主要风险是官方文档说明 TTS voices 目前偏 English-optimized，所以中文自然度、柔和度和 JOI presence fit 必须由 Owner 听感验证。

The main risk is that official docs state the TTS voices are currently English-optimized, so Chinese naturalness, softness, and JOI presence fit must be verified by Owner listening.

### 7.5 ElevenLabs

ElevenLabs 适合 expressive micro-response assets 和情绪 benchmark。公开文档描述 multilingual TTS、streaming、voice library、voice design、instant/professional voice cloning、Flash low-latency route。

ElevenLabs is suitable for expressive micro-response assets and emotional benchmarks. Public docs describe multilingual TTS, streaming, a voice library, voice design, instant/professional voice cloning, and a low-latency Flash route.

治理风险也高：voice library 来源、clone/design、商业使用、zero-retention 条件、中文口音匹配都需要单独审查。短期只可考虑 no-reference library/system voice benchmark。

Its governance risk is also high: voice-library provenance, clone/design, commercial use, zero-retention conditions, and Chinese accent fit need separate review. Short-term use should be limited to no-reference library/system voice benchmarks.

### 7.6 Google Cloud TTS

Google Cloud TTS 可作为稳定 baseline 对照。它有 Mandarin Chinese voices、Chirp 3 HD、WaveNet/Standard/Neural routes，且公开文档标注部分 voice type 支持 streaming。

Google Cloud TTS can serve as a stable baseline comparison. It has Mandarin Chinese voices, Chirp 3 HD, WaveNet/Standard/Neural routes, and public docs indicate streaming support for some voice types.

主要不足是情绪控制和 presence-first 调教可能不如 Azure / MiniMax / ElevenLabs 直接。

The main limitation is that emotional control and presence-first tuning may be less direct than Azure, MiniMax, or ElevenLabs.

### 7.7 Tencent Cloud TTS

Tencent Cloud TTS 可作为中文商业云 TTS 对照，支持中文、语速等常规控制，并有实时合成 WebSocket 文档。它更像稳定工程候选，而不是最有 JOI 情绪上限的候选。

Tencent Cloud TTS can be a Chinese commercial-cloud TTS comparison candidate, with Chinese support, speech-rate controls, and real-time WebSocket docs. It is more of a stable engineering candidate than a highest-ceiling JOI emotional candidate.

### 7.8 MeloTTS

MeloTTS 是本地 no-reference sanity candidate。它支持中文、中英混合，MIT license 清晰，且可以本地验证。它适合验证 OPC 本地基线下限、micro-response 简短 assets 和 license 清晰路线。

MeloTTS is a local no-reference sanity candidate. It supports Chinese and mixed Chinese/English, has a clear MIT license, and can be verified locally. It is suitable for a local floor, short micro-response assets, and a license-clear route.

主要不足是表达力、柔和度和 JOI presence fit 可能不足，不建议直接作为最终 baseline。

The likely limitation is expressiveness, softness, and JOI presence fit, so it should not be treated as the final baseline without listening evidence.

### 7.9 ChatTTS

ChatTTS 对话式 prosody、停顿、笑声和 interjection 控制对 JOI micro-response 有研究价值，也支持中文/英文。它支持随机 speaker embedding，因此不是严格 reference-audio route。

ChatTTS has research value for JOI micro-response because of dialogue prosody, pauses, laughter, and interjection control, and it supports Chinese/English. It supports random speaker embeddings, so it is not strictly a reference-audio route.

但 license 是短期阻塞：code AGPLv3+，model CC BY-NC 4.0，公开 README 也限定 released model educational/research use。它不应作为商业/runtime baseline。

The license is a short-term blocker: code is AGPLv3+, model is CC BY-NC 4.0, and the public README limits the released model to educational/research use. It should not be a commercial/runtime baseline.

### 7.10 Fish Speech

Fish Speech 中文能力、quality benchmark 和 streaming 性能信号强，适合 OPC 4×4090 的未来本地研究候选。

Fish Speech has strong Chinese capability, quality benchmark signals, and streaming performance signals, making it a future local research candidate for OPC 4×4090.

但它使用 Fish Audio Research License，且高质量 voice workflow 可能涉及 reference/clone 或 server route；需要 license + voice-governance 前置。

But it uses the Fish Audio Research License, and high-quality voice workflows may involve reference/clone or server routes; license review and voice governance must come first.

### 7.11 IndexTTS2

IndexTTS2 对中文、情绪表达、duration control 和 zero-shot TTS 很有吸引力。它适合未来研究“中文柔和情绪 + 慢速表达”的上限。

IndexTTS2 is attractive for Chinese, emotional expression, duration control, and zero-shot TTS. It is suitable for future research on the ceiling of soft Chinese emotional and slow delivery.

但其 timbre prompt / style prompt 路线触发 reference governance；公开 README 还提示 commercial usage / cooperation contact，短期不适合直接 baseline。

However, its timbre prompt / style prompt route triggers reference governance, and the public README points commercial usage/cooperation to contact. It is not suitable as a direct short-term baseline.

### 7.12 GPT-SoVITS, F5-TTS / E2-TTS, OpenVoice

这些路线在声音相似度、few-shot / zero-shot、voice conversion 或 clone 上有价值，但都不是 JOI 短期 no-reference baseline 的理想入口。

These routes are valuable for speaker similarity, few-shot / zero-shot, voice conversion, or cloning, but they are not ideal entry points for JOI's short-term no-reference baseline.

GPT-SoVITS 明确需要 5 秒 vocal sample 或 1 分钟训练数据；F5-TTS/E2-TTS 常规路线依赖 reference audio；OpenVoice 明确是 instant voice cloning / tone color cloning。它们应进入 Voice Identity Governance WP 之后再评估。

GPT-SoVITS explicitly uses a 5-second vocal sample or one minute of training data; F5-TTS/E2-TTS commonly rely on reference audio; OpenVoice is explicitly instant voice cloning / tone-color cloning. They should wait until after a Voice Identity Governance WP.

## 8. No-reference vs Reference Governance

短期允许进入 benchmark 计划的只有 no-reference / default speaker / system voice / public library voice routes，并且必须使用 synthetic benchmark text，不使用 JOI 私有内容。

Only no-reference / default speaker / system voice / public library voice routes should enter the short-term benchmark plan, and only with synthetic benchmark text, not JOI private content.

以下路线触发 voice governance：reference audio、prompt voice、speaker embedding from real audio、clone、voice design、personal voice、custom voice、speaker adaptation、fine-tune、user voice、actor voice、celebrity-like voice、任何不可追溯 voice library adoption。

The following routes trigger voice governance: reference audio, prompt voice, speaker embedding from real audio, clone, voice design, personal voice, custom voice, speaker adaptation, fine-tune, user voice, actor voice, celebrity-like voice, and any voice-library adoption with unclear provenance.

## 9. Proposed Next Work Packages

1. `WP-VOICE-API-BENCHMARK-GOVERNANCE-01`：定义云端/API 听感 benchmark 的 synthetic corpus、provider allowlist、no-upload/private-content rules、retention rules、key handling、MTRS 记录格式和 Owner 听感 rubric。

2. `WP-VOICE-IDENTITY-GOVERNANCE-01`：治理 reference audio、prompt voice、clone、voice design、personal/custom voice、voice library provenance、commercial usage、consent、IP、record retention、输出归属和禁止事项。

3. `WP-VOICE-API-BENCHMARK-IMPLEMENT-01`：在 Owner 提供 key 且 governance closed 后，仅用 synthetic text 调用 2-4 个 provider 生成短句 benchmark assets；不上传 JOI 私有内容。

4. `WP-VOICE-LOCAL-NOREF-SANITY-PLAN-01`：只规划 MeloTTS / ChatTTS / possibly MOSS-TTS-Nano 等 no-reference 本地路线；不下载模型、不连接 OPC，直到 Owner 独立授权。

5. `WP-VOICE-LOCAL-GOVERNED-REFERENCE-ROUTES-PLAN-01`：在 Voice Identity Governance 关闭后，再评估 Fish Speech / IndexTTS2 / F5-TTS / GPT-SoVITS / OpenVoice reference routes。

## 10. Redlines Confirmed

| Redline | Confirmation |
| --- | --- |
| No OPC execution | yes |
| No OPC connection | yes |
| No model download | yes |
| No inference | yes |
| No audio generation | yes |
| No API call | yes |
| No vendor key | yes |
| No upload of JOI text/audio/private content | yes |
| No real voice | yes |
| No reference audio | yes |
| No `prompt_wav` | yes |
| No runtime integration | yes |
| No `src/**`, `public/**`, `tests/**` modification | yes |
| No frozen Docs 00-26 modification | yes |
| No `DECISION_LOG.md` modification | yes |
| No Google Drive mirror edit | yes |
| Walla WEM untouched | yes |
| No roadshow signal | yes |

## 11. Public Research Sources

本文只使用公开网页进行元数据研究，没有登录、下载、调用 API、上传文本或生成音频。

This document only used public webpages for metadata research. No login, download, API call, text upload, or audio generation occurred.

- ChatTTS GitHub: https://github.com/2noise/ChatTTS
- Fish Speech GitHub: https://github.com/fishaudio/fish-speech
- GPT-SoVITS GitHub: https://github.com/RVC-Boss/GPT-SoVITS
- F5-TTS GitHub: https://github.com/SWivid/F5-TTS
- MeloTTS GitHub: https://github.com/myshell-ai/MeloTTS
- OpenVoice GitHub: https://github.com/myshell-ai/OpenVoice
- IndexTTS GitHub: https://github.com/index-tts/index-tts
- OpenAI TTS docs: https://developers.openai.com/api/docs/guides/text-to-speech
- OpenAI Realtime docs: https://developers.openai.com/api/docs/guides/realtime
- Azure Speech SSML voice docs: https://learn.microsoft.com/en-us/azure/ai-services/speech-service/speech-synthesis-markup-voice
- Google Cloud TTS voice docs: https://docs.cloud.google.com/text-to-speech/docs/list-voices-and-types
- ElevenLabs TTS docs: https://elevenlabs.io/docs/overview/capabilities/text-to-speech
- ElevenLabs TTS API docs: https://elevenlabs.io/docs/api-reference/text-to-speech/convert
- Alibaba Model Studio real-time speech synthesis docs: https://www.alibabacloud.com/help/en/model-studio/qwen-tts-realtime
- Alibaba Model Studio CosyVoice TTS docs: https://www.alibabacloud.com/help/en/model-studio/text-to-speech
- Tencent Cloud TTS overview: https://www.tencentcloud.com/products/tts?lang=en

## 12. Non-claims

本文不是 vendor selection，不是 license approval，不是 commercial-use approval，不是 data-processing approval，不是 voice identity approval，不是 public demo approval，也不是 runtime integration approval。

This document is not vendor selection, license approval, commercial-use approval, data-processing approval, voice identity approval, public demo approval, or runtime integration approval.

本文不恢复 CosyVoice `中文女` 候选资格，不把 `粤语女` 作为 fallback，不授权 CosyVoice2 prompt/reference route，不授权任何 clone/design/fine-tune/adaptation。

This document does not restore CosyVoice `中文女` candidacy, does not treat `粤语女` as a fallback, does not authorize the CosyVoice2 prompt/reference route, and does not authorize any clone/design/fine-tune/adaptation.
