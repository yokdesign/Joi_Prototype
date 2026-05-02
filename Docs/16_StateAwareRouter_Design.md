# 16_StateAwareRouter_Design.md v0.2

## Joi StateAwareRouter 设计文档 / StateAwareRouter Design Document

---

## 1. 文档定位 / Document Purpose

本文档定义 Joi Phase 1 中 **StateAwareRouter（状态感知路由器）** 的设计目标、职责边界、输入输出契约与核心决策原则。  
它位于多模型路由总原则与后续工程规格之间，承担“把路由理念转成可实现设计骨架”的作用。

This document defines the design goals, responsibility boundaries, input/output contracts, and core decision principles of the **StateAwareRouter** in Joi Phase 1.  
It sits between high-level multi-model routing principles and the downstream engineering specifications, translating routing philosophy into an implementable design skeleton.

---

## 2. 核心定义 / Core Definition

StateAwareRouter 是 Joi 运行时中的一个独立模块。  
它根据当前 turn 的**状态信息**、**风险信息**、**关系信息**、**运行时信息**来决定：

- 这一轮应走哪个模型角色
- 是否需要升级到更高质量模型
- 是否应保持当前模型不切换
- 如果升级路径失败，如何优雅回退

StateAwareRouter is an independent runtime module inside Joi.  
It decides, based on the current turn’s **state**, **risk**, **relational**, and **runtime** signals:

- which model role should handle the turn
- whether the turn should escalate to a higher-quality model
- whether the current route should remain sticky
- how to fall back gracefully if the escalation path fails

---

## 3. 为什么 Joi 需要 StateAwareRouter / Why Joi Needs a StateAwareRouter

### 3.1 Joi 不是按“题目难度”路由 / Joi Does Not Route by Prompt Difficulty Alone
通用路由框架往往根据 prompt 的复杂度来选择模型。  
但 Joi 的核心问题不是“这句话难不难”，而是：

- 当前是不是高风险状态
- 当前是不是边界表达时刻
- 当前是不是人格漂移风险
- 当前记忆是否需要防火墙模式
- 当前是不是 demo 关键桥段
- 当前时序预算与网络条件还允不允许升级

Generic routing frameworks often select models based on prompt complexity.  
But Joi’s core question is not “How difficult is this prompt?”, but rather:

- is the system currently in a high-risk state?
- is this a boundary-expression moment?
- is there persona drift risk?
- should memory be firewalled?
- is this a demo-critical beat?
- do latency and network conditions still allow escalation?

### 3.2 陪伴型 AI 的路由必须有状态意识 / Companion AI Routing Must Be State-Aware
陪伴型 AI 的路由不仅取决于用户说了什么，还取决于系统此刻“处于什么关系与运行时状态”。  
For a companion AI, routing depends not only on what the user says, but also on the relationship state and runtime state of the system at that moment.

---

## 4. 核心原则 / Core Principles

### 4.1 先门控，再升级 / Gate First, Then Escalate
不要让主模型先试错，再回头修补。  
Do not let the primary model fail first and then patch afterward.

### 4.2 路由服务于陪伴体验 / Routing Serves Companion Experience
升级不是为了“更强推理”本身，而是为了保护：

- 边界质量
- 人格连续性
- 情绪一致性
- 用户主观体验

Escalation is not for “stronger reasoning” by itself; it is for protecting:

- boundary quality
- persona continuity
- affect consistency
- user experience

### 4.3 异步任务优先低成本分流 / Async Utility Tasks Must Prefer Low-Cost Routing
`memory_summary`、`handoff` 之类后台异步任务必须优先路由到 utility path。  
Background async tasks such as `memory_summary` and `handoff` must prefer the utility path.

### 4.4 Router 不越权 / Router Must Not Overreach
Router 只决定“发给谁”，不决定“上下文长什么样”。  
The router decides only “who receives the turn,” not “what the final prompt context looks like.”

### 4.5 Mock 是架构基线 / Mock Is an Architectural Baseline
Mock provider 不只是测试便利，而是 principle tests 与 CI 的确定性基线。  
Mock providers are not just a testing convenience; they are the deterministic baseline for principle tests and CI.

---

## 5. 系统中的位置 / Position in the System

