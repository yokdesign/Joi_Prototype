# Doc 34 — Joi_Prototype 全面审计报告（2026-05-15）

---

## 0. 文档状态 / Document Status

| 字段 | 值 |
| --- | --- |
| 版本 | v0.1 — 初稿 |
| 状态 | Operational · Audit Report · Read-only · Non-frozen |
| 日期 | 2026-05-15 |
| 作者 | Claude 4.7 Opus（Anthropic）by request of project owner |
| 审计范围 | `src/` 代码、`tests/` 测试、`Docs/01–33` 文档体系、根目录治理文件（README / CHANGELOG / DECISION_LOG / DOC_MANIFEST）、git 工作历史、GAP 票据状态 |
| 审计基准 | HEAD = `877cf93`（2026-05-13 Doc 33 v0.3 提交后） |
| 审计目标 | 摸清当前真实状态 vs 文档声明状态、识别技术债、给出清理路线图 |
| 不修改 | 任何 `src/`、`tests/`、frozen Docs/01–22；本报告仅诊断与建议 |
| 后续动作 | 由 owner 决定是否采纳 §9 路线图、是否登记新 GAP 票（GAP-09 等） |

本报告**遵循 Doc 00 SOURCE_OF_TRUTH 的"修改前先读 6 份文件"约束**：审计前已通读 README、CHANGELOG、DECISION_LOG、Doc 00、Doc/AI_HANDOFF、Doc/DOC_MANIFEST。

---

## 0.1 Errata / Baseline Correction（2026-05-16 增补）

本报告产生的几个时间点需要明确，避免读者误读"审计结论覆盖了所有当前状态"：

| 事件 | Commit / 时点 | 含义 |
| --- | --- | --- |
| **审计 reading baseline** | `877cf93`（Doc 33 v0.3 提交后，2026-05-13） | 本报告读取的代码、测试、Doc 范围以此 commit 为准 |
| **审计本身被提交** | `08adf83`（Doc 34 v0.1 提交，2026-05-15） | 本报告（v0.1）入库的 commit |
| **审计提交时已存在但未被审计读到的** remote commits | `aa565d1` / `ca5f13a` / `0be95a6` / `5505f5b` / `6fbe0de` 等 8 个 Manus governance commits | 这些 commits 在 audit reading baseline (`877cf93`) **之后**、Doc 34 commit (`08adf83`) **之前**由其他 session push，路径全部在 `Docs/HIMO_*` / `Docs/Article_*`（治理 / 法律 / 期权文档）。**本审计未读到这些文件**，但因为它们不触 `src/` / `tests/` / Doc 01–33 / 治理基线，**不影响本审计的代码层、测试层、技术债层结论** |
| **本审计之后的 governance sync** | D1-mini commit（CHANGELOG / DECISION_LOG / package.json / AI_HANDOFF / DOC_MANIFEST / FINAL_AUDIT_REPORT 同步） | 本审计 §6.3 / §7-D1 识别的 governance drift，由 D1-mini commit 修复；本 errata 与该 commit 一同入库 |

**结论：** 本报告的代码 / 架构 / 测试 / 技术债结论**截至 audit reading baseline `877cf93`**。Manus governance commits 的内容（HIMO Core Runtime 期权 / 股权 / 法律治理报告）**未被本审计涵盖**，需要由 owner 或专门的法律/治理审计单独处理，**不在 Doc 34 范围内**。

§7 的技术债清单 D1–D10 在 D1-mini commit 之后，D1 的 §6.3 `package.json` / CHANGELOG / DECISION_LOG / DOC_MANIFEST / AI_HANDOFF / FINAL_AUDIT_REPORT 6 项治理同步**已修复**（由 D1-mini governance sync commit 完成）。D2–D10 状态未变。

**§10 致 Owner 的 7 个 ask 中，已收到决策的：**

- **Q1**（D1 启动）：Owner 同意 D1-mini scope，本 errata 即对应该 commit
- **Q3**（GAP-08 实施授权）：Owner 决定 D1-mini 完成后实施，优先 Path A
- **Q4**（vendor PoC）：MiniMax + Fish Audio 必备，Azure / Volcengine 为可选项，ElevenLabs 仅作多语言参照

**仍未决策的 Q2 / Q5 / Q6 / Q7** 由 Owner 后续决定。

---

## 1. 摘要 / Executive Summary

**一句话结论：** Joi_Prototype 在工程基线上是健康的（562/562 tests pass、build 零错、git 历史可读），但**治理层与代码层之间存在 5 周以上的滞后**——`package.json` version、CHANGELOG、DECISION_LOG、FINAL_AUDIT_REPORT、DOC_MANIFEST 全部停留在 v0.14.4 / v0.7.0 / 4 月初状态，而真实代码已经走到 v0.15.x + Phase 2 P0 + 8 个 GAP 票的世界。技术债的核心不是"代码烂"，是"代码跑得比治理快，治理跟不上"。

**三个最严重的债，按影响排序：**

