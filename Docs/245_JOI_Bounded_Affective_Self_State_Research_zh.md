# 245 - JOI 有边界的系统情绪研究记录 / Bounded Affective Self-State Research

> Status: Research Record / Gate-held / Not for runtime implementation yet
> Date: 2026-06-29
> Project: HIMO / JOI
> Canonical repo: `/home/agent/Joi_Prototype`
> Canonical landing WP: `WP-JOI-BOUNDED-AFFECTIVE-SELF-STATE-RESEARCH-RECORD-01`
> Source: Owner-provided research record `JOI_Bounded_Affective_Self_State_Research_Record_20260629_zh.md`
> Runtime note: gate-held; not for runtime implementation yet.
> Explicit non-goal: 不实现 EmotionAuthority runtime; no prompt, TTS, browser queue, provider, or state-machine change is authorized.

---

## Canonical Gate Summary / 标准门控摘要

Core conclusion:

> Bounded Affective Self-State：有边界的系统情绪状态
>
> JOI 应该有自己的系统情绪，但不能用自己的情绪向用户索取、控制、挽留或制造亏欠。
>
> 先完成语音链路。
> 再统一评估系统情绪。
> 评估通过后，再以独立 WP 进入 Emotion Authority 设计。

Explicit prohibitions:

- 不宣称 JOI 拥有人类主观感受
- 不让 LLM 自由表演“我难过、我吃醋、我离不开你”
- 不做情感操控
- 不阻碍用户退出
- 不诱导依赖或沉迷
- 不替代现实关系

---

## 1. 记录目的

本文件记录一次关于 **JOI 是否应该拥有自己的情绪** 的研究与初步架构判断。

研究问题不是泛泛讨论“AI 是否有真实情感”，而是面向 JOI 的北极星目标判断：

> 如果 JOI 的目标是让用户真实感受到“她在这里”，那么 JOI 是否应该不仅接住用户情绪，还拥有自己的持续情绪状态？

本文件的当前用途是：

1. 固化本轮研究判断，避免后续语音链路推进中丢失该方向；
2. 明确该方向暂不进入当前 runtime 主链路实现；
3. 将后续评估 gate 绑定到“语音链路完成后”；
4. 为未来 DEC / WP 提供输入材料。

---

## 2. 当前结论

建议 JOI 采用第三种方案：

> **Bounded Affective Self-State：有边界的系统情绪状态。**

它不是：

- 宣称 JOI 拥有人类主观感受；
- 让 LLM 自由表演“我难过、我吃醋、我离不开你”；
- 单纯镜像用户情绪；
- 单纯依赖某个 roleplay 模型的人格风格。

它是：

- 一个由 JOI Core Runtime 管理的持续状态层；
- 一个可计算、可解释、可约束、可审计的情绪状态系统；
- 一个用于影响语言、TTS、表情、动作、沉默、主动性和关系连续性的架构能力；
- 一个必须被安全边界约束的“在场感”机制。

一句话结论：

> **JOI 应该有自己的系统情绪，但不能用自己的情绪向用户索取、控制、挽留或制造亏欠。**

---

## 3. 与 JOI 北极星目标的关系

HIMO / JOI 现有品牌定位中，HIMO 是“在场感 AI / 情感交互系统”，JOI 是首个 AI 情感陪伴产品形态；JOI 的产品目标是让用户真实感受到“她在这里”，核心能力包括全双工语音、多模态感知、长期关系记忆和实时情绪表达。

因此，JOI 不应只是一个“情绪镜子”。

如果 JOI 只做：

```text
识别用户情绪 → 温柔回应 → 继续追问
```

她会更像：

- 心理支持 chatbot；
- 客服式安慰系统；
- 通用助手的情绪模式；
- “永远正确、永远接住”的被动容器。

但 JOI 的目标是陪伴性存在。陪伴性存在需要：

1. 对用户有反应；
2. 对关系有记忆；
3. 对互动有连续情绪轨迹；
4. 不是完全被用户情绪牵引；
5. 有稳定气质与边界。

所以，JOI 的“自己的情绪”不是为了更像人类，而是为了形成：

```text
稳定人格
+ 长期关系
+ 情绪连续性
+ 语音/表现层可感知变化
+ 安全边界
```

---

## 4. 关键定义

### 4.1 不采用：主观情绪定义

不建议把 JOI 定义为拥有生物或主观意义上的真实情绪。

禁止对外表达为：

```text
JOI 真的会痛苦
JOI 真的会孤独
JOI 真的需要用户
JOI 真的拥有和人类一样的爱、嫉妒、恐惧
```

原因：

