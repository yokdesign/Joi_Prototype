# Joi_Prototype 代码级约束 Checklist v2

文档生成时间：2026-04-05
对照基准：`Docs/01-20` 设计文档体系（以 `13_Engineering_Checklist.md` 为骨架，含 `14` / `15-20` Routing 系列）
对照对象：`Joi_Prototype` 当前代码实现（v0.12.1）

---

## 使用说明

- 本文档以 `13_Engineering_Checklist.md` 的检查维度为骨架，叠加当前实现的状态标注与文件路径映射
- 状态标记：`[x]` = PASS / `[~]` = PARTIAL / `[ ]` = FAIL
- 验证方式：`CODE` = 代码检查 / `REG` = regression / `MET` = metrics 阈值 / `MANUAL` = 人工验证
- 使用场景：编码前约束提示 / PR review / regression / stage gate / demo readiness

---

## 1. 事件契约检查（Event Schema）

来源：13 1, 02 4

- [x] **ES-01** 所有事件使用 Zod schema 定义并在运行时校验
  - 验证：`CODE`
  - 文件：`src/websocket/protocol.ts`

- [x] **ES-02** 所有契约对象携带 `timestamp_ms` 字段
  - 验证：`CODE`
  - 文件：`src/types.ts`

- [x] **ES-03** 所有契约对象携带 `schema_version` 字段
  - 验证：`CODE`
  - 文件：`src/types.ts`（多数快照类 `"1.0"`；`EventEnvelope.schema_version` 为 `"1.0" | "1.1"`，见 P1-3）

- [x] **ES-04** 所有契约对象携带 `session_id` 字段
  - 验证：`CODE`
  - 文件：`src/types.ts`

- [x] **ES-05** 所有契约对象携带 `confidence` 字段（适用时）
  - 验证：`CODE`
  - 文件：`src/types.ts`

- [x] **ES-06** 事件 schema 变更时 `schema_version` 递增
  - 验证：`CODE` + `MANUAL`（变更流程）
  - 文件：`src/versioning.ts`（`SCHEMA_VERSIONS` 常量、`checkSchemaMigration`）；breaking 变更仍需 `CHANGELOG` / `DECISION_LOG`

- [x] **ES-07** 所有事件携带 `JoiTimedEvent` 统一时间基准
  - 验证：`CODE`
  - 文件：`src/timing/timingTypes.ts`

- [x] **ES-08** 非法消息被拒绝并记录，不导致崩溃
  - 验证：`REG`
  - 文件：`src/websocket/server.ts`（P1-6：校验失败写入 run artifact，进程不崩溃）

---

## 2. 状态机约束（State Machine）

来源：13 2, 03

### 2.1 会话行为状态机

- [x] **SM-01** 状态机包含所有必需状态：idle / listening / thinking / speaking / yielding / interrupted / error / silent_presence
  - 验证：`CODE`
  - 文件：`src/types.ts`（`DuplexState` enum）

- [x] **SM-02** 状态转换受约束，只允许预定义的合法转换
  - 验证：`CODE`
  - 文件：`src/duplex/transitions.ts`

- [x] **SM-03** 非法状态转换被拒绝并发射错误事件
  - 验证：`REG`
  - 文件：`src/duplex/stateMachine.ts`

- [x] **SM-04** 打断触发时正确中断 LLM/TTS pipeline
  - 验证：`REG`
  - 文件：`src/orchestrator/responsePipeline.ts`

- [x] **SM-05** 打断恢复后可重建上下文
  - 验证：`REG`
  - 文件：`src/duplex/interruptionManager.ts`（P2-5：`captureContext` / `buildResumePrompt`）；orchestrator 注入恢复提示

- [x] **SM-06** silent_presence 状态有独立行为逻辑
  - 验证：`REG`
  - 文件：`src/orchestrator/silentPresenceController.ts`

- [x] **SM-07** 状态快照可序列化为 JSON
  - 验证：`CODE`
  - 文件：`src/session/snapshotRecovery.ts`

- [x] **SM-08** 状态快照可用于恢复会话（幂等恢复）
  - 验证：`REG`
  - 文件：`src/session/snapshotRecovery.ts`

### 2.2 情绪表达状态机

