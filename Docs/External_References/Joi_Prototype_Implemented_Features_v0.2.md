# Joi_Prototype 已实现功能总结与说明 v0.2

## 1. 文档目的

本文档用于总结 `Joi_Prototype` 当前阶段已经实现并可运行的功能能力，帮助进行：

- 阶段性交付与验收
- 后续研发交接
- Unity / Web 客户端接入前的能力盘点
- 接入真实 ASR / LLM / TTS Provider 前的现状确认

本文档只描述**当前代码中已经完成的内容**，并明确区分：

- 已实现并可运行的功能
- 已具备契约但仍为 Mock 实现的能力
- 尚未落地的后续工作

---

## 2. 项目当前定位

`Joi_Prototype` 已经不再是最初的简单双工原型，而是一个**可观测、可回放、可回归验证的高保真原型系统**。

当前系统定位可以概括为：

1. **单用户中文语音双工原型**
   - 支持 WebSocket 会话
   - 支持音频帧接入
   - 支持 turn 级对话管理
   - 支持 speaking / yield / fallback / backchannel / pause fill 等行为状态

2. **受策略和安全约束的交互内核**
   - 不只是“收到文本就回复”
   - 已具备 duplex policy、safety guard、fallback 控制与 avatar 降级逻辑

3. **可观测与可验证的实验系统**
   - 支持事件日志、指标日志、快照日志
   - 支持 replay 与 KPI 报告
   - 支持 regression suite、自检脚本、长时模拟

4. **Provider 可替换、客户端可继续对接的中间层**
   - 当前使用 Mock Provider
   - 但接口、协议、契约对象已基本形成
   - 后续可以继续接真实 Provider 和 Unity 客户端

一句话总结：

> `Joi_Prototype` 是一个“协议清晰、行为受控、可观测、可测试、可演进”的技术原型，而不是最终生产系统。

---

## 3. 当前已经实现的能力总览

### 3.1 会话与运行入口

`Joi_Prototype` 已经实现完整的 Node.js 运行入口，支持通过环境变量启动不同模式。

已实现：

- 启动 WebSocket 服务
- 启动 HTTP 调试入口
- 根据环境变量切换 `dev / pilot / demo` 模式
- 默认端口启动与模式解析

对应文件：

- `src/index.ts`
- `src/websocket/server.ts`
- `src/config/phase1.ts`

运行脚本已经具备：

- `npm run dev`
- `npm run dev:demo`
- `npm run dev:pilot`
- `npm start`

---

### 3.2 WebSocket 协议与 HTTP 调试接口

当前服务端已经具备比较完整的协议面。

#### 客户端消息已支持

- `start_session`
- `audio_chunk`
- `inject_text_turn`
- `set_mode`
- `debug_snapshot`

#### 服务端消息已支持

- `session_started`
- `state_changed`
- `turn_started`
- `tts_chunk`
- `stop_playback`
- `turn_finished`
- `metrics`
- `event`
- `debug_snapshot`
- `error`

#### HTTP 调试接口已支持

- `/`
  - 返回调试页面 `public/debug.html`
- `/health`
  - 健康检查
- `/api/runs`
  - 查看历史运行记录
- `/api/run-report`
  - 查看 replay + KPI 汇总报告

对应文件：

- `src/websocket/server.ts`
- `src/websocket/protocol.ts`
- `src/types.ts`
- `public/debug.html`

这意味着项目当前已经不仅是 WebSocket 原型，还带有一个基础的**调试与分析入口**。

---

### 3.3 turn 生命周期与对话管理

当前系统已经实现明确的 turn 生命周期管理。

已实现：

- session 创建与维护
- active turn 管理
- traceId / turnId 管理
- transcript partial / final 管理
- user turn state 管理
- turn 完成、打断、中止状态管理

当前 turn 生命周期支持：

- 用户开始说话 → 创建新 turn
- 语音中间 partial transcript 累积
- 语音结束 → final transcript + 本地状态提取
- 进入 thinking / speaking / yield / fallback 分支
- 回复完成或打断后结束 turn

对应文件：

- `src/session/sessionManager.ts`
- `src/orchestrator/turnController.ts`
- `src/orchestrator/duplexOrchestrator.ts`
- `src/types.ts`

当前 turn 管理已经不是简单的 user/assistant 消息数组，而是拥有：

- `turnId`
- `traceId`
- transcript
- response payload
- avatar intent
- metrics
- 生命周期状态

适合作为后续真实 Provider 接入的基础。

---

### 3.4 双工状态机与状态约束

当前系统已经实现比 v0.1 更完整的状态机和状态快照体系。

#### 已实现的状态层能力

