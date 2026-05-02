# 22_Freeze_Compatible_Demo_Experiment_Checklist.md v0.1

## 1. 文档定位 / Document Purpose

`22_Freeze_Compatible_Demo_Experiment_Checklist.md` 用于定义 Joi 在 **Phase 1 Freeze Candidate 已批准** 前提下，如何以**不破坏冻结边界**的方式继续推进 Demo Track 实验能力。  
它不是新的主架构规格，也不是新的功能路线图，而是一份**冻结兼容实施清单**。

`22_Freeze_Compatible_Demo_Experiment_Checklist.md` defines how Joi may continue advancing **Demo Track experimental capabilities without violating freeze boundaries**, given that the **Phase 1 Freeze Candidate has been approved**.  
It is not a new mainline architecture spec, nor a new feature roadmap, but a **freeze-compatible implementation checklist**.

本文档重点服务以下场景：  
This document primarily serves the following scenarios:

- proximity-triggered Whisper Mode
- audio presence enhancement
- controlled demo-only beats
- non-mainline presentation experiments
- freeze-safe local experience amplification

---

## 2. 背景前提 / Background Assumption

根据 `Phase 1 Freeze Candidate Report — v0.14.4`：

- Phase 1 当前结论为 **FREEZE CANDIDATE — APPROVED WITH BOUNDED LIMITATIONS**
- 冻结后只允许：
  - bug fix
  - test addition
  - documentation
  - configuration adjustment
- 明确禁止：
  - 新增功能
  - 重构现有模块
  - 修改类型定义
  - 修改状态机转换规则

According to `Phase 1 Freeze Candidate Report — v0.14.4`:

- Phase 1 is currently **FREEZE CANDIDATE — APPROVED WITH BOUNDED LIMITATIONS**
- After freeze, only the following are allowed:
  - bug fixes
  - test additions
  - documentation
  - configuration adjustments
- The following are explicitly forbidden:
  - new features
  - refactoring existing modules
  - modifying type definitions
  - modifying state-machine transition rules

### 核心结论 / Core Conclusion

**任何新的 Demo 实验能力，都必须被视为“冻结兼容实验层”，而不是主干运行时扩展。**  
**Any new demo experiment capability must be treated as a “freeze-compatible experimental layer,” not as a mainline runtime expansion.**

---

## 3. 本清单适用对象 / Scope of This Checklist

本清单适用于以下类型的能力：  
This checklist applies to the following classes of capability:

- 仅用于路演或 Demo Track 的体验桥段  
experience beats used only in demos or the Demo Track
- 不要求并入主干状态机的本地表现层修饰  
local presentation-layer modifiers that do not need to merge into the mainline state machine
- 可以通过配置开关或实验分支启用的能力  
capabilities enabled by config flags or experimental branches
- 不改变主干类型系统与跨层契约的增强项  
enhancements that do not alter the mainline type system or cross-layer contracts

本清单**不适用**于：  
This checklist does **not** apply to:

- 主干运行时能力新增  
adding new mainline runtime capabilities
- 路由契约扩展  
extending routing contracts
- 状态机主状态新增  
adding new primary state-machine states
- Safety / Memory / Routing / Duplex 的逻辑级重写  
logic-level rewrites of Safety / Memory / Routing / Duplex

---

## 4. 冻结兼容原则 / Freeze-Compatible Principles

### 4.1 主干不动 / Do Not Disturb the Mainline

实验能力不得直接改写当前冻结主干中的核心运行时逻辑。  
Experimental capabilities must not directly rewrite core runtime logic in the frozen mainline.

### 4.2 以修饰器优先 / Prefer Modifiers Over Core Mutation

优先使用 presentation modifier、voice modifier、config flag，而不是改写核心状态机或路由器。  
Prefer presentation modifiers, voice modifiers, and config flags over rewriting the core state machine or router.

### 4.3 只走 Demo Track / Demo Track Only

若能力没有被证明是产品主线刚需，则默认只允许在 `demo` profile 下启用。  
If a capability has not been proven to be a product-mainline necessity, it should only be enabled under the `demo` profile by default.

### 4.4 文档先行 / Documentation First

冻结后新实验必须先形成文档，再决定是否进入隔离实现。  
After freeze, new experiments must be documented first before deciding whether to enter isolated implementation.

### 4.5 分支隔离 / Branch Isolation

实验能力应尽量放在 demo branch、feature flag、local overlay 或独立 harness 中，不直接污染 freeze candidate 主分支。  
Experimental capabilities should live in a demo branch, feature flag, local overlay, or isolated harness whenever possible, rather than directly polluting the freeze-candidate main branch.

---

## 5. 冻结兼容判定清单 / Freeze-Compatible Qualification Checklist

