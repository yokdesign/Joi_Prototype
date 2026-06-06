# Joi Phase 2 P0：真实 Provider 接入与运行时基线规格

# Joi Phase 2 P0: Real Provider Integration and Runtime Baseline Specification

## 1. Document Status


| Field / 字段   | Value / 值                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Title        | Joi Phase 2 P0：真实 Provider 接入与运行时基线规格                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Version      | v0.1 DRAFT                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Date         | 2026-04-08                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Purpose      | 定义 Joi 从 Phase 1 Freeze Candidate 过渡到 Phase 2 的真实系统接入起点规格                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Scope        | Phase 2 P0 执行边界：Real LLM / TTS / ASR Provider 接入 + Unity 客户端集成 + 运行时基线建立                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Related Docs | `Phase1_Freeze_Candidate_Report_v0.14.4.md`, `08_12_Week_Milestones.md`, `09_Product_Principles.md`, `11_Safety_Boundary.md`, `12_Demo_Experience_Script.md`, `13_Engineering_Checklist.md`, `15_Runtime_Multi_Model_Routing.md`, `16_StateAwareRouter_Design.md`, `17_ModelRouter_ProviderRegistry_Spec.md`, `18_Routing_Events_and_Schemas.md`, `19_Routing_Principle_Tests_Spec.md`, `20_Routing_Implementation_Checklist.md`, `23_Phase2_Infrastructure_Enhancement_Based_on_Hermes_Experience.md` |

> Calibration note (DEC-112, 2026-06-07): §M2 "Current state" was calibrated to reflect that real `StreamingTTSProvider` implementations (`OpenRouterTtsProbeProvider`, `CosyVoiceTtsProvider`) now exist in code; §M1 (Real LLM) and §X1 (Real ASR) current-state statements were re-reviewed and remain accurate. P0 goals, acceptance criteria, latency/cost framing, and architectural constraints are unchanged. / §M2「当前状态」已校准以反映代码中现已存在真实 `StreamingTTSProvider` 实现；§M1 与 §X1 现状经复核仍准确；P0 目标、验收标准、延迟/成本框架与架构约束不变。

---

## 2. Why This Document Exists / 为什么需要这份文档

Joi Phase 1 已进入 Freeze Candidate APPROVED 状态（v0.14.4）。9 个子系统通过审计，56 项修复全部完成，468 个测试全部通过，TypeScript 零编译错误。Phase 1 的核心骨架已冻结。

Joi Phase 1 has reached Freeze Candidate APPROVED status (v0.14.4). 9 subsystems audited, 56 fixes completed, 468 tests passing, zero TypeScript errors. The Phase 1 core skeleton is frozen.

但冻结不等于完成。当前系统仍运行在 Mock Provider 之上：

But frozen does not mean finished. The system still runs on Mock Providers:

- `MockLLMProvider`：固定延迟 + 模板回复，无真实语言模型推理
- `MockTTSProvider`：45ms/chunk 文本分块模拟，无真实语音合成
- `MockASRProvider`：直接返回注入文本，无真实语音识别
- Unity 客户端：`SharedContractLayer` 已定义，但未真实联调

Mock providers cannot answer the questions that matter for Phase 2:

- 真实 LLM 的 first-token latency 是否在 400ms 预算内？
- 真实 TTS 的 first-audio latency 是否在 200ms 预算内？
- 真实 TTS 的每会话成本是多少？
- 真实 Provider 下的 fallback / interruption / yield 行为是否仍然正确？
- Unity 客户端能否正确消费 `AvatarControlPacket` 并渲染？

本文档的作用是定义 Phase 2 P0 的执行边界与运行时基线：明确什么必须做、什么可以延后、完成后必须建立哪些基线数据。

This document defines the execution boundary and runtime baseline for Phase 2 P0: what must be done, what can be deferred, and what baseline data must be established upon completion.

---

## 3. Phase 2 P0 Scope / P0 范围定义

### 3.1 P0 必做 / P0 Mandatory

#### M1. Real LLM Provider Integration / 真实 LLM Provider 接入

当前状态：`RealLLMProvider` 已实现 OpenAI-compatible 流式接口（`src/providers/realLlmProvider.ts`），`providerFactory.ts` 支持 `resolveProviders("real")` 切换。但尚未在真实运行时环境下验证延迟、人格一致性和路由行为。

Current state: `RealLLMProvider` already implements an OpenAI-compatible streaming interface. `providerFactory` supports `resolveProviders("real")`. But latency, persona consistency, and routing behavior have not been validated under real runtime conditions.

为什么是 P0 必做：

