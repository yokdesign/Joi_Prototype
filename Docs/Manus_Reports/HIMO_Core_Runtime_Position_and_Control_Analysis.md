# HIMO Core Runtime 核心地位与控制权分析报告

**编制日期**：2026年5月16日
**项目名称**：HIMO / Joi 情感陪伴 AI
**编制人**：Manus AI

> **摘要**：本报告基于 Joi 项目冻结架构文档（v0.14.4）及相关技术规范，深度剖析 HIMO Core Runtime 在系统架构、控制权边界、知识产权（IP）及未来演进中的核心地位。分析表明，HIMO Core Runtime 不仅是情感计算的技术中枢，更是保障项目独立性、防范外部依赖风险的护城河。

---

## 1. 架构定位：HIMO Core Runtime 是什么？

在 Joi 项目中，HIMO Core Runtime 并非单纯的“对话大模型”或“语音生成器”，而是一个**跨层调度、情感仲裁与状态管理的中央状态机**。

根据项目架构规范（`Docs/03_State_Machine.md` 及 `WEM_Implementation_in_HIMO.md`），其核心架构可归纳为“三层分离”：

1. **情感加工引擎（Affective Processing Engine）**：基于 VAD（Valence-Arousal-Dominance）空间的快速轨道，处理多模态感官输入，生成底层情绪冲动。
2. **认知-感受融合层（Cognitive-Feeling Fusion Layer）**：结合大语言模型（LLM）、人格子网络（Persona Subnetworks）和长期记忆（Memory），将底层冲动转化为具体的主观感受。
3. **多模态情绪渲染器（Multimodal Emotion Renderer）**：将抽象心理状态翻译为具体的表现层指令（如微表情、视线、语音韵律）。

**结论**：HIMO Core Runtime 是连接感知（输入）与表达（输出）的**大脑皮层**，它定义了 Joi “温柔但清醒”的人格底色。

---

## 2. 控制权边界：Core Runtime vs. 表现层

在系统设计上，Joi 严格执行了**表现层隔离（Presentation Layer Isolation）**原则，这是确立 HIMO Core Runtime 绝对控制权的关键技术手段。

### 2.1 契约驱动的单向控制

根据 `src/contracts/sharedContractLayer.ts` 的定义，Agent Core 与 Unity 表现层之间通过 WebSocket 建立严格的单向消费契约（`PresentationSnapshot`）。

*   **Agent Core（控制方）**：拥有状态流转、情感判定、安全拦截的唯一决定权。它向表现层发送结构化的状态快照，包括 `duplex_state`、`emotion_state`、`safety_mode` 以及抽象的 `avatar_intent`（如 `gaze_mode`, `expression_preset`）。
*   **表现层（消费方）**：Unity 客户端或 Web 端被降级为纯粹的“渲染执行器”。它只能消费结构化指令，**绝对禁止反向定义 Agent Core 逻辑**（遵循 CODE_CHECKLIST 中的 `PL-04` 约束）[1]。

### 2.2 为什么必须坚持这种隔离？

1. **防范技术劫持**：如果允许表现层（如 Unity 动画状态机）反向干预情绪逻辑，系统的核心控制权将流失到前端开发团队或特定引擎中。
2. **多端平滑迁移**：将核心逻辑锁定在 Node.js 的 Agent Core 中，使得未来向 Web3D、AR/VR 甚至实体机器人（具身智能）迁移时，只需更换“渲染器”，核心大脑无需重写。

---

## 3. 外部依赖防御：为什么不能被端到端大模型（如 GPT-Realtime-2）架空？

在面对 OpenAI GPT-Realtime-2 等强大的端到端语音模型时，坚持 HIMO Core Runtime 的核心地位具有决定性的战略意义。

### 3.1 黑盒化导致的失控

端到端模型将 ASR、LLM、TTS 融为一体。如果全面采用，HIMO Core Runtime 将退化为一个简单的 API 转发器。
*   **情感失控**：无法精准控制 Joi 的 Arousal（唤醒度）上限，难以维持“温柔但清醒”的特定人格，容易出现过度拟合或情绪失控。
*   **记忆断层**：端到端模型内部的记忆管理（Context）不受 Joi 自身的 `MemoryManager` 强制凝练机制约束，长期陪伴中容易出现“失忆”或幻觉。

### 3.2 链式管线（Chained Pipeline）的防御价值

Joi 坚持使用“链式管线”（如 SenseVoice -> HIMO Core Runtime -> CosyVoice）：
*   **插拔自由**：任何一个环节（如 TTS 供应商不符合要求，见 GAP-07）都可以被独立替换，不会被单一巨头（如 OpenAI）技术绑定。
*   **合规审查**：在文本层进行拦截，是满足中国市场《人工智能拟人化互动服务管理暂行办法》等合规要求的唯一可靠手段。

---

## 4. IP 权属与核心资产保护

在融资和商业化语境下，HIMO Core Runtime 是公司最核心的知识产权（IP）。

根据 `附件B_IP权属清单及开源合规台账_v4.1.md` [2]：
*   **权属明确**：HIMO Core Runtime 的代码、架构设计及状态机逻辑，均明确归属于公司（垦沫人工智能）。
*   **资产隔离**：外部大模型（如 GPT-4o、Claude）只是被调用的“工具”，外部表现层（如 Unity 资产）可能包含第三方授权素材。唯有居于中间的 Core Runtime 是 100% 自研、完全受控的“数字资产”。

**结论**：失去对 Core Runtime 的控制，意味着 Joi 项目将沦为大厂 API 的“套壳”UI 界面，失去核心估值基础。

---

## 5. 总结与治理建议

HIMO Core Runtime 在 Joi 项目中不仅是技术引擎，更是**控制权枢纽**。

**治理建议：**
1. **死守 PL-04 约束**：在后续开发中，严禁任何将情绪判断逻辑下放至客户端或前端的表现层越权行为。
2. **警惕“伪 V1.0”提案**：对于试图引入端到端黑盒、越过当前冻结架构边界的外部提案（如 Doc 32 中指出的问题 [3]），必须坚决降级为“远期架构想象”，严禁其污染 Core Runtime 的纯洁性。
3. **强化内部记忆与状态管理**：持续优化 Core Runtime 内部的四层记忆系统与双轨异步推理，使其成为真正不可替代的“情感大脑”。

---

## 参考文献

[1] Joi_Prototype Docs: `CODE_CHECKLIST.md` (v0.12.1) - Section 7. Presentation Layer Isolation.
[2] Joi_Prototype Docs: `附件B_IP权属清单及开源合规台账_v4.1.md` - Core IP Ownership.
[3] Joi_Prototype Docs: `32_HIMO_Core_Runtime_v1_Architecture_Proposal_Review.md` - Boundary Conflicts and Governance.