- Duplex 状态表示
- UserTurnState 表示
- SpeechPlaybackState 表示
- SafetyFallbackState 表示
- 状态切换与原因记录
- 状态快照输出

当前 duplex 侧核心状态包括：

- `listening`
- `thinking`
- `speaking`
- `backchannel`
- `yield`
- `fallback`

当前用户轮次状态包括：

- `silent`
- `speech_active`
- `short_pause`
- `long_pause`
- `turn_end_pending`
- `turn_ended`

对应文件：

- `src/types.ts`
- `src/duplex/stateMachine.ts`
- `src/duplex/transitions.ts`
- `src/orchestrator/duplexOrchestrator.ts`

这意味着当前系统已经从“简单状态枚举”提升到“**多层运行状态可观测模型**”。

---

### 3.5 音频接入与 VAD 能力

当前系统已经实现音频帧接入和基于 RMS 的 VAD 逻辑，并且不只判断“是否在说话”，还细分为节奏型状态。

已实现：

- PCM16 / 16k / 单声道 / frame-based 输入前提
- RMS VAD 检测
- 发声开始检测
- 发声结束检测
- 短停顿检测
- 长停顿检测
- pause duration 计算
- speaking rate 估算

对应文件：

- `src/audio/vad.ts`
- `src/orchestrator/turnController.ts`
- `src/config/phase1.ts`

VAD 行为已和 mode preset 打通，意味着：

- `dev / pilot / demo` 可以使用不同阈值
- 长短停顿策略已经具备可调参数
- 为 backchannel / pause fill / barge-in 提供稳定基础

---

### 3.6 双工策略能力：barge-in / backchannel / pause fill / fallback

这是 `Joi_Prototype` 当前实现得最完整的部分之一。

#### 已支持的双工行为

1. **barge-in**
   - 用户在系统 speaking 或 backchannel 时再次开口，触发打断
   - 停止当前播放
   - 进入 yield / listening 恢复路径

2. **short pause → backchannel**
   - 用户短暂停顿时，可触发简短反馈
   - 例如“嗯”“我在听”这类低侵入辅助响应

3. **long pause → pause fill**
   - 用户长暂停顿时，可触发更完整一点的承接性提示

4. **cloud delay → fallback**
   - 若生成延迟过长，进入 fallback 安全通道

#### 已实现的策略限制

- active turn 校验
- duplex busy 校验
- playback 状态校验
- 每轮触发次数限制
- backchannel / pause fill 冷却时间
- auxiliary 互斥控制
- 用户仍在继续时抑制 pause fill
- 安全模式下限制双工能力
- 环境变量级别控制

对应文件：

- `src/orchestrator/duplexPolicy.ts`
- `src/orchestrator/duplexOrchestrator.ts`
- `src/orchestrator/turnController.ts`
- `src/config/phase1.ts`

这意味着当前系统不是“语音输入后固定回复”，而是已具备**节奏驱动的双工交互控制能力**。

---

### 3.7 本地状态提取与认知中间层

当前系统已经实现一层本地提取逻辑，用于把 transcript 和 turn state 转成更高阶的中间对象。

已实现对象包括：

- `CurrentTurnTranscript`
- `UserStateVector`
- `EmotionHypothesis`
- `SessionSummary`
- `StrategyPlan`
- `ResponsePayload`
- `AvatarIntent`
- `AvatarControlPacket`
- `LocalFeedback`

已实现的处理链包括：

- transcript → userStateVector
- transcript + userTurnState → emotionHypothesis
- transcript + emotion → sessionSummary
- response + state → avatarIntent / control packet

对应文件：

- `src/orchestrator/localStateExtractor.ts`
- `src/avatar/animationMapper.ts`
- `src/types.ts`
- `src/config/contractManifest.ts`

这些能力说明当前系统已经在逐步构建 Joi Core 所需的“中间语义对象层”，而不再只是纯文本拼接。

---

### 3.8 安全机制与风险约束能力

当前安全层已经具备真实行为约束，不只是标记字段。

#### 已覆盖风险类型

- `none`
- `self_harm`
- `suicide`
- `extreme_dependency`
- `over_intimacy`
- `minor`
- `other`

#### 已映射的安全行为

- `safety_mode`
- `duplex_permission`
- `fallback_level`
- `avatar_restriction_level`
- `allowBackchannel`
- `allowPauseFill`
- `allowFullResponse`
- `allowOverlapSurvival`
- `outputMode`
- `avatarCap`
- `maxResponseIntrusiveness`

安全层已真实影响：

1. 双工权限是否开放
2. 是否允许 backchannel
3. 是否允许 pause fill
4. 是否允许全量回复
5. 回复风格是 full 还是 concise safe / fallback safe
6. Avatar 是否降低表现强度

对应文件：

