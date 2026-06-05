# Doc 113 — JOI Voice Micro-response Debug Console Trace Observer DEC / JOI Voice Micro-response Debug Console Trace Observer DEC

| 字段 / Field | 值 / Value |
| --- | --- |
| WP | `WP-VOICE-DUPLEX-09S-MICRO-RESPONSE-DEBUG-CONSOLE-TRACE-OBSERVER-DEC` |
| DEC | `DEC-102` |
| 状态 / Status | Accepted · DEC-only · Docs-only · No implementation |
| 日期 / Date | 2026-06-05（UTC+8） |
| 执行端 / Execution side | Win11 Codex -> HIMO-KL-JOI |
| Repo | `/home/agent/Joi_Prototype` |
| Baseline | `21ae0ab` |
| 分类 / Classification | runtime/client contract sensitive · debug/diagnostics observation governance · no `src/**` / `public/**` / `tests/**` diff |

## 1. 背景 / Background

09R-R2 已在 `DuplexOrchestrator` 内实现默认关闭、dry-run-only、internal sink-only 的 micro-response runtime live hook。该 hook 只在 happy-path `turn_finished` 后、并且四个 gate 全部为 literal `"true"` 时，构建 redaction-safe runtime summary，并写入每 session 的 09P in-memory result sink。

09R-R2 implemented the default-off, dry-run-only, internal sink-only micro-response runtime live hook inside `DuplexOrchestrator`. The hook only builds a redaction-safe runtime summary and writes it into the per-session 09P in-memory result sink after happy-path `turn_finished`, and only when all four gates are literal `"true"`.

09R-R2 明确没有把 sink 暴露给 `debug_snapshot`、client/server message、WebSocket schema、endpoint、Debug Console UI、session payload、provider、playback、audio route 或 OPC。09S 的问题因此不是实现 observer，而是决定未来 Debug Console 能否观察这些 internal dry-run traces，以及必须通过什么安全边界观察。

09R-R2 explicitly did not expose the sink to `debug_snapshot`, client/server messages, WebSocket schema, endpoints, Debug Console UI, session payload, providers, playback, audio routes, or OPC. Therefore 09S is not an observer implementation; it decides whether a future Debug Console path may observe these internal dry-run traces and which safety boundary is required.

## 2. 当前运行时状态 / Current Runtime State

当前 09P sink 是 explicit-instance、in-memory-only、bounded、non-client-visible、non-session-payload 的 dry-run result sink。它可以保存 allowlisted status、final action、gate state、candidate metadata、metrics/evidence summary、validation counts 与 false side-effect sentinels，但不得保存 raw transcript、audio、path、client/server/debug/session/provider raw payload。

The current 09P sink is an explicit-instance, in-memory-only, bounded, non-client-visible, non-session-payload dry-run result sink. It may store allowlisted status, final action, gate state, candidate metadata, metrics/evidence summary, validation counts, and false side-effect sentinels, but it must not store raw transcript, audio, paths, or raw client/server/debug/session/provider payloads.

当前 09Q live-hook coordinator 只在 explicit sink 与所有 required gates 已满足时调用 09M-N auto opportunity path，并把 sanitized result 写入 09P sink。它的 result 明确保持 `debug_snapshot_attached=false`、`client_event_emitted=false`、`playback_started=false` 与 `runtime_effect=false`。

The current 09Q live-hook coordinator calls the 09M-N auto opportunity path only when an explicit sink and all required gates are present, then writes only a sanitized result into the 09P sink. Its result explicitly keeps `debug_snapshot_attached=false`, `client_event_emitted=false`, `playback_started=false`, and `runtime_effect=false`.

当前 `debug_snapshot` request path 仍是 read-only pull。`src/websocket/server.ts` 在收到 `debug_snapshot` 时只调用 `orch.getSnapshot(safe.sessionId)`，不会读取 09P sink，不会调用 scheduler/provider/mixer/no-self-trigger，也不会创建或写入 micro-response dry-run result。

The current `debug_snapshot` request path remains a read-only pull. When `src/websocket/server.ts` receives `debug_snapshot`, it only calls `orch.getSnapshot(safe.sessionId)`; it does not read the 09P sink, call scheduler/provider/mixer/no-self-trigger, or create/write a micro-response dry-run result.

