# 05_Sync_Clock.md v1.2

## 1. 文档定位 / Document Purpose

`05_Sync_Clock.md` 用于定义 Joi Phase 1 的**统一时序与同步时钟系统**。  
它的目标不是简单记录时间戳，而是为全双工语音、多模态感知、口型同步、表情变化、打断恢复和事件回放提供一套统一的时间语义。

`05_Sync_Clock.md` defines the **unified timing and synchronization clock system** for Joi Phase 1.  
Its purpose is not merely to record timestamps, but to provide a shared temporal semantics for full-duplex voice, multimodal perception, lip sync, expression timing, interruption recovery, and replay.

---

## 2. 核心定义 / Core Definition

Joi 的“同步时钟”不是单一物理时钟，而是一套**统一事件时间基准**。  
它负责回答以下问题：

- 一个用户发声从何时开始被认为“正在说话”  
- ASR partial、ASR final、LLM delta、TTS chunk、嘴型帧、表情切换应如何对齐  
- 情绪快速通道何时允许触发  
- 打断发生时，哪些流需要立刻停，哪些流允许自然收口  
- 恢复时，系统应从哪个时间点重建关系连续性  

Joi’s “sync clock” is not a single physical clock, but a **unified event-time reference system**.  
It answers:

- when user speech is considered truly “in progress”  
- how ASR partial/final, LLM delta, TTS chunks, lip-sync frames, and expression shifts align  
- when the emotion fast path may fire  
- which streams must stop immediately on interruption and which may gracefully resolve  
- from which temporal checkpoint recovery should reconstruct continuity

---

## 3. 目标 / Goals

### 3.1 降低主观延迟 / Reduce Perceived Latency
同步系统必须首先服务“她在听我、她在回应我”的主观感觉。  
The sync system must primarily serve the subjective feeling that “she is listening” and “she is responding.”

### 3.2 保持多模态一致 / Maintain Multimodal Consistency
语音、口型、表情、字幕、动作之间不能彼此脱节。  
Speech, lip sync, expressions, subtitles, and motion must not drift apart.

### 3.3 支持全双工 / Support Full-Duplex
打断、让步、恢复、重入都必须具有明确时间语义。  
Interruptions, yielding, recovery, and re-entry must have explicit temporal semantics.

### 3.4 支持回放与调试 / Support Replay and Debugging
所有关键链路必须可在回放中重建。  
All critical streams must be reconstructable in replay.

### 3.5 消除系统味 / Remove “System-Lag Feel”
同步系统的最终使命不是让时间字段“看起来专业”，而是消除用户感知中的“卡顿感、系统味、拼接感”。  
The final mission of the sync system is not merely to make timestamps look sophisticated, but to eliminate the user’s perception of lag, system-ness, and stitched-together behavior.

---

## 4. 同步范围 / Synchronization Scope

Phase 1 同步时钟覆盖以下链路：  
Phase 1 sync clock covers the following chains:

- VAD / 音频起止检测  
  VAD / audio start-end detection
- ASR partial / final  
- 用户情绪快速推断  
  user fast affect inference
- Dialogue Engine 流式输出  
- TTS streaming synthesis  
- 字幕更新  
  subtitle updates
- Avatar 口型帧  
  avatar lip-sync frames
- 微表情与主表情状态切换  
  micro-expression and primary expression transitions
- 打断 / ducking / yielding / recovering  
- transcript / snapshot / replay logging

---

## 5. 时间层级 / Time Layers

Joi 必须区分至少四类时间。  
Joi must distinguish at least four kinds of time.

### 5.1 Wall Clock Time
真实系统时间，用于日志、文件、跨系统诊断。  
Real system time for logs, storage, and cross-system diagnosis.

### 5.2 Session Time
单次会话内的相对时间轴，从 `session.start` 起计算。  
Relative timeline inside one session, measured from `session.start`.

### 5.3 Turn Time
单轮交互时间轴，从一次有效用户起始输入或一次系统起始响应开始。  
Per-turn relative timeline beginning from an effective user start or system response start.

### 5.4 Media Time
音频与动画内部播放时间。  
Internal playback time for audio and animation.

---

## 6. 核心时间基准 / Core Temporal Anchors

系统必须固定以下关键锚点。  
The system must define the following anchors.

