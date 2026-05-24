# Tasks

> 异步 worker 任务队列 / Async worker task queue
>
> 主要面向：MacBook Air Codex（异地轻量 worker）；其他协作者（Owner / Opus / Win11 Codex / MacBook Pro Codex / Manus）按需使用。
>
> Primary audience: MacBook Air Codex (lightweight remote worker); other collaborators (Owner / Opus / Win11 Codex / MacBook Pro Codex / Manus) may use as needed.

## 目录约定 / Layout

- `QUEUE/` — Owner 起草、等待 worker 领取的 task spec。Worker 在领取前不得修改。
  Task specs drafted by Owner; pending pickup. Workers must not modify before claiming.
- `ACTIVE/` — 已被某 worker 领取、正在执行。
  Tasks currently claimed by a worker and in progress.
- `DONE/` — 已完成。保留以便归档审阅；不自动清理。
  Completed tasks. Kept for archival review; not auto-pruned.

## 文件命名 / File naming

- Owner 起草：`QUEUE/<YYYY-MM-DD>-<short-slug>.md`
  例 / e.g.: `QUEUE/2026-05-24-doc46-roadshow-script.md`
- Worker 领取后 `git mv` 到 `ACTIVE/`，文件名加 worker 前缀：
  `ACTIVE/<worker>-<YYYY-MM-DD>-<short-slug>.md`
  例 / e.g.: `ACTIVE/air-2026-05-24-doc46-roadshow-script.md`
  Worker prefixes: `owner` / `opus` / `win11` / `macpro` / `air` / `manus`
- 完成后 `git mv` 到 `DONE/`：
  `DONE/<worker>-<YYYY-MM-DD>-<short-slug>.md`

## 流程 / Flow

1. Owner 在 `QUEUE/` 创建 task spec（包含目标 / 允许文件 / 禁止文件 / 是否需要 DEC / 验证命令 / checkpoint schema）。
   Owner creates the task spec in `QUEUE/`.
2. Worker 取任务时 `git mv QUEUE/<spec>.md ACTIVE/<worker>-<spec>.md`；同步在 `WORKING_ON.md` 反映 active。
   Worker claims a task and updates `WORKING_ON.md` accordingly.
3. Worker 完成并 commit 后 `git mv ACTIVE/... DONE/`；`WORKING_ON.md` 移到 Recently Completed。
   On completion, worker moves the spec to `DONE/` and updates `WORKING_ON.md`.

## 与其他治理文件的关系 / Relation to other governance files

- `WORKING_ON.md`：单页快照 — 现在谁在动什么。
  Single-page snapshot — who is doing what right now.
- `DECISION_LOG.md`：架构决策 / 协议变更（DEC）。
  Architectural / protocol decisions (DEC).
- `Docs/DOC_MANIFEST.json`：文档登记 / 状态。
  Document registry and status.
- `.cursor/rules/*.mdc`：worker policy（含 Manus / 未来 Win11 / MacBook Pro / Air Codex policy）。
  Worker policies.
- `scripts/joi-after-action-gate.sh`：commit / verify gate。
  Commit / verify gate.

本 `Tasks/` 目录**不**替代上述任何文件；只为异步 worker 提供一个轻量任务列队入口。
This `Tasks/` directory does NOT replace any of the above; it only provides a lightweight task-queue entry point for async workers.

## 当前状态 / Current state

骨架就位；首批 task spec 待 Owner 在 Roadshow-first 路线（PLAN-01 Route A WP-A1..A5）期间按需投放。
Skeleton in place; first task specs to be added by Owner as needed during the Roadshow-first path (PLAN-01 Route A WP-A1..A5).
