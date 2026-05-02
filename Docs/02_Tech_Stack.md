# 02_Tech_Stack.md v1.3

## 1. 文档目的 / Document Purpose

本文档用于固化 Joi Phase 1 的技术栈与系统分层原则。
它不只是“选什么工具”的清单，而是 Joi Agent Core 的架构约束文档。

This document defines the technical stack and system-layering principles for Joi Phase 1.
It is not merely a tooling checklist, but an architecture-constraint document for the Joi Agent Core.

本文档回答四个问题：
This document answers four questions:

1. Joi 的实时陪伴系统应当如何分层。
  How Joi’s real-time companion system should be layered.
2. 各层分别承担什么职责。
  What responsibilities each layer owns.
3. 哪些技术选型在 Phase 1 被默认写死。
  Which technical choices are treated as defaults in Phase 1.
4. 哪些工程红线不可被后续实现破坏。
  Which engineering red lines must not be broken by later implementation.

---

## 2. 技术总目标 / Technical North Star

Joi 的技术栈必须服务于同一个产品北极星：**惊艳级在场感**。

Joi’s technical stack must serve one product north star: **a stunning sense of presence**.

因此，技术选型的判断标准不是“是否流行”，而是是否能稳定支撑以下目标：
Therefore, the selection criteria are not “what is trendy,” but whether the stack can reliably support the following goals:

- 全双工语音  
Full-duplex voice interaction
- 多模态感知与反应  
Multimodal perception and response
- 人格一致性  
Persona consistency
- 长期记忆与关系连续性  
Long-term memory and relational continuity
- 可恢复的实时会话  
Recoverable real-time sessions
- 受权限控制的主动性与感知能力  
Permission-governed proactivity and sensing

---

## 3. 核心架构原则 / Core Architecture Principles

### 3.1 事件流优先 / Event-stream-first

Joi 不是传统的 request-response 系统，而是事件流系统。
Joi is not a traditional request-response system, but an event-stream system.

所有核心输入与输出都应进入统一事件流，例如：
All core inputs and outputs should enter a unified event stream, such as:

- `asr.partial`
- `asr.final`
- `llm.delta`
- `tts.chunk`
- `emotion.update`
- `avatar.expression`
- `avatar.lipsync`
- `interrupt.detected`
- `memory.candidate`
- `session.snapshot.saved`

任何阻塞式“大函数等最终结果返回”的实现，都不应成为核心交互链路的默认模式。
Any blocking “big function waiting for the final result” implementation must not be the default mode of the core interaction loop.

### 3.2 Logic / Presentation 分层 / Logic / Presentation separation

Joi Core 决定“应该如何回应”。
Presentation Layer 决定“如何把回应表现出来”。

Joi Core decides **how the system should respond**.
The Presentation Layer decides **how that response is manifested**.

逻辑层包括：
The logic layer includes:

- Session orchestration
- Dialogue planning
- Memory retrieval and write decisions
- Emotion arbitration
- Permission decisions
- Tool / skill invocation

表现层包括：
The presentation layer includes:

- TTS playback
- Subtitle rendering
- Lip sync
- Facial expressions
- Body motion
- Scene UI and camera presentation

### 3.3 Recovery by design / 可恢复优先

Joi 的核心不是一次回答，而是关系不断裂。
Joi’s core is not a single answer, but an unbroken relational experience.

因此系统必须从设计上支持：
Therefore, the system must support by design:

- transcript persistence
- state snapshots
- event logs
- replay logs
- reconnect and recovery

### 3.4 Permission as immune system / 权限系统即免疫层

Joi 越接近真实陪伴，越必须把边界能力下沉到系统底层。
The closer Joi gets to real companionship, the more important it is to move boundary control into the system foundation.

长期记忆写入、持续感知、主动提醒、外部账户访问等能力，默认都必须受 Permission Guard 约束。
Long-term memory writes, persistent sensing, proactive reminders, and external account access must all be governed by the Permission Guard by default.

### 3.5 参数化优先 / Configuration over hard-coding

