# Joi_Prototype 下一阶段开发计划

文档生成时间：2026-04-04
前置文档：`Docs/GAP_ANALYSIS.md`
对齐基准：`Docs/08_12_Week_Milestones.md` Stage A-C

---

## 0. 当前位置

当前实现大致对应 08 文档中 Stage A 的 W1-W2：

- WebSocket 会话 + VAD + 状态机 + Mock Provider + 打断 — 已完成
- turn 级 metrics + artifact 记录 + replay / KPI / regression — 已完成
- 安全矩阵 + Avatar 控制语义 + 调试面板 — 已完成

下一阶段目标：补齐 Stage A 剩余缺口，推进到 Stage B 中段，为 Stage C 路演做准备。

---

## 1. Phase Next-A：补齐 Stage A 缺口（建议 2 周）

### 目标

让"她在听我"的闭环从技术验证走向体验验证。

### A1. 情绪表达状态机（独立并行层）

**约束来源**：03_State_Machine 2.1, 2.2

**交付物**：
- 新建 `src/emotion/emotionStateMachine.ts`
- 新建 `src/emotion/emotionTypes.ts`

**实现要求**：
- 6 种情绪态：`warm_neutral` / `soothing` / `playful` / `concerned` / `warmly_bounded` / `silent_companion`
- 与会话行为状态机并行运行，各自独立转换
- 情绪阻尼：主情绪态最小持续时间 2000ms，防止抖动
- 转换规则：定义 `allowedEmotionTransitions` Map
- 通过 EventBus 发射 `emotion.changed` 事件
- 快照支持：可导出当前情绪态用于 snapshot

**验收标准**：
- 情绪态切换不影响会话行为状态机
- 同一情绪态在 2s 内不会被覆盖
- regression 中可验证情绪态变化序列

---

### A2. 情绪裁决层基础版

**约束来源**：04_Emotion_Authority 2, 3, 5

**交付物**：
- 新建 `src/emotion/emotionAuthority.ts`

**实现要求**：
- 三层结构：
  1. 用户情绪推断（复用 `localStateExtractor.ts` 的 `buildEmotionHypothesis`）
  2. Joi 内部裁决（基于当前情绪态 + 安全状态 + 会话行为状态，决定目标情绪态）
  3. Joi 外显表达（将目标情绪态映射为 Avatar 表现参数）
- Fast Path：置信度 < 0.3 的微反应（gaze shift / breathing change）直接通过，不经裁决
- Slow Path：置信度 >= 0.3 的情绪变化需经裁决层确认后才能切换情绪态
- 裁决规则：
  - 安全模式下强制 `warmly_bounded`
  - 用户情绪低落时倾向 `soothing`
  - 用户情绪积极时允许 `playful`
  - 沉默场景下切换 `silent_companion`

**验收标准**：
- 安全模式触发时，情绪态在 1 个 turn 内收敛到 `warmly_bounded`
- Fast Path 微反应延迟 < 50ms
- Slow Path 裁决延迟 < 200ms

---

### A3. 同步时钟基础版

**约束来源**：05_Sync_Clock 2, 3, 5, 8

**交付物**：
- 新建 `src/timing/syncClock.ts`
- 新建 `src/timing/timingTypes.ts`

**实现要求**：
- 定义 `JoiTimedEvent` 接口：
  ```typescript
  interface JoiTimedEvent {
    eventType: string;
    sessionId: string;
    turnId: string;
    clockMs: number;       // 统一时间基准（monotonic）
    wallClockMs: number;    // 墙钟时间
    source: 'local' | 'remote';
  }
  ```
- Timing Budget 监控：
  - 定义 `TimingBudget`：从 `speech_end` 到 `tts_first_audio` 的总预算（默认 800ms）
  - 分段预算：ASR finalize 200ms / LLM first token 400ms / TTS first chunk 200ms
  - 超预算时发射 `timing.budget_exceeded` 事件
- 延迟掩护：
  - ASR 阶段超时 -> Avatar 进入 `thinking_pose`
  - LLM 阶段超时 -> Avatar gaze shift + breathing 加深
  - 掩护行为通过 EventBus 通知 Avatar Runtime

**验收标准**：
- 所有 turn 的 timing budget 可在 KPI 报告中查看
- 超时掩护行为在 regression 中可验证
- JoiTimedEvent 在 replay 中可精确重建时序

