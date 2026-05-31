# AI_DOCUMENT_FORMAT_STANDARD_zh.md

Status: Operational · AI 文档格式规范 / AI Documentation Format Standard · Non-frozen
WP: CHORE-DOC-FORMAT-AUDIT-AND-REVISION-01
Baseline: 782b790
Date: 2026-05-31
Execution side: HIMO-KL-JOI / Cursor or Codex
Repo: /home/agent/Joi_Prototype
Decision class: docs-only governance standard · NOT DEC · NOT implementation authorization
Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`

## 1. 目的 / Purpose

本文用于规范当前 JOI 开发阶段中 AI 产出的文档格式。它不是重新发明一套文档体系，而是把正式 repo 中已经有效的格式提炼成明确规则，供后续 Design Memo、Governance Charter、Runbook、Plan-only Memo、handoff、MTRS evidence 和外部参考整理使用。

当前参考基线为：

- Doc 50：强格式 Design Memo 参考。
- Doc 51：强格式 Governance Charter 参考。
- Doc 58：轻量 Plan / Asset Plan 参考；但后续涉及治理、架构、模型来源、外部算力或未来 runtime 的轻量文档必须补足更强元数据。
- MTRS records：继续遵循 Doc 51 和 `Docs/Manual_Test_Records/README.md`。
- AI 协作规范：继续归入 `Docs/AI_SYNC_WORKFLOW.md`、`Docs/AI_WORKFLOW_PROMPTS.md`、`Docs/CURRENT_CONTEXT.md`。

## 2. 适用范围 / Applicable Scope

本规范适用于进入 canonical repo 的 AI-authored 或 AI-assisted JOI 文档，包括：

- Design Memo / 设计备忘录
- Governance Charter / 治理章程
- Runbook / 操作手册
- Plan-only Memo / 仅计划备忘录
- Implementation Handoff / 实施交接
- Manual test / evidence records / 手工测试与证据记录
- External Reference / Manus Report / 外部参考与 Manus 报告落地说明
- 以 markdown 形式进入 Git 的 model / OPC / voice-lab eval summary

本规范不适用于：

- `Docs/00_*` 到 `Docs/26_*` frozen docs，除非 Owner 明确发起 frozen-path WP，并按需配套 DEC 与 exception ledger。
- runtime implementation files。
- tests。
- package metadata。
- repo 外的 model artifacts、generated audio、model weights、cache、external compute logs。

## 3. 格式审核结论 / Format Audit Conclusion

当前 repo 已经形成可用的三层文档风格。后续 AI 文档应选择能保持治理清晰的最小格式；当文档可能被后续视为 architecture authority 时，必须使用强格式。

| 层级 / Tier | 参考 / Reference | 适用场景 / Use when | 格式姿态 / Format posture |
| --- | --- | --- | --- |
| 强设计格式 / Strong design format | Doc 50 | 影响 runtime、protocol、dependency、endpoint、frozen path 或未来实现的架构与工具设计 | 完整状态表、invariants、scope、phasing、risks、non-claims、DEC assessment |
| 强治理格式 / Strong governance format | Doc 51 | 治理系统、证据系统、redline charter、record schema、policy rules | 完整 charter header、taxonomy、schema、redaction rules、manifest policy、cross-references、versioning |
| 轻量计划 / runbook 格式 | Doc 58 与近期 voice-lab records | 有边界的 plan、asset plan、runbook、eval landing；不授权实现 | 紧凑 header，加 purpose、redlines、procedure / payload、storage、evaluation、DEC assessment、acceptance criteria |

## 3.1 正文双语段落规则 / Bilingual Body Paragraph Rule

正式设计、治理、审查、runbook、license review 与其他 governance-adjacent 文档的正文双语，必须采用“中文段落 + English paragraph”的成对结构。中文段落先写，紧跟表达同一含义的英文段落；英文段落不是可选摘要，也不是只保留英文术语。

Formal design, governance, review, runbook, license review, and other governance-adjacent documents must use paired body paragraphs: a Chinese paragraph followed by the corresponding English paragraph. The English paragraph must convey the same meaning as the Chinese paragraph; it is not an optional summary and is not satisfied by keeping only English terms.

正文叙述、结论、规则说明、Non-claims、Redlines、Stop Conditions、Next Steps、risk notes 与 Owner-facing judgments 都必须中英成对。正式文档不得只有中文正文、只有英文正文，或出现“部分中文、部分英文、部分中英混杂但没有对应翻译”的结构。

Narrative body text, conclusions, rule explanations, Non-claims, Redlines, Stop Conditions, Next Steps, risk notes, and Owner-facing judgments must be bilingual in paired form. Formal documents must not be Chinese-only, English-only, or mixed-language text without corresponding translation.

标题可以保持 `中文 / English`。表格字段可以保持 `字段 / Field`、`值 / Value`。表格中的长判断说明应使用 `中文：...<br>English: ...`，避免只有英文长句或只有中文长句。

Headings may keep the `中文 / English` form. Table fields may keep `字段 / Field` and `值 / Value`. Long judgment text inside tables should use `中文：...<br>English: ...` so that long explanations are not Chinese-only or English-only.

列表项可以使用同一 bullet 内的 `中文说明。 / English statement.`，也可以使用中文 bullet 后接缩进英文行。无论采用哪种方式，redlines、stop conditions、non-claims 与 next steps 不得只给单语判断。

List items may use `中文说明。 / English statement.` in the same bullet, or a Chinese bullet followed by an indented English line. In either form, redlines, stop conditions, non-claims, and next steps must not contain single-language judgments only.

路径、命令、文件名、model id、license id、状态枚举、代码标识符与原始 error code 可以保持原文，不需要为了双语规则强行翻译。

Paths, commands, filenames, model IDs, license IDs, status enums, code identifiers, and original error codes may remain literal and do not need forced translation for the bilingual rule.

MTRS record 继续遵循 Doc 51 与 `Docs/Manual_Test_Records/README.md` 的 schema。涉及结论、说明、redaction notes、non-claims 或 follow-up interpretation 时，仍应尽量使用中文段落 + English paragraph 或中英成对列表项。

MTRS records continue to follow the schema in Doc 51 and `Docs/Manual_Test_Records/README.md`. When they contain conclusions, explanations, redaction notes, non-claims, or follow-up interpretation, they should still use paired Chinese and English paragraphs or paired bilingual list items where practical.

## 4. 文档类型分类 / Document Taxonomy

### 4.1 设计备忘录 / Design Memo

Design Memo 用于提出 architecture、contract shape、runtime behavior、provider boundaries、UI / tool behavior 或 future implementation phases。

必备姿态：

- 记录 baseline 与 execution side。
- 说明什么会改变、什么不会改变。
- 写明 invariants 与 redlines。
- 识别 DEC triggers。
- 包含 non-claims。
- 包含 validation 或 acceptance criteria。

强格式参考 Doc 50。

### 4.2 治理章程 / Governance Charter

Governance Charter 用于定义长期有效的记录、决策、redaction、evidence 或协作治理系统。

必备姿态：

- status table。
- scope 与 out-of-scope。
- taxonomy / schema。
- redline rules。
- manifest policy。
- 与 `DECISION_LOG.md`、`DOC_MANIFEST.json`、`WORKING_ON.md`、`CHANGELOG.md` 的关系。
- versioning 与 cross-references。

强格式参考 Doc 51。

### 4.3 操作手册 / Runbook

Runbook 用于描述有边界、可复现的操作流程。

必备姿态：

- target environment 与 canonical path。
- prerequisites。
- commands 或 procedure。
- expected output。
- Stop Conditions。
- rollback / recovery notes（如适用）。
- 对 runtime、secrets、external systems 的明确 non-claims。

Runbook 不得包含 secrets、private keys、tokens 或真实 credentials。

### 4.4 仅计划备忘录 / Plan-only Memo

Plan-only Memo 用于分析方案或提出未来 WP，不授权实现。

必备姿态：

- 在 `Status` 中标明 `Plan-only` 或等价状态。
- 明确本 WP 没有执行什么。
- 列出 candidate paths 与 tradeoffs。
- 如果有后续 implement WP，写明名称与边界。
- 区分 DEC-required 与 no-DEC follow-ups。

### 4.5 实施交接 / Implementation Handoff

Implementation Handoff 用于记录实现如何继续、复查或恢复。

必备姿态：

- baseline。
- changed / pending files。
- boundaries。
- validation already run。
- remaining risks。
- 必要时给出精确 next command suggestions。
- 不使用宽泛的 `git add .`。

### 4.6 MTRS 记录 / MTRS Record

MTRS records 由 Doc 51 与 `Docs/Manual_Test_Records/README.md` 继续治理。

本规范不替代 MTRS。单条记录继续使用 Doc 51 front matter、evidence sections、redaction rules 与 manifest-exclusion policy。

### 4.7 外部参考 / Manus Report

External Reference 与 Manus Report 默认不具备 canonical authority，除非通过 `DECISION_LOG.md` 和受影响的 canonical docs 完成提升。

必备姿态：

- 标记为 external / historical / reference。
- 不声明 implementation authority。
- 标明 source 与 date。
- 区分 observed facts 与 recommendations。
- 如果建议采纳，写明 promotion path。

## 5. 各文档类型必备 Header 字段 / Required Header Fields

| 字段 / Field | Design Memo | Governance Charter | Runbook | Plan-only Memo | Implementation Handoff | MTRS Record | External Reference |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 标题 / Title | required | required | required | required | required | required | required |
| 状态 / Status | required | required | required | required | required | required | required |
| WP / work package | required | required | recommended | required | required | required | recommended |
| Baseline / Applicable Base | required | required | required | required | required | required | recommended |
| 日期 / Date | required | required | required | required | required | required | required |
| 执行端 / Execution side | required | recommended | required | required | required | required | recommended |
| Canonical repo path | required | recommended | required | recommended | required | required | recommended |
| Decision class | required | required | recommended | required | required | recommended | required |
| DEC relation | required | required | recommended | required | required | optional | required when adopting |
| Redlines / non-claims | required | required | required | required | required | required | required |
| Validation / evidence | required | required | required | recommended | required | required | recommended |

## 6. 强格式模板 / Strong-format Template

当文档可能影响 architecture、governance、implementation authorization、protocol、dependency、endpoint、frozen path、evidence handling 或 safety policy 时，应使用此强格式。

```markdown
# <文档标题 / Doc title>

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | <file> |
| 状态 / Status | Operational · Design Memo or Charter · Non-frozen |
| WP | <wp-id> |
| Applicable Base | <short-hash> |
| 日期 / Date | <YYYY-MM-DD> |
| 执行端 / Execution side | <worker / host> |
| Canonical source | HIMO-KL-JOI /home/agent/Joi_Prototype |
| Decision class | NOT DEC / DEC-required later / docs-only |
| Frozen impact | none / requires DEC + exception ledger |

