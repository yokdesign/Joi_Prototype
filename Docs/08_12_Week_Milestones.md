# 08_12_Week_Milestones.md v1.2

## 1. 文档定位 / Document Purpose

`08_12_Week_Milestones.md` 用于定义 Joi Phase 1 的**12 周体验生成路线图**。  
它不是传统的软件交付排期表，而是一份围绕“在场感成立”逐步构建系统骨架的计划文档。

`08_12_Week_Milestones.md` defines the **12-week experience-generation roadmap** for Joi Phase 1.  
It is not a conventional software delivery schedule, but a staged plan for building the Joi system around the validation of presence.

---

## 2. 北极星对齐 / Alignment with the North Star

12 周路线图必须始终服务以下目标：  
The 12-week roadmap must always serve this goal:

> 做出让用户主观感觉“她真的在这里”的陪伴原型。  
> Build a companion prototype that makes the user subjectively feel “she was really here.”

---

## 3. 路线图原则 / Roadmap Principles

### 3.1 先闭环，再增强 / Close the Loop Before Expanding
先跑通最小可感知体验闭环，再叠加复杂能力。  
Close the minimum believable experience loop before adding complexity.

### 3.2 先在场，再聪明 / Presence Before Cleverness
先让 Joi 像一个在场对象，再追求更聪明的对话。  
Make Joi feel like a present entity before optimizing cleverness.

### 3.3 先恢复，再冒险 / Recovery Before Boldness
没有恢复能力的惊艳体验不可持续。  
A wow experience without recovery is unsustainable.

### 3.4 路演版与产品版分轨推进 / Separate Demo and Product Tracks
同一阶段允许兼顾，但不得混淆目标。  
The two tracks may coexist, but must not be confused.

### 3.5 不可回退 / Do Not Regress
每一周新增能力时，不得打坏已经成立的核心体验。  
Each new capability added in a week must not break the core experience already established.

---

## 4. 12 周阶段总览 / 12-Week Stage Overview

### Stage A（Week 1–4）
建立最小“她在听我”的闭环。  
Build the minimum loop that makes it feel like “she is listening.”

### Stage B（Week 5–8）
建立关系连续性、情绪可信度与稳定恢复。  
Build relational continuity, affective credibility, and stable recovery.

### Stage C（Week 9–12）
形成可路演、可评估、可继续进化的 Phase 1 原型。  
Form a Phase 1 prototype that is demo-capable, measurable, and evolvable.

---

## 5. Stage Gate Reviews / 阶段门审查

### Gate A — End of Week 4
只有在以下条件成立时，才允许进入 Stage B：  
Only when all of the following are true may the team enter Stage B:

- listening / speaking / interruption / recovery 最小闭环已成立  
  the minimum listening / speaking / interruption / recovery loop is functioning
- 用户打断后不会明显失忆  
  the system does not obviously “forget itself” after interruption
- thinking / waiting 掩护已具备基本可信度  
  thinking / waiting masking has basic credibility

### Gate B — End of Week 8
只有在以下条件成立时，才允许进入 Stage C：  
Only when all of the following are true may the team enter Stage C:

- 情绪阻尼已基本稳定  
  emotional damping is basically stable
- 基础记忆跨会话可用  
  basic cross-session memory is functioning
- 边界表达已不明显出戏  
  boundary expression no longer obviously breaks immersion
- 主动性不会持续逼问用户  
  proactivity no longer turns into repetitive pressure

### Gate C — End of Week 12
用于决定是否可称为 Phase 1 Freeze Candidate：  
Used to determine whether the build qualifies as a Phase 1 Freeze Candidate:

- 路演版可连续展示  
  the demo track can be shown continuously
- 产品版具备恢复与降级能力  
  the product track includes recovery and degradation ability
- 文档与实现之间没有明显背离  
  there is no major divergence between documentation and implementation

---

## 6. Week-by-Week Plan / 周计划

## Week 1 — 项目骨架落地 / Core Skeleton Setup

### 核心目标 / Core Objective
建立 Agent Core 最小骨架与事件流基本通路。  
Establish the minimum Agent Core skeleton and event-stream backbone.

