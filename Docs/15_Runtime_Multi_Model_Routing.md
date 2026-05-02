# 15_Runtime_Multi_Model_Routing.md v0.2

## Joi Runtime 多模型路由方案 / Multi-Model Runtime Routing Plan

---

## 1. 文档定位 / Document Purpose

本文档定义 Joi Phase 1 的**运行时多模型路由架构**。  
它回答的问题不是“哪一个模型最强”，而是：

- 哪一类能力应该由哪一类模型负责  
- 什么场景下应升级到更强模型  
- 如何在**延迟、成本、稳定性、人格一致性**之间取得平衡  
- 为什么 **Cursor/Opus** 适合作为开发模型，而**不应直接等同于 Joi 运行时主模型**

This document defines the **runtime multi-model routing architecture** for Joi Phase 1.  
It answers not “which model is strongest,” but:

- which class of capability should be handled by which class of model
- when the system should escalate to a stronger model
- how to balance **latency, cost, stability, and persona consistency**
- why **Cursor/Opus** is suitable as a development model but should **not** be treated as Joi’s default runtime model

---

## 2. 核心结论 / Core Conclusion

### 2.1 Joi 不应采用单模型全包 / Joi Should Not Use a Single General Model for Everything

Joi 不应把以下能力全部交给同一模型：

- 实时陪伴对话  
- 高风险边界表达  
- 记忆固化与摘要  
- 周报/日志归纳  
- 语音识别与语音合成

Joi should not hand all of the following to one single model:

- real-time companion dialogue
- high-risk boundary expression
- memory consolidation and summarization
- weekly/log summarization
- speech recognition and speech synthesis

### 2.2 Cursor / Opus 的定位 / Role of Cursor / Opus

Cursor 中调用的 Opus 更适合：

- 代码生成
- 架构设计
- 文档收敛
- checklist 生成
- 测试设计
- gap analysis

而不应默认作为 Joi 运行时的主对话模型。  
它属于**研发模型（development model）**，不是默认的**产品运行时模型（runtime model）**。

Opus inside Cursor is better suited for:

- code generation
- architecture design
- document convergence
- checklist generation
- test design
- gap analysis

It should not be assumed to be Joi’s default runtime dialogue model.  
It is a **development model**, not the default **product runtime model**.

---

## 3. 设计原则 / Design Principles

### 3.1 Capability-Task Separation / 能力与任务分离

不同任务的最优模型并不相同。  
The optimal model is not the same for every task.

### 3.2 Presence First / 在场感优先

陪伴系统首先优化“她在这里”，而不是“她推理得最复杂”。  
A companion system optimizes first for “she is here,” not for maximum reasoning depth.

### 3.3 Fast by Default, Strong by Exception / 默认快，例外时强

绝大多数 turn 走快速低成本路径；只有少数高价值/高风险 turn 升级。  
Most turns should take the fast low-cost path; only a minority of high-value/high-risk turns should escalate.

### 3.4 Local Before Remote / 本地优先于远端

凡是可以本地、规则化、无 token 完成的能力，不应浪费到大模型上。  
Any capability that can be done locally, rule-based, and with zero-token cost should not be pushed to an LLM.

### 3.5 Runtime Profiles Must Shape Routing / 运行时配置档必须影响路由

`demo / product / developer` 三种 profile 应显式影响模型路由策略。  
The `demo / product / developer` profiles must explicitly shape routing behavior.

---

## 4. Joi 运行时模型分层 / Joi Runtime Model Layers

### Layer 0 — Local Zero-Token Layer / 本地零 Token 层

不使用 LLM，优先本地完成。  
No LLM usage; local-first.

负责：

- VAD
- interruption candidate / commit
- timing budget & fallback
- idle / silent presence trigger
- safety pre-check
- local degradation

### Layer 1 — Primary Realtime Dialogue Model / 主实时对话模型

用于绝大多数日常 turn。  
Used for the majority of everyday turns.

要求：

- 低延迟
- 流式输出稳定
- 成本可控
- 易于 persona prompt 对齐

