# 70_JOI_Voice_Identity_Governance_zh

> 本文定义 JOI Voice Identity Governance，用于在 cloud/API TTS benchmark、CosyVoice2 `prompt_wav` 测试、micro-response asset generation、roadshow voice demo 或 runtime voice provider 之前，先锁定声音身份、使用范围、记录要求和决策触发条件。

> This document defines JOI Voice Identity Governance. It establishes voice identity, allowed scope, record requirements, and decision triggers before any cloud/API TTS benchmark, CosyVoice2 `prompt_wav` test, micro-response asset generation, roadshow voice demo, or runtime voice provider work.

## 1. 文档状态 / Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Status | Governance Design · Non-frozen |
| WP | `WP-VOICE-IDENTITY-GOVERNANCE-01` |
| Baseline | `54c0a96` (`docs(voice): add alternative TTS route selection plan`) |
| Date | 2026-06-01 |
| Execution side | Win11 / Codex → HIMO-KL-JOI |
| Repo | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | docs-only governance design · NOT DEC · NOT voice approval · NOT API authorization · NOT model authorization · NOT runtime authorization |
| Canonical source | HIMO-KL-JOI canonical repo; Doc 53 / Doc 58 / Doc 68 / Doc 69 voice-governance context |
| Frozen impact | none |
| Does NOT change | runtime, source code, tests, public assets, model files, audio files, OPC files, provider configuration, DECISION_LOG |

本文是治理设计文档。它不授权任何 API 调用、模型推理、音频生成、runtime 接入、roadshow 使用、商业使用、reference audio、`prompt_wav`、voice clone、speaker adaptation、fine-tune 或真实人声使用。

This is a governance design document. It does not authorize any API call, model inference, audio generation, runtime integration, roadshow use, commercial use, reference audio, `prompt_wav`, voice clone, speaker adaptation, fine-tune, or real human voice use.

## 2. Purpose

本文件定义 JOI Voice Identity Governance，目标是防止临时测试声音、vendor default voice、synthetic prompt、真实参考音频、voice clone 或 micro-response test asset 被误认为 JOI 的最终声音身份。

This document defines JOI Voice Identity Governance. Its purpose is to prevent temporary test voices, vendor default voices, synthetic prompts, real reference audio, voice clones, or micro-response test assets from being mistaken for JOI's final voice identity.

JOI Voice Identity 必须服务于 presence-first companionship：普通话中文女性、gentle / soft / emotionally restrained / presence-first，并避免播音腔、客服腔、机械腔、性感化、夸张表演和越界亲密感。

JOI Voice Identity must serve presence-first companionship: Mandarin Chinese female, gentle, soft, emotionally restrained, and presence-first, while avoiding announcer tone, customer-service tone, machine-like tone, sexualization, exaggerated acting, and boundary-crossing intimacy.

## 3. Audit Answers

