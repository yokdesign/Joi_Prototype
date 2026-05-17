# Doc 38 — Affective Signal Layer (Layer 1) Heuristic Implementation: Design Memo

---

## 0. Document Status / 文档状态

本文是 HIMO Core Runtime vNext 架构中 **Layer 1 (Affective Signal Layer)** 启发式实现的**实施前设计备忘录**，read-only，非冻结状态。目的是把 Doc 37 中要求的"建立独立的 Affective Signal Layer"以最小启发式（Heuristic）形态落定：定义输入源、输出 Snapshot 的结构、聚合与衰减策略、以及与下游 Layer 2 (`MemoryUseModeResolver`) 的接线方式。

本备忘录**不写代码、不申请 frozen-path 授权、不创建 DEC、不修改 src/tests/scripts、不动 contract、不动 frozen Docs、不训练模型**。**本备忘录不等于 implementation approval**；任何 src 改动须由 owner 后续单独批准并伴随明示的 frozen-path 授权步骤（建议编号 DEC-057）。

This is the **pre-implementation design memo** for the heuristic implementation of **Layer 1 (Affective Signal Layer)** in the HIMO Core Runtime vNext architecture, read-only and non-frozen. Its purpose is to lock down the "independent Affective Signal Layer" called for by Doc 37 in a minimal heuristic form: defining input sources, the structure of the output Snapshot, aggregation and decay strategies, and the wiring to the downstream Layer 2 (`MemoryUseModeResolver`).

This memo **ships no code, requests no frozen-path authorization, creates no DEC, modifies no src/tests/scripts, touches no contract, touches no frozen Docs, and trains no models**. **This memo is not implementation approval**; any src change requires separate owner approval and an explicit frozen-path authorization step subsequently (suggested DEC-057).

| Field / 字段 | Value / 值 |
| --- | --- |
| Version | v0.1 — initial draft |
| Status | Operational · Design Memo · Read-only pre-implementation · Non-frozen · NOT implementation approval |
| Date | 2026-05-17 |
| Author | Manus AI |
| Scope | Design for extracting affect signals from existing orchestrator components (`TurnController`, `localStateExtractor`, `InterruptionManager`) into a centralized, model-free heuristic Layer 1 that outputs an immutable `AffectiveSignalSnapshot`. |
| Does NOT | train VAD models; introduce MoE; modify `src/types.ts`; modify Unity-facing contract; change Layer 2 logic; pre-allocate a DEC number. |
| Predecessor | Doc 37 HIMO Affective Runtime Architecture vNext; Doc 35 / Doc 36 (style + boundary templates) |
| Upstream dependency | Existing signals in `TurnController` / `localStateExtractor` / `InterruptionManager` |
| Downstream consumers | Layer 2 (`MemoryUseModeResolver`); Layer 3 telemetry (GAP-11) |
| Expected outcome | `MemoryUseModeResolver` consumes `AffectiveSignalSnapshot` instead of orchestrator-assembled ad-hoc properties; `FRAGILE_TEXT_ANCHORS` is lifted from Layer 2 to Layer 1. |
| Frozen-path note | Future implementation will touch `src/orchestrator/duplexOrchestrator.ts`, `src/memory/memoryUseModeResolver.ts`, and introduce `src/orchestrator/affectiveSignalLayer.ts`. Future explicit frozen-path authorization required (suggested DEC-057). |

---

## 1. Layer Positioning / 层级定位

**HIMO Core Runtime（本备忘录所在层）：** 完全属于 HIMO Core Runtime 的最底层（Layer 1）。负责从原始的语音、文本和中断事件中提取情感特征。

**Runtime impact / 运行时影响：** 将原本散落在 `TurnController`、`localStateExtractor` 和 `DuplexOrchestrator` 中的零散情感判定（如 `hasFragileText`）集中收口。输出统一的 `AffectiveSignalSnapshot`，供 Layer 2 (`MemoryUseModeResolver`) 消费。

**Joi product impact / Joi 产品层影响：** 无直接暴露。产品层不消费此层输出。

---

## 2. Problem Statement / 问题定义

### 2.1 The Scattered Signals / 散落的信号
在当前实现（HEAD `6a3a221`）中，情感信号的收集是极度碎片化的：
- `TurnController` 维护了 `pause_duration_ms` 和 `speech_energy`。
- `localStateExtractor` 通过正则表达式推断 `EmotionHypothesis`。
- `InterruptionManager` 维护了打断状态（`interruptionRecent`），但该信号**完全没有**喂给情感决策层。
- `MemoryUseModeResolver`（Layer 2）甚至自己维护了一份 `FRAGILE_TEXT_ANCHORS` 并在内部进行文本匹配（`src/memory/memoryUseModeResolver.ts:62`），这违背了"状态层不应负责信号提取"的原则。

### 2.2 Why Heuristics First? / 为什么先用启发式？
Doc 37 明确指出（§8.1）：现阶段**不应**训练自有 VAD 编码器。引入重模型需要标注数据和评估闸门，这会阻塞架构的演进。我们目前的任务是**建立 Seam（缝隙）**：用最简单的启发式规则把 Layer 1 的输入输出接口固定下来，让下游的 Layer 2/3 能够稳定消费。未来替换真实 VAD 模型时，只需修改 Layer 1 内部，不影响全局架构。

