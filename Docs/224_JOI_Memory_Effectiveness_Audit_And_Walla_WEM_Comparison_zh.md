# JOI Memory Effectiveness Audit and Walla WEM Architecture Comparison / JOI 记忆有效性审计与 Walla WEM 架构对比

## 1. Purpose / 目的

本文件归档 `WP-JOI-MEMORY-EFFECTIVENESS-AUDIT-AND-WALLA-WEM-COMPARISON-01`。本 WP 是 read-first / audit-first / docs-only 工作，用于解释为什么 Owner 在近期语音长测中仍感到 JOI 的“记忆感”和“在场感”不足，并把当前 JOI memory/co-presence 架构与 Walla WEM 架构蓝图做只读对比。

This file archives `WP-JOI-MEMORY-EFFECTIVENESS-AUDIT-AND-WALLA-WEM-COMPARISON-01`. This WP is read-first, audit-first, and docs-only. It explains why the Owner still experiences weak memory and weak co-presence in recent voice tests, and compares the current JOI memory/co-presence architecture against the Walla WEM architecture blueprint in read-only mode.

本 WP 不实现 memory runtime，不调整 prompt，不改变 LLM/TTS/ASR provider，不改变 WebSocket schema，不运行 browser voice smoke，也不把当前噪声环境产生的数据用于 R1-D 或 latency 判断。

This WP implements no memory runtime, changes no prompt, changes no LLM/TTS/ASR provider, changes no WebSocket schema, runs no browser voice smoke, and does not use data from the current noisy environment for R1-D or latency judgement.

## 2. Baseline and Scope / 基线与范围

| 字段 / Field | 值 / Value |
| --- | --- |
| Baseline | `a2a44f2 feat(voice): add LLM finish and truncation diagnostics` |
| Repository | `/home/agent/Joi_Prototype` |
| Execution side | Win11 Codex -> HIMO-KL-JOI |
| Runtime execution | None / 无 |
| Code implementation | None / 无 |
| Push status | Not pushed by this WP / 本 WP 不 push |

审计范围包括当前 memory 代码路径、provider prompt construction、recent voice diagnostics docs、memory-related tests、auto-export evidence，以及 Owner 授权的 Walla WEM 架构报告。

The audit scope includes the current memory code path, provider prompt construction, recent voice diagnostics documents, memory-related tests, auto-export evidence, and the Walla WEM architecture report explicitly authorized by the Owner.

## 3. Authorized Walla WEM Read / 授权读取的 Walla WEM 文件

本 WP 只读访问以下 Owner-domain 未跟踪报告，用作 architecture comparison reference，不把它当作 JOI canonical decision，也不把它 staged / copied / edited / deleted / moved。

This WP read the following Owner-domain untracked report as an architecture comparison reference only. It is not treated as a JOI canonical decision and was not staged, copied, edited, deleted, or moved.

```text
Docs/Manus_Reports/Walla 情感模型（WEM）在 HIMO Core Runtime 中的技术实现蓝图.md
```

Walla WEM 报告的核心架构可以概括为三层：Affective Processing Engine 负责低延迟情绪评估，Cognitive-Feeling Fusion Layer 把情绪、人格、记忆和对话上下文融合为 Psychological State Object，Multimodal Emotion Renderer 再把心理状态映射到语音韵律、停顿、表情和动作。

The Walla WEM report can be summarized as three layers: the Affective Processing Engine performs low-latency affect appraisal, the Cognitive-Feeling Fusion Layer fuses affect, personality, memory, and dialogue context into a Psychological State Object, and the Multimodal Emotion Renderer maps that state into voice prosody, pauses, expressions, and gestures.

Walla WEM 还强调快慢双轨：fast track 从声学/视觉特征持续更新 V/A state 和微表情，slow track 由 LLM 使用语义、记忆和状态做回答。这一点对 JOI 的 memory/co-presence 设计有启发，但不能直接引入任何 Walla runtime 或未治理数据流。

Walla WEM also emphasizes a fast/slow dual track: the fast track continuously updates V/A state and micro-expression from acoustic/visual features, while the slow track lets the LLM answer using semantics, memory, and state. This is useful for JOI memory/co-presence design, but it does not authorize importing any Walla runtime or ungoverned dataflow.

## 4. Current JOI Memory Architecture / 当前 JOI 记忆架构