## 0. 一句话定义 / One-line Definition
## 1. 目的 / Purpose
## 2. 范围 / Scope
## 3. 非目标 / Non-goals / Out-of-scope
## 4. 既有参考 / Existing References / Precedents
## 5. Proposed Model / Rules / Contract
## 6. 红线 / Redlines
## 7. Decision Class 与 DEC Assessment
## 8. 验证 / Validation / Evidence Requirements
## 9. 风险与开放问题 / Risks and Open Questions
## 10. 后续 WP / Follow-up WPs
## 11. 完成标准 / Acceptance Criteria
## 12. 非声明 / Non-claims
## 13. 交叉引用 / Cross-references
## 14. 版本策略 / Versioning / Change Policy
```

强格式文档在定义 rules、states、file paths、decision classes 时，应优先使用精确表格，避免叙述漂移。

## 7. 轻量格式模板 / Lightweight-format Template

当文档只是 docs-only plan、runbook、asset plan 或 eval summary，且不授权 runtime change 时，可使用轻量格式。

```markdown
# <标题 / Title>

状态 / Status: <Plan-only / Runbook / Eval Record> / Non-frozen
WP: <wp-id>
Baseline: <short-hash>
日期 / Date: <YYYY-MM-DD>
执行端 / Execution side: <worker / host>
Repo: /home/agent/Joi_Prototype
Decision class: docs-only / NOT DEC / no runtime authorization

