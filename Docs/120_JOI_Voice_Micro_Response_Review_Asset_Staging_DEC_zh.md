# Doc 120 — JOI Voice Micro-response Review Asset Staging DEC / JOI 语音微回应评审资产暂存决策

Status: Accepted · DEC-106 · Option B selected with safe metadata-only staging helper · Implementation included
状态：已接受 · DEC-106 · 选择 Option B 并包含安全的 metadata-only staging helper 实现

WP: `WP-VOICE-DUPLEX-10D-MICRO-RESPONSE-REVIEW-ASSET-STAGING-DEC-AND-SAFE-IMPLEMENT-GOAL`
Baseline: `a2ebc16 feat(voice): add micro-response manual playback adapter`
Execution side: Win11 Codex -> HIMO-KL-JOI
Date: 2026-06-05
Decision class: governance DEC plus pure internal helper · no audio asset staging
Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`

## 1. 摘要 / Summary

本 DEC 决定 10C dev-only manual playback adapter 之后，micro-response review asset 是否可以进入下一层 staging。结论是选择 Option B：新增一个 internal-only、default-off、metadata-only review asset staging helper，但不复制、不读取、不生成、不登记任何音频文件。

This DEC decides whether micro-response review assets may move into a staging layer after the 10C dev-only manual playback adapter. The decision is Option B: add an internal-only, default-off, metadata-only review asset staging helper, while copying, reading, generating, or registering no audio files.

本次实现新增 `src/voice/microResponseReviewAssetStaging.ts` 与 `tests/voice/microResponseReviewAssetStaging.test.ts`。helper 只接受调用方提供的安全摘要和显式 allowlist evidence；它拒绝 raw registry entry 中的 OPC-local evidence path、generation route、provider metadata、prompt/reference metadata、raw text/transcript/payload/audio bytes。

This implementation adds `src/voice/microResponseReviewAssetStaging.ts` and `tests/voice/microResponseReviewAssetStaging.test.ts`. The helper accepts only caller-provided safe summaries plus explicit allowlist evidence; it rejects OPC-local evidence paths, generation routes, provider metadata, prompt/reference metadata, raw text/transcript/payload/audio bytes from raw registry entries.

本 DEC 不创建 review asset route，不新增 endpoint，不修改 WebSocket schema，不修改 `ClientMessage` / `ServerMessage`，不改 provider interface，不改 `public/**`，不接 Unity，不播放音频，不访问 OPC，也不访问 `/data/joi-voice-lab/**`。

This DEC creates no review asset route, adds no endpoint, changes no WebSocket schema, changes no `ClientMessage` / `ServerMessage`, changes no provider interface, changes no `public/**`, connects no Unity surface, plays no audio, touches no OPC, and accesses no `/data/joi-voice-lab/**` path.

## 2. 上下文 / Context

08C / 08C-R2 生成 synthetic-only micro-response 候选；08D / 08E-B 将候选治理为 metadata-only registry；09 系列完成 dry-run、scheduler、sink、debug snapshot 与 Debug Console observer 的只读链路；10A 允许未来 dev-only manual listening review；10B 判断 existing artifact route 可作为 dumb byte transport；10C 新增 descriptor-only adapter。

08C / 08C-R2 generated synthetic-only micro-response candidates; 08D / 08E-B governed them into a metadata-only registry; the 09 series completed the read-only dry-run, scheduler, sink, debug snapshot, and Debug Console observer chain; 10A allowed future dev-only manual listening review; 10B found that the existing artifact route can be dumb byte transport; 10C added a descriptor-only adapter.

10C 的 adapter 可以在双 gate 开启、dev/manual 请求、asset allowlisted 且 registry status 安全时，返回 `/audio/tts-audio/micro_response_dev/<registry_id>.wav` 形状的 descriptor。它不检查文件存在、不复制音频、不读取 registry raw path，也不执行播放。

The 10C adapter can return a descriptor shaped as `/audio/tts-audio/micro_response_dev/<registry_id>.wav` only when both gates are enabled, the request is dev/manual, the asset is allowlisted, and the registry status is safe. It checks no file existence, copies no audio, reads no registry raw path, and executes no playback.

10D 要解决的是：在未来真的把某个 review WAV 放到 existing artifact route root 之前，是否需要一个更早的 staging governance primitive，避免把 raw registry evidence 当作可播放资产事实。

10D solves this question: before a future WP actually places a review WAV under the existing artifact route root, should there be an earlier staging governance primitive that prevents raw registry evidence from being treated as playable asset truth.

## 3. 问题 / Problem

当前 registry 的 live entries 是证据索引，不是 client-safe staging payload。它们包含 `local_audio_path`、OPC-local evidence path、provider/generation route、request-level redline notes 与 source MTR evidence。这些字段对治理有用，但不能被直接传给 review UI 或 client-visible descriptor layer。

The current registry live entries are evidence indexes, not client-safe staging payloads. They contain `local_audio_path`, OPC-local evidence paths, provider/generation routes, request-level redline notes, and source MTR evidence. Those fields are useful for governance but must not be passed directly to a review UI or client-visible descriptor layer.

如果 10D 直接把 registry entry 标为 staged，会让 `/data/joi-voice-lab/**`、generation semantics、prompt/reference redlines、raw text labels 与 provider implementation detail 进入下一层。这样会混淆 registry evidence、artifact placement、descriptor construction 与 actual playback。

If 10D directly marks registry entries as staged, `/data/joi-voice-lab/**`, generation semantics, prompt/reference redlines, raw text labels, and provider implementation details would move into the next layer. That would blur registry evidence, artifact placement, descriptor construction, and actual playback.

因此，10D 的安全目标不是“让音频可下载”，而是“在任何 future file staging / UI playback 之前，先证明候选资产只通过安全摘要与显式 authorization 才能被认定为 review-stageable”。

Therefore, 10D's safety goal is not “make audio downloadable.” It is to prove, before any future file staging or UI playback, that a candidate asset can become review-stageable only through safe summaries and explicit authorization.

## 4. 只读证据 / Read-only Evidence

- `Docs/118_JOI_Voice_Micro_Response_Playback_Client_Visible_Audio_DEC_zh.md` / `DEC-105` 只授权 future dev-only manual playback boundary，不授权 immediate playback、runtime-triggered playback、client-visible events、OPC/TTS generation 或 Unity playback。 / `Docs/118_JOI_Voice_Micro_Response_Playback_Client_Visible_Audio_DEC_zh.md` / `DEC-105` authorizes only a future dev-only manual playback boundary and does not authorize immediate playback, runtime-triggered playback, client-visible events, OPC/TTS generation, or Unity playback.
- `Docs/119_JOI_Voice_Micro_Response_Dev_Only_Manual_Playback_Route_Fit_Plan_zh.md` 认为 existing `/audio/tts-audio/` route 只适合作 dumb byte transport，不适合作 micro-response governance layer。 / `Docs/119_JOI_Voice_Micro_Response_Dev_Only_Manual_Playback_Route_Fit_Plan_zh.md` treats the existing `/audio/tts-audio/` route as dumb byte transport only, not as the micro-response governance layer.
- `src/voice/microResponseDevOnlyManualPlaybackAdapter.ts` 已经是 descriptor-only、default-off、dev/manual-only，不读取文件、不生成音频、不触 runtime。 / `src/voice/microResponseDevOnlyManualPlaybackAdapter.ts` is already descriptor-only, default-off, dev/manual-only, and reads no files, generates no audio, and touches no runtime.
- `Docs/Voice_Assets/micro_response_asset_registry.v0.json` 的 live entries 包含 OPC-local evidence path 与 provider/generation metadata，因此不能直接成为 safe staging payload。 / `Docs/Voice_Assets/micro_response_asset_registry.v0.json` live entries contain OPC-local evidence paths and provider/generation metadata, so they cannot directly become safe staging payloads.
- Owner feedback 已明确 `08c_r2_ack_zh_soft_002.wav` / `嗯嗯。` 与 `08c_r2_presence_zh_soft_002.wav` / `我在听。` 有问题，future allowlist 必须排除这些 problem assets。 / Owner feedback has identified `08c_r2_ack_zh_soft_002.wav` / `嗯嗯。` and `08c_r2_presence_zh_soft_002.wav` / `我在听。` as problem assets, so future allowlists must exclude them.

## 5. 选项 / Options

### Option A — 只保留 10C descriptor adapter / Keep Only The 10C Descriptor Adapter

Option A 不新增 staging 层，让 future UI 直接基于 10C adapter 的 allowlist 输出 descriptor。它最小，但无法区分“asset governance 已可进入 staging”与“descriptor 能否被构造”这两个问题。

Option A adds no staging layer and lets future UI rely directly on the 10C adapter allowlist descriptor. It is smallest, but it cannot distinguish “asset governance may enter staging” from “a descriptor can be constructed.”

Option A 被保留为 fallback，但不选择为主路线。10C adapter 是 playback descriptor boundary，不应该承担 raw registry sanitization、Owner acceptance evidence、retained/review authorization evidence 的全部责任。

Option A remains a fallback but is not selected. The 10C adapter is the playback descriptor boundary and should not carry the full responsibility for raw registry sanitization, Owner acceptance evidence, and retained/review authorization evidence.

### Option B — 新增 metadata-only staging helper / Add A Metadata-only Staging Helper

Option B 新增 internal helper，只对安全摘要做 staging 判定。它要求 default-off gate、dev/manual context、known asset id、explicit approved id、Owner acceptance、retained evidence、review authorization、安全 registry state 与无 raw/forbidden metadata。

Option B adds an internal helper that performs staging decisions only on safe summaries. It requires a default-off gate, dev/manual context, known asset id, explicit approved id, Owner acceptance, retained evidence, review authorization, safe registry state, and no raw/forbidden metadata.

Option B 被选择并实现。它不会创建音频资产，不会调用 10C adapter 自动播放，也不会修改 route；它只是让 future file staging / Debug Console manual review UI 有一个更窄、更安全的前置判定层。

Option B is selected and implemented. It creates no audio asset, does not call the 10C adapter for automatic playback, and changes no route; it only gives future file staging or Debug Console manual review UI work a narrower and safer prerequisite decision layer.

### Option C — 新增 file staging / copy helper / Add A File Staging Or Copy Helper

Option C 会把音频文件从 evidence location 复制或放置到 existing route root，例如 `artifacts/tts-audio/micro_response_dev/`。它需要读取音频、计算 sha256、处理 lifecycle/cleanup，并可能访问 `/data/joi-voice-lab/**`。

Option C would copy or place audio files from an evidence location into the existing route root, such as `artifacts/tts-audio/micro_response_dev/`. It would require reading audio, calculating sha256, handling lifecycle/cleanup, and may access `/data/joi-voice-lab/**`.

Option C 在 10D 被拒绝。它需要新的 file staging DEC 或 implementation WP，并且必须由 Owner 单独授权音频读取/复制范围。

Option C is rejected for 10D. It requires a new file staging DEC or implementation WP and must be separately authorized by the Owner for audio read/copy scope.

### Option D — 新增 endpoint、route、WebSocket 或 public UI / Add Endpoint, Route, WebSocket, Or Public UI

Option D 会让 staging 直接进入 client transport 或 visible UI。它会跨越 10D redlines，包括 endpoint、WebSocket schema、`public/**`、client-visible behavior 或 playback surface。

Option D would move staging directly into client transport or visible UI. It crosses 10D redlines, including endpoint, WebSocket schema, `public/**`, client-visible behavior, or playback surface.

Option D 被拒绝。任何 UI playback、endpoint/route、schema 或 client contract work 都必须另起 WP 和 DEC。

Option D is rejected. Any UI playback, endpoint/route, schema, or client contract work must start as a separate WP and DEC.

## 6. 决策 / Decision

采用 Option B：10D 新增一个 internal-only、metadata-only review asset staging helper。helper 只输出 safe staged classification 与 stripped safe asset summary；它不输出 raw path，不输出 file URL，不创建 artifact，不检查文件存在，不读取音频，不复制音频。

Adopt Option B: 10D adds an internal-only, metadata-only review asset staging helper. The helper outputs only safe staged classification and a stripped safe asset summary; it outputs no raw path, no file URL, creates no artifact, checks no file existence, reads no audio, and copies no audio.

新增 gate 为 `JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED=true`，默认关闭，只接受 literal `"true"`。该 gate 只授权 metadata staging helper 判定，不授权 10C playback descriptor、不授权 UI、不授权 runtime playback、不授权 audio file staging。

The new gate is `JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED=true`; it is disabled by default and accepts only literal `"true"`. This gate authorizes only metadata staging-helper decisions; it does not authorize the 10C playback descriptor, UI, runtime playback, or audio file staging.

helper 的 `staged` 需要同时满足：known asset id、explicit `approvedAssetIds`、explicit `ownerAcceptedAssetIds`、explicit `retainedAssetIds`、explicit `reviewAuthorizedAssetIds`、dev/manual context、安全 registry state 与安全 metadata scan。

The helper returns `staged` only when these are all true: known asset id, explicit `approvedAssetIds`, explicit `ownerAcceptedAssetIds`, explicit `retainedAssetIds`, explicit `reviewAuthorizedAssetIds`, dev/manual context, safe registry state, and safe metadata scan.

raw live registry entry 当前会被拒绝为 `blocked_forbidden_path`，因为它包含 OPC-local evidence path 与 generation metadata。future caller 必须先构造安全摘要，才能让 helper 返回 `staged`。

Raw live registry entries are currently rejected as `blocked_forbidden_path` because they contain OPC-local evidence paths and generation metadata. A future caller must first construct a safe summary before the helper can return `staged`.

## 7. Contract impact / 合约影响

10D 不新增 endpoint，不修改 existing `/audio/tts-audio/` route，不新增 review route，不修改 WebSocket schema，不修改 `ClientMessage` / `ServerMessage`，不修改 `SessionRecord` / `session.payload`，不修改 `DuplexOrchestrator`。

10D adds no endpoint, changes no existing `/audio/tts-audio/` route, adds no review route, changes no WebSocket schema, changes no `ClientMessage` / `ServerMessage`, changes no `SessionRecord` / `session.payload`, and changes no `DuplexOrchestrator`.

helper 的输出是内部 TypeScript data result，不是 wire contract。`safeAsset` 只包含 `registryId`、`assetId`、`category`、`label`、`durationMs` 与 `audioSha256Prefix`，不包含 URL、path、raw text、transcript、payload 或 audio bytes。

The helper output is an internal TypeScript data result, not a wire contract. `safeAsset` contains only `registryId`, `assetId`, `category`, `label`, `durationMs`, and `audioSha256Prefix`; it contains no URL, path, raw text, transcript, payload, or audio bytes.

## 8. Provider and audio impact / Provider 与音频影响

10D 不改 `src/providers/interfaces.ts`，不改 `CosyVoiceTtsProvider`，不调用 provider，不调用 OPC，不运行 inference，不生成音频，不读取音频 binary，不复制音频，不计算音频文件 hash。

10D changes no `src/providers/interfaces.ts`, changes no `CosyVoiceTtsProvider`, calls no provider, calls no OPC, runs no inference, generates no audio, reads no audio binary, copies no audio, and calculates no audio-file hash.

future file staging 如需把 WAV 放入 `artifacts/tts-audio/micro_response_dev/`，必须另起 WP，明确授权 source path、copy/checksum/lifecycle policy、no Git binary guard 与 cleanup policy。

If future file staging needs to place WAV files under `artifacts/tts-audio/micro_response_dev/`, it must start as a separate WP with explicit authorization for source paths, copy/checksum/lifecycle policy, no-Git-binary guard, and cleanup policy.

## 9. Client and Debug Console impact / Client 与 Debug Console 影响

10D 不改 `public/**`，不新增 Debug Console panel，不新增 audio element，不新增 playback button，不实现 download link，不调用 10C adapter 自动生成 descriptor，也不触发 browser audio。

10D changes no `public/**`, adds no Debug Console panel, adds no audio element, adds no playback button, implements no download link, does not call the 10C adapter to generate descriptors automatically, and triggers no browser audio.

future Debug Console review UI 必须先由独立 WP 授权，并且只能消费已通过 staging helper 的安全摘要与 10C adapter 生成的 safe descriptor。它仍必须 default-off、manual-only、no-autoplay、no runtime-triggered playback。

A future Debug Console review UI must be authorized by a separate WP and may consume only safe summaries that pass this staging helper plus safe descriptors generated by the 10C adapter. It must remain default-off, manual-only, no-autoplay, and no runtime-triggered playback.

## 10. Candidate handling / 候选处理

当前可进入 metadata staging 讨论的默认 known ids 只覆盖 registry 中已治理的 candidate ids，例如 `micro_ack_zh_soft_001`、`micro_presence_zh_soft_002`、`micro_pause_zh_soft_001`、`micro_neutral_zh_safe_001`、`micro_concern_zh_soft_001` 与 context-limited / duplicate-text candidates。known id 不等于 staged；它只是 unknown-asset guard。

The current default known ids cover only governed registry candidate ids, such as `micro_ack_zh_soft_001`, `micro_presence_zh_soft_002`, `micro_pause_zh_soft_001`, `micro_neutral_zh_safe_001`, `micro_concern_zh_soft_001`, and context-limited / duplicate-text candidates. A known id is not staged; it is only an unknown-asset guard.

`08c_r2_ack_zh_soft_002.wav` / `嗯嗯。` 与 `08c_r2_presence_zh_soft_002.wav` / `我在听。` 继续被排除。它们不能通过 known id guard，也不能通过 Owner acceptance / retained / review authorization evidence。

`08c_r2_ack_zh_soft_002.wav` / `嗯嗯。` and `08c_r2_presence_zh_soft_002.wav` / `我在听。` remain excluded. They cannot pass the known-id guard and cannot pass Owner acceptance / retained / review authorization evidence.

`micro_presence_zh_soft_001` / `我在。` 仍是 caution/reroll-required 类型，10D 不把它列入默认 stageable known ids。若未来 Owner 重新授权，必须在新 WP 中补充 evidence 与 safe summary。

`micro_presence_zh_soft_001` / `我在。` remains caution/reroll-required and is not included in the default stageable known ids for 10D. If the Owner later re-authorizes it, a new WP must add evidence and a safe summary.

## 11. Implementation summary / 实现摘要

`src/voice/microResponseReviewAssetStaging.ts` 暴露 version、gate resolver、`stageMicroResponseReviewAsset(...)` 与 `createMicroResponseReviewAssetStaging(...)`。所有状态都是 safe return value，不抛出业务异常。

`src/voice/microResponseReviewAssetStaging.ts` exposes the version, gate resolver, `stageMicroResponseReviewAsset(...)`, and `createMicroResponseReviewAssetStaging(...)`. All business outcomes are safe return values rather than thrown exceptions.

主要 blocked statuses 包括 `disabled`、`blocked_not_dev`、`blocked_not_manual`、`blocked_unknown_asset`、`blocked_unapproved_asset`、`blocked_missing_owner_acceptance`、`blocked_not_retained`、`blocked_not_review_authorized`、`blocked_unapproved_registry_state`、`blocked_forbidden_path`、`blocked_generation_required` 与 `blocked_unsafe_metadata`。

The main blocked statuses are `disabled`, `blocked_not_dev`, `blocked_not_manual`, `blocked_unknown_asset`, `blocked_unapproved_asset`, `blocked_missing_owner_acceptance`, `blocked_not_retained`, `blocked_not_review_authorized`, `blocked_unapproved_registry_state`, `blocked_forbidden_path`, `blocked_generation_required`, and `blocked_unsafe_metadata`.

测试覆盖默认关闭 gate、non-dev/non-manual block、unknown/unapproved block、Owner acceptance/retained/review authorization requirements、unsafe registry states、raw live registry path block、forbidden metadata block、generation/provider metadata block、safe staged summary、input no-mutation、10C descriptor compatibility 与 module source guard。

The tests cover default-off gating, non-dev/non-manual blocking, unknown/unapproved blocking, Owner acceptance / retained / review authorization requirements, unsafe registry states, raw live registry path blocking, forbidden metadata blocking, generation/provider metadata blocking, safe staged summaries, input no-mutation, 10C descriptor compatibility, and module source guards.

## 12. Redlines / 红线

本 WP 不新增 endpoint / route / WebSocket schema，不修改 `ClientMessage` / `ServerMessage`，不修改 `SessionRecord` / `session.payload`，不改 `DuplexOrchestrator`，不改 provider interface，不改 `CosyVoiceTtsProvider`，不改 `public/**`。

This WP adds no endpoint / route / WebSocket schema, changes no `ClientMessage` / `ServerMessage`, changes no `SessionRecord` / `session.payload`, changes no `DuplexOrchestrator`, changes no provider interface, changes no `CosyVoiceTtsProvider`, and changes no `public/**`.

本 WP 不播放音频，不实现 UI playback，不实现 runtime playback，不接 Unity，不实现 mixer / AEC / barge-in，不触 OPC，不运行 inference，不生成/读取/复制音频，不访问 `/data/joi-voice-lab/**`，不提交 audio/model/binary。

This WP plays no audio, implements no UI playback, implements no runtime playback, connects no Unity, implements no mixer / AEC / barge-in, touches no OPC, runs no inference, generates/reads/copies no audio, accesses no `/data/joi-voice-lab/**`, and commits no audio/model/binary.

本 WP 不触 Walla WEM untracked report，不直接编辑 Google Drive mirror，不发 roadshow signal，不重启 HIMO 8891。

This WP touches no Walla WEM untracked report, does not directly edit the Google Drive mirror, sends no roadshow signal, and does not restart HIMO 8891.

## 13. Follow-up WPs / 后续 WP

推荐下一步是 `WP-VOICE-DUPLEX-10E-MICRO-RESPONSE-REVIEW-ASSET-FILE-STAGING-DEC`，只决定是否、如何把已授权 WAV 放入 existing artifact route root，并明确 copy/checksum/lifecycle/no-binary policy。

The recommended next step is `WP-VOICE-DUPLEX-10E-MICRO-RESPONSE-REVIEW-ASSET-FILE-STAGING-DEC`, limited to deciding whether and how authorized WAV files may be placed under the existing artifact route root with explicit copy/checksum/lifecycle/no-binary policy.

如果 Owner 想先看 UI 而不是文件 staging，则应启动 `WP-VOICE-DUPLEX-10E-MICRO-RESPONSE-DEV-ONLY-MANUAL-REVIEW-UI-DEC`，但它不得自动播放，不得改 endpoint/schema，并且必须依赖 10C + 10D 的安全输出。

If the Owner prefers UI review before file staging, start `WP-VOICE-DUPLEX-10E-MICRO-RESPONSE-DEV-ONLY-MANUAL-REVIEW-UI-DEC`; it must not autoplay, must not change endpoints/schemas, and must depend on safe outputs from 10C plus 10D.

runtime-triggered playback、Unity playback、streaming audio、mixer、ducking、AEC/no-self-trigger 与 micro-response runtime policy 仍全部 deferred，必须由独立 DEC 授权。

Runtime-triggered playback, Unity playback, streaming audio, mixer, ducking, AEC/no-self-trigger, and micro-response runtime policy all remain deferred and must be authorized by separate DECs.

## 14. Acceptance Criteria / 验收标准

验收要求包括：Doc120 与 DEC-106 落地；metadata-only staging helper 与 targeted tests 落地；raw live registry entry 被拒绝；safe summary 可以 staged；10C descriptor compatibility 可验证；无 `public/**` / endpoint / WebSocket / provider / runtime / OPC / audio binary 改动。

Acceptance requires Doc120 and DEC-106 to land; the metadata-only staging helper and targeted tests to land; raw live registry entries to be rejected; safe summaries to be stageable; 10C descriptor compatibility to be verified; and no `public/**`, endpoint, WebSocket, provider, runtime, OPC, or audio-binary changes.

验证还要求 `Docs/DOC_MANIFEST.json` parse pass、`git diff --check` pass、targeted tests pass、full unit tests pass、`npm run build` pass、`npm run after:verify` pass、staged audio/binary guard pass、forbidden path guard pass 与 Walla WEM untouched。

Validation also requires `Docs/DOC_MANIFEST.json` parse pass, `git diff --check` pass, targeted tests pass, full unit tests pass, `npm run build` pass, `npm run after:verify` pass, staged audio/binary guard pass, forbidden-path guard pass, and Walla WEM untouched.
