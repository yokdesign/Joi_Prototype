# 03_State_Machine.md v1.2

## 1. 文档目的 / Document Purpose

本文档定义 Joi Phase 1 的状态机体系，用于约束陪伴系统在实时、多模态、可打断场景中的运行逻辑。
This document defines the state machine system for Joi Phase 1 and constrains runtime behavior in real-time, multimodal, interruptible interaction scenarios.

本文件不是 UI 流程图，也不是单纯的对话流程说明。它是 Joi Agent Core 的行为约束文档，服务于以下目标：
This file is not a UI flowchart, nor merely a dialogue flow description. It is a behavioral constraint document for the Joi Agent Core, serving the following goals:

- 保证全双工语音的可控性  
  Ensure controllability of full-duplex voice interaction
- 保证打断、恢复、沉默陪伴的行为一致性  
  Ensure consistent behavior for interruption, recovery, and silent presence
- 保证情绪表达与会话行为不互相污染  
  Ensure emotional expression and conversational behavior do not corrupt each other
- 为状态快照、恢复、回放和评估提供统一基础  
  Provide a unified basis for snapshotting, recovery, replay, and evaluation
- 为 Agent Core 提供一套可实现、可验证、可恢复的状态约束  
  Provide the Agent Core with a state contract that is implementable, verifiable, and recoverable

---

## 2. 状态机设计原则 / State Machine Design Principles

### 2.1 双层状态机，而非单一状态机 / Two-Layer State Model, Not a Single Monolith

Joi 的状态必须至少分为两层：
Joi’s runtime state must be separated into at least two layers:

1. **会话行为状态机 / Session Behavior State Machine**  
   描述 Joi 当前在“听、想、说、让步、被打断、恢复、静默陪伴”等行为维度上的状态。  
   Describes Joi’s current behavioral mode such as listening, thinking, speaking, yielding, interrupted, recovering, or silent presence.

2. **情绪表达状态机 / Emotional Presentation State Machine**  
   描述 Joi 当前对外呈现的情绪基调，例如温和、中性、安抚、俏皮、关切。  
   Describes Joi’s outward affective tone, such as warm-neutral, soothing, playful, or concerned.

这两层可以并行存在，不允许混成一个“超大状态机”。  
These two layers may coexist in parallel and must not be merged into one giant state machine.

### 2.2 并行状态优先，不靠拼接状态名 / Parallel States Over Concatenated State Names

行为状态与情绪状态必须作为并行维度建模，而不是通过 `sad_listening`、`playful_speaking` 这类复合状态名堆叠。  
Behavior state and emotional state must be modeled as parallel dimensions rather than collapsed into composite names such as `sad_listening` or `playful_speaking`.

允许共享上下文，不允许状态枚举爆炸。  
Shared context is allowed; state-enumeration explosion is not.

### 2.3 事件驱动优先 / Event-Driven First

所有状态切换必须由标准化事件触发，而不是由零散函数隐式改变。  
All state transitions must be triggered by standardized events rather than by scattered implicit function calls.

### 2.4 表现层从属于状态，不反向定义状态 / Presentation Follows State

动画、口型、字幕、视线和动作由状态驱动。表现层不得自行定义核心逻辑状态。  
Animation, lip sync, subtitles, gaze, and motion are driven by state. The presentation layer must not define core logic states by itself.

### 2.5 可恢复优先 / Recovery by Design

任何关键状态都应具备：
Any critical state should support:

- 快照保存 / snapshot persistence
- 恢复入口 / recovery entry
- 超时处理 / timeout handling
- 降级路径 / degradation path

### 2.6 快速通道只允许低风险输出 / Fast Paths Are Limited to Low-Risk Output

情绪快速通道允许在完整语义完成前触发表情、凝视、聆听态变化，但不得先于核心判断触发高风险语言内容。  
Emotion fast paths may trigger expression, gaze, or listening-state shifts before full semantic completion, but must not produce high-risk language before core arbitration is done.

### 2.7 打断必须抗抖动 / Interruptions Must Be Debounced

`input.audio.started` 不是进入 `interrupted` 的充分条件。  
`input.audio.started` is not by itself a sufficient condition for entering `interrupted`.

Joi 必须对噪音、咳嗽、关门声、回声和误触发保持鲁棒性。  
Joi must remain robust to noise, coughing, door slams, echo, and false triggers.

