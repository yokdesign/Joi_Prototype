# Doc 205 — JOI Debug Console 面板拆分与懒渲染·实现记录

# Doc 205 — JOI Debug Console Surface Decomposition & Lazy-Load · Implementation Record

> 文档类型：实现记录（`WP-DEBUG-CONSOLE-SURFACE-DECOMPOSITION-AND-LAZY-LOAD-IMPLEMENT`;仅 dev/debug UI;不改 runtime/frozen/provider/WS schema)。
> Document type: implementation record (dev/debug UI only; no runtime/frozen/provider/WS-schema change).

---

## 1. 标题与判定 / Title & verdict

**判定 / Verdict：`DEBUG_CONSOLE_LAZY_RENDER_GATE_LANDED_FULL_SPLIT_DEFERRED`。**

A/B 语音测试暂停期间清理 Debug Console 技术债。本 WP 落地**懒渲染面板登记表**——把默认折叠的重面板从「每条消息全量重绘」改为「仅在展开时渲染」,这是直接影响语音测试可靠性的渲染成本杠杆;同时给出完整 surface 清单,并按「不过度工程」原则**明确推迟**对 363KB 单体 `debug.html` 的整文件拆分(理由见 §5)。

While A/B voice testing is paused, this WP reduces Debug Console tech debt. It lands a lazy-render panel registry — default-collapsed heavy panels now render only when expanded instead of on every (coalesced) message (the render-cost lever that was hurting voice reliability) — plus a full surface inventory, and explicitly DEFERS the risky whole-file split of the 363KB monolith per the "do not over-engineer" rule (§5).

---

## 2. Surface 清单 / Inventory（target #1）

`wc -c`(baseline `05378be`):`public/debug.html` = **363,652 B**(单体外壳 + 内联脚本);已是独立模块的 dev 客户端 JS 合计 ~232KB。

| 责任域 / Responsibility | 位置 / Location | 形态 / Form |
| --- | --- | --- |
| 核心 WS/session 连接 | `debug.html` 内联脚本(`ws.addEventListener`/`send`/`updateState`) | 内联 |
| Owner 连续语音面板 | `public/debug-console-owner-continuous-voice.js`(83,766 B) | 已独立模块 |
| PTT 基线 | 同上模块 + `debug.html` `wireLiveMicPttBaseline` 卡片 | 模块 + 内联接线 |
| 实时延迟报告 | 同上模块的 `__joiRealtimeLatency__` + 导出按钮 | 已独立模块 |
| 下行滞后报告 | `public/debug-console-downlink-lag.js`(13,029 B) | 已独立模块 |
| Realtime duplex dev loop | `public/debug-console-realtime-duplex-dev-loop.js`(5,360 B) | 已独立模块 |
| Snapshot viewer(strategy/freeze/rawDebugJson) | `debug.html` `#strategyPane`/`#freezePane`/`#rawDebugJsonPane` + `renderRawDebugJson`(C4-D 模块) | 内联渲染 |
| 事件流 | `debug.html` `#eventLog`(末 30 条) | 内联渲染 |
| Avatar / state / runtime-flow / 视觉层 | `debug.html` + `window.__joiDebugConsole__`(C4-D/E) | 内联 + 模块 |
| Micro-response 观察器(7 个) | `public/debug-console-micro-response-*.js`(~120KB) | 已独立模块 |
| 杂项控制 | `debug.html`(启动/快照/模拟/low-render 等按钮) | 内联 |

关键发现 / key finding:语音/延迟/下行/micro-response **早已是独立 JS 模块**;`debug.html` 单体里剩下的是**外壳接线 + 快照/事件渲染 + C4-D/E 视觉层**。最大每消息成本 = `#freezePane`(整 session stringify)与 Raw Debug JSON(整 snapshot stringify);后者位于**默认折叠**的 `<details>` 却仍每条消息渲染。

---

## 3. 本 WP 落地内容 / What landed（targets #2/#4/#6）

仅改 `public/debug.html` + 新增测试,**零 runtime/frozen/provider/WS schema 改动**。

