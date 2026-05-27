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
| ID | （无活跃 WP / None active） |
| 名称 / Name | — |
| 负责 worker / Owner | — |
| 基线 commit / Baseline | `4775575` |
| 启动时间 / Started | — |
| 状态 / Status | 无活跃 WP；最近完成 chore 链（新→旧）：CHORE-CHECKPOINT-RULE-V2-COMMIT (commit `4775575`) → WP-A5-PHASE-3-IMPLEMENT (commit `c2c9981`) → CHORE-WORKING-ON-03 (commit `e4988bd`) → CHORE-WORKING-ON-02 (commit `0bb0047`) → WP-A5-PHASE-2-IMPLEMENT (commit `1b2a1c6`) → CHORE-WORKING-ON-01 (commit `e1d599d`) → WP-A5-PHASE-1-IMPLEMENT (commit `b4b3b7c`) → CHORE-GOV-02-SSH-CHANNEL-RENAME-AND-WRITABLE-ORIGIN (off-repo + `~/.ssh/config` + `origin` URL，无 commit) → CHORE-GOV-01-IMPLEMENT-PHASE-1 (commit `be75c0a`)；待 Owner kickoff 下一个 WP（候选见 Queued 区） |

## 排队中 / Queued

按 PLAN-01 Route A 推荐顺序 / Per PLAN-01 Route A recommendation：

- **WP-A2** — GAP-07-A Real Vendor Shootout（需 Owner 提供 vendor API keys）
- **WP-A3** — Vendor Selection + DEC-074 + Adapter Wiring（GAP-03-B 已先行落地分类器扩展；vendor selection 仍 pending Owner D-3 决策）
- **WP-A4 续 sessions** — additional MacBook Pro Apple Bridge dry-run rounds（Round 1 + Round 2 已归档为 Doc 48 / Doc 49；后续 round 仍需 Owner kickoff）
- **WP-A5 Full Rehearsal** — Roadshow Full Rehearsal（与 Phase 0 TUI design memo Doc 50 平行赛道；rehearsal 仍 pending Owner kickoff）
- **CHORE-GOV-01-PHASE-2-SECONDARY-CLEANUP** — 措辞收尾（per DEC-076 §Lifecycle Phase 2）：SC-2/6/7/8/10 的"JP VPS" / 旧称用词替换、`scripts/manus_*.sh` 注释 + `scripts/windows/joi-*.ps1` 注释 + `.cursor/rules/joi-after-action-gate.mdc:35` + `Docs/38:503` "海外 VPS" 等；可选 `README_DO_NOT_EDIT_HERE.md` 落地；可选 `Docs/AI_HANDOFF.md` "Malaysia Premium" 用词收尾；完整 CHORE-GIT-02 audit；待 Owner kickoff
- **WP-A5-PHASE-4-DEC** — TUI Phase 4 dependency-introduction DEC（评估 `blessed` / `blessed-contrib` / `ink` / `terminal-kit` 等；必须独立新 DEC；不在 DEC-075 范围内）
- **WP-A5-PHASE-5-DEC** — TUI Phase 5 mutation-actions DEC（必须独立新 DEC + 可能新 frozen-exception ledger；不在 DEC-075 范围内）
- **Doc 27 Round-2A** — Phase-2 frozen contract round-2（Owner 提及作为候选 next；尚未启动）
- **PLAN-02 follow-ups** — OPC 4×4090 readiness sub-WPs（PLAN-02-A..E，per Doc 47）

## 最近完成 / Recently Completed

