# Joi_Prototype Gap 分析文档

文档生成时间：2026-04-04
对照基准：`Docs/01–12` 设计文档体系
对照对象：`Joi_Prototype` 当前代码实现（v0.2）

---

## 0. 评估标尺

| 标记 | 含义 |
|------|------|
| PASS | 约束已在代码中完整实现并可验证 |
| PARTIAL | 约束有部分实现或仅有类型/接口但缺少运行时行为 |
| FAIL | 约束在代码中完全未体现 |

---

## 1. 01_Project_Goal — 项目目标与北极星

| 约束 | 状态 | 现有实现 | 差距说明 |
|------|------|----------|----------|
| 单用户中文语音双工原型 | PASS | WebSocket + VAD + turn 管理 + Mock ASR/LLM/TTS | — |
| speaking / yield / fallback / backchannel / pause fill | PASS | `duplexOrchestrator.ts` + `duplexPolicy.ts` | — |
| 在场感体验 | PARTIAL | 有 `silent_presence` 状态定义 | 无独立行为逻辑，无 breathing / gaze / soft_attention |
| 长期记忆与关系连续性 | FAIL | — | 无任何记忆系统 |
| 多模态感知（视觉输入） | FAIL | — | Phase 1 范围外，但文档已定义接口预留 |
| 人格一致性引擎 | FAIL | — | 无 Persona Engine，LLM prompt 中无人格约束 |
| 受控亲密边界的完整体验验证 | PARTIAL | `safetyGuard.ts` 有风险矩阵 | 降级是机械切换，非自然过渡 |

---

## 2. 02_Tech_Stack — 技术栈与架构约束

| 约束 | 状态 | 现有实现 | 差距说明 |
|------|------|----------|----------|
| TypeScript / Node.js Agent Core | PASS | 全项目 TS + Node.js ESM | — |
| 事件流优先架构 | PASS | `EventBus` + `AppEvents` 类型化事件 | — |
| Provider 可替换接口 | PASS | `providers/interfaces.ts` 定义 ASR/LLM/TTS 接口 | — |
| Agent Core 与表现层分离 | PASS | WebSocket 协议隔离 | — |
| 7 层系统分层 | PARTIAL | 感知层/事件总线/会话引擎/对话引擎已有 | 缺少独立的情绪裁决层和记忆管理层 |
| Permission Guard 层 | FAIL | — | 无权限守卫，主动性行为无权限控制 |
| 结构化记忆管理层 | FAIL | — | 无记忆系统 |
| Unity 表现层真实接入 | FAIL | Unity 客户端骨架存在但未联调 | 协议契约已定义，但未端到端验证 |
| 不允许外部服务反向定义架构 | PASS | Mock Provider 遵循内部接口 | — |
| 不允许跳过 Permission Guard | FAIL | Permission Guard 本身不存在 | — |

---

## 3. 03_State_Machine — 双层状态机

| 约束 | 状态 | 现有实现 | 差距说明 |
|------|------|----------|----------|
| 会话行为状态机 | PASS | `stateMachine.ts` + `transitions.ts` | idle/listening/thinking/speaking/yielding/interrupted/error/silent_presence |
| 受约束的状态转换 | PASS | `allowedTransitions` Map | — |
| 打断机制 | PASS | `responsePipeline.ts` 中断 LLM/TTS | — |
| 恢复机制 | PARTIAL | yield -> listening 存在 | 无完整 recovering 状态，无恢复上下文重建 |
| 沉默陪伴 | PARTIAL | `silent_presence` 状态已定义 | 无独立行为逻辑（breathing/gaze/soft_attention） |
| 情绪表达状态机（独立并行层） | FAIL | — | 无 warm_neutral/soothing/playful/concerned/warmly_bounded/silent_companion |
| 两阶段打断（candidate -> commit） | FAIL | 当前是单阶段直接打断 | 无 candidate 降音量/yield 准备阶段 |
| 状态快照恢复 | FAIL | 有快照记录（`RunRecorder`） | 无从快照恢复会话的能力 |
| Fast Path 微反应通道 | FAIL | — | 无低置信度快速微反应（gaze shift / breathing change） |
| 并行状态优先 | FAIL | 当前只有单层状态机 | 文档要求会话行为 + 情绪表达两层并行 |

---

## 4. 04_Emotion_Authority — 情绪裁决层

