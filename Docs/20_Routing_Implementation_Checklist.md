# 20_Routing_Implementation_Checklist.md v0.3

## Joi Routing 实现检查清单 / Routing Implementation Checklist

---

## 1. 文档定位 / Document Purpose

本文档把以下文档中的 routing 设计约束，压缩成可直接执行的工程检查清单：

- `15_Runtime_Multi_Model_Routing.md`
- `16_StateAwareRouter_Design.md`
- `17_ModelRouter_ProviderRegistry_Spec.md`
- `18_Routing_Events_and_Schemas.md`
- `19_Routing_Principle_Tests_Spec.md`

This document compresses the routing design constraints from:

- `15_Runtime_Multi_Model_Routing.md`
- `16_StateAwareRouter_Design.md`
- `17_ModelRouter_ProviderRegistry_Spec.md`
- `18_Routing_Events_and_Schemas.md`
- `19_Routing_Principle_Tests_Spec.md`

into a directly executable engineering checklist.

---

## 2. 使用方式 / How to Use

本清单可用于：

- Cursor / Opus 编码前约束输入
- implementation stage gate
- PR review
- regression review
- principle-test readiness review

This checklist may be used for:

- pre-coding constraints for Cursor / Opus
- implementation stage gates
- PR review
- regression review
- principle-test readiness review

---

## 3. Phase 1 核心目标 / Phase 1 Core Goal

Routing 实现的目标不是“能切模型”，而是：

- 在正确时机升级
- 在不该升级时保持克制与成本纪律
- 在高风险时优先边界与人格稳定
- 在 provider 失败时优雅回退
- 在 replay / tests / logs 中保持完整证据链

The goal of routing implementation is not merely “being able to switch models,” but to:

- escalate at the right moment
- remain restrained and cost-disciplined when escalation is unnecessary
- prioritize boundaries and persona stability under risk
- fall back gracefully when providers fail
- preserve a complete evidence chain through replay, tests, and logs

---

## 4. RoutingContext Checklist / RoutingContext 检查

### 4.1 输入字段完整性 / Input Completeness
- [ ] `sessionId` 已提供
- [ ] `turnId` 已提供
- [ ] `runProfile` 已提供
- [ ] `riskLevel` 已提供
- [ ] `riskMode` 已提供
- [ ] `turnType` 已提供
- [ ] `personaDriftRisk` 已提供
- [ ] `memoryUseMode` 已提供
- [ ] `latencyBudgetRemainingMs` 已提供
- [ ] `networkHealth` 已提供

### 4.2 输入来源正确性 / Input Source Integrity
- [ ] `riskLevel / riskMode` 来自 EmotionAuthority / Safety，而不是 router 自己猜
- [ ] `turnType` 来自上游 turn classifier / orchestrator
- [ ] `latencyBudgetRemainingMs` 来自 SyncClock
- [ ] `memoryUseMode` 来自 EmotionAuthority / Memory policy
- [ ] `routingInertiaState` 来自 router 的内部持久状态

### 4.3 实际消费检查 / Active Consumption
- [ ] `networkHealth` 不只是存在于 context 中，而是真正进入路由决策链
- [ ] 当 `networkHealth = degraded` 时，会限制 escalation path
- [ ] 当 `networkHealth = unstable` 时，会强制更稳定的 primary / mock 路径

### 4.4 原则 / Principle
- [ ] Router 不得自行猜字段
- [ ] 缺失关键字段时 fail loud
- [ ] 仅“字段齐全”不算完成，必须验证这些字段被实际消费

---

## 5. ModelProvider Checklist / Provider 接口检查

### 5.1 基础契约 / Base Contract
- [ ] 每个 provider 声明 `providerId`
- [ ] 每个 provider 声明 `role`
- [ ] 每个 provider 声明 `runtimeMode`

### 5.2 行为契约 / Behavior Contract
- [ ] provider 只执行，不选路由
- [ ] provider 不直接修改状态机
- [ ] provider 不直接写 memory
- [ ] provider 不直接决定 fallback

