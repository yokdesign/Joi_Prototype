# Doc 73 — JOI Voice API Benchmark Provider Shortlist / JOI 语音 API Benchmark Provider 候选清单

| 字段 / Field | 值 / Value |
| --- | --- |
| 状态 / Status | Provider Shortlist / Non-frozen |
| WP | `WP-VOICE-API-BENCHMARK-02-PROVIDER-SHORTLIST` |
| 执行端 / Execution side | Win11 / Codex -> HIMO-KL-JOI |
| Repo baseline | `75093e4` |
| 日期 / Date | 2026-06-01 |
| Decision class | docs-only / research-only / NOT API authorization / NOT runtime authorization |

## 1. 目的 / Purpose

本文件用于筛选 JOI Voice API Benchmark 的第一批 cloud/API TTS provider 候选，并把它们按 Doc71 的 provider classes、no-reference safety、中文自然度、情绪表达潜力、micro-response 适配度、future streaming 可能性与治理风险进行归类。

This document shortlists the first cloud/API TTS provider candidates for the JOI Voice API Benchmark and classifies them by the Doc71 provider classes, no-reference safety, Mandarin naturalness, emotional-expression potential, micro-response fit, future streaming potential, and governance risk.

本文件只做公开官方资料研究和治理分类，不授权任何 API 调用、vendor key 使用、文本上传、音频生成、runtime 接入、roadshow 使用或商业使用。

This document performs public official-document research and governance classification only. It authorizes no API call, vendor-key use, text upload, audio generation, runtime integration, roadshow use, or commercial use.

## 2. 上游文档 / Upstream Documents

本文件继承以下上游文件，并把它们的 safe text、voice identity、API benchmark governance 与 no-reference route 边界作为本 shortlist 的硬前提。

This document inherits the upstream files below and treats their safe-text, voice-identity, API-benchmark governance, and no-reference route boundaries as hard prerequisites for this shortlist.

- `Docs/69_JOI_Voice_Alt_TTS_Route_Selection_Plan_zh.md`
- `Docs/70_JOI_Voice_Identity_Governance_zh.md`
- `Docs/71_JOI_Voice_API_Benchmark_Governance_zh.md`
- `Docs/72_JOI_Voice_API_Benchmark_Safe_Text_Set_zh.md`

当前前提是：CosyVoice built-in speaker inventory 已关闭，`中文女` rejected，`粤语女` not fallback probe，当前 CosyVoice-300M-SFT built-in inventory 无有效 JOI baseline speaker candidate。短期路线转向 cloud/API listening benchmark，但只允许 safe text、default/preset voice、no-reference route。

The current premise is that the CosyVoice built-in speaker inventory is closed: `中文女` is rejected, `粤语女` is not a fallback probe, and the current CosyVoice-300M-SFT built-in inventory has no valid JOI baseline speaker candidate. The short-term route turns to a cloud/API listening benchmark, but only with safe text, default/preset voices, and no-reference routes.

## 3. Provider 分类 / Provider Classes

本文件沿用 Doc71 的 provider classes。分类只描述候选路线在未来 benchmark 中的治理位置，不把任何 provider 自动提升为可调用、可商用、可 roadshow 或可 runtime 接入的选择。

This document reuses the provider classes from Doc71. The classification only describes each route's governance position for a future benchmark; it does not automatically promote any provider into a callable, commercial, roadshow, or runtime-integrated choice.

| Class | 含义 / Meaning | 当前策略 / Current policy |
| --- | --- | --- |
| A | 中文：文本输入、默认声音。<br>English: Text-only default voice. | 中文：若 terms 与 storage 可记录，可作为候选。<br>English: Allowed candidate if terms and storage are recordable. |
| B | 中文：文本输入、情绪或风格声音。<br>English: Text-only emotional/style voice. | 中文：仅在不使用 custom / clone / reference route 时可作为候选。<br>English: Allowed candidate only if no custom, clone, or reference route is used. |
| C | 中文：streaming / realtime voice。<br>English: Streaming or realtime voice. | 中文：可作为未来 latency/runtime research 候选；runtime 仍 blocked。<br>English: Candidate for future latency/runtime research; runtime remains blocked. |
| D | 中文：custom voice / clone。<br>English: Custom voice or clone. | 中文：deferred；需要 Voice Identity Governance，且很可能需要 DEC。<br>English: Deferred; requires Voice Identity Governance and likely a DEC. |
| E | 中文：reference audio provider。<br>English: Reference-audio provider. | 中文：first benchmark 中 deferred / blocked。<br>English: Deferred or blocked for the first benchmark. |
| F | 中文：terms 不清或 governance 不适配。<br>English: Unclear terms or unsuitable governance. | 中文：blocked until clarified。<br>English: Blocked until clarified. |

## 4. 候选 Provider 评审 / Candidate Provider Reviews

本节只记录公开官方资料中可被后续 WP 复核的 provider facts。所有 benchmark stance 与 governance notes 都是 future execution gate，不是执行授权。

This section records only provider facts that can be rechecked from public official sources by a future WP. Every benchmark stance and governance note is a future execution gate, not execution authorization.