## 1. 目的 / Purpose
## 2. 范围 / Scope
## 3. 红线 / Redlines
## 4. Procedure / Plan / Candidate Set
## 5. Storage / Paths / Artifacts
## 6. Evaluation or Validation
## 7. DEC Assessment
## 8. 后续 WP / Follow-up WPs
## 9. 完成标准 / Acceptance Criteria
## 10. 非声明 / Non-claims
```

Doc 58 可作为轻量格式参考；但后续任何影响 governance、architecture、model provenance、external compute 或 future runtime integration 的轻量文档，都必须显式包含 `Decision class`、`Canonical source` 与 `Non-claims`。

## 8. 必备红线段 / Mandatory Redline Section

当文档靠近以下任一表面时，AI-authored design、governance、runbook 或 plan 文档必须包含 redline section：

- frozen docs 或 frozen runtime paths。
- runtime contract / endpoint / WebSocket / schema。
- provider implementation。
- dependency changes。
- model download / model weights / generated media。
- OPC / external compute。
- real user data。
- camera / mic / sensor / raw multimodal data。
- secrets / tokens / private keys。
- Google Drive mirror。
- Walla WEM untracked report。
- roadshow signal 或 runtime restart。

Redline section 应同时说明禁止事项，以及当前 WP 是否触碰过该表面。

## 9. 决策等级规则 / Decision Class Rules

| Decision class | 含义 / Meaning | 必要动作 / Required action |
| --- | --- | --- |
| NOT DEC | docs-only 或 evidence-only 变更，不授权实现 | 说明为什么不需要 DEC |
| DEC-required | 当前或未来变更跨过治理边界 | 停止，或通过 Owner-approved WP 创建 DEC |
| docs-only | 仅 markdown / manifest / changelog / workflow rule | 不声明 runtime 权限；仍需验证路径和 manifest |
| frozen-impacting | 触碰 `Docs/00_*` 到 `Docs/26_*` 或治理中的 frozen runtime paths | 需要 Owner kickoff、DEC 与 frozen-exception ledger |
| implementation-authorizing | 授权 runtime / endpoint / dependency / provider behavior 实现 | 除非已有 DEC 明确覆盖，否则需要 DEC |
| evidence-only | 记录已完成 test / smoke / eval | 遵循 MTRS 或 eval-record 规则；不得暗示未来授权 |

不确定时，应按 DEC-required 处理，或停止等待 Owner review。

## 10. Canonical source / Mirror Statement

所有进入 repo 的 AI documentation 都必须把 HIMO-KL-JOI `/home/agent/Joi_Prototype` 视为 sole engineering source of truth。

治理或架构文档建议包含以下声明：

> Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`. GitHub, Win11 local clones, MacBook clones, Google Drive mirror, and external sandboxes are mirrors / workers / backups only.