| 问题 / Question | 审计回答 / Audit Answer |
| --- | --- |
| 1. Doc 53/58/69 是否已经定义 voice identity？ | 没有完整定义。Doc 53 定义 realtime co-presence voice 目标；Doc 58 定义 synthetic micro-response asset plan；Doc 69 推荐建立 Voice Identity Governance，但三者都没有完整批准流程。 |
| 2. 当前是否已有 Voice Data Consent Record？ | 没有。现有 docs 有 data governance 与 MTRS redaction 规则，但没有专门的人声同意记录模板。 |
| 3. 当前是否已有 voice identity approval flow？ | 没有。Doc 68 只关闭 CosyVoice inventory，Doc 69 只做 route selection。 |
| 4. 当前是否已有 runtime voice provider approval boundary？ | 只有高层边界：Doc 69 说 runtime integration 未授权；本文件首次定义 runtime voice provider 前置要求。 |
| 5. CosyVoice SFT 失败样本是否可作为 final voice identity？ | 不可以。`中文女` 已被 Owner rejected，当前 CosyVoice built-in inventory 已关闭。 |
| 6. Cloud/API TTS benchmark 是否可直接开始？ | 不可以。必须先进入 `WP-VOICE-API-BENCHMARK-GOVERNANCE-01`，定义 provider terms、synthetic text、key/cost/privacy/output scope。 |
| 7. API provider default voice 是否能临时用于 internal benchmark？ | 可以作为 Level 2 internal listening benchmark candidate，但必须记录 provider、voice id、terms note、not-final label，且不得上传 JOI 私有内容。 |
| 8. synthetic prompt_wav 是否属于 reference audio？ | 是。即使 prompt 音频是 synthetic，也属于 reference-audio-based route，需要 Synthetic Prompt Record。 |
| 9. Owner 自己录音是否属于 real voice data？ | 是。Owner 自己录音仍是真实人声，必须有 Voice Data Consent Record，默认不得 roadshow/runtime/commercial。 |
| 10. 真实女性声音 / 女友声音 / 网络声音 / 声优声音是否允许？ | 默认不允许。任何第三方真实声音、亲密关系声音、网络素材、声优/演员/名人/角色声线均 HARD STOP，除非有明确 consent/license + DEC。 |
| 11. 哪些场景需要 DEC？ | real/reference voice、third-party voice、clone/adaptation/fine-tune、runtime voice provider contract、roadshow/public voice identity、commercial voice identity、reference data storage/distribution 等。 |
| 12. 哪些场景只需要 Owner review？ | docs-only research、no-reference built-in/local smoke plan、provider metadata research、synthetic-only internal benchmark design、non-audio scoring rubric。 |
| 13. 哪些场景必须 HARD STOP？ | 未授权真人声音、网络下载人声、女友/朋友/团队成员声音、名人/声优/角色声音、未记录 source 的 reference audio、任何私密 JOI 内容上传、任何 API key 暴露。 |

## 4. Core Definitions

### 4.1 JOI Voice Identity

JOI Voice Identity 指被项目正式承认为 JOI 对外声音人格的一组声音特征、授权边界、使用范围和治理记录。它不仅是一个 speaker id，也不仅是一段好听音频。

JOI Voice Identity means the set of voice characteristics, authorization boundaries, allowed scopes, and governance records formally recognized as JOI's outward voice persona. It is not merely a speaker id or a pleasing audio sample.

JOI Voice Identity 至少包含：voice source、voice description、allowed scopes、prohibited scopes、license/terms note、data/consent status、Owner approval status、replacement strategy、record location、runtime/roadshow/commercial status。

JOI Voice Identity must include at least voice source, voice description, allowed scopes, prohibited scopes, license/terms note, data/consent status, Owner approval status, replacement strategy, record location, and runtime/roadshow/commercial status.

### 4.2 Temporary Benchmark Voice

Temporary Benchmark Voice 只用于内部听感比较，不代表 JOI，也不能在文件名、MTRS 记录、roadshow talk track 或 runtime config 中被描述为 final JOI voice。

A Temporary Benchmark Voice is only for internal listening comparison. It does not represent JOI and must not be described as the final JOI voice in filenames, MTRS records, roadshow talk tracks, or runtime config.

### 4.3 Provider Default Voice

Provider Default Voice 指 cloud/API provider 或本地模型公开提供的 no-reference / system / built-in speaker voice。它可以降低 reference governance 风险，但不自动获得 roadshow、runtime 或 commercial approval。

Provider Default Voice means a no-reference / system / built-in speaker voice publicly offered by a cloud/API provider or local model. It can reduce reference-governance risk, but it does not automatically receive roadshow, runtime, or commercial approval.

### 4.4 Synthetic Prompt Voice

Synthetic Prompt Voice 指由合成系统产生、用于 `prompt_wav` 或 reference prompt 的音频。即使不含真实人声，它仍属于 reference-audio-based route。

Synthetic Prompt Voice means audio produced by a synthesis system and used as a `prompt_wav` or reference prompt. Even if it contains no real human voice, it is still a reference-audio-based route.

Synthetic Prompt Voice 可用于 local offline R&D smoke 的前提是先建立 Synthetic Prompt Record，并且不得被误标为 JOI final voice。