Joi 的人格参数、关系行为规则、情绪阈值、记忆策略应尽量参数化。
Joi’s persona parameters, relational behavior rules, affect thresholds, and memory policies should be configurable whenever possible.

这样可以在不破坏 Agent Core 架构的前提下，支持未来的人格分化、路演模式和产品模式切换。
This allows future persona diversification and demo/product profile switching without breaking the Agent Core architecture.

---

## 4. Phase 1 默认技术主张 / Phase 1 Default Technology Positions

### 4.1 Agent Core 默认语言 / Default language for Agent Core

**TypeScript + Node.js** 为 Joi Phase 1 Agent Core 的默认技术栈。
**TypeScript + Node.js** is the default technical stack for the Joi Phase 1 Agent Core.

原因：
Reasons:

- 更适合流式 I/O 与高并发异步事件处理  
Better suited for streaming I/O and highly concurrent async event handling
- 更适合严格事件契约与 schema 管理  
Better suited for strict event contracts and schema management
- 更适合作为编排层与服务边界语言  
Better suited to orchestration layers and service boundaries
- 更适合与前端 / Unity 侧 JSON 协议协作  
Better suited to JSON-based cooperation with frontend / Unity runtimes

### 4.2 Python 的定位 / Role of Python

Python 保留给以下用途：
Python is reserved for the following use cases:

- 模型实验与验证  
Model experimentation and evaluation
- 离线分析与数据处理  
Offline analysis and data processing
- 训练、推理包装或辅助脚本  
Training, inference wrappers, or helper scripts
- 研究型原型  
Research prototypes

Python 不作为实时陪伴主编排层的默认骨架。
Python is not the default backbone for the real-time companion orchestration layer.

### 4.3 表现层首选 / Preferred presentation stack

**Unity** 是 Joi Phase 1 Presentation Layer 的首选实现。
**Unity** is the preferred implementation for the Joi Phase 1 Presentation Layer.

原因：
Reasons:

- 更成熟的角色动画系统  
More mature avatar animation systems
- 更成熟的 Blend Trees / Animator 管线  
More mature Blend Trees / Animator pipelines
- 更适合微表情、口型与动作融合  
Better for blending micro-expressions, lip sync, and motion
- 更适合高质量桌面 / 路演级视觉表现  
Better for high-quality desktop / demo-grade visual presentation

Web 端保留为后续轻量分发与降级路径，但不应为了 Web 优先而牺牲 Phase 1 的视觉在场感目标。
Web delivery remains a later lightweight distribution and degradation path, but Phase 1 must not sacrifice visual presence for web-first compromises.

---

## 5. 系统总分层 / Overall System Layers

Joi Phase 1 采用五层结构：
Joi Phase 1 adopts a five-layer structure:

### Layer 1: Client / Runtime Layer

包含：
Includes:

- Unity Avatar Runtime
- Local desktop client
- Debug runtime / test harness

职责：
Responsibilities:

- 接收用户输入  
Receive user input
- 驱动角色表现  
Drive avatar presentation
- 维护本地渲染状态  
Maintain local rendering state
- 承担本地缓冲、重连和部分降级逻辑  
Handle local buffering, reconnect, and part of the degradation logic

### Layer 2: Presentation Layer

包含：
Includes:

- TTS player
- Subtitle renderer
- Lip sync driver
- Expression driver
- Motion driver
- Scene / camera UI

职责：
Responsibilities:

- 把 Core 输出转成可见、可听、可感知的角色行为  
Convert Core outputs into visible, audible, and perceivable avatar behavior
- 在延迟或降级时维持“她仍然在场”的视觉连续性  
Preserve visual continuity when latency or degradation occurs

### Layer 3: Agent Core

包含：
Includes:

- Session Engine
- Event Bus
- Dialogue Engine
- Emotion Authority
- Memory Manager
- Permission Guard

职责：
Responsibilities:

- 管理会话生命周期  
Manage the session lifecycle
- 编排输入、推理、表达与记忆  
Orchestrate input, inference, expression, and memory
- 控制主动性和边界  
Control proactivity and boundaries
- 保持人格一致性与关系连续性  
Maintain persona consistency and relational continuity

