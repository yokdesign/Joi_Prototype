# Doc 103 — Runtime Debug Snapshot Surface DEC / Runtime Debug Snapshot Surface DEC

| 字段 / Field | 值 / Value |
| --- | --- |
| WP | `WP-RUNTIME-DEBUG-SNAPSHOT-SURFACE-DEC` |
| DEC | `DEC-092` |
| 状态 / Status | Accepted · DEC-only · Docs-only · No implementation |
| 日期 / Date | 2026-06-04（UTC+8） |
| 执行端 / Execution side | Win11 Codex -> HIMO-KL-JOI |
| Repo | `/home/agent/Joi_Prototype` |
| Baseline | `ffa8c65` |
| 分类 / Classification | runtime/client contract sensitive · debug snapshot surface governance · no `src/**` / `public/**` / `tests/**` diff |

## 1. 背景 / Context

08Z / DEC-091 已确认：当前 HIMO Runtime 的 `debug_snapshot.payload` 是闭合结构 `{ session: SessionRecord }`，`SessionRecord` 没有 extension bag，Debug Console 当前直接渲染 raw snapshot JSON。因此 micro-response 的 `runtime_export` summary 不能在 zero-contract-change 条件下接入现有 snapshot。

08Z / DEC-091 confirmed that the current HIMO Runtime `debug_snapshot.payload` is the closed shape `{ session: SessionRecord }`, that `SessionRecord` has no extension bag, and that Debug Console directly renders raw snapshot JSON today. Therefore a micro-response `runtime_export` summary cannot enter the existing snapshot under a zero-contract-change claim.

本 WP 的目的，是决定 runtime debug snapshot 是否需要一个通用、安全、可治理的扩展面，让 micro-response、future diagnostics、trace metrics 与其他 redaction-safe debug summary 可以通过统一边界进入 snapshot。

The purpose of this WP is to decide whether runtime debug snapshot needs a generic, safe, governable extension surface so that micro-response, future diagnostics, trace metrics, and other redaction-safe debug summaries can enter the snapshot through one shared boundary.

## 2. 问题 / Problem

当前问题不是 micro-response 单点缺一个字段，而是 runtime debug snapshot 缺少一个明确的 dev/debug-only、redaction-safe、namespaced、additive extension surface。若每个功能自行修改 `SessionRecord` 或新增 WebSocket / endpoint，debug surface 会膨胀成多个不一致的 client/debug contract。

The current problem is not merely that micro-response lacks one field. Runtime debug snapshot lacks an explicit dev/debug-only, redaction-safe, namespaced, additive extension surface. If every feature modifies `SessionRecord` or adds its own WebSocket / endpoint, the debug surface will expand into multiple inconsistent client/debug contracts.

需要决定的问题包括：是否需要通用 extension surface；该 surface 是否必须 dev/debug-only；是否必须 redaction-safe；是否必须 namespaced；是否允许未来多类 debug summary 共存；是否需要修改 WebSocket / `ServerMessage` / `SessionRecord`；以及如果需要修改，应如何分阶段治理。

The decision must answer whether a generic extension surface is needed; whether it must be dev/debug-only; whether it must be redaction-safe; whether it must be namespaced; whether future debug summaries may coexist; whether WebSocket / `ServerMessage` / `SessionRecord` changes are required; and, if changes are required, how they should be governed in stages.

## 3. 当前结构发现 / Current Structure Findings

