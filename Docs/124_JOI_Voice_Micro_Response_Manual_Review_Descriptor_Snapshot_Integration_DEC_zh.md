# Doc 124 - JOI Voice Micro-response Manual Review Descriptor Snapshot Integration DEC

## 1. 状态 / Status

状态：Accepted。DEC-110 选择 Option B，即只授权未来 `WP-VOICE-DUPLEX-10J-MICRO-RESPONSE-MANUAL-REVIEW-DESCRIPTOR-SNAPSHOT-INTEGRATION-IMPLEMENT` 使用窄冻结例外，把 10H 的安全 descriptor source 接入 live `debug_snapshot.payload.diagnostics`。

Status: Accepted. DEC-110 selects Option B: authorize only a narrow frozen exception for future `WP-VOICE-DUPLEX-10J-MICRO-RESPONSE-MANUAL-REVIEW-DESCRIPTOR-SNAPSHOT-INTEGRATION-IMPLEMENT` to attach the 10H safe descriptor source into live `debug_snapshot.payload.diagnostics`.

本 WP 是 DEC 和授权工作，不实现 live integration，不修改 `src/**`、`public/**`、`tests/**`、endpoint、route、WebSocket schema、message contract、provider、OPC、TTS、inference、audio 或 `/data/joi-voice-lab/**`。

This WP is a DEC and authorization step only. It implements no live integration and changes no `src/**`, `public/**`, `tests/**`, endpoint, route, WebSocket schema, message contract, provider, OPC, TTS, inference, audio, or `/data/joi-voice-lab/**`.

## 2. 背景 / Context

10A 到 10H 已把 micro-response manual review 链条拆成小块：10A 授权 dev-only manual playback 边界，10B 规划 existing `/audio/tts-audio/` dumb byte route fit，10C 生成安全 playback descriptor，10D 做 metadata-only review asset staging，10E 授权 future file staging，10F 实现 dev/operator file staging helper，10G 实现只读 Debug Console renderer，10H 实现 default-off、side-effect-free descriptor source。

10A through 10H split the micro-response manual review line into small pieces: 10A authorized the dev-only manual playback boundary, 10B planned fit for the existing `/audio/tts-audio/` dumb byte route, 10C produced a safe playback descriptor, 10D added metadata-only review asset staging, 10E authorized future file staging, 10F implemented the dev/operator file staging helper, 10G implemented a read-only Debug Console renderer, and 10H implemented a default-off, side-effect-free descriptor source.

10G renderer 期望读取 `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`，但 10G 故意不创建 live descriptor source。10H 创建了 source，但也故意不接入 live `debug_snapshot`，不创建 frozen ledger。

The 10G renderer expects `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`, but 10G intentionally did not create a live descriptor source. 10H created the source, but also intentionally did not wire it into live `debug_snapshot` or create a frozen ledger.

## 3. 问题 / Problem

本 DEC 要决定 manual review descriptor 是否以及如何进入 live `debug_snapshot.payload.diagnostics`，同时保持 dev-only、manual-review-only、descriptor-only、default-off、no-playback 和 no-runtime-side-effect 的边界。

This DEC decides whether and how the manual review descriptor may enter live `debug_snapshot.payload.diagnostics` while preserving dev-only, manual-review-only, descriptor-only, default-off, no-playback, and no-runtime-side-effect boundaries.

“manual review descriptor snapshot integration” 只表示 snapshot read path 可以附加一个已经由 10H 生成并清洗过的 descriptor object。它不是实际 browser playback，不是 runtime-triggered playback，不是 staging/copying/read audio，不是 endpoint 或 WebSocket source。

“Manual review descriptor snapshot integration” means only that the snapshot read path may attach a descriptor object already generated and sanitized by 10H. It is not actual browser playback, runtime-triggered playback, staging/copying/reading audio, or an endpoint or WebSocket source.

## 4. 只读发现 / Read-only Findings

10H descriptor source 位于 `src/voice/microResponseManualReviewDescriptorSource.ts`，它只接受 10C playback descriptor、10D review asset staging result 与 10F file staging result，并输出 diagnostics-ready `micro_response_manual_review_descriptor`。

The 10H descriptor source lives at `src/voice/microResponseManualReviewDescriptorSource.ts`. It accepts only the 10C playback descriptor, 10D review asset staging result, and 10F file staging result, then emits a diagnostics-ready `micro_response_manual_review_descriptor`.