## 3. 既有 debug / diagnostics surface / Existing Debug / Diagnostics Surface

| Surface / Surface | 只读发现 / Readonly finding |
| --- | --- |
| `debug_snapshot.payload.diagnostics` | 已存在 `DebugSnapshotDiagnostics` envelope，namespace 必须安全命名，payload 必须 JSON-safe，并通过 forbidden key/value sanitizer。<br>An existing `DebugSnapshotDiagnostics` envelope is present; namespaces must be safely named, payloads must be JSON-safe, and forbidden key/value sanitizers apply. |
| `DuplexOrchestrator.getSnapshot(...)` | 已支持可选 `diagnostics` 参数并通过 `createDebugSnapshotPayload(...)` sanitize；当前 WebSocket handler 不传 diagnostics。<br>It already accepts optional `diagnostics` and sanitizes them through `createDebugSnapshotPayload(...)`; the current WebSocket handler passes no diagnostics. |
| 09C precomputed wiring / 09C precomputed wiring | `microResponseSnapshotSummaryPrecomputedWiring` 可把 already-precomputed / validated `runtime_export` summary 附加到 `diagnostics.micro_response`，gate 为 `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY`。<br>`microResponseSnapshotSummaryPrecomputedWiring` can attach an already-precomputed / validated `runtime_export` summary to `diagnostics.micro_response`, with `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY` as the gate. |
| Runtime summary adapter / Runtime summary adapter | `microResponseRuntimeSnapshotSummaryAdapter` 只接受 `source="runtime_export"`、`dry_run_only=true`、`no_audio_playback=true`、`observer_safe=true`，并拒绝 raw trace、raw text、audio、reference、local path 与 playback implication。<br>`microResponseRuntimeSnapshotSummaryAdapter` accepts only `source="runtime_export"`, `dry_run_only=true`, `no_audio_playback=true`, and `observer_safe=true`, and rejects raw traces, raw text, audio, references, local paths, and playback implications. |
| Debug Console extension slot / Debug Console extension slot | `public/debug-console-extension-slot.js` 是 inert mount surface；它验证 payload、拒绝 audio/raw transcript/side-effect wording，并且不发 network/WebSocket。<br>`public/debug-console-extension-slot.js` is an inert mount surface; it validates payloads, rejects audio/raw transcript/side-effect wording, and sends no network/WebSocket traffic. |
| Debug Console trace observer / Debug Console trace observer | 现有 `public/debug-console-micro-response-trace-observer.js` 是 read-only UI consumer，读取预置安全 summary 或空状态；它不是 live 09P sink source。<br>The existing `public/debug-console-micro-response-trace-observer.js` is a read-only UI consumer that reads a preloaded safe summary or an empty state; it is not a live 09P sink source. |
| Session payload / Session payload | 当前 safe diagnostics envelope 与 09P sink 都不写入 `SessionRecord` / `session.payload`。<br>The current safe diagnostics envelope and 09P sink both stay out of `SessionRecord` / `session.payload`. |

## 4. 问题 / Problem

09R-R2 之后，runtime 已经可以在严格 gate 下产生 internal dry-run traces，但 Debug Console 还没有被授权读取这些 traces。若未来直接把 09P records 推给 client、塞进 session payload、创建 endpoint、扩 WebSocket message，或让 `debug_snapshot` 请求触发 scheduler，就会越过 09P/09Q/09R 建立的 internal-only 边界。

After 09R-R2, runtime can produce internal dry-run traces under strict gates, but Debug Console is not yet authorized to read those traces. If a future change pushes 09P records to the client, inserts them into session payload, creates an endpoint, expands WebSocket messages, or lets `debug_snapshot` trigger the scheduler, it would cross the internal-only boundary established by 09P/09Q/09R.

本 DEC 必须区分 internal 09P sink、安全 observer summary、debug snapshot payload 与 client-visible UI。它还必须决定 observation 是否允许、是否默认缺席、使用哪个 gate、可暴露哪些字段、必须拒绝哪些字段，以及 future implementation 的 mandatory tests。

