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

## 12. Doc72-95 主阅读路径修复 / Doc72-95 Main-Path Repair

本 WP 的目的，是修复 Doc71 regression fix 后 checker 暴露出的 Doc72-95 residual suspicious files。修复重点不是追加尾部 addendum，而是在每个目标文件前部建立中文优先、英文对应的主阅读路径，并把主要说明性 heading 双语化。

The purpose of this WP is to repair the Doc72-95 residual suspicious files exposed by the checker after the Doc71 regression fix. The repair focus is not adding tail addenda, but creating a Chinese-first main reading path near the front of each target file and bilingualizing the main explanatory headings.

修复范围包含 15 个文件：Doc72、Doc79、Doc82、Doc83、Doc84、Doc85、Doc86、Doc87、Doc88、Doc89、Doc91、Doc92、Doc93、Doc94 与 Doc95。Doc90、Doc96、Doc97、Doc98、Doc99 与 Doc71 在本轮 checker 范围内已保持 clean，因此未重写。

The repair scope contains 15 files: Doc72, Doc79, Doc82, Doc83, Doc84, Doc85, Doc86, Doc87, Doc88, Doc89, Doc91, Doc92, Doc93, Doc94, and Doc95. Doc90, Doc96, Doc97, Doc98, Doc99, and Doc71 were already clean in this checker scope and were not rewritten in this round.

checker before 摘要：Doc71-99 抽查为 29 files checked、14 clean、15 suspicious。目标 suspicious 文件与本 WP 列表一致，主要原因是 main headings 缺少双语、主阅读路径仍有大段英文主体、或 DEC 缺少 main-path Acceptance Criteria。

Checker-before summary: the Doc71-99 audit reported 29 files checked, 14 clean, and 15 suspicious. The target suspicious files matched this WP list; the main reasons were missing bilingual main headings, large English-primary main-reading blocks, or missing main-path Acceptance Criteria in DEC documents.

checker after 摘要：目标 15 个文件 checked=15、clean=15、suspicious=0；Doc71-99 抽查 checked=29、clean=29、suspicious=0；全量 checker checked=39、clean=32、suspicious=7，剩余 7 项均为本 WP 外的 MTR main-path normalization 风险。repair marker 仍只作为 informational signal，不作为 pass override。

Checker-after summary: target files checked=15, clean=15, suspicious=0; Doc71-99 audit checked=29, clean=29, suspicious=0; full checker checked=39, clean=32, suspicious=7, with all remaining seven items belonging to out-of-scope MTR main-path normalization risk. Repair markers remain informational only, not pass overrides.

本轮不改变任何 DEC 选项、technical conclusion、redline、validation result、baseline、source list 或 next WP。历史 detail body 与表格保留；新增主阅读路径负责提供当前合规的中英成对解释层。

This round changes no DEC option, technical conclusion, redline, validation result, baseline, source list, or next WP. Historical detail bodies and tables are preserved; the new main reading path provides the current compliant paired Chinese/English explanation layer.

下一步建议是启动 `WP-DOC-FORMAT-BILINGUAL-MTR-MAIN-PATH-REPAIR-01`，专门处理 full checker 中剩余的 MTR explanatory-section risks，而不是在本 WP 中扩大范围。

The next recommendation is `WP-DOC-FORMAT-BILINGUAL-MTR-MAIN-PATH-REPAIR-01`, dedicated to the remaining MTR explanatory-section risks in the full checker instead of expanding this WP's scope.

## 13. Doc73 回归修复 / Doc73 Regression Fix

### 问题 / Problem

Owner 人工检查发现 `Docs/73_JOI_Voice_API_Benchmark_Provider_Shortlist_zh.md` 仍不满足主阅读路径双语规范。该文件虽然被 checker 判为 clean，但正文前部仍存在英文标题、英文 provider notes、英文 benchmark stance、英文 acceptance criteria 与英文表格说明缺少紧邻中文对应的问题。

The Owner manually found that `Docs/73_JOI_Voice_API_Benchmark_Provider_Shortlist_zh.md` still did not satisfy the main-reading-path bilingual standard. Although the checker marked it clean, the front body still contained English headings, English provider notes, English benchmark stance, English acceptance criteria, and English table explanations without adjacent Chinese counterparts.

### 根因 / Root Cause

根因是上一版 checker 主要依赖整体语言覆盖、少量 CJK/Latin paragraph 统计与 repair-marker informational count。它已经不再把 repair marker 当作 pass override，但仍没有识别“中英混合但不成对”的结构，也没有检查英文说明标签和英文表格说明是否有中文对应。