### 4.1 OpenAI TTS / Realtime

#### 官方来源 / Official sources

- https://platform.openai.com/docs/guides/text-to-speech
- https://platform.openai.com/docs/guides/realtime
- https://platform.openai.com/docs/guides/your-data
- https://openai.com/api/pricing/

#### 分类 / Classification

OpenAI built-in text-only TTS 与 Realtime voices 归为 Class A / B / C；custom voice route 归为 Class D/E，并在本 benchmark 中 deferred。

OpenAI built-in text-only TTS and Realtime voices are classified as Class A / B / C; the custom voice route is Class D/E and deferred in this benchmark.

#### 公开文档摘要 / Public-doc Summary

公开文档显示，OpenAI Speech API 提供 built-in voices、多语言 speech output、realtime audio streaming，以及针对 emotion、range、intonation、speed、tone、whispering 等 speech-control instructions 的能力。公开文档也提到可由短 sample audio 创建 custom voices；该路径不允许进入本 benchmark。

Public docs describe the OpenAI Speech API as providing built-in voices, multilingual speech output, realtime audio streaming, and speech-control instructions for emotion, range, intonation, speed, tone, and whispering. The docs also describe custom voices created from short sample audio; that path is not allowed in this benchmark.

#### Benchmark 立场 / Benchmark Stance

OpenAI 可进入 first internal benchmark，但只能使用 built-in voices。它适合作为 architecture 与 micro-response latency 的低复杂度候选；中文自然度必须由 Owner listening 验证，因为现有文档说明 voices optimized for English。

OpenAI may enter the first internal benchmark, but only with built-in voices. It is a low-complexity candidate for architecture and micro-response latency; Mandarin naturalness must be proven by Owner listening because current docs state that voices are optimized for English.

#### 治理说明 / Governance Notes

实际 generation 需要 safe text upload 与 API key。custom voice、reference audio 与 final JOI voice claim 均不允许。Data controls 页面说明 API data 默认不用于 training unless opted in，但 endpoint-specific retention 与 data residency 必须在执行前记录。

Actual generation requires safe text upload and an API key. Custom voice, reference audio, and final JOI voice claims are not allowed. The data controls page states that API data is not used for training unless opted in, but endpoint-specific retention and data residency must be recorded before execution.

### 4.2 ElevenLabs

#### 官方来源 / Official sources

- https://elevenlabs.io/docs/overview/capabilities/text-to-speech
- https://elevenlabs.io/docs/api-reference/text-to-speech/convert
- https://elevenlabs.io/docs/api-reference/text-to-speech/stream
- https://elevenlabs.io/docs/eleven-creative/voices/voice-library
- https://elevenlabs.io/docs/eleven-creative/voices/voice-cloning
- https://elevenlabs.io/pricing

#### 分类 / Classification

ElevenLabs stock / library text-to-speech 归为 Class B / C；voice cloning、professional voice cloning、instant voice cloning 与 voice design 归为 Class D/E，并在本 benchmark 中 deferred。

ElevenLabs stock or library text-to-speech is classified as Class B / C; voice cloning, professional voice cloning, instant voice cloning, and voice design are Class D/E and deferred in this benchmark.

#### 公开文档摘要 / Public-doc Summary

公开文档描述 multilingual TTS、nuanced intonation、pacing、emotional awareness、voice settings、streaming、low-latency Flash models、voice library、voice design 与 cloning routes。API docs 暴露按 `voice_id` 的 text-to-speech、request-level voice settings、output formats，以及 enterprise-only zero-retention mode through `enable_logging=false`。

Public docs describe multilingual TTS, nuanced intonation, pacing, emotional awareness, voice settings, streaming, low-latency Flash models, the voice library, voice design, and cloning routes. API docs expose text-to-speech by `voice_id`, request-level voice settings, output formats, and enterprise-only zero-retention mode through `enable_logging=false`.

#### Benchmark 立场 / Benchmark Stance

ElevenLabs 仅在使用 stock / provider / library voices 且不上传 reference audio 时可进入 first benchmark。它是强 micro-response candidate，因为 emotional / prosody behavior 是其核心产品能力。

ElevenLabs may enter the first benchmark only with stock, provider, or library voices that do not require uploaded reference audio. It is a strong micro-response candidate because emotional and prosody behavior is a core product feature.

#### 治理说明 / Governance Notes

clone / design routes 在 first benchmark 中 blocked。voice library provenance、commercial/public use 权利、API key、safe text upload、plan-specific retention 与 commercial-use terms 必须在执行前记录。

Clone and design routes are blocked in the first benchmark. Voice library provenance, commercial/public-use rights, API key use, safe text upload, plan-specific retention, and commercial-use terms must be recorded before execution.

### 4.3 Azure Neural TTS

#### 官方来源 / Official sources

- https://learn.microsoft.com/en-us/azure/ai-services/speech-service/speech-synthesis-markup-voice
- https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=tts
- https://azure.microsoft.com/en-gb/pricing/details/speech/

