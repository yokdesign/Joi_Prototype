# Doc 99 — 文档双语格式漂移审计与修复 / Documentation Bilingual Format Drift Audit and Repair

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/99_Doc_Format_Bilingual_Drift_Audit_and_Repair_zh.md` |
| WP | `WP-DOC-FORMAT-BILINGUAL-DRIFT-AUDIT-AND-REPAIR-01` |
| Status | Operational · Docs-only format audit / repair · Non-frozen |
| Applicable Base | `210f864` |
| Date | 2026-06-04（UTC+8） |
| Execution side | Win11 / Codex GPT-5.5 → HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | Docs hygiene / format repair · NOT DEC |
| Runtime impact | None |

## 1. 目的 / Purpose

本 WP 回应 Owner 指出的近期文档格式漂移：部分 voice / debug 文档正文没有严格遵循项目要求的“中文段落 + English paragraph”成对结构。本记录审计近期非冻结文档，并对审计范围内的 voice / debug docs、MTRS records 与 Voice Assets README 做格式修复。

This WP responds to the Owner-identified documentation-format drift: some recent voice / debug documents did not strictly follow the project's paired “Chinese paragraph + English paragraph” body-text rule. This record audits recent non-frozen documents and applies format repairs to the scoped voice / debug docs, MTRS records, and Voice Assets README.

## 2. 双语规则摘要 / Bilingual Rule Summary

识别到的权威规则来自 `Docs/AI_DOCUMENT_FORMAT_STANDARD_zh.md` §3.1、`Docs/AI_SYNC_WORKFLOW.md`、`Docs/AI_WORKFLOW_PROMPTS.md` 与 `Docs/CURRENT_CONTEXT.md`：正式 design、governance、review、runbook、license review 与 governance-adjacent 文档正文必须采用中文段落后跟对应英文段落的成对结构。标题可用 `中文 / English`，表格可用双语表头或字段名，代码块、路径、命令、commit hash、JSON 字段、model id、license id 与 error code 不需要翻译。

The authoritative rule was identified in `Docs/AI_DOCUMENT_FORMAT_STANDARD_zh.md` §3.1, `Docs/AI_SYNC_WORKFLOW.md`, `Docs/AI_WORKFLOW_PROMPTS.md`, and `Docs/CURRENT_CONTEXT.md`: formal design, governance, review, runbook, license review, and governance-adjacent body text must use paired Chinese paragraphs followed by corresponding English paragraphs. Headings may use `Chinese / English`, tables may use bilingual headers or field names, and code blocks, paths, commands, commit hashes, JSON fields, model IDs, license IDs, and error codes do not require translation.

DEC documents must contain bilingual Problem / Options / Decision / Redlines / Acceptance Criteria coverage. MTRS records may keep compact data tables, but Summary, Redlines, Validation notes, and Next WP interpretation should be bilingual.

DEC 文档必须包含双语 Problem / Options / Decision / Redlines / Acceptance Criteria 覆盖。MTRS records 可以保持数据表简洁，但 Summary、Redlines、Validation notes 与 Next WP interpretation 应使用双语。

## 3. 审计范围 / Audit Scope

本次审计覆盖 `Docs/81_*.md` 到 `Docs/98_*.md`、2026-06-02 / 2026-06-03 voice-related MTRS records，以及 `Docs/Voice_Assets/README.md`。审计范围共 26 个 tracked files；未读取、未修改、未 staging Walla WEM untracked report。

This audit covers `Docs/81_*.md` through `Docs/98_*.md`, the 2026-06-02 / 2026-06-03 voice-related MTRS records, and `Docs/Voice_Assets/README.md`. The scoped audit contains 26 tracked files; the Walla WEM untracked report was not read, modified, or staged.

## 4. 发现的问题 / Findings

审计发现三类格式漂移：第一，部分 DEC 文档主体为中文为主但缺少紧跟的英文对应段落；第二，部分早期 voice/debug docs 反向偏向英文主体，缺少中文对应；第三，MTRS records 多数数据表可接受，但 Summary / Redlines / Next WP 等解释性段落没有稳定中英成对。

The audit found three drift patterns: first, some DEC documents were Chinese-primary without immediate English counterparts; second, some earlier voice/debug docs drifted the other way into English-primary body text without Chinese counterparts; third, most MTRS data tables were acceptable, but explanatory Summary / Redlines / Next WP sections were not consistently bilingual.

本 WP 没有改变任何技术决策。所有修复均作为 bilingual format repair addendum 或 README paired rewrite 落地，保留原始结论、状态、baseline、validation、metrics、hash、artifact path 与 follow-up gate。

This WP changes no technical decision. All repairs land as bilingual format repair addenda or a paired README rewrite, preserving original conclusions, status, baselines, validation results, metrics, hashes, artifact paths, and follow-up gates.

## 5. 修复文件列表 / Repaired Files

| File | Repair |
| --- | --- |
| `Docs/81_JOI_Voice_A4_Duplex_TTS_Wiring_Plan_zh.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/82_JOI_Voice_Streaming_Audio_Contract_DEC_zh.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/83_JOI_Voice_Internal_Streaming_Audio_Lifecycle_Plan_zh.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/84_JOI_Voice_Internal_Streaming_Audio_Pipeline_Wiring_Plan_zh.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/85_JOI_Voice_Synthetic_Micro_Response_Asset_Generation_Plan_zh.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/86_JOI_Voice_Micro_Response_Asset_Registry_DEC_zh.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/87_JOI_Voice_Micro_Response_Metadata_Registry_Landing_zh.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/88_JOI_Voice_Micro_Response_Provider_Interface_DEC_zh.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/89_JOI_Voice_Micro_Response_Mixer_Ducking_DEC_zh.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/90_JOI_Voice_AEC_No_Self_Trigger_DEC_zh.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/91_JOI_Voice_Micro_Response_Runtime_Scheduling_DEC_zh.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/92_JOI_Voice_Micro_Response_Dry_Run_Evidence_Trace_zh.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/93_JOI_Voice_Micro_Response_Runtime_Trace_Metrics_DEC_zh.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/94_JOI_Voice_Micro_Response_Debug_Console_Trace_Observer_DEC_zh.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/95_Debug_Console_Surface_Debt_Audit_and_Modularization_Plan_zh.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/96_JOI_Voice_Micro_Response_Debug_Summary_Source_DEC_zh.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/97_JOI_Voice_Micro_Response_Runtime_Trace_Summary_Export_DEC_zh.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/98_JOI_Voice_Micro_Response_Debug_Console_Runtime_Summary_Integration_DEC_zh.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/Manual_Test_Records/2026-06-02_wp-voice-duplex-08c-micro-response-asset-eval-record.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/Manual_Test_Records/2026-06-02_wp-voice-duplex-08c-r2-micro-response-ack-presence-reroll.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/Manual_Test_Records/2026-06-02_wp-voice-identity-canonical-01_routeb-canonical-locked.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/Manual_Test_Records/2026-06-02_wp-voice-rt-p-a1-opc-inference-service_cosyvoice3-service.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/Manual_Test_Records/2026-06-02_wp-voice-rt-p-a2-cosyvoice-tts-provider_cosyvoice-provider.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/Manual_Test_Records/2026-06-02_wp-voice-rt-p-a3-audio-transport_main-voice-artifact-route.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/Manual_Test_Records/2026-06-03_wp-voice-duplex-08c-r2-owner-listening-feedback.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |
| `Docs/Voice_Assets/README.md` | Added bilingual format repair coverage / 新增双语格式修复覆盖 |