| 项目 / Item | 只读发现 / Readonly finding |
| --- | --- |
| `ClientMessage` 定义 / `ClientMessage` definition | `src/types.ts` 定义 `ClientMessage`，其中 `debug_snapshot` request 的 payload 是 `payload?: Record<string, never>`。<br>`src/types.ts` defines `ClientMessage`; the `debug_snapshot` request payload is `payload?: Record<string, never>`. |
| Request schema / Request schema | `src/websocket/protocol.ts` 的 `debugSnapshotSchema` 只接受 `payload: z.object({}).optional()`。<br>`src/websocket/protocol.ts` accepts only `payload: z.object({}).optional()` in `debugSnapshotSchema`. |
| `ServerMessage` 定义 / `ServerMessage` definition | `src/types.ts` 定义 `ServerMessage.debug_snapshot.payload` 为 `{ session: SessionRecord }`。<br>`src/types.ts` defines `ServerMessage.debug_snapshot.payload` as `{ session: SessionRecord }`. |
| `SessionRecord` 结构 / `SessionRecord` shape | `SessionRecord` 只包含 session core fields：turns、events、duplex/user/playback/safety state、session summary、avatar runtime snapshot 与 freeze decisions；没有 extension bag。<br>`SessionRecord` contains only core session fields: turns, events, duplex/user/playback/safety state, session summary, avatar runtime snapshot, and freeze decisions; it has no extension bag. |
| Runtime handler / Runtime handler | `src/websocket/server.ts` 收到 `debug_snapshot` 后调用 `orch.getSnapshot(...)` 并发送该 snapshot。<br>`src/websocket/server.ts` calls `orch.getSnapshot(...)` and sends the returned snapshot when it receives `debug_snapshot`. |
| Snapshot producer / Snapshot producer | `src/orchestrator/duplexOrchestrator.ts:getSnapshot(...)` 返回 `payload: { session: this.sessions.snapshot(sessionId) }`。<br>`src/orchestrator/duplexOrchestrator.ts:getSnapshot(...)` returns `payload: { session: this.sessions.snapshot(sessionId) }`. |
| Snapshot clone / Snapshot clone | `src/session/sessionManager.ts:snapshot(...)` 返回 `structuredClone(this.ensure(sessionId))`。<br>`src/session/sessionManager.ts:snapshot(...)` returns `structuredClone(this.ensure(sessionId))`. |
| Debug Console request / Debug Console request | `public/debug.html` 在 session started、turn finished / error 与 snapshot button 上发送 `{ type: "debug_snapshot", payload: {} }`。<br>`public/debug.html` sends `{ type: "debug_snapshot", payload: {} }` on session started, turn finished / error, and the snapshot button. |
| Debug Console rendering / Debug Console rendering | `public/debug.html` 通过 `snapshotMessage.payload.session` 派生 UI，并用 `JSON.stringify(snapshot, null, 2)` 渲染 raw debug JSON。<br>`public/debug.html` derives UI from `snapshotMessage.payload.session` and renders raw debug JSON through `JSON.stringify(snapshot, null, 2)`. |
| TUI observer / TUI observer | `src/tools/tui/ws.ts` 只在 opt-in pull mode 发送 `debug_snapshot`，并只抽取 known-safe scalar fields。<br>`src/tools/tui/ws.ts` sends `debug_snapshot` only in opt-in pull mode and extracts only known-safe scalar fields. |
| Tests / Tests | Tests guard the closed outgoing WS verb list, `snapshot.payload.session` assumptions, `debug_snapshot` request payload `{}`, and the `src/types.ts` discriminant set. Future implementation must update or extend these intentionally. |
| 现有 surface / Existing surface | 当前没有可复用的 `debug_extensions`、`dev_debug`、`diagnostics`、`debug_metadata` 或 unknown-field passthrough surface。<br>There is currently no reusable `debug_extensions`, `dev_debug`, `diagnostics`, `debug_metadata`, or unknown-field passthrough surface. |

## 4. 选项 / Options

Option A：保持封闭 snapshot，不新增 surface。该路径继续使用 08Y manual adapter only，最安全、零实现复杂度，但无法承载 runtime debug summaries，也会让后续 diagnostics 继续各自寻找临时出口。

Option A is to keep the snapshot closed and add no surface. This keeps using the 08Y manual adapter only. It is the safest and has zero implementation complexity, but it cannot carry runtime debug summaries and will force future diagnostics to keep finding temporary exits.

Option B：新增 namespaced debug extension bag。该路径在 `debug_snapshot.payload` 或 `SessionRecord` 附近增加明确命名的 dev/debug-only extension object，例如 `debug_extensions`、`dev_debug`、`diagnostics` 或 `debug_metadata`，每个子模块使用 `micro_response`、`voice`、`runtime_metrics` 等 namespace。

Option B is to add a namespaced debug extension bag. This path adds an explicit dev/debug-only extension object near `debug_snapshot.payload` or `SessionRecord`, such as `debug_extensions`, `dev_debug`, `diagnostics`, or `debug_metadata`, with child namespaces such as `micro_response`, `voice`, and `runtime_metrics`.

Option B 的优点是扩展能力强，适合多个 diagnostics 共存。缺点是如果放进 `SessionRecord` 会污染 core session model；如果放进 payload 也仍会触发 `ServerMessage.debug_snapshot.payload` 类型变更，需要后续 DEC / implementation WP 与 tests。

Option B has strong extensibility and supports multiple diagnostics. Its drawback is that placing it inside `SessionRecord` pollutes the core session model; placing it inside payload still changes `ServerMessage.debug_snapshot.payload` and requires a later DEC / implementation WP with tests.

Option C：新增 separate debug snapshot envelope。该路径不污染 `SessionRecord`，而是在 `debug_snapshot.payload` 中让 `session` 与 redaction-safe debug object 并列，例如 future sketch `{ session: SessionRecord, diagnostics?: DebugSnapshotDiagnostics }`。

