<!--
============================================================
EXTERNAL REFERENCE — NON-AUTHORITATIVE / 外部参考 · 非权威
============================================================
导入来源 / Imported from: 仓库根目录外部文件 joi_system_architecture_v_1.md（HIMO-KL-JOI 工作环境根目录）
登记基线 / Registered at baseline: d468299
治理状态 / Governance status:
  - 本文件为外部参考，不覆盖任何 canonical numbered docs（Docs/00_* ~ Docs/26_*）、Docs/37 vNext 架构方向备忘或其它 canonical 文档。
  - 仅当 DECISION_LOG 显式 promote 并在受影响 canonical 文档中体现后，才具备权威性。
  - This file is a non-authoritative external reference; it does NOT override canonical docs.

与现状的关系说明 / Relationship to current state（只读比对，2026-06-07）:
  - 配套文档：本架构服务于同目录 Joi_Master_PRD_v2.2.md（外部参考）。
  - 部署拓扑（Client / Local / Enhanced-Edge·Jetson Orin / Cloud Core 四层 + Dev/Demo/Pilot 模式）为方向性设计；
    其中 Dev/Demo/Pilot 模式概念已在代码 MODE 中体现，Jetson Orin 边缘层与云/边/端分离当前为单机运行时（HIMO 8891）未落地。
  - 模块命名（DuplexCoordinator / EmotionTargeting / Persona / Planner 等）与代码实际命名
    （DuplexOrchestrator / StateAwareRouter / MemoryManager 等）不完全一致，仅作语义对照，不构成契约。
  - 数据契约对象（AvatarControlPacket 等）形状与代码 SharedContractLayer 大体吻合；以代码 src/contracts/ 与 Docs canonical 为准。
  - 同 PRD 的 C1/C2/C3 差异同样适用（感知范围 / 长期记忆 / 关系语气），均已由 DEC-113 于 2026-06-07 裁定（C1 维持 Docs/01 / C2 采纳收窄 / C3 澄清合并），详见 Docs/01 §12 与 PRD 顶部 banner。
============================================================
-->

# Joi 系统架构设计文档（System Architecture v1.0）

> 状态：Draft v1.0  
> 适用阶段：Phase 1（PC 原生 Unity 客户端优先、B 模式半身 Avatar、受控全双工）  
> 用途：用于支撑 Joi PRD v2.2，对系统分层、模块职责、消息流、双工时序、降级路径与部署模式进行工程化定义。

---

## 文档信息

- 文档名称：Joi System Architecture v1.0
- 对应产品文档：Joi PRD v2.2
- 当前状态：Architecture Draft
- 适用对象：技术负责人、客户端开发、语音链路开发、动画表现开发、边缘计算开发、路演搭建
- 不包含内容：详细采购预算、融资测算、创作者市场设计

---

# 第 1 章：架构目标与设计原则

## 1.1 架构目标

Joi Phase 1 的系统架构不是为了追求功能堆叠，而是为了稳定交付以下三类体验结果：

1. **在场感**：用户一进入界面，就能感知到 Joi 不是静态模型，而是“已经在这里”。
2. **被接住感**：用户开口后，Joi 不只是识别内容，而是能通过眼神、口型、微表情、语气和节奏给出连续反馈。
3. **惊艳感**：用户第一次体验时，能明显感知到 Joi 的交流节奏不同于普通单轮问答 AI，尤其体现在受控全双工能力上。

因此，Phase 1 架构的本质不是“大模型接 Unity”，而是：

**通过端侧即时反馈 + 云端深度推理 + 双工协调控制，构造一种更接近真实交流的陪伴链路。**

## 1.2 核心设计原则

### 原则 1：云端负责深度理解，终端负责即时表现

- 云端负责情感命中、关系判断、人格约束、策略规划、语言生成、安全审核。
- 终端负责 Avatar 渲染、口型同步、基础状态提取、即时非语言反馈、双工响应控制。

### 原则 2：先保证交流节奏自然，再追求能力全面

