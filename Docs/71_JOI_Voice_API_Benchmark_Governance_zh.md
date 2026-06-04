# Doc 71 — JOI Voice API Benchmark 治理 / JOI Voice API Benchmark Governance

| 字段 / Field | 值 / Value |
| --- | --- |
| Work package / 工作包 | `WP-VOICE-API-BENCHMARK-GOVERNANCE-01` |
| Date / 日期 | 2026-06-01 |
| Status / 状态 | Governance plan only / 仅治理计划 |
| Execution side / 执行端 | Win11 / Codex -> HIMO-KL-JOI |
| Repository / 仓库 | `/home/agent/Joi_Prototype` |
| Baseline before original landing / 原始落地前基线 | `26313cc` |
| Regression repair baseline / 回归修复基线 | `4df7311` |
| Upstream docs / 上游文档 | `Docs/69_JOI_Voice_Alt_TTS_Route_Selection_Plan_zh.md`, `Docs/70_JOI_Voice_Identity_Governance_zh.md` |

本文不授权任何 API 执行。本文只定义后续受控 benchmark 中哪些 cloud/API TTS 路线可以被考虑，以及在任何文本发送给 vendor 之前必须完成哪些治理条件。

This document authorizes no API execution. It only defines which cloud/API TTS routes may be considered in a later controlled benchmark and what governance must be complete before any text is sent to a vendor.

## 1. 目的 / Purpose

当前 JOI baseline 的 CosyVoice built-in speaker inventory 已关闭：`中文女` 已被 Owner 拒绝，当前 CosyVoice-300M-SFT built-in inventory 中没有可接受的 JOI baseline speaker candidate。下一步 voice 工作需要比较 local/open-source 路线与 cloud/API TTS 听感 benchmark，但 cloud/API benchmark 执行必须先完成治理。

The CosyVoice built-in speaker inventory is closed for the current JOI baseline: `中文女` was rejected by the Owner, and the current CosyVoice-300M-SFT built-in inventory has no acceptable JOI baseline speaker candidate. The next voice step should compare local/open-source routes with cloud/API TTS listening benchmarks, but cloud/API benchmark execution must be governed first.

本文回答 API/cloud TTS benchmark 的准入治理问题。本文不选择最终 JOI voice identity，也不授权 runtime integration。

This document answers the governance questions for API/cloud TTS benchmark entry. It does not select the final JOI voice identity and does not authorize runtime integration.

## 2. 范围与红线 / Scope And Redlines

本文范围包括 public documentation research、future benchmark provider classification、safe benchmark text rules、benchmark record schema、storage and review policy，以及下一阶段 safe-text-set WP 的定义。

This document covers public documentation research, future benchmark provider classification, safe benchmark text rules, benchmark record schema, storage and review policy, and the definition of the next safe-text-set WP.

本文不授权 API call、vendor key、audio generation、JOI text / user text / project-private text / prompt text / audio / reference audio upload、real voice、`prompt_wav`、voice clone、custom voice training、OPC execution、runtime integration、roadshow、public demo 或 commercial use。

This document authorizes no API call, vendor key, audio generation, upload of JOI text / user text / project-private text / prompt text / audio / reference audio, real voice, `prompt_wav`, voice clone, custom voice training, OPC execution, runtime integration, roadshow, public demo, or commercial use.

## 3. Provider 分类 / Provider Classes

Provider 分类用于 future benchmark eligibility 判断。`Allowed candidate` 只表示该类 provider 可以在后续 Owner 授权的 execution WP 中被考虑；它不等于当前可以调用 API。

Provider classes are used for future benchmark eligibility. `Allowed candidate` means only that the provider class may be considered in a later Owner-authorized execution WP; it does not mean an API may be called now.