Synthetic Prompt Voice may be used for local offline R&D smoke only after a Synthetic Prompt Record exists, and it must not be mislabeled as JOI's final voice.

### 4.5 Real Human Voice

Real Human Voice 指任何现实人的声音，包括 Owner 自己、团队成员、伴侣、朋友、主播、声优、演员、网红、名人、网络素材、影视/游戏角色或任何可识别个人/角色声线。

Real Human Voice means any real person's voice, including the Owner, team members, partners, friends, streamers, voice actors, actors, influencers, celebrities, internet materials, film/game characters, or any identifiable person/character voice.

真实人声一律进入更高治理级别。Owner 自己录音也是真实人声，不因 Owner 身份而自动豁免 consent record、storage policy、revocation policy 或 use-scope boundary。

Real human voice always enters a higher governance level. Owner self-recorded audio is still real human voice and is not exempt from consent record, storage policy, revocation policy, or use-scope boundary.

### 4.6 Voice Clone / Speaker Adaptation

任何以参考音频复刻、迁移、逼近或稳定化某个说话人声线的行为，都属于 voice clone / speaker adaptation 风险域。

Any attempt to reproduce, transfer, approximate, or stabilize a speaker identity from reference audio belongs to the voice clone / speaker adaptation risk domain.

模型技术名称不改变治理属性。只要路径依赖 reference audio、speaker embedding、timbre prompt、style prompt、voice conversion、fine-tune 或 adaptation，就必须按 reference / clone governance 处理。

The model's technical label does not change the governance attribute. If the route depends on reference audio, speaker embedding, timbre prompt, style prompt, voice conversion, fine-tune, or adaptation, it must be handled under reference / clone governance.

## 5. Voice Source Classes

| Class | Description | Local R&D | Internal benchmark | Roadshow/public | Runtime | Commercial | Governance |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Built-in model speaker | 模型内置 speaker id / built-in speaker id | yes | Owner review | review | review | review | Source/license note + Owner review |
| Vendor default voice | API provider default/system/library voice | research only before API WP | yes after benchmark governance | review | review | review | Provider terms + Owner review |
| Synthetic prompt voice | 非真人合成 prompt/reference audio | limited | review | no by default | no by default | no by default | Synthetic Prompt Record |
| Owner self-recorded voice | Owner 自己录音 | limited | no by default | no by default | no by default | no by default | Voice Data Consent Record + likely DEC |
| Third-party real voice | 任何他人真实声音 | no by default | no by default | no | no | no | Consent/license + DEC required |
| Partner/friend/team voice | 女友、朋友、团队成员等真实声音 | no by default | no by default | no | no | no | Consent/license + DEC required; high sensitivity |
| Internet/stock voice | 网络下载、素材站、人声包 | no by default | no by default | no | no | no | Source/license proof + DEC required |
| Celebrity/actor/character voice | 名人、声优、演员、影视/游戏角色、网红 | no | no | no | no | no | Prohibited unless explicit license + DEC |
| Voice clone / adapted voice | clone/adaptation/fine-tune/voice conversion | no by default | no by default | no by default | no by default | no by default | DEC required |
| Micro-response synthetic asset | 短促 synthetic cue / laugh / breath / backchannel | plan only | review | review | review | review | Asset metadata + source/license + Owner review; DEC if runtime/public |

## 6. Use Scope Levels

### Level 0 — Forbidden

Level 0 不可使用，也不可下载、导入、转写、裁剪、上传或作为 prompt/reference。

Level 0 material must not be used, downloaded, imported, transcribed, cropped, uploaded, or used as prompt/reference.

Examples:

- 未授权真实人声 / unauthorized real human voice
- 女友、朋友、团队成员或用户声音 / partner, friend, team member, or user voice
- 网络下载人声或素材包 / downloaded internet voice or stock voice pack
- 影视角色、明星、声优、网红声音 / character, celebrity, voice actor, influencer voice
- 未记录来源的 reference audio / source-unknown reference audio
- 包含私密、敏感、用户身份或 JOI 私有文本的 prompt / prompt containing private, sensitive, user-identifying, or JOI-private content