Phase 1 的竞争力不来自“什么都能做”，而来自“说话方式不一样”。
因此，架构优先级如下：

1. 语音链路不断
2. 双工协调自然
3. Avatar 表现稳定
4. 情感策略正确
5. 其他增强能力逐步叠加

### 原则 3：Phase 1 采用受控全双工，而非开放式自由抢话

系统允许：

- 用户打断 Joi
- Joi 轻量背反馈
- Joi 在合适时机低侵入补位
- 双方短时重叠发声而不崩坏

系统不追求：

- 任意时刻自由插入长句
- 高度激进的人类式抢话
- 未经约束的生成式插话

### 原则 4：宁可温和降级，也不要体验崩坏

当网络、语音、状态判断或双工协调出现不确定性时，系统应优先回退到更保守但仍自然可用的模式。

### 原则 5：隐私前置

- 原始麦克风音频不上云
- 原始摄像头画面不上云
- 原始生理信号不上云
- 上云的仅是脱敏、结构化、可控的数据特征

---

# 第 2 章：总体分层架构

## 2.1 总体分层

Phase 1 系统采用四层协同结构：

1. **客户端呈现层（Client Presentation Layer）**
2. **本地执行层（Local Execution Layer）**
3. **增强边缘层（Enhanced Edge Layer）**
4. **云端核心层（Cloud Core Layer）**

## 2.2 各层定义

### 2.2.1 客户端呈现层

运行位置：用户 PC 端 Unity 客户端  
主要职责：

- Avatar 渲染
- UI/场景管理
- 口型同步
- 表情与动作播放
- 音频播放
- 状态可视化
- 用户输入入口管理

这一层直接决定“看起来像不像活的”。

### 2.2.2 本地执行层

运行位置：用户 PC 本机  
主要职责：

- 麦克风采集
- VAD（语音活动检测）
- 本地轻量状态提取
- 即时非语言反馈触发
- Duplex Coordinator 主控逻辑
- 本地缓存与低延迟调度

这一层直接决定“交流节奏顺不顺”。

### 2.2.3 增强边缘层

运行位置：Jetson Orin（Phase 1 为可选增强与路演节点）  
主要职责：

- 更丰富的本地状态融合
- 更复杂的边缘感知与反馈控制
- 路演版端边协同验证
- 未来设备化形态预留

Phase 1 中，它不是普通用户必需项，而是增强版能力验证支点。

### 2.2.4 云端核心层

运行位置：云端 GPU / 推理服务  
主要职责：

- 情感命中（Emotion Targeting）
- 关系状态判断（Relationship Engine）
- 人格一致性约束（Persona Engine）
- 对话策略规划（Conversation Planner）
- 语言生成（Generator）
- 安全审核（Safety Guard）
- 会话级上下文管理

这一层直接决定“说得准不准、像不像 Joi”。

---

# 第 3 章：核心模块职责

## 3.1 模块总览

Phase 1 正式纳入以下核心模块：

- Input Gateway
- Audio Capture
- VAD / Turn Detector
- Local State Extractor
- Duplex Coordinator
- Session Context Manager
- Emotion Targeting Engine
- Relationship Engine
- Persona Engine
- Conversation Planner
- Response Generator
- Safety Guard
- TTS Orchestrator
- Avatar Runtime
- Lip Sync Controller
- Animation Mapper
- Telemetry & Logging

## 3.2 Input Gateway

职责：统一管理用户输入来源。  
输入类型：

- 语音输入（Phase 1 核心）
- 文本输入（调试/兜底）
- 未来视觉/生理输入（预留）

要求：

- 为所有输入打时间戳
- 为不同来源标注 source_type
- 提供统一事件总线入口

## 3.3 Audio Capture

职责：采集麦克风数据并完成基础预处理。  
主要任务：

- 降噪前处理
- 音量标准化
- 发送至 VAD 与 ASR 管线

要求：

- 优先低延迟
- 保证打断检测及时
- 不上传原始音频到云端

## 3.4 VAD / Turn Detector

