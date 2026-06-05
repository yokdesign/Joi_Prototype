# Doc 119 — JOI Voice Micro-response Dev-only Manual Playback Route-fit Plan / JOI 语音微回应开发专用手动播放路线适配计划

Status: Route-fit plan · Docs-only · Not a DEC · No implementation
状态：路线适配计划 · 仅文档 · 非 DEC · 不实现

WP: `WP-VOICE-DUPLEX-10B-MICRO-RESPONSE-DEV-ONLY-MANUAL-PLAYBACK-ROUTE-FIT-PLAN`
Baseline: `60342d2 docs(voice): decide micro-response playback boundary`
Execution side: Win11 Codex -> HIMO-KL-JOI
Date: 2026-06-05
Decision class: planning recommendation only · follows `DEC-105` / Doc 118 · does not update `DECISION_LOG.md`
Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`

## 1. 摘要 / Summary

本计划回答 10A / `DEC-105` 之后的路线适配问题：未来 dev-only、manual、asset-only micro-response playback 是否可以复用现有 Main Voice audio artifact route，还是必须先引入新的 endpoint / route / WebSocket / provider contract。

This plan answers the route-fit question after 10A / `DEC-105`: whether a future dev-only, manual, asset-only micro-response playback surface can reuse the existing Main Voice audio artifact route, or whether it must first introduce a new endpoint / route / WebSocket / provider contract.

结论是条件复用：现有 `/audio/tts-audio/<sessionId>/<filename>` route 可以作为 future 10C 的只读字节传输层，但不能直接作为 micro-response governance layer。10C 必须先增加一个默认关闭、只读、手动触发、allowlist 驱动的 micro-response review adapter，把已批准 registry id 映射到预先放置在 route root 下的安全 artifact URL。

The conclusion is conditional reuse: the existing `/audio/tts-audio/<sessionId>/<filename>` route may serve as the read-only byte transport for future 10C, but it must not be treated as the micro-response governance layer by itself. 10C must first add a default-off, read-only, manually triggered, allowlist-driven micro-response review adapter that maps approved registry ids to safe artifact URLs pre-staged under the existing route root.

本 WP 不实现 adapter，不复制音频，不访问 `/data/joi-voice-lab/**`，不读取 WAV，不调用 OPC / CosyVoice / TTS，不修改 `src/**`、`public/**` 或 `tests/**`。它只记录 future 10C 的最小安全路线、hard-stop 条件和验证要求。

This WP implements no adapter, copies no audio, accesses no `/data/joi-voice-lab/**` path, reads no WAV, calls no OPC / CosyVoice / TTS path, and changes no `src/**`, `public/**`, or `tests/**`. It only records the minimal safe route, hard-stop conditions, and validation requirements for future 10C.

## 2. 上下文 / Context

08C / 08C-R2 生成了 synthetic-only micro-response 候选；08D / 08E-B 将它们治理为 metadata-only registry；08G 到 09Y 建立了 provider、mixer、no-self-trigger、scheduler、dry-run sink、Debug Snapshot summary 与 Debug Console observer 的默认关闭链路。

08C / 08C-R2 generated synthetic-only micro-response candidates; 08D / 08E-B governed them as a metadata-only registry; 08G through 09Y established the default-off chain for provider, mixer, no-self-trigger policy, scheduler, dry-run sink, Debug Snapshot summary, and Debug Console observer.

10A / Doc 118 / `DEC-105` 决定：未来可以在单独 WP 中考虑 dev-only、manual、asset-only playback，用于 Owner 听感评审。10A 没有授权立即播放，也没有授权 runtime-triggered playback、client-visible event、Unity playback、OPC execution 或 TTS generation。

10A / Doc 118 / `DEC-105` decided that a future standalone WP may consider dev-only, manual, asset-only playback for Owner listening review. 10A did not authorize immediate playback, runtime-triggered playback, client-visible events, Unity playback, OPC execution, or TTS generation.

10B 的作用不是扩展能力，而是判断 10C 是否存在一个不改 contract 的最小实现路线。如果发现必须修改 endpoint、route、WebSocket schema、`ServerMessage` / `ClientMessage`、provider interface、artifact lifecycle 或 runtime contract，10C 必须先停止并进入新的 DEC。

10B does not extend capability; it judges whether 10C has a minimal implementation path that does not change contracts. If endpoint, route, WebSocket schema, `ServerMessage` / `ClientMessage`, provider interface, artifact lifecycle, or runtime contract changes are required, 10C must stop and enter a new DEC first.

## 3. 问题 / Problem

问题不是“浏览器能否播放一个音频文件”。问题是：JOI 是否可以在不破坏 micro-response registry governance、Main Voice artifact route ownership、runtime dry-run boundaries、client contract 和 privacy boundaries 的前提下，给 Owner 一个开发专用、手动、可听的 review surface。

The problem is not whether a browser can play an audio file. The problem is whether JOI can provide the Owner with a dev-only, manual, audible review surface without breaking micro-response registry governance, Main Voice artifact route ownership, runtime dry-run boundaries, client contracts, or privacy boundaries.

现有 audio route 只验证 path shape、extension、method 和 root containment。它不验证 micro-response registry id，不知道 Owner 接受状态，不知道 rejected / deferred asset，也不负责 default-off gates、manual-only policy、no-autoplay policy 或 self-echo policy。

The existing audio route validates only path shape, extension, method, and root containment. It does not validate micro-response registry ids, Owner acceptance status, rejected / deferred assets, default-off gates, manual-only policy, no-autoplay policy, or self-echo policy.

因此，现有 route “足以传输安全文件”，但“不足以单独表达 micro-response playback governance”。future 10C 必须把 governance 放在 route 之外的 review adapter / allowlist layer，并把 route 当成 dumb static artifact transport。

Therefore, the existing route is "sufficient to transport safe files" but "insufficient to express micro-response playback governance on its own." Future 10C must place governance in a review adapter / allowlist layer outside the route and treat the route as dumb static artifact transport.

## 4. 只读证据 / Read-only Evidence

本 WP 只读审查了现有 route、provider、Debug Console、Main Voice lifecycle、micro-response registry 与相关 tests。没有读取任何音频 binary，也没有访问 OPC-local asset path。

This WP reviewed the existing route, provider, Debug Console, Main Voice lifecycle, micro-response registry, and related tests in read-only mode. It read no audio binary and accessed no OPC-local asset path.

- `src/websocket/audioRoute.ts`: route prefix 是 `/audio/tts-audio/`，只允许 `GET` / `HEAD`，只允许 safe session id、safe filename 与 `.mp3` / `.wav` / `.opus`，并通过 root containment 防止 path escape。 / The route prefix is `/audio/tts-audio/`; it allows only `GET` / `HEAD`, safe session ids, safe filenames, `.mp3` / `.wav` / `.opus`, and root containment against path escape.
- `src/websocket/server.ts`: audio route root 是 `artifacts/tts-audio`，该 route 位于 HIMO runtime server 的 existing request handling 中，没有专门 micro-response endpoint。 / The audio route root is `artifacts/tts-audio`; the route lives in the existing HIMO runtime server request handling and has no dedicated micro-response endpoint.
- `src/providers/cosyVoiceTtsProvider.ts`: Main Voice provider 将成功合成的 WAV 写入 `artifacts/tts-audio/<safeSessionId>/<safeTurnId>.wav`，并返回 `/audio/tts-audio/<safeSessionId>/<safeTurnId>.wav`。 / The Main Voice provider writes successfully synthesized WAV files to `artifacts/tts-audio/<safeSessionId>/<safeTurnId>.wav` and returns `/audio/tts-audio/<safeSessionId>/<safeTurnId>.wav`.
- `public/debug.html`: Main Voice Audio widget 已在 `turn_finished` 后 probe route；同文件还存在 `Voice Canned Playback · Phase B` precedent，使用 `/audio/tts-audio/canned/<file>` 手动播放 canned asset。 / The Main Voice Audio widget already probes the route after `turn_finished`; the same file also contains a `Voice Canned Playback · Phase B` precedent that manually plays canned assets through `/audio/tts-audio/canned/<file>`.
- `Docs/Voice_Assets/micro_response_asset_registry.v0.json`: registry 是 `metadata_only_not_runtime_readable`，默认 `runtime_enabled=false` 且 `client_visible=false`，`local_audio_path` 是 OPC-local evidence anchor，不是 client route URL。 / The registry is `metadata_only_not_runtime_readable`, defaults to `runtime_enabled=false` and `client_visible=false`, and treats `local_audio_path` as an OPC-local evidence anchor, not a client route URL.
- `tests/websocket/audioRoute.test.ts`: route 已有 method、extension、malformed path、missing file、path isolation 与 query stripping coverage。 / The route already has coverage for method, extension, malformed path, missing file, path isolation, and query stripping.
- `tests/voice/mainVoiceAudioArtifactWrapper.test.ts`: Main Voice artifact wrapper 保持 artifact URL 与 lifecycle metadata，但没有 `speech.data` / `speech.completed` 或 micro-response playback contract。 / The Main Voice artifact wrapper preserves artifact URL and lifecycle metadata, but introduces no `speech.data` / `speech.completed` or micro-response playback contract.

## 5. 当前 route 能力 / Current Route Capability

现有 route 的强项是：它已经是一个只读、method-limited、extension-limited、root-contained 的 artifact file server。对于 dev-only manual playback，它可以承载预先放置的 WAV / MP3 / OPUS 文件，并支持 Debug Console 用 `HEAD` 探测可用性。

The existing route's strength is that it is already a read-only, method-limited, extension-limited, root-contained artifact file server. For dev-only manual playback, it can carry pre-staged WAV / MP3 / OPUS files and supports Debug Console availability probes through `HEAD`.

现有 route 的弱点是：它的语义仍属于 Main Voice TTS artifact route。它没有 registry-aware allowlist，没有 Owner acceptance check，没有 rejected asset suppression，没有 micro-response category semantics，也没有 cleanup / lifecycle ownership for micro-response review assets。

The existing route's weakness is that its semantics still belong to the Main Voice TTS artifact route. It has no registry-aware allowlist, Owner acceptance check, rejected-asset suppression, micro-response category semantics, or cleanup / lifecycle ownership for micro-response review assets.

因此，future 10C 不应该修改 route 本身来塞入这些语义。更安全的路线是保留 route dumb/static，把语义放在 client-side / dev-review adapter 中，并通过 tests 证明没有 endpoint / schema / runtime contract drift。

Therefore, future 10C should not modify the route itself to embed these semantics. The safer path is to keep the route dumb/static, place semantics in a client-side / dev-review adapter, and prove through tests that no endpoint / schema / runtime contract drift occurred.

## 6. 当前 asset / registry 能力 / Current Asset And Registry Capability

registry 已经能提供 asset id、文本标签、分类、状态、duration、sha256、safety label、self-echo risk 与 future gate metadata。它足以作为 future manual review allowlist 的 governance source。

The registry already provides asset id, text label, category, status, duration, sha256, safety label, self-echo risk, and future gate metadata. It is sufficient as the governance source for a future manual review allowlist.

registry 仍不是 runtime-readable audio source。它不能让 client 直接读取 `local_audio_path`，也不能让 future UI 暴露 `/data/joi-voice-lab/**`。future 10C 只能暴露 route-safe URL，而不能暴露 OPC-local evidence path。

The registry remains not a runtime-readable audio source. It must not let the client read `local_audio_path`, and future UI must not expose `/data/joi-voice-lab/**`. Future 10C may expose only route-safe URLs, never OPC-local evidence paths.

future 10C 的 allowlist 应优先包含 Owner-accepted 或 explicit retained candidates，例如 `micro_ack_zh_soft_001` / `嗯。`、`micro_presence_zh_soft_002` / `我听着。`、`micro_pause_zh_soft_001` / `等一下。`、`micro_neutral_zh_safe_001` / `好。`。context-limited candidate 例如 `micro_concern_zh_soft_001` / `先别急。` 只能在明确标注风险与 review context 时出现。

Future 10C's allowlist should prioritize Owner-accepted or explicitly retained candidates, such as `micro_ack_zh_soft_001` / `嗯。`, `micro_presence_zh_soft_002` / `我听着。`, `micro_pause_zh_soft_001` / `等一下。`, and `micro_neutral_zh_safe_001` / `好。`. Context-limited candidates such as `micro_concern_zh_soft_001` / `先别急。` may appear only with explicit risk and review-context labeling.

future 10C 必须继续排除 Owner 已指出的问题 asset，尤其是 `08c_r2_presence_zh_soft_002.wav` / `我在听。` 的不完整问题与 `08c_r2_ack_zh_soft_002.wav` / `嗯嗯。` 的问题。10B 不重新评估这些音频，只继承 Owner feedback 与 registry status。

Future 10C must continue excluding problem assets already identified by the Owner, especially the incomplete `08c_r2_presence_zh_soft_002.wav` / `我在听。` and the problematic `08c_r2_ack_zh_soft_002.wav` / `嗯嗯。`. 10B does not re-evaluate those audio files; it only inherits Owner feedback and registry status.

## 7. 路线选项 / Route-fit Options

### Option A — 直接复用现有 artifact route / Directly Reuse The Existing Artifact Route

Option A 让 future UI 直接拼接 `/audio/tts-audio/<sessionId>/<filename>`，例如把 micro-response asset 当成普通 static file。它实现最小，但治理含义最弱。

Option A lets future UI directly compose `/audio/tts-audio/<sessionId>/<filename>`, treating micro-response assets as ordinary static files. It is the smallest implementation but has the weakest governance semantics.

不推荐 Option A 作为 10C 方案，因为直接拼接 URL 容易绕过 registry allowlist、Owner status、problem asset exclusion、raw path privacy 与 gate policy。它也会让 Main Voice artifact route 与 micro-response review route 的语义混在一起。

Option A is not recommended for 10C because direct URL composition can bypass registry allowlists, Owner status, problem-asset exclusion, raw-path privacy, and gate policy. It also blurs the semantics between the Main Voice artifact route and the micro-response review route.

### Option B — 保持 route 不变，增加 dev-only review adapter / Keep The Route Unchanged And Add A Dev-only Review Adapter

Option B 保留 `/audio/tts-audio/` route 不变，只在 future 10C 中增加一个默认关闭的 review adapter。adapter 从 registry metadata 中选择 allowlisted asset，生成固定、safe、pre-staged artifact URL，并拒绝任意 file/path 输入。

Option B keeps the `/audio/tts-audio/` route unchanged and adds only a default-off review adapter in future 10C. The adapter selects allowlisted assets from registry metadata, derives fixed, safe, pre-staged artifact URLs, and rejects arbitrary file/path input.

推荐 Option B。它把字节传输交给 existing route，把 micro-response governance 留在 adapter / tests / gates 中，避免新增 endpoint、WebSocket schema、provider interface 或 runtime hook。

Option B is recommended. It leaves byte transport to the existing route while keeping micro-response governance in the adapter / tests / gates, avoiding new endpoints, WebSocket schema changes, provider interface changes, or runtime hooks.

### Option C — 新增 micro-response-only endpoint / Add A Micro-response-only Endpoint

Option C 新增类似 `/audio/micro-response/...` 的 route 或 endpoint。它会让语义更清楚，但会直接违反 10B / 10C 当前目标中的 no-new-endpoint 边界，必须先进入新 DEC。

Option C adds a route or endpoint such as `/audio/micro-response/...`. It would clarify semantics, but it directly crosses the no-new-endpoint boundary for 10B / 10C and must first go through a new DEC.

Option C 是 fallback，而不是推荐路线。只有当 future 10C 证明 existing route 无法安全承载 pre-staged review asset 时，才应 HARD STOP 并启动 endpoint / route DEC。

Option C is a fallback, not the recommended path. It should be considered only if future 10C proves that the existing route cannot safely carry pre-staged review assets; then the work must hard stop and start an endpoint / route DEC.

### Option D — 只做 UI audio element，不做 adapter / UI Audio Element Only, No Adapter

Option D 只在 Debug Console 放一个 audio element 或 button。它看起来像最小实现，但它没有解决 allowlist、asset identity、safe URL generation、problem exclusion、privacy 和 gate semantics。

Option D places only an audio element or button in Debug Console. It looks minimal, but it does not solve allowlist, asset identity, safe URL generation, problem exclusion, privacy, or gate semantics.

Option D 只能作为 Option B 的 UI layer，而不能单独作为 10C 路线。未来按钮必须调用 adapter 输出的 safe URL，而不能自己拼接文件名。

Option D may serve only as the UI layer on top of Option B, not as a standalone 10C route. Future buttons must consume safe URLs produced by the adapter and must not compose filenames themselves.

### Option E — 通过 provider / OPC / TTS 重新生成并播放 / Regenerate Through Provider / OPC / TTS And Play

Option E 被拒绝。10C 的目标是播放既有、已治理、pre-approved synthetic asset，而不是调用 `CosyVoiceTtsProvider`、OPC service、TTS inference 或任何 audio generation path。

Option E is rejected. 10C's goal is to play existing, governed, pre-approved synthetic assets, not to call `CosyVoiceTtsProvider`, OPC service, TTS inference, or any audio generation path.

如果需要新增或重生成 asset，必须另起 asset-generation / Owner-listening WP，并继续遵守 no real speech、no reference audio、no prompt_wav、no voice clone / adaptation / fine-tune 边界。

If new or regenerated assets are needed, that must be a separate asset-generation / Owner-listening WP and must continue respecting no real speech, no reference audio, no prompt_wav, and no voice clone / adaptation / fine-tune boundaries.

### Option F — Runtime-triggered 或 Unity playback / Runtime-triggered Or Unity Playback

Option F 被拒绝用于 10C。runtime-triggered playback、Unity playback、client-visible events、mixer、ducking、AEC 和 no-self-trigger runtime behavior 都需要独立 DEC。

Option F is rejected for 10C. Runtime-triggered playback, Unity playback, client-visible events, mixer, ducking, AEC, and no-self-trigger runtime behavior all require separate DECs.

10C 只能是开发面手动听感评审，不能把 dry-run allow 变成 audio start，也不能向 client / Unity 发送 playback intent。

10C may only be a development-surface manual listening review. It must not turn dry-run allow into audio start, and must not send playback intent to the client / Unity.

## 8. 推荐结论 / Recommended Route

推荐路线是 Option B：保留 existing `/audio/tts-audio/` route 不变，在 future 10C 中增加一个 dev-only manual playback adapter 和一个 very small UI layer。adapter 只输出 allowlisted、pre-staged、route-safe URL。

The recommended route is Option B: keep the existing `/audio/tts-audio/` route unchanged and add a dev-only manual playback adapter plus a very small UI layer in future 10C. The adapter may output only allowlisted, pre-staged, route-safe URLs.

推荐 URL 形态应保守使用既有 route，例如 `/audio/tts-audio/micro_response_dev/<safe_asset_id>.wav`。`micro_response_dev` 必须符合 existing `SAFE_SESSION_ID_RE`，`<safe_asset_id>.wav` 必须符合 existing `SAFE_FILENAME_RE`，并且文件必须实际存在于 HIMO-local `artifacts/tts-audio/micro_response_dev/` 下。

The recommended URL shape should conservatively reuse the existing route, for example `/audio/tts-audio/micro_response_dev/<safe_asset_id>.wav`. `micro_response_dev` must satisfy the existing `SAFE_SESSION_ID_RE`, `<safe_asset_id>.wav` must satisfy the existing `SAFE_FILENAME_RE`, and the file must actually exist under HIMO-local `artifacts/tts-audio/micro_response_dev/`.

该路径名只是 future 10C 的建议，不是 10B 的实现。10B 不创建目录，不复制音频，不验证 artifact bytes。future 10C 如果发现 artifact 未预先存在或 sha256 无法与 registry metadata 对齐，必须 HARD STOP 输出 gap。

That path shape is only a future 10C recommendation, not a 10B implementation. 10B creates no directory, copies no audio, and validates no artifact bytes. If future 10C finds that artifacts are not pre-staged or sha256 cannot be matched to registry metadata, it must hard stop and report the gap.

## 9. Contract impact / 合同影响

10B 不改变任何 contract。future Option B 10C 也不应改变 endpoint、route implementation、WebSocket schema、`ServerMessage`、`ClientMessage`、provider interface、`SessionRecord`、`session.payload`、`DuplexOrchestrator`、Main Voice lifecycle 或 artifact route behavior。

10B changes no contract. Future Option B 10C should also change no endpoint, route implementation, WebSocket schema, `ServerMessage`, `ClientMessage`, provider interface, `SessionRecord`, `session.payload`, `DuplexOrchestrator`, Main Voice lifecycle, or artifact route behavior.

如果 future 10C 需要新增 endpoint、改 route handler、改 response pipeline、改 provider interface、增加 WebSocket message、写入 session payload、改变 debug snapshot 或接 Unity，它必须停止并请求新 DEC。

If future 10C needs to add an endpoint, alter the route handler, alter the response pipeline, alter provider interfaces, add WebSocket messages, write session payload, change debug snapshot, or connect Unity, it must stop and request a new DEC.

## 10. Provider impact / Provider 影响

future 10C 不应调用 `CosyVoiceTtsProvider`，不应调用 Main Voice `StreamingTTSProvider.streamSpeak(...)`，不应调用 OPC HTTP service，不应触发 TTS synthesis，也不应写新的 generated artifact。

Future 10C should not call `CosyVoiceTtsProvider`, Main Voice `StreamingTTSProvider.streamSpeak(...)`, the OPC HTTP service, TTS synthesis, or any new generated artifact write.

micro-response review adapter 应是 asset metadata -> safe URL 的只读映射。它不是 TTS provider，不是 MicroResponseProvider runtime primitive，也不是 scheduler / mixer / no-self-trigger adapter。

The micro-response review adapter should be a read-only asset metadata -> safe URL mapper. It is not a TTS provider, not the MicroResponseProvider runtime primitive, and not a scheduler / mixer / no-self-trigger adapter.

## 11. Client / Debug impact / 客户端与 Debug Console 影响

future 10C 的 UI 应该只出现在 dev-only review surface，优先复用 Debug Console 现有 extension slot 或局部 panel 风格。它必须默认隐藏或 disabled，并且必须通过明确 gate 才可见。

Future 10C UI should appear only in a dev-only review surface, preferably reusing the existing Debug Console extension slot or local panel style. It must be hidden or disabled by default and become visible only through explicit gates.

UI 必须手动触发、no autoplay、single asset at a time、提供 stop / pause control，并且在 missing artifact、gate off、rejected asset、unsafe URL 或 duplicate id 时安全 no-op。

The UI must be manually triggered, use no autoplay, play one asset at a time, provide stop / pause control, and safely no-op on missing artifacts, gate-off state, rejected assets, unsafe URLs, or duplicate ids.

UI 不得展示 `local_audio_path`、`/data/joi-voice-lab/**`、raw transcript、audio bytes、server/client payload、session payload、provider payload 或任何 route filesystem root。

The UI must not display `local_audio_path`, `/data/joi-voice-lab/**`, raw transcripts, audio bytes, server/client payloads, session payloads, provider payloads, or any route filesystem root.

## 12. Gates / Gate 要求

future 10C 必须继承 Doc 118 的两个 gate：`JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true` 与 `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true`。两者都未启用时，UI 与 adapter 必须表现为 absent / disabled。

Future 10C must inherit the two gates from Doc 118: `JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true` and `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true`. When either gate is not enabled, the UI and adapter must behave as absent / disabled.

`JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` 仍保留给未来 runtime-triggered playback DEC。10C 不得使用该 gate 来暗示 runtime playback 已授权。

`JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` remains reserved for a future runtime-triggered playback DEC. 10C must not use that gate to imply that runtime playback is authorized.

如果 public/static UI 无法直接读取 env gate，future 10C 必须增加一个明确的 dev-only config / test gate 或先 HARD STOP。单纯 localStorage / query-string reveal 不足以替代两个 required gates，但可以作为第二层手动 reveal。

If public/static UI cannot directly read env gates, future 10C must add an explicit dev-only config / test gate or hard stop first. A localStorage / query-string reveal alone is not sufficient to replace the two required gates, although it may serve as a second manual reveal layer.

## 13. Asset approval rule / 资产批准规则

future 10C 只能展示 Owner-accepted、explicit retained 或 explicitly review-authorized 的 synthetic asset。所有 rejected、problematic、deferred、duration-overflow、reroll-required 或 unknown-status asset 必须默认排除。

Future 10C may display only Owner-accepted, explicitly retained, or explicitly review-authorized synthetic assets. Rejected, problematic, deferred, duration-overflow, reroll-required, or unknown-status assets must be excluded by default.

allowlist 应以 registry id 为主键，而不是任意 filename。adapter 可以在内部把 registry id 映射到 safe filename，但 UI 不得接受用户输入的 path / filename。

The allowlist should use registry id as the primary key, not arbitrary filenames. The adapter may internally map registry ids to safe filenames, but the UI must not accept user-provided paths / filenames.

任何 asset 被 Owner 后续标记为 rejected / tone mismatch / incomplete / generation failed 后，future implementation 必须把它从 manual playback allowlist 中移除或禁用，并在 tests 中覆盖。

If the Owner later marks any asset as rejected / tone mismatch / incomplete / generation failed, future implementation must remove or disable it from the manual playback allowlist and cover that behavior in tests.

## 14. Artifact storage rule / Artifact 存储规则

future 10C 不得把 WAV / MP3 / OPUS / FLAC / PCM / M4A / raw metrics / OPC logs 提交进 Git。任何 review artifact 必须是 local runtime artifact，且应位于 existing route root 下的 gitignored 目录。

Future 10C must not commit WAV / MP3 / OPUS / FLAC / PCM / M4A / raw metrics / OPC logs into Git. Any review artifact must be a local runtime artifact and should live under a gitignored directory inside the existing route root.

推荐 pre-stage 位置是 HIMO-local `artifacts/tts-audio/micro_response_dev/`。文件名应从 registry id 派生，例如 `micro_ack_zh_soft_001.wav`，而不是从 OPC-local original filename 或 raw path 派生。

The recommended pre-stage location is HIMO-local `artifacts/tts-audio/micro_response_dev/`. Filenames should derive from registry ids, for example `micro_ack_zh_soft_001.wav`, not from OPC-local original filenames or raw paths.

如果 future 10C 需要复制 OPC-local asset 到 route root，该复制行为必须得到单独明确授权，并必须记录 sha256 match、size、source registry id、destination path 和 no-Git-binary guard。没有授权时，10C 只能检测缺失并 HARD STOP。

If future 10C needs to copy OPC-local assets into the route root, that copy action requires separate explicit authorization and must record sha256 match, size, source registry id, destination path, and no-Git-binary guard. Without that authorization, 10C may only detect missing assets and hard stop.

## 15. Privacy and path rule / 隐私与路径规则

client-visible surface 只能看到 registry id、display text、category、duration、status、safety label、sha256 prefix 与 safe route URL。它不得看到 full filesystem path、OPC host/path、raw audio hash list beyond approved metadata、raw transcript 或 runtime payload。

The client-visible surface may show only registry id, display text, category, duration, status, safety label, sha256 prefix, and a safe route URL. It must not show full filesystem paths, OPC host/path, raw audio hash lists beyond approved metadata, raw transcripts, or runtime payloads.

adapter 必须拒绝包含 `..`、slash、backslash、URL scheme、query override、fragment、encoded path traversal 或 non-allowlisted extension 的 asset path。即使现有 route 已做 path containment，adapter 仍应在更早的 layer 拒绝。

The adapter must reject asset paths containing `..`, slashes, backslashes, URL schemes, query overrides, fragments, encoded path traversal, or non-allowlisted extensions. Even though the existing route performs path containment, the adapter should reject these cases at an earlier layer.

## 16. Manual-only behavior / 手动触发行为

future 10C 播放必须由 Owner 在 dev/debug surface 上手动点击。它不得由 `turn_started`、`turn_finished`、scheduler decision、dry-run allow、Debug Snapshot refresh、WebSocket message、provider completion、route probe 或 page load 自动触发。

Future 10C playback must be manually clicked by the Owner in a dev/debug surface. It must not be triggered automatically by `turn_started`, `turn_finished`, scheduler decisions, dry-run allow, Debug Snapshot refresh, WebSocket messages, provider completion, route probes, or page load.

future 10C 可以在 manual review 中使用浏览器 `<audio>` element，但必须禁用 autoplay，并在播放另一个 asset 前停止当前 asset。它不得在 Main Voice active 或 user-speaking state 上宣称 runtime safety，因为 10C 不接 runtime state。

Future 10C may use a browser `<audio>` element for manual review, but autoplay must be disabled and the current asset must stop before another asset plays. It must not claim runtime safety over Main Voice active or user-speaking state, because 10C does not connect runtime state.

## 17. Metrics and logs / 指标与日志

10C 可以记录 UI-local review status，例如 selected asset id、safe URL availability、manual play clicked、manual stop clicked、missing artifact、gate disabled 与 validation error。它不得记录 raw audio bytes、OPC path、raw transcript、session payload 或 runtime payload。

10C may record UI-local review status such as selected asset id, safe URL availability, manual play clicked, manual stop clicked, missing artifact, gate disabled, and validation error. It must not record raw audio bytes, OPC paths, raw transcripts, session payloads, or runtime payloads.

10C 不需要 synthesis metrics，因为它不做 synthesis。它也不应伪造 RTF、latency、audio_duration 或 first_playable metrics；如需 duration，只能来自 registry metadata 或 browser media element metadata，并明确标注来源。

10C does not need synthesis metrics because it performs no synthesis. It must not fabricate RTF, latency, audio duration, or first-playable metrics; if duration is shown, it may come only from registry metadata or browser media element metadata and must identify the source.

## 18. Future 10C implementation boundary / 未来 10C 实现边界

未来 10C 可以在明确 Owner kickoff 后修改 `public/**` 与对应 UI sentinel tests，但只有在该 WP 授权这些路径时才可以。10B 不预授权任何当前文件修改。

Future 10C may modify `public/**` and corresponding UI sentinel tests after explicit Owner kickoff, but only if that WP authorizes those paths. 10B does not pre-authorize any current file modification.

future 10C 的实现 shape 应是：registry metadata allowlist -> dev-only adapter validation -> fixed safe route URL -> manual UI `<audio>` control -> missing artifact fallback message。这个链路中没有 server message、client message、scheduler、provider、OPC、TTS 或 Unity。

Future 10C implementation shape should be: registry metadata allowlist -> dev-only adapter validation -> fixed safe route URL -> manual UI `<audio>` control -> missing artifact fallback message. This chain contains no server message, client message, scheduler, provider, OPC, TTS, or Unity.

## 19. Future 10C tests / 未来 10C 测试要求

future 10C 必须增加 focused tests，至少覆盖：adapter script / module 被正确引用，mount container 存在，gates off 时 UI absent / disabled，allowlisted accepted asset 可以生成 safe URL，rejected / problem asset 不可生成 URL，duplicate id rejected，missing artifact no-op。

Future 10C must add focused tests covering at least: adapter script / module reference, mount container presence, UI absent / disabled when gates are off, safe URL generation for allowlisted accepted assets, no URL for rejected / problem assets, duplicate id rejection, and missing artifact no-op.

future 10C tests 还必须覆盖：不出现 `/data/joi-voice-lab`、不出现 `local_audio_path`、不出现 raw audio bytes、没有 autoplay、manual click 才能 play、播放第二个 asset 会 stop previous、无 WebSocket schema drift、无 endpoint drift、无 provider call、无 OPC / TTS / inference call、无 roadshow signal。

Future 10C tests must also cover: no `/data/joi-voice-lab`, no `local_audio_path`, no raw audio bytes, no autoplay, play only after manual click, stopping previous asset before playing another, no WebSocket schema drift, no endpoint drift, no provider call, no OPC / TTS / inference call, and no roadshow signal.

future 10C validation 必须包含 `npm run build`、targeted UI tests、full unit tests 或 repo convention equivalent、`npm run after:verify`、`git diff --check`、staged audio/binary guard、forbidden path guard、Walla WEM untouched guard 与 no `src/**` route/schema/provider diff guard。

Future 10C validation must include `npm run build`, targeted UI tests, full unit tests or the repo-convention equivalent, `npm run after:verify`, `git diff --check`, staged audio/binary guard, forbidden path guard, Walla WEM untouched guard, and no `src/**` route/schema/provider diff guard.

## 20. Hard-stop conditions / 硬停止条件

future 10C 如果发现需要新增 endpoint、修改 `src/websocket/audioRoute.ts`、修改 `src/websocket/server.ts`、修改 `ServerMessage` / `ClientMessage`、修改 provider interface、调用 `CosyVoiceTtsProvider`、连接 OPC、读取 `/data/joi-voice-lab/**`、复制音频或生成音频，必须停止并请求 Owner 决策。

If future 10C finds that it must add an endpoint, modify `src/websocket/audioRoute.ts`, modify `src/websocket/server.ts`, modify `ServerMessage` / `ClientMessage`, modify provider interfaces, call `CosyVoiceTtsProvider`, connect OPC, read `/data/joi-voice-lab/**`, copy audio, or generate audio, it must stop and request an Owner decision.

future 10C 如果无法确认 selected asset 是 Owner-accepted / retained / review-authorized，或者无法确认 staged artifact sha256 与 registry metadata 匹配，也必须停止。不能用 unknown asset、problem asset 或 arbitrary file 继续实现。

If future 10C cannot confirm that a selected asset is Owner-accepted / retained / review-authorized, or cannot confirm that a staged artifact sha256 matches registry metadata, it must also stop. It must not continue with unknown assets, problem assets, or arbitrary files.

future 10C 如果 public UI gate 只能通过 localStorage / query-string 实现，且无法表达 Doc 118 的 required gates，也必须停止或先新增一个明确的 dev-only config authorization。

If future 10C can express public UI gating only through localStorage / query-string and cannot represent the required Doc 118 gates, it must stop or first add explicit dev-only config authorization.

## 21. Redlines / 红线

本 WP 不修改 `src/**`、`public/**`、`tests/**`，不新增 endpoint，不改 route，不改 WebSocket schema，不改 `ServerMessage` / `ClientMessage`，不改 provider interface，不改 `SessionRecord` / `session.payload`，不改 `DuplexOrchestrator`，不接 Unity。

This WP changes no `src/**`, `public/**`, or `tests/**`; adds no endpoint; changes no route; changes no WebSocket schema; changes no `ServerMessage` / `ClientMessage`; changes no provider interface; changes no `SessionRecord` / `session.payload`; changes no `DuplexOrchestrator`; and connects no Unity surface.

本 WP 不触 OPC，不访问 `/data/joi-voice-lab/**`，不运行 inference，不生成 audio，不读取 audio binary，不下载模型，不使用 real speech / reference audio / `prompt_wav`，不做 voice clone / adaptation / fine-tune。

This WP touches no OPC, accesses no `/data/joi-voice-lab/**`, runs no inference, generates no audio, reads no audio binary, downloads no model, uses no real speech / reference audio / `prompt_wav`, and performs no voice clone / adaptation / fine-tune.

本 WP 不触 Walla WEM，不编辑 Google Drive mirror，不发 roadshow signal，不重启 HIMO 8891，不提交音频、模型、binary、raw metrics 或 logs。

This WP does not touch Walla WEM, edit the Google Drive mirror, send roadshow signals, restart HIMO 8891, or commit audio, models, binaries, raw metrics, or logs.

## 22. 下一步 WP / Next WP

推荐下一步是 `WP-VOICE-DUPLEX-10C-MICRO-RESPONSE-DEV-ONLY-MANUAL-PLAYBACK-ADAPTER-IMPLEMENT`，前提是 Owner 明确授权 implementation scope，并允许 future 10C 修改 `public/**` 与对应 tests。该 WP 应从 preflight 开始，先确认 staged review artifacts 是否存在；若缺失或 sha256 无法匹配，应 HARD STOP 输出 asset-staging gap。

The recommended next WP is `WP-VOICE-DUPLEX-10C-MICRO-RESPONSE-DEV-ONLY-MANUAL-PLAYBACK-ADAPTER-IMPLEMENT`, provided the Owner explicitly authorizes implementation scope and permits future 10C to modify `public/**` and corresponding tests. That WP should start with preflight and first verify whether staged review artifacts exist; if they are missing or sha256 cannot be matched, it should hard stop and report the asset-staging gap.

如果 Owner 不想进入 implementation，替代下一步是 `WP-VOICE-DUPLEX-10C-A-MICRO-RESPONSE-REVIEW-ASSET-STAGING-DEC`，只决策是否允许把已治理 OPC-local audio copy 到 HIMO route root，并定义 hash verification 与 no-Git-binary evidence。

If the Owner does not want to enter implementation, the alternative next step is `WP-VOICE-DUPLEX-10C-A-MICRO-RESPONSE-REVIEW-ASSET-STAGING-DEC`, deciding only whether governed OPC-local audio may be copied into the HIMO route root and defining hash verification plus no-Git-binary evidence.

## 23. 参考 / References

- `Docs/118_JOI_Voice_Micro_Response_Playback_Client_Visible_Audio_DEC_zh.md`: 10A / `DEC-105` boundary for future dev-only manual asset-only playback. / 10A / `DEC-105` boundary for future dev-only manual asset-only playback.
- `Docs/86_JOI_Voice_Micro_Response_Asset_Registry_DEC_zh.md`: metadata-only registry governance baseline. / Metadata-only registry governance baseline.
- `Docs/87_JOI_Voice_Micro_Response_Metadata_Registry_Landing_zh.md`: registry landing and storage policy. / Registry landing and storage policy.
- `Docs/Voice_Assets/micro_response_asset_registry.v0.json`: current metadata registry, not runtime-readable audio. / Current metadata registry, not runtime-readable audio.
- `Docs/85_JOI_Voice_Synthetic_Micro_Response_Asset_Generation_Plan_zh.md`: synthetic-only micro-response asset generation plan. / Synthetic-only micro-response asset generation plan.
- `Docs/81_JOI_Voice_A4_Duplex_TTS_Wiring_Plan_zh.md` through `Docs/84_JOI_Voice_Internal_Streaming_Audio_Pipeline_Wiring_Plan_zh.md`: Main Voice artifact / lifecycle / streaming boundary. / Main Voice artifact / lifecycle / streaming boundary.
- `src/websocket/audioRoute.ts`: existing read-only artifact route evidence. / Existing read-only artifact route evidence.
- `public/debug.html`: existing Main Voice Audio widget and canned playback precedent. / Existing Main Voice Audio widget and canned playback precedent.