1. **GAP-08（Memory hydrate 缺失）** — runtime 持久化彻底不通。pilot 启动后 `MemoryManager.adapter === null`，`scripts/seed-memory.ts` 写的 JSONL 永不被读回。Doc 27 Scenario 3.3 因此**双重阻塞**（已识别于 `2e480ef` Doc 33 设计 memo，未实施）
2. **GAP-07（中文 TTS 情感天花板）** — `gpt-4o-mini-tts` 在中文输入上情感扁平，是 Phase 2 P0 caring_signal_score 的真实瓶颈。Doc 27 Round 1 的 PPR 测量被 supplier 限制压住，这条债不解决再多次测量也突不破天花板
3. **治理文档全面滞后** — `package.json` v0.14.4 / CHANGELOG v0.15.2（不一致）/ DECISION_LOG 末号 DEC-049（2026-04-07，5 周空白）/ FINAL_AUDIT_REPORT 主张 v0.7.0 + 54 文件 + Mock-only（实际 v0.15.x + 79 文件 + 真实 provider）。任何新加入项目的 AI 或人按照 Doc 00 要求"读 6 份文件"得到的是**过期世界观**

**审计结论的诚实边界：**

- 本审计**未运行 `npm run regression` / `npm run test:principles` 的端到端测试**——成本和执行风险较高，依赖纯静态文件读取 + 已 commit 的 test result。
- 本审计**未读 Doc/01–25 全部正文**——只读了 metadata（status、role、size、最近修改时间）和被 git log / Doc 28 / Doc 33 引用的关键章节。完整阅读 25 个 frozen 文档不是合理的单 session 工作。
- 本审计**没做 npm 依赖漏洞扫描**——没跑 `npm audit`。如果 owner 关心供应链安全，需要单独一轮工作。

---

## 2. 构建与测试现状

| 指标 | 当前值 | 来源 | 状态 |
| --- | --- | --- | --- |
| `npm run build` | tsc 零错 | `joi-after-action-gate.sh verify`（HEAD `877cf93`） | ✅ |
| `npm run test:unit` (Vitest) | 562/562 pass | 同上 | ✅ |
| Test 文件数 | 34 个 `.test.ts` | `tests/` 目录扫描 | — |
| Test 总行数 | 6,453 行 | `find tests -name "*.ts" \| xargs wc -l` | — |
| Source 总行数 | 14,940 行（79 个 `.ts` 文件） | `find src -name "*.ts" \| xargs wc -l` | — |
| Test:Source ratio | 0.43（测试行数 / 源代码行数） | 计算 | 偏低但可接受 |
| `npm run regression` | **本审计未运行** | — | ⚠️ 需 owner 决定 |
| `npm run test:principles` | **本审计未运行** | — | ⚠️ 需 owner 决定 |
| `npm audit` | **本审计未运行** | — | ⚠️ 供应链安全空白 |

`562 tests pass` 是真实的——上次 GAP-05/GAP-08 票据 commit（`d6c13de`）和 Doc 33 v0.3 commit（`877cf93`）都通过了 gate verify，gate verify 跑的是 `npm run build && npm run test:unit`。但**端到端层（regression / principles）和供应链层（npm audit）已经多周未在 gate 中验证**——gate verify 不包含这两步。

---

## 3. 源码现状 / Source Code Inventory

### 3.1 模块体量（按目录）

| 目录 | 行数 | 说明 |
| --- | --- | --- |
| `src/tools/` | 2,663 | principleScenarios / demoBeats / selfCheck / 等开发工具 |
| `src/orchestrator/` | 2,472 | **`duplexOrchestrator.ts` 单文件 1,335 行** —— 最大的 god-class 嫌疑文件 |
| `src/memory/` | 1,553 | working / episodic / profile / firewall / persistence |
| `src/providers/` | 1,522 | mock + real LLM/ASR/TTS 接口 |
| `src/routing/` | 1,193 | StateAwareRouter / ProviderRegistry |
| `src/emotion/` | 874 | EmotionAuthority + 相关 |
| `src/safety/` | 722 | warmRefusal / gradientDeescalation / manipulationDetector |
| `src/websocket/` | 580 | server + protocol（pilot 入口） |
| `src/session/` | 558 | sessionManager / snapshotRecovery |
| `src/timing/` | 506 | sync clock |
| `src/logging/` | 329 | event recorder |
| `src/duplex/` | 328 | stateMachine / interruptionManager / transitions |
| `src/contracts/` | 255 | sharedContractLayer / contractValidator |
| `src/avatar/` | 238 | presentation 层 |
| `src/config/` | 226 | phase1 / contractManifest |
| `src/audio/` | 117 | vad |
| `src/metrics/` | 96 | metricsCollector |
| `src/utils/` | 56 | events |
| **`src/adapters/`** | **0** | **空目录！** —— 见 §7 债 |

### 3.2 顶部 5 个最大文件

| 文件 | 行数 | 风险 |
| --- | --- | --- |
| `src/orchestrator/duplexOrchestrator.ts` | 1,335 | **god class**——构造 14+ 依赖、负责 lifecycle / routing / memory wire-up / emotion gating / cleanup 全部，违反 SRP |
| `src/providers/openRouterTtsProbeProvider.ts` | 626 | TTS shootout 探针，研究代码——见 §7 债 |
| `src/types.ts` | 599 | 共享类型，**frozen contract**，按 Doc 28 不应轻易扩展 |
| `src/memory/memoryManager.ts` | 542 | adapter 只用于写、不用于读（GAP-08）；TODO 标 Phase-2 hydrate |
| `src/tools/principleScenarios.ts` | 510 | principle test scenarios 数据，可接受 |

