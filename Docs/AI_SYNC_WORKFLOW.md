# 多 AI 协同工作流与同步规范 (AI_SYNC_WORKFLOW)

**状态**: Active  
**最后更新**: 2026-05-06  
**适用对象**: V (人类主导者), Manus, ChatGPT (含 Codex), Cursor, Windsurf 等所有参与 Joi 项目的 AI 代理。

---

## 1. 唯一真相源 (Single Source of Truth) — per DEC-076

本项目的角色矩阵如下（**Canonical 仅一处；其余全部为 mirror / worker / backup**，per DEC-076）：

| 角色 / Role | 路径 / Location | 性质 / Nature |
|------|------|------|
| **Canonical (sole source of truth)** | `/home/agent/Joi_Prototype` (HIMO-KL-JOI VPS) | 唯一权威工程真相源；唯一 `npm run` / `gate verify` / `git commit` 权威 working tree |
| **Mirror (sync channel)** | `github.com/yokdesign/Joi_Prototype` | GitHub 镜像；CI / Manus / 其它 worker 跨设备同步通道；**不是 canonical**；不承担"事实源"职能 |
| **Worker — remote operating surface** | Win11 Cursor via Remote SSH | owner 主控台；通过 SSH 直连 HIMO-KL-JOI 编辑 canonical working tree；本身**不**是本地 canonical |
| **Worker — Win11 local clone** | `K:\JOI\JoiPrototype_canonical` (Win11) | mirror clone；目录名历史保留 `_canonical` 字样不改变其 mirror 性质 |
| **Worker — Manus sandbox** | `/home/ubuntu/Joi_Prototype` (sandbox VPS) | Manus 专用 working copy；通过 GitHub mirror 与 canonical 同步 |
| **Worker — Cursor / ChatGPT local clones** | 各自工作目录 | working copy / mirror — 仅供各 AI 在自己设备上读写 |
| **Backup** | Google Drive `L:\My Drive\JOI_Canonical_Docs_Mirror` | read-only mirror；路径名历史保留 "Canonical" 字样但**不是** canonical；不得直接编辑 |

> **重要**：`/home/ubuntu/Joi_Prototype` 是 Manus sandbox 的工作副本，**不是** HIMO-KL-JOI VPS 上的权威仓库 `/home/agent/Joi_Prototype`。Manus 的所有操作均在 sandbox 副本上进行，通过 GitHub mirror 与其他 worker 同步。GitHub mirror 是同步通道，**不**承担 canonical 角色。

---

## 2. 多 AI 协同职责划分

| AI 代理 | 主要职责 | 产出物位置 |
|---------|----------|-----------|
| **Manus** | 深度分析、学术检索、长篇报告、政策与财务测算、First Principles 推演 | `Docs/Manus_Reports/`（External Reference） |
| **ChatGPT / Codex** | 架构探讨、算法推演、代码审查、交互式设计决策 | `DECISION_LOG.md`、Canonical Docs |
| **Cursor / Windsurf** | 代码落地、本地运行、Vitest 测试执行、工程重构 | `src/`、`tests/`、`CHANGELOG.md` |

---

## 3. 握手协议 (Handshake Protocol)

### 3.1 Manus 会话启动（从其他 AI 切换到 Manus）

Manus 的**首个动作**必须是运行会话启动脚本：

```bash
cd /home/ubuntu/Joi_Prototype
bash scripts/manus_session_start.sh
```

该脚本会依次执行：
1. `git pull origin main` — 拉取最新状态
2. 展示 `git status --short` — 确认 working tree 干净
3. 运行 `joi-after-action-gate.sh verify` — 只读检查（frozen files、secrets、build、tests）
4. 展示 `CHANGELOG.md` 和 `DECISION_LOG.md` 最新条目

若 verify 失败，Manus **必须停止并报告**，不得继续工作。

### 3.2 Manus 推送报告（从 Manus 切换到其他 AI）

当 Manus 完成报告后，**必须且只能**通过以下脚本推送，禁止任何直接的 `git add / git commit / git push` 操作：

```bash
bash scripts/manus_push_report.sh /home/ubuntu/<报告文件名>.md
```

