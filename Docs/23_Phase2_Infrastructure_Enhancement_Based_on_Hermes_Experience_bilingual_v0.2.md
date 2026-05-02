# Joi Phase 2 基础设施增强建议（基于 Hermes Agent 工程经验）

# Joi Phase 2 Infrastructure Enhancement Recommendations (Based on Hermes Agent Engineering Experience)

---

## 1. 文档状态 / Document Status


| 字段           | 值                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Title        | Joi Phase 2 基础设施增强建议（基于 Hermes Agent 工程经验） / Joi Phase 2 Infrastructure Enhancement Recommendations (Based on Hermes Agent Engineering Experience)                                                                                                                                                                                                                                                            |
| Version      | v0.2                                                                                                                                                                                                                                                                                                                                                                                                          |
| Date         | 2026-04-08                                                                                                                                                                                                                                                                                                                                                                                                    |
| Purpose      | 将 Hermes Agent 的工程经验转化为 Joi Phase 2 可执行、可落地、不过度重构的基础设施增强建议 / Translate Hermes Agent engineering lessons into executable, low-risk, non-rewrite infrastructure enhancements for Joi Phase 2                                                                                                                                                                                                                    |
| Scope        | Phase 2 基础设施增强层（不涉及 Phase 1 Freeze Candidate 核心骨架变更） / Phase 2 infrastructure enhancement layer (without changing the Phase 1 Freeze Candidate core skeleton)                                                                                                                                                                                                                                                 |
| Related Docs | `01_Project_Goal.md`, `09_Product_Principles.md`, `10_Memory_Architecture.md`, `11_Safety_Boundary.md`, `15_Runtime_Multi_Model_Routing.md`, `16_StateAwareRouter_Design.md`, `17_ModelRouter_ProviderRegistry_Spec.md`, `18_Routing_Events_and_Schemas.md`, `19_Routing_Principle_Tests_Spec.md`, `20_Routing_Implementation_Checklist.md`, `Phase1_Freeze_Candidate_Report_v0.14.4.md`, `Joi 项目 API 费用测算报告` |


---

## 2. 执行摘要 / Executive Summary

Hermes Agent 是一个以“自我进化”叙事为核心的 AI Agent 工程实现。
Hermes Agent is an AI agent engineering implementation centered on a “self-improvement” narrative.

它最值得借鉴的不是产品形态，而是工程控制力：多层记忆的 hard limits 治理、Prompt Assembly 的缓存分层与冻结保护、Skills 的渐进式索引加载，以及 Periodic Reflection 的后台轻量反思机制。
What is most worth borrowing is not its product form, but its engineering control: hard-limit governance for multi-layer memory, cache-aware prompt layering and freezing, progressive skill indexing/loading, and lightweight background reflection.

这些经验对 Joi 的价值在于：帮助 Joi 在接入真实 Provider 之后，更好地管理 prompt 膨胀、记忆溢出、上下文压缩、运行时成本与长期会话稳定性。
These lessons are valuable to Joi because they help manage prompt growth, memory overflow, context compression, runtime cost, and long-session stability after real providers are connected.

但 Hermes 不应被视为 Joi 的替代架构。
However, Hermes must not be treated as a replacement architecture for Joi.

Joi 当前处于 **Phase 1 Freeze Candidate — Approved with Bounded Limitations** 状态（v0.14.4），9 个子系统审计已完成，**52 项修复**全部完成，468 个测试全部通过。
Joi is currently in **Phase 1 Freeze Candidate — Approved with Bounded Limitations** status (v0.14.4), with 9 subsystem audits completed, **52 fixes** completed, and 468 tests passing.

在此前提下，Hermes 经验应作为 **Phase 2 的基础设施增强包** 引入，而不是触发回头重写 Freeze Candidate 核心骨架。
Under this condition, Hermes lessons should be introduced as a **Phase 2 infrastructure enhancement package**, not as a trigger to rewrite the Freeze Candidate core skeleton.