### Layer 4: Perception / Tools Layer

包含：
Includes:

- ASR
- VAD
- Vision analysis
- Gesture / posture detection
- Proximity sensing
- External tools / plugins / skills

职责：
Responsibilities:

- 提供感知能力与外部能力接入  
Provide perception capability and external capability access
- 以受控工具形式向 Core 提供信息  
Expose information to the Core in controlled tool form

### Layer 5: Infra / Persistence Layer

包含：
Includes:

- Transcript store
- State snapshot store
- Memory store
- Metrics & tracing
- Replay logs
- Config / feature flags

职责：
Responsibilities:

- 持久化会话与关系数据  
Persist session and relational data
- 提供恢复、回放、评估与观测  
Provide recovery, replay, evaluation, and observability

---

## 6. Agent Core 详细拆分 / Agent Core Breakdown

### 6.1 Session Engine

职责：
Responsibilities:

- 创建 / 关闭 session  
Create / close sessions
- 管理 turn 与时间轴  
Manage turns and timelines
- 接收外部事件并进入总线  
Ingest external events into the bus
- 处理打断、恢复、重连  
Handle interruption, recovery, and reconnect
- 保存 session snapshot  
Save session snapshots

建议主接口：
Suggested primary interface:

```ts
submitEvent(input: JoiInputEvent): AsyncIterable<JoiEvent>
```

### 6.2 Event Bus

职责：
Responsibilities:

- 发布 / 订阅事件  
Publish / subscribe events
- 维持顺序与时间戳  
Preserve ordering and timestamps
- 支持多消费者并行消费  
Support multi-consumer parallel consumption

#### Event Schema 红线 / Event Schema red line

核心运行时不允许松散事件对象。
Loose event objects are forbidden in the core runtime.

要求：
Requirements:

- 所有事件必须有严格 schema  
All events must have strict schemas
- 推荐使用 `Zod` / `TypeBox` / `JSON Schema`  
Recommended: `Zod` / `TypeBox` / `JSON Schema`
- 事件版本必须可追踪  
Event versions must be traceable
- 不允许随手拼接未知 payload  
Ad-hoc unknown payloads are forbidden

建议统一事件结构：
Suggested unified event structure:

```ts
interface JoiEvent<T = unknown> {
  id: string
  sessionId: string
  turnId?: string
  type: string
  source: string
  ts: number
  priority?: number
  payload: T
  version: number
}
```

### 6.3 Dialogue Engine

职责：
Responsibilities:

- 整合 ASR、上下文、记忆召回与工具结果  
Integrate ASR, context, memory recalls, and tool results
- 生成 response plan 与文本流  
Generate response plans and text streams
- 输出 memory candidates 与 behavior hints  
Output memory candidates and behavior hints

输出不直接操纵 Unity 动画，而是输出结构化意图。
Its output must not directly manipulate Unity animation; it outputs structured intent instead.

### 6.4 Emotion Authority

职责：
Responsibilities:

- 判断 Joi 当前应呈现的外显情绪  
Decide the outward affect Joi should present now
- 控制语速、停顿、表情强度、动作幅度  
Control speaking pace, pauses, expression intensity, and motion amplitude
- 将用户情绪与 Joi 呈现情绪解耦  
Decouple user emotion from Joi’s presented emotion

#### Emotion Fast Path / 情绪快速通道

情绪相关事件允许使用快速通道。
Emotion-related events may use a fast path.

在完整文本输出前，系统可先触发低风险的聆听态、表情、凝视或姿态变化，以降低主观等待感。
Before full text output arrives, the system may trigger low-risk listening-state, expression, gaze, or posture changes to reduce subjective waiting time.

### 6.5 Memory Manager

职责：
Responsibilities:

- 记忆筛选  
Memory filtering
- 记忆写入候选生成  
Memory candidate generation
- 记忆检索与排序  
Memory retrieval and ranking
- 错误记忆修正与衰减  
False-memory correction and decay
- session handoff summary  
Session handoff summary generation

#### 结构性原则 / Structural principle

