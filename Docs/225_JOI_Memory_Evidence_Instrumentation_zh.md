# JOI Memory Evidence Instrumentation / JOI 记忆证据埋点

| 字段 / Field | 值 / Value |
| --- | --- |
| Status / 状态 | Implementation Record + Runtime Validation Deferred · Frozen Exception DEC-139 |
| WP / 工作包 | `WP-JOI-MEMORY-EVIDENCE-INSTRUMENTATION-01` |
| Baseline / 基线 | `97c789e docs(memory): audit JOI memory against Walla WEM architecture` |
| Date / 日期 | 2026-06-14（UTC+8） |
| Execution side / 执行端 | Win11 Codex -> HIMO-KL-JOI |
| Repo / 仓库 | `/home/agent/Joi_Prototype` |
| Decision class / 决策类别 | Dev/debug instrumentation only · No memory behavior change |
| Related docs / 相关文档 | Docs/219, Docs/220, Docs/221, Docs/222, Docs/223, Docs/224 |

## 1. 目的 / Purpose

本文归档 `WP-JOI-MEMORY-EVIDENCE-INSTRUMENTATION-01`。Doc 224 已经指出：JOI 当前 memory write/retrieve skeleton 存在，voice orchestrator 会构造 `MemoryContextForLLM`，但当前 `RealLlmProvider` 不把 `input.memoryContext` 注入实际 LLM request。

This document archives `WP-JOI-MEMORY-EVIDENCE-INSTRUMENTATION-01`. Doc 224 established that JOI already has a memory write/retrieve skeleton and the voice orchestrator builds `MemoryContextForLLM`, but the current `RealLlmProvider` does not inject `input.memoryContext` into the actual LLM request.

本 WP 只补证据，不修复记忆。它让后续 auto-export 能回答：memory 是否写入、是否检索、context 是否构造、provider 是否收到 context、provider 是否实际用于 prompt。

This WP adds evidence only; it does not fix memory. It lets later auto-export evidence answer whether memory was written, retrieved, assembled into context, handed to the provider, and actually used in the prompt.

## 2. 问题 / Problem

此前四件套只能看到部分 `memory_written` / hydrate / handoff 事件，不能在每个 voice turn 的 `latency.turnTimelines[]` 中直接看到 memory retrieval、context construction 或 provider prompt-use metadata。

The previous four-file bundle could show some `memory_written` / hydrate / handoff events, but it could not show memory retrieval, context construction, or provider prompt-use metadata directly in each voice turn's `latency.turnTimelines[]`.

如果没有这些 evidence，下一步很容易把“JOI 没有记忆感”误判为 ASR/TTS、模型回答风格、或 prompt 强度问题，而不是先确认 memory context 是否进入 provider 边界。

Without this evidence, the next step could easily misclassify weak memory presence as an ASR/TTS issue, model-style issue, or prompt-strength issue before confirming whether memory context even reaches the provider boundary.

## 3. 决策 / Decision

DEC-139 授权一个最小 frozen exception：只允许 `src/orchestrator/duplexOrchestrator.ts` 在既有 `turn_finished.payload.transcript.responseTiming` 内追加 bounded debug-only memory evidence。Debug Console 继续把这些字段映射到既有 `latency.turnTimelines[]`。

DEC-139 authorizes a minimal frozen exception: only `src/orchestrator/duplexOrchestrator.ts` may append bounded debug-only memory evidence inside the existing `turn_finished.payload.transcript.responseTiming`. The Debug Console maps these fields into the existing `latency.turnTimelines[]`.

非冻结 `RealLlmProvider` 记录 provider handoff evidence：它会标明 provider 收到 `memoryContext`，但当前 provider 未把该 context 注入 prompt。该事实是诊断输出，不是行为变更。

The non-frozen `RealLlmProvider` records provider handoff evidence: it marks that the provider received `memoryContext`, while also marking that the current provider did not inject that context into the prompt. This is diagnostic output, not a behavior change.

## 4. 新增证据字段 / Added Evidence Fields

| 字段 / Field | 含义 / Meaning |
| --- | --- |
| `memoryWriteAttempted`, `memoryWriteSucceeded`, `memoryWriteStatus`, `memoryWriteTypes`, `memoryWriteCount` | 中文：当前 turn 是否尝试写 memory、是否成功、写入层类型与数量。<br>English: whether the current turn attempted memory writes, whether they succeeded, and which layers/count were written. |
| `memoryRetrieveAttempted`, `memoryRetrieveStartedAt`, `memoryRetrieveCompletedAt`, `memoryRetrieveDurationMs`, `memoryRetrieveStatus` | 中文：当前 turn 的 memory retrieval / context construction timing evidence。<br>English: timing evidence for memory retrieval and context construction in the current turn. |
| `memoryRetrievedRecentTurnCount`, `memoryRetrievedEpisodicCount`, `memoryRetrievedProfileFactCount`, `memoryHandoffSummaryPresent` | 中文：检索结果计数，不导出完整 memory 内容。<br>English: retrieval-result counts without exporting full memory content. |
| `memoryContextBuilt`, `memoryContextCharLength`, `memoryContextRecentTurnsCount`, `memoryContextEpisodicRecallsCount`, `memoryContextProfileFactsCount`, `memoryContextHandoffSummaryPresent` | 中文：`MemoryContextForLLM` 是否构造、长度与各类条目计数。<br>English: whether `MemoryContextForLLM` was built, with bounded length and per-section counts. |
| `memoryTopPreview` | 中文：最多 80 字符的 bounded preview，用于确认 context 不是空的；不得作为完整 memory export 使用。<br>English: a bounded preview of at most 80 characters to confirm the context is non-empty; it must not be treated as a full memory export. |
| `providerReceivedMemoryContext`, `providerMemoryContextCharLength`, `providerMemoryContextUsedInPrompt`, `providerMemoryInjectionStatus`, `providerMemoryInjectionReason` | 中文：provider 边界证据，明确当前 `RealLlmProvider` 收到 context 但未注入 prompt。<br>English: provider-boundary evidence, explicitly showing that the current `RealLlmProvider` received context but did not inject it into the prompt. |

