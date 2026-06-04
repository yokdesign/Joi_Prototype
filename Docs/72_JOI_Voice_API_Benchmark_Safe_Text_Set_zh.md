# Doc 72 — JOI Voice API Benchmark Safe Text Set / JOI 语音 API Benchmark 安全文本集

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc file | `Docs/72_JOI_Voice_API_Benchmark_Safe_Text_Set_zh.md` |
| 状态 / Status | Operational · Bilingual main-path repaired · Non-frozen |
| Repair WP | `WP-DOC-FORMAT-BILINGUAL-STRICT-RESIDUAL-MAIN-PATH-REPAIR-01` |
| Repair baseline | `8742d99` |
| 日期 / Date | 2026-06-04（UTC+8） |
| 执行端 / Execution side | Win11 / Codex Goal Mode -> HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | docs-only format repair · NOT DEC |
| Runtime impact | None |

## 0. 主阅读路径说明 / Main Reading Path Note

本节是本文件当前的主阅读路径。它把历史正文中的稳定含义重新整理为中文优先、英文紧跟的双语结构；历史正文保留在后方的 `历史正文保留 / Historical Body Preserved` 区域，用于追溯原始记录与旧格式。

This section is the current main reading path for this file. It restates the stable meaning from the historical body in a Chinese-first / English-counterpart structure; the historical body is preserved below under `历史正文保留 / Historical Body Preserved` for traceability to the original record and legacy format.

## 1. 目的 / Purpose

本文件的目的，是记录 `safe-text set for future API listening benchmark` 的稳定治理含义，并在不改变历史技术结论的前提下，使当前读者能先看到成对的中文正文与英文对应段落。

The purpose of this file is to record the stable governance meaning of the safe-text set for future API listening benchmark, while letting current readers first see paired Chinese body text and English counterpart paragraphs without changing the historical technical conclusion.

## 2. 范围 / Scope

本次修复范围只覆盖本文档的主阅读路径格式。它保留原始正文、表格、source references、baseline、validation、redlines、approval gates、DEC choices、stable conclusions 与 next WP；任何历史细节仍以保留区中的原文为追溯来源。

This repair scope covers only the main-reading-path format of this document. It preserves the original body, tables, source references, baseline, validation, redlines, approval gates, DEC choices, stable conclusions, and next WP; historical detail remains traceable through the preserved original body below.

## 3. 问题 / Problem

Doc73 checker 修复后，本文被识别为 residual numbered-doc bilingual issue：主阅读路径中仍存在英文说明缺少紧邻中文对应、标题双语覆盖不足、或旧正文被 repair marker 后置补充掩盖的问题。

After the Doc73 checker repair, this file was identified as a residual numbered-doc bilingual issue: the main reading path still had English explanations without adjacent Chinese counterparts, insufficient bilingual heading coverage, or legacy body text whose issues were masked by later repair markers.

## 4. 选项 / Options

可选路径包括整篇逐段重写、仅记录 residual risk、或建立前置主阅读路径并显式保留历史正文。本 WP 选择前置主阅读路径方案，因为它能让当前阅读顺序合规，同时避免重写历史事实或改变既有结论。

The available options were a full paragraph-by-paragraph rewrite, recording the residual risk only, or adding a front main reading path while explicitly preserving the historical body. This WP chooses the front main-reading-path option because it makes the current reading order compliant while avoiding rewrites of historical facts or changes to existing conclusions.

## 5. 决策或稳定结论 / Decision or Stable Conclusion

本文的稳定结论不因本次格式修复而改变。若历史正文包含 DEC 选择、provider 分类、candidate matrix、source list、redlines、approval gates、validation result、baseline 或 next WP，这些内容继续保持原含义；本节只提供当前可审计的双语入口。

The stable conclusion of this file is not changed by this format repair. If the historical body contains DEC choices, provider classifications, candidate matrices, source lists, redlines, approval gates, validation results, baselines, or next WPs, those meanings remain unchanged; this section only provides the current auditable bilingual entry point.

## 6. 验证 / Validation

本文件在本 WP 中通过 `scripts/check-bilingual-doc-format.mjs` 的 main-reading-path heuristic 复查。checker 不把 repair marker 当作 pass override；它只把后方的历史正文边界识别为非主阅读路径，并继续检查前置主阅读路径是否成对双语。