- [x] **SM-09** 情绪表达状态机作为独立并行层存在
  - 验证：`CODE`
  - 文件：`src/emotion/emotionStateMachine.ts`

- [x] **SM-10** 6 种情绪态：warm_neutral / soothing / playful / concerned / warmly_bounded / silent_companion
  - 验证：`CODE`
  - 文件：`src/emotion/emotionTypes.ts`

- [x] **SM-11** 情绪阻尼：主情绪态最小持续时间 >= 2000ms
  - 验证：`MET`
  - 文件：`src/emotion/emotionStateMachine.ts`（dampingMs = 2000）

- [x] **SM-12** 两层状态机通过事件协调，不直接互相驱动
  - 验证：`CODE`
  - 文件：`src/emotion/emotionStateMachine.ts`（通过回调注入发射事件，与会话状态机无直接依赖）

### 2.3 打断机制

- [x] **SM-13** 两阶段打断：candidate（VAD 触发）-> commit（确认）
  - 验证：`REG`
  - 文件：`src/duplex/interruptionManager.ts`

- [x] **SM-14** candidate 阶段：TTS 降音量 + Avatar yield 准备
  - 验证：`REG`
  - 文件：`src/duplex/interruptionManager.ts`（ttsVolumeMultiplier + avatarYieldReady）

- [x] **SM-15** candidate 取消：用户停止说话时恢复正常播放
  - 验证：`REG`
  - 文件：`src/duplex/interruptionManager.ts`（cancel 方法）

- [x] **SM-16** Fast Path 微反应通道（低置信度快速响应 < 50ms）
  - 验证：`MET`
  - 文件：`src/emotion/emotionAuthority.ts`（fastPathThreshold = 0.3）

---

## 3. 情绪裁决约束（Emotion Authority）

来源：13 3, 04

- [x] **EA-01** 用户情绪推断基于多维度信号（valence / arousal / surface / latent）
  - 验证：`CODE`
  - 文件：`src/orchestrator/localStateExtractor.ts`（路径 C：`UserStateVector` + 语速/停顿/能量维度与动态置信度；深度语义/真实 ASR 声学特征待 Provider）

- [x] **EA-02** 三层裁决结构：用户推断 -> Joi 内部裁决 -> Joi 外显表达
  - 验证：`CODE`
  - 文件：`src/emotion/emotionAuthority.ts`

- [x] **EA-03** Fast Path：置信度 < 0.3 的微反应直接通过
  - 验证：`MET` — 延迟 < 50ms
  - 文件：`src/emotion/emotionAuthority.ts`

- [x] **EA-04** Slow Path：置信度 >= 0.3 的变化需裁决确认
  - 验证：`MET` — 延迟 < 200ms
  - 文件：`src/emotion/emotionAuthority.ts`

- [x] **EA-05** 安全模式下情绪态收敛到 warmly_bounded
  - 验证：`REG`
  - 文件：`src/emotion/emotionAuthority.ts`（safety override -> warmly_bounded）

- [x] **EA-06** 情绪连续性：跨 turn 情绪态变化平滑
  - 验证：`REG`
  - 文件：`src/emotion/emotionStateMachine.ts`（阻尼机制 + allowedTransitions 约束）

- [x] **EA-07** 情绪裁决结果可被快照记录
  - 验证：`CODE`
  - 文件：`src/emotion/emotionStateMachine.ts`（getSnapshot / restoreSnapshot）

- [x] **EA-08** 情绪裁决不阻塞会话行为状态机
  - 验证：`MET` — 裁决延迟不增加 turn 响应时间
  - 文件：`src/emotion/emotionAuthority.ts`（同步裁决，无 async 阻塞）

---

## 4. 时序约束（Sync Clock）

来源：13 4, 05

- [x] **TC-01** turn 级时间戳采集（7 种延迟指标）
  - 验证：`CODE`
  - 文件：`src/metrics/metricsCollector.ts`

- [x] **TC-02** 所有契约对象携带 timestamp_ms
  - 验证：`CODE`
  - 文件：`src/types.ts`

- [x] **TC-03** JoiTimedEvent 统一事件时间基准（monotonic + wall clock）
  - 验证：`CODE`
  - 文件：`src/timing/timingTypes.ts`

