# Doc 48 — WP-A4 Apple Bridge / Roadshow Sync Handoff（dry-run 后归档 / Post-Dry-Run Archive）

> 双语 / Bilingual: 中文优先（zh-primary），英文并列（en-secondary）。
> 本文件是 **GitHub canonical mirror entry**，对应 MacBook Pro Codex 在 macOS-local 写的同名 handoff 原文。本文件**不是**该原文的逐字复制，也**不是**新的实施授权。
> This file is the **GitHub canonical mirror entry** for the MacBook Pro Codex handoff originally written on macOS-local storage. It is **not** a verbatim copy of that off-repo source and **not** a new implementation authorization.

---

## 1. 文档状态 / Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| 版本 / Version | v1.0 |
| 状态 / Status | **Historical · Sync Handoff · Non-frozen** |
| 文档类别 / Type | Post-event sync handoff archive（事件后同步交接归档） |
| 作者来源 / Author source | MacBook Pro Codex handoff（macOS-local 原文；本仓 mirror entry 由 Cursor / Opus 落地） |
| 归档执行 / Archived by | Cursor / Opus，per Owner WP-A4-DOC-ARCHIVE-IMPLEMENT 决策（2026-05-26） |
| Applicable Base | `e7f5a25`（`tools(apple-bridge): add dry-run safety latch`） |
| 决策定性 / Decision class | NOT 实施授权 · NOT DEC · NOT in `required_reading` · NOT in `core_docs` · NOT in frozen set |
| 不改变 / Does NOT change | runtime contract, `src/types.ts`, `ServerMessage`, WebSocket envelope, Unity-facing contract, RoadshowSignal schema, Doc 01–11 / 17 / 24 / 26 frozen set |
| Supersedes | nothing（post-event 归档，非重派生） |
| Superseded by | 后续 origin/main commits and audits |

---

## 2. 为什么需要这个归档 / Why this archive exists

WP-A4 = **MacBook Pro Apple Bridge Dry-Run**，由 Owner 授权（参见 `.cursor/rules/macbook-pro-codex-policy.mdc` 与 WP-A4-0 onboarding plan）。MacBook Pro Codex 完成了首次 dry-run session 后，在 macOS-local 路径 `/Users/mac/JOI/WP-A4_Apple_Bridge_Roadshow_Sync_Handoff_zh.md` 写下了同步交接文档。该文件位于本机存储，不进入 GitHub mirror。

WP-A4 = MacBook Pro Apple Bridge Dry-Run, authorised by Owner (see `.cursor/rules/macbook-pro-codex-policy.mdc` and WP-A4-0 onboarding plan). MacBook Pro Codex finished the first dry-run session and wrote a Chinese sync handoff document at the macOS-local path `/Users/mac/JOI/WP-A4_Apple_Bridge_Roadshow_Sync_Handoff_zh.md`. That file lives on the worker's local disk and is not under GitHub mirror governance.

本 Doc 48 是该事件在 GitHub 主仓的**镜像锚点**：将 dry-run 事件钉到 repo timeline 上，记录 Owner 在 HIMO-KL-JOI VPS 上可观测的运行时证据，交叉引用 Apple Bridge / Roadshow 主线文档，并锁定 non-claims 范围以避免未来读者把 handoff 误读为实施合同。

This Doc 48 is the **GitHub-side anchor** for that event: it pins the dry-run into the repo timeline with the observable runtime evidence Owner verified on the HIMO-KL-JOI VPS instance, cross-references Apple Bridge / Roadshow main-line docs, and locks the non-claims envelope so future readers cannot mistake the handoff for an implementation contract.

---

## 3. 归档时的运行时证据 / Runtime evidence at archive time

Owner 在 HIMO-KL-JOI VPS 实例上验证了以下事实 / Owner verified the following facts on the HIMO-KL-JOI VPS instance:

- HEAD = `origin/main` = **`e7f5a25`**
- Runtime: 端口 `8891` listening
- `GET /health` → OK
- `GET /roadshow-simulator.js` → HTTP `200`, `Content-Type: application/javascript`
- `GET /api/dev/roadshow/history` → 包含 **5 个 `apple_bridge` source signals** / contains 5 `apple_bridge` source signals:
  1. `approach_screen`
  2. `long_silence`
  3. `fast_speech`
  4. `fragile_memory`
  5. `leaving_frame`
- 工作树 / Working tree: 仍有 1 份 untracked Walla WEM Manus report（位于 `Docs/Manus_Reports/`，Owner-locked，本 WP 之外 / out of WP-A4-DOC-ARCHIVE scope）。

