# 17_ModelRouter_ProviderRegistry_Spec.md v0.3

## Joi ModelRouter + ProviderRegistry 规格文档 / ModelRouter + ProviderRegistry Specification

---

## 1. 文档定位 / Document Purpose

本文档在 `15_Runtime_Multi_Model_Routing.md` 与 `16_StateAwareRouter_Design.md` 的基础上，定义 Joi Phase 1 中：

- `ModelRouter`
- `ProviderRegistry`
- `RoutingDecision`
- provider health / fallback / selection
- 与其它核心模块的调用边界
- Mock / Real / Escalated 共存策略

This document builds on `15_Runtime_Multi_Model_Routing.md` and `16_StateAwareRouter_Design.md`, and defines for Joi Phase 1:

- `ModelRouter`
- `ProviderRegistry`
- `RoutingDecision`
- provider health / fallback / selection
- call boundaries with other core modules
- the coexistence strategy for Mock / Real / Escalated providers

---

## 2. 目标 / Goals

1. 让 `StateAwareRouter` 可直接实现  
2. 让 provider 抽象具备一致接口  
3. 让 Mock / Real / Escalated 三类 provider 共存  
4. 让 routing 决策具备可测试、可记录、可回放特性  
5. 避免路由逻辑散落在 orchestrator 或 provider 内部

1. Make `StateAwareRouter` directly implementable  
2. Give providers a consistent abstraction  
3. Allow Mock / Real / Escalated providers to coexist  
4. Make routing decisions testable, loggable, and replayable  
5. Prevent routing logic from being scattered across the orchestrator or provider internals

---

## 3. 核心原则 / Core Principles

### 3.1 Router 决策，Registry 管理 / Router Decides, Registry Manages
- `ModelRouter` 负责“怎么选”
- `ProviderRegistry` 负责“有什么可选”

### 3.2 Router 不越权 / Router Must Not Overreach
- Router 不负责 prompt 组装
- Router 不直接查询 MemoryManager / EmotionAuthority
- Router 不直接调用 provider 执行

### 3.3 Provider 只是执行单元 / Providers Are Execution Units
- provider 不决定自己的 role
- provider 不决定路由
- provider 不决定 fallback
- provider 不直接修改状态机或 memory

### 3.4 Mock 是一等公民 / Mock Is First-Class
Mock provider 不只是测试临时脚手架，而是 routing regression 与 principle tests 的确定性基线。  
Mock providers are not temporary scaffolding; they are the deterministic baseline for routing regression and principle tests.

---

## 4. 模块总览 / Module Overview

```text
Orchestrator
   ↓
RoutingContextAssembler
   ↓
ModelRouter
   ↓
ProviderRegistry
   ↓
Resolved Provider
   ↓
Provider.streamReply / completeSummary
```

### 4.1 Orchestrator
负责：
- 启动 turn
- 协调 input / output 生命周期
- 调用 router 获取 routing decision
- 消费 provider 输出

### 4.2 RoutingContextAssembler
负责：
- 汇总 risk / turnType / runProfile / latency / memoryUseMode / networkHealth
- 生成统一 `RoutingContext`

### 4.3 ModelRouter
负责：
- 根据 `RoutingContext` 生成 `RoutingDecision`
- 应用优先级
- 应用 inertia
- 请求 provider 级 fallback

### 4.4 ProviderRegistry
负责：
- 注册 provider
- 管理 provider health
- 暴露可用 provider
- 执行健康状态冷却与去抖

---

## 5. 核心类型 / Core Types

```ts
type RoutedModelRole =
  | "primary_dialogue"
  | "escalation_dialogue"
  | "memory_utility"
  | "evaluation";

type ProviderRuntimeMode =
  | "mock"
  | "real"
  | "escalated";

type ProviderHealthState =
  | "healthy"
  | "degraded"
  | "down";
```

---

## 6. RoutingContext 规格 / RoutingContext Specification

```ts
type RoutingContext = {
  sessionId: string;
  turnId: string;

  runProfile: "demo" | "product" | "developer";

  riskLevel: 0 | 1 | 2 | 3;
  riskMode: "observe" | "soften" | "bound" | "step_back";

  turnType:
    | "everyday"
    | "affective_ack"
    | "critical_boundary"
    | "delicate_repair"
    | "memory_summary"
    | "handoff"
    | "demo_critical"
    | "fallback_recovery";

  personaDriftRisk: "low" | "medium" | "high";
  memoryUseMode: "normal" | "cautious" | "firewalled";

  latencyBudgetRemainingMs: number;
  networkHealth: "healthy" | "degraded" | "unstable";

  routingInertiaState?: {
    currentRole: RoutedModelRole;
    turnsRemaining: number;
  };
};
```