JOI 已经具备 memory skeleton：`workingMemory` 存储当前会话短期事实，`episodicMemory` 存储跨会话事件，`profileMemory` 存储稳定偏好和边界，`JsonlPersistenceAdapter` 负责 append-only JSONL persistence，`MemoryManager` 负责 write / consolidate / retrieve / hydrate。

JOI already has a memory skeleton: `workingMemory` stores short-term session facts, `episodicMemory` stores cross-session events, `profileMemory` stores stable preferences and boundaries, `JsonlPersistenceAdapter` provides append-only JSONL persistence, and `MemoryManager` coordinates write, consolidation, retrieval, and hydration.

当前 runtime wiring 也存在：`src/websocket/server.ts` 构造 `JsonlPersistenceAdapter(process.env.MEMORY_DIR ?? "artifacts/memory")`，并传给 `DuplexOrchestrator.createAsync(...)`；`DuplexOrchestrator.createAsync(...)` 在 adapter 存在时等待 `memoryManager.hydrate()`。

Runtime wiring also exists: `src/websocket/server.ts` constructs `JsonlPersistenceAdapter(process.env.MEMORY_DIR ?? "artifacts/memory")` and passes it into `DuplexOrchestrator.createAsync(...)`; `DuplexOrchestrator.createAsync(...)` awaits `memoryManager.hydrate()` when the adapter exists.

语音 turn 路径中，`runAssistantTurn(...)` 会把用户文本写入 working memory，并在有 `emotionHypothesis` 时写入一条低置信度 affective episodic record；回复完成后，它也会把 JOI response 写入 working memory。会话 cleanup 时会 consolidate working records、生成 handoff summary，并清理 working memory。

In the voice turn path, `runAssistantTurn(...)` writes the user text into working memory and writes a low-confidence affective episodic record when an `emotionHypothesis` exists; after the reply, it writes the JOI response into working memory. On session cleanup it consolidates working records, generates a handoff summary, and clears working memory.

## 5. Voice Path Trace / 语音路径追踪

当前 voice path 并不是完全绕过 memory。Orchestrator 会调用 `buildMemoryContext("default_user", sessionId, userText)`，该函数会调用 `memoryManager.retrieveForLLM(...)` 并生成 `MemoryContextForLLM`，字段包括 `recentTurns`、`episodicRecalls`、`profileFacts` 和 `handoffSummary`。

The current voice path does not completely bypass memory. The orchestrator calls `buildMemoryContext("default_user", sessionId, userText)`, which calls `memoryManager.retrieveForLLM(...)` and builds `MemoryContextForLLM` with `recentTurns`, `episodicRecalls`, `profileFacts`, and `handoffSummary`.

关键断点在 provider prompt construction。`src/providers/realLlmProvider.ts` 构造 OpenAI-compatible request 时只发送 system message 和 current user text，没有把 `input.memoryContext` 注入 system prompt 或 user prompt。`MockLLMProvider` 也不使用 `memoryContext`。

The critical break is provider prompt construction. `src/providers/realLlmProvider.ts` sends only a system message and the current user text in the OpenAI-compatible request; it does not inject `input.memoryContext` into either the system prompt or the user prompt. `MockLLMProvider` also does not use `memoryContext`.

因此，最准确的现状不是“完全没有记忆系统”，而是“写入/检索骨架存在，voice orchestrator 会构造 memoryContext，但当前 real LLM provider 没有把该 context 交给模型”。这会让 Owner 主观上感到 JOI 不记得上下文，即使内部部分 memory 事件已经发生。

Therefore the accurate current state is not "there is no memory system". It is "write/retrieval scaffolding exists and the voice orchestrator builds memoryContext, but the current real LLM provider does not pass that context to the model". This can make JOI feel memoryless to the Owner even when some internal memory events have occurred.

## 6. Evidence Observed / 已观察证据

| 证据 / Evidence | 结论 / Conclusion |
| --- | --- |
| `src/memory/*` and tests / `src/memory/*` 与测试 | Memory write, hydrate, consolidation, and retrieval code exists. / 记忆写入、水合、整合和检索代码存在。 |
| `src/orchestrator/duplexOrchestrator.ts` | Voice path writes working memory and requests `MemoryContextForLLM`. / 语音路径会写 working memory 并请求 `MemoryContextForLLM`。 |
| `src/providers/realLlmProvider.ts` | `memoryContext` is not injected into the LLM request. / `memoryContext` 未注入 LLM request。 |
| `/tmp/joi-owner-continuous-exports` grep / `/tmp` 自动导出检索 | Some downlink reports contain `memory_written`, `memory_hydrate_complete`, and `memory_handoff`. / 部分 downlink report 含 `memory_written`、`memory_hydrate_complete` 和 `memory_handoff`。 |
| `/tmp` export evidence gap / `/tmp` 导出证据缺口 | No direct exported proof of `memory_retrieved`, `memory_injected`, prompt memory context, or memory retrieval quality was found. / 未找到直接导出的 `memory_retrieved`、`memory_injected`、prompt memory context 或检索质量证据。 |
| `artifacts/memory` current directory / 当前 `artifacts/memory` 目录 | The current repo working directory showed no JSONL memory files during this audit; this is an evidence gap, not a global proof of no persistence. / 本次审计时当前工作目录未看到 JSONL memory 文件；这是证据缺口，不是全局无 persistence 的证明。 |

