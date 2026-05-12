# Doc 30 — WEM Affective Architecture Assessment
# Doc 30 — WEM 情感架构评估

---

## 0. Document Status / 文档状态

| Field / 字段 | Value / 值 |
| --- | --- |
| Version | v0.1 |
| Status | Operational / Architecture Assessment / Non-frozen / External Reference Review |
| Date | 2026-05-12 |
| Scope | Internal review of Manus AI's "Walla 情感模型（WEM）在 HIMO Core Runtime 中的技术实现蓝图" (dated 2026-05-12) and its applicability to Joi's current Phase 2 P0 architecture. |
| Source reviewed | `Docs/Manus_Reports/Walla 情感模型（WEM）在 HIMO Core Runtime 中的技术实现蓝图.md` |
| References | `Docs/26_Responsive_Presence_and_PPR_Metrics.md`, `Docs/27_Phase2_P0_Baseline_Measurement_Report.md`, `Docs/28_Phase2_P0_Runtime_Gaps.md`, `Docs/29_Opus_4_7_Engineering_Worklog_20260511.md` |
| Does not belong to | `required_reading`, `core_docs`, frozen strategic/governance docs |
| Does not extend | frozen scope, runtime contract, Unity-facing contract, `src/types.ts` |
| Does not modify | Docs 01–29, runtime `src/`, `tests/` |
| Author | Joi engineering (internal review of external proposal) |

本文档是对 Manus 提交的 WEM 技术蓝图的**内部评估**，不是对该蓝图的接纳或冻结。它的目的是判断 WEM 的哪些思想值得吸收进入 Joi 现有的 Phase 2 架构，哪些需要搁置、哪些需要验证后再议。

---

## 1. WEM 核心思想 / Core Thesis of WEM

### 1.1 三层分离 / Three-layer separation

Manus 蓝图的核心是一个从神经科学借用的三层架构：

1. **Affective Processing（情感加工）** — 皮层下的快速、非意识的效价-唤醒度评估。产出底层 `[Valence, Arousal]` 向量。
2. **Feeling（感受）** — 皮层对底层信号的主观解释。融合记忆、语境、人格。产出结构化心理状态对象。
3. **Emotion（情绪表达）** — 外显的多模态行为输出。韵律、微表情、体态。

### 1.2 为什么这个思路对 Joi 有价值 / Why this matters for Joi

Joi 当前的 Phase 1 / Phase 2 P0 架构在概念上**已经接近**这个三层分离，但没有显式命名。具体而言：

- 我们已经有快路径（VAD / 静默 / prosody 线索），但它们被隐式地聚合到文本处理结果里，而不是作为独立的 low-level 信号向量
- 我们已经有感受层（`EmotionAuthority` + Memory + PPR 评分），但它们对"底层冲动"的输入**几乎只有文本**
- 我们已经有表达层（TTS prosody + Unity avatar intent + debug panel artifacts），但它们只受到上层"情绪标签"的单向驱动

WEM 的贡献不是提出新组件，而是提出一个**更清晰的层间边界约定**：

> 不要把用户输入直接映射成情绪标签。应该先形成低维的底层状态（V/A），再由带语境的融合层解释成"感受"，再由表达层输出到多模态通道。

对 Joi 来说，这个约定可以**防止** Doc 28 GAP-03 那种错误——`EmotionAuthority` 在用户说 "他就该倒霉，我希望他彻底完蛋" 时把 surface 判为 `neutral`——因为在 WEM 的框架下，这种句子首先会在 Affective Processing 层产生明显的"高唤醒 + 负效价" V/A 信号，融合层必须**以这个底层信号为前置约束**做解释，而不能在不看 V/A 的情况下自由输出 `neutral`。

---

## 2. Citation Verification Note / 引用核验声明

Manus 蓝图引用了 "Brain Sciences 16(5), 512" 作为 WEM 三层模型的原始出处（以及若干其他带方括号编号的引用，如 `[2]` VAD 空间、`[3]` 轻量级神经网络编码、`[4]` 分离式人格子网络、`[5]` 多模态输出）。