Option C is to add a separate debug snapshot envelope. This path avoids polluting `SessionRecord`; instead, `debug_snapshot.payload` keeps `session` beside a redaction-safe debug object, for example the future sketch `{ session: SessionRecord, diagnostics?: DebugSnapshotDiagnostics }`.

Option C 的优点是治理边界更清晰：core session state 仍保持业务模型，debug diagnostics 作为 envelope metadata 存在。缺点是它仍是 contract-sensitive change，需要修改 `ServerMessage.debug_snapshot.payload` 类型、producer、consumers 与 tests。

Option C has the clearest governance boundary: core session state remains the business model, while debug diagnostics live as envelope metadata. Its drawback is that it is still a contract-sensitive change requiring updates to `ServerMessage.debug_snapshot.payload`, the producer, consumers, and tests.

Option D：新增 dev-only endpoint。该路径通过 endpoint 暴露 debug summaries，但会触发 endpoint governance、fetch path、routing 与 access-control 问题；当前 deferred。

Option D is to add a dev-only endpoint. This path exposes debug summaries through an endpoint, but it triggers endpoint governance, fetch path, routing, and access-control concerns; it is deferred now.

Option E：每个功能通过 WebSocket / `ServerMessage` push 自己的 debug message。该路径会让 schema 按 feature 膨胀，增加 client contract 风险；当前 rejected。

Option E is for each feature to push its own debug message through WebSocket / `ServerMessage`. This path causes schema growth per feature and increases client-contract risk; it is rejected now.

Option F：继续只使用 manual global injection。该路径保留 08Y 的 dev-only fallback，不解决 runtime snapshot surface 问题；当前保留为短期 fallback，不作为长期治理方向。

Option F is to continue using only manual global injection. This keeps the 08Y dev-only fallback but does not solve the runtime snapshot surface problem; it remains a short-term fallback, not the long-term governance direction.

## 5. 决策 / Decision

选择 Option C 作为 future implementation direction：新增 separate debug snapshot envelope，在未来允许 `session` 与 redaction-safe `diagnostics` / `debug_extensions` 并列，而不是把 debug summary 塞进 `SessionRecord`。

The decision is Option C as the future implementation direction: add a separate debug snapshot envelope so that `session` can sit beside redaction-safe `diagnostics` / `debug_extensions` in the future, rather than inserting debug summaries into `SessionRecord`.

本 DEC 不实现 Option C。它只选择治理方向，并要求后续 `WP-RUNTIME-DEBUG-SNAPSHOT-EXTENSION-SURFACE-IMPLEMENT` 或等价 WP 才能修改 types、producer、consumers、Debug Console 和 tests。

This DEC does not implement Option C. It only selects the governance direction and requires a later `WP-RUNTIME-DEBUG-SNAPSHOT-EXTENSION-SURFACE-IMPLEMENT` or equivalent WP before any types, producer, consumers, Debug Console, or tests are changed.

Option B 保留为次优 implementation fallback：如果后续 code audit 证明 envelope 无法稳定落地，可以选择 payload-level namespaced extension bag；但不应优先把 debug fields 放进 `SessionRecord`。

Option B remains the secondary implementation fallback. If later code audit proves the envelope cannot land cleanly, a payload-level namespaced extension bag may be chosen; however, debug fields should not be placed in `SessionRecord` first.

Option D deferred，Option E rejected，Option F 保留为短期 fallback。08Y manual adapter 仍是当前唯一允许的 micro-response `runtime_export` debug path，直到 future implementation WP 完成并验证。

Option D is deferred, Option E is rejected, and Option F remains a short-term fallback. The 08Y manual adapter remains the only currently allowed micro-response `runtime_export` debug path until a future implementation WP completes and validates the surface.

## 6. Surface Design Requirements / Surface Design Requirements

未来 debug snapshot surface 必须是 dev/debug-only、read-only、redaction-safe、namespaced、additive，并且默认不改变 runtime behavior。它不得把 diagnostics 变成 client command、scheduler input、provider call、playback signal 或 runtime decision。

The future debug snapshot surface must be dev/debug-only, read-only, redaction-safe, namespaced, additive, and must not change runtime behavior by default. It must not turn diagnostics into a client command, scheduler input, provider call, playback signal, or runtime decision.

所有 child payload 必须通过 redaction validator。禁止 raw transcript、raw user text、raw trace dump、raw audio、audio bytes、base64 audio、OPC local path、`/data/joi-voice-lab/**`、user private content、playback implication、provider raw request/response、credentials 与 raw logs。