### 6.1 `user_speech_start`
用户开始说话的有效时间点。  
Effective timestamp when the user starts speaking.

### 6.2 `user_partial_first_meaningful`
ASR 第一次返回具有意义的 partial 文本。  
Timestamp of the first meaningful ASR partial.

### 6.3 `user_speech_end`
用户本轮输入结束。  
End of the user’s utterance.

### 6.4 `fast_path_trigger`
允许情绪快速通道触发的时间点。  
Timestamp when emotion fast path becomes allowed.

### 6.5 `llm_first_delta`
LLM 第一个可消费 token / delta 输出。  
First consumable token/delta from the LLM.

### 6.6 `tts_first_audio`
第一段可播放语音块到达。  
First playable TTS audio chunk.

### 6.7 `avatar_speaking_start`
Avatar 进入 speaking 外显状态。  
Avatar enters the outward speaking state.

### 6.8 `interrupt_candidate`
系统检测到潜在打断。  
Potential interruption detected.

### 6.9 `interrupt_commit`
系统正式认定打断成立并切入 interrupted。  
Interruption officially committed.

### 6.10 `recover_start`
系统进入 recovering。  
System enters recovering.

---

## 7. 统一事件时间语义 / Unified Event-Time Semantics

所有核心事件都必须附带统一时间字段。  
All core events must include unified temporal fields.

```ts
type JoiTimedEvent = {
  id: string
  sessionId: string
  turnId?: string
  wallTs: number
  sessionTs: number
  turnTs?: number
  mediaTs?: number
  source: string
  type: string
  payload: Record<string, unknown>
}
```

### 7.1 约束 / Constraints
- `sessionTs` 必须单调递增  
  `sessionTs` must be monotonic
- `turnTs` 在同一 turn 内必须单调递增  
  `turnTs` must be monotonic within a turn
- `mediaTs` 允许与 `sessionTs` 偏移，但必须可映射  
  `mediaTs` may offset from `sessionTs`, but must be mappable
- 核心运行时禁止无时间字段事件  
  Untimed events are forbidden in the core runtime

### 7.2 硬约束 / Hard Constraint
**未携带统一时间语义的核心事件，在定义上就是非法事件。**  
**Untimed core events are invalid by definition.**

所有发往 Unity 或其他表现层的核心可表现事件，也必须保留统一 envelope 或存在明确可逆映射。  
All core presentational events sent to Unity or other presentation layers must either preserve the unified envelope or maintain an explicit reversible mapping.


### 7.3 Replay Envelope Requirements / 回放封包要求

为了保证 Joi 的交互可以被按时间重建，核心时序事件除了统一时间字段外，还应具备可回放识别信息。  
To ensure that Joi interactions can be reconstructed over time, core timed events should include replay-identifying information in addition to unified temporal fields.

建议扩展结构如下：  
The suggested extended structure is:

```ts
type JoiTimedEvent = {
  id: string
  sessionId: string
  turnId?: string
  replayId?: string
  sequenceNo?: number
  wallTs: number
  sessionTs: number
  turnTs?: number
  mediaTs?: number
  source: string
  type: string
  payload: Record<string, unknown>
}
```

其中：  
Where:

- `replayId` 用于标识该事件属于哪一条回放链路  
  `replayId` identifies which replay chain the event belongs to
- `sequenceNo` 用于解决高频事件在近似同时发生时的严格排序问题  
  `sequenceNo` resolves strict ordering when high-frequency events occur at near-identical times

### Principle / 原则

仅有时间戳还不足以保证高质量回放。  
Timestamps alone are not sufficient to guarantee high-quality replay.

Joi 的回放事件必须同时满足：  
Joi replay events must satisfy both:

- 可定位时间  
  time-locatable
- 可严格排序  
  strictly orderable


---

## 8. 时序预算 / Timing Budget

Phase 1 不要求做到极限毫秒级，但必须控制主观可接受范围。  
Phase 1 does not require perfect millisecond precision, but it must remain within a subjectively believable range.

### 8.1 目标预算 / Target Budgets

- 用户开始说话 → 聆听态变化：`< 200ms`  
  user speech start → listening-state visual shift: `< 200ms`
- 用户开始说话 → Fast Path 低风险反应：`~ 500–1000ms`  
  user speech start → low-risk fast-path response: `~ 500–1000ms`
