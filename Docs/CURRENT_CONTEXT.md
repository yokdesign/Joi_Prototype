# CURRENT_CONTEXT.md

> **Joi 新会话自举上下文 / Joi new-session bootstrap context**
>
> 任何新打开的 ChatGPT / Opus / Codex / Cursor 对话窗口在开始工作前 **必须** 读取本文件并执行 §6 启动流程。**不得依赖旧聊天上下文** — 旧上下文可能落后于 canonical repo（截至本文件写作时为 4+ commits/day），任何"我记得上次怎样"的判断都需以本仓库当前状态为准。
>
> Any newly-opened ChatGPT / Opus / Codex / Cursor conversation MUST read this file and run §6 bootstrap procedure before doing any work. **Do not rely on stale chat context** — stale context may lag the canonical repo (4+ commits/day at the time of writing); any "I remember from last time" assertion must be re-confirmed against the current repo state.
>
> 维护者：Owner + 任何 worker 执行 `CHORE-CONTEXT-BOOTSTRAP-*` chore 时同步刷新。本文件不是 DEC，不替代 `DECISION_LOG.md`；本文件不是 frozen，但每条 governance fact 都必须有上游来源指针（DEC 编号 / WORKING_ON 条目 / CHANGELOG 条目）。
>
> Status: **Operational · Bootstrap Context · Non-frozen**
> Applicable Base：见 §6 实时输出（每次新会话用 `scripts/joi-session-brief.sh` 重新计算）

---

## §1 Canonical Source of Truth

| 字段 / Field | 值 / Value |
| --- | --- |
| Sole engineering source | **HIMO-KL-JOI VPS** · `/home/agent/Joi_Prototype` |
| Governance anchor | `DECISION_LOG.md` · **DEC-076** §"HIMO-KL-JOI Sole Engineering Source of Truth Realign" |
| Frozen-doc reference | `Docs/00_SOURCE_OF_TRUTH.md` §0 (HIMO-KL-JOI 正式技术别名) / §1 / §2.5 (角色矩阵) |
| Writable SSH channel | `~/.ssh/config` alias `github-joi-write` (per **CHORE-GOV-02** off-repo memo) |
| Read-only diagnostics SSH channel | `~/.ssh/config` alias `github-joi-readonly` (deploy key) |

任何认为 GitHub / Win11 local / MacBook 上的副本是"权威"的旧聊天上下文 — 一律以本节为准 **覆盖** 旧上下文。
Any stale context calling GitHub / Win11 local / MacBook clones "canonical" — **override** the stale context with this section.

---

## §2 Multi-endpoint Roles

| Endpoint | 角色 / Role | 写权 / Write authority | 备注 / Notes |
| --- | --- | --- | --- |
| HIMO-KL-JOI `/home/agent/Joi_Prototype` | **Sole source of truth** · canonical | **全部写入唯一在此发生** | Cursor on Win11 via Remote SSH 直接操作此仓 |
| GitHub `origin/main` | **Sync channel** · mirror | `git push origin main` 用 `github-joi-write` writable alias | 非 canonical；不构成"权威 code source"；only for CI / cross-worker sync / web 浏览 |
| Win11 local clone `K:\JOI\JoiPrototype_canonical` | **Mirror / operating surface** | 不直接写；通过 Cursor Remote SSH 写到 HIMO-KL-JOI | 文件夹名历史性保留 `_canonical` 后缀但**非** canonical |
| MacBook Pro clone | **Worker / tunnel / Apple Bridge** | 不 push main；只通过 `.cursor/rules/macbook-pro-codex-policy.mdc` 范围内允许的 branch / PR | Apple sensor 红线见 §3 |
| MacBook Air clone | **Offline worker** | 不 push main；仅 `air/<topic>` 分支 + docs/Tasks/README | 见 `.cursor/rules/macbook-air-codex-policy.mdc` |
| Google Drive `L:\My Drive\JOI_Canonical_Docs_Mirror` | **Read-only backup** | **不**直接编辑 | 仅由 canonical→mirror 单向同步；文件夹名保留 `Canonical` 字串但**非** canonical |
| Manus sandbox `/home/ubuntu/Joi_Prototype` | **Separate sandbox VPS** · worker | 不 push main；只产 `Docs/Manus_Reports/**` | 见 `scripts/manus_session_start.sh` |