```text
Layer 0 Local Pre-check
        ↓
Emotion Authority / Safety / Memory signals
        ↓
RoutingContext Assembler
        ↓
StateAwareRouter
        ↓
Provider Registry
        ↓
Selected Provider
```

### 5.1 与 Orchestrator 的关系 / Relationship to the Orchestrator
Orchestrator 负责“这一轮开始了”。  
StateAwareRouter 负责“这一轮交给谁”。

### 5.2 与 Context Assembler 的关系 / Relationship to the Context Assembler
Context Assembler 负责组装 `RoutingContext`。  
StateAwareRouter 只消费已经组装好的上下文，不主动发起额外查询。

### 5.3 与 Provider Registry 的关系 / Relationship to the Provider Registry
Router 决定角色与策略，Registry 提供可用 provider 的 inventory 与 health 状态。  
The router decides the role and strategy; the registry provides available providers and their health states.

---

## 6. 输入契约 / Input Contract

StateAwareRouter 的输入应统一为 `RoutingContext`。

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

### 6.1 字段来源 / Field Sources
这些字段必须来自上游明确模块，而不是由 router 自己猜。  
These fields must come from explicit upstream modules, not be guessed by the router.

### 6.2 `networkHealth` 必须实际消费 / `networkHealth` Must Be Actively Consumed
`networkHealth` 不能只是“定义在接口里”，而必须进入真正的决策链。  
`networkHealth` must not merely exist in the interface; it must participate in actual routing decisions.

---

## 7. 输出契约 / Output Contract

```ts
type RoutedModelRole =
  | "primary_dialogue"
  | "escalation_dialogue"
  | "memory_utility"
  | "evaluation";

type RoutingDecision = {
  role: RoutedModelRole;
  selectedProviderId?: string;
  reasonCodes: string[];
  usedInertia: boolean;
  fallbackApplied: boolean;
};
```

### 7.1 输出不是最终执行结果 / Output Is Not Execution Success
`RoutingDecision` 表示“系统决定怎么做”，并不等于 provider 已成功执行。  
`RoutingDecision` means “what the system decided to do,” and does not mean the provider has already executed successfully.

### 7.2 路由输出天然应适配证据链 / Router Output Must Fit the Evidence Chain
StateAwareRouter 的输出必须天然适配：

- routing events
- replay
- principle tests
- failure audit

The router output must naturally fit:

- routing events
- replay
- principle tests
- failure audit

---

## 8. Layer 0 门控思维 / Layer 0 Gating Mindset

### 8.1 核心思想 / Core Idea
Joi 不需要复杂的 MoE 编排，但可以借鉴“门控网络”的轻量思想。  
Joi does not need complex MoE orchestration, but it can borrow the lightweight idea of a gating network.

### 8.2 Layer 0 可做的事 / What Layer 0 Can Do
Layer 0 的本地快速路径可以在极低延迟下给出：

- 初步风险判断
- 边界敏感 turn 判断
- dependency-sensitive cue 判断
- 是否需要 firewalled memory mode
- 是否应优先 fallback

### 8.3 原则 / Principle
**先门控，再升级；不要让主模型先试错，再回头修补。**  
**Gate first, then escalate; do not let the primary model fail first and then patch afterward.**

---

## 9. 路由优先级 / Routing Priority

建议 Phase 1 使用显式优先级，而不是复杂打分系统。  
Phase 1 should use explicit priority ordering rather than a complex scoring engine.

### Priority 0 — Weak-Network Guard / 弱网保护
- `networkHealth = unstable`：强制走更稳定、更低延迟路径
- `networkHealth = degraded`：默认限制高延迟 escalation 路径

### Priority 1 — Async Utility Tasks / 异步工具任务
- `memory_summary`
- `handoff`

### Priority 2 — Routing Inertia / 路由惯性

### Priority 3 — Risk Escalation / 风险升级
- `riskLevel >= 2`
- `riskMode = bound / step_back`

### Priority 4 — Demo Critical Beat / 路演关键桥段

### Priority 5 — Persona Drift Risk / 人格漂移风险

### Priority 6 — Default Primary / 默认主模型