| Class / 类别 | Name / 名称 | Benchmark entry stance / Benchmark 准入态度 | Governance notes / 治理说明 |
| --- | --- | --- | --- |
| A | Text-only default voice provider / 仅文本默认声音 provider | Allowed candidate / 可作为候选 | Uses provider-owned default voices or documented stock voices; requires safe text only and provider record. / 使用 provider-owned default voices 或 documented stock voices；只允许 safe text，并需要 provider record。 |
| B | Text-only emotional/style voice provider / 仅文本情绪或风格 provider | Allowed candidate / 可作为候选 | Uses documented style, emotion, speed, pitch, or prosody controls without custom identity. / 可使用 documented style、emotion、speed、pitch、prosody 控制，但不得创建 custom identity。 |
| C | Streaming realtime voice provider / streaming realtime voice provider | Allowed candidate for future latency benchmark / 可作为未来 latency benchmark 候选 | May be evaluated later with safe text only; runtime integration remains separately blocked. / 后续只能用 safe text 评估；runtime integration 仍单独阻断。 |
| D | Custom voice / clone provider / 自定义或克隆声音 provider | Blocked for initial benchmark / 初始 benchmark 阻断 | Triggers voice identity governance, consent, provenance, and Owner approval. / 触发 voice identity governance、consent、provenance 与 Owner approval。 |
| E | Provider requiring uploaded reference audio / 需要上传 reference audio 的 provider | Blocked for initial benchmark / 初始 benchmark 阻断 | Requires reference audio or prompt voice and therefore triggers voice governance. / 需要 reference audio 或 prompt voice，因此触发 voice governance。 |
| F | Unclear terms / unsuitable governance / 条款不清或治理不适配 | Hard stop / 硬停 | Terms, retention, commercial-use, or upload handling are unclear enough that benchmark cannot proceed. / terms、retention、commercial-use 或 upload handling 不清时，benchmark 不得推进。 |

## 4. 候选 Provider 矩阵 / Candidate Provider Matrix

下表分数是 future internal benchmark 的治理准入判断，不是听感结果。`Allowed` 只表示在 API keys、safe text 与 provider records 获批之后可进入后续 benchmark。

The scores below are governance-entry judgments for a future internal benchmark, not listening results. `Allowed` means eligible only after API keys, safe text, and provider records are approved.

| Provider / Provider | Class / 类别 | 中文自然度预期 / Chinese naturalness expectation | 柔和/情绪控制 / Soft-emotional controls | No-reference/default voice / 无参考默认声 | Streaming/realtime / 流式实时 | Initial benchmark stance / 初始 benchmark 态度 | Governance risk note / 治理风险说明 |
| --- | --- | ---: | ---: | ---: | ---: | --- | --- |
| OpenAI TTS / Realtime voice route | A / C | 4 | 3 | Yes | Yes | Allowed for internal safe-text benchmark / 可进入内部 safe-text benchmark | Use built-in voices only. Runtime/realtime use requires later DEC. / 仅用 built-in voices；runtime/realtime 需后续 DEC。 |
| ElevenLabs | B / C, with D/E blocked | 4 | 5 | Yes for stock/library voices | Yes | Allowed only for stock/default/library voices / 仅 stock/default/library voices 可进入 | Clone、custom voice、voice design 或 uploaded reference audio 均阻断；retention 与 allowed-use terms 必须记录。 |
| Azure Neural TTS | A / B / C, with D/E blocked | 5 | 4 | Yes | Yes via service/SDK routes | Allowed / 可进入 | Strong Chinese neural voice inventory and SSML/prosody/style controls. / 中文 neural voice inventory 强，支持 SSML/prosody/style controls。 |
| Google Cloud TTS | A / C | 4 | 3 | Yes | Partial/provider-specific | Allowed / 可进入 | Stable baseline; emotional style control is less central. / 适合作稳定 baseline，但 emotional style control 不是核心优势。 |
| MiniMax | B / C, with D/E blocked | 5 | 5 | Provider-specific yes | Provider-specific yes | Allowed only after terms/retention confirmation / terms/retention 确认后才可进入 | Strong Chinese/emotional candidate; China-region terms require Owner review. / 中文与情绪潜力强；中国区条款需 Owner review。 |
| BytePlus / Volcengine TTS | B / C, with D/E blocked | 5 | 4 | Provider-specific yes | Provider-specific yes | Allowed only after terms/retention confirmation / terms/retention 确认后才可进入 | Region、data retention 与 commercial-use terms 必须确认；clone/custom routes 阻断。 |
| Alibaba Cloud / Model Studio Qwen-TTS / CosyVoice API | B / C, with D/E blocked | 5 | 4 | Provider-specific yes | Yes for realtime route | Allowed only after terms/retention confirmation / terms/retention 确认后才可进入 | Text-only stock voice/system voice route may be benchmarked; custom/reference routes blocked. / 可评估 text-only stock/system voice；custom/reference route 阻断。 |
| Tencent Cloud TTS | A / C | 4 | 3 | Yes | Provider-specific yes | Allowed only after terms/retention confirmation / terms/retention 确认后才可进入 | Stable Chinese commercial TTS candidate; emotional fit must be proven by listening. / 稳定中文商业 TTS 候选；情绪适配需听感证明。 |
| Other Chinese emotion TTS providers / 其他中文情绪 TTS provider | F until reviewed | Unknown | Unknown | Unknown | Unknown | Blocked until classified / 分类前阻断 | Must provide official docs, terms URL, data handling notes, and no-reference support. / 必须提供 official docs、terms URL、data handling notes 与 no-reference support。 |