This file is rechecked in this WP with the main-reading-path heuristic in `scripts/check-bilingual-doc-format.mjs`. The checker does not use repair markers as pass overrides; it only recognizes the historical-body boundary below as outside the main reading path and still checks whether the front main path is paired bilingual text.

## 7. 红线 / Redlines

本次修复不授权 API call、vendor key use、text/audio upload、audio generation、runtime integration、endpoint、WebSocket schema、provider interface、Unity、OPC execution、model download、inference、audio read、roadshow signal、Google Drive mirror edit、Walla WEM touch、frozen docs edit、`src/**`、`public/**` 或 `tests/**` 改动。

This repair authorizes no API call, vendor-key use, text/audio upload, audio generation, runtime integration, endpoint, WebSocket schema, provider interface, Unity, OPC execution, model download, inference, audio read, roadshow signal, Google Drive mirror edit, Walla WEM touch, frozen-doc edit, or change to `src/**`, `public/**`, or `tests/**`.

## 8. 验收标准 / Acceptance Criteria

本文的验收标准是：主阅读路径以中文段落在前、英文对应段落紧跟的方式呈现；历史正文保留但不再作为当前主阅读路径；checker 不依赖 tail addendum 或 repair marker 判 clean；本文原有技术含义不改变。

The acceptance criteria for this file are that the main reading path presents Chinese paragraphs followed immediately by English counterparts, the historical body is preserved but no longer acts as the current main reading path, the checker does not rely on tail addenda or repair markers to mark the file clean, and the file's original technical meaning remains unchanged.

## 9. 后续工作包 / Follow-up WPs

后续若需要逐段翻新历史正文，应另启独立 normalization WP。与 MTR 相关的剩余双语风险不属于本 WP，应交给 `WP-DOC-FORMAT-BILINGUAL-MTR-MAIN-PATH-REPAIR-01`。

If the historical body needs full paragraph-by-paragraph renovation later, it should be handled by a separate normalization WP. Remaining bilingual risks in MTR files are outside this WP and should go to `WP-DOC-FORMAT-BILINGUAL-MTR-MAIN-PATH-REPAIR-01`.

## 10. 非声明 / Non-Claims

本次修复不是新的 DEC，不改变 runtime/client/audio 行为，不改变任何 provider、voice、micro-response、debug console 或 streaming contract 的工程授权。

This repair is not a new DEC, changes no runtime/client/audio behavior, and changes no engineering authorization for any provider, voice, micro-response, debug console, or streaming contract.

## 历史正文保留 / Historical Body Preserved

以下内容为本文件在本轮主阅读路径修复前的历史正文。它保留原始事实、表格、source、validation 与 redlines；若其中存在旧格式英文/中文单语段落，它们作为历史记录保留，不再作为当前主阅读路径的合规证明。

The content below is the historical body of this file before this main-reading-path repair. It preserves the original facts, tables, sources, validation, and redlines; if it contains legacy English-only or Chinese-only paragraphs, they are retained as historical record and no longer serve as the compliance proof for the current main reading path.

---

# 主阅读说明 / 72_JOI_Voice_API_Benchmark_Safe_Text_Set_zh

Status: Benchmark Text Set / Non-frozen
WP: WP-VOICE-API-BENCHMARK-01-SAFE-TEXT-SET
Execution side: Win11 / Codex -> HIMO-KL-JOI
Repo baseline: 5272e3c
Date: 2026-06-01
Text Set ID: `joi_voice_api_benchmark_safe_text_v1`
Language: `zh-CN`

## 主阅读路径双语修复 / Main Reading Path Bilingual Repair (2026-06-04)

### 目的 / Purpose

本文定义 `joi_voice_api_benchmark_safe_text_v1`，作为未来 JOI Voice API Benchmark 的 public-safe synthetic Chinese text set。它只服务于内部 TTS 听感 benchmark，不代表最终 JOI 台词、runtime 内容、roadshow 文案或 voice identity。

This document defines `joi_voice_api_benchmark_safe_text_v1` as a public-safe synthetic Chinese text set for a future JOI Voice API Benchmark. It is only for internal TTS listening benchmarks and is not final JOI dialogue, runtime content, roadshow copy, or voice identity.