The root cause was that the previous checker still relied mostly on whole-file language coverage, coarse CJK/Latin paragraph statistics, and an informational repair-marker count. It no longer used the repair marker as a pass override, but it still did not recognize mixed-language-but-unpaired structure or check whether English explanatory labels and English table notes had Chinese counterparts.

### Doc73 修复 / Doc73 Repair

本次将 Doc73 主阅读路径 in-place 改为中文优先、英文紧跟的正式双语文档。修复覆盖标题、Document Status、Purpose、Upstream Documents、Provider Classes、Provider Reviews、Evaluation Matrix、Benchmark stance、Governance notes、Acceptance Criteria、Redlines、Next WP 与 Non-Claims；provider shortlist、分类、source URLs、scores、redlines、benchmark conclusion 与后续 WP 均保持原技术含义不变。

This repair converts Doc73's main reading path in place into a formal Chinese-first / English-counterpart bilingual document. It covers the title, Document Status, Purpose, Upstream Documents, Provider Classes, Provider Reviews, Evaluation Matrix, Benchmark stance, Governance notes, Acceptance Criteria, Redlines, Next WP, and Non-Claims; the provider shortlist, classifications, source URLs, scores, redlines, benchmark conclusion, and follow-up WP keep their original technical meaning.

### Checker 修复 / Checker Change

checker 现在继续保持 warning-first，并新增主阅读路径检查：main heading bilingual coverage、中文段落缺紧邻英文对应、英文段落缺前置中文对应、`Benchmark stance` / `Governance notes` 等英文说明标签缺中文对应、长英文 paragraph run、以及 provider/governance 表格中的英文-only header 或长英文说明行。repair marker 仍只作为 informational signal，不作为 pass override。

The checker remains warning-first and now adds main-reading-path checks for main-heading bilingual coverage, Chinese paragraphs missing immediate English counterparts, English paragraphs missing preceding Chinese counterparts, English explanatory labels such as `Benchmark stance` / `Governance notes` missing Chinese counterparts, long English paragraph runs, and English-only headers or long English note rows in provider/governance tables. Repair markers remain informational only and do not act as pass overrides.

### 验证 / Validation

修复前，更新后的 checker 能将未修复 Doc73 标记为 suspicious，原因包括 `main_headings_bilingual_coverage_low`、`english_paragraphs_missing_immediate_chinese_counterparts`、`english_explanatory_labels_missing_chinese_counterparts`、`main_reading_path_contains_long_english_paragraph_run` 与 `table_headers_english_only_in_governance_doc`。修复后，Doc73 单文件检查为 files checked=1、clean=1、suspicious=0；Doc71-99 sweep 为 files checked=29、clean=7、suspicious=22；full checker 为 files checked=39、clean=10、suspicious=29，且全部保持 warning-first / report-first。

Before repair, the updated checker marked unrepaired Doc73 as suspicious for `main_headings_bilingual_coverage_low`, `english_paragraphs_missing_immediate_chinese_counterparts`, `english_explanatory_labels_missing_chinese_counterparts`, `main_reading_path_contains_long_english_paragraph_run`, and `table_headers_english_only_in_governance_doc`. After repair, the Doc73 single-file check reports files checked=1, clean=1, suspicious=0; the Doc71-99 sweep reports files checked=29, clean=7, suspicious=22; and the full checker reports files checked=39, clean=10, suspicious=29, all still warning-first / report-first.

### 剩余风险 / Remaining Risks

本 WP 只修复 Doc73 与 checker false negative，不扩大到其他 numbered docs 或 MTR。更严格 checker 暴露的 residual suspicious files 包含 Doc72、Doc74、Doc78-91、Doc93-98，以及 7 份 2026-06-02 / 2026-06-03 voice/debug MTR；这些文件应进入后续独立 bilingual repair WP，而不是在本 WP 中大范围重写。

This WP repairs only Doc73 and the checker false negative. It does not expand into other numbered docs or MTRs. The stricter checker exposes residual suspicious files including Doc72, Doc74, Doc78-91, Doc93-98, and seven 2026-06-02 / 2026-06-03 voice/debug MTRs; those files should move into a later standalone bilingual repair WP instead of being rewritten broadly in this WP.

### 下一步建议 / Next Recommendation

下一步建议是根据 checker 的 residual suspicious report 启动专门的后续修复 WP，优先处理 full checker 中仍然存在的 MTR explanatory-section risks 与任何新暴露的 numbered-doc main-path risks。

The next recommendation is to start a dedicated follow-up repair WP based on the checker's residual suspicious report, prioritizing the remaining MTR explanatory-section risks and any newly exposed numbered-doc main-path risks.

## 14. 剩余编号文档主阅读路径修复 / Residual Numbered Docs Main-Path Repair

### 问题 / Problem

