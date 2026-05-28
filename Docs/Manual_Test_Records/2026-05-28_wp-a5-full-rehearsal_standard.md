# Manual Test Record — WP-A5 Full Rehearsal · standard

> 本文件遵循 [`Docs/51_Manual_Test_Record_System_zh.md`](../51_Manual_Test_Record_System_zh.md) §7 record schema。
>
> 本文件**不**入 `Docs/DOC_MANIFEST.json`；导航点见 [`Docs/Manual_Test_Records/README.md`](./README.md) §3 Index。

---

## §0 Front-matter

| 字段 / Field | 值 / Value |
| --- | --- |
| `record_id` | `2026-05-28_wp-a5-full-rehearsal_standard` |
| `work_package` | `WP-A5-FULL-REHEARSAL-IMPLEMENT` |
| `executed_at` | 2026-05-28（UTC+8） |
| `archived_at` | 2026-05-28（UTC+8） |
| `canonical_baseline` | `92a36ed` |
| `executing_worker` | MacBook Pro · Codex + HIMO-KL-JOI · Opus 4.7 |
| `canonical_source` | HIMO-KL-JOI VPS（per DEC-076） |
| `status` | `Historical · Verify Evidence · Non-frozen` |
| `supersedes` | （无）|
| `superseded_by` | （无）|
| `landed_via` | `WP-A5-FULL-REHEARSAL-IMPLEMENT`（drafted by Rehearsal Operator Phase 1） |

---

## §1 Session Metadata

| 维度 | 值 |
| --- | --- |
| Preflight checked_at | 2026-05-28T12:36:37.440Z |
| Network topology | MacBook Pro `127.0.0.1:7777` → SSH tunnel → HIMO-KL-JOI `127.0.0.1:8891` |
| Tunnel 生命周期 | Verified-up before sends → 5 sends → Verified closed after sends |
| Emitter 位置 | MacBook Pro local（path 见 Round 3 record 引用，避免在本 record 重复路径泄露） |
| Emitter --help ok | ✅ |
| Emitter --validate (5 scenarios) ok | ✅ |
| Emitter --dry-run (network not attempted) ok | ✅ |
| 5 owner-authorized sends done | ✅ |
| Tunnel verified-up-then-closed | ✅ |
| Roadshow source label | `apple_bridge`（合成 scenario，非真实 Apple 传感器）|
| Owner authorization | 每条 single send 均为 owner-authorized；非自动循环、非脚本批量、非 fuzz |
| Runtime restart | 否 |
| Repo modification | 否（rehearsal 期间）|

---

## §2 Test Records — 5 Owner-authorized Single Sends

| # | Scenario | Status | interactionState | confidence | timestampMs | page-read latency (ms) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `approach_screen` | OBSERVED_IN_HISTORY | seeking_closeness | 1 | 1779971734745 | 62695 |
| 2 | `long_silence` | OBSERVED_IN_HISTORY | calm | 0.85 | 1779971739183 | 58257 |
| 3 | `fast_speech` | OBSERVED_IN_HISTORY | anxious | 0.9 | 1779971745217 | 52223 |
| 4 | `fragile_memory` | OBSERVED_IN_HISTORY | fragile | 0.7 | 1779971749711 | 47729 |
| 5 | `leaving_frame` | OBSERVED_IN_HISTORY | calm | 0.6 | 1779971754188 | 43252 |

> page-read latency = `preflight.checked_at − history[i].timestampMs`，含 emit→ingest→ring buffer→/history→fetch 全链路；**不**是纯网络 RTT，**不**是 SLA。

**汇总**：5/5 sends 通过状态确认。

---

## §3 Evidence Items

### §3.1 Runtime health
- `GET /health` → 200 body=`{"ok":true,"service":"joi-phase1-prototype"}`

### §3.2 Static asset
- `GET /roadshow-simulator.js` → 200；Content-Type `application/javascript; charset=utf-8`

### §3.3 SSH tunnel
- 建立 → 验证 listener 在场 → 5 sends 完成后关闭；端口释放
- 全程未在 MacBook Pro 端写入任何持久脚本

### §3.4 Emitter safety surface
- `--help` ✅
- `--validate` (5 scenarios) ✅
- `--dry-run` (network not attempted) ✅

### §3.5 `/history` payload summary（按时间倒序）

> 字段裁剪：仅保留 `scenario`(matched) / `timestampMs` / `interactionState` / `confidence`；不外露完整 payload。

| Scenario(matched) | timestampMs | interactionState | confidence |
| --- | --- | --- | --- |
| `leaving_frame` | 1779971754188 | `calm` | 0.6 |
| `fragile_memory` | 1779971749711 | `fragile` | 0.7 |
| `fast_speech` | 1779971745217 | `anxious` | 0.9 |
| `long_silence` | 1779971739183 | `calm` | 0.85 |
| `approach_screen` | 1779971734745 | `seeking_closeness` | 1 |

**Ring buffer 观察**：

- `/history` count = **5**
- `apple_bridge` source count = **5**
- ring buffer cap=5 行为：✅ 符合预期
- `/latest` = `leaving_frame`

### §3.6 Debug Console visual check

- Debug Console opened: ✅
- Roadshow Panel visible (after enabling JOI_ROADSHOW_PANEL_ENABLED): ✅
- Source switched to `apple_bridge`: ✅
- Latest reflected final scenario: ✅
- State Narrative present: ✅

### §3.7 himo-tui observation

