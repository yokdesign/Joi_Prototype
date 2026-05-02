# 10_Memory_Architecture.md v1.1

## 1. 文档定位 / Document Purpose

`10_Memory_Architecture.md` 用于定义 Joi Phase 1 的**长期记忆架构**。  
它关注的不是“怎么多存一些文本”，而是“如何让关系连续性成立，同时不把用户变成被监控对象”。

`10_Memory_Architecture.md` defines the **long-term memory architecture** of Joi Phase 1.  
It is not about “storing more text,” but about making relational continuity real without turning the user into a surveilled object.

---

## 2. 记忆哲学 / Memory Philosophy

Joi 的记忆不是数据库功能，而是关系连续性的基础设施。  
Joi’s memory is not a database feature; it is the infrastructure of relational continuity.

它必须同时满足：  
It must satisfy all of the following:

- 她记得  
she remembers
- 她不会乱记  
she does not wildly misremember
- 她不会死记硬背  
she does not rigidly fossilize
- 她不会把阶段性脆弱永久化  
she does not permanently fix temporary vulnerability

### 核心结论 / Core Conclusion

Joi 的记忆目标不是“知道更多”，而是“记得得更像一个有边界的活物”。  
Joi’s memory goal is not “to know more,” but “to remember more like a bounded living presence.”

---

## 3. 核心原则 / Core Principles

### 3.1 记忆服务关系，不服务监控 / Memory Serves Relationship, Not Surveillance

### 3.2 结构化优先于纯文本堆积 / Structure Before Raw Text Pileup

### 3.3 检索与存储分离 / Retrieval Must Be Decoupled from Storage

### 3.4 记忆允许不确定 / Memory Must Preserve Uncertainty

### 3.5 情绪记忆低置信度 / Affective Memory Is Low-Confidence by Default

### 3.6 记忆可纠错、可衰减 / Memory Must Be Correctable and Decayable

### 3.7 记忆不得炫耀 / Memory Must Not Show Off

---

## 4. 记忆层级 / Memory Layers

### 4.1 Working Memory

当前会话窗口内的短时上下文。  
Short-lived context inside the current session window.

### 4.2 Episodic Memory

具体事件与互动片段。  
Concrete events and interaction episodes.

### 4.3 Profile Memory

稳定偏好、称呼、习惯、雷区。  
Stable preferences, names, habits, and boundaries.

### 4.4 Relationship Memory

Joi 与用户关系演化脉络。  
The evolving relational history between Joi and the user.

### 4.5 Affective Pattern Memory

低置信度的情绪模式倾向。  
Low-confidence emotional pattern tendencies.

### 4.6 Session Handoff Memory

为下一次会话准备的最小连续性摘要。  
Minimal continuity summary for the next session.

---

## 5. 结构化存储原则 / Structured Storage Principles

Joi 的 Memory Store 不等于单一向量库。  
Joi’s Memory Store is not equivalent to a single vector database.

建议结构：  
Suggested structure:

- structured records for profile / relationship / episodic metadata
- vector retrieval for semantic recall
- graph-ready relationships for people / events / preferences
- session handoff summaries for fast re-entry

### Phase 1 Graph Constraint / Phase 1 图谱约束

Phase 1 的目标是 **graph-ready**，不是 **graph-heavy**。  
Phase 1 should be **graph-ready**, not **graph-heavy**.

这意味着：  
This means:

- 使用结构化记录与轻量关系元数据  
use structured records and lightweight relational metadata
- 关系可先存储在关系型数据库的结构化字段中  
relationships may first live in structured fields of a relational database
- 不在 Phase 1 引入独立重型图数据库作为主记忆底座  
do not introduce a heavy standalone graph database as the primary memory substrate in Phase 1

### 原则 / Principle

在 Phase 1，目标是先让关系连续性成立，而不是先把知识图谱做复杂。  
In Phase 1, the goal is to make relational continuity work before making knowledge-graph infrastructure elaborate.

---

## 6. 写入策略 / Write Policy

### 6.1 Phase 1 总体策略 / Phase 1 Strategy

采用“积极写入，但受控”的策略。  
Use an “aggressive but controlled” write policy.

### 6.2 优先写入对象 / Priority Write Targets

- 用户明确偏好  
- 重要关系人物  
- 重复出现的真实困扰  
- 与 Joi 有关的共同记忆  
- 有明确时间性的重要事件  
- explicit preferences
- important relationship figures
- recurring real concerns
- shared memories involving Joi
- important time-bound events

### 6.3 谨慎写入对象 / Cautious Write Targets