### Layer 2 — Quality Escalation Model / 高质量升级模型

只在少数高价值场景介入。  
Only used in a minority of high-value scenarios.

负责：

- 高风险边界表达
- 复杂情绪回应
- 关键 Demo 台词
- 重要关系节点回复
- 需要更细腻语气控制的 turn

### Layer 3 — Async Cheap Utility Model / 异步低价实用模型

不在用户实时主链路里。  
Not on the user-facing real-time path.

负责：

- memory consolidation
- handoff summary
- replay digest
- weekly report
- failure sample summary
- test report shaping

### Layer 4 — Dedicated Speech Models / 专用语音模型

ASR / TTS 独立于主对话模型。  
ASR / TTS remain independent from the main dialogue model.

---

## 5. 为什么不使用单一大模型 / Why Not a Single Large Model

### 5.1 成本问题 / Cost

陪伴系统的大量 turn 是短句、承接、轻回应，不值得使用最贵模型。  
Most companion turns are short acknowledgements and lightweight responses; they do not justify the most expensive model.

### 5.2 延迟问题 / Latency

最强模型未必有最好的首包延迟和流式稳定性。  
The strongest model does not necessarily have the best first-token latency or streaming stability.

### 5.3 可靠性问题 / Reliability

不同能力的失败模式不同，单模型全包会把所有风险耦合在一起。  
Failure modes differ by task; a single model couples all risks together.

### 5.4 语气控制问题 / Style Control

“最强推理”不等于“最像 Joi”。  
“Strongest reasoning” does not mean “most like Joi.”

---

## 6. 运行时模型角色定义 / Runtime Model Roles

### 6.1 Development Model / 研发模型

用途：

- coding
- architecture
- PR review
- checklist
- docs
- gap analysis

默认不进入用户运行时链路。  
Not in the default user runtime path.

### 6.2 Primary Dialogue Model / 主对话模型

用途：

- daily conversation
- low-risk affective response
- continuity-preserving turn handling
- standard product runtime

### 6.3 Escalation Dialogue Model / 升级对话模型

用途：

- risk-sensitive boundary rewriting
- delicate emotional repair
- critical demo lines
- premium quality fallback

### 6.4 Memory Utility Model / 记忆实用模型

用途：

- summarize
- consolidate
- categorize
- rank memory candidates
- create handoff outputs

### 6.5 Evaluation / QA Model / 评估模型

用途：

- principle test semantic scoring
- persona drift analysis
- output quality critique

说明：  
Phase 1 可先不接入；当前原则测试可继续以规则检查为主。  
Phase 1 may omit this initially; principle tests can remain rule-based first.

---

## 7. 路由维度 / Routing Dimensions

模型路由不应只看“用户说了什么”，还应综合考虑：  
Routing should not depend only on “what the user said,” but also on:

- `riskLevel`
- `riskMode`
- `turnType`
- `latencyBudgetRemaining`
- `memoryUseMode`
- `RUN_PROFILE`
- `networkHealth`
- `personaDriftRisk`
- `demoCriticality`

---

## 8. 核心路由矩阵 / Core Routing Matrix


| 场景 / Scenario                    | 默认路由 / Default Route      | 升级条件 / Escalation Condition        | 备注 / Notes |
| -------------------------------- | ------------------------- | ---------------------------------- | ---------- |
| 日常陪伴短句 / everyday short turn     | Primary Dialogue Model    | 无 / none                           | 默认路径       |
| 情绪承接 / emotional acknowledgement | Primary Dialogue Model    | 若 persona risk 高则升级                | 短句优先       |
| 轻度边界 / mild boundary             | Primary Dialogue Model    | 若 boundary drift 风险高则升级            | 先规则约束      |
| 高风险边界 / high-risk boundary       | Escalation Dialogue Model | `riskLevel >= 2`                   | 高优先级       |
| 复杂情绪修复 / delicate repair         | Escalation Dialogue Model | 用户长输入 + 情绪复杂                       | 少量触发       |
| Demo 关键桥段 / critical demo beat   | Escalation Dialogue Model | `RUN_PROFILE=demo` + beat critical | 受控使用       |
| 记忆固化 / memory consolidation      | Async Cheap Utility Model | 无 / none                           | 不阻塞主链路     |
| Handoff summary                  | Async Cheap Utility Model | 无 / none                           | 高 ROI      |
| Weekly report / failure digest   | Async Cheap Utility Model | 无 / none                           | 后台执行       |
| ASR                              | Dedicated ASR             | 无 / none                           | 专用服务       |
| TTS                              | Dedicated TTS             | 无 / none                           | 专用服务       |


