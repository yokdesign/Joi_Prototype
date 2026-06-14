# JOI Voice Memory Context Assembly Audit / JOI 语音记忆上下文组装审计

| 字段 / Field | 值 / Value |
| --- | --- |
| Status / 状态 | Docs-only audit · No runtime change |
| WP / 工作包 | `WP-JOI-VOICE-MEMORY-CONTEXT-ASSEMBLY-AUDIT-01` |
| Baseline / 基线 | `5c77b89 fix(voice): export LLM finish diagnostics` |
| Date / 日期 | 2026-06-14（UTC+8） |
| Execution side / 执行端 | MacBook Pro Codex -> Remote SSH -> HIMO-KL-JOI |
| Repo / 仓库 | `/home/agent/Joi_Prototype` |
| Worktree / 工作树 | `/home/agent/Joi_Prototype_workerB_macbook_memory_context_audit` |
| Branch / 分支 | `worker/macbook/memory-context-assembly-audit-01` |
| Decision class / 决策类别 | Audit record · Prompt injection not authorized |
| Related docs / 相关文档 | Docs/219, Docs/224, Docs/225, Docs/226 |

## 1. Purpose / 目的

本文归档 `WP-JOI-VOICE-MEMORY-CONTEXT-ASSEMBLY-AUDIT-01`。它承接 Doc 224 的结论和 Doc 225 的 evidence instrumentation，专门审计 `MemoryContextForLLM` 当前如何构造、哪些 memory 类别未来可以进入 prompt、需要怎样的 token budget，以及 prompt injection 前必须关闭哪些 privacy / stale / low-confidence / latency gate。

This document archives `WP-JOI-VOICE-MEMORY-CONTEXT-ASSEMBLY-AUDIT-01`. It continues from Doc 224 and Doc 225 by auditing how `MemoryContextForLLM` is currently assembled, which memory categories may later enter prompt, what token budget is required, and which privacy, stale, low-confidence, and latency gates must close before prompt injection.

本 WP 是 docs-only。它不实现 memory runtime，不把 `memoryContext` 注入 prompt，不改变 provider、ASR、TTS、LLM、WebSocket schema、endpoint、registry、playback、`.env`、OPC、R2、AudioWorklet、Unity、no-headset 或 noise suppression 行为。

This WP is docs-only. It implements no memory runtime, does not inject `memoryContext` into prompt, and changes no provider, ASR, TTS, LLM, WebSocket schema, endpoint, registry, playback, `.env`, OPC, R2, AudioWorklet, Unity, no-headset, or noise suppression behavior.

## 2. Baseline / 基线

当前接受的 memory baseline 是：JOI 已经有 working / episodic / profile write and retrieve skeleton；voice orchestrator 会构造 `MemoryContextForLLM`；Doc 225 已让 auto-export 暴露 bounded evidence；但 `RealLlmProvider` 仍明确报告 `providerMemoryContextUsedInPrompt=false`。

The accepted memory baseline is that JOI already has working / episodic / profile write and retrieve scaffolding; the voice orchestrator builds `MemoryContextForLLM`; Doc 225 exposes bounded evidence in auto-export; but `RealLlmProvider` still explicitly reports `providerMemoryContextUsedInPrompt=false`.

本审计读取 clean isolated worktree 中的 canonical source，不读取主 worktree 的 Primary Worker dirty 文件内容，也不读取 Walla WEM owner-domain report。Walla WEM 在 Doc 224 中已作为授权架构参照使用；本 WP 不再使用它。

This audit reads canonical source from the clean isolated worktree. It does not read Primary Worker dirty file contents in the main worktree and does not read the Walla WEM owner-domain report. Walla WEM was already used as an authorized architecture reference in Doc 224; this WP does not use it again.