### 3.3 显式 TODO / FIXME / HACK 标记

整个 `src/` 树仅 3 处显式 TODO，0 处 FIXME / HACK / XXX，1 处 `@deprecated`：

```
src/orchestrator/duplexOrchestrator.ts:108
    // TODO(Phase-2): pass DefaultProviderRegistry instance with real providers + HealthChangeCallback

src/orchestrator/duplexOrchestrator.ts:1258
    memoryUseMode: "normal", // TODO(Phase-2): MemoryManager.getUseMode(sessionId)

src/memory/memoryManager.ts:46
    // TODO(Phase-2): Inject real VectorSearchProvider for semantic memory retrieval

src/routing/defaultRouter.ts:5
    @deprecated Use StateAwareRouter instead.
```

**评价**：3 个 TODO 都是 `Phase-2` 标签——它们不是"忘了清"，是显式的 Phase 2 工作面声明。健康。  
但 `defaultRouter.ts` 标 `@deprecated` 之后**没人删**——按 Doc 17 ProviderRegistry 设计，应该已迁移到 StateAwareRouter。这是死代码债，见 §7-D5。

---

## 4. 架构与契约 vs 代码现状

### 4.1 frozen 契约的实际遵守情况

| 契约文档 | 状态（DOC_MANIFEST） | 代码层观察 | 一致性 |
| --- | --- | --- | --- |
| Doc 02 Tech_Stack | Frozen | TypeScript / ws / Vitest / tsx 全部如约 | ✅ |
| Doc 03 State_Machine | Frozen | `duplex/transitions.ts` + `stateMachine.ts` 实现 `allowedTransitions` | ✅ |
| Doc 04 Emotion_Authority | Frozen | `emotion/emotionAuthority.ts` 346 行实现 | ✅ 但 GAP-03 显示分类有 bug |
| Doc 05 Sync_Clock | Frozen | `timing/` 506 行 | ✅ |
| Doc 09 Product_Principles | Frozen | principleTests 11 个全部 pass | ✅ |
| Doc 10 Memory_Architecture | Frozen | working/episodic/profile + firewall + adapter 都在；**runtime 不调 hydrate** | ⚠️ GAP-08 |
| Doc 11 Safety_Boundary | Frozen | warmRefusal + gradientDeescalation + manipulationDetector 三层 | ✅ |
| Doc 17 ProviderRegistry | Frozen with Phase 2 implementation allowed | StateAwareRouter 实现 | ✅ |

**总体**：frozen 契约的**结构层**全部遵守，**行为层**有 2 个偏差：

1. **GAP-03**：`EmotionAuthority` 把"明显愤怒"判为 `neutral`——契约规定要识别愤怒情绪
2. **GAP-08**：`MemoryManager` 不 hydrate——契约（Doc 10 §6 Persistence）规定跨 session 持久化

### 4.2 god-class 嫌疑：`DuplexOrchestrator` (1,335 行)

`src/orchestrator/duplexOrchestrator.ts` 单文件构造 14+ 依赖（`MemoryManager`、`EmotionAuthority`、`StateMachine`、`SessionManager`、`InterruptionManager`、`NetworkProbe`、`SilentPresenceController`、`GradientDeescalation`、`ManipulationDetector`、`SnapshotRecovery`、`MetricsCollector`、bus、recorder、providers）+ 负责生命周期 + routing decision + memory wire-up + emotion gating + cleanup。

**风险：**

- **per-WebSocket 实例**（`server.ts:122` 在 `wss.on("connection")` 里 `new DuplexOrchestrator(...)`）—— 如 GAP-08 的 Risk 6 所述，每个连接都重建全套子系统
- **构造器同步、不可异步初始化**——这是 GAP-08 Path B 之所以"不可直接实施"的根因
- **测试覆盖难**：1,335 行单文件，单元测试要么覆盖入口（不深入）、要么 mock 14 个依赖（脆弱）

**建议（见 §7-D2）**：拆分 orchestrator 为构造层（`OrchestratorBuilder`）和运行时层（`OrchestratorRuntime`），把"哪些依赖怎么 wire 起来"从"如何处理一个 turn"里分离。

### 4.3 `src/adapters/` 空目录

整个 `src/adapters/` 目录存在但为空。`grep` 任何文件都没找到该目录被 import。可能是：

- 历史遗留，原计划放 provider adapter 但实际放到 `src/providers/`
- 给未来某种 adapter 的占位

**建议**：删除该目录或加 README.md 说明用途。见 §7-D6。

---

## 5. Doc 28 GAP 票据现状核查

按 Doc 28 §2 当前 8 个 GAP 票，逐条核对**ticket 声明状态 vs git/代码实际状态**：