live `debug_snapshot.payload.diagnostics` 当前由 `src/orchestrator/duplexOrchestrator.ts` 的 `getSnapshot(sessionId, diagnostics?)` 和内部 diagnostics merge path 组装。现有 09V 已用同一路径把 `micro_response_sink_summary` 合入 diagnostics。

Live `debug_snapshot.payload.diagnostics` is currently assembled through `getSnapshot(sessionId, diagnostics?)` and the internal diagnostics merge path in `src/orchestrator/duplexOrchestrator.ts`. Existing 09V already uses the same path to merge `micro_response_sink_summary` into diagnostics.

本次只读检查没有发现已经存在、已接入 live snapshot、且非冻结的 diagnostics assembly module 可以直接承载 10H descriptor source。已有 precomputed helper 属于显式 helper，不是 live snapshot assembly point。

This read-only inspection did not find an existing non-frozen diagnostics assembly module that is already wired into live snapshots and can directly host the 10H descriptor source. Existing precomputed helpers are explicit helpers, not the live snapshot assembly point.

因此，若要在未来实现 live attachment，最小可信路径是触碰 `src/orchestrator/duplexOrchestrator.ts` 的 snapshot diagnostics assembly。该文件属于冻结实现路径，必须先有新的、10I/10J 专用 frozen exception ledger。

Therefore, future live attachment requires the smallest credible touch in the snapshot diagnostics assembly inside `src/orchestrator/duplexOrchestrator.ts`. That file is a frozen implementation path and requires a new 10I/10J-specific frozen exception ledger before implementation.

## 5. 概念边界 / Concept Boundaries

10H descriptor source 是内部 source 函数，只负责把已经安全的 10C/10D/10F 证据转换为 diagnostics-ready descriptor。它不调用 staging，不读取文件，不复制文件，不播放，不发网络请求。

The 10H descriptor source is an internal source function. It only converts already-safe 10C/10D/10F evidence into a diagnostics-ready descriptor. It does not call staging, read files, copy files, play audio, or make network requests.

`debug_snapshot.payload.diagnostics` 是现有 debug snapshot payload 内的 diagnostics 扩展容器。把 descriptor 放进去只改变 snapshot 内容，不应改变 WebSocket message type、HTTP endpoint、route 或 client/server schema。

`debug_snapshot.payload.diagnostics` is the existing diagnostics extension container inside the debug snapshot payload. Placing a descriptor there changes only snapshot content and must not change WebSocket message types, HTTP endpoints, routes, or client/server schemas.

10G Debug Console renderer-only UI 是只读消费方。它可以渲染已验证的 descriptor，并且只有在 future descriptor ready 时创建 `<audio controls preload="none">`；它不 autoplay、不 programmatic play、不触 runtime playback。

The 10G Debug Console renderer-only UI is a read-only consumer. It can render a validated descriptor and creates `<audio controls preload="none">` only when a future descriptor is ready; it does not autoplay, programmatically play, or trigger runtime playback.

browser playback 是 Owner 在 dev console 中手动点击已有 `<audio controls>` 的行为。它与 snapshot integration 不同，且仍受 10A/10C/10F/10G 的 dev-only manual-review gates 约束。

Browser playback is the Owner manually clicking existing `<audio controls>` in the dev console. It is distinct from snapshot integration and remains constrained by the 10A/10C/10F/10G dev-only manual-review gates.

runtime-triggered playback 是由 JOI runtime 自动发声或触发播放。它不在 10I 或未来 10J 范围内，仍需要独立 DEC。

Runtime-triggered playback means JOI runtime automatically speaks or triggers playback. It is outside 10I and future 10J scope and still requires a separate DEC.

## 6. 决策选项 / Options

Option A - No live snapshot integration yet：保留 10H source 但不接入 live snapshot。如果 integration point 不清楚或安全性不足，应选择该选项。

Option A - No live snapshot integration yet: keep the 10H source available but unattached. This should be selected if the integration point is unclear or unsafe.

Option B - Authorize narrow frozen exception ledger for future `getSnapshot(...)` integration：创建精确 ledger，授权未来 10J 只触碰 `src/orchestrator/duplexOrchestrator.ts` 的 snapshot diagnostics assembly。10I 不实现。