1. **懒渲染面板登记表 / lazy-render panel registry**：`heavyPanelRegistry`(rawDebugJson/strategyPane/freezePane/eventLog 各登记其 gate section 与是否 `lazy`)+ `isPanelExpanded(sectionId)`(`<details>` 关闭 / `hidden` / `display:none` 视为未展开)+ `panelShouldRender(panelId)`。这是面板架构的单一登记点,未来折叠/懒加载决策集中于此。
2. **Raw Debug JSON 懒渲染**：`updateState` 的两处 `c4dConsole.renderRawDebugJson(snapshotMessage)` 调用(原样字面保留,满足 DEC-066/C4-D 断言)外层包 `if (panelShouldRender("rawDebugJson"))`——默认折叠时**跳过整 snapshot stringify**(常态默认状态),不再每条消息付费。
3. **展开即时渲染 / render-once on expand**：`wireLazyPanelToggles` 在 `#rawDebugJson details` 的 `toggle` 上,展开且有 `lastSnapshot` 时渲染一次,保证刚展开的面板不陈旧。
4. **保留既有**:`#strategyPane`/`#freezePane`/`#eventLog` 默认可见状态不变(其默认折叠状态由 OQ-O8/O9/O10 锁定,改之会破坏 layout 断言),仍登记在表内备将来决策;low-render 开关与其跳过路径不变;事件流仍封顶末 30 条;全部导出按钮保留。

---

## 4. 验证 / Verification（target #6）

- 新增 `tests/ui/debugConsoleSurfaceLazyLoad.test.ts`(12 例):登记表/`isPanelExpanded`/`panelShouldRender` 存在;rawDebugJson 标 `lazy:true`;两处调用均被 `panelShouldRender("rawDebugJson")` 包裹且字面调用保留;always-visible 视觉渲染未被门控;updateState 未新增 fetch/ws.send/schema 字段;`toggle` 展开渲染接线;既有 5 个 gate URL 全在;low-render 开关在;语音/下行导出按钮在;Raw Debug JSON 仍默认折叠;无新 raw audio token。
- 既有回归:`debugConsoleLayout.test.ts`(369)+`debugConsoleDownlinkLag.test.ts`+`debugConsoleOwnerContinuousVoice.test.ts` 全绿(474);`renderRawDebugJson(snapshotMessage)` 字面断言仍命中。
- `after:verify` 全绿(详见提交)。

---

## 5. 为什么推迟整文件拆分 / Why the whole-file split is deferred

WP 列出候选模块(`debug-console-core/voice/latency/snapshot/events.js`)但同时要求「不过度工程、保持兼容」。评估后**本轮不做** `debug.html` 内联脚本到这些文件的物理抽取,理由:

- 语音/延迟/下行/micro-response **已经是独立模块**;真正剩在单体里的是与 C4-D/E 视觉层、roadshow、artifact explorer 深度耦合的外壳,`updateState` 闭包引用数十个内联 helper。
- `debugConsoleLayout.test.ts`(369 例)+ 大量 UI 测试对 `debug.html` 的 DOM 结构 / 精确文本 / 行内 style / 函数位置做断言;物理抽取极易触发连锁破坏。
- A/B 语音测试暂停期间**无法现场验证**任何性能/行为回归,大重构风险与收益不匹配。
- 真正影响语音可靠性的是**渲染成本**,本 WP 已用懒渲染门精确降低,无需搬动文件即可见效。

结论:以**渲染成本杠杆 + 登记表架构**达成 WP 目标的实质(更轻外壳、隐藏面板不每消息渲染、可扩展面板架构);物理文件拆分留作后续独立、可现场验证时的 WP。

The deferral is deliberate (over-engineering guard + no live validation while A/B is paused): voice/latency/downlink/micro-response are ALREADY separate modules; the remaining inline shell is deeply coupled to the C4-D/E visual layer and asserted by 369+ layout tests, so a physical extraction is high-risk for no measurable gain right now. The render-cost lever — the actual reliability problem — is addressed by the lazy gate without moving files. A physical split is left to a later, live-validatable WP.

---

## 6. 红线 / Redlines

仅 dev/debug UI;不改 `duplexOrchestrator.ts`/`turnController`/EventBus/provider/ASR/TTS/registry/WS schema/frozen 路径;不实现 P0.1 snapshot 体积治理;不实现 AudioWorklet;不启用 micro-response playback;不做 streaming TTS;不动 Unity;不声明 runtime_ready/product-ready;不触 Walla WEM / Google Drive mirror。仅改 `public/debug.html` + 新增 `tests/ui/debugConsoleSurfaceLazyLoad.test.ts` + 本文档 + manifest/CHANGELOG/WORKING_ON。

Dev/debug UI only; no orchestrator/turnController/EventBus/provider/ASR/TTS/registry/WS-schema/frozen change; no P0.1; no AudioWorklet; no micro-response playback; no streaming TTS; no Unity; no runtime-ready claim; Walla WEM / Google Drive mirror untouched.