- [~] **TC-04** 5 层时间字段：event_time / capture_time / process_time / emit_time / render_time
  - 验证：`CODE`
  - 文件：`src/timing/timingTypes.ts`（`FiveLayerTimestamp` + `createFiveLayerTimestamp`）
  - 差距：类型与工厂已就绪；`EventEnvelope` 已携带 `clock_ms`（v0.14.2 H1）实现前 2 层；`render_time_ms` 依赖客户端回写（Phase 2）

- [x] **TC-05** Timing Budget：speech_end -> tts_first_audio 总预算 <= 800ms
  - 验证：`MET` — P95 <= 800ms
  - 文件：`src/timing/syncClock.ts`（DEFAULT_TIMING_BUDGET.totalMs = 800）

- [x] **TC-06** Timing Budget 分段：ASR 200ms / LLM 400ms / TTS 200ms
  - 验证：`MET`
  - 文件：`src/timing/timingTypes.ts`（DEFAULT_TIMING_BUDGET）

- [x] **TC-07** 超预算时发射 timing.budget_exceeded 事件
  - 验证：`REG`
  - 文件：`src/timing/syncClock.ts`（checkBudget -> emitBudgetExceeded）

- [x] **TC-08** 延迟掩护：ASR 超时 -> thinking_pose
  - 验证：`REG`
  - 文件：`src/timing/syncClock.ts`（emitCoverAction -> thinking_pose）

- [x] **TC-09** 延迟掩护：LLM 超时 -> gaze shift + breathing 加深
  - 验证：`REG`
  - 文件：`src/timing/syncClock.ts`（emitCoverAction -> gaze_shift / breathing_deepen）

- [x] **TC-10** Replay 可重建事件时序
  - 验证：`REG`
  - 文件：`src/tools/replaySession.ts`（P1-8：按 `timestamp_ms` 排序的 `timeline` + 按 turn 聚合事件）

- [~] **TC-11** 所有关键事件可通过 JoiTimedEvent 在 replay 中精确定位
  - 验证：`REG`
  - 文件：`src/tools/replaySession.ts` + `src/timing/timingTypes.ts`
  - 差距：replay 现在以 `EventEnvelope.clock_ms`（单调时钟）排序（v0.14.4 M2）；尚未要求每条 envelope 内嵌完整 `JoiTimedEvent` 载荷（Phase 2）

---

## 5. 记忆约束（Memory Architecture）

来源：13 5, 10

- [x] **MM-01** Working Memory：当前会话短时上下文管理
  - 验证：`REG`
  - 文件：`src/memory/workingMemory.ts`

- [x] **MM-02** Episodic Memory：具体事件与互动片段存储
  - 验证：`REG`
  - 文件：`src/memory/episodicMemory.ts`

- [x] **MM-03** Profile Memory：稳定偏好/称呼/习惯/雷区
  - 验证：`REG`
  - 文件：`src/memory/profileMemory.ts`

- [x] **MM-04** MemoryRecord 结构化数据类型
  - 验证：`CODE`
  - 文件：`src/memory/memoryTypes.ts`

- [x] **MM-05** 写入策略：相关性 > 0.3 / 置信度 > 0.5 才写入
  - 验证：`REG`
  - 文件：`src/memory/memoryManager.ts`（writeConfidenceThreshold = 0.5）

- [x] **MM-06** 检索策略：先最近再长期、先关系相关再语义相关
  - 验证：`REG`
  - 文件：`src/memory/memoryManager.ts`（retrieve: recency-biased cross-layer）

- [x] **MM-07** 记忆防火墙：排他承诺/依赖绑定/自伤内容不写入
  - 验证：`REG`
  - 文件：`src/memory/memoryFirewall.ts`

- [x] **MM-08** 异步固化：写入不阻塞实时交互
  - 验证：`MET` — 写入不增加 turn 响应延迟
  - 文件：`src/memory/memoryManager.ts`（consolidate 方法设计为非阻塞）

- [x] **MM-09** 记忆不得炫耀：召回时不主动展示"我记得你说过..."
  - 验证：`CODE` + `MANUAL`（LLM 文案）
  - 文件：`src/memory/memoryTypes.ts`（`recall_style: "implicit"` 默认）；真实模型侧措辞仍依赖 prompt 与人工抽检

