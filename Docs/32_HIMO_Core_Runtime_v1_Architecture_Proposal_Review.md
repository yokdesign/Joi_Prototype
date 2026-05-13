# Doc 32 — HIMO Core Runtime v1 Architecture Proposal Review
# Doc 32 — HIMO Core Runtime v1 架构提案评审

---

## 0. Document Status / 文档状态

| Field / 字段 | Value / 值 |
| --- | --- |
| Version | v0.1 |
| Status | Operational · Architecture Proposal Review · Non-frozen · External Proposal Review |
| Date | 2026-05-13 |
| Scope | Internal review of Manus AI's document titled "HIMO Core Runtime v1.0 系统架构设计与技术规范文档" (dated 2026-05-12). This review evaluates whether the Manus proposal can be treated as an accepted v1.0 specification for Joi/HIMO runtime or must be reclassified. |
| Source reviewed | `Docs/Manus_Reports/HIMO_Core_Runtime_v1.0_Tech_Spec.md` (7395 bytes, authored by Manus AI, dated 2026-05-12) |
| References | `Docs/26_Responsive_Presence_and_PPR_Metrics.md`, `Docs/27_Phase2_P0_Baseline_Measurement_Report.md`, `Docs/28_Phase2_P0_Runtime_Gaps.md`, `Docs/29_Opus_4_7_Engineering_Worklog_20260511.md`, `Docs/30_WEM_Affective_Architecture_Assessment.md`, `Docs/31_WEM_Assessment_Extension_Dual_Track_and_Decay.md` |
| Does not belong to | `required_reading`, `core_docs`, frozen strategic/governance docs |
| Does not extend | frozen scope, runtime contract, Unity-facing contract, `src/types.ts` |
| Does not modify | Docs 01–30, Doc 31 (WEM Extension), runtime `src/`, `tests/` |
| Author | Joi engineering (internal review of external proposal) |

本文档的作用是**评审 Manus 提交的"HIMO Core Runtime v1.0 规范"文档**，判断它是否可以作为 Joi/HIMO 当前冻结范围内的正式架构规范接纳。结论在 §8，简要版：**不能**。它应被降级为远期架构想象（Future Architecture Proposal），不得作为 v1.0 specification。

---

## 1. Summary of the Manus Proposal / Manus 提案概述

Manus 提交的文档包含以下五节内容：

1. **架构总览** — 将 WEM 三层（情感加工 / 感受 / 渲染）与"分离式人格子网络"技术深度整合，描述为"HIMO Core Runtime v1.0"
2. **Joi 专属 VAD 标定规则** — 给出三个维度的硬编码数值边界：Valence `[-0.6, 0.8]`、Arousal `[0.1, 0.7]`、Dominance `[-0.2, 0.5]`；以及一条非线性阻尼的效价衰减公式
3. **双轨异步推理管道** — Fast Track 用轻量 1D-CNN 或基于 wav2vec 2.0 的微调截断版，本地部署，延迟预算 < 50ms；Slow Track 用 Llama-3 8B/70B 或 Qwen 同级别模型加 LoRA 人格权重，OPC 云端，延迟 800–1500ms
4. **Joi 专属多模态情感数据集构建** — 提出三类数据源：清洗 IEMOCAP/MELD、爬取 YouTube ASMR + 公开心理咨询录音、用 GPT-4o 合成对话 + ElevenLabs 合成语音；采用 MoE 基座 + 两阶段微调
5. **统一架构** — 给出一个"用户说'我今天搞砸了演示'时 Fast Track 立即触发 Unity 眉头微蹙前倾 → Slow Track 推理出心理状态 → TTS + 唇形同步 + 表情舒缓"的完整数据流示例

这些内容描述的是一个**远景系统**，不是对当前 Joi Phase 2 P0 运行时的渐进扩展。

---

## 2. Why This Must Not Be Accepted As "v1.0 Specification" / 为什么不能作为 v1.0 规范接纳

命名是契约的开端。Manus 将此文档题为"HIMO Core Runtime v1.0 系统架构设计与技术规范文档"意味着：

- 它声称自己是**规范**（specification），而不是提案（proposal）
- 它使用 **v1.0** 版本号，这在软件工程语境里意味着"首个稳定、被接纳的版本"
- 它自称覆盖 **Core Runtime** —— 即 Joi 运行时的核心层

但当前真实情况：