- 用户结束说话 → LLM 首个可消费 delta：尽量 `< 600ms`  
  user speech end → first consumable LLM delta: preferably `< 600ms`
- LLM 首个 delta → TTS 首个音频块：尽量 `< 400ms`  
  first LLM delta → first TTS audio chunk: preferably `< 400ms`
- TTS 音频 → 口型起动误差：尽量 `< 80ms`  
  TTS audio → lip-sync startup offset: preferably `< 80ms`
- 打断提交 → TTS 停止 / ducking：`< 150ms`  
  interruption commit → TTS stop/ducking: `< 150ms`

### 8.2 说明 / Note
这些是设计目标，不是法律式硬 SLA。  
These are design targets, not hard legal SLAs.

---

## 9. Fast Path 时间规则 / Fast Path Timing Rules

Emotion Fast Path 是“未语先应”的核心。  
Emotion Fast Path is the core of anticipatory presence.

### 9.1 允许条件 / Allow Conditions
Fast Path 仅在以下条件满足时允许：

- 用户已被稳定识别为正在发声  
  user is stably recognized as speaking
- 当前行为状态允许非语言试探性反应  
  current behavior state allows low-risk non-verbal response
- 情绪快速通道置信度超过阈值  
  fast-path confidence exceeds threshold
- 当前未处于强边界/风险状态  
  system is not in a strong boundary/risk mode

### 9.2 禁止条件 / Disallow Conditions
- 当前正在高强度 speaking  
  currently in high-intensity speaking
- 正在进行明确边界表达  
  actively performing boundary expression
- 模态冲突严重且未裁决  
  severe unresolved modality conflict
- 最近一次 Fast Path 刚刚触发，尚未冷却  
  the previous fast path is still in cooldown

### 9.3 核心定位 / Core Positioning
Fast Path 是**低置信度、低语义承诺**的前置反应，不是语义结论的提前广播。  
Fast Path is a **low-confidence, low-semantic-commitment** anticipatory reaction, not an early broadcast of semantic conclusions.

---

## 10. 打断时序规则 / Interruption Timing Rules

### 10.1 两阶段打断 / Two-Phase Interruption
Joi 不应对任意噪音立刻硬中断。  
Joi must not hard-interrupt on arbitrary noise.

系统必须区分：  
The system must distinguish:

- `interrupt_candidate`  
  潜在打断候选
- `interrupt_commit`  
  正式打断成立

### 10.2 候选阶段 / Candidate Phase
在候选阶段，系统可执行：

- 音量轻度 ducking  
  light volume ducking
- 表情转入 listening-yielding  
  shift to a listening-yielding expression
- speaking 慢收口  
  soften speaking completion

但不得立刻完全丢弃当前回答上下文。  
It must not fully discard the current response context yet.

### 10.3 提交阶段 / Commit Phase
只有满足以下条件之一，才可提交打断：

- meaningful partial ASR 出现  
- interruption confidence 超过阈值  
- 用户持续发声超过最短有效时长  

Then the system may:

- 停止/冻结 TTS  
  stop/freeze TTS
- 写入 interruption snapshot  
  write interruption snapshot
- 行为状态切入 `interrupted`  
  enter `interrupted`

---

## 11. 字幕、语音、口型同步规则 / Subtitle, Audio, and Lip-Sync Rules

### 11.1 字幕并非真相源 / Subtitles Are Not the Source of Truth
字幕可以略早或略晚于语音，但不得成为驱动口型的唯一来源。  
Subtitles may lead or lag slightly, but must not be the sole source for lip sync.

### 11.2 语音是口型主基准 / Audio Is the Main Lip-Sync Reference
口型应以可播放 TTS 音频时间为主参考。  
Lip sync should use playable TTS audio time as its main reference.

### 11.3 表情必须相对独立 / Expression Must Remain Partially Independent
主表情与微表情可受语音影响，但不能被口型完全绑死。  
Primary and micro expressions may be influenced by speech, but must not be fully constrained by lip-sync timing.

### 11.4 口型同步真理源原则 / Lip-Sync Source-of-Truth Principle
**Avatar 的口型与开合节奏必须以“实际可播放音频的播放位置”作为唯一主参考。**  
**Avatar lip sync must use the playback position of actually playable audio as its single primary source of truth.**

不得以以下任何一种作为主参考替代它：  
The following must not replace it as the primary source:

- LLM token 时间  
  LLM token timing
- 字幕刷新节奏  
  subtitle refresh timing
- 理论 TTS 进度  
  theoretical TTS progress

### 11.5 缓冲饥饿处理 / Buffer Underrun Handling
当音频缓冲区耗尽而 speaking 尚未正式结束时，表现层必须：

- 暂停继续推进口型  
  stop advancing lip sync
- 进入短暂的抿嘴 / 微等待 / breathing hold  
  enter a brief closed-mouth pause / micro-wait / breathing hold
- 等待新的可播放音频到达后再继续  
  resume only when new playable audio arrives

系统不得出现“张嘴但没声”的盲推进口型。  
The system must not blindly continue mouth motion with no audible sound.

### 11.6 字幕反剧透原则 / Anti-Spoiler Subtitle Principle
**字幕是语音的视觉伴行物，不是抢跑的文本预告板。**  
**Subtitles are the visual companion of speech, not a text spoiler board that races ahead.**

具体要求：  
Requirements:

- 字幕刷新不得长期领先于 TTS 可听进度  
  subtitles must not stay significantly ahead of audible TTS progress
- 字幕应优先绑定到 TTS media time，而非 LLM delta time  
  subtitles should bind primarily to TTS media time rather than LLM delta time
- 允许轻微前导或滞后，但不允许整句剧透  
  small lead/lag is acceptable, but full-sentence spoiler display is not


### 11.7 Replayed Media Must Preserve Perceived Order / 回放媒体必须保留用户感知顺序

回放时，系统不得仅按“生成顺序”重放媒体，而必须尽量按用户当时实际感知到的顺序重建。  
During replay, the system must not simply replay media in raw generation order, but should reconstruct the order as actually perceived by the user.

例如：  
For example:

- 口型回放应跟随当时已播放音频，而不是原始 TTS 生成顺序  
  lip-sync replay should follow actually played audio rather than raw TTS generation order
- 字幕回放应跟随当时对用户可见的推进节奏，而不是原始 token 到达顺序  
  subtitle replay should follow the visible progression perceived by the user rather than raw token arrival order

### Rule / 规则

**回放重建的目标是重建体验顺序，而不是重建后台计算顺序。**  
**The goal of replay reconstruction is to rebuild the experienced order, not merely the backend computation order.**


---

## 12. 沉默陪伴时序 / Silent Presence Timing

`silent_presence` 不是空白，而是一种有节奏的低侵入存在。  
`silent_presence` is not blankness, but rhythmically low-intrusion presence.

### 12.1 沉默中的时间逻辑 / Temporal Logic in Silence
系统必须跟踪：

- 最后一次用户发声距今多久  
  time since the last user speech
- 最近一次 Joi 发声距今多久  
  time since Joi last spoke
- 沉默期间是否存在表情或动作线索  
  whether facial or motion cues emerge during silence
- 主动性预算是否允许轻微切入  
  whether proactivity budget permits a light re-entry

### 12.2 原则 / Rule
在沉默中，Joi 的存在感应主要通过：

- 呼吸节奏  
- 视线稳定 / 微移  
- 姿态保持  
- 微表情缓慢变化  

而不是频繁插话。  
Her presence should be conveyed mainly through breathing, gaze, posture, and slow micro-expression shifts rather than frequent verbal insertion.

---

## 13. 快照与恢复时序 / Snapshot and Recovery Timing

### 13.1 必须快照的时点 / Mandatory Snapshot Points
系统至少应在以下时点写入恢复快照：

- `user_speech_start`
- `llm_first_delta`
- `tts_first_audio`
- `interrupt_commit`
- `recover_start`
- `tool_waiting.enter`
- `tool_waiting.abort`
- `session.pause`

### 13.2 恢复顺序 / Recovery Order
恢复时优先级如下：  
Recovery priority:

1. 行为状态  
2. 情绪状态  
3. 当前 turn 边界  
4. TTS 播放上下文  
5. interruption context  
6. avatar outward baseline  
7. transcript continuation

### 13.3 视觉融合窗口 / Visual Blending Window
从 `recovering` 进入新的稳定状态前，必须存在一个短暂的视觉融合窗口。  
Before transitioning from `recovering` into a new stable state, there must be a short visual blending window.

