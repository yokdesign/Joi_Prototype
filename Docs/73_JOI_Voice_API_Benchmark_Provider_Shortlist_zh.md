# 73_JOI_Voice_API_Benchmark_Provider_Shortlist_zh

Status: Provider Shortlist / Non-frozen
WP: WP-VOICE-API-BENCHMARK-02-PROVIDER-SHORTLIST
Execution side: Win11 / Codex -> HIMO-KL-JOI
Repo baseline: 75093e4
Date: 2026-06-01
Decision class: docs-only / research-only / NOT API authorization / NOT runtime authorization

## 1. Purpose

本文件用于筛选 JOI Voice API Benchmark 的第一批 provider 候选。

本文件只做公开官方资料研究和治理分类，不授权任何 API 调用、vendor key 使用、文本上传、音频生成、runtime 接入、roadshow 使用或商业使用。

## 2. Upstream Documents

本文件继承：

- `Docs/69_JOI_Voice_Alt_TTS_Route_Selection_Plan_zh.md`
- `Docs/70_JOI_Voice_Identity_Governance_zh.md`
- `Docs/71_JOI_Voice_API_Benchmark_Governance_zh.md`
- `Docs/72_JOI_Voice_API_Benchmark_Safe_Text_Set_zh.md`

当前前提：CosyVoice built-in speaker inventory 已关闭，`中文女` rejected，`粤语女` not fallback probe，当前 CosyVoice-300M-SFT built-in inventory 无有效 JOI baseline speaker candidate。短期路线转向 cloud/API listening benchmark，但只允许 safe text、default/preset voice、no-reference route。

## 3. Provider Classes

沿用 Doc 71 provider classes：

| Class | Meaning | Current policy |
|---|---|---|
| A | Text-only default voice | Allowed candidate if terms and storage are recordable. |
| B | Text-only emotional/style voice | Allowed candidate if no custom/clone/reference route is used. |
| C | Streaming/realtime voice | Candidate for future latency/runtime research; runtime still blocked. |
| D | Custom voice / clone | Deferred; requires Voice Identity Governance and likely DEC. |
| E | Reference audio provider | Deferred/blocked for first benchmark. |
| F | Unclear terms / unsuitable governance | Blocked until clarified. |

## 4. Candidate Provider Reviews

### 4.1 OpenAI TTS / Realtime

Official sources:

- https://platform.openai.com/docs/guides/text-to-speech
- https://platform.openai.com/docs/guides/realtime
- https://platform.openai.com/docs/guides/your-data
- https://openai.com/api/pricing/

Classification: Class A / B / C for built-in text-only TTS and Realtime voices; Class D/E for custom voice is deferred.

Public-doc summary: OpenAI Speech API provides built-in voices, multilingual speech output, realtime audio streaming, speech-control instructions for emotion/range/intonation/speed/tone/whispering, and Realtime voice routes. OpenAI docs also document custom voices from short sample audio; that path is not allowed for this benchmark.

Benchmark stance: allowed for first internal benchmark using built-in voices only. Good for architecture and micro-response latency. Chinese naturalness must be proven by Owner listening because current docs state voices are optimized for English.

Governance notes: safe text upload is required for actual generation; API key required; no custom voice; no reference audio; no final JOI voice claim. Data controls page says API data is not used for training unless opted in, but endpoint-specific retention/data residency must be recorded before execution.

### 4.2 ElevenLabs

Official sources:

- https://elevenlabs.io/docs/overview/capabilities/text-to-speech
- https://elevenlabs.io/docs/api-reference/text-to-speech/convert
- https://elevenlabs.io/docs/api-reference/text-to-speech/stream
- https://elevenlabs.io/docs/eleven-creative/voices/voice-library
- https://elevenlabs.io/docs/eleven-creative/voices/voice-cloning
- https://elevenlabs.io/pricing