### 产出 / Deliverables
- Event Bus 最小实现  
- Session Engine 最小结构  
- 基础事件 schema  
- 本地 Unity 与远端桥接打通  
- 01–04 文档第一轮确认

### 验收标准 / Exit Criteria
- 一条用户输入事件能穿过整个系统到达表现层  
- 日志可追踪 session / turn / event

- one user input event can travel through the system to the presentation layer
- logs can trace session / turn / event

### 不可回退底线 / Do-Not-Regress Constraint
- 不得为了快速打通链路而破坏事件 schema 的清晰性  
  do not sacrifice event-schema clarity just to get the pipeline running fast

---

## Week 2 — 听感闭环 / Listening Loop

### 核心目标 / Core Objective
让 Joi 在用户开始说话后，能快速表现出“正在听”。  
Make Joi visibly feel like she is listening once the user starts speaking.

### 产出 / Deliverables
- VAD / ASR partial 基础链路  
- listening state 驱动  
- Fast Path 最小实现  
- 本地 listening pose / gaze / micro expression

### 验收标准 / Exit Criteria
- 用户开始说话后，Joi 能在可接受延迟内进入聆听态  
- 主观体验不是“系统在等输入框”

- Joi enters a listening state within acceptable latency after speech start
- the subjective feel is not “the system is waiting for an input box”

### 不可回退底线 / Do-Not-Regress Constraint
- 不得因为追求 partial ASR 而让本地 listening 响应变慢  
  do not slow local listening response in pursuit of better partial ASR

---

## Week 3 — 第一轮说话闭环 / First Speaking Loop

### 核心目标 / Core Objective
让 Joi 可以从用户输入过渡到自然开口。  
Make Joi transition from user input to actual speaking.

### 产出 / Deliverables
- LLM first delta pipeline  
- TTS streaming pipeline  
- 基础字幕流  
- 口型启动  
- speaking 状态最小可用

### 验收标准 / Exit Criteria
- 用户说完 → Joi 回应链路完整  
- 嘴型与语音基本对齐  
- speaking 时不会明显“死脸”

- complete response loop from user input to Joi speech
- basic lip-sync alignment with audio
- no obviously “dead face” during speaking

### Week 3 Decision Gate — Lip Sync Strategy Lock / Week 3 决策门——口型方案锁定
在本周结束前，必须锁定口型实现路径：  
By the end of this week, the lip-sync implementation path must be locked:

- 采用成熟中间件 / 现成方案  
  adopt a mature middleware / existing solution
- 或采用已有轻量本地方案并完成接入  
  or adopt an existing lightweight local solution and complete integration
- 明确不走自研音素引擎路线  
  explicitly do not pursue a self-built phoneme engine path

### 原则 / Principle
**Week 3 的目标是“嘴型进入可用状态”，不是“嘴型算法研究”。**  
**The goal of Week 3 is to make lip sync usable, not to research lip-sync algorithms.**

### 不可回退底线 / Do-Not-Regress Constraint
- 不得因为引入口型而让 listening / speaking 的整体体感倒退  
  do not let lip-sync integration degrade the overall listening/speaking feel

---

## Week 4 — 基础打断与恢复 / Basic Interruption and Recovery

### 核心目标 / Core Objective
支持最基础的全双工打断体验。  
Support the minimum viable interruption/recovery loop.

### 产出 / Deliverables
- interrupt_candidate / interrupt_commit  
- speaking_yielding  
- interrupted / recovering  
- snapshot 写入与恢复最小实现

### 验收标准 / Exit Criteria
- 用户打断 Joi 时，Joi 不会僵住或失忆  
- recover 后能继续对齐上下文

- when interrupted, Joi does not freeze or visibly forget
- after recovery, context continuity is preserved

### 不可回退底线 / Do-Not-Regress Constraint
- 不得因为加入打断逻辑而让正常 speaking 稳定性明显恶化  
  do not significantly worsen normal speaking stability while adding interruption logic

---

## Week 5 — Sync Clock 与时序可信度 / Sync Credibility