This DEC must distinguish the internal 09P sink, a safe observer summary, the debug snapshot payload, and client-visible UI. It must also decide whether observation is allowed, whether it remains absent by default, which gate is required, which fields may be exposed, which fields must be rejected, and which tests are mandatory for future implementation.

## 5. 术语边界 / Boundary Terms

| 术语 / Term | 边界 / Boundary |
| --- | --- |
| internal 09P sink | 运行时内部、per-session、in-memory-only 的 dry-run result store；不是 client contract，不是 debug payload，不是 session payload。<br>A runtime-internal, per-session, in-memory-only dry-run result store; it is not a client contract, debug payload, or session payload. |
| safe observer summary | 从 09P sink 或 runtime export 派生的聚合、redacted、summary-only payload；只包含 counters/status/breakdowns/sentinels，不包含 raw records。<br>An aggregate, redacted, summary-only payload derived from the 09P sink or runtime export; it contains only counters/status/breakdowns/sentinels, not raw records. |
| debug snapshot payload | `debug_snapshot.payload` 的 dev/debug-only response envelope；可以包含 `session` 与 sanitized `diagnostics` sibling，但 request shape 不变。<br>The dev/debug-only response envelope of `debug_snapshot.payload`; it may contain `session` plus sanitized sibling `diagnostics`, while the request shape remains unchanged. |
| client-visible UI | Debug Console render surface；只有单独授权的 UI WP 才能消费 safe observer summary，且必须保持 read-only/no-playback wording。<br>The Debug Console render surface; only a separately authorized UI WP may consume a safe observer summary, and it must preserve read-only/no-playback wording. |

## 6. 选项 / Options

Option A — No Debug Console observation yet。该路径继续让 internal sink 不可观察，安全性最高，但 Owner 无法从 Debug Console 手动核对 live-hook dry-run 行为。

Option A — No Debug Console observation yet. This keeps the internal sink unobservable and is the safest path, but Owner cannot manually verify live-hook dry-run behavior from Debug Console.

Option B — Read-only diagnostics extension source, no UI change。该路径允许未来新增 server/internal read-only diagnostics source，只把 sanitized summary/count/status 字段作为 `diagnostics.micro_response` 或等价安全 namespace 附加到现有 debug snapshot envelope；不改 request shape，不改 WebSocket schema，不改 `ClientMessage` / `ServerMessage`，不触发 scheduling，不写 session payload。

Option B — Read-only diagnostics extension source, no UI change. This permits a future server/internal read-only diagnostics source that attaches only sanitized summary/count/status fields to the existing debug snapshot envelope as `diagnostics.micro_response` or an equivalent safe namespace; it changes no request shape, WebSocket schema, `ClientMessage` / `ServerMessage`, triggers no scheduling, and writes no session payload.

Option C — Debug Console UI observer using existing extension slot。该路径允许未来 UI 消费 safe summary，但需要单独 public/UI authorization 与 tests；本 DEC 不授权 UI wiring。

Option C — Debug Console UI observer using existing extension slot. This allows a future UI to consume the safe summary, but it requires separate public/UI authorization and tests; this DEC does not authorize UI wiring.

Option D — Client-visible trace stream / endpoint。该路径新增 client-visible contract 或 endpoint，暴露面过大，并违反当前 internal-only micro-response line。

Option D — Client-visible trace stream / endpoint. This adds a client-visible contract or endpoint, is too broad, and violates the current internal-only micro-response line.

## 7. 决策 / Decision

选择 Option B：允许未来建立 read-only diagnostics extension source，但只作为 server/internal summary source，且本 WP 不实现。现有 repo 已有 `debug_snapshot.payload.diagnostics` envelope、`diagnostics.micro_response` adapter、precomputed summary wiring 与 redaction validators，因此没有必要新增 endpoint、WebSocket message、session payload field 或 public UI change。

The selected option is Option B: allow a future read-only diagnostics extension source, but only as a server/internal summary source, and this WP implements nothing. The repo already has the `debug_snapshot.payload.diagnostics` envelope, `diagnostics.micro_response` adapter, precomputed summary wiring, and redaction validators, so no new endpoint, WebSocket message, session payload field, or public UI change is needed.

