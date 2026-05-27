# Manual Test Record — WP-A4 Round 3 · Apple Bridge

> 本文件遵循 [`Docs/51_Manual_Test_Record_System_zh.md`](../51_Manual_Test_Record_System_zh.md) §7 record schema。
>
> 本文件**不**入 `Docs/DOC_MANIFEST.json`；导航点见 [`Docs/Manual_Test_Records/README.md`](./README.md) §3 Index。

---

## §0. Front-matter

| 字段 / Field | 值 / Value |
| --- | --- |
| `record_id` | `2026-05-28_wp-a4-round3-apple-bridge` |
| `work_package` | `WP-A4-ROUND-3-APPLE-BRIDGE` |
| `executed_at` | 2026-05-28（UTC+8） |
| `archived_at` | 2026-05-28（UTC+8） |
| `canonical_baseline` | `23487b1` (`chore(release): roll changelog to v0.17.0`) |
| `executing_worker` | MacBook Pro · Codex |
| `canonical_source` | HIMO-KL-JOI VPS（per DEC-076） |
| `status` | `Historical · Verify Evidence · Non-frozen` |
| `supersedes` | （无；与 Doc 48 Round 1 / Doc 49 Round 2 并存为历史快照，不 supersede 任一） |
| `superseded_by` | （无；如未来出现 Round 4 取代本 record，将在此回填 record_id） |
| `landed_via` | `WP-QA-01-MTRS-IMPLEMENT`（本 record 在 MTRS 章程落地同 chore 内归档） |

---

## §1. Session Metadata

| 维度 | 值 |
| --- | --- |
| Network topology | MacBook Pro (Codex) `127.0.0.1:7777` → SSH tunnel → HIMO-KL-JOI `127.0.0.1:8891` |
| SSH tunnel command 形态 | `ssh -L 7777:127.0.0.1:8891 <himo-kl-joi-host>` （per Doc 49 形态；具体 host alias 见 owner `~/.ssh/config`，本 record 不外露） |
| Tunnel 生命周期 | Verified-up before sends → 5 sends → Verified closed after sends |
| Emitter | `tools/roadshow_emitter.js`（HIMO-KL-JOI repo 内 source；MacBook Pro 通过 git clone 同步获取，Round 3 执行时与 baseline `23487b1` 一致） |
| Emitter safety surface | `--help` / `--validate` / `--dry-run` 在执行 single sends 之前均已被 worker 走过，无 schema 错误、无网络副作用 |
| Endpoint | `POST /api/dev/roadshow/signal` |
| Read-only checks | `GET /health` / `GET /roadshow-simulator.js` (HEAD) / `GET /api/dev/roadshow/history` / `GET /api/dev/roadshow/latest` |
| Owner authorization | 每条 single send 均为 owner-authorized；非自动循环、非脚本批量、非 fuzz |
| Roadshow source label | `apple_bridge`（合成 scenario，非真实 Apple 传感器） |
| HIMO-KL-JOI HEAD when verified | `23487b1`（与 baseline 一致） |
| Runtime restart | 否；不触 runtime 重启、不改 .env、不改 unit file |
| Repo modification | 否；不 stage / 不 commit / 不 push |

---

## §2. Test Records — 5 Owner-authorized Single Sends

> 每条均为单条 owner-authorized POST；status code 来自 endpoint 响应；scenario 顺序与 emitter 调用顺序一致。

| # | Scenario | Endpoint | Expected | Actual | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | `approach_screen` | `POST /api/dev/roadshow/signal` | 202 Accepted；payload 写入 history ring buffer | 202 Accepted；timestampMs=1779908490339 落库；`interactionState=seeking_closeness` `confidence=1` | ✅ |
| 2 | `long_silence` | `POST /api/dev/roadshow/signal` | 202 Accepted | 202 Accepted；timestampMs=1779908496106；`interactionState=calm` `confidence=0.85` | ✅ |
| 3 | `fast_speech` | `POST /api/dev/roadshow/signal` | 202 Accepted | 202 Accepted；timestampMs=1779908500807；`interactionState=anxious` `confidence=0.9` | ✅ |
| 4 | `fragile_memory` | `POST /api/dev/roadshow/signal` | 202 Accepted | 202 Accepted；timestampMs=1779908505181；`interactionState=fragile` `confidence=0.7` | ✅ |
| 5 | `leaving_frame` | `POST /api/dev/roadshow/signal` | 202 Accepted；成为 `/latest` head | 202 Accepted；timestampMs=1779908509436；`interactionState=calm` `confidence=0.6`；`/latest` 反映此条 | ✅ |