Classification: Class B / C for stock/library text-to-speech; Class D/E for voice cloning, professional voice cloning, instant voice cloning, and voice design is deferred.

Public-doc summary: ElevenLabs documents multilingual TTS, nuanced intonation, pacing, emotional awareness, voice settings, streaming, low-latency Flash models, voice library, voice design, and cloning routes. API docs expose text-to-speech by `voice_id`, request-level voice settings, output formats, and enterprise-only zero-retention mode through `enable_logging=false`.

Benchmark stance: allowed only with stock/provider/library voices that do not require us to upload reference audio. Strong micro-response candidate because emotional/prosody behavior is a core product feature.

Governance notes: clone/design routes are blocked for first benchmark. Voice library provenance and commercial/public use require later review. API key required; safe text upload required; plan-specific retention and commercial-use terms must be recorded.

### 4.3 Azure Neural TTS

Official sources:

- https://learn.microsoft.com/en-us/azure/ai-services/speech-service/speech-synthesis-markup-voice
- https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=tts
- https://azure.microsoft.com/en-gb/pricing/details/speech/

Classification: Class A / B / C for prebuilt neural voices and SSML/style routes; Class D/E for custom neural voice and personal voice is deferred.

Public-doc summary: Azure Speech SSML can specify voice, language, style, role, emphasis, speaking rate, pitch, volume, and silence. Public docs list neural styles including assistant, calm, empathetic, friendly, gentle, sad, whispering, and other emotional or scenario styles. Pricing docs distinguish prebuilt neural voices from custom voice and personal voice.

Benchmark stance: primary first internal listening benchmark candidate. It has the strongest combination of Chinese support, prebuilt voices, SSML/prosody controls, gentle/empathy/calm style controls, and enterprise documentation clarity.

Governance notes: API key required; safe text upload required; generated output may be stored locally only if terms/account policy allow it. Personal/custom voice routes are blocked.

### 4.4 Google Cloud Text-to-Speech

Official sources:

- https://cloud.google.com/text-to-speech/docs/list-voices-and-types
- https://cloud.google.com/text-to-speech/docs/create-audio-text
- https://cloud.google.com/text-to-speech/docs/ssml
- https://cloud.google.com/text-to-speech/pricing

Classification: Class A / C for standard/WaveNet/Neural2/Chirp voices; custom voice routes are deferred.

Public-doc summary: Google lists Mandarin Chinese `cmn-CN` voices including Chirp 3 HD, Standard, and WaveNet voices. Voice-type docs indicate Chirp 3 HD is suitable for conversational agents and supports text streaming, while Standard/WaveNet/Neural2 support SSML. Pricing docs list character-based prices for Chirp 3 HD, WaveNet, Standard, Neural2, and related voice classes.

Benchmark stance: allowed as stable baseline comparison. Useful for Mandarin naturalness and provider-cost baseline, but emotional/style control appears less directly JOI-oriented than Azure, ElevenLabs, MiniMax, or Alibaba.

Governance notes: API key/billing required; safe text upload required; custom voice is not part of this benchmark. Chirp 3 HD has strong streaming potential but has documented regionalization/data-residency caveats that must be recorded before runtime use.

### 4.5 MiniMax Speech

Official sources:

- https://platform.minimax.io/docs/api-reference/api-overview
- https://www.minimax-speech.com/

Classification: Class B / C for text-only preset/default voice benchmark if official docs confirm the exact voice route; Class D/E for voice cloning is deferred.

Public-doc summary: MiniMax public pages describe speech capabilities, 40+ languages, Mandarin support, streaming time-to-first-byte claims, per-sentence emotion/style prompts, voice agents, on-prem options, and voice cloning. The API docs provide an official documentation index for speech/API capabilities.

Benchmark stance: high-potential Chinese emotional TTS candidate, but should enter first benchmark only after Owner confirms exact API doc page, voice id route, pricing, region, data retention, and no-reference preset voice availability.