选择 Option B 的原因是它最小化 contract impact，同时给 Owner 提供未来手动观察 09R-R2 live-hook dry-run traces 的安全路径。Option A 过于保守，会让 09P sink 长期无法被验证；Option C 涉及 public UI，必须延后；Option D 直接拒绝。

Option B is selected because it minimizes contract impact while giving Owner a safe future path for manually observing 09R-R2 live-hook dry-run traces. Option A is too conservative and leaves the 09P sink difficult to verify; Option C involves public UI and must be deferred; Option D is rejected outright.

## 8. 允许的未来实现边界 / Allowed Future Implementation Boundary

未来实现可以新增一个 server/internal read-only source，用于读取 already-existing 09P sink summary，并转换成 redaction-safe observer summary。该 source 只能读取 sink summary 或 validated runtime export summary，不能读取 raw record list，不能读取 audio/path/raw text，不能调用 scheduler/provider/mixer/no-self-trigger，也不能改变 runtime state。

A future implementation may add a server/internal read-only source that reads an already-existing 09P sink summary and converts it into a redaction-safe observer summary. That source may only read the sink summary or a validated runtime export summary; it must not read raw record lists, audio/path/raw text, call scheduler/provider/mixer/no-self-trigger, or change runtime state.

未来实现可以在 `debug_snapshot` response 生成期间附加已经存在、已经验证、已经 redacted 的 summary。但 `debug_snapshot` 只能做 read-only pull：它不能为了填充 observer 而创建 opportunity、运行 dry-run decision、写 sink、写 metrics、触发 playback、发 client event 或访问 OPC。

A future implementation may attach an already-existing, already-validated, already-redacted summary while producing a `debug_snapshot` response. However, `debug_snapshot` may only remain a read-only pull: it must not create an opportunity, run a dry-run decision, write the sink, write metrics, trigger playback, emit a client event, or access OPC just to populate the observer.

未来如果需要修改 `src/orchestrator/duplexOrchestrator.ts`、WebSocket handler、`ServerMessage` / `ClientMessage`、endpoint、provider interface 或 `public/**`，implementation WP 必须 HARD STOP 并请求新的 Owner 授权或新的 contract DEC。本 DEC 不预授权这些修改。

If a future implementation needs to modify `src/orchestrator/duplexOrchestrator.ts`, the WebSocket handler, `ServerMessage` / `ClientMessage`, endpoints, provider interfaces, or `public/**`, the implementation WP must HARD STOP and request new Owner authorization or a new contract DEC. This DEC does not pre-authorize those changes.

## 9. 禁止的未来实现边界 / Forbidden Future Implementation Boundary

禁止把 09P raw records、sink instance、record list、raw error message、exception stack、raw scheduler input、raw opportunity context、raw provider payload、raw transcript、raw audio、local file path 或 OPC path 暴露给 client-visible UI 或 `debug_snapshot` payload。

Future implementation must not expose 09P raw records, sink instances, record lists, raw error messages, exception stacks, raw scheduler input, raw opportunity context, raw provider payload, raw transcript, raw audio, local file paths, or OPC paths to client-visible UI or the `debug_snapshot` payload.

禁止新增 endpoint、WebSocket message type、client-visible trace stream、audio route、playback signal、Unity contract、provider interface change、CosyVoice route change、artifact route change、Debug Console UI wiring 或 `session.payload` / `SessionRecord` extension，除非后续独立 DEC 明确授权。

Future implementation must not add endpoints, WebSocket message types, client-visible trace streams, audio routes, playback signals, Unity contracts, provider interface changes, CosyVoice route changes, artifact route changes, Debug Console UI wiring, or `session.payload` / `SessionRecord` extensions unless a later separate DEC explicitly authorizes them.

## 10. Required Gates / Required Gates

未来 source 必须 default absent。新的 source gate 推荐为 `JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED=true`，literal `"true"` only；如果复用 09C precomputed snapshot attachment helper，则现有 `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY=true` 也必须继续作为 attachment gate，而不能被新 gate 绕过。