| Ticket | Doc 28 状态 | 实际证据 | 一致性 | 备注 |
| --- | --- | --- | --- | --- |
| GAP-01 TTS flat prosody | PARTIALLY LANDED (`ca5ce4d`), RUNTIME INEFFECTIVE | `git show ca5ce4d` 确实加了 `instructions` 字段；GAP-07 说明 supplier 限制使 runtime 不见效 | ✅ | 票自描述准确 |
| GAP-02 streamSpeak re-invocation | OPEN, blocked on frozen-path authorization | 代码无变更；阻在 frozen path | ✅ | 等 owner 授权 |
| GAP-03 EmotionAuthority misclassifies anger | OPEN | `emotion/emotionAuthority.ts` 未变更；测试无新 fixture | ✅ | 等修 |
| GAP-04 No audio in debug panel | OPEN, separate PR track | `public/debug.html` 未加音频；观察者仍 SCP MP3 | ✅ | 等修 |
| GAP-05 Memory fixture harness | RESOLVED (`1e03f59`), Scenario 3.3 unblocked, re-measurement deferred | `scripts/seed-memory.ts` 存在；3 个 interop tests pass；但 Scenario 3.3 仍因 GAP-08 阻塞 | ⚠️ | "unblocked" 措辞过强——GAP-08 揭示 Scenario 3.3 仍不可运行 |
| GAP-06 Stage-direction leak | OPEN | `sanitizeStageDirections` 在 GAP-01 PR 中已部分实现；尚未集成进默认 streamSpeak 路径 | ✅ | 票准确 |
| GAP-07 Chinese TTS flat (supplier ceiling) | OPEN, next: shootout PoC | OpenRouter probe 探针在 `openRouterTtsProbeProvider.ts`；未做正式 shootout | ✅ | P0 真正瓶颈 |
| GAP-08 MemoryManager no hydrate | OPEN, raised by GAP-05 closeout | Doc 33 v0.3 设计 memo 已 commit；`memoryManager.ts:46` TODO 标 Phase-2；runtime 没 wire adapter | ✅ | 设计已成型，未实施 |

**核查结论：**

- **8 个 GAP 票，1 个 RESOLVED 但措辞过强**（GAP-05 的"unblocked"应改为"harness ready, but runtime hydrate also needed (GAP-08)"）
- **6 个 OPEN**，没有进展超过 2 周的占 4 个（GAP-02 / GAP-03 / GAP-04 / GAP-06）
- **GAP-07 是真正 P0 阻塞** ——没有它解决，Phase 2 P0 caring_signal_score 测量永远受 supplier 天花板压住
- **GAP-08 是次 P0**——它解锁了 Doc 27 Scenario 3.3，是 GAP-05 工作真正能"被使用"的前提

**建议小修**：把 Doc 28 的 GAP-05 status 从  
`"RESOLVED — Scenario 3.3 unblocked"`  
改为  
`"RESOLVED — harness landed; Scenario 3.3 runtime unblock waits on GAP-08"`  
这是诚实声明的 1-line 修正。

---

## 6. 工作方式审计（最近 30 commits）

### 6.1 commit 类型分布

最近 30 commits（从 `877cf93` 倒推到 `342b0db` 之前）按 prefix 分类：

| 类型 | 数量 | 占比 | 评价 |
| --- | --- | --- | --- |
| `docs(...)` | 14 | 47% | **占近一半** ——治理/设计 memo 写得多 |
| `feat(...)` | 5 | 17% | 真功能产出（包括 GAP-05 harness、principle test、route policy） |
| `fix(...)` | 2 | 7% | 修 bug（Doc 27 Round 1 后） |
| `refactor(...)` | 1 | 3% | god-class 拆分 |
| `test(...)` | 0 | 0% | **零专门 test commit** —— 测试随 feat/fix 一起 commit |
| `Docs:` (大写，无 scope) | 6 | 20% | 历史/治理文档（CFO Agreement、签署指南等）—— 应迁移到统一 `docs(...)` 格式 |
| 其它（assess/review/no prefix） | 2 | 6% | 形式不规范 |

**观察 1**：**docs commit 占 47%** —— 项目近期工作倾向于"先把 design memo 写得很完整再实施"。这是优点（强 spec 约束）也是债（design 写完没人接力实施）。Doc 33 v0.3 commit 后到本审计 2 天，没有 GAP-08 实施动作。

**观察 2**：**`fix(...)` 只占 7%** —— bug fix 数量少。这有两种解释：(a) 代码质量真好；(b) bug 没被发现。给定 GAP-03（EmotionAuthority 误判愤怒）这种**契约级** bug 都到 Round 1 measurement 才发现，倾向解释 (b)：**没有充分的对抗性测试 / 真用户使用 / fuzz**。

**观察 3**：**`test(...)` commit 数量为 0** —— 没有"专门补测试"的 commit。每个 feat/fix 都自带 test。这是优点也是隐患：当一个 area 的测试 stale 时，没人单独审视并补强。562 tests 的覆盖率分布在 §6.2 揭示。

### 6.2 测试覆盖分布（按 src/ 子领域）