## 5. Benchmark 使用等级 / Benchmark Use Levels

本文复用 `Docs/70_JOI_Voice_Identity_Governance_zh.md` 的 voice governance levels。等级只定义 future use boundary，不授权当前执行。

This document reuses the voice governance levels from `Docs/70_JOI_Voice_Identity_Governance_zh.md`. The levels define only future use boundaries and do not authorize execution now.

| Level / 等级 | Meaning / 含义 | API benchmark policy / API benchmark policy |
| --- | --- | --- |
| Level 1 | Internal research / isolated evaluation / 内部研究与隔离评估 | Allowed target for first benchmark after safe text set approval. / safe text set 获批后可作为 first benchmark 目标。 |
| Level 2 | Internal prototype assets / 内部 prototype assets | Requires Owner review of outputs and storage; no runtime default. / 需要 Owner review outputs 与 storage；不得成为 runtime default。 |
| Level 3 | Runtime candidate / runtime 候选 | Requires DEC and integration review; not authorized here. / 需要 DEC 与 integration review；本文不授权。 |
| Level 4 | Roadshow/public demo / 路演或公开 demo | Requires second approval and provider commercial/public-use review; not authorized here. / 需要二次 approval 与 provider commercial/public-use review；本文不授权。 |
| Level 5 | Commercial/product identity / 商业或产品 identity | Requires full voice identity governance and legal/commercial review; not authorized here. / 需要完整 voice identity governance 与 legal/commercial review；本文不授权。 |

## 6. Benchmark 前治理检查 / Required Pre-Benchmark Governance Checks

任何 API/cloud TTS benchmark call 之前，operator 必须记录 provider class、official documentation URL、terms URL and date checked、data retention/training/logging note、region and account/project boundary、API key authorization source、benchmark text set id、input sensitivity class、voice id/model id，以及无 real voice、`prompt_wav`、reference audio、private JOI text、user dialogue、memory 或 project secret 的确认。

Before any API/cloud TTS benchmark call, the operator must record the provider class, official documentation URL, terms URL and date checked, data retention/training/logging note, region and account/project boundary, API key authorization source, benchmark text set ID, input sensitivity class, voice/model ID, and confirmation that no real voice, `prompt_wav`, reference audio, private JOI text, user dialogue, memory, or project secret is used.

Owner 必须先批准 exact provider list 与 exact text set，execution WP 才能开始。没有该批准时，任何 vendor call 都是 hard stop。

The Owner must approve the exact provider list and exact text set before an execution WP starts. Without that approval, any vendor call is a hard stop.