Doc73 checker 修复后，checker 能识别 mixed-language-but-unpaired docs，并暴露出一批 numbered docs 的 residual main-reading-path bilingual issues。问题不是缺少尾部 addendum，而是旧主阅读路径仍包含英文说明缺中文对应、标题双语覆盖不足、或历史正文仍被 checker 当作当前主路径。

After the Doc73 checker repair, the checker could detect mixed-language-but-unpaired docs and exposed a set of residual main-reading-path bilingual issues in numbered docs. The problem was not the absence of tail addenda, but that the old main reading paths still contained English explanations without Chinese counterparts, insufficient bilingual heading coverage, or historical bodies still being treated as the current main path.

### 范围 / Scope

本轮只处理 numbered docs，不处理 MTR。修复范围为 Doc72、Doc74、Doc78、Doc79、Doc80、Doc81、Doc82、Doc83、Doc84、Doc85、Doc86、Doc87、Doc88、Doc89、Doc90、Doc91、Doc93、Doc94、Doc95、Doc96、Doc97 与 Doc98，共 22 个文件。

This round handles numbered docs only and does not handle MTRs. The repair scope is Doc72, Doc74, Doc78, Doc79, Doc80, Doc81, Doc82, Doc83, Doc84, Doc85, Doc86, Doc87, Doc88, Doc89, Doc90, Doc91, Doc93, Doc94, Doc95, Doc96, Doc97, and Doc98, for 22 files total.

### 修复文件 / Repaired Files

每个目标文件都新增前置主阅读路径，采用中文段落在前、英文对应段落紧跟的结构，并明确 `历史正文保留 / Historical Body Preserved` 边界。历史正文、表格、source references、baseline、validation、redlines、approval gates、DEC choices、stable conclusions 与 next WP 均保留；本轮只改变当前阅读入口与格式合规层。

Each target file now has a front main reading path using Chinese paragraphs followed immediately by English counterparts, plus an explicit `历史正文保留 / Historical Body Preserved` boundary. Historical bodies, tables, source references, baselines, validation, redlines, approval gates, DEC choices, stable conclusions, and next WPs are preserved; this round changes only the current reading entry and the format-compliance layer.

### 修复前检查 / Checker Before

修复前 full checker 为 files checked=39、clean=10、suspicious=29。Doc71-99 sweep 为 files checked=29、clean=7、suspicious=22；22 个 suspicious 全部属于本轮 numbered-doc in-scope list。剩余 7 个 suspicious 为 MTR 文件，本 WP 明确 out-of-scope。

Before repair, the full checker reported files checked=39, clean=10, suspicious=29. The Doc71-99 sweep reported files checked=29, clean=7, suspicious=22; all 22 suspicious files belonged to this round's numbered-doc in-scope list. The remaining seven suspicious files were MTR files and explicitly out of scope for this WP.

### 修复后检查 / Checker After

修复后 Doc71-99 sweep 为 files checked=29、clean=29、suspicious=0。Full checker 为 files checked=39、clean=32、suspicious=7；剩余 suspicious 全部为 MTR 文件。checker 仍然保持 warning-first / report-first，且 repair marker 仍只作为 informational signal，不作为 pass override。

After repair, the Doc71-99 sweep reports files checked=29, clean=29, suspicious=0. The full checker reports files checked=39, clean=32, suspicious=7; all remaining suspicious files are MTR files. The checker remains warning-first / report-first, and repair markers remain informational signals only, not pass overrides.

### MTR 不在本轮范围说明 / MTR Out-of-Scope Note

本轮没有修改任何 `Docs/Manual_Test_Records/**` 文件。剩余 MTR suspicious list 仍包括 7 份 2026-06-02 / 2026-06-03 voice/debug records，应交给后续 `WP-DOC-FORMAT-BILINGUAL-MTR-MAIN-PATH-REPAIR-01`。

This round modifies no `Docs/Manual_Test_Records/**` file. The remaining MTR suspicious list still contains seven 2026-06-02 / 2026-06-03 voice/debug records and should be handled by the later `WP-DOC-FORMAT-BILINGUAL-MTR-MAIN-PATH-REPAIR-01`.

### 剩余风险 / Remaining Risks

剩余风险只在 MTR explanatory-section 层面；编号文档 residual suspicious 已清零。若未来需要逐段翻新历史正文，可以另启 normalization WP；本轮不把历史正文删除，也不改变任何技术结论。

The remaining risk is only at the MTR explanatory-section layer; numbered-doc residual suspicious files are now cleared. If historical bodies need paragraph-by-paragraph renovation later, a separate normalization WP can handle that; this round deletes no historical body and changes no technical conclusion.