### Level 1 — Local Offline R&D Smoke

Level 1 只用于本地研发验证，不得进入 roadshow、runtime、commercial、Git binary、public demo 或 provider upload。

Level 1 is only for local R&D verification. It must not enter roadshow, runtime, commercial use, Git binaries, public demo, or provider upload.

Allowed examples include no-reference built-in model speaker smoke, synthetic-only local text, and synthetic prompt voice after a Synthetic Prompt Record.

Allowed examples include no-reference built-in model speaker smoke, synthetic-only local text, and synthetic prompt voice after a Synthetic Prompt Record.

### Level 2 — Internal Listening Benchmark

Level 2 用于内部听感比较。它可以帮助 Owner 选择方向，但不代表 JOI final voice。

Level 2 is for internal listening comparison. It can help Owner select direction, but it does not represent JOI's final voice.

Requirements:

- source record / source record
- provider/model/speaker id / provider, model, and speaker id
- license or terms note / license or terms note
- synthetic benchmark text only / synthetic benchmark text only
- no private JOI content / no private JOI content
- `not final JOI voice` label / `not final JOI voice` label
- Owner listening rating / Owner listening rating

### Level 3 — Roadshow Candidate

Level 3 用于外部展示前的声音候选。它需要比 internal benchmark 更严格，因为观众可能把声音误认为 JOI 的正式身份。

Level 3 is a voice candidate for external demonstration. It needs stricter control than internal benchmark because the audience may perceive the voice as JOI's formal identity.

Requirements:

- license / provider terms review
- Owner explicit approval
- public-demo scope note
- no final identity claim unless separately approved
- no real/reference/clone route unless DEC exists
- talk-track label if voice is temporary

### Level 4 — Runtime Candidate

Level 4 可进入 runtime candidate 评估，但不等于 commercial product voice。

Level 4 may enter runtime-candidate evaluation, but it is not the same as a commercial product voice.

Requirements:

- provider/license review
- privacy and data-retention review
- latency/reliability review
- failure/fallback plan
- voice identity approval record
- runtime config boundary
- likely DEC for provider contract, reference route, public exposure, or persistent asset use

### Level 5 — Commercial Voice Identity

Level 5 是正式商业声音身份。它必须能经受 license、consent、privacy、replacement、brand、safety 和 product-lifecycle 审查。

Level 5 is the formal commercial voice identity. It must survive license, consent, privacy, replacement, brand, safety, and product-lifecycle review.

Requirements:

- legal/license review
- explicit Owner approval
- governance record
- consent/license archive where applicable
- data-retention and deletion policy
- replacement strategy
- commercial scope definition
- DEC likely required, especially for real/reference/cloned voices

## 7. Rules

### Rule 1 — Technical Success Does Not Equal Voice Identity Approval

任何能生成音频的模型或 provider，都不自动成为 JOI voice。生成成功只证明技术路径可运行，不证明声音身份、授权范围、商业可用性或 runtime readiness。

Any model or provider that can generate audio does not automatically become JOI's voice. Generation success only proves technical feasibility; it does not prove voice identity, authorized scope, commercial usability, or runtime readiness.

### Rule 2 — Temporary Benchmark Voice Must Be Labeled

所有 benchmark 音频和记录必须标注 source、model/provider、speaker/voice id、license/terms note、allowed scope、prohibited scope、Owner rating、`not final JOI voice`。

All benchmark audio and records must label source, model/provider, speaker/voice id, license/terms note, allowed scope, prohibited scope, Owner rating, and `not final JOI voice`.

### Rule 3 — Real Voice Requires Consent Governance

任何真实人声均需要 Voice Data Consent Record。第三方真实人声默认禁止。Owner 自己录音也需要 consent record，因为它仍是真实人声数据。

Any real human voice requires a Voice Data Consent Record. Third-party real voice is forbidden by default. Owner self-recording also needs a consent record because it is still real human voice data.

### Rule 4 — `prompt_wav` Is Reference Audio