### 5.3 方法约束 / Method Constraints
- [ ] dialogue provider 实现 `streamReply`
- [ ] memory utility provider 实现 `completeSummary`
- [ ] `healthCheck()` 幂等
- [ ] `AbortSignal` 支持已就绪（如有流式）

### 5.4 Phase 1 克制 / Phase 1 Restraint
- [ ] `rewriteBoundary` 不作为 Phase 1 主链路必需项
- [ ] escalation provider 默认仍以 `streamReply` 为主路径
- [ ] 不提前引入 rewrite pipeline 主链路化

---

## 6. ProviderRegistry Checklist / Registry 检查

### 6.1 注册能力 / Registration
- [ ] 支持同一 role 注册多个 provider
- [ ] 可通过 `providerId` 获取 provider
- [ ] 可按 `role` 获取 provider 列表

### 6.2 健康状态 / Health State
- [ ] 支持 `healthy / degraded / down`
- [ ] 可查询全局 provider health
- [ ] `down` provider 不得被选中

### 6.3 冷却与防抖 / Cooldown and Debounce
- [ ] provider down 后存在 cooldown / debounce 机制
- [ ] 重复失败不会导致 health 状态抖动风暴
- [ ] `healthy -> degraded -> down` 支持渐进退化
- [ ] `down -> healthy` 不应瞬时恢复，可先回到 `degraded`

### 6.4 并发一致性 / Concurrency Integrity
- [ ] provider health 更新不会被多请求乱序覆写
- [ ] 并发失败不会产生互相冲突的最终 health 状态

### 6.5 Telemetry 与 Evidence 分层 / Telemetry vs Evidence Separation
- [ ] 高频 health telemetry 不直接当作 routing evidence event
- [ ] 只有状态跃迁且影响正式路由时，才进入核心 routing event 流

---

## 7. ModelRouter Checklist / Router 检查

### 7.1 职责边界 / Responsibility Boundaries
- [ ] Router 只输出 `RoutingDecision`
- [ ] Router 不直接调用 provider
- [ ] Router 不组装 prompt
- [ ] Router 不直接修改状态机
- [ ] Router 不写 memory
- [ ] Router 不驱动 Avatar

### 7.2 优先级 / Priority
- [ ] `memory_summary / handoff` 拥有绝对最高优先级
- [ ] `riskLevel >= 2` 或高风险模式时可升级
- [ ] `demo_critical` 在 demo profile 下可升级
- [ ] `personaDriftRisk = high` 时可升级
- [ ] everyday / low-risk 默认走 `primary_dialogue`

### 7.3 弱网保护 / Weak-Network Guard
- [ ] `networkHealth = degraded` 时优先 primary
- [ ] `networkHealth = unstable` 时强制更稳定路径
- [ ] 弱网保护优先级明确，不由实现者自行猜测

### 7.4 原子性 / Atomicity
- [ ] 同一 `turnId` 下，最终 `routing.decision.made` 至多一条
- [ ] 路由决策与事件触发在实现上被视为一个原子窗口
- [ ] replay 中不会出现同一 `turnId` 的冲突最终决策
- [ ] 候选路由推演不得泄漏为正式 `routing.decision.made`

---

## 8. Routing Inertia Checklist / 路由惯性检查

- [ ] 已实现 `RoutingInertiaState`
- [ ] escalation 后可保持 1–2 个 turn
- [ ] 风险回落后可释放 inertia
- [ ] `demo` 与 `product` 的 inertia 策略可区分
- [ ] inertia 激活时必须产出 `routing.inertia.applied`

---

## 9. Prompt Context Ownership Checklist / Prompt 上下文组装检查

- [ ] Prompt Context 由 `MemoryManager` / `ContextAssembler` 统一组装
- [ ] 主模型与升级模型使用同一套 context assembly 逻辑
- [ ] Router 只消费 `memoryUseMode` 等摘要信号，不直接拼 prompt
- [ ] 不存在“主模型看到 A、升级模型看到 B”的隐式上下文漂移

