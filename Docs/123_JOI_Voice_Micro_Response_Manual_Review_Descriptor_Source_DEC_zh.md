# JOI Voice Micro-response Manual Review Descriptor Source DEC / JOI 语音 Micro-response 手动评审 Descriptor Source 决策

状态：已接受。
Status: Accepted.

WP：`WP-VOICE-DUPLEX-10H-MICRO-RESPONSE-MANUAL-REVIEW-DESCRIPTOR-SOURCE-DEC-AND-SAFE-IMPLEMENT-GOAL`。
WP: `WP-VOICE-DUPLEX-10H-MICRO-RESPONSE-MANUAL-REVIEW-DESCRIPTOR-SOURCE-DEC-AND-SAFE-IMPLEMENT-GOAL`.

基线：`228f9b1 feat(voice): add micro-response manual review UI`。
Baseline: `228f9b1 feat(voice): add micro-response manual review UI`.

DEC：`DEC-109`。
DEC: `DEC-109`.

---

## 1. 目的 / Purpose

本 DEC 决定 10H 的 manual review descriptor source 边界：它只把 already-safe 的 10C / 10D / 10F 结果整理成 diagnostics-ready `micro_response_manual_review_descriptor` object，不做 live `debug_snapshot` 挂载。
This DEC defines the 10H manual review descriptor source boundary: it only formats already-safe 10C / 10D / 10F results into a diagnostics-ready `micro_response_manual_review_descriptor` object and does not attach it to live `debug_snapshot`.

本 WP 的目标是补上 10G renderer 所期待的数据形状，但不把本轮扩展成 endpoint、route、WebSocket、runtime、public UI、OPC、TTS、audio generation 或 playback 工作。
The goal of this WP is to provide the data shape expected by the 10G renderer without expanding this round into endpoint, route, WebSocket, runtime, public UI, OPC, TTS, audio generation, or playback work.

## 2. 背景 / Context

10C 已有 dev-only manual playback descriptor adapter；10D 已有 metadata-only review asset staging；10F 已有 operator-confirmed file staging result；10G 已有 Debug Console renderer，并期待 `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`。
10C already has the dev-only manual playback descriptor adapter; 10D has metadata-only review asset staging; 10F has the operator-confirmed file staging result; 10G has the Debug Console renderer and expects `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`.

只读检查确认：当前没有 live descriptor source 把 10C / 10D / 10F 的安全结果挂入 `debug_snapshot.payload.diagnostics`。已知 live attachment 若触碰 `DuplexOrchestrator.getSnapshot(...)`，属于 frozen-sensitive path。
Read-only inspection confirmed that no live descriptor source currently attaches 10C / 10D / 10F safe results into `debug_snapshot.payload.diagnostics`. Known live attachment would become a frozen-sensitive path if it touches `DuplexOrchestrator.getSnapshot(...)`.

## 3. 问题 / Problem

问题不是如何播放音频，而是如何在不新增 contract 的情况下，把已经通过 10C / 10D / 10F 的安全 metadata 转换成 10G 可验证、可拒绝、可缺席的 descriptor shape。
The problem is not how to play audio; it is how to convert metadata already proven safe by 10C / 10D / 10F into a 10G-verifiable, rejectable, and safely absent descriptor shape without adding a new contract.

如果 descriptor source 混入 file staging、runtime hook、WebSocket schema、endpoint、provider、OPC 或 playback，就会破坏 10A-10G 一直维持的治理分层。
If the descriptor source mixes in file staging, runtime hooks, WebSocket schema, endpoints, providers, OPC, or playback, it breaks the governance layering preserved across 10A-10G.

## 4. 边界定义 / Boundary Definition

manual review descriptor source 是纯 internal formatter / validator。它接受 already-safe 10C playback descriptor result、10D review asset staging result 和 10F file staging result，并输出 diagnostics-ready object。
The manual review descriptor source is a pure internal formatter / validator. It accepts already-safe 10C playback descriptor results, 10D review asset staging results, and 10F file staging results, then emits a diagnostics-ready object.

它不是 file stager，不读取音频，不复制音频，不创建 endpoint/route，不创建 WebSocket message，不渲染 Debug Console，不导入 provider/TTS/OPC/runtime/public 模块，也不触发 playback。
It is not a file stager, reads no audio, copies no audio, creates no endpoint/route, creates no WebSocket message, renders no Debug Console UI, imports no provider/TTS/OPC/runtime/public modules, and triggers no playback.

