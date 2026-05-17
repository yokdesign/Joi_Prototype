# HIMO Affective Runtime Architecture — vNext Direction Memo

## 0. Document Metadata / 文档元信息

中文：

- **文件**：`Docs/37_HIMO_Affective_Runtime_Architecture_vNext.md`
- **状态**：Operational · Architecture Direction Memo · Pre-implementation · Non-frozen · **NOT implementation approval**
- **版本**：v0.1（草案）
- **作者**：HIMO / Joi 维护者
- **日期**：2026-05-17
- **基线**：HEAD `6a3a221`（GAP-08 / GAP-09 / GAP-10 plumbing 全部完成；Doc 27 §3.3 未 passed；Round-2A 未 completed；GAP-11 仍 OPEN）
- **本 memo 不是**：实施授权、frozen-path 授权、DEC、PR、TODO 列表、产品需求文档（PRD）、Joi 应用层设计；以上任何一项均需另发文档与 owner 单独审批。
- **本 memo 是**：评估外部参考资料（Manus AI 2026-05-12 的 Walla WEM 技术蓝图）与现有 HIMO Core Runtime 之间架构兼容性的方向性 memo，旨在为后续若干个 design memo（resolver 校准 / GAP-11 design memo / vNext seam 设计）提供共用的术语层与边界框架。

English:

- **File**: `Docs/37_HIMO_Affective_Runtime_Architecture_vNext.md`
- **Status**: Operational · Architecture Direction Memo · Pre-implementation · Non-frozen · **NOT implementation approval**.
- **Version**: v0.1 (draft).
- **Author**: HIMO / Joi maintainer.
- **Date**: 2026-05-17.
- **Baseline**: HEAD `6a3a221` (GAP-08 / GAP-09 / GAP-10 plumbing all landed; Doc 27 §3.3 not passed; Round-2A not completed; GAP-11 still OPEN).
- **This memo is NOT**: an implementation authorization, a frozen-path authorization, a DEC, a PR, a TODO list, a product requirements document (PRD), or a Joi application-layer design; each of those requires a separate document and a separate owner sign-off.
- **This memo IS**: a directional architecture memo that evaluates the architectural compatibility between an external reference document (the Walla WEM technical blueprint authored by Manus AI on 2026-05-12) and the current HIMO Core Runtime, intended to provide a shared vocabulary and a shared boundary framework for several follow-on design memos (resolver calibration, the GAP-11 design memo, and a vNext seam memo).

---

## 1. Layer Positioning / 层级定位

中文：本 memo 严格区分 **HIMO Core Runtime** 与 **Joi 产品应用层**。这一区分是 vNext 架构的最重要前置约束之一，本节先于任何技术内容确立它，避免后续讨论混淆。

- **HIMO Core Runtime** 指可重用的、产品中立的运行时核心，承担：affective signal processing、`memoryUseMode` 决策、surfacing verdict、memory & safety mediation、expression intent 输出、runtime telemetry / safety evaluation（GAP-11 归属此层）。HIMO Core Runtime 暴露给上层的，永远是结构化的 in-process 决策与意图，**不是**模型权重、不是 LLM prompt 内部状态、不是渲染指令。
- **Joi 产品应用层**指 Joi 的人格、prompt 模板、Unity avatar、TTS vendor 选择、UI、临场感（"她在这里"）等用户可感知的产品体验。该层**消费** HIMO Core Runtime 的输出，但**不**直接决定情绪、不直接决定 surfacing 行为、不直接决定 safety boundary。Joi 的"温柔但清醒"基调由产品层在 expression intent 之外做最终风格化；HIMO Core Runtime 不替 Joi 决定她应该是什么样的人格。

English: This memo enforces a strict separation between the **HIMO Core Runtime** layer and the **Joi product application** layer. This separation is one of the most important preconditions for the vNext architecture; the memo establishes it before any technical content so later discussions cannot conflate the two.

- **HIMO Core Runtime** is the reusable, product-neutral runtime core. It owns: affective signal processing, `memoryUseMode` resolution, surfacing verdicts, memory & safety mediation, expression-intent output, and runtime telemetry / safety evaluation (GAP-11 lives here). What the runtime exposes upward is always a structured, in-process decision or intent — **never** raw model weights, **never** internal LLM prompt state, **never** rendering instructions.
- **Joi product application** is the persona, prompt templates, Unity avatar, TTS vendor selection, UI, and presence experience ("she is here") that the user actually perceives. This layer **consumes** HIMO Core Runtime output but **does not** decide emotion directly, **does not** decide surfacing directly, **does not** decide safety boundaries directly. Joi's "gentle but lucid" register is finalized by the product layer downstream of expression intent; HIMO Core Runtime does not decide on Joi's behalf what kind of person she should be.

中文：本 memo 中后续每个关键设计断言都要明确归属于这两层之一；任何归属不清的提案都视为 open question，落在 §11，不进入推荐结论。

English: Every key design assertion that follows is explicitly attributed to one of these two layers; any proposal whose attribution is unclear is treated as an open question and is parked in §11, not promoted to a recommendation.

---

## 2. Purpose & Scope / 目的与范围

### 2.1 Why this memo now / 为什么现在写

中文：触发本 memo 的原因有四个，按重要度排列：

1. GAP-08 / GAP-09 / GAP-10 三个 runtime gap 在 HEAD `6a3a221` 已全部 plumbing 完成，但每个 gap 的 v1 启发式都明确登记为"未标定"。在进入下一轮校准之前，必须先确认 vNext 整体方向，避免给 v1 启发式打补丁、最后却发现整套架构应该重组。
2. 外部参考资料（Manus AI 2026-05-12 的 Walla WEM 技术蓝图）提出了"affective processing / feeling / emotion"三层分离架构。owner 希望评估其中哪些思想可以被 HIMO Core Runtime 吸收，哪些必须搁置（典型如 VAD 模型训练、MoE 多模态融合）。
3. GAP-11（`memory_misuse_count` runtime emitter）仍 OPEN，但若把它单独当成一个零散计数器去实现，会再次错失把 telemetry / safety evaluation 抽成独立子层的机会。本 memo 必须把 GAP-11 重新定位为 runtime telemetry / safety evaluation 子层的一部分。
4. Joi 不是、也不该被等同为 WEM 的实现品。Joi 是 HIMO Core Runtime 的第一个产品验证载体；把这个边界写下来可以防止未来产品层需求反向倒灌进 runtime 核心。

English: Four reasons trigger this memo, ordered by importance:

1. The three runtime gaps GAP-08 / GAP-09 / GAP-10 have all landed plumbing as of HEAD `6a3a221`, but each gap's v1 heuristic is explicitly registered as "uncalibrated". Before entering the next calibration round we must first confirm the overall vNext direction, otherwise we risk patching v1 heuristics only to discover later that the entire architecture should be reorganized.
2. An external reference document (the Walla WEM technical blueprint authored by Manus AI on 2026-05-12) proposes a three-layer separation of "affective processing / feeling / emotion". The owner wants an evaluation of which ideas the HIMO Core Runtime can absorb and which must be deferred (notably VAD model training and MoE multimodal fusion).
3. GAP-11 (`memory_misuse_count` runtime emitter) is still OPEN, but implementing it as a standalone counter would once again miss the opportunity to factor telemetry / safety evaluation into its own subsystem. This memo must reframe GAP-11 as part of a runtime telemetry / safety-evaluation sublayer.
4. Joi is not, and should not be equated with, an implementation of WEM. Joi is the first product verification vehicle for HIMO Core Runtime. Writing this boundary down prevents future product-layer requirements from flowing backward into the runtime core.

### 2.2 In scope / 本 memo 处理的内容

中文：

- 评估 Walla WEM 三层分离思想与现有 HIMO Core Runtime（GAP-08 / GAP-09 / GAP-10）之间的吻合度与差距。
- 提出 vNext 五层架构作为方向性建议（§5）。
- 将 GAP-08 / GAP-09 / GAP-10 当前实现 mapping 到 vNext 各层（§4）。
- 对 GAP-11 的最终归属与契约边界给出方向性意见（§9）。
- 列出实施顺序建议：先 seam / internal contract，后模型替换（§12）。
- 划定哪些 Walla WEM 内容现在不应被吸收（重模型 / MoE / VAD 训练），并解释理由（§8）。

English:

- Evaluate the alignment and the gaps between Walla WEM's three-layer separation and the current HIMO Core Runtime (GAP-08 / GAP-09 / GAP-10).
- Propose a vNext five-layer architecture as a directional recommendation (§5).
- Map the current GAP-08 / GAP-09 / GAP-10 implementations onto vNext layers (§4).
- Give a directional opinion on GAP-11's eventual home and contract boundary (§9).
- List the implementation-order recommendation: seams / internal contracts first, model replacement second (§12).
- Identify the parts of Walla WEM that should NOT be absorbed now (heavy models / MoE / VAD training), and explain why (§8).

### 2.3 Out of scope / 本 memo 明确不处理的内容

中文：