**Memory Store ≠ Vector DB**

Joi 的记忆层不能被简化为单一向量库。
Joi’s memory layer must not be reduced to a single vector database.

Phase 1 默认采用混合式结构：
Phase 1 defaults to a hybrid memory structure:

- Working Memory
- Episodic Memory
- Profile Memory
- Relationship Memory
- Session Handoff Summary

向量检索只是其中一种检索机制，而不是记忆系统本身。
Vector retrieval is only one retrieval mechanism, not the memory system itself.

架构上必须预留向图谱记忆演进的路径。
The architecture must preserve a path toward graph-ready memory evolution.

### 6.6 Permission Guard

职责：
Responsibilities:

- 审核长期记忆写入  
Review long-term memory writes
- 审核持续感知权限  
Review persistent sensing permissions
- 审核主动提醒与外部访问  
Review proactive reminders and external access
- 管理不同运行模式的权限边界  
Manage permission boundaries across runtime modes

建议权限模式：
Suggested permission modes:

- `default`
- `assist`
- `companion`
- `developer`

---

## 7. 状态管理策略 / State Management Strategy

Joi 必须使用**显式状态机**管理关键实时状态。
Joi must use **explicit state machines** to manage critical real-time states.

原因：
Reasons:

- 降低异步事件竞争条件  
Reduce async race conditions
- 便于保存与恢复 snapshot  
Simplify snapshot save and restore
- 使打断 / 恢复 / 沉默陪伴更可视化  
Make interruption / recovery / silent companionship more visible
- 为后续评估与回放提供清晰语义  
Provide clear semantics for later evaluation and replay

推荐：
Recommended:

- Session Engine 与 Dialogue Flow 优先采用强类型状态机框架  
Prefer strong-typed state-machine frameworks for Session Engine and Dialogue Flow
- 可选方案：`XState` 或同类显式状态机库  
Candidate: `XState` or similar explicit state-machine libraries

注意：本节只固化“需要显式状态机”，不在此文档中展开具体状态枚举；具体定义在 `03_State_Machine.md` 中完成。
Note: this section only fixes the requirement for explicit state machines; concrete state enumerations belong in `03_State_Machine.md`.

---

## 8. Presentation Layer 详细策略 / Presentation Layer Strategy

### 8.1 Unity 的职责 / Role of Unity

Unity 不是单纯的前端容器，而是 Joi Presence Engine 的主要承载层。
Unity is not merely a frontend shell, but the primary carrier of Joi’s Presence Engine.

它负责：
It is responsible for:

- 角色表演整合  
Avatar performance integration
- 表情、口型、动作融合  
Blending expression, lip sync, and motion
- 沉默陪伴与待机活性  
Silent companionship and idle aliveness
- 降级时的“在场感掩护”  
Presence-preserving degradation behavior

### 8.2 动作系统策略 / Motion strategy

Phase 1 采用：
Phase 1 adopts:

**模板动作 + 参数化调节**  
**Template motion + parameterized tuning**

推荐技术：
Recommended techniques:

- Unity Animator
- Blend Trees
- Animation Rigging
- Procedural micro-adjustments

目标不是一开始追求完全生成式动作，而是用稳定、可控、性能可接受的方式实现“活物感”。
The goal is not fully generative motion from day one, but stable, controllable, and performance-friendly aliveness.

### 8.3 面部与口型融合 / Face and lip-sync blending

口型驱动与表情驱动必须平滑融合。
Lip-sync driving and facial expression driving must blend smoothly.

原则：
Principles:

- 说话时面部不能僵死  
The face must not freeze during speech
- 表情不能破坏口型清晰度  
Expressions must not destroy lip-sync clarity
- 情绪变化不能跳变  
Affect changes must not pop abruptly

---

## 9. 感知与外部能力层 / Perception and External Capability Layer

### 9.1 ASR / VAD

目标：
Goals:

- 低延迟 partial ASR  
Low-latency partial ASR
- 稳定 final ASR  
Stable final ASR
- 打断检测  
Interruption detection
- 停顿与聆听态切换  
Pause detection and listening-state switching