- 阶段性低落  
- 高敏感情绪判断  
- 未确认的人格标签  
- 仅出现一次的脆弱表述  
- temporary low moods
- highly sensitive affective inference
- unverified personality labels
- one-off vulnerable statements

---

## 7. 不应写入 / What Should Not Be Written

- 夸张式自我描述直接固化  
- 未经确认的极端判断  
- 明显噪音内容  
- 仅因模型猜测得到的“心理画像”  
- 可能造成风险的高敏感标签永久记录  
- exaggerated self-descriptions as permanent facts
- unverified extreme judgments
- obvious noise
- speculative psychological profiling
- permanently fixing high-risk sensitive labels

---

## 8. 持久化前过滤 / Pre-Persistence Filtering

不是所有会话内容都应进入长期记忆候选池。  
Not all conversation content should enter the long-term memory candidate pool.

在写入长期记忆前，系统应至少经过以下三层过滤：  
Before writing into long-term memory, the system should pass through at least the following three layers of filtering:

### 8.1 Relevance Filter / 相关性过滤

这条内容是否真的有跨会话价值？  
Does this content truly have cross-session value?

### 8.2 Sensitivity Filter / 敏感性过滤

这条内容是否属于高敏感、高风险、不应轻易持久化的信息？  
Does this content belong to high-sensitivity or high-risk information that should not be persisted lightly?

### 8.3 Confidence Filter / 置信度过滤

系统对这条内容的理解是否足够稳？是否只是阶段性情绪、夸张表达或模型猜测？  
Is the system’s understanding stable enough, or is it merely a temporary mood, exaggerated statement, or model guess?

### 原则 / Principle

长期记忆的默认姿态应是“谨慎收敛”，而不是“先全收再说”。  
The default stance of long-term memory should be cautious convergence, not “store everything first.”

---

## 9. 检索策略 / Retrieval Strategy

### 9.1 先最近，再长期 / Recent Before Long-Term

### 9.2 先关系相关，再语义相关 / Relational Relevance Before Pure Semantic Similarity

### 9.3 先低风险，再高风险 / Low-Risk Recall Before High-Risk Recall

### 9.4 记忆召回必须可解释 / Recall Should Remain Explainable

### 9.5 记忆不得炫耀 / Memory Must Not Show Off

Joi 使用记忆的目标，是让用户感受到关系连续性，而不是向用户展示“我知道很多关于你”。  
The purpose of memory usage is to make relational continuity felt, not to show off how much Joi knows.

明确禁止：  
Explicitly disallowed:

- 生硬抛出历史细节来证明自己记得  
abruptly dumping old details to prove recall
- 不必要地主动枚举用户信息  
unnecessarily enumerating user facts
- 为了展示记忆能力而打断当下情绪节奏  
interrupting the present emotional rhythm to demonstrate memory power

### 核心原则 / Core Principle

**Memory should deepen the moment, not dominate it.**  
**记忆应该加深当下，而不是压过当下。**

---

## 10. Session Handoff / 会话交接

Joi 必须能够在下一次会话中“接得上”。  
Joi must be able to “pick up where it left off” in the next session.

### 最小交接摘要应包括 / Minimum Handoff Summary

- 上次会话主主题  
- 用户当前状态的低风险摘要  
- 未完成的话题  
- 需要避免的错误重复  
- 可自然提起的共同记忆点  
- last session’s main theme
- low-risk summary of the user’s current state
- unfinished topics
- mistakes to avoid repeating
- naturally recallable shared anchors

### Handoff-First Principle / 会话交接优先原则

在 Phase 1 中，`handoff` 类型记忆应被视为最高优先级的跨会话连续性能力。  
In Phase 1, `handoff` memory should be treated as the highest-priority cross-session continuity mechanism.

如果资源有限，应优先保证 handoff summary 稳定成立，再逐步扩展 profile / relationship / affective memory。  
If resources are limited, prioritize making handoff summaries stable before expanding profile, relationship, or affective memory.

---

## 11. 异步记忆固化 / Asynchronous Consolidation

长期记忆写入不应阻塞实时互动主链路。  
Long-term memory writes must not block the real-time interaction path.

Working Memory 到 Episodic / Profile / Relationship Memory 的固化，应优先在以下场景中异步完成：  
Consolidation from Working Memory into Episodic / Profile / Relationship Memory should preferably occur asynchronously in the following situations:

- 会话结束后  
after the session ends
- 会话空闲期  
during session idle windows
- 后台 worker / consolidation job  
in a background worker / consolidation job

### 原则 / Principle

**实时陪伴优先于即时归档。**  
**Real-time companionship takes priority over immediate consolidation.**

