# Doc 45 — HIMO Core Runtime 全面工程审计报告
# Project Audit 2026-05-24 zh

| Field | Value |
| --- | --- |
| Document ID | Doc 45 |
| Status | Operational · Audit Report · Non-frozen · Post-baseline Review |
| Baseline | 0cc1194 |
| Date | 2026-05-24 |
| Language | Simplified Chinese |
| Scope | HIMO Core Runtime / Joi Prototype comprehensive engineering audit |
| Does NOT | authorize implementation; create DEC; modify runtime; enable telemetry; enable real-user data; enable Apple capture; enable training data |
| Source report | /home/agent/HIMO_Core_Runtime_Audit_AUDIT-01_0cc1194_2026-05-24.md |
| Archival authorization | Work Package AUDIT-01-ARCHIVE (option C) |
| Archival action | Verbatim archive of the AUDIT-01 source report (27 chapters + 9 Mermaid diagrams + §28 conclusion) into the canonical operational docs tree. Doc 01–44 bodies unchanged. DECISION_LOG unchanged. Runtime behavior unchanged. |

---

# HIMO Core Runtime 全面工程审计报告（AUDIT-01）

## 文档元数据

| 字段 | 值 |
| --- | --- |
| 报告类型 | Comprehensive Engineering Audit / Report Only |
| 工作包 | Work Package AUDIT-01 |
| 基线 | HEAD = origin/main = `0cc1194` |
| 最新 commit | `tools(tts): add Chinese emotional TTS shootout harness (GAP-07-A)` |
| 日期 | 2026-05-24（UTC+8） |
| 报告语言 | 中文为主，必要英文术语 / 路径 / 接口名 / 协议名保留英文 |
| 作者 | Cursor / Opus（HIMO Core Runtime 主工程执行者） |
| 授权范围 | 仅审计 / 不修改任何 `src/**` `public/**` `tests/**` `Docs/**` `scripts/**` `tools/**` `.cursor/rules/**` `Tasks/**` / 不 commit / 不 push / 不发 DEC / 不接真实 API / 不接真实多模态 |
| 工作树状态 | clean（5 项 owner-locked untracked，不在审计 scope） |
| 测试基线 | 54 test files / 1422 pass / 2 skipped；`npm run build` tsc 零错；`joi-after-action-gate.sh verify` ALL CHECKS PASSED |

---

## 0. Scope / Commands run / High-level verdict

### 0.1 Scope

- Comprehensive audit / report only
- 中文审计报告
- 不修改代码 / 不修改文档 / 不 commit / 不 push / 不创建分支 / 不发 DEC / 不执行 refactor / 不修复问题 / 不重排目录 / 不补代码注释
- 本轮“代码整理”指：整理代码结构、模块关系、实现状态、测试覆盖、技术债清单；不是实际改代码
- 阅读范围：根目录（`README.md` / `CHANGELOG.md` / `DECISION_LOG.md` / `package.json` / `tsconfig.json`）+ Docs（`00_SOURCE_OF_TRUTH.md` / `AI_HANDOFF.md` / `DOC_MANIFEST.json` / `01..05` / `07` / `10` / `11` / `17` / `24` / `26` / `27` / `28` / `34` / `37` / `38` / `39` / `40` / `41` / `42` / `43` / `44`）+ `.cursor/rules/*.mdc` 全 7 份 + `src/**` glob + spot read + `public/**` + `tools/**` + `scripts/**` + `tests/**` glob + spot read
- `Docs/Manus_Reports/**` 与 `Docs/External_References/**` 视为 advisory only

### 0.2 Commands run（全部 exit 0；无 audit finding）

| 命令 | 结果 |
| --- | --- |
| `git status --short` | 5 项 untracked（owner-locked，不在 scope） |
| `git rev-parse --short HEAD` | `0cc1194` |
| `git rev-parse --short origin/main` | `0cc1194`（同步） |
| `npm run build` | PASS（tsc 零错） |
| `npm run test:unit` | `Test Files 54 passed (54)` / `Tests 1422 passed | 2 skipped (1424)` / 19.86 s |
| `bash scripts/joi-after-action-gate.sh verify` | PASS（ALL CHECKS PASSED） |
| `node tools/apple-bridge/apple_bridge_emitter.mjs --help` | PASS（完整 usage / 5 scenario / DEC-062-063 引用） |
| `node tools/tts-shootout/shootout.mjs --help` | PASS（4 子命令 + secrets 说明） |
| `node tools/tts-shootout/shootout.mjs corpus list` | PASS（20 条 corpus，8 情感类） |
| `node tools/tts-shootout/shootout.mjs run --vendor openai --text-ids T01 --dry-run` | PASS（`ok=0 dry_run=1 auth_error=0 other=0`，写 manifest.json，无网络出站） |

### 0.3 High-level verdict

- 工程基线绿（54 个测试文件 / 1422 pass / 2 skipped；tsc 零错；gate 通过）
- 当前 ≠ Production，**勉强可** Demo，**仍不可** Pilot
- HIMO Core Runtime + Joi Prototype 已经从单文档+单 main loop 的高保真原型，演进为「双工状态机 + 多模型路由 + 多层记忆 + 安全梯度降级 + Layer 1 affect signal seam + Roadshow ingest bridge + Presence Console + 离线 TTS shootout harness」的可观测工程系统骨架；但所有真实多模态采集 / 真实 ASR / 真实情感中文 TTS vendor / 真实 Apple capture / Doc 27 §3.3 端到端 PPR 测量 / Doc 39 14 项 readiness gate 全部未启
- 当前最大体验风险仍是 **GAP-07（中文情感 TTS 供应商天花板）** — GAP-07-A 只交付了离线 shootout harness，未做真实 vendor 选型与 wiring；GAP-01 在 runtime 已无效
- 当前最大未来风险是 **Layer 1 / Layer 4 / Layer 5 仍未实现**（Doc 37 五层架构只跑通了 Layer 2 / Layer 3 seam），Apple Bridge 实机 emitter 与 OPC 4×4090 私有推理均未上线
- 治理层显著健康：DEC-050..073 顺序清晰、Doc 43 v0.1 → v0.2 governance record → DEC-063 implementation 三段式分离、`scripts/joi-after-action-gate.sh` + `scripts/gate/frozen-exceptions/**` 双轨守护、`docs-freeze` / `manus-collaboration-policy` / `dashboard-design-skill` / `bilingual-authoring` 等规则覆盖到位
- 协作者治理体系基本到位但**有 3 个缺口**：(a) 缺 `WORKING_ON.md` / 任务锁；(b) `Tasks/QUEUE/` 在本仓不存在但 owner 在指示中提及；(c) Win11 Codex / MacBook Pro Codex / MacBook Air Codex 角色没有写进任何 `.cursor/rules/*.mdc`，仅 Manus 有显式策略文件

---

```text
[Audit thinking · 起点视角]
- 设计意图：从 Joi Phase 1 高保真原型出发，进入 Phase 2 P0，准备路演
- 实测状态：runtime 骨架已完成，多层 seam 已切出；真实信号源全部 gated
- 张力：设计 memo 与代码量并行增长，治理跑得比代码紧
- 评估视角：以「路演可用 / 试点可用 / 产品可用」为三层标尺
[End]
```

---

## 1. 执行摘要

HIMO Core Runtime 已经不是 Phase 1 那种「会跑就行」的原型，而是一个**对边界约束极其敏感**的工程化系统：

- 唯一对外 runtime 通路仍是 WebSocket `ServerMessage` / `ClientMessage` 闭集，**v0.10 之后未扩**；
- `src/types.ts` / `src/providers/interfaces.ts` 永久冻结（gate 强制 `PERMANENT_FROZEN_PATHS`）；
- 所有 Layer 1 / Roadshow / Layer 1→Memory wiring 都先有 Design Memo（Doc 40/41/42/43）→ owner decision → DEC → frozen-exception ledger 才落地；
- 4 条 GAP（GAP-09 / GAP-10 / GAP-11 / GAP-08）都以「plumbing landed but Round-2A NOT passed、Doc 27 §3.3 NOT measured、14 项 readiness gate 全闭」的诚实姿态结尾。

但 Phase 2 P0 真正「用户能听到 / 感觉到」的瓶颈仍开着：

- **GAP-07 中文情感 TTS 天花板**：runtime 仍用 OpenRouter `gpt-4o-mini-tts` probe，5 路 voice/instructions 盲听结果「同样机械」；
- **GAP-03 EmotionAuthority 漏判愤怒**：契约级 bug，未修；
- **真实 Apple capture / 真实多模态**：全部 0 行，未来 DEC-068+ 才能开口；
- **Doc 27 §3.3 / Round-2A 从未跑过**：所有 PPR 数据停留在 Round 1。

一句话定位：**HIMO Core Runtime 现在是一个「被锁好门、装好仪表盘、但还没拉到电网的演示舱」。**

---

## 2. 当前基线与审计范围

| 项 | 值 |
| --- | --- |
| HEAD | `0cc1194` |
| origin/main | `0cc1194` |
| 工作树状态 | clean（5 项 untracked owner-locked，不在审计范围） |
| package.json version | `0.15.3` |
| Node | 22+（`@types/node ^22.13.11`） |
| TypeScript | `^5.8.2` |
| 运行依赖 | `ws ^8.18.3`, `zod ^3.24.2`（仅两项） |
| 测试 | Vitest `^4.1.2`，54 test files / 1422 pass / 2 skipped |
| Gate | `joi-after-action-gate.sh` + 35 项 `FROZEN_PATTERNS` |
| 当前 frozen-exception ledger（活跃） | `DEC-052 / DEC-060 / DEC-061 / DEC-072 / DEC-073`（5 条；`_archive/` 内 4 条已退役） |
| 最新 DEC | `DEC-073 — TTS throw cleanup in duplexOrchestrator failure path (GAP-02-C)` |
| Doc 28 GAP 状态 | RESOLVED: 05 / 08 / 09 / 10 / 11；PARTIAL: 01 / 02 / 06；OPEN: 03 / 04 / 07 |

---

## 3. 项目整体完成度判断

### 3.1 阶段定位

HIMO Core Runtime / Joi Prototype 当前阶段：**Phase 2 P0 实施中后期**。

- 已超出 Doc 24 §AC1..AC8 的最低 P0 范围（Real LLM、TTS probe、Unity contract 守恒、replay 通路）；
- 已**部分**实现 Doc 37 五层架构的 Layer 2 / Layer 3 seam（GAP-09 / GAP-10 / GAP-11 plumbing + DEC-061 Layer 1→Memory wiring）；
- 已**全新**实现 Doc 43 / DEC-062 / DEC-063 Roadshow ingest bridge（demo_simulator + apple_bridge HTTP 通路）；
- 已**全新**实现 Doc 44 Roadshow Runbook 的可视化外壳（DEC-064/065/066/070/071 Presence Console）；
- 已**全新**实现 GAP-02-B / GAP-02-C / GAP-06 三项 TTS 链路稳定性修复 + GAP-07-A 离线 shootout harness。

### 3.2 它是否仍是 prototype？

**仍是 prototype**，但是边界很硬的 prototype。区别于 v0.7 时代的「原型 = 可以乱改」，现在的「prototype」指的是：

- 协议层永久冻结；
- 任何 src/ 修改要 DEC + ledger + boundary test；
- 真实多模态 / 真实用户 telemetry / 训练数据**默认全部不存在**；
- 任何「看起来像 production」的字眼都被 DEC + Doc 39 显式拒绝。

### 3.3 哪些部分已经进入可验证工程系统

- DuplexOrchestrator（`src/orchestrator/duplexOrchestrator.ts`，1611 行，仍是 god class 嫌疑）+ ResponsePipeline + TurnController
- 双层状态机（行为 + 情绪）+ 两阶段 barge-in + recovery context
- StateAwareRouter + ProviderRegistry + RoutingEventEmitter（DEC-016 ~ DEC-020 实现链）
- MemoryManager + MemoryFirewall + MemoryUseModeResolver + MemoryTelemetry（GAP-08/09/10/11 全部 plumbing 完成）
- SyncClock + NetworkProbe + MetricsCollector
- Safety: GradientDeescalation + ManipulationDetector + warmRefusalTemplates + SafetyGuard
- Roadshow: RoadshowSignal contract + simulator + HTTP ingest bridge + Debug Console source UX
- Affect: AffectiveSignalSnapshot v1 synthetic/dev-only seam（DEC-059 + DEC-060 + DEC-061）
- Apple Bridge Minimal Emitter（`tools/apple-bridge/apple_bridge_emitter.mjs`）+ 5 scenarios
- TTS Shootout Harness（`tools/tts-shootout/`，4 vendor adapter + corpus + listener guide）
- Presence Console（mission-control header + 5-node runtime flow + face card + raw debug JSON + Joi State Narrative）

### 3.4 哪些部分仍只是 design memo / harness / simulator

- **Doc 37 Layer 1 真实信号采集** → memo only（Doc 40）
- **Doc 37 Layer 4 Expression Intent** → memo only（Doc 37 §4.4，未拆 Design Memo）
- **Doc 37 Layer 5 Joi Product Renderer**（Unity / 客户端真实集成）→ 仅 shared contract，无渲染端
- **RoadshowSignal → runtime wiring** → DEC-063 显式不接 `DuplexOrchestrator` / `MemoryManager`
- **Apple bridge 实机 emitter** → 仅 manual emitter 工具，无真实 camera / mic / face landmarks
- **GAP-07 中文情感 TTS vendor 选型** → 仅 GAP-07-A harness，无真实 vendor run
- **GAP-11 Rule B / Rule C evaluator** → 仅 seam，未实现
- **OPC 4×4090 私有推理** → 仅 owner 口头规划，仓内零代码 / 零脚本 / 零 DEC

### 3.5 Joi 应用层 vs HIMO Core Runtime 边界

清楚但**未在仓里完全画线**：

- HIMO Core Runtime = `src/orchestrator/**` + `src/memory/**` + `src/affect/**` + `src/routing/**` + `src/safety/**` + `src/emotion/**` + `src/duplex/**` + `src/timing/**` + `src/providers/**` + `src/contracts/**` + `src/types.ts` + `src/websocket/**`
- Joi 应用层 = `public/debug.html`（Presence Console）+ 未来的 Unity / 移动客户端
- 中间层 = `src/roadshow/**`（demo / dev-only signal layer，明确不进 runtime）