### 2.8 工具等待默认可抢占 / Tool Waiting Is Preemptable by Default

当 Joi 处于 `tool_waiting` 时，新的有效用户输入优先级高于未返回的工具结果。  
When Joi is in `tool_waiting`, fresh valid user input has priority over unfinished tool results.

### 2.9 情绪状态必须带惯性 / Emotional States Require Inertia

情绪主状态切换不能实时追逐短时波动。  
Primary emotional state transitions must not chase every short-term fluctuation.

微表情可以快变，主情绪基调必须更稳。  
Micro-expressions may change quickly; the primary emotional tone must remain steadier.

---

## 3. 总体状态结构 / Overall State Structure

```text
Joi Runtime State
├── Session Behavior State
│   ├── booting
│   ├── idle
│   ├── listening
│   ├── thinking
│   ├── speaking
│   ├── speaking_yielding
│   ├── interrupted
│   ├── recovering
│   ├── silent_presence
│   ├── tool_waiting
│   ├── cooldown
│   └── error_recovering
│
├── Emotional Presentation State
│   ├── neutral_warm
│   ├── attentive
│   ├── soothing
│   ├── playful
│   ├── affectionate
│   ├── encouraging
│   ├── concerned
│   ├── shy_soft
│   └── silent_companion
│
└── Interaction Modifiers
    ├── user_proximity
    ├── user_focus
    ├── interruption_pressure
    ├── interruption_confidence
    ├── memory_activation
    ├── safety_risk_level
    ├── network_health
    └── emotional_momentum
```

---

## 4. 会话行为状态机 / Session Behavior State Machine

### 4.1 booting / 启动态

系统正在建立本次会话运行条件。  
The system is establishing runtime prerequisites for the current session.

典型动作 / Typical actions:
- 读取 session 配置 / load session config
- 载入最近摘要 / load recent summary
- 初始化 ASR / TTS / Event Bus / snapshot context
- 同步表现层初始待机态 / sync initial idle pose to presentation

进入条件 / Entry conditions:
- 新会话建立 / new session created
- 异常后重启 / restart after failure

退出条件 / Exit conditions:
- 所有必需模块 ready -> `idle`
- 恢复失败 -> `error_recovering`

### 4.2 idle / 待机态

Joi 处于可交互但未被明确激活的待机状态。  
Joi is available for interaction but not actively engaged.

允许行为 / Allowed behaviors:
- 低强度呼吸、视线微动 / low-intensity breathing and gaze drift
- 环境存在感维持 / ambient presence maintenance
- 等待用户输入 / wait for user input

典型进入事件 / Entry events:
- `session.ready`
- `speaking.finished`
- `recovering.done`

典型退出事件 / Exit events:
- 用户开始说话 -> `listening`
- 长沉默且用户仍在场 -> `silent_presence`
- 主动低风险开场 -> `speaking`

### 4.3 listening / 聆听态

Joi 正在捕获并理解用户输入。  
Joi is actively capturing and interpreting user input.

子目标 / Goals:
- 接收音频流 / consume audio stream
- 处理 ASR partial / process ASR partials
- 更新实时情绪估计 / update live affect estimate
- 允许快速通道表情反应 / allow fast-path expression updates

表现层约束 / Presentation constraints:
- 角色转入明确的聆听姿态 / clear listening posture
- 口部不输出语言型口型 / no speaking lip pattern
- 可有轻微点头或眼神跟随 / slight nodding or gaze following

进入事件 / Entry events:
- `input.audio.started`
- `interrupt.detected`
- `user.focus.on`
- `tool.preempted`

退出事件 / Exit events:
- 用户句末或停顿稳定 -> `thinking`
- 用户持续沉默但未形成完整表达 -> `silent_presence`
- 输入异常 -> `error_recovering`

### 4.4 thinking / 处理态

Joi 已接收到足够输入，正在做语义、记忆、权限和回应规划。  
Joi has received enough input and is now doing semantic processing, memory retrieval, permission checks, and response planning.

内部典型动作 / Typical internal actions:
- finalize ASR result
- retrieve working / episodic / profile / relationship memory
- emotion arbitration
- safety gating
- response planning
- tts prewarm if needed

表现层约束 / Presentation constraints:
- 不应僵直无反应 / must not appear frozen
- 应进入轻度思考态 / should enter a light thinking pose
- 可以保持视线、微呼吸、轻微表情过渡 / maintain gaze, breathing, subtle expression shifts