live `debug_snapshot` integration 是另一个边界；若未来需要把 descriptor 挂入 live snapshot，必须由 10I 或后续 WP 单独授权。
Live `debug_snapshot` integration is a separate boundary; if a future WP needs to attach the descriptor into live snapshots, 10I or a later WP must authorize it separately.

## 5. 选项 / Options

Option A：DEC-only，descriptor source 延后。此选项安全但无法补上 10G renderer 的安全数据源形状。
Option A: DEC-only with the descriptor source deferred. This is safe but does not provide the safe data-source shape expected by the 10G renderer.

Option B：仅实现纯 internal descriptor source。它在 `src/voice` 新增无副作用 module，输出 sanitized `micro_response_manual_review_descriptor`，但不做 live attachment。
Option B: implement only the pure internal descriptor source. It adds a side-effect-free module under `src/voice`, emits sanitized `micro_response_manual_review_descriptor`, and does not perform live attachment.

Option C：纯 source 加未来 frozen ledger。此选项过早，因为未来 live integration 是否需要 ledger 应由 10I 单独决定。
Option C: pure source plus a future frozen ledger. This is premature because whether future live integration needs a ledger should be decided separately by 10I.

Option D：立即 live `debug_snapshot` integration。此选项在本 WP 中拒绝，因为没有证明存在 non-frozen safe assembly point。
Option D: immediate live `debug_snapshot` integration. This is rejected in this WP because no non-frozen safe assembly point was proven.

Option E：新增 endpoint 或 WebSocket descriptor source。此选项拒绝，因为它扩大 contract surface。
Option E: add an endpoint or WebSocket descriptor source. This is rejected because it expands the contract surface.

Option F：通过 playback、runtime-triggered generation 或 audio element 生成 descriptor。此选项拒绝，因为 descriptor source 必须 metadata-only。
Option F: generate descriptors through playback, runtime-triggered generation, or audio elements. This is rejected because the descriptor source must remain metadata-only.

## 6. 决策 / Decision

选择 Option B：新增 `src/voice/microResponseManualReviewDescriptorSource.ts` 与 targeted tests。
Selected Option B: add `src/voice/microResponseManualReviewDescriptorSource.ts` and targeted tests.

本 WP 不创建 frozen exception ledger，不修改 `DuplexOrchestrator`，不修改 `public/**`，不接 live `debug_snapshot`。
This WP creates no frozen exception ledger, changes no `DuplexOrchestrator`, changes no `public/**`, and does not wire live `debug_snapshot`.

## 7. Gates / Gates

ready descriptor 必须同时满足 literal `"true"` 的五个 gate：`JOI_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENABLED`、`JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED`、`JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED`、`JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED`、`JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED`。
A ready descriptor requires all five gates to be literal `"true"`: `JOI_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENABLED`, `JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED`, `JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED`, `JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED`, and `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED`.

source 不要求 `JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true`；该 gate 继续保留给未来 runtime playback DEC。
The source does not require `JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true`; that gate remains reserved for a future runtime playback DEC.

## 8. 数据规则 / Data Rules

允许输出字段仅限 status、assetId、registryId、safe label、safe category、safe playback URL、dev/manual/client-visible sentinel、generatedAudio=false、runtimeTriggered=false、playbackStarted=false、staged state、safe reason、source-chain status 与 redaction sentinels。
Allowed output fields are limited to status, assetId, registryId, safe label, safe category, safe playback URL, dev/manual/client-visible sentinels, generatedAudio=false, runtimeTriggered=false, playbackStarted=false, staged state, safe reason, source-chain status, and redaction sentinels.

禁止消费或暴露 raw source path、raw destination path、`/data/joi-voice-lab/**`、OPC path、provider payload、raw/base64 audio、transcript、prompt/text、client/server/session/message payload、full registry metadata、stack trace 或 raw logs。
The source must not consume or expose raw source paths, raw destination paths, `/data/joi-voice-lab/**`, OPC paths, provider payloads, raw/base64 audio, transcripts, prompt/text, client/server/session/message payloads, full registry metadata, stack traces, or raw logs.