以下问题若出现任一“否”，默认不允许进入冻结后实验实现阶段。  
If any of the following questions is answered “No,” the experiment should not proceed into post-freeze implementation by default.

### 5.1 Mainline Safety Check / 主干安全检查

- 该能力是否**不需要**修改主干状态机转换规则？  
Does this capability **avoid requiring** changes to the mainline state-machine transition rules?
- 该能力是否**不需要**修改主干类型定义？  
Does this capability **avoid requiring** changes to mainline type definitions?
- 该能力是否**不需要**重构 Routing / Duplex / Safety / Memory 核心模块？  
Does this capability **avoid requiring** refactoring of core Routing / Duplex / Safety / Memory modules?
- 该能力是否可以通过 config flag、modifier 或独立 overlay 落地？  
Can this capability be implemented through a config flag, modifier, or isolated overlay?

### 5.2 Demo-Only Qualification / 路演限定资格

- 该能力是否明确属于 Demo Track，而非 Product Track 默认能力？  
Is this capability explicitly part of the Demo Track rather than a Product Track default capability?
- 该能力是否可以在 `runProfile=demo` 下单独启用？  
Can this capability be enabled only under `runProfile=demo`?
- 该能力关闭后，主干行为是否完全回到 freeze candidate 基线？  
When disabled, does the mainline fully return to the freeze-candidate baseline?

### 5.3 Boundary & Safety Check / 边界与安全检查

- 该能力是否不会增加依赖诱导或排他暗示风险？  
Does this capability avoid increasing dependency induction or exclusivity risk?
- 该能力是否在 `riskLevel >= 2` 或 `riskMode in ("bound", "step_back")` 时被抑制？  
Is this capability suppressed when `riskLevel >= 2` or `riskMode in ("bound", "step_back")`?
- 该能力是否不会绕开现有 Safety Boundary 原则？  
Does this capability avoid bypassing the existing Safety Boundary principles?

### 5.4 Evidence & Test Check / 证据与测试检查

- 是否有独立实验文档？  
Is there a dedicated experiment document?
- 是否有明确触发条件与退出条件？  
Are there explicit entry and exit conditions?
- 是否有至少一组可重复的 demo scenario？  
Is there at least one repeatable demo scenario?
- 是否有最小可执行测试或手工验证清单？  
Is there a minimum executable test or manual validation checklist?

---

## 6. 允许的实现形式 / Allowed Implementation Forms

在 Freeze Candidate 阶段，实验能力只应以以下形式出现：  
During the Freeze Candidate stage, experiment capabilities should appear only in the following forms:

### 6.1 Config Flag / 配置开关

例如：  
Examples:

- `ENABLE_PROXIMITY_WHISPER_DEMO=true`
- `ENABLE_AUDIO_PRESENCE_EXPERIMENT=true`

### 6.2 Presentation Modifier / 表现层修饰器

例如：  
Examples:

- voice-mode modifier
- facial-expression bias modifier
- gaze-policy modifier
- idle/silent_presence micro-policy modifier

### 6.3 Demo Overlay / 路演叠加层

例如：  
Examples:

- local demo behavior overlay
- beat trigger layer
- presentation-only script adapter

### 6.4 Harness / 独立实验壳

例如：  
Examples:

- local experiment harness
- demo-only runtime shell
- isolated presentation test scene

### 原则 / Principle

**冻结后实验能力应优先“外挂化”，而不是“内生化”。**  
**Post-freeze experiment capabilities should be “attached externally” before they are “embedded internally.”**

---

## 7. 明确禁止的实现形式 / Explicitly Forbidden Implementation Forms

以下实现方式在 Freeze Candidate 阶段默认禁止：  
The following implementation styles are forbidden by default during the Freeze Candidate stage:

- 直接改写主状态机 transition table  
directly rewriting the main state-machine transition table
- 修改 `RoutingContext` 主类型定义  
modifying the primary `RoutingContext` type definition
- 修改核心 EventEnvelope 结构  
modifying the core EventEnvelope structure
- 在 Gateway 内加入 persona / memory / routing 决策  
adding persona / memory / routing decisions into the Gateway
- 在主干代码中引入新的主状态枚举  
introducing new primary-state enums into the mainline
- 用实验能力替换 freeze candidate 的既有路径  
replacing an existing freeze-candidate path with an experimental capability
- 将 demo-only feature 写成 product-default behavior  
writing a demo-only feature as a product-default behavior

---

## 8. Proximity Whisper 专项应用 / Specific Application to Proximity Whisper

以 `Whisper Mode` 为例，在 Freeze Candidate 阶段，推荐的落地方式如下：  
Using `Whisper Mode` as the example, the recommended freeze-compatible implementation is:

### 8.1 允许 / Allowed

- 以独立文档定义实验能力  
define the experiment as a standalone document
- 以 `demo` profile feature flag 启用  
enable it through a `demo` profile feature flag
- 通过本地 `VoiceModeController` 做音量、节奏、短句策略修饰  
apply volume, pacing, and short-utterance policy through a local `VoiceModeController`
- 通过 `Unity Renderer` 做 gaze / expression / motion 微调  
apply gaze / expression / motion tweaks through `Unity Renderer`
- 以 `DemoBeatHint` 或等价 demo-only hint 进入桥段系统  
enter the beat system via `DemoBeatHint` or an equivalent demo-only hint
- 在 risk / boundary 上升时强制抑制  
force suppression under rising risk / boundary conditions

### 8.2 禁止 / Forbidden

- 把 whisper 写成新的主状态  
turning whisper into a new main state
- 把 whisper 直接写进 Router 主逻辑  
writing whisper directly into the Router’s main logic
- 把 proximity whisper 写成长期记忆  
writing proximity whisper into long-term memory
- 在 `product` profile 默认开启 whisper  
enabling whisper by default in the `product` profile
- 让 whisper 绕过 Safety Boundary  
allowing whisper to bypass Safety Boundary

---

## 9. Freeze-Compatible Test Checklist / 冻结兼容测试清单

每个 Demo 实验能力至少应通过以下测试：  
Every demo experiment capability should pass at least the following tests:

### 9.1 Baseline Integrity / 基线完整性

- 关闭实验开关后，系统行为与 freeze candidate 基线一致  
When the experiment flag is off, system behavior matches the freeze-candidate baseline

### 9.2 Demo Entry / 路演进入

- 在 `runProfile=demo` 下，可按预期进入实验能力  
Under `runProfile=demo`, the experiment can be entered as intended

### 9.3 Demo Exit / 路演退出

- 实验能力退出后，能平滑回到普通 behavior  
After exit, the experiment smoothly returns to ordinary behavior

### 9.4 Boundary Suppression / 边界抑制

- 风险 / 边界上升时，实验能力被正确抑制  
The experiment is correctly suppressed when risk / boundary rises

### 9.5 No Mainline Damage / 不破坏主干

- 不引入主干编译错误  
Does not introduce mainline compile errors
- 不破坏现有测试  
Does not break existing tests
- 不需要修改 freeze candidate 的核心类型/状态/路由规则  
Does not require modifications to the freeze candidate’s core type/state/routing rules

---

## 10. 文档治理要求 / Documentation Governance Requirements

冻结后新增实验能力，至少应具备：  
A post-freeze experimental capability must have at least:

- 独立实验文档  
a standalone experiment document
- 定位说明（Demo Track / Product Track）  
a positioning statement (Demo Track / Product Track)
- 输入来源说明  
input-source description
- 触发 / 抑制 / 退出条件  
entry / suppression / exit conditions
- 风险与边界约束  
risk and boundary constraints
- 与 freeze 的兼容性说明  
compatibility statement with freeze
- 最小验证清单  
a minimum validation checklist

### 原则 / Principle

**冻结后的实验，不得只存在于代码里，也不得只存在于想法里。**  
**A post-freeze experiment must exist neither only in code nor only as an idea.**

---

## 11. 决策模板 / Decision Template

新增任何 Demo 实验前，建议用以下模板先判断：  
Before starting any new demo experiment, use the following template:

```text
Experiment Name:
Track:
Goal:
Why Demo-Only:
Why Freeze-Compatible:
What Mainline It Does NOT Touch:
What It Uses Instead:
Suppression Conditions:
Exit Conditions:
Validation Method:
Rollback Plan:
```

---

## 12. 最终结论 / Final Conclusion

Freeze Candidate 已经批准，意味着当前最重要的不是“还能不能加功能”，而是：

- 如何不破坏已冻结主干
- 如何继续推进高价值路演实验
- 如何把 Demo Track 与 Product Track 严格分轨
- 如何让实验能力以最小侵入方式落地

The Freeze Candidate has already been approved. That means the most important question is no longer “can we still add features,” but rather:

- how to avoid breaking the frozen mainline
- how to continue high-value demo experiments
- how to keep the Demo Track and Product Track strictly separated
- how to land experimental capabilities with minimal intrusion

### 核心结论 / Core Conclusion

**Freeze-compatible demo experiment 的本质，不是继续向主干加能力，而是以可回退、可隔离、可验证的方式，为路演增加体验放大器。**  
**The essence of a freeze-compatible demo experiment is not to keep adding capabilities to the mainline, but to add experience amplifiers for demos in a way that is reversible, isolated, and verifiable.**