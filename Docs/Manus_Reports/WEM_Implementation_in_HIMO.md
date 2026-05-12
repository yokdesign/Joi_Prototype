# Walla 情感模型（WEM）在 HIMO Core Runtime 中的技术实现蓝图

**作者**：Manus AI
**日期**：2026 年 5 月 12 日

## 1. 架构重构：从单层映射到三层分离

传统的 AI 情感计算往往采用单层架构，直接将用户的输入文本映射为某种情绪标签（如“开心”、“悲伤”），然后驱动虚拟形象做出对应的表情。这种方式在面对复杂语境或压力测试时，容易显得生硬和虚假。

Walla 情感模型（WEM）提出了一种严格的三层分离架构：情感加工（Affective Processing）、感受（Feeling）和情绪表达（Emotion）[1]。将这一理念引入 HIMO Core Runtime，意味着我们需要彻底重构其情感调度系统，将其拆分为三个独立但协同工作的子系统。

### 1.1 模块一：情感加工引擎（Affective Processing Engine）

在 WEM 中，情感加工对应于大脑皮层下（Sub-cortical）的古老结构，负责快速、非意识地评估刺激的效价（Valence）和唤醒度（Arousal）[2]。

在 HIMO Core Runtime 中，这是一个运行在认知大模型（LLM）之外的轻量级、高频模块。
*   **输入**：多模态感知数据（如语音的频率波动、语速、文本的即时语义）。
*   **处理机制**：不进行复杂的逻辑推理，而是通过一个预训练的轻量级神经网络（如基于 VAD 空间的编码器），快速计算出当前交互状态的 **[V, A] 向量** [3]。
*   **输出**：底层的内稳态偏移信号（Homeostatic Shift），代表系统当前的“原始冲动”或“能量状态”。

### 1.2 模块二：认知-感受融合层（Cognitive-Feeling Fusion Layer）

这一层对应于 WEM 中的“感受（Feeling）”，即大脑皮层对底层情感加工信号的主观感知与解释。这是 HIMO Core Runtime 中最核心的逻辑枢纽，负责将底层的“冲动”与高层的“认知”进行融合。

*   **输入**：来自情感加工引擎的 [V, A] 向量，以及用户的具体对话内容。
*   **处理机制**：在此处引入**分离式人格子网络（Disentangled Personality Subnetworks）** [4]。LLM 根据当前激活的 Joi 人格子网络，结合长短期记忆（Memory），对底层的 [V, A] 向量进行“解释”。例如，当接收到高唤醒、负效价的底层信号时，如果当前语境是用户遇到了挫折，融合层会将其解释为“共情的担忧”，而不是“自身的愤怒”。
*   **输出**：结构化的心理状态对象（Psychological State Object），包含具体的感受标签、持续时间衰减系数等。

### 1.3 模块三：多模态情绪渲染器（Multimodal Emotion Renderer）

这是 WEM 定义的“情绪（Emotion）”层，即外显的行为输出。在 HIMO 架构中，它负责将抽象的心理状态转化为具体的感官刺激。

*   **输入**：来自融合层的结构化心理状态对象。
*   **处理机制**：结合 Unity 引擎的动画系统和语音合成（TTS）模块。对于语音，动态调整韵律（Prosody）、停顿（Pause）和语调（Tone）；对于视觉，生成微表情指令（如眉毛微蹙、视线转移）和肢体动作（如身体前倾）[5]。
*   **输出**：最终呈现给用户的 3D 虚拟形象表现和语音回复。

## 2. 数据流与实时推理管道设计

为了保证 Joi 在交互中的自然度和低延迟，HIMO Core Runtime 需要设计一条高效的异步推理管道。

### 2.1 双轨异步处理（Dual-Track Asynchronous Processing）

*   **快速轨道（Fast Track - 皮层下通路）**：专门处理音频的声学特征（如音高、能量）和视频的视觉特征。这一轨道不等待 LLM 的文本生成，直接通过轻量级模型持续更新底层的 [V, A] 状态，并实时驱动一些无意识的微表情（如眨眼频率变化、轻微的呼吸节奏调整）。
*   **慢速轨道（Slow Track - 皮层通路）**：负责文本语义的理解和回复生成。LLM 在生成回复时，会读取快速轨道当前维持的 [V, A] 状态，确保生成的文本内容与底层的“情绪底色”保持一致 [6]。

### 2.2 混合专家模型（MoE）的引入

