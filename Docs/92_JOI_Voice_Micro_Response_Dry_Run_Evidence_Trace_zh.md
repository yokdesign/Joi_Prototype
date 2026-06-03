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
