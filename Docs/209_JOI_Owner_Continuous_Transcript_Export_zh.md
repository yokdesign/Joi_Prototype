# Doc 209 — JOI Owner Continuous Transcript Export

# Doc 209 — JOI Owner Continuous 转写导出

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/209_JOI_Owner_Continuous_Transcript_Export_zh.md` |
| 状态 / Status | Operational · Implementation Note · Non-frozen |
| WP | `WP-VOICE-OWNER-CONTINUOUS-TRANSCRIPT-EXPORT-IMPLEMENT` |
| Applicable Base | `d05b13a` |
| 日期 / Date | 2026-06-11 |
| 执行端 / Execution side | Win11 Codex -> HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | dev/debug UI implementation · NOT DEC |
| Frozen impact | none |

## 1. 目的 / Purpose

本 WP 为 Owner Continuous 语音测试增加逐 turn 转写导出，使 Owner 和 reviewer 可以直接从导出的 JSON 中查看每轮 ASR 最终转写、partial 转写、Owner 文本字段、JOI 回应文本和播放结束原因，而不需要手动翻 Raw JSON 或 `debug_snapshot.session.turns[]`。

This WP adds per-turn transcript export support for Owner Continuous voice testing so the Owner and reviewers can inspect ASR final text, partial text, Owner text fields, JOI response text, and playback end reason directly from exported JSON instead of manually searching Raw JSON or `debug_snapshot.session.turns[]`.

## 2. 改动 / Changes

`public/debug-console-owner-continuous-voice.js` 新增轻量 `turnTranscripts` 派生账本。模块在收到现有 `debug_snapshot` 时优先从 `payload.session.turns[]` 读取 `userText`、`transcript.text_final`、`transcript.text_partial`、`assistantText`、`status`、`startedAt` 和 `finishedAt`；在下一次 snapshot 尚未到达时，也会从现有 `turn_finished` message 做临时 fallback。

`public/debug-console-owner-continuous-voice.js` now maintains a lightweight derived `turnTranscripts` ledger. When the module receives an existing `debug_snapshot`, it prefers `payload.session.turns[]` for `userText`, `transcript.text_final`, `transcript.text_partial`, `assistantText`, `status`, `startedAt`, and `finishedAt`; before the next snapshot arrives, it can also use the existing `turn_finished` message as a temporary fallback.

Owner Continuous 的既有 `Export log` 为 additive schema：保留 `logs` 与 `playbackRecords`，新增 `turnTranscripts`。Debug Console 还新增一个低风险按钮 `Export transcript`，只导出 `version`、`exportedAt` 和 `turnTranscripts`，用于更快定位长句 ASR 失败。

The existing Owner Continuous `Export log` keeps an additive schema: `logs` and `playbackRecords` remain, and `turnTranscripts` is added. The Debug Console also gains a low-risk `Export transcript` button that exports only `version`, `exportedAt`, and `turnTranscripts` for faster diagnosis of long-utterance ASR failures.

## 3. 导出结构 / Export Shape

新增结构如下。字段名保持稳定，缺失值以空字符串或 `null` 表达，不伪造 runtime 未上报的信息。

The added structure is shown below. Field names are stable; missing values are represented as empty strings or `null`, and runtime information that was not reported is not invented.

```json
{
  "turnTranscripts": [
    {
      "turnId": "turn-1",
      "generation": 1,
      "startedAt": 100,
      "finishedAt": 250,
      "userText": "Owner said text",
      "transcriptTextFinal": "ASR final text",
      "transcriptTextPartial": "ASR partial text",
      "assistantText": "JOI response text",
      "playbackEndReason": "playback_end_natural",
      "status": "completed"
    }
  ]
}
```

## 4. 边界 / Boundaries

本 WP 只改 dev/debug UI 导出面、UI tests、本文档记录、manifest、changelog 和 working notes。不改 server，不改 `debug_snapshot` schema，不改 provider / ASR / TTS，不改 WebSocket schema，不改 runtime readiness，不改 micro-response playback，不改 streaming TTS，不接 Unity，不触 OPC。

This WP changes only the dev/debug UI export surface, UI tests, this implementation record, the manifest, changelog, and working notes. It changes no server code, no `debug_snapshot` schema, no provider / ASR / TTS, no WebSocket schema, no runtime readiness, no micro-response playback, no streaming TTS, does not connect Unity, and does not touch OPC.

## 5. 安全与数据 / Safety and Data

导出内容仅包含文本和元数据。新增 transcript-only export 不包含 raw audio、PCM、base64、audio blob 或音频 URL；既有 Owner Continuous log 保留原有 `playbackRecords` 行为，但新增 `turnTranscripts` 自身不携带音频载荷。

The export contains only text and metadata. The new transcript-only export contains no raw audio, PCM, base64, audio blobs, or audio URLs; the existing Owner Continuous log preserves its current `playbackRecords` behavior, while the added `turnTranscripts` entries themselves carry no audio payload.

## 6. 验证 / Validation

测试覆盖：`turnTranscripts` 会出现在 Owner Continuous log 中；`transcriptTextFinal` 从 snapshot turns 填充；`userText` 与 `assistantText` 在可用时导出；`turn_finished` 可在 snapshot 前提供 fallback；transcript-only export 不包含 raw audio / base64；既有 export buttons 与 owner gate 仍在。

Tests cover that `turnTranscripts` appears in the Owner Continuous log, `transcriptTextFinal` is populated from snapshot turns, `userText` and `assistantText` are exported when available, `turn_finished` can provide a fallback before the next snapshot, transcript-only export contains no raw audio / base64, and the existing export buttons and owner gate remain present.

## 7. 非声明 / Non-claims

本 WP 不声明真实 ASR 质量已改善，不改变 VAD、ASR、LLM、TTS、provider identity 或 runtime contract。它只让已有调试数据更容易被导出和审阅。

This WP does not claim real ASR quality has improved and does not change VAD, ASR, LLM, TTS, provider identity, or the runtime contract. It only makes existing debug data easier to export and review.