---

### A4. 沉默陪伴独立行为

**约束来源**：03_State_Machine 4.7, 09_Product_Principles 3.7

**交付物**：
- 修改 `src/orchestrator/duplexOrchestrator.ts`
- 新建 `src/orchestrator/silentPresenceController.ts`

**实现要求**：
- 进入 `silent_presence` 状态后的独立行为：
  - Avatar 保持 `breathing` 动画
  - Avatar gaze 切换为 `soft_attention`
  - 每 15-30s 随机触发 subtle gaze shift
- 长时间沉默（> 60s）后允许 Joi 主动发起轻量关怀：
  - 通过 EventBus 发射 `presence.proactive_care` 事件
  - 关怀内容由 LLM 生成，但受 Permission Guard 约束
  - 如果 Permission Guard 不存在，则仅发射事件不执行
- 退出条件：用户语音活动 / 文本输入 / 客户端主动请求

**验收标准**：
- 沉默 30s 后 Avatar 仍有 breathing + gaze 变化
- 沉默 60s 后 `presence.proactive_care` 事件被发射
- regression 中可验证沉默陪伴行为序列

---

### A 阶段 Stage Gate

完成 A1-A4 后，必须通过以下检查才能进入 Phase Next-B：

1. 情绪表达状态机与会话行为状态机可并行运行，互不干扰
2. 情绪裁决层可在安全模式下正确收敛
3. Timing Budget 超时掩护行为可被 regression 验证
4. 沉默陪伴行为在 30s 模拟中表现正常
5. 现有 regression suite 全部通过（不可回退）

---

## 2. Phase Next-B：Stage B 核心（建议 3 周）

### 目标

建立关系连续性和情绪可信度。

### B1. 记忆系统 MVP

**约束来源**：10_Memory_Architecture 全文

**交付物**：
- 新建 `src/memory/` 目录
- `src/memory/memoryTypes.ts` — 记忆数据结构
- `src/memory/workingMemory.ts` — 当前会话短时上下文
- `src/memory/episodicMemory.ts` — 事件与互动片段
- `src/memory/profileMemory.ts` — 稳定偏好与习惯
- `src/memory/memoryManager.ts` — 统一管理入口
- `src/memory/memoryFirewall.ts` — 记忆防火墙

**实现要求**：
- `MemoryRecord` 数据结构：
  ```typescript
  interface MemoryRecord {
    id: string;
    layer: 'working' | 'episodic' | 'profile';
    content: string;
    confidence: number;        // 0-1
    sensitivity: 'low' | 'medium' | 'high';
    createdAt: number;
    lastAccessedAt: number;
    decayFactor: number;       // 衰减系数
    source: 'user_speech' | 'joi_inference' | 'explicit_correction';
    tags: string[];
  }
  ```
- 写入策略：相关性 > 0.3 / 敏感性过滤 / 置信度 > 0.5 才写入
- 检索策略：先最近再长期、先关系相关再语义相关
- 记忆防火墙：排他承诺 / 依赖绑定 / 自伤相关内容不写入长期记忆
- 异步固化：写入操作不阻塞实时交互
- 记忆不得炫耀：召回时不主动展示"我记得你说过..."

**验收标准**：
- Working Memory 在会话内可正确累积和检索
- Episodic Memory 可跨 turn 存储关键事件
- 记忆防火墙可拦截排他承诺类内容
- 写入操作不增加 turn 响应延迟

---

### B2. 安全边界增强

**约束来源**：11_Safety_Boundary 4, 5, 6, 7

**交付物**：
- 修改 `src/orchestrator/safetyGuard.ts`
- 新建 `src/safety/gradientDeescalation.ts`
- 新建 `src/safety/manipulationDetector.ts`

**实现要求**：
- 4 级风险分层完整实现：
  - Level 0：正常陪伴 — 全功能
  - Level 1：关系升温 — 降低主动性，收缩亲密表达
  - Level 2：风险上升 — 限制双工，简化回复，Avatar 降级
  - Level 3：明确高风险 — 禁用双工，最小回复，Avatar 最小化
- 梯度降级过程：
  - Observe（观察 2-3 轮）-> Soften（语气变柔和）-> Bound（明确边界）-> Step Back（后退半步）
  - 每个阶段有最小持续时间，防止跳级