- 2026-05-27 CHORE-CHECKPOINT-RULE-V2-COMMIT — `.cursor/rules/checkpoint-report-formatting.mdc` 升级至 v2 双格式（baseline `c2c9981` → commit `4775575`；docs-rule-only；single-file diff；Owner 在 chat 中确认"v2 格式：rendered body + trailing 4-backtick `markdown` copy block"；rule body 与 examples 同步升级；不修改 `src/**` / `public/**` / `tests/**` / `tools/**` / `scripts/**` / `package.json` / lockfile / `Docs/**` / `DECISION_LOG.md` / `CHANGELOG.md`；不发 roadshow signal / 不重启 runtime / 不触 OPC container / 不触 Walla WEM untracked report / 不直接编辑 Google Drive mirror；与 conversation-language-policy 默认中文协同；从下一次 `[Joi checkpoint]` 起强制 v2 输出；该 commit 由 Owner 直接 commit 后 push）
- 2026-05-27 WP-A5-PHASE-3-IMPLEMENT — himo-tui Phase 3 read-only WebSocket snapshot view 落地（baseline `1b2a1c6` → commit `c2c9981`；per DEC-075 §Lifecycle 预声明范围 — Phase 3 WS `debug_snapshot` pull；新增 1 个文件 `src/tools/tui/ws.ts`（`WsObserver` + `ObservableSocket` + `createDisabledWsState` + `redactSessionId` + `sanitizeError`）+ 5 改 `src/tools/tui/{types,index,render,poller,mock}.ts` + 1 改 `tests/tools/tui/tui.test.ts`；新增 4 个 CLI flag（`--ws` / `--ws-timeout-ms` / `--ws-session-id` / `--ws-pull-interval-ms`）；WS panel 5 分支（disabled / passive / open / error / summary）插入在 ROADSHOW HISTORY 与 LATENCY 之间，TUI 由 6 panel 升为 7 panel；默认 passive mode `snapshots_sent=0` 仅监听 server-pushed `debug_snapshot`；opt-in pull mode 由 `--ws-session-id` 触发，**仅**允许 `debug_snapshot` 一种 outgoing message（白名单 `WS_ALLOWED_OUTGOING_TYPES`）；mutation verb 黑名单（`start_session` / `audio_chunk` / `set_mode` / `inject_text` / `barge_in`）+ 源码级 grep 测试断言 `ws.ts` / `index.ts` 字节内零 mutation 字面量；`sessionId` redaction 与 himo-tui Phase 1 boot attestation 一致（保留最后 6 + 前缀 `…`）；error-status 粘性（recordError 在关 socket + 置 null 之后再设 status，使 close-event listener 不能覆盖）；mock 模式 `ws: null` 不开 WS；`--once` 等价 `--max-frames 1` 并由 `waitForFirstEvent` 等首条 WS event 或 timeout；进程退出 cleanup observer；READ-ONLY 首行保持；zero new npm dep（仅复用 `ws` devDependency，未新增）/ 不修改 `package.json` / lockfile / 不新增 endpoint / 不修改 runtime contract / 不修改 RoadshowSignal schema / 不修改 WebSocket protocol；21 个新 unit tests，TUI 子套件全绿；零回归（1502 passed / 2 skipped）/ no DEC（DEC-075 §Lifecycle 已预声明 Phase 1/2/3 同范围）/ no frozen exception；smoke tested：`--mock --once` / `--mock --ws --once` / `--target http://127.0.0.1:8891 --ws --once` / 含 `--ws-session-id` opt-in pull 验证；该 commit 由 Owner 直接 commit 后 push；后续 WP-A5-PHASE-4-DEC（依赖引入评审）/ WP-A5-PHASE-5-DEC（mutation actions 评审）仍 queued）
- 2026-05-27 WP-A5-PHASE-2-IMPLEMENT — himo-tui Phase 2 read-only HTTP polling loop 落地（baseline `b4b3b7c` → `e1d599d` → commit `1b2a1c6`；per DEC-075 §Lifecycle 预声明范围；9 个文件 +977/-129（3 新：`src/tools/tui/{poller,screen,stats}.ts` + 6 改：`src/tools/tui/{http,index,mock,render,types}.ts` + `tests/tools/tui/tui.test.ts`）/ 新增 4 个 CLI flag（`--interval-ms` / `--history-interval-ms` / `--no-clear` / `--max-frames`）/ Latency stats panel（last/min/max/avg/n + errors/timeouts/frames + last_success ISO）/ Runtime Health 多行化（target/ok/status/last_error 含 ANSI escape 清洗）/ Footer 改为 `Ctrl+C quit · all read-only · [q]/[r]/[h] deferred to Phase 3 (no mutation hotkey)` / history 独立 cadence + cache 复用（cache hit 不污染 stats samples）/ 默认 ANSI clear-screen `\x1b[2J\x1b[H` / `--no-clear` 用 `═` 分隔线 / `READ-ONLY MODE v1 · no POST · no inject · no mutation` 首行保持 / `runPollLoop` 全可注入（fetcher/clock/sleeper/writer/onFrame）/ `--once` 等价 `--max-frames 1`，统一走 `runPollLoop` / zero new npm dep / 不修改 `package.json` / lockfile / 不新增 endpoint / 不修改 runtime contract / 不修改 RoadshowSignal schema / 不修改 WebSocket protocol / 仅 GET（源码级 grep 测试断言禁 POST/PUT/DELETE/PATCH，且 `poller.ts` 内禁直接 `fetch(`）/ 19 个新 unit tests，TUI 子套件 34/34 / 零回归（1481 passed / 2 skipped / 57 test files）/ no DEC / no frozen exception；smoke tested：`--mock --once` + `--mock --max-frames 2 --interval-ms 200 --no-clear` + `--target http://127.0.0.1:8891 --once` + `--target … --max-frames 2 --interval-ms 500 --history-interval-ms 1000 --no-clear`；后续 WP-A5-PHASE-3-IMPLEMENT WS pull / WP-A5-PHASE-4-DEC / WP-A5-PHASE-5-DEC 仍 queued）
- 2026-05-27 WP-A5-PHASE-1-IMPLEMENT — himo-tui Phase 1 read-only zero-dep ANSI prototype 落地（baseline `be75c0a` → commit `b4b3b7c`；per DEC-075；7 个新文件（`src/tools/tui/{ansi,http,index,mock,render,types}.ts` + `tests/tools/tui/tui.test.ts`）/ 883 行 / +15 新 unit tests / 零回归（1462 passed / 2 skipped）/ zero new npm dep / no frozen exception；`READ-ONLY MODE v1 · no POST · no inject · no mutation` 强制首行；HTTP method 硬编码 GET；只读 endpoint = `/health` + `/api/dev/roadshow/latest` + `/api/dev/roadshow/history`；Mock 模式零网络；smoke tested via `npx tsx src/tools/tui/index.ts --mock --once` + `npx tsx src/tools/tui/index.ts --target http://127.0.0.1:8891 --once`；GitHub mirror sync passed via `github-joi-write` writable channel post CHORE-GOV-02；后续 WP-A5-PHASE-2-IMPLEMENT polling / WP-A5-PHASE-3-IMPLEMENT WS pull 仍 queued）
- 2026-05-27 CHORE-GOV-02-SSH-CHANNEL-RENAME-AND-WRITABLE-ORIGIN — HIMO-KL-JOI 写入通道正名（per DEC-076 D-10 修正版 C；governance-only / off-repo + ssh-config + git-remote 改造；**无 in-repo commit**；off-repo memo `/home/agent/CHORE-GOV-02_HIMO-KL-JOI_SSH_CHANNEL_RENAME_AND_WRITABLE_ORIGIN_2026-05-26.md` 记录全过程）：`~/.ssh/config` 由单 alias `github-joi`（read-only deploy key）扩成 dual layout —— `github-joi-write` 指向 owner-writable `~/.ssh/id_ed25519`，`github-joi-readonly` 指向 deploy key `~/.ssh/joi_github_readonly_ed25519`（保留为 fallback / diagnostics / mirror-sync key），`github-joi` 兼容别名 rebind 到 owner key；`/home/agent/Joi_Prototype/.git/config` 的 `origin` URL 改为 `git@github-joi-write:yokdesign/Joi_Prototype.git`；ssh -T 双 alias 探测、`git ls-remote origin` writable 探测、`git push` dry-run 全部 PASS；后续所有 commit（首个验证 = `b4b3b7c` himo-tui Phase 1）`git push origin main` 原生通过 writable 通道，零 `GIT_SSH_COMMAND` direct-URL workaround；不触 `src/**` / `public/**` / `tools/**` / `tests/**` / `scripts/**` / `package.json` / lockfile / `Docs/**`；不发 roadshow signal / 不重启 runtime / 不触 OPC container / 不触 Walla WEM untracked report / 不直接编辑 Google Drive mirror
- 2026-05-27 CHORE-GOV-01-IMPLEMENT-PHASE-1 — DEC-076 Canonical Source Realign Phase 1（baseline `2c87bb2` → commit `be75c0a`；governance-only；9 个仓内文件改动：`DECISION_LOG.md`（DEC-076 主体 + 显式 supersede DEC-051 第二句关于 GitHub canonical 角色的措辞）/ `Docs/00_SOURCE_OF_TRUTH.md`（新 §0 HIMO-KL-JOI 正式技术别名 + JP VPS → HIMO-KL-JOI VPS + 新 §2.5 Mirrors/Workers/Backups 角色矩阵；frozen path 一次性 carve-out 由 `scripts/gate/frozen-exceptions/DEC-076_CHORE_GOV_01_ANCHOR_REWORDING.txt` 授权）/ `Docs/AI_HANDOFF.md` / `Docs/AI_WORKFLOW_PROMPTS.md` / `Docs/AI_SYNC_WORKFLOW.md` / `.cursor/rules/win11-codex-policy.mdc` / `README.md`（新 Canonical Source 区块）/ `CHANGELOG.md`（Unreleased entry）/ `WORKING_ON.md`；1 个 off-repo SUPERSEDED 区块追加到 `/home/agent/CHORE-GIT-02_HIMO-KL-JOI_SSH_CHANNEL_GOVERNANCE_2026-05-26.md`（正文 §1–§12 字节保持不变）；HIMO-KL-JOI 确立为唯一工程真相源，GitHub / Win11 local / MacBook / Google Drive 重新分类为 mirror / worker / backup；不修改 `src/**` / `public/**` / `tools/**` / `tests/**` / `scripts/**`（除 frozen-exception ledger）/ `package.json` / lockfile / `tsconfig.json` / `Docs/DOC_MANIFEST.json`；不触 frozen Doc 25 / Doc 45 正文（per D-7）；不新建 `Docs/51_*` 或 `README_DO_NOT_EDIT_HERE.md`（per D-2 / D-5，留给 Phase 2 SECONDARY-CLEANUP）；本 commit 仍沿用 owner-key direct-URL push workaround；写入通道正名后续由 CHORE-GOV-02 完成）
- 2026-05-27 CHORE-GOV-01-PLAN-ONLY — Canonical Source Realign plan-mode 评估（10-section 草案 + 4 个仓内 anchor + 2 secondary anchor + 14 个 secondary 文件硬/软冲突清单 + Phase 1 / Phase 2 拆分建议 + D-1..D-10 开放参数；Owner 拍板 10 项决策）（plan-only，无 commit）
- 2026-05-26 WP-A5-PHASE-1-DEC-IMPLEMENT — DEC-075 himo-tui Phase 1 Code Landing Authorization（`a598c02` → `2c87bb2`；governance-only；解锁 `src/tools/tui/` 单点；zero new npm dep 锁定；frozen-exception ledger 不需创建；不创建 `src/tools/tui/` 任何文件；后续 WP-A5-PHASE-1-IMPLEMENT 仍需 Owner kickoff）
- 2026-05-26 CHORE-GIT-02-HIMO-KL-JOI-SSH-CHANNEL-GOVERNANCE — off-repo SSH 通道治理 plan（落到 `/home/agent/CHORE-GIT-02_*.md`；非 repo 改动；该 chore 的治理方向已被 CHORE-GOV-01 / DEC-076 supersede；off-repo memo 在本 commit 中追加 SUPERSEDED 区块，正文 §1–§12 保留不动）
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