Hermes 风格的增强应当排在真实 Provider 与客户端集成之后，优先级低于：真实 LLM Provider、真实 TTS Provider、Unity 客户端集成，以及与之强相关的语音链路成本与延迟验证。
Hermes-style enhancements should come after real provider and client integration, and remain lower priority than: real LLM provider integration, real TTS provider integration, Unity client integration, and the directly related speech-path cost and latency validation.

---

## 3. Hermes 做对了什么 / What Hermes Gets Right

### 3.1 多层记忆的 Hard Limits 治理 / Hard-Limit Governance for Multi-Layer Memory

Hermes 对记忆系统实施了明确的容量上限（hard limits）。
Hermes applies explicit hard limits to its memory system.

这不是简单的“存满就删”，而是通过工程纪律控制上下文膨胀、延迟上升与成本失控。
This is not merely “delete when full,” but disciplined control over context growth, latency increase, and cost drift.

对 Joi 的价值：
Value to Joi:

- Joi 当前已具备 Working / Episodic / Profile 等层次，但在真实 LLM 接入后，token 级预算治理会变得更加重要。
Joi already has layers such as Working / Episodic / Profile, but token-level budget governance becomes much more important once real LLMs are connected.
- hard limits 能让 memory injection 变得可预测、可控。
Hard limits make memory injection predictable and controllable.

### 3.2 Prompt Assembly 的缓存分层与冻结保护 / Cache-Aware Prompt Layering and Freeze Protection

Hermes 将 prompt 划分为稳定层与动态层，以提高 cache 命中率并降低重复 token 开销。
Hermes separates prompts into stable and dynamic layers to improve cache hit rate and reduce repeated token overhead.

对 Joi 的价值：
Value to Joi:

- Joi 在接入真实 LLM 后，每个 turn 的 persona/safety/memory 重复注入会产生显著成本。
Once Joi uses real LLMs, repeatedly injecting persona/safety/memory every turn will create significant cost.
- 分层冻结可在不改变语义的前提下明显降低每轮 token 消耗。
Layered freezing can significantly reduce per-turn token usage without changing semantics.

### 3.3 Skills 的渐进式索引加载 / Progressive Indexed Skill Loading

Hermes 不会在每次运行时加载全部 Skills，而是维护索引并按需展开。
Hermes does not load all skills on every run; it keeps an index and expands only what is needed.

对 Joi 的价值：
Value to Joi:

- Joi 在 Phase 2 将继续扩展行为模式、互动模式与特定场景策略。
Joi will continue expanding behavior modes, interaction modes, and scenario-specific strategies in Phase 2.
- 若将这些模式全部塞入基础 prompt，会导致 prompt 膨胀。
If all of them are stuffed into the base prompt, prompt bloat follows.
- 索引化与按需展开符合 Joi “主干不动，外挂扩展”的治理方式。
Indexing plus on-demand expansion aligns with Joi’s “stable trunk, extensible add-ons” governance style.

### 3.4 Periodic Nudge / Reflection 机制 / Periodic Nudge / Reflection Mechanism

Hermes 的后台反思机制使得记忆和技能库是“被主动策划”的，而不是被动倾倒的。
Hermes’ background reflection makes memory and skills actively curated rather than passively dumped.

对 Joi 的价值：
Value to Joi:

- Joi 可以在会话间隙对 Episodic Memory 做衰减、合并、handoff 预生成。
Joi can use idle gaps to decay, merge, and pre-generate handoff content for Episodic Memory.
- 这些工作不应阻塞实时交互主链路。
None of this should block the real-time interaction path.

### 3.5 Context Compression 的工程化思想 / Engineering Discipline for Context Compression

Hermes 对超长上下文进行主动压缩，而不是简单截断。
Hermes actively compresses long context instead of merely truncating it.

对 Joi 的价值：
Value to Joi:

- Joi 当前若长期陪伴，简单 FIFO 可能会丢失高价值早期信息。
Under long-term companionship, simple FIFO can lose high-value earlier information.
- 有策略地保留高价值 turn、摘要低价值 turn，更符合关系连续性的目标。
Strategically keeping high-value turns and summarizing low-value turns better serves relational continuity.