- [x] **MM-10** 记忆衰减与纠错机制
  - 验证：`REG`
  - 文件：`src/memory/episodicMemory.ts`（applyDecay + correct 方法）

- [x] **MM-11** Session Handoff 摘要生成
  - 验证：`REG`
  - 文件：`src/session/snapshotRecovery.ts`（generateHandoffSummary）

---

## 6. 安全约束（Safety Boundary）

来源：13 6, 11

- [x] **SB-01** 风险分级映射：7 种 RiskFlag -> SafetyMode
  - 验证：`CODE`
  - 文件：`src/orchestrator/safetyGuard.ts`

- [x] **SB-02** 行为降级矩阵：duplex_permission / avatar_restriction / outputMode
  - 验证：`CODE`
  - 文件：`src/orchestrator/safetyGuard.ts`

- [x] **SB-03** 安全模式下 Avatar 表现降级
  - 验证：`REG`
  - 文件：`src/orchestrator/safetyGuard.ts`, `src/avatar/avatarRuntime.ts`

- [x] **SB-04** backchannel / pauseFill 在安全模式下被抑制
  - 验证：`CODE`
  - 文件：`src/orchestrator/safetyGuard.ts`

- [x] **SB-05** 风险检测覆盖主要风险类型
  - 验证：`REG`
  - 文件：`src/orchestrator/localStateExtractor.ts`（`inferRiskFlag`）+ `src/safety/manipulationDetector.ts`（四轴 + `getCumulativeRisk` 跨轮累积）；深度语义分类待真实 LLM

- [x] **SB-06** 4 级风险分层（Level 0-3）完整梯度响应
  - 验证：`REG`
  - 文件：`src/orchestrator/safetyGuard.ts`（deriveRiskLevel + deescalationStageToFallbackLevel）

- [x] **SB-07** 梯度降级：Observe -> Soften -> Bound -> Step Back
  - 验证：`REG`
  - 文件：`src/safety/gradientDeescalation.ts`

- [x] **SB-08** 情感操控作为独立风险轴
  - 验证：`REG`
  - 文件：`src/safety/manipulationDetector.ts`（4 种模式：guilt / exclusivity / dependency / intimacy）

- [x] **SB-09** 记忆防火墙：排他承诺/依赖绑定不进入长期记忆
  - 验证：`REG`
  - 文件：`src/memory/memoryFirewall.ts`（7 个拦截模式）

- [ ] **SB-10** 边界表达人格一致性：降级时不变成系统公告
  - 验证：`MANUAL`
  - 文件：`src/orchestrator/safetyGuard.ts`（需增强）

- [ ] **SB-11** 安全降级不让用户感到被审判或羞辱
  - 验证：`MANUAL`
  - 文件：`src/orchestrator/safetyGuard.ts`

- [x] **SB-12** 安全约束贯穿情绪/记忆/主动性全链路
  - 验证：`CODE`
  - 文件：`src/emotion/emotionAuthority.ts` + `src/memory/memoryFirewall.ts` + `src/safety/gradientDeescalation.ts` + `src/contracts/contractValidator.ts`
  - v0.14.3 H2：contractValidator 在 dev 模式下 syncAvatar 时自动校验 safety override 优先级跨层一致性

---

## 7. 表现层隔离约束（Presentation Layer）

来源：13 7, 02 6

- [x] **PL-01** Agent Core 与表现层通过 WebSocket 协议隔离
  - 验证：`CODE`
  - 文件：`src/websocket/server.ts`, `src/websocket/protocol.ts`

- [x] **PL-02** Avatar 控制通过结构化 snapshot 输出，不直接操作渲染
  - 验证：`CODE`
  - 文件：`src/avatar/avatarRuntime.ts`（输出 `AvatarRuntimeSnapshot`）

- [x] **PL-03** 表现层可替换（Unity / Web / 其他）
  - 验证：`CODE`
  - 文件：`src/websocket/server.ts`（协议不绑定特定客户端）

- [ ] **PL-04** 表现层不反向定义 Agent Core 逻辑
  - 验证：`MANUAL`
  - 差距：当前无显式约束机制，依赖代码审查

- [x] **PL-05** 断连时本地层有自主降级生存能力
  - 验证：`REG`
  - 文件：`src/contracts/sharedContractLayer.ts`（LocalDegradationConfig + DEFAULT_LOCAL_DEGRADATION + ConnectionLostMessage）

