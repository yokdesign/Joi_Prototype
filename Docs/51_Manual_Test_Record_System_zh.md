# Doc 51 — Manual Test Record System（手工测试记录系统 · MTRS）章程
# Doc 51 — Manual Test Record System (MTRS) Charter

| 字段 / Field | 值 / Value |
| --- | --- |
| 文档编号 / Doc ID | 51 |
| 状态 / Status | Operational · Charter · Non-frozen |
| 适用基线 / Applicable Base | `23487b1` (`chore(release): roll changelog to v0.17.0`) |
| 落地 WP / Landed via | `WP-QA-01-MTRS-IMPLEMENT` |
| 类型 / Type | Governance / Documentation Charter |
| DEC 关系 / DEC Relation | **无 DEC**（docs-only landing per Doc 48 / Doc 49 / Doc 50 P-1 / N-1 precedent；不预占 DEC-078 编号） |
| Frozen path? | 否（`Docs/51_*` 不在 `scripts/joi-after-action-gate.sh` `FROZEN_PATTERNS` 上界 `Docs/26_` 之内） |
| Frozen-exception ledger? | 否 |
| 缩写 / Abbreviation | **MTRS** |

---

## §0. 一行定义 / One-line Definition

> **Manual Test Record System (MTRS) = 手工执行的、非自动化的、面向 Roadshow / Apple Bridge / himo-tui / curl / Debug Console / SSH tunnel / Web UI visual check 的"现场证据归档"系统。**

MTRS 关心的是"**一个人**在某个 baseline 上**亲手**执行了某个测试动作、并且**这个执行结果在未来需要被引用为证据**"的场景。MTRS 不替代任何自动化测试（`npm run test:unit` / `npm run build` / `vitest` 等），也不替代 `DECISION_LOG.md` / `DOC_MANIFEST.json` / `WORKING_ON.md` / `CHANGELOG.md` 任一职能。

---

## §1. 为什么有 MTRS / Why MTRS Exists

在 MTRS 章程出现之前，项目已经积累了**事实上的 manual test record**：

- `Docs/48_WP-A4_Apple_Bridge_Roadshow_Sync_Handoff_zh.md`（Round 1，归档于 baseline `e7f5a25`）
- `Docs/49_WP-A4_Round2_Roadshow_Session_Verify_zh.md`（Round 2，归档于 baseline `ca166ca`）

这两条 evidence 都通过 P-1 路线落地（Owner 显式 ack 不发 DEC、不创 frozen-exception、单文件归档）。当时是 **ad-hoc** 处理：每次 Round 都单开一个 Doc 编号，未来 Round 3 / Round 4 / Round N 会让 Docs/ 顶层目录持续膨胀。

MTRS 是把这个**事实上的 pattern**结构化下来，让后续所有手工测试 evidence 落入同一个抽屉 `Docs/Manual_Test_Records/`，不再占用 Doc 编号、不再污染 `required_reading` / `core_docs`、不在 `DOC_MANIFEST.json` 中持续膨胀。

---

## §2. 与 MacBook Air "Multi-Turn Roadshow Session" 旧称的关系

MacBook Air Codex 在离线 MTRS plan 中曾把缩写 MTRS 读作 "**Multi-Turn Roadshow Session**"。本章程做出**重命名 / 收敛**：

| 维度 | 本章程 (Doc 51) | MacBook Air 旧称 |
| --- | --- | --- |
| 缩写 | MTRS | MTRS |
| 全称 | Manual Test Record System | Multi-Turn Roadshow Session |
| 性质 | docs-only 证据归档系统 | 假设性的"多轮 roadshow session 录制" |
| 是否涉及 capture | **否** | 可能涉及（待评估） |
| 是否预占该方向 | **否** —— 多轮 session 录制方向独立保留，未来若启动应另起 `WP-QA-02-MULTI-TURN-ROADSHOW-CAPTURE-DEC` | — |

> **不预占声明**：本章程**不预授权、不预排除**任何 multi-turn roadshow session 录制方向；该方向涉及 capture / camera / mic / 真实用户数据，必须独立 DEC 评估（参考 DEC-075 / Doc 39 / `.cursor/rules/macbook-pro-codex-policy.mdc` 的红线）。

---

## §3. 记录范围 / Scope — 什么应当进 MTRS

下列**手工执行**的测试场景应当落地为 MTRS record：

