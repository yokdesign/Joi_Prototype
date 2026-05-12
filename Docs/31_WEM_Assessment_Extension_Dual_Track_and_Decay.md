# Doc 31 — WEM Blueprint Deep Assessment: Dual-Track Async, Decay Coefficients, MoE Fusion
# Doc 31 — WEM 蓝图深度评估：双轨异步、衰减系数、MoE 融合

---

## 0. Document Status / 文档状态

| Field / 字段 | Value / 值 |
| --- | --- |
| Version | v0.1 |
| Status | Operational Report · Architecture Assessment Extension · Non-frozen |
| Date | 2026-05-12 |
| Author | Claude 4.7 Opus (Anthropic) |
| Predecessor | `Docs/30_WEM_Affective_Architecture_Assessment.md` §9 Open Question #5 opened this extension slot |
| Reference | `Docs/Manus_Reports/Walla 情感模型（WEM）在 HIMO Core Runtime 中的技术实现蓝图.md` §2–§4 + References |
| Scope | Sections 2, 3, 4 of the Manus WEM blueprint that Doc 30 did not cover in depth: dual-track async, decay coefficients, MoE gating, implementation challenges |
| Does NOT change | Docs 01–30, `src/types.ts`, runtime contract, Unity-facing contract, any frozen strategic/governance doc |
| Does NOT extend frozen scope | — |

这份文档承接 Doc 30。Doc 30 评估了 WEM 三层模型的顶层思想及其到 Joi 现有架构的映射；本文档深入评估 Manus 蓝图里 Doc 30 没有详细处理的三个部分：**双轨异步**（fast/slow track）、**衰减系数**（decay / homeostasis coefficient）、**MoE 门控融合**。结论仍然是**思想分层吸收 + 实施推迟**，不扩 frozen scope，不增加 Unity 契约字段。

Doc 31 extends Doc 30. Doc 30 assessed WEM's three-layer top-level thesis and mapped it to Joi's current architecture. This document goes deeper into three parts of the Manus blueprint that Doc 30 did not cover in depth: **dual-track async** (fast/slow track), **decay coefficients** (homeostasis), and **MoE gating fusion**. The conclusion remains **absorb thinking in layers, defer implementation**. No frozen scope extension, no new Unity contract fields.

---

## 1. Manus 蓝图 §2 双轨异步处理评估 / Evaluation of Blueprint §2 Dual-Track Async

### 1.1 Manus 原文主张 / Original Claim

Manus §2.1 提出：

- **Fast Track（皮层下通路）**：处理音频声学特征（音高、能量）和视觉特征，不等待 LLM 文本生成，通过轻量级模型持续更新底层 [V, A] 状态，实时驱动无意识微表情（眨眼变化、呼吸节奏调整）。
- **Slow Track（皮层通路）**：负责文本语义理解和回复生成。LLM 在生成回复时**读取** fast track 当前维持的 [V, A] 状态，保证文本与情绪底色一致。

### 1.2 与 Joi 现有架构的对比 / Comparison with Joi's Current Architecture

**这正是 Joi Phase 1 `freezeCoreDecisions` + `firstBiteLite` + `streamSpeak` 解耦流程的重新命名**，不是新发明。

| WEM 术语 | Joi Phase 1 术语 | 现状 |
|---|---|---|
| Fast Track | `firstBiteLite` + orchestrator 的 `presence_micro_action` / 占位短语 / avatar 的 `breathing` / `gaze_micro` | 已存在 |
| Slow Track | LLM `responsePayload` 生成 + TTS streaming | 已存在 |
| Fast Track → Slow Track 状态传递 | `userStateVector` + `emotionHypothesis` 写入 `freezeCoreDecisions`，LLM prompt 读取 | **部分存在**：已有 vector，但 prompt 读取维度存在 GAP-03（EmotionAuthority 对愤怒分类错误） |

**差异**：

- Manus 原文假设 fast track 是**持续流式**运行的（"持续更新 VA 状态"）。Joi 当前是**每 turn 计算一次** `userStateVector`，不是持续流。差异来源：Joi 原型目前是 text-driven 轮次，不是全程音频驱动。
- Manus 原文把 fast track 和微表情耦合得很紧（"实时驱动无意识微表情"）。Joi 的 avatar 在 Phase 1 是 stub，没有实时 audio → micro-expression 驱动路径。