现有 tests 证明 memory hydrate/retrieve 的代码能力，但测试不能替代 live voice prompt-injection evidence。当前 debug exports 对 memory 写入有部分事件证据，对检索和注入缺少可审计证据。

Existing tests prove code capability for memory hydrate/retrieve, but they do not replace live voice prompt-injection evidence. Current debug exports provide partial event evidence for memory writes, but lack auditable evidence for retrieval and injection.

## 7. Failure Classification / 失败分类

| 分类 / Class | 判断 / Judgement | 说明 / Notes |
| --- | --- | --- |
| A. No write / 没有写入 | No / 否 | User and assistant working-memory writes exist; exports show `memory_written` in some sessions. / 用户和助手 working-memory 写入存在；部分导出显示 `memory_written`。 |
| B. Write but no persistence / 写入但无持久化 | Unverified / 未验证 | JSONL adapter exists, but current `artifacts/memory` had no files during audit. Need explicit persistence evidence. / JSONL adapter 存在，但本次当前 `artifacts/memory` 未见文件；需要显式 persistence 证据。 |
| C. Persistence exists but no retrieval / 有持久化但无检索 | Partial / 部分 | Retrieval code and tests exist, but live export does not expose retrieval results. / 检索代码和测试存在，但 live export 未暴露检索结果。 |
| D. Retrieval exists but not injected / 有检索但未注入 | Yes, primary / 是，主因 | `MemoryContextForLLM` is built but `RealLlmProvider` ignores it when building messages. / `MemoryContextForLLM` 已构造，但 `RealLlmProvider` 构造 messages 时忽略它。 |
| E. Injection exists but weak / 注入存在但太弱 | Not applicable yet / 暂不适用 | There is no observed provider injection to evaluate for prompt strength. / 尚未观察到 provider 注入，无法评价注入强度。 |
| F. Voice path bypass / 语音路径绕过 | Partial false / 部分不成立 | The voice path reaches memory retrieval, but the provider drops context. / 语音路径到达 memory retrieval，但 provider 丢弃 context。 |
| G. Context truncation / 上下文截断 | Possible / 可能 | Recent LLM diagnostics cover output truncation, not memory prompt construction. / 近期 LLM 诊断覆盖输出截断，不覆盖 memory prompt construction。 |
| H. Wrong memory type / 记忆类型不对 | Yes, secondary / 是，次因 | Affective/relationship/co-presence memory is under-modeled compared with Walla WEM. / 相比 Walla WEM，affective/relationship/co-presence memory 建模不足。 |
| I. Evidence gap / 证据缺口 | Yes / 是 | Debug exports need retrieval/injection/prompt-context evidence before behavior changes. / 在行为改动前，debug export 需要检索/注入/prompt-context 证据。 |

本次最重要的工程判断是：JOI 目前的“无记忆感”首先不是 ASR/TTS 问题，而是 memory evidence 与 LLM context assembly/prompt injection 问题。

The most important engineering judgement from this audit is that JOI's current weak memory feeling is not primarily an ASR/TTS problem; it is a memory evidence plus LLM context assembly/prompt injection problem.

## 8. Walla WEM Comparison / 与 Walla WEM 的对比