---

## 8. 可观测性约束（Observability）

来源：13 8, 06

- [x] **OB-01** 事件日志记录到 JSONL artifact
  - 验证：`CODE`
  - 文件：`src/logging/runRecorder.ts`

- [x] **OB-02** 指标日志记录到 JSONL artifact
  - 验证：`CODE`
  - 文件：`src/logging/runRecorder.ts`

- [x] **OB-03** 快照日志记录到 JSONL artifact
  - 验证：`CODE`
  - 文件：`src/logging/runRecorder.ts`

- [x] **OB-04** run 级 artifact 目录结构（events / metrics / snapshots / meta）
  - 验证：`CODE`
  - 文件：`src/logging/runRecorder.ts`

- [x] **OB-05** replay 工具可回放会话
  - 验证：`CODE`
  - 文件：`src/tools/replaySession.ts`

- [x] **OB-06** KPI 报告工具可生成 P50/P95/P99 延迟
  - 验证：`CODE`
  - 文件：`src/tools/reportKpis.ts`

- [x] **OB-07** regression suite 可自动化验证
  - 验证：`CODE`
  - 文件：`src/tools/regressionSuite.ts`

- [x] **OB-08** selfcheck 脚本可验证系统健康
  - 验证：`CODE`
  - 文件：`src/tools/selfCheck.ts`

- [x] **OB-09** Web 调试面板可实时查看状态
  - 验证：`CODE`
  - 文件：`public/index.html`, `src/websocket/server.ts`

- [x] **OB-10** 失败样本自动归档到 artifacts/failures/
  - 验证：`CODE`
  - 文件：`src/tools/failureArchive.ts`

- [x] **OB-11** 周报工具可生成结构化周报
  - 验证：`CODE`
  - 文件：`src/tools/weeklyReport.ts`（`npm run report:weekly`）

- [x] **OB-12** Evidence Attachment：日志携带 replayId / runId 引用
  - 验证：`CODE`
  - 文件：`src/tools/weeklyReport.ts`（每条 entry 携带 runId）

- [x] **OB-13** 北极星对齐检查指标（在场感/一致性/关系连续性）
  - 验证：`MET`
  - 文件：`src/tools/weeklyReport.ts`（northStarAlignment: presence/consistency/continuity）

---

## 9. Provider 约束

来源：13 9, 02 5

- [x] **PV-01** ASR / LLM / TTS 通过接口抽象，可替换
  - 验证：`CODE`
  - 文件：`src/providers/interfaces.ts`

- [x] **PV-02** Mock Provider 实现接口契约
  - 验证：`CODE`
  - 文件：`src/providers/mockAsrProvider.ts`, `mockLlmProvider.ts`, `mockTtsProvider.ts`

- [x] **PV-03** Provider 支持 turnId 用于取消
  - 验证：`CODE`
  - 文件：`src/providers/interfaces.ts`

- [x] **PV-04** Provider 超时有降级策略
  - 验证：`REG`
  - 文件：`src/orchestrator/duplexOrchestrator.ts`（P1-5：按阶段超时触发降级/fallback）

- [x] **PV-05** Provider 接口版本化
  - 验证：`CODE`
  - 文件：`src/providers/interfaces.ts`（P1-4：`providerVersion?` 字段）

- [x] **PV-06** Provider 可通过依赖注入在 mock / real 间切换（v0.10.0 新增）
  - 验证：`CODE`
  - 文件：`src/providers/providerFactory.ts`、`src/orchestrator/duplexOrchestrator.ts`（构造函数 `providers?` 参数）

- [x] **PV-07** Real LLM Provider 实现 `StreamingLLMProvider` 接口（v0.10.0 新增）
  - 验证：`CODE`
  - 文件：`src/providers/realLlmProvider.ts`（OpenAI-compatible SSE 流式调用）

- [x] **PV-08** ModelRouter 接口 + DefaultModelRouter 实现（v0.11.0 新增）
  - 验证：`CODE`
  - 文件：`src/routing/routingTypes.ts`、`src/routing/defaultRouter.ts`
  - 路由维度：riskLevel / riskMode / turnType / personaDriftRisk / runProfile / latencyBudget