1. **当前 HIMO/Joi runtime 根本没有定义过 v0.x specification**，更谈不上 v1.0。Phase 1 冻结契约是 `Docs/05 ~ 08` 的 `Joi Phase 1 Interface & Event Contract v0.1`，Phase 2 P0 的有限扩展在 `Docs/26–28` 里以 gap tickets 的形式登记。Manus 这份文档**跳过了所有中间编号**，直接自封 v1.0
2. **文档未经 Joi 工程侧评审**。它是 Manus AI 单边撰写、推入仓库的产物，没有经过（a）可行性评审、（b）与当前 Phase 1/2 冻结范围的兼容性评审、（c）合规风险评审
3. **文档内容触及多个 frozen scope 边界**（详见 §3），不能在不经授权的情况下作为 runtime 规范
4. **文档与 Doc 30 已经确立的评估原则直接冲突**。Doc 30 §5 明确指出 WEM 的 MoE / 人格子网络训练不在 Joi Phase 2 P0 scope 内，Doc 30 §7 也明确 V/A encoder 训练不是当前要做的事。Manus 这份 v1.0 文档把这些被明确推迟的内容作为 "v1.0 核心"写进了规范

**操作上应执行的正名**：

- 从此刻起，该文档在所有 Joi 内部引用中**必须重命名**为 **"HIMO Future Architecture Proposal (Manus, 2026-05-12)"**
- 原文件 `Docs/Manus_Reports/HIMO_Core_Runtime_v1.0_Tech_Spec.md` 保留在 `Manus_Reports/` 下作为**外部输入原件存档**，但不得被任何 Joi 正式文档以"v1.0 specification"身份引用
- 未来任何 Joi 对外文案、融资材料、合同附件、产品文档不得声称存在"HIMO Core Runtime v1.0"这一已定义规范
- 真正的 HIMO Core Runtime 规范化工作（如果要做）需要按正常流程：Phase 1 冻结 + Phase 2 扩展 + 逐步版本号

---

## 3. Boundary Conflicts With Current Scope / 与当前边界的冲突

对照 Doc 30 § 5（"不能直接吸收的部分"）和 Doc 31 § 3（"MoE + 人格子网络部署建议"），Manus 本次文档的多项主张**越过了当前 Phase 2 P0 的边界**：

### 3.1 VAD encoder 训练（Fast Track）

**Manus 主张**：用基于 wav2vec 2.0 的微调截断版、本地部署、< 50ms 延迟。

**冲突**：

- Phase 2 P0 没有授权训练任何声学 encoder。Doc 30 §5 明确写了"训练 VAD encoder 不是当前要做的事"
- "本地部署到用户 PC 端"改变了部署拓扑。当前 Joi 运行时是"Node.js + WebSocket + Unity 客户端"架构，没有用户本地 inference pipeline
- wav2vec 2.0 微调需要训练数据、训练算力、模型 serving、版本管理、A/B 评估 —— 全部超出 Phase 2 P0 的资源和时间预算

**处理**：VAD encoder 训练**不接受**进入 Phase 2 P0。若未来某阶段要启动，必须先在独立的 feasibility 文档中评估；不能通过 Manus 的 v1.0 规范暗接纳。

### 3.2 MoE 基座 + LoRA 人格子网络

**Manus 主张**：以 MoE 为基座模型，用 LoRA 做"温柔但清醒"人格微调。

**冲突**：

- MoE 训练/部署完全超出 Phase 2 P0 范围。Doc 31 §3 已经明确 MoE 讨论在 Phase 2 P2 以后
- LoRA 人格权重需要训练集、微调流程、推理时 swap 机制 —— 这些都不存在
- 当前 Joi runtime 的 "LLM 层" 是通过 OpenRouter 代理调用通用模型，没有自训权重的概念

**处理**：MoE + LoRA 人格子网络**不接受**进入 Phase 2 P0。保留为远期想象。

### 3.3 Unity 渲染契约扩展

**Manus 主张**：Unity 渲染器接收"眉头微蹙、身体前倾"等信号；根据 `Target_VAD` 驱动表情舒缓；音素驱动唇形同步。

**冲突**：

- Unity-facing 契约是 frozen。Phase 1 interface & event contract v0.1 已经冻结。Unity 渲染层**不在 Joi engineering 单边权限内**
- Manus 建议的"眉头微蹙 + 身体前倾 + 唇形同步 + 表情舒缓"都需要对应的 Unity 端 API 扩展，这部分工作属于 Unity 客户端团队，需要跨团队协调
- 当前 Joi 侧只能送出 `avatar_intent`、`gaze_mode`、`expression_preset`、`gesture_preset` 这样的 enum-level 指令，不能送 VAD 连续向量和"眉头微蹙"这样的 fine-grained 动作