## 5. 安全与隐私 / Safety And Privacy

本 WP 不导出 raw prompt、完整 memory dump、provider request body、API key、token、base URL、raw audio、PCM、base64 audio 或 audio blob。所有文本 evidence 都是 bounded preview 或长度/计数 metadata。

This WP does not export raw prompts, full memory dumps, provider request bodies, API keys, tokens, base URLs, raw audio, PCM, base64 audio, or audio blobs. All text evidence is either bounded preview or length/count metadata.

本 WP 不改变 prompt、memory injection、memory ranking、memory filtering、provider interface、WebSocket schema、ASR/TTS/LLM behavior、endpointing、registry 或 playback semantics。

This WP changes no prompt, memory injection, memory ranking, memory filtering, provider interface, WebSocket schema, ASR/TTS/LLM behavior, endpointing, registry, or playback semantics.

## 6. 验证 / Validation

新增测试覆盖三条路径：`RealLlmProvider` 收到 `memoryContext` 但不把它写入 request messages；`DuplexOrchestrator` 在 `responseTiming` 中附加 write/retrieve/context/provider-handoff evidence；Debug Console export 把这些字段写入 `latency.turnTimelines[]` 且不导出 raw audio 或 secrets。

New tests cover three paths: `RealLlmProvider` receives `memoryContext` but does not put it into request messages; `DuplexOrchestrator` attaches write/retrieve/context/provider-handoff evidence to `responseTiming`; and the Debug Console export maps these fields into `latency.turnTimelines[]` without exporting raw audio or secrets.

本轮完成 targeted unit tests、build、docs bilingual check、`Docs/DOC_MANIFEST.json` parse、`git diff --check`、以及 `JOI_FROZEN_EXCEPTION=DEC-139_MEMORY_EVIDENCE_INSTRUMENTATION npm run after:verify`。运行时 browser voice smoke 按授权延期。

This round completed targeted unit tests, build, docs bilingual check, `Docs/DOC_MANIFEST.json` parse, `git diff --check`, and `JOI_FROZEN_EXCEPTION=DEC-139_MEMORY_EVIDENCE_INSTRUMENTATION npm run after:verify`. Runtime browser voice smoke is deferred by authorization.

## 7. 非目标 / Non-goals

- 不修复 memory injection，也不把 `memoryContext` 注入 prompt。
  Do not fix memory injection and do not inject `memoryContext` into the prompt.
- 不改变 LLM prompt、model、routing、temperature、max token、provider behavior 或 memory policy。
  Do not change LLM prompt, model, routing, temperature, max tokens, provider behavior, or memory policy.
- 不改变 ASR/TTS、voice runtime、WebSocket schema、endpoint、registry、Unity、R2、AudioWorklet、no-headset 或 noise suppression。
  Do not change ASR/TTS, voice runtime, WebSocket schema, endpoints, registry, Unity, R2, AudioWorklet, no-headset, or noise suppression.
- 不读取或修改 Walla WEM 报告；本 WP 不再使用 Walla WEM 内容。
  Do not read or modify the Walla WEM report; this WP no longer uses Walla WEM content.

## 8. 后续 WP / Follow-up WPs

下一步应在安静环境中另起 `VERIFY-JOI-MEMORY-EVIDENCE-AUTO-EXPORT-SMOKE-01`，只验证 auto-export 中新增字段是否真实可见。该 smoke 不应被解读为 memory quality pass，因为当前 provider 仍明确标记 `providerMemoryContextUsedInPrompt=false`。

The next step should be `VERIFY-JOI-MEMORY-EVIDENCE-AUTO-EXPORT-SMOKE-01` in a quiet environment, validating only whether the new fields are visible in auto-export. That smoke must not be interpreted as a memory-quality pass, because the current provider still explicitly reports `providerMemoryContextUsedInPrompt=false`.

若 evidence 证明 retrieval/context 正常但 provider 未注入，则后续应进入 `WP-JOI-VOICE-MEMORY-CONTEXT-ASSEMBLY-AUDIT-01`，先审计 context filtering/ranking/privacy/length bounds，再单独决定是否进入 prompt injection 实现。

If evidence proves retrieval/context construction is healthy while the provider does not inject it, the next step should be `WP-JOI-VOICE-MEMORY-CONTEXT-ASSEMBLY-AUDIT-01`: audit context filtering, ranking, privacy, and length bounds before separately deciding whether to implement prompt injection.