---

## 4. Joi 不应直接照搬的部分 / What Joi Should NOT Copy Directly

### 4.1 过强的“自我进化”叙事 / Over-Strong Self-Improvement Narrative

Hermes 的核心叙事之一是“自我进化”。
One of Hermes’ core narratives is self-improvement.

这不适合 Joi。
This does not fit Joi.

Joi 的核心承诺是：她应当“始终像同一个人”，而不是不断自我改写。
Joi’s core promise is that she should “remain recognizably the same person,” not continuously rewrite herself.

### 4.2 Self-Edit / Self-Patching 机制 / Self-Edit / Self-Patching Mechanisms

让系统在运行时主动修改自身 Skill、边界或 prompt 模板，对工具型 Agent 可能有价值，但对 Joi 属于高风险能力。
Allowing the system to modify its own skills, boundaries, or prompt templates at runtime may benefit a tool agent, but it is high-risk for Joi.

这会直接威胁人格一致性与边界稳定性。
It directly threatens persona consistency and boundary stability.

### 4.3 为了像 Hermes 而改变 Freeze Candidate 核心骨架 / Rewriting the Freeze Candidate Core Skeleton Just to Resemble Hermes

Joi 已经通过冻结候选审计。
Joi has already passed Freeze Candidate review.

此时为了引入 Hermes 风格循环而重写 `DuplexOrchestrator`、状态机或事件骨架，不符合当前阶段利益。
At this point, rewriting `DuplexOrchestrator`, the state machine, or the event skeleton to resemble Hermes is not aligned with current-stage priorities.

### 4.4 把复杂 Agent 循环优先级放到真实 Provider 接入之前 / Prioritizing Complex Agent Loops Ahead of Real Provider Integration

Hermes 式增强不应抢占 Phase 2 P0。
Hermes-style enhancement must not overtake Phase 2 P0.

在没有真实 LLM/TTS/Unity 集成数据之前，过早优化复杂 agent loop 会在错误层面投入精力。
Before real LLM/TTS/Unity integration data exists, optimizing a complex agent loop too early means investing at the wrong layer.

---

## 5. 与 Joi 当前状态的对齐 / Alignment with Joi Current State

### 5.1 Joi 当前已经稳定的部分 / What Is Already Stable in Joi

根据 `Phase1_Freeze_Candidate_Report_v0.14.4.md`，以下部分已被冻结或进入冻结候选基线：
According to `Phase1_Freeze_Candidate_Report_v0.14.4.md`, the following parts are frozen or part of the freeze-candidate baseline:

- DuplexOrchestrator
- DuplexStateMachine
- Emotion Authority / Emotion State Machine
- MemoryManager（含 Firewall）
- SafetyGuard / Gradient Deescalation
- StateAwareRouter / ProviderRegistry
- SyncClock / TimingBudget
- Avatar Runtime Controller
- EventBus / RunRecorder

这些模块现在更适合作为增强的依托层，而不是被大改。
These modules are now better treated as anchor layers for enhancement, not rewrite targets.

### 5.2 Hermes 建议适合落在外围增强层 / Hermes Recommendations Belong in Peripheral Enhancement Layers

Hermes 经验更适合落在以下外围增强层：
Hermes lessons fit better into the following peripheral enhancement layers:

- PromptAssembler / Prompt Cache Layer
- Memory hard-limit configuration and consolidation policy
- Skill / behavior mode index layer
- ReflectionScheduler / background curation layer
- Context compression helper flow

### 5.3 为什么这些属于“增强”而非“重构” / Why These Are Enhancements Rather Than Rewrites

若满足以下条件，它们应被视为增强：
If the following conditions hold, they should be treated as enhancements:

1. 不修改冻结子系统的状态转换规则。
  No changes to frozen subsystem state-transition rules.
2. 不修改 `EventEnvelope` 主结构。
  No changes to the primary `EventEnvelope` structure.