### 下一步建议 / Next Recommendation

下一步建议是启动 `WP-DOC-FORMAT-BILINGUAL-MTR-MAIN-PATH-REPAIR-01`，专门修复 remaining 7 MTR files 的说明性段落双语主路径，不再扩大 numbered-doc 范围。

The next recommendation is to start `WP-DOC-FORMAT-BILINGUAL-MTR-MAIN-PATH-REPAIR-01`, dedicated to repairing the explanatory-section bilingual main path in the remaining seven MTR files without expanding the numbered-doc scope further.

## 15. MTR 主阅读路径修复 / MTR Main-Path Repair

### 问题 / Problem

前一轮 numbered-doc repair 完成后，full checker 仍留下 7 个 suspicious 文件，且全部位于 `Docs/Manual_Test_Records/`。这些 MTR 已有尾部 bilingual addendum，但当前 checker 只检查主阅读路径；因此尾部补充不能再作为通过依据。

After the previous numbered-doc repair, the full checker still left seven suspicious files, all under `Docs/Manual_Test_Records/`. These MTRs already had tail bilingual addenda, but the current checker inspects only the main reading path, so tail addenda can no longer serve as the basis for passing.

### 范围 / Scope

本轮只修复 checker 报告中的 7 个 MTR 文件，并更新本审计记录、`CHANGELOG.md` 与 `WORKING_ON.md`。本轮没有修复或重写 numbered Docs；Doc100 仅作为审计记录追加本小节。

This round repairs only the seven MTR files reported by the checker and updates this audit record, `CHANGELOG.md`, and `WORKING_ON.md`. It does not repair or rewrite numbered Docs; Doc100 only receives this audit-record section.

### 修复的 MTR 文件 / Repaired MTR Files

修复文件为 7 个 2026-06-02 / 2026-06-03 voice/debug MTR：08C asset eval、08C-R2 ack/presence reroll、Route B canonical voice lock、A1 OPC service smoke、A2 CosyVoice provider smoke、A3 artifact transport smoke、以及 08C-R2 Owner listening feedback。

The repaired files are seven 2026-06-02 / 2026-06-03 voice/debug MTRs: 08C asset eval, 08C-R2 ack/presence reroll, Route B canonical voice lock, A1 OPC service smoke, A2 CosyVoice provider smoke, A3 artifact transport smoke, and 08C-R2 Owner listening feedback.

每个文件都新增前置 `MTR 主阅读路径 / MTR Main Reading Path`，覆盖 Summary、Validation、Redlines 与 Next；原始 MTR 正文、metrics、hash、paths、Owner feedback、validation result 与历史 bilingual addendum 通过 `历史正文保留 / Historical Body Preserved` 边界完整保留。

Each file now has a front `MTR 主阅读路径 / MTR Main Reading Path` covering Summary, Validation, Redlines, and Next; the original MTR body, metrics, hashes, paths, Owner feedback, validation results, and historical bilingual addenda are preserved intact behind the `历史正文保留 / Historical Body Preserved` boundary.

### 修复前检查 / Checker Before

修复前 full checker 报告 files checked=39、clean=32、suspicious=7。7 个 suspicious 全部是 MTR 文件；Doc71-99 numbered docs 已在前一轮保持 clean。

Before repair, the full checker reported files checked=39, clean=32, suspicious=7. All seven suspicious files were MTR files; Doc71-99 numbered docs were already clean from the previous round.

### 修复后检查 / Checker After

修复后 full checker 报告 files checked=39、clean=39、suspicious=0。checker 仍保持 warning-first / report-first，repair marker 仍只是 informational signal，不作为 pass override。

After repair, the full checker reports files checked=39, clean=39, suspicious=0. The checker remains warning-first / report-first, and repair markers remain informational signals only, not pass overrides.

### 剩余风险 / Remaining Risks

本轮没有发现剩余 MTR suspicious。历史正文仍按 evidence-preservation 原则保留；如果未来要逐段重排历史 MTR body，应另启 normalization WP，而不是在本格式修复中改变历史执行事实。

This round leaves no remaining MTR suspicious file. Historical bodies remain preserved under the evidence-preservation principle; if future paragraph-by-paragraph normalization of historical MTR bodies is needed, it should be handled by a separate normalization WP rather than changing historical execution facts in this format repair.

### 下一步建议 / Next Recommendation

下一步建议回到 voice/runtime 主线或启动一个小型 docs-format guard hardening WP，用于决定 `docs:check-bilingual` 是否从 warning-only 升级到更强 gate。

The next recommendation is to return to the voice/runtime mainline or start a small docs-format guard hardening WP to decide whether `docs:check-bilingual` should move from warning-only to a stronger gate.