文件夹命名残留 `canonical` 字串者均为历史遗留 + DEC-076 已显式声明非 canonical。

---

## §3 Hard Red Lines

新会话**必须**在任何动作前确认下列 12 项红线**不**被触发：

1. **No Google Drive direct edit** — Google Drive mirror 是只读副本，任何"编辑 Google Drive 内某文件"动作禁止；canonical→mirror 单向同步由 Owner 自己处理。
2. **No Walla WEM untracked report touch** — `Docs/Manus_Reports/Walla*WEM*.md` 是 untracked file，**不读 / 不 git add / 不修改 / 不删除**；仅允许 `git status` 看见其名。
3. **No frozen path without DEC + exception ledger** — `Docs/00_*` ~ `Docs/26_*` 与 `src/types.ts` / `src/providers/interfaces.ts` / `src/orchestrator/**` / `src/contracts/**` / `src/routing/**` / `src/duplex/**` / `src/emotion/**` / `src/memory/**` / `src/safety/**` 任一改动需 **(a)** 新 DEC + **(b)** `scripts/gate/frozen-exceptions/<DEC-id>.txt` allowlist + **(c)** Owner kickoff 明示。
4. **No roadshow signal unless Owner authorizes** — 任何 `POST /api/dev/roadshow/signal` / 触发 `RoadshowSignal` schema 的动作必须 Owner 当次显式 kickoff（不可基于"上次允许过"推断）。
5. **No camera / mic / sensor unless DEC + Owner authorizes** — 全栈零真实 Apple sensor capture / `getUserMedia` / `navigator.mediaDevices` / `AVFoundation` / `Vision` / `CoreML` / `HealthKit` / `Photos` / `ARKit` / `Xcode` / 真实音频文件读取 / 真实视频帧采集；synthetic `apple_bridge` source 不构成 capture 红线豁免。
6. **No runtime restart** — 不重启 HIMO-KL-JOI runtime port 8891 进程；不 kill `node` / `tsx` runtime；不改 `pm2` / `systemd` 配置。
7. **No OPC container touch** — OPC 4×4090 跳板 SSH 与 container 全栈不触；docker / nvidia-smi / GPU 状态在 OPC 上仅 readonly 调研（PLAN-02-A..E 仍 queued）。
8. **No real user data / no real chat transcript** — 全部 fixture 与 record 必须明示 `synthetic_only: true`；任何"实测真实对话"内容必须 redact 或拒收。
9. **No secret / no token / no private key** — 不嵌入 `sk-` / `ghp_` / `gho_` / `ghs_` / `ghu_` / `ghr_` / `-----BEGIN` / API key / cookie / deploy token；commit 前 grep 自核。
10. **No new npm dependency without DEC** — `package.json` 任何新增条目需新 DEC（参 DEC-077 himo-tui Phase 4 锁定 zero-dep 先例）。
11. **No new HTTP / WebSocket endpoint without DEC** — Runtime contract / `RoadshowSignal` schema / WebSocket envelope / Unity-facing contract 全部 frozen，新增需 DEC。
12. **No --force / no destructive git** — 禁止 `git push --force` / `git reset --hard <非当前 HEAD>` / `git clean -fdx` / `git stash drop` 任一；任何 working tree 残留需 Owner 决策处理。

红线触发**任一**即应 **HARD STOP**，回到 chat 请 Owner 决策。

---

## §4 Standard Bootstrap Procedure / 标准启动流程

新会话开窗后第一动作（**先做这一步再做任何其他事情**）：

```bash
cd /home/agent/Joi_Prototype
bash scripts/joi-session-brief.sh
```

`scripts/joi-session-brief.sh` 是只读 brief 脚本，输出：
- execution host / pwd
- git HEAD / origin/main parity
- git status --short
- package version
- latest 10 commits
- WORKING_ON Active / Queued / Recently Completed 顶端
- CHANGELOG Unreleased / 最新 release section 头
- DECISION_LOG 最新 DEC 编号 + 标题
- DOC_MANIFEST counts (required_reading / core_docs / operational_docs / historical_docs)
- runtime /health 只读 GET（可选）
- Walla WEM untracked 是否存在