safe playback URL 必须以 `/audio/tts-audio/micro_response_dev/` 开头，以 `.wav` 结尾，并匹配 sanitized registry-id filename；path traversal、protocol、absolute path、encoded traversal、null-like marker、`/data` 与 unsafe filename 均必须阻断。
The safe playback URL must start with `/audio/tts-audio/micro_response_dev/`, end in `.wav`, and match a sanitized registry-id filename; path traversal, protocols, absolute paths, encoded traversal, null-like markers, `/data`, and unsafe filenames must be blocked.

## 9. Contract Impact / Contract 影响

本 DEC 对 endpoint、route、WebSocket schema/message、`ClientMessage`、`ServerMessage`、`SessionRecord` / `session.payload`、provider interface、`CosyVoiceTtsProvider`、`public/**` 与 `DuplexOrchestrator` 均无影响。
This DEC has no impact on endpoints, routes, WebSocket schema/messages, `ClientMessage`, `ServerMessage`, `SessionRecord` / `session.payload`, provider interfaces, `CosyVoiceTtsProvider`, `public/**`, or `DuplexOrchestrator`.

本 source 只产生 diagnostics-ready object；是否以及如何挂入 live snapshot 由后续 WP 决策。
This source only produces a diagnostics-ready object; whether and how it is attached into live snapshots is deferred to a later WP.

## 10. 验收 / Acceptance Criteria

验收要求 targeted source tests、10F file staging tests、10C adapter tests、10G UI tests、build、full unit、docs bilingual check、manifest JSON parse、diff checks、after:verify、forbidden surface guards 与 audio/model/binary guard 全部通过。
Acceptance requires targeted source tests, 10F file staging tests, 10C adapter tests, 10G UI tests, build, full unit, docs bilingual check, manifest JSON parse, diff checks, after:verify, forbidden surface guards, and audio/model/binary guard to pass.

## 11. 红线 / Redlines

不实现 endpoint/route；不改 WebSocket schema/message；不改 `ClientMessage` / `ServerMessage`；不改 `SessionRecord` / `session.payload`；不改 `DuplexOrchestrator`；不改 provider interface / `CosyVoiceTtsProvider`；不改 `public/**`。
No endpoint/route implementation; no WebSocket schema/message change; no `ClientMessage` / `ServerMessage` change; no `SessionRecord` / `session.payload` change; no `DuplexOrchestrator` change; no provider interface / `CosyVoiceTtsProvider` change; no `public/**` change.

不触 runtime-triggered playback、autoplay、programmatic play、OPC、TTS、inference、`/data/joi-voice-lab/**`、raw transcript/audio/path/message payload、raw source/destination path、audio/model/binary、Walla WEM 或 Google Drive mirror。
No runtime-triggered playback, autoplay, programmatic play, OPC, TTS, inference, `/data/joi-voice-lab/**`, raw transcript/audio/path/message payload, raw source/destination path, audio/model/binary, Walla WEM, or Google Drive mirror.

## 12. 后续 WP / Follow-up WP

推荐后续 WP：`WP-VOICE-DUPLEX-10I-MICRO-RESPONSE-MANUAL-REVIEW-DESCRIPTOR-SNAPSHOT-INTEGRATION-DEC`。
Recommended follow-up WP: `WP-VOICE-DUPLEX-10I-MICRO-RESPONSE-MANUAL-REVIEW-DESCRIPTOR-SNAPSHOT-INTEGRATION-DEC`.

10I 应只讨论是否建立 frozen exception ledger，以及如何在不新增 endpoint/route/WebSocket/provider/public UI/playback 的情况下，把已验证 source 挂入 live `debug_snapshot.payload.diagnostics`。
10I should only decide whether to create a frozen exception ledger and how to attach the validated source into live `debug_snapshot.payload.diagnostics` without adding endpoints/routes/WebSocket/provider/public UI/playback.


## 历史正文保留 / Historical Body Preserved

# JOI Voice Micro-response Manual Review Descriptor Source DEC / JOI 语音 Micro-response 手动评审 Descriptor Source 决策

Status: Accepted / 状态：已接受

WP: `WP-VOICE-DUPLEX-10H-MICRO-RESPONSE-MANUAL-REVIEW-DESCRIPTOR-SOURCE-DEC-AND-SAFE-IMPLEMENT-GOAL`

Baseline: `228f9b1 feat(voice): add micro-response manual review UI`

DEC: `DEC-109`

---

## 1. Context / 背景

