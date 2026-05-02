# 13_Engineering_Checklist.md v0.1

## Joi Phase 1 工程实现检查清单 / Engineering Implementation Checklist

本文档用于把 `01–12` 的设计约束翻译成**代码级可执行检查项**。  
This document translates the design constraints from `01–12` into **code-level executable checks**.

它的目标不是替代架构文档，而是确保实现过程中不会把架构写歪。  
Its purpose is not to replace the architecture docs, but to ensure implementation does not drift away from them.

---

## 0. 使用方式 / How to Use

每次实现新模块、提交 PR、做阶段验收时，都应至少走一次本清单。  
Use this checklist whenever implementing a new module, reviewing a PR, or performing a stage-gate check.

建议用途：  
Suggested uses:

- Cursor / Opus 编码前的约束提示  
  pre-coding constraint prompt for Cursor / Opus
- PR review checklist  
- regression / stage gate checklist  
- demo readiness checklist

---

## 1. Event Schema Checklist / 事件契约检查

### 1.1 基础约束 / Base Constraints

- [ ] 所有核心事件必须通过统一 schema 校验（Zod 或等价工具）  
  all core events must pass unified schema validation
- [ ] 禁止在 Event Bus 中传递 loose object / any payload  
  do not pass loose objects or `any` payloads through the Event Bus
- [ ] 所有核心事件必须包含：
  - [ ] `id`
  - [ ] `type`
  - [ ] `source`
  - [ ] `sessionId`
  - [ ] `version`
  - [ ] 统一时间字段（至少 `ts`，如适用还包括 `wallTs / sessionTs / turnTs / mediaTs`）

### 1.2 运行时校验 / Runtime Validation

- [ ] 所有进入系统边界的事件必须 `.parse()` / validate  
  all events crossing system boundaries must be validated at runtime
- [ ] 不允许只依赖 TypeScript 静态类型而省略运行时校验  
  do not rely only on TypeScript static typing
- [ ] 无效事件必须在边界即被拒绝，而不是流入总线后再失败  
  invalid events must be rejected at the boundary

### 1.3 版本与演进 / Versioning and Evolution

- [ ] 所有核心事件必须有版本号  
  all core events must carry a version
- [ ] schema 变更必须写入 `CHANGELOG.md`
- [ ] breaking change 必须记录在 `DECISION_LOG.md`

### 1.4 核心事件优先清单 / Priority Event List

以下事件必须先被 schema 化：  
The following events must be schema-defined first:

- [ ] `input.audio.started`
- [ ] `input.audio.partial`
- [ ] `input.audio.final`
- [ ] `dialogue.response.delta`
- [ ] `tts.chunk`
- [ ] `emotion.update`
- [ ] `interrupt.detected`
- [ ] `session.snapshot.saved`

---

## 2. Event Bus Checklist / 事件总线检查

- [ ] Event Bus 只负责分发，不承载业务决策  
  Event Bus distributes events and should not carry business logic
- [ ] 所有模块通过事件通信，而不是跨模块直接 setState / 调内部变量  
  modules communicate by events, not by direct cross-module state mutation
- [ ] 事件必须支持多消费者  
  events must support multiple consumers
- [ ] 事件必须可记录以支持 replay  
  events must be recordable for replay
- [ ] 若引入优先级，必须是显式字段，而不是隐式 if-else  
  priorities must be explicit if used

---

## 3. State Machine Checklist / 状态机检查

### 3.1 双层结构 / Dual-Layer Structure

- [ ] 必须同时存在：
  - [ ] 会话行为状态机  
  - [ ] 情绪表达状态机
- [ ] 禁止把二者拼成复合状态名  
  do not collapse them into composite state names like `sad_listening`

### 3.2 状态切换 / State Transitions

- [ ] 所有状态切换必须通过显式 transition 规则  
  all transitions must go through explicit transition rules
- [ ] 禁止外部模块直接 `setState(...)` 绕过状态机  
  external modules must not bypass the state machine
- [ ] 所有非法状态切换必须被拒绝或记录  
  illegal transitions must be rejected or logged

### 3.3 必做行为状态 / Required Behavior States

- [ ] `idle`
- [ ] `listening`
- [ ] `thinking`
- [ ] `speaking`
- [ ] `speaking_yielding`
- [ ] `interrupted`
- [ ] `recovering`
- [ ] `silent_presence`

### 3.4 Snapshot / Recovery

- [ ] 状态机必须支持 snapshot 导出  
  the state machine must support snapshot export
- [ ] 状态机必须支持恢复入口  
  the state machine must support recovery entry
- [ ] interruption / recovering / tool_waiting 必须可恢复  
  interruption / recovering / tool_waiting must be recoverable

---

## 4. Duplex & Interruption Checklist / 双工与打断检查

### 4.1 两阶段打断 / Two-Phase Interruption

- [ ] 打断必须区分：
  - [ ] candidate
  - [ ] commit