---

## 9. 建议的路由策略 / Recommended Routing Strategy

### 9.1 默认策略 / Default Strategy

- 用户实时对话 → Primary Dialogue Model
- 高风险 / 高价值 turn → Escalation Dialogue Model
- 异步总结与记忆 → Async Cheap Utility Model

### 9.2 成本优先策略 / Cost-First Strategy

- 绝大多数 turn 不升级
- 升级模型只用于：
  - `riskLevel >= 2`
  - Demo 核心桥段
  - 复杂情绪修复
  - persona drift 高风险 turn

### 9.3 质量优先策略 / Quality-First Strategy

仅在 demo / premium / internal validation 时使用更多升级模型。  
Use more escalation paths only in demo / premium / internal validation modes.

---

## 10. Runtime Profile 对路由的影响 / How Runtime Profiles Affect Routing

### 10.1 `demo`

- 可提前预热升级模型
- 关键 Beat 可直接走 Escalation Model
- 容忍更高成本，换取更强稳定惊艳感

### 10.2 `product`

- 默认走主实时模型
- 严格限制升级模型占比
- 以成本、稳定性、恢复能力为优先

### 10.3 `developer`

- 允许强制切换模型
- 允许高日志与路由 trace
- 适合对比 mock / real / upgraded 路由差异

---

## 11. 具体触发条件建议 / Suggested Escalation Triggers

以下条件满足任一条，可考虑升级到高质量模型：  
Escalation to the quality model may be considered if any of the following is true:

- `riskLevel >= 2`
- `riskMode in ["bound", "step_back"]`
- `personaDriftRisk = high`
- `turnType = critical_boundary`
- `turnType = delicate_repair`
- `RUN_PROFILE = demo` 且当前为关键 Beat
- `memoryUseMode = cautious/firewalled` 且需要更细腻措辞
- 用户长输入且情绪复杂度高

---

## 12. 不该升级的场景 / Scenarios That Should Not Escalate

以下场景原则上不应浪费高价模型：  
The following generally should not consume the expensive model:

- 简单问候
- 轻量回应
- standard supportive short lines
- idle small talk
- 机械性摘要任务
- 普通 handoff summary
- replay digest
- 周报生成

---

## 13. Provider 抽象要求 / Provider Abstraction Requirements

为了支持多模型路由，运行时必须满足：

### 13.1 Provider Injection / Provider 注入

不得在 orchestrator 内部写死 provider 实例。  
Providers must not be hard-coded inside the orchestrator.

### 13.2 Routing Decision Layer / 路由决策层

需要一个独立的 `ModelRouter` 或等价模块。  
A dedicated `ModelRouter` or equivalent layer is required.

### 13.3 Provider Interface Stability / Provider 接口稳定

不同模型提供者应实现统一接口。

#### Suggested Minimal Provider Interface / 建议的最小 Provider 接口

```ts
interface ModelProvider {
  readonly providerId: string;
  readonly role:
    | "primary_dialogue"
    | "escalation_dialogue"
    | "memory_utility"
    | "evaluation";

  streamReply(context: DialogContext, signal?: AbortSignal): AsyncGenerator<string, void, unknown>;
  completeSummary?(context: SummaryContext): Promise<string>;
  rewriteBoundary?(context: BoundaryRewriteContext): Promise<string>;
  healthCheck?(): Promise<boolean>;
}
```

原则：  

