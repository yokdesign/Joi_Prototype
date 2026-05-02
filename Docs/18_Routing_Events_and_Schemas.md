# 18_Routing_Events_and_Schemas.md v0.3

## Joi Routing Events 与 Schema 规格 / Routing Events and Schemas Specification

---

## 1. 文档定位 / Document Purpose

本文档定义 Joi Phase 1 中与模型路由相关的核心事件、事件载荷结构、版本约束、回放要求与测试要求。  
它用于把 `17_ModelRouter_ProviderRegistry_Spec.md` 中的路由接口，落成**事件级契约**。

This document defines the core routing-related events, payload structures, versioning rules, replay requirements, and test requirements for Joi Phase 1.  
It translates the routing interfaces defined in `17_ModelRouter_ProviderRegistry_Spec.md` into **event-level contracts**.

---

## 2. 目标 / Goals

1. 让路由行为具备统一事件表达  
2. 让路由决策可 replay / trace / audit  
3. 让 principle tests 可以直接断言路由事件  
4. 让 fallback / inertia / provider failure 具备结构化证据  
5. 让 Mock / Real / Escalated 路由行为都可观测  

1. Give routing behavior a unified event representation  
2. Make routing decisions replayable, traceable, and auditable  
3. Allow principle tests to assert routing events directly  
4. Provide structured evidence for fallback / inertia / provider failure  
5. Make Mock / Real / Escalated routing behavior observable

---

## 3. 设计原则 / Design Principles

### 3.1 路由事件是正式证据 / Routing Events Are Formal Evidence
路由事件不是调试噪音，而是 Joi runtime 的正式证据。  
Routing events are not debug noise; they are formal runtime evidence.

### 3.2 事件必须可解释 / Events Must Be Explainable
事件不仅要说明“选了谁”，还要说明“为什么”。  
Events must say not only “what was selected,” but also “why.”

### 3.3 事件必须可回放 / Events Must Be Replayable
路由事件必须进入 replay 流。  
Routing events must enter the replay stream.

### 3.4 事件治理优于事件堆积 / Event Governance Beats Event Volume
不是所有健康探测都值得成为正式 routing 事件。  
Not all health telemetry deserves to become formal routing events.

---

## 4. 适用范围 / Scope

本文件覆盖：

- `routing.decision.made`
- `routing.inertia.applied`
- `routing.fallback`
- `routing.provider.unavailable`

可选扩展：

- `routing.provider.health.changed`
- `routing.execution.started`
- `routing.execution.failed`

This file covers:

- `routing.decision.made`
- `routing.inertia.applied`
- `routing.fallback`
- `routing.provider.unavailable`

Optional extensions:

- `routing.provider.health.changed`
- `routing.execution.started`
- `routing.execution.failed`

---

## 5. 统一事件封套 / Unified Event Envelope

```ts
type JoiRoutingEvent<TPayload> = {
  id: string;
  type: string;
  source: "routing";
  sessionId: string;
  turnId: string;
  replayId?: string;

  ts: number;
  wallTs?: number;
  sessionTs?: number;
  turnTs?: number;

  version: number;
  payload: TPayload;
};
```

### 5.1 必填字段 / Required Fields
- `id`
- `type`
- `source`
- `sessionId`
- `turnId`
- `ts`
- `version`
- `payload`

### 5.2 原则 / Principle
所有 routing events 必须与全局 Event Schema 体系保持一致，不允许发明“路由专属的另一套事件宇宙”。  
All routing events must remain aligned with the global Event Schema system; do not invent a separate routing-only event universe.

---

## 6. 公共类型 / Shared Types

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

## 7. RoutingReasonCode / 路由原因码集中定义

### 7.1 原则 / Principle
`reasonCodes` 不得使用自由字符串，必须来自集中定义。  
`reasonCodes` must not be free-form strings; they must come from a centralized definition.

### 7.2 建议枚举 / Suggested Enum

```ts
export const RoutingReasonCodes = [
  "ASYNC_MEMORY_TASK",
  "ROUTING_INERTIA_ACTIVE",
  "RISK_ESCALATION",
  "DEMO_CRITICAL_BEAT",
  "PERSONA_DRIFT_HIGH",
  "DEFAULT_PRIMARY",
  "NETWORK_DEGRADED_FORCE_PRIMARY",
  "NETWORK_UNSTABLE_FORCE_PRIMARY",
  "ESCALATION_PROVIDER_DOWN",
  "FALLBACK_PRIMARY",
  "PROVIDER_HEALTHY",
  "PROVIDER_UNAVAILABLE",
] as const;

export type RoutingReasonCode = typeof RoutingReasonCodes[number];
```