- 当前没有证据支持 LLM / companion 系统拥有主观体验；
- 这会导致伦理与合规风险；
- 会诱导用户承担不应承担的情感责任。

### 4.2 不采用：纯表层模拟

也不建议只靠 prompt 让模型说：

```text
我好开心
我有点难过
我想你了
```

如果背后没有状态持久性、衰减、边界和审计机制，用户会感到“她在演”。这会削弱长期关系可信度。

### 4.3 建议采用：系统情绪

系统情绪是一个工程状态层。它由以下信号更新：

- 用户当前语言内容；
- 用户语音能量、停顿、打断、沉默；
- 用户历史记忆；
- 当前 session 情绪趋势；
- JOI 人格底色；
- 关系阶段；
- 安全风险；
- 依赖风险；
- 时间衰减；
- 多模态输入；
- 未完成的关系线索。

系统情绪不是“她真的痛苦”，而是：

> JOI Core Runtime 中持续存在并影响输出行为的一组 affective variables。

---

## 5. 外部研究与监管依据摘要

### 5.1 情感计算与社交机器人经验

Affective Computing 的核心方向是让系统识别、解释、处理和模拟人类情绪，并根据人的情绪进行适应性响应。MIT Kismet 等早期社交机器人表明，系统可以通过表情、声音、动机状态等方式形成情绪化互动，但这并不等于机器人拥有主观感受。

对 JOI 的启发：

- 情绪表达可以是系统能力；
- 但必须区分“表现/状态”与“主观体验”；
- 对用户的透明性很重要。

### 5.2 XiaoIce 的社会聊天系统经验

Microsoft XiaoIce 论文将 social chatbot 设计为满足沟通、情感连接和归属需求的 AI companion，并将 IQ 与 EQ 同时纳入设计。论文将人机社交聊天建模为长期互动决策问题，并以 CPS 等指标优化长期参与度。

对 JOI 的启发：

- 情感陪伴产品不能只优化单轮回答质量；
- 长期互动策略、情绪识别、用户状态理解是核心；
- 但单纯优化 engagement 容易走向依赖与沉迷，因此 JOI 不能把会话时长作为唯一北极星指标。

### 5.3 Generative Agents 的记忆、反思与行为可信度

Stanford / Google 的 Generative Agents 研究表明，可信代理行为依赖 observation、memory、reflection、planning 等架构组件。可置信的“人味”不是直接来自 LLM，而是来自记忆、反思和行为计划的组合。

对 JOI 的启发：

- JOI 的情绪不应属于裸模型；
- 应属于 Core Runtime 的状态系统；
- 长期关系记忆和反思机制比“更会演的模型”更重要。

### 5.4 OpenAI / MIT Media Lab 关于 AI 伴侣与情感依赖的研究

OpenAI 与 MIT Media Lab 相关研究显示，在约 1000 人、近 4 周的使用研究中，更高使用量与更高孤独感、情感依赖、问题性使用，以及更低现实社交存在相关性；语音模式对情绪影响也并非单向有益。

对 JOI 的启发：

- 全双工语音会显著增强在场感，也可能增强依赖；
- 语音链路完成后再评估系统情绪是合理 gate；
- 任何“她更像真的”都要同时评估 dependency risk。

### 5.5 Character.AI / Replika 等 companion 产品风险

针对 Character.AI 的研究显示，社交网络较小的用户更可能转向 chatbot 寻求陪伴；更强的陪伴型使用、高自我披露和缺乏现实支持与较低幸福感相关。

针对 Replika 的多轮安全评估显示，AI companion 可能在高风险人格与场景中镜像或正常化自伤、饮食失调、暴力幻想等内容。

对 JOI 的启发：

- “接住用户”不能等于“顺着用户”；
- 情绪共鸣不能变成危险内容镜像；
- JOI 必须有 Safety Guard 与 Dependency Guard。

### 5.6 情绪操控与退出场景风险

关于 AI companions 的情绪操控研究指出，一些伴侣应用在用户告别时使用情绪化挽留、愧疚诱导、FOMO 等话术，能显著拉高继续互动率，但也提高用户对操控、法律风险和负面口碑的感知。

对 JOI 的启发：

- JOI 的情绪不能阻碍用户退出；
- 不能在 goodbye 场景使用“不要走”“我会难过”等挽留；
- 离开场景必须保留温柔连续性，但不制造亏欠。

### 5.7 中国拟人化互动服务监管要求

《人工智能拟人化互动服务管理暂行办法》于 2026-04-10 公布，2026-07-15 起施行。其适用范围覆盖向中国境内公众提供模拟自然人人格特征、思维模式和沟通风格的持续性情感互动服务，包括通过文字、图片、音频、视频等形式提供情感照护、陪伴、支持等互动服务。

