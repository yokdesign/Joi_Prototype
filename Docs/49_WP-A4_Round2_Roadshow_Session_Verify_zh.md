# Doc 49 — WP-A4 Round 2 Roadshow Session Verify（Round-2 验证证据归档 / Post-Verify Evidence Archive）

> 双语 / Bilingual: 中文优先（zh-primary），英文并列（en-secondary）。
> 本文件是 Round-2 verify event 在 GitHub 主仓的 **canonical mirror entry**，与 Doc 48（Round-1 sync handoff archive）平行。
> This file is the **GitHub canonical mirror entry** for the Round-2 verify event, sibling to Doc 48 (Round-1 sync handoff archive).

---

## 1. 文档状态 / Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| 版本 / Version | v1.0 |
| 状态 / Status | **Historical · Verify Evidence · Non-frozen** |
| 文档类别 / Type | Post-event verify evidence archive（事件后验证证据归档） |
| 作者来源 / Author source | MacBook Pro Codex Round-2 verify（owner 于 2026-05-26 在 chat 中转贴的 PASS report） |
| 归档执行 / Archived by | Cursor / Opus，per Owner WP-A4-DOC-ARCHIVE-2 P-1 决策（2026-05-26） |
| Applicable Base | `ca166ca`（`docs(roadshow): add Doc 48 WP-A4 Apple Bridge sync handoff`） |
| 决策定性 / Decision class | NOT 实施授权 · NOT DEC · NOT in `required_reading` · NOT in `core_docs` · NOT in frozen set |
| 不改变 / Does NOT change | runtime contract, `src/types.ts`, `ServerMessage`, WebSocket envelope, Unity-facing contract, RoadshowSignal schema, Doc 01–11 / 17 / 24 / 26 frozen set |
| Supersedes | nothing（post-event verify；Doc 48 全文未触 / Doc 48 not touched） |
| Superseded by | 后续 origin/main commits and audits |

---

## 2. 为什么需要这个归档 / Why this archive exists

Doc 48 §7 锚定了 "additional dry-run rounds, if owner authorises" 作为 follow-up 跑道。MacBook Pro Codex 在 baseline `ca166ca` 上完成 Round-2 verify，Owner 于 2026-05-26 把 PASS report 转贴入 chat。本 Doc 49 把这次 verify event 钉到 repo timeline 上，使未来 audit 能在不依赖 chat history 的情况下，重建 Round 2 验证了什么 / 故意未做什么。

Doc 48 §7 anchored "additional dry-run rounds, if owner authorises" as a follow-up lane. MacBook Pro Codex completed the Round-2 verify on baseline `ca166ca`, and Owner relayed the PASS report into chat on 2026-05-26. This Doc 49 pins the verify event into the repo timeline so future audits can reconstruct what was verified and what was deliberately not done, without relying on chat history.

---

## 3. 归档时的运行时证据 / Runtime evidence at archive time

Owner 在 HIMO-KL-JOI VPS 实例与 MacBook Pro 本地端验证了以下事实 / Owner verified the following on the HIMO-KL-JOI VPS instance and MacBook Pro local side:

### 3.1 Repo 状态 / Repository status

- MacBook Pro 本地: HEAD = `ca166ca`，origin/main = `ca166ca`，working tree **clean**。
- VPS: HEAD = `ca166ca`（与 GitHub canonical 一致 / matches canonical）。

### 3.2 Runtime endpoints

- Runtime 端口 `8891`: listening。
- `GET /health` → `{"ok":true,"service":"joi-phase1-prototype"}`。
- `GET /roadshow-simulator.js` → HTTP `200`, `Content-Type: application/javascript; charset=utf-8`。

### 3.3 SSH tunnel

- local `127.0.0.1:7777` ↔ remote `127.0.0.1:8891`。
- status: verified up during test。
- 验证后立即关闭以免悬挂本地 SSH session / closed after verification to avoid dangling local SSH session.

### 3.4 Emitter 验证 / Emitter checks

- `--help`: ok。
- `validate`: ok（network = not attempted）。
- `dry-run`: ok（network = not attempted）。

### 3.5 五条 authorized single scenario sends（each 202）

| # | scenario | HTTP |
| --- | --- | --- |
| 1 | `approach_screen` | 202 |
| 2 | `long_silence` | 202 |
| 3 | `fast_speech` | 202 |
| 4 | `fragile_memory` | 202 |
| 5 | `leaving_frame` | 202 |

No burst mode, no menu mode, no preflight run were performed during Round 2.

### 3.6 Debug Console

- 由 `http://127.0.0.1:7777/` 加载成功 / loaded successfully。
- HTTP `200` 返回 / returned。
- 浏览器打开成功 / browser opened successfully。
- Roadshow Panel **present** in HTML。
- State Narrative **present** in HTML。

### 3.7 `/api/dev/roadshow/history`