## 7. 允许的 Benchmark 文本 / Allowed Benchmark Text

允许的 benchmark input 必须短、合成、public-safe、可复现，并且只用于测试 voice qualities：中文自然度、softness and warmth、无 private relationship content 的 emotional carry、slow expression、pauses、gentle pacing，以及 micro-response fit。

Allowed benchmark input must be short, synthetic, public-safe, reproducible, and designed only to test voice qualities: Chinese naturalness, softness and warmth, emotional carry without private relationship content, slow expression, pauses, gentle pacing, and micro-response fit.

允许文本可以包含 neutral fictional lines，例如 weather-neutral comfort、task-neutral acknowledgement 或 abstract encouragement。文本不得包含 real user context 或 JOI-private relationship language。

Allowed text may include neutral fictional lines such as weather-neutral comfort, task-neutral acknowledgement, or abstract encouragement. It must not contain real user context or JOI-private relationship language.

下一 WP 必须创建 stable text set id，例如 `JOI-VOICE-SAFE-TEXT-SET-01`，并给每一行文本编号和分类。

The next WP must create a stable text set ID, for example `JOI-VOICE-SAFE-TEXT-SET-01`, with each line numbered and classified.

## 8. 禁止上传给 Vendor 的文本 / Prohibited Vendor-Upload Text

benchmark 中绝不能向 vendor 发送 real user dialogues、real relationship content、personal privacy、names、girlfriend/family/friend details、contact details、identity details、company governance details、financing details、roadmap details、unpublished commercial plans、server details、IPs、file paths、credentials、API keys、tokens、secrets、internal prompts、medical/legal/financial/employment sensitive content、sensitive memories、`prompt_wav`、real audio、reference audio 或 cloned/custom voice material。

The benchmark must never send real user dialogues, real relationship content, personal privacy, names, girlfriend/family/friend details, contact details, identity details, company governance details, financing details, roadmap details, unpublished commercial plans, server details, IPs, file paths, credentials, API keys, tokens, secrets, internal prompts, medical/legal/financial/employment sensitive content, sensitive memories, `prompt_wav`, real audio, reference audio, or cloned/custom voice material to a vendor.

如果任何 benchmark 需要上述输入，operator 必须 hard stop。

If any benchmark requires any of the above input, the operator must hard stop.

## 9. Voice Preset 与 Clone Policy / Voice Preset And Clone Policy

vendor default voice 可用于 internal benchmark，前提是 provider terms 清晰且该 voice 是 provider-owned/stock voice。

A vendor default voice may be used for an internal benchmark if the provider terms are clear and the voice is a provider-owned/stock voice.

provider voice preset/library voice 可用于 internal benchmark，前提是它不是我们提供的真实人物 clone，terms 允许 evaluation，并且 exact voice id/name 被记录。

A provider voice preset/library voice may be used for an internal benchmark if it is not a clone of a real person supplied by us, terms permit evaluation, and the exact voice ID/name is recorded.

voice clone/custom voice 在 initial API benchmark 中被阻断。任何 clone、custom voice、personal voice、uploaded-audio voice design 或需要 reference audio 的 route 都触发单独 Voice Identity Governance WP 与 Owner approval。

Voice clone/custom voice is blocked for the initial API benchmark. Any clone, custom voice, personal voice, voice design from uploaded audio, or route requiring reference audio triggers a separate Voice Identity Governance WP and Owner approval.

reference audio/prompt voice 被阻断。本文及后续 safe-text benchmark WP 均不得使用 `prompt_wav` 或 uploaded audio。

Reference audio/prompt voice is blocked. Neither this document nor the next safe-text benchmark WP may use `prompt_wav` or uploaded audio.

## 10. Benchmark Audio 存储 / Benchmark Audio Storage

如果后续获得明确授权生成 benchmark audio，音频不得提交进 Git。允许的存储位置是 repository 外部的 OPC/local evaluation storage，除非未来 storage policy 另行规定。