**汇总**：5/5 sends 202 Accepted；endpoint 行为符合 `RoadshowSignal` schema 与 ring buffer cap=5 设计。

---

## §3. Evidence Items

### §3.1 Runtime health

- `GET /health` → 200 OK；body 包含 `ok: true`（或等价语义）；与 WP-REVIEW-01 §5 同 baseline 一致

### §3.2 Static asset

- `HEAD /roadshow-simulator.js` → 200；`Content-Type: application/javascript`；asset 可正常加载

### §3.3 SSH tunnel

- 建立：`ssh -L 7777:127.0.0.1:8891 ...` → 端口本地 listening
- 验证：MacBook Pro 端 `ss -ltnp` / `lsof -i :7777` 报告 listener 在场
- 关闭：5 条 sends 完成后断开；端口释放
- 全程未在 MacBook Pro 端写入任何持久脚本

### §3.4 Emitter safety surface

- `node tools/roadshow_emitter.js --help` → usage 打印，无副作用
- `... --validate <scenario>` → schema OK（5 个 scenario 均通过）
- `... --dry-run <scenario>` → 只本地序列化，不发网络（`network=not attempted`）
- 在 owner-authorized single sends 之前已逐条走过 `--validate`

### §3.5 `/history` payload summary（按时间倒序）

> 字段裁剪：仅保留 `scenario` / `timestampMs` / `interactionState` / `confidence`；不外露完整 payload；`sessionId` / `turnId` 若存在按 §6 redaction 规则末 6 + 前缀 `…`。

| Scenario | timestampMs | interactionState | confidence |
| --- | --- | --- | --- |
| `leaving_frame` | 1779908509436 | `calm` | 0.6 |
| `fragile_memory` | 1779908505181 | `fragile` | 0.7 |
| `fast_speech` | 1779908500807 | `anxious` | 0.9 |
| `long_silence` | 1779908496106 | `calm` | 0.85 |
| `approach_screen` | 1779908490339 | `seeking_closeness` | 1 |

**Ring buffer 观察**：

- `/history` count = **5**
- `apple_bridge` source count = **5**
- ring buffer cap=5 行为符合预期；本轮 5 条恰好填满，未触发 evict
- `/latest` = `leaving_frame`（与第 5 条 send 一致）

### §3.6 Debug Console visual check

> Owner 在 MacBook Pro 浏览器（127.0.0.1:7777）上完成下列视觉确认；本 record 不附 binary screenshot（R8）。

- Debug Console `<title>` 加载完成
- "Roadshow Panel" 切换到 visible 状态
- source 切到 `apple_bridge`
- "State Narrative" 板块在场
- 5 条 history 在 Roadshow Panel 列表可见
- 无 console error overlay

---

## §4. Redline Confirmation / 红线确认

| 红线 | 状态 | 说明 |
| --- | --- | --- |
| No camera | ✅ | MacBook Pro 未启动任何 camera capture；apple_bridge 是**合成 scenario** |
| No mic | ✅ | MacBook Pro 未启动任何 mic capture |
| No AVFoundation | ✅ | 未调用 AVFoundation API |
| No Vision | ✅ | 未调用 Apple Vision framework |
| No CoreML | ✅ | 未调用 CoreML inference |
| No raw sensor | ✅ | depth / lidar / HealthKit / ARKit / Photos / GSR / heart-rate 任一原始输出均未涉及 |
| No real user data | ✅ | 所有 payload 为 emitter scenario 模板生成；无真实 utterance / chat / PII |
| No repo modification | ✅ | `git status` 在 Round 3 期间在 MacBook Pro 与 HIMO-KL-JOI 两端均保持 untracked-only / clean |
| No commit | ✅ | Round 3 期间 worker 未发 commit；本 record 由 WP-QA-01-MTRS-IMPLEMENT 单独归档 |
| No push | ✅ | Round 3 期间 worker 未 push |
| No runtime restart | ✅ | HIMO-KL-JOI runtime 进程不被本 round 触动 |
| No OPC container touch | ✅ | OPC 4×4090 跳板 SSH 不涉及；container 不启动 |
| No Google Drive direct edit | ✅ | mirror 同步由 owner 在 Win11 端独立完成；本 round 不直接写 Drive |
| No Walla WEM touch | ✅ | Walla WEM untracked report 不读不写不引用其内容 |

---

## §5. Status / 当前状态

`Historical · Verify Evidence · Non-frozen`