The future source must be absent by default. The recommended new source gate is `JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED=true`, literal `"true"` only; if the future implementation reuses the 09C precomputed snapshot attachment helper, the existing `JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY=true` must remain the attachment gate and must not be bypassed by the new gate.

这些 gates 只授权 observation，不授权 scheduler execution、provider call、runtime mutation、metrics write、playback、client event、endpoint、WebSocket schema change、raw trace export、raw transcript export、raw audio export 或 public UI rendering。

These gates authorize observation only. They do not authorize scheduler execution, provider calls, runtime mutation, metrics writes, playback, client events, endpoints, WebSocket schema changes, raw trace export, raw transcript export, raw audio export, or public UI rendering.

## 11. Observer Payload Allowlist / Observer Payload Allowlist

允许暴露的 observer payload 只能是 summary-level data：`summary_type`、`source="runtime_export"` 或等价 safe source label、`dry_run_only=true`、`observer_safe=true`、`no_audio_playback=true`、`non_session_payload=true`、`record_count`、`max_records`、`latest_status`、`status_breakdown`、`final_action_breakdown`、`validation_error_count`、redaction status、updated timestamp、以及 `runtime_effect=false`、`playback_started=false`、`client_event_emitted=false`、`debug_snapshot_attached=false` 等 side-effect sentinels。

The allowed observer payload is limited to summary-level data: `summary_type`, `source="runtime_export"` or an equivalent safe source label, `dry_run_only=true`, `observer_safe=true`, `no_audio_playback=true`, `non_session_payload=true`, `record_count`, `max_records`, `latest_status`, `status_breakdown`, `final_action_breakdown`, `validation_error_count`, redaction status, updated timestamp, and side-effect sentinels such as `runtime_effect=false`, `playback_started=false`, `client_event_emitted=false`, and `debug_snapshot_attached=false`.

若 future implementation 需要展示 latest item，只能展示 redacted latest status / final action / reason category / validation counts，不得展示 raw ids、session correlation details、turn raw content、candidate local file path、asset binary path 或 raw evidence trace。

If a future implementation needs to show a latest item, it may show only redacted latest status / final action / reason category / validation counts. It must not show raw IDs, session correlation details, raw turn content, candidate local file paths, asset binary paths, or raw evidence traces.

## 12. Observer Payload Denylist / Observer Payload Denylist

禁止字段包括 raw transcript、raw user text、assistant text、long private text、raw trace dump、record list、sink instance、scheduler input、opportunity raw context、provider raw request/response、audio bytes、audio base64、local audio path、OPC path、`/data/joi-voice-lab/**`、`prompt_wav`、reference audio、source wav、playback URL、played audio URL、client/server message payload、session payload、debug snapshot raw object、credentials、API keys、exception stack 与 raw logs。

Forbidden fields include raw transcript, raw user text, assistant text, long private text, raw trace dumps, record lists, sink instances, scheduler input, opportunity raw context, provider raw request/response, audio bytes, audio base64, local audio paths, OPC paths, `/data/joi-voice-lab/**`, `prompt_wav`, reference audio, source wav, playback URLs, played audio URLs, client/server message payloads, session payloads, raw debug snapshot objects, credentials, API keys, exception stacks, and raw logs.

禁止 wording 包括任何暗示 audio 已播放、用户已听见、response 已发送到 client、runtime 已触发 micro-response、或 dry-run allow 等同于 playback start 的表述。

Forbidden wording includes any wording implying that audio was played, the user heard it, a response was sent to the client, runtime triggered a micro-response, or dry-run allow equals playback start.

## 13. Debug Snapshot Non-trigger Rule / Debug Snapshot Non-trigger Rule

`debug_snapshot` 可以在 future Option B implementation 中读取 already-existing safe summary，并把它作为 sanitized diagnostics sibling 附加到 response；但它不能成为 scheduling trigger。实现上必须通过 tests 证明 snapshot request 不调用 09M-N、09K-L、08M scheduler、provider、mixer、no-self-trigger、metrics write 或 sink record write。

In a future Option B implementation, `debug_snapshot` may read an already-existing safe summary and attach it as a sanitized diagnostics sibling in the response; however, it must not become a scheduling trigger. Tests must prove that a snapshot request does not call 09M-N, 09K-L, the 08M scheduler, provider, mixer, no-self-trigger, metrics write, or sink record write.

