# Doc 101 — 文档双语格式轻量检查方案 / Lightweight Bilingual Documentation Format Lint Guard Plan

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/101_Doc_Format_Bilingual_Lint_Guard_Plan_zh.md` |
| WP | `WP-DOC-FORMAT-BILINGUAL-LINT-GUARD-PLAN` |
| Status | Operational · Warning-first lint guard plan · Non-frozen |
| Applicable Base | `3f8e072` |
| Date | 2026-06-04（UTC+8） |
| Execution side | Win11 / Codex Goal Mode → HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | Governance tooling plan · NOT runtime DEC |
| Runtime impact | None |

## 1. 检查什么 / What to Check

检查器应默认覆盖 Doc71 onward numbered docs、formal DEC docs、formal governance/design/review/runbook docs、近期 voice/debug MTR explanatory sections，以及 `Docs/Voice_Assets/README.md`。检查重点是标题是否双语、正文是否有中文段落与 English paragraph 成对覆盖、DEC 是否有 Problem / Options / Decision / Redlines / Acceptance Criteria / Follow-up WPs 双语覆盖。

The checker should cover Doc71-onward numbered docs, formal DEC docs, formal governance/design/review/runbook docs, recent voice/debug MTR explanatory sections, and `Docs/Voice_Assets/README.md` by default. It should focus on bilingual headings, paired Chinese and English body coverage, and DEC coverage for Problem / Options / Decision / Redlines / Acceptance Criteria / Follow-up WPs.

MTR 的 Summary、Validation、Redlines、Limitations 与 Next WP 等说明性段落应被检查；metric tables、artifact tables、hash/path/command/code snippets 不应被当作自然语言段落强制翻译。

For MTRs, Summary, Validation, Redlines, Limitations, and Next WP explanatory sections should be checked; metric tables, artifact tables, hashes, paths, commands, and code snippets should not be treated as natural-language paragraphs requiring translation.

## 2. 不检查什么 / What Not to Check

检查器不应检查 code fences、JSON files、paths、commands、commit hashes、model names、license IDs、error codes、compact metric tables、audio/model binary metadata、frozen docs unless explicitly authorized，以及 Owner-domain Walla WEM untracked report。

The checker should not inspect code fences, JSON files, paths, commands, commit hashes, model names, license IDs, error codes, compact metric tables, audio/model binary metadata, frozen docs unless explicitly authorized, or the Owner-domain Walla WEM untracked report.

检查器也不应扫描 Google Drive mirror、`Docs/Manus_Reports/**`、`node_modules/**`、`dist/**`、`coverage/**`、`artifacts/**`、OPC-local paths 或任何 `/data/joi-voice-lab/**` 内容。

The checker should also avoid Google Drive mirrors, `Docs/Manus_Reports/**`, `node_modules/**`, `dist/**`, `coverage/**`, `artifacts/**`, OPC-local paths, and any `/data/joi-voice-lab/**` content.

## 3. 检测策略 / Detection Strategy

第一版采用 heuristic，不做 NLP 翻译质量判定。它检查 heading bilingual markers、CJK/Latin paragraph presence、paired repair markers、DEC required section markers、MTR explanatory-section hints，以及 “heading-only bilingual” suspicious pattern。

The first version uses heuristics and does not judge translation quality with NLP. It checks heading bilingual markers, CJK/Latin paragraph presence, paired repair markers, DEC required section markers, MTR explanatory-section hints, and suspicious “heading-only bilingual” patterns.

对于已经通过 Round 2 strict bilingual restatement 修复的文档，检查器应把该 restatement 视为可审计覆盖，同时报告它是 append-only remediation，而不是声称历史原文已逐段重排。

For documents repaired by a Round 2 strict bilingual restatement, the checker should treat that restatement as auditable coverage while reporting it as append-only remediation, not as a claim that the historical body has been normalized paragraph by paragraph.

## 4. 风险控制 / Risk Control

初版必须 warning/report-first，不应让 `after:verify` hard fail。这样可以收集 false positives，特别是 MTR 表格、路径密集文档、provider matrix、license table、manifest-adjacent references 与 code-heavy governance docs。

The first version must be warning/report-first and should not hard-fail `after:verify`. This allows false positives to be collected, especially for MTR tables, path-heavy documents, provider matrices, license tables, manifest-adjacent references, and code-heavy governance docs.

未来若要 hard fail，必须先满足：false positive 低、ignore marker 有 reason、Owner 明确授权、以及 checker 输出能指出具体 file/reason 而不是粗暴拒绝所有非成对段落。

Future hard-fail behavior requires low false positives, ignore markers with reasons, explicit Owner authorization, and checker output that identifies specific files and reasons rather than broadly rejecting all non-paired paragraphs.

## 5. 实施计划 / Implementation Plan

初版脚本放在 `scripts/check-bilingual-doc-format.mjs`，npm script 使用 `docs:check-bilingual`。`npm run after:verify` 可调用该脚本，但必须以 warning-only 方式运行；脚本失败不应掩盖 build/unit 的真实结果。

The first implementation should live at `scripts/check-bilingual-doc-format.mjs`, with the npm script `docs:check-bilingual`. `npm run after:verify` may call it, but only in warning-only mode; script warnings must not hide the real build/unit results.

默认命令应输出 checked files、covered files、suspicious files、reason counts、skip policy 与 next actions。后续可增加 `--strict` 模式，但该模式不应接入 gate，除非 Owner 明确授权。

The default command should output checked files, covered files, suspicious files, reason counts, skip policy, and next actions. A future `--strict` mode may be added, but it should not be wired into the gate unless explicitly authorized by the Owner.

## 6. 完成标准 / Acceptance Criteria

完成标准是：checker 可本地运行、默认 warning-only、不会读取 Walla WEM、不会扫描 Google Drive mirror、不会访问网络、不会修改 docs 内容、不会新增 npm dependency，并且 `npm run after:verify` 仍能通过。

The acceptance criteria are that the checker can run locally, defaults to warning-only, does not read Walla WEM, does not scan Google Drive mirrors, does not access the network, does not modify docs content, adds no npm dependency, and still allows `npm run after:verify` to pass.