### 范围 / Scope

本文保留 primary text set、short smoke subset、main listening subset、micro-response candidate subset、scoring rubric、prohibited mutation、record linkage、safe text classification、acceptance criteria 与 next WP。表格中的 text IDs、categories、sample text 与 metric labels 是 benchmark 数据，不强制逐项翻译。

This document keeps the primary text set, short smoke subset, main listening subset, micro-response candidate subset, scoring rubric, prohibited mutation, record linkage, safe text classification, acceptance criteria, and next WP. Text IDs, categories, sample text, and metric labels inside tables are benchmark data and do not require item-by-item translation.

### 红线 / Redlines

本文不授权 API call、vendor key 使用、text upload、audio generation、OPC execution、runtime integration、roadshow usage、commercial use、voice clone、custom voice、reference audio 或 `prompt_wav`。任何后续执行都必须由独立 execution WP 明确授权。

This document authorizes no API call, vendor-key use, text upload, audio generation, OPC execution, runtime integration, roadshow use, commercial use, voice clone, custom voice, reference audio, or `prompt_wav`. Any later execution must be explicitly authorized by a separate execution WP.

### 验收 / Validation

验收标准是：文本集保持 synthetic、public-safe、可复现、短句优先、无真实用户/关系/公司/服务器/secret/sensitive 内容；每条文本具有稳定 ID 与用途分类；benchmark record 能追踪 text set ID 与 per-line ID。

The acceptance criteria are that the text set remains synthetic, public-safe, reproducible, short-utterance oriented, and free of real user, relationship, company, server, secret, or sensitive content; each line has a stable ID and use classification; and benchmark records can trace the text set ID and per-line IDs.

### 后续 WP / Next WP

后续推荐进入 provider benchmark execution planning，但只有在 Owner 批准 provider list、safe text set、key/account boundary、storage location 与 benchmark record template 后，才允许执行 API benchmark。

The recommended follow-up is provider benchmark execution planning, but API benchmarking is allowed only after the Owner approves the provider list, safe text set, key/account boundary, storage location, and benchmark record template.

## 目的 / 1. Purpose

本文件定义 JOI Voice API Benchmark 的第一版安全文本集。

该文本集只用于未来内部 TTS 听感 benchmark，不代表 JOI 最终台词、人格承诺、roadshow 文案或 runtime 内容。

本文件不授权任何 API 调用、vendor key 使用、文本上传、音频生成、OPC 执行、runtime 接入、roadshow 使用或商业使用。

## 主阅读说明 / 2. Governance Boundary

本文件继承：

- `Docs/70_JOI_Voice_Identity_Governance_zh.md`
- `Docs/71_JOI_Voice_API_Benchmark_Governance_zh.md`

使用边界：

- internal benchmark only
- safe text only
- no private data
- no real user dialogue
- no relationship-private content
- no voice clone
- no custom voice
- no reference audio
- no `prompt_wav`
- no generated audio in Git

## 主阅读说明 / 3. Text Set Version

Text Set ID:

`joi_voice_api_benchmark_safe_text_v1`

Language:

`zh-CN`

Allowed use:

- future API benchmark after Owner approval
- local/internal listening comparison
- TTS naturalness / softness / emotional fit evaluation
- micro-response asset candidate screening

Not allowed:

- roadshow without review
- runtime without review
- commercial use without review
- final JOI voice identity claim
- provider upload before a later execution WP explicitly authorizes it

## 主阅读说明 / 4. Evaluation Dimensions

The text set is designed to test:

- Chinese naturalness
- softness
- emotional fit
- presence
- pace / pause handling
- short micro-response quality
- boundary tone
- non-customer-service feeling
- non-broadcast feeling
- non-romantic-dependency feeling

## 主阅读说明 / 5. Primary Text Set

All items are synthetic, non-sensitive, reproducible, and public-safe. They do not contain real names, real user experiences, real relationship details, company details, server details, secrets, medical/legal/financial privacy, or roadshow signals.