---

## 10. Fallback Checklist / 回退机制检查

### 10.1 必须支持 / Must Support
- [ ] escalation provider down → fallback primary
- [ ] fallback 后产出 `routing.fallback`
- [ ] provider unavailable 时产出 `routing.provider.unavailable`

### 10.2 禁止行为 / Prohibited Behavior
- [ ] 不允许 silent fallback
- [ ] 不允许 `down` provider 继续被选中
- [ ] 不允许 fallback 后无 trace / replay 证据

### 10.3 体验约束 / Experience Constraints
- [ ] fallback 后边界模式与语气不明显崩塌
- [ ] 必要时同步切换更保守的 `boundaryMode`

### 10.4 决策与执行分层 / Decision vs Execution Layering
- [ ] provider 执行失败不得回写污染原始 `routing.decision.made`
- [ ] fallback 事件必须通过 `originDecisionId` 追溯到原始 decision
- [ ] 不把 decision event 误当成 execution success evidence

---

## 11. Routing Events Checklist / 路由事件检查

### 11.1 必备事件 / Required Events
- [ ] `routing.decision.made`
- [ ] `routing.inertia.applied`
- [ ] `routing.fallback`
- [ ] `routing.provider.unavailable`

### 11.2 Schema 契约 / Schema Contract
- [ ] 所有 routing events 使用统一 event envelope
- [ ] 所有 routing events 带 `version`
- [ ] 所有 routing events 在入总线前通过 runtime schema validation
- [ ] `reasonCodes` 来自集中定义，而不是自由字符串
- [ ] `reasonCodes` 已去重且顺序稳定
- [ ] `sessionId / turnId` 存在
- [ ] `decisionId / originDecisionId` 因果链完整

### 11.3 去重与防抖 / Deduplication and Debounce
- [ ] health 事件只有在状态跃迁时才发
- [ ] 高频 health telemetry 不默认进入主 replay 流
- [ ] provider unavailable 只在首次进入 `down` 时发

### 11.4 Replay 能力 / Replay Capability
- [ ] routing events 已进入 replay
- [ ] replay 可映射到 principle scenario
- [ ] fallback 证据链完整

---

## 12. Runtime Profiles Checklist / 运行时配置档检查

### `demo`
- [ ] 允许更积极升级
- [ ] 允许更强 inertia
- [ ] 关键 beat 可直接升级
- [ ] provider 预热策略存在

### `product`
- [ ] 默认成本优先
- [ ] 默认主模型优先
- [ ] 升级占比受控
- [ ] fallback 优先稳定

### `developer`
- [ ] 可强制指定 provider / role
- [ ] 可开启 debug 字段
- [ ] 可输出完整 routing trace

---

## 13. Principle Tests Checklist / 原则测试检查

### 13.1 Mock Baseline
- [ ] 在完全断网环境下，仅依赖 Mock Provider，routing 核心链路仍可运行
- [ ] Mock 模式可完成 principle tests baseline
- [ ] Mock 是 CI 的强制基线，而不是可选项

### 13.2 Router Logic
- [ ] risk escalation 场景通过
- [ ] memory utility routing 场景通过
- [ ] default primary routing 场景通过
- [ ] weak-network routing 场景通过
- [ ] demo critical routing 场景通过
- [ ] persona drift routing 场景通过

### 13.3 Inertia
- [ ] inertia 场景通过
- [ ] inertia event 断言通过

### 13.4 Fallback
- [ ] escalation provider down → fallback primary 场景通过
- [ ] `fallbackApplied = true`
- [ ] `routing.fallback` 事件断言通过

### 13.5 Replay
- [ ] routing replay integrity 通过
- [ ] replayRef / eventRange 可用于 Weekly Log / Failure Sample