Option B - Authorize a narrow frozen exception ledger for future `getSnapshot(...)` integration: create a precise ledger authorizing future 10J to touch only the snapshot diagnostics assembly in `src/orchestrator/duplexOrchestrator.ts`. 10I does not implement it.

Option C - Non-frozen diagnostics assembly integration：如果未来发现已经接入 live snapshot 的非冻结 diagnostics assembly module，可在独立 WP 中使用它，无需 frozen ledger。当前证据不支持该选项。

Option C - Non-frozen diagnostics assembly integration: if a future inspection finds a non-frozen diagnostics assembly module already wired into live snapshots, a separate WP may use it without a frozen ledger. Current evidence does not support this option.

Option D - Immediate integration implementation：只有在安全非冻结路径存在且无需 contract/runtime/public 变化时才可立即实现。当前证据不支持，因为 live path 指向冻结 `DuplexOrchestrator`。

Option D - Immediate integration implementation: immediate implementation is allowed only when a safe non-frozen path exists and no contract/runtime/public changes are needed. Current evidence does not support it because the live path points to frozen `DuplexOrchestrator`.

Option E - Endpoint / WebSocket descriptor source：通过新 endpoint、route 或 WebSocket message 提供 descriptor。本选项拒绝，因为它扩大 contract surface，超出 manual review snapshot integration。

Option E - Endpoint / WebSocket descriptor source: provide the descriptor through a new endpoint, route, or WebSocket message. This option is rejected because it expands contract surface beyond manual review snapshot integration.

Option F - Playback/staging during snapshot：snapshot read 时执行 staging、copying、audio read、audio generation 或 playback。本选项拒绝，因为 snapshot 必须是只读 diagnostics assembly。

Option F - Playback/staging during snapshot: perform staging, copying, audio reading, audio generation, or playback during snapshot reads. This option is rejected because snapshots must remain read-only diagnostics assembly.

## 7. 决策 / Decision

DEC-110 选择 Option B。未来 10J 可以在 `JOI_FROZEN_EXCEPTION=DEC-110_10J_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SNAPSHOT_INTEGRATION` 下，最小化修改 `src/orchestrator/duplexOrchestrator.ts`，把 10H descriptor source 的结果附加到 `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`。

DEC-110 selects Option B. Future 10J may use `JOI_FROZEN_EXCEPTION=DEC-110_10J_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SNAPSHOT_INTEGRATION` to minimally modify `src/orchestrator/duplexOrchestrator.ts` and attach the 10H descriptor source result to `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`.

10I 本身不实现 live integration。10I 只创建 DEC、更新治理索引，并创建下一步 10J 的窄 frozen exception ledger。

10I itself does not implement live integration. 10I only creates the DEC, updates governance indexes, and creates the narrow frozen exception ledger for future 10J.

Option E 和 Option F 被明确拒绝。Option C 和 Option D 不在本次选择中，因为只读证据没有证明存在可用的非冻结 live diagnostics assembly path。

Option E and Option F are explicitly rejected. Option C and Option D are not selected because read-only evidence did not prove an available non-frozen live diagnostics assembly path.

## 8. 契约影响 / Contract Impact

未来 10J 不得新增 endpoint，不得修改 existing `/audio/tts-audio/` route，不得修改 WebSocket schema 或 message type，不得修改 `ClientMessage` / `ServerMessage`，不得修改 `SessionRecord` / `session.payload`。

Future 10J must not add endpoints, modify the existing `/audio/tts-audio/` route, change WebSocket schemas or message types, change `ClientMessage` / `ServerMessage`, or change `SessionRecord` / `session.payload`.

descriptor 只能出现在 `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`。它不得进入 session persistence、client command payload、server event payload、artifact route metadata 或 provider payload。

The descriptor may appear only at `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`. It must not enter session persistence, client command payloads, server event payloads, artifact route metadata, or provider payloads.

## 9. Provider 与 Runtime 影响 / Provider And Runtime Impact

未来 10J 不得修改 provider interface、`CosyVoiceTtsProvider`、TTS provider factory、artifact/audio route implementation、Unity-facing code、OPC scripts 或 package files。

Future 10J must not modify provider interfaces, `CosyVoiceTtsProvider`, the TTS provider factory, artifact/audio route implementation, Unity-facing code, OPC scripts, or package files.