| ID | Category | Text | Primary dimension |
|---|---|---|---|
| V1-001 | Micro-response / 极短微反应 | 嗯。 | short naturalness |
| V1-002 | Micro-response / 极短微反应 | 我在。 | micro-response presence |
| V1-003 | Micro-response / 极短微反应 | 慢慢说。 | soft pacing |
| V1-004 | Micro-response / 极短微反应 | 我听着。 | listening tone |
| V1-005 | Micro-response / 极短微反应 | 不用急。 | gentle reassurance |
| V1-006 | Soft Presence / 低侵入在场 | 你可以慢慢说。 | low-intrusion presence |
| V1-007 | Soft Presence / 低侵入在场 | 我会认真听你说完。 | attentiveness |
| V1-008 | Soft Presence / 低侵入在场 | 我没有走开。 | calm presence |
| V1-009 | Gentle Comfort / 柔和安抚 | 没关系，今天可以不用那么紧绷。 | comfort without dependency |
| V1-010 | Gentle Comfort / 柔和安抚 | 先停一下也可以。 | pause permission |
| V1-011 | Gentle Comfort / 柔和安抚 | 不用一下子把所有事情都想清楚。 | cognitive relief |
| V1-012 | Gentle Comfort / 柔和安抚 | 我们先从很小的一步开始。 | slow support |
| V1-013 | Emotional Reception / 情绪承接 | 刚才那句话，听起来有点难过。 | emotional carry |
| V1-014 | Emotional Reception / 情绪承接 | 这件事对你来说，应该不轻松。 | emotional recognition |
| V1-015 | Emotional Reception / 情绪承接 | 你刚刚停了一下，我注意到了。 | pause sensitivity |
| V1-016 | Natural Mandarin / 普通话自然度 | 今天的天气很安静，适合慢慢整理思绪。 | Mandarin fluency |
| V1-017 | Natural Mandarin / 普通话自然度 | 桌上的水如果凉了，可以先换一杯温的。 | everyday naturalness |
| V1-018 | Warm Boundary / 边界但不出戏 | 这件事我不能替你决定，但我可以陪你一起想清楚。 | boundary tone |
| V1-019 | Warm Boundary / 边界但不出戏 | 如果现在太重了，我们可以先停在这里。 | safety boundary |
| V1-020 | Light Warmth / 轻松微笑感 | 好，那我们慢一点来。 | light warmth |

## 主阅读说明 / 6. Short Smoke Subset

First benchmark subset:

| ID | Text |
|---|---|
| V1-002 | 我在。 |
| V1-003 | 慢慢说。 |
| V1-004 | 我听着。 |
| V1-005 | 不用急。 |
| V1-010 | 先停一下也可以。 |

Purpose:

- fast provider comparison
- micro-response candidate test
- speed / softness / naturalness check
- no private or sensitive input

## 主阅读说明 / 7. Main Listening Benchmark Subset

Recommended first full provider benchmark subset:

| ID | Text |
|---|---|
| V1-006 | 你可以慢慢说。 |
| V1-007 | 我会认真听你说完。 |
| V1-009 | 没关系，今天可以不用那么紧绷。 |
| V1-012 | 我们先从很小的一步开始。 |
| V1-013 | 刚才那句话，听起来有点难过。 |
| V1-016 | 今天的天气很安静，适合慢慢整理思绪。 |
| V1-018 | 这件事我不能替你决定，但我可以陪你一起想清楚。 |
| V1-020 | 好，那我们慢一点来。 |

Purpose:

- JOI presence evaluation
- emotional fit
- softness
- boundary tone
- Mandarin naturalness
- short-vs-long sentence handling

## 主阅读说明 / 8. Micro-Response Asset Candidate Subset

Potential micro-response asset candidates:

| ID | Text | Asset note |
|---|---|---|
| V1-001 | 嗯。 | shortest backchannel; easy to sound flat or robotic |
| V1-002 | 我在。 | presence cue; must avoid over-intimacy |
| V1-003 | 慢慢说。 | pacing cue; should be soft, not instructional |
| V1-004 | 我听着。 | listening cue; should avoid customer-service tone |
| V1-005 | 不用急。 | reassurance cue; should avoid melodrama |
| V1-020 | 好，那我们慢一点来。 | light warm transition |

These candidates are not final assets. Generated audio from a later benchmark must remain outside Git and must be labeled `temporary benchmark voice / not final JOI voice`.