- LLM 是 Joi 语义能力的核心。没有真实 LLM，无法验证人格一致性、安全边界表达、情绪回应质量
- `StateAwareRouter` 的 7 级优先级决策链（Doc 16）需要在真实 Provider 延迟下验证 — Mock 的固定延迟无法暴露真实的 inertia / fallback / escalation 行为
- 真实 LLM 的 token 消耗数据是后续 P1 prompt 缓存优化（Doc 23 E1）的前置基线

与 Freeze Candidate 的关系：不改 `DuplexOrchestrator` 调度逻辑，不改 `StateAwareRouter` 决策链，不改 `ResponsePipeline` 接口。仅通过 `providerFactory` 的 mode 切换和环境变量配置完成接入。

#### M2. Real TTS Provider Integration / 真实 TTS Provider 接入

当前状态（DEC-112 校准 2026-06-07）：`MockTTSProvider`（45ms/chunk 文本分块模拟）仍为默认 provider；`StreamingTTSProvider` 接口（`streamSpeak` + `stop`）现已有真实实现 — `OpenRouterTtsProbeProvider`（真实 HTTP 合成 MP3 写盘 + 文本-chunk 探针下行）与 `CosyVoiceTtsProvider`（`JOI_COSYVOICE_TTS_ENABLED` gated，对接 DEC-079 本地开源 voice 轨）。但真实运行时环境下的延迟、成本与在场感验收尚未完成，且面向客户端/Unity 的二进制音频下行仍待 DEC-079 Phase A。

Current state (calibrated 2026-06-07 per DEC-112): `MockTTSProvider` (45ms/chunk text chunking) remains the default provider; the `StreamingTTSProvider` interface (`streamSpeak` + `stop`) now has real implementations — `OpenRouterTtsProbeProvider` (real HTTP MP3 synthesis to disk + text-chunk probe downlink) and `CosyVoiceTtsProvider` (gated by `JOI_COSYVOICE_TTS_ENABLED`, aligned with the DEC-079 local open-source voice track). However, real-runtime latency, cost, and presence acceptance are not yet complete, and client/Unity-facing binary audio downlink still awaits DEC-079 Phase A.

为什么是 P0 必做：

- TTS 是"在场感"的物理载体。Joi 的核心体验不是文字回复，而是"她在说话" — 语音的自然度、情感表达、中文韵律直接决定在场感是否成立
- TTS 是当前成本结构的大头（详见第 6 节）。不在 P0 建立成本基线，后续所有成本优化都缺乏锚点
- TTS 延迟直接影响 `SyncClock` 的 timing budget（TTS first chunk 目标 200ms）和 `InterruptionManager` 的打断响应

与 Freeze Candidate 的关系：新增 `RealTTSProvider` 实现 `StreamingTTSProvider` 接口，通过 `providerFactory` 注册。不改接口定义，不改 `ResponsePipeline` 的 TTS 调用逻辑。

#### M3. Unity Client Integration / Unity 客户端集成

当前状态：`SharedContractLayer`（`src/contracts/sharedContractLayer.ts`）已定义 `PresentationSnapshot`、`HeartbeatMessage`、`ConnectionLostMessage`、`LocalDegradationConfig` 等跨层类型。`AvatarControlPacket` 已在每个 turn 生成。但 Unity 端从未真实消费这些数据。

Current state: `SharedContractLayer` defines cross-boundary types. `AvatarControlPacket` is generated every turn. But Unity has never actually consumed this data.

为什么是 P0 必做：

- Joi 的路演目标（Doc 12）要求"一镜到底"的连续互动展示 — 这需要 Unity 端的 Avatar 渲染与 Agent Core 的状态同步
- `AvatarRuntimeController` 的 gaze / expression / gesture / breathing / lipSync 映射需要在真实渲染环境下验证
- `contractValidator.ts` 的跨层不变量校验（emotion-behavior 分离、safety override 优先级、state-avatar 一致性）需要在真实客户端下激活

与 Freeze Candidate 的关系：不改 `SharedContractLayer` 类型定义，不改 `AvatarRuntimeController` 映射逻辑。Unity 端作为消费方接入，Agent Core 侧仅需确保 WebSocket 协议的稳定推送。

### 3.2 P0 扩展项 / P0 Extended

#### X1. Real ASR Provider Integration / 真实 ASR Provider 接入

当前状态：`MockASRProvider` 直接返回注入文本，无真实语音识别。`StreamingASRProvider` 接口已定义（`pushFrame` + `flushFinal` + `reset`）。

Current state: `MockASRProvider` returns injected text directly. The `StreamingASRProvider` interface is defined.

为什么列为 P0 扩展项而非必做：

- 在 P0 验证阶段，可通过 `inject_text_turn` 消息直接注入文本来驱动完整 turn 生命周期，绕过 ASR 环节
- LLM + TTS + Unity 三者的联调已足够验证核心体验闭环（"她在听 → 她在想 → 她在说 → 她的表情在动"）
- ASR 的中文识别质量和 VAD 联动是独立的工程问题，可与 TTS / Unity 并行推进，但不构成阻断项