在融合层，可以参考 MiSTER-E 架构 [7]，采用混合专家模型（MoE）来处理多模态输入的不确定性。当用户的语音特征（如明显带有哭腔）与文本内容（如“我没事”）发生冲突时，系统可以通过门控机制（Gating Mechanism）动态提高语音专家的权重，从而让 Joi 做出更符合真实情感状态的共情反应。

## 3. 核心代码结构示例 (Python 伪代码)

以下代码展示了 WEM 三层架构在 HIMO Core Runtime 中的核心控制流：

```python
class HIMOCoreRuntime:
    def __init__(self, persona_subnetwork):
        # 1. 情感加工引擎 (皮层下)
        self.affective_engine = AffectiveProcessingEngine()
        # 2. 认知-感受融合层 (皮层)
        self.cognitive_fusion = CognitiveFeelingFusion(persona_subnetwork)
        # 3. 多模态情绪渲染器 (行为输出)
        self.emotion_renderer = MultimodalEmotionRenderer()
        
        # 内部状态变量
        self.current_va_state = [0.0, 0.0] # [Valence, Arousal]

    def process_interaction(self, user_audio, user_text):
        # --- Fast Track: 情感加工 (Affective Processing) ---
        # 快速提取声学特征，更新底层的 VAD 状态 (非意识层面)
        acoustic_features = extract_prosody(user_audio)
        raw_impulse = self.affective_engine.evaluate_stimulus(acoustic_features, user_text)
        self.current_va_state = self.update_homeostasis(self.current_va_state, raw_impulse)
        
        # 触发即时的无意识微表情 (如被突然的声音惊吓)
        self.emotion_renderer.trigger_micro_expression(raw_impulse)

        # --- Slow Track: 感受生成 (Feeling) ---
        # LLM 结合当前的人格设定、对话上下文和底层的 VA 状态，生成主观感受和回复文本
        psychological_state, reply_text = self.cognitive_fusion.generate_feeling_and_response(
            user_text, 
            self.current_va_state, 
            memory_context=self.get_memory()
        )

        # --- Output: 情绪表达 (Emotion) ---
        # 将结构化的心理状态和文本转化为多模态输出指令
        render_instructions = self.emotion_renderer.synthesize_behavior(
            psychological_state, 
            reply_text
        )
        
        return render_instructions
```

## 4. 实施建议与挑战

1.  **VAD 空间的标定**：HIMO 团队需要构建一个符合 Joi 人格设定的 VAD（Valence-Arousal-Dominance）映射表。例如，Joi 的“唤醒度”上限应受到限制，以确保她始终保持“温柔但清醒”的基调，避免出现过度歇斯底里的反应。
2.  **算力分配优化**：情感加工引擎（快速轨道）必须极其轻量，建议采用小参数量的 CNN 或 RNN 模型部署在边缘端或本地，而将繁重的 LLM 认知推理（慢速轨道）放在 OPC 社区的云端算力节点上。
3.  **多模态对齐数据的匮乏**：训练能够精准融合声学特征与文本语义的 MoE 模型，需要大量高质量的多模态情感对话数据。这可能是项目初期面临的主要数据瓶颈。

---

## 参考文献

[1] Walla, P. (2026). The Walla Emotion Model (WEM): A New Terminology Redefining Affective Dysregulation in Clinical Psychopathology. *Brain Sciences*, 16(5), 512.

[2] Such, D. (2025). Sub-Cortical AI Model Design. Toward Motivated Machines. *Embedded AI*. https://medium.com/embedded-ai/sub-cortical-ai-model-design-ebb4618fa536

[3] Sun, L., et al. (2026). Valence-Arousal Subspace in LLMs: Circular Emotion Geometry and Multi-Behavioral Control. *arXiv preprint arXiv:2604.03147*.

[4] Ye, R., et al. (2026). Your Language Model Secretly Contains Personality Subnetworks. *arXiv preprint arXiv:2602.07164*.

[5] HeyGen. (2025). Avatar IV is here!!! - HeyGen Community. https://community.heygen.com/public/forum/boards/product-feedback-and-requests-3gx/posts/avatar-iv-is-here-9iohj9xczk

[6] Openomni: Advancing open-source omnimodal large language models with progressive multimodal alignment and real-time emotional speech synthesis. (2025). *NeurIPS 2025*.

[7] Dutta, S., et al. (2026). A Mixture-of-Experts Model for Multimodal Emotion Recognition in Conversations. *arXiv preprint arXiv:2602.23300*.