### 6.1 必填原则 / Required Field Principle
`RoutingContext` 中的字段必须来自上游明确模块，而不是由 router 自己猜测。  
Fields in `RoutingContext` must be explicitly supplied by upstream modules; the router must not infer them on its own.

### 6.2 networkHealth 必须被消费 / networkHealth Must Be Consumed
`networkHealth` 不只是为了“字段完整”，必须进入路由决策链。  
`networkHealth` is not merely for completeness; it must actively participate in routing decisions.

---

## 7. RoutingDecision 规格 / RoutingDecision Specification

```ts
type RoutingDecision = {
  role: RoutedModelRole;
  selectedProviderId?: string;

  reasonCodes: string[];

  usedInertia: boolean;
  fallbackApplied: boolean;

  providerRuntimeMode?: ProviderRuntimeMode;

  debug?: {
    riskLevel?: number;
    riskMode?: string;
    turnType?: string;
    personaDriftRisk?: string;
    networkHealth?: string;
  };
};
```

### 7.1 reasonCodes 要求 / reasonCodes Requirement
必须使用机器可读、可断言的常量，不允许自由文本。  
Use machine-readable, assertable constants only; no free-form text.

---

## 8. ModelProvider 接口规范 / ModelProvider Interface Specification

```ts
interface ModelProvider {
  readonly providerId: string;
  readonly role: RoutedModelRole;
  readonly runtimeMode: ProviderRuntimeMode;

  streamReply(
    context: DialogContext,
    signal?: AbortSignal
  ): AsyncGenerator<string, void, unknown>;

  completeSummary?(
    context: SummaryContext
  ): Promise<string>;

  rewriteBoundary?(
    context: BoundaryRewriteContext
  ): Promise<string>;

  healthCheck?(): Promise<boolean>;
}
```

### 8.1 Phase 1 克制原则 / Phase 1 Restraint
`rewriteBoundary` 可以保留在接口中，但 **不作为 Phase 1 主链路必需能力**。  
`rewriteBoundary` may remain in the interface, but **must not be treated as a required Phase 1 main-path capability**.

优先策略：
- 被选中为 `escalation_dialogue` 后，默认直接走 `streamReply`
- 不额外引入专门 rewrite pipeline

Preferred strategy:
- once `escalation_dialogue` is selected, use `streamReply` by default
- do not introduce a dedicated rewrite pipeline in Phase 1

---

## 9. ProviderRegistry 规格 / ProviderRegistry Specification

```ts
interface ProviderRegistry {
  register(provider: ModelProvider): void;

  getProvidersByRole(role: RoutedModelRole): ModelProvider[];

  getProviderById(providerId: string): ModelProvider | undefined;

  getHealth(role?: RoutedModelRole): Record<string, ProviderHealthState>;

  resolveHealthyProvider(role: RoutedModelRole): ModelProvider | undefined;

  reportProviderFailure(providerId: string, reason: string): void;
  reportProviderRecovery(providerId: string): void;
}
```

### 9.1 行为要求 / Behavioral Requirements
- 同一 role 下支持多个 provider
- 可按 id 定位 provider
- 可按 role 获取 provider 列表
- `down` provider 绝不允许被正常解析为 selected provider

### 9.2 Health Cooldown / 健康状态冷却
Registry 必须内建简单的健康状态治理，而不是纯赋值。

最小要求：
- provider 被判定为 `down` 后，进入 cooldown 窗口
- cooldown 窗口内不应因瞬时抖动频繁来回切换 health 状态
- `healthy -> degraded -> down` 应支持渐进退化
- `down -> healthy` 不应直接瞬时恢复，可先回到 `degraded`

Minimum requirements:
- after a provider is marked `down`, it enters a cooldown window
- within that window, health must not flap due to transient jitter
- `healthy -> degraded -> down` should support gradual degradation
- `down -> healthy` should not instantly recover; it may return to `degraded` first

### 9.3 Health Transition Parameters / 健康状态跃迁参数
为避免每个实现者各写一套策略，ProviderRegistry 至少应具备以下最小可配置参数：

- `cooldownMs`
- `failuresToDegraded`
- `failuresToDown`
- `successesToRecover`

To avoid each implementer inventing a different health policy, ProviderRegistry should expose at least the following minimal configuration:

- `cooldownMs`
- `failuresToDegraded`
- `failuresToDown`
- `successesToRecover`

### 9.4 并发约束 / Concurrency Constraint
provider health 更新不得被并发请求乱序覆写。  
Provider health updates must not be overwritten out of order by concurrent requests.

### 9.5 多 Provider 选择顺序 / Multi-Provider Selection Order
当同一 role 下存在多个 `healthy` provider 时，Registry 或 Router 必须采用稳定的选择顺序。  
When multiple `healthy` providers exist under the same role, Registry or Router must apply a stable selection order.

最小允许策略：
- 固定优先级列表
- profile 驱动优先级
- 显式配置顺序

Minimum acceptable strategies:
- fixed priority list
- profile-driven priority
- explicit configured ordering

**原则：**  
多 provider 并存不应导致 replay 结果随机化。  
Multi-provider coexistence must not randomize replay results.

---

## 10. ModelRouter 规格 / ModelRouter Specification

```ts
interface ModelRouter {
  decide(ctx: RoutingContext): RoutingDecision;
}
```

### 10.1 责任边界 / Responsibility Boundary
`ModelRouter`:
- 只产出决策
- 不直接调用 provider
- 不组装 prompt
- 不修改状态机
- 不写 memory
- 不驱动 Avatar

The `ModelRouter`:
- produces decisions only
- does not call providers directly
- does not assemble prompts
- does not mutate the state machine
- does not write memory
- does not drive the Avatar

---

## 11. StateAwareRouter 推荐行为 / Recommended StateAwareRouter Behavior

### 11.1 决策优先级 / Decision Priority

**Priority 0 — Weak-Network Guard / 弱网保护**
- `networkHealth = unstable`：强制偏向低延迟稳定路径
- `networkHealth = degraded`：限制高延迟 escalation provider

**Priority 1 — Async Memory Tasks / 异步记忆任务**
- `memory_summary`
- `handoff`

**Priority 2 — Routing Inertia / 路由惯性**

**Priority 3 — Risk Escalation / 风险升级**
- `riskLevel >= 2`
- `riskMode in ["bound", "step_back"]`

**Priority 4 — Demo Critical Beat / 路演关键桥段**

**Priority 5 — Persona Drift Risk / 人格漂移风险**

**Priority 6 — Default Primary / 默认主模型**

### 11.2 绝对优先级说明 / Absolute Priority Rule
`memory_summary / handoff` 必须拥有绝对优先级。  
`memory_summary / handoff` must have absolute priority.

即使同时出现高风险状态，也不应把后台异步摘要任务升级到昂贵的 `escalation_dialogue`。  
Even under simultaneous high-risk signals, background async summarization tasks must not be upgraded to expensive `escalation_dialogue`.

### 11.3 弱网保护作用边界 / Weak-Network Guard Scope
弱网保护作用于**新 turn 的路由决策**。  
The weak-network guard applies to **routing decisions for new turns**.

它不应在同一 turn 执行中途无痕改写已经发出的正式 decision；  
中途失败应通过 execution failure / fallback 语义处理，而不是回写污染原始决策。

It must not silently rewrite an already-emitted formal decision in the middle of the same turn’s execution;  
mid-turn failures must be handled via execution failure / fallback semantics rather than by mutating the original decision.

### 11.4 参考伪代码 / Reference Pseudocode

```ts
class StateAwareRouter implements ModelRouter {
  constructor(private registry: ProviderRegistry) {}

  decide(ctx: RoutingContext): RoutingDecision {
    if (ctx.networkHealth === "unstable") {
      return this.resolve("primary_dialogue", ["NETWORK_UNSTABLE_FORCE_PRIMARY"], ctx);
    }

    if (ctx.turnType === "memory_summary" || ctx.turnType === "handoff") {
      return this.resolve("memory_utility", ["ASYNC_MEMORY_TASK"], ctx);
    }

    if (this.shouldHoldInertia(ctx)) {
      return this.resolve(
        ctx.routingInertiaState!.currentRole,
        ["ROUTING_INERTIA_ACTIVE"],
        ctx,
        true
      );
    }

    if (ctx.networkHealth === "degraded") {
      return this.resolve("primary_dialogue", ["NETWORK_DEGRADED_FORCE_PRIMARY"], ctx);
    }

    if (ctx.riskLevel >= 2 || ctx.riskMode === "bound" || ctx.riskMode === "step_back") {
      return this.resolve("escalation_dialogue", ["RISK_ESCALATION"], ctx);
    }

    if (
      ctx.runProfile === "demo" &&
      (ctx.turnType === "demo_critical" || ctx.turnType === "critical_boundary")
    ) {
      return this.resolve("escalation_dialogue", ["DEMO_CRITICAL_BEAT"], ctx);
    }

    if (ctx.personaDriftRisk === "high") {
      return this.resolve("escalation_dialogue", ["PERSONA_DRIFT_HIGH"], ctx);
    }

    return this.resolve("primary_dialogue", ["DEFAULT_PRIMARY"], ctx);
  }
}
```