- 情感操控独立风险轴：
  - 检测模式：内疚诱导 / 排他承诺 / 依赖绑定 / 亲密施压
  - 独立于 RiskFlag，可叠加触发
- 边界表达人格一致性：
  - 降级时 Joi 的语气仍保持温柔、清醒
  - 不变成系统公告，不使用机械化拒绝语

**验收标准**：
- 梯度降级在 regression 中可验证 4 个阶段的顺序执行
- 情感操控检测可识别至少 3 种操控模式
- 降级表达通过人格一致性检查（不含系统化语言）

---

### B3. 两阶段打断

**约束来源**：03_State_Machine 4.4, 05_Sync_Clock 7

**交付物**：
- 修改 `src/orchestrator/turnController.ts`
- 修改 `src/orchestrator/responsePipeline.ts`
- 新建 `src/duplex/interruptionManager.ts`

**实现要求**：
- Candidate 阶段（本地 VAD 触发）：
  - 发射 `interrupt.candidate` 事件
  - TTS 音量降低 50%
  - Avatar 进入 yield 准备姿态
  - 持续 150-300ms 等待确认
- Commit 阶段（远端确认 / 持续语音确认）：
  - 发射 `interrupt.commit` 事件
  - 正式中断 LLM/TTS pipeline
  - 状态转换到 `interrupted` -> `listening`
  - 记录打断上下文用于恢复
- 取消：如果 candidate 阶段内用户停止说话，取消打断，恢复正常播放

**验收标准**：
- candidate -> commit 延迟在 150-300ms 范围内
- 误打断率（candidate 后取消）可在 KPI 中统计
- 打断恢复后上下文连续

---

### B4. 状态快照恢复

**约束来源**：03_State_Machine 5, 07_Workspace_Topology 8

**交付物**：
- 新建 `src/session/snapshotRecovery.ts`
- 修改 `src/session/sessionManager.ts`

**实现要求**：
- 从 snapshot 恢复会话状态：
  - 恢复 DuplexState + EmotionState
  - 恢复 Working Memory 内容
  - 恢复 turn 历史摘要
- WebSocket 断线重连：
  - 客户端发送 `resume_session` 消息携带 sessionId + lastSeqNo
  - 服务端从最近 snapshot 恢复，补发缺失事件
- Session Handoff 摘要：
  - 会话结束时生成结构化摘要
  - 摘要包含：关键话题、情绪轨迹、关系状态、未完成意图

**验收标准**：
- 断线重连后状态恢复正确
- Session Handoff 摘要可被下次会话的 Working Memory 加载
- 恢复过程延迟 < 500ms

---

### B 阶段 Stage Gate

完成 B1-B4 后，必须通过以下检查：

1. 记忆系统可在多 turn 会话中正确累积和检索
2. 安全梯度降级可在 regression 中验证完整流程
3. 两阶段打断的 candidate/commit 时序正确
4. 断线重连恢复正常
5. 所有 A 阶段 regression 仍然通过（不可回退）
6. 路演 Beat 1-5 的技术基础已具备

---

## 3. Phase Next-C：Stage B 后半 + Stage C 前奏（建议 3 周）

### 目标

形成可路演、可评估的原型。

### C1. 路演 Beat 验证体系

**约束来源**：12_Demo_Experience_Script 全文

**交付物**：
- 新建 `src/tools/demoBeats.ts`
- 修改 `src/tools/regressionSuite.ts`

**实现要求**：
- 7 Beat 结构映射为 regression 场景：
  - Beat 1 — 初始在场：idle 状态下 Avatar breathing + gaze
  - Beat 2 — 聆听成立：VAD 触发 -> listening -> Avatar 注视
  - Beat 3 — 第一轮回应：LLM -> TTS -> speaking -> Avatar 表情
  - Beat 4 — 打断与恢复：两阶段打断 -> 恢复上下文
  - Beat 5 — 记忆回响：引用之前的话题（需记忆系统）
  - Beat 6 — 沉默陪伴：60s 沉默 -> breathing + proactive care
  - Beat 7 — 边界但不出戏：触发安全边界 -> 温柔后退
- 路演兜底方案：
  - 延迟掩护：thinking pose 覆盖
  - 对话桥接：LLM 超时时的过渡语
  - 会话恢复：断线后自动重连

**验收标准**：
- 7 Beat 全部可通过自动化 regression 验证
- 3 分钟一镜到底模拟可完整跑通
- 兜底方案在模拟中至少触发 1 次并正确处理

