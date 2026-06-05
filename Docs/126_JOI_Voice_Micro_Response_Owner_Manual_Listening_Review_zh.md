# Doc 126 - JOI Voice Micro-response Owner Manual Listening Review

## 1. 标题 / Title

本文记录 `WP-VOICE-DUPLEX-10L-MICRO-RESPONSE-OWNER-MANUAL-LISTENING-REVIEW` 的 Owner 手动听感评审包。

This document records the Owner manual listening review package for `WP-VOICE-DUPLEX-10L-MICRO-RESPONSE-OWNER-MANUAL-LISTENING-REVIEW`.

## 2. 状态 / Status

状态：Owner manual listening review package prepared；Owner manual listening acceptance: pending。

Status: Owner manual listening review package prepared; Owner manual listening acceptance: pending.

本 WP 是 review record / acceptance package，不是 DEC，不实现 runtime playback，不改变 10A 到 10K 的技术结论。

This WP is a review record and acceptance package. It is not a DEC, implements no runtime playback, and changes none of the 10A through 10K technical conclusions.

## 3. 执行上下文 / Execution Context

执行端：Win11 Codex Goal Mode，经 Remote SSH 到 HIMO-KL-JOI，在 `/home/agent/Joi_Prototype` 进行 docs-only landing。

Execution side: Win11 Codex Goal Mode through Remote SSH to HIMO-KL-JOI, performing docs-only landing in `/home/agent/Joi_Prototype`.

HIMO-KL-JOI repo 仍是工程 source of truth；未直接编辑 Google Drive mirror。

The HIMO-KL-JOI repository remains the engineering source of truth; the Google Drive mirror was not directly edited.

## 4. 基线 / Baseline

本 WP 的起始基线为 `a955fd1 docs(voice): validate micro-response manual review console`。

The starting baseline for this WP is `a955fd1 docs(voice): validate micro-response manual review console`.

该基线对应 10K，已经完成 dev-only manual review chain 的工程验证，并明确未声明 Owner acceptance。

That baseline corresponds to 10K, which completed engineering validation for the dev-only manual review chain and explicitly did not claim Owner acceptance.

## 5. 范围 / Scope

本 WP 只允许新增本 Owner manual listening review 文档，并更新 `Docs/DOC_MANIFEST.json`、`CHANGELOG.md` 与 `WORKING_ON.md`。

This WP may only add this Owner manual listening review document and update `Docs/DOC_MANIFEST.json`, `CHANGELOG.md`, and `WORKING_ON.md`.

本 WP 不修改 `src/**`、`tests/**`、`public/**`、endpoint、route、WebSocket schema/message、`ClientMessage` / `ServerMessage`、`SessionRecord` / `session.payload`、`DuplexOrchestrator`、provider、audio route、OPC、Unity、playback、mixer、AEC 或 barge-in path。

This WP changes no `src/**`, `tests/**`, `public/**`, endpoint, route, WebSocket schema/message, `ClientMessage` / `ServerMessage`, `SessionRecord` / `session.payload`, `DuplexOrchestrator`, provider, audio route, OPC, Unity, playback, mixer, AEC, or barge-in path.

## 6. 被评审能力 / Capability Under Review

被评审能力是：`10D metadata staging -> 10F file staging helper -> 10C safe playback descriptor -> 10H descriptor source -> 10J debug_snapshot diagnostics -> 10G Debug Console manual review UI`。

The capability under review is: `10D metadata staging -> 10F file staging helper -> 10C safe playback descriptor -> 10H descriptor source -> 10J debug_snapshot diagnostics -> 10G Debug Console manual review UI`.

本 WP 只记录该能力是否已经准备好供 Owner 手动听感评审，不把工程验证等同于听感接受。

This WP only records whether that capability is ready for Owner manual listening review. It does not treat engineering validation as listening acceptance.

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

## 8. 现在可以 / Now Can

工程链路现在可以从 already-safe staged asset evidence 生成 safe manual review descriptor。

The engineering chain can now produce a safe manual review descriptor from already-safe staged asset evidence.

Debug Console 现在可以显示 manual review states，包括 absent、disabled、blocked、not-staged 与 ready。

Debug Console can now display manual review states, including absent, disabled, blocked, not-staged, and ready.

当 ready descriptor 存在时，Debug Console 可以渲染 manual `<audio controls preload="none">` control。

When a ready descriptor exists, Debug Console can render a manual `<audio controls preload="none">` control.

该控件需要用户手动点击；它不会 autoplay，也不会 programmatic `play()`。

The control requires a manual user click; it does not autoplay and does not call programmatic `play()`.

该链路面向 dev-only/manual-review，不是 runtime micro-response playback。

The chain is dev-only/manual-review oriented and is not runtime micro-response playback.

## 9. 仍然不能 / Still Cannot

