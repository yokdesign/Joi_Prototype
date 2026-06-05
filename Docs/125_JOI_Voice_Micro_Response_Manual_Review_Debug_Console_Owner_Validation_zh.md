# Doc 125 - JOI Voice Micro-response Manual Review Debug Console Owner Validation

## 1. 标题 / Title

本文记录 `WP-VOICE-DUPLEX-10K-MICRO-RESPONSE-MANUAL-REVIEW-DEBUG-CONSOLE-OWNER-VALIDATION` 的工程验证与 Owner 手动评审准备。

This document records the engineering validation and Owner manual-review preparation for `WP-VOICE-DUPLEX-10K-MICRO-RESPONSE-MANUAL-REVIEW-DEBUG-CONSOLE-OWNER-VALIDATION`.

## 2. 状态 / Status

状态：Engineering validation complete；ready for Owner manual listening review；Owner acceptance not claimed。

Status: Engineering validation complete; ready for Owner manual listening review; Owner acceptance is not claimed.

本 WP 是 validation + Owner review preparation，不是 DEC，不新增 runtime behavior，不实现新的 playback behavior。

This WP is validation and Owner review preparation. It is not a DEC, adds no runtime behavior, and implements no new playback behavior.

## 3. 执行上下文 / Execution Context

执行端：Win11 Codex Goal Mode，经 Remote SSH 到 HIMO-KL-JOI，在 `/home/agent/Joi_Prototype` 进行只读验证与 docs-only landing。

Execution side: Win11 Codex Goal Mode through Remote SSH to HIMO-KL-JOI, performing read-only validation and docs-only landing in `/home/agent/Joi_Prototype`.

工程 source of truth 仍是 HIMO-KL-JOI repo；未直接编辑 Google Drive mirror。

The engineering source of truth remains the HIMO-KL-JOI repository; the Google Drive mirror was not directly edited.

## 4. 基线 / Baseline

验证基线为 `b25cbb9 feat(voice): attach manual review descriptor diagnostics`，对应 10J 已把 10H descriptor source 接入 existing `debug_snapshot.payload.diagnostics`。

The validation baseline is `b25cbb9 feat(voice): attach manual review descriptor diagnostics`, where 10J attached the 10H descriptor source into existing `debug_snapshot.payload.diagnostics`.

本文件不改变 10A 到 10J 的技术决策，只整理当前能力、边界、验证结果和 Owner 手动评审清单。

This document does not change the 10A through 10J technical decisions. It only records current capability, boundaries, validation results, and the Owner manual-review checklist.

## 5. 范围 / Scope

本 WP 只允许新增本验证文档，并更新 `Docs/DOC_MANIFEST.json`、`CHANGELOG.md` 与 `WORKING_ON.md`。

This WP may only add this validation document and update `Docs/DOC_MANIFEST.json`, `CHANGELOG.md`, and `WORKING_ON.md`.

本 WP 不修改 `src/**`、`tests/**`、`public/**`、endpoint、route、WebSocket schema/message、`ClientMessage` / `ServerMessage`、`SessionRecord` / `session.payload`、provider、`CosyVoiceTtsProvider`、artifact/audio route、OPC scripts、package files 或 frozen exception ledger。

This WP changes no `src/**`, `tests/**`, `public/**`, endpoint, route, WebSocket schema/message, `ClientMessage` / `ServerMessage`, `SessionRecord` / `session.payload`, provider, `CosyVoiceTtsProvider`, artifact/audio route, OPC scripts, package files, or frozen exception ledger.

## 6. 验证能力 / Capability Validated

已验证的目标能力是：`10D metadata staging -> 10F file staging helper -> 10C safe playback descriptor -> 10H descriptor source -> 10J debug_snapshot diagnostics -> 10G Debug Console manual review UI`。

The validated target capability is: `10D metadata staging -> 10F file staging helper -> 10C safe playback descriptor -> 10H descriptor source -> 10J debug_snapshot diagnostics -> 10G Debug Console manual review UI`.

验证结论是工程链路可成立：安全 descriptor 可以从 already-safe staged asset evidence 形成，并通过 existing debug snapshot diagnostics surface 被 Debug Console renderer 消费。

The validation conclusion is that the engineering chain is viable: a safe descriptor can be formed from already-safe staged asset evidence and consumed by the Debug Console renderer through the existing debug snapshot diagnostics surface.

## 7. 端到端链路 / End-to-End Chain