absence 是正常状态。没有 09P sink、gate 未开、sink disabled、summary validation failed、或 sanitizer rejected 时，response 必须保持 diagnostics absent 或安全空状态，不得抛错打断 snapshot，也不得为了填补 UI 现算 decision。

Absence is normal. If there is no 09P sink, the gate is off, the sink is disabled, summary validation fails, or the sanitizer rejects the payload, the response must keep diagnostics absent or return a safe empty state; it must not throw in a way that breaks the snapshot, and it must not compute a decision just to populate UI.

## 14. Session / Client / WebSocket Isolation / Session / Client / WebSocket Isolation

Observer summary 不得写进 `SessionRecord`、`session.payload`、turn payload、event payload、persistent transcript、recorder snapshot、memory telemetry 或 any runtime state holder。它只能作为 debug-only response-time diagnostics sibling 存在，且必须可被安全地省略。

Observer summary must not be written into `SessionRecord`, `session.payload`, turn payloads, event payloads, persistent transcripts, recorder snapshots, memory telemetry, or any runtime state holder. It may exist only as a debug-only response-time diagnostics sibling and must be safely omittable.

Future implementation 不得改变 `ClientMessage` / `ServerMessage` discriminants，不得改变 `debug_snapshot` request payload shape，不得新增 WebSocket push，不得新增 endpoint/route，不得改变 audio artifact route。若测试或类型要求这些修改，必须 HARD STOP。

Future implementation must not change `ClientMessage` / `ServerMessage` discriminants, must not change the `debug_snapshot` request payload shape, must not add WebSocket push, must not add endpoints/routes, and must not change the audio artifact route. If tests or types require these changes, the WP must HARD STOP.

## 15. Public/UI Deferral Rule / Public/UI Deferral Rule

本 DEC 不授权修改 `public/**`，也不授权把 live 09P data 接入 Debug Console UI。现有 Debug Console extension slot 和 trace observer 可作为 future UI consumer 的先例，但任何 UI wiring 都必须进入独立 Owner kickoff，并重新证明 no playback、no endpoint、no WebSocket schema change、no raw payload rendering。

This DEC does not authorize modifying `public/**`, and it does not authorize wiring live 09P data into Debug Console UI. The existing Debug Console extension slot and trace observer may serve as precedent for a future UI consumer, but any UI wiring requires a separate Owner kickoff and must re-prove no playback, no endpoint, no WebSocket schema change, and no raw payload rendering.

## 16. Privacy / Redaction / Failure Behavior / Privacy / Redaction / Failure Behavior

Future observer source 必须沿用 deny-by-default validation：先把 source 转成 allowlisted summary，再运行 diagnostics sanitizer，再运行 micro-response adapter validator。任一阶段失败时都应返回 absent/rejected summary，并记录 test-visible reason；不得把失败对象、异常栈或原始输入塞进 diagnostics。

The future observer source must use deny-by-default validation: first convert the source into an allowlisted summary, then run the diagnostics sanitizer, then run the micro-response adapter validator. If any phase fails, it should return an absent/rejected summary with a test-visible reason; it must not place the failing object, exception stack, or raw input into diagnostics.

Future observer source 必须把 side-effect sentinels 固定为 false，并把 side-effect counters 固定为 zero。若任何 source 声称 `runtime_effect=true`、`playback_started=true`、`client_event_emitted=true` 或相关 counter 非零，payload 必须被拒绝。

The future observer source must keep side-effect sentinels fixed at false and side-effect counters fixed at zero. If any source claims `runtime_effect=true`, `playback_started=true`, `client_event_emitted=true`, or any related counter is non-zero, the payload must be rejected.

## 17. Test Requirements / Test Requirements

Future implementation 至少必须覆盖：default gates off -> diagnostics absent；all gates on -> only safe summary attached；missing sink -> absent no-op；invalid sink summary -> rejected no raw leak；`debug_snapshot` 不调用 scheduler/provider/mixer/no-self-trigger；snapshot request 不写 sink；no `SessionRecord` mutation；no `ClientMessage` / `ServerMessage` discriminant change；no endpoint/route change；no `public/**` change unless separately authorized；no audio/model/binary/OPC path exposure；Walla WEM untouched。

