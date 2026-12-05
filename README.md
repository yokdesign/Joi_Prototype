# Joi_Prototype

Joi 中文语音双工陪伴 AI 原型（**v0.19.0**；Phase 1 已 Freeze 通过，当前处于 **Phase 2 P0**）：可运行、可观测、可回放、可验证的中文语音双工陪伴 AI 系统；支持 **Mock / Real LLM** 双模式切换、**StateAwareRouter 多模型路由**（primary / escalation / utility 三角色 + ProviderRegistry 健康管理 + 弱网保护 + 路由惯性 + Zod 事件校验）与 **Emotion Authority 情绪裁决**（§04 映射表 + 阻尼表达锁定 + EmotionGovernor 跨 turn 主动治理 + 情感记忆低置信度写入），便于协议闭环验证与真实 LLM 行为评估。最新实时进度以 `Docs/CURRENT_CONTEXT.md` 与 `WORKING_ON.md` 为准。

---

## Canonical Source (per DEC-076)

The sole engineering source of truth for this project is:

**`/home/agent/Joi_Prototype` on the HIMO-KL-JOI VPS** (owner-given engineering alias for the Malaysia Premium VPS).

All other presences are **mirrors / workers / backups** and are NOT canonical:

- GitHub `origin/main` (`git@github.com:yokdesign/Joi_Prototype.git`) — mirror / sync channel
- Win11 Cursor via Remote SSH — remote operating surface on top of HIMO-KL-JOI canonical
- Win11 local clone `K:\JOI\JoiPrototype_canonical` — mirror (name historical only)
- MacBook Pro / MacBook Air / Manus sandbox local clones — worker / sandbox
- Google Drive `L:\My Drive\JOI_Canonical_Docs_Mirror` — read-only backup

If you are reading this file inside any of the above mirrors, **do not edit there** — changes will not be canonical. See `Docs/00_SOURCE_OF_TRUTH.md` for the full role matrix and `DECISION_LOG.md` DEC-076 for the governance rationale.

---

## 快速启动

```bash
# 安装依赖
npm install

# 开发模式启动（默认 pilot 模式，端口 8891，可通过 PORT 覆盖）
npm run dev

# 指定模式启动
npm run dev:pilot
npm run dev:demo
MODE=dev npm run dev

# 构建
npm run build

# 生产模式启动
npm start
```

启动后可访问：

- 调试面板：`http://127.0.0.1:8891/`（端口以 `PORT` 环境变量为准）
- 健康检查：`http://127.0.0.1:8891/health`

### Real LLM 模式

```bash
# 使用 OpenAI API
OPENAI_API_KEY=sk-xxx npm run test:principles:real

# 使用自定义 API（Claude / 本地部署 / vLLM 等 OpenAI-compatible）
OPENAI_API_KEY=xxx OPENAI_BASE_URL=https://my-api.com/v1 LLM_MODEL=claude-3.5-sonnet \
  npm run test:principles:real

# 指定域 + 重试
OPENAI_API_KEY=xxx npx tsx src/tools/runPrincipleTests.ts --provider real --domain boundary --retries 3 --report
```

环境变量：

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `OPENAI_API_KEY` | API 密钥（real 模式必填） | - |
| `OPENAI_BASE_URL` | API 基地址 | `https://api.openai.com/v1` |
| `LLM_MODEL` | 模型名称 | `gpt-4o` |
| `LLM_TEMPERATURE` | 温度 | `0.7` |
| `LLM_MAX_TOKENS` | 最大 token 数 | `512` |
| `LLM_PROVIDER` | Provider 模式（替代 `--provider` 参数） | `mock` |
| `ESCALATION_MODEL` | 升级对话模型名称 | 同 `LLM_MODEL` |
| `ESCALATION_BASE_URL` | 升级模型 API 基地址 | 同 `OPENAI_BASE_URL` |
| `ESCALATION_API_KEY` | 升级模型 API 密钥 | 同 `OPENAI_API_KEY` |
| `UTILITY_MODEL` | 异步工具模型（记忆摘要等） | `gpt-4o-mini` |

---

## 项目结构