职责：判断用户是否正在说话、是否停顿、是否结束一轮表达。  
这是 Phase 1 双工体验的关键基础模块。

输出包括：

- speech_started
- speech_ongoing
- short_pause
- long_pause
- speech_ended
- barge_in_detected

要求：

- 对用户重新开口极为敏感
- 能区分环境噪音和真实打断
- 在短时停顿场景中尽量避免误判为结束

## 3.5 Local State Extractor

职责：从本地输入中提取轻量状态特征。  
输出方向包括：

- 语音能量
- 节奏变化
- 停顿占比
- 基础情绪趋势
- 注意力/参与度估计（Phase 1 以语音侧为主）

要求：

- 优先低成本、低延迟
- 不做过度自信的心理判断
- 仅输出结构化特征与置信度

## 3.6 Duplex Coordinator

职责：作为 Phase 1 的节奏中枢，控制“谁在说、谁该停、什么时候只应声”。

它不负责生成最终内容，而负责：

- 判断是否进入完整回应
- 判断是否应该先背反馈
- 判断是否应该立即让出话轮
- 判断当前是否需要暂时关闭双工侵入

优先级规则：

1. 安全策略高于双工体验
2. 用户重新开口高于 Joi 连续播报
3. 自然交流高于句子完整播完
4. 低置信度时优先降级

## 3.7 Session Context Manager

职责：维护会话级上下文。  
Phase 1 只保留：

- 当前会话内容摘要
- 当前关系阶段推断
- 当前情绪趋势
- 当前对话策略状态

不正式开放长期记忆产品能力。

## 3.8 Emotion Targeting Engine

职责：判断用户此刻更希望被怎样理解。  
它的目标不是情绪分类，而是选择更合适的理解与回应方式。

输出包括：

- surface_emotion
- latent_emotion
- user_intent
- relationship_signal
- risk_flag

## 3.9 Relationship Engine

职责：估计当前关系阶段与边界模式。  
输出包括：

- stage
- trust_level
- dependency_level
- boundary_mode

它直接影响：

- 是否允许轻探询
- 是否允许更靠近的语言风格
- 是否必须收紧边界

## 3.10 Persona Engine

职责：确保 Joi 长得像 Joi、说得像 Joi。  
主要控制：

- 语言风格
- 语气上限
- 边界表达
- 不完美表达机制
- 回应克制度

## 3.11 Conversation Planner

职责：先定策略，再生成文本。  
输出包括：

- primary_goal
- secondary_goal
- tone
- intrusiveness
- response_pattern
- memory_call

## 3.12 Response Generator

职责：根据策略生成最终语言内容。  
要求：

- 避免过度完整和过度分析
- 保留自然停顿感
- 避免像客服式段落输出

## 3.13 Safety Guard

职责：统一处理风险话题、安全降级与边界校正。  
优先级最高。

## 3.14 TTS Orchestrator

职责：管理音频合成、语音风格参数、播报控制与被打断后的停播处理。  
要求：

- 与 Duplex Coordinator 强联动
- 支持快速停止
- 支持极短背反馈
- 支持不同语气模板

## 3.15 Avatar Runtime

职责：在 Unity 中完成 Avatar 的实时表现。  
包括：

- Idle
- gaze
- facial expression
- lip sync
- gesture preset
- 状态过渡

## 3.16 Lip Sync Controller

职责：把语音流映射为 viseme 或口型参数。  
要求：

- 不明显脱节
- 支持被打断后的自然收口

## 3.17 Animation Mapper

职责：将策略、情绪和局部反馈映射为可控表情与动作。  
要求：

- 避免频繁跳变
- 避免情绪表达过满
- 允许轻量 nod / gaze / brow / breathing 级动作

## 3.18 Telemetry & Logging

职责：记录性能、双工行为、降级事件和错误码。  
要求：

- 使用统一事件 envelope
- 所有关键事件带 `session_id`、`turn_id`、`trace_id`、`timestamp_ms`
- 双工、播放、安全、降级事件采用统一事件名与字段约定

Phase 1 重点记录：