Every child payload must pass a redaction validator. Raw transcript, raw user text, raw trace dump, raw audio, audio bytes, base64 audio, OPC local paths, `/data/joi-voice-lab/**`, user private content, playback implication, raw provider request/response, credentials, and raw logs are forbidden.

该 surface 不得新增 endpoint，除非另有独立 DEC；不得新增 WebSocket push，除非另有独立 DEC；不得读取 audio；不得访问 OPC；不得执行 inference；不得调用 provider；不得调用 scheduler；不得发 client event。

The surface must not add an endpoint unless a separate DEC approves it; must not add WebSocket push unless a separate DEC approves it; must not read audio; must not access OPC; must not run inference; must not call a provider; must not call the scheduler; and must not emit a client event.

## 7. Future Payload Sketch / Future Payload Sketch

以下结构只是 future sketch，不是当前实现。真实字段名、类型、validators、tests 与 Debug Console consumer 由后续 implementation WP 决定。

The following structure is only a future sketch, not current implementation. Real field names, types, validators, tests, and Debug Console consumers must be decided by a later implementation WP.

`DebugSnapshotPayload` 可以保持 `session` 为主字段，并新增并列的 redaction-safe diagnostics namespace。示例：`{ session: SessionRecord, diagnostics?: { micro_response?: RedactionSafeRuntimeSummary, voice?: unknown, runtime_metrics?: unknown } }`。

`DebugSnapshotPayload` may keep `session` as the primary field and add a sibling redaction-safe diagnostics namespace. Example: `{ session: SessionRecord, diagnostics?: { micro_response?: RedactionSafeRuntimeSummary, voice?: unknown, runtime_metrics?: unknown } }`.

另一种可接受命名是 `debug_extensions`，例如 `{ session: SessionRecord, debug_extensions?: { micro_response?: MicroResponseRuntimeTraceSummary } }`。命名必须由 implementation WP 结合 tests 决定，并不得接收 raw trace dump。

Another acceptable name is `debug_extensions`, for example `{ session: SessionRecord, debug_extensions?: { micro_response?: MicroResponseRuntimeTraceSummary } }`. The implementation WP must decide naming together with tests, and raw trace dumps must not be accepted.

## 8. 与 Micro-response 的关系 / Relationship With Micro-response

Micro-response 是第一个明确需要 runtime debug snapshot extension 的用例，但该 surface 不应只为 micro-response 私有设计。它应作为 runtime debug diagnostics 的统一安全出口。

Micro-response is the first clear use case requiring a runtime debug snapshot extension, but the surface should not be designed as a private micro-response-only path. It should be the shared safe exit for runtime debug diagnostics.

08W runtime summary exporter 可以作为未来 `micro_response` namespace 的数据来源，08S / 08Y Debug Console observer 可以作为 read-only consumer 的先例。但任何 live integration 仍需后续 implementation WP，并且必须继续保留 dry-run-only / no-playback wording。

The 08W runtime summary exporter may become the future data source for the `micro_response` namespace, and the 08S / 08Y Debug Console observer can serve as the precedent for read-only consumption. Any live integration still requires a later implementation WP and must preserve dry-run-only / no-playback wording.

## 9. Contract / Governance Impact / Contract / Governance Impact

如果未来改变 `ServerMessage.debug_snapshot.payload` 类型，即使只是 dev/debug-only，也属于 contract-sensitive change。它必须有 Owner kickoff、tests、documentation、redaction guard 与 explicit validation。

If the future changes `ServerMessage.debug_snapshot.payload`, it is a contract-sensitive change even if it is dev/debug-only. It must have Owner kickoff, tests, documentation, redaction guards, and explicit validation.

如果未来改 `SessionRecord`，影响范围更大，因为它会污染 core session model，并影响 recorder、tools、tests 与 Debug Console。DEC-092 因此优先选择 envelope，而不是 SessionRecord extension。

Changing `SessionRecord` in the future has a larger blast radius because it pollutes the core session model and affects recorder, tools, tests, and Debug Console. DEC-092 therefore prefers an envelope over a SessionRecord extension.

Future implementation 必须更新或扩展 tests：`tests/tools/tui/tui.test.ts` 的 WS whitelist 与 request payload assertions、`tests/ui/debugConsoleLayout.test.ts` 的 `snapshot.payload.session` derivation assumptions、`tests/roadshow/roadshowBoundary.test.ts` 的 discriminant sentinel，以及 tools 中读取 `payload.session` 的 snapshot callers。