10D 负责 metadata-only review asset staging；它只产生 stripped safe asset summary，不读音频、不复制音频、不生成音频。

10D handles metadata-only review asset staging. It produces only stripped safe asset summaries and does not read, copy, or generate audio.

10F 负责 dev-only/operator-manual file staging helper；它只在独立 operator flow 中把 operator-provided `.wav` 放到 ignored local dev artifact location，并输出 safe descriptor metadata。

10F provides the dev-only/operator-manual file staging helper. Only in a separate operator flow, it places an operator-provided `.wav` into an ignored local dev artifact location and emits safe descriptor metadata.

10C 负责 safe playback descriptor adapter；它只描述 future manual UI 可以使用的 safe route shape，不执行 playback。

10C provides the safe playback descriptor adapter. It only describes the safe route shape a future manual UI may use and does not execute playback.

10H 负责 descriptor source；它把 10C/10D/10F 的 already-safe evidence 合成 `micro_response_manual_review_descriptor`，并过滤 raw path、transcript、prompt、payload、provider 与 audio markers。

10H provides the descriptor source. It combines already-safe 10C/10D/10F evidence into `micro_response_manual_review_descriptor` and filters raw path, transcript, prompt, payload, provider, and audio markers.

10J 负责 snapshot diagnostics integration；它只把 10H 的安全 descriptor 放入 `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`，不触发 staging、copying、audio read、playback、OPC、TTS 或 inference。

10J provides snapshot diagnostics integration. It only places the 10H safe descriptor under `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor` and does not trigger staging, copying, audio reads, playback, OPC, TTS, or inference.

10G 负责 Debug Console renderer；它只读 existing `debug_snapshot` message，并根据 descriptor 状态显示 absent、disabled、blocked、not-staged 或 ready。

10G provides the Debug Console renderer. It only reads existing `debug_snapshot` messages and displays absent, disabled, blocked, not-staged, or ready states based on the descriptor.

## 8. 现在可以 / Now Can

系统现在可以从 already-safe staged asset evidence 创建 dev-only/manual-review-only 的安全 descriptor。

The system can now create dev-only/manual-review-only safe descriptors from already-safe staged asset evidence.

系统现在可以把 `micro_response_manual_review_descriptor` 附加到 `debug_snapshot.payload.diagnostics`。

The system can now attach `micro_response_manual_review_descriptor` into `debug_snapshot.payload.diagnostics`.

Debug Console 现在有 manual review renderer，可以显示 absent、disabled、blocked、not-staged 与 ready 状态。

Debug Console now has a manual review renderer that can show absent, disabled, blocked, not-staged, and ready states.

当 safe ready descriptor 存在时，UI 可以渲染 manual `<audio controls preload="none">` control。

When a safe ready descriptor is present, the UI can render a manual `<audio controls preload="none">` control.

该 UI 必须由用户手动操作；没有 autoplay，也没有 programmatic `play()`。

The UI requires manual user action; there is no autoplay and no programmatic `play()`.

## 9. 仍然不能 / Still Cannot

系统仍然不能 runtime-trigger playback，不能 autoplay，不能 programmatic `play()`。

The system still cannot runtime-trigger playback, autoplay, or programmatically call `play()`.

系统仍然不能调用 OPC、CosyVoice、TTS 或 inference，不能生成音频，不能访问 `/data/joi-voice-lab/**`。

The system still cannot call OPC, CosyVoice, TTS, or inference, cannot generate audio, and cannot access `/data/joi-voice-lab/**`.

系统仍然不能暴露 raw source path、raw destination path、transcript、audio、path、client/server/session payload。

The system still cannot expose raw source paths, raw destination paths, transcripts, audio, paths, or client/server/session payloads.

系统仍然不能发送 client-visible runtime playback events，不能驱动 Unity playback，不能实现 mixer、AEC 或 barge-in behavior。

The system still cannot send client-visible runtime playback events, drive Unity playback, or implement mixer, AEC, or barge-in behavior.

本 WP 不证明 Owner 已经听过或接受任何音频；Owner acceptance 只有在 Owner 明确手动确认后才能声称。

This WP does not prove that the Owner has listened to or accepted any audio. Owner acceptance can be claimed only after explicit manual Owner confirmation.

## 10. Gate 矩阵 / Gate Matrix

`JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED=true` 启用 10D metadata staging helper，只授权 metadata decision，不授权音频读写或 playback。

`JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED=true` enables the 10D metadata staging helper. It authorizes metadata decisions only, not audio reads/writes or playback.

`JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED=true` 启用 10F dev/operator file staging helper，但只适用于独立 operator-provided file staging flow。

`JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED=true` enables the 10F dev/operator file staging helper, but only for a separate operator-provided file staging flow.

`JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true` 启用 dev-only manual playback descriptor boundary，不授权 runtime playback。

`JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true` enables the dev-only manual playback descriptor boundary and does not authorize runtime playback.

`JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true` 允许 dev/manual review descriptor 暴露 safe client-visible audio URL metadata。

`JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true` allows dev/manual review descriptors to expose safe client-visible audio URL metadata.

`JOI_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENABLED=true` 允许 10H source 生成 diagnostics-ready descriptor，并允许 10J snapshot path 附加 safe absent/blocked/ready descriptor。

`JOI_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENABLED=true` allows the 10H source to produce diagnostics-ready descriptors and allows the 10J snapshot path to attach safe absent/blocked/ready descriptors.

`JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` 仍保留给未来 runtime playback DEC；它不是本 dev-only manual review chain 的必需 gate。

`JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` remains reserved for a future runtime playback DEC; it is not a required gate for this dev-only manual review chain.

## 11. Manual Review 数据流 / Manual Review Data Flow

safe review evidence 从 10D 和 10F 进入 10C/10H 的 descriptor path，最终只作为 JSON-safe diagnostics metadata 出现在 `debug_snapshot.payload.diagnostics`。

Safe review evidence flows from 10D and 10F into the 10C/10H descriptor path, then appears only as JSON-safe diagnostics metadata under `debug_snapshot.payload.diagnostics`.

audio bytes 不进入 `debug_snapshot`，raw filesystem path 不进入 `debug_snapshot`，operator source path 和 destination path 不进入 renderer。

Audio bytes do not enter `debug_snapshot`, raw filesystem paths do not enter `debug_snapshot`, and operator source or destination paths do not enter the renderer.

ready descriptor 的 playback URL 必须保持在 `/audio/tts-audio/micro_response_dev/<registry_id>.wav` 的 sanitized route shape 下。

The ready descriptor playback URL must remain under the sanitized route shape `/audio/tts-audio/micro_response_dev/<registry_id>.wav`.

## 12. Debug Console UI 行为 / Debug Console UI Behavior

Debug Console renderer 从 existing `debug_snapshot` message 读取 `micro_response_manual_review_descriptor`。

The Debug Console renderer reads `micro_response_manual_review_descriptor` from existing `debug_snapshot` messages.

renderer 支持 absent、disabled、blocked、not-staged 与 ready 状态；absent 是正常状态，不代表错误。

The renderer supports absent, disabled, blocked, not-staged, and ready states; absent is a normal state and not an error.

只有 validated ready descriptor 才会生成 `<audio controls preload="none">`。控件是 browser manual control，不是 autoplay，不是 programmatic playback。

Only a validated ready descriptor creates `<audio controls preload="none">`. The control is a browser manual control, not autoplay or programmatic playback.

## 13. 安全 Descriptor 字段 / Safe Descriptor Fields

允许字段包括 status、assetId、registryId、safe label、safe category、safe `/audio/tts-audio/micro_response_dev/` playback URL、`devOnly: true`、`manualOnly: true` 与 `clientVisibleAudio: true`。

Allowed fields include status, assetId, registryId, safe label, safe category, safe `/audio/tts-audio/micro_response_dev/` playback URL, `devOnly: true`, `manualOnly: true`, and `clientVisibleAudio: true`.

允许字段还包括 `generatedAudio: false`、`runtimeTriggered: false`、`playbackStarted: false`、safe duration/hash metadata、source-chain sentinels 与 redaction sentinels。

Allowed fields also include `generatedAudio: false`, `runtimeTriggered: false`, `playbackStarted: false`, safe duration/hash metadata, source-chain sentinels, and redaction sentinels.

## 14. 禁止字段 / Forbidden Descriptor Fields

禁止字段包括 raw source path、raw destination path、`/data/joi-voice-lab/**`、`/data/**`、OPC path、provider payload、raw audio bytes、base64 audio、transcript、prompt/text、`ClientMessage`、`ServerMessage`、`SessionRecord`、`session.payload`、WebSocket payload、full registry metadata blob、stack traces 与 logs。

Forbidden fields include raw source paths, raw destination paths, `/data/joi-voice-lab/**`, `/data/**`, OPC paths, provider payloads, raw audio bytes, base64 audio, transcripts, prompt/text, `ClientMessage`, `ServerMessage`, `SessionRecord`, `session.payload`, WebSocket payloads, full registry metadata blobs, stack traces, and logs.