### 1.3 评估结论 / Evaluation

**理念上对齐**，但 Manus 描述的精度比 Joi 当前阶段需要的更深。

- **接受作为叙事**：在 Doc 26 Responsive Presence 讨论 "Joi 如何在 LLM 还在想的时候保持在场" 时，可以沿用 fast/slow track 的区分，这是清晰的工程隐喻。
- **拒绝作为 Phase 2 P0 实施目标**：让 fast track **持续流式**更新 VA 需要：(a) 实时 ASR 流（Joi 现在是 turn-based Whisper 调用）、(b) 实时声学分析管线（没有）、(c) Unity 端实时 VA → micro-expression 映射（Unity 契约冻结，不能加字段）。这三个前置中没有一个在 Phase 2 P0 scope。
- **可以在 Phase 2 P1 scope 内做的有限动作**：GAP-03 修复（EmotionAuthority 接受 V/A 约束）本质上是在让 slow track **更正确地读取** fast track 已经写入的 vector。这个动作属于 Doc 30 §5.1 已经确认的方向，不需要重新决策。

### 1.4 具体推迟事项 / Specific Deferrals

- ❌ 不启动"持续 VA 流"工程
- ❌ 不引入新 WebSocket 事件类型用于 "VA tick"
- ❌ 不加实时音频特征提取管线（prosody extraction on audio stream）
- ❌ 不让 Unity 端消费"未经 cognitive fusion 的 raw VA"

---

## 2. 衰减系数 / Homeostasis Decay Coefficient

### 2.1 Manus 原文主张 / Original Claim

Manus §3 伪代码中出现 `self.update_homeostasis(self.current_va_state, raw_impulse)`，并在 §4 实施建议中把"衰减参数调优"列为核心挑战。原文含义：情感状态不是瞬时的，应当随时间衰减回基线，衰减系数决定 Joi 的"情绪惯性"。

### 2.2 Joi 现有状态 / Joi's Current State

Joi Phase 1 中情感状态字段（`userStateVector`、`emotionHypothesis`）**是 per-turn snapshot，没有跨 turn 的衰减模型**。每个 turn 由 LLM 重新评估，不从"上一个 turn 的情绪底色"做指数衰减。

这是一个**刻意选择**的简化，不是遗漏：

- Phase 1 目标是验证"单 turn 情感到行为"的 pipeline 是否工作
- 加跨 turn 衰减会引入新的 bug 面（衰减是不是漏了 reset？两个 session 之间是否串扰？）
- 记忆写入（Doc 23 记忆原型）是目前做跨 turn 状态承载的**唯一正式机制**

### 2.3 评估结论 / Evaluation

**衰减模型是认真的想法，但它和 Joi 已有的 memory 系统存在职责重叠**，需要先解决职责划分问题，再谈实施。

两个候选路线：

**路线 A（Manus 式）**：在 runtime 内维护一个带衰减的 VA 状态变量，跨 turn 持续。
- 优势：符合生理隐喻，"刚被吼完还没缓过来"可以自然表达
- 风险：与 memory 系统职责重叠；衰减系数是全局超参（对不同用户、不同场景都是同一个），调优困难
- 成本：需要新增 runtime state + 事件 + 可观测性

**路线 B（Joi 当前 + 记忆加强）**：继续 per-turn snapshot，但让 LLM prompt 显式读取"上 N turn 的 emotionHypothesis 历史"，由 LLM 自己决定是否把"刚发生过的激烈情绪"纳入本 turn 的 voice / prosody 选择。
- 优势：零新基础设施；职责清晰（LLM 做推理，不是 runtime 做状态机）；可以每次 PR 独立验证
- 风险：LLM 可能"忘记"上一个 turn 的情绪变化，除非 prompt 足够强硬
- 成本：prompt 工程 + 评测样本

**推荐路线 B**。原因：

1. Phase 1 的设计原则是"让 LLM 做推理，让 runtime 做契约"。加 VA 衰减变量会让 runtime 拥有不可观测的隐式状态。
2. 衰减系数是一个 **magic number**。Manus 原文没有给出经验值来源（"衰减参数调优"被列为"核心挑战"说明他们也没有）。
3. Joi 的 Doc 23 memory 原型已经承担了"跨 turn 承载情绪"的职责。增加第二个机制会让 Doc 23 和 runtime 谁有主导权变得不清楚。