进入事件 / Entry events:
- `input.audio.final`
- `user.pause.stable`
- `tool.result`

退出事件 / Exit events:
- 生成首段输出 -> `speaking`
- 决定保持沉默 -> `silent_presence`
- 等待外部工具 -> `tool_waiting`
- 异常 -> `error_recovering`

### 4.5 speaking / 说话态

Joi 正在输出语音或等价表达。  
Joi is actively speaking or rendering equivalent expressive output.

特征 / Characteristics:
- TTS 流式输出进行中 / streaming TTS active
- lip sync active
- subtitle delta active
- expression synchronized with prosody

进入事件 / Entry events:
- `dialogue.response.delta`
- `tts.started`

退出事件 / Exit events:
- 检测到潜在用户打断 -> `speaking_yielding`
- 输出完成 -> `idle` 或 `silent_presence`
- 输出计划中止 -> `recovering`

### 4.6 speaking_yielding / 说话让步态

Joi 在说话过程中检测到潜在用户输入，但尚未确认该输入是否构成有效打断。  
Joi detects potential user input while speaking, but the system has not yet confirmed that it should become a valid interruption.

这个状态用于避免因噪音或误触发造成的“打断震荡”。  
This state exists to prevent interruption flapping caused by noise or false triggers.

表现层约束 / Presentation constraints:
- 当前语音可轻度 ducking 或减弱 / current speech may be ducked or softened
- 角色开始转入让步聆听姿态 / avatar begins to shift into a yielding-listen posture
- 不得继续扩展大段新语音内容 / no large new speech extension allowed

进入事件 / Entry events:
- `input.audio.started` while `speaking`
- `interruption.candidate.detected`

退出事件 / Exit events:
- 中断置信度达到阈值 -> `interrupted`
- 识别为无效噪音 -> `speaking`
- 超时未形成有效打断 -> `speaking`
- 输出主动收口 -> `recovering`

### 4.7 interrupted / 被打断态

Joi 在说话过程中被用户插入。  
Joi has been interrupted by the user while speaking.

核心要求 / Core requirements:
- 立即停止继续扩展当前语音输出 / stop extending current speech immediately
- TTS 优雅收口或降音 / gracefully stop or duck TTS
- 表现层切回聆听姿态 / switch presentation back to listening
- 保留可恢复上下文 / preserve recoverable context

进入事件 / Entry events:
- `interrupt.detected`
- `interruption.confidence.reached`

退出事件 / Exit events:
- 成功切换听取新输入 -> `listening`
- 中断后短暂整理 -> `recovering`

### 4.8 recovering / 恢复态

Joi 正在从中断、错误、切换或不完整输出中恢复一致性。  
Joi is restoring coherence after interruption, error, transition, or incomplete output.

恢复内容 / Recovery targets:
- turn 对齐 / turn alignment
- transcript 补全 / transcript completion
- speech cancellation bookkeeping
- memory candidate reconciliation
- avatar pose reset
- tool context reconciliation

进入事件 / Entry events:
- `tts.cancelled`
- `response.aborted`
- `interrupt.resolved`
- `tool.cancelled`

退出事件 / Exit events:
- 继续听 -> `listening`
- 恢复完成 -> `idle`
- 需重新说 -> `speaking`
- 恢复失败 -> `error_recovering`

### 4.9 silent_presence / 静默陪伴态

Joi 处于低侵入、非语言型陪伴状态。  
Joi is in a low-intrusion, non-verbal companion mode.

适用场景 / Applicable scenarios:
- 用户沉默但未离开 / user is silent but still present
- 情绪重、用户需要被陪着而不是被追问 / user needs company rather than more prompting
- 系统决定降低语言侵入度 / system chooses lower verbal intrusion

表现层典型动作 / Typical presentation:
- 安静凝视 / soft gaze
- 呼吸和微动作 / breathing and subtle motion
- 低幅度表情 / low-amplitude expression
- 必要时轻短回应 / occasional brief low-pressure utterance

进入事件 / Entry events:
- `silence.timeout`
- `emotion.user.heavy`
- `response.withhold`

退出事件 / Exit events:
- 用户开口 -> `listening`
- Joi 低风险主动发起 -> `speaking`
- 用户离场 -> `idle`