snapshot read 不得调用 OPC、CosyVoice、TTS、inference、model loading、file staging、file copying、file reading、audio generation、audio playback 或 network I/O。

Snapshot reads must not call OPC, CosyVoice, TTS, inference, model loading, file staging, file copying, file reading, audio generation, audio playback, or network I/O.

## 10. Gate 与默认行为 / Gates And Default Behavior

future ready descriptor 必须继续要求 10H 的全部 gates：`JOI_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENABLED=true`、`JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED=true`、`JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED=true`、`JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true` 与 `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true`。

A future ready descriptor must continue to require all 10H gates: `JOI_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENABLED=true`, `JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED=true`, `JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED=true`, `JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true`, and `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true`.

reserved runtime playback gate `JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` 不得被 10J 要求或消费。它仍保留给未来 runtime-triggered playback DEC。

The reserved runtime playback gate `JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` must not be required or consumed by 10J. It remains reserved for a future runtime-triggered playback DEC.

当 gates 关闭、source 缺证据、staging result 不 ready、descriptor 不安全或 sink/source 不存在时，snapshot 必须保持 default absent 或输出安全 disabled/blocked descriptor，不得 throw 到 snapshot 主路径。

When gates are off, source evidence is missing, the staging result is not ready, the descriptor is unsafe, or the sink/source is absent, the snapshot must remain default absent or emit a safe disabled/blocked descriptor and must not throw through the main snapshot path.

## 11. 允许与禁止的 Descriptor 字段 / Allowed And Forbidden Descriptor Fields

允许暴露的字段只限 10H 已清洗的 descriptor shape，例如 stable registry id、status、safe label、review authorization status、duration/sha256 等安全 metadata、sanitized `/audio/tts-audio/micro_response_dev/<registry_id>.wav` URL、gate/status note 与 redaction sentinels。

Allowed fields are limited to the 10H sanitized descriptor shape, such as stable registry id, status, safe label, review authorization status, safe metadata such as duration/sha256, sanitized `/audio/tts-audio/micro_response_dev/<registry_id>.wav` URL, gate/status note, and redaction sentinels.

禁止暴露 raw source path、raw destination path、`/data/joi-voice-lab/**`、raw transcript、prompt text、message payload、session payload、client/server payload、provider payload、base64 audio、raw audio bytes、OPC path、CosyVoice internal data、TTS/inference metadata 或任何 audio/model/binary content。

Forbidden fields include raw source paths, raw destination paths, `/data/joi-voice-lab/**`, raw transcripts, prompt text, message payloads, session payloads, client/server payloads, provider payloads, base64 audio, raw audio bytes, OPC paths, CosyVoice internal data, TTS/inference metadata, or any audio/model/binary content.

## 12. Future 10J 测试要求 / Future 10J Test Requirements

future 10J 必须证明 default absent、所有 10H gates 被尊重、snapshot read 不触发 staging/copy/read/generate audio/playback、不会调用 OPC/TTS/inference、不会 mutate source/staging results，也不会创建新 staged files。

Future 10J must prove default absent behavior, respect for all 10H gates, no staging/copying/reading/generating audio/playback during snapshot reads, no OPC/TTS/inference calls, no mutation of source/staging results, and no creation of new staged files.

future 10J 必须证明 descriptor 只出现在 `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`，不会进入 `SessionRecord` / `session.payload`，不会改变 WebSocket schema/message，不暴露 raw paths，URL 保持在 `/audio/tts-audio/micro_response_dev/` 下。

Future 10J must prove the descriptor appears only at `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`, does not enter `SessionRecord` / `session.payload`, does not change WebSocket schema/messages, exposes no raw paths, and keeps URLs under `/audio/tts-audio/micro_response_dev/`.

future 10J 必须证明 existing `Micro-response dry-run` diagnostics card 不变，existing 10G manual review renderer 可以安全消费 descriptor，并且没有 audio/model/binary files 被加入 Git。

Future 10J must prove the existing `Micro-response dry-run` diagnostics card remains unchanged, the existing 10G manual review renderer can safely consume the descriptor, and no audio/model/binary files are added to Git.

## 13. 冻结例外账本 / Frozen Exception Ledger