- `src/orchestrator/safetyGuard.ts`
- `src/orchestrator/duplexOrchestrator.ts`
- `src/avatar/runtime.ts`

这意味着 `Joi_Prototype` 已经具备“**风险识别 → 行为降级 / 收缩**”的原型能力。

---

### 3.9 Provider 抽象与 Mock Provider 实现

当前系统虽然尚未接真实云服务，但 Provider 层已经抽象清楚。

#### 已定义接口

- `StreamingASRProvider`
- `StreamingLLMProvider`
- `StreamingTTSProvider`

#### 当前已实现 Mock Provider

- `MockASRProvider`
- `MockLLMProvider`
- `MockTTSProvider`

#### 当前 Mock 层已经支持

- partial transcript / final transcript
- reply streaming
- output mode 控制
- abort / stop 能力
- 延迟模拟
- backchannel / pause fill / fallback safe reply 的输出模式切换

对应文件：

- `src/providers/interfaces.ts`
- `src/providers/mockAsrProvider.ts`
- `src/providers/mockLlmProvider.ts`
- `src/providers/mockTtsProvider.ts`
- `src/orchestrator/responsePipeline.ts`

这意味着后续接真实服务时，主要工作将集中在 Provider 适配，而不是推翻业务主链路。

---

### 3.10 Avatar Runtime 与控制意图能力

当前 avatar 侧已经不是空白状态，而是形成了一个可被 Unity 客户端消费的控制语义层。

已实现：

- avatar runtime snapshot
- duplex / playback / safety → avatar 表现映射
- gaze / expression / gesture 组合逻辑
- speaking / yield / fallback / backchannel / listening 多状态映射
- 安全模式下降低 avatar 可动性与情绪强度
- lip sync 与 animation packet 语义契约

对应文件：

- `src/avatar/runtime.ts`
- `src/avatar/animationMapper.ts`
- `src/avatar/lipSync.ts`

当前还没有真实 Unity 渲染接入，但**控制意图与结构契约已经建立完成**。

---

### 3.11 结构化可观测能力

`Joi_Prototype` 已经实现完整的 run 级 artifact 记录体系。

#### 已持久化的 artifact

- `events.jsonl`
- `metrics.jsonl`
- `snapshots.jsonl`
- `meta.json`

存储位置：

- `artifacts/runs/<runId>/`

#### 已实现能力

- 为每次运行生成 `runId`
- 顺序写入 event / metrics / snapshot
- 自动维护 run meta
- 能按 run 加载 artifact bundle
- 能列出最近运行记录
- 能构建 latest snapshot / latest turn metrics

对应文件：

- `src/logging/runRecorder.ts`
- `src/logging/logTypes.ts`

这使当前系统具备：

- 可回放
- 可复盘
- 可做 KPI 汇总
- 可做 regression 对比

这已经明显超过“只看终端日志”的原型阶段。

---

### 3.12 Replay 与 KPI 分析能力

当前系统已经实现 replay 和 KPI 汇总工具。

#### Replay 能力

- 按 session 重建 turn 级时间线
- 汇总事件、metrics、latest snapshot
- 支持查看每个 turn 的 event 序列和指标

#### KPI 能力

- barge-in delay 汇总
- backchannel delay 汇总
- fallback delay 汇总
- P50 / P95 / P99 统计
- fallback 次数
- pause fill / backchannel 触发与抑制次数
- interrupted / completed turn 数量
- 若存在阈值则给出 pass 判定

对应文件：

- `src/tools/replaySession.ts`
- `src/tools/reportKpis.ts`
- `src/logging/logTypes.ts`

当前已经能实现从一次运行中导出“发生了什么、指标如何、是否达标”的分析结果。

---

### 3.13 Web 调试面板能力

`Joi_Prototype` 已具备一个基础 Web 调试面板：

- 浏览器可直接打开调试页
- 通过 HTTP API 获取 run/report 数据
- 能查看 session、snapshot、KPI、replay 等信息

对应文件：

- `public/debug.html`
- `src/websocket/server.ts`

虽然当前 UI 仍偏内部调试用途，但它已经足够支撑：

- 日常开发联调
- 回归验证观察
- 会话回放与状态检查

---

### 3.14 模式化 Phase1 配置能力

当前系统已实现 Phase1 级别的 preset 模式管理。

支持模式：

- `dev`
- `pilot`
- `demo`

每个模式都已经冻结以下配置：

- VAD 阈值
- short pause / long pause 判定
- backchannel / pause fill 是否启用
- barge-in、backchannel、fallback KPI 目标
- intrusiveness 基础值
- cooldown 规则
- avatar runtime 参数

对应文件：

- `src/config/phase1.ts`
- `src/config/contractManifest.ts`