`prompt_wav` 一律属于 reference audio route。即使 `prompt_wav` 是 synthetic，也必须单独记录来源、生成方式、文本、human identity involved、real voice involved、allowed scope 和 prohibited scope。

`prompt_wav` is always a reference-audio route. Even if the `prompt_wav` is synthetic, its source, generation method, text, human identity involvement, real voice involvement, allowed scope, and prohibited scope must be recorded.

### Rule 5 — No Runtime Without Voice Identity Review

任何声音不得直接接入 runtime，除非完成 voice identity review。Runtime candidate 至少需要 source/license/provider review、privacy review、latency/reliability review、fallback plan 和 Owner approval。

No voice may be integrated directly into runtime unless voice identity review is complete. Runtime candidates require at least source/license/provider review, privacy review, latency/reliability review, fallback plan, and Owner approval.

### Rule 6 — No Roadshow Without License Review

任何声音不得用于 roadshow/public demo，除非完成 source/license/provider review，并明确标注它是 temporary demo voice 还是 approved JOI voice。

No voice may be used in roadshow/public demo unless source/license/provider review is complete and the voice is clearly labeled as either temporary demo voice or approved JOI voice.

### Rule 7 — No Clone by Accident

不得因为模型路径需要 `prompt_wav`，就默认允许 voice clone / adaptation。技术依赖 reference prompt 不等于治理授权。

A model's need for `prompt_wav` must not silently authorize voice clone / adaptation. Technical dependency on a reference prompt is not governance authorization.

### Rule 8 — No Private Content Upload for Voice Benchmark

Cloud/API benchmark 不得上传 JOI 私有文档、真实用户文本、真实用户音频、项目秘密、token、private key、内部人格设定全文或未脱敏材料。

Cloud/API benchmark must not upload JOI private documents, real user text, real user audio, project secrets, tokens, private keys, full internal persona settings, or unredacted materials.

### Rule 9 — No Final Voice Claim Without Approval

任何文件名、目录名、MTRS 记录、CHANGELOG、demo talk track、runtime config、UI 文案或汇报材料不得把未经批准的声音称为 `final JOI voice`、`official JOI voice` 或 `JOI voice identity`。

No filename, directory name, MTRS record, CHANGELOG, demo talk track, runtime config, UI copy, or report may call an unapproved voice `final JOI voice`, `official JOI voice`, or `JOI voice identity`.

## 8. Required Records

### 8.1 Synthetic Prompt Record

Synthetic Prompt Record 是 synthetic `prompt_wav` / reference prompt route 的最小记录。它不等于授权，只是让路线可审计。

Synthetic Prompt Record is the minimum record for synthetic `prompt_wav` / reference prompt routes. It is not authorization; it only makes the route auditable.

Fields:

| Field | Required |
| --- | --- |
| `prompt_wav_id` | yes |
| `source_type` | synthetic / generated / transformed |
| `generated_by` | model/provider/tool name |
| `source_text` | synthetic text only; no private JOI content |
| `format` | wav/mp3/flac/m4a etc. |
| `duration_ms` | yes |
| `human_identity_involved` | yes/no |
| `real_voice_involved` | yes/no |
| `reference_route` | prompt_wav / style prompt / timbre prompt / other |
| `allowed_scope` | e.g. local offline R&D only |
| `prohibited_scope` | e.g. roadshow/runtime/commercial |
| `license_note` | source/model/provider note |
| `storage_path` | outside Git; no binary in repo |
| `Owner_review` | pending/approved/rejected |

### 8.2 Voice Data Consent Record

Voice Data Consent Record is required whenever real human voice is used, including Owner self-recording.

Voice Data Consent Record 在任何真实人声使用时都必需，包括 Owner 自己录音。

Fields:

| Field | Required |
| --- | --- |
| `person_or_source` | yes |
| `relationship_to_project` | Owner / team / contractor / third party / public figure / unknown |
| `consent_scope` | local R&D / benchmark / roadshow / runtime / commercial |
| `allowed_use` | explicit list |
| `prohibited_use` | explicit list |
| `duration` | time bound |
| `revocation_policy` | yes |
| `storage_path` | yes; outside Git unless text-only record |
| `deletion_policy` | yes |
| `commercial_permission` | yes/no |
| `runtime_permission` | yes/no |
| `roadshow_permission` | yes/no |
| `redistribution_permission` | yes/no |
| `DEC_reference` | required for high-risk use |

### 8.3 Provider Voice Benchmark Record

Provider Voice Benchmark Record 用于 cloud/API 或 vendor default voice benchmark。它必须在生成音频后进入 MTRS 或相邻 docs-only record，但本 WP 不授权生成。

Provider Voice Benchmark Record is for cloud/API or vendor-default voice benchmarks. It must enter MTRS or an adjacent docs-only record after audio generation, but this WP does not authorize generation.

Fields:

| Field | Required |
| --- | --- |
| `provider` | yes |
| `model` | yes |
| `voice_id` | yes |
| `voice_source_class` | vendor default / library / custom / clone / other |
| `terms_license_note` | yes |
| `benchmark_text_id` | synthetic corpus id |
| `generated_file_ids` | outside Git |
| `cost` | yes if API call occurs |
| `privacy_note` | data sent / retention / region if known |
| `allowed_use` | internal benchmark by default |
| `prohibited_use` | roadshow/runtime/commercial by default |
| `Owner_rating` | yes after listening |
| `not_final_label` | yes |

### 8.4 Voice Identity Candidate Record

Voice Identity Candidate Record 是从 benchmark voice 进入 candidate voice 的门槛记录。没有这个记录的声音不能进入 roadshow/runtime/commercial 讨论。

Voice Identity Candidate Record is the threshold record for a benchmark voice to become a candidate voice. Without this record, a voice must not enter roadshow/runtime/commercial discussion.

Fields:

| Field | Required |
| --- | --- |
| `candidate_id` | yes |
| `source_class` | yes |
| `voice_description` | Mandarin Chinese female / softness / pacing / emotional posture |
| `evaluation_score` | yes |
| `governance_class` | Level 1-5 |
| `risk_notes` | yes |
| `approved_scope` | yes |
| `prohibited_scope` | yes |
| `replacement_strategy` | yes for Level 4+ |
| `next_decision` | Owner review / DEC / reject |

## 9. DEC Triggers

DEC required or strongly recommended:

- 使用真实人声作为 reference / using real human voice as reference
- 使用 Owner 自己录音进入 prompt/reference/runtime/roadshow/commercial / using Owner self-recording for prompt/reference/runtime/roadshow/commercial
- 使用第三方真实声音 / using any third-party real voice
- 使用女友、朋友、团队成员、主播、声优、演员、名人、网红或角色声线 / using partner, friend, team, streamer, voice actor, actor, celebrity, influencer, or character-like voice
- voice clone、speaker adaptation、voice conversion、fine-tune / voice clone, speaker adaptation, voice conversion, fine-tune
- runtime voice provider contract or production wiring
- roadshow/public demo voice identity
- commercial voice identity
- storing, distributing, or transferring reference voice data
- any voice likely to be perceived as a real person, public figure, fictional character, or intimate partner
- any external API benchmark that sends non-trivial text/audio beyond synthetic low-risk corpus

DEC usually not required:

- docs-only governance design
- public metadata research without API call
- no-reference built-in speaker local smoke plan
- synthetic-only internal benchmark plan
- provider comparison without key/API/audio generation
- local eval record that stores no binary audio in Git
- Owner review of a rejected or temporary benchmark voice with no further use

## 10. Owner Review vs HARD STOP

### 10.1 Owner Review Sufficient

Owner review may be sufficient for:

- selecting which vendor default voices enter an internal benchmark plan
- approving a synthetic benchmark text set
- rejecting a temporary voice after listening
- marking a provider default voice as `internal benchmark only`
- approving docs-only route selection or governance documents
- deciding whether a local no-reference built-in speaker merits future smoke planning

Owner review 不替代 DEC、license review、consent record 或 provider terms review when those are triggered.

