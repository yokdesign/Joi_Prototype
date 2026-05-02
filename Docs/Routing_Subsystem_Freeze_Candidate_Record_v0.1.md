# Routing Subsystem Freeze Candidate Record v0.1

---

## 1. Document Status

| 字段 | 值 |
|------|-----|
| Status | **Freeze Candidate** |
| Scope | Routing Subsystem（StateAwareRouter / ProviderRegistry / Routing Events / Routing Tests） |
| Applicable Docs | `16_StateAwareRouter_Design_v0.2` · `17_ModelRouter_ProviderRegistry_Spec_v0.3` · `18_Routing_Events_and_Schemas_v0.3` · `19_Routing_Principle_Tests_Spec_v0.3` · `20_Routing_Implementation_Checklist_v0.3` |
| Applicable Version | `v0.12.1` |
| Review Date | 2026-04-07 |
| Reviewer | Routing Subsystem Code Auditor（基于 Docs 16–20 的逐条代码级审计） |
| Decision Summary | 10 项复查中 8 PASS / 2 PARTIAL。2 项 PARTIAL 均属 Phase 1 bounded limitations（无真实网络探测器、无真实 ProviderRegistry 实例化），路由核心逻辑无偏航。可作为 Freeze Candidate 进入后续集成阶段。 |

---

## 2. Executive Summary

Routing 子系统已完成两轮正式审计（初审 + 复查），覆盖结构审查、优先级链偏航检查、接口契约检查、事件 schema 合规检查与测试完整性检查。

初审发现 5 项 HARD FAIL、7 项 SOFT FAIL、5 项 ADVISORY，已在 v0.12.1 中全部修复。复查确认：

- 决策优先级链 P0→P7 严格按 §16 §9 排列
- `degraded` / `unstable` 双级弱网保护已生效
- `ProviderRegistry` 接口签名（`getHealth(role?)` / `reportProviderFailure(id, reason)`）已对齐 §17 §9
- 4 个路由事件 payload 字段名、枚举约束、`reasonCodes` 必填均已对齐 §18
- 14 个 ReasonCode 与规范语义一一对应
- Layer 1–4 共 80 个 routing tests 全部通过，含 Principle Scenarios P1–P6
- 全量回归：TypeScript 0 errors · Vitest 219/219 · Regression 8/8 · Principles v2 17/17

当前版本可作为 Freeze Candidate，进入后续集成阶段。

---

## 3. What Is Considered Stable

以下能力经审计确认已稳定，后续开发不应重新打开其核心设计：

| # | 能力 | 验证方式 | 状态 |
|---|------|----------|------|
| 1 | StateAwareRouter 决策优先级链（P0 弱网 → P1 async → P2 惯性 → P3 risk → P4 demo → P5 drift → P6 fallback_recovery → P7 default） | 代码审查 + Layer 1 tests (30 cases) | ✅ Stable |
| 2 | 弱网保护双级门控（`unstable` 强制 primary / `degraded` 阻断 escalation） | 代码审查 + 6 个弱网测试 | ✅ Stable |
| 3 | Async utility 绝对优先（`memory_summary` / `handoff` → `memory_utility`，仅 `unstable` 可覆盖） | Layer 1 tests | ✅ Stable |
| 4 | Routing inertia（锁定 + 智能释放 + degraded 覆盖 + `removeSession` 清理） | Layer 1 inertia tests (4 cases) | ✅ Stable |
| 5 | `ProviderRegistry` 接口与健康状态机（healthy → degraded → down → cooldown → retry） | Layer 2 tests (18 cases) | ✅ Stable |
| 6 | `getHealth(role?)` 返回 `Record<string, ProviderHealthState>` + `getHealthById` 便捷方法 | 接口审查 + tests | ✅ Stable |
| 7 | `reportProviderFailure(id, reason)` 含 `ProviderFailureReason` 审计链 | 接口审查 + tests | ✅ Stable |
| 8 | `HealthChangeCallback` 在状态跃迁时自动触发（S6 修复） | Layer 2 callback tests (3 cases) | ✅ Stable |
| 9 | 4 个路由事件 Zod schema（`routing.decision.made` / `routing.inertia.applied` / `routing.fallback` / `routing.provider.unavailable`） | Layer 3 tests (13 cases) | ✅ Stable |
| 10 | 事件因果链（`decisionId` / `originDecisionId`）+ 去重 | Layer 3 dedup tests | ✅ Stable |
| 11 | `routing.fallback` 的 `dueTo` 枚举化 + `reasonCodes` 必填 | Schema 审查 + tests | ✅ Stable |
| 12 | Principle Scenarios P1–P6（Boundary Before Failure / Cost Discipline / Persona Rescue / Inertia Preserves Experience / Explicit Fallback / Single Final Decision） | Layer 4 tests (6 cases) | ✅ Stable |
| 13 | 每 turn 单一最终 RoutingDecision（原子性） | Layer 3 + Layer 4 tests | ✅ Stable |
| 14 | Mock 作为确定性基线（`DefaultModelRouter` 保留为 `@deprecated` legacy） | 代码审查 | ✅ Stable |