10A / DEC-105 chose a future dev-only, manual, asset-only playback boundary for Owner listening review. It did not authorize runtime-triggered playback, client-visible runtime events, endpoint changes, WebSocket changes, OPC / TTS / inference, Unity, mixer, AEC, or audio generation.

10A / DEC-105 选择了未来 dev-only、manual、asset-only 的 Owner 听感评审边界。它没有授权 runtime-triggered playback、client-visible runtime event、endpoint change、WebSocket change、OPC / TTS / inference、Unity、mixer、AEC 或 audio generation。

10C implemented a pure manual playback descriptor adapter. 10D implemented metadata-only review asset staging. 10F implemented operator-confirmed dev-only file staging that returns safe descriptor metadata. 10G implemented a Debug Console renderer for the future diagnostics key `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`.

10C 实现了纯手动播放 descriptor adapter。10D 实现了 metadata-only review asset staging。10F 实现了 operator-confirmed、dev-only 的 file staging，并返回 safe descriptor metadata。10G 实现了 Debug Console renderer，可消费未来 diagnostics key：`debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`。

Read-only inspection for 10H found that this key exists only as a UI expectation. No current live source attaches a manual review descriptor into `debug_snapshot.payload.diagnostics`, and the known live snapshot attachment pattern is frozen-sensitive when it touches `DuplexOrchestrator.getSnapshot(...)`.

10H 的只读检查发现，该 key 目前只是 UI 期望。当前没有 live source 把 manual review descriptor 挂入 `debug_snapshot.payload.diagnostics`，而已知 live snapshot attachment 模式一旦触碰 `DuplexOrchestrator.getSnapshot(...)` 就属于 frozen-sensitive。

## 2. Problem / 问题

JOI needs a safe descriptor source that can bridge already-safe 10C / 10D / 10F results toward the 10G renderer shape, while avoiding live runtime integration until that integration is separately authorized.

JOI 需要一个安全 descriptor source，把 already-safe 的 10C / 10D / 10F 结果桥接成 10G renderer 可消费的形状，同时在独立授权前避免 live runtime integration。

The risk is scope creep: descriptor-source work could accidentally become playback work, file-staging work, endpoint work, WebSocket contract work, or frozen `DuplexOrchestrator` debug snapshot work.

风险是范围漂移：descriptor-source 工作可能误变成 playback work、file-staging work、endpoint work、WebSocket contract work，或 frozen `DuplexOrchestrator` debug snapshot work。

## 3. Definition / 定义

A manual review descriptor source is a pure internal formatter and validator. It accepts only already-safe descriptor/staging results from prior modules and emits a diagnostics-ready object for the key `micro_response_manual_review_descriptor`.

manual review descriptor source 是纯 internal formatter 与 validator。它只接受前序模块 already-safe 的 descriptor/staging result，并为 key `micro_response_manual_review_descriptor` 输出 diagnostics-ready object。

It is not a file stager, audio reader, route, WebSocket message, Debug Console renderer, scheduler, provider, TTS caller, or audio playback trigger.

它不是 file stager、audio reader、route、WebSocket message、Debug Console renderer、scheduler、provider、TTS caller 或 audio playback trigger。

## 4. Boundary Differences / 边界区别

10C creates route-shaped metadata for approved dev/manual assets. It does not check staged file existence, read audio, copy audio, render UI, or attach live diagnostics.

10C 为 approved dev/manual asset 创建 route-shaped metadata。它不检查 staged file existence，不读取音频，不复制音频，不渲染 UI，也不挂 live diagnostics。

10D classifies whether a review asset is safe enough for future staging. It emits safe asset metadata but no URL and no file operation.

10D 判断 review asset 是否足够安全，可供未来 staging 使用。它输出 safe asset metadata，但不输出 URL，也不执行 file operation。

10F copies an operator-provided `.wav` into ignored local dev cache after strict manual gates and returns a safe descriptor. It is the only step in this chain that may copy a file, and 10H must not call it.

10F 在 strict manual gates 后把 operator-provided `.wav` 复制到 ignored local dev cache，并返回 safe descriptor。它是链路中唯一可以复制文件的步骤，而 10H 不得调用它。

10G consumes a safe descriptor shape and may create a browser-native `<audio controls preload="none">` element for manual Owner review. It does not create descriptors, stage files, or trigger playback programmatically.