这五个 `apple_bridge` source signals 与 Doc 43 §7 / Doc 46 中固定的五条 roadshow 场景在 source enum、数量、顺序上字节等价 / These five `apple_bridge` source signals are byte-equivalent to the five roadshow scenarios canonicalised in Doc 43 §7 and Doc 46 in source enum, count, and order.

---

## 4. WP-A4 范围 / WP-A4 scope

按 `.cursor/rules/macbook-pro-codex-policy.mdc` 与 Owner WP-A4-0 onboarding 决策 / Per `.cursor/rules/macbook-pro-codex-policy.mdc` and Owner WP-A4-0 onboarding decisions:

- SSH 隧道 + Apple Bridge minimal emitter，针对 JP VPS 上由 `JOI_ROADSHOW_INGEST_ENABLED=true` 闸门保护的 `/api/dev/roadshow/signal` ingest 端点。
- 五条合成场景注入（同 §3）；**不**接 camera / mic / AVFoundation / Vision / CoreML / HealthKit / Photos / ARKit / Xcode 任何 Apple 私有/系统访问面。
- D-A4-0-2：VPS 默认只读 / read-only by default。
- **不**生产部署、**不**真实用户、**不**公开 roadshow 现场录制。

SSH tunnel + Apple Bridge minimal emitter pointed at the `JOI_ROADSHOW_INGEST_ENABLED=true`-gated `/api/dev/roadshow/signal` ingest endpoint on the JP VPS. Five synthetic scenarios (same as §3). NO camera / mic / AVFoundation / Vision / CoreML / HealthKit / Photos / ARKit / Xcode surfaces touched. VPS read-only by default per D-A4-0-2. No production deployment, no real-user data, no public-venue capture.

Doc 48 **仅**归档 dry-run sync handoff 事件本身；**不**重新派生 WP-A4 范围、**不**修改 Doc 44、**不**替换 `.cursor/rules/macbook-pro-codex-policy.mdc`、**不**替换 WP-A4-0 onboarding plan。

Doc 48 archives **only** the post-dry-run sync handoff event. It does NOT re-derive the WP-A4 scope, does NOT modify Doc 44, does NOT replace `.cursor/rules/macbook-pro-codex-policy.mdc`, does NOT replace the WP-A4-0 onboarding plan.

---

## 5. 关联文档 / Cross-references

- `Docs/44_Roadshow_Demo_Runbook_and_Apple_Bridge_Preflight.md` — dry-run 前的 runbook 与 preflight；本归档是它的 post-event 对应物 / pre-dry-run runbook & preflight; this archive is the post-event counterpart.
- `Docs/46_Roadshow_Rehearsal_Script.md` — 同一五条场景的 rehearsal 脚本 / rehearsal script for the same five scenarios.
- `Docs/43_Roadshow_Multimodal_Signal_Contract_and_Debug_Simulator_Design_Memo.md` — RoadshowSignal v1 契约（五场景锁死）/ RoadshowSignal v1 contract (five-scenario lockdown).
- `Docs/47_OPC_4x4090_Private_Inference_Readiness_Assessment.md` — 同期 infra readiness 评估 / companion infra readiness assessment.
- `Docs/39_HIMO_Data_Governance_and_Collection_Readiness.md` — 14 闸门 readiness gates（本 dry-run 不改变其中任何一项）/ 14 readiness gates (none changed by this dry-run).
- `.cursor/rules/macbook-pro-codex-policy.mdc` — MacBook Pro Codex worker policy（dry-run 的行为边界）/ behavioural boundary that constrained the dry-run.
- `DECISION_LOG.md` — DEC-074 (GAP-03 LocalStateExtractor lexicon fix) 已于 `861c221` → `ac31876` 间落地；dry-run 与本归档均建立在 post-DEC-074 baseline 之上 / DEC-074 landed between `861c221` and `ac31876`; the dry-run and this archive both sit on the post-DEC-074 baseline.
- 原文 / Off-repo source: `/Users/mac/JOI/WP-A4_Apple_Bridge_Roadshow_Sync_Handoff_zh.md`（macOS-local on MacBook Pro Codex；不进入本仓 / not mirrored into this repo）.

---

## 6. Non-claims / 非主张

本归档**不**主张、**不**授权 / This archive does NOT claim or authorise:

- 访问真实 camera / microphone / depth sensor / 心率 / GSR / AVFoundation / Vision / CoreML / HealthKit / Photos / ARKit / Xcode 任何接口 / access to any real sensor / Apple system surface;
- 真实用户数据采集、telemetry 启用、训练数据 ingestion / real-user data collection, telemetry enablement, or training-data ingestion;
- Apple Bridge ingest endpoint 的生产部署 / production deployment of the Apple Bridge ingest endpoint;
- 带观众的公开 roadshow 现场录制 / public roadshow capture with audience;
- 修改 frozen 文档 (Doc 01–11, Doc 17, Doc 24, Doc 26, ...) / modification of frozen docs;
- 修改 `src/types.ts` / `src/providers/interfaces.ts` / `ServerMessage` / WebSocket envelope / Unity-facing contract / `RoadshowSignal` schema;
- 在已有 DEC-074 allowlist 之外修改 `src/orchestrator/**` 下任何 frozen-path 源 / modification of any frozen-path source under `src/orchestrator/**` outside the existing DEC-074 allowlist;
- 将 macOS-local 原文提升为 authoritative 状态（本 Doc 48 自身按 DOC_MANIFEST `historical_docs` 注册，亦非 authoritative）/ promotion of the off-repo MacBook Pro handoff to authoritative status (this Doc 48 is itself non-authoritative `historical_docs`);
- 法律合规判定（PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法 / 个人信息出境标准合同等仍需 qualified counsel 审查）/ legal compliance review (PIPL / DSL / CSL / Generative-AI Interim Measures must still be reviewed by qualified counsel before any external release).

---

## 7. 后续 / Follow-ups

本归档自身**不**开启新 WP / This archive itself opens no follow-up WP. Owner-pending 独立决策 / Owner-pending independent decisions:

- **WP-A2** — GAP-07-A real vendor TTS shootout（需 Owner 提供 vendor API keys / needs vendor API keys）。
- **WP-A3** — vendor selection + DEC-074 已落地分类器与所选 vendor 的 wiring（仍 pending Owner D-3 决策）/ vendor selection + DEC-074-impacted classifier wiring (still pending Owner D-3).
- **WP-A4 后续 sessions** — additional dry-run rounds, only if Owner authorises new sessions.
- **WP-A5** — Roadshow Full Rehearsal（post-WP-A4 baseline）/ full rehearsal on the post-WP-A4 baseline.
- **PLAN-02-A..E** — OPC 4×4090 sub-WPs per Doc 47 §8.
- **Doc 27 Round-2A** — Phase-2 frozen contract round-2 review（在 WORKING_ON 中为候选 next，未启动 / queued as candidate, not started）。

---

## 8. 真源指针 / Source-of-truth pointer

| 层 / Layer | 路径 / Path | 角色 / Role |
| --- | --- | --- |
| GitHub canonical mirror entry | `Docs/48_WP-A4_Apple_Bridge_Roadshow_Sync_Handoff_zh.md`（本文件 / this file） | 仓内归档锚点，附可验证的运行时证据 / repo-side archive anchor with verifiable runtime evidence |
| Off-repo handoff source | `/Users/mac/JOI/WP-A4_Apple_Bridge_Roadshow_Sync_Handoff_zh.md`（macOS-local on MacBook Pro Codex） | 作者侧完整 handoff 原文；按 WP-A4-DOC-ARCHIVE-IMPLEMENT 范围不入本仓 / author-side full handoff; not mirrored per WP scope |
| Runtime evidence source | HIMO-KL-JOI VPS, port `8891`, baseline `e7f5a25` | §3 中 `/health` / `/roadshow-simulator.js` / `/api/dev/roadshow/history` 输出的运行时实例 / the runtime instance whose endpoints fed §3 |
| Worker policy | `.cursor/rules/macbook-pro-codex-policy.mdc` | dry-run 的行为边界 / behavioural boundary that constrained the dry-run |

未来若 audit 需要 MacBook Pro 端的现场操作日志：Owner 可以 (a) 要求 MacBook Pro Codex 把原文以 follow-up commit 附加到本 Doc 48 之下（无需新 DEC，non-frozen / additive only），或 (b) 维持 macOS-local 原文为 source-of-truth，本 Doc 48 仅作 GitHub-side anchor。

If a future audit requires the MacBook Pro-side operational log: Owner can either (a) request MacBook Pro Codex to attach the off-repo handoff as a follow-up commit to this Doc 48 (no new DEC required; non-frozen, additive only), or (b) keep the macOS-local file as the source-of-truth and rely on this Doc 48 as the GitHub-side anchor only.

---

End of Doc 48.