---

## 4. Accepted Phase 1 Limitations

### PARTIAL-1: `buildRoutingContext` 中三个字段使用默认值

| 字段 | 当前值 | 应来源 |
|------|--------|--------|
| `networkHealth` | `{ level: "healthy", rttMs: 50, packetLossPercent: 0 }` | NetworkProbe（Phase 2） |
| `memoryUseMode` | `"normal"` | MemoryManager / EmotionAuthority（Phase 2） |
| `latencyBudgetRemainingMs` | `800` | SyncClock（Phase 2） |

**为什么 Phase 1 可以接受：**
- 路由决策链已完整实现对这三个字段的消费逻辑（弱网门控、memory 模式感知、延迟预算）
- 默认值语义正确：`"healthy"` 不会触发弱网保护，`"normal"` 不会触发 memory 限制，`800ms` 是标准预算
- 测试层通过 `RoutingContextBuilder` 可注入任意值，已验证所有分支
- 这是上游模块缺失，不是路由逻辑偏航

**Phase 2 补全路径：**
- `networkHealth` ← `NetworkProbe.getHealth()` 或 WebSocket RTT 采样
- `memoryUseMode` ← `MemoryManager.getUseMode(sessionId)`
- `latencyBudgetRemainingMs` ← `SyncClock.getRemainingBudget(turnId)`

### PARTIAL-2: `ProviderRegistry` → `emitProviderUnavailable` 链路未在 Orchestrator 激活

| 组件 | 状态 |
|------|------|
| `ProviderRegistry` 接口 | ✅ 完整（`register` / `getHealth` / `resolveHealthyProvider` / `reportProviderFailure`） |
| `HealthChangeCallback` 机制 | ✅ 完整（构造参数注入，状态跃迁自动触发） |
| `RoutingEventEmitter.emitProviderUnavailable` | ✅ 完整（Zod 校验 + 结构化发射） |
| Orchestrator 实例化 | ❌ 未连接（`new StateAwareRouter()` 无 registry 参数） |

**为什么 Phase 1 可以接受：**
- Phase 1 使用 Mock provider，不存在真实 provider 健康状态变化
- 机制完整意味着 Phase 2 只需在构造函数传入 registry 实例即可激活，无需修改路由核心
- `StateAwareRouter` 已支持 `registry: ProviderRegistry | null`，null 时优雅降级

**Phase 2 补全路径：**
- 在 `DuplexOrchestrator` 构造函数中实例化 `DefaultProviderRegistry`
- 注册真实 provider（LLM / TTS / ASR）
- 将 `HealthChangeCallback` 连接到 `RoutingEventEmitter.emitProviderUnavailable`
- 将 registry 传入 `new StateAwareRouter(registry)`

---

## 5. Phase 2 Planned Follow-ups

| # | 项目 | 触发条件 | 预估影响范围 |
|---|------|----------|-------------|
| 1 | 注入真实 `NetworkProbe` → `buildRoutingContext.networkHealth` | 引入 WebSocket RTT 采样或外部网络探测 | `duplexOrchestrator.ts` 1 处 |
| 2 | 注入真实 `MemoryManager.getUseMode()` → `buildRoutingContext.memoryUseMode` | MemoryManager 暴露 useMode API | `duplexOrchestrator.ts` 1 处 |
| 3 | 注入真实 `SyncClock.getRemainingBudget()` → `buildRoutingContext.latencyBudgetRemainingMs` | SyncClock 暴露 budget API | `duplexOrchestrator.ts` 1 处 |
| 4 | 在 Orchestrator 中实例化 `DefaultProviderRegistry` 并注册真实 provider | 引入 Real LLM provider 管理 | `duplexOrchestrator.ts` 构造函数 |
| 5 | 连接 `HealthChangeCallback` → `RoutingEventEmitter.emitProviderUnavailable` | 同上 | `duplexOrchestrator.ts` 构造函数 |
| 6 | 评估是否需要独立 routing event envelope（当前复用通用 `EventEnvelope`） | 如需独立 replay / audit pipeline | `routingEventEmitter.ts` + `types.ts` |
| 7 | `evaluation` 角色的实际路由路径（当前类型已定义，无触发条件） | 引入 evaluation LLM | `stateAwareRouter.ts` `pickFromP3` |