| # | 场景 | 典型动作 | 历史先例 |
| --- | --- | --- | --- |
| 1 | **Roadshow verification** | 通过 emitter `--validate` / `--dry-run` / 单条 owner-authorized signal send 验证 `/api/dev/roadshow/*` endpoint 行为 | Doc 48 Round 1 / Doc 49 Round 2 |
| 2 | **Apple Bridge synthetic signal** | MacBook Pro Codex 在 SSH tunnel 上发 5 条 scenario `source=apple_bridge`（**合成数据**，非真实 Apple 传感器） | Doc 48 / Doc 49 |
| 3 | **himo-tui smoke / TTY observation** | `npx tsx src/tools/tui/index.ts --mock --once` / `--target ... --once` / `--ws` opt-in pull / `NO_COLOR=1` 变体 | WP-A5 Phase 1..4A-vi smoke 历史（散落在各 commit message，未归档为 MTRS） |
| 4 | **curl health / static / history checks** | `curl /health` / `curl -I /roadshow-simulator.js` / `curl /api/dev/roadshow/history` / `curl /api/dev/roadshow/latest` | WP-A4 Round 1/2/3 / WP-REVIEW-01 §5 |
| 5 | **SSH tunnel checks** | `ssh -L 7777:127.0.0.1:8891` 建立 / `ss -ltnp` 验证 / 关闭隧道 | Doc 49 / Doc 48 |
| 6 | **Debug Console / Web UI visual checks** | 浏览器打开 `http://127.0.0.1:8891/debug.html`、observe Roadshow Panel / State Narrative 是否在场 | Doc 49 §Debug Console visual check |
| 7 | **Demo dry-run combo** | emitter + himo-tui + Debug Console 三视图同步证据（per WP-REVIEW-01 §8 B2 路线） | 尚无；首次执行后归档 |

---

## §4. 不记录范围 / Out-of-Scope — 什么**不应该**进 MTRS

| # | 不记录类别 | 理由 / 替代去处 |
| --- | --- | --- |
| 1 | **自动化单元测试本体** | `npm run test:unit` 已有 `vitest` 输出 + `tests/README.md` skip ledger；MTRS 不重复 |
| 2 | **`npm install` / `npm ci` / lockfile churn** | 走 CHANGELOG release section（参考 v0.17.0 release log） |
| 3 | **`bash scripts/joi-after-action-gate.sh verify` 单次输出** | 已嵌入每次 chore / WP 的 commit message；MTRS 不重复 |
| 4 | **Real user data** | 严禁；触线即拒（见 §8 R5） |
| 5 | **Raw sensor data** | 严禁；camera / mic / AVFoundation / Vision / CoreML / HealthKit / ARKit / Photos / Xcode / depth / lidar / GSR / heart-rate 任一原始输出（见 §8 R4） |
| 6 | **Secrets / tokens / private keys** | 严禁；`OPENROUTER_API_KEY` / vendor API key / GitHub PAT / SSH private key / PEM / PGP block（见 §8 R1-R3） |
| 7 | **Binary media** | 严禁；`.png` / `.jpg` / `.gif` / `.mp3` / `.wav` / `.mp4` / `.mov` / `.zip` / `.tar.gz`（见 §8 R8） |
| 8 | **CI 自动化日志** | 不需要：项目当前无 CI，所有 verify 走本地 `gate verify` 命令 |
| 9 | **Performance benchmark 长串数据** | 大批量 numeric metrics 走专门 audit doc（参考 Doc 27 / Doc 34 / Doc 45）；MTRS 只记录"是否发生 / 是否符合预期"的离散事实 |
| 10 | **Plan-only 草案 / DEC-PREP 报告** | plan-only checkpoint 不入 MTRS（precedent：`WP-A5-PHASE-1-DEC-PREP` / `WP-A5-PHASE-4-DEC-PREP` / `CHORE-GOV-01-PLAN-ONLY` 均未归档）；若 Owner 显式需要归档，另开 `WP-...-DOC-ARCHIVE` |

---

## §5. 状态枚举 / Status Taxonomy

MTRS record 的 `status` 字段只能取下列值之一（在 record `Front-matter` 中声明）：

