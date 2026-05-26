# WORKING_ON

> 协作者防撞车公告板 / Worker coordination bulletin
>
> 维护者：Owner。其他 worker（Opus / Win11 Codex / MacBook Pro Codex / MacBook Air Codex / Manus）启动或完成 WP 时，先在 chat 通知 Owner 更新本文件。
>
> Maintained by: Owner. Other workers (Opus / Win11 Codex / MacBook Pro Codex / MacBook Air Codex / Manus) must notify Owner via chat at WP start / completion so Owner updates this file.
>
> 用途：单页快照 — 「现在谁在动什么 / 下一步是什么 / 有没有阻塞」。
> Purpose: single-page snapshot — "who is doing what right now / what's next / what's blocked".

## 当前活跃 / Active

| 字段 / Field | 值 / Value |
| --- | --- |
| ID | WP-A5-PHASE-1-DEC-IMPLEMENT |
| 名称 / Name | DEC-075 HIMO Core Runtime TUI Phase 1 Code Landing Authorization |
| 负责 worker / Owner | Opus / Cursor |
| 基线 commit / Baseline | `a598c02` |
| 启动时间 / Started | 2026-05-26 |
| 状态 / Status | in-progress（governance-only / DEC-075；`DECISION_LOG.md` + `CHANGELOG.md` + `WORKING_ON.md` 三文件落地；不创建 `src/tools/tui/` 任何文件；不写 TUI 代码；不修改 runtime；不新增 npm 依赖；不修改 `package.json` / lockfile / `tsconfig.json`；不创建 frozen-exception ledger（`src/tools/` 不在 `FROZEN_PATTERNS` 内）；不修改 Doc 50 / `Docs/DOC_MANIFEST.json` / `required_reading` / `core_docs`；不发 roadshow signal；不触 HIMO-KL-JOI runtime / OPC container / Walla WEM untracked report；不直接编辑 Google Drive mirror；后续 WP-A5-PHASE-1-IMPLEMENT 仍需 Owner kickoff） |

## 排队中 / Queued

按 PLAN-01 Route A 推荐顺序 / Per PLAN-01 Route A recommendation：

- **WP-A2** — GAP-07-A Real Vendor Shootout（需 Owner 提供 vendor API keys）
- **WP-A3** — Vendor Selection + DEC-074 + Adapter Wiring（GAP-03-B 已先行落地分类器扩展；vendor selection 仍 pending Owner D-3 决策）
- **WP-A4 续 sessions** — additional MacBook Pro Apple Bridge dry-run rounds（Round 1 + Round 2 已归档为 Doc 48 / Doc 49；后续 round 仍需 Owner kickoff）
- **WP-A5 Full Rehearsal** — Roadshow Full Rehearsal（与 Phase 0 TUI design memo Doc 50 平行赛道；rehearsal 仍 pending Owner kickoff）
- **WP-A5-PHASE-1-IMPLEMENT** — himo-tui Phase 1 zero-dep ANSI prototype 落地（基于 DEC-075；`src/tools/tui/index.ts` 入口；`tsx src/tools/tui/index.ts --target http://127.0.0.1:8891` 启动；read-only；内置 JSON fixture 不连 runtime；boot attestation `READ-ONLY MODE v1 · no POST · no inject · no mutation`；待 Owner 显式 kickoff）
- **WP-A5-PHASE-2-IMPLEMENT** — TUI Phase 2 read-only HTTP polling（同 `src/tools/tui/` 落点；同 zero-dep；同 read-only；待 Owner kickoff；DEC-075 §Lifecycle 预声明范围）
- **WP-A5-PHASE-3-IMPLEMENT** — TUI Phase 3 WS `debug_snapshot` pull（同 `src/tools/tui/` 落点；同 zero-dep；同 read-only；待 Owner kickoff；DEC-075 §Lifecycle 预声明范围）
- **WP-A5-PHASE-4-DEC** — TUI Phase 4 dependency-introduction DEC（评估 `blessed` / `blessed-contrib` / `ink` / `terminal-kit` 等；必须独立新 DEC；不在 DEC-075 范围内）
- **WP-A5-PHASE-5-DEC** — TUI Phase 5 mutation-actions DEC（必须独立新 DEC + 可能新 frozen-exception ledger；不在 DEC-075 范围内）
- **Doc 27 Round-2A** — Phase-2 frozen contract round-2（Owner 提及作为候选 next；尚未启动）
- **PLAN-02 follow-ups** — OPC 4×4090 readiness sub-WPs（PLAN-02-A..E，per Doc 47）
- **(governance hygiene chore)** — home-agent `~/.ssh/config` 别名 + `id_ed25519` 双通道收敛（per Doc 48/49 落地 checkpoint）