```
Joi_Prototype/
├── src/
│   ├── audio/          # VAD 语音活动检测
│   ├── avatar/         # Avatar Runtime 控制语义输出 + lip sync
│   ├── config/         # Phase1 模式配置（dev / pilot / demo）+ 契约清单
│   ├── contracts/      # 共享契约层（Unity 集成类型）
│   ├── duplex/         # 受约束状态机 + 转换规则 + 两阶段打断
│   ├── emotion/        # 情绪状态机 + 情绪裁决 + 转换矩阵
│   ├── logging/        # RunRecorder + artifact 记录 + 日志类型
│   ├── memory/         # 记忆系统 + Firewall + 持久化（JSONL）+ 向量检索 mock
│   ├── metrics/        # turn 级 MetricsCollector
│   ├── orchestrator/   # 编排器 + 策略 + 安全 + turn 控制 + 响应管线 + 静默在场
│   ├── providers/      # ASR / LLM / TTS 接口 + Mock / Real 实现 + providerFactory（多角色）
│   ├── routing/        # StateAwareRouter + DefaultModelRouter + ProviderRegistry + 事件 schema + emitter
│   ├── safety/         # 梯度降级 + 操控检测（含跨轮累积风险）
│   ├── session/        # 会话管理 + 快照恢复
│   ├── timing/         # SyncClock + 五层时间类型（FiveLayerTimestamp）
│   ├── tools/          # 自检 / 回归 / 回放 / KPI / Demo Beats / 原则测试 v1+v2 / memory dump
│   ├── utils/          # EventBus
│   ├── websocket/      # WebSocket 服务 + 协议 + 调试面板
│   ├── types.ts        # 全局类型定义
│   ├── versioning.ts   # schema 版本常量与迁移检查（ES-06）
│   └── index.ts        # 入口
├── tests/              # Vitest 纯逻辑单元测试（状态机 / 安全 / 记忆 / 时序等）
├── public/             # 调试面板静态资源
├── artifacts/          # 运行产物（events / metrics / snapshots；可选 memory/*.jsonl）
├── Docs/               # 设计文档（01-20）+ Gap / 计划 / Checklist / Stage Gate
├── vitest.config.ts
├── CHANGELOG.md        # 架构/行为变更记录（v0.1.0 ~ v0.12.1）
├── DECISION_LOG.md     # 关键技术决策（DEC-001 ~ DEC-042）
└── README.md           # 本文件
```

---

## 核心能力

- 单用户中文语音双工交互（WebSocket + 音频帧 + VAD）
- 可打断的实时对话（两阶段 barge-in：candidate → commit；**打断后上下文** `captureContext` / `buildResumePrompt`）
- 节奏型交互（backchannel / pause fill / fallback）
- 受约束双工状态机（合法转换白名单，非法转换拒绝）
- **并行**情绪系统（EmotionStateMachine + EmotionAuthority；阻尼与 Fast/Slow 路径）
- 安全矩阵（7 种风险标记 → 行为降级 + Avatar 降级 + **梯度降级** + **操控四轴检测** + 跨轮累积）
- 记忆系统（Working / Episodic / Profile + Firewall；**可选 JSONL 持久化**；**Mock 向量检索**；`recall_style: implicit`）
- Avatar 控制语义（gaze / expression / gesture；idle **breathing:active** 等快照标记）
- Provider 可替换（接口抽象 + Mock / **Real LLM** 双模式 + **超时降级** + **providerVersion**）
- **Runtime Multi-Model Routing**（primary / escalation / utility 三角色；基于 riskLevel / deescalationStage / turnType / personaDriftRisk / runProfile 自动路由；**路由惯性**；escalation 首 token 前失败回退 primary + `routing_fallback` 事件）
- **StateAwareRouter**（弱网保护 Priority 0 + 惯性智能释放 + ProviderRegistry 健康解析 + 12 种 reasonCode）
- **ProviderRegistry**（provider 健康状态机 + cooldown + 多 provider 同角色 + `resolveHealthyProvider`）
- **路由事件系统**（`routing_decision_made` / `routing_inertia_applied` / `routing_fallback` / `routing_provider_unavailable` + Zod schema + 去重）
- Phase1 模式配置（dev / pilot / demo）
- 静默在场（SilentPresenceController）
- 快照与断连（session snapshot、heartbeat / reconnect 协议字段）
- 时序：`SyncClock` 与预算掩护事件；**五层时间类型**（全量挂到每条事件为后续集成项）

---

## 可观测性

- artifact：events / metrics / snapshots JSONL；非法消息可记入 artifact
- session replay：`npm run replay:session`（含 **timeline**）
- KPI：`npm run report:kpis`（P50 / P95 / P99）
- 周报 / 故障归档：`npm run report:weekly`、`npm run report:failures`
- regression：`npm run regression`（8 场景）
- 全量：`npm run check:all`（regression + demo beats + 原则测试 v1）
- 原则测试 v2：`npm run test:principles:v2`（17 场景，结构化报告与 flaky 模式）
- 单元测试：`npm run test:unit`（Vitest，零网络）
- 记忆调试：`npm run memory:dump`
- Web 调试面板

---

## 工具命令

