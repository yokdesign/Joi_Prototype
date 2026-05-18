# TML Interaction Model Research Index

## 0. Status / 文档状态

- Status: External Research Index · Non-operational · Non-frozen · NOT implementation approval.
- This file is not a DEC.
- This file does not authorize DEC-061.
- This file does not authorize production wiring.
- This file does not authorize real-user telemetry, multimodal capture, training data, or vendor integration.
- This file is an index for future research only.

本索引仅记录 Thinking Machines Lab（以下简称 TML）2026-05-11 发布的 Interaction Models 技术方向与 HIMO Core Runtime 之间的关系性结论与未来研究入口。它**不**修改任何 `src/**` / `tests/**` / `scripts/**` / `DECISION_LOG.md` / `Docs/DOC_MANIFEST.json` / Docs 00–41 正文 / package.json / CHANGELOG。它**不**接入真实用户数据、不启动多模态采集、不构建训练数据集、不调用 LLM / TTS / ASR、不发起任何网络请求、不写盘外资源。

## 1. Source Materials

- `Docs/Manus_Reports/TML_Interaction_Model_Architecture_Assessment.md` — Manus AI 撰写的 TML 交互模型与 HIMO Core Runtime 架构适配性评估报告（af086cf 引入，本索引的主要内部依据）。
- Thinking Machines Lab blog: Interaction Models: A Scalable Approach to Human-AI Collaboration — `https://thinkingmachines.ai/blog/interaction-models/`（外部一手资料；本索引仅引用其名称与公开论点，不复制其权重 / 训练数据 / 内部材料）。
- `Docs/37_HIMO_Affective_Runtime_Architecture_vNext.md` — 五层架构、Layer 1–5 边界、HIMO Core Runtime vs. Joi 产品应用层分层。
- `Docs/39_HIMO_Data_Governance_and_Collection_Readiness.md` — D0–D6 数据类、14 项 readiness gate、consent / retention / redaction / vendor governance。
- `Docs/40_Layer_1_AffectiveSignalSnapshot_Design_Memo.md` — Layer 1 v1 synthetic / dev-only `AffectiveSignalSnapshot` 设计与"非分类器"原则。
- `Docs/41_Layer_1_to_MemoryUseModeResolver_Derived_Input_Migration.md` — Layer 1 派生输入 additive 接入 Layer 3 resolver 的迁移设计（已由 DEC-060 实施）。
- `DECISION_LOG.md` — DEC-059（Layer 1 synthetic / dev-only 实施）、DEC-060（resolver 派生输入实施）。

## 2. Current Assessment Summary

简短结论（详细论证见 `TML_Interaction_Model_Architecture_Assessment.md` §一–§四）：

- TML-Interaction-Small 的 micro-turn（200ms 时间窗口）、real-time multimodal early fusion（dMel + hMLP）、no external VAD 三项方向**值得长期观察**，在低延迟与多模态融合上确实领先。
- 它**不适合**替换 HIMO Core Runtime。HIMO 的五层架构、显式 turn 边界、`UserStateVector` / `EmotionHypothesis` 等离散契约依赖 VAD 切分；TML 的连续流原语与之原语层冲突。
- TML 的**黑盒 interaction control** 会架空 HIMO 的 Emotion Authority（Layer 2 / Layer 4 仲裁权）、`MemoryUseModeResolver`（GAP-10 / DEC-060）、`MemoryFirewall`（GAP-09）、surfacing gate（DEC-053 / DEC-054）以及 safety boundary（`riskLevel` / `riskMode` / consent / DEC-060 `safetyStateHint`）；这些是 HIMO 不可让渡的核心资产。
- 唯一明确值得吸收的，是 TML "前端实时交互模型 + 后台异步推理模型"的**双轨思想**。HIMO 已经在 `primary_dialogue` / `escalation_dialogue` / `utilityLlm` 路由中具备同构骨架，未来可以借鉴该双轨形态做异步推理后台化，但**不**借用 TML 的交互原语。

## 3. HIMO Positioning

锁定如下边界，任何未来对 TML 的进一步研究都必须遵守：

- TML **不**作为 HIMO Core Runtime 主脑。
- TML **不**作为 `MemoryUseModeResolver` 替代品。
- TML **不**作为 `MemoryFirewall` 替代品。
- TML **不**直接决定 memory surfacing（surfacing verdict 仍由 GAP-09 / DEC-053 链路裁定）。
- TML **不**直接决定 safety（safety 仍由 `riskLevel` / `riskMode` / consent / `safetyStateHint` OR-merge 裁定，归 Layer 3）。
- TML **不**直接驱动 Unity / TTS / product renderer（产品层渲染仍由 Joi 应用层在 expression intent 下游负责）。
- TML 若未来研究，**只能**作为 Interaction Hint Proposer 候选；其输出仅是"建议级别"的 hint，必须由现有 Layer 2 / Layer 3 / Layer 4 链路二次裁定后才能影响行为。