该脚本的执行流程：
1. 检查 `git status --short` — 若 working tree 不干净，**立即停止**
2. 将报告复制到 `Docs/Manus_Reports/<文件名>.md`（**单文件显式路径**，禁止目录级 add）
3. 调用 `joi-after-action-gate.sh commit "<msg>" "Docs/Manus_Reports/<文件名>.md"`
4. Gate 内部执行：verify → `git add` 单文件 → `git commit` → `git push` → snapshot
5. 若 verify 失败，Gate **自动停止**，不执行 commit 和 push

### 3.3 其他 AI 接手（ChatGPT / Cursor）

在 Cursor 或 ChatGPT 中执行：

```bash
cd /path/to/Joi_Prototype
git pull origin main
# 阅读 Docs/Manus_Reports/ 下的最新报告
```

---

## 4. 架构决策的晋升路径

`Docs/Manus_Reports/` 中的报告仅为 **External Reference**（参考资料），不具有架构约束力。

若 V 或 ChatGPT 决定采纳 Manus 报告中的某项建议，必须由 Cursor 或 ChatGPT 通过 After-Action Gate 执行以下操作：

1. 在 `DECISION_LOG.md` 中新增 `DEC-XXX` 条目
2. 更新受影响的 Canonical 文档（如 `Docs/26_Responsive_Presence_and_PPR_Metrics.md`）
3. 通过 Gate 提交并 Push

下次 Manus 执行 `manus_session_start.sh` 时，`git pull` 会自动获取该决策，Manus 将其视为正式架构约束。

---

## 4.1 AI 文档格式与 Macro-WP 提升路径 / AI Documentation Format and Macro-WP Promotion

进入 canonical repo 的 AI-authored documentation 必须遵循 `Docs/AI_DOCUMENT_FORMAT_STANDARD_zh.md`。该规范不替代本 workflow；它用于分类文档类型，并给出 Design Memo、Governance Charter、Runbook、Plan-only Memo、Implementation Handoff、MTRS Record、External Reference 的模板。

提升路径 / Promotion path：

1. External Reference / Manus Report 在 `Docs/Manus_Reports/` 或 `Docs/External_References/` 中保持 non-authoritative。
2. Plan-only Memo 可以提出选项，但不授权 implementation。
3. Design Memo 或 Governance Charter 在进入 canonical repo 并按需登记后，可以成为 operational guidance。
4. 任何 runtime、dependency、endpoint、schema、frozen-path、provider 或 implementation-authorizing change，在跨过对应边界时仍需要 Owner kickoff，并按需进入 DEC。
5. MTRS evidence 继续遵循 Doc 51 与 `Docs/Manual_Test_Records/README.md`；single records 不进入 `DOC_MANIFEST.json`。

Macro-WP 文档规则 / Macro-WP documentation rule：

- 不用人工工时估算治理 AI 工作。
- 使用任务粒度、自主推进范围、allowed files、forbidden files、Stop Conditions、完成标准 / Completion Criteria 与 validation commands 管理范围。
- Macro-WP 只有在 Owner 明确授权时，才可以更新多份文档。
- Macro-WP docs bundle 不预先授权 future runtime implementation。
- 正式 design / governance / review / runbook / license review 输出必须通过 bilingual body paragraph self-check：正文中文段落后紧跟对应 English paragraph，不得把 `zh-primary / en-secondary` 理解为仅标题双语或术语双语。
- Formal design, governance, review, runbook, and license review output must pass a bilingual body paragraph self-check: each Chinese body paragraph is followed by its corresponding English paragraph, and `zh-primary / en-secondary` must not be reduced to bilingual headings or terminology only.
- Owner review 可以因正文双语不成对而要求 revision；这属于 format governance revision，不等同于内容失败。
- Owner review may request a revision when body paragraphs are not bilingual pairs; this is a format governance revision and does not by itself mean the content failed.
- Final report 必须给出精确文件路径的 staging suggestion，不得使用 `git add .`。

## 5. Git 操作规范（Manus 专项）

以下规则对 Manus 强制生效：