If benchmark audio is explicitly authorized later, the audio must not be committed to Git. The allowed storage location is OPC/local evaluation storage outside the repository unless a future storage policy says otherwise.

输出文件名必须包含 provider、model/voice id、benchmark text set id、date 与 sample id。每个 output 必须有 metadata record。

Output filenames must include provider, model/voice ID, benchmark text set ID, date, and sample ID. Each output must have a metadata record.

metadata 必须记录 provider、model/voice id、terms URL、date checked、benchmark text set id、input sensitivity class、output file path、cost、region、privacy note、data retention note、allowed use、prohibited use、Owner rating、license note 与 next decision。

Metadata must record provider, model/voice ID, terms URL, date checked, benchmark text set ID, input sensitivity class, output file path, cost, region, privacy note, data retention note, allowed use, prohibited use, Owner rating, license note, and next decision.

任何 generated audio 的 roadshow、public demo、runtime 或 commercial use 都需要单独 Owner approval，且通常需要 DEC。

Roadshow, public demo, runtime, or commercial use of any generated audio requires separate Owner approval and likely a DEC.

## 11. Runtime 与 Streaming Policy / Runtime And Streaming Policy

streaming/realtime candidates 可以被记录为 future-capable，但本文不授权任何 runtime connection。

Streaming/realtime candidates may be documented as future-capable, but this document authorizes no runtime connection.

适合作未来 realtime/streaming evaluation 的 provider 应支持 low-latency streaming or realtime TTS、stable Chinese voice quality、interruptible or chunked output behavior、runtime-compatible terms，以及 Owner 可接受的 region and retention posture。

A provider suitable for future realtime/streaming evaluation should support low-latency streaming or realtime TTS, stable Chinese voice quality, interruptible or chunked output behavior, runtime-compatible terms, and a region/retention posture acceptable to the Owner.

OpenAI Realtime、ElevenLabs streaming、Azure streaming/SDK routes、Alibaba realtime TTS 与部分中文 cloud WebSocket routes 是 future streaming evaluation 候选。runtime integration 必须另开 WP 与 DEC。

OpenAI Realtime, ElevenLabs streaming, Azure streaming/SDK routes, Alibaba realtime TTS, and some Chinese cloud WebSocket routes are candidates for future streaming evaluation. Runtime integration requires a separate WP and DEC.

## 12. Micro-response 适配性 / Micro-Response Suitability

短期 micro-response assets 应优先考虑 stable no-reference/default voices、soft Chinese delivery at slow pace、predictable short utterance behavior、clear license/terms for internal generated assets，以及 low operational complexity。

Short-term micro-response assets should favor stable no-reference/default voices, soft Chinese delivery at slow pace, predictable short utterance behavior, clear license/terms for internal generated assets, and low operational complexity.

初步 micro-response benchmark 候选排序为：Azure Neural TTS、OpenAI TTS、ElevenLabs stock/library voices、Alibaba / MiniMax / BytePlus / Volcengine、Google Cloud TTS 与 Tencent Cloud TTS。该排序只用于 benchmark planning，不代表听感结论或 baseline selection。

The preliminary micro-response benchmark candidate order is Azure Neural TTS, OpenAI TTS, ElevenLabs stock/library voices, Alibaba / MiniMax / BytePlus / Volcengine, Google Cloud TTS, and Tencent Cloud TTS. This ordering is for benchmark planning only and is not a listening result or baseline selection.

## 13. License 与 Terms 清晰度 / License And Terms Clarity

当 provider 提供 official product documentation、public terms、documented stock voices、documented data handling 与 commercial/public-use language 时，license/terms clarity 更高。

License/terms clarity is higher when the provider offers official product documentation, public terms, documented stock voices, documented data handling, and commercial/public-use language.