### 13.6 Cost Discipline
- [ ] everyday turns 不误升 escalation
- [ ] `memory_summary / handoff` 不误用昂贵 dialogue provider
- [ ] demo / product profile 的 routing 行为可区分

---

## 14. Regression Checklist / 回归测试检查

- [ ] 新增 provider 不破坏已有 role 选择逻辑
- [ ] 新增 fallback 逻辑不破坏 routing events
- [ ] 新增 debug 字段不破坏 schema compatibility
- [ ] Mock 模式仍稳定运行
- [ ] Real / Escalated 模式切换不破坏原则测试框架

---

## 15. Cost Discipline Checklist / 成本纪律检查

- [ ] escalation rate 已可观测
- [ ] cost per session 已可统计
- [ ] async memory tasks 默认不占用高价模型
- [ ] demo / product 的成本行为已区分

---

## 16. Observability Checklist / 可观测性检查

- [ ] 每次 routing decision 可追踪
- [ ] provider health 变化可追踪
- [ ] fallback 可追踪
- [ ] inertia 可追踪
- [ ] principle test 失败可映射到 routing event 证据
- [ ] decision / execution 分层意识已存在，不混淆“计划”与“执行”

---

## 17. PR Review 快速版 / PR Review Quick Version

1. 有没有绕过 `ModelRouter` 直接选 provider？
2. 有没有把路由逻辑写回 orchestrator？
3. 有没有让 provider 自己决定 role？
4. 有没有使用未登记的自由 `reasonCode`？
5. 有没有新增不可 replay 的 routing 行为？
6. 有没有 silent fallback？
7. 有没有让 `down` provider 仍可被选中？
8. 有没有让主 / 升级模型的 prompt context 组装分叉？
9. 有没有让 `networkHealth` 只存在于字段而不参与决策？
10. 有没有新增无法被 principle tests 断言的行为？

---

## 18. PR Template / Cursor Prompt 落地动作

### 18.1 PR Template 要求 / PR Template Requirement
所有 routing 相关 PR 应附带：

- 变更影响的 checklist 条目
- 新增 / 修改的 reason codes
- 新增 / 修改的 routing events
- 是否影响 replay / principle tests / mock baseline

### 18.2 Cursor / Opus Prompt Requirement
所有 AI 编码提示中，routing 相关任务应包含：

- 不得绕过 `ModelRouter`
- 不得新增自由 `reasonCode`
- 不得引入 silent fallback
- 必须维持 replay / tests / mock baseline 完整性

---

## 19. Phase 1 最小完成定义 / Phase 1 Minimum Done Definition

只有当以下条件全部满足时，Routing 才算达到 Phase 1 最小完成：

- [ ] `RoutingContext` 完整且被实际消费
- [ ] `ModelProvider` / `ProviderRegistry` / `StateAwareRouter` 已实现
- [ ] provider health cooldown / debounce 已实现
- [ ] 路由事件已 schema 化
- [ ] replay 已接入
- [ ] principle tests 已覆盖核心 routing 场景
- [ ] fallback 已验证
- [ ] inertia 已验证
- [ ] Mock / Real / Escalated coexistence 已验证
- [ ] cost discipline 已可观测
- [ ] 同 `turnId` 的决策与事件原子性已验证

---

## 20. 非目标 / Non-Goals

Phase 1 Routing 实现不要求：

- 自动 provider 竞价
- self-learning routing
- 复杂 ML scorer
- 每 turn 多模型并发投票
- latency × quality × cost 全自动最优化

---

## 21. 最终约束 / Final Constraint

如果一个实现虽然“已经能切模型”，但仍存在以下任一问题：

- 路由不可解释
- provider 不可替换
- fallback 不完整
- inertia 不存在
- routing events 不可 replay
- principle tests 无法覆盖
- 成本不可观测
- Mock 基线不稳定
- `networkHealth` 没有被实际消费

那么它仍不符合 Joi Phase 1 的 routing 工程标准。