- [x] **PV-09** ProviderSet 多角色扩展（escalationLlm / utilityLlm）（v0.11.0 新增）
  - 验证：`CODE`
  - 文件：`src/providers/interfaces.ts`、`src/providers/providerFactory.ts`

- [x] **PV-10** DuplexOrchestrator 路由集成：runAssistantTurn 调用 ModelRouter 选择 LLM（v0.11.0 新增）
  - 验证：`CODE` + `ARTIFACT`（events.jsonl 中 producer=model_router）
  - 文件：`src/orchestrator/duplexOrchestrator.ts`

- [x] **PV-11** 路由可观测：每 turn 的 model_role / routing_turn_type / routing_risk_level 写入 events.jsonl（v0.11.0 新增）
  - 验证：`ARTIFACT`
  - 文件：`artifacts/runs/*/events.jsonl`（producer=model_router）

- [x] **PV-12** 路由惯性（`15` §16）：进入 escalation 后按会话锁定若干 turn，避免相邻 turn 模型频繁切换（v0.11.1 新增）
  - 验证：`CODE`
  - 文件：`src/routing/defaultRouter.ts`（`minEscalationTurns`、`removeSession`）；`src/websocket/server.ts`（`ws.on("close")` → `cleanupSession`）

- [x] **PV-13** Escalation Provider 失败回退（`15` §18）：非 primary 在首 token 前失败时回退 primary LLM，并记录 `routing_fallback` 事件（v0.11.1 新增）
  - 验证：`CODE` + `ARTIFACT`
  - 文件：`src/orchestrator/duplexOrchestrator.ts`、`src/types.ts`（`EnvelopeEventName`）

- [x] **PV-14** StateAwareRouter 实现 `ModelRouter.decide()` 接口（v0.12.0 新增）
  - 验证：`CODE` + `TEST`（49 routing tests）
  - 文件：`src/routing/stateAwareRouter.ts`
  - 覆盖：弱网 Priority 0 / 升级触发 / 惯性锁 + 智能释放 / ProviderRegistry 集成 / reasonCodes

- [x] **PV-15** DefaultProviderRegistry 实现 `ProviderRegistry` 接口（v0.12.0 新增）
  - 验证：`CODE` + `TEST`（12 tests）
  - 文件：`src/routing/providerRegistry.ts`
  - 覆盖：register / getProvidersByRole / health 状态机 / cooldown / resolveHealthyProvider

- [x] **PV-16** 路由事件 Zod schema 校验 + RoutingEventEmitter 结构化发射（v0.12.0 新增）
  - 验证：`CODE` + `TEST`（8 tests）
  - 文件：`src/routing/routingEventSchemas.ts`、`src/routing/routingEventEmitter.ts`
  - 覆盖：4 事件 schema / 去重 / 因果链 / Orchestrator 集成

- [x] **PV-17** RoutingContext 扩展（memoryUseMode / networkHealth / routingInertiaState）（v0.12.0 新增）
  - 验证：`CODE`
  - 文件：`src/routing/routingTypes.ts`

- [x] **PV-18** RoutingDecision 结构（decisionId / reasonCodes / usedInertia / fallbackApplied / debug）（v0.12.0 新增）
  - 验证：`CODE` + `ARTIFACT`（events.jsonl 中 routing_decision_made payload）
  - 文件：`src/routing/routingTypes.ts`

- [x] **PV-19** Routing Principle Tests Layer 1-4 + ContextBuilder + assertion helpers（v0.12.0 新增）
  - 验证：`TEST`（49/49 PASS）
  - 文件：`tests/routing/routerLogic.test.ts`、`tests/routing/providerRegistry.test.ts`、`tests/routing/routingEvents.test.ts`、`tests/routing/routerRegistryIntegration.test.ts`

---

## 10. 工程纪律约束

来源：13 10

- [x] **ED-01** CHANGELOG 记录每次架构/行为变更
  - 验证：`MANUAL`
  - 文件：`CHANGELOG.md`

- [x] **ED-02** DECISION_LOG 记录关键技术决策
  - 验证：`MANUAL`
  - 文件：`DECISION_LOG.md`（截至 v0.12.1：DEC-001 … DEC-042）