Owner review does not replace DEC, license review, consent record, or provider terms review when those are triggered.

### 10.2 HARD STOP

HARD STOP conditions:

- 工作区出现非 Walla WEM 的 unexpected M/A/D/?? / unexpected dirty worktree beyond Walla WEM
- 任何真实人声 without consent record / any real human voice without consent record
- 任何第三方声音 without explicit consent/license / any third-party voice without explicit consent/license
- 任何网络下载人声、声优/明星/角色声线 / any downloaded voice, voice actor, celebrity, or character-like voice
- 任何未记录来源的 reference audio / any source-unknown reference audio
- 任何 `prompt_wav` 使用 without Synthetic Prompt Record or consent path / any `prompt_wav` without Synthetic Prompt Record or consent path
- 任何 vendor API call without API benchmark governance / any vendor API call without API benchmark governance
- 任何 vendor key exposure / any vendor key exposure
- 任何 JOI 私有内容上传 / any JOI private content upload
- 任何 runtime integration without voice identity review / any runtime integration without voice identity review
- 任何 roadshow/public demo use without license/source review / any roadshow/public demo use without license/source review

## 11. Cloud/API Benchmark Boundary

Cloud/API benchmark 不可直接开始。它必须先进入 `WP-VOICE-API-BENCHMARK-GOVERNANCE-01`，并只在该 WP 关闭后进入实现 WP。

Cloud/API benchmark must not start directly. It must first enter `WP-VOICE-API-BENCHMARK-GOVERNANCE-01`, and implementation may only follow after that WP is closed.

Before any API call:

- provider terms must be checked
- provider data-retention and privacy posture must be recorded where available
- benchmark text must be synthetic and non-sensitive
- no JOI private docs may be uploaded
- no real user audio may be uploaded
- no reference audio may be uploaded
- no vendor key may be exposed
- cost boundary must be set
- output use must be internal listening benchmark only unless separately approved
- every output must be labeled `not final JOI voice`
- Provider Voice Benchmark Record must be planned

Provider default voice 可作为 internal benchmark candidate，但不能直接成为 roadshow/runtime/commercial voice。

A provider default voice may be an internal benchmark candidate, but it cannot directly become roadshow/runtime/commercial voice.

## 12. CosyVoice2 `prompt_wav` Boundary

CosyVoice2-0.5B 的 no-reference smoke 仍然 blocked，因为公开推理路径需要 `prompt_wav` / reference audio。

CosyVoice2-0.5B no-reference smoke remains blocked because the public inference path requires `prompt_wav` / reference audio.

它只能在以下路径之一被重新打开：

It may be reopened only through one of these paths:

1. synthetic prompt governance：先建立 Synthetic Prompt Record，确认 no real voice involved，限定 local offline R&D smoke；
2. real voice consent governance：如使用真实人声，先建立 Voice Data Consent Record，并通常需要 DEC；
3. explicit DEC：如果 route 进入 roadshow/runtime/commercial、clone/adaptation 或高身份风险。

Synthetic `prompt_wav` 不是 no-reference。它是 reference-audio-based route，只是 reference source 可以是 synthetic。

Synthetic `prompt_wav` is not no-reference. It is a reference-audio-based route, even if the reference source is synthetic.

## 13. Micro-response Asset Boundary

Doc 58 的 synthetic micro-response asset plan 仍然有效，但它不是 voice identity approval。

Doc 58's synthetic micro-response asset plan remains valid, but it is not voice identity approval.

Micro-response assets must remain synthetic-only unless a separate voice identity and consent route opens. Soft laugh, breath, backchannel, presence murmur, and comfort phrases must carry metadata and cannot enter runtime without asset governance and voice identity review.

Micro-response assets must remain synthetic-only unless a separate voice identity and consent route opens. Soft laugh, breath, backchannel, presence murmur, and comfort phrases must carry metadata and cannot enter runtime without asset governance and voice identity review.

If an asset is generated with a provider default voice, it is still temporary benchmark/demo material until the provider voice is approved for the relevant level.