- 首字节响应时延
- 打断触发次数
- Backchannel 触发次数
- 双工降级次数
- TTS 中断时延
- 安全拦截次数

---

# 第 4 章：关键消息流与数据流

## 4.1 总体消息流概览

Phase 1 的典型链路如下：

1. 用户说话
2. Audio Capture 采集
3. VAD / Turn Detector 检测语音状态
4. Local State Extractor 提取轻量状态
5. Duplex Coordinator 判断当前节奏
6. 本地可先触发非语言反馈
7. 结构化特征 + 文本/片段送往云端
8. 云端完成 Emotion Targeting / Relationship / Planner / Generator / Safety
9. 返回策略化响应
10. TTS Orchestrator 合成或调度语音
11. Avatar Runtime 执行口型、表情、动作
12. 若用户中途打断，则 Duplex Coordinator 强制让话并切回 Listening

## 4.2 输入上行流

### 输入来源

- 麦克风音频
- 文本调试输入
- 未来扩展输入（预留）

### 上行原则

- 原始数据本地处理
- 只上传必要结构化特征
- 所有特征附带时间戳与置信度

### 上行数据对象

- UserStateVector
- EmotionHypothesis
- SessionSummary
- CurrentTurnTranscript

其中 `SessionSummary` 与 `CurrentTurnTranscript` 为 Phase 1 正式纳入的契约对象，字段、生产者、消费者与版本管理统一以《Joi Phase 1 接口与事件契约文档（Interface & Event Contract v0.1）》为准。

## 4.3 云端推理流

云端处理顺序建议为：

1. 接收当前轮文本与状态向量
2. Emotion Targeting Engine 给出理解方向
3. Relationship Engine 评估关系阶段与边界状态
4. Persona Engine 施加人格约束
5. Conversation Planner 制定回应策略
6. Safety Guard 进行风险过滤与策略调整
7. Response Generator 输出语言内容
8. 返回 StrategyPlan + ResponsePayload + AvatarIntent

其中 `ResponsePayload` 表示语言输出本体，`AvatarIntent` 表示供表现层映射的上游语义意图；二者不是最终执行包，最终客户端表现仍以 `AvatarControlPacket` 与运行时状态对象共同驱动。对象字段、生产者、消费者与版本管理统一以《Joi Phase 1 接口与事件契约文档（Interface & Event Contract v0.1）》为准。

## 4.4 下行表现流

云端返回后，本地执行：

1. Duplex Coordinator 判断当前是否可播报
2. TTS Orchestrator 启动语音输出
3. Lip Sync Controller 进行口型同步
4. Animation Mapper 按策略选择表情/动作
5. Avatar Runtime 进行最终表现

运行时实际消费对象除 `AvatarControlPacket` 外，还包括统一状态对象 `DuplexStateSnapshot`、`SpeechPlaybackState`、`UserTurnState` 与 `SafetyFallbackState`；旧表述如 `Duplex State`、`Speech Playback State`、`User Turn State`、`Safety / Fallback Flags` 视为同义别名。

## 4.5 打断流

打断流是 Phase 1 必须重点设计的特殊路径：

1. Joi 正在 Speaking
2. 用户重新开口
3. VAD / Turn Detector 检测到 barge_in
4. Duplex Coordinator 立即发出 Yield 指令
5. TTS Orchestrator 停止当前播放
6. Lip Sync Controller 执行自然收口
7. Avatar Runtime 进入 Listening 状态
8. 当前上下文保留，用户继续表达

目标：用户感受到 Joi “让了我”，而不是“卡了一下”。

---

# 第 5 章：受控全双工设计

## 5.1 Phase 1 双工定义

Phase 1 采用的是 **Controlled Full-Duplex**，中文定义为：

**允许双方在有限条件下形成更接近真实交流的双向并行互动，但所有插入、应声、打断与让话都必须服从置信度、边界和安全规则。**

## 5.2 支持的双工能力

Phase 1 支持以下四类能力：

### 5.2.1 Barge-in

