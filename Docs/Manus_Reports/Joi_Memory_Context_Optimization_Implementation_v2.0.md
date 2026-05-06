# Joi 项目记忆系统防上下文爆炸实施方案 (v2.0 修订版)

> **文档定位**：基于开源项目 Hermes Agent 的"四层记忆与主动凝练"机制，结合 Joi 项目现有的 `MemoryManager` 架构，以及最新的**《核心 API 成本优化方案 (v1.0)》**，重新评估并定义的 Phase 2 记忆系统实施方案。
> **修订背景**：最新成本分析指出，LLM 成本仅占总 API 预算的 0.6%，而多模态感知（Vision，占 47%）与表达（TTS，占 30%）占据了近 80% 的成本。因此，记忆系统的设计约束从**"极致节省 LLM Token"**转向了**"如何更好地配合本地化/低频化多模态路由"**。

---

## 一、架构映射的重新评估与调整

在 v1.0 方案中，我们严格限制了 Working Memory 的 Token 数以控制 LLM 成本。基于新的成本结构，LLM Token 不再是最紧缺的资源，但**为了保护 Prompt Cache 并避免多模态上下文污染**，Hermes 的四层记忆机制依然适用，只是约束重点发生了转移。

### 1. Working Memory (工作记忆) -> Ephemeral Context
**职责**：维持当前对话的连贯性。
**修订后限制**：
- **放宽对话轮数限制**：不再死板限制为最近 5 轮，可以根据对话密度适当放宽至 10-15 轮，因为 LLM 成本极低（$0.15/1M tokens for GPT-4o-mini）。
- **多模态状态的解耦注入（核心修订）**：根据新方案，"高频情绪轮询"将由本地轻量级模型（MediaPipe + Mini-Xception）处理。这意味着 Working Memory 将高频接收到本地模型传来的面部表情数据（如 `user_emotion: "smiling", confidence: 0.85`）。
- **缓存保护策略**：这些高频本地多模态状态**绝对不能**写入常驻系统提示词，必须作为临时上下文（Ephemeral Context）附加在每轮输入前，否则会彻底破坏 LLM 的 Prompt Cache。

### 2. Profile Memory (用户画像) -> Frozen System Prompt
**职责**：Joi 对用户的核心认知（称呼、关键偏好、绝对雷区）。
**修订后限制**：
- **保持硬性字数限制**：依然维持 **800 字符**的硬顶。这不仅是为了节省 Token，更是为了防止大模型在过长的画像中"迷失重点"（Lost in the Middle），确保 Joi 的回应始终符合核心产品哲学。
- **注入时机**：在 Session 开始时冻结。

### 3. Episodic Memory (情节记忆) -> SQLite + FTS5 Retrieval
**职责**：记录"发生了什么"（具体事件、过去的话题）。
**修订后限制**：
- 维持本地 SQLite + FTS5 的检索方案。
- **与云端 Vision 模型的协同**：当用户触发低频的复杂场景分析（如"看看我房间乱不乱"），路由系统会调用 Gemini 2.5 Flash。此时，Episodic Memory 应能检索并注入相关的历史视觉记忆摘要（如"用户上周房间也很乱"），辅助 Gemini 进行连贯的视觉回答。

### 4. Procedural Memory (程序性记忆) -> Skill-based Routing
**职责**：记录"如何应对特定场景"（如深度安抚策略）。
**维持原判**：外挂为 Markdown 技能文件，按需加载。

---

## 二、主动凝练机制的架构确认

为了维持 Profile Memory 的 800 字符上限，`MemoryManager` 的工具化改造方案依然完全有效，且在新的成本结构下执行得更加从容。

### 核心接口与工作流复用

```typescript
// src/memory/MemoryManager.ts
export class MemoryManager {
  private readonly PROFILE_CHAR_LIMIT = 800;

  public async mutateMemory(action: {
    type: "add" | "replace" | "remove";
    target: "profile" | "relationship";
    newContent?: string;
    oldTextSubstring?: string; 
  }): Promise<{ success: boolean; error?: string; currentUsage: number }> {
    // 拒绝超限写入，强制要求模型使用 replace 动作进行凝练
  }
}
```
**评估结论**：LLM 成本极低，使得我们可以更频繁地让 Utility 模型在后台调用 `mutateMemory` 进行记忆整理，而无需过度担心整理操作本身的 API 费用。

---

## 三、异步压缩与多模态 Handoff 实施路径

根据最新成本方案，Utility 模型的调用成本几乎可以忽略不计。因此，异步压缩的触发策略可以更加积极。

### 3.1 触发条件 (Periodic Nudge)
1. **对话空闲期**：用户超过 5 分钟未回复。
2. **Session 结束时**。
3. **多模态状态显著跃迁时（新增）**：当本地视觉模型检测到用户情绪发生长时段的显著改变（如从"持续焦虑"转为"平静"），触发一次异步凝练。

### 3.2 多模态 Session Handoff 生成

Handoff 摘要必须将本地视觉模型收集的情绪数据纳入考量。

```typescript
// src/orchestrator/SessionConsolidator.ts

export class SessionConsolidator {
  public async generateHandoff(sessionId: string, transcript: string[], localVisionStats: any): Promise<void> {
    const prompt = `
      你是一个记忆整理助手。请审视以下刚结束的对话记录，以及本地视觉模型统计的用户情绪分布。
      
      【本地视觉统计】：
      - 焦虑表情占比：${localVisionStats.anxious_ratio}%
      - 笑容占比：${localVisionStats.smile_ratio}%
      
      请提取并生成：
      1. 本次会话的主题。
      2. 结合视觉统计，给出用户真实的情绪状态摘要。
      3. 任何需要更新到长期偏好的事实（调用 memory 工具）。
      4. 下次见面时可以自然提起的"引子"（Handoff Anchor）。
    `;

    const result = await this.utilityProvider.completeSummary(prompt, transcript);
    await this.memoryManager.saveHandoff(sessionId, result.handoffAnchor);
  }
}
```

---

## 四、修订版总结：向多模态协同演进

最新的成本分析报告彻底改变了 Joi 项目的优化重心。LLM 不再是成本瓶颈，真正的瓶颈是云端 Vision 和 TTS。

因此，《记忆系统防上下文爆炸实施方案》的终极目标，从单纯的**"压缩文本 Token"**，进化为**"如何通过优雅的上下文管理，支撑本地高频感知与云端低频感知的混合架构"**：

1. **缓存保护**：将本地 MediaPipe 高频输出的情绪状态严格限制在临时上下文中，绝不污染系统提示词，保护 LLM 缓存。
2. **积极凝练**：利用廉价的 LLM 算力，更积极地在后台运行主动凝练逻辑（`replace` 动作），维持 Profile Memory 的精简。
3. **多模态 Handoff**：将会话结束时的文本摘要与本地视觉统计相结合，生成更具"具身智能"感知的跨会话连续性线索。