| 规则 | 说明 |
|------|------|
| **禁止** `git add .` | 不允许任何形式的全局 add |
| **禁止** `git add Docs/Manus_Reports/` | 不允许目录级 add，必须显式列出单个文件 |
| **禁止** 直接 `git commit` | 所有 commit 必须经过 `joi-after-action-gate.sh` |
| **禁止** 直接 `git push` | 所有 push 必须经过 `joi-after-action-gate.sh` |
| **禁止** 在 dirty tree 上操作 | push 前必须确认 `git status --short` 为空 |
| **必须** verify 通过才能 push | verify 失败必须停止并报告，不得继续 |
| **仅可写入** `Docs/Manus_Reports/` | Manus 不得修改任何 Canonical 文档（`Docs/00_`–`Docs/26_` 等 Frozen 文件） |

---

## 6. 可用脚本索引

| 脚本 | 用途 | 是否修改仓库 |
|------|------|------------|
| `scripts/manus_session_start.sh` | 会话启动：pull + verify + 状态展示 | 否（只读） |
| `scripts/manus_push_report.sh <文件>` | 推送单份报告到 `Docs/Manus_Reports/` | 是（经 Gate） |
| `scripts/joi-after-action-gate.sh verify` | 运行所有检查，不提交 | 否 |
| `scripts/joi-after-action-gate.sh commit "<msg>" <文件...>` | 完整 Gate 流程：verify + add + commit + push + snapshot | 是 |
| `scripts/joi-after-action-gate.sh snapshot` | 生成真相快照到 `/tmp`，不提交 | 否 |

## Standards Preload Enforcement / 规范预加载强制项 (2026-06-04)

每个 WP 开始前，worker 必须读取并在 checkpoint 中报告以下标准源：`Docs/AI_WORKFLOW_PROMPTS.md`、`Docs/AI_DOCUMENT_FORMAT_STANDARD_zh.md`、`Docs/AI_SYNC_WORKFLOW.md`、`Docs/CURRENT_CONTEXT.md`、`Docs/51_Manual_Test_Record_System_zh.md`、`Docs/00_SOURCE_OF_TRUTH.md`、`Docs/AI_HANDOFF.md`，以及 `DECISION_LOG.md` 中最新相关 DEC。不得只依赖 chat memory 或上一轮口头约定。

Before each WP starts, the worker must read and report these standards sources in the checkpoint: `Docs/AI_WORKFLOW_PROMPTS.md`, `Docs/AI_DOCUMENT_FORMAT_STANDARD_zh.md`, `Docs/AI_SYNC_WORKFLOW.md`, `Docs/CURRENT_CONTEXT.md`, `Docs/51_Manual_Test_Record_System_zh.md`, `Docs/00_SOURCE_OF_TRUTH.md`, `Docs/AI_HANDOFF.md`, and the latest relevant DEC in `DECISION_LOG.md`. The worker must not rely only on chat memory or a previous conversational convention.

worker 必须先分类 WP：docs-only、DEC-only、MTR-only、code-only、mixed docs+code、runtime/client contract sensitive、或 frozen-path sensitive。分类结果决定允许触碰的 surface、验证 gates、是否需要 DEC / Owner approval、以及最终 checkpoint 的治理字段。

The worker must first classify the WP as docs-only, DEC-only, MTR-only, code-only, mixed docs+code, runtime/client contract sensitive, or frozen-path sensitive. That classification determines the authorized surfaces, validation gates, DEC / Owner-approval needs, and governance fields in the final checkpoint.

文档改动前后必须报告 files checked、files repaired、bilingual rule applied、skipped files and reasons、remaining bilingual risks。代码改动前后必须报告 authorized surfaces、touched surfaces、tests added/updated、dependency change or no dependency change、endpoint/WebSocket/provider/runtime/client changes or no such changes、after:verify/build/unit result、forbidden path check。

Before and after documentation changes, the worker must report files checked, files repaired, the bilingual rule applied, skipped files and reasons, and remaining bilingual risks. Before and after code changes, the worker must report authorized surfaces, touched surfaces, tests added/updated, dependency change or no dependency change, endpoint/WebSocket/provider/runtime/client changes or no such changes, after:verify/build/unit result, and forbidden-path checks.

每个 final checkpoint 必须包含 standards files read、WP classification、documentation compliance result、code governance compliance result。若任一标准源与本 prompt 冲突，应先报告冲突并请求 Owner 决策，不得自行扩大 scope。

Every final checkpoint must include standards files read, WP classification, documentation compliance result, and code governance compliance result. If any standards source conflicts with the prompt, the worker must report the conflict and request Owner direction instead of expanding scope.