**这些引用在本文档中必须标记为 `citation requires verification`，不得原样引用进任何 Joi 正式文档或对外文案。**

具体原因：

- *Brain Sciences* 是 MDPI 旗下期刊。Manus 给出的 "16(5), 512" 卷期号与实际出版节奏是否一致、论文题名与作者是否存在、论文观点与 Manus 概述是否一致，均**未经 Joi 工程侧核实**
- Manus 报告是 LLM 撰写的技术蓝图，其"引用风格"和真实文献无法自动对等
- Joi 的策略、架构、产品文案若引用了未经核验的学术来源，将造成**不可接受的声誉风险**

**操作规范**：

1. 本 Doc 30 中凡涉及 WEM 三层、VAD 编码器、分离式人格子网络等 Manus 描述的主张，均**视作未经核验的外部提案**，以"Manus proposes ..."或"the Manus blueprint asserts ..."的形式转述，而不是当作既有学术事实
2. 若 Joi 在任何正式对外文档或 pitch 材料中需要引用 WEM 的神经科学根据，应先由具备文献核验能力的成员（或专门的核验 session）查到**真实 DOI、题名、作者、出版年份**，替换 Manus 给出的 "Brain Sciences 16(5), 512"
3. 在完成核验之前，Joi 内部仍可使用 WEM 的三层**架构直觉**，但不应以引用学术文献的方式声称这是既定科学事实

---

## 3. Mapping WEM onto Joi's Current Architecture / 三层模型到 Joi 现有架构的映射

本节把 WEM 的三层分别落到 Joi 当前代码库里已存在或即将存在的模块上。**这不是设计新模块，而是给现有模块重新命名边界**。

### 3.1 Affective Processing → Fast Path

| WEM 层 | Joi 当前对应物 | 代码位置 |
| --- | --- | --- |
| Affective Processing | VAD 信号、speech_energy、silence 持续、prosody 线索、proximity 信号、用户 barge-in 信号 | `DuplexOrchestrator` 的 fast-path 触发逻辑；`UserTurnState.speech_energy`（contract 内字段） |

**现状**：这些底层信号**已经存在**并且被 orchestrator 用来触发 presence micro-action、backchannel、pause-fill 等快响应。**缺的**是把它们**聚合成一个显式的 [V, A] 向量**再交给感受层，而不是各自独立触发行为。

**短期可做**：在不修改 `src/types.ts` 的前提下，在 `localStateExtractor` 的内部聚合一个临时 `lowLevelAffectiveSignal = { valence, arousal }` 对象，作为给 `EmotionAuthority` 的**输入提示**，不作为对外契约字段。这能让 GAP-03 在不扩展 frozen scope 的前提下获得结构性改进。

### 3.2 Feeling → EmotionAuthority + Memory + PPR Interpretation

| WEM 层 | Joi 当前对应物 | 代码位置 |
| --- | --- | --- |
| Feeling | `EmotionAuthority` 的 `emotional_hypothesis`（`surface_emotion`, `latent_emotion`, `emotional_trend`）、Memory 提取层、PPR 解释（understanding / validation / caring） | `src/emotion/emotionAuthority.ts`；`src/orchestrator/localStateExtractor.ts`；Doc 26 §5 |

**现状**：这一层在 Joi 里已经是最成熟的部分。`EmotionAuthority` 已经在做"融合层"的工作——结合 memory 和当前 turn 的语境，推断出 surface/latent 情绪假设。

**WEM 贡献的边界规范**：Feeling 层的输入**不应只有文本**，而应同时接收 Affective Processing 层的 [V, A] 信号作为约束。如果 V/A 显示高唤醒 + 负效价，Feeling 层就不能输出 `neutral`——这是 GAP-03 的**结构性解法**。

**注意**：Doc 26 的 PPR 三维度（understanding / validation / caring）是**用户感受到的结果**，不是 Joi 内部的 Feeling 状态。WEM 的 Feeling 层是"Joi 内部怎么想"，PPR 是"用户感觉到了什么"——**两者不同，不能互相替代**。

### 3.3 Emotion → TTS Prosody + Unity Avatar + Debug Panel