- **Historical**：record 描述的是 2026-05-28 一次时点快照
- **Verify Evidence**：本 record 是验证证据；非 capture / 非生产数据
- **Non-frozen**：本 record 不在 frozen-path（`Docs/00_*` ~ `Docs/26_*`），未来可走 `Superseded` + `superseded_by` 单向迁移路径

---

## §6. Redaction Notes / 脱敏说明

本 record 已应用章程 §8 红线，自核结论：

- **R1 No secret**：本 record 全文 secret-prefix 正则扫描命中数 0（与 WP kickoff §验证命令 3 一致）
- **R2 No token**：未嵌入任何 GitHub PAT / GH CLI token / deploy token / cookie
- **R3 No private key**：未嵌入 `~/.ssh/id_*` / `joi_github_readonly_ed25519` / PEM / PGP block
- **R4 No raw sensor**：apple_bridge 是合成 scenario，无任何摄像头帧 / 麦音频 / sensor raw bytes / Apple framework binary output
- **R5 No real user data**：无真实 utterance / chat / PII
- **R6 sessionId / turnId redaction**：history payload summary 表格未列 `sessionId` / `turnId`；若未来回填须末 6 + 前缀 `…`
- **R7 Local path redaction**：未列 MacBook Pro 个人 home 目录路径（macOS `Users` 目录形态全部隐去；具体路径形态参考 Doc 51 §8 R7）；SSH alias 隐去；HIMO-KL-JOI canonical 路径 `/home/agent/Joi_Prototype/...` 保留（非 PII）
- **R8 No binary media**：未附 `.png` / `.jpg` / `.gif` / `.mp3` / `.wav` / `.mp4` / `.mov` / `.zip` 等
- **R9 No frozen path touch as record evidence**：本 record 不作为任何 frozen-path 改动证据
- **R10 No impersonation**：本 record 不冒充 owner 决策；status 字段非 `Authoritative`

---

## §7. Non-claims / 非声明

本 record：

- **未**修改 `src/**` / `tests/**` / `public/**` / `tools/**` / `scripts/**` / `package.json` / `package-lock.json` / `tsconfig.json` / `DECISION_LOG.md`
- **未**修改 frozen docs（`Docs/00_*` ~ `Docs/26_*`）
- **未**修改 runtime contract / `RoadshowSignal` schema / WebSocket protocol / Unity-facing contract / endpoint 路径
- **未**新增 npm dependency / HTTP endpoint / WebSocket endpoint
- **未**预占任何 DEC 编号；不冒充 DEC；不替代 DECISION_LOG
- **未**预授权任何 capture / camera / mic / 真实用户数据 / 训练数据 / 生产部署 / 法律合规审查
- **未**重启 HIMO-KL-JOI runtime；**未**触 OPC container；**未**触 Walla WEM untracked report；**未**直接编辑 Google Drive mirror
- **未**预占 "Multi-Turn Roadshow Session" 方向；apple_bridge **合成** scenario 与未来 multi-turn capture 不构成预授权
- **未**改 `Docs/DOC_MANIFEST.json` 中 `required_reading` / `core_docs` / `historical_docs` 任何条目
- **未**改 Doc 48 / Doc 49 文件字节 —— 仅在 `Docs/Manual_Test_Records/README.md` `## Index` 段添加 soft pointer

---

## §8. Cross-references / 交叉引用

- 章程 / Charter: [`Docs/51_Manual_Test_Record_System_zh.md`](../51_Manual_Test_Record_System_zh.md)
- 目录入口 / Directory entry: [`Docs/Manual_Test_Records/README.md`](./README.md)
- Pre-MTRS sibling — Round 1: [`Docs/48_WP-A4_Apple_Bridge_Roadshow_Sync_Handoff_zh.md`](../48_WP-A4_Apple_Bridge_Roadshow_Sync_Handoff_zh.md)
- Pre-MTRS sibling — Round 2: [`Docs/49_WP-A4_Round2_Roadshow_Session_Verify_zh.md`](../49_WP-A4_Round2_Roadshow_Session_Verify_zh.md)
- Roadshow signal 设计：`Docs/43_Roadshow_Multimodal_Signal_Contract_and_Debug_Simulator_Design_Memo.md`
- 数据治理 / 红线：`Docs/39_HIMO_Data_Governance_and_Collection_Readiness.md`
- Apple sensor 红线：`.cursor/rules/macbook-pro-codex-policy.mdc`
- 治理 DEC：`DECISION_LOG.md` DEC-075 / DEC-076 / DEC-077

---

> **Record 结束** / End of Record