系统不能 runtime-trigger playback，不能 autoplay，不能 programmatic `play()`。

The system cannot runtime-trigger playback, autoplay, or call programmatic `play()`.

系统不能调用 OPC、CosyVoice、TTS 或 inference，不能生成音频，不能访问 `/data/joi-voice-lab/**`。

The system cannot call OPC, CosyVoice, TTS, or inference, cannot generate audio, and cannot access `/data/joi-voice-lab/**`.

系统不能暴露 raw source path、raw destination path、transcript、audio、path、client/server/session payload。

The system cannot expose raw source paths, raw destination paths, transcripts, audio, paths, or client/server/session payloads.

系统不能发送 client-visible runtime playback events，不能驱动 Unity playback，不能实现 mixer、AEC 或 barge-in behavior。

The system cannot send client-visible runtime playback events, drive Unity playback, or implement mixer, AEC, or barge-in behavior.

系统不能证明 Owner 已经听过；只有 Owner 在本 WP 或后续 WP 中明确确认后，才可以记录 accepted 或 rejected。

The system cannot prove that the Owner has listened; accepted or rejected may be recorded only after explicit Owner confirmation in this WP or a later WP.

## 10. Gate 矩阵 / Gate Matrix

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

## 11. 手动听感前置条件 / Manual Listening Preconditions

Owner review asset 必须是 operator-provided retained `.wav`，放在 Git 外、`/data` 外，并具有 explicit approved / Owner-accepted / retained / review-authorized metadata evidence。

The Owner review asset must be an operator-provided retained `.wav` outside Git and outside `/data`, with explicit approved / Owner-accepted / retained / review-authorized metadata evidence.

手动评审必须使用 local/dev environment；不得为了本 WP 重启 HIMO 8891、发送 roadshow signal、调用 OPC、调用 TTS 或运行 inference。

Manual review must use a local/dev environment; this WP must not restart HIMO 8891, send roadshow signals, call OPC, call TTS, or run inference.

如果 exact runtime command sequence for staging 尚未标准化，则只能记录该缺口，不得发明命令。

If the exact runtime command sequence for staging has not been standardized, the gap must be recorded and commands must not be invented.

## 12. 手动听感评审步骤 / Manual Listening Review Steps

1. 确认 repo baseline 是 `b25cbb9` 或更高版本；本 10L 文档基线是 `a955fd1`。
1. Confirm the repo baseline is `b25cbb9` or later; this 10L document baseline is `a955fd1`.

2. 准备一份 operator-provided retained Owner review `.wav`，放在 Git 外、`/data` 外。
2. Prepare an operator-provided retained Owner review `.wav` outside Git and outside `/data`.

3. 确认 asset 有 explicit approved / Owner-accepted / retained / review-authorized metadata evidence。
3. Confirm that the asset has explicit approved / Owner-accepted / retained / review-authorized metadata evidence.

4. 在 local/dev environment 启用 dev/manual review gates。
4. Enable the dev/manual review gates in a local/dev environment.

5. 只使用 standard local/dev runtime flow，不重启 HIMO 8891，不发送 roadshow signal，不接 OPC。
5. Use only the standard local/dev runtime flow; do not restart HIMO 8891, send roadshow signals, or connect OPC.

6. 当 approved helper path 已标准化时，通过该路径 stage operator-provided file；如果尚未标准化，则记录 blocked/gap。
6. When the approved helper path is standardized, stage the operator-provided file through that path; if it is not standardized, record the blocked/gap state.

7. 通过 existing Debug Console flow 请求或查看 Debug Snapshot。
7. Request or view Debug Snapshot through the existing Debug Console flow.

8. 找到 manual review card。
8. Locate the manual review card.

9. 确认 safe states 可见：absent、disabled、blocked、not-staged、ready。
9. Confirm that the safe states are visible: absent, disabled, blocked, not-staged, and ready.

10. 如果状态是 ready，只能手动点击 audio control。
10. If the state is ready, click the audio control manually only.

11. 确认没有 autoplay，也没有 programmatic `play()`。
11. Confirm that there is no autoplay and no programmatic `play()`.

12. 确认没有 OPC、TTS 或 inference call。
12. Confirm that there are no OPC, TTS, or inference calls.

13. 确认 UI 没有显示 raw path、`/data`、transcript 或 payload。
13. Confirm that the UI does not show raw paths, `/data`, transcripts, or payloads.

14. 记录 Owner acceptance、rejection 或 blocked reason。
14. Record Owner acceptance, rejection, or blocked reason.

## 13. 接受状态 / Acceptance State

Owner manual listening acceptance: pending。

Owner manual listening acceptance: pending.

原因：本 WP 输入没有提供 explicit Owner listening result。

Reason: this WP input did not provide an explicit Owner listening result.

## 14. 接受证据 / Acceptance Evidence