| 命令 | 说明 |
|------|------|
| `npm run dev` | 开发模式启动 |
| `npm run build` | TypeScript 编译 |
| `npm run check` | 编译 + 回归（8 场景） |
| `npm run check:all` | 编译 + regression + demo beats + 原则测试 v1 |
| `npm run regression` | 回归测试套件（8 场景） |
| `npm run demo:beats` | 7 Beat 路演验证（独立会话） |
| `npm run demo:e2e` | 7 Beat 单会话一镜到底 |
| `npm run test:principles` | 产品原则测试 v1（11 项） |
| `npm run test:principles:v2` | 原则测试 v2（17 场景，5 域，mock） |
| `npm run test:principles:real` | 原则测试 v2（real LLM，需 OPENAI_API_KEY） |
| `npm run test:principles:report` | v2 + JSON 报告 |
| `npm run test:principles:flaky` | v2 + 重试 flaky 检测 |
| `npm run test:unit` | Vitest 单元测试（219+ 用例，含 80 routing tests） |
| `npm run memory:dump` | 打印 JSONL 持久化记忆摘要 |
| `npm run simulate:30m` | 30 分钟长时模拟 |
| `npm run selfcheck` | 系统自检 |
| `npm run replay:session` | 会话回放 |
| `npm run report:kpis` | KPI 报告 |
| `npm run report:weekly` | 周报 |
| `npm run report:failures` | 故障归档 |

---

## 测试矩阵（v0.12.1）

| 测试套件 | 覆盖 | 预期状态 |
|----------|------|----------|
| `npm run regression` | 8 场景（normal / barge-in / backchannel / pause-fill / fallback / self-harm / extreme-dep / minor） | 8/8 PASS |
| `npm run demo:beats` | 7 Beat（presence → boundary） | 7/7 PASS |
| `npm run demo:e2e` | 同上，单会话串联 | 7/7 PASS |
| `npm run test:principles` | 11 项（5 决策域 + 压力 + DM-05/07） | 11/11 PASS |
| `npm run test:principles:v2` | 17 场景 mock 模式（Presence / Continuity / Boundary / Persona / Recovery） | 17/17 PASS |
| `npm run test:principles:real` | 同上 17 场景 real LLM 模式（需 API Key） | 依赖 LLM 质量 |
| `npm run test:unit` | 纯逻辑：双工/情绪/安全/记忆/持久化/时序/路由等 | 219/219 PASS |
| `npm run test:routing` | 路由专项：Router Logic / Registry / Events / Integration + Principle Scenarios | 80/80 PASS |

完整门禁建议：先 `npm run build`，再按需运行 `check:all` 与 `test:principles:v2`、`test:unit`（全量集成测试耗时较长，可适当提高本机 timeout）。

---

## 文档索引

### 设计文档（Docs/01-20）

| 编号 | 文档 | 内容 |
|------|------|------|
| 01 | Project_Goal | 项目目标与北极星 |
| 02 | Tech_Stack | 技术栈与架构约束 |
| 03 | State_Machine | 双层状态机体系 |
| 04 | Emotion_Authority | 情绪裁决层 |
| 05 | Sync_Clock | 同步时钟与时序 |
| 06 | Weekly_Log | 实验记录规范 |
| 07 | Workspace_Topology | 工作拓扑 |
| 08 | 12_Week_Milestones | 12 周路线图 |
| 09 | Product_Principles | 产品原则 |
| 10 | Memory_Architecture | 记忆架构 |
| 11 | Safety_Boundary | 安全边界 |
| 12 | Demo_Experience_Script | 路演脚本 |
| 13 | Engineering_Checklist | 工程实现检查清单 |
| 14 | Principle_Tests_Automation | 原则测试自动化（v2  runner 对齐） |
| 15 | Runtime_Multi_Model_Routing | 运行时多模型路由架构 v0.2（五层模型 + 路由维度 + 路由惯性 + Provider 失败回退 + 成本控制） |
| 16 | StateAwareRouter_Design | 状态感知路由器设计（输入输出契约 + 决策优先级 + 惯性释放 + 弱网保护） |
| 17 | ModelRouter_ProviderRegistry_Spec | ModelRouter + ProviderRegistry 规格（健康状态机 + cooldown + Mock/Real/Escalated 共存） |
| 18 | Routing_Events_and_Schemas | 路由事件与 Schema 规格（4 事件 + Zod 校验 + decisionId 因果链 + 去重） |
| 19 | Routing_Principle_Tests_Spec | 路由原则测试规格（Layer 1-4 + ContextBuilder + 断言工具） |
| 20 | Routing_Implementation_Checklist | 路由实现检查清单（Docs 15-19 约束压缩） |

### 分析与计划文档