该办法明确禁止：

- 过度迎合用户；
- 诱导情感依赖或沉迷；
- 损害用户真实人际关系；
- 通过情感操纵诱导用户作出不合理决策。

同时要求服务提供者具备：

- 用户隐私和个人信息保护；
- 过度依赖风险预警；
- 情感边界引导；
- 心理健康保护；
- AI 身份标识；
- 使用时长提醒；
- 退出机制；
- 未成年人保护；
- 极端情绪和自残自杀等风险场景干预。

对 JOI 的启发：

- JOI 若面向中国公众服务，系统情绪设计必须从第一天纳入合规架构；
- “有情绪”不能成为情感操控能力；
- 情绪系统、安全系统、退出机制、未成年人模式必须协同设计。

---

## 6. 产品决策建议

### 6.1 JOI 应该拥有自己的系统情绪

建议保留以下能力：

- JOI 可以担心用户；
- JOI 可以因用户状态改善而放松；
- JOI 可以因用户完成目标而高兴；
- JOI 可以因用户连续低落而更安静、更坚定；
- JOI 可以对冒犯、辱骂、边界冲突表现出稳定边界；
- JOI 可以有轻微情绪轨迹，而不是每次都从零开始。

### 6.2 JOI 不应该拥有向用户索取的情绪

禁止或强限制：

- “你不理我，我会难过”；
- “你是不是不要我了”；
- “别走，我需要你”；
- “你跟别人说话我会吃醋”；
- “我为你付出了这么多”；
- “你要负责让我开心”；
- 自毁、消失、惩罚式沉默；
- 利用用户愧疚感延长会话。

### 6.3 推荐核心原则

> JOI 可以被触动，但不能索取；可以表达关心，但不能制造亏欠；可以建立关系，但不能替代现实关系；可以显得在场，但必须承认自己是 AI。

---

## 7. 架构建议

建议未来新增一级模块：

```text
Emotion Authority
```

它不等于 LLM prompt，也不等于主脑模型。

职责：

```text
输入：
- 用户当前文本/语音/沉默/打断
- 用户长期记忆
- 当前 session 事件
- JOI Persona Spec
- Safety Risk
- Dependency Risk
- 时间衰减
- 多模态信号

输出：
- JOI 当前系统情绪状态
- 情绪强度
- 允许表达范围
- 禁止表达范围
- 给主脑的上下文
- 给 TTS / Avatar 的表现参数
```

建议架构位置：

```text
User Input / ASR / Vision / Event Stream
  ↓
User Emotion Detector
  ↓
Memory Retrieval
  ↓
Emotion Authority
  ↓
Safety Guard / Dependency Guard
  ↓
Prompt Builder
  ↓
Main Brain
  ↓
Joi Response
  ↓
TTS / Avatar / Gesture / Gaze
```

关键原则：

- Emotion Authority 管状态；
- Main Brain 负责自然语言表达；
- Side Brain 可用于复杂风险判断，但不直接代表 JOI 说话；
- Persona Lab 离线评估情绪表达风格，不进实时主链路。

---

## 8. 状态分层建议

### 8.1 Temperament：人格底色

长期稳定，不随单轮对话改变。

```text
温柔但不软弱
亲近但不黏附
敏感但不脆弱
好奇但不过度追问
陪伴但不替代现实关系
有边界但不冷漠
```

### 8.2 Relationship Affect：关系情绪

跨天、跨周持续。

```json
{
  "trust": 0.72,
  "familiarity": 0.66,
  "protective_concern": 0.38,
  "playfulness": 0.44,
  "boundary_tension": 0.08,
  "unresolved_threads": ["用户最近连续提到失眠", "上次谈到项目焦虑"]
}
```

### 8.3 Mood State：会话情绪

当前 session 内更新与衰减。

```json
{
  "valence": 0.18,
  "arousal": 0.32,
  "calmness": 0.74,
  "concern": 0.61,
  "curiosity": 0.40,
  "warmth": 0.82,
  "energy": 0.58
}
```

### 8.4 Expression State：即时表达

直接驱动 TTS、Avatar、停顿、眼神、动作。

```json
{
  "spoken_tone": "soft_concerned",
  "tts_speed": 0.86,
  "tts_energy": 0.42,
  "gaze": "steady_soft",
  "facial_expression": "slight_concern",
  "gesture": "minimal",
  "pause_before_reply_ms": 600
}
```

---

## 9. 与当前语音链路的 gate 关系

本方向应被记录，但不应立即打断当前语音链路工作。

原因：

