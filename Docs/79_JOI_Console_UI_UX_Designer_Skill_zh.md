# 79_JOI_Console_UI_UX_Designer_Skill_zh

> 本文定义 JOI 自有 `joi-console-ui-ux-designer` skill spec。它是 repo 内治理文档，不代表已安装为 Codex runtime skill。本 WP 未新增 `.codex/skills`，因为当前 repo 没有现有 `.codex` skill 结构，按 Owner 边界保守落 Docs-only。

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

## 2. Core Definition

```text
JOI Console is not an admin dashboard.
JOI Console is a Presence Cockpit + Runtime Observatory + Voice Lab Control Surface.
Never imply a capability that is not active.
Always label mock / canned / api-benchmark / opc-local / disabled.
No new dependency unless Owner authorizes.
No endpoint/schema/runtime contract change unless WP explicitly authorizes.
```

## 3. Usage Scope

Use `joi-console-ui-ux-designer` when designing, reviewing, or implementing JOI Debug Console / Runtime Observatory / Voice Lab UI surfaces, especially when work touches `public/debug.html`, debug console state rendering, event stream readability, operator cockpit information architecture, or voice/runtime status labeling.

## 4. When To Use

- A WP asks to redesign or refactor JOI Debug Console UI.
- A WP asks how to show runtime health, degraded state, provider state, voice mode, duplex state, or event stream.
- A WP adds a dev-only voice/lab panel and needs honest labels.
- A WP changes visual hierarchy without changing backend contracts.
- A WP needs operator-facing acceptance criteria for console UI.

## 5. When Not To Use

- Backend provider implementation.
- WebSocket schema or `src/types.ts` changes.
- Runtime orchestration, duplex policy, provider contract, or endpoint changes.
- Real TTS/ASR/model integration.
- Audio generation, model download, OPC execution.
- General product landing pages unrelated to JOI console.

## 6. Visual Principles

- Dark theme with glass-like panels and restrained depth.
- Warm presence accent for JOI state; blue/violet technical accent for runtime systems.
- Amber means degraded; red means hard failure; green means confirmed healthy only.
- Use monospace for telemetry, IDs, raw JSON, clocks, and metrics.
- Use Chinese labels with English technical tokens.
- Keep cards/panels compact and scannable; avoid nested card stacks.
- Do not use generic admin dashboard composition, Grafana clone styling, random neon cyberpunk, game HUD, dense spreadsheet UI, or fake soul language.

## 7. Interaction Principles

- Default to read-only observation.
- Destructive or runtime-mutating controls must be absent unless WP explicitly authorizes them.
- Dev-only panels must be default-off and clearly labeled.
- No autoplay for audio.
- Missing artifacts must show missing artifact state; never fake fallback to real voice.
- Raw JSON should be compact/collapsible by default; operator summary should be readable first.
- Hover/focus states must clarify action without implying production readiness.

## 8. Engineering Boundaries

- No new dependency unless Owner explicitly authorizes.
- No new endpoint unless WP explicitly authorizes.
- No WebSocket schema change unless WP explicitly authorizes.
- No `src/types.ts` change unless WP explicitly authorizes.
- No provider contract or runtime orchestration change unless WP explicitly authorizes.
- No OPC, inference, model download, audio generation, or vendor API unless WP explicitly authorizes.
- No third-party UI code copy.
- No audio/model/binary in Git.

## 9. Status Semantics

Allowed status labels:

- `healthy`: confirmed by current runtime evidence only.
- `idle`: available but inactive.
- `degraded`: working with reduced confidence or missing expected evidence.
- `blocked`: hard gate or safety stop.
- `unavailable`: no evidence, not connected, or not implemented.
- `experimental`: present only as prototype/dev route.
- `dev-only`: explicitly not production, hidden or gated by local flag.

Never color `mock`, `canned`, or `unavailable` as production healthy.

## 10. Voice Mode Labels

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

## 11. Required Debug Console Sections

A compliant JOI Console should include:

1. Top Runtime Bar: runtime status, connection, session, voice mode, ASR provider, TTS provider, LLM provider, safety mode, latency, degraded reason.
2. Duplex State Card: `listening`, `thinking`, `speaking`, `backchannel`, `speaking_yielding`, `interrupted`, `recovering`, `silent_presence`, `fallback`.
3. Voice Pipeline Timeline: `User Input -> VAD -> ASR -> Planner/LLM -> TTS -> Audio Route -> Playback`.
4. Presence Panel: current presence, micro-response, backchannel, silent presence, fallback/safety cap.
5. Voice Lab / Canned Playback Panel: shell or existing route hook only; default-off; dev-only; no autoplay; no generated audio.
6. Event Stream: compact event name/timestamp/producer/summary; raw JSON expandable.
7. Raw Debug JSON: collapsed developer view.

## 12. Implementation Workflow

1. Preflight repo status and hard-stop on unexpected changes.
2. Read existing `public/debug.html` and relevant docs/contracts before editing.
3. Identify existing IDs and test sentinels; preserve them unless WP explicitly authorizes a breaking UI migration.
4. Design the information architecture first: what does the operator need in the first viewport?
5. Add visual structure in `public/**` only.
6. Map UI to existing data only; derive from `debug_snapshot`, existing events, existing local flags, or honest unavailable labels.
7. Validate JSON manifest, tests/gates, forbidden path check, and `git diff --name-only`.
8. Commit with a message reflecting whether implementation landed.

## 13. Acceptance Criteria

- First viewport answers: JOI state, voice mode, runtime health, blocked/degraded reason, operator next clue.
- `mock`, `canned`, `api-benchmark`, `opc-local`, `disabled`, `unavailable` are never blurred together.
- Event stream is readable without opening raw JSON.
- Voice Lab shell is default-off/dev-only and does not autoplay.
- No new endpoint, dependency, schema, provider contract, runtime behavior, or audio/model Git artifact.
- Forbidden paths unchanged.
- Tests/gates pass or any failure is clearly explained and not caused by the UI change.

文档结束 / End of document.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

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
