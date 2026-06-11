# Doc 208 — JOI Debug Console Cockpit Provider Status Semantics Fix

# Doc 208 — JOI Debug Console Cockpit Provider 状态语义修正

> 文档类型：dev/debug UI 实现记录。WP = `WP-DEBUG-CONSOLE-COCKPIT-PROVIDER-STATUS-SEMANTICS-FIX`。结果：cockpit 不再把 UI fallback 或 audio route label 显示成真实 ASR / LLM / TTS provider 状态。
>
> Document type: dev/debug UI implementation record. WP = `WP-DEBUG-CONSOLE-COCKPIT-PROVIDER-STATUS-SEMANTICS-FIX`. Result: the cockpit no longer presents UI fallback values or audio route labels as real ASR / LLM / TTS provider status.

## 1. 目的 / Purpose

本 WP 修正 Debug Console cockpit 的状态语义，使 Owner 能清楚区分可信 runtime 状态、WebSocket/session/safety/snapshot 状态，以及尚未由 runtime diagnostics 明确上报的 provider identity。

This WP corrects the Debug Console cockpit semantics so the Owner can distinguish trustworthy runtime state, WebSocket/session/safety/snapshot state, and provider identity that has not yet been explicitly reported by runtime diagnostics.

## 2. 改动 / Changes

`ASR provider`、`TTS provider`、`LLM provider` 卡片从 `mock` 改为 `not reported`，说明文案统一为 `provider identity unavailable until runtime exposes diagnostics`。`renderCockpit()` 在没有 `debug_snapshot.session` 时也不会填充假 provider；即使有 session，在 schema 未提供 diagnostics 前仍显示 `not reported`。

The `ASR provider`, `TTS provider`, and `LLM provider` cards changed from `mock` to `not reported`, with shared explanatory copy: `provider identity unavailable until runtime exposes diagnostics`. `renderCockpit()` no longer fills fake provider values when `debug_snapshot.session` is missing; even with a session, it remains `not reported` until the schema exposes diagnostics.

`Audio route` 卡片改为 `audio route label`，说明文案明确包含 `not provider health` 与 `not backend identity`。这保留 Main Voice artifact transport 的可见性，但不把 route label 误读为 TTS backend 身份或健康状态。

The `Audio route` card now says `audio route label`, and its explanatory copy explicitly includes `not provider health` and `not backend identity`. This keeps Main Voice artifact transport visible without implying TTS backend identity or health.

## 3. 保留状态 / Preserved Status

本 WP 保留可信状态面：WebSocket connection、runtime status、session status、safety status、snapshot availability、latency 与现有 export/gate/layout 入口。

This WP preserves the trustworthy status surfaces: WebSocket connection, runtime status, session status, safety status, snapshot availability, latency, and the existing export/gate/layout entries.

## 4. 边界 / Boundaries

本 WP 只改 dev/debug UI、UI tests、文档治理记录和工作记录。不改 server，不改 `debug_snapshot` schema，不改 provider / ASR / TTS，不改 WebSocket schema，不改 `src/**`，不触 Walla WEM，不启动 P0.1 / AudioWorklet / P1 / P2 / P3。

This WP changes only dev/debug UI, UI tests, documentation governance, and working notes. It changes no server code, no `debug_snapshot` schema, no provider / ASR / TTS, no WebSocket schema, no `src/**`, does not touch Walla WEM, and does not start P0.1 / AudioWorklet / P1 / P2 / P3.

## 5. 验证 / Validation

新增 UI sentinel 覆盖 provider 卡片不再出现 misleading `mock` 文案、audio route 明确标注为 route label 且不是 provider health/backend identity；同时保留现有 layout/gate/export tests 与完整 after-action gate。

New UI sentinels cover that provider cards no longer show misleading `mock` copy, and that the audio route is explicitly a route label, not provider health or backend identity; existing layout/gate/export tests and the full after-action gate remain preserved.