| 维度 / Dimension | JOI current / JOI 当前 | Walla WEM reference / Walla WEM 参照 | Gap / 差距 |
| --- | --- | --- | --- |
| Emotion signal / 情绪信号 | Coarse `emotionHypothesis` and affective episodic write. / 粗粒度 `emotionHypothesis` 与 affective episodic 写入。 | Continuous V/A appraisal from multimodal features. / 从多模态特征连续评估 V/A。 | JOI lacks a stable affect state object. / JOI 缺少稳定 affect state object。 |
| Memory integration / 记忆整合 | MemoryContext exists but is not provider-injected. / MemoryContext 存在但未注入 provider。 | Cognitive-feeling fusion uses memory as part of psychological state. / 认知-感受融合把 memory 纳入心理状态。 | JOI retrieval does not yet shape reply generation. / JOI 检索尚未塑造回复生成。 |
| Co-presence / 在场感 | Recent turns and handoff summary exist structurally. / recent turns 与 handoff summary 结构存在。 | Fast/slow tracks maintain presence continuously. / 快慢双轨持续维持在场状态。 | JOI lacks a canonical co-presence state. / JOI 缺少 canonical co-presence state。 |
| Voice rendering / 语音渲染 | CosyVoice artifact route is separate from memory state. / CosyVoice artifact route 与 memory state 分离。 | Renderer maps psychological state to prosody and pause. / Renderer 把心理状态映射到韵律和停顿。 | JOI has no governed memory-to-prosody bridge. / JOI 没有治理过的 memory-to-prosody bridge。 |
| Evidence / 证据 | Good voice transport evidence; weak memory injection evidence. / 语音传输证据强，memory 注入证据弱。 | Architecture blueprint, not operational evidence. / 是架构蓝图，不是运行证据。 | JOI should instrument before implementing. / JOI 应先补证据再实现。 |

Walla WEM 对 JOI 最有价值的启发不是“直接接入 Walla”，而是把 affective state、relationship continuity、memory retrieval 和 response rendering 分成可治理的层，并为每层提供可审计 evidence。

The most valuable Walla WEM lesson for JOI is not to directly integrate Walla. It is to separate affective state, relationship continuity, memory retrieval, and response rendering into governed layers with auditable evidence at each layer.

## 9. Product Interpretation / 产品侧解释

Owner 觉得 JOI “没有记忆感”是合理反馈。当前系统可能记录了一些 turn 和事件，但这些内容没有可靠进入 LLM 的实际上下文，因此模型仍像只看见当前一句话一样回答。

The Owner's feeling that JOI lacks memory is a valid product signal. The system may record some turns and events, but those contents do not reliably enter the LLM's actual context, so the model can still answer as if it only sees the current sentence.

Owner 觉得 JOI “不够在场”也合理。当前 memory 类型更偏事实和 turn record，而不是 Walla WEM 式的持续 affective/co-presence state；JOI 还没有把“刚才我在陪你测试什么、你为什么焦虑、我应该如何回应”形成受治理的短期心理状态。

The Owner's feeling that JOI is not present enough is also valid. The current memory types are closer to facts and turn records than to a Walla WEM-style continuous affective/co-presence state; JOI has not yet formed a governed short-term psychological state such as "what we were testing, why you are concerned, and how I should respond".

## 10. Product Gates / 产品门槛

| Gate / 门槛 | Required before acceptance / 接受前要求 |
| --- | --- |
| Memory evidence gate / 记忆证据门 | Exports show write, hydrate, retrieval, injection, and provider prompt-use metadata. / 导出显示写入、水合、检索、注入和 provider prompt-use metadata。 |
| Memory quality gate / 记忆质量门 | Controlled tests show relevant recall without over-sharing or false memory. / 控制测试显示相关回忆，且无过度披露或虚假记忆。 |
| Co-presence gate / 在场感门 | JOI can refer to the ongoing task, emotional context, and prior turn intent naturally. / JOI 能自然引用当前任务、情绪上下文和前文意图。 |
| Safety/privacy gate / 安全隐私门 | Sensitive records are filtered by memory firewall and not injected blindly. / 敏感记录经 memory firewall 过滤，不盲目注入。 |
| Voice gate / 语音门 | Memory-informed response must not create excessive latency or unsafe prosody claims. / memory-informed response 不应造成过高延迟或不安全韵律声明。 |

在这些 gate 通过前，不应把 JOI 标记为 product-grade memory/co-presence pass。

Before these gates pass, JOI should not be marked as product-grade memory/co-presence pass.

## 11. Recommended Roadmap / 建议路线图

1. `WP-JOI-MEMORY-EVIDENCE-INSTRUMENTATION-01`：只加 debug/export evidence，记录 memory write/hydrate/retrieve/inject/provider-used 的 bounded metadata，不改变 prompt 行为。

1. `WP-JOI-MEMORY-EVIDENCE-INSTRUMENTATION-01`: add debug/export evidence only, recording bounded metadata for memory write/hydrate/retrieve/inject/provider-used, without changing prompt behavior.