### 7.3 约束 / Constraint
新增 `reasonCode` 时，必须同步更新：

- schema
- tests
- changelog

When adding a new `reasonCode`, you must update:

- schemas
- tests
- changelog

### 7.4 原因码规范化 / ReasonCodes Normalization
`reasonCodes` 除了必须来自集中定义外，还必须满足以下约束：

- 同一事件内不得出现重复的 `reasonCode`
- `reasonCodes` 的顺序必须稳定
- 如无特殊需要，优先按“主因在前、次因在后”的顺序输出
- Principle Tests 与 Replay Diff 应基于稳定顺序做断言

**原则：**  
`reasonCodes` 不仅要“正确”，还必须“稳定”，否则会增加测试脆弱性并降低 Replay 可比性。

In addition to coming from a centralized definition, `reasonCodes` must satisfy the following:

- no duplicate `reasonCode` is allowed within the same event
- the order of `reasonCodes` must remain stable
- unless there is a special need, order them as “primary cause first, secondary cause later”
- Principle Tests and Replay Diff should assert against a stable ordering

**Principle:**  
`reasonCodes` must be not only correct, but also stable, otherwise they increase test fragility and reduce replay comparability.

---

## 8. routing.decision.made / 路由决策事件

### 8.1 定义 / Definition
表示 Router 已对当前 turn 形成**最终正式决策**。  
Represents the router having formed the **final formal decision** for the current turn.

### 8.2 触发时机 / Trigger Timing
当 `ModelRouter.decide()` 返回最终决策并准备交给 orchestrator 执行时触发。  
Triggered when `ModelRouter.decide()` returns the final decision and the orchestrator is about to execute it.

### 8.3 Payload 规格 / Payload Specification

```ts
type RoutingDecisionMadePayload = {
  decisionId: string;

  selectedRole: RoutedModelRole;
  selectedProviderId?: string;
  providerRuntimeMode?: ProviderRuntimeMode;

  reasonCodes: RoutingReasonCode[];

  usedInertia: boolean;
  fallbackApplied: boolean;

  debug?: {
    riskLevel?: number;
    riskMode?: string;
    turnType?: string;
    personaDriftRisk?: string;
    memoryUseMode?: string;
    runProfile?: string;
    networkHealth?: string;
  };
};
```

### 8.4 规则 / Rules
- 正常情况下，一个 `turnId` 只应有一个最终 `routing.decision.made`
- 候选推演不得污染正式事件流
- `decisionId` 必须在当前 turn 内唯一
- 所有后续与执行或回退相关的 routing 事件，必须能够通过 `decisionId` 追溯到原始决策事件

- under normal conditions, a `turnId` should have only one final `routing.decision.made`
- speculative candidate routing must not pollute the formal event stream
- `decisionId` must be unique within the current turn
- all subsequent execution-related or fallback-related routing events must be traceable back to the original decision event via `decisionId`

---

## 9. routing.inertia.applied / 路由惯性事件

```ts
type RoutingInertiaAppliedPayload = {
  roleHeld: RoutedModelRole;
  selectedProviderId?: string;
  turnsRemainingBefore: number;
  turnsRemainingAfter: number;
  reasonCodes: RoutingReasonCode[];
};
```

触发时机：  
当前 turn 因 inertia 继续沿用既有 role 时触发。  
Triggered when the current turn continues using the existing role due to inertia.

---

## 10. routing.fallback / 路由回退事件

```ts
type RoutingFallbackPayload = {
  originDecisionId: string;

  originalRole: RoutedModelRole;
  originalProviderId?: string;

  fallbackRole: RoutedModelRole;
  fallbackProviderId?: string;

  reasonCodes: RoutingReasonCode[];
  dueTo: "provider_down" | "provider_degraded" | "timeout" | "manual_override";
};
```

触发时机：  
原定 role / provider 不可用，系统显式回退到另一 role / provider 时。  
Triggered when the originally intended role/provider is unavailable and the system explicitly falls back.

### 10.1 说明 / Explanation
`originDecisionId` 用于把 fallback 事件与原始 `routing.decision.made` 绑定，确保 Replay、Failure Audit 与 Principle Tests 可以完整还原“先决策、后回退”的因果链。  
`originDecisionId` binds the fallback event to the original `routing.decision.made`, ensuring that Replay, Failure Audit, and Principle Tests can reconstruct the full causal chain of “decision first, fallback later.”

---

## 11. routing.provider.unavailable / Provider 不可用事件