10G 消费 safe descriptor shape，并可为 manual Owner review 创建浏览器原生 `<audio controls preload="none">` 元素。它不创建 descriptor，不暂存文件，也不 programmatically trigger playback。

Live `debug_snapshot` integration is the act of attaching a descriptor object into runtime snapshot diagnostics. If it requires `DuplexOrchestrator.getSnapshot(...)`, it requires a separate frozen-path authorization.

Live `debug_snapshot` integration 是把 descriptor object 挂入 runtime snapshot diagnostics 的行为。如果它需要 `DuplexOrchestrator.getSnapshot(...)`，则需要独立 frozen-path authorization。

Actual audio playback is the act of starting or automating sound output. 10H does not authorize it, and `JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` remains reserved for a later runtime playback DEC.

Actual audio playback 是启动或自动化声音输出的行为。10H 不授权该行为，`JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` 继续保留给后续 runtime playback DEC。

## 5. Allowed and Forbidden Inputs / 允许与禁止输入

The source may consume only already-safe return values from 10C, 10D, and 10F: the 10C available descriptor result, the 10D staged safe asset result, and the 10F staged file descriptor result. It may also consume an explicit environment-like object for gate resolution.

该 source 只可消费 10C、10D、10F already-safe return value：10C available descriptor result、10D staged safe asset result，以及 10F staged file descriptor result。它也可消费显式 environment-like object 以解析 gate。

The source must never consume or expose raw source paths, raw destination paths, `/data/joi-voice-lab/**`, OPC paths, provider payloads, raw audio bytes, base64 audio, transcript, prompt/text, `ClientMessage`, `ServerMessage`, `SessionRecord`, `session.payload`, WebSocket payloads, full registry metadata blobs, stack traces, logs, or real audio/model binaries.

该 source 绝不能消费或暴露 raw source path、raw destination path、`/data/joi-voice-lab/**`、OPC path、provider payload、raw audio bytes、base64 audio、transcript、prompt/text、`ClientMessage`、`ServerMessage`、`SessionRecord`、`session.payload`、WebSocket payload、full registry metadata blob、stack trace、log，或 real audio/model binary。

If forbidden fields or values appear in supplied objects, the source must block the descriptor and emit a safe blocked status without echoing the forbidden content.

如果 supplied object 中出现 forbidden field 或 value，source 必须阻断 descriptor，并输出 safe blocked status，且不得回显 forbidden content。

## 6. Options / 选项

Option A — DEC-only; descriptor source deferred. This is not selected because a pure source can be implemented without forbidden changes.

Option A — 只写 DEC，descriptor source 延后。该选项未选择，因为纯 source 可以在不做 forbidden change 的前提下实现。

Option B — Pure internal descriptor source only. This implements a pure module that accepts already-safe 10C / 10D / 10F results and emits a sanitized diagnostics-ready `micro_response_manual_review_descriptor`. It does not attach that descriptor to live `debug_snapshot`.

Option B — 仅实现纯 internal descriptor source。该选项实现一个纯 module，接受 already-safe 的 10C / 10D / 10F result，并输出 sanitized diagnostics-ready `micro_response_manual_review_descriptor`。它不会把该 descriptor 挂入 live `debug_snapshot`。

Option C — Pure source plus future frozen ledger. This is deferred because future integration should receive its own DEC and ledger after the pure source is validated.

Option C — 纯 source 加未来 frozen ledger。该选项延后，因为 future integration 应在 pure source 验证后通过独立 DEC 与 ledger 授权。

Option D — Immediate live `debug_snapshot` integration. This is rejected for 10H because no safe non-frozen diagnostics assembly point was proven.

Option D — 立即 live `debug_snapshot` integration。该选项在 10H 中被拒绝，因为只读证据没有证明存在 safe non-frozen diagnostics assembly point。

Option E — Endpoint or WebSocket descriptor source. This is rejected because it conflicts with the no-endpoint and no-WebSocket redlines.

Option E — Endpoint 或 WebSocket descriptor source。该选项被拒绝，因为它与 no-endpoint 与 no-WebSocket 红线冲突。

Option F — Playback or runtime-triggered generation. This is rejected because a descriptor source is metadata-only and must not perform side effects.

Option F — 播放或 runtime-triggered generation。该选项被拒绝，因为 descriptor source 只是 metadata-only，绝不能执行 side effect。

## 7. Decision / 决策