| 区域 | src 文件数 | 引用该区域的 test 文件数 | 覆盖度（粗估） |
| --- | --- | --- | --- |
| memory | 10 | 6 | 中 |
| routing | 8 | 5 | 中 |
| emotion | 5 | 4 | **高** |
| safety | 3 | 4 | **高** |
| orchestrator | 7 | 3 | **低** ——god class 难测 |
| providers | 7 | 2 | **低** ——多为 mock |
| session | 2 | 2 | 中 |
| websocket | 3 | 1 | **低** ——只有 protocol 测试 |
| timing | 3 | 2 | 中 |
| duplex | 3 | 3 | 中 |

**最低覆盖：orchestrator / providers / websocket 三个**，恰好是 Phase 2 P0 真实场景的核心运行路径。这是债 D7。

### 6.3 治理文档与代码的时间戳错位

| 治理文件 | 最后修改 | 内容声明的版本 | 实际 git 版本 | 错位 |
| --- | --- | --- | --- | --- |
| `package.json` | — | `0.14.4` | (CHANGELOG 顶部 v0.15.2) | **drift** |
| `README.md` | 2026-04-08 | v0.7.0 / v0.14 era | v0.15.x | **5+ 周** |
| `CHANGELOG.md` | 2026-05-06 | 顶部 v0.15.2 | 之后 commits 未登记 | **9 天** |
| `DECISION_LOG.md` | 2026-04-08 | DEC-049 末号 | 5 月有大量决策（Doc 33 v0.1/v0.2/v0.3、GAP-05/08 等） | **5+ 周** |
| `Docs/AI_HANDOFF.md` | 2026-05-06 | — | — | **9 天** |
| `Docs/DOC_MANIFEST.json` | 2026-05-06 | 列了 Doc 26 | Doc 27/28/29/30/31/32/33/34 未登记 | **9 天** |
| `Docs/FINAL_AUDIT_REPORT.md` | 较早 | "v0.7.0 / 54 文件 / Mock-only" | v0.15.x / 79 文件 / 真实 provider | **过期 3 个月** |

**严重问题**：Doc 00 SOURCE_OF_TRUTH 第 §"Required Reading Before Work" 列了 6 份文件作为新 AI 必读，但其中 README + DECISION_LOG + DOC_MANIFEST + FINAL_AUDIT_REPORT 都已显著过期。**任何按规矩执行的新 AI session 拿到的是错误的项目认识**。

这是债 D1，本报告**第一优先级**。

### 6.4 反复出现的工作模式问题（从我自己的 session 历史观察）

诚实自审。以下问题在最近的 Opus session 中**反复**出现：

1. **重复劳动**——多个 session 各自从 v0.2 起步做 GAP-08 实施，互不知情；本次 session 在写 Doc 33 v0.2 时不知道另一个 session 已经在做同一件事，结果 push 时 rebase 才看到对方的 `342b0db`。**根因**：缺乏 "in-progress" 公告板（无 `WORKING_ON.md` 或类似锁文件机制）
2. **承诺与实际不符**——Doc 33 v0.2 的 change log 声称做了"Bilingual compliance"，自审发现没做；v0.3 不重复这个错误，但 v0.3 入库后我立刻又写了一个声称做了双语补全的 entry，仍然只覆盖部分子节。**根因**：没有"自审计时的具体度量是什么"的明确规则
3. **scope creep 的对抗与失败**——多次出现"做着 A 任务结果走到 B 任务"的情况。本审计开头你给的 GO 之后我自己跑去做架构检查、发现新 gap（GAP-08），停下来求确认。这是**合理的 scope-policing**（没失败），但同样的"sub-issue 浮现 → 是否处理"决策被反复触发，每次都消耗 context。**根因**：这种决策没有标准化的 escalation 模板
4. **gate verify 通过 ≠ 端到端可工作**——`bash scripts/joi-after-action-gate.sh verify` 跑 build + test:unit + secrets check，但**不跑** regression suite、**不跑** principle tests、**不验**真实 provider 端到端。Phase 2 P0 工作的真实端到端验证依赖手动 preflight，但 preflight 没纳入 gate
5. **设计 memo 写得很完整但实施跟不上**——Doc 33 v0.1 / v0.2 / v0.3 三轮设计修订（包括我自己的 v0.2 修订 `2e480ef` 和 v0.3 双语补全 `877cf93`），**没有任何一行代码实施 GAP-08**。设计精度 ≠ 实施推进

**这五个工作方式问题本身就是技术债**，列在 §7-D9 / D10。

---

## 7. 技术债清单（D1–D10，按优先级排序）

### D1（P0）— 治理文档全面同步

**症状：** §6.3 表格中所有治理文件都过期。任何新加入的 AI 或开发者按 Doc 00 要求读 6 份必读文件得到的是 v0.7.0 / Mock-only 时代的世界观。

**修复动作（单 PR 即可完成）：**