- 任何 src/tests/scripts 改动；本 memo 不写代码、不动测试、不动脚本。
- 任何新 DEC；本 memo 不创建 frozen exception、不退役 DEC-053 / DEC-054 / DEC-055。
- 任何 GAP-11 实施动作；GAP-11 design memo 与实施授权另发文档与另一份 DEC。
- 任何对 Walla WEM 蓝图本体（位于 `Docs/Manus_Reports/`）的处理（追踪、归档、删除、改名）；该决策权保留给 owner 在另一次 governance commit 处理。
- 任何 Joi 应用层产品需求；本 memo 不替代 Joi PRD（如 `Joi_Master_PRD_v2.2.md`）。
- 任何对外的协议契约改动（`src/types.ts`、`ServerMessage`、WebSocket envelope、Unity-facing contract 都不动）。
- 任何 official measurement / pilot run / 真实用户数据收集 / 真实 LLM-TTS-ASR 调用。

English:

- Any change to `src/`, `tests/`, or `scripts/`; this memo writes no code, modifies no tests, modifies no scripts.
- Any new DEC; this memo creates no frozen exceptions and does not retire DEC-053 / DEC-054 / DEC-055.
- Any GAP-11 implementation step; the GAP-11 design memo and its implementation authorization will be issued as separate documents and a separate DEC.
- Any handling of the Walla WEM blueprint file itself (under `Docs/Manus_Reports/`) — tracking, archiving, deleting, or renaming; that decision is reserved for the owner in a separate governance commit.
- Any Joi application-layer product requirement; this memo does not replace the Joi PRD (e.g. `Joi_Master_PRD_v2.2.md`).
- Any external protocol or contract change (`src/types.ts`, `ServerMessage`, WebSocket envelope, Unity-facing contract are all untouched).
- Any official measurement / pilot run / real user data collection / real LLM-TTS-ASR provider call.

---

## 3. Walla WEM Blueprint — Critical Reading / 对 Walla WEM 蓝图的批判性解读

中文：本节按 HIMO Core Runtime 的视角对 Walla WEM 蓝图做归纳，**不是**逐句复述外部文档；只提取与本 runtime 设计相关的信号。

English: This section summarizes the Walla WEM blueprint from the HIMO Core Runtime's perspective. It is **not** a verbatim retelling of the external document; only the signals relevant to this runtime's design are extracted.

### 3.1 What WEM proposes / WEM 的主要主张

中文：Walla WEM 的核心主张可压缩为四个组件 + 一种执行模式：

- 组件 A — Affective Processing Engine：皮层下、快速、非意识、轻量级。输入多模态感知；输出原始内稳态偏移（[V, A] 向量）。
- 组件 B — Cognitive-Feeling Fusion Layer：皮层、慢速、可推理。输入组件 A 的 [V, A] 与对话内容；输出结构化心理状态对象（含感受标签、衰减系数等）。
- 组件 C — Multimodal Emotion Renderer：行为输出。输入心理状态对象；输出 Unity 动画 + 韵律调整后的 TTS。
- 组件 D — 双轨异步处理：Fast Track 与 Slow Track 并行；Slow Track 在生成内容时读取 Fast Track 维持的 [V, A]。
- 附加机制：MoE（处理多模态冲突）、Disentangled Personality Subnetworks（人格子网络解释信号）、VAD 标定（人格化的 VAD 上限）。

English: WEM's core proposition compresses to four components plus one execution pattern:

- Component A — Affective Processing Engine: sub-cortical, fast, non-conscious, lightweight. Inputs multimodal perception; outputs a raw homeostatic shift ([V, A] vector).
- Component B — Cognitive-Feeling Fusion Layer: cortical, slow, deliberate. Inputs the [V, A] from Component A plus dialogue content; outputs a structured psychological-state object (feeling tag, decay coefficient, etc).
- Component C — Multimodal Emotion Renderer: behavioral output. Inputs the psychological-state object; outputs Unity animation plus prosody-adjusted TTS.
- Component D — Dual-track asynchronous processing: Fast Track and Slow Track run in parallel; the Slow Track reads the [V, A] state held by the Fast Track when generating content.
- Auxiliary mechanisms: MoE (to resolve multimodal conflict), Disentangled Personality Subnetworks (subnetwork-driven signal interpretation), VAD calibration (persona-bounded VAD ceiling).

### 3.2 Where WEM is sound / WEM 中可吸收的部分

中文：从 HIMO Core Runtime 的视角，以下三个抽象层面的洞见**值得吸收**：

1. **三层分离原则本身**：把"原始感知信号"、"主观感受 / 决策状态"、"外显输出"分作独立子系统是正确的工程取向；它把 affect 决策从 LLM 单点黑盒中解耦出来，便于审计、便于校准、便于安全边界。
2. **信号—状态—意图—渲染的方向性**：信号永远只能流向决策状态、再流向意图、最后流向渲染；反向耦合（让渲染层决定 affect）会破坏可审计性。
3. **慢轨道（语义 / 认知）必须读取快轨道（即时 affect）的状态**而不是反过来：HIMO 已经隐式遵循这一点（GAP-09 surfacing-time 评分由 manager 层先于 LLM 召回执行），WEM 把它显式化是有价值的。

English: From the HIMO Core Runtime's perspective, three abstract insights are **worth absorbing**:

1. **The three-layer separation principle itself**: separating "raw perceptual signal", "subjective feeling / decision state", and "external output" into independent subsystems is a correct engineering bias; it decouples affect decisions from a single-point LLM black box, which improves auditability, calibration, and safety boundaries.
2. **The directionality signal → state → intent → rendering**: signals must always flow toward decision state, then toward intent, then toward rendering; reverse coupling (letting the renderer decide affect) breaks auditability.
3. **The slow track (semantic / cognitive) must read the fast track (in-the-moment affect) state**, not the other way around: HIMO already implicitly follows this (GAP-09 surfacing-time scoring runs in the manager layer before the LLM recall pipeline); WEM makes the rule explicit, which is valuable.

### 3.3 Where WEM should NOT be absorbed now / WEM 中现在不应被吸收的部分

中文：以下四条建议来自蓝图但**现在**不应进入 HIMO Core Runtime；理由统一在 §8 风险评估展开：

1. 在 Affective Processing Engine 中训练自有 VAD 编码器 / CNN / RNN 模型。该建议要求自有训练数据、自有标注、自有模型部署链路；HIMO Core Runtime 当前阶段没有数据、没有标注流程、没有模型评估闸门。
2. 在 Cognitive-Feeling Fusion Layer 中引入 MoE。MoE 会把架构复杂度抬到产品工程难以维护的高度，且需要"高质量多模态对话数据"，与 (1) 同一个数据瓶颈。
3. Disentangled Personality Subnetworks。该机制深度耦合 LLM 内部权重，与本 runtime 的"provider 中立"原则直接冲突；HIMO 不应锁死任何 provider 必须开放权重。
4. 多模态情绪渲染器直接驱动 Unity / TTS prosody。这一点不是不能做，而是**归属不对**：它属于 Joi 产品应用层，HIMO Core Runtime 只应该输出 expression intent 这一抽象，渲染细节由产品层在 expression intent 下游决定。把它写在 runtime 里会污染 product 边界。

English: The following four suggestions come from the blueprint but **should not** enter the HIMO Core Runtime now; the rationale is consolidated in §8 risk assessment:

1. Training a proprietary VAD encoder / CNN / RNN inside the Affective Processing Engine. This requires proprietary training data, a proprietary labeling pipeline, and a proprietary model deployment path; the HIMO Core Runtime today has none of those.
2. Introducing MoE at the Cognitive-Feeling Fusion Layer. MoE pushes architectural complexity to a level that product engineering cannot maintain, and shares the same "high-quality multimodal dialogue data" bottleneck as (1).
3. Disentangled Personality Subnetworks. This mechanism deeply couples LLM internal weights, directly conflicting with this runtime's "provider-neutral" principle; HIMO should not lock itself to any provider with open weights.
4. The Multimodal Emotion Renderer driving Unity / TTS prosody directly. The issue is not capability — it is **attribution**: this belongs to the Joi product application layer. HIMO Core Runtime should only emit the *expression intent* abstraction; rendering specifics belong downstream of expression intent in the product layer. Writing it into the runtime would contaminate the product boundary.

### 3.4 Net judgement / 净判断

中文：吸收"三层分离"的方法论；不吸收"用一个 VAD 模型 + MoE 实现它"的工程方案。前者是架构选择，后者是模型选择；两者可以分离。

English: Absorb the *methodology* of "three-layer separation"; do not absorb the *engineering recipe* of "implement it with a VAD model plus MoE". The former is an architecture choice; the latter is a modeling choice; the two are separable.

---

## 4. Current Implementation Map / 现有实现与 WEM 的对位

### 4.1 The natural alignment thesis / "自然靠近"论点

中文：HIMO Core Runtime 当前实现 **不需要被推翻** 来对齐 WEM 三层分离思想 —— 在不引入任何重模型的前提下，GAP-08 / GAP-09 / GAP-10 已经构成了一个"轻量级、provider 中立"版的三层分离骨架。本节逐条把现有 plumbing 映射到 WEM 概念，证明自然靠近不是修辞，而是结构性事实。