读完 brief 后，**至少** 再过一遍这 5 个文件的最新片段：

1. `WORKING_ON.md` — 找到 `## 当前活跃 / Active` 与 `## 最近完成 / Recently Completed` 顶 3 条
2. `CHANGELOG.md` — 读 `## Unreleased` 全部条目 + 最新 release section（如 `[2026-05-27] v0.17.0`）头
3. `DECISION_LOG.md` — 最新 5 条 DEC（DEC-108 ~ DEC-112；最新 = DEC-112 Doc 24 Real Provider Status Calibration）
4. `Docs/DOC_MANIFEST.json` — `python3 -c "import json; json.load(open('Docs/DOC_MANIFEST.json')); print('ok')"` 解析通过
5. `Docs/AI_HANDOFF.md` — 项目阶段 + 优先级 + Required Reading 列表

如果上述任一与本文件 §1/§2/§3/§5 冲突 — **以更新者为准**：本文件刷新日期见末尾 last-update；冲突时优先信任 `WORKING_ON.md` 与 `CHANGELOG.md`（这两个是逐 chore 维护），再用本文件作为整体世界观锚点。

---

## §5 Current Key Project Facts (as of last-update)

> 下列状态在每条 commit 改动时可能漂移；**新会话 MUST** 用 §4 brief 实时校准。

### §5.1 Release wave
- 当前 release：**`v0.19.0`**（DEC-078 MTRS File Writer + runtime default-off load）；其后累积一大波 **unreleased voice/governance 条目**（Docs 52–77、DEC-079、CosyVoice canonical voice、Phase B canned playback、debug console 重设计）。HEAD 实时值用 §4 brief 校准。
- Next release roll：候选 v0.20.0（voice 轨 + 治理收束浪潮）。
- 旧记录（已过时,保留为历史）：v0.17.0 = himo-tui Phase 3 + Phase 4A (i..vi)；v0.18.0 = Rehearsal Operator + MTRS Full Rehearsal evidence。

### §5.2 himo-tui (zero-dep TUI)
- **Phase 1 ~ Phase 4A-vi 已落地**（见 `src/tools/tui/**`）
- **Phase 4A 暂停** — Owner 决策不连续推进，根据后续需要再调整
- Phase 4B（依赖引入 DEC，候选 DEC-078）**Queued**，启动前必须新 DEC + 重新评估候选库
- Phase 5（mutation actions DEC）**Queued**，必须新 DEC + 可能新 frozen-exception ledger
- TUI 当前 **stable enough for ops**：read-only / GET-only / WS `debug_snapshot` whitelist-only

### §5.3 Manual Test Record System (MTRS)
- **已落地** — Doc 51 章程 + `Docs/Manual_Test_Records/README.md` + 首条 canonical record `2026-05-28_wp-a4-round3-apple-bridge.md`
- 决策路线：**Doc-first / no DEC / no frozen-exception ledger / soft-backfill**
- 单条 record **不**入 `DOC_MANIFEST`；Doc 51 charter + Records README 入 `operational_docs`
- 旧称 MacBook Air "Multi-Turn Roadshow Session" 已重命名为 MTRS；multi-turn capture 方向**未**预占

### §5.4 Rehearsal Operator Panel (`public/debug.html`)
- **Phase 1 已落地** — read-only operator panel；gated by `localStorage.JOI_REHEARSAL_OPERATOR_ENABLED`（默认 OFF）
- **Tune-01 A+B+C+D+E+F 已落地** — Enable/Disable 按钮 / Readiness Pill / MD Live Preview / sessionStorage 4h TTL + Reset / Preflight 扩展到 `/api/runs` + `HEAD /api/run-report` / 每 scenario `latency_observed_ms` 列
- Phase 2 owner-armed send-enabled 推后到未来独立 DEC（占位 DEC-078，**不**预占编号）
- Phase 3 server-assisted MTRS file writer 推后到另一未来独立 DEC（占位 DEC-079，**不**预占编号）
- 工具定位：辅助 `WP-A5-FULL-REHEARSAL-IMPLEMENT`，**不**等同 rehearsal 本身