### 9.2 Vision / Gesture / Proximity

目标：
Goals:

- 表情线索提取  
Facial cue extraction
- 姿态 / 手势事件化  
Posture / gesture eventization
- 距离 / 存在感知  
Proximity / presence sensing

原则：
Principles:

- 尽量向 Core 输出抽象事件，而不是原始高噪声数据  
Prefer exposing abstract events to the Core instead of raw noisy data
- 高风险感知必须受权限约束  
High-risk sensing must be permission-governed

### 9.3 Tools / Skills / Plugins / Adapters

Phase 1 不做重生态，但必须预留清晰挂载位：
Phase 1 does not build a heavy ecosystem, but must reserve clear attachment points:

- **Tool**: 单一能力调用  
Single capability invocation
- **Skill**: 可复用陪伴工作流  
Reusable companion workflow
- **Plugin**: 外部服务或设备集成  
External service or device integration
- **Adapter / Protocol**: 第三方协议统一层  
Third-party protocol unification layer

---

## 10. 持久化、恢复与可靠性 / Persistence, Recovery, and Reliability

### 10.1 必须持久化的对象 / Objects that must be persisted

Phase 1 默认持久化：
Phase 1 persists by default:

- transcript
- event log
- session snapshot
- current emotion state
- current avatar state summary
- memory candidates
- permission context

### 10.2 Recovery requirements / 恢复要求

系统异常后应支持：
After failures, the system should support:

- session reconstruction
- snapshot loading
- latest turn restoration
- incomplete high-risk action discard
- replay-assisted debugging

### 10.3 Runtime network tolerance / 运行时网络容错

由于 Joi 当前开发与运行拓扑包含“日本 VPS + 本地 Windows Unity”链路，系统不得把网络稳定视为默认前提。
Because Joi currently involves a “Japan VPS + local Windows Unity” topology, the system must not assume stable networking by default.

要求：
Requirements:

- jitter buffer
- reconnect strategy
- stream timeout handling
- replay alignment after reconnect
- graceful fallback when remote generation is slow

### 10.4 Graceful degradation via presentation / 通过表现层做平滑降级

降级不是停住。
Degradation does not mean freezing.

当网络、TTS 或 LLM 响应变慢时，Presentation Layer 应自动切换到：
When networking, TTS, or LLM responses slow down, the Presentation Layer should automatically switch into:

- 思考态  
thinking state
- 聆听态  
listening state
- 等待态  
waiting state
- 沉默陪伴态  
silent companion state

以视觉连续性掩盖计算或网络延迟。
This preserves visual continuity and masks compute or network delay.

---

## Replay & Evidence Infrastructure / 回放与证据基础设施

Joi 的回放系统不是调试附属物，而是 Agent Core 的正式能力。  
The replay system in Joi is not a debugging accessory, but a formal capability of the Agent Core.

它至少服务以下目标：  
It serves at least the following goals:

- 中断失败复盘  
postmortem analysis of interruption failures
- 语音 / 字幕 / 口型 / 表情错位复盘  
postmortem analysis of speech, subtitle, lip-sync, and expression mismatch
- 情绪快通道误触发复盘  
review of false-triggered emotion fast-path behavior
- 记忆写入错误归因  
attribution of memory write errors
- 周实验日志中的证据引用  
evidence referencing in weekly experiment logs

### Replay System Layers / 回放系统分层

Joi 的回放与证据基础设施建议分为四层：  
Joi’s replay and evidence infrastructure should be organized into four layers:

#### 1. Event Log Layer / 事件日志层

存储统一事件流，是回放的骨架。  
Stores the unified event stream and acts as the backbone of replay.

建议格式：  
Suggested format:

- append-only JSONL
- or an equivalent stream-oriented append format

#### 2. Snapshot Layer / 快照层

存储关键状态快照，用于恢复与跳点回放。  
Stores key state snapshots for recovery and checkpoint replay.

典型内容包括：  
Typical contents include:

- current behavior state
- current emotion state
- current turn boundary
- current TTS context
- interruption context
- avatar outward baseline