---

## 3. Candidate Designs / 设计候选

### 3.1 Design A — Pass-through from localStateExtractor
**做法：** 直接将 `localStateExtractor.buildEmotionHypothesis()` 的输出作为 Layer 1 的输出。
**缺点：** `EmotionHypothesis` 的语义偏向"推断结论"（如 `latent_emotion`），而不是"即时信号快照"。且它不包含中断（Interruption）和历史衰减（Decay）信息。

### 3.2 Design B — Centralized Snapshot Builder (Recommended)
**做法：** 新增 `AffectiveSignalLayer.buildSnapshot(ctx)` 函数。该函数收集当前 Turn 的文本、`localStateExtractor` 的部分底层特征（Valence/Arousal 代理值）、以及 `InterruptionManager` 的状态，组装成一个不可变（Immutable）的 `AffectiveSignalSnapshot` 对象。同时，将 `FRAGILE_TEXT_ANCHORS` 的匹配逻辑从 Layer 2 上移至此处。

**优点：**
- **职责清晰**：信号提取完全归属于 Layer 1，Layer 2 变回纯粹的 Policy State 映射函数。
- **扩展性极强**：未来引入 VAD 模型时，只需在 `buildSnapshot` 内部替换 `intensityProxy` 和 `coarseLabel` 的生成逻辑。

---

## 4. Proposed Implementation (Design B) / 推荐实现细节

### 4.1 Input Sources / 输入源
Layer 1 的启发式实现将消费以下已有信号：
1. `currentUserText` (来自 `CurrentTurnTranscript`)
2. `speech_energy` & `pause_ratio` (来自 `localStateExtractor` / `UserStateVector`)
3. `interruptionRecent` (通过查询 `InterruptionManager.getSnapshot()` 是否处于 active/recent 阶段)

### 4.2 Output Contract / 输出契约
输出一个严格只读的 `AffectiveSignalSnapshot`：

```typescript
export interface AffectiveSignalSnapshot {
  readonly currentUserText: string | undefined;
  /** List of fragile anchor words matched in the current text */
  readonly fragileTextAnchorsHit: readonly string[];
  /** Heuristic classification (e.g., "sadness", "anger", "neutral") */
  readonly coarseLabel: string | undefined;
  /** Heuristic intensity [0, 1], derived from speech_energy */
  readonly intensityProxy: number | undefined;
  /** True if user interrupted the assistant recently */
  readonly interruptionRecent: boolean;
  readonly producedAtMs: number;
}
```

### 4.3 Internal Heuristics / 内部启发式逻辑
- **fragileTextAnchorsHit**: 将 `src/memory/memoryUseModeResolver.ts` 中的 `FRAGILE_TEXT_ANCHORS` 数组移动到 Layer 1，在此处执行 `.includes()` 匹配，并将命中的词填入数组。
- **intensityProxy**: 沿用 `localStateExtractor.ts` 中 `Math.min(1, userTurnState.speech_energy / 4000)` 的逻辑作为强度代理。
- **coarseLabel**: 沿用 `localStateExtractor.inferEmotionCategory` 的轻量级正则分类。
- **interruptionRecent**: 如果 `InterruptionManager` 返回的最近一次打断发生在 5 秒内，则为 `true`。

---

## 5. Interface Boundaries / 接口边界

### 5.1 Upstream (Orchestrator → Layer 1)
`DuplexOrchestrator` 在每次用户 Turn 结束（或触发特定事件）时，调用 `AffectiveSignalLayer.buildSnapshot()`。

### 5.2 Downstream (Layer 1 → Layer 2)
`MemoryUseModeResolver` 的签名从：
`resolveMemoryUseMode(record: MemoryRecord, ctx: MemoryUseModeResolverContext)`
变更为：
`resolveMemoryUseMode(record: MemoryRecord, snapshot: AffectiveSignalSnapshot, routingCtx: ...)`
Layer 2 不再自己做字符串正则匹配，而是直接读取 `snapshot.fragileTextAnchorsHit.length > 0`。

### 5.3 External Exposure / 对外暴露
**绝对禁止**。`AffectiveSignalSnapshot` 是严格的 In-process 内部对象，绝不序列化到 WebSocket 或 `ServerMessage`。

---

## 6. Open Questions / 待决策问题

- **Q1**: `AffectiveSignalSnapshot` 是否需要维护跨 Turn 的时间窗口（`recentWindow`）？
  - *初步建议*: v1 阶段保持无状态（Stateless），仅反映当前 Turn。跨 Turn 的平滑和衰减留到 v2 模型化阶段或 Layer 2 中处理。
- **Q2**: `interruptionRecent` 信号在 Layer 2 中应该如何影响 `MemoryUseMode`？
  - *初步建议*: 频繁打断通常意味着高 Arousal 或急躁，可作为触发 `cautious` 模式的辅助因子。具体权重由 Layer 2 的后续 PR 决定，本 memo 仅负责提供信号。