不得直接编辑 Google Drive mirror。除非 Owner 明确给出独立 mirror-sync task，否则 mirror refresh 不属于文档写作 WP。

## 11. Baseline / Execution Side 要求

AI-authored documents 必须记录：

- work start 时的 baseline short hash。
- execution side；涉及跨主机时记录 host chain。
- repo path。
- 当前工作是 docs-only、evidence-only，还是 implementation-affecting。
- 当 `git status --short` 可见 Walla WEM untracked exception 时，记录其存在且 untouched；不得读取其内容。

Resume task 应记录 resumed work 使用的 baseline，而不只沿用原始 WP kickoff baseline。

## 12. 验证与证据要求 / Validation and Evidence Requirements

Docs-only governance WP 通常应验证：

```bash
pwd
git branch --show-current
git status --short
git log --oneline -5
python3 -m json.tool Docs/DOC_MANIFEST.json >/dev/null && echo DOC_MANIFEST_JSON_OK
git diff --stat
```

额外验证应与风险成比例：

- manifest 变更需要 JSON parse。
- Owner 指定 forbidden terms 时执行 grep checks。
- markdown lint 仅在已安装时运行；不得为了 WP 额外安装 linter。
- 除非 WP 触碰 runtime behavior 或 Owner 明确要求，否则不运行 runtime tests。

