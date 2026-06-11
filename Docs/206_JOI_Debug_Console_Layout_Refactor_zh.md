# Doc 206 — JOI Debug Console 任务工作区布局重构实现记录

# Doc 206 — JOI Debug Console Task Workspace Layout Refactor Implementation Record

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/206_JOI_Debug_Console_Layout_Refactor_zh.md` |
| 状态 / Status | Operational · Implementation Record · Non-frozen |
| WP | `WP-DEBUG-CONSOLE-LAYOUT-REFACTOR-CODEX-IMPLEMENT` |
| Applicable Base | `450e70d` |
| 日期 / Date | 2026-06-11 |
| 执行端 / Execution side | Win11 Codex → HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | NOT DEC · dev/debug UI layout only |
| Frozen impact | None |

## 1. 一句话定义 / One-line Definition

本 WP 将 Debug Console 从“连续堆叠的大面板”重构成任务导向工作区：首屏聚焦 Voice Test / Owner Continuous、当前 turn 文本、状态栏、gate 与导出入口，同时把重型 JSON / snapshot / event 面板保持默认折叠并接入既有 lazy-render gate。

This WP refactors the Debug Console from a long stack of panels into a task-oriented workspace: the first viewport now focuses on Voice Test / Owner Continuous, current-turn text, status, gates, and export entry points, while heavy JSON / snapshot / event panels stay default-collapsed and are guarded by the existing lazy-render gate.

## 2. 变更摘要 / Change Summary

新增 `#debugWorkspaceBar` sticky 工作区栏，包含任务导航、保留的 dev gate 提示、low-render 开关与导出锚点。`#consoleTopRuntimeBar` 被纳入该 sticky 工作区栏，因此运行状态、session、provider、latency 与 audio route 信息滚动时仍可见。

A new sticky `#debugWorkspaceBar` contains task navigation, preserved dev-gate hints, the low-render toggle, and quick export anchors. `#consoleTopRuntimeBar` is nested into that sticky workspace, so runtime status, session, provider, latency, and audio-route information remain visible while scrolling.

新增 `#voiceTaskWorkspace` 首屏任务区，把既有 Main Voice / Owner Continuous / PTT baseline 控制面板从策略卡片中提升到首屏，所有原始按钮 ID 与模块 wiring 保持不变。旁边新增只读 `#currentConversationPanel`，从现有 `debug_snapshot` 派生最近 turn 的 transcript、assistant text、safety / playback 摘要。

A new first-fold `#voiceTaskWorkspace` lifts the existing Main Voice / Owner Continuous / PTT baseline controls from the strategy card into the landing workspace, preserving all original button IDs and module wiring. A read-only `#currentConversationPanel` derives the latest transcript, assistant text, and safety / playback summary from the existing `debug_snapshot`.

`#strategyPane`、`#freezePane`、`#eventLog` 与 `#rawDebugJsonPane` 现在都处于默认折叠的 heavy panel 路径。`heavyPanelRegistry` 将它们全部标为 `lazy: true`，`updateState` 只有在对应 `<details>` 展开时才渲染这些重面板，避免隐藏面板在每条 message 上进行大 DOM / JSON 更新。

`#strategyPane`, `#freezePane`, `#eventLog`, and `#rawDebugJsonPane` are now all on the default-collapsed heavy-panel path. `heavyPanelRegistry` marks all of them as `lazy: true`, and `updateState` renders those heavy panels only while their `<details>` shells are open, avoiding large DOM / JSON work for hidden panels on every message.

## 3. 保留内容 / Preserved Behavior

本 WP 保留所有既有 gate / URL：`?duplexDevLoopV0=1`、`?ownerContinuousVoiceV0=1`、`?realtimeLatencyV0=1`、`?downlinkLagV0=1`、`?liveMicPttBaselineV0=1` 与 `?lowRenderV0=1`。所有 export buttons 仍在原 ID 上：`ownerVoiceExportLogBtn`、`ownerVoiceExportLatencyBtn`、`ownerVoiceExportDownlinkBtn`、`pttBaselineExportBtn`。

This WP preserves every existing gate / URL: `?duplexDevLoopV0=1`, `?ownerContinuousVoiceV0=1`, `?realtimeLatencyV0=1`, `?downlinkLagV0=1`, `?liveMicPttBaselineV0=1`, and `?lowRenderV0=1`. All export buttons remain on their original IDs: `ownerVoiceExportLogBtn`, `ownerVoiceExportLatencyBtn`, `ownerVoiceExportDownlinkBtn`, and `pttBaselineExportBtn`.