Governance notes: API key required; safe text upload required; clone/custom/reference paths blocked. Terms/privacy and generated-output storage rights need explicit record before execution.

### 4.6 BytePlus / Volcengine Seed Speech TTS

Official sources:

- https://docs.byteplus.com/en/docs/byteplusvoice/texttospeechv2
- https://docs.byteplus.com/id/docs/byteplusvoice/TTS_Billing

Classification: Class B / C for TTS 2.0 text-only routes; Class D/E for Voice Replication is deferred.

Public-doc summary: BytePlus Seed Speech docs list TTS 2.0, bi-directional streaming WebSocket, unidirectional streaming HTTP, voice list, billing, and separate Voice Replication sections. Public TTS 2.0 docs describe text prompts controlling emotion, tone, speech rate, and pitch.

Benchmark stance: strong Chinese/emotion candidate, but first benchmark should use only standard TTS voices and safe text. It is a good future realtime candidate because official docs expose WebSocket/streaming routes.

Governance notes: Voice Replication is blocked. Terms, region, data retention, account boundary, and generated-audio local storage rights need Owner review.

### 4.7 Alibaba Cloud Model Studio / Qwen-TTS / CosyVoice API

Official sources:

- https://www.alibabacloud.com/help/en/model-studio/text-to-speech
- https://www.alibabacloud.com/help/en/model-studio/qwen-tts-realtime
- https://www.alibabacloud.com/help/en/model-studio/model-pricing

Classification: Class B / C for Qwen-TTS / Qwen-TTS-Realtime text-only routes; Class D/E for voice cloning / voice enrollment / voice design variants is deferred.

Public-doc summary: Alibaba Model Studio documents text-to-speech and realtime speech synthesis routes. Pricing docs list Qwen3-TTS, Qwen-TTS, and Qwen-TTS-Realtime pricing, including international and Chinese Mainland deployment notes. The pricing page also distinguishes voice cloning/enrollment routes, which must remain out of scope.

Benchmark stance: primary Chinese benchmark candidate if Owner wants China-local cloud comparison. Good fit for Mandarin naturalness, emotion/style, and realtime direction.

Governance notes: API key required; safe text upload required; region and data storage differ by deployment mode and must be recorded. Voice clone, voice enrollment, custom voice, and reference routes are blocked.

### 4.8 Tencent Cloud TTS

Official sources:

- https://www.tencentcloud.com/products/tts
- https://www.tencentcloud.com/document/product/1154/48916?lang=en

Classification: Class A / C for text-only TTS and realtime synthesis; enterprise custom voices are deferred.

Public-doc summary: Tencent Cloud TTS supports Chinese, English, and Chinese-English, multiple male/female voices, SSML, volume adjustment, speech-rate adjustment, and real-time text-to-speech API docs.

Benchmark stance: allowed as a stable Chinese cloud baseline. It is likely less emotionally expressive than Azure/ElevenLabs/MiniMax/Alibaba but useful for Mandarin and implementation comparison.

Governance notes: API key required; safe text upload required; public product page mentions enterprise voice customization, which is out of scope. Terms, privacy, cost, and storage rights need record before execution.

## 5. Evaluation Matrix

Scores are 1-5. Higher is better for JOI's current stage. `Governance Risk` score is inverted: 5 means lower risk. `Implementation Complexity` score is also inverted: 5 means easier.