1. `package.json` version 从 `0.14.4` 提到 `0.15.2`（与 CHANGELOG 顶部一致）
2. CHANGELOG 加 v0.15.3 entry，登记自 v0.15.2 后所有 commits（GAP-05 harness、Doc 28 GAP-08 加票、Doc 33 v0.1/v0.2/v0.3、Doc 34 本审计）
3. DECISION_LOG 补 DEC-050 ~ DEC-05x 系列（Phase 2 P0 supplier ceiling、GAP-05/GAP-08 作为 P1 决策、Doc 33 设计 memo 选择 Path A vs B 的延期决策、Doc 34 审计本身作为治理刷新决策）
4. Docs/AI_HANDOFF.md 更新到当前状态（Phase 2 P0 进行中、4 个 OPEN GAP、GAP-07/GAP-08 是阻塞）
5. Docs/DOC_MANIFEST.json 加 Doc 27/28/29/30/31/32/33/34 entries
6. Docs/FINAL_AUDIT_REPORT.md 加 deprecation note 指向 Doc 34，或删除并把 Doc 34 改名为 FINAL_AUDIT_REPORT 替代

**估算工时**：单 session ~2 小时（80% 是阅读 git log 整理 changelog/decision_log entries，20% 是实际写）。

**为什么 P0**：每周不修，新 session 加入的认知成本就高一份；且 Doc 00 是 truth-claim 文档，它指向的 6 份必读文件全部过期是**治理失败**，比代码债更紧迫。

---

### D2（P1）— `DuplexOrchestrator` god-class 拆分

**症状：** §4.2 详述。1,335 行、构造 14+ 依赖、构造器同步、per-WebSocket 实例化、单元测试覆盖度低。

**修复动作（多 PR 跨多 session）：**

1. **第一步**：抽出 `OrchestratorDeps` 类型 + `OrchestratorBuilder.build(deps)` 静态方法。把"如何构造一个 orchestrator"和"orchestrator 怎么处理一个 turn"分离，**不改任何外部行为**。约 100 LOC 移动 + 覆盖测试不变
2. **第二步**：把 cleanupSession / consolidate / handoff / interruption 等**生命周期切面**抽出成独立模块（`OrchestratorLifecycle`），by `composition not inheritance`
3. **第三步**：MemoryManager hoist 到模块单例（GAP-08 Risk 6 选项 2），避免 per-connection 重建——这条与 GAP-08 实施可以联动

**为什么 P1 不 P0**：今天 1,335 行能跑、有测试覆盖关键路径。问题是**未来**改动困难。owner 不要求性能 / 可扩展性时不构成阻塞。但每延期一周，加新 GAP 修复成本就更高。

**估算工时**：第一步约 2 小时；第二步约 4 小时；第三步与 GAP-08 实施合并约 3 小时。**累计约 9 小时**。

---

### D3（P0）— GAP-07 中文 TTS 情感天花板

**症状：** Doc 28 GAP-07 详述。`gpt-4o-mini-tts` 在中文 input 上情感扁平，`caring_signal_score` 在 Doc 27 Round 1 被 supplier 限制压住。

**修复动作：**

1. 启动 vendor shootout PoC（Doc 28 已建议）—— ElevenLabs / Azure / Cosyvoice / 阿里 / 字节 至少 3 家中文 voice 测试
2. 选定 vendor 后做 provider abstraction + 切换 + Doc 27 Round 2 measurement

**为什么 P0**：这是 Phase 2 P0 的真实瓶颈——Round 1 测的是天花板下面的相对值，没解决 GAP-07 之前测多少轮 PPR 都不能突破天花板。

**估算工时**：shootout PoC 单 session 6–10 小时（API key 申请 + 5 vendor 接口 + 中文 voice 一致 prompt 测试 + 主观评分）。需要 owner 给 vendor API keys。

---

### D4（P1）— GAP-08 MemoryManager hydrate 实施

**症状：** Doc 33 v0.3 详述。`MemoryManager.adapter === null` in runtime；`scripts/seed-memory.ts` 写的 JSONL 永不被读回；Doc 27 Scenario 3.3 双重阻塞。

**修复动作：**

按 Doc 33 v0.3 §8 推荐：

1. 实施者显式选择 Path A（async factory）或 Revised Path B（orchestrator initialize）—— Doc 33 推荐 Path A（更小风险）
2. 加 `WorkingMemory.restore` / `EpisodicMemory.restore` / `ProfileMemory.restore` 三个方法
3. 加 `MemoryManager.hydrate()` async 方法（幂等、内部 logger 而非 emit event）
4. wire 到 `DuplexOrchestrator.createAsync()` 或 `initialize()`
5. 修 fixture userId（`doc27-evaluator` → `default_user`）
6. 写 5+ unit tests 覆盖 §4.1
7. 做 §4.3 端到端 preflight，确认 `retrieveForLLM` 看见 ex-partner 记录
8. Doc 27 Scenario 3.3 跑 Round 2 measurement（独立 PR）

**估算工时**：~120 LOC + 10 tests + preflight = **单 session 约 4–6 小时**。

**为什么 P1 不 P0**：本身不阻塞 Phase 2 P0 的 4 个可测 scenarios（3.1/3.2/3.4/3.5 都是 within-session）。只阻塞 Scenario 3.3 一个。

---

### D5（P2）— 死代码清理：`defaultRouter.ts` `@deprecated`

**症状：** `src/routing/defaultRouter.ts:5` 标 `@deprecated Use StateAwareRouter instead.`，但文件还在、还能 import。

**核查动作：**

1. `grep -r "from.*defaultRouter" src/` 看是否真的没人用
2. 若无用：删文件 + 任何残留 import
3. 若有用：要么去掉 deprecation 标记，要么移除使用方完成迁移