3. 不修改 `RoutingContext` 的核心类型契约。
  No changes to the core type contract of `RoutingContext`.
4. 不重写 `DuplexOrchestrator` 的主调用顺序。
  No rewrite of the main call order of `DuplexOrchestrator`.
5. 通过 config flag 可开关。
  Enable/disable via config flags.
6. 关闭后仍能回到 v0.14.4 基线行为。
  When disabled, the system returns to v0.14.4 baseline behavior.

---

## 6. 推荐的 Phase 2 基础设施增强 / Recommended Phase 2 Infrastructure Enhancements

### 6.1 Phase 2 P1（建议优先落地） / Phase 2 P1 (Recommended Priority)

#### E1. Prompt 分层冻结与缓存保护 / Prompt Layering, Freezing, and Cache Protection

- 目标：把 prompt 组装为多层结构，将稳定层缓存化、动态层按 turn 更新。
Goal: assemble prompts into multiple layers, caching stable layers and updating dynamic layers per turn.
- 为什么适合当前阶段：真实 LLM 接入后，立刻有成本和延迟收益。
Why now: once real LLM is integrated, this gives immediate latency and cost benefits.
- 相关模块：`ResponsePipeline` 上游的 `PromptAssembler`。
Related modules: an upstream `PromptAssembler` before `ResponsePipeline`.
- 风险提示：安全模式变化时必须正确刷新受影响层。
Risk note: layers affected by safety mode shifts must refresh correctly.

#### E2. Memory Hard Limits 工程化 / Engineering Hard Limits for Memory

- 目标：为各类记忆设定 token 级硬上限。
Goal: apply token-level hard limits to each memory category.
- 为什么适合当前阶段：真实 context window 与 token 费用会使预算治理变成刚需。
Why now: real context-window and token billing make budget governance necessary.
- 相关模块：`MemoryManager` 配置层与 `retrieveContextForLLM()` 前置裁剪。
Related modules: `MemoryManager` config layer and pre-LLM retrieval trimming.
- 风险提示：token 计数器要与实际 provider tokenizer 足够贴近。
Risk note: token counting must align closely enough with the actual provider tokenizer.

#### E3. Session Handoff / Episodic Retrieval 凝练机制 / Session Handoff / Episodic Retrieval Consolidation

- 目标：压缩冗余 handoff 与 episodic context，提高跨会话连续性。
Goal: compress redundant handoff and episodic context to improve cross-session continuity.
- 为什么适合当前阶段：handoff 已是 Joi 高 ROI 的能力，进一步凝练收益直接。
Why now: handoff is already a high-ROI Joi capability, so consolidation gives direct gains.
- 相关模块：`MemoryManager.consolidate()`、handoff generation flow。
Related modules: `MemoryManager.consolidate()` and the handoff generation flow.
- 风险提示：摘要不得变成“炫耀式记忆”。
Risk note: summaries must not become “showmanship memory.”

#### E4. 行为模式索引化与按需展开 / Behavior Mode Indexing and On-Demand Expansion

- 目标：将行为模式从全量注入改为索引 + 按需展开。
Goal: shift behavior modes from full injection to indexing plus on-demand expansion.
- 为什么适合当前阶段：可显著减轻 prompt 负担，且不破坏主逻辑。
Why now: this can significantly reduce prompt weight without breaking core logic.
- 相关模块：新增 `BehaviorModeIndex`，在 Prompt 组装前消费。
Related modules: new `BehaviorModeIndex`, consumed before prompt assembly.
- 风险提示：索引过滤必须偏保守，避免漏掉必要模式。
Risk note: filtering must be conservative enough to avoid dropping necessary modes.

### 6.2 Phase 2 P2（中期增强） / Phase 2 P2 (Mid-Term Enhancements)

#### E5. SQLite + FTS Episodic Retrieval 成熟化 / Mature SQLite + FTS Episodic Retrieval