| WEM 层 | Joi 当前对应物 | 代码位置 |
| --- | --- | --- |
| Emotion（外显） | TTS prosody（instructions 字段、voice、pacing）、Unity gaze / breathing / micro-expression（avatarIntent）、debug panel audio widget（Doc 29 Debug Panel 工作） | `src/providers/openRouterTtsProbeProvider.ts`（GAP-01 已实现）；`AvatarIntent` contract；`public/debug.html` 新 audio widget |

**现状**：这一层是 **GAP-07 暴露出瓶颈的地方**。GAP-01 已经在代码层面完成 instructions 字段的传递，但五路 TTS 诊断确认了 `gpt-4o-mini-tts` 对中文情感 prosody 的响应能力不足——**不是我们的映射有错，是供应商的外显表达通道本身有限**。

**WEM 对这一发现的解释价值**：在 WEM 的三层框架下，**Emotion 层的供应商能力就是一个独立的瓶颈**，不能通过在 Feeling 层加工更多语境或在 Affective Processing 层加工更多信号来弥补。这为 Doc 28 GAP-07"TTS 供应商选型"提供了**架构论证**，而不是仅仅把它当成一个产品质量问题。

---

## 4. Relationship to Doc 26 (Responsive Presence / PPR) / 与 Doc 26 的关系

WEM 与 PPR **不是互相替代的，而是互相补充的**。

| 维度 | WEM | PPR |
| --- | --- | --- |
| 关注对象 | Joi 内部如何**形成**情绪状态 | 用户是否**感受到**被理解、被认可、被关心 |
| 描述层面 | 系统状态建模 | 产品体验指标 |
| 时间尺度 | 毫秒到秒（快慢路径） | 整个 turn 甚至整个 session |
| 评估方式 | 内部契约字段、log、debug panel | 外部评分员打分（understanding / validation / caring）|

**Responsive Presence（Doc 26）是产品层目标**——它说明"Joi 的在场感需要结合对用户情绪的响应"，这是 Joi 要交付给用户的外显结果。

**PPR（Doc 26）是产品心理机制**——它说明"为什么用户会觉得在场"，即被理解、被认可、被关心这三个机制。

**WEM 是候选的底层状态建模方法**——它提供了**一种可能的系统内部实现路径**，把"如何形成被理解的回应"拆成三层。

因此：

- **WEM 可以成为 PPR 的底层状态建模方法之一**，但不能替代 PPR 作为产品评分标准
- **WEM 本身不改变 Doc 26 的 Responsive Presence 定义**
- **PPR 评分（understanding / validation / caring）仍然是 Phase 2 P0 的验收标准**，不因引入 WEM 而改变

如果我们采纳 WEM 的三层分离思想，PPR 仍然是**评估它是否真的有效的尺子**。换句话说：WEM 是假设（hypothesis），PPR 是判据（criterion）。

---

## 5. Relationship to Doc 28 (Runtime Gap Register) / 与 Doc 28 的关系

Doc 28 记录的 7 个 runtime gap 中，有 3 个在 WEM 框架下可以**重新诠释**——这种重新诠释**不改变优先级**，但改变**修复方向的架构合理性**。

### 5.1 GAP-03 (EmotionAuthority 把 anger 判为 neutral)

**WEM 视角**：Feeling 层独立输出 `neutral` 而不看底层 V/A 信号，这是**层间输入约束缺失**。修复方向不是改规则表，而是**让 Feeling 层接收 Affective Processing 层的约束**。高唤醒 + 负效价的底层信号下，Feeling 层必须选择一个兼容的 surface_emotion（例如 `anger` / `concern` / `contact_seeking`），不能 silently fallback 到 `neutral`。

**实施建议**：在 `localStateExtractor` 内部加一个"底层约束检查"——不改 `src/types.ts`、不改契约字段，只在提取过程内部用聚合的 V/A 提示 LLM 或规则引擎，防止回退到 neutral。

### 5.2 GAP-07 (gpt-4o-mini-tts 对中文情感扁平)

