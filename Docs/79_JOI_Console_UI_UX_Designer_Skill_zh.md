# 主阅读说明 / 79_JOI_Console_UI_UX_Designer_Skill_zh

> 本文定义 JOI 自有 `joi-console-ui-ux-designer` skill spec。它是 repo 内治理文档，不代表已安装为 Codex runtime skill。本 WP 未新增 `.codex/skills`，因为当前 repo 没有现有 `.codex` skill 结构，按 Owner 边界保守落 Docs-only。

## 主阅读路径双语修复 / Main Reading Path Bilingual Repair (2026-06-04)

### 目的 / Purpose

本文定义 JOI Console UI/UX Designer Skill，用于约束 Debug Console 与 console-adjacent UI 的信息架构、视觉密度、状态语义、交互习惯与验证方式。它是设计/工作流规范，不是 runtime feature。

This document defines the JOI Console UI/UX Designer Skill, constraining information architecture, visual density, status semantics, interaction patterns, and validation for Debug Console and console-adjacent UI. It is a design/workflow specification, not a runtime feature.

### 使用范围 / Usage Scope

该 skill 适用于 Debug Console redesign、operator surface、read-only observability panel、status summary、trace observer 与 future console module planning。它不授权 endpoint、WebSocket schema、provider interface、runtime behavior、Unity 或 audio playback 改动。

The skill applies to Debug Console redesign, operator surfaces, read-only observability panels, status summaries, trace observers, and future console module planning. It authorizes no endpoint, WebSocket schema, provider interface, runtime behavior, Unity, or audio-playback change.

### 设计建议 / Recommendation

console UI 应优先清晰、可扫描、低噪声、稳定布局与状态可解释性；避免 marketing-style hero、过度装饰、含混状态词、不可验证 animation、或把 debug panel 变成 runtime control surface。

Console UI should prioritize clarity, scanability, low noise, stable layout, and explainable state; it should avoid marketing-style hero layouts, excessive decoration, ambiguous state wording, unverifiable animation, or turning debug panels into runtime control surfaces.

### 验收 / Acceptance Criteria

后续 UI WP 必须说明 authorized surfaces、changed files、tests/sentinels、no new dependency、no endpoint/schema/runtime/client change，并通过 build、unit tests、after:verify 与 forbidden path guard。

Future UI WPs must report authorized surfaces, changed files, tests/sentinels, no new dependency, no endpoint/schema/runtime/client change, and must pass build, unit tests, after:verify, and forbidden-path guards.

### 后续 WP / Next WP

后续可以在明确授权下使用该 skill 设计 extension slot、trace observer、summary panel 或 layout cleanup，但所有实现仍必须遵守 WP surface boundary 与 repo governance gates。

Future WPs may use this skill for extension slots, trace observers, summary panels, or layout cleanup when explicitly authorized, but every implementation must still follow the WP surface boundary and repo governance gates.

## 1. 文档状态 / Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/79_JOI_Console_UI_UX_Designer_Skill_zh.md` |
| 状态 / Status | Operational · Skill Spec · Non-frozen |
| WP | `WP-UI-CONSOLE-01-SKILL-AND-PHASE1-REDESIGN-BUNDLE` |
| Applicable Base | `37d58f3` |
| 日期 / Date | 2026-06-02 (UTC+8) |
| Skill name | `joi-console-ui-ux-designer` |
| Execution side | Win11 / Codex -> HIMO-KL-JOI |
| Runtime impact | none |

## 主阅读说明 / 2. Core Definition

```text
JOI Console is not an admin dashboard.
JOI Console is a Presence Cockpit + Runtime Observatory + Voice Lab Control Surface.
Never imply a capability that is not active.
Always label mock / canned / api-benchmark / opc-local / disabled.
No new dependency unless Owner authorizes.
No endpoint/schema/runtime contract change unless WP explicitly authorizes.
```

## 主阅读说明 / 3. Usage Scope

Use `joi-console-ui-ux-designer` when designing, reviewing, or implementing JOI Debug Console / Runtime Observatory / Voice Lab UI surfaces, especially when work touches `public/debug.html`, debug console state rendering, event stream readability, operator cockpit information architecture, or voice/runtime status labeling.

## 主阅读说明 / 4. When To Use

- A WP asks to redesign or refactor JOI Debug Console UI.
- A WP asks how to show runtime health, degraded state, provider state, voice mode, duplex state, or event stream.
- A WP adds a dev-only voice/lab panel and needs honest labels.
- A WP changes visual hierarchy without changing backend contracts.
- A WP needs operator-facing acceptance criteria for console UI.

## 主阅读说明 / 5. When Not To Use

- Backend provider implementation.
- WebSocket schema or `src/types.ts` changes.
- Runtime orchestration, duplex policy, provider contract, or endpoint changes.
- Real TTS/ASR/model integration.
- Audio generation, model download, OPC execution.
- General product landing pages unrelated to JOI console.

## 主阅读说明 / 6. Visual Principles

- Dark theme with glass-like panels and restrained depth.
- Warm presence accent for JOI state; blue/violet technical accent for runtime systems.
- Amber means degraded; red means hard failure; green means confirmed healthy only.
- Use monospace for telemetry, IDs, raw JSON, clocks, and metrics.
- Use Chinese labels with English technical tokens.
- Keep cards/panels compact and scannable; avoid nested card stacks.
- Do not use generic admin dashboard composition, Grafana clone styling, random neon cyberpunk, game HUD, dense spreadsheet UI, or fake soul language.