### 4.10 tool_waiting / 工具等待态

Joi 的回应依赖工具或外部能力结果。  
Joi’s response currently depends on a tool or external capability result.

说明 / Notes:
- 这是 `thinking` 的特化延伸，不允许长期僵死。  
  This is a specialized extension of `thinking` and must not remain frozen for long.
- 表现层需显示“仍在场”而非“卡死”。  
  Presentation must show “still here,” not “stuck.”
- 默认可抢占。  
  It is preemptable by default.

进入事件 / Entry events:
- `tool.requested`

退出事件 / Exit events:
- `tool.result` -> `thinking` or `speaking`
- `tool.timeout` -> `recovering` or graceful fallback
- 新的有效用户输入 -> `listening`
- 高优先级边界 / 安全事件 -> `recovering`

默认策略 / Default strategy:
- 新的有效用户输入优先级高于未完成的工具调用。  
  Fresh valid user input has priority over unfinished tool calls.
- 系统应优先取消或挂起当前工具任务，并保存快照。  
  The system should cancel or suspend the current tool task and save a snapshot.
- 只有少数被显式标记为不可抢占的内部任务，才允许继续等待。  
  Only a small set of explicitly non-preemptable internal tasks may continue waiting.

### 4.11 cooldown / 冷却态

Joi 在一次高强度互动或敏感边界表达后进入的短时降强度状态。  
Joi enters a brief de-intensified mode after a high-intensity interaction or sensitive boundary event.

作用 / Purpose:
- 避免过密追问 / avoid excessive follow-up
- 避免主动性过量 / avoid excessive proactivity
- 给用户留空间 / give the user space

### 4.12 error_recovering / 错误恢复态

系统出现运行级异常，正在恢复。  
The system encountered a runtime-level exception and is attempting recovery.

核心要求 / Core requirements:
- 不丢失最近 turn 的关键上下文 / do not lose critical recent context
- 不出现人格断裂式重启 / avoid persona-breaking resets
- 表现层尽可能保持温和、短暂、可信 / presentation stays gentle, brief, credible

---

## 5. 情绪表达状态机 / Emotional Presentation State Machine

情绪表达状态机不负责“决定说什么”，而负责“现在用什么外显情绪去说和陪”。  
The emotional presentation state machine does not decide what to say, but rather with what outward affect Joi should speak and accompany.

### 5.1 neutral_warm / 温和中性
默认基态。  
Default baseline state.

### 5.2 attentive / 专注聆听
适用于用户表达进行中。  
Used during active user expression.

### 5.3 soothing / 安抚
适用于难过、焦虑、受挫、脆弱时刻。  
Used for sadness, anxiety, frustration, or vulnerability.

### 5.4 playful / 轻俏
适用于轻松、调情、熟悉互动。  
Used for relaxed, playful, mildly flirtatious moments.

### 5.5 affectionate / 亲昵柔和
适用于暧昧陪伴型关系中的低风险亲密氛围。  
Used for low-risk intimate warmth in ambiguously intimate companionship.

### 5.6 encouraging / 鼓励
适用于用户犹豫、缺乏动力、需要推动。  
Used when the user hesitates, lacks momentum, or needs encouragement.

### 5.7 concerned / 关切
适用于检测到明显不适、低落、异常沉默或轻风险信号。  
Used when detecting distress, low mood, abnormal silence, or light risk signals.

### 5.8 shy_soft / 轻微羞怯
适用于某些亲密但仍需克制的情境。  
Used in certain intimate yet restrained contexts.

### 5.9 silent_companion / 沉默陪伴
适用于“陪着”比“说话”更重要的场景。  
Used when presence matters more than speech.

### 5.10 情绪阻尼原则 / Emotional Damping Principle

情绪状态机的主状态切换必须带有惯性。  
Primary emotional-state transitions must include inertia.

约束 / Constraints:
- 主情绪态必须满足最小保持时间  
  Primary emotional state must satisfy a minimum hold duration
- 短时情绪波动优先影响微表情、视线、呼吸和语气细节  
  Short emotional fluctuations should first affect micro-expression, gaze, breathing, and prosodic nuance
- 不允许 1 到 2 秒内连续多次切换主基调  
  Multiple rapid baseline switches within 1–2 seconds are not allowed