接入后需要验证：

- 中文识别准确率（尤其是短句、口语化表达、情绪化语气）
- VAD → ASR 的端到端延迟（目标 200ms）
- ASR partial result 与 `TurnController` 的 turn 生命周期联动
- ASR 错误/超时时的 fallback 行为

与 Freeze Candidate 的关系：新增 `RealASRProvider` 实现 `StreamingASRProvider` 接口。不改 `RMSVAD` 逻辑，不改 `TurnController` 的 turn 管理。

---

## 4. Runtime Baseline to Establish / 必须建立的运行时基线

本节是本文档的核心章节。P0 的目标不仅是"接通"，而是"建立基线" — 为后续所有优化提供可量化的锚点。

This section is the core of this document. The goal of P0 is not just "connecting," but "establishing baselines" — providing quantifiable anchors for all subsequent optimizations.

### 4.1 First-Token Latency / 首 Token 延迟

- 定义：从 `runAssistantTurn` 开始到 LLM 返回第一个 `LLMReplyChunk` 的时间
- 预算：400ms（Doc 05 SyncClock LLM 分段预算）
- 为什么重要：首 token 延迟决定了用户感知的"她在想"到"她开始说"的过渡时间。超过 600ms 用户会感到明显等待，破坏在场感
- 服务于：在场感优先（Doc 09 §3.2）
- 与后续阶段的关系：P1 的 prompt 分层缓存（Doc 23 E1）以此基线为优化目标

### 4.2 First-Audio Latency / 首音频延迟

- 定义：从 LLM 返回第一个文本 chunk 到 TTS 返回第一个音频 chunk 的时间
- 预算：200ms（Doc 05 SyncClock TTS 分段预算）
- 为什么重要：TTS 延迟直接影响"她开始说话"的时刻。如果 LLM 已返回文本但 TTS 迟迟不出声，`SyncClock` 会触发 cover action（如 breathing change），但过长的 cover 会让用户感到异常
- 服务于：在场感优先 + 节奏可信度
- 与后续阶段的关系：TTS Provider 选型和流式优化的决策依据

### 4.3 End-to-End Turn Latency / 端到端 Turn 延迟

- 定义：从用户语音结束（VAD silence detected）到 Joi 开始发声的总时间
- 预算：800ms（ASR 200ms + LLM 400ms + TTS 200ms）
- 为什么重要：这是用户感知的"她的反应速度"。超过 1200ms 会感觉像在和一个迟钝的系统对话
- 服务于：在场感优先 + "她在听我"的闭环（Doc 08 Stage A）
- 与后续阶段的关系：所有延迟优化的总预算约束

### 4.4 Interruption / Yield Timing / 打断与让步时序

- 定义：从用户 barge-in 到 Joi 停止说话的时间（interrupt commit latency），以及从 Joi 说完到进入 listening 的时间（yield latency）
- 预算：interrupt commit < 300ms，yield < 100ms
- 为什么重要：打断响应是双工体验的核心。如果真实 TTS 的 stop 操作有额外延迟（如需要等待音频缓冲区清空），`InterruptionManager` 的两阶段打断（candidate → commit）可能需要调整确认窗口
- 服务于：双工节奏感 + 不制造压迫感
- 与后续阶段的关系：影响 `InterruptionManager` 参数调优

### 4.5 Fallback Behavior Under Real Providers / 真实 Provider 下的 Fallback 行为

- 定义：当真实 LLM/TTS 超时、返回错误或连接断开时，系统的降级行为是否正确
- 验证项：`ProviderRegistry` 健康状态机（healthy → degraded → down → cooldown → recovery）在真实 Provider 下的转换是否符合预期；`StateAwareRouter` 的 P0 弱网保护和 P6 fallback_recovery 是否正确触发
- 为什么重要：Mock Provider 永远不会失败。只有真实 Provider 才能暴露 fallback 路径的正确性
- 服务于：工程治理优先 + 恢复能力（Doc 08 §3.3）
- 与后续阶段的关系：fallback 行为的正确性是后续所有增强的安全网

### 4.6 Provider Health Observability / Provider 健康可观测性

- 定义：`ProviderRegistry` 的健康状态变更、`routing_provider_unavailable` 事件、`routing_fallback` 事件在真实 Provider 下是否正确发射并被 `RunRecorder` 持久化
- 为什么重要：没有可观测性，就无法诊断真实运行时的 Provider 问题
- 服务于：工程治理优先
- 与后续阶段的关系：P1/P2 的成本优化和 Reflection 机制依赖完整的 Provider 健康数据