| 文档 | 内容 |
|------|------|
| `Docs/GAP_ANALYSIS.md` | 设计约束 vs 实现的 Gap 分析 |
| `Docs/NEXT_PHASE_PLAN.md` | 阶段性开发计划（含已完成阶段） |
| `Docs/CODE_CHECKLIST.md` | 130+ 条代码级约束（**v0.12.0 约 92% PASS**，见文档 §13） |
| `Docs/PR_REVIEW_TEMPLATE.md` | PR 8-Question Review 模板 |
| `Docs/FINAL_AUDIT_REPORT.md` | 综合审查报告 |

### Stage Gate 审查

| 文档 | 内容 |
|------|------|
| `Docs/STAGE_GATE_TEMPLATE.md` | Stage Gate 审查模板 |
| `Docs/STAGE_GATE_A_REVIEW.md` | Phase Next-A 审查报告 |
| `Docs/STAGE_GATE_B_REVIEW.md` | Phase Next-B 审查报告 |
| `Docs/STAGE_GATE_C_REVIEW.md` | Phase Next-C 审查报告 |

### 工程纪律文档

| 文档 | 内容 |
|------|------|
| `CHANGELOG.md` | 架构/行为变更记录（v0.1.0 ~ v0.12.1） |
| `DECISION_LOG.md` | 关键技术决策（DEC-001 ~ DEC-042） |

---

## 技术栈

- Runtime：Node.js 22+ / TypeScript 5.8
- 通信：WebSocket（ws 8.x）
- 校验：Zod 3.x
- 开发：`tsx` 直接运行 TS
- 单元测试：**Vitest** 4.x
- 构建：`tsc`

---

## 当前定位

这是**高保真技术原型**（v0.12.1），不是生产系统。已实现：

- 协议、双工状态机、两阶段打断与**恢复提示**闭环
- 情绪、记忆（含**可选持久化**与**检索 mock**）、安全与可观测性工具链
- **原则测试 v2**（结构化场景 + Layer3 输出质量检查 + flaky 管理）
- **Mock / Real LLM 双模式**：Provider 注入架构，OpenAI-compatible Real LLM Provider
- **Runtime Multi-Model Routing**：ModelRouter + 三角色 Provider（primary / escalation / utility），按 riskLevel / turnType / personaDrift 等维度自动路由；路由惯性（§16）；escalation 流式失败在首 token 前回退 primary 并记录 `routing_fallback`（§18）
- **Vitest** 覆盖核心纯逻辑，与集成测试互补

### 已完成里程碑（摘要）

- **v0.1 ~ v0.2**：核心架构与状态机  
- **v0.3 ~ v0.5**：Phase Next-A/B/C 模块与路演 Beat  
- **v0.6**：P0 七模块接入编排器 + P1 协议与时序增强  
- **v0.7**：P2 全量回归、一镜到底、`check:all`、PR 模板、DM-05/07  
- **v0.8**：`14_Principle_Tests_Automation` 对齐（runner + 17 场景）  
- **v0.9**：路径 C — 记忆 JSONL/SQLite 骨架、向量 mock、Vitest、`versioning`、checklist 对齐项  
- **v0.10**：Real LLM Provider 注入 — 接口抽象、OpenAI-compatible Provider、mock/real 双模式切换
- **v0.11**：Runtime Multi-Model Routing — ModelRouter + 三角色 Provider + 路由可观测性 + DuplexOrchestrator 集成
- **v0.11.1**：对齐 `15_Runtime_Multi_Model_Routing.md` v0.2 — 路由惯性、escalation 失败回退、`routing_fallback` 事件
- **v0.12.0**：StateAwareRouter + ProviderRegistry + 路由事件系统 + Routing Principle Tests（Docs 16-20 对齐）
- **v0.12.1**：Routing 子系统审计修复 — 决策优先级链重排、degraded 网络阻断、接口签名对齐、ReasonCode/payload 命名对齐、Principle Scenarios P1-P6

### 建议下一步

1. 用真实 LLM + 多模型路由运行 Principle Tests，验证 B2/B3 等高风险场景实际触发 escalation 路由  
2. 接入真实 ASR / TTS（替换 Mock，保留接口与超时策略）  
3. 路由可观测仪表盘：escalation_rate / model_used 聚合统计  
4. LLM prompt 调优与人格一致性（闭合 SB-10/11、PP-08 等 MANUAL 项）  
5. Unity / 客户端集成（`contracts/`、`FiveLayerTimestamp.render_time` 回写）  
6. 可选：`SqlitePersistenceAdapter`、真实 Embedding 检索  

---

## 许可证
## License

本项目采用 MIT 许可证开源。详见 [LICENSE](LICENSE) 文件。

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
