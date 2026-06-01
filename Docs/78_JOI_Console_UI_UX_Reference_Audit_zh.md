# 78_JOI_Console_UI_UX_Reference_Audit_zh

> 本文是 `WP-UI-CONSOLE-01-SKILL-AND-PHASE1-REDESIGN-BUNDLE` 的 UI/UX reference audit + Phase 0 current-console audit。它只研究公开参考并提炼规则；不复制第三方代码、不引入依赖、不改变 runtime contract、不新增 endpoint。

## 1. 文档状态 / Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/78_JOI_Console_UI_UX_Reference_Audit_zh.md` |
| 状态 / Status | Operational · Reference Audit · Non-frozen |
| WP | `WP-UI-CONSOLE-01-SKILL-AND-PHASE1-REDESIGN-BUNDLE` |
| Applicable Base | `37d58f3` |
| 日期 / Date | 2026-06-02 (UTC+8) |
| 执行端 / Execution side | Win11 / Codex -> HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | design/reference audit only · NOT DEC |
| Runtime impact | none |

## 2. 一句话结论

JOI Console 不应成为普通后台或 Grafana clone；它应是 `Presence Cockpit + Runtime Observatory + Voice Lab Control Surface`。第一屏必须诚实回答：JOI 当前状态、voice mode、runtime 健康、卡点、operator 下一步。

## 3. Phase 0 当前 Console 审计

当前 debug console 位于 `public/debug.html`，配套前端模块为 `public/roadshow-simulator.js`。页面已具备大量治理痕迹：Mission Control header、Joi State Narrative、5-node runtime flow、Roadshow simulator panel、event stream、artifact explorer、raw debug JSON、DEC-079 canned playback panel。

已确认的约束与现状：

- `src/types.ts` 已定义 `DuplexStateName`：`listening` / `thinking` / `speaking` / `speaking_yielding` / `backchannel` / `fallback` / `interrupted` / `recovering` / `silent_presence`。
- Docs 53-58 定义 realtime co-presence / micro-response / AEC / synthetic asset 的目标，但当前 runtime 仍是保守单通道，micro-response 不是独立音频 lane。
- Docs 70-75 定义 voice identity governance、API benchmark governance、安全文本、provider shortlist、OPC clone smoke plan。
- Doc 77 / DEC-079 定义 runtime voice integration 的 B-first then A 路线：Phase B canned playback 已通过 GAP-04 audio route 证明固定语料播放；Phase A OPC realtime 仍需独立 kickoff。
- 当前 debug console 可读取 `debug_snapshot`、WebSocket event、artifact replay；不应新增 schema 或 endpoint 来满足本 WP。
- 当前 canned playback 是 default-off / dev-only / no autoplay；它不是 realtime TTS provider，不得伪装成 OPC 或 production voice。

Phase 0 缺口：

- 首屏没有一个统一的 Top Runtime Bar 明确标出 runtime / connection / session / voice mode / provider / safety / latency / degraded reason。
- Duplex states 虽存在于 live state，但不够像 operator cockpit 的状态板。
- Voice pipeline 没有按 `User Input -> VAD -> ASR -> Planner/LLM -> TTS -> Audio Route -> Playback` 显式呈现。
- Event stream 原始 JSON 权重偏高，默认应 compact，raw JSON 应展开查看。
- Voice Lab shell 应更明确写出 default-off / dev-only / mock / canned / unavailable，不让 operator 误解为已接 OPC realtime。

## 4. 参考审计

### 4.1 shadcn/ui

参考 URL：`https://ui.shadcn.com/docs`，license URL：`https://github.com/shadcn-ui/ui/blob/main/LICENSE.md`。

适合 JOI 的部分：

- 精致但克制的组件结构：card、badge、tabs、dialog、button、input 的层级关系。
- 明确的 variant 思维：状态标签不靠文案堆叠，而靠组件语义和视觉权重区分。
- 可组合性：适合把 console 拆成 Top Bar、State Card、Timeline、Event Stream 等小 surface。

不适合 JOI 的部分：

- 不能照搬 React/Tailwind 组件代码；本 repo 当前不允许新增依赖。
- 默认 SaaS admin 风格过强，直接套用会削弱 JOI 的 presence cockpit 感。

可吸收规则：

- 使用简洁 badge / button / panel 语义。
- 每个状态标签必须对应真实 runtime 或明确 unavailable/mock。
- 保持小组件一致性，但不引入 shadcn 代码。

禁止照搬内容：

- 不复制组件源码、class 命名体系、主题 preset 或示例布局。
- 不把 console 变成 generic admin dashboard。

### 4.2 Tremor

参考 URL：`https://www.tremor.so/docs`，repo/license 参考：`https://github.com/tremorlabs/tremor`。

适合 JOI 的部分：

- KPI card / metric card 的信息层级：label、value、delta、context 的稳定结构。
- Dashboard 数据扫描节奏：让 operator 快速捕捉异常而非读长文。