---

## 12. Mock / Real / Escalated 共存策略 / Mock / Real / Escalated Coexistence

### 12.1 正式能力，不是临时脚手架 / Formal Capability, Not Temporary Scaffolding
三种 provider 模式必须在同一 runtime 中共存，并由 router 决定实际选用谁。  
All three provider modes must coexist in the same runtime, with the router selecting among them.

### 12.2 CI Baseline / CI 基线
在 CI/CD 中，所有 routing principle tests 的确定性基线必须是 Mock 模式。  
In CI/CD, the deterministic baseline for routing principle tests must be Mock mode.

### 12.3 原则 / Principle
Mock provider 是用来验证 routing logic 与 principle tests 的，不应因为真实 provider 接入后就被边缘化。  
Mock providers validate routing logic and principle tests, and must not be marginalized once real providers are integrated.

---

## 13. Fallback 规格 / Fallback Specification

### 13.1 基本规则 / Basic Rule
- `escalation_dialogue` provider down → fallback `primary_dialogue`
- `down` provider 不允许被继续选中
- fallback 不允许静默发生

### 13.2 必须留下证据 / Evidence Is Mandatory
fallback 必须伴随：
- `reasonCodes`
- routing event
- trace / replay evidence

Fallback must be accompanied by:
- `reasonCodes`
- a routing event
- trace / replay evidence

---

## 14. 最小实现建议 / Minimum Implementation Recommendation

Phase 1 最少实现：

- `RoutingContext`
- `RoutingDecision`
- `ModelProvider`
- `ProviderRegistry`
- `StateAwareRouter`
- provider health cooldown
- weak-network routing guard
- Mock / Real / Escalated coexistence
- fallback evidence chain

---

## 15. 与测试系统的关系 / Relationship to the Test System

### 15.1 Principle Tests
必须覆盖：
- 高风险升级
- memory task 绝对优先级
- 弱网强制 primary
- inertia
- fallback
- Mock baseline

### 15.2 Regression
新增 provider / health 逻辑 / fallback 逻辑后，不得破坏：
- 默认主模型路径
- reasonCodes
- routing events
- replay completeness

---

## 16. Phase 1 最小完成定义 / Phase 1 Minimum Done Definition

以下条件同时满足时，17 才可视为进入冻结候选状态：

- [ ] `networkHealth` 已真实进入 Router 决策链
- [ ] `memory_summary / handoff` 绝对优先级已验证
- [ ] Mock 已作为 CI / principle tests 基线
- [ ] provider health cooldown / debounce 已实现
- [ ] 多 provider 选择顺序稳定且可 replay
- [ ] `rewriteBoundary` 未被提前拉入 Phase 1 主链路
- [ ] fallback 证据链完整

17 reaches freeze-candidate status only when all of the following are true:

- [ ] `networkHealth` is actively consumed by router decisions
- [ ] absolute priority of `memory_summary / handoff` is verified
- [ ] Mock is the CI / principle-test baseline
- [ ] provider health cooldown / debounce is implemented
- [ ] multi-provider selection order is stable and replayable
- [ ] `rewriteBoundary` has not been prematurely promoted into the Phase 1 main path
- [ ] fallback evidence chain is complete

---

## 17. 非目标 / Non-Goals

Phase 1 不追求：

- 自动 provider 竞价
- self-learning routing
- 复杂 ML routing scorer
- rewrite pipeline 主链路化
- per-turn ensemble voting

---

## 18. 最终约束 / Final Constraint

如果一个实现虽然“已经能切模型”，但：

- Router 越权组装上下文
- `networkHealth` 没有实际进入决策链
- `memory_summary` 不能保持绝对优先级
- Mock 模式无法作为 CI 基线
- Provider health 缺乏 cooldown / debounce
- 多 provider 选择顺序不稳定
- fallback 不完整或不留证据

那么它就不符合 Joi Phase 1 的 `ModelRouter + ProviderRegistry` 工程标准。
