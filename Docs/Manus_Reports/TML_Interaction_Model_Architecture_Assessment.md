# TML 交互模型与 HIMO Core Runtime 架构适配性评估报告

## 一、核心发现摘要

Thinking Machines Lab (TML) 最新发布的交互模型（TML-Interaction-Small）代表了实时多模态模型的一种激进范式：**端到端原生微轮询（Micro-turn）架构** [1]。通过深入分析其技术规格与 Joi 项目当前的 HIMO Core Runtime，得出以下核心结论：

1. **架构哲学的根本冲突**：TML 交互模型消除了 VAD（语音活动检测）和显式的对话管理，采用连续的 200ms 微轮询输入输出。这与 HIMO Core Runtime 严密的五层架构（基于 VAD 切分、显式的情感加工与认知仲裁层）存在本质冲突。
2. **"双模型协同"的启示**：TML 采用"前端实时交互模型 + 后台异步推理模型"的双轨架构 [1]。这一设计与 HIMO 现有的 `primary_dialogue` 和 `escalation_utility` 路由逻辑高度契合，为 HIMO 的异步任务处理提供了可借鉴的模式。
3. **适配性结论**：TML-Interaction-Small 现阶段**极度不适合**作为 HIMO Core Runtime 的底层替换引擎。它的黑盒化交互逻辑会直接架空 HIMO 的情感仲裁（Emotion Authority）和记忆使用模式（MemoryUseModeResolver）等核心资产。

## 二、TML 交互模型核心技术解析

TML 交互模型试图打破传统的"轮询式（Turn-based）"人机交互瓶颈，其核心技术创新点包括：

### 1. 时间对齐的微轮询（Micro-turns）
传统模型（如现有的 GPT-4o 或 Claude 3.5）将输入和输出扁平化为线性 token 序列。TML 模型则以 200ms 为一个时间窗口，将连续的音频、视频和文本输入拆分为微轮询流 [1]。模型同时摄取 200ms 的输入并生成 200ms 的输出，从而实现了真正的"边听边说"和"边看边说"。

### 2. 无编码器早期融合（Encoder-free early fusion）
为降低延迟，TML 放弃了使用庞大的独立音频或视频编码器。音频作为 dMel 特征直接通过轻量级嵌入层输入，图像则切分为 40x40 的 patch 通过 hMLP 编码 [1]。这种极简的预处理使得多模态信息的融合更加高效。

### 3. 彻底消除 VAD 与显式对话管理
在 TML 的架构中，打断、沉默、附和（backchannel）都成为了模型上下文的原生部分 [1]。模型隐性地跟踪说话人的状态，决定何时插话或保持沉默，彻底淘汰了外部的 VAD 组件和状态机。

### 4. 惊人的低延迟指标
在 FD-bench v1 基准测试中，TML-Interaction-Small 的轮询延迟仅为 **0.40秒**，显著低于 GPT-realtime-2.0 (minimal) 的 1.18秒和 Gemini-3.1-flash-live 的 0.57秒 [1]。

## 三、HIMO Core Runtime 架构对照分析

HIMO Core Runtime（截至 v0.15.x）的设计哲学与 TML 截然不同。通过比对 `src/orchestrator/turnController.ts` 和 `src/providers/interfaces.ts`，我们可以清晰地看到两者的鸿沟。

### 1. 交互原语：连续流 vs. 显式回合
*   **TML 架构**：200ms 连续流，无显式回合边界。
*   **HIMO 架构**：强依赖 VAD 触发的显式回合（Turn）。`turnController.ts` 明确定义了 `turn_started`、`speech_started`、`speech_ended` 等离散事件。HIMO 需要明确的回合结束（`isSpeechEnd`）来生成 `UserStateVector` 和 `EmotionHypothesis`，这是其情感加工引擎（Affective Processing Engine）的基础。

### 2. 情感控制权：隐性生成 vs. 显式仲裁
*   **TML 架构**：模型的语气、停顿和插话时机完全由模型内部权重隐性决定。
*   **HIMO 架构**：严格的五层控制。如 Doc 37 所述，HIMO 必须保持核心推理引擎的主导权。Layer 2（Feeling / Policy State Layer）和 Layer 3（Memory & Safety Mediation）必须能够强行干预模型的行为。如果采用 TML，这些精心设计的规则（如 GAP-09 的情感安全闸门、GAP-10 的记忆使用模式）将无处安放。

### 3. 双模型协同的契合点
这是两者唯一的架构共鸣点。TML 提出了"实时交互模型负责前台响应，异步后台模型负责深度推理"的设计 [1]。
HIMO 目前在 `providers/interfaces.ts` 和 `stateAwareRouter.ts` 中已经具备了 `primary_dialogue`、`escalation_dialogue` 和 `utilityLlm` 的角色划分。未来，HIMO 可以借鉴 TML 的思路，让轻量级的流式模型处理简单的附和（backchannel）和情绪安抚，同时将复杂的记忆检索和逻辑推理异步下放给深思模型（如 Claude-3.5-Sonnet），并在结果返回时平滑地融入对话流。

## 四、战略建议

基于上述评估，针对 Joi 项目提出以下建议：

1. **坚决拒绝端到端交互模型**：与之前对 GPT-Realtime-2 的评估结论一致，TML-Interaction-Small 会导致 HIMO Core Runtime 被架空。Joi 的核心资产是其受控的情感状态机，绝不能让渡给黑盒的端到端模型。
2. **坚持现有的链式管线（Chained Pipeline）**：继续优化现有的 ASR -> LLM -> TTS 管线。将优化重点放在 TTS 供应商的替换上（解决 GAP-07），而不是试图重构底层的交互原语。
3. **借鉴异步后台设计**：在后续的迭代中，探索如何在 HIMO 中实现真正的"边想边说"。可以在前端保持轻量级的填充词（Pause Fillers）生成，同时在后台异步调用强推理模型，这不需要重构底层的 VAD 机制。
4. **保持对微轮询技术的观望**：TML 的 200ms 微轮询在降低延迟方面表现优异。虽然目前不适合引入 HIMO，但如果未来出现支持细粒度外部干预（如允许在微轮询级别注入情感约束张量）的开源微轮询模型，可以重新评估。

## 五、参考文献

[1] Thinking Machines Lab. "Interaction Models: A Scalable Approach to Human-AI Collaboration". Thinking Machines Lab Blog, May 11, 2026. URL: https://thinkingmachines.ai/blog/interaction-models/