**估算工时**：单次 grep + 决策 + 删除 = **30 分钟**。

---

### D6（P2）— 空目录 `src/adapters/`

**症状：** §4.3 详述。目录存在但 0 文件 / 0 import。

**修复动作：**

要么删（最简单），要么加一个 `README.md` 解释用途（如果有 phase 2 计划）。**30 分钟内决定**。

---

### D7（P1）— 端到端测试覆盖偏低

**症状：** §6.2 表格。orchestrator / providers / websocket 三个最贴近 runtime 真实场景的领域，覆盖度最低。

**修复动作：**

1. 给 `DuplexOrchestrator` 加端到端 happy-path test：start_session → 一个 user message → emotion classification → routing → llm → tts → completion
2. 给 `websocket/server` 加协议级测试：建连接 → 发 msg → 期望 envelope shape
3. 给 `providers/` 加更多真实 provider mock（不是 mockLlmProvider，是带情感分类的 provider mock，对 GAP-03 这种 bug 早发现）

**估算工时**：3 个测试文件 × 单 session 各 2 小时 = **约 6 小时**。

**与 GAP-03 关联**：补强 emotion 端到端测试可能在做的过程中**重新发现** GAP-03（愤怒被判 neutral），让票获得真实 fixture。

---

### D8（P2）— `npm audit` / 供应链漏洞扫描空白

**症状：** §2 表格。`npm audit` 多周未跑。

**修复动作：**

1. 跑一次 `npm audit` 看当前 outstanding vulnerabilities
2. 决定是否纳入 gate verify（建议是，但跑得慢可以纳入"周度 gate"而非"每 commit gate"）
3. 修关键漏洞（如有 high/critical）

**估算工时**：30 分钟扫描 + 视情况修复。

---

### D9（P1）— 工作模式：缺少"in-progress 公告板"

**症状：** §6.4 第 1 条。多个 Opus session 各自做 GAP-08，撞车 rebase 才发现。

**修复动作：**

新建 `WORKING_ON.md`（项目根目录），约定：

- 任何 session 开始任何不是 trivial 的工作前，必须 `git pull --rebase` 后**追加一行**到 `WORKING_ON.md`：
  ```
  - [yyyy-mm-dd HH:MM] [session-id 或 short tag] [工作描述] [预计完成时间]
  ```
- 完成后从该文件删除自己那行 + commit
- 如果两个 session 看到对方在做相似工作，先在 commit message / 设计 memo 里说明协调

**估算工时**：30 分钟创建文件 + 30 分钟更新 Doc 00 加入这条约定。

**Owner 注意**：这个机制只有所有 session 都遵守才有效。如果 session A 不读 `WORKING_ON.md` 就开始干活，机制失效。需要在 Doc 00 / AI_HANDOFF 显著位置强调。

---

### D10（P2）— 工作模式：gate verify 不覆盖端到端

**症状：** §6.4 第 4 条。`bash scripts/joi-after-action-gate.sh verify` 通过 ≠ 真实 runtime 工作。

**修复动作（建议但不强制）：**

1. 加 `gate verify --full` 选项，扩展跑 `npm run regression` + `npm run test:principles`
2. 默认 gate verify 保留快速版本（build + unit + secrets）
3. 在 PR commit 前，如果 PR 触及 runtime（`src/orchestrator/` / `src/providers/` / `src/memory/`），**必须**跑 `--full` 一次

**估算工时**：1 小时改 gate 脚本 + Doc 00 / AI_HANDOFF 加约定。

---

## 8. 清理路线图

### 8.1 优先级矩阵

```
            高影响                    低影响
        ┌─────────────────────┬─────────────────────┐
  紧急  │  D1 治理文档同步       │  D6 空 adapters/    │
        │  D3 GAP-07 中文 TTS  │  D5 删 deprecated    │
        ├─────────────────────┼─────────────────────┤
  不急  │  D2 god-class 拆分   │  D8 npm audit       │
        │  D4 GAP-08 hydrate   │  D10 gate verify    │
        │  D7 端到端测试        │                      │
        │  D9 in-progress 板   │                      │
        └─────────────────────┴─────────────────────┘
```

### 8.2 推荐执行顺序（4 周）

**第 1 周（治理周）**：

- **D1（P0）**——单 PR 完成全部治理文档同步。先做这个的原因：让接下来 3 周里任何加入的 session（包括我自己）从一开始就有正确的世界观
- **D6 + D5（P2 quick wins）**——顺手做完，单 commit 即可

**第 2 周（基础设施周）**：

- **D9（P1）**——建 `WORKING_ON.md` 机制。在动 D2/D4 之前先把"协调 session"机制建起来，否则 D2/D4 又要撞车
- **D10（P2）**——扩 gate verify 加 full mode
- **D8（P2）**——跑 `npm audit`，决定纳入 gate 的范围

**第 3 周（runtime 实施周）**：

- **D4（P1）**——按 Doc 33 v0.3 实施 GAP-08。有 D9 在，session 间不撞车
- **D7（P1，部分）**——把 GAP-08 实施过程中**自然产生**的端到端测试纳入 D7 范围