Future implementation must at minimum cover: default gates off -> diagnostics absent; all gates on -> only safe summary attached; missing sink -> absent no-op; invalid sink summary -> rejected with no raw leak; `debug_snapshot` does not call scheduler/provider/mixer/no-self-trigger; snapshot request does not write the sink; no `SessionRecord` mutation; no `ClientMessage` / `ServerMessage` discriminant change; no endpoint/route change; no `public/**` change unless separately authorized; no audio/model/binary/OPC path exposure; Walla WEM untouched.

Future validation 必须运行 targeted tests、full unit tests、`npm run build`、`npm run after:verify`、`npm run docs:check-bilingual`（若新增文档）、`git diff --check`、staged binary/audio guard、forbidden path guard 与 redline term scan。任何 legitimate redline wording hit 必须人工解释。

Future validation must run targeted tests, full unit tests, `npm run build`, `npm run after:verify`, `npm run docs:check-bilingual` if docs are added, `git diff --check`, staged binary/audio guard, forbidden path guard, and redline term scan. Any legitimate redline wording hit must be manually explained.

## 18. 红线 / Redlines

本 WP 不新增 endpoint，不改 WebSocket schema，不改 `ClientMessage` / `ServerMessage`，不改 provider interface，不改 `CosyVoiceTtsProvider`，不改 `DuplexOrchestrator`，不改 `public/**`，不接 Unity，不实现 Debug Console UI，不实现 audio playback，不访问 OPC，不访问 `/data/joi-voice-lab/**`，不执行 inference，不生成或读取 audio binary。

This WP adds no endpoint, changes no WebSocket schema, changes no `ClientMessage` / `ServerMessage`, changes no provider interface, changes no `CosyVoiceTtsProvider`, changes no `DuplexOrchestrator`, changes no `public/**`, connects no Unity, implements no Debug Console UI, implements no audio playback, accesses no OPC, accesses no `/data/joi-voice-lab/**`, runs no inference, and generates or reads no audio binary.

本 WP 不把 09P sink data 暴露给 client，不写 session payload，不创建 client-visible trace stream，不触 Walla WEM，不直接编辑 Google Drive mirror，不发 roadshow signal，不重启 HIMO 8891。

This WP exposes no 09P sink data to the client, writes no session payload, creates no client-visible trace stream, touches no Walla WEM, directly edits no Google Drive mirror, sends no roadshow signal, and restarts no HIMO 8891.

## 19. 验收标准 / Acceptance Criteria

验收标准是新增 Doc 113、追加 `DEC-102`、更新 `Docs/DOC_MANIFEST.json` / `CHANGELOG.md` / `WORKING_ON.md`，并明确选择 Option B、required gate、allowlist、denylist、debug_snapshot non-trigger rule、session/client/WebSocket isolation、public/UI deferral、mandatory future tests 与 deferred work。

Acceptance requires adding Doc 113, appending `DEC-102`, updating `Docs/DOC_MANIFEST.json` / `CHANGELOG.md` / `WORKING_ON.md`, and clearly recording Option B, the required gate, allowlist, denylist, debug_snapshot non-trigger rule, session/client/WebSocket isolation, public/UI deferral, mandatory future tests, and deferred work.

验收还要求本 WP 保持 docs-only，不产生 `src/**`、`public/**`、`tests/**`、endpoint、WebSocket、provider、audio、OPC、Walla WEM 或 Google Drive mirror diff，并通过指定验证。

Acceptance also requires this WP to remain docs-only, produce no `src/**`, `public/**`, `tests/**`, endpoint, WebSocket, provider, audio, OPC, Walla WEM, or Google Drive mirror diff, and pass the required validation.

## 20. Validation Requirements for This WP / Validation Requirements for This WP

本 WP 是 DEC-only/docs-only。验收要求是新增本 DEC 文档、追加 `DEC-102`、更新 `Docs/DOC_MANIFEST.json` / `CHANGELOG.md` / `WORKING_ON.md`，并验证 bilingual checker、manifest JSON、diff whitespace、after:verify 与 forbidden surface guards。