不适合 JOI 的部分：

- Tremor 偏 business analytics；JOI 不是销售/财务 dashboard。
- 图表和 KPI 过多会让 presence 状态失焦。

可吸收规则：

- Top Runtime Bar 的每个 cell 用 `label -> value -> detail` 三层结构。
- Latency / degraded reason / provider labels 用 metric-card 方式呈现，但不伪造图表。

禁止照搬内容：

- 不复制 Tremor 组件或示例样式。
- 不引入 chart library 或 KPI dashboard 依赖。

### 4.3 Grafana / Grafana Scenes

参考 URL：`https://grafana.com/developers/scenes/`。

适合 JOI 的部分：

- Observability 思维：runtime 状态、event stream、raw detail、time-ordered traces。
- Dashboard 场景化：一个 screen 为 operator 的诊断问题服务，而非堆所有数据。

不适合 JOI 的部分：

- Grafana clone 会把 JOI 做成机器监控面板，presence 体验会消失。
- 复杂 query/chart/edit mode 不适合本 WP，也会触发新依赖/新 endpoint 风险。

可吸收规则：

- Event Stream 默认 compact，raw JSON 放入 expandable detail。
- Pipeline timeline 以状态观察为主，不做完整 observability 平台。

禁止照搬内容：

- 不复制 Grafana panel chrome、Scenes API 或 query 模型。
- 不新增任何 metrics endpoint。

### 4.4 Fluent UI / Fluent Design

参考 URL：`https://fluent2.microsoft.design/`。

适合 JOI 的部分：

- Win11 质感：暗色层级、柔和 material、边界清晰但不重。
- Motion/interaction 克制：hover/focus 表示可操作性，避免游戏 HUD。
- 操作面板的可读性与 accessibility。

不适合 JOI 的部分：

- 完整 Fluent component system 会引入额外依赖与实现风格迁移。
- 过强 Windows-native 视觉会让 Web debug console 看起来像系统设置页。

可吸收规则：

- 使用 glass-like panels、柔和边框、可读 focus states。
- 保持控制台像工程工具，但有 JOI 的温暖 presence accent。

禁止照搬内容：

- 不复制 Fluent 组件源码、icon set 或主题 tokens。

### 4.5 Carbon Design System

参考 URL：`https://carbondesignsystem.com/`，状态/通知参考：`https://carbondesignsystem.com/components/notification/usage/`。

适合 JOI 的部分：

- 企业级状态语义：info / warning / error / success 的清晰边界。
- Accessibility 与错误/警告层级：不要用颜色唯一表达状态。
- 数据密集表面中的诚实标签和清楚 error state。

不适合 JOI 的部分：

- Carbon 的 enterprise console 气质偏硬，直接套用会失去 JOI 的 presence 表达。
- 过多表格/工业控件不适合 first viewport。

可吸收规则：

- `healthy` 只用于确认健康；`degraded` / `blocked` / `unavailable` 必须诚实显示。
- mock / canned / dev-only / unavailable 不能被绿色或成功样式包装。

禁止照搬内容：

- 不复制 Carbon component code、layout 或 tokens。
- 不把 JOI Console 做成 dense spreadsheet UI。

## 5. License / Third-party Code Caution

本 WP 只阅读公开参考并提炼设计规则。不得把 shadcn/ui、Tremor、Grafana、Fluent、Carbon 的源码、组件实现、CSS、tokens、示例布局直接复制进 repo。即使参考项目为开源 license，也不等于 JOI 可以无审计吸收其代码。本 WP 不新增依赖，不引入第三方 UI 包。

## 6. JOI Presence Cockpit 合成风格

最终合成风格：

- Dark theme + glass-like panels。
- Warm presence accent 表示 JOI 在场感；blue/violet technical accent 表示 runtime/observability。
- Amber 表示 degraded；red 表示 hard failure；green 只表示 confirmed healthy。
- Monospace 只用于 telemetry / IDs / raw detail。
- Chinese labels + English technical token 并存。
- 第一屏优先呈现：runtime health、voice mode、duplex state、voice pipeline、presence、operator next clue。
- 不说“已接入”除非真实接入；不说 OPC live 除非 OPC realtime route 已开启；canned 必须标 canned / dev-only。

## 7. Phase 1 UI Implementation Rules

- 只改 `public/debug.html` 的 HTML/CSS/JS 派生渲染。
- 不改 `src/types.ts`、WebSocket schema、provider contracts、runtime orchestration。
- 不新增 endpoint，不新增 npm dependency。
- Event Stream 默认 compact，raw JSON expandable。
- Voice Lab 只是 shell / existing route hook，不生成音频、不自动播放、不 fallback 到真实 voice。
- UI copy 必须诚实标出 `mock` / `canned` / `dev-only` / `unavailable`。

文档结束 / End of document.