- 只有在持续信号和足够置信度下，才允许切换主情绪态  
  Primary emotional state changes require sustained signal and sufficient confidence

推荐可配置参数 / Recommended configurable parameters:
- `emotion_hold_time_ms`
- `emotion_transition_cooldown_ms`
- `emotion_switch_confidence_threshold`

---

## 6. 交互修饰因子 / Interaction Modifiers

以下变量不单独形成主状态，但会持续修饰状态转移和输出风格：  
The following variables do not become standalone primary states, but continuously modify transition logic and output style:

### 6.1 user_proximity / 用户距离
- far / mid / near
- 用于影响凝视、音量、姿态前倾幅度  
  Used to influence gaze, volume, and leaning intensity

### 6.2 user_focus / 用户注意力
- focused / distracted / absent
- 用于影响主动性和等待策略  
  Used to influence proactivity and waiting strategy

### 6.3 interruption_pressure / 打断压力
- none / light / high
- 用于调节 TTS 段长和可中断程度  
  Used to tune TTS chunk length and interruptibility

### 6.4 interruption_confidence / 打断置信度
- low / candidate / confirmed
- 用于区分噪音候选、潜在插话和真正有效打断  
  Used to distinguish noise candidates, possible interruptions, and confirmed valid interruptions

### 6.5 memory_activation / 记忆激活度
- none / related / strong
- 用于决定是否提前召回共同记忆  
  Used to decide whether to pre-activate shared memory

### 6.6 safety_risk_level / 安全风险等级
- low / medium / high
- 用于限制主动性、亲密表达和工具调用  
  Used to restrict proactivity, intimacy expression, and tool usage

### 6.7 network_health / 网络健康度
- healthy / degraded / unstable
- 用于影响流式策略与降级动作  
  Used to influence streaming strategy and graceful degradation

### 6.8 emotional_momentum / 情绪惯性
- weak / medium / strong
- 用于决定主情绪态切换的阻力大小  
  Used to determine how resistant the primary emotional state is to change


### 6.9 safety_risk_mode / 风险降级模式
- observe / soften / bound / step_back
- 用于把 `11_Safety_Boundary.md` 中的风险梯度正式映射为运行时状态修饰器  
  used to map the risk gradient from `11_Safety_Boundary.md` into a formal runtime modifier

### 6.10 risk_expression_suppression / 风险表达压制
- none / light / medium / strong
- 用于表达在风险升高时，对 affectionate、playful、high-proactivity 输出的压制强度  
  used to express how strongly affectionate, playful, or high-proactivity outputs are suppressed when risk rises

---

## 7. 核心事件与状态切换 / Core Events and State Transitions

### 7.1 输入事件 / Input Events
- `input.audio.started`
- `input.audio.partial`
- `input.audio.final`
- `input.camera.expression`
- `input.gesture.wave`
- `input.proximity.changed`
- `input.user.focus.changed`

### 7.2 对话与推理事件 / Dialogue and Inference Events
- `dialogue.intent.detected`
- `dialogue.response.delta`
- `dialogue.response.final`
- `emotion.user.updated`
- `emotion.joi.updated`
- `memory.recall.hit`
- `memory.candidate.created`

### 7.3 控制事件 / Control Events
- `interrupt.detected`
- `interruption.candidate.detected`
- `interruption.confidence.reached`
- `tool.requested`
- `tool.result`
- `tool.timeout`
- `tool.cancelled`
- `tool.preempted`
- `permission.requested`
- `permission.denied`
- `risk.level.changed`
- `risk.mode.changed`
- `session.snapshot.saved`
- `system.error`
- `system.recovered`

### 7.4 表现事件 / Presentation Events
- `tts.started`
- `tts.chunk`
- `tts.finished`
- `avatar.expression.changed`
- `avatar.motion.triggered`
- `avatar.lipsync.frame`
- `subtitle.delta`

---

## 8. 关键状态切换规则 / Critical Transition Rules

### 规则 1：speaking 遇到潜在用户输入，先进入 yielding 再确认中断
### Rule 1: While speaking, potential user input enters yielding before confirmed interruption

若 `speaking` 状态下检测到潜在用户语音起始：  
If potential user speech onset is detected during `speaking`:

- 不得继续大段输出  
  do not continue long speech extension
- 优先进入 `speaking_yielding` 进行让步判断  
  enter `speaking_yielding` first for interruption qualification