### 9.1 异步任务的绝对优先级 / Absolute Priority of Async Tasks
`memory_summary / handoff` 必须拥有绝对优先级。  
`memory_summary / handoff` must have absolute priority.

即使同时出现高风险状态，也不应把后台异步摘要任务升级到昂贵的 dialogue path。  
Even if high-risk signals coexist, background async summarization must not be upgraded to an expensive dialogue path.

---

## 10. Routing Inertia / 路由惯性

### 10.1 定义 / Definition
Routing Inertia 表示：  
当某一轮已经升级到更高质量模型后，不应在下一轮立刻无条件切回主模型。

Routing Inertia means that once a turn has escalated to a higher-quality model, the next turn should not immediately switch back without conditions.

### 10.2 作用 / Purpose
它用于防止：

- 语气突变
- 延迟突变
- 人格断裂
- 用户感觉“像换了一个人”

It prevents:

- tone jumps
- latency jumps
- persona discontinuity
- the user feeling “like it became someone else”

### 10.3 最小保持规则 / Minimum Hold Rule
Phase 1 建议：
- 升级后保持 1–2 个 turn
- `demo` 模式可更强，`product` 模式可更保守

### 10.4 惯性释放边界 / Inertia Release Boundary
为避免 inertia 过度延长，应设定最小释放规则。  
To avoid inertia lasting too long, a minimum release rule should be defined.

建议规则：
- 当连续 2 个 turn 满足：
  - `riskMode = observe`
  - 且 `riskLevel = 0`
- 默认清空 `routingInertiaState`

Suggested rule:
- when 2 consecutive turns satisfy:
  - `riskMode = observe`
  - and `riskLevel = 0`
- clear `routingInertiaState` by default

---

## 11. 弱网保护 / Weak-Network Guard

### 11.1 核心地位 / Core Status
弱网保护必须是 Priority 0，而不是可有可无的补充判断。  
Weak-network protection must be Priority 0, not an optional secondary check.

### 11.2 作用范围 / Scope
弱网保护作用于**新 turn 的路由决策**。  
Weak-network protection applies to **routing decisions for new turns**.

### 11.3 不得污染已发出的正式决策 / Must Not Corrupt an Already Emitted Formal Decision
一旦当前 turn 的正式 decision 已经发出，就不应在执行中途无痕改写它。  
Once a formal decision for the current turn has been emitted, it must not be silently rewritten mid-execution.

执行中途失败应通过：

- execution failure semantics
- fallback semantics

来处理，而不是回写污染原始 decision。

Mid-execution failure must be handled through:

- execution failure semantics
- fallback semantics

rather than by mutating the original decision.

---

## 12. Mock / Real / Escalated 运行模式 / Mock / Real / Escalated Runtime Modes

### 12.1 Mock
用于：
- deterministic principle tests
- CI baseline
- routing regression
- replay consistency

### 12.2 Real
用于：
- 主模型真实体验验证
- continuity baseline
- product-like validation

### 12.3 Escalated
用于：
- 高风险边界
- delicate repair
- demo critical beat
- persona rescue

### 12.4 共存原则 / Coexistence Principle
三种模式必须可在同一 runtime 中共存，并由 StateAwareRouter 决定实际选用谁。  
All three modes must coexist in the same runtime, and StateAwareRouter must decide which one to use.

---

## 13. 事件意识 / Event Awareness

### 13.1 StateAwareRouter 输出不是“纯内部值” / Router Output Is Not Just an Internal Value
StateAwareRouter 的输出最终会进入：

- `routing.decision.made`
- `routing.inertia.applied`
- `routing.fallback`
- `routing.provider.unavailable`

所以在设计层就必须承认：  
Router output will eventually enter:

- `routing.decision.made`
- `routing.inertia.applied`
- `routing.fallback`
- `routing.provider.unavailable`

Therefore the design must already acknowledge:

- reasonCodes 必须可解释
- routing decision 必须可回放
- fallback 必须可追因

### 13.2 因果链意识 / Causal-Chain Awareness
后续路由事件应当能够把：

- 原始 decision
- fallback
- execution failure

串成完整因果链。  
Downstream routing events should be able to chain together:

- the original decision
- fallback
- execution failure

into a full causal trace.

---