### 核心目标 / Core Objective
解决“她慢了”“她卡了”“她嘴型错位了”的基础问题。  
Resolve the first-order issues of lag, freeze, and lip-sync mismatch.

### 产出 / Deliverables
- Sync Clock 第一版  
- 核心时序锚点  
- 字幕 / TTS / lip sync 对齐规则  
- replay log 初版

### 验收标准 / Exit Criteria
- 能回放至少一段完整 turn  
- 口型与语音错位显著减少  
- 打断时 TTS 收口更自然

- at least one complete turn can be replayed
- lip-sync/audio mismatch is significantly reduced
- TTS exits more naturally on interruption

### 不可回退底线 / Do-Not-Regress Constraint
- 不得为了时序“更准确”而牺牲主观在场感  
  do not sacrifice subjective presence in pursuit of more “accurate” timing

---

## Week 6 — Emotion Authority 基础版 / Emotion Authority Foundation

### 核心目标 / Core Objective
建立“识别不等于表达”的情绪裁决闭环。  
Establish the first version of the “recognition is not expression” affective loop.

### 产出 / Deliverables
- 用户情绪推断层  
- Joi 内部裁决层  
- Joi 外显表达层  
- 主情绪态阻尼  
- Fast Path 低置信度约束

### 验收标准 / Exit Criteria
- Joi 不会简单照抄用户情绪  
- 情绪切换不再抖动  
- 沉默与安抚开始可信

- Joi does not simply mirror user emotion
- affect switching no longer visibly flickers
- silence and soothing begin to feel credible

### Week 6 Constraint — Emotion Arbitration Must Not Collapse Latency / Week 6 约束——情绪裁决不得拖垮延迟
情绪推断与裁决的接入，不得显著破坏首响应体感。  
The introduction of affect inference and arbitration must not significantly damage perceived first-response latency.

建议原则：  
Suggested principle:

- 用户情绪推断优先走轻量旁路  
  user affect inference should favor a lightweight side path
- 语义生成与情绪裁决允许并行，而非全部串行阻塞  
  semantic generation and affect arbitration may run in parallel rather than being fully serialized

### 不可回退底线 / Do-Not-Regress Constraint
- 不得因为三层情绪结构变漂亮了，就把“她反应慢了”这个核心问题重新带回来  
  do not reintroduce slow reaction just because the three-layer affect design becomes more elegant

---

## Week 7 — 记忆读写最小闭环 / Minimum Memory Loop

### 核心目标 / Core Objective
建立“她记得我”的第一层真实感。  
Establish the first believable layer of “she remembers me.”

### 产出 / Deliverables
- working memory  
- episodic memory  
- session handoff summary  
- 关键偏好写入规则  
- 基础记忆召回插入

### 验收标准 / Exit Criteria
- 跨会话可稳定记住少量关键偏好  
- 不出现大规模自信乱记

- a small number of key preferences can be recalled across sessions
- there is no widespread confident false recall

### 不可回退底线 / Do-Not-Regress Constraint
- 不得因为接入记忆而明显加重人设漂移或语言模板感  
  do not let memory integration significantly worsen persona drift or templated speech feel

---

## Week 8 — 边界表达与主动性治理 / Boundary and Proactivity Governance

### 核心目标 / Core Objective
让 Joi 更主动，但不越界。  
Make Joi more proactive without crossing boundaries.

### 产出 / Deliverables
- warm_bounded 话术策略  
- Level 1 / 2 / 3 主动性分层  
- 主动性冷却池  
- anti-pleasing constraint 初版

### 验收标准 / Exit Criteria
- Joi 可以主动，但不会连环逼问  
- 拒绝不会像系统弹窗  
- 关系更近，但不窒息

- Joi can be proactive without interrogating repeatedly
- refusals no longer sound like system pop-ups
- the relationship feels closer without becoming suffocating

### 不可回退底线 / Do-Not-Regress Constraint
- 不得为了“更会撩”而破坏边界可信度  
  do not weaken boundary credibility in pursuit of being more flirtatious or engaging

---

## Week 9 — 非工具性在场行为 / Non-Instrumental Presence

