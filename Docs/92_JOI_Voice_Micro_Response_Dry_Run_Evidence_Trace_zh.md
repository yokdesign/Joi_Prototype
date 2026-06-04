# 92_JOI_Voice_Micro_Response_Dry_Run_Evidence_Trace_zh

> 本文是 `WP-VOICE-DUPLEX-08N-O-MICRO-RESPONSE-DRY-RUN-EVIDENCE-TRACE-GOAL` 的简短说明文档。它解释 08M dry-run scheduler 的 evidence trace primitive；不是 DEC，不授权 runtime/client/playback。

## 1. Status

| 字段 / Field | 值 / Value |
| --- | --- |
| File | `Docs/92_JOI_Voice_Micro_Response_Dry_Run_Evidence_Trace_zh.md` |
| WP | `WP-VOICE-DUPLEX-08N-O-MICRO-RESPONSE-DRY-RUN-EVIDENCE-TRACE-GOAL` |
| Status | Operational · Implementation Note · Non-frozen |
| Applicable Base | `fe283be` |
| Scope | internal-only evidence trace |

## 2. What It Is

Evidence trace 是 08M `MicroResponseDryRunScheduler` decision 的解释层。

它把一次 dry-run decision 转成可读、可测试、可脱敏、可追溯的内部证据链：opportunity -> provider -> mixer -> no-self-trigger -> final scheduler action。

## 3. What It Is Not

Evidence trace 不是播放日志，不代表 micro-response runtime 已启用，不代表 audio queue 已接入，不代表 Debug Console / WebSocket / Unity 可以收到 micro-response 事件。

`would_allow` 仍然只是 dry-run 证据，不是播放许可。

## 4. Redaction

Trace 只保留 metadata：`asset_id`、`registry_id`、`category`、短 `selected_text_label`、final action、reason、telemetry labels、provider/mixer/no-self-trigger summary。

Trace 不保留完整长文本、raw transcript、audio bytes、base64 audio、local audio path、OPC raw logs，且必须显式记录 redaction metadata。

## 5. Future Use

未来 Debug Console / runtime trace / MTR 可以使用该 trace 解释「如果 micro-response 开启，这一步本来会发生什么」。

任何 runtime 接入、client-visible event、audio playback、WebSocket schema、Unity、AEC/DSP、mixer runtime 仍需单独 DEC / Owner kickoff。

## Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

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
