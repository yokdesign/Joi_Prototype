# JOI Voice API Benchmark Governance

- Work package: WP-VOICE-API-BENCHMARK-GOVERNANCE-01
- Date: 2026-06-01
- Status: Governance plan only
- Execution side: Win11 / Codex -> HIMO-KL-JOI
- Repository: /home/agent/Joi_Prototype
- Baseline before landing: 26313cc
- Upstream docs: Docs/69_JOI_Voice_Alt_TTS_Route_Selection_Plan_zh.md, Docs/70_JOI_Voice_Identity_Governance_zh.md

This document authorizes no API execution. It defines which cloud/API TTS routes may be considered for a later controlled benchmark and what governance must be complete before any text is sent to a vendor.

## 1. Purpose

CosyVoice built-in speaker inventory is closed for the current JOI baseline: `中文女` was rejected and the current CosyVoice-300M-SFT built-in inventory has no acceptable JOI baseline candidate. The next voice step should compare local/open-source routes with cloud/API TTS listening benchmarks, but cloud/API benchmark execution must be governed first.

This document answers the governance questions for API/cloud TTS benchmark entry. It does not select the final JOI voice identity and does not authorize runtime integration.

## 2. Scope And Redlines

In scope:

- Public documentation research only.
- Provider classification for future benchmark eligibility.
- Safe benchmark text rules.
- Benchmark record schema.
- Storage and review policy.
- Next safe-text-set work package definition.

Out of scope:

- No API call.
- No vendor key.
- No audio generation.
- No upload of JOI text, user text, project-private text, prompt text, audio, or reference audio.
- No real voice, no prompt_wav, no voice clone, no custom voice training.
- No OPC execution.
- No runtime integration.
- No roadshow, public demo, or commercial use.

## 3. Provider Classes

| Class | Name | Benchmark entry stance | Governance notes |
|---|---|---:|---|
| A | Text-only default voice provider | Allowed candidate | Uses provider-owned default voices or documented stock voices. Requires safe text only and provider record. |
| B | Text-only emotional/style voice provider | Allowed candidate | Uses documented style, emotion, speed, pitch, or prosody controls without custom identity. Requires safe text only and provider record. |
| C | Streaming realtime voice provider | Allowed candidate for future latency benchmark | May be evaluated later with safe text only. Runtime integration remains separately blocked. |
| D | Custom voice / clone provider | Blocked for initial benchmark | Triggers voice identity governance, consent, provenance, and Owner approval. Not eligible for WP-VOICE-API-BENCHMARK-01. |
| E | Provider requiring uploaded reference audio | Blocked for initial benchmark | Requires reference audio/prompt voice and therefore triggers voice governance. Not eligible for no-reference benchmark. |
| F | Unclear terms / unsuitable governance | Hard stop | Terms, retention, commercial-use, or upload handling are unclear enough that benchmark cannot proceed. |

## 4. Candidate Provider Matrix

Scores are governance-entry judgments for a future internal benchmark, not listening results. `Allowed` means eligible only after API keys, safe text, and provider records are approved.

| Provider | Class | Chinese naturalness expectation | Soft/emotional controls | No-reference/default voice | Streaming/realtime | Initial benchmark stance | Governance risk note |
|---|---|---:|---:|---:|---:|---|---|
| OpenAI TTS / Realtime voice route | A / C | 4 | 3 | Yes | Yes | Allowed for internal safe-text benchmark | Use built-in voices only. No custom voice route for baseline. Runtime/realtime use requires later DEC. |
| ElevenLabs | B / C, with D/E blocked | 4 | 5 | Yes for stock/library voices | Yes | Allowed only for stock/default/library voices | Clone, custom voice, voice design, or uploaded reference audio are blocked. Retention and allowed-use terms must be recorded. |
| Azure Neural TTS | A / B / C, with D/E blocked | 5 | 4 | Yes | Yes via service/SDK routes | Allowed | Strong Chinese neural voice inventory and SSML/prosody/style controls. Custom/personal voice routes are blocked. |
| Google Cloud TTS | A / C | 4 | 3 | Yes | Partial/provider-specific | Allowed | Useful stable baseline; emotional style control is less central. Terms, region, and voice type must be recorded. |
| MiniMax | B / C, with D/E blocked | 5 | 5 | Provider-specific yes | Provider-specific yes | Allowed only after terms/retention confirmation | Strong Chinese/emotional candidate. Clone/custom/reference routes are blocked. Chinese-region terms require Owner review. |
| BytePlus / Volcengine TTS | B / C, with D/E blocked | 5 | 4 | Provider-specific yes | Provider-specific yes | Allowed only after terms/retention confirmation | Strong Chinese candidate. Region, data retention, and commercial-use terms must be confirmed. Clone/custom routes blocked. |
| Alibaba Cloud / Model Studio Qwen-TTS / CosyVoice API | B / C, with D/E blocked | 5 | 4 | Provider-specific yes | Yes for realtime route | Allowed only after terms/retention confirmation | Text-only stock voice/system voice route may be benchmarked. Custom voice/reference routes blocked. |
| Tencent Cloud TTS | A / C | 4 | 3 | Yes | Provider-specific yes | Allowed only after terms/retention confirmation | Stable Chinese commercial TTS candidate. Emotional fit must be proven by listening benchmark. |
| Other Chinese emotion TTS providers | F until reviewed | Unknown | Unknown | Unknown | Unknown | Blocked until classified | Must provide official docs, terms URL, data handling notes, and no-reference support before benchmark entry. |