本 WP 不改变 `audio_chunk`、`turn_finished`、Main Voice artifact route、micro-response observer、Owner Continuous module、downlink-lag module 或 realtime-latency module 的语义。移动的是 DOM 位置与布局分组，不是 runtime 行为。

This WP does not change the semantics of `audio_chunk`, `turn_finished`, the Main Voice artifact route, micro-response observers, the Owner Continuous module, the downlink-lag module, or the realtime-latency module. It moves DOM placement and task grouping, not runtime behavior.

## 4. 延后事项 / Deferred Work

整文件物理拆分继续延后。Doc 205 已说明 `debug.html` 与 C4-D/E 视觉层、Roadshow、artifact explorer 和历史 sentinel tests 高度耦合；本 WP 遵循“不要过度工程”的边界，只做布局与 lazy-render wiring，不抽离新的 JS 文件。

The physical split of the whole file remains deferred. Doc 205 already explained that `debug.html` is tightly coupled to the C4-D/E visual layer, Roadshow, artifact explorer, and historical sentinel tests; this WP follows the “do not over-engineer” boundary and changes only layout plus lazy-render wiring, without extracting new JS files.

## 5. 验证 / Validation

目标 UI 测试已更新以锁定新布局契约：任务导航存在、gate / export 入口保留、low-render 开关仍存在、重面板默认折叠、隐藏重面板由 `panelShouldRender` 保护、无 raw audio / base64 export 回归、无新 endpoint 或 WebSocket schema 字段。

Targeted UI tests were updated to lock the new layout contract: task navigation exists, gates / export entry points are preserved, the low-render toggle remains present, heavy panels default to collapsed, hidden heavy panels are protected by `panelShouldRender`, raw audio / base64 export does not regress, and no endpoint or WebSocket schema field is added.

验证结果：目标 UI suites 通过 `488 passed`；`npm run after:verify` 通过，包含 build 成功与 unit tests `2650 passed / 2 skipped`。双语检查为 warning-only，剩余 suspicious files 为既有 Docs 139 / 142 / 143，本 WP 未触碰。

Validation result: targeted UI suites passed with `488 passed`; `npm run after:verify` passed, including a successful build and unit tests `2650 passed / 2 skipped`. The bilingual check is warning-only; the remaining suspicious files are pre-existing Docs 139 / 142 / 143, untouched by this WP.

## 6. 红线 / Redlines

本 WP 只触碰 dev/debug UI layout、UI tests 与文档记录。未修改 `src/**`、provider、ASR、TTS、registry、WebSocket schema、runtime readiness、micro-response playback、streaming TTS、Unity、OPC 或生产 flags。

This WP touches only dev/debug UI layout, UI tests, and documentation records. It does not modify `src/**`, providers, ASR, TTS, registry, WebSocket schema, runtime readiness, micro-response playback, streaming TTS, Unity, OPC, or production flags.

未触碰 Walla WEM untracked report，未直接编辑 Google Drive mirror，未新增依赖，未启动 P0.1 / AudioWorklet / P1 / P2 / P3。

The Walla WEM untracked report was untouched, the Google Drive mirror was not directly edited, no dependency was added, and P0.1 / AudioWorklet / P1 / P2 / P3 work was not started.

## 7. 文件清单 / Files Changed

- `public/debug.html`
- `tests/ui/debugConsoleLayout.test.ts`
- `tests/ui/debugConsoleSurfaceLazyLoad.test.ts`
- `Docs/206_JOI_Debug_Console_Layout_Refactor_zh.md`
- `Docs/DOC_MANIFEST.json`
- `CHANGELOG.md`
- `WORKING_ON.md`

## 8. 后续建议 / Follow-up

下一阶段建议继续保持 Debug Console 布局稳定，不在同一 WP 中启动 P0.1 snapshot windowing、AudioWorklet、P1 endpointing、P2 turn lifecycle 或 P3 listener cleanup。那些工作应继续按各自 DEC / plan 独立启动。

The next stage should keep the Debug Console layout stable and should not start P0.1 snapshot windowing, AudioWorklet, P1 endpointing, P2 turn lifecycle, or P3 listener cleanup inside the same WP. Those efforts should continue through their own DEC / plan-gated WPs.