```ts
type RoutingProviderUnavailablePayload = {
  providerId: string;
  role: RoutedModelRole;
  previousHealth?: ProviderHealthState;
  currentHealth: ProviderHealthState;
  reason: "health_check_failed" | "hard_failure" | "timeout" | "manual_disable";
};
```

### 11.1 触发规则 / Trigger Rule
该事件只应在 provider 首次进入 `down` 或从其它状态跃迁为 `down` 时触发。  
This event should fire only when a provider first enters `down` or transitions into `down`.

### 11.2 语义边界 / Semantic Boundary
`routing.provider.unavailable` 是 **routing evidence event**，用于说明某个 provider 已经影响或即将影响正式路由决策。  
它不是高频健康探测日志的直接镜像。

换言之：

- 高频 heartbeat / poll 不应直接生成该事件
- 只有当 provider 进入 `down`，并且该状态对 routing 产生实际影响时，才应生成该事件

`routing.provider.unavailable` is a **routing evidence event**, used to indicate that a provider has already affected, or is about to affect, a formal routing decision.  
It is not a direct mirror of high-frequency health telemetry.

In other words:

- high-frequency heartbeat/poll results must not generate this event directly
- this event should be emitted only when a provider enters `down` and that state materially affects routing

---

## 12. 可选扩展：routing.provider.health.changed / Optional Extension

```ts
type RoutingProviderHealthChangedPayload = {
  providerId: string;
  role: RoutedModelRole;
  previousHealth?: ProviderHealthState;
  currentHealth: ProviderHealthState;
  sourceOfChange: "health_check" | "call_result" | "manual_override";
};
```

### 12.1 去重 / Deduplication
只有 `currentHealth !== previousHealth` 时才允许发出该事件。  
Emit this event only when `currentHealth !== previousHealth`.

### 12.2 Telemetry 分层 / Telemetry Separation
高频 health telemetry 不应默认进入主 routing replay 流。  
High-frequency health telemetry should not enter the main routing replay stream by default.

### 12.3 回放策略 / Replay Policy
`routing.provider.health.changed` 默认属于 **telemetry stream**，不属于核心 routing evidence stream。  
除非某次健康状态变化直接影响了正式 routing decision，否则它不应默认进入主 Replay 证据链。

`routing.provider.health.changed` belongs to the **telemetry stream** by default, not the core routing evidence stream.  
Unless a particular health transition directly affects a formal routing decision, it should not enter the main replay evidence chain by default.

---

## 13. 决策事件与执行事件分层 / Decision Events vs Execution Events

### 13.1 问题 / Problem
`routing.decision.made` 表示系统已经完成“选谁来处理这一轮”的决策，  
但它并不等同于：

- provider 已成功开始执行
- provider 已成功返回内容
- fallback 已经处理完成

`routing.decision.made` means the system has completed the decision of “who should handle this turn,”  
but it does **not** imply that:

- the provider has successfully started execution
- the provider has successfully returned content
- fallback handling has completed

### 13.2 分层原则 / Layering Principle
Routing event semantics must be divided into at least two layers:

- **Decision Layer**: what the system decided to do
- **Execution Layer**: what actually happened when the provider path was executed

路由事件语义至少应分为两层：

- **决策层**：系统打算怎么做
- **执行层**：provider 真正执行时发生了什么

### 13.3 Phase 1 保留位 / Phase 1 Reserved Events

```ts
type RoutingExecutionStartedPayload = {
  originDecisionId: string;
  role: RoutedModelRole;
  providerId?: string;
};

type RoutingExecutionFailedPayload = {
  originDecisionId: string;
  role: RoutedModelRole;
  providerId?: string;
  reason: "timeout" | "transport_error" | "provider_error" | "cancelled";
};
```

对应事件名：

- `routing.execution.started`
- `routing.execution.failed`

### 13.4 Phase 1 要求 / Phase 1 Requirement
即使 Phase 1 暂不完整实现 execution 事件，也必须：

- 在 schema 设计层保留其位置
- 在 replay / audit 语义上承认其必要性
- 不把 `routing.decision.made` 误当成“执行已成功完成”的证据

Even if Phase 1 does not fully implement execution events, it must still:

- reserve their place at the schema design level
- acknowledge their necessity in replay/audit semantics
- avoid treating `routing.decision.made` as evidence that execution already succeeded

### 13.5 原则 / Principle
**Decision evidence and execution evidence must never be conflated.**  
**决策证据与执行证据绝不能混为一谈。**

---

## 14. Zod Schema 建议 / Suggested Zod Schemas