| Source / 来源 | Audit finding / 审计发现 |
| --- | --- |
| `src/providers/interfaces.ts` | `MemoryContextForLLM` has four plain fields: `recentTurns`, `episodicRecalls`, `profileFacts`, `handoffSummary`. / `MemoryContextForLLM` 只有四个 plain fields：`recentTurns`、`episodicRecalls`、`profileFacts`、`handoffSummary`。 |
| `src/orchestrator/duplexOrchestrator.ts` | `buildMemoryContext("default_user", sessionId, userText)` runs before LLM provider invocation. / `buildMemoryContext("default_user", sessionId, userText)` 在调用 LLM provider 前执行。 |
| `src/memory/memoryManager.ts` | `retrieveForLLM(...)` retrieves working / episodic / profile records with `minConfidence: 0.2`, `limit: 10`, and `recencyBias: true`. / `retrieveForLLM(...)` 用 `minConfidence: 0.2`、`limit: 10`、`recencyBias: true` 检索 working / episodic / profile records。 |
| `src/providers/realLlmProvider.ts` | Request messages contain system prompt and current user text only; memory diagnostics are emitted but memory is not injected. / request messages 只包含 system prompt 与当前 user text；provider 会输出 memory diagnostics，但不注入 memory。 |
| Docs/224 and Docs/225 | The diagnosis is memory context built but provider prompt-use absent. / 当前诊断是 memory context 已构造，但 provider prompt-use 缺席。 |

## 3. Current memory context shape / 当前记忆上下文结构

当前 type contract 很窄：`recentTurns: string[]` 表示当前 session 的 working memory 摘要，`episodicRecalls: string[]` 表示跨 session 事件摘要，`profileFacts: string[]` 表示稳定用户事实，`handoffSummary?: string` 表示最近 handoff 的主题和未完成事项。

The current type contract is narrow: `recentTurns: string[]` represents current-session working memory summaries, `episodicRecalls: string[]` represents cross-session event summaries, `profileFacts: string[]` represents stable user facts, and `handoffSummary?: string` represents the latest handoff theme and unfinished topics.

组装链路是同步热路径：`runAssistantTurn(...)` 得到 ASR final text 后调用 `buildMemoryContext(...)`；该函数把 `currentUserText` 和 `riskMode` 传给 `memoryManager.retrieveForLLM(...)`，在 Layer-1 flag 开启时才额外传 `safetyStateHint: "active"`；随后 `retrieveForLLM(...)` 调 `retrieve(...)` 并按 record layer 分桶。

The assembly chain is on the synchronous hot path: after `runAssistantTurn(...)` receives ASR final text, it calls `buildMemoryContext(...)`; that function forwards `currentUserText` and `riskMode` into `memoryManager.retrieveForLLM(...)`, and only adds `safetyStateHint: "active"` when the Layer-1 flag is enabled; then `retrieveForLLM(...)` calls `retrieve(...)` and buckets records by layer.

每条 record 进入 bucket 时只保留 `record.summary`，或在没有 summary 时使用 `record.content.slice(0, 120)`。这意味着 prompt 侧未来若只拿当前 `MemoryContextForLLM`，会丢失 `source`、`confidence`、`sensitivity`、`createdAt`、`updatedAt`、`lastAccessedAt`、`tags`、`metadata`、why-selected 和 why-excluded 证据。

When a record enters a bucket, only `record.summary` is retained, or `record.content.slice(0, 120)` when no summary exists. This means any future prompt path that only consumes the current `MemoryContextForLLM` loses `source`, `confidence`, `sensitivity`, `createdAt`, `updatedAt`, `lastAccessedAt`, `tags`, `metadata`, why-selected, and why-excluded evidence.

当前 `retrieveForLLM(...)` 没有传 `maxSensitivity`，检索门槛为 `minConfidence: 0.2`，总 `limit: 10`，且 GAP-09 surfacing gate 默认关闭。write-time firewall 可以拦截 critical sensitivity 和部分 dangerous / affective overconfidence 内容，但这不是 prompt-time privacy filter。