## 最近完成 / Recently Completed

- 2026-05-26 WP-A5-PHASE-1-DEC-PREP — DEC-075 plan-mode 方案评审（10-section 草案 + 5 节惯例核查 + DEC 编号建议 + 落点建议 `src/tools/tui/` + zero-dep 建议 + frozen-exception 必要性判定 = 不需要；Owner 回复 `defaults ok` 拍板全部默认值）（plan-only，无 commit）
- 2026-05-26 WP-A5-DOC-ARCHIVE-IMPLEMENT — Doc 50 HIMO Core Runtime TUI design memo（`242cce4` → `a598c02`；N-1；operational_docs registration；docs-only；no DEC；no frozen exception；no new npm dep；`src/**` / `public/**` / `tools/**` / `scripts/**` / `package.json` / lockfile 未触；`_zh` 保留）
- 2026-05-26 WP-A5-TERMINAL-OBSERVABILITY-CONSOLE-DESIGN — Phase 0 himo-tui 设计 plan-mode 评审（N-1..N-4 选项；Owner 选定 N-1 → 归档为 Doc 50）（plan-only，无 commit）
- 2026-05-26 WP-A4-DOC-ARCHIVE-2-IMPLEMENT — Doc 49 WP-A4 Round 2 Roadshow Session Verify evidence archive（`ca166ca` → `242cce4`；P-1；historical_docs registration；sibling to Doc 48；docs-only；no DEC；no frozen exception；Doc 44 / 46 / 48 untouched；`_zh` suffix preserved）
- 2026-05-26 WP-A4-DOC-ARCHIVE-2-PREP — WP-A4 Round 2 verify evidence 归档方案 P-1..P-4 评估，Owner 选定 P-1（plan-only，无 commit）
- 2026-05-26 WP-A4 Round 2 Roadshow Session Verify — MacBook Pro Codex 在 baseline `ca166ca` 上完成 verify：HEAD parity、port 8891 /health ok、/roadshow-simulator.js 200、SSH tunnel 7777↔8891 verified-up-then-closed、emitter --help/validate/dry-run ok、5 个 authorized single sends 各 202（approach_screen / long_silence / fast_speech / fragile_memory / leaving_frame）、Debug Console GET 200 + Roadshow Panel + State Narrative present、/history 5 条 source=apple_bridge；零 commit / 零 push / 零 working-tree 改动；Apple-sensor 红线全部守住；归档由本 WP-A4-DOC-ARCHIVE-2-IMPLEMENT 落地为 Doc 49
- 2026-05-26 WP-A4-DOC-ARCHIVE-IMPLEMENT — Doc 48 MacBook Pro Apple Bridge Sync Handoff archive（`e7f5a25` → `ca166ca`；P-1；historical_docs registration；docs-only；no DEC；no frozen exception；Doc 44 untouched；`_zh` suffix preserved）
- 2026-05-26 WP-A4-DOC-ARCHIVE-PREP — MacBook Pro handoff 归档方案 P-1..P-4 评估，Owner 选定 P-1（plan-only，无 commit）
- 2026-05-26 tools(apple-bridge) dry-run safety latch — `ac31876` → `e7f5a25`（HEAD；为 MacBook Pro Codex dry-run 提供 emitter 安全闸；非 Opus 落地，repo-state delta 登记）
- 2026-05-25/26 WP-A4 — MacBook Pro Apple Bridge Dry-Run initial session（由 MacBook Pro Codex 在 `e7f5a25` baseline 上执行；5 apple_bridge signals 已写入 `/api/dev/roadshow/history`；GitHub 侧归档由本 WP-A4-DOC-ARCHIVE-IMPLEMENT 落地为 Doc 48）
- 2026-05-25 WP-GAP-03-B / DEC-074 — LocalStateExtractor Chinese anger / hostility classifier fix（`861c221` → `ac31876`；6 新 lexicon constants；11 it.todo → active passing；inferRiskFlag D1 snapshot 翻转 + 2 新 regression anchors；DEC-074 + frozen-exception allowlist）
- 2026-05-25 WP-GAP-03-A — EmotionAuthority / LocalStateExtractor anger-hostility test-only fixtures（`e960715` → `861c221`；12 synthetic-only 中文 fixtures + 11 it.todo 占位 + 3 inferRiskFlag snapshot 锚 + tests/README.md §8 索引）
- 2026-05-25 ROUTE-A-TECHDEBT-01 — Autonomous Technical Debt Batch（5 sub-tasks; HEAD `e960715`；含 GAP-03-A 计划、E2E happy path、skipped tests index、Codex worker policies、Doc 47 OPC readiness）
- 2026-05-25 ROUTE-A-TECHDEBT-01 Task 5 — Doc 47 OPC 4×4090 private inference readiness assessment 落地（`938153d` → `e960715`）
- 2026-05-25 ROUTE-A-TECHDEBT-01 Task 4 — Codex worker policies (Win11 / MacBook Pro / MacBook Air) 落地，覆盖 WP-A4-0.5 范围（`b43be12` → `938153d`）
- 2026-05-25 ROUTE-A-TECHDEBT-01 Task 3 — skipped tests rationale `tests/README.md` 索引（`a5a0665` → `b43be12`）
- 2026-05-25 ROUTE-A-TECHDEBT-01 Task 2 — E2E happy path test `tests/orchestrator/e2eHappyPath.test.ts`（`d483b37` → `a5a0665`）
- 2026-05-24 WP-A1 — Roadshow Rehearsal Script (Doc 46) + Doc 44 §13 fallback extension（`230b951` → `d483b37`）
- 2026-05-24 WP-A0 — Governance Hygiene Micro-commit（`d21e346` → `230b951`）
- 2026-05-24 AUDIT-01-ARCHIVE — Doc 45 archived（`0cc1194` → `d21e346`）
- 2026-05-23 GAP-07-A — TTS shootout harness（`0cc1194`）
- 2026-05-23 GAP-02-C — TTS throw cleanup, DEC-073（`26e03d0`）
- 2026-05-23 GAP-02-B — single streamSpeak per turn, DEC-072（`0b620c7`）
- 2026-05-23 GAP-02-A — streamSpeak call count tracing（`c62f7c5`）
- 2026-05-22 GAP-06 — stage-direction sanitizer default wiring（`1d43bbb`）

