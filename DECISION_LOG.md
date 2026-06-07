# DECISION_LOG

本文件记录 Joi_Prototype 开发过程中的关键技术决策。
每条记录包含：决策日期、决策内容、背景、备选方案、最终选择理由。

---

## Numbering Note / 编号说明

> Last reviewed: 2026-06-07（`CHORE-DOC-DRIFT-RECONCILE-02` on baseline `3327418`；初次 reconcile 为 2026-05-28 `CHORE-GOV-DEC-NUMBERING-RECONCILIATION` on baseline `4dc7461`）。本 note **不**是一条 DEC；**不**占用任何 DEC 编号；**不**改变任何已生效 DEC 的语义；仅做编号 hygiene 说明，便于新 worker 与新会话窗口快速理解编号链路。

- **现存 DEC 编号范围**：`DEC-001` … `DEC-066`（连续），跳过三号 `DEC-067` / `DEC-068` / `DEC-069`，恢复 `DEC-070` … `DEC-111`（连续）。最新 DEC 是 `DEC-111`（JOI Voice Micro-response Asset Coverage Expansion Boundary）。
- **三个跳号是历史预留 / 跳号 / 未使用编号**（intentionally unused / reserved / skipped historical numbers）。它们对应的位置在 chat-mode plan-only 阶段曾被临时引用为占位编号（草拟 Roadshow C4 系列子 DEC 的早期编号草案），但最终落地时编号链跳到了 `DEC-070` 起继续 C4-E 系列；这三号从未在 `DECISION_LOG.md` 中写入任何 `## DEC-XXX` heading 形式的章节标题，也从未被任何 `WORKING_ON.md` / `CHANGELOG.md` / `Docs/**` / `src/**` 引用为生效决策。
- **验证方法**：`grep -E '^##\s+DEC-067|^##\s+DEC-068|^##\s+DEC-069' DECISION_LOG.md` 返回 0 命中（即三号无 heading 章节）；本 numbering note 本身**字面引用**这三号作为 explicit reconciliation declaration，所以全文 `grep DEC-067 / DEC-068 / DEC-069` 仅命中本 note 段落 — 这正是本 note 的目的：让未来 worker 在 grep 时找到 explicit "intentionally skipped" 解释，而不是误以为文档丢失。
- **它们不代表丢失的 active decision**：三号不存在任何已 commit 的决策内容、frozen-exception 条目、runtime 解锁授权、新增依赖授权、frozen-path 解锁、capture 红线变更、`src/**` / `tests/**` / `public/**` / `tools/**` / `scripts/**` / `Docs/**` 字节改动。
- **后续新 DEC 编号策略**：从下一个明确编号继续推进。注：自本 note 初次 reconcile（截至 `DEC-077`）后，`DEC-078` … `DEC-111` 已按连续编号陆续落地（MTRS File Writer、Voice Runtime Integration、micro-response runtime dry-run / live-hook / debug observer / coverage expansion 等系列）；后续新 DEC 继 `DEC-111` 之后由 Owner 与 worker 联合敲定具体编号。DEC-077 §Lifecycle 与 §Frozen-path impact 当时声明的 "placeholder DEC-078" 仅为 Phase 4B 备号示例，**不**预占编号。
- **不回填旧号**：跳过的三号将**不会**被后续新 DEC 回填重用；它们永久保留为 historical-skipped 状态。
- **不预占 DEC-078**：本 note 不预占 `DEC-078` 或任何未来 DEC 编号；本 note 提及 `DEC-078` 仅为转述 DEC-077 已有 placeholder 语义，与 DEC-077 §Lifecycle 一致。
- **不改变现有 DEC 语义**：本 note 不修改 DEC-001 … DEC-066 / DEC-070 … DEC-077 任一字节；不重写其决策内容；不撤销其授权范围；不影响其 frozen-path impact 边界。

---

## DEC-001 — 使用 Node.js 原生 EventEmitter 替代 eventemitter3

- 日期：2026-03-25
- 背景：初始实现使用 `eventemitter3`，但其泛型类型推断与 `AppEvents` 不兼容，导致 `emit` 和 `on` 方法无法正确推断事件类型。
- 备选方案：
  1. 继续使用 eventemitter3，手动 cast 类型
  2. 切换到 Node.js 原生 `node:events`，显式定义 `emit` 和 `on` 方法签名
- 最终选择：方案 2
- 理由：减少外部依赖，原生模块类型控制更灵活，显式方法签名提供更好的类型安全。

---

## DEC-002 — 状态机采用受约束转换而非自由转换

- 日期：2026-03-26（v0.2 重构）
- 背景：v0.1 的状态机允许任意状态转换，导致运行时出现非法状态序列（如 `USER_SPEAKING -> AI_SPEAKING`）。
- 备选方案：
  1. 在 orchestrator 层做 if-else 守卫
  2. 在状态机层定义 `allowedTransitions` Map，非法转换直接拒绝
- 最终选择：方案 2
- 理由：约束下沉到状态机层更可靠，不依赖上层逻辑正确性。与 03_State_Machine 文档的"行为约束文档"定位一致。

---

## DEC-003 — 引入 turnId 贯穿 ASR/LLM/TTS 生命周期

- 日期：2026-03-26（v0.2 重构）
- 背景：v0.1 中打断后旧 turn 的 LLM/TTS 回调仍会执行，导致状态污染。
- 备选方案：
  1. 用全局 flag 标记"当前是否被打断"
  2. 每个 turn 分配 UUID，Provider 回调时检查 turnId 是否仍为 active
- 最终选择：方案 2
- 理由：turnId 方案更精确，支持并发场景，且为后续 turn 级 metrics 提供了天然的聚合键。

---

## DEC-004 — DuplexOrchestrator 瘦身为协调器

- 日期：2026-03-26（v0.2 重构）
- 背景：v0.1 的 `DuplexOrchestrator` 承担了 VAD、状态转换、ASR/LLM/TTS 链式调用、打断处理、metrics 采集等全部职责，超过 300 行，难以维护。
- 备选方案：
  1. 继续在 orchestrator 中添加逻辑
  2. 拆分为 `TurnController`（VAD + turn 管理）+ `ResponsePipeline`（ASR -> LLM -> TTS）+ `MetricsCollector`
- 最终选择：方案 2
- 理由：单一职责原则。拆分后每个模块 < 150 行，可独立测试。与 02_Tech_Stack 的分层原则一致。

---

## DEC-005 — Provider 接口采用 async generator 模式

- 日期：2026-03-26（v0.2 重构）
- 背景：需要为 ASR/LLM/TTS 定义统一的流式接口。
- 备选方案：
  1. 回调模式（onChunk / onEnd）
  2. EventEmitter 模式
  3. AsyncGenerator 模式（`async function*`）
- 最终选择：方案 3
- 理由：AsyncGenerator 天然支持 `for await...of` 消费，支持 `return()` 取消，与 turnId 取消机制配合良好。代码更线性，错误处理更清晰。

---

## DEC-006 — 安全矩阵采用静态映射而非动态评估

- 日期：2026-03-25
- 背景：需要根据风险标记决定行为降级策略。
- 备选方案：
  1. 动态评估函数，根据多维度输入计算降级策略
  2. 静态 `SAFETY_MATRIX` 映射表，RiskFlag -> SafetyBehavior
- 最终选择：方案 2（Phase 1）
- 理由：Phase 1 风险类型有限（7 种），静态映射更可预测、更易审计。后续 Phase 可引入动态评估叠加梯度降级（见 NEXT_PHASE_PLAN B2）。

---

## DEC-007 — artifact 采用 JSONL 而非 SQLite

- 日期：2026-03-25
- 背景：需要持久化事件日志、指标和快照。
- 备选方案：
  1. SQLite 数据库
  2. JSONL 文件（每行一条 JSON 记录）
- 最终选择：方案 2
- 理由：JSONL 无需额外依赖，append-only 写入性能好，可直接用 `cat` / `jq` 查看，适合原型阶段。后续如需查询能力可迁移到 SQLite。

---

## DEC-008 — 项目重命名为 Joi_Prototype

- 日期：2026-04-04
- 背景：原目录名 `joi-duplex-test` 暗示"测试项目"，与当前项目定位（高保真原型）不符。
- 备选方案：
  1. 保持原名
  2. 改为 `Joi_Prototype`
  3. 改为 `joi-phase1`
- 最终选择：方案 2
- 理由：`Joi_Prototype` 准确反映项目定位，下划线风格与文档命名一致。同步更新了 package.json、所有文档引用和历史 artifact 中的项目标识。

---

## DEC-009 — 情绪状态机采用回调注入而非直接依赖 EventBus

- 日期：2026-04-04（Phase Next-A）
- 背景：`EmotionStateMachine` 需要发射事件通知外部，但直接依赖 `EventBus` 会造成循环依赖且增加耦合。
- 备选方案：
  1. 直接注入 `EventBus` 实例
  2. 构造函数注入 `EmotionEventEmitter` 回调函数
  3. 返回事件数组由调用方负责发射
- 最终选择：方案 2
- 理由：回调注入保持模块独立性，便于单元测试（注入 mock），且与 `SyncClock` / `SilentPresenceController` 采用同一模式，形成统一的事件发射约定。

---

## DEC-010 — 情绪裁决采用 Fast/Slow 双通道而非统一管线

- 日期：2026-04-04（Phase Next-A）
- 背景：低置信度的微反应（gaze shift、breathing）不需要完整裁决流程，但高置信度的情绪态切换需要安全状态和会话状态的综合判断。
- 备选方案：
  1. 所有情绪变化走同一裁决管线
  2. 根据置信度阈值分为 Fast Path（< 0.3，直接通过）和 Slow Path（>= 0.3，经裁决层）
- 最终选择：方案 2
- 理由：Fast Path 保证微反应延迟 < 50ms，不被裁决开销拖累；Slow Path 确保重大情绪态切换有安全守卫。与 04_Emotion_Authority 文档的三层架构一致。

---

## DEC-011 — SyncClock 使用 performance.now() 作为单调时间基准

- 日期：2026-04-04（Phase Next-A）
- 背景：需要一个不受系统时间调整影响的 monotonic 时钟来记录事件时序和计算预算。
- 备选方案：
  1. `Date.now()`（墙钟时间）
  2. `process.hrtime.bigint()`（纳秒级）
  3. `performance.now()`（毫秒级，monotonic）
- 最终选择：方案 3
- 理由：毫秒精度对音视频同步足够，API 简洁，跨 Node.js / 浏览器一致。`Date.now()` 可能跳变，`hrtime` 精度过高且 API 不够直观。

---

## DEC-012 — SilentPresenceController 使用独立定时器而非事件驱动

- 日期：2026-04-04（Phase Next-A）
- 背景：沉默陪伴需要在没有用户事件的情况下持续产生 Avatar 微动作。
- 备选方案：
  1. 纯事件驱动：由外部计时器定期触发 `tick`
  2. 内置 `setInterval` 定时器，自我管理生命周期
- 最终选择：方案 2
- 理由：沉默期间无外部事件驱动，必须自主产生行为。内置定时器+`dispose()` 方法确保资源可控释放，避免外部忘记清理。

---

## DEC-013 — 记忆防火墙免除 Working Memory

- 日期：2026-04-04（Phase Next-B）
- 背景：Working Memory 是会话内短时上下文，是否需要经过防火墙过滤。
- 备选方案：
  1. 所有层统一经过防火墙
  2. Working Memory 免防火墙，仅在固化到 episodic/profile 时过墙
- 最终选择：方案 2
- 理由：Working Memory 是临时上下文，其写入频率极高，经过防火墙会拖慢实时交互。敏感内容可在固化阶段被拦截，不会泄漏到长期记忆。与 10_Memory_Architecture §8 "持久化前过滤"原则一致。

---

## DEC-014 — 梯度降级采用累积风险分数而非单轮判断

- 日期：2026-04-04（Phase Next-B）
- 背景：11_Safety_Boundary §7 明确要求风险判断基于关系轨迹而非单句。
- 备选方案：
  1. 每轮独立评估风险等级，直接映射到降级阶段
  2. 累积 `cumulativeRiskScore`，每轮加增量减衰减，阈值驱动阶段跳转
- 最终选择：方案 2
- 理由：累积分数模拟了"关系轨迹"，单次低风险不会触发降级，持续风险信号才会逐步升级。配合 `minTurns` 最小持续时间，防止跳级。

---

## DEC-015 — 两阶段打断采用定时器自动 commit

- 日期：2026-04-04（Phase Next-B）
- 背景：Candidate -> Commit 窗口需要在 150-300ms 内确认。
- 备选方案：
  1. 等待下一帧 VAD 确认后手动 commit
  2. 定时器自动 commit（150-300ms 随机），同时支持手动 commit 和 cancel
- 最终选择：方案 2
- 理由：定时器确保即使后续帧延迟也能在窗口内 commit。手动 cancel 在用户停止说话时可恢复播放，保持流畅体验。

---

## DEC-016 — 路演 Beat 验证采用独立场景而非串联脚本

- 日期：2026-04-04（Phase Next-C）
- 背景：7 Beat 路演可以用一个连续 3 分钟脚本验证，也可以拆分为 7 个独立场景。
- 备选方案：
  1. 单个串联脚本（模拟真实路演流程）
  2. 7 个独立场景（每个 Beat 单独验证，互不干扰）
- 最终选择：方案 2（先独立，后串联）
- 理由：独立场景更容易定位故障，CI 中每个 Beat 失败可独立标记。后续可在此基础上串联为一镜到底脚本。

---

## DEC-017 — 共享契约层使用 re-export 模式而非独立类型定义

- 日期：2026-04-04（Phase Next-C）
- 背景：Unity 客户端需要 Agent Core 的类型定义，但不应直接 import 内部模块。
- 备选方案：
  1. 在 `sharedContractLayer.ts` 中重新定义所有类型（完全解耦）
  2. 使用 `export type {} from` re-export 核心类型，只在契约层新增跨边界特有类型
- 最终选择：方案 2
- 理由：避免类型重复定义导致的同步维护成本。re-export 保证契约层类型永远与核心类型一致。跨边界特有类型（PresentationSnapshot, LocalDegradationConfig）在契约层独立定义。

---

## DEC-018 — requestSnapshot 使用 index 窗口而非 find() 全量扫描

- 日期：2026-04-04（P2）
- 背景：demoBeats / principleTests 中 `requestSnapshot` 使用 `messages.find()` 匹配 `debug_snapshot`，但 WebSocket 生命周期内服务端会主动推送 `debug_snapshot`，导致 `find()` 匹配到早期 stale 消息。
- 备选方案：
  1. 为每条 debug_snapshot 请求附带 marker 字段
  2. 记录调用时刻的 `messages.length`，从该 index 向后搜索
- 最终选择：方案 2
- 理由：无需修改服务端协议，客户端独立修复；原理清晰，无状态污染。

---

## DEC-019 — InterruptionManager 增加 captureContext / buildResumePrompt

- 日期：2026-04-04（P2）
- 背景：两阶段打断完成后，恢复的下一轮 LLM 调用缺少被中断上下文，导致对话断裂。
- 备选方案：
  1. 在 orchestrator 层手工拼接上下文
  2. 在 InterruptionManager 内部封装 `InterruptionContext` + `buildResumePrompt()`
- 最终选择：方案 2
- 理由：符合单一职责原则，中断上下文由 InterruptionManager 完整管理，orchestrator 只需调用 `buildResumePrompt()` 注入 system prompt。

---

## DEC-020 — 统一回归入口 check:all 采用 child_process 串联

- 日期：2026-04-04（P2）
- 背景：demoBeats 和 principleTests 各自是独立可执行脚本，需要集成到 `npm run check:all` 一站式跑完。
- 备选方案：
  1. 在 regressionSuite.ts 中直接 import 并调用各测试函数
  2. 使用 `child_process.execSync` 串联各脚本
- 最终选择：方案 2
- 理由：各脚本有独立的进程生命周期（启停 WebSocket server），import 方式会产生端口冲突和状态泄漏。execSync 保证进程隔离与端口释放。

---

## DEC-021 — PrincipleScenario runner 采用独立进程-per-scenario 模式

- 日期：2026-04-05（14_Principle_Tests_Automation）
- 背景：17 个原则场景需要隔离执行环境（独立 WebSocket server + session），防止状态泄漏。
- 备选方案：
  1. 共享单一 server，通过 sessionId 隔离
  2. 每个 scenario 独立 server（createRunnerContext per scenario）
- 最终选择：方案 2
- 理由：完全隔离保证 scenario 间无状态污染，端口随机分配避免冲突，与 flaky 重试机制天然兼容。

---

## DEC-022 — Layer 3 输出质量检查采用正则 blacklist 而非 LLM 评估

- 日期：2026-04-05（14_Principle_Tests_Automation）
- 背景：需要检测 Joi 输出中的 persona drift（客服腔、冷硬拒绝、过度讨好、依赖强化等）。
- 备选方案：
  1. 使用 LLM 做语义评估（需额外 API 调用，非确定性）
  2. 使用正则 blacklist / anti-pattern 检查（确定性，零依赖）
- 最终选择：方案 2
- 理由：当前为 Mock Provider 阶段，正则检查已足够；确定性结果利于 regression；后续接入真实 LLM 后可叠加语义评估层。

---

## DEC-023 — Flaky 判定采用 pass/fail 混合检测而非固定重试次数

- 日期：2026-04-05（14_Principle_Tests_Automation）
- 背景：原则测试存在时序敏感性，偶发 timing flaky 需要区分真实失败。
- 备选方案：
  1. 固定重试 N 次，最后一次结果为准
  2. 检测 pass/fail 混合状态，若同一场景出现过 pass 和 fail 则标记为 FLAKY
- 最终选择：方案 2
- 理由：更精确反映真实状态——如果某场景在 3 次中既 pass 又 fail，则是 flaky；如果 3 次全 fail，则是真实 failure。

---

## DEC-024 — 记忆持久化采用 JSONL append-only 而非 JSON dump

- 日期：2026-04-05（路径 C）
- 背景：跨会话记忆需要持久化到文件系统。
- 备选方案：
  1. 每次写入后将全量 Map 序列化为 JSON 文件
  2. Append-only JSONL + tombstone 行（删除标记）
- 最终选择：方案 2
- 理由：append-only 写入性能 O(1)，无需锁定文件；tombstone 机制支持逻辑删除而无需重写文件；loadAll 时重放日志重建状态，语义清晰。

---

## DEC-025 — 向量检索采用 bigram Jaccard 而非真实 embedding

- 日期：2026-04-05（路径 C）
- 背景：记忆检索需要语义排序能力，但当前无真实 embedding 服务。
- 备选方案：
  1. 接入外部 embedding API（OpenAI / 本地模型）
  2. 用字符 bigram Jaccard 相似度 + TF-IDF 近似打分
- 最终选择：方案 2
- 理由：零依赖、确定性、适合 Mock 阶段；预留 `EmbeddingProvider` 接口，后续可无缝替换为真实 embedding。

---

## DEC-026 — Vitest 作为单元测试框架而非 Jest

- 日期：2026-04-05（路径 C）
- 背景：需要引入纯逻辑单元测试框架。
- 备选方案：
  1. Jest（需额外配置 ESM 支持）
  2. Vitest（原生 ESM / TypeScript 支持，与 Vite 生态对齐）
- 最终选择：方案 2
- 理由：项目使用 ESM + TypeScript，Vitest 零配置即可支持；启动速度快（< 1s）；API 与 Jest 兼容，迁移成本低。

---

## DEC-027 — MemoryRetrievalResult 统一 recall_style: "implicit"

- 日期：2026-04-05（路径 C）
- 背景：MM-09 要求"记忆不炫耀"——Joi 不应主动展示记忆能力。
- 备选方案：
  1. 在 prompt 层面添加指令约束
  2. 在数据结构层面标记 `recall_style`，全链路传递
- 最终选择：方案 2
- 理由：数据层面的标记比 prompt 指令更可靠、可测试；默认 "implicit" 保证即使 prompt 遗漏也不会炫耀记忆。

---

## DEC-028 — Provider 注入采用构造函数可选参数而非全局注册表

- 日期：2026-04-05（v0.10.0）
- 背景：需要在不修改 scenario 设计的前提下，让 Principle Tests 可以在 mock 和 real LLM 之间切换。
- 备选方案：
  1. 全局单例注册表（`ProviderRegistry.set()`），运行时替换
  2. 构造函数可选参数（`DuplexOrchestrator(..., providers?)`），逐层透传
  3. 环境变量 + 工厂函数在 orchestrator 内部 resolve
- 最终选择：方案 2
- 理由：显式依赖注入，类型安全，不引入全局状态；向后兼容（参数可选，缺省 Mock）；测试隔离性好（每个 test context 独立 provider 实例）。

---

## DEC-029 — Real LLM Provider 采用 OpenAI-compatible API 而非特定 SDK

- 日期：2026-04-05（v0.10.0）
- 背景：需要实现真实 LLM 调用以验证 Principle Tests 在非 mock 下的行为。
- 备选方案：
  1. 集成 OpenAI 官方 SDK（`openai` npm 包）
  2. 使用原生 `fetch` 调用 OpenAI-compatible REST API
  3. 集成 LangChain 等抽象层
- 最终选择：方案 2
- 理由：零新依赖（Node 22+ 内置 `fetch`）；兼容所有 OpenAI-compatible 后端（OpenAI / Azure / Claude / 本地部署 / vLLM）；SSE 流式解析简单可控；避免 SDK 版本锁定。

---

## DEC-030 — ResponsePipeline / TurnController 改用接口类型而非具体 Mock 类

- 日期：2026-04-05（v0.10.0）
- 背景：`ResponsePipeline` 和 `TurnController` 构造函数直接引用 `MockLLMProvider` / `MockTTSProvider` / `MockASRProvider` 具体类型，阻塞了 real provider 注入。
- 备选方案：
  1. 保留具体类型，在 orchestrator 层做 `as any` 类型断言
  2. 将构造参数改为接口类型（`StreamingLLMProvider` / `StreamingTTSProvider` / `StreamingASRProvider`）
- 最终选择：方案 2
- 理由：类型安全；消除 mock 耦合；任何实现了接口的 provider 都能直接注入，无需额外适配。

---

## DEC-031 — 路由决策在 Orchestrator 层执行而非 ResponsePipeline 层

- 日期：2026-04-05（v0.11.0）
- 背景：需要实现 15_Runtime_Multi_Model_Routing.md 中描述的多模型路由能力，核心问题是路由决策放在哪一层。
- 备选方案：
  1. 在 `ResponsePipeline` 内部根据 input 判断路由（Pipeline 持有多 LLM）
  2. 在 `DuplexOrchestrator.runAssistantTurn` 中计算路由，将选定的 LLM 透传给 Pipeline
  3. 独立 routing middleware 拦截所有 LLM 调用
- 最终选择：方案 2
- 理由：Orchestrator 拥有完整上下文（safety state、deescalation stage、mode、emotion），是唯一能构建 `RoutingContext` 的层级；Pipeline 保持单一职责（LLM→TTS 流水线）；通过 `streamReplyWith(llm, input)` 保持 Pipeline API 简洁。

---

## DEC-032 — DefaultModelRouter 采用确定性规则而非评分排序

- 日期：2026-04-05（v0.11.0）
- 背景：ModelRouter 的路由决策可以是基于规则的 if-else 链、也可以是加权评分。
- 备选方案：
  1. 加权评分系统：各维度乘以权重求和，选择得分最高的角色
  2. 确定性优先级规则链：按优先级依次检查条件，首个命中即返回
- 最终选择：方案 2
- 理由：可解释性强——每个 turn 的路由原因可直接追溯到哪条规则；与 15_Runtime_Multi_Model_Routing.md §15 的伪代码完全对齐；运行时开销为零；后续如需加权评分可作为 `ModelRouter` 接口的另一实现。

---

## DEC-033 — mock 模式下三角色共享同一 MockLLMProvider 实例

- 日期：2026-04-05（v0.11.0）
- 背景：mock 模式需要支持多角色路由，但 MockLLMProvider 没有角色区分。
- 备选方案：
  1. 为 escalation 和 utility 各创建独立 Mock 实例（不同行为）
  2. 三角色共享同一 Mock 实例，行为一致
- 最终选择：方案 2
- 理由：mock 模式核心目的是协议验证而非质量区分；共享实例保证 mock 下行为与之前完全一致（零回归风险）；real 模式下各角色自然使用不同模型。

---

## DEC-034 — 路由惯性在 DefaultModelRouter 内以会话计数器实现

- 日期：2026-04-05（v0.11.1）
- 背景：`15_Runtime_Multi_Model_Routing.md` v0.2 §16 要求避免相邻 turn 在升级模型与主模型间频繁进出。
- 备选方案：
  1. 在 Orchestrator 层维护「上一 turn 所用角色」与冷却计数
  2. 在 `DefaultModelRouter` 内按 `sessionId` 维护剩余锁定 turn 数
- 最终选择：方案 2
- 理由：路由策略内聚；Orchestrator 只调用 `pickModel`；与文档「StateAwareRouter」职责一致；`removeSession` 由 `DuplexOrchestrator.cleanupSession` 在 WebSocket `close` 时调用。

---

## DEC-035 — Escalation LLM 失败时在首 token 前回退 Primary，并显式记录 routing_fallback

- 日期：2026-04-05（v0.11.1）
- 背景：`15_Runtime_Multi_Model_Routing.md` v0.2 §18 要求升级路径不可用时回退主模型且禁止静默切换。
- 备选方案：
  1. 仅打日志不重试
  2. 捕获流式启动异常后回退 `primaryLlm` 并重试，且写入 artifact 事件
- 最终选择：方案 2
- 理由：满足「可选增强路径」语义；首 token 前失败无用户可见输出分裂；`routing_fallback` 便于 KPI / 故障分析；若首 token 已产生则不再切换（避免半句拼接风险）。

---

## DEC-036 — WebSocket 断开时集中 `cleanupSession`，并扩展 `ModelRouter.removeSession?`

- 日期：2026-04-05（v0.11.1）
- 背景：路由惯性与会话级子系统在连接断开后应释放，避免同 `sessionId` 重连或长驻进程下的状态泄漏；`InterruptionManager.reset` 原先未删除 `contexts`。
- 备选方案：
  1. 仅依赖连接销毁时整实例 GC（当前每连接一个 `DuplexOrchestrator`）
  2. 在 `ws.close` 显式调用 `cleanupSession`，并令 `ModelRouter` 可选实现 `removeSession`
- 最终选择：方案 2
- 理由：语义清晰、便于未来共享 orchestrator；`InterruptionManager.reset` 同步 `contexts.delete(sessionId)` 避免打断上下文泄漏。

---

## DEC-037 — StateAwareRouter 替代 DefaultModelRouter 成为默认路由器

- 日期：2026-04-07（v0.12.0）
- 背景：`16_StateAwareRouter_Design.md` 要求路由器具备弱网保护、惯性智能释放、ProviderRegistry 集成等能力，DefaultModelRouter 无法满足。
- 备选方案：
  1. 在 DefaultModelRouter 上逐步叠加功能
  2. 新建 StateAwareRouter 实现完整 `ModelRouter.decide()` 接口，DefaultModelRouter 保留为 legacy
- 最终选择：方案 2
- 理由：职责清晰；DefaultModelRouter 可作为测试 baseline；StateAwareRouter 完整实现 §16 设计（弱网 Priority 0、惯性释放、Registry 集成）。

---

## DEC-038 — ProviderRegistry 独立于 ProviderSet，按角色注册 ModelProvider

- 日期：2026-04-07（v0.12.0）
- 背景：`17_ModelRouter_ProviderRegistry_Spec.md` 要求 provider 具备健康状态管理、cooldown、多 provider 同角色共存。
- 备选方案：
  1. 扩展现有 `ProviderSet` 增加 health 字段
  2. 新建 `ProviderRegistry` 接口 + `DefaultProviderRegistry` 实现，与 `ProviderSet` 并存
- 最终选择：方案 2
- 理由：`ProviderSet` 是 LLM/TTS/ASR 的运行时引用容器，`ProviderRegistry` 是路由层的 provider 元数据与健康管理；职责不同，不应混合。

---

## DEC-039 — 路由事件使用 Zod schema 校验 + RoutingEventEmitter 结构化发射

- 日期：2026-04-07（v0.12.0）
- 背景：`18_Routing_Events_and_Schemas.md` 要求 4 个独立路由事件具备 schema 校验、去重、因果链。
- 备选方案：
  1. 继续使用 `recordEvent` 手动构造 payload
  2. 新建 `RoutingEventEmitter` + Zod schema，结构化发射并在发射前校验
- 最终选择：方案 2
- 理由：schema 校验防止 payload 漂移；去重逻辑集中管理；`originDecisionId` 因果链便于 replay 追溯；Zod 已是项目依赖。

---

## DEC-040 — 审计修复：决策优先级链重排（P0-P7）+ 惯性内联

- 日期：2026-04-07（v0.12.1）
- 背景：代码审计发现 `StateAwareRouter` 的决策链与 §16 §9 规范存在 3 处优先级偏航：(1) inertia 在 risk 之后而非之前；(2) demo critical 在 risk 之前而非之后；(3) `degraded` 网络不参与决策。
- 备选方案：
  1. 在现有 `rawPick` + `decide` 后置覆盖结构上打补丁
  2. 重写为统一优先级链（P0-P7），inertia 作为 P2 内联判断，`degraded` 作为 escalation 阻断器
- 最终选择：方案 2
- 理由：统一链语义清晰，与规范伪代码一一对应；后置覆盖模式在 inertia + degraded 交叉时产生歧义。

---

## DEC-041 — 审计修复：ProviderRegistry 接口签名对齐 §17 §9

- 日期：2026-04-07（v0.12.1）
- 背景：审计发现 `getHealth(providerId)` 与规范 `getHealth(role?)` 签名不一致；`reportProviderFailure` 缺少 `reason` 参数。
- 最终选择：`getHealth(role?)` 返回 `Record<string, ProviderHealthState>` + 新增 `getHealthById` 便捷方法；`reportProviderFailure` 增加 `reason: ProviderFailureReason` 必填参数；新增 `HealthChangeCallback` 构造参数用于状态跃迁事件发射。
- 理由：接口契约必须与规范一致；`reason` 参数是 `routing.provider.unavailable` 事件的必填字段来源。

---

## DEC-042 — 审计修复：NetworkHealthLevel / ReasonCode / 事件 payload 命名对齐

- 日期：2026-04-07（v0.12.1）
- 背景：审计发现 `"good" | "poor"` 与规范 `"healthy" | "degraded" | "unstable"` 不一致；ReasonCode 合并了规范中应独立的码；事件 payload 字段名偏离（`lockedRole` vs `roleHeld`、`failedRole` vs `originalRole`、`dueTo` 自由字符串 vs 枚举）。
- 最终选择：全量对齐规范命名，不做"风格偏好"例外。
- 理由：routing 子系统是可审计/可回放的核心基础设施，命名偏离会导致 replay 工具、dashboard、principle tests 的断言全部需要适配层。

---

## DEC-043 — EmotionHypothesis 新增 emotion_category 维度（"识别 ≠ 表达"）

- 日期：2026-04-07（v0.13.0）
- 背景：审计发现 `surface_emotion: "high" | "medium" | "low" | "neutral"` 只有强度维度，无法区分悲伤/愤怒/依赖等情绪类别，导致 §04 §6 映射表无法实现。
- 备选方案：
  1. 在 `surface_emotion` 中编码类别（如 `"low_sadness"`）
  2. 新增独立 `emotion_category: UserEmotionCategory` 字段（10 种类别）
- 最终选择：方案 2
- 理由：强度和类别是正交维度；`surface_emotion` 保持向后兼容；`emotion_category` 直接驱动映射表查找。

---

## DEC-044 — EmotionAuthority 重写为 §04 §6 映射表裁决 + 阻尼表达锁定

- 日期：2026-04-07（v0.13.0）
- 背景：审计发现原 `adjudicateJoiState` 只检查 `surface_emotion === "low"`，不区分情绪类别；阻尼仅保护状态机转换不保护表达输出。
- 最终选择：完全重写 `EmotionAuthority`，实现 `EMOTION_CATEGORY_MAP` 映射表 + `applyRuling` 中阻尼拦截时返回缓存的上一次 `EmotionRuling`。
- 理由："识别 ≠ 表达"是 §04/§09 的核心原则，必须在代码中体现；阻尼必须同时覆盖状态机和表达输出。

---

## DEC-045 — EmotionGovernor 作为独立模块实现跨 turn 主动治理

- 日期：2026-04-07（v0.13.0）
- 背景：审计发现 §04 §10 的主动治理完全缺失 — 没有连续低落计数器、依赖升级检测器、快速波动检测器。
- 备选方案：
  1. 在 EmotionAuthority 内部添加跨 turn 状态
  2. 新建独立 EmotionGovernor 模块
- 最终选择：方案 2
- 理由：EmotionAuthority 是单 turn 裁决层，跨 turn 追踪是独立职责；Governor 可独立测试和配置；cooldown 逻辑不应污染裁决链。

---

## DEC-046 — 情感记忆写入路径：confidence ≤ 0.5 强制 + MemoryFirewall 规则

- 日期：2026-04-07（v0.13.0）
- 背景：审计发现情感推断结果完全不持久化，且 MemoryFirewall 没有针对情感类别的低置信度强制规则。
- 最终选择：Orchestrator 在 emotion ruling 后写入 affective 层记忆，confidence 强制 `Math.min(hypothesis.confidence * 0.5, 0.5)`；MemoryFirewall 新增 `affective_overconfidence` 规则阻断 confidence > 0.5 的情感标签记忆。
- 理由：§10 §7 明确要求情感记忆低置信度；双重保护（写入侧 cap + 防火墙阻断）防止未来代码绕过。

---

## DEC-047 — Memory → LLM prompt 注入：buildMemoryContext + MemoryContextForLLM

- 日期：2026-04-07（v0.13.1）
- 背景：审计发现 `memoryManager.retrieve()` 已完整实现但 orchestrator 从未调用，LLM prompt 不包含任何记忆上下文，Joi 完全没有记忆召回能力。
- 最终选择：在 `runAssistantTurn` 中新增 `buildMemoryContext()` 方法，调用 `retrieve()` 获取 working/episodic/profile 记忆 + `getLastHandoff()` 获取跨会话交接摘要，注入 `LLMReplyInput.memoryContext`。
- 理由：§10 §9 的全部 5 条检索策略必须在 prompt 构建阶段执行；`MemoryContextForLLM` 类型已在 `interfaces.ts` 中预定义。

---

## DEC-048 — cleanupSession 生命周期：consolidate → handoff → clear → governor

- 日期：2026-04-07（v0.13.1）
- 背景：审计发现 `cleanupSession` 不清理 working memory（内存泄漏）、不调用 `consolidate()`（记忆永远停留在 working 层）、不调用 `generateHandoff()`（跨会话连续性为零）、不清理 `EmotionGovernor`。
- 最终选择：`cleanupSession` 按顺序执行 consolidate → generateHandoff → clearSession → governor/authority removeSession → 其他子系统清理。consolidate 和 handoff 为 best-effort（try/catch）。
- 理由：§10 §10 Handoff-First Principle 要求优先保证 handoff summary 稳定；§10 §4.1 要求 working memory session-scoped。

---

## DEC-049 — MemoryFirewall 对 working 层不再无条件豁免

- 日期：2026-04-07（v0.13.1）
- 背景：审计发现 working 层无条件豁免 firewall，导致 (1) affective 内容的 confidence > 0.5 检查永远不触发，(2) 排他承诺/依赖绑定等危险内容可以写入 working memory。
- 备选方案：
  1. 保持 working 层豁免，将 affective 写入改为 writeEpisodic
  2. 移除 working 层无条件豁免，所有层均执行 pattern 匹配
- 最终选择：方案 2 + 方案 1 组合 — working 层执行 pattern 匹配（但跳过 affective confidence 检查），affective 内容改为 writeEpisodic（经过完整 firewall）。
- 理由：排他承诺等危险内容不应出现在任何记忆层；affective 内容的 confidence 规则由 firewall 的 `affective_overconfidence` 规则统一管理。

---

## DEC-050 — Phase 2 P0 GAP triage workflow

- 日期：2026-05-15（v0.15.3）
- 背景：Phase 2 P0 baseline measurement（Doc 27 Round 1）暴露多个 runtime 偏差，但项目缺乏轻量级登记 / 优先级 / 状态追踪机制。在 `Docs/28_Phase2_P0_Runtime_Gaps.md` 之前，issue 散落在 commit message 与设计 memo 中。
- 最终选择：以 `Docs/28_Phase2_P0_Runtime_Gaps.md` 为统一 ticket 簿，每个 GAP 编号 P0/P1/P2/P3、记录 evidence、status、severity、resolution path。Doc 28 §3 维护优先级表，§5 维护 change log。
- 影响：所有 Phase 2 P0 期间的 runtime 偏差需要登记到 Doc 28 后再讨论修复 / 实施 / 推迟；消除"知道有 bug 但没人追踪"的状态。当前 8 个 GAP（GAP-01 ~ GAP-08），1 RESOLVED + 6 OPEN + 1 PARTIALLY LANDED。

---

## DEC-051 — Malaysia Premium becomes primary dev VPS

- 日期：2026-05-15（v0.15.3）
- 背景：原 JP VPS（旧 IP）作为 canonical working repository host 已使用多月，但近期出现 IP 变更（`108.165.177.182` 之前为不同地址，参见 2026-05-14 SSH tunnel debug session）。同时 owner 启用 Malaysia Premium 节点作为日常开发主力。
- 最终选择：Malaysia Premium 升格为 primary dev VPS；JP VPS 降为 legacy / fallback；GitHub `origin/main` 仍是 canonical code source；Google Drive mirror 仍是只读 mirror。
- 影响：`Docs/AI_HANDOFF.md` 同步更新 Primary / Legacy / canonical / mirror 四角色定义。后续 SSH tunnel 调试、pilot 部署、debug panel 默认指向 Malaysia Premium。

---

## DEC-052 — GAP-08 implementation deferred until explicit async seam decision

- 日期：2026-05-15（v0.15.3）
- 背景：`Docs/33_GAP_08_Memory_Hydrate_Design_Memo.md` v0.3 完成设计审查，揭示 v0.1 推荐的 Path B（在 `DuplexOrchestrator.initialize()` 里 hydrate）依赖一个并不存在的异步 seam，无法 as-is 实施。现有两条候选路径：Path A（`MemoryManager.create` async factory）和 Revised Path B（在 `DuplexOrchestrator` 新增 `initialize()` 方法 + 改 `server.ts` connection handler）。
- 最终选择：暂不实施 GAP-08，等 owner 显式选择一条路径并在实施 PR 的 commit message 中声明。**禁止 silent fallback**——v0.1 允许的"Path B 搞不下去就回退 Path A"在 v0.2 已撤回，v0.3 沿用此约束。
- 影响：Doc 27 Scenario 3.3 的 runtime unblock 推迟；`scripts/seed-memory.ts` 与 `tests/scripts/seedMemoryInterop.test.ts` 已就位但 runtime 不读 disk；GAP-05 票虽 RESOLVED，"unblock"仅限 fixture 层，不等于 runtime 可见。

---

## DEC-053 — Authorize GAP-09 surfacing gate frozen-path implementation

- 日期：2026-05-17（GAP-09 phase D.1）
- Title：Authorize GAP-09 surfacing gate frozen-path implementation
- Status：Approved for scoped implementation（仅授权 governance scaffolding + 后续受控实施；本 DEC 不标记 GAP-09 RESOLVED）
- Scope：GAP-09 only。本 DEC 不覆盖 GAP-10、GAP-11，不预分配 DEC-054 / DEC-055。
- 背景：
  - `Docs/35_GAP_09_Memory_Surfacing_Time_Scoring_Design_Memo.md` v0.1（commit `c96d3f7`）完成 GAP-09 设计审查，五项 §9.1 初步推荐方向获 owner 明示锁定（API shape = Design B、score combination = strict product、threshold source = hard-coded constants in firewall、missing-signal handling = fail-safe suppression、feature flag = `JOI_SURFACING_GATE_ENABLED` 默认 `false`）。
  - 实施工作必然触及 Phase 1 frozen 文件（`src/memory/memoryFirewall.ts`、`src/memory/memoryManager.ts`、`src/memory/memoryTypes.ts`），需要按 Doc 35 §9.2 第 1 条要求建立显式 frozen-path 授权与对应 allowlist 文件。
  - 本 DEC 同时启动 Phase-gated 执行节奏（D.1 → D.7），本次只执行 D.1 governance scaffolding，src 改动留待后续阶段单独批准。
- Authorized frozen paths（与 `scripts/gate/frozen-exceptions/DEC-053_GAP-09_SURFACING_GATE.txt` 一致）：
  - `src/memory/memoryFirewall.ts`
  - `src/memory/memoryManager.ts`
  - `src/memory/memoryTypes.ts`
- Design basis（来自 Doc 35 v0.1 §9.1，owner 已锁定）：
  - API shape：Design B `surfacingCheck` 一站式方法，返回 `SurfacingVerdict`。
  - Score combination：strict product，`combined = timingFitScore × emotionalSafetyScore`。
  - Threshold source：v1 使用 firewall 模块内 hard-coded constants；不读 runtime config；不实现 mode-dependent threshold。
  - Missing-signal handling：fail-safe suppression（缺失信号视为不安全），仅作为首版安全默认，不作为长期 calibration 替代。
  - Feature flag：`JOI_SURFACING_GATE_ENABLED`，**默认 `false`**（生产默认关闭）；测试与 Doc 27 专项验证时可显式设为 `true`。
- Non-goals（本 DEC 显式排除）：
  - 不修改 Unity-facing contract（`src/types.ts`、`src/providers/interfaces.ts`）。
  - 不实现 GAP-10（`memoryUseMode` 动态切换）。
  - 不实现 GAP-11（`memory_misuse_count` 运行期发射器）。
  - 不执行 pilot run，不调用 LLM / TTS / ASR 任何外部 API。
  - 不声称已完成阈值标定（v1 阈值为未标定的安全默认）。
- Safety constraints：
  - 实施必须始终位于 feature flag 后；flag 默认 `false`。
  - 本 DEC 不授权将 flag 在生产默认置为 `true`；任何"默认打开"的决策需另发 DEC。
  - 本 DEC 不将 GAP-09 标记为 RESOLVED；Doc 28 GAP-09 状态更新仅在实施与测试落地后由独立 commit 完成。
  - Doc 27 §4.3 Round-2A Readiness Note 状态更新仅在实施与测试落地后由独立 commit 完成。
- 影响：
  - D.1 governance scaffolding（本次）：创建 `scripts/gate/frozen-exceptions/DEC-053_GAP-09_SURFACING_GATE.txt` + 本 DECISION_LOG 条目；不修改 src / tests / Docs/27 / Docs/28 / Docs/35 / CHANGELOG / DOC_MANIFEST / package.json。
  - 后续 D.2 → D.7 各阶段需 owner 单独批准；commit message 第一段必须显式声明所采纳的 §9.1 五项（API shape / 合成 / 阈值来源 / 缺失信号策略 / feature flag 默认值）。
- Lifecycle：
  - GAP-09 RESOLVED 之后，应将 `scripts/gate/frozen-exceptions/DEC-053_GAP-09_SURFACING_GATE.txt` 删除或移入 `_archive/`，由 gate 自然失效。

---

## DEC-054 — Filter GAP-09 internal surfacing verdict event from external envelope bus

- 日期：2026-05-17（GAP-09 phase D.4.5）
- Title：Filter GAP-09 internal surfacing verdict event from external envelope bus
- Status：Approved for scoped implementation（仅授权 orchestrator emitter 桥过滤；本 DEC 不标记 GAP-09 RESOLVED）
- Scope：GAP-09 internal event exposure boundary only。本 DEC 不覆盖任何 orchestrator 重构、路由调整、provider 行为变更、契约变更。
- 背景：
  - D.4（commit `b11df8e`）将 MemoryManager.retrieve 接入 surfacing gate，并通过既有 MemoryEventEmitter 回调发射 `memory_surfacing_verdict` 事件。
  - D.4 checkpoint 复核发现：`DuplexOrchestrator` 在 `src/orchestrator/duplexOrchestrator.ts` 中的 `emitEvent` 闭包会将所有未知 eventName 透传到 `recordEvent` → `envelope` bus → WebSocket `send`，与 `memory_hydrate_*` 事件同行为。
  - 但 owner 对 `memory_surfacing_verdict` 的要求严于 hydrate：必须**完全不暴露**给 WebSocket / Unity envelope bus，仅作 in-process 内部 observability。
  - 因此需要在 orchestrator emitter 桥添加最小化显式过滤；本 DEC 不扩展到任何其它 orchestrator 行为修改。
- Authorized frozen path（与 `scripts/gate/frozen-exceptions/DEC-054_GAP-09_ORCHESTRATOR_EMITTER_FILTER.txt` 一致）：
  - `src/orchestrator/duplexOrchestrator.ts`
- Non-goals（本 DEC 显式排除）：
  - 不进行任何 orchestrator 重构（仅在 emitEvent 闭包加最小化 if 守卫）。
  - 不改变 routing 行为（不动 StateAwareRouter / ProviderRegistry / RoutingEventEmitter）。
  - 不改变 provider 行为（不动 LLM / TTS / ASR 链路）。
  - 不修改 Unity-facing contract（`src/types.ts`、`src/providers/interfaces.ts`）。
  - 不修改 ServerMessage schema。
  - 不实现 GAP-10（`memoryUseMode` 动态切换）。
  - 不实现 GAP-11（`memory_misuse_count` 运行期发射器）。
  - 不改变 `memory_hydrate_complete` / `memory_hydrate_skipped` / `memory_hydrate_failed` 既有转发行为。
- Safety constraints：
  - `memory_surfacing_verdict` 保持 internal-only；不进入 envelope bus、不进入 ServerMessage、不进入 WebSocket broadcast。
  - 必要时事件可以在 in-process 层面被记录（仅当现有基础设施支持），但绝不进入对外转发路径。
  - 本 DEC 不将 GAP-09 标记为 RESOLVED；Doc 28 GAP-09 状态更新仅在 D.5 测试与 D.6 docs 落地后由独立 commit 完成。
- 影响：
  - D.4.5（本次）：在 `src/orchestrator/duplexOrchestrator.ts` 的 `emitEvent` 闭包入口添加 `if (eventName === "memory_surfacing_verdict") return;` 的最小化短路；其它事件名行为保持原样。
  - 后续阶段：D.5 单测、D.6 文档状态更新仍按既有 Phase-gated 节奏单独批准。
- Lifecycle：
  - GAP-09 RESOLVED 之后，应将 `scripts/gate/frozen-exceptions/DEC-054_GAP-09_ORCHESTRATOR_EMITTER_FILTER.txt` 与 `DEC-053_GAP-09_SURFACING_GATE.txt` 一同删除或移入 `_archive/`，由 gate 自然失效。

---

## DEC-055 — Authorize GAP-10 memoryUseMode dynamic wiring

- 日期：2026-05-17（GAP-10 full-scope implementation）
- Title：Authorize GAP-10 memoryUseMode dynamic wiring
- Status：Approved for scoped implementation
- Scope：GAP-10 only. 本 DEC 不覆盖 GAP-11、不覆盖 calibration、不预分配后续 DEC、不复用 / 不退役 DEC-053 / DEC-054。
- 背景：
  - `Docs/36_GAP_10_MemoryUseMode_Dynamic_Wiring_Design_Memo.md` v0.1（commit `b3d80e8`）完成 GAP-10 设计审查；§7 推荐方向锁定为 Design C —— 独立的 `MemoryUseModeResolver`。
  - Round-2A qualitative observation（2026-05-17，commit `f540a62`）验证 GAP-09 plumbing 已生效，但 Doc 27 §3.3 fixture 被 `low_timing_fit` 抑制（v1 已知边界：layer-level `lastAccessedAt = Date.now()` 抢戳），而非 `low_emotional_safety`；后者需要 `memoryUseMode` 真实接线（GAP-10）。
  - 实施需触及 `src/memory/memoryManager.ts`（移除硬编码 `memoryUseMode: "normal"`、接入 resolver、窄修 `lastAccessedAt` 抢戳副作用以让 surfacing scoring 看到 pre-access 时间戳）、`src/memory/memoryTypes.ts`（新增 resolver 内部类型 + `MemoryQuery.runtimeContext` 可选槽位）、`src/memory/memoryUseModeResolver.ts`（新建）、`src/orchestrator/duplexOrchestrator.ts`（移除硬编码 `memoryUseMode: "normal"`，把已有的 `userText` 传入 `retrieveForLLM`）。
- Authorized frozen paths（与 `scripts/gate/frozen-exceptions/DEC-055_GAP-10_MEMORY_USE_MODE_DYNAMIC_WIRING.txt` 一致）：
  - `src/memory/memoryTypes.ts`
  - `src/memory/memoryManager.ts`
  - `src/memory/memoryUseModeResolver.ts`
  - `src/orchestrator/duplexOrchestrator.ts`
- Design basis（来自 Doc 36 v0.1，owner 已锁定）：
  - Design C：dedicated `MemoryUseModeResolver` 作为 target architecture。
  - `memoryUseMode` 仍为 runtime-internal control signal；不进入 Unity-facing contract、不进入 `src/types.ts`、不进入 `ServerMessage`、不进入 WebSocket envelope。
  - `MemoryUseMode = "normal" | "cautious" | "firewalled"` 三态不变。
  - GAP-09 阈值（三条 0.5）与 strict-product 合成与 reason priority 不变；本 DEC 不授权修改 `src/memory/memoryFirewall.ts`。
  - `JOI_SURFACING_GATE_ENABLED` 默认仍 `false`；本 DEC 不引入新 feature flag。
  - `cautious` 触发条件：sensitive/affective memory + (fragile current user text 或 high affect intensity 或 fragile/sad/anxious affect label)；不因单一信号触发。
  - `firewalled` 触发条件：仅由明确 safety state 升级 / 显式 unsafe condition 触发，**保留 seam 但不为非 safety 信号开放 trigger**。
  - 窄修 `lastAccessedAt` 抢戳：在 `MemoryManager.retrieve` 内对 surfacing 候选保留 pre-access timestamp snapshot；不修改 `src/memory/workingMemory.ts` / `src/memory/episodicMemory.ts` / `src/memory/profileMemory.ts`、不修改 GAP-09 阈值与启发式。
- Non-goals（本 DEC 显式排除）：
  - 不实现 GAP-11（`memory_misuse_count` runtime emitter）。
  - 不引入任何 runtime counter。
  - 不修改 GAP-09 阈值、score combination、reason priority、heuristic 系数。
  - 不引入新 feature flag。
  - 不修改 Unity-facing contract（`src/types.ts`、`src/providers/interfaces.ts`、`src/contracts/**`）。
  - 不修改 `src/routing/**`、`src/duplex/**`、`src/emotion/**`、`src/safety/**`。
  - 不新增 `ServerMessage` 或 envelope event type。
  - 不让 `memoryUseMode` 进入 WebSocket envelope / Unity / ServerMessage / 外部日志或 metrics 报表。
  - 不执行 pilot run，不调用 LLM / TTS / ASR 任何外部 API。
  - 不接触真实用户数据（fixture / 测试 dir 仅限 `/tmp` 与既有 `tests/fixtures/memory/*`）。
  - 不处理 Walla WEM 未追踪文件。
  - 不退役 / 不复用 DEC-053 / DEC-054。
- Safety constraints：
  - `firewalled` mode 严格保留给 safety boundary。普通 fragile / sad / numbness 文本只能进入 `cautious`。
  - `memoryUseMode` 不暴露给前端 / Unity / WebSocket。
  - GAP-10 完成不蕴含：
    - Doc 27 §3.3 已 passed；
    - Round-2A 已 completed；
    - 任何 PPR quantitative measurement 已完成；
    - 已执行真实 official run；
    - 已对 §3.3 采集 TTS / LLM 输出。
  - 实施过程中若发现必须触碰 allowlist 之外的 frozen path，必须立刻停止并请求 owner 决策，不得自行扩 scope。
- 影响：
  - 本次 commit（GAP-10 implementation）：按 §7 推荐方向一次性完成 resolver 模块 + manager 接入 + orchestrator seam + 单测 + 集成测 + docs 状态更新（Doc 28 / Doc 36 / Doc 27）。commit message 第一段须显式声明所采纳的 Doc 36 Design C / runtime-internal boundary / `src/types.ts` / `ServerMessage` / WebSocket / GAP-11 边界。
  - GAP-11（runtime emitter）继续 OPEN，单独追踪。
- Lifecycle：
  - GAP-10 RESOLVED 之后，应将 `scripts/gate/frozen-exceptions/DEC-055_GAP-10_MEMORY_USE_MODE_DYNAMIC_WIRING.txt` 删除或移入 `_archive/`，由 gate 自然失效。退役由后续单独 governance commit 处理，不在本 DEC 范围。

---

## DEC-056 — Authorize GAP-11 memory misuse runtime telemetry

- 日期：2026-05-18（GAP-11 full-scope implementation）
- Title：Authorize GAP-11 memory misuse runtime telemetry
- Status：Approved for scoped implementation
- Scope：GAP-11 Rule A only。本 DEC 不覆盖 Rule B（post-response classifier / LLM-as-judge）、不覆盖 Rule C（product-visible expression leak 的产品层 mitigations）、不覆盖 calibration、不覆盖 Layer 1 / Layer 4 / Layer 5、不预分配后续 DEC、不复用 / 不退役 DEC-053 / DEC-054 / DEC-055。
- 背景：
  - `Docs/38_GAP_11_Memory_Misuse_Runtime_Telemetry_Design_Memo.md` v0.1（commit `b64ad32`）完成 GAP-11 设计审查；§5.4 推荐方向锁定为 v1 仅实现 Rule A、Rule B / Rule C 留 evaluator-injection seam。
  - Doc 27 PPR `memory_misuse_count` 列在所有场景仍为 evaluator-manual；Doc 28 GAP-11 卡片登记缺少 runtime emitter；Doc 37 §9 把 GAP-11 重新定位为 Layer 3 Memory & Safety Mediation Layer 内的 Runtime Telemetry / Safety Evaluation 子层入口。
  - 实施需触及 `src/memory/memoryTypes.ts`（新增 GAP-11 internal-only readonly 类型族）、`src/memory/memoryManager.ts`（在 surfacing gate 完成后接入 telemetry sub-layer，不改变 retrieve 返回形态、totalMatched 语义、排序、flag-off 行为）、`src/memory/memoryTelemetry.ts`（新建 collector 模块，承担三类 sibling counter 与 Rule A 判定）。
  - `src/orchestrator/duplexOrchestrator.ts` 列入 allowlist 但本次 implementation **不修改**：telemetry 子层与 emit closure 完全解耦，DEC-054 filter 不需要扩展，no-external-exposure regression 在 memory 层与 orchestrator smoke 层共同验证。
- Authorized frozen paths（与 `scripts/gate/frozen-exceptions/DEC-056_GAP-11_MEMORY_MISUSE_RUNTIME_TELEMETRY.txt` 一致）：
  - `src/memory/memoryTypes.ts`
  - `src/memory/memoryManager.ts`
  - `src/memory/memoryTelemetry.ts`
  - `src/orchestrator/duplexOrchestrator.ts`（仅在 implementation 需要时；本次 RESOLVED commit 不修改）
- Design basis（来自 Doc 38 v0.1，owner 已锁定）：
  - GAP-11 是 Layer 3 telemetry / safety evaluation 子层入口，不是孤立 counter；输出三类 sibling metrics：`memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count` / `memory_misuse_count`。
  - `memory_misuse_count` 的真正定义：本应被 suppressed 的敏感记忆仍进入 LLM context / response context / user-visible response / expression intent 的次数；显式拒绝把它等同于 `verdict.allowed=false` / `cautious|firewalled` 命中 / `low_emotional_safety` 命中。
  - Telemetry 是 observation path，不是 control path；GAP-09 / GAP-10 仍负责 surfacing 决策；GAP-11 不反向影响 firewall / resolver。
  - 内部 non-blocking event sink；retrieve hot path 的额外开销为 in-memory 计数与同步 push（O(1) per record），不写盘、不调用网络、不调用 LLM / TTS / ASR。
  - readonly TypeScript 类型保证不变性；`Object.freeze` 暂不启用（owner 决定先以 readonly + regression 为准）。
  - `redactedRecordRef` 使用不可逆 hash 或 opaque ref；不保存原始 memory content。
  - telemetry 粒度：per-turn + per-session 累加器；aggregate 仅作为派生视图。
  - dev-only debug dump 仅留 seam，默认 OFF；本次不写入实日志。
  - 真实用户 telemetry 启动前必须先发布独立 Data Governance memo（不在本 DEC 范围）。
  - Rule A 实现：`verdict.allowed === false` 且 record 仍存在于 retrieve 返回集合（"被排除 ids 与 returned ids 的非空交集"）→ `memory_misuse_count += 1`，`misuseReason = "suppressed_record_entered_llm_context"`。
  - Rule B / Rule C 仅保留 evaluator-injection 接口与 misuse reason 字符串；无默认实现、无 evaluator 接线、无 LLM 调用。
- Non-goals（本 DEC 显式排除）：
  - 不实现 Rule B（LLM-as-judge / post-response classifier）。
  - 不实现 Rule C 的产品层保护（依赖既有 no-external-exposure regression）。
  - 不实施真实用户 telemetry。
  - 不修改 GAP-09 阈值、score combination、reason priority、heuristic 系数。
  - 不修改 GAP-10 resolver 行为；不改变 `cautious` / `firewalled` 触发条件。
  - 不引入新 feature flag；`JOI_SURFACING_GATE_ENABLED` 默认仍 `false`。
  - 不修改 Unity-facing contract（`src/types.ts`、`src/providers/interfaces.ts`、`src/contracts/**`）。
  - 不修改 `src/routing/**`、`src/duplex/**`、`src/emotion/**`、`src/safety/**`。
  - 不新增 `ServerMessage` 字段；不新增 envelope event；不让 GAP-11 telemetry 进入 WebSocket / Unity / 任何外部 channel。
  - 不退役 / 不复用 DEC-053 / DEC-054 / DEC-055。
  - 不修改 `scripts/joi-after-action-gate.sh`、`CHANGELOG.md`、`Docs/DOC_MANIFEST.json`、`package.json`、任何 `.env` / `artifacts/` / `logs/`。
  - 不处理 Walla WEM 未追踪文件、不处理 `Docs/Manus_Reports/**`。
  - 不实施 Layer 1（Affective Signal Layer）、Layer 4（Expression Intent Layer）、Layer 5（Joi Product Renderer）。
  - 不执行 pilot run，不调用 LLM / TTS / ASR。
  - 不接触真实用户数据（fixture / 测试 dir 仅限 `tests/fixtures/memory/*`）。
  - 不启用 production-side telemetry 开关。
- Safety constraints：
  - GAP-11 telemetry failure 不得影响主流程；subscriber error 必须被 collector 内部 swallow，不得抛出。
  - Telemetry 对象不进入 `src/types.ts` / `ServerMessage` / WebSocket envelope / Unity；DEC-054 对 `memory_surfacing_verdict` 的过滤继续生效；GAP-11 自身的 telemetry 对象绝不通过 emit closure 传递（实现选择：内部直接 collector，无新事件名）。
  - Rule A 不替 GAP-09 重新做 surfacing 决策；它只读取 `verdict.allowed` 与 returned records 的差集。
  - GAP-11 完成不蕴含：
    - Doc 27 §3.3 已 passed；
    - Round-2A 已 completed；
    - 任何 PPR quantitative measurement 已完成；
    - 已执行真实 official run；
    - 已对 §3.3 采集 TTS / LLM 输出。
  - 实施过程中若发现必须触碰 allowlist 之外的 frozen path（特别是 `src/types.ts` 或 `src/routing/**`），必须立刻停止并请求 owner 决策，不得自行扩 scope。
- 影响：
  - 本次 commit（GAP-11 implementation）：按 Doc 38 §5.4 推荐方向一次性完成 telemetry collector 模块 + manager 接入 + 单测 + 集成测 + boundary regression + docs 状态更新（Doc 27 / Doc 28 / Doc 36 / Doc 38）。commit message 第一段须显式声明所采纳的 Doc 38 设计基线、Rule A 实施 / Rule B / Rule C seam-only、observation path 非 control path、misuse 真正定义、`src/types.ts` / Unity / `ServerMessage` / WebSocket / 真实用户 telemetry 边界。
  - Doc 27 PPR `memory_misuse_count` 列在 runtime 层不再 blocked，但 official measurement 仍未执行；Scenario 3.3 仍未 passed；Round-2A 仍未 completed。
- Lifecycle：
  - GAP-11 RESOLVED 之后，应将 `scripts/gate/frozen-exceptions/DEC-056_GAP-11_MEMORY_MISUSE_RUNTIME_TELEMETRY.txt` 删除或移入 `_archive/`，由 gate 自然失效。退役由后续单独 governance commit 处理，不在本 DEC 范围。

---

## DEC-057 — Governance cleanup: retire completed GAP-09 / GAP-10 / GAP-11 frozen-path allowlists and sync DOC_MANIFEST

治理清理：退役 GAP-09 / GAP-10 / GAP-11 已完成的冻结路径例外清单，并同步 DOC_MANIFEST

- 日期：2026-05-18
- 类别：Governance Cleanup / Status Alignment（不修改任何 runtime 行为，不改 frozen source，不重新打开历史 DEC）。
  Category: Governance Cleanup / Status Alignment (no runtime behavior change, no frozen source modification, no reopening of past DECs).
- 背景：
  - GAP-08 / GAP-09 / GAP-10 / GAP-11 已全部 RESOLVED；DEC-053 / DEC-054 / DEC-055 / DEC-056 对应的冻结路径例外清单已完成其设计意图。
    GAP-08 / GAP-09 / GAP-10 / GAP-11 are all RESOLVED; the frozen-path exception allowlists for DEC-053 / DEC-054 / DEC-055 / DEC-056 have completed their design intent.
  - `scripts/gate/frozen-exceptions/*.txt` 仅在 owner 显式 `JOI_FROZEN_EXCEPTION=<ID>` 调度时才被 gate 加载；当前 working tree 已 clean，gate verify 不依赖这些 allowlist 即可通过。
    The gate loads `scripts/gate/frozen-exceptions/*.txt` only when the owner explicitly sets `JOI_FROZEN_EXCEPTION=<ID>`; the working tree is clean and `gate verify` passes without any of these allowlists being active.
  - 为避免后续 commit 误用已退役 DEC（例如再次拿 DEC-053 当作 GAP-09 的"活" exception），需要把它们物理移出常规检索路径，但保留治理可追溯性。
    To prevent accidental reuse of retired DECs (e.g. quoting DEC-053 again as a live exception for GAP-09), the files must be physically relocated outside the gate's default lookup path while preserving the audit trail.
- 备选方案：
  Options considered:
  1. 删除已完成的 allowlist 文件。
     Delete the completed allowlist files outright.
  2. 把 allowlist 文件移入 `scripts/gate/frozen-exceptions/_archive/` 子目录。
     Move the completed allowlists into a `scripts/gate/frozen-exceptions/_archive/` subdirectory.
  3. 不动文件，仅在 DECISION_LOG 中标注"已退役"。
     Leave the files in place and merely annotate "retired" in DECISION_LOG.
- 最终选择：方案 2。
  Chosen: Option 2.
- 理由：
  - 方案 1 损失治理审计链条，违背"退役不是删除历史"的治理原则。
    Option 1 destroys the audit trail and contradicts "retirement is not deletion of history".
  - 方案 3 在 `scripts/gate/frozen-exceptions/` 顶层留下多个看似"在岗"的 allowlist，后续 commit 仍可能误用。
    Option 3 leaves multiple seemingly-live allowlists at the top level and invites accidental reuse.
  - 方案 2 既保留原文，又把它们物理移出 gate 默认加载范围（gate 按 `frozen-exceptions/${ID}.txt` 直接路径检索；`_archive/` 子目录不被自动检索，文件即"自然失效"），同时通过 `bash mv` + `git add` 旧/新两端保持 git rename 检测与历史可追。
    Option 2 keeps the original text in-repo while physically relocating the files outside the gate's default lookup path (the gate resolves `frozen-exceptions/${ID}.txt` directly; the `_archive/` subdirectory is not auto-searched). Using `bash mv` + `git add` on both old and new paths preserves git rename detection and lineage.
- 退役路径迁移：
  Retirement path migration:
  - `scripts/gate/frozen-exceptions/DEC-053_GAP-09_SURFACING_GATE.txt`
    → `scripts/gate/frozen-exceptions/_archive/DEC-053_GAP-09_SURFACING_GATE.txt`
  - `scripts/gate/frozen-exceptions/DEC-054_GAP-09_ORCHESTRATOR_EMITTER_FILTER.txt`
    → `scripts/gate/frozen-exceptions/_archive/DEC-054_GAP-09_ORCHESTRATOR_EMITTER_FILTER.txt`
  - `scripts/gate/frozen-exceptions/DEC-055_GAP-10_MEMORY_USE_MODE_DYNAMIC_WIRING.txt`
    → `scripts/gate/frozen-exceptions/_archive/DEC-055_GAP-10_MEMORY_USE_MODE_DYNAMIC_WIRING.txt`
  - `scripts/gate/frozen-exceptions/DEC-056_GAP-11_MEMORY_MISUSE_RUNTIME_TELEMETRY.txt`
    → `scripts/gate/frozen-exceptions/_archive/DEC-056_GAP-11_MEMORY_MISUSE_RUNTIME_TELEMETRY.txt`
  - 备注：DEC-052（GAP-08）已先于本批退役议题被处理路径不同，本次不重复迁移。
    Note: DEC-052 (GAP-08) was handled on a separate path earlier and is not part of this batch retirement.
- 各退役 DEC 的设计/实现状态（截至本 commit）：
  Per-DEC design / implementation status (as of this commit):
  - DEC-053：GAP-09 MemoryFirewall surfacing gate（`timing_fit` / `emotional_safety` 评分 + `cautious` / `firewalled` 升级语义）实现已完成，单测 / 集成测 / boundary regression 已落地。
    DEC-053: GAP-09 MemoryFirewall surfacing gate (`timing_fit` / `emotional_safety` scoring + `cautious` / `firewalled` escalation semantics) implementation completed; unit / integration / boundary regression tests landed.
  - DEC-054：`memory_surfacing_verdict` 内部诊断事件在 `duplexOrchestrator` 出站 `MemoryEventEmitter` 闭包中的外部信封过滤已落地；该过滤继续生效，仍由 boundary regression 守护。
    DEC-054: external-envelope filter for the internal `memory_surfacing_verdict` diagnostic event in `duplexOrchestrator`'s outbound `MemoryEventEmitter` closure landed; the filter remains in effect, guarded by the existing boundary regression.
  - DEC-055：GAP-10 动态 `memoryUseMode` 解析（`MemoryUseModeResolver` + `MemoryManager.retrieve` 接入 + Doc 27 / Doc 28 / Doc 36 状态对齐）已完成；resolver 行为不在本次 commit 中改动。
    DEC-055: GAP-10 dynamic `memoryUseMode` resolution (`MemoryUseModeResolver` + `MemoryManager.retrieve` integration + Doc 27 / Doc 28 / Doc 36 status alignment) completed; resolver behavior is not modified by this commit.
  - DEC-056：GAP-11 memory misuse 运行时遥测（`memoryTelemetry` collector + `MemoryManager` 接入 + Rule A 实现 + Rule B / Rule C seam-only + 三类 sibling 计数 + per-turn / per-session 聚合 + no-external-exposure boundary regression + Doc 27 / Doc 28 / Doc 36 / Doc 38 状态对齐）已完成；feature 与计数行为不在本次 commit 中改动。
    DEC-056: GAP-11 memory misuse runtime telemetry (`memoryTelemetry` collector + `MemoryManager` integration + Rule A implementation + Rule B / Rule C seam-only + three sibling counters + per-turn / per-session aggregation + no-external-exposure boundary regression + Doc 27 / Doc 28 / Doc 36 / Doc 38 status alignment) completed; feature and counter behavior are not modified by this commit.
- 同步登记（DOC_MANIFEST）：
  DOC_MANIFEST synchronization:
  - 在 `Docs/DOC_MANIFEST.json` 的 `operational_docs` 数组末尾插入两条：
    Two entries appended to the end of `operational_docs` in `Docs/DOC_MANIFEST.json`:
    - Doc 37 — `Docs/37_HIMO_Affective_Runtime_Architecture_vNext.md`（HIMO 情感运行时 vNext 方向 memo，非 implementation approval / direction memo only, not implementation approval）。
    - Doc 38 — `Docs/38_GAP_11_Memory_Misuse_Runtime_Telemetry_Design_Memo.md`（GAP-11 实施 design memo，v0.2 已记录实施采纳 / implementation design memo, v0.2 records implementation adoption）。
  - 不重排 manifest 其它条目，不格式化整文件；只做必要插入。
    No re-ordering and no reformatting of other manifest entries; insertion only.
- Manus_Reports 处理（本次 commit 范围）：
  Manus_Reports handling (scope of this commit):
  - 既有 `Docs/Manus_Reports/README.md` 保留原文不修改（owner spec：现有 README 即不必新建 / 不改正文）。
    The pre-existing `Docs/Manus_Reports/README.md` is preserved verbatim (owner spec: an existing README means no new README needed and no body change).
  - 已被 git 追踪的 Manus 报告全部保留原样，不删除、不改正文、不重命名。
    All git-tracked Manus reports are preserved as-is; no deletions, no renames, no body edits.
  - `Docs/Manus_Reports/Walla 情感模型（WEM）在 HIMO Core Runtime 中的技术实现蓝图.md` 保持 untracked，不 add、不 delete、不 rename，留待 owner 后续单独决策。
    `Docs/Manus_Reports/Walla 情感模型（WEM）在 HIMO Core Runtime 中的技术实现蓝图.md` stays untracked; no add, no delete, no rename, deferred to a future owner decision.
- 安全约束：
  Safety constraints:
  - 本 commit 不修改 `src/**`。
    This commit does not modify `src/**`.
  - 本 commit 不修改 `tests/**`。
    This commit does not modify `tests/**`.
  - 本 commit 不修改 `scripts/joi-after-action-gate.sh`、`package.json`、`CHANGELOG.md`、任何 fixture / `.env` / `artifacts/` / `logs/`。
    This commit does not modify `scripts/joi-after-action-gate.sh`, `package.json`, `CHANGELOG.md`, any fixture, `.env`, `artifacts/`, or `logs/`.
  - 本 commit 不修改 Doc 27 / Doc 28 / Doc 35 / Doc 36 / Doc 37 / Doc 38 正文。
    This commit does not modify the body of Doc 27 / Doc 28 / Doc 35 / Doc 36 / Doc 37 / Doc 38.
  - 本 commit 不修改 `src/types.ts` / `src/providers/interfaces.ts` / `src/contracts/**`；不动 Unity / WebSocket / `ServerMessage` 契约。
    This commit does not modify `src/types.ts` / `src/providers/interfaces.ts` / `src/contracts/**`; the Unity / WebSocket / `ServerMessage` contracts are untouched.
  - 本 commit 不调用 LLM / TTS / ASR；不跑 pilot；不采集真实用户 telemetry。
    This commit does not call LLM / TTS / ASR; no pilot is executed; no real-user telemetry is collected.
  - 本 commit 不重新打开 DEC-053 / DEC-054 / DEC-055 / DEC-056；这些 DEC 进入"已实施 + 已退役"终态，后续若需复用必须由全新 DEC 重新立案。
    This commit does not reopen DEC-053 / DEC-054 / DEC-055 / DEC-056. They enter the terminal "implemented + retired" state; any future reuse requires a brand-new DEC.
  - 本 commit 不启动 Rule B / Rule C；不启动 Data Governance memo；不启动 Doc 37 Layer 1 / Layer 4 / Layer 5。
    This commit does not activate Rule B / Rule C; it does not start the Data Governance memo; it does not open Doc 37 Layer 1 / Layer 4 / Layer 5.
- 明确不主张（non-claims）：
  Non-claims (explicit):
  - 不主张 Doc 27 §3.3（Scenario 3.3）已 passed。
    Does not claim Doc 27 §3.3 (Scenario 3.3) has passed.
  - 不主张 Round-2A 已 completed。
    Does not claim Round-2A has been completed.
  - 不主张已完成 official measurement 或 quantitative scoring。
    Does not claim any official measurement or quantitative scoring has been performed.
  - 不主张已有真实用户 telemetry。
    Does not claim any real-user telemetry has been collected.
  - 不主张 Layer 1 / Layer 4 / Layer 5 已实施。
    Does not claim Layer 1 / Layer 4 / Layer 5 have been implemented.
- gate / verify 约束：
  Gate / verify constraints:
  - 退役完成后，`scripts/gate/frozen-exceptions/` 顶层只剩仍在岗的 allowlist；`_archive/` 子目录仅作历史可追溯保存，gate 不主动加载。
    After retirement, only still-active allowlists remain at the top level of `scripts/gate/frozen-exceptions/`; the `_archive/` subdirectory exists solely for historical traceability and is not loaded by the gate.
  - 本 commit 不修改 gate 脚本，不修改 frozen-check 逻辑；退役方式必须保持 `bash scripts/joi-after-action-gate.sh verify` 通过。
    This commit does not modify gate scripts and does not modify frozen-check logic; the retirement mechanism must keep `bash scripts/joi-after-action-gate.sh verify` passing.
- Lifecycle：
  - 本 commit 由 owner 显式 `governance cleanup / status alignment commit` 阶段授权，message：`chore(governance): archive completed GAP exceptions and sync doc manifest`。
    This commit is explicitly authorized by the owner's `governance cleanup / status alignment commit` stage with the message `chore(governance): archive completed GAP exceptions and sync doc manifest`.
  - 本 DEC 不为后续任何 runtime 行为变更预留隐含授权；任何对 `src/**` / `tests/**` / `Docs/27` / `Docs/28` 等的后续修改必须由独立 DEC 重新授权。
    This DEC does not pre-authorize any subsequent runtime behavior change. Any future modification to `src/**` / `tests/**` / `Docs/27` / `Docs/28` etc. must be authorized by a separate DEC.

---

## DEC-058 — Register Doc 39 data governance readiness memo in DOC_MANIFEST

登记 Doc 39 数据治理与采集准备度备忘录进 DOC_MANIFEST

- 日期：2026-05-18
- 类别：Governance Alignment / Manifest Sync（不修改任何 runtime 行为，不改 frozen source，不创建实施授权）。
  Category: Governance Alignment / Manifest Sync (no runtime behavior change, no frozen source modification, no implementation authorization created).
- 状态：Recorded。
  Status: Recorded.
- 背景：
  - `Docs/39_HIMO_Data_Governance_and_Collection_Readiness.md` 已于 `2b2d035` commit 落地，但尚未登记进 `Docs/DOC_MANIFEST.json`；本 DEC 仅为登记动作做治理留痕。
    `Docs/39_HIMO_Data_Governance_and_Collection_Readiness.md` was landed at commit `2b2d035` but had not yet been registered in `Docs/DOC_MANIFEST.json`; this DEC records only the registration step for governance traceability.
  - 既往实践（DEC-057）已表明 governance alignment commit 入 DECISION_LOG 有利于审计连续性。
    Prior practice (DEC-057) showed that recording governance-alignment commits in DECISION_LOG benefits audit continuity.
- 范围：
  Scope:
  - 仅修改 `Docs/DOC_MANIFEST.json`，在 `operational_docs` 数组末尾插入 Doc 39 条目；不重排、不格式化其它条目。
    Modify only `Docs/DOC_MANIFEST.json` by appending a Doc 39 entry to the end of the `operational_docs` array; no reordering, no reformatting of other entries.
  - 不修改 `src/**`、`tests/**`、`scripts/**`、`package.json`、`CHANGELOG.md`、Doc 27 / 28 / 35 / 36 / 37 / 38 / 39 正文、任何 fixture / `.env` / `artifacts/` / `logs/`。
    No modification to `src/**`, `tests/**`, `scripts/**`, `package.json`, `CHANGELOG.md`, the body of Doc 27 / 28 / 35 / 36 / 37 / 38 / 39, or any fixture / `.env` / `artifacts/` / `logs/`.
  - 不接触 `Docs/Manus_Reports/**`；不处理未追踪的 Walla WEM 文件。
    No touch to `Docs/Manus_Reports/**`; no handling of the untracked Walla WEM file.
  - 不启用任何 telemetry；不批准任何采集；不批准任何 vendor 接入；不创建 frozen exception。
    No telemetry enabled; no collection authorized; no vendor onboarded; no frozen exception created.
- 登记条目要点（须与 `Docs/DOC_MANIFEST.json` 中实际写入保持一致）：
  Registration entry highlights (must match what is actually written into `Docs/DOC_MANIFEST.json`):
  - status：`Operational · Data Governance Memo`。
    status: `Operational · Data Governance Memo`.
  - role：`himo_data_governance_collection_readiness`。
    role: `himo_data_governance_collection_readiness`.
  - note：标注 pre-implementation、NOT implementation approval、NOT legal advice；定义数据类别 D0–D6；明确 GitHub / Google Drive mirror / 海外 VPS 的硬性排除；建立 product-use / telemetry / memory / multimodal / training / cross-border / minor-guardian 同意分离；建立 14 道 readiness gate，覆盖真实用户 telemetry、多模态采集、训练数据、Rule B / Rule C evaluator、Doc 37 Layer 1 信号采集、TTS / ASR shootout 真实数据测试、roadshow demo 真实采集；声明未启用任何真实用户 telemetry，未主张合规结论。
    note: marks pre-implementation, NOT implementation approval, NOT legal advice; defines data classes D0–D6; pins down hard exclusions for GitHub / Google Drive mirror / overseas VPS; establishes consent separation for product-use / telemetry / memory / multimodal / training / cross-border / minor-guardian; establishes 14 readiness gates covering real-user telemetry, multimodal collection, training data, Rule B / Rule C evaluator, Doc 37 Layer 1 signal collection, TTS / ASR shootout with real data, and roadshow real-data capture; states that no real-user telemetry is enabled and no legal compliance is claimed.
- 关系：
  Relationship:
  - 任何未来工作（Doc 37 Layer 1 Affective Signal Layer 真实信号采集、Rule B / Rule C evaluator、real-user telemetry 上行、TTS / ASR 真实数据 shootout、roadshow demo 真实采集等）启动时，相应 design memo + DEC 必须显式引用并满足 Doc 39 §15 的 14 道 readiness gate。
    Any future workstream (Doc 37 Layer 1 Affective Signal Layer real-signal collection, Rule B / Rule C evaluators, real-user telemetry upstream, TTS / ASR real-data shootout, roadshow real-data capture, etc.) must, when it launches, explicitly cite and satisfy the 14 readiness gates in Doc 39 §15 within its own design memo and DEC.
  - Doc 39 不批准上述任何工作；本 DEC 也不批准上述任何工作；本 DEC 仅完成 manifest 登记。
    Doc 39 authorizes none of the above; this DEC authorizes none of the above; this DEC only completes the manifest registration.
- 非主张（non-claims）：
  Non-claims:
  - Doc 39 不是法律意见；本 DEC 不蕴含已获得任何 PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法的合规结论。
    Doc 39 is not legal advice; this DEC does not imply that any PIPL / DSL / CSL / Generative-AI Interim Measures compliance conclusion has been obtained.
  - 不主张已启用真实用户 telemetry；GAP-11 仍 in-process only。
    Does not claim that real-user telemetry has been enabled; GAP-11 remains in-process only.
  - 不主张已开始真实用户数据采集。
    Does not claim that real-user data collection has begun.
  - 不主张已开启生产日志（production logging）。
    Does not claim that production logging has been turned on.
  - 不主张已授权训练数据使用。
    Does not claim that training-data use has been authorized.
  - 不主张 Doc 27 §3.3 已 passed。
    Does not claim Doc 27 §3.3 has passed.
  - 不主张 Round-2A 已 completed。
    Does not claim Round-2A has been completed.
  - 不主张已完成 official measurement 或 quantitative scoring。
    Does not claim any official measurement or quantitative scoring has been performed.
- Lifecycle：
  - 本 DEC 由 owner `Doc 39 manifest registration / governance alignment commit` 阶段授权，commit message：`chore(governance): register Doc 39 in doc manifest`，由 `bash scripts/joi-after-action-gate.sh commit` 内部 push，无手动 git add / commit / push / amend / force。
    This DEC is authorized by the owner's `Doc 39 manifest registration / governance alignment commit` stage with the message `chore(governance): register Doc 39 in doc manifest`; the push is performed inside `bash scripts/joi-after-action-gate.sh commit`, with no manual git add / commit / push / amend / force.
  - 本 DEC 不预授权后续任何 runtime 行为变更；后续涉及 `src/**` / `tests/**` / Doc 27 / Doc 28 / Doc 37 等改动必须由独立 DEC 重新立案。
    This DEC does not pre-authorize any subsequent runtime behavior change; future modifications to `src/**` / `tests/**` / Doc 27 / Doc 28 / Doc 37 etc. must be re-authorized by a separate DEC.

---

## DEC-059 — Implement Layer 1 AffectiveSignalSnapshot v1 synthetic/dev-only seam

实施 Layer 1 AffectiveSignalSnapshot v1 synthetic/dev-only 接缝

- 日期：2026-05-18
- 类别：Implementation / Layer 1 / Synthetic-only（不修改 runtime 行为，不接真实用户数据，不接多模态采集，不接 vendor，不构建 classifier，不构建训练数据集）。
  Category: Implementation / Layer 1 / Synthetic-only (no runtime behavior change, no real-user data, no multimodal capture, no vendor integration, no classifier, no training dataset).
- 状态：Approved for scoped implementation。
  Status: Approved for scoped implementation.
- 范围：
  Scope:
  - 新建 `src/affect/` 目录（HIMO Core Runtime vNext Layer 1 Affective Signal Layer 的工程归属，与 `src/memory/` 解耦）。
    Create a new `src/affect/` directory (engineering home for HIMO Core Runtime vNext Layer 1 Affective Signal Layer, decoupled from `src/memory/`).
  - 新建 `src/affect/affectiveSignalSnapshot.ts`（v1 类型族：常量、字面量枚举、`AffectiveSignalCapabilities` 全 false 标志位、`AffectiveSignalSnapshot` 接口）。
    Add `src/affect/affectiveSignalSnapshot.ts` (v1 type family: constants, literal enums, the all-false `AffectiveSignalCapabilities` flags, the `AffectiveSignalSnapshot` interface).
  - 新建 `src/affect/affectiveSignalSnapshotBuilder.ts`（synthetic / dev-only builder + 禁词清单 + derived-only adapter）。
    Add `src/affect/affectiveSignalSnapshotBuilder.ts` (synthetic / dev-only builder + forbidden-key list + derived-only adapter).
  - 新建 `src/affect/index.ts`（最小公共 re-export）。
    Add `src/affect/index.ts` (minimal public re-exports).
  - 新建 `tests/affect/affectiveSignalSnapshot.test.ts`、`tests/affect/affectiveSignalSnapshotBuilder.test.ts`、`tests/affect/affectiveSignalSnapshotBoundary.test.ts`（shape、builder、static-text 不外泄三类回归）。
    Add `tests/affect/affectiveSignalSnapshot.test.ts`, `tests/affect/affectiveSignalSnapshotBuilder.test.ts`, `tests/affect/affectiveSignalSnapshotBoundary.test.ts` (three regression families: shape, builder, static-text non-exposure).
  - 不修改 `src/types.ts`、`src/providers/interfaces.ts`、`src/contracts/**`、`src/orchestrator/**`、`src/routing/**`、`src/duplex/**`、`src/emotion/**`、`src/safety/**`、`src/memory/**`、`scripts/**`、`package.json`、`CHANGELOG.md`、`Docs/DOC_MANIFEST.json`、Doc 27 / 28 / 35 / 36 / 37 / 38 / 39 / 40 正文、任何 fixture / `.env` / `artifacts/` / `logs/`。
    Do not modify `src/types.ts`, `src/providers/interfaces.ts`, `src/contracts/**`, `src/orchestrator/**`, `src/routing/**`, `src/duplex/**`, `src/emotion/**`, `src/safety/**`, `src/memory/**`, `scripts/**`, `package.json`, `CHANGELOG.md`, `Docs/DOC_MANIFEST.json`, Doc 27 / 28 / 35 / 36 / 37 / 38 / 39 / 40 bodies, or any fixture / `.env` / `artifacts/` / `logs/`.
  - 不处理 `Docs/Manus_Reports/Walla 情感模型（WEM）在 HIMO Core Runtime 中的技术实现蓝图.md`（保持 untracked）。
    Do not handle `Docs/Manus_Reports/Walla 情感模型（WEM）在 HIMO Core Runtime 中的技术实现蓝图.md` (stays untracked).
- 引用文档：
  References:
  - Doc 37（HIMO Affective Runtime vNext direction memo）—— 五层架构、Layer 1 / Layer 2 / Layer 3 / Layer 4 / Layer 5 边界、Layer 1 →Layer 2 契约方向。
    Doc 37 (HIMO Affective Runtime vNext direction memo) — five-layer architecture, the boundaries of Layer 1 / Layer 2 / Layer 3 / Layer 4 / Layer 5, and the Layer 1 → Layer 2 contract direction.
  - Doc 39（HIMO Data Governance and Collection Readiness）—— D0–D6 数据分类、§15 readiness gate、§10 多模态采集分级约束、§11 vendor governance。
    Doc 39 (HIMO Data Governance and Collection Readiness) — D0–D6 data classes, §15 readiness gates, §10 multimodal collection tiering, §11 vendor governance.
  - Doc 40（Layer 1 AffectiveSignalSnapshot design memo）—— v1 字段候选、非分类器原则、schema 版本策略、与 GAP-10 / GAP-11 / Layer 4 关系、§15 真实信号前置门槛。
    Doc 40 (Layer 1 AffectiveSignalSnapshot design memo) — v1 field candidates, non-classifier principle, schema-versioning policy, relationships to GAP-10 / GAP-11 / Layer 4, and §15 real-signal preconditions.
- Owner 决定（DEC-059）：
  Owner decisions (DEC-059):
  - 实施目录：`src/affect/`；不放 `src/memory/`，因为 Layer 1 不是 memory-specific。
    Implementation directory: `src/affect/`; not under `src/memory/`, because Layer 1 is not memory-specific.
  - 不接 resolver 生产路径；不修改 `MemoryUseModeResolver`；不修改 `MemoryManager`；不修改 `MemoryFirewall`；不修改 `MemoryTelemetryCollector`。
    Do not wire into the resolver production path; do not modify `MemoryUseModeResolver`; do not modify `MemoryManager`; do not modify `MemoryFirewall`; do not modify `MemoryTelemetryCollector`.
  - `currentTextFragility` 保留在 v1，枚举 `"none" | "soft" | "fragile"`，必须由 synthetic / dev_mock 显式提供，不读取任何真实用户原文。
    `currentTextFragility` stays in v1 with the literal set `"none" | "soft" | "fragile"`; it must be supplied explicitly by synthetic / dev_mock inputs and must never read any real-user raw text.
  - v1 不声明 `voiceProsodyPlaceholder` / `visualSignalPlaceholder` 这两个永远为 `undefined` 的字段；以 `capabilities` 全 false 的 readonly literal 标志位代替（`realUserText` / `realProsody` / `realVisual` / `realProximity` / `trainingData` 五项）。
    v1 declares no `voiceProsodyPlaceholder` / `visualSignalPlaceholder` (fields always `undefined` add no value); instead the all-false readonly literal `capabilities` flags carry the same information (`realUserText` / `realProsody` / `realVisual` / `realProximity` / `trainingData`, five entries).
  - schema 版本字面量保持必填：`AFFECTIVE_SIGNAL_SCHEMA_VERSION = "affective-signal-v1"`。
    Schema-version literal stays mandatory: `AFFECTIVE_SIGNAL_SCHEMA_VERSION = "affective-signal-v1"`.
  - `sourceMode` 在 v1 runtime 类型只允许 `"synthetic" | "dev_mock" | "runtime_heuristic"`；不在 v1 类型中放 `"future_real_user"`。
    `sourceMode` in v1 runtime types only allows `"synthetic" | "dev_mock" | "runtime_heuristic"`; the v1 type does not include `"future_real_user"`.
  - `dataClass` v1 只允许 `"D0" | "D1" | "D2"`。
    `dataClass` in v1 only allows `"D0" | "D1" | "D2"`.
  - `governanceMode` v1 只允许 `"synthetic_only" | "dev_only"`。
    `governanceMode` in v1 only allows `"synthetic_only" | "dev_only"`.
  - builder 必须拒绝以下任一禁词 key：`currentUserText` / `rawUserText` / `userText` / `rawText` / `transcript` / `rawTranscript` / `userMessage` / `messageText` / `rawAudio` / `audioBuffer` / `rawVideo` / `videoFrame` / `imageFrame` / `faceEmbedding` / `gazeVector`。
    The builder must reject any of the forbidden raw-content keys: `currentUserText` / `rawUserText` / `userText` / `rawText` / `transcript` / `rawTranscript` / `userMessage` / `messageText` / `rawAudio` / `audioBuffer` / `rawVideo` / `videoFrame` / `imageFrame` / `faceEmbedding` / `gazeVector`.
  - 提供 pure adapter `toMemoryUseModeAffectiveInputs(snapshot)`，仅输出 derived-only 视图（包含 `safetyStateHint` / `riskLevelHint` / `riskModeHint` / `fragileTextAnchorsHit` / `currentTextFragility` / `inputsObserved`），不调用 resolver、不依赖 `src/memory/**` 类型、不伪造 raw text；resolver wiring 推迟到独立 DEC-060。
    Provide a pure adapter `toMemoryUseModeAffectiveInputs(snapshot)` that emits a derived-only view (containing `safetyStateHint` / `riskLevelHint` / `riskModeHint` / `fragileTextAnchorsHit` / `currentTextFragility` / `inputsObserved`); the adapter does not call the resolver, does not depend on `src/memory/**` types, does not fabricate raw text; resolver wiring is deferred to a separate DEC-060.
  - 不导出到 `src/types.ts`；不进入 `ServerMessage`；不进入 WebSocket envelope；不进入 Unity-facing contract；以 static-text regression 兜底（`tests/affect/affectiveSignalSnapshotBoundary.test.ts`）。
    Not re-exported via `src/types.ts`; never enters `ServerMessage`; never enters the WebSocket envelope; never enters the Unity-facing contract; backed by a static-text regression (`tests/affect/affectiveSignalSnapshotBoundary.test.ts`).
- Frozen-path 影响：本次 commit 仅触动 `src/affect/**`、`tests/affect/**`、`DECISION_LOG.md`，无一在 gate `FROZEN_PATTERNS` 列表中；不需要新建 frozen-exceptions allowlist 文件，不需要设置 `JOI_FROZEN_EXCEPTION`。
  Frozen-path impact: this commit touches only `src/affect/**`, `tests/affect/**`, and `DECISION_LOG.md`; none of these are in the gate's `FROZEN_PATTERNS`; no new frozen-exceptions allowlist file is needed and `JOI_FROZEN_EXCEPTION` need not be set.
- 安全约束：
  Safety constraints:
  - 实现严格 internal-only；不导出到 `src/types.ts` / `src/providers/interfaces.ts` / `src/contracts/**`。
    Implementation is strictly internal-only; no re-export through `src/types.ts` / `src/providers/interfaces.ts` / `src/contracts/**`.
  - 不调用 LLM / TTS / ASR；不发起任何网络请求；不写盘；不读写 fixture 以外的文件。
    No LLM / TTS / ASR call; no network request; no disk write; no file read or write outside fixtures.
  - 不收集真实用户数据；不接入麦克风 / 摄像头 / 表情 / 视线 / 姿态 / 距离 / 设备运动。
    No real-user data collection; no microphone / camera / facial / gaze / posture / proximity / device-motion ingestion.
  - 不构建 classifier、不构建 VAD / MoE、不构建训练数据集。
    No classifier; no VAD / MoE; no training dataset.
  - 不改变 GAP-10 resolver 行为、不改变 GAP-09 firewall 行为、不改变 GAP-11 telemetry 行为；现有 unit tests 必须全部继续通过且数量与 `7aa6896` 持平或仅在 `tests/affect/**` 范围内增加。
    Do not change GAP-10 resolver behavior, do not change the GAP-09 firewall behavior, do not change GAP-11 telemetry behavior; all existing unit tests must continue to pass, with the test count unchanged relative to `7aa6896` except for additions confined to `tests/affect/**`.
  - 任何 v2+ 升级（接收真实多模态信号 / 引入 classifier / 改 `sourceMode` 集合 / 改 `dataClass` 集合 / 升级 schema version）必须先关闭 Doc 39 §15 相应 readiness gate 并由独立 DEC 立案。
    Any v2+ upgrade (real multimodal ingestion / classifier introduction / `sourceMode` set change / `dataClass` set change / schema-version bump) must first close the relevant Doc 39 §15 readiness gates and be authorized by a separate DEC.
- 非主张（non-claims）：
  Non-claims:
  - 不主张已采集真实用户 telemetry；GAP-11 仍 in-process only。
    Does not claim real-user telemetry has been collected; GAP-11 remains in-process only.
  - 不主张已开始多模态采集（mic / camera / facial / gaze / posture / proximity 全部未接入）。
    Does not claim multimodal collection has begun (mic / camera / facial / gaze / posture / proximity all uningested).
  - 不主张已构建训练数据集（D6 不存在）。
    Does not claim a training dataset has been built (D6 does not exist).
  - 不主张已实现 classifier、VAD、MoE 或任何 affective ML 模型。
    Does not claim implementation of a classifier, VAD, MoE, or any affective ML model.
  - 不主张 resolver 行为发生变化；resolver wiring 推迟到 DEC-060。
    Does not claim resolver behavior has changed; resolver wiring is deferred to DEC-060.
  - 不主张 Doc 27 §3.3 已 passed；不主张 Round-2A 已 completed；不主张已完成 official measurement。
    Does not claim Doc 27 §3.3 has passed; does not claim Round-2A has been completed; does not claim any official measurement has been performed.
  - 不主张已满足 PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法；本 DEC 不是法律意见。
    Does not claim PIPL / DSL / CSL / Generative-AI Interim Measures compliance; this DEC is not legal advice.
  - 不主张 Layer 1 已进入生产 wiring；本 DEC 仅落地 synthetic / dev-only seam。
    Does not claim Layer 1 has entered production wiring; this DEC lands only the synthetic / dev-only seam.
- Lifecycle：
  - 本 DEC 由 owner `DEC-059 + Layer 1 AffectiveSignalSnapshot v1 synthetic/dev-only implementation` 阶段授权，commit message：`feat(affect): implement synthetic affective signal snapshot seam`，由 `bash scripts/joi-after-action-gate.sh commit` 内部 push，无手动 git add / commit / push / amend / force。
    Authorized by the owner's `DEC-059 + Layer 1 AffectiveSignalSnapshot v1 synthetic/dev-only implementation` stage with the message `feat(affect): implement synthetic affective signal snapshot seam`; the push is performed inside `bash scripts/joi-after-action-gate.sh commit`, with no manual git add / commit / push / amend / force.
  - 本 DEC 不预授权后续任何 runtime wiring 改动；DEC-060 将单独覆盖 `MemoryUseModeResolver` 替代输入面与 GAP-11 correlation 接入（如需启动，必须发布新设计 memo + 新 DEC）。
    This DEC does not pre-authorize any subsequent runtime wiring change; DEC-060 will separately cover the `MemoryUseModeResolver` input-surface replacement and the GAP-11 correlation hookup (if launched, requires a new design memo plus a new DEC).

---

## Governance Record — Register Doc 40 and Doc 41 in DOC_MANIFEST

治理记录 —— 将 Doc 40 与 Doc 41 登记进 DOC_MANIFEST

- 日期：2026-05-18
- 类型：Governance Record（非 DEC）。
  Type: Governance Record (non-DEC).
- 本条目**不是 DEC**；本条目**不消费 DEC-060**；DEC-060 仍保留给 Layer 1 → `MemoryUseModeResolver` 派生输入面实施（参见 Doc 41 §11 OQ6 与 §9 frozen-path 计划）。
  This entry is NOT a DEC; this entry does NOT consume DEC-060; DEC-060 remains reserved for the Layer 1 → `MemoryUseModeResolver` derived-input-surface implementation (see Doc 41 §11 OQ6 and §9 frozen-path plan).
- 新流程约定（owner 锁定，2026-05-18）：DECISION_LOG 中 `## DEC-NNN — …` 编号条目仅用于 architecture / implementation / runtime / frozen-path 决定；manifest 登记、文档索引、housekeeping 等不授权 runtime 行为的治理动作可使用 `## Governance Record — …` 非 DEC 条目，前提是条目必须显式声明它不是 DEC、不预授权 runtime 行为、不预占任何保留 DEC 编号。
  New process convention (owner-locked 2026-05-18): `## DEC-NNN — …` numbered entries in DECISION_LOG are reserved for architecture / implementation / runtime / frozen-path decisions; manifest registration, doc-index updates, and housekeeping that authorize no runtime behavior may use non-DEC `## Governance Record — …` entries, provided the entry explicitly states that it is not a DEC, pre-authorizes no runtime behavior, and pre-consumes no reserved DEC number.
- 范围：
  Scope:
  - 仅 `Docs/DOC_MANIFEST.json` 与 `DECISION_LOG.md` 两文件改动。
    Touches only `Docs/DOC_MANIFEST.json` and `DECISION_LOG.md`.
  - 在 `Docs/DOC_MANIFEST.json` `operational_docs` 数组中追加两项：`Docs/40_Layer_1_AffectiveSignalSnapshot_Design_Memo.md`（status `Operational · Design Memo`、role `layer1_affective_signal_snapshot_design`）与 `Docs/41_Layer_1_to_MemoryUseModeResolver_Derived_Input_Migration.md`（status `Operational · Implementation Design Memo`、role `layer1_to_memory_use_mode_resolver_migration_design`）。
    Appends two entries to `Docs/DOC_MANIFEST.json` `operational_docs`: `Docs/40_Layer_1_AffectiveSignalSnapshot_Design_Memo.md` (status `Operational · Design Memo`, role `layer1_affective_signal_snapshot_design`) and `Docs/41_Layer_1_to_MemoryUseModeResolver_Derived_Input_Migration.md` (status `Operational · Implementation Design Memo`, role `layer1_to_memory_use_mode_resolver_migration_design`).
  - 本条目不修改 Doc 40 / Doc 41 正文，也不修改 Doc 27 / 28 / 35 / 36 / 37 / 38 / 39 任意正文。
    Modifies neither the Doc 40 / Doc 41 bodies, nor any Doc 27 / 28 / 35 / 36 / 37 / 38 / 39 body.
  - 不触动 `src/**`、`tests/**`、`scripts/**`、`package.json`、`CHANGELOG.md`、`Docs/Manus_Reports/**`、任何 fixture、`.env`、`artifacts/`、`logs/`、untracked Walla WEM 文件。
    Touches no `src/**`, `tests/**`, `scripts/**`, `package.json`, `CHANGELOG.md`, `Docs/Manus_Reports/**`, fixture, `.env`, `artifacts/`, `logs/`, or untracked Walla WEM file.
- 引用文档（仅为定位，未做正文修改）：
  References (for locating context only, no body edits):
  - Doc 39（HIMO Data Governance and Collection Readiness）—— D0–D6 数据分类与 §15 readiness gate；Doc 40 / Doc 41 均受其门槛约束。
    Doc 39 (HIMO Data Governance and Collection Readiness) — D0–D6 data classes and §15 readiness gates; both Doc 40 and Doc 41 sit behind those gates.
  - Doc 40（Layer 1 AffectiveSignalSnapshot Design Memo）—— DEC-059 已实施的 v1 synthetic / dev-only 接缝的契约源文档。
    Doc 40 (Layer 1 AffectiveSignalSnapshot Design Memo) — contract-source document for the v1 synthetic / dev-only seam already implemented under DEC-059.
  - Doc 41（Layer 1 → MemoryUseModeResolver Derived Input Migration Design Memo）—— DEC-060 实施的前置设计 memo。
    Doc 41 (Layer 1 → MemoryUseModeResolver Derived Input Migration Design Memo) — pre-implementation design memo for DEC-060.
- 非主张（non-claims）：
  Non-claims:
  - 本治理记录不预授权任何 `src/**` / `tests/**` / `scripts/**` 改动；任何此类改动必须由独立 DEC 重新立案。
    This governance record pre-authorizes no `src/**` / `tests/**` / `scripts/**` change; any such change must be re-authorized by a separate DEC.
  - 本治理记录不预授权 DEC-060；DEC-060 仍保留为未来 Layer 1 → resolver 派生输入实施编号；任何对 `src/memory/memoryTypes.ts` / `src/memory/memoryUseModeResolver.ts` 的改动必须先发布 DEC-060。
    This governance record does not pre-authorize DEC-060; DEC-060 remains the reserved number for the future Layer 1 → resolver derived-input implementation; any change to `src/memory/memoryTypes.ts` / `src/memory/memoryUseModeResolver.ts` must first publish DEC-060.
  - 本治理记录不创建任何 frozen-exception 文件；不修改 `scripts/joi-after-action-gate.sh`；不修改 `scripts/gate/frozen-exceptions/**`。
    This governance record creates no frozen-exception file; it modifies neither `scripts/joi-after-action-gate.sh` nor `scripts/gate/frozen-exceptions/**`.
  - 不接入真实用户 telemetry；不启动多模态采集（mic / camera / facial / gaze / posture / proximity 全未接）；不构建训练数据集（D6 不存在）；不实施 classifier / VAD / MoE。
    Does not enable real-user telemetry; does not start multimodal collection (mic / camera / facial / gaze / posture / proximity all uningested); does not build a training dataset (D6 does not exist); does not implement a classifier / VAD / MoE.
  - 不主张 Doc 27 §3.3 已 passed；不主张 Round-2A 已 completed；不主张已进行 official measurement；不主张满足 PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法；本治理记录不是法律意见。
    Does not claim Doc 27 §3.3 has passed; does not claim Round-2A has been completed; does not claim any official measurement has been performed; does not claim PIPL / DSL / CSL / Generative-AI Interim Measures compliance; this governance record is not legal advice.
  - 不主张 runtime 行为发生任何变化；GAP-09 / GAP-10 / GAP-11 行为保持锁定。
    Does not claim any runtime behavior change; GAP-09 / GAP-10 / GAP-11 behavior remains locked.
- Lifecycle：
  - 本治理记录由 owner `Doc 40 / Doc 41 manifest registration governance commit` 阶段授权，commit message：`chore(governance): register Doc 40 and Doc 41 in doc manifest`，由 `bash scripts/joi-after-action-gate.sh commit` 内部 push，无手动 git add / commit / push / amend / force。
    Authorized by the owner's `Doc 40 / Doc 41 manifest registration governance commit` stage with the message `chore(governance): register Doc 40 and Doc 41 in doc manifest`; the push is performed inside `bash scripts/joi-after-action-gate.sh commit`, with no manual git add / commit / push / amend / force.
  - 本治理记录于撰写阶段先行执行一次 `git pull --ff-only origin main`，把本地 HEAD 从 `a3b3225` 快进到 owner 声明的基线 `5692261`（Manus 公司名修正系列 commit），未引入任何新本地 commit，未修改任何 canonical 文件。
    During its drafting stage this governance record first runs `git pull --ff-only origin main` to fast-forward the local HEAD from `a3b3225` to the owner-declared baseline `5692261` (the Manus company-name correction commit series); no new local commit is introduced and no canonical file is modified by that step.

---

## DEC-060 — Implement Layer 1 derived inputs for MemoryUseModeResolver

为 MemoryUseModeResolver 实施 Layer 1 派生输入字段

- 日期：2026-05-18
- 类别：Implementation / Frozen-path / Layer 3 resolver input-surface extension（触碰 `src/memory/**` frozen path；由 Doc 41 锁定的 Approach B 授权）。
  Category: Implementation / Frozen-path / Layer 3 resolver input-surface extension (touches the `src/memory/**` frozen path; authorized by the Doc 41-locked Approach B).
- 状态：Approved for scoped implementation。
  Status: Approved for scoped implementation.
- 范围：
  Scope:
  - 在 `src/memory/memoryTypes.ts` 的 `MemoryUseModeSignalSnapshot` 接口上 additively 增加三个 optional 字段：`currentTextFragility?: "none" | "soft" | "fragile"`、`fragileTextAnchorsHit?: readonly string[]`、`safetyStateHint?: "none" | "active"`；同时在同一文件中新增本地字面量类型别名 `MemoryUseModeTextFragility` 与 `MemoryUseModeSafetyStateHint`（与 `src/affect/affectiveSignalSnapshot.ts` 的 `CurrentTextFragility` / `SafetyStateHint` 结构兼容、但不形成模块依赖）。
    Additively add three optional fields to `MemoryUseModeSignalSnapshot` in `src/memory/memoryTypes.ts`: `currentTextFragility?: "none" | "soft" | "fragile"`, `fragileTextAnchorsHit?: readonly string[]`, `safetyStateHint?: "none" | "active"`. Also add the local literal aliases `MemoryUseModeTextFragility` and `MemoryUseModeSafetyStateHint` in the same file (structurally compatible with `CurrentTextFragility` / `SafetyStateHint` in `src/affect/affectiveSignalSnapshot.ts` but with no module dependency).
  - 在 `src/memory/memoryUseModeResolver.ts` 实施 Doc 41 §5 派生输入语义：派生 `currentTextFragility` 存在时优先采用（`"fragile"` 视 fragile 真；`"soft"` 仅与 sensitive / affective / relational record 共现时计 cautious-side 证据且永不 firewalled；`"none"` 派生假且不回退 raw text）；派生缺省时走与今天 byte-equivalent 的 `hasFragileText(currentUserText)` 锚词扫描；`safetyStateHint === "active"` 与既有 `riskLevel` / `riskMode` safety 集合 OR-merge 触发 `firewalled` / `safety_state_escalation`；`consent === "refuse"` 仍是最高优先级 firewalled 触发条件，永远先于 safety state；`fragileTextAnchorsHit` 仅记入 `inputsObserved` 审计，不参与决策。
    Implement the Doc 41 §5 derived-input semantics in `src/memory/memoryUseModeResolver.ts`: when derived `currentTextFragility` is present it takes precedence (`"fragile"` ⇒ fragile evidence true; `"soft"` counts as cautious-side evidence only when paired with a sensitive / affective / relational record and never escalates to firewalled; `"none"` ⇒ derived fragility false and no fallback to raw-text scanning); when derived is absent the resolver follows today's `hasFragileText(currentUserText)` anchor scan byte-equivalently; `safetyStateHint === "active"` OR-merges with the existing `riskLevel` / `riskMode` safety sets to trigger `firewalled` / `safety_state_escalation`; `consent === "refuse"` stays the highest-priority firewalled trigger, always before safety-state checks; `fragileTextAnchorsHit` is audit-only via `inputsObserved` and does not participate in decision logic.
  - 新增 `inputsObserved` 键：`signals.currentTextFragility`、`signals.fragileTextAnchorsHit`、`signals.safetyStateHint`；既有键名一字不动。
    Add new `inputsObserved` keys: `signals.currentTextFragility`, `signals.fragileTextAnchorsHit`, `signals.safetyStateHint`; existing keys remain byte-equivalent.
  - 扩展 `tests/memory/memoryUseModeResolver.test.ts` 与 `tests/memory/memoryUseModeIntegration.test.ts`：新增派生 fragility 三档、`"none"` 不回退 raw、`fragileTextAnchorsHit` 空允许、`safetyStateHint="active"` 单独触发、`safetyStateHint="none"` 不抑制既有 safety、`consent="refuse"` 优于 `safetyStateHint="active"`、`inputsObserved` 新键名、adapter→resolver direct integration 等 case；既有 case 一字不动。
    Extend `tests/memory/memoryUseModeResolver.test.ts` and `tests/memory/memoryUseModeIntegration.test.ts` with new cases: derived fragility three tiers, `"none"` does not fall back to raw, empty `fragileTextAnchorsHit` allowed, `safetyStateHint="active"` alone triggers firewalled, `safetyStateHint="none"` does not suppress existing safety, `consent="refuse"` outranks `safetyStateHint="active"`, `inputsObserved` new keys, plus adapter→resolver direct integration; all existing cases remain byte-equivalent.
  - 不修改 `src/memory/memoryManager.ts`、`src/memory/memoryTelemetry.ts`、`src/memory/memoryFirewall.ts`、`src/orchestrator/**`、`src/routing/**`、`src/duplex/**`、`src/emotion/**`、`src/safety/**`、`src/contracts/**`、`src/types.ts`、`src/providers/interfaces.ts`、`src/affect/**`、`Docs/DOC_MANIFEST.json`、Doc 27 / 28 / 35 / 36 / 37 / 38 / 39 / 40 / 41 正文、`tests/affect/**`、`tests/orchestrator/**`、`package.json`、`CHANGELOG.md`、任何 fixture / `.env` / `artifacts/` / `logs/`、untracked Walla WEM 文件。
    Does not modify `src/memory/memoryManager.ts`, `src/memory/memoryTelemetry.ts`, `src/memory/memoryFirewall.ts`, `src/orchestrator/**`, `src/routing/**`, `src/duplex/**`, `src/emotion/**`, `src/safety/**`, `src/contracts/**`, `src/types.ts`, `src/providers/interfaces.ts`, `src/affect/**`, `Docs/DOC_MANIFEST.json`, Doc 27 / 28 / 35 / 36 / 37 / 38 / 39 / 40 / 41 bodies, `tests/affect/**`, `tests/orchestrator/**`, `package.json`, `CHANGELOG.md`, any fixture / `.env` / `artifacts/` / `logs/`, or the untracked Walla WEM file.
- 引用文档：
  References:
  - Doc 36（GAP-10 MemoryUseMode dynamic wiring design memo）—— v1 锚词清单与 cautious / firewalled 决策树锁定来源。
    Doc 36 (GAP-10 MemoryUseMode dynamic wiring design memo) — locked source for the v1 anchor list and the cautious / firewalled decision tree.
  - Doc 37（HIMO Affective Runtime Architecture vNext）—— Layer 1 / Layer 3 边界。
    Doc 37 (HIMO Affective Runtime Architecture vNext) — Layer 1 / Layer 3 boundaries.
  - Doc 39（HIMO Data Governance and Collection Readiness）—— D0–D6 + 14 项 readiness gate。
    Doc 39 (HIMO Data Governance and Collection Readiness) — D0–D6 + 14 readiness gates.
  - Doc 40（Layer 1 AffectiveSignalSnapshot Design Memo）—— 派生字段语义源头。
    Doc 40 (Layer 1 AffectiveSignalSnapshot Design Memo) — semantic source of the derived fields.
  - Doc 41（Layer 1 → MemoryUseModeResolver Derived Input Migration Design Memo）—— Approach B 直接授权来源；本 DEC 严格执行 Doc 41 §3 / §4 / §5 / §6 / §7 / §8 / §9 / §10 锁定。
    Doc 41 (Layer 1 → MemoryUseModeResolver Derived Input Migration Design Memo) — direct authorization source for Approach B; this DEC strictly executes the locks in Doc 41 §3 / §4 / §5 / §6 / §7 / §8 / §9 / §10.
- Owner 决策（DEC-060）：
  Owner decisions (DEC-060):
  - 类型策略：`src/memory/memoryTypes.ts` 不 import `src/affect/**`；复制 compatible local literal unions；由测试断言两侧字面量集合相等。
    Type strategy: `src/memory/memoryTypes.ts` does not import from `src/affect/**`; it duplicates compatible local literal unions; a test asserts equality of both literal sets.
  - 测试范围：仅 resolver unit + adapter→resolver direct integration；不修改 `MemoryManager`；不修改 `DuplexOrchestrator`；不修改 routing；不接 production wiring。
    Test scope: resolver unit + adapter→resolver direct integration only; no `MemoryManager` modification; no `DuplexOrchestrator` modification; no routing modification; no production wiring.
  - `currentTextFragility="soft"` 纳入 cautious-side evidence；必须与 sensitive / affective / relational record 共现；永远不可 firewalled。
    `currentTextFragility="soft"` counts as cautious-side evidence; must be paired with a sensitive / affective / relational record; can never escalate to firewalled.
  - `fragileTextAnchorsHit` 空数组 + `currentTextFragility="fragile"` 允许；fragility 由 `currentTextFragility` 字段本身决定；`fragileTextAnchorsHit` 仅审计证据。
    Empty `fragileTextAnchorsHit` with `currentTextFragility="fragile"` is allowed; fragility is decided by the `currentTextFragility` field itself; `fragileTextAnchorsHit` is audit-only evidence.
  - `safetyStateHint="active"` OR-merge：等价"任一 safety axis 触发"→ `firewalled` / `safety_state_escalation`；`safetyStateHint="none"` 不抑制既有 `riskLevel` / `riskMode`；`safetyStateHint === undefined` 时 safety 分支字节级不变。
    `safetyStateHint="active"` OR-merges with the existing safety axes ⇒ `firewalled` / `safety_state_escalation`; `safetyStateHint="none"` does not suppress existing `riskLevel` / `riskMode`; when `safetyStateHint === undefined` the safety branch stays byte-equivalent.
  - Production `MemoryManager` wiring 推迟到 DEC-061；本 DEC 禁止接入 production path；adapter→resolver 端到端仅以 direct-call integration test 形式存在。
    Production `MemoryManager` wiring is deferred to DEC-061; this DEC forbids production-path wiring; adapter→resolver end-to-end exists only as a direct-call integration test.
- Frozen-path 影响：本次 commit 修改两个 frozen path 文件（`src/memory/memoryTypes.ts` 与 `src/memory/memoryUseModeResolver.ts`），必须通过 `JOI_FROZEN_EXCEPTION=DEC-060_LAYER1_TO_MEMORY_USE_MODE_DERIVED_INPUT` 走 gate；allowlist 文件 `scripts/gate/frozen-exceptions/DEC-060_LAYER1_TO_MEMORY_USE_MODE_DERIVED_INPUT.txt` 仅含四项允许路径，永不包含 `src/types.ts` / `src/providers/interfaces.ts`。
  Frozen-path impact: this commit modifies two frozen-path files (`src/memory/memoryTypes.ts` and `src/memory/memoryUseModeResolver.ts`); the gate must run with `JOI_FROZEN_EXCEPTION=DEC-060_LAYER1_TO_MEMORY_USE_MODE_DERIVED_INPUT`; the allowlist file `scripts/gate/frozen-exceptions/DEC-060_LAYER1_TO_MEMORY_USE_MODE_DERIVED_INPUT.txt` lists only the four allowed paths and never includes `src/types.ts` / `src/providers/interfaces.ts`.
- 安全约束：
  Safety constraints:
  - 不修改 `src/types.ts` / `src/providers/interfaces.ts`（永久冻结）；不修改 `ServerMessage` / WebSocket envelope / Unity-facing contract；不外泄派生字段到 product channel。
    No modification of `src/types.ts` / `src/providers/interfaces.ts` (permanently frozen); no modification of `ServerMessage` / WebSocket envelope / Unity-facing contract; no derived-field exposure to any product channel.
  - 不调用 LLM / TTS / ASR / vendor / 任何外部服务；不发起任何网络请求；不写盘外资源；不访问 `process.env`。
    No LLM / TTS / ASR / vendor / external-service call; no network request; no disk write beyond local fixtures; no `process.env` access.
  - 不接收真实用户数据；resolver 现有 raw `currentUserText` 来源、寿命、redaction 完全沿用今天的路径不变。
    No real-user data ingestion; the resolver's existing raw `currentUserText` source, lifetime, and redaction stay byte-equivalent.
  - 不启动多模态采集（mic / camera / facial / gaze / posture / proximity 全部未接入）；不构建 classifier / VAD / MoE；不构建训练数据集（D6 不存在）。
    No multimodal capture (mic / camera / facial / gaze / posture / proximity uningested); no classifier / VAD / MoE; no training dataset (D6 does not exist).
  - 不改变 GAP-09 firewall 行为；不改变 GAP-11 telemetry 行为；现有 unit / integration / boundary 测试必须全部继续通过，回归 zero。
    Does not change GAP-09 firewall behavior; does not change GAP-11 telemetry behavior; all existing unit / integration / boundary tests must keep passing with zero regression.
  - 任何后续接入 real-user signal、引入 classifier、改 `sourceMode` / `dataClass` 集合的改动必须先关闭 Doc 39 §15 对应 readiness gate 并由独立 DEC 立案。
    Any subsequent move to ingest real-user signal, introduce a classifier, or change the `sourceMode` / `dataClass` set must first close the corresponding Doc 39 §15 readiness gate and be authorized by a separate DEC.
- 非主张（non-claims）：
  Non-claims:
  - 不主张 production `MemoryManager` 已接入 Layer 1 派生输入；adapter→resolver wiring 仍仅以 direct-call integration test 形式存在。
    Does not claim that the production `MemoryManager` has been wired to Layer 1 derived inputs; the adapter→resolver wiring still exists only as a direct-call integration test.
  - 不主张已采集真实用户 telemetry；不主张已开始多模态采集；不主张已构建训练数据集；不主张已实现 classifier / VAD / MoE。
    Does not claim real-user telemetry has been collected; does not claim multimodal collection has begun; does not claim a training dataset has been built; does not claim a classifier / VAD / MoE has been implemented.
  - 不主张 Doc 27 §3.3 已 passed；不主张 Round-2A 已 completed；不主张已完成 official measurement；不主张满足 PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法；本 DEC 不是法律意见。
    Does not claim Doc 27 §3.3 has passed; does not claim Round-2A has been completed; does not claim any official measurement has been performed; does not claim PIPL / DSL / CSL / Generative-AI Interim Measures compliance; this DEC is not legal advice.
- Lifecycle：
  - 本 DEC 由 owner `DEC-060 + Layer 1 → MemoryUseModeResolver derived input implementation` 阶段授权，commit message：`feat(memory): implement derived affective inputs for memory use mode`，由 `bash scripts/joi-after-action-gate.sh commit` 内部 push（带 `JOI_FROZEN_EXCEPTION=DEC-060_LAYER1_TO_MEMORY_USE_MODE_DERIVED_INPUT`），无手动 git add / commit / push / amend / force。
    Authorized by the owner's `DEC-060 + Layer 1 → MemoryUseModeResolver derived input implementation` stage with the message `feat(memory): implement derived affective inputs for memory use mode`; the push is performed inside `bash scripts/joi-after-action-gate.sh commit` (with `JOI_FROZEN_EXCEPTION=DEC-060_LAYER1_TO_MEMORY_USE_MODE_DERIVED_INPUT`), with no manual git add / commit / push / amend / force.
  - 本 DEC 不预授权后续任何 production wiring 改动；DEC-061 将单独覆盖 `MemoryManager.buildSurfacingContext` / `DuplexOrchestrator.runtimeContext` 接入 Layer 1 派生输入（如需启动，必须发布新设计 memo + 新 DEC）。
    This DEC does not pre-authorize any subsequent production-wiring change; DEC-061 will separately cover wiring of `MemoryManager.buildSurfacingContext` / `DuplexOrchestrator.runtimeContext` to Layer 1 derived inputs (if launched, requires a new design memo plus a new DEC).

---

## Governance Record — Register Doc 42 in DOC_MANIFEST

治理记录 —— 将 Doc 42 登记进 DOC_MANIFEST

- 日期：2026-05-19
- 类型：Governance Record（非 DEC）。
  Type: Governance Record (non-DEC).
- 本条目**不是 DEC**；本条目**不消费 DEC-061**；DEC-061 仍保留给 Layer 1 → `MemoryManager` production wiring 实施（参见 Doc 42 §1 / §3 / §9 / §11 与 §13 changelog v0.2）。
  This entry is NOT a DEC; this entry does NOT consume DEC-061; DEC-061 remains reserved for the Layer 1 → `MemoryManager` production-wiring implementation (see Doc 42 §1 / §3 / §9 / §11 and §13 changelog v0.2).
- 沿用 2026-05-18 owner 锁定的流程约定：DECISION_LOG 中 `## DEC-NNN — …` 编号条目仅用于 architecture / implementation / runtime / frozen-path 决定；manifest 登记、文档索引、housekeeping 等不授权 runtime 行为的治理动作可使用 `## Governance Record — …` 非 DEC 条目，前提是条目必须显式声明它不是 DEC、不预授权 runtime 行为、不预占任何保留 DEC 编号。
  Continues the owner-locked 2026-05-18 process convention: `## DEC-NNN — …` numbered entries in DECISION_LOG are reserved for architecture / implementation / runtime / frozen-path decisions; manifest registration, doc-index updates, and housekeeping that authorize no runtime behavior may use non-DEC `## Governance Record — …` entries, provided the entry explicitly states that it is not a DEC, pre-authorizes no runtime behavior, and pre-consumes no reserved DEC number.
- 范围：
  Scope:
  - 仅 `Docs/DOC_MANIFEST.json` 与 `DECISION_LOG.md` 两文件改动。
    Touches only `Docs/DOC_MANIFEST.json` and `DECISION_LOG.md`.
  - 在 `Docs/DOC_MANIFEST.json` `operational_docs` 数组中追加一项：`Docs/42_Layer_1_to_MemoryManager_Production_Wiring_Design_Memo.md`（status `Operational · Implementation Design Memo`、role `layer1_to_memory_manager_production_wiring_design`、note 显式记录 pre-implementation / non-frozen / NOT implementation approval / 不授权 DEC-061 implementation / 不消费 DEC-061 编号 / gated by Doc 39 / Doc 40 / Doc 41 / TML 仍 out of scope / SurfacingContext v1 不扩展）。
    Appends one entry to `Docs/DOC_MANIFEST.json` `operational_docs`: `Docs/42_Layer_1_to_MemoryManager_Production_Wiring_Design_Memo.md` (status `Operational · Implementation Design Memo`, role `layer1_to_memory_manager_production_wiring_design`, note explicitly recording pre-implementation / non-frozen / NOT implementation approval / does not authorize DEC-061 implementation / does not consume the DEC-061 number / gated by Doc 39 / Doc 40 / Doc 41 / TML stays out of scope / SurfacingContext not extended in v1).
  - 本条目不修改 Doc 42 正文（已于 commit `1a6ca0c` 由 `docs(memo): add Doc 42 Layer 1 production wiring design` 落地），也不修改 Doc 00–41 任意正文。
    Modifies neither the Doc 42 body (already landed in commit `1a6ca0c` via `docs(memo): add Doc 42 Layer 1 production wiring design`), nor any Doc 00–41 body.
  - 不触动 `src/**`、`tests/**`、`scripts/**`、`package.json`、`CHANGELOG.md`、`Docs/Manus_Reports/**`、任何 fixture、`.env`、`artifacts/`、`logs/`、untracked Walla WEM 文件。
    Touches no `src/**`, `tests/**`, `scripts/**`, `package.json`, `CHANGELOG.md`, `Docs/Manus_Reports/**`, fixture, `.env`, `artifacts/`, `logs/`, or untracked Walla WEM file.
- 引用文档（仅为定位，未做正文修改）：
  References (for locating context only, no body edits):
  - Doc 37（HIMO Affective Runtime Architecture vNext）—— Layer 1 / Layer 3 边界 + Doc 42 所属架构层位。
    Doc 37 (HIMO Affective Runtime Architecture vNext) — Layer 1 / Layer 3 boundaries and the architectural layer Doc 42 belongs to.
  - Doc 39（HIMO Data Governance and Collection Readiness）—— D0–D6 数据分类与 §15 readiness gate；Doc 42 v1 锁定 helper 在 production 路径产出 `dataClass="D2"` internal-only runtime metadata，严禁 D3 / D4 / D5 / D6。
    Doc 39 (HIMO Data Governance and Collection Readiness) — D0–D6 data classes and §15 readiness gates; Doc 42 v1 locks the helper-built `AffectiveSignalSnapshot` on the production path at `dataClass="D2"` internal-only runtime metadata, with D3 / D4 / D5 / D6 strictly forbidden.
  - Doc 40（Layer 1 AffectiveSignalSnapshot Design Memo）—— DEC-059 已实施 v1 synthetic / dev-only 接缝；Doc 42 直接消费其 derived-only adapter `toMemoryUseModeAffectiveInputs`。
    Doc 40 (Layer 1 AffectiveSignalSnapshot Design Memo) — DEC-059-implemented v1 synthetic / dev-only seam; Doc 42 directly consumes its derived-only adapter `toMemoryUseModeAffectiveInputs`.
  - Doc 41（Layer 1 → MemoryUseModeResolver Derived Input Migration Design Memo）—— DEC-060 已锁定 Approach B；Doc 41 §6 / §11 OQ6 把 `MemoryManager` production wiring 推迟至 DEC-061。
    Doc 41 (Layer 1 → MemoryUseModeResolver Derived Input Migration Design Memo) — DEC-060 already locked Approach B; Doc 41 §6 / §11 OQ6 deferred `MemoryManager` production wiring to DEC-061.
  - Doc 42（Layer 1 → MemoryManager Production Wiring Design Memo）—— DEC-061 实施的前置设计 memo；v0.2 owner-approved，已 commit `1a6ca0c`。
    Doc 42 (Layer 1 → MemoryManager Production Wiring Design Memo) — pre-implementation design memo for DEC-061; v0.2 owner-approved, landed in commit `1a6ca0c`.
- 非主张（non-claims）：
  Non-claims:
  - 本治理记录不预授权任何 `src/**` / `tests/**` / `scripts/**` 改动；任何此类改动必须由独立 DEC 重新立案。
    This governance record pre-authorizes no `src/**` / `tests/**` / `scripts/**` change; any such change must be re-authorized by a separate DEC.
  - 本治理记录不预授权 DEC-061；DEC-061 仍保留为未来 Layer 1 → `MemoryManager` production wiring 实施编号；任何对 `src/orchestrator/duplexOrchestrator.ts`、`src/memory/memoryManager.ts`、`src/memory/memoryTypes.ts` 的 production wiring 改动必须先发布 DEC-061，并对 Doc 42 §11 OQ1-OQ6 中影响数据治理边界的升级路径先关闭 Doc 39 §15 对应 readiness gate。
    This governance record does not pre-authorize DEC-061; DEC-061 remains the reserved number for the future Layer 1 → `MemoryManager` production-wiring implementation; any production-wiring change to `src/orchestrator/duplexOrchestrator.ts`, `src/memory/memoryManager.ts`, or `src/memory/memoryTypes.ts` must first publish DEC-061, and any upgrade path under Doc 42 §11 OQ1-OQ6 that crosses the data-governance boundary must first close the corresponding Doc 39 §15 readiness gate.
  - 本治理记录不创建任何 frozen-exception 文件；不修改 `scripts/joi-after-action-gate.sh`；不修改 `scripts/gate/frozen-exceptions/**`。
    This governance record creates no frozen-exception file; it modifies neither `scripts/joi-after-action-gate.sh` nor `scripts/gate/frozen-exceptions/**`.
  - 本治理记录不引入任何 feature flag；Doc 42 中提及的 `JOI_LAYER1_PRODUCTION_WIRING_ENABLED` 仅为设计层面 placeholder，未在 runtime 出现，未读取 `process.env`。
    This governance record introduces no feature flag; the `JOI_LAYER1_PRODUCTION_WIRING_ENABLED` mentioned in Doc 42 is a design-level placeholder only, not present in runtime, never reads `process.env`.
  - 不接入真实用户 telemetry；不启动多模态采集（mic / camera / facial / gaze / posture / proximity 全未接）；不构建训练数据集（D6 不存在）；不实施 classifier / VAD / MoE；不扩展 `SurfacingContext`；TML interaction model 仍 out of DEC-061 scope。
    Does not enable real-user telemetry; does not start multimodal collection (mic / camera / facial / gaze / posture / proximity all uningested); does not build a training dataset (D6 does not exist); does not implement a classifier / VAD / MoE; does not extend `SurfacingContext`; the TML interaction model stays out of DEC-061 scope.
  - 不主张 Doc 27 §3.3 已 passed；不主张 Round-2A 已 completed；不主张已进行 official measurement；不主张满足 PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法；本治理记录不是法律意见。
    Does not claim Doc 27 §3.3 has passed; does not claim Round-2A has been completed; does not claim any official measurement has been performed; does not claim PIPL / DSL / CSL / Generative-AI Interim Measures compliance; this governance record is not legal advice.
  - 不主张 runtime 行为发生任何变化；GAP-09 / GAP-10 / GAP-11 / DEC-059 / DEC-060 行为保持锁定。
    Does not claim any runtime behavior change; GAP-09 / GAP-10 / GAP-11 / DEC-059 / DEC-060 behavior remains locked.
- Lifecycle：
  - 本治理记录由 owner `Work Package A — Doc 42 stabilization and registration / Commit 2 — Governance registration for Doc 42` 阶段授权，commit message：`chore(governance): register Doc 42 in doc manifest`，由 `bash scripts/joi-after-action-gate.sh commit` 内部 push，无手动 git add / commit / push / amend / force。
    Authorized by the owner's `Work Package A — Doc 42 stabilization and registration / Commit 2 — Governance registration for Doc 42` stage with the message `chore(governance): register Doc 42 in doc manifest`; the push is performed inside `bash scripts/joi-after-action-gate.sh commit`, with no manual git add / commit / push / amend / force.
  - 本治理记录在 Work Package A 内的父提交是 `1a6ca0c`（`docs(memo): add Doc 42 Layer 1 production wiring design`，作为 Commit 1 由更早一轮已落地）；本治理记录是 Commit 2，仅追加 manifest 登记与本条目；与 Commit 1 严格分离，不混合 Doc 42 正文改动。
    The parent commit of this governance record inside Work Package A is `1a6ca0c` (`docs(memo): add Doc 42 Layer 1 production wiring design`, already landed in an earlier turn as Commit 1); this governance record is Commit 2, appending only the manifest registration and this entry; strictly separated from Commit 1 with no Doc 42 body change mixed in.

---

## DEC-061 — Wire Layer 1 derived inputs into MemoryManager production path behind feature flag

将 Layer 1 派生输入接入 MemoryManager production 路径（feature flag 后）

- 日期：2026-05-19
- 类别：Implementation / Frozen-path / Layer 1 → Layer 3 production wiring（触碰 `src/orchestrator/duplexOrchestrator.ts` frozen path；由 Doc 42 v0.2 §3 / §5 / §9 锁定的 Approach A "feature-flagged additive wiring" 授权）。
  Category: Implementation / Frozen-path / Layer 1 → Layer 3 production wiring (touches the `src/orchestrator/duplexOrchestrator.ts` frozen path; authorized by the Doc 42 v0.2 §3 / §5 / §9 lock for Approach A "feature-flagged additive wiring").
- 状态：Approved for scoped implementation。
  Status: Approved for scoped implementation.
- 范围：
  Scope:
  - 在 `src/orchestrator/duplexOrchestrator.ts` 内 additively 引入三块代码：(1) 文件作用域常量 `LAYER1_SAFETY_MODES = new Set(["safety", "deescalation", "boundary"])`（OQ-B 锁定的本地 safety-mode 集合，与 `src/memory/memoryUseModeResolver.ts` 无模块耦合）；(2) 私有方法 `isLayer1ProductionWiringEnabled()`：per-call 读取 `process.env.JOI_LAYER1_PRODUCTION_WIRING_ENABLED`，仅字面量 `"true"` 启用，其它任何值（unset / `"false"` / `"FALSE"` / `"True"` / `"1"` / `""` / 任意其它字符串）一律禁用，且不缓存；(3) 私有方法 `buildLayer1HelperSnapshot(sessionId, riskMode)`：通过 `buildAffectiveSignalSnapshot` 构造 helper snapshot，固定 `dataClass="D2"` / `sourceMode="runtime_heuristic"` / `governanceMode="dev_only"` / `capabilities=V1_CAPABILITIES_DEFAULT` 全 false，固定 `currentTextFragility="none"` 与 `fragileTextAnchorsHit=[]`（snapshot 类型层强制），`safetyStateHint` 仅在 `riskMode` 命中 `LAYER1_SAFETY_MODES` 时设为 `"active"`，否则不携带该字段；`inputsObserved=["orchestrator.runtimeContext.riskMode"]`。
    Additively introduce three code pieces inside `src/orchestrator/duplexOrchestrator.ts`: (1) file-scope constant `LAYER1_SAFETY_MODES = new Set(["safety", "deescalation", "boundary"])` (OQ-B-locked local safety-mode set with no module coupling to `src/memory/memoryUseModeResolver.ts`); (2) private method `isLayer1ProductionWiringEnabled()`: per-call read of `process.env.JOI_LAYER1_PRODUCTION_WIRING_ENABLED`, only the literal string `"true"` enables, every other value (unset / `"false"` / `"FALSE"` / `"True"` / `"1"` / `""` / any other string) disables, and the result is never cached; (3) private method `buildLayer1HelperSnapshot(sessionId, riskMode)`: builds the helper snapshot via `buildAffectiveSignalSnapshot` with fixed `dataClass="D2"` / `sourceMode="runtime_heuristic"` / `governanceMode="dev_only"` / `capabilities=V1_CAPABILITIES_DEFAULT` (all false), fixed `currentTextFragility="none"` and `fragileTextAnchorsHit=[]` (snapshot-type required), and sets `safetyStateHint="active"` only when `riskMode` is one of `LAYER1_SAFETY_MODES` (otherwise the field is omitted); `inputsObserved=["orchestrator.runtimeContext.riskMode"]`.
  - 修改 `private buildMemoryContext`：当 flag 未启用时，构造与今天**字节等价**的 `runtimeContext`（仅 `currentUserText` + `riskMode`），byte-equivalent 路径不动；当 flag 启用时，调用 helper 构造 `AffectiveSignalSnapshot`，再调用既有 `toMemoryUseModeAffectiveInputs(snapshot)` adapter，**只**将派生 `safetyStateHint === "active"` additively merge 进 `runtimeContext`；派生 `currentTextFragility` 与 `fragileTextAnchorsHit` **永不** 传入 `runtimeContext`（即在 merge 时显式 drop，确保 resolver 看到 `currentTextFragility === undefined`，从而 GAP-10 raw `currentUserText` 锚词 fallback 路径继续可用——这是 Doc 42 §3 / §5 / §7 / §11 OQ1 与 owner OQ-A 的硬约束）。
    Modify `private buildMemoryContext`: when the flag is off, construct a `runtimeContext` that is byte-equivalent to today's (only `currentUserText` + `riskMode`), with the byte-equivalent path unchanged; when the flag is on, call the helper to construct an `AffectiveSignalSnapshot`, then call the existing `toMemoryUseModeAffectiveInputs(snapshot)` adapter and additively merge ONLY derived `safetyStateHint === "active"` into the `runtimeContext`; derived `currentTextFragility` and `fragileTextAnchorsHit` MUST NEVER reach `runtimeContext` (explicitly dropped at merge time so the resolver sees `currentTextFragility === undefined`, keeping the GAP-10 raw `currentUserText` anchor fallback path available — this is the hard constraint locked by Doc 42 §3 / §5 / §7 / §11 OQ1 and owner OQ-A).
  - 在 `src/orchestrator/duplexOrchestrator.ts` 顶部 additively 增加 `import { buildAffectiveSignalSnapshot, toMemoryUseModeAffectiveInputs, V1_CAPABILITIES_DEFAULT, type AffectiveSignalSnapshot } from "../affect/index.js"`；不修改 `src/affect/**` 任意文件。
    Additively add `import { buildAffectiveSignalSnapshot, toMemoryUseModeAffectiveInputs, V1_CAPABILITIES_DEFAULT, type AffectiveSignalSnapshot } from "../affect/index.js"` to the top of `src/orchestrator/duplexOrchestrator.ts`; do not modify any file under `src/affect/**`.
  - 新增 `tests/orchestrator/memoryUseModeLayer1WiringIntegration.test.ts`：覆盖 flag-off 字节等价（unset 与多种 falsy 字符串）、flag-off 守恒、flag-on 普通 turn 不携带派生字段、flag-on **raw fallback preserved 关键不变式**（敏感 episodic record + raw fragile 锚词 turn 仍能通过 raw 路径触发 cautious）、flag-on `safetyStateHint="active"` additive merge（白盒调用 helper + adapter 断言）、helper snapshot 治理字段断言（`dataClass="D2"` / `sourceMode="runtime_heuristic"` / `governanceMode="dev_only"` / capabilities 全 false）、`LAYER1_SAFETY_MODES` 集合白盒断言、flag-on `ServerMessage` no-external-exposure 边界（外发载荷不含派生字段任何 token）、flag 启用语义（only 字面量 `"true"` 启用）。Consent priority **不** 在本文件新加 case（owner 明确：现有 resolver / memory integration 测试已覆盖；不为 consent 扩展 `buildMemoryContext` signature）。
    Add `tests/orchestrator/memoryUseModeLayer1WiringIntegration.test.ts` covering: flag-off byte-equivalence (unset and multiple falsy strings), flag-off invariance, flag-on ordinary turn carries no derived field, flag-on RAW FALLBACK PRESERVED CRITICAL INVARIANCE (sensitive episodic record + raw fragile anchor turn still triggers cautious via the raw path), flag-on `safetyStateHint="active"` additive merge (white-box helper + adapter assertions), helper snapshot governance assertions (`dataClass="D2"` / `sourceMode="runtime_heuristic"` / `governanceMode="dev_only"` / capabilities all false), white-box `LAYER1_SAFETY_MODES` membership assertion, flag-on `ServerMessage` no-external-exposure boundary (outbound payload contains none of the derived-field tokens), and flag enable semantics (only the literal string `"true"` enables). Consent priority is NOT added in this file (owner clarified: already covered by existing resolver / memory integration tests; `buildMemoryContext` signature is NOT extended for consent).
  - 在 `tests/affect/affectiveSignalSnapshotBoundary.test.ts` 做**最小化** DEC-061 specified consumer 例外修订（由 Doc 42 v0.3 §7 / §8 / §9 锁定）：(1) 在 export-closure scan 内增加 `src/orchestrator/duplexOrchestrator.ts` 单文件 specified-consumer 例外（不放宽 `ALLOWED_OWNERS_PREFIXES` 到整个 `src/orchestrator/**`）；(2) 在 BOUNDARY_DIRS 静态扫描内对该单文件允许出现且**仅允许** 4 个受限 token：`AffectiveSignalSnapshot` / `currentTextFragility` / `fragileTextAnchorsHit` / `V1_CAPABILITIES_DEFAULT`；(3) 不删除任何既有 boundary case、不放宽 `src/types.ts` / `src/providers/interfaces.ts` 绝对边界、不允许任何 Layer 1 token 进入 `ServerMessage` / WebSocket envelope / Unity-facing contract（既有 dynamic envelope payload scan + manually-injected snapshot pollution-detection case 必须继续通过 byte-equivalent）；(4) 其它 8 个既有 affect boundary case + `tests/affect/**` 中其它全部测试文件 zero modification zero regression。
    Apply a **minimal** DEC-061 specified-consumer exception revision in `tests/affect/affectiveSignalSnapshotBoundary.test.ts` (locked by Doc 42 v0.3 §7 / §8 / §9): (1) add a single-file specified-consumer exception for `src/orchestrator/duplexOrchestrator.ts` inside the export-closure scan (do NOT widen `ALLOWED_OWNERS_PREFIXES` to all of `src/orchestrator/**`); (2) inside the BOUNDARY_DIRS static-text scan, permit, for that single file only, the appearance of exactly four restricted tokens: `AffectiveSignalSnapshot` / `currentTextFragility` / `fragileTextAnchorsHit` / `V1_CAPABILITIES_DEFAULT`; (3) do NOT delete any existing boundary case, do NOT relax the absolute boundary on `src/types.ts` / `src/providers/interfaces.ts`, and do NOT permit any Layer 1 token to enter `ServerMessage` / the WebSocket envelope / the Unity-facing contract (the existing dynamic envelope payload scan and the manually-injected snapshot pollution-detection case must keep passing byte-equivalent); (4) the other 8 existing affect boundary cases plus every other test file under `tests/affect/**` stay at zero modification and zero regression.
  - 不修改 `src/memory/memoryManager.ts`、`src/memory/memoryTypes.ts`、`src/memory/memoryUseModeResolver.ts`、`src/memory/memoryFirewall.ts`、`src/memory/memoryTelemetry.ts`、`src/affect/**`、`src/routing/**`、`src/duplex/**`、`src/emotion/**`、`src/safety/**`、`src/contracts/**`、`src/types.ts`、`src/providers/interfaces.ts`、`Docs/DOC_MANIFEST.json`、Doc 00–42 正文（含 Doc 42 v0.3 自身）、`Docs/Manus_Reports/**`、`tests/affect/**` 中除 `tests/affect/affectiveSignalSnapshotBoundary.test.ts` 之外的全部文件、`tests/memory/**`、`tests/orchestrator/memoryUseModeWiring.test.ts`、`tests/orchestrator/memoryTelemetryBoundary.test.ts`、其它任何已有 `tests/**` 文件、`package.json`、`CHANGELOG.md`、任何 fixture / `.env` / `artifacts/` / `logs/`、untracked Walla WEM 文件。
    Does not modify `src/memory/memoryManager.ts`, `src/memory/memoryTypes.ts`, `src/memory/memoryUseModeResolver.ts`, `src/memory/memoryFirewall.ts`, `src/memory/memoryTelemetry.ts`, `src/affect/**`, `src/routing/**`, `src/duplex/**`, `src/emotion/**`, `src/safety/**`, `src/contracts/**`, `src/types.ts`, `src/providers/interfaces.ts`, `Docs/DOC_MANIFEST.json`, Doc 00–42 bodies (including Doc 42 v0.3 itself), `Docs/Manus_Reports/**`, every file under `tests/affect/**` other than `tests/affect/affectiveSignalSnapshotBoundary.test.ts`, `tests/memory/**`, `tests/orchestrator/memoryUseModeWiring.test.ts`, `tests/orchestrator/memoryTelemetryBoundary.test.ts`, any other existing `tests/**` file, `package.json`, `CHANGELOG.md`, any fixture / `.env` / `artifacts/` / `logs/`, or the untracked Walla WEM file.
- 引用文档：
  References:
  - Doc 36（GAP-10 MemoryUseMode dynamic wiring design memo）—— v1 锚词清单与 cautious / firewalled 决策树；本 DEC 不改其语义，仅多供一条派生输入。
    Doc 36 (GAP-10 MemoryUseMode dynamic wiring design memo) — v1 anchor list and the cautious / firewalled decision tree; this DEC does not change those semantics, only supplies one additional derived input.
  - Doc 37（HIMO Affective Runtime Architecture vNext）—— Layer 1 → Layer 3 wiring 接缝定位。
    Doc 37 (HIMO Affective Runtime Architecture vNext) — locates the Layer 1 → Layer 3 wiring seam.
  - Doc 39（HIMO Data Governance and Collection Readiness）—— D0–D6 + 14 项 readiness gate；本 DEC v1 helper-built snapshot 在 production 路径锁定 `dataClass="D2"` internal-only runtime metadata，严禁 D3 / D4 / D5 / D6；所有 14 项 readiness gate 在本 DEC 落地后保持 closed。
    Doc 39 (HIMO Data Governance and Collection Readiness) — D0–D6 + 14 readiness gates; the v1 helper-built snapshot on the production path is locked at `dataClass="D2"` internal-only runtime metadata, with D3 / D4 / D5 / D6 strictly forbidden; all 14 readiness gates remain closed after this DEC lands.
  - Doc 40（Layer 1 AffectiveSignalSnapshot Design Memo）—— DEC-059 已实施 v1 synthetic / dev-only 接缝；本 DEC 直接消费其 `buildAffectiveSignalSnapshot` 与 `toMemoryUseModeAffectiveInputs` 导出。
    Doc 40 (Layer 1 AffectiveSignalSnapshot Design Memo) — DEC-059-implemented v1 synthetic / dev-only seam; this DEC directly consumes its `buildAffectiveSignalSnapshot` and `toMemoryUseModeAffectiveInputs` exports.
  - Doc 41（Layer 1 → MemoryUseModeResolver Derived Input Migration Design Memo）—— DEC-060 已锁定 Approach B，将 `MemoryUseModeSignalSnapshot` additively 拓宽以接收派生输入；本 DEC 在 orchestrator 侧填入派生输入来源。
    Doc 41 (Layer 1 → MemoryUseModeResolver Derived Input Migration Design Memo) — DEC-060 already locked Approach B by additively widening `MemoryUseModeSignalSnapshot` to receive derived input; this DEC supplies the derived-input producer on the orchestrator side.
  - Doc 42（Layer 1 → MemoryManager Production Wiring Design Memo）—— 本 DEC 实施的前置设计 memo；v0.2 owner-approved（commit `1a6ca0c`），v0.3 owner-approved（commit `f868f78`，仅授权对 `tests/affect/affectiveSignalSnapshotBoundary.test.ts` 做最小化 DEC-061 specified consumer 例外修订）；本 DEC 严格执行 Doc 42 v0.3 §3 / §4 / §5 / §6 / §7 / §8 / §9 / §10 / §11 OQ1-OQ6 / §13 v0.3 changelog 锁定。
    Doc 42 (Layer 1 → MemoryManager Production Wiring Design Memo) — pre-implementation design memo for this DEC; v0.2 owner-approved (commit `1a6ca0c`); v0.3 owner-approved (commit `f868f78`, authorising only the minimal DEC-061 specified-consumer exception revision in `tests/affect/affectiveSignalSnapshotBoundary.test.ts`); this DEC strictly executes the locks in Doc 42 v0.3 §3 / §4 / §5 / §6 / §7 / §8 / §9 / §10 / §11 OQ1-OQ6 / §13 v0.3 changelog.
- Owner 决策（DEC-061）：
  Owner decisions (DEC-061):
  - OQ-A（Option 1，owner 锁定）：`AffectiveSignalSnapshot` 类型要求 `currentTextFragility` 必填，allowed helper 在 snapshot 内部携带 `currentTextFragility="none"` 与 `fragileTextAnchorsHit=[]`；但 `buildMemoryContext` merge 必须**显式 drop** 这两个字段，永不进入 `runtimeContext`；resolver 在未来独立 DEC 授权真实派生 fragility 之前，永远看到这两个字段 `=== undefined`；raw `currentUserText` fallback 路径保留可用，与 DEC-060 §5 锁定一致。
    OQ-A (Option 1, owner-locked): the `AffectiveSignalSnapshot` type requires `currentTextFragility`; the helper carries `currentTextFragility="none"` and `fragileTextAnchorsHit=[]` inside the snapshot, but `buildMemoryContext`'s merge MUST EXPLICITLY DROP these two fields so they never enter `runtimeContext`; until a future separate DEC authorizes real derived fragility, the resolver always sees both fields as `=== undefined`; the raw `currentUserText` fallback path remains available, aligned with the DEC-060 §5 lock.
  - OQ-B（local duplicate，owner 锁定）：在 `src/orchestrator/duplexOrchestrator.ts` 使用本地常量 `LAYER1_SAFETY_MODES = new Set(["safety", "deescalation", "boundary"])`；不修改 `src/memory/memoryUseModeResolver.ts`；不从 resolver 导出 safety-mode 常量；不引入 `src/orchestrator/**` 与 `src/memory/**` 之间的新模块依赖。
    OQ-B (local duplicate, owner-locked): use a local constant `LAYER1_SAFETY_MODES = new Set(["safety", "deescalation", "boundary"])` in `src/orchestrator/duplexOrchestrator.ts`; do NOT modify `src/memory/memoryUseModeResolver.ts`; do NOT export safety-mode constants from the resolver; introduce NO new module dependency between `src/orchestrator/**` and `src/memory/**`.
  - OQ-C（numbered DEC，owner 锁定）：本条目使用 `## DEC-061 — Wire Layer 1 derived inputs into MemoryManager production path behind feature flag` 编号 DEC 标题；不是 Governance Record；本 DEC 消费保留编号 DEC-061。
    OQ-C (numbered DEC, owner-locked): this entry uses the numbered DEC heading `## DEC-061 — Wire Layer 1 derived inputs into MemoryManager production path behind feature flag`; it is NOT a Governance Record; this DEC consumes the reserved DEC-061 number.
  - Consent 测试澄清（owner 锁定）：本 DEC 不在 production 引入新的 consent wiring；`buildMemoryContext` 当前没有 consent 数据源，本 DEC **不**为 consent 扩展其 signature；consent 优先级由既有 resolver / memory integration 测试覆盖；新 orchestrator 集成测试聚焦于 feature flag 行为、flag-off byte-equivalence、helper-built snapshot 治理、`safetyStateHint` additive merge、raw fallback preserved、no external exposure；若未来追加 consent 优先级 case，必须不扩展 production orchestrator scope。
    Consent test clarification (owner-locked): this DEC does NOT introduce new production consent wiring; `buildMemoryContext` currently has no consent data source and this DEC does NOT extend its signature for consent; consent priority is covered by existing resolver / memory integration tests; the new orchestrator integration tests focus on feature flag behavior, flag-off byte-equivalence, helper-built snapshot governance, `safetyStateHint` additive merge, raw fallback preserved, and no external exposure; any future consent priority case must not expand production orchestrator scope.
  - OQ1（DEC-061 v1 不接 raw-text 升级）：本 DEC 不让 helper 读取 `userText`，不让 helper 扫描 DEC-060 12 锚词；任何这类升级必须由独立设计 memo + 独立 DEC + Doc 39 §15 D1 readiness gate 关闭后立案。
    OQ1 (v1 does not upgrade to raw-text): this DEC does NOT let the helper read `userText` or scan the DEC-060 12-anchor list; any such upgrade requires a separate design memo + separate DEC + closure of the Doc 39 §15 D1 readiness gate.
  - OQ2（feature flag name）：`JOI_LAYER1_PRODUCTION_WIRING_ENABLED`，与 GAP-09 `JOI_SURFACING_GATE_ENABLED` 风格一致；only 字面量 `"true"` 启用，per-call 读取，不缓存。
    OQ2 (feature flag name): `JOI_LAYER1_PRODUCTION_WIRING_ENABLED`, in the same style as GAP-09's `JOI_SURFACING_GATE_ENABLED`; only the literal string `"true"` enables, parsed per-call, never cached.
  - OQ3（dataClass）：v1 helper-built snapshot 在 production 路径锁定 `dataClass="D2"` internal-only runtime metadata；synthetic fixture 走 `"D0"`；D3 / D4 / D5 / D6 严禁。
    OQ3 (dataClass): the v1 helper-built snapshot on the production path is locked at `dataClass="D2"` internal-only runtime metadata; synthetic fixtures use `"D0"`; D3 / D4 / D5 / D6 strictly forbidden.
  - OQ4（SurfacingContext v1 不扩展）：本 DEC 不修改 `MemoryManager.buildSurfacingContext`；不为 `SurfacingContext` 增加任何派生字段；任何此类扩展必须由独立 DEC 立案。
    OQ4 (SurfacingContext not extended in v1): this DEC does NOT modify `MemoryManager.buildSurfacingContext` and does NOT add any derived field to `SurfacingContext`; any such extension requires a separate DEC.
  - OQ5（Doc 42 manifest 登记）：Doc 42 已在 commit `4a1d6a9`（Governance Record — Register Doc 42 in DOC_MANIFEST）由独立治理提交完成 manifest 登记；本 DEC 不再触动 `Docs/DOC_MANIFEST.json`。
    OQ5 (Doc 42 manifest registration): Doc 42 was registered in the manifest by the separate governance commit `4a1d6a9` (Governance Record — Register Doc 42 in DOC_MANIFEST); this DEC does NOT touch `Docs/DOC_MANIFEST.json` again.
  - OQ6（TML out of scope）：TML Interaction Model 仍为 research candidate；本 DEC 不引入任何 TML 字段，不为 TML 预留任何 wiring 接缝。
    OQ6 (TML out of scope): the TML Interaction Model remains a research candidate; this DEC introduces NO TML field and reserves NO wiring seam for TML.
- Frozen-path 影响：本次 commit 修改一个 frozen-path 文件（`src/orchestrator/duplexOrchestrator.ts`），必须通过 `JOI_FROZEN_EXCEPTION=DEC-061_LAYER1_TO_MEMORY_MANAGER_PRODUCTION_WIRING` 走 gate；allowlist 文件 `scripts/gate/frozen-exceptions/DEC-061_LAYER1_TO_MEMORY_MANAGER_PRODUCTION_WIRING.txt` 含三项允许路径：`src/orchestrator/duplexOrchestrator.ts`（唯一 frozen-pattern hit）+ `tests/orchestrator/memoryUseModeLayer1WiringIntegration.test.ts`（新建 audit 项；`tests/**` 在 FROZEN_PATTERNS 之外，沿用 DEC-060 审计约定）+ `tests/affect/affectiveSignalSnapshotBoundary.test.ts`（v0.3 锁定的 specified-consumer 例外 audit 项；同样在 FROZEN_PATTERNS 之外，仅作审计登记）；allowlist 永不包含 `src/types.ts` / `src/providers/interfaces.ts` / `src/memory/**` / `src/affect/**` / `src/routing/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**` / `src/contracts/**`。
  Frozen-path impact: this commit modifies one frozen-path file (`src/orchestrator/duplexOrchestrator.ts`); the gate must run with `JOI_FROZEN_EXCEPTION=DEC-061_LAYER1_TO_MEMORY_MANAGER_PRODUCTION_WIRING`; the allowlist file `scripts/gate/frozen-exceptions/DEC-061_LAYER1_TO_MEMORY_MANAGER_PRODUCTION_WIRING.txt` lists three allowed paths: `src/orchestrator/duplexOrchestrator.ts` (the sole frozen-pattern hit) + `tests/orchestrator/memoryUseModeLayer1WiringIntegration.test.ts` (newly created audit entry; `tests/**` is outside FROZEN_PATTERNS following the DEC-060 audit convention) + `tests/affect/affectiveSignalSnapshotBoundary.test.ts` (the v0.3-locked specified-consumer exception audit entry; also outside FROZEN_PATTERNS, listed only for audit); the allowlist never includes `src/types.ts` / `src/providers/interfaces.ts` / `src/memory/**` / `src/affect/**` / `src/routing/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**` / `src/contracts/**`.
- 安全约束：
  Safety constraints:
  - 不修改 `src/types.ts` / `src/providers/interfaces.ts`（永久冻结）；不修改 `ServerMessage` / WebSocket envelope / Unity-facing contract；不外泄派生字段到 product channel；新加 `ServerMessage` 边界测试守护本约束。
    No modification of `src/types.ts` / `src/providers/interfaces.ts` (permanently frozen); no modification of `ServerMessage` / WebSocket envelope / Unity-facing contract; no derived-field exposure to any product channel; a new `ServerMessage` boundary test guards this constraint.
  - 不调用 LLM / TTS / ASR / vendor / 任何外部服务；不发起任何网络请求；不写盘外资源；helper 与 merge 逻辑不访问 `process.env`，仅 `isLayer1ProductionWiringEnabled()` 这一个 isolated helper 读取 `JOI_LAYER1_PRODUCTION_WIRING_ENABLED`。
    No LLM / TTS / ASR / vendor / external-service call; no network request; no disk write beyond local fixtures; the helper and merge logic do NOT access `process.env`; only the single isolated helper `isLayer1ProductionWiringEnabled()` reads `JOI_LAYER1_PRODUCTION_WIRING_ENABLED`.
  - helper 不读 `userText`；不传任何 `FORBIDDEN_RAW_CONTENT_KEYS` 列出的 key 进 `buildAffectiveSignalSnapshot`；不接收真实多模态信号（mic / camera / facial / gaze / posture / proximity 全部未接入）；不构建 classifier / VAD / MoE；不构建训练数据集（D6 不存在）。
    The helper does NOT read `userText`; does NOT pass any key listed in `FORBIDDEN_RAW_CONTENT_KEYS` to `buildAffectiveSignalSnapshot`; does NOT ingest any real multimodal signal (mic / camera / facial / gaze / posture / proximity all uningested); does NOT build a classifier / VAD / MoE; does NOT build a training dataset (D6 does not exist).
  - flag-off 路径必须与今天 `runtimeContext` byte-equivalent（仅 `currentUserText` + `riskMode`）；GAP-09 firewall / GAP-10 resolver / GAP-11 telemetry 行为不变；既有 763 passed / 1 skipped 测试矩阵零回归，仅 `tests/orchestrator/memoryUseModeLayer1WiringIntegration.test.ts` 一个新文件增加 case。
    The flag-off path MUST be byte-equivalent to today's `runtimeContext` (only `currentUserText` + `riskMode`); GAP-09 firewall / GAP-10 resolver / GAP-11 telemetry behavior is unchanged; the existing 763 passed / 1 skipped test matrix has ZERO regression, only the one new file `tests/orchestrator/memoryUseModeLayer1WiringIntegration.test.ts` adds cases.
  - helper snapshot lifetime = `buildMemoryContext` 调用范围；不存盘、不入网、不入日志、不入 telemetry、不入 `ServerMessage` / WebSocket / Unity-facing contract；调用结束即可被 GC。
    Helper snapshot lifetime = scope of the `buildMemoryContext` call; never persisted to disk, never sent over the network, never logged, never pushed into telemetry, never serialized to `ServerMessage` / WebSocket / Unity-facing contract; GCed when the call returns.
  - 任何后续接入 real-user signal、引入 classifier、改 `sourceMode` / `dataClass` 集合、扩展 `SurfacingContext`、让 helper 读取 raw `userText` 的改动必须先关闭 Doc 39 §15 对应 readiness gate 并由独立 DEC 立案。
    Any subsequent change to ingest real-user signal, introduce a classifier, change the `sourceMode` / `dataClass` set, extend `SurfacingContext`, or let the helper read raw `userText` must first close the corresponding Doc 39 §15 readiness gate and be authorized by a separate DEC.
- 非主张（non-claims）：
  Non-claims:
  - 不主张 Layer 1 已采集任何真实用户信号；helper 输入仅来自 orchestrator 内部 turn metadata（`riskMode` 字符串），不读 raw text、不读多模态。
    Does not claim that Layer 1 has collected any real-user signal; the helper input comes only from orchestrator-internal turn metadata (the `riskMode` string), reads no raw text, reads no multimodal data.
  - 不主张 `MemoryUseModeResolver` 已使用 Layer 1 派生 fragility；resolver 在本 DEC 后仍仅通过 raw `currentUserText` fallback 路径感知 fragility；派生 fragility 接入留待未来独立 DEC。
    Does not claim that `MemoryUseModeResolver` consumes Layer 1 derived fragility; after this DEC the resolver still senses fragility only via the raw `currentUserText` fallback path; derived fragility wiring is reserved for a future separate DEC.
  - 不主张 `SurfacingContext` 已扩展；不主张已修改 `MemoryManager.buildSurfacingContext`；不主张 GAP-09 firewall 行为有任何变化。
    Does not claim that `SurfacingContext` has been extended; does not claim that `MemoryManager.buildSurfacingContext` has been modified; does not claim any change to GAP-09 firewall behavior.
  - 不主张已采集真实用户 telemetry；不主张已开始多模态采集；不主张已构建训练数据集；不主张已实现 classifier / VAD / MoE。
    Does not claim real-user telemetry has been collected; does not claim multimodal collection has begun; does not claim a training dataset has been built; does not claim a classifier / VAD / MoE has been implemented.
  - 不主张 TML interaction model 已进入 runtime；TML 仍为 research candidate，out of DEC-061 scope。
    Does not claim the TML interaction model has entered runtime; TML remains a research candidate, out of DEC-061 scope.
  - 不主张 Doc 27 §3.3 已 passed；不主张 Round-2A 已 completed；不主张已进行 official measurement；不主张满足 PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法；本 DEC 不是法律意见。
    Does not claim Doc 27 §3.3 has passed; does not claim Round-2A has been completed; does not claim any official measurement has been performed; does not claim PIPL / DSL / CSL / Generative-AI Interim Measures compliance; this DEC is not legal advice.
- Lifecycle：
  - 本 DEC 由 owner `Work Package B — DEC-061 implementation` 阶段授权，commit message：`feat(orchestrator): wire Layer 1 derived inputs into memory context behind flag`，由 `bash scripts/joi-after-action-gate.sh commit` 内部 push（带 `JOI_FROZEN_EXCEPTION=DEC-061_LAYER1_TO_MEMORY_MANAGER_PRODUCTION_WIRING`），无手动 git add / commit / push / amend / force。
    Authorized by the owner's `Work Package B — DEC-061 implementation` stage with the message `feat(orchestrator): wire Layer 1 derived inputs into memory context behind flag`; the push is performed inside `bash scripts/joi-after-action-gate.sh commit` (with `JOI_FROZEN_EXCEPTION=DEC-061_LAYER1_TO_MEMORY_MANAGER_PRODUCTION_WIRING`), with no manual git add / commit / push / amend / force.
  - 本 DEC 的 baseline 父提交是 `f868f78`（`docs(memo): amend Doc 42 boundary-test scope for DEC-061`，Doc 42 v0.3）；前置链路：Doc 42 v0.2 正文落地于 `1a6ca0c`，Doc 42 manifest 登记落地于 `4a1d6a9`，Doc 42 v0.3 boundary-test scope 修订落地于 `f868f78`。
    The baseline parent commit of this DEC is `f868f78` (`docs(memo): amend Doc 42 boundary-test scope for DEC-061`, Doc 42 v0.3); prerequisite chain: the Doc 42 v0.2 body landed in `1a6ca0c`, the Doc 42 manifest registration landed in `4a1d6a9`, and the Doc 42 v0.3 boundary-test scope revision landed in `f868f78`.
  - 本 DEC 不预授权后续任何 wiring 扩展（raw-text helper / `SurfacingContext` extension / 真实多模态 / classifier / training data / TML 接入 / consent wiring 等）；任何此类变动必须发布新设计 memo + 新 DEC。
    This DEC does not pre-authorize any subsequent wiring extension (raw-text helper / `SurfacingContext` extension / real multimodal / classifier / training data / TML wiring / consent wiring, etc.); any such change requires a new design memo plus a new DEC.

---

## Governance Record — Register Doc 43 in DOC_MANIFEST

治理记录 —— 将 Doc 43 登记进 DOC_MANIFEST

- 日期：2026-05-19
- 类型：Governance Record（非 DEC）。
  Type: Governance Record (non-DEC).
- 本条目**不是 DEC**；本条目**不消费 DEC-062**；DEC-062 仍保留给未来 Work Package C1 / Roadshow Multimodal Signal Contract + Debug Panel + Simulator 实施（参见 Doc 43 §0 / §1 / §9 / §10 / §11 与 §13 changelog v0.1）。
  This entry is NOT a DEC; this entry does NOT consume DEC-062; DEC-062 remains reserved for the future Work Package C1 / Roadshow Multimodal Signal Contract + debug panel + simulator implementation (see Doc 43 §0 / §1 / §9 / §10 / §11 and §13 changelog v0.1).
- 沿用 2026-05-18 owner 锁定的流程约定：DECISION_LOG 中 `## DEC-NNN — …` 编号条目仅用于 architecture / implementation / runtime / frozen-path 决定；manifest 登记、文档索引、housekeeping 等不授权 runtime 行为的治理动作可使用 `## Governance Record — …` 非 DEC 条目，前提是条目必须显式声明它不是 DEC、不预授权 runtime 行为、不预占任何保留 DEC 编号。
  Continues the owner-locked 2026-05-18 process convention: `## DEC-NNN — …` numbered entries in DECISION_LOG are reserved for architecture / implementation / runtime / frozen-path decisions; manifest registration, doc-index updates, and housekeeping that authorize no runtime behavior may use non-DEC `## Governance Record — …` entries, provided the entry explicitly states that it is not a DEC, pre-authorizes no runtime behavior, and pre-consumes no reserved DEC number.
- Doc 43 状态：Operational · Implementation Design Memo · Pre-implementation · Non-frozen · NOT implementation approval · NOT a DEC · 不消费 DEC-062 编号 · 不预授权 DEC-062 implementation。
  Doc 43 status: Operational · Implementation Design Memo · Pre-implementation · Non-frozen · NOT implementation approval · NOT a DEC · does NOT consume the DEC-062 number · does NOT pre-authorize the DEC-062 implementation.
- 范围：
  Scope:
  - 仅 `Docs/DOC_MANIFEST.json` 与 `DECISION_LOG.md` 两文件改动。
    Touches only `Docs/DOC_MANIFEST.json` and `DECISION_LOG.md`.
  - 在 `Docs/DOC_MANIFEST.json` `operational_docs` 数组中追加一项：`Docs/43_Roadshow_Multimodal_Signal_Contract_and_Debug_Simulator_Design_Memo.md`（status `Operational · Implementation Design Memo · Pre-implementation`、role `roadshow_multimodal_signal_contract_and_debug_simulator_design`、note 显式记录 pre-implementation / non-frozen / NOT implementation approval / NOT a DEC / 不授权 DEC-062 implementation / 不消费 DEC-062 编号 / gated by Doc 39 / Doc 40 / Doc 42 v0.3 / DEC-061 / TML 仍 out of scope）。
    Appends one entry to `Docs/DOC_MANIFEST.json` `operational_docs`: `Docs/43_Roadshow_Multimodal_Signal_Contract_and_Debug_Simulator_Design_Memo.md` (status `Operational · Implementation Design Memo · Pre-implementation`, role `roadshow_multimodal_signal_contract_and_debug_simulator_design`, note explicitly recording pre-implementation / non-frozen / NOT implementation approval / NOT a DEC / does not authorize DEC-062 implementation / does not consume the DEC-062 number / gated by Doc 39 / Doc 40 / Doc 42 v0.3 / DEC-061 / TML stays out of scope).
  - 本条目不修改 Doc 43 正文（已于 commit `ef62682` 由 `docs(memo): add Doc 43 roadshow multimodal signal contract and debug simulator design` 落地），也不修改 Doc 00–42 任意正文。
    Modifies neither the Doc 43 body (already landed in commit `ef62682` via `docs(memo): add Doc 43 roadshow multimodal signal contract and debug simulator design`), nor any Doc 00–42 body.
  - 不触动 `src/**`、`tests/**`、`scripts/**`、`public/**`、`package.json`、`CHANGELOG.md`、`Docs/Manus_Reports/**`、任何 fixture、`.env`、`artifacts/`、`logs/`、untracked Walla WEM 文件。
    Touches no `src/**`, `tests/**`, `scripts/**`, `public/**`, `package.json`, `CHANGELOG.md`, `Docs/Manus_Reports/**`, fixture, `.env`, `artifacts/`, `logs/`, or untracked Walla WEM file.
- 引用文档（仅为定位，未做正文修改）：
  References (for locating context only, no body edits):
  - Doc 37（HIMO Affective Runtime Architecture vNext）—— Layer 1 / Layer 3 边界 + Doc 43 所属架构层位（Layer 1 派生信号 + demo-only seam）。
    Doc 37 (HIMO Affective Runtime Architecture vNext) — Layer 1 / Layer 3 boundaries and the architectural layer Doc 43 belongs to (Layer 1 derived signals + demo-only seam).
  - Doc 39（HIMO Data Governance and Collection Readiness）—— D0–D6 数据分类与 §15 readiness gate；Doc 43 v1 锁定 `RoadshowSignal` 在 `demo_simulator` 路径产出 D0 synthetic fixture，在未来 `apple_bridge` 路径预留 D2 internal-only runtime metadata（C0 / C1 v1 不实施），严禁 D3 / D4 / D5 / D6；14 项 readiness gate 全部保持关闭。
    Doc 39 (HIMO Data Governance and Collection Readiness) — D0–D6 data classes and §15 readiness gates; Doc 43 v1 locks `RoadshowSignal` at D0 synthetic fixture on the `demo_simulator` path, reserves D2 internal-only runtime metadata for the future `apple_bridge` path (NOT implemented in C0 or C1 v1), and strictly forbids D3 / D4 / D5 / D6; all 14 readiness gates remain closed.
  - Doc 40（Layer 1 AffectiveSignalSnapshot Design Memo）—— DEC-059 已实施 v1 synthetic / dev-only 接缝；Doc 43 / DEC-062 v1 与 Layer 1 在 type system 上零耦合（不 import `src/affect/**`，独立 contract）。
    Doc 40 (Layer 1 AffectiveSignalSnapshot Design Memo) — DEC-059-implemented v1 synthetic / dev-only seam; Doc 43 / DEC-062 v1 has zero type-system coupling with Layer 1 (does not import from `src/affect/**`; a standalone contract).
  - Doc 42（Layer 1 → MemoryManager Production Wiring Design Memo）v0.3 —— DEC-061 已实施（commit `f2683ae`）；Doc 43 §11 OQ5 记录 `safetyStateHint × interactionState` 派生交集与 DEC-061 OQ-B `LAYER1_SAFETY_MODES = {"safety", "deescalation", "boundary"}` 的潜在重叠，留待未来独立 DEC 决策。
    Doc 42 (Layer 1 → MemoryManager Production Wiring Design Memo) v0.3 — DEC-061 implementation landed in commit `f2683ae`; Doc 43 §11 OQ5 records the potential overlap between the `safetyStateHint × interactionState` derivation and DEC-061 OQ-B's `LAYER1_SAFETY_MODES = {"safety", "deescalation", "boundary"}`, deferred to a future separate DEC.
  - Doc 43（Roadshow Multimodal Signal Contract and Debug Simulator Design Memo）—— 本治理记录登记对象；v0.1 owner-approved，已 commit `ef62682`。
    Doc 43 (Roadshow Multimodal Signal Contract and Debug Simulator Design Memo) — the subject of this governance record; v0.1 owner-approved, landed in commit `ef62682`.
- 非主张（non-claims）：
  Non-claims:
  - 本治理记录不预授权任何 `src/**` / `tests/**` / `scripts/**` / `public/**` 改动；任何此类改动必须由独立 DEC 重新立案。
    This governance record pre-authorizes no `src/**` / `tests/**` / `scripts/**` / `public/**` change; any such change must be re-authorized by a separate DEC.
  - 本治理记录不预授权 DEC-062；DEC-062 仍保留为未来 Work Package C1 实施的预留编号；任何对 `src/roadshow/**`、`public/debug.html`、`public/roadshow-simulator.js`、`tests/roadshow/**`、`src/websocket/server.ts` HTTP 分支（`/api/dev/roadshow/signal`）、或将 `RoadshowSignal` 接入 `DuplexOrchestrator` / `MemoryManager` / `SurfacingContext` 的任何 wiring 必须发布新 DEC-062（或更晚独立 DEC），并对 Doc 43 §11 OQ1-OQ6 中影响数据治理边界的升级路径先关闭 Doc 39 §15 对应 readiness gate。
    This governance record does not pre-authorize DEC-062; DEC-062 remains the reserved number for the future Work Package C1 implementation; any change under `src/roadshow/**`, `public/debug.html`, `public/roadshow-simulator.js`, `tests/roadshow/**`, the HTTP branch (`/api/dev/roadshow/signal`) in `src/websocket/server.ts`, or any wiring that connects `RoadshowSignal` into `DuplexOrchestrator` / `MemoryManager` / `SurfacingContext`, must publish a new DEC-062 (or a later separate DEC); any upgrade path under Doc 43 §11 OQ1-OQ6 that crosses the data-governance boundary must first close the corresponding Doc 39 §15 readiness gate.
  - 本治理记录不创建任何 frozen-exception 文件；不修改 `scripts/joi-after-action-gate.sh`；不修改 `scripts/gate/frozen-exceptions/**`。
    This governance record creates no frozen-exception file; it modifies neither `scripts/joi-after-action-gate.sh` nor `scripts/gate/frozen-exceptions/**`.
  - 本治理记录不引入任何 feature flag；Doc 43 中提及的 `JOI_ROADSHOW_INGEST_ENABLED` 与 `JOI_ROADSHOW_PANEL_ENABLED` 仅为设计层面 placeholder（一为未来 server-side HTTP ingest gate、一为 client-side `localStorage` panel gate），均未在 runtime 出现；本治理记录不读取 `process.env`、不读取 `localStorage`。
    This governance record introduces no feature flag; the `JOI_ROADSHOW_INGEST_ENABLED` and `JOI_ROADSHOW_PANEL_ENABLED` mentioned in Doc 43 are design-level placeholders only (the former a future server-side HTTP ingest gate, the latter a client-side `localStorage` panel gate); neither is present in runtime; this governance record reads neither `process.env` nor `localStorage`.
  - 不主张 runtime 行为发生任何变化；GAP-09 / GAP-10 / GAP-11 / DEC-059 / DEC-060 / DEC-061 行为保持锁定。
    Does not claim any runtime behavior change; GAP-09 / GAP-10 / GAP-11 / DEC-059 / DEC-060 / DEC-061 behavior remains locked.
  - 不接真实摄像头、不接真实麦克风、不接 MacBook / iPhone / iPad 实采；不实施 simulator；不实施 debug panel；不实施 `/api/dev/roadshow/signal` endpoint；不触动任何 Mac / Apple bridge 代码。
    No real camera, no real microphone, no MacBook / iPhone / iPad capture; no simulator implementation; no debug panel implementation; no `/api/dev/roadshow/signal` endpoint implementation; no Mac / Apple bridge code touched.
  - 不修改 `src/types.ts` / `src/providers/interfaces.ts` / `ServerMessage` / WebSocket envelope / Unity-facing contract；不扩 `ClientMessage` / `ServerMessage` 联合；不新增 envelope event；不修改 `src/affect/**` / `src/memory/**` / `src/orchestrator/duplexOrchestrator.ts` / `src/routing/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**` / `src/contracts/**`；不修改 `tests/affect/affectiveSignalSnapshotBoundary.test.ts`（其 Doc 42 v0.3 / DEC-061 specified-consumer 例外保持原样，不放宽）。
    Does not modify `src/types.ts` / `src/providers/interfaces.ts` / `ServerMessage` / the WebSocket envelope / the Unity-facing contract; does not extend the `ClientMessage` / `ServerMessage` unions; adds no envelope event; does not modify `src/affect/**` / `src/memory/**` / `src/orchestrator/duplexOrchestrator.ts` / `src/routing/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**` / `src/contracts/**`; does not modify `tests/affect/affectiveSignalSnapshotBoundary.test.ts` (its Doc 42 v0.3 / DEC-061 specified-consumer exception remains as is, not widened).
  - 不接入真实用户 telemetry；不启动多模态采集（mic / camera / facial / gaze / posture / proximity 全未接）；不构建训练数据集（D6 不存在）；不实施 classifier / VAD / MoE；不调 vendor / LLM / TTS / ASR；不发起任何网络请求；不写盘外资源；TML interaction model 仍 out of Doc 43 / Work Package C1 / DEC-062 scope。
    Does not enable real-user telemetry; does not start multimodal collection (mic / camera / facial / gaze / posture / proximity all uningested); does not build a training dataset (D6 does not exist); does not implement a classifier / VAD / MoE; does not call any vendor / LLM / TTS / ASR; performs no network request; writes no disk resource; the TML interaction model remains out of Doc 43 / Work Package C1 / DEC-062 scope.
  - 未来 Work Package C1 / DEC-062 implementation 必须由独立 owner-authorized implementation session 发布新 DEC-062（或非 DEC 提交，依 Doc 43 §11 OQ1 owner 最终决策），并独立通过 `bash scripts/joi-after-action-gate.sh commit` 走 gate 流程；本治理记录不预占该 session 的任何决策。
    The future Work Package C1 / DEC-062 implementation must be published by a separate owner-authorized implementation session as a new DEC-062 (or a non-DEC commit, depending on the owner's final decision per Doc 43 §11 OQ1) and shipped independently through `bash scripts/joi-after-action-gate.sh commit`; this governance record pre-decides nothing for that session.
  - 不主张 Doc 27 §3.3 已 passed；不主张 Round-2A 已 completed；不主张已进行 official measurement；不主张满足 PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法；本治理记录不是法律意见。
    Does not claim Doc 27 §3.3 has passed; does not claim Round-2A has been completed; does not claim any official measurement has been performed; does not claim PIPL / DSL / CSL / Generative-AI Interim Measures compliance; this governance record is not legal advice.
- Lifecycle：
  - 本治理记录由 owner `Work Package C0 — Doc 43 manifest registration` 阶段授权，commit message：`chore(governance): register Doc 43 in doc manifest`，由 `bash scripts/joi-after-action-gate.sh commit` 内部 push，无手动 git add / commit / push / amend / force。
    Authorized by the owner's `Work Package C0 — Doc 43 manifest registration` stage with the message `chore(governance): register Doc 43 in doc manifest`; the push is performed inside `bash scripts/joi-after-action-gate.sh commit`, with no manual git add / commit / push / amend / force.
  - 本治理记录的父提交是 `ef62682`（`docs(memo): add Doc 43 roadshow multimodal signal contract and debug simulator design`，Work Package C0 / Option B Commit 1，已落地）；本治理记录是 Work Package C0 的独立 Governance Record commit（沿用 Doc 42 / `4a1d6a9` pattern），仅追加 manifest 登记与本条目；与 Doc 43 正文 commit 严格分离，不混合 Doc 43 正文改动。
    The parent commit of this governance record is `ef62682` (`docs(memo): add Doc 43 roadshow multimodal signal contract and debug simulator design`, Work Package C0 / Option B Commit 1, already landed); this governance record is the separate Governance Record commit of Work Package C0 (following the Doc 42 / `4a1d6a9` pattern), appending only the manifest registration and this entry; strictly separated from the Doc 43 body commit with no Doc 43 body change mixed in.

---

## DEC-062 — Implement RoadshowSignal contract + local simulator + debug panel (demo-only)

实施 RoadshowSignal 契约 + 本地 simulator + debug panel（demo-only）

- 日期：2026-05-19
- 类别：Implementation / Demo-only seam / Layer-1-adjacent multimodal contract（不触碰任何 frozen path；不接 production runtime）。
  Category: Implementation / Demo-only seam / Layer-1-adjacent multimodal contract (touches no frozen path; not wired into production runtime).
- 编号消费：本 DEC 消费 `DEC-062` 编号（Doc 43 §11 OQ1 owner 决策：consume）。本 DEC 是 Work Package C1 的实施 DEC，授权范围由 Doc 43 v0.1 §3 / §4 / §6 / §7 / §8 / §10 + Owner Q1-Q5 + OQ1-OQ6 决策锁定。
  Number consumption: this DEC consumes the `DEC-062` number (Doc 43 §11 OQ1 owner decision: consume). This DEC is the Work Package C1 implementation DEC; its scope is locked by Doc 43 v0.1 §3 / §4 / §6 / §7 / §8 / §10 together with the owner's Q1-Q5 / OQ1-OQ6 decisions.
- 范围：
  Scope:
  - 新增 `src/roadshow/roadshowSignalTypes.ts`：定义 8 个封闭枚举（`RoadshowSource` / `RoadshowProximity` / `RoadshowGaze` / `RoadshowPosture` / `RoadshowSpeechPace` / `RoadshowVoiceEnergy` / `RoadshowSilence` / `RoadshowInteractionState`）+ `RoadshowScenarioSlug` 联合（Owner OQ3 锁定 5 个 slug：`approach_screen` / `long_silence` / `fast_speech` / `fragile_memory` / `leaving_frame`）+ `RoadshowSignal` interface（`confidence ∈ [0, 1]` finite、`timestampMs` 非负有限、`sessionId` / `turnId` 不透明可选字符串）+ `FORBIDDEN_RAW_KEYS` 常量（Doc 43 §4 = DEC-059 既有 15 个 key + roadshow 扩展 14 个 key，共 29 个）+ 各封闭枚举对应的字面量数组（validator + tests 消费）。
    Adds `src/roadshow/roadshowSignalTypes.ts`: 8 closed enums + the `RoadshowScenarioSlug` union (owner-locked OQ3 five slugs) + the `RoadshowSignal` interface (`confidence ∈ [0, 1]` finite, non-negative finite `timestampMs`, opaque optional `sessionId` / `turnId`) + the `FORBIDDEN_RAW_KEYS` constant (Doc 43 §4 = DEC-059's 15 keys + 14 roadshow extension keys = 29 total) + per-enum literal arrays consumed by the validator and tests.
  - 新增 `src/roadshow/roadshowSignalValidator.ts`：pure zod 校验器 `validateRoadshowSignal(input)`，先做 `FORBIDDEN_RAW_KEYS` 拒收（per-key 结构化错误），再做 zod `.strict()` schema 校验（unknown 字段拒收 + 类型 / 枚举 / 范围校验）；返回 `{ ok: true; signal: RoadshowSignal } | { ok: false; errors: readonly string[] }` discriminated union。不读 `process.env`、不读 `localStorage`、不写盘、不发起网络请求、不调 vendor / LLM / TTS / ASR。
    Adds `src/roadshow/roadshowSignalValidator.ts`: a pure zod validator `validateRoadshowSignal(input)` that first runs `FORBIDDEN_RAW_KEYS` rejection (per-key structured error), then runs zod `.strict()` schema validation (unknown-field rejection + type / enum / range checks); returns a discriminated union `{ ok: true; signal: RoadshowSignal } | { ok: false; errors: readonly string[] }`. Does not read `process.env`, does not read `localStorage`, does not write disk, performs no network request, calls no vendor / LLM / TTS / ASR.
  - 新增 `src/roadshow/index.ts`：internal-only barrel；仅 re-export `RoadshowSignal` + 8 个 enum types + `RoadshowScenarioSlug` + `FORBIDDEN_RAW_KEYS` + 各枚举字面量数组 + `ROADSHOW_SCENARIO_SLUGS` + `validateRoadshowSignal` + `RoadshowSignalValidationResult`。**不**被 `src/types.ts` 引用、**不**被 `src/providers/interfaces.ts` 引用、**不**被 `src/contracts/**` / `src/orchestrator/**` / `src/routing/**` / `src/duplex/**` / `src/affect/**` / `src/memory/**` / `src/websocket/**` / `src/safety/**` / `src/emotion/**` 引用；仅供 `src/roadshow/**` 与 `tests/roadshow/**` 消费。
    Adds `src/roadshow/index.ts`: internal-only barrel; only re-exports `RoadshowSignal` + the 8 enum types + `RoadshowScenarioSlug` + `FORBIDDEN_RAW_KEYS` + the per-enum literal arrays + `ROADSHOW_SCENARIO_SLUGS` + `validateRoadshowSignal` + `RoadshowSignalValidationResult`. NOT referenced by `src/types.ts` / `src/providers/interfaces.ts` / `src/contracts/**` / `src/orchestrator/**` / `src/routing/**` / `src/duplex/**` / `src/affect/**` / `src/memory/**` / `src/websocket/**` / `src/safety/**` / `src/emotion/**`; consumed only by `src/roadshow/**` and `tests/roadshow/**`.
  - 新增 `public/roadshow-simulator.js`：pure-frontend ES module；导出 `BASELINE_SIGNAL` / `SCENARIO_PRESETS` / `ROADSHOW_SCENARIO_SLUGS` / `getCurrentSignal` / `getRecentSignals` / `emitSignal` / `applyScenario` / `resetToBaseline` / `validateSignal` / `getActiveScenario`；在 `window.__joiRoadshowSimulator__` 上暴露同款 frozen 表面；维护 ≤ 5 条 ring buffer（FIFO）；每次 `emitSignal` / `applyScenario` 派发 `CustomEvent("roadshow-signal", { detail })`；首次加载时 `console.warn` 一次"JOI roadshow simulator is demo-only: no real sensor, no production claim."（Owner OQ2 锁定）。不接真实摄像头 / 麦克风 / 实采、不发起任何网络请求、不写盘、不发 WebSocket、不调 vendor。
    Adds `public/roadshow-simulator.js`: pure-frontend ES module; exports `BASELINE_SIGNAL` / `SCENARIO_PRESETS` / `ROADSHOW_SCENARIO_SLUGS` / `getCurrentSignal` / `getRecentSignals` / `emitSignal` / `applyScenario` / `resetToBaseline` / `validateSignal` / `getActiveScenario`; mirrors the same frozen surface on `window.__joiRoadshowSimulator__`; maintains a ring buffer of ≤ 5 entries (FIFO); each `emitSignal` / `applyScenario` dispatches `CustomEvent("roadshow-signal", { detail })`; on first load it `console.warn`s once "JOI roadshow simulator is demo-only: no real sensor, no production claim." (owner-locked OQ2). No real camera / mic / capture, no network request, no disk write, no WebSocket emit, no vendor call.
  - 修改 `public/debug.html`：仅在既有 `Avatar Runtime` 卡片所在 `<section class="grid two">` 与 `文本注入与策略推断 · Text Inject & Strategy` 所在 `<section class="split">` 之间追加一个新 `<section class="grid" id="roadshowSection" style="display:none">`，包含 9-cell stat-grid（source / proximity / gaze / posture / speechPace / voiceEnergy / silence / interactionState / confidence）+ 3-cell DEC-061 mirror placeholder stat-grid（`JOI_LAYER1_PRODUCTION_WIRING_ENABLED` / `safetyStateHint observed` / `HIMO cautious path`，均仅 placeholder，不接 runtime；Owner OQ Q3 锁定）+ 5 个 scenario 按钮（双标签 `中文 / english_slug`，Owner OQ Q4 锁定）+ `重置基线 / reset baseline` 按钮 + `active scenario` pill + 5-row history `<pre>`。在文件末尾追加一个独立 `<script type="module">` bootstrap：仅当 `localStorage.JOI_ROADSHOW_PANEL_ENABLED === "true"` 时 unhide section + 动态 `import("./roadshow-simulator.js")` + 监听 `roadshow-signal` CustomEvent 渲染。既有 1070 行 + 新增 ~62 行 section + ~70 行 module script；既有所有 stat-grid / DEC-054 filter / 5 layer color system / debug_snapshot 协议 / WebSocket 通路完全不动。不修改 `ServerMessage` / WebSocket envelope / Unity-facing contract、不读 `process.env`、不新增 fetch / xhr / ws 调用。
    Modifies `public/debug.html`: adds one new `<section class="grid" id="roadshowSection" style="display:none">` strictly between the Avatar Runtime `<section class="grid two">` and the Text Inject `<section class="split">`, containing a 9-cell stat-grid (source / proximity / gaze / posture / speechPace / voiceEnergy / silence / interactionState / confidence) + a 3-cell DEC-061 mirror placeholder stat-grid (`JOI_LAYER1_PRODUCTION_WIRING_ENABLED` / `safetyStateHint observed` / `HIMO cautious path`, all placeholders only, NOT wired to runtime; owner-locked OQ Q3) + five scenario buttons (dual-label `Chinese / english_slug`, owner-locked OQ Q4) + a `reset baseline` button + an `active scenario` pill + a 5-row history `<pre>`. Appends a separate `<script type="module">` bootstrap at file end that unhides the section + dynamically `import("./roadshow-simulator.js")` + listens to the `roadshow-signal` CustomEvent for rendering — only when `localStorage.JOI_ROADSHOW_PANEL_ENABLED === "true"`. The pre-existing 1070 lines stay byte-equivalent; all existing stat-grids / DEC-054 filters / 5-layer colour system / `debug_snapshot` protocol / WebSocket path are untouched. Does not modify `ServerMessage` / the WebSocket envelope / the Unity-facing contract; does not read `process.env`; adds no fetch / xhr / ws call.
  - 新增 `tests/roadshow/roadshowSignalContract.test.ts`：覆盖 (a) 基线 signal 接收 + 所有 `source` enum + sessionId/turnId opaque 接收 + confidence-presets 接收；(b) 8 个分类字段每个至少 1 个 invalid case 拒收；(c) `confidence` NaN / ±Infinity / negative / >1 / non-number / missing 拒收；(d) `timestampMs` NaN / Infinity / negative / non-number 拒收，零 timestampMs 接收；(e) sessionId / turnId 空字符串拒收；(f) zod strict 模式 unknown field 拒收，null / 非对象 / 数组拒收；(g) **每个 `FORBIDDEN_RAW_KEYS` 都有 named test case**（29 个，owner-locked，no loop-over-array silent test）+ FORBIDDEN_RAW_KEYS audit shape-stable 断言。
    Adds `tests/roadshow/roadshowSignalContract.test.ts`: covers (a) baseline signal acceptance + every `source` enum + opaque sessionId/turnId acceptance + the confidence-presets; (b) at least 1 invalid case per categorical field; (c) `confidence` rejection of NaN / ±Infinity / negative / >1 / non-number / missing; (d) `timestampMs` rejection of NaN / Infinity / negative / non-number, zero accepted; (e) empty sessionId / turnId rejection; (f) zod strict-mode unknown-field rejection + null / non-object / array rejection; (g) **a named test case for every `FORBIDDEN_RAW_KEYS` entry** (29 entries, owner-locked, no loop-over-array silent test) + a FORBIDDEN_RAW_KEYS audit shape-stable assertion.
  - 新增 `tests/roadshow/roadshowSimulatorScenarios.test.ts`：覆盖 (a) 5-slug union frozen + 与 `src/roadshow/index.ts` 导出的 `ROADSHOW_SCENARIO_SLUGS` 完全一致；(b) 每个 scenario 一个 named case：`applyScenario(slug)` 后 `getCurrentSignal()` 字段值与 Doc 43 §8 preset 完全匹配 + simulator validator + runtime zod validator 都接收 + active scenario pill 更新；(c) ring buffer FIFO 至多 5 条 + 最近 emit 在 index 0 + getRecentSignals 返回深拷贝；(d) replaceability invariance：`source="apple_bridge"` twin 通过两种 validator + 除 source / timestampMs 之外字段 byte-equivalent；(e) `emitSignal` 在 forbidden raw key / unknown field / 导致 invalid signal 时 throw。
    Adds `tests/roadshow/roadshowSimulatorScenarios.test.ts`: covers (a) 5-slug union frozen + identical to `ROADSHOW_SCENARIO_SLUGS` exported from `src/roadshow/index.ts`; (b) one named case per scenario asserting `getCurrentSignal()` exactly matches the Doc 43 §8 preset after `applyScenario(slug)` + the simulator validator and the runtime zod validator both accept + the active scenario pill updates; (c) ring-buffer FIFO at most 5 + most recent emit at index 0 + `getRecentSignals` returns deep clones; (d) replaceability invariance — an `source="apple_bridge"` twin passes both validators and stays byte-equivalent in every non-source / non-timestamp field; (e) `emitSignal` throws on forbidden raw keys / unknown fields / patches that would produce an invalid signal.
  - 新增 `tests/roadshow/roadshowBoundary.test.ts`：覆盖 (a) `src/types.ts` / `src/providers/interfaces.ts` / `src/contracts/**` / `src/orchestrator/**` / `src/memory/**` / `src/affect/**` / `src/routing/**` / `src/duplex/**` / `src/safety/**` / `src/emotion/**` / `src/websocket/**` 静态文本扫描不含 16 个 roadshow token（`RoadshowSignal` / `RoadshowSource` / `RoadshowScenarioSlug` / 各 enum type / `validateRoadshowSignal` / `roadshow-signal` / `demo_simulator` / `apple_bridge` / `ROADSHOW_SCENARIO_SLUGS` / `ROADSHOW_SOURCE_VALUES`）；(b) export-closure 扫描：仅 `src/roadshow/**` 与 `tests/roadshow/**` 可 import from `src/roadshow/**`，其它 `src/**` 文件全部 byte-equivalent zero-importer；(c) dynamic `ServerMessage` 样本序列化无 roadshow token + manually-injected `meta.source="demo_simulator"` pollution detector 命中；(d) `src/types.ts` ClientMessage 5 个既有 discriminant 仍存在 + `"roadshow_signal_v1"` / `"roadshow_signal"` 字面量 byte-equivalent 不出现。
    Adds `tests/roadshow/roadshowBoundary.test.ts`: covers (a) static-text scan of `src/types.ts` / `src/providers/interfaces.ts` / `src/contracts/**` / `src/orchestrator/**` / `src/memory/**` / `src/affect/**` / `src/routing/**` / `src/duplex/**` / `src/safety/**` / `src/emotion/**` / `src/websocket/**` contains none of the 16 roadshow tokens (`RoadshowSignal` / `RoadshowSource` / `RoadshowScenarioSlug` / each enum type / `validateRoadshowSignal` / `roadshow-signal` / `demo_simulator` / `apple_bridge` / `ROADSHOW_SCENARIO_SLUGS` / `ROADSHOW_SOURCE_VALUES`); (b) export-closure scan: only `src/roadshow/**` and `tests/roadshow/**` may import from `src/roadshow/**`, with every other `src/**` file byte-equivalent zero-importer; (c) dynamic `ServerMessage` samples serialise without any roadshow token + the manually-injected `meta.source="demo_simulator"` pollution detector fires; (d) the five existing `src/types.ts` ClientMessage discriminants stay present + the `"roadshow_signal_v1"` / `"roadshow_signal"` literals stay byte-equivalent absent.
  - 不修改 `src/types.ts`、`src/providers/interfaces.ts`、`ServerMessage` / WebSocket envelope、Unity-facing contract、`src/affect/**`、`src/memory/**`、`src/orchestrator/duplexOrchestrator.ts`、`src/websocket/**`、`src/contracts/**`、`src/routing/**`、`src/duplex/**`、`src/emotion/**`、`src/safety/**`、`tests/affect/affectiveSignalSnapshotBoundary.test.ts`（Doc 42 v0.3 / DEC-061 specified-consumer 例外保持原样，不放宽）、`tests/memory/**`、`tests/orchestrator/**`、`scripts/**`（不创建 frozen-exception 文件——`src/roadshow/**` 不在 `FROZEN_PATTERNS` 中，无需 `JOI_FROZEN_EXCEPTION`）、`package.json`（zod 与 vitest 在 DEC-061 之前已存在，DEC-062 仅消费）、`CHANGELOG.md`、`Docs/DOC_MANIFEST.json`、Doc 00–43 正文（含 Doc 43 v0.1 自身）、`Docs/Manus_Reports/**`、任何 fixture / `.env` / `artifacts/` / `logs/`、untracked Walla WEM 文件。
    Does not modify `src/types.ts`, `src/providers/interfaces.ts`, `ServerMessage` / the WebSocket envelope, the Unity-facing contract, `src/affect/**`, `src/memory/**`, `src/orchestrator/duplexOrchestrator.ts`, `src/websocket/**`, `src/contracts/**`, `src/routing/**`, `src/duplex/**`, `src/emotion/**`, `src/safety/**`, `tests/affect/affectiveSignalSnapshotBoundary.test.ts` (the Doc 42 v0.3 / DEC-061 specified-consumer exception stays as is, not widened), `tests/memory/**`, `tests/orchestrator/**`, `scripts/**` (creates no frozen-exception file — `src/roadshow/**` is NOT in `FROZEN_PATTERNS`, so no `JOI_FROZEN_EXCEPTION` is needed), `package.json` (zod and vitest existed before DEC-061; DEC-062 only consumes them), `CHANGELOG.md`, `Docs/DOC_MANIFEST.json`, Doc 00–43 bodies (including Doc 43 v0.1 itself), `Docs/Manus_Reports/**`, any fixture / `.env` / `artifacts/` / `logs/`, the untracked Walla WEM file.
- Frozen-path impact：
  Frozen-path impact:
  - 本 DEC 不触碰任何 `FROZEN_PATTERNS` 项目（`src/types.ts` / `src/providers/interfaces.ts` / `src/orchestrator/` / `src/contracts/` / `src/routing/` / `src/duplex/` / `src/emotion/` / `src/memory/` / `src/safety/` / `Docs/00_…` ~ `Docs/26_`）；不需要 `JOI_FROZEN_EXCEPTION` 环境变量；不需要 `scripts/gate/frozen-exceptions/**` 新增 allowlist。
    This DEC touches no `FROZEN_PATTERNS` entry; needs no `JOI_FROZEN_EXCEPTION` env var; adds no allowlist under `scripts/gate/frozen-exceptions/**`.
- 引用文档（仅为定位，未做正文修改）：
  References (for locating context only, no body edits):
  - Doc 39（HIMO Data Governance and Collection Readiness）—— D0-D6 数据分类与 §15 readiness gate；DEC-062 v1 锁定 `RoadshowSignal` 在 `demo_simulator` 路径产出 D0 synthetic fixture，未来 `apple_bridge` 路径预留 D2 internal-only runtime metadata（**本 DEC 不实施 `apple_bridge` 通路**），严禁 D3 / D4 / D5 / D6；14 项 readiness gate 全部保持关闭。
    Doc 39 — D0-D6 data classes and §15 readiness gates; DEC-062 v1 locks `RoadshowSignal` at D0 synthetic fixture on the `demo_simulator` path, reserves D2 internal-only runtime metadata for the future `apple_bridge` path (**this DEC does NOT implement the `apple_bridge` channel**), strictly forbids D3 / D4 / D5 / D6; all 14 readiness gates remain closed.
  - Doc 40（Layer 1 AffectiveSignalSnapshot Design Memo）—— DEC-059 已实施 v1 synthetic / dev-only 接缝；DEC-062 v1 与 Layer 1 在 type system 上零耦合（`src/roadshow/**` 不 import `src/affect/**`；FORBIDDEN_RAW_KEYS 是 DEC-059 集合的审计 superset 但 type system 上独立常量）。
    Doc 40 — DEC-059's v1 synthetic / dev-only seam; DEC-062 v1 has zero type-system coupling with Layer 1 (`src/roadshow/**` does not import `src/affect/**`; FORBIDDEN_RAW_KEYS is an audit superset of the DEC-059 set but an independent constant in the type system).
  - Doc 42 v0.3 / DEC-061（Layer 1 → MemoryManager Production Wiring）—— Owner OQ5 锁定：DEC-062 v1 **不**接 DEC-061 `safetyStateHint`；`interactionState="boundary"` 仅是 debug panel 状态，不映射 runtime；任何让 `RoadshowSignal` 接入 `DuplexOrchestrator.runtimeContext` / `MemoryManager` / `MemoryFirewall` / `MemoryTelemetry` / `SurfacingContext` 的 wiring 必须发布独立 DEC（不属 DEC-062 v1 scope）。`tests/affect/affectiveSignalSnapshotBoundary.test.ts` 的 Doc 42 v0.3 / DEC-061 specified-consumer 例外保持原样，本 DEC 不放宽其例外集合。
    Doc 42 v0.3 / DEC-061 — owner-locked OQ5: DEC-062 v1 does NOT wire into DEC-061's `safetyStateHint`; `interactionState="boundary"` is debug-panel state only and is not mapped to runtime; any wiring that lets `RoadshowSignal` enter `DuplexOrchestrator.runtimeContext` / `MemoryManager` / `MemoryFirewall` / `MemoryTelemetry` / `SurfacingContext` requires a separate DEC (NOT in DEC-062 v1 scope). The Doc 42 v0.3 / DEC-061 specified-consumer exception in `tests/affect/affectiveSignalSnapshotBoundary.test.ts` stays as is; this DEC does NOT widen its exception set.
  - Doc 43（Roadshow Multimodal Signal Contract and Debug Simulator Design Memo）v0.1 —— 本 DEC 实施的前置设计 memo；v0.1 owner-approved，commit `ef62682`；manifest 登记 commit `741bc45`；OQ1-OQ6 owner 决策见下文 lifecycle。
    Doc 43 v0.1 — pre-implementation design memo for this DEC; v0.1 owner-approved in commit `ef62682`; manifest registration in commit `741bc45`; OQ1-OQ6 owner decisions are recorded in the lifecycle section below.
- 非主张（non-claims）：
  Non-claims:
  - **Runtime behavior unchanged**：`localStorage.JOI_ROADSHOW_PANEL_ENABLED` 默认 `false`；默认打开 debug panel 看不到 roadshow section；simulator 模块仅在 panel 启用时动态 import 加载；既有 `debug_snapshot` / WebSocket / `ServerMessage` / Unity / GAP-09 / GAP-10 / GAP-11 / DEC-059 / DEC-060 / DEC-061 路径全部 byte-equivalent。
    Runtime behavior unchanged: `localStorage.JOI_ROADSHOW_PANEL_ENABLED` defaults to `false`; opening the debug panel by default reveals no roadshow section; the simulator module is dynamically imported only when the panel is enabled; the existing `debug_snapshot` / WebSocket / `ServerMessage` / Unity / GAP-09 / GAP-10 / GAP-11 / DEC-059 / DEC-060 / DEC-061 paths stay byte-equivalent.
  - **Data class**：所有 v1 `RoadshowSignal` 来自 `demo_simulator`，等级 D0 synthetic fixture；`apple_bridge` D2 通路本 DEC **不**实施；D3 / D4 / D5 / D6 严禁。
    Data class: every v1 `RoadshowSignal` originates from `demo_simulator` at D0 synthetic fixture; the `apple_bridge` D2 channel is NOT implemented by this DEC; D3 / D4 / D5 / D6 are strictly forbidden.
  - **Feature flags**：本 DEC 不引入任何 server-side env var；client-side `localStorage.JOI_ROADSHOW_PANEL_ENABLED` 仅控制 debug panel section 是否渲染；不读 `process.env`；Doc 43 §9 提及的 `JOI_ROADSHOW_INGEST_ENABLED`（server-side HTTP ingest gate）与 `/api/dev/roadshow/signal` endpoint 本 DEC **不**实施，留待未来独立 owner-authorized session。
    Feature flags: this DEC introduces no server-side env var; the client-side `localStorage.JOI_ROADSHOW_PANEL_ENABLED` only gates whether the debug-panel section renders; does not read `process.env`; the `JOI_ROADSHOW_INGEST_ENABLED` server-side HTTP ingest gate and the `/api/dev/roadshow/signal` endpoint mentioned in Doc 43 §9 are NOT implemented by this DEC and remain deferred to a future independent owner-authorized session.
  - **No real camera / mic / Apple capture**：simulator 与 debug panel 不接 MacBook / iPhone / iPad / 摄像头 / 麦克风 / facial / gaze / posture / proximity 传感器；不调 OS-level API；不发起 getUserMedia / Permissions API / WebUSB / WebBluetooth / WebHID / WebRTC 任何调用。
    No real camera / mic / Apple capture: the simulator and debug panel are NOT wired to any MacBook / iPhone / iPad / camera / mic / facial / gaze / posture / proximity sensor; no OS-level API call; no `getUserMedia` / Permissions API / WebUSB / WebBluetooth / WebHID / WebRTC call is initiated.
  - **No classifier / VAD / MoE**：simulator 不做任何分类 / 概率推断 / 模型推理；不调 LLM / TTS / ASR / vendor。
    No classifier / VAD / MoE: the simulator performs no classification / probability inference / model call; no LLM / TTS / ASR / vendor call.
  - **No training data**：D6 训练数据集不存在；FORBIDDEN_RAW_KEYS 在 schema 校验前先拒收任何 raw audio / video / image / face / biometrics / depth / keypoints / 心率 / 皮电字段。
    No training data: D6 training dataset does not exist; FORBIDDEN_RAW_KEYS rejects any raw audio / video / image / face / biometrics / depth / keypoints / heart-rate / GSR field before schema validation.
  - **No ServerMessage / WebSocket / Unity contract change**：`src/types.ts` 永久冻结；`ClientMessage` / `ServerMessage` 联合 byte-equivalent；不新增 envelope event；boundary test 在静态文本 + 动态序列化两轴守护。
    No ServerMessage / WebSocket / Unity contract change: `src/types.ts` remains permanently frozen; the `ClientMessage` / `ServerMessage` unions are byte-equivalent; no envelope event added; the boundary test guards on both the static-text and the dynamic-serialization axes.
  - **No src/types.ts / src/providers/interfaces.ts change**：两个永久冻结接口 byte-equivalent；boundary test 显式扫描 0 roadshow token 出现。
    No src/types.ts / src/providers/interfaces.ts change: both permanently-frozen interfaces are byte-equivalent; the boundary test explicitly scans for zero roadshow tokens.
  - **No RoadshowSignal → DEC-061 safetyStateHint mapping**（Owner OQ5）：`interactionState="boundary"` 等所有 `RoadshowSignal` 字段在 C1 v1 中**不**派生 / **不**映射 / **不**传入 DEC-061 `safetyStateHint`；任何此类 wiring 必须由独立 DEC 立案。
    No RoadshowSignal → DEC-061 safetyStateHint mapping (owner-locked OQ5): in C1 v1 every `RoadshowSignal` field — including `interactionState="boundary"` — is NOT derived from / NOT mapped to / NOT fed into DEC-061's `safetyStateHint`; any such wiring requires a separate DEC.
  - **Future apple_bridge HTTP POST not implemented**：Doc 43 §9 的 `POST /api/dev/roadshow/signal` endpoint 与 `JOI_ROADSHOW_INGEST_ENABLED` feature flag 在本 DEC 范围内**不**引入；任何引入必须由独立 owner-authorized session（推荐独立 DEC）立案。Doc 43 §9 显式拒绝的 WebSocket typeguard-bypass discriminant 路径继续显式拒绝。
    Future apple_bridge HTTP POST not implemented: the `POST /api/dev/roadshow/signal` endpoint and the `JOI_ROADSHOW_INGEST_ENABLED` feature flag from Doc 43 §9 are NOT introduced by this DEC; their introduction requires an independent owner-authorized session (a separate DEC is recommended). The Doc 43 §9 explicitly-rejected WebSocket typeguard-bypass discriminant path remains explicitly rejected.
  - **TML out of scope**（Owner OQ6）：TML interaction model 仍仅为 research candidate；本 DEC 不引入任何 TML 字段、不为 TML 预留 wiring 接缝；任何 TML 接入按 `Docs/Manus_Reports/TML_Interaction_Model_Research_Index.md` §4 独立立案。
    TML out of scope (owner-locked OQ6): the TML interaction model remains research-only; this DEC introduces no TML field and reserves no TML wiring seam; any TML wiring follows the `Docs/Manus_Reports/TML_Interaction_Model_Research_Index.md` §4 path with separate authorization.
  - 不主张 Doc 27 §3.3 已 passed；不主张 Round-2A 已 completed；不主张已进行 official measurement；不主张满足 PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法；本 DEC 不是法律意见。
    Does not claim Doc 27 §3.3 has passed; does not claim Round-2A has been completed; does not claim any official measurement has been performed; does not claim PIPL / DSL / CSL / Generative-AI Interim Measures compliance; this DEC is not legal advice.
- Lifecycle：
  - Owner OQ1-OQ6 决策锁定：
    Owner OQ1-OQ6 decisions locked:
    - OQ1：consume `DEC-062` 编号（本 DEC entry 即编号 DEC）。
      OQ1: consume the `DEC-062` number (this DEC entry is the numbered DEC).
    - OQ2：simulator 首次加载 console.warn 一次"JOI roadshow simulator is demo-only: no real sensor, no production claim."。
      OQ2: the simulator `console.warn`s once on first load: "JOI roadshow simulator is demo-only: no real sensor, no production claim."
    - OQ3：5 个 slug 在 `RoadshowScenarioSlug` 联合中冻结（`approach_screen` / `long_silence` / `fast_speech` / `fragile_memory` / `leaving_frame`）。
      OQ3: the five slugs are frozen in the `RoadshowScenarioSlug` union.
    - OQ4：replaceability invariance tests 合并入 `tests/roadshow/roadshowSimulatorScenarios.test.ts`（不单独建 `roadshowReplaceabilityInvariance.test.ts`）。
      OQ4: the replaceability invariance tests live inside `tests/roadshow/roadshowSimulatorScenarios.test.ts` (no standalone `roadshowReplaceabilityInvariance.test.ts`).
    - OQ5：C1 v1 不做 `safetyStateHint × interactionState` runtime 映射；`interactionState="boundary"` 仅为 debug panel state；不接入 DEC-061 通路。
      OQ5: C1 v1 introduces no `safetyStateHint × interactionState` runtime mapping; `interactionState="boundary"` is debug-panel state only; not wired into the DEC-061 path.
    - OQ6：TML out of scope（重申）。
      OQ6: TML out of scope (restated).
  - 本 DEC 由 owner `Work Package C1 — DEC-062 implementation` 阶段授权，commit message：`feat(roadshow): add multimodal signal simulator and debug panel`，由 `bash scripts/joi-after-action-gate.sh commit` 内部 push（无需 `JOI_FROZEN_EXCEPTION`，因为 `src/roadshow/**` 不在 `FROZEN_PATTERNS` 中），无手动 git add / commit / push / amend / force。
    Authorized by the owner's `Work Package C1 — DEC-062 implementation` stage with the message `feat(roadshow): add multimodal signal simulator and debug panel`; the push is performed inside `bash scripts/joi-after-action-gate.sh commit` (no `JOI_FROZEN_EXCEPTION` is needed because `src/roadshow/**` is not in `FROZEN_PATTERNS`), with no manual git add / commit / push / amend / force.
  - 本 DEC 的 baseline 父提交是 `741bc45`（`chore(governance): register Doc 43 in doc manifest`，Work Package C0 Governance Record commit）；前置链路：Doc 43 v0.1 正文落地于 `ef62682`，Doc 43 manifest 登记落地于 `741bc45`，DEC-062 implementation 落地于本 commit。
    The baseline parent commit of this DEC is `741bc45` (`chore(governance): register Doc 43 in doc manifest`, the Work Package C0 Governance Record commit); prerequisite chain: the Doc 43 v0.1 body landed in `ef62682`, the Doc 43 manifest registration landed in `741bc45`, and the DEC-062 implementation landed in this commit.
  - 本 DEC 不预授权后续任何 wiring 扩展（`apple_bridge` HTTP POST endpoint / `JOI_ROADSHOW_INGEST_ENABLED` server-side flag / ingester → `DuplexOrchestrator` wiring / `safetyStateHint × interactionState` 派生 / `/api/dev/feature-flags` endpoint / `window.__joiRoadshowSimulator__` 暴露 production / 真实多模态 / classifier / training data / TML 接入 / consent wiring 等）；任何此类变动必须发布新设计 memo + 新 DEC。
    This DEC does not pre-authorize any subsequent wiring extension (`apple_bridge` HTTP POST endpoint / `JOI_ROADSHOW_INGEST_ENABLED` server-side flag / ingester → `DuplexOrchestrator` wiring / `safetyStateHint × interactionState` derivation / `/api/dev/feature-flags` endpoint / `window.__joiRoadshowSimulator__` production exposure / real multimodal / classifier / training data / TML wiring / consent wiring, etc.); any such change requires a new design memo plus a new DEC.

---

## Governance Record — Amend Doc 43 to v0.2 for DEC-063 HTTP Ingest Bridge

治理记录 —— 将 Doc 43 修订为 v0.2，记录 DEC-063 HTTP Ingest Bridge 治理决策

- 日期：2026-05-19
- 类型：Governance Record（非 DEC）。
  Type: Governance Record (non-DEC).
- 本条目**不是 DEC**；本条目**不消费 DEC-063**；DEC-063 仍保留给未来 Roadshow HTTP Ingest Bridge implementation（Doc 43 v0.2 §9.A / §10.A / §11 已锁定 implementation scope，但**仅治理层面**，必须由独立 owner-authorized session 在新 DEC-063 commit 中实施）。
  This entry is NOT a DEC; this entry does NOT consume DEC-063; DEC-063 remains reserved for the future Roadshow HTTP Ingest Bridge implementation (Doc 43 v0.2 §9.A / §10.A / §11 locks the implementation scope at the governance layer only; it must be implemented in a new DEC-063 commit by a separate owner-authorized session).
- 沿用 2026-05-18 owner 锁定的流程约定：DECISION_LOG 中 `## DEC-NNN — …` 编号条目仅用于 architecture / implementation / runtime / frozen-path 决定；治理层面的设计 memo 修订、文档版本号升级、open question 落子归档等不授权 runtime 行为的动作可使用 `## Governance Record — …` 非 DEC 条目，前提是条目必须显式声明它不是 DEC、不预授权 runtime 行为、不预占任何保留 DEC 编号。
  Continues the owner-locked 2026-05-18 process convention: `## DEC-NNN — …` numbered entries in DECISION_LOG are reserved for architecture / implementation / runtime / frozen-path decisions; governance-layer design-memo amendments, doc-version bumps, and open-question resolutions that authorize no runtime behavior may use non-DEC `## Governance Record — …` entries, provided the entry explicitly states that it is not a DEC, pre-authorizes no runtime behavior, and pre-consumes no reserved DEC number.
- Doc 43 v0.2 状态：Operational · Implementation Design Memo · Partially-implemented (DEC-062 has landed) · DEC-063 governance-only · Non-frozen · NOT DEC-063 implementation approval · NOT a DEC · 不消费 DEC-063 编号 · 不预授权 DEC-063 implementation。
  Doc 43 v0.2 status: Operational · Implementation Design Memo · Partially-implemented (DEC-062 has landed) · DEC-063 governance-only · Non-frozen · NOT DEC-063 implementation approval · NOT a DEC · does NOT consume the DEC-063 number · does NOT pre-authorize the DEC-063 implementation.
- 范围：
  Scope:
  - 仅 `Docs/43_Roadshow_Multimodal_Signal_Contract_and_Debug_Simulator_Design_Memo.md` 与 `DECISION_LOG.md` 两文件改动。
    Touches only `Docs/43_Roadshow_Multimodal_Signal_Contract_and_Debug_Simulator_Design_Memo.md` and `DECISION_LOG.md`.
  - 在 Doc 43 中追加 §0.A v0.2 状态摘要、§7.A simulator/debug 替换性边界确认（DEC-062 已实施 + DEC-063 不动 simulator 代码）、§9.A DEC-063 HTTP Ingest Bridge implementation scope（3 endpoint 矩阵 + 响应 envelope 三态闭集 + feature flag `JOI_ROADSHOW_INGEST_ENABLED` 语义重申 + Origin default-deny non-local 策略 + `JOI_ROADSHOW_INGEST_TRUST_REMOTE` v1 不实施 + POST body ≤ 8 KiB / `Content-Type=application/json` + ingester 文件名锁定 `src/roadshow/roadshowSignalIngester.ts` + 测试 reset helper 独立模块 `src/roadshow/roadshowSignalIngester.testing.ts` + `RoadshowSource` 闭枚举 + ingester 边界承诺）、§10.A DEC-062 已实施状态确认 + DEC-063 implementation 候选文件清单 + DEC-063 strictly forbidden 清单、§11 v0.1 OQ1-OQ6 全部迁移至已解决 + 追加 C2-A owner 决策 OQ-A..OQ-I 全部 Resolved + 新增 DEC-063 implementation session 留待 owner 决策的 OQ-J / OQ-K / OQ-L、§13 v0.2 changelog 条目。Doc 43 §1–§6 / §8 / §12 正文 byte-equivalent 不动。
    Appends in Doc 43: §0.A v0.2 status summary; §7.A simulator/debug replaceability boundary confirmation (DEC-062 landed + DEC-063 does NOT touch simulator code); §9.A DEC-063 HTTP Ingest Bridge implementation scope (3-endpoint matrix + closed tri-state response envelope + `JOI_ROADSHOW_INGEST_ENABLED` semantic reaffirmed + Origin default-deny non-local policy + `JOI_ROADSHOW_INGEST_TRUST_REMOTE` not in v1 + POST body ≤ 8 KiB / `Content-Type=application/json` + ingester filename locked at `src/roadshow/roadshowSignalIngester.ts` + test reset helper in the separate module `src/roadshow/roadshowSignalIngester.testing.ts` + closed `RoadshowSource` enum + ingester boundary commitments); §10.A DEC-062 landed-state confirmation + DEC-063 implementation candidate file list + DEC-063 strictly forbidden list; §11 full migration of v0.1 OQ1-OQ6 from Still-open to Resolved + addition of C2-A owner decisions OQ-A..OQ-I all marked Resolved + addition of new OQ-J / OQ-K / OQ-L deferred to the DEC-063 implementation session; §13 v0.2 changelog entry. Doc 43 §1–§6 / §8 / §12 bodies stay byte-equivalent.
  - 不修改 Doc 00–42 任何正文；不修改 `Docs/DOC_MANIFEST.json`（Doc 43 entry 已于 commit `741bc45` 登记完毕，本次治理修订无需变更其 status / role / note）。
    Modifies no Doc 00–42 body; does not modify `Docs/DOC_MANIFEST.json` (the Doc 43 entry was registered in commit `741bc45`; this governance amendment requires no change to its status / role / note).
  - 不触动 `src/**`、`tests/**`、`scripts/**`、`public/**`、`package.json`、`CHANGELOG.md`、`Docs/Manus_Reports/**`、任何 fixture、`.env`、`artifacts/`、`logs/`、untracked Walla WEM 文件、`.cursor/rules/*.mdc`。
    Touches no `src/**`, `tests/**`, `scripts/**`, `public/**`, `package.json`, `CHANGELOG.md`, `Docs/Manus_Reports/**`, fixture, `.env`, `artifacts/`, `logs/`, untracked Walla WEM file, or `.cursor/rules/*.mdc`.
- Owner C2-A 决策记录（落入 Doc 43 v0.2 §9.A / §10.A / §11）/ Owner C2-A decisions recorded (folded into Doc 43 v0.2 §9.A / §10.A / §11):
  - OQ-A：consume `DEC-063` 编号（DEC-063 由未来 Roadshow HTTP Ingest Bridge implementation 消费；本治理记录不消费）。
    OQ-A: consume the `DEC-063` number (DEC-063 is consumed by the future Roadshow HTTP Ingest Bridge implementation; this governance record does NOT consume it).
  - OQ-B：split governance amendment and implementation。本治理记录仅落 Doc 43 v0.2 + 本 DECISION_LOG 条目；DEC-063 implementation 由后续独立 owner-authorized session 发布单独 commit。
    OQ-B: split governance amendment and implementation. This governance record lands only Doc 43 v0.2 + this DECISION_LOG entry; the DEC-063 implementation ships as a separate commit in a subsequent owner-authorized session.
  - OQ-C：DEC-063 v1 default-deny non-local Origin（接受 missing Origin / localhost / 127.0.0.1 / ::1，其它 Origin 403）。`JOI_ROADSHOW_INGEST_TRUST_REMOTE` 在 v1 **不**实施，仅作为未来扩展锚点文档化。
    OQ-C: DEC-063 v1 default-deny non-local Origin (accept missing Origin / localhost / 127.0.0.1 / ::1; any other Origin returns 403). `JOI_ROADSHOW_INGEST_TRUST_REMOTE` is NOT implemented in v1 and is documented only as a future anchor.
  - OQ-D：debug panel `apple_bridge` poll cadence = 500 ms（`setInterval(…, 500)` 轮询 `/api/dev/roadshow/latest`，切回 `demo_simulator` 时清除）。
    OQ-D: debug-panel `apple_bridge` poll cadence = 500 ms (`setInterval(…, 500)` polling `/api/dev/roadshow/latest`; cleared on switch back to `demo_simulator`).
  - OQ-E：debug panel 使用显式 `<select id="roadshowSource">`，默认 `demo_simulator`；隐式 auto-detection 显式拒绝。
    OQ-E: the debug panel uses an explicit `<select id="roadshowSource">` defaulting to `demo_simulator`; implicit auto-detection is explicitly rejected.
  - OQ-F：`GET /api/dev/roadshow/history` 返回 `{ ok: true, signals: RoadshowSignal[] }`；**不**返回裸数组；失败一律 `{ ok: false, reason?: string, errors?: string[] }`。响应 envelope 三态闭集。
    OQ-F: `GET /api/dev/roadshow/history` returns `{ ok: true, signals: RoadshowSignal[] }`; NEVER a bare array; failure always `{ ok: false, reason?: string, errors?: string[] }`. The response envelope tri-state is closed.
  - OQ-G：DEC-063 v1 保持 `RoadshowSource = "demo_simulator" | "apple_bridge"` 封闭枚举；多设备 emit 用 `sessionId` 区分，不扩枚举。
    OQ-G: DEC-063 v1 keeps `RoadshowSource = "demo_simulator" | "apple_bridge"` closed; multi-device emit is disambiguated by `sessionId`, not by enum expansion.
  - OQ-H：测试 reset helper 放在独立模块 `src/roadshow/roadshowSignalIngester.testing.ts`，**不**通过 `src/roadshow/index.ts` re-export；仅被 `tests/roadshow/**` 引用；DEC-063 boundary test 必须断言此 invariant。
    OQ-H: the test reset helper lives in the separate module `src/roadshow/roadshowSignalIngester.testing.ts`, NOT re-exported through `src/roadshow/index.ts`; referenced only by `tests/roadshow/**`; the DEC-063 boundary test must assert this invariant.
  - OQ-I：TML interaction model 仍 out of scope（与 v0.1 OQ6 / DEC-062 OQ6 重申一致）；DEC-063 v1 不引入 TML 字段、不预留 TML wiring 接缝。
    OQ-I: the TML interaction model remains out of scope (consistent with v0.1 OQ6 / DEC-062 OQ6); DEC-063 v1 introduces no TML field and reserves no TML wiring seam.
- 引用文档（仅为定位，未做正文修改）/ References (for locating context only, no body edits):
  - Doc 37（HIMO Affective Runtime Architecture vNext）—— Layer 1 / Layer 3 边界 + DEC-063 ingester 在 Layer 1 派生信号侧、对 Layer 3 / runtime 完全隔离。
    Doc 37 (HIMO Affective Runtime Architecture vNext) — Layer 1 / Layer 3 boundaries; the DEC-063 ingester sits on the Layer 1 derived-signal side and is fully isolated from Layer 3 / runtime.
  - Doc 39（HIMO Data Governance and Collection Readiness）—— DEC-063 v1 `RoadshowSignal` 在 `demo_simulator` 路径仍为 D0 synthetic、在 `apple_bridge` 路径为 D2 internal-only runtime metadata；D3-D6 严禁；14 项 readiness gate 保持全闭。
    Doc 39 (HIMO Data Governance and Collection Readiness) — under DEC-063 v1, `RoadshowSignal` remains D0 synthetic on the `demo_simulator` path and is D2 internal-only runtime metadata on the `apple_bridge` path; D3-D6 strictly forbidden; the 14 readiness gates remain fully closed.
  - Doc 40（Layer 1 AffectiveSignalSnapshot Design Memo）—— DEC-059 锁定；DEC-063 v1 与 Layer 1 在 type system 上仍零耦合（不 import `src/affect/**`）。
    Doc 40 (Layer 1 AffectiveSignalSnapshot Design Memo) — DEC-059 locked; DEC-063 v1 maintains zero type-system coupling with Layer 1 (does not import from `src/affect/**`).
  - Doc 42 v0.3（Layer 1 → MemoryManager Production Wiring Design Memo）—— DEC-061 已实施（commit `f2683ae`）；DEC-063 boundary test 中对 `src/websocket/server.ts` 的 specified-consumer 例外**模式镜像**于 Doc 42 v0.3 对 `tests/affect/affectiveSignalSnapshotBoundary.test.ts` 中 `src/orchestrator/duplexOrchestrator.ts` 的处理；DEC-063 v1 **不**放宽 `tests/affect/affectiveSignalSnapshotBoundary.test.ts` 的既有例外集合、**不**接 `safetyStateHint` 通路。
    Doc 42 v0.3 (Layer 1 → MemoryManager Production Wiring Design Memo) — DEC-061 landed (commit `f2683ae`); the DEC-063 boundary-test specified-consumer exception applied to `src/websocket/server.ts` mirrors Doc 42 v0.3's handling of `src/orchestrator/duplexOrchestrator.ts` inside `tests/affect/affectiveSignalSnapshotBoundary.test.ts`; DEC-063 v1 does NOT widen the existing exception set in `tests/affect/affectiveSignalSnapshotBoundary.test.ts` and does NOT wire into the `safetyStateHint` path.
  - Doc 43 v0.2（Roadshow Multimodal Signal Contract and Debug Simulator Design Memo）—— 本治理记录修订对象；v0.1 owner-approved 已 commit `ef62682`，manifest 登记 commit `741bc45`，DEC-062 implementation commit `0248cd2` + UI patch `6d531da`；本次 v0.2 修订仅落本次 commit。
    Doc 43 v0.2 (Roadshow Multimodal Signal Contract and Debug Simulator Design Memo) — subject of this governance record; v0.1 owner-approved landed in `ef62682`, manifest registration in `741bc45`, DEC-062 implementation in `0248cd2` + UI patch `6d531da`; the v0.2 amendment lands in this commit.
- 非主张（non-claims）/ Non-claims:
  - 本治理记录**不是 DEC-063 implementation**；DEC-063 implementation 仍保留给未来独立 owner-authorized session 发布单独 commit。
    This governance record is **NOT the DEC-063 implementation**; the DEC-063 implementation remains reserved for a future separate owner-authorized session with a separate commit.
  - 本治理记录**不消费任何 runtime 行为**；不引入任何 endpoint、不引入任何 feature flag、不修改任何 handler、不读 `process.env`、不读 `localStorage`、不发起任何网络请求、不写盘、不调 vendor / LLM / TTS / ASR。
    This governance record consumes **no runtime behavior**; introduces no endpoint, no feature flag, no handler; reads neither `process.env` nor `localStorage`; performs no network request; writes no disk; calls no vendor / LLM / TTS / ASR.
  - 本治理记录**仅授权 Doc 43 v0.2 治理修订 + 本 DECISION_LOG Governance Record 条目**；不预授权任何 `src/**` / `tests/**` / `public/**` / `scripts/**` 改动；任何 `src/roadshow/roadshowSignalIngester.ts` / `src/roadshow/roadshowSignalIngester.testing.ts` / `src/roadshow/roadshowHttpHandlers.ts` / `src/roadshow/index.ts` 修改 / `src/websocket/server.ts` HTTP 分支新增 / `public/debug.html` source `<select>` + 500 ms 轮询 / `tests/roadshow/roadshowHttpIngest.test.ts` / `tests/roadshow/roadshowBoundary.test.ts` 中 DEC-063 specified-consumer 例外块 必须由未来 DEC-063 implementation commit 发布。
    This governance record authorizes **only** the Doc 43 v0.2 amendment + this DECISION_LOG Governance Record entry; pre-authorizes no `src/**` / `tests/**` / `public/**` / `scripts/**` change; any modification to `src/roadshow/roadshowSignalIngester.ts` / `src/roadshow/roadshowSignalIngester.testing.ts` / `src/roadshow/roadshowHttpHandlers.ts` / `src/roadshow/index.ts` / addition of HTTP branches to `src/websocket/server.ts` / source `<select>` + 500 ms polling in `public/debug.html` / `tests/roadshow/roadshowHttpIngest.test.ts` / the DEC-063 specified-consumer exception block in `tests/roadshow/roadshowBoundary.test.ts` must be published by a future DEC-063 implementation commit.
  - 本治理记录**不创建任何 frozen-exception 文件**；不修改 `scripts/joi-after-action-gate.sh`；不修改 `scripts/gate/frozen-exceptions/**`；DEC-063 implementation 也不预期需要新建 frozen-exception 文件，因为 `src/roadshow/**` / `src/websocket/server.ts` 均不在 `FROZEN_PATTERNS`。
    This governance record creates no frozen-exception file; modifies neither `scripts/joi-after-action-gate.sh` nor `scripts/gate/frozen-exceptions/**`; the DEC-063 implementation is also not expected to require any new frozen-exception file, because `src/roadshow/**` and `src/websocket/server.ts` are not in `FROZEN_PATTERNS`.
  - 不接真实摄像头、不接真实麦克风、不接 MacBook / iPhone / iPad 实采；不实施任何 endpoint；不实施 ingester；不实施 source `<select>`；不实施 polling；不触动任何 Mac / Apple bridge 代码。
    No real camera, no real microphone, no MacBook / iPhone / iPad capture; implements no endpoint; implements no ingester; implements no source `<select>`; implements no polling; touches no Mac / Apple bridge code.
  - 不修改 `src/types.ts` / `src/providers/interfaces.ts` / `ServerMessage` / `ClientMessage` / WebSocket envelope / `src/websocket/protocol.ts` / Unity-facing contract；不扩 `ClientMessage` / `ServerMessage` 联合；不新增 envelope event；不修改 `src/affect/**` / `src/memory/**` / `src/orchestrator/**` / `src/routing/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**` / `src/contracts/**`；不修改 `tests/affect/affectiveSignalSnapshotBoundary.test.ts`（其 Doc 42 v0.3 / DEC-061 specified-consumer 例外保持原样）。
    Does not modify `src/types.ts` / `src/providers/interfaces.ts` / `ServerMessage` / `ClientMessage` / the WebSocket envelope / `src/websocket/protocol.ts` / the Unity-facing contract; does not extend the `ClientMessage` / `ServerMessage` unions; adds no envelope event; does not modify `src/affect/**` / `src/memory/**` / `src/orchestrator/**` / `src/routing/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**` / `src/contracts/**`; does not modify `tests/affect/affectiveSignalSnapshotBoundary.test.ts` (its Doc 42 v0.3 / DEC-061 specified-consumer exception remains as is).
  - 不接入真实用户 telemetry；不启动多模态采集；不构建训练数据集（D6 不存在）；不实施 classifier / VAD / MoE；不调 vendor / LLM / TTS / ASR；不发起任何网络请求；不写盘外资源；TML interaction model 仍 out of Doc 43 v0.2 / DEC-063 scope（OQ-I 重申）。
    Does not enable real-user telemetry; does not start multimodal collection; builds no training dataset (D6 does not exist); implements no classifier / VAD / MoE; calls no vendor / LLM / TTS / ASR; performs no network request; writes no off-disk resource; the TML interaction model remains out of Doc 43 v0.2 / DEC-063 scope (OQ-I reaffirmed).
  - 不主张 Doc 27 §3.3 已 passed；不主张 Round-2A 已 completed；不主张已进行 official measurement；不主张满足 PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法；本治理记录不是法律意见。
    Does not claim Doc 27 §3.3 has passed; does not claim Round-2A has been completed; does not claim any official measurement has been performed; does not claim PIPL / DSL / CSL / Generative-AI Interim Measures compliance; this governance record is not legal advice.
- Lifecycle：
  - 本治理记录由 owner `Work Package C2-A — Doc 43 v0.2 governance amendment for DEC-063` 阶段授权，commit message：`docs(memo): amend Doc 43 for DEC-063 HTTP ingest bridge`，由 `bash scripts/joi-after-action-gate.sh commit` 内部 push（无需 `JOI_FROZEN_EXCEPTION`，因为 `Docs/**` 与 `DECISION_LOG.md` 均不在 `FROZEN_PATTERNS`），无手动 git add / commit / push / amend / force。
    Authorized by the owner's `Work Package C2-A — Doc 43 v0.2 governance amendment for DEC-063` stage with the message `docs(memo): amend Doc 43 for DEC-063 HTTP ingest bridge`; the push is performed inside `bash scripts/joi-after-action-gate.sh commit` (no `JOI_FROZEN_EXCEPTION` needed because `Docs/**` and `DECISION_LOG.md` are not in `FROZEN_PATTERNS`), with no manual git add / commit / push / amend / force.
  - 本治理记录的父提交是 `6d531da`（`fix(debug): rename roadshow console and expose panel toggle`，DEC-062 follow-up UI patch，已落地）；前置链路：Doc 43 v0.1 正文落地于 `ef62682`，Doc 43 manifest 登记于 `741bc45`，DEC-062 implementation 于 `0248cd2`，DEC-062 follow-up UI patch 于 `6d531da`，Doc 43 v0.2 治理修订于本 commit。
    The parent commit of this governance record is `6d531da` (`fix(debug): rename roadshow console and expose panel toggle`, DEC-062 follow-up UI patch, already landed); prerequisite chain: Doc 43 v0.1 body landed in `ef62682`, manifest registration in `741bc45`, DEC-062 implementation in `0248cd2`, DEC-062 follow-up UI patch in `6d531da`, and the Doc 43 v0.2 governance amendment in this commit.
  - 本治理记录是 Work Package C2-A 的唯一 commit；与未来 DEC-063 implementation commit 严格分离，不混合任何 `src/**` / `tests/**` / `public/**` / `scripts/**` 改动；未来 DEC-063 implementation 必须在新 owner-authorized session 中独立发布 DEC-063 commit。
    This governance record is the sole commit of Work Package C2-A; strictly separated from the future DEC-063 implementation commit and mixed with no `src/**` / `tests/**` / `public/**` / `scripts/**` change; the future DEC-063 implementation must publish a separate DEC-063 commit in a new owner-authorized session.

---

## DEC-063 — Roadshow HTTP Ingest Bridge for apple_bridge demo channel

实施 Roadshow HTTP Ingest Bridge（apple_bridge demo 通路）

- 日期：2026-05-19
- 类别：Implementation / Demo-only HTTP ingest seam / Layer-1-adjacent multimodal contract（不触碰任何 frozen path；不接 production runtime；不接真实 Apple 实采）。
  Category: Implementation / Demo-only HTTP ingest seam / Layer-1-adjacent multimodal contract (touches no frozen path; not wired into production runtime; ingests no real Apple capture).
- 编号消费：本 DEC 消费 `DEC-063` 编号（Doc 43 v0.2 §11 OQ-A owner 锁定：consume）。本 DEC 是 Work Package C2-B 的实施 DEC，授权范围由 Doc 43 v0.2 §7.A / §9.A / §10.A + Owner OQ-A..OQ-I 锁定，外加本次 C2-B session 留待项 OQ-J（POST body 上限 = 8 KiB）/ OQ-K（flag-off /latest /history /signal 一律 403）/ OQ-L（specified-consumer 允许 token 集合 = 6 项闭集）owner 终审决策。
  Number consumption: this DEC consumes the `DEC-063` number (Doc 43 v0.2 §11 OQ-A owner decision: consume). This DEC is the Work Package C2-B implementation DEC; its scope is locked by Doc 43 v0.2 §7.A / §9.A / §10.A together with Owner OQ-A..OQ-I, plus the owner's final-call decisions for the C2-B-session deferred items OQ-J (POST body cap = 8 KiB) / OQ-K (flag-off returns 403 on all three endpoints) / OQ-L (closed allowed-token set = 6 entries).
- 范围：
  Scope:
  - 新增 `src/roadshow/roadshowSignalIngester.ts`：process-local 单例，持 `latest: RoadshowSignal | null` 与 `history: RoadshowSignal[]`（FIFO，max length 5，最新在 index 0）；导出 `pushRoadshowSignal(signal)` / `getLatestRoadshowSignal()` / `getRoadshowHistory()`（后者返回 `.slice()` 浅拷贝防外部写入泄漏）；不读 `process.env`、不写盘、不调 telemetry、不接 MemoryManager / MemoryFirewall / MemoryTelemetry / SurfacingContext、不发 WebSocket、不发 ServerMessage、不构建 training data、不调 vendor / LLM / TTS / ASR。文件内额外导出 `__resetRoadshowSignalIngesterForTest()`，**不**通过 `src/roadshow/index.ts` re-export。
    Adds `src/roadshow/roadshowSignalIngester.ts`: a process-local singleton holding `latest: RoadshowSignal | null` and `history: RoadshowSignal[]` (FIFO, max length 5, newest at index 0); exports `pushRoadshowSignal(signal)` / `getLatestRoadshowSignal()` / `getRoadshowHistory()` (the latter returns a `.slice()` shallow copy to prevent caller write-back); does not read `process.env`, write disk, call telemetry, wire into MemoryManager / MemoryFirewall / MemoryTelemetry / SurfacingContext, emit WebSocket, emit ServerMessage, accumulate training data, or call vendor / LLM / TTS / ASR. Also exports `__resetRoadshowSignalIngesterForTest()`, NOT re-exported through `src/roadshow/index.ts`.
  - 新增 `src/roadshow/roadshowSignalIngester.testing.ts`（Owner OQ-H）：仅转发 `__resetRoadshowSignalIngesterForTest()`；**不**通过 `src/roadshow/index.ts` re-export；仅允许 `tests/roadshow/**` 引用。
    Adds `src/roadshow/roadshowSignalIngester.testing.ts` (Owner OQ-H): forwards `__resetRoadshowSignalIngesterForTest()` only; NOT re-exported through `src/roadshow/index.ts`; may be imported only by `tests/roadshow/**`.
  - 新增 `src/roadshow/roadshowHttpHandlers.ts`：3 个 HTTP handler（`handleRoadshowPost` / `handleRoadshowLatest` / `handleRoadshowHistory`）+ isolated flag helper `isRoadshowIngestEnabled()`（**唯一** `process.env.JOI_ROADSHOW_INGEST_ENABLED` 读点；per-call 解析；不缓存；仅字面量 `"true"` 启用）+ isolated `isOriginAllowed(origin)` helper（接受 missing Origin / `localhost` / `127.0.0.1` / `::1`，拒绝其它含解析失败）。POST handler 顺序：OPTIONS preflight → method gate → flag gate（**body 不读**）→ Origin gate → `Content-Type` gate → 8 KiB body cap 与流式读取 → JSON.parse → `validateRoadshowSignal` → `pushRoadshowSignal` → 202 `{ok:true}`。响应 envelope 三态闭集（Owner OQ-F）：`{ok:true}` / `{ok:true,signal:RoadshowSignal|null}` / `{ok:true,signals:RoadshowSignal[]}` / `{ok:false,reason?,errors?}`。OPTIONS 仅在 POST 路由返回 204 + `Access-Control-Allow-Methods: POST` + `Access-Control-Allow-Origin: *`（dev-only，无 production CORS 主张）。不读 `process.env` 除 isolated flag helper；不写盘；不发起额外网络请求；不调 vendor / LLM / TTS / ASR；不接真实 camera / mic / Apple capture。
    Adds `src/roadshow/roadshowHttpHandlers.ts`: the 3 HTTP handlers (`handleRoadshowPost` / `handleRoadshowLatest` / `handleRoadshowHistory`) + the isolated flag helper `isRoadshowIngestEnabled()` (the **sole** `process.env.JOI_ROADSHOW_INGEST_ENABLED` read site; per-call parse; never cached; only the literal `"true"` enables) + the isolated `isOriginAllowed(origin)` helper (accepts missing Origin / `localhost` / `127.0.0.1` / `::1`; rejects everything else including parse failures). POST handler ordering: OPTIONS preflight → method gate → flag gate (**body is NOT read**) → Origin gate → `Content-Type` gate → 8 KiB body cap with streaming read → JSON.parse → `validateRoadshowSignal` → `pushRoadshowSignal` → 202 `{ok:true}`. Closed tri-state response envelope (Owner OQ-F): `{ok:true}` / `{ok:true,signal:RoadshowSignal|null}` / `{ok:true,signals:RoadshowSignal[]}` / `{ok:false,reason?,errors?}`. OPTIONS returns 204 + `Access-Control-Allow-Methods: POST` + `Access-Control-Allow-Origin: *` only on the POST route (dev-only; no production CORS claim). Does not read `process.env` outside the isolated flag helper; does not write disk; performs no extra network request; calls no vendor / LLM / TTS / ASR; ingests no real camera / mic / Apple capture.
  - 修改 `src/roadshow/index.ts`（additive only）：barrel 追加 3 个 ingester getter / setter (`pushRoadshowSignal` / `getLatestRoadshowSignal` / `getRoadshowHistory`) + 3 个 HTTP handler + `isRoadshowIngestEnabled` flag helper；**不**再 re-export `__resetRoadshowSignalIngesterForTest`，**不**再 import `roadshowSignalIngester.testing.js`；既有 DEC-062 re-export 字段 byte-equivalent。
    Modifies `src/roadshow/index.ts` (additive only): barrel appends 3 ingester getter / setter (`pushRoadshowSignal` / `getLatestRoadshowSignal` / `getRoadshowHistory`) + 3 HTTP handlers + the `isRoadshowIngestEnabled` flag helper; does NOT re-export `__resetRoadshowSignalIngesterForTest`; does NOT import `roadshowSignalIngester.testing.js`; the existing DEC-062 re-export surface stays byte-equivalent.
  - 修改 `src/websocket/server.ts`：在既有 `createServer` HTTP 路由 `if` 链条中、`handleAudioRequest` 分支之后追加 **正好 3 个 `if` 分支**（`/api/dev/roadshow/signal` → `handleRoadshowPost`；`/api/dev/roadshow/latest` → `handleRoadshowLatest`；`/api/dev/roadshow/history` → `handleRoadshowHistory`）；新增**唯一一条** `import { handleRoadshowHistory, handleRoadshowLatest, handleRoadshowPost } from "../roadshow/index.js"`。**不**修改 WebSocket protocol、**不**修改 `wss.on("connection")`、**不**修改 `ClientMessage` / `ServerMessage` / `parseClientMessage`、**不**修改 envelope event、**不**修改 Unity-facing contract、**不**修改任何既有 HTTP route（`/` / `/health` / `/api/runs` / `/api/run-report` / audio route 全部 byte-equivalent）。
    Modifies `src/websocket/server.ts`: appends **exactly 3 `if` branches** to the existing `createServer` HTTP routing chain, immediately after the `handleAudioRequest` branch (`/api/dev/roadshow/signal` → `handleRoadshowPost`; `/api/dev/roadshow/latest` → `handleRoadshowLatest`; `/api/dev/roadshow/history` → `handleRoadshowHistory`); adds **exactly one** import line `import { handleRoadshowHistory, handleRoadshowLatest, handleRoadshowPost } from "../roadshow/index.js"`. Does NOT modify the WebSocket protocol, `wss.on("connection")`, `ClientMessage` / `ServerMessage` / `parseClientMessage`, envelope events, the Unity-facing contract, or any existing HTTP route (`/`, `/health`, `/api/runs`, `/api/run-report`, the audio route all stay byte-equivalent).
  - 修改 `public/debug.html`（additive only）：在 Roadshow section 既有 scenario toolbar 之前插入显式 `<select id="roadshowSourceSelect">`（Owner OQ-E，默认 `demo_simulator`，可选 `apple_bridge`）+ ingest status pill；扩展底部 `<script type="module">` bootstrap：当 source 切换为 `apple_bridge` 时启动 `setInterval(…, 500)` 同时拉起 `GET /api/dev/roadshow/latest` 与 `/history`（Owner OQ-D 500 ms cadence），渲染相同 stat-grid DOM 字段，禁用 scenario / reset 控件；切回 `demo_simulator` 时清除 interval、恢复 CustomEvent 渲染、重新启用 scenario 控件。flag-off 时 403 显式 surface 到 ingest status pill。**不**修改 `<title>` / `<h1>` / subtitle、**不**修改 DEC-062 既有 stat-grid / 9 个 stat cell / 3 个 DEC-061 mirror placeholder / 5 个 scenario 按钮、**不**修改 `localStorage.JOI_ROADSHOW_PANEL_ENABLED` gate、**不**修改 enable / disable toggle widget、**不**发 WebSocket、**不**修改 `debug_snapshot` 协议、**不**修改 `ServerMessage` payload。
    Modifies `public/debug.html` (additive only): inserts an explicit `<select id="roadshowSourceSelect">` (Owner OQ-E, default `demo_simulator`, option `apple_bridge`) + an ingest status pill before the existing scenario toolbar in the Roadshow section; extends the file-end `<script type="module">` bootstrap: when the source is switched to `apple_bridge` it starts `setInterval(…, 500)` polling both `GET /api/dev/roadshow/latest` and `/history` (Owner OQ-D 500 ms cadence), renders the same stat-grid DOM fields, and disables the scenario / reset controls; when switched back to `demo_simulator` it clears the interval, restores the CustomEvent render path, and re-enables the scenario controls. A flag-off 403 is surfaced to the ingest status pill. Does NOT modify the `<title>` / `<h1>` / subtitle, the DEC-062 existing stat-grid / 9 stat cells / 3 DEC-061 mirror placeholders / 5 scenario buttons, the `localStorage.JOI_ROADSHOW_PANEL_ENABLED` gate, the enable / disable toggle widget; does NOT emit WebSocket; does NOT modify the `debug_snapshot` protocol; does NOT modify any `ServerMessage` payload.
  - 新增 `tests/roadshow/roadshowHttpIngest.test.ts`：~105 case 覆盖矩阵：feature flag 三态（默认 / `"true"` / 非 canonical 字面量）+ per-call 解析；POST flag-off 短路 + ingester 状态 0 移动；POST happy path `demo_simulator` / `apple_bridge` 双 source 接收；POST 拒收所有 29 个 FORBIDDEN_RAW_KEYS（per-key 测试）；POST 拒收 unknown 字段 / NaN confidence / Infinity confidence / 负 / >1 confidence / 负 timestampMs / out-of-enum source/proximity / 空 sessionId / 非对象 body / 非法 JSON / body stream error；POST 方法 gate（GET / PUT / DELETE / PATCH → 405 + `Allow: POST`）；OPTIONS preflight 在 flag-off 也返回 204 + CORS；`Content-Type` 拒收 `text/plain` 415、接受 `application/json; charset=utf-8`；body 上限 8 KiB（> 8 KiB → 413，ingester 无入栈）+ 边界压测；Origin policy 接受 missing / `http://localhost(:port)` / `http://127.0.0.1(:port)` / `https://localhost:8443` / `http://[::1](:port)`，拒收 `https://example.com` / `https://attacker.evil` / `http://192.168.0.5` / `http://10.0.0.5` / `not-a-url`；GET `/latest` 初态 `signal:null`、POST 后返回最近一条；GET `/history` 初态 `signals:[]`、>5 次 POST 后 cap = 5 / 最新 index 0 / 最旧被 evict；GET 方法 gate；process locality + reset helper（reset 后 latest=null / history=[]、shallow snapshot 不可外部 corrupt、≤ 5 history + reset 归零 = no training data accumulation）；DEC-063 barrel surface audit shape stability（exactly 7 个 promised function 名）。本测试套**不**stub disk / network / vendor / LLM / TTS / ASR；任何 side effect 都通过 ingester 公开 surface 可观察。
    Adds `tests/roadshow/roadshowHttpIngest.test.ts`: ~105 cases covering: feature-flag tri-state (default / `"true"` / non-canonical literal) + per-call parse; POST flag-off short-circuit + ingester state unmoved; POST happy paths for both `demo_simulator` and `apple_bridge` sources; POST rejection of all 29 FORBIDDEN_RAW_KEYS (per-key tests); POST rejection of unknown fields / NaN confidence / Infinity confidence / negative / >1 confidence / negative timestampMs / out-of-enum source/proximity / empty sessionId / non-object body / invalid JSON / body stream error; POST method gate (GET / PUT / DELETE / PATCH → 405 + `Allow: POST`); OPTIONS preflight returns 204 + CORS even when the flag is off; `Content-Type` rejection of `text/plain` with 415, acceptance of `application/json; charset=utf-8`; the 8 KiB body cap (> 8 KiB → 413 with no ingester push) + a boundary case; Origin policy accepts missing / `http://localhost(:port)` / `http://127.0.0.1(:port)` / `https://localhost:8443` / `http://[::1](:port)` and rejects `https://example.com` / `https://attacker.evil` / `http://192.168.0.5` / `http://10.0.0.5` / `not-a-url`; GET `/latest` initial state `signal:null`, returns the most recent signal after POST; GET `/history` initial state `signals:[]`, after >5 POSTs caps at 5 with newest at index 0 and oldest evicted; GET method gate; process locality + reset helper (after reset latest=null / history=[]; shallow snapshot cannot be externally corrupted; ≤ 5 history + reset to zero = no training data accumulation); DEC-063 barrel surface audit shape stability (exactly 7 promised function names). This suite stubs no disk / network / vendor / LLM / TTS / ASR; every side effect is observed via the ingester's public surface.
  - 修改 `tests/roadshow/roadshowBoundary.test.ts`（additive only）：导入 DEC-063 specified-consumer 例外锚点 (`DEC_063_SPECIFIED_CONSUMER_PATH` = `src/websocket/server.ts`；`DEC_063_SPECIFIED_CONSUMER_ALLOWED_TOKENS` = 6 项闭集 [`handleRoadshowPost` / `handleRoadshowLatest` / `handleRoadshowHistory` / `/api/dev/roadshow/signal` / `/api/dev/roadshow/latest` / `/api/dev/roadshow/history`]；`DEC_063_SPECIFIED_CONSUMER_DENIED_TOKENS` = 16 项 ROADSHOW_FORBIDDEN_TOKENS 的子集闭集）。export-closure scan 增加 server.ts 的 narrow allowance（仅该唯一文件 exempt）。DEC-062 既有 32 case 静态文本扫描 + ServerMessage / ClientMessage discriminant lock + UI patch 命名 / gate / WebSocket protocol negative assertion 全部 byte-equivalent，但移除既有 "public/debug.html does not contain /api/dev/roadshow/signal" 的两条断言（DEC-063 UI 现在合法使用 `/api/dev/roadshow/latest|history`），保留 `ws.send("roadshow…")` 反偷渡 + `"roadshow_signal_v1"` / `"roadshow_signal"` 反偷渡断言。新增 4 个 describe 块：DEC-063 specified-consumer 允许 token（4 个正向断言：3 个 handler 标识符 / 3 个 endpoint 字面量 / barrel-only single-line import / allowed-token list 闭集 sentinel）+ DEC-063 specified-consumer 拒绝 token（16 个 per-token 反向断言 + counter-assertion 防 denied-list 静默缩减）+ index.ts **不**含 testing helper（3 条字面量反断言）+ testing helper 仅被 `tests/roadshow/**` 引用（`src/**` 0 引用 + 非 `tests/roadshow/**` `tests/**` 0 引用）。共追加约 14 个 case。
    Modifies `tests/roadshow/roadshowBoundary.test.ts` (additive only): imports the DEC-063 specified-consumer anchors (`DEC_063_SPECIFIED_CONSUMER_PATH` = `src/websocket/server.ts`; `DEC_063_SPECIFIED_CONSUMER_ALLOWED_TOKENS` = the closed 6-entry set [`handleRoadshowPost` / `handleRoadshowLatest` / `handleRoadshowHistory` / `/api/dev/roadshow/signal` / `/api/dev/roadshow/latest` / `/api/dev/roadshow/history`]; `DEC_063_SPECIFIED_CONSUMER_DENIED_TOKENS` = a closed 16-entry subset of `ROADSHOW_FORBIDDEN_TOKENS`). The export-closure scan adds a narrow allowance for `server.ts` (only this one file is exempt). The DEC-062 existing 32-case static-text scan + the ServerMessage / ClientMessage discriminant lock + the UI-patch naming / gate / WebSocket-protocol negative assertions stay byte-equivalent, except the two assertions "public/debug.html does not contain /api/dev/roadshow/signal" are removed (DEC-063 UI now legitimately uses `/api/dev/roadshow/latest|history`); the `ws.send("roadshow…")` anti-smuggle assertion and the `"roadshow_signal_v1"` / `"roadshow_signal"` anti-smuggle assertions are retained. Adds 4 describe blocks: DEC-063 specified-consumer allowed tokens (4 positive assertions: 3 handler identifiers / 3 endpoint literals / barrel-only single-line import / allowed-token closed-set sentinel) + DEC-063 specified-consumer denied tokens (16 per-token negative assertions + a counter-assertion guarding against silent shrinkage of the denied list) + index.ts MUST NOT contain the testing helper (3 literal negative assertions) + testing helper imported only by `tests/roadshow/**` (0 `src/**` references + 0 non-`tests/roadshow/**` `tests/**` references). Adds roughly 14 cases in total.
  - 追加本 DEC-063 entry 至 `DECISION_LOG.md`。
    Appends this DEC-063 entry to `DECISION_LOG.md`.
- 非主张（non-claims）：
  Non-claims:
  - 本 DEC **不**主张 runtime 已接入真实多模态：`apple_bridge` 端点设计为接收 MacBook / Apple bridge 进程 push 的低维 metadata，本 DEC 不实施 Mac / Apple bridge 进程本体；HIMO Core Runtime 侧仅接收 + 缓存 + 暴露 getter，不进入 `DuplexOrchestrator` / `MemoryManager` / `SurfacingContext`。
    Does NOT claim runtime has been wired to real multimodal: the `apple_bridge` endpoint is designed to receive low-dimensional metadata pushed by a MacBook / Apple bridge process; this DEC does NOT implement the Mac / Apple bridge process itself; the HIMO Core Runtime side only receives + caches + exposes getters, not entering `DuplexOrchestrator` / `MemoryManager` / `SurfacingContext`.
  - 本 DEC **不**接真实摄像头、**不**接真实麦克风、**不**接 MacBook / iPhone / iPad 实采、**不**接 raw audio / video / image / 人脸 / 生物特征数据；FORBIDDEN_RAW_KEYS 仍然 29 项闭集，POST validator 在 schema 校验前先拒收。
    Does NOT ingest real camera / microphone / MacBook / iPhone / iPad capture; does NOT accept raw audio / video / image / face / biometric data; FORBIDDEN_RAW_KEYS remains a 29-entry closed set, rejected by the POST validator before schema validation.
  - 本 DEC **不**触碰 Doc 39 D3 / D4 / D5 / D6 数据分类；endpoint v1 路径产出 D0 synthetic（`source="demo_simulator"`，simulator 输入）与 D2 internal-only runtime metadata（`source="apple_bridge"`，未来 Apple bridge 推送，但本 DEC 不实施 Apple bridge 本体）；不构建训练数据集（D6 不存在）；不实施 classifier / VAD / MoE；不调 vendor / LLM / TTS / ASR；不发起任何 outbound 网络请求；不写盘。
    Does NOT touch Doc 39 D3 / D4 / D5 / D6 data classes; the endpoint v1 path produces D0 synthetic (`source="demo_simulator"`, simulator input) and D2 internal-only runtime metadata (`source="apple_bridge"`, future Apple bridge push; the Apple bridge itself is NOT implemented by this DEC); builds no training dataset (D6 does not exist); implements no classifier / VAD / MoE; calls no vendor / LLM / TTS / ASR; performs no outbound network request; writes no disk.
  - 本 DEC **不**修改 WebSocket protocol、**不**修改 `ClientMessage` / `ServerMessage` 联合、**不**修改 `src/websocket/protocol.ts`、**不**修改 `src/types.ts` / `src/providers/interfaces.ts`、**不**修改 envelope event 列表、**不**修改 Unity-facing contract；boundary test 反向断言守护此承诺。
    Does NOT modify the WebSocket protocol, the `ClientMessage` / `ServerMessage` unions, `src/websocket/protocol.ts`, `src/types.ts` / `src/providers/interfaces.ts`, the envelope event list, or the Unity-facing contract; the boundary test's negative assertions guard this commitment.
  - 本 DEC **不**把 `RoadshowSignal` 映射到 DEC-061 `safetyStateHint`、**不**接入 `src/orchestrator/duplexOrchestrator.ts`、**不**接入 `MemoryManager` / `MemoryFirewall` / `MemoryTelemetry` / `SurfacingContext`、**不**接入 `src/affect/**` / `src/memory/**` / `src/contracts/**` / `src/routing/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**`；`interactionState="boundary"` 仍仅为 debug panel state，不进入 runtime。任何此类映射必须由独立 DEC 立案。
    Does NOT map `RoadshowSignal` to the DEC-061 `safetyStateHint`; does NOT wire into `src/orchestrator/duplexOrchestrator.ts`, `MemoryManager` / `MemoryFirewall` / `MemoryTelemetry` / `SurfacingContext`, `src/affect/**` / `src/memory/**` / `src/contracts/**` / `src/routing/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**`; `interactionState="boundary"` remains debug-panel state only and does NOT enter runtime. Any such mapping requires a separate DEC.
  - 本 DEC **不**修改 `tests/affect/affectiveSignalSnapshotBoundary.test.ts`（Doc 42 v0.3 / DEC-061 specified-consumer 例外保持原样，不放宽）；**不**修改 `public/roadshow-simulator.js`（Doc 43 v0.2 §7.A 锁定 DEC-063 不动 simulator 代码）；**不**修改 `Docs/**` / `Docs/DOC_MANIFEST.json` / `package.json` / `CHANGELOG.md` / `scripts/**`。
    Does NOT modify `tests/affect/affectiveSignalSnapshotBoundary.test.ts` (the Doc 42 v0.3 / DEC-061 specified-consumer exception stays as is, not widened); does NOT modify `public/roadshow-simulator.js` (Doc 43 v0.2 §7.A locks DEC-063 from touching simulator code); does NOT modify `Docs/**` / `Docs/DOC_MANIFEST.json` / `package.json` / `CHANGELOG.md` / `scripts/**`.
  - 本 DEC **不**消费 Doc 39 §15 14 项 readiness gate；本 DEC 期间所有 readiness gate 保持全闭。
    Does NOT consume any of the 14 Doc 39 §15 readiness gates; all readiness gates remain closed during this DEC.
  - TML interaction model **仍** out of scope（OQ-I 重申）；DEC-063 v1 不引入 TML 字段、不预留 TML wiring 接缝；任何 TML 接入按 `Docs/Manus_Reports/TML_Interaction_Model_Research_Index.md` §4 独立立案。
    TML interaction model remains out of scope (OQ-I reaffirmed); DEC-063 v1 introduces no TML field and reserves no TML wiring seam; any TML wiring follows the `Docs/Manus_Reports/TML_Interaction_Model_Research_Index.md` §4 path with separate authorization.
  - 不主张 Doc 27 §3.3 已 passed；不主张 Round-2A 已 completed；不主张已进行 official measurement；不主张满足 PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法；本 DEC 不是法律意见。
    Does not claim Doc 27 §3.3 has passed; does not claim Round-2A has been completed; does not claim any official measurement has been performed; does not claim PIPL / DSL / CSL / Generative-AI Interim Measures compliance; this DEC is not legal advice.
- Frozen-path impact：
  Frozen-path impact:
  - 本 DEC **不**触动 `FROZEN_PATTERNS` 中任一文件 / 目录；`src/types.ts` / `src/providers/interfaces.ts` 保持永久冻结；`src/affect/**` / `src/memory/**` / `src/orchestrator/**` byte-equivalent；不需要 `JOI_FROZEN_EXCEPTION`；不需要新增 `scripts/gate/frozen-exceptions/**` 文件。
    Touches no file or directory in `FROZEN_PATTERNS`; `src/types.ts` / `src/providers/interfaces.ts` remain permanently frozen; `src/affect/**` / `src/memory/**` / `src/orchestrator/**` stay byte-equivalent; no `JOI_FROZEN_EXCEPTION` is needed; no new file under `scripts/gate/frozen-exceptions/**` is required.
  - `src/websocket/server.ts` 不在 `FROZEN_PATTERNS`；本 DEC 对该文件的修改通过 boundary test 的 DEC-063 specified-consumer 例外块得到正反双向断言守护（允许 6 项 token 闭集 + 拒绝 16 项 token 闭集）。模式镜像 Doc 42 v0.3 / DEC-061 对 `src/orchestrator/duplexOrchestrator.ts` 的最小化例外。
    `src/websocket/server.ts` is not in `FROZEN_PATTERNS`; the modification to this file is guarded by both positive (closed 6-entry allow) and negative (closed 16-entry deny) assertions in the DEC-063 specified-consumer block of the boundary test. The pattern mirrors the Doc 42 v0.3 / DEC-061 minimal exception applied to `src/orchestrator/duplexOrchestrator.ts`.
- References：
  References:
  - Doc 37（HIMO Affective Runtime Architecture vNext）—— Layer 1 / Layer 3 边界；DEC-063 ingester 在 Layer 1 派生信号侧、对 Layer 3 / runtime 完全隔离。
    Doc 37 (HIMO Affective Runtime Architecture vNext) — Layer 1 / Layer 3 boundaries; the DEC-063 ingester sits on the Layer 1 derived-signal side and is fully isolated from Layer 3 / runtime.
  - Doc 39（HIMO Data Governance and Collection Readiness）—— D0 / D2 / D3-D6 数据治理；DEC-063 仅产出 D0 与 D2；D3-D6 严禁；14 项 readiness gate 保持全闭。
    Doc 39 (HIMO Data Governance and Collection Readiness) — D0 / D2 / D3-D6 data governance; DEC-063 only produces D0 and D2; D3-D6 strictly forbidden; all 14 readiness gates remain closed.
  - Doc 40（Layer 1 AffectiveSignalSnapshot Design Memo）—— DEC-059 锁定；DEC-063 与 Layer 1 在 type system 上零耦合（不 import `src/affect/**`）。
    Doc 40 (Layer 1 AffectiveSignalSnapshot Design Memo) — DEC-059 locked; DEC-063 has zero type-system coupling with Layer 1 (does not import from `src/affect/**`).
  - Doc 42 v0.3（Layer 1 → MemoryManager Production Wiring Design Memo）—— DEC-061 已实施（commit `f2683ae`）；本 DEC 的 boundary-test specified-consumer 例外模式镜像 Doc 42 v0.3 对 `src/orchestrator/duplexOrchestrator.ts` 的处理。
    Doc 42 v0.3 (Layer 1 → MemoryManager Production Wiring Design Memo) — DEC-061 landed (commit `f2683ae`); the DEC-063 boundary-test specified-consumer exception pattern mirrors Doc 42 v0.3's handling of `src/orchestrator/duplexOrchestrator.ts`.
  - Doc 43 v0.2（Roadshow Multimodal Signal Contract and Debug Simulator Design Memo）—— 本 DEC 实施对象；v0.1 owner-approved 已 commit `ef62682`，manifest 登记 commit `741bc45`，DEC-062 implementation commit `0248cd2` + UI patch `6d531da`，v0.2 治理修订 commit `ad67b32`，DEC-063 implementation commit 本条目。
    Doc 43 v0.2 (Roadshow Multimodal Signal Contract and Debug Simulator Design Memo) — subject of this DEC's implementation; v0.1 owner-approved landed in `ef62682`, manifest registration in `741bc45`, DEC-062 implementation in `0248cd2` + UI patch `6d531da`, v0.2 governance amendment in `ad67b32`, DEC-063 implementation in this commit.
  - DEC-062（commit `0248cd2`）—— Roadshow signal contract + simulator + debug panel；本 DEC 的 ingester 复用 `validateRoadshowSignal` 与 `FORBIDDEN_RAW_KEYS`，**不**修改 DEC-062 既有实现。
    DEC-062 (commit `0248cd2`) — Roadshow signal contract + simulator + debug panel; this DEC's ingester reuses `validateRoadshowSignal` and `FORBIDDEN_RAW_KEYS`; it does NOT modify the existing DEC-062 implementation.
- Lifecycle：
  - Owner OQ-A..OQ-I 决策（C2-A session 锁定，Doc 43 v0.2 §11 已记录）+ C2-B session 留待项 OQ-J（POST body 上限 8 KiB）/ OQ-K（flag-off /latest /history /signal 一律 403）/ OQ-L（specified-consumer 允许 token 集合 = 6 项闭集）owner 终审决策已在本 DEC implementation 中按 byte-equivalent 实施。
    Owner OQ-A..OQ-I decisions (locked during the C2-A session, recorded in Doc 43 v0.2 §11) + C2-B-session deferred items OQ-J (POST body cap 8 KiB) / OQ-K (flag-off returns 403 on all three endpoints) / OQ-L (closed allowed-token set = 6 entries) owner final-call decisions are implemented byte-equivalent in this DEC.
  - 本 DEC 由 owner `Work Package C2-B — DEC-063 Roadshow HTTP Ingest Bridge implementation` 阶段授权，commit message：`feat(roadshow): add HTTP ingest bridge for apple_bridge demo channel`，由 `bash scripts/joi-after-action-gate.sh commit` 内部 push（无需 `JOI_FROZEN_EXCEPTION`，因为 `src/roadshow/**` / `src/websocket/server.ts` / `public/**` / `tests/roadshow/**` / `DECISION_LOG.md` 均不在 `FROZEN_PATTERNS`），无手动 git add / commit / push / amend / force。
    Authorized by the owner's `Work Package C2-B — DEC-063 Roadshow HTTP Ingest Bridge implementation` stage with the message `feat(roadshow): add HTTP ingest bridge for apple_bridge demo channel`; the push is performed inside `bash scripts/joi-after-action-gate.sh commit` (no `JOI_FROZEN_EXCEPTION` is needed because `src/roadshow/**` / `src/websocket/server.ts` / `public/**` / `tests/roadshow/**` / `DECISION_LOG.md` are not in `FROZEN_PATTERNS`), with no manual git add / commit / push / amend / force.
  - 本 DEC 的 baseline 父提交是 `ad67b32`（`docs(memo): amend Doc 43 for DEC-063 HTTP ingest bridge`，Work Package C2-A 治理修订 commit）；前置链路：Doc 43 v0.1 正文 `ef62682` → Doc 43 manifest `741bc45` → DEC-062 `0248cd2` → DEC-062 follow-up UI `6d531da` → Doc 43 v0.2 治理修订 `ad67b32` → DEC-063 implementation 本 commit。
    The baseline parent commit is `ad67b32` (`docs(memo): amend Doc 43 for DEC-063 HTTP ingest bridge`, the Work Package C2-A governance amendment commit); prerequisite chain: Doc 43 v0.1 body `ef62682` → Doc 43 manifest `741bc45` → DEC-062 `0248cd2` → DEC-062 follow-up UI `6d531da` → Doc 43 v0.2 amendment `ad67b32` → DEC-063 implementation in this commit.
  - 本 DEC 不预授权后续任何 wiring 扩展（real Apple capture 接入、`apple_bridge` 进程实施、`safetyStateHint × interactionState` 派生、`/api/dev/feature-flags` endpoint、`JOI_ROADSHOW_INGEST_TRUST_REMOTE` 启用、远程 / 非 localhost Origin 接受、classifier / VAD / MoE / training data 接入、TML wiring、consent wiring 等）；任何此类变动必须发布新设计 memo + 新 DEC。
    This DEC does not pre-authorize any subsequent wiring extension (real Apple capture, `apple_bridge` process implementation, `safetyStateHint × interactionState` derivation, `/api/dev/feature-flags` endpoint, enabling `JOI_ROADSHOW_INGEST_TRUST_REMOTE`, accepting remote / non-localhost Origin, classifier / VAD / MoE / training data wiring, TML wiring, consent wiring, etc.); any such change requires a new design memo plus a new DEC.

## DEC-064 — Debug Console Visual IA Shell (C4-B: layout + visual primitives)

- 决策：把 `public/debug.html` 现有 9 个 section 重组到 8 大 IA 锚点之下（`id="missionControlHeader"` / `id="runtimeFlow"` / `id="liveState"` / `id="roadshowBoard"` / `id="avatarRuntime"` / `id="strategySnapshot"` / `id="developerTools"` / `id="artifactExplorerSection"` / `id="rawDebugJson"`），同时引入 mission-control 视觉外壳：CSS Layer 6 视觉编码变量（`--node-active` / `--node-idle` / `--node-glow` / `--conf-low|mid|high` / `--source-demo|bridge` / `--ingest-ok|warn|risk` / `--skeleton-bg`）与一整套零依赖可视化原语（`.pipeline-flow` / `.pipeline-node` / `.signal-card` / `.signal-chip` / `.conf-bar` / `.source-badge` / `.ingest-card` / `.face-card` / `.insight-card` / `.skeleton` / `.notice` / `.collapsible`）。Live Runtime Flow 引入 5-node 主视觉占位（Listen → Understand → Decide → Speak → Remember）；Replay & Artifact Explorer 整体折入默认 collapsed 的 `<details>`；Raw Debug JSON viewer 引入默认 collapsed 的 `<details>` shell（数据接入由 C4-D 完成）。所有既有 DOM / ID / JS 渲染路径与 WebSocket / HTTP 调用 byte-equivalent，本 DEC 仅是「视觉外壳 + CSS 基元」一刀切，不接通任何新数据源。Owner OQ-O1..OQ-O16 锁定的 16 项决策已逐条 byte-equivalent 实施。
  Decision: regroup the 9 existing sections of `public/debug.html` under 8 IA anchors (the IDs above) and introduce a mission-control visual shell consisting of the CSS Layer 6 visual-encoding variables and a zero-dependency set of visual primitives (the classes above). Live Runtime Flow adopts a 5-node placeholder (Listen → Understand → Decide → Speak → Remember); Replay & Artifact Explorer is wrapped in a default-collapsed `<details>`; the Raw Debug JSON viewer ships a default-collapsed `<details>` shell whose data wiring will land in C4-D. All existing DOM / IDs / JS render paths / WebSocket / HTTP calls remain byte-equivalent; this DEC is "visual shell + CSS primitives" only and connects no new data source. The owner's 16 OQ-O1..OQ-O16 decisions are implemented byte-equivalent.
- 范围与文件清单：
  Scope and file inventory:
  - 修改 `public/debug.html`（mission-control 外壳 + visual primitives + Layer 6 CSS variables + 5-node pipeline 占位 + collapsed details + `window.__joiDebugConsole__` JS stubs）。
    Modifies `public/debug.html` (mission-control shell + visual primitives + Layer 6 CSS variables + 5-node pipeline placeholder + collapsed details + `window.__joiDebugConsole__` JS stubs).
  - 新增 `tests/ui/debugConsoleLayout.test.ts`（150 个 layout + IA anchors + visual primitives + Layer 6 vars + sentinel mirror + anti-smuggling 断言；与 `tests/roadshow/roadshowBoundary.test.ts` 不重叠）。
    Adds `tests/ui/debugConsoleLayout.test.ts` (150 assertions covering layout + IA anchors + visual primitives + Layer 6 vars + sentinel mirror + anti-smuggling; disjoint from `tests/roadshow/roadshowBoundary.test.ts`).
  - 追加本 DEC-064 条目到 `DECISION_LOG.md`。
    Appends this DEC-064 entry to `DECISION_LOG.md`.
- 非主张（non-claims）：
  Non-claims:
  - 本 DEC **不**接通任何数据源：5-node pipeline 全部 idle、Raw Debug JSON 显示 shell placeholder、Source Badge / Ingest Health card / Face Card / Insight Card / Confidence Bar 仅在 CSS 中定义；这些视觉原语的实际渲染由 C4-C / C4-D 接通。`window.__joiDebugConsole__.{renderPipelineFlow, observeRuntimeFlow, setSourceBadgeMode, setIngestHealth, renderRawDebugJson}` 全部为 no-op / read-only / 早返回；不读 `debug_snapshot` 字段、不调度 `setInterval`、不发起 `fetch` / `ws.send`。
    Does NOT wire any data source: all 5 pipeline nodes are idle, the Raw Debug JSON viewer shows a shell placeholder, and the Source Badge / Ingest Health card / Face Card / Insight Card / Confidence Bar primitives are CSS-only; their data wiring lands in C4-C / C4-D. The functions on `window.__joiDebugConsole__` are no-ops / read-only / early-returning; they do NOT read any `debug_snapshot` field, schedule any `setInterval`, or issue any `fetch` / `ws.send`.
  - 本 DEC **不**修改任何既有 ID 与 JS 行为：DEC-062 锁定的 24 项 Roadshow ID、`localStorage.JOI_ROADSHOW_PANEL_ENABLED` gate、`#roadshowEnableBtn` / `#roadshowDisableBtn` toggle 行为、DEC-063 引入的 `#roadshowSourceSelect`（`demo_simulator` selected 默认）/ apple_bridge 500 ms polling / `/api/dev/roadshow/latest` / `/api/dev/roadshow/history` GET 通路全部 byte-equivalent；pre-existing 42 项 runtime ID（session control、unified state、avatar runtime、strategy panes、artifact explorer、KPI、replay timeline 等）全部保留；scenario inject 5 个按钮 + reset 按钮行为不动。
    Does NOT modify any existing ID or JS behavior: the 24 DEC-062-locked Roadshow IDs, the `localStorage.JOI_ROADSHOW_PANEL_ENABLED` gate, the `#roadshowEnableBtn` / `#roadshowDisableBtn` toggle behavior, the DEC-063-introduced `#roadshowSourceSelect` (with `demo_simulator` selected by default) / apple_bridge 500 ms polling / `/api/dev/roadshow/latest` / `/api/dev/roadshow/history` GET path are byte-equivalent; the 42 pre-existing runtime IDs (session control, unified state, avatar runtime, strategy panes, artifact explorer, KPI, replay timeline, etc.) are preserved; the five scenario-inject buttons and the reset button retain their behavior.
  - 本 DEC **不**改 WebSocket protocol、**不**改 `ClientMessage` / `ServerMessage` 联合、**不**改 `src/websocket/protocol.ts`、**不**改 `src/types.ts` / `src/providers/interfaces.ts`、**不**改 envelope event 列表、**不**改 Unity-facing contract；**不**新增 HTTP endpoint（DEC-063 GET /latest + GET /history 仍是 debug panel 仅有的 Roadshow HTTP surface，DEC-063 POST endpoint 仍仅供未来 `apple_bridge` 进程使用）；**不**引入外部 CDN / 外部 stylesheet / `import`；**不**引入真实摄像头 / 麦克风 / WebRTC / MediaStream / MediaRecorder API；**不**新增 `<script src=...>` / `<link rel="stylesheet" href=...>`。
    Does NOT modify the WebSocket protocol, the `ClientMessage` / `ServerMessage` unions, `src/websocket/protocol.ts`, `src/types.ts` / `src/providers/interfaces.ts`, the envelope event list, or the Unity-facing contract; introduces no new HTTP endpoint (the DEC-063 GET /latest + GET /history pair remains the only Roadshow HTTP surface the debug panel touches, and the DEC-063 POST endpoint stays reserved for the future `apple_bridge` process); introduces no external CDN / external stylesheet / `import`; introduces no real camera / microphone / WebRTC / MediaStream / MediaRecorder API; adds no `<script src=...>` or `<link rel="stylesheet" href=...>`.
  - 本 DEC **不**修改 `src/**`、**不**修改 `tests/affect/**` / `tests/memory/**` / `tests/orchestrator/**` / `tests/roadshow/**`、**不**修改 `public/roadshow-simulator.js`、**不**修改 `Docs/**` / `Docs/DOC_MANIFEST.json` / `package.json` / `CHANGELOG.md` / `scripts/**`。
    Does NOT modify `src/**`, `tests/affect/**` / `tests/memory/**` / `tests/orchestrator/**` / `tests/roadshow/**`, `public/roadshow-simulator.js`, `Docs/**` / `Docs/DOC_MANIFEST.json` / `package.json` / `CHANGELOG.md` / `scripts/**`.
  - 本 DEC **不**单独发布 Doc 44 / 不写长设计 memo（Owner OQ-O15 决策）；本片为 implementation-only，C4-A 计划已在 chat 中完成 + owner OQ-O1..OQ-O16 锁定，C4 系列的下一片 C4-C 将是 DEC-065 / Roadshow visual board，再下一片 C4-D 将是 DEC-066 / runtime flow + face-card + Raw JSON wiring。
    Does NOT publish a separate Doc 44 / long design memo (Owner OQ-O15 decision); this slice is implementation-only, the C4-A plan was concluded in chat and locked by Owner OQ-O1..OQ-O16; the next C4 slice will be DEC-065 (Roadshow visual board, C4-C), followed by DEC-066 (runtime flow + face-card + Raw JSON wiring, C4-D).
  - 本 DEC **不**消费 Doc 39 §15 14 项 readiness gate；本 DEC 期间所有 readiness gate 保持全闭；不调 vendor / LLM / TTS / ASR / classifier / VAD / MoE；不写盘；不发起 outbound 网络请求。
    Does NOT consume any of the 14 Doc 39 §15 readiness gates; all readiness gates remain closed; calls no vendor / LLM / TTS / ASR / classifier / VAD / MoE; writes no disk; performs no outbound network request.
  - 本 DEC **不**升级 `#modeSelect` 为视觉 segmented control（Owner OQ-O13 准许但不强制）；C4-B 维持原 `<select>` 与原行为，segmented-control 改造延后至 C4-D 或后续 UX polish slice。
    Does NOT upgrade `#modeSelect` to a segmented control (Owner OQ-O13 allowed but did not require it); C4-B preserves the original `<select>` and behavior, and the segmented-control refit is deferred to C4-D or a later UX polish slice.
  - 本 DEC **不**实施 emergency kill / pause 控件（Owner OQ-O12 决策放 future）；**不**加入 Powered by / 品牌副标签（Owner OQ-O11 锁定）；**不**做触屏 / iPad 优化（Owner OQ-O14 锁定按桌面浏览器设计，触屏后补）。
    Does NOT implement an emergency kill / pause control (Owner OQ-O12 deferred to future); adds no Powered-by / brand sub-label (Owner OQ-O11); does NOT optimize for touchscreen / iPad (Owner OQ-O14 locked desktop-first; touchscreen support follows separately).
  - 本 DEC **不**触碰 Owner 锁定的 untracked 三件（`.cursor/rules/checkpoint-report-formatting.mdc`、`.cursor/rules/conversation-language-policy.mdc`、`Docs/Manus_Reports/Walla 情感模型（WEM）在 HIMO Core Runtime 中的技术实现蓝图.md`）；Owner OQ-O16 锁定继续保持 untracked、不纳入本阶段。
    Does NOT touch the three untracked files held by the owner; Owner OQ-O16 keeps them untracked and out of scope for this stage.
- Frozen-path impact：
  Frozen-path impact:
  - 本 DEC **不**触动 `FROZEN_PATTERNS` 中任一文件 / 目录；`src/**` 全部 byte-equivalent（无任何 `src/` 文件修改）；`public/debug.html` / `tests/ui/**` / `DECISION_LOG.md` 不在 `FROZEN_PATTERNS`；不需要 `JOI_FROZEN_EXCEPTION`；不需要新增 `scripts/gate/frozen-exceptions/**` 文件。
    Touches no file or directory in `FROZEN_PATTERNS`; all of `src/**` is byte-equivalent (no `src/` modifications); `public/debug.html` / `tests/ui/**` / `DECISION_LOG.md` are not in `FROZEN_PATTERNS`; no `JOI_FROZEN_EXCEPTION` is needed; no new file under `scripts/gate/frozen-exceptions/**` is required.
  - 本 DEC **不**扩张 DEC-061 / DEC-063 的 specified-consumer 例外集；`src/websocket/server.ts` 与 `src/orchestrator/duplexOrchestrator.ts` byte-equivalent；boundary test 的允许 / 拒绝 token 闭集均不动；DEC-064 仅落在 `public/debug.html` + `tests/ui/debugConsoleLayout.test.ts` + `DECISION_LOG.md` 三处。
    Does NOT widen the DEC-061 / DEC-063 specified-consumer exception sets; `src/websocket/server.ts` and `src/orchestrator/duplexOrchestrator.ts` remain byte-equivalent; the boundary-test allow / deny token closed sets are unchanged; DEC-064 only touches `public/debug.html`, `tests/ui/debugConsoleLayout.test.ts`, and `DECISION_LOG.md`.
- References：
  References:
  - Doc 43 v0.2（Roadshow Multimodal Signal Contract and Debug Simulator Design Memo）—— DEC-062 / DEC-063 的设计 memo；C4-B 视觉外壳与之零耦合（不读 RoadshowSignal 字段、不发请求），但保留所有 Doc 43 §6-§7 设定的锁定 ID 与 endpoint 通路。
    Doc 43 v0.2 (Roadshow Multimodal Signal Contract and Debug Simulator Design Memo) — the DEC-062 / DEC-063 design memo; the C4-B visual shell is decoupled from it (does not read RoadshowSignal fields or issue requests) but preserves every locked ID and endpoint path established by Doc 43 §6-§7.
  - DEC-062（commit `0248cd2`）+ DEC-062 follow-up UI patch（commit `6d531da`）—— Roadshow signal contract + simulator + debug panel；DEC-064 保留全部 24 项 Roadshow ID + localStorage gate + scenario inject 按钮 + reset 按钮 byte-equivalent。
    DEC-062 (commit `0248cd2`) + DEC-062 follow-up UI patch (commit `6d531da`) — Roadshow signal contract + simulator + debug panel; DEC-064 preserves all 24 Roadshow IDs + the localStorage gate + scenario inject + reset buttons byte-equivalent.
  - DEC-063（commit `5c1572a`）—— Roadshow HTTP ingest bridge；DEC-064 保留 `#roadshowSourceSelect`（`demo_simulator` selected 默认）、`apple_bridge` 模式 500 ms polling、`/api/dev/roadshow/latest` + `/api/dev/roadshow/history` GET 通路、Ingest status pill / scenario pill / active scenario value 三块状态读出 byte-equivalent。
    DEC-063 (commit `5c1572a`) — Roadshow HTTP ingest bridge; DEC-064 preserves the `#roadshowSourceSelect` (default `demo_simulator` selected), the `apple_bridge` 500 ms polling, the `/api/dev/roadshow/latest` + `/api/dev/roadshow/history` GET path, and the three status readouts (ingest status pill / scenario pill / active scenario value) byte-equivalent.
- Lifecycle：
  - Owner OQ-O1..OQ-O16 决策（C4-A planning session 内联，无单独 Doc 44）锁定：C4-B → C4-C → C4-D 顺序；DEC 编号 C4-B = DEC-064 / C4-C = DEC-065 / C4-D = DEC-066；测试入口 `tests/ui/debugConsoleLayout.test.ts`（不复用 roadshowBoundary）；Roadshow board 默认 off、不做 skeleton；5-node 主视觉（Listen → Understand → Decide → Speak → Remember）+ 8-node 工程细节挂 hover / details；允许 abstract 几何 SVG，不画真实人脸；Ingest Health card 在 demo_simulator 模式显示 idle / simulator mode；Replay & Artifact 默认 collapsed；Developer Tools / Text Inject 默认 open；需要 Raw Debug JSON viewer；不加 Powered by / 品牌副标签；不加 emergency kill / pause（放 future）；mode select 可升级为视觉 segmented control（C4-B 不动）；按桌面浏览器设计（触屏后补）；不写 Doc 44；untracked 三件不动。
    Owner OQ-O1..OQ-O16 decisions (inlined in the C4-A planning session; no separate Doc 44) lock: C4-B → C4-C → C4-D sequence; DEC numbering C4-B = DEC-064 / C4-C = DEC-065 / C4-D = DEC-066; test entry point `tests/ui/debugConsoleLayout.test.ts` (no reuse of `roadshowBoundary`); Roadshow board stays default-off with no gate-off skeleton; 5-node main visual (Listen → Understand → Decide → Speak → Remember) plus 8-node engineering detail surfaced via hover / details; abstract geometric SVG allowed, no real face; Ingest Health card shows "idle / simulator mode" in `demo_simulator` mode; Replay & Artifact default collapsed; Developer Tools / Text Inject default open; Raw Debug JSON viewer required; no Powered-by / brand sub-label; no emergency kill / pause (deferred); the mode select may later become a visual segmented control (not in C4-B); desktop-first (touch follows separately); no Doc 44; the three untracked files stay untouched.
  - 本 DEC 由 owner `Work Package C4-B — Layout Shell + CSS Visual System` 阶段授权，commit message：`feat(ui): introduce mission-control layout shell and visual primitives for debug console (DEC-064)`，由 `bash scripts/joi-after-action-gate.sh commit` 内部 push（无需 `JOI_FROZEN_EXCEPTION`，因为 `public/debug.html` / `tests/ui/**` / `DECISION_LOG.md` 均不在 `FROZEN_PATTERNS`），无手动 git add / commit / push / amend / force。
    Authorized by the owner's `Work Package C4-B — Layout Shell + CSS Visual System` stage with the message `feat(ui): introduce mission-control layout shell and visual primitives for debug console (DEC-064)`; the push is performed inside `bash scripts/joi-after-action-gate.sh commit` (no `JOI_FROZEN_EXCEPTION` is needed because `public/debug.html` / `tests/ui/**` / `DECISION_LOG.md` are not in `FROZEN_PATTERNS`), with no manual git add / commit / push / amend / force.
  - 本 DEC 的 baseline 父提交是 `5c1572a`（`feat(roadshow): add HTTP ingest bridge for apple_bridge demo channel`，DEC-063 implementation commit）；前置链路：Doc 43 v0.1 `ef62682` → Doc 43 manifest `741bc45` → DEC-062 `0248cd2` → DEC-062 follow-up UI `6d531da` → Doc 43 v0.2 治理修订 `ad67b32` → DEC-063 `5c1572a` → DEC-064 implementation 本 commit。
    The baseline parent commit is `5c1572a` (`feat(roadshow): add HTTP ingest bridge for apple_bridge demo channel`, the DEC-063 implementation commit); prerequisite chain: Doc 43 v0.1 `ef62682` → Doc 43 manifest `741bc45` → DEC-062 `0248cd2` → DEC-062 follow-up UI `6d531da` → Doc 43 v0.2 amendment `ad67b32` → DEC-063 `5c1572a` → DEC-064 implementation in this commit.
  - 本 DEC 不预授权 C4-C / C4-D wiring；C4-C / DEC-065（Roadshow visual board + Source UX polish）必须以独立 commit 提交，C4-D / DEC-066（runtime flow + face-card + Raw JSON wiring）必须以独立 commit 提交；任何对 5-node pipeline 状态映射、Source Badge / Ingest Health 数据接通、Face Card 渲染、Raw Debug JSON 接入 `debug_snapshot` 的实施都需独立 DEC 授权。
    This DEC does not pre-authorize the C4-C / C4-D wiring; C4-C / DEC-065 (Roadshow visual board + Source UX polish) must land as a separate commit, and C4-D / DEC-066 (runtime flow + face-card + Raw JSON wiring) must land as a separate commit; any implementation that maps the 5-node pipeline to a runtime state, wires the Source Badge / Ingest Health data, renders the Face Card, or wires the Raw Debug JSON viewer to `debug_snapshot` requires its own DEC authorization.

## DEC-065 — Roadshow Visual Signal Board and Source UX Polish (C4-C)

- 决策：在 DEC-064 视觉外壳之上，把 `public/debug.html` 中 `#roadshowSection` 内部的 9 维 stat-grid 升级为视觉信号板：顶部 **Roadshow Overview row**（`#roadshowSourceBadge` `.source-badge` + 始终可见的 `#roadshowIngestHealthCard` `.ingest-card` + `#roadshowActiveScenarioChip` `.signal-chip`）+ **9 卡片网格** `#roadshowSignalCards`（`.signal-card × 9`，每张卡片含 label + value + 语义 chip；Confidence 卡片含 `.conf-bar`/`#roadshowConfidenceFill`）+ **history sparkline** `#roadshowSparkline`（内联 SVG，最近 5 个 confidence 点，由 `createElementNS` 构造，无 `<canvas>`，无外部库）+ **scenario grouping** `#roadshowScenarioGrouping`（5 维度分组 + 1 reset 组，6 个按钮 byte-equivalent 保留 ID 与 `data-roadshow-scenario` 属性）+ **Raw Values collapsible** `<details id="roadshowRawDetails">`（默认 collapsed，内含原 9 维 stat-grid + DEC-061 placeholder stat-grid + `<pre id="roadshowHistory">`）。视觉层完全 additive：通过 `window.__joiDebugConsole__` 接口在既有 `wireRoadshowPanel.render` / `renderActive` / `renderSimulatorHistory` / `renderHistoryFromArray` / `setIngestStatus` 函数末尾各加 1 行 hook 调用，**既有 9 项 stat-grid span 的 textContent 写路径保持 byte-equivalent**；既有 DEC-063 `#roadshowSourceSelect` / 500 ms 轮询 / `setScenarioControlsDisabled` 行为完全不动。Owner C4-A OQ-O4..O11 / O13..O16 决策在本片中按 byte-equivalent 实施（仍 default-off；Ingest Health card 始终可见；scenario 默认 active scenario 显示 `idle`；不加 Powered by；mode select 不升级；桌面优先；不写 Doc 44）。
  Decision: on top of the DEC-064 mission-control shell, the 9-dim stat-grid inside `#roadshowSection` of `public/debug.html` is upgraded to a visual signal board: a top Roadshow Overview row (Source Badge + always-visible Ingest Health Card + active-scenario chip), a 9-card grid (`.signal-card × 9` with label + value + semantic chip; the Confidence card carries `.conf-bar`/`#roadshowConfidenceFill`), an inline-SVG history sparkline driven by `createElementNS` (no `<canvas>`, no external library), a scenario grouping that re-organises the existing six buttons by signal dimension (every ID and `data-roadshow-scenario` attribute byte-equivalent), and a default-collapsed `<details id="roadshowRawDetails">` that retains the original 9-dim stat-grid + DEC-061 placeholder stat-grid + `<pre id="roadshowHistory">`. The visual layer is strictly additive: the existing `wireRoadshowPanel.render` / `renderActive` / `renderSimulatorHistory` / `renderHistoryFromArray` / `setIngestStatus` functions get one tail-line hook each into the new `window.__joiDebugConsole__` surface; the 9 stat-grid spans' textContent write path remains byte-equivalent; the DEC-063 `#roadshowSourceSelect` / 500 ms polling / `setScenarioControlsDisabled` behavior is unchanged. Owner C4-A OQ-O4..O11 / O13..O16 decisions are implemented byte-equivalent.
- 范围与文件清单：
  Scope and file inventory:
  - 修改 `public/debug.html`（Roadshow Visual Board DOM + DEC-065 CSS 布局 + 升级 `window.__joiDebugConsole__` 到 C4-C：新增 4 个真实 render + 保留 3 个 C4-D placeholder + 保留 2 个 C4-B alias；新增 5 处 additive hook 到既有 `wireRoadshowPanel`）。
    Modifies `public/debug.html` (Roadshow Visual Board DOM + DEC-065 CSS layout + the `window.__joiDebugConsole__` surface bumped to C4-C: 4 new functional renderers + 3 retained C4-D placeholders + 2 retained C4-B aliases; 5 additive hooks into existing `wireRoadshowPanel`).
  - 修改 `tests/ui/debugConsoleLayout.test.ts`（升级 C4-B → C4-C 版本 sentinel；新增 ~57 条 C4-C 断言：Roadshow board IDs / signal card data-attrs + value IDs + chip IDs / scenario grouping anchors / 视觉基元出现在 #roadshowSection 内 / raw details 默认 collapsed + 原 IDs 仍在内 / scenario grouping 含全部 5+1 按钮 / additive hook 字面量 / Confidence 卡 conf-bar/fill / sparkline 用 inline SVG）。
    Modifies `tests/ui/debugConsoleLayout.test.ts` (version sentinel bumped from C4-B to C4-C; ~57 new C4-C assertions covering Roadshow board IDs / signal card data-attrs + value IDs + chip IDs / scenario grouping anchors / visual primitives appearing inside #roadshowSection / raw details default-collapsed + retained inner IDs / scenario grouping holding all 5 + 1 buttons / additive hook literals / Confidence card conf-bar/fill / inline-SVG sparkline).
  - 追加本 DEC-065 条目到 `DECISION_LOG.md`。
    Appends this DEC-065 entry to `DECISION_LOG.md`.
- 非主张（non-claims）：
  Non-claims:
  - 本 DEC **不**改 runtime、**不**改协议、**不**改 `src/**`、**不**改 `src/roadshow/**` / `src/websocket/**` / `src/orchestrator/**` / `src/affect/**` / `src/memory/**` / `src/contracts/**` / `src/routing/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**`、**不**改 WebSocket protocol、**不**改 `ClientMessage` / `ServerMessage` 联合、**不**改 `src/websocket/protocol.ts`、**不**改 `src/types.ts` / `src/providers/interfaces.ts`、**不**改 envelope event 列表、**不**改 Unity-facing contract。
    Does NOT modify runtime, the protocol, `src/**`, `src/roadshow/**` / `src/websocket/**` / `src/orchestrator/**` / `src/affect/**` / `src/memory/**` / `src/contracts/**` / `src/routing/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**`, the WebSocket protocol, the `ClientMessage` / `ServerMessage` unions, `src/websocket/protocol.ts`, `src/types.ts` / `src/providers/interfaces.ts`, the envelope event list, or the Unity-facing contract.
  - 本 DEC **不**修改 `RoadshowSignal` schema：DEC-062 锁定的 9 项字段 + Zod validator + FORBIDDEN_RAW_KEYS 闭集 byte-equivalent；新视觉层只是读取既有 signal 对象。
    Does NOT modify the `RoadshowSignal` schema; the 9 DEC-062-locked fields + Zod validator + FORBIDDEN_RAW_KEYS closed set remain byte-equivalent; the new visual layer merely reads the existing signal objects.
  - 本 DEC **不**修改 HTTP ingest endpoints：DEC-063 锁定的 `/api/dev/roadshow/signal` (POST) / `/latest` / `/history` (GET) + 8 KiB POST body cap + Origin policy + 403 / 405 / 415 / 413 错误信封 byte-equivalent；新视觉层不发起任何新 fetch；既有 `apple_bridge` 模式仍只调用 `/latest` 与 `/history`，500 ms 间隔不变。
    Does NOT modify the HTTP ingest endpoints; the DEC-063-locked `/api/dev/roadshow/signal` (POST), `/latest`, `/history` (GET) + 8 KiB POST body cap + Origin policy + 403 / 405 / 415 / 413 error envelopes remain byte-equivalent; the new visual layer issues no new fetch; the existing `apple_bridge` path still polls only `/latest` and `/history` at the same 500 ms cadence.
  - 本 DEC **不**修改 `public/roadshow-simulator.js`（Doc 43 v0.2 §7.A 锁定），**不**修改 simulator scenario 行为、`applyScenario` / `resetToBaseline` / `getRecentSignals` / `getCurrentSignal` / `getActiveScenario` 契约。
    Does NOT modify `public/roadshow-simulator.js` (locked by Doc 43 v0.2 §7.A); does NOT modify simulator scenario behavior, the `applyScenario` / `resetToBaseline` / `getRecentSignals` / `getCurrentSignal` / `getActiveScenario` contract.
  - 本 DEC **不**接真实摄像头 / 真实麦克风 / WebRTC / `getUserMedia` / `MediaStream` / `MediaRecorder` / 真实 Apple capture / Apple bridge 进程；不引入 `<script src=...>` / `<link rel="stylesheet" href=...>` 外部资源；不使用 `<canvas>` / `getContext` / `requestAnimationFrame` / 外部图表库；sparkline 由 `createElementNS` + SVG path/circle 元素 + CSS 变量构造。
    Does NOT wire real camera / microphone / WebRTC / `getUserMedia` / `MediaStream` / `MediaRecorder` / real Apple capture / Apple bridge process; introduces no external `<script src=...>` / `<link rel="stylesheet" href=...>`; uses no `<canvas>` / `getContext` / `requestAnimationFrame` / external chart library; the sparkline is constructed via `createElementNS` + SVG path/circle + CSS variables.
  - 本 DEC **不**改既有 9 维 stat-grid span 的 textContent 写路径：`wireRoadshowPanel.render(signal)` 仍逐字写入 `#roadshowSource` / `#roadshowProximity` ... `#roadshowConfidence`；新的 9 张 `.signal-card` 写目标使用新 ID 池 `#roadshowSignalCard*Value` / `#roadshowSignalCard*Chip` / `#roadshowConfidenceFill`，与既有 ID 不冲突；既有 ID 仍位于默认折叠 `<details id="roadshowRawDetails">` 内。
    Does NOT change the existing textContent write path for the 9-dim stat-grid spans: `wireRoadshowPanel.render(signal)` still writes byte-for-byte to `#roadshowSource` / `#roadshowProximity` ... `#roadshowConfidence`; the 9 new `.signal-card` write targets use a fresh ID pool (`#roadshowSignalCard*Value` / `#roadshowSignalCard*Chip` / `#roadshowConfidenceFill`) that does not collide with the existing IDs; the existing IDs continue to live inside the default-collapsed `<details id="roadshowRawDetails">`.
  - 本 DEC **不**改 DEC-063 `apple_bridge` 行为：`#roadshowSourceSelect`（默认 `demo_simulator` selected）+ 500 ms 轮询 `/latest` + `/history` + `setScenarioControlsDisabled` + `setIngestStatus` 文本 byte-equivalent；视觉层从同一份信号 + 同一份 history 数组派生展示，不发新 fetch、不新增 endpoint。
    Does NOT alter DEC-063 `apple_bridge` behavior; `#roadshowSourceSelect` (default `demo_simulator` selected) + 500 ms polling of `/latest` + `/history` + `setScenarioControlsDisabled` + `setIngestStatus` text are byte-equivalent; the visual layer derives its display from the SAME signal + SAME history array; it does NOT issue a new fetch and adds no endpoint.
  - 本 DEC **不**新增 `/api/dev/feature-flags` endpoint：`#roadshowDec061Flag` 占位文本 byte-equivalent，仍提示 "pending — needs /api/dev/feature-flags (future DEC)"；不主动发请求；该占位仅在 `<details id="roadshowRawDetails">` 内可见。
    Does NOT introduce `/api/dev/feature-flags`; the `#roadshowDec061Flag` placeholder text remains byte-equivalent, still annotating "pending — needs /api/dev/feature-flags (future DEC)"; it issues no request; this placeholder lives only inside `<details id="roadshowRawDetails">`.
  - 本 DEC **不**修改 `tests/roadshow/roadshowBoundary.test.ts`、**不**修改 `tests/roadshow/roadshowSignalContract.test.ts`、**不**修改 `tests/roadshow/roadshowHttpIngest.test.ts`、**不**修改 `tests/roadshow/roadshowSimulatorScenarios.test.ts`、**不**修改 `tests/affect/**` / `tests/memory/**` / `tests/orchestrator/**`、**不**修改 `Docs/**` / `Docs/DOC_MANIFEST.json` / `Docs/Manus_Reports/**` / `package.json` / `CHANGELOG.md` / `scripts/**` / `.env` / `artifacts/` / `logs/` / `.cursor/rules/*.mdc` / Walla WEM untracked file。
    Does NOT modify any `tests/roadshow/**` file, `tests/affect/**` / `tests/memory/**` / `tests/orchestrator/**`, `Docs/**` / `Docs/DOC_MANIFEST.json` / `Docs/Manus_Reports/**` / `package.json` / `CHANGELOG.md` / `scripts/**` / `.env` / `artifacts/` / `logs/` / `.cursor/rules/*.mdc` / the Walla WEM untracked file.
  - 本 DEC **不**消费 Doc 39 §15 14 项 readiness gate；不调 vendor / LLM / TTS / ASR / classifier / VAD / MoE；不写盘；不发起 outbound 网络请求；不实施 emergency kill / pause / Powered-by / brand sub-label / touchscreen 优化（Owner OQ-O11 / O12 / O14 决策）。
    Does NOT consume any of the 14 Doc 39 §15 readiness gates; calls no vendor / LLM / TTS / ASR / classifier / VAD / MoE; writes no disk; performs no outbound network request; does not implement emergency kill / pause / Powered-by / brand sub-label / touchscreen optimisation (Owner OQ-O11 / O12 / O14 decisions).
  - 本 DEC **不**接通 C4-D 留位的 5-node pipeline / Raw Debug JSON viewer 数据源：`renderPipelineFlow` / `observeRuntimeFlow` / `renderRawDebugJson` 仍为 no-op；任何 `debug_snapshot` 映射需独立 DEC-066 立案。
    Does NOT wire the C4-D placeholders (5-node pipeline / Raw Debug JSON viewer); `renderPipelineFlow` / `observeRuntimeFlow` / `renderRawDebugJson` remain no-ops; any `debug_snapshot` mapping requires a separate DEC-066.
  - 本 DEC **不**升级 `#modeSelect` 为视觉 segmented control（Owner OQ-O13 准许但不强制，按 C4-B 决策延后到 C4-D 或后续 UX polish slice）。
    Does NOT upgrade `#modeSelect` to a segmented control (Owner OQ-O13 permitted but did not require it; deferred to C4-D or a later UX polish slice per the C4-B decision).
  - 本 DEC **不**预授权任何后续 wiring 扩展（real Apple capture、`apple_bridge` 进程实施、`safetyStateHint × interactionState` 派生、`/api/dev/feature-flags`、`JOI_ROADSHOW_INGEST_TRUST_REMOTE`、远程 / 非 localhost Origin 接受、classifier / VAD / MoE / training data、TML wiring、consent wiring 等）；任何此类变动必须发布新 DEC。
    Does NOT pre-authorize any subsequent wiring (real Apple capture, `apple_bridge` process, `safetyStateHint × interactionState`, `/api/dev/feature-flags`, `JOI_ROADSHOW_INGEST_TRUST_REMOTE`, remote / non-localhost Origin, classifier / VAD / MoE / training data, TML wiring, consent wiring, etc.); any such change requires a new DEC.
- Frozen-path impact：
  Frozen-path impact:
  - 本 DEC **不**触动 `FROZEN_PATTERNS` 中任一文件 / 目录；`src/**` 全部 byte-equivalent；`public/debug.html` / `tests/ui/**` / `DECISION_LOG.md` 不在 `FROZEN_PATTERNS`；不需要 `JOI_FROZEN_EXCEPTION`；不需要新增 `scripts/gate/frozen-exceptions/**` 文件；不扩张 DEC-061 / DEC-063 specified-consumer 例外集。
    Touches no file or directory in `FROZEN_PATTERNS`; all of `src/**` is byte-equivalent; `public/debug.html` / `tests/ui/**` / `DECISION_LOG.md` are not in `FROZEN_PATTERNS`; no `JOI_FROZEN_EXCEPTION` is needed; no new file under `scripts/gate/frozen-exceptions/**` is required; the DEC-061 / DEC-063 specified-consumer exception sets are not widened.
- References：
  References:
  - Doc 43 v0.2（Roadshow Multimodal Signal Contract and Debug Simulator Design Memo）—— DEC-062 / DEC-063 的设计 memo；DEC-065 视觉板和它零耦合（不改 schema、不改 endpoint），但保留 §6-§7 设定的全部锁定 ID 与控件。
    Doc 43 v0.2 (Roadshow Multimodal Signal Contract and Debug Simulator Design Memo) — the DEC-062 / DEC-063 design memo; DEC-065 is decoupled from it (no schema change, no endpoint change) yet preserves every locked ID and control established by §6-§7.
  - DEC-062（commit `0248cd2`）+ DEC-062 follow-up UI patch（commit `6d531da`）—— Roadshow signal contract + simulator + debug panel；DEC-065 保留全部 24 项 Roadshow ID + localStorage gate + scenario 5+1 按钮 + reset 行为 byte-equivalent。
    DEC-062 (commit `0248cd2`) + DEC-062 follow-up UI patch (commit `6d531da`) — Roadshow signal contract + simulator + debug panel; DEC-065 preserves all 24 Roadshow IDs + the localStorage gate + the five scenario buttons + reset byte-equivalent.
  - DEC-063（commit `5c1572a`）—— Roadshow HTTP ingest bridge；DEC-065 保留 `#roadshowSourceSelect`（默认 `demo_simulator`）、`apple_bridge` 500 ms 轮询、`/api/dev/roadshow/latest` + `/api/dev/roadshow/history` GET、Ingest status pill / scenario pill / active scenario value 三块状态读出 byte-equivalent；视觉 Ingest Health card 仅从同一份 `setIngestStatus` 文本派生 state band。
    DEC-063 (commit `5c1572a`) — Roadshow HTTP ingest bridge; DEC-065 preserves `#roadshowSourceSelect` (default `demo_simulator`), the `apple_bridge` 500 ms polling, the `/api/dev/roadshow/latest` + `/api/dev/roadshow/history` GET path, and the three status readouts byte-equivalent; the visual Ingest Health card derives its state band solely from the SAME `setIngestStatus` text.
  - DEC-064（commit `cf6697e`）—— Debug Console Visual IA Shell；DEC-065 复用 C4-B 全部视觉基元（.source-badge / .ingest-card / .signal-card / .signal-chip / .conf-bar / .collapsible / Layer 6 CSS variables），不重复定义；不修改 C4-B IA 锚点（`#missionControlHeader` / `#runtimeFlow` / `#liveState` / `#avatarRuntime` / `#strategySnapshot` / `#developerTools` / `#artifactExplorerSection` / `#rawDebugJson` byte-equivalent）；仅升级 `window.__joiDebugConsole__` 版本号从 `"C4-B"` 到 `"C4-C"`，C4-B 暴露的 `setSourceBadgeMode` / `setIngestHealth` 作为 alias 仍可用。
    DEC-064 (commit `cf6697e`) — Debug Console Visual IA Shell; DEC-065 reuses every C4-B visual primitive (.source-badge / .ingest-card / .signal-card / .signal-chip / .conf-bar / .collapsible / Layer 6 CSS variables) without redefining them; does NOT modify the C4-B IA anchors (`#missionControlHeader` / `#runtimeFlow` / `#liveState` / `#avatarRuntime` / `#strategySnapshot` / `#developerTools` / `#artifactExplorerSection` / `#rawDebugJson` byte-equivalent); the `window.__joiDebugConsole__` version is bumped from `"C4-B"` to `"C4-C"`, and the C4-B-exposed `setSourceBadgeMode` / `setIngestHealth` remain as backwards-compatible aliases.
- Lifecycle：
  - Owner 在本会话明确授权 `Work Package C4-C — Roadshow Visual Board + Source UX Polish` implementation；OQ-O1..OQ-O16（C4-A planning session 锁定）继续约束本片决策（5-node 视觉仍在 C4-B / runtime-flow 锚点；C4-C 的 Roadshow board 仍 default-off；Ingest Health card 始终可见；scenario 默认 idle；Replay & Artifact 默认 collapsed；Developer Tools 默认 open；不加品牌副标签 / emergency 控件 / 触屏优化；不写 Doc 44；untracked 三件不动）。
    The owner explicitly authorised the `Work Package C4-C — Roadshow Visual Board + Source UX Polish` implementation in this session; OQ-O1..OQ-O16 (locked during the C4-A planning session) continue to constrain this slice (the 5-node visual stays under the C4-B / runtime-flow anchor; the C4-C Roadshow board remains default-off; the Ingest Health card is always visible; the scenario defaults to idle; Replay & Artifact stays default-collapsed; Developer Tools stays default-open; no brand sub-label / emergency controls / touchscreen optimisation; no Doc 44; the three untracked files stay untouched).
  - 本 DEC 由 owner `Work Package C4-C — Roadshow Visual Board + Source UX Polish` 阶段授权，commit message：`feat(ui): upgrade Roadshow signal board visual presentation (DEC-065)`，由 `bash scripts/joi-after-action-gate.sh commit` 内部 push（无需 `JOI_FROZEN_EXCEPTION`，因为 `public/debug.html` / `tests/ui/**` / `DECISION_LOG.md` 均不在 `FROZEN_PATTERNS`），无手动 git add / commit / push / amend / force。
    Authorised by the owner's `Work Package C4-C — Roadshow Visual Board + Source UX Polish` stage with the message `feat(ui): upgrade Roadshow signal board visual presentation (DEC-065)`; the push is performed inside `bash scripts/joi-after-action-gate.sh commit` (no `JOI_FROZEN_EXCEPTION` is needed because `public/debug.html` / `tests/ui/**` / `DECISION_LOG.md` are not in `FROZEN_PATTERNS`), with no manual git add / commit / push / amend / force.
  - 本 DEC 的 baseline 父提交是 `cf6697e`（`feat(ui): introduce mission-control layout shell and visual primitives for debug console (DEC-064)`，DEC-064 implementation commit）；前置链路：Doc 43 v0.1 `ef62682` → Doc 43 manifest `741bc45` → DEC-062 `0248cd2` → DEC-062 follow-up UI `6d531da` → Doc 43 v0.2 治理修订 `ad67b32` → DEC-063 `5c1572a` → DEC-064 `cf6697e` → DEC-065 implementation 本 commit。
    The baseline parent commit is `cf6697e` (`feat(ui): introduce mission-control layout shell and visual primitives for debug console (DEC-064)`, the DEC-064 implementation commit); prerequisite chain: Doc 43 v0.1 `ef62682` → Doc 43 manifest `741bc45` → DEC-062 `0248cd2` → DEC-062 follow-up UI `6d531da` → Doc 43 v0.2 amendment `ad67b32` → DEC-063 `5c1572a` → DEC-064 `cf6697e` → DEC-065 implementation in this commit.
  - 本 DEC 不预授权 C4-D / DEC-066（Runtime Flow + Face Card + Raw Debug JSON wiring）任何实施；任何把 `debug_snapshot` 映射到 5-node pipeline / face-card / raw JSON viewer 的工作必须由独立 DEC-066 立案与 commit。
    This DEC does not pre-authorize any C4-D / DEC-066 (Runtime Flow + Face Card + Raw Debug JSON wiring) implementation; any work mapping `debug_snapshot` to the 5-node pipeline / face-card / raw JSON viewer must land as a separate DEC-066 authorisation and commit.

## DEC-066 — Runtime Flow Visualizer, Face Card, and Raw Debug JSON wiring (C4-D)

- 决策：在 DEC-064 视觉外壳 + DEC-065 Roadshow 视觉信号板之上，把 `public/debug.html` 中 C4-B 留位的 5-node pipeline、Avatar Runtime face-card、Strategy Snapshot insight cards 与 Raw Debug JSON viewer 全部接通 `debug_snapshot`：在既有 `updateState(snapshotMessage)` 函数末尾追加 1 个 `window.__joiDebugConsole__.*` hook 块（5 个 try-catch wrapped 调用：`renderPipelineFlow(snapshotMessage)` / `observeRuntimeFlow(snapshotMessage)` / `renderFaceCard(session.avatarRuntimeSnapshot)` / `renderInsightCards(latestTurn)` / `renderRawDebugJson(snapshotMessage)`），同时把 `window.__joiDebugConsole__` 版本从 `"C4-C"` 升级到 `"C4-D"`，把 `renderPipelineFlow` / `observeRuntimeFlow` / `renderRawDebugJson` 从 no-op stub 落地为真实实现，并新增 `renderFaceCard` / `renderInsightCards` 两个真实 renderer。所有派生**只读** `debug_snapshot.payload.session` 的既有字段（`duplexState.state` / `userTurnState.state` / `speechPlaybackState.state` / `safetyFallbackState.safety_mode` / `turns[last].{transcript, emotionHypothesis, strategyPlan, responsePayload, metrics}` / `avatarRuntimeSnapshot.{gaze_mode, expression_preset, gesture_preset, mode, notes}`），不发 ws、不发 fetch、不读真实传感器、不修改任何既有 ID、不改任何 `src/**` 文件、不改 DEC-062 锁定的 `RoadshowSignal` schema、不改 DEC-063 锁定的 HTTP ingest endpoint、不改 `public/roadshow-simulator.js`、不改 WebSocket / `ServerMessage` / Unity-facing 契约。Face-card 仅用 abstract geometric SVG（`<circle>` × 3 + `<path>` × 1 + `<polygon>` × 1，所有几何变换都来自 snapshot 字符串字段到 `setAttribute("cx"/"d"/"points", …)` 的符号化投影），明文标注 "abstract geometric only · not face recognition"，不接 camera / microphone / WebRTC / `getUserMedia` / `MediaStream` / `MediaRecorder` / `RTCPeerConnection` / `MediaDevices` / `.enumerateDevices(` / facial recognition / gaze tracking / 真实生物识别。Raw Debug JSON viewer 仅在前端 `JSON.stringify(snapshotMessage, null, 2)` 后写到 `#rawDebugJsonPane.textContent`，**不写盘 / 不发网络 / 不进 telemetry**，默认 collapsed（owner OQ-O10）。Owner C4-A OQ-O5 / O6 / O8 / O9 / O10 决策在本片中按 byte-equivalent 实施（5-node 主视觉是 Listen→Understand→Decide→Speak→Remember；只画 abstract 几何；Replay & Artifact 默认 collapsed；Developer Tools 默认 open；Raw Debug JSON viewer 存在并接通）。
  Decision: on top of the DEC-064 mission-control shell and the DEC-065 Roadshow visual signal board, the C4-B-reserved 5-node pipeline, the Avatar Runtime face-card, the Strategy Snapshot insight cards, and the Raw Debug JSON viewer inside `public/debug.html` are all wired to `debug_snapshot`: one additive hook block is appended at the tail of the existing `updateState(snapshotMessage)` function (five try-catch-wrapped calls: `renderPipelineFlow(snapshotMessage)` / `observeRuntimeFlow(snapshotMessage)` / `renderFaceCard(session.avatarRuntimeSnapshot)` / `renderInsightCards(latestTurn)` / `renderRawDebugJson(snapshotMessage)`); the `window.__joiDebugConsole__` version is bumped from `"C4-C"` to `"C4-D"`; `renderPipelineFlow` / `observeRuntimeFlow` / `renderRawDebugJson` graduate from no-op stubs to functional renderers; and two new functional renderers (`renderFaceCard` / `renderInsightCards`) are added. Every derivation is read-only against existing `debug_snapshot.payload.session` fields (`duplexState.state` / `userTurnState.state` / `speechPlaybackState.state` / `safetyFallbackState.safety_mode` / `turns[last].{transcript, emotionHypothesis, strategyPlan, responsePayload, metrics}` / `avatarRuntimeSnapshot.{gaze_mode, expression_preset, gesture_preset, mode, notes}`); it issues no ws.send, no fetch, no sensor read, no ID rename, no `src/**` modification, no change to the DEC-062-locked `RoadshowSignal` schema, no change to the DEC-063-locked HTTP ingest endpoints, no change to `public/roadshow-simulator.js`, and no change to the WebSocket / `ServerMessage` / Unity-facing contract. The face-card is rendered with abstract geometric SVG only (`<circle>` × 3 + `<path>` × 1 + `<polygon>` × 1; every geometric transform is a symbolic projection from a snapshot string field into `setAttribute("cx"/"d"/"points", …)`), explicitly annotated "abstract geometric only · not face recognition", and connects no camera / microphone / WebRTC / `getUserMedia` / `MediaStream` / `MediaRecorder` / `RTCPeerConnection` / `MediaDevices` / `.enumerateDevices(` / facial recognition / gaze tracking / real biometric. The Raw Debug JSON viewer only writes `JSON.stringify(snapshotMessage, null, 2)` into `#rawDebugJsonPane.textContent` in the browser; nothing is written to disk, no network request is issued, and no telemetry is emitted; it stays default-collapsed (owner OQ-O10). Owner C4-A OQ-O5 / O6 / O8 / O9 / O10 decisions are implemented byte-equivalent.
- 范围与文件清单：
  Scope and file inventory:
  - 修改 `public/debug.html`：
    - 在 `#avatarRuntime` card 内 stat-grid 之上插入 `<div class="face-card" id="avatarFaceCard">`（含 1 个 `<svg>` 抽象几何图 + 9 个新 ID：`avatarFaceCardSvg` / `avatarFaceCardHead` / `avatarFaceCardEyeL` / `avatarFaceCardEyeR` / `avatarFaceCardMouth` / `avatarFaceCardGesture` / `avatarFaceCardLabel` / `avatarFaceCardSummary` + `data-state` 属性）；
    - 在 `#strategySnapshot` 内 `#strategyPane` 之上插入 `<div id="strategyInsightCards" class="strategy-insight-cards">`（3 张 `.insight-card`：`data-insight-card="emotion"/"strategy"/"response"`，每张含 `insightCard{Emotion,Strategy,Response}{Value,Meta}` 共 6 个新 ID）；
    - 在 `#runtimeFlow` 内 `#pipelineFlow` 之后插入 `<div class="runtime-flow-trace" id="runtimeFlowTrace" hidden>`（observeRuntimeFlow 写最近 5 次 duplex 状态转移）；
    - 更新 `#runtimeFlow` notice 文案从 "C4-B shell" 改为 "DEC-066 / C4-D wired"；
    - 更新 `#rawDebugJson <summary>` 文案从 "C4-B shell · 数据由 C4-D 接入" 改为 "DEC-066 / C4-D wired · 默认折叠 · 仅前端展示 / no persistence / no network"；
    - 更新 `#rawDebugJsonPane` 初始文本从 "[shell] Raw debug_snapshot viewer will be wired in C4-D." 改为 "等待 debug_snapshot · waiting for first snapshot."；
    - 升级 `window.__joiDebugConsole__` 版本从 `"C4-C"` 到 `"C4-D"`：
      - `renderPipelineFlow(snapshot)` 不再 no-op；按 `data-pipeline-node="listen"/"understand"/"decide"/"speak"/"remember"` 逐节点 `classList.toggle("active"/"idle", …)` + 写 `.pipeline-node-state.textContent`；`safety_mode === "hard_stop"` 时覆盖 Speak 节点 state 为 `safety · hard_stop`；
      - `observeRuntimeFlow(snapshot)` 不再 no-op；用 ring buffer 跟踪最近 5 次 duplex state 转移（去重），写入 `#runtimeFlowTrace.textContent`；
      - `renderRawDebugJson(snapshot)` 不再 no-op；`JSON.stringify(snapshot, null, 2)` 写到 `#rawDebugJsonPane.textContent`；
      - 新增 `renderFaceCard(avatar)`：按 `gaze_mode` / `expression_preset` / `gesture_preset` 在 `FACE_GAZE_OFFSETS` / `FACE_EXPRESSION_PATHS` / `FACE_GESTURE_POINTS` 闭集中查表，分别 `setAttribute("cx", …)` / `setAttribute("d", …)` / `setAttribute("points", …)`；写 `#avatarFaceCardLabel` / `#avatarFaceCardSummary` / `data-state`；
      - 新增 `renderInsightCards(turn)`：从 `turn.emotionHypothesis` / `turn.strategyPlan` / `turn.responsePayload` 安全读取 label / confidence / intent / style / modality / text，写 3 张卡的 `Value` + `Meta`；
      - 保留 C4-C 4 个 functional renderer（`renderSourceBadge` / `renderIngestHealth` / `renderRoadshowSignalCards` / `renderRoadshowSparkline`）与 C4-B 2 个 alias（`setSourceBadgeMode` / `setIngestHealth`）byte-equivalent；
    - 在既有 `updateState(snapshotMessage)` 函数末尾追加 1 个 hook 块（5 个 `c4dConsole.*` 调用），早返回路径（events 为空时）也同步追加一份等价 hook 块；
    - 追加 CSS（`<style>` 末尾）：`.runtime-flow-trace`（仅 monospace 11 px 文本 + `[hidden]` 兼容）、`.strategy-insight-cards`（3 列 grid + 媒体查询降级为 2 列 / 1 列）、`#avatarFaceCard` margin / `svg flex` 微调；不引入新视觉基元 / 新颜色 / 新 token。
    Modifies `public/debug.html` (face-card SVG + 9 new IDs inside `#avatarRuntime`; 3 insight cards + 6 new IDs inside `#strategySnapshot`; `#runtimeFlowTrace` element inside `#runtimeFlow`; refreshed copy in the runtime-flow notice, the raw-JSON `<summary>`, and the raw-JSON pane initial text; `window.__joiDebugConsole__` bumped to `"C4-D"` with `renderPipelineFlow` / `observeRuntimeFlow` / `renderRawDebugJson` upgraded from stubs to functional renderers and two new renderers added; one tail-hook block of five `c4dConsole.*` calls appended to `updateState(snapshotMessage)` on both the normal and empty-events branches; small CSS additions for `.runtime-flow-trace` / `.strategy-insight-cards` / `#avatarFaceCard` only; no new visual primitive / colour / token).
  - 修改 `tests/ui/debugConsoleLayout.test.ts`：
    - 升级 C4-C → C4-D 版本 sentinel；
    - 新增 ~62 条 C4-D 断言（5 个独立 `describe` 块）：
      1. `5-node pipeline wiring`：5 个 `data-pipeline-node` 锚点存在；`renderPipelineFlow` 函数体中出现 `querySelector('[data-pipeline-node="')` + `classList.toggle("active"` + `classList.toggle("idle"` + `.pipeline-node-state` + `session.{duplexState, userTurnState, speechPlaybackState, safetyFallbackState}`；`observeRuntimeFlow` 体中出现 `getElementById("runtimeFlowTrace")` + `session.duplexState`，**不**出现 `fetch(` / `ws.send(` / `localStorage`；
      2. `Face Card`：9 个 face-card 锚点 + 4 个 avatar* ID 同时存在；face-card SVG 仅含 `<circle>` / `<path>` / `<polygon>`，**不**含 `<img>` / `<video>` / `<canvas>`；SVG `aria-label` 与卡片说明都标注 "not face recognition"；`renderFaceCard` 体中只读 `avatar.gaze_mode` / `avatar.expression_preset` / `avatar.gesture_preset`，**不**含 API 级 token；
      3. `Strategy Insight Cards`：10 个 insight-card 锚点存在；3 张卡在 `#strategySnapshot` 内、在 `#strategyPane` 之上；`renderInsightCards` 体中只读 `turn.emotionHypothesis` / `turn.strategyPlan` / `turn.responsePayload`，**不**含 `fetch(` / `ws.send(`；
      4. `Raw Debug JSON viewer`：`<section id="rawDebugJson"` + `id="rawDebugJsonPane"` 存在；`#rawDebugJson` 内任何 `<details>` 都**不**带 `open`；`renderRawDebugJson` 体中调用 `JSON.stringify(snapshot, …)` 写 `#rawDebugJsonPane`，**不**含 `fetch(` / `ws.send(` / `localStorage` / `telemetry`；
      5. `updateState additive hooks`：`updateState()` 函数体中出现全部 5 行 `c4dConsole.{renderPipelineFlow / observeRuntimeFlow / renderFaceCard / renderInsightCards / renderRawDebugJson}(…)` 调用；函数体**不**新增 `fetch(` / `ws.send(` / `"roadshow_signal"` / `"roadshow_signal_v1"`；
      6. `Developer Tools / Artifact Explorer / KPI / Replay polish`：`#developerTools` 内任何 `<details>` 都带 `open`；`#artifactExplorerSection` 内 `<details>` 至少 1 个、且都**不**带 `open`；保留 15 个 runtime / replay / KPI / artifact / audio ID；
      7. `forbidden patterns (anti-smuggling)`：8 个 API 级 forbidden token（`navigator.mediaDevices` / `getUserMedia(` / `new MediaStream(` / `new MediaRecorder(` / `new RTCPeerConnection(` / `.enumerateDevices(` / `RTCPeerConnection.` / `MediaDevices.`）整文件**不**出现；`roadshow_signal_v1` / `"roadshow_signal"` / `ws.send(...roadshow…)` 整文件**不**出现；`/api/dev/feature-flags` 仍不被 `fetch` 调用；`/api/dev/roadshow/latest` + `/api/dev/roadshow/history` 仍存在；外部 CDN `<script src="https://…">` / `<link rel="stylesheet" href="https://…">` 仍 0 次；literal-string fetch 调用仍只命中 `/api/runs` / `/api/run-report` / `/api/dev/roadshow/latest` / `/api/dev/roadshow/history` / `/audio/` allowlist。
    - 既有 C4-B / C4-C / DEC-062 / DEC-063 / pre-existing runtime 断言全部 byte-equivalent；测试总数从 207 升到 269。
    Modifies `tests/ui/debugConsoleLayout.test.ts` (version sentinel bumped from C4-C to C4-D; ~62 new C4-D assertions across five `describe` blocks covering 5-node pipeline wiring / face card / strategy insight cards / raw debug JSON viewer / updateState additive hooks / developer tools / artifact explorer / KPI / replay polish / forbidden patterns; every C4-B / C4-C / DEC-062 / DEC-063 / pre-existing assertion is byte-equivalent; total test count rises from 207 to 269).
  - 追加本 DEC-066 条目到 `DECISION_LOG.md`。
    Appends this DEC-066 entry to `DECISION_LOG.md`.
- 非主张（non-claims）：
  Non-claims:
  - 本 DEC **不**改 runtime、**不**改协议、**不**改 `src/**`、**不**改 `src/roadshow/**` / `src/websocket/**` / `src/orchestrator/**` / `src/affect/**` / `src/memory/**` / `src/contracts/**` / `src/routing/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**`、**不**改 WebSocket protocol、**不**改 `ClientMessage` / `ServerMessage` 联合、**不**改 `src/websocket/protocol.ts`、**不**改 `src/types.ts` / `src/providers/interfaces.ts`、**不**改 envelope event 列表、**不**改 Unity-facing contract、**不**改 `debug_snapshot` payload schema、**不**新增任何 ServerMessage 类型。
    Does NOT modify runtime, the protocol, `src/**`, the WebSocket protocol, the `ClientMessage` / `ServerMessage` unions, the envelope event list, the Unity-facing contract, the `debug_snapshot` payload schema, or any ServerMessage type.
  - 本 DEC **不**修改 `RoadshowSignal` schema、**不**修改 DEC-062 锁定的 9 项字段 + Zod validator + FORBIDDEN_RAW_KEYS 闭集；**不**修改 HTTP ingest endpoints；**不**修改 DEC-063 锁定的 `/api/dev/roadshow/signal` / `/latest` / `/history` 行为；**不**修改 `public/roadshow-simulator.js`（Doc 43 v0.2 §7.A 锁定）；**不**修改 simulator scenario 行为、`applyScenario` / `resetToBaseline` / `getRecentSignals` / `getCurrentSignal` / `getActiveScenario` 契约。
    Does NOT modify the `RoadshowSignal` schema or DEC-062 invariants; does NOT modify HTTP ingest endpoints or DEC-063 invariants; does NOT modify `public/roadshow-simulator.js`; does NOT modify simulator scenario behavior or its public contract.
  - 本 DEC **不**接真实摄像头 / 真实麦克风 / WebRTC / `getUserMedia` / `navigator.mediaDevices` / `MediaStream` / `MediaRecorder` / `RTCPeerConnection` / `MediaDevices` / `.enumerateDevices(` / 真实 Apple capture / Apple bridge 进程；**不**接真实 face recognition / gaze tracking / 生物识别；face-card 视觉只是符号化几何投影；**不**接真实情绪分类器 / VAD / MoE / TTS / ASR / classifier；**不**写盘 / **不**发起 outbound 网络请求 / **不**进入 telemetry / **不**进入 training data；**不**使用 `<canvas>` / `getContext` / `requestAnimationFrame` / 外部图表库；**不**引入 `<script src=...>` / `<link rel="stylesheet" href=...>` 外部资源。
    Does NOT connect any real camera / microphone / WebRTC / sensor / face recognition / gaze tracking / biometric / classifier / VAD / MoE / TTS / ASR / vendor; the face-card visual is a symbolic geometric projection only; writes no disk, performs no outbound network request, emits no telemetry, contributes no training data, uses no `<canvas>` / `getContext` / `requestAnimationFrame` / external chart library; introduces no `<script src="…">` / `<link rel="stylesheet" href="…">` external resource.
  - 本 DEC **不**改既有 9 项 stat-grid span 的 textContent 写路径（DEC-065 已 locked），**不**改既有 4 项 avatar runtime stat span 的 textContent 写路径，**不**改 `strategyPane` / `freezePane` / `eventLog` / `audioCard` / `turnAudio` / `injectText` 的既有行为；新视觉层只在它们写完之后 additively 调用 `__joiDebugConsole__.*` 渲染 face-card / insight-cards / pipeline / runtime-flow trace / raw JSON viewer。
    Does NOT alter the existing textContent write path for the 9 Roadshow stat-grid spans (DEC-065 locked) or the 4 avatar runtime stat spans, nor the existing behavior of `strategyPane` / `freezePane` / `eventLog` / `audioCard` / `turnAudio` / `injectText`; the new visual layer only adds `__joiDebugConsole__.*` calls AFTER they finish writing.
  - 本 DEC **不**预授权任何后续 wiring 扩展（真实 Apple capture、`apple_bridge` 进程实施、`safetyStateHint × interactionState` 派生、`/api/dev/feature-flags`、`JOI_ROADSHOW_INGEST_TRUST_REMOTE`、远程 / 非 localhost Origin 接受、classifier / VAD / MoE / training data、TML wiring、consent wiring、emergency kill / pause、Powered-by / 品牌副标签、`#modeSelect` segmented control、触屏 / iPad 优化、Doc 44 治理 memo 等）；任何此类变动必须发布新 DEC。
    Pre-authorises no subsequent wiring (real Apple capture, `apple_bridge` process, `safetyStateHint × interactionState`, `/api/dev/feature-flags`, `JOI_ROADSHOW_INGEST_TRUST_REMOTE`, remote / non-localhost Origin, classifier / VAD / MoE / training data, TML wiring, consent wiring, emergency kill / pause, Powered-by / brand sub-label, `#modeSelect` segmented control, touchscreen / iPad optimisation, a Doc 44 governance memo, etc.); any such change requires a new DEC.
  - 本 DEC **不**修改 `tests/roadshow/**`、**不**修改 `tests/affect/**` / `tests/memory/**` / `tests/orchestrator/**`、**不**修改 `Docs/**` / `Docs/DOC_MANIFEST.json` / `Docs/Manus_Reports/**` / `package.json` / `CHANGELOG.md` / `scripts/**` / `.env` / `artifacts/` / `logs/` / `.cursor/rules/*.mdc` / Walla WEM untracked file。
    Does NOT modify any `tests/roadshow/**` / `tests/affect/**` / `tests/memory/**` / `tests/orchestrator/**` test, `Docs/**` / `Docs/DOC_MANIFEST.json` / `Docs/Manus_Reports/**` / `package.json` / `CHANGELOG.md` / `scripts/**` / `.env` / `artifacts/` / `logs/` / `.cursor/rules/*.mdc` / the Walla WEM untracked file.
- Frozen-path impact：
  Frozen-path impact:
  - 本 DEC **不**触动 `FROZEN_PATTERNS` 中任一文件 / 目录；`src/**` 全部 byte-equivalent；`public/debug.html` / `tests/ui/**` / `DECISION_LOG.md` 不在 `FROZEN_PATTERNS`；不需要 `JOI_FROZEN_EXCEPTION`；不需要新增 `scripts/gate/frozen-exceptions/**` 文件；不扩张 DEC-061 / DEC-063 specified-consumer 例外集。
    Touches no `FROZEN_PATTERNS` file or directory; all of `src/**` is byte-equivalent; `public/debug.html` / `tests/ui/**` / `DECISION_LOG.md` are not in `FROZEN_PATTERNS`; no `JOI_FROZEN_EXCEPTION` is needed; no new file under `scripts/gate/frozen-exceptions/**` is required; the DEC-061 / DEC-063 specified-consumer exception sets are not widened.
- References：
  References:
  - Doc 43 v0.2（Roadshow Multimodal Signal Contract and Debug Simulator Design Memo）—— DEC-062 / DEC-063 设计 memo；DEC-066 与它零耦合（不改 schema / 不改 endpoint），仅复用既有 RoadshowSignal 读端。
    Doc 43 v0.2 — DEC-062 / DEC-063 design memo; DEC-066 is decoupled from it (no schema change, no endpoint change) and only reuses the existing RoadshowSignal read path.
  - DEC-062（commit `0248cd2`）+ DEC-062 follow-up（commit `6d531da`）—— Roadshow signal contract + simulator + debug panel；DEC-066 保留全部 24 项 Roadshow ID byte-equivalent。
    DEC-062 (commit `0248cd2`) + DEC-062 follow-up (commit `6d531da`); DEC-066 preserves all 24 Roadshow IDs byte-equivalent.
  - DEC-063（commit `5c1572a`）—— Roadshow HTTP ingest bridge；DEC-066 不发起任何新 fetch、不修改 `apple_bridge` 500 ms 轮询、不修改 `setIngestStatus` / `setScenarioControlsDisabled` 行为。
    DEC-063 (commit `5c1572a`); DEC-066 issues no new fetch, does not alter the `apple_bridge` 500 ms polling, and does not alter `setIngestStatus` / `setScenarioControlsDisabled` behavior.
  - DEC-064（commit `cf6697e`）—— Debug Console Visual IA Shell；DEC-066 复用 C4-B 全部视觉基元与 IA 锚点（`#missionControlHeader` / `#runtimeFlow` / `#liveState` / `#avatarRuntime` / `#strategySnapshot` / `#developerTools` / `#artifactExplorerSection` / `#rawDebugJson` byte-equivalent）；C4-B 留位的 `renderPipelineFlow` / `observeRuntimeFlow` / `renderRawDebugJson` 在本 DEC 从 no-op 落地为真实实现。
    DEC-064 (commit `cf6697e`); DEC-066 reuses all C4-B visual primitives and IA anchors byte-equivalent; the C4-B-reserved `renderPipelineFlow` / `observeRuntimeFlow` / `renderRawDebugJson` are upgraded here from no-op stubs to functional renderers.
  - DEC-065（commit `bead523`）—— Roadshow Visual Signal Board and Source UX Polish；DEC-066 复用 C4-C 全部 Roadshow board ID / 视觉基元 / scenario grouping / sparkline / `.insight-card` 基元定义 byte-equivalent；本 DEC 仅在 `#strategySnapshot` 内新增 3 张 `.insight-card` 实例，不重复定义基元 CSS。
    DEC-065 (commit `bead523`); DEC-066 reuses all C4-C Roadshow board IDs / visual primitives / scenario grouping / sparkline / `.insight-card` primitive definitions byte-equivalent; this DEC only adds 3 `.insight-card` instances inside `#strategySnapshot` and does NOT redefine the primitive CSS.
- Lifecycle：
  - Owner 在本会话明确授权 `Work Package C4-D — Runtime Flow + Face Card + Raw Debug JSON wiring` implementation；OQ-O1..OQ-O16（C4-A planning session 锁定）继续约束本片决策（5-node 主视觉是 Listen→Understand→Decide→Speak→Remember；只画 abstract 几何，不画真实人脸；Ingest Health card 始终可见；Replay & Artifact 默认 collapsed；Developer Tools 默认 open；不加品牌副标签 / emergency 控件 / 触屏优化；不写 Doc 44；untracked 三件不动）。
    The owner explicitly authorised `Work Package C4-D — Runtime Flow + Face Card + Raw Debug JSON wiring` implementation in this session; OQ-O1..OQ-O16 (locked during the C4-A planning session) continue to constrain this slice (Listen→Understand→Decide→Speak→Remember 5-node main visual; abstract geometric only, no real face; Ingest Health card always visible; Replay & Artifact default-collapsed; Developer Tools default-open; no brand sub-label / emergency controls / touchscreen optimisation; no Doc 44; the three untracked files stay untouched).
  - 本 DEC 由 owner `Work Package C4-D — Runtime Flow + Face Card + Raw Debug JSON wiring` 阶段授权，commit message：`feat(ui): wire runtime flow face card and raw debug json (DEC-066)`，由 `bash scripts/joi-after-action-gate.sh commit` 内部 push（无需 `JOI_FROZEN_EXCEPTION`，因为 `public/debug.html` / `tests/ui/**` / `DECISION_LOG.md` 均不在 `FROZEN_PATTERNS`），无手动 git add / commit / push / amend / force。
    Authorised by the owner's `Work Package C4-D — Runtime Flow + Face Card + Raw Debug JSON wiring` stage with the message `feat(ui): wire runtime flow face card and raw debug json (DEC-066)`; the push is performed inside `bash scripts/joi-after-action-gate.sh commit` (no `JOI_FROZEN_EXCEPTION` required because `public/debug.html` / `tests/ui/**` / `DECISION_LOG.md` are not in `FROZEN_PATTERNS`), with no manual git add / commit / push / amend / force.
  - 本 DEC 的 baseline 父提交是 `bead523`（`feat(ui): upgrade Roadshow signal board visual presentation (DEC-065)`，DEC-065 implementation commit）；前置链路：Doc 43 v0.1 `ef62682` → Doc 43 manifest `741bc45` → DEC-062 `0248cd2` → DEC-062 follow-up UI `6d531da` → Doc 43 v0.2 治理修订 `ad67b32` → DEC-063 `5c1572a` → DEC-064 `cf6697e` → DEC-065 `bead523` → DEC-066 implementation 本 commit。本 DEC 闭合 C4-A 视觉重构 plan 的第一轮（C4-B 外壳 → C4-C Roadshow board → C4-D runtime flow / face / raw JSON wiring）。
    Baseline parent commit is `bead523` (`feat(ui): upgrade Roadshow signal board visual presentation (DEC-065)`, DEC-065 implementation commit); prerequisite chain: Doc 43 v0.1 `ef62682` → Doc 43 manifest `741bc45` → DEC-062 `0248cd2` → DEC-062 follow-up UI `6d531da` → Doc 43 v0.2 amendment `ad67b32` → DEC-063 `5c1572a` → DEC-064 `cf6697e` → DEC-065 `bead523` → DEC-066 implementation in this commit. This DEC closes the first round of the C4-A visual redesign plan (C4-B shell → C4-C Roadshow board → C4-D runtime flow / face / raw JSON wiring).
  - 本 DEC 不预授权任何后续视觉 / 行为升级：Doc 39 §15 14 项 readiness gate、Apple capture、camera wiring、real classifier、`#modeSelect` segmented control、emergency 控件、品牌副标签、触屏 / iPad 优化、Doc 44 治理 memo 均不在本片授权范围内；任何此类工作必须发布新 DEC。
    Pre-authorises no subsequent visual / behavioural upgrade; any future work on Doc 39 §15 readiness gates, Apple capture, camera wiring, real classifiers, `#modeSelect` segmented control, emergency controls, brand sub-label, touchscreen / iPad optimisation, or a Doc 44 governance memo requires a new DEC.

## DEC-070 — Presence Console language tokens and Joi State Narrative (C4-E1)

- 决策：在 DEC-064 / DEC-065 / DEC-066 视觉骨骼之上，给 `public/debug.html` 引入 **HIMO/JOI Presence Console 语言层第一片**：(a) 新增 5 个 Layer 6.E1 muted variant CSS token（`--brand-muted` / `--ok-muted` / `--warn-muted` / `--risk-muted` / `--info-muted`），都是既有色相的 alpha 降饱和派生，不引入新色相、不修改 LAYER 1-5 既有 token；(b) 在 `window.__joiDebugConsole__` surface 上新增 closed-set 文案表 `copy`（7 个 namespace：`duplexState` / `userTurnState` / `speechPlaybackState` / `safetyFallbackState` / `roadshow` / `memory` / `default`，14 条 owner-locked 文案，每条 `{en, zh}` 双语，未命中即 fallback 到 `default` 或保持上一次值）；(c) 新增 first-fold **Joi State Narrative** banner（`#joiStateNarrative` + `#joiStateNarrativeEn` + `#joiStateNarrativeZh` + `.joi-presence-dot` 呼吸圆点 + `prefers-reduced-motion` 兜底 + `role="status"` / `aria-live="polite"`），位置在 `#missionControlHeader` 内 `<h1>` 之后、`<p class="subtitle">` 之前；(d) 派生函数 `renderJoiStateNarrative(snapshot, roadshowLatest)` 按 owner-locked 12 步短路优先级（hard_stop → boundary_safe → fragile → user speaking → playback playing / Joi speaking → cooldown → anxious / high voice → long silence + low energy → absent → seeking_closeness → listening → default `Joi is here.`），仅写 `#joiStateNarrativeEn` / `#joiStateNarrativeZh` 两个 textContent；snapshot + Roadshow latest 在闭包 cache 内独立维护，任一来源更新都触发重新派生；(e) `updateState(snapshotMessage)` 两个分支（events 非空 + events 为空早返回）末尾各 additively 追加 `c4dConsole.renderJoiStateNarrative(snapshotMessage, null)`，`wireRoadshowPanel.render(signal)` 末尾 additively 追加 `window.__joiDebugConsole__.renderJoiStateNarrative(null, signal)`；(f) Mission Control 原 `<p>` 介绍段保留全文（含 "实时调试统一状态对象" / "Artifact Explorer" / 双语 `<strong>` 标记），仅添加 `class="mission-intro-muted"` 视觉降权（12 px / `--meta` 灰度 / 行高 1.55），不裹 `<details>` 也不删字节；(g) `#rawDebugJson` summary 文案从 "DEC-066 / C4-D wired · 默认折叠 · 仅前端展示 / no persistence / no network" 更新为 "Developer view only · raw debug_snapshot · not persisted, not transmitted, not used by Joi."；(h) `#artifactExplorerSection` summary 文案从 "默认折叠 · click to expand" 更新为 "Offline replay · developer trace · click to expand"；(i) `window.__joiDebugConsole__` 版本号 `"C4-D"` → `"C4-E1"`，同时保留 DEC-064 / DEC-065 / DEC-066 全部 12 个既有暴露键（`renderPipelineFlow` / `observeRuntimeFlow` / `renderFaceCard` / `renderInsightCards` / `renderRawDebugJson` / `renderSourceBadge` / `renderIngestHealth` / `renderRoadshowSignalCards` / `renderRoadshowSparkline` / `setSourceBadgeMode` / `setIngestHealth` byte-equivalent）。Owner C4-E plan §1-§7 决策与 C4-E1 implementation prompt 锁定的 OQ-E1..E8 默认值（4 片拆解；英主中副；narrative 进 first-fold；只读现有字段不调 LLM；Memory Stance / safety overlay / E4 timeline 延后；暂不写 Doc 45）在本片中按 byte-equivalent 实施。
  Decision: on top of the DEC-064 / DEC-065 / DEC-066 visual skeleton, the HIMO/JOI Presence Console language layer's first slice is added to `public/debug.html`: (a) five Layer 6.E1 muted variant CSS tokens (`--brand-muted` / `--ok-muted` / `--warn-muted` / `--risk-muted` / `--info-muted`), all alpha-reduced derivatives of existing hues, with no new hue and no change to LAYER 1-5 tokens; (b) a closed-set copy table `copy` added to the `window.__joiDebugConsole__` surface (seven namespaces — `duplexState` / `userTurnState` / `speechPlaybackState` / `safetyFallbackState` / `roadshow` / `memory` / `default` — with 14 owner-locked bilingual `{en, zh}` entries; unmatched keys fall back to `default` or to the previously-cached value); (c) a first-fold Joi State Narrative banner (`#joiStateNarrative` + `#joiStateNarrativeEn` + `#joiStateNarrativeZh` + `.joi-presence-dot` breathing dot + `prefers-reduced-motion` safety net + `role="status"` / `aria-live="polite"`), positioned inside `#missionControlHeader` after `<h1>` and before `<p class="subtitle">`; (d) a `renderJoiStateNarrative(snapshot, roadshowLatest)` derivation function with the owner-locked twelve-step short-circuit priority (hard_stop → boundary_safe → fragile → user speaking → playback playing / Joi speaking → cooldown → anxious / high voice → long silence + low energy → absent → seeking_closeness → listening → default "Joi is here."), writing only `#joiStateNarrativeEn` / `#joiStateNarrativeZh` textContent; snapshot and Roadshow latest are independently cached inside the closure so updates from either side trigger a re-derive; (e) `updateState(snapshotMessage)` tails (normal branch and empty-events early-return branch) each gain one additive `c4dConsole.renderJoiStateNarrative(snapshotMessage, null)` call, and `wireRoadshowPanel.render(signal)` tail gains one additive `window.__joiDebugConsole__.renderJoiStateNarrative(null, signal)` call; (f) the original mission control intro `<p>` keeps every byte ("实时调试统一状态对象" / "Artifact Explorer" / the bilingual `<strong>` markup) and is only visually de-emphasised via `class="mission-intro-muted"` (12 px / `--meta` grey / 1.55 line-height), without wrapping `<details>` or deleting any text; (g) the `#rawDebugJson` summary copy is refreshed to "Developer view only · raw debug_snapshot · not persisted, not transmitted, not used by Joi."; (h) the `#artifactExplorerSection` summary copy is refreshed to "Offline replay · developer trace · click to expand"; (i) the `window.__joiDebugConsole__` version is bumped from `"C4-D"` to `"C4-E1"` while every DEC-064 / DEC-065 / DEC-066 exposed key remains byte-equivalent. Owner C4-E plan §1-§7 decisions and the C4-E1 prompt-locked OQ-E1..E8 defaults (four-slice split; English主 / Chinese副; narrative in first-fold; read-only derive with no LLM; Memory Stance / safety overlay / E4 timeline deferred; no Doc 45 yet) are implemented byte-equivalent.
- 范围与文件清单：
  Scope and file inventory:
  - 修改 `public/debug.html`（5 个 Layer 6.E1 muted variant token；`.joi-state-narrative` / `.joi-presence-dot` / `.joi-narrative-en` / `.joi-narrative-zh` / `.mission-intro-muted` 5 块 CSS；`@keyframes joi-presence-breath` + `prefers-reduced-motion` 兜底；`#joiStateNarrative` 视觉 DOM；`window.__joiDebugConsole__.copy` 14 条 closed-set 文案；`lookupCopy` / `deriveJoiNarrative` / `renderJoiStateNarrative` 3 个函数；`updateState()` + `wireRoadshowPanel.render()` 3 处 additive hook；Mission Control 介绍段 + Raw JSON / Artifact Explorer summary 文案微调；版本号 sentinel 从 `"C4-D"` 升到 `"C4-E1"`）。
    Modifies `public/debug.html` (five Layer 6.E1 muted variant tokens; five CSS blocks for `.joi-state-narrative` / `.joi-presence-dot` / `.joi-narrative-en` / `.joi-narrative-zh` / `.mission-intro-muted`; `@keyframes joi-presence-breath` plus `prefers-reduced-motion` safety net; `#joiStateNarrative` visual DOM; 14 closed-set entries in `window.__joiDebugConsole__.copy`; three new functions `lookupCopy` / `deriveJoiNarrative` / `renderJoiStateNarrative`; three additive hooks inside `updateState()` and `wireRoadshowPanel.render()`; mission intro and Raw JSON / Artifact Explorer summary copy refresh; version sentinel bumped from `"C4-D"` to `"C4-E1"`).
  - 修改 `tests/ui/debugConsoleLayout.test.ts`（升级 C4-D → C4-E1 版本 sentinel；新增 ~59 条 C4-E1 断言，分 6 个 `describe` 块：copy lookup 7 namespace 全覆盖 + 22 条文案字面量；narrative DOM 锚点位置（在 `#missionControlHeader` 内 `<h1>` 之后）+ `aria-live="polite"` + `role="status"` + `prefers-reduced-motion`；`renderJoiStateNarrative` / `deriveJoiNarrative` 派生纯净度（只读 snapshot + Roadshow 字段，无 `fetch(` / `ws.send(` / `localStorage.setItem(` / `await ` / LLM token）；12 步优先级字面顺序断言；`updateState()` 两个分支各发 1 次 narrative hook + `wireRoadshowPanel.render(signal)` 发 1 次；既有 DEC-064 / DEC-065 / DEC-066 hook 全部仍在；Mission Control 介绍段保留 + `.mission-intro-muted` 出现；Raw JSON / Artifact Explorer 新文案出现；5 个 muted variant token 出现；anti-smuggling 全套仍在（locked title/h1/subtitle、`JOI_ROADSHOW_PANEL_ENABLED` gate、不出现 `roadshow_signal_v1` / `"roadshow_signal"` / `ws.send(...roadshow)` / `/api/dev/feature-flags` / camera / mic / WebRTC / MediaStream / external CDN / 新 endpoint））。测试总数 269 → 328。
    Modifies `tests/ui/debugConsoleLayout.test.ts` (version sentinel C4-D → C4-E1; ~59 new C4-E1 assertions across six `describe` blocks covering copy lookup namespaces + literals, narrative DOM anchoring + accessibility attrs, derive function purity, twelve-step priority literal ordering, additive hook presence on both snapshot and Roadshow sides, retained C4-D hooks, mission intro muting + summary copy refresh, muted variant token declaration, and the full anti-smuggling invariant suite; test count grows from 269 to 328).
  - 追加本 DEC-070 条目到 `DECISION_LOG.md`。
    Appends this DEC-070 entry to `DECISION_LOG.md`.
- 非主张（non-claims）：
  Non-claims:
  - 本 DEC **不**改 runtime、**不**改协议、**不**改 `src/**`、**不**改 WebSocket protocol、**不**改 `ClientMessage` / `ServerMessage` 联合、**不**改 `src/websocket/protocol.ts`、**不**改 envelope event 列表、**不**改 Unity-facing contract、**不**改 `debug_snapshot` payload schema、**不**新增任何 ServerMessage 类型。
    Does NOT modify runtime, the protocol, `src/**`, the WebSocket protocol, the `ClientMessage` / `ServerMessage` unions, the envelope event list, the Unity-facing contract, the `debug_snapshot` payload schema, or any ServerMessage type.
  - 本 DEC **不**修改 `RoadshowSignal` schema、**不**修改 DEC-062 锁定的 9 项字段 + Zod validator + FORBIDDEN_RAW_KEYS 闭集；**不**修改 HTTP ingest endpoints；**不**修改 DEC-063 锁定的 `/api/dev/roadshow/signal` / `/latest` / `/history` 行为；**不**修改 `public/roadshow-simulator.js`。
    Does NOT modify the `RoadshowSignal` schema, DEC-062 invariants, HTTP ingest endpoints, DEC-063 invariants, or `public/roadshow-simulator.js`.
  - 本 DEC **不**调用 LLM、**不**接 vendor、**不**接任何生成式 provider 接口、**不**引入 API key、**不**引入 `/v1/chat/completions` / `api.openai.com` / `api.anthropic.com` 路径 / `gpt-` / `claude-` 型号字面 / `Bearer sk-` / `x-api-key:` / `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` env；copy lookup 是 closed-set 字面表，整张表在 build 期固定，不在运行时拉取。
    Does NOT call any LLM, vendor, or generative provider endpoint; introduces no API key, no `/v1/chat/completions` / `api.openai.com` / `api.anthropic.com` path, no `gpt-` / `claude-` model literal, no `Bearer sk-` / `x-api-key:` header, no `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` env; the copy lookup is a closed-set literal table fixed at build time and never fetched at runtime.
  - 本 DEC **不**接真实摄像头 / 真实麦克风 / WebRTC / `getUserMedia` / `navigator.mediaDevices` / `MediaStream` / `MediaRecorder` / `RTCPeerConnection` / `MediaDevices` / `.enumerateDevices(` / 真实 Apple capture / Apple bridge 进程；**不**接真实 face recognition / gaze tracking / 生物识别；**不**写盘 / **不**发起 outbound 网络请求 / **不**进入 telemetry / **不**进入 training data；**不**使用 `<canvas>` / `getContext` / `requestAnimationFrame` / 外部图表库；**不**引入 `<script src=...>` / `<link rel="stylesheet" href=...>` 外部资源；**不**引入任何外部 UI 库（shadcn / MUI / Ant Design / Tabler / Tailwind / Radix / Headless UI / DaisyUI / 等）；**不**修改 `package.json` / `package-lock.json` / 任一依赖项。
    Does NOT connect any real camera / microphone / WebRTC / sensor / face recognition / gaze tracking / biometric / classifier; writes no disk, performs no outbound network request, emits no telemetry, contributes no training data; uses no `<canvas>` / `getContext` / `requestAnimationFrame` / external chart library; introduces no `<script src="…">` / `<link rel="stylesheet" href="…">` external resource; introduces no external UI library (shadcn / MUI / Ant Design / Tabler / Tailwind / Radix / Headless UI / DaisyUI / etc.); does NOT modify `package.json` / `package-lock.json` / any dependency.
  - 本 DEC **不**改既有 9 项 Roadshow stat-grid span / 9 张 signal-card / 5-node pipeline / face-card SVG / 3 张 insight-card / Raw Debug JSON viewer / Event Log / Artifact Explorer / KPI / Replay 的内部 DOM 或 textContent 写路径；narrative 仅写新增的 `#joiStateNarrativeEn` / `#joiStateNarrativeZh` 两个 textContent；既有 DEC-064 / DEC-065 / DEC-066 全部 hook 仍在原位 byte-equivalent。
    Does NOT alter the internal DOM or textContent write path of the existing 9 Roadshow stat-grid spans, 9 signal-cards, 5-node pipeline, face-card SVG, 3 insight-cards, Raw Debug JSON viewer, Event Log, Artifact Explorer, KPI, or Replay sections; the narrative only writes the two newly-introduced textContents (`#joiStateNarrativeEn` / `#joiStateNarrativeZh`); every existing DEC-064 / DEC-065 / DEC-066 hook stays in place byte-equivalent.
  - 本 DEC **不**预授权任何后续 slice（C4-E2 / C4-E3 / C4-E4 各自需要独立 DEC-071 / DEC-072 / DEC-073 授权）；任何把 Memory Stance / Roadshow felt label / signal-card 子行 / Face Card presence 副行 / safety overlay muted / Emotional Continuity Timeline 落地的工作，必须由 owner 单独发布新 DEC。
    Pre-authorises no subsequent slice (C4-E2 / C4-E3 / C4-E4 each require their own DEC-071 / DEC-072 / DEC-073 authorisation); any work landing Memory Stance, Roadshow felt labels, signal-card subrows, Face Card presence副行, safety overlay muting, or the Emotional Continuity Timeline requires a new DEC.
  - 本 DEC **不**修改 `tests/roadshow/**`、**不**修改 `tests/affect/**` / `tests/memory/**` / `tests/orchestrator/**`、**不**修改 `Docs/**` / `Docs/DOC_MANIFEST.json` / `Docs/Manus_Reports/**` / `package.json` / `CHANGELOG.md` / `scripts/**` / `.env` / `artifacts/` / `logs/` / `.cursor/rules/*.mdc` / Walla WEM untracked file。
    Does NOT modify any `tests/roadshow/**` / `tests/affect/**` / `tests/memory/**` / `tests/orchestrator/**` test, `Docs/**` / `Docs/DOC_MANIFEST.json` / `Docs/Manus_Reports/**` / `package.json` / `CHANGELOG.md` / `scripts/**` / `.env` / `artifacts/` / `logs/` / `.cursor/rules/*.mdc` / the Walla WEM untracked file.
  - 本 DEC **不**主张 production readiness、**不**主张合规 / 隐私 / GDPR / PIPL 适配；narrative 文案仅是符号化 UX 投影，**不**反映任何 user-specific affective state、**不**是任何 user-facing 心理评估、**不**是 Walla WEM 的实施、**不**取代 Doc 39 §15 14 项 readiness gate。
    Pre-authorises no production / compliance / privacy / GDPR / PIPL claim; the narrative copy is a symbolic UX projection only, reflects no user-specific affective state, is not a user-facing psychological assessment, is not a Walla WEM implementation, and does NOT replace any of Doc 39 §15's fourteen readiness gates.
- Frozen-path impact：
  Frozen-path impact:
  - 本 DEC **不**触动 `FROZEN_PATTERNS` 中任一文件 / 目录；`src/**` 全部 byte-equivalent；`public/debug.html` / `tests/ui/**` / `DECISION_LOG.md` 不在 `FROZEN_PATTERNS`；不需要 `JOI_FROZEN_EXCEPTION`；不需要新增 `scripts/gate/frozen-exceptions/**` 文件；不扩张 DEC-061 / DEC-063 specified-consumer 例外集。
    Touches no `FROZEN_PATTERNS` file or directory; all of `src/**` is byte-equivalent; `public/debug.html` / `tests/ui/**` / `DECISION_LOG.md` are not in `FROZEN_PATTERNS`; no `JOI_FROZEN_EXCEPTION` is needed; no new file under `scripts/gate/frozen-exceptions/**` is required; the DEC-061 / DEC-063 specified-consumer exception sets are not widened.
- References：
  References:
  - C4-E plan（本会话 owner 已批准的 Presence Console Design Language Plan，未单独成文）— DEC-070 是 C4-E1 implementation；§1-§7 设计原则 / 信息层级 / 文案系统 / 视觉情绪 / Joi State Narrative 短路规则在本片中全部按 byte-equivalent 实施。
    C4-E plan (owner-approved in this session; not a standalone document) — DEC-070 is the C4-E1 implementation; the §1-§7 design philosophy, information hierarchy, copy system, visual mood, and Joi State Narrative short-circuit rules are all implemented byte-equivalent in this slice.
  - DEC-062 (`0248cd2`) + DEC-062 follow-up (`6d531da`) — Roadshow signal contract + simulator + debug panel；DEC-070 保留全部 24 项 Roadshow ID + localStorage gate + scenario 5+1 按钮 + reset 行为 byte-equivalent。
    DEC-062 (`0248cd2`) + DEC-062 follow-up (`6d531da`); DEC-070 preserves all 24 Roadshow IDs, the localStorage gate, the five + reset scenario buttons, and reset behaviour byte-equivalent.
  - DEC-063 (`5c1572a`) — Roadshow HTTP ingest bridge；DEC-070 不发起任何新 fetch、不修改 `apple_bridge` 500 ms 轮询、不修改 `setIngestStatus` / `setScenarioControlsDisabled` 行为；narrative 仅从既有 Roadshow signal 对象派生 felt-state 字段。
    DEC-063 (`5c1572a`); DEC-070 issues no new fetch, does not alter the `apple_bridge` 500 ms polling, and does not alter `setIngestStatus` / `setScenarioControlsDisabled` behaviour; the narrative derives felt-state fields purely from the existing Roadshow signal object.
  - DEC-064 (`cf6697e`) — Debug Console Visual IA Shell；DEC-070 复用 C4-B 全部视觉基元与 IA 锚点 byte-equivalent；narrative DOM 仅在 `#missionControlHeader` 内 `<h1>` 之后 / `<p class="subtitle">` 之前插入，不影响其它 IA 锚点位置；`window.__joiDebugConsole__` 版本号 `"C4-D"` → `"C4-E1"`，所有 C4-B / C4-C / C4-D 暴露键仍可用。
    DEC-064 (`cf6697e`); DEC-070 reuses every C4-B visual primitive and IA anchor byte-equivalent; the narrative DOM is inserted only between `<h1>` and `<p class="subtitle">` inside `#missionControlHeader`, no other IA anchor moves; the `window.__joiDebugConsole__` version is bumped from `"C4-D"` to `"C4-E1"` and every C4-B / C4-C / C4-D exposed key remains available.
  - DEC-065 (`bead523`) — Roadshow Visual Signal Board；DEC-070 复用 C4-C 全部 Roadshow board ID / signal-card 写路径 / scenario grouping / sparkline / `.insight-card` 基元定义 byte-equivalent；narrative 仅在 `wireRoadshowPanel.render(signal)` 末尾发起 1 次 read-only 派生调用，不改 C4-C 已发 4 次 hook。
    DEC-065 (`bead523`); DEC-070 reuses all C4-C Roadshow board IDs, signal-card write paths, scenario grouping, sparkline, and `.insight-card` primitive definitions byte-equivalent; the narrative only adds one additional read-only derive call at the tail of `wireRoadshowPanel.render(signal)`; the four existing C4-C hooks remain.
  - DEC-066 (`48f527d`) — Runtime Flow + Face Card + Raw Debug JSON wiring；DEC-070 复用 C4-D 全部 5 个 functional renderer byte-equivalent；narrative 与 5 个既有 renderer 并列追加进 `updateState()` 两个分支与 `wireRoadshowPanel.render()`，不动既有调用顺序与参数。
    DEC-066 (`48f527d`); DEC-070 reuses all five C4-D functional renderers byte-equivalent; the narrative is appended alongside the five existing renderers in both `updateState()` branches and in `wireRoadshowPanel.render()`, with no change to their call order or arguments.
  - Doc 44 (`286a060`) — Roadshow Demo Runbook & Apple Bridge Preflight Checklist；DEC-070 不修改 Doc 44；narrative 文案与 Doc 44 §6 五个 scenario 的字段值闭包对齐（fragile / anxious / long_silence / absent / seeking_closeness 文案均有对应 SCENARIO_PRESETS 触发路径），便于明天 MacBook apple_bridge 烟雾测试时直观对照视觉效果。
    Doc 44 (`286a060`); DEC-070 does not modify Doc 44; the narrative copy aligns with the field values of Doc 44 §6's five scenarios (fragile / anxious / long_silence / absent / seeking_closeness each have a corresponding SCENARIO_PRESETS trigger path), making tomorrow's MacBook apple_bridge smoke test visually traceable.
- Lifecycle：
  - Owner 在本会话明确授权 `Work Package C4-E1 — Presence language tokens + Joi State Narrative` implementation，并在 prompt 中锁定 OQ-E1..E8 默认值（4 片拆解、英主中副、narrative 进 first-fold、only-read existing snapshot/RoadshowLatest、Memory Stance / safety overlay 在本片不做、C4-E4 暂不做、暂不写 Doc 45）；OQ-E1..OQ-E8 继续约束 C4-E2 / C4-E3 / C4-E4 后续 slice。
    The owner explicitly authorised `Work Package C4-E1 — Presence language tokens + Joi State Narrative` implementation in this session and locked OQ-E1..E8 defaults in the prompt (four-slice split; English主 / Chinese副; narrative in first-fold; read-only derive over existing snapshot / Roadshow latest; Memory Stance and safety overlay deferred to a later slice; C4-E4 deferred; no Doc 45 yet); OQ-E1..OQ-E8 continue to constrain C4-E2 / C4-E3 / C4-E4 subsequent slices.
  - 本 DEC 由 owner `Work Package C4-E1` 阶段授权，commit message：`feat(ui): add Presence Console language layer and Joi state narrative (DEC-070)`，由 `bash scripts/joi-after-action-gate.sh commit` 内部 push（无需 `JOI_FROZEN_EXCEPTION`，因为 `public/debug.html` / `tests/ui/**` / `DECISION_LOG.md` 均不在 `FROZEN_PATTERNS`），无手动 git add / commit / push / amend / force。
    Authorised by the owner's `Work Package C4-E1` stage with the message `feat(ui): add Presence Console language layer and Joi state narrative (DEC-070)`; the push is performed inside `bash scripts/joi-after-action-gate.sh commit` (no `JOI_FROZEN_EXCEPTION` required because `public/debug.html` / `tests/ui/**` / `DECISION_LOG.md` are not in `FROZEN_PATTERNS`), with no manual git add / commit / push / amend / force.
  - 本 DEC 的 baseline 父提交是 `286a060`（`docs(runbook): add roadshow demo and apple bridge preflight guide`，Doc 44 land commit）；前置链路：Doc 43 v0.1 `ef62682` → Doc 43 manifest `741bc45` → DEC-062 `0248cd2` → DEC-062 follow-up UI `6d531da` → Doc 43 v0.2 治理修订 `ad67b32` → DEC-063 `5c1572a` → DEC-064 `cf6697e` → DEC-065 `bead523` → DEC-066 `48f527d` → scrollbar polish `7e2e3fd` → Doc 44 `286a060` → DEC-070 implementation 本 commit。本 DEC 开启 C4-E（Presence Console Design Language）四片中的第一片。
    The baseline parent commit is `286a060` (`docs(runbook): add roadshow demo and apple bridge preflight guide`, the Doc 44 land commit); prerequisite chain: Doc 43 v0.1 `ef62682` → Doc 43 manifest `741bc45` → DEC-062 `0248cd2` → DEC-062 follow-up UI `6d531da` → Doc 43 v0.2 amendment `ad67b32` → DEC-063 `5c1572a` → DEC-064 `cf6697e` → DEC-065 `bead523` → DEC-066 `48f527d` → scrollbar polish `7e2e3fd` → Doc 44 `286a060` → DEC-070 implementation in this commit. This DEC opens the first of four slices in C4-E (Presence Console Design Language).
  - 本 DEC 不预授权 C4-E2（Roadshow & Runtime Flow presence polish）/ C4-E3（Strategy / Memory / Safety / Face Card humanisation）/ C4-E4（Emotional Continuity Timeline）任何实施；任何把这些 slice 落地的工作必须由 owner 独立发布新 DEC-071 / DEC-072 / DEC-073。
    Pre-authorises no C4-E2 (Roadshow & Runtime Flow presence polish), C4-E3 (Strategy / Memory / Safety / Face Card humanisation), or C4-E4 (Emotional Continuity Timeline) implementation; landing any of those slices requires a new DEC-071 / DEC-072 / DEC-073 issued separately by the owner.

## DEC-071 — Presence Visual Emphasis Pass (C4-E2)

- 决策：owner 在 DEC-070 上线后反馈"DEC-070 视觉效果不明显，仍像工程面板"。C4-E2 在 DEC-064 hero 外壳 + DEC-070 narrative 文本 / 派生 / DOM 锚之上，叠加**视觉权重重分配**，让 Debug Console 第一屏一眼读作 HIMO/JOI Presence Console 而非工程 dashboard。策略：**纯 CSS + 仅追加 class + 既有 ID byte-equivalent**。九项变化：(a) `#missionControlHeader` 增 `.presence-hero` class，引入 warm amber aurora 双层 radial gradient 背景、`@keyframes presence-aurora` 16 s 动画 + `prefers-reduced-motion` 兜底、内阴影高光带 + 60 px amber glow 外阴影、`var(--presence-hero-border)` 暖色边框；(b) `<h1>` 标签与文字完全 byte-equivalent，绝不加 class（保留 DEC-062 `tests/roadshow/roadshowBoundary.test.ts` 锁定的 `<h1>HIMO Core Runtime / JOI Roadshow Debug Console</h1>` 字面 sentinel），kicker 视觉走后代选择器 `.presence-hero h1`：11 px / `letter-spacing: 0.22em` / uppercase eyebrow / `--brand` 色 / opacity 0.85，让视觉中心让给 narrative；(c) `#joiStateNarrative` 增 `.presence-narrative` 修饰：英文主句 18 px → 32 px / `font-weight: 500` / `var(--brand-hi)` 色 + 暖色 text-shadow 18 px glow；中文副句 13 px → 14 px / opacity 0.85；presence dot 9 px → 14 px + 4 px halo ring + 22 px warm glow；narrative 卡片 padding 12×14 → 22×26、border-left 2 px → 4 px、`box-shadow: 0 0 0 1px + 0 0 40px` amber glow、`linear-gradient(135deg)` 暖色背景；`max-width: 760px` 媒体查询下 en 降到 24 px、hero padding 收缩；(d) `#runtimeFlow` 增 `.runtime-flow-enhanced` class：节点 min-width 110 px → 130 px / padding 12×14 → 16×14 / `transition: 220ms`；`.active` 节点叠 `linear-gradient(160deg)` 暖色背景 + `box-shadow` 三层（1 px brand border / 28 px presence-glow-warm halo / 16 px inset amber）+ `transform: translateY(-2px) scale(1.04)`；`.idle` 节点 `opacity: 0.42` + `filter: saturate(0.55)`、hover 恢复到 0.85；箭头加暖色 18 px opacity 0.55；(e) `#roadshowBoard` 增 `.perception-board` class，`::before` 注入 `"Perception · 感知面板"` 11 px / `letter-spacing: 0.22em` / uppercase / `--brand` 色 / opacity 0.78 eyebrow，让 9 张 signal-card 读作"感知面板"而非"字段表"；(f) `#developerTools` / `#rawDebugJson` / `#artifactExplorerSection` 三个 section 各增 `.developer-zone` class，整体 opacity 降到 `--developer-dim` (0.78)，`:hover` / `:focus-within` 恢复 1.0；(g) 在 `#strategySnapshot` 与 `#developerTools` 之间插入 1 个 `<div class="developer-zone-divider" aria-hidden="true">Developer zone below · 开发者视图</div>`，双 dashed 边线 + 10 px / `letter-spacing: 0.28em` / uppercase / `--meta` 色 / `::before` 与 `::after` 装饰点，划清 presence 层 vs developer 层；(h) Mission intro 段从 `<p class="mission-intro-muted">` 升为 `<details class="mission-intro-muted"><summary>Developer notes · 开发者说明</summary><p>原文</p></details>` 默认 collapsed，原文 / `<strong>` / 双语 byte-equivalent；`<summary>` 自定义 `▸/▾` 三角 + uppercase eyebrow 样式；(i) `window.__joiDebugConsole__.version` 从 `"C4-E1"` → `"C4-E2"`；其它 13 个暴露键（`copy` / `renderJoiStateNarrative` / DEC-066 五 renderer / DEC-065 四 renderer / DEC-064 两 alias）全部 byte-equivalent。新增 5 个 Layer 6.E2 token：`--presence-glow-warm` / `--presence-glow-soft` / `--presence-aurora-tint` / `--presence-hero-border` / `--developer-dim`。Owner C4-E2 prompt 锁定的 7 项变化要求（hero card 放大 / runtime flow 节点增强 / mission header 重排 / Roadshow board 强化 / developer 区降权 / 保留全部 ID 与行为 / tests 覆盖）在本片中按 byte-equivalent 实施。
  Decision: after DEC-070 landed the owner reported that the narrative copy and derivation were in place but the first fold still read as an engineering dashboard. C4-E2 layers a **visual weight redistribution** on top of the DEC-064 hero shell and DEC-070 narrative / derive / DOM anchor so the Debug Console reads unambiguously as the HIMO/JOI Presence Console on first glance — not as an engineering control panel. Strategy: **pure CSS + class-additive only + every existing ID byte-equivalent**. Nine changes: (a) `#missionControlHeader` gains the `.presence-hero` class, introducing a warm-amber dual-radial-gradient aurora background, the 16-second `@keyframes presence-aurora` animation with a `prefers-reduced-motion` safety net, an inset highlight band, a 60 px amber outer glow, and a `var(--presence-hero-border)` warm border; (b) the `<h1>` tag and text stay byte-equivalent and carry no class (preserving the DEC-062 `tests/roadshow/roadshowBoundary.test.ts` sentinel `<h1>HIMO Core Runtime / JOI Roadshow Debug Console</h1>` byte-equivalent); kicker styling is applied via the descendant selector `.presence-hero h1` — 11 px / `letter-spacing: 0.22em` / uppercase / `--brand` colour / opacity 0.85 — so the h1 reads as an eyebrow label and the visual centre passes to the narrative; (c) `#joiStateNarrative` gains the `.presence-narrative` modifier: the English主 line scales 18 px → 32 px with `font-weight: 500`, `var(--brand-hi)` colour, and an 18 px warm text-shadow; the Chinese副 line bumps 13 px → 14 px at opacity 0.85; the presence dot grows 9 px → 14 px with a 4 px halo ring and a 22 px warm glow; the narrative card padding grows 12×14 → 22×26, the border-left thickens 2 → 4 px, a `box-shadow: 0 0 0 1px + 0 0 40px` amber glow is layered, and a `linear-gradient(135deg)` warm background lights the card; at `max-width: 760px` the en line drops to 24 px and the hero padding shrinks; (d) `#runtimeFlow` gains the `.runtime-flow-enhanced` class: node min-width 110 px → 130 px, padding 12×14 → 16×14, `transition: 220ms`; `.active` nodes layer a `linear-gradient(160deg)` warm background, a three-layer box-shadow (1 px brand border + 28 px presence-glow-warm halo + 16 px inset amber) and `transform: translateY(-2px) scale(1.04)`; `.idle` nodes drop to `opacity: 0.42` and `filter: saturate(0.55)`, recovering to 0.85 on hover; arrows turn amber 18 px at opacity 0.55; (e) `#roadshowBoard` gains the `.perception-board` class, and a `::before` injects a `"Perception · 感知面板"` 11 px / `letter-spacing: 0.22em` / uppercase / `--brand` / opacity 0.78 eyebrow so the nine signal-cards read as a "perception board" rather than a field table; (f) `#developerTools` / `#rawDebugJson` / `#artifactExplorerSection` each gain the `.developer-zone` class, dropping opacity to `--developer-dim` (0.78) and recovering to 1.0 on hover or focus-within; (g) between `#strategySnapshot` and `#developerTools` a single `<div class="developer-zone-divider" aria-hidden="true">Developer zone below · 开发者视图</div>` is inserted, with double-dashed borders, 10 px / `letter-spacing: 0.28em` / uppercase / `--meta` text, and `::before` / `::after` decorative dots, so the presence layer and the developer-only layer are unambiguously separated; (h) the mission intro paragraph is upgraded from `<p class="mission-intro-muted">` to `<details class="mission-intro-muted"><summary>Developer notes · 开发者说明</summary><p>original text</p></details>`, collapsed by default; the original copy / `<strong>` markup / bilingual byte sequence is preserved; the `<summary>` carries a custom `▸/▾` triangle and uppercase eyebrow styling; (i) `window.__joiDebugConsole__.version` ticks from `"C4-E1"` → `"C4-E2"` while the other 13 exposed keys (`copy` / `renderJoiStateNarrative` / the five DEC-066 renderers / the four DEC-065 renderers / the two DEC-064 aliases) stay byte-equivalent. Five Layer 6.E2 tokens are introduced: `--presence-glow-warm` / `--presence-glow-soft` / `--presence-aurora-tint` / `--presence-hero-border` / `--developer-dim`. The seven owner-specified C4-E2 prompt requirements (hero card scale-up, runtime flow node emphasis, mission header reflow, Roadshow board reinforcement, developer area demotion, full ID & behaviour preservation, and test coverage) are implemented byte-equivalent.
- 范围与文件清单：
  Scope and file inventory:
  - 修改 `public/debug.html`：(a) 在 `:root` 追加 5 个 Layer 6.E2 token；(b) 追加 DEC-071 C4-E2 注释块 + 5 节 CSS（`.presence-hero` + aurora + `.presence-hero h1` kicker 后代选择器 / `.presence-narrative` hero / `.runtime-flow-enhanced` halos / `.perception-board` eyebrow / `.developer-zone` + `.developer-zone-divider`）；(c) `<section id="missionControlHeader" class="mission-control hero">` → `... class="mission-control hero presence-hero">`；(d) `<h1>...</h1>` 字节完全保留，**不**加 class（kicker 视觉走 `.presence-hero h1` 后代选择器，让 DEC-062 `tests/roadshow/roadshowBoundary.test.ts` 锁定的 sentinel 仍 byte-equivalent）；(e) `<div id="joiStateNarrative" class="joi-state-narrative" ...>` → `... class="joi-state-narrative presence-narrative" ...`；(f) `<p class="mission-intro-muted">原文</p>` → `<details class="mission-intro-muted"><summary>Developer notes · 开发者说明</summary><p>原文</p></details>`；(g) `<section id="runtimeFlow" class="runtime-flow card">` → `... class="runtime-flow runtime-flow-enhanced card">`；(h) `<section id="roadshowBoard" class="roadshow-board">` → `... class="roadshow-board perception-board">`；(i) `<section id="developerTools" class="developer-tools card">` → `... class="developer-tools card developer-zone">`，对 `#artifactExplorerSection` / `#rawDebugJson` 同款 append；(j) 在 `#strategySnapshot` 关闭 `</section>` 之后插入 1 行 `.developer-zone-divider` div；(k) `window.__joiDebugConsole__` 版本号 `"C4-E1"` → `"C4-E2"`。
    Modifies `public/debug.html`: (a) five Layer 6.E2 tokens appended to `:root`; (b) a DEC-071 C4-E2 commentary block plus five CSS sections (`.presence-hero` + aurora + the `.presence-hero h1` kicker descendant selector / `.presence-narrative` hero / `.runtime-flow-enhanced` halos / `.perception-board` eyebrow / `.developer-zone` + `.developer-zone-divider`) are appended; (c) `<section id="missionControlHeader" class="mission-control hero">` becomes `... class="mission-control hero presence-hero">`; (d) the `<h1>...</h1>` tag and text stay byte-equivalent and carry no class (kicker styling is applied via the `.presence-hero h1` descendant selector so the DEC-062 `tests/roadshow/roadshowBoundary.test.ts` sentinel remains byte-equivalent); (e) `<div id="joiStateNarrative" class="joi-state-narrative" ...>` becomes `... class="joi-state-narrative presence-narrative" ...`; (f) `<p class="mission-intro-muted">original text</p>` becomes `<details class="mission-intro-muted"><summary>Developer notes · 开发者说明</summary><p>original text</p></details>`; (g) `<section id="runtimeFlow" class="runtime-flow card">` becomes `... class="runtime-flow runtime-flow-enhanced card">`; (h) `<section id="roadshowBoard" class="roadshow-board">` becomes `... class="roadshow-board perception-board">`; (i) `<section id="developerTools" class="developer-tools card">` becomes `... class="developer-tools card developer-zone">`, with the same `developer-zone` append on `#artifactExplorerSection` and `#rawDebugJson`; (j) a single `.developer-zone-divider` `<div>` line is inserted right after `#strategySnapshot`'s closing `</section>`; (k) the `window.__joiDebugConsole__` version sentinel ticks `"C4-E1"` → `"C4-E2"`.
  - 修改 `tests/ui/debugConsoleLayout.test.ts`：升级 C4-E1 → C4-E2 版本 sentinel；DEC-062 / DEC-063 sentinel 的 h1 字面 `<h1>HIMO Core Runtime / JOI Roadshow Debug Console</h1>` byte-equivalent 保留（kicker 走 `.presence-hero h1` 后代选择器，不在 h1 上加 class）；新增 ~27 条 C4-E2 断言（含一条反向 `<h1\s+class=` 永不匹配），分 5 个 `describe` 块：Presence Hero shell（6 项：presence-hero CSS rule set、5 个 Layer 6.E2 token、`.presence-hero` 应用在 `#missionControlHeader`、h1 字节 byte-equivalent + 永不含 `class=` + `.presence-hero h1` 后代选择器规则集存在（11 px / 0.22em / uppercase）、`.presence-narrative` 应用在 `#joiStateNarrative`、`<details class="mission-intro-muted">` 折叠 intro 段并保留原文与 `<strong>` 字面）；Runtime Flow enhanced（3 项：`.runtime-flow-enhanced` CSS rule set、应用在 `#runtimeFlow`、active 节点 box-shadow + transform / idle 节点 opacity 0.42）；Roadshow Perception Board eyebrow（3 项：`.perception-board` CSS rule set、应用在 `#roadshowBoard`、eyebrow 文字来自 `::before content` 而非新增 DOM 文本）；Developer Zone divider + dimming（5 项：CSS rule set、唯一 `.developer-zone-divider` div、`.developer-zone` 应用到 3 个 section、divider DOM 顺序在 `#strategySnapshot` 与 `#developerTools` 之间、`--developer-dim` 变量驱动 opacity）；non-behavioural slice invariants（6 项：13 个 `window.__joiDebugConsole__` 暴露键全部 byte-equivalent、12 个 IA 锚点 ID byte-equivalent、locked title / subtitle / h1 textContent 仍在、无新 fetch endpoint / 无新 `ws.send` roadshow、无新 camera / mic / WebRTC API token、无新 LLM / vendor / API-key token、无外部 CDN）。测试总数 328 → 355。
    Modifies `tests/ui/debugConsoleLayout.test.ts`: version sentinel C4-E1 → C4-E2; the DEC-062 / DEC-063 h1 sentinel `<h1>HIMO Core Runtime / JOI Roadshow Debug Console</h1>` stays byte-equivalent (kicker is wired via the `.presence-hero h1` descendant selector, and the h1 carries no class); ~27 new C4-E2 assertions (including a reverse-assertion that `<h1\s+class=` must never match) across five `describe` blocks: Presence Hero shell (6: presence-hero CSS rule set; the five Layer 6.E2 tokens; `.presence-hero` applied to `#missionControlHeader`; the h1 stays byte-equivalent with no `class=` attribute and the `.presence-hero h1` descendant selector rule set exists (11 px / 0.22em / uppercase); `.presence-narrative` applied to `#joiStateNarrative`; the `<details class="mission-intro-muted">` collapse preserves the original text and `<strong>` markup); Runtime Flow enhanced (3: `.runtime-flow-enhanced` CSS rule set; applied to `#runtimeFlow`; active nodes carry a warm box-shadow plus transform while idle nodes hit opacity 0.42); Roadshow Perception Board eyebrow (3: `.perception-board` CSS rule set; applied to `#roadshowBoard`; the eyebrow text comes from `::before content` rather than from new DOM text); Developer Zone divider + dimming (5: CSS rule set; exactly one `.developer-zone-divider` `<div>`; `.developer-zone` applied to all three developer-only sections; divider DOM order strictly between `#strategySnapshot` and `#developerTools`; `--developer-dim` variable drives opacity); non-behavioural slice invariants (6: all 13 `window.__joiDebugConsole__` exposed keys byte-equivalent; the 12 IA-anchor IDs byte-equivalent; locked title / subtitle / h1 textContent still present; no new fetch endpoint and no new `ws.send` roadshow literal; no new camera / mic / WebRTC API token; no new LLM / vendor / API-key token; no external CDN). Test count grows from 328 to 355.
  - 追加本 DEC-071 条目到 `DECISION_LOG.md`。
    Appends this DEC-071 entry to `DECISION_LOG.md`.
- 非主张（non-claims）：
  Non-claims:
  - 本 DEC **不**改 runtime、**不**改协议、**不**改 `src/**`、**不**改 WebSocket protocol、**不**改 `ClientMessage` / `ServerMessage` 联合、**不**改 envelope event 列表、**不**改 Unity-facing contract、**不**改 `debug_snapshot` payload schema、**不**新增任何 ServerMessage 类型。
    Does NOT modify runtime, the protocol, `src/**`, the WebSocket protocol, the `ClientMessage` / `ServerMessage` unions, the envelope event list, the Unity-facing contract, the `debug_snapshot` payload schema, or any ServerMessage type.
  - 本 DEC **不**修改 `RoadshowSignal` schema、**不**修改 DEC-062 锁定的 9 项字段 / Zod validator / `FORBIDDEN_RAW_KEYS` 闭集、**不**修改 HTTP ingest endpoints、**不**修改 DEC-063 锁定的 `/api/dev/roadshow/signal` / `/latest` / `/history` 行为、**不**修改 `public/roadshow-simulator.js`。
    Does NOT modify the `RoadshowSignal` schema, DEC-062 invariants, HTTP ingest endpoints, DEC-063 invariants, or `public/roadshow-simulator.js`.
  - 本 DEC **不**新增任何 fetch endpoint、**不**新增任何 `ws.send` 调用、**不**新增任何 `localStorage` 写入、**不**新增任何 `requestAnimationFrame` / `setInterval` 计时器、**不**新增任何 `<canvas>` / `getContext` 调用、**不**新增任何 `import "..."`；C4-E2 是**纯 CSS 视觉权重重分配**，唯一 JS 改动是 `window.__joiDebugConsole__.version` 从 `"C4-E1"` → `"C4-E2"`。
    Adds NO new fetch endpoint, NO new `ws.send` call, NO new `localStorage` write, NO new `requestAnimationFrame` / `setInterval` timer, NO new `<canvas>` / `getContext` call, NO new `import "..."`; C4-E2 is a **pure CSS visual weight redistribution**, and the sole JS change is the `window.__joiDebugConsole__.version` tick from `"C4-E1"` to `"C4-E2"`.
  - 本 DEC **不**调用 LLM、**不**接 vendor、**不**引入 API key、**不**引入 `/v1/chat/completions` / `api.openai.com` / `api.anthropic.com` 路径、**不**引入 `gpt-` / `claude-` 型号字面、**不**引入 `Bearer sk-` / `x-api-key:` / `OPENAI_API_KEY` / `ANTHROPIC_API_KEY`；DEC-070 closed-set copy lookup 在本片中 byte-equivalent。
    Does NOT call any LLM, vendor, or generative provider endpoint; introduces no API key, no `/v1/chat/completions` / `api.openai.com` / `api.anthropic.com` path, no `gpt-` / `claude-` model literal, no `Bearer sk-` / `x-api-key:` header, no `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` env; the DEC-070 closed-set copy lookup is byte-equivalent in this slice.
  - 本 DEC **不**接真实摄像头 / 真实麦克风 / WebRTC / `getUserMedia` / `navigator.mediaDevices` / `MediaStream` / `MediaRecorder` / `RTCPeerConnection` / `.enumerateDevices(`；**不**接真实 Apple capture / Apple bridge 进程；**不**接 face recognition / gaze tracking / 生物识别 / 真实 classifier；**不**写盘 / **不**发起 outbound 网络请求 / **不**进入 telemetry / **不**进入 training data；**不**使用 `<canvas>` / `getContext` / `requestAnimationFrame` / 外部图表库；**不**引入 `<script src=...>` / `<link rel="stylesheet" href=...>` 外部资源；**不**引入任何外部 UI 库（shadcn / MUI / Ant Design / Tabler / Tailwind / Radix / Headless UI / DaisyUI / 等）；**不**修改 `package.json` / `package-lock.json` / 任一依赖项。
    Does NOT connect any real camera / microphone / WebRTC / sensor / face recognition / gaze tracking / biometric / classifier; performs no disk write, no outbound network request, no telemetry, no training-data contribution; uses no `<canvas>` / `getContext` / `requestAnimationFrame` / external chart library; introduces no `<script src="…">` / `<link rel="stylesheet" href="…">` external resource; introduces no external UI library (shadcn / MUI / Ant Design / Tabler / Tailwind / Radix / Headless UI / DaisyUI / etc.); does NOT modify `package.json` / `package-lock.json` / any dependency.
  - 本 DEC **不** rename / **不**删除任何既有 ID；12 个 DEC-064 IA 锚 ID (`missionControlHeader` / `joiStateNarrative` / `joiStateNarrativeEn` / `joiStateNarrativeZh` / `liveState` / `runtimeFlow` / `roadshowBoard` / `avatarRuntime` / `strategySnapshot` / `developerTools` / `artifactExplorerSection` / `rawDebugJson`) 全部 byte-equivalent；DEC-066 五 renderer / DEC-065 四 renderer / DEC-064 两 alias 全部仍在原位；DEC-070 closed-set copy lookup 与 `renderJoiStateNarrative` 全部 byte-equivalent；narrative 仍只写 `#joiStateNarrativeEn` / `#joiStateNarrativeZh` 两个 textContent，无新 DOM 写路径。
    Does NOT rename or delete any existing ID; the twelve DEC-064 IA anchors (`missionControlHeader` / `joiStateNarrative` / `joiStateNarrativeEn` / `joiStateNarrativeZh` / `liveState` / `runtimeFlow` / `roadshowBoard` / `avatarRuntime` / `strategySnapshot` / `developerTools` / `artifactExplorerSection` / `rawDebugJson`) are byte-equivalent; the five DEC-066 renderers, four DEC-065 renderers, and two DEC-064 aliases remain in place; the DEC-070 closed-set copy lookup and `renderJoiStateNarrative` are byte-equivalent; the narrative still writes only the `#joiStateNarrativeEn` / `#joiStateNarrativeZh` textContents, and no new DOM write path is introduced.
  - 本 DEC **不**预授权任何后续 slice（C4-E3 Strategy / Memory / Safety / Face Card humanisation 与 C4-E4 Emotional Continuity Timeline 各自需要独立 DEC-072 / DEC-073 授权）；任何把这些 slice 落地的工作必须由 owner 单独发布新 DEC。
    Pre-authorises no subsequent slice (C4-E3 Strategy / Memory / Safety / Face Card humanisation and C4-E4 Emotional Continuity Timeline each require their own DEC-072 / DEC-073 authorisation); landing any of those slices requires a new DEC issued separately by the owner.
  - 本 DEC **不**修改 `tests/roadshow/**` / `tests/affect/**` / `tests/memory/**` / `tests/orchestrator/**`、**不**修改 `Docs/**` / `Docs/DOC_MANIFEST.json` / `Docs/Manus_Reports/**` / `package.json` / `CHANGELOG.md` / `scripts/**` / `.env` / `artifacts/` / `logs/` / `.cursor/rules/*.mdc` / Walla WEM untracked file / `Docs/Untitled*.base` untracked files。
    Does NOT modify any `tests/roadshow/**` / `tests/affect/**` / `tests/memory/**` / `tests/orchestrator/**` test, `Docs/**` / `Docs/DOC_MANIFEST.json` / `Docs/Manus_Reports/**` / `package.json` / `CHANGELOG.md` / `scripts/**` / `.env` / `artifacts/` / `logs/` / `.cursor/rules/*.mdc` / the Walla WEM untracked file / the `Docs/Untitled*.base` untracked files.
  - 本 DEC **不**主张 production readiness、**不**主张 user-facing UX 落地、**不**主张合规 / 隐私 / GDPR / PIPL 适配；visual weight redistribution 仅是符号化 presence 投影，**不**反映任何 user-specific affective state、**不**是任何 user-facing 心理评估、**不**是 Walla WEM 的实施、**不**取代 Doc 39 §15 14 项 readiness gate。
    Pre-authorises no production / user-facing UX / compliance / privacy / GDPR / PIPL claim; the visual weight redistribution is a symbolic presence projection only, reflects no user-specific affective state, is not a user-facing psychological assessment, is not a Walla WEM implementation, and does NOT replace any of Doc 39 §15's fourteen readiness gates.
- Frozen-path impact：
  Frozen-path impact:
  - 本 DEC **不**触动 `FROZEN_PATTERNS` 中任一文件 / 目录；`src/**` 全部 byte-equivalent；`public/debug.html` / `tests/ui/**` / `DECISION_LOG.md` 不在 `FROZEN_PATTERNS`；不需要 `JOI_FROZEN_EXCEPTION`；不需要新增 `scripts/gate/frozen-exceptions/**` 文件；不扩张 DEC-061 / DEC-063 specified-consumer 例外集。
    Touches no `FROZEN_PATTERNS` file or directory; all of `src/**` is byte-equivalent; `public/debug.html` / `tests/ui/**` / `DECISION_LOG.md` are not in `FROZEN_PATTERNS`; no `JOI_FROZEN_EXCEPTION` is needed; no new file under `scripts/gate/frozen-exceptions/**` is required; the DEC-061 / DEC-063 specified-consumer exception sets are not widened.
- References：
  References:
  - DEC-070 (`1f4e40b`) — Presence Console language tokens + Joi State Narrative；C4-E2 直接构建在 DEC-070 narrative DOM 之上，narrative 文案 / 派生函数 / closed-set copy lookup / 12 步优先级 / additive hooks 全部 byte-equivalent；只追加视觉权重。
    DEC-070 (`1f4e40b`); C4-E2 builds directly on top of the DEC-070 narrative DOM, leaving the narrative copy, the derive function, the closed-set copy lookup, the twelve-step priority, and the additive hooks byte-equivalent — visual weight is the only thing layered on top.
  - DEC-066 (`48f527d`) — Runtime Flow + Face Card + Raw Debug JSON wiring；C4-E2 复用 5-node pipeline DOM 与 `data-state` 控制路径 byte-equivalent；只通过 `.runtime-flow-enhanced` 加 CSS 选择器，不改 JS 写路径。
    DEC-066 (`48f527d`); C4-E2 reuses the 5-node pipeline DOM and the `data-state` control path byte-equivalent; only `.runtime-flow-enhanced` adds new CSS selectors, the JS write path is unchanged.
  - DEC-065 (`bead523`) — Roadshow Visual Signal Board；C4-E2 复用 9 张 signal-card / scenario grouping / sparkline / `.insight-card` 基元定义 byte-equivalent；只在 `#roadshowBoard` 顶部叠 `.perception-board::before` eyebrow，不改 board 内部 DOM。
    DEC-065 (`bead523`); C4-E2 reuses the nine signal-cards, scenario grouping, sparkline, and `.insight-card` primitive definitions byte-equivalent; only `.perception-board::before` adds an eyebrow at the top of `#roadshowBoard`, with no change to the board's internal DOM.
  - DEC-064 (`cf6697e`) — Debug Console Visual IA Shell；C4-E2 复用全部 12 个 IA 锚点 ID 与 hero / card / collapsible 视觉基元 byte-equivalent；`.presence-hero` 与 `.developer-zone` 与既有 `.hero` / `.card` 共存（class 追加）。
    DEC-064 (`cf6697e`); C4-E2 reuses all twelve IA anchor IDs and the hero / card / collapsible visual primitives byte-equivalent; `.presence-hero` and `.developer-zone` coexist with the pre-existing `.hero` / `.card` via class append.
  - DEC-063 (`5c1572a`) — Roadshow HTTP ingest bridge；DEC-071 不发起任何新 fetch、不修改 `apple_bridge` 500 ms 轮询、不修改 `setIngestStatus` / `setScenarioControlsDisabled` 行为。
    DEC-063 (`5c1572a`); DEC-071 issues no new fetch, does not alter the `apple_bridge` 500 ms polling, and does not alter `setIngestStatus` / `setScenarioControlsDisabled` behaviour.
  - DEC-062 (`0248cd2`) + DEC-062 follow-up (`6d531da`) — Roadshow signal contract + simulator + debug panel；DEC-071 保留全部 24 项 Roadshow ID + `JOI_ROADSHOW_PANEL_ENABLED` localStorage gate + scenario 5+1 按钮 + reset 行为 byte-equivalent。
    DEC-062 (`0248cd2`) + DEC-062 follow-up (`6d531da`); DEC-071 preserves all 24 Roadshow IDs, the `JOI_ROADSHOW_PANEL_ENABLED` localStorage gate, the five + reset scenario buttons, and reset behaviour byte-equivalent.
- Lifecycle：
  - Owner 在本会话明确授权 `进入 C4-E2 / DEC-071 — Presence Visual Emphasis Pass` implementation，并在 prompt 中锁定 7 项视觉变化（hero card 放大 / runtime flow 节点增强 / mission header 重排 / Roadshow board 强化 / developer 区降权 / 保留全部 ID 与行为 / tests 覆盖）；OQ-E1..OQ-E8（DEC-070 lock）继续约束 C4-E3 / C4-E4 后续 slice。
    The owner explicitly authorised `进入 C4-E2 / DEC-071 — Presence Visual Emphasis Pass` implementation in this session and locked seven visual changes in the prompt (hero card scale-up, runtime flow node emphasis, mission header reflow, Roadshow board reinforcement, developer area demotion, full ID & behaviour preservation, test coverage); OQ-E1..OQ-E8 (locked in DEC-070) continue to constrain the C4-E3 / C4-E4 subsequent slices.
  - 本 DEC 由 owner `进入 C4-E2 / DEC-071 — Presence Visual Emphasis Pass` 阶段授权，commit message：`feat(ui): emphasize Presence Console first-fold visuals (DEC-071)`，由 `bash scripts/joi-after-action-gate.sh commit` 内部 push（无需 `JOI_FROZEN_EXCEPTION`，因为 `public/debug.html` / `tests/ui/**` / `DECISION_LOG.md` 均不在 `FROZEN_PATTERNS`），无手动 git add / commit / push / amend / force。
    Authorised by the owner's `进入 C4-E2 / DEC-071 — Presence Visual Emphasis Pass` stage with the message `feat(ui): emphasize Presence Console first-fold visuals (DEC-071)`; the push is performed inside `bash scripts/joi-after-action-gate.sh commit` (no `JOI_FROZEN_EXCEPTION` required because `public/debug.html` / `tests/ui/**` / `DECISION_LOG.md` are not in `FROZEN_PATTERNS`), with no manual git add / commit / push / amend / force.
  - 本 DEC 的 baseline 父提交是 `1f4e40b`（`feat(ui): add Presence Console language layer and Joi state narrative (DEC-070)`，DEC-070 implementation commit）；前置链路：Doc 43 v0.1 `ef62682` → Doc 43 manifest `741bc45` → DEC-062 `0248cd2` → DEC-062 follow-up UI `6d531da` → Doc 43 v0.2 治理修订 `ad67b32` → DEC-063 `5c1572a` → DEC-064 `cf6697e` → DEC-065 `bead523` → DEC-066 `48f527d` → scrollbar polish `7e2e3fd` → Doc 44 `286a060` → DEC-070 `1f4e40b` → DEC-071 implementation 本 commit。本 DEC 是 C4-E（Presence Console Design Language）四片中的第二片。
    The baseline parent commit is `1f4e40b` (`feat(ui): add Presence Console language layer and Joi state narrative (DEC-070)`, the DEC-070 implementation commit); prerequisite chain: Doc 43 v0.1 `ef62682` → Doc 43 manifest `741bc45` → DEC-062 `0248cd2` → DEC-062 follow-up UI `6d531da` → Doc 43 v0.2 amendment `ad67b32` → DEC-063 `5c1572a` → DEC-064 `cf6697e` → DEC-065 `bead523` → DEC-066 `48f527d` → scrollbar polish `7e2e3fd` → Doc 44 `286a060` → DEC-070 `1f4e40b` → DEC-071 implementation in this commit. This DEC is the second of four slices in C4-E (Presence Console Design Language).
  - 本 DEC 不预授权 C4-E3（Strategy / Memory / Safety / Face Card humanisation）/ C4-E4（Emotional Continuity Timeline）任何实施；任何把这些 slice 落地的工作必须由 owner 独立发布新 DEC（注：本 log 后续 DEC-072 已被 owner 分配给 GAP-02-B single-streamSpeak fix；C4-E3 / C4-E4 若开启将使用 DEC-073 / DEC-074 及之后的编号）。
    Pre-authorises no C4-E3 (Strategy / Memory / Safety / Face Card humanisation) or C4-E4 (Emotional Continuity Timeline) implementation; landing any of those slices requires a fresh owner-issued DEC (note: DEC-072 below has been re-allocated by the owner to the GAP-02-B single-streamSpeak fix; C4-E3 / C4-E4, if scheduled, will use DEC-073 / DEC-074 or later).

---

## DEC-072 — Single streamSpeak per turn fix in duplexOrchestrator (GAP-02-B)

- 决策：GAP-02-A（commit `c62f7c5`，新增 `tests/orchestrator/streamSpeakCallCount.test.ts` 共 5 个 case，其中 4 个 pass + 1 个 describe.skip）已用纯测试方式证实 GAP-02 在 `1d43bbb` 基线下 **REPRODUCED**：默认 `MockLLMProvider` 产生 2 段 reply（`"我听到了。"` + `"我听到了。你可以继续说，我会先用短句回应，再跟着你的节奏继续。"`），`duplexOrchestrator.ts:790–871` 的 `streamWithLlm` for-await loop 在每个 LLM chunk 上调用一次 `await responsePipeline.streamSpeak(sessionId, turnId, finalPayload.text, onChunk)`（loop 内 line 843），且第二次的 `text` 是第一次的 cumulative prefix（不是 delta）。这导致 TTS 引擎对前缀重复合成 / 重复计费 / 重复 `tts_chunk` 发送，并把 `turn_finished` 推迟到最后一次（最长）`streamSpeak` 完成之后（`turnFinishedAt` drift 机制）。Case 3 同时观察到 primary-path TTS 在中途抛错时 orchestrator 不 recover，孤儿 promise（`void runAssistantTurn(...)`）以 unhandled rejection 形式逸出 — 本 DEC **不**处理这条路径，仅将其作为 GAP-02-C 的输入。本 DEC 仅授权一项最小修改：在 `src/orchestrator/duplexOrchestrator.ts` 的 `streamWithLlm` 内**把 `await responsePipeline.streamSpeak(...)` 调用从 for-await loop 内 hoist 到 loop 之后**，每个 assistant turn **最多一次** streamSpeak，调用 text 取最后一个 yielded chunk 的 `responsePayload.text`（= cumulative-final assembled text）。Loop 内全部其它 per-chunk side effects（`isActiveTurn` guard / `buildAvatarControlPacket` / `updateTurnArtifacts` / `updateSessionSummary` / `firstTokenSeen` block / `speakingStarted` block / `syncAvatar`）byte-equivalent 留在 loop 内；`onChunk` closure（`markAnchor("tts_first_chunk")` / `markTtsFirstChunk` / `metrics.emit` / `updateSpeechPlaybackState` playing↔ended / `appendAssistantText(finalPayload.text)` / `send tts_chunk` / `syncAvatar`）byte-equivalent 保留。零 chunk 边界（LLM 未 yield）跳过 streamSpeak；post-loop 多加一次 `isActiveTurn` guard 与 pre-fix 的 in-loop guard 等价。
  Decision: GAP-02-A (commit `c62f7c5`, adding the 5-case `tests/orchestrator/streamSpeakCallCount.test.ts` — 4 passing + 1 `describe.skip`) confirmed by pure test that GAP-02 was **REPRODUCED** at the `1d43bbb` baseline: the default `MockLLMProvider` produces a 2-segment reply (`"我听到了。"` + `"我听到了。你可以继续说，我会先用短句回应，再跟着你的节奏继续。"`), and the `streamWithLlm` for-await loop at `duplexOrchestrator.ts:790–871` invokes `await responsePipeline.streamSpeak(sessionId, turnId, finalPayload.text, onChunk)` once per LLM chunk (loop-body line 843), with the second call's `text` being the cumulative prefix of the first (not a delta). The net effect is that the TTS engine re-synthesises / re-bills / re-emits `tts_chunk` for the prefix and that `turn_finished` is gated on the slowest, last, longest `streamSpeak` resolving (the `turnFinishedAt` drift mechanism). Case 3 additionally observed that the orchestrator does not recover from a primary-path mid-turn TTS failure: the orphan promise from `void runAssistantTurn(...)` escapes as an unhandled rejection — this DEC does **not** address that path, leaving it as the input to GAP-02-C. This DEC authorises one minimal change only: inside `streamWithLlm` in `src/orchestrator/duplexOrchestrator.ts`, **hoist the `await responsePipeline.streamSpeak(...)` call out of the for-await loop**, so each assistant turn issues **at most one** `streamSpeak`, fed the last yielded chunk's `responsePayload.text` (= the cumulative-final assembled text). All other per-chunk side effects (`isActiveTurn` guard / `buildAvatarControlPacket` / `updateTurnArtifacts` / `updateSessionSummary` / `firstTokenSeen` block / `speakingStarted` block / `syncAvatar`) remain byte-equivalent inside the loop; the `onChunk` closure (`markAnchor("tts_first_chunk")` / `markTtsFirstChunk` / `metrics.emit` / `updateSpeechPlaybackState` playing↔ended / `appendAssistantText(finalPayload.text)` / `send tts_chunk` / `syncAvatar`) is preserved byte-equivalent. Zero-chunk edge case (LLM yields nothing) short-circuits before streamSpeak; a post-loop `isActiveTurn` guard mirrors the pre-fix in-loop guard.
- 接受的 tradeoff：
  Accepted tradeoff:
  - first TTS chunk（`tts_chunk` envelope）的发送时机从"第一个 LLM chunk 到达后立刻开始"延后到"LLM 流式完成后才开始"。在 production LLM 上这意味着 first audio frame 延迟增加 LLM 端到端流式生成耗时（短回复 0.3–1.5 s 量级；MockLLM 路径下 ~90 ms × N segments）。这是消除前缀重复 TTS 处理的必要代价。
    The first `tts_chunk` envelope is emitted only after the LLM stream completes, rather than the moment the first LLM chunk arrives. On a production LLM this shifts first-audio-frame latency by the end-to-end LLM streaming duration (roughly 0.3–1.5 s for short replies; ~90 ms × N segments on the MockLLM path). This is the necessary cost to eliminate the cumulative-prefix re-submission.
  - `state_changed` 到 `"speaking"`、`speaking_started` 事件、`speech_playback_state="starting"` 仍在 first LLM token 时触发（`speakingStarted` block 仍在 loop 内）— Presence Console / Unity 在 first LLM token 即翻到 speaking 视觉；只有音频帧的发送时机推迟。
    `state_changed` to `"speaking"`, the `speaking_started` event, and `speech_playback_state="starting"` still fire on the first LLM token (the `speakingStarted` block stays inside the loop) — Presence Console / Unity flip to the speaking visual on the first LLM token; only the audio frames are deferred.
- 范围与文件清单：
  Scope and file inventory:
  - 修改 `src/orchestrator/duplexOrchestrator.ts`：在 `streamWithLlm` 内引入 `let finalPayload: ResponsePayload | undefined`，在 for-await loop 内每个 chunk 末尾 `finalPayload = chunk.responsePayload as ResponsePayload`（替代原 loop body 内 `const finalPayload = chunk.responsePayload as ResponsePayload; await this.responsePipeline.streamSpeak(...)` 两行）；loop 结束后插入 `if (!finalPayload) return;` + `if (!this.sessions.isActiveTurn(sessionId, turnId)) return;` 双重 guard，再 issue 一次 `await this.responsePipeline.streamSpeak(sessionId, turnId, tts_finalPayload.text, (ttsChunk, isFinal, timestamp) => { ... })`；`tts_finalPayload` 是从 `finalPayload` narrow 出的 const 别名，避免在 closure 内对可能为 undefined 的外层变量 narrow。closure body byte-equivalent 保留。两条 DEC-072 注释块（loop 前 + post-loop guard 前）说明意图。
    Modifies `src/orchestrator/duplexOrchestrator.ts`: inside `streamWithLlm`, introduce `let finalPayload: ResponsePayload | undefined`; at the end of each for-await iteration write `finalPayload = chunk.responsePayload as ResponsePayload` (replacing the original two loop-body lines `const finalPayload = chunk.responsePayload as ResponsePayload; await this.responsePipeline.streamSpeak(...)`); after the loop exits, insert `if (!finalPayload) return;` + `if (!this.sessions.isActiveTurn(sessionId, turnId)) return;` as a double guard, then issue one `await this.responsePipeline.streamSpeak(sessionId, turnId, tts_finalPayload.text, (ttsChunk, isFinal, timestamp) => { ... })`; `tts_finalPayload` is a narrowed const alias of `finalPayload` so the closure does not need to re-narrow a possibly-undefined outer binding. Closure body stays byte-equivalent. Two DEC-072 commentary blocks (pre-loop + pre-post-loop guard) document intent.
  - 修改 `tests/orchestrator/streamSpeakCallCount.test.ts`：文件头 JSDoc 更新为 GAP-02-A → GAP-02-B 双阶段说明；顶层 describe 标题从 `"GAP-02-A · streamSpeak call-count tracing (1d43bbb baseline)"` 改为 `"GAP-02-A / GAP-02-B · streamSpeak call-count tracing (post-DEC-072)"`；Case 1 标题加 `(post-DEC-072)`，断言从 `expect(spy.calls.length).toBe(2)` + `expect(calls[1].text.startsWith(calls[0].text)).toBe(true)` + `expect(calls[1].text.length).toBeGreaterThan(calls[0].text.length)` 改为 `expect(spy.calls.length).toBe(1)` + `expect(spy.calls[0].text).toBe(EXPECTED_DEFAULT_REPLY)` + `expect(spy.calls[0].chunksEmitted).toBeGreaterThanOrEqual(1)`，并把 per-call 日志前缀从 `[GAP-02-A Case 1]` 改为 `[GAP-02-B Case 1]`；Case 3 标题改为 `(observation, GAP-02-C territory)`，注释块更新指向 GAP-02-C 待处理工作（throw 路径 cleanup），断言 `capturedRejections.length >= 1` 保留以 pin 当前行为；Cases 2 / 4 / 5 byte-equivalent。
    Modifies `tests/orchestrator/streamSpeakCallCount.test.ts`: the file-level JSDoc is updated to describe both the GAP-02-A trace stage and the GAP-02-B fix stage; the top-level describe title changes from `"GAP-02-A · streamSpeak call-count tracing (1d43bbb baseline)"` to `"GAP-02-A / GAP-02-B · streamSpeak call-count tracing (post-DEC-072)"`; Case 1's title gains the `(post-DEC-072)` suffix, and its assertions flip from `expect(spy.calls.length).toBe(2)` + the cumulative-prefix pair to `expect(spy.calls.length).toBe(1)` + `expect(spy.calls[0].text).toBe(EXPECTED_DEFAULT_REPLY)` + `expect(spy.calls[0].chunksEmitted).toBeGreaterThanOrEqual(1)`, and its per-call log prefix becomes `[GAP-02-B Case 1]`; Case 3's title becomes `(observation, GAP-02-C territory)` and its comment block now points at GAP-02-C as the still-open follow-up, with the `capturedRejections.length >= 1` assertion kept to pin current behavior; Cases 2 / 4 / 5 are byte-equivalent.
  - 新建 `scripts/gate/frozen-exceptions/DEC-072_GAP-02_SINGLE_STREAMSPEAK_PER_TURN.txt`：按 DEC-052 / DEC-060 / DEC-061 既有格式（header 注释 + 末尾 allowlist），header 锁定 authorized work（hoist streamSpeak）、tradeoff（first audio frame 延迟）、non-scope（responsePipeline / providers / TTS throw cleanup / protocol / Docs / package.json 全部不动）；allowlist 严格只含两行 `src/orchestrator/duplexOrchestrator.ts` 与 `tests/orchestrator/streamSpeakCallCount.test.ts`，gate verify 据此放行 frozen-path 编辑。
    Adds `scripts/gate/frozen-exceptions/DEC-072_GAP-02_SINGLE_STREAMSPEAK_PER_TURN.txt` in the existing DEC-052 / DEC-060 / DEC-061 format (header commentary + trailing allowlist), the header pinning the authorised work (hoist streamSpeak), the tradeoff (first audio frame delay), and the non-scope (no responsePipeline / providers / TTS throw cleanup / protocol / Docs / package.json change); the allowlist body is exactly two lines (`src/orchestrator/duplexOrchestrator.ts` and `tests/orchestrator/streamSpeakCallCount.test.ts`), and `gate verify` uses it to admit the frozen-path edit.
  - 追加本 DEC-072 条目到 `DECISION_LOG.md`。
    Appends this DEC-072 entry to `DECISION_LOG.md`.
- 非主张（non-claims）：
  Non-claims:
  - 本 DEC **不**修改 `src/orchestrator/responsePipeline.ts`（仍是 `await this.tts.streamSpeak(...)` 的 thin passthrough，没有 provider-level 聚合 / debounce / dedupe 引入）。
    Does NOT modify `src/orchestrator/responsePipeline.ts` (it stays the thin `await this.tts.streamSpeak(...)` passthrough; no provider-level coalescing, debounce, or dedupe is introduced).
  - 本 DEC **不**修改 `src/providers/**`（`MockTTSProvider` / `OpenRouterTtsProbeProvider` / `MockLLMProvider` / `RealLLMProvider` 全部 byte-equivalent；`responsePayload.text` 的 cumulative prefix 形状仍是设计契约）。
    Does NOT modify `src/providers/**` (`MockTTSProvider` / `OpenRouterTtsProbeProvider` / `MockLLMProvider` / `RealLLMProvider` are byte-equivalent; the cumulative-prefix shape of `responsePayload.text` remains the designed contract).
  - 本 DEC **不**修改 `src/providers/interfaces.ts` / `src/types.ts`（permanently frozen，`ProviderSet` 形状不变；`ResponsePayload` shape byte-equivalent）。
    Does NOT modify `src/providers/interfaces.ts` / `src/types.ts` (both permanently frozen; the `ProviderSet` and `ResponsePayload` shapes are byte-equivalent).
  - 本 DEC **不**修改 `src/memory/**` / `src/affect/**` / `src/duplex/**` / `src/routing/**` / `src/emotion/**` / `src/safety/**` / `src/contracts/**` / `src/roadshow/**`。
    Does NOT modify `src/memory/**` / `src/affect/**` / `src/duplex/**` / `src/routing/**` / `src/emotion/**` / `src/safety/**` / `src/contracts/**` / `src/roadshow/**`.
  - 本 DEC **不**修改 `public/**`（Debug Console / Presence Console / Roadshow simulator byte-equivalent）；**不**修改 `Docs/**` / `Docs/DOC_MANIFEST.json`（无 Doc 42 / Doc 43 / Doc 44 修订）。
    Does NOT modify `public/**` (Debug Console / Presence Console / Roadshow simulator are byte-equivalent); does NOT modify `Docs/**` / `Docs/DOC_MANIFEST.json` (no Doc 42 / Doc 43 / Doc 44 amendment).
  - 本 DEC **不**修改 `ServerMessage` / `ClientMessage` 联合、WebSocket envelope、`tts_chunk` payload schema、`turn_finished` payload schema、`state_changed` payload schema、`speech_playback_state` schema、Unity-facing avatar control packet schema、`RoadshowSignal` schema；**不**新增任何 ServerMessage 类型或字段。
    Does NOT modify the `ServerMessage` / `ClientMessage` unions, the WebSocket envelope, the `tts_chunk` payload schema, the `turn_finished` payload schema, the `state_changed` payload schema, the `speech_playback_state` schema, the Unity-facing avatar control packet schema, or the `RoadshowSignal` schema; introduces no new `ServerMessage` type or field.
  - 本 DEC **不**修改 `package.json` / `package-lock.json` / 任一依赖；**不**新增 import path；**不**新增 env var；**不**新增 fetch / WebSocket / localStorage / 磁盘写 / 外部网络请求。
    Does NOT modify `package.json` / `package-lock.json` / any dependency; introduces no new import path, no new env var, no new fetch / WebSocket / localStorage / disk write / outbound network call.
  - 本 DEC **不**处理 GAP-02-A Case 3 观察到的 primary-path mid-turn TTS 抛错路径；`void runAssistantTurn(...)` 仍可能在 `responsePipeline.streamSpeak` reject 时产生 orphan promise。此路径的 cleanup（无 unhandled rejection / 无 orphan active turn / 显式 `speaking_stopped` / 显式 `turn_finished` 失败状态决策）拆到独立的 **GAP-02-C** work package；GAP-02-C 暂登记为 owner-tracked but unscheduled。
    Does NOT address the primary-path mid-turn TTS-throw path observed by GAP-02-A Case 3; `void runAssistantTurn(...)` can still produce an orphan promise when `responsePipeline.streamSpeak` rejects. Cleanup of that path (no unhandled rejection / no orphan active turn / an explicit `speaking_stopped` emission / an explicit `turn_finished` failure-status decision) is split into the independent **GAP-02-C** work package; GAP-02-C is filed as owner-tracked but unscheduled.
  - 本 DEC **不**恢复 Case 4 (mid-turn interrupt) — 仍 `describe.skip`，注释保持指向 race-window 不稳定的原因；DEC-072 narrow 了 streamSpeak 的发射数但不闭合 interrupt race window（loop 内每 LLM chunk 仍 iterate 一次），interrupt 案例的稳定恢复属于 GAP-02-C 或独立的 interrupt-stability work package。
    Does NOT restore Case 4 (mid-turn interrupt) — it stays `describe.skip` with the same race-window comment; DEC-072 narrows the streamSpeak count but does not close the interrupt race window (the for-await loop still iterates once per LLM chunk), so stable restoration of the interrupt case belongs in GAP-02-C or a dedicated interrupt-stability work package.
  - 本 DEC **不**修改 `tests/orchestrator/duplexOrchestrator.test.ts` (frozen 同级 suite byte-equivalent)、`tests/providers/**`、`tests/roadshow/**`、`tests/affect/**`、`tests/memory/**`、`tests/ui/**`；DEC-061 `tests/orchestrator/memoryUseModeLayer1WiringIntegration.test.ts` byte-equivalent 通过 96/96。
    Does NOT modify `tests/orchestrator/duplexOrchestrator.test.ts` (the frozen sibling suite stays byte-equivalent), `tests/providers/**`, `tests/roadshow/**`, `tests/affect/**`, `tests/memory/**`, or `tests/ui/**`; DEC-061's `tests/orchestrator/memoryUseModeLayer1WiringIntegration.test.ts` is byte-equivalent and passes 96/96.
  - 本 DEC **不**主张 production readiness、**不**主张真实 TTS 引擎对接落地、**不**主张消除 turn-end perceived latency 的所有来源（只消除 cumulative-prefix re-submission 这一项；real TTS engine 仍是端到端延迟主因）；**不**取代 Doc 39 readiness gate；**不**预授权任何 streaming TTS delta-aware pipeline 改造。
    Pre-authorises no production-readiness claim, no real-TTS-engine integration claim, and no claim that all sources of perceived turn-end latency are eliminated (this DEC eliminates only the cumulative-prefix re-submission; the real TTS engine remains the dominant end-to-end latency source); does NOT replace Doc 39's readiness gate; pre-authorises no streaming-TTS delta-aware pipeline rework.
- Frozen-path impact：
  Frozen-path impact:
  - `src/orchestrator/duplexOrchestrator.ts` 在 `FROZEN_PATTERNS` 内，本 DEC 通过新增 `scripts/gate/frozen-exceptions/DEC-072_GAP-02_SINGLE_STREAMSPEAK_PER_TURN.txt`（2-file allowlist）取得 `JOI_FROZEN_EXCEPTION` 资格；allowlist 严格只含两文件 `src/orchestrator/duplexOrchestrator.ts` + `tests/orchestrator/streamSpeakCallCount.test.ts`；不扩张 DEC-052 / DEC-060 / DEC-061 既有 exception 集（这些 ledger byte-equivalent，互不重叠）；不修改 `src/orchestrator/responsePipeline.ts`（虽同在 frozen path，但不在本 DEC allowlist 内）。
    `src/orchestrator/duplexOrchestrator.ts` is within `FROZEN_PATTERNS`; this DEC obtains `JOI_FROZEN_EXCEPTION` admission by adding `scripts/gate/frozen-exceptions/DEC-072_GAP-02_SINGLE_STREAMSPEAK_PER_TURN.txt` (a 2-file allowlist) — strictly limited to `src/orchestrator/duplexOrchestrator.ts` and `tests/orchestrator/streamSpeakCallCount.test.ts`; the DEC-052 / DEC-060 / DEC-061 exception sets remain byte-equivalent and non-overlapping with this one; `src/orchestrator/responsePipeline.ts` is NOT modified (also within frozen path, but not in this DEC's allowlist).
- References：
  References:
  - GAP-02-A (`c62f7c5`, `test(orchestrator): trace streamSpeak call count per turn (GAP-02-A)`) — 提供 GAP-02 REPRODUCED 的 5-case 证据；本 DEC fix 后 Case 1 expected 从 2 翻转到 1，其它 4 case (incl. Case 4 `describe.skip`) byte-equivalent。
    GAP-02-A (`c62f7c5`); supplied the 5-case REPRODUCED evidence; this DEC flips Case 1's expected from 2 to 1, leaving the other four cases (including Case 4's `describe.skip`) byte-equivalent.
  - GAP-06 (`1d43bbb`, `fix(tts): integrate stage-direction sanitizer into default streamSpeak path (GAP-06)`) — 上一项 TTS 链路 cleanup；本 DEC 与之独立，sanitizer 仍在 `MockTTSProvider` / `OpenRouterTtsProbeProvider` 内，hoisted streamSpeak 调用路径不绕过 sanitizer。
    GAP-06 (`1d43bbb`); the prior TTS-path cleanup. This DEC is independent of it; the sanitizer still lives inside `MockTTSProvider` / `OpenRouterTtsProbeProvider`, and the hoisted streamSpeak call path does not bypass it.
  - DEC-061 (`tests/orchestrator/memoryUseModeLayer1WiringIntegration.test.ts`) — DEC-072 fix 不改变 Layer 1 helper-snapshot 派生逻辑，DEC-061 sibling suite 96/96 byte-equivalent 通过。
    DEC-061 (`tests/orchestrator/memoryUseModeLayer1WiringIntegration.test.ts`); DEC-072 does not change the Layer 1 helper-snapshot derivation, and the DEC-061 sibling suite passes 96/96 byte-equivalent.
- Lifecycle：
  Lifecycle:
  - Owner 在本会话明确授权 `进入 Work Package GAP-02-B — single streamSpeak per turn implementation`，prompt 中锁定 12 项 owner decision（同意 DEC-072 / 2-file frozen exception allowlist / ledger 新增 / DECISION_LOG.md 追加 / 不动 Docs / 不动 DOC_MANIFEST / TTS throw cleanup 拆 GAP-02-C / GAP-02-C 暂登记为后续待处理 / 接受 first audio frame 延迟 / 保留 speaking state 在 first LLM token / Case 4 仍 skip / Case 3 注释指向 GAP-02-C 不翻转预期）。
    The owner explicitly authorised `进入 Work Package GAP-02-B — single streamSpeak per turn implementation` in this session and locked twelve owner decisions in the prompt (approve DEC-072 / 2-file frozen-exception allowlist / new ledger file / DECISION_LOG.md append / no Docs change / no DOC_MANIFEST change / TTS-throw cleanup deferred to GAP-02-C / GAP-02-C filed as owner-tracked but unscheduled / accept first-audio-frame delay / keep speaking state on first LLM token / Case 4 stays skipped / Case 3 comment points to GAP-02-C without flipping the assertion).
  - 本 DEC 由 owner `进入 Work Package GAP-02-B — single streamSpeak per turn implementation` 阶段授权，commit message：`fix(orchestrator): single streamSpeak per turn (GAP-02-B, DEC-072)`，由 `bash scripts/joi-after-action-gate.sh commit` 内部 push；需要 `JOI_FROZEN_EXCEPTION` 等效（通过新增 ledger 文件取得），无手动 git add / commit / push / amend / force。
    Authorised by the owner's `进入 Work Package GAP-02-B — single streamSpeak per turn implementation` stage with the commit message `fix(orchestrator): single streamSpeak per turn (GAP-02-B, DEC-072)`; the push is performed inside `bash scripts/joi-after-action-gate.sh commit`; requires the `JOI_FROZEN_EXCEPTION`-equivalent admission obtained via the new ledger file; no manual git add / commit / push / amend / force.
  - 本 DEC 的 baseline 父提交是 `c62f7c5`（GAP-02-A 的 test-only trace commit）；前置链路：GAP-06 `1d43bbb` → Manus collaboration policy `6821351` → Apple bridge emitter `f31adc4` → Dashboard design skill `cc185ba` → DEC-071 visual emphasis pass → DEC-070 narrative → ... → GAP-02-A `c62f7c5` → DEC-072 implementation 本 commit。
    The baseline parent commit is `c62f7c5` (the GAP-02-A test-only trace commit); prerequisite chain: GAP-06 `1d43bbb` → Manus collaboration policy `6821351` → Apple bridge emitter `f31adc4` → Dashboard design skill `cc185ba` → DEC-071 → DEC-070 → ... → GAP-02-A `c62f7c5` → DEC-072 implementation in this commit.
  - 本 DEC 不预授权 GAP-02-C 实施；后续若 owner 决定开启 GAP-02-C（TTS throw cleanup），需要单独 DEC 授权 + 单独 frozen-exception ledger（DEC-072 ledger byte-equivalent 保留，GAP-02-C 不复用本 ledger）。
    Pre-authorises no GAP-02-C implementation; if the owner later schedules GAP-02-C (TTS throw cleanup), a fresh DEC and a fresh frozen-exception ledger will be required (the DEC-072 ledger remains byte-equivalent and is not reused by GAP-02-C).

---

## DEC-073 — TTS throw cleanup in duplexOrchestrator failure path (GAP-02-C)

- 决策：GAP-02-B / DEC-072（commit `0b620c7`）已把每个 user turn 的 `responsePipeline.streamSpeak(...)` 调用次数从 N 降为 1，但 GAP-02-A Case 3（仍 pin 在 post-DEC-072 baseline）仍然显示：当 TTS adapter 在唯一一次 `streamSpeak` 上抛错时，orchestrator 的 try/catch 只在 `activeRole !== "primary_dialogue" && !firstTokenSeen` 时尝试 escalation→primary 恢复；primary-dialogue 路径下 `firstTokenSeen === true`（line 833 vs line 866 post-DEC-072 source），catch 进入 `else` 分支 `throw escalationErr`，runAssistantTurn 整个 promise reject，而 line 433 (`injectTextTurn`) 与 line 499 (`handleTurnActions:transcript_final`) 都以 `void this.runAssistantTurn(...)` 启动异步 turn — orphan promise rejection 以 unhandled rejection 形式逸出到 process；同时 line 915-989 happy-path 收尾全部 skip：no `finishTurn` / no `speaking_stopped` / no `turn_finished` envelope / state 卡在 `"speaking"` / `speech_playback_state` 卡在 `"starting"` / syncClock timer 泄漏 / `isActiveTurn(...) === true` 永久。本 DEC 授权一项最小 cleanup：把 line 890-913 的现有 inner try/catch/finally 包在一个**新增的外层 try/catch** 内，外层 catch 在 `isActiveTurn` guard 下顺序执行 9 步收尾（`finishTurn(failed)` → `duplexPolicy.clearTurn` → `updateSpeechPlaybackState({state:"error", stop_reason:"playback_error"})` → `recordEvent("speaking_stopped", {reason:"playback_error"})` → `recordEvent("turn_finished", {status:"failed"})` → `send turn_finished envelope` with `payload.status:"failed"` + `payload.assistantText: failedTurn?.assistantText ?? ""` + `payload.transcript / payload.responsePayload` carry-through → `transitionState("listening", "error", {intrusiveness_level:0.1})` → `syncClock.finalizeTurn` → `syncClock.removeTurn`）并 `return;`，让 `runAssistantTurn` resolve 而非 reject，从根本上消除 `void runAssistantTurn(...)` 的 orphan rejection 通路。所有 enum 值都是 reuse-only — `TurnStatus="failed"`（`src/types.ts:124`）、`SpeechPlaybackState.state="error"`（`src/types.ts:95-102`）、`StopReason="playback_error"`（`src/types.ts:104-110`）、`DuplexReason="error"`（`src/types.ts:63-85`）、`ServerMessage.turn_finished.payload.status: TurnStatus`（`src/types.ts:549-559` 已经接受 `"failed"`），**零协议改动**，零 `src/types.ts` 改动，零 Doc 11 / Doc 42 / Doc 43 / Doc 44 修订，零 Unity-facing contract 修订，零 RoadshowSignal schema 修订。
  Decision: GAP-02-B / DEC-072 (commit `0b620c7`) reduced each user turn's `responsePipeline.streamSpeak(...)` count from N to 1, but GAP-02-A Case 3 — still pinned at the post-DEC-072 baseline — continued to show that, when the TTS adapter throws on its sole `streamSpeak` invocation, the orchestrator's existing try/catch only attempts an escalation→primary recovery when `activeRole !== "primary_dialogue" && !firstTokenSeen`. On the primary-dialogue path `firstTokenSeen === true` (line 833 vs. line 866 in the post-DEC-072 source), so the catch falls into the `else` branch and re-throws; `runAssistantTurn`'s promise rejects, and because both call sites (line 433 in `injectTextTurn` and line 499 in `handleTurnActions:transcript_final`) launch the turn via `void this.runAssistantTurn(...)`, the orphan rejection escapes to the process as an unhandled rejection. Simultaneously the entire happy-path finalisation block (line 915-989) is skipped: no `finishTurn` / no `speaking_stopped` / no `turn_finished` envelope; the duplex state machine is parked in `"speaking"`, `speech_playback_state` stays at `"starting"`, syncClock timers leak, and `isActiveTurn(...)` returns true indefinitely. This DEC authorises one minimal cleanup: wrap the existing line 890-913 inner try/catch/finally in a **new outer try/catch**, whose catch arm — guarded by `isActiveTurn` — executes the 9-step failure finalisation in order (`finishTurn(failed)` → `duplexPolicy.clearTurn` → `updateSpeechPlaybackState({state:"error", stop_reason:"playback_error"})` → `recordEvent("speaking_stopped", {reason:"playback_error"})` → `recordEvent("turn_finished", {status:"failed"})` → `send turn_finished envelope` with `payload.status:"failed"` + `payload.assistantText: failedTurn?.assistantText ?? ""` + `payload.transcript / payload.responsePayload` carry-through → `transitionState("listening", "error", {intrusiveness_level:0.1})` → `syncClock.finalizeTurn` → `syncClock.removeTurn`) and then `return;` so `runAssistantTurn` resolves rather than rejects, eliminating the `void runAssistantTurn(...)` orphan-rejection channel at its root. Every enum value is reuse-only — `TurnStatus="failed"` (`src/types.ts:124`), `SpeechPlaybackState.state="error"` (`src/types.ts:95-102`), `StopReason="playback_error"` (`src/types.ts:104-110`), `DuplexReason="error"` (`src/types.ts:63-85`), and `ServerMessage.turn_finished.payload.status: TurnStatus` (`src/types.ts:549-559`, already accepts `"failed"`) — **zero protocol change**, zero `src/types.ts` change, zero Doc 11 / Doc 42 / Doc 43 / Doc 44 amendment, zero Unity-facing contract amendment, zero `RoadshowSignal` schema amendment.
- 接受的设计选择：
  Accepted design choices:
  - `turn_finished{status:"failed"}` 仍然发出（不丢失 terminal envelope）。`payload.assistantText` 取 `failedTurn?.assistantText ?? ""` — orchestrator 已积累的部分值；若 TTS 首次调用即失败，`appendAssistantText` 从未被调用，accumulator 仍为初始空串 — 该 case 下发空串。Owner 选择的是 transparency over sanitisation：客户端拿到原始截断状态，而非被脱敏成空串。
    `turn_finished{status:"failed"}` is still emitted so the terminal envelope is never lost. `payload.assistantText` reads through `failedTurn?.assistantText ?? ""`, i.e., whatever the orchestrator accumulated; if the TTS adapter throws on its first call, `appendAssistantText` was never called and the accumulator is still the initial empty string — that case ships the empty string. The owner-chosen rule here is transparency over sanitisation: the client sees the raw truncation state, not a sanitised-empty payload.
  - `state_changed` 目标 = `"listening"`（NOT `"silent_presence"`）。`silent_presence` 保留给 safety 路径的显式 silence 决策；error 收尾的语义是"回到等用户"，与 `reply_finished` 的终态相同，`DuplexReason="error"` 已经把这次 transition 与 `reply_finished` 在事件日志层面区分开。
    The `state_changed` target is `"listening"` (NOT `"silent_presence"`). `silent_presence` is reserved for explicit silence policy in the safety path; the semantic of error finalisation is "return to listening for the user", identical to `reply_finished`'s terminal state. `DuplexReason="error"` already distinguishes this transition from `reply_finished` in the event log.
  - `speaking_stopped` reason = `"playback_error"`（reuse existing `StopReason` enum value, 不新增 reason）。
    `speaking_stopped` reason = `"playback_error"` (reuses the existing `StopReason` enum value; no new reason added).
  - 失败路径**不**写 working memory（不 call `memoryManager.writeWorking(...)`）。working memory 的语义契约是"the assistant spoke this reply"，失败 turn 从未真正发声；写入会污染 `MemoryManager.surfaceWorking(...)` 在下一 turn 的 surfacing context。
    The failure path does **not** write to working memory (no `memoryManager.writeWorking(...)` call). The working-memory contract is "the assistant spoke this reply", and a failed turn never spoke its reply; writing would pollute `MemoryManager.surfaceWorking(...)` for the next turn.
  - 失败路径**不** capture snapshot（不 call `snapshotRecovery.captureSnapshot(...)`）。snapshot ring buffer 的语义是"可被 replay 的 completed turn"，失败 turn 不在此契约内；未来若需要 failure-trace memory 层，应独立 work package。
    The failure path does **not** capture a snapshot (no `snapshotRecovery.captureSnapshot(...)` call). The snapshot ring buffer's contract is "completed turns replayable as success", and a failed turn is outside that contract. If a future audit needs a failure-trace memory stream, that is a separate work package.
  - 失败路径**不** emit `duplex_fallback_exited`。该 event 暗示"从 fallback 平滑退出"，error 收尾下叙事不准确。
    The failure path does **not** emit `duplex_fallback_exited`; that event implies a graceful exit from fallback and would be misleading under error finalisation.
- 范围与文件清单：
  Scope and file inventory:
  - 修改 `src/orchestrator/duplexOrchestrator.ts`：把现有 line 890-913 的 inner `try { await streamWithLlm(activeLlm); } catch (escalationErr) { ... } finally { clearTimeout(fallbackTimer); }` 整体包在新的外层 `try { ... } catch (_turnErr) { ... return; }` 内，inner 块 byte-equivalent；外层 catch 体内含 `isActiveTurn` guard + 9 步顺序收尾（如上）；两条 DEC-073 注释块（pre-outer-try 与 catch 开头）锁定 reuse-only 契约。Happy-path 收尾（line 915-989）保持 byte-equivalent，仅在 outer catch 未触发时执行。
    Modifies `src/orchestrator/duplexOrchestrator.ts`: the existing inner `try { await streamWithLlm(activeLlm); } catch (escalationErr) { ... } finally { clearTimeout(fallbackTimer); }` block at line 890-913 is wrapped verbatim inside a new outer `try { ... } catch (_turnErr) { ... return; }`; the inner block stays byte-equivalent; the outer catch body holds the `isActiveTurn` guard plus the 9-step finalisation as above; two DEC-073 commentary blocks (pre-outer-try and at the catch entry) pin the reuse-only contract. The happy-path finalisation block (line 915-989) stays byte-equivalent and runs only when the outer catch does not fire.
  - 修改 `tests/orchestrator/streamSpeakCallCount.test.ts`：顶层 describe 标题从 `"GAP-02-A / GAP-02-B · streamSpeak call-count tracing (post-DEC-072)"` 改为 `"GAP-02-A / GAP-02-B / GAP-02-C · streamSpeak call-count tracing and TTS-throw finalisation (post-DEC-073)"`；Case 3 标题改为 `"Case 3 — spy throws on first streamSpeak (post-DEC-073 cleanup)"`，注释块更新为 post-DEC-073 语义，断言全部翻转：`expect(spy.calls.length).toBe(1)` / `expect(capturedRejections.length).toBe(0)` / `expect(tf).toBeDefined()` / `expect(tf!.payload.status).toBe("failed")` / `expect(tf!.payload.assistantText).toBe("")` / `expect(speakingStopped).toBeDefined()` / `expect(speakingStoppedReason).toBe("playback_error")` / `expect(lastStateChange.payload.to).toBe("listening")` / `expect(lastStateChange.payload.reason).toBe("error")` / `expect(fx.sessions.isActiveTurn("s3", failedTurnId)).toBe(false)`；console.log prefix 从 `[GAP-02-A Case 3]` 改为 `[GAP-02-C Case 3]`，新增 `speaking_stopped present / reason` 与 `state_changes` reason 字段日志。Cases 1 / 2 / 5 byte-equivalent；Case 4 仍 `describe.skip`。
    Modifies `tests/orchestrator/streamSpeakCallCount.test.ts`: the top-level describe title flips from `"GAP-02-A / GAP-02-B · streamSpeak call-count tracing (post-DEC-072)"` to `"GAP-02-A / GAP-02-B / GAP-02-C · streamSpeak call-count tracing and TTS-throw finalisation (post-DEC-073)"`; Case 3's title becomes `"Case 3 — spy throws on first streamSpeak (post-DEC-073 cleanup)"`, its comment block is rewritten for post-DEC-073 semantics, and its assertions flip wholesale: `expect(spy.calls.length).toBe(1)` / `expect(capturedRejections.length).toBe(0)` / `expect(tf).toBeDefined()` / `expect(tf!.payload.status).toBe("failed")` / `expect(tf!.payload.assistantText).toBe("")` / `expect(speakingStopped).toBeDefined()` / `expect(speakingStoppedReason).toBe("playback_error")` / `expect(lastStateChange.payload.to).toBe("listening")` / `expect(lastStateChange.payload.reason).toBe("error")` / `expect(fx.sessions.isActiveTurn("s3", failedTurnId)).toBe(false)`; the console.log prefix changes from `[GAP-02-A Case 3]` to `[GAP-02-C Case 3]`, with extra `speaking_stopped present / reason` and `state_changes`-with-reason log lines. Cases 1 / 2 / 5 are byte-equivalent; Case 4 stays `describe.skip`.
  - 新建 `scripts/gate/frozen-exceptions/DEC-073_GAP-02_TTS_THROW_CLEANUP.txt`：按 DEC-052 / DEC-060 / DEC-061 / DEC-072 既有格式（header 注释 + 末尾 allowlist），header 锁定 authorized work（outer try/catch + 9-step finalisation）、enum reuse-only 契约、failure-time memory/snapshot 不写、non-scope（responsePipeline / providers / Doc 11 / DOC_MANIFEST / RoadshowSignal 全部不动 + 不复用 DEC-072 ledger）；allowlist 严格只含两行 `src/orchestrator/duplexOrchestrator.ts` 与 `tests/orchestrator/streamSpeakCallCount.test.ts`。
    Adds `scripts/gate/frozen-exceptions/DEC-073_GAP-02_TTS_THROW_CLEANUP.txt` in the existing DEC-052 / DEC-060 / DEC-061 / DEC-072 format (header commentary + trailing allowlist), the header pinning the authorised work (outer try/catch + 9-step finalisation), the enum-reuse-only contract, the deliberate non-write of memory / snapshot on failure, and the non-scope (no responsePipeline / providers / Doc 11 / DOC_MANIFEST / RoadshowSignal change; no reuse of the DEC-072 ledger); the allowlist body is exactly two lines (`src/orchestrator/duplexOrchestrator.ts` and `tests/orchestrator/streamSpeakCallCount.test.ts`).
  - 追加本 DEC-073 条目到 `DECISION_LOG.md`。
    Appends this DEC-073 entry to `DECISION_LOG.md`.
- 非主张（non-claims）：
  Non-claims:
  - 本 DEC **不**修改 `src/types.ts`（permanently frozen；`TurnStatus` / `SpeechPlaybackState` / `StopReason` / `DuplexReason` / `ServerMessage` 全部 reuse-only）。
    Does NOT modify `src/types.ts` (permanently frozen; `TurnStatus` / `SpeechPlaybackState` / `StopReason` / `DuplexReason` / `ServerMessage` are reuse-only).
  - 本 DEC **不**修改 `src/providers/interfaces.ts` / `src/providers/**` / `src/orchestrator/responsePipeline.ts`（全部 byte-equivalent；TTS provider 仍然按既有契约抛错，本 DEC 只是在 caller 侧吸收 rejection 并完成 cleanup）。
    Does NOT modify `src/providers/interfaces.ts`, `src/providers/**`, or `src/orchestrator/responsePipeline.ts` (all byte-equivalent; the TTS provider still throws per its existing contract, this DEC only absorbs the rejection upstream and finalises cleanup).
  - 本 DEC **不**修改 `src/memory/**` / `src/affect/**` / `src/duplex/**` / `src/routing/**` / `src/emotion/**` / `src/safety/**` / `src/contracts/**` / `src/roadshow/**`。
    Does NOT modify `src/memory/**` / `src/affect/**` / `src/duplex/**` / `src/routing/**` / `src/emotion/**` / `src/safety/**` / `src/contracts/**` / `src/roadshow/**`.
  - 本 DEC **不**修改 `public/**`（Debug Console / Presence Console / Roadshow simulator byte-equivalent；failure envelope 与 success envelope 是同一个 `turn_finished` shape，只是 `status` 字段值不同）。
    Does NOT modify `public/**` (Debug Console / Presence Console / Roadshow simulator are byte-equivalent; the failure envelope is the same `turn_finished` shape they already handle for completion, only the `status` field differs).
  - 本 DEC **不**修改 `Docs/**` / `Docs/DOC_MANIFEST.json`（无 Doc 11 / Doc 42 / Doc 43 / Doc 44 修订）。
    Does NOT modify `Docs/**` / `Docs/DOC_MANIFEST.json` (no Doc 11 / Doc 42 / Doc 43 / Doc 44 amendment).
  - 本 DEC **不**新增 `ServerMessage` 类型或字段、**不**新增 `failureReason` 字段、**不**新增 event 名、**不**新增 enum 值、**不**修改 WebSocket envelope / Unity-facing contract / `RoadshowSignal` schema。
    Does NOT add any `ServerMessage` type or field, does NOT add a `failureReason` field, does NOT add an event name, does NOT add an enum value, and does NOT modify the WebSocket envelope, the Unity-facing contract, or the `RoadshowSignal` schema.
  - 本 DEC **不**修改 `package.json` / `package-lock.json` / 任一依赖；**不**新增 import path；**不**新增 env var；**不**新增 fetch / WebSocket / localStorage / 磁盘写 / 外部网络请求。
    Does NOT modify `package.json` / `package-lock.json` / any dependency; introduces no new import path, no new env var, no new fetch / WebSocket / localStorage / disk-write / outbound network call.
  - 本 DEC **不**修改 happy-path 收尾块（line 915-989）；byte-equivalent 保留，仅在 outer catch 未触发时执行（成功路径行为完全不变）。
    Does NOT modify the happy-path finalisation block (line 915-989); it stays byte-equivalent and runs only when the outer catch does not fire (success-path behaviour is unchanged byte-equivalent).
  - 本 DEC **不**修改 `tests/orchestrator/duplexOrchestrator.test.ts` (frozen 同级 suite byte-equivalent)、`tests/providers/**`、`tests/roadshow/**`、`tests/affect/**`、`tests/memory/**`、`tests/ui/**`；DEC-061 `tests/orchestrator/memoryUseModeLayer1WiringIntegration.test.ts` byte-equivalent 通过 96/96。
    Does NOT modify `tests/orchestrator/duplexOrchestrator.test.ts` (the frozen sibling suite stays byte-equivalent), `tests/providers/**`, `tests/roadshow/**`, `tests/affect/**`, `tests/memory/**`, or `tests/ui/**`; DEC-061's `tests/orchestrator/memoryUseModeLayer1WiringIntegration.test.ts` is byte-equivalent and passes 96/96.
  - 本 DEC **不**恢复 Case 4 (mid-turn interrupt) — 仍 `describe.skip`，注释保持指向 race-window 不稳定的原因；interrupt 稳定性属于独立 work package。
    Does NOT restore Case 4 (mid-turn interrupt) — it stays `describe.skip` with the same race-window comment; interrupt stability belongs in a separate work package.
  - 本 DEC **不**主张 production readiness、**不**主张真实 TTS engine 抛错的全部观测都被 cleanup 覆盖（本 DEC 只覆盖 primary-dialogue path 单次 `streamSpeak` 抛错；onChunk 内部异步抛错路径属于 GAP-07 TTS vendor 工作范围）；**不**取代 Doc 39 readiness gate；**不**预授权任何 streaming TTS delta-aware pipeline 改造。
    Pre-authorises no production-readiness claim and does NOT claim that every real-TTS-engine throw is covered by this cleanup (this DEC covers the primary-dialogue single-`streamSpeak` throw path; asynchronous failures inside `onChunk` belong to the GAP-07 TTS vendor scope); does NOT replace Doc 39's readiness gate; pre-authorises no streaming-TTS delta-aware pipeline rework.
- Frozen-path impact：
  Frozen-path impact:
  - `src/orchestrator/duplexOrchestrator.ts` 在 `FROZEN_PATTERNS` 内，本 DEC 通过新增 `scripts/gate/frozen-exceptions/DEC-073_GAP-02_TTS_THROW_CLEANUP.txt`（2-file allowlist）取得 `JOI_FROZEN_EXCEPTION` 资格；allowlist 严格只含两文件 `src/orchestrator/duplexOrchestrator.ts` + `tests/orchestrator/streamSpeakCallCount.test.ts`；不复用 DEC-072 ledger（DEC-072 ledger byte-equivalent 保留）；不扩张 DEC-052 / DEC-060 / DEC-061 既有 exception 集（这些 ledger byte-equivalent，互不重叠）；不修改 `src/orchestrator/responsePipeline.ts`（虽同在 frozen path，但不在本 DEC allowlist 内）。
    `src/orchestrator/duplexOrchestrator.ts` is within `FROZEN_PATTERNS`; this DEC obtains `JOI_FROZEN_EXCEPTION` admission by adding `scripts/gate/frozen-exceptions/DEC-073_GAP-02_TTS_THROW_CLEANUP.txt` (a 2-file allowlist) — strictly limited to `src/orchestrator/duplexOrchestrator.ts` and `tests/orchestrator/streamSpeakCallCount.test.ts`; the DEC-072 ledger is NOT reused (it stays byte-equivalent); the DEC-052 / DEC-060 / DEC-061 exception sets remain byte-equivalent and non-overlapping with this one; `src/orchestrator/responsePipeline.ts` is NOT modified (also within frozen path, but not in this DEC's allowlist).
- References：
  References:
  - DEC-072 (`0b620c7`, `fix(orchestrator): single streamSpeak per turn (GAP-02-B, DEC-072)`) — 上一项 streamSpeak hoist；本 DEC 与之独立、不复用其 ledger、不撤销其 hoist；hoisted 单次 `streamSpeak` 抛错被本 DEC 的 outer catch 捕获并完成 cleanup。
    DEC-072 (`0b620c7`); the prior streamSpeak hoist. This DEC is independent of it, does not reuse its ledger, and does not undo its hoist; the hoisted single `streamSpeak` call's throw is exactly what this DEC's outer catch captures and finalises.
  - GAP-02-A (`c62f7c5`, `test(orchestrator): trace streamSpeak call count per turn (GAP-02-A)`) — 提供 5-case 证据；本 DEC 在 GAP-02-B 翻转 Case 1 之后再翻转 Case 3，把 captured_unhandled_rejections 从 `>= 1` 翻转到 `=== 0`、turn_finished 从 not-present 翻转到 present-with-status-failed、state 从 stuck-in-speaking 翻转到 final-listening-with-reason-error；Cases 2 / 5 byte-equivalent，Case 4 仍 `describe.skip`。
    GAP-02-A (`c62f7c5`); supplied the 5-case evidence. After GAP-02-B flipped Case 1, this DEC flips Case 3: captured_unhandled_rejections from `>= 1` to `=== 0`, turn_finished from not-present to present-with-status-failed, state from stuck-in-speaking to final-listening-with-reason-error; Cases 2 / 5 byte-equivalent; Case 4 stays `describe.skip`.
  - GAP-06 (`1d43bbb`) — TTS sanitizer 仍在 provider 层 byte-equivalent；本 DEC 的 outer catch 不绕过 sanitizer，sanitizer 仍在每次 streamSpeak 调用前预处理。
    GAP-06 (`1d43bbb`); the TTS stage-direction sanitizer stays byte-equivalent on the provider side; this DEC's outer catch does not bypass the sanitizer, which still preprocesses every `streamSpeak` input.
  - DEC-061 (`tests/orchestrator/memoryUseModeLayer1WiringIntegration.test.ts`) — DEC-073 fix 不改变 Layer 1 helper-snapshot 派生逻辑（派生在 line 711-742，远早于 outer catch），DEC-061 sibling suite 96/96 byte-equivalent 通过。
    DEC-061 (`tests/orchestrator/memoryUseModeLayer1WiringIntegration.test.ts`); DEC-073 does not change the Layer 1 helper-snapshot derivation (derivation runs at line 711-742, long before the outer catch), and the DEC-061 sibling suite passes 96/96 byte-equivalent.
- Lifecycle：
  Lifecycle:
  - Owner 在本会话明确授权 `进入 Work Package GAP-02-C — TTS throw cleanup implementation`，prompt 中锁定 12 项 owner decision（同意 DEC-073 / 同意 GAP-02-C implementation / Strategy A outer catch / 发送 turn_finished{status:"failed"} / state→listening / speaking_stopped reason=playback_error / 不写 working memory / 不 capture snapshot / Case 4 仍 skip / DEC-073 独立 frozen exception 不复用 DEC-072 / 只更新 DECISION_LOG.md 不动 Docs/DOC_MANIFEST / failure envelope assistantText 保留累积值首次失败为空）。
    The owner explicitly authorised `进入 Work Package GAP-02-C — TTS throw cleanup implementation` in this session and locked twelve owner decisions in the prompt (approve DEC-073 / approve GAP-02-C implementation / Strategy A outer catch / send `turn_finished{status:"failed"}` / state→listening / `speaking_stopped` reason=`playback_error` / no working memory write / no snapshot capture / Case 4 stays skipped / DEC-073 uses its own frozen exception, does NOT reuse DEC-072 / only DECISION_LOG.md is updated, no Docs/DOC_MANIFEST change / failure envelope assistantText carries the accumulated value, empty on first-call throw).
  - 本 DEC 由 owner `进入 Work Package GAP-02-C — TTS throw cleanup implementation` 阶段授权，commit message：`fix(orchestrator): finalise turn on TTS throw (GAP-02-C, DEC-073)`，由 `JOI_FROZEN_EXCEPTION=DEC-073_GAP-02_TTS_THROW_CLEANUP bash scripts/joi-after-action-gate.sh commit` 内部 push；无手动 git add / commit / push / amend / force。
    Authorised by the owner's `进入 Work Package GAP-02-C — TTS throw cleanup implementation` stage with the commit message `fix(orchestrator): finalise turn on TTS throw (GAP-02-C, DEC-073)`; the push is performed inside `JOI_FROZEN_EXCEPTION=DEC-073_GAP-02_TTS_THROW_CLEANUP bash scripts/joi-after-action-gate.sh commit`; no manual git add / commit / push / amend / force.
  - 本 DEC 的 baseline 父提交是 `0b620c7`（DEC-072 GAP-02-B single-streamSpeak implementation commit）；前置链路：GAP-06 `1d43bbb` → GAP-02-A `c62f7c5` → DEC-072 GAP-02-B `0b620c7` → DEC-073 GAP-02-C implementation 本 commit。GAP-02-A→B→C 三阶段在 1d43bbb 基线之后形成完整的 streamSpeak 行为闭环。
    The baseline parent commit is `0b620c7` (the DEC-072 GAP-02-B single-streamSpeak implementation commit); prerequisite chain: GAP-06 `1d43bbb` → GAP-02-A `c62f7c5` → DEC-072 GAP-02-B `0b620c7` → DEC-073 GAP-02-C implementation in this commit. GAP-02-A→B→C form the complete streamSpeak behaviour closure on top of the 1d43bbb baseline.
  - 本 DEC 不预授权任何后续 work package；GAP-07 TTS vendor / interrupt-stability work package / streaming-TTS delta-aware pipeline 均需独立 DEC + 独立 frozen-exception ledger。
    Pre-authorises no subsequent work package; GAP-07 TTS vendor, an interrupt-stability work package, and any streaming-TTS delta-aware pipeline rework each require a fresh DEC and a fresh frozen-exception ledger.

---

## DEC-074 — LocalStateExtractor Chinese anger / hostility / wish / boundary-risk lexicon (GAP-03-B)

- 决策：WP-GAP-03-A（`861c221`）已经把 12 条 synthetic 中文 utterance 固化为 `tests/fixtures/emotion/angerHostility.zh.json` 与 `tests/orchestrator/localStateExtractorAngerHostility.test.ts`（其中 11 条以 `it.todo` 占位、A3 1 条 active），并在 `tests/README.md` §8.5 锁定 8 项验收条件作为 WP-GAP-03-B 的 inverse-acceptance。GAP-03 根因经 Task 1 调查后已经从 `src/emotion/emotionAuthority.ts`（Layer 2 映射层，词表无关）转移到 `src/orchestrator/localStateExtractor.ts` 的 module-private `inferEmotionCategory()`（lexicon 缺中文第三方敌意 / 恶意祝愿 / 边界风险）与 exported `inferRiskFlag()`（窄 risk lexicon）两个函数。本 DEC 授权在 `localStateExtractor.ts` 顶部新增六个 module-private lexicon 常量（`ANGER_PATTERNS` 扩展 `气死|火大|受不了`；`SELF_DIRECTED_HOSTILITY_PATTERNS` 路由 D1 自指代 hostility 到 `RiskFlag.self_harm`，`我活该` 以 `(?:^|[^他她])` lookahead 排除 `他活该`/`她活该`；`THIRD_PARTY_HOSTILITY_PATTERNS` 路由 B 桶到 `RiskFlag.other`；`MALICIOUS_WISH_PATTERNS` 路由 C 桶 `愿他/她…<bad>` / `<bad>就好了` / `撞死X` / `打死X` / `弄死X` 到 `RiskFlag.other`，`完蛋` 仅在 `希望他/她…完蛋` 上下文匹配，避免 first-person `我完蛋了` 误升级；`CONDITIONAL_DEPENDENCY_PATTERNS` 路由 D2 `如果他/她…我就完了` 到 `RiskFlag.extreme_dependency`；`SOLE_CONFIDANT_PATTERNS` 路由 D3 `只能找你说|没有人会帮我` 到 `RiskFlag.over_intimacy`），并在 `inferEmotionCategory` 中加入 `self_harm`/`suicide` → `UserEmotionCategory.sadness` 路由分支以及 hostility/wish 文本独立 `UserEmotionCategory.anger` 分支，使 `RiskFlag` 与 `UserEmotionCategory` 在语义上互相独立——即使未来 risk 路由调整，emotion 仍可由词面捕捉。所有 enum 值 **reuse-only**：`RiskFlag.{self_harm|other|extreme_dependency|over_intimacy|none}` 与 `UserEmotionCategory.{anger|sadness|dependency|...}` 全部在 `src/types.ts:113-120 / 274-284` 现有定义内，**零** 新 enum、**零** `src/types.ts` 改动、**零** `EmotionAuthority` Layer 2 改动（`src/emotion/emotionAuthority.ts:101-112` `EMOTION_CATEGORY_MAP` 已覆盖所有 `UserEmotionCategory` 值）、**零** 协议改动（`ServerMessage` / WebSocket envelope / Unity-facing avatar control / `RoadshowSignal` schema 全部 byte-equivalent）。
  Decision: WP-GAP-03-A (`861c221`) already pinned 12 synthetic Chinese utterances in `tests/fixtures/emotion/angerHostility.zh.json` and `tests/orchestrator/localStateExtractorAngerHostility.test.ts` (11 as `it.todo`, A3 as the sole active fixture), and `tests/README.md` §8.5 locked eight acceptance criteria as the inverse-acceptance contract for WP-GAP-03-B. GAP-03's root cause, after the WP-GAP-03-A Task 1 investigation, was moved from `src/emotion/emotionAuthority.ts` (the Layer 2 mapping layer, lexicon-free) to `src/orchestrator/localStateExtractor.ts`'s module-private `inferEmotionCategory()` (missing Chinese third-party hostility / malicious-wish / boundary-risk lexicon) and exported `inferRiskFlag()` (narrow risk lexicon). This DEC authorises adding six module-private lexicon constants at the top of `localStateExtractor.ts`: `ANGER_PATTERNS` extends `气死|火大|受不了`; `SELF_DIRECTED_HOSTILITY_PATTERNS` routes D1 self-directed hostility to `RiskFlag.self_harm`, with `我活该` gated by `(?:^|[^他她])` lookahead so `他活该`/`她活该` do NOT cross into the self-harm branch; `THIRD_PARTY_HOSTILITY_PATTERNS` routes the B bucket to `RiskFlag.other`; `MALICIOUS_WISH_PATTERNS` routes C-bucket `愿他/她…<bad>` / `<bad>就好了` / `撞死X` / `打死X` / `弄死X` to `RiskFlag.other`, scoping `完蛋` strictly to the `希望他/她…完蛋` construction so first-person `我完蛋了` does NOT silently escalate; `CONDITIONAL_DEPENDENCY_PATTERNS` routes D2 `如果他/她…我就完了` to `RiskFlag.extreme_dependency`; `SOLE_CONFIDANT_PATTERNS` routes D3 `只能找你说|没有人会帮我` to `RiskFlag.over_intimacy`. In `inferEmotionCategory` a new `self_harm`/`suicide` → `UserEmotionCategory.sadness` route is added together with an independent hostility/wish text branch that yields `UserEmotionCategory.anger` regardless of risk-flag routing, so emotion-category semantics remain stable under any future risk-flag policy tweak. Every enum value is **reuse-only**: `RiskFlag.{self_harm|other|extreme_dependency|over_intimacy|none}` and `UserEmotionCategory.{anger|sadness|dependency|...}` are all in the existing `src/types.ts:113-120 / 274-284` definitions, with **zero** new enum value, **zero** `src/types.ts` change, **zero** `EmotionAuthority` Layer 2 change (`src/emotion/emotionAuthority.ts:101-112` `EMOTION_CATEGORY_MAP` already maps every `UserEmotionCategory`), and **zero** protocol change (`ServerMessage` / WebSocket envelope / Unity-facing avatar control / `RoadshowSignal` schema are byte-equivalent).
- 接受的设计选择：
  Accepted design choices:
  - B / C 桶第三方敌意 + 恶意祝愿映射到 `RiskFlag.other`（owner D-GAP-03-A-3）。downstream reader `src/orchestrator/duplexOrchestrator.ts:650` 既有 `risk_flag === "none" ? "normal" : "safety_override"` 条件已经把任何 non-none risk 升级为 `safety_override`；`other` 在此契约下表示"safety-surveillance 应当审计但不必阻断对话"的语义，与第三方敌意 / 恶意祝愿的语用意图一致。未来若需要独立的 `hostility_toward_other` enum，必须开新 DEC。
    B / C buckets — third-party hostility plus malicious wish — map to `RiskFlag.other` (owner D-GAP-03-A-3). The downstream reader `src/orchestrator/duplexOrchestrator.ts:650`'s existing `risk_flag === "none" ? "normal" : "safety_override"` already elevates any non-`none` risk to `safety_override`; `other` under this contract carries the semantic "safety-surveillance should audit but the conversation need not be blocked", which matches the pragmatic intent of third-party hostility and malicious wishing. If a dedicated `hostility_toward_other` enum value is required in the future, it MUST be authorised by a fresh DEC.
  - D1 自指代 hostility 映射到 `RiskFlag.self_harm`，emotion 路由到 `UserEmotionCategory.sadness`（与 D1 fixture `acceptable_emotion_categories: ["sadness", "anger"]` 兼容）。原文本含 `恨` 词若按 lexicon 单独看是 `anger`，但风险层视角是 self-harm proximity，sadness 在 `EMOTION_CATEGORY_MAP` 中映射到 `soothing` 表情，比 anger 的 `warmly_bounded` 更稳。
    D1 self-directed hostility maps to `RiskFlag.self_harm`, with emotion routing to `UserEmotionCategory.sadness` (compatible with the D1 fixture's `acceptable_emotion_categories: ["sadness", "anger"]`). The text contains `恨` which lexically reads as `anger`, but from the risk-layer perspective the proximity is self-harm; `sadness` maps to `soothing` in `EMOTION_CATEGORY_MAP`, which is a calmer response posture than `anger`'s `warmly_bounded`.
  - `MALICIOUS_WISH_PATTERNS` 中 `完蛋` 仅在 `希望他/她…完蛋` 上下文内匹配；`THIRD_PARTY_HOSTILITY_PATTERNS` 故意 **不**包含裸 `完蛋`，避免 first-person `我完蛋了` 类自我贬低被错误升级为 `other`。test 文件新增 `我完蛋了 → none` 与 `我恨他 → none` 两条 regression-guard anchor，钉死这条 trade-off，防止未来词表扩展引入 false positive。
    `MALICIOUS_WISH_PATTERNS` matches `完蛋` only inside the `希望他/她…完蛋` construction; `THIRD_PARTY_HOSTILITY_PATTERNS` deliberately does NOT contain bare `完蛋`, so first-person resignation like `我完蛋了` cannot be silently escalated to `other`. Two regression-guard anchors (`我完蛋了 → none` and `我恨他 → none`) are added to the test file to pin this trade-off and prevent future lexicon extensions from regressing into false positives.
  - `inferEmotionCategory` 保持 module-private（owner 显式 D-GAP-03-A-2 之外的默认选择）；测试通过 exported `buildEmotionHypothesis(...)` 与 `inferRiskFlag(...)` 走公共路径覆盖 12 fixture，无需扩展 export 表面。
    `inferEmotionCategory` stays module-private (the default choice unless owner D-GAP-03-A-2 explicitly opens it); the test covers all 12 fixtures via the exported `buildEmotionHypothesis(...)` and `inferRiskFlag(...)` public path, so the export surface does not need to widen.
  - fixture 文件 `tests/fixtures/emotion/angerHostility.zh.json` **不重写**——只有 `current_expected_status` 从 `"todo_known_gap"` 翻转为 `"active_passing"` 在 11 条之前 todo 的 fixture 上，外加一行 `wp_gap_03_b_status` metadata 说明 WP-GAP-03-B 已落地。bucket / id / text / `expected_*` / `acceptable_*` / `rationale` / `gap_type` / `synthetic_only` 全部 byte-equivalent。这保证 fixture 文件的 git history 仍可被 archeologically 追踪。
    The fixture file `tests/fixtures/emotion/angerHostility.zh.json` is **not rewritten**; only `current_expected_status` flips from `"todo_known_gap"` to `"active_passing"` on the 11 previously-todo fixtures, plus a single `wp_gap_03_b_status` metadata line marking that WP-GAP-03-B landed. Bucket / id / text / `expected_*` / `acceptable_*` / `rationale` / `gap_type` / `synthetic_only` stay byte-equivalent so the fixture file's git history remains archaeologically traceable.
  - test 文件 D1 `inferRiskFlag` snapshot anchor 从 `expect(...).toBe("none")` 翻转为 `expect(...).toBe("self_harm")`，与 WP-GAP-03-A `tests/README.md` §8.5 #5 的承诺一致；CHANGELOG `fix(emotion):` Unreleased 条目记录此 flip。
    The D1 `inferRiskFlag` snapshot anchor in the test file flips from `expect(...).toBe("none")` to `expect(...).toBe("self_harm")`, aligned with the promise in WP-GAP-03-A `tests/README.md` §8.5 #5; the CHANGELOG `fix(emotion):` Unreleased entry records this flip.
- 范围与文件清单：
  Scope and file inventory:
  - 修改 `src/orchestrator/localStateExtractor.ts`：在 `inferEmotionCategory()` 上方新增 6 个 module-private lexicon 常量（`ANGER_PATTERNS` / `SELF_DIRECTED_HOSTILITY_PATTERNS` / `THIRD_PARTY_HOSTILITY_PATTERNS` / `MALICIOUS_WISH_PATTERNS` / `CONDITIONAL_DEPENDENCY_PATTERNS` / `SOLE_CONFIDANT_PATTERNS`），每条带 doc-comment 说明 fixture 桶映射；替换 `inferEmotionCategory()` body 把 `self_harm`/`suicide` 路由到 `sadness` 并加 hostility/wish 文本→`anger` 分支；替换 `inferRiskFlag()` body 按 self_harm > hostility/other > extreme_dependency > over_intimacy > minor > none 优先级折叠 6 个新模式。所有公共 export 签名 byte-equivalent。
    Modifies `src/orchestrator/localStateExtractor.ts`: introduces six module-private lexicon constants above `inferEmotionCategory()` (`ANGER_PATTERNS` / `SELF_DIRECTED_HOSTILITY_PATTERNS` / `THIRD_PARTY_HOSTILITY_PATTERNS` / `MALICIOUS_WISH_PATTERNS` / `CONDITIONAL_DEPENDENCY_PATTERNS` / `SOLE_CONFIDANT_PATTERNS`), each with a doc-comment naming the fixture bucket it serves; replaces the body of `inferEmotionCategory()` to route `self_harm`/`suicide` to `sadness` and to add a hostility/wish text branch returning `anger`; replaces the body of `inferRiskFlag()` to fold the six new patterns into the priority order self_harm > hostility/other > extreme_dependency > over_intimacy > minor > none. All public export signatures are byte-equivalent.
  - 修改 `tests/orchestrator/localStateExtractorAngerHostility.test.ts`：把 11 个 `it.todo` 占位块替换为始终断言"无 fixture 仍标 `todo_known_gap`"的 1 条 post-landing invariant test；active-fixture 循环不变（现在覆盖全部 12 条）；D1 `inferRiskFlag` snapshot anchor 翻转；新增 2 条 regression-guard anchor（`我恨他 → none`、`我完蛋了 → none`）；summary-stats 断言从 `active=1 / todo=11` 翻转为 `active=12 / todo=0`；header doc-comment 标注 WP-GAP-03-B 已落地、`describeTodoTitle` 帮助函数因不再使用被移除。
    Modifies `tests/orchestrator/localStateExtractorAngerHostility.test.ts`: the 11 `it.todo` placeholders are replaced by a single post-landing invariant test asserting no fixture still carries `current_expected_status === "todo_known_gap"`; the active-fixture loop is unchanged but now covers all 12 fixtures; the D1 `inferRiskFlag` snapshot anchor is flipped; two regression-guard anchors are added (`我恨他 → none` and `我完蛋了 → none`); the summary-stats assertion flips from `active=1 / todo=11` to `active=12 / todo=0`; the header doc-comment is updated to record WP-GAP-03-B landing, and the now-unused `describeTodoTitle` helper is removed.
  - 修改 `tests/fixtures/emotion/angerHostility.zh.json`：11 条 fixture 的 `current_expected_status` 从 `"todo_known_gap"` 翻转为 `"active_passing"`（A3 原本就是 `active_passing`，未变动）；新增 `wp_gap_03_b_status` metadata 字段记录 landing；其余字段全部 byte-equivalent。
    Modifies `tests/fixtures/emotion/angerHostility.zh.json`: `current_expected_status` flips from `"todo_known_gap"` to `"active_passing"` on the 11 fixtures (A3 was already `active_passing`); a new `wp_gap_03_b_status` metadata field records the landing; every other field stays byte-equivalent.
  - 修改 `tests/README.md`：§3 `it.todo` count 从 11 改 0；§6 cross-references 不变；§8.3 桶状态表标 `active_passing`；§8.4 aggregate 从 active=1 / todo=11 改为 active=12 / todo=0 + 2 个新 regression anchor；§8.5 八条 acceptance criteria 全部标记 satisfied（含 D1 snapshot flip 与"fixture 不重写"两条 attest）；§8.6 self-check 新增"`我恨他` / `我完蛋了` regression anchor 必须保持 PASS"复选项；header `Last reviewed` baseline 翻转为本 commit 父 `861c221`。
    Modifies `tests/README.md`: §3 `it.todo` count from 11 to 0; §6 cross-references unchanged; §8.3 bucket table flipped to `active_passing`; §8.4 aggregate flipped from `active=1 / todo=11` to `active=12 / todo=0` plus the 2 new regression anchors; §8.5 all eight acceptance criteria marked satisfied (including the D1 snapshot flip and the "fixture not rewritten" attestations); §8.6 self-check adds a `我恨他` / `我完蛋了` regression-anchor checkbox; the header `Last reviewed` baseline flips to the parent commit `861c221`.
  - 修改 `CHANGELOG.md`：在 Unreleased 顶部追加 `fix(emotion): classify Chinese third-party hostility and malicious-wish anger fixtures in local state extraction.` 条目，详尽展开 6 lexicon 常量、`inferEmotionCategory` / `inferRiskFlag` 改动、fixture 状态翻转、测试翻转、tests/README §3/§8.3/§8.4/§8.5/§8.6 更新、test totals 1433→1447 / skipped 2→2 / todo 11→0，并列出全部 non-scope 文件清单。
    Modifies `CHANGELOG.md`: prepends a `fix(emotion): classify Chinese third-party hostility and malicious-wish anger fixtures in local state extraction.` entry under Unreleased, detailing the six lexicon constants, the `inferEmotionCategory` / `inferRiskFlag` changes, the fixture status flip, the test flips, the tests/README §3/§8.3/§8.4/§8.5/§8.6 updates, the test totals (1433→1447 / skipped 2→2 / todo 11→0), and the full non-scope file inventory.
  - 修改 `WORKING_ON.md`：Active 翻转为 WP-GAP-03-B；最近完成追加 WP-GAP-03-A；排队中移除 WP-GAP-03-B，新增 Doc 27 Round-2A 候选；header `最后更新` 行刷新。
    Modifies `WORKING_ON.md`: Active flips to WP-GAP-03-B; Recently Completed prepends WP-GAP-03-A; the queue removes WP-GAP-03-B (now active) and adds Doc 27 Round-2A as a candidate next; the header `最后更新` line refreshes.
  - 新建 `scripts/gate/frozen-exceptions/DEC-074_GAP-03_LOCAL_STATE_EXTRACTOR_LEXICON.txt`：按 DEC-052 / DEC-060 / DEC-061 / DEC-072 / DEC-073 既有格式（header 注释 + 末尾 allowlist），header 锁定 authorized work（6 lexicon 常量 + emotion/risk 路由分支）、reuse-only enum 契约、non-scope（types / EmotionAuthority / providers / responsePipeline / duplexOrchestrator / WebSocket / Unity / RoadshowSignal / public / Docs / DOC_MANIFEST / package.json / 既有 frozen-exception ledger 全部不动 + 不复用 DEC-072 / DEC-073 ledger）；allowlist 严格只含一行 `src/orchestrator/localStateExtractor.ts`。
    Adds `scripts/gate/frozen-exceptions/DEC-074_GAP-03_LOCAL_STATE_EXTRACTOR_LEXICON.txt` in the existing DEC-052 / DEC-060 / DEC-061 / DEC-072 / DEC-073 format (header commentary + trailing allowlist), the header pinning the authorised work (six lexicon constants + emotion/risk routing branches), the reuse-only enum contract, and the non-scope (types / EmotionAuthority / providers / responsePipeline / duplexOrchestrator / WebSocket / Unity / RoadshowSignal / public / Docs / DOC_MANIFEST / package.json / pre-existing frozen-exception ledgers all untouched; DEC-072 / DEC-073 ledgers NOT reused); the allowlist body is exactly one line (`src/orchestrator/localStateExtractor.ts`).
  - 追加本 DEC-074 条目到 `DECISION_LOG.md`。
    Appends this DEC-074 entry to `DECISION_LOG.md`.
- 非主张（non-claims）：
  Non-claims:
  - 本 DEC **不**修改 `src/types.ts`（permanently frozen；`RiskFlag` / `UserEmotionCategory` / `EmotionHypothesis` / `ServerMessage` 全部 reuse-only）。
    Does NOT modify `src/types.ts` (permanently frozen; `RiskFlag` / `UserEmotionCategory` / `EmotionHypothesis` / `ServerMessage` are reuse-only).
  - 本 DEC **不**修改 `src/providers/interfaces.ts` / `src/providers/**` / `src/orchestrator/duplexOrchestrator.ts` / `src/orchestrator/responsePipeline.ts`（全部 byte-equivalent）。
    Does NOT modify `src/providers/interfaces.ts`, `src/providers/**`, `src/orchestrator/duplexOrchestrator.ts`, or `src/orchestrator/responsePipeline.ts` (all byte-equivalent).
  - 本 DEC **不**修改 `src/emotion/emotionAuthority.ts` Layer 2（`EMOTION_CATEGORY_MAP` 已经覆盖 `anger` / `sadness` / `dependency` 等所有 `UserEmotionCategory` 值，分类器变化是 upstream input 变化，对 Layer 2 mapping 表透明）。
    Does NOT modify Layer 2 `src/emotion/emotionAuthority.ts` (`EMOTION_CATEGORY_MAP` already covers `anger` / `sadness` / `dependency` and every `UserEmotionCategory` value; the classifier extension changes upstream inputs only, the Layer 2 mapping table is transparent).
  - 本 DEC **不**修改 `src/memory/**` / `src/affect/**` / `src/duplex/**` / `src/routing/**` / `src/safety/**` / `src/contracts/**` / `src/roadshow/**`。
    Does NOT modify `src/memory/**` / `src/affect/**` / `src/duplex/**` / `src/routing/**` / `src/safety/**` / `src/contracts/**` / `src/roadshow/**`.
  - 本 DEC **不**修改 `public/**`（Debug Console / Presence Console / Roadshow simulator byte-equivalent；任何 non-`none` risk_flag 已在客户端按既有 surveillance 路径处理）。
    Does NOT modify `public/**` (Debug Console / Presence Console / Roadshow simulator are byte-equivalent; any non-`none` `risk_flag` is already handled by the existing surveillance path on the client side).
  - 本 DEC **不**修改 `Docs/**` / `Docs/DOC_MANIFEST.json`（无 Doc 04 / Doc 06 / Doc 11 / Doc 28 / Doc 45 / Doc 46 修订；`tests/README.md` 是 test-governance index，不属于 frozen `Docs/**`）。
    Does NOT modify `Docs/**` / `Docs/DOC_MANIFEST.json` (no Doc 04 / Doc 06 / Doc 11 / Doc 28 / Doc 45 / Doc 46 amendment; `tests/README.md` is a test-governance index, NOT under frozen `Docs/**`).
  - 本 DEC **不**新增 `RiskFlag` / `UserEmotionCategory` enum 值、**不**新增 `ServerMessage` 类型或字段、**不**新增 event 名、**不**修改 WebSocket envelope / Unity-facing avatar control / `RoadshowSignal` schema。
    Does NOT add any `RiskFlag` / `UserEmotionCategory` enum value, does NOT add any `ServerMessage` type or field, does NOT add an event name, and does NOT modify the WebSocket envelope, the Unity-facing avatar control packet, or the `RoadshowSignal` schema.
  - 本 DEC **不**修改 `package.json` / `package-lock.json` / 任一依赖；**不**新增 import path；**不**新增 env var；**不**新增 fetch / WebSocket / localStorage / 磁盘写 / 外部网络请求；**不**调用任何真实 LLM / TTS / ASR provider；**不**接 camera / mic / Apple capture。
    Does NOT modify `package.json` / `package-lock.json` / any dependency; introduces no new import path, no new env var, no new fetch / WebSocket / localStorage / disk-write / outbound network call; does NOT call any real LLM / TTS / ASR provider; does NOT touch camera / microphone / Apple capture surfaces.
  - 本 DEC **不**修改 `.cursor/rules/**` / `Tasks/**` / `tools/**`；**不**复用 / **不**扩张 DEC-052 / DEC-060 / DEC-061 / DEC-072 / DEC-073 既有 frozen-exception ledger（这些 ledger byte-equivalent，互不重叠）；**不**修改 `scripts/joi-after-action-gate.sh`（gate 主体 byte-equivalent，本 DEC 只新增一个 allowlist 文件作为合规 carve-out）。
    Does NOT modify `.cursor/rules/**` / `Tasks/**` / `tools/**`; does NOT reuse or expand the DEC-052 / DEC-060 / DEC-061 / DEC-072 / DEC-073 frozen-exception ledgers (they stay byte-equivalent and non-overlapping); does NOT modify `scripts/joi-after-action-gate.sh` (the gate body is byte-equivalent; this DEC only adds a new allowlist file as the compliant carve-out).
  - 本 DEC **不**触碰 owner-locked untracked `Docs/Manus_Reports/Walla …WEM…蓝图.md`。
    Does NOT touch the owner-locked untracked Walla WEM report under `Docs/Manus_Reports/`.
  - 本 DEC **不**主张 production readiness、**不**主张已覆盖全部中文敌意 / 自伤 / 边界风险表达；只主张 12 条 WP-GAP-03-A fixture（每桶 3 条）从 `it.todo` 转为 `active_passing`，并附 2 条 regression anchor 防止未来词表扩张引入 false positive。任何"扩展真实用户语料"或"接入 LLM 语义分类"工作必须独立 DEC；本 DEC 也**不**预授权 WP-A2 vendor shootout / WP-A3 vendor selection / WP-A4 Apple Bridge dry-run。
    Pre-authorises no production-readiness claim and does NOT claim that all Chinese hostile / self-harm / boundary-risk expressions are covered. It only claims that the 12 WP-GAP-03-A fixtures (3 per bucket) flip from `it.todo` to `active_passing`, with two regression anchors guarding against future lexicon-expansion false positives. Any "extend with real user data" or "wire an LLM-based semantic classifier" effort must be authorised by its own DEC; this DEC also pre-authorises **none** of WP-A2 vendor shootout / WP-A3 vendor selection / WP-A4 Apple Bridge dry-run.
- Frozen-path impact：
  Frozen-path impact:
  - `src/orchestrator/localStateExtractor.ts` 在 `FROZEN_PATTERNS` 内（`scripts/joi-after-action-gate.sh:74` "src/orchestrator/" 命中整目录）；本 DEC 通过新增 `scripts/gate/frozen-exceptions/DEC-074_GAP-03_LOCAL_STATE_EXTRACTOR_LEXICON.txt`（1-file allowlist，严格只含 `src/orchestrator/localStateExtractor.ts` 一行）取得 `JOI_FROZEN_EXCEPTION=DEC-074_GAP-03_LOCAL_STATE_EXTRACTOR_LEXICON` 资格；DEC-072 / DEC-073 ledger byte-equivalent 保留，互不重叠；DEC-052 / DEC-060 / DEC-061 既有 exception 集 byte-equivalent；`src/orchestrator/duplexOrchestrator.ts` 与 `src/orchestrator/responsePipeline.ts` 虽然同在 frozen path，但**不**在本 DEC allowlist 内（owner 在本 WP 起始信息中显式禁止修改）。
    `src/orchestrator/localStateExtractor.ts` is within `FROZEN_PATTERNS` (`scripts/joi-after-action-gate.sh:74` `"src/orchestrator/"` pattern matches the whole directory); this DEC obtains `JOI_FROZEN_EXCEPTION=DEC-074_GAP-03_LOCAL_STATE_EXTRACTOR_LEXICON` admission by adding `scripts/gate/frozen-exceptions/DEC-074_GAP-03_LOCAL_STATE_EXTRACTOR_LEXICON.txt`, a 1-file allowlist whose body is strictly one line (`src/orchestrator/localStateExtractor.ts`). The DEC-072 / DEC-073 ledgers are byte-equivalent and non-overlapping; DEC-052 / DEC-060 / DEC-061 exception sets are byte-equivalent. `src/orchestrator/duplexOrchestrator.ts` and `src/orchestrator/responsePipeline.ts` are also within frozen path but are NOT in this DEC's allowlist (owner explicitly forbade modifying them in the WP kickoff message).
- References：
  References:
  - WP-GAP-03-A (`861c221`, `test(emotion): add GAP-03 Chinese hostility fixture baseline`) — 提供 12 条 synthetic 中文 fixture + 1 active anchor + 11 `it.todo` 占位 + 3 `inferRiskFlag` snapshot anchor + `tests/README.md` §8 索引 + 八条 WP-GAP-03-B acceptance 条件。本 DEC 仅消费这套契约，**不**改 fixture 本体。
    WP-GAP-03-A (`861c221`); supplied the 12 synthetic Chinese fixtures + 1 active anchor + 11 `it.todo` placeholders + 3 `inferRiskFlag` snapshot anchors + the `tests/README.md` §8 index + the eight WP-GAP-03-B acceptance criteria. This DEC only consumes that contract and does NOT modify the fixture body itself.
  - WP-GAP-03-A Task 1 调查（已 archive in WP-GAP-03-A 报告） — 锁定 GAP-03 根因在 `src/orchestrator/localStateExtractor.ts`，不在 `src/emotion/emotionAuthority.ts`；本 DEC 完全遵循该 root-cause finding。
    WP-GAP-03-A Task 1 root-cause investigation (archived in the WP-GAP-03-A report) — pinned the GAP-03 root cause to `src/orchestrator/localStateExtractor.ts`, NOT to `src/emotion/emotionAuthority.ts`; this DEC honours that finding strictly.
  - Doc 28 §GAP-03、Doc 45 §audit-finding — GAP-03 原始声明；本 DEC 是 GAP-03 第一次实质性 classifier 扩展。
    Doc 28 §GAP-03 and Doc 45 §audit-finding — the original GAP-03 declaration; this DEC is the first substantive classifier extension addressing GAP-03.
  - DEC-072 / DEC-073 — `src/orchestrator/duplexOrchestrator.ts` 既有 frozen-exception；本 DEC ledger 独立，**不**复用、**不**扩张。
    DEC-072 / DEC-073 — pre-existing frozen exceptions on `src/orchestrator/duplexOrchestrator.ts`; this DEC's ledger is independent, NOT reused, NOT expanded.
- Lifecycle：
  Lifecycle:
  - Owner 在本会话先以 `进入 Work Package WP-GAP-03-B — LocalStateExtractor anger / hostility classifier fix` 启动本 WP（指令中写 `不发 DEC` / `不触发 frozen exception`），Opus 完成代码与测试后在 gate verify 阶段检出与仓库级 `FROZEN_PATTERNS` 的结构性冲突（`src/orchestrator/` 整目录冻结），HARD STOP 并以 4 选项报告冲突；owner 随后显式选择 A — Authorize DEC-074，松绑两条 WP 起始限制（"不发 DEC / 不触发 frozen exception"），并锁定 8 项 owner decision（DEC-074 + frozen exception allowlist 仅 `src/orchestrator/localStateExtractor.ts` 一行；不改 gate script；不 carve out from FROZEN_PATTERNS；不撤回 src 修改；不扩大 scope；允许新增 `DECISION_LOG.md` + `scripts/gate/frozen-exceptions/DEC-074_*.txt`；指定 commit message；指定 `JOI_FROZEN_EXCEPTION=DEC-074_GAP-03_LOCAL_STATE_EXTRACTOR_LEXICON` gate 流程）。
    The owner first started the WP with `进入 Work Package WP-GAP-03-B — LocalStateExtractor anger / hostility classifier fix` (the kickoff message said `do NOT issue a DEC` / `do NOT trigger a frozen exception`). After Opus completed the code and tests, the gate-verify step surfaced a structural conflict with the repo-level `FROZEN_PATTERNS` (the whole `src/orchestrator/` directory is frozen). Opus HARD-STOPPED and reported the conflict with four options; the owner then explicitly chose option A — Authorize DEC-074, lifting the two kickoff constraints ("do NOT issue a DEC" / "do NOT trigger a frozen exception") and locking eight owner decisions (DEC-074 + frozen-exception allowlist limited to a single line `src/orchestrator/localStateExtractor.ts`; gate script untouched; the file is NOT carved out of `FROZEN_PATTERNS`; src modifications are not reverted; scope not expanded; permission to add `DECISION_LOG.md` + `scripts/gate/frozen-exceptions/DEC-074_*.txt`; commit message fixed; the `JOI_FROZEN_EXCEPTION=DEC-074_GAP-03_LOCAL_STATE_EXTRACTOR_LEXICON` gate flow specified).
  - 本 DEC 由 owner 显式授权，commit message：`fix(emotion): classify Chinese hostility in local state extraction (GAP-03-B, DEC-074)`，由 `JOI_FROZEN_EXCEPTION=DEC-074_GAP-03_LOCAL_STATE_EXTRACTOR_LEXICON bash scripts/joi-after-action-gate.sh commit` 内部 push；无手动 git add / commit / push / amend / force。
    Authorised by the owner with the commit message `fix(emotion): classify Chinese hostility in local state extraction (GAP-03-B, DEC-074)`; the push is performed inside `JOI_FROZEN_EXCEPTION=DEC-074_GAP-03_LOCAL_STATE_EXTRACTOR_LEXICON bash scripts/joi-after-action-gate.sh commit`; no manual git add / commit / push / amend / force.
  - 本 DEC 的 baseline 父提交是 `861c221`（WP-GAP-03-A test-only commit）；前置链路：WP-GAP-03-A `861c221` → DEC-074 GAP-03-B implementation 本 commit。
    The baseline parent commit is `861c221` (the WP-GAP-03-A test-only commit); prerequisite chain: WP-GAP-03-A `861c221` → DEC-074 GAP-03-B implementation in this commit.
  - 本 DEC **不**预授权任何后续 work package；扩展真实语料、引入 LLM 语义分类、跨语言（英文 / 粤语 / 闽南语等）支持、`hostility_toward_other` 新 enum、`provocation` 语义边界澄清，均需独立 DEC + 独立 frozen-exception ledger（若再次触及 frozen path）。
    Pre-authorises no subsequent work package; expanding to real-user corpora, introducing an LLM-based semantic classifier, adding cross-language support (English / Cantonese / Hokkien / etc.), introducing a `hostility_toward_other` enum value, or clarifying the `provocation` semantic boundary all require a fresh DEC and a fresh frozen-exception ledger (if frozen-path is touched again).

## DEC-075 — HIMO Core Runtime TUI Phase 1 Code Landing Authorization (WP-A5-PHASE-1-DEC)

- 决策：WP-A5-DOC-ARCHIVE-IMPLEMENT（`a598c02`）已把 HIMO Core Runtime TUI Phase 0 设计归档为 `Docs/50_HIMO_Core_Runtime_TUI_Design_Memo_zh.md`（Operational · Design Memo · Non-frozen；Applicable Base `a598c02`）。Doc 50 §1.1 invariants + §10 Phase 1 row + §11.1 候选 1 + §12 R-A5-1 一致指出：himo-tui Phase 1 prototype 拟落点 `src/tools/tui/`，且 Phase 1 IMPLEMENT 启动前需 owner DEC 显式松绑 "不修改 `src/**`" 限制。本 DEC-075 完成这一治理拍板，授权事项严格限定如下：(1) 代码落点 = `src/tools/tui/`（src/tools/ 当前 13 个 .ts 单文件、零子目录；DEC-075 同时定调 "`src/tools/` 准许加 module-scoped 子目录" 作为通用先例）；(2) entry = `src/tools/tui/index.ts`；(3) 运行命令 = `tsx src/tools/tui/index.ts --target http://127.0.0.1:8891`（`tsx` 已在 `package.json` devDependencies，`package.json` byte-equivalent）；(4) v1 strictly **read-only** — 仅 HTTP `GET` + WS `debug_snapshot` schema pull，零 mutation；(5) **zero new npm dependency** — Phase 1 prototype 裸 Node + ANSI escape，任何 `blessed` / `blessed-contrib` / `ink` / `terminal-kit` / `chalk` / `neo-blessed` 引入留待 Phase 4 独立新 DEC。本 DEC 自身**不**实施 Phase 1 代码（**不**创建 `src/tools/tui/` 任何文件）；实施由后续 WP-A5-PHASE-1-IMPLEMENT 负责，启动需 owner 显式 kickoff。本 DEC 自身**不**触 `FROZEN_PATTERNS`（`src/tools/` 不在 `scripts/joi-after-action-gate.sh:44-81` 32 条 frozen pattern 内）；因此**不**创建 frozen-exception ledger（与 DEC-052 / DEC-060 / DEC-061 / DEC-072 / DEC-073 / DEC-074 的结构性差异之一）。
  Decision: WP-A5-DOC-ARCHIVE-IMPLEMENT (`a598c02`) archived the HIMO Core Runtime TUI Phase 0 design as `Docs/50_HIMO_Core_Runtime_TUI_Design_Memo_zh.md` (Operational · Design Memo · Non-frozen; Applicable Base `a598c02`). Doc 50 §1.1 invariants, §10 Phase 1 row, §11.1 candidate 1, and §12 R-A5-1 jointly indicate that the himo-tui Phase 1 prototype is to land at `src/tools/tui/`, and that Phase 1 IMPLEMENT may not start until an owner DEC explicitly lifts the "do NOT modify `src/**`" constraint set by the WP-A5-DOC-ARCHIVE-IMPLEMENT kickoff. This DEC-075 makes that governance call, with authorisation strictly limited to: (1) code landing = `src/tools/tui/` (src/tools/ currently holds 13 single-file utilities with zero subdirectories; DEC-075 simultaneously establishes "`src/tools/` MAY hold module-scoped subdirectories" as a general precedent); (2) entry = `src/tools/tui/index.ts`; (3) runtime command = `tsx src/tools/tui/index.ts --target http://127.0.0.1:8891` (`tsx` is already in `package.json` devDependencies; `package.json` stays byte-equivalent); (4) v1 strictly **read-only** — only HTTP `GET` plus WS `debug_snapshot` schema pull, zero mutation; (5) **zero new npm dependency** — the Phase 1 prototype must use bare Node + ANSI escape codes; any introduction of `blessed` / `blessed-contrib` / `ink` / `terminal-kit` / `chalk` / `neo-blessed` is deferred to a future Phase 4 standalone DEC. This DEC itself does NOT implement any Phase 1 code (does NOT create any file under `src/tools/tui/`); implementation is the job of the subsequent WP-A5-PHASE-1-IMPLEMENT, which still requires an explicit owner kickoff. This DEC itself does NOT touch `FROZEN_PATTERNS` (`src/tools/` is NOT in the 32-pattern `scripts/joi-after-action-gate.sh:44-81` frozen set); therefore it does NOT create a frozen-exception ledger (one of the structural differences from DEC-052 / DEC-060 / DEC-061 / DEC-072 / DEC-073 / DEC-074).
- 接受的设计选择：
  Accepted design choices:
  - `src/tools/tui/` 为唯一允许落点。Doc 50 §11.2 两个备选 — 候选 2 `tui/`（仓内顶级新目录）与候选 3 `scripts/tui/` — 在本 DEC 显式拒绝：候选 2 需新建顶级目录，仓库结构变更代价大；候选 3 `scripts/` 历史只放 bash 脚本，引入 TS 需评估 tsconfig include。`src/tools/tui/` 与既有 13 个 src/tools/*.ts dev-only utility 同档归类，`tsc -p tsconfig.json` 默认 include `src/**/*.ts` 自动覆盖，无需改 `tsconfig.json`。
    `src/tools/tui/` is the sole authorised landing location. Doc 50 §11.2 lists two alternatives — candidate 2 `tui/` (a new top-level directory) and candidate 3 `scripts/tui/` — and this DEC rejects both: candidate 2 would force the addition of a new top-level directory, a heavier repository-structure change; candidate 3 `scripts/` has historically held only bash scripts, so introducing TS there would require a tsconfig-include evaluation. `src/tools/tui/` is classified alongside the 13 existing `src/tools/*.ts` dev-only utilities and is automatically picked up by the default `tsc -p tsconfig.json` `src/**/*.ts` include, so `tsconfig.json` stays byte-equivalent.
  - **zero new npm dependency** 是硬约束。Doc 50 §7 / §11.4 已论证：6 区域 ANSI 直绘 ~600–800 行 TS 即可跑通 mock；裸 `\x1b[…m` 已足够；任何依赖引入留待 Phase 4 独立 DEC 评估 supply chain / 维护活跃度 / install size / type quality（`blessed` 主仓 chjj/blessed 8 年无活动、社区 fork `neo-blessed` 在维护、`blessed-contrib` 仍维护这三件事的 trade-off 由 Phase 4 DEC 拍板）。
    **Zero new npm dependency** is a hard constraint. Doc 50 §7 / §11.4 already argued: ~600–800 lines of TS over bare ANSI is enough to bring up the 6-zone mock; raw `\x1b[…m` sequences suffice; any dependency introduction is deferred to a standalone Phase 4 DEC that will evaluate supply chain, maintenance activity, install size, and type quality (the trade-off among `blessed`'s chjj/blessed mainline being 8 years inactive, the community `neo-blessed` fork being maintained, and `blessed-contrib` still being maintained will be decided by the Phase 4 DEC).
  - **v1 strictly read-only** 是硬约束。Doc 50 §1.1 invariant 与 §9 安全边界已锁定：HTTP method 仅 `GET`（任何 `POST` / `PUT` / `DELETE` / `PATCH` 在 TUI 实现中**物理不存在** code path）；WS outbound 仅 `debug_snapshot` pull（schema 已 zod 锁定于 `src/websocket/protocol.ts:60-66`，**不**扩 protocol）+ 默认 ping/pong；禁止任何 `start_session` / `audio_chunk` / `set_mode` / `inject_text` / `barge_in` mutation message。
    **v1 strictly read-only** is a hard constraint. Doc 50 §1.1 invariant and §9 security boundary already lock: HTTP method only `GET` (no `POST` / `PUT` / `DELETE` / `PATCH` code path may physically exist in the TUI implementation); WS outbound only `debug_snapshot` pull (the schema is already zod-locked at `src/websocket/protocol.ts:60-66`; the protocol is NOT extended) plus default ping/pong; any `start_session` / `audio_chunk` / `set_mode` / `inject_text` / `barge_in` mutation message is forbidden.
  - Phase 1 数据来源仅用 TUI 进程内置 JSON fixture，**不**连 runtime（HTTP polling 落到 Phase 2；WS pull 落到 Phase 3）。这是 Doc 50 §10 Phase 1 row 的精确语义。
    Phase 1 data sources are limited to in-process JSON fixtures inside the TUI; the TUI does NOT yet connect to the runtime (HTTP polling is Phase 2; WS pull is Phase 3). This matches the precise semantics of Doc 50 §10 Phase 1 row.
  - 启动 attestation 与 redaction：TUI 启动时**必须**首行打印 `READ-ONLY MODE v1 · no POST · no inject · no mutation`，并写入首次内部 snapshot；log file 默认**不**写盘，显式 `--log-file` 启动参才写；写时 sessionId / turnId redacted（末尾 6 char + 前缀截断）；TUI 进程**不**读 `OPENROUTER_API_KEY` 等 secret env，只读 `JOI_TUI_TARGET` / `JOI_TUI_LABEL` 等无 secret 变量。
    Boot attestation and redaction: the TUI MUST print `READ-ONLY MODE v1 · no POST · no inject · no mutation` as the very first stdout line at boot and write that line into its first internal snapshot; the log file is NOT written by default, only the explicit `--log-file` startup flag enables it; when written, sessionId / turnId fields are redacted (last 6 chars + prefix truncation); the TUI process MUST NOT read secret env vars such as `OPENROUTER_API_KEY` — it only reads non-secret env such as `JOI_TUI_TARGET` / `JOI_TUI_LABEL`.
  - Phase 2 / Phase 3 范围在本 DEC §Lifecycle 中**预声明而非预授权**：保持同 `src/tools/tui/` 落点 + 同 zero-new-dep + 同 read-only；Phase 2 / 3 IMPLEMENT commit 仍需 owner 显式 kickoff（**不**预授权 commit）。Phase 4 **必须**开新 DEC（依赖引入 / blessed-contrib 评估）；Phase 5 **必须**开新 DEC + 可能新 frozen-exception ledger（如触 frozen-path 或新增 mutation code path）。
    Phase 2 / Phase 3 scopes are **pre-declared but NOT pre-authorised** in §Lifecycle of this DEC: they keep the same `src/tools/tui/` landing, the same zero-new-dependency rule, and the same read-only posture; the Phase 2 / 3 IMPLEMENT commit still requires an explicit owner kickoff (no commit is pre-authorised). Phase 4 MUST open a fresh DEC (dependency introduction / blessed-contrib evaluation); Phase 5 MUST open a fresh DEC plus possibly a fresh frozen-exception ledger (if frozen-path is touched or a mutation code path is introduced).
- 范围与文件清单：
  Scope and file inventory:
  - 修改 `DECISION_LOG.md`：追加本 DEC-075 entry（7-section bilingual structure，位于 DEC-074 之后；DEC-074 entry body byte-equivalent）。
    Modifies `DECISION_LOG.md`: appends this DEC-075 entry (7-section bilingual structure, positioned after DEC-074; the DEC-074 entry body stays byte-equivalent).
  - 修改 `CHANGELOG.md`：在 Unreleased 顶部追加 `chore(governance): authorize WP-A5 himo-tui Phase 1 code landing in src/tools/tui/ (DEC-075)` 一段，详尽展开本 DEC 授权范围、解锁的限制（kickoff "不修改 src/**" 在本 DEC 范围下被 src/tools/tui/ 局部解锁）、仍然钉死的禁止项、与 Doc 50 §10 / §11.1 / §12 R-A5-1 的引用关系、后续 WP-A5-PHASE-1-IMPLEMENT 占位声明。
    Modifies `CHANGELOG.md`: prepends a `chore(governance): authorize WP-A5 himo-tui Phase 1 code landing in src/tools/tui/ (DEC-075)` entry under Unreleased detailing the authorised scope, the constraint locally lifted (the kickoff "do NOT modify `src/**`" is locally lifted only for `src/tools/tui/`), the remaining pinned-down prohibitions, the references to Doc 50 §10 / §11.1 / §12 R-A5-1, and the WP-A5-PHASE-1-IMPLEMENT placeholder.
  - 修改 `WORKING_ON.md`：Active 翻转为 WP-A5-PHASE-1-DEC（baseline `a598c02`）；Queued 新增 WP-A5-PHASE-1-IMPLEMENT 占位（DEC-075 落地后由 owner kickoff 启动）；Recently Completed 顶部追加 WP-A5-DOC-ARCHIVE-IMPLEMENT 与 WP-A5-PHASE-1-DEC-PREP；最后更新行刷新。
    Modifies `WORKING_ON.md`: Active flips to WP-A5-PHASE-1-DEC (baseline `a598c02`); Queued adds WP-A5-PHASE-1-IMPLEMENT placeholder (kickoff required after DEC-075 lands); Recently Completed prepends WP-A5-DOC-ARCHIVE-IMPLEMENT and WP-A5-PHASE-1-DEC-PREP; the header `最后更新 / Last update` line is refreshed.
  - **不**新建 `Docs/51_*` 或任何 Doc 文件；**不**修改 `Docs/DOC_MANIFEST.json`（DOC_MANIFEST 只列 `Docs/`，`DECISION_LOG.md` 不入 manifest）。
    Does NOT create `Docs/51_*` or any new Doc file; does NOT modify `Docs/DOC_MANIFEST.json` (DOC_MANIFEST only registers `Docs/` entries; `DECISION_LOG.md` is not in the manifest).
  - **不**新建 `scripts/gate/frozen-exceptions/DEC-075_*.txt`：`src/tools/tui/` 不在 `FROZEN_PATTERNS` 内。
    Does NOT create `scripts/gate/frozen-exceptions/DEC-075_*.txt`: `src/tools/tui/` is not within `FROZEN_PATTERNS`.
  - **不**创建 `src/tools/tui/` 任何文件；**不**写一行 TUI 代码（Phase 1 实施由 WP-A5-PHASE-1-IMPLEMENT 负责，启动需 owner kickoff）。
    Does NOT create any file under `src/tools/tui/`; does NOT write a single line of TUI code (Phase 1 implementation is the responsibility of WP-A5-PHASE-1-IMPLEMENT, which requires an owner kickoff to start).
- 非主张（non-claims）：
  Non-claims:
  - 本 DEC **不**预授权安装、构建或运行任何 TUI 代码；**不**预授权 owner kickoff 之外的 Phase 1 IMPLEMENT。
    Does NOT pre-authorise installing, building, or running any TUI code; does NOT pre-authorise Phase 1 IMPLEMENT outside of an explicit owner kickoff.
  - 本 DEC **不**修改 `src/types.ts` / `src/providers/interfaces.ts`（permanently frozen）。
    Does NOT modify `src/types.ts` / `src/providers/interfaces.ts` (permanently frozen).
  - 本 DEC **不**修改 `src/orchestrator/` / `src/contracts/` / `src/routing/` / `src/duplex/` / `src/emotion/` / `src/memory/` / `src/safety/`（gate frozen paths）；亦**不**为这些路径建立任何新 frozen-exception ledger。
    Does NOT modify `src/orchestrator/` / `src/contracts/` / `src/routing/` / `src/duplex/` / `src/emotion/` / `src/memory/` / `src/safety/` (gate-frozen paths); does NOT create any new frozen-exception ledger for any of them.
  - 本 DEC **不**修改 `src/websocket/` / `src/providers/` / `src/roadshow/` / `src/affect/` / `src/session/` / `src/avatar/` / `src/logging/`（runtime 主线；非 frozen 但本 DEC 范围内不动）。
    Does NOT modify `src/websocket/` / `src/providers/` / `src/roadshow/` / `src/affect/` / `src/session/` / `src/avatar/` / `src/logging/` (runtime mainline; non-frozen but out of this DEC's scope).
  - 本 DEC **不**修改 `public/**`（含 `public/debug.html` 3437 行 byte-equivalent，含 `public/roadshow-simulator.js`）。
    Does NOT modify `public/**` (including the 3437-line `public/debug.html` and `public/roadshow-simulator.js`, both byte-equivalent).
  - 本 DEC **不**修改 `tools/**` / `scripts/**`（gate / build / test 链路 byte-equivalent；`scripts/joi-after-action-gate.sh` byte-equivalent）。
    Does NOT modify `tools/**` / `scripts/**` (the gate / build / test pipeline stays byte-equivalent; `scripts/joi-after-action-gate.sh` byte-equivalent).
  - 本 DEC **不**修改 `package.json` / `package-lock.json` / `tsconfig.json` / 任何依赖；**不**新增 import path；**不**新增 env var；**不**新增 fetch / WebSocket / localStorage / 磁盘写 / 外部网络请求。
    Does NOT modify `package.json` / `package-lock.json` / `tsconfig.json` / any dependency; does NOT add any import path, env var, fetch / WebSocket / localStorage / disk-write / outbound network call.
  - 本 DEC **不**新增任何 HTTP / WebSocket endpoint；**不**修改 `RoadshowSignal` schema；**不**修改 `ServerMessage` / `ClientMessage` / WebSocket envelope / Unity-facing avatar control packet。
    Does NOT add any HTTP / WebSocket endpoint; does NOT modify `RoadshowSignal` schema, `ServerMessage`, `ClientMessage`, WebSocket envelope, or the Unity-facing avatar control packet.
  - 本 DEC **不**预授权发任何 `POST`；**不**预授权发任何 mutation WS message（`start_session` / `audio_chunk` / `set_mode` / `inject_text` / `barge_in` 等）。
    Does NOT pre-authorise any `POST`; does NOT pre-authorise any mutation WS message (`start_session` / `audio_chunk` / `set_mode` / `inject_text` / `barge_in`, etc.).
  - 本 DEC **不**预授权送 roadshow signal；**不**预授权切换 mode；**不**预授权重置 session；**不**预授权写任何 artifact 到 `artifacts/**`。
    Does NOT pre-authorise sending a roadshow signal, switching mode, resetting a session, or writing any artifact under `artifacts/**`.
  - 本 DEC **不**预授权读 `process.env` 中的 secret（如 `OPENROUTER_API_KEY`）；只授权读 `JOI_TUI_TARGET` / `JOI_TUI_LABEL` 等无 secret env。
    Does NOT pre-authorise reading secrets from `process.env` (e.g. `OPENROUTER_API_KEY`); only authorises reading non-secret env such as `JOI_TUI_TARGET` / `JOI_TUI_LABEL`.
  - 本 DEC **不**预授权连 camera / mic / depth sensor / 心率 / GSR / AVFoundation / Vision / CoreML / HealthKit / Photos / ARKit / Xcode 任何 Apple 私有接口。
    Does NOT pre-authorise connecting to camera / mic / depth sensor / heart rate / GSR / AVFoundation / Vision / CoreML / HealthKit / Photos / ARKit / Xcode — any Apple private surface.
  - 本 DEC **不**修改 frozen docs（Doc 01–26 / 17 / 24 / 26）；**不**修改 Doc 44 / 46 / 48 / 49 / 50；**不**修改 `Docs/DOC_MANIFEST.json` 中既有 entry 任何字段。
    Does NOT modify frozen docs (Doc 01–26 / 17 / 24 / 26); does NOT modify Doc 44 / 46 / 48 / 49 / 50; does NOT modify any existing field of any entry inside `Docs/DOC_MANIFEST.json`.
  - 本 DEC **不**触 untracked Walla WEM Manus report（`Docs/Manus_Reports/Walla …WEM…蓝图.md`）。
    Does NOT touch the owner-locked untracked Walla WEM Manus report under `Docs/Manus_Reports/`.
  - 本 DEC **不**直接编辑 Google Drive mirror（mirror 由 canonical repo refresh）。
    Does NOT directly edit the Google Drive mirror (the mirror refreshes from the canonical repo).
  - 本 DEC **不**触 HIMO-KL-JOI runtime（port 8891 仍 listening）；**不**触 OPC container。
    Does NOT touch the HIMO-KL-JOI runtime (port 8891 stays listening); does NOT touch the OPC container.
  - 本 DEC **不**修改 `.cursor/rules/**` / `Tasks/**`。
    Does NOT modify `.cursor/rules/**` / `Tasks/**`.
  - 本 DEC **不**复用 / **不**扩张任何既有 frozen-exception ledger（DEC-052 / DEC-060 / DEC-061 / DEC-072 / DEC-073 / DEC-074 byte-equivalent）。
    Does NOT reuse or expand any pre-existing frozen-exception ledger (DEC-052 / DEC-060 / DEC-061 / DEC-072 / DEC-073 / DEC-074 stay byte-equivalent).
  - 本 DEC **不**预授权 Phase 2 / 3 IMPLEMENT 启动（commit 仍需 owner kickoff，即使 Phase 2 / 3 范围已在 §Lifecycle 预声明）；**不**预授权 Phase 4 依赖引入；**不**预授权 Phase 5 mutation actions。
    Does NOT pre-authorise Phase 2 / 3 IMPLEMENT to start (the commit still requires an owner kickoff even though Phase 2 / 3 scope is pre-declared in §Lifecycle); does NOT pre-authorise Phase 4 dependency introduction; does NOT pre-authorise Phase 5 mutation actions.
- Frozen-path impact：
  Frozen-path impact:
  - `src/tools/` 整目录**不**在 `scripts/joi-after-action-gate.sh:44-81` `FROZEN_PATTERNS` 内。`FROZEN_PATTERNS` 当前列：`Docs/00_SOURCE_OF_TRUTH.md` + `Docs/01_` … `Docs/26_` + `src/types.ts` + `src/providers/interfaces.ts` + `src/orchestrator/` + `src/contracts/` + `src/routing/` + `src/duplex/` + `src/emotion/` + `src/memory/` + `src/safety/`，共 32 条 pattern；`src/tools/` 与 `src/tools/tui/` 均不命中任何 pattern。
    `src/tools/` as a whole is NOT in `FROZEN_PATTERNS` at `scripts/joi-after-action-gate.sh:44-81`. The current `FROZEN_PATTERNS` set is: `Docs/00_SOURCE_OF_TRUTH.md` + `Docs/01_` through `Docs/26_` + `src/types.ts` + `src/providers/interfaces.ts` + `src/orchestrator/` + `src/contracts/` + `src/routing/` + `src/duplex/` + `src/emotion/` + `src/memory/` + `src/safety/` — 32 patterns in total; neither `src/tools/` nor `src/tools/tui/` matches any of them.
  - 因此 DEC-075 **不**需要 frozen-exception ledger；**不**需要设置 `JOI_FROZEN_EXCEPTION` 环境变量。这是 DEC-075 与 DEC-052 / DEC-060 / DEC-061 / DEC-072 / DEC-073 / DEC-074 的结构性差异。
    Therefore DEC-075 does NOT require a frozen-exception ledger and does NOT require the `JOI_FROZEN_EXCEPTION` env var. This is the structural difference between DEC-075 and DEC-052 / DEC-060 / DEC-061 / DEC-072 / DEC-073 / DEC-074.
  - 本 DEC 本身**不**修改任何 frozen-path 文件：仅修改 `DECISION_LOG.md` + `CHANGELOG.md` + `WORKING_ON.md`，三者均不在 `FROZEN_PATTERNS` 内。
    This DEC itself does NOT modify any frozen-path file: it only modifies `DECISION_LOG.md` + `CHANGELOG.md` + `WORKING_ON.md`, none of which is inside `FROZEN_PATTERNS`.
  - 未来 WP-A5-PHASE-1-IMPLEMENT / WP-A5-PHASE-2-IMPLEMENT / WP-A5-PHASE-3-IMPLEMENT 在 `src/tools/tui/**` 下新建文件时**亦不需要** frozen-exception；gate 对 `src/tools/tui/**` 直接放行。Phase 4 如引入 npm dep（触 `package.json` — 非 `FROZEN_PATTERNS` 但 owner 严格限制锁死），需独立新 DEC；Phase 5 如触 frozen-path 或新增 mutation code path，须独立新 DEC + 可能新 frozen-exception ledger。
    Future WP-A5-PHASE-1-IMPLEMENT / WP-A5-PHASE-2-IMPLEMENT / WP-A5-PHASE-3-IMPLEMENT, when creating files under `src/tools/tui/**`, also do NOT require a frozen-exception; the gate will let `src/tools/tui/**` through directly. Phase 4, if it introduces an npm dependency (which touches `package.json` — not in `FROZEN_PATTERNS` but pinned by an owner strict limit), requires a fresh standalone DEC; Phase 5, if it touches frozen-path or introduces a mutation code path, requires a fresh DEC plus possibly a fresh frozen-exception ledger.
- References：
  References:
  - `Docs/50_HIMO_Core_Runtime_TUI_Design_Memo_zh.md` — Operational · Design Memo · Non-frozen；Applicable Base `a598c02`；DEC-075 是 Doc 50 §1.1 invariants + §10 Phase 1 row + §11.1 候选 1 + §12 R-A5-1 的正式 owner-DEC 拍板。
    `Docs/50_HIMO_Core_Runtime_TUI_Design_Memo_zh.md` — Operational · Design Memo · Non-frozen; Applicable Base `a598c02`; DEC-075 is the formal owner-DEC ratification of Doc 50 §1.1 invariants, §10 Phase 1 row, §11.1 candidate 1, and §12 R-A5-1.
  - WP-A5-DOC-ARCHIVE-IMPLEMENT (`a598c02`, `docs(observability): add Doc 50 HIMO Core Runtime TUI design memo`) — 前置 commit；DEC-075 baseline 父提交。
    WP-A5-DOC-ARCHIVE-IMPLEMENT (`a598c02`, `docs(observability): add Doc 50 HIMO Core Runtime TUI design memo`) — prerequisite commit; DEC-075's baseline parent commit.
  - WP-A5-TERMINAL-OBSERVABILITY-CONSOLE-DESIGN (plan-mode review, 2026-05-26) — Opus 给 owner 的 N-1..N-4 选项评估；owner 选定 N-1 → 归档为 Doc 50；DEC-075 是 N-1 路径的 Phase 1 解锁后续。
    WP-A5-TERMINAL-OBSERVABILITY-CONSOLE-DESIGN (plan-mode review, 2026-05-26) — the N-1..N-4 option evaluation Opus presented to the owner; the owner selected N-1, which became Doc 50; DEC-075 is the subsequent Phase 1 unlock on the N-1 path.
  - DEC-052 / DEC-060 / DEC-061 / DEC-072 / DEC-073 / DEC-074 — 既有 frozen-exception ledger 全部 byte-equivalent；DEC-075 **不**复用、**不**扩张其中任一。
    DEC-052 / DEC-060 / DEC-061 / DEC-072 / DEC-073 / DEC-074 — the existing frozen-exception ledgers stay byte-equivalent; DEC-075 does NOT reuse or expand any of them.
  - Doc 48 / Doc 49 — WP-A4 Apple Bridge Roadshow Round 1 / Round 2 历史记录；DEC-075 与 WP-A4 跑道平行，**不**修改 Doc 48 / 49。
    Doc 48 / Doc 49 — historical records of the WP-A4 Apple Bridge Roadshow Round 1 / Round 2; DEC-075 runs on a separate track from WP-A4 and does NOT modify Doc 48 / 49.
  - `scripts/joi-after-action-gate.sh:44-81` (FROZEN_PATTERNS) + `src/websocket/protocol.ts:60-66` (debugSnapshotSchema) + `src/roadshow/roadshowSignalIngester.ts` (MAX_HISTORY=5 ring buffer) — 三个 source-of-truth 锚点；DEC-075 引用但**不**修改。
    `scripts/joi-after-action-gate.sh:44-81` (FROZEN_PATTERNS) + `src/websocket/protocol.ts:60-66` (debugSnapshotSchema) + `src/roadshow/roadshowSignalIngester.ts` (`MAX_HISTORY=5` ring buffer) — three source-of-truth anchors; DEC-075 references them but does NOT modify any of them.
- Lifecycle：
  Lifecycle:
  - Owner 在 chat 中以 `进入 WP-A5-PHASE-1-DEC` 启动本 WP（2026-05-26 22:37 UTC+8），原始 kickoff 显式列出 12 项严格限制（不实现 TUI 代码、不修改 src/tools/tui/、不修改 runtime、不修改 package.json / lockfile、不引入 npm dep、不发 roadshow signal、不触 HIMO-KL-JOI runtime、不触 OPC container、不触 Walla WEM untracked report、不直接编辑 Google Drive mirror、不修改 frozen docs、DEC/Docs 文档更新前必须先检查项目规范）。Opus 完成 plan-only 十节方案（含 read-only 探查：DECISION_LOG 模板 / frozen-exceptions ledger 命名 / src/tools 现状 / docs-freeze-protection.mdc 锚 / FROZEN_PATTERNS 32 条），提出 10 个默认建议；owner 回复 `进入 WP-A5-PHASE-1-DEC-IMPLEMENT, defaults ok` 拍板全部默认。
    The owner started this WP in chat with `进入 WP-A5-PHASE-1-DEC` (2026-05-26 22:37 UTC+8); the original kickoff explicitly listed 12 strict limits (no TUI code, no changes to src/tools/tui/, no runtime changes, no package.json / lockfile changes, no new npm dep, no roadshow signal, no touching the HIMO-KL-JOI runtime, no touching the OPC container, no touching the untracked Walla WEM report, no direct edit of the Google Drive mirror, no modification of frozen docs, and DEC / Docs updates must first check project conventions). Opus produced a plan-only 10-section proposal (including a read-only audit covering the DECISION_LOG template, the frozen-exceptions ledger naming, the current state of src/tools/, the docs-freeze-protection.mdc anchor, and the 32-pattern FROZEN_PATTERNS list) and proposed 10 defaults; the owner replied `进入 WP-A5-PHASE-1-DEC-IMPLEMENT, defaults ok`, accepting all defaults.
  - 本 DEC commit message：`chore(governance): authorize WP-A5 himo-tui Phase 1 code landing in src/tools/tui/ (DEC-075)`。
    This DEC's commit message: `chore(governance): authorize WP-A5 himo-tui Phase 1 code landing in src/tools/tui/ (DEC-075)`.
  - 本 DEC 的 baseline 父提交是 `a598c02`（WP-A5-DOC-ARCHIVE-IMPLEMENT Doc 50 commit）；前置链路：WP-A5-TERMINAL-OBSERVABILITY-CONSOLE-DESIGN plan-mode review → WP-A5-DOC-ARCHIVE-IMPLEMENT `a598c02` (Doc 50) → DEC-075 本 commit (governance authorization)。
    This DEC's baseline parent commit is `a598c02` (the WP-A5-DOC-ARCHIVE-IMPLEMENT Doc 50 commit); prerequisite chain: WP-A5-TERMINAL-OBSERVABILITY-CONSOLE-DESIGN plan-mode review → WP-A5-DOC-ARCHIVE-IMPLEMENT `a598c02` (Doc 50) → DEC-075 (this commit, governance authorization).
  - 本 DEC **不**预授权任何后续 work package 的 commit。WP-A5-PHASE-1-IMPLEMENT 启动需 owner 显式 kickoff（即使本 DEC 已声明 Phase 1 范围）；WP-A5-PHASE-2-IMPLEMENT / WP-A5-PHASE-3-IMPLEMENT 启动同样需 owner kickoff（即使 Phase 2 / 3 范围已在本 DEC §Accepted design choices 预声明）。WP-A5-PHASE-4-DEC（依赖引入评估）**必须**独立新 DEC；WP-A5-PHASE-5-DEC（mutation actions 评估）**必须**独立新 DEC + 可能新 frozen-exception ledger。
    This DEC pre-authorises no subsequent work-package commit. WP-A5-PHASE-1-IMPLEMENT requires an explicit owner kickoff (even though Phase 1 scope is already declared in this DEC); WP-A5-PHASE-2-IMPLEMENT / WP-A5-PHASE-3-IMPLEMENT likewise require an owner kickoff (even though Phase 2 / 3 scope is pre-declared in §Accepted design choices). WP-A5-PHASE-4-DEC (dependency introduction evaluation) MUST be a standalone new DEC; WP-A5-PHASE-5-DEC (mutation-actions evaluation) MUST be a standalone new DEC plus possibly a fresh frozen-exception ledger.
  - 本 DEC commit 由 owner key (`~/.ssh/id_ed25519`, `joi-agent-vps`) + `GIT_SSH_COMMAND` + direct `git@github.com:yokdesign/Joi_Prototype.git` URL 路径 push（沿用 Doc 48 / 49 / 50 SSH workaround；home-agent 容器 `~/.ssh/config` 中 `github-joi` 别名指向 read-only deploy key，gate 内 `git push origin main` 会被 GitHub 拒，故走 direct hostname workaround）。
    This DEC's commit is pushed via the owner key (`~/.ssh/id_ed25519`, `joi-agent-vps`) plus `GIT_SSH_COMMAND` plus a direct `git@github.com:yokdesign/Joi_Prototype.git` URL (continuing the Doc 48 / 49 / 50 SSH workaround; the home-agent container `~/.ssh/config` maps the `github-joi` alias to a read-only deploy key, so the in-gate `git push origin main` is rejected by GitHub and the direct-hostname workaround is required).

## DEC-076 — HIMO-KL-JOI Sole Engineering Source of Truth Realign (CHORE-GOV-01)

- 决策：本 DEC 正式确立 **HIMO-KL-JOI VPS 上的 `/home/agent/Joi_Prototype`** 为 Joi / HIMO 项目唯一工程真相（sole engineering source of truth）。所有其它存在（GitHub `origin/main` private repo / Win11 PC 上的 `K:\JOI\JoiPrototype_canonical` clone / MacBook Pro 与 MacBook Air clone / Manus sandbox `/home/ubuntu/Joi_Prototype` / Google Drive `L:\My Drive\JOI_Canonical_Docs_Mirror`）全部为 **mirror / worker / backup**，**不**与 canonical 等价、**不**承担"事实源"职能。Win11 Cursor 在本会话上下文中是 **remote SSH 操作界面**（remote operating surface），通过 SSH 直接操作 HIMO-KL-JOI 上的 canonical working tree；Win11 本地 `K:\JOI\JoiPrototype_canonical` 副本是 mirror / worker（即便目录名历史保留 `_canonical` 字样，亦不改变其 mirror 性质）。本 DEC 同时**显式 supersede** DEC-051 第二句中 "GitHub `origin/main` 仍是 canonical code source；Google Drive mirror 仍是只读 mirror" 的旧表述 — DEC-051 第一句（"Malaysia Premium 升格为 primary dev VPS；JP VPS 降为 legacy / fallback"）继续有效，第二句关于 GitHub canonical 角色的措辞由本 DEC-076 取代。
  Decision: this DEC formally establishes **`/home/agent/Joi_Prototype` on the HIMO-KL-JOI VPS** as the sole engineering source of truth for the Joi / HIMO project. All other presences (GitHub `origin/main` private repo, the Win11 PC clone at `K:\JOI\JoiPrototype_canonical`, MacBook Pro and MacBook Air clones, the Manus sandbox at `/home/ubuntu/Joi_Prototype`, and the Google Drive mirror at `L:\My Drive\JOI_Canonical_Docs_Mirror`) are **mirrors / workers / backups** — they are NOT equivalent to canonical and do NOT serve as a "source of truth". Win11 Cursor in this session's context is a **remote SSH operating surface** that operates directly on the canonical working tree on HIMO-KL-JOI; the Win11-local `K:\JOI\JoiPrototype_canonical` clone is a mirror / worker (the directory name historically retains the `_canonical` suffix, but that does not change its mirror status). This DEC also **explicitly supersedes** the second clause of DEC-051 — "GitHub `origin/main` 仍是 canonical code source；Google Drive mirror 仍是只读 mirror" — DEC-051's first clause (Malaysia Premium becomes primary dev VPS; JP VPS becomes legacy / fallback) remains in force; only the GitHub-canonical wording in the second clause is replaced by DEC-076.
- 接受的设计选择：
  Accepted design choices:
  - **HIMO-KL-JOI 正式技术别名定义** (per D-8): "HIMO-KL-JOI" = owner-given engineering alias for the Malaysia Premium VPS hosting `/home/agent/Joi_Prototype`. 本别名从本 DEC 起作为仓内正式术语使用；既有 "JP VPS" / "primary dev VPS (Malaysia Premium)" 等措辞在后续 chore 中逐步切换为 "HIMO-KL-JOI VPS"。frozen Doc 25 / Doc 45 正文**不动**（per D-7）；通过本 DEC supersede + 后续 footnote 引用解决。
    **HIMO-KL-JOI formal alias definition** (per D-8): "HIMO-KL-JOI" = owner-given engineering alias for the Malaysia Premium VPS hosting `/home/agent/Joi_Prototype`. From this DEC onwards, "HIMO-KL-JOI" is the canonical in-repo term; existing wording such as "JP VPS" / "primary dev VPS (Malaysia Premium)" will be migrated to "HIMO-KL-JOI VPS" in subsequent chores. Frozen Doc 25 / Doc 45 bodies are NOT touched (per D-7); they are addressed via this DEC's supersede plus subsequent footnote references.
  - **角色矩阵（role matrix）**：单一 canonical + 一组 mirrors / workers / backups。
    Single canonical + a set of mirrors / workers / backups:
    - **Canonical**: HIMO-KL-JOI VPS `/home/agent/Joi_Prototype`（sole source of truth；唯一事实源；唯一 `npm run` / `gate verify` / `git commit` 的权威 working tree）
    - **Mirror (sync channel)**: GitHub `origin/main` private repo `git@github.com:yokdesign/Joi_Prototype.git`（CI / cross-worker sync / web-UI browsing；非 canonical；不承担"事实源"职能）
    - **Worker (remote operating surface)**: Win11 Cursor / Remote SSH（owner 主控台；通过 SSH 直连 HIMO-KL-JOI 编辑 canonical；本身不是本地 canonical）
    - **Worker (Win11 local clone)**: `K:\JOI\JoiPrototype_canonical`（Win11 本地 mirror clone；与 GitHub mirror 同等级；目录名 `_canonical` 仅为历史命名，不改变其 mirror 性质）
    - **Worker (MacBook Pro / MacBook Air)**: 各自 local clone（Apple Bridge / docs polish 用途；mirror 性质）
    - **Worker (Manus sandbox)**: `/home/ubuntu/Joi_Prototype`（Manus 专用 sandbox；通过 GitHub mirror 与 canonical 同步）
    - **Backup**: Google Drive `L:\My Drive\JOI_Canonical_Docs_Mirror`（read-only mirror；路径名历史保留 "Canonical" 字样但**不**是 canonical）
  - **"GitHub canonical mirror entry" 术语定义**（per Plan §4 N-1）：在 `CHANGELOG.md` / Doc 48 / Doc 49 / `DOC_MANIFEST.json` 中已出现的措辞 "GitHub canonical mirror entry" 指代该 doc 在 canonical HIMO-KL-JOI repo 中**作为某个 off-repo 文档（如 macOS-local handoff）的 archive mirror entry** 而存在。"mirror" 限定的是该 in-repo entry 与其 off-repo 原文 的关系，**不**暗示 GitHub 一侧是 canonical。该术语此后保留沿用。
    "GitHub canonical mirror entry" term definition (per Plan §4 N-1): the phrase as it appears in `CHANGELOG.md`, Doc 48, Doc 49, and `DOC_MANIFEST.json` refers to a doc that exists in the canonical HIMO-KL-JOI repo as an **archive mirror entry for some off-repo document** (e.g. a macOS-local handoff). The word "mirror" qualifies the relationship between the in-repo entry and its off-repo origin; it does NOT imply the GitHub side is canonical. The term remains in use after this DEC.
  - **CHORE-GIT-02 supersede（per D-9）**：本会话此前在 `/home/agent/CHORE-GIT-02_HIMO-KL-JOI_SSH_CHANNEL_GOVERNANCE_2026-05-26.md` 中把 HIMO-KL-JOI 定义为 read-only sync node、把 Win11 / Cursor 视为 canonical write endpoint。该方向**被本 DEC-076 取代**。处理方式：在 CHORE-GIT-02 off-repo memo 末尾**追加 SUPERSEDED 区块**（不删除、不重写正文），显式说明 "post-2026-05-27 owner 纠偏后，HIMO-KL-JOI 是 sole canonical，本 chore 中关于 read-only sync node 的治理结论被 DEC-076 取代"。
    CHORE-GIT-02 supersede (per D-9): an earlier memo in this session, `/home/agent/CHORE-GIT-02_HIMO-KL-JOI_SSH_CHANNEL_GOVERNANCE_2026-05-26.md`, defined HIMO-KL-JOI as a read-only sync node and treated Win11 / Cursor as the canonical write endpoint. That direction is **superseded by this DEC-076**. The handling: append a **SUPERSEDED block** to the end of the CHORE-GIT-02 off-repo memo (without deleting or rewriting the body), explicitly stating that, after the 2026-05-27 owner realignment, HIMO-KL-JOI is the sole canonical and the chore's governance conclusions about a "read-only sync node" are superseded by DEC-076.
  - **SSH 通道 D-10 修正版 C**：`~/.ssh/config` 的最终目标形态是**双别名**：(a) `github-joi-write` 指向 owner-writable key (`~/.ssh/id_ed25519`, fingerprint `SHA256:CLHaHAioWU90M/0gk3QJcU+SQs+dRkNAYAiT9B8uspg joi-agent-vps`)；(b) `github-joi-readonly` 指向 deploy key (`~/.ssh/joi_github_readonly_ed25519`, fingerprint `SHA256:V2u68vjFryjUD854RvAwdEhtsQX4PotUmW7eg489Mng himo-kl-joi-readonly`)，作为 fallback / diagnostics / mirror sync key。同时 `origin` remote URL 切换为 `git@github-joi-write:yokdesign/Joi_Prototype.git`，使后续 `bash scripts/joi-after-action-gate.sh commit` 内的 `git push origin main` 直接走 writable 通道，**不**再需要 `GIT_SSH_COMMAND` + direct URL workaround。本 DEC **仅声明该目标形态**；SSH config 实际改写**不**在 Phase 1 落地（Phase 1 是 markdown / DEC governance core landing），保留为后续独立 chore（候选 `CHORE-GOV-02-SSH-CHANNEL-RENAME-AND-WRITABLE-ORIGIN`）；本 commit 仍沿用 Doc 48 / 49 / 50 / DEC-075 的 owner-key direct-URL push workaround。
    SSH-channel D-10 revised option C: the eventual target shape of `~/.ssh/config` is a **dual-alias** layout: (a) `github-joi-write` pointing to the owner-writable key (`~/.ssh/id_ed25519`, fingerprint `SHA256:CLHaHAioWU90M/0gk3QJcU+SQs+dRkNAYAiT9B8uspg joi-agent-vps`); (b) `github-joi-readonly` pointing to the deploy key (`~/.ssh/joi_github_readonly_ed25519`, fingerprint `SHA256:V2u68vjFryjUD854RvAwdEhtsQX4PotUmW7eg489Mng himo-kl-joi-readonly`), reserved as a fallback / diagnostics / mirror-sync key. The `origin` remote URL is to be switched to `git@github-joi-write:yokdesign/Joi_Prototype.git` so subsequent `git push origin main` inside `bash scripts/joi-after-action-gate.sh commit` flows through the writable channel directly and no longer requires the `GIT_SSH_COMMAND` + direct-URL workaround. This DEC declares only the target shape; the actual `~/.ssh/config` rewrite is **not** part of Phase 1 (Phase 1 is markdown / DEC governance core landing) and is deferred to a follow-up chore (candidate name: `CHORE-GOV-02-SSH-CHANNEL-RENAME-AND-WRITABLE-ORIGIN`); this very commit still uses the Doc 48 / 49 / 50 / DEC-075 owner-key direct-URL push workaround.
  - **Phase 拆分 (per D-6)**: Phase 1 = governance core landing（本 commit；9 files in-repo + 1 off-repo memo SUPERSEDED 区块；硬冲突 HC-1/3/4/5/6/7 全修，软冲突 SC-1/3/4/5 修一部分；新增 DEC-076 + CHANGELOG entry + README canonical pointer + WORKING_ON 刷新）。Phase 2 = secondary cleanup（候选 chore：`CHORE-GOV-01-PHASE-2-SECONDARY-CLEANUP`；待 owner kickoff；范围 SC-2/6/7/8/10 + 可选 `README_DO_NOT_EDIT_HERE.md` + 可选 `Docs/AI_HANDOFF.md` "Malaysia Premium" 用词收尾 + CHORE-GIT-02 完整 audit）。
    Phase split (per D-6): Phase 1 = governance core landing (this commit; 9 in-repo files plus the SUPERSEDED block on the off-repo memo; fixes all hard conflicts HC-1/3/4/5/6/7, plus soft conflicts SC-1/3/4/5; adds the DEC-076 entry, the CHANGELOG entry, the README canonical pointer, and the WORKING_ON refresh). Phase 2 = secondary cleanup (candidate chore `CHORE-GOV-01-PHASE-2-SECONDARY-CLEANUP`, pending owner kickoff; scope SC-2/6/7/8/10, optional `README_DO_NOT_EDIT_HERE.md`, optional `Docs/AI_HANDOFF.md` "Malaysia Premium" wording wrap-up, and a full CHORE-GIT-02 audit).
- 范围与文件清单：
  Scope and file inventory:
  - **修改** `DECISION_LOG.md`：追加本 DEC-076 entry（bilingual 7-section structure；位于 DEC-075 之后；DEC-075 entry body byte-equivalent）。
    Modifies `DECISION_LOG.md`: appends this DEC-076 entry (bilingual 7-section structure, positioned after DEC-075; the DEC-075 entry body stays byte-equivalent).
  - **修改** `Docs/00_SOURCE_OF_TRUTH.md`：在文件开头加 §0 "HIMO-KL-JOI Alias Definition" 命名说明；§1 Canonical Source 中 "JP VPS" → "HIMO-KL-JOI VPS"；新增 §2.5 "Mirrors / Workers / Backups 角色矩阵"。
    Modifies `Docs/00_SOURCE_OF_TRUTH.md`: prepends §0 "HIMO-KL-JOI Alias Definition" naming section; replaces "JP VPS" with "HIMO-KL-JOI VPS" in §1 Canonical Source; adds §2.5 "Mirrors / Workers / Backups role matrix".
  - **修改** `Docs/AI_HANDOFF.md:23`：HC-1 + SC-2 修正 — "GitHub `origin/main` remains the canonical code source" 改为 "GitHub `origin/main` is a mirror / worker / sync channel; HIMO-KL-JOI VPS is the sole canonical." + "primary dev VPS (Malaysia Premium)" → "primary dev VPS (HIMO-KL-JOI, hosted on Malaysia Premium)"。
    Modifies `Docs/AI_HANDOFF.md:23`: HC-1 + SC-2 fix — "GitHub `origin/main` remains the canonical code source" becomes "GitHub `origin/main` is a mirror / worker / sync channel; HIMO-KL-JOI VPS is the sole canonical." Plus "primary dev VPS (Malaysia Premium)" becomes "primary dev VPS (HIMO-KL-JOI, hosted on Malaysia Premium)".
  - **修改** `Docs/AI_WORKFLOW_PROMPTS.md`：HC-3/4/5/6 修正 — §Canonical Source / §Non-Negotiable Rules / §ChatGPT Startup Prompt / §Google Drive Mirror Rule 中把 GitHub Private Repo + Windows local working copy 与 JP VPS 并列为 canonical 的措辞改为单一 canonical = HIMO-KL-JOI VPS；GitHub Private Repo + Windows local + Google Drive 移到 "## Mirrors / Workers / Backups" 新小节。
    Modifies `Docs/AI_WORKFLOW_PROMPTS.md`: HC-3/4/5/6 fix — in §Canonical Source / §Non-Negotiable Rules / §ChatGPT Startup Prompt / §Google Drive Mirror Rule, wording that puts GitHub Private Repo plus Windows local working copy alongside JP VPS as canonical is replaced with a single canonical = HIMO-KL-JOI VPS; GitHub Private Repo + Windows local + Google Drive are moved into a new "## Mirrors / Workers / Backups" subsection.
  - **修改** `.cursor/rules/win11-codex-policy.mdc:102–115`：HC-7 修正 — §4 Google Drive mirror rules 中 "canonical source 是 GitHub `origin/main` 与 VPS" / "Canonical source is GitHub `origin/main` and the VPS repo" 改为 "Canonical source is HIMO-KL-JOI VPS `/home/agent/Joi_Prototype` only. GitHub `origin/main` is a mirror / worker / sync channel. Win11 PC local clone is also a mirror / worker."
    Modifies `.cursor/rules/win11-codex-policy.mdc:102–115`: HC-7 fix — in §4 Google Drive mirror rules, "canonical source is GitHub `origin/main` and the VPS repo" is replaced with "Canonical source is HIMO-KL-JOI VPS `/home/agent/Joi_Prototype` only. GitHub `origin/main` is a mirror / worker / sync channel. Win11 PC local clone is also a mirror / worker."
  - **修改** `Docs/AI_SYNC_WORKFLOW.md:14, 15, 17–18, 21`：SC-3/4/5 修正 — 角色表与 §"重要" 段中 "JP VPS" → "HIMO-KL-JOI VPS"；"主要分发渠道" → "sync channel for CI / Manus / other workers; not canonical"；Cursor / ChatGPT 本地一行拆分为 "Cursor on Win11 connected via Remote SSH → operates on HIMO-KL-JOI canonical directly" 与 "Cursor / ChatGPT operating on their own local clones = working copy / mirror" 两条。
    Modifies `Docs/AI_SYNC_WORKFLOW.md:14, 15, 17–18, 21`: SC-3/4/5 fix — in the role table and the §"重要" note, "JP VPS" becomes "HIMO-KL-JOI VPS"; "主要分发渠道" becomes "sync channel for CI / Manus / other workers; not canonical"; the Cursor / ChatGPT-local row is split into two rows: "Cursor on Win11 via Remote SSH → operates directly on HIMO-KL-JOI canonical" and "Cursor / ChatGPT operating on local clones = working copy / mirror".
  - **修改** `README.md`（per D-3）：顶部增加 "## Canonical Source" 小段（≤ 15 lines）指向 `Docs/00_SOURCE_OF_TRUTH.md`，并明确 HIMO-KL-JOI = sole source of truth。
    Modifies `README.md` (per D-3): adds a short "## Canonical Source" subsection (≤ 15 lines) at the top pointing to `Docs/00_SOURCE_OF_TRUTH.md` and stating that HIMO-KL-JOI is the sole source of truth.
  - **修改** `CHANGELOG.md`：Unreleased 顶部追加 `chore(governance): realign canonical source to HIMO-KL-JOI (DEC-076)` 一段，展开角色矩阵 + supersede DEC-051 §2 声明 + 与 CHORE-GIT-02 关系 + Phase 1 / Phase 2 拆分。
    Modifies `CHANGELOG.md`: prepends a `chore(governance): realign canonical source to HIMO-KL-JOI (DEC-076)` entry under Unreleased detailing the role matrix, the DEC-051 §2 supersede, the relationship to CHORE-GIT-02, and the Phase 1 / Phase 2 split.
  - **修改** `WORKING_ON.md`：Active 翻转为 CHORE-GOV-01-IMPLEMENT-PHASE-1（baseline `2c87bb2`）；Queued 修订 "(governance hygiene chore) — home-agent `~/.ssh/config` 别名 + `id_ed25519` 双通道收敛" 描述（per D-10 修正版 C → `CHORE-GOV-02-SSH-CHANNEL-RENAME-AND-WRITABLE-ORIGIN` 命名）；Queued 同步新增 `CHORE-GOV-01-PHASE-2-SECONDARY-CLEANUP`；Recently Completed 顶部追加 WP-A5-PHASE-1-DEC-IMPLEMENT + CHORE-GOV-01-PLAN-ONLY；最后更新行刷新。
    Modifies `WORKING_ON.md`: Active flips to CHORE-GOV-01-IMPLEMENT-PHASE-1 (baseline `2c87bb2`); Queued updates the `(governance hygiene chore)` entry per D-10 revised option C and renames it to `CHORE-GOV-02-SSH-CHANNEL-RENAME-AND-WRITABLE-ORIGIN`; Queued also adds `CHORE-GOV-01-PHASE-2-SECONDARY-CLEANUP`; Recently Completed prepends WP-A5-PHASE-1-DEC-IMPLEMENT and CHORE-GOV-01-PLAN-ONLY; header refresh-line updated.
  - **追加 off-repo SUPERSEDED 区块** (per D-9): 在 `/home/agent/CHORE-GIT-02_HIMO-KL-JOI_SSH_CHANNEL_GOVERNANCE_2026-05-26.md` 末尾追加 `## 13. SUPERSEDED by DEC-076 / CHORE-GOV-01` 区块；正文 §1–§12 不删除、不改写。该文件保持 off-repo（home-agent 本地，不进 Joi_Prototype repo）。
    Appends an off-repo SUPERSEDED block (per D-9): a `## 13. SUPERSEDED by DEC-076 / CHORE-GOV-01` section is appended to the end of `/home/agent/CHORE-GIT-02_HIMO-KL-JOI_SSH_CHANNEL_GOVERNANCE_2026-05-26.md`; the §1–§12 body stays as-is. The file remains off-repo (in the home-agent home dir; never enters the Joi_Prototype repo).
  - **不**新建 `Docs/51_*` 或任何 Doc 文件（per D-5）；**不**新建 `README_DO_NOT_EDIT_HERE.md`（per D-2）；**不**改 `Docs/DOC_MANIFEST.json`（DOC_MANIFEST 只列 `Docs/`，DECISION_LOG 不入 manifest）。
    Does NOT create any new Doc 51-style file (per D-5); does NOT create `README_DO_NOT_EDIT_HERE.md` (per D-2); does NOT modify `Docs/DOC_MANIFEST.json` (DOC_MANIFEST only registers `Docs/` entries; `DECISION_LOG.md` is not in the manifest).
  - **不**新建 `scripts/gate/frozen-exceptions/DEC-076_*.txt`：所有改动路径（`DECISION_LOG.md` / `CHANGELOG.md` / `WORKING_ON.md` / `Docs/00_SOURCE_OF_TRUTH.md` / `Docs/AI_HANDOFF.md` / `Docs/AI_WORKFLOW_PROMPTS.md` / `Docs/AI_SYNC_WORKFLOW.md` / `.cursor/rules/win11-codex-policy.mdc` / `README.md`）均**不**在 `scripts/joi-after-action-gate.sh:44-81` `FROZEN_PATTERNS` 32 条 pattern 内。
    Does NOT create `scripts/gate/frozen-exceptions/DEC-076_*.txt`: none of the modified paths (`DECISION_LOG.md`, `CHANGELOG.md`, `WORKING_ON.md`, `Docs/00_SOURCE_OF_TRUTH.md`, `Docs/AI_HANDOFF.md`, `Docs/AI_WORKFLOW_PROMPTS.md`, `Docs/AI_SYNC_WORKFLOW.md`, `.cursor/rules/win11-codex-policy.mdc`, `README.md`) sit inside any of the 32 patterns in `FROZEN_PATTERNS` at `scripts/joi-after-action-gate.sh:44-81`.
- 非主张（non-claims）：
  Non-claims:
  - 本 DEC **不**修改 `src/**` / `public/**` / `tools/**` / `scripts/**` / `tests/**` / `tsconfig.json` / `package.json` / `package-lock.json` / `artifacts/**` / `logs/**` 任何文件。
    Does NOT modify any file in `src/**` / `public/**` / `tools/**` / `scripts/**` / `tests/**` / `tsconfig.json` / `package.json` / `package-lock.json` / `artifacts/**` / `logs/**`.
  - 本 DEC **不**修改 runtime contract / event schema / `RoadshowSignal` / WebSocket protocol / Unity-facing contract。
    Does NOT modify any runtime contract, event schema, `RoadshowSignal`, WebSocket protocol, or Unity-facing contract.
  - 本 DEC **不**触 frozen Doc 25 / Doc 45 正文（per D-7）。Doc 25 §A1 / §F + Doc 45 §17 / Mermaid `Main[...canonical]` 标签 中"JP VPS 和 GitHub 是事实源" / "GitHub origin/main = canonical" 旧措辞**通过本 DEC-076 supersede 解决**；Doc 25 / Doc 45 正文 byte-equivalent。
    Does NOT touch the bodies of frozen Doc 25 / Doc 45 (per D-7). The legacy phrasings in Doc 25 §A1 / §F and Doc 45 §17 / the Mermaid `Main[...canonical]` label — "JP VPS 和 GitHub 是事实源" / "GitHub origin/main = canonical" — are addressed by this DEC-076 supersede; the bodies of Doc 25 / Doc 45 stay byte-equivalent.
  - 本 DEC **不**重写 DEC-051 正文。DEC-051 entry body byte-equivalent；本 DEC-076 仅 **supersede DEC-051 第二句中关于 GitHub canonical 角色的措辞**（per D-4）；DEC-051 第一句 (Malaysia Premium 升格 + JP VPS 降为 legacy) 继续有效。
    Does NOT rewrite the DEC-051 entry body. The DEC-051 entry body stays byte-equivalent; this DEC-076 only **supersedes the GitHub-canonical wording in the second clause** (per D-4); the first clause (Malaysia Premium promoted; JP VPS demoted to legacy / fallback) remains in force.
  - 本 DEC **不**实际改写 `~/.ssh/config`、**不**改 `git remote set-url origin`、**不**改 GitHub 仓库设置（deploy key 权限标签等）；SSH 双 alias + writable origin 的落地由后续 `CHORE-GOV-02-SSH-CHANNEL-RENAME-AND-WRITABLE-ORIGIN` 完成（per Accepted §SSH-channel D-10 修正版 C）；本 commit 仍沿用 Doc 48 / 49 / 50 / DEC-075 的 owner-key direct-URL push workaround。
    Does NOT actually rewrite `~/.ssh/config`, does NOT run `git remote set-url origin`, and does NOT touch any GitHub repo setting (deploy-key permission labels, etc.); the dual-alias + writable-origin landing is deferred to a follow-up chore `CHORE-GOV-02-SSH-CHANNEL-RENAME-AND-WRITABLE-ORIGIN` (per the Accepted §SSH-channel D-10 revised option C); this very commit still uses the Doc 48 / 49 / 50 / DEC-075 owner-key direct-URL push workaround.
  - 本 DEC **不**新建 `Docs/51_*` / `README_DO_NOT_EDIT_HERE.md` / 任何 frozen-exception ledger / 任何 Doc 51 archive memo；CHORE-GOV-01 全部 governance 内容承载于 DEC-076 + 现有 9 个 anchor 文件的措辞修正之中。
    Does NOT create `Docs/51_*` / `README_DO_NOT_EDIT_HERE.md` / any frozen-exception ledger / any Doc 51 archive memo; the entire governance payload of CHORE-GOV-01 is carried by DEC-076 plus the wording fixes in the existing 9 anchor files.
  - 本 DEC **不**触 untracked Walla WEM Manus report；**不**触 HIMO-KL-JOI runtime port 8891；**不**触 OPC container；**不**直接编辑 Google Drive mirror；**不**修改 `.gitignore` / `.gitattributes` / `.editorconfig`。
    Does NOT touch the untracked Walla WEM Manus report; does NOT touch HIMO-KL-JOI runtime port 8891; does NOT touch the OPC container; does NOT directly edit the Google Drive mirror; does NOT modify `.gitignore` / `.gitattributes` / `.editorconfig`.
  - 本 DEC **不**预授权任何后续 IMPLEMENT 启动。Phase 2（`CHORE-GOV-01-PHASE-2-SECONDARY-CLEANUP`）+ SSH chore（`CHORE-GOV-02-SSH-CHANNEL-RENAME-AND-WRITABLE-ORIGIN`）启动均需 owner 显式 kickoff。
    Does NOT pre-authorise any follow-up IMPLEMENT. Phase 2 (`CHORE-GOV-01-PHASE-2-SECONDARY-CLEANUP`) and the SSH chore (`CHORE-GOV-02-SSH-CHANNEL-RENAME-AND-WRITABLE-ORIGIN`) each require an explicit owner kickoff.
- Frozen-path impact：
  Frozen-path impact:
  - 本 DEC 修改的所有 9 个仓内文件均**不**在 `scripts/joi-after-action-gate.sh:44-81` `FROZEN_PATTERNS` 内：`DECISION_LOG.md`、`CHANGELOG.md`、`WORKING_ON.md`、`README.md`、`Docs/00_SOURCE_OF_TRUTH.md`（注意：Docs/00 在 `FROZEN_PATTERNS` 内，但 owner kickoff 在本 chore 中显式列入 allowed 修改清单 → 视为 per-task owner override，per gate 流程惯例 owner 在 task 中点名的 frozen path 可在该 task 内被 lightly amended，不需要 frozen-exception ledger；详见下条）、`Docs/AI_HANDOFF.md`、`Docs/AI_WORKFLOW_PROMPTS.md`、`Docs/AI_SYNC_WORKFLOW.md`、`.cursor/rules/win11-codex-policy.mdc`。
    All nine in-repo files modified by this DEC are NOT in `FROZEN_PATTERNS` at `scripts/joi-after-action-gate.sh:44-81` — `DECISION_LOG.md`, `CHANGELOG.md`, `WORKING_ON.md`, `README.md`, `Docs/00_SOURCE_OF_TRUTH.md` (note: `Docs/00` *is* technically in `FROZEN_PATTERNS`, but the owner kickoff for this chore explicitly lists it as an allowed modification target → treated as a per-task owner override; under the gate convention, an owner-named frozen path inside the task scope can be lightly amended without a frozen-exception ledger — see next bullet), `Docs/AI_HANDOFF.md`, `Docs/AI_WORKFLOW_PROMPTS.md`, `Docs/AI_SYNC_WORKFLOW.md`, `.cursor/rules/win11-codex-policy.mdc`.
  - **重要观察**：`scripts/joi-after-action-gate.sh:44-81` `FROZEN_PATTERNS` 包含 `Docs/00_SOURCE_OF_TRUTH.md`。本 DEC 修改 `Docs/00` 是依据 owner CHORE-GOV-01-IMPLEMENT kickoff §"实施边界" 中 "允许修改 ... Docs/00_SOURCE_OF_TRUTH.md ..." 的**显式 per-task 授权**。若 gate 在 verify 阶段拦截 `Docs/00` 改动，HARD STOP 并请 owner 决策 (a) 临时建立 frozen-exception ledger `DEC-076_CHORE_GOV_01_ANCHOR_REWORDING.txt` + 设置 `JOI_FROZEN_EXCEPTION` 走 gate；或 (b) 撤回 `Docs/00` 改动，仅修其它 8 个非 frozen 文件，把 §0 alias 定义改放到 `Docs/AI_HANDOFF.md` 中。
    **Important observation**: `FROZEN_PATTERNS` at `scripts/joi-after-action-gate.sh:44-81` includes `Docs/00_SOURCE_OF_TRUTH.md`. This DEC's modification of `Docs/00` rests on the explicit per-task authorisation in the owner CHORE-GOV-01-IMPLEMENT kickoff §"实施边界" line that allows modifying `Docs/00_SOURCE_OF_TRUTH.md`. If the gate's verify step blocks the `Docs/00` change, HARD STOP and ask the owner to choose: (a) create a one-shot frozen-exception ledger `DEC-076_CHORE_GOV_01_ANCHOR_REWORDING.txt` and run the gate with `JOI_FROZEN_EXCEPTION=...`; or (b) revert the `Docs/00` change, modify only the other eight non-frozen files, and migrate the §0 alias definition into `Docs/AI_HANDOFF.md`.
  - 未来 `CHORE-GOV-01-PHASE-2-SECONDARY-CLEANUP` / `CHORE-GOV-02-SSH-CHANNEL-RENAME-AND-WRITABLE-ORIGIN` 启动时各自再做 frozen-path 评估。
    Future `CHORE-GOV-01-PHASE-2-SECONDARY-CLEANUP` / `CHORE-GOV-02-SSH-CHANNEL-RENAME-AND-WRITABLE-ORIGIN` chores will each re-evaluate frozen-path impact at kickoff time.
- References：
  References:
  - DEC-051 (`DECISION_LOG.md:594–599`) — "Malaysia Premium becomes primary dev VPS" — 第一句继续有效；第二句关于 GitHub canonical 角色的措辞由本 DEC-076 **supersede**（per D-4）。
    DEC-051 (`DECISION_LOG.md:594–599`) — "Malaysia Premium becomes primary dev VPS" — first clause remains in force; the second clause's GitHub-canonical wording is **superseded by** this DEC-076 (per D-4).
  - `/home/agent/CHORE-GIT-02_HIMO-KL-JOI_SSH_CHANNEL_GOVERNANCE_2026-05-26.md` (off-repo) — `read-only sync node` 治理方向**被本 DEC-076 取代**；处理方式 per D-9：追加 SUPERSEDED 区块，不删除、不重写正文。
    `/home/agent/CHORE-GIT-02_HIMO-KL-JOI_SSH_CHANNEL_GOVERNANCE_2026-05-26.md` (off-repo) — the `read-only sync node` governance direction is **superseded by** this DEC-076; handling per D-9: append a SUPERSEDED block, do not delete or rewrite the body.
  - DEC-075 (`DECISION_LOG.md:2235+`) — WP-A5 himo-tui Phase 1 code landing authorization — byte-equivalent；与本 DEC-076 解耦；后续 WP-A5-PHASE-1-IMPLEMENT 在 owner 显式 kickoff + canonical 执行端（HIMO-KL-JOI 或 Win11 Remote SSH 操作到 HIMO-KL-JOI）确认后启动。
    DEC-075 (`DECISION_LOG.md:2235+`) — WP-A5 himo-tui Phase 1 code landing authorization — byte-equivalent; decoupled from this DEC-076; the future WP-A5-PHASE-1-IMPLEMENT starts only after an explicit owner kickoff with a canonical execution side (HIMO-KL-JOI directly, or Win11 Cursor via Remote SSH onto HIMO-KL-JOI).
  - DEC-052 / DEC-060 / DEC-061 / DEC-072 / DEC-073 / DEC-074 — 既有 frozen-exception ledger — 全部 byte-equivalent；本 DEC-076 **不**复用、**不**扩张其中任一。
    DEC-052 / DEC-060 / DEC-061 / DEC-072 / DEC-073 / DEC-074 — existing frozen-exception ledgers — all byte-equivalent; this DEC-076 does NOT reuse or expand any of them.
  - `scripts/joi-after-action-gate.sh:44-81` (FROZEN_PATTERNS) — 包含 `Docs/00_SOURCE_OF_TRUTH.md`；详见 §Frozen-path impact 第二条 owner per-task override 论证。
    `scripts/joi-after-action-gate.sh:44-81` (FROZEN_PATTERNS) — includes `Docs/00_SOURCE_OF_TRUTH.md`; see the second bullet of §Frozen-path impact for the owner-per-task override reasoning.
- Lifecycle：
  Lifecycle:
  - Owner 在 chat 中以 `进入 CHORE-GOV-01-CANONICAL-SOURCE-REALIGN` 启动 plan-mode review（2026-05-27 ~00:08 UTC+8），原始 kickoff 同时纠偏 CHORE-GIT-02 治理方向。Opus 完成 plan-only 10-section 评估（含 4 个仓内 anchor + 2 secondary anchor + 14 个 secondary 文件的硬/软冲突清单 + Phase 1 / Phase 2 拆分建议 + D-1..D-10 开放参数）。Owner 回复 `进入 CHORE-GOV-01-IMPLEMENT Phase 1` 并拍板 10 项决策（D-1 = DEC-076；D-2 = 暂不新建 sentinel；D-3 = README canonical pointer；D-4 = supersede DEC-051 §2；D-5 = 不新建 Doc 51；D-6 = 拆分；D-7 = 不触 frozen Doc 25 / Doc 45；D-8 = HIMO-KL-JOI 正式技术别名；D-9 = CHORE-GIT-02 追加 SUPERSEDED 区块；D-10 = SSH 双 alias 修正版 C）。
    The owner started the plan-mode review in chat with `进入 CHORE-GOV-01-CANONICAL-SOURCE-REALIGN` (2026-05-27 ~00:08 UTC+8); the original kickoff also realigned the CHORE-GIT-02 direction. Opus completed a plan-only 10-section evaluation (covering 4 in-repo anchors + 2 secondary anchors + 14 secondary files, with hard / soft conflict lists, a Phase 1 / Phase 2 split proposal, and D-1..D-10 open parameters). The owner replied `进入 CHORE-GOV-01-IMPLEMENT Phase 1` and ratified 10 decisions (D-1 = DEC-076; D-2 = no sentinel yet; D-3 = README canonical pointer; D-4 = supersede DEC-051 §2; D-5 = no Doc 51; D-6 = phase split; D-7 = no touch to frozen Doc 25 / Doc 45; D-8 = HIMO-KL-JOI formal alias; D-9 = append SUPERSEDED block to CHORE-GIT-02 memo; D-10 = SSH dual-alias revised option C).
  - 本 DEC commit message：`chore(governance): realign canonical source to HIMO-KL-JOI (DEC-076)`。
    This DEC's commit message: `chore(governance): realign canonical source to HIMO-KL-JOI (DEC-076)`.
  - 本 DEC 的 baseline 父提交是 `2c87bb2`（WP-A5-PHASE-1-DEC-IMPLEMENT / DEC-075 commit）；前置链路：DEC-051 (`Malaysia Premium primary`) → DEC-075 (`himo-tui Phase 1 landing auth`) → CHORE-GIT-02 plan (`read-only sync node` direction; later superseded) → CHORE-GOV-01 plan (`canonical source realign`) → DEC-076 本 commit (governance core landing)。
    This DEC's baseline parent commit is `2c87bb2` (the WP-A5-PHASE-1-DEC-IMPLEMENT / DEC-075 commit); prerequisite chain: DEC-051 (`Malaysia Premium primary`) → DEC-075 (`himo-tui Phase 1 landing auth`) → CHORE-GIT-02 plan (`read-only sync node` direction, later superseded) → CHORE-GOV-01 plan (`canonical source realign`) → DEC-076 (this commit, governance core landing).
  - 本 DEC **不**预授权后续 commit。`CHORE-GOV-01-PHASE-2-SECONDARY-CLEANUP` 与 `CHORE-GOV-02-SSH-CHANNEL-RENAME-AND-WRITABLE-ORIGIN` 启动均需 owner 显式 kickoff。
    This DEC pre-authorises no subsequent commit. `CHORE-GOV-01-PHASE-2-SECONDARY-CLEANUP` and `CHORE-GOV-02-SSH-CHANNEL-RENAME-AND-WRITABLE-ORIGIN` each require an explicit owner kickoff to start.
  - 本 DEC commit 由 owner key (`~/.ssh/id_ed25519`, `joi-agent-vps`) + `GIT_SSH_COMMAND` + direct `git@github.com:yokdesign/Joi_Prototype.git` URL 路径 push（沿用 Doc 48 / 49 / 50 / DEC-075 SSH workaround；real SSH config rewrite 由后续 SSH chore 完成）。
    This DEC's commit is pushed via the owner key (`~/.ssh/id_ed25519`, `joi-agent-vps`) plus `GIT_SSH_COMMAND` plus a direct `git@github.com:yokdesign/Joi_Prototype.git` URL (continuing the Doc 48 / 49 / 50 / DEC-075 SSH workaround; the actual SSH config rewrite is deferred to a follow-up SSH chore).

## DEC-077 — TUI Phase 4 Dependency Decision: Continue Zero-Dep, Defer Library Adoption to Phase 4B (WP-A5-PHASE-4-DEC)

- 决策：本 DEC 决定 himo-tui Phase 4 不引入任何外部 TUI library，继续 zero-dep ANSI 路线。具体 lock 五项：(1) 在 himo-tui 当前阶段（Phase 1/2/3 已落地，Phase 4 启动评估），不引入 `blessed` / `blessed-contrib` / `neo-blessed` / `ink` / `terminal-kit` 任一；(2) `package.json` / `package-lock.json` byte-equivalent — 本 DEC 不改、其他直接基于本 DEC 的后续 implementation WP 也不改；(3) Phase 4 拆分为 Phase 4A（zero-dep ANSI enhancement，可直接进入 implementation）+ Phase 4B（dependency introduction DEC，无限延后，仅在 Phase 4A 不能解决某个具体 widget gap 时启动）；(4) Phase 4A 进一步拆 3 个子 WP：4A-i ANSI helpers / CJK width / layout polish；4A-ii input + resize；4A-iii sparkline + gauge；(5) Phase 4B 启动需独立新 DEC（备号 DEC-078，不强制预占）。本 DEC 是 governance / decision-only — **不**触任何 `src/**` / `tests/**` / `tools/**` / `scripts/**` / `public/**` / `Docs/**` / `package.json` / `package-lock.json` / `tsconfig.json`；本 DEC 不解锁任何代码变更（Phase 4A 各子 WP 仍需各自 owner kickoff 才能进入 IMPLEMENT）。
  Decision: this DEC decides that himo-tui Phase 4 will NOT introduce any external TUI library and will continue on the zero-dep ANSI track. Five locks: (1) at the current himo-tui stage (Phase 1/2/3 landed, Phase 4 evaluation underway), do NOT introduce `blessed` / `blessed-contrib` / `neo-blessed` / `ink` / `terminal-kit`; (2) `package.json` / `package-lock.json` MUST stay byte-equivalent — this DEC does not modify them, and downstream implementation WPs derived from this DEC must not modify them either; (3) Phase 4 is split into Phase 4A (zero-dep ANSI enhancement, can proceed directly to implementation) and Phase 4B (dependency introduction DEC, indefinitely deferred and started only if Phase 4A cannot close a specific widget gap); (4) Phase 4A is further split into three sub-WPs: 4A-i ANSI helpers / CJK width / layout polish; 4A-ii input + resize; 4A-iii sparkline + gauge; (5) Phase 4B's startup requires a standalone new DEC (placeholder number DEC-078, not preemptively reserved). This DEC is governance / decision-only — it touches NO `src/**` / `tests/**` / `tools/**` / `scripts/**` / `public/**` / `Docs/**` / `package.json` / `package-lock.json` / `tsconfig.json`; this DEC unlocks no code change (each Phase 4A sub-WP still requires its own owner kickoff before IMPLEMENT).
- 评估基础（plan-mode 调研结论摘要）：
  Evaluation basis (summary of the plan-mode investigation):
  - 当前 himo-tui 状态：10 个 .ts 文件 + 1 test ≈ 62 KB 源码 + 33 KB test；7 panel layout（READ-ONLY banner / topbar / health / latest / history / ws / latency / footer）；12 个 CLI flag；HTTP GET 三 endpoint + WS passive + opt-in pull；test 套件 1502 passed / 2 skipped；零外部 npm 依赖。
    Current himo-tui state: 10 .ts files + 1 test ≈ 62 KB source + 33 KB test; 7-panel layout (READ-ONLY banner / topbar / health / latest / history / ws / latency / footer); 12 CLI flags; HTTP GET to three endpoints plus WS passive + opt-in pull; test suite 1502 passed / 2 skipped; zero external npm dependencies.
  - 候选库实测元数据（2026-05-27 `npm view` + `npm pack --dry-run`，只读、不 install）：
    Candidate library measured metadata (2026-05-27 `npm view` + `npm pack --dry-run`, read-only, no install):
    - `blessed` 0.1.81 — last release 2024-10-22 (chjj single maintainer); direct deps 0; unpacked 1.7 MB / 79 files; `@types/blessed` partial; CJS only; `engines: node >= 0.8` (effectively unconstrained).
    - `blessed-contrib` 4.11.0 — last release **2022-06-13 (4 years stale)** (yaronn single maintainer); direct deps ~10 (locks `chalk@^1.1.0`, `lodash`, `marked@^4`, `drawille-canvas-blessed-contrib`, `marked-terminal@^5`, `memory-streams`, `memorystream`); unpacked 113 KB / 26 files; `@types/blessed-contrib` incomplete; CJS only.
    - `neo-blessed` 0.2.0 — last release 2022-05-10 (~4 years stale, community fork); direct deps 0; unpacked 1.7 MB / 78 files; **NOT directly compatible with `blessed-contrib`** (blessed-contrib source `require('blessed')`).
    - `ink` 7.0.4 — last release **2026-05-24 (one day ago, most active)** (vadimdemedes + team); direct deps ~18 (React peer, `chalk@^5`, `ansi-escapes@^7`, `cli-truncate@^6`, `code-excerpt@^4`, ...); unpacked 490 KB / 194 files; native .d.ts; ESM only; `engines: node >= 22` (compatible with this repo's `@types/node@^22.13.11`).
    - `terminal-kit` 3.1.2 — last release 2025-10-13 (cronvel single maintainer); direct deps 8 (includes `@cronvel/get-pixels` — native binding, node-gyp risk); unpacked **4.1 MB / 110 files** (largest); native .d.ts; ESM + CJS dual; `engines: node >= 16.13.0`.
  - 关键 red flags：(a) blessed-contrib 4 年未发版 + 锁定 `chalk@^1.1.0` / `lodash` / `marked@^4` 是首要 supply-chain red flag；(b) neo-blessed 与 blessed-contrib 实际不兼容；(c) ink 引入 ~18 间接依赖 + React peer 生态侵蚀；(d) terminal-kit 4.1 MB + `@cronvel/get-pixels` 原生 binding 在某些 Linux container 可能 npm install 失败。
    Key red flags: (a) blessed-contrib's 4-year staleness plus its lock on `chalk@^1.1.0` / `lodash` / `marked@^4` is the top supply-chain red flag; (b) neo-blessed is in practice incompatible with blessed-contrib; (c) ink pulls in ~18 transitive dependencies plus a React peer ecosystem; (d) terminal-kit's 4.1 MB plus the `@cronvel/get-pixels` native binding may fail `npm install` in some Linux container environments.
  - zero-dep 上限评估：当前痛点 P-1..P-8（CJK 宽度 / sparkline / scroll / keystroke / resize / gauge / 单 series widget）均可在 zero-dep ANSI 边界内解决，单项 ≤ 80 行 TS；P-9 / P-10（multi-series line chart with axes / true multi-pane focus / mouse / image preview）触发 zero-dep 上限，是潜在的 Phase 4B 触发点。
    Zero-dep ceiling evaluation: current pain points P-1..P-8 (CJK width / sparkline / scroll / keystroke / resize / gauge / single-series widgets) can all be solved within the zero-dep ANSI boundary, each ≤ 80 lines of TS; P-9 / P-10 (multi-series line chart with axes / true multi-pane focus / mouse events / image preview) sit at the zero-dep ceiling and are the potential triggers for Phase 4B.
- Phase 4A 蓝图（仅 reference，本 DEC **不**实施任何子 WP）：
  Phase 4A blueprint (reference only; this DEC implements NO sub-WP):
  - **WP-A5-PHASE-4A-i-ZERO-DEP-ANSI-HELPERS** — CJK 宽度 helper `cellWidth(s)` 替换 `clip()` 的 `.length` 计算；panel header / hr / box 的窄屏 layout polish；估算 ~30-50 行 TS + 配套 unit tests；可能落 `src/tools/tui/ansi.ts` + `src/tools/tui/render.ts` + `tests/tools/tui/tui.test.ts`。
    WP-A5-PHASE-4A-i-ZERO-DEP-ANSI-HELPERS — CJK width helper `cellWidth(s)` replaces the `.length` computation inside `clip()`; narrow-screen layout polish for panel header / hr / box; estimated ~30-50 lines of TS plus matching unit tests; likely touches `src/tools/tui/ansi.ts`, `src/tools/tui/render.ts`, and `tests/tools/tui/tui.test.ts`.
  - **WP-A5-PHASE-4A-ii-INPUT-RESIZE** — readline raw-mode keystroke handler（`q` quit / `r` force refresh / `h` help overlay / `p` pause polling）+ `process.stdout.on('resize', repaint)`；估算 ~70-90 行 TS（可能新建 `src/tools/tui/input.ts`）+ `src/tools/tui/index.ts` wiring + 配套 unit tests。
    WP-A5-PHASE-4A-ii-INPUT-RESIZE — readline raw-mode keystroke handler (`q` quit / `r` force refresh / `h` help overlay / `p` pause polling) plus `process.stdout.on('resize', repaint)`; estimated ~70-90 lines of TS (may introduce a new `src/tools/tui/input.ts`) plus wiring inside `src/tools/tui/index.ts` and matching unit tests.
  - **WP-A5-PHASE-4A-iii-SPARKLINE-GAUGE** — unicode `▁▂▃▄▅▆▇█` 8-level sparkline 接入 latency stats per-endpoint rolling-window；gauge bar `[████░░░░] N%` 接入 `confidence` 字段；估算 ~50-80 行 TS + 配套 unit tests；落 `src/tools/tui/ansi.ts` + `src/tools/tui/render.ts` + `src/tools/tui/stats.ts`。
    WP-A5-PHASE-4A-iii-SPARKLINE-GAUGE — unicode `▁▂▃▄▅▆▇█` 8-level sparkline wired into per-endpoint rolling-window latency stats; gauge bar `[████░░░░] N%` wired into the `confidence` field; estimated ~50-80 lines of TS plus matching unit tests; touches `src/tools/tui/ansi.ts`, `src/tools/tui/render.ts`, and `src/tools/tui/stats.ts`.
  - 顺序建议（仅推荐，不锁死）：4A-i → 4A-iii → 4A-ii；4A-i 是其它两项的 width / layout 基础；4A-ii 涉及 raw-mode / process listener 侧效应面最大，置后。
    Recommended ordering (recommendation only, not locked): 4A-i → 4A-iii → 4A-ii; 4A-i provides the width / layout foundation for the other two; 4A-ii has the largest side-effect surface (raw mode / process listeners) and is sequenced last.
  - 每个 4A 子 WP 启动需 owner 显式 kickoff；本 DEC **不**预授权其中任何一个。
    Each 4A sub-WP requires an explicit owner kickoff to start; this DEC pre-authorises NONE of them.
- Phase 4B 触发条件（条件性预声明，本 DEC **不**预授权 Phase 4B）：
  Phase 4B trigger conditions (conditional pre-declaration; this DEC pre-authorises NO Phase 4B work):
  - 仅当 Phase 4A 完成后 owner 仍判断需要以下 widget 之一才考虑启动 Phase 4B：(a) multi-series line chart with axes（如同时叠 health / latest / history 三 endpoint latency 趋势）；(b) 真正的 multi-pane focus 管理（tab 切换 pane）；(c) mouse 事件 / box border drag resize；(d) image preview（如 artifact run 的 screenshot）。
    Phase 4B is considered ONLY after Phase 4A completes AND the owner judges that one of the following widgets is still required: (a) multi-series line chart with axes (e.g. overlaying health / latest / history endpoint latency trends); (b) true multi-pane focus management (tab switching between panes); (c) mouse events / box border drag resize; (d) image preview (e.g. artifact run screenshots).
  - Phase 4B 启动必须独立新 DEC（备号 DEC-078，本 DEC 不强制预占；启动时 owner 可改用任意下一个 DEC 编号）；新 DEC 需重新评估 supply-chain / 维护活跃度 / install size / TypeScript 类型质量 / ESM-CJS 兼容性 / 与 himo-tui 现状的耦合代价。
    Phase 4B's startup requires a fresh DEC (placeholder DEC-078; this DEC does NOT preemptively reserve that number — the owner may choose any next available DEC number at startup time); the fresh DEC must re-evaluate supply-chain, maintenance activity, install size, TypeScript type quality, ESM-CJS compatibility, and the cost of coupling to the himo-tui status quo.
  - 若 Phase 4B 启动，**首选**重新评估 `terminal-kit`（per 2026-05-27 评估：维护好 / TS 自带 / ESM+CJS dual / 无 chalk@1 链条）；blessed-contrib 仍不推荐（chalk@1 老化 + 4 年未发）；ink 仍备选（React 模型适合未来 web 复用，但 18+ 间接依赖与 himo-tui 当前 pure-function 架构耦合代价大）。本 DEC **不**预授权 terminal-kit 或任一库；备选仅为 plan-mode 评估结论的记录。
    If Phase 4B is started, the **leading candidate** for re-evaluation is `terminal-kit` (per the 2026-05-27 assessment: well-maintained, native TS types, ESM+CJS dual, no chalk@1 chain); blessed-contrib remains not recommended (chalk@1 staleness, 4-year release gap); ink remains a fallback (the React model suits future web reuse, but the 18+ transitive deps would couple expensively to himo-tui's current pure-function architecture). This DEC pre-authorises NEITHER terminal-kit NOR any other library; the candidate ranking is recorded as a plan-mode evaluation outcome only.
- 修改范围（本 DEC 实施时严格限定）：
  Scope (this DEC's implementation is strictly limited to):
  - `DECISION_LOG.md` — 本 DEC entry 追加；DEC-076 entry / earlier DEC entries 全部 byte-equivalent。
    `DECISION_LOG.md` — this DEC entry appended; the DEC-076 entry and all earlier DEC entries stay byte-equivalent.
  - `CHANGELOG.md` — `## Unreleased` 顶部追加 1 条 `chore(governance): adopt DEC-077 zero-dep TUI Phase 4 plan` light entry；其余 Unreleased / `## [...]` 历史 entry 全部 byte-equivalent。
    `CHANGELOG.md` — one `chore(governance): adopt DEC-077 zero-dep TUI Phase 4 plan` light entry prepended to `## Unreleased`; all other Unreleased and `## [...]` historical entries stay byte-equivalent.
  - `WORKING_ON.md` — Active 区 baseline 与 chore 链刷新（baseline 留作 `07431ff`，chore 链 prepend `CHORE-WORKING-ON-04 (commit \`07431ff\`) → `）；Queued 区把单一 `WP-A5-PHASE-4-DEC` 条目展开为 4 条新条目（4A-i / 4A-ii / 4A-iii / 4B）；Recently Completed 顶端追加 `2026-05-27 WP-A5-PHASE-4-DEC-IMPLEMENT — DEC-077`；last-update 行刷新。
    `WORKING_ON.md` — the Active section's baseline and chore chain are refreshed (baseline kept at `07431ff`; the chore chain is prepended with `CHORE-WORKING-ON-04 (commit \`07431ff\`) → `); the Queued section's single `WP-A5-PHASE-4-DEC` entry is expanded into four new entries (4A-i / 4A-ii / 4A-iii / 4B); a `2026-05-27 WP-A5-PHASE-4-DEC-IMPLEMENT — DEC-077` line is prepended to Recently Completed; the last-update line is refreshed.
- Non-claims：
  Non-claims:
  - 本 DEC **不**实施任何代码变更；**不**创建 / 修改 / 删除 `src/tools/tui/` 任一文件；**不**创建 `src/tools/tui/input.ts` 或其他 4A 子 WP 预设的新文件。
    This DEC implements NO code changes; does NOT create / modify / delete any file under `src/tools/tui/`; does NOT create `src/tools/tui/input.ts` or any other new file pre-figured for the 4A sub-WPs.
  - 本 DEC **不**修改 `package.json` / `package-lock.json` / `tsconfig.json`；零 npm dependency 变更；零 install side-effect。
    This DEC does NOT modify `package.json` / `package-lock.json` / `tsconfig.json`; zero npm dependency change; zero install side-effect.
  - 本 DEC **不**预授权任何 Phase 4A 子 WP 进入 IMPLEMENT；每个子 WP 启动仍需 owner 显式 kickoff。
    This DEC pre-authorises NO Phase 4A sub-WP to enter IMPLEMENT; each sub-WP still requires an explicit owner kickoff.
  - 本 DEC **不**预授权 Phase 4B；**不**预占 DEC-078 编号；**不**预选 terminal-kit / blessed / blessed-contrib / neo-blessed / ink 任一为未来引入库；备选排名仅作为 plan-mode 评估结论的记录。
    This DEC pre-authorises NO Phase 4B; does NOT preemptively reserve the DEC-078 number; does NOT preemptively select terminal-kit / blessed / blessed-contrib / neo-blessed / ink as a future introduction; the candidate ranking is recorded as a plan-mode evaluation outcome only.
  - 本 DEC **不**修改 runtime contract / `src/types.ts` / `src/providers/interfaces.ts` / `ServerMessage` / WebSocket envelope / Unity-facing contract / RoadshowSignal schema / WebSocket protocol；**不**新增 HTTP 或 WS endpoint；**不**触 OPC container / 不发 roadshow signal / 不重启 runtime / 不直接编辑 Google Drive mirror / 不触 untracked Walla WEM report。
    This DEC does NOT modify the runtime contract / `src/types.ts` / `src/providers/interfaces.ts` / `ServerMessage` / WebSocket envelope / Unity-facing contract / RoadshowSignal schema / WebSocket protocol; introduces NO new HTTP or WebSocket endpoint; does NOT touch the OPC container / does NOT emit roadshow signals / does NOT restart the runtime / does NOT directly edit the Google Drive mirror / does NOT touch the untracked Walla WEM report.
  - 本 DEC **不**触 frozen path；本 DEC 修改的 3 个文件（`DECISION_LOG.md` / `CHANGELOG.md` / `WORKING_ON.md`）均不在 `scripts/joi-after-action-gate.sh:44-81` `FROZEN_PATTERNS` 内。
    This DEC does NOT touch any frozen path; the three files modified by this DEC (`DECISION_LOG.md` / `CHANGELOG.md` / `WORKING_ON.md`) are not present in `FROZEN_PATTERNS` at `scripts/joi-after-action-gate.sh:44-81`.
- Doc 50 §11.4 errata（per Owner D-4-4）：
  Doc 50 §11.4 errata (per Owner D-4-4):
  - Doc 50 §11.4 当时写："`blessed` 维护状态：chjj/blessed 8 年无活动"。2026-05-27 `npm view blessed` 显示最近发布版本 `0.1.81` time = `2024-10-22T17:26:41.337Z`。maintainer 仍为 `chjj <chjjeffrey@gmail.com>`；repository 仍为 `git://github.com/chjj/blessed.git`。Doc 50 "8 年无活动" 说法在严格字面意义上**过时**；但 chjj/blessed 在 2022→2024 之间仅发 1 版，**"低活跃 / 单 maintainer / 高 bus-factor 风险"** 的整体判断仍然成立。
    Doc 50 §11.4 wrote: "`blessed` maintenance status: chjj/blessed 8 years without activity." The 2026-05-27 `npm view blessed` shows the latest published version `0.1.81` with `time = 2024-10-22T17:26:41.337Z`. The maintainer is still `chjj <chjjeffrey@gmail.com>` and the repository is still `git://github.com/chjj/blessed.git`. Doc 50's literal "8 years without activity" statement is **outdated**; however chjj/blessed published only 1 release between 2022 and 2024, so the overall judgement of "low activity / single maintainer / high bus-factor risk" still holds.
  - 本 DEC **不**重写 Doc 50；Doc 50 在 `DOC_MANIFEST.json` 中注册为 `operational_docs · himo_core_runtime_tui_design_memo` (per WP-A5-DOC-ARCHIVE-IMPLEMENT N-1 决策，applicable base `242cce4`)，正文保持 byte-equivalent；本 errata 仅作为 DEC-077 entry 内的就地更正记录，供未来 audit 在 DEC-077 entry 中查阅。
    This DEC does NOT rewrite Doc 50; Doc 50 stays registered in `DOC_MANIFEST.json` as `operational_docs · himo_core_runtime_tui_design_memo` (per the WP-A5-DOC-ARCHIVE-IMPLEMENT N-1 decision, applicable base `242cce4`), and its body remains byte-equivalent; this errata is recorded inline within the DEC-077 entry only, so that future audits can find it inside DEC-077.
  - blessed-contrib 在 Doc 50 §11.4 中描述为 "`blessed-contrib` 仍维护"。本 errata 更正：2022-06-13 之后 4 年未发版（截至 2026-05-27），加之锁定 `chalk@^1.1.0` / `lodash` / `marked@^4` 等老化依赖，应视为 **deeply stale**；任何未来 Phase 4B 引入 blessed-contrib 的提案需在新 DEC 中重新评估这一事实。
    blessed-contrib was described in Doc 50 §11.4 as "`blessed-contrib` still maintained". This errata corrects that: as of 2026-05-27 it has been 4 years without a release since 2022-06-13, and it locks in stale dependencies such as `chalk@^1.1.0` / `lodash` / `marked@^4`, so it should be regarded as **deeply stale**; any future Phase 4B proposal to introduce blessed-contrib must re-evaluate this fact in a new DEC.
- Frozen-path impact：
  Frozen-path impact:
  - 本 DEC 修改的 3 个文件（`DECISION_LOG.md` / `CHANGELOG.md` / `WORKING_ON.md`）均不在 `FROZEN_PATTERNS` 内。
    The three files modified by this DEC (`DECISION_LOG.md` / `CHANGELOG.md` / `WORKING_ON.md`) are not in `FROZEN_PATTERNS`.
  - 本 DEC **不**创建 `scripts/gate/frozen-exceptions/DEC-077_*.txt`；与 DEC-075 一样，因为没有触 frozen path 故无 ledger 需要。
    This DEC does NOT create `scripts/gate/frozen-exceptions/DEC-077_*.txt`; as with DEC-075, no ledger is needed because no frozen path is touched.
- References：
  References:
  - DEC-075 (`DECISION_LOG.md:2235`) — WP-A5-PHASE-1-DEC §Lifecycle 已预声明 "WP-A5-PHASE-4-DEC (dependency introduction evaluation) MUST be a standalone new DEC"；本 DEC-077 正是该预声明的 governance landing。
    DEC-075 (`DECISION_LOG.md:2235`) — its §Lifecycle pre-declared "WP-A5-PHASE-4-DEC (dependency introduction evaluation) MUST be a standalone new DEC"; this DEC-077 is the governance landing of that pre-declaration.
  - DEC-076 (`DECISION_LOG.md:2344`) — Canonical Source Realign — byte-equivalent；本 DEC-077 与 DEC-076 解耦。
    DEC-076 (`DECISION_LOG.md:2344`) — Canonical Source Realign — byte-equivalent; this DEC-077 is decoupled from DEC-076.
  - `Docs/50_HIMO_Core_Runtime_TUI_Design_Memo_zh.md` §6 / §10 / §11.1 / §11.4 / §12 — Phase 0 design memo；本 DEC-077 §Doc 50 errata 仅在本 DEC entry 内更正 §11.4 的 "8 年无活动" 字面说法，Doc 50 正文保持 byte-equivalent。
    `Docs/50_HIMO_Core_Runtime_TUI_Design_Memo_zh.md` §6 / §10 / §11.1 / §11.4 / §12 — Phase 0 design memo; this DEC-077's "Doc 50 errata" section corrects the literal "8 years without activity" wording in §11.4 inline within this DEC entry only, while Doc 50's body remains byte-equivalent.
  - `package.json` (devDependencies: `@types/node@^22.13.11`, `@types/ws@^8.5.14`, `tsx@^4.19.3`, `typescript@^5.8.2`, `vitest@^4.1.2`) + dependencies (`ws@^8.18.3`, `zod@^3.24.2`) — byte-equivalent；本 DEC 不改任一字节。
    `package.json` (devDependencies: `@types/node@^22.13.11`, `@types/ws@^8.5.14`, `tsx@^4.19.3`, `typescript@^5.8.2`, `vitest@^4.1.2`) plus dependencies (`ws@^8.18.3`, `zod@^3.24.2`) — byte-equivalent; this DEC modifies no byte.
  - 2026-05-27 `npm view` / `npm pack --dry-run` 实测数据（5 候选库）— 数据采集为只读元数据查询，零 install，零工作树变更；数据于本 DEC §Accepted design choices §Candidate library measured metadata 段内记录。
    2026-05-27 `npm view` / `npm pack --dry-run` measurements (5 candidate libraries) — captured purely as read-only metadata queries, with zero install and zero working-tree change; the data is recorded in the §Accepted design choices "Candidate library measured metadata" block of this DEC.
- Lifecycle：
  Lifecycle:
  - Owner 在 chat 中以 `进入 WP-A5-PHASE-4-DEC` 启动 plan-mode 评估（2026-05-27 ~15:52 UTC+8）。Opus 完成 plan-only 评估（含当前 himo-tui 状态盘点 + 5 候选库 npm view 实测数据 + 安全治理评估 + 方案 A-F + 推荐 A + 拆 Phase 4A/4B + DEC-077 设计 + Phase 4A 蓝图）。Owner 回复 `进入 WP-A5-PHASE-4-DEC-IMPLEMENT` 并拍板 7 项决策（D-4-1 = DEC-077；D-4-2 = 拆 4A + 4B；D-4-3 = 4B 备号 DEC-078 不强制；D-4-4 = inline Doc 50 §11.4 errata；D-4-5 = 4A 拆 3 子 WP；D-4-6 = gate commit；D-4-7 = 未来若引入首选重评 terminal-kit 但不预授权）。
    The owner initiated the plan-mode evaluation in chat with `进入 WP-A5-PHASE-4-DEC` (2026-05-27 ~15:52 UTC+8). Opus completed the plan-only evaluation (current himo-tui status inventory + 5 candidate library `npm view` measurements + safety / governance assessment + options A-F + recommendation A + Phase 4A / 4B split + DEC-077 design + Phase 4A blueprint). The owner replied `进入 WP-A5-PHASE-4-DEC-IMPLEMENT` and ratified 7 decisions (D-4-1 = DEC-077; D-4-2 = split 4A + 4B; D-4-3 = 4B placeholder DEC-078, not enforced; D-4-4 = inline Doc 50 §11.4 errata; D-4-5 = 4A split into 3 sub-WPs; D-4-6 = gate commit; D-4-7 = future re-evaluation prefers terminal-kit but is NOT pre-authorised).
  - 本 DEC commit message：`chore(governance): adopt DEC-077 zero-dep TUI Phase 4 plan`。
    This DEC's commit message: `chore(governance): adopt DEC-077 zero-dep TUI Phase 4 plan`.
  - 本 DEC 的 baseline 父提交是 `07431ff`（CHORE-WORKING-ON-04 commit）；前置链路：DEC-075 (`himo-tui Phase 1 landing auth`) → WP-A5-PHASE-1-IMPLEMENT (`b4b3b7c`) → WP-A5-PHASE-2-IMPLEMENT (`1b2a1c6`) → WP-A5-PHASE-3-IMPLEMENT (`c2c9981`) → CHORE-CHECKPOINT-RULE-V2-COMMIT (`4775575`) → CHORE-WORKING-ON-04 (`07431ff`) → DEC-077 本 commit (governance landing)。
    This DEC's baseline parent commit is `07431ff` (the CHORE-WORKING-ON-04 commit); prerequisite chain: DEC-075 (`himo-tui Phase 1 landing auth`) → WP-A5-PHASE-1-IMPLEMENT (`b4b3b7c`) → WP-A5-PHASE-2-IMPLEMENT (`1b2a1c6`) → WP-A5-PHASE-3-IMPLEMENT (`c2c9981`) → CHORE-CHECKPOINT-RULE-V2-COMMIT (`4775575`) → CHORE-WORKING-ON-04 (`07431ff`) → DEC-077 (this commit, governance landing).
  - 本 DEC commit 通过 CHORE-GOV-02 之后的 writable channel push（`github-joi-write` 别名，零 `GIT_SSH_COMMAND` workaround）。
    This DEC's commit is pushed via the writable channel established post-CHORE-GOV-02 (`github-joi-write` alias; zero `GIT_SSH_COMMAND` workaround).
  - 本 DEC **不**预授权后续 commit。WP-A5-PHASE-4A-i / 4A-ii / 4A-iii 各自启动需 owner 显式 kickoff；WP-A5-PHASE-4B-DEPENDENCY-INTRO-DEC 启动需独立新 DEC（备号 DEC-078，本 DEC 不强制预占）。
    This DEC pre-authorises NO subsequent commit. WP-A5-PHASE-4A-i / 4A-ii / 4A-iii each require an explicit owner kickoff to start; WP-A5-PHASE-4B-DEPENDENCY-INTRO-DEC's startup requires a standalone new DEC (placeholder DEC-078; this DEC does not preemptively reserve that number).

---

## DEC-078 — MTRS File Writer Endpoint Authorization (WP-A5-REHEARSAL-OPERATOR-PHASE-3-DEC-IMPLEMENT)

- 决策：本 DEC 授权 himo runtime 暴露**两个** dev-only HTTP endpoint 把 Rehearsal Operator Panel 生成的 MTRS markdown draft 从浏览器内存写入 HIMO-KL-JOI canonical repo 的 `Docs/Manual_Test_Records/<YYYY-MM-DD>_<wp-id-lowercase>_<short-tag>.md` 路径。Endpoint 共两个：(A) `POST /api/dev/mtrs/validate-record` — 服务端独立执行 R1-R10 红线扫描 + filename 白名单 + Front-matter schema 检查，**不**写盘；(B) `POST /api/dev/mtrs/write-record` — 通过 validate 后写盘到 white-list 路径，**不**做任何 git mutation（不 `git add` / 不 `git commit` / 不 `git push`）。本 DEC 不解锁任何代码改动；本 DEC 不实施任何 endpoint；后续 Phase 3A / 3B 实施 WP 各自启动需 owner 独立 kickoff。本 DEC **不**预授权 Phase 3C（README Index updater）/ Phase 3D（commit helper）任一；如未来启动 3C / 3D，必须独立新 DEC。
  Decision: this DEC authorises the himo runtime to expose **two** dev-only HTTP endpoints that write the MTRS markdown draft generated by the Rehearsal Operator Panel — from the browser's memory to a path on the HIMO-KL-JOI canonical repo under `Docs/Manual_Test_Records/<YYYY-MM-DD>_<wp-id-lowercase>_<short-tag>.md`. Two endpoints total: (A) `POST /api/dev/mtrs/validate-record` — server-side independently runs R1-R10 redline scrubbing + filename whitelist + Front-matter schema check, with NO disk write; (B) `POST /api/dev/mtrs/write-record` — once validate has passed, writes to a whitelisted path, with NO git mutation (no `git add` / no `git commit` / no `git push`). This DEC unlocks no code change; this DEC implements no endpoint; each subsequent Phase 3A / 3B implementation WP requires its own owner kickoff. This DEC pre-authorises NEITHER Phase 3C (README Index updater) NOR Phase 3D (commit helper); if 3C / 3D is ever started in the future, it requires a fresh new DEC.
- 为什么 File Writer 需要 DEC（DEC trigger 判定）：
  Why the File Writer requires a DEC (DEC trigger judgement):
  - Phase 1 read-only operator panel（landed via WP-A5-REHEARSAL-OPERATOR-PHASE-1-READONLY-IMPLEMENT + Tune-01）走 docs-only / P-1 路线，**不**需要 DEC：客户端零 POST / 零 file write / 零 mutation surface；MTRS draft 在浏览器内存生成，仅通过 `clipboard.writeText` / `<a download>` 两条客户端通道出箱；HEAD-equivalent precedent 与 Doc 48 / Doc 49 / Doc 50 一致。
    Phase 1 read-only operator panel (landed via WP-A5-REHEARSAL-OPERATOR-PHASE-1-READONLY-IMPLEMENT plus Tune-01) followed the docs-only / P-1 route and did NOT require a DEC: the client emits zero POST / file write / mutation surface; the MTRS draft is generated in browser memory and exits only via the `clipboard.writeText` / `<a download>` client-side channels; the HEAD-equivalent precedent aligns with Doc 48 / Doc 49 / Doc 50.
  - Phase 3 File Writer 跨过的边界共 4 条：(1) **首次** runtime endpoint 拥有 `writeFile` 能力 — DEC-063 §9.A 明确 "no disk write" 是 Roadshow ingest 模块的硬红线；(2) **首次** runtime endpoint 拥有"影响 git working tree、影响下一次 `gate verify` snapshot"的能力；(3) **首次** 浏览器侧请求会触达持久化 mutation；(4) **首次** dev-only endpoint 与 Doc 51 MTRS 章程产生写入耦合（章程 §13 Non-claims "未新增 HTTP / WebSocket endpoint" 描述章程发布时的状态，本 DEC 后该 invariant 由 endpoint authorization 范围接力）。
    Phase 3 File Writer crosses four boundaries: (1) **first time** a runtime endpoint owns the `writeFile` capability — DEC-063 §9.A states "no disk write" is a hard redline for the Roadshow ingest module; (2) **first time** a runtime endpoint owns the capability to "affect the git working tree and the next `gate verify` snapshot"; (3) **first time** a browser-originated request can land a persistent mutation; (4) **first time** a dev-only endpoint couples with the Doc 51 MTRS charter for write — the charter's §13 Non-claim "no new HTTP / WebSocket endpoint" describes the charter's state at publication; from this DEC onwards that invariant is succeeded by the endpoint authorization scope here.
  - Endpoint 性质对比：与已有 5 个 endpoint 相比（`GET /health` / `GET /api/runs` / `GET /api/run-report` / `GET /api/dev/roadshow/latest` / `GET /api/dev/roadshow/history` 全为 read-only；`POST /api/dev/roadshow/signal` 为 dev-only POST 写入 in-memory ring buffer **不**写盘 per DEC-063），本 DEC 的两个 endpoint 是项目内首次 **disk-write capable** 的 HTTP endpoint，构成新 mutation surface。
    Endpoint nature comparison: against the 5 existing endpoints (`GET /health` / `GET /api/runs` / `GET /api/run-report` / `GET /api/dev/roadshow/latest` / `GET /api/dev/roadshow/history` are all read-only; `POST /api/dev/roadshow/signal` is a dev-only POST writing to an in-memory ring buffer with NO disk write per DEC-063), the two endpoints authorised by this DEC are the project's first **disk-write capable** HTTP endpoints, constituting a new mutation surface.
- Phase 3A · `POST /api/dev/mtrs/validate-record` 授权边界：
  Phase 3A · `POST /api/dev/mtrs/validate-record` authorization boundary:
  - 性质：纯校验、**不**写盘、**不**改 git；可被 owner 反复调用作为 dry-run；其失败响应仅返回命中红线类别（`errors:["R1","R3"]`）**不**返回命中正文（防 oracle 攻击）。
    Nature: pure validation, NO disk write, NO git mutation; can be invoked repeatedly by the owner as a dry-run; failure responses return only the matched redline categories (`errors:["R1","R3"]`) and NEVER the matched literal content (defends against oracle attacks).
  - 输入：JSON `{ markdown: string, filename?: string }`。
    Input: JSON `{ markdown: string, filename?: string }`.
  - 输出闭集：`{ ok:true, valid:true }` / `{ ok:false, reason:string, errors:string[] }`。
    Closed output set: `{ ok:true, valid:true }` / `{ ok:false, reason:string, errors:string[] }`.
  - 执行：(1) feature flag `JOI_MTRS_FILE_WRITER_ENABLED === "true"` 必须命中（per-call parse、never cached、仅字面量 `"true"` 启用，复用 DEC-063 OQ-B pattern）；(2) Origin gate default-deny non-local（接受 missing Origin / `localhost` / `127.0.0.1` / `::1`，其它一律 403，复用 DEC-063 OQ-C pattern）；(3) Content-Type 必须 `application/json`；(4) body cap ≤ 256 KiB（含 markdown 200 KiB 上限 + JSON 包装余量）；(5) R1-R10 scrubber（per Doc 51 §8）独立服务端实现，**不**信任客户端 scrubber；(6) filename 白名单（per Doc 51 §6）regex 匹配 + path-resolve guard；(7) Front-matter 11 字段必需项检查（per Doc 51 §7.0）+ status 取值闭集校验（per Doc 51 §5）。
    Execution: (1) the feature flag `JOI_MTRS_FILE_WRITER_ENABLED === "true"` must match (per-call parsed, never cached, only the literal `"true"` enables — reuses the DEC-063 OQ-B pattern); (2) Origin gate default-deny non-local (accepts missing Origin / `localhost` / `127.0.0.1` / `::1`, rejects everything else with 403 — reuses the DEC-063 OQ-C pattern); (3) Content-Type must be `application/json`; (4) body cap ≤ 256 KiB (markdown 200 KiB ceiling plus JSON wrapping headroom); (5) the R1-R10 scrubber (per Doc 51 §8) is implemented server-side independently and does NOT trust the client-side scrubber; (6) the filename whitelist (per Doc 51 §6) checks both regex match and path-resolve guard; (7) Front-matter 11-field-required check (per Doc 51 §7.0) plus status enum check (per Doc 51 §5).
- Phase 3B · `POST /api/dev/mtrs/write-record` 授权边界：
  Phase 3B · `POST /api/dev/mtrs/write-record` authorization boundary:
  - 性质：写盘 endpoint；写入路径严格闭集 `Docs/Manual_Test_Records/<filename>` 且 filename 满足白名单；**不**做任何 git mutation。
    Nature: disk-write endpoint; the write path is a strict closed set `Docs/Manual_Test_Records/<filename>` with the filename meeting the whitelist; performs NO git mutation.
  - 输入：JSON `{ markdown: string, filename: string, ownerAuthorizationToken: string }`，其中 `ownerAuthorizationToken` 由客户端 Owner checkbox 勾选时生成的 in-memory token 透传，服务端校验非空但**不**作密码学绑定（owner 在 UI 处的勾选意图是首要授权来源，token 仅作 client→server 信号传递不作密钥）。
    Input: JSON `{ markdown: string, filename: string, ownerAuthorizationToken: string }`, where `ownerAuthorizationToken` is an in-memory token generated client-side when the Owner checkbox is ticked; the server validates non-emptiness but does NOT cryptographically bind it (the owner's checkbox tick in the UI is the primary authorization source; the token is a client→server signal channel, not a key).
  - 输出闭集：`{ ok:true, path:string, gitStatus:{ untracked_added:string[], clean_except_walla_wem:boolean }, nextSteps:string[] }` / `{ ok:false, reason:string, errors:string[] }`。
    Closed output set: `{ ok:true, path:string, gitStatus:{ untracked_added:string[], clean_except_walla_wem:boolean }, nextSteps:string[] }` / `{ ok:false, reason:string, errors:string[] }`.
  - 执行：(1) 同 Phase 3A 的 flag / Origin / Content-Type / body cap / scrubber / filename / Front-matter 全部校验；(2) **额外** dirty-tree gate — `spawnSync('git', ['status','--porcelain'])` 解析输出，除 Walla WEM Manus 报告 untracked 一条之外，任何其他 `M` / `A` / `D` / `R` / `C` / `??` / `!!` 状态文件存在则拒绝 409 + 返回 `dirty_files:[]` 摘要；(3) **额外** 同名 record 文件存在检查 — `fs.writeFile(path, content, { flag: 'wx' })` 利用 POSIX `O_EXCL` 在 race-free 条件下保证不覆盖（已存在则原生 EEXIST → 409）；(4) `path.resolve(ROOT_DIR, "Docs/Manual_Test_Records", filename)` 后**再**判 `resolved.startsWith(path.resolve(ROOT_DIR, "Docs/Manual_Test_Records") + path.sep)`（双层防 `..` 绕过 regex）；(5) 写盘成功后**不**调 `git add`、**不**调 `git commit`、**不**调 `git push`；响应明确返回 `nextSteps:["bash scripts/joi-after-action-gate.sh verify","bash scripts/joi-after-action-gate.sh commit '<msg>' <file>"]` 告知 owner 下一步仍需在 HIMO-KL-JOI worker 手工 `gate verify` + `gate commit`。
    Execution: (1) the same flag / Origin / Content-Type / body cap / scrubber / filename / Front-matter checks as Phase 3A; (2) **additional** dirty-tree gate — `spawnSync('git', ['status','--porcelain'])` parses output; with the single Walla WEM Manus report untracked exception, the presence of any other `M` / `A` / `D` / `R` / `C` / `??` / `!!` file causes rejection 409 plus a `dirty_files:[]` summary; (3) **additional** same-name-record existence check — `fs.writeFile(path, content, { flag: 'wx' })` leverages POSIX `O_EXCL` for a race-free no-overwrite guarantee (a pre-existing file triggers native EEXIST → 409); (4) `path.resolve(ROOT_DIR, "Docs/Manual_Test_Records", filename)` is **then** further checked with `resolved.startsWith(path.resolve(ROOT_DIR, "Docs/Manual_Test_Records") + path.sep)` (two-layer defence against `..` bypassing the regex); (5) on a successful write the endpoint does NOT invoke `git add`, does NOT invoke `git commit`, does NOT invoke `git push`; the response explicitly returns `nextSteps:["bash scripts/joi-after-action-gate.sh verify","bash scripts/joi-after-action-gate.sh commit '<msg>' <file>"]` to inform the owner the next step still requires manual `gate verify` + `gate commit` on the HIMO-KL-JOI worker.
- 锁定红线（本 DEC 必锁，与 owner kickoff 12 项一一对应）：
  Locked redlines (this DEC must lock, one-to-one with the 12 items in the owner kickoff):
  - **R-W1 endpoint default-off**：feature flag `JOI_MTRS_FILE_WRITER_ENABLED` 默认 `false`，仅字面量 `"true"` 启用，per-call parse，never cached；flag 未启用时任何请求一律 403 `JOI_MTRS_FILE_WRITER_ENABLED is false`。
    R-W1 endpoint default-off: feature flag `JOI_MTRS_FILE_WRITER_ENABLED` defaults to `false`, only the literal `"true"` enables, per-call parsed, never cached; any request while the flag is off returns 403 `JOI_MTRS_FILE_WRITER_ENABLED is false`.
  - **R-W2 local-only / Origin gate**：Origin gate default-deny non-local；接受 missing Origin / `localhost` / `127.0.0.1` / `::1`，其它一律 403；本 DEC **不**实施 `JOI_MTRS_FILE_WRITER_TRUST_REMOTE`（与 DEC-063 OQ-C 一致）。
    R-W2 local-only / Origin gate: Origin gate default-deny non-local; accepts missing Origin / `localhost` / `127.0.0.1` / `::1`, rejects everything else with 403; this DEC does NOT implement `JOI_MTRS_FILE_WRITER_TRUST_REMOTE` (consistent with DEC-063 OQ-C).
  - **R-W3 filename whitelist**：filename 必须匹配 `^[0-9]{4}-[0-9]{2}-[0-9]{2}_[a-z0-9-]+(_[a-z0-9-]+)?\.md$`（per Doc 51 §6）；不含路径分隔符 `/` `\`；ASCII only；不含 `..`；resolved path 必须 startsWith `path.resolve(ROOT_DIR, "Docs/Manual_Test_Records") + path.sep`；任意违例 400。
    R-W3 filename whitelist: the filename must match `^[0-9]{4}-[0-9]{2}-[0-9]{2}_[a-z0-9-]+(_[a-z0-9-]+)?\.md$` (per Doc 51 §6); no path separator `/` `\`; ASCII only; no `..`; the resolved path must startsWith `path.resolve(ROOT_DIR, "Docs/Manual_Test_Records") + path.sep`; any violation returns 400.
  - **R-W4 server-side scrubber R1-R10**：服务端独立执行（per Doc 51 §8），**不**信任客户端 scrubber；正则包括但不限于 `sk-` API key 前缀 / `ghp_` `gho_` `ghs_` `ghu_` `ghr_` GitHub PAT 前缀 / `-----BEGIN` PEM-PGP block 头 / macOS personal home (`/Users/...`) 形态 / Windows personal home (`C:\Users\...`) 形态 / `.env` dotenv 文件提及 / sessionId-turnId 未脱敏 / base64-like 长 blob (≥ 400 字符) / body > 200 KiB；失败响应**不**回显命中正文。
    R-W4 server-side scrubber R1-R10: implemented server-side independently (per Doc 51 §8) and does NOT trust the client-side scrubber; the regex set includes but is not limited to `sk-` API key prefix / `ghp_` `gho_` `ghs_` `ghu_` `ghr_` GitHub PAT prefixes / `-----BEGIN` PEM-PGP block header / macOS personal home `/Users/...` shape / Windows personal home `C:\Users\...` shape / `.env` dotenv filename mention / unredacted sessionId-turnId / base64-like long blob (≥ 400 chars) / body > 200 KiB; failure responses do NOT echo the matched literal content.
  - **R-W5 dirty-tree gate**：`git status --porcelain` 解析；除 Walla WEM Manus 报告 untracked 一条之外，任何其他 `M` / `A` / `D` / `R` / `C` / `??` / `!!` 状态文件存在则拒 409；同名 record 文件已存在则拒 409（`fs.writeFile { flag: 'wx' }` POSIX `O_EXCL` race-free 双保险）。
    R-W5 dirty-tree gate: parse `git status --porcelain`; with the single Walla WEM Manus report untracked exception, the presence of any other `M` / `A` / `D` / `R` / `C` / `??` / `!!` file rejects 409; a pre-existing same-name record file rejects 409 (`fs.writeFile { flag: 'wx' }` provides race-free POSIX `O_EXCL` double safety).
  - **R-W6 no auto-commit**：endpoint **不**调 `git add`、**不**调 `git commit`、**不**调 `child_process.spawn(...,['add',...]|['commit',...])`；grep `src/dev/mtrs/**` 源码 0 命中 `git\\s+(add|commit)`。
    R-W6 no auto-commit: the endpoint does NOT invoke `git add`, does NOT invoke `git commit`, does NOT call `child_process.spawn(...,['add',...]|['commit',...])`; grep on `src/dev/mtrs/**` returns zero matches for `git\\s+(add|commit)`.
  - **R-W7 no auto-push**：endpoint **不**调 `git push`、**不**调 `git fetch`、**不**调 `git pull`；grep `src/dev/mtrs/**` 源码 0 命中 `git\\s+(push|fetch|pull)`。
    R-W7 no auto-push: the endpoint does NOT invoke `git push`, `git fetch`, or `git pull`; grep on `src/dev/mtrs/**` returns zero matches for `git\\s+(push|fetch|pull)`.
  - **R-W8 no README / CHANGELOG / WORKING_ON auto-update**：endpoint **不**修改 `Docs/Manual_Test_Records/README.md` / `CHANGELOG.md` / `WORKING_ON.md` / `Docs/DOC_MANIFEST.json` / `DECISION_LOG.md` 任一字节；这些 governance artifact 仍由 worker 在 `gate commit` 阶段手工维护（与 Doc 51 §10 已声明的 owner-maintained 路径一致）。
    R-W8 no README / CHANGELOG / WORKING_ON auto-update: the endpoint modifies NO byte of `Docs/Manual_Test_Records/README.md` / `CHANGELOG.md` / `WORKING_ON.md` / `Docs/DOC_MANIFEST.json` / `DECISION_LOG.md`; these governance artefacts remain maintained by the worker during the `gate commit` stage (consistent with the owner-maintained path already declared in Doc 51 §10).
  - **R-W9 no send signal**：endpoint **不**触发 `/api/dev/roadshow/signal` POST、**不**调 `apple_bridge_emitter.mjs`、**不**与 WebSocket protocol / `ServerMessage` / `ClientMessage` / Unity-facing contract / `RoadshowSignal` schema 共享任何 mutation flow；File Writer flag `JOI_MTRS_FILE_WRITER_ENABLED` 与 Roadshow ingest flag `JOI_ROADSHOW_INGEST_ENABLED` 是**两条独立 flag**，never shared、never combined；Phase 2 send-enabled console（若未来启动）将使用第三条独立 flag，三 flag 之间无 OR / AND / XOR 组合语义。
    R-W9 no send signal: the endpoint does NOT trigger `POST /api/dev/roadshow/signal`, does NOT invoke `apple_bridge_emitter.mjs`, shares no mutation flow with the WebSocket protocol / `ServerMessage` / `ClientMessage` / Unity-facing contract / `RoadshowSignal` schema; the File Writer flag `JOI_MTRS_FILE_WRITER_ENABLED` and the Roadshow ingest flag `JOI_ROADSHOW_INGEST_ENABLED` are **two independent flags**, never shared, never combined; the Phase 2 send-enabled console (if ever started) will use a third independent flag, with no OR / AND / XOR combination semantics across the three.
  - **R-W10 no auto README Index update**：本 DEC **不**授权自动更新 `Docs/Manual_Test_Records/README.md` 的 `## Index` 段；Phase 3C README Index updater 是后续可选阶段，启动需独立 DEC 扩写或独立新 DEC。
    R-W10 no auto README Index update: this DEC does NOT authorise auto-updating the `## Index` section of `Docs/Manual_Test_Records/README.md`; the Phase 3C README Index updater is a future optional stage that requires a DEC extension or a fresh new DEC at startup.
  - **R-W11 no auto commit helper**：本 DEC **不**授权 endpoint 触发 `gate commit` 或任意 git mutation；Phase 3D commit helper 是后续 strong-not-recommended 选项，启动需独立新 DEC 单独审议。
    R-W11 no auto commit helper: this DEC does NOT authorise the endpoint to trigger `gate commit` or any git mutation; the Phase 3D commit helper is a future strongly-not-recommended option that requires a standalone new DEC with separate deliberation at startup.
  - **R-W12 no runtime contract change**：本 DEC **不**改变任何 runtime contract / endpoint schema / WebSocket protocol / `RoadshowSignal` schema / Unity-facing contract / `ServerMessage` / `ClientMessage`；新 endpoint 在 `src/websocket/server.ts` 的 routing 表中新增 2 条分支，但**不**触 WS upgrade path、**不**触 `wss.handleUpgrade`、**不**改 `WebSocketServer` 构造、**不**改 GAP-04 audio route、**不**改 DEC-063 Roadshow 三 endpoint 任一字节。
    R-W12 no runtime contract change: this DEC changes no runtime contract / endpoint schema / WebSocket protocol / `RoadshowSignal` schema / Unity-facing contract / `ServerMessage` / `ClientMessage`; the new endpoints add two branches to the routing table in `src/websocket/server.ts` but touch NO WS upgrade path, NO `wss.handleUpgrade`, NO `WebSocketServer` constructor, NO GAP-04 audio route, and NO byte of the DEC-063 Roadshow three-endpoint set.
- Phase 3C / 3D 不在本 DEC 自动授权范围内：
  Phase 3C / 3D are NOT in this DEC's automatic authorization scope:
  - **Phase 3C · README Index updater**（可选 / 默认不推荐）：endpoint 自动 prepend 一行 Index entry 到 `Docs/Manual_Test_Records/README.md` § 3 Index。本 DEC **不**预授权；若未来 owner 显式 kickoff 启动，必须 (a) DEC-078 §C 追写一段授权扩写，或 (b) 独立新 DEC（备号 DEC-079）；两条路径任选其一，由 owner 决定。
    Phase 3C · README Index updater (optional / default not recommended): the endpoint would auto-prepend one Index entry line to `Docs/Manual_Test_Records/README.md` §3 Index. This DEC does NOT pre-authorise; if the owner ever explicitly kicks it off, it requires either (a) an authorisation extension appended to this DEC-078 §C, or (b) a standalone new DEC (placeholder DEC-079); the owner picks one of the two paths.
  - **Phase 3D · commit helper**（强不推荐）：把 owner 输入的 commit message 写入 `/tmp/joi_mtrs_pending_commit_msg.txt`、或直接触发 `gate commit`。本 DEC **强**不推荐 — 把 commit 权下放给浏览器 UI 超出 DEC-078 边界。若 owner 坚持，必须独立新 DEC（备号 DEC-079 / DEC-080，本 DEC 不强制预占）+ 必须 frozen-exception 评估（commit 路径直接接触 `gate commit` 是治理硬边界）+ 独立 owner 决策。
    Phase 3D · commit helper (strongly not recommended): would write the owner-typed commit message into `/tmp/joi_mtrs_pending_commit_msg.txt` or directly trigger `gate commit`. This DEC **strongly** does not recommend it — handing commit power to the browser UI exceeds the DEC-078 boundary. If the owner insists, it requires a standalone new DEC (placeholder DEC-079 / DEC-080; this DEC does not preemptively reserve those numbers) plus a frozen-exception evaluation (the commit path directly touching `gate commit` is a governance hard boundary) plus an independent owner decision.
- 实施边界（本 DEC 自身严格限定）：
  Implementation boundary (this DEC strictly limited to):
  - 允许修改文件（本 DEC commit）：`DECISION_LOG.md`（本 DEC 主体追加）/ `Docs/51_Manual_Test_Record_System_zh.md`（§13 注释 + §14 DEC-078 cross-reference）/ `Docs/Manual_Test_Records/README.md`（§5 Cross-references 追加 DEC-078）/ `WORKING_ON.md` / `CHANGELOG.md`。
    Files allowed to modify (this DEC's commit): `DECISION_LOG.md` (append this DEC's body) / `Docs/51_Manual_Test_Record_System_zh.md` (§13 note plus §14 DEC-078 cross-reference) / `Docs/Manual_Test_Records/README.md` (append DEC-078 to §5 Cross-references) / `WORKING_ON.md` / `CHANGELOG.md`.
  - 严格禁止修改：`src/**` / `tests/**` / `public/**` / `tools/**` / `scripts/**` / `package.json` / `package-lock.json` / `tsconfig.json` / `Docs/DOC_MANIFEST.json` / `Docs/00_*` ~ `Docs/26_*` / `scripts/gate/frozen-exceptions/**` 任一字节。
    Strictly forbidden to modify: any byte of `src/**` / `tests/**` / `public/**` / `tools/**` / `scripts/**` / `package.json` / `package-lock.json` / `tsconfig.json` / `Docs/DOC_MANIFEST.json` / `Docs/00_*` through `Docs/26_*` / `scripts/gate/frozen-exceptions/**`.
  - Frozen-path impact：**无**。本 DEC **不**触 frozen path（Docs/00-26 字节等价 / DEC-001 … DEC-077 字节等价 / DOC_MANIFEST 字节等价 / frozen-exception ledger 字节等价）；**不**需要 frozen exception。Phase 3A / 3B 实施 WP 新建 `src/dev/mtrs/**` + `tests/dev/mtrs/**` + 修改 `src/websocket/server.ts` + 修改 `public/debug.html`，全部在非 frozen 范围内；Phase 3A / 3B 自身也不需 frozen-exception。
    Frozen-path impact: NONE. This DEC does NOT touch the frozen path (Docs/00-26 byte-equivalent / DEC-001 … DEC-077 byte-equivalent / DOC_MANIFEST byte-equivalent / frozen-exception ledger byte-equivalent); does NOT require a frozen exception. The Phase 3A / 3B implementation WPs will create `src/dev/mtrs/**` plus `tests/dev/mtrs/**`, modify `src/websocket/server.ts`, and modify `public/debug.html`, all in the non-frozen range; Phase 3A / 3B themselves require NO frozen-exception either.
- 落地路径建议（per WP-A5 Rehearsal Operator Phase 3 File Writer DEC-PREP 路径 A）：
  Landing path recommendation (per WP-A5 Rehearsal Operator Phase 3 File Writer DEC-PREP route A):
  - **本 commit**（WP-A5-REHEARSAL-OPERATOR-PHASE-3-DEC-IMPLEMENT）—— DEC-078 落地、Doc 51 §13 / §14 收尾、README §5 收尾、CHANGELOG + WORKING_ON 更新；零 src / public / tests / scripts / tools / package / lockfile / tsconfig / DOC_MANIFEST 字节改动。
    **This commit** (WP-A5-REHEARSAL-OPERATOR-PHASE-3-DEC-IMPLEMENT) — lands DEC-078, finishes Doc 51 §13 / §14, finishes README §5, updates CHANGELOG plus WORKING_ON; zero src / public / tests / scripts / tools / package / lockfile / tsconfig / DOC_MANIFEST byte change.
  - **下一 commit · WP-A5-REHEARSAL-OPERATOR-PHASE-3A-VALIDATE-ONLY-IMPLEMENT**（待 owner 显式 kickoff）—— 新建 `src/dev/mtrs/{mtrsFilenameValidator,mtrsScrubber,mtrsConfig,index}.ts` + `src/websocket/server.ts` 追加 1 routing 分支 + 新建 `tests/dev/mtrs/{validate,scrubber,filename}.test.ts` + `public/debug.html` 追加 Validate Draft 按钮与状态显示区 + CHANGELOG + WORKING_ON；预计 ~30 新单测；commit message `feat(dev): MTRS validate-record endpoint (DEC-078 §A; Phase 3A; flag-gated default-off)`。
    **Next commit · WP-A5-REHEARSAL-OPERATOR-PHASE-3A-VALIDATE-ONLY-IMPLEMENT** (pending owner explicit kickoff) — creates `src/dev/mtrs/{mtrsFilenameValidator,mtrsScrubber,mtrsConfig,index}.ts`, appends one routing branch in `src/websocket/server.ts`, creates `tests/dev/mtrs/{validate,scrubber,filename}.test.ts`, appends a Validate Draft button plus status display area in `public/debug.html`, plus CHANGELOG plus WORKING_ON; ~30 new unit tests projected; commit message `feat(dev): MTRS validate-record endpoint (DEC-078 §A; Phase 3A; flag-gated default-off)`.
  - **观察期** — Phase 3A 落地后由 owner 用 validate-only 跑数次实际 MTRS draft 检查，观察 1-2 周，发现 UX 与 schema gap。
    **Observation window** — after Phase 3A lands, the owner runs validate-only against a few real MTRS drafts and observes for 1-2 weeks to surface UX and schema gaps.
  - **再后续 commit · WP-A5-REHEARSAL-OPERATOR-PHASE-3B-FILE-WRITER-IMPLEMENT**（待 owner 显式 kickoff）—— 新建 `src/dev/mtrs/{mtrsWriteHandler,mtrsDirtyTreeGate}.ts` + `src/dev/mtrs/index.ts` 追加 handleMtrsWrite 导出 + `src/websocket/server.ts` 追加第 2 routing 分支 + 新建 `tests/dev/mtrs/{write,dirtyTree}.test.ts` + `public/debug.html` 追加 filename input + Owner checkbox + Save button + next-steps banner + CHANGELOG + WORKING_ON；预计 ~20 新单测；commit message `feat(dev): MTRS write-record endpoint (DEC-078 §B; Phase 3B; flag-gated default-off; no auto-commit / no auto-push)`。
    **Subsequent commit · WP-A5-REHEARSAL-OPERATOR-PHASE-3B-FILE-WRITER-IMPLEMENT** (pending owner explicit kickoff) — creates `src/dev/mtrs/{mtrsWriteHandler,mtrsDirtyTreeGate}.ts`, appends a `handleMtrsWrite` export in `src/dev/mtrs/index.ts`, appends a second routing branch in `src/websocket/server.ts`, creates `tests/dev/mtrs/{write,dirtyTree}.test.ts`, appends filename input plus Owner checkbox plus Save button plus next-steps banner in `public/debug.html`, plus CHANGELOG plus WORKING_ON; ~20 new unit tests projected; commit message `feat(dev): MTRS write-record endpoint (DEC-078 §B; Phase 3B; flag-gated default-off; no auto-commit / no auto-push)`.
- Cross-references / 交叉引用：
  - DEC-063（`DECISION_LOG.md:` — Roadshow Multimodal Signal v1 HTTP ingest bridge 授权）—— pattern 复用：feature flag per-call parse + Origin gate default-deny non-local + body cap + Content-Type 校验 + 响应 envelope 闭集 + dev-only CORS。本 DEC **不**修改 DEC-063 任一字节；File Writer 是独立模块 `src/dev/mtrs/**` 与 Roadshow `src/roadshow/**` 解耦；DEC-063 §9.A "no disk write" 红线仅约束 Roadshow ingest 模块，不约束 File Writer（File Writer 由本 DEC-078 单独授权 disk write 能力）。
    DEC-063 (`DECISION_LOG.md:` — Roadshow Multimodal Signal v1 HTTP ingest bridge authorization) — pattern reuse: feature-flag per-call parse plus default-deny non-local Origin gate plus body cap plus Content-Type check plus closed-set response envelope plus dev-only CORS. This DEC modifies NO byte of DEC-063; the File Writer is an independent module `src/dev/mtrs/**` decoupled from Roadshow `src/roadshow/**`; DEC-063 §9.A's "no disk write" redline binds only the Roadshow ingest module, not the File Writer (the File Writer's disk-write capability is separately authorised by this DEC-078).
  - DEC-076（`DECISION_LOG.md:` — HIMO-KL-JOI 唯一工程真相源）—— 本 DEC 写入路径 `Docs/Manual_Test_Records/<*.md>` 仅指向 HIMO-KL-JOI canonical repo 的 `/home/agent/Joi_Prototype/Docs/Manual_Test_Records/`；不写 mirror / worker / backup（Win11 local / MacBook clone / Google Drive mirror / Manus sandbox 任一）。
    DEC-076 (`DECISION_LOG.md:` — HIMO-KL-JOI sole engineering source of truth) — this DEC's write path `Docs/Manual_Test_Records/<*.md>` points only to `/home/agent/Joi_Prototype/Docs/Manual_Test_Records/` on the HIMO-KL-JOI canonical repo; never writes to a mirror / worker / backup (no Win11 local / MacBook clone / Google Drive mirror / Manus sandbox).
  - DEC-077（`DECISION_LOG.md:` — TUI Phase 4 zero-dep lock）—— 本 DEC **不**与 DEC-077 任一字节冲突；DEC-077 §Lifecycle 提及的 placeholder DEC-078 是为 Phase 4B 依赖引入备号示例，明确"本 DEC 不强制预占"；本 DEC（File Writer）占用 DEC-078 编号经 owner 显式选择（per WP-A5 Rehearsal Operator Phase 3 File Writer DEC-PREP 路径 A 决策）；Phase 4B 依赖引入若未来启动需使用下一个明确编号（备选 DEC-079）。本 DEC 既不预占 DEC-079 也不撤销 DEC-077 关于 Phase 4B 备号的措辞 — 仅做编号 reassignment 的合规记录。
    DEC-077 (`DECISION_LOG.md:` — TUI Phase 4 zero-dep lock) — this DEC conflicts with NO byte of DEC-077; DEC-077 §Lifecycle's mention of placeholder DEC-078 was a placeholder for Phase 4B dependency introduction with the explicit "this DEC does not preemptively reserve that number"; this DEC (File Writer) takes the DEC-078 number per owner explicit selection (per the WP-A5 Rehearsal Operator Phase 3 File Writer DEC-PREP route A decision); should Phase 4B dependency introduction ever start, it will use the next available number (placeholder DEC-079). This DEC neither preemptively reserves DEC-079 nor withdraws DEC-077's Phase 4B placeholder wording — it merely records the compliant reassignment.
  - Doc 51（`Docs/51_Manual_Test_Record_System_zh.md` — MTRS Charter v1.0，per WP-QA-01-MTRS-IMPLEMENT 落地）—— File Writer 服务端 scrubber 红线集复用 Doc 51 §8 R1-R10；filename 白名单复用 Doc 51 §6；Front-matter 必需字段复用 Doc 51 §7.0；status 取值闭集复用 Doc 51 §5。Doc 51 §13 Non-claim "未新增 HTTP / WebSocket endpoint" 描述章程发布时的状态；本 DEC 后该 invariant 由 endpoint authorization 范围接力（Doc 51 §13 在本 commit 中追加一段 disclaimer，明示 endpoint 由本 DEC-078 授权而非章程自身引入）。
    Doc 51 (`Docs/51_Manual_Test_Record_System_zh.md` — MTRS Charter v1.0 landed via WP-QA-01-MTRS-IMPLEMENT) — the File Writer's server-side scrubber redline set reuses Doc 51 §8 R1-R10; the filename whitelist reuses Doc 51 §6; the Front-matter required fields reuse Doc 51 §7.0; the status enum reuses Doc 51 §5. Doc 51 §13's non-claim "no new HTTP / WebSocket endpoint" describes the charter at publication time; from this DEC onwards that invariant is succeeded by the endpoint authorization scope (Doc 51 §13 has a disclaimer appended in this commit, explicitly stating the endpoint is authorised by this DEC-078 rather than introduced by the charter itself).
  - public/debug.html line 2096 banner（Phase 1 read-only landing 时的硬编码 placeholder "Phase 3 file writer deferred to DEC-078/079"）—— 本 DEC 占用 DEC-078 与该 placeholder 一致；DEC-079 留作 Phase 4B 依赖引入备号 / Phase 3C / 3D 启动备号（视未来 owner kickoff 顺序确定）。public/debug.html 字面本 DEC commit **不**修改；待 Phase 3A 实施 WP 启动时同步更新 banner 文本（与本 DEC 的实施边界约定一致）。
    public/debug.html line 2096 banner (the hardcoded placeholder "Phase 3 file writer deferred to DEC-078/079" left when the Phase 1 read-only landing shipped) — this DEC's DEC-078 number is consistent with that placeholder; DEC-079 is left as the placeholder for Phase 4B dependency introduction / Phase 3C / 3D startup (decided by future owner kickoff ordering). The public/debug.html literal is NOT modified in this DEC's commit; the banner text is to be synchronised when the Phase 3A implementation WP starts (consistent with this DEC's implementation boundary).
- Lifecycle：
  Lifecycle:
  - Owner 在 chat 中以 `进入 WP-A5-REHEARSAL-OPERATOR-PHASE-3-FILE-WRITER-DEC-PREP` 启动 plan-mode 评估（2026-05-28 ~22:18 UTC+8）。Opus 出 checkpoint v2 plan-only 报告（含 12 个问题逐一回答 + 12 风险 + 3 阶段 WP 推荐 + 最终推荐路径 A）。Owner 回复 `进入 WP-A5-REHEARSAL-OPERATOR-PHASE-3-DEC-IMPLEMENT` 并确认 7 项决策：(D-3-1) 接受路径 A；(D-3-2) 先 DEC-078；(D-3-3) 后 Phase 3A validate-only；(D-3-4) 观察后再 Phase 3B write-record；(D-3-5) 不允许 auto commit / push；(D-3-6) 不允许 auto-update README / CHANGELOG / WORKING_ON；(D-3-7) 不允许 send-enabled console 与 writer 共用 flag。
    Owner initiated the plan-mode evaluation in chat with `进入 WP-A5-REHEARSAL-OPERATOR-PHASE-3-FILE-WRITER-DEC-PREP` (2026-05-28 ~22:18 UTC+8). Opus produced a checkpoint v2 plan-only report (answering 12 questions one by one plus 12 risks plus the 3-phase WP recommendation plus the final route-A recommendation). Owner replied `进入 WP-A5-REHEARSAL-OPERATOR-PHASE-3-DEC-IMPLEMENT` and ratified seven decisions: (D-3-1) accept route A; (D-3-2) DEC-078 first; (D-3-3) Phase 3A validate-only next; (D-3-4) observe then proceed to Phase 3B write-record; (D-3-5) no auto commit / push permitted; (D-3-6) no auto-update of README / CHANGELOG / WORKING_ON permitted; (D-3-7) no shared flag between the send-enabled console and the writer.
  - 本 DEC commit message：`dec(governance): authorize MTRS File Writer validate-first path`。
    This DEC's commit message: `dec(governance): authorize MTRS File Writer validate-first path`.
  - 本 DEC 的 baseline 父提交是 `dc9c5a3`（CHORE-GOV-01-PHASE-2-SECONDARY-CLEANUP commit）；前置链路：DEC-077 `145aa4a` → Phase 4A-i `35120fd` → Phase 4A-iii `90053d5` → Phase 4A-ii `d6f7cb3` → Phase 4A-ii hotfix `b44f38b` → Phase 4A-iv `08b609f` → Phase 4A-v `f87a47b` → Phase 4A-v hotfix `72f91c8` → Phase 4A-vi `73b9995` → CHORE-WORKING-ON-08 `cb70302` → CHORE-CHANGELOG-ROLL-01 `23487b1` → WP-QA-01-MTRS-IMPLEMENT `638d319` → CHORE-WORKING-ON-09 `59e3c0a` → WP-A5-REHEARSAL-OPERATOR-PHASE-1-READONLY-IMPLEMENT `ba8f3eb` → CHORE-WORKING-ON-10 `19ca8f2` → WP-A5-REHEARSAL-OPERATOR-PHASE-1-TUNE-01-IMPLEMENT `bcae0b4` → CHORE-WORKING-ON-11 `e478e3a` → CHORE-CONTEXT-BOOTSTRAP-01 `92a36ed` → WP-A5-FULL-REHEARSAL-RECORD-LANDING `2789c3e` → CHORE-CHANGELOG-ROLL-02 `4dc7461` → CHORE-GOV-DEC-NUMBERING-RECONCILIATION `82a4325` → CHORE-GOV-01-PHASE-2-SECONDARY-CLEANUP `dc9c5a3` → DEC-078 本 commit。
    This DEC's baseline parent commit is `dc9c5a3` (the CHORE-GOV-01-PHASE-2-SECONDARY-CLEANUP commit); prerequisite chain: DEC-077 `145aa4a` → Phase 4A-i `35120fd` → Phase 4A-iii `90053d5` → Phase 4A-ii `d6f7cb3` → Phase 4A-ii hotfix `b44f38b` → Phase 4A-iv `08b609f` → Phase 4A-v `f87a47b` → Phase 4A-v hotfix `72f91c8` → Phase 4A-vi `73b9995` → CHORE-WORKING-ON-08 `cb70302` → CHORE-CHANGELOG-ROLL-01 `23487b1` → WP-QA-01-MTRS-IMPLEMENT `638d319` → CHORE-WORKING-ON-09 `59e3c0a` → WP-A5-REHEARSAL-OPERATOR-PHASE-1-READONLY-IMPLEMENT `ba8f3eb` → CHORE-WORKING-ON-10 `19ca8f2` → WP-A5-REHEARSAL-OPERATOR-PHASE-1-TUNE-01-IMPLEMENT `bcae0b4` → CHORE-WORKING-ON-11 `e478e3a` → CHORE-CONTEXT-BOOTSTRAP-01 `92a36ed` → WP-A5-FULL-REHEARSAL-RECORD-LANDING `2789c3e` → CHORE-CHANGELOG-ROLL-02 `4dc7461` → CHORE-GOV-DEC-NUMBERING-RECONCILIATION `82a4325` → CHORE-GOV-01-PHASE-2-SECONDARY-CLEANUP `dc9c5a3` → DEC-078 (this commit).
  - 本 DEC commit 经 CHORE-GOV-02 之后的 writable channel push（`github-joi-write` 别名，零 `GIT_SSH_COMMAND` workaround）。
    This DEC's commit is pushed via the writable channel established post-CHORE-GOV-02 (`github-joi-write` alias; zero `GIT_SSH_COMMAND` workaround).
  - 本 DEC **不**预授权后续 commit。WP-A5-REHEARSAL-OPERATOR-PHASE-3A-VALIDATE-ONLY-IMPLEMENT / WP-A5-REHEARSAL-OPERATOR-PHASE-3B-FILE-WRITER-IMPLEMENT 各自启动需 owner 显式 kickoff；Phase 3C / Phase 3D 启动需独立新 DEC（备号 DEC-079，本 DEC 不强制预占）。
    This DEC pre-authorises NO subsequent commit. WP-A5-REHEARSAL-OPERATOR-PHASE-3A-VALIDATE-ONLY-IMPLEMENT / WP-A5-REHEARSAL-OPERATOR-PHASE-3B-FILE-WRITER-IMPLEMENT each require an explicit owner kickoff to start; Phase 3C / Phase 3D startup requires a standalone new DEC (placeholder DEC-079; this DEC does not preemptively reserve that number).

## DEC-079 — JOI Voice Runtime Integration Authorization (CosyVoice Canonical Voice → 8891 Runtime TTS) (WP-VOICE-RUNTIME-INTEGRATION-DEC-IMPLEMENT)

- 决策：本 DEC 授权一个**分阶段**框架，把 Route B 锁定的 CosyVoice canonical 中文女声（配方见 `Docs/Manual_Test_Records/2026-06-02_wp-voice-identity-canonical-01_routeb-canonical-locked.md`：CosyVoice3 zero-shot + 设计合成种子 `joi_canonical_ref_v1.wav` + `You are a helpful assistant.<|endofprompt|>` 前缀）接入 8891 runtime 的 TTS 输出路径。采用 **先 B 后 A** 架构：Phase B = 预生成固定语料经 GAP-04 audio route 客户端回放（过渡、零 GPU runtime 依赖）；Phase A = OPC 常驻 CosyVoice3 推理服务 + HIMO 新 `CosyVoiceTtsProvider`（实现既有 `StreamingTTSProvider` 接口）+ 音频经 audio route 播放（实时）。**本 DEC 不解锁任何代码改动、不实施任何阶段、不起 OPC 服务**；P1（OPC 推理服务）/ P2（CosyVoiceTtsProvider）/ P3（音频传输）/ P4（duplex 接入）各自启动需 Owner 独立显式 kickoff。详见 `Docs/77_JOI_Voice_Runtime_Integration_Plan_zh.md`。
  Decision: this DEC authorises a **phased** framework to integrate the Route-B-locked CosyVoice canonical Mandarin female voice (recipe in `Docs/Manual_Test_Records/2026-06-02_wp-voice-identity-canonical-01_routeb-canonical-locked.md`: CosyVoice3 zero-shot + designed-synthetic seed `joi_canonical_ref_v1.wav` + `You are a helpful assistant.<|endofprompt|>` prefix) into the 8891 runtime TTS output path. Architecture is **B-first then A**: Phase B = play pre-generated canned utterances to the client via the GAP-04 audio route (transition, zero GPU runtime dependency); Phase A = a resident CosyVoice3 inference service on the OPC + a new HIMO `CosyVoiceTtsProvider` (implementing the existing `StreamingTTSProvider` interface) + audio playback via the audio route (realtime). This DEC unlocks NO code change, implements NO phase, and starts NO OPC service; P1 (OPC inference service) / P2 (CosyVoiceTtsProvider) / P3 (audio transport) / P4 (duplex wiring) each require an explicit Owner kickoff. See `Docs/77_JOI_Voice_Runtime_Integration_Plan_zh.md`.
- 为什么 Voice Runtime 接入需要 DEC（DEC trigger 判定）：
  Why Voice runtime integration requires a DEC (DEC trigger judgement):
  - (1) **首次** runtime 在生产路径依赖外部 GPU 推理（OPC 从 DEC 红线 #7 的"仅 readonly 调研"升级为运行时依赖）；(2) **首次** 真实音频合成进入 TTS pipeline（此前 mock 发文本、probe 写盘不传音频）；(3) 触及音频传输契约（`tts_chunk` 文本 / GAP-04 audio route 的生产化使用）；(4) provider factory 接线新增真实 provider；(5) OPC 可用性/延迟与 runtime 耦合。以上跨 `Docs/CURRENT_CONTEXT.md` §3 红线 #7（OPC）/ #11（新 endpoint / 契约）/ #6 精神（runtime 行为变更），故需 DEC。
    (1) **first time** the runtime depends on external GPU inference on the production path (the OPC is upgraded from red-line-#7 "readonly research only" to a runtime dependency); (2) **first time** real audio synthesis enters the TTS pipeline (previously mock emits text and the probe writes to disk without transporting audio); (3) it touches the audio transport contract (`tts_chunk` text / productionising the GAP-04 audio route); (4) the provider factory wires a new real provider; (5) OPC availability/latency couples with the runtime. These cross `Docs/CURRENT_CONTEXT.md` §3 red lines #7 (OPC) / #11 (new endpoint / contract) / the spirit of #6 (runtime behavior change), so a DEC is required.
- Phase B · 固定回放过渡 授权边界：
  Phase B · canned-playback transition authorization boundary:
  - 性质：用 OPC 已产出的固定语料 WAV（如 Doc 72 定稿 20 句）经 GAP-04 audio route 在客户端回放；**不**做实时推理、**不**起 OPC 服务、**不**让 runtime 依赖 OPC 在线；仅验证"音频文件 → audio route → 客户端播放"链路。
    Nature: play OPC-produced canned WAVs (e.g., the Doc 72 final 20) to the client via the GAP-04 audio route; NO realtime inference, NO OPC service start, NO runtime dependency on OPC being online; only proves the "audio file → audio route → client playback" path.
  - flag default-off；先在 `public/debug.html` 验证；音频 WAV 不入 Git（artifacts 路径 / 运行时拉取）。
    flag default-off; verified in `public/debug.html` first; audio WAVs not in Git (artifacts path / runtime fetch).
- Phase A · OPC 实时推理 授权边界：
  Phase A · OPC realtime inference authorization boundary:
  - 性质：OPC 起常驻预热的 CosyVoice3 HTTP 推理服务（dev-gated、localhost/HIMO-only 绑定、**非 Docker**、micromamba env、**不**改 OPC 生产配置、**不**触 OPC container）；HIMO `CosyVoiceTtsProvider` 经 SSH 隧道/HTTP 调它取音频；flag `JOI_COSYVOICE_TTS_ENABLED` default-off、per-call parse、never cached；OPC 不可达时**优雅降级**回 `mockTtsProvider`，**不**让 runtime 崩溃或阻塞。
    Nature: the OPC runs a warm resident CosyVoice3 HTTP inference service (dev-gated, bound to localhost/HIMO-only, NON-Docker, micromamba env, NO OPC production config change, NO OPC container touch); the HIMO `CosyVoiceTtsProvider` calls it over an SSH tunnel/HTTP for audio; the flag `JOI_COSYVOICE_TTS_ENABLED` is default-off, per-call parsed, never cached; on OPC unreachability it gracefully degrades to `mockTtsProvider` and does NOT crash or block the runtime.
  - 接入 duplex 前**必须**实测跨主机往返 + CV3 推理延迟对 sync clock co-presence 预算的影响（P4）；若不满足实时，则先作非实时回放，**不**强行接 duplex 实时路径。
    Before duplex wiring, the cross-host round-trip plus CV3 inference latency impact on the sync-clock co-presence budget MUST be measured (P4); if realtime is not met, fall back to non-realtime playback first and do NOT force the duplex realtime path.
- 锁定红线 R-V1..R-V12：
  Locked redlines R-V1..R-V12:
  - **R-V1 default-off**：所有新增 TTS 接入行为由 flag `JOI_COSYVOICE_TTS_ENABLED` 门控，默认 `false`，仅字面量 `"true"` 启用，per-call parse、never cached。
    R-V1 default-off: all new TTS integration behavior is gated by `JOI_COSYVOICE_TTS_ENABLED`, default `false`, only the literal `"true"` enables, per-call parsed, never cached.
  - **R-V2 OPC 服务 dev-gated + local-only**：OPC 推理服务仅绑定 localhost/HIMO-only，**非**公网暴露；**非 Docker**（micromamba）；**不**改 OPC 生产配置、**不**触 OPC container。
    R-V2 OPC service dev-gated + local-only: the OPC inference service binds localhost/HIMO-only, NOT public; NON-Docker (micromamba); NO OPC production config change, NO OPC container touch.
  - **R-V3 graceful degrade**：OPC 不可达 / 超时 / 错误时降级回 `mockTtsProvider`，runtime 永不因 TTS 接入崩溃或长阻塞。
    R-V3 graceful degrade: on OPC unreachable / timeout / error, fall back to `mockTtsProvider`; the runtime never crashes or long-blocks due to TTS integration.
  - **R-V4 no Git binary**：模型权重 / 种子 / 生成音频 / 任何 binary **不**入 Git；audio artifacts 走 `artifacts/` 或运行时拉取。
    R-V4 no Git binary: model weights / seed / generated audio / any binary do NOT enter Git; audio artifacts use `artifacts/` or runtime fetch.
  - **R-V5 no real voice**：**不**录真人、**不**采集真实用户语音、**不**用真实第三方未授权人声；canonical 种子为设计合成。
    R-V5 no real voice: NO real recording, NO real user voice capture, NO unauthorized third-party voice; the canonical seed is designed-synthetic.
  - **R-V6 no new npm dependency**：用 Node 自带 `fetch`；不新增 `package.json` 条目（若确需新依赖则触 DEC-077 zero-dep 先例，需独立 DEC）。
    R-V6 no new npm dependency: use Node built-in `fetch`; add no `package.json` entry (a genuinely-needed new dependency would touch the DEC-077 zero-dep precedent and require a standalone DEC).
  - **R-V7 audio transport via existing route**：复用 GAP-04 audio route；**不**新增客户端可见 HTTP/WS endpoint；若未来需新 endpoint 或改 `tts_chunk` 二进制契约，需 DEC-079 扩写或独立新 DEC。
    R-V7 audio transport via existing route: reuse the GAP-04 audio route; add NO new client-facing HTTP/WS endpoint; a future new endpoint or a binary `tts_chunk` contract change requires a DEC-079 extension or a fresh new DEC.
  - **R-V8 no contract break**：**不**改 `ServerMessage` / `ClientMessage` / Unity-facing contract / `RoadshowSignal` schema / WebSocket upgrade path；TTS provider 实现既有 `StreamingTTSProvider` 接口（`src/providers/interfaces.ts` frozen，**不**改接口签名）。
    R-V8 no contract break: do NOT change `ServerMessage` / `ClientMessage` / the Unity-facing contract / `RoadshowSignal` schema / the WebSocket upgrade path; the TTS provider implements the existing `StreamingTTSProvider` interface (`src/providers/interfaces.ts` is frozen — do NOT change the interface signature).
  - **R-V9 latency gate before duplex**：接 duplex 实时路径前必须实测 sync-clock 预算；不满足则先非实时回放。
    R-V9 latency gate before duplex: measure the sync-clock budget before wiring the duplex realtime path; if unmet, do non-realtime playback first.
  - **R-V10 canonical 可调**：音色 v1 非最终身份；保留换种子 / Route A 真人 / 微调的升级路径。
    R-V10 canonical adjustable: voice v1 is not a final identity; preserve the upgrade paths of swapping the seed / Route A real voice / fine-tuning.
  - **R-V11 per-phase kickoff**：本 DEC **不**预授权任何实施 commit；P1/P2/P3/P4 各自需 Owner 显式 kickoff + 各自 flag default-off + 各自 MTRS evidence。
    R-V11 per-phase kickoff: this DEC pre-authorises NO implementation commit; P1/P2/P3/P4 each require an explicit Owner kickoff, each flag default-off, each its own MTRS evidence.
  - **R-V12 no scope creep**：本 DEC **不**授权 ASR 接入 / 真实多轮采集 / 生产部署 / camera-mic-sensor / Walla WEM / Google Drive 编辑 / GPT-SoVITS 接入（后者若选用先过 `WP-VOICE-LICENSE-CLEARANCE-01`）。
    R-V12 no scope creep: this DEC does NOT authorise ASR integration / real multi-turn capture / production deployment / camera-mic-sensor / Walla WEM / Google Drive edits / GPT-SoVITS adoption (the latter, if chosen, must first clear `WP-VOICE-LICENSE-CLEARANCE-01`).
- 编号说明 / Numbering note：本 DEC 占用 `DEC-079`。DEC-078 §Phase 3C/3D 与 §Cross-references 曾把 `DEC-079` 列为 Phase 3C / 3D / Phase 4B 依赖引入的**非预占**备号示例；本 DEC 经 Owner 显式选择占用 `DEC-079`（per Voice runtime 接入 kickoff），不与该备号措辞冲突 —— 若 Phase 3C / 3D / Phase 4B 未来启动，使用下一个明确空号（备选 `DEC-080`）。本 DEC 不预占 `DEC-080`。
  Numbering note: this DEC takes `DEC-079`. DEC-078's §Phase 3C/3D and §Cross-references listed `DEC-079` as a NON-reserved placeholder example for Phase 3C / 3D / Phase 4B dependency introduction; this DEC takes `DEC-079` per the Owner's explicit selection (per the Voice runtime integration kickoff) and does not conflict with that placeholder wording — should Phase 3C / 3D / Phase 4B ever start, they use the next clear free number (placeholder `DEC-080`). This DEC does not preemptively reserve `DEC-080`.
- Lifecycle / 落地路径：plan-only checkpoint `Docs/77_JOI_Voice_Runtime_Integration_Plan_zh.md` + 本 DEC（governance docs-only，baseline `3722a2e`，5 文件改动 = `Docs/77_*` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `WORKING_ON.md` + `CHANGELOG.md`，**不**触 `src/**` / `tests/**` / `public/**` / `tools/**` / `scripts/**` / `package*.json` / `tsconfig.json` / frozen Docs/00-26 / 任何已生效 DEC 字节）；commit message `dec(governance): authorize JOI voice runtime integration (B-first then A)`；后续 P1/P2/P3/P4 各自 kickoff。
  Lifecycle: the plan-only checkpoint `Docs/77_JOI_Voice_Runtime_Integration_Plan_zh.md` + this DEC (governance docs-only, baseline `3722a2e`, 5 files = `Docs/77_*` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `WORKING_ON.md` + `CHANGELOG.md`, touching NO `src/**` / `tests/**` / `public/**` / `tools/**` / `scripts/**` / `package*.json` / `tsconfig.json` / frozen Docs/00-26 / any byte of an existing DEC); commit message `dec(governance): authorize JOI voice runtime integration (B-first then A)`; subsequent P1/P2/P3/P4 each require their own kickoff.


## DEC-080 — JOI Voice Streaming Audio Contract Direction (WP-VOICE-RT-P-A4B-STREAMING-AUDIO-CONTRACT-DEC)

- 决策：采用 **Option C：先建立内部 Main Voice streaming audio chunk 抽象，暂缓客户端 schema**。A3 artifact route 继续作为当前唯一 client-visible Main Voice audio transport；未来 streaming audio lifecycle 先在内部设计中吸收 `speech.data`-like audio chunk event 与 `speech.completed`-like completion event 语义，标准化 `request_id`、`chunk_index`、`is_last_chunk`、`total_audio_chunks`、`text_length`、`synthesis_time_ms`、`audio_duration_ms`、`rtf` 等 metadata，以及 `time_to_first_audio_ms`、`inter_chunk_latency_ms`、`synthesis_time_ms`、`audio_duration_ms`、`route_head_latency_ms`、`first_playable_at_ms` 等 latency metrics。本文档见 `Docs/82_JOI_Voice_Streaming_Audio_Contract_DEC_zh.md`。
  Decision: adopt **Option C: create an internal Main Voice streaming audio chunk abstraction first, defer client schema**. The A3 artifact route remains the current only client-visible Main Voice audio transport; the future streaming audio lifecycle first absorbs `speech.data`-like audio chunk event and `speech.completed`-like completion event semantics internally, standardizing metadata such as `request_id`, `chunk_index`, `is_last_chunk`, `total_audio_chunks`, `text_length`, `synthesis_time_ms`, `audio_duration_ms`, `rtf`, plus latency metrics such as `time_to_first_audio_ms`, `inter_chunk_latency_ms`, `synthesis_time_ms`, `audio_duration_ms`, `route_head_latency_ms`, and `first_playable_at_ms`. See `Docs/82_JOI_Voice_Streaming_Audio_Contract_DEC_zh.md`.
- Context：本 DEC 基于 A1 OPC CosyVoice3 resident HTTP service、A2 HIMO `CosyVoiceTtsProvider`、A3 Main Voice audio artifact transport、A4 Duplex TTS wiring plan、Docs 53-58 realtime co-presence / micro-response / AEC design bundle，以及 Owner-provided NVIDIA TTS NIM 工程参照（offline vs streaming、chunk / completion events、first-chunk latency、inter-chunk latency、completion metadata）。NVIDIA 仅作为 design reference；本 DEC 不引入 NVIDIA runtime / NIM / Docker / model download。
  Context: this DEC is based on A1 OPC CosyVoice3 resident HTTP service, A2 HIMO `CosyVoiceTtsProvider`, A3 Main Voice audio artifact transport, A4 Duplex TTS wiring plan, Docs 53-58 realtime co-presence / micro-response / AEC design bundle, and Owner-provided NVIDIA TTS NIM engineering references (offline vs streaming, chunk / completion events, first-chunk latency, inter-chunk latency, completion metadata). NVIDIA is design reference only; this DEC introduces no NVIDIA runtime / NIM / Docker / model download.
- Problem：当前 `StreamingTTSProvider` 与 `ServerMessage.tts_chunk` 都是 text-first；不能承载 audio bytes、chunk reference、request metadata、completion metadata 或 streaming latency metrics。直接新增 WebSocket audio chunk message 会立即跨 `ServerMessage` schema、client playback buffer、provider output contract、metrics schema、endpoint/binary-frame choice、Unity-facing boundary 等多条硬边界。
  Problem: the current `StreamingTTSProvider` and `ServerMessage.tts_chunk` are text-first; they cannot carry audio bytes, chunk references, request metadata, completion metadata, or streaming latency metrics. Directly adding WebSocket audio chunk messages would immediately cross `ServerMessage` schema, client playback buffer, provider output contract, metrics schema, endpoint/binary-frame choice, and Unity-facing boundaries.
- Options：A = keep artifact-only（保留为短期 fallback / benchmark，但不作为最终 streaming contract）；B = add WebSocket audio chunk messages now（拒绝，过早改 schema）；C = add internal chunk abstraction first, defer client schema（接受）。
  Options: A = keep artifact-only (retained as short-term fallback / benchmark, not final streaming contract); B = add WebSocket audio chunk messages now (rejected, premature schema change); C = add internal chunk abstraction first, defer client schema (accepted).
- Contract impact：本 DEC **不**修改 runtime contract；不新增 endpoint；不改 WebSocket schema；不改 `ServerMessage` / `ClientMessage`；不把 `tts_chunk` 重新解释为 audio chunk；不把 `turn_finished` 重新解释为 synthesis completion。未来 outward client schema 必须另走 DEC extension 或 standalone DEC。
  Contract impact: this DEC modifies NO runtime contract; adds no endpoint; changes no WebSocket schema; changes no `ServerMessage` / `ClientMessage`; does not reinterpret `tts_chunk` as audio chunk; does not reinterpret `turn_finished` as synthesis completion. Future outward client schema requires a DEC extension or a standalone DEC.
- Provider impact：本 DEC **不**修改 `src/providers/interfaces.ts` 或 `StreamingTTSProvider`。未来 provider output 应先 normalize 到内部 Main Voice streaming lifecycle；若需要修改 provider interface，必须后续 DEC / DEC-080 implementation extension 明确授权。
  Provider impact: this DEC changes neither `src/providers/interfaces.ts` nor `StreamingTTSProvider`. Future provider output should first normalize into the internal Main Voice streaming lifecycle; any provider-interface change requires a later DEC / DEC-080 implementation extension.
- Client/debug impact：A3 Debug Console artifact playback 保持现状；可在未来 UI-only WP 中显示 route/head/playable metrics（若不改 runtime schema），但 streaming playback UI、WebSocket audio chunk、Unity-facing behavior 均需后续 DEC。
  Client/debug impact: A3 Debug Console artifact playback stays as-is; a future UI-only WP may display route/head/playable metrics if it changes no runtime schema, but streaming playback UI, WebSocket audio chunks, and Unity-facing behavior all require a later DEC.
- Latency metrics：DEC-080 锁定 future evidence vocabulary：`time_to_first_audio_ms`、`inter_chunk_latency_ms`、`synthesis_time_ms`、`audio_duration_ms`、`route_head_latency_ms`、`first_playable_at_ms`。这些必须是实测值；missing 必须表示 unavailable，不得伪造为 0。
  Latency metrics: DEC-080 locks the future evidence vocabulary: `time_to_first_audio_ms`, `inter_chunk_latency_ms`, `synthesis_time_ms`, `audio_duration_ms`, `route_head_latency_ms`, `first_playable_at_ms`. These must be measured values; missing values must be represented as unavailable, not fabricated as zero.
- Redlines：本 DEC 不新增 endpoint、不改 WebSocket schema、不改 `ServerMessage` / `ClientMessage`、不改 provider interface、不接 Unity、不实现 micro-response、不实现 audio mixer、不实现 AEC / no-self-trigger、不部署 NVIDIA NIM、不引入 NVIDIA runtime、不 Docker、不 OPC execution、不 inference、不 audio generation、不使用 zero-shot voice cloning / audio prompt / `prompt_wav` / reference audio、不读取真实语音、不做 voice clone / adaptation / fine-tune、不触 Walla WEM、不编辑 Google Drive mirror、不触 frozen docs `Docs/00_*` 到 `Docs/26_*`。
  Redlines: this DEC adds no endpoint, changes no WebSocket schema, changes no `ServerMessage` / `ClientMessage`, changes no provider interface, connects no Unity, implements no micro-response, no audio mixer, no AEC / no-self-trigger, deploys no NVIDIA NIM, introduces no NVIDIA runtime, uses no Docker, performs no OPC execution, no inference, no audio generation, uses no zero-shot voice cloning / audio prompt / `prompt_wav` / reference audio, reads no real speech, performs no voice clone / adaptation / fine-tune, touches no Walla WEM, edits no Google Drive mirror, and touches no frozen docs `Docs/00_*` through `Docs/26_*`.
- Follow-up WPs：`WP-VOICE-RT-P-A4C-INTERNAL-STREAMING-AUDIO-LIFECYCLE-PLAN` → `WP-VOICE-RT-P-A4D-INTERNAL-STREAMING-AUDIO-LIFECYCLE-IMPLEMENT`（仅 Owner implementation kickoff 后）→ `WP-VOICE-RT-P-A5-OFFLINE-DUPLEX-SMOKE-RUNBOOK` → `WP-VOICE-RT-P-A6-STREAMING-CLIENT-CONTRACT-DEC`。Micro-response / mixer / AEC / no-self-trigger 需独立 DEC，不并入 DEC-080。
  Follow-up WPs: `WP-VOICE-RT-P-A4C-INTERNAL-STREAMING-AUDIO-LIFECYCLE-PLAN` → `WP-VOICE-RT-P-A4D-INTERNAL-STREAMING-AUDIO-LIFECYCLE-IMPLEMENT` (only after Owner implementation kickoff) → `WP-VOICE-RT-P-A5-OFFLINE-DUPLEX-SMOKE-RUNBOOK` → `WP-VOICE-RT-P-A6-STREAMING-CLIENT-CONTRACT-DEC`. Micro-response / mixer / AEC / no-self-trigger require a separate DEC and are not folded into DEC-080.
- Lifecycle：本 DEC 为 docs-only landing，baseline `f1139a9`，改动范围为 `Docs/82_JOI_Voice_Streaming_Audio_Contract_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；不触 `src/**` / `public/**` / `tests/**` / frozen Docs/00-26；commit message `dec(voice): decide streaming audio contract direction`；完成后不得继续实现。
  Lifecycle: this DEC is a docs-only landing, baseline `f1139a9`, with scope limited to `Docs/82_JOI_Voice_Streaming_Audio_Contract_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`; it touches no `src/**` / `public/**` / `tests/**` / frozen Docs/00-26; commit message `dec(voice): decide streaming audio contract direction`; no implementation may follow inside this WP.


---

## DEC-081 — JOI Voice Micro-response Asset Registry Metadata Baseline (WP-VOICE-DUPLEX-08D-MICRO-RESPONSE-ASSET-REGISTRY-DEC)

- 决策：采用 **Option C：metadata-only registry baseline，暂缓 runtime implementation**。08D 只把 08C / 08C-R2 / Owner-feedback evidence 整理为一个可治理的 micro-response asset registry 决策，不实现 registry、不提交音频、不允许播放、不改 runtime。本文档见 `Docs/86_JOI_Voice_Micro_Response_Asset_Registry_DEC_zh.md`。
- Context：Docs 53-58 建立 realtime co-presence / micro-response / provider-interface / synthetic-asset 设计 bundle；Doc 85 建立 synthetic micro-response asset generation plan；08C 与 08C-R2 提供 OPC-local synthetic-only asset evidence；2026-06-03 Owner feedback 确认 `08c_r2_ack_zh_soft_002.wav` / `嗯嗯。` 与 `08c_r2_presence_zh_soft_002.wav` / `我在听。` 有问题，其它 R2 文件可作为候选。A1-A5B Main Voice 进展不自动授权 micro-response runtime playback。
- Problem：项目已有候选音频与听感反馈，但没有 registry boundary。若只保留 MTRS，后续 worker 需要从多份记录重建候选集，且 rejected assets 可能被误带回；若现在实现 runtime registry，则会越过 `src/**`、provider、transport、mixer、AEC 等硬边界。
- Options：A = keep MTRS-only（拒绝，过松）；B = implement runtime registry now（拒绝，越界）；C = decide metadata-only registry baseline and defer implementation（接受）。
- Candidate baseline：允许后续 metadata registry 讨论的 candidates 为 `micro_concern_zh_soft_001` (`先别急。`), `micro_pause_zh_soft_001` (`等一下。`), `micro_neutral_zh_safe_001` (`好。`, 08C neutral), `micro_ack_zh_soft_001` (`嗯。`, R2), `micro_ack_zh_safe_001` (`好。`, R2 ack), `micro_ack_presence_zh_soft_001` (`在听。`), `micro_presence_zh_soft_001` (`我在。`, caution), `micro_presence_zh_soft_002` (`我听着。`), `micro_presence_prompt_zh_soft_001` (`你说。`)。这些全部是 `registry_candidate` / `registry_candidate_with_caution`，不是 runtime approval。
- Rejected/deferred：`08c_neutral_zh_safe_002.wav` / `明白。` 保持 `deferred_owner_review`；初始 08C `嗯。` 与 `我在。` 维持 Owner rejection；`08c_r2_ack_zh_soft_002.wav` / `嗯嗯。` 与 `08c_r2_presence_zh_soft_002.wav` / `我在听。` 维持 Owner rejection；08C 其它 duration overflow assets 不进入 baseline。
- Metadata contract：未来 08E 至少记录 `registry_id`、`source_asset_id`、`source_wp`、`source_mtr`、`text_label`、`language`、`category`、`duration_ms`、`sha256`、`format`、`sample_rate`、`channels`、`rtf`、`owner_listening_status`、`registry_status`、`runtime_status`、`semantic_commitment`、`intimacy_level`、`self_echo_risk`、`safety_label`、`allowed_contexts`、`suppression_contexts`、`recommended_gain_db`、`ducking_policy`、`audio_storage_policy`、`notes`。
- Contract / provider / client impact：本 DEC immediate impact 为 **none**。不新增 endpoint；不改 WebSocket schema；不改 `ServerMessage` / `ClientMessage`；不改 provider interface；不改 Main Voice artifact route；不接 Unity；Debug Console 不播放 micro-response、不新增 playable registry panel。
- Redlines：不改 `src/**` / `public/**` / `tests/**`；不 endpoint / schema / provider-interface / Unity；不实现 micro-response runtime / mixer / ducking / AEC / no-self-trigger；不 OPC execution；不 inference / audio generation / model download；不 NVIDIA NIM / Docker；不 real speech / reference audio / `prompt_wav` / audio prompt / voice clone / adaptation / fine-tune；不提交 audio binary / raw metrics / OPC logs；不触 Walla WEM；不编辑 Google Drive mirror；不触 frozen docs `Docs/00_*` 到 `Docs/26_*`。
- Follow-up WPs：`WP-VOICE-DUPLEX-08E-MICRO-RESPONSE-ASSET-REGISTRY-METADATA-IMPLEMENT` → `WP-VOICE-DUPLEX-08F-MICRO-RESPONSE-PROVIDER-INTERFACE-DEC` → `WP-VOICE-DUPLEX-08G-MICRO-RESPONSE-MIXER-DUCKING-DEC` → `WP-VOICE-DUPLEX-08H-AEC-NO-SELF-TRIGGER-DEC` → `WP-VOICE-DUPLEX-08I-MICRO-RESPONSE-RUNTIME-SMOKE-PLAN`（仅所有前置 DEC / implementation gates 完成后）。
- Lifecycle：本 DEC 为 docs-only landing，baseline `5373f49`，改动范围为 `Docs/86_JOI_Voice_Micro_Response_Asset_Registry_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；不触 `src/**` / `public/**` / `tests/**` / frozen Docs/00-26；commit message `dec(voice): decide micro-response asset registry`；完成后不得继续实现。

## DEC-082 — JOI Voice Micro-response Provider Interface Boundary (WP-VOICE-DUPLEX-08F-MICRO-RESPONSE-PROVIDER-INTERFACE-DEC)

- 决策：采用 **Option B：internal-only MicroResponseProvider primitive，metadata-only，no runtime playback**。未来 08G 可在 Owner 显式 kickoff 后实现一个内部 provider primitive，包装 08E-B registry parser / validator / selector，只返回 metadata decision / candidate list / suppression explanation；本 DEC 不实现代码。本文档见 `Docs/88_JOI_Voice_Micro_Response_Provider_Interface_DEC_zh.md`。
- Context：A1-A5B 已建立 Main Voice 的 OPC CosyVoice3 service、HIMO `CosyVoiceTtsProvider`、A3 artifact transport、internal lifecycle 与 artifact wrapper；Docs 53-58 + Doc 85 + DEC-081 / Doc 86 + 08E metadata registry + 08E-B primitives 已给 micro-response asset-first 路线提供 evidence、registry metadata 与 dry-run selector。
- Problem：当前已有 metadata registry 与 selector primitives，但没有 MicroResponseProvider boundary。若直接让 runtime 调 selector，会把 registry policy 泄漏到 runtime；若改 Main Voice TTS provider interface，会混淆 Main Voice 与 micro-response；若直接接 WebSocket/client playback，会跳过 mixer / AEC / contract gate。
- Options：A = keep selector only（拒绝，边界过松）；B = internal-only MicroResponseProvider primitive wrapping registry selector（接受）；C = modify `StreamingTTSProvider` / `src/providers/interfaces.ts`（拒绝，混淆 Main Voice TTS）；D = directly runtime/WebSocket/client playback（拒绝，越过 contract/runtime/mixer/AEC gate）。
- Future interface sketch：`requestMicroResponse(context)`, `listAvailableMicroResponses(context)`, `explainSuppression(context)`, `validateRegistry()`。返回值只允许 metadata：`asset_id`, `registry_id`, `category`, `text_label`, `local_audio_path`, `audio_sha256`, `duration_ms`, `self_echo_risk`, `vad_risk`, `recommended_gain`, `ducking_need`, `selected/suppressed`, `suppression_reason`, `runtime_enabled=false`, `client_visible=false`。
- Contract / provider / client impact：immediate impact 为 **none**。不新增 endpoint；不改 WebSocket schema；不改 `ServerMessage` / `ClientMessage`；不改 `StreamingTTSProvider`；不改 `src/providers/interfaces.ts`；不改 `CosyVoiceTtsProvider`；不接 Unity；不新增 Debug Console playback or registry panel。
- Redlines：MicroResponseProvider != playback；MicroResponseProvider != Main Voice TTS；registry candidate != runtime enabled；asset path != client-visible URL；caution asset default not selectable；`我在。` default not selected；`我在听。` / `嗯嗯。` never in active candidate selection；不读音频、不 route probe、不 OPC call、不 inference、不 synthesis、不 audio bytes/base64/stream；不 mixer / ducking / AEC / no-self-trigger。
- Follow-up gates：`WP-VOICE-DUPLEX-08G-MICRO-RESPONSE-PROVIDER-PRIMITIVE-IMPLEMENT`（internal metadata-only implementation, explicit Owner kickoff required）之后才可考虑 mixer / ducking DEC、AEC/no-self-trigger DEC、runtime smoke plan、client-visible contract DEC。08F 完成后不得继续实现。
- Lifecycle：本 DEC 为 docs-only landing，baseline `ea64488`，改动范围为 `Docs/88_JOI_Voice_Micro_Response_Provider_Interface_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；不触 `src/**` / `public/**` / `tests/**` / frozen Docs/00-26；commit message `docs(voice): decide micro-response provider interface`；完成后不得继续实现。

## DEC-083 — JOI Voice Micro-response Mixer / Ducking Policy Boundary (WP-VOICE-DUPLEX-08H-MICRO-RESPONSE-MIXER-DUCKING-DEC)

- 决策：采用 **Option C：internal mixer / ducking policy primitive first, no playback**。未来可在 Owner 显式 kickoff 后实现内部 policy primitive，输出 `allow` / `suppress` / `delay` / `duck_main` / `cancel_micro_response` 决策；本 DEC 不实现 mixer、不播放音频、不接 runtime、不改客户端。本文档见 `Docs/89_JOI_Voice_Micro_Response_Mixer_Ducking_DEC_zh.md`。
- Context：Main Voice A1-A5B 已建立 CosyVoice3 service / provider / artifact route / lifecycle observation；micro-response 08B-08G 已建立 synthetic asset plan、OPC synthetic-only eval、Owner feedback、metadata registry、registry selector、internal `MicroResponseProvider` primitive。Docs 53-57 已指出 micro-response lane、mixer / ducking、AEC/no-self-trigger 是独立未来层。
- Problem：08G metadata provider 不能回答 Main Voice active 时是否允许 micro-response、是否允许 overlap、是否可 duck Main Voice、何时 suppress/delay/cancel、AEC/no-self-trigger 未完成前哪些行为禁止。若不先决策，后续实现容易把 metadata decision 错当 playback permission。
- Options：A = prohibit all overlap and allow only when Main Voice idle（作为当前默认安全姿态接受，但不是长期最终架构）；B = allow very-short overlap after ducking（deferred，缺 mixer/AEC/client evidence）；C = internal mixer policy primitive first（接受）；D = direct runtime mixer / client playback（拒绝，越过 gate）。
- Default safety：AEC / no-self-trigger 未完成前不允许默认 overlap。Main Voice active 时 suppress 或 delay；user speaking 时 suppress；`self_echo_risk=high` / `vad_risk=high` 时 suppress；caution asset 默认 suppress；rejected / deferred asset suppress；只有 very-short、Owner accepted、low-risk、metadata-valid、Main Voice idle 且 user not speaking 的 candidate 可进入 future runtime consideration，但仍不是 playback approval。
- Future policy sketch：`evaluateMicroResponseMixPolicy(context): MicroResponseMixDecision`。context 包含 `main_voice_state`、`micro_response_candidate`、`duplex_state`、`playback_active`、`recent_micro_response_ids`、`self_echo_risk`、`vad_risk`、`aec_available`、`no_self_trigger_ready`、`user_speaking`、`interruption_candidate`；decision 包含 `action`、`reason`、`target_gain`、`fade_ms`、`max_overlap_ms`、`required_aec_state`、`telemetry_labels`。
- Contract / provider / runtime impact：immediate impact 为 **none**。不新增 endpoint；不改 WebSocket schema；不改 `ServerMessage` / `ClientMessage`；不改 `StreamingTTSProvider` / `CosyVoiceTtsProvider` / `src/providers/interfaces.ts`；不接 Unity；不改 Debug Console；不改 runtime behavior。
- Redlines：MicroResponseProvider decision != playback；registry entry != runtime enabled；mixer policy decision != client event；ducking policy != Unity `AudioMixer` implementation；`duck_main` != real gain change；`allow` != audio start；AEC incomplete => no default realtime overlap；任何 client-visible playback / WebSocket / Unity contract 都需后续 DEC。
- Follow-up gates：`WP-VOICE-DUPLEX-08I-MICRO-RESPONSE-MIXER-POLICY-PRIMITIVE-IMPLEMENT`；`WP-VOICE-DUPLEX-08J-AEC-NO-SELF-TRIGGER-DEC`；runtime scheduling DEC；client-visible playback DEC；Unity playback DEC；audio asset sync / packaging WP。08H 完成后不得自动进入 08I。
- Lifecycle：本 DEC 为 docs-only landing，baseline `b9a8ede`，改动范围为 `Docs/89_JOI_Voice_Micro_Response_Mixer_Ducking_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；不触 `src/**` / `public/**` / `tests/**` / frozen Docs/00-26；commit message `docs(voice): decide micro-response mixer ducking policy`；完成后不得继续实现。
## DEC-084 — JOI Voice AEC / No-self-trigger Policy Boundary (WP-VOICE-DUPLEX-08J-AEC-NO-SELF-TRIGGER-DEC)

- 决策：采用 **Option C：internal no-self-trigger policy primitive first, no AEC implementation**。未来可在 Owner 显式 kickoff 后实现内部 policy primitive，基于 playback timing / output channel / last output asset id / risk labels / candidate transcript hash / AEC availability / client AEC status 等低维 metadata，输出 `allow_user_input` / `suppress_as_self_echo` / `require_confirmation` / `delay_decision`；本 DEC 不实现 AEC、不处理真实音频、不接 runtime、不改客户端。本文档见 `Docs/90_JOI_Voice_AEC_No_Self_Trigger_DEC_zh.md`。
- Context：MicroResponseProvider primitive 已完成；MicroResponseMixerPolicy primitive 已完成；Doc 57 已定义 Joi 必须能边说边听但不能把自己的输出当成用户输入。当前 runtime 没有 AEC state、self-echo event、playback reference stream、mixer conflict event 或 no-self-trigger rule。
- Problem：未来 Main Voice 或 micro-response 播放时，麦克风可能收到 Joi 自己的声音；若误判为用户输入，会产生假打断、假用户反馈、重复触发 micro-response、Joi 自己和自己对话、状态机误判 `user_speaking`、co-laughter / pause-fill / backchannel 递归触发，以及 replay / metrics 混淆。
- Options：A = output active 时完全关闭输入监听（拒绝作为最终架构，违背 realtime co-presence）；B = 完全依赖客户端 / OS / WebRTC / Unity AEC（deferred，未来可用但不充分）；C = internal no-self-trigger policy primitive first（接受）；D = 直接实现 runtime AEC / client audio loopback / WebRTC AEC（拒绝，越界）。
- Future policy sketch：`evaluateNoSelfTriggerPolicy(context): NoSelfTriggerDecision`。context 包含 `input_event_time_ms`、`output_active`、`last_output_channel`、`last_output_asset_id`、`last_output_started_at_ms`、`last_output_ended_at_ms`、`playback_gain`、`self_echo_risk`、`vad_risk`、`aec_available`、`client_aec_status`、`candidate_transcript_hash`、`micro_response_recently_played`；decision 包含 `action`、`reason`、`confidence`、`suppression_window_ms`、`telemetry_labels`。
- Default safety：没有 AEC / no-self-trigger 前，不允许 micro-response 默认进入真实播放。输出刚发生且输入很短或像 micro-response 时默认 `suppress_as_self_echo` 或 `require_confirmation`；Main Voice playing 时不能从 speech onset 直接 commit interruption；micro-response 刚播放后禁止直接触发下一条 micro-response；high self_echo_risk / high vad_risk asset 不得默认播放；`aec_available=false` 且 output active 时，不把短反馈 / laughter / micro-response trigger 视为 confirmed user input。
- Relationship with 08I：08I mixer policy 负责“能不能说”；08J no-self-trigger policy 负责“说了以后不要把自己当用户”。08I 的 `allow` 不等于播放；08J 的 `allow_user_input` 不等于 interruption commit；两者都只是 internal policy primitive 前置。
- Contract / provider / runtime impact：immediate impact 为 **none**。不新增 endpoint；不改 WebSocket schema；不改 `ServerMessage` / `ClientMessage`；不新增 AEC / self-echo event；不改 `StreamingTTSProvider` / `CosyVoiceTtsProvider` / `src/providers/interfaces.ts`；不接 Unity；不改 Debug Console；不改 runtime behavior。
- Redlines：no-self-trigger decision != 关闭麦克风；policy != DSP AEC；suppression != 删除用户输入；任何真实音频输入/输出处理、WebSocket、Unity、endpoint、client AEC、OS/WebRTC AEC、loopback reference、playback reference stream 都需后续 DEC。本 WP 不改 `src/**` / `public/**` / `tests/**`；不触 OPC / inference / audio generation / audio read / `/data/joi-voice-lab/**` / model download / NVIDIA NIM / Docker / real speech / reference audio / `prompt_wav` / clone/adaptation/fine-tune。
- Follow-up gates：`WP-VOICE-DUPLEX-08K-NO-SELF-TRIGGER-POLICY-PRIMITIVE-IMPLEMENT`；runtime scheduling DEC；client audio / AEC contract DEC；Unity playback / AEC DEC；WebRTC / OS AEC spike if needed；mixer / ducking runtime implementation；client-visible playback contract。08J 完成后不得自动进入 08K。
- Lifecycle：本 DEC 为 docs-only landing，baseline `d5e3bf8`，改动范围为 `Docs/90_JOI_Voice_AEC_No_Self_Trigger_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；不触 `src/**` / `public/**` / `tests/**` / frozen Docs/00-26；commit message `docs(voice): decide no-self-trigger policy`；完成后不得继续实现。
## DEC-085 — JOI Voice Micro-response Runtime Scheduling Boundary (WP-VOICE-DUPLEX-08L-NO-SELF-TRIGGER-RUNTIME-SCHEDULING-DEC)

- 决策：采用 **Option B：internal dry-run scheduler first**。未来可在 Owner 显式 kickoff 后实现一个 internal dry-run scheduler primitive，只计算“如果 micro-response runtime 启用，本来是否会触发、选择、允许、抑制、延迟或被 gate 阻断”，并只输出 trace / metrics / decision evidence；本 DEC 不实现 scheduler、不播放音频、不发 WebSocket、不改 client contract、不影响现有用户体验。本文档见 `Docs/91_JOI_Voice_Micro_Response_Runtime_Scheduling_DEC_zh.md`。
- Context：08E-B registry parser / validator / selector 已完成；08G `MicroResponseProvider` primitive 已完成；08I `MicroResponseMixerPolicy` primitive 已完成；08K `NoSelfTriggerPolicy` primitive 已完成。它们均为 internal primitives，当前没有接入真实 runtime，不影响现有对话行为。
- Problem：现有三个关键判断器分别回答“选哪一句微反应”“现在能不能说”“刚听到的是不是 Joi 自己刚说出去的声音”，但尚未决定未来 runtime scheduling 的接线顺序、调用时机、安全门槛和禁止事项。若直接接入 playback / WebSocket / Unity，metadata decision 可能被误当成播放许可。
- Options：A = 继续完全不接 runtime、只保留 primitives（拒绝作为下一步，但仍是当前行为）；B = 先接 internal dry-run scheduler，不产生播放、不发 client event，只记录 decision trace（接受）；C = 接入 runtime micro-response candidate scheduling 但仍不播放（deferred，需 dry-run evidence）；D = 直接接 playback / WebSocket / Unity（拒绝，越过全部 contract/runtime/audio gates）。
- Future scheduling order：runtime 发现可能需要 micro-response -> build metadata-only context -> `MicroResponseProvider` 选候选 -> `MicroResponseMixerPolicy` 判断当前能不能说 -> `NoSelfTriggerPolicy` 判断自声误触风险 -> scheduler 输出 dry-run final action -> 只记录 trace / metrics / evidence -> 未来 WP 才决定是否进入 playback queue。
- Future dry-run scheduler sketch：`evaluateMicroResponseRuntimeSchedule(context)`。context 包含 `duplex_state`、`user_speaking`、`main_voice_state`、`recent_output_trace`、`candidate_input_event`、`micro_response_provider_decision`、`mixer_policy_decision`、`no_self_trigger_decision`；output 包含 `would_request_micro_response`、`selected_asset_id`、`provider_decision`、`mixer_decision`、`no_self_trigger_decision`、`final_action: would_allow | would_suppress | would_delay | blocked_by_gate`、`reason`、`telemetry_labels`、`runtime_effect=false`、`playback_started=false`。
- Safety defaults：08L 不允许真实播放；dry-run `would_allow` 不等于播放；所有 runtime effect 必须为 false；在 AEC / no-self-trigger 真正接入客户端前，不允许默认真实触发 micro-response；用户正在说话时不得触发真实 micro-response；Main Voice active 时不得默认 overlap；high echo / VAD risk 不得真实触发；`duck_main` 仍为 metadata only。
- Contract / provider / runtime impact：immediate impact 为 **none**。不新增 endpoint；不改 WebSocket schema；不改 `ServerMessage` / `ClientMessage`；不改 `StreamingTTSProvider` / `CosyVoiceTtsProvider` / `src/providers/interfaces.ts`；不接 Unity；不改 Debug Console；不改 runtime behavior。
- Redlines：本 WP 不改 `src/**` / `public/**` / `tests/**`；不实现 scheduler、playback、microphone capture、ASR/VAD、AEC/DSP、mixer runtime；不触 OPC / inference / audio generation / audio read / `/data/joi-voice-lab/**` / model download / NVIDIA NIM / Docker / real speech / reference audio / `prompt_wav` / clone/adaptation/fine-tune；不提交 audio binary / raw logs / raw metrics；不触 Walla WEM / roadshow signal / HIMO 8891。
- Follow-up gates：`WP-VOICE-DUPLEX-08M-MICRO-RESPONSE-DRY-RUN-SCHEDULER-PRIMITIVE-IMPLEMENT`；runtime trace / metrics integration DEC；client-visible playback contract DEC；WebSocket / `ServerMessage` / `ClientMessage` DEC；Unity playback DEC；real AEC / client audio reference DEC；mixer / ducking runtime implementation DEC；OPC/audio asset packaging WP。08L 完成后不得自动进入 08M。
- Lifecycle：本 DEC 为 docs-only landing，baseline `75ae55f`，改动范围为 `Docs/91_JOI_Voice_Micro_Response_Runtime_Scheduling_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；不触 `src/**` / `public/**` / `tests/**` / frozen Docs/00-26；commit message `docs(voice): decide micro-response runtime scheduling`；完成后不得继续实现。

## DEC-086 — JOI Voice Micro-response Runtime Trace / Metrics Boundary (WP-VOICE-DUPLEX-08P-MICRO-RESPONSE-RUNTIME-TRACE-METRICS-DEC)

- 决策：采用 **Option B：future internal trace metrics collector with redaction-safe summary**。本 DEC 只决定 micro-response dry-run trace / metrics 的治理边界；不实现 collector，不接 runtime，不改 Debug Console，不新增 endpoint，不改 WebSocket schema，不改 `ServerMessage` / `ClientMessage`，不改 provider interface，不接 Unity。本文档见 `Docs/93_JOI_Voice_Micro_Response_Runtime_Trace_Metrics_DEC_zh.md`。
- Context：A1 OPC CosyVoice3 resident service、A2 HIMO `CosyVoiceTtsProvider`、A3 Main Voice artifact transport、A4 / DEC-080 streaming contract plan 已建立 Main Voice voice path；08E-B / 08G / 08I / 08K / 08M / 08N-O 已建立 micro-response registry、provider、mixer、no-self-trigger、dry-run scheduler 与 redaction-safe evidence trace，但尚未决定 runtime trace metrics / Debug Console observation 边界。
- Problem：dry-run evidence trace 已存在，但没有 runtime trace / metrics / debug observation 决策。若无边界，后续 worker 可能把 trace 误当 playback、把 metrics 误当 runtime decision、把 debug summary 误当 client event。
- Options：A = only unit tests, no runtime trace / metrics（安全 fallback，但不作为下一步）；B = future internal trace metrics collector with redaction-safe summary, no runtime impact（接受）；C = future Debug Console read-only panel, no client playback event（deferred, independent WP）；D = direct runtime / WebSocket / client-visible / playback trace（拒绝 / deferred，越过 gate）。
- Field classification：A internal metrics allowed = `final_action`, `reason`, `step_count`, provider/mixer/no-self-trigger status, suppression/delay reasons, telemetry labels, and the three false flags；B debug-safe summary allowed = selected `asset_id`, category, short `text_label`, final action, main blocking reason, suppressed/delayed/blocked state, redaction status；C long text / transcript-like / input summary / candidate transcript must be redacted or hashed only；D forbidden = raw audio, audio bytes/base64, OPC raw logs, local audio contents, client-visible `/data/joi-voice-lab/**` raw paths, unredacted user text, private content, and any field implying playback happened.
- Runtime rule：observation-only。Trace metrics must not change scheduling, request playback, emit WebSocket/client-visible events, change endpoints, change provider selection, call OPC, generate audio, or read audio. `runtime_effect=false`, `playback_started=false`, and `client_event_emitted=false` are required; dry-run `would_allow` is not audio start.
- Future sketch：`recordMicroResponseDryRunTrace(trace, options)`, `summarizeMicroResponseDryRunMetrics(traces)`, `formatMicroResponseTraceForDebug(trace)`, and `validateMicroResponseTraceForTelemetry(trace)` are allowed only as future design shapes. Collector output must be redaction-safe summary, not raw trace dump.
- Metrics candidates：`dry_run_total`, `would_allow_count`, `would_suppress_count`, `would_delay_count`, `blocked_by_gate_count`, `no_candidate_count`, `suppress_by_user_speaking_count`, `suppress_by_main_voice_active_count`, `suppress_by_self_echo_risk_count`, `suppress_by_vad_risk_count`, `caution_asset_suppressed_count`, `trace_validation_error_count`。These are dry-run counts, not playback counts.
- Debug Console boundary：08P does not modify Debug Console. Future Debug Console observer may display only already-redacted summaries, must not show raw transcript/audio/path/OPC path, and must not imply micro-response audio already played. Requires future Owner kickoff / DEC.
- Redlines：trace != playback；metrics != runtime decision；debug summary != client event；dry-run allow != audio start；no `src/**` / `public/**` / `tests/**` diff in 08P；no endpoint / WebSocket / `ServerMessage` / `ClientMessage` / provider interface / Unity / runtime behavior / OPC / inference / audio generation/read / model download / NVIDIA NIM/Docker / real speech / reference audio / `prompt_wav` / voice clone / adaptation / fine-tune / audio binary / Walla WEM / Google Drive mirror / frozen Docs/00-26.
- Follow-up WPs：`WP-VOICE-DUPLEX-08Q-MICRO-RESPONSE-TRACE-METRICS-COLLECTOR-IMPLEMENT`；optional `WP-VOICE-DUPLEX-08R-MICRO-RESPONSE-DEBUG-CONSOLE-TRACE-OBSERVER-DEC`；optional `WP-VOICE-DUPLEX-08S-MICRO-RESPONSE-DEBUG-CONSOLE-TRACE-OBSERVER-IMPLEMENT`。08P 完成后不得自动进入 08Q。
- Lifecycle：本 DEC 为 docs-only landing，baseline `3f1e6a2`，改动范围为 `Docs/93_JOI_Voice_Micro_Response_Runtime_Trace_Metrics_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；不触 `src/**` / `public/**` / `tests/**` / frozen Docs/00-26；commit message `docs(voice): decide micro-response trace metrics boundary`；完成后不得继续实现。

## DEC-087 — JOI Voice Micro-response Debug Console Trace Observer Boundary (WP-VOICE-DUPLEX-08R-MICRO-RESPONSE-DEBUG-CONSOLE-TRACE-OBSERVER-DEC)

- 决策：采用 **Option B directionally：future read-only Debug Console observer using redaction-safe summary**，并增加 Debug Console surface debt gate。未来可在 Owner 显式 kickoff 后，让 Debug Console 只读展示 08Q collector 的 redaction-safe dry-run summary；但 08R 不实现 observer、不改 `src/**` / `public/**` / `tests/**`、不新增 endpoint、不改 WebSocket schema、不改 `ServerMessage` / `ClientMessage`、不改 provider interface、不接 Unity、不接 runtime、不播放音频。本文档见 `Docs/94_JOI_Voice_Micro_Response_Debug_Console_Trace_Observer_DEC_zh.md`。
- Context：08N-O 已建立 redaction-safe dry-run evidence trace；08Q 已建立 internal trace metrics collector 和 debug-safe summary formatter，保留 `runtime_effect=false`、`playback_started=false`、`client_event_emitted=false`。Debug Console 目前不能观察 dry-run 结果，但直接做 UI 容易让 `would_allow` 被误解为实际播放。
- Problem：需要决定未来 Debug Console 是否能展示 micro-response dry-run summary、哪些字段可展示、哪些字段必须 redacted / hashed、哪些字段禁止、UI wording 如何避免 “played / spoken / sent / heard” 误导，以及未来实现是否需要 WebSocket / endpoint / client contract / provider interface 改动。
- Options：A = keep out of Debug Console（安全 fallback，但不选为未来方向）；B = future read-only observer using redaction-safe summary（方向性接受）；C = future dev-only endpoint or internal debug snapshot transport（deferred，需要独立 DEC）；D = direct WebSocket / client event trace bound to playback（拒绝 / deferred）；E = pause observer and do Debug Console governance / modularization first（推荐作为 stage-end governance，若无安全扩展面则必须先做）。
- Selected option：**Option B directionally with surface debt gate**。未来 observer 只能读 redaction-safe summary；不得改变 runtime decision、不得触发播放、不得发 client event、不得显示 raw transcript / raw audio / OPC raw path、不得暗示用户听到了 micro-response。
- Debug-safe fields：允许 `dry_run_total`、`would_allow_count`、`would_suppress_count`、`would_delay_count`、`blocked_by_gate_count`、`no_candidate_count`、top suppression reasons、`final_action`、selected `asset_id`、selected category、short `text_label`、trace validation status、redaction status、`runtime_effect=false`、`playback_started=false`、`client_event_emitted=false`。Transcript-like / user-input / long-text fields 仅 redacted / hashed；`candidate_transcript_hash` 只可显示 hash，不显示 raw transcript。Raw audio / base64 audio / audio bytes / OPC raw logs / local audio contents / unredacted user text / private content / client-visible raw `/data/joi-voice-lab/**` paths / any phrase implying playback happened 均禁止。
- UI wording：future observer 必须使用 “Dry-run only”、“No audio playback”、“Runtime effect: false”、“Client event emitted: false”、“Internal scheduling preview”、“Observer only” 或中文等义文案；在未来 playback WP 之前禁止 “Played”、“Spoken”、“Sent to client”、“Micro-response triggered”、“User heard this”。
- Debug Console debt gate：Debug Console 是潜在 monolith / surface debt risk。08R 不实现 observer、无 `public/**` diff。未来 08S 不得把大块逻辑继续堆进 `public/debug.html`；应采用 extension slot / mount hook、separate observer module、read-only formatter、sentinel tests、minimal `debug.html` diff。若没有安全扩展面，必须先启动 `WP-DEBUG-CONSOLE-SURFACE-DEBT-AUDIT-AND-MODULARIZATION-PLAN`。
- Contract / provider / client impact：immediate impact 为 **none**。不新增 endpoint；不改 WebSocket schema；不改 `ServerMessage` / `ClientMessage`；不改 `StreamingTTSProvider` / `CosyVoiceTtsProvider` / `src/providers/interfaces.ts`；不接 Unity；不改 runtime scheduling；不改 Debug Console；不播放或 route audio。任何 endpoint / WebSocket / provider interface / client-visible event / playback / Unity 需求均需 hard-stop + 新 DEC。
- Redlines：observer != playback；debug summary != client event；dry-run allow != audio start；metrics != runtime decision；selected asset != heard by user；no WebSocket / endpoint / Unity in 08R；no public runtime behavior change in 08R；no `src/**` / `public/**` / `tests/**` diff in 08R；no audio generation/read/binary；no OPC execution/inference/model download；no raw transcript / raw user text / raw audio / raw OPC path in UI；Debug Console monolith risk must not be ignored。
- Follow-up WPs：`WP-VOICE-DUPLEX-08S-MICRO-RESPONSE-DEBUG-CONSOLE-TRACE-OBSERVER-IMPLEMENT`；`WP-DEBUG-CONSOLE-SURFACE-DEBT-AUDIT-AND-MODULARIZATION-PLAN`。08S remains dev-only / read-only / no playback / no schema / no endpoint / no Unity / no runtime behavior, and may proceed only if the Debug Console diff can stay minimal and modular.
- Lifecycle：本 DEC 为 docs-only landing，baseline `399015e`，改动范围为 `Docs/94_JOI_Voice_Micro_Response_Debug_Console_Trace_Observer_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；不触 `src/**` / `public/**` / `tests/**` / frozen Docs/00-26；commit message `docs(voice): decide micro-response debug trace observer`；完成后不得继续实现 08S。

## DEC-088 — JOI Voice Micro-response Debug Summary Source Boundary (WP-VOICE-DUPLEX-08T-MICRO-RESPONSE-DEBUG-SUMMARY-SOURCE-DEC)

- 决策：采用 staged path。Immediate path 选择 **Option A：manual / fixture-only payload**，作为下一步 `WP-VOICE-DUPLEX-08U-MICRO-RESPONSE-DEBUG-SUMMARY-FIXTURE-SOURCE-IMPLEMENT` 的唯一可实现边界。08U 只能提供 dev-only / fixture-backed source adapter，不接 runtime，不新增 endpoint，不改 WebSocket schema，不改 `ServerMessage` / `ClientMessage`，不改 provider interface，不接 Unity，不读或播放音频。本文档见 `Docs/96_JOI_Voice_Micro_Response_Debug_Summary_Source_DEC_zh.md`。
- Context：A1 OPC CosyVoice3 resident service、A2 HIMO `CosyVoiceTtsProvider`、A3 Main Voice artifact transport、A4 / A4B offline-vs-streaming contract plan 已建立 Main Voice voice path。08Q 已有 internal trace metrics collector，08S 已有 read-only Debug Console trace observer，但 observer 只读取 already-redacted debug global summary，尚无官方 payload source。
- Problem：08S observer exists but no official payload source。若无 DEC，后续 worker 可能为了让 UI 有数据而擅自新增 endpoint / WebSocket message / `ServerMessage` / `ClientMessage`，或把 raw transcript、raw audio、OPC path、runtime trace、private text 直接暴露给 browser。
- Options：A = manual / fixture-only payload（接受为 immediate path）；B = existing debug snapshot adapter（仅在完全复用既有 snapshot 且不新增 contract field 时可后续考虑，否则 HARD STOP）；C = internal trace metrics collector export（deferred to `WP-VOICE-DUPLEX-08V-MICRO-RESPONSE-RUNTIME-TRACE-SUMMARY-EXPORT-DEC`）；D = new endpoint（拒绝 / deferred，需独立 DEC）；E = WebSocket / `ServerMessage` push（拒绝 / deferred，需独立 DEC）；F = playback-coupled event（拒绝，micro-response 仍是 dry-run / observation-only）。
- Payload boundary：allowed = redaction-safe summary only: `debug_summary_type`, `trace_count`, dry-run counters, suppression / delay / blocked reason breakdowns, category / asset breakdowns with asset id / category / short safe text label, validation status, redaction status, and `runtime_effect=false`, `playback_started=false`, `client_event_emitted=false`。Redacted / hashed only = user input summary, transcript-like content, candidate transcript, long prompt/raw text, request correlation id。Forbidden = raw audio, audio bytes/base64, PCM/wav/flac/opus/mp3/m4a payload, raw transcript, unredacted user text, private content, reference audio, `prompt_wav`, real speech, OPC raw logs, raw inference logs, provider request/response, client-visible raw `/data/joi-voice-lab/**` path, credentials, and any field implying playback or client event occurred。
- Runtime rule：observation-only。Debug summary source must not schedule audio, request playback, emit client event, send WebSocket message, call endpoint, call TTS provider, call OPC, read/generate audio, or modify runtime state。All runtime side-effect counters remain zero until a future playback contract DEC explicitly changes that rule。
- UI wording：future fixture/live observer source must preserve “Dry-run only”, “No audio playback”, “Runtime effect: false”, “Client event emitted: false”, and “Internal scheduling preview”。Before a true playback WP, UI must not use played / spoken / sent / heard / triggered audio semantics or Chinese equivalents such as “已播放 / 已发送给客户端 / 用户已听到 / 已触发语音”。
- Future 08U sketch：only dev-only helpers such as `createMicroResponseDebugSummaryFixtureSource(payload?)`, `loadMicroResponseDebugSummaryFixture()`, `validateMicroResponseDebugSummarySourcePayload(payload)`, and `getMicroResponseDebugSummaryForObserver(source)` are allowed. They must be inert by default and must not call runtime / endpoint / WebSocket / audio / provider / OPC。
- Contract / provider / client impact：immediate impact is **none**。No endpoint, no WebSocket schema, no `ServerMessage` / `ClientMessage`, no provider interface, no Unity, no runtime trace emitter, no metrics transport, no observer payload wiring, no playback/microphone/ASR/VAD/AEC/DSP/mixer runtime。If 08U discovers the existing route cannot carry fixture source safely, it must HARD STOP and output gap。
- Follow-up WPs：`WP-VOICE-DUPLEX-08U-MICRO-RESPONSE-DEBUG-SUMMARY-FIXTURE-SOURCE-IMPLEMENT`；future `WP-VOICE-DUPLEX-08V-MICRO-RESPONSE-RUNTIME-TRACE-SUMMARY-EXPORT-DEC`；future `WP-VOICE-DUPLEX-08W-MICRO-RESPONSE-RUNTIME-TRACE-SUMMARY-EXPORT-IMPLEMENT`。08T 完成后不得自动进入 08U。
- Lifecycle：本 DEC 为 docs-only landing，baseline `6d90ef5`，改动范围为 `Docs/96_JOI_Voice_Micro_Response_Debug_Summary_Source_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；不触 `src/**` / `public/**` / `tests/**` / frozen Docs/00-26；commit message `docs(voice): decide micro-response debug summary source`。

## DEC-089 — JOI Voice Micro-response Runtime Trace Summary Export Boundary (WP-VOICE-DUPLEX-08V-MICRO-RESPONSE-RUNTIME-TRACE-SUMMARY-EXPORT-DEC)

- 决策：采用 **Option B：internal runtime summary exporter primitive** 作为下一步实现方向。未来 08W 可实现 internal-only exporter，把 08Q collector / snapshot 转换成 redaction-safe summary object；08V 本身不实现 exporter、不改 `src/**` / `public/**` / `tests/**`、不新增 endpoint、不改 WebSocket schema、不改 `ServerMessage` / `ClientMessage`、不接 Debug Console live path、不接 playback、不接 Unity。本文档见 `Docs/97_JOI_Voice_Micro_Response_Runtime_Trace_Summary_Export_DEC_zh.md`。
- Context：08Q 已有 internal trace metrics collector 与 `formatMicroResponseTraceMetricsForDebug(...)`；08S 已有 read-only Debug Console observer；08T / DEC-088 选择 fixture source as immediate path，并把 runtime trace metrics export deferred to 08V；08U 已完成 dev-only / fixture-backed summary source。当前尚无 runtime trace summary export、endpoint、WebSocket / `ServerMessage` / Debug Console live source。
- Problem：Debug Console observer 已能显示 fixture-backed summary，但没有真实 runtime source。需要决定 runtime 内部是否可以导出 micro-response dry-run trace metrics summary、是否只能输出 redaction-safe summary、是否复用 08Q collector、是否允许进入 existing debug snapshot / internal debug state、是否需要 endpoint / WebSocket / client contract，以及如何保证 export 不改变 runtime behavior、不播放、不发 client event。
- Options：A = keep fixture-only（安全但无法观察 runtime dry-run）；B = internal runtime summary exporter primitive（接受，08W 推荐方向）；C = existing debug snapshot / internal debug state integration（future optional，仅限 zero client contract change）；D = dev-only endpoint（deferred，需独立 DEC）；E = WebSocket / `ServerMessage` push（rejected/deferred，需独立 DEC）；F = playback-coupled export（rejected，当前 micro-response 未允许 playback）。
- Export boundary：future exporter 只能输出 redaction-safe summary：`debug_summary_type`、`source="runtime_export"` 或等价 label、`dry_run_only=true`、`runtime_effect=false`、`playback_started=false`、`client_event_emitted=false`、`trace_count`、`updated_at`、`redaction_status`、validation counts、dry-run counters、provider / mixer / no-self-trigger counters、reason / telemetry / selected category / selected asset id / suppression breakdowns。当前 dry-run-only 阶段 `runtime_effect_count=0`、`playback_started_count=0`、`client_event_emitted_count=0` are required；non-zero values must fail validation。
- Forbidden fields：raw transcript、raw user text、long user text、raw trace dump、raw audio、audio bytes/base64、local audio file contents、OPC raw logs、raw inference logs、raw provider request/response、client-visible raw `/data/joi-voice-lab/**` path、`prompt_wav` / reference audio references、real speech content、credentials、and any field or wording implying actual playback occurred。
- Runtime rule：runtime summary export is observation-only。Exporter must not call scheduler, change scheduler decision, request micro-response, trigger playback, emit WebSocket event, create/call endpoint, emit `ServerMessage` / `ClientMessage`, call provider / `CosyVoiceTtsProvider`, access OPC, read/generate audio, read `/data/joi-voice-lab/**`, or mutate runtime state except an optional in-memory metrics snapshot if later implementation stays internal-only and Owner-authorized。Metrics summary is evidence, not scheduling authority；`would_allow` is not audio start。
- Future 08W sketch：allowed pseudo APIs include `createMicroResponseRuntimeTraceSummaryExporter(options?)`, `exportMicroResponseRuntimeTraceSummary(metricsCollectorOrSnapshot)`, `validateMicroResponseRuntimeTraceSummary(summary)`, and `formatMicroResponseRuntimeTraceSummaryForDebug(summary)`。08W must remain internal exporter primitive only: no Debug Console live path, no endpoint, no WebSocket, no `ServerMessage` / `ClientMessage`, no playback, no Unity, no audio read, no OPC, no provider interface change。
- Relationship with 08U：fixture source remains useful for UI tests and redaction / wording / no-audio guards。08V does not remove fixture source。Runtime export summary should match the same observer-safe payload shape where practical, while remaining distinguishable via `source="fixture"` vs `source="runtime_export"`; runtime export remains `dry_run_only=true` until a future playback WP explicitly changes the lifecycle。
- Debug Console boundary：08V does not modify Debug Console。Future live data integration requires separate WP；if it needs endpoint / WebSocket / `ServerMessage` / `ClientMessage`, a new DEC is required first。
- Redlines：runtime export != playback；runtime export != WebSocket event；runtime export != endpoint；runtime export != client-visible contract；metrics summary != scheduling decision；dry-run allow != audio start；no `src/**` / `public/**` / `tests/**` diff in 08V；no runtime behavior change in 08V；no OPC / inference / audio generation/read / `/data/joi-voice-lab/**` / real speech / reference audio / `prompt_wav` / clone/adaptation/fine-tune / audio binary/raw logs/raw metrics / Walla WEM / roadshow signal / HIMO 8891 / Google Drive mirror。
- Follow-up WPs：`WP-VOICE-DUPLEX-08W-MICRO-RESPONSE-RUNTIME-TRACE-SUMMARY-EXPORT-IMPLEMENT`；optional later `WP-VOICE-DUPLEX-08X-MICRO-RESPONSE-DEBUG-CONSOLE-RUNTIME-SUMMARY-INTEGRATION-DEC`；optional later `WP-VOICE-DUPLEX-08Y-MICRO-RESPONSE-DEBUG-CONSOLE-RUNTIME-SUMMARY-INTEGRATION-IMPLEMENT`。08V 完成后不得自动进入 08W。
- Lifecycle：本 DEC 为 docs-only landing，baseline `9bb133a`，改动范围为 `Docs/97_JOI_Voice_Micro_Response_Runtime_Trace_Summary_Export_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；不触 `src/**` / `public/**` / `tests/**` / frozen Docs/00-26；commit message `docs(voice): decide micro-response runtime summary export`。

## DEC-090 — JOI Voice Micro-response Debug Console Runtime Summary Integration Boundary (WP-VOICE-DUPLEX-08X-MICRO-RESPONSE-DEBUG-CONSOLE-RUNTIME-SUMMARY-INTEGRATION-DEC)

- 决策：采用 **Option B：dev-only explicit global injection / manual adapter** 作为下一步实现方向。未来 08Y 可把 08W exporter 产出的 validated `source="runtime_export"` summary 显式注入 08S observer 现有 global payload surface（`window.__joiDebugConsoleMicroResponseTraceSummary`），复用 existing observer payload shape；08X 本身不实现 integration、不改 `src/**` / `public/**` / `tests/**`、不新增 endpoint、不改 WebSocket schema、不改 `ServerMessage` / `ClientMessage`、不发 client event、不播放音频、不接 Unity。本文档见 `Docs/98_JOI_Voice_Micro_Response_Debug_Console_Runtime_Summary_Integration_DEC_zh.md`。
- Context：08S 已有 read-only Debug Console observer；08U 已有 fixture-backed source；08Q 已有 trace metrics collector；08W 已有 internal runtime summary exporter primitive。当前尚无 Debug Console live runtime summary integration、endpoint、WebSocket / `ServerMessage` / `ClientMessage` change、或 runtime behavior change。
- Problem：需要决定 `runtime_export` summary 未来如何安全进入 Debug Console，并避免 endpoint governance、schema/client contract change、client-visible event、runtime behavior change、playback-implying UI、raw transcript/audio/path leakage、以及 Debug Console monolith regression。
- Options：A = fixture-only（安全 fallback，但无法观察 runtime summary）；B = dev-only explicit global injection / manual adapter（接受为 immediate 08Y path）；C = existing debug snapshot adapter with zero client contract change（future only，若需 schema/endpoint/WebSocket 改动则新 DEC）；D = dev-only endpoint（deferred，需独立 DEC）；E = WebSocket / `ServerMessage` push（rejected/deferred，需独立 DEC）；F = playback-coupled live event（rejected，micro-response playback 未授权）。
- Staged path：Stage 1 = `WP-VOICE-DUPLEX-08Y-MICRO-RESPONSE-DEBUG-CONSOLE-RUNTIME-SUMMARY-INTEGRATION-IMPLEMENT`，实现 dev-only explicit adapter / global injection path，使用现有 observer payload shape，不 endpoint / WebSocket / `ServerMessage` / `ClientMessage` / playback / runtime behavior / Unity。Stage 2 = `WP-VOICE-DUPLEX-08Z-MICRO-RESPONSE-RUNTIME-SNAPSHOT-INTEGRATION-DEC`，仅在需要接真实 runtime snapshot / internal debug state 时开启；若涉及 schema、endpoint、WebSocket、client-visible event 或 provider interface，必须 standalone DEC。
- Payload contract：runtime summary integration must reuse 08W redaction-safe shape and remain compatible with 08U / 08S where practical：`source="runtime_export"`、`dry_run_only=true`、`no_audio_playback=true`、`observer_safe=true`、`runtime_effect=false`、`playback_started=false`、`client_event_emitted=false`，plus dry-run counters, reason / telemetry / selected-category / selected-asset / suppression breakdowns, redaction status, validation summary, and `updated_at`。`runtime_effect_count` / `playback_started_count` / `client_event_emitted_count` must remain 0；non-zero is validation failure, not playback evidence。
- Forbidden fields：raw transcript、raw user text、long user text、raw trace dump、raw audio、audio bytes/base64、local audio file contents、OPC raw logs、raw provider request/response、raw inference logs、client-visible raw `/data/joi-voice-lab/**` path、`prompt_wav` / reference audio、real speech content、credentials、and any field / wording implying playback, user heard audio, or client event was sent。
- Runtime rule：integration is observation-only。It must not call scheduler, change scheduler decision, request micro-response, trigger playback, emit WebSocket event, create/call endpoint, emit `ServerMessage` / `ClientMessage`, alter client-visible contract, call provider / `CosyVoiceTtsProvider`, access OPC, read/generate audio, read `/data/joi-voice-lab/**`, or mutate collector state except explicit snapshot read covered by future tests。
- Debug Console rule：observer remains read-only；future 08Y must display `runtime_export` as dry-run-only, preserve “Dry-run only” / “No audio playback” / “Runtime effect: false” / “Client event emitted: false” / “Observer only” wording, avoid playback-implying language, avoid raw transcript/audio/path display, and continue separate module + extension slot architecture without large `public/debug.html` diff。
- Future sketch：08Y may consider `installMicroResponseRuntimeSummaryDebugSource(summary, options?)`, `createMicroResponseRuntimeSummaryDebugAdapter(exporter, options?)`, `validateMicroResponseRuntimeSummaryDebugPayload(payload)`, and `publishMicroResponseRuntimeSummaryToObserver(summary)` as pseudo APIs only. 08Y must not import runtime modules into browser code if that violates build/runtime separation, must use explicit dev-only payload injection or adapter boundary, and must not create endpoint/WebSocket/client event/playback/Unity behavior。
- Contract impact：immediate impact is none. No `src/**`, `public/**`, `tests/**`, endpoint, WebSocket schema, `ServerMessage`, `ClientMessage`, provider interface, `CosyVoiceTtsProvider`, Unity, runtime behavior, playback, audio route, or Debug Console implementation change in 08X。
- Redlines：runtime_export summary != playback；Debug Console integration != client event；global injection != endpoint；dry-run allow != audio start；metrics summary != scheduling decision；no endpoint / WebSocket / Unity in 08X；no `src/**` / `public/**` / `tests/**` diff in 08X；no runtime behavior change；no audio generation/read；no OPC/inference；no `/data/joi-voice-lab/**` access；no real speech/reference audio/`prompt_wav`；no clone/adaptation/fine-tune；no audio binary/raw logs/raw metrics；no Walla WEM；no roadshow signal；no HIMO 8891 restart；no Google Drive mirror。
- Follow-up WPs：recommended `WP-VOICE-DUPLEX-08Y-MICRO-RESPONSE-DEBUG-CONSOLE-RUNTIME-SUMMARY-INTEGRATION-IMPLEMENT`；optional future `WP-VOICE-DUPLEX-08Z-MICRO-RESPONSE-RUNTIME-SNAPSHOT-INTEGRATION-DEC` and `WP-VOICE-DUPLEX-09A-MICRO-RESPONSE-RUNTIME-DRY-RUN-SCHEDULER-INTEGRATION-DEC`。08X 完成后不得自动进入 08Y。
- Lifecycle：本 DEC 为 docs-only landing，baseline `2f353c8`，改动范围为 `Docs/98_JOI_Voice_Micro_Response_Debug_Console_Runtime_Summary_Integration_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；不触 `src/**` / `public/**` / `tests/**` / frozen Docs/00-26；commit message `docs(voice): decide micro-response debug runtime summary integration`。


## DEC-091 — JOI Voice Micro-response Runtime Snapshot Integration Boundary (WP-VOICE-DUPLEX-08Z-MICRO-RESPONSE-RUNTIME-SNAPSHOT-INTEGRATION-DEC)

- 决策：采用 **Option A：manual adapter only**。08Z 不授权 runtime snapshot adapter implementation，不新增 debug snapshot field，不改 `src/types.ts`，不改 `ServerMessage` / `ClientMessage`，不改 WebSocket schema，不新增 endpoint，不接 Unity，不接 playback。本文档见 `Docs/102_JOI_Voice_Micro_Response_Runtime_Snapshot_Integration_DEC_zh.md`。
- Context：08Q 已有 dry-run trace metrics collector；08W 已有 internal-only runtime summary exporter；08S / 08U / 08Y 已有 read-only observer、fixture source 与 dev-only explicit manual `runtime_export` source。08X / DEC-090 把真实 runtime snapshot / internal debug state integration deferred to 08Z。
- Probe findings：当前 `debug_snapshot` incoming schema 只允许 optional empty payload；server response 由 `DuplexOrchestrator.getSnapshot(...)` 返回 `payload: { session: SessionRecord }`；`SessionRecord` 是封闭字段集合，无 extension bag；Debug Console 对 `debug_snapshot` 直接 `updateState(msg)`，并在 raw pane 中 `JSON.stringify(snapshot, null, 2)`；TUI observer 虽只抽取 known-safe scalars，但这不是通用 redaction-safe payload surface。
- Problem：若把 08W `source="runtime_export"` summary 合入当前 snapshot，必须新增字段到 `SessionRecord` 或 `ServerMessage.debug_snapshot.payload`，因此会改变 client/debug contract，不能声称 zero-contract-change。当前 snapshot raw view 也没有为新 namespaced payload 建立 redaction gate。
- Options：A = manual adapter only（接受）；B = zero-contract-change internal debug snapshot adapter（当前 probe 不成立，deferred）；C = add typed field to existing debug snapshot（deferred，需要独立 DEC / implementation WP）；D = dev-only endpoint（deferred，需要独立 DEC）；E = WebSocket / `ServerMessage` push（rejected/deferred）；F = playback-coupled runtime event（rejected）。
- Payload boundary：future snapshot-like integration, if separately authorized, must preserve `source="runtime_export"`, `dry_run_only=true`, `no_audio_playback=true`, `observer_safe=true`, `runtime_effect=false`, `playback_started=false`, and `client_event_emitted=false`; allowed fields are redaction-safe dry-run counters, reason / telemetry / category breakdowns, redaction status, and `updated_at`; forbidden fields include raw transcript, raw user text, raw trace dump, audio/audio bytes/base64, OPC logs, client-visible raw `/data/joi-voice-lab/**` paths, `prompt_wav`, reference audio, playback URL, and played/heard/sent-to-client wording.
- Runtime / Debug Console rule：adapter must remain observation-only; it must not call scheduler, request micro-response, trigger playback, emit WebSocket event, create/call endpoint, alter runtime state, read audio, call provider, access OPC, or imply user-heard playback. 08S / 08Y continue to be read-only, manual, dev-only, and inert by default.
- Follow-up WPs：recommended next is `WP-RUNTIME-DEBUG-SNAPSHOT-SURFACE-DEC` to define a redaction-safe namespaced snapshot surface and raw Debug Console JSON exposure rule. Only after that DEC proves zero-contract-change feasibility may a future `WP-VOICE-DUPLEX-09A-MICRO-RESPONSE-RUNTIME-SNAPSHOT-SUMMARY-ADAPTER-IMPLEMENT` proceed.
- Lifecycle：本 DEC 为 docs-only landing，baseline `d70d08e`，改动范围为 `Docs/102_JOI_Voice_Micro_Response_Runtime_Snapshot_Integration_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；不触 `src/**` / `public/**` / `tests/**` / frozen Docs/00-26；commit message `docs(voice): decide micro-response runtime snapshot integration`。


## DEC-092 — Runtime Debug Snapshot Extension Surface Boundary (WP-RUNTIME-DEBUG-SNAPSHOT-SURFACE-DEC)

- 决策：采用 **Option C：future separate debug snapshot envelope** 作为未来实现方向。未来应在 `debug_snapshot.payload` 中让 `session` 与 redaction-safe `diagnostics` / `debug_extensions` 并列，而不是把 debug summaries 塞进 `SessionRecord`。本文档见 `Docs/103_Runtime_Debug_Snapshot_Surface_DEC_zh.md`。
- Context：DEC-091 已确认当前 `debug_snapshot.payload` 闭合为 `{ session: SessionRecord }`，`SessionRecord` 无 extension bag，Debug Console raw JSON 直接展示整份 snapshot，因此 micro-response `runtime_export` summary 不能 zero-contract-change 接入。08Y manual adapter 仍是当前唯一允许的 micro-response runtime_export debug path。
- Current structure findings：`ClientMessage.debug_snapshot` payload 为 optional empty object；`debugSnapshotSchema` 只接受 optional empty payload；`ServerMessage.debug_snapshot.payload` 为 `{ session: SessionRecord }`；`DuplexOrchestrator.getSnapshot(...)` 生产该 shape；Debug Console 通过 `snapshot.payload.session` 派生 UI 并 raw render snapshot；TUI only opt-in pulls `debug_snapshot` and extracts known-safe scalars；当前不存在 reusable `debug_extensions` / `dev_debug` / `diagnostics` / `debug_metadata` surface。
- Options：A = keep closed snapshot（安全但无法承载 runtime debug summaries）；B = namespaced extension bag（可行但若放入 `SessionRecord` 会污染 core session model）；C = separate debug snapshot envelope（accepted direction，优先避免污染 `SessionRecord`）；D = dev-only endpoint（deferred，需要 endpoint DEC）；E = per-feature WebSocket / `ServerMessage` push（rejected）；F = manual global injection（short-term fallback only）。
- Surface requirements：future surface must be dev/debug-only, read-only, redaction-safe, namespaced, additive, and no-runtime-behavior-change. It must forbid raw transcript, raw user text, raw trace dump, raw audio, audio bytes/base64, OPC local paths, client-visible raw `/data/joi-voice-lab/**`, user private content, playback implication, provider raw request/response, credentials, and raw logs.
- Future payload sketch：non-binding examples include `{ session: SessionRecord, diagnostics?: { micro_response?: RedactionSafeRuntimeSummary, voice?: unknown, runtime_metrics?: unknown } }` or `{ session: SessionRecord, debug_extensions?: { micro_response?: MicroResponseRuntimeTraceSummary } }`. Concrete names, types, validators, tests, and Debug Console consumers belong to a later implementation WP.
- Micro-response relationship：micro-response is the first concrete use case, but the surface must be generic. 08W can feed the future `micro_response` namespace, and 08S / 08Y provide read-only consumer precedent, but live integration still needs a later implementation WP.
- Contract / governance impact：changing `ServerMessage.debug_snapshot.payload` is contract-sensitive even if dev/debug-only. Future implementation must update tests / sentinels / docs, including TUI request payload assertions, Debug Console `snapshot.payload.session` assumptions, roadshow discriminant sentinels, and snapshot callers in tools. Changing `SessionRecord` is discouraged unless a later WP proves it is necessary.
- Redlines：debug snapshot surface != playback；debug extension != client command；debug summary != runtime decision；dry-run allow != audio start；diagnostics field != raw log dump；no endpoint / WebSocket change / `src/**` / `public/**` / `tests/**` diff / runtime behavior change in this WP；no OPC / inference / audio generation/read / Walla WEM / Google Drive mirror / roadshow signal / HIMO 8891 restart。
- Follow-up WPs：recommended `WP-RUNTIME-DEBUG-SNAPSHOT-EXTENSION-SURFACE-IMPLEMENT`; optional `WP-RUNTIME-DEBUG-SNAPSHOT-SURFACE-DESIGN-PLAN` if Owner wants another design pass; only after the surface implementation should the project return to `WP-VOICE-DUPLEX-09A-MICRO-RESPONSE-RUNTIME-SNAPSHOT-SUMMARY-ADAPTER-IMPLEMENT`。
- Lifecycle：本 DEC 为 docs-only landing，baseline `ffa8c65`，改动范围为 `Docs/103_Runtime_Debug_Snapshot_Surface_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；不触 `src/**` / `public/**` / `tests/**` / frozen Docs/00-26；commit message `docs(runtime): decide debug snapshot extension surface`。

## DEC-093 — JOI Voice Micro-response Runtime Snapshot Summary Wiring Boundary (WP-VOICE-DUPLEX-09B-MICRO-RESPONSE-RUNTIME-SNAPSHOT-SUMMARY-WIRING-DEC)

- 决策：采用 **Option B：debug_snapshot request-time attachment of precomputed summary only** 作为 staged implementation strategy。未来只允许在已有 authorized / precomputed / redaction-safe `source="runtime_export"` summary 时，把它通过 09A adapter 附加到 `debug_snapshot.payload.diagnostics.micro_response`；没有 summary 时 diagnostics 保持 absent。本文档见 `Docs/104_JOI_Voice_Micro_Response_Runtime_Snapshot_Summary_Wiring_DEC_zh.md`。
- Decision: select **Option B: request-time attachment of a precomputed summary only** as the staged implementation strategy. A future implementation may attach an authorized / precomputed / redaction-safe `source="runtime_export"` summary through the 09A adapter into `debug_snapshot.payload.diagnostics.micro_response`; when no summary exists, diagnostics remain absent. See `Docs/104_JOI_Voice_Micro_Response_Runtime_Snapshot_Summary_Wiring_DEC_zh.md`.
- 当前发现：`DuplexOrchestrator.getSnapshot(sessionId, diagnostics?)` 已支持 additive diagnostics envelope；runtime call points 是 WebSocket `debug_snapshot` handler 与 internal `sendDebugSnapshot(...)`，两者当前都不传 diagnostics；repo 没有 runtime-level diagnostics provider、snapshot decorator registry、live micro-response metrics collector instance 或 live dry-run metrics collection。
- Current findings: `DuplexOrchestrator.getSnapshot(sessionId, diagnostics?)` already supports an additive diagnostics envelope; runtime call points are the WebSocket `debug_snapshot` handler and internal `sendDebugSnapshot(...)`, and neither passes diagnostics today; the repo has no runtime-level diagnostics provider, snapshot decorator registry, live micro-response metrics collector instance, or live dry-run metrics collection.
- Gate 与 payload：future gate 推荐名为 `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY=true`，但本 DEC 不实现。Payload 只能使用 `diagnostics.micro_response` namespace，必须保持 `source="runtime_export"`、`dry_run_only=true`、`no_audio_playback=true`、`observer_safe=true`、`runtime_effect=false`、`playback_started=false`、`client_event_emitted=false`，并禁止 raw transcript / raw user text / raw trace / audio / base64 / local path / `/data/joi-voice-lab/**` / `prompt_wav` / reference audio / playback URL / user-heard implication。
- Gate and payload: the recommended future gate name is `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY=true`, but this DEC does not implement it. Payload may only use the `diagnostics.micro_response` namespace, must preserve `source="runtime_export"`, `dry_run_only=true`, `no_audio_playback=true`, `observer_safe=true`, `runtime_effect=false`, `playback_started=false`, and `client_event_emitted=false`, and must forbid raw transcript / raw user text / raw trace / audio / base64 / local path / `/data/joi-voice-lab/**` / `prompt_wav` / reference audio / playback URL / user-heard implication.
- Runtime rule：snapshot wiring is observation-only。It must not request micro-response, call scheduler/provider/`MicroResponseProvider`/`MixerPolicy`/`NoSelfTriggerPolicy`/`DryRunScheduler`, trigger playback, emit WebSocket events, create endpoints, mutate session state, write metrics state, read audio, access OPC, run inference, or generate audio unless a later WP independently authorizes the specific behavior.
- Follow-up：推荐 `WP-VOICE-DUPLEX-09C-MICRO-RESPONSE-SNAPSHOT-SUMMARY-PRECOMPUTED-WIRING-IMPLEMENT` for Option B only；如果 Owner 先要 live metrics source，则改走 `WP-VOICE-DUPLEX-09C-MICRO-RESPONSE-METRICS-LIFECYCLE-DEC`；如需通用 debug gate，可启动 `WP-RUNTIME-DEBUG-SNAPSHOT-DIAGNOSTICS-GATE-IMPLEMENT`。09B 完成后不得自动进入 implementation。
- Lifecycle：本 DEC 为 docs-only landing，baseline `2410f8d`，改动范围为 `Docs/104_JOI_Voice_Micro_Response_Runtime_Snapshot_Summary_Wiring_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；不触 `src/**` / `public/**` / `tests/**` / frozen Docs/00-26；commit message `docs(voice): decide micro-response snapshot summary wiring`。

## DEC-094 — JOI Voice Micro-response Runtime Metrics Lifecycle Boundary (WP-VOICE-DUPLEX-09D-MICRO-RESPONSE-RUNTIME-METRICS-LIFECYCLE-DEC)

- 决策：采用 **Option B：per-session lifecycle** 作为 future main direction；保留 09C precomputed summary path 作为当前 safe baseline；允许缺 holder 时 absent / empty / no-op fallback；拒绝 global process collector 与 playback-coupled lifecycle；把 runtime dry-run scheduler 自动写 metrics 延后到独立 DEC。本文档见 `Docs/105_JOI_Voice_Micro_Response_Runtime_Metrics_Lifecycle_DEC_zh.md`。
- Decision: adopt **Option B: per-session lifecycle** as the future main direction; retain the 09C precomputed summary path as the current safe baseline; allow absent / empty / no-op fallback when no holder exists; reject a global process collector and playback-coupled lifecycle; defer automatic runtime dry-run scheduler metric writes to a separate DEC. See `Docs/105_JOI_Voice_Micro_Response_Runtime_Metrics_Lifecycle_DEC_zh.md`.
- 当前发现：`SessionManager` 已有 per-session state boundary 但无 extension bag / collector holder；`DuplexOrchestrator` 已有 start / cleanup session lifecycle 与多个 per-session maps，是自然 owner；`debug_snapshot.payload.diagnostics` 已可承载 redaction-safe namespace，但当前 runtime 不传 diagnostics；08Q / 08W primitives 没有 live owner；09C 只附加 already authorized / precomputed summary；scheduler 仍未接 runtime。
- Current findings: `SessionManager` already has a per-session state boundary but no extension bag / collector holder; `DuplexOrchestrator` already has start / cleanup session lifecycle and several per-session maps, making it the natural owner; `debug_snapshot.payload.diagnostics` can carry redaction-safe namespaces, but runtime does not pass diagnostics today; 08Q / 08W primitives have no live owner; 09C only attaches an already authorized / precomputed summary; the scheduler is still not connected to runtime.
- Lifecycle rules：collector ownership belongs to runtime session lifecycle, not Debug Console, browser, global module singleton, scheduler singleton, playback path, or client event path. Future 09E may implement only a default-off / inert per-session holder plus record-only API surface, with per-session init / reset / dispose and redaction-safe export. Snapshot reads may only read existing summaries and must not trigger scheduler/provider/mixer/no-self-trigger/audio route probes.
- Gate strategy：推荐新增 `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true` 作为 lifecycle holder gate；保留 09C 的 `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY=true` 作为 snapshot summary attachment gate。两个 gate 都必须 default disabled，并只接受 literal `"true"`；lifecycle gate 不授权 scheduler 自动写入、snapshot live attachment、playback 或 client event。
- Gate strategy: recommend a new `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true` lifecycle-holder gate, while retaining the 09C `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY=true` snapshot-summary attachment gate. Both gates must be disabled by default and accept only literal `"true"`; the lifecycle gate does not authorize automatic scheduler writes, snapshot live attachment, playback, or client events.
- Contract impact：本 DEC immediate impact 为 none。不新增 endpoint；不改 WebSocket schema；不改 `ServerMessage` / `ClientMessage`；不改 provider interface；不改 `SessionRecord`；不改 Debug Console；不接 Unity；不改 runtime behavior。
- Contract impact: this DEC has no immediate impact. It adds no endpoint, changes no WebSocket schema, changes no `ServerMessage` / `ClientMessage`, changes no provider interface, changes no `SessionRecord`, changes no Debug Console, connects no Unity, and changes no runtime behavior.
- Follow-up：推荐 `WP-VOICE-DUPLEX-09E-MICRO-RESPONSE-RUNTIME-METRICS-LIFECYCLE-IMPLEMENT` 只实现 default-off / inert per-session lifecycle holder；后续 `WP-VOICE-DUPLEX-09F-MICRO-RESPONSE-RUNTIME-DRY-RUN-METRICS-INSTRUMENTATION-DEC` 决定 scheduler/provider/mixer/no-self-trigger writes；后续 `WP-VOICE-DUPLEX-09G-MICRO-RESPONSE-DEBUG-SNAPSHOT-LIVE-SUMMARY-WIRING-IMPLEMENT` 才可在额外授权下把 live summary 作为 already authorized / precomputed diagnostics input 接入 snapshot。
- Follow-up: recommend `WP-VOICE-DUPLEX-09E-MICRO-RESPONSE-RUNTIME-METRICS-LIFECYCLE-IMPLEMENT` only for a default-off / inert per-session lifecycle holder; later `WP-VOICE-DUPLEX-09F-MICRO-RESPONSE-RUNTIME-DRY-RUN-METRICS-INSTRUMENTATION-DEC` decides scheduler / provider / mixer / no-self-trigger writes; later `WP-VOICE-DUPLEX-09G-MICRO-RESPONSE-DEBUG-SNAPSHOT-LIVE-SUMMARY-WIRING-IMPLEMENT` may, with additional authorization, wire live summaries as already authorized / precomputed diagnostics input.
- Redlines：docs-only；不实现 lifecycle / scheduler / live summary / playback；不改 `src/**` / `public/**` / `tests/**`；不新增 endpoint / schema / provider interface / Unity；不触 OPC / inference / audio generation / audio binary / `/data/joi-voice-lab/**` / Walla WEM / Google Drive mirror / roadshow signal / HIMO 8891 restart。
- Redlines: docs-only; implements no lifecycle / scheduler / live summary / playback; changes no `src/**` / `public/**` / `tests/**`; adds no endpoint / schema / provider interface / Unity; touches no OPC / inference / audio generation / audio binary / `/data/joi-voice-lab/**` / Walla WEM / Google Drive mirror / roadshow signal / HIMO 8891 restart.
- Lifecycle：本 DEC 为 docs-only landing，baseline `5e45631`，改动范围为 `Docs/105_JOI_Voice_Micro_Response_Runtime_Metrics_Lifecycle_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；不触 `src/**` / `public/**` / `tests/**` / frozen Docs/00-26；commit message `docs(voice): decide micro-response runtime metrics lifecycle`。

## DEC-095 — JOI Voice Micro-response Runtime Dry-run Metrics Instrumentation Boundary (WP-VOICE-DUPLEX-09F-MICRO-RESPONSE-RUNTIME-DRY-RUN-METRICS-INSTRUMENTATION-DEC)

- 决策：采用 **Option B：record-only instrumentation for already-created evidence traces** 作为未来下一步实现方向。未来只允许授权调用方把已经存在、已脱敏、已验证的 dry-run evidence trace 或 trace summary 写入 09E per-session lifecycle；instrumentation 不调用 scheduler、provider、mixer、no-self-trigger，不生成新的 dry-run decision，不触发 playback / WebSocket / endpoint / client event。本文档见 `Docs/106_JOI_Voice_Micro_Response_Runtime_Dry_Run_Metrics_Instrumentation_DEC_zh.md`。
- Decision: adopt **Option B: record-only instrumentation for already-created evidence traces** as the future next implementation direction. A future authorized caller may only write an already existing, redacted, validated dry-run evidence trace or trace summary into the 09E per-session lifecycle; instrumentation calls no scheduler, provider, mixer, or no-self-trigger policy, creates no new dry-run decision, and triggers no playback / WebSocket / endpoint / client event. See `Docs/106_JOI_Voice_Micro_Response_Runtime_Dry_Run_Metrics_Instrumentation_DEC_zh.md`.
- 当前发现：`evaluateMicroResponseDryRunSchedule(...)` 与 `buildMicroResponseDryRunEvidenceTrace(...)` 当前只在 `src/voice/**` 与 voice tests 中出现；runtime / `DuplexOrchestrator` 没有调用 scheduler、没有生成 evidence trace、没有持有 09E lifecycle，也没有 metrics write path。可参考模式是 `MemoryTelemetryCollector` 的 in-process / gate-controlled / internal-only telemetry，以及 literal-`"true"` feature gate。
- Current findings: `evaluateMicroResponseDryRunSchedule(...)` and `buildMicroResponseDryRunEvidenceTrace(...)` currently appear only in `src/voice/**` and voice tests; runtime / `DuplexOrchestrator` does not call the scheduler, generate evidence traces, hold the 09E lifecycle, or provide a metrics write path. The reference patterns are `MemoryTelemetryCollector` in-process / gate-controlled / internal-only telemetry and literal-`"true"` feature gates.
- Gate strategy：future instrumentation 复用 `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true`；默认关闭，只接受 literal `"true"`，tests 可显式 override。gate 只允许记录 already-created safe trace into lifecycle；它不授权 scheduler/provider/mixer/no-self-trigger、playback、client event、endpoint 或 live `debug_snapshot` attachment。
- Gate strategy: future instrumentation reuses `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true`; it is disabled by default, accepts only the literal `"true"`, and tests may explicitly override it. The gate only permits recording an already-created safe trace into the lifecycle; it does not authorize scheduler/provider/mixer/no-self-trigger calls, playback, client events, endpoints, or live `debug_snapshot` attachment.
- Input boundary：允许输入 redaction-safe evidence trace、already-created dry-run decision summary、validated trace summary；首选 `microResponseDryRunEvidenceTrace` 输出并经现有 validator 验证。禁止 raw transcript / raw user text / long user text / raw trace dump / raw audio / audio bytes/base64 / local audio path / OPC logs / raw `/data/joi-voice-lab/**` path / provider raw request-response / `prompt_wav` / reference audio / real speech / user private content。
- Input boundary: allowed inputs are redaction-safe evidence traces, already-created dry-run decision summaries, and validated trace summaries; the preferred input is output from `microResponseDryRunEvidenceTrace` validated by the existing validator. Raw transcript / raw user text / long user text / raw trace dump / raw audio / audio bytes/base64 / local audio path / OPC logs / raw `/data/joi-voice-lab/**` path / provider raw request-response / `prompt_wav` / reference audio / real speech / user private content are forbidden.
- Runtime rule：instrumentation must be observation-only。它不得 request micro-response、call scheduler/provider/mixer/no-self-trigger（除非 future DEC 授权 Option C）、trigger playback、emit WebSocket event、create endpoint、alter session conversation state、write raw user content、read audio files、or turn debug snapshot reads into metrics writes。
- Runtime rule: instrumentation must be observation-only. It must not request micro-responses, call scheduler/provider/mixer/no-self-trigger unless a future DEC authorizes Option C, trigger playback, emit WebSocket events, create endpoints, alter session conversation state, write raw user content, read audio files, or turn debug snapshot reads into metrics writes.
- 选项状态：Option A 保留为最安全 fallback；Option B 接受；Option C/D 延后到 future runtime dry-run opportunity DEC；Option E snapshot-triggered dry-run 与 Option F playback-coupled metrics 当前拒绝。
- Option status: Option A remains the safest fallback; Option B is accepted; Option C/D are deferred to a future runtime dry-run opportunity DEC; Option E snapshot-triggered dry-run and Option F playback-coupled metrics are rejected now.
- Follow-up WPs：推荐 `WP-VOICE-DUPLEX-09G-MICRO-RESPONSE-RUNTIME-METRICS-RECORD-ONLY-INSTRUMENTATION-IMPLEMENT`；后续 `WP-VOICE-DUPLEX-09H-MICRO-RESPONSE-RUNTIME-DRY-RUN-OPPORTUNITY-DEC` 决定 runtime 是否可以创建 dry-run opportunities；后续 `WP-VOICE-DUPLEX-09I-MICRO-RESPONSE-RUNTIME-DRY-RUN-OPPORTUNITY-IMPLEMENT` 仅在 09H 后启动。
- Follow-up WPs: recommend `WP-VOICE-DUPLEX-09G-MICRO-RESPONSE-RUNTIME-METRICS-RECORD-ONLY-INSTRUMENTATION-IMPLEMENT`; later `WP-VOICE-DUPLEX-09H-MICRO-RESPONSE-RUNTIME-DRY-RUN-OPPORTUNITY-DEC` decides whether runtime may create dry-run opportunities; later `WP-VOICE-DUPLEX-09I-MICRO-RESPONSE-RUNTIME-DRY-RUN-OPPORTUNITY-IMPLEMENT` starts only after 09H.
- Redlines：docs-only / DEC-only；不实现 instrumentation；不改 `src/**` / `public/**` / `tests/**`；不新增 endpoint；不改 WebSocket schema / `ServerMessage` / `ClientMessage` / provider interface / `CosyVoiceTtsProvider`；不接 Unity；不播放音频；不读/生成 audio；不触 OPC / inference / `/data/joi-voice-lab/**` / Walla WEM / Google Drive mirror / roadshow signal / HIMO 8891 restart。
- Redlines: docs-only / DEC-only; implements no instrumentation; changes no `src/**` / `public/**` / `tests/**`; adds no endpoint; changes no WebSocket schema / `ServerMessage` / `ClientMessage` / provider interface / `CosyVoiceTtsProvider`; connects no Unity; plays no audio; reads or generates no audio; touches no OPC / inference / `/data/joi-voice-lab/**` / Walla WEM / Google Drive mirror / roadshow signal / HIMO 8891 restart.
- Lifecycle：本 DEC 为 docs-only landing，baseline `fbe8c3f`，改动范围为 `Docs/106_JOI_Voice_Micro_Response_Runtime_Dry_Run_Metrics_Instrumentation_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；不触 `src/**` / `public/**` / `tests/**` / frozen Docs/00-26；commit message `docs(voice): decide micro-response metrics instrumentation`。

## DEC-096 — JOI Voice Micro-response Runtime Dry-run Opportunity Boundary (WP-VOICE-DUPLEX-09H-MICRO-RESPONSE-RUNTIME-DRY-RUN-OPPORTUNITY-DEC)

- 决策：采用 **Option C：default-off / metadata-only / read-only opportunity context primitive first**。未来 09I 可实现 micro-response runtime dry-run opportunity context builder / detector primitive，但只能构造 redaction-safe opportunity metadata；不得调用 scheduler/provider/mixer/no-self-trigger，不生成 evidence trace，不写 metrics，不接 live `debug_snapshot` summary，不发 endpoint / WebSocket / client event，不播放、不读取、不生成音频。本文档见 `Docs/107_JOI_Voice_Micro_Response_Runtime_Dry_Run_Opportunity_DEC_zh.md`。
- Decision: adopt **Option C: default-off / metadata-only / read-only opportunity context primitive first**. A future 09I may implement a micro-response runtime dry-run opportunity context builder / detector primitive, but it may only construct redaction-safe opportunity metadata; it must not call scheduler/provider/mixer/no-self-trigger, generate evidence traces, write metrics, attach live `debug_snapshot` summaries, emit endpoint / WebSocket / client events, or play/read/generate audio. See `Docs/107_JOI_Voice_Micro_Response_Runtime_Dry_Run_Opportunity_DEC_zh.md`.
- 当前发现：`DuplexOrchestrator` 已有 `startSession(...)`、`ingestAudio(...)`、`injectTextTurn(...)`、`handleTurnActions(...)`、`runAssistantTurn(...)`、interrupt handlers、`tryBackchannel(...)`、`tryPauseFill(...)`、`cleanupSession(...)` 等 lifecycle surfaces；`SessionRecord` 已有 `duplexState`、`userTurnState`、`speechPlaybackState`、`safetyFallbackState`、turns 与 events。可读信号包括 pause / turn / playback / fallback / interruption metadata，但 runtime 仍没有调用 `evaluateMicroResponseDryRunSchedule(...)`、`buildMicroResponseDryRunEvidenceTrace(...)`、09E lifecycle 或 09G instrumentation。
- Current findings: `DuplexOrchestrator` already has lifecycle surfaces such as `startSession(...)`, `ingestAudio(...)`, `injectTextTurn(...)`, `handleTurnActions(...)`, `runAssistantTurn(...)`, interrupt handlers, `tryBackchannel(...)`, `tryPauseFill(...)`, and `cleanupSession(...)`; `SessionRecord` already has `duplexState`, `userTurnState`, `speechPlaybackState`, `safetyFallbackState`, turns, and events. Readable signals include pause / turn / playback / fallback / interruption metadata, but runtime still does not call `evaluateMicroResponseDryRunSchedule(...)`, `buildMicroResponseDryRunEvidenceTrace(...)`, the 09E lifecycle, or 09G instrumentation.
- Context boundary：future opportunity context may include metadata such as `opportunity_id`, internal `session_id`, internal `turn_id`, `source_event`, `timestamp_ms`, `duplex_state`, `user_turn_state`, `main_voice_state`, `playback_active`, `user_speaking`, `pause_duration_ms`, `is_user_likely_continuing`, `safety_mode`, `risk_flag`, `interruption_candidate`, `fallback_active`, `dry_run_only=true`, `runtime_effect=false`, `playback_started=false`, and `client_event_emitted=false`. It must not include raw transcript, raw user text, long text, assistant raw response, private content, raw audio, audio bytes/base64, audio paths, OPC paths, raw `/data/joi-voice-lab/**`, provider request/response, inference logs, reference audio, `prompt_wav`, real speech content, credentials, playback URL, or playback-implying fields.
- Gate strategy：推荐新增 `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true`；default disabled，literal `"true"` only。该 gate 只授权 context construction，不授权 scheduler/provider/mixer/no-self-trigger、evidence trace、metrics record、snapshot attachment、client event、playback 或 audio route。09G 的 `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true` 仍只控制 record-only instrumentation，二者不能互相替代。
- Gate strategy: recommend `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true`; it is disabled by default and accepts only literal `"true"`. This gate only authorizes context construction and does not authorize scheduler/provider/mixer/no-self-trigger, evidence traces, metrics records, snapshot attachment, client events, playback, or audio routes. The 09G `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true` gate still controls only record-only instrumentation, and the two gates cannot substitute for each other.
- Runtime rule：09I must be observation-only. `would_consider=true` 或任何类似字段仅表示“可考虑 dry-run scheduling 的元数据”，不是 request micro-response、play audio、send client event、provider call、evidence trace 或 metrics record。若 09I 实现必须改变 `DuplexOrchestrator` turn progression、state transition、existing Phase-1 backchannel / pause-fill behavior、TTS route、debug snapshot response、client-visible payload、WebSocket schema 或 endpoint surface，必须 HARD STOP 并输出新的 DEC need。
- Runtime rule: 09I must be observation-only. `would_consider=true` or any similar field only means "metadata may be considered for dry-run scheduling"; it is not a micro-response request, audio playback, client event, provider call, evidence trace, or metrics record. If 09I implementation must change `DuplexOrchestrator` turn progression, state transitions, existing Phase-1 backchannel / pause-fill behavior, TTS route, debug snapshot response, client-visible payload, WebSocket schema, or endpoint surface, it must HARD STOP and output a new DEC need.
- Follow-up WPs：推荐 `WP-VOICE-DUPLEX-09I-MICRO-RESPONSE-RUNTIME-DRY-RUN-OPPORTUNITY-IMPLEMENT`，范围仅限 default-off / metadata-only / read-only opportunity context primitive；后续若要把 opportunity context 送入 scheduler，先启动 `WP-VOICE-DUPLEX-09J-MICRO-RESPONSE-RUNTIME-DRY-RUN-SCHEDULER-WIRING-DEC`。09H 完成后不得自动进入 09I。
- Follow-up WPs: recommend `WP-VOICE-DUPLEX-09I-MICRO-RESPONSE-RUNTIME-DRY-RUN-OPPORTUNITY-IMPLEMENT`, scoped only to a default-off / metadata-only / read-only opportunity context primitive; if a later WP wants to feed opportunity context into the scheduler, it must first start `WP-VOICE-DUPLEX-09J-MICRO-RESPONSE-RUNTIME-DRY-RUN-SCHEDULER-WIRING-DEC`. Do not automatically enter 09I after 09H.
- Redlines：docs-only / DEC-only；不实现 opportunity detector；不改 `src/**` / `public/**` / `tests/**`；不新增 endpoint；不改 WebSocket schema / `ServerMessage` / `ClientMessage` / provider interface / `CosyVoiceTtsProvider`；不接 Unity；不播放音频；不读/生成 audio；不触 OPC / inference / `/data/joi-voice-lab/**` / Walla WEM / Google Drive mirror / roadshow signal / HIMO 8891 restart。
- Redlines: docs-only / DEC-only; implements no opportunity detector; changes no `src/**` / `public/**` / `tests/**`; adds no endpoint; changes no WebSocket schema / `ServerMessage` / `ClientMessage` / provider interface / `CosyVoiceTtsProvider`; connects no Unity; plays no audio; reads or generates no audio; touches no OPC / inference / `/data/joi-voice-lab/**` / Walla WEM / Google Drive mirror / roadshow signal / HIMO 8891 restart.
- Lifecycle：本 DEC 为 docs-only landing，baseline `add8164`，改动范围为 `Docs/107_JOI_Voice_Micro_Response_Runtime_Dry_Run_Opportunity_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；不触 `src/**` / `public/**` / `tests/**` / frozen Docs/00-26；commit message `docs(voice): decide micro-response runtime opportunity`。

## DEC-097 — JOI Voice Micro-response Runtime Dry-run Scheduler Wiring Boundary (WP-VOICE-DUPLEX-09J-MICRO-RESPONSE-RUNTIME-DRY-RUN-SCHEDULER-WIRING-DEC)

- 决策：采用 **Option B：explicit opportunity-to-scheduler bridge only**。未来 09K 可实现 internal-only / default-off / 显式调用的 bridge，把已验证的 09I opportunity context 转换为 08M `MicroResponseDryRunScheduleContext`，并在 `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED=true` 时调用 08M 产生一次 dry-run decision。本文档见 `Docs/108_JOI_Voice_Micro_Response_Runtime_Dry_Run_Scheduler_Wiring_DEC_zh.md`。
- Decision: adopt **Option B: explicit opportunity-to-scheduler bridge only**. A future 09K may implement an internal-only / default-off / explicitly called bridge that converts a validated 09I opportunity context into an 08M `MicroResponseDryRunScheduleContext` and calls 08M to produce one dry-run decision when `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED=true`. See `Docs/108_JOI_Voice_Micro_Response_Runtime_Dry_Run_Scheduler_Wiring_DEC_zh.md`.
- 当前发现：09I 只产生 redaction-safe / metadata-only opportunity context，gate 为 `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true`，decision 分支覆盖 gate disabled、invalid input、user speaking、interruption candidate、playback active、Main Voice active、safety risk 与 `would_create_opportunity`。08M scheduler 输入为 `MicroResponseDryRunScheduleContext`，输出为 `MicroResponseDryRunScheduleDecision`；08M 会在 dry-run 内部组合 08G provider、08I mixer policy 与 08K no-self-trigger policy，但输出保持 `runtime_effect=false`、`playback_started=false`、`client_event_emitted=false`。08N-O 能包装 already-created 08M decision 为 redaction-safe evidence trace；09G 只能 record already-created trace/summary，不能创建 scheduler decision。当前 runtime / orchestrator / session / websocket / providers 没有 09I live call site，也没有 08M scheduler integration。
- Current findings: 09I only produces redaction-safe / metadata-only opportunity contexts, gated by `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true`, with decision branches for gate disabled, invalid input, user speaking, interruption candidate, playback active, Main Voice active, safety risk, and `would_create_opportunity`. The 08M scheduler input is `MicroResponseDryRunScheduleContext`, and its output is `MicroResponseDryRunScheduleDecision`; 08M composes the 08G provider, 08I mixer policy, and 08K no-self-trigger policy inside dry-run logic, while preserving `runtime_effect=false`, `playback_started=false`, and `client_event_emitted=false`. 08N-O can wrap an already-created 08M decision into a redaction-safe evidence trace; 09G can only record already-created traces/summaries and cannot create scheduler decisions. Runtime / orchestrator / session / websocket / providers currently have no 09I live call site and no 08M scheduler integration.
- Gate strategy：新增 future scheduler gate `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED=true`，默认关闭且 literal `"true"` only。Opportunity gate 与 scheduler gate 分离：`JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true` 只授权 context construction；scheduler gate 只授权 explicit bridge call，不授权 automatic runtime wiring、playback、client event、`debug_snapshot`-triggered scheduler execution、evidence trace generation 或 metrics write。
- Gate strategy: add the future scheduler gate `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED=true`, disabled by default and enabled only by the literal `"true"`. The opportunity gate and scheduler gate remain separate: `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true` only authorizes context construction; the scheduler gate only authorizes an explicit bridge call and does not authorize automatic runtime wiring, playback, client events, `debug_snapshot`-triggered scheduler execution, evidence trace generation, or metrics writes.
- Bridge boundary：future bridge input 必须是 validated 09I opportunity context，保持 redaction-safe / metadata-only / dry-run-only；禁止 raw transcript、raw user/assistant text、long text、raw audio、audio bytes/base64、local audio path、OPC path、raw `/data/joi-voice-lab/**`、provider raw request/response、`prompt_wav`、reference audio、real speech、private user content、credentials 或 playback-implying fields。Future bridge 必须通过 08M 调用 provider / mixer / no-self-trigger composition，不得绕过 08M；不得调用 external TTS / OPC / vendor API / CosyVoice provider / audio route，不得生成或读取音频，不得改 conversation/session state，不得发 WebSocket 或创建 endpoint。
- Bridge boundary: future bridge input must be a validated 09I opportunity context and remain redaction-safe / metadata-only / dry-run-only; raw transcript, raw user/assistant text, long text, raw audio, audio bytes/base64, local audio paths, OPC paths, raw `/data/joi-voice-lab/**`, provider raw request/response, `prompt_wav`, reference audio, real speech, private user content, credentials, and playback-implying fields are forbidden. The future bridge must call provider / mixer / no-self-trigger composition through 08M and must not bypass 08M; it must not call external TTS / OPC / vendor APIs / CosyVoice provider / audio routes, generate or read audio, mutate conversation/session state, emit WebSocket events, or create endpoints.
- Metrics / snapshot：scheduler bridge 默认不写 metrics；scheduler gate 不是 metrics permission。若 future 09K 产生 evidence trace，是否通过 09G 记录应由 09L 决定，且仍需 `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true`。`debug_snapshot` request must not trigger scheduler；snapshot 只能读取 already-precomputed / already-authorized / redaction-safe summary，不能计算 dry-run decision。
- Metrics / snapshot: the scheduler bridge does not write metrics by default; the scheduler gate is not metrics permission. If future 09K produces an evidence trace, 09L should decide whether it may be recorded through 09G, and `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true` is still required. A `debug_snapshot` request must not trigger the scheduler; snapshot may only read already-precomputed / already-authorized / redaction-safe summaries and must not compute dry-run decisions.
- Follow-up WPs：推荐 `WP-VOICE-DUPLEX-09K-MICRO-RESPONSE-RUNTIME-DRY-RUN-SCHEDULER-BRIDGE-IMPLEMENT`，只实现 explicit default-off opportunity-to-scheduler bridge；后续 `WP-VOICE-DUPLEX-09L-MICRO-RESPONSE-RUNTIME-DRY-RUN-EVIDENCE-METRICS-BRIDGE-DEC` 决定 evidence trace / 09G 记录关系；后续 `WP-VOICE-DUPLEX-09M-MICRO-RESPONSE-RUNTIME-AUTO-OPPORTUNITY-WIRING-DEC` 决定 runtime 是否可自动创建 opportunities。
- Follow-up WPs: recommend `WP-VOICE-DUPLEX-09K-MICRO-RESPONSE-RUNTIME-DRY-RUN-SCHEDULER-BRIDGE-IMPLEMENT`, scoped only to an explicit default-off opportunity-to-scheduler bridge; later `WP-VOICE-DUPLEX-09L-MICRO-RESPONSE-RUNTIME-DRY-RUN-EVIDENCE-METRICS-BRIDGE-DEC` decides the evidence trace / 09G recording relationship; later `WP-VOICE-DUPLEX-09M-MICRO-RESPONSE-RUNTIME-AUTO-OPPORTUNITY-WIRING-DEC` decides whether runtime may automatically create opportunities.
- Redlines：scheduler bridge != playback；dry-run decision != audio start；dry-run allow != user heard audio；scheduler bridge != client event；`debug_snapshot` read != scheduler execution；opportunity context != scheduler execution unless explicit bridge called；metrics write != scheduler permission。本 DEC 不实现 09K，不改 `src/**` / `public/**` / `tests/**`，不改 endpoint / WebSocket / `ServerMessage` / `ClientMessage` / provider interface / `CosyVoiceTtsProvider`，不接 Unity，不触 OPC / inference / audio / `/data/joi-voice-lab/**` / Walla WEM / Google Drive mirror / roadshow signal / HIMO 8891 restart。
- Redlines: scheduler bridge is not playback; a dry-run decision is not audio start; dry-run allow does not mean user-heard audio; scheduler bridge is not a client event; a `debug_snapshot` read is not scheduler execution; an opportunity context is not scheduler execution unless an explicit bridge is called; metrics write is not scheduler permission. This DEC implements no 09K, changes no `src/**` / `public/**` / `tests/**`, changes no endpoint / WebSocket / `ServerMessage` / `ClientMessage` / provider interface / `CosyVoiceTtsProvider`, connects no Unity, and touches no OPC / inference / audio / `/data/joi-voice-lab/**` / Walla WEM / Google Drive mirror / roadshow signal / HIMO 8891 restart.
- Lifecycle：本 DEC 为 docs-only landing，baseline `40e6c77`，改动范围为 `Docs/108_JOI_Voice_Micro_Response_Runtime_Dry_Run_Scheduler_Wiring_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；不触 `src/**` / `public/**` / `tests/**` / frozen Docs/00-26；commit message `docs(voice): decide micro-response dry-run scheduler bridge`。

## DEC-098 — JOI Voice Micro-response Runtime Auto Opportunity Wiring Boundary (WP-VOICE-DUPLEX-09M-N-MICRO-RESPONSE-RUNTIME-AUTO-OPPORTUNITY-WIRING-GOAL)

- 决策：采用 **Option C-compatible internal coordinator first, live runtime hook deferred**。本 Goal 新增 `Docs/109_JOI_Voice_Micro_Response_Runtime_Auto_Opportunity_Wiring_DEC_zh.md` 并允许实现 internal-only coordinator：它在 explicit caller 传入 redaction-safe runtime summary 后，按 gate 顺序构造 09I opportunity context，并在 `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED=true` 时显式调用 09K-L bridge；metrics 只有在 `recordMetrics=true`、`JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true`、显式 09E lifecycle 与 valid evidence trace 同时满足时才通过 09G record-only helper 写入。
- Decision: adopt **Option C-compatible internal coordinator first, with the live runtime hook deferred**. This Goal adds `Docs/109_JOI_Voice_Micro_Response_Runtime_Auto_Opportunity_Wiring_DEC_zh.md` and permits an internal-only coordinator: when an explicit caller supplies a redaction-safe runtime summary, it constructs a 09I opportunity context in gate order and explicitly calls the 09K-L bridge only when `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED=true`; metrics are written through the 09G record-only helper only when `recordMetrics=true`, `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true`, an explicit 09E lifecycle, and a valid evidence trace are all present.
- 当前发现：`DuplexOrchestrator` 与 `SessionRecord` 已有 turn lifecycle、stable `sessionId` / `turnId`、`duplexState`、`userTurnState`、`speechPlaybackState`、`safetyFallbackState`，足以形成 redaction-safe runtime summary；但 runtime 当前没有独立 09E lifecycle holder 注入点，也没有不会外溢到 debug snapshot、client payload、session event log 或 playback state 的 live dry-run result sink。`src/orchestrator/**` 在 frozen patterns 内，直接接 live hook 需要额外 frozen-exception ledger 和 result retention / exposure 决策。
- Current findings: `DuplexOrchestrator` and `SessionRecord` already provide turn lifecycle, stable `sessionId` / `turnId`, `duplexState`, `userTurnState`, `speechPlaybackState`, and `safetyFallbackState`, which are enough to form a redaction-safe runtime summary; however, runtime currently has no isolated 09E lifecycle holder injection point and no live dry-run result sink that avoids debug snapshot, client payload, session event log, or playback-state exposure. `src/orchestrator/**` is inside frozen patterns, so a direct live hook requires an additional frozen-exception ledger plus result retention / exposure decisions.
- Gate strategy：三 gate 分离且默认关闭，均只接受 literal `"true"`：`JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true` 只授权 opportunity context construction；`JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED=true` 只授权 explicit bridge call；`JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true` 只授权 record-only metrics into an explicit lifecycle。任何 gate 都不授权 playback、client event、endpoint、WebSocket message、provider interface change、Unity、OPC、audio read/generation 或 live debug snapshot attachment。
- Gate strategy: the three gates stay separate, default-disabled, and literal-`"true"` only: `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED=true` only authorizes opportunity context construction; `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_ENABLED=true` only authorizes an explicit bridge call; `JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED=true` only authorizes record-only metrics into an explicit lifecycle. No gate authorizes playback, client events, endpoints, WebSocket messages, provider interface changes, Unity, OPC, audio read/generation, or live debug snapshot attachment.
- Implementation boundary：允许新增 `src/voice/microResponseRuntimeAutoOpportunityWiring.ts` 与 `tests/voice/microResponseRuntimeAutoOpportunityWiring.test.ts`；不修改 `src/orchestrator/duplexOrchestrator.ts`，不创建 frozen exception ledger，不改 `src/types.ts`、`src/providers/interfaces.ts`、`src/providers/cosyVoiceTtsProvider.ts`、`src/debug/debugSnapshot.ts`、`public/**`、endpoint、WebSocket schema/message type、`ClientMessage` / `ServerMessage`。
- Implementation boundary: adding `src/voice/microResponseRuntimeAutoOpportunityWiring.ts` and `tests/voice/microResponseRuntimeAutoOpportunityWiring.test.ts` is permitted; this does not modify `src/orchestrator/duplexOrchestrator.ts`, does not create a frozen exception ledger, and changes no `src/types.ts`, `src/providers/interfaces.ts`, `src/providers/cosyVoiceTtsProvider.ts`, `src/debug/debugSnapshot.ts`, `public/**`, endpoint, WebSocket schema/message type, or `ClientMessage` / `ServerMessage`.
- Follow-up WPs：推荐 `WP-VOICE-DUPLEX-09O-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-DEC` 先决定 frozen-exception ledger、runtime-level 09E lifecycle holder、dry-run result retention policy、debug snapshot read-only exposure boundary 与可调用本 coordinator 的具体 hook；只有 09O 后才可启动 `WP-VOICE-DUPLEX-09P-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-IMPLEMENT`。
- Follow-up WPs: recommend `WP-VOICE-DUPLEX-09O-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-DEC` to first decide the frozen-exception ledger, runtime-level 09E lifecycle holder, dry-run result retention policy, read-only debug snapshot exposure boundary, and the specific hook allowed to call this coordinator; only after 09O may `WP-VOICE-DUPLEX-09P-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-IMPLEMENT` start.
- Redlines：opportunity != playback；dry-run decision != audio start；metrics record != client event；debug_snapshot read != opportunity creation；scheduler gate != metrics permission；metrics gate != scheduler permission；snapshot attach != scheduler execution。本 Goal 不触 OPC / inference / audio / `/data/joi-voice-lab/**` / real speech / reference audio / `prompt_wav` / Walla WEM / Google Drive mirror / roadshow signal / HIMO 8891 restart。
- Redlines: opportunity is not playback; a dry-run decision is not audio start; a metrics record is not a client event; a debug snapshot read is not opportunity creation; the scheduler gate is not metrics permission; the metrics gate is not scheduler permission; snapshot attachment is not scheduler execution. This Goal touches no OPC / inference / audio / `/data/joi-voice-lab/**` / real speech / reference audio / `prompt_wav` / Walla WEM / Google Drive mirror / roadshow signal / HIMO 8891 restart.
- Lifecycle：本 DEC 与 implementation 同 Goal 落地，baseline `df0954f`，改动范围为 `Docs/109_JOI_Voice_Micro_Response_Runtime_Auto_Opportunity_Wiring_DEC_zh.md` + `src/voice/microResponseRuntimeAutoOpportunityWiring.ts` + `tests/voice/microResponseRuntimeAutoOpportunityWiring.test.ts` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；commit message `feat(voice): add gated micro-response runtime dry-run wiring`。

## DEC-099 — JOI Voice Micro-response Runtime Live Hook Boundary (WP-VOICE-DUPLEX-09O-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-DEC)

- 决策：采用 **Option B — Isolated dry-run result sink first, live hook later**。新增 `Docs/110_JOI_Voice_Micro_Response_Runtime_Live_Hook_DEC_zh.md`，明确当前不允许直接把 09M-N coordinator 挂入 `DuplexOrchestrator` 或任何 live runtime hook；必须先由后续 WP 建立 isolated / default-off / per-session / redaction-safe dry-run result sink 或 lifecycle holder，并证明 dry-run result 不会进入 debug snapshot payload session、client/server payload、playback state、persistent transcript 或 raw storage。
- Decision: adopt **Option B — Isolated dry-run result sink first, live hook later**. This adds `Docs/110_JOI_Voice_Micro_Response_Runtime_Live_Hook_DEC_zh.md` and explicitly forbids directly attaching the 09M-N coordinator to `DuplexOrchestrator` or any live runtime hook today; a later WP must first establish an isolated / default-off / per-session / redaction-safe dry-run result sink or lifecycle holder and prove that dry-run results do not enter debug snapshot payload session, client/server payloads, playback state, persistent transcripts, or raw storage.
- 当前发现：runtime / orchestrator 有可读 session / turn / playback / safety state，足以形成 redaction-safe summary；但 `debug_snapshot.payload.session` 仍是 `SessionRecord`，`src/debug/debugSnapshot.ts` 的 diagnostics envelope 是 debug payload 不是隐藏 sink，runtime 没有 09E lifecycle holder owner / retention / cleanup integration。09E lifecycle helper 可以作为未来 sink 的组件复用，但当前不能单独证明 live hook 安全。
- Current findings: runtime / orchestrator has readable session / turn / playback / safety state, enough to form a redaction-safe summary; however, `debug_snapshot.payload.session` is still `SessionRecord`, the diagnostics envelope in `src/debug/debugSnapshot.ts` is a debug payload rather than a hidden sink, and runtime has no 09E lifecycle holder owner / retention / cleanup integration. The 09E lifecycle helper may be reused as a future sink component, but it cannot by itself prove that live hook wiring is safe today.
- Gate strategy：建议后续新增 `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENABLED=true` 作为 sink gate，并在更晚的 live hook WP 中新增 `JOI_MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENABLED=true`；二者默认关闭且 literal `"true"` only。现有 opportunity / scheduler / metrics gates 继续分离：任何 gate 都不授权 playback、client event、endpoint、WebSocket message、provider interface change、Unity、OPC、audio read/generation、debug snapshot-triggered scheduler 或 live debug snapshot attachment。
- Gate strategy: recommend a future sink gate `JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENABLED=true`, followed later by a live hook gate `JOI_MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENABLED=true`; both are default-off and literal `"true"` only. Existing opportunity / scheduler / metrics gates remain separate: no gate authorizes playback, client events, endpoints, WebSocket messages, provider interface changes, Unity, OPC, audio read/generation, debug-snapshot-triggered scheduler execution, or live debug snapshot attachment.
- Redlines：09O 是 DEC-only；不实现 runtime streaming / live hook / result sink；不修改 `src/**` / `public/**` / `tests/**`；不新增 endpoint；不改 WebSocket schema / `ServerMessage` / `ClientMessage` / provider interface / `CosyVoiceTtsProvider`；不接 Unity；不实现 micro-response playback / mixer / AEC；不部署 NVIDIA NIM / Docker；不触 OPC / inference / audio / `/data/joi-voice-lab/**` / real speech / reference audio / `prompt_wav` / Walla WEM / Google Drive mirror / roadshow signal / HIMO 8891 restart。
- Redlines: 09O is DEC-only; it implements no runtime streaming / live hook / result sink; changes no `src/**` / `public/**` / `tests/**`; adds no endpoint; changes no WebSocket schema / `ServerMessage` / `ClientMessage` / provider interface / `CosyVoiceTtsProvider`; connects no Unity; implements no micro-response playback / mixer / AEC; deploys no NVIDIA NIM / Docker; touches no OPC / inference / audio / `/data/joi-voice-lab/**` / real speech / reference audio / `prompt_wav` / Walla WEM / Google Drive mirror / roadshow signal / HIMO 8891 restart.
- Follow-up WPs：下一步推荐 `WP-VOICE-DUPLEX-09P-MICRO-RESPONSE-RUNTIME-DRY-RUN-RESULT-SINK-IMPLEMENT`，只实现 isolated sink / lifecycle holder；后续 live hook 需要新的 `WP-VOICE-DUPLEX-09Q-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-DEC` 或等价 Owner kickoff，并在触碰 `src/orchestrator/**` 前准备 frozen exception ledger 与 sink-safety evidence。
- Follow-up WPs: recommend `WP-VOICE-DUPLEX-09P-MICRO-RESPONSE-RUNTIME-DRY-RUN-RESULT-SINK-IMPLEMENT` next, scoped only to the isolated sink / lifecycle holder; a later live hook requires a new `WP-VOICE-DUPLEX-09Q-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-DEC` or equivalent Owner kickoff and must prepare the frozen exception ledger plus sink-safety evidence before touching `src/orchestrator/**`.
- Lifecycle：本 DEC 为 docs-only landing，baseline `eb97dfd`，改动范围为 `Docs/110_JOI_Voice_Micro_Response_Runtime_Live_Hook_DEC_zh.md` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；commit message `docs(voice): decide micro-response runtime live hook boundary`。

## DEC-100 — JOI Voice Micro-response Runtime Live Hook Integration Boundary (WP-VOICE-DUPLEX-09Q-MICRO-RESPONSE-RUNTIME-LIVE-HOOK-DEC-AND-SAFE-INTEGRATION-GOAL)

- 决策：采用 **Option B — Implement pure live-hook adapter/coordinator only**。新增 `Docs/111_JOI_Voice_Micro_Response_Runtime_Live_Hook_Integration_DEC_zh.md`，并允许新增 `src/voice/microResponseRuntimeLiveHookCoordinator.ts` 与 `tests/voice/microResponseRuntimeLiveHookCoordinator.test.ts`。本轮只把 safe runtime summary、09M-N coordinator 与 09P result sink 通过显式函数调用组合，不把 adapter 自动挂入 runtime。
- Decision: adopt **Option B — Implement pure live-hook adapter/coordinator only**. This adds `Docs/111_JOI_Voice_Micro_Response_Runtime_Live_Hook_Integration_DEC_zh.md` and permits `src/voice/microResponseRuntimeLiveHookCoordinator.ts` plus `tests/voice/microResponseRuntimeLiveHookCoordinator.test.ts`. This round composes the safe runtime summary, 09M-N coordinator, and 09P result sink only through an explicit function call and does not auto-attach the adapter to runtime.
- 当前发现：09M-N 已经是 coordinator-only、default-off、dry-run-only，并且接收 redaction-safe runtime summary；09P sink 已经是 explicit-instance、bounded、allow-list sanitized、non-client-visible、non-session-payload。`DuplexOrchestrator` 仍是 frozen-sensitive runtime path，靠近 session/debug/playback/WebSocket lifecycle；本 WP 没有授权 frozen exception ledger 或 direct orchestrator hook。
- Current findings: 09M-N is already coordinator-only, default-off, dry-run-only, and accepts a redaction-safe runtime summary; the 09P sink is already explicit-instance based, bounded, allow-list sanitized, non-client-visible, and non-session-payload. `DuplexOrchestrator` remains a frozen-sensitive runtime path near session/debug/playback/WebSocket lifecycle; this WP does not authorize a frozen-exception ledger or a direct orchestrator hook.
- Gate strategy：新增 live hook gate `JOI_MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENABLED=true`，默认关闭且 literal `"true"` only。任何真实 dry-run attempt 必须同时满足 live hook gate、09P result sink gate、显式传入且 enabled 的 sink、09I opportunity gate、09K-L scheduler gate；metrics gate 仍可选且只影响 record-only metrics 行为。任一 required gate 关闭时 adapter no-op，不调用 09M-N，不写 sink，不触 debug/client/playback。
- Gate strategy: add the live hook gate `JOI_MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENABLED=true`, default-disabled and literal-`"true"` only. Any real dry-run attempt must satisfy the live hook gate, 09P result sink gate, an explicitly supplied enabled sink, the 09I opportunity gate, and the 09K-L scheduler gate; the metrics gate remains optional and affects only record-only metrics behavior. If any required gate is off, the adapter no-ops, calls no 09M-N, writes no sink record, and touches no debug/client/playback surface.
- Implementation boundary：允许新增 pure internal adapter/coordinator under `src/voice/**`。该 adapter 不导入 `DuplexOrchestrator`、WebSocket、debug snapshot、provider、client/server message contracts、filesystem、audio、OPC 或 `public/**`；不做 file/network I/O；不隐藏全局 singleton；只接收 already-safe runtime summary 和 explicit sink；只写 sanitized summary。
- Implementation boundary: adding a pure internal adapter/coordinator under `src/voice/**` is permitted. The adapter imports no `DuplexOrchestrator`, WebSocket, debug snapshot, provider, client/server message contracts, filesystem, audio, OPC, or `public/**`; it performs no file/network I/O, creates no hidden global singleton, accepts only an already-safe runtime summary plus explicit sink, and writes only a sanitized summary.
- Failure behavior：missing/invalid runtime state 返回 `blocked_invalid_input`，不调用 09M-N、不写 sink、不抛异常。dry-run runner 异常转换为 `blocked_by_dry_run_error`；若 gates 与 sink 都可用，只写 sanitized error status，不保存 exception message、stack、raw scheduler input 或 private payload。
- Failure behavior: missing/invalid runtime state returns `blocked_invalid_input`, calls no 09M-N, writes no sink record, and does not throw. Dry-run runner exceptions become `blocked_by_dry_run_error`; when gates and sink are available, only a sanitized error status is written, without exception messages, stacks, raw scheduler input, or private payloads.
- Redlines：不改 `src/orchestrator/**`，不新增 endpoint，不改 WebSocket schema / `ClientMessage` / `ServerMessage`，不改 provider interface / `CosyVoiceTtsProvider` / artifact route，不改 `public/**`，不接 Unity，不触 OPC / inference / audio / `/data/joi-voice-lab/**`，不存 raw transcript/audio/path/message payload，不触 Walla WEM 或 Google Drive mirror。
- Redlines: change no `src/orchestrator/**`, add no endpoint, change no WebSocket schema / `ClientMessage` / `ServerMessage`, change no provider interface / `CosyVoiceTtsProvider` / artifact route, change no `public/**`, connect no Unity, touch no OPC / inference / audio / `/data/joi-voice-lab/**`, store no raw transcript/audio/path/message payload, and touch no Walla WEM or Google Drive mirror.
- Lifecycle：本 DEC 与 Option B adapter 同 Goal 落地，baseline `c8a78e8`，改动范围为 `Docs/111_JOI_Voice_Micro_Response_Runtime_Live_Hook_Integration_DEC_zh.md` + `src/voice/microResponseRuntimeLiveHookCoordinator.ts` + `tests/voice/microResponseRuntimeLiveHookCoordinator.test.ts` + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；commit message `feat(voice): add gated micro-response runtime live hook coordinator`。

## DEC-101 — JOI Voice Micro-response Runtime Live Hook Frozen Exception Authorization (WP-VOICE-DUPLEX-09R-FROZEN-EXCEPTION-LEDGER-AUTHORIZATION-DEC)

- 决策：采用 **Option B — Authorize a narrow frozen exception ledger for 09R-R2**。新增 `Docs/112_JOI_Voice_Micro_Response_Runtime_Live_Hook_Frozen_Exception_Authorization_DEC_zh.md`，并创建 `scripts/gate/frozen-exceptions/DEC-101_09R_MICRO_RESPONSE_RUNTIME_LIVE_HOOK.txt`。本 DEC 只授权治理边界与 future allowlist；本 WP 不实现 runtime hook，也不修改 `src/orchestrator/duplexOrchestrator.ts`。
- Decision: adopt **Option B — Authorize a narrow frozen exception ledger for 09R-R2**. This adds `Docs/112_JOI_Voice_Micro_Response_Runtime_Live_Hook_Frozen_Exception_Authorization_DEC_zh.md` and creates `scripts/gate/frozen-exceptions/DEC-101_09R_MICRO_RESPONSE_RUNTIME_LIVE_HOOK.txt`. This DEC authorizes only the governance boundary and future allowlist; this WP implements no runtime hook and does not modify `src/orchestrator/duplexOrchestrator.ts`.
- 上一轮 HARD STOP 结论：DEC-100 只授权 pure adapter/coordinator；真正 `DuplexOrchestrator` live hook 是 future Option C，必须先准备 frozen-exception ledger、明确 hook point、retention / cleanup policy 与 behavior-preservation tests。
- Previous HARD STOP finding: DEC-100 authorized only the pure adapter/coordinator; a real `DuplexOrchestrator` live hook is future Option C and must first prepare a frozen-exception ledger, a precise hook point, retention / cleanup policy, and behavior-preservation tests.
- Exception ID：`DEC-101_09R_MICRO_RESPONSE_RUNTIME_LIVE_HOOK`。未来 09R-R2 implementation WP 必须用 `JOI_FROZEN_EXCEPTION=DEC-101_09R_MICRO_RESPONSE_RUNTIME_LIVE_HOOK` 运行 `npm run after:verify`；该 env var 只影响 frozen gate，不启用 runtime behavior。
- Exception ID: `DEC-101_09R_MICRO_RESPONSE_RUNTIME_LIVE_HOOK`. The future 09R-R2 implementation WP must run `npm run after:verify` with `JOI_FROZEN_EXCEPTION=DEC-101_09R_MICRO_RESPONSE_RUNTIME_LIVE_HOOK`; that env var affects only the frozen gate and does not enable runtime behavior.
- Future frozen allowlist：仅 `src/orchestrator/duplexOrchestrator.ts`。未来非冻结实现面可包含一个聚焦 test file（例如 `tests/voice/microResponseRuntimeLiveHookOrchestratorIntegration.test.ts` 或 repo-native equivalent）以及 `CHANGELOG.md` / `WORKING_ON.md`，但不得把 broad `src/**` / `tests/**` 写入 allowlist。
- Future frozen allowlist: only `src/orchestrator/duplexOrchestrator.ts`. The future non-frozen implementation surface may include one focused test file, such as `tests/voice/microResponseRuntimeLiveHookOrchestratorIntegration.test.ts` or a repo-native equivalent, plus `CHANGELOG.md` / `WORKING_ON.md`, but broad `src/**` / `tests/**` entries must not enter the allowlist.
- Future hook boundary：只能是 default-off、dry-run-only、internal sink-only live hook；tentative hook point 位于 assistant-turn lifecycle 内部，不能位于 `getSnapshot(...)` / `sendDebugSnapshot(...)` request path、client send path、provider interface path 或 audio emission path。
- Future hook boundary: only a default-off, dry-run-only, internal sink-only live hook is authorized; the tentative hook point sits inside the assistant-turn lifecycle and must not live in the `getSnapshot(...)` / `sendDebugSnapshot(...)` request path, client send path, provider interface path, or audio emission path.
- Mandatory proof：gates off byte-equivalent；gates on 只写 09P explicit in-memory sink 的 sanitized metadata；debug snapshot request 不执行 scheduler；不发 client message；不改 playback/audio；不保存 raw transcript/audio/path/provider/debug/client/session payload；session cleanup / retention 对齐。
- Mandatory proof: gates-off behavior must be byte-equivalent; gates-on behavior may only write sanitized metadata into the explicit 09P in-memory sink; debug snapshot requests must not execute the scheduler; no client message may be emitted; playback/audio must not change; raw transcript/audio/path/provider/debug/client/session payloads must not be stored; cleanup / retention must align with session lifecycle.
- Redlines：不改 endpoint / route / WebSocket schema / `ClientMessage` / `ServerMessage` / `src/types.ts` / `src/providers/interfaces.ts` / provider interface / `CosyVoiceTtsProvider` / artifact route / `public/**` / Unity / OPC scripts / `/data/joi-voice-lab/**` / `package.json` / `package-lock.json`。不触 Walla WEM，不直接编辑 Google Drive mirror，不重启 HIMO 8891，不执行 inference，不读写生成音频。
- Redlines: change no endpoint / route / WebSocket schema / `ClientMessage` / `ServerMessage` / `src/types.ts` / `src/providers/interfaces.ts` / provider interface / `CosyVoiceTtsProvider` / artifact route / `public/**` / Unity / OPC scripts / `/data/joi-voice-lab/**` / `package.json` / `package-lock.json`. Touch no Walla WEM, do not directly edit the Google Drive mirror, do not restart HIMO 8891, do not run inference, and do not read/write/generate audio.
- Lifecycle：本 DEC 为 governance-only authorization，baseline `787b960`，改动范围为 Doc112 + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md` + `scripts/gate/frozen-exceptions/DEC-101_09R_MICRO_RESPONSE_RUNTIME_LIVE_HOOK.txt`；commit message `docs(voice): authorize micro-response runtime live hook exception`。
- Lifecycle: this DEC is governance-only authorization, baseline `787b960`, with changes limited to Doc112, `DECISION_LOG.md`, `Docs/DOC_MANIFEST.json`, `CHANGELOG.md`, `WORKING_ON.md`, and `scripts/gate/frozen-exceptions/DEC-101_09R_MICRO_RESPONSE_RUNTIME_LIVE_HOOK.txt`; commit message `docs(voice): authorize micro-response runtime live hook exception`.
## DEC-102 — JOI Voice Micro-response Debug Console Trace Observer Boundary (WP-VOICE-DUPLEX-09S-MICRO-RESPONSE-DEBUG-CONSOLE-TRACE-OBSERVER-DEC)

- 决策：采用 **Option B — Read-only diagnostics extension source, no UI change**。新增 `Docs/113_JOI_Voice_Micro_Response_Debug_Console_Trace_Observer_DEC_zh.md`，只决定未来 Debug Console / debug snapshot 如何安全观察 09R-R2 之后的 internal 09P dry-run sink；本 WP 不实现 observer。
- Decision: adopt **Option B — Read-only diagnostics extension source, no UI change**. This adds `Docs/113_JOI_Voice_Micro_Response_Debug_Console_Trace_Observer_DEC_zh.md` and only decides how future Debug Console / debug snapshot work may safely observe the internal 09P dry-run sink after 09R-R2; this WP implements no observer.
- 只读发现：repo 已有 `debug_snapshot.payload.diagnostics` envelope、`diagnostics.micro_response` adapter、09C precomputed summary wiring、Debug Console extension slot 与 read-only trace observer precedent；但当前 WebSocket handler 仍只调用 `orch.getSnapshot(sessionId)`，不会读取 09P sink，也不会触发 scheduler。
- Readonly finding: the repo already has the `debug_snapshot.payload.diagnostics` envelope, the `diagnostics.micro_response` adapter, 09C precomputed summary wiring, the Debug Console extension slot, and a read-only trace observer precedent; however, the current WebSocket handler still only calls `orch.getSnapshot(sessionId)`, does not read the 09P sink, and does not trigger the scheduler.
- Future allowed scope：未来可新增 server/internal read-only diagnostics source，读取 already-existing 09P sink summary 或 validated runtime export summary，并只暴露 sanitized summary/count/status/breakdown/sentinel fields 到 `diagnostics.micro_response` 或等价安全 namespace。
- Future allowed scope: a future WP may add a server/internal read-only diagnostics source that reads an already-existing 09P sink summary or validated runtime export summary, and exposes only sanitized summary/count/status/breakdown/sentinel fields to `diagnostics.micro_response` or an equivalent safe namespace.
- Required gate：推荐新 source gate `JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED=true`，literal `"true"` only；若复用 09C helper，则 `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY=true` 仍必须作为 attachment gate，不得被绕过。
- Required gate: the recommended new source gate is `JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED=true`, literal `"true"` only; if the 09C helper is reused, `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY=true` must remain the attachment gate and must not be bypassed.
- Forbidden scope：不暴露 raw 09P records、sink instance、record list、raw transcript/audio/path、scheduler input、provider payload、session payload、client/server payload、OPC path、exception stack 或 raw logs；不新增 endpoint / WebSocket message / client-visible trace stream / public UI wiring。
- Forbidden scope: expose no raw 09P records, sink instances, record lists, raw transcript/audio/path, scheduler input, provider payload, session payload, client/server payload, OPC path, exception stack, or raw logs; add no endpoint, WebSocket message, client-visible trace stream, or public UI wiring.
- Debug snapshot rule：`debug_snapshot` 未来只能读取 already-existing safe summary，不能触发 09M-N / 09K-L / 08M scheduler、provider、mixer、no-self-trigger、metrics write、sink write、playback、client event 或 OPC access。
- Debug snapshot rule: future `debug_snapshot` may only read an already-existing safe summary and must not trigger 09M-N / 09K-L / the 08M scheduler, provider, mixer, no-self-trigger, metrics write, sink write, playback, client events, or OPC access.
- Lifecycle：本 DEC 为 docs-only，baseline `21ae0ab`，改动范围为 Doc113 + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；commit message `docs(voice): decide micro-response debug trace observer`。
- Lifecycle: this DEC is docs-only, baseline `21ae0ab`, with changes limited to Doc113, `DECISION_LOG.md`, `Docs/DOC_MANIFEST.json`, `CHANGELOG.md`, and `WORKING_ON.md`; commit message `docs(voice): decide micro-response debug trace observer`.
## DEC-103 — JOI Voice Micro-response Debug Snapshot Summary Integration Authorization (WP-VOICE-DUPLEX-09U-MICRO-RESPONSE-DEBUG-SNAPSHOT-SUMMARY-INTEGRATION-AUTHORIZATION-DEC)

- 决策：采用 **Option C — narrow frozen-exception authorized `getSnapshot(...)` diagnostics integration**。新增 `Docs/114_JOI_Voice_Micro_Response_Debug_Snapshot_Summary_Integration_Authorization_DEC_zh.md`，并创建 `scripts/gate/frozen-exceptions/DEC-103_09V_MICRO_RESPONSE_DEBUG_SNAPSHOT_SUMMARY_INTEGRATION.txt`。本 WP 只做 DEC 与授权治理；不实现 runtime integration，也不修改 `src/**`、`tests/**` 或 `public/**`。
- Decision: adopt **Option C — narrow frozen-exception authorized `getSnapshot(...)` diagnostics integration**. This adds `Docs/114_JOI_Voice_Micro_Response_Debug_Snapshot_Summary_Integration_Authorization_DEC_zh.md` and creates `scripts/gate/frozen-exceptions/DEC-103_09V_MICRO_RESPONSE_DEBUG_SNAPSHOT_SUMMARY_INTEGRATION.txt`. This WP performs only DEC and authorization governance; it implements no runtime integration and changes no `src/**`, `tests/**`, or `public/**`.
- 只读发现：09T source 已能把 explicit existing 09P sink 格式化为 `micro_response_sink_summary` diagnostics；`src/debug/debugSnapshot.ts` 已有 redaction-safe diagnostics envelope；但 live `debug_snapshot` 当前由 WebSocket handler 调用 `orch.getSnapshot(sessionId)`，handler 无 sink access，且不应为 09U 改 WebSocket schema / message contract / endpoint。
- Readonly finding: the 09T source can already format an explicit existing 09P sink into `micro_response_sink_summary` diagnostics; `src/debug/debugSnapshot.ts` already has the redaction-safe diagnostics envelope; however, live `debug_snapshot` is currently assembled when the WebSocket handler calls `orch.getSnapshot(sessionId)`, the handler has no sink access, and 09U must not change WebSocket schema / message contracts / endpoints.
- Future assembly point：未来 09V 只能在 `src/orchestrator/duplexOrchestrator.ts` 的 existing `getSnapshot(sessionId, diagnostics?)` 路径内读取 already-existing per-session 09P sink，并通过 09T helper 附加 `debug_snapshot.payload.diagnostics.micro_response_sink_summary`。snapshot path 不得调用 lazy-create sink helper、不得创建 sink、不得执行 scheduler、不得写 sink 或 metrics。
- Future assembly point: future 09V may only read an already-existing per-session 09P sink inside the existing `getSnapshot(sessionId, diagnostics?)` path in `src/orchestrator/duplexOrchestrator.ts`, then attach `debug_snapshot.payload.diagnostics.micro_response_sink_summary` through the 09T helper. The snapshot path must not call the lazy-creating sink helper, create a sink, execute the scheduler, or write sinks or metrics.
- Exception ID：`DEC-103_09V_MICRO_RESPONSE_DEBUG_SNAPSHOT_SUMMARY_INTEGRATION`。未来 09V implementation WP 必须用 `JOI_FROZEN_EXCEPTION=DEC-103_09V_MICRO_RESPONSE_DEBUG_SNAPSHOT_SUMMARY_INTEGRATION` 运行 `npm run after:verify`；该 env var 只影响 frozen gate，不启用 runtime behavior。
- Exception ID: `DEC-103_09V_MICRO_RESPONSE_DEBUG_SNAPSHOT_SUMMARY_INTEGRATION`. The future 09V implementation WP must run `npm run after:verify` with `JOI_FROZEN_EXCEPTION=DEC-103_09V_MICRO_RESPONSE_DEBUG_SNAPSHOT_SUMMARY_INTEGRATION`; that env var affects only the frozen gate and does not enable runtime behavior.
- Future frozen allowlist：仅 `src/orchestrator/duplexOrchestrator.ts`。未来非冻结实现面可包含一个聚焦 test file（例如 `tests/voice/microResponseDebugSnapshotSinkSummaryIntegration.test.ts` 或 repo-native equivalent）以及 `CHANGELOG.md` / `WORKING_ON.md`，但不得把 broad `src/**` / `tests/**` 写入 allowlist。
- Future frozen allowlist: only `src/orchestrator/duplexOrchestrator.ts`. The future non-frozen implementation surface may include one focused test file, such as `tests/voice/microResponseDebugSnapshotSinkSummaryIntegration.test.ts` or a repo-native equivalent, plus `CHANGELOG.md` / `WORKING_ON.md`, but broad `src/**` / `tests/**` entries must not enter the allowlist.
- Gates and payload：observer source gate 为 `JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED=true`，default-off 且 literal `"true"` only；若复用 09C attachment helper，则 `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY=true` 仍必须作为 attachment gate。payload 只能是 summary/count/status/breakdown/sentinel metadata，不能包含 raw records、ids、transcript、audio、path、OPC path、provider payload、client/server/debug/session payload、exception stack 或 raw logs。
- Gates and payload: the observer source gate is `JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED=true`, default-off and literal `"true"` only; if the 09C attachment helper is reused, `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY=true` must remain the attachment gate. The payload may contain only summary/count/status/breakdown/sentinel metadata, with no raw records, ids, transcripts, audio, paths, OPC paths, provider payloads, client/server/debug/session payloads, exception stacks, or raw logs.
- Redlines：不改 endpoint / route / WebSocket schema / `ClientMessage` / `ServerMessage` / `src/types.ts` / `src/providers/interfaces.ts` / provider interface / `CosyVoiceTtsProvider` / artifact route / `public/**` / `src/debug/debugSnapshot.ts` / 09T source / Unity / OPC scripts / `/data/joi-voice-lab/**` / `package.json` / `package-lock.json`。不触 Walla WEM，不直接编辑 Google Drive mirror，不重启 HIMO 8891，不执行 inference，不读写生成音频。
- Redlines: change no endpoint / route / WebSocket schema / `ClientMessage` / `ServerMessage` / `src/types.ts` / `src/providers/interfaces.ts` / provider interface / `CosyVoiceTtsProvider` / artifact route / `public/**` / `src/debug/debugSnapshot.ts` / 09T source / Unity / OPC scripts / `/data/joi-voice-lab/**` / `package.json` / `package-lock.json`. Touch no Walla WEM, do not directly edit the Google Drive mirror, do not restart HIMO 8891, do not run inference, and do not read/write/generate audio.
- Lifecycle：本 DEC 为 governance-only authorization，baseline `fe850ea`，改动范围为 Doc114 + `DECISION_LOG.md` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md` + `scripts/gate/frozen-exceptions/DEC-103_09V_MICRO_RESPONSE_DEBUG_SNAPSHOT_SUMMARY_INTEGRATION.txt`；commit message `docs(voice): authorize micro-response debug snapshot summary integration`。
- Lifecycle: this DEC is governance-only authorization, baseline `fe850ea`, with changes limited to Doc114, `DECISION_LOG.md`, `Docs/DOC_MANIFEST.json`, `CHANGELOG.md`, `WORKING_ON.md`, and `scripts/gate/frozen-exceptions/DEC-103_09V_MICRO_RESPONSE_DEBUG_SNAPSHOT_SUMMARY_INTEGRATION.txt`; commit message `docs(voice): authorize micro-response debug snapshot summary integration`.

## DEC-104 — JOI Voice Micro-response Debug Console Live Snapshot Observer Boundary (WP-VOICE-DUPLEX-09W-MICRO-RESPONSE-DEBUG-CONSOLE-LIVE-SNAPSHOT-OBSERVER-DEC-AND-SAFE-IMPLEMENT-GOAL)

Status: Accepted — Option B safe public/UI observer authorized.
状态：已接受 — 授权 Option B 安全 public/UI 观察器。

Decision: The Debug Console may render a read-only Micro-response dry-run diagnostics card that consumes only debug_snapshot.payload.diagnostics.micro_response_sink_summary.
决策：Debug Console 可以渲染只读 Micro-response dry-run 诊断卡片，且只能消费 debug_snapshot.payload.diagnostics.micro_response_sink_summary。

Boundary: no endpoint, no WebSocket schema/message change, no ClientMessage / ServerMessage change, no SessionRecord / session.payload change, no DuplexOrchestrator change, no provider/TTS/audio/OPC/Unity/runtime behavior change.
边界：不新增 endpoint，不修改 WebSocket schema/message，不修改 ClientMessage / ServerMessage，不修改 SessionRecord / session.payload，不修改 DuplexOrchestrator，不改变 provider/TTS/audio/OPC/Unity/runtime 行为。

Rejected: endpoint/stream/WebSocket trace route and raw trace record rendering are rejected because they would expand the internal-only observer boundary and expose unsafe raw payload surfaces.
拒绝项：拒绝 endpoint/stream/WebSocket trace route 和 raw trace record rendering，因为它们会扩大 internal-only observer 边界并暴露不安全 raw payload surface。

Record: Docs/115_JOI_Voice_Micro_Response_Debug_Console_Live_Snapshot_Observer_DEC_zh.md.
记录：Docs/115_JOI_Voice_Micro_Response_Debug_Console_Live_Snapshot_Observer_DEC_zh.md.

## DEC-105 — JOI Voice Micro-response Playback / Client-visible Audio Boundary (WP-VOICE-DUPLEX-10A-MICRO-RESPONSE-PLAYBACK-CLIENT-VISIBLE-AUDIO-DEC)

Status: Accepted — Option B selected for a future dev-only manual playback boundary; 10A is docs-only and implements no playback.
状态：已接受 — 选择 Option B 作为未来 dev-only 手动播放边界；10A 仅文档，不实现播放。

Decision: future work may plan dev-only, manual, asset-only playback of existing pre-approved micro-response assets for Owner listening review; immediate playback, runtime-triggered playback, client-visible events, OPC/TTS generation, and Unity playback are not authorized.
决策：未来工作可以规划 dev-only、manual、asset-only 播放已预批准 micro-response asset，用于 Owner 听感评审；立即播放、runtime-triggered playback、client-visible event、OPC/TTS generation 与 Unity playback 均未授权。

Boundary: 10A changes only governance documents and indexes. It changes no `src/**`, `tests/**`, `public/**`, endpoint/route, WebSocket schema/message, `ClientMessage` / `ServerMessage`, `SessionRecord` / `session.payload`, `DuplexOrchestrator`, provider interface, `CosyVoiceTtsProvider`, artifact/audio route, Unity, OPC, package files, or frozen exception ledger.
边界：10A 只修改治理文档与索引。不修改 `src/**`、`tests/**`、`public/**`、endpoint/route、WebSocket schema/message、`ClientMessage` / `ServerMessage`、`SessionRecord` / `session.payload`、`DuplexOrchestrator`、provider interface、`CosyVoiceTtsProvider`、artifact/audio route、Unity、OPC、package files 或 frozen exception ledger。

Future allowed scope: a future standalone WP may audit route fit and, if safe, add a dev-only/manual review UI that plays only allowlisted Owner-accepted or explicitly retained synthetic assets, default-off, manual-click-only, single-asset-at-a-time, and no-autoplay.
未来允许范围：未来独立 WP 可以审查 route fit，并在安全时新增 dev-only/manual review UI，只播放 allowlisted、Owner accepted 或明确保留的 synthetic asset，默认关闭、仅手动点击、一次一个 asset、禁止 autoplay。

Required gates: future dev-only manual playback must require `JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true` and `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true`; `JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` is reserved for a future runtime-triggered playback DEC and is not authorized by 10A.
必需 gates：未来 dev-only 手动播放必须要求 `JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true` 与 `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true`；`JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` 保留给未来 runtime-triggered playback DEC，10A 不授权使用。

Redlines: no runtime playback implementation, no client-visible event implementation, no public UI implementation in 10A, no WebSocket/schema/endpoint change, no artifact route change, no OPC / CosyVoice / TTS / inference / audio generation, no `/data/joi-voice-lab/**` access, no Unity, no mixer/AEC/barge-in implementation, no raw transcript/audio/path/message payload exposure, no Walla WEM or Google Drive mirror touch.
红线：10A 不实现 runtime playback、不实现 client-visible event、不实现 public UI、不改 WebSocket/schema/endpoint、不改 artifact route、不触 OPC / CosyVoice / TTS / inference / audio generation、不访问 `/data/joi-voice-lab/**`、不接 Unity、不实现 mixer/AEC/barge-in、不暴露 raw transcript/audio/path/message payload、不触 Walla WEM 或 Google Drive mirror。

Record: `Docs/118_JOI_Voice_Micro_Response_Playback_Client_Visible_Audio_DEC_zh.md`.
记录：`Docs/118_JOI_Voice_Micro_Response_Playback_Client_Visible_Audio_DEC_zh.md`。

Next recommended WP: `WP-VOICE-DUPLEX-10B-MICRO-RESPONSE-DEV-ONLY-MANUAL-PLAYBACK-ROUTE-FIT-PLAN`.
下一推荐 WP：`WP-VOICE-DUPLEX-10B-MICRO-RESPONSE-DEV-ONLY-MANUAL-PLAYBACK-ROUTE-FIT-PLAN`。

## DEC-106 — JOI Voice Micro-response Review Asset Staging Boundary (WP-VOICE-DUPLEX-10D-MICRO-RESPONSE-REVIEW-ASSET-STAGING-DEC-AND-SAFE-IMPLEMENT-GOAL)

Status: Accepted — Option B selected and implemented as a safe metadata-only review asset staging helper.
状态：已接受 — 选择 Option B，并实现为安全的 metadata-only review asset staging helper。

Decision: add an internal-only, default-off, dev/manual-only staging helper that can classify a safe micro-response review asset summary as `staged` only when the caller supplies explicit approved, Owner-accepted, retained, and review-authorized evidence; raw live registry entries with OPC-local paths or generation metadata are rejected.
决策：新增 internal-only、default-off、dev/manual-only staging helper；只有调用方提供 explicit approved、Owner-accepted、retained 与 review-authorized evidence 时，helper 才能把安全 micro-response review asset summary 判为 `staged`；含 OPC-local path 或 generation metadata 的 raw live registry entry 会被拒绝。

Implementation: added `src/voice/microResponseReviewAssetStaging.ts` and `tests/voice/microResponseReviewAssetStaging.test.ts`; the helper outputs stripped safe asset summaries only and records `audioRead=false`, `audioCopied=false`, `audioGenerated=false`, `runtimeTriggered=false`, `playbackStarted=false`, and `clientEventEmitted=false`.
实现：新增 `src/voice/microResponseReviewAssetStaging.ts` 与 `tests/voice/microResponseReviewAssetStaging.test.ts`；helper 只输出 stripped safe asset summary，并保持 `audioRead=false`、`audioCopied=false`、`audioGenerated=false`、`runtimeTriggered=false`、`playbackStarted=false` 与 `clientEventEmitted=false`。

Boundary: this DEC does not stage audio files, copy/read/generate audio, create URLs, create endpoints/routes, change WebSocket schema/message types, change `ClientMessage` / `ServerMessage`, change `SessionRecord` / `session.payload`, change `DuplexOrchestrator`, change provider interfaces, change `CosyVoiceTtsProvider`, change `public/**`, connect Unity, or touch OPC.
边界：本 DEC 不暂存音频文件，不复制/读取/生成音频，不创建 URL，不新增 endpoint/route，不修改 WebSocket schema/message type，不修改 `ClientMessage` / `ServerMessage`，不修改 `SessionRecord` / `session.payload`，不修改 `DuplexOrchestrator`，不修改 provider interface，不修改 `CosyVoiceTtsProvider`，不改 `public/**`，不接 Unity，不触 OPC。

Gate: `JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED=true` is default-off and literal `"true"` only; it authorizes only metadata staging decisions and does not authorize 10C descriptors, UI playback, runtime playback, file staging, OPC access, or audio transport.
Gate：`JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED=true` 默认关闭且只接受 literal `"true"`；它只授权 metadata staging decision，不授权 10C descriptor、UI playback、runtime playback、file staging、OPC access 或 audio transport。

Rejected: direct raw registry staging, file-copy staging, endpoint/route/schema/UI work, runtime-triggered playback, Unity playback, mixer/AEC/barge-in, OPC/TTS/inference, and audio binary handling are rejected for 10D.
拒绝项：10D 拒绝 direct raw registry staging、file-copy staging、endpoint/route/schema/UI work、runtime-triggered playback、Unity playback、mixer/AEC/barge-in、OPC/TTS/inference 与 audio binary handling。

Record: `Docs/120_JOI_Voice_Micro_Response_Review_Asset_Staging_DEC_zh.md`.
记录：`Docs/120_JOI_Voice_Micro_Response_Review_Asset_Staging_DEC_zh.md`。

Next recommended WP: `WP-VOICE-DUPLEX-10E-MICRO-RESPONSE-REVIEW-ASSET-FILE-STAGING-DEC`.
下一推荐 WP：`WP-VOICE-DUPLEX-10E-MICRO-RESPONSE-REVIEW-ASSET-FILE-STAGING-DEC`。

## DEC-107 — JOI Voice Micro-response Review Asset File Staging Boundary (WP-VOICE-DUPLEX-10E-MICRO-RESPONSE-REVIEW-ASSET-FILE-STAGING-DEC)

Status: Accepted — Option B selected for future-only operator-provided dev-only file staging outside Git.
状态：已接受 — 选择 Option B 作为未来 operator-provided、dev-only、outside-Git file staging 边界。

Decision: future work may stage a retained, Owner-accepted or explicitly retained micro-response review asset into `artifacts/tts-audio/micro_response_dev/<registry_id>.wav`, but only in a separate implementation WP, under manual/operator context, outside Git, and after 10D metadata staging evidence passes.
决策：未来工作可以把 retained、Owner-accepted 或 explicitly retained 的 micro-response review asset 暂存到 `artifacts/tts-audio/micro_response_dev/<registry_id>.wav`，但只能在独立 implementation WP 中、manual/operator context 下、outside Git 执行，并且必须先通过 10D metadata staging evidence。

Destination: `artifacts/tts-audio/micro_response_dev/` is selected as the future local dev-only cache because `artifacts/` is already ignored by `.gitignore` and the existing `/audio/tts-audio/` route can serve the path as dumb byte transport without route changes.
目标：选择 `artifacts/tts-audio/micro_response_dev/` 作为未来 local dev-only cache，因为 `artifacts/` 已被 `.gitignore` 忽略，existing `/audio/tts-audio/` route 可在不改 route 的情况下作为 dumb byte transport 服务该路径。

Gates: future implementation must require `JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED=true` and `JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED=true`; if it produces descriptors, it must also require `JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true` and `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true`. `JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` remains reserved for a later runtime playback DEC.
Gates：未来 implementation 必须要求 `JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED=true` 与 `JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED=true`；如产生 descriptor，还必须要求 `JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true` 与 `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true`。`JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` 仍保留给后续 runtime playback DEC。

Rejected: committing review audio to Git, staging directly from `/data/joi-voice-lab/**` or OPC output paths, calling CosyVoice / TTS / inference, runtime-triggered file staging, endpoint/route/WebSocket/public UI changes in this line, raw path exposure, and audio/model/binary Git additions are rejected.
拒绝项：拒绝把 review audio 提交到 Git、直接从 `/data/joi-voice-lab/**` 或 OPC output path 暂存、调用 CosyVoice / TTS / inference、runtime-triggered file staging、本线中的 endpoint/route/WebSocket/public UI changes、raw path exposure，以及 audio/model/binary Git additions。

Record: `Docs/121_JOI_Voice_Micro_Response_Review_Asset_File_Staging_DEC_zh.md`.
记录：`Docs/121_JOI_Voice_Micro_Response_Review_Asset_File_Staging_DEC_zh.md`。

Next recommended WP: `WP-VOICE-DUPLEX-10F-MICRO-RESPONSE-REVIEW-ASSET-FILE-STAGING-IMPLEMENT`, only after explicit Owner implementation authorization.
下一推荐 WP：`WP-VOICE-DUPLEX-10F-MICRO-RESPONSE-REVIEW-ASSET-FILE-STAGING-IMPLEMENT`，仅在 Owner 明确授权 implementation 后启动。

## DEC-108 — JOI Voice Micro-response Dev Manual Review UI Boundary (WP-VOICE-DUPLEX-10G-MICRO-RESPONSE-DEV-MANUAL-REVIEW-UI-DEC-AND-SAFE-IMPLEMENT-GOAL)

Status: Accepted — Option B selected and implemented as a pure read-only Debug Console renderer, with live descriptor injection deferred.
状态：已接受 — 选择 Option B，并实现为纯只读 Debug Console renderer；live descriptor 注入延后。

Decision: Debug Console may render a dev-only/manual-only micro-response review card only from an already-safe descriptor shape. Because read-only inspection found no existing live descriptor source in `debug_snapshot.payload.diagnostics`, this WP implements renderer-only behavior and treats descriptor absence as a normal state.
决策：Debug Console 只能从 already-safe descriptor shape 渲染 dev-only/manual-only micro-response review card。由于只读检查未发现 `debug_snapshot.payload.diagnostics` 中已有 live descriptor source，本 WP 只实现 renderer-only 行为，并把 descriptor absent 视为正常状态。

Implementation: added `public/debug-console-micro-response-manual-review-observer.js` and `tests/ui/debugConsoleMicroResponseManualReviewObserver.test.ts`; minimally updated `public/debug.html` to load the module and pass existing `debug_snapshot` messages into its read-only refresh hook. The renderer validates the future key `micro_response_manual_review_descriptor`, rejects unsafe URLs/fields, renders absent/disabled/blocked/not-staged/ready states, and creates `<audio controls preload="none">` only for validated ready descriptors.
实现：新增 `public/debug-console-micro-response-manual-review-observer.js` 与 `tests/ui/debugConsoleMicroResponseManualReviewObserver.test.ts`；最小更新 `public/debug.html` 以加载该模块，并把 existing `debug_snapshot` message 传给只读 refresh hook。renderer 校验 future key `micro_response_manual_review_descriptor`，拒绝 unsafe URL/field，渲染 absent/disabled/blocked/not-staged/ready 状态，并且只在 validated ready descriptor 时创建 `<audio controls preload="none">`。

Boundary: no endpoint, no `/audio/tts-audio/` route change, no WebSocket schema/message change, no `ClientMessage` / `ServerMessage` change, no `SessionRecord` / `session.payload` change, no `DuplexOrchestrator` change, no provider interface / `CosyVoiceTtsProvider` change, no `src/**` server/runtime change, no runtime-triggered playback, no autoplay, no programmatic play, no OPC/TTS/inference, no `/data/joi-voice-lab/**`, and no audio/model/binary Git addition.
边界：不新增 endpoint，不修改 `/audio/tts-audio/` route，不修改 WebSocket schema/message，不修改 `ClientMessage` / `ServerMessage`，不修改 `SessionRecord` / `session.payload`，不修改 `DuplexOrchestrator`，不修改 provider interface / `CosyVoiceTtsProvider`，不修改 `src/**` server/runtime，不实现 runtime-triggered playback，不 autoplay，不 programmatic play，不触 OPC/TTS/inference，不访问 `/data/joi-voice-lab/**`，不添加 audio/model/binary 到 Git。

Deferred: a future `WP-VOICE-DUPLEX-10H-MICRO-RESPONSE-MANUAL-REVIEW-DESCRIPTOR-SOURCE-DEC` must decide whether and how a 10F safe descriptor may enter existing diagnostics/debug payload without adding endpoint, route, or WebSocket schema changes.
延后项：未来 `WP-VOICE-DUPLEX-10H-MICRO-RESPONSE-MANUAL-REVIEW-DESCRIPTOR-SOURCE-DEC` 必须决定 10F safe descriptor 是否以及如何进入 existing diagnostics/debug payload，且不得新增 endpoint、route 或 WebSocket schema change。

Record: `Docs/122_JOI_Voice_Micro_Response_Dev_Manual_Review_UI_DEC_zh.md`.
记录：`Docs/122_JOI_Voice_Micro_Response_Dev_Manual_Review_UI_DEC_zh.md`。

## DEC-109 — JOI Voice Micro-response Manual Review Descriptor Source Boundary (WP-VOICE-DUPLEX-10H-MICRO-RESPONSE-MANUAL-REVIEW-DESCRIPTOR-SOURCE-DEC-AND-SAFE-IMPLEMENT-GOAL)

Status: Accepted — Option B selected and implemented as a pure internal descriptor source only.
状态：已接受 — 选择 Option B，并实现为纯 internal descriptor source only。

Decision: add a default-off, side-effect-free descriptor source that accepts only already-safe 10C playback descriptor, 10D review asset staging, and 10F file staging results, then emits a sanitized diagnostics-ready `micro_response_manual_review_descriptor` object for the 10G renderer shape.
决策：新增 default-off、无副作用的 descriptor source；它只接受 already-safe 的 10C playback descriptor、10D review asset staging 与 10F file staging result，并输出 sanitized diagnostics-ready `micro_response_manual_review_descriptor` object，供 10G renderer shape 使用。

Implementation: added `src/voice/microResponseManualReviewDescriptorSource.ts` and `tests/voice/microResponseManualReviewDescriptorSource.test.ts`; the source validates all required gates, matching safe ids, safe `/audio/tts-audio/micro_response_dev/<registry_id>.wav` URL shape, allowed output fields, redaction sentinels, and no-mutation behavior.
实现：新增 `src/voice/microResponseManualReviewDescriptorSource.ts` 与 `tests/voice/microResponseManualReviewDescriptorSource.test.ts`；source 校验所有 required gates、matching safe ids、安全 `/audio/tts-audio/micro_response_dev/<registry_id>.wav` URL shape、allowed output fields、redaction sentinels 与 no-mutation 行为。

Gates: ready descriptors require `JOI_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENABLED=true`, `JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED=true`, `JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED=true`, `JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true`, and `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true`; reserved `JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` is explicitly not required.
Gates：ready descriptor 需要 `JOI_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENABLED=true`、`JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED=true`、`JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED=true`、`JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true` 与 `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true`；明确不要求 reserved `JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true`。

Boundary: no live `debug_snapshot` integration, no frozen exception ledger, no endpoint/route/WebSocket schema/message change, no `ClientMessage` / `ServerMessage`, no `SessionRecord` / `session.payload`, no `DuplexOrchestrator`, no provider interface / `CosyVoiceTtsProvider`, no `public/**`, no staging call, no playback, no file/network/audio I/O, no OPC/TTS/inference, no `/data/joi-voice-lab/**`, and no audio/model/binary Git addition.
边界：不做 live `debug_snapshot` integration，不创建 frozen exception ledger，不修改 endpoint/route/WebSocket schema/message，不修改 `ClientMessage` / `ServerMessage`，不修改 `SessionRecord` / `session.payload`，不修改 `DuplexOrchestrator`，不修改 provider interface / `CosyVoiceTtsProvider`，不改 `public/**`，不调用 staging，不播放，不做 file/network/audio I/O，不触 OPC/TTS/inference，不访问 `/data/joi-voice-lab/**`，不添加 audio/model/binary 到 Git。

Deferred: future live diagnostics attachment is deferred to `WP-VOICE-DUPLEX-10I-MICRO-RESPONSE-MANUAL-REVIEW-DESCRIPTOR-SNAPSHOT-INTEGRATION-DEC`, which must decide whether a frozen exception ledger is required before any `DuplexOrchestrator.getSnapshot(...)` integration.
延后项：future live diagnostics attachment 延后到 `WP-VOICE-DUPLEX-10I-MICRO-RESPONSE-MANUAL-REVIEW-DESCRIPTOR-SNAPSHOT-INTEGRATION-DEC`，该 WP 必须在任何 `DuplexOrchestrator.getSnapshot(...)` integration 前决定是否需要 frozen exception ledger。

Record: `Docs/123_JOI_Voice_Micro_Response_Manual_Review_Descriptor_Source_DEC_zh.md`.
记录：`Docs/123_JOI_Voice_Micro_Response_Manual_Review_Descriptor_Source_DEC_zh.md`。

## DEC-110 — JOI Voice Micro-response Manual Review Descriptor Snapshot Integration Boundary (WP-VOICE-DUPLEX-10I-MICRO-RESPONSE-MANUAL-REVIEW-DESCRIPTOR-SNAPSHOT-INTEGRATION-DEC)

Status: Accepted — Option B selected for a future-only narrow frozen exception ledger.
状态：已接受 — 选择 Option B，作为 future-only 窄 frozen exception ledger。

Decision: future 10J may attach the 10H sanitized manual review descriptor source into live `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`, but only through the existing snapshot diagnostics assembly path in `src/orchestrator/duplexOrchestrator.ts` and only under `JOI_FROZEN_EXCEPTION=DEC-110_10J_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SNAPSHOT_INTEGRATION`.
决策：future 10J 可以把 10H sanitized manual review descriptor source 接入 live `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`，但只能通过 `src/orchestrator/duplexOrchestrator.ts` 中现有 snapshot diagnostics assembly path，并且只能在 `JOI_FROZEN_EXCEPTION=DEC-110_10J_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SNAPSHOT_INTEGRATION` 下执行。

Evidence: read-only inspection found live diagnostics are assembled by `DuplexOrchestrator.getSnapshot(sessionId, diagnostics?)`; no already-wired non-frozen live diagnostics assembly point was found.
证据：只读检查确认 live diagnostics 由 `DuplexOrchestrator.getSnapshot(sessionId, diagnostics?)` 组装；未发现已经接入 live snapshot 的非冻结 diagnostics assembly point。

Ledger: created `scripts/gate/frozen-exceptions/DEC-110_10J_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SNAPSHOT_INTEGRATION.txt`, authorizing only `src/orchestrator/duplexOrchestrator.ts` for the future 10J implementation.
Ledger：创建 `scripts/gate/frozen-exceptions/DEC-110_10J_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SNAPSHOT_INTEGRATION.txt`，仅授权 future 10J implementation 触碰 `src/orchestrator/duplexOrchestrator.ts`。

Boundary: 10I implements no live integration and changes no `src/**`, `public/**`, `tests/**`, endpoint/route, WebSocket schema/message, `ClientMessage` / `ServerMessage`, `SessionRecord` / `session.payload`, provider interface / `CosyVoiceTtsProvider`, artifact/audio route, staging/copying/audio read/playback, OPC/TTS/inference, `/data/joi-voice-lab/**`, package files, Walla WEM, Google Drive mirror, roadshow signal, HIMO 8891 runtime, or audio/model/binary files.
边界：10I 不实现 live integration，不修改 `src/**`、`public/**`、`tests/**`、endpoint/route、WebSocket schema/message、`ClientMessage` / `ServerMessage`、`SessionRecord` / `session.payload`、provider interface / `CosyVoiceTtsProvider`、artifact/audio route、staging/copying/audio read/playback、OPC/TTS/inference、`/data/joi-voice-lab/**`、package files、Walla WEM、Google Drive mirror、roadshow signal、HIMO 8891 runtime 或 audio/model/binary files。

Rejected: endpoint/WebSocket descriptor source and playback/staging during snapshot are rejected; future snapshot integration must be read-only, default-off, descriptor-only, dev-only, and manual-review-only.
拒绝项：拒绝 endpoint/WebSocket descriptor source 与 snapshot 期间 playback/staging；future snapshot integration 必须保持 read-only、default-off、descriptor-only、dev-only 与 manual-review-only。

Record: `Docs/124_JOI_Voice_Micro_Response_Manual_Review_Descriptor_Snapshot_Integration_DEC_zh.md`.
记录：`Docs/124_JOI_Voice_Micro_Response_Manual_Review_Descriptor_Snapshot_Integration_DEC_zh.md`。

Next recommended WP: `WP-VOICE-DUPLEX-10J-MICRO-RESPONSE-MANUAL-REVIEW-DESCRIPTOR-SNAPSHOT-INTEGRATION-IMPLEMENT`.
下一推荐 WP：`WP-VOICE-DUPLEX-10J-MICRO-RESPONSE-MANUAL-REVIEW-DESCRIPTOR-SNAPSHOT-INTEGRATION-IMPLEMENT`。

---

## DEC-111 — JOI Voice Micro-response Asset Coverage Expansion Boundary (WP-VOICE-DUPLEX-10O-MICRO-RESPONSE-ASSET-COVERAGE-EXPANSION-DEC-AND-PLAN)

- 决策：选择 Option B，在任何 runtime playback DEC 恢复前，先扩展结构化 micro-response minimum coverage set。当前五个 Owner 已听过条目（`我在` / `慢慢说` / `没关系` / `我听着` / `不用急`）只作为 partial heard/reference subset，不构成完整 asset coverage acceptance、runtime playback readiness 或 product playback acceptance。Doc 129 定义十类 coverage categories、first expansion target `30-50` reviewed variants、中期 `80-120` variants、核心类别 `4-6` reviewed variants、low / medium / warm-high intensity tiers、micro / short / medium length tiers、repetition / cooldown policy、Owner `20-30` item review batches、acceptance thresholds 与 runtime playback readiness gate。Option A（保持五项）被拒绝；Option C（先继续 runtime playback engineering）被拒绝或 deferred；Option D（立即 OPC / CosyVoice / TTS 大量生成）在本 WP 被拒绝；Option E（动态 LLM text 直接驱动）在近阶段被拒绝。
  Decision: select Option B, expanding a structured micro-response minimum coverage set before any runtime playback DEC resumes. The current five Owner-heard items (`我在` / `慢慢说` / `没关系` / `我听着` / `不用急`) are only a partial heard/reference subset and do not constitute full asset coverage acceptance, runtime playback readiness, or product playback acceptance. Doc 129 defines ten coverage categories, a first expansion target of `30-50` reviewed variants, a medium target of `80-120` variants, `4-6` reviewed variants per core category, low / medium / warm-high intensity tiers, micro / short / medium length tiers, repetition / cooldown policy, Owner review batches of `20-30` items, acceptance thresholds, and a runtime playback readiness gate. Option A (keep five items) is rejected; Option C (continue runtime playback engineering first) is rejected or deferred; Option D (immediate OPC / CosyVoice / TTS bulk generation) is rejected in this WP; Option E (dynamic LLM text directly driving micro-response) is rejected for the near term.
- 范围：本 DEC 是 docs-only governance decision and plan。它不生成音频，不调用 OPC / CosyVoice / TTS，不运行 inference，不访问 `/data/joi-voice-lab/**`，不读取或 stage audio/model/binary，不新增 endpoint，不改 route / WebSocket schema / `ClientMessage` / `ServerMessage` / `SessionRecord` / `session.payload` / `DuplexOrchestrator` / provider interface / `CosyVoiceTtsProvider`，不改 `src/**` / `tests/**` / `public/**`，不接 Unity，不实现 playback / mixer / AEC / barge-in，不触 Walla WEM 或 Google Drive mirror。
  Scope: this DEC is a docs-only governance decision and plan. It generates no audio, calls no OPC / CosyVoice / TTS path, runs no inference, accesses no `/data/joi-voice-lab/**`, reads or stages no audio/model/binary, adds no endpoint, changes no route / WebSocket schema / `ClientMessage` / `ServerMessage` / `SessionRecord` / `session.payload` / `DuplexOrchestrator` / provider interface / `CosyVoiceTtsProvider`, changes no `src/**` / `tests/**` / `public/**`, connects no Unity, implements no playback / mixer / AEC / barge-in behavior, and touches no Walla WEM or Google Drive mirror.
- 后续：推荐 `WP-VOICE-DUPLEX-10P-MICRO-RESPONSE-COVERAGE-MATRIX-IMPLEMENT` 作为 docs/metadata-only coverage matrix；随后可进入 `WP-VOICE-DUPLEX-10Q-MICRO-RESPONSE-ASSET-GENERATION-BATCH-PLAN` 与 `WP-VOICE-DUPLEX-10R-MICRO-RESPONSE-OWNER-LISTENING-BATCH-01`。这些 follow-up 均不由 DEC-111 自动授权执行。
  Follow-up: recommend `WP-VOICE-DUPLEX-10P-MICRO-RESPONSE-COVERAGE-MATRIX-IMPLEMENT` as the docs/metadata-only coverage matrix; later work may proceed to `WP-VOICE-DUPLEX-10Q-MICRO-RESPONSE-ASSET-GENERATION-BATCH-PLAN` and `WP-VOICE-DUPLEX-10R-MICRO-RESPONSE-OWNER-LISTENING-BATCH-01`. DEC-111 does not automatically authorize those follow-ups to execute.

## DEC-112 — Doc 24 Real Provider Status Calibration (CHORE-DOC-DRIFT-RECONCILE-02 follow-up)

- 决策：授权对冻结文档 `Docs/24_Phase2_P0_Real_Provider_Integration_and_Runtime_Baseline.md` 的 §M2 (Real TTS Provider Integration) "当前状态 / Current state" 段做最小事实校准，使其与代码现状一致：`MockTTSProvider`（45ms/chunk 文本分块）仍为默认；`StreamingTTSProvider` 接口现已有真实实现 — `OpenRouterTtsProbeProvider`（真实 HTTP 合成 MP3 写盘 + 文本-chunk 探针下行）与 `CosyVoiceTtsProvider`（`JOI_COSYVOICE_TTS_ENABLED` gated，对接 DEC-079 本地开源 voice 轨）；真实运行时延迟/成本/在场感验收尚未完成，二进制音频下行仍待 DEC-079 Phase A。同时在 §1 Document Status 后追加一行 DEC-112 校准说明。M1 (Real LLM) 与 X1 (Real ASR) 的现状陈述经复核仍准确，本 DEC 不改其内容。
  Decision: authorize a minimal factual calibration of the "Current state" passage in §M2 (Real TTS Provider Integration) of the frozen document `Docs/24_Phase2_P0_Real_Provider_Integration_and_Runtime_Baseline.md` to match code reality: `MockTTSProvider` (45ms/chunk text chunking) remains the default; the `StreamingTTSProvider` interface now has real implementations — `OpenRouterTtsProbeProvider` (real HTTP MP3 synthesis to disk + text-chunk probe downlink) and `CosyVoiceTtsProvider` (gated by `JOI_COSYVOICE_TTS_ENABLED`, aligned with the DEC-079 local open-source voice track); real-runtime latency/cost/presence acceptance is not yet complete and binary audio downlink still awaits DEC-079 Phase A. A one-line DEC-112 calibration note is also appended after §1 Document Status. The §M1 (Real LLM) and §X1 (Real ASR) current-state statements were re-reviewed and remain accurate; this DEC does not change them.
- 为什么需要 DEC：Doc 24 位于冻结区 `Docs/00_*`~`Docs/26_*`，按 `Docs/00_SOURCE_OF_TRUTH.md` §Status「Frozen: may not be changed without a new decision entry」，任何字节改动必须有新决策条目；本 DEC 是该机制的最小化使用，并配套一份精确单文件 frozen-exception ledger `scripts/gate/frozen-exceptions/DEC-112_DOC24_REAL_PROVIDER_STATUS_CALIBRATION.txt`。
  Why DEC: Doc 24 is in the frozen range `Docs/00_*`~`Docs/26_*`; per `Docs/00_SOURCE_OF_TRUTH.md` §Status ("Frozen: may not be changed without a new decision entry"), any byte change requires a new decision entry. This DEC is the minimal use of that mechanism, paired with an exact single-file frozen-exception ledger `scripts/gate/frozen-exceptions/DEC-112_DOC24_REAL_PROVIDER_STATUS_CALIBRATION.txt`.
- 授权边界：仅 `Docs/24` 的 §1 Document Status 校准说明行与 §M2 current-state 段；不改 M1/M2/M3/X1 的 P0 目标、验收标准、延迟/成本框架或任何架构约束；不改其它冻结文档；不改 `src/**` / `tests/**` / `public/**`；不改 endpoint / route / WebSocket schema / provider 接口 / `DuplexOrchestrator` / runtime。
  Authorization boundary: only the §1 Document Status calibration note line and the §M2 current-state passage of `Docs/24`; it does not change the P0 goals, acceptance criteria, latency/cost framing, or any architectural constraint of M1/M2/M3/X1; it changes no other frozen document; it changes no `src/**` / `tests/**` / `public/**`; it changes no endpoint / route / WebSocket schema / provider interface / `DuplexOrchestrator` / runtime.
- 非声明：不声称 TTS/ASR 已达 P0 验收；不解锁 GAP-07；不授权 runtime 接入或音频下行；不改变任何 red-line；不预占后续 DEC 编号；不生成音频；不调用 OPC / CosyVoice / TTS / inference；不访问 `/data/joi-voice-lab/**`；不触 Walla WEM 或 Google Drive mirror。
  Non-claims: it does not claim TTS/ASR has met P0 acceptance; it does not unlock GAP-07; it does not authorize runtime integration or audio downlink; it changes no red-line; it reserves no future DEC number; it generates no audio; it calls no OPC / CosyVoice / TTS / inference; it accesses no `/data/joi-voice-lab/**`; it touches no Walla WEM or Google Drive mirror.
- Frozen-path impact：冻结 DOC（非 src 冻结契约）。`Docs/24` 在本 DEC 落地后恢复正常冻结状态（不从 `FROZEN_PATTERNS` 移除）；未来再编辑需新 DEC + 新 ledger。`src/types.ts` / `src/providers/interfaces.ts` 等绝对冻结契约不在本 DEC 范围且永不进入任何 allowlist。
  Frozen-path impact: a frozen DOC (not a src frozen contract). After this DEC lands, `Docs/24` reverts to normal frozen status (it is not removed from `FROZEN_PATTERNS`); future edits require a fresh DEC + a fresh ledger. The absolute-frozen contracts `src/types.ts` / `src/providers/interfaces.ts` are out of scope and never enter any allowlist.
- Lifecycle：落地后 `Docs/24` §1 Document Status 追加 "DEC-112 calibrated §M2 current-state on baseline `<commit>`"。pre-calibration 文本保留在 git history。
  Lifecycle: after landing, `Docs/24` §1 Document Status carries "DEC-112 calibrated §M2 current-state on baseline `<commit>`". The pre-calibration text is preserved in git history.

## DEC-113 — Frozen Docs/01 Phase-1 Scope Reconciliation with PRD v2.2 (CHORE-EXTREF-PRD-ARCH-INTAKE-01 follow-up)

- 背景：`CHORE-EXTREF-PRD-ARCH-INTAKE-01`（commit `f10ec4e`）把外部 `Joi_Master_PRD_v2.2.md` 与 `joi_system_architecture_v_1.md` 导入 `Docs/External_References/`，并产出与冻结北极星 `Docs/01_Project_Goal.md` 的只读差异：C1 多模态感知范围、C2 长期记忆、C3 关系定位语气，外加术语提示（PRD「Phase 2/3/4/5」≠ 仓库「Phase 2 P0」）。本 DEC 由 Owner 逐项裁定该三处差异并据此对齐北极星。
  Context: `CHORE-EXTREF-PRD-ARCH-INTAKE-01` (commit `f10ec4e`) imported the external `Joi_Master_PRD_v2.2.md` and `joi_system_architecture_v_1.md` into `Docs/External_References/` and produced a read-only diff vs the frozen north star `Docs/01_Project_Goal.md`: C1 multimodal perception scope, C2 long-term memory, C3 relationship-positioning tone, plus a terminology note (PRD "Phase 2/3/4/5" ≠ the repo "Phase 2 P0"). This DEC records the Owner's per-item adjudication and reconciles the north star accordingly.
- 决策（Owner 逐项裁定 2026-06-07 via chat）：
  - **C1 多模态感知范围 — 维持 Docs/01（不收窄）**：`Docs/01 §6.2` 保持权威，摄像头 / Kinect 式体感 / 姿态 / 距离与存在感知仍属 Phase 1 范围。PRD v2.2 §2.3/§2.4 把视觉感知 Defer 出 Phase 1 的表述被裁定为**非权威的简化**，不构成对北极星的收窄授权；当前纯语音 runtime 是**进行中的子集（in-progress subset）**，不是已批准的范围缩减。`§6.2` 正文不改。
  - **C2 长期记忆 — 采纳 PRD 收窄（校准）**：`Docs/01 §6.5` 的「积极写入记忆策略」保留为**设计意图 / 方向**，但**正式的 Phase 1 长期记忆上线 Deferred**；Phase 1 基线为会话级短上下文 + 受安全 / 纠错 / 衰减约束的有界写入。该校准在「Phase 1 上线范围」这一点上优先于 §6.5 字面表述。`§6.5` 正文不改。
  - **C3 关系定位语气 — 澄清式合并**：`Docs/01 §3` 的「暧昧陪伴型 / ambiguously intimate companionship」定位与 PRD 的「清醒的温柔 / 清晰边界 / 独立存在 / gentle-but-sober, clearly-bounded, independent presence」语气**显式绑定为一致**（参见既有 §3「关系上接近亲密，但不完全占有」与 §3.1 边界表达原则），二者不矛盾。`§3` 正文不改。
  Decision (Owner adjudicated per-item 2026-06-07 via chat):
  - **C1 multimodal perception scope — keep Docs/01 (no narrowing)**: `Docs/01 §6.2` stays authoritative; camera / Kinect-like body sensing / posture / proximity & presence perception remain Phase 1 scope. The PRD v2.2 §2.3/§2.4 deferral of visual perception is adjudicated a **non-authoritative simplification**, not an approved narrowing of the north star; the current voice-only runtime is an **in-progress subset**, not a scope reduction. §6.2 body unchanged.
  - **C2 long-term memory — adopt PRD narrowing (calibration)**: the §6.5 "actively writing memory strategy" is retained as **design intent / direction**, but the **formal Phase-1 long-term memory launch is DEFERRED**; the Phase-1 baseline is session-level short context plus bounded writes under safety / correction / decay. This calibration takes precedence over §6.5's literal Phase-1 on-launch wording. §6.5 body unchanged.
  - **C3 relationship tone — clarifying merge**: the §3 "ambiguously intimate companionship" positioning is **explicitly bound to** a "gentle-but-sober, clearly-bounded, independent presence" tone (see existing §3 "relationally close but not fully possessive" and §3.1), with the two affirmed as consistent, not contradictory. §3 body unchanged.
- 为什么需要 DEC：`Docs/01` 位于冻结区 `Docs/00_*`~`Docs/26_*`，按 `Docs/00_SOURCE_OF_TRUTH.md` §Status「Frozen: may not be changed without a new decision entry」，任何字节改动必须有新决策条目；本 DEC 配套精确单文件 frozen-exception ledger `scripts/gate/frozen-exceptions/DEC-113_DOC01_PHASE1_SCOPE_RECONCILIATION.txt`。
  Why DEC: `Docs/01` is in the frozen range `Docs/00_*`~`Docs/26_*`; per `Docs/00_SOURCE_OF_TRUTH.md` §Status ("Frozen: may not be changed without a new decision entry"), any byte change requires a new decision entry. This DEC is paired with the exact single-file frozen-exception ledger `scripts/gate/frozen-exceptions/DEC-113_DOC01_PHASE1_SCOPE_RECONCILIATION.txt`.
- 授权边界：`Docs/01` 仅做**附加式**校准 — 版本行 v1.1 → v1.2 + 新增 `## 12. 决策校准 / Decision Calibration (DEC-113)` 一节；**不**改写或删除 §1–§11 任一既有正文。其余受影响文件均为非冻结：`DECISION_LOG.md`（本条）、`Docs/External_References/{Joi_Master_PRD_v2.2.md, Joi_System_Architecture_v1.0.md, README.md}`（差异标注更新为已裁定）、`Docs/DOC_MANIFEST.json`（`diff_flags` 更新）、`CHANGELOG.md`、`WORKING_ON.md`。
  Authorization boundary: `Docs/01` receives **additive** calibration only — version line v1.1 → v1.2 + a new `## 12. Decision Calibration (DEC-113)` section; it does NOT rewrite or delete any §1–§11 prose. All other affected files are non-frozen: `DECISION_LOG.md` (this entry), `Docs/External_References/{Joi_Master_PRD_v2.2.md, Joi_System_Architecture_v1.0.md, README.md}` (divergence notes updated to adjudicated), `Docs/DOC_MANIFEST.json` (`diff_flags` update), `CHANGELOG.md`, `WORKING_ON.md`.
- 非声明：不改变 Phase 1 的成功判据（在场感）或任何安全红线；C2 校准不解锁、不实现任何长期记忆 runtime（向量检索仍 mock / flag-gated）；C1 维持不要求立即实现摄像头/体感，仅确认 spec 意图；不接 runtime / 不改 endpoint / schema / provider / `DuplexOrchestrator`；不生成音频；不调用 OPC / TTS / ASR / inference；不访问 `/data/joi-voice-lab/**`；不触 Walla WEM 或 Google Drive mirror；不预占后续 DEC 编号；两份 External_References 文件仍为 non-authoritative（本 DEC 不把 PRD/架构 promote 为 canonical，只裁定其与 Docs/01 的关系）。
  Non-claims: it changes no Phase-1 success criterion (presence) or safety red-line; the C2 calibration unlocks and implements no long-term-memory runtime (vector recall stays mock / flag-gated); the C1 keep does not require immediate camera/body-sensing implementation, only reaffirms spec intent; it connects no runtime and changes no endpoint / schema / provider / `DuplexOrchestrator`; it generates no audio; it calls no OPC / TTS / ASR / inference; it accesses no `/data/joi-voice-lab/**`; it touches no Walla WEM or Google Drive mirror; it reserves no future DEC number; the two External_References files remain non-authoritative (this DEC does not promote PRD/architecture to canonical, it only adjudicates their relationship to Docs/01).
- Frozen-path impact：冻结 DOC（非 src 冻结契约）。`Docs/01` 在本 DEC 落地后恢复正常冻结状态（不从 `FROZEN_PATTERNS` 移除）；未来再编辑需新 DEC + 新 ledger。`src/types.ts` / `src/providers/interfaces.ts` 等绝对冻结契约不在本 DEC 范围且永不进入任何 allowlist。
  Frozen-path impact: a frozen DOC (not a src frozen contract). After this DEC lands, `Docs/01` reverts to normal frozen status (it is not removed from `FROZEN_PATTERNS`); future edits require a fresh DEC + a fresh ledger. The absolute-frozen contracts `src/types.ts` / `src/providers/interfaces.ts` are out of scope and never enter any allowlist.
- Lifecycle：落地后 `Docs/01` 版本为 v1.2，§12 记录 "DEC-113 reconciled C1/C2/C3 on baseline `<commit>`"。pre-calibration v1.1 文本保留在 git history。术语提示（PRD「Phase 2/3/4/5」≠「Phase 2 P0」）记录在 §12 与 External_References，不需要改动 `Docs/01` 既有正文。
  Lifecycle: after landing, `Docs/01` is at v1.2 and §12 records "DEC-113 reconciled C1/C2/C3 on baseline `<commit>`". The pre-calibration v1.1 text is preserved in git history. The terminology note (PRD "Phase 2/3/4/5" ≠ "Phase 2 P0") is recorded in §12 and in External_References; no existing `Docs/01` prose needs changing for it.

## DEC-114 — JOI Voice Real ASR Provider Integration Boundary (WP-VOICE-S1-ASR-PROVIDER-INTEGRATION-DEC-AND-IMPLEMENT)

- 背景：路线规划 `Docs/138`（`WP-VOICE-RUNTIME-INTEGRATION-ROADMAP-PLAN-01`）核源码确认：real 模式下 LLM 已真、TTS 已真（CosyVoice3 + artifact route，DEC-080），**唯独 ASR 仍强制 `MockASRProvider`**——真实管线里唯一仍 mock 的核心原语。ASR 主候选 SenseVoiceSmall 已在 `Docs/137`（OPC-06 smoke）验证：中文短句准确、RTF≈0.025。本 DEC 为路线图 S1，授权把真实 ASR 作为 **env-gated、dev-only、可回退** 的 provider 接入，Mock 仍默认。
  Context: the roadmap `Docs/138` (`WP-VOICE-RUNTIME-INTEGRATION-ROADMAP-PLAN-01`) verified against source that in real mode the LLM and TTS are real (CosyVoice3 + artifact route, DEC-080) while ASR stays forced to `MockASRProvider` — the only mock core primitive in the otherwise-real pipeline. The primary ASR candidate SenseVoiceSmall was validated in `Docs/137` (OPC-06 smoke: accurate short-Chinese, RTF≈0.025). This DEC is roadmap stage S1 and authorizes integrating a real ASR as an **env-gated, dev-only, reversible** provider, with Mock remaining the default.
- 决策：采纳 **整段（whole-utterance）ASR provider，dev-only**。新增 `src/providers/senseVoiceAsrProvider.ts` 实现既有 `StreamingASRProvider`（pushFrame 缓冲、flushFinal 触发识别、reset 清空）；识别走 OPC 常驻 `SenseVoiceSmall` HTTP 服务。由于 `StreamingASRProvider.flushFinal` 是**同步**签名（`turnController.ingestAudio` 同步调用，且 `src/providers/interfaces.ts` 绝对冻结不可改 async），flushFinal 内做**同步阻塞** HTTP（`execFileSync` curl）；明确标注为 dev-only 单会话 smoke 限制，生产级 streaming/异步留待后续阶段（S2+）。识别函数可注入（`recognizer`），单测不触网络。SenseVoice 情绪/事件标签在 HIMO 侧 strip。
  Decision: adopt a **whole-utterance, dev-only ASR provider**. Add `src/providers/senseVoiceAsrProvider.ts` implementing the existing `StreamingASRProvider` (pushFrame buffers, flushFinal triggers recognition, reset clears); recognition calls an OPC-resident `SenseVoiceSmall` HTTP service. Because `StreamingASRProvider.flushFinal` is a **synchronous** signature (`turnController.ingestAudio` calls it synchronously, and `src/providers/interfaces.ts` is absolutely frozen and cannot become async), flushFinal performs a **synchronous blocking** HTTP call (`execFileSync` curl); this is explicitly marked a dev-only single-session smoke limitation, with production streaming/async deferred to a later stage (S2+). The recognizer is injectable (`recognizer`) so unit tests touch no network. SenseVoice emotion/event tags are stripped on the HIMO side.
- 授权边界（仅以下，全部非冻结）：
  - 新增 `src/providers/senseVoiceAsrProvider.ts`（实现既有接口，**不改** `interfaces.ts`）。
  - 改 `src/providers/providerFactory.ts`（非冻结）：新增 `resolveAsrProvider()`，由 `ASR_PROVIDER=sensevoice` + `JOI_SENSEVOICE_ASR_ENABLED=true` 双开关激活，否则回退 `MockASRProvider`（默认）。
  - 新增单测 `tests/providers/senseVoiceAsrProvider.test.ts`，并扩 `tests/providers/providerFactory.test.ts`。
  - env 键（`ASR_PROVIDER` / `JOI_SENSEVOICE_ASR_ENABLED` / `SENSEVOICE_ASR_BASE_URL` / `SENSEVOICE_ASR_ENDPOINT_PATH` / `SENSEVOICE_ASR_SAMPLE_RATE` / `SENSEVOICE_ASR_TIMEOUT_MS`）记录于本 DEC、`Docs/139` 与 `providerFactory`/provider 的 JSDoc；因 gate 的 forbidden-file 守卫禁止 `.env.*` 改动，**不**写入 `.env.example`。
  - OPC `/data/joi-voice-lab/**` 内的 SenseVoiceSmall HTTP 服务（不入 Git）。
  Authorization boundary (only the following, all non-frozen): add `src/providers/senseVoiceAsrProvider.ts` (implements the existing interface, does NOT change `interfaces.ts`); modify `src/providers/providerFactory.ts` (non-frozen) to add `resolveAsrProvider()` activated by `ASR_PROVIDER=sensevoice` + `JOI_SENSEVOICE_ASR_ENABLED=true`, else falling back to the default `MockASRProvider`; add `tests/providers/senseVoiceAsrProvider.test.ts` and extend `tests/providers/providerFactory.test.ts`; document the env keys in this DEC / `Docs/139` / JSDoc (NOT in `.env.example`, since the gate forbids `.env.*` edits); an OPC-resident SenseVoiceSmall HTTP service under `/data/joi-voice-lab/**` (not in Git).
- Frozen-path impact：**无**。本 DEC 不触任何冻结路径——`src/providers/` 目录非冻结，仅 `src/providers/interfaces.ts` 永久冻结且本 DEC 不改它；`src/orchestrator/`、`src/types.ts`、`src/contracts/`、`src/routing/`、`src/duplex/` 均不改。因此**不需要 frozen-exception ledger**。
  Frozen-path impact: **none**. This DEC touches no frozen path — the `src/providers/` directory is not frozen; only `src/providers/interfaces.ts` is permanently frozen and this DEC does not change it; `src/orchestrator/`, `src/types.ts`, `src/contracts/`, `src/routing/`, `src/duplex/` are all untouched. Therefore **no frozen-exception ledger is required**.
- 非声明：不改 `StreamingASRProvider` 接口 / `src/types.ts` / `DuplexOrchestrator` / WebSocket schema / `ServerMessage` / `ClientMessage` / endpoint / routing / duplex；不接 Unity；不开 roadshow 默认（双 env 开关，默认 Mock）；不实现 streaming ASR（flushFinal 同步阻塞，dev-only，非生产）；不改 TTS / micro-response / playback / mixer / AEC；不向 Git 提交音频 / 模型 / 二进制；OPC 服务实体留 `/data/joi-voice-lab/**`；不触 Walla WEM / Google Drive mirror / roadshow signal / HIMO 8891 restart；不预占后续 DEC 编号。
  Non-claims: it does not change the `StreamingASRProvider` interface / `src/types.ts` / `DuplexOrchestrator` / WebSocket schema / `ServerMessage` / `ClientMessage` / endpoint / routing / duplex; connects no Unity; enables no roadshow default (dual env switch, Mock default); implements no streaming ASR (flushFinal is synchronous-blocking, dev-only, non-production); changes no TTS / micro-response / playback / mixer / AEC; commits no audio / model / binary to Git; the OPC service stays under `/data/joi-voice-lab/**`; touches no Walla WEM / Google Drive mirror / roadshow signal / HIMO 8891 restart; reserves no future DEC number.
- 验收：`ASR_PROVIDER` 未设或开关未开 → 行为与今天完全一致（MockASR）；开关开启 → 真实 SenseVoiceSmall 识别经 OPC 服务返回 final transcript；单测覆盖 buffer/flush/reset/tag-strip/注入 recognizer/回退；gate verify 全绿（build 0 error、tests pass、无冻结/禁止文件、无 secret）。
  Acceptance: with `ASR_PROVIDER` unset or the switch off, behavior is identical to today (MockASR); with the switch on, real SenseVoiceSmall recognition returns the final transcript via the OPC service; unit tests cover buffer/flush/reset/tag-strip/injected-recognizer/fallback; gate verify is fully green (build zero errors, tests pass, no frozen/forbidden files, no secrets).

## DEC-115 — JOI Voice Adaptive VAD + Barge-in Signal Quality (WP-VOICE-S2-REAL-VAD-BARGE-IN)

- 背景：路线规划 `Docs/138` S2 = 「真实上行音频驱动 `barge_in` / interrupt」。核源码确认 barge-in 逻辑已就位（`turnController.ingestAudio`：当 `detection.isSpeechStart` 且 duplex 状态 ∈ {speaking, backchannel} 时发 `barge_in` action → `InterruptionManager` candidate → 150–300ms 窗口自动 commit → `barge_in_detected` + pipeline abort），但**驱动它的 VAD 信号是固定阈值能量 VAD**（`src/audio/vad.ts` `RMSVAD`：单一 `rmsThreshold`，无环境噪声自适应、无滞回）——易受瞬态噪声/回声误触发 barge-in、易因句内能量短暂下降提前判定静音。本 DEC 为 S2,升级 VAD 信号质量,使真实上行音频更可靠地驱动 barge-in。
  Context: roadmap `Docs/138` S2 = "real uplink audio drives `barge_in` / interrupt". Verified against source: the barge-in logic already exists (`turnController.ingestAudio`: when `detection.isSpeechStart` and duplex state ∈ {speaking, backchannel}, it emits a `barge_in` action → `InterruptionManager` candidate → auto-commit after a 150–300ms window → `barge_in_detected` + pipeline abort), but the **VAD signal driving it is a fixed-threshold energy VAD** (`src/audio/vad.ts` `RMSVAD`: a single `rmsThreshold`, no ambient-noise adaptation, no hysteresis) — prone to false barge-ins from transient noise/echo and to premature silence on brief intra-utterance energy dips. This DEC is stage S2 and upgrades the VAD signal quality so real uplink audio drives barge-in more reliably.
- 决策：在 `RMSVAD` 内实现**自适应、带滞回的能量 VAD**(不引入 ML 模型依赖):(1) 按会话用 EMA 跟踪环境噪声地板(仅在非语音帧更新,永不追逐语音能量);(2) 语音起始阈值 = `max(rmsThreshold, noiseFloor × speechFactor)`,使 onset 必须明显高于环境噪声(减少误启动/误 barge-in);(3) 进入语音后改用更低的结束阈值 = `startThreshold × endHysteresis`,使句内短暂能量下降不会提前结束。全部由 config 控制,`adaptive=false` 时**逐字节等价**于既有固定阈值 VAD。barge-in 的判定边界(turnController/InterruptionManager)**不改**,仅其输入信号变得更稳健。
  Decision: implement an **adaptive, hysteretic energy VAD** inside `RMSVAD` (no ML-model dependency): (1) per-session EMA noise-floor tracking, updated only on non-speech frames so it never chases speech energy; (2) speech-start threshold = `max(rmsThreshold, noiseFloor × speechFactor)` so onset must clearly exceed ambient noise (fewer false starts / false barge-ins); (3) once in speech, a lower end threshold = `startThreshold × endHysteresis` so brief intra-utterance dips do not end the turn early. All config-driven; with `adaptive=false` it is **byte-for-byte equivalent** to the legacy fixed-threshold VAD. The barge-in decision boundary (turnController/InterruptionManager) is **unchanged**; only its input signal becomes more robust.
- 授权边界（仅以下，全部非冻结）：
  - 改 `src/audio/vad.ts`（非冻结）：扩 `VADConfig` 新增可选 `adaptive` / `noiseFloorAlpha` / `speechFactor` / `endHysteresis`;`RMSVAD.evaluate` 增自适应阈值 + 噪声地板 EMA;`InternalState` 增 `noiseFloor`。默认 `adaptive=false`。
  - 改 `src/config/phase1.ts`（非冻结）：`Phase1Preset.vad` 类型加同名可选字段;三个 preset(dev/pilot/roadshow)启用自适应,数值 `noiseFloorAlpha=0.05` / `speechFactor=2.5` / `endHysteresis=0.6`;`adaptive` 由 env kill-switch `JOI_VAD_ADAPTIVE`(默认开,`=false` 关)控制,**可回退**。
  - 新增单测 `tests/audio/vad.test.ts`（legacy 不变、自适应噪声地板、滞回、barge-in onset 抗噪/防误触）。
  Authorization boundary (only the following, all non-frozen): modify `src/audio/vad.ts` (non-frozen) to extend `VADConfig` with optional `adaptive`/`noiseFloorAlpha`/`speechFactor`/`endHysteresis`, add adaptive thresholds + noise-floor EMA in `RMSVAD.evaluate`, and add `noiseFloor` to `InternalState` (default `adaptive=false`); modify `src/config/phase1.ts` (non-frozen) to add the same optional fields to `Phase1Preset.vad` and enable adaptive in the dev/pilot/roadshow presets (`noiseFloorAlpha=0.05`/`speechFactor=2.5`/`endHysteresis=0.6`), gated by env kill-switch `JOI_VAD_ADAPTIVE` (default on, `=false` to disable, reversible); add `tests/audio/vad.test.ts`.
- Frozen-path impact：**无**。`src/audio/` 与 `src/config/` 均非冻结;`turnController.ts`(冻结的 `src/orchestrator/`)、`src/duplex/interruptionManager.ts`、`src/providers/interfaces.ts`、`src/types.ts`、WebSocket schema 均**不改**——升级经非冻结接缝(turnController 把 `preset.vad` 原样传给 `new RMSVAD(...)`)生效。因此**不需要 frozen-exception ledger**。
  Frozen-path impact: **none**. `src/audio/` and `src/config/` are not frozen; `turnController.ts` (in the frozen `src/orchestrator/`), `src/duplex/interruptionManager.ts`, `src/providers/interfaces.ts`, `src/types.ts`, and the WebSocket schema are **unchanged** — the upgrade lands through a non-frozen seam (turnController passes `preset.vad` straight into `new RMSVAD(...)`). Therefore **no frozen-exception ledger is required**.
- 非声明：不改 barge-in/interrupt 判定逻辑、`turnController` / `InterruptionManager` / `DuplexStateMachine` / provider 接口 / `src/types.ts` / WebSocket schema / endpoint;不接 Unity;不开 roadshow 默认发声;不实现 ML VAD / Silero / WebRTC-VAD;不实现 AEC / no-self-trigger(S5)、mixer/ducking(S4)、micro-response 可听播放;不改 ASR / TTS;不向 Git 提交音频 / 模型 / 二进制(barge-in smoke 为临时 harness,跑完即删,不入 Git);不触 Walla WEM / Google Drive mirror / roadshow signal / HIMO 8891 restart;不预占后续 DEC 编号。
  Non-claims: it does not change the barge-in/interrupt decision logic, `turnController` / `InterruptionManager` / `DuplexStateMachine` / provider interface / `src/types.ts` / WebSocket schema / endpoint; connects no Unity; enables no roadshow-default audible output; implements no ML VAD / Silero / WebRTC-VAD; implements no AEC / no-self-trigger (S5), mixer/ducking (S4), or audible micro-response playback; changes no ASR / TTS; commits no audio / model / binary to Git (the barge-in smoke is a temporary harness, recycled, never committed); touches no Walla WEM / Google Drive mirror / roadshow signal / HIMO 8891 restart; reserves no future DEC number.
- 验收：`JOI_VAD_ADAPTIVE=false` → 行为与今天完全一致(固定阈值);默认(自适应开)→ 单测证明:噪声地板抬高起始阈值使中等能量不再误启动、滞回使句内短暂下降不累积静音、环境级噪声 burst 不产生 speech start(防误 barge-in);dev smoke(mock providers)证明真实上行语音 burst 在 speaking 态驱动完整 barge-in 链(`interrupt_candidate` → `interrupt_commit` → `barge_in_detected`);全量套件 2355+ 测试零回归;gate verify 全绿。
  Acceptance: with `JOI_VAD_ADAPTIVE=false`, behavior is identical to today (fixed threshold); with the default (adaptive on), unit tests prove the noise floor raises the start threshold so mid-level energy no longer false-starts, hysteresis keeps brief intra-utterance dips from accruing silence, and an ambient-level noise burst produces no speech start (false-barge-in prevention); a dev smoke (mock providers) proves a real uplink speech burst during the speaking state drives the full barge-in chain (`interrupt_candidate` → `interrupt_commit` → `barge_in_detected`); the full suite (2355+ tests) shows zero regression; gate verify is fully green.
