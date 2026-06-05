# Doc 118 — JOI Voice Micro-response Playback / Client-visible Audio DEC / JOI 语音微回应播放与客户端可见音频决策

Status: Accepted · DEC-105 · Option B selected for future dev-only manual playback boundary · Docs-only · No implementation
状态：已接受 · DEC-105 · 选择 Option B 作为未来 dev-only 手动播放边界 · 仅文档 · 不实现

WP: `WP-VOICE-DUPLEX-10A-MICRO-RESPONSE-PLAYBACK-CLIENT-VISIBLE-AUDIO-DEC`
Baseline: `e699065 docs(voice): close micro-response debug console observer`
Execution side: Win11 Codex -> HIMO-KL-JOI
Date: 2026-06-05
Decision class: governance-only DEC · NOT playback implementation authorization
Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`

## 1. 摘要 / Summary

本 DEC 决定 micro-response 从“内部 dry-run 与 Debug Console 只读观察”走向“未来可能被听见或被客户端看到”之前的安全边界。10A 本身不播放音频，不生成音频，不调用 OPC / CosyVoice / TTS，不修改 runtime、client、endpoint、WebSocket、provider、artifact route、Unity 或 public UI。

This DEC defines the safety boundary before micro-response moves from internal dry-run and read-only Debug Console observation toward anything that may be heard or become client-visible. 10A itself plays no audio, generates no audio, calls no OPC / CosyVoice / TTS path, and changes no runtime, client, endpoint, WebSocket, provider, artifact route, Unity, or public UI surface.

选择 Option B：未来可以在单独 WP 中考虑 dev-only、manual、asset-only 的 micro-response playback，用于 Owner 听感与感知评审。该未来实现必须只使用已登记、已通过 Owner 接受或明确保留的 synthetic asset，默认关闭，手动触发，不自动响应 runtime turn。

Option B is selected: a future standalone WP may consider dev-only, manual, asset-only micro-response playback for Owner listening and perception review. That future implementation must use only registered synthetic assets that are Owner-accepted or explicitly retained, stay disabled by default, require manual action, and never auto-respond to runtime turns.

## 2. 状态 / Status

本 DEC 状态为 Accepted，DEC 编号为 DEC-105。Accepted 只表示治理结论已落地，不表示播放实现已经存在，也不表示 Owner 已接受任何新的音频听感。

This DEC is Accepted as DEC-105. Accepted means only that the governance decision has landed; it does not mean playback implementation exists and does not mean the Owner has accepted any new audio perception.

10A 是 docs-only。所有 future implementation 都必须另起 Owner kickoff，并按本文的 gates、policy、tests 与 hard-stop 条件执行。

10A is docs-only. Any future implementation must start through a separate Owner kickoff and follow the gates, policy, tests, and hard-stop conditions in this document.

## 3. 执行上下文 / Owner And Execution Context

本 WP 由 Win11 Codex 通过 Remote SSH 在 HIMO-KL-JOI canonical repo 执行。HIMO-KL-JOI `/home/agent/Joi_Prototype` 是唯一工程真相源。

This WP is executed by Win11 Codex through Remote SSH against the HIMO-KL-JOI canonical repo. HIMO-KL-JOI `/home/agent/Joi_Prototype` is the sole engineering source of truth.

工作前基线为 `e699065 docs(voice): close micro-response debug console observer`，并确认 `HEAD` 与 `origin/main` 一致。工作区只允许保留 Walla WEM Owner-domain untracked report，且本 WP 不读取、不移动、不删除、不 stage 该文件。

The pre-work baseline is `e699065 docs(voice): close micro-response debug console observer`, with `HEAD` matching `origin/main`. The only allowed working-tree exception is the Walla WEM Owner-domain untracked report, which this WP does not read, move, delete, or stage.

## 4. 背景 / Background

08C / 08C-R2 产生了 synthetic-only micro-response candidate assets；08D / 08E-B 把它们治理为 metadata-only registry candidate；08G / 08I / 08K / 08M / 08N-O 定义 provider、mixer、no-self-trigger、scheduler 与 evidence trace 的 dry-run 边界；09R-R2 到 09Y 把 dry-run 结果推进到 Debug Snapshot diagnostics 与 Debug Console read-only observer。

08C / 08C-R2 produced synthetic-only micro-response candidate assets; 08D / 08E-B governed them as metadata-only registry candidates; 08G / 08I / 08K / 08M / 08N-O defined dry-run boundaries for the provider, mixer, no-self-trigger policy, scheduler, and evidence trace; 09R-R2 through 09Y carried dry-run results into Debug Snapshot diagnostics and a read-only Debug Console observer.

09Y 关闭的是观察链路，不是播放链路。当前系统可以展示 sanitized `micro_response_sink_summary`，但不能播放 micro-response、不能发送 client-visible micro-response event、不能驱动 Unity，也不能把 dry-run allow 解读成 audio start。

09Y closed the observation chain, not the playback chain. The current system can display sanitized `micro_response_sink_summary`, but it cannot play micro-response audio, send a client-visible micro-response event, drive Unity, or interpret dry-run allow as audio start.

## 5. 当前能力 after 09Y / Current Capability After 09Y

当前能力是：runtime 在全 gate 开启时可以把 happy-path turn 后的 sanitized micro-response dry-run result 写入 per-session internal 09P sink；Debug Snapshot 可以把 safe summary 合入 `debug_snapshot.payload.diagnostics.micro_response_sink_summary`；Debug Console 可以只读展示 `Micro-response dry-run` card。

The current capability is: when all gates are enabled, runtime can write sanitized micro-response dry-run results into the per-session internal 09P sink after a happy-path turn; Debug Snapshot can merge the safe summary into `debug_snapshot.payload.diagnostics.micro_response_sink_summary`; Debug Console can render a read-only `Micro-response dry-run` card.

当前能力明确保持 `dry_run_only=true`、`non_client_visible=true`、`runtime_effect=false`、`playback_started=false`、`client_event_emitted=false`。这些哨兵是 10A 的起点。

The current capability explicitly preserves `dry_run_only=true`, `non_client_visible=true`, `runtime_effect=false`, `playback_started=false`, and `client_event_emitted=false`. Those sentinels are the starting point for 10A.

## 6. 问题 / Problem Statement

问题是：JOI 需要从只读观察走向可听评审时，什么才算 micro-response playback，什么才算 client-visible audio，以及哪一种下一步足够有用但不会越过 runtime/audio/client contract 边界。

The problem is: as JOI moves from read-only observation toward audible review, what counts as micro-response playback, what counts as client-visible audio, and which next step is useful enough without crossing runtime, audio, or client contract boundaries.

如果没有 10A DEC，后续 WP 可能把 Debug Console summary、asset registry、Main Voice artifact route、browser audio element、Unity playback 或 WebSocket event 混成同一种“播放”。这会绕过 mixer、ducking、AEC、no-self-trigger、redaction、route lifecycle 与 Owner listening governance。

Without this 10A DEC, a future WP could collapse Debug Console summary, asset registry, Main Voice artifact route, browser audio elements, Unity playback, and WebSocket events into one vague notion of “playback.” That would bypass mixer, ducking, AEC, no-self-trigger, redaction, route lifecycle, and Owner listening governance.

## 7. 定义 / Definitions

Micro-response playback 指任何让 micro-response asset 被实际播放、可被人耳听见、可被浏览器 audio element 播放、可被 Unity 播放、或可被 runtime 自动触发播放的行为。它不是 dry-run decision，也不是 Debug Console summary。

Micro-response playback means any behavior that actually plays a micro-response asset, makes it audible, plays it through a browser audio element, plays it through Unity, or lets runtime auto-trigger playback. It is not a dry-run decision and not a Debug Console summary.

Client-visible audio 指任何客户端可以看到或消费的音频 surface，包括 audio URL、audio element、downloadable audio artifact、WebSocket audio event、streaming chunk、playback intent、Unity-facing playback command 或可由客户端触发的 audio fetch。

Client-visible audio means any audio surface the client can see or consume, including an audio URL, audio element, downloadable audio artifact, WebSocket audio event, streaming chunk, playback intent, Unity-facing playback command, or client-triggered audio fetch.

Dev-only playback 指只在开发/评审面中、默认关闭、手动触发、只允许 allowlisted asset 的播放。它不得由 user turn、scheduler、provider、Debug Snapshot request 或 WebSocket message 自动触发。

Dev-only playback means playback only in a development/review surface, disabled by default, manually triggered, and limited to allowlisted assets. It must not be automatically triggered by a user turn, scheduler, provider, Debug Snapshot request, or WebSocket message.

Runtime-triggered playback 指 runtime 根据 turn state、opportunity、scheduler 或 no-self-trigger policy 自动决定播放 micro-response。10A 不授权这种能力。

Runtime-triggered playback means runtime automatically decides to play a micro-response from turn state, opportunity, scheduler, or no-self-trigger policy. 10A does not authorize this capability.

Unity playback 指把 micro-response audio 或 playback intent 交给 Unity / avatar / presence layer。10A 不授权，也不要求 Unity 接入。

Unity playback means sending micro-response audio or playback intent to Unity / avatar / presence layer. 10A does not authorize it and does not require Unity integration.

## 8. 现有资产与治理 / Existing Assets And Governance

现有 registry 是 metadata-only，状态为 `metadata_only_not_runtime_readable`，`runtime_enabled_default=false`，`client_visible_default=false`。registry 中的 `local_audio_path` 是 OPC-local evidence anchor，不是 repo asset，不是 client URL，也不是可被 10A 读取的路径。

The current registry is metadata-only with status `metadata_only_not_runtime_readable`, `runtime_enabled_default=false`, and `client_visible_default=false`. Registry `local_audio_path` values are OPC-local evidence anchors, not repo assets, not client URLs, and not paths that 10A may access.

当前可作为未来听感候选的核心 asset metadata 包括 `micro_ack_zh_soft_001` / `嗯。`、`micro_presence_zh_soft_002` / `我听着。`、`micro_pause_zh_soft_001` / `等一下。`、`micro_neutral_zh_safe_001` / `好。` 与 `micro_concern_zh_soft_001` / `先别急。`。这些候选仍是 registry candidate，不是 runtime-enabled asset。

Current core asset metadata that may be considered for future listening includes `micro_ack_zh_soft_001` / `嗯。`, `micro_presence_zh_soft_002` / `我听着。`, `micro_pause_zh_soft_001` / `等一下。`, `micro_neutral_zh_safe_001` / `好。`, and `micro_concern_zh_soft_001` / `先别急。`. These candidates remain registry candidates, not runtime-enabled assets.

Owner 已指出 `08c_r2_presence_zh_soft_002.wav` 与 `08c_r2_ack_zh_soft_002.wav` 有问题；未来 allowlist 必须排除 rejected、deferred、problem 或未接受 asset。10A 不重新评估音频，也不读取这些 WAV。

The Owner already identified issues with `08c_r2_presence_zh_soft_002.wav` and `08c_r2_ack_zh_soft_002.wav`; any future allowlist must exclude rejected, deferred, problem, or unaccepted assets. 10A does not re-evaluate audio and does not read those WAV files.

## 9. 现有 Main Voice 音频与 artifact 背景 / Existing Main Voice Audio And Artifact Context

A3 / A4B / A4D / A5B 已建立 Main Voice 的 offline-style artifact route 与内部 lifecycle。现有 `/audio/tts-audio/<sessionId>/<filename>` route 只读服务 `artifacts/tts-audio/` 下的 `.wav` / `.mp3` / `.opus`，通过 sessionId 和 filename 规则、防路径逃逸检查、GET/HEAD 限制与 no directory listing 来控制风险。

A3 / A4B / A4D / A5B established the Main Voice offline-style artifact route and internal lifecycle. The existing `/audio/tts-audio/<sessionId>/<filename>` route serves only `.wav` / `.mp3` / `.opus` files under `artifacts/tts-audio/`, with sessionId and filename validation, path-escape checks, GET/HEAD-only behavior, and no directory listing.

该 route 当前是 Main Voice artifact transport，不是 micro-response registry route。未来 Option B 可以审查是否复用现有 artifact route 承载一个 pre-approved micro-response review asset，但只有在不新增 endpoint、不改 schema、不暴露 raw OPC path、不改变 route lifecycle 的证据成立时才可继续；否则必须 HARD STOP 并进入新的 route DEC。

That route is currently Main Voice artifact transport, not a micro-response registry route. A future Option B WP may audit whether the existing artifact route can carry one pre-approved micro-response review asset, but only if evidence shows no endpoint addition, no schema change, no raw OPC path exposure, and no route lifecycle change; otherwise it must hard stop and enter a new route DEC.

## 10. 安全风险 / Safety Risks

第一类风险是把听感评审误变成 runtime 行为：一个 Debug Console 按钮、audio element 或 artifact URL 如果被 scheduler / turn lifecycle 自动触发，就会越过 08/09 dry-run 边界。

The first risk is accidentally turning listening review into runtime behavior: a Debug Console button, audio element, or artifact URL crosses the 08/09 dry-run boundary if it becomes automatically triggered by scheduler or turn lifecycle.

第二类风险是 self-echo 与 no-self-trigger：如果 micro-response 在用户正在说话、Main Voice 正在播放或 AEC 未就绪时发声，系统可能把自己的声音当作用户输入，或在情绪上打断 Owner。

The second risk is self-echo and no-self-trigger: if micro-response plays while the user is speaking, Main Voice is playing, or AEC is not ready, the system may hear itself as user input or emotionally interrupt the Owner.

第三类风险是路径与隐私暴露：registry 中的 OPC-local evidence path、raw transcript、audio bytes、client/server payload、session payload 或 provider payload 都不能出现在 client-visible surface。

The third risk is path and privacy exposure: OPC-local evidence paths, raw transcripts, audio bytes, client/server payloads, session payloads, and provider payloads from the registry or runtime must not appear on a client-visible surface.

## 11. 选项 / Options

### Option A — 不播放，保持 Debug Console observer 为最终边界 / No Playback; Keep Debug Console Observer As Final Boundary

Option A 最安全：继续只展示 summary，不暴露 audio URL，不创建 audio element，不允许手动或自动 playback。它保留当前 09Y 边界。

Option A is the safest path: continue showing only summaries, expose no audio URL, create no audio element, and allow no manual or automatic playback. It preserves the current 09Y boundary.

本 DEC 不选择 Option A 作为下一阶段唯一边界，因为 Owner 需要一个受控的听感评审入口来判断已治理 asset 的实际感知效果。但 Option A 仍是 fallback：如果未来 route-fit 证据不成立，必须回到 Option A。

This DEC does not select Option A as the only next-stage boundary because the Owner needs a controlled listening-review entry point to judge the actual perception of governed assets. Option A remains the fallback: if future route-fit evidence fails, the work must return to Option A.

### Option B — Dev-only 手动播放已预批准 micro-response asset / Dev-only Manual Playback Of Existing Pre-approved Micro-response Asset

Option B 允许未来单独 WP 尝试 dev-only、manual、asset-only playback。它只用于 Owner listening / perception review，不进入 runtime behavior，不发送 client-visible runtime event，不调用 OPC / TTS / inference，不接 Unity。

Option B allows a future standalone WP to attempt dev-only, manual, asset-only playback. It is only for Owner listening / perception review, does not become runtime behavior, emits no client-visible runtime event, calls no OPC / TTS / inference path, and connects no Unity surface.

Option B 要求 public/UI 另行授权、强 gate、allowlist、no-autoplay、no-overlap、no raw path、no scheduler、no provider、no WebSocket schema change 与 tests。它是本 DEC 选择的最小有用下一步。

Option B requires separate public/UI authorization, strong gates, an allowlist, no autoplay, no overlap, no raw path exposure, no scheduler, no provider call, no WebSocket schema change, and tests. It is the smallest useful next step selected by this DEC.

### Option C — Runtime-triggered client-visible playback with gated client event / Runtime-triggered Client-visible Playback With Gated Client Event

Option C 会让 runtime 发送 micro-response playback intent 或 client-visible event。它可能需要 `ServerMessage` / `ClientMessage`、WebSocket schema、client playback contract、mixer/no-self-trigger/AEC 与 metrics 的新 DEC。

Option C would let runtime send a micro-response playback intent or client-visible event. It likely requires a new DEC for `ServerMessage` / `ClientMessage`, WebSocket schema, client playback contract, mixer/no-self-trigger/AEC, and metrics.

本 DEC defer Option C。10A 不授权 runtime-triggered playback，也不授权任何 client-visible micro-response event。

This DEC defers Option C. 10A does not authorize runtime-triggered playback and does not authorize any client-visible micro-response event.

### Option D — Runtime-triggered playback through existing Main Voice artifact route / Runtime-triggered Playback Through Existing Main Voice Artifact Route

Option D 可能复用 A3 Main Voice artifact route，但只有在 asset lifecycle、URL shape、cleanup、allowlist 与 route ownership 都被证明安全时才可讨论。它仍是 runtime-triggered playback，所以风险高于 Option B。

Option D might reuse the A3 Main Voice artifact route, but it can be discussed only after asset lifecycle, URL shape, cleanup, allowlist, and route ownership are proven safe. It is still runtime-triggered playback, so it is riskier than Option B.

本 DEC 不选择 Option D。未来 10B 可以审查 route-fit；如果需要 endpoint、route、schema 或 artifact lifecycle 变更，则必须 HARD STOP 并进入新 DEC。

This DEC does not select Option D. A future 10B may audit route fit; if endpoint, route, schema, or artifact lifecycle changes are needed, it must hard stop and enter a new DEC.

### Option E — Immediate OPC / CosyVoice / TTS-generated micro-response playback / Immediate OPC / CosyVoice / TTS-generated Micro-response Playback

Option E 被拒绝。它会跨越 inference、audio generation、provider、OPC、possibly model/runtime 与 listening governance 边界，并且会把 10A 从 DEC-only 变成执行 WP。

Option E is rejected. It crosses inference, audio generation, provider, OPC, possibly model/runtime, and listening-governance boundaries, and would turn 10A from DEC-only into an execution WP.

10A 不允许 OPC execution、CosyVoice call、TTS provider call、audio generation、model download、reference audio、prompt_wav、voice clone、adaptation 或 fine-tune。

10A allows no OPC execution, CosyVoice call, TTS provider call, audio generation, model download, reference audio, prompt_wav, voice clone, adaptation, or fine-tune.

### Option F — Unity playback / Unity Playback

Option F 被 defer。Unity playback 是独立 client/presence layer contract，需要 Unity-facing message、timing、mixer、avatar expression、no-self-trigger 与 Owner acceptance 的单独边界。

Option F is deferred. Unity playback is a separate client/presence-layer contract and needs its own boundary for Unity-facing messages, timing, mixer, avatar expression, no-self-trigger, and Owner acceptance.

10A 不要求也不授权 Unity playback。未来如果 Owner 需要 Unity 表现层，必须另起 Unity playback DEC。

10A neither requires nor authorizes Unity playback. If the Owner later wants the Unity presence layer, it must start a separate Unity playback DEC.

## 12. 决策 / Decision

选择 Option B：未来可由单独 WP 规划或实现 dev-only、manual、asset-only playback，用于 Owner 听感与感知评审。10A 本身只记录这个边界，不实现 playback，不改 public/UI，不改 runtime。

Option B is selected: a future standalone WP may plan or implement dev-only, manual, asset-only playback for Owner listening and perception review. 10A only records this boundary; it implements no playback, changes no public/UI, and changes no runtime.

选择 Option B 的前提是：未来实现必须只播放已治理、已 allowlist、已接受或明确保留的 synthetic asset；必须默认关闭；必须手动点击；必须单 asset 单次播放；必须能停止；必须不自动响应 runtime turn、scheduler、debug snapshot request 或 WebSocket message。

Option B is selected on these conditions: any future implementation must play only governed, allowlisted, accepted or explicitly retained synthetic assets; stay disabled by default; require a manual click; play one asset at a time; provide stop behavior; and never auto-respond to runtime turns, schedulers, debug snapshot requests, or WebSocket messages.

## 13. 决策理由 / Decision Rationale

Option B 是最小有用边界，因为它给 Owner 一个受控听感入口，同时保留 09Y 的 runtime/client 安全边界。它把“可听评审”与“runtime-triggered product behavior”明确分开。

Option B is the smallest useful boundary because it gives the Owner a controlled listening entry point while preserving the 09Y runtime/client safety boundary. It explicitly separates “audible review” from “runtime-triggered product behavior.”

Option B 不要求 WebSocket schema、endpoint、provider interface、`DuplexOrchestrator` 或 OPC 变化。若未来实现发现必须修改这些 surface，Option B 不再成立，必须 hard stop。

Option B requires no WebSocket schema, endpoint, provider interface, `DuplexOrchestrator`, or OPC change. If a future implementation finds that any of those surfaces must change, Option B no longer holds and the work must hard stop.

## 14. 允许的未来实现边界 / Allowed Future Implementation Boundary

未来 Option B WP 可以在明确授权后增加 dev-only review UI，用于手动播放 allowlisted micro-response asset。该 UI 必须显示它是 review-only，不是 runtime behavior。

A future Option B WP may, after explicit authorization, add dev-only review UI for manually playing allowlisted micro-response assets. The UI must show that it is review-only and not runtime behavior.

未来 Option B WP 可以审查是否复用现有 `/audio/tts-audio/` artifact route，但只能在不新增 endpoint、不改变 route ownership、不暴露 raw path、不改变 WebSocket schema、不改变 artifact lifecycle 的情况下继续。

A future Option B WP may audit whether to reuse the existing `/audio/tts-audio/` artifact route, but only if it can proceed without adding endpoints, changing route ownership, exposing raw paths, changing WebSocket schema, or changing artifact lifecycle.

## 15. 禁止的未来实现边界 / Forbidden Future Implementation Boundary

10A 不授权 runtime-triggered playback、client-visible event、WebSocket message/schema change、endpoint/route change、provider interface change、`CosyVoiceTtsProvider` change、`DuplexOrchestrator` change、Unity playback、OPC execution、TTS inference、audio generation、mixer/AEC implementation 或 artifact route mutation。

10A does not authorize runtime-triggered playback, client-visible events, WebSocket message/schema changes, endpoint/route changes, provider-interface changes, `CosyVoiceTtsProvider` changes, `DuplexOrchestrator` changes, Unity playback, OPC execution, TTS inference, audio generation, mixer/AEC implementation, or artifact route mutation.

10A 不授权把 registry `local_audio_path`、OPC evidence path、raw transcript、audio bytes、session payload、client/server payload 或 provider payload 暴露给 client 或 Debug Console DOM。

10A does not authorize exposing registry `local_audio_path`, OPC evidence paths, raw transcripts, audio bytes, session payloads, client/server payloads, or provider payloads to clients or the Debug Console DOM.

## 16. 必需 gates / Required Gates

未来 dev-only manual playback 必须至少同时要求 `JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true` 与 `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true`。二者默认关闭，只接受 literal `"true"`，missing、empty、`1`、`yes` 或 mixed-case true 都视为关闭。

Future dev-only manual playback must require at least both `JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true` and `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true`. Both are disabled by default, accept only the literal `"true"`, and treat missing, empty, `1`, `yes`, or mixed-case true as disabled.

`JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` 被保留给未来 runtime-triggered playback DEC。10A 不授权实现或使用该 gate；它只是防止 future runtime playback 借用 dev-only gate 旁路上线。

`JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` is reserved for a future runtime-triggered playback DEC. 10A does not authorize implementing or using that gate; it only prevents future runtime playback from sneaking through the dev-only gate.

当 gates 关闭时，未来 UI 必须不显示可播放控制、不得 probe route、不得 fetch asset、不得创建 audio source、不得播放 fallback sound，并应显示安全 disabled 状态。

When gates are off, future UI must not show playable controls, probe routes, fetch assets, create audio sources, or play fallback sounds, and should show a safe disabled state.

## 17. 播放政策 / Required Playback Policy

未来 Option B 必须手动点击才播放，禁止 autoplay、loop、hover playback、snapshot-triggered playback、turn-triggered playback、scheduler-triggered playback 与 route-missing fallback playback。

Future Option B playback must require a manual click and must forbid autoplay, looping, hover playback, snapshot-triggered playback, turn-triggered playback, scheduler-triggered playback, and route-missing fallback playback.

未来 Option B 必须一次只允许一个 asset，必须有可见 stop/pause control，必须默认低增益，并在 Main Voice active、user speaking/VAD active、AEC unknown、high-distress/crisis context 或 no-self-trigger policy 未通过时抑制播放。

Future Option B must allow only one asset at a time, provide visible stop/pause control, default to low gain, and suppress playback when Main Voice is active, user speaking/VAD is active, AEC is unknown, high-distress/crisis context is present, or no-self-trigger policy has not passed.

## 18. Mixer / Ducking / AEC / No-self-trigger 考量 / Mixer, Ducking, AEC, And No-self-trigger Considerations

08H / DEC-083 和 08J / DEC-084 已经说明 mixer/ducking/AEC/no-self-trigger 仍未成为真实播放 runtime。10A 不改变这些结论。

08H / DEC-083 and 08J / DEC-084 already state that mixer/ducking/AEC/no-self-trigger are not yet real playback runtime. 10A does not change those conclusions.

未来 Option B 虽然是 dev-only 手动评审，也必须遵守 no overlap 默认策略：没有 mixer/AEC/no-self-trigger 真实验证前，不得把 micro-response 与 Main Voice 或用户正在说话的状态叠放。

Even though future Option B is dev-only manual review, it must respect the default no-overlap policy: before real mixer/AEC/no-self-trigger validation exists, micro-response must not overlap with Main Voice or active user speech.

## 19. Client / WebSocket / Endpoint Policy

10A 不授权任何 WebSocket schema/message change，不新增 `ClientMessage` 或 `ServerMessage` discriminant，不改变 `debug_snapshot` contract，不新增 endpoint，不改变现有 audio route。

10A authorizes no WebSocket schema/message change, adds no `ClientMessage` or `ServerMessage` discriminant, changes no `debug_snapshot` contract, adds no endpoint, and changes no existing audio route.

未来若需要发送 playback intent、audio URL、asset id、playback state、`speech.data`、`speech.completed` 或其他 client-visible audio event，必须先进入新的 client/audio contract DEC。

If future work needs to send playback intents, audio URLs, asset IDs, playback state, `speech.data`, `speech.completed`, or any other client-visible audio event, it must first enter a new client/audio contract DEC.

## 20. Public / UI Policy

10A 不修改 `public/**`，也不授权本 WP 内增加 audio element。未来 Option B 若要新增 dev-only review UI，必须由 Owner 单独 kickoff，且测试必须证明 default-off、no autoplay、no network/fetch when disabled、no runtime trigger 与 no raw path exposure。

10A modifies no `public/**` and does not authorize adding an audio element in this WP. If a future Option B adds dev-only review UI, the Owner must kick it off separately, and tests must prove default-off behavior, no autoplay, no network/fetch when disabled, no runtime trigger, and no raw path exposure.

Debug Console 仍可作为未来候选 UI surface，因为它已有 extension slot 和 review/debug context；但 Debug Console UI 不是 runtime product contract，也不能成为 Unity 或 production playback 的替代授权。

Debug Console remains a candidate UI surface because it already has an extension slot and review/debug context; however, Debug Console UI is not runtime product contract and cannot substitute for Unity or production playback authorization.

## 21. OPC / TTS / Inference Policy

10A 不访问 OPC，不访问 `/data/joi-voice-lab/**`，不运行 inference，不调用 CosyVoice，不调用 TTS provider，不生成 audio，不读取 audio binary，不下载模型。

10A does not access OPC, does not access `/data/joi-voice-lab/**`, runs no inference, calls no CosyVoice path, calls no TTS provider, generates no audio, reads no audio binary, and downloads no model.

未来 Option B 也必须 asset-only：它可以引用已治理 metadata 与已存在 review artifact 的安全 ID，但不得在播放请求时实时合成、reroll、voice clone、fine-tune 或读取 reference audio / `prompt_wav`。

Future Option B must also remain asset-only: it may reference governed metadata and safe IDs for already-existing review artifacts, but must not synthesize, reroll, voice clone, fine-tune, or read reference audio / `prompt_wav` at playback time.

## 22. Unity 政策 / Unity Policy

Unity playback 被明确 defer。10A 不定义 Unity-facing event、asset handoff、animation timing、avatar expression、lip sync、gain、ducking 或 playback lifecycle。

Unity playback is explicitly deferred. 10A defines no Unity-facing event, asset handoff, animation timing, avatar expression, lip sync, gain, ducking, or playback lifecycle.

如果未来要把 micro-response 交给 Unity，必须另起 Unity playback DEC，并同时考虑 client-visible event、mixer/AEC/no-self-trigger 与 Owner presence acceptance。

If micro-response is later handed to Unity, it must start a separate Unity playback DEC and consider client-visible events, mixer/AEC/no-self-trigger, and Owner presence acceptance together.

## 23. Artifact / Storage Policy

Micro-response audio binary 不进入 Git。registry metadata 可以保留 sha256、duration、sample rate、risk label 与 source MTR；client-visible surface 不得显示或使用 raw OPC-local path。

Micro-response audio binaries do not enter Git. Registry metadata may keep sha256, duration, sample rate, risk labels, and source MTR; client-visible surfaces must not display or use raw OPC-local paths.

未来 Option B 如果需要可播放 artifact，必须使用 allowlisted safe artifact id 或经现有 route 证明安全的 derived URL。若只能通过暴露 `/data/joi-voice-lab/**` 或新增 route 才能播放，则必须 hard stop。

If future Option B needs a playable artifact, it must use an allowlisted safe artifact id or a derived URL proven safe through an existing route. If playback is possible only by exposing `/data/joi-voice-lab/**` or adding a route, the work must hard stop.

## 24. Privacy / Redaction Policy

未来 playback surface 只允许展示 asset id、category、short text label、owner listening status、duration、risk label 和 gate state 等审查元数据。不得展示 raw transcript、raw user text、assistant private text、session payload、client/server payload、provider raw payload 或 audio bytes。

A future playback surface may display only review metadata such as asset id, category, short text label, owner listening status, duration, risk label, and gate state. It must not display raw transcripts, raw user text, assistant private text, session payloads, client/server payloads, provider raw payloads, or audio bytes.

如果检测到 forbidden field 或 forbidden value marker，未来 UI 必须进入 validation warning / disabled state，而不是把值渲染到 DOM 或发起 audio fetch。

If a forbidden field or forbidden value marker is detected, future UI must enter validation warning / disabled state instead of rendering the value into the DOM or starting an audio fetch.

## 25. 失败行为 / Failure Behavior

如果 asset 缺失、route HEAD 失败、gate 关闭、allowlist 不匹配、status 为 rejected/deferred/problem、VAD/Main Voice 状态不安全或 validation 失败，未来 Option B 必须不播放并显示安全失败状态。

If an asset is missing, route HEAD fails, gates are off, allowlist does not match, status is rejected/deferred/problem, VAD/Main Voice state is unsafe, or validation fails, future Option B must not play and must show a safe failure state.

失败时不得 fallback 到 mock voice、不得调用 provider 重新生成、不得降级为 text-to-speech、不得下载音频、不得暴露本地路径或异常 stack。

On failure, it must not fall back to mock voice, call a provider to regenerate audio, degrade into text-to-speech, download audio, or expose local paths or exception stacks.

## 26. 测试要求 / Test Requirements

未来 Option B 实现前，测试必须覆盖 gate default-off、manual-only、no autoplay、no runtime-triggered playback、no WebSocket/endpoint/schema/provider change、only allowlisted accepted asset、rejected/problem asset suppression、no raw path exposure、no fetch when disabled 与 single-asset playback control。

Before any future Option B implementation, tests must cover gate default-off behavior, manual-only behavior, no autoplay, no runtime-triggered playback, no WebSocket/endpoint/schema/provider change, only allowlisted accepted assets, rejected/problem asset suppression, no raw path exposure, no fetch when disabled, and single-asset playback control.

测试还必须覆盖 no OPC/TTS/inference call、no audio binary in Git、no route mutation、no public runtime contract claim、no `debug_snapshot` mutation、no `SessionRecord` / `session.payload` exposure 与 no `ClientMessage` / `ServerMessage` change。

Tests must also cover no OPC/TTS/inference call, no audio binary in Git, no route mutation, no public runtime contract claim, no `debug_snapshot` mutation, no `SessionRecord` / `session.payload` exposure, and no `ClientMessage` / `ServerMessage` change.

## 27. 验证要求 / Validation Requirements

10A landing 必须通过 `npm run docs:check-bilingual`、`Docs/DOC_MANIFEST.json` parse、`git diff --check`、`git diff --cached --check`、`npm run after:verify`、forbidden surface guard、redline term review 与 audio/model/binary guard。

10A landing must pass `npm run docs:check-bilingual`, `Docs/DOC_MANIFEST.json` parse, `git diff --check`, `git diff --cached --check`, `npm run after:verify`, forbidden surface guard, redline term review, and audio/model/binary guard.

因为 10A 是 docs-only，build 与 unit tests 可由 `npm run after:verify` 覆盖；若仓库约定要求额外显式运行，则 future worker 必须照做并记录结果。

Because 10A is docs-only, build and unit tests may be covered by `npm run after:verify`; if repo convention requires additional explicit commands, future workers must run them and record the results.

## 28. Redlines / Redlines

10A 不修改 `src/**`、`tests/**`、`public/**`、endpoint、route、WebSocket schema/message、`ClientMessage`、`ServerMessage`、`SessionRecord`、`session.payload`、`DuplexOrchestrator`、provider interface、`CosyVoiceTtsProvider`、artifact/audio route、Unity-facing code、OPC scripts、package files 或 frozen exception ledger。

10A changes no `src/**`, `tests/**`, `public/**`, endpoints, routes, WebSocket schema/messages, `ClientMessage`, `ServerMessage`, `SessionRecord`, `session.payload`, `DuplexOrchestrator`, provider interface, `CosyVoiceTtsProvider`, artifact/audio route, Unity-facing code, OPC scripts, package files, or frozen exception ledger.

10A 不播放 audio，不生成 audio，不读取 audio binary，不访问 `/data/joi-voice-lab/**`，不调用 OPC / CosyVoice / TTS / inference，不发 roadshow signal，不重启 HIMO 8891，不触 Walla WEM，不直接编辑 Google Drive mirror。

10A plays no audio, generates no audio, reads no audio binary, accesses no `/data/joi-voice-lab/**`, calls no OPC / CosyVoice / TTS / inference path, sends no roadshow signal, restarts no HIMO 8891 process, touches no Walla WEM report, and directly edits no Google Drive mirror.

10A 不授权 runtime playback implementation、client-visible event implementation、public UI implementation、Unity playback、mixer/AEC/barge-in implementation、artifact route change、raw transcript/audio/path/message payload exposure 或 production behavior。

10A authorizes no runtime playback implementation, client-visible event implementation, public UI implementation, Unity playback, mixer/AEC/barge-in implementation, artifact route change, raw transcript/audio/path/message payload exposure, or production behavior.

## 29. Acceptance Criteria / Acceptance Criteria

本 DEC 的 acceptance criteria 是：Doc118 存在且双语通过；DECISION_LOG 追加 DEC-105；manifest、CHANGELOG、WORKING_ON 同步；git diff 只包含允许文档文件；验证命令通过；最终 commit 推送到 `origin/main`。

The acceptance criteria for this DEC are: Doc118 exists and passes bilingual checks; DECISION_LOG includes DEC-105; manifest, CHANGELOG, and WORKING_ON are synchronized; git diff contains only allowed document files; validation commands pass; and the final commit is pushed to `origin/main`.

产品 acceptance criteria 是：10A 清楚回答立即播放不允许、dev-only/manual playback 可以作为未来最小边界、runtime-triggered playback 与 client-visible events defer、OPC/TTS/inference rejected、Unity defer、gates 与 failure behavior 明确。

The product acceptance criteria are: 10A clearly answers that immediate playback is not allowed, dev-only/manual playback is the smallest future boundary, runtime-triggered playback and client-visible events are deferred, OPC/TTS/inference is rejected, Unity is deferred, and gates plus failure behavior are explicit.

## 30. Follow-up WPs / Follow-up WPs

推荐下一 WP 是 `WP-VOICE-DUPLEX-10B-MICRO-RESPONSE-DEV-ONLY-MANUAL-PLAYBACK-ROUTE-FIT-PLAN`。该 WP 应先审查现有 artifact route 是否能承载一个 allowlisted review asset，而不新增 endpoint、不改 WebSocket/schema、不暴露 raw path、不碰 runtime；若不能，必须 HARD STOP 输出 gap。

The recommended next WP is `WP-VOICE-DUPLEX-10B-MICRO-RESPONSE-DEV-ONLY-MANUAL-PLAYBACK-ROUTE-FIT-PLAN`. That WP should first audit whether the existing artifact route can carry one allowlisted review asset without adding endpoints, changing WebSocket/schema, exposing raw paths, or touching runtime; if not, it must hard stop and report the gap.

只有 route-fit 与 UI authorization 都成立后，才可进入 `WP-VOICE-DUPLEX-10C-MICRO-RESPONSE-DEV-ONLY-MANUAL-PLAYBACK-IMPLEMENT` 或等价实现 WP。

Only after route fit and UI authorization are both established may the work enter `WP-VOICE-DUPLEX-10C-MICRO-RESPONSE-DEV-ONLY-MANUAL-PLAYBACK-IMPLEMENT` or an equivalent implementation WP.

## 31. 参考 / References

本 DEC 参考 `Docs/81_JOI_Voice_A4_Duplex_TTS_Wiring_Plan_zh.md`、`Docs/82_JOI_Voice_Streaming_Audio_Contract_DEC_zh.md`、`Docs/85_JOI_Voice_Synthetic_Micro_Response_Asset_Generation_Plan_zh.md`、`Docs/86_JOI_Voice_Micro_Response_Asset_Registry_DEC_zh.md`、`Docs/88_JOI_Voice_Micro_Response_Provider_DEC_zh.md`、`Docs/89_JOI_Voice_Micro_Response_Mixer_Ducking_DEC_zh.md`、`Docs/90_JOI_Voice_AEC_No_Self_Trigger_DEC_zh.md`、`Docs/91_JOI_Voice_Micro_Response_Runtime_Scheduling_DEC_zh.md` 与 `Docs/93_JOI_Voice_Micro_Response_Runtime_Trace_Metrics_DEC_zh.md`。

This DEC references `Docs/81_JOI_Voice_A4_Duplex_TTS_Wiring_Plan_zh.md`, `Docs/82_JOI_Voice_Streaming_Audio_Contract_DEC_zh.md`, `Docs/85_JOI_Voice_Synthetic_Micro_Response_Asset_Generation_Plan_zh.md`, `Docs/86_JOI_Voice_Micro_Response_Asset_Registry_DEC_zh.md`, `Docs/88_JOI_Voice_Micro_Response_Provider_DEC_zh.md`, `Docs/89_JOI_Voice_Micro_Response_Mixer_Ducking_DEC_zh.md`, `Docs/90_JOI_Voice_AEC_No_Self_Trigger_DEC_zh.md`, `Docs/91_JOI_Voice_Micro_Response_Runtime_Scheduling_DEC_zh.md`, and `Docs/93_JOI_Voice_Micro_Response_Runtime_Trace_Metrics_DEC_zh.md`.

本 DEC 也参考 09R-R2 到 09Y 的 micro-response dry-run sink、Debug Snapshot diagnostics 与 Debug Console observer chain，以及 Main Voice `mainVoiceAudioLifecycle` / `mainVoiceAudioArtifactWrapper` / `/audio/tts-audio/` route 的只读证据。

This DEC also references the 09R-R2 through 09Y micro-response dry-run sink, Debug Snapshot diagnostics, and Debug Console observer chain, plus read-only evidence from Main Voice `mainVoiceAudioLifecycle`, `mainVoiceAudioArtifactWrapper`, and the `/audio/tts-audio/` route.

## 32. 结论 / Conclusion

10A 的结论是：立即播放不允许；runtime-triggered playback、client-visible event、Unity playback、OPC/TTS generation 都不允许；未来最小可听评审边界是 Option B 的 dev-only/manual/asset-only playback，但必须先由 10B 做 route-fit/gap plan，并由后续 WP 单独授权 public/UI 实现。

The conclusion of 10A is: immediate playback is not allowed; runtime-triggered playback, client-visible events, Unity playback, and OPC/TTS generation are not allowed; the smallest future audible-review boundary is Option B dev-only/manual/asset-only playback, but 10B must first perform route-fit/gap planning and a later WP must separately authorize any public/UI implementation.