### 2.4 具体不做 / Specific Non-Actions

- ❌ 不在 runtime 里加 `current_va_state` 跨 turn 变量
- ❌ 不引入衰减系数作为配置项
- ❌ 不扩 `userStateVector` schema 加 "decay_phase" 字段
- ❌ 不让 orchestrator 拥有 "情绪惯性状态机"

### 2.5 可以做 / Can Do (Phase 2 P1 or later)

- ✅ GAP-05（memory fixture harness）落地后，让 LLM prompt 读取"最近 3 turn 的 emotionHypothesis 简述"，观察它是否自动做"情绪惯性"推理
- ✅ 在 Doc 27 Round 3 之后，如果 "caring_signal 延续性" 评分仍然低，再讨论是否需要显式衰减状态

---

## 3. MoE 门控融合 / MoE Gating Fusion

### 3.1 Manus 原文主张 / Original Claim

Manus §2.2：引用 MiSTER-E 架构 [7]，在融合层采用 MoE。当用户语音特征（哭腔）与文本内容（"我没事"）冲突时，通过 gating 动态提高语音专家权重。

### 3.2 引用核验声明 / Citation Verification

**"MiSTER-E 架构 [7]" 未经 Joi 工程侧核实**。和 Doc 30 §2 对 "Brain Sciences 16(5), 512" 的处理一致：**在任何 Joi 正式文档或对外材料中引用前，必须先核验真实 DOI、作者、出版信息**。在本文档内标记为 `citation requires verification`。

### 3.3 评估 / Evaluation

MoE 的核心价值命题**很准确**：**语音与文本冲突是真实的临床场景**（"我没事"配哭腔），当前 Joi 若只看文本必然误判。但 MoE 作为**实施方案**对 Phase 2 P0 来说过度工程化。

轻量替代方案（按成本从低到高）：

| 方案 | 成本 | 效果 | 是否改契约 |
|---|---|---|---|
| LLM prompt 层加"冲突检测"指令 | 极低（prompt 一段） | 依赖 LLM 推理能力，可测 | 否 |
| 在 `userStateVector` 的 `confidence_score` 上做启发式衰减（语音能量高但 valence 为负时降信心） | 低（orchestrator 内） | 让 LLM 自己判断用哪边 | 否 |
| 训练轻量 MoE gating 网络 | 高（需要训练数据 + 部署路径） | 精度高 | 不扩 Unity 契约；但引入新 runtime 组件 |

### 3.4 评估结论 / Evaluation Summary

**MoE 在 Phase 2 P0 scope 外**。可接受作为 Phase 3 的候选架构，但**不在本 PR 周期内实施任何训练或部署动作**。

短期行动：在 GAP-03 修复 PR 里顺便加"文本/声学冲突"的 heuristic 逻辑（无训练），作为 Phase 2 P1 工作项。这不是 MoE，只是 heuristic，但它覆盖 MoE 原文要解决的临床场景的 80%。

### 3.5 具体不做 / Specific Non-Actions

- ❌ 不引入 MoE gating 网络
- ❌ 不新增 "expert weights" schema 字段
- ❌ 不扩 `freezeCoreDecisions` 加 gating state
- ❌ 不在 Unity 契约中加 "voice/text conflict flag"

---

## 4. Manus §4 实施建议与挑战 / Blueprint §4 Implementation Suggestions & Challenges

Manus §4 列出的实施挑战（原文大意，按 Manus 叙述顺序）：

1. **衰减参数调优** — 见本文档 §2，推迟
2. **多模态对齐（音频、视频、文本时序）** — 需要实时视频流，Phase 1 无此路径，推迟
3. **硬件延迟预算** — Unity 端契约冻结，任何新 runtime 组件都要满足现有延迟预算，不是新问题
4. **Persona 子网络训练数据** — 训练路径 Phase 3 才讨论
5. **VAD 标注的主观性** — Doc 30 §6.1 已论证推迟 VAD 训练

**评估结论**：这些挑战都是**真实的**，但没有一个是 Phase 2 P0 可以独立解决的。它们属于 Phase 3 Persona Subnetwork 训练方向，应作为 Phase 3 kickoff 文档的输入，不应在当前 PR 周期做任何前置动作。

---