| 值 | 含义 | 何时使用 |
| --- | --- | --- |
| `Historical · Verify Evidence · Non-frozen` | 已执行的验证证据；时点快照；不影响 runtime | Round 1/2/3 形态；大多数 MTRS record 用此 |
| `Historical · Sync Handoff · Non-frozen` | 跨 worker 的同步移交快照（例如 MacBook Pro 完成动作、HIMO-KL-JOI 端记录 evidence） | Doc 48 形态 |
| `Historical · Smoke Evidence · Non-frozen` | 短时 smoke 测试的快照（如 himo-tui mock once / target once 一次性输出） | himo-tui phase 切换时 |
| `Operational · Test Record · Non-frozen` | 当前正在使用、非历史快照的活记录（罕见；大多数情况下记录完成即变 Historical） | 例如长时间观察日记 |
| `Superseded` | 已被新 record 覆盖；保留 in-tree 但标注 `superseded_by: <record_id>` | 例如 Round N 取代 Round N-1（但建议不主动 supersede，让历史并存） |
| `Blocked / Not Run` | 计划执行但因前置条件不满足未运行；保留以记录 blocker | 极少；通常 plan-only 报告已经承担此角色 |

### 状态变更原则

- record 一经 commit，`status` 字段**只能向 `Superseded` 单向迁移**，不能改回 `Historical` / `Operational`
- `superseded_by` 字段在被 supersede 时**必须**填写指向新 record 的 `record_id`
- 不允许"软删除"：要让一个 record 退出有效集合，必须 supersede 它，不能删除其文件

---

## §6. 文件命名规则 / File Naming Convention

```
Docs/Manual_Test_Records/<YYYY-MM-DD>_<wp-id-lowercase>_<short-tag>.md
```

| 字段 | 规则 | 例子 |
| --- | --- | --- |
| `<YYYY-MM-DD>` | 测试**执行**日期（不是归档日期；若错位则归档日期写在 `archived_at`，不进文件名） | `2026-05-28` |
| `<wp-id-lowercase>` | 对应 WP ID 全小写、连字符化 | `wp-a4-round3` / `wp-a5-demo-dry-run` |
| `<short-tag>` | 可选；语义化短标签（`apple-bridge` / `tui-smoke` / `roadshow-rehearsal`） | `apple-bridge` |

**约束**：
- **不**使用 `_zh` 后缀（per Doc 48 / Doc 49 precedent；单条 record 双语混排自由，文件名保持中性）
- 同一日期同一 WP 多条 record 用 `_r2` / `_part2` / `_followup` 等 short-tag 区分（例如 `2026-05-28_wp-a4-round3-apple-bridge_followup.md`）
- 文件名只能含 ASCII；不允许中文 / emoji / 空格

---

## §7. Record Schema / 记录结构

每条 MTRS record **必须**包含下列 sections。可缺省的 section 标注 `[OPTIONAL]`，其余为 `[REQUIRED]`。

### §7.0 Front-matter `[REQUIRED]`

YAML-like 表格，至少包含：

| 字段 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `record_id` | string | 是 | 与文件名同（不含 `.md` 后缀） |
| `work_package` | string | 是 | WP ID，如 `WP-A4-ROUND-3-APPLE-BRIDGE` |
| `executed_at` | string | 是 | ISO 日期（精确到日；带 `（UTC+8）` 时区注） |
| `archived_at` | string | 是 | 归档日期（可与执行日期同） |
| `canonical_baseline` | string | 是 | 当时 `origin/main` HEAD 短哈希 + commit message |
| `executing_worker` | string | 是 | 执行端（如 `MacBook Pro · Codex` / `HIMO-KL-JOI · Opus 4.7`） |
| `canonical_source` | string | 是 | 永远 `HIMO-KL-JOI VPS`（per DEC-076） |
| `status` | string | 是 | 见 §5 枚举 |
| `supersedes` | string | 否 | 被本 record 取代的旧 record_id；无则 `（无）` |
| `superseded_by` | string | 否 | 取代本 record 的新 record_id；无则 `（无）` |

### §7.1 Session Metadata `[REQUIRED]`

执行环境的关键事实：网络拓扑、SSH tunnel 状态、emitter 版本（如适用）、是否使用 dry-run latch、等。

### §7.2 Test Records `[REQUIRED]`

逐条测试动作 + 期望 + 实际结果。建议表格化，列：`#` / `scenario / step` / `endpoint or command` / `expected` / `actual` / `status`。

### §7.3 Evidence Items `[REQUIRED]`

可被未来 audit 验证的客观证据：HTTP status / response body 摘要 / `ss -ltnp` 输出 / 命令行输出 / 等。

### §7.4 Redaction Notes `[REQUIRED]`

声明本 record 已应用的脱敏措施（与 §8 红线一一对应）。

### §7.5 Non-claims `[REQUIRED]`

声明本 record **不**声称的内容（运行时改动、schema 改动、capture 授权、合规审查、等）。