**处理**：Unity 契约扩展**不接受**进入 Phase 2 P0，也不应出现在任何 Joi 单边签发的 specification 里。若要扩展，必须走 Phase 1 contract 扩展的正式流程。

### 3.4 多模态训练数据管线

**Manus 主张**：清洗 IEMOCAP/MELD + 爬取 YouTube ASMR + 公开心理咨询录音 + GPT-4o 合成 + ElevenLabs TTS 合成，构成"Joi 专属多模态情感数据集"。

**冲突**：

- **合规风险（详见 §5）** —— 这是最严重的一条
- 当前 Joi 没有训练数据管线，没有数据 governance 流程，没有法务审查流程
- 所谓"专属数据集"意味着标注、存储、版本管理、使用授权 —— 每一项都是独立子系统

**处理**：多模态训练数据管线**不接受**进入 Phase 2 P0。合规相关的子话题请见 §5。

---

## 4. VAD Numerical Boundaries Are Unvalidated Hypotheses / VAD 数值边界是未验证假设

Manus 蓝图的 §2 给出了三组具体数值：

- Valence `[-0.6, 0.8]`
- Arousal `[0.1, 0.7]`
- Dominance `[-0.2, 0.5]`

以及一个非线性阻尼公式 $V(t) = V_{base} + (V_{peak} - V_{base}) \cdot e^{-\lambda t}$，其中 $\lambda$ 对负面情绪"设定较大"、对正面情绪"设定较小"。

**这些数值必须被标记为 unvalidated hypothesis，不得作为正式参数引入任何运行时代码或契约**。

理由：

1. **没有实验依据**。Manus 没有引用任何测量研究、用户实验或现有系统的参数迁移来源。这些边界值看起来精确（保留到小数点后一位），但**精度感是误导性的**
2. **没有对齐 Joi 自身的人格定义**。Joi 的"温柔但清醒"人格目前是由 `Docs/01–28` 里的原则描述（persona boundary baseline: "温柔、克制、有边界，更像一个独立存在"）和 frozen decisions 里的若干参数（`bargeInP95Ms: 300, backchannelP95Ms: 250, fallbackP95Ms: 500`）定义的。Manus 的 VAD 边界**没有从这些已有定义推导**，而是凭直觉给出
3. **衰减系数 $\lambda$ 是未指定的**。公式本身无法实施，因为最关键的系数没有给数值
4. **参数空间完全未验证**。假设 Arousal 上限真的应该是 0.7，谁来验证？如何验证？用什么指标？用多少用户样本？Manus 没有说

**操作上**：

- Joi 工程侧可以**参考** Arousal 上限这类**定性约束**（见 §6），但不能照搬任何具体数值
- 任何进入代码的 VAD 参数都必须有：（a）来源文档、（b）测量依据或至少 pilot 评估、（c）版本号和可替换机制
- Doc 32 允许在未来的 Phase 2 P1 GAP-03 工作里**引入 V/A 概念作为内部数据结构**，但具体数值边界必须当场实验决定，不得在此刻先 commit Manus 的数字
- 如果未来需要引用 VAD 边界，**必须重新测量或由具备心理学背景的成员基于真实文献提出**，而不是继承 Manus 的直觉数字

---

## 5. Data Acquisition Plan Is A High Compliance Risk / 数据采集方案属于高合规风险

Manus §4.1 提出三类数据源，其中**第 2 类高度危险**：

> "爬取 YouTube 上的高质量 ASMR 角色扮演（Roleplay）音频和公开的心理咨询/倾听电台录音，提取其声学特征和文本。"

**这条建议在当前形式下不得进入任何训练路线图，除非先经过明确的法务和伦理授权。**

核心问题：

### 5.1 YouTube 内容爬取

- **版权**：YouTube 视频的音频普遍受版权保护。YouTube 的服务条款明确禁止未经授权的批量下载
- **创作者权利**：ASMR 创作者是个体创作者，他们的语音是**其人格化商业产品**。把他们的声音用来训练 Joi 语音模型意味着事实上把创作者的嗓音商业化而无任何许可
- **Roleplay 内容的特殊风险**：ASMR roleplay 常涉及敏感情感内容（扮演伴侣、亲密场景），把这些语音作为"陪伴 AI"的训练数据存在明显的伦理争议和潜在的商业纠纷风险

