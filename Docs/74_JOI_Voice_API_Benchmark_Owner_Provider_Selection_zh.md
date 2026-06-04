# Doc 74 — JOI Voice API Benchmark Owner Provider Selection / JOI 语音 API Benchmark Owner Provider 选择

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc file | `Docs/74_JOI_Voice_API_Benchmark_Owner_Provider_Selection_zh.md` |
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

本文件的目的，是记录 `Owner provider selection record` 的稳定治理含义，并在不改变历史技术结论的前提下，使当前读者能先看到成对的中文正文与英文对应段落。

The purpose of this file is to record the stable governance meaning of the Owner provider selection record, while letting current readers first see paired Chinese body text and English counterpart paragraphs without changing the historical technical conclusion.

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

# 74_JOI_Voice_API_Benchmark_Owner_Provider_Selection_zh

Status: Owner Selection Record / Non-frozen
WP: WP-VOICE-API-BENCHMARK-02B-OWNER-PROVIDER-SELECTION
Execution side: Win11 / Codex -> HIMO-KL-JOI
Repo baseline: b84e1e3
Date: 2026-06-01
Decision class: docs-only Owner selection record / NOT API authorization / NOT runtime authorization

## 1. Purpose

本文件记录 Owner 对第一轮 JOI Voice API Benchmark provider 的选择。

本文件不授权任何 API 调用、vendor key 使用、文本上传、音频生成、OPC 执行、runtime 接入、roadshow 使用或商业使用。

本文件只允许被选 provider 进入下一步 benchmark approval / setup planning。

## 2. Upstream Documents

本文件继承：

- `Docs/70_JOI_Voice_Identity_Governance_zh.md`
- `Docs/71_JOI_Voice_API_Benchmark_Governance_zh.md`
- `Docs/72_JOI_Voice_API_Benchmark_Safe_Text_Set_zh.md`
- `Docs/73_JOI_Voice_API_Benchmark_Provider_Shortlist_zh.md`

## 3. Owner Selected Providers

第一轮 internal listening benchmark approval planning 选择：

1. Azure Neural TTS
2. OpenAI TTS
3. Alibaba Qwen-TTS / Realtime
4. ElevenLabs

这些 provider 只被批准进入下一步 `WP-VOICE-API-BENCHMARK-03-FIRST-INTERNAL-SMOKE-APPROVAL` 的准备和审批讨论。

本文件不批准实际 API call，不批准 vendor key 使用，不批准上传 Doc 72 文本，不批准生成音频。

## 4. Deferred / Swap-in Providers

暂缓：

1. MiniMax
2. BytePlus / 火山

暂缓原因：

- 可作为中文情绪表达上限方向的替补。
- 第一轮先控制 provider 数量，避免 benchmark 过大。
- 等第一轮结果出来后，再决定是否加入第二批 benchmark。
- 进入第二批前仍需确认 no-reference/default/preset voice route、terms、privacy、region、cost、generated-audio storage rights 和 Owner approval。

## 5. Selection Rationale

### 5.1 Azure Neural TTS

选择原因：

- 中文 TTS 成熟。
- SSML / speaking rate / style 控制能力强。
- 企业级治理、文档和条款相对清晰。
- 适合做稳定 benchmark reference。

约束：

- 只允许 prebuilt neural voice / provider default voice。
- 不允许 custom neural voice / personal voice。
- 不允许 reference audio、real voice、prompt_wav 或 clone route。

### 5.2 OpenAI TTS

选择原因：

- 与未来 realtime/runtime voice route 相关。
- 适合评估未来 JOI realtime architecture 方向。
- built-in voice route 简洁，适合第一轮 micro-response / latency-adjacent 对照。

约束：

- 只允许 built-in voice / text-only route。
- 不允许 custom voice、sample audio、reference audio 或 private text。
- 中文自然度和 JOI presence fit 必须由 Owner 听感验证。

### 5.3 Alibaba Qwen-TTS / Realtime

选择原因：

- 中文生态相关性强。
- 与 Qwen 语音路线可能有后续战略价值。
- 适合比较中文自然度、情绪表达和 realtime route。

约束：

- 只允许 system/default/preset voice text-only route。
- 不允许 voice enrollment、voice cloning、voice design、reference audio 或 prompt voice。
- Region、data storage、terms、pricing 和 generated-audio local storage rights 必须在下一 WP 记录。

### 5.4 ElevenLabs

选择原因：