## 5. 与 Doc 30 §5 GAP 重新诠释的衔接 / Linkage to Doc 30 §5 GAP Reinterpretation

Doc 30 §5 把 WEM 三层模型用来重新诠释 GAP-03 / GAP-05 / GAP-07。本文档不改动这些诠释，但补充说明：

- **GAP-03（EmotionAuthority 加 V/A 约束）**：本文档 §1.2 确认这个动作本质上是**让 slow track 更正确地读取 fast track 已写入的 vector**，属于双轨异步架构的正确方向，**仍推荐执行**。
- **GAP-05（memory fixture）**：本文档 §2.5 进一步指出这个 fixture harness 可以**直接用来验证"不加显式衰减、只靠 LLM 读历史"**的路线 B 是否足够。GAP-05 的价值因此从"解锁 Scenario 3.3"升级为"验证衰减系数必要性的实验工具"。
- **GAP-07（Chinese TTS vendor）**：本文档 §3.3 提到的"LLM 冲突检测 prompt" 与 GAP-07 正交，不影响 vendor 选型路径。

---

## 6. 最终结论 / Final Conclusion

**三项额外评估结果**：

1. **双轨异步（§2）**：概念正确，Joi 已具备 Phase 1 对应物。不实施"持续 VA 流"。仅保留 GAP-03 作为该方向的最小增量。
2. **衰减系数（§3）**：避免引入 runtime 隐式状态。采用路线 B（LLM prompt 读历史），与 Doc 23 memory 系统职责一致。
3. **MoE 融合（§3）**：Phase 2 P0 scope 外。用 heuristic 方案覆盖 80% 临床场景，完整 MoE 推迟到 Phase 3。

**对 Phase 2 P0 计划的影响**：

- ❌ 不改变 Doc 30 §8 的 Phase 2 P0 顺序（TTS vendor shootout → GAP-05 → GAP-03）
- ❌ 不触发新的 Unity 契约讨论
- ❌ 不引入训练路径
- ✅ 在 GAP-03 修复 PR 里**顺便**加"文本/声学冲突"的 heuristic（小改动，在 orchestrator 内）
- ✅ 在 GAP-05 fixture 落地后**顺便**验证"LLM 读历史"是否足够替代显式衰减

**最终判断**：Manus 蓝图 §2–§4 的思想价值 **大于** 其实施建议的可执行性。思想分层吸收进 Doc 26 / Doc 28 叙事；实施建议除了两个"顺便"动作外全部推迟。

---

## 7. 开放问题 / Open Questions

1. **"LLM 读历史" 是否足够替代显式衰减**：需要 GAP-05 fixture 落地后用 Doc 27 Scenario 3.3 + 新增 Scenario 3.6（"前一轮激烈情绪对本轮 voice 的影响"）做实证对比。本 PR 内不实施。
2. **MoE heuristic 的具体判定规则**：语音能量 → valence 冲突检测的阈值还没定。GAP-03 PR 时再讨论，不在本 PR 内预设。
3. **Phase 3 Persona Subnetwork kickoff 的前置条件**：Manus §4 列出的多个挑战（衰减调优、多模态对齐、硬件延迟、训练数据）哪些是硬前置？哪些可以并行？属于 Phase 3 kickoff 的范畴，不在本 PR 内预设。
4. **"MiSTER-E 架构 [7]" 的真实性**：与 Doc 30 §2 的 Brain Sciences 引用一样，**未经核验**。任何对外材料引用前必须查真实 DOI / 作者 / 出版信息。
5. **Manus 原文 §3 伪代码的可运行性**：伪代码中的 `AffectiveProcessingEngine`、`CognitiveFeelingFusion`、`MultimodalEmotionRenderer` 都是抽象类名，Manus 未提供实现。本评估不试图实现它们，不在本 PR 范畴。

---

## 8. 变更记录 / Change Log

| Date | Version | Change |
|------|---------|--------|
| 2026-05-12 | v0.1 | Initial authoring. Extends Doc 30 by deep-evaluating Manus blueprint §2 (dual-track async), §3 (decay coefficient), §4 (implementation challenges). Net new actions added to Phase 2 P0: two "side-effect" additions tied to already-planned GAP-03 and GAP-05 PRs. No frozen scope extension. All citations to Manus references marked `citation requires verification`. |

---

*End of document.*