验证文档中的 redline 字符串是治理说明和测试 denylist，不代表这些字段进入 runtime payload。

Redline strings in this validation document are governance notes and test denylists; they do not mean those fields enter runtime payloads.

## 15. 已验证的安全声明 / Validated Safety Claims

已验证：10C adapter、10D staging、10F file staging、10H descriptor source、10J snapshot integration 与 10G UI renderer 的目标测试均通过。

Validated: the targeted tests for the 10C adapter, 10D staging, 10F file staging, 10H descriptor source, 10J snapshot integration, and 10G UI renderer all pass.

已验证：snapshot path 不调用 10F file staging helper，不调用 10D staging helper 来 mutate/reclassify live data，不调用 10C adapter 从 raw path 生成 descriptor。

Validated: the snapshot path does not call the 10F file staging helper, does not call the 10D staging helper to mutate or reclassify live data, and does not call the 10C adapter to create descriptors from raw paths.

已验证：descriptor 只位于 `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`，不会进入 `SessionRecord` / `session.payload`。

Validated: the descriptor lives only at `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor` and does not enter `SessionRecord` / `session.payload`.

已验证：10G UI tests 保持 no-autoplay、manual control、unsafe payload rejection 与 safe ready render 行为。

Validated: the 10G UI tests preserve no-autoplay, manual control, unsafe payload rejection, and safe ready rendering behavior.

## 16. 未声明的安全结论 / Safety Claims Not Made

本 WP 不声明 Owner 已听过、喜欢、接受或批准任何 micro-response 音频。

This WP does not claim that the Owner has listened to, liked, accepted, or approved any micro-response audio.

本 WP 不声明 runtime playback 已授权，不声明 Unity playback 已授权，不声明 mixer/AEC/barge-in 已实现。

This WP does not claim runtime playback authorization, Unity playback authorization, or mixer/AEC/barge-in implementation.

本 WP 不声明真实用户语音、真实人声、OPC generation、TTS inference 或 `/data/joi-voice-lab/**` 已被使用。

This WP does not claim that real user speech, real human voice, OPC generation, TTS inference, or `/data/joi-voice-lab/**` was used.

## 17. Owner 手动评审清单 / Manual Owner Review Checklist

1. 确认 repo baseline 是 `b25cbb9` 或更高版本。
1. Confirm the repo baseline is `b25cbb9` or later.

2. 准备一份 operator-provided retained Owner review `.wav`，放在 Git 外、`/data` 外。
2. Prepare an operator-provided retained Owner review `.wav` outside Git and outside `/data`.

3. 确认 asset 拥有 explicit approved / Owner-accepted / retained / review-authorized metadata evidence。
3. Confirm the asset has explicit approved / Owner-accepted / retained / review-authorized metadata evidence.

4. 在 local/dev environment 启用 dev/manual review gates。
4. Enable the dev/manual review gates in a local/dev environment.

5. 只运行 normal dev flow，不重启 HIMO 8891，不发送 roadshow signal，不接 OPC。
5. Run only the normal dev flow; do not restart HIMO 8891, send roadshow signals, or connect OPC.

6. 当实现 flow 已标准化时，使用 approved helper path 暂存 operator-provided file；如果该命令序列尚未标准化，则不要发明命令。
6. When the implementation flow is standardized, stage the operator-provided file through the approved helper path; if that command sequence is not standardized yet, do not invent one.

7. 通过 existing Debug Console flow 请求或查看 Debug Snapshot。
7. Request or view Debug Snapshot through the existing Debug Console flow.

8. 找到 manual review card。
8. Locate the manual review card.

9. 确认 safe states：absent、disabled、blocked、not-staged、ready。
9. Confirm the safe states: absent, disabled, blocked, not-staged, and ready.

10. 如果状态为 ready，则手动点击 audio control。
10. If the state is ready, manually click the audio control.

11. 确认没有 autoplay。
11. Confirm there is no autoplay.

12. 确认没有 OPC / TTS / inference call。
12. Confirm there is no OPC / TTS / inference call.

13. 确认 UI 不显示 raw path、`/data`、transcript 或 payload。
13. Confirm the UI does not display raw paths, `/data`, transcripts, or payloads.

14. 确认这仍是 dev-only manual review，不是 runtime playback。
14. Confirm this remains dev-only manual review, not runtime playback.