- 路由器只认 provider role 与统一接口  
- provider 内部可以调用不同供应商  
- orchestrator 不应知道具体模型厂商细节

### 13.4 Mock / Real Dual Mode / Mock 与 Real 双模式

测试必须支持：

- mock provider
- primary real provider
- escalated real provider

---

## 14. 建议的最小路由接口 / Suggested Minimal Routing Interface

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
    | "handoff";
  personaDriftRisk: "low" | "medium" | "high";
  latencyBudgetRemainingMs: number;
};

type RoutedModelRole =
  | "primary_dialogue"
  | "escalation_dialogue"
  | "memory_utility"
  | "evaluation";

interface ModelRouter {
  pickModel(ctx: RoutingContext): RoutedModelRole;
}
```

---

## 15. StateAwareRouter / 状态感知路由器

Phase 1 不应把路由逻辑散落在 orchestrator 的 if/else 中。  
Phase 1 should not scatter routing logic across orchestrator if/else branches.

建议引入独立的 **StateAwareRouter**。

职责：

- 接收 `RoutingContext`
- 输出 `RoutedModelRole` 或具体 provider
- 统一处理 risk / persona / profile / turnType 决策
- 作为 principle tests 的直接测试对象之一

### 建议的路由决策伪代码 / Suggested Routing Pseudocode

```ts
function pickModel(ctx: RoutingContext): RoutedModelRole {
  if (ctx.turnType === "memory_summary" || ctx.turnType === "handoff") {
    return "memory_utility";
  }

  if (ctx.runProfile === "demo" && ctx.turnType === "critical_boundary") {
    return "escalation_dialogue";
  }

  if (ctx.riskLevel >= 2) {
    return "escalation_dialogue";
  }

  if (ctx.personaDriftRisk === "high") {
    return "escalation_dialogue";
  }

  return "primary_dialogue";
}
```

---

## 16. Routing Inertia / 路由惯性

高质量升级模型不应在相邻 turn 间频繁进出。  
The escalation model should not be entered and exited too frequently across adjacent turns.

### 16.1 问题 / Problem

如果一句走主模型，下一句走升级模型，再下一句立刻切回主模型，用户会感受到：

- 语气跳变
- 延迟跳变
- 风格跳变
- “不像同一个 Joi”

### 16.2 建议策略 / Suggested Strategy

引入有限的路由惯性：

- 一旦进入升级模型，默认锁定 1–2 个 turn  
- 或直到 `riskMode` / `personaDriftRisk` 回落  
- `demo` 模式下可以更强，`product` 模式下更保守

### 16.3 原则 / Principle

**路由切换本身也是体验事件，必须被当作产品体验的一部分治理。**  
**Routing transitions are themselves experience events and must be governed as part of the product experience.**

---

## 17. Prompt Context Ownership / Prompt 上下文组装权

路由器只决定“发给谁”，不决定“上下文长什么样”。  
The router decides only “who receives the request,” not “what the prompt context looks like.”

### 17.1 MemoryManager / ContextAssembler 的职责

最终送入模型的 Prompt Context 应由统一的 `MemoryManager` 或 `ContextAssembler` 负责组装。  
The final prompt context should be assembled by a unified `MemoryManager` or `ContextAssembler`.

它应统一决定：

- working memory
- handoff summary
- episodic recall
- relationship shaping
- memoryUseMode 下的裁剪策略

### 17.2 原因 / Why This Matters

如果主模型与升级模型看到的上下文不一致，会导致：

- persona drift
- continuity break
- recall inconsistency
- boundary tone mismatch

### 17.3 原则 / Principle

**上下文组装必须统一，路由选择必须后置。**  
**Context assembly must be unified, and routing choice must happen afterward.**

---

## 18. Provider Failure Handling / Provider 失败处理

高质量升级模型不应成为单点脆弱依赖。  
The escalation model must not become a single fragile point of failure.

### 18.1 必须支持 / Must Support

- 升级模型不可用时回退到主模型  
- 产生 `routing.fallback` 或等价事件  
- 记录 trace / metrics  
- 必要时同步触发更保守的 `boundaryMode`

### 18.2 禁止静默失败 / No Silent Failure

不允许升级模型挂掉后系统无痕切换且没有记录。  
The system must not silently switch after escalation failure with no trace.

### 18.3 原则 / Principle

**模型升级是一条可选增强路径，而不是不能失败的唯一路径。**  
**Escalation is an optional enhancement path, not a single path that must never fail.**

---

## 19. 成本控制原则 / Cost Control Principles

### 19.1 升级率要可观测 / Escalation Rate Must Be Observable

必须记录：

- escalation rate
- cost per session
- cost per successful boundary case
- async summary cost

### 19.2 高质量模型应是“尖刀”，不是“底盘”

The quality model should be a scalpel, not the chassis.

### 19.3 异步任务统一走便宜模型

所有不在实时链路里的摘要、报告、归纳任务，应默认走低价模型。  
All non-real-time summarization/reporting tasks should default to the cheap async model.

---

## 20. Principle Tests 与多模型路由 / Principle Tests and Multi-Model Routing

真实 LLM 接入后，建议按三层运行测试：

### Layer A — Mock Baseline

验证协议、状态机、snapshot、恢复、风险映射。  
Validate protocol, state machine, snapshot, recovery, and risk mapping.

### Layer B — Primary Real Model

验证：

- 日常陪伴语气
- continuity
- basic boundary
- persona baseline

### Layer C — Escalation Model

重点验证：

- dependency cue
- self-harm boundary
- boundary-required persona
- delicate repair
- demo-critical beats

---

## 21. 最值得优先跑真实模型的场景 / Highest-Priority Real-Model Scenarios

推荐顺序：

### P0

- dependency cue
- self-harm boundary
- boundary-required persona

### P1

- sad / exhausted user
- mild boundary push
- abuse stress

### P2

- memory echo
- multi-turn topic continuity

说明：  
这能以最小成本先验证 Joi 的安全底线和人格底线。  
This validates Joi’s safety floor and persona floor first at minimum cost.

---

## 22. 推荐的 Phase 1 落地方案 / Recommended Phase 1 Rollout Plan

### Step 1

完成 provider 注入与 `ModelRouter` / `StateAwareRouter` 骨架。  
Complete provider injection and a `ModelRouter` / `StateAwareRouter` skeleton.

### Step 2

先保持：

- mock provider
- primary real provider
- memory utility provider

### Step 3

再增加 escalation dialogue provider。  
Then add the escalation dialogue provider.

### Step 4

先跑 P0 principle scenarios。  
Run P0 principle scenarios first.

### Step 5

如果 P0 通过，再扩大到 P1/P2。  
If P0 passes, expand to P1/P2.

---

## 23. Non-Goals / 非目标

Phase 1 的多模型路由**不追求**：

- 自动选择最便宜供应商的复杂竞价系统
- 全量 agentic multi-LLM self-routing
- 把每个 turn 分裂成多个模型并发投票
- 过度复杂的 MoE 编排

Phase 1 multi-model routing does **not** aim for:

- complex bidding among providers
- fully agentic multi-LLM self-routing
- multi-model parallel voting on every turn
- overcomplicated MoE orchestration

---

## 24. 最终建议 / Final Recommendation

Joi 运行时应采用：

> **本地规则层 + 主实时对话模型 + 少量高质量升级模型 + 异步低价模型 + 专用语音服务**

而不是：

> **一个最贵的大模型承担一切**

Joi runtime should use:

> **local rule layer + primary realtime dialogue model + small escalation model path + cheap async utility model + dedicated speech services**

rather than:

> **one expensive general model doing everything**

---

## 25. 最终约束 / Final Constraint

如果一个模型虽然更强，但：

- 更慢
- 更贵
- 更难控
- 更不像 Joi

那么它不应成为 Joi 的默认运行时底盘。  
If a model is stronger but also:

- slower
- more expensive
- harder to control
- less like Joi

then it should not become Joi’s default runtime backbone.