这条边界在 Doc 37 §3 和 DEC-062/063 非主张里都重复声明，但没有一个单独的 `Docs/45_Joi_Application_Boundary.md`。这是 Phase 3 之前可以维持隐式的状态。

### 3.6 当前 Roadshow demo 能力是否足够支撑演示？

**勉强可演示**，前提是：

1. 用 `MODE=pilot` + `LLM_PROVIDER=mock` 或 `LLM_PROVIDER=real`（需 OpenAI key）
2. `localStorage.JOI_ROADSHOW_PANEL_ENABLED="true"` 打开 Presence Console 第二屏 Roadshow Visual Board
3. `JOI_ROADSHOW_INGEST_ENABLED=true` 配合 SSH tunnel 让 MacBook 上的 `apple_bridge_emitter.mjs` 推 5 个场景
4. 接受「声音机械」作为已知限制（GAP-07）

**演不出来的事情**：

- 真实人脸 / 真实凝视 / 真实距离（全部 placeholder）
- 真实中文情感 TTS（机械）
- Doc 27 §3.3 跨 session 记忆复盘（runtime 通了但没测过）

### 3.7 距离 Demo / Pilot / Production 三层 readiness

详见 §18。一句话：

- **Demo Ready：是**（前提：接受 §3.6 已知限制）
- **Pilot Ready：否**（GAP-03 / GAP-07 / Doc 27 §3.3 Round-2A 未通过 / Doc 39 14 项 readiness gate 全闭）
- **Production Ready：否**（差距以年计；任何宣称都是误导）

---

## 4. 设计文档与实现对照矩阵