English: The HIMO Core Runtime as it stands today does **not need to be torn down** to align with WEM's three-layer separation thinking — without introducing any heavy model, GAP-08 / GAP-09 / GAP-10 already form a lightweight, provider-neutral skeleton of three-layer separation. This section maps existing plumbing onto WEM concepts, demonstrating that "natural alignment" is not rhetoric but a structural fact.

### 4.2 GAP-09 ↔ WEM "surfacing-time emotional safety gate" / GAP-09 ↔ surfacing 时刻的情绪安全闸

中文：GAP-09 在 `MemoryFirewall.surfacingCheck(record, ctx)` 中实现了一个独立于 LLM 的、surfacing 时刻的情绪安全评分函数。它显式接受 affect-side 信号（`currentAffectLabel` / `currentAffectIntensity` / `recentAffectWindow` / `memoryUseMode`），输出结构化 verdict（含 `timingFitScore` / `emotionalSafetyScore` / `combinedScore` / `reason`）。这正是 WEM 主张的"在 LLM 慢轨道之外维护一条快速、可审计的 affect-aware 决策路径"的最小可工作版本。换言之：GAP-09 = HIMO Core Runtime 的 surfacing-time emotional safety gate。

English: GAP-09 implements an LLM-independent, surfacing-time emotional safety scoring function inside `MemoryFirewall.surfacingCheck(record, ctx)`. It explicitly consumes affect-side signals (`currentAffectLabel` / `currentAffectIntensity` / `recentAffectWindow` / `memoryUseMode`) and emits a structured verdict (`timingFitScore` / `emotionalSafetyScore` / `combinedScore` / `reason`). This is the minimal working version of WEM's claim "maintain a fast, auditable, affect-aware decision path outside the LLM slow track". In short: GAP-09 = the HIMO Core Runtime's surfacing-time emotional safety gate.

### 4.3 GAP-10 ↔ WEM "feeling / policy state" / GAP-10 ↔ 感受 / 决策状态

中文：GAP-10 在 `src/memory/memoryUseModeResolver.ts` 中实现了一个纯函数 resolver，把 record × runtime context 映射为三态 `MemoryUseMode = "normal" | "cautious" | "firewalled"`。三态并不是情绪标签，而是**面对该候选记忆此刻应采取何种回忆姿态**的决策状态：

- `normal` ≈ 默认；该记忆可被正常考虑。
- `cautious` ≈ 该记忆敏感、当前轮存在脆弱信号 → surfacing 倾向收紧。
- `firewalled` ≈ 当前处于明确 safety boundary → surfacing 必须高度受限。

WEM 把这一抽象称作"感受 / 心理状态对象"（含感受标签、衰减系数等）。GAP-10 的 `MemoryUseModeDecision = { mode, reason, inputsObserved }` 就是同类对象的最小可工作版本。`reason` 给出决策依据，`inputsObserved` 列出实际触发的信号 —— 这两个字段正好对应 WEM 心理状态对象中"为什么是这个感受"的可解释槽位。

GAP-10 不引入 VAD 向量、不引入连续 affect 空间，但它确立了"feeling / policy state"槽位本身。未来若需要更细颗粒度的感受表示，只需扩展 resolver 输出字段，runtime 其它子层不必改动。

English: GAP-10 implements a pure-function resolver in `src/memory/memoryUseModeResolver.ts` that maps `record × runtime context` to a tri-state `MemoryUseMode = "normal" | "cautious" | "firewalled"`. The three states are not emotion labels — they are decision states that answer **what recall posture should be taken toward this candidate memory in this moment**:

- `normal` ≈ default; the memory may be considered normally.
- `cautious` ≈ sensitive memory plus fragile current-turn signals → tighten surfacing.
- `firewalled` ≈ a clear safety boundary is active → surfacing must be heavily restricted.

WEM calls this abstraction "feeling / psychological-state object" (carrying a feeling tag, decay coefficient, and so on). GAP-10's `MemoryUseModeDecision = { mode, reason, inputsObserved }` is the minimal working version of the same kind of object. `reason` carries the decision basis; `inputsObserved` lists the signals that actually fired — these two fields map exactly onto WEM's "why is the feeling this" explainability slot.

GAP-10 introduces no VAD vector and no continuous affect space, but it does establish the "feeling / policy state" slot itself. If finer-grained feeling representation is needed in the future, only the resolver's output fields need extending; the rest of the runtime sublayers do not need to change.

### 4.4 GAP-08 ↔ WEM "memory mediation" / GAP-08 ↔ 记忆中介

中文：GAP-08（hydrate）让 episodic / profile / working 三层记忆能在进程重启后被恢复，并通过 firewall 验证其合法性。在 WEM 框架下这是"被 affect / safety 中介过的长程记忆"，确保 surfacing 时刻 GAP-09 / GAP-10 看到的是可被审计的稳定状态，而不是临时片段。GAP-08 不与 WEM 直接对应（WEM 蓝图未明示长程记忆持久化）；但它是 vNext 第三层（Memory & Safety Mediation）的事实承担者。

English: GAP-08 (hydrate) lets the three memory layers (episodic / profile / working) be recovered after a process restart and validated through the firewall. In WEM terms this is "long-range memory mediated by affect / safety", ensuring that what GAP-09 / GAP-10 see at surfacing time is an auditable, stable state rather than a transient fragment. GAP-08 has no direct WEM counterpart (the blueprint does not address long-range memory persistence explicitly); but it is the *de facto* carrier of vNext's third layer (Memory & Safety Mediation).

### 4.5 What is missing to be "fully WEM-shaped" / 距离"完整 WEM 形态"还差什么

中文：在不上重模型的前提下，HIMO Core Runtime 距离"WEM 形态"主要差三件事：

1. **Affective Signal Layer 的显式化**：当前 affect 信号由 orchestrator 拼装（仅 `currentUserText`，affect label / intensity 留 `undefined`），直接交给 resolver / firewall。还没有一个独立的 "affective signal layer" 把这些信号集中、采样、衰减、归一化。该层即使先用启发式实现（关键词 + 简单时序衰减），也比当前的"orchestrator 现拼现传"更结构化。
2. **Expression Intent Layer 的显式化**：当前 LLM 出 token、`responsePipeline` 直接转 TTS / Unity，缺一个抽象层"先决定要表达的意图（例如：稳定支持 / 共情停留 / 必要时直说边界）"，再由产品层做声音 / 节奏 / 视线的最终渲染。expression intent 应是结构化字段，而非自由文本提示。
3. **Runtime Telemetry / Safety Evaluation 子层**：GAP-11 是这一层的入口，但它绝不应只是一个零散计数器；它应消费 verdict / mode / reason / allowed / inputsObserved，并在未来吸收 affective signal snapshot。详见 §9。

English: Without bringing in heavy models, three things are still missing for the HIMO Core Runtime to be "fully WEM-shaped":

1. **An explicit Affective Signal Layer**: today, affect signals are assembled by the orchestrator (only `currentUserText`; affect label / intensity stay `undefined`) and handed directly to the resolver / firewall. There is no dedicated affective-signal layer that aggregates, samples, decays, and normalizes these signals. Even a heuristic implementation (keywords plus simple time-decay) of this layer is more structured than the current "orchestrator hand-wires it inline" approach.
2. **An explicit Expression Intent Layer**: today the LLM emits tokens and `responsePipeline` forwards them straight into TTS / Unity. What is missing is an abstraction that "decides the intent to express (e.g. stable support / empathic staying / explicit boundary if needed)" first, with the product layer then deciding voice / pacing / gaze in the final render. The expression intent should be a structured field, not a free-form prompt.
3. **A Runtime Telemetry / Safety Evaluation sublayer**: GAP-11 is the entry point to this sublayer, but it must not be a standalone counter; it must consume verdict / mode / reason / allowed / inputsObserved, and in the future absorb an affective signal snapshot. See §9.

---

## 5. Proposed vNext Architecture / 推荐的 vNext 架构

中文：本节提出 HIMO Core Runtime vNext 的五层架构。该架构是 §4 现有实现的**自然延伸**，不是推翻重建。每层都是 in-process 的内部抽象，**没有任何一层**直接暴露给 Joi 应用层 / Unity / WebSocket。Joi 应用层只在产品渲染层订阅最终输出。

English: This section proposes the five-layer architecture for HIMO Core Runtime vNext. The architecture is a **natural extension** of the current implementation in §4, not a tear-down. Every layer is an in-process internal abstraction; **no layer** is directly exposed to the Joi application layer / Unity / WebSocket. The Joi application layer subscribes only to the final output at the product renderer layer.

### 5.1 Five-layer overview / 五层概览

```
┌──────────────────────────────────────────────────────────────┐
│  Layer 5: Product Renderer Layer (Joi product application)   │ ← 不属于 HIMO Core Runtime
├──────────────────────────────────────────────────────────────┤
│  Layer 4: Expression Intent Layer (HIMO Core Runtime)        │
├──────────────────────────────────────────────────────────────┤
│  Layer 3: Memory & Safety Mediation Layer (HIMO Core Runtime)│ ← GAP-08 / GAP-09 / GAP-11 主战场
├──────────────────────────────────────────────────────────────┤
│  Layer 2: Feeling / Policy State Layer (HIMO Core Runtime)   │ ← GAP-10 主战场
├──────────────────────────────────────────────────────────────┤
│  Layer 1: Affective Signal Layer (HIMO Core Runtime)         │
└──────────────────────────────────────────────────────────────┘
                signals flow UP, never DOWN
```