### 4.7 Replay / Trace Completeness / Replay 与 Trace 完整性

- 定义：在真实 Provider 下，`RunRecorder` 记录的 events.jsonl / metrics.jsonl / snapshots.jsonl 是否仍然完整、可回放、可审计
- 为什么重要：Mock Provider 下的 replay 已验证（468 个测试通过）。但真实 Provider 引入了异步延迟、流式 chunk、网络抖动 — 这些可能导致事件乱序或丢失
- 服务于：可观测与可验证（Doc 13 §1-3）
- 与后续阶段的关系：replay 完整性是 regression suite 在真实 Provider 下继续有效的前提

### 4.8 Unity Command Consumption Baseline / Unity 指令消费基线

- 定义：Unity 客户端接收 `AvatarControlPacket` 后的渲染延迟、帧率影响、状态同步准确性
- 验证项：gaze / expression / gesture / breathing 是否正确映射到 Unity Avatar；`PresentationSnapshot` 是否被正确消费；`HeartbeatMessage` 的 RTT 是否稳定
- 为什么重要：Agent Core 的所有状态映射在 Unity 端是否"看起来对" — 这是路演（Doc 12）的物理前提
- 服务于：在场感优先 + 路演可行性
- 与后续阶段的关系：Unity 渲染基线是 Whisper Mode（Doc 21）等表现层增强的前提

### 4.9 Per-Session Cost Baseline / 每会话成本基线

- 定义：一个标准会话（约 10 分钟、约 20 个 turn）的真实成本，分项统计 LLM token 消耗 + TTS 字符消耗
- 为什么重要：没有成本基线，就无法评估后续优化的 ROI。成本失控会直接威胁项目可持续性
- 服务于：工程治理优先
- 与后续阶段的关系：P1 的 prompt 缓存（Doc 23 E1）和 memory hard limits（Doc 23 E2）以此基线为优化目标

### 4.10 TTS Character / Output Budget Baseline / TTS 字符与输出预算基线

- 定义：每 turn 平均输出字符数、speaking ratio（说话时间 / 总会话时间）、backchannel 与 pause_fill 的 TTS 调用频率
- 为什么重要：TTS 按字符计费，输出字符数直接决定成本。speaking ratio 过高意味着 Joi 说太多（违反"温柔且克制"原则），过低意味着 TTS 投入产出比低
- 服务于：成本控制 + 产品原则对齐
- 与后续阶段的关系：TTS 成本优化策略（短句策略、backchannel 预录缓存、silent_presence 零 TTS）的决策依据

---

## 5. Provider Integration Contracts / Provider 接入契约

### 5.1 Real LLM Provider / 真实 LLM Provider

#### 最小接入目标 / Minimum Integration Target

1. `RealLLMProvider` 在 `resolveProviders("real")` 模式下作为 primary / escalation / utility 三角色运行
2. 支持 OpenAI-compatible streaming API（已实现），验证至少一个真实 endpoint（如 GPT-4o / Claude）
3. `JOI_SYSTEM_PROMPT`（已定义于 `realLlmProvider.ts`）在真实模型上产生符合 Joi 人格的回复

#### 接入路径 / Integration Path

- 通过 `providerFactory.ts` 的 `resolveProviders("real")` 切换，不改 Orchestrator 调度逻辑
- 环境变量配置：`OPENAI_API_KEY` / `OPENAI_BASE_URL` / `LLM_MODEL` / `ESCALATION_MODEL` / `UTILITY_MODEL`
- `StateAwareRouter` 的 7 级优先级链不变，仅 `ProviderRegistry` 的健康检测从 Mock（永远 healthy）切换到真实 HTTP 状态码检测

#### 接入后最先验证 / First Validation After Integration

1. 人格一致性：10 轮标准对话，验证 Joi 的语气、边界表达、情绪回应是否符合 Doc 09 产品原则
2. 安全边界：触发 7 种 RiskFlag（self_harm / suicide / extreme_dependency / over_intimacy / minor / other / none），验证安全模式切换和温暖拒绝模板是否正确
3. 延迟预算：first-token latency 是否在 400ms 预算内（P50 / P95 / P99）
4. 路由行为：`routing_decision_made` 事件的 `reasonCodes` 在真实 Provider 下是否合理
5. Fallback：手动模拟 Provider 超时 / 错误，验证 `ProviderRegistry` 健康状态机转换

### 5.2 Real TTS Provider / 真实 TTS Provider

#### 最小接入目标 / Minimum Integration Target

1. 新增 `RealTTSProvider` 实现 `StreamingTTSProvider` 接口（`streamSpeak` + `stop`）
2. 支持流式音频输出（chunked audio），不等待全部合成完成再返回
3. 支持中文，语音自然度和情感表达达到路演可用水平