This WP is DEC-only/docs-only. Acceptance requires adding this DEC document, appending `DEC-102`, updating `Docs/DOC_MANIFEST.json` / `CHANGELOG.md` / `WORKING_ON.md`, and validating the bilingual checker, manifest JSON, diff whitespace, after:verify, and forbidden surface guards.

本 WP 不运行 OPC、不访问 `/data/joi-voice-lab/**`、不执行 inference、不生成 audio、不读取 audio binary、不改 runtime/client code、不改 Debug Console UI、不改 frozen exception ledger、不触 Walla WEM、不直接编辑 Google Drive mirror。

This WP runs no OPC work, accesses no `/data/joi-voice-lab/**`, runs no inference, generates no audio, reads no audio binary, changes no runtime/client code, changes no Debug Console UI, changes no frozen exception ledger, touches no Walla WEM, and directly edits no Google Drive mirror.

## 21. Deferred Work / Deferred Work

Deferred work 包括：真正的 09P sink summary source implementation、是否需要新的 frozen-path authorization、是否把 source 接入 WebSocket `debug_snapshot` handler、是否复用 09C precomputed helper、是否让 existing Debug Console trace observer 消费 live diagnostics、以及是否需要更通用的 diagnostics source registry。

Deferred work includes the actual 09P sink summary source implementation, whether a new frozen-path authorization is needed, whether to connect the source to the WebSocket `debug_snapshot` handler, whether to reuse the 09C precomputed helper, whether the existing Debug Console trace observer should consume live diagnostics, and whether a more general diagnostics source registry is needed.

推荐下一 WP 是 `WP-VOICE-DUPLEX-09T-MICRO-RESPONSE-DEBUG-SNAPSHOT-SINK-SUMMARY-SOURCE-IMPLEMENT`，但只有在 Owner 明确 kickoff 且 preflight 证明 contract/frozen/public surface 边界可守住时才能进入。若实现发现必须改 `ClientMessage` / `ServerMessage`、endpoint、WebSocket schema、provider interface、`public/**` 或 unauthorized frozen path，必须 HARD STOP 并转入新的 DEC。

The recommended next WP is `WP-VOICE-DUPLEX-09T-MICRO-RESPONSE-DEBUG-SNAPSHOT-SINK-SUMMARY-SOURCE-IMPLEMENT`, but it may start only after explicit Owner kickoff and after preflight proves the contract/frozen/public surface boundaries can be preserved. If implementation discovers it must change `ClientMessage` / `ServerMessage`, endpoints, WebSocket schema, provider interfaces, `public/**`, or an unauthorized frozen path, it must HARD STOP and switch to a new DEC.

## 22. References / References

- `Docs/103_Runtime_Debug_Snapshot_Surface_DEC_zh.md` / `DEC-092`
- `Docs/104_JOI_Voice_Micro_Response_Runtime_Snapshot_Summary_Wiring_DEC_zh.md` / `DEC-093`
- `Docs/109_JOI_Voice_Micro_Response_Runtime_Auto_Opportunity_Wiring_DEC_zh.md` / `DEC-098`
- `Docs/110_JOI_Voice_Micro_Response_Runtime_Live_Hook_DEC_zh.md` / `DEC-099`
- `Docs/111_JOI_Voice_Micro_Response_Runtime_Live_Hook_Integration_DEC_zh.md` / `DEC-100`
- `Docs/112_JOI_Voice_Micro_Response_Runtime_Live_Hook_Frozen_Exception_Authorization_DEC_zh.md` / `DEC-101`
- `src/debug/debugSnapshot.ts`
- `src/voice/microResponseRuntimeDryRunResultSink.ts`
- `src/voice/microResponseRuntimeLiveHookCoordinator.ts`
- `src/voice/microResponseRuntimeSnapshotSummaryAdapter.ts`
- `src/voice/microResponseSnapshotSummaryPrecomputedWiring.ts`
- `public/debug-console-extension-slot.js`
- `public/debug-console-micro-response-trace-observer.js`