#### 分类 / Classification

Azure prebuilt neural voices 与 SSML/style routes 归为 Class A / B / C；custom neural voice 与 personal voice 归为 Class D/E，并在本 benchmark 中 deferred。

Azure prebuilt neural voices and SSML/style routes are classified as Class A / B / C; custom neural voice and personal voice are Class D/E and deferred in this benchmark.

#### 公开文档摘要 / Public-doc Summary

Azure Speech SSML 可指定 voice、language、style、role、emphasis、speaking rate、pitch、volume 与 silence。公开文档列出 assistant、calm、empathetic、friendly、gentle、sad、whispering 等 neural styles 或 scenario styles；pricing docs 区分 prebuilt neural voices、custom voice 与 personal voice。

Azure Speech SSML can specify voice, language, style, role, emphasis, speaking rate, pitch, volume, and silence. Public docs list neural or scenario styles such as assistant, calm, empathetic, friendly, gentle, sad, and whispering; pricing docs distinguish prebuilt neural voices from custom voice and personal voice.

#### Benchmark 立场 / Benchmark Stance

Azure 是 first internal listening benchmark 的 primary candidate。它在中文支持、prebuilt voices、SSML / prosody controls、gentle / empathy / calm style controls 与 enterprise documentation clarity 上组合最强。

Azure is a primary candidate for the first internal listening benchmark. It has the strongest combination of Mandarin support, prebuilt voices, SSML/prosody controls, gentle/empathy/calm style controls, and enterprise documentation clarity.

#### 治理说明 / Governance Notes

Azure 需要 API key 与 safe text upload。generated output 只有在 terms / account policy 允许时才能本地保存。personal voice 与 custom voice routes 在本 benchmark 中 blocked。

Azure requires an API key and safe text upload. Generated output may be stored locally only if the terms and account policy allow it. Personal voice and custom voice routes are blocked in this benchmark.

### 4.4 Google Cloud Text-to-Speech

#### 官方来源 / Official sources

- https://cloud.google.com/text-to-speech/docs/list-voices-and-types
- https://cloud.google.com/text-to-speech/docs/create-audio-text
- https://cloud.google.com/text-to-speech/docs/ssml
- https://cloud.google.com/text-to-speech/pricing

#### 分类 / Classification

Google Standard、WaveNet、Neural2 与 Chirp voices 归为 Class A / C；custom voice routes 在本 benchmark 中 deferred。

Google Standard, WaveNet, Neural2, and Chirp voices are classified as Class A / C; custom voice routes are deferred in this benchmark.

#### 公开文档摘要 / Public-doc Summary

Google 列出 Mandarin Chinese `cmn-CN` voices，包括 Chirp 3 HD、Standard 与 WaveNet voices。voice-type docs 指出 Chirp 3 HD 适合 conversational agents 并支持 text streaming，而 Standard / WaveNet / Neural2 support SSML。pricing docs 列出 Chirp 3 HD、WaveNet、Standard、Neural2 等 voice classes 的 character-based pricing。

Google lists Mandarin Chinese `cmn-CN` voices including Chirp 3 HD, Standard, and WaveNet voices. Voice-type docs indicate that Chirp 3 HD is suitable for conversational agents and supports text streaming, while Standard, WaveNet, and Neural2 support SSML. Pricing docs list character-based prices for Chirp 3 HD, WaveNet, Standard, Neural2, and related voice classes.

#### Benchmark 立场 / Benchmark Stance

Google 可作为 stable baseline comparison。它适合 Mandarin naturalness 与 provider-cost baseline，但 emotional / style control 与 JOI 目标的直接贴合度低于 Azure、ElevenLabs、MiniMax 或 Alibaba。

Google may serve as a stable baseline comparison. It is useful for Mandarin naturalness and provider-cost baseline work, but its emotional/style control appears less directly JOI-oriented than Azure, ElevenLabs, MiniMax, or Alibaba.

#### 治理说明 / Governance Notes

Google 需要 API key / billing 与 safe text upload。custom voice 不属于本 benchmark。Chirp 3 HD 具备强 streaming potential，但 documented regionalization / data-residency caveats 必须在 runtime 使用前记录。

Google requires API key/billing and safe text upload. Custom voice is not part of this benchmark. Chirp 3 HD has strong streaming potential, but documented regionalization/data-residency caveats must be recorded before runtime use.

### 4.5 MiniMax Speech

#### 官方来源 / Official sources

- https://platform.minimax.io/docs/api-reference/api-overview
- https://www.minimax-speech.com/

#### 分类 / Classification

MiniMax 若官方文档确认 exact text-only preset/default voice route，可归为 Class B / C；voice cloning route 归为 Class D/E，并在本 benchmark 中 deferred。

MiniMax can be classified as Class B / C if official docs confirm the exact text-only preset/default voice route; the voice cloning route is Class D/E and deferred in this benchmark.

#### 公开文档摘要 / Public-doc Summary

MiniMax public pages 描述 speech capabilities、40+ languages、Mandarin support、streaming time-to-first-byte claims、per-sentence emotion/style prompts、voice agents、on-prem options 与 voice cloning。API docs 提供 speech/API capabilities 的 official documentation index。