### §5.5 Roadshow Full Rehearsal track
- **Plan-only 已完成** — `WP-A5-FULL-REHEARSAL-PLAN-ONLY` chat checkpoint（2026-05-28）
- **Operator Kit Prep 已完成** — `WP-A5-FULL-REHEARSAL-OPERATOR-KIT-PREP` chat checkpoint
- **`WP-A5-FULL-REHEARSAL-IMPLEMENT`** Queued — 等 Owner kickoff + 用 Rehearsal Operator Panel 实际跑彩排
- WP-A4 Round 3 Apple Bridge evidence 已归档为首条 MTRS canonical record

### §5.6 Governance
- DEC-075（himo-tui Phase 1）/ DEC-076（HIMO-KL-JOI sole truth）/ DEC-077（TUI Phase 4 zero-dep lock）/ DEC-078（MTRS File Writer endpoint 授权）/ DEC-079（JOI Voice Runtime Integration 授权,先 B 后 A）全部 active；其后 **DEC-080 … DEC-112** 已连续落地（micro-response runtime dry-run / live-hook / debug observer / coverage expansion 系列 + DEC-112 Doc 24 现状校准），**最新 = DEC-112**。完整链路与编号说明见 `DECISION_LOG.md` 顶部 Numbering Note。
- CHORE-GOV-02 SSH writable channel 已 active；后续所有 commit 经 `github-joi-write` push
- CHORE-GOV-01-PHASE-2-SECONDARY-CLEANUP **Done**（2026-05-28 on baseline `82a4325`）— wording cleanup 已 land：`Docs/AI_HANDOFF.md:23` / `Docs/AI_WORKFLOW_PROMPTS.md:177` / `.cursor/rules/joi-after-action-gate.mdc:35` / `scripts/manus_session_start.sh` / `scripts/manus_push_report.sh` 中的当前指向旧 VPS 称谓全部统一为 `HIMO-KL-JOI VPS`；`Docs/00_*` ~ `Docs/26_*` frozen / `Docs/25` D-7 frozen / `Docs/38_*` `Docs/39_*` `Docs/40_*` 数据合规上下文 "海外 VPS" / `Docs/45_*` historical audit / `Docs/48_*` `Docs/49_*` MTRS pre-MTRS sibling / `Docs/Manus_Reports/**` 外部 snapshot / `scripts/gate/frozen-exceptions/DEC-076_*.txt` ledger / `WORKING_ON.md` `CHANGELOG.md` `DECISION_LOG.md` 中的 historical Recently Completed / changelog entry / Numbering Note 等全部保留为字面 historical fact / 合规语境 byte-equivalent
- 测试基线：**2336 passed | 2 skipped** / 69 test files / tsc 0 errors（reconciled 2026-06-07 via gate verify；实时值仍以 `gate verify` 为准）

### §5.8 Voice track（reconciled 2026-06-02）
- **GAP-07（中文情感 TTS 天花板）的现行解法 = 本地开源 voice 轨**（Docs 52–77）：CosyVoice/OPC 4×4090 私有语音实验室。
- **JOI canonical 中文女声 v1 已锁定**（Route B 设计合成）：配方 = CosyVoice3 zero-shot + 设计合成种子 `joi_canonical_ref_v1.wav`（无真人,OPC `/data/joi-voice-lab/assets/`）+ helpful-assistant 前缀；记录 `Docs/Manual_Test_Records/2026-06-02_wp-voice-identity-canonical-01_routeb-canonical-locked.md`；音色**可调**（换种子 / 升 Route A 真人 / 微调）。
- **DEC-079 授权 runtime 接入（先 B 后 A）**：Phase B 固定语料经 GAP-04 audio route 已可在 `public/debug.html` 出声（`localStorage.JOI_VOICE_CANNED_PLAYBACK="1"`）；Phase A（OPC 常驻推理 + `CosyVoiceTtsProvider` + duplex 接入）各阶段需 Owner kickoff。
- 旧 OpenAI `gpt-4o-mini-tts` 路线天花板仍在,不再是主攻方向。