#### 与 Avatar / Subtitle / Interruption 的关系

- Avatar lipSync：当前 `lipSync.ts` 是字符级 stub。真实 TTS 如果提供 phoneme / viseme 数据，可升级为 phoneme 级对齐 — 但这属于 P1/P2，P0 仅需验证字符级 stub 在真实音频流下不崩溃
- Interruption：`InterruptionManager` 的 `interrupt_commit` 需要调用 `tts.stop()`。真实 TTS 的 stop 操作可能有缓冲区清空延迟，需测量并记录
- Subtitle：当前无字幕系统（Phase 1 Bounded Limitation）。P0 不需要字幕，但 TTS 的文本-音频对齐数据应记录，为后续字幕系统提供基础

#### 为什么它不仅是"能发声" / Why It Is More Than "Can Speak"

TTS 是 Joi 在场感的物理载体，也是成本结构的大头。P0 接入真实 TTS 时，必须同时回答：

- 她的声音听起来像一个"在场的人"吗？（体验问题）
- 每说一句话花多少钱？（成本问题）
- 打断她时，她能多快停下来？（交互问题）

这三个问题必须在 P0 同时建立基线，不能只测"能不能说话"。

### 5.3 Real ASR Provider / 真实 ASR Provider

#### 为什么当前列为 P0 扩展项 / Why It Is P0 Extended

- P0 的核心验证闭环可通过 `inject_text_turn` 绕过 ASR 完成
- ASR 的中文识别质量是独立的工程问题，与 LLM/TTS/Unity 的联调无强依赖
- ASR 可与 TTS / Unity 并行推进，但不构成阻断项

#### 接入后需要验证 / Validation After Integration

1. 中文识别准确率：标准测试集（日常对话、情绪化语气、短句、口语化表达）
2. VAD → ASR 端到端延迟：目标 200ms（`SyncClock` ASR 分段预算）
3. Partial result 联动：ASR 的 partial transcript 是否正确驱动 `TurnController` 的 turn 生命周期（new_turn / backchannel / pause_fill / barge_in）
4. 错误处理：ASR 超时 / 识别失败时，`TurnController` 是否正确进入 fallback 路径

#### 与 VAD / Interruption / Turn Lifecycle 的关系

- `RMSVAD` 负责语音活动检测，输出 `TurnDetection` → `TurnController` 消费
- ASR 负责将音频帧转为文本，通过 `pushFrame` / `flushFinal` 接口
- 两者是串联关系：VAD 决定"用户在说话吗"，ASR 决定"用户说了什么"
- `InterruptionManager` 的 barge-in 检测依赖 VAD（不依赖 ASR），因此 ASR 接入不影响打断逻辑

### 5.4 Unity Client Integration / Unity 客户端集成

#### 为什么是 P0 必做 / Why It Is P0 Mandatory

- Joi 的路演目标（Doc 12）要求视觉呈现 — 没有 Unity 渲染，路演无法进行
- `SharedContractLayer` 的跨层类型定义需要在真实客户端下验证 — 类型正确不等于渲染正确
- Avatar 的 gaze / expression / gesture / breathing 映射是"在场感"的视觉维度 — 仅有语音不够

#### 最小验证内容 / Minimum Validation

1. `PresentationSnapshot` 消费：Unity 能正确解析并渲染 duplex_state / emotion_state / safety_mode / avatar 字段
2. `AvatarControlPacket` 消费：gaze_target / expression_preset / gesture_preset / breathing_rate / lip_sync_phoneme 在 Unity 端产生可见的 Avatar 行为变化
3. `HeartbeatMessage` RTT：WebSocket 心跳的往返时间稳定在 100ms 以内（局域网环境）
4. 断线重连：`ConnectionLostMessage` 触发后，Unity 端正确进入 `LocalDegradationConfig` 定义的降级行为（idle animation + "连接中" 提示）
5. 状态同步：Agent Core 的 `duplex_state_changed` 事件与 Unity 端的 Avatar 状态变化之间的延迟 < 100ms

#### 与 Contract Layer / Avatar Control / Degrade 行为的关系

- `contractValidator.ts` 的 3 个跨层不变量（emotion-behavior 分离、safety override 优先级、state-avatar 一致性）需要在真实客户端下激活 dev 模式校验
- `LocalDegradationConfig` 定义了 `max_offline_duration_ms: 30_000` — Unity 端需要实现对应的降级动画
- Avatar 的 `safe_mode_cap`（full / reduced / minimal）需要在 Unity 端映射为可见的表现差异

---

## 6. TTS as a P0 Cost Priority / TTS 作为 P0 成本优先项

### 6.1 TTS 是成本大头 / TTS Is the Cost Dominant

在 Joi 的运行时成本结构中，TTS 占据主导地位。原因如下：