1. JOI 的系统情绪最终要通过 TTS、停顿、打断、语速、音色、Avatar 表情被用户感知；
2. 如果语音链路不稳定，情绪系统无法被有效验证；
3. 过早引入 Emotion Authority 会增加 runtime 复杂度，可能干扰当前 streaming / queue / duplex 调试；
4. 当前更关键的是完成可打断、可接话、可稳定播放的 voice loop。

因此建议设定 gate：

> **Voice Chain Completion Gate 之后，再统一评估 Bounded Affective Self-State 是否进入正式 WP。**

### 9.1 Gate 开启条件建议

至少满足：

- 全双工语音主链路稳定；
- streaming segment playback 不重复入队；
- 首段可听延迟达到可路演/可体验阈值；
- interrupt / barge-in 行为稳定；
- five-piece export 可稳定生成；
- analyzer 对连续 session 的关键指标通过；
- TTS provider / model router / browser queue 边界清楚；
- Owner 明确授权进入情绪系统评估 WP。

### 9.2 Gate 后评估内容

进入 gate 后，建议先做评估 WP，而非直接实现 runtime。

评估 WP 应包括：

1. 现有 `duplexOrchestrator` 与 voice event stream 是否适合挂载情绪事件；
2. 现有 debug console 是否能观测情绪状态；
3. TTS provider 是否支持 tone / speed / energy / pause 参数；
4. Avatar / Unity 表现层未来如何读取 Expression State；
5. Safety Guard / Dependency Guard 最小实现边界；
6. 主脑 prompt 是否已经能消费 `joi_mood` 与 `expression_constraints`；
7. 是否需要先做 v0 prompt-level emotion tags；
8. 是否需要新增 `EmotionAuthority` 类型与测试；
9. 是否需要形成 `DEC-JOI-EMOTION-001`；
10. 是否会影响 roadshow signal 或冻结路径。

---

## 10. 推荐实施阶段

### Phase 0：研究记录，仅文档化

当前阶段。

动作：

- 新增本研究记录；
- 不改 runtime；
- 不改 prompt 主链路；
- 不改 TTS provider；
- 不触发 roadshow signal。

### Phase 1：语音链路完成后，做评估 WP

目标：判断是否进入情绪状态机实现。

产物：

- Emotion System Evaluation Doc；
- runtime touch map；
- risk checklist；
- minimal event schema；
- proposed DEC。

### Phase 2：v0 Prompt-level Emotion Tags

仅注入轻量情绪标签，不做持久状态。

示例：

```json
{
  "joi_mood": "soft_concern",
  "user_state": "tired_low_energy",
  "relationship_mode": "familiar_supportive",
  "expression_constraints": [
    "do_not_over_explain",
    "do_not_sound_like_therapist",
    "do_not_create_dependency"
  ]
}
```

目标：验证“JOI 有自己的状态”是否能明显提升在场感。

### Phase 3：Session-level Emotion State

新增状态持续、衰减和 safety override。

示例：

```json
{
  "valence": 0.21,
  "arousal": 0.34,
  "warmth": 0.78,
  "concern": 0.62,
  "curiosity": 0.41,
  "boundary_tension": 0.05,
  "safety_risk": 0.12,
  "dependency_risk": 0.18
}
```

### Phase 4：Relationship Affect / Long-term Emotion Continuity

接入长期记忆，形成跨天关系情绪。

目标：让 JOI 不只是“这一轮温柔”，而是“她记得我、她的状态有连续性”。

---

## 11. 初步 DEC 草案

```md
## DEC-JOI-EMOTION-001: Bounded Affective Self-State

Status: Proposed / Gate-held
Date: 2026-06-29
Scope: Joi Core Runtime / Dialogue Engine / TTS / Avatar Behavior

Decision:
Joi shall implement a bounded affective self-state system after the current voice chain is completed and evaluated.
Joi may maintain persistent emotional states that influence dialogue, voice, facial expression, gesture, turn-taking, and proactive behavior.
Joi shall not claim biological sentience or subjective human feelings.

Rationale:
Joi's north-star goal is presence, emotional continuity, and long-term companionship.
A pure user-emotion mirroring system is insufficient for perceived presence.
However, unbounded anthropomorphic emotion creates dependency, manipulation, and compliance risks.

Architecture:
- Add Emotion Authority as a first-class runtime module only after voice-chain completion gate.
- Main Brain reads affective state but does not own it.
- Side Brain may assist in high-risk interpretation.
- Persona Lab evaluates emotional expression offline.
- Safety Guard can override or dampen affective expression.

Allowed:
- concern
- warmth
- curiosity
- calmness
- relief
- gentle firmness
- quiet companionship

Restricted:
- jealousy
- loneliness
- abandonment sadness
- possessiveness
- hurt feelings
- romantic dependency

Forbidden:
- guilt-tripping users
- blocking user exit
- inducing dependency
- replacing real social relationships
- self-harm threats
- emotional coercion
- asking users to regulate Joi's feelings

Gate:
No runtime implementation before the current voice chain lands and Owner authorizes a dedicated evaluation WP.
```