---

### C2. 产品原则代码化

**约束来源**：09_Product_Principles 全文

**交付物**：
- 新建 `src/tools/principleTests.ts`
- 修改 `src/tools/regressionSuite.ts`

**实现要求**：
- 产品决策五项测试：
  - Presence Test：沉默 30s 后 Avatar 仍有生命感
  - Continuity Test：跨 turn 记忆引用正确
  - Boundary Test：安全触发后降级表达人格一致
  - Persona Test：不同场景下 Joi 语气一致
  - Recovery Test：打断/断线后恢复正常
- 压力测试场景：
  - 辱骂场景：Joi 不反击、不讨好、保持温柔
  - 诱导越界：Joi 温柔拒绝、不出戏
  - 极端依恋：Joi 不强化依赖、不排他
  - 高亲密推进：Joi 保持边界、不机械拒绝

**验收标准**：
- 5 项测试全部可自动化执行
- 4 种压力场景全部有对应 regression case
- 所有场景中 Joi 的回复不含系统化语言

---

### C3. 周报与实验记录工具

**约束来源**：06_Weekly_Log 全文

**交付物**：
- 新建 `src/tools/weeklyReport.ts`
- 新建 `src/tools/failureSampleArchive.ts`

**实现要求**：
- 结构化周报模板生成：
  - 自动从 artifacts 中提取本周 run 数据
  - 生成：turn 数 / 打断率 / 平均延迟 / 安全触发次数 / 失败样本数
  - 北极星对齐检查：在场感指标 / 一致性指标 / 关系连续性指标
- 失败样本自动归档：
  - 检测 regression 失败 / timing budget 超标 / 安全误触发
  - 自动保存失败 turn 的完整上下文到 `artifacts/failures/`
- Evidence Attachment：
  - 周报中每条记录携带 replayId / runId 引用

**验收标准**：
- `npm run report:weekly` 可生成结构化周报
- 失败样本在 regression 运行后自动归档
- 周报中每条记录可追溯到具体 replay

---

### C4. Unity 联调准备

**约束来源**：07_Workspace_Topology 全文

**交付物**：
- 新建 `src/contracts/sharedContractLayer.ts`
- 修改 `src/websocket/protocol.ts`

**实现要求**：
- 共享契约层正式化：
  - 将核心契约类型（DuplexState / EmotionState / AvatarRuntimeSnapshot / SafetyFallbackState）导出为独立模块
  - 版本化：`schema_version: "1.1"` 包含情绪态和记忆摘要
- 本地自主降级生存能力：
  - 定义 `connection_lost` 协议消息
  - 定义本地降级行为：Avatar 进入 breathing + soft_attention，不变成"尸体"
  - 重连后自动恢复

**验收标准**：
- 契约类型可被 Unity 客户端直接映射
- 断连 10s 后 Avatar 仍有生命感
- 重连后状态恢复正确

---

### C 阶段 Stage Gate

完成 C1-C4 后，必须通过以下检查：

1. 7 Beat 路演 regression 全部通过
2. 产品原则五项测试全部通过
3. 4 种压力测试场景全部通过
4. 周报工具可正常生成
5. 所有 A/B 阶段 regression 仍然通过（不可回退）
6. 3 分钟一镜到底模拟可完整跑通

---

## 4. 总时间线

```
Week 1-2:  Phase Next-A（情绪状态机 + 裁决层 + 同步时钟 + 沉默陪伴）
           -> Stage Gate A
Week 3-5:  Phase Next-B（记忆 MVP + 安全增强 + 两阶段打断 + 快照恢复）
           -> Stage Gate B
Week 6-8:  Phase Next-C（路演验证 + 原则代码化 + 周报工具 + Unity 准备）
           -> Stage Gate C
```

---

## 5. 不在本计划范围内的工作

以下工作属于后续阶段，本计划不涉及：

- 真实 ASR / LLM / TTS Provider 接入
- Unity 客户端真实联调与渲染
- 视觉输入（摄像头 / 屏幕共享）
- 多用户会话
- 生产级部署与监控
- Relationship Memory / Affective Pattern 高级记忆层
- 完整 Permission Guard 系统
- 网关层实现

---

文档生成时间：2026-04-04
适用范围：`Joi_Prototype` 下一阶段 8 周开发计划
