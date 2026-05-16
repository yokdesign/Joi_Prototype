# HIMO Core Runtime 情感加工引擎（Affective Processing Engine）工作原理深度分析

**编制日期**：2026年5月16日
**项目名称**：HIMO / Joi 情感陪伴 AI
**编制人**：Manus AI

> **摘要**：本报告深度剖析 Joi 项目 HIMO Core Runtime 中“情感加工引擎（Affective Processing Engine）”的工作原理。结合 Walla Emotion Model (WEM) 的神经科学理论与 Joi 当前 Phase 1 架构代码（v0.12.1），揭示其如何通过多维特征提取、快速轨道聚合以及 VAD 约束机制，构建出真实可信、边界清晰的底层情绪冲动，并指出现有系统的局限与未来演进方向。

---

## 1. 理论基础：Walla Emotion Model (WEM) 与三层架构

在传统的 AI 情感计算中，往往采用“输入文本 -> 映射情感标签 -> 输出表情”的单层黑盒架构。这种架构在处理复杂语境时极易产生机械感和误判。

Joi 项目的架构叙事引入了 Walla Emotion Model (WEM) [1] 的核心思想，将情感处理解耦为严格的三层结构：

1.  **情感加工（Affective Processing）**：对应大脑皮层下的古老结构。它是快速、非意识的神经评估，基于刺激的效价（Valence，愉悦/不快）和唤醒度（Arousal，强度）产生底层的“冲动”或“能量状态”。这是“大脑知道”某事好坏的瞬间，先于意识觉察。
2.  **感受（Feeling）**：对应大脑皮层的主观体验。这是对底层情感加工信号的意识化解释（如“我感到害怕”），融合了记忆、语境和人格。
3.  **情绪表达（Emotion）**：外显的行为输出。在 WEM 中，“情绪”被严格定义为向外界传递感受的信号（如“害怕的表情”或“急促的呼吸”），而不是内部状态本身。

**HIMO 情感加工引擎的定位**：它正是这三层架构中的**第一层**。它不负责理解复杂的文本逻辑，也不负责决定 Joi 最终该说什么，它的唯一职责是：**快速、高频地从多模态输入中提取底层的效价（Valence）与唤醒度（Arousal）冲动。**

---

## 2. 核心工作机制：从多源信号到 VAD 向量

在当前的 Joi Phase 1 实现中，情感加工引擎的逻辑主要集中在 `src/orchestrator/localStateExtractor.ts` 模块中。它并非一个黑盒的深度学习端到端模型，而是一个基于规则和启发式算法的特征聚合器。

### 2.1 多源信号提取

引擎首先从 `UserTurnState` 和 `CurrentTurnTranscript` 中提取多维度的底层特征 [2]：

*   **声学特征（Acoustic Features）**：
    *   `speech_energy`（语音能量）：直接映射为唤醒度（Arousal）的重要指标。能量越高，唤醒度越高。
    *   `pause_ratio`（停顿比例）：反映用户的流畅度。高停顿比例可能暗示低落、犹豫或认知负荷。
    *   推断出的 `speech_rate`（语速）和 `energy_level`（能量等级）。
*   **浅层文本特征（Shallow Text Features）**：
    *   通过正则匹配（如 `/累|难受|撑不住/`）快速捕捉明显的负面效价词汇。
    *   文本长度（映射为 `engagement` 投入度）。

### 2.2 聚合与 VAD 向量生成

提取出的特征被聚合为一个结构化的 `UserStateVector` 对象 [2]。这是情感加工引擎的核心输出，它包含：

*   **Valence（效价）**：根据浅层文本匹配结果，赋予正向（如 0.08）或负向（如 -0.38）的值。
*   **Arousal（唤醒度）**：通过归一化语音能量计算得出（例如 `Math.min(1, userTurnState.speech_energy / 4000)`）。
*   **Engagement（投入度）与 Attention（注意力）**：辅助指标。

**工作原理总结**：情感加工引擎将复杂的、非结构化的语音和文本流，降维压缩成一个低维的 VAD（Valence-Arousal）向量。这个向量代表了用户当前的“底层情绪底色”。

---

## 3. 架构协同：双轨异步与情感裁决

情感加工引擎生成的 `UserStateVector` 并不直接驱动 Joi 的嘴巴，而是作为关键输入，传递给下游的**情感裁决层（Emotion Authority）** [3]。

### 3.1 双轨异步处理（Dual-Track Asynchronous Processing）

Joi 的架构隐式地实现了一种“快慢双轨”机制 [4]：

