# Doc 127 - JOI Voice Micro-response Owner Listening Feedback Record

## 1. 标题 / Title

本文记录 `WP-VOICE-DUPLEX-10M-MICRO-RESPONSE-OWNER-LISTENING-FEEDBACK-RECORD` 的 Owner 听感反馈状态。

This document records the Owner listening feedback state for `WP-VOICE-DUPLEX-10M-MICRO-RESPONSE-OWNER-LISTENING-FEEDBACK-RECORD`.

## 2. 状态 / Status

状态：Owner listening feedback record prepared；Owner listening feedback: pending；Owner acceptance: not claimed。

Status: Owner listening feedback record prepared; Owner listening feedback: pending; Owner acceptance is not claimed.

本 WP 是 feedback record，不是 DEC，不新增功能，不改变 runtime、Debug Console、audio route 或 provider 行为。

This WP is a feedback record. It is not a DEC, adds no functionality, and changes no runtime, Debug Console, audio route, or provider behavior.

## 3. 执行上下文 / Execution Context

执行端：Win11 Codex Goal Mode，经 Remote SSH 到 HIMO-KL-JOI，在 `/home/agent/Joi_Prototype` 进行 docs-only landing。

Execution side: Win11 Codex Goal Mode through Remote SSH to HIMO-KL-JOI, performing docs-only landing in `/home/agent/Joi_Prototype`.

HIMO-KL-JOI repo 仍是工程 source of truth；未直接编辑 Google Drive mirror。

The HIMO-KL-JOI repository remains the engineering source of truth; the Google Drive mirror was not directly edited.

## 4. 基线 / Baseline

本 WP 的起始基线为 `7942154 docs(voice): prepare micro-response owner listening review`。

The starting baseline for this WP is `7942154 docs(voice): prepare micro-response owner listening review`.

该基线对应 10L，已经准备 Owner manual listening review package，并把 acceptance 保持为 pending。

That baseline corresponds to 10L, which prepared the Owner manual listening review package and kept acceptance pending.

## 5. 范围 / Scope

本 WP 只允许新增本 Owner listening feedback record，并更新 `Docs/DOC_MANIFEST.json`、`CHANGELOG.md` 与 `WORKING_ON.md`。

This WP may only add this Owner listening feedback record and update `Docs/DOC_MANIFEST.json`, `CHANGELOG.md`, and `WORKING_ON.md`.

本 WP 不修改 `src/**`、`tests/**`、`public/**`、endpoint、route、WebSocket schema/message、`ClientMessage` / `ServerMessage`、`SessionRecord` / `session.payload`、`DuplexOrchestrator`、provider interface、`CosyVoiceTtsProvider`、artifact/audio route、OPC、Unity、playback、mixer、AEC 或 barge-in path。

This WP changes no `src/**`, `tests/**`, `public/**`, endpoint, route, WebSocket schema/message, `ClientMessage` / `ServerMessage`, `SessionRecord` / `session.payload`, `DuplexOrchestrator`, provider interface, `CosyVoiceTtsProvider`, artifact/audio route, OPC, Unity, playback, mixer, AEC, or barge-in path.

## 6. 被评审能力 / Capability Under Review

被评审能力是：`10D metadata staging -> 10F file staging helper -> 10C safe playback descriptor -> 10H descriptor source -> 10J debug_snapshot diagnostics -> 10G Debug Console manual review UI`。

The capability under review is: `10D metadata staging -> 10F file staging helper -> 10C safe playback descriptor -> 10H descriptor source -> 10J debug_snapshot diagnostics -> 10G Debug Console manual review UI`.

本 WP 记录该能力已准备好进入 Owner 手动听感环节，但实际反馈结果尚未提供。

This WP records that the capability is ready for Owner manual listening, while the actual feedback result has not been provided.

## 7. 端到端链路 / End-to-End Chain

10D 提供 metadata-only review asset staging，输出 stripped safe asset summary，不读音频、不复制音频、不生成音频。

10D provides metadata-only review asset staging, producing stripped safe asset summaries without reading, copying, or generating audio.

10F 提供 dev-only/operator-manual file staging helper，仅在独立 operator flow 中处理 operator-provided retained `.wav`。

10F provides the dev-only/operator-manual file staging helper and handles operator-provided retained `.wav` files only in a separate operator flow.

10C 提供 safe playback descriptor adapter，只生成 future manual UI 可使用的 safe route metadata，不执行 playback。

10C provides the safe playback descriptor adapter. It only creates safe route metadata for a future manual UI and does not execute playback.