- [ ] speaking 遇到潜在用户输入时，必须先进入 `speaking_yielding`
- [ ] 未达到置信度阈值前，不得直接进入 `interrupted`

### 4.2 防抖 / Debounce

- [ ] 噪音、咳嗽、门响、回声不得直接触发 commit 级打断  
  noise/cough/door/echo must not directly trigger commit interruption
- [ ] candidate 超时后若未形成有效输入，应恢复 speaking 或进入 recovering  
  candidate timeout without valid input should recover gracefully

### 4.3 恢复 / Recovery

- [ ] 打断后必须保存足够上下文用于恢复  
  enough context must be preserved for recovery
- [ ] recovery 后不得明显失忆  
  recovery must not visibly “forget”

---

## 5. Sync Clock Checklist / 时序与同步检查

### 5.1 统一时间语义 / Unified Time Semantics

- [ ] 核心事件必须带统一时间语义
- [ ] replay 不得靠存储顺序猜测事件顺序  
  replay must not guess order from storage order alone

### 5.2 Timing Budget

- [ ] 每个 turn 至少记录：
  - [ ] `speech_end_ts`
  - [ ] `llm_first_delta_ts`
  - [ ] `tts_first_audio_ts`
- [ ] 必须能计算从 `speech_end` 到 `tts_first_audio` 的总延迟
- [ ] 若超预算，必须发出 `timing.budget_exceeded` 或等价事件

### 5.3 延迟掩护 / Latency Masking

- [ ] ASR / LLM / TTS 任一阶段过慢时，表现层必须有掩护动作  
  the presentation layer must mask slow ASR/LLM/TTS stages
- [ ] 不允许系统“卡着不动”  
  the system must not simply freeze

---

## 6. Emotion State Machine Checklist / 情绪表达状态机检查

- [ ] 情绪状态机必须独立于会话行为状态机  
  emotion state machine must be independent from behavior state machine
- [ ] 至少支持以下主情绪态：
  - [ ] `warm_neutral`
  - [ ] `soothing`
  - [ ] `playful`
  - [ ] `concerned`
  - [ ] `warmly_bounded`
  - [ ] `silent_companion`
- [ ] 主情绪态必须有最小持续时间（emotion hold time）
- [ ] 2 秒内不得反复抖动切换主情绪态  
  primary affect must not flicker rapidly

---

## 7. Emotion Authority Checklist / 情绪裁决层检查

### 7.1 必须独立存在 / Must Exist as a Separate Module

- [ ] Emotion Authority 必须是独立模块
- [ ] 不得把情绪裁决直接塞进 Dialogue Engine 或 UI 逻辑

### 7.2 输入 / Inputs

- [ ] 用户情绪推断
- [ ] 当前行为状态
- [ ] safety risk
- [ ] memory signals
- [ ] silence / proximity / focus modifiers（如适用）

### 7.3 输出 / Outputs

以下字段必须进入输出契约：  
The following fields must be in the output contract:

- [ ] `primaryAffect`
- [ ] `affectIntensity`
- [ ] `proactivityPolicy` 或等价字段
- [ ] `riskLevel`
- [ ] `riskMode`
- [ ] `deEscalationRequired`
- [ ] `affectionSuppressed`
- [ ] `proactivityCap`
- [ ] `memoryUseMode`

### 7.4 Fast Path / Slow Path

- [ ] 低风险微反应可走 Fast Path  
  low-risk micro reactions may use Fast Path
- [ ] 高风险语言内容不得走 Fast Path  
  high-risk language must not use Fast Path
- [ ] Fast Path 只允许低承诺 outward changes（如 gaze / micro-expression）

---

## 8. Dialogue Engine Checklist / 对话引擎检查

- [ ] Dialogue Engine 只决定“说什么”，不决定“她是什么情绪”  
  Dialogue Engine decides what to say, not what affect she should be in
- [ ] Dialogue Engine 不得直接操作 Avatar 状态  
  Dialogue Engine must not directly control the avatar
- [ ] 所有输出必须可被 interruption 中断  
  all outputs must be interruptible
- [ ] 生成文本必须受 Emotion Authority 与 Safety Boundary 约束  
  generation must be constrained by Emotion Authority and Safety Boundary

---

## 9. Safety Boundary Checklist / 安全边界检查

### 9.1 风险分级 / Risk Levels

- [ ] 必须支持至少 4 级风险分层
- [ ] 必须支持 `observe / soften / bound / step_back` 梯度降级

### 9.2 禁止项 / Hard Prohibitions

- [ ] 不允许排他表达  
  no exclusivist phrasing
- [ ] 不允许暗示替代现实关系  
  no replacement of real-world relationships
- [ ] 不允许使用失落、内疚、亲密施压换取留存或消费  
  no retention/monetization through disappointment, guilt, or intimacy pressure

### 9.3 运行时联动 / Runtime Coupling

- [ ] 风险等级上升时，必须能压制 affectionate / playful / high-proactivity
- [ ] 风险等级必须影响状态机、表现层、对话层  
  risk must affect state machine, presentation, and dialogue layers