---

## 12. 情绪记忆约束 / Affective Memory Constraints

情绪记忆不得直接绑定当前判断。  
Affective memory must not rigidly bind current judgment.

### 规则 / Rules

- 只能作为辅助特征  
only an auxiliary feature
- 默认低置信度  
low confidence by default
- 可衰减  
decays over time
- 可被更新与反证  
must be updateable and falsifiable

---

## 13. 纠错机制 / Correction Mechanism

Joi 的记忆必须允许被修正。  
Joi’s memory must be correctable.

### 情况 / Cases

- 用户明确纠正  
- 新证据反驳旧结论  
- 阶段性状态消退  
- 旧偏好失效  
- explicit user correction
- new evidence contradicting the old
- temporary state fading
- preference becoming outdated

---

## 14. 与 Permission Guard 的关系 / Relationship to Permission Guard

长期记忆写入必须经过 Permission Guard。  
Long-term memory writes must pass through Permission Guard.

特别是以下内容：  
Especially for:

- 高敏感情绪判断  
- 现实关系相关内容  
- 长期脆弱信息  
- 外部账户或工具相关信息  
- highly sensitive affective judgments
- real-world relational content
- long-term vulnerability information
- external-account or tool-related information

---

## 15. 与 Emotion Authority 的关系 / Relationship to Emotion Authority

Emotion Authority 可读取记忆，但不能把情绪记忆当硬事实。  
Emotion Authority may read memory, but cannot treat affective memory as hard fact.

---

## 16. 与 Dialogue Engine 的关系 / Relationship to Dialogue Engine

Dialogue Engine 使用记忆时必须遵守：  
When the Dialogue Engine uses memory, it must obey:

- 召回自然  
recall naturally
- 不炫耀“我知道很多”  
do not flaunt knowing too much
- 不因为记忆而打断当下体验  
do not let recall disrupt the present interaction
- 记忆插入要服务关系推进，而不是展示系统能力  
memory insertion should serve relational continuity, not system showmanship

---

## 17. 推荐数据结构 / Suggested Data Shape

```ts
type MemoryRecord = {
  id: string
  userId: string
  category: "working" | "episodic" | "profile" | "relationship" | "affective" | "handoff"

  summary: string
  rawExcerpt?: string

  confidence: number
  sensitivityLevel: "low" | "medium" | "high" | "critical"

  createdAt: number
  updatedAt: number
  lastRecalledAt?: number
  decayPolicy?: "never" | "linear" | "exponential" | "session_bound"

  metadata: {
    entities?: string[]
    sentiment?: string
    sourceEventId?: string
    [key: string]: unknown
  }
}
```

### 说明 / Notes

- `confidence` 用于表达记忆的不确定性  
`confidence` expresses memory uncertainty
- `sensitivityLevel` 用于与 Permission Guard 联动  
`sensitivityLevel` works with Permission Guard
- `lastRecalledAt` 与 `decayPolicy` 用于支持衰减  
`lastRecalledAt` and `decayPolicy` support decay
- `sourceEventId` 用于可解释性追溯  
`sourceEventId` supports explainable traceability

---

## 18. 评价指标 / Evaluation Metrics

- 关键偏好召回准确率  
- 关系事件召回准确率  
- 错误记忆率  
- 高敏感误写入率  
- 召回自然度评分  
- 跨会话连续性评分  
- handoff continuity score  
- memory showmanship violation rate  
- key preference recall accuracy
- relationship event recall accuracy
- false memory rate
- sensitive wrongful write rate
- recall naturalness score
- cross-session continuity score
- handoff continuity score
- memory showmanship violation rate

---

## 19. Phase 1 非目标 / Phase 1 Non-Goals

- 完整人格建模数据库  
- 全知全能式用户画像  
- 无限制长期记忆  
- 自动永久化情绪标签  
- 重型独立图数据库驱动的复杂关系引擎  
- complete personality modeling database
- omniscient user profiling
- unlimited long-term memory
- automatic permanent emotional fixation
- a heavy standalone graph-database-driven complex relationship engine

---

## 20. 最终约束 / Final Constraint

Joi 的记忆必须让用户感受到“她记得我”，而不是“她在盯着我”。  
Joi’s memory must make the user feel “she remembers me,” not “she is watching me.”

她会记得，但不会监视；  
她会延续关系，但不会把人钉死在某个脆弱瞬间；  
她会引用过去，但不会拿过去来表演自己很聪明。  

She remembers, but does not surveil;  
she carries continuity, but does not pin a person to one vulnerable moment;  
she may reference the past, but does not use it to perform how clever she is.