最后更新 / Last update: 2026-05-27（CHORE-WORKING-ON-04 — worklog & changelog hygiene on baseline `4775575`：Queued 区移除 `WP-A5-PHASE-3-IMPLEMENT`（已完成）；Recently Completed 顶端按时间倒序追加 CHORE-CHECKPOINT-RULE-V2-COMMIT（commit `4775575`）+ WP-A5-PHASE-3-IMPLEMENT（commit `c2c9981`）两条；Active 区 Baseline 由 `0bb0047` 更新为 `4775575`，chore 链顶部 prepend "CHORE-CHECKPOINT-RULE-V2-COMMIT (`4775575`) → WP-A5-PHASE-3-IMPLEMENT (`c2c9981`) → CHORE-WORKING-ON-03 (`e4988bd`) → "；`CHANGELOG.md` Unreleased 顶部 prepend 两条 light entry：`feat(tui): add read-only WebSocket observer for himo-tui Phase 3` + `docs(rule): switch checkpoints to rendered body + copy block format`；下一步候选保留 WP-A2 vendor TTS shootout / WP-A5-PHASE-4-DEC 依赖引入评审 / CHORE-GOV-01-PHASE-2-SECONDARY-CLEANUP / Doc 27 Round-2A / PLAN-02-A..E；docs-only / worklog-only / 仅 `WORKING_ON.md` + `CHANGELOG.md`；不修改 `src/**` / `public/**` / `tests/**` / `tools/**` / `scripts/**` / `package.json` / lockfile / `tsconfig.json` / `Docs/**` / `DECISION_LOG.md` / `Docs/DOC_MANIFEST.json` / `.cursor/rules/**` / `Tasks/**`；不发 roadshow signal / 不重启 runtime / 不触 OPC container / 不触 Walla WEM untracked report / 不直接编辑 Google Drive mirror；mirror sync 由 Owner 在 Win11 端独立执行）