#### 3. Media Evidence Layer / 媒体证据层

存储音频切片、录屏片段、字幕导出、关键帧等证据。  
Stores audio clips, screen recordings, subtitle exports, key frames, and similar evidence.

原则上，大媒体文件不应直接塞入事件流。  
As a principle, large media files should not be embedded directly inside the event stream.

#### 4. Replay Manifest Layer / 回放索引层

存储一条回放会话的索引信息，用于把事件、快照、媒体和实验日志连接起来。  
Stores indexing information for a replay session and connects events, snapshots, media, and experiment logs together.

### Core Principles / 核心原则

#### Principle A — Append-first, not mutation-first

回放数据优先采用追加写入，而不是随意覆盖。  
Replay data should be append-first rather than mutation-first.

#### Principle B — Events and media are separable but linkable

事件流与媒体证据必须分离存储，但必须能够稳定关联。  
Event streams and media evidence must be stored separately, but they must remain stably linkable.

#### Principle C — Replay must be reconstructable by time

回放必须依赖统一时间语义来重建，而不是依赖存储顺序猜测。  
Replay must be reconstructed through unified temporal semantics rather than guessed from storage order.

#### Principle D — Evidence storage is part of runtime reliability

证据存储不是附属功能，而是运行时可靠性的一部分。  
Evidence storage is not an accessory feature, but part of runtime reliability.

#### Principle E — Sensitive raw data should be minimized

对原始敏感数据的保存应尽量最小化，优先保存抽象化、可追踪、可回放的必要证据。  
Storage of raw sensitive data should be minimized whenever possible, favoring abstracted, traceable, and replayable evidence.

### Suggested Data Shape / 建议数据结构

```ts
type ReplayManifest = {
  replayId: string
  sessionId: string
  turnRange?: [string, string]
  startedAt: number
  endedAt?: number
  eventLogRef: string
  snapshotRefs: string[]
  mediaRefs: string[]
  tags?: string[]
  relatedWeeklyLogIds?: string[]
}
```

其中：  
Where:

- `eventLogRef` 指向 append-only 事件流文件  
`eventLogRef` points to the append-only event log
- `snapshotRefs` 指向关键快照  
`snapshotRefs` points to key snapshots
- `mediaRefs` 指向音频、视频、字幕等媒体证据  
`mediaRefs` points to audio, video, subtitle, and related evidence
- `relatedWeeklyLogIds` 用于连接 `06_Weekly_Log.md` 中的实验记录  
`relatedWeeklyLogIds` links replay evidence back to experiment records in `06_Weekly_Log.md`

### Final Constraint / 最终约束

Joi 的回放系统必须能回答：  
Joi’s replay system must be able to answer:

- 当时到底发生了什么  
what exactly happened
- 为什么会发生  
why it happened
- 用户当时感受到的顺序是什么  
what sequence the user actually perceived
- 哪条证据支撑这次架构判断  
which evidence supports the architectural judgment

---

## 11. 观测、评估与调试 / Observability, Evaluation, and Debugging

Joi 的评估不能只看功能正确率，还必须看体验成立度。
Joi evaluation must not stop at functional correctness; it must also measure experiential validity.

Phase 1 至少应支持以下观测能力：
Phase 1 should support at least the following observability capabilities:

- structured logs
- event traces
- latency breakdown
- replay logs
- memory write audit
- interruption audit
- emotion fast-path audit

建议核心评估指标：
Suggested core evaluation metrics:

- perceived presence score
- interruption recovery naturalness
- persona drift rate
- memory correctness rate
- proactive overreach rate
- response latency profile

---

## 12. Feature Flags / 特性开关

Phase 1 应使用 feature flags 保护复杂能力，避免把所有高成本能力绑定成单一运行配置。
Phase 1 should use feature flags to protect complex capabilities instead of binding all high-cost features into one runtime profile.

### 12.1 Runtime Profiles / 运行时配置档

Joi Phase 1 不应只有一套“所有能力全部打开”的单一运行配置。  
Joi Phase 1 must not rely on a single runtime profile with every capability switched on.