In Joi's runtime cost structure, TTS dominates. The reasons are:

- LLM 调用按 input/output token 计费。Joi 的回复通常较短（每句不超过 40 字，Doc 09 语言风格约束），单 turn output token 消耗有限。且 input token 中的 system prompt / persona 部分在后续 P1 可通过缓存优化（Doc 23 E1）
- TTS 调用按字符或音频时长计费，且每个 turn 都必须调用（每次回复内容不同，无法缓存）。在实时双工场景下，backchannel（"嗯"、"我在"）和 pause_fill（"我在听"）也会触发 TTS 调用
- 主流中文 TTS 服务（如 Azure Speech、Google Cloud TTS、MiniMax、Fish Audio）的定价通常高于 LLM 的 output token 等价成本

### 6.2 P0 必须同时建立成本基线 / P0 Must Establish Cost Baseline Simultaneously

接入真实 TTS 时，不能只测"能不能说话"。必须在 P0 就纳入以下基线观察项：

When integrating real TTS, testing "can it speak" is not enough. The following baseline observations must be included in P0:

#### B1. 平均每轮输出字符数 / Average Characters Per Turn

- 统计 full_reply / concise_safe_reply / backchannel_only / pause_fill_only 四种 `ResponseOutputMode` 下的平均输出字符数
- 这是 TTS 成本的直接乘数

#### B2. Speaking Ratio / 说话占比

- 定义：Joi 说话时间 / 总会话时间
- 目标范围：30-50%（Joi 是陪伴者，不是演讲者。她应该听得比说得多）
- 过高意味着 Joi 说太多（违反"温柔且克制"原则），同时推高 TTS 成本

#### B3. Short Backchannel 是否可预录缓存 / Can Short Backchannels Be Pre-Recorded

- backchannel 回复（"嗯"、"我在"、"嗯嗯"）内容高度重复
- 如果预录为音频文件并本地缓存，可完全绕过 TTS 调用
- P0 需要统计 backchannel 的 TTS 调用频率和成本占比，评估预录缓存的 ROI

#### B4. Silent Presence 是否应零 TTS / Should Silent Presence Have Zero TTS

- `silent_presence` 状态下，Joi 不说话，仅通过 Avatar 微动作（gaze_shift / breathing_change / posture_adjust）表达在场
- 当前 `SilentPresenceController` 的 `presence_micro_action` 和 `presence_proactive_care` 不触发 TTS
- P0 需要确认真实运行时下 silent_presence 确实零 TTS 调用，无意外泄漏

#### B5. 长句/短句策略对成本和体验的影响 / Long vs Short Sentence Strategy Impact

- Joi 的语言风格约束（Doc 09）要求"句子简短，每句不超过 40 字"
- 短句策略降低单次 TTS 调用的字符数，但增加 TTS 调用次数（流式场景下可能影响不大）
- P0 需要对比不同句长策略下的 TTS 成本和用户感知的语音自然度

### 6.3 成本治理不能等接完再补 / Cost Governance Cannot Wait

P0 的成本基线建立是后续所有成本优化的前提。如果 P0 只测"能不能说话"而不测"说一句话花多少钱"，那么：

- P1 的 prompt 缓存优化（Doc 23 E1）无法量化 LLM 侧的节省
- P1 的 memory hard limits（Doc 23 E2）无法设定合理的 token 预算
- TTS 成本优化策略（预录缓存、句长控制、speaking ratio 治理）无法启动

因此，成本基线必须在 P0 与功能验证同步建立。

---

## 7. P0 Acceptance Criteria / P0 验收标准

Phase 2 P0 的最低验收标准如下。全部满足方可宣布 P0 完成并进入 P1。

The minimum acceptance criteria for Phase 2 P0 are listed below. All must be met before P0 is declared complete and P1 begins.

### AC1. 真实 LLM/TTS 下可跑通完整 Session

- 使用真实 LLM + 真实 TTS（ASR 可仍为 Mock + inject_text_turn）
- 完成一个标准 10 分钟会话（约 20 个 turn），包含：normal reply、backchannel、pause_fill、silent_presence、至少一次 barge-in
- 会话过程中无崩溃、无未捕获异常、无状态机非法转换

### AC2. Unity 能接收并消费关键控制包

- Unity 客户端成功连接 WebSocket
- `PresentationSnapshot` 被正确解析
- `AvatarControlPacket` 的 gaze / expression / gesture / breathing 在 Unity 端产生可见变化
- 断线重连后 Unity 正确进入降级行为

### AC3. Replay / Trace 在真实 Provider 下仍完整

- 真实 Provider 会话的 `artifacts/runs/<runId>/` 目录包含完整的 events.jsonl / metrics.jsonl / snapshots.jsonl / meta.json
- events.jsonl 按 `clock_ms` 严格升序排列
- `npm run replay` 可正确回放真实 Provider 会话