## 5. Benchmark Use Levels

This document reuses the voice governance levels from Docs/70_JOI_Voice_Identity_Governance_zh.md.

| Level | Meaning | API benchmark policy |
|---|---|---|
| Level 1 | Internal research / isolated evaluation | Allowed target for first benchmark after safe text set approval. |
| Level 2 | Internal prototype assets | Requires Owner review of benchmark outputs and storage. No runtime default. |
| Level 3 | Runtime candidate | Requires DEC and integration review. Not authorized here. |
| Level 4 | Roadshow/public demo | Requires second approval and provider commercial/public-use review. Not authorized here. |
| Level 5 | Commercial/product identity | Requires full voice identity governance and legal/commercial review. Not authorized here. |

## 6. Required Pre-Benchmark Governance Checks

Before any API/cloud TTS benchmark call, the operator must complete and record:

- Provider class: A, B, C, D, E, or F.
- Official documentation URL for TTS behavior.
- Terms URL and date checked.
- Data retention / training / logging note.
- Region and account/project boundary.
- API key authorization source.
- Benchmark text set id.
- Input sensitivity class: must be public-safe synthetic text only.
- Voice id or model id.
- Confirmation that no real voice, prompt_wav, reference audio, private JOI text, user dialogue, memory, or project secret is used.
- Owner approval for the exact provider list and text set before execution.

## 7. Allowed Benchmark Text

Allowed benchmark input must be short, synthetic, public-safe, reproducible, and designed only to test voice qualities:

- Chinese naturalness.
- Softness and warmth.
- Emotional carry without private relationship content.
- Slow expression, pauses, and gentle pacing.
- Micro-response fit for short acknowledgements and grounding phrases.

Allowed text may include neutral fictional lines such as weather-neutral comfort, task-neutral acknowledgement, or abstract encouragement. It must not contain real user context or JOI-private relationship language.

The next WP must create a stable text set id, for example `JOI-VOICE-SAFE-TEXT-SET-01`, with each line numbered and classified.

## 8. Prohibited Vendor-Upload Text

The following must never be sent to a vendor during benchmark:

- Real user dialogues.
- Real relationship content.
- Personal privacy, names, girlfriend/family/friend details, contact details, or identity details.
- Company governance details, financing details, roadmap details, or unpublished commercial plans.
- Server details, IPs, file paths, credentials, API keys, tokens, secrets, or internal prompts.
- Medical, legal, financial, employment, or other sensitive personal content.
- Sensitive memories.
- Prompt_wav, real audio, reference audio, or any cloned/custom voice material.

If a benchmark requires any prohibited input, it is a hard stop.

## 9. Voice Preset And Clone Policy

Vendor default voice: allowed for internal benchmark if the provider has clear terms and the voice is provider-owned/stock.

Provider voice preset/library voice: allowed for internal benchmark if it is not a clone of a real person supplied by us and terms permit evaluation. The exact voice id/name must be recorded.

Voice clone/custom voice: blocked for the initial API benchmark. Any clone, custom voice, personal voice, voice design from uploaded audio, or route requiring reference audio triggers a separate Voice Identity Governance WP and Owner approval.

Reference audio/prompt voice: blocked. No prompt_wav or uploaded audio may be used in this WP or the next safe-text benchmark WP.

## 10. Benchmark Audio Storage

Generated benchmark audio, if later authorized, must not be committed to Git.

Allowed storage:

- OPC/local evaluation storage only, outside the repository unless a later storage policy says otherwise.
- File naming must include provider, model/voice id, benchmark text set id, date, and sample id.
- A metadata record must exist for each output.

Required metadata:

- Provider.
- Model / voice id.
- Terms URL.
- Date checked.
- Benchmark text set id.
- Input sensitivity class.
- Output file path.
- Cost.
- Region.
- Privacy note.
- Data retention note.
- Allowed use.
- Prohibited use.
- Owner rating.
- License note.
- Next decision.

Roadshow, public demo, runtime, or commercial use of any generated audio requires separate Owner approval and likely DEC.

## 11. Runtime And Streaming Policy

Streaming/realtime candidates may be documented as future-capable, but no runtime connection is authorized by this WP.

A provider may be suitable for future realtime/streaming if it supports:

- Low-latency streaming or realtime TTS.
- Stable Chinese voice quality.
- Interruptible or chunked output behavior.
- Terms compatible with runtime use.
- Region and retention posture acceptable to Owner.

OpenAI Realtime, ElevenLabs streaming, Azure streaming/SDK routes, Alibaba realtime TTS, and some Chinese cloud WebSocket routes are candidates for future streaming evaluation. Runtime integration requires a separate WP and DEC.

## 12. Micro-Response Suitability

Short-term micro-response assets should favor providers with:

- Stable no-reference/default voices.
- Soft Chinese delivery at slow pace.
- Predictable short utterance behavior.
- Clear license/terms for internal generated assets.
- Low operational complexity.

Best initial candidates for micro-response benchmark:

1. Azure Neural TTS: strong Chinese voice inventory, SSML/prosody/style controls, clear enterprise documentation.
2. OpenAI TTS: simple text-only built-in voice route and future realtime adjacency.
3. ElevenLabs stock/library voices: strong emotional style potential, but clone/custom routes must stay blocked.
4. Alibaba / MiniMax / BytePlus / Volcengine: likely strong Chinese/emotion fit, pending terms/retention review.
5. Google Cloud TTS and Tencent Cloud TTS: useful stable baselines, with emotional fit to be proven by listening.

## 13. License And Terms Clarity

License clarity is higher when the provider offers official product documentation, public terms, documented stock voices, documented data handling, and commercial/public-use language.

Preliminary clarity:

- Higher clarity: Azure, Google Cloud, Tencent Cloud, OpenAI, Alibaba Cloud where official docs and terms are recorded.
- Medium clarity: ElevenLabs stock/library use, subject to plan-specific retention and voice-library terms review.
- Needs explicit Owner review: MiniMax, BytePlus/Volcengine, and any China-region provider where terms, retention, or generated-audio use vary by product/account.
- Blocked: any provider whose terms do not clearly allow internal benchmark, whose data handling is unclear, or whose route requires custom voice/reference audio for acceptable quality.

## 14. Owner Review, DEC, And Hard Stop

Owner review is required before the first API benchmark for:

- Provider list.
- Text set id and exact lines.
- API key/account authorization.
- Storage location.
- Benchmark record template.
- Any candidate that may later be promoted beyond internal listening.

DEC is required before:

- Runtime integration.
- Roadshow/public demo.
- Commercial/product use.
- Choosing a provider voice as JOI default identity.
- Any clone/custom/personal/reference voice route.
- Any use of sensitive or project-specific text.

Hard stop if:

- Real audio or reference audio is required.
- Clone/custom voice is requested.
- API key is not explicitly authorized.
- Benchmark text contains sensitive/private/project content.
- Provider terms, retention, or generated-audio rights are unclear.
- Provider prohibits the intended use.
- Work drifts toward runtime integration.
- Work drifts toward roadshow/public/commercial use.

## 15. Next Work Package

Recommended next WP:

`WP-VOICE-API-BENCHMARK-01-SAFE-TEXT-SET`

Purpose:

- Design a small public-safe Chinese benchmark text set for internal listening only.
- Include short micro-responses, soft emotional lines, slow pacing lines, and neutral control lines.
- Assign a stable text set id and per-line ids.
- Define input sensitivity class for each line.
- Define expected scoring rubric.
- Do not call APIs, generate audio, upload text, or use vendor keys unless a later execution WP explicitly authorizes it.

Minimum safe text set requirements:

- 12 to 20 Chinese lines.
- No private facts or names.
- No relationship-specific private phrasing.
- No project secrets or implementation details.
- Each line under a short length suitable for micro-response benchmark.
- Include pauses through punctuation only, not SSML unless a later execution WP permits provider-specific SSML.