该窗口用于平滑以下内容：  
This window smooths:

- 姿态  
  posture
- 表情主态  
  primary expression baseline
- gaze  
- breathing baseline  
- speaking / listening outward baseline

### 13.4 原则 / Rule
恢复不应让用户感觉到“时间突然跳了一下”。  
Recovery must not make the user feel that time suddenly jumped.


### 13.5 Replay Checkpoints / 回放检查点

Joi 的回放系统必须支持从关键时间锚点进行跳转、定位与局部复盘。  
Joi’s replay system must support jumping, locating, and partial replay from critical temporal anchors.

以下时间点应至少被视为回放检查点：  
The following timestamps should at minimum be treated as replay checkpoints:

- `user_speech_start`
- `user_speech_end`
- `llm_first_delta`
- `tts_first_audio`
- `interrupt_commit`
- `recover_start`
- `session.pause`

### Purpose / 作用

这些检查点用于支持：  
These checkpoints support:

- 精确跳到一次打断前后  
  precise jumping to before/after an interruption
- 精确分析某次 Fast Path 是否过早  
  precise analysis of whether a fast path fired too early
- 精确对比 speaking、字幕、口型是否错位  
  precise comparison of speaking, subtitles, and lip-sync alignment
- 为 Weekly Log 中的 bad case 提供稳定引用点  
  stable reference points for bad cases in the Weekly Log

### Rule / 规则

没有检查点的回放只能算“日志浏览”，不能算高质量交互重建。  
A replay without checkpoints is only log browsing, not high-quality interaction reconstruction.


---

## 14. 工具等待与异步可抢占 / Tool Waiting and Async Preemption

`tool_waiting` 期间，时钟系统必须继续正常运行。  
During `tool_waiting`, the sync clock must continue to function normally.

### 14.1 原则 / Rule
若用户在 `tool_waiting` 期间产生有效新输入，则默认：

- 中止或挂起可中止工具  
  abort or suspend abortable tools
- 记录 preemption timestamp  
- 恢复到 `listening`
- 保留工具任务恢复信息  

If valid user input arrives during `tool_waiting`, the default behavior is preemption.

---

## 15. 降级时序策略 / Degradation Timing Strategy

同步系统必须支持“看起来没断”的降级。  
The sync system must support degradations that still feel continuous.

### 15.1 常见降级场景 / Common Degradation Cases
- LLM 慢  
- TTS 慢  
- 网络抖动  
- 视觉识别链路断续  
- 工具返回超时  

### 15.2 表现层掩护规则 / Presentation Masking Rule
当核心链路变慢时，Presentation Layer 应优先进入：

- thinking pose  
- attentive listening  
- soft waiting gaze  
- micro nod / breathing extension  

而不是让角色“僵住”。  
The avatar should enter visually credible waiting states instead of freezing.

---

## 16. 客户端时钟偏移补偿 / Client Clock Offset Compensation

Joi 当前架构存在本地表现层与远端 Agent Core 之间的物理链路延迟。  
The current Joi architecture includes physical latency between the local presentation layer and the remote Agent Core.

### 16.1 原则 / Principle
客户端必须估计并维护与远端会话时钟之间的偏移量。  
The client must estimate and maintain an offset relative to the remote session clock.

### 16.2 作用 / Purpose
该偏移补偿主要服务于：

- lip sync 对齐  
  lip-sync alignment
- subtitle alignment  
- avatar speaking start 对齐  
  avatar speaking start alignment
- interruption yielding timing  
  interruption yielding timing

### 16.3 约束 / Constraint
即便使用统一 `sessionTs`，本地表现层也不得假定远端事件到达时间等于其应表现时间。  
Even with unified `sessionTs`, the local presentation layer must not assume that arrival time equals intended presentation time.

---

## 17. 时序预算监控 / Timing Budget Monitoring

时序预算不是“写在文档里就算存在”。  
Timing budgets do not exist merely because they are written in a document.

### 17.1 必须持续监控的关键链路 / Must-Monitor Timing Paths
系统应持续记录以下耗时：

- `user_speech_end -> llm_first_delta`
- `llm_first_delta -> tts_first_audio`
- `tts_first_audio -> avatar_speaking_start`
- `interrupt_commit -> tts_stop`
- `tts_audio -> lip_sync_alignment`

