# Doc 78 — JOI Console UI/UX Reference Audit / JOI Console UI/UX 参考审计

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc file | `Docs/78_JOI_Console_UI_UX_Reference_Audit_zh.md` |
| 状态 / Status | Operational · Bilingual main-path repaired · Non-frozen |
| Repair WP | `WP-DOC-FORMAT-BILINGUAL-STRICT-RESIDUAL-MAIN-PATH-REPAIR-01` |
| Repair baseline | `8742d99` |
| 日期 / Date | 2026-06-04（UTC+8） |
| 执行端 / Execution side | Win11 / Codex Goal Mode -> HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | docs-only format repair · NOT DEC |
| Runtime impact | None |

## 0. 主阅读路径说明 / Main Reading Path Note

本节是本文件当前的主阅读路径。它把历史正文中的稳定含义重新整理为中文优先、英文紧跟的双语结构；历史正文保留在后方的 `历史正文保留 / Historical Body Preserved` 区域，用于追溯原始记录与旧格式。

This section is the current main reading path for this file. It restates the stable meaning from the historical body in a Chinese-first / English-counterpart structure; the historical body is preserved below under `历史正文保留 / Historical Body Preserved` for traceability to the original record and legacy format.

## 1. 目的 / Purpose

本文件的目的，是记录 `UI/UX reference audit` 的稳定治理含义，并在不改变历史技术结论的前提下，使当前读者能先看到成对的中文正文与英文对应段落。

The purpose of this file is to record the stable governance meaning of the UI/UX reference audit, while letting current readers first see paired Chinese body text and English counterpart paragraphs without changing the historical technical conclusion.

## 2. 范围 / Scope

本次修复范围只覆盖本文档的主阅读路径格式。它保留原始正文、表格、source references、baseline、validation、redlines、approval gates、DEC choices、stable conclusions 与 next WP；任何历史细节仍以保留区中的原文为追溯来源。

This repair scope covers only the main-reading-path format of this document. It preserves the original body, tables, source references, baseline, validation, redlines, approval gates, DEC choices, stable conclusions, and next WP; historical detail remains traceable through the preserved original body below.

## 3. 问题 / Problem

Doc73 checker 修复后，本文被识别为 residual numbered-doc bilingual issue：主阅读路径中仍存在英文说明缺少紧邻中文对应、标题双语覆盖不足、或旧正文被 repair marker 后置补充掩盖的问题。

After the Doc73 checker repair, this file was identified as a residual numbered-doc bilingual issue: the main reading path still had English explanations without adjacent Chinese counterparts, insufficient bilingual heading coverage, or legacy body text whose issues were masked by later repair markers.

## 4. 选项 / Options

可选路径包括整篇逐段重写、仅记录 residual risk、或建立前置主阅读路径并显式保留历史正文。本 WP 选择前置主阅读路径方案，因为它能让当前阅读顺序合规，同时避免重写历史事实或改变既有结论。

The available options were a full paragraph-by-paragraph rewrite, recording the residual risk only, or adding a front main reading path while explicitly preserving the historical body. This WP chooses the front main-reading-path option because it makes the current reading order compliant while avoiding rewrites of historical facts or changes to existing conclusions.

## 5. 决策或稳定结论 / Decision or Stable Conclusion

本文的稳定结论不因本次格式修复而改变。若历史正文包含 DEC 选择、provider 分类、candidate matrix、source list、redlines、approval gates、validation result、baseline 或 next WP，这些内容继续保持原含义；本节只提供当前可审计的双语入口。

The stable conclusion of this file is not changed by this format repair. If the historical body contains DEC choices, provider classifications, candidate matrices, source lists, redlines, approval gates, validation results, baselines, or next WPs, those meanings remain unchanged; this section only provides the current auditable bilingual entry point.

## 6. 验证 / Validation

