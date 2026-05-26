# Doc 50 — HIMO Core Runtime TUI Design Memo（终端可观测台设计备忘）

> 双语 / Bilingual: 中文优先（zh-primary），英文并列（en-secondary）。
> 本文件是 **Phase 0 设计备忘**。**不**包含可运行代码；**不**新增任何 npm 依赖；**不**改变 runtime / 协议 / Roadshow contract。
> This is a **Phase 0 design memo**. It contains NO runnable code, introduces NO new npm dependency, and changes NO runtime / protocol / Roadshow contract.

---

## 1. 文档状态 / Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| 版本 / Version | v1.0 |
| 状态 / Status | **Operational · Design Memo · Non-frozen** |
| 文档类别 / Type | Design memo（Phase 0 设计；后续 Phase 1+ 实施前必须独立 DEC） |
| 作者 / Authored by | Opus / Cursor，per Owner WP-A5-DOC-ARCHIVE-IMPLEMENT N-1 决策（2026-05-26） |
| Applicable Base | `242cce4`（`docs(roadshow): add Doc 49 WP-A4 Round 2 verify evidence`） |
| 决策定性 / Decision class | NOT 实施授权 · NOT DEC · NOT in `required_reading` · NOT in `core_docs` · NOT in frozen set |
| 不改变 / Does NOT change | runtime contract, `src/types.ts`, `ServerMessage`, WebSocket protocol, Unity-facing contract, `RoadshowSignal` schema, `package.json` / lockfile, Doc 01–11 / 17 / 24 / 26 frozen set |
| Supersedes | nothing |
| Superseded by | 未来 origin/main commits and audits；以及 Phase 1+ 落地后可能形成的 Doc 50.x 实施细则 / future commits and audits and any subsequent Doc 50.x implementation memo |

### 1.1 关键 invariants（贯穿全文 / Invariants enforced throughout）

- **Phase 0 = design-only**：本备忘自身不安装、不构建、不运行任何 TUI。
- **第一版 read-only**：未来任何 Phase ≥1 的实现，v1 必须严格 read-only — 不发 POST、不注入 text、不切换 mode、不改 runtime 状态。
- **Zero-dep ANSI prototype first**：推荐 Phase 1 prototype 不引入任何新 npm dependency；任何引入 `blessed` / `blessed-contrib` / `ink` / `terminal-kit` 的决定**必须**走独立 DEC（评估 supply chain / 维护活跃度 / install size / 类型质量）。
- **代码落点未决**：任何代码落点（候选 `src/tools/tui/` / `tui/` / `scripts/tui/`）都会触发 Owner 严格限制 #1/#3/#4，因此 Phase 1 落地前必须 Owner + DEC 解锁代码落点。本备忘**不**决定落点。
- **TUI 必须与 Doc 49 §3.7 一致**：`/api/dev/roadshow/history` 由 `src/roadshow/roadshowSignalIngester.ts` 的 `MAX_HISTORY=5` ring buffer 提供；TUI UI 必须显式标注 `cap=5`，不得让 audit 误以为 history 是累积 log。

---

## 2. 设计目标 / Design goal

### 2.1 为什么需要 Terminal TUI / Why a Terminal TUI

Web Debug Console (`public/debug.html`, 3437 行) 历史上同时承担两个角色：

1. Roadshow 现场演示的 "Joi state narrative" 视觉面（DEC-062 / DEC-063 锁定 `<title>` / `<h1>` / subtitle / Mission Control toggle）。
2. 工程师调试 panel（Artifact Explorer / KPI Dashboard / Raw Debug JSON）。

两个角色已经经过 WP-A4 Round 1 / Round 2 验证可用（Doc 48 / Doc 49），但**长期共存在同一 HTML 单页内**，导致工程深度排障与现场演示语义错位。HIMO Core Runtime TUI（简称 **`himo-tui`**；备选外名 "JOI Runtime Observatory"）面向**工程观测 / 运维排障 / 网络延迟分析 / Runtime 状态总览**，SSH 远程到 VPS 即可用，零 X11 / 浏览器依赖，可在 tmux 内长驻。