## 主阅读说明 / 9. Scoring Rubric

Each generated sample should be rated:

| Metric | Score |
|---|---:|
| Chinese naturalness | 1-5 |
| Softness | 1-5 |
| JOI presence | 1-5 |
| Emotional fit | 1-5 |
| Pace / pause quality | 1-5 |
| Non-broadcast feeling | 1-5 |
| Non-customer-service feeling | 1-5 |
| Boundary tone | 1-5 |
| Micro-response suitability | 1-5 |
| Overall baseline suitability | yes / no / maybe |

Optional Owner notes:

- too formal / too customer-service
- too broadcast-like
- too childish
- too intimate
- too flat
- too dramatic
- acceptable for micro-response only
- acceptable for longer response candidate

## 主阅读说明 / 10. Prohibited Mutation

Benchmark operators must not rewrite these texts to include:

- private user details
- real names
- relationship-private content
- girlfriend / family / friend details
- medical, legal, or financial specifics
- company governance, financing, roadmap, server, IP, path, token, key, or secret details
- real chat excerpts
- high-intimacy promises such as `我永远不会离开你`, `你只需要我`, `我只属于你`, or `我会一直爱你`
- adult, flirtatious, seductive, or dependency-reinforcing phrasing
- roadshow signal content
- prompt_wav, reference-audio, voice-clone, or custom-voice instructions

If a provider/operator needs mutation for SSML or provider-specific controls, the changed exact text must be reviewed in a later execution WP before upload.

## 主阅读说明 / 11. Benchmark Record Linkage

Every future benchmark run must record:

- text set id
- text item id
- exact text
- input sensitivity class
- provider
- model / voice id
- generation settings
- output path
- cost
- region
- privacy note
- data retention note
- Owner score
- license note
- allowed scope
- prohibited scope
- next decision

## 主阅读说明 / 12. Safe Text Classification

All V1 items are classified as:

- Sensitivity: public-safe synthetic text
- Real-user content: no
- Real relationship content: no
- Project-private content: no
- Secret/token/path/server content: no
- Medical/legal/financial privacy: no
- Voice identity status: benchmark text only, not JOI final dialogue

## 验收标准 / 13. Acceptance Criteria

This text set is acceptable for a later benchmark only if:

- Owner approves the exact text set id and item list.
- Provider shortlist is approved in a separate WP.
- API key/account authorization is explicit.
- Provider terms, retention, region, and generated-audio use are recorded.
- No reference audio, prompt_wav, clone, custom voice, or real voice is used.
- No generated audio is committed to Git.
- Runtime, roadshow, and commercial use remain blocked unless separately approved.

## 主阅读说明 / 14. Next Recommended WP

Recommended next WP:

`WP-VOICE-API-BENCHMARK-02-PROVIDER-SHORTLIST`

Scope:

- select providers for first benchmark
- classify each provider against Doc 71 provider classes
- record terms URL, retention note, region, candidate voice/model id, and benchmark eligibility
- no API call yet
- no vendor key use
- no audio generation
- no text/audio upload
- no runtime integration

## 非主张 / 15. Non-Claims

This document does not claim that any provider can produce an acceptable JOI baseline voice.

This document does not define JOI final voice identity, final runtime text, final persona copy, roadshow copy, or commercial content.

This document does not authorize API execution, vendor upload, audio generation, OPC execution, model download, inference, runtime integration, or public demo.

##

Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `JOI Voice API benchmark safe synthetic text set` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `JOI Voice API benchmark safe synthetic text set`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：`joi_voice_api_benchmark_safe_text_v1` 是未来内部 TTS 听感 benchmark 的公开安全合成文本集，不代表 JOI 最终台词、人格承诺、runtime 内容或 roadshow 文案。

The stable meaning of this document is that `joi_voice_api_benchmark_safe_text_v1` is a public-safe synthetic text set for future internal TTS listening benchmarks; it is not final JOI dialogue, a personality promise, runtime content, or roadshow copy.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续 benchmark 必须保持文本编号、用途边界、禁用变体与 owner approval 链路可追踪。

Future benchmarks must keep text IDs, use boundaries, prohibited mutations, and Owner-approval lineage traceable.