If an asset is generated with a provider default voice, it is still temporary benchmark/demo material until the provider voice is approved for the relevant level.

## 14. Current Route Decisions

| Route | Current status |
| --- | --- |
| CosyVoice-300M-SFT built-in speaker inventory | closed |
| `中文女` | rejected; cannot be restored without new Owner decision and evidence, and should not be treated as baseline |
| `粤语女` | not fallback probe |
| Current CosyVoice built-in inventory | no valid JOI baseline speaker candidate |
| CosyVoice2 no-reference route | blocked because public route requires `prompt_wav` |
| Cloud/API TTS benchmark | governance first; no API call yet |
| Micro-response asset generation | governance and asset records first; no generation yet |
| Runtime voice provider | no integration; voice identity review required |
| Roadshow voice demo | no voice use without source/license review and Owner approval |
| Commercial JOI voice | not selected; requires higher governance and likely DEC |

## 15. Recommended Next Work Packages

1. `WP-VOICE-API-BENCHMARK-GOVERNANCE-01`
   - define provider allowlist, synthetic benchmark text boundary, key handling, cost cap, data/privacy note, output storage, MTRS/benchmark records, and not-final labeling
   - no API call yet

2. `WP-VOICE-API-BENCHMARK-01-SAFE-TEXT-SET`
   - create synthetic non-sensitive benchmark text set
   - no private JOI docs, no real user content, no vendor API call

3. `WP-VOICE-API-BENCHMARK-02-PROVIDER-SMOKE`
   - only after Owner approval and provider governance
   - call selected provider(s) with synthetic text only

4. `WP-VOICE-GOV-02-COSYVOICE2-SYNTHETIC-PROMPT-WAV-GOVERNANCE-REVIEW`
   - only if CosyVoice2 `prompt_wav` route is reopened
   - define Synthetic Prompt Record and storage policy first

5. `WP-VOICE-BASELINE-CANDIDATE-REVIEW-01`
   - after listening evidence exists
   - produce Voice Identity Candidate Record for one or more candidates

## 16. Acceptance Criteria

This WP is complete if it:

- defines JOI Voice Identity
- classifies voice source classes
- defines use scope levels
- defines required records
- defines DEC triggers
- distinguishes Owner review from DEC and HARD STOP
- sets cloud/API benchmark boundary
- sets CosyVoice2 `prompt_wav` boundary
- sets micro-response asset boundary
- does not call APIs
- does not generate audio
- does not connect to OPC
- does not modify runtime
- does not modify frozen docs

## 17. Redlines Confirmed

| Redline | Confirmation |
| --- | --- |
| No OPC execution | yes |
| No model download | yes |
| No inference | yes |
| No audio generation | yes |
| No API call | yes |
| No vendor key | yes |
| No real voice | yes |
| No reference audio | yes |
| No `prompt_wav` | yes |
| No runtime integration | yes |
| No 8891 runtime restart | yes |
| No roadshow signal | yes |
| No apple_bridge send | yes |
| No `src/**`, `public/**`, `tests/**` modification | yes |
| No package / tsconfig modification | yes |
| No frozen Docs 00-26 modification | yes |
| No `DECISION_LOG.md` modification | yes |
| No Google Drive mirror edit | yes |
| Walla WEM untouched | yes |
| No secrets/tokens/private keys read or committed | yes |

## 18. Non-claims

本文不是 DEC，不是 legal advice，不是 provider terms approval，不是 license approval，不是 commercial-use approval，不是 public-demo approval，不是 runtime integration approval，也不是 voice identity approval。

This document is not a DEC, legal advice, provider terms approval, license approval, commercial-use approval, public-demo approval, runtime integration approval, or voice identity approval.

本文不授权任何 cloud/API TTS benchmark，不授权任何 CosyVoice2 `prompt_wav` 测试，不授权任何 micro-response asset generation，不授权任何 roadshow voice demo，也不授权任何 runtime voice provider。

This document does not authorize any cloud/API TTS benchmark, CosyVoice2 `prompt_wav` test, micro-response asset generation, roadshow voice demo, or runtime voice provider.
