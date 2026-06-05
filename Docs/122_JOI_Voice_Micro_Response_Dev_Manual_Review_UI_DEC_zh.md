# Doc 122 - JOI Voice Micro-response Dev Manual Review UI DEC / JOI 语音微回应开发手动评审 UI 决策

Status: Accepted · DEC-108 · Option B selected · Safe renderer-only implementation authorized
状态：已接受 · DEC-108 · 选择 Option B · 授权安全的纯 renderer 实现

WP: `WP-VOICE-DUPLEX-10G-MICRO-RESPONSE-DEV-MANUAL-REVIEW-UI-DEC-AND-SAFE-IMPLEMENT-GOAL`
Baseline: `27d999e feat(voice): add micro-response review asset file staging`
Execution side: Win11 Codex -> HIMO-KL-JOI
Date: 2026-06-06
Decision class: UI governance DEC + conditional public renderer implementation
Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`

## 1. 摘要 / Summary

本 DEC 决定 micro-response dev manual review UI 的当前边界。结论是选择 Option B：实现一个只读 Debug Console UI renderer，它只能消费已经安全的 descriptor shape；当前不声明 live descriptor source 已存在。

This DEC defines the current boundary for the micro-response dev manual review UI. The decision is Option B: implement a read-only Debug Console UI renderer that can consume an already-safe descriptor shape; this DEC does not claim that a live descriptor source already exists.

本 WP 可以新增 public-only renderer 和 UI tests，并可以最小更新 `debug.html` 以加载该 renderer、从既有 `debug_snapshot.payload.diagnostics` 中读取 future-safe descriptor key。它不新增 endpoint、route、WebSocket schema、`ClientMessage`、`ServerMessage`、`SessionRecord`、`DuplexOrchestrator`、provider interface 或 runtime hook。

This WP may add a public-only renderer and UI tests, and may minimally update `debug.html` to load the renderer and read a future-safe descriptor key from the existing `debug_snapshot.payload.diagnostics`. It adds no endpoint, route, WebSocket schema, `ClientMessage`, `ServerMessage`, `SessionRecord`, `DuplexOrchestrator`, provider interface, or runtime hook.

本 WP 不生成音频、不读取真实项目音频、不访问 `/data/joi-voice-lab/**`、不触 OPC / CosyVoice / TTS / inference、不实现 runtime-triggered playback、不接 Unity、不实现 mixer / AEC / barge-in，也不把 audio/model/binary 加入 Git。

This WP generates no audio, reads no real project audio, accesses no `/data/joi-voice-lab/**`, touches no OPC / CosyVoice / TTS / inference path, implements no runtime-triggered playback, connects no Unity, implements no mixer / AEC / barge-in behavior, and adds no audio/model/binary file to Git.

## 2. 背景 / Background

10A / DEC-105 选择未来 dev-only、manual、asset-only playback 边界，但没有授权立即 UI 实现、runtime playback、client-visible runtime event、OPC/TTS generation 或 Unity playback。

10A / DEC-105 selected a future dev-only, manual, asset-only playback boundary, but did not authorize immediate UI implementation, runtime playback, client-visible runtime events, OPC/TTS generation, or Unity playback.

10B 证明 existing `/audio/tts-audio/<sessionId>/<filename>` route 可作为 dumb read-only byte transport，但 route 不是 micro-response governance layer。

10B proved that the existing `/audio/tts-audio/<sessionId>/<filename>` route can act as dumb read-only byte transport, but the route is not the micro-response governance layer.

10C 实现 descriptor adapter，只返回 sanitized playback descriptor，不检查文件存在、不读取音频、不播放音频、不新增 endpoint/route/UI。

10C implemented a descriptor adapter that returns only sanitized playback descriptors. It checks no file existence, reads no audio, plays no audio, and adds no endpoint/route/UI.

10D / DEC-106 实现 metadata-only review asset staging helper；10E / DEC-107 授权 future file staging；10F 实现 dev-only/operator-manual file staging helper，能把 operator-provided `.wav` 放入 ignored dev cache 并返回 safe descriptor metadata。

10D / DEC-106 implemented a metadata-only review asset staging helper; 10E / DEC-107 authorized future file staging; 10F implemented the dev-only/operator-manual file-staging helper that can place an operator-provided `.wav` into the ignored dev cache and return safe descriptor metadata.

## 3. 问题 / Problem

问题不是浏览器能否展示 `<audio controls>`。问题是 Debug Console 是否可以在不新增后端 contract 的情况下，为 Owner 提供一个 dev-only/manual review UI surface，并且只在输入是 already-safe descriptor 时才显示可手动点击的 audio control。

The question is not whether the browser can display `<audio controls>`. The question is whether the Debug Console can provide a dev-only/manual review UI surface for the Owner without adding backend contracts, and only show a manually clickable audio control when the input is an already-safe descriptor.

如果没有本 DEC，UI 可能把 10F file staging result 误当成 live data source，可能暴露 raw path，可能显示 raw transcript/prompt，可能 programmatically call `play()`, 或把 dev manual review 和 runtime playback 混在一起。

Without this DEC, UI work could mistake the 10F file-staging result for a live data source, expose raw paths, render raw transcript/prompt data, call `play()` programmatically, or mix dev manual review with runtime playback.

## 4. 只读证据 / Read-only Evidence

现有 Debug Console 已有 `public/debug-console-extension-slot.js`，可注册 inert/read-only extension card，并且默认 mount container 位于 `public/debug.html` 的 `debugConsoleExtensionSlot`。

The existing Debug Console already has `public/debug-console-extension-slot.js`, which can register inert/read-only extension cards, and the default mount container exists in `public/debug.html` as `debugConsoleExtensionSlot`.

现有 micro-response public observers 只消费 dry-run summary 或 runtime summary export。`public/debug-console-micro-response-snapshot-diagnostics-observer.js` 当前读取 `debug_snapshot.payload.diagnostics.micro_response_sink_summary`，并不读取 10C/10F playback descriptor。

The existing micro-response public observers consume only dry-run summaries or runtime summary exports. `public/debug-console-micro-response-snapshot-diagnostics-observer.js` currently reads `debug_snapshot.payload.diagnostics.micro_response_sink_summary` and does not read 10C/10F playback descriptors.

只读搜索没有发现 Debug Console 当前已有 live safe descriptor source。10F 的 safe descriptor 只存在于 internal helper return value；它尚未进入 `debug_snapshot.payload.diagnostics` 或其他 public-safe payload。

Read-only search did not find an existing live safe descriptor source in the Debug Console. The 10F safe descriptor currently exists only as an internal helper return value; it has not yet entered `debug_snapshot.payload.diagnostics` or another public-safe payload.

## 5. 定义 / Definitions

10C playback descriptor 是 sanitized URL descriptor，典型形状为 `/audio/tts-audio/micro_response_dev/<registry_id>.wav`。它是可供 UI 验证的 URL metadata，不是文件存在证明，也不是 playback action。

A 10C playback descriptor is a sanitized URL descriptor, typically shaped as `/audio/tts-audio/micro_response_dev/<registry_id>.wav`. It is URL metadata that UI can validate; it is not proof of file existence and is not a playback action.

10F staged file result 是 operator-manual file-staging helper 的 return value。它可包含 `safeDescriptor`，但 10F 不把该 result 自动发送到 Debug Console。

A 10F staged file result is the return value of the operator-manual file-staging helper. It may contain `safeDescriptor`, but 10F does not automatically send that result to the Debug Console.

Debug Console review UI 是 dev-only / manual-only / Owner-visible review surface。它只能渲染已验证安全的 descriptor shape，不能创建 descriptor、不能触发 staging、不能读写 runtime。

The Debug Console review UI is a dev-only / manual-only / Owner-visible review surface. It can only render a validated safe descriptor shape; it must not create descriptors, trigger staging, or read/write runtime state.

Real product playback 是面向 product/runtime user 的播放能力。10G 不实现 real product playback。

Real product playback is playback capability for product/runtime users. 10G does not implement real product playback.

Runtime-triggered playback 是 runtime 根据 turn state、scheduler、policy 或 client flow 自动触发 micro-response audio。10G 明确拒绝它。

Runtime-triggered playback means runtime automatically triggers micro-response audio from turn state, scheduler, policy, or client flow. 10G explicitly rejects it.

Unity playback 是 Unity-facing 表现层播放行为。10G 不接 Unity。

Unity playback is playback behavior on the Unity-facing presentation layer. 10G does not connect Unity.

## 6. 选项 / Options

### Option A - 暂不实现 UI / No UI Implementation Yet

Option A 保留 descriptor/file staging server-side only，不新增 public renderer。它适用于 Debug Console surface 不清楚，或 renderer-only 不具备价值时。

Option A keeps descriptor/file staging server-side only and adds no public renderer. It is appropriate if the Debug Console surface is unclear or renderer-only work is not useful.

Option A 未被选择，因为 repo evidence 已证明 extension slot 可安全挂载 read-only card，且 renderer-only 可以提前证明 URL/field/redaction/playback safety。

Option A is not selected because repo evidence proves that the extension slot can safely mount a read-only card, and renderer-only work can prove URL/field/redaction/playback safety in advance.

### Option B - 纯只读 UI renderer，live data deferred / Pure Read-only UI Renderer, Live Data Deferred

Option B 新增 Debug Console module，只能渲染 sanitized descriptor shape。它不新增 endpoint、WebSocket、server、runtime 或 route change，不读取真实音频，不要求 test fixture audio file。

Option B adds a Debug Console module that can only render a sanitized descriptor shape. It adds no endpoint, WebSocket, server, runtime, or route change, reads no real audio, and requires no test fixture audio file.

Option B 被选择。当前没有 live descriptor source，但 renderer 可以在 absent / disabled / blocked / not staged / ready 状态下被测试，并为 future descriptor injection WP 提供安全 UI contract。

Option B is selected. There is currently no live descriptor source, but the renderer can be tested for absent / disabled / blocked / not-staged / ready states and can provide a safe UI contract for a future descriptor-injection WP.

### Option C - 消费现有 safe descriptor payload 的手动评审卡片 / Manual Review Card Consuming Existing Safe Descriptor Payload

Option C 只有在现有 Debug Console payload 已经携带 safe descriptor 时才可选择。它可使用 `<audio controls preload="none">`，但必须禁止 autoplay 和 programmatic playback。

Option C may be selected only if the existing Debug Console payload already carries a safe descriptor. It may use `<audio controls preload="none">`, but autoplay and programmatic playback must be forbidden.

Option C 未被选择为当前状态，因为只读证据没有证明现有 live descriptor payload 已存在。

Option C is not selected for the current state because read-only evidence did not prove that an existing live descriptor payload exists.

### Option D - 新增 endpoint / route / WebSocket descriptor source

Option D 必须 defer 到单独 authorization WP。它会扩大 contract surface，不属于 10G。

Option D must be deferred to a separate authorization WP. It expands the contract surface and is outside 10G.

### Option E - Runtime-triggered playback

Option E 被拒绝。dev manual review UI 不是 runtime-triggered playback，也不是 scheduler/runtime behavior。

Option E is rejected. The dev manual review UI is not runtime-triggered playback and is not scheduler/runtime behavior.

### Option F - OPC / CosyVoice / TTS-generated review playback

Option F 被拒绝。10G 不触 OPC、CosyVoice、TTS、inference、audio generation 或 reroll。

Option F is rejected. 10G touches no OPC, CosyVoice, TTS, inference, audio generation, or reroll path.

## 7. 选择结论 / Decision

选择 Option B：实现 pure read-only Debug Console renderer，并将 live descriptor injection defer 到后续 WP。

Selected Option B: implement a pure read-only Debug Console renderer and defer live descriptor injection to a later WP.

10G renderer 可以从既有 `debug_snapshot.payload.diagnostics` 中读取 future key，例如 `micro_response_manual_review_descriptor`，但本 WP 不创建该 key 的 server source，不改变 `debug_snapshot` schema，也不改变 `ClientMessage` / `ServerMessage`。

The 10G renderer may read a future key from existing `debug_snapshot.payload.diagnostics`, for example `micro_response_manual_review_descriptor`, but this WP creates no server source for that key, changes no `debug_snapshot` schema, and changes no `ClientMessage` / `ServerMessage`.

## 8. 数据源影响 / Data Source Impact

当前不存在 live descriptor availability。UI 必须把 descriptor absent 当成正常状态，而不是 failure。

There is currently no live descriptor availability. The UI must treat descriptor absence as a normal state, not a failure.

允许的 future data source 是 already-sanitized descriptor payload，建议 key 为 `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`。该 payload 必须来自未来授权 WP，并且只能包含 safe descriptor / review state / status fields。

The allowed future data source is an already-sanitized descriptor payload, with recommended key `debug_snapshot.payload.diagnostics.micro_response_manual_review_descriptor`. That payload must come from a future authorized WP and may contain only safe descriptor / review state / status fields.

UI 不得显示或接受 raw source path、raw destination path、OPC path、`/data/joi-voice-lab/**`、provider payload、raw audio bytes、transcript、prompt/text、`ClientMessage`、`ServerMessage`、`SessionRecord`、`session.payload`、WebSocket payload、full registry blob、stack trace 或 raw log。

The UI must not render or accept raw source paths, raw destination paths, OPC paths, `/data/joi-voice-lab/**`, provider payloads, raw audio bytes, transcripts, prompt/text, `ClientMessage`, `ServerMessage`, `SessionRecord`, `session.payload`, WebSocket payloads, full registry blobs, stack traces, or raw logs.

## 9. UI 控件影响 / UI Control Impact

UI 可以在 descriptor validated and ready 时创建 `<audio controls preload="none">`。该元素必须没有 autoplay attribute，必须不调用 `audio.play()`，也不得隐藏自动播放。

The UI may create `<audio controls preload="none">` when the descriptor is validated and ready. The element must have no autoplay attribute, must not call `audio.play()`, and must not hide any auto-playing audio.

Owner 必须显式点击浏览器原生 controls 才能听到音频。UI 文案必须标记为 dev-only manual review，不得声称 runtime playback。

The Owner must explicitly click the browser-native controls to hear audio. The UI copy must label the card as dev-only manual review and must not claim runtime playback.

## 10. URL 与字段安全 / URL And Field Safety

允许的 URL prefix 只能是 `/audio/tts-audio/micro_response_dev/`。URL 不得包含 `..`、backslash、protocol prefix、encoded traversal、null-like byte、`/data`、absolute filesystem path 或 raw OPC path。

The only allowed URL prefix is `/audio/tts-audio/micro_response_dev/`. The URL must not contain `..`, backslashes, protocol prefixes, encoded traversal, null-like bytes, `/data`, absolute filesystem paths, or raw OPC paths.

允许显示的字段包括 label、safe registry id、category、review state、status、reason、devOnly/manualOnly/clientVisibleAudio flags、generatedAudio=false、runtimeTriggered=false、playbackStarted=false、staged state 和 safe playback URL。

Allowed display fields include label, safe registry id, category, review state, status, reason, devOnly/manualOnly/clientVisibleAudio flags, generatedAudio=false, runtimeTriggered=false, playbackStarted=false, staged state, and safe playback URL.

## 11. UI 状态 / UI States

UI 必须显示 absent descriptor state。该状态表示 live descriptor source 尚未接入，不表示错误，也不表示 asset 可播放。

The UI must show an absent descriptor state. This state means the live descriptor source has not been connected yet; it is not an error and does not mean an asset is playable.

UI 必须显示 disabled gate state、blocked unsafe descriptor state、not staged / playback unavailable state 和 manual review ready state。

The UI must show disabled gate state, blocked unsafe descriptor state, not-staged / playback-unavailable state, and manual-review-ready state.

UI 不得 claim Owner accepted，除非 safe descriptor payload 明确携带 safe accepted/review-authorized state。

The UI must not claim Owner accepted unless the safe descriptor payload explicitly carries safe accepted/review-authorized state.

## 12. 测试要求 / Test Requirements

10G 必须新增 targeted UI tests，覆盖 absent、disabled、blocked、ready、unsafe URL rejection、path traversal rejection、protocol/absolute URL rejection、raw field redaction、input no mutation、no endpoint/WebSocket call、no autoplay、no programmatic play、no raw `/data/joi-voice-lab` rendering，以及 existing Debug Console observer tests still pass。

10G must add targeted UI tests covering absent, disabled, blocked, ready, unsafe URL rejection, path traversal rejection, protocol/absolute URL rejection, raw-field redaction, input no mutation, no endpoint/WebSocket call, no autoplay, no programmatic play, no raw `/data/joi-voice-lab` rendering, and existing Debug Console observer tests still passing.

## 13. Contract Impact / 合同影响

10G has no endpoint impact, no route impact, no WebSocket schema/message impact, no `ClientMessage` impact, no `ServerMessage` impact, no `SessionRecord` / `session.payload` impact, no `DuplexOrchestrator` impact, no provider impact, and no `CosyVoiceTtsProvider` impact.

10G 不影响 endpoint、route、WebSocket schema/message、`ClientMessage`、`ServerMessage`、`SessionRecord` / `session.payload`、`DuplexOrchestrator`、provider 或 `CosyVoiceTtsProvider`。

## 14. 验收标准 / Acceptance Criteria

Doc122 必须作为 `DEC-108` 记录在 `DECISION_LOG.md` 与 `Docs/DOC_MANIFEST.json` 中，并保持中英成对正文。

Doc122 must be recorded as `DEC-108` in `DECISION_LOG.md` and `Docs/DOC_MANIFEST.json`, with paired Chinese/English body text.

renderer 必须通过 targeted UI tests，证明 absent、disabled、blocked、not-staged 与 ready 状态均可安全渲染。

The renderer must pass targeted UI tests proving safe rendering for absent, disabled, blocked, not-staged, and ready states.

ready 状态的 audio control 必须使用 `controls` 与 `preload="none"`，不得 autoplay，不得 programmatically play。

The ready-state audio control must use `controls` and `preload="none"`, must not autoplay, and must not programmatically play.

renderer 必须拒绝 unsafe URL、raw path、raw transcript/prompt、client/server/session payload field，并且不得发 endpoint 或 WebSocket request。

The renderer must reject unsafe URLs, raw paths, raw transcript/prompt fields, client/server/session payload fields, and must not issue endpoint or WebSocket requests.

full validation 必须通过 build、unit tests、bilingual docs check、manifest JSON parse、diff whitespace checks、after-action gate、forbidden surface guard 与 audio/model/binary guard。

Full validation must pass build, unit tests, bilingual docs check, manifest JSON parse, diff whitespace checks, after-action gate, forbidden-surface guards, and audio/model/binary guards.

## 15. 红线 / Redlines

不新增 endpoint；不修改 `/audio/tts-audio/` route；不修改 WebSocket schema；不修改 `ClientMessage` / `ServerMessage`；不修改 `SessionRecord` / `session.payload`；不修改 `DuplexOrchestrator`；不修改 provider interface / `CosyVoiceTtsProvider`；不触 OPC / CosyVoice / TTS / inference；不生成音频；不复制/读取真实项目音频；不访问 `/data/joi-voice-lab/**`；不实现 runtime-triggered playback；不接 Unity；不实现 mixer / AEC / barge-in；不提交 audio/model/binary。

Add no endpoint; modify no `/audio/tts-audio/` route; modify no WebSocket schema; modify no `ClientMessage` / `ServerMessage`; modify no `SessionRecord` / `session.payload`; modify no `DuplexOrchestrator`; modify no provider interface / `CosyVoiceTtsProvider`; touch no OPC / CosyVoice / TTS / inference; generate no audio; copy/read no real project audio; access no `/data/joi-voice-lab/**`; implement no runtime-triggered playback; connect no Unity; implement no mixer / AEC / barge-in; commit no audio/model/binary.

## 16. 后续 WP / Follow-up WPs

推荐后续 `WP-VOICE-DUPLEX-10H-MICRO-RESPONSE-MANUAL-REVIEW-DESCRIPTOR-SOURCE-DEC`，先决定如何把 10F safe descriptor 以 summary-only/safe payload 形式放入 existing diagnostics/debug payload，而不新增 endpoint、route 或 WebSocket schema。

Recommended follow-up: `WP-VOICE-DUPLEX-10H-MICRO-RESPONSE-MANUAL-REVIEW-DESCRIPTOR-SOURCE-DEC`, which should first decide how a 10F safe descriptor may enter existing diagnostics/debug payload as summary-only/safe payload without adding endpoints, routes, or WebSocket schema changes.

后续若要从 renderer-only 升级到 live manual review card，必须证明 descriptor source 已存在且安全；否则不得 claim listenable。

If a later WP upgrades from renderer-only to a live manual review card, it must prove that the descriptor source exists and is safe; otherwise it must not claim listenability.