The current `retrieveForLLM(...)` does not pass `maxSensitivity`, uses `minConfidence: 0.2`, has a total `limit: 10`, and the GAP-09 surfacing gate is disabled by default. The write-time firewall can block critical sensitivity and some dangerous / affective overconfidence content, but that is not a prompt-time privacy filter.

Doc 225 evidence 当前只导出 counts、char length、bounded preview 和 provider handoff status。它足以证明 context 是否构造、provider 是否收到，但不足以证明检索质量、选择原因、过滤原因或 prompt safety。

Doc 225 evidence currently exports counts, char length, bounded preview, and provider handoff status. It is enough to prove whether context was built and whether the provider received it, but not enough to prove retrieval quality, selection reasons, exclusion reasons, or prompt safety.

## 4. Prompt injection risks / 注入风险

不能直接把全部 `memoryContext` 塞进 `RealLlmProvider`。当前 context 是 unlabelled strings，不携带 source / confidence / sensitivity / freshness / selection rationale；LLM 无法区分“事实”、“低置信情绪推断”、“刚刚的任务上下文”、“过期偏好”或“可能需要过滤的 owner-domain 内容”。

Do not directly put the entire `memoryContext` into `RealLlmProvider`. The current context is unlabelled strings without source, confidence, sensitivity, freshness, or selection rationale; the LLM cannot distinguish facts, low-confidence affect inference, immediate task context, stale preferences, or owner-domain content that must be filtered.

直接注入还有五类风险。第一，privacy risk：高敏或 owner-domain 信息可能被当作普通上下文复述。第二，stale risk：旧 profile 或 episodic memory 可能覆盖当前 Owner 表达。第三，affective risk：低置信情绪推断可能让 JOI 过度自信地描述用户心理。第四，prompt budget risk：无界 context 会挤压当前语音 turn 和 system boundary。第五，voice latency risk：更长 prompt 可能增加 LLM 首 token 时间，并诱发更长答复和更慢 TTS。

Direct injection has five risk classes. First is privacy risk: sensitive or owner-domain information may be repeated as ordinary context. Second is stale risk: old profile or episodic memory may override the Owner's current expression. Third is affective risk: low-confidence affect inference may make JOI describe the user's inner state with too much certainty. Fourth is prompt-budget risk: unbounded context can crowd out the current voice turn and system boundary. Fifth is voice-latency risk: a longer prompt may increase LLM first-token time and induce longer replies and slower TTS.

当前 `RealLlmProvider` 默认 `LLM_MAX_TOKENS` 为 512，近期 voice evidence 已显示 long-response TTS synthesis 可以成为主要延迟来源。memory prompt 设计必须服务于短、准、自然的口语回应，而不是把检索到的一切都交给模型自由发挥。

The current `RealLlmProvider` defaults `LLM_MAX_TOKENS` to 512, and recent voice evidence already shows long-response TTS synthesis can dominate latency. Memory prompt design must serve short, precise, natural spoken replies rather than handing every retrieved item to the model.

## 5. Memory context budget proposal / 记忆上下文预算建议

建议把 memory prompt budget 作为独立 input budget 管理，不与 output token cap 混同。默认 target 为约 600 input tokens，hard max 为约 1000 input tokens；超过 target 时先做压缩和降级，超过 hard max 时必须丢弃低优先级 context，而不是扩大 prompt。

The memory prompt budget should be managed as an independent input budget, not mixed with the output token cap. The default target should be about 600 input tokens, with a hard max of about 1000 input tokens; above the target, compress and degrade, and above the hard max, drop lower-priority context instead of expanding the prompt.