10H 提供 descriptor source，把 already-safe evidence 合成为 `micro_response_manual_review_descriptor`。

10H provides the descriptor source, combining already-safe evidence into `micro_response_manual_review_descriptor`.

10J 把 safe descriptor 附加到 `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`，不触发 staging、copying、audio read、playback、OPC、TTS 或 inference。

10J attaches the safe descriptor to `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor` without triggering staging, copying, audio reads, playback, OPC, TTS, or inference.

10G 让 Debug Console 只读渲染 manual review card，支持 absent、disabled、blocked、not-staged 与 ready 状态。

10G lets Debug Console render a read-only manual review card supporting absent, disabled, blocked, not-staged, and ready states.

## 8. 当前反馈状态 / Current Feedback State

Owner 听感反馈：pending。

Owner listening feedback: pending.

Owner 接受状态：not claimed。

Owner acceptance: not claimed.

Owner 拒绝状态：not claimed。

Owner rejection: not claimed.

Owner 阻塞状态：not claimed。

Owner blocked state: not claimed.

原因：本 WP 输入没有提供 explicit Owner listening result。

Reason: no explicit Owner listening result was provided in this WP input.

## 9. Owner 听感证据 / Owner Listening Evidence

Owner 听感证据：not provided。

Owner listening evidence: not provided.

本记录没有音频听感引用、Owner 原话、accepted/rejected/blocker 描述或任何可以证明实际听取已完成的证据。

This record contains no listening quote, Owner statement, accepted/rejected/blocker description, or evidence proving that actual listening was completed.

## 10. 不声明接受的原因 / Reason Acceptance Is Not Claimed

测试通过、build 通过、Debug Console UI 准备好、descriptor chain 成立，都不能替代 Owner 明确反馈。

Passing tests, a passing build, Debug Console UI readiness, and a viable descriptor chain cannot replace explicit Owner feedback.

因此本 WP 只记录 ready-for-listening 状态，不记录 accepted、rejected 或 blocked 结果。

Therefore this WP records only the ready-for-listening state, not an accepted, rejected, or blocked result.

## 11. 现在可以 / Now Can

工程链路现在可以产生并暴露 safe dev-only manual review descriptor。

The engineering chain can now produce and expose a safe dev-only manual review descriptor.

Debug Console 可以渲染 manual review states，包括 absent、disabled、blocked、not-staged 与 ready。

Debug Console can render manual review states, including absent, disabled, blocked, not-staged, and ready.

当 ready descriptor 存在时，Debug Console 可以渲染 manual `<audio controls preload="none">` control。

When a ready descriptor exists, Debug Console can render a manual `<audio controls preload="none">` control.

UI 需要用户手动操作，不会 autoplay，也不会 programmatic `play()`。

The UI requires manual user action, does not autoplay, and does not call programmatic `play()`.

该链路面向 dev-only/manual-review，并已准备进入 Owner 手动听感环节，等待 Owner action。

The chain is dev-only/manual-review oriented and is ready for Owner manual listening, pending Owner action.

## 12. 仍然不能 / Still Cannot

系统不能 runtime-trigger playback，不能 autoplay，不能 programmatic `play()`。

The system cannot runtime-trigger playback, autoplay, or call programmatic `play()`.

系统不能调用 OPC、CosyVoice、TTS 或 inference，不能生成音频，不能访问 `/data/joi-voice-lab/**`。

The system cannot call OPC, CosyVoice, TTS, or inference, cannot generate audio, and cannot access `/data/joi-voice-lab/**`.

系统不能暴露 raw source path、raw destination path、transcript、audio、path、client/server/session payload。

The system cannot expose raw source paths, raw destination paths, transcripts, audio, paths, or client/server/session payloads.

系统不能发送 client-visible runtime playback events，不能驱动 Unity playback，不能实现 mixer、AEC 或 barge-in behavior。

The system cannot send client-visible runtime playback events, drive Unity playback, or implement mixer, AEC, or barge-in behavior.

系统不能证明实际听感评审已完成，除非 Owner 手动确认结果。

The system cannot prove that the actual listening review is complete unless the Owner manually confirms the result.

## 13. Gate 矩阵 / Gate Matrix

`JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED=true` 启用 10D metadata staging helper，只授权 metadata decision，不授权音频读写或 playback。

`JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED=true` enables the 10D metadata staging helper. It authorizes metadata decisions only, not audio reads/writes or playback.

`JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED=true` 启用 10F dev/operator file staging helper，但只适用于独立 operator-provided file staging flow。

`JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED=true` enables the 10F dev/operator file staging helper, but only for a separate operator-provided file staging flow.

`JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true` 启用 dev-only manual playback descriptor boundary，不授权 runtime playback。

`JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true` enables the dev-only manual playback descriptor boundary and does not authorize runtime playback.

`JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true` 允许 dev/manual review descriptor 暴露 safe client-visible audio URL metadata。

`JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true` allows dev/manual review descriptors to expose safe client-visible audio URL metadata.

`JOI_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENABLED=true` 允许 10H source 生成 diagnostics-ready descriptor，并允许 10J snapshot path 附加 safe descriptor。

`JOI_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENABLED=true` allows the 10H source to produce diagnostics-ready descriptors and allows the 10J snapshot path to attach safe descriptors.

`JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` 仍保留给未来 runtime playback DEC；它不是当前 dev-only manual review path 的必需 gate。

`JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` remains reserved for a future runtime playback DEC; it is not required for the current dev-only manual review path.

## 14. 手动听感清单 / Manual Listening Checklist

1. 确认 repo baseline 是 `b25cbb9` 或更高版本；本 10M 文档基线是 `7942154`。
1. Confirm the repo baseline is `b25cbb9` or later; this 10M document baseline is `7942154`.

2. 准备一份 operator-provided retained Owner review `.wav`，放在 Git 外、`/data` 外。
2. Prepare an operator-provided retained Owner review `.wav` outside Git and outside `/data`.

3. 确认 asset 有 explicit approved / Owner-accepted / retained / review-authorized metadata evidence。
3. Confirm that the asset has explicit approved / Owner-accepted / retained / review-authorized metadata evidence.

4. 在 local/dev environment 启用 dev/manual review gates。
4. Enable the dev/manual review gates in a local/dev environment.

5. 只使用 standard local/dev runtime flow，不重启 HIMO 8891，不发送 roadshow signal，不接 OPC。
5. Use only the standard local/dev runtime flow; do not restart HIMO 8891, send roadshow signals, or connect OPC.

6. 当 approved helper path 已标准化时，通过该路径 stage operator-provided file；如果尚未标准化，则记录 gap。
6. When the approved helper path is standardized, stage the operator-provided file through that path; if it is not standardized, record the gap.

7. 通过 existing Debug Console flow 请求或查看 Debug Snapshot。
7. Request or view Debug Snapshot through the existing Debug Console flow.

8. 找到 manual review card。
8. Locate the manual review card.

9. 确认 safe states 可见：absent、disabled、blocked、not-staged、ready。
9. Confirm that the safe states are visible: absent, disabled, blocked, not-staged, and ready.

10. 如果状态是 ready，只能手动点击 audio control。
10. If the state is ready, click the audio control manually only.

11. 确认没有 autoplay。
11. Confirm that there is no autoplay.

12. 确认没有 OPC、TTS 或 inference call。
12. Confirm that there are no OPC, TTS, or inference calls.

13. 确认 UI 没有显示 raw path、`/data`、transcript 或 payload。
13. Confirm that the UI does not show raw paths, `/data`, transcripts, or payloads.

14. 明确记录 Owner result：accepted、rejected with reason、blocked with blocker，或继续 pending。
14. Explicitly record the Owner result: accepted, rejected with reason, blocked with blocker, or still pending.

如果 exact runtime command sequence for staging 尚未标准化，只能记录该事实；不得发明命令。

If the exact runtime command sequence for staging has not been standardized, record that fact only; do not invent commands.

## 15. 安全 Descriptor 字段 / Safe Descriptor Fields

允许字段包括 status、assetId、registryId、safe label、safe category、safe `/audio/tts-audio/micro_response_dev/` playback URL、`devOnly: true`、`manualOnly: true` 与 `clientVisibleAudio: true`。

Allowed fields include status, assetId, registryId, safe label, safe category, safe `/audio/tts-audio/micro_response_dev/` playback URL, `devOnly: true`, `manualOnly: true`, and `clientVisibleAudio: true`.

允许字段还包括 `generatedAudio: false`、`runtimeTriggered: false`、`playbackStarted: false`、safe duration/hash metadata、source-chain sentinels 与 redaction sentinels。

Allowed fields also include `generatedAudio: false`, `runtimeTriggered: false`, `playbackStarted: false`, safe duration/hash metadata, source-chain sentinels, and redaction sentinels.

## 16. 禁止 Descriptor 字段 / Forbidden Descriptor Fields