## 阻塞 / Blockers

- 无 / None

## 协作者约定 / Collaboration Conventions

- 同一时间通常只允许 **1 个活跃 WP**；并行（如 WP-A2 GAP-07 与 WP-A4 MacBook Apple Bridge）需 Owner 显式授权双轨。
  Typically **only one active WP at a time**; parallel tracks (e.g. WP-A2 vs WP-A4) require explicit Owner authorization.
- 任一 worker 启动新 WP 前必须先在 chat 告知 Owner 更新本文件；否则视为未启动。
  Each worker must notify Owner in chat before starting a new WP so this file is updated; otherwise the WP is considered not started.
- 本文件**不**替代 `DECISION_LOG.md` / `Docs/DOC_MANIFEST.json` / `Tasks/` 队列；它只是「现在谁在动什么」的快照。
  This file does NOT replace `DECISION_LOG.md` / `Docs/DOC_MANIFEST.json` / `Tasks/` queue; it is only a "who is doing what right now" snapshot.
- 本文件不构成实施授权；任何触碰 `src/**` / frozen path 的动作仍需 DEC + frozen-exception ledger。
  This file does NOT constitute implementation authorization; any `src/**` / frozen-path action still requires DEC + frozen-exception ledger.

---

最后更新 / Last update: 2026-05-26（WP-A5-PHASE-1-DEC-IMPLEMENT active — DEC-075 HIMO Core Runtime TUI Phase 1 Code Landing Authorization on baseline `a598c02`；governance-only；解锁 `src/tools/tui/` 单点；zero new npm dep 锁定；frozen-exception ledger 不需创建；后续 WP-A5-PHASE-1-IMPLEMENT 仍需 Owner kickoff）