Evidence 应摘要命令与结果，避免把大量日志直接倾倒进最终报告。

## 13. 交接与 checkpoint 要求 / Handoff and Checkpoint Requirements

Docs-only WP 的 final checkpoint 应包含：

- current HEAD。
- current branch。
- changed files。
- 每个文件的修改目的。
- 是否触碰 frozen docs。
- `DECISION_LOG.md` 是否需要或已修改。
- `Docs/DOC_MANIFEST.json` 是否需要或已修改。
- `git status --short`。
- `git diff --stat`。
- 使用精确文件路径的 `git add` 建议；不得使用 `git add .`。

如果 blocked，应报告 stop condition，并保持 working tree 不变；已由 WP 明确允许创建的 evidence / report 文件除外。

## 14. Macro-WP 文档规则 / Macro-WP Documentation Rule

Macro-WP documentation 应由 scope 与 Stop Conditions 管理，而不是由人工工时估算管理。

Macro-WP prompt 应包含：

- 任务粒度 / task grain：Micro / Medium / Macro。
- 自主推进范围 / autonomous scope。
- allowed files。
- forbidden files。
- Stop Conditions。
- 完成标准 / Completion Criteria。
- validation requirements。
- final report fields。

不要把人工工时估算当作治理边界。给人类看的时间参考可以存在，但 AI execution authority 只能由 scope、files、redlines、Stop Conditions 与 Completion Criteria 限定。

Macro-WP 只有在 Owner prompt 明确授权时，才可以创建多份文档或更新多个 governance files。Macro-WP 不自动授权任何 future runtime implementation。

## 15. 非声明 / Non-claims

本规范不：

- 替代 `DECISION_LOG.md`。
- 替代 `Docs/DOC_MANIFEST.json`。
- 授权编辑 frozen docs 或 frozen runtime paths。
- 授权 runtime mutation。
- 授权 endpoint、schema、WebSocket、provider、dependency 或 package changes。
- 授权 OPC access、model download、generated media 或 external compute work。
- 授权读取或写入 secrets / tokens / private keys。
- 授权直接编辑 Google Drive mirror。
- 授权触碰 Walla WEM untracked report；唯一允许的是在 `git status --short` 中看到文件名。
- 授权 real user data、camera、mic、sensor 或 raw multimodal capture。

## 16. 示例映射 / Examples Mapping

| 既有文档 / Existing doc | 类型 / Type | 规则启示 / Lesson |
| --- | --- | --- |
| Doc 50 | Design Memo strong format | 用于 architecture / tool design；包含 invariants、phasing、risks、non-claims、DEC assessment |
| Doc 51 | Governance Charter strong format | 用于 durable governance systems；包含 taxonomy、schema、redaction rules、manifest policy、versioning |
| Doc 58 | Lightweight Plan / Asset Plan | 可用于 bounded plans；但未来 governance-adjacent docs 应补强 metadata 与 non-claims |
| Doc 59 / Doc 60 | Historical Eval Records | 适合将 off-repo voice-lab evidence 以 markdown-only summary 方式落入 Git；必须保留 license 与 redline boundaries |
| MTRS records | Evidence records | 遵循 Doc 51；single records 不进入 manifest |
| Manus reports | External Reference | 在通过 DEC 与相关 canonical docs 提升前，不具备 authoritative status |

## 17. 版本策略 / Versioning and Change Policy

本规范是 non-frozen operational doc。当文档实践改变时，应通过 docs/governance WP 更新。

修改本规范时应同步检查：

- `CHANGELOG.md` Unreleased。
- 如果 file path 或 role 变化，更新 `Docs/DOC_MANIFEST.json`。
- 当 startup 或 collaboration rules 改变时，更新 `Docs/AI_SYNC_WORKFLOW.md` / `Docs/AI_WORKFLOW_PROMPTS.md` / `Docs/CURRENT_CONTEXT.md`。

规范结束 / End of standard.