- 目标：从轻量内存结构进化到可检索的跨会话 episodic store。
Goal: evolve from lightweight in-memory structure to a retrievable cross-session episodic store.
- 为什么适合此阶段：在 P1 完成凝练与预算控制后，再解决“找得到”的问题。
Why at this stage: after P1 handles consolidation and budgets, this solves the “findability” problem.
- 风险提示：中文检索、文件系统依赖、客户端兼容性要提前评估。
Risk note: Chinese retrieval, filesystem dependency, and client compatibility need early evaluation.

#### E6. Reflection Cron / 后台轻量反思 / Reflection Cron / Lightweight Background Reflection

- 目标：会话间隙执行轻量记忆整理、偏好更新、异常模式标记。
Goal: run lightweight memory curation, preference updates, and anomaly marking between sessions.
- 为什么适合此阶段：不阻塞实时路径，却可持续提升记忆质量。
Why at this stage: it improves memory quality without blocking the real-time path.
- 风险提示：必须使用低成本 utility path，不得绕过安全原则。
Risk note: it must use a low-cost utility path and must not bypass safety principles.

#### E7. Memory Curation 改进 / Improved Memory Curation

- 目标：为被防火墙拦截的候选记忆提供隔离与再评估机制。
Goal: provide quarantine-and-review handling for memory candidates blocked by the firewall.
- 为什么适合此阶段：可降低误拦截带来的长期信息损失。
Why at this stage: it reduces long-term information loss caused by false positives.
- 风险提示：隔离区必须有独立上限，不能变成防火墙旁路。
Risk note: quarantine storage must have independent hard limits and must not become a firewall bypass.

#### E8. Context Compression 辅助流程 / Context Compression Helper Flow

- 目标：对中间低价值 turn 进行摘要替换，保留高价值上下文。
Goal: replace low-value middle turns with summaries while preserving high-value context.
- 为什么适合此阶段：在预算固定情况下提升上下文利用率。
Why at this stage: it improves context efficiency under fixed budgets.
- 风险提示：压缩应异步执行，避免拖慢主路径。
Risk note: compression should run asynchronously to avoid slowing the main path.

### 6.3 Not Now（当前不应作为主任务） / Not Now (Should Not Be a Main Task Now)

#### X1. 完整 Self-Improving Loop / Full Self-Improving Loop

当前不应做。
Not recommended now.

#### X2. 重型 Self-Patching / Heavy Self-Patching

当前不应做。
Not recommended now.

#### X3. 过度复杂的 Agent Self-Editing / Overly Complex Agent Self-Editing

当前不应做。
Not recommended now.

#### X4. 回头大改 Freeze Candidate 核心骨架 / Rewriting the Freeze Candidate Core Skeleton

当前不应做。
Not recommended now.

原因相同：这些方向会增加人格漂移、边界松动、延迟不可控和系统级回归风险。
The reason is the same: these directions raise persona drift, boundary softening, latency unpredictability, and system-wide regression risk.

---

## 7. 关于成本与运行时现实的特别说明 / Special Note on Cost and Runtime Reality

Hermes 的经验主要优化的是 LLM 侧的上下文与记忆治理。
Hermes mainly improves context and memory governance on the LLM side.

但对 Joi 当前真实运行时而言，更紧迫的问题是：

1. 真实 TTS 的延迟与成本
  Real TTS latency and cost
2. 真实 ASR 的质量与中文表现
  Real ASR quality and Chinese performance
3. Unity 客户端的渲染与网络适配
  Unity client rendering and network adaptation
4. 端到端延迟预算
  End-to-end latency budget

结合《Joi 项目 API 费用测算报告》，当前最现实的成本结论是：

- **TTS 是成本大头**
**TTS is the dominant cost center**
- 因此，Hermes 风格的 Prompt / Memory 增强，不应挤掉更高优先级的真实语音链路验证与成本控制任务。
Therefore, Hermes-style prompt/memory enhancements must not crowd out the higher-priority tasks of real speech-chain validation and cost control.

换句话说：

- 先把真实 LLM / TTS / Unity 跑通
Get real LLM / TTS / Unity running first
- 再用 Hermes 经验去把它“跑得更稳、更省、更长”
Then use Hermes lessons to make it more stable, cheaper, and more durable