禁止字段包括 raw source path、raw destination path、`/data/joi-voice-lab/**`、`/data/**`、OPC path、provider payload、raw audio bytes、base64 audio、transcript、prompt/text、`ClientMessage`、`ServerMessage`、`SessionRecord`、`session.payload`、WebSocket payload、full registry metadata blob、stack traces 与 logs。

Forbidden fields include raw source paths, raw destination paths, `/data/joi-voice-lab/**`, `/data/**`, OPC paths, provider payloads, raw audio bytes, base64 audio, transcripts, prompt/text, `ClientMessage`, `ServerMessage`, `SessionRecord`, `session.payload`, WebSocket payloads, full registry metadata blobs, stack traces, and logs.

治理文档中的 redline 字符串是边界说明，不代表这些字段进入 runtime payload 或 UI。

Redline strings in governance documents are boundary statements and do not mean these fields enter runtime payloads or UI.

## 17. 工程验证摘要 / Engineering Validation Summary

10K 已记录工程验证完成：10C adapter、10D staging、10F file staging、10H descriptor source、10J snapshot integration 与 10G UI renderer 的目标测试通过。

10K recorded engineering validation complete: the targeted tests for the 10C adapter, 10D staging, 10F file staging, 10H descriptor source, 10J snapshot integration, and 10G UI renderer passed.

10M 复核这些验证命令以确认链路仍成立，但复核结果仍不能替代 Owner feedback。

10M reruns these validation commands to confirm the chain remains valid, but the validation result still cannot replace Owner feedback.

## 18. 接受状态规则 / Acceptance State Policy

`accepted` 需要 Owner 明确说明手动听取已完成并接受。

`accepted` requires an explicit Owner statement that manual listening was completed and accepted.

`rejected` 需要 Owner 明确说明手动听取已完成并拒绝，同时给出原因。

`rejected` requires an explicit Owner statement that manual listening was completed and rejected, with a reason.

`blocked` 需要 Owner 明确说明手动听取无法完成，并给出 blocker。

`blocked` requires an explicit Owner statement that manual listening could not be completed, with a blocker.

`pending` 用于没有 explicit listening outcome 的场景；本 WP 当前状态就是 pending。

`pending` is used when no explicit listening outcome is provided; this WP currently remains pending.

## 19. Owner 下一步 / Required Owner Next Action

Owner 下一步是在 local/dev review flow 中实际听取 ready manual review asset，并明确给出 accepted、rejected、blocked 或继续 pending 的结果。

The required Owner next action is to listen to the ready manual review asset in the local/dev review flow and explicitly provide accepted, rejected, blocked, or still pending feedback.

如果无法听到音频，应记录具体 blocker，而不是把状态升级为 accepted 或 rejected。

If the audio cannot be heard, the specific blocker should be recorded instead of upgrading the state to accepted or rejected.

## 20. 已知限制 / Known Limitations

本 WP 只记录反馈状态；它不执行听感评审本身。

This WP only records the feedback state; it does not perform the listening review itself.

exact runtime command sequence for staging 尚未在本 WP 中标准化；如果 Owner review 需要该序列，应单独启动小范围 operator-flow WP。

The exact runtime command sequence for staging is not standardized in this WP; if Owner review needs that sequence, a small scoped operator-flow WP should be started separately.

本 WP 不访问 audio binary，不播放音频，不读取 project audio，不访问 `/data/joi-voice-lab/**`。

This WP does not access audio binaries, play audio, read project audio, or access `/data/joi-voice-lab/**`.

## 21. 延后工作 / Deferred Work

实际 Owner feedback 归档延后到 Owner 明确提供结果之后。

Actual Owner feedback archival is deferred until the Owner explicitly provides a result.

runtime-triggered micro-response playback、Unity playback、mixer、AEC、barge-in 与 registry promotion 仍需后续独立 DEC/WP。

Runtime-triggered micro-response playback, Unity playback, mixer, AEC, barge-in, and registry promotion still require later independent DEC/WP work.

## 22. 推荐下一 WP / Recommended Next WP

推荐下一 WP：`WP-VOICE-DUPLEX-10N-MICRO-RESPONSE-OWNER-ACTUAL-LISTENING-RESULT-RECORD`。

Recommended next WP: `WP-VOICE-DUPLEX-10N-MICRO-RESPONSE-OWNER-ACTUAL-LISTENING-RESULT-RECORD`.

该 WP 只应在 Owner 明确提供 accepted、rejected、blocked 或 continued-pending 结果后启动，并归档原话或精确摘要。

That WP should start only after the Owner explicitly provides an accepted, rejected, blocked, or continued-pending result, then archive the exact quote or precise summary.