2. `WP-JOI-VOICE-MEMORY-CONTEXT-ASSEMBLY-AUDIT-01`：审计 `MemoryContextForLLM` 的 assembly、过滤、排序、长度边界和 privacy boundary，决定什么可以进入 prompt。

2. `WP-JOI-VOICE-MEMORY-CONTEXT-ASSEMBLY-AUDIT-01`: audit assembly, filtering, ranking, length bounds, and privacy boundaries for `MemoryContextForLLM`, then decide what may enter the prompt.

3. `WP-JOI-MEMORY-RETRIEVAL-QUALITY-BASELINE-01`：用 controlled text-only fixtures 测 recall precision/recency/safety，不跑语音，不引入 provider 行为变化。

3. `WP-JOI-MEMORY-RETRIEVAL-QUALITY-BASELINE-01`: use controlled text-only fixtures to measure recall precision, recency, and safety, without voice testing or provider behavior changes.

4. `WP-JOI-CO-PRESENCE-RESPONSE-EVALUATION-01`：定义 Owner-facing co-presence rubric，区分事实记忆、关系连续性、任务连续性和情绪回应。

4. `WP-JOI-CO-PRESENCE-RESPONSE-EVALUATION-01`: define an Owner-facing co-presence rubric separating factual memory, relationship continuity, task continuity, and emotional response.

5. `WP-JOI-MEMORY-CANONICAL-MODEL-DESIGN-01`：吸收 Walla WEM 的分层思想，设计 JOI 自己的 canonical memory/co-presence state model，不引入 Walla runtime。

5. `WP-JOI-MEMORY-CANONICAL-MODEL-DESIGN-01`: absorb Walla WEM's layered design idea and define JOI's own canonical memory/co-presence state model, without importing Walla runtime.

6. `WP-JOI-MEMORY-RUNTIME-FIX-01`：在 evidence 和 DEC 完成后，才实施最小 prompt-injection / provider-use 修复。

6. `WP-JOI-MEMORY-RUNTIME-FIX-01`: only after evidence and DEC work are complete, implement the smallest prompt-injection / provider-use fix.

推荐下一步先做 evidence instrumentation，而不是直接把 memoryContext 塞进 prompt。否则无法判断未来改善来自正确记忆、错误记忆、prompt 偏置，还是偶然上下文。

The recommended next step is evidence instrumentation, not directly inserting memoryContext into the prompt. Otherwise future improvements cannot be attributed to correct memory, false memory, prompt bias, or incidental context.

## 12. Non-goals / 非目标

本 WP 不实现 memory runtime、不改变 provider prompt、不改变 LLM model/routing、不改变 voice runtime、不增加 endpoint、不改变 WebSocket schema、不接 Unity、不做 R2 streaming、不做 no-headset/noise suppression、不运行 8894 smoke。

This WP does not implement memory runtime, change provider prompts, change LLM model/routing, change voice runtime, add endpoints, change WebSocket schema, connect Unity, implement R2 streaming, implement no-headset/noise suppression, or run 8894 smoke.

本 WP 不把 Walla WEM 作为 JOI 的规范来源。Walla 只作为架构参照；JOI 的 canonical decisions 仍必须通过 `Docs/`、`DECISION_LOG.md`、owner-approved WP 和 repo governance。

This WP does not make Walla WEM a JOI normative source. Walla is only an architecture reference; JOI canonical decisions still require `Docs/`, `DECISION_LOG.md`, owner-approved WPs, and repo governance.

## 13. Final Recommendation / 最终建议

当前 JOI memory 的第一优先级是“证据化 + context assembly 审计”，不是“立即改 prompt”。最可能的主断点是 `MemoryContextForLLM` 已在 orchestrator 层构造，但 `RealLlmProvider` 没有使用它。

The first priority for JOI memory is evidence plus context assembly audit, not immediate prompt changes. The most likely primary break is that `MemoryContextForLLM` is built at the orchestrator layer but unused by `RealLlmProvider`.

建议 Owner 下一步授权 `WP-JOI-MEMORY-EVIDENCE-INSTRUMENTATION-01`。该 WP 应只做可观测性，不改变模型行为；通过后再决定是否进入 memory context assembly DEC 和最小 runtime fix。

The recommended Owner authorization is `WP-JOI-MEMORY-EVIDENCE-INSTRUMENTATION-01`. That WP should only add observability and must not change model behavior; only after it passes should JOI move into a memory context assembly DEC and minimal runtime fix.
