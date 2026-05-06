# Joi 项目版本状态与文档索引

> 本文档记录 Joi 项目各子系统的当前版本状态、关键决策与文档索引。
> 最后更新：2026-04-20

---

## 一、Phase 1 总体状态

| 项目 | 状态 |
|------|------|
| **Phase 1 整体结论** | ✅ **FREEZE CANDIDATE — APPROVED WITH BOUNDED LIMITATIONS** |
| **版本号** | v0.14.4 |
| **冻结日期** | 2026-04-08 |
| **源文件数** | 77 个 |
| **源代码行数** | ~14,050 行 |
| **测试文件数** | 27 个 |
| **测试用例数** | 468 个 |
| **测试/源码比** | 33.7% |
| **TypeScript 编译** | ✅ 零错误 |
| **CODE_CHECKLIST 通过率** | 93.5%（116/124） |
| **HARD FAIL 阻断项** | 0（全部清零） |

---

## 二、各子系统审计状态（v0.14.4）

| 子系统 | 审计版本路径 | HARD FAIL | MAJOR | MINOR | 状态 |
|--------|------------|-----------|-------|-------|------|
| Routing | v0.12.0 → v0.13.0 | 3 | 3 | 2 | ✅ 全部完成 |
| Safety Boundary | v0.13.0 → v0.13.1 | 2 | 2 | 2 | ✅ 全部完成 |
| Memory | v0.13.1 → v0.13.2 | 2 | 2 | 2 | ✅ 全部完成 |
| Emotion Authority | v0.13.2 → v0.13.3 | 2 | 2 | 2 | ✅ 全部完成 |
| Duplex Orchestrator | v0.13.3 → v0.14.0 | 3 | 3 | 2 | ✅ 全部完成 |
| State Machine Runtime | v0.14.0 → v0.14.1 | 1 | 2 | 1 | ✅ 全部完成 |
| Timing & Sync Clock | v0.14.1 → v0.14.2 | 2 | 2 | 2 | ✅ 全部完成 |
| Avatar & Presentation | v0.14.2 → v0.14.3 | 2 | 2 | 2 | ✅ 全部完成 |
| Infra & Observability | v0.14.3 → v0.14.4 | 2 | 2 | 2 | ✅ 全部完成 |
| **合计** | | **19** | **20** | **17** | **56/56** |

---

## 三、路由系统文档版本索引（Doc 15-22）

| 文档编号 | 文档名称 | 当前版本 | 本地路径 |
|----------|----------|----------|----------|
| Doc 15 | Runtime Multi-Model Routing | — | `/home/ubuntu/upload/15_Runtime_Multi_Model_Routing.md` |
| Doc 16 | StateAwareRouter Design | v0.1 | `/home/ubuntu/upload/16_StateAwareRouter_Design_v0.1.md` |
| Doc 17 | ModelRouter + ProviderRegistry Spec | **v0.3（最新）** | `/home/ubuntu/upload/17_ModelRouter_ProviderRegistry_Spec.md` |
| Doc 18 | Routing Events and Schemas | **v0.3（最新）** | `/home/ubuntu/upload/18_Routing_Events_and_Schemas.md` |
| Doc 19 | Routing Principle Tests Spec | **v0.3（最新）** | `/home/ubuntu/upload/19_Routing_Principle_Tests_Spec.md` |
| Doc 20 | Routing Implementation Checklist | **v0.3（最新）** | `/home/ubuntu/upload/20_Routing_Implementation_Checklist.md` |
| Doc 21 | Whisper Mode Proximity-Triggered Demo Experiment | **v0.2（新增）** | `/home/ubuntu/upload/21_Whisper_Mode_Proximity_Triggered_Demo_Experiment.md` |
| Doc 22 | Freeze-Compatible Demo Experiment Checklist | **v0.1（新增）** | `/home/ubuntu/upload/22_Freeze_Compatible_Demo_Experiment_Checklist.md` |

---

## 四、Phase 1 已知限制（Bounded Limitations）

以下限制在 Phase 1 架构边界内，不影响功能完整性与可演示性，Phase 2 解决：

| 限制项 | 原因 | Phase 2 方案 |
|--------|------|-------------|
| `lipSync` 是字符级 stub | 无真实 Avatar 渲染器 | TTS phoneme 时序 + media clock 对齐 |
| `FiveLayerTimestamp` 未全量挂载 | `clock_ms` 已覆盖前 2 层 | 客户端回写 `render_time_ms` |
| `NetworkProbe` 丢包率是启发式估算 | 无 WebRTC stats | WebRTC `getStats()` API |
| 客户端时钟偏移估计未实现 | 无真实客户端 | NTP-like 握手协议 |
| 字幕系统未实现 | Phase 1 无字幕需求 | TTS media time 绑定 |
| LLM/TTS/ASR 均为 Mock | Phase 1 原型验证 | 真实 provider 接入 |