## 主阅读说明 / 7. Interaction Principles

- Default to read-only observation.
- Destructive or runtime-mutating controls must be absent unless WP explicitly authorizes them.
- Dev-only panels must be default-off and clearly labeled.
- No autoplay for audio.
- Missing artifacts must show missing artifact state; never fake fallback to real voice.
- Raw JSON should be compact/collapsible by default; operator summary should be readable first.
- Hover/focus states must clarify action without implying production readiness.

## 主阅读说明 / 8. Engineering Boundaries

- No new dependency unless Owner explicitly authorizes.
- No new endpoint unless WP explicitly authorizes.
- No WebSocket schema change unless WP explicitly authorizes.
- No `src/types.ts` change unless WP explicitly authorizes.
- No provider contract or runtime orchestration change unless WP explicitly authorizes.
- No OPC, inference, model download, audio generation, or vendor API unless WP explicitly authorizes.
- No third-party UI code copy.
- No audio/model/binary in Git.

## 状态 / 9. Status Semantics

Allowed status labels:

- `healthy`: confirmed by current runtime evidence only.
- `idle`: available but inactive.
- `degraded`: working with reduced confidence or missing expected evidence.
- `blocked`: hard gate or safety stop.
- `unavailable`: no evidence, not connected, or not implemented.
- `experimental`: present only as prototype/dev route.
- `dev-only`: explicitly not production, hidden or gated by local flag.

Never color `mock`, `canned`, or `unavailable` as production healthy.

## 主阅读说明 / 10. Voice Mode Labels

Allowed voice mode labels:

- `mock`: runtime emits text chunks or simulated audio behavior only.
- `canned`: pre-generated audio asset playback; must say `dev-only` if gated.
- `api-benchmark`: provider benchmark route, not runtime canonical voice.
- `opc-local`: local OPC inference route, only if actually connected.
- `disabled`: feature intentionally off.
- `unavailable`: feature not implemented or no artifact present.

Rules:

- If canned is enabled, show `canned / dev-only`.
- If OPC is not connected, never show `opc-local`.
- If provider identity is unknown, say `unavailable` or `mock`, not a guessed provider.
- If missing audio, show missing artifact; do not silently play another source.

## 主阅读说明 / 11. Required Debug Console Sections

A compliant JOI Console should include:

1. Top Runtime Bar: runtime status, connection, session, voice mode, ASR provider, TTS provider, LLM provider, safety mode, latency, degraded reason.
2. Duplex State Card: `listening`, `thinking`, `speaking`, `backchannel`, `speaking_yielding`, `interrupted`, `recovering`, `silent_presence`, `fallback`.
3. Voice Pipeline Timeline: `User Input -> VAD -> ASR -> Planner/LLM -> TTS -> Audio Route -> Playback`.
4. Presence Panel: current presence, micro-response, backchannel, silent presence, fallback/safety cap.
5. Voice Lab / Canned Playback Panel: shell or existing route hook only; default-off; dev-only; no autoplay; no generated audio.
6. Event Stream: compact event name/timestamp/producer/summary; raw JSON expandable.
7. Raw Debug JSON: collapsed developer view.

## 主阅读说明 / 12. Implementation Workflow

1. Preflight repo status and hard-stop on unexpected changes.
2. Read existing `public/debug.html` and relevant docs/contracts before editing.
3. Identify existing IDs and test sentinels; preserve them unless WP explicitly authorizes a breaking UI migration.
4. Design the information architecture first: what does the operator need in the first viewport?
5. Add visual structure in `public/**` only.
6. Map UI to existing data only; derive from `debug_snapshot`, existing events, existing local flags, or honest unavailable labels.
7. Validate JSON manifest, tests/gates, forbidden path check, and `git diff --name-only`.
8. Commit with a message reflecting whether implementation landed.

## 验收标准 / 13. Acceptance Criteria

- First viewport answers: JOI state, voice mode, runtime health, blocked/degraded reason, operator next clue.
- `mock`, `canned`, `api-benchmark`, `opc-local`, `disabled`, `unavailable` are never blurred together.
- Event stream is readable without opening raw JSON.
- Voice Lab shell is default-off/dev-only and does not autoplay.
- No new endpoint, dependency, schema, provider contract, runtime behavior, or audio/model Git artifact.
- Forbidden paths unchanged.
- Tests/gates pass or any failure is clearly explained and not caused by the UI change.

文档结束 / End of document.

##

Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `JOI Console UI/UX Designer Skill spec` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `JOI Console UI/UX Designer Skill spec`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：designer skill spec 是工作流/设计规范，不是 runtime feature；它用于约束 console UI 风格、信息密度、交互与验证期待。

The stable meaning of this document is that the designer skill spec is workflow/design guidance, not a runtime feature; it constrains console UI style, information density, interaction, and validation expectations.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续使用该 skill 时仍必须遵守 WP surface authorization、zero dependency policy 与 after:verify gate。

Future use of this skill must still follow WP surface authorization, the zero-dependency policy, and the after:verify gate.