### §7.6 Cross-references `[OPTIONAL]`

指向相关 Doc / DEC / 历史 record / 红线 rule 文件。

---

## §8. Redaction Rules / 红线 R1-R10

| # | 红线 | 强制度 | 说明 |
| --- | --- | --- | --- |
| **R1** | **No secret** | MUST | 不嵌入 `.env` / `.env.tts-shootout` / `OPENROUTER_API_KEY` / 任何 vendor API key / dotenv 文件内容 |
| **R2** | **No token** | MUST | 不嵌入 GitHub PAT / deploy token / SSH session token / GH CLI token / cookie |
| **R3** | **No private key** | MUST | 不嵌入 `~/.ssh/id_*` / `joi_github_readonly_ed25519` / 任何 PEM block / PGP block |
| **R4** | **No raw sensor** | MUST | 不嵌入摄像头帧 / 麦克音频 / AVFoundation / Vision / CoreML / HealthKit / ARKit / Photos / depth / lidar / GSR / heart-rate 任何原始输出 |
| **R5** | **No real user data** | MUST | 不嵌入真实用户 utterance / chat transcript / PII / email / 手机号 / 真实姓名 / 地址 |
| **R6** | **sessionId / turnId redaction** | MUST | 末 6 字符 + 前缀 `…`（per DEC-075 boot attestation 模式；与 `src/tools/tui/ws.ts` `redactSessionId` 一致） |
| **R7** | **Local path redaction** | MUST | 不嵌入 macOS 个人 home 目录路径（filesystem root 下 `Users` 目录形态）/ Windows 个人 home 目录路径（`C:` 盘下 `Users` 目录形态）/ 任何 worker 个人路径；HIMO-KL-JOI 上 `/home/agent/Joi_Prototype/...` 保留（canonical anchor，非 PII） |
| **R8** | **No binary media** | MUST | 不附 `.png` / `.jpg` / `.gif` / `.mp3` / `.wav` / `.mp4` / `.mov` / `.zip` 等二进制；全部 record ASCII markdown only |
| **R9** | **No frozen path touch as record evidence** | MUST | record 内容不作为 frozen-path 改动证据；任何 frozen-path 修改仍需独立 DEC + frozen-exception ledger |
| **R10** | **No impersonation** | SHOULD | record 不冒充 owner 决策；不替代 DECISION_LOG；status 字段不可标 "Authoritative" |

---

## §9. Pre-commit Self-check / 落 commit 前自核清单

在 `gate commit` 之前，append-only worker **必须**自核：

- [ ] 全文 secrets / tokens / private key 前缀正则扫描 → 0 命中（R1-R3；具体正则形态见 WP kickoff 验证命令清单）
- [ ] 全文 local home path 正则扫描（macOS `Users` 目录形态 + Windows `C:` 盘 `Users` 目录形态）→ 0 命中（R7；具体正则形态见 WP kickoff 验证命令清单）
- [ ] 全文 sessionId / turnId 形态 → 全部满足末 6 + 前缀 `…`（R6）
- [ ] 文件 `find Docs/Manual_Test_Records/ -type f \! -name '*.md'` → 0 匹配（R8）
- [ ] file size `wc -c <record>` < 200 KB
- [ ] Front-matter 11 个必需字段全部就位（§7.0）
- [ ] `status` 取值 ∈ §5 枚举
- [ ] `non-claims` section 在场（§7.5）

---

## §10. 与 DECISION_LOG / DOC_MANIFEST / WORKING_ON / CHANGELOG 的关系

| 文件 | MTRS 与其关系 |
| --- | --- |
| `DECISION_LOG.md` | MTRS record **不**替代 DEC；任何 runtime / schema / endpoint / dependency / frozen-path 改动仍走 DEC。MTRS record 可在 evidence 中**引用**已生效的 DEC（如 "per DEC-077 §Phase 4A 蓝图"），但不能**创建**或**修改** DEC |
| `Docs/DOC_MANIFEST.json` | Doc 51 章程 + `Docs/Manual_Test_Records/README.md` 进 `operational_docs`；**单条 record 不进 manifest**（见 §11）；`required_reading` / `core_docs` / `historical_docs` 不动 |
| `WORKING_ON.md` | 一次 MTRS implement 通常对应一个 WP（如 `WP-QA-01-MTRS-IMPLEMENT` / `WP-A4-ROUND-3`），WP 完成后走 Active → Recently Completed 的标准生命周期；Queued 中可以保留 "下一轮 round" placeholder |
| `CHANGELOG.md` | 每次新增 record 时在 `## Unreleased` 顶部 prepend 一条 `docs(qa): ...` light entry；进入下一次 `## [date] vX.Y.Z` release section 时与其他 entry 一同被卷入 |