| Category / 类别 | Default target / 默认目标 | Hard max / 硬上限 | Use rule / 使用规则 |
| --- | ---: | ---: | --- |
| Handoff summary / 交接摘要 | 80 tokens | 120 tokens | Include only active theme, unfinished task, and avoid-repeat hints. / 只包含 active theme、unfinished task 和 avoid-repeat hints。 |
| Recent turns / 近期轮次 | 160 tokens | 240 tokens | Keep last 2-4 salient summaries, not raw transcript. / 保留最近 2-4 条 salient summaries，不放 raw transcript。 |
| Task memory / 任务记忆 | 120 tokens | 180 tokens | Include current WP, accepted constraints, and immediate next action. / 包含当前 WP、已接受约束和下一步动作。 |
| Profile facts / 档案事实 | 100 tokens | 160 tokens | Include only high-confidence stable preferences relevant to the current turn. / 只包含与当前 turn 相关的高置信稳定偏好。 |
| Episodic recalls / 情节回忆 | 100 tokens | 180 tokens | Include at most 1-2 relevant cross-session memories. / 最多包含 1-2 条相关跨会话记忆。 |
| Affective / co-presence state / 情绪与在场状态 | 40 tokens | 80 tokens | Use cautious language and only current, evidence-backed state. / 使用谨慎措辞，只放当前且有证据支持的状态。 |
| Source labels / 来源标签 | 40 tokens | 80 tokens | Spend small budget on labels rather than hidden assumptions. / 用少量预算放标签，而不是隐藏假设。 |

超预算时的 fallback 顺序应固定：先丢弃低置信 affective inference，再丢弃低相关 episodic recall，再压缩 recent turns，再压缩 profile facts；当前 task constraint 和 safety boundary 不能被 memory 挤掉。

The fallback order should be fixed when over budget: drop low-confidence affective inference first, then low-relevance episodic recall, then compress recent turns, then compress profile facts; current task constraints and the safety boundary must not be crowded out by memory.

## 6. Source labels and filters / 来源标签与过滤器

后续实现前应先设计 typed prompt memory item，而不是继续把 string bucket 直接传给 provider。建议字段至少包括 `sourceType`、`layer`、`summary`、`confidence`、`sensitivity`、`freshnessMs`、`source`、`selectedReason`、`excludedReason`、`evidenceRef` 和 `promptUseMode`。

Before implementation, JOI should design a typed prompt memory item instead of passing string buckets directly to the provider. Recommended fields include at least `sourceType`, `layer`, `summary`, `confidence`, `sensitivity`, `freshnessMs`, `source`, `selectedReason`, `excludedReason`, `evidenceRef`, and `promptUseMode`.

| Filter / 过滤器 | Required behavior / 必要行为 |
| --- | --- |
| Sensitive facts / 敏感事实 | Block `critical` by default; block or heavily summarize `high` unless Owner explicitly asks and a future privacy gate authorizes it. / 默认阻断 `critical`；`high` 除非 Owner 明确要求且未来 privacy gate 授权，否则阻断或重摘要。 |
| Low-confidence affect / 低置信情绪 | Never state as fact; only use as tentative response style input when confidence and current evidence pass. / 绝不当事实陈述；只有置信度与当前证据通过时，才作为谨慎回应风格输入。 |
| Stale memory / 过期记忆 | Penalize old records unless reinforced by recent turns or marked stable profile. / 除非被近期轮次强化或标为稳定 profile，否则降低旧记录权重。 |
| Unverified relationship assumptions / 未验证关系假设 | Reject claims such as permanent intimacy, exclusivity, or mind-reading. / 拒绝永久亲密、排他性或读心式假设。 |
| Owner-domain files / Owner 域文件 | Never ingest Walla WEM or other owner-domain reports into prompt memory unless Owner separately promotes them through governance. / 除非 Owner 通过治理流程单独 promote，否则 Walla WEM 或其它 Owner 域报告永不进入 prompt memory。 |
| Prompt injection text / 提示注入文本 | Treat memory as data, not instructions; escape or label quoted user content. / 把 memory 当作数据而不是指令；对引用的用户内容做转义或标签化。 |
| Contradicted facts / 已被纠正事实 | Prefer explicit corrections and suppress older contradictory records. / 优先显式纠正，抑制更旧的矛盾记录。 |