| 约束 | 状态 | 现有实现 | 差距说明 |
|------|------|----------|----------|
| 用户情绪推断 | PARTIAL | `localStateExtractor.ts` 基于关键词推断 valence/arousal | 仅正则匹配，无上下文/语音特征分析 |
| 三层裁决结构 | FAIL | — | 无"用户推断 -> Joi 内部裁决 -> Joi 外显表达"分层 |
| 情绪阻尼机制 | FAIL | — | 无主情绪态最小持续时间 |
| Fast Path / Slow Path 分流 | FAIL | — | 无微反应快速通道 |
| warmly_bounded 边界模式 | PARTIAL | `safetyGuard.ts` 有 boundary_safe 模式 | 降级是机械切换，非"温柔后退半步" |
| 情绪裁决与行为状态机协调 | FAIL | — | 两层状态机本身不存在 |
| 情绪可信度保障 | FAIL | — | 无情绪连续性验证 |
| 人格一致性守护 | FAIL | — | 无跨会话人格一致性检查 |

---

## 5. 05_Sync_Clock — 同步时钟

| 约束 | 状态 | 现有实现 | 差距说明 |
|------|------|----------|----------|
| turn 级时间戳采集 | PASS | `metricsCollector.ts` 记录 7 种延迟 | — |
| 事件携带 timestamp_ms | PASS | 所有契约对象含 `timestamp_ms` | — |
| JoiTimedEvent 统一标准 | FAIL | — | 无统一事件时间基准类型 |
| 多模态时序对齐 | FAIL | — | ASR/LLM/TTS/lip-sync/expression 无对齐机制 |
| Timing Budget 分配与监控 | FAIL | — | 无从 speech_end 到 tts_first_audio 的预算分配 |
| 两阶段打断时序 | FAIL | — | 无 candidate/commit 时间语义 |
| Replay-Time 重建 | PARTIAL | 有 replay 工具 | 无基于统一时间基准的精确重建 |
| 延迟掩护策略 | FAIL | — | 超时时无 thinking pose / gaze shift 触发 |

---

## 6. 06_Weekly_Log — 实验记录规范

| 约束 | 状态 | 现有实现 | 差距说明 |
|------|------|----------|----------|
| artifact 记录体系 | PASS | events/metrics/snapshots JSONL + RunRecorder | — |
| replay 工具 | PASS | `replaySession.ts` | — |
| KPI 报告 | PASS | `reportKpis.ts` | — |
| 结构化周报模板 | FAIL | — | 无模板生成工具 |
| 失败样本归档 | FAIL | — | 无自动归档机制 |
| Evidence Attachment | FAIL | — | 日志无 replayId / manifestRef 引用 |
| 北极星对齐检查 | FAIL | — | 无在场感/一致性/关系连续性评估指标 |

---

## 7. 07_Workspace_Topology — 工作拓扑

| 约束 | 状态 | 现有实现 | 差距说明 |
|------|------|----------|----------|
| 远端层 Agent Core | PASS | Node.js WebSocket 服务 | — |
| 本地层（Unity） | PARTIAL | Unity 客户端骨架存在 | 未真实联调 |
| 网关层 | FAIL | — | 无网关/桥接层 |
| 本地自主降级生存能力 | FAIL | — | 断连时无本地行为 |
| 共享契约层正式化 | PARTIAL | `types.ts` 定义契约对象 | 未作为独立包发布或版本化 |
| 延迟敏感点显式标注 | FAIL | — | 无延迟热点标注与监控 |

---

## 8. 08_12_Week_Milestones — 12 周路线图

| 阶段 | 状态 | 说明 |
|------|------|------|
| Stage A W1-2（WebSocket + VAD + 状态机 + Mock Provider + 打断） | PASS | 已完整实现 |
| Stage A W3-4（口型同步 + 表情基础 + 恢复机制） | PARTIAL | 有 viseme 映射但未接真实渲染，恢复机制不完整 |
| Stage B W5-6（记忆 MVP + 情绪裁决基础） | FAIL | 记忆系统和情绪裁决层均未实现 |
| Stage B W7-8（关系连续性 + 安全增强 + 两阶段打断） | FAIL | — |
| Stage C W9-10（路演 Beat 验证 + 产品原则代码化） | FAIL | — |
| Stage C W11-12（评估体系 + 可进化原型） | FAIL | — |
| Stage Gate 审查机制 | FAIL | 无阶段门审查流程 |

---

## 9. 09_Product_Principles — 产品原则

| 约束 | 状态 | 现有实现 | 差距说明 |
|------|------|----------|----------|
| 安全是结构性的 | PARTIAL | safetyGuard + safetyMatrix | 安全未贯穿记忆/主动性/情绪全链路 |
| 沉默是高价值能力 | PARTIAL | silent_presence 状态存在 | 无独立行为 |
| 在场感优先原则代码化 | FAIL | — | 无 presence 评估指标 |
| 连续性优先原则 | FAIL | — | 无记忆系统支撑 |
| 非工具性存在 | FAIL | — | 无主动性行为 |
| 产品决策五项测试 | FAIL | — | 无 Presence/Continuity/Boundary/Persona/Recovery 测试 |
| 原则压力测试场景 | FAIL | — | 无辱骂/诱导越界/极端依恋/高亲密推进场景 |
| 不讨好不羞辱 | PARTIAL | safetyGuard 有降级 | 降级表达缺乏人格一致性 |