---

## 6. Freeze Boundaries

以下边界在冻结期间不允许被破坏。任何变更必须经过正式审计复查。

| # | 边界 | 理由 |
|---|------|------|
| 1 | **Router must not overreach** — `StateAwareRouter` 只做路由决策，不执行 LLM 调用、不管理 provider 生命周期、不修改 session 状态 | §16 §5 职责边界 |
| 2 | **Provider must not become fat** — `ProviderRegistry` 只管注册、健康、解析，不做路由决策、不做 LLM 调用 | §17 §3 职责边界 |
| 3 | **networkHealth must remain in decision chain** — 弱网保护（P0）不可被移除或降级 | §16 §11 安全约束 |
| 4 | **Async utility tasks must keep absolute priority** — `memory_summary` / `handoff` 仅被 `unstable` 网络覆盖，不被 risk / inertia 覆盖 | §16 §9 P1 |
| 5 | **No silent fallback** — 任何 provider 回退必须产生 `routing.fallback` 事件，含 `originDecisionId` + `dueTo` 枚举 + `reasonCodes` | §18 §10 |
| 6 | **No multiple final decisions for same turnId** — 每 turn 只产生一个最终 `RoutingDecision`，由 `decisionId` UUID 保证唯一性 | §16 §14 原子性 |
| 7 | **reasonCodes must remain centrally governed** — 所有 reason code 在 `routingTypes.ts` 的 `RoutingReasonCode` 联合类型中集中定义，不允许在消费侧自由添加 | §18 §7 |
| 8 | **Mock baseline must remain deterministic** — `DefaultModelRouter`（`@deprecated`）保留为测试基线，其行为不可被修改 | §16 §12 |
| 9 | **Inertia before risk** — 惯性判断（P2）必须在 risk escalation（P3）之前，不可调换 | §16 §9 / §17 §11.4 |
| 10 | **Event schemas must pass Zod validation** — 所有路由事件在发射前必须通过 `routingEventSchemas.ts` 校验 | §18 §5 |

---

## 7. Recommended Immediate Actions

| # | 行动 | 优先级 |
|---|------|--------|
| 1 | 在 `duplexOrchestrator.ts` 的 `buildRoutingContext` 中为 `networkHealth` / `memoryUseMode` / `latencyBudgetRemainingMs` 添加 `// TODO(Phase-2):` 注释，标注预期注入来源 | 高 |
| 2 | 在 `duplexOrchestrator.ts` 构造函数中为 `new StateAwareRouter()` 添加 `// TODO(Phase-2): pass DefaultProviderRegistry instance` 注释 | 高 |
| 3 | 将本文档与 Docs 16–20 一同归档，作为 routing 子系统的冻结基线 | 中 |
| 4 | 继续后续集成开发，不重新打开 routing 核心设计 | 中 |

---

## 8. Final Decision

当前 routing 子系统（v0.12.1）经两轮正式审计（初审 5H/7S/5A → 全部修复 → 复查 8 PASS / 2 PARTIAL），核心逻辑无偏航，接口契约已对齐，事件 schema 已合规，测试覆盖完整（80 routing tests + 6 Principle Scenarios）。

2 项 PARTIAL 均为 Phase 1 上游模块缺失导致的默认值使用，路由决策链本身已完整实现对应消费逻辑，Phase 2 补全仅需在 Orchestrator 注入点传入真实实例。

**当前 routing 子系统可视为 Freeze Candidate with Documented Phase-1 Limits。**

---

文档版本：v0.1  
生成时间：2026-04-07  
适用范围：`src/routing/*` · `tests/routing/*` · `src/orchestrator/duplexOrchestrator.ts`（路由相关部分）