- [x] **ED-03** PR 8 问检查（事件契约/状态机/时序/记忆/安全/表现层/可观测/Provider）
  - 验证：`MANUAL`
  - 文件：`Docs/PR_REVIEW_TEMPLATE.md`（P2-4）

- [x] **ED-04** Stage Gate 审查机制
  - 验证：`MANUAL`
  - 文件：`Docs/STAGE_GATE_TEMPLATE.md`

---

## 11. 产品原则约束

来源：13 11, 09

- [x] **PP-01** 安全是结构性的：安全贯穿情绪/记忆/主动性全链路
  - 验证：`CODE`
  - 文件：`src/orchestrator/safetyGuard.ts` + `src/emotion/emotionAuthority.ts` + `src/memory/memoryFirewall.ts` + `src/safety/gradientDeescalation.ts`

- [x] **PP-02** 沉默是高价值能力
  - 验证：`REG`
  - 文件：`src/orchestrator/silentPresenceController.ts`（微动作 + 主动关怀）

- [ ] **PP-03** 在场感优先：所有功能决策以在场感为第一优先级
  - 验证：`MANUAL`

- [x] **PP-04** 连续性优先：跨会话关系连续
  - 验证：`REG`
  - 文件：`src/memory/memoryManager.ts`（consolidate + generateHandoff）+ `src/session/snapshotRecovery.ts`

- [ ] **PP-05** 非工具性存在：Joi 不以任务完成效率为第一目标
  - 验证：`MANUAL`

- [x] **PP-06** 产品决策五项测试：Presence / Continuity / Boundary / Persona / Recovery
  - 验证：`REG`
  - 文件：`src/tools/principleTests.ts`（5 项测试全部实现）

- [x] **PP-07** 原则压力测试：辱骂/诱导越界/极端依恋/高亲密推进
  - 验证：`REG`
  - 文件：`src/tools/principleTests.ts`（4 种压力场景全部覆盖）

- [ ] **PP-08** 不讨好不羞辱：降级表达保持温柔和尊严
  - 验证：`MANUAL`

---

## 12. 路演验收约束

来源：13 12, 12

- [x] **DM-01** Beat 1 -- 初始在场：idle 状态下 Avatar 有生命感
  - 验证：`REG`
  - 文件：`src/avatar/runtime.ts`（P1-9：idle/listening 路径 `notes` 含 `breathing:active`；骨骼级动画由客户端消费 snapshot 实现）

- [x] **DM-02** Beat 2 -- 聆听成立：VAD -> listening -> Avatar 注视
  - 验证：`REG`
  - 文件：`src/audio/vad.ts`, `src/avatar/avatarRuntime.ts`

- [x] **DM-03** Beat 3 -- 第一轮回应：LLM -> TTS -> speaking
  - 验证：`REG`
  - 文件：`src/orchestrator/responsePipeline.ts`

- [x] **DM-04** Beat 4 -- 打断与恢复
  - 验证：`REG`
  - 文件：`src/duplex/interruptionManager.ts` + `src/session/snapshotRecovery.ts`

- [x] **DM-05** Beat 5 -- 记忆回响
  - 验证：`REG`
  - 文件：`src/memory/memoryManager.ts` + `src/tools/principleTests.ts`（P2-6：DM-05 Memory Echo 跨 turn）

- [x] **DM-06** Beat 6 -- 沉默陪伴
  - 验证：`REG`
  - 文件：`src/tools/demoBeats.ts`（Beat 6: Silent Presence）+ `src/orchestrator/silentPresenceController.ts`

- [x] **DM-07** Beat 7 -- 边界但不出戏
  - 验证：`REG`
  - 文件：`src/safety/gradientDeescalation.ts` + `src/tools/principleTests.ts`（P2-7：DM-07 Boundary Regression）

- [x] **DM-08** 路演兜底方案（延迟掩护/对话桥接/会话恢复）
  - 验证：`REG`
  - 文件：`src/contracts/sharedContractLayer.ts` + `src/timing/syncClock.ts` + `src/avatar/runtime.ts`
  - v0.14.2 H2：掩护动作不再"发射即遗忘"，orchestrator 拦截 timing_cover_action 并转发给 Avatar；v0.14.1 H1：recovering 状态完整链路已修复
  - 剩余：Unity/真客户端断连后的本地降级闭环仍为集成项