## 14. 原子性原则 / Atomicity Principle

### 14.1 单 turn 单最终决策 / Single Final Decision per Turn
对于同一个 `turnId`，StateAwareRouter 不应产生多个相互冲突的最终决策。  
For the same `turnId`, StateAwareRouter must not produce multiple conflicting final decisions.

### 14.2 候选推演不得泄漏 / Speculative Candidates Must Not Leak
中间的候选推演、重算或临时分支，不应泄漏为正式 routing evidence。  
Intermediate candidate routing, recalculations, or temporary branches must not leak into formal routing evidence.

### 14.3 工程意义 / Engineering Meaning
这条原则后续会在：

- routing events
- principle tests
- implementation checklist

中进一步落成硬约束。  
This principle will later be hardened in:

- routing events
- principle tests
- implementation checklists

---

## 15. `rewriteBoundary` 的 Phase 1 定位 / Phase 1 Position of `rewriteBoundary`

### 15.1 保留但降权 / Retained but De-emphasized
`rewriteBoundary` 可以作为 future extension 保留，但不应被视为 Phase 1 的主链路能力。  
`rewriteBoundary` may remain as a future extension, but it must not be treated as a Phase 1 main-path capability.

### 15.2 Phase 1 的重点 / Phase 1 Priority
Phase 1 更重要的是把以下能力做稳：

- `streamReply`
- provider fallback
- routing evidence chain
- weak-network behavior
- principle-test determinism

---

## 16. 与后续规格群的关系 / Relationship to the Downstream Spec Set

本文件是设计草案层；后续规格群负责把这里的原则硬化为工程约束：

- `17`：Router + Registry 接口与健康状态治理
- `18`：Routing events / schemas / evidence chain
- `19`：Routing principle tests
- `20`：Routing implementation checklist

This document operates at the design-draft layer; the downstream spec set hardens these principles into engineering constraints:

- `17`: router + registry interfaces and health-state governance
- `18`: routing events / schemas / evidence chain
- `19`: routing principle tests
- `20`: routing implementation checklist

---

## 17. Phase 1 最小完成定义 / Phase 1 Minimum Done Definition

只有当以下条件满足时，16 才可视为进入冻结候选状态：

- [ ] `networkHealth` 已升级为 Priority 0 弱网保护
- [ ] `memory_summary / handoff` 的绝对优先级已明确
- [ ] inertia 的释放边界已写清
- [ ] Mock 已被定义为 CI / principle tests 基线
- [ ] 路由事件的 formal evidence chain 意识已写入
- [ ] 单 `turnId` 单最终决策的原子性原则已写入
- [ ] `rewriteBoundary` 已明确降权为非主链路 future extension

16 reaches freeze-candidate status only when:

- [ ] `networkHealth` is upgraded to a Priority 0 weak-network guard
- [ ] the absolute priority of `memory_summary / handoff` is made explicit
- [ ] the inertia release boundary is clearly defined
- [ ] Mock is defined as the CI / principle-test baseline
- [ ] formal routing evidence-chain awareness is written in
- [ ] the atomicity principle of one final decision per `turnId` is written in
- [ ] `rewriteBoundary` is explicitly downgraded to a non-main-path future extension

---

## 18. 非目标 / Non-Goals

Phase 1 不追求：

- 复杂 ML scoring router
- self-learning router
- 多 provider 实时竞价
- rewrite pipeline 主链路化
- 每 turn 多模型并发投票

Phase 1 does not aim for:

- a complex ML scoring router
- a self-learning router
- real-time bidding across multiple providers
- promoting the rewrite pipeline into the main path
- per-turn multi-model parallel voting

---

## 19. 最终约束 / Final Constraint

如果一个 StateAwareRouter 设计虽然“看起来很聪明”，但：

- 仍按 prompt 难度而不是状态 / 风险 / 关系来路由
- 没有把弱网条件放在优先级最前
- 没有异步任务的绝对优先级
- 没有 inertia 释放边界
- 把 Mock 当作可有可无
- 没有 formal routing evidence chain 意识
- 允许同一 `turnId` 产生多个冲突最终决策

那么它就不符合 Joi Phase 1 的 StateAwareRouter 设计标准。