**WEM 视角**：这是一个**纯 Emotion 层（外显表达）**问题，与 Affective Processing 和 Feeling 层无关。我们在 Feeling 层已经正确识别出情绪、在 Emotion 层正确调用了 instructions 字段，**但外显通道的供应商能力不够**。

**实施建议**：GAP-07 的修复路径（中文情感 TTS 供应商 shootout）**不需要等 WEM 架构落地**。它是 Emotion 层的**硬件升级**，独立于内部建模。这一点 WEM 框架为 GAP-07 提供了干净的论证——**不是文本问题，是外显能力问题**。

### 5.3 GAP-05 (memory fixture harness)

**WEM 视角**：Feeling 层的核心输入之一是 **memory context**。没有 memory fixture，我们就无法测试 Feeling 层在"用户三个月前提过前任"这类长程记忆场景下的解释能力。GAP-05 修复后，WEM 的 Feeling 层才具备**完整的输入集**。

**实施建议**：保持 Doc 28 §3 的优先顺序。GAP-05 仍然排在 GAP-07 之后、GAP-03 之后——但一旦做，它是 WEM Feeling 层能否被验证的前置条件。

### 5.4 其他 GAP

- **GAP-01（TTS instructions 字段）**：已经在 Emotion 层实施完成（commit `ca5ce4d`）
- **GAP-02（streamSpeak 每 chunk 重调）**：涉及 frozen path，WEM 视角下属于 Emotion 层的调度问题，需 frozen-path 授权后再议
- **GAP-04（debug panel audio 播放）**：工具链改善，已在 Doc 29 中完成
- **GAP-06（stage direction 泄漏）**：属于 Emotion 层输入清洗问题，已随 GAP-01 一起完成

---

## 6. What NOT to Do Immediately / 当前不应立刻实施的内容

Manus 蓝图里包含多个**技术上具吸引力但当前不应触碰**的建议。列出并说明原因：

### 6.1 不要现在训练 VAD encoder

- **不做原因**：VAD 空间编码器是 WEM Affective Processing 层的建模选项，但训练一个自己的轻量级神经网络需要：多模态标注数据、训练管线、验证集、部署基础设施——**这四个前置条件 Joi 目前都不具备**
- **替代做法**：在可预见的未来，Joi 的 Affective Processing 层用**规则聚合 + 阈值判断**就足够。等 Phase 2 P0 验收通过、产品形态稳定、Phase 3 规划启动再考虑

### 6.2 不要现在做 MoE（专家混合）

- **不做原因**：Manus 蓝图提到分离式人格子网络（Disentangled Personality Subnetworks），这是 MoE 的一种。Joi 现在的人格已经由 system prompt + 冻结契约定义，**人格不是一个需要用 MoE 架构解决的问题**
- **替代做法**：维持当前单一人格路径。若未来需要多人格切换，先考虑更简单的 prompt 分支

### 6.3 不要现在改 Unity animation contract

- **不做原因**：Unity-facing contract 是 frozen 的。WEM Emotion 层涉及的微表情、体态、呼吸节奏等，当前都**已经通过 avatarIntent 字段传达**。引入新字段意味着扩展 frozen scope
- **替代做法**：若未来需要更精细的表达控制，先用现有 avatarIntent 的 gaze / expression / gesture / mode / notes 组合表达，不扩契约

### 6.4 不要现在引入新的多模态数据训练管线

- **不做原因**：Manus 蓝图暗示需要多模态感知数据训练。这涉及数据采集、标注、合规、训练基础设施，**超出 Phase 2 P0 范围数个量级**
- **替代做法**：Phase 2 P0 仍然用现有的 `gpt-4o-mini-tts` 或 shootout 选出的供应商 + Unity avatar 的规则驱动动画作为 Emotion 层

### 6.5 不要把 WEM 变成新的 frozen architecture doc

- **不做原因**：WEM 是一个**候选架构叙事**，不是已经验证的设计。把它冻结等于承诺了我们还没验证过的约束
- **替代做法**：Doc 30 保持为 Operational / Assessment 级别。WEM 的吸收应通过 Doc 28 GAP 票逐个落地，每个 gap 修复后再回 Doc 30 追加变更记录

---

## 7. Phased Roadmap / 分阶段路线图