| Provider | Chinese Naturalness | Softness Potential | Emotional Fit | Presence Fit | No-reference Safety | Text-only Benchmark Safety | Streaming Potential | Micro-response Fit | License / Terms Clarity | Privacy Confidence | Governance Risk | Implementation Complexity |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Azure Neural TTS | 5 | 5 | 5 | 4 | 5 | 5 | 4 | 4 | 4 | 4 | 4 | 4 |
| OpenAI TTS / Realtime | 3 | 4 | 4 | 4 | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 4 |
| Alibaba Qwen-TTS / Realtime | 5 | 4 | 5 | 4 | 4 | 4 | 5 | 4 | 4 | 3 | 3 | 3 |
| ElevenLabs | 4 | 5 | 5 | 4 | 4 | 4 | 5 | 5 | 3 | 3 | 3 | 3 |
| MiniMax Speech | 5 | 5 | 5 | 4 | 4 | 4 | 5 | 5 | 3 | 3 | 3 | 3 |
| BytePlus / Volcengine Seed Speech | 5 | 4 | 4 | 4 | 4 | 4 | 5 | 4 | 3 | 3 | 3 | 3 |
| Google Cloud TTS | 4 | 3 | 3 | 3 | 5 | 5 | 4 | 3 | 4 | 4 | 4 | 4 |
| Tencent Cloud TTS | 4 | 3 | 3 | 3 | 5 | 4 | 4 | 3 | 3 | 3 | 4 | 4 |

## 6. First Internal Listening Benchmark Candidates

Recommended first shortlist: 4 providers.

| Rank | Provider | Why enter first benchmark | Allowed route | Hard stops |
|---:|---|---|---|---|
| 1 | Azure Neural TTS | Best documented Chinese + SSML/style/prosody control for gentle/calm/empathetic benchmark. | Prebuilt neural voice only; safe text v1; no custom voice. | Any personal/custom voice, real/reference audio, or unapproved storage terms. |
| 2 | OpenAI TTS | Simple built-in voice route, speech-control instructions, strong micro-response/realtime adjacency. | Built-in voices only; `gpt-4o-mini-tts` or current approved TTS model; safe text v1. | Custom voice, sample audio, private text, runtime connection. |
| 3 | Alibaba Qwen-TTS / Realtime | Strong Chinese route, realtime option, clear current pricing table, China-local comparison value. | System/default TTS voice only; no voice enrollment/cloning. | Voice clone/enrollment/design, unclear region/data storage, unapproved key/cost. |
| 4 | ElevenLabs | High emotional/prosody potential and strong micro-response fit. | Stock/library voice only; no clone/design/reference audio. | Voice cloning, voice design, unclear voice provenance, unclear retention/rights. |

Owner may swap MiniMax or BytePlus into the top four if China-emotion benchmark is prioritized over provider/legal clarity. If the first execution WP should be narrower, run only Azure + OpenAI first.

## 7. Micro-response Benchmark Candidates

Recommended candidates for `我在` / `嗯` / `慢慢说` / `不用急` style samples:

1. ElevenLabs stock/library voice: strongest expressive short-utterance potential; governance must avoid clone/design.
2. OpenAI built-in TTS voice: simple, low operational complexity, strong realtime adjacency.
3. Azure Neural TTS: strong style/prosody control and stable Mandarin candidate.
4. MiniMax Speech: likely strong Chinese emotional short-form candidate pending exact route confirmation.
5. Alibaba Qwen-TTS: strong Mandarin and realtime fit pending voice-id route confirmation.

## 8. Future Realtime / Runtime Candidates

Future realtime/runtime candidates, not authorized for runtime now:

| Provider | Future realtime reason | Current limit |
|---|---|---|
| OpenAI Realtime | Native realtime voice architecture and built-in voices. | Runtime integration requires DEC and privacy/cost review. |
| ElevenLabs | Streaming and low-latency Flash models. | Voice library/retention/provenance must be governed. |
| Alibaba Qwen-TTS-Realtime | Documented realtime TTS pricing and routes. | Region/data-storage/account boundary must be recorded. |
| BytePlus / Volcengine | Official WebSocket/streaming TTS docs. | Terms/privacy and voice replication separation required. |
| MiniMax Speech | Publicly advertised sub-200ms streaming TTFB and voice-agent use. | Exact official API route and terms must be confirmed. |
| Azure Neural TTS | Mature SDK/service ecosystem and SSML controls. | Runtime provider contract and latency profile still need benchmark. |
| Google Chirp 3 HD | Text streaming support and Mandarin voices. | Chirp regionalization/data-residency caveat must be reviewed. |
| Tencent Cloud TTS | Real-time TTS API docs and Mandarin support. | Emotional fit likely lower; terms/cost review required. |