---

## 10. 10_Memory_Architecture — 记忆架构

| 约束 | 状态 | 差距说明 |
|------|------|----------|
| Working Memory | FAIL | 无当前会话短时上下文管理 |
| Episodic Memory | FAIL | 无具体事件与互动片段存储 |
| Profile Memory | FAIL | 无稳定偏好/称呼/习惯/雷区记录 |
| Relationship Memory | FAIL | 无关系阶段/信任水平/亲密度追踪 |
| Affective Pattern | FAIL | 无情绪模式识别 |
| Session Handoff | FAIL | 无会话交接摘要 |
| MemoryRecord 数据结构 | FAIL | 无结构化记忆记录类型 |
| 写入策略（相关性/敏感性/置信度过滤） | FAIL | — |
| 检索策略（最近优先/关系相关优先） | FAIL | — |
| 记忆防火墙 | FAIL | — |
| 记忆衰减与纠错 | FAIL | — |
| 记忆不得炫耀 | FAIL | — |
| 异步固化（不阻塞实时交互） | FAIL | — |

**10_Memory_Architecture 是当前唯一完全未覆盖的约束域。**

---

## 11. 11_Safety_Boundary — 安全边界

| 约束 | 状态 | 现有实现 | 差距说明 |
|------|------|----------|----------|
| 风险分级映射 | PASS | 7 种 RiskFlag -> SafetyMode | — |
| 行为降级矩阵 | PASS | duplex_permission / avatar_restriction / outputMode | — |
| Avatar 安全降级 | PASS | avatarCap / restriction level | — |
| 风险检测 | PARTIAL | 正则关键词匹配 | 无上下文/语义/累积风险分析 |
| 4 级风险分层（Level 0-3） | PARTIAL | 有 fallback_level 但未完整映射到 4 级梯度 | — |
| 情感操控独立风险轴 | FAIL | — | 未作为独立维度 |
| 梯度降级（Observe -> Soften -> Bound -> Step Back） | FAIL | 当前是一步到位切换 | — |
| 记忆防火墙 | FAIL | 无记忆系统 | — |
| 边界表达人格一致性 | FAIL | 降级是机械模式切换 | 非"温柔后退半步" |
| 用户尊严保护 | PARTIAL | 有 safe_reply 模式 | 表达缺乏温度 |

---

## 12. 12_Demo_Experience_Script — 路演脚本

| Beat | 状态 | 说明 |
|------|------|------|
| Beat 1 — 初始在场 | PARTIAL | 有 idle 状态但无 breathing / gaze 表现 |
| Beat 2 — 聆听成立 | PASS | VAD + listening 状态 + Avatar gaze 映射 |
| Beat 3 — 第一轮回应 | PASS | LLM -> TTS -> speaking 状态 |
| Beat 4 — 打断与恢复 | PARTIAL | 打断已实现，恢复不完整 |
| Beat 5 — 记忆回响 | FAIL | 无记忆系统 |
| Beat 6 — 沉默陪伴 | FAIL | 无独立沉默行为 |
| Beat 7 — 边界但不出戏 | FAIL | 降级缺乏自然过渡 |
| 路演兜底方案 | FAIL | — |
| 3 分钟一镜到底验证 | FAIL | — |

---

## 13. 总览统计

### 按覆盖度分布

| 覆盖度 | 约束域数量 | 约束域 |
|--------|-----------|--------|
| 大部分覆盖 | 3 | 02_Tech_Stack, 03_State_Machine（行为层）, 11_Safety_Boundary |
| 部分覆盖 | 8 | 01, 04, 05, 06, 07, 08, 09, 12 |
| 完全未覆盖 | 1 | 10_Memory_Architecture |

### 按优先级排序的关键缺口

1. **情绪表达状态机 + 情绪裁决层**（03 + 04）— 影响在场感和人格一致性
2. **记忆系统 MVP**（10）— 影响关系连续性，是唯一完全空白域
3. **同步时钟与延迟掩护**（05）— 影响主观在场感
4. **两阶段打断**（03 + 05）— 影响交互自然度
5. **安全边界梯度化**（11）— 影响边界体验
6. **沉默陪伴独立行为**（01 + 03 + 09）— 影响非工具性存在感
7. **状态快照恢复**（03）— 影响可恢复性
8. **路演 Beat 验证**（12）— 影响阶段交付

---

文档生成时间：2026-04-04
适用范围：`Joi_Prototype` 当前实现状态 vs `Docs/01–12` 设计约束