| 设计文档 | 主要实现文件 | 主要测试文件 | 当前状态 |
| --- | --- | --- | --- |
| Doc 03 State_Machine（双工状态机） | `src/duplex/stateMachine.ts` / `transitions.ts` / `interruptionManager.ts` | `tests/duplex/stateMachine.test.ts` / `interruptionManager.test.ts` | **Implemented** |
| Doc 04 Emotion_Authority | `src/emotion/emotionAuthority.ts` / `emotionGovernor.ts` / `emotionStateMachine.ts` / `emotionTransitions.ts` | `tests/emotion/emotionAuthority.test.ts` / `emotionGovernor.test.ts` / `emotionStateMachine.test.ts` / `productPrinciples.test.ts` | **Partially implemented**（GAP-03 anger 误判，OPEN） |
| Doc 05 Sync_Clock（5 层时间） | `src/timing/syncClock.ts` / `timingTypes.ts` / `networkProbe.ts` | `tests/timing/syncClock.test.ts` / `networkProbe.test.ts` | **Implemented**（GAP-02-B 修后 `first_audio_latency_ms` 可信） |
| Doc 11 Safety_Boundary（4 级风险） | `src/safety/gradientDeescalation.ts` / `manipulationDetector.ts` / `warmRefusalTemplates.ts` / `src/orchestrator/safetyGuard.ts` | `tests/safety/*` 5 套 | **Implemented**（GAP-03 间接影响 risk 升级） |
| Doc 10 Memory_Architecture | `src/memory/memoryManager.ts` / `memoryFirewall.ts` / `workingMemory.ts` / `episodicMemory.ts` / `profileMemory.ts` / `vectorSearch.ts` / `persistence/jsonlAdapter.ts` | `tests/memory/*` 8 套 | **Implemented**（GAP-08 hydrate 已 RESOLVED via Path A） |
| Doc 17 ModelRouter / ProviderRegistry | `src/routing/stateAwareRouter.ts` / `providerRegistry.ts` / `routingEventEmitter.ts` / `routingTypes.ts` / `inferTurnType.ts` | `tests/routing/*` 5 套 | **Implemented**（`memoryUseMode` 走 resolver；§16 freeze-candidate 7 条 checklist 未全勾） |
| Doc 24 Phase 2 P0 真实 Provider | `src/providers/realLlmProvider.ts` / `openRouterTtsProbeProvider.ts` / `providerFactory.ts` | `tests/providers/openRouterTtsProbeProvider.test.ts` / `providerFactory.test.ts` | **Partially implemented**（Real LLM ok；TTS 仍是 probe；ASR 仍 mock） |
| Doc 26 PPR Metrics 框架 | `src/metrics/metricsCollector.ts` + Doc 27 离线打分 | 无单一 PPR engine 模块 | **Partially implemented**（Round 1 ok；Round 2 / 3.3 未跑） |
| Doc 28 GAP 票（GAP-01..GAP-11） | 散落于以上文件 | 散落于以上 tests/ | 见 §5/§6 |
| Doc 33 GAP-08 Memory Hydrate（Path A） | `MemoryManager.create()` + `DuplexOrchestrator.createAsync()` + `*Memory.restore()` + `MEMORY_DIR` env | `tests/memory/memoryHydrate.test.ts` / `persistence.malformed.test.ts` / `tests/orchestrator/duplexOrchestratorHydrate.smoke.test.ts` | **Implemented**（RESOLVED 2026-05-16） |
| Doc 35 GAP-09 surfacing gate | `MemoryFirewall.surfacingCheck()` + `SurfacingContext` / `SurfacingVerdict` + `JOI_SURFACING_GATE_ENABLED` flag | `tests/memory/memoryFirewallSurfacing.test.ts` / `surfacingGateIntegration.test.ts` | **Implemented behind flag**（v1 启发式未标定，默认 off） |
| Doc 36 GAP-10 memoryUseMode dynamic wiring | `src/memory/memoryUseModeResolver.ts` + `MemoryManager.buildSurfacingContext()` per-record + orchestrator seam | `tests/memory/memoryUseModeResolver.test.ts` / `memoryUseModeIntegration.test.ts` / `tests/orchestrator/memoryUseModeWiring.test.ts` | **Implemented**（resolver landed；`RoutingContext.memoryUseMode` 仍硬编码 normal，待后续 ticket） |
| Doc 38 GAP-11 memory misuse runtime telemetry | `src/memory/memoryTelemetry.ts` + per-turn/session collector | `tests/memory/memoryTelemetry.test.ts` / `memoryTelemetryIntegration.test.ts` / `tests/orchestrator/memoryTelemetryBoundary.test.ts` | **Implemented**（in-process only；Rule B/C 仅 seam） |
| Doc 40 Layer 1 AffectiveSignalSnapshot | `src/affect/affectiveSignalSnapshot.ts` / `affectiveSignalSnapshotBuilder.ts` / `index.ts` | `tests/affect/*` 3 套 | **Implemented synthetic/dev-only**（DEC-059；真实多模态字段全部 placeholder readonly false） |
| Doc 41 Layer 1 → MemoryUseModeResolver | `MemoryUseModeSignalSnapshot.currentTextFragility / fragileTextAnchorsHit / safetyStateHint` + resolver | `tests/memory/memoryUseModeResolver.test.ts` 25 cases | **Implemented**（DEC-060） |
| Doc 42 Layer 1 → MemoryManager production wiring | `DuplexOrchestrator.buildLayer1HelperSnapshot()` + `JOI_LAYER1_PRODUCTION_WIRING_ENABLED` flag | `tests/orchestrator/memoryUseModeLayer1WiringIntegration.test.ts` | **Implemented behind flag**（DEC-061；默认 off） |
| Doc 43 RoadshowSignal + simulator + ingest | `src/roadshow/roadshowSignalTypes.ts` + `roadshowSignalValidator.ts` + `roadshowSignalIngester.ts` + `roadshowSignalIngester.testing.ts` + `roadshowHttpHandlers.ts` + `index.ts` + `public/roadshow-simulator.js` + `public/debug.html` Roadshow Section | `tests/roadshow/roadshowSignalContract.test.ts` / `roadshowSimulatorScenarios.test.ts` / `roadshowBoundary.test.ts` / `roadshowHttpIngest.test.ts` | **Implemented**（DEC-062 + DEC-063；不接 runtime） |
| Doc 44 Roadshow Demo Runbook + Apple Bridge Preflight | `tools/apple-bridge/apple_bridge_emitter.mjs` + `scenarios.json` + `README.md` + `public/debug.html` source UX + Presence Console（DEC-064/065/066/070/071） | `tests/ui/debugConsoleLayout.test.ts` | **Implemented operational tooling**（无 src/** runtime 改动） |
| GAP-02-A streamSpeak tracing | 仅测试 | `tests/orchestrator/streamSpeakCallCount.test.ts` | **Implemented**（baseline 1d43bbb 证实 GAP-02 REPRODUCED） |
| GAP-02-B 单 streamSpeak 修复 | `src/orchestrator/duplexOrchestrator.ts` streamSpeak hoist | 同上 + DEC-072 ledger | **Implemented**（DEC-072） |
| GAP-02-C TTS throw cleanup | 同上 outer try/catch + 9 步 finalize | 同上 + DEC-073 ledger | **Implemented**（DEC-073） |
| GAP-06 stage-direction sanitizer | `src/providers/stageDirectionSanitizer.ts` 接入 default streamSpeak path | `tests/providers/stageDirectionSanitizer.test.ts` | **Implemented**（commit 1d43bbb） |
| GAP-07 Chinese TTS vendor | `tools/tts-shootout/**`（offline harness only） | 无 unit test（CLI smoke ok） | **Harness only**（GAP-07-A；vendor 选型未做） |
| Presence Console + dashboard-design-skill | `public/debug.html` + `dashboard-design-skill.mdc` | `tests/ui/debugConsoleLayout.test.ts` 150+ 断言 | **Implemented**（DEC-064..071） |
| Manus Collaboration Policy | `.cursor/rules/manus-collaboration-policy.mdc` | 无（rule-only） | **Implemented**（gate enforced via docs-freeze + naming policy） |
| OPC 4×4090 private inference | — | — | **Unknown / not started**（仓内零证据） |

---

## 5. 已完成功能清单

### 5.1 已完成的核心 runtime 能力

- **双工编排**：`DuplexOrchestrator.createAsync` async factory + per-WebSocket 连接生命周期 + recovery context + silent presence；DEC-072 后单 streamSpeak / DEC-073 后 TTS throw 优雅 finalize
- **状态机**：行为态（listening / thinking / speaking / speaking_yielding / interrupted / recovering / silent_presence）+ 情绪态并行；两阶段 barge-in；allowed transitions 矩阵守护
- **EmotionAuthority + EmotionGovernor**：Fast/Slow 双路径 + cross-turn 主动治理 + 阻尼锁定 + 情感记忆低置信写入
- **MemoryManager**：Working/Episodic/Profile + JsonlPersistenceAdapter + MEMORY_DIR env + hydrate via `MemoryManager.create()`（Path A）+ 三层 `restore()` + working layer Q1.A skip + malformed JSONL 可观测
- **MemoryFirewall**：admission gate + surfacing gate（`surfacingCheck` per record）+ 5 个 reason 分支 + 三阈值 0.5（v1 hard-coded）
- **MemoryUseModeResolver**：纯函数 + 6 级决策优先级 + 12 锚词 fragile-text v1 + safetyStateHint OR-merge + explicit_refusal/safety_state_escalation 仅触发 firewalled
- **MemoryTelemetry**：in-process per-turn / per-session counters + Rule A v1 + memory_surfacing_observed / memory_misuse_evaluated schema `gap11-v1`
- **StateAwareRouter + ProviderRegistry**：primary/escalation/utility 三角色 + 路由惯性 + 12 reasonCode + 4 routing events + zod schema
- **Layer 1 AffectiveSignalSnapshot**：D0/D1/D2 synthetic/dev-only + capability flags 全 readonly false + dataClass/governanceMode 字段
- **SyncClock**：5 层时间 + 预算掩护事件 + cover action → Avatar localFeedback wire

### 5.2 已完成的安全 / 记忆 / telemetry 能力

- GradientDeescalation Mode A–D
- ManipulationDetector 四轴 + 跨 turn 累积风险
- warmRefusalTemplates 沉浸式拒绝
- safetyFallbackState ↔ Layer 1 safetyStateHint OR-merge（DEC-060 / DEC-061）
- memory_surfacing_verdict 事件被 `DuplexOrchestrator.emitEvent` 闭包过滤（DEC-054）—— 不进 envelope bus / WebSocket / Unity
- `memory_misuse_count` runtime emitter（GAP-11，DEC-056）

### 5.3 已完成的 Roadshow / Debug Console 能力

- RoadshowSignal v1 contract（8 closed enum + confidence + timestampMs + opaque sessionId/turnId + 29 FORBIDDEN_RAW_KEYS）
- demo_simulator 5 scenario preset + ring buffer ≤5 + CustomEvent + 首次加载 console.warn demo-only
- HTTP ingest bridge: POST /signal (8 KiB cap, default-deny non-local Origin, flag `JOI_ROADSHOW_INGEST_ENABLED` 默认 false) / GET /latest / GET /history
- Debug Console source `<select>`（demo_simulator default / apple_bridge polling 500 ms）
- Presence Console: mission-control hero + 5-node runtime flow（Listen→Understand→Decide→Speak→Remember）+ Roadshow Visual Board（9 signal card + conf-bar + history sparkline + scenario grouping + raw values collapsible）+ Face Card + Insight Card + Raw Debug JSON viewer
- Joi State Narrative banner + bilingual closed-set copy + `.joi-presence-dot` 呼吸圆点 + `prefers-reduced-motion` 兜底（DEC-070 + DEC-071）

### 5.4 已完成的 Apple Bridge tooling

- `tools/apple-bridge/apple_bridge_emitter.mjs`：preflight / send / burst / menu / help 5 个子命令
- `tools/apple-bridge/scenarios.json`：与 simulator preset 1:1 对齐
- `tools/apple-bridge/README.md`：SSH tunnel 操作清单
- DEC-063 默认 SSH tunnel → localhost Origin allowlist；远程 origin 403
- Doc 44 Roadshow Demo Runbook：硬件拓扑 / 网络拓扑 / 环境变量 / 30 分钟启动手册

### 5.5 已完成的 TTS 修复和 shootout tooling

- GAP-06 stageDirectionSanitizer 接入 default streamSpeak path
- GAP-02-A SpyingTtsProvider tracing test
- GAP-02-B 单 streamSpeak per turn（DEC-072 ledger，`src/orchestrator/` + 1 test 在 allowlist）
- GAP-02-C 外层 try/catch + 9 步 finalize：`finishTurn("failed")` + `speech_playback_state="error"` + `speaking_stopped(playback_error)` + `turn_finished(status="failed")` + 状态回 `listening, reason=error` + syncClock 清理（DEC-073 ledger，0 protocol change）
- GAP-07-A offline shootout harness：corpus（20 条 / 8 emotion categories）+ listener-guide.md（5 评分轴 0/3/5 锚点 + persona）+ shootout.mjs（zero-dep Node ESM CLI，secrets 来自 gitignored `.env.tts-shootout`，auth_error 不 crash，post-run substring redaction）+ 4 个 vendor adapter（openai / minimax / fish / volcengine v1 not_implemented but dry-run ok）
- `artifacts/tts-shootout/<vendor>/<run_id>/{metrics.jsonl, manifest.json, audio/*}` 输出结构

### 5.6 治理 / 工程纪律侧的「已完成」

- `joi-after-action-gate.sh` 双轨：verify（build/test/secrets/permanent frozen check）+ commit（无 `git add .` / 无 manual push）
- `scripts/gate/frozen-exceptions/**` ledger 制度 + `_archive/` 退役制度
- DECISION_LOG.md 73 条 DEC + 2 条 Governance Record（非 DEC）
- DOC_MANIFEST.json 登记 Doc 24..43；Doc 44 显式不入 manifest（runbook-only）
- 5 条 `.cursor/rules/*.mdc` 在 main：`joi-after-action-gate` / `docs-freeze-protection` / `bilingual-authoring` / `dashboard-design-skill` / `manus-collaboration-policy`（另 2 条 untracked）

---

## 6. 未完成功能清单

按「影响 Roadshow / 影响 Pilot / 长期优化」分组。

### 6.1 影响 Roadshow（路演前必备 / 当前已绕过）

- **GAP-07 中文情感 TTS 真实 vendor 选型与 wiring**：GAP-07-A 仅 harness；运行时仍 OpenRouter probe。**影响 caring_signal_score 上限**
- **真实 Apple capture**：tools/apple-bridge 仅 manual emitter；真实 MacBook Pro 接 camera/mic/face landmark 全未做
- **GAP-04 debug panel 音频回放**：runtime audioRoute 已上线（`src/websocket/audioRoute.ts` + GAP-04 inline tts audio）但 listener 体验仍不及「耳朵 + Mac」
- **`JOI_ROADSHOW_INGEST_TRUST_REMOTE`**：DEC-063 v1 不实施；远程 origin 一律 403；远程 demo 需 DEC-068+

### 6.2 影响 Pilot（试点前必备）

- **GAP-03 EmotionAuthority anger / hostility 分类**：契约级 bug，未修
- **Doc 27 §3.3 Round-2A**：runtime hydrate 已通；但**从未跑过** real LLM + memory fixture end-to-end PPR
- **真实 ASR**：仍 `mockAsrProvider.ts`；Doc 24 §3.3.4 列为 P0 扩展非阻断，但 Pilot 不可能没 ASR
- **真实多模态信号**：camera / gaze / posture / proximity / voice energy / silence 全部 simulator 注入
- **Layer 1 真实采集 / Doc 39 §15 14 项 readiness gate**：全闭
- **GAP-11 Rule B / Rule C evaluator**：仅 seam，未实现
- **GAP-09 / GAP-10 v1 启发式标定**：3 个阈值仍 hard-coded 0.5

### 6.3 长期优化

- **D2（Doc 34）DuplexOrchestrator god class 拆分**：1611 行，14+ 依赖，构造同步
- **D5 / D6（Doc 34）defaultRouter @deprecated / src/adapters/ 空目录清理**
- **D7（Doc 34）orchestrator / providers / websocket 覆盖度补强**
- **OPC 4×4090 私有推理 readiness**：见 §13
- **Unity / Product Renderer 产品化集成**：仅有 `src/contracts/sharedContractLayer.ts`，无渲染端代码
- **Doc 27 Round-2A official measurement protocol**：测量协议本身存在但未跑过
- **`RoutingContext.memoryUseMode` 不再硬编码 normal**：当前 routing/ 无消费方，可延后
- **`/api/dev/feature-flags` endpoint**：debug panel `#roadshowDec061Flag` 仍 placeholder

---

## 7. 技术债清单

### P0 — 阻塞路演 / 核心体验 / 安全边界

#### TD-P0-1 GAP-07 中文情感 TTS 供应商天花板

- 模块：`src/providers/openRouterTtsProbeProvider.ts` + 未来新 vendor adapter
- 证据：Doc 28 GAP-07；`tools/tts-shootout/listener-guide.md`；5 路盲听同样机械
- 当前影响：`caring_signal_score` 在 Doc 27 Round 1 被压在 2–3 分
- 是否阻塞 MacBook Pro 接入：否（接入用 Apple Bridge，与 TTS 解耦）
- 是否阻塞 Roadshow：**部分阻塞**（声音机械会被现场感知，但可演）
- 是否阻塞真实用户试点：**是**
- 是否需要 DEC：**是**（新 vendor adapter 接 `src/providers/**`，且替换 default）
- 是否触碰 frozen path：触碰 `src/providers/interfaces.ts` 概率低（接口已通用）；但 `src/orchestrator/**` 可能需要 instructions context wire 修改 → 需 frozen-exception ledger
- 推荐处理顺序：先跑 GAP-07-A harness 真实 vendor run（需 owner API keys）→ 选 1–2 名 → DEC-074 + ledger → 实施

#### TD-P0-2 GAP-03 EmotionAuthority anger / hostility 漏判

- 模块：`src/emotion/emotionAuthority.ts`
- 证据：Doc 28 GAP-03；Doc 27 §3.4 输入 `他就该倒霉` → `emotion_category=neutral`
- 当前影响：契约级 bug；下游 routing 不升级；session 情绪轨迹被污染；任何主动关怀策略读历史会偏
- 是否阻塞 Roadshow：否（strategy 层兜底）
- 是否阻塞真实用户试点：**是**（Doc 11 风险分级失效）
- 是否需要 DEC：**是**（frozen path `src/emotion/**`）
- 推荐处理顺序：先加 anger lexicon + fixture（3 句中文）→ DEC + ledger → 修

### P1 — 影响指标真实性 / 稳定性 / 长期演进

#### TD-P1-1 DuplexOrchestrator god class（1611 行）

- 模块：`src/orchestrator/duplexOrchestrator.ts`
- 证据：Doc 34 §4.2；14+ 依赖；构造同步；per-WebSocket 实例化
- 当前影响：单元测试覆盖入口浅；GAP-08 Path B 之所以不能直接做就是这个；任何新 wiring 都要写很长的 try/catch
- 是否需要 DEC：**是**（frozen path）
- 推荐顺序：Doc 34 §7-D2 的 3 步骤（OrchestratorBuilder / OrchestratorLifecycle / MemoryManager hoist），与下一次大变更（Layer 4 / 新 vendor）合并做

#### TD-P1-2 Doc 27 §3.3 Round-2A 未跑

- 模块：测试 + 测量协议
- 证据：Doc 28 GAP-09 / GAP-10 / GAP-11 RESOLVED 但 §3.3 Doc 27 NOT measured
- 当前影响：`memory_misuse_count` 全部是人工填写
- 是否需要 DEC：否（measurement run 不改 src/）
- 推荐顺序：GAP-07-A 选型 → 切到 real vendor → 跑 Round 2 包含 §3.3

#### TD-P1-3 Real ASR 缺失

- 模块：`src/providers/mockAsrProvider.ts` + 未来 ASR adapter
- 当前影响：Pilot 仍是文本注入；声音输入路径未跑过
- 是否需要 DEC：是（接 `src/providers/**` + 可能涉及 `src/audio/vad.ts`）
- 推荐顺序：与 GAP-07 vendor 选型一起评估（OpenAI Realtime / OpenAI Whisper / 私有 ASR）

#### TD-P1-4 GAP-09 / GAP-10 v1 启发式未标定

- 模块：`src/memory/memoryFirewall.ts`（3 阈值 0.5） + `src/memory/memoryUseModeResolver.ts`（12 锚词）
- 证据：Doc 35 §3.4 / §5.3；Doc 28 GAP-09 v1 known boundaries
- 当前影响：`JOI_SURFACING_GATE_ENABLED=true` 时会过滤掉**所有**召回（因为 `lastAccessedAt` 5 s revisit 总命中），所以仍默认 off
- 推荐顺序：GAP-11 telemetry 累积数据 → 标定（需要 Doc 27 Round-2A 数据）

#### TD-P1-5 `RoutingContext.memoryUseMode` 仍硬编码 `normal`

- 模块：`DuplexOrchestrator.buildRoutingContext`
- 证据：Doc 28 GAP-10 §v1 known boundary (e)
- 推荐顺序：等 `src/routing/**` 出现真实消费方再开 DEC

### P2 — 结构清理 / 注释 / 测试增强 / 工具链改进

- TD-P2-1：`src/routing/defaultRouter.ts` `@deprecated` 但未删（Doc 34 D5）
- TD-P2-2：`src/adapters/` 空目录（Doc 34 D6） — 若仍存在
- TD-P2-3：`tools/tts-shootout/` 无 unit test（仅 CLI smoke）；可考虑加 1 个 `tests/tools/tts-shootout/cli.test.ts` 锁 help / corpus list / dry-run 输出形状
- TD-P2-4：`tools/apple-bridge/apple_bridge_emitter.mjs` 无 smoke test；可考虑加 1 个 `--dry-run` 模式或 manual runbook test
- TD-P2-5：`CHANGELOG.md` 顶部 v0.15.3 entry 已存在，但 v0.16.x（v0.15.3 后的 DEC-059..073 系列）未滚版本号；`package.json` 仍 0.15.3
- TD-P2-6：Doc 34 §6.3 治理时间戳错位部分仍未全部清理（已修 D1-mini 同步部分）
- TD-P2-7：当前 1422 tests 中 2 skipped — 应记录为何 skipped（GAP-09 vector path + 历史 skip）

### P3 — 可延后优化

- TD-P3-1：Unity 渲染层真实集成
- TD-P3-2：分布式部署 / 多 region 拓扑
- TD-P3-3：`SqlitePersistenceAdapter` 接通
- TD-P3-4：真实 Embedding vectorSearch（当前 mock）
- TD-P3-5：debug panel 触屏 / iPad 优化（OQ-O14 桌面优先）
- TD-P3-6：mode select 升级为 segmented control（OQ-O13）
- TD-P3-7：emergency kill / pause（OQ-O12）

---

## 8. 测试债清单

### 8.1 覆盖现状

- 测试文件 54 个 / 1422 pass / 2 skipped
- 5 个目录覆盖：`tests/affect/`（3）/ `tests/avatar/`（2）/ `tests/duplex/`（2）/ `tests/emotion/`（4）/ `tests/infra/`（2）/ `tests/memory/`（10）/ `tests/orchestrator/`（7）/ `tests/providers/`（3）/ `tests/roadshow/`（4）/ `tests/routing/`（5）/ `tests/safety/`（4）/ `tests/scripts/`（2）/ `tests/timing/`（2）/ `tests/ui/`（1）/ `tests/websocket/`（1）
- 比例最高：`tests/memory/`（10 / 54 = 18.5%）
- 比例偏低：`tests/websocket/`（1）/ `tests/ui/`（1）/ `tests/providers/`（3）

### 8.2 覆盖核心路径

- 状态机转换矩阵（10×10）+ 双工 barge-in：**好**
- 情绪转换 + EmotionAuthority + Governor：**好**（但 GAP-03 fixture 缺）
- 安全 4 级 + manipulation 跨 turn：**好**
- Memory 5 层 + Firewall + surfacing gate + resolver + telemetry + hydrate + malformed JSONL：**很好**
- Routing 4 events + ProviderRegistry health + decision priority：**好**
- Affect v1 boundary（FORBIDDEN_RAW_CONTENT_KEYS + specified-consumer）：**好**
- Roadshow signal contract + simulator + HTTP ingest + boundary：**很好**（4 套测试 + 105 case HTTP ingest）
- Orchestrator hydrate smoke + memory wiring：**中**（god class，整体 happy path 偏少）
- StreamSpeak count + TTS throw cleanup：**好**
- Debug Console layout / IDs / visual primitives：**好**（150+ 断言）

### 8.3 只是 unit test 没有 real integration 的路径

- providerFactory `LLM_PROVIDER=real` / `TTS_PROVIDER=real` 分支：仅 mock-side coverage
- realLlmProvider：无 vitest 直接覆盖（需要真实 OpenAI key）
- openRouterTtsProbeProvider：33 个 unit test 但都是 mock 网络
- websocket/server.ts 的 5 个 HTTP route 整体（含 audio route）：仅 protocol.ts 单测
- audioRoute：有 1 套 `tests/websocket/audioRoute.test.ts`
- syncClock vs real timing under real provider：unit only

### 8.4 需要 official measurement 而不仅 tests passing 的场景

- Doc 27 §3.1..§3.5 PPR Round-2 / Round-2A
- GAP-07 vendor shootout 真实音频盲听
- GAP-09 / GAP-10 v1 启发式标定
- Apple Bridge MacBook ↔ VPS SSH tunnel 真实回路
- Presence Console 路演现场观众反馈（不是 Vitest 能覆盖的）

### 8.5 哪些测试 skipped，为什么

- `tests/orchestrator/streamSpeakCallCount.test.ts` Case 4：DEC-073 仍 skip（GAP-02-C 不在 Case 4 scope）
- `tests/memory/surfacingGateIntegration.test.ts` vector path：Phase-1 manager 默认未注册 `VectorSearchProvider`（Doc 28 GAP-09 v1 known boundary）

### 8.6 应该新增的测试

- E2E happy path：`start_session → text inject → emotion → routing → llm → tts → completion`（Doc 34 D7）
- GAP-03 fixture：3 句中文 anger，断言 `emotion_category` 非 neutral
- `tools/tts-shootout` CLI smoke（lock help / corpus list / dry-run 输出形状）
- `tools/apple-bridge` emitter smoke（preflight dry-run 不发 HTTP）
- Layer 1 `JOI_LAYER1_PRODUCTION_WIRING_ENABLED` 分支：当前仅 boundary test，缺 end-to-end memory retrieve 差分
- Presence Console state narrative 12 步短路优先级 fixture

### 8.7 测试数量增长但目标不清的风险

存在轻微迹象：

- `tests/roadshow/roadshowBoundary.test.ts` 持续追加 specified-consumer 例外（DEC-061 + DEC-063 + 未来 DEC）— 应在 Doc 45+ 写一份「specified-consumer pattern 治理 memo」
- `tests/orchestrator/` 7 套但 god class 覆盖仍偏入口；建议拆 orchestrator 时同步拆 test
- `tests/memory/` 10 套已经较臃肿；future 标定动作来临前应先做一次「覆盖审计」

### 8.8 `tools/tts-shootout` 与 apple-bridge 的测试位置

按 Owner 已锁定立场，`tools/**` 是 operational tooling，**不**要求进 main test suite。但建议：

- 把 `tools/tts-shootout/shootout.mjs --help`、`corpus list`、`run --dry-run` 三个最小可达路径作为 manual runbook test，记录在 `tools/tts-shootout/README.md` §"Smoke check"（不改 src/）
- Apple Bridge `apple_bridge_emitter.mjs help` / `preflight --dry-run` 同上

---

## 9. 代码结构地图

```text
[Audit thinking · 代码模块地图视角]
- 每个目录都对应一份 frozen 或 non-frozen 设计文档
- frozen 目录靠 ledger + boundary test + gate 三道闸守护
- non-frozen 目录（roadshow / affect / 部分 memory）仍靠 manifest + DEC + design memo
[End]
```

| 模块 | 负责 | 被谁调用 | 对外暴露 | 是否 frozen / sensitive | 当前主要风险 | 是否需双语注释增强 |
| --- | --- | --- | --- | --- | --- | --- |
| `src/affect/**` | Layer 1 AffectiveSignalSnapshot v1（synthetic/dev-only） | `src/orchestrator/duplexOrchestrator.ts`（specified-consumer 例外） | barrel re-export 21 个 type + 4 个 const | **non-frozen** 但 boundary test 守护 import closure | DEC-061 production wiring 默认 off；真实多模态 0 行 | **强需要双语**（dataClass / governanceMode / FORBIDDEN_RAW_CONTENT_KEYS） |
| `src/config/**` | Phase1 mode / contractManifest | `src/index.ts` + orchestrator | `resolvePhase1Mode` / `PHASE1_PRESETS` | non-frozen | 模式切换不显眼 | 中等 |
| `src/contracts/**` | sharedContractLayer + contractValidator | orchestrator avatar wiring | Unity-facing types | **frozen**（FROZEN_PATTERNS） | Unity 端无消费 | 强需双语（Unity boundary） |
| `src/duplex/**` | stateMachine + transitions + interruptionManager | orchestrator | `DuplexStateMachine` / `InterruptionManager` | **frozen** | 转换矩阵密度高 | 强需双语（合法转换白名单） |
| `src/emotion/**` | emotionAuthority + governor + state machine + transitions + types | orchestrator | EmotionAuthority / Governor | **frozen** | GAP-03 OPEN | 强需双语 |
| `src/memory/**` | working/episodic/profile + firewall + useModeResolver + telemetry + persistence/jsonl + persistence/sqlite(stub) + vectorSearch(mock) | orchestrator | `MemoryManager.create()` / hydrate / retrieveForLLM | **frozen** | GAP-09 v1 阈值 hard-coded；vector mock | 强需双语（Doc 10 / Doc 35 / Doc 36） |
| `src/orchestrator/**` | DuplexOrchestrator + ResponsePipeline + TurnController + SilentPresenceController + LocalStateExtractor + duplexPolicy + safetyGuard | server + tests | `DuplexOrchestrator` | **frozen** | 1611 行 god class；GAP-02-B/C ledger 活跃 | 强需双语（GAP-02 / DEC-061 / DEC-072 / DEC-073） |
| `src/providers/**` | LLM/ASR/TTS interfaces + mock + real + factory + openRouterTtsProbe + stageDirectionSanitizer | orchestrator | ProviderSet | **frozen**（`interfaces.ts` permanently） | GAP-07 vendor 选型未做 | 强需双语（provider failure 行为） |
| `src/roadshow/**` | RoadshowSignal types + validator + ingester + ingester.testing + httpHandlers + barrel | `tests/roadshow/**` + `src/websocket/server.ts`（DEC-063 specified-consumer） | barrel re-export + 3 HTTP handler | **non-frozen** 但 boundary test 守护 | DEC-063 仅 demo 通道；真实 Apple 还未接 | 强需双语（RoadshowSignal boundary） |
| `src/routing/**` | StateAwareRouter + ProviderRegistry + routingEventEmitter + routingTypes + routingEventSchemas + inferTurnType + defaultRouter(@deprecated) | orchestrator | 4 routing events | **frozen** | `memoryUseMode` 仍 normal | 中等（Doc 17 已清晰） |
| `src/safety/**` | gradientDeescalation + manipulationDetector + warmRefusalTemplates | orchestrator | `GradientDeescalation` 等 | **frozen** | GAP-03 导致 anger 不升级 | 强需双语（Doc 11 4 级 risk） |
| `src/session/**` | sessionManager + snapshotRecovery | orchestrator + websocket | SessionManager | non-frozen | 无显著风险 | 中等 |
| `src/timing/**` | SyncClock + networkProbe + 5 层 timing types | orchestrator | SyncClock | non-frozen | DEC-067 之类 timing event hook 未来可能加 | 强需双语（5 层时间） |
| `src/tools/**` | runPrincipleTests / regressionSuite / demoBeats / selfCheck / replaySession / reportKpis / weeklyReport / failureArchive / memoryDump / simulate30m / principleScenarios / principleRunner | npm script | CLI scripts | non-frozen | 大量 historical script | 弱（CLI 自描述） |
| `src/websocket/**` | server + protocol + audioRoute | `src/index.ts` | `startWebSocketServer` | **frozen** 概念上；server.ts 不在 `FROZEN_PATTERNS` 但被 DEC-063 specified-consumer exception 守护 | server.ts 持续 additive 增长 | 强需双语（HTTP / WS 边界） |
| `src/utils/**` | EventBus | 全树 | EventBus | non-frozen | dev mode assert | 中等 |
| `src/avatar/**` | animationMapper + runtime + lipSync(stub) | orchestrator | AvatarControlPacket | non-frozen | lipSync 仍 Phase 1 stub | 强需双语（avatar override 优先级） |
| `src/logging/**` | RunRecorder + logTypes | orchestrator + server | RunRecorder | non-frozen | I/O fail-soft | 中等 |
| `src/metrics/**` | MetricsCollector | orchestrator | turn metrics | non-frozen | 无显著风险 | 弱 |
| `src/audio/**` | vad | （无生产消费方，仅 stub） | VAD stub | non-frozen | 真实 ASR 接通前为 stub | 中等 |
| `src/types.ts` | 全局协议 + Unity-facing | 所有 | ServerMessage / ClientMessage / 等 | **permanently frozen** | 任何扩展 = 协议变更 | 必须强双语 |
| `public/debug.html` | Presence Console + Roadshow Visual Board + Runtime Flow + Face Card + Raw Debug JSON | 浏览器 | 完整 UI | non-frozen，UI 由 `dashboard-design-skill.mdc` 守护 | 单文件 ~1500 行；C4-* 系列连续修改 | 强需双语（IA / Layer 6 token） |
| `public/roadshow-simulator.js` | demo_simulator 5 scenario + ring buffer + CustomEvent | debug.html | `window.__joiRoadshowSimulator__` | non-frozen but boundary-test guarded | DEC-062 / Doc 43 v0.2 §7.A 锁定 | 强需双语 |
| `tools/apple-bridge/**` | manual emitter（preflight / send / burst / menu） | MacBook 操作员 | CLI | operational tooling | 无 src 改动；仍是 manual | 强需双语（demo-only 非主张） |
| `tools/tts-shootout/**` | 离线 vendor shootout harness + 4 adapter + corpus + listener guide | 操作员 / owner | CLI | operational tooling | secrets via gitignored `.env`；vendor selection 未做 | 强需双语（D0 / no real user data） |
| `scripts/joi-after-action-gate.sh` | verify + commit + snapshot 双轨 gate | 所有 AI / 协作者 | bash subcommands | 工程纪律核心 | FROZEN_PATTERNS 是静态列表，可能漏看 docs/27+ 的 freeze 状态 | 强需双语 |
| `scripts/gate/frozen-exceptions/**` | DEC ledger 文件 | gate verify | exact-path allowlist | 治理核心 | 退役流程依赖 owner | 强需双语 |
| `scripts/seed-memory.ts` + `scripts/preflight.sh` 等 | runbook / fixture | 操作员 | CLI | non-frozen | preflight 与 GAP-08 强相关 | 中等 |

---

## 10. 代码注释 / 双语标注规范建议

### 10.1 必须中英双语注释的地方

1. **protocol boundary**：`src/types.ts` 内每个 `ClientMessage` / `ServerMessage` discriminant、每个 `EnvelopeEventName` 字面量
2. **frozen interface**：`src/providers/interfaces.ts` 每个 streaming async generator method 的 cancellation 行为、`return()` 语义
3. **safety boundary**：`src/safety/warmRefusalTemplates.ts` / `gradientDeescalation.ts` 中 Mode A–D 切换条件
4. **data governance**：`src/affect/affectiveSignalSnapshot.ts` 的 dataClass / governanceMode / capabilities 三组 readonly false；`src/roadshow/roadshowSignalTypes.ts` 的 FORBIDDEN_RAW_KEYS
5. **memory firewall**：`src/memory/memoryFirewall.ts` 三阈值 + 5 个 reason 优先级 + 为何 `firewalled` 仅 safety-bounded
6. **user data / multimodal data boundary**：所有 `D0..D6` / `D2 internal-only runtime metadata` 字段
7. **provider failure behavior**：`src/providers/realLlmProvider.ts` 超时 / 401 / 4xx graceful retry；`openRouterTtsProbeProvider.ts` text-chunk fallback
8. **RoadshowSignal / Apple Bridge boundary**：`src/roadshow/index.ts` "Strictly internal-only" 段（已有）+ `tools/apple-bridge/README.md`
9. **frozen exception / DEC related code**：每个 `DEC-NNN` ledger 引用、frozen-exception 退役注释

### 10.2 可中文为主的地方

- runbook（`Docs/44`、`tools/*/README.md`）
- design memo（`Docs/3x` / `Docs/4x`）
- owner-facing docs（README）

### 10.3 可英文为主的地方

- code identifiers（不翻译）
- short inline implementation notes（"strip trailing slash" 这类）
- test names（已建立 BDD 英文风格）

### 10.4 不应过度注释

- obvious local variables
- 纯机械 JSON 取值
- 已通过 test name 自描述的 assertion

### 10.5 当前代码中最需要补双语注释的模块（不在本轮补）

1. `src/orchestrator/duplexOrchestrator.ts` 的 streamWithLlm + runAssistantTurn outer try/catch（GAP-02-B / GAP-02-C）— **当前是英文 + 中文混合，部分段未对齐**
2. `src/memory/memoryFirewall.ts` 的 surfacingCheck 5 reason 优先级
3. `src/memory/memoryUseModeResolver.ts` 的 6 级决策优先级
4. `src/providers/openRouterTtsProbeProvider.ts` 的 instructions context build + fallback inference
5. `src/roadshow/roadshowHttpHandlers.ts` POST handler 7 步顺序（OPTIONS → method → flag → Origin → CT → body cap → JSON → schema → push → 202）

---

## 11. 数据治理与安全边界审计

| 数据类 | 是否进入 repo / mirror | 是否进入 src 任何 in-process state | 当前是否允许 | 备注 |
| --- | --- | --- | --- | --- |
| **D0 synthetic fixture** | 是（`tests/fixtures/memory/doc27-s3-3-ex-partner.json` / `tools/tts-shootout/corpus.json` / scenarios.json / simulator preset） | 是 | **允许** | 全部 authored，no real user data |
| **D1 operational metadata** | 是（artifacts/ 通过 gitignore） | 是 | **允许** | RunRecorder / metrics |
| **D2 internal-only runtime metadata** | 部分（runtime 状态字段） | 是（GAP-11 telemetry collector + DEC-061 helper snapshot + DEC-063 apple_bridge 通路预留） | **允许（process-local only）** | 不写盘 / 不发盘 / 不 cross-border |
| **D3 user-provided content（chat 文本）** | 否（pilot 仅在 `MEMORY_DIR` 本地） | runtime in-memory 短期 | **存在但仅 in-process** | Doc 39 §15 限制；MEMORY_DIR 默认 artifacts/memory |
| **D4 biometric & multimodal raw**（audio/video/face/keypoint） | **否** | **否**（FORBIDDEN_RAW_KEYS pre-schema 拒收） | **禁止** | DEC-059 / DEC-062 / DEC-063 三道闸 |
| **D5 sensitive affective-relational**（药物 / 亲密 / 心理健康） | **否** | runtime in-memory firewall + memoryUseModeResolver | **限制**（默认通路；safety 触发 firewalled） | 见 GAP-10 决策优先级 |
| **D6 training dataset** | **否** | **否** | **禁止** | Doc 39 §15 显式不存在 |

### 11.1 GitHub / Google Drive mirror / artifacts 审计

- GitHub `origin/main` = canonical；Google Drive = mirror only（Doc 00 §"Google Drive Rule"）
- `artifacts/` 被 `.gitignore`；audio/memory/event 三类 jsonl 默认本地
- `.env` / `.env.tts-shootout` / `key.json` 全部 gitignored；`.env.example` 不含真实值
- 5 项 untracked owner-locked 文件：保持 untracked + 不被本审计 enumerate（防泄漏）

### 11.2 Apple Bridge / RoadshowSignal 低维 signal 边界

- RoadshowSignal 9 字段 + confidence + timestampMs，全部低维 categorical
- FORBIDDEN_RAW_KEYS 29 项闭集（DEC-059 15 + roadshow 扩展 14）
- POST `/api/dev/roadshow/signal` 三道闸：flag → Origin → CT → 8 KiB cap → schema → push
- Apple Bridge emitter 只发预设 scenario，**不**从真实传感器读数

### 11.3 TTS shootout corpus synthetic-only

- 20 条 corpus 全部 authored 中文短句
- 不含任何真实用户对话节选
- listener-guide 强调「听人耳为评分基准，不在 repo 中保留用户实采」

### 11.4 Manus reports advisory 边界

- `.cursor/rules/manus-collaboration-policy.mdc` 强制：默认仅写 `Docs/Manus_Reports/**`；commit message 限 `docs(manus): add|update`；报告顶部必须声明 6 条 advisory 状态
- Manus 报告**不**自动进入 DECISION_LOG / DOC_MANIFEST / canonical Doc

### 11.5 是否存在误导为 "production ready" / "legal compliance achieved" 的表述

**未发现明显违规**：

- DECISION_LOG.md 每条 DEC 都有 "non-claims" 段，明确写 "does not claim PIPL / DSL / CSL / Generative-AI Interim Measures compliance"
- Doc 39 §15 14 项 readiness gate 全闭，且每个 DEC 都 reaffirm "all 14 readiness gates remain closed"
- README.md §「当前定位」写明「高保真技术原型，不是生产系统」
- 仅 Doc 34 §0.1 errata 提到「治理层与代码层滞后」已通过 D1-mini commit 修复，但 v0.15.3 之后又开了一段距离

**轻微注意点**：CHANGELOG.md 顶部 v0.15.3 entry 是 2026-05-15；当前 HEAD 是 2026-05-23 的 commit `0cc1194`，期间 DEC-059..073 + DEC-062..073 全部 commit 完成但 CHANGELOG 未续。这不算 production ready 主张，但是治理 drift。

---

## 12. Roadshow readiness 审计

### 12.1 现在不接真实 MacBook Pro，demo 能展示什么

- Joi Presence Console（mission-control header + Joi State Narrative + 5-node runtime flow）
- 文本注入对话（mock 或 real LLM）+ 状态切换 + 双工 barge-in
- demo_simulator 驱动的 Roadshow Visual Board（5 scenario preset 切换）
- Strategy Snapshot + Memory verdict + emotion hypothesis + risk flag
- Face Card / Raw Debug JSON
- TTS（OpenRouter probe；声音机械）

### 12.2 接入 MacBook Pro Minimal Emitter 后能展示什么

- 上述全部 + `apple_bridge` 模式 500 ms 轮询 `/latest` + `/history`
- MacBook 端用 `apple_bridge_emitter.mjs` 在 ~1.3s 内推 5 个 scenario，VPS 端 Presence Console 实时显示
- 「Joi 感知到 owner 靠近屏幕 / 沉默 / 语速变快 / 记忆变脆弱 / 离开视野」的可视化叙事

但这都是**预设 scenario 注入**，不是 capture。

### 12.3 真实 camera / mic 前还缺什么

- Doc 39 §15 14 项 readiness gate（consent UI / 律师审查 / vendor review / cross-border / minor guardian / data residency …）
- 真实 Apple capture 进程（`tools/apple-bridge/` 当前只有 manual emitter）
- Vision / AVFoundation / CoreML SDK 接通 + 派生 low-dim signal 算法
- 全新 DEC（候选 DEC-068+）+ Layer 1 真实采集 design memo
- 隐私 / 安全审查

### 12.4 Debug Console 是否已足够路演

**是**，前提是 owner 接受：

- 没有真实人脸（用 abstract geometric SVG / Face Card placeholder）
- 没有真实声音情感
- 没有真实距离 / 凝视 / 姿态
- 文本对话可演，状态机可演，记忆 verdict 可演

### 12.5 TTS 当前是否仍是最大体验风险

**是**。GAP-07 是路演现场观众最容易「听出来」的限制。GAP-07-A harness 已具备，但 vendor 选型需要 owner API keys。

### 12.6 是否需要 Roadshow Rehearsal Script

**是**，建议尽快产出 `Docs/45_Roadshow_Rehearsal_Script.md`（Doc 44 已是 runbook，但 rehearsal 是「现场怎么说话 + 哪个场景对应哪句台词」的剧本）。

### 12.7 是否需要 fallback mode / recording plan

**是**：

- LLM provider failure → mock fallback（已有，Doc 24 AC4 已验证）
- TTS provider failure → text-chunk degrade（GAP-02-C 已让 TTS throw 不卡 turn）
- Apple Bridge tunnel down → 切回 `demo_simulator`（已支持）
- 整场录屏（建议 OBS / QuickTime）+ post-show artifact 包打包 → 备份策略

---

## 13. OPC 4×4090 readiness 审计

### 13.1 仓内证据

**零证据**：

- `src/` / `tests/` / `tools/` / `scripts/` / `Docs/01..44` 全部无 OPC / 4×4090 / vLLM / private deploy 字样
- 仅 Doc 44 §"3.3 直连 VPS 公网 IP" 隐含 VPS 当前为唯一 runtime 节点

### 13.2 是否应进入主线

**不应**。OPC 4×4090 是私有推理候选，但当前 Joi 的瓶颈是 **vendor 选型 / 真实多模态 / TTS 情感天花板**，不是推理算力。在解决 GAP-07 之前把 OPC 接入主线会拉低优先级。

### 13.3 当前它适合做什么

- 离线 Fish Audio v1 / MiniMax 私有部署 PoC（GAP-07 Round 1 候选）
- 离线 Whisper / Qwen-Audio / SenseVoice 私有 ASR PoC（替换 mock ASR）
- 离线 small model 评估（情感分类 / EmotionAuthority 兜底）
- 离线 TTS shootout 真实音频生成（不占 OpenAI 配额）

### 13.4 还需确认的 readiness（owner 自行核对，不在仓内）

- Docker GPU runtime + NVIDIA Container Toolkit 安装
- `nvidia-smi` 可用，4 张 4090 全识别
- nvitop / GPU monitoring 工具
- container persistence（模型缓存挂卷）
- VPN 内网访问（OPC ↔ VPS 安全通路）
- model cache / storage（按模型大小估容量）
- data residency（OPC 物理位置 / 法域影响）

### 13.5 与 GAP-07 Fish private deploy 的关系

GAP-07-A 的 Fish Audio adapter 已经实现 commercial API HTTP 路径。如果未来 OPC 部署 Fish S1 private，只需新 adapter（或参数切换 base URL），不影响 harness 结构。

### 13.6 与未来 ASR / TTS / Vision / small model 推理的关系

- ASR：Whisper / SenseVoice 私有部署 → 替换 `src/providers/mockAsrProvider.ts`
- TTS：Fish S1 / CosyVoice 私有部署 → 替换 OpenRouter probe
- Vision：未来 Apple capture → low-dim signal extractor 可在 OPC 上跑
- Small model：EmotionAuthority 升级 / Memory Firewall 标定 evaluator

但这些都需要 GAP-07 选型 + Doc 39 §15 14 项 gate 至少打开几项之后才能动。

---

## 14. 协作者与分支治理审计

```text
[Audit thinking · 治理覆盖度视角]
- Owner / Opus / Manus 三角色完整覆盖（rules + DECISION_LOG）
- Win11 / MacBook Pro / MacBook Air Codex 三角色：仓内零规则文件，仅 Doc 44 间接提及
- Google Drive mirror / Tasks/QUEUE 治理：散落于 Doc 00 / AI_HANDOFF
[End]
```

### 14.1 Owner / V

- 最终决策者 / DEC author / mirror sync 责任人
- 当前实践：每个 DEC 在 Lifecycle 段写明 "Authorized by the owner's `Work Package ...` stage"
- **健康**

### 14.2 Opus / Cursor

- 主工程执行者 / runtime / test / docs / rules
- 当前实践：受 `joi-after-action-gate` 强约束；每次 commit 必经 verify；frozen-path 需 ledger
- **健康**

### 14.3 Win11 Codex

- 当前**没有任何 `.cursor/rules/*.mdc` 文件涵盖**
- 实际任务：Windows 环境验证 / mirror 同步（`scripts/windows/joi-pull-and-mirror.ps1` / `joi-sync-and-mirror.ps1`）/ 本地工具测试 / 文档 / lightweight code review
- **缺口 1**：建议未来产出 `.cursor/rules/win11-codex-policy.mdc`（默认禁 frozen path / 默认禁 push main / 允许 docs(...) / scripts/windows/** / tools/**）

### 14.4 MacBook Pro Codex

- 当前**没有任何 `.cursor/rules/*.mdc` 文件涵盖**
- 实际任务：Apple Bridge emitter 实机测试 / SSH tunnel / Mac runbook
- **缺口 2**：建议未来产出 `.cursor/rules/macbook-pro-codex-policy.mdc`（明确不接 camera / mic / AVFoundation / Vision / CoreML 除非未来 owner DEC）

### 14.5 MacBook Air Codex

- 当前**没有任何 `.cursor/rules/*.mdc` 文件涵盖**
- 仓内**没有** `Tasks/QUEUE/` 目录（Owner 在本审计指令中假设其存在）
- **缺口 3**：要么建立 `Tasks/QUEUE/*.md` + 配套 `air-codex-policy.mdc`，要么明确「Air Codex 通过 chat 接任务」

### 14.6 Manus

- 当前**有完整 `.cursor/rules/manus-collaboration-policy.mdc`**（346 行）
- 默认仅写 `Docs/Manus_Reports/**`；commit message `docs(manus): ...`；报告顶部声明 6 条 advisory
- **健康**

### 14.7 Google Drive mirror

- Doc 00 §"Google Drive Rule"：mirror / backup only / 不允许直接编辑
- `Docs/DOC_MANIFEST.json` `source_policy.google_drive = "mirror_and_backup_only"`
- `scripts/windows/joi-pull-and-mirror.ps1` 自动化
- **健康**

### 14.8 GitHub main / branch / PR workflow

- main 是唯一工程主线
- 当前 commit 节奏：直接 push main（无 PR）— owner 是唯一 reviewer
- Air / Codex 分支：仓内尚无 `air/<date>-<task>` 或 `codex/<date>-<task>` 实际使用记录
- Opus / main commit：每条都有 commit hash + DEC 链路
- **轻微缺口**：建议在某条 owner-approved DEC 中显式声明分支命名 convention

### 14.9 Owner-locked untracked files

当前可见的 owner-locked untracked：

- `.cursor/rules/checkpoint-report-formatting.mdc`
- `.cursor/rules/conversation-language-policy.mdc`
- `Docs/Manus_Reports/Walla 情感模型（WEM）在 HIMO Core Runtime 中的技术实现蓝图.md`

（不本审计读取，仅按名字识别）

**判断**：

- 两份 `.cursor/rules/*.mdc` 若已经在生效（rule 引擎读取目录）则**应该尽快 commit**，否则会让规则隐式生效但不被 git 追溯
- Walla WEM Manus 报告若仍在内部 review 阶段，保持 untracked 合理；若已 finalize，应按 Manus policy `docs(manus): add Walla 情感模型...` commit
- 一律**不允许 worker 自行处理**（DEC-064 OQ-O16 / DEC-065 / DEC-066 已重复锁定）

### 14.10 是否需要 WORKING_ON.md / task queue

- Doc 34 §6.4 已识别「缺 in-progress 公告板 → 多 session 撞车」
- 当前仍**没有** `WORKING_ON.md`
- 建议：在不引入新治理负担的前提下，让 owner 在 chat 中明确每次 work package 的 ID（"Work Package C2-B" 这种）已经起到事实上的队列作用 — 但缺**单一 git-tracked 文件**

**结论**：

- 建议产出 `WORKING_ON.md`（最简版：owner 自维护，写入当前 work package + assignee + status）
- 评估 `Tasks/QUEUE/` 是否进 main：**Optional**。当前 owner-chat-driven 已能跑通；如果 MacBook Air Codex 真的远程异步取任务，则必要

---

## 15. 关键实现流程图与数据流图

```text
[Audit thinking · 流程图视角]
- 总览图先画「今天确实跑得通的真实路径」
- GAP-02-B / GAP-02-C / GAP-06 / Roadshow / Presence Console 分图分别证明边界
- Future / Not implemented 用 dashed 边 + classDef 标注
[End]
```

### 15.1 HIMO Core Runtime 总体架构图

```mermaid
flowchart LR
  Browser["Debug Console<br/>public/debug.html"]
  Apple["Apple Bridge Emitter<br/>tools/apple-bridge"]
  WS["WebSocket Server<br/>src/websocket/server.ts"]
  HTTP["HTTP Routes<br/>/ /health /api/runs<br/>/api/dev/roadshow/*"]
  Orch["DuplexOrchestrator<br/>src/orchestrator"]
  Pipe["ResponsePipeline<br/>+ TurnController"]
  Provs["ProviderSet<br/>LLM / TTS / ASR"]
  Mem["MemoryManager<br/>+ Firewall + Resolver"]
  Safe["Safety Stack"]
  Emo["EmotionAuthority"]
  Affect["Layer 1 AffectiveSignal<br/>synthetic/dev-only"]
  Routing["StateAwareRouter<br/>+ ProviderRegistry"]
  Road["Roadshow Ingester<br/>process-local"]
  Unity["Unity / Product Renderer<br/>(not implemented)"]:::future

  Browser <-->|WS envelope| WS
  Browser -->|GET /latest /history| HTTP
  Apple -->|POST /signal SSH| HTTP
  HTTP --> Road
  WS --> Orch
  Orch --> Pipe --> Provs
  Orch --> Mem
  Orch --> Safe
  Orch --> Emo
  Orch --> Affect
  Orch --> Routing
  Road -.demo-only.-> Browser
  Pipe -. ServerMessage .-> WS
  Orch -. Unity contract .-> Unity

  classDef future stroke-dasharray: 5 5
```

**节点解释**：

- WebSocket 是唯一对外 runtime 通路；HTTP 仅 dev/demo 路由（含 DEC-063 roadshow ingest 3 endpoint）
- DuplexOrchestrator 是核心枢纽（god class 嫌疑）；ResponsePipeline 负责 LLM + TTS 流水
- Memory / Safety / Emotion / Affect / Routing 5 个子系统独立模块，由 orchestrator 协调
- Roadshow Ingester 是**process-local 单例**，不进 orchestrator runtime；只供 Debug Console 拉
- Unity / Product Renderer 当前**未实现**，仅 shared contract 已定义

### 15.2 User turn 调用路径图

```mermaid
flowchart TD
  Inj["injectTextTurn or<br/>transcript_final"]
  RunT["runAssistantTurn"]
  StreamL["streamWithLlm<br/>for await (chunk)"]
  Acc["accumulate finalPayload<br/>(do NOT call streamSpeak inside loop)"]
  GuardA{"isActiveTurn?"}
  GuardB{"finalPayload exists?"}
  StreamS["responsePipeline<br/>.streamSpeak<br/>(SINGLE call, GAP-02-B)"]
  TtsChunk["tts_chunk events"]
  Finalize["finishTurn(completed)<br/>+ turn_finished(completed)"]
  MemW["MemoryManager.write*<br/>(consolidate)"]

  Inj --> RunT --> StreamL --> Acc --> GuardA
  GuardA -- yes --> GuardB
  GuardA -- no --> Finalize
  GuardB -- yes --> StreamS --> TtsChunk --> Finalize --> MemW
  GuardB -- no --> Finalize
```

**节点解释**：

- `injectTextTurn` / `transcript_final` 两条入口 — 都 `void runAssistantTurn(...)`
- `streamWithLlm` 内的 for-await 循环只**收集** finalPayload；**不**在 chunk 上调 streamSpeak（GAP-02-B 后行为）
- 单次 `streamSpeak` 在 loop 结束后调用，受两个守卫：turn 仍 active + finalPayload 存在
- happy path 结尾：`finishTurn("completed")` + `turn_finished` envelope + memory write

**GAP-02-B 前**：streamSpeak 在 for-await loop 内调用 N 次（每个 LLM chunk 一次，cumulative text）。
**GAP-02-B 后**：streamSpeak 最多 1 次 / turn。当前状态 = **implemented**（DEC-072）。

### 15.3 TTS 处理路径图

```mermaid
flowchart TD
  LLM["LLM final text<br/>(raw including *...*)"]
  Sanit["stageDirectionSanitizer<br/>(GAP-06)"]
  TtsIn["sanitized text<br/>(no *...* tokens)"]
  Probe["StreamingTTSProvider<br/>(MockTTS or OpenRouterTtsProbe)"]
  TtsChunk["tts_chunk events"]
  Memory["MemoryManager<br/>retains assistantText.raw"]
  Debug["Debug Console<br/>shows raw assistantText"]
  Unity["Unity / Renderer<br/>shows raw assistantText"]:::future

  LLM --> Sanit --> TtsIn --> Probe --> TtsChunk
  LLM --> Memory
  LLM --> Debug
  LLM -. Unity contract .-> Unity

  classDef future stroke-dasharray: 5 5
```

**节点解释**：

- LLM 原始 text 同时进入 sanitizer（喂 TTS）与 raw 留存（喂 Memory / Debug / Unity）
- sanitizer 仅剥离 `*...*` stage-direction tokens（GAP-06，commit 1d43bbb 已默认接入）
- TTS input 不含 `*...*`；assistantText.raw 在所有非 TTS 通路保留

### 15.4 TTS failure cleanup 图（GAP-02-C / DEC-073）

```mermaid
flowchart TD
  StreamS["streamSpeak throws"]
  Outer["outer try/catch<br/>(runAssistantTurn)"]
  IsAct{"isActiveTurn?"}
  Finish["sessions.finishTurn<br/>(turnId, 'failed')"]
  Play["speech_playback_state<br/>= 'error'"]
  Stop["speaking_stopped<br/>(reason='playback_error')"]
  TurnF["turn_finished<br/>(status='failed')"]
  Tx["transitionState<br/>('listening', reason='error')"]
  Clock["syncClock<br/>finalize/remove"]
  Ret["return; (no rethrow)"]

  StreamS --> Outer --> IsAct
  IsAct -- yes --> Finish --> Play --> Stop --> TurnF --> Tx --> Clock --> Ret
  IsAct -- no --> Ret
```

**节点解释**：

- GAP-02-A Case 3 baseline：TTS throw → unhandled rejection / state 卡在 speaking
- GAP-02-C 后：outer try/catch 在 9 步内回收：finishTurn → speech_playback_state → speaking_stopped → turn_finished → 状态回 listening → syncClock 清理
- **零协议改动**：复用既有 `TurnStatus="failed"` / `SpeechPlaybackState.state="error"` / `StopReason="playback_error"` / `DuplexReason="error"`

### 15.5 Memory / Safety 数据流图

```mermaid
flowchart TD
  Turn["user turn arrives"]
  CtxB["buildMemoryContext<br/>(orchestrator)"]
  Layer1["Layer 1 helper snapshot<br/>(DEC-061, flag-gated)"]:::flag
  Res["MemoryUseModeResolver<br/>(GAP-10)"]
  Retr["MemoryManager.retrieve<br/>3-layer"]
  Snap["pre-access lastAccessedAt snapshot"]
  Gate["MemoryFirewall.surfacingCheck<br/>(GAP-09, flag-gated)"]:::flag
  Verd["memory_surfacing_verdict<br/>(internal-only)"]
  Filter["DuplexOrchestrator.emitEvent<br/>filter (DEC-054)"]
  Tele["MemoryTelemetry<br/>memory_misuse_count (GAP-11)"]
  LLM["LLM prompt context"]
  Safety["safetyFallbackState<br/>OR-merge safetyStateHint"]

  Turn --> CtxB --> Layer1 --> Res
  CtxB --> Retr --> Snap --> Gate --> LLM
  Gate --> Verd --> Filter
  Filter -. dropped before envelope .-> X((discard))
  Gate --> Tele
  Safety --> Res
  Res --> Gate

  classDef flag stroke-dasharray: 4 2
```

**节点解释**：

- `JOI_LAYER1_PRODUCTION_WIRING_ENABLED` 与 `JOI_SURFACING_GATE_ENABLED` 两个 flag 控制虚线路径（默认 off）
- `memory_surfacing_verdict` 由 DEC-054 在 `DuplexOrchestrator.emitEvent` 闭包被丢弃，不进 envelope bus / WebSocket / Unity
- `safetyStateHint` 由 `safetyFallbackState` OR-merge 派生（DEC-061）

### 15.6 RoadshowSignal / Apple Bridge 数据流图

```mermaid
flowchart LR
  Sim["public/roadshow-simulator.js<br/>(demo_simulator)"]
  Apple["tools/apple-bridge<br/>(MacBook emitter)"]
  Tunnel["SSH tunnel<br/>localhost"]
  POST["POST /api/dev/roadshow/signal<br/>(8 KiB cap, Origin gate)"]
  Ing["RoadshowSignalIngester<br/>(process-local, ring buffer 5)"]
  GET["GET /latest /history<br/>(no flag req for GET in v1)"]
  Board["Debug Console<br/>Roadshow Visual Board"]
  Narr["Joi State Narrative"]
  RT["DuplexOrchestrator runtime"]:::deny

  Sim -->|CustomEvent| Board
  Apple --> Tunnel --> POST --> Ing
  Ing --> GET --> Board
  Board --> Narr
  Ing -.NOT wired.-> RT

  classDef deny stroke-dasharray: 6 3, stroke:#888
```

**节点解释**：

- `demo_simulator` 路径不走 HTTP — Browser-internal CustomEvent
- `apple_bridge` 路径走 HTTP POST → process-local ingester → Debug Console 轮询
- **强不变量**：ingester **不**进 `DuplexOrchestrator.runtimeContext` / `MemoryManager` / `MemoryFirewall` / `MemoryTelemetry` / `SurfacingContext` / `ServerMessage` / WebSocket envelope / Unity contract / TTS / ASR / vendor / training dataset / disk
- 不采集 raw audio / video / image / face；FORBIDDEN_RAW_KEYS 29 项闭集 pre-schema 拒收

### 15.7 Debug Console / Presence Console 信息层级图

```mermaid
flowchart TD
  L1["L1 · Mission Control Header<br/>+ Joi State Narrative<br/>(.presence-hero / .presence-narrative)"]
  L2["L2 · Runtime Flow<br/>5-node pipeline<br/>Listen → Understand → Decide → Speak → Remember"]
  L3["L3 · Roadshow Perception Board<br/>9 signal card + conf-bar + sparkline"]
  L4["L4 · Face Card + Avatar Runtime"]
  L5["L5 · Strategy / Memory Insight Cards"]
  L6["L6 · Raw Debug JSON<br/>collapsible <details>"]
  L7["L7 · Developer Zone<br/>Text Inject + KPI + Mode + Health"]
  L8["L8 · Event / Artifact Explorer<br/>collapsed by default"]

  L1 --> L2 --> L3 --> L4 --> L5 --> L6 --> L7 --> L8
```

**节点解释**：

- 遵循 `dashboard-design-skill.mdc` 八条 Presence-first 原则
- L1–L3 在 first fold；L6 / L7 / L8 默认折叠
- 视觉中心是「她在不在 / 她正在做什么」，不是 QPS / latency
- 实现：DEC-064 (layout shell) → DEC-065 (Roadshow Visual Board) → DEC-066 (Runtime Flow + Face Card + Raw Debug JSON wiring) → DEC-070 (Joi State Narrative language) → DEC-071 (visual emphasis pass)

### 15.8 TTS Vendor Shootout 数据流图

```mermaid
flowchart TD
  Corpus["corpus.json<br/>20 synthetic utterances"]
  Guide["listener-guide.md<br/>5 axes + 0/3/5 anchors"]
  CLI["shootout.mjs<br/>corpus list / run / report / compare"]
  Env[".env.tts-shootout<br/>(gitignored)"]
  Adapt["vendor adapters<br/>openai / minimax / fish / volcengine"]
  Vendor["Vendor HTTP / WS APIs"]:::extern
  Out["artifacts/tts-shootout/<br/>vendor/run_id/{metrics.jsonl, manifest.json, audio/}"]
  Listen["Human listener<br/>scoring CSV"]
  Decide["Owner decision<br/>(new DEC, future)"]
  Runtime["src/providers/**"]:::deny

  Corpus --> CLI
  Guide --> Listen
  CLI --> Adapt
  Env --> Adapt
  Adapt --> Vendor
  Vendor --> Out
  Out --> Listen --> Decide
  Decide -.no auto wiring.-> Runtime

  classDef extern stroke-dasharray: 3 3
  classDef deny stroke-dasharray: 6 3, stroke:#888
```

**节点解释**：

- GAP-07-A 是 offline harness：corpus + adapter + CLI + listener-guide，**不**修改 `src/providers/**`
- secrets via gitignored `.env.tts-shootout`；missing key → `status="auth_error"`（不 crash）
- post-run substring redaction over output；leak 则 abort
- 选型后由独立 DEC（候选 DEC-074）接入 runtime

### 15.9 协作者 / 分支治理流程图

```mermaid
flowchart TD
  Owner["Owner / V<br/>(final authority)"]
  Opus["Opus / Cursor<br/>runtime / test / docs / rules"]
  Win["Win11 Codex<br/>(no rule file yet)"]:::gap
  Mac["MacBook Pro Codex<br/>(no rule file yet)"]:::gap
  Air["MacBook Air Codex<br/>(no rule file yet)"]:::gap
  Manus["Manus<br/>(manus-collaboration-policy.mdc)"]
  Queue["Tasks/QUEUE/<br/>(does not exist yet)"]:::gap
  WO["WORKING_ON.md<br/>(does not exist yet)"]:::gap
  Main["GitHub main<br/>(canonical)"]
  Drive["Google Drive mirror"]
  Reports["Docs/Manus_Reports/**"]
  Rules[".cursor/rules/*.mdc"]
  Gate["scripts/joi-after-action-gate.sh"]

  Owner --> Main
  Opus --> Gate --> Main
  Win -.lightweight.-> Main
  Mac -.lightweight.-> Main
  Air -.via QUEUE.-> Main
  Manus --> Reports --> Main
  Main --> Drive
  Owner --> Rules
  Owner --> Queue
  Owner --> WO

  classDef gap stroke-dasharray: 5 5, stroke:#a00
```

**节点解释**：

- 红色虚线节点 = 当前**缺口**（rule file 缺 / QUEUE 缺 / WORKING_ON 缺）
- Owner 是唯一可以新增 rule / QUEUE / WORKING_ON 的角色
- Manus 是唯一通过 rule file 显式约束的非 owner 协作者
- Google Drive 是 mirror only，非编辑源

---

## 16. 版本演进时间线

| 时间 | DEC / GAP / commit | 解决 | 留下 | 不应被误读 |
| --- | --- | --- | --- | --- |
| 2026-05-10 | Doc 27 v0.1 Round 1 | 基线 PPR 测量；G1..G6 gap 发现 | §3.3 deferred；caring_signal 被天花板压制 | 「已达基线」≠「达标」 |
| 2026-05-10 | Doc 28 v0.1 + GAP-01..GAP-07 票 | GAP triage workflow | GAP-02 / GAP-03 / GAP-04 / GAP-06 / GAP-07 OPEN | 「登记 = 解决」 |
| 2026-05-13 | GAP-05 `1e03f59` + Doc 33 v0.1 | seed-memory harness | Scenario 3.3 仍因 GAP-08 阻塞 | 「harness ok = scenario passed」 |
| 2026-05-13 | DEC-052 | GAP-08 implementation deferred；Path A vs B owner-decide | 待 owner 选 Path | 「deferred = abandoned」 |
| 2026-05-15 | Doc 34 audit + D1-mini sync | 治理 drift 修复 + 10 项 D1..D10 技术债登记 | D2..D10 仍未修 | 「audit done = clean」 |
| 2026-05-16 | GAP-08 RESOLVED via Path A | MemoryManager.create + hydrate + restore + MEMORY_DIR + 14 new tests | Scenario 3.3 runtime 通了但 Round-2A 未跑 | 「Scenario 3.3 passed」 |
| 2026-05-17 | DEC-053 / DEC-054 / GAP-09 RESOLVED | surfacingCheck + flag + memory_surfacing_verdict filter | v1 阈值 hard-coded；flag=on 会过滤所有召回 | 「GAP-09 = scenario 3.3 passed」 |
| 2026-05-17 | DEC-055 / GAP-10 RESOLVED | MemoryUseModeResolver + per-record context + Doc 27 §3.3 fixture-like 主断言 | RoutingContext.memoryUseMode 仍硬编码；affect label 未接 | 「GAP-10 = official measurement」 |
| 2026-05-18 | DEC-056 / GAP-11 RESOLVED | memory_misuse_count in-process collector + memory_misuse_evaluated event | Rule B/C 仅 seam；no production telemetry | 「metric live = real-user collection」 |
| 2026-05-18 | DEC-057 / DEC-058 | DEC-053/054 退役 + Doc 39 manifest 登记 | 治理清理 | 「退役 = 永久禁止」 |
| 2026-05-18 | DEC-059 / Doc 40 | src/affect/ Layer 1 synthetic seam | 真实多模态 0 行；capability flags readonly false | 「Layer 1 done」 |
| 2026-05-18 | DEC-060 / Doc 41 | Layer 1 → resolver derived input additive | currentTextFragility / fragileTextAnchorsHit / safetyStateHint optional | 「real multimodal wired」 |
| 2026-05-19 | DEC-061 / Doc 42 | Layer 1 → MemoryManager production wiring behind flag | 默认 off；v1 仅 safetyStateHint merge | 「Layer 1 production live」 |
| 2026-05-19 | Doc 43 v0.1 → v0.2 governance record → DEC-062 → DEC-063 | RoadshowSignal contract + simulator + 3 HTTP endpoint + 8 KiB cap + Origin gate | apple_bridge process unimplemented | 「real Apple capture done」 |
| 2026-05-20 | DEC-064 / DEC-065 / DEC-066 | Presence Console mission-control shell + Roadshow Visual Board + Runtime Flow / Face Card / Raw Debug JSON wiring | UI only；no protocol change | 「production UI」 |
| 2026-05-21 | DEC-070 / DEC-071 | Joi State Narrative + visual emphasis pass | bilingual closed copy；reduced-motion safety | 「engineering dashboard」 |
| 2026-05-22 | tools/apple-bridge | Minimal RoadshowSignal emitter | manual only；no AVFoundation / Vision | 「Apple capture done」 |
| 2026-05-22 | .cursor/rules/dashboard-design-skill.mdc | Presence Console 设计契约 | UI 改动需经此 rule 自审 | 「rule-driven UI」 |
| 2026-05-22 | .cursor/rules/manus-collaboration-policy.mdc | Manus 协作边界锁定 | Manus reports advisory only | 「Manus 是 reviewer」 |
| 2026-05-23 | GAP-06 `1d43bbb` | stage-direction sanitizer default streamSpeak path | TTS input strip `*...*`；assistantText raw 保留 | 「TTS embodiment fully solved」 |
| 2026-05-23 | GAP-02-A `c62f7c5` | streamSpeak call count tracing test | baseline GAP-02 REPRODUCED | 「fix included」 |
| 2026-05-23 | DEC-072 / GAP-02-B `0b620c7` | 单 streamSpeak per turn | turnFinishedAt 不再 inflate；TTS bill not multiplied | 「audio quality fixed」 |
| 2026-05-23 | DEC-073 / GAP-02-C `26e03d0` | TTS throw cleanup outer catch + 9 步 finalize | 零协议改动 | 「TTS reliability = real vendor wired」 |
| 2026-05-23 | GAP-07-A `0cc1194`（当前 HEAD） | offline shootout harness + 4 adapter + corpus + listener guide | no vendor selection；no real vendor run；no runtime wiring | 「vendor 替换完成」 |

---

## 17. Feature Flag / 默认关闭能力审计

| Flag / env var | 默认 | 开启后影响 | production-ready? | dev-only? | 数据治理风险 |
| --- | --- | --- | --- | --- | --- |
| `MODE` | `pilot` | dev / pilot / demo 切换 phase1 preset | partial | no | 无 |
| `LLM_PROVIDER` | `mock` | `real` 走 OpenAI-compatible / OpenRouter；需 `OPENAI_API_KEY` | partial | no | D3 输入需注意 |
| `TTS_PROVIDER` | `mock` | `real` 走 OpenRouter TTS probe；需 `TTS_API_KEY` / `OPENROUTER_API_KEY` | no（GAP-07 天花板） | no | 无（不采集音频） |
| `ASR_PROVIDER` | `mock` | n/a（无 real 实现） | no | dev-only | 无 |
| `MEMORY_DIR` | `artifacts/memory` | 切换 JsonlPersistenceAdapter base 目录 | yes | no | D3 用户内容落盘位置 |
| `JOI_SURFACING_GATE_ENABLED` | `false` | `"true"` 启用 surfacingCheck；当前 v1 启发式会过滤所有召回 | no（v1 未标定） | yes | 无 |
| `JOI_LAYER1_PRODUCTION_WIRING_ENABLED` | `false` | `"true"` 启用 DEC-061 helper snapshot（仅 merge safetyStateHint） | no | yes | D2 internal-only runtime metadata |
| `JOI_ROADSHOW_INGEST_ENABLED` | `false` | `"true"` 打开 POST /signal；否则 403 | dev/demo only | yes | D2 internal-only / D0 synthetic |
| `JOI_ROADSHOW_INGEST_TRUST_REMOTE` | 不设 | DEC-063 v1 **不**实施；设了无效 | no | n/a | 未来涉及远程 origin → high risk |
| `JOI_FROZEN_EXCEPTION` | 不设 | 设为 `DEC-NNN_*` 启用对应 ledger | dev/gov only | yes | 治理风险（误设可放宽 frozen 边界） |
| `localStorage.JOI_ROADSHOW_PANEL_ENABLED` | `false` | `"true"` 显示 Roadshow Section + Visual Board | dev/demo only | yes | 无 |
| TTS shootout secrets | gitignored `.env.tts-shootout` | 提供 OPENROUTER_API_KEY / MINIMAX_API_KEY / MINIMAX_GROUP_ID / FISH_AUDIO_API_KEY / VOLCENGINE_APP_ID / VOLCENGINE_ACCESS_KEY | offline tool only | yes | 必须 owner 私有；harness 内置 redaction |
| `PORT` | `8891` | 切换 WebSocket / HTTP 端口 | yes | no | 无 |

**关键观察**：

- 所有「会改变 runtime 行为」的 flag 都默认 `false` 或 `mock`
- `JOI_ROADSHOW_INGEST_TRUST_REMOTE` 是**有意保留的占位**（DEC-063 v1 未实施，启用需新 DEC）
- `JOI_SURFACING_GATE_ENABLED` 在 v1 启发式标定前**不可在 production 启用**

---

## 18. Demo / Pilot / Production Ready 三层判断

### 18.1 Demo Ready

**判定：是**

已满足：

- Real LLM 通路 + Mock fallback + GAP-02-B/C 后 TTS 稳定不卡 turn
- Presence Console mission-control + 5-node runtime flow + Roadshow Visual Board + Joi State Narrative
- demo_simulator 5 scenario + Apple Bridge manual emitter
- GAP-06 sanitizer + 全部 test 绿
- Doc 44 Roadshow Runbook 已就位

未满足（已绕过）：

- 真实情感 TTS（接受 GAP-07 已知限制）
- 真实 camera / mic / face landmark（用 simulator / emitter 代替）

阻塞项：

- 若 owner 要求「声音不能机械」，则 GAP-07 阻塞
- 若 owner 要求「现场看得到真实人脸」，则 Apple capture 阻塞

最短补齐路径：

- 接受 GAP-07 为已知限制 + Apple Bridge 仅推 manual scenario → **当下即可演**
- 否则跑 GAP-07-A vendor shootout PoC → 1–2 周

### 18.2 Pilot Ready

**判定：否**

已满足：

- runtime 稳定（1422 tests pass / build 零错）
- Memory hydrate + Firewall + Resolver + Telemetry 4 层 plumbing
- Safety 4 级 + manipulation 检测
- Routing 3 角色 + 4 events + health
- 治理纪律（gate + ledger）

未满足：

- GAP-03 anger 漏判（契约级 bug）
- 真实 ASR
- 真实情感 TTS vendor
- Doc 27 §3.3 / Round-2A 从未跑过
- Layer 1 真实多模态（Doc 37 / Doc 39 §15 14 项全闭）
- consent UI / 用户同意管线 / 数据删除链路

阻塞项：

- Doc 39 §15 14 项 readiness gate（核心 4 项：律师审查 / vendor review / consent / data residency）
- GAP-07 vendor 选型
- GAP-03 fix

最短补齐路径（保守估计 8–12 周）：

1. GAP-07 vendor shootout PoC + 选型（~2 周）
2. GAP-03 fix + ledger（~3 天）
3. Real ASR adapter（~2 周）
4. Doc 27 Round-2A 跑全 5 场景（~1 周）
5. Doc 39 §15 14 项关闭至少 4 项（律师审查最慢）（~4–8 周）
6. consent UI + 用户数据删除路径（~2 周）

### 18.3 Production Ready

**判定：否（差距以年计）**

已满足：

- 工程纪律、协议冻结、boundary test、frozen-exception 制度
- 设计 memo 链路（Doc 37 五层）

未满足：

- 几乎全部 production 条件
- 真实多模态 / Apple capture（需 DEC-068+ + Doc 39 §15 至少 8 项 gate 关闭）
- 真实用户 telemetry（需独立 Data Governance memo）
- PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法律师审查
- Unity / 客户端产品化集成
- 多区域部署 / 灾备 / observability
- training pipeline（D6 仍不存在）
- legal entity / 备案 / 服务条款 / 隐私政策

阻塞项：太多，无法在单一 path 内解决。

最短补齐路径：超过本审计颗粒度。

---

## 19. 失败模式与回退路径审计

| 失败模式 | 当前是否有处理 | 用户 / owner 看到什么 | 是否 stuck | 需要新增 fallback / test / runbook |
| --- | --- | --- | --- | --- |
| LLM provider failure | 是（routing fallback escalation → primary，`routing_fallback` event） | 重试或回 mock fallback | 否 | 已有；可补 mock fallback 自动化 test |
| TTS provider failure | 是（GAP-02-C outer catch + 9 步 finalize） | `turn_finished(status="failed")` + 状态回 listening + 文本仍可见 | 否 | 已有；建议补「vendor 切换中」runbook |
| HTTP ingest failure | 是（POST 8 KiB cap / Origin gate / 403 / 415 / 413 / 405 / 错误信封） | Debug Console ingest status pill 显式 403 | 否 | 已有；建议补 fixture-based offline retry test |
| WebSocket disconnect | 是（snapshot / heartbeat / reconnect 字段 + recovery context） | 客户端重连；session snapshot 已写 | 否 | 已有 |
| Memory hydrate failure | 是（per-layer skipped / malformed JSONL 可观测） | `memory_hydrate_complete` / `_skipped` / `_failed` 内部事件 | 否 | 已有；建议补 corrupted-jsonl runbook |
| Malformed JSONL | 是（GAP-08 Risk 3 修：line 号 + sample + console.warn + `getLastMalformedCount`） | console.warn；无 silent skip | 否 | 已有 |
| Apple Bridge tunnel down | 是（debug panel `apple_bridge` 模式 polling 失败 → ingest status pill warn） | 「fetch failed / no ingest」显式 surface；可手动切回 `demo_simulator` | 否 | 建议补 Doc 44 §6 fallback subsection |
| TTS shootout missing secret | 是（`status="auth_error"` 不 crash；metrics.jsonl 记录） | CLI 输出 `auth_error=N`；不 push 任何请求 | 否 | 已有 |
| Debug Console unavailable | 不直接处理；浏览器端无 fallback | 看不到 Presence Console | 是（仅观测端） | 建议加「如果 debug.html 加载失败」静态提示页 |
| OPC GPU unavailable | n/a（仓内无 OPC 接入） | n/a | n/a | 未接入前不构成失败模式 |

---

## 20. 性能与成本审计

### 20.1 GAP-02 修复后 TTS 调用次数

- **可信**。GAP-02-A 5 个 case test pass；DEC-072 后单 streamSpeak / turn；DEC-073 后 throw 也不 leak
- 单 turn TTS 调用次数：1（或 0，若 LLM 输出为空）

### 20.2 first_audio_latency_ms 是否仍可信

- **可信**。Doc 28 GAP-02 修后 `turnFinishedAt` 不再被 cumulative streamSpeak inflate
- 仍需 GAP-07 选型后做 Round-2 official measurement 验证

### 20.3 turn_finished timestamp 是否仍可信

- **可信**。GAP-02-B / GAP-02-C 后 `turn_finished` 仅在 happy path 完成或 failure finalize 时各发一次

### 20.4 TTS shootout 是否能记录成本

- **部分**。`metrics.jsonl` 记录每条 utterance 的 `total_ms` / `audio_bytes` / `ttfa_ms`；但 **不**自动记录单价 / 总成本
- 建议：未来 vendor 选型后在 `manifest.json` 加 `pricing_note` 字段（不需要本轮做）

### 20.5 OpenAI / MiniMax / Fish / Volcengine 后续成本记录方式

- 当前 adapter 仅返回 status / latency / bytes；不查 vendor billing API
- 推荐：选型完成后在 vendor adapter 加可选 `pricingUsdPer1kChar` 字段，shootout `report` 子命令汇总输出

### 20.6 OPC 4×4090 对后续私有推理成本的意义

- 若 GAP-07 走 Fish S1 私有部署：**OpenAI / OpenRouter 调用成本→0**，OPC 电力 / 折旧成本上升
- 若走 OpenAI Realtime / GPT-4o-mini-tts：OPC 不参与，无成本影响
- 若走混合（OPC 跑 ASR + Fish S1，OpenAI 跑 LLM）：成本可观，但需评估首字延迟（OPC ↔ VPS 链路）

---

## 21. 真实用户数据红线 checklist

| 数据类 | 当前是否存在 | 当前是否允许 | 未来启用需 |
| --- | --- | --- | --- |
| 真实聊天文本 | 否（生产仍空；test fixture authored） | 仅 in-process runtime；不入 GitHub / Drive / artifacts 持久化 | 独立 Data Governance memo + DEC + consent UI + 律师审查 |
| 真实音频 | **否** | **禁止** | DEC-068+ + Doc 39 §15 4+ gate + 律师审查 + 备案 |
| 真实视频 | **否** | **禁止** | 同上 + 视频处理资质 |
| 人脸 / 眼神 / 姿态 / 距离 | **否**（仅 simulator preset） | **禁止** | 同上 + 生物识别合规审查 |
| 心理健康 / 药物 / 亲密关系（D5） | runtime in-memory firewall + resolver；不主动采集 | runtime 处理时允许；不入 telemetry / 持久化 | 独立 D5 memo + consent + 临床定位审查 |
| Telemetry（runtime metric） | 是（in-process collector，不写盘） | 仅 in-process；不外发 | Doc 39 §15 全 14 gate + 律师审查 |
| Training data（D6） | **否** | **禁止** | 独立 training memo + 法律实体 / 数据集来源 / 标注合规 |
| Cross-border data | **否**（VPS 当前 Malaysia Premium） | 不主动 cross-border | 跨境申报 + 数据出境评估 + PIPL / DSL 审查 |
| GitHub | 仅 D0 / D1 / 文本治理 artifact 入仓 | 默认 allow | 永久禁 D3/D4/D5/D6（除非显式 owner DEC） |
| Google Drive mirror | mirror only | 默认 allow（mirror canonical 副本） | 永久禁 mirror real-user data |
| artifacts/ | D1 + D2 + 部分 D0 fixture | gitignored | D3+ 入 artifacts 需 memo |

---

## 22. 下一阶段最短路径（从 0cc1194 → 可路演状态，3–7 步）

```text
[Audit thinking · 路演就绪视角]
- 当前已「勉强 Demo Ready」，目标提升到「自信 Demo Ready」
- 不引入 Pilot 级负担（不开真实多模态 / 不开真实 telemetry）
[End]
```

1. **接受 GAP-07 为已知限制 + 锁定 demo 剧本**
   - 目标：写 `Docs/45_Roadshow_Rehearsal_Script.md`（剧本 + 5 个 scenario 对应台词）
   - 需要代码：否
   - 需要 MacBook Pro：否
   - 需要 API Key：否
   - 需要 DEC：否（runbook 类）
   - 是否阻塞下一步：否（与第 2 步并行）

2. **GAP-07-A vendor shootout 真实跑**
   - 目标：跑 4 个 vendor × 20 corpus，人耳盲听 → 选 1–2 名
   - 需要代码：仅 `tools/tts-shootout/` 内 + `.env.tts-shootout`
   - 需要 MacBook Pro：否（VPS / 本机均可）
   - 需要 API Key：**是**（OpenRouter / MiniMax / Fish Audio / Volcengine）
   - 需要 DEC：否（offline harness）
   - 是否阻塞下一步：是（驱动第 3 步）

3. **GAP-03 EmotionAuthority anger fixture + fix**
   - 目标：加 3 句中文 anger fixture；fix 分类；EmotionAuthority 输出 anger / hostile / cold
   - 需要代码：是（`src/emotion/emotionAuthority.ts`，frozen → DEC + ledger）
   - 需要 MacBook Pro：否
   - 需要 API Key：否
   - 需要 DEC：**是**（候选 DEC-074）
   - 是否阻塞下一步：否（与第 4 步可并行）

4. **MacBook Pro Apple Bridge 实机回路 dry-run**
   - 目标：MacBook Pro 装 `tools/apple-bridge/`，SSH tunnel 到 VPS，手动跑 5 scenario
   - 需要代码：否（emitter 已实现）
   - 需要 MacBook Pro：**是**
   - 需要 API Key：否
   - 需要 DEC：否（Doc 44 已覆盖；`JOI_ROADSHOW_INGEST_ENABLED=true` 由 owner 启用 per session）
   - 是否阻塞下一步：是（路演现场必需）

5. **Doc 27 Round-2 4 个 in-session 场景 + Round-2A §3.3**
   - 目标：用第 2 步选型后的 vendor 重跑 Doc 27 §3.1/3.2/3.4/3.5 + §3.3 fixture-seeded
   - 需要代码：否
   - 需要 MacBook Pro：否
   - 需要 API Key：是
   - 需要 DEC：否（measurement run）
   - 是否阻塞下一步：是（数据驱动 GAP-09 / GAP-10 v1 标定与 GAP-11 sibling 选择）

6. **Roadshow Rehearsal 全链路彩排**
   - 目标：Win11 owner control + VPS Joi runtime + MacBook Apple Bridge + 5 scenario 现场切换 + Joi State Narrative 同步
   - 需要代码：否
   - 需要 MacBook Pro：是
   - 需要 API Key：是
   - 需要 DEC：否
   - 是否阻塞下一步：是（Demo Ready 验收）

7. **路演**

> 建议总用时：**第 1+2+3 步 1.5–2 周；第 4+5 步 1 周；第 6 步 2 天**。

---

## 23. 测试执行结果

| 命令 | 结果 |
| --- | --- |
| `git status --short` | 5 项 untracked owner-locked（不在审计 scope） |
| `git rev-parse --short HEAD` | `0cc1194` |
| `npm run build` | PASS（tsc 零错） |
| `npm run test:unit` | PASS（54 file / 1422 pass / 2 skipped / 19.86 s） |
| `bash scripts/joi-after-action-gate.sh verify` | PASS（ALL CHECKS PASSED） |
| `node tools/apple-bridge/apple_bridge_emitter.mjs --help` | PASS（完整 usage / 5 scenario / DEC-062-063 引用） |
| `node tools/tts-shootout/shootout.mjs --help` | PASS（4 子命令 + secrets 说明） |
| `node tools/tts-shootout/shootout.mjs corpus list` | PASS（20 条 corpus，8 情感类） |
| `node tools/tts-shootout/shootout.mjs run --vendor openai --text-ids T01 --dry-run` | PASS（`ok=0 dry_run=1`，写 manifest.json，无网络出站） |

**无 audit finding；无失败命令。**

---

## 24. 建议的下一阶段执行顺序

按 §22 的 7 步路径执行；其中：

- 第 1 步（剧本）可由 owner 在 chat 中口述 → Opus / MacBook Pro Codex 转写
- 第 2 步（vendor shootout）的 API key 必须 owner 私有保管；落到 `tools/tts-shootout/.env.tts-shootout`，**不**入仓
- 第 3 步（GAP-03）建议合并入与 GAP-07 vendor wiring 同一 work package（避免 frozen-exception 反复申请）

---

## 25. 需要 owner 决策的问题

1. **GAP-07 vendor 选型 PoC 是否启动？**（需 owner 提供 OpenRouter / MiniMax / Fish Audio / Volcengine API key 至少 2 家；harness 已就绪）
2. **GAP-03 EmotionAuthority fix 与 GAP-07 vendor wiring 是否合并 work package？**（共用一个 frozen-exception ledger，候选 DEC-074）
3. **是否产出 `Docs/45_Roadshow_Rehearsal_Script.md`？**（runbook 类，无 src 改动）
4. **是否需要 `WORKING_ON.md`（git-tracked，owner 维护）+ `Tasks/QUEUE/` 目录？**（治理工具，不动 runtime）
5. **Win11 Codex / MacBook Pro Codex / MacBook Air Codex 是否各产出 1 份 `.cursor/rules/*-codex-policy.mdc`？**（对齐 Manus policy 的形式，明确 allowed / denied path）
6. **当前 3 项 untracked owner-locked file（2 个 `.cursor/rules/*.mdc` + 1 个 Walla WEM Manus 报告）如何处理？**（commit / 继续 untracked / 移入 .gitignore）
7. **OPC 4×4090 是否进入下一阶段评估？**（若是 → 先做 docker GPU + nvidia-smi + 私有部署 PoC 的独立 work package）
8. **Doc 27 §3.3 Round-2A 何时跑？**（依赖 GAP-07 vendor 选型 + real LLM key + memory fixture，建议 GAP-07 完成后立刻执行）
9. **`RoutingContext.memoryUseMode` 仍硬编码 `"normal"` 是否在下一轮 frozen-exception 里一并清理？**（与 GAP-03 / GAP-07 wiring 合并）
10. **Doc 39 §15 14 项 readiness gate 是否启动第一项律师审查动作？**（不动 src/，但是 Pilot Ready 前置条件）
11. **CHANGELOG.md 是否在下一次治理 commit 时一次性补齐 v0.15.4..v0.16.x（涵盖 DEC-059..073 + GAP-02-A/B/C + GAP-06 + GAP-07-A + Roadshow 系列 + Presence Console 系列）？**（D1-mini 后又开了 4 周距离）

---

## 26. 附录：命令输出摘要

见 §0.2「Commands run」段。

---

## 27. 附录：文件 / 模块索引（按本审计实际读取的关键文件）

- 根目录：`README.md` / `CHANGELOG.md`（200 行） / `DECISION_LOG.md`（DEC-001..073 spot read） / `package.json` / `.env.example`
- Docs：`00_SOURCE_OF_TRUTH.md` / `AI_HANDOFF.md` / `DOC_MANIFEST.json` / Doc 01–05 / 07 / 10 / 11 / 17 / 24 / 26 / 27（80 行）/ 28（550+ 行）/ 34（350+ 行）/ 37 / 38 / 39 / 40 / 41 / 42 / 43 / 44（180 行）
- Rules：`.cursor/rules/joi-after-action-gate.mdc` / `docs-freeze-protection.mdc` / `bilingual-authoring.mdc` / `manus-collaboration-policy.mdc` / `dashboard-design-skill.mdc`（前 80 行）
- Src：`src/index.ts` / `src/orchestrator/duplexOrchestrator.ts`（120 + grep）/ `src/websocket/server.ts`（120 行）/ `src/affect/index.ts` / `src/roadshow/index.ts` / src/** glob（91 files）
- Tests：tests/** glob（54 files）
- Tools：`tools/apple-bridge/**` / `tools/tts-shootout/**`（CLI smoke + structure）
- Scripts：`scripts/joi-after-action-gate.sh`（FROZEN_PATTERNS 段） / `scripts/gate/frozen-exceptions/**`（含 `_archive/` 4 项）/ `scripts/windows/` / `scripts/seed-memory.ts`

---

## 28. 结论

**HIMO Core Runtime 是否已经完成？** 否。它已经从「高保真原型」演进为「协议级冻结 + 多层 seam 切出 + 工程纪律严密」的工程系统骨架，但真实多模态 / 真实 ASR / 真实情感中文 TTS / 真实 Apple capture / Doc 27 §3.3 端到端 PPR / Doc 39 14 项 readiness gate 全部未启。

**哪些未完成会阻塞 Roadshow？**

- GAP-07 中文情感 TTS vendor 选型（「声音机械」是路演现场最敏感的限制）
- MacBook Pro Apple Bridge 实机回路彩排
- Roadshow Rehearsal Script（剧本）

**哪些未完成会阻塞真实用户试点？**

- GAP-03 EmotionAuthority anger 漏判
- 真实 ASR
- 真实情感中文 TTS
- Doc 39 §15 14 项 readiness gate 至少 4–8 项需打开
- consent UI / 用户数据删除链路

**哪些未完成只是长期优化？**

- DuplexOrchestrator god class 拆分（Doc 34 D2）
- defaultRouter @deprecated 清理 / src/adapters/ 空目录（D5 / D6）
- OPC 4×4090 私有推理（未来 / 非阻塞）
- Unity / Product Renderer 产品化集成

**下一步最应该先做什么？** §22 第 1 步（写剧本）+ 第 2 步（GAP-07 真实 vendor shootout）并行。这两步**不需要触碰 src/ 任何 frozen path**，最快出结果。

**MacBook Pro 接入前必须完成什么？**

- Doc 44 Runbook 已经完整覆盖
- `JOI_ROADSHOW_INGEST_ENABLED=true` 由 owner 启用 per session
- SSH tunnel 设置（MacBook 端单次操作）
- 接受现阶段仅推 manual scenario、不接 camera / mic 的边界

**是否应该继续 GAP-07，还是回到 Apple Bridge 主线？**

**两条并行**。GAP-07-A harness 已就位，等 API key 就跑；同时 MacBook Pro Apple Bridge 实机彩排可独立推进。两件事路径不冲突，互不阻塞。

**当前是否可以称为 Demo Ready？** **是**（接受 GAP-07 / Apple capture 限制）。

**当前是否可以称为 Pilot Ready？** **否**（GAP-03 / GAP-07 / Real ASR / Doc 27 Round-2A / Doc 39 §15 全闭）。

**当前是否可以称为 Production Ready？** **否**（差距以年计；任何对外宣称都是误导）。

```text
[Audit thinking · 收束]
- 系统工程纪律是最大资产
- 真实信号 / 真实声音 / 真实用户是最大缺口
- 下一阶段的关键是「扩大信号源」而不是「加新模块」
- 哲学：先把演示舱通电（GAP-07 + Apple Bridge），再考虑乘客（Pilot）
[End]
```

---

## 文档结尾元数据

- 报告产出位置：`/home/agent/HIMO_Core_Runtime_Audit_AUDIT-01_0cc1194_2026-05-24.md`（仓库外，不污染 `Joi_Prototype` 工作树）
- 报告产出方式：仅文件写入，不 commit、不 push、不进入 `Docs/**`、不进入 `Docs/DOC_MANIFEST.json`
- 后续归档建议（owner 决定）：
  - 选项 A：移入 `Docs/Manus_Reports/HIMO_Core_Runtime_Audit_AUDIT-01_zh.md`（但本审计不是 Manus 输出；不建议）
  - 选项 B：移入 `Docs/External_References/`（advisory only；需 owner 显式授权）
  - 选项 C：作为新 `Docs/45_Project_Audit_2026-05-24_zh.md` 入主线（需 Doc 34 改 errata 链接 + DOC_MANIFEST 登记 + CHANGELOG 条目；非本审计 scope）
  - 选项 D：保留仓库外，不入仓（最小入侵）
- 本报告**不是**法律意见 / **不**构成 production readiness 主张 / **不**构成对 PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法的合规结论