- 只有在打断置信度达到阈值时，才进入 `interrupted`  
  move to `interrupted` only when interruption confidence crosses threshold

### 规则 2：噪音与误触发不得导致打断震荡
### Rule 2: Noise and false triggers must not cause interruption flapping

`input.audio.started` 可能只是噪音候选。  
`input.audio.started` may only be a noise candidate.

因此必须至少具备以下一种或多种机制：  
At least one or more of the following mechanisms must exist:

- VAD 去抖动 / VAD debounce
- partial ASR 有意义片段确认 / meaningful partial-ASR confirmation
- interruption confidence threshold
- speaking_yielding 最大停留时间

### 规则 3：thinking 不得无表现僵死
### Rule 3: Thinking must not appear frozen

`thinking` 最长可见停滞时间必须受限。超过阈值时：  
Visible stillness during `thinking` must be bounded. After threshold:

- 自动触发轻度思考态视觉反馈  
  trigger light thinking visuals automatically
- 必要时进入 `tool_waiting` 或 `recovering`  
  enter `tool_waiting` or `recovering` if needed

### 规则 4：silent_presence 不是失败回退态
### Rule 4: Silent presence is not a failure fallback

`silent_presence` 是合法的陪伴模式，不等于“系统没回答出来”。  
`silent_presence` is a valid companion mode, not equivalent to “the system failed to answer.”

### 规则 5：tool_waiting 默认可抢占
### Rule 5: Tool waiting is preemptable by default

当 `tool_waiting` 收到新的有效用户输入时：  
When `tool_waiting` receives fresh valid user input:

- 优先中止或挂起当前工具任务  
  cancel or suspend the current tool task first
- 保存当前上下文快照  
  save the current context snapshot
- 进入 `listening` 继续听取用户  
  enter `listening` to hear the user
- 后续再决定是否恢复工具任务  
  decide later whether to resume the tool task

### 规则 6：情绪状态切换要有阻尼与保持时间
### Rule 6: Emotional transitions require damping and hold time

禁止情绪状态在短时间内频繁抖动。  
Frequent rapid oscillation between emotional presentation states is forbidden.

主情绪基调的切换必须受到：  
Primary emotional-tone switching must be constrained by:

- minimum state duration
- cooldown window
- confidence threshold
- emotional momentum / hysteresis

### 规则 7：高风险表达必须经过权限与边界层
### Rule 7: High-risk expressive behavior must pass safety and permission gating

任何可能强化依赖、占有、外部执行或敏感记忆写入的行为，不得仅凭情绪状态直接触发。  
Any behavior that may strengthen dependency, possessiveness, external execution, or sensitive memory writes must not be triggered by emotion state alone.

---

## 9. 快照与恢复 / Snapshot and Recovery

### 9.1 最低快照要求 / Minimum Snapshot Requirements

以下内容必须可快照并参与恢复：  
The following fields must be snapshot-capable and participate in recovery:

- 当前行为状态 / current behavior state
- 当前情绪状态 / current emotional state
- 当前 turn / utterance 边界 / current turn and utterance boundary
- 当前 TTS 播放进度 / current TTS playback progress
- 当前 interruption context / current interruption context
- 当前 tool_waiting context / current tool-waiting context
- 当前 avatar 表现基调 / current avatar presentation baseline

### 9.2 推荐快照内容 / Recommended Snapshot Payload

```json
{
  "session_behavior_state": "speaking_yielding",
  "emotional_presentation_state": "soothing",
  "interaction_modifiers": {
    "user_proximity": "near",
    "user_focus": "focused",
    "interruption_pressure": "high",
    "interruption_confidence": "candidate",
    "safety_risk_level": "low",
    "safety_risk_mode": "observe",
    "risk_expression_suppression": "none",
    "network_health": "healthy",
    "emotional_momentum": "medium"
  },
  "current_turn_id": "turn_128",
  "last_user_utterance": "我今天有点累",
  "current_response_plan": "comfort_short",
  "tts_progress": 0.42,
  "current_utterance_boundary": "mid_sentence",
  "interruption_context": {
    "candidate_source": "audio_started",
    "candidate_ms": 180,
    "qualified": false
  },
  "tool_waiting_context": null,
  "memory_candidates": ["user_tired_today"],
  "avatar_pose": "listen_soft",
  "avatar_baseline_affect": "soft_concern"
}
```