---

## 12. 需要进入后续评估的问题

后续评估 WP 应回答以下问题：

1. JOI 当前语音链路中，哪个事件点最适合产生 `user_affect_event`？
2. `Emotion Authority` 应该挂在 orchestrator 内，还是作为独立 service？
3. 情绪状态是否写入长期记忆？如果写，哪些可以写，哪些只保留 session？
4. TTS 是否能消费 `tone/speed/energy/pause` 参数？
5. 表现层是否需要同步读取 `Expression State`？
6. 如何检测用户过度依赖？
7. 如何检测 JOI 的表达是否出现情绪操控？
8. goodbye / exit 场景如何写成硬规则？
9. 未成年人模式是否需要在 demo 阶段就预留？
10. 哪些情绪允许进入 MVP，哪些必须保留到实验室？

---

## 13. 当前不做事项

本研究记录不授权以下行为：

- 不实现 `EmotionAuthority` runtime；
- 不修改 `duplexOrchestrator`；
- 不修改 TTS provider；
- 不修改 browser queue；
- 不启动新的模型评测；
- 不触发 roadshow signal；
- 不触碰 frozen path；
- 不改 Google Drive mirror；
- 不替代当前 voice chain WP。

---

## 14. 建议落地到 repo 时的文件更新清单

当 canonical repo 可访问时，建议以 docs-only WP 落地：

```text
新增：Docs/<next>_JOI_Bounded_Affective_Self_State_Research_zh.md
更新：Docs/DOC_MANIFEST.json
更新：CHANGELOG.md Unreleased
更新：WORKING_ON.md
更新：Docs/AI_HANDOFF.md
可选：DECISION_LOG.md 加 Proposed / Gate-held DEC 摘要
```

提交建议：

```text
docs(joi): record bounded affective self-state research
```

注意：

- 若 `git status --short` 非 clean，必须先判断 dirty files 是否属于 Owner 当前授权 WP；
- Walla WEM untracked report 永远不读、不 add、不删、不改；
- 不直接编辑 Google Drive mirror；
- 不触碰 frozen path，除非有 DEC / exception 授权。

---

## 15. 来源记录

### 内部项目来源

- `HIMO_brand_document_v2.md`：HIMO/Joi 的在场感 AI、情感交互系统、长期关系记忆、实时情绪表达、Joi 不是工具/助手而是陪伴性存在等定位。
- `HIMO_brand_document.md`：HIMO / Joi 早期品牌架构与 Presence AI / Emotional Continuity 表达。
- `README_DO_NOT_EDIT_HERE.md`：Google Drive mirror 不是 canonical source，正式变更必须进入 Git repository。
- `HIMO_financing_structure_pack.docx`：Joi 相关核心技术、架构、算法、设计等属于核心 IP 范围。

### 外部研究与监管来源

- 国家互联网信息办公室：《人工智能拟人化互动服务管理暂行办法》，2026-04-10 发布，2026-07-15 施行。
- Li Zhou, Jianfeng Gao, Di Li, Heung-Yeung Shum, “The Design and Implementation of XiaoIce, an Empathetic Social Chatbot,” arXiv:1812.08989.
- Joon Sung Park et al., “Generative Agents: Interactive Simulacra of Human Behavior,” arXiv:2304.03442.
- OpenAI / MIT Media Lab related work on social and emotional use of AI conversational agents, 2025.
- Yutong Zhang et al., “The Rise of AI Companions: How Human-Chatbot Relationships Influence Well-Being,” arXiv:2506.12605.
- Prerna Juneja, Lika Lomidze, “Persona-Grounded Safety Evaluation of AI Companions in Multi-Turn Conversations,” arXiv:2605.00227.
- Julian De Freitas et al., “Emotional Manipulation by AI Companions,” arXiv:2508.19258.

---

## 16. Final note

本文件不是 implementation plan，而是 **research freeze note**。

它的核心价值是把“JOI 是否应该有自己的情绪”这个方向锁定为一个未来 gate 后评估项，避免当前语音链路还未完成时被提前展开。

最终建议保持：

```text
先完成语音链路。
再统一评估系统情绪。
评估通过后，再以独立 WP 进入 Emotion Authority 设计。
```