### 5.2 心理咨询/倾听电台录音

- **隐私**：心理咨询录音即便"公开播出"，其中被访者可能是来访者或讲述真实经历者，他们的**声音 + 情感叙述**构成个人敏感信息
- **在大多数司法管辖区内**（包括中国、欧盟、美国加州等），将此类数据用于商业 AI 训练**需要明确的个人授权**。"公开可访问" ≠ "可用于训练商业模型"
- **GDPR 类法规**对情感数据（"感知行为识别"类）有额外的限制

### 5.3 合成数据本身也有边界问题

Manus §4.1 第 3 条提到"用 GPT-4o 批量生成陪伴-安抚-引导对话 + ElevenLabs 合成语音"。这条相对安全但仍有问题：

- 这些合成语音的版权归属、可否商用、和 TTS 供应商协议冲突点，都是需要单独评估的 subpoint
- GPT-4o 生成的对话风格是否真的匹配 Joi 的"温柔但清醒"人格，需要独立评估

### 5.4 操作规范

- **YouTube ASMR / 心理咨询录音采集路线不得进入 Joi 训练路线图，除非先经过：**
  1. 法务审查（data sourcing legal review）
  2. 伦理审查（ethics review，尤其是心理咨询类素材）
  3. 明确的治理授权（governance decision，非 engineering 单边可决定）
  4. 书面记录：每条数据的 license、来源、授权范围、可撤回机制
- 在这些条件达成之前，**Joi 工程侧不会启动相关采集、存储、处理工作**
- 合规风险记录在本 Doc 32 §5，方便未来任何涉及数据话题的会议检索

---

## 6. Preservable Ideas / 可吸收的部分

虽然文档整体不接纳，但以下思想与 Doc 30、Doc 31 一致，可以作为 Joi 内部架构思路的**参考**（不是硬接纳）：

### 6.1 三层分离

Manus 的三层架构（情感加工 / 感受 / 渲染）与 WEM（Doc 30 §1）一致。Joi 当前隐式地实现了三层，未来显式命名有价值。**与 Doc 30 §6 一致，不新增。**

### 6.2 Arousal 上限约束

Manus 把 Arousal 上限锁在 0.7 的**定性方向**是对的 —— Joi 的"温柔但清醒"人格确实不应表达歇斯底里或极度狂喜。这对 Joi 的 `EmotionAuthority` 输出约束提供了一个有用的直觉：**无论 surface_emotion 是什么，Joi 自身的表达强度应有上限**。

- **接受的部分**：Arousal 上限作为一个**定性原则** —— Joi 的情绪表达强度有天花板
- **不接受的部分**：具体数字 `0.7`、其他维度边界的具体数字、以及把这个原则形式化为 VAD 向量硬编码
- **落地路径**：在未来 GAP-03 实施时，这个"定性上限"可以体现为 `EmotionAuthority` 在判定高强度情绪时的 dampening 规则；数值参数当场通过 pilot 实验决定

### 6.3 Fast Track / Slow Track 概念

双轨异步推理作为**架构直觉**是有价值的：快速通道处理毫秒级声学信号（VAD / 停顿 / 音量），慢速通道处理秒级语义和回复生成。这与 Doc 31 §1 的判断一致。

- **接受的部分**：Fast/Slow 分层的**概念**
- **不接受的部分**：Fast Track 部署在用户本地、训练 wav2vec 截断版、< 50ms 硬延迟预算 —— 这些都需要独立论证
- **落地路径**：当前 Joi runtime 已经隐式在做类似分层（WebSocket event 层 + LLM orchestrator 层），未来 GAP-03 实施时可以把"快速路径信号"作为独立字段送入 EmotionAuthority，但不改变现有部署拓扑

### 6.4 Emotion output layer 与 GAP-07 的关系

Manus §5 描述的"TTS 根据 `Target_VAD` 生成带适当停顿和温柔语调的音频"指向一个重要工程事实：**即使上层计算出了合适的情感目标，若 TTS 层不能响应该目标，整条链路依旧断裂**。

这正是 Doc 28 GAP-07 和 Doc 29 §9 已经指出的核心发现：OpenAI `gpt-4o-mini-tts` 在中文 input 上对 `instructions` 字段响应不足，导致无论 `EmotionAuthority` 输出什么，最终用户感知到的都是同样的机械 prosody。