## 4. Possible Future Spike

未来**可选**的一次性研究 spike（**当前不启动**；启动需独立 Mode C 立案 + owner 决策）：

- 名称：TML Interaction Hint Spike。
- 目标边界：
  - 只用 synthetic fixtures（D0 数据类，与 DEC-059 同治理姿态）。
  - 只测试 schema-constrained interaction hints；不替代任何 Layer 2 / Layer 3 / Layer 4 决策。
  - 不调用 production `MemoryManager`。
  - 不接收真实用户数据；不录音、不录像、不存原文。
  - 不启用 telemetry（不新增 telemetry 通道、不接入 GAP-11 emitter）。
  - 不进行训练；不构建 D6；不调 vendor / LLM / TTS / ASR / 任何外部服务。
  - 不写入 runtime path；不进 `src/**` 任何生产路径；不暴露至 `ServerMessage` / WebSocket / Unity 契约。

Research placeholder schema（**仅为研究占位**，非 implementation contract，不是 DEC，不是 frozen path）：

```ts
interface InteractionHint {
  interactionTempo?: "hold" | "brief_ack" | "invite_more" | "pause";
  interruptionIntent?: "none" | "backchannel" | "repair" | "urgent_boundary";
  presenceMove?: "silent_presence" | "soft_validation" | "gentle_probe";
  confidence: number;
}
```

明确声明：以上 schema 仅是 research placeholder，字段名 / 字面量集合 / 语义在任何 spike 立案时都可能整体改写或废弃；它**不**构成任何对未来代码契约的承诺，也不进入 `src/types.ts` / `src/providers/interfaces.ts` / `src/contracts/**` / `src/affect/**` / `src/memory/**`。

## 5. Evaluation Criteria

未来 spike 若立案，至少需在以下维度上评估（每一项都必须可由 synthetic fixture 离线验证，不允许以真实用户数据评估）：

- schema validity — 输出严格匹配 schema、无未声明字段、字面量集合不漂移。
- p50 / p95 latency — 端到端延迟分布，与 HIMO 现有 `primary_dialogue` 路径并行测量；只看 synthetic harness。
- determinism / consistency — 同输入同输出；多次调用结果稳定性。
- no raw data retention — 不持久化任何 raw text / raw audio / raw video / 任何 biometric embedding。
- no external exposure — 不外泄至 `ServerMessage` / WebSocket envelope / Unity contract / product renderer。
- safety boundary preservation — `riskLevel` / `riskMode` / `safetyStateHint="active"` / explicit refusal 必须仍能压制任何 hint 输出。
- consent priority preservation — `consent === "refuse"` 仍是最高优先级 firewalled trigger，hint 不得绕过。
- memoryUseMode non-interference — hint 输出**不**改变 `MemoryUseModeResolver` 决策路径；DEC-060 引入的派生字段语义不被覆盖。
- fallback behavior — hint 缺省 / 异常 / 超时时，系统行为与今天 HIMO 字节级一致。
- synthetic-only compliance — Doc 39 §15 14 项 readiness gate 在 spike 期间全部保持关闭。

## 6. Explicit Non-Claims

- No implementation has started.
- No DEC has been created.
- DEC-061 is not started.
- No production `MemoryManager` wiring.
- No real-user data.
- No multimodal capture.
- No training data.
- No telemetry activation.
- No official measurement.
- No Scenario 3.3 pass.
- No Round-2A completion.
- No legal compliance claim（不主张 PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法合规；本索引不是法律意见）。

## 7. Recommendation

- Keep as research candidate — 维持观察名单，不升级为路线项。
- Do not integrate now — 当前**不**将 TML 任何组件接入 HIMO Core Runtime 或 Joi 产品应用层。
- Complete Post-DEC-060 observation first — 优先完成 DEC-060 落地后的定性观察阶段（包括 raw fallback / soft fragility / safetyStateHint OR-merge / `inputsObserved` 审计等定性核查）。
- Then evaluate DEC-061 production wiring — 在 DEC-060 观察通过且 Doc 42 候选设计 memo 完稿后，再正式立案 DEC-061（Layer 1 → production `MemoryManager.buildSurfacingContext` / `DuplexOrchestrator.runtimeContext` 接入）。
- Only after that consider a separate Mode C spike for TML interaction hints — DEC-061 落地后，若仍有研究价值，再立一次独立 Mode C spike，遵守 §4 边界与 §5 评估指标；spike 与 production 严格隔离。

— 本索引结束。
