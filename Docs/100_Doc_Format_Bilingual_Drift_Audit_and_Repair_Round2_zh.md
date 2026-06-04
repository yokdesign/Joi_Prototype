# Doc 100 — 第二轮文档双语格式漂移审计与修复 / Round 2 Documentation Bilingual Format Drift Audit and Repair

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/100_Doc_Format_Bilingual_Drift_Audit_and_Repair_Round2_zh.md` |
| WP | `WP-DOC-FORMAT-BILINGUAL-DRIFT-AUDIT-AND-REPAIR-02-DOC71-99` |
| Status | Operational · Docs-only format audit / repair · Non-frozen |
| Applicable Base | `3f8e072` |
| Date | 2026-06-04（UTC+8） |
| Execution side | Win11 / Codex Goal Mode → HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | Docs hygiene / format repair · NOT DEC |
| Runtime impact | None |

## 1. 目的 / Purpose

本记录扩展 Doc99 的第一轮修复范围，从 Doc71 起重新审计 numbered docs、近期 voice/debug MTR、以及 Voice Assets README 的双语正文覆盖。目标是把最近 voice / debug / governance 文档的格式漂移收束到可审计、可追踪、可自动提示的状态。

This record extends the first-round repair scope from Doc99 by re-auditing numbered docs starting at Doc71, recent voice/debug MTRs, and the Voice Assets README for bilingual body coverage. The goal is to bring recent voice/debug/governance documentation drift into an auditable, traceable, and automatically reportable state.

## 2. 范围 / Scope

审计范围包含 `Docs/71_*.md` 到 `Docs/99_*.md` 共 29 个 numbered docs，`Docs/Voice_Assets/README.md`，以及 2026-06-02 / 2026-06-03 的 7 份 voice / micro-response / debug 相关 MTR。总审计文件数为 37。

The audit scope contains 29 numbered docs from `Docs/71_*.md` through `Docs/99_*.md`, `Docs/Voice_Assets/README.md`, and seven 2026-06-02 / 2026-06-03 voice / micro-response / debug related MTRs. The total audited file count is 37.

## 3. 严格双语标准 / Strict Bilingual Standard

正式 governance、DEC、plan、review、runbook、license review 与 governance-adjacent 文档正文必须中文段落后紧跟英文对应段落。标题应使用双语，例如 `问题 / Problem`；DEC 文档必须覆盖双语 Problem、Options、Decision、Redlines、Acceptance Criteria 与 Follow-up WPs。

Formal governance, DEC, plan, review, runbook, license review, and governance-adjacent body text must place a Chinese paragraph immediately next to its English counterpart. Headings should be bilingual, such as `问题 / Problem`; DEC documents must include bilingual Problem, Options, Decision, Redlines, Acceptance Criteria, and Follow-up WPs coverage.

MTR 可保留紧凑指标表、路径、hash、命令、JSON 字段与 artifact ID，但 Summary、Validation、Redlines、Limitations 与 Next WP 等解释性段落应采用双语。代码块、命令、路径、commit hash、JSON 字段、model id、license id 与 error code 不强制翻译。

MTRs may keep compact metric tables, paths, hashes, commands, JSON fields, and artifact IDs concise, but explanatory Summary, Validation, Redlines, Limitations, and Next WP sections should be bilingual. Code blocks, commands, paths, commit hashes, JSON fields, model IDs, license IDs, and error codes do not require forced translation.

## 4. 审计文件 / Audited Files

本轮审计的 numbered docs 为 Doc71 到 Doc99。它们覆盖 API benchmark governance、safe text set、provider shortlist、Owner provider selection、OPC clone smoke、canonical reference planning、voice runtime integration、console UI/UX、WEM compatibility、A4-A5 voice streaming plans、micro-response registry/provider/mixer/AEC/scheduling/metrics/debug observer DEC，以及第一轮格式修复记录。

The numbered docs audited in this round are Doc71 through Doc99. They cover API benchmark governance, the safe text set, provider shortlist, Owner provider selection, OPC clone smoke, canonical reference planning, voice runtime integration, console UI/UX, WEM compatibility, A4-A5 voice streaming plans, micro-response registry/provider/mixer/AEC/scheduling/metrics/debug observer DECs, and the first-round format repair record.

本轮还审计了 7 份近期 voice/debug MTR 与 `Docs/Voice_Assets/README.md`。这些文件在上一轮已有说明性双语覆盖或 README paired rewrite，本轮未对它们再次追加内容。

This round also audited seven recent voice/debug MTRs and `Docs/Voice_Assets/README.md`. These files already had explanatory bilingual coverage or a paired README rewrite from the previous round, so this round did not append more content to them.

## 5. 修复文件 / Repaired Files

本轮对 Doc71 到 Doc99 共 29 个 numbered docs 追加 `Round 2 Strict Bilingual Restatement / 第二轮严格双语重述`。该修复方式保留原文与历史结果，并为每份文档补充双语 Problem、Options or Plan Boundary、Decision or Stable Conclusion、Redlines、Acceptance Criteria 与 Follow-up WPs。

This round appends `Round 2 Strict Bilingual Restatement / 第二轮严格双语重述` to 29 numbered docs from Doc71 through Doc99. This repair method preserves the original body and historical results while adding bilingual Problem, Options or Plan Boundary, Decision or Stable Conclusion, Redlines, Acceptance Criteria, and Follow-up WPs to each document.

## 6. 跳过文件及原因 / Skipped Files and Reasons

本轮主要审计范围内没有因 frozen restriction 被跳过的 tracked file。7 份近期 MTR 与 `Docs/Voice_Assets/README.md` 被归类为 “already repaired / already sufficiently covered”：它们在 Doc99 第一轮修复后已具备解释性双语覆盖，因此本轮只记录审计结论，不重复追加。

No tracked file in the primary audit scope was skipped due to frozen restrictions. The seven recent MTRs and `Docs/Voice_Assets/README.md` are classified as “already repaired / already sufficiently covered”: after the Doc99 first-round repair, they already had explanatory bilingual coverage, so this round records the audit conclusion without duplicative appendices.

`Docs/00_*` 到 `Docs/26_*` 属于 frozen docs，不在本轮修复范围。`Docs/Manus_Reports/Walla*WEM*.md` 是 Owner-domain untracked exception，本轮完全未读取、未修改、未 staging。

`Docs/00_*` through `Docs/26_*` are frozen docs and are outside this repair scope. `Docs/Manus_Reports/Walla*WEM*.md` is the Owner-domain untracked exception and was not read, modified, or staged.

## 7. 常见漂移模式 / Common Drift Patterns

本轮发现的常见漂移模式包括：英文主体但中文不足、中文主体但英文不足、只有标题或字段名双语而正文未成对、DEC 章节没有双语 Problem / Options / Decision / Redlines / Acceptance Criteria 覆盖、以及 MTR 的说明段落不稳定双语。

Common drift patterns found in this round include English-primary body text with insufficient Chinese, Chinese-primary body text with insufficient English, heading-only or field-name-only bilingualism without paired body text, DEC sections lacking bilingual Problem / Options / Decision / Redlines / Acceptance Criteria coverage, and MTR explanatory sections with inconsistent bilingual coverage.

## 8. 剩余风险 / Remaining Risks

本轮采取 append-only canonical restatement，以避免重写历史文档和改变既有结论。因此，某些原始段落本身仍保留历史格式；当前合规解释层位于每份文档末尾的 Round 2 restatement。未来若 Owner 需要逐段全量重排，应作为独立 doc-normalization WP 执行。

This round uses append-only canonical restatement to avoid rewriting historical documents or changing existing conclusions. Therefore, some original paragraphs retain their historical format; the current compliant explanation layer is the Round 2 restatement appended to each document. If the Owner later wants full paragraph-by-paragraph normalization, it should be handled as a separate doc-normalization WP.

## 9. 防漂移检查建议 / Recommendation for Lint Guard

建议新增 warning-first checker：默认检查 Doc71 onward、formal DEC docs、governance/design/review/runbook docs、MTR explanatory sections 与 Voice Assets README；跳过 code fences、JSON files、paths、commands、hashes、model names、license IDs 与 compact metric tables。初版只输出 report，不阻断 `after:verify`。

The recommendation is to add a warning-first checker: by default it should inspect Doc71 onward, formal DEC docs, governance/design/review/runbook docs, MTR explanatory sections, and Voice Assets README, while skipping code fences, JSON files, paths, commands, hashes, model names, license IDs, and compact metric tables. The first version should report warnings only and should not block `after:verify`.

## 10. 红线 / Redlines

本轮不改变任何技术决策，不更新 `DECISION_LOG.md`，不改 runtime behavior，不改 WebSocket schema，不新增 endpoint，不接 Unity，不触 OPC，不执行 inference，不生成或读取 audio，不访问 `/data/joi-voice-lab/**`，不触 Walla WEM，不直接编辑 Google Drive mirror。

This round changes no technical decision, does not update `DECISION_LOG.md`, changes no runtime behavior, changes no WebSocket schema, adds no endpoint, connects no Unity surface, touches no OPC, runs no inference, generates or reads no audio, accesses no `/data/joi-voice-lab/**`, touches no Walla WEM, and edits no Google Drive mirror directly.

## 11. Doc71 回归修复记录 / Doc71 Regression Correction Note

Owner 人工验证发现，Doc71 在上一轮治理后仍然不合规：主阅读路径的前部仍是英文主体，尾部才追加 bilingual repair marker。该状态不满足“正文主体段落必须中英成对出现”的规范，因为读者首先看到的治理正文仍不是中文优先、英文对应的正式文档。

The Owner manually verified that Doc71 remained non-compliant after the previous governance round: the main reading path still began with an English-primary body, and the bilingual repair marker appeared only at the tail. That state does not satisfy the rule that body paragraphs must appear as Chinese/English pairs, because the first governance body seen by a reader was still not Chinese-first with English counterparts.

根因是 `scripts/check-bilingual-doc-format.mjs` 将 explicit bilingual repair marker / addendum 当作 pass override：一旦 marker 存在，脚本直接把文件标记为 covered，而没有继续检查 marker 之前的主阅读路径。这造成了 Doc71 “前文未修、尾部已补、checker 仍通过”的 false negative。

The root cause was that `scripts/check-bilingual-doc-format.mjs` treated explicit bilingual repair markers/addenda as a pass override: once a marker existed, the script marked the file as covered and did not keep checking the main reading path before the marker. This created the false negative where Doc71 had an unrepaired front body, an appended repair tail, and a passing checker result.

本回归修复将 Doc71 原文主路径 in-place 改为中文优先、英文紧跟的双语文档，并移除对尾部 addendum 的依赖。provider classes、candidate matrix、benchmark levels、redlines、approval gates、official sources、baseline facts 与 next WP 均保持原技术含义不变。

This regression fix rewrites Doc71's main path in place into a Chinese-first document with immediate English counterparts, removing reliance on a tail addendum. Provider classes, the candidate matrix, benchmark levels, redlines, approval gates, official sources, baseline facts, and next WP preserve their original technical meaning.

checker 同步改为 warning-first main-reading-path heuristic：repair marker 只作为 informational signal 计数，不能再让文件直接 pass。若 marker 前的主体存在大段英文/中文单语正文、只有标题双语、或 addendum-only 修复形态，checker 会标记 suspicious。

The checker is updated into a warning-first main-reading-path heuristic: repair markers are counted only as informational signals and can no longer make a file pass directly. If the body before the marker contains large monolingual English/Chinese blocks, heading-only bilingualism, or an addendum-only repair shape, the checker marks the file as suspicious.

剩余风险是 Doc72-99 中仍可能存在类似 append-only repair pattern。它们不在本回归修复的重写范围内；本 WP 只修 Doc71 与 checker false negative，并把剩余风险交给后续校准/逐文档 normalization WP。

The remaining risk is that Doc72-99 may still contain similar append-only repair patterns. They are outside the rewrite scope of this regression fix; this WP fixes only Doc71 and the checker false negative, and leaves the remaining risk to a later calibration or per-document normalization WP.