## 23. 红线 / Redlines

本 WP 不改 `src/**`、`tests/**`、`public/**`、endpoint、route、WebSocket schema/message、`ClientMessage` / `ServerMessage`、`SessionRecord` / `session.payload`、`DuplexOrchestrator`、provider interface、`CosyVoiceTtsProvider` 或 artifact/audio route。

This WP changes no `src/**`, `tests/**`, `public/**`, endpoint, route, WebSocket schema/message, `ClientMessage` / `ServerMessage`, `SessionRecord` / `session.payload`, `DuplexOrchestrator`, provider interface, `CosyVoiceTtsProvider`, or artifact/audio route.

本 WP 不触 OPC、CosyVoice、TTS、inference、audio generation、audio playback、Unity、mixer、AEC、barge-in、roadshow signal、HIMO 8891 restart 或 `/data/joi-voice-lab/**`。

This WP does not touch OPC, CosyVoice, TTS, inference, audio generation, audio playback, Unity, mixer, AEC, barge-in, roadshow signal, HIMO 8891 restart, or `/data/joi-voice-lab/**`.

本 WP 不读取、不提交、不 stage audio/model/binary 文件，不触 Walla WEM untracked report，不直接编辑 Google Drive mirror。

This WP does not read, commit, or stage audio/model/binary files, does not touch the Walla WEM untracked report, and does not directly edit the Google Drive mirror.

本 WP 不臆造 Owner feedback，不声明 accepted、rejected 或 blocked；没有 explicit listening result 时，状态必须保持 pending。

This WP does not invent Owner feedback and does not claim accepted, rejected, or blocked; without an explicit listening result, the state must remain pending.

## 24. 参考 / References

`Docs/118_JOI_Voice_Micro_Response_Playback_Client_Visible_Audio_DEC_zh.md` 记录 10A / DEC-105 的 dev-only manual playback boundary。

`Docs/118_JOI_Voice_Micro_Response_Playback_Client_Visible_Audio_DEC_zh.md` records the 10A / DEC-105 dev-only manual playback boundary.

`Docs/119_JOI_Voice_Micro_Response_Dev_Only_Manual_Playback_Route_Fit_Plan_zh.md` 记录 10B route-fit plan。

`Docs/119_JOI_Voice_Micro_Response_Dev_Only_Manual_Playback_Route_Fit_Plan_zh.md` records the 10B route-fit plan.

`Docs/120_JOI_Voice_Micro_Response_Review_Asset_Staging_DEC_zh.md` 与 `Docs/121_JOI_Voice_Micro_Response_Review_Asset_File_Staging_DEC_zh.md` 记录 10D / 10F staging governance。

`Docs/120_JOI_Voice_Micro_Response_Review_Asset_Staging_DEC_zh.md` and `Docs/121_JOI_Voice_Micro_Response_Review_Asset_File_Staging_DEC_zh.md` record 10D / 10F staging governance.

`Docs/122_JOI_Voice_Micro_Response_Dev_Manual_Review_UI_DEC_zh.md`、`Docs/123_JOI_Voice_Micro_Response_Manual_Review_Descriptor_Source_DEC_zh.md` 与 `Docs/124_JOI_Voice_Micro_Response_Manual_Review_Descriptor_Snapshot_Integration_DEC_zh.md` 记录 10G / 10H / 10J 的 UI、source 与 snapshot integration boundary。

`Docs/122_JOI_Voice_Micro_Response_Dev_Manual_Review_UI_DEC_zh.md`, `Docs/123_JOI_Voice_Micro_Response_Manual_Review_Descriptor_Source_DEC_zh.md`, and `Docs/124_JOI_Voice_Micro_Response_Manual_Review_Descriptor_Snapshot_Integration_DEC_zh.md` record the 10G / 10H / 10J UI, source, and snapshot integration boundaries.

`Docs/125_JOI_Voice_Micro_Response_Manual_Review_Debug_Console_Owner_Validation_zh.md` 记录 10K 的工程验证与 Owner review preparation。

`Docs/125_JOI_Voice_Micro_Response_Manual_Review_Debug_Console_Owner_Validation_zh.md` records the 10K engineering validation and Owner review preparation.

`Docs/126_JOI_Voice_Micro_Response_Owner_Manual_Listening_Review_zh.md` 记录 10L 的 Owner manual listening review package 与 pending acceptance。

`Docs/126_JOI_Voice_Micro_Response_Owner_Manual_Listening_Review_zh.md` records the 10L Owner manual listening review package and pending acceptance.