MiniMax public pages describe speech capabilities, 40+ languages, Mandarin support, streaming time-to-first-byte claims, per-sentence emotion/style prompts, voice agents, on-prem options, and voice cloning. The API docs provide an official documentation index for speech/API capabilities.

#### Benchmark 立场 / Benchmark Stance

MiniMax 是 high-potential Chinese emotional TTS candidate，但只有在 Owner 确认 exact API doc page、voice id route、pricing、region、data retention 与 no-reference preset voice availability 后，才能进入 first benchmark。

MiniMax is a high-potential Chinese emotional TTS candidate, but it should enter the first benchmark only after the Owner confirms the exact API doc page, voice id route, pricing, region, data retention, and no-reference preset voice availability.

#### 治理说明 / Governance Notes

MiniMax 需要 API key 与 safe text upload。clone / custom / reference paths blocked。terms / privacy 与 generated-output storage rights 必须在执行前明确记录。

MiniMax requires an API key and safe text upload. Clone, custom, and reference paths are blocked. Terms/privacy and generated-output storage rights must be explicitly recorded before execution.

### 4.6 BytePlus / Volcengine Seed Speech TTS

#### 官方来源 / Official sources

- https://docs.byteplus.com/en/docs/byteplusvoice/texttospeechv2
- https://docs.byteplus.com/id/docs/byteplusvoice/TTS_Billing

#### 分类 / Classification

BytePlus / Volcengine TTS 2.0 text-only routes 归为 Class B / C；Voice Replication 归为 Class D/E，并在本 benchmark 中 deferred。

BytePlus / Volcengine TTS 2.0 text-only routes are classified as Class B / C; Voice Replication is Class D/E and deferred in this benchmark.

#### 公开文档摘要 / Public-doc Summary

BytePlus Seed Speech docs 列出 TTS 2.0、bi-directional streaming WebSocket、unidirectional streaming HTTP、voice list、billing 与独立 Voice Replication sections。公开 TTS 2.0 docs 描述 text prompts 控制 emotion、tone、speech rate 与 pitch。

BytePlus Seed Speech docs list TTS 2.0, bi-directional streaming WebSocket, unidirectional streaming HTTP, voice list, billing, and separate Voice Replication sections. Public TTS 2.0 docs describe text prompts controlling emotion, tone, speech rate, and pitch.

#### Benchmark 立场 / Benchmark Stance

BytePlus / Volcengine 是 strong Chinese / emotion candidate，但 first benchmark 应只使用 standard TTS voices 与 safe text。它也是 good future realtime candidate，因为官方文档暴露 WebSocket / streaming routes。

BytePlus / Volcengine is a strong Chinese/emotion candidate, but the first benchmark should use only standard TTS voices and safe text. It is also a good future realtime candidate because official docs expose WebSocket/streaming routes.

#### 治理说明 / Governance Notes

Voice Replication blocked。terms、region、data retention、account boundary 与 generated-audio local storage rights 需要 Owner review。

Voice Replication is blocked. Terms, region, data retention, account boundary, and generated-audio local storage rights need Owner review.

### 4.7 Alibaba Cloud Model Studio / Qwen-TTS / CosyVoice API

#### 官方来源 / Official sources

- https://www.alibabacloud.com/help/en/model-studio/text-to-speech
- https://www.alibabacloud.com/help/en/model-studio/qwen-tts-realtime
- https://www.alibabacloud.com/help/en/model-studio/model-pricing

#### 分类 / Classification

Alibaba Qwen-TTS / Qwen-TTS-Realtime text-only routes 归为 Class B / C；voice cloning、voice enrollment 与 voice design variants 归为 Class D/E，并在本 benchmark 中 deferred。

Alibaba Qwen-TTS / Qwen-TTS-Realtime text-only routes are classified as Class B / C; voice cloning, voice enrollment, and voice design variants are Class D/E and deferred in this benchmark.

#### 公开文档摘要 / Public-doc Summary

Alibaba Model Studio documents text-to-speech 与 realtime speech synthesis routes。pricing docs 列出 Qwen3-TTS、Qwen-TTS 与 Qwen-TTS-Realtime pricing，并包含 international 与 Chinese Mainland deployment notes。pricing page 也区分 voice cloning / enrollment routes；这些必须保持 out of scope。

Alibaba Model Studio documents text-to-speech and realtime speech synthesis routes. Pricing docs list Qwen3-TTS, Qwen-TTS, and Qwen-TTS-Realtime pricing, including international and Chinese Mainland deployment notes. The pricing page also distinguishes voice cloning/enrollment routes, which must remain out of scope.

#### Benchmark 立场 / Benchmark Stance

如果 Owner 希望加入 China-local cloud comparison，Alibaba 是 primary Chinese benchmark candidate。它适合 Mandarin naturalness、emotion / style 与 realtime direction。

Alibaba is a primary Chinese benchmark candidate if the Owner wants a China-local cloud comparison. It is a good fit for Mandarin naturalness, emotion/style, and the realtime direction.