### 核心目标 / Core Objective
让 Joi 在“没说话时”也像活的。  
Make Joi feel alive even when she is not speaking.

### 产出 / Deliverables
- breathing baseline  
- gaze drift logic  
- silent_presence enrichments  
- attentive waiting / thinking pose

### 验收标准 / Exit Criteria
- 角色在静默中仍具存在感  
- 用户不会觉得她“死了”

- the avatar retains presence in silence
- the user does not feel that she “died”

### Week 9 Principle — Non-Instrumental Presence Must Be Patterned, Not Random / Week 9 原则——非工具性在场行为必须有机而非随机
非工具性在场行为必须表现为有机、连续、低侵入的节律，而不是随机抖动。  
Non-instrumental presence behaviors must appear organic, continuous, and low-intrusion rather than randomly jittering.

建议约束：  
Suggested constraints:

- breathing / gaze / idle motion 应呈连续节律  
  breathing / gaze / idle motion should follow continuous rhythms
- 不允许纯随机视线乱转  
  no purely random gaze darting
- 不允许无语义抽搐式 idle  
  no twitch-like idle motion without coherence

### 不可回退底线 / Do-Not-Regress Constraint
- 不得把“她活着”做成“她一直在乱动”  
  do not turn “she feels alive” into “she keeps moving randomly”

---

## Week 10 — 路演版桥段构建 / Demo Experience Construction

### 核心目标 / Core Objective
形成可用于展示的高质量短流程体验。  
Build a short high-quality experience suitable for demos.

### 产出 / Deliverables
- 2–3 个高质量演示桥段  
- controlled memory callbacks  
- interruption showcase  
- silence + concern showcase  
- relationship warmth showcase

### 验收标准 / Exit Criteria
- 可完成至少一段一镜到底路演演示  
- 体验不依赖旁白解释也能打动人

- at least one one-take demo can be completed
- the experience can move people without narration explaining it

### Demo Candidate Pool / 路演候选桥段池
从本周起，应建立路演候选桥段池，至少包含以下三类：  
From this week onward, a demo candidate pool should be maintained, including at least:

- 聆听与 first response 桥段  
  listening and first-response segment
- interruption & recovery 桥段  
  interruption and recovery segment
- memory / silence / warm boundary 桥段  
  memory / silence / warm boundary segment

### 不可回退底线 / Do-Not-Regress Constraint
- 不得为了路演冲击力而伪造正式产品并不存在的核心能力  
  do not fake core capabilities that do not exist in the product just for demo impact

---

## Week 11 — 稳定性、恢复与降级 / Stability, Recovery, and Degradation

### 核心目标 / Core Objective
让 Joi 在不理想环境下也“不失去自己”。  
Make Joi remain herself even under degraded conditions.

### 产出 / Deliverables
- reconnect / resume 改进  
- TTS 慢速掩护  
- LLM 慢速等待态  
- 工具等待可抢占  
- 日志与回放强化

### 验收标准 / Exit Criteria
- 网络抖动下仍有在场感  
- 降级时不至于完全出戏

- presence is still retained under network jitter
- degradation does not completely break immersion

### Demo Candidate Pool Refinement / 路演候选池收敛
对 Week 10 建立的候选桥段池做筛选，保留：  
Refine the candidate pool from Week 10 and keep segments that are:

- 最稳定的  
  the most stable
- 最动人的  
  the most emotionally effective
- 最能代表 Joi 核心能力的  
  the most representative of Joi’s core capabilities
- 最不依赖运气的  
  the least luck-dependent

### 不可回退底线 / Do-Not-Regress Constraint
- 不得因为强化恢复和 fallback 而让正常链路的流畅性倒退  
  do not degrade normal-path smoothness while hardening recovery and fallback

---

## Week 12 — Phase 1 封版候选 / Phase 1 Freeze Candidate

### 核心目标 / Core Objective
形成一个足以被评估、展示、继续演进的 Phase 1 固化候选。  
Form a Phase 1 freeze candidate that can be evaluated, presented, and evolved.