---

## §11. Manifest 策略 / Manifest Policy

| 类别 | 是否进 `DOC_MANIFEST.json` | 理由 |
| --- | --- | --- |
| **Doc 51 章程**（本文档） | **是**，`operational_docs`，role=`manual_test_record_system_charter` | 章程是 governance artifact，单点真相源 |
| **`Docs/Manual_Test_Records/README.md`** | **是**，`operational_docs`，role=`manual_test_records_directory_entry` | 目录入口；提供 Index 导航 |
| **单条 records**（`Docs/Manual_Test_Records/*.md`） | **否** | (1) 高频追加，每条入 manifest 会让 manifest 持续膨胀；(2) 单条 record 不是 governance artifact，只是 evidence snapshot；(3) `README.md` 末尾 `## Index` 段已提供导航；(4) `git log -- Docs/Manual_Test_Records/` 是辅助检索手段 |
| **`Docs/48_*` / `Docs/49_*`**（pre-MTRS sibling） | **保持现状**（已在 `historical_docs`） | 不删、不修改其 manifest entry；只在 README Index 中加 soft pointer |

---

## §12. Soft-backfill 策略 / Backfill Policy

对 Doc 48（Round 1）/ Doc 49（Round 2）：

**采用 soft backfill**：

- **保留** Doc 48 / Doc 49 文件本体、manifest entry、状态分类、文件路径 —— 全部**字节等价**
- **仅在** `Docs/Manual_Test_Records/README.md` 末尾 `## Index` 段添加两行 cross-reference pointer，文字明确标注 `_pre-MTRS sibling_`
- **不做** hard backfill：不复制 Doc 48 / Doc 49 内容到 `Docs/Manual_Test_Records/2026-05-26_*.md` 这类伪文件；避免冒充重新执行

---

## §13. Non-claims / 非声明

本章程：

- **未**修改 `src/**` / `tests/**` / `public/**` / `tools/**` / `scripts/**` / `package.json` / `package-lock.json` / `tsconfig.json` / `DECISION_LOG.md`
- **未**修改 frozen docs（`Docs/00_*` ~ `Docs/26_*`）
- **未**预占任何 DEC 编号；不冒充 DEC
- **未**预授权任何 capture / camera / mic / 真用户数据 / 训练数据 / 生产部署 / 法律合规审查
- **未**修改 runtime contract / `RoadshowSignal` schema / WebSocket protocol / `ServerMessage` / `ClientMessage` / Unity-facing contract
- **未**新增 npm dependency
- **未**新增 HTTP / WebSocket endpoint（章程 v1.0 发布时的状态；后续 endpoint 授权见 §13.1）
- **未**触 HIMO-KL-JOI runtime port 8891 / OPC container / 任何 frozen-exception ledger / Walla WEM untracked report / Google Drive mirror
- **未**预排除 "Multi-Turn Roadshow Session" 方向 —— 仅做术语收敛；该方向若启动必须独立 DEC

### §13.1 端点授权时序 / Endpoint Authorization Timeline

> 本小节是为了让未来 worker grep `endpoint` / `HTTP` 时找到 explicit reconciliation declaration，与 `DECISION_LOG.md` §Numbering Note 同性质。

| 时点 | 状态 | 依据 |
| --- | --- | --- |
| 章程 v1.0 commit（per WP-QA-01-MTRS-IMPLEMENT） | 无 endpoint；MTRS draft 仅靠手工创建文件 / Operator Panel client-side 复制 | 本章程 §13 第 7 项 non-claim |
| **DEC-078 commit**（per WP-A5-REHEARSAL-OPERATOR-PHASE-3-DEC-IMPLEMENT） | 授权两 endpoint：`POST /api/dev/mtrs/validate-record` + `POST /api/dev/mtrs/write-record`；feature flag `JOI_MTRS_FILE_WRITER_ENABLED` default-off；Origin local-only；服务端独立 R1-R10 scrubber；filename 白名单严格闭集 `Docs/Manual_Test_Records/<YYYY-MM-DD>_<wp-id-lowercase>_<short-tag>.md`；dirty-tree gate 仅放行 Walla WEM untracked；**不**自动 commit / push / 改 README / CHANGELOG / WORKING_ON | `DECISION_LOG.md` §DEC-078 |
| Phase 3A 实施 commit（WP-A5-REHEARSAL-OPERATOR-PHASE-3A-VALIDATE-ONLY-IMPLEMENT，待 owner kickoff） | `validate-record` endpoint 实施落地；纯校验、不写盘 | 本章程 §8 R1-R10 + §6 + §7.0 + §5 |
| Phase 3B 实施 commit（WP-A5-REHEARSAL-OPERATOR-PHASE-3B-FILE-WRITER-IMPLEMENT，待 owner kickoff） | `write-record` endpoint 实施落地；写盘至白名单路径、不做任何 git mutation | DEC-078 §B + 本章程 §6 |
| Phase 3C / 3D（README Index updater / commit helper） | **未授权** —— 需独立新 DEC（备号 DEC-079，DEC-078 不强制预占） | DEC-078 §Phase 3C / 3D |