### §5.7 Queued WPs（per WORKING_ON.md，reconciled 2026-06-07）
- WP-VOICE-DUPLEX-10R-MICRO-RESPONSE-BATCH-01-OWNER-TEXT-REVIEW-RECORD（记录 Owner 对 Batch 01 的文本/语气决策；等 Owner 实际审阅结果）
- WP-VOICE-OPC-04C-TORCH-MODELSCOPE-DEPENDENCY-PLAN（CUDA-compatible PyTorch / torchaudio / ModelScope 依赖路线 plan/lock）
- WP-VOICE-OPC-05-TTS-BENCHMARK-IMPLEMENT（OPC 首个 synthetic-only TTS benchmark，likely CosyVoice2）
- WP-VOICE-OPC-06-ASR-BENCHMARK-IMPLEMENT（OPC 首个 synthetic/consent-only ASR benchmark，likely SenseVoiceSmall）
- WP-A2 vendor TTS shootout（需 Owner 提供 vendor API keys）
- WP-A3 vendor selection + DEC-074（GAP-03-B 已先行落地分类器扩展；vendor selection 仍 pending Owner D-3）
- Unity presence layer planning（等 voice benchmark evidence；需独立 Owner kickoff）
- WP-A4 续 sessions（Round 1/2/3 + Full Rehearsal 已归档；后续 round 需 Owner kickoff）
- WP-A5-PHASE-4A-vii / WP-A5-PHASE-4B-DEPENDENCY-INTRO-DEC / WP-A5-PHASE-5-DEC
- Doc 27 Round-2A
- PLAN-02-A..E（OPC 4×4090 readiness sub-WPs，per Doc 47）

---

## §6 New-Session Request Protocol

新会话识别到当前需做的事情后，**必须**先在 chat 向 Owner 请 kickoff，**不**自动开工。

请 kickoff 模板（建议）：

> "**Joi 新会话**：已读 `Docs/CURRENT_CONTEXT.md` + 跑 `scripts/joi-session-brief.sh`。
>
> 当前 HEAD = `<short-hash>` · origin/main = `<short-hash>` · parity = `<OK|AHEAD|BEHIND|DIVERGED>` · working tree = `<clean|only-walla-wem|other>`。
>
> 最近活跃 / Recently Completed 顶 3 条：
> 1. `<entry>`
> 2. `<entry>`
> 3. `<entry>`
>
> 我准备做 / 候选下一步：`<WP-id 或简要描述>`。
>
> 请 Owner 决定是 **kickoff（明确允许 / 禁止文件清单）** / **plan-only 评估** / **暂不开工** / **换 WP**。"

**新会话不得**：
- 自动假设"上次说继续做 X 就是现在还允许做 X"
- 自动 `git push` / `git commit` / `git add` 任一
- 自动改 frozen path / frozen doc
- 自动 emit roadshow signal
- 自动 restart runtime
- 自动读 / 触 Walla WEM untracked report
- 自动同步 Google Drive mirror

---

## §7 Working-Tree Sanity Rules

启动时 `git status --short` 输出的处理：

| 状态 / Status | 处理 / Action |
| --- | --- |
| 空（clean） | 继续 |
| 仅 `?? Docs/Manus_Reports/Walla*WEM*.md` | 继续，但**不**读/不 add/不 modify/不 delete |
| 含 `M public/debug.html`（或任何其他 `M` / `A` / `D` / `??` 非 Walla） | **HARD STOP** — 在 chat 报告 Owner，等待说明这些改动属于哪个 WP，**禁止** `git reset` / `git checkout` / `git stash` / `git clean` / `git rm` 任一 |
| `staged changes`（`M` 大写于第一列） | **HARD STOP** — 同上 |
| `Detached HEAD` / 非 `main` 分支 | **HARD STOP** — 报告并请 Owner 决定分支策略 |
| `Your branch is behind 'origin/main'` | 在 chat 询问是否 `git pull --ff-only origin main`；**不**自动 pull |
| `Your branch is ahead of 'origin/main'` | 在 chat 询问是否 push；**不**自动 push |
| `Your branch and 'origin/main' have diverged` | **HARD STOP** — 报告并请 Owner 决定 |

---

## §8 Non-claims / 非声明

本文件：