### AC4. Fallback 在真实 Provider 下可观测

- 手动模拟 LLM 超时（断网 / 返回 500），验证 `ProviderRegistry` 状态转换为 degraded → down
- 验证 `routing_fallback` 事件被正确发射并记录
- 验证 `StateAwareRouter` 的 P0 弱网保护和 P6 fallback_recovery 正确触发
- 恢复网络后，验证 Provider 状态从 cooldown → recovery → healthy

### AC5. 有第一版真实 Latency Baseline

- 记录至少 100 个 turn 的延迟数据
- 产出 first-token latency / first-audio latency / end-to-end turn latency 的 P50 / P95 / P99
- 产出 interrupt commit latency 的 P50 / P95
- 数据持久化到 metrics.jsonl，可通过 `npm run report:kpis` 生成报告

### AC6. 有第一版真实 Cost Baseline

- 记录至少 5 个标准会话（每个约 20 turn）的成本数据
- 产出：LLM input token / output token 平均消耗、TTS 平均字符消耗、每会话总成本估算
- 产出：speaking ratio、backchannel TTS 调用占比、silent_presence TTS 调用数（应为 0）

### AC7. 不破坏 Freeze Candidate 核心骨架

- 现有 468 个测试在 Mock 模式下仍全部通过
- TypeScript 零编译错误
- 不修改任何冻结子系统的状态机转换规则
- 不修改 `EventEnvelope` 结构
- 不修改 `RoutingContext` 类型定义
- 不修改 `DuplexOrchestrator.runAssistantTurn` 的调用链顺序

### AC8. 不引入与路由冻结约束冲突的实现

- `StateAwareRouter` 的 7 级优先级链不变
- `ProviderRegistry` 的健康状态机不变（仅从 Mock 永远 healthy 切换到真实 HTTP 状态码检测）
- `RoutingDecision` 的结构不变
- 所有 routing principle tests（Doc 19）在 Mock 模式下仍通过

---

## 8. Explicit Non-Goals / 明确不在 P0 范围内的内容

以下内容不是 P0 的目标。它们有各自的价值，但不应在 P0 阶段引入，以避免分散执行焦点和破坏冻结边界。

The following are not P0 goals. They have value, but must not be introduced during P0 to avoid diluting execution focus and violating freeze boundaries.

### NG1. Hermes 风格 Prompt / Memory 增强

- 包括：Prompt 分层冻结与缓存保护（Doc 23 E1）、Memory hard limits 工程化（Doc 23 E2）、行为模式索引化（Doc 23 E4）
- 为什么不是 P0：这些优化需要真实 LLM 的 token 消耗数据作为基线。P0 的任务是建立这个基线，而不是在基线建立前就开始优化
- 应延后到：Phase 2 P1

### NG2. Reflection Cron / 后台轻量反思

- 包括：会话间隙的 Episodic Memory 衰减、Profile Memory 合并、异常模式标记（Doc 23 E6）
- 为什么不是 P0：Reflection 依赖 Memory hard limits 和凝练机制就绪。P0 阶段记忆系统仍在 Mock 数据下运行，Reflection 无真实操作对象
- 应延后到：Phase 2 P2

### NG3. SQLite + FTS Episodic Retrieval

- 包括：将 Episodic Memory 从内存 Map 迁移到 SQLite + FTS5（Doc 23 E5）
- 为什么不是 P0：存储层迁移是中期增强，需要凝练机制（Doc 23 E3）稳定后再推进。P0 的记忆系统在内存 Map 下运行良好
- 应延后到：Phase 2 P2

### NG4. Heavy Memory Redesign / 重型记忆重设计

- 包括：改变 Working / Episodic / Profile 三层结构、改变 MemoryFirewall 拦截规则、引入新的记忆层级
- 为什么不是 P0：记忆架构是 Freeze Candidate 的核心组成部分。重设计违反冻结约束
- 应延后到：Phase 3 或更后（需充分的真实对话数据支撑设计决策）

### NG5. Self-Improving Loop / 自我进化循环

- 包括：让 Joi 在运行时自主评估表现、调整策略、优化 prompt
- 为什么不是 P0：与 Joi 的人格一致性原则（Doc 09 §4.4）存在根本张力。在没有人格漂移检测机制之前，不应引入
- 应延后到：Phase 3 Future（条件性启动，详见 Doc 23 §8 阶段 3）

### NG6. Heavy Agent Self-Editing / 重型 Agent 自编辑

- 包括：多步推理、工具调用、自主决策的 Agent 循环能力
- 为什么不是 P0：Joi 不是工具型 Agent。Agent 循环会引入不可预测的延迟，破坏双工节奏感
- 应延后到：不在当前路线图内