#### 治理说明 / Governance Notes

Alibaba 需要 API key 与 safe text upload。region 与 data storage 会随 deployment mode 不同而变化，必须记录。voice clone、voice enrollment、custom voice 与 reference routes blocked。

Alibaba requires an API key and safe text upload. Region and data storage differ by deployment mode and must be recorded. Voice clone, voice enrollment, custom voice, and reference routes are blocked.

### 4.8 Tencent Cloud TTS

#### 官方来源 / Official sources

- https://www.tencentcloud.com/products/tts
- https://www.tencentcloud.com/document/product/1154/48916?lang=en

#### 分类 / Classification

Tencent Cloud text-only TTS 与 realtime synthesis 归为 Class A / C；enterprise custom voices 在本 benchmark 中 deferred。

Tencent Cloud text-only TTS and realtime synthesis are classified as Class A / C; enterprise custom voices are deferred in this benchmark.

#### 公开文档摘要 / Public-doc Summary

Tencent Cloud TTS supports Chinese、English 与 Chinese-English，提供多个 male / female voices、SSML、volume adjustment、speech-rate adjustment 与 realtime text-to-speech API docs。

Tencent Cloud TTS supports Chinese, English, and Chinese-English, with multiple male/female voices, SSML, volume adjustment, speech-rate adjustment, and realtime text-to-speech API docs.

#### Benchmark 立场 / Benchmark Stance

Tencent 可作为 stable Chinese cloud baseline。它的 emotional fit 可能低于 Azure / ElevenLabs / MiniMax / Alibaba，但对 Mandarin 与 implementation comparison 有价值。

Tencent may serve as a stable Chinese cloud baseline. Its emotional fit is likely lower than Azure, ElevenLabs, MiniMax, or Alibaba, but it remains useful for Mandarin and implementation comparison.

#### 治理说明 / Governance Notes

Tencent 需要 API key 与 safe text upload。public product page 提到 enterprise voice customization；该路线 out of scope。terms、privacy、cost 与 storage rights 需要执行前记录。

Tencent requires an API key and safe text upload. The public product page mentions enterprise voice customization; that route is out of scope. Terms, privacy, cost, and storage rights need to be recorded before execution.

## 5. 评估矩阵 / Evaluation Matrix

评分为 1-5，分数越高越适合 JOI 当前阶段。`Governance Risk` 使用反向评分：5 表示风险更低；`Implementation Complexity` 也使用反向评分：5 表示更容易落地。

Scores are 1-5, where higher is better for JOI's current stage. `Governance Risk` is scored inversely: 5 means lower risk. `Implementation Complexity` is also scored inversely: 5 means easier implementation.

| Provider | 中文自然度 / Chinese Naturalness | 柔和潜力 / Softness Potential | 情绪适配 / Emotional Fit | Presence 适配 / Presence Fit | No-reference 安全 / No-reference Safety | Text-only benchmark 安全 / Text-only Benchmark Safety | Streaming 潜力 / Streaming Potential | Micro-response 适配 / Micro-response Fit | License / Terms 清晰度 / License-Terms Clarity | Privacy 信心 / Privacy Confidence | Governance Risk | Implementation Complexity |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Azure Neural TTS | 5 | 5 | 5 | 4 | 5 | 5 | 4 | 4 | 4 | 4 | 4 | 4 |
| OpenAI TTS / Realtime | 3 | 4 | 4 | 4 | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 4 |
| Alibaba Qwen-TTS / Realtime | 5 | 4 | 5 | 4 | 4 | 4 | 5 | 4 | 4 | 3 | 3 | 3 |
| ElevenLabs | 4 | 5 | 5 | 4 | 4 | 4 | 5 | 5 | 3 | 3 | 3 | 3 |
| MiniMax Speech | 5 | 5 | 5 | 4 | 4 | 4 | 5 | 5 | 3 | 3 | 3 | 3 |
| BytePlus / Volcengine Seed Speech | 5 | 4 | 4 | 4 | 4 | 4 | 5 | 4 | 3 | 3 | 3 | 3 |
| Google Cloud TTS | 4 | 3 | 3 | 3 | 5 | 5 | 4 | 3 | 4 | 4 | 4 | 4 |
| Tencent Cloud TTS | 4 | 3 | 3 | 3 | 5 | 4 | 4 | 3 | 3 | 3 | 4 | 4 |

## 6. 首轮内部听感 Benchmark 候选 / First Internal Listening Benchmark Candidates

推荐 first shortlist 为 4 个 providers。若执行 WP 需要更窄边界，可先只跑 Azure + OpenAI；Owner 也可以在偏向中国中文情绪能力时，将 MiniMax 或 BytePlus 换入 top four。

The recommended first shortlist contains four providers. If the execution WP needs a narrower boundary, it may run only Azure + OpenAI first. The Owner may also swap MiniMax or BytePlus into the top four if Chinese emotional capability from China-oriented providers is prioritized.

