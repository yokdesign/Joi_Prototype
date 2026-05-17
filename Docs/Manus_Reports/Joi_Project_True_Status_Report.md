# Joi 项目真实进展盘点报告 (2026-05-16)

**编制日期**：2026年5月16日
**项目名称**：HIMO / Joi 情感陪伴 AI
**编制人**：Manus AI

> **摘要**：本报告基于对 `Joi_Prototype/Docs` 目录下所有核心架构文档、治理日志、审计报告（Doc 34）及工程工作日志（Doc 29）的全面扫描与深度阅读，提供一份**不粉饰、不夸大**的项目真实进展快照。当前项目正处于 Phase 2 P0 阶段，工程基线健康，但面临明显的中文情感 TTS 天花板瓶颈，且部分关键重构（如记忆系统）遭遇了实施层面的阻塞。

---

## 1. 整体阶段定位

根据最新的 `AI_HANDOFF.md` 和 `34_Project_Audit_2026-05-15_zh.md` [1] [2]，项目当前处于 **Phase 2 P0** 阶段。

*   **已完成的里程碑**：Phase 1 Freeze Candidate（v0.14.4）。核心架构、安全边界、记忆架构设计、路由模型、状态机等底层契约已冻结并验证通过。
*   **当前版本**：`v0.15.3`。
*   **当前核心目标**：用真实的 LLM、TTS、ASR 供应商替换 Phase 1 的 Mock 供应商，并建立真实的运行时基线（Runtime Baseline）[3]。

---

## 2. 工程基线与代码健康度

项目在工程质量上保持了极高的标准，但暴露出一些结构性隐患 [2]：

### 2.1 令人放心的客观数据
*   **代码规模**：源代码 14,940 行（79 个文件），测试代码 6,453 行（34 个文件）。
*   **测试覆盖**：562/562 单元测试全部通过，TypeScript 编译零错误。
*   **契约遵守**：Phase 1 冻结的架构契约（如状态机、安全边界、双轨时钟）在代码层得到了严格遵守。

### 2.2 潜藏的技术债 (Technical Debt)
*   **God-Class 危机**：`DuplexOrchestrator` 单文件长达 1,335 行，构造了 14+ 依赖，负责了从生命周期、路由到记忆注入的全部工作。这导致了难以测试和后续扩展困难。
*   **端到端测试缺失**：虽然单元测试全绿，但 Orchestrator、Providers、Websocket 这三个最贴近真实运行时的模块，测试覆盖率反而最低。目前缺乏真正的端到端（End-to-End）集成测试。

---

## 3. 核心痛点与阻塞项 (GAP Tickets)

根据 `28_Phase2_P0_Runtime_Gaps.md` 和 `AI_HANDOFF.md` [1] [4]，项目目前有几个关键的阻塞项（GAP），其中 GAP-07 和 GAP-08 是重中之重。

### 3.1 GAP-07：中文 TTS 的情感天花板 (P0 阻塞)
*   **现状**：团队已成功在 Provider 层实现了 `instructions` 字段的透传（Commit `ca5ce4d`）[5]。
*   **真相**：五路诊断测试表明，虽然指令成功传达，但 `gpt-4o-mini-tts` 在处理中文输入时，表现出极强的**机械感**。声音的起伏无法反映出"温柔"、"犹豫"或"边界感"。
*   **结论**：这不是 Prompt 工程能解决的问题，而是供应商能力的天花板。在完成真正的中文原生情感 TTS（如 CosyVoice, 字节 Volcengine 等）选型替换前，Joi 的 Caring Signal Score 无法突破现有瓶颈 [2]。

### 3.2 GAP-08：记忆系统的"失忆" (P1 阻塞)
*   **现状**：记忆系统的架构设计（Doc 33）非常完善，测试夹具（Harness）也已就绪（GAP-05 标记为 Resolved）。
*   **真相**：在真实的 Runtime 中，`MemoryManager` 根本没有调用 `hydrate` 从持久化存储中读取数据。每次 WebSocket 连接，Joi 都是"失忆"的。
*   **结论**：导致 Doc 27 基线测试中的 Scenario 3.3（前任记忆浮现测试）完全无法运行 [6]。由于 `DuplexOrchestrator` 的同步构造限制，修复此问题需要对架构进行重构（Path A 或 Path B）。

### 3.3 其他遗留问题
*   **GAP-03**：`EmotionAuthority` 在处理明显的愤怒输入时，会错误分类为 `neutral`。这表明底层的 VAD 提取规则仍存在漏洞 [4]。
*   **GAP-02**：LLM 吐出每个 Chunk 都会重复调用 `streamSpeak`，目前被冻结路径限制，尚未修复。

---

## 4. 治理与工作模式的脱节

Doc 34 审计报告尖锐地指出了一个现象：**"代码跑得比治理快，治理跟不上"** [2]。

*   **文档滞后**：在 `v0.15.3-d1mini-baseline` 提交之前，项目的 `README.md`、`CHANGELOG.md` 等核心治理文档严重滞后，停留在一个月前的 v0.7.0 / Mock-only 时代。这给新加入的开发者（或 AI Agent）造成了极大的上下文混乱。
*   **设计丰满，实施骨感**：最近的提交中，`docs` 类型的 commit 占了近一半 [2]。团队花费了大量精力撰写极其详尽的设计文档（如 Doc 33 的记忆注入设计），但迟迟没有转化为实际的代码实施。

---

## 5. 总结与下一步真实路径

Joi 项目并非一个停留在纸面上的概念，它拥有一个扎实、经过严格测试验证的工程底座（Phase 1）。但进入 Phase 2 接入真实世界时，遇到了不可避免的摩擦力。

**真实的下一步行动路径**：
1.  **直面天花板**：停止在 OpenAI TTS 上浪费时间，立即启动中文情感 TTS 供应商的 Shootout PoC（GAP-07）。
2.  **打通记忆闭环**：落实 Doc 33 的设计，修复 `MemoryManager` 的 Hydrate 机制，让 Joi 真正拥有跨会话记忆（GAP-08）。
3.  **重构减债**：逐步拆分 `DuplexOrchestrator` 这个 God-Class，为后续的复杂功能（如多模态融合）铺平道路。

---

## 参考文献

[1] Joi_Prototype Docs: `Docs/AI_HANDOFF.md` - Current operator handoff document for Phase 2 P0.
[2] Joi_Prototype Docs: `Docs/34_Project_Audit_2026-05-15_zh.md` - Full project audit, tech-debt items, and roadmap.
[3] Joi_Prototype Docs: `Docs/24_Phase2_P0_Real_Provider_Integration_and_Runtime_Baseline.md` - Phase 2 P0 execution spec and boundary document.
[4] Joi_Prototype Docs: `Docs/28_Phase2_P0_Runtime_Gaps.md` - Operational ticket register for runtime problems.
[5] Joi_Prototype Docs: `Docs/29_Opus_4_7_Engineering_Worklog_20260511.md` - Engineering worklog detailing TTS integration and GAP-01/07.
[6] Joi_Prototype Docs: `Docs/27_Phase2_P0_Baseline_Measurement_Report.md` - Baseline measurement report exposing Scenario 3.3 block.
