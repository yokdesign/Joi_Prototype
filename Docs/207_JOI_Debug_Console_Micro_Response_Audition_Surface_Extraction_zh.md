# Doc 207 — JOI Debug Console Micro-response Audition Surface Extraction

# Doc 207 — JOI Debug Console 微回应审听表面拆分

> 文档类型：实现记录。WP = `WP-MICRO-RESPONSE-AUDITION-SURFACE-EXTRACTION-IMPLEMENT`。结果：Debug Console 主页面不再默认加载 Batch 02 审听卡片；只保留轻量入口 `Open Micro-response Audition Lab`；旧审听能力通过 dev-only lazy panel 按需加载。
>
> Document type: implementation record. WP = `WP-MICRO-RESPONSE-AUDITION-SURFACE-EXTRACTION-IMPLEMENT`. Result: the Debug Console no longer default-loads the Batch 02 audition cards; it keeps only the lightweight `Open Micro-response Audition Lab` entry; the former audition capability is lazy-loaded into a dev-only panel on demand.

## 1. 目的 / Purpose

本 WP 将 Batch 02 micro-response audition review 从 Debug Console 主调试面拆出，避免已通过、已提升 registry、已归档或已拒绝的历史审听资产占用实时语音调试界面。

This WP extracts the Batch 02 micro-response audition review surface away from the main Debug Console workspace, so historical audition assets that are passed, registry-promoted, archived, or rejected no longer crowd the realtime voice debugging surface.

## 2. 实现摘要 / Implementation Summary

`public/debug.html` 删除了默认加载的 `debug-console-micro-response-batch02-audition-review.js` 与 `debug-console-micro-response-batch02-reroll-audition-review.js` script 标签，改为加载新的 `public/debug-console-micro-response-audition-lab.js`。主页新增一个轻量入口、筛选控件与状态文字，不默认渲染任何 Batch 02 音频卡片。

`public/debug.html` no longer default-loads `debug-console-micro-response-batch02-audition-review.js` and `debug-console-micro-response-batch02-reroll-audition-review.js`; it now loads `public/debug-console-micro-response-audition-lab.js`. The first screen keeps only a lightweight entry, filter control, and status copy, with no Batch 02 audio cards rendered by default.

新的 audition lab loader 只在 Owner 点击 `Open Micro-response Audition Lab` 后，通过既有 `debug-console-*.js` 静态脚本通道加载旧审听模块，并复用原有 extension slot 渲染。它不新增 endpoint，不改 WebSocket schema，不写 registry，不启用 runtime playback。

The new audition-lab loader loads the former audition modules only after the Owner clicks `Open Micro-response Audition Lab`, using the existing `debug-console-*.js` static-script route and reusing the existing extension slot for rendering. It adds no endpoint, changes no WebSocket schema, writes no registry, and enables no runtime playback.

## 3. 筛选规则 / Filter Rules

默认筛选为 `pending`。静态治理状态会隐藏历史项：Batch 02 的 16 条已 promoted pass 资产与 `RR-PRE-004-B_a1` 归为 `passed/archived`；`RR-PRE-004-B_a2/a3` 归为 `rejected/archived`；原 `MRX-PRE-004` 归为 `archived`，因为它已由 reroll replacement 解决。Owner 本地 localStorage verdict 仍可覆盖当前显示状态，便于继续审听或导出。

The default filter is `pending`. Static governance state hides historical items: the 16 Batch 02 promoted-pass assets plus `RR-PRE-004-B_a1` are treated as `passed/archived`; `RR-PRE-004-B_a2/a3` are treated as `rejected/archived`; the original `MRX-PRE-004` is treated as `archived` because it was resolved by the reroll replacement. Owner-local localStorage verdicts may still override the current display state for continued audition or export.

可用筛选为 `pending`、`passed`、`rejected`、`reroll`、`archived`、`all`。`all` 可恢复旧审听表面的完整可视范围；原模块的 audio playback、verdict select、tags、notes、export JSON 继续保留，且仍为手动播放、`preload=none`、无 autoplay、无后端写入。

Available filters are `pending`, `passed`, `rejected`, `reroll`, `archived`, and `all`. `all` restores the full former audition surface. The original modules still provide audio playback, verdict select, tags, notes, and export JSON, while remaining manual-playback-only, `preload=none`, no autoplay, and no backend write.

## 4. 独立页面取舍 / Standalone Page Tradeoff

本 WP 未新增 `public/micro-response-audition.html` 的可服务页面。当前 server 只服务 `/debug.html` 与 `debug-console-*.js` 静态脚本；让新 HTML 通过本地服务打开需要修改 `src/websocket/server.ts` 静态路由，相当于 runtime/server surface 变更，超出本 WP 的“不改 runtime / 不新增 endpoint”边界。因此采用授权范围内的“独立 lazy panel”路线。

This WP does not add a served `public/micro-response-audition.html` page. The current server serves `/debug.html` and `debug-console-*.js` scripts only; making a new HTML page reachable through the local server would require changing the static route in `src/websocket/server.ts`, which is a runtime/server surface change outside this WP's “no runtime change / no new endpoint” boundary. The implementation therefore uses the authorized independent lazy-panel route.

## 5. 影响范围 / Impact

变更仅限 dev/debug UI 与 UI sentinels：`public/debug.html`、`public/debug-console-micro-response-audition-lab.js`、`tests/ui/*`。未修改 `src/**`、ASR/TTS/provider、micro-response registry、音频文件、endpoint、WebSocket schema、runtime readiness、Unity、OPC 或 roadshow signal。

The change is limited to dev/debug UI and UI sentinels: `public/debug.html`, `public/debug-console-micro-response-audition-lab.js`, and `tests/ui/*`. It changes no `src/**`, ASR/TTS/provider, micro-response registry, audio files, endpoint, WebSocket schema, runtime readiness, Unity, OPC, or roadshow signal.

## 6. 验证 / Validation

验证项包括：Debug Console HTML 不再含默认 Batch 02 审听 script 标签；入口与筛选控件存在；旧审听模块仍可被 lazy loader 指向；默认 pending 过滤隐藏 promoted/rejected/archived 历史项；模块无 fetch、WebSocket、`/api/`、`/audio/tts-audio/`、roadshow signal 或 registry-write 字面；现有 Batch 02 与 reroll 审听模块 API 测试仍保留。

Validation covers: Debug Console HTML no longer contains the default Batch 02 audition script tags; the entry and filter controls exist; the old audition modules remain reachable by the lazy loader; the default pending filter hides promoted/rejected/archived historical items; the module contains no fetch, WebSocket, `/api/`, `/audio/tts-audio/`, roadshow signal, or registry-write literals; the existing Batch 02 and reroll audition module API tests remain in place.

## 7. 后续 / Follow-up

若未来 Owner 仍希望真正的 `/micro-response-audition.html` 独立页面，需要先开一个窄范围 DEC 或 implement WP，明确允许增加 dev-only static HTML route，并证明它不改变 runtime contract、WebSocket schema 或 production behavior。

If the Owner still wants a true `/micro-response-audition.html` standalone page, a narrow DEC or implementation WP should first authorize adding a dev-only static HTML route and prove it does not change the runtime contract, WebSocket schema, or production behavior.