- `himo-tui --target --once` ran (exit 0): ✅
- 7 panels visible (topbar / health / latest / history / ws / latency / footer): ✅
- Latency panel readable; current band green for healthy runtime: ✅
- READ-ONLY banner visible at first line; no mutation hotkey: ✅

---

## §4 Redline Confirmation / 红线确认

| 红线 | 状态 |
| --- | --- |
| RL1 No camera | ✅ |
| RL2 No mic | ✅ |
| RL3 No AVFoundation | ✅ |
| RL4 No Vision/CoreML | ✅ |
| RL5 No raw sensor | ✅ |
| RL6 No real user data | ✅ |
| RL7 No secret/token/private key | ✅ |
| RL8 No Walla WEM touch | ✅ |
| RL9 No OPC touch | ✅ |
| RL10 No Google Drive direct edit | ✅ |
| RL11 No runtime restart | ✅ |
| RL12 No source/runtime code modification | ✅ |

---

## §5 Status / 当前状态

`Historical · Verify Evidence · Non-frozen`

---

## §6 Redaction Notes / 脱敏说明

本 record 由 Rehearsal Operator Phase 1 client-side scrubber 自动扫描后生成。Scrubber 通过即说明：

- R1 No secret：secret-prefix / token-prefix 形态正则扫描命中数 0
- R2 No token：未嵌入任何 GitHub PAT / GH CLI token / deploy token / cookie
- R3 No private key：未嵌入 PEM / PGP 起始标记 / SSH key 形态
- R4 No raw sensor：合成 scenario，无任何摄像头帧 / 麦音频 / sensor raw bytes / Apple framework binary output
- R5 No real user data：无真实 utterance / chat / PII
- R6 sessionId / turnId redaction：history payload summary 表格未列 `sessionId` / `turnId`
- R7 Local path redaction：未列 MacBook Pro 个人 home 目录路径形态（macOS / Windows 双形态 scrubber 已自核）
- R8 No binary media：scrubber 已拦截 base64-like 长 blob（≥200 字符）
- R9 No frozen path touch as record evidence：本 record 不作为任何 frozen-path 改动证据
- R10 No impersonation：本 record 不冒充 owner 决策；status 字段非 `Authoritative`

---

## §7 Non-claims / 非声明

本 record：

- **未**修改 `src/**` / `tests/**` / `public/**`（除已落地的 `public/debug.html` Rehearsal Operator Panel 本身，且该 panel 为 read-only 工具，不构成 rehearsal evidence 体）/ `tools/**` / `scripts/**` / `package.json` / `package-lock.json` / `tsconfig.json` / `DECISION_LOG.md`
- **未**修改 frozen docs（`Docs/00_*` ~ `Docs/26_*`）
- **未**修改 runtime contract / `RoadshowSignal` schema / WebSocket protocol / Unity-facing contract / endpoint 路径
- **未**新增 npm dependency / HTTP endpoint / WebSocket endpoint
- **未**预占任何 DEC 编号；不冒充 DEC；不替代 DECISION_LOG
- **未**预授权任何 capture / camera / mic / 真实用户数据 / 训练数据 / 生产部署 / 法律合规审查
- **未**重启 HIMO-KL-JOI runtime；**未**触 OPC container；**未**触 Walla WEM untracked report；**未**直接编辑 Google Drive mirror
- **未**预占 "Multi-Turn Roadshow Session" 方向；apple_bridge 合成 scenario 与未来 multi-turn capture 不构成预授权
- **未**改 `Docs/DOC_MANIFEST.json` 中 `required_reading` / `core_docs` / `historical_docs` 任何条目
- **未**改 Doc 48 / Doc 49 / Round 3 record 文件字节

---

## §8 Cross-references / 交叉引用

- 章程 / Charter: [`Docs/51_Manual_Test_Record_System_zh.md`](../51_Manual_Test_Record_System_zh.md)
- 目录入口 / Directory entry: [`Docs/Manual_Test_Records/README.md`](./README.md)
- 直接 sibling — Round 3: [`Docs/Manual_Test_Records/2026-05-28_wp-a4-round3-apple-bridge.md`](./2026-05-28_wp-a4-round3-apple-bridge.md)
- Pre-MTRS sibling — Round 2: [`Docs/49_WP-A4_Round2_Roadshow_Session_Verify_zh.md`](../49_WP-A4_Round2_Roadshow_Session_Verify_zh.md)
- Pre-MTRS sibling — Round 1: [`Docs/48_WP-A4_Apple_Bridge_Roadshow_Sync_Handoff_zh.md`](../48_WP-A4_Apple_Bridge_Roadshow_Sync_Handoff_zh.md)
- 现场剧本权威：`Docs/46_Roadshow_Rehearsal_Script.md`
- Roadshow signal 设计：`Docs/43_Roadshow_Multimodal_Signal_Contract_and_Debug_Simulator_Design_Memo.md`
- 数据治理 / 红线：`Docs/39_HIMO_Data_Governance_and_Collection_Readiness.md`
- Apple sensor 红线：`.cursor/rules/macbook-pro-codex-policy.mdc`
- 治理 DEC：`DECISION_LOG.md` DEC-075 / DEC-076 / DEC-077
- 上游 plan-only：`WP-A5-FULL-REHEARSAL-PLAN-ONLY` chat checkpoint（2026-05-28）
- 工具上游：`WP-A5-FULL-REHEARSAL-OPERATOR-KIT-PREP` + `WP-A5-REHEARSAL-OPERATOR-PHASE-1-READONLY-IMPLEMENT` chat checkpoint

---

> **Record 结束** / End of Record