- **不是** DEC，不替代 `DECISION_LOG.md`
- **不在** `required_reading` / `core_docs` / `historical_docs` / frozen set
- **不预占** DEC 编号；后续 Phase 2 / Phase 3 / Phase 4B / Phase 5 DEC 由各自 WP 启动时另行申请
- **不预授权** 任何 `src/**` / frozen path / Apple sensor capture / 真实用户数据 / 真实音频文件 / 真实视频帧 / 生产部署 / 法律合规审查
- **不替代** `Docs/00_SOURCE_OF_TRUTH.md`；本文件仅作为**新会话快速锚点**，权威定义仍以 Doc 00 + `DECISION_LOG.md` + 各 frozen 文件为准
- **不**自动同步 Google Drive mirror；mirror 由 Owner 独立处理
- **不**修改 `Docs/DOC_MANIFEST.json` 中 `required_reading` / `core_docs` / `historical_docs` 任何条目
- **不**修改 frozen Docs/00-26 或 frozen `src/**` 任一字节

---

## §9 Cross-references / 交叉引用

- `Docs/00_SOURCE_OF_TRUTH.md` §0 (HIMO-KL-JOI 别名定义) / §1 (canonical path) / §2.5 (角色矩阵)
- `Docs/AI_HANDOFF.md` (项目阶段 + 优先级 + Required Reading)
- `Docs/AI_WORKFLOW_PROMPTS.md` (新 worker prompt 范本)
- `Docs/AI_SYNC_WORKFLOW.md` (跨端 sync 工作流)
- `Docs/AI_DOCUMENT_FORMAT_STANDARD_zh.md` (AI 文档格式规范 / AI Documentation Format Standard：Design Memo / Governance Charter / Runbook / Plan-only / Macro-WP 输出规则；正式设计 / 治理 / 审查正文必须中文段落 + English paragraph 成对 / formal design, governance, and review body text must use paired Chinese and English paragraphs)
- `Docs/61_Win11_Model_Depot_OPC_Offline_Runtime_Runbook_zh.md` (Win11 model depot / WSL2 / HIMO-KL-JOI bastion / OPC offline runtime runbook)
- `Docs/62_Model_Candidate_and_License_Review_zh.md` (model candidate admission fields, license review rules, and download authorization levels; docs-only, NOT DEC, no download authorization)
- `Docs/63_ModelScope_Candidate_License_Verification_zh.md` (ModelScope / CosyVoice candidate license-source verification; docs-only, NOT DEC, no model download or runtime authorization)
- `Docs/64_HuggingFace_Candidate_License_Verification_zh.md` (HuggingFace / FunAudioLLM / CosyVoice candidate license-source-file-list verification; docs-only, NOT DEC, no model download or runtime authorization)
- `Docs/65_CosyVoice_Reference_Route_Governance_zh.md` (CosyVoice / CosyVoice2 voice-route governance memo; docs-only, NOT DEC, no model download, no audio generation, no OPC, no runtime authorization)
- `Docs/66_CosyVoice_Builtin_Speaker_Sweep_Plan_zh.md` (CosyVoice built-in / SFT speaker sweep plan-only memo; docs-only, NOT DEC, no model download, no audio generation, no OPC, no runtime authorization)
- `Docs/67_CosyVoice_Builtin_Speaker_Inventory_Readonly_zh.md` (CosyVoice built-in / SFT speaker inventory read-only evidence; docs-only, NOT DEC, no model download, no audio generation, no OPC mutation, no runtime authorization)
- `Docs/68_CosyVoice_Builtin_Speaker_Inventory_Baseline_Decision_zh.md` (CosyVoice built-in inventory baseline decision memo; docs-only, NOT DEC, no model download, no audio generation, no OPC, no runtime authorization; current inventory has no JOI baseline speaker candidate)
- `WORKING_ON.md` (当前 Active / Queued / Recently Completed)
- `CHANGELOG.md` (release sections + Unreleased 累积)
- `DECISION_LOG.md` (DEC-075 / DEC-076 / DEC-077)
- `Docs/51_Manual_Test_Record_System_zh.md` (MTRS 章程)
- `Docs/Manual_Test_Records/README.md` (MTRS Records 目录入口)
- `scripts/joi-session-brief.sh` (本文件配套的只读启动 brief 脚本)
- `scripts/joi-after-action-gate.sh` (verify / commit / snapshot 全部命中本文件 §3 红线 #9 secret 检查)
- `.cursor/rules/macbook-pro-codex-policy.mdc` (Apple sensor 红线)
- `.cursor/rules/macbook-air-codex-policy.mdc` (Apple sensor 红线 + air/<topic> 分支约束)
- `.cursor/rules/win11-codex-policy.mdc` (Win11 worker policy)
- `.cursor/rules/conversation-language-policy.mdc` (中文默认)
- `.cursor/rules/checkpoint-report-formatting.mdc` (checkpoint v2 双格式)

---

> **本文件 last-update**：见仓库 `git log -- Docs/CURRENT_CONTEXT.md` 末次 commit。
>
> 任何 chore 更新本文件时，需在 `WORKING_ON.md` Recently Completed + `CHANGELOG.md` Unreleased 各 prepend 一条说明（chore 路径示例：`CHORE-CONTEXT-BOOTSTRAP-NN`）。

## Standards Preload Enforcement / 规范预加载强制项 (2026-06-04)

每个 WP 开始前，worker 必须读取并在 checkpoint 中报告以下标准源：`Docs/AI_WORKFLOW_PROMPTS.md`、`Docs/AI_DOCUMENT_FORMAT_STANDARD_zh.md`、`Docs/AI_SYNC_WORKFLOW.md`、`Docs/CURRENT_CONTEXT.md`、`Docs/51_Manual_Test_Record_System_zh.md`、`Docs/00_SOURCE_OF_TRUTH.md`、`Docs/AI_HANDOFF.md`，以及 `DECISION_LOG.md` 中最新相关 DEC。不得只依赖 chat memory 或上一轮口头约定。

Before each WP starts, the worker must read and report these standards sources in the checkpoint: `Docs/AI_WORKFLOW_PROMPTS.md`, `Docs/AI_DOCUMENT_FORMAT_STANDARD_zh.md`, `Docs/AI_SYNC_WORKFLOW.md`, `Docs/CURRENT_CONTEXT.md`, `Docs/51_Manual_Test_Record_System_zh.md`, `Docs/00_SOURCE_OF_TRUTH.md`, `Docs/AI_HANDOFF.md`, and the latest relevant DEC in `DECISION_LOG.md`. The worker must not rely only on chat memory or a previous conversational convention.

worker 必须先分类 WP：docs-only、DEC-only、MTR-only、code-only、mixed docs+code、runtime/client contract sensitive、或 frozen-path sensitive。分类结果决定允许触碰的 surface、验证 gates、是否需要 DEC / Owner approval、以及最终 checkpoint 的治理字段。

The worker must first classify the WP as docs-only, DEC-only, MTR-only, code-only, mixed docs+code, runtime/client contract sensitive, or frozen-path sensitive. That classification determines the authorized surfaces, validation gates, DEC / Owner-approval needs, and governance fields in the final checkpoint.

文档改动前后必须报告 files checked、files repaired、bilingual rule applied、skipped files and reasons、remaining bilingual risks。代码改动前后必须报告 authorized surfaces、touched surfaces、tests added/updated、dependency change or no dependency change、endpoint/WebSocket/provider/runtime/client changes or no such changes、after:verify/build/unit result、forbidden path check。

Before and after documentation changes, the worker must report files checked, files repaired, the bilingual rule applied, skipped files and reasons, and remaining bilingual risks. Before and after code changes, the worker must report authorized surfaces, touched surfaces, tests added/updated, dependency change or no dependency change, endpoint/WebSocket/provider/runtime/client changes or no such changes, after:verify/build/unit result, and forbidden-path checks.

每个 final checkpoint 必须包含 standards files read、WP classification、documentation compliance result、code governance compliance result。若任一标准源与本 prompt 冲突，应先报告冲突并请求 Owner 决策，不得自行扩大 scope。

Every final checkpoint must include standards files read, WP classification, documentation compliance result, and code governance compliance result. If any standards source conflicts with the prompt, the worker must report the conflict and request Owner direction instead of expanding scope.