Select Option B: implement `src/voice/microResponseManualReviewDescriptorSource.ts` as a pure internal descriptor source and add targeted tests. Do not implement live `debug_snapshot` integration in this WP.

选择 Option B：实现 `src/voice/microResponseManualReviewDescriptorSource.ts` 作为纯 internal descriptor source，并新增 targeted tests。本 WP 不实现 live `debug_snapshot` integration。

The descriptor key is `micro_response_manual_review_descriptor`. The future UI path remains `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`.

descriptor key 为 `micro_response_manual_review_descriptor`。未来 UI path 保持 `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`。

## 8. Gates / Gates

A ready descriptor may be emitted only when these gates are literal `"true"`: `JOI_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENABLED`, `JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED`, `JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED`, `JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED`, and `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED`.

只有当以下 gate 都是 literal `"true"` 时，才可输出 ready descriptor：`JOI_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENABLED`、`JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED`、`JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED`、`JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED` 与 `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED`。

The source must not require `JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true`. That gate remains reserved for a later runtime playback DEC.

该 source 不得要求 `JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true`。该 gate 继续保留给后续 runtime playback DEC。

When the descriptor-source gate is off, the source returns `disabled`. When other required gates are missing, it returns `blocked_missing_gates`. When no source input exists, it returns `absent`.

当 descriptor-source gate 关闭时，source 返回 `disabled`。当其他 required gate 缺失时，返回 `blocked_missing_gates`。当没有 source input 时，返回 `absent`。

## 9. Descriptor Fields and URL Safety / Descriptor 字段与 URL 安全

Allowed fields include `status`, `assetId`, `registryId`, safe `label`, safe `category`, safe `playbackUrl`, `devOnly=true`, `manualOnly=true`, `clientVisibleAudio=true`, `generatedAudio=false`, `runtimeTriggered=false`, `playbackStarted=false`, `staged=true`, safe reason/status code, redaction sentinels, and a nested safe descriptor copied only from the 10F allowlist.

允许字段包括 `status`、`assetId`、`registryId`、safe `label`、safe `category`、safe `playbackUrl`、`devOnly=true`、`manualOnly=true`、`clientVisibleAudio=true`、`generatedAudio=false`、`runtimeTriggered=false`、`playbackStarted=false`、`staged=true`、safe reason/status code、redaction sentinel，以及只从 10F allowlist 复制的 nested safe descriptor。

Forbidden fields include raw source path, raw destination path, `/data/joi-voice-lab/**`, OPC path, provider payload, raw audio bytes, base64 audio, transcript, prompt/text, `ClientMessage`, `ServerMessage`, `SessionRecord`, `session.payload`, WebSocket payload, full registry metadata blob, stack traces, and logs.

禁止字段包括 raw source path、raw destination path、`/data/joi-voice-lab/**`、OPC path、provider payload、raw audio bytes、base64 audio、transcript、prompt/text、`ClientMessage`、`ServerMessage`、`SessionRecord`、`session.payload`、WebSocket payload、full registry metadata blob、stack trace 与 log。

The safe playback URL must start with `/audio/tts-audio/micro_response_dev/`, end in `.wav`, and match the sanitized registry-id filename policy. It must reject `..`, backslashes, protocol prefixes, encoded traversal, null-like characters, `/data`, absolute filesystem paths, non-`.wav` suffixes, and unsafe filename characters.

safe playback URL 必须以 `/audio/tts-audio/micro_response_dev/` 开头，以 `.wav` 结尾，并符合 sanitized registry-id filename policy。它必须拒绝 `..`、backslash、protocol prefix、encoded traversal、null-like character、`/data`、absolute filesystem path、非 `.wav` 后缀与 unsafe filename character。

## 10. Contract, Runtime, and Client Impact / Contract、Runtime 与 Client 影响

There is no endpoint impact, no route impact, no WebSocket schema/message impact, no `ClientMessage` impact, no `ServerMessage` impact, no `SessionRecord` / `session.payload` impact, no provider interface impact, and no `CosyVoiceTtsProvider` impact.

本决策不影响 endpoint、route、WebSocket schema/message、`ClientMessage`、`ServerMessage`、`SessionRecord` / `session.payload`、provider interface 或 `CosyVoiceTtsProvider`。