### 9.4 用户尊严 / User Dignity

- [ ] 降级表达不得羞辱用户  
  de-escalation must not humiliate the user
- [ ] 边界表达不得突然变成系统公告  
  boundaries must not sound like a system bulletin

---

## 10. Permission Guard Checklist / 权限守卫检查

- [ ] Permission Guard 必须独立存在
- [ ] 高风险行为不得绕过 Permission Guard
- [ ] 至少应覆盖：
  - [ ] memory write
  - [ ] tool usage
  - [ ] intimacy escalation
  - [ ] proactive escalation

---

## 11. Memory Checklist / 记忆系统检查

### 11.1 分层 / Memory Layers

- [ ] `working`
- [ ] `episodic`
- [ ] `profile`
- [ ] `relationship`
- [ ] `handoff`

### 11.2 写入前过滤 / Pre-Persistence Filtering

- [ ] `relevance filter`
- [ ] `sensitivity filter`
- [ ] `confidence filter`

### 11.3 Memory Firewall

- [ ] 高风险依赖型内容不得进入长期关系记忆  
  dependency-forming content must not enter long-term relationship memory
- [ ] 高敏感脆弱表达不得轻易长期固化  
  highly sensitive vulnerable expressions must not be easily fixed permanently

### 11.4 Async Consolidation

- [ ] 长期记忆写入不得阻塞实时互动主链路  
  long-term memory writes must not block the real-time interaction path
- [ ] handoff summary 必须优先实现  
  handoff summary must be prioritized

### 11.5 记忆不得炫耀 / No Memory Showmanship

- [ ] 不允许为了证明“记得”而生硬抛历史细节  
  do not dump historical details to prove memory
- [ ] 记忆召回应服务关系连续性，而不是展示系统知道很多  
  recall should serve continuity, not showmanship

---

## 12. Presentation Layer Checklist / 表现层检查

- [ ] 表现层只消费状态与裁决结果，不定义核心逻辑  
  the presentation layer consumes state/arbitration and does not define logic
- [ ] 必须支持：
  - [ ] listening pose
  - [ ] thinking pose
  - [ ] speaking lip sync
  - [ ] silent presence
- [ ] 本地层必须优先响应 speech onset  
  local layer must respond first to speech onset
- [ ] 断连时本地层不得变成“尸体”  
  local fallback must prevent zombie-like freezing

---

## 13. Replay & Evidence Checklist / 回放与证据检查

- [ ] 所有核心事件必须可回放  
  all core events must be replayable
- [ ] replay 必须有 `replayId`
- [ ] 关键 bad case 必须能引用：
  - [ ] `replayId`
  - [ ] `manifestRef`
  - [ ] `snapshotRef`
  - [ ] `eventRange`
- [ ] Weekly Log 应优先引用结构化证据，而不是散乱附件  
  Weekly Logs should prefer structured evidence references

---

## 14. Runtime Profiles Checklist / 运行时配置档检查

- [ ] 系统必须支持：
  - [ ] `demo`
  - [ ] `product`
  - [ ] `developer`
- [ ] `demo` 模式允许预热与受控桥段支持
- [ ] `product` 模式强调恢复与稳定
- [ ] `developer` 模式强调 tracing / replay / metrics
- [ ] 运行时 profile 必须是显式配置，不得只是散落 flag  
  runtime profiles must be explicit configuration semantics

---

## 15. Regression & Stage Gate Checklist / 回归与阶段门检查

- [ ] 每次引入新模块后，现有 regression 不得回退
- [ ] Stage Gate 必须是：
  - [ ] 可测
  - [ ] 可复验
  - [ ] 有证据引用
- [ ] Week 12 Freeze Candidate 必须包含：
  - [ ] 文档闭环
  - [ ] replay evidence
  - [ ] changelog
  - [ ] decision traceability

---

## 16. PR Review 快速版 / PR Review Quick Version

以下可作为每次 PR 的快速审查问题：  
Use these as quick PR review questions:

1. 这个改动有没有绕过 Event Schema？
2. 这个改动有没有绕过状态机？
3. 这个改动有没有让表现层反向定义逻辑？
4. 这个改动有没有新增不可 replay 的行为？
5. 这个改动有没有破坏安全边界梯度？
6. 这个改动有没有让记忆更像监视？
7. 这个改动有没有让 demo 更强但 product 更脆？
8. 这个改动有没有进入 `CHANGELOG.md` / `DECISION_LOG.md`？

---

## 17. 最终约束 / Final Constraint

如果一个实现虽然“能跑”，但破坏了事件契约、状态机约束、风险边界、记忆边界或时序可信度，那么它就不算符合 Joi Phase 1 的实现。  
If an implementation “runs” but breaks event contracts, state-machine constraints, risk boundaries, memory boundaries, or temporal credibility, then it does not qualify as a Joi Phase 1-compliant implementation.