## 16. Direct Answers

1. API/cloud providers that can enter candidates: OpenAI, ElevenLabs, Azure Neural TTS, Google Cloud TTS, MiniMax, BytePlus/Volcengine, Alibaba Cloud/Model Studio, Tencent Cloud, and other providers only after official docs/terms classify them as Class A/B/C.
2. Pre-benchmark checks: provider class, official docs, terms URL, retention, region, key authorization, safe text id, voice/model id, sensitivity class, storage, Owner approval.
3. Allowed benchmark text: public-safe synthetic Chinese lines testing naturalness, softness, emotion, slow pace, and micro-response behavior.
4. Prohibited vendor-upload text: real dialogue, private relationship content, personal/company/server/secret/sensitive content, real audio, prompt_wav, reference audio.
5. Vendor default voice: allowed for internal benchmark if terms are clear.
6. Provider voice preset: allowed if provider-owned/library voice and exact id is recorded.
7. Voice clone/custom voice: blocked for initial benchmark; requires separate governance and DEC.
8. Benchmark audio storage: local/OPC evaluation storage only with metadata; no Git.
9. Audio in Git: prohibited.
10. Roadshow/public demo: not authorized; requires second approval and likely DEC.
11. Runtime: not authorized; streaming capability may be documented only.
12. Owner review: required before benchmark execution.
13. DEC: required for runtime, public/commercial use, baseline identity adoption, clone/custom/reference routes, or sensitive content.
14. Hard stop: any reference audio, custom/clone voice, unauthorized key, sensitive text, unclear terms, prohibited use, runtime drift, or public/commercial drift.
15. Next WP: `WP-VOICE-API-BENCHMARK-01-SAFE-TEXT-SET`.

## 17. Official Sources Checked

Official documentation reviewed for governance classification:

- OpenAI Text-to-Speech: https://platform.openai.com/docs/guides/text-to-speech
- OpenAI Realtime: https://platform.openai.com/docs/guides/realtime
- ElevenLabs Text to Speech: https://elevenlabs.io/docs/overview/capabilities/text-to-speech
- ElevenLabs Text-to-Speech API: https://elevenlabs.io/docs/api-reference/text-to-speech/convert
- ElevenLabs Text-to-Speech streaming: https://elevenlabs.io/docs/api-reference/text-to-speech/stream
- Azure Speech synthesis markup voice/style: https://learn.microsoft.com/en-us/azure/ai-services/speech-service/speech-synthesis-markup-voice
- Azure Speech language and voice support: https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=tts
- Azure Text to speech overview: https://learn.microsoft.com/en-us/azure/ai-services/speech-service/text-to-speech
- Google Cloud Text-to-Speech voices: https://cloud.google.com/text-to-speech/docs/list-voices-and-types
- Google Cloud synthesize speech: https://cloud.google.com/text-to-speech/docs/create-audio-text
- Google Cloud SSML: https://cloud.google.com/text-to-speech/docs/ssml
- Alibaba Cloud Model Studio Qwen-TTS realtime: https://www.alibabacloud.com/help/en/model-studio/qwen-tts-realtime
- Alibaba Cloud Model Studio Text-to-Speech: https://www.alibabacloud.com/help/en/model-studio/text-to-speech
- BytePlus Speech docs: https://docs.byteplus.com/en/docs/speech/
- Tencent Cloud Text To Speech product: https://www.tencentcloud.com/products/tts

Provider terms, data retention, and generated-audio use rights must still be checked on the exact account/plan before execution. This document records route eligibility only.

## 18. Non-Claims

This document does not claim that any provider already sounds like JOI. Listening quality must be proven by a later benchmark using approved safe text only.

This document does not authorize vendor API use, cost, key creation, runtime integration, public demo, or generated audio distribution.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `JOI cloud/API TTS benchmark entry governance` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `JOI cloud/API TTS benchmark entry governance`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：云端/API TTS 只可在 provider 分类、安全文本集、terms/retention 记录、Owner 授权与无 reference-audio 路线确认后进入内部 benchmark。

The stable meaning of this document is that cloud/API TTS may enter internal benchmarking only after provider classification, safe-text-set approval, terms/retention recording, Owner authorization, and confirmation that the route does not require reference audio.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续应先锁定 safe text set 与 provider record，再由独立执行 WP 才能调用 vendor API。

Follow-up work should first lock the safe text set and provider record; vendor API calls require a separate execution WP.
