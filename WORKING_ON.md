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
| ID | WP-GAP-03-A |
| 名称 / Name | EmotionAuthority / LocalStateExtractor anger-hostility test-only fixtures |
| 负责 worker / Owner | Opus / Cursor |
| 基线 commit / Baseline | `e960715` |
| 启动时间 / Started | 2026-05-25 |
| 状态 / Status | in-progress（最终 checkpoint 输出后由 Owner 移至 Recently Completed） |

## 排队中 / Queued

按 PLAN-01 Route A 推荐顺序 / Per PLAN-01 Route A recommendation：

- **WP-GAP-03-B** — classifier fix: extend `inferEmotionCategory` lexicon + `inferRiskFlag` risk-upgrade path so B/C/D 桶 `it.todo` 翻转为 active（baseline = 本 WP-GAP-03-A 完成 commit；non-frozen path；可能需 DEC 仅当引入新 RiskFlag enum 时）
- **WP-A2** — GAP-07-A Real Vendor Shootout（需 Owner 提供 vendor API keys）
- **WP-A3** — Vendor Selection + DEC-074 + Adapter Wiring（合并 GAP-03 fix；待 Owner D-3 决策）
- **WP-A4** — MacBook Pro Apple Bridge Dry-Run（onboarding plan ready；待 Owner kickoff）
- **WP-A4-0.5** — Codify MacBook Pro Codex Policy as `.cursor/rule`（已通过 ROUTE-A-TECHDEBT-01 Task 4 一并落地，移到 Recently Completed）
- **WP-A5** — Roadshow Full Rehearsal
- **PLAN-02 follow-ups** — OPC 4×4090 readiness sub-WPs（PLAN-02-A..E，per Doc 47）

## 最近完成 / Recently Completed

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

最后更新 / Last update: 2026-05-25（WP-GAP-03-A active — anger / hostility fixture baseline landing）
