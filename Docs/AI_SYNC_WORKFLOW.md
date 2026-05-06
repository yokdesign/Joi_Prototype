# 多 AI 协同工作流与同步规范 (AI_SYNC_WORKFLOW)

**状态**: Active
**最后更新**: 2026-05-06
**适用对象**: V (人类主导者), Manus, ChatGPT (含 Codex), Cursor, Windsurf 等所有参与 Joi 项目的 AI 代理。

## 1. 唯一真相源 (Single Source of Truth)

本项目采用 **GitHub 仓库 (`yokdesign/Joi_Prototype`)** 作为绝对的唯一真相源。
Google Drive、本地文件夹、各个 AI 的上下文历史，均视为**缓存或镜像**，不得作为最终决策的唯一依据。

## 2. 多 AI 协同职责划分

为了避免上下文撕裂和代码冲突，建议按以下方式划分各 AI 的主要职责：

*   **Manus (本代理)**：负责深度的宏观分析、学术检索、长篇报告撰写、政策与财务测算、以及架构级别的“First Principles”推演。产出物主要提交至 `Docs/Manus_Reports/`。
*   **ChatGPT (5.5 / Codex)**：负责架构方案的探讨、复杂算法逻辑的推演、代码片段的审查、以及与人类进行高频的交互式设计。
*   **Cursor / Windsurf**：负责实际的代码落地、本地运行、测试执行（Vitest）、以及具体的工程重构。

## 3. 握手协议 (Handshake Protocol)

当任务在不同 AI 之间交接时，必须遵循以下握手协议：

### 3.1 从其他 AI 切换到 Manus
当 V 需要 Manus 开始新任务时，Manus 的**首个动作**必须是拉取最新仓库状态：
1.  进入工作区：`cd /home/ubuntu/Joi_Prototype`
2.  同步最新代码与文档：`git pull origin main`
3.  检查 `CHANGELOG.md` 和 `DECISION_LOG.md` 的最新条目。

### 3.2 从 Manus 切换到其他 AI (ChatGPT / Cursor)
当 Manus 完成一项分析或报告后，必须：
1.  将生成的报告（如 `.md` 文件）保存至 `Docs/Manus_Reports/` 目录。
2.  执行提交：`git add Docs/Manus_Reports/` -> `git commit -m "docs(manus): ..."` -> `git push origin main`。
3.  **V 的操作**：在 ChatGPT 或 Cursor 中输入提示词：“Manus 刚刚更新了 `Docs/Manus_Reports/xxx.md`，请 pull 最新代码并阅读该报告，然后我们基于此继续开发。”

## 4. 架构决策的晋升路径

Manus 产出的报告（如 PPR 分析报告）在 `Docs/Manus_Reports/` 中仅作为 **External Reference**（参考资料）。

如果 ChatGPT 或 V 决定采纳 Manus 报告中的某项建议（例如“将 PPR 作为核心衡量指标”），**必须由 Cursor 或 ChatGPT** 执行以下操作：
1.  在 `DECISION_LOG.md` 中新增一条 `DEC-XXX` 记录。
2.  更新受影响的 Canonical 文档（如 `Docs/26_Responsive_Presence_and_PPR_Metrics.md`）。
3.  提交并 Push 到 GitHub。

这样，下一次 Manus 启动 `git pull` 时，就会知道该建议已成为正式的架构约束。

## 5. Manus 自动化脚本

为了简化操作，Manus 沙盒环境中已配置以下自动化脚本：
*   `scripts/manus_session_start.sh`：用于会话开始时自动 pull 并展示最新上下文。
*   `scripts/manus_push_report.sh <文件路径>`：用于将生成的报告一键推送到 GitHub。