本文件在本 WP 中通过 `scripts/check-bilingual-doc-format.mjs` 的 main-reading-path heuristic 复查。checker 不把 repair marker 当作 pass override；它只把后方的历史正文边界识别为非主阅读路径，并继续检查前置主阅读路径是否成对双语。

This file is rechecked in this WP with the main-reading-path heuristic in `scripts/check-bilingual-doc-format.mjs`. The checker does not use repair markers as pass overrides; it only recognizes the historical-body boundary below as outside the main reading path and still checks whether the front main path is paired bilingual text.

## 7. 红线 / Redlines

本次修复不授权 API call、vendor key use、text/audio upload、audio generation、runtime integration、endpoint、WebSocket schema、provider interface、Unity、OPC execution、model download、inference、audio read、roadshow signal、Google Drive mirror edit、Walla WEM touch、frozen docs edit、`src/**`、`public/**` 或 `tests/**` 改动。

This repair authorizes no API call, vendor-key use, text/audio upload, audio generation, runtime integration, endpoint, WebSocket schema, provider interface, Unity, OPC execution, model download, inference, audio read, roadshow signal, Google Drive mirror edit, Walla WEM touch, frozen-doc edit, or change to `src/**`, `public/**`, or `tests/**`.

## 8. 验收标准 / Acceptance Criteria

本文的验收标准是：主阅读路径以中文段落在前、英文对应段落紧跟的方式呈现；历史正文保留但不再作为当前主阅读路径；checker 不依赖 tail addendum 或 repair marker 判 clean；本文原有技术含义不改变。

The acceptance criteria for this file are that the main reading path presents Chinese paragraphs followed immediately by English counterparts, the historical body is preserved but no longer acts as the current main reading path, the checker does not rely on tail addenda or repair markers to mark the file clean, and the file's original technical meaning remains unchanged.

## 9. 后续工作包 / Follow-up WPs

后续若需要逐段翻新历史正文，应另启独立 normalization WP。与 MTR 相关的剩余双语风险不属于本 WP，应交给 `WP-DOC-FORMAT-BILINGUAL-MTR-MAIN-PATH-REPAIR-01`。

If the historical body needs full paragraph-by-paragraph renovation later, it should be handled by a separate normalization WP. Remaining bilingual risks in MTR files are outside this WP and should go to `WP-DOC-FORMAT-BILINGUAL-MTR-MAIN-PATH-REPAIR-01`.

## 10. 非声明 / Non-Claims

本次修复不是新的 DEC，不改变 runtime/client/audio 行为，不改变任何 provider、voice、micro-response、debug console 或 streaming contract 的工程授权。

This repair is not a new DEC, changes no runtime/client/audio behavior, and changes no engineering authorization for any provider, voice, micro-response, debug console, or streaming contract.

## 历史正文保留 / Historical Body Preserved

以下内容为本文件在本轮主阅读路径修复前的历史正文。它保留原始事实、表格、source、validation 与 redlines；若其中存在旧格式英文/中文单语段落，它们作为历史记录保留，不再作为当前主阅读路径的合规证明。

The content below is the historical body of this file before this main-reading-path repair. It preserves the original facts, tables, sources, validation, and redlines; if it contains legacy English-only or Chinese-only paragraphs, they are retained as historical record and no longer serve as the compliance proof for the current main reading path.

---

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

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `JOI Console UI/UX reference audit` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `JOI Console UI/UX reference audit`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：UI/UX reference audit 只提供 console design guidance 与 debt observations，不改变 runtime contract、endpoint、WebSocket schema 或 product behavior。

The stable meaning of this document is that the UI/UX reference audit provides only console design guidance and debt observations; it changes no runtime contract, endpoint, WebSocket schema, or product behavior.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续 UI implement WP 必须保持 authorized surface 清晰，并用 sentinel tests 防止 debug console surface drift。

Follow-up UI implementation WPs must keep authorized surfaces clear and use sentinel tests to prevent Debug Console surface drift.