## 18. 已知限制 / Known Limitations

当前链路验证的是 engineering readiness，不是 Owner subjective listening acceptance。

The current chain validates engineering readiness, not Owner subjective listening acceptance.

如果没有 already-safe staged descriptor evidence，snapshot 只会显示 absent/blocked，不会伪造 ready。

Without already-safe staged descriptor evidence, the snapshot shows only absent/blocked and does not fabricate ready.

operator file staging 的具体 runtime command sequence 若未在后续 WP 中标准化，Owner 手动评审时不得凭空创建命令或绕过 helper。

If the operator file-staging runtime command sequence is not standardized in a later WP, Owner manual review must not invent commands or bypass the helper.

## 19. 延后工作 / Deferred Work

Owner manual listening review 延后到 Owner 实际打开 Debug Console 并手动点击 ready descriptor audio control 后完成。

Owner manual listening review is deferred until the Owner actually opens Debug Console and manually clicks the ready descriptor audio control.

runtime-triggered micro-response playback、client-visible runtime event、Unity playback、mixer、AEC 与 barge-in behavior 仍需独立 DEC/WP。

Runtime-triggered micro-response playback, client-visible runtime events, Unity playback, mixer, AEC, and barge-in behavior still require separate DEC/WP authorization.

## 20. 推荐下一 WP / Recommended Next WP

推荐下一 WP：`WP-VOICE-DUPLEX-10L-MICRO-RESPONSE-OWNER-MANUAL-LISTENING-REVIEW`。

Recommended next WP: `WP-VOICE-DUPLEX-10L-MICRO-RESPONSE-OWNER-MANUAL-LISTENING-REVIEW`.

10L 应只做 Owner 手动听感评审记录，不扩大 runtime playback scope。

10L should only record Owner manual listening review and must not expand runtime playback scope.

## 21. 红线 / Redlines

本 WP 不改 `src/**`、`tests/**`、`public/**`，不改 endpoint/route，不改 WebSocket schema/message，不改 `ClientMessage` / `ServerMessage`，不改 `SessionRecord` / `session.payload`。

This WP changes no `src/**`, `tests/**`, `public/**`, endpoint/route, WebSocket schema/message, `ClientMessage` / `ServerMessage`, or `SessionRecord` / `session.payload`.

本 WP 不触 OPC、CosyVoice、TTS、inference、audio generation、audio read/copy、playback、Unity、mixer、AEC、barge-in、roadshow signal 或 HIMO 8891 restart。

This WP does not touch OPC, CosyVoice, TTS, inference, audio generation, audio read/copy, playback, Unity, mixer, AEC, barge-in, roadshow signals, or HIMO 8891 restart.

本 WP 不访问 `/data/joi-voice-lab/**`，不提交 audio/model/binary，不触 Walla WEM，不直接编辑 Google Drive mirror。

This WP does not access `/data/joi-voice-lab/**`, commit audio/model/binary files, touch Walla WEM, or directly edit the Google Drive mirror.

## 22. 参考 / References

参考文档：Docs 118 到 124，尤其是 `Docs/124_JOI_Voice_Micro_Response_Manual_Review_Descriptor_Snapshot_Integration_DEC_zh.md`。

Reference documents: Docs 118 through 124, especially `Docs/124_JOI_Voice_Micro_Response_Manual_Review_Descriptor_Snapshot_Integration_DEC_zh.md`.

参考实现：`src/voice/microResponseDevOnlyManualPlaybackAdapter.ts`、`src/voice/microResponseReviewAssetStaging.ts`、`src/voice/microResponseReviewAssetFileStaging.ts`、`src/voice/microResponseManualReviewDescriptorSource.ts`、`src/orchestrator/duplexOrchestrator.ts` 与 `public/debug-console-micro-response-manual-review-observer.js`。

Reference implementation: `src/voice/microResponseDevOnlyManualPlaybackAdapter.ts`, `src/voice/microResponseReviewAssetStaging.ts`, `src/voice/microResponseReviewAssetFileStaging.ts`, `src/voice/microResponseManualReviewDescriptorSource.ts`, `src/orchestrator/duplexOrchestrator.ts`, and `public/debug-console-micro-response-manual-review-observer.js`.

参考测试：10C、10D、10F、10H、10J 与 10G 的 targeted tests，以及 full `npm run test:unit`。

Reference tests: targeted tests for 10C, 10D, 10F, 10H, 10J, and 10G, plus full `npm run test:unit`.