Web Debug Console (`public/debug.html`, 3437 lines) historically serves two roles in one page: (1) Roadshow on-stage "Joi state narrative" surface (locked by DEC-062 / DEC-063 on `<title>` / `<h1>` / subtitle / Mission Control toggle), and (2) engineer debug panels (Artifact Explorer / KPI / Raw Debug JSON). Both roles were validated by WP-A4 Round 1/2 (Doc 48 / Doc 49) but share a single 3437-line HTML page, conflating roadshow visual narration with engineering deep-dive. The HIMO Core Runtime TUI (short name `himo-tui`; external alias "JOI Runtime Observatory") targets **engineering observability / ops triage / latency analysis / runtime overview**, accessible via SSH over tmux with no X11 / browser dependency.

### 2.2 与 Web Debug Console 的关系 / Relationship to Web Debug Console

```mermaid
flowchart LR
  Runtime["HIMO Core Runtime · port 8891"] -->|"HTTP GET"| WebUI["Web Debug Console · roadshow / on-stage"]
  Runtime -->|"WS broadcast"| WebUI
  Runtime -->|"HTTP GET read-only"| Tui["himo-tui · engineering observatory"]
  Runtime -->|"WS subscribe read-only"| Tui
  WebUI -.Roadshow demo path.-> AppleBridge["Apple Bridge emitter"]
  Tui -.no signal · no inject · no mutation.-> Runtime
```

- **互补**：Web 服务现场演示与浏览器调试；TUI 服务工程观测与远端排障。
- **不替代、不修改**：Web Debug Console **不**被替代、**不**被修改（Owner 严格限制 #2）。
- **同源数据**：TUI 消费与 Web Console 同源的现有 endpoint，**不**新增 mutation 路径。