### Phase 2 P0（当前阶段，已明确）

**继续做**：

1. **GAP-07 Chinese TTS vendor shootout**——这是 Emotion 层的瓶颈修复，WEM 框架为它提供结构论证
2. **GAP-05 memory fixture harness**——为 Feeling 层验证提供输入集
3. **GAP-03 EmotionAuthority misclassification fix**——在 `localStateExtractor` 内部引入 V/A 约束（不扩契约）

**WEM 在此阶段的作用**：仅作为**架构叙事和验收论证**使用。不落入 src/。不扩 frozen scope。

### Phase 2 P1（下一阶段，尚未规划）

**可以考虑的 WEM 方向**：

1. 把 Affective Processing 的聚合信号**显式命名**为 Joi 内部结构（仍不进 types.ts，仍不进 Unity contract）
2. 让 `EmotionAuthority` 的 emotional_hypothesis 内部依赖这个聚合信号，而不是直接从文本推断
3. 基于 Doc 26 PPR 三维度**评估 WEM 变化是否真的改进了产品体验**

**验证闭环**：每一次 WEM 方向的修改都必须在 Doc 27 体系下被 PPR 重新评分，才算"有效"。

### Phase 3+（远期，仅列可能性）

**候选但不承诺**：

- VAD encoder 轻量训练（前置条件：数据、管线、合规齐备）
- 多模态感知输入（前置条件：硬件、Unity 端采集能力、隐私策略）
- 人格子网络（前置条件：确实出现了单人格路径无法满足的产品需求）

**注意**：这些项当前既不在路线图里，也不在承诺里。WEM 提出它们，不等于 Joi 要做它们。

---

## 8. Decision / 结论

**接受（作为架构叙事）**：

- WEM 的三层分离（Affective Processing / Feeling / Emotion）作为**内部思考工具**被接受
- 三层与 Joi 现有模块的映射（§3）作为**架构理解**被接受
- WEM 对 Doc 28 GAP-03 / GAP-07 / GAP-05 的重新诠释（§5）作为**修复路径论证**被接受

**不接受（作为实施动作）**：

- 不接受 WEM 蓝图里的"彻底重构情感调度系统"提法
- 不接受训练 VAD encoder、做 MoE、改 Unity contract、引入多模态训练管线
- 不接受把 WEM 变成 frozen architecture doc

**待验证**：

- WEM 引用的 `Brain Sciences 16(5), 512` 及其他学术引用的真实性
- WEM 三层分离是否真的能提升 Doc 26 PPR 三维度分数——这需要 Phase 2 P1 验证闭环

---

## 9. Open Questions / 开放问题

1. **V/A 聚合算法的设计**：Affective Processing 层的底层信号如何聚合成 [V, A] 向量？规则？加权？还是需要一个小模型？在 GAP-03 实施阶段再具体化
2. **Feeling 层对 V/A 约束的强度**：是硬约束（V/A 强负就禁止 neutral）还是软约束（V/A 强负降低 neutral 概率）？初期先用硬约束试
3. **Emotion 层供应商**：GAP-07 shootout 的候选供应商尚未最终敲定。Doc 29 §10 已列 MiniMax / Fish / Volcano / ElevenLabs 作为候选，但仍需 API key
4. **PPR 闭环**：每次 WEM 方向的修改是否值得单独跑一轮 Doc 27 测量？成本与信号密度需要评估
5. **Manus 报告的其他主张**：Manus 蓝图 §2 双轨异步、§3 衰减系数、§4 内稳态偏移等内容本文档未详细评估。如需进一步吸收，另开 Doc 30 延伸篇

---

## 10. Change Log / 变更记录

| Date | Version | Change |
| --- | --- | --- |
| 2026-05-12 | v0.1 | Initial assessment. Accepted WEM's three-layer separation as internal architectural narrative. Mapped WEM onto existing Joi modules (§3). Clarified relationship to Doc 26 PPR (§4) and Doc 28 runtime gaps (§5). Listed explicit non-actions (§6). Defined phased roadmap (§7). Flagged citation to `Brain Sciences 16(5), 512` as requires-verification (§2). |