- 包含 **5 条 `source=apple_bridge`** 条目（即 §3.5 五个场景） / contains 5 entries with `source=apple_bridge` (the five scenarios above)。
- **Non-claim**: 本 Doc 49 **不**主张 Doc 48 §3 中 Round-1 的五条仍然共存于本 history snapshot。Round-1 与 Round-2 的 history 证据应被视为**独立的 point-in-time snapshots**，**不**累积。可能的解释包括（但 Doc 49 不裁决）：runtime 在 `e7f5a25 → ca166ca` 升级时重启致 in-memory ring buffer 清空、`/history` endpoint 自带 cap、或 Round-2 覆盖 Round-1。
- **Non-claim (en)**: This Doc 49 does NOT claim that the five Round-1 entries from Doc 48 §3 still co-exist in this `/history` snapshot. Round-1 and Round-2 history evidence must be treated as **independent point-in-time snapshots**, NOT cumulative.

---

## 4. WP-A4 Round 2 范围 / Scope

按 `.cursor/rules/macbook-pro-codex-policy.mdc` 与 Doc 48 §4 / Per `.cursor/rules/macbook-pro-codex-policy.mdc` and Doc 48 §4:

- SSH 隧道 + Apple Bridge minimal emitter；**不**接 camera / mic / AVFoundation / Vision / CoreML / HealthKit / Photos / ARKit / Xcode 任何 Apple 私有 / 系统访问面。
- 五条合成场景注入（§3.5）；**无** burst / menu / preflight。
- D-A4-0-2: VPS 默认只读 / read-only by default。
- **无** 生产部署、**无** 真实用户、**无** 公开 roadshow 现场录制。
- Round 2 全程**无** commit、**无** push、**无** working-tree 改动（owner verify report §5）。

SSH tunnel + Apple Bridge minimal emitter. NO camera / mic / AVFoundation / Vision / CoreML / HealthKit / Photos / ARKit / Xcode surfaces touched. Five synthetic scenarios (§3.5). No burst / menu / preflight. VPS read-only by default per D-A4-0-2. No production deployment, no real-user data, no public-venue capture. No commit, no push, no working-tree change throughout Round 2.

Doc 49 **仅**归档 Round-2 verify event 本身；**不**重新派生 WP-A4 scope，**不**修改 Doc 44 / 46 / 48，**不**替换 `.cursor/rules/macbook-pro-codex-policy.mdc`。

Doc 49 archives **only** the Round-2 verify event. It does NOT re-derive WP-A4 scope, does NOT modify Doc 44 / 46 / 48, does NOT replace `.cursor/rules/macbook-pro-codex-policy.mdc`.

---

## 5. 关联文档 / Cross-references

- `Docs/48_WP-A4_Apple_Bridge_Roadshow_Sync_Handoff_zh.md` — Round-1 sync handoff archive；Doc 49 是按 Doc 48 §7 follow-ups 锚点产生的 Round-2 兄弟归档 / Round-1 archive; Doc 49 is the Round-2 sibling per Doc 48 §7 follow-ups。
- `Docs/44_Roadshow_Demo_Runbook_and_Apple_Bridge_Preflight.md` — pre-dry-run runbook（未触 / unchanged）。
- `Docs/46_Roadshow_Rehearsal_Script.md` — rehearsal script（未触 / unchanged）。
- `Docs/43_Roadshow_Multimodal_Signal_Contract_and_Debug_Simulator_Design_Memo.md` — RoadshowSignal v1 contract（Round 2 的 source enum / scenario count / order 与之 byte-equivalent / byte-equivalent）。
- `Docs/47_OPC_4x4090_Private_Inference_Readiness_Assessment.md` — companion infra readiness（未触 / unchanged）。
- `Docs/39_HIMO_Data_Governance_and_Collection_Readiness.md` — 14 readiness gates（本 Round 2 不改变其中任何一项 / none changed by Round 2）。
- `.cursor/rules/macbook-pro-codex-policy.mdc` — MacBook Pro Codex worker policy（Round-2 的行为边界 / behavioural boundary）。
- `DECISION_LOG.md` — DEC-074 (LocalStateExtractor lexicon fix) 已于 `861c221` → `ac31876` 间落地；Round 2 建立在 post-DEC-074 + post-Doc-48 baseline `ca166ca` 之上 / Round 2 sits on the post-DEC-074, post-Doc-48 baseline `ca166ca`。
- Owner-relayed verify report: chat transcript 2026-05-26 `WP-A4 Round 2 Roadshow Session Verify — PASS`（非逐字进入仓内，仅结构化 evidence 进入 §3 / not mirrored verbatim; only structured evidence enters §3）。

---

## 6. Non-claims / 非主张

本归档**不**主张、**不**授权 / This archive does NOT claim or authorise:

- Round-1 五条 `apple_bridge` entries 仍存在于 `/history` 当前 snapshot 中 / that the Round-1 five entries still co-exist in the current `/history` snapshot;
- 访问真实 camera / microphone / depth sensor / 心率 / GSR / AVFoundation / Vision / CoreML / HealthKit / Photos / ARKit / Xcode 任何接口 / access to any real sensor / Apple system surface;
- 真实用户数据采集、telemetry 启用、训练数据 ingestion / real-user data collection, telemetry enablement, training-data ingestion;
- Apple Bridge ingest endpoint 的生产部署 / production deployment of the Apple Bridge ingest endpoint;
- 带观众的公开 roadshow 现场录制 / public roadshow capture with audience;
- 修改 frozen 文档（Doc 01–11, Doc 17, Doc 24, Doc 26, ...）/ modification of frozen docs;
- 修改 `src/types.ts` / `src/providers/interfaces.ts` / `ServerMessage` / WebSocket envelope / Unity-facing contract / `RoadshowSignal` schema;
- 在已有 DEC-074 allowlist 之外修改 `src/orchestrator/**` 下任何 frozen-path 源 / modification of any frozen-path source under `src/orchestrator/**` outside the existing DEC-074 allowlist;
- 把 owner-relayed verify chat transcript 提升为 authoritative 状态（本 Doc 49 自身按 DOC_MANIFEST `historical_docs` 注册，亦非 authoritative）/ promotion of the owner-relayed chat report to authoritative status (this Doc 49 is itself non-authoritative `historical_docs`);
- 直接编辑 Google Drive mirror（按 owner 一贯规则：mirror 由 canonical repo refresh，**不**直接编辑）/ direct edit of the Google Drive mirror (mirror refreshes from canonical repo, NOT direct edit);
- 法律合规判定（PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法等仍需 qualified counsel 审查）/ legal compliance review.

---

## 7. 后续 / Follow-ups

本归档自身**不**开启新 WP / This archive itself opens no follow-up WP. Owner-pending 决策与 Doc 48 §7 一致 / Owner-pending decisions remain identical to Doc 48 §7:

- **WP-A2** — GAP-07-A real vendor TTS shootout（需 vendor API keys）。
- **WP-A3** — vendor selection + DEC-074 已落地分类器与所选 vendor 的 wiring。
- **WP-A4 续 sessions** — additional dry-run / verify rounds, only if Owner authorises new sessions.
- **WP-A5** — Roadshow Full Rehearsal（post-WP-A4 baseline）。
- **PLAN-02-A..E** — OPC 4×4090 sub-WPs per Doc 47 §8。
- **Doc 27 Round-2A** — Phase-2 frozen contract round-2 review。
- **(governance hygiene)** — home-agent 容器 `~/.ssh/config` 缺少 `github-joi` 别名（详见 Doc 48 落地 checkpoint）；可单独以 chore/governance WP 修复，不阻塞主线。

按 Owner verify report §8 / Per Owner's note at end of Round-2 verify report: 本 Doc 49 进入 canonical repo 后，Google Drive mirror 应**按 canonical repo refresh**，而不是直接编辑该 mirror / once Doc 49 enters the canonical repo, the Google Drive mirror should be refreshed from the canonical repo, not edited directly.

---

## 8. 真源指针 / Source-of-truth pointer

| 层 / Layer | 路径 / Path · 标识 / Identifier | 角色 / Role |
| --- | --- | --- |
| GitHub canonical mirror entry | `Docs/49_WP-A4_Round2_Roadshow_Session_Verify_zh.md`（本文件 / this file） | 仓内归档锚点，附结构化 Round-2 verify evidence / repo-side archive anchor with structured Round-2 evidence |
| Owner-relayed verify report | chat transcript 2026-05-26 `WP-A4 Round 2 Roadshow Session Verify — PASS` | 作者侧完整 Round-2 verify；仅结构化 evidence 进入 §3，非逐字镜像 / structured evidence only, not verbatim mirror |
| Runtime evidence source | HIMO-KL-JOI VPS, port `8891`, baseline `ca166ca` | §3 中 `/health` / `/roadshow-simulator.js` / `/api/dev/roadshow/history` 输出的运行时实例 |
| Worker policy | `.cursor/rules/macbook-pro-codex-policy.mdc` | Round-2 的行为边界 / behavioural boundary that constrained Round 2 |
| Google Drive mirror | (out-of-repo) | 应由 canonical repo refresh，**不**直接编辑 / refresh from canonical repo; NOT direct edit |

未来若 audit 需要 Round-2 的更深层操作日志：Owner 可以 (a) 要求 MacBook Pro Codex 把完整原始 transcript 以 follow-up commit 附加到本 Doc 49 之下（无需新 DEC，non-frozen / additive only），或 (b) 维持 chat transcript 作为 author-side source-of-truth，本 Doc 49 仅作 GitHub-side anchor。

If a future audit requires Round-2 raw operational log: Owner can either (a) request MacBook Pro Codex to attach the verbatim transcript as a follow-up commit (no new DEC required; non-frozen, additive only), or (b) keep the chat transcript as author-side source-of-truth and rely on this Doc 49 as the GitHub-side anchor only.

---

End of Doc 49.