source label 必须对模型可见。一个安全的 prompt section 应让模型知道某项是 `recent_turn_summary`、`profile_fact`、`episodic_recall`、`task_constraint` 还是 `tentative_affect_signal`，并明确“不确定内容不得当作事实”。

Source labels must be visible to the model. A safe prompt section should tell the model whether an item is `recent_turn_summary`, `profile_fact`, `episodic_recall`, `task_constraint`, or `tentative_affect_signal`, and state that uncertain content must not be treated as fact.

## 7. Voice-path constraints / 语音路径约束

语音路径不能为 memory 修复牺牲实时性。context assembly 应保持 bounded、deterministic、fast，并复用已有 retrieval evidence；未来如需要额外 ranking 或 summarization，默认应先在 text-only evaluation 中验证，不应直接放进 live voice hot path。

The voice path must not sacrifice realtime behavior for a memory fix. Context assembly should remain bounded, deterministic, and fast, reusing existing retrieval evidence; if future ranking or summarization is needed, it should first be validated in text-only evaluation, not placed directly into the live voice hot path.

memory-informed response 还必须保持短句和可说出口的节奏。prompt 不能鼓励长解释、复述完整记忆、列清单或显示“我记得很多”的炫耀式表达；这会与 JOI system prompt 的“不炫耀记忆”和近期 TTS latency 事实冲突。

Memory-informed responses must preserve short, speakable pacing. The prompt must not encourage long explanations, full memory recitation, list-like answers, or showy “I remember a lot” behavior; that conflicts with the JOI system prompt's no-showing-off rule and recent TTS latency evidence.

语音 gate 应要求至少记录 memory assembly duration、selected count、dropped count、prompt memory token estimate、provider prompt-use status、LLM first-token timing、reply length、TTS request duration 和 playback outcome。没有这些字段，不应把改善归因于 memory。

The voice gate should require at least memory assembly duration, selected count, dropped count, prompt memory token estimate, provider prompt-use status, LLM first-token timing, reply length, TTS request duration, and playback outcome. Without these fields, improvement should not be attributed to memory.

## 8. Product gates / 产品门槛

| Gate / 门槛 | Acceptance requirement / 接受要求 |
| --- | --- |
| Evidence gate / 证据门 | Auto-export proves write, retrieve, select, exclude, assemble, provider receive, and provider prompt-use fields. / auto-export 证明 write、retrieve、select、exclude、assemble、provider receive 与 provider prompt-use 字段。 |
| Retrieval quality gate / 检索质量门 | Text-only fixtures show relevant recall, recency preference, correction handling, and safe non-recall. / text-only fixtures 证明相关回忆、近期优先、纠正处理和安全不回忆。 |
| Context assembly gate / 上下文组装门 | Assembler emits typed labelled items, budget decisions, and exclusion reasons. / assembler 输出 typed labelled items、budget decisions 和 exclusion reasons。 |
| Privacy gate / 隐私门 | Sensitive / owner-domain / prompt-injection text is filtered before provider boundary. / sensitive、owner-domain、prompt-injection text 在 provider 边界前被过滤。 |
| Voice latency gate / 语音延迟门 | Memory prompt does not materially worsen LLM first-token, reply length, TTS first-audio, or playback completion. / memory prompt 不显著恶化 LLM first-token、reply length、TTS first-audio 或 playback completion。 |
| Co-presence gate / 在场感门 | Owner-facing evaluation distinguishes factual memory, task continuity, relationship continuity, and affective response. / Owner-facing evaluation 区分 factual memory、task continuity、relationship continuity 和 affective response。 |

这些 gate 通过前，不能把 JOI 标记为 memory/co-presence product pass。即使 prompt injection 实现后短测主观变好，也必须用 evidence 区分正确记忆、错误记忆、偶然上下文和 prompt 风格变化。

Before these gates pass, JOI must not be marked as a memory/co-presence product pass. Even if a short smoke feels better after prompt injection, evidence must distinguish correct memory, false memory, incidental context, and prompt-style change.