| 排名 / Rank | Provider | 入选原因 / Why enter first benchmark | 允许路线 / Allowed route | 硬停条件 / Hard stops |
| ---: | --- | --- | --- | --- |
| 1 | Azure Neural TTS | 中文：中文支持、SSML / style / prosody control、gentle / calm / empathetic benchmark 的文档组合最强。<br>English: Best documented combination for Chinese support, SSML/style/prosody control, and gentle/calm/empathetic benchmarking. | 中文：prebuilt neural voice only；safe text v1；no custom voice。<br>English: Prebuilt neural voice only; safe text v1; no custom voice. | 中文：personal/custom voice、real/reference audio 或 unapproved storage terms 任一出现即停。<br>English: Stop on any personal/custom voice, real/reference audio, or unapproved storage terms. |
| 2 | OpenAI TTS | 中文：built-in voice route 简单，speech-control instructions 清晰，并贴近 micro-response / realtime architecture。<br>English: Simple built-in voice route, clear speech-control instructions, and strong micro-response/realtime adjacency. | 中文：built-in voices only；`gpt-4o-mini-tts` 或 current approved TTS model；safe text v1。<br>English: Built-in voices only; `gpt-4o-mini-tts` or the currently approved TTS model; safe text v1. | 中文：custom voice、sample audio、private text 或 runtime connection 任一出现即停。<br>English: Stop on custom voice, sample audio, private text, or runtime connection. |
| 3 | Alibaba Qwen-TTS / Realtime | 中文：中文路线强，具备 realtime option 与当前 pricing table，适合 China-local comparison。<br>English: Strong Chinese route, realtime option, clear current pricing table, and China-local comparison value. | 中文：system/default TTS voice only；no voice enrollment / cloning。<br>English: System/default TTS voice only; no voice enrollment or cloning. | 中文：voice clone/enrollment/design、unclear region/data storage 或 unapproved key/cost 任一出现即停。<br>English: Stop on voice clone/enrollment/design, unclear region/data storage, or unapproved key/cost. |
| 4 | ElevenLabs | 中文：emotional / prosody potential 与 micro-response fit 强。<br>English: Strong emotional/prosody potential and micro-response fit. | 中文：stock/library voice only；no clone/design/reference audio。<br>English: Stock/library voice only; no clone/design/reference audio. | 中文：voice cloning、voice design、unclear voice provenance 或 unclear retention/rights 任一出现即停。<br>English: Stop on voice cloning, voice design, unclear voice provenance, or unclear retention/rights. |

## 7. Micro-response Benchmark 候选 / Micro-response Benchmark Candidates

以下候选适合未来生成 `我在` / `嗯` / `慢慢说` / `不用急` 风格的 micro-response samples，但仍必须等待单独 execution WP 授权。

The candidates below are suitable for future `我在` / `嗯` / `慢慢说` / `不用急` style micro-response samples, but they still require a separate execution WP before any generation.

- ElevenLabs stock/library voice：中文：短句 expressive potential 最强，但 governance 必须避开 clone/design。 / English: strongest expressive short-utterance potential, but governance must avoid clone/design.
- OpenAI built-in TTS voice：中文：操作复杂度低，并贴近 realtime route。 / English: low operational complexity and strong realtime adjacency.
- Azure Neural TTS：中文：style / prosody control 强，是稳定 Mandarin candidate。 / English: strong style/prosody control and a stable Mandarin candidate.
- MiniMax Speech：中文：可能具备强中文情绪短句能力，但需确认 exact route。 / English: likely strong Chinese emotional short-form capability, pending exact-route confirmation.
- Alibaba Qwen-TTS：中文：Mandarin 与 realtime fit 强，但需确认 voice-id route。 / English: strong Mandarin and realtime fit, pending voice-id route confirmation.

## 8. 未来 Realtime / Runtime 候选 / Future Realtime and Runtime Candidates

以下 candidates 只用于 future realtime / runtime research；本文件不授权 runtime integration。

The candidates below are only for future realtime/runtime research. This document does not authorize runtime integration.