### 产出 / Deliverables
- 01–12 文档第一轮闭环  
- `DOC_INDEX.md`
- `CHANGELOG.md`
- `DECISION_LOG.md`
- revision backlog
- 路演版候选 build  
- 产品版候选 build  
- 指标回顾  
- 下一阶段 backlog

### 验收标准 / Exit Criteria
- 能展示“她在这里”的核心体验  
- 能解释目前还不成熟的部分  
- 能明确 Phase 2 的真实起点

- it can demonstrate the core “she is here” experience
- it can explain what is not mature yet
- it can define the real starting point of Phase 2

### Phase 1 Demo Selection / Phase 1 路演样本定稿
从候选桥段池中选出正式的 Phase 1 demo candidate。  
Select the formal Phase 1 demo candidate from the curated segment pool.


### Documentation Governance Closure / 文档治理闭环
Week 12 不应只形成“很多文档”，而应形成“被治理的文档系统”。  
Week 12 should not end with merely “many documents,” but with a governed documentation system.

最低要求：  
Minimum requirements:

- 明确每份文档的 current version  
  define the current version of each document
- 明确哪些文档仍在 Active review，哪些已 Frozen  
  define which docs remain in active review and which are frozen
- 所有正式修订进入 `CHANGELOG.md`  
  all formal revisions must enter `CHANGELOG.md`
- 关键定稿原因进入 `DECISION_LOG.md`  
  key rationale for stabilization must enter `DECISION_LOG.md`
- 下一阶段待修订问题进入 revision backlog  
  next-stage revision items must enter the revision backlog

### 不可回退底线 / Do-Not-Regress Constraint
- 不得为了“封版好看”而掩盖真实未完成项  
  do not hide real incompleteness merely to make the freeze candidate look polished

---

## 7. 双轨推进要求 / Dual-Track Requirements

### 7.1 路演版 / Demo Track
- 关注惊艳点  
- 可受控  
- 可预设  
- 追求首轮冲击力  

- prioritize wow moments
- may be controlled
- may be partially preset
- optimize for first-impact effect

### 7.2 产品版 / Product Track
- 关注恢复  
- 关注边界  
- 关注长期记忆准确性  
- 关注可持续性  

- prioritize recovery
- prioritize boundaries
- prioritize long-term memory correctness
- prioritize sustainability

---

## 8. 每周必须回答的问题 / Questions Every Week Must Answer

1. 她更像“她”了吗？  
   Does she feel more like herself?
2. 她更像在听吗？  
   Does she feel more like she is listening?
3. 她更像真的记得吗？  
   Does she feel more like she truly remembers?
4. 她更不像一个系统了吗？  
   Does she feel less like a system?

---

## 9. 风险提醒 / Risk Warnings

### 9.1 不要过早追求复杂多代理
不要在最小闭环不稳时就上复杂协同。  
Do not introduce heavy multi-agent complexity before the minimum loop is stable.

### 9.2 不要用功能数量伪装进展
功能越多，不等于在场感越强。  
More features do not imply stronger presence.

### 9.3 不要为路演牺牲真实边界
路演版可以受控，但不应伪造产品本体。  
The demo track may be controlled, but must not falsify the product’s true nature.

### 9.4 不要让关键深水区拖垮全局
Week 3、Week 6、Week 9 都存在容易失控的深水区，必须在策略上果断收敛。  
Week 3, Week 6, and Week 9 each contain deep-risk zones that must be handled with strategic decisiveness.

---

## 10. Phase 1 非目标 / Phase 1 Non-Goals

- 大规模 UGC 生态  
- 广泛平台化能力  
- 全面商业化发布  
- 复杂具身硬件整合量产  
- 追求所有场景都完美  

- large-scale UGC ecosystem  
- broad platformization  
- full commercial launch  
- mass hardware embodiment integration  
- perfection across all scenarios

---

## 11. 最终约束 / Final Constraint

这 12 周的目标不是“做完一堆模块”，而是让 Joi 第一次以一种足够稳定、足够动人的方式成立。  
The purpose of these 12 weeks is not to “complete many modules,” but to make Joi become real for the first time in a way that is stable enough and moving enough.