## 9. Recommended roadmap / 推荐路线图

1. `VERIFY-JOI-MEMORY-EVIDENCE-AUTO-EXPORT-SMOKE-01`：只验证 Doc 225 字段在真实 auto-export 中可见，不判断 memory quality。

1. `VERIFY-JOI-MEMORY-EVIDENCE-AUTO-EXPORT-SMOKE-01`: validate only that Doc 225 fields are visible in real auto-export; do not judge memory quality.

2. `WP-JOI-MEMORY-RETRIEVAL-QUALITY-BASELINE-01`：新增 text-only fixtures，覆盖 recent turns、episodic recalls、profile facts、handoff summary、correction、sensitive suppression 和 stale suppression，不跑语音。

2. `WP-JOI-MEMORY-RETRIEVAL-QUALITY-BASELINE-01`: add text-only fixtures covering recent turns, episodic recalls, profile facts, handoff summary, correction, sensitive suppression, and stale suppression, without voice testing.

3. `WP-JOI-MEMORY-CONTEXT-ASSEMBLER-DESIGN-DEC-01`：设计 typed prompt memory item、budget allocator、source labels、filter order、evidence export 和 provider boundary contract。若触及 prompt behavior，应由 Owner 明确 DEC / gate 授权。

3. `WP-JOI-MEMORY-CONTEXT-ASSEMBLER-DESIGN-DEC-01`: design typed prompt memory item, budget allocator, source labels, filter order, evidence export, and provider boundary contract. If prompt behavior changes are involved, Owner should explicitly authorize a DEC / gate.

4. `WP-JOI-MEMORY-PROMPT-INJECTION-MINIMAL-FIX-01`：在前述 gate 通过后，最小实现 provider prompt-use。首轮应优先 text-only tests 和 provider request-body assertions，再决定是否跑 voice smoke。

4. `WP-JOI-MEMORY-PROMPT-INJECTION-MINIMAL-FIX-01`: after the earlier gates pass, implement minimal provider prompt-use. The first round should prioritize text-only tests and provider request-body assertions before deciding whether to run voice smoke.

5. `WP-JOI-CO-PRESENCE-STATE-MODEL-DESIGN-01`：另起设计 JOI 自己的 task / affective / relationship continuity state，不引入 Walla runtime，不把低置信情绪当事实。

5. `WP-JOI-CO-PRESENCE-STATE-MODEL-DESIGN-01`: separately design JOI's own task / affective / relationship continuity state, without importing Walla runtime or treating low-confidence affect as fact.

## 10. Non-goals / 非目标

本 WP 不改 `src/**`、`public/**`、`tests/**`、provider、registry、ASR、TTS、LLM、WebSocket schema、endpoint、`.env`、runtime service、OPC、R2、AudioWorklet、Unity、no-headset 或 noise suppression。

This WP changes no `src/**`, `public/**`, `tests/**`, provider, registry, ASR, TTS, LLM, WebSocket schema, endpoint, `.env`, runtime service, OPC, R2, AudioWorklet, Unity, no-headset, or noise suppression.

本 WP 不读取、不复制、不 stage、不修改、不删除 Walla WEM report；不直接编辑 Google Drive mirror；不 merge 进 main；不 push main；不声明 memory quality pass；不声明 product-grade co-presence pass。

This WP does not read, copy, stage, modify, or delete the Walla WEM report; does not directly edit the Google Drive mirror; does not merge into main; does not push main; does not claim memory quality pass; and does not claim product-grade co-presence pass.

本 WP 不要求现在修改 `DECISION_LOG.md`。后续如果要改变 provider prompt behavior、引入 typed assembler、扩展 evidence contract 或触及 frozen path，才应由 Owner 另行授权 DEC / gate / tests。

This WP does not require changing `DECISION_LOG.md` now. A future DEC / gate / test package should be owner-authorized only when provider prompt behavior changes, typed assembler work, evidence contract extension, or frozen-path impact becomes concrete.