---

## 8. 实施路径 / Implementation Path

### 推荐执行顺序 / Recommended Execution Order

1. **先完成 Phase 2 P0：真实 Provider 与客户端集成**
  **First complete Phase 2 P0: real provider and client integration**
  - 接入真实 LLM Provider
  Integrate real LLM provider
  - 接入真实 TTS Provider
  Integrate real TTS provider
  - 视具体排期，将真实 ASR Provider 作为 P0 扩展项或与 TTS/Unity 并行补全
  Depending on scheduling, treat real ASR provider as a P0 extension item or complete it in parallel with TTS/Unity
  - 完成 Unity 客户端集成
  Complete Unity client integration
2. **再进入 Phase 2 P1：Prompt / Memory 基础设施增强**
  **Then move into Phase 2 P1: prompt/memory infrastructure enhancement**
  - Prompt 分层冻结与缓存
  Prompt layering, freezing, and caching
  - Memory hard limits
  Memory hard limits
  - Handoff / Episodic retrieval 凝练
  Handoff / episodic retrieval consolidation
  - 行为模式索引化
  Behavior mode indexing
3. **再进入 Phase 2 P2：Reflection / Retrieval / Compression 增强**
  **Then move into Phase 2 P2: reflection/retrieval/compression enhancement**
  - SQLite + FTS
  SQLite + FTS
  - Reflection Cron
  Reflection Cron
  - Memory curation
  Memory curation
  - Context compression
  Context compression
4. **最后才考虑更强的自治机制**
  **Only after that consider stronger autonomy mechanisms**
  - 更强的 self-assessment
  Stronger self-assessment
  - 受控策略微调
  Controlled policy tuning
  - 更高级的自我修补
  More advanced self-patching

### 顺序背后的逻辑 / Logic Behind the Order

- P0 解决“让系统真实跑起来”的问题。
P0 solves “make the system truly run.”
- P1 解决“让系统在真实 Provider 下跑得更省、更稳”的问题。
P1 solves “make the system cheaper and more stable under real providers.”
- P2 解决“让系统长期陪伴时记得更好、更不膨胀”的问题。
P2 solves “make the system remember better and bloat less over long-term companionship.”
- Future 阶段才讨论更强自治。
Stronger autonomy belongs to the future stage.

---

## 9. 最终建议 / Final Recommendation

Hermes Agent 的工程经验——尤其是多层记忆的 hard limits 治理、Prompt Assembly 的缓存分层、行为模式的索引化加载，以及后台轻量反思机制——对 Joi Phase 2 具有明确的基础设施增强价值。
Hermes Agent’s engineering lessons—especially hard-limit governance for multi-layer memory, cache-aware prompt assembly, indexed behavior-mode loading, and lightweight background reflection—have clear infrastructure-enhancement value for Joi Phase 2.

但这些经验必须在以下硬前提下使用：

1. 不改变 Joi v0.14.4 Freeze Candidate 的核心骨架。
  Do not change the core skeleton of Joi v0.14.4 Freeze Candidate.
2. 不引入 Hermes 式“自我进化”叙事作为 Joi 的产品核心。
  Do not import Hermes-style “self-improvement” as Joi’s product core.
3. 不把这些增强的优先级放到真实 Provider 接入和 Unity 集成之前。
  Do not prioritize these enhancements above real provider integration and Unity integration.
4. 所有增强都应是外围增强层，而非内核重构。
  All enhancements should remain peripheral enhancement layers, not kernel rewrites.
5. 所有增强应支持 config flag 开关，并在关闭时回到冻结基线。
  All enhancements should support config flags and return to the frozen baseline when disabled.

**最终结论：Hermes 的经验应被视为 Joi Phase 2 的基础设施增强参考，而不是对当前 Freeze Candidate 架构的否定或替代。**
**Final conclusion: Hermes should be treated as a Phase 2 infrastructure-enhancement reference for Joi, not as a negation or replacement of the current Freeze Candidate architecture.**