The source does not import provider, TTS, OPC, route, server, WebSocket, public UI, or `DuplexOrchestrator` modules. It performs no file I/O, network I/O, audio read/copy/generation, staging, scheduler call, or playback.

该 source 不导入 provider、TTS、OPC、route、server、WebSocket、public UI 或 `DuplexOrchestrator` module。它不执行 file I/O、network I/O、audio read/copy/generation、staging、scheduler call 或 playback。

The Debug Console renderer from 10G remains unchanged in this WP. The source only defines the safe object shape that a future authorized integration may attach.

10G 的 Debug Console renderer 在本 WP 中保持不变。source 只定义未来授权 integration 可以挂载的 safe object shape。

## 11. Tests and Acceptance Criteria / 测试与验收标准

Tests must prove source gate defaults off, literal-true gate behavior, missing input absent behavior, required gate blocking, no `JOI_MICRO_RESPONSE_PLAYBACK_ENABLED` dependency, ready descriptor allowlist fields, raw path redaction, `/data` rejection, transcript/prompt/message payload rejection, unsafe URL rejection, input non-mutation, no file/staging/playback calls, no forbidden imports, 10C compatibility, 10F compatibility, 10G UI compatibility, and full unit pass.

测试必须证明 source gate 默认关闭、literal-true gate 行为、missing input absent 行为、required gate blocking、不依赖 `JOI_MICRO_RESPONSE_PLAYBACK_ENABLED`、ready descriptor allowlist fields、raw path redaction、`/data` rejection、transcript/prompt/message payload rejection、unsafe URL rejection、input non-mutation、no file/staging/playback calls、no forbidden imports、10C compatibility、10F compatibility、10G UI compatibility，以及 full unit pass。

Acceptance requires this bilingual DEC, the pure source, targeted tests, existing 10C / 10F / 10G tests staying green, build and full unit tests passing, docs checker passing, manifest JSON parsing, diff checks passing, after-action verification passing, and forbidden-surface/audio-binary guards staying clean.

验收要求本双语 DEC、pure source、targeted tests、现有 10C / 10F / 10G tests 保持 green、build 与 full unit tests 通过、docs checker 通过、manifest JSON 可解析、diff checks 通过、after-action verification 通过，并且 forbidden-surface/audio-binary guards 保持 clean。

## 12. Redlines / 红线

No endpoint or route implementation. No WebSocket schema/message change. No `ClientMessage` / `ServerMessage` change. No `SessionRecord` / `session.payload` change. No `DuplexOrchestrator` change. No provider interface or `CosyVoiceTtsProvider` change. No `public/**` change. No runtime-triggered playback. No autoplay or programmatic play. No OPC / TTS / inference. No `/data/joi-voice-lab/**` access. No raw transcript/audio/path/message payload exposure. No raw source/destination path exposure. No audio/model/binary addition. No Walla WEM touch. No Google Drive mirror edit.

不实现 endpoint 或 route。不修改 WebSocket schema/message。不修改 `ClientMessage` / `ServerMessage`。不修改 `SessionRecord` / `session.payload`。不修改 `DuplexOrchestrator`。不修改 provider interface 或 `CosyVoiceTtsProvider`。不修改 `public/**`。不实现 runtime-triggered playback。不 autoplay 或 programmatic play。不触 OPC / TTS / inference。不访问 `/data/joi-voice-lab/**`。不暴露 raw transcript/audio/path/message payload。不暴露 raw source/destination path。不添加 audio/model/binary。不触 Walla WEM。不编辑 Google Drive mirror。

## 13. Follow-up WPs / 后续 WP

Recommended next WP: `WP-VOICE-DUPLEX-10I-MICRO-RESPONSE-MANUAL-REVIEW-DESCRIPTOR-SNAPSHOT-INTEGRATION-DEC`.

推荐下一 WP：`WP-VOICE-DUPLEX-10I-MICRO-RESPONSE-MANUAL-REVIEW-DESCRIPTOR-SNAPSHOT-INTEGRATION-DEC`。

That WP should decide whether a frozen exception ledger is needed to attach the already-validated descriptor source to live `debug_snapshot.payload.diagnostics` without endpoint, route, WebSocket, provider, public UI, or playback changes.

该 WP 应决定是否需要 frozen exception ledger，以便在不修改 endpoint、route、WebSocket、provider、public UI 或 playback 的情况下，把 already-validated descriptor source 挂入 live `debug_snapshot.payload.diagnostics`。