Complementary, not substitution; Web Debug Console is NOT replaced or modified (Owner strict limit #2); TUI consumes the same endpoints as Web Console with no new mutation path.

---

## 3. 目标用户 / Target users

| 用户 / User | 主要场景 / Primary scenario | 操作姿态 / Posture |
| --- | --- | --- |
| Win11 / Cursor 开发者（Opus / Codex / Owner）| 改 `src/**` 后 `npm run dev`，本地 `127.0.0.1:8891` 直连 | 本机直连 / local direct |
| HIMO-KL-JOI VPS 运维者 / VPS operator | SSH 到 VPS 看 runtime 健康、延迟、log 尾部 | tmux 内长驻 / tmux long-running |
| MacBook Pro Roadshow worker | 启 SSH tunnel 后从本地观测远端 runtime，**不**对场地端施加 mutation | SSH tunnel + read-only TUI |
| 未来 OPC GPU / vLLM 推理节点观测者 / Future OPC observer | 监测 LLM / TTS / ASR / embedding / reranker 延迟与队列深度（PLAN-02-A..E） | 跨 host 多 target 切换 / multi-host |

非目标用户 / Non-targets: 现场观众（仍由 Web Console）、QA 测试者（仍由 `tests/**`）。

---

## 4. 功能覆盖矩阵 / Coverage matrix

**Mirror** = 完整功能复现；**Summary** = 摘要而非完整；**Out-of-scope (v1)** = 第一版不做。

| # | Web Debug Console panel | 数据源 / Source | TUI v1 |
| --- | --- | --- | --- |
| 1 | Live Session pill / Run / Session badges | WS handshake + `debug_snapshot` | Mirror（顶栏 / TopBar）|
| 2 | Unified State Snapshot | WS `ServerMessage` 状态推送 | Mirror（左栏 / Left）|
| 3 | Duplex State | 同上 | Mirror |
| 4 | UserTurn State | 同上 | Mirror |
| 5 | Playback State | 同上 | Mirror |
| 6 | Safety State | 同上 | Mirror |
| 7 | Avatar Runtime（gaze / expression / gesture / face-card SVG）| WS 状态 | Summary（文本字段 mirror；SVG face-card → ASCII glyph placeholder）|
| 8 | Roadshow Panel（signal cards / source badge / ingest health）| `GET /api/dev/roadshow/latest` + WS | Mirror（中栏 / Center）|
| 9 | Roadshow latest / history pre | `GET /api/dev/roadshow/latest` + `GET /api/dev/roadshow/history` | Mirror（含显式 `cap=5` 标注）|
| 10 | Live Event Stream | WS event broadcast | Mirror（中栏 / Center 滚动 log）|
| 11 | Artifact Explorer（run / session selector + meta）| `GET /api/runs`, `GET /api/run-report` | Summary（v1：latest run + selected session meta；v2 完整 selector）|
| 12 | KPI Dashboard | `GET /api/run-report` → `kpis` | Summary（v1：核心数字；v2 引入 sparkline）|
| 13 | Raw Debug JSON | client aggregated WS snapshot | Mirror（底栏 / Bottom collapsible pre）|

---

## 5. 新增工程观测能力 / Engineering observability additions

| 类别 / Category | 指标 / Metric | 数据源 / Source | 备注 / Note |
| --- | --- | --- | --- |
| Endpoint latency | `/health` p50/p95/last | TUI 自测 timing | 5s poll；moving window N=60 |
|  | `/api/dev/roadshow/latest` p50/p95/last | 自测 | 10s poll |
|  | `/api/dev/roadshow/history` p50/p95/last | 自测 | 10s poll |
|  | `/api/runs`, `/api/run-report` last | 自测 | on-demand |
| WebSocket | RTT (ping↔pong) | client-side ts diff | WS heartbeat |
|  | `reconnect_count` (since TUI start) | TUI internal counter | 显式 connection events |
|  | `timeout_count` (last_message > N s) | TUI internal counter | N=30s default |
|  | `last_msg_age` | TUI internal timer | UI 实时刷新 |
| Tunnel reachability | TCP connect to `127.0.0.1:7777` (local) / `127.0.0.1:8891` (VPS) | TUI 自测 | 失败 → 红字告警 |
| Runtime port status | 8891 listening yes/no（仅 local target） | TCP probe | `--target local` only |
| Endpoint status histogram | HTTP code 分布（200 / 202 / 404 / 410 / 500） | TUI 自测累计 | 显示成功率 |
| Last N roadshow signals | `/history` 中 latest 5（cap=5 invariant）| endpoint pull | 与 Web 一致 |
| Provider latency placeholders | LLM / TTS / ASR / embedding / reranker | `/api/run-report` kpis + Doc 38 telemetry（GAP-11 落地前部分为 `n/a`）| **v1 仅占位 + last-seen ts**；缺值一律 `n/a`，**不假造** |
| Network path labels | Win11 / MacBook Pro / HIMO-KL-JOI / OPC | 启动参数 `--label <name>` | 多 host 切换标识 |
| Build / git baseline | `git rev-parse HEAD`（本地 process cwd） | 启动一次性 read | 顶栏静态字段 |

**全部为 read-only**；不依赖 `POST /api/dev/roadshow/signal` 或任何 mutation WS message。

---

## 6. 界面布局草案 / Layout draft (btop-style)

设计为 6 区域 grid，自适应终端尺寸（最小 100×32，推荐 140×40+）。

```
+---------------------------------------------------------------------------------------+
| HIMO Core Runtime TUI · v0.x · target=HIMO-KL-JOI@8891 · base=242cce4 · up 02:11:43   |  A. TopBar
| host=zato-kwio-01 · clock 2026-05-26 22:13:08 · session=ws_…a1b2 · run=run_20260526_… |
+----------------------------+------------------------------+---------------------------+
| B. State Machine           | C. Live Event Stream         | D. Latency / Health       |
| Duplex     [listening]     | 22:13:08  duplex:listening   | GET /health               |
| UserTurn   [idle]          | 22:13:07  userTurn:idle      |   p50  12ms  p95  31ms    |
| Playback   [stopped]       | 22:13:05  roadshow:apple..   |   last 11ms  ok 200       |
| Safety     [normal]        | 22:13:01  ws:debug_snapshot  | GET /roadshow/latest      |
|                            | 22:12:58  speech_started     |   p50  18ms  p95  44ms    |
| Avatar Runtime             | 22:12:55  llm:complete       |   last 17ms  ok 200       |
|   gaze        direct       | 22:12:50  tts:chunk          | GET /roadshow/history     |
|   expression  warm         | 22:12:48  duplex:speaking    |   p50  19ms  p95  48ms    |
|   gesture     idle         | 22:12:45  asr:partial        |   last 18ms  ok 200       |
|   mode        avatar_v1    | 22:12:42  user_turn:speaking | WS                        |
|                            | …(scroll)                    |   rtt    8ms last_msg 1s  |
+----------------------------+                              |   reconnects 0 timeout 0  |
| E. Roadshow Signals        |                              |                           |
| source     apple_bridge    +------------------------------+ Providers (placeholder)   |
| scenario   leaving_frame   | F. Logs / Warnings / Raw     |   LLM      last 422ms     |
| seq        5/5 (cap=5)     |   22:13:00 [info] ws connect |   TTS      last 318ms     |
| #1 approach_screen  202    |   22:12:30 [warn] history    |   ASR      last 192ms     |
| #2 long_silence     202    |     cap=5 — Round 1 entries  |   embed    n/a            |
| #3 fast_speech      202    |     not co-existed (Doc 49)  |   rerank   n/a            |
| #4 fragile_memory   202    |   22:11:55 [info] /health ok |                           |
| #5 leaving_frame    202    |   …(tail -F)                 | Status histogram          |
|                            | Raw debug_snapshot preview:  |   200×134  202×5          |
|                            |   {"type":"snapshot",        |   410×0    500×0          |
|                            |    "duplexState":"listening" |   404×0                   |
|                            |    …}                        |                           |
+----------------------------+------------------------------+---------------------------+
| G. Footer · [q] quit  [s] snapshot  [r] reconnect  [t] toggle target  [/] filter      |  G. Footer
+---------------------------------------------------------------------------------------+
```

**区域定义** / Zone definitions:

- **A (TopBar)**: service / target host:port / runtime baseline commit / process uptime / wall clock / live session / current run.
- **B (Left)**: State Machine（Duplex / UserTurn / Playback / Safety 四态）+ Avatar Runtime（gaze / expression / gesture / mode；不绘制 face-card SVG，只显文本字段）。
- **C (Center-top)**: Live Event Stream，逆时序滚动；可 `[/]` 过滤 substring。
- **D (Right)**: Endpoint Latency Health（p50 / p95 / last 三档 + status histogram）+ WebSocket RTT + Provider latency placeholder。
- **E (Center-mid)**: Roadshow Panel（latest signal + history last 5）；**显式标注 `cap=5`** 提示 ring buffer 行为（与 Doc 49 §3.7 non-claim 直接对应）。
- **F (Bottom)**: Logs / Warnings / Raw `debug_snapshot` preview（折叠 default，展开 `[v]`）。
- **G (Footer)**: hotkey 提示。**第一版无任何会产生 mutation 的 hotkey**。

---

## 7. 技术方案对比 / Tech stack comparison

| 方案 / Approach | 新依赖 / New deps | 体积 / Size | 维护活跃度 / Maintenance | 渲染能力 / Rendering | 学习曲线 / Curve | TS / ESM |
| --- | --- | --- | --- | --- | --- | --- |
| `blessed` + `blessed-contrib` | 2 包 + indirect | 中 ~3MB | chjj/blessed 主仓 8 年无活动；社区 fork `neo-blessed` 在维护；`blessed-contrib` 仍维护 | 强：grid / sparkline / gauge / log / line / table | 中 | `@types/blessed` 半完整 |
| `ink`（React for CLI） | 多（React + ink + hooks 生态）| 大 ~10MB | 高度活跃 | 中：组件化，需自绘 chart | 高 | 良好 |
| `terminal-kit` | 1 包 | 中 | 持续维护 | 强 | 中 | 类型自带 |
| **simple readline + ANSI escape**（裸 Node） | **0** | 0 | 永远活跃（Node 内置） | 自绘所有 widget | 高（自管 cursor / clear / resize） | 完美 |

### 7.1 推荐 / Recommendation

**Phase 1: simple readline + ANSI（zero new dependency）**
**Phase 4+: 视价值评估后，独立 DEC 引入 `blessed-contrib`**

理由 / Rationale:

1. **Owner 严格限制 #4 与 #5（不改 package.json / lockfile）+ 设计原则 "zero-dependency ANSI prototype first"**：Phase 1 不允许新增任何依赖。
2. **6 区域 ANSI 直绘 ~600–800 行 TS 即可跑通 mock**：可以快速验证布局正确性；如果 Owner 看完真实跑起来的布局后认为值得，再以独立 DEC 引入 `blessed-contrib`（grid + sparkline + line chart 收益较大）。
3. **`ink` 保留作为 v3+ 的可选路径**：如未来要把同一套 widget 复用到 Web Console 或 Unity overlay，React 组件模型更友好；v1 显然 over-engineering。
4. **`terminal-kit` 是次优方案**：TS 类型自带 + 单包简洁，但功能集与 `blessed-contrib` 重叠，社区生态略小。

Recommendation: **simple readline + ANSI (v1) → blessed-contrib (v2+, only after a dedicated DEC)**. Zero-dependency ANSI prototype first; any introduction of `blessed` / `blessed-contrib` / `ink` / `terminal-kit` requires a standalone DEC evaluating supply chain, maintenance activity, install size, and type quality.

---

## 8. 数据来源设计 / Data sources

### 8.1 现有可直接消费的 endpoint（**无需新增** / Existing, no new endpoint needed）

| Endpoint | Method | 现状 / Current | TUI 使用 / TUI consumption |
| --- | --- | --- | --- |
| `GET /health` | 200 `{ok:true,service:"joi-phase1-prototype"}` | 已生效 | TopBar health + latency probe |
| `GET /api/runs?limit=N` | 200 `{items:[…], latestRunId, latestRunIdWithSessions}` | 已生效 | TopBar run + Artifact summary |
| `GET /api/run-report?runId=&sessionId=` | 200 `{meta, selectedSessionId, replay, kpis}` | 已生效 | KPI summary + Replay tail |
| `GET /api/dev/roadshow/latest` | 200 `{ok:true,signal:<latest>}`；受 `JOI_ROADSHOW_INGEST_ENABLED` + origin gate | 已生效 | Roadshow E 区 latest |
| `GET /api/dev/roadshow/history` | 200 `{ok:true,signals:[…≤5]}`；同 gate；**ring buffer cap=5** | 已生效 | Roadshow E 区 history（显式 `cap=5`） |
| WS 连接（同 port 8891） | 双向 JSON | 已生效 | 状态实时（read-only） |
| WS `debug_snapshot` (client→server) | pull-only request；server 回 ServerMessage snapshot | 已生效 | `[s]` hotkey 一次性 pull |
| `GET /roadshow-simulator.js` | 200 application/javascript | 已生效 | **不消费** |
| `GET /artifacts/tts-audio/…` | 二进制 audio | 已生效 | **不消费 v1**（音频不在 TUI 范围） |

### 8.2 候选新 endpoint（**v1 不引入** / Candidate, NOT in v1）

| 候选 / Candidate | 用途 / Purpose | 阻塞条件 / Blocker |
| --- | --- | --- |
| `GET /api/dev/runtime/status` | 单点摘要：uptime / build commit / provider 状态 | 需 DEC + `src/**` 改动；v1 用 `/health` + WS snapshot 拼接 |
| `GET /api/dev/provider/latency` | LLM / TTS / ASR / embed / rerank 实时延迟 | Doc 38 GAP-11 telemetry 落地前没有数据；v1 占位 |
| `GET /api/dev/system/network-path` | 当前请求路径标识 | 与 Doc 39 14 readiness gates 关联；v1 用 `--label` 启动参 hardcode |

**v1 设计原则**: **零新 endpoint**。所有数据从既有 endpoint 拼接；缺失字段一律 `n/a`，**不假造**。

### 8.3 不消费的数据源 / Sources NOT consumed

- 不发 POST `/api/dev/roadshow/signal`（Owner 限制 #6）；
- 不发 WS `inject_text` / `set_mode` / `audio_chunk` / `barge_in`（隐含限制）；
- 不读任何 `process.env` 中的 secret（如 `OPENROUTER_API_KEY`）；
- 不连 camera / mic / AVFoundation / Vision / CoreML / HealthKit / Photos / ARKit / Xcode（TUI 在 Node 终端进程内本就不该接）。

---

## 9. 安全边界 / Security boundary (v1)

| 边界 / Boundary | v1 行为 / v1 behaviour |
| --- | --- |
| HTTP method | 仅 `GET`；任何 `POST` / `PUT` / `DELETE` / `PATCH` 在 TUI 实现中**物理不存在** code path |
| WS outbound | 仅 `debug_snapshot` pull（schema 由 zod 锁定）+ 默认 ping/pong；**禁止**发 `start_session` / `audio_chunk` / `set_mode` / 任何 inject |
| Token / API key | TUI 不读 `process.env.OPENROUTER_API_KEY` 等 secret；启动只读 `JOI_TUI_TARGET` / `JOI_TUI_LABEL` 等无 secret 变量；secret 错误处理时禁止 echo |
| SessionId / TurnId | 显示时**末尾 6 char 明文 + 前缀截断**（如 `ws_…a1b2`）；日志写入时同等 redacted；不写 plain UUID 到 stdout / log file |
| Host private key | 仅消费 `~/.ssh/id_*` by SSH（OS 层）；TUI 进程不直接读 key 文件 |
| Log file | 默认**不写盘**；`--log-file` 显式开启时仅写 redacted log；`.gitignore` 已有 `artifacts/` 与 `*.log` 模式 |
| Egress | TUI 只对 `--target` 指定 host 发请求；不发匿名 telemetry / 不上报；不联网 GitHub / npm |
| 多 target / Multi-target | `--target=local|vps|mac|opc` 启动时确定；不允许运行时改 target，否则需重启 |
| Read-only attestation | TUI 启动时打印 `READ-ONLY MODE v1 · no POST · no inject · no mutation`，并把这行写进首次 snapshot |

---

## 10. 实施分期 / Phasing

| Phase | 范围 / Scope | 触限制 / Limits touched | 需要 Owner 决策 / Owner decision needed |
| --- | --- | --- | --- |
| **Phase 0 — design only**（本备忘 / this memo） | No code, no file write outside `Docs/**` / manifest / changelog / WORKING_ON, no commit other than this archive | 0 | 本轮已落地 / Owner 是否批准 Doc 50 归档（owner 决策 N-1） |
| **Phase 1 — local mock TUI** | zero-dep ANSI prototype；不连 runtime；从内置 JSON fixture 渲染 6 区域 | 触 Owner 限制 #1 或 #3（任何代码落点都会触）| **必须 DEC**：选定代码落点（`src/tools/tui/` / `tui/` / `scripts/tui/`），并显式说明 zero new dep |
| **Phase 2 — read-only HTTP polling** | 接 `/health` / `/api/dev/roadshow/latest` / `/api/dev/roadshow/history` 真数据；间隔 5s / 10s | 同 Phase 1 落点；zero new dep | 同 Phase 1 DEC |
| **Phase 3 — WebSocket debug_snapshot** | 接 WS 状态实时；只发 `debug_snapshot` pull；不发任何 mutation | 同上；复用 runtime 既有 `ws` 包，无新依赖 | 同 Phase 1 DEC（确认 `ws` 复用） |
| **Phase 4 — latency / history / artifact explorer** | 完整 D 区 latency widget；E 区 history 显式标 `cap=5`；Artifact run / session selector；可选 sparkline | 同上；若引入 `blessed-contrib` 则新增 DEC | 独立 DEC（依赖评估） |
| **Phase 5 — optional controlled actions** | 受限 mutation：仅允许 `start_session` 或 `set_mode dev`，且必须二次确认 | **触 Owner 限制 #6 + #11 + 现有 frozen-path 边界 — 需单独 DEC + 可能 frozen-exception ledger** | 严格 DEC；**强烈建议 v1.0.0 之前不做 Phase 5** |

**推荐节奏 / Recommended cadence**: Phase 0（本备忘）→ Owner 决策代码落点 + Phase 1 DEC → Phase 1 prototype（mock + ANSI + read-only attestation）→ Owner 看效果 → Phase 2-3 接真 endpoint → Phase 4 视价值评估 `blessed-contrib` DEC。

---

## 11. 文件建议 / File suggestions (forward-looking, v1 不落地)

### 11.1 推荐代码落点（**与 Owner 限制冲突，需 DEC 解锁** / Conflicts with Owner limits, requires DEC）

```
（候选 1：src/tools/tui/，与 src/tools/ 下既有工具同级）
src/tools/tui/index.ts              -- 入口；CLI arg 解析；启动 ANSI render loop
src/tools/tui/render/topBar.ts      -- A 区
src/tools/tui/render/stateMachine.ts -- B 区
src/tools/tui/render/eventStream.ts -- C 区
src/tools/tui/render/latency.ts     -- D 区
src/tools/tui/render/roadshow.ts    -- E 区
src/tools/tui/render/footer.ts      -- G 区
src/tools/tui/data/httpPoll.ts      -- /health, /api/runs, /api/dev/roadshow/* 拉取
src/tools/tui/data/wsClient.ts      -- WS 只读 client；只发 debug_snapshot pull
src/tools/tui/data/latencyTracker.ts -- p50/p95 moving window + status histogram
src/tools/tui/types.ts              -- 内部类型（不与 src/types.ts 共享 ServerMessage 锁定边界）
```

**冲突 / Conflict**: `src/**` 在 Owner 严格限制 #1 内。`src/tools/` 是工具子目录（含 `principleRunner.ts` / `selfCheck.ts`）。**建议在 Phase 1 DEC 中明确**：`src/tools/tui/` 加入 src 的 tools 子目录扩展，归类为 dev-only utility，不在 frozen-path 范围内。

### 11.2 备选落点 / Alternative locations

```
（候选 2：仓内顶级 tui/ 新目录）
tui/index.ts

（候选 3：scripts/tui/ 子目录，与既有 scripts/joi-after-action-gate.sh 同级，但 scripts/ 历史只放 bash 脚本，引入 TS 需评估 tsconfig include）
scripts/tui/index.ts
```

候选 2 最干净，但需新建顶级目录。任何落点都需 Owner + DEC 决策；本备忘**不**决定。

### 11.3 文档落点 / Doc location

- 本备忘 `Docs/50_HIMO_Core_Runtime_TUI_Design_Memo_zh.md`：Operational · Design Memo · Non-frozen；入 `DOC_MANIFEST.json` operational_docs；与 Doc 47 同档。
- 后续 Phase 1+ 实施可能形成 Doc 50.1 实施细则 / DEC-?；不在本备忘范围。

### 11.4 依赖评估 / Dependency assessment

| 候选 / Candidate | 用于 / Phase | 必需性 / Necessity | 建议 / Recommendation |
| --- | --- | --- | --- |
| `blessed` / `blessed-contrib` | Phase 4+ | 中（手写 ANSI 也行，widget 自做工作量大）| **Phase 4 入场前单独 DEC**：评估 chjj/blessed 维护停滞 vs 社区 fork `neo-blessed`；install size；`@types/blessed` 类型完整度 |
| `ws` | Phase 3 | 高（与 runtime 同款 client） | **runtime 已依赖**，无新依赖；直接复用 |
| `chalk` / `picocolors` | Phase 1+ | 低（可用裸 ANSI） | **不引入**；裸 `\x1b[…m` 已足够 |
| `ink` / `react` | Phase 3+ 备选 | 低 | **不引入 v1.x**；保留 v2 评估 |
| `terminal-kit` | Phase 4 备选 | 低 | **不引入 v1.x** |

**v1 总依赖增量目标 / v1 total new-dep target**: **0 新包 / zero new packages**。

---

## 12. 风险与开放问题 / Risks & open questions

| 编号 / ID | 风险 / Risk | 影响 / Impact | 缓解 / Mitigation |
| --- | --- | --- | --- |
| R-A5-1 | **代码落点强约束矛盾 / Code-landing conflict**：任何代码（包括 Phase 1 prototype）都会触 Owner 限制 #1 / #3。零字节代码改动等于无法落地 prototype。 | 阻塞 Phase 1 启动 | Phase 0 完成后必须由 Owner 显式 DEC 解锁代码落点（`src/tools/tui/` / `tui/` / `scripts/tui/`） |
| R-A5-2 | **`blessed` 维护状态 / blessed maintenance**：chjj/blessed 8 年无活动；`blessed-contrib` 仍维护但依赖 blessed 主包；社区有 `neo-blessed` fork | 长期维护风险 | Phase 4 才考虑；DEC 中评估 fork 切换成本 |
| R-A5-3 | **不影响 runtime / No runtime impact**：TUI 独立进程，只 HTTP GET + WS pull。理论上零影响；高频 polling (<1s) 可能让 runtime CPU 多 1–2% | 低 | v1 polling 间隔 ≥5s；CPU < 0.5% target |
| R-A5-4 | **是否需要 DEC / DEC required**：Phase 0（本备忘）无需 DEC（纯 design memo）；Phase 1+ 任何代码落地都需要 DEC | 流程开销 | 接受；与 Joi 治理纪律一致 |
| R-A5-5 | **新增 endpoint / New endpoint**：v1 严格不新增；v2+ 如加 `/api/dev/runtime/status` 需 DEC + Doc 43 contract 复核 | 接口边界 | v1 路线已规避 |
| R-A5-6 | **与 Doc 48 / 49 一致 / Consistency with Doc 48 / 49**：TUI 必须显式 mirror Doc 49 §3.7 non-claim（ring buffer cap=5），不能让 audit 误以为 history 是累积 log | 治理一致性 | 已纳入 E 区 UI（`seq 5/5 (cap=5)`）和 F 区 logs 警告 |
| R-A5-7 | **provider latency 假数据风险 / Fake provider latency**：第五节列了 LLM / TTS / ASR / embed / rerank 占位；如果真值缺失却 UI 显示某数字，会误导 | UX / audit | v1 缺失字段一律 `n/a`，**不假造**；落地前 UI freeze |
| R-A5-8 | **SSH key / secret 误泄 / SSH key leak**：TUI 在 ssh tunnel 终端环境运行，stdout / log 一旦泄出 sessionId / API key 都是事故 | 安全 | 强制 redaction（第 9 节）；启动 attestation 行 |
| R-A5-9 | **多 target 切换混淆 / Multi-target confusion**：同时连 local + vps 容易看错状态 | UX | v1 单 target；多 target 留 v3+ |
| R-A5-10 | **Web Console 升级时 TUI 必须跟 / Web/TUI sync**：如 Web 加新 panel（如 GAP-11 telemetry surface），TUI 不同步会出现观测盲区 | 维护负担 | 本备忘显式声明 "TUI 滞后于 Web Console 是预期常态；mirror gap > 1 minor version 时由 docs/governance WP 触发同步" |

---

## 13. 推荐下一步 / Recommended next step（备忘内部小节 / memo internal section）

本备忘自身**不**开启 Phase 1。Owner-pending 决策 / Owner-pending decisions:

- **WP-A5-PHASE-1-DEC**（待 Owner 启动 / waiting）— 解锁代码落点 + 授权 Phase 1 prototype；范围严格 zero new dep + read-only。
- **(governance hygiene chore)** — home-agent 容器 `~/.ssh/config` 别名与 `id_ed25519` 双通道并存（详见 Doc 48 / 49 落地 checkpoint）；可单独以 chore/governance WP 修复，不阻塞主线。

After this memo lands, no Phase 1 prototype is auto-started. Owner must explicitly authorize Phase 1 with a dedicated DEC selecting the code landing location, restating zero-new-dependency, and re-asserting read-only.

---

## 14. Non-claims / 非主张

本备忘**不**主张、**不**授权 / This memo does NOT claim or authorise:

- 安装、构建或运行任何 TUI 代码 / installing, building, or running any TUI code;
- 修改 `src/**` / `public/**` / `tools/**` / `scripts/**` / `package.json` / lockfile / 任何 frozen 文档（Doc 01–11, Doc 17, Doc 24, Doc 26, …）/ modification of any of these paths or frozen docs;
- 新增 npm 依赖 / introduction of any new npm dependency;
- 新增 HTTP / WebSocket endpoint / introduction of any new endpoint;
- 修改 RoadshowSignal schema 或 WebSocket protocol / modification of RoadshowSignal schema or WebSocket protocol;
- 发送 roadshow signal、注入 text、触发 mutation / sending roadshow signals, injecting text, or triggering mutations;
- 连接 camera / mic / AVFoundation / Vision / CoreML / HealthKit / Photos / ARKit / Xcode 任何 Apple 私有 / 系统接口 / connection to any Apple sensor / system surface;
- 替代或修改 Web Debug Console（`public/debug.html`）/ replacing or modifying the Web Debug Console (`public/debug.html`);
- 触碰 HIMO-KL-JOI runtime、OPC container、untracked Walla WEM Manus report / touching the HIMO-KL-JOI runtime, OPC container, or the untracked Walla WEM Manus report;
- 直接编辑 Google Drive mirror（按 Owner 一贯规则：mirror 由 canonical repo refresh）/ direct edit of the Google Drive mirror (mirror refreshes from canonical repo);
- 法律合规判定（PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法等仍需 qualified counsel 审查）/ legal compliance review.

---

End of Doc 50.