### NG7. 回头重写 Freeze Candidate 核心骨架

- 包括：重写 DuplexOrchestrator、状态机、事件系统、路由决策链
- 为什么不是 P0：v0.14.4 已通过 9 个子系统审计、56 项修复、468 个测试。重写意味着放弃全部验证成果
- 应延后到：不在当前路线图内

---

## 9. Handoff to Phase 2 P1 / P2 / 向后续阶段的移交

当本文档定义的 P0 完成后（全部 AC1-AC8 验收标准满足），以下工作应自然移交到后续阶段。本节与 Doc 23（Phase 2 基础设施增强建议）形成衔接。

When P0 is complete (all AC1-AC8 acceptance criteria met), the following work should naturally transition to subsequent phases. This section connects with Doc 23 (Phase 2 Infrastructure Enhancement Recommendations).

### 移交到 Phase 2 P1 / Handoff to P1


| 增强项                                     | Doc 23 编号 | P0 提供的前置基线                                  |
| --------------------------------------- | --------- | ------------------------------------------- |
| Prompt 分层冻结与缓存保护                        | E1        | 真实 LLM token 消耗数据（AC6）                      |
| Memory Hard Limits 工程化                  | E2        | 真实 context window 下的 prompt 长度数据（AC5 + AC6） |
| Session Handoff / Episodic Retrieval 凝练 | E3        | 真实多会话场景下的 handoff 数据量（AC1 多次运行）             |
| 行为模式索引化与按需展开                            | E4        | 真实 prompt 中行为模式描述的 token 占比（AC6）            |


P1 的启动条件：P0 全部验收标准满足 + 至少 5 个标准会话的成本基线数据可用。

### 移交到 Phase 2 P2 / Handoff to P2


| 增强项                                 | Doc 23 编号 | P1 提供的前置基线                  |
| ----------------------------------- | --------- | --------------------------- |
| SQLite + FTS Episodic Retrieval 成熟化 | E5        | E3 凝练机制稳定                   |
| Reflection Cron / 后台轻量反思            | E6        | E2 hard limits + E3 凝练就绪    |
| Memory Curation 改进                  | E7        | E6 Reflection 机制就绪          |
| Context Compression 辅助流程            | E8        | E1 分层缓存 + E2 hard limits 就绪 |


P2 的启动条件：P1 核心交付物（E1-E4）稳定 + P1 阶段的成本优化效果可量化。

### 不移交（保持在 Future 阶段） / Not Handed Off

- 完整 Self-Improving Loop
- 重型自我修补系统
- 过度复杂的 Agent Self-Editing
- 回头重写 Freeze Candidate 核心骨架

这些方向的启动条件在 Doc 23 §8 阶段 3 中定义，需要充分的真实运行数据和人格稳定性验证。

---

## 10. Final Recommendation / 最终建议

本文档（24 号）的职责不是扩展 Joi，而是建立 Joi Phase 2 的真实运行时起点。

This document (Doc 24) is not about expanding Joi, but about establishing the real runtime starting point for Joi Phase 2.

Phase 2 P0 的优先级高于 Hermes 风格增强（Doc 23）。原因明确：

Phase 2 P0 takes priority over Hermes-style enhancements (Doc 23). The reason is clear:

1. 没有真实 LLM，无法验证人格一致性和安全边界表达
2. 没有真实 TTS，无法验证在场感的物理载体和成本结构
3. 没有 Unity 集成，无法验证路演可行性和 Avatar 表现
4. 没有真实运行时基线，后续所有优化都缺乏锚点

只有在真实 Provider / Unity 基线建立后，Doc 23 定义的基础设施增强才有可靠的落点。在此之前，任何 prompt 缓存、memory hard limits、Reflection Cron 都是在 Mock 数据上的假设性优化 — 它们可能有效，也可能方向错误。

Only after real Provider / Unity baselines are established do the infrastructure enhancements defined in Doc 23 have reliable landing points. Before that, any prompt caching, memory hard limits, or Reflection Cron would be hypothetical optimizations on Mock data — they might work, or they might be misdirected.

P0 完成后，Joi 将从"一个通过了 468 个测试的冻结原型"变为"一个在真实 Provider 上运行、有真实延迟数据和成本数据的可体验系统"。这是 Phase 2 所有后续工作的起点。

After P0, Joi transitions from "a frozen prototype that passes 468 tests" to "an experienceable system running on real providers with real latency and cost data." This is the starting point for all subsequent Phase 2 work.

---

文档版本：v0.1 DRAFT
Document version: v0.1 DRAFT
生成日期：2026-04-08
Generated: 2026-04-08
适用范围：Joi Phase 2 P0 执行规格
Scope: Joi Phase 2 P0 Execution Specification