Future implementation must update or extend tests: the WS whitelist and request payload assertions in `tests/tools/tui/tui.test.ts`, the `snapshot.payload.session` derivation assumptions in `tests/ui/debugConsoleLayout.test.ts`, the discriminant sentinel in `tests/roadshow/roadshowBoundary.test.ts`, and the snapshot callers in tools that read `payload.session`.

## 10. 红线 / Redlines

Debug snapshot surface 不是 playback；debug extension 不是 client command；debug summary 不是 runtime decision；dry-run allow 不是 audio start；diagnostics field 不是 raw log dump；redaction-safe summary 不是 raw trace dump。

Debug snapshot surface is not playback; debug extension is not a client command; debug summary is not a runtime decision; dry-run allow is not audio start; a diagnostics field is not a raw log dump; a redaction-safe summary is not a raw trace dump.

本 WP 不新增 endpoint，不改 WebSocket schema，不改 `src/**`，不改 `public/**`，不改 `tests/**`，不改 `ServerMessage`，不改 `ClientMessage`，不改 `SessionRecord`，不实现 surface，不实现 adapter，不实现 Debug Console live source，不实现 observer payload wiring。

This WP adds no endpoint; changes no WebSocket schema, `src/**`, `public/**`, `tests/**`, `ServerMessage`, `ClientMessage`, or `SessionRecord`; and implements no surface, adapter, Debug Console live source, or observer payload wiring.

本 WP 不播放音频、不读取 audio binary、不触 OPC、不执行 inference、不生成 audio、不访问 `/data/joi-voice-lab/**`、不改 `CosyVoiceTtsProvider`、不改 provider interface、不新增 npm dependency、不触 Walla WEM、不改 Google Drive mirror、不发 roadshow signal、不重启 HIMO 8891。

This WP plays no audio, reads no audio binary, touches no OPC, runs no inference, generates no audio, accesses no `/data/joi-voice-lab/**`, changes no `CosyVoiceTtsProvider`, changes no provider interface, adds no npm dependency, touches no Walla WEM, edits no Google Drive mirror, sends no roadshow signal, and restarts no HIMO 8891.

## 11. 验收标准 / Acceptance Criteria

验收标准是新增本 DEC 文档、追加 `DEC-092`、更新 `Docs/DOC_MANIFEST.json`、`CHANGELOG.md` 与 `WORKING_ON.md`，并记录当前 debug snapshot structure findings、selected option、staged implementation path 与 redlines。

The acceptance criteria are to add this DEC document, append `DEC-092`, update `Docs/DOC_MANIFEST.json`, `CHANGELOG.md`, and `WORKING_ON.md`, and record the current debug snapshot structure findings, selected option, staged implementation path, and redlines.

文档必须采用中文优先、英文紧跟的正文双语格式。`Docs/DOC_MANIFEST.json` 必须 parse pass，`npm run docs:check-bilingual` 必须 pass，且必须确认 no `src/**` / `public/**` / `tests/**` diff。

The document must use Chinese-first / English-counterpart body paragraphs. `Docs/DOC_MANIFEST.json` must parse, `npm run docs:check-bilingual` must pass, and the WP must confirm no `src/**`, `public/**`, or `tests/**` diff.

## 12. 后续工作包 / Follow-up WPs

推荐下一步是 `WP-RUNTIME-DEBUG-SNAPSHOT-EXTENSION-SURFACE-IMPLEMENT`。该 WP 应实现 Option C envelope、定义 concrete type names、添加 redaction validators、更新 producer / consumers、更新 tests，并保持 dev/debug-only 与 read-only。

The recommended next WP is `WP-RUNTIME-DEBUG-SNAPSHOT-EXTENSION-SURFACE-IMPLEMENT`. That WP should implement the Option C envelope, define concrete type names, add redaction validators, update producer / consumers, update tests, and preserve dev/debug-only and read-only behavior.

如果 Owner 希望先更细设计，则可启动 `WP-RUNTIME-DEBUG-SNAPSHOT-SURFACE-DESIGN-PLAN`。完成 runtime debug snapshot extension surface implementation 后，才应回到 `WP-VOICE-DUPLEX-09A-MICRO-RESPONSE-RUNTIME-SNAPSHOT-SUMMARY-ADAPTER-IMPLEMENT`。

If Owner wants a more detailed design first, `WP-RUNTIME-DEBUG-SNAPSHOT-SURFACE-DESIGN-PLAN` may be started. Only after the runtime debug snapshot extension surface implementation is complete should the project return to `WP-VOICE-DUPLEX-09A-MICRO-RESPONSE-RUNTIME-SNAPSHOT-SUMMARY-ADAPTER-IMPLEMENT`.