本 DEC 创建 `scripts/gate/frozen-exceptions/DEC-110_10J_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SNAPSHOT_INTEGRATION.txt`。该 ledger 只授权 future 10J 的 exact path：`src/orchestrator/duplexOrchestrator.ts`。

This DEC creates `scripts/gate/frozen-exceptions/DEC-110_10J_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SNAPSHOT_INTEGRATION.txt`. The ledger authorizes only the future 10J exact path: `src/orchestrator/duplexOrchestrator.ts`.

ledger 不授权 broad `src/**`、broad `tests/**`、endpoint/route files、WebSocket schema files、message contract files、provider files、`public/**`、artifact/audio route implementation、OPC scripts、package files、Unity-facing code、Google Drive mirror、Walla WEM 或任何 audio/model/binary。

The ledger does not authorize broad `src/**`, broad `tests/**`, endpoint/route files, WebSocket schema files, message contract files, provider files, `public/**`, artifact/audio route implementation, OPC scripts, package files, Unity-facing code, Google Drive mirror, Walla WEM, or any audio/model/binary.

## 14. 红线 / Redlines

10I 和 future 10J 都不得把 snapshot read 变成 runtime action。snapshot integration 只能读取 already-safe in-process evidence 并输出 diagnostics metadata。

Neither 10I nor future 10J may turn snapshot reads into runtime actions. Snapshot integration may only read already-safe in-process evidence and emit diagnostics metadata.

禁止新增 endpoint、route、WebSocket schema/message、`ClientMessage` / `ServerMessage`、`SessionRecord` / `session.payload`、provider interface、`CosyVoiceTtsProvider`、`public/**` UI、Unity、OPC、TTS、inference、audio generation、audio read/copy、playback、Docker、NVIDIA NIM、roadshow signal 或 HIMO 8891 restart。

It is forbidden to add endpoints, routes, WebSocket schemas/messages, `ClientMessage` / `ServerMessage`, `SessionRecord` / `session.payload`, provider interfaces, `CosyVoiceTtsProvider`, `public/**` UI, Unity, OPC, TTS, inference, audio generation, audio read/copy, playback, Docker, NVIDIA NIM, roadshow signals, or HIMO 8891 restart.

禁止访问 `/data/joi-voice-lab/**`，禁止读取 real speech/audio binary，禁止提交 audio/model/binary，禁止触碰 Walla WEM untracked report，禁止直接编辑 Google Drive mirror。

Access to `/data/joi-voice-lab/**` is forbidden, reading real speech/audio binaries is forbidden, committing audio/model/binary files is forbidden, touching the Walla WEM untracked report is forbidden, and directly editing the Google Drive mirror is forbidden.

## 15. 接受条件 / Acceptance Criteria

本 DEC 接受条件：Doc 124 双语通过，DECISION_LOG 记录 DEC-110，DOC_MANIFEST 增加 Doc 124，CHANGELOG 和 WORKING_ON 更新，ledger 创建并只列出 exact frozen path，normal validation 通过。

Acceptance criteria for this DEC: Doc 124 passes bilingual checks, DECISION_LOG records DEC-110, DOC_MANIFEST adds Doc 124, CHANGELOG and WORKING_ON are updated, the ledger is created with only the exact frozen path, and normal validation passes.

本 DEC 不以听感、播放、UI 可见变化或 runtime 变化作为接受条件，因为这些都不在 10I 范围内。

This DEC does not use listening quality, playback, UI-visible change, or runtime behavior as acceptance criteria because none of them are in 10I scope.

## 16. 下一步 / Next WP

推荐下一 WP：`WP-VOICE-DUPLEX-10J-MICRO-RESPONSE-MANUAL-REVIEW-DESCRIPTOR-SNAPSHOT-INTEGRATION-IMPLEMENT`。

Recommended next WP: `WP-VOICE-DUPLEX-10J-MICRO-RESPONSE-MANUAL-REVIEW-DESCRIPTOR-SNAPSHOT-INTEGRATION-IMPLEMENT`.

10J 必须在本 DEC 和 ledger 范围内实现最小 live snapshot attachment，并用 focused tests 证明本 DEC 的 no-trigger/no-side-effect/no-contract-change 约束。

10J must implement the smallest live snapshot attachment within this DEC and ledger scope, and must use focused tests to prove this DEC's no-trigger, no-side-effect, and no-contract-change constraints.
