# Phase 1 Bounded Limitations External Communication Guide

---

## 1. Document Status

| 字段 | 值 |
|------|-----|
| 文档名称 | Phase1_Bounded_Limitations_External_Communication_Guide |
| 版本 | v1.0 |
| 用途 | 对外表述边界规范 — 防止 Phase 1 Freeze Candidate 被误表述为完整产品 |
| 关联报告 | `Phase1_Freeze_Candidate_Report_v0.14.4.md` |
| 适用范围 | 路演、投资人沟通、项目介绍、PRD 摘要、招聘沟通、合作材料、媒体介绍、对外演示说明 |
| 日期 | 2026-04-08 |

---

## 2. "Phase 1 Freeze Candidate" 意味着什么

Phase 1 Freeze Candidate 表示 Joi 的核心架构原型已通过系统级代码审计，核心行为逻辑、安全边界、事件流架构、状态机、时序系统、记忆系统、情绪裁决系统和表现层映射均经过逐项验证，所有阻断性问题（HARD FAIL）已清零。

具体而言：

- 9 个子系统经过独立代码级审计，56 项修复全部实施
- 468 个自动化测试全部通过，覆盖全部核心子系统
- CODE_CHECKLIST 124 项约束中 116 项通过（93.5%），剩余 8 项为客户端依赖或需真实 LLM 人工验证
- TypeScript 编译零错误，事件 schema 版本统一
- 产品原则中 7 项核心原则中的 6 项已有实质性运行时代码实现和测试覆盖

这意味着：当前原型在 **架构完整性、安全合规性、可测试性和可演示性** 上达到了冻结条件，可以作为 Phase 2 真实 Provider 接入和客户端集成的稳定基线。

---

## 3. 它不意味着什么

Phase 1 Freeze Candidate **不等于** 以下任何一项：

1. 完整产品发布
2. 真实线上商用系统
3. 真实 Avatar 渲染器已接入（当前使用结构化 snapshot 输出，无 Unity/Unreal 渲染）
4. 真实 LLM Provider 已接入（当前使用 MockLLMProvider，非真实语言模型）
5. 真实 TTS Provider 已接入（当前使用 MockTTSProvider，非真实语音合成）
6. 真实 ASR Provider 已接入（当前使用 MockASRProvider，非真实语音识别）
7. WebRTC 或真实网络统计已接入
8. 所有产品原则已在真实用户场景中完成验证
9. 可直接面向最终用户的交付版本
10. 可对外宣称"已商用就绪"的版本

---

## 4. Bounded Limitations 汇总

### A. 需要真实 LLM / 人工评估才能验证的项

| 限制项 | 当前状态 | 可接受原因 | Phase 2 补齐方式 |
|--------|---------|-----------|-----------------|
| 边界表达人格一致性（SB-10） | 运行时框架已就位（warmRefusalTemplates 4-part 结构），但需真实 LLM 输出验证话术质量 | Mock 环境下无法产生真实自然语言输出 | 接入真实 LLM 后进行人工听测 |
| 安全降级不让用户感到被审判（SB-11） | 安全矩阵 + 梯度降级 + 温暖拒绝模板已实现，但需真实对话验证体验 | 需要真实用户反馈 | 用户测试 + Prompt 调优 |
| 在场感优先（PP-03） | SilentPresenceController + 微动作 + 主动关怀已实现，但"在场感"是主观感受 | 需要真实渲染 + 真实用户评估 | Unity 集成 + 用户测试 |
| 非工具性存在（PP-05） | System prompt 指令 + B1 scenario 间接验证，无独立运行时检测模块 | 架构整体定位正确，但需在真实对话中验证 | LLM Prompt + 输出质量检测 |
| 不讨好不羞辱（PP-08） | warmRefusalTemplates + OVER_PLEASING_PATTERNS 黑名单 + principleRunner 输出质量检测已实现 | 需要真实 LLM 输出 + 人工评估 | 真实 LLM + 人工听测 |

### B. 需要客户端 / 集成才能验证的项

| 限制项 | 当前状态 | 可接受原因 | Phase 2 补齐方式 |
|--------|---------|-----------|-----------------|
| FiveLayerTimestamp 未全量挂载（TC-04） | clock_ms 已覆盖前 2 层（event_time + capture_time），render_time_ms 依赖客户端回写 | Phase 1 无真实客户端 | 客户端接入后回写 render_time_ms |
| replay 精确定位（TC-11） | events 已按 clock_ms 排序，但未在每条 envelope 内嵌完整 JoiTimedEvent | clock_ms 足够支撑 Phase 1 回放 | Phase 2 完整落地 |
| 表现层不反向定义 Core（PL-04） | 架构上通过 WebSocket 协议隔离 + sharedContractLayer 契约层分离 | 需要真实 Unity 集成时验证边界 | 架构审查 + Unity 集成时验证 |
| Unity 真断连本地降级（DM-08） | LocalDegradationConfig + DEFAULT_LOCAL_DEGRADATION 已定义 | Phase 1 无真实客户端 | Unity 集成时实现降级行为 |

### C. 子系统级技术限制