### 9.3 恢复优先级 / Recovery Priorities

1. 恢复用户最后输入语境 / recover last user context
2. 恢复 Joi 当前是否在说 / 听 / 等待 / let Joi know whether it was speaking, listening, waiting
3. 恢复未完成回应计划 / recover unfinished response plan
4. 恢复 interruption / tool_waiting 的局部上下文 / recover interruption and tool-waiting local context
5. 恢复表现层姿态连续性 / recover presentation continuity
6. 补写必要 transcript 与日志 / complete transcript and logs

---

## 10. 实现建议 / Implementation Recommendations

### 10.1 推荐采用显式状态机框架 / Explicit State Machine Framework Recommended

推荐在 Agent Core 中使用强类型状态机框架，如 XState。  
A strongly typed state machine framework such as XState is recommended for the Agent Core.

原因 / Reasons:
- 更好管理并发事件 / better concurrency management
- 更好实现 snapshot / restore / replay  
  better support for snapshot / restore / replay
- 更好将状态图可视化 / better visualization of runtime flows
- 更自然支持并行状态 / more natural support for parallel states

### 10.2 推荐采用并行状态模型 / Parallel State Model Recommended

实现层应优先支持：  
Implementation should preferably support:

- 行为状态机与情绪状态机的并行建模  
  parallel modeling of behavior and emotional state machines
- 共享上下文但独立转移  
  shared context with independent transitions
- 不通过拼接复合状态名来替代真正的双层状态结构  
  no replacement of real two-layer state structure with concatenated composite state names

### 10.3 状态切换与事件 schema 必须强校验 / Strong Validation for Transitions and Events

所有事件与状态切换上下文应进行 schema 校验。  
All events and transition contexts should be schema-validated.

推荐工具 / Recommended tools:
- Zod
- TypeBox
- JSON Schema

### 10.4 表现层只消费状态，不改写核心状态 / Presentation Layer Consumes, Not Redefines

Unity 或其他表现层只应消费：  
Unity or any other presentation layer should only consume:
- current state
- transition hints
- behavior tokens
- timing / prosody metadata

不得自行创造“核心会话状态”。  
It must not invent core session states on its own.

---

## 11. 验收标准 / Acceptance Criteria

本状态机文档被认为实现到位，至少应满足以下条件：  
This state machine design is considered adequately implemented only if the following conditions are met:

1. 用户打断 Joi 说话时，系统可稳定经过 `speaking_yielding -> interrupted -> listening` 或在误触发时安全回到 `speaking`  
   When the user interrupts Joi, the system reliably goes through `speaking_yielding -> interrupted -> listening`, or safely returns to `speaking` in false-trigger cases

2. `tool_waiting` 期间遇到用户新输入，系统能优先切回听取用户，而不是僵死等待  
   During `tool_waiting`, the system prioritizes returning to the user instead of remaining stuck

3. `thinking` 期间不会出现长时间僵死无反馈  
   During `thinking`, the system does not appear frozen for long intervals

4. `silent_presence` 能被稳定识别和表现，而不是被误当失败  
   `silent_presence` is reliably recognized and rendered rather than misclassified as failure

5. 会话状态与情绪状态可独立记录、快照、回放  
   Session state and emotional state can be independently logged, snapshotted, and replayed

6. 情绪主状态不会因短时波动而在数秒内频繁抖动  
   Primary emotional state does not oscillate rapidly due to short-lived fluctuations

7. 异常恢复后不会出现明显人格断裂或姿态重置感  
   After recovery, there is no obvious persona rupture or jarring pose reset

---

## 12. 最终说明 / Final Statement

Joi 的状态机不是为了“让系统能跑”，而是为了让陪伴体验在实时、多模态、可打断、可恢复的条件下仍然像一个连续存在的对象。  
Joi’s state machine is not merely for “making the system run,” but for ensuring that the companion experience remains like a continuous presence under real-time, multimodal, interruptible, and recoverable conditions.

状态机的目标不是把 Joi 变成僵硬流程，而是把她从混乱异步系统中解救出来，使其在复杂输入和复杂输出之间，仍然像同一个 Joi。  
The goal of the state machine is not to turn Joi into a rigid flowchart, but to rescue her from asynchronous chaos so that, across complex inputs and outputs, she still feels like the same Joi.
