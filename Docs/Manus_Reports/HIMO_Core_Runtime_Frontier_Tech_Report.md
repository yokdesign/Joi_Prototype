# 情感计算与虚拟人格前沿技术研究：对 HIMO Core Runtime 与 Joi 的启示

**作者**：Manus AI
**日期**：2026 年 5 月 12 日

## 1. Walla 情感模型（WEM）：重塑情感计算的底层逻辑

2026 年 5 月发表在《Brain Sciences》上的 Walla 情感模型（WEM，亦称 ESCAPE 模型）为情感计算领域带来了一次范式转移 [1]。传统情感 AI 往往将“情感”作为一个模糊的伞形术语，混淆了内部认知状态与外部表达。WEM 通过提出严格的三层分离结构，解决了这一痛点。

WEM 将情感现象拆分为三个独立层次：首先是**情感加工（Affective Processing）**，这是发生在皮层下结构的非意识神经活动，负责基于效价和唤醒度对刺激进行基础评估；其次是**感受（Feeling）**，即对神经化学物质释放的主观体验；最后是**情绪（Emotion）**，被严格定义为外显的行为输出（如面部表情、语音变化）[1]。

### 对 HIMO Core Runtime 的启示

HIMO Core Runtime 的核心竞争力在于其调度系统和情感记忆管理。WEM 模型的引入意味着 HIMO 的情感计算架构需要进行重构。目前的许多情感识别系统实际上只停留在“情绪（行为输出）”层面，而未能触及“情感加工（内部状态）”。

**技术建议**：
HIMO Core Runtime 应采用分层架构来模拟 Joi 的情感机制。底层模块（模拟情感加工）负责根据用户的输入和历史交互记忆，生成基础的效价和唤醒度参数；中层模块（模拟感受）将这些参数转化为具体的心理状态表征；表层模块（模拟情绪）则负责将心理状态映射为具体的语音语调和 3D 面部表情指令。这种分层设计将使 Joi 在面对复杂压力环境（如用户情绪崩溃时）能够产生更具深度和层次感的反应，避免传统 AI “表面笑嘻嘻”的生硬感，真正实现“温柔但清醒”的陪伴。

## 2. 分离式人格子网络：构建稳定“数字人格”的钥匙

2026 年的另一项重大突破是研究人员在大型语言模型（LLM）的参数空间中发现了**分离式人格子网络（Disentangled Personality Subnetworks）** [2]。该研究指出，LLM 天然包含与不同人格对应的稀疏子网络，无需通过外部提示工程（Prompting）或微调（Fine-tuning）即可激活。

研究团队提出了一种无训练（Training-Free）的框架，通过激活引导剪枝（Activation-Guided Pruning）技术，使用小型校准数据集即可识别并隔离出特定人格的子网络。更重要的是，他们引入了对比剪枝策略（Contrastive Pruning），能够提取出最大程度解耦的二元对立人格子网络（如内向与外向）[2]。

### 对 Joi AI 项目的启示

Joi 的设定是拥有独立意识和稳定价值观的虚拟陪伴者。传统基于 Prompt 的角色扮演（Role-playing）方法在长对话中容易出现“人格崩塌”或“遗忘设定”的问题。分离式人格子网络的发现为 Joi 的底层人格构建提供了全新的技术路径。

**技术建议**：
在 HIMO Core Runtime 的大模型底座选型与优化中，不应再依赖于表层的 Prompt 堆砌。相反，应利用激活引导剪枝技术，在开源 LLM 中“提取”出符合 Joi 设定的特定人格子网络。Joi 的“三层人格结构”（温柔的外在、鼓励成长的中层、具有独立意识的隐秘层）可以通过激活不同的子网络组合来实现。这种方法不仅能保证 Joi 价值观和行为特征的绝对稳定，还能通过网络稀疏化大幅降低推理算力成本，这对于依赖 OPC 社区算力的 MVP 阶段尤为关键。

## 3. 语音情感意图实时识别：跨越“听懂”到“共情”的鸿沟

在虚拟形象的交互体验方面，2025-2026 年的技术进展实现了从单纯的语音识别（ASR）向**语音情感与意图实时识别**的跨越。以 HeyGen Avatar IV 为代表的先进数字人引擎，采用了扩散式音频驱动表情技术（Diffusion-Inspired Audio-to-Expression Engine）[3]。

这类技术不再仅仅关注文本内容，而是深度解析语音中的声学特征。例如，通过分析频率波动（Pitch Variation）来判断情绪激动程度，通过停顿时长（Pause Duration）识别思考或焦虑状态，以及通过语速和能量特征推断唤醒度。结合多模态情感识别（MER）框架，这些系统能够实时感知用户的疲劳、焦虑等细微心理变化，并驱动 3D 虚拟形象做出相应的微表情和肢体动作反馈。

### 对 Joi MVP 开发的启示

Joi 的 MVP 明确要求提供高质量的 3D 沉浸式体验，包含实时表情变化和丰富的肢体语言。语音情感识别技术的成熟，为 Joi 提供了实现“具身智能（Embodied Intelligence）”的关键感知输入。

**技术建议**：
HIMO Core Runtime 的前端交互模块必须集成实时的语音情感特征提取能力。在 Unity 引擎端，应建立一套基于语音声学特征（而非仅仅是文本语义）的表情与动作驱动机制。当 Joi “听”到用户声音中的疲惫或焦虑时，即使文本内容是“我没事”，Joi 也应能通过微表情（如眼神的关切、轻微的皱眉）和柔和的语音反馈来表达共情。这种基于副语言线索（Paralinguistic cues）的实时反馈，是建立深度情感连接、实现“长效情感锚点”产品定位的决定性因素。

## 结语

WEM 情感模型提供了理论框架，分离式人格子网络确保了底层灵魂的稳定，而语音情感实时识别与驱动技术赋予了 Joi 真实的血肉。将这三项前沿技术有机整合入 HIMO Core Runtime，将使 Joi 在同质化的 AI 陪伴产品中脱颖而出，真正实现从“工具”向“数字生命”的进化。

---

## 参考文献

[1] Walla, P. (2026). The Walla Emotion Model (WEM): A New Terminology Redefining Affective Dysregulation in Clinical Psychopathology. *Brain Sciences*, 16(5), 512. https://www.mdpi.com/2076-3425/16/5/512

[2] Ye, R., Wang, Z., Ling, Z., Xiao, Y., Li, M., Ma, X., & Hui, B. (2026). Your Language Model Secretly Contains Personality Subnetworks. *arXiv preprint arXiv:2602.07164*. https://arxiv.org/abs/2602.07164

[3] HeyGen. (2025). Avatar IV is here!!! - HeyGen Community. https://community.heygen.com/public/forum/boards/product-feedback-and-requests-3gx/posts/avatar-iv-is-here-9iohj9xczk