中文：信号方向是单向的：**Layer 1 → Layer 2 → Layer 3 → Layer 4 → Layer 5**。任何反向耦合都视为架构 bug。Layer 5 可以请求 Layer 1-4 的输出，但不能反向决定它们。

English: Signal direction is one-way: **Layer 1 → Layer 2 → Layer 3 → Layer 4 → Layer 5**. Any reverse coupling is treated as an architectural bug. Layer 5 may request the outputs of Layers 1-4, but it must not reverse-decide them.

### 5.2 Layer 1 — Affective Signal Layer / 情感信号层

中文：

- **职责**：聚合 / 采样 / 衰减 / 归一化即时 affect 信号；不做语义推理；不调用 LLM；纯启发式或轻量级模型；可观察、可单测、可关闭。
- **输入**：`currentUserText`（已有）、ASR 流（未接）、TTS 输出节奏（未接）、interruption 状态（已有，但未喂进来）、session 时间戳。
- **输出**：`AffectiveSignalSnapshot`（内部类型）—— 至少含 `currentUserText`、`fragileTextAnchorsHit`、`coarseLabel?`（启发式分类）、`intensityProxy?`（启发式强度）、`recentWindow?`、`producedAtMs`。
- **HIMO Core Runtime impact**：把"affect 信号是什么"从 orchestrator 内联拼装中分离，建立可校准的窄入口。
- **Joi 产品层 impact**：无直接影响；产品层不消费此层输出。

English:

- **Responsibility**: aggregate / sample / decay / normalize in-the-moment affect signals; no semantic reasoning; no LLM call; pure heuristics or lightweight models; observable, unit-testable, switchable.
- **Inputs**: `currentUserText` (exists), ASR stream (not yet wired), TTS output cadence (not yet wired), interruption state (exists, not yet plumbed in), session timestamps.
- **Outputs**: `AffectiveSignalSnapshot` (internal type) — minimally containing `currentUserText`, `fragileTextAnchorsHit`, `coarseLabel?` (heuristic classification), `intensityProxy?` (heuristic intensity), `recentWindow?`, `producedAtMs`.
- **HIMO Core Runtime impact**: extract "what counts as an affect signal" from the orchestrator's inline assembly; establish a narrow, calibratable entry point.
- **Joi product layer impact**: none directly; the product layer does not consume this layer's output.

### 5.3 Layer 2 — Feeling / Policy State Layer / 感受 / 决策状态层

中文：

- **职责**：把 Layer 1 的信号 + 候选 record（如有）映射为决策状态（当前为 `MemoryUseMode`）；纯函数；无副作用；可单测。
- **输入**：`AffectiveSignalSnapshot`、可选的 `MemoryRecord`、可选的 routing-side safety state。
- **输出**：`MemoryUseModeDecision`（已有）+ 未来可能扩展的其他 policy state（如 `responseStanceDecision`，仍属本层）。
- **HIMO Core Runtime impact**：当前实现已是 GAP-10 resolver；vNext 不改名，仅把它接收的信号源从"orchestrator 拼"改为"Layer 1 输出"。
- **Joi 产品层 impact**：无直接影响；产品层不消费此层输出。

English:

- **Responsibility**: map Layer 1 signals plus candidate records (if any) to decision states (today: `MemoryUseMode`); pure functions; side-effect free; unit-testable.
- **Inputs**: `AffectiveSignalSnapshot`, optional `MemoryRecord`, optional routing-side safety state.
- **Outputs**: `MemoryUseModeDecision` (exists) plus possible future additional policy states (such as `responseStanceDecision`, still living in this layer).
- **HIMO Core Runtime impact**: the current implementation is already the GAP-10 resolver; vNext does not rename it — it only changes its signal source from "orchestrator-assembled" to "Layer 1 output".
- **Joi product layer impact**: none directly; the product layer does not consume this layer's output.

### 5.4 Layer 3 — Memory & Safety Mediation Layer / 记忆与安全中介层

中文：

- **职责**：长程记忆（hydrate / write / retrieve）+ surfacing 时刻的安全闸 + 安全边界中介；当前由 GAP-08 + GAP-09 + safety-fallback state 共同承担。本层是 vNext 中最重的一层，因为它直接决定"哪条记忆能进入此轮 LLM 上下文"。
- **输入**：候选 records、Layer 2 决策（per-record `MemoryUseMode`）、persistence 状态。
- **输出**：surfacing verdict（已有）、过滤后的 record 集合、内部 `memory_surfacing_verdict` 事件流。
- **HIMO Core Runtime impact**：GAP-11 即将加入此层，作为 telemetry / safety evaluation 子层（详见 §9）。
- **Joi 产品层 impact**：无直接暴露；`memoryUseMode` / `memory_surfacing_verdict` 严格保持 in-process。

English:

- **Responsibility**: long-range memory (hydrate / write / retrieve) plus the surfacing-time safety gate plus the safety-boundary mediator; carried today jointly by GAP-08, GAP-09, and the safety-fallback state. This is the heaviest layer in vNext because it directly decides "which memory may enter this turn's LLM context".
- **Inputs**: candidate records, Layer 2 decisions (per-record `MemoryUseMode`), persistence state.
- **Outputs**: surfacing verdict (exists), filtered record set, the internal `memory_surfacing_verdict` event stream.
- **HIMO Core Runtime impact**: GAP-11 will join this layer as a telemetry / safety-evaluation sub-layer (see §9).
- **Joi product layer impact**: no direct exposure; `memoryUseMode` and `memory_surfacing_verdict` remain strictly in-process.

### 5.5 Layer 4 — Expression Intent Layer / 表达意图层

中文：

- **职责**：在 LLM token 串生成完成或流式生成期间，把"应表达什么"抽象为结构化 intent，而非自由文本。Intent 不替代 LLM；intent 是 LLM 输出之外的、独立的、provider-中立的"意图骨架"。
- **输入**：Layer 2 决策 + Layer 3 过滤后 context + LLM 返回的内容标签（不是 prompt 内部状态）。
- **输出**：`ExpressionIntent`（内部类型）—— 至少含 `stance`（如 `stable_support` / `empathic_staying` / `explicit_boundary` / `silent_presence`）、`pacing_hint`、`acknowledgement_hint`，可观察、可单测。
- **HIMO Core Runtime impact**：当前未实现；本 memo 仅建立位置坑位，实施不在本 memo 范围。
- **Joi 产品层 impact**：产品层订阅此层输出后再做 voice 调色 / pause 调节 / 视线 / avatar pose。**这是 HIMO Core Runtime 与 Joi 应用层之间的唯一对接面**。

English:

- **Responsibility**: while or after the LLM emits its token stream, abstract "what should be expressed" into a structured intent rather than free-form text. The intent does not replace the LLM; the intent is an independent, provider-neutral "intent skeleton" alongside the LLM output.
- **Inputs**: Layer 2 decision + Layer 3-filtered context + LLM-emitted content tags (not the LLM's internal prompt state).
- **Outputs**: `ExpressionIntent` (internal type) — minimally containing `stance` (e.g. `stable_support` / `empathic_staying` / `explicit_boundary` / `silent_presence`), `pacing_hint`, `acknowledgement_hint`, observable, unit-testable.
- **HIMO Core Runtime impact**: not implemented today; this memo only establishes the slot, implementation is out of scope.
- **Joi product layer impact**: the product layer subscribes to this layer's output and then handles voice tinting / pause shaping / gaze / avatar pose. **This is the single interface surface between HIMO Core Runtime and the Joi application layer.**

### 5.6 Layer 5 — Product Renderer Layer / 产品渲染层

中文：

- **职责**：把 `ExpressionIntent` + LLM 文本转成 Unity 动画 + TTS 音频 + UI 状态。Joi 的"她在这里"、"温柔但清醒"、"语气节奏 / 停顿 / 视线"等产品感知都由此层完成。
- **输入**：Layer 4 输出 + Joi 人格脚本 + Unity preset + TTS vendor 配置。
- **输出**：用户可感知的多模态体验。
- **HIMO Core Runtime impact**：**不属于** HIMO Core Runtime；明确归 Joi 产品层。
- **Joi 产品层 impact**：本层即为 Joi 应用层的"舞台"。

English:

- **Responsibility**: turn `ExpressionIntent` + LLM text into Unity animation + TTS audio + UI state. Joi's "she is here", "gentle but lucid", "voice cadence / pauses / gaze" — every user-perceived product effect is finalized here.
- **Inputs**: Layer 4 output + Joi persona scripts + Unity presets + TTS vendor configuration.
- **Outputs**: the multimodal experience the user perceives.
- **HIMO Core Runtime impact**: **does not belong** to HIMO Core Runtime; firmly attributed to the Joi product layer.
- **Joi product layer impact**: this layer *is* the "stage" of the Joi application.

---

## 6. Layer Impact Decomposition / 层级影响分解

中文：本节按 owner 要求，把每条架构断言显式归属于"HIMO Core Runtime impact"或"Joi 产品层 impact"。

English: Per the owner's requirement, this section explicitly attributes each architectural assertion to either "HIMO Core Runtime impact" or "Joi product layer impact".

### 6.1 HIMO Core Runtime impact / 落在 HIMO Core Runtime 的影响

中文：

- Affective signal processing：从 orchestrator 拆出，集中到 Layer 1。
- `memoryUseMode` 决策：留在 Layer 2，按现状（GAP-10 resolver）继续演进。
- Surfacing verdict：留在 Layer 3，按现状（GAP-09 firewall）继续演进。
- `memory_misuse_count`（GAP-11 入口）：归入 Layer 3 的 telemetry / safety evaluation 子层（§9）。
- Safety boundary：留在 Layer 3 与 Layer 2 的共同边界；`firewalled` 仍严格 safety-bounded（DEC-055 约束不变）。
- Response stance（决策侧）：归入 Layer 2 的扩展槽位；不是 Joi 人格台词。
- Expression intent：归入 Layer 4，结构化、provider 中立、不依赖 LLM 内部权重。

English:

- Affective signal processing: factor out of the orchestrator into a centralized Layer 1.
- `memoryUseMode` resolution: stays at Layer 2; continues evolving from the current GAP-10 resolver.
- Surfacing verdict: stays at Layer 3; continues evolving from the current GAP-09 firewall.
- `memory_misuse_count` (GAP-11 entry point): joins Layer 3 as a telemetry / safety-evaluation sub-layer (§9).
- Safety boundary: lives at the joint boundary of Layers 2 and 3; `firewalled` remains strictly safety-bounded (the DEC-055 constraint is unchanged).
- Response stance (the decision side): joins Layer 2 as an extension slot; this is not a Joi persona script.
- Expression intent: joins Layer 4; structured, provider-neutral, does not depend on LLM internal weights.

### 6.2 Joi product layer impact / 落在 Joi 产品层的影响

中文：

- Presence experience（"她在这里"）：产品层在 Layer 4 输出之上做综合表达。
- Voice / pause / gaze / expression rendering：产品层在 Layer 5 完成。
- Joi 人格台词与语用风格：产品层维护，HIMO 不替它写。
- TTS vendor 选择 / Unity avatar preset / UI 设计：产品层职责。
- 用户层不暴露内部 WEM 术语 / `memoryUseMode` 字面量 / `memory_surfacing_verdict` 事件 / surfacing scores —— 这些都是 in-process 内部信号；产品层不应翻译它们给用户听。

English:

- Presence experience ("she is here"): the product layer composes the final expression on top of Layer 4 output.
- Voice / pause / gaze / expression rendering: completed at Layer 5 in the product layer.
- Joi's persona lines and pragmatic style: maintained by the product layer; HIMO does not write them on its behalf.
- TTS vendor selection / Unity avatar presets / UI design: product-layer responsibility.
- The user layer must not expose internal WEM terminology / the `memoryUseMode` literal / the `memory_surfacing_verdict` event / surfacing scores — these are in-process internal signals; the product layer must not translate them aloud to the user.

### 6.3 Joint / boundary concerns / 边界共担

中文：

- LLM provider 的接入：HIMO Core Runtime 提供 provider-中立 seam，但具体 provider 选择（OpenRouter / Anthropic / OpenAI / 本地）属于 Joi 产品层 + 运维。
- 真实用户数据 / 实测 / pilot：完全属于 Joi 产品层与 Doc 27 测量流程。
- 标定（calibration）：HIMO Core Runtime 暴露可标定槽位与单测；标定数据由 Joi 应用层 / 测量层提供。

English:

- LLM provider integration: HIMO Core Runtime provides a provider-neutral seam, but actual provider selection (OpenRouter / Anthropic / OpenAI / local) is shared between the Joi product layer and operations.
- Real user data / live testing / pilot: entirely owned by the Joi product layer and the Doc 27 measurement workflow.
- Calibration: HIMO Core Runtime exposes calibratable slots and unit tests; calibration data is supplied by the Joi product / measurement layer.

---

## 7. Internal Contracts / 内部契约（draft，非实施）

中文：本节列出 vNext 各层之间预期的 internal contracts。仅用于沟通，不是实施 spec。任何字段的最终类型签名要由后续 design memo 与 DEC 决定。

English: This section sketches the internal contracts expected between vNext layers. It is for communication only, not an implementation spec. Final type signatures for every field will be decided by follow-on design memos and DECs.

### 7.1 Layer 1 → Layer 2 contract / 第一层向第二层的契约

中文：

- `AffectiveSignalSnapshot`（建议字段）：
  - `currentUserText: string | undefined`（现有）
  - `fragileTextAnchorsHit: readonly string[]`（即 GAP-10 v1 锚词命中清单，从 resolver 上移到 Layer 1）
  - `coarseLabel: string | undefined`（启发式，未来可由真实分类器替换）
  - `intensityProxy: number | undefined`（启发式 0..1 浮点）
  - `recentWindow: readonly string[] | undefined`
  - `interruptionRecent: boolean`（来自 InterruptionManager）
  - `producedAtMs: number`
- 该 snapshot 是 immutable；Layer 2 不能修改它。

English:

- `AffectiveSignalSnapshot` (suggested fields):
  - `currentUserText: string | undefined` (exists today)
  - `fragileTextAnchorsHit: readonly string[]` (the GAP-10 v1 anchor-hit list, lifted from the resolver up into Layer 1)
  - `coarseLabel: string | undefined` (heuristic; future-replaceable by a real classifier)
  - `intensityProxy: number | undefined` (heuristic 0..1 float)
  - `recentWindow: readonly string[] | undefined`
  - `interruptionRecent: boolean` (from `InterruptionManager`)
  - `producedAtMs: number`
- The snapshot is immutable; Layer 2 must not mutate it.

### 7.2 Layer 2 → Layer 3 contract / 第二层向第三层的契约

中文：当前已经存在的 `MemoryUseModeDecision = { mode, reason, inputsObserved }` 已是合理形态，无需变更；vNext 仅把它来源从 orchestrator 拼装变成 Layer 1 → Layer 2 流式。

English: The existing `MemoryUseModeDecision = { mode, reason, inputsObserved }` is already a reasonable shape and does not need to change; vNext only changes its source from "orchestrator-assembled" to "Layer 1 → Layer 2 streaming".

### 7.3 Layer 3 → Layer 4 contract / 第三层向第四层的契约

中文：现有的 `SurfacingVerdict` + 过滤后的 record 集合 + `memory_surfacing_verdict` 事件流即为本契约最小形态。新增 telemetry / safety evaluation 子层（GAP-11）后，`memory_misuse_count` 应作为同级 sibling 输出，不应成为 verdict 字段（避免污染 GAP-09 schema）。

English: The existing `SurfacingVerdict` + the filtered record set + the `memory_surfacing_verdict` event stream form this contract's minimum shape. After the telemetry / safety-evaluation sub-layer is added (GAP-11), `memory_misuse_count` should be a sibling output, not a verdict field (to avoid polluting the GAP-09 schema).

### 7.4 Layer 4 → Layer 5 contract / 第四层向第五层的契约

中文：

- `ExpressionIntent`（建议字段）：
  - `stance: "stable_support" | "empathic_staying" | "explicit_boundary" | "silent_presence" | "neutral_continue"`
  - `pacing_hint: "slower" | "normal" | "faster" | undefined`
  - `acknowledgement_hint: "soft_ack" | "explicit_recall_avoid" | undefined`
  - `produced_at_ms: number`
- 这是 HIMO Core Runtime 暴露给 Joi 产品层的**唯一**对接面（除已有的事件流 / 状态 / LLM token 流）。
- intent 不携带 `memoryUseMode` 字面量、不携带 `memory_surfacing_verdict`、不携带 surfacing 分数。这些信号在 intent 之前已经被消化为 stance。

English:

- `ExpressionIntent` (suggested fields):
  - `stance: "stable_support" | "empathic_staying" | "explicit_boundary" | "silent_presence" | "neutral_continue"`
  - `pacing_hint: "slower" | "normal" | "faster" | undefined`
  - `acknowledgement_hint: "soft_ack" | "explicit_recall_avoid" | undefined`
  - `produced_at_ms: number`
- This is the **single** interface surface that HIMO Core Runtime exposes to the Joi product layer (alongside existing event streams / state / LLM token stream).
- The intent does not carry the `memoryUseMode` literal, does not carry `memory_surfacing_verdict`, does not carry surfacing scores. These signals are digested into the stance before the intent is produced.

### 7.5 What does NOT belong in any contract / 哪些不属于任何契约

中文：

- VAD 向量；HIMO Core Runtime vNext 不引入。
- LLM provider 内部权重 / prompt 内部状态。
- Unity 渲染指令；属于 Layer 5。
- TTS vendor 调用 SDK 字段；属于 Layer 5。
- Joi 人格台词模板；属于 Joi 产品层。
- 任何"暴露给用户解释"的内部术语。

English:

- VAD vectors; HIMO Core Runtime vNext does not introduce them.
- LLM provider internal weights / prompt internal state.
- Unity rendering instructions; these belong in Layer 5.
- TTS vendor SDK fields; these belong in Layer 5.
- Joi persona script templates; these belong in the Joi product layer.
- Any internal term intended to be "explained to the user".

---

## 8. Risk Assessment / 风险评估

### 8.1 What we should NOT do now / 现在不应做的事

中文：以下五件事是 Walla WEM 蓝图直接或间接建议的，但 vNext 第一阶段**不应**着手；理由分别给出。

1. **训练自有 VAD 编码器（Affective Processing Engine）**。
   - 风险：需要标注数据、模型评估闸门、模型部署链路、版本管理；HIMO 当前阶段尚无任何一项。
   - 一旦上线一个不可校准的 VAD 模型，会让 Layer 1 输出的可解释性低于现在的"启发式锚词命中"。
2. **MoE 多模态融合（Cognitive-Feeling Fusion Layer）**。
   - 风险：架构复杂度高、需要"高质量多模态对话数据"、运维成本巨大。
   - 在 GAP-09 / GAP-10 v1 启发式都尚未标定的情况下，引入 MoE 等于在没校准的输入上叠加更不透明的合成器。
3. **Disentangled Personality Subnetworks**。
   - 风险：与"provider 中立"原则直接冲突，会把 HIMO 锁死在某一类开放权重 LLM 上。
   - Joi 人格不应靠 LLM 内部权重去维护；应在 Layer 4 expression intent + Layer 5 产品层处理。
4. **多模态 affect 训练数据采集 / 标注流程**。
   - 风险：触及真实用户数据，会涉及隐私、合规、知情同意，以及大量伦理评估。
   - 现阶段的 v1 启发式在设计上就是"不依赖训练数据也能立起来"。
5. **把 Multimodal Emotion Renderer 写进 runtime**。
   - 风险：渲染细节会反向影响 Layer 4 expression intent 的字段设计，把 Joi 产品层"舞台"决策灌回 runtime 核心。
   - 应保持 Layer 4 是 runtime 的最后一公里；Layer 5 是产品层的第一公里。

English: The following five things are directly or indirectly suggested by the Walla WEM blueprint, but vNext's first phase **should not** undertake them; reasons follow.

1. **Train a proprietary VAD encoder (Affective Processing Engine)**.
   - Risk: requires labeled data, a model-evaluation gate, a model-deployment pipeline, and versioning; HIMO has none of these today.
   - Shipping an uncalibrated VAD model would make Layer 1 outputs *less* interpretable than the current heuristic-anchor-hit list.
2. **MoE multimodal fusion at the Cognitive-Feeling Fusion Layer**.
   - Risk: high architectural complexity, hunger for "high-quality multimodal dialogue data", heavy operational burden.
   - With GAP-09 / GAP-10 v1 heuristics still uncalibrated, introducing MoE means stacking a less transparent synthesizer on top of uncalibrated inputs.
3. **Disentangled Personality Subnetworks**.
   - Risk: direct conflict with the "provider-neutral" principle; would lock HIMO into a specific class of open-weight LLMs.
   - Joi's persona should not be maintained inside LLM internal weights; it belongs to Layer 4 expression intent + Layer 5 product layer.
4. **Multimodal affect training-data collection / labeling pipeline**.
   - Risk: touches real user data; pulls in privacy, compliance, informed consent, and heavy ethics review.
   - The v1 heuristic at this stage is *designed* to stand up without training data.
5. **Writing the Multimodal Emotion Renderer into the runtime**.
   - Risk: rendering details would reverse-pressure the Layer-4 expression-intent schema, pulling Joi product-layer "stage" decisions back into the runtime core.
   - Layer 4 must remain the runtime's last mile; Layer 5 is the product layer's first mile.

### 8.2 What we should do now / 现在应该做的事

中文：

- **架构 seam 优先 / models 后置**：先把 Layer 1 / Layer 2 / Layer 3 / Layer 4 的边界写下来、用最小启发式实现、用单测护城河保护，再在未来分阶段把启发式替换为模型。
- **GAP-11 必须成为 Layer 3 telemetry / safety evaluation 子层的入口**而非孤立计数器（详见 §9）。
- **延续 v1 启发式的"未标定 / 可关闭"立场**：默认 `JOI_SURFACING_GATE_ENABLED=false` 不变；任何 calibration 都在 design memo 与 official measurement 路径下推进。
- **保留 in-process 内部信号边界**：`memoryUseMode` / `memory_surfacing_verdict` / surfacing scores 不进入对外协议；Layer 4 的 `ExpressionIntent` 也只通过 in-process 接口暴露，不进 `ServerMessage` / Unity 协议。

English:

- **Seams first, models later**: write down the boundaries of Layer 1 / Layer 2 / Layer 3 / Layer 4, implement them with minimal heuristics, protect them with unit tests, and replace heuristics with models in later phases.
- **GAP-11 must become the entry point to the Layer-3 telemetry / safety-evaluation sub-layer**, not a standalone counter (see §9).
- **Keep the "uncalibrated / switchable" v1 stance**: the default `JOI_SURFACING_GATE_ENABLED=false` is unchanged; any calibration moves through a design memo plus the official-measurement path.
- **Preserve the in-process internal-signal boundary**: `memoryUseMode` / `memory_surfacing_verdict` / surfacing scores do not enter any external protocol; Layer 4's `ExpressionIntent` is exposed only through in-process interfaces, never via `ServerMessage` / Unity protocol.

### 8.3 Architecture-compatibility-first principle / 架构兼容优先原则

中文：本 memo 的核心立场可归纳为一句话：**先架构兼容，后模型替换**。架构 seam 一旦立稳，未来无论是把 Layer 1 换成真实 affect 分类器、还是把 Layer 2 扩到更细的感受语义、还是把 Layer 4 从启发式 stance 换成生成式 intent，**都不需要重写 Layer 3 / Layer 5**。这是 vNext 的全部价值。

English: The core stance of this memo can be summarized in one line: **architecture compatibility first, model replacement second**. Once the architectural seams are firm, swapping Layer 1 for a real affect classifier, extending Layer 2 with finer feeling semantics, or replacing Layer 4 with a generative intent — none of these will require rewriting Layer 3 or Layer 5. This is the entire point of vNext.

---

## 9. Relationship with GAP-11 / 与 GAP-11 的关系

### 9.1 Reframing / 重新定位

中文：GAP-11（`memory_misuse_count` runtime emitter）当前在 Doc 28 中以"runtime emitter"形态登记。本 memo 主张：**GAP-11 不应只是一个零散计数器**；它应被视为 Layer 3（Memory & Safety Mediation）的 **Runtime Telemetry / Safety Evaluation 子层**的入口。该子层的产物之一是 `memory_misuse_count`，但产物清单可以扩展。

English: GAP-11 (`memory_misuse_count` runtime emitter) is registered in Doc 28 today as a "runtime emitter". This memo argues: **GAP-11 should not be a standalone counter**; it should be treated as the entry point of the **Runtime Telemetry / Safety Evaluation sub-layer** within Layer 3 (Memory & Safety Mediation). One product of this sub-layer is `memory_misuse_count`, but the product list is extensible.

### 9.2 Required inputs / 必须消费的输入

中文：GAP-11 sub-layer 应消费下列已有信号（来自 GAP-09 / GAP-10）：

- `memory_surfacing_verdict` 事件流（来自 GAP-09）。
- `verdict.allowed`（GAP-09）。
- `verdict.reason`（GAP-09，五种 reason）。
- `verdict.scores.timingFitScore` / `emotionalSafetyScore` / `combinedScore` / `scoreSchemaVersion`（GAP-09）。
- `MemoryUseModeDecision.mode` / `reason` / `inputsObserved`（GAP-10）。
- 未来的 `AffectiveSignalSnapshot`（Layer 1 上线后）。

English: The GAP-11 sub-layer should consume the following existing signals (from GAP-09 / GAP-10):

- The `memory_surfacing_verdict` event stream (from GAP-09).
- `verdict.allowed` (GAP-09).
- `verdict.reason` (GAP-09; the five-way reason enum).
- `verdict.scores.timingFitScore` / `emotionalSafetyScore` / `combinedScore` / `scoreSchemaVersion` (GAP-09).
- `MemoryUseModeDecision.mode` / `reason` / `inputsObserved` (GAP-10).
- The future `AffectiveSignalSnapshot` (once Layer 1 is in place).

### 9.3 Required outputs / 期望产出

中文：

- `memory_misuse_count`（per session / per turn / aggregate）—— Doc 27 PPR 评分需要的最小列。
- 其它候选 telemetry 产物（远期，不在 GAP-11 第一阶段）：surfacing reason 分布、cautious / firewalled mode 触发率、resolver inputsObserved 命中分布；这些都是为 calibration 服务的内部 metric，不暴露给用户。

English:

- `memory_misuse_count` (per session / per turn / aggregate) — the minimal column needed for Doc 27 PPR scoring.
- Other candidate telemetry products (longer-term, not in GAP-11's first phase): the surfacing-reason distribution, cautious / firewalled trigger rates, the resolver `inputsObserved` hit distribution; these are internal calibration metrics, not exposed to users.

### 9.4 Must-not / GAP-11 一定不要做的事

中文：

- 不要把 `memory_misuse_count` 暴露给 `ServerMessage` / WebSocket / Unity envelope。
- 不要把 `memory_surfacing_verdict` 转出给外部（DEC-054 不退役）。
- 不要让 `memory_misuse_count` 决定 surfacing 行为本身（它是观测，不是控制）；surfacing 决策权仍在 GAP-09 / GAP-10。
- 不要让 GAP-11 实现 inline 进 `MemoryFirewall` / `MemoryUseModeResolver`；它应是独立 sub-module（具体边界由 GAP-11 design memo + 单独 DEC 决定）。

English:

- Do not expose `memory_misuse_count` to `ServerMessage` / WebSocket / Unity envelope.
- Do not forward `memory_surfacing_verdict` outward (DEC-054 is not retired).
- Do not let `memory_misuse_count` decide surfacing behavior itself (it is observation, not control); surfacing decisions remain with GAP-09 / GAP-10.
- Do not implement GAP-11 inline inside `MemoryFirewall` / `MemoryUseModeResolver`; it should be an independent sub-module (the precise boundary will be decided by the GAP-11 design memo plus a separate DEC).

### 9.5 Pre-requisite for GAP-11 implementation / GAP-11 实施前提

中文：GAP-11 实施需要至少满足以下三项：

1. 一份 GAP-11 design memo（沿用 Doc 35 / Doc 36 模板），明确事件订阅 seam、聚合粒度、字段 schema、retention、关闭策略。
2. 一份 DEC-056（或下一个空号），授权 GAP-11 的 frozen path 修改与 allowlist 文件。
3. Doc 27 / Doc 28 / Doc 36 状态相应更新；`JOI_SURFACING_GATE_ENABLED` 默认仍 `false`。

English: GAP-11 implementation requires at least the following three preconditions:

1. A GAP-11 design memo (using the Doc 35 / Doc 36 template) specifying the event-subscription seam, aggregation granularity, field schema, retention, and shut-down strategy.
2. A DEC-056 (or whatever is the next free number) authorizing the GAP-11 frozen-path modifications and the corresponding allowlist file.
3. Corresponding status updates in Doc 27 / Doc 28 / Doc 36; `JOI_SURFACING_GATE_ENABLED` default stays `false`.

---

## 10. Boundary with Joi Application Layer / 与 Joi 应用层的边界

中文：本节把"哪些是 HIMO Core Runtime 不替 Joi 决定的事"列清，以便未来 Joi 产品 PRD 与 HIMO Core Runtime design memo 不会互相侵权。

English: This section enumerates "things HIMO Core Runtime does not decide on Joi's behalf", so that future Joi product PRDs and HIMO Core Runtime design memos do not encroach on each other.

### 10.1 HIMO Core Runtime 不决定 / what HIMO Core Runtime does NOT decide

中文：

- Joi 应该说什么台词、用什么语气、几句话停顿。
- TTS 音色（nova / 其他）、TTS provider 切换。
- Unity avatar 的体型 / 服装 / 视线轨迹。
- "她在这里"是怎样被用户感知的（产品体验）。
- "Joi 是温柔但清醒的"这一人格基调的 prompt 写法。
- 用户能不能看到 / 听到 Joi 的内部状态（runtime 默认全部 in-process；产品层若想做调试视图，需独立 design memo + 独立 DEC + 不进生产默认）。

English:

- What lines Joi should say, in what tone, with what pauses.
- TTS voice timbre (nova / others), TTS provider switching.
- The Unity avatar's body shape / clothing / gaze trajectory.
- How "she is here" is perceived by the user (product experience).
- The prompt-writing of the "gentle but lucid" persona register.
- Whether the user can see / hear Joi's internal state (the runtime keeps everything in-process by default; if the product layer wants a debug view, it requires its own design memo + its own DEC + must not be on by default in production).

### 10.2 Joi 应用层不决定 / what the Joi application layer does NOT decide

中文：

- 是否应该 surface 一条敏感记忆（Layer 3 决定）。
- `memoryUseMode` 当前是什么（Layer 2 决定）。
- 是否该进入 silent_presence / explicit_boundary（Layer 4 通过 stance 决定）。
- 是否启用 `JOI_SURFACING_GATE_ENABLED`（HIMO Core Runtime + governance 决定，Joi 产品发布流程消费）。
- 是否记录 / 聚合 `memory_misuse_count`（Layer 3 telemetry / safety evaluation 子层决定）。

English:

- Whether a sensitive memory should be surfaced (decided at Layer 3).
- What `memoryUseMode` is right now (decided at Layer 2).
- Whether to enter silent_presence / explicit_boundary (decided at Layer 4 through stance).
- Whether to enable `JOI_SURFACING_GATE_ENABLED` (decided by HIMO Core Runtime + governance; consumed by the Joi product release process).
- Whether to record / aggregate `memory_misuse_count` (decided by the Layer-3 telemetry / safety-evaluation sub-layer).

### 10.3 Bilateral edge / 双向交接面

中文：HIMO Core Runtime 与 Joi 产品层只通过两类接口交流：

1. **Layer 4 → Layer 5 的 `ExpressionIntent` 输出**（结构化 stance + pacing + acknowledgement hints）。
2. **既有 in-process 事件 / 状态 / LLM token 流**（不变）。

任何"产品层希望直接订阅 `memoryUseMode`"或"产品层希望直接订阅 surfacing scores"的需求都属于**架构反向耦合**，应被拒绝；如果有合理需要，应在 Layer 4 expand 出新的 `stance` / `hint` 字段，而不是把内部信号拉出对外。

English: HIMO Core Runtime and the Joi product layer talk through only two kinds of interface:

1. **The `ExpressionIntent` output from Layer 4 → Layer 5** (structured stance + pacing + acknowledgement hints).
2. **Existing in-process events / state / LLM token streams** (unchanged).

Any need for "the product layer to subscribe to `memoryUseMode` directly" or "the product layer to subscribe to surfacing scores directly" is **architectural reverse coupling** and must be refused; if there is a legitimate need, expand new `stance` / `hint` fields at Layer 4 instead of leaking internal signals outward.

---

## 11. Open Questions / 未解决问题

中文：本节登记本 memo 不收尾、留给后续 design memo 与 owner 决策的开放问题。

English: This section registers open questions that this memo does not close, leaving them for follow-on design memos and owner decisions.

- **Q1**：Layer 1 affect classifier 的 v2 应该是基于规则、基于小模型、还是基于 LLM 副流？现阶段保持 v1 启发式即可，但 v2 替换路径需要单独 memo。

  Q1: Should Layer 1's v2 affect classifier be rule-based, small-model based, or an LLM side-stream? Today's v1 heuristic is sufficient, but the v2 replacement path needs its own memo.

- **Q2**：Layer 4 `ExpressionIntent.stance` 的最终枚举应包含多少状态？本 memo 给出 5 种作为讨论起点，正式 schema 由 Layer 4 design memo 决定。

  Q2: How many states should Layer 4's `ExpressionIntent.stance` enum eventually contain? This memo lists five as a starting point; the final schema is decided in the Layer-4 design memo.

- **Q3**：GAP-11 `memory_misuse_count` 的"misuse"定义是什么？候选定义：(a) `verdict.allowed === false` 的次数；(b) `cautious / firewalled` mode 命中次数；(c) 仅 `low_emotional_safety` reason 命中次数。GAP-11 design memo 必须明确选择并解释。

  Q3: What is the definition of "misuse" for GAP-11's `memory_misuse_count`? Candidate definitions: (a) the count of `verdict.allowed === false`; (b) the count of `cautious / firewalled` mode hits; (c) only the count of `low_emotional_safety` reason hits. The GAP-11 design memo must choose explicitly and explain.

- **Q4**：v1 fragile-text 锚词表（12 条）的 calibration 路径是什么？候选：人工标注小集 + 单测、Doc 27 实测样本回灌、纯模型替换。

  Q4: What is the calibration path for the v1 fragile-text anchor list (12 entries)? Candidates: human-labeled small set + unit tests, Doc 27 live-sample replay, or pure model replacement.

- **Q5**：`firewalled` 触发条件应否在未来加入 LLM 内容审核 hook？现阶段答案是"不应"；但若产品层在 Joi 应用层提出明确需求，应单独评估。

  Q5: Should `firewalled` trigger conditions add an LLM content-moderation hook in the future? Today's answer is "no"; but if the product layer presents an explicit need, it should be evaluated separately.

- **Q6**：Layer 4 `ExpressionIntent` 该不该被持久化？候选：完全不持久化、只持久化 stance 转移序列、全量持久化。隐私约束由 Joi 产品层决定。

  Q6: Should Layer 4's `ExpressionIntent` be persisted at all? Candidates: never persisted, only the stance-transition sequence persisted, fully persisted. Privacy constraints are decided by the Joi product layer.

- **Q7**：`RoutingContext.memoryUseMode` 字面量当前留 `"normal"`，未接 GAP-10 resolver。是否需要单独立一票把它接线？该 ticket 必须发新 DEC 触及 `src/routing/**`。

  Q7: The `RoutingContext.memoryUseMode` literal is left at `"normal"` today and is not wired to the GAP-10 resolver. Should a separate ticket wire it? Such a ticket would require a new DEC touching `src/routing/**`.

- **Q8**：vNext 是否需要一个单独的 schema 版本号（如 `runtimeSchemaVersion`）？GAP-09 已有 `scoreSchemaVersion: "gap09-v1"`，本 memo 建议沿用 per-sublayer 版本号策略而不是顶层全局版本号。

  Q8: Does vNext need a separate schema version (e.g. `runtimeSchemaVersion`)? GAP-09 already has `scoreSchemaVersion: "gap09-v1"`; this memo suggests sticking to per-sub-layer version numbers rather than a top-level global version.

---

## 12. Implementation Order Recommendation / 实施顺序建议

中文：本节给出 vNext 实施顺序的方向性建议。**这是建议，不是 PR 列表，不是 schedule**。任何具体实施都要先发各自 design memo + DEC。

English: This section gives a directional recommendation for the vNext implementation order. **It is a recommendation, not a PR list, not a schedule.** Any concrete implementation must first issue its own design memo plus DEC.

1. **Phase A：seam 形成期（架构兼容优先）**
   - GAP-11 design memo + DEC + 实施（Layer 3 telemetry / safety evaluation 子层入口）。
   - v1 fragile-text 锚词 calibration design memo（不动 GAP-09 阈值）。
   - Layer 1 `AffectiveSignalSnapshot` 的最小启发式实现 design memo。

   Phase A: seam-formation phase (architecture compatibility first).
   - GAP-11 design memo + DEC + implementation (entry point to the Layer-3 telemetry / safety-evaluation sub-layer).
   - A calibration design memo for the v1 fragile-text anchor list (without touching GAP-09 thresholds).
   - A design memo for the minimal heuristic implementation of Layer 1's `AffectiveSignalSnapshot`.

2. **Phase B：意图层启动**
   - Layer 4 `ExpressionIntent` design memo（schema + 与 Joi 产品层的最终对接面）。
   - Joi 产品层 PRD 增补：Layer 5 如何消费 `ExpressionIntent`（这是产品层任务，不在本 memo 范围）。

   Phase B: intent-layer kickoff.
   - A Layer 4 `ExpressionIntent` design memo (schema + the final interface surface to the Joi product layer).
   - A Joi product PRD addendum: how Layer 5 consumes `ExpressionIntent` (this is a product-layer task, out of scope for this memo).

3. **Phase C：标定 / 测量**
   - 在 Doc 27 / Doc 36 / Doc 28 框架下做 calibration / measurement；本 memo 不安排具体计划，由测量层负责。

   Phase C: calibration / measurement.
   - Conduct calibration / measurement under the Doc 27 / Doc 36 / Doc 28 framework; this memo does not schedule specifics, the measurement layer owns this.

4. **Phase D（远期，非本阶段）：模型替换**
   - 若 Phase A-C 后 v1 启发式仍是瓶颈，再启动模型替换 design memo（Layer 1 affect classifier、Layer 2 多状态扩展）。
   - 在此之前不应触碰重模型工作。

   Phase D (long-term, not now): model replacement.
   - Only after Phases A-C, if the v1 heuristic is still the bottleneck, launch a model-replacement design memo (Layer 1 affect classifier, Layer 2 multi-state extension).
   - No heavy-model work should be touched before then.

中文：每个 phase 之间没有强时序，仅有依赖关系。

English: There is no strict ordering between phases — only dependency relations.

---

## 13. Frozen-Path Implications / 冻结路径影响

中文：本 memo **完全无 src 改动 / tests 改动 / scripts 改动 / DEC 创建 / DEC 退役**。本 memo 的撰写本身不需要任何 frozen exception；commit 仅触及一份新增 Docs 文件，不触及任何 frozen path。

English: This memo introduces **no src changes, no tests changes, no scripts changes, no DEC creation, no DEC retirement**. The act of authoring this memo requires no frozen exception; the commit touches only one newly added Docs file and no frozen path.

中文：未来 vNext 任何具体实施都会触及 frozen path（`src/memory/**`、`src/orchestrator/duplexOrchestrator.ts` 等），届时由各自的 design memo + DEC 单独申请；本 memo 不预先批准任何此类工作。

English: Any concrete vNext implementation in the future will touch frozen paths (`src/memory/**`, `src/orchestrator/duplexOrchestrator.ts`, etc.), and will be authorized by its own design memo + DEC at that time; this memo pre-approves none of that work.

---

## 14. Layer Positioning Recap / 层级定位回顾

中文：本 memo 全部内容都属于 **HIMO Core Runtime** 层的架构方向讨论（与 Layer 5 = Joi 产品层的接口面除外）。除了 §10.1 显式列出的 Joi 产品层职责外，本 memo 不替 Joi 应用层做任何决策。Joi 是 HIMO Core Runtime 的**第一个**产品验证载体；未来如果出现第二个产品（同样消费 HIMO Core Runtime 输出，但人格 / 渲染 / 用例不同），本 memo 提出的五层架构应同样适用，runtime 核心不需要为新产品改动。

English: All content in this memo lives in the architectural-direction discussion of the **HIMO Core Runtime** layer (except where it touches the interface surface to Layer 5 = the Joi product layer). Apart from the Joi product-layer responsibilities explicitly listed in §10.1, this memo makes no decisions on the Joi application layer's behalf. Joi is the **first** product verification vehicle for HIMO Core Runtime; should a second product (consuming the same HIMO Core Runtime output, but with a different persona / renderer / use case) appear in the future, the five-layer architecture proposed here should apply unchanged — the runtime core would not need to be modified for the new product.

---

## 15. Non-implication Restatement / 非蕴含重申

中文：本 memo 不蕴含以下任何一项：

- Doc 27 §3.3 已 passed。
- Round-2A 已 completed。
- 已对 §3.3 执行 official run。
- Joi 已 production-ready。
- GAP-11 已 RESOLVED。
- VAD / MoE / personality subnetwork 已被采纳。
- Walla WEM 蓝图已被全文吸收。
- Walla WEM 蓝图本体（`Docs/Manus_Reports/...`）的处理已决定。
- DEC-053 / DEC-054 / DEC-055 已退役。
- `JOI_SURFACING_GATE_ENABLED` 已在生产打开。
- vNext 任何具体实施已被批准。
- 任何 PR / 任何 src 改动 / 任何测试改动已发生。

English: This memo does NOT imply any of the following:

- Doc 27 §3.3 has passed.
- Round-2A has completed.
- An official run has been executed against §3.3.
- Joi is production-ready.
- GAP-11 is RESOLVED.
- VAD / MoE / personality subnetworks have been adopted.
- The Walla WEM blueprint has been absorbed in full.
- A decision has been made on the disposition of the Walla WEM blueprint file itself (`Docs/Manus_Reports/...`).
- DEC-053 / DEC-054 / DEC-055 have been retired.
- `JOI_SURFACING_GATE_ENABLED` has been turned on in production.
- Any concrete vNext implementation has been authorized.
- Any PR / any src change / any tests change has occurred.

---

## 16. Change Log / 变更记录

| Date | Version | Change |
| --- | --- | --- |
| 2026-05-17 | v0.1 | Initial draft. Architecture direction memo for HIMO Core Runtime vNext. References (but does not modify or track) the external Walla WEM technical blueprint authored by Manus AI on 2026-05-12 located at `Docs/Manus_Reports/`. Bilingual: Chinese-first paragraph followed by English-corresponding paragraph throughout. Sections covered: §0 metadata with status `Operational · Architecture Direction Memo · Pre-implementation · Non-frozen · NOT implementation approval`; §1 Layer Positioning (HIMO Core Runtime vs Joi product application); §2 Purpose & Scope (in scope / out of scope explicit); §3 critical reading of Walla WEM (which ideas to absorb, which to defer); §4 mapping current GAP-08 / GAP-09 / GAP-10 implementation onto WEM concepts (the "natural alignment" thesis); §5 proposed vNext five-layer architecture (Affective Signal / Feeling-Policy State / Memory & Safety Mediation / Expression Intent / Product Renderer); §6 layer impact decomposition (HIMO Core Runtime impact vs Joi product layer impact); §7 internal-contract draft (non-implementation); §8 risk assessment (no heavy models / no MoE / no VAD training now; seams first, models later); §9 GAP-11 reframing (entry point to the Layer-3 telemetry / safety-evaluation sub-layer, not a standalone counter; explicit input list and output list and must-not list); §10 boundary with Joi application layer (what the runtime does NOT decide; what the product layer does NOT decide; bilateral edge); §11 open questions Q1–Q8; §12 implementation-order recommendation (Phase A seams; Phase B intent layer; Phase C calibration; Phase D long-term model replacement); §13 frozen-path implications (none for this memo); §14 layer-positioning recap (Joi as the first product verification vehicle for HIMO Core Runtime); §15 non-implication restatement; §16 this change log. No code written. No DEC created. No frozen-path authorization requested. DEC-053 / DEC-054 / DEC-055 not retired. GAP-11 not started. Walla WEM blueprint file not modified, not tracked, not archived. `JOI_SURFACING_GATE_ENABLED` default unchanged at `false`. |

---

*End of document.*
