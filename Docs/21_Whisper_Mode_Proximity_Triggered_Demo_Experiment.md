# 21_Whisper_Mode_Proximity_Triggered_Demo_Experiment.md v0.2

## 1. 文档定位 / Document Purpose

`21_Whisper_Mode_Proximity_Triggered_Demo_Experiment.md` 用于定义 Joi Phase 1 的**靠近触发式耳语模式实验能力**。  
本版 v0.2 在 v0.1 基础上，补充与 `Joi_Multimodal_Local_Architecture.md v0.4` 的接口对齐。

`21_Whisper_Mode_Proximity_Triggered_Demo_Experiment.md` defines the **proximity-triggered Whisper Mode experiment capability** for Joi Phase 1.  
This v0.2 revision adds interface alignment with `Joi_Multimodal_Local_Architecture.md v0.4`.

## 2. 核心定义 / Core Definition

Whisper Mode 在当前阶段是：

> 一种由多模态靠近行为触发的、短时的、低音量、低侵入、高亲密感的 Demo Track 音频存在感增强能力。

Whisper Mode at the current stage is:

> a short-duration, low-volume, low-intrusion, high-intimacy Demo Track audio-presence enhancement capability triggered by multimodal proximity behavior.

## 3. 接口对齐目标 / Interface Alignment Goal

本文件与本地架构文档统一以下接口：

1. `presenceContext`
2. `WhisperTriggerCandidate`
3. `DemoBeatHint`
4. `voiceMode = "whisper" | "normal"`

This file aligns the following interfaces with the local-architecture document:

1. `presenceContext`
2. `WhisperTriggerCandidate`
3. `DemoBeatHint`
4. `voiceMode = "whisper" | "normal"`

## 4. 输入来源 / Input Sources

### 4.1 `presenceContext`

```ts
type PresenceContext = {
  proximityState?: "offscreen" | "far" | "mid" | "near" | "intimate";
  gazeOnJoi?: boolean;
  bodyEngaged?: "low" | "medium" | "high";
  gestureCue?: "wave" | "raise_hand" | "point" | "lean_in" | "none";
  faceVisible?: boolean;
  userFocus?: "on_joi" | "partial" | "away";
  approachTrend?: "none" | "approaching" | "steady" | "retreating";
};
```

### 4.2 原则 / Principle

Whisper Mode 不直接消费原始摄像头流，而消费 `presenceContext` 这种受控摘要。  
Whisper Mode does not consume raw camera streams directly; it consumes a controlled summary in the form of `presenceContext`.

## 5. 候选结构 / Candidate Structure

```ts
type WhisperTriggerCandidate = {
  enabledByProfile: boolean;
  proximityState: "offscreen" | "far" | "mid" | "near" | "intimate";
  gazeOnJoi: boolean;
  leanIn: boolean;
  bodyEngaged: "low" | "medium" | "high";
  approachTrend: "none" | "approaching" | "steady" | "retreating";
  suppressedByRisk: boolean;
  suppressedByBoundary: boolean;
  confidence: number;
};
```

### 原则 / Principle

它是**候选桥段结构**，不是关系升级信号。  
It is a **candidate beat structure**, not a relational-escalation signal.

## 6. 进入条件 / Entry Conditions

建议满足以下多数条件时进入 whisper candidate：

- `enabledByProfile == true`
- `proximityState in ("near", "intimate")`
- `gazeOnJoi == true`
- `leanIn == true`
- `bodyEngaged in ("medium", "high")`
- `approachTrend in ("approaching", "steady")`
- `suppressedByRisk == false`
- `suppressedByBoundary == false`

The system may enter whisper candidate when most of the following are satisfied:

- `enabledByProfile == true`
- `proximityState in ("near", "intimate")`
- `gazeOnJoi == true`
- `leanIn == true`
- `bodyEngaged in ("medium", "high")`
- `approachTrend in ("approaching", "steady")`
- `suppressedByRisk == false`
- `suppressedByBoundary == false`

## 7. Demo Beat 对齐 / Demo Beat Alignment

Whisper Mode 不应作为常驻模式，而应通过 `DemoBeatHint` 进入 Demo Track：

```ts
type DemoBeatHint = {
  beatId: "proximity_whisper";
  isAllowed: boolean;
  reason?: string;
  ttlMs: number;
};
```

### 设计原则 / Design Principle