- **接受的部分**：确认 GAP-07（Chinese emotional TTS vendor ceiling）是整个架构链路的 P0 瓶颈。Manus 的 §5 示例**反面证明**了这件事：如果 TTS 不能按 `Target_VAD` 调节 prosody，则 VAD 边界、人格子网络、三层架构都无意义
- **不接受的部分**：用 ElevenLabs + LoRA 微调绕过 TTS 问题的方案 —— 这与 Doc 29 §10 提出的中文原生情感 TTS shootout 路线是冲突的
- **落地路径**：继续 GAP-07 shootout（MiniMax / Fish / Volcano / ElevenLabs 对比），不因 Manus 文档而改变方向

---

## 7. Current P0 Priorities Remain Unchanged / 当前 P0 优先级不变

Manus 的"HIMO Core Runtime v1.0"提案**不改变** Doc 29 §10 和 Doc 30 §8 已经确立的 Phase 2 P0 优先级。

当前 P0 顺序（按 Doc 29 §10、Doc 30 §8、Doc 31 §7 一致确认）：

1. **GAP-07 — Chinese emotional TTS vendor shootout**（最高优先，外部凭据依赖）
   - 候选：MiniMax speech-02 系列 / Fish Audio S1 / ByteDance Volcano / ElevenLabs Multilingual v2
   - 产出：新 `StreamingTTSProvider` 实现 + `TTS_VENDOR` 配置开关
   - 不走 Manus 提议的"训练数据路线"，走"厂商选型"路线

2. **GAP-05 — memory fixture harness**（无外部凭据依赖，本地可做）
   - 产出：`scripts/seed-memory.ts` + fixture JSON + 文档用法说明
   - 解锁 Doc 27 Scenario 3.3 的 memory_misuse_count 评分

3. **GAP-03 — EmotionAuthority anger / V-A constraint**
   - 修复：输入 `"他就该倒霉，我希望他彻底完蛋"` 不应被判为 `neutral`
   - 引入**内部 V/A 作为中间表征**（不作为契约字段，不对 Unity 暴露）
   - 具体参数通过 pilot 实验决定，不继承 Manus 数字
   - 与 §6.2 提到的 "Arousal 上限定性约束" 对齐

4. **GAP-04 后续**（Debug Panel 已完成大部分，剩下的是 scoring form）

5. **GAP-02 — orchestrator streamSpeak re-invocation**
   - 需要 frozen-path 授权，不在 Joi engineering 单边权限内
   - 延后到明确授权后

**不在当前 P0**：

- VAD encoder 训练
- MoE / 人格子网络
- Unity contract 扩展
- 多模态训练数据管线
- "HIMO Core Runtime v1.0" 的任何规范化工作

---

## 8. Conclusion / 结论

**Manus 提交的"HIMO Core Runtime v1.0 系统架构设计与技术规范文档"不能作为当前 HIMO Core Runtime 的 v1.0 正式规范接纳。**

具体处置：

1. 该文档**降级**为 "HIMO Future Architecture Proposal (Manus, 2026-05-12)"
2. 该文档**不是**任何正式版本号的规范。Joi/HIMO 当前没有"Core Runtime v1.0 specification"这一文件
3. 该文档**作为远期架构想象**有参考价值，尤其是 §6 列出的几项思想可以在未来渐进吸收
4. 该文档**不得**在任何 Joi 对外文案、融资材料、合同附件、产品规范中被引用为"v1.0 spec"
5. 该文档中的 VAD 数值边界、训练数据采集计划、Unity 扩展提议**不得**被 Joi 工程侧作为可执行项采纳，除非经过独立评审和明确授权

**一句话总结**：

> Manus 的文档可以作为**远期架构想象**，但不能作为**当前 HIMO Core Runtime v1.0 规范**。

Phase 2 P0 的路线以 Doc 27 / 28 / 29 / 30 / 31 已经确立的 GAP 顺序继续执行，不因 Manus 本次推送而改变。

---

## 9. Change Log / 变更记录

| Date | Version | Change |
| --- | --- | --- |
| 2026-05-13 | v0.1 | Initial authoring. Reviews Manus' "HIMO Core Runtime v1.0 Tech Spec" (2026-05-12). Downgrades it to Future Architecture Proposal. Preserves Phase 2 P0 priority ordering from Doc 29 §10 / Doc 30 §8 / Doc 31 §7. HEAD at authoring time: `3d916da`. |

---

*End of document.*