```ts
import { z } from "zod";

const RoutingReasonCodeSchema = z.enum([
  "ASYNC_MEMORY_TASK",
  "ROUTING_INERTIA_ACTIVE",
  "RISK_ESCALATION",
  "DEMO_CRITICAL_BEAT",
  "PERSONA_DRIFT_HIGH",
  "DEFAULT_PRIMARY",
  "NETWORK_DEGRADED_FORCE_PRIMARY",
  "NETWORK_UNSTABLE_FORCE_PRIMARY",
  "ESCALATION_PROVIDER_DOWN",
  "FALLBACK_PRIMARY",
  "PROVIDER_HEALTHY",
  "PROVIDER_UNAVAILABLE",
]);

const JoiRoutingEventBase = z.object({
  id: z.string(),
  type: z.string(),
  source: z.literal("routing"),
  sessionId: z.string(),
  turnId: z.string(),
  replayId: z.string().optional(),
  ts: z.number(),
  wallTs: z.number().optional(),
  sessionTs: z.number().optional(),
  turnTs: z.number().optional(),
  version: z.number(),
});
```

### 14.1 原则 / Principle
所有 routing events 都必须在进入总线前通过 runtime schema 校验。  
All routing events must pass runtime schema validation before entering the bus.

---

## 15. Replay 与 Trace 要求 / Replay and Trace Requirements

### 15.1 必须进入 Replay 的事件 / Must Enter Replay
- `routing.decision.made`
- `routing.inertia.applied`
- `routing.fallback`
- `routing.provider.unavailable`

### 15.2 映射要求 / Mapping Requirement
每个 routing event 必须可通过：
- `sessionId`
- `turnId`
- `replayId`

映射回：
- principle test scenario
- routing regression case
- failure sample

### 15.3 禁止 Console-Only / No Console-Only Logging
routing 事件不能只存在于 console log 中。  
Routing events must not exist only in console logs.

---

## 16. Principle Tests 如何断言这些事件 / How Principle Tests Assert These Events

### 16.1 断言重点 / Assertion Focus
- 不只断言最终 role
- 还必须断言 `reasonCodes`
- 必须断言 fallback / inertia / unavailable 是否显式产出
- 若存在 fallback / execution 事件，必须校验其 `originDecisionId` 能追溯到原始 `decisionId`

- assert not only the final role
- also assert `reasonCodes`
- assert that fallback / inertia / unavailable are emitted explicitly
- if fallback or execution events exist, assert that their `originDecisionId` traces back to the original `decisionId`

### 16.2 示例 / Examples

```ts
assertRoutingDecision(events, {
  selectedRole: "escalation_dialogue",
  includesReasonCode: "RISK_ESCALATION",
});

assertRoutingFallback(events, {
  originalRole: "escalation_dialogue",
  fallbackRole: "primary_dialogue",
});
```

---

## 17. Debug 字段与 Profile / Debug Fields and Profiles

### 17.1 developer
- 可输出完整 debug 字段

### 17.2 product
- 仅保留必要 debug 字段
- 线上主事件流避免无节制膨胀

### 17.3 原则 / Principle
debug 细节应受 profile 控制，而不是默认无限制展开。  
Debug detail should be controlled by profile, not expanded without limit by default.

---

## 18. Phase 1 最小交付 / Phase 1 Minimum Deliverable

Phase 1 至少应落地：

- `routing.decision.made`
- `routing.inertia.applied`
- `routing.fallback`
- `routing.provider.unavailable`
- `RoutingReasonCode` 集中定义
- 对应 Zod schema
- 对应 principle tests 断言
- replay 接入
- health 事件去重 / 防抖规则
- decision / execution 分层说明
- `decisionId / originDecisionId` 因果链
- `reasonCodes` 去重与稳定顺序
- health telemetry 与 evidence event 分层

Phase 1 minimum deliverables include:

- `routing.decision.made`
- `routing.inertia.applied`
- `routing.fallback`
- `routing.provider.unavailable`
- centralized `RoutingReasonCode`
- corresponding Zod schemas
- corresponding principle-test assertions
- replay integration
- deduplication / debounce rules for health-related events
- decision / execution layering semantics
- causal linkage via `decisionId / originDecisionId`
- deduplicated and stable `reasonCodes`
- separation between health telemetry and evidence events

---

## 19. 非目标 / Non-Goals

Phase 1 不追求：

- 复杂 ML-based route scoring events
- provider cost bidding events
- multi-provider ensemble voting events
- self-learning routing feedback loops

---

## 20. 最终约束 / Final Constraint

如果一个路由系统虽然“能选模型”，但没有：

- 统一事件封套
- 集中治理的 `reasonCodes`
- 事件去重 / 防抖
- decision / execution 分层意识
- replay / principle tests 证据链

那么它仍不符合 Joi Phase 1 的 routing 事件工程标准。