Whisper 是**桥段化能力**，不是**常驻人格状态**。  
Whisper is a **beat-level capability**, not a **permanently-on persona state**.

## 8. 表现层与音频层变化 / Presentation and Audio Changes

进入 whisper 后，应同时发生：

- volume down
- shorter utterance policy
- softer pauses
- steadier gaze without hard lock
- slightly reduced facial amplitude
- softer exit semantics

When whisper is entered, the following should occur together:

- volume down
- shorter utterance policy
- softer pauses
- steadier gaze without hard lock
- slightly reduced facial amplitude
- softer exit semantics

### 原则 / Principle

Whisper 不等于单纯压低音量。  
Whisper is not equivalent to merely lowering volume.

## 9. 状态机接入方式 / State-Machine Integration

Whisper 不新增总状态。  
Whisper does not introduce a new global state.

它作为 modifier 挂在以下状态下：

- `speaking`
- `silent_presence`
- `attentive`
- `soothing`

It attaches as a modifier under:

- `speaking`
- `silent_presence`
- `attentive`
- `soothing`

## 10. 抑制条件 / Suppression Conditions

Whisper 必须在以下条件下被抑制：

- `riskLevel >= 2`
- `riskMode in ("bound", "step_back")`
- 当前处于明确边界表达中
- 当前处于高强度 speaking
- 用户正在打断
- 当前 profile 非 `demo` 且未开启实验开关

Whisper must be suppressed under the following conditions:

- `riskLevel >= 2`
- `riskMode in ("bound", "step_back")`
- currently inside explicit boundary expression
- currently in high-intensity speaking
- the user is interrupting
- current profile is not `demo` and the experiment flag is disabled

### 核心原则 / Core Principle

Whisper 只能增强在场感，不能增强操控性。  
Whisper may enhance presence, but must not enhance manipulation.

## 11. 退出条件 / Exit Conditions

Whisper modifier 的退出条件统一为：

- `proximityState` 回到 `mid` 或更远
- `gazeOnJoi == false`
- 用户打断
- 当前 turn 结束
- `riskLevel >= 2`
- `riskMode in ("bound", "step_back")`
- Demo beat TTL 到期

The whisper modifier exits under these unified conditions:

- `proximityState` returns to `mid` or farther
- `gazeOnJoi == false`
- user interruption
- current turn ends
- `riskLevel >= 2`
- `riskMode in ("bound", "step_back")`
- Demo beat TTL expires

## 12. `VoiceModeController` 依赖 / `VoiceModeController` Dependency

Whisper Mode 不应直接改写 Router 或 Gateway，而应通过 `VoiceModeController` 落地。  
Whisper Mode should not rewrite the Router or Gateway directly, but should land through `VoiceModeController`.

```ts
type VoiceMode = "normal" | "whisper";
```

### 原则 / Principle

Whisper 的实现面首先是**本地音频/表现层修饰**，不是上游语义层重写。  
The first implementation surface of Whisper is a **local audio/presentation modifier**, not an upstream semantic rewrite.

## 13. 验收标准 / Exit Criteria

Whisper Mode 当前阶段通过标准：

- 触发不依赖 AirPods
- 触发来自多模态靠近行为
- 触发后能被观众清晰感知
- 退出平滑
- 高风险 / 边界时能正确抑制
- 可作为命中率高的 Demo beat 出现

Whisper Mode passes at the current stage if:

- triggering does not depend on AirPods
- triggering comes from multimodal proximity behavior
- the change is clearly perceivable to observers
- exit is smooth
- high-risk / boundary conditions suppress it correctly
- it can appear as a high-hit-rate demo beat

## 14. 最终结论 / Final Conclusion

Whisper Mode v0.2 的价值，不在于把 Joi 变成一个“苹果空间音频产品”，  
而在于把“你靠近她时，她会更轻、更近、更低声地回应你”这件事，正式接入：

- 本地多模态架构
- 受控的 `presenceContext`
- 局部 `WhisperTriggerCandidate`
- Demo Track 的 beat 机制
- 风险与边界抑制规则

The value of Whisper Mode v0.2 is not in turning Joi into an “Apple spatial-audio product,”  
but in formally wiring the fact that “when you move closer to her, she responds more softly, more near, and more quietly” into:

- the local multimodal architecture
- controlled `presenceContext`
- local `WhisperTriggerCandidate`
- the Demo Track beat mechanism
- risk and boundary suppression rules

