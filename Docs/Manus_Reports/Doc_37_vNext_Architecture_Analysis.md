# HIMO Affective Runtime vNext (Doc 37) 架构分析与建议报告

**作者**: Manus AI
**日期**: 2026-05-17
**基线**: Joi_Prototype `HEAD` 包含 `Docs/37_HIMO_Affective_Runtime_Architecture_vNext.md`

## 1. 核心设计归纳总结

Doc 37 是一份极具战略价值的方向性备忘录，其核心在于确立了 **HIMO Core Runtime** 与 **Joi 产品应用层** 的严格边界，并提出了一个务实且渐进的 **五层架构（Five-layer Architecture）**。

### 1.1 严格的边界划分
文档开篇即确立了最重要的一条红线：HIMO Core Runtime 是产品中立的情感中枢，负责信号处理、记忆决策和表达意图；而 Joi 仅仅是该 Runtime 的第一个应用层载体，负责具体的音色、动画、UI 及最终的用户体验。这种解耦避免了产品层需求（如特定语气、动作）反向污染底层决策逻辑。

### 1.2 五层架构概览
Doc 37 将现有的启发式实现（GAP-08/09/10）自然延伸为五层模型：
1. **Layer 1 - Affective Signal Layer**: 提取并聚合多模态感知信号（目前仅为文本锚词），输出 `AffectiveSignalSnapshot`。
2. **Layer 2 - Feeling / Policy State Layer**: 将信号转化为决策状态（如 `MemoryUseMode`）。
3. **Layer 3 - Memory & Safety Mediation Layer**: 结合长程记忆进行安全与过滤仲裁，输出 `SurfacingVerdict`。
4. **Layer 4 - Expression Intent Layer**: 将抽象的心理状态转化为结构化的表达意图（如 `stance`、`pacing_hint`）。
5. **Layer 5 - Product Renderer Layer**: 属于 Joi 产品层，将意图渲染为 Unity 动画和 TTS 语音。

### 1.3 务实的实施策略："先架构兼容，后模型替换"
文档明确拒绝了立即引入复杂的 VAD 模型或 MoE（混合专家模型）融合，主张先用现有的启发式规则稳固各层之间的契约（Internal Contracts），确保信号单向流动（Layer 1 → 5）。只有当架构缝隙（Seam）建立且启发式成为明显瓶颈后，才考虑逐步替换为真实模型。

---

## 2. 评估与建议

### 2.1 工程可行性：极高
**评价**：Doc 37 的实施策略极其克制和务实。它没有要求推翻现有代码，而是将现有的 `memoryUseModeResolver` 和 `MemoryFirewall` 直接映射到 Layer 2 和 Layer 3。拒绝在当前阶段引入 VAD 模型训练和 MoE，精准地避开了团队当前缺乏标注数据和模型评估链路的短板。
**建议**：
- **强化单测护城河**：在构建 Layer 1 到 Layer 4 的契约时，应优先编写针对各层接口的 Mock 测试，确保层级间的单向数据流不被破坏。
- **GAP-11 的平滑接入**：赞同将 GAP-11 作为 Layer 3 的遥测子层。建议在设计 GAP-11 时，采用非阻塞的异步事件总线（Event Bus）模式订阅 `memory_surfacing_verdict`，确保遥测不增加核心链路的延迟。

### 2.2 架构合理性：优秀，但需警惕 Layer 4 膨胀
**评价**：三层分离（感知、状态、意图）的逻辑非常清晰，有效防止了 LLM 黑盒化。信号单向流动的原则保证了系统的可审计性（Auditability）。
**建议**：
- **细化 Layer 4 (Expression Intent) 的职责边界**：Layer 4 极易成为"垃圾桶"。如果产品层需要极度细腻的情感表达，Layer 4 的 `stance` 枚举可能会无限膨胀。建议在 Layer 4 Design Memo 中严格限制意图的颗粒度，保持其"骨架"性质，将微调（如具体的停顿毫秒数、微表情编号）坚决推给 Layer 5。
- **数据不可变性（Immutability）**：建议在代码层面强制各层之间传递的 Snapshot 和 Decision 对象为只读（如使用 TypeScript 的 `Readonly<>` 或 `Object.freeze`），从物理上杜绝反向耦合。

### 2.3 产品方向：为多模态和多角色铺平了道路
**评价**：将 HIMO Core Runtime 抽象出来，意味着 Joi 只是一个 Skin。这为未来开发不同性格、不同用途（如更严厉的教练、更中性的助理）的陪伴 AI 提供了底层支持。
**建议**：
- **加速 TTS 瓶颈突破**：既然架构上已经明确了 Layer 5 的职责，团队应认识到当前的中文 TTS 情感天花板（GAP-07）是 Layer 5 的问题，而非 Core Runtime 的问题。应集中资源在 Layer 5 寻找更优的 TTS 供应商或自研轻量级语音合成模型，而不是在 Layer 2/3 修改 Prompt。
- **适时启动多模态信号收集规划**：虽然当前不训练 VAD 模型，但可以开始在产品端（Layer 5）被动收集（需用户授权）语音语调特征数据，为未来 Layer 1 的模型化演进积累"高质量多模态对话数据"。

## 3. 结论

Doc 37 是一份清醒、克制且架构审美极高的设计文档。它成功地将外部 WEM 理论的精华（三层分离）与项目现状（缺乏重模型支撑）结合，给出了"先缝合架构，后升级引擎"的最佳实践。团队应尽快推进 Phase A 的 Seam 形成期，特别是完成 GAP-11 的设计与实施。