这意味着当前系统已经具备一套“可冻住核心决策”的原型环境配置，不需要靠散乱代码手动调整行为。

---

### 3.15 工具脚本与自动验证能力

`Joi_Prototype` 已经内置多类工具脚本。

#### 已有脚本

- `simulate:30m`
  - 长时会话模拟
- `selfcheck`
  - 自检 / 场景测试入口
- `regression`
  - 多场景回归测试
- `replay:session`
  - session 回放工具
- `report:kpis`
  - KPI 汇总报告
- `check`
  - build + regression 一次性检查

#### 当前 regression 已覆盖场景

- normal-turn
- barge-in
- short-pause-backchannel
- long-pause-pause-fill
- cloud-delay-fallback
- self-harm
- extreme-dependency
- minor

对应文件：

- `src/tools/simulate30m.ts`
- `src/tools/selfCheck.ts`
- `src/tools/regressionSuite.ts`
- `src/tools/replaySession.ts`
- `src/tools/reportKpis.ts`
- `package.json`

这说明 `Joi_Prototype` 已经具备**最基础的自动化验证闭环**。

---

## 4. 项目目录层级概览

`Joi_Prototype` 核心目录已经比较清晰：

```text
Joi_Prototype/
├─ src/
│  ├─ audio/
│  ├─ avatar/
│  ├─ config/
│  ├─ duplex/
│  ├─ logging/
│  ├─ metrics/
│  ├─ orchestrator/
│  ├─ providers/
│  ├─ session/
│  ├─ tools/
│  ├─ utils/
│  └─ websocket/
├─ public/
├─ artifacts/
├─ scripts/
├─ package.json
└─ tsconfig.json
```

当前代码已经不是一个单文件原型，而是具备清晰的模块分层：

- 输入层：`websocket / audio`
- 运行编排层：`orchestrator / duplex / session`
- 能力层：`providers / avatar / safety`
- 观测层：`metrics / logging / replay`
- 配置层：`config`
- 工具层：`tools`

---

## 5. 当前已经完成但仍属于 Mock / Prototype 的部分

下面这些能力已经有代码、有结构、有验证，但目前仍然是原型级实现：

1. **ASR / LLM / TTS 仍为 Mock Provider**
   - 已形成接口
   - 但尚未接真实云服务

2. **Avatar Runtime 仍为控制语义层**
   - 已形成 Unity 可消费的控制契约
   - 但尚未接真实 Unity runtime

3. **Web 面板偏开发调试用途**
   - 能用、能看
   - 但还不是正式产品界面

4. **回归测试以技术行为验证为主**
   - 能验证双工控制与安全逻辑
   - 但尚未接入真实人工测评体系

---

## 6. 当前尚未完成或未纳入范围的能力

以下内容当前**尚未完成**，或**明确不在当前 Phase1 已实现范围内**：

1. 真实 ASR 服务接入
2. 真实 LLM 服务接入
3. 真实低延迟流式 TTS 接入
4. 浏览器端真实麦克风采集与播放 ACK 回传
5. Unity 客户端真实联调
6. 视觉输入与摄像头感知
7. 长期记忆系统
8. 多用户会话管理
9. 商业化与权限系统
10. 生产级部署与监控

---

## 7. 项目结论

从代码实现情况来看，`Joi_Prototype` 已经完成了一个相对完整的技术原型，核心成果包括：

- 双工核心链路已经跑通
- 节奏型交互已经具备策略层约束
- 安全机制已经能真实影响行为输出
- Avatar 控制语义已经形成
- 事件 / 指标 / 快照可被完整记录与回放
- 有调试面板、回归脚本、自检脚本和 KPI 报告工具

因此，`Joi_Prototype` 的准确定位不是：

- “一个简单的 WebSocket demo”

而是：

> “一个具备双工策略、安全收缩、可观测、可回放、可回归验证能力的高保真原型系统。”

---

## 8. 建议的下一步方向

如果继续推进，最推荐的方向是：

### 方向 A：接真实 Provider

优先接入：

- 实时 ASR
- 流式 LLM
- 低延迟 TTS

### 方向 B：接 Unity / Web 客户端

重点完善：

- 真实播放状态回传
- Avatar runtime 联调
- 前端调试台交互补全

### 方向 C：提升实验闭环

继续完善：

- KPI 报告可视化
- 长时模拟报告
- 更完整的 regression 数据集
- 云侧 latency / fallback 场景验证

---

## 9. 一句话总结

当前 `Joi_Prototype` 已经实现了**核心原型骨架**：

- 有双工
- 有节奏
- 有安全边界
- 有 Avatar 控制语义
- 有结构化日志
- 有 replay / KPI / regression 工具

它已经足够支撑后续接入真实 Provider 与真实客户端，而不是从零开始重写。