| Provider | 未来 realtime 原因 / Future realtime reason | 当前限制 / Current limit |
| --- | --- | --- |
| OpenAI Realtime | 中文：native realtime voice architecture 与 built-in voices。<br>English: Native realtime voice architecture and built-in voices. | 中文：runtime integration 需要 DEC 与 privacy/cost review。<br>English: Runtime integration requires a DEC and privacy/cost review. |
| ElevenLabs | 中文：streaming 与 low-latency Flash models。<br>English: Streaming and low-latency Flash models. | 中文：voice library、retention、provenance 必须治理。<br>English: Voice library, retention, and provenance must be governed. |
| Alibaba Qwen-TTS-Realtime | 中文：documented realtime TTS pricing 与 routes。<br>English: Documented realtime TTS pricing and routes. | 中文：region、data-storage、account boundary 必须记录。<br>English: Region, data-storage, and account boundary must be recorded. |
| BytePlus / Volcengine | 中文：official WebSocket / streaming TTS docs。<br>English: Official WebSocket/streaming TTS docs. | 中文：terms/privacy 与 voice replication separation required。<br>English: Terms/privacy and voice-replication separation are required. |
| MiniMax Speech | 中文：publicly advertised sub-200ms streaming TTFB 与 voice-agent use。<br>English: Publicly advertised sub-200ms streaming TTFB and voice-agent use. | 中文：exact official API route 与 terms 必须确认。<br>English: Exact official API route and terms must be confirmed. |
| Azure Neural TTS | 中文：mature SDK/service ecosystem 与 SSML controls。<br>English: Mature SDK/service ecosystem and SSML controls. | 中文：runtime provider contract 与 latency profile 仍需 benchmark。<br>English: Runtime provider contract and latency profile still need benchmark. |
| Google Chirp 3 HD | 中文：text streaming support 与 Mandarin voices。<br>English: Text streaming support and Mandarin voices. | 中文：Chirp regionalization / data-residency caveat 必须复核。<br>English: Chirp regionalization/data-residency caveat must be reviewed. |
| Tencent Cloud TTS | 中文：realtime TTS API docs 与 Mandarin support。<br>English: Realtime TTS API docs and Mandarin support. | 中文：emotional fit 可能较低；terms/cost review required。<br>English: Emotional fit may be lower; terms/cost review is required. |

## 9. 治理重型 Deferred 候选 / Governance-heavy Deferred Candidates

以下 candidates 并非按 provider name 永久拒绝；它们只有在 exact route 被降级为 text-only default/preset voice 时，才可能进入 first benchmark。

The candidates below are not permanently rejected by provider name; they may enter the first benchmark only if the exact route is reduced to a text-only default/preset voice route.

- OpenAI custom voice：中文：需要 sample audio 与 consent；Class D/E。 / English: requires sample audio and consent; Class D/E.
- ElevenLabs instant / professional voice cloning 与 voice design：中文：Class D/E。 / English: Class D/E.
- Azure custom neural voice / personal voice：中文：Class D/E。 / English: Class D/E.
- Google Instant Custom Voice / custom voice routes：中文：Class D/E。 / English: Class D/E.
- Alibaba Qwen voice cloning / voice enrollment / voice design variants：中文：Class D/E。 / English: Class D/E.
- BytePlus / Volcengine Voice Replication：中文：Class D/E。 / English: Class D/E.
- Tencent enterprise custom voice / celebrity-like quick synthesis examples：中文：Class D/E。 / English: Class D/E.
- 任何质量依赖 uploaded reference audio、prompt voice、speaker embedding 或 real human voice 的 provider route：中文：Class E，first benchmark blocked。 / English: any provider route whose acceptable quality depends on uploaded reference audio, prompt voice, speaker embedding, or real human voice is Class E and blocked for the first benchmark.

## 10. 当前 Benchmark blocked 路线 / Blocked Candidates

以下 blocked 条件适用于 routes 与 governance conditions，不表示某个 provider name 被永久 blocked。

The blocked conditions below apply to routes and governance conditions; they do not mean that any provider name is permanently blocked.

- 中文：任何必须使用 real/reference audio 才能产生可接受 output 的 provider route。 / English: any provider route requiring real/reference audio to produce acceptable output.
- 中文：任何必须使用 custom voice、clone、voice design、speaker adaptation 或 fine-tune 的 provider route。 / English: any provider route requiring custom voice, clone, voice design, speaker adaptation, or fine-tuning.
- 中文：任何 terms、privacy、data retention 或 generated-output rights 无法从 official source 或 account terms 记录的 provider route。 / English: any provider route whose terms, privacy, data retention, or generated-output rights cannot be recorded from official sources or account terms.
- 中文：任何不能支持 Mandarin Chinese 的 route。 / English: any route that cannot support Mandarin Chinese.
- 中文：任何需要上传 private JOI text、real user dialogue、relationship-private content、real audio、`prompt_wav` 或 project secrets 的 route。 / English: any route requiring private JOI text, real user dialogue, relationship-private content, real audio, `prompt_wav`, or project secrets.
- 中文：任何会在没有 later DEC 的情况下被呈现为 roadshow / runtime / commercial 的 route。 / English: any route that would be presented as roadshow, runtime, or commercial without a later DEC.

## 11. 推荐决策规则 / Recommended Decision Rule

首轮 benchmark 优先选择 text-only default/preset voice、Chinese support、slow/speed/style controls、clear source docs、recordable pricing、no-reference safety 与 low implementation complexity。

The first benchmark should prioritize text-only default/preset voice, Chinese support, slow/speed/style controls, clear source docs, recordable pricing, no-reference safety, and low implementation complexity.

首轮不选择 custom voice、clone、reference audio、voice enrollment、voice design、unclear terms、non-Chinese routes，或需要 private content 的 provider flows。

The first benchmark should not select custom voice, clone, reference audio, voice enrollment, voice design, unclear terms, non-Chinese routes, or provider flows that require private content.

## 12. 后续 WP / Proposed Next WP