## 9. Governance-heavy Deferred Candidates

Deferred candidates are not rejected, but cannot enter first benchmark unless the exact route is reduced to text-only default/preset voice:

- OpenAI custom voice: requires sample audio and consent; Class D/E.
- ElevenLabs instant/professional voice cloning and voice design: Class D/E.
- Azure custom neural voice / personal voice: Class D/E.
- Google Instant Custom Voice / custom voice routes: Class D/E.
- Alibaba Qwen voice cloning / voice enrollment / voice design variants: Class D/E.
- BytePlus / Volcengine Voice Replication: Class D/E.
- Tencent enterprise custom voice / celebrity-like quick synthesis examples: Class D/E.
- Any provider whose acceptable quality depends on uploaded reference audio, prompt voice, speaker embedding, or real human voice: Class E and blocked for first benchmark.

## 10. Blocked Candidates

Blocked for the current benchmark:

- Any provider requiring real/reference audio to produce acceptable output.
- Any provider requiring custom voice, clone, voice design, speaker adaptation, or fine-tune.
- Any provider whose terms, privacy, data retention, or generated-output rights cannot be recorded from official source or account terms.
- Any provider that cannot support Mandarin Chinese.
- Any provider that requires uploading private JOI text, real user dialogue, relationship-private content, real audio, prompt_wav, or project secrets.
- Any route that would be presented as roadshow/runtime/commercial without later DEC.

No provider is permanently blocked by name in this WP; the block applies to routes and governance conditions.

## 11. Recommended Decision Rule

首轮 benchmark 优先选择 text-only default/preset voice, Chinese support, slow/speed/style controls, clear source docs, recordable pricing, no-reference safety, and low implementation complexity.

首轮不选择 custom voice, clone, reference audio, voice enrollment, voice design, unclear terms, non-Chinese routes, or provider flows that require private content.

## 12. Proposed Next WP

Recommended next WP:

`WP-VOICE-API-BENCHMARK-02B-OWNER-PROVIDER-SELECTION`

Purpose:

- Owner selects 2-4 providers from the shortlist.
- Owner confirms max spend/cost boundary and authorized API key/account source.
- Owner confirms exact voice/model route is default/preset/no-reference.
- Owner confirms Doc 72 safe text subset for execution.
- Still no API call, no vendor key use, no audio generation, and no upload until a separate execution WP.

Execution WP after Owner selection:

`WP-VOICE-API-BENCHMARK-03-FIRST-INTERNAL-SMOKE-APPROVAL`

This later WP should prepare the actual runbook, output directory outside Git, benchmark record template, and final HARD STOP checklist before any API call.

## 13. Acceptance Criteria

This WP is complete if:

- Every provider has official source URLs.
- Every provider has a Doc 71 provider class.
- Every provider has scores across the requested dimensions.
- First benchmark shortlist is limited to a manageable 2-4 provider set.
- Micro-response, future realtime, deferred, and blocked categories are explicit.
- No API call occurred.
- No vendor key was used.
- No text/audio was uploaded.
- No audio was generated.
- No OPC execution occurred.
- No runtime integration or roadshow signal occurred.

## 14. Redlines Confirmed

| Redline | Confirmation |
|---|---|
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

## 15. Non-Claims

This document is not vendor selection, license approval, privacy approval, commercial-use approval, roadshow approval, runtime approval, or final JOI voice identity approval.

This document does not authorize creating accounts, adding billing, using API keys, uploading Doc 72 text, generating audio, storing audio, or committing media files.

Listening quality claims remain unproven until Owner hears generated samples from an authorized execution WP.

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