*   **快速轨道（Fast Track）**：情感加工引擎提取出的低级信号（如 `speech_started`, `short_pause`），可以绕过大语言模型（LLM），直接触发 Joi 的“微动作”（Presence Micro-actions），如视线跟随（`soft_follow`）、轻微点头（`soft_nod`）或倾听姿态（`listen_hold`）。这极大地降低了交互延迟，增强了“在场感”。
*   **慢速轨道（Slow Track）**：LLM 接收完整的文本语义和 `UserStateVector`，进行深度的认知推理，生成具体的回复文本和最终的表情基调。

### 3.2 约束机制：解决“识别即表达”的机械感

在传统的单层架构中，如果用户输入“他就该倒霉，我希望他彻底完蛋”，系统可能仅仅因为文本缺乏明显的悲伤词汇，而将其错误归类为 `neutral`（中性）[5]。

**情感加工引擎的价值在于提供底层约束**。当用户以极高的语音能量（高 Arousal）和愤怒的语调（负 Valence）说出这句话时，情感加工引擎会输出一个强烈的 `[High Arousal, Negative Valence]` 向量。

当这个向量进入 Emotion Authority（感受层）时，它会对 LLM 的文本推理形成**硬约束**：在底层冲动为高唤醒+负效价的情况下，系统**绝对不允许**输出 `neutral` 或 `playful` 的情绪假设，而必须将其解释为 `anger` 或 `provocation`，进而触发 Joi “温柔但清醒”的边界防御状态（`warmly_bounded`）[3]。

---

## 4. 现状局限与演进方向

### 4.1 当前实现的局限性 (Phase 1 / Phase 2 P0)

1.  **规则驱动的脆弱性**：目前的 Valence 计算高度依赖正则匹配（RegEx），Arousal 计算仅依赖 `speech_energy`。这种启发式（Heuristic）方法在面对反讽、隐忍的哭腔或复杂的语气时容易失效。
2.  **缺乏真正的音频流式处理**：当前的特征提取是在用户一轮发言结束（Turn-based）后进行的，而非真正的毫秒级音频流（Audio Stream）持续特征提取 [4]。

### 4.2 未来演进方向 (Phase 3+)

根据 WEM 技术实现蓝图与内部评估报告 [6]，情感加工引擎的远期演进方向包括：

1.  **引入轻量级 VAD Encoder**：用一个基于 wav2vec 2.0 等架构微调的轻量级一维卷积神经网络（1D-CNN），替代现有的规则引擎。该网络将直接从原始音频波形中，以 <50ms 的延迟，连续输出高精度的 [V, A] 向量。
2.  **多模态融合门控（MoE Gating）**：当音频提取的 VAD（如哭腔）与文本语义（如“我没事”）发生冲突时，引入门控机制动态调整权重，使 Joi 能敏锐捕捉到用户试图掩饰的脆弱 [4]。

*注：上述演进方向涉及复杂的模型训练与部署，目前被明确排除在 Phase 2 P0 的实施范围之外，仅作为远期架构叙事存在。*

---

## 5. 结论

HIMO Core Runtime 的情感加工引擎是 Joi 实现“非机械化”情感陪伴的基石。它通过从多源信号中提取 VAD 底层冲动，为认知层提供了独立于文本语义的“情绪底色”约束。

这种设计不仅支撑了低延迟的微动作反馈（Fast Track），更重要的是，它从架构层面防止了 LLM 在复杂语境下的情绪误判，确保 Joi 始终维持“温柔但清醒”的核心人格设定。

---

## 参考文献

[1] Walla, P. (2026). The Walla Emotion Model | Encyclopedia MDPI. *Encyclopedia*. https://encyclopedia.pub/entry/58733
[2] Joi_Prototype Docs: `src/orchestrator/localStateExtractor.ts` (v0.12.1) - Feature Extraction and Vector Building.
[3] Joi_Prototype Docs: `Docs/04_Emotion_Authority.md` (v1.2) - Emotion Arbitration and Multi-Layer Structure.
[4] Joi_Prototype Docs: `Docs/31_WEM_Assessment_Extension_Dual_Track_and_Decay.md` (v0.1) - Dual-Track Async and MoE Fusion Assessment.
[5] Joi_Prototype Docs: `Docs/28_Phase2_P0_Runtime_Gaps.md` - GAP-03: EmotionAuthority Misclassification.
[6] Joi_Prototype Docs: `Docs/30_WEM_Affective_Architecture_Assessment.md` (v0.1) - WEM Mapping and Phased Roadmap.
