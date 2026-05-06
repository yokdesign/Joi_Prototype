# Manus_Reports — Manus AI 分析报告目录

## 目录性质

本目录属于 `External_References` 类别的延伸，存放由 **Manus AI** 在各 Joi 项目工作会话中生成的分析报告、研究文档和决策支持材料。

**文档状态**：`External Reference`（非权威，除非通过 `DECISION_LOG.md` 晋升为正式架构决策）

## 同步规则

- 本目录由 Manus AI 在每次会话结束时通过 `git push` 自动更新。
- Cursor 和 ChatGPT 可直接读取本目录中的文件作为上下文参考。
- 如需将本目录中的某项建议晋升为正式架构决策，须在 `DECISION_LOG.md` 中新增条目，并更新受影响的编号文档。

## 当前报告索引

| 文件名 | 内容摘要 | 生成日期 |
|--------|----------|----------|
| `Joi_PPR_Analysis_Report.md` | 感知伴侣响应性（PPR）在 AI 情感交互系统中的应用与 Joi 实施框架 | 2026-05-06 |
| `Joi_First_Principles_Analysis_Report.md` | 从第一性原理重估 AI 情感交互系统基石（结论：PPR 是灵魂，在场感是躯体） | 2026-05-06 |
| `Joi_Memory_Context_Optimization_Implementation_v2.0.md` | 记忆系统防上下文爆炸完整实施方案 v2.0（基于苹果生态方案 B） | 2026-05-05 |
| `Joi_Comprehensive_API_Cost_Report_v2.md` | API 费用综合分析报告 v2（方案 B：视觉成本归零，45天保守 $310） | 2026-05-04 |
| `Joi_Cost_Optimization_Roadmap.md` | 成本优化路线图（2026-2027） | 2026-05-04 |
| `Joi_Cost_Optimization_Risk_Assessment.md` | 成本优化路线图风险评估报告 | 2026-05-04 |
| `Joi_Local_ASR_VAD_Research_Report.md` | 本地 ASR 与 VAD 技术预研报告（Whisper.cpp + Silero VAD） | 2026-05-03 |
| `Joi_Hermes_Architecture_Optimization_Report.md` | Hermes Agent 工程架构分析与 Joi 项目优化建议 | 2026-05-03 |
| `Joi_Doc25_Domestic_MVP_Globalization_Roadmap.md` | Doc 25 中文整理版：Joi 国内 MVP 与未来全球化路线图 | 2026-05-02 |
| `HIMO_Company_Profile_and_Vision.md` | HIMO 公司介绍与愿景文档（三层品牌架构：壑沫→HIMO→Joi） | 2026-05-01 |
| `HIMO_Presence_AI_Concept_Explanation.md` | "在场感 AI"概念深度阐释 | 2026-05-01 |
| `HIMO_Contract_v4_Review_Report.md` | v4 版合同包综合研判报告（9 份合同，结合 Doc 25 战略） | 2026-04-30 |
| `Joi_Yichang_Policy_Funding_Report.md` | 宜昌市政策资金与补贴综合测算报告（保守 81 万，乐观 983 万） | 2026-04-28 |
| `Joi_Yichang_Policy_Application_Guide.md` | HIMO 项目宜昌政策申请指南 | 2026-04-28 |
| `Joi_User_Preferences_and_Constraints.md` | Manus 项目记忆文档：用户偏好、品牌架构、历史决策 | 持续更新 |
| `Joi_Project_Version_Status.md` | 项目版本状态与文档索引（当前：v0.14.4 FREEZE CANDIDATE，进入 Phase 2 P0） | 持续更新 |

## Manus 工作规则

每次 Manus 会话开始时，Manus 应执行：
```bash
cd /home/ubuntu/Joi_Prototype && git pull origin main
```
以获取仓库最新状态，确保基于唯一真相源开展工作。

每次 Manus 会话产出新报告后，应执行：
```bash
cp /home/ubuntu/<报告名>.md /home/ubuntu/Joi_Prototype/Docs/Manus_Reports/
cd /home/ubuntu/Joi_Prototype
git add Docs/Manus_Reports/
git commit -m "docs(manus): add <报告名>"
git push origin main
```