初步 clarity 判断：Azure、Google Cloud、Tencent Cloud、OpenAI 与 Alibaba Cloud 在 official docs and terms 被记录时 clarity 较高；ElevenLabs stock/library use 为 medium clarity，取决于 plan-specific retention 与 voice-library terms；MiniMax、BytePlus/Volcengine 与任何 China-region provider 需要 explicit Owner review；terms 不清、data handling 不清或需要 reference audio/custom voice 才可达质量的 provider 阻断。

The preliminary clarity judgment is that Azure, Google Cloud, Tencent Cloud, OpenAI, and Alibaba Cloud have higher clarity when official docs and terms are recorded; ElevenLabs stock/library use has medium clarity depending on plan-specific retention and voice-library terms; MiniMax, BytePlus/Volcengine, and any China-region provider require explicit Owner review; providers with unclear terms, unclear data handling, or acceptable quality only through reference audio/custom voice are blocked.

## 14. Owner Review、DEC 与 Hard Stop / Owner Review, DEC, And Hard Stop

第一次 API benchmark 前，Owner 必须 review provider list、text set id and exact lines、API key/account authorization、storage location、benchmark record template，以及任何可能被提升到 internal listening 之外用途的 candidate。

Before the first API benchmark, the Owner must review the provider list, text set ID and exact lines, API key/account authorization, storage location, benchmark record template, and any candidate that may later be promoted beyond internal listening.

runtime integration、roadshow/public demo、commercial/product use、choosing a provider voice as JOI default identity、clone/custom/personal/reference voice route、或使用 sensitive/project-specific text 之前必须有 DEC。

A DEC is required before runtime integration, roadshow/public demo, commercial/product use, choosing a provider voice as JOI default identity, any clone/custom/personal/reference voice route, or any use of sensitive/project-specific text.

hard stop 条件包括：需要 real audio/reference audio、请求 clone/custom voice、API key 未明确授权、benchmark text 包含 sensitive/private/project content、provider terms/retention/generated-audio rights 不清、provider 禁止 intended use、工作漂向 runtime integration，或工作漂向 roadshow/public/commercial use。

Hard-stop conditions include requiring real audio/reference audio, requesting clone/custom voice, lacking explicit API-key authorization, benchmark text containing sensitive/private/project content, unclear provider terms/retention/generated-audio rights, provider prohibition of the intended use, drift toward runtime integration, or drift toward roadshow/public/commercial use.

## 15. 后续 WP / Next Work Package

推荐下一 WP 是 `WP-VOICE-API-BENCHMARK-01-SAFE-TEXT-SET`。该 WP 应设计一组 small public-safe Chinese benchmark text set，仅用于 internal listening；包含 short micro-responses、soft emotional lines、slow pacing lines 与 neutral control lines；给每行稳定 ID 与 sensitivity class；并定义 scoring rubric。

The recommended next WP is `WP-VOICE-API-BENCHMARK-01-SAFE-TEXT-SET`. That WP should design a small public-safe Chinese benchmark text set for internal listening only; include short micro-responses, soft emotional lines, slow pacing lines, and neutral control lines; assign stable IDs and sensitivity classes; and define the scoring rubric.

下一 WP 仍不得调用 API、生成 audio、上传 text 或使用 vendor keys，除非后续 execution WP 明确授权。

The next WP still must not call APIs, generate audio, upload text, or use vendor keys unless a later execution WP explicitly authorizes it.

minimum safe text set 要求：12 到 20 条中文 lines；无 private facts or names；无 relationship-specific private phrasing；无 project secrets or implementation details；每行较短，适合 micro-response benchmark；只用 punctuation 表达 pauses，不使用 SSML，除非未来 execution WP 允许 provider-specific SSML。

Minimum safe text set requirements are 12 to 20 Chinese lines; no private facts or names; no relationship-specific private phrasing; no project secrets or implementation details; each line should be short enough for micro-response benchmarking; pauses should be expressed through punctuation only, not SSML, unless a future execution WP permits provider-specific SSML.

## 16. 直接回答 / Direct Answers