### 17.2 超预算响应 / Over-Budget Response
当关键链路连续超出预算时，系统应允许自动触发：

- 更积极的 thinking pose 掩护  
  more aggressive thinking-pose masking
- 更保守的字幕推进策略  
  more conservative subtitle progression
- 更强的本地缓冲  
  stronger local buffering
- 临时降低非核心视觉负载  
  temporary reduction of non-critical visual load

### 17.3 原则 / Rule
时序预算必须从“静态目标”升级为“运行时治理能力”。  
Timing budgets must evolve from static targets into runtime governance capabilities.


### 17.4 Replay Validity Rules / 回放有效性规则

并不是所有“能播出来”的日志都算有效回放。  
Not every log that can be played back counts as a valid replay.

一条 Joi 回放至少应满足以下条件：  
A Joi replay should satisfy at least the following conditions:

#### Rule A — Event-Time Reconstruction
回放必须基于事件时间语义重建，而不是仅靠文件顺序或数据库读取顺序。  
Replay must be reconstructed from event-time semantics rather than file order or database read order alone.

#### Rule B — Media Alignment Validity
回放中的音频、字幕、口型与表情关系，应尽量接近用户当时的实际感知关系。  
The relationship among audio, subtitles, lip sync, and expression in replay should remain close to what the user actually perceived.

#### Rule C — Anchor Completeness
若缺失关键时间锚点，则该回放的分析可信度会下降。  
If critical temporal anchors are missing, the analytical validity of the replay is degraded.

#### Rule D — Snapshot Support
若缺少关键 snapshot，则 interruption、recovering、tool_waiting 等复杂状态的复盘不应被视为完整。  
If critical snapshots are missing, replay of interruption, recovering, or tool_waiting should not be considered complete.

### Final Statement / 最终声明

**A replay is valid only if the temporal order of interaction can be reconstructed without ambiguity.**  
**只有当交互的时间顺序能够被无歧义地重建时，这条回放才算有效。**


---

## 18. 关键配置项 / Key Configurations

```ts
type SyncClockConfig = {
  fastPathWindowMs: number
  interruptionCandidateWindowMs: number
  interruptionCommitThresholdMs: number
  ttsDuckingMs: number
  lipSyncToleranceMs: number
  subtitleLeadLagToleranceMs: number
  silencePresenceCheckIntervalMs: number
  snapshotIntervalMs: number
  visualBlendWindowMs: number
  clientClockOffsetRefreshMs: number
}
```

---

## 19. 评价指标 / Evaluation Metrics

同步系统至少应以以下指标评估：  
The sync system should be evaluated with at least these metrics:

- 用户发声后聆听态出现延迟  
  listening-state latency after speech start
- Fast Path 触发成功率 / 误触发率  
  fast-path success / false-trigger rate
- 打断提交平均时延  
  average interruption commit latency
- 打断后恢复自然度评分  
  recovery naturalness score after interruption
- TTS 与口型平均偏差  
  mean TTS-to-lip-sync offset
- 表情与语义错位率  
  expression-to-semantics mismatch rate
- snapshot 恢复完整度  
  snapshot recovery completeness
- 字幕剧透率  
  subtitle spoiler rate
- 缓冲饥饿导致的静音张嘴率  
  silent-mouth-motion rate caused by buffer underrun

---

## 20. Phase 1 非目标 / Phase 1 Non-Goals

以下内容不是本阶段同步系统目标：  
The following are not goals of the Phase 1 sync system:

- 电影工业级帧精度表演  
  film-grade frame-perfect performance
- 跨所有端统一到绝对同一媒体时钟  
  absolute identical media clocks across all endpoints
- 高自由度生成式全身动作时序引擎  
  full generative whole-body timing engine
- 网络极差条件下仍维持完美体验  
  perfect experience under very poor networking

---

## 21. 最终约束 / Final Constraint

同步时钟系统的最终任务，不是追求“技术漂亮”，而是守住 Joi 的主观在场感。  
The final job of the sync clock system is not technical elegance for its own sake, but preserving Joi’s subjective presence.

如果某个时序策略虽然更简单，却让用户感觉到“她慢了”“她卡了”“她像个系统”，则该策略不应进入正式产品。  
If a timing strategy is simpler but makes the user feel “she lagged,” “she froze,” or “she turned into a system,” it should not enter the production product.