**关键不变式**（本章程与 DEC-078 共同 enforce）：

- DEC-078 endpoint **不**修改本 README（`Docs/Manual_Test_Records/README.md`）/ `CHANGELOG.md` / `WORKING_ON.md` / `Docs/DOC_MANIFEST.json` / `DECISION_LOG.md` 任一字节 — Doc 51 §10 的 owner-maintained 路径保持不变
- DEC-078 endpoint **不**调 `git add` / `git commit` / `git push` —— record 的 commit 路径仍是 worker 在 HIMO-KL-JOI 上手工跑 `bash scripts/joi-after-action-gate.sh verify` + `bash scripts/joi-after-action-gate.sh commit '<msg>' <file>`
- DEC-078 endpoint 的 feature flag `JOI_MTRS_FILE_WRITER_ENABLED` 与 Roadshow ingest flag `JOI_ROADSHOW_INGEST_ENABLED` 是**两条独立 flag**，never shared、never combined；Phase 2 send-enabled console（若未来启动）使用第三条独立 flag

---

## §14. Cross-references / 交叉引用

- 历史先例（pre-MTRS sibling）：
  - `Docs/48_WP-A4_Apple_Bridge_Roadshow_Sync_Handoff_zh.md`（Round 1，归档于 baseline `e7f5a25`）
  - `Docs/49_WP-A4_Round2_Roadshow_Session_Verify_zh.md`（Round 2，归档于 baseline `ca166ca`）
- 首条 MTRS canonical record：
  - `Docs/Manual_Test_Records/2026-05-28_wp-a4-round3-apple-bridge.md`（Round 3，归档于 baseline `23487b1`）
- 章程治理依据：
  - `Docs/00_SOURCE_OF_TRUTH.md` §0（HIMO-KL-JOI 正名）
  - `DECISION_LOG.md` DEC-075（TUI Phase 1 boot attestation redaction 模式来源）
  - `DECISION_LOG.md` DEC-076（HIMO-KL-JOI 唯一工程真相源）
  - `DECISION_LOG.md` DEC-077（zero-dep TUI Phase 4 决策；与本章程无冲突）
  - `DECISION_LOG.md` DEC-078（MTRS File Writer endpoint authorization；本章程 §6 / §7.0 / §8 / §5 在 endpoint 服务端实现中复用；本章程 §13.1 与 DEC-078 共同 enforce 不变式）
- 数据治理 / 红线协同：
  - `Docs/39_HIMO_Data_Governance_and_Collection_Readiness.md`
  - `Docs/43_Roadshow_Multimodal_Signal_Contract_and_Debug_Simulator_Design_Memo.md`
  - `.cursor/rules/macbook-pro-codex-policy.mdc`（Apple sensor 红线）
- 自动化测试治理（互补）：
  - `tests/README.md`（skip ledger）
  - `scripts/joi-after-action-gate.sh`（frozen-path 守门 + `verify` / `commit` pipeline）

---

## §15. 章程版本 / Charter Versioning

| 版本 | 日期 | baseline | 改动 |
| --- | --- | --- | --- |
| v1.0 | 2026-05-28 | `23487b1` | 首版；WP-QA-01-MTRS-IMPLEMENT 落地 |

未来章程改动**应当**：

- 通过新 WP（如 `WP-QA-01-MTRS-CHARTER-UPDATE`）落地
- 在 `CHANGELOG.md` `## Unreleased` 顶部加 light entry
- 不需要 DEC（除非涉及 frozen-path 或 runtime / contract 改动）
- 历史 record 字节等价 —— 章程演进不追溯改写旧 record

---

> **章程结束** / End of Charter