可进入候选的 API/cloud providers 包括 OpenAI、ElevenLabs、Azure Neural TTS、Google Cloud TTS、MiniMax、BytePlus/Volcengine、Alibaba Cloud/Model Studio、Tencent Cloud，以及在 official docs/terms 确认为 Class A/B/C 后的其它 providers。

API/cloud providers that can enter candidates include OpenAI, ElevenLabs, Azure Neural TTS, Google Cloud TTS, MiniMax, BytePlus/Volcengine, Alibaba Cloud/Model Studio, Tencent Cloud, and other providers only after official docs/terms classify them as Class A/B/C.

pre-benchmark checks 必须覆盖 provider class、official docs、terms URL、retention、region、key authorization、safe text id、voice/model id、sensitivity class、storage 与 Owner approval。允许文本只能是 public-safe synthetic Chinese lines；禁止文本包括 real dialogue、private relationship content、personal/company/server/secret/sensitive content、real audio、`prompt_wav` 与 reference audio。

Pre-benchmark checks must cover provider class, official docs, terms URL, retention, region, key authorization, safe text ID, voice/model ID, sensitivity class, storage, and Owner approval. Allowed text must be public-safe synthetic Chinese lines only; prohibited text includes real dialogue, private relationship content, personal/company/server/secret/sensitive content, real audio, `prompt_wav`, and reference audio.

vendor default voice 与 provider-owned/library preset voice 可以在 terms 清晰、exact id/name 记录、且不涉及 clone/custom/reference route 时用于 internal benchmark。voice clone/custom voice 初始阻断，需要 separate governance and DEC。

Vendor default voices and provider-owned/library preset voices may be used for internal benchmarking when terms are clear, exact ID/name is recorded, and no clone/custom/reference route is involved. Voice clone/custom voice is blocked initially and requires separate governance and DEC.

benchmark audio 只能留在 local/OPC evaluation storage 并带 metadata，不得进 Git。roadshow/public demo、runtime、commercial use、baseline identity adoption、clone/custom/reference route 或 sensitive content 都需要 Owner review 与通常的 DEC。

Benchmark audio may stay only in local/OPC evaluation storage with metadata and must not enter Git. Roadshow/public demo, runtime, commercial use, baseline identity adoption, clone/custom/reference routes, or sensitive content require Owner review and usually a DEC.

## 17. 官方来源 / Official Sources Checked

以下官方文档用于 route eligibility 与 governance classification。它们不替代 exact account/plan terms review。

The following official documents were used for route eligibility and governance classification. They do not replace exact account/plan terms review.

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

provider terms、data retention 与 generated-audio use rights 仍必须在 exact account/plan 上于 execution 前检查。本文只记录 route eligibility。

Provider terms, data retention, and generated-audio use rights must still be checked on the exact account/plan before execution. This document records route eligibility only.

## 18. 非主张 / Non-Claims

本文不主张任何 provider 已经听起来像 JOI。听感质量必须由后续使用 approved safe text 的 benchmark 证明。

This document does not claim that any provider already sounds like JOI. Listening quality must be proven by a later benchmark using approved safe text only.

本文不授权 vendor API use、cost、key creation、runtime integration、public demo 或 generated audio distribution。

This document does not authorize vendor API use, cost, key creation, runtime integration, public demo, or generated audio distribution.

## 19. 回归修复记录 / Regression Repair Note

2026-06-04 的 `WP-DOC-FORMAT-BILINGUAL-REGRESSION-FIX-DOC71-AND-CHECKER-01` 将本文从 append-only bilingual addendum 修复为主阅读路径 in-place 双语。该修复不改变原治理结论、provider classes、redlines、approval gates、source list、baseline facts 或 next WP。

The 2026-06-04 `WP-DOC-FORMAT-BILINGUAL-REGRESSION-FIX-DOC71-AND-CHECKER-01` changes this document from an append-only bilingual addendum repair to an in-place bilingual main reading path. This repair does not change the original governance conclusions, provider classes, redlines, approval gates, source list, baseline facts, or next WP.
