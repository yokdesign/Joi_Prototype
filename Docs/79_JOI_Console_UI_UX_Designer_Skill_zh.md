# Doc 79 — JOI Console UI/UX Designer Skill / JOI Console UI/UX Designer Skill

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc file | `Docs/79_JOI_Console_UI_UX_Designer_Skill_zh.md` |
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

本文件的目的，是记录 `designer skill specification` 的稳定治理含义，并在不改变历史技术结论的前提下，使当前读者能先看到成对的中文正文与英文对应段落。

The purpose of this file is to record the stable governance meaning of the designer skill specification, while letting current readers first see paired Chinese body text and English counterpart paragraphs without changing the historical technical conclusion.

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