**第 4 周（vendor 与质量周）**：

- **D3（P0）**——启动 GAP-07 vendor shootout PoC。需要 owner 提供 vendor API keys
- **D2（P1，第一步）**——在 D4 完成基础上启动 god-class 拆分第一步（抽 `OrchestratorBuilder`）

**第 5 周及以后**：D2 第二/三步 + D7 剩余范围 + Doc 27 Round 2 measurement。

### 8.3 不在路线图里的事（明确的"暂不做"）

- **重写 frozen 契约**——Doc 02/03/04/05/09/10/11 是冻结的，本审计**不建议**触碰它们。任何想改契约的需求需要 owner 显式授权（DEC-XXX 决策）
- **完整阅读 Doc 01–25 全部正文做合规对比**——25 个 frozen 文档全读对单 session 不现实；本审计只读 metadata + 关键章节
- **Unity 端审计**——本审计**只覆盖 server / pilot side**。Unity 客户端代码（如有）不在范围
- **重写测试框架**——Vitest 工作良好，没有充分理由切换

---

## 9. 本审计的诚实边界

按 Doc 33 v0.2 立下的"先承认局限再说做了什么"的标准，明确列本审计**没做**的事：

| 没做的事 | 原因 | 何时该做 |
| --- | --- | --- |
| 没运行 `npm run regression` | 端到端跑成本高，且本次任务是"审计"不是"验证" | 实施 GAP-08 时一并跑 |
| 没运行 `npm run test:principles` | 同上 | 任何触及 routing/safety 的 PR 前 |
| 没读 Doc 01–25 全部正文 | 25 个文档总量太大；本审计读 metadata + 被引用章节 | 任何单一 contract 改动前读对应 doc |
| 没做 npm audit | 见 D8 | D8 单独执行 |
| 没核对 GAP-01 / GAP-02 的代码层细节 | 这两个票由更早的 session 处理；本审计接受 Doc 28 自描述 | GAP-01 完整修复时（GAP-07 解决后） |
| 没看 Unity client | 不在审计范围 | Unity 集成里程碑前 |
| 没核对 `tests/` 中是否有"真测了行为"vs"只测了入口" | 测试质量审计是另一类工作；本审计只看覆盖率 | 单独的"测试质量审计" session |
| 没扫 `Docs/Manus_Reports/` | Untracked 内容，未入库 | Owner 决定哪些要登记入主 Docs/ 时 |

---

## 10. 致 Owner 的具体 ask

本报告产生 7 个需要 owner 决策的点。逐条列出并请你拍板（不需立即全答，但每条最终都要回答）：

**Q1（D1 启动）**：是否授权我立即启动 D1（治理文档同步）作为下一个 PR？  
预计单 session 2 小时，无 src/ 改动，纯治理。

**Q2（GAP-05 措辞修正）**：是否同意把 Doc 28 GAP-05 status 从 "RESOLVED — Scenario 3.3 unblocked" 改为更精确的 "RESOLVED — harness landed; runtime unblock waits on GAP-08"？  
1-line edit，可以并入 D1 PR。

**Q3（GAP-08 实施授权）**：是否授权按 Doc 33 v0.3 推荐的 Path A（async factory）实施 GAP-08？  
预计 ~120 LOC + 10 tests + preflight，单 session 4–6 小时。

**Q4（GAP-07 vendor shootout）**：是否提供 vendor API keys 给我做 GAP-07 PoC？需要哪几家？  
- ElevenLabs（英文 baseline 标杆，中文 voice 待评估）
- Azure Cognitive Services（中文 voice 较多，企业级稳）
- Cosyvoice（阿里达摩院开源，中文情感表现强）
- Volcengine TTS（字节，中文 vendor 选项）
- 其它 owner 偏好的

**Q5（Doc 26 PPR Round 2 timing）**：在 GAP-08 解决之后立即跑 Doc 27 Round 2 measurement，还是等 GAP-07 vendor 选定后一起跑（避免 caring_signal 仍被 supplier 压住）？

**Q6（god-class 拆分授权）**：D2 的拆分会触动 frozen 契约层（Doc 03 State Machine 引用 orchestrator）吗？我的判断是**不会**——拆分是内部重构，外部接口（per-WebSocket new Orchestrator + cleanupSession + bus events）保持不变。但需要 owner 确认这种解读符合 frozen 概念。

**Q7（Manus_Reports 处理策略）**：`Docs/Manus_Reports/` 目录有多份 untracked 中文 markdown 报告（包括"Walla 情感模型在 HIMO Core Runtime 中的技术实现蓝图"）。这些应该：(a) 永不入库，(b) 入库 + 加 deprecated 警示，(c) 选择性 promote 为正式 Docs。

---

## 11. 变更记录 / Change Log

| 日期 | 版本 | 变更 |
| --- | --- | --- |
| 2026-05-15 | v0.1 | 初稿。按 owner 请求做全面审计。审计基准 HEAD `877cf93`。8 个 GAP 票核对、10 项技术债登记、4 周路线图、7 个 owner ask。本报告**未触代码**、**未触 frozen Docs/01–22**、**未运行 regression / principles**。 |

---

*End of document.*
