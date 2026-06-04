# 主阅读说明 / 92_JOI_Voice_Micro_Response_Dry_Run_Evidence_Trace_zh

> 本文是 `WP-VOICE-DUPLEX-08N-O-MICRO-RESPONSE-DRY-RUN-EVIDENCE-TRACE-GOAL` 的简短说明文档。它解释 08M dry-run scheduler 的 evidence trace primitive；不是 DEC，不授权 runtime/client/playback。

## 主阅读路径双语修复 / Main Reading Path Bilingual Repair (2026-06-04)

### 目的 / Purpose

本文定义 micro-response dry-run evidence trace 的含义：它是 redaction-safe evidence，用于证明 scheduler/policy 做了什么判断，而不是证明 audio 已播放。

This document defines the meaning of the micro-response dry-run evidence trace: it is redaction-safe evidence showing what the scheduler/policy decided, not proof that audio played.

### 范围 / Scope

trace 可以记录 dry-run counters、selected category、selected asset metadata、suppression/delay/gate reasons、policy labels 与 validation status。它不得记录 raw transcript、raw user text、audio bytes、base64 audio、OPC local paths 或 provider logs。

The trace may record dry-run counters, selected category, selected asset metadata, suppression/delay/gate reasons, policy labels, and validation status. It must not record raw transcript, raw user text, audio bytes, base64 audio, OPC local paths, or provider logs.

### 建议 / Recommendation

dry-run evidence 应保持 internal/debug-safe，用于后续 metrics collector 和 read-only observer。它必须清楚标注 no audio playback、no runtime effect 与 no client event。

Dry-run evidence should remain internal/debug-safe for later metrics collectors and read-only observers. It must clearly label no audio playback, no runtime effect, and no client event.

### 红线 / Redlines

本文不授权 playback、runtime scheduling side effect、WebSocket/client event、Unity、endpoint、OPC、inference、audio generation/read、real speech、reference audio、voice clone 或 Git audio binary。

This document authorizes no playback, runtime scheduling side effect, WebSocket/client event, Unity, endpoint, OPC, inference, audio generation/read, real speech, reference audio, voice clone, or Git audio binary.

### 验收 / Validation

验收标准是 trace fields redaction-safe、side-effect flags false、forbidden raw fields absent，并且 future debug display 只能显示 safe summary。

The acceptance criteria are that trace fields are redaction-safe, side-effect flags are false, forbidden raw fields are absent, and future debug display can show only safe summaries.

### 后续 WP / Next WP

后续进入 runtime trace metrics DEC、metrics collector implementation 与 read-only Debug Console observer。

Follow-up work proceeds to runtime trace metrics DEC, metrics collector implementation, and read-only Debug Console observer.

## 状态 / 1. Status

| 字段 / Field | 值 / Value |
| --- | --- |
| File | `Docs/92_JOI_Voice_Micro_Response_Dry_Run_Evidence_Trace_zh.md` |
| WP | `WP-VOICE-DUPLEX-08N-O-MICRO-RESPONSE-DRY-RUN-EVIDENCE-TRACE-GOAL` |
| Status | Operational · Implementation Note · Non-frozen |
| Applicable Base | `fe283be` |
| Scope | internal-only evidence trace |

## 它是什么 / 2. What It Is

Evidence trace 是 08M `MicroResponseDryRunScheduler` decision 的解释层。

它把一次 dry-run decision 转成可读、可测试、可脱敏、可追溯的内部证据链：opportunity -> provider -> mixer -> no-self-trigger -> final scheduler action。

## 它不是什么 / 3. What It Is Not

Evidence trace 不是播放日志，不代表 micro-response runtime 已启用，不代表 audio queue 已接入，不代表 Debug Console / WebSocket / Unity 可以收到 micro-response 事件。

`would_allow` 仍然只是 dry-run 证据，不是播放许可。

## 脱敏 / 4. Redaction

Trace 只保留 metadata：`asset_id`、`registry_id`、`category`、短 `selected_text_label`、final action、reason、telemetry labels、provider/mixer/no-self-trigger summary。

Trace 不保留完整长文本、raw transcript、audio bytes、base64 audio、local audio path、OPC raw logs，且必须显式记录 redaction metadata。

## 未来用途 / 5. Future Use

未来 Debug Console / runtime trace / MTR 可以使用该 trace 解释「如果 micro-response 开启，这一步本来会发生什么」。

任何 runtime 接入、client-visible event、audio playback、WebSocket schema、Unity、AEC/DSP、mixer runtime 仍需单独 DEC / Owner kickoff。

##

Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本文的双语格式覆盖。它不改变本文的 technical conclusion、status、baseline、validation result、artifact status、redlines 或 follow-up WP。

This addendum repairs bilingual format coverage only. It does not change this document's technical conclusion, status, baseline, validation result, artifact status, redlines, or follow-up WP.

### A. 核心含义 / Core Meaning

本文记录 08N/O dry-run evidence trace：trace 是 internal evidence，用于解释 scheduler 会如何判断，而不是 runtime action。

This document records the 08N/O dry-run evidence trace: the trace is internal evidence explaining how the scheduler would decide, not a runtime action.

### B. 边界 / Boundaries

Trace 必须 redaction-safe，不包含 raw transcript、raw audio、OPC path、client event 或 playback assertion。

The trace must remain redaction-safe and contain no raw transcript, raw audio, OPC path, client event, or playback assertion.

### C. 红线 / Redlines

本文仍保持 docs-only / evidence-only / plan-only 边界；除非原文已经明确授权，否则不得把本文内容升级为 runtime behavior、endpoint、WebSocket schema、provider interface、Unity integration、OPC execution、audio generation/read、real speech、reference audio、`prompt_wav`、Git binary 或 Walla WEM touch。

This document keeps its docs-only / evidence-only / plan-only boundary. Unless the original document explicitly authorized it, its content must not be upgraded into runtime behavior, endpoint changes, WebSocket schema changes, provider-interface changes, Unity integration, OPC execution, audio generation/read, real speech, reference audio, `prompt_wav`, Git binaries, or Walla WEM touch.

### D. 后续 / Follow-up

后续 metrics collector / Debug Console observer 只能消费 safe summary。

Later metrics collectors or Debug Console observers may consume only safe summaries.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `micro-response dry-run evidence trace` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `micro-response dry-run evidence trace`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：dry-run trace 只记录 redaction-safe evidence，不证明 audio playback，也不暴露 raw transcript、audio、OPC paths 或 client events。

The stable meaning of this document is that dry-run trace records only redaction-safe evidence; it does not prove audio playback and does not expose raw transcript, audio, OPC paths, or client events.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续 metrics collector 与 debug observer 必须继续把 evidence 与 runtime effect 分开。

Follow-up metrics collectors and debug observers must keep evidence separate from runtime effect.