推荐下一步是 `WP-VOICE-API-BENCHMARK-02B-OWNER-PROVIDER-SELECTION`。该 WP 只让 Owner 从 shortlist 中选择 2-4 个 providers、确认 max spend / cost boundary、authorized API key / account source、default/preset/no-reference exact voice/model route，以及 Doc72 safe text subset。

The recommended next step is `WP-VOICE-API-BENCHMARK-02B-OWNER-PROVIDER-SELECTION`. That WP only lets the Owner choose 2-4 providers from the shortlist and confirm the max spend/cost boundary, authorized API key/account source, exact default/preset/no-reference voice/model route, and Doc72 safe text subset.

即使进入 Owner selection WP，仍不得 API call、不得 vendor key use、不得 audio generation、不得 text/audio upload。实际执行仍需要后续 `WP-VOICE-API-BENCHMARK-03-FIRST-INTERNAL-SMOKE-APPROVAL` 准备 runbook、Git 外 output directory、benchmark record template 与 final HARD STOP checklist。

Even after the Owner selection WP, there must still be no API call, no vendor-key use, no audio generation, and no text/audio upload. Actual execution still requires a later `WP-VOICE-API-BENCHMARK-03-FIRST-INTERNAL-SMOKE-APPROVAL` to prepare the runbook, output directory outside Git, benchmark record template, and final HARD STOP checklist.

## 13. 验收标准 / Acceptance Criteria

本 WP 完成条件如下；这些条件只证明 shortlist 文档完整，不授权执行。

This WP is complete under the criteria below; these criteria prove only that the shortlist document is complete, not that execution is authorized.

- 中文：每个 provider 都有 official source URLs。 / English: every provider has official source URLs.
- 中文：每个 provider 都有 Doc71 provider class。 / English: every provider has a Doc71 provider class.
- 中文：每个 provider 都覆盖 requested dimensions 的 scores。 / English: every provider has scores across the requested dimensions.
- 中文：first benchmark shortlist 限制在 manageable 2-4 provider set。 / English: the first benchmark shortlist is limited to a manageable 2-4 provider set.
- 中文：micro-response、future realtime、deferred 与 blocked categories 均明确。 / English: micro-response, future realtime, deferred, and blocked categories are explicit.
- 中文：no API call occurred。 / English: no API call occurred.
- 中文：no vendor key was used。 / English: no vendor key was used.
- 中文：no text/audio was uploaded。 / English: no text/audio was uploaded.
- 中文：no audio was generated。 / English: no audio was generated.
- 中文：no OPC execution occurred。 / English: no OPC execution occurred.
- 中文：no runtime integration or roadshow signal occurred。 / English: no runtime integration or roadshow signal occurred.

## 14. 红线确认 / Redlines Confirmed

本 WP 的红线确认如下。所有 confirmation 都表示“本 docs-only shortlist 未执行该动作”，不表示未来执行 WP 自动获得授权。

The redline confirmations below mean that this docs-only shortlist did not perform the action; they do not automatically authorize any future execution WP.

| 红线 / Redline | 确认 / Confirmation |
| --- | --- |
| No OPC execution | yes |
| No model download | yes |
| No inference | yes |
| No audio generation | yes |
| No API call | yes |
| No vendor key use | yes |
| No text/audio upload | yes |
| No real voice | yes |
| No reference audio | yes |
| No `prompt_wav` | yes |
| No voice clone / custom voice / adaptation / fine-tune | yes |
| No runtime integration | yes |
| No 8891 restart | yes |
| No roadshow signal | yes |
| No `src/**`, `public/**`, `tests/**` modification | yes |
| No frozen Docs 00-26 modification | yes |
| No `DECISION_LOG.md` modification | yes |
| No Google Drive mirror edit | yes |
| Walla WEM untouched | yes |

## 15. 非声明 / Non-Claims

本文不是 vendor selection、license approval、privacy approval、commercial-use approval、roadshow approval、runtime approval 或 final JOI voice identity approval。

This document is not vendor selection, license approval, privacy approval, commercial-use approval, roadshow approval, runtime approval, or final JOI voice identity approval.

本文不授权创建 accounts、adding billing、using API keys、uploading Doc72 text、generating audio、storing audio 或 committing media files。

This document does not authorize creating accounts, adding billing, using API keys, uploading Doc72 text, generating audio, storing audio, or committing media files.

任何 listening quality claim 都必须等到 authorized execution WP 生成 samples 并经 Owner 听感确认后，才可以被记录为证据。

Any listening quality claim remains unproven until an authorized execution WP generates samples and the Owner confirms them by listening.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `cloud/API TTS provider shortlist` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `cloud/API TTS provider shortlist`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：provider shortlist 只给未来 benchmark 候选排序和治理分类，不授权 API 调用、key 使用、文本上传、音频生成或 runtime 接入。

The stable meaning of this document is that the provider shortlist ranks and classifies candidates for a future benchmark only; it authorizes no API call, key use, text upload, audio generation, or runtime integration.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续应把 provider terms、data handling、stock/default voice 支持与 streaming capability 写入 benchmark record。

Follow-up work should record provider terms, data handling, stock/default-voice support, and streaming capability in the benchmark record.