| 限制项 | 当前状态 | 可接受原因 | Phase 2 补齐方式 |
|--------|---------|-----------|-----------------|
| lipSync 是字符级 stub | 按字符映射 viseme，无 TTS 时序对齐 | Phase 1 无真实 Avatar 渲染器 | TTS phoneme 时序 + media clock 对齐 |
| 口型/字幕未绑定 TTS media time | 无真实 TTS 音频流 | Phase 1 无真实 TTS | TTS provider 接入后绑定 |
| 客户端时钟偏移估计未实现 | 无真实客户端 | Phase 1 单机部署 | NTP-like 握手协议 |
| NTP 同步 / 时钟漂移检测未实现 | 无跨设备部署 | Phase 1 单机部署 | Phase 2 多端同步 |
| 向量检索 Memory 未启用 | vectorSearch mock 已就位，使用 Jaccard 相似度 | 无向量数据库 | 接入向量数据库 |
| 情绪推断仍偏简单 | 基于中文关键词正则匹配 + 多维度信号融合 | Phase 2 接入真实 LLM | LLM 辅助情绪推断 |
| NetworkProbe 丢包率是启发式估算 | 基于 RTT 方差的粗略代理 | 无 WebRTC stats | WebRTC getStats() API |

---

## 5. 可以安全对外使用的表述

以下表述基于 Freeze Candidate 报告中的已验证事实，可在对外沟通中稳健使用：

1. "Joi 是一个以在场感优先的情感陪伴 AI 原型，已完成 Phase 1 核心架构验证"
2. "Joi 的核心架构包含 9 个独立子系统，均已通过代码级审计"
3. "Joi 支持全双工语音交互，包括打断、让步、恢复和沉默陪伴"
4. "Joi 具备 10 种行为状态的完整状态机，包括两阶段打断确认"
5. "Joi 的安全边界系统包含 4 级梯度降级、反操纵检测和温暖拒绝模板"
6. "Joi 的记忆系统支持工作记忆、情节记忆、用户画像三层架构，含防火墙和跨会话交接"
7. "Joi 的情绪裁决遵循三层结构：用户推断、内部裁决、外显表达，情绪与行为完全解耦"
8. "Joi 的事件流架构支持完整的会话录制、回放和 KPI 分析"
9. "Joi 的产品原则（不讨好、不操纵、沉默是高价值能力）已在代码层面实质性落地"
10. "当前原型已通过 468 个自动化测试，CODE_CHECKLIST 通过率 93.5%"
11. "Joi 的 Provider 接口已抽象化，支持 Mock / Real 模式无缝切换"
12. "Joi 的表现层通过结构化 Avatar Snapshot 输出，与渲染引擎解耦"

---

## 6. 不允许或容易误导的表述

以下表述 **不得** 出现在任何对外材料中：

1. 不要说"Joi 已经是一个完整的数字人产品"
2. 不要说"Joi 已接入真实的数字人 Avatar 渲染"
3. 不要说"Joi 已具备真实的口型同步能力"
4. 不要说"Joi 已完成真实的情绪理解"（当前是关键词匹配，不是深度语义理解）
5. 不要说"Joi 已完成线上商用部署"
6. 不要说"Joi 已具备完整的多端实时系统"
7. 不要说"Joi 已完成真实的多模态具身交互"
8. 不要说"Joi 已通过所有产品原则验证"（6 项 MANUAL 验证仍待完成）
9. 不要说"Joi 已具备真实的语音识别和语音合成"（当前使用 Mock Provider）
10. 不要说"Joi 已可面向用户交付使用"
11. 不要说"Joi 的记忆系统已具备向量检索能力"（当前使用 Jaccard 相似度 mock）
12. 不要说"Joi 已具备客户端断连后的完整降级体验"（契约已定义，行为待集成）
13. 不要暗示"Phase 1 冻结 = 产品发布"
14. 不要把 Mock 环境下的测试结果等同于真实环境下的产品表现

---

## 7. 建议对外表述话术

> Joi 是一个以在场感优先的情感陪伴 AI 原型。Phase 1 已完成核心架构的系统级验证，包括全双工语音交互、10 种行为状态的状态机、三层情绪裁决、跨会话记忆、4 级安全梯度降级、事件流录制与回放等 9 个子系统。全部子系统经过独立代码审计，468 个自动化测试全部通过。当前版本作为 Phase 1 Freeze Candidate，为后续接入真实语言模型、语音合成和 Avatar 渲染提供了稳定的架构基线。Phase 2 将聚焦于真实 Provider 接入、Unity 客户端集成和真实用户环境下的产品原则验证。

---

## 8. 内部使用规则

任何对外材料（包括但不限于路演话术、投资人介绍、PRD 摘要、合作沟通材料、招聘描述、媒体稿件、第三方介绍材料），在涉及 Joi Phase 1 当前状态时，**不得越过本文件第 3 节和第 6 节列出的边界**。

如需对外使用超出本文件第 5 节所列范围的表述，须经项目负责人审批，并确认该表述有 Freeze Candidate 报告中的具体数据支撑。

---

## 9. 治理说明

本文件用于防止 Phase 1 Freeze Candidate 被误表述为完整产品，并作为后续所有外部表达的边界依据。本文件随 `Phase1_Freeze_Candidate_Report_v0.14.4.md` 同步生效，适用于 v0.14.4 及后续 Phase 1 修补版本。当 Phase 2 交付新的里程碑时，本文件应相应更新。