Owner listening evidence: not provided。

Owner listening evidence: not provided.

测试通过、build 通过、Debug Console UI 存在、descriptor chain 成立，均不能作为 Owner accepted 的证据。

Passing tests, a passing build, the presence of Debug Console UI, and a viable descriptor chain are not evidence of Owner acceptance.

## 15. Pending 时 Owner 下一步 / Owner Next Action When Pending

Owner 下一步是在 local/dev review flow 中实际听取 ready manual review asset，并明确给出 accepted、rejected 或 blocked 结论。

The Owner's next action is to actually listen to the ready manual review asset in the local/dev review flow and explicitly provide accepted, rejected, or blocked feedback.

如果 Owner 无法听到音频，应记录具体 blocker，而不是把状态升级为 accepted 或 rejected。

If the Owner cannot hear the audio, the specific blocker should be recorded instead of upgrading the state to accepted or rejected.

## 16. Accepted 时的准确范围 / Exact Accepted Scope If Accepted

当前不适用：本 WP 没有 Owner accepted 证据。

Not applicable now: this WP has no Owner accepted evidence.

如果后续 Owner 明确接受，accepted scope 只能覆盖当次听到的具体 retained review asset、对应 registry id、safe descriptor URL shape 与 dev-only/manual-review UI 行为。

If the Owner explicitly accepts later, the accepted scope may cover only the specific retained review asset listened to, its registry id, the safe descriptor URL shape, and the dev-only/manual-review UI behavior.

## 17. Rejected 时的拒绝原因 / Rejection Reason If Rejected

当前不适用：本 WP 没有 Owner rejected 证据。

Not applicable now: this WP has no Owner rejected evidence.

如果后续 Owner 明确拒绝，记录必须包含 exact rejection reason，例如 tone mismatch、utterance incomplete、too mechanical、too intimate、noise、duration 或 UI/listening blocker。

If the Owner explicitly rejects later, the record must include the exact rejection reason, such as tone mismatch, utterance incomplete, too mechanical, too intimate, noise, duration, or UI/listening blocker.

## 18. Blocked 时的阻塞项 / Blocker If Blocked

当前不适用：本 WP 输入没有说明 Owner could not listen due to blocker。

Not applicable now: this WP input does not state that the Owner could not listen due to a blocker.

如果后续 blocked，记录必须说明 blocker 和下一步，例如 asset staging flow not standardized、safe descriptor absent、Debug Console not reachable 或 audio control not ready。

If a later review is blocked, the record must state the blocker and next action, such as asset staging flow not standardized, safe descriptor absent, Debug Console not reachable, or audio control not ready.

## 19. 安全 Descriptor 字段 / Safe Descriptor Fields

允许字段包括 status、assetId、registryId、safe label、safe category、safe `/audio/tts-audio/micro_response_dev/` playback URL、`devOnly: true`、`manualOnly: true` 与 `clientVisibleAudio: true`。

Allowed fields include status, assetId, registryId, safe label, safe category, safe `/audio/tts-audio/micro_response_dev/` playback URL, `devOnly: true`, `manualOnly: true`, and `clientVisibleAudio: true`.

允许字段还包括 `generatedAudio: false`、`runtimeTriggered: false`、`playbackStarted: false`、safe duration/hash metadata、source-chain sentinels 与 redaction sentinels。

Allowed fields also include `generatedAudio: false`, `runtimeTriggered: false`, `playbackStarted: false`, safe duration/hash metadata, source-chain sentinels, and redaction sentinels.

## 20. 禁止 Descriptor 字段 / Forbidden Descriptor Fields

禁止字段包括 raw source path、raw destination path、`/data/joi-voice-lab/**`、`/data/**`、OPC path、provider payload、raw audio bytes、base64 audio、transcript、prompt/text、`ClientMessage`、`ServerMessage`、`SessionRecord`、`session.payload`、WebSocket payload、full registry metadata blob、stack traces 与 logs。

Forbidden fields include raw source paths, raw destination paths, `/data/joi-voice-lab/**`, `/data/**`, OPC paths, provider payloads, raw audio bytes, base64 audio, transcripts, prompt/text, `ClientMessage`, `ServerMessage`, `SessionRecord`, `session.payload`, WebSocket payloads, full registry metadata blobs, stack traces, and logs.

治理文档中的 redline 字符串是边界说明，不代表这些字段进入 runtime payload 或 UI。

Redline strings in governance documents are boundary statements and do not mean these fields enter runtime payloads or UI.

## 21. 已验证的安全声明 / Validated Safety Claims

已验证：10C adapter、10D staging、10F file staging、10H descriptor source、10J snapshot integration 与 10G UI renderer 的目标测试在 10K 后仍是本链路的验证基础。