用户打断 Joi，Joi 可快速让出话轮。

### 5.2.2 Backchannel

Joi 可在用户表达过程中给出极轻量应声。

### 5.2.3 Pause Fill

用户停顿且系统判断为等待回应时，Joi 可低侵入补位。

### 5.2.4 Overlap Survival

双方出现短时重叠发声时，系统不应崩坏或持续抢话。

## 5.3 不支持的双工能力

Phase 1 明确不支持：

- 无限开放式自由抢话
- 复杂多句并行叠加输出
- 高频率情绪化插话
- 缺少边界判断的主动主导对话

## 5.4 双工状态机

### Listening

用户主导，Joi 主要接收。  
允许：gaze / 微表情 / 极轻量背反馈。  
禁止：主动长段打断。

### Thinking

用户刚停下，系统快速融合状态并准备策略。  
允许：短等待、轻在场反馈。  
目标：不要显得卡住。

### Speaking

Joi 正在输出主要回应。  
允许：TTS + 口型 + 表情联动。  
要求：必须可被快速中断。

### Backchannel

Joi 只给短促应声，不抢走主轮次。  
典型形式：嗯、我在、好、轻声确认。

### Yield

Joi 主动让出话轮。  
要求：停得快，表情自然回收。

### Fallback

双工模块置信度不足或环境复杂时，系统退回保守模式。

## 5.5 双工策略规则

### 5.5.1 什么时候应让话

- 用户重新开口
- 用户说话能量明显高于环境噪声
- 当前播报不是安全强制说明

### 5.5.2 什么时候可背反馈

- 用户停顿短促但尚未结束
- 用户语气显示犹疑、情绪低落
- 当前关系阶段允许低侵入陪伴

### 5.5.3 什么时候应沉默

- 用户高速表达
- 用户明显不喜欢被打断
- 高风险情绪场景
- 双工判断低置信度

### 5.5.4 什么时候应降侵入

- 连续两次插入后用户马上抢回话轮
- 环境噪声复杂
- 当前话题高压或脆弱
- 模块连续误判

---

# 第 6 章：时序设计

## 6.1 标准单轮时序

1. 用户开始说话
2. 本地采集音频
3. VAD 检测 speech_started
4. Avatar 进入 Listening 在场反馈
5. 用户结束表达
6. 云端生成策略与回应
7. 本地播报 + 表情联动
8. 回到 Listening

## 6.2 用户打断 Joi 时序

1. Joi 正在 Speaking
2. 用户突然重新开口
3. VAD 检测 barge_in
4. Duplex Coordinator 切换至 Yield
5. TTS 立即停播
6. Lip Sync 自然收口
7. Avatar 切回倾听状态
8. 用户继续表达
9. 上下文拼接进入新一轮理解

## 6.3 背反馈时序

1. 用户持续表达
2. 出现短停顿
3. Duplex Coordinator 判断为 short_pause，而非真正结束
4. 若关系阶段与安全条件允许，触发 Backchannel
5. Joi 仅给极短应声
6. 用户继续表达，系统保持 Listening

## 6.4 补位时序

1. 用户进入较长停顿
2. 系统判断其可能在等待回应
3. 若情绪状态需要确认在场，可触发 Pause Fill
4. Joi 用极短、极软、低结论的语言补位
5. 用户若接着说，系统立即让话；若未继续，则进入完整回应

## 6.5 降级时序

1. 检测到双工误判频繁或环境复杂
2. Duplex Coordinator 进入 Fallback
3. 暂时关闭主动背反馈与补位
4. 保留基础打断能力与轮流式回应
5. 条件恢复后再逐步重启双工增强

---

# 第 7 章：部署模式

## 7.1 开发模式（Dev Mode）

目标：快速联调。  
典型配置：

- Unity 客户端运行在开发 PC
- 本地执行层与客户端同机
- 云端服务可为测试环境
- 文本输入、日志面板、调试开关打开

适用：开发阶段、Prompt 调优、动画映射调试

## 7.2 路演模式（Demo Mode）