## 6. 未修复文件与原因 / Skipped Files and Reasons

本次主要范围内没有因 frozen 限制跳过的文件；`Docs/00_*` 到 `Docs/26_*` 不在修复范围内。`Docs/Manus_Reports/Walla*WEM*.md` 是 Owner-domain untracked exception，按红线完全未读取、未修改、未 staging。

No file inside the primary scope was skipped due to frozen restrictions; `Docs/00_*` through `Docs/26_*` were outside the repair scope. `Docs/Manus_Reports/Walla*WEM*.md` is the Owner-domain untracked exception and was not read, modified, or staged.

## 7. 修复方式 / Repair Method

对于 numbered docs，本 WP 添加 bilingual format repair addendum，覆盖核心含义、问题/选项/决策或证据边界、红线、完成标准与后续 WP。对于 MTRS records，本 WP 添加双语 Summary / Redlines / Validation / Next WP addendum。对于 `Docs/Voice_Assets/README.md`，本 WP 将短 README 改写为完整中英成对格式。

For numbered docs, this WP adds bilingual format repair addenda covering core meaning, problem/options/decision or evidence boundary, redlines, acceptance criteria, and follow-up WPs. For MTRS records, this WP adds bilingual Summary / Redlines / Validation / Next WP addenda. For `Docs/Voice_Assets/README.md`, this WP rewrites the short README into fully paired Chinese / English format.

## 8. 后续防漂移建议 / Anti-drift Recommendations

后续正式 docs WP 应在 pre-commit 自检中明确检查：正文是否有中文段落 + English paragraph；DEC 是否包含双语 Problem / Options / Decision / Redlines / Acceptance Criteria；MTRS 是否至少让 Summary、Redlines、Validation notes 与 Next WP 双语。若未来需要更强约束，可新增 docs lint script，但本 WP 不新增工具或 npm dependency。

Future formal docs WPs should explicitly self-check whether body text uses Chinese paragraph + English paragraph pairs, whether DEC documents include bilingual Problem / Options / Decision / Redlines / Acceptance Criteria, and whether MTRS records at least make Summary, Redlines, Validation notes, and Next WP bilingual. If stronger enforcement is desired later, a docs lint script may be added, but this WP adds no tool and no npm dependency.

## 9. 红线 / Redlines

本 WP 不改 `src/**`、`public/**`、`tests/**`，不改变 WebSocket schema，不新增 endpoint，不接 Unity，不触 OPC，不执行 inference，不生成或读取 audio，不访问 `/data/joi-voice-lab/**`，不发 roadshow signal，不重启 HIMO 8891，不触 Walla WEM，不直接编辑 Google Drive mirror。

This WP changes no `src/**`, `public/**`, or `tests/**`, changes no WebSocket schema, adds no endpoint, connects no Unity surface, touches no OPC, runs no inference, generates or reads no audio, accesses no `/data/joi-voice-lab/**`, emits no roadshow signal, restarts no HIMO 8891 runtime, touches no Walla WEM report, and edits no Google Drive mirror directly.

## 10. 完成标准 / Acceptance Criteria

本 WP 完成标准：审计范围记录清楚；修复文件列表可追踪；`Docs/DOC_MANIFEST.json` 增加 Doc99 并通过 JSON parse；`CHANGELOG.md` 与 `WORKING_ON.md` 记录本次 docs hygiene；验证 gates 通过；最终 git status 仅保留允许的 Walla WEM untracked exception。

The WP is complete when the audit scope is recorded, repaired files are traceable, `Docs/DOC_MANIFEST.json` lists Doc99 and parses as JSON, `CHANGELOG.md` and `WORKING_ON.md` record this docs hygiene work, validation gates pass, and final git status retains only the allowed Walla WEM untracked exception.