Validated: the targeted tests for the 10C adapter, 10D staging, 10F file staging, 10H descriptor source, 10J snapshot integration, and 10G UI renderer remain the validation basis for this chain after 10K.

已验证：descriptor 只属于 `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`，不是 `SessionRecord` / `session.payload` 字段。

Validated: the descriptor belongs only under `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`, not under `SessionRecord` / `session.payload`.

已验证：ready UI 行为依赖 manual `<audio controls preload="none">`，不依赖 autoplay 或 programmatic playback。

Validated: ready UI behavior relies on manual `<audio controls preload="none">`, not autoplay or programmatic playback.

## 22. 未声明的安全结论 / Safety Claims Not Made

本 WP 不声明 Owner 已听过、喜欢、接受或批准任何 micro-response 音频。

This WP does not claim that the Owner has listened to, liked, accepted, or approved any micro-response audio.

本 WP 不声明 runtime playback 已授权，不声明 Unity playback 已授权，不声明 mixer/AEC/barge-in 已实现。

This WP does not claim runtime playback authorization, Unity playback authorization, or mixer/AEC/barge-in implementation.

本 WP 不声明真实用户语音、真实人声、OPC generation、TTS inference 或 `/data/joi-voice-lab/**` 已被使用。

This WP does not claim that real user speech, real human voice, OPC generation, TTS inference, or `/data/joi-voice-lab/**` was used.

## 23. 已知限制 / Known Limitations

本 WP 只准备 Owner manual listening review record；它不执行听感评审本身。

This WP only prepares the Owner manual listening review record; it does not perform the listening review itself.

exact runtime command sequence for staging 尚未在本 WP 中标准化；如果 Owner review 需要该序列，应单独启动小范围 operator-flow WP。

The exact runtime command sequence for staging is not standardized in this WP; if Owner review needs that sequence, a small scoped operator-flow WP should be started separately.

本 WP 不访问 audio binary，不播放音频，不读取 project audio，不访问 `/data/joi-voice-lab/**`。

This WP does not access audio binaries, play audio, read project audio, or access `/data/joi-voice-lab/**`.

## 24. 延后工作 / Deferred Work

Owner actual listening feedback recording 延后到 Owner 明确听取并给出结果之后。

Owner actual listening feedback recording is deferred until the Owner explicitly listens and provides a result.

runtime-triggered micro-response playback、Unity playback、mixer、AEC、barge-in 与 registry promotion 仍需后续独立 DEC/WP。

Runtime-triggered micro-response playback, Unity playback, mixer, AEC, barge-in, and registry promotion still require later independent DEC/WP work.

## 25. 推荐下一 WP / Recommended Next WP

推荐下一 WP：`WP-VOICE-DUPLEX-10M-MICRO-RESPONSE-OWNER-LISTENING-FEEDBACK-RECORD`。

Recommended next WP: `WP-VOICE-DUPLEX-10M-MICRO-RESPONSE-OWNER-LISTENING-FEEDBACK-RECORD`.

该 WP 应只在 Owner 明确听取并给出 accepted、rejected 或 blocked result 后启动，并把原话或精确摘要归档。

That WP should start only after the Owner explicitly listens and provides an accepted, rejected, or blocked result, then archive the exact quote or precise summary.

## 26. 红线 / Redlines

本 WP 不改 `src/**`、`tests/**`、`public/**`、endpoint、route、WebSocket schema/message、`ClientMessage` / `ServerMessage`、`SessionRecord` / `session.payload`、`DuplexOrchestrator`、provider interface、`CosyVoiceTtsProvider` 或 artifact/audio route。

This WP changes no `src/**`, `tests/**`, `public/**`, endpoint, route, WebSocket schema/message, `ClientMessage` / `ServerMessage`, `SessionRecord` / `session.payload`, `DuplexOrchestrator`, provider interface, `CosyVoiceTtsProvider`, or artifact/audio route.

本 WP 不触 OPC、CosyVoice、TTS、inference、audio generation、audio playback、Unity、mixer、AEC、barge-in、roadshow signal、HIMO 8891 restart 或 `/data/joi-voice-lab/**`。

This WP does not touch OPC, CosyVoice, TTS, inference, audio generation, audio playback, Unity, mixer, AEC, barge-in, roadshow signal, HIMO 8891 restart, or `/data/joi-voice-lab/**`.

本 WP 不读取、不提交、不 stage audio/model/binary 文件，不触 Walla WEM untracked report，不直接编辑 Google Drive mirror。

This WP does not read, commit, or stage audio/model/binary files, does not touch the Walla WEM untracked report, and does not directly edit the Google Drive mirror.

本 WP 不臆造 Owner acceptance；没有 explicit Owner listening result 时，acceptance 必须保持 pending。

This WP does not invent Owner acceptance; without an explicit Owner listening result, acceptance must remain pending.

## 27. 参考 / References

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