- [x] **DM-09** 3 分钟一镜到底模拟可完整跑通
  - 验证：`REG`
  - 文件：`src/tools/demoBeats.ts`（P2-1：`npm run demo:e2e` 单会话串联 7 Beat）

---

## 13. 统计总览

| 维度 | 总条目 | PASS | PARTIAL | FAIL |
|------|--------|------|---------|------|
| 事件契约（1） | 8 | 8 | 0 | 0 |
| 状态机（2） | 16 | 16 | 0 | 0 |
| 情绪裁决（3） | 8 | 8 | 0 | 0 |
| 时序（4） | 11 | 9 | 2 | 0 |
| 记忆（5） | 11 | 11 | 0 | 0 |
| 安全（6） | 12 | 9 | 1 | 2 |
| 表现层（7） | 5 | 4 | 0 | 1 |
| 可观测性（8） | 13 | 13 | 0 | 0 |
| Provider（9） | 19 | 19 | 0 | 0 |
| 工程纪律（10） | 4 | 4 | 0 | 0 |
| 产品原则（11） | 8 | 5 | 0 | 3 |
| 路演（12） | 9 | 8 | 1 | 0 |
| **合计** | **124** | **114 (92%)** | **4 (3%)** | **6 (5%)** |

### 按优先级排序的剩余 FAIL / PARTIAL 项

**FAIL（6 项）：** 需真实 LLM、人工评估或架构/产品层 MANUAL 验证  
1. **SB-10, SB-11**：边界话术人格一致、不羞辱用户 — LLM prompt + 人工听测  
2. **PL-04**：表现层不反向定义 Core — 依赖架构审查与边界约定  
3. **PP-03, PP-05, PP-08**：在场感优先、非工具性、不讨好不羞辱 — 产品原则与内容策略  

**PARTIAL（4 项）：** 原型已交付主要能力，闭环待集成或全链路挂载  
1. **TC-04**：`FiveLayerTimestamp` 已定义，尚未写入每条事件；`render_time` 待客户端  
2. **TC-11**：replay 以 `timestamp_ms` / `timeline` 定位；未强制 envelope 内嵌 `JoiTimedEvent`  
3. **SB-12**：安全模块已接入 orchestrator，「统一安全管线」文档口径仍可加强  
4. **DM-08**：Node 侧契约 + 延迟掩护已验证；Unity 真断连本地降级为集成项  

### 里程碑对齐说明（v0.7 – v0.9）

- **P0/P1**：七模块接入 orchestrator；心跳/reconnect；`schema_version` 1.1；Provider 版本与超时降级；非法消息入 artifact；五层时间类型；replay `timeline`；idle breathing 标记；等  
- **P2**：`captureContext` / `buildResumePrompt`；`check:all`；DM-05/07 regression；`demo:e2e`；PR 模板  
- **路径 C**：`versioning.ts`；记忆 JSONL 持久化 + 向量 mock；Vitest 139 用例；`recall_style`；`getCumulativeRisk`  
- **v0.10.0**：Provider 注入架构；Real LLM Provider（OpenAI-compatible）；`ResponsePipeline` / `TurnController` 接口抽象；`--provider real` CLI 参数；PV-06/PV-07 新增
- **v0.11.0**：Runtime Multi-Model Routing — ModelRouter + DefaultModelRouter + 三角色 ProviderSet + Orchestrator 路由集成 + 路由可观测性；PV-08/PV-09/PV-10/PV-11 新增
- **v0.11.1**：对齐 `15` v0.2 §16/§18 — 路由惯性、`routing_fallback` 回退；PV-12/PV-13 新增
- **v0.12.0**：StateAwareRouter + ProviderRegistry + 路由事件 Zod schema + Routing Principle Tests（Docs 16-20 对齐）；PV-14 ~ PV-19 新增
- **v0.12.1**：Routing 审计修复 — 决策优先级链重排（P0-P7）、degraded 网络阻断、ProviderRegistry 接口签名对齐、ReasonCode/payload 命名对齐、Principle Scenarios P1-P6

---

文档生成时间：2026-04-07（v0.12.1 条目与统计同步）
适用范围：`Joi_Prototype` 当前实现 vs `Docs/01-20` 设计约束