系统至少应明确支持以下三类运行时配置档：  
The system should explicitly support at least the following runtime profiles:

#### `demo`

用于路演、受控展示与高冲击短流程。  
Used for demos, controlled showcases, and high-impact short flows.

特征：  
Characteristics:

- 允许关键资源预热  
allows critical-resource prewarming
- 允许更激进的表现层掩护  
allows more aggressive presentation masking
- 优先保证首轮惊艳感  
prioritizes first-impression wow effect
- 允许对桥段进行受控预设  
allows controlled preset support for curated beats

#### `product`

用于真实产品体验与长期稳定陪伴。  
Used for real product experience and long-session stable companionship.

特征：  
Characteristics:

- 更保守的主动性与情绪强度  
more conservative proactivity and affect intensity
- 更严格的边界与恢复要求  
stricter boundary and recovery requirements
- 更强调可解释性、可恢复性与一致性  
stronger emphasis on explainability, recoverability, and consistency

#### `developer`

用于调试、回放、诊断与实验。  
Used for debugging, replay, diagnostics, and experimentation.

特征：  
Characteristics:

- 更高的日志与 tracing 可见性  
higher visibility for logs and tracing
- 更开放的调试开关  
more open debugging switches
- 允许更丰富的 replay / metrics / inspection 输出  
allows richer replay, metrics, and inspection outputs

### 12.2 Runtime Profiles 与 Feature Flags 的关系 / Relationship Between Runtime Profiles and Feature Flags

运行时配置档用于定义一套成组策略，feature flags 用于精细开关。  
Runtime profiles define grouped operating behavior, while feature flags provide fine-grained toggles.

原则上应优先采用：  
As a principle, the system should prefer:

- `RUN_PROFILE=demo | product | developer`

而不是把 demo / product 只写成分散的布尔开关。  
rather than expressing demo/product only as scattered boolean flags.

### 12.3 原则 / Principle

**双轨产品策略必须在技术层落成运行时配置语义，而不能只停留在产品讨论层。**  
**The dual-track product strategy must become explicit runtime-profile semantics at the technical layer, not remain only a product discussion.**

建议首批：
Suggested initial flags:

- `RUN_PROFILE`
- `VOICE_MODE`
- `VISION_MODE`
- `MEMORY_MODE`
- `PROXIMITY_MODE`
- `DEBUG_REPLAY`
- `DEVELOPER_PERMISSION`

---

## 13. Phase 1 明确不做 / Explicit Non-Goals for Phase 1

以下内容不作为 Phase 1 技术栈强制目标：
The following are not mandatory Phase 1 technical-stack goals:

- 多代理重编排实时运行时  
Heavy multi-agent real-time orchestration
- 纯生成式复杂全身动作系统  
Fully generative complex full-body motion
- 完整 UGC 平台基础设施  
Full UGC platform infrastructure
- Web-first 视觉妥协方案  
Web-first visual compromise paths
- 临床级情绪诊断系统  
Clinical-grade affect diagnosis systems

---

## 14. 最终技术陈述 / Final Technical Statement

Joi Phase 1 的技术栈，不是围绕“堆更多模型能力”构建的。
The Joi Phase 1 stack is not built around “adding more model capability.”

它围绕以下核心目标构建：
It is built around the following core goals:

- 让全双工语音成立  
Make full-duplex voice interaction real
- 让多模态反应成立  
Make multimodal response real
- 让长期关系成立  
Make long-term relational continuity real
- 让在场感在异常和延迟下仍尽可能成立  
Preserve presence even under failure and latency

因此，Joi Phase 1 的技术路线可以概括为：
Therefore, the Joi Phase 1 technical direction can be summarized as:

> **TypeScript / Node.js 作为实时 Agent Core，Unity 作为表现层首选，事件流作为交互主骨架，结构化记忆与权限系统作为关系连续性的底层保障。**
>
> **TypeScript / Node.js as the real-time Agent Core, Unity as the preferred Presentation Layer, event streams as the primary interaction backbone, and structured memory plus permission control as the foundation of relational continuity.**