- 听感上限可能较高。
- 可作为国际高质量 TTS benchmark 对照。
- 适合 micro-response asset 候选短句的 expressive benchmark。

约束：

- 只允许 stock/provider/library voice。
- 不允许 instant/professional voice cloning、voice design、自定义声音或上传参考音频。
- 需特别注意中文质量、voice provenance、terms、成本、retention 和输出用途。

## 6. Scope Boundary

本轮选择只允许进入：

`WP-VOICE-API-BENCHMARK-03-FIRST-INTERNAL-SMOKE-APPROVAL`

不允许：

- API call
- vendor key use
- generated audio
- text/audio upload
- OPC execution
- roadshow use
- runtime use
- commercial use
- custom voice
- voice clone
- reference audio
- prompt_wav
- real user audio
- real user text
- private JOI text

## 7. Required Next Approval

下一 WP 必须在实际调用 API 前确认：

- provider account / key 是否可用且由 Owner 明确授权。
- cost boundary / spending ceiling。
- exact provider subset：是否四个都跑，或缩窄为 Azure + OpenAI first。
- exact voice/model route：必须 default/preset/no-reference。
- safe text subset：必须来自 Doc 72，且不得改写成敏感文本。
- output storage path：必须 outside Git。
- generated audio 不进 Git。
- provider terms checked。
- privacy / retention / region notes recorded。
- no private text upload。
- no real audio upload。
- Owner approval for first smoke。

## 8. HARD STOP Conditions

下一步必须 HARD STOP 如果：

- provider requires custom voice / clone。
- provider requires reference audio。
- provider requires prompt_wav。
- vendor key is unavailable, unauthorized, or exposed。
- safe text would be changed into sensitive/private/project text。
- generated audio would enter Git。
- API terms are unclear for internal benchmark。
- generated-audio storage rights are unclear。
- runtime / roadshow / commercial use is requested。
- any real user text/audio or relationship-private content would be uploaded。

## 9. Provider Status Summary

| Provider | Owner status | Allowed next step | Not allowed |
|---|---|---|---|
| Azure Neural TTS | selected | Smoke approval planning | custom/personal voice, reference audio, runtime |
| OpenAI TTS | selected | Smoke approval planning | custom voice, sample audio, runtime |
| Alibaba Qwen-TTS / Realtime | selected | Smoke approval planning | voice clone/enrollment/design, runtime |
| ElevenLabs | selected | Smoke approval planning | clone/design/reference audio, runtime |
| MiniMax | deferred | second-batch consideration | first smoke without Owner re-selection |
| BytePlus / 火山 | deferred | second-batch consideration | first smoke without Owner re-selection |

## 10. Next Recommended WP

`WP-VOICE-API-BENCHMARK-03-FIRST-INTERNAL-SMOKE-APPROVAL`

Goal:

- confirm final provider subset;
- confirm safe text subset;
- confirm cost boundary;
- confirm output storage;
- confirm API key handling;
- confirm provider terms/retention/region fields;
- still no generated audio until approval is complete.

## 11. Acceptance Criteria

This WP is complete when:

- Owner-selected provider list is recorded.
- Deferred/swap-in provider list is recorded.
- Selection rationale and per-provider constraints are recorded.
- Scope boundary and HARD STOP conditions are explicit.
- Next WP is named.
- No API call occurred.
- No vendor key was used.
- No text/audio upload occurred.
- No audio was generated.
- No OPC execution occurred.
- No runtime integration occurred.

## 12. Redlines Confirmed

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
| No `package.json`, `package-lock.json`, `tsconfig.json` modification | yes |
| No frozen Docs 00-26 modification | yes |
| No `DECISION_LOG.md` modification | yes |
| No Google Drive mirror edit | yes |
| Walla WEM untouched | yes |

## 13. Non-Claims

This document is an Owner selection record only.

It is not vendor contract approval, API execution approval, key-use approval, privacy approval, generated-audio use approval, runtime approval, roadshow approval, commercial approval, or final JOI voice identity approval.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `Owner-selected API benchmark provider path` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `Owner-selected API benchmark provider path`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：Owner provider selection 只锁定未来 benchmark 的 provider entry path，不越权生成音频或把任何 provider 设为 JOI baseline。

The stable meaning of this document is that Owner provider selection locks only the provider entry path for a future benchmark; it does not generate audio or promote any provider to the JOI baseline.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续执行必须保留 safe text、stock/default voice、provider terms 与 storage policy 的逐项证据。

Follow-up execution must retain itemized evidence for safe text, stock/default voice, provider terms, and storage policy.