---

## 五、CODE_CHECKLIST 未通过项（6项，均为 MANUAL 验证）

以下 6 项均为需要真实 LLM 输出或用户测试的手动验证项，不在代码审计范围内：

- **SB-10**：边界表达人格一致性（需真实 LLM 输出验证）
- **SB-11**：安全降级不让用户感到被审判（需用户测试）
- **PL-04**：表现层不反向定义 Agent Core 逻辑（架构审查）
- **PP-03**：在场感优先（产品哲学验证）
- **PP-05**：非工具性存在（产品哲学验证）
- **PP-08**：不讨好不羞辱（需真实对话验证）

---

## 六、冻结后变更约束（v0.14.4 起）

**允许的变更类型：**
- Bug fix（需测试覆盖）
- Test addition（不修改源码）
- Documentation（不修改源码）
- Configuration（不修改逻辑）

**明确禁止：**
- 新增功能
- 重构现有模块
- 修改类型定义
- 修改状态机转换规则

---

## 七、Phase 2 优先级（来自 v0.14.4 报告）

### P0（阻断 Pilot 发布）
1. 真实 LLM provider 接入（替换 MockLLMProvider）
2. 真实 TTS provider 接入（替换 MockTTSProvider）
3. 真实 ASR provider 接入（替换 MockASRProvider）
4. MANUAL 验证项通过（SB-10/11, PP-03/05/08）

### P1（Pilot 质量提升）
5. `FiveLayerTimestamp` 全量挂载
6. `lipSync` phoneme 级时序对齐
7. 客户端时钟偏移估计
8. WebRTC stats 替换 `NetworkProbe` 启发式

### P2（长期演进）
9. 字幕系统
10. 多设备同步
11. 离线降级行为
12. Avatar 动画状态机

---

## 八、耳语模式（Whisper Mode）最新状态

Doc 21（v0.2）正式将耳语模式接入本地多模态架构，关键定义：

- **定性**：桥段化能力（Demo Beat），而非常驻人格状态
- **触发**：消费 `presenceContext`（受控摘要），不直接读取摄像头流
- **候选结构**：`WhisperTriggerCandidate`（含 `proximityState`、`gazeOnJoi`、`leanIn` 等字段）
- **状态机接入**：作为 modifier 挂载在 `speaking`/`silent_presence`/`attentive`/`soothing` 状态下，**不新增主状态**
- **抑制条件**：`riskLevel >= 2` 或 `riskMode in ("bound", "step_back")` 时强制抑制
- **实现入口**：通过 `VoiceModeController`（`voiceMode: "normal" | "whisper"`）落地

Doc 22（v0.1）定义了冻结兼容实验层规范，耳语模式在 Freeze Candidate 阶段只允许以以下形式存在：
- Config flag（`ENABLE_PROXIMITY_WHISPER_DEMO=true`）
- Presentation modifier（通过 `VoiceModeController`）
- Demo Overlay（通过 `DemoBeatHint`）

---

## 十、Doc 25 战略决策（2026-05-03 同步）

| 决策项 | 结论 |
|--------|------|
| 新加坡主体 | 现阶段不优先设立 |
| 工程基础设施 | 继续使用 JP VPS + GitHub（工程事实源，非法律意义的境外来源证明） |
| 全球化路径 | 保留未来合规全球化可选路径，MVP 完成后再推进 |
| 真实用户数据 | 不得进入代码仓库，不得混入 Core Runtime |
| Core Runtime 与 China MVP 边界 | 严格区分，China MVP 不得污染 Core Runtime |
| 下一步工程任务 | Phase 2 P0 Real Provider Integration（LLM / TTS / ASR）|

---

## 九、路由系统关键架构决策（v0.3 定稿）

| 决策项 | 结论 |
|--------|------|
| Router 职责边界 | 只输出 `RoutingDecision`，不组装 Prompt、不写 Memory、不驱动 Avatar |
| Mock 地位 | 一等公民，是 CI 和原则测试的确定性基线 |
| `reasonCodes` | 必须来自集中定义，不允许自由字符串，顺序必须稳定 |
| `networkHealth` | 必须真正进入路由决策链，不能只是字段占位 |
| `memory_summary/handoff` | 拥有绝对最高优先级，即使高风险也不升级到昂贵 dialogue provider |
| Provider health 治理 | 渐进退化（healthy → degraded → down），down 后有 cooldown 窗口 |
| 决策原子性 | 同一 `turnId` 至多一条最终 `routing.decision.made` |
| `rewriteBoundary` | Phase 1 不作为主链路必需项 |