目标：呈现最完整、最有惊艳感的体验。  
典型配置：

- Unity 客户端运行于主展示 PC
- Jetson Orin 接入增强边缘层
- 云端服务接入正式演示环境
- 关闭无关调试界面
- 优先保证双工体验、口型稳定、低延迟在场反馈

适用：投资路演、现场演示、能力展示

## 7.3 普通验证模式（Pilot Mode）

目标：证明不依赖 Orin 也能跑通核心体验。  
典型配置：

- 高性能 PC 单机承担客户端 + 本地执行层
- 不强制接入增强边缘层
- 云端保持基础核心能力

适用：种子用户测试、内部 MVP 验证

## 7.4 未来产品模式（Future Product Mode）

Phase 1 不正式交付，但需预留方向：

- 边缘设备化
- 更丰富感知链路
- A 模式具身扩展
- 长期记忆与个体基线

---

# 第 8 章：降级与容错策略

## 8.1 降级优先级

当系统异常时，应按以下顺序降级：

1. 关闭高级双工补位
2. 仅保留快速打断让话
3. 降低表情联动复杂度
4. 降低本地状态提取复杂度
5. 云端回退到保守策略
6. 最终保留基础语音对话链路

## 8.2 关键容错要求

### 8.2.1 语音链路异常

- 可重试 TTS
- 若失败则切文本兜底（仅开发/调试）
- 不允许卡死在 Speaking 状态

### 8.2.2 双工判断异常

- 自动进入 Fallback
- 暂停主动背反馈
- 保留 barge-in

### 8.2.3 云端延迟异常

- 先由本地维持在场反馈
- 必要时使用保守模板短回应
- 防止长时间沉默造成断线感

### 8.2.4 动画表现异常

- 优先保留口型
- 表情联动可降级
- 避免表情乱跳比“少一点表情”更重要

---

# 第 9 章：监控与验收建议

## 9.1 必须监控的系统指标

- 本地即时反馈时延
- 云端首字节时延
- TTS 停播响应时延
- barge-in 触发成功率
- backchannel 触发率
- backchannel 抑制率
- 双工降级率
- 口型同步异常率
- 会话崩溃率

## 9.2 必须监控的体验指标

- 首次对话惊艳感评分
- 被理解感评分
- 愿意再次回来评分
- “被打断烦躁感”评分
- “像在和工具说话”评分

## 9.3 Phase 1 架构验收标准

若要判定 Phase 1 架构成立，至少应满足：

1. 普通高性能 PC 可跑通完整核心链路
2. 用户打断 Joi 时，系统能稳定让话
3. Joi 可在有限条件下进行自然背反馈
4. 双工失败时，系统能平滑降级
5. Avatar 呈现、语音输出与双工节奏基本一致

---

# 第 10 章：后续扩展接口预留

## 10.1 视觉输入预留

未来可扩展：

- gaze target estimation
- distance estimation
- body orientation
- discrete gesture events

## 10.2 生理信号预留

未来可扩展：

- heart-rate trend
- arousal proxy
- wearable-side event

## 10.3 长期记忆预留

未来可扩展：

- memory write policy
- memory recall policy
- user-approved memory categories

## 10.4 创作者市场预留

未来可扩展：

- Persona package schema
- Avatar asset package schema
- moderation pipeline
- copyright & permission flow

---

# 附录 A：Phase 1 最小可执行答案

Joi Phase 1 的最小可执行答案不是“会聊天的 3D 角色”，而是：

**一个运行在 PC 原生 Unity 客户端中的半身 Avatar 陪伴系统，能够通过本地即时反馈、云端情感策略和受控全双工机制，让用户第一次体验时就感到这个对象在交流节奏上明显不同于普通 AI。**

---

# 附录 B：下一步建议

基于本文档，建议继续输出以下配套材料：

1. 《Joi Technical Task Breakdown v0.1》
2. 《Joi Duplex Test Plan v0.1》
3. 《Joi Avatar Runtime Spec v0.1》
4. 《Joi Demo Mode Runbook v0.1》

