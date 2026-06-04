# Doc 95 — Debug Console Surface Debt Audit and Modularization Plan / Debug Console Surface Debt 审计与模块化计划

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc file | `Docs/95_Debug_Console_Surface_Debt_Audit_and_Modularization_Plan_zh.md` |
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

本文件的目的，是记录 `debug console surface debt audit and modularization plan` 的稳定治理含义，并在不改变历史技术结论的前提下，使当前读者能先看到成对的中文正文与英文对应段落。

The purpose of this file is to record the stable governance meaning of the debug console surface debt audit and modularization plan, while letting current readers first see paired Chinese body text and English counterpart paragraphs without changing the historical technical conclusion.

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

# 主阅读说明 / 95_Debug_Console_Surface_Debt_Audit_and_Modularization_Plan_zh

> 本文是 `WP-DEBUG-CONSOLE-SURFACE-DEBT-AUDIT-AND-MODULARIZATION-PLAN` 的 docs-only audit / plan。它只审计当前 Debug Console surface debt，并为未来 `WP-VOICE-DUPLEX-08S-MICRO-RESPONSE-DEBUG-CONSOLE-TRACE-OBSERVER-IMPLEMENT` 设定安全前置条件；不实施重构，不改 `public/**`、`src/**`、`tests/**`，不改 runtime / WebSocket / endpoint / provider interface，不接 micro-response trace observer。

## 主阅读路径双语修复 / Main Reading Path Bilingual Repair (2026-06-04)

### 目的 / Purpose

本文审计 Debug Console surface debt，并规划最小安全 extension slot / mount hook，避免继续向 `public/debug.html` 追加大段业务逻辑。

This document audits Debug Console surface debt and plans a minimal safe extension slot / mount hook to avoid continuing to append large business-logic blocks into `public/debug.html`.

### 发现 / Findings

主要 debt 包括 monolithic file risk、inline script/style risk、global namespace risk、DOM coupling risk、panel addition risk、test coverage gap 与 future observer risk。这些风险会影响 future micro-response trace observer 的安全落地。

The main debt includes monolithic file risk, inline script/style risk, global namespace risk, DOM coupling risk, panel addition risk, test coverage gap, and future observer risk. These risks affect safe landing of a future micro-response trace observer.

### 建议 / Recommendation

建议先实现 minimal mount hook + separate extension slot module，再让 future observer 通过 isolated extension container 挂载。该路径比直接继续编辑 `debug.html` 更可控，也比一次性拆完整 console 风险更低。

The recommendation is to implement a minimal mount hook plus a separate extension slot module first, then let future observers mount through isolated extension containers. This path is more controlled than continuing to edit `debug.html` directly and lower-risk than splitting the entire console at once.

### 验证 / Validation

future implementation 应验证 script reference、mount container、duplicate extension id handling、missing container no-op、isolated render、no playback/client event implication、no endpoint/schema change 与 no roadshow signal。

Future implementation should verify script reference, mount container, duplicate extension ID handling, missing-container no-op, isolated rendering, no playback/client-event implication, no endpoint/schema change, and no roadshow signal.

### 红线 / Redlines

本文不授权 runtime integration、WebSocket schema change、endpoint、Unity、audio playback、micro-response runtime、mixer、AEC、OPC、inference、audio generation/read、new dependency、Walla WEM 或 Google Drive mirror changes。

This document authorizes no runtime integration, WebSocket schema change, endpoint, Unity, audio playback, micro-response runtime, mixer, AEC, OPC, inference, audio generation/read, new dependency, Walla WEM, or Google Drive mirror changes.

### 后续 WP / Next WP

后续推荐 `WP-DEBUG-CONSOLE-EXTENSION-SLOT-IMPLEMENT`，只实现 read-only inert extension slot，不实现 micro-response trace observer 或 runtime wiring。

The recommended follow-up is `WP-DEBUG-CONSOLE-EXTENSION-SLOT-IMPLEMENT`, implementing only the read-only inert extension slot, not the micro-response trace observer or runtime wiring.

## 文档状态 / 1. Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/95_Debug_Console_Surface_Debt_Audit_and_Modularization_Plan_zh.md` |
| WP | `WP-DEBUG-CONSOLE-SURFACE-DEBT-AUDIT-AND-MODULARIZATION-PLAN` |
| Status | Operational · Audit / Plan · Non-frozen · Docs-only |
| Applicable Base | `c166f54` (`docs(voice): decide micro-response debug trace observer`) |
| Date | 2026-06-03 (UTC+8) |
| Execution side | Win11 / Codex GPT-5.5 -> HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Implementation scope | None in this WP |
| DECISION_LOG impact | None; this WP records an audit / plan, not a new contract decision |

## 目的 / 2. Purpose

This WP evaluates the current Joi Debug Console surface debt and defines a safe modularization path before any future micro-response trace observer work.

The direct trigger is DEC-087 / Doc 94: future micro-response trace observation may only be read-only, dry-run-only, and redaction-safe. It must not be implemented by appending another large block of logic into the already-large `public/debug.html`.

The goal of this document is to answer whether 08S can safely proceed and what must exist first.

## 当前 Debug Console inventory / 3. Current Debug Console Inventory

### 主阅读说明 / 3.1 Related files

| File | Role | Lines |
| --- | --- | ---: |
| `public/debug.html` | Main Debug Console UI, inline CSS, runtime WebSocket client, artifact explorer, Roadshow panel, Rehearsal Operator Panel, canned playback UI | 6107 |
| `public/roadshow-simulator.js` | Roadshow simulator helper script used by the Roadshow panel path | 395 |
| `tests/ui/debugConsoleLayout.test.ts` | Primary Debug Console layout / sentinel / anti-smuggling test | 2117 |
| `tests/roadshow/roadshowBoundary.test.ts` | Roadshow boundary and no-smuggling coverage | 562 |
| `tests/roadshow/roadshowHttpIngest.test.ts` | Roadshow HTTP ingest boundary coverage | 752 |
| `tests/roadshow/roadshowSignalContract.test.ts` | Roadshow signal contract coverage | 373 |
| `tests/roadshow/roadshowSimulatorScenarios.test.ts` | Roadshow simulator scenario coverage | 328 |
| `tests/websocket/audioRoute.test.ts` | GAP-04 audio route coverage used by Debug Console playback surfaces | 372 |
| `tests/voice/mainVoiceAudioArtifactWrapper.test.ts` | Main Voice audio artifact wrapper coverage | 136 |
| `tests/voice/mainVoiceAudioLifecycle.test.ts` | Main Voice audio lifecycle coverage | 228 |
| `tests/dev/mtrs/mtrsBoundary.test.ts` | MTRS endpoint / git mutation / boundary sentinels that interact with Rehearsal Operator Panel assumptions | 347 |

No separate public CSS file was found. No separate Debug Console module file was found. The main UI is concentrated in `public/debug.html`.

### 主阅读说明 / 3.2 `public/debug.html` scale

Read-only audit at baseline `c166f54`:

- line count: 6107
- file size: about 316,992 UTF-8 bytes
- inline `<style>` blocks: 1
- inline `<style>` span: lines 7-1677
- inline `<script>` blocks: 5
- external `<script src>` tags: 0
- external stylesheet links: 0
- inline `<script>` spans:
  - lines 2732-3352
  - lines 3385-4066
  - lines 4071-4427
  - lines 4429-6040
  - lines 6041-6105
- section count: 18
- h2 count: 18
- h3 count: 11
- id attribute count: 235
- class attribute count: 526

### 主阅读说明 / 3.3 Main visible sections

The current h2 / h3 inventory includes:

- Duplex State / 双工状态
- Voice Pipeline Timeline / 语音链路
- Presence Panel / 在场状态
- Voice Lab / Canned Playback / 控制面
- Live Runtime Flow / 运行时管线
- Unified State Snapshot
- Avatar Runtime
- Roadshow / 多模态调试
- Rehearsal Operator Panel
- Text Inject & Strategy
- Freeze Core & Full Snapshot
- Live Event Stream
- Artifact Explorer
- Run Summary / KPI
- Run KPI Dashboard
- Final Snapshot
- Replay Timeline
- Voice Canned Playback / Phase B
- Server-side Validate Draft
- Save to Canonical Repo

This confirms that Roadshow, Mission Control / Presence, audio artifact playback, MTRS / Rehearsal Operator, raw debug JSON, artifact explorer, and voice canned playback are all mixed in the same HTML file.

### 3.4 JS / DOM coupling inventory

Read-only pattern counts:

- `function` declarations: 91
- arrow-function tokens: 68
- named const/let/var arrow assignments detected: 24
- `document.getElementById(...)`: 125
- `document.querySelector(...)` / `querySelectorAll(...)`: 19
- `.addEventListener(...)`: 30
- inline `on*=` handlers: 0
- `localStorage.*` references: 28
- `window.__joiDebugConsole__` references: 31
- `window.* =` assignments: 3
- `roadshow` textual references: 324
- `audio` textual references: 111
- `artifact` textual references: 125
- `mission` textual references: 25

These counts are approximate static text counts, not an AST-level semantic analysis. They are reliable enough to show surface scale and coupling risk, but not reliable enough to prove exact runtime call graph size.

### 主阅读说明 / 3.5 Current global surface

`window.__joiDebugConsole__` exists and is frozen:

```js
window.__joiDebugConsole__ = Object.freeze({
  version: "C4-E2",
  copy: COPY,
  renderJoiStateNarrative,
  renderPipelineFlow,
  observeRuntimeFlow,
  renderFaceCard,
  renderInsightCards,
  renderRawDebugJson,
  renderCockpit,
  renderSourceBadge,
  renderIngestHealth,
  renderRoadshowSignalCards,
  renderRoadshowSparkline,
  setSourceBadgeMode,
  setIngestHealth,
});
```

This is useful as a renderer surface for existing C4-era panels. It is **not** a general panel registry, extension slot, or safe mount API for a new observer. Because it is frozen and function-oriented, adding a new observer through this object would still require editing `debug.html` unless a separate extension surface is created first.

## surface debt findings / 4. Surface Debt Findings

### 发现 1 / Finding 1: monolithic file risk

`public/debug.html` is the central monolith. It combines HTML structure, CSS design tokens, runtime WebSocket client code, roadshow UI, Roadshow simulator wiring, MTRS Rehearsal Operator logic, artifact explorer, audio playback, and voice canned playback into one file.

Risk: any new panel can accidentally affect unrelated debug surfaces because selectors, IDs, localStorage gates, fetch allowlists, and renderer functions share the same file and local scope.

### Finding 2: inline script / style risk

The file has one large inline style block and five inline script blocks. The largest script block is the Rehearsal Operator block spanning lines 4429-6040.

Risk: future additions tend to be copy-pasted into the nearest inline block. That preserves short-term velocity but increases hidden coupling and makes test intent harder to read.

### 发现 3 / Finding 3: global namespace risk

`window.__joiDebugConsole__` exists, but it is a frozen renderer map. It is not a registry with lifecycle methods such as `registerPanel`, `mountPanel`, `validatePanelPayload`, or `disposePanel`.

Risk: future workers may mistake the frozen renderer map for a safe extension surface and add more global methods, which repeats the monolith pattern.

### 发现 4 / Finding 4: DOM coupling risk

The file uses at least 125 direct `document.getElementById(...)` calls and 19 querySelector calls. Most panel logic writes directly to fixed IDs.

Risk: adding a new observer can easily introduce brittle ID coupling, duplicate IDs, or implicit dependencies between panels.

### 发现 5 / Finding 5: panel addition risk

The existing panel additions are protected by string sentinels, but there is no general panel composition rule. Each new panel adds its own HTML, CSS, JS, allowlist exceptions, and tests.

Risk: 08S could become another additive chunk instead of a small mount hook plus separate module.

### 发现 6 / Finding 6: test coverage gap

`tests/ui/debugConsoleLayout.test.ts` is strong at preserving anchors, layout strings, endpoint allowlists, anti-smuggling constraints, no external CDN resources, and historical DEC invariants.

But current tests do not provide:

- a module-boundary contract for a Debug Console observer;
- formatter unit tests for observer payloads;
- forbidden wording guard for "played / triggered / heard" in a micro-response observer;
- generic extension-slot tests;
- lifecycle tests for mounting / unmounting a panel;
- payload validation tests for redaction-safe micro-response summaries.

### 发现 7 / Finding 7: future observer risk

DEC-087 allows only a read-only micro-response dry-run observer. It does not authorize playback, client events, runtime effects, endpoints, WebSocket schema changes, or raw trace exposure.

Risk: if 08S edits `debug.html` directly, the UI could accidentally use wording that implies actual playback or accidentally bind dry-run state to runtime / client concepts.

## 现有测试保护 / 5. Existing Test Protection

Current useful protections:

- `tests/ui/debugConsoleLayout.test.ts`
  - preserves key Roadshow, artifact, runtime, Mission Control, raw debug, and audio anchors;
  - checks `window.__joiDebugConsole__` renderer surface;
  - checks no Roadshow WebSocket smuggling;
  - checks endpoint allowlists for known runtime / Roadshow / MTRS / audio paths;
  - checks no external CDN script / stylesheet;
  - preserves Roadshow default-off localStorage gate;
  - preserves visual and IA anchors from DEC-064 through DEC-071.
- `tests/roadshow/*`
  - protects Roadshow signal contract and HTTP ingest boundaries.
- `tests/websocket/audioRoute.test.ts`
  - protects the existing audio artifact route.
- `tests/voice/mainVoiceAudio*.test.ts`
  - protects Main Voice artifact wrapper / lifecycle concepts.
- `tests/dev/mtrs/mtrsBoundary.test.ts`
  - protects MTRS write/validate endpoint boundaries and git mutation restrictions.

Current gaps for 08S:

- no observer-specific module tests;
- no redaction-safe micro-response debug payload validator tests;
- no forbidden wording guard;
- no generic panel registry / extension slot tests;
- no assertion that `debug.html` diff remains a small mount hook;
- no guard that observer labels say "Dry-run only" / "No audio playback" / "Observer only".

Minimum future sentinel set for 08S:

- observer module exists outside `public/debug.html`;
- formatter is unit-tested independently;
- observer payload validator rejects raw audio, base64 audio, raw transcript, unredacted user text, raw `/data/joi-voice-lab/**` paths, and playback-implying fields;
- Debug Console UI contains required dry-run wording;
- Debug Console UI does not contain forbidden wording unless a later playback WP authorizes it;
- no new endpoint literal;
- no new WebSocket discriminant;
- no audio playback control or route binding in the observer;
- `public/debug.html` diff is limited to a mount hook or explicitly owner-approved if larger.

## 6. Relationship With 08R / DEC-087

08R / DEC-087 says:

- future observer may be read-only only;
- future observer may consume only 08Q redaction-safe summary;
- observer != playback;
- debug summary != client event;
- dry-run allow != audio start;
- metrics != runtime decision;
- selected asset != heard by user;
- no `public/**` diff occurred in 08R;
- future observer must not make Debug Console monolith risk worse.

This WP implements the audit gate named by 08R. It does not implement 08S.

## 安全 extension 要求 / 7. Safe Extension Requirements

Any future Debug Console panel / observer must satisfy:

- `debug.html` may only receive a minimal mount hook;
- business logic must live in a separate module;
- formatter must be independent and testable;
- payload validation must be independent and testable;
- observer must be read-only;
- observer must not send WebSocket messages;
- observer must not add endpoint calls unless a later DEC / Owner kickoff explicitly authorizes them;
- observer must not play audio;
- observer must not change runtime behavior;
- observer must not touch Unity;
- observer must not change `ServerMessage` / `ClientMessage`;
- observer must not change provider interfaces;
- observer must have UI sentinel / layout tests;
- observer must have forbidden wording guard for dry-run confusion;
- observer must preserve Walla WEM no-touch policy;
- observer must not read audio binary or access `/data/joi-voice-lab/**`.

## micro-response trace observer 影响 / 8. Micro-response Trace Observer Implication

Future `WP-VOICE-DUPLEX-08S-MICRO-RESPONSE-DEBUG-CONSOLE-TRACE-OBSERVER-IMPLEMENT`, if started, must:

- use 08Q redaction-safe summary only;
- not display raw transcript;
- not display user raw text;
- not display raw audio path;
- not display OPC local path;
- not display client-visible raw `/data/joi-voice-lab/**` paths;
- not display fields or wording that imply real playback;
- say "Dry-run only", "No audio playback", "Runtime effect: false", "Client event emitted: false", and "Observer only";
- not change runtime behavior;
- not add endpoint;
- not change WebSocket schema;
- not add playback controls;
- not bind to Unity.

Recommended wording guard for 08S:

- required: `Dry-run only`, `No audio playback`, `Runtime effect: false`, `Client event emitted: false`, `Internal scheduling preview`, `Observer only`
- forbidden before a later playback WP: `Played`, `Spoken`, `Sent to client`, `Micro-response triggered`, `User heard this`

Chinese UI equivalents are allowed if they preserve the same meaning: `仅 dry-run`, `未播放音频`, `未发送客户端事件`, `内部调度预览`, `只读观察`.

## modularization 选项 / 9. Modularization Options

### 选项 A / Option A: continue directly editing `debug.html`

Description: append observer HTML / CSS / JS directly into `public/debug.html`.

Assessment: rejected.

Why: it repeats the exact surface debt pattern that Doc 94 flagged. It risks wording drift, endpoint allowlist churn, duplicate IDs, and coupling with Roadshow / MTRS / audio panels.

### 选项 B / Option B: minimal mount hook + separate observer module

Description: add a very small placeholder / mount hook in `debug.html`; implement observer formatting and rendering in a separate module; keep payload validation independent and unit-tested.

Assessment: preferred **only if** a safe mount surface already exists.

Current audit result: no general safe mount surface currently exists. `window.__joiDebugConsole__` is a frozen renderer map, not a panel registry.

### Option C: first extract a Debug Console panel registry / extension slot

Description: create a small, tested extension slot pattern before 08S. The registry should support a stable container, read-only mount, payload validation handoff, and sentinel tests. It should not add endpoint / WebSocket / runtime behavior.

Assessment: recommended next implementation path.

Why: it creates the missing surface that Option B needs without forcing a full Debug Console rewrite.

### 选项 D / Option D: first split the whole Debug Console into modules

Description: broader modularization of existing Debug Console sections into separate modules.

Assessment: valid but heavier than needed before 08S.

Why: useful long-term, but a full split may be too much blast radius for the immediate micro-response observer gate.

## 推荐路径 / 10. Recommended Path

Recommended path: **Option C first, then Option B for 08S**.

Reason:

- Option A is rejected.
- Option B is the desired 08S shape, but this audit did not find an existing safe mount surface.
- Option C creates the minimum missing extension slot / panel registry needed to keep 08S small.
- Option D remains a future larger cleanup if Option C exposes deeper structural problems.

The next WP should therefore be `WP-DEBUG-CONSOLE-EXTENSION-SLOT-IMPLEMENT` or equivalent. Only after that passes should `WP-VOICE-DUPLEX-08S-MICRO-RESPONSE-DEBUG-CONSOLE-TRACE-OBSERVER-IMPLEMENT` proceed.

## 拟议后续 WP / 11. Proposed Follow-up WPs

Recommended follow-up sequence:

1. `WP-DEBUG-CONSOLE-EXTENSION-SLOT-IMPLEMENT`
   - add a minimal, tested extension slot / panel registry;
   - keep runtime / endpoint / WebSocket / audio behavior unchanged;
   - keep `debug.html` diff small;
   - add layout / sentinel tests for the slot.
2. `WP-VOICE-DUPLEX-08S-MICRO-RESPONSE-DEBUG-CONSOLE-TRACE-OBSERVER-IMPLEMENT`
   - implement observer only after the extension slot gate is satisfied;
   - consume 08Q redaction-safe summary only;
   - keep observer read-only and dry-run-only.

Alternative if the slot cannot be made small:

- `WP-DEBUG-CONSOLE-PANEL-MODULARIZATION-IMPLEMENT`
  - broader panel modularization before 08S;
  - likely needs more owner review because blast radius is larger.

Future DEC need:

- no DEC is needed for this docs-only audit / plan;
- a future DEC is required if any follow-up wants new endpoint, WebSocket schema change, `ServerMessage` / `ClientMessage` change, provider-interface change, Unity binding, runtime behavior change, playback behavior, or audio transport change.

## 验收标准 / 12. Acceptance Criteria for Future 08S

Future 08S must satisfy:

- `public/debug.html` diff should be small, target <= 30-50 lines;
- if `public/debug.html` diff exceeds 50 lines, the worker must explain why and request Owner decision;
- observer logic lives in an independent file;
- formatter has independent tests;
- payload validator has independent tests;
- no WebSocket schema change;
- no endpoint;
- no runtime behavior change;
- no audio playback;
- no Unity;
- no roadshow signal;
- no provider interface change;
- no `CosyVoiceTtsProvider` change;
- no `/data/joi-voice-lab/**` access;
- no raw transcript / raw audio / raw OPC path;
- UI wording must not imply real playback;
- `tests/ui/debugConsoleLayout.test.ts` or a new observer sentinel test must assert the required dry-run wording and forbidden wording guard.

## 已执行验证 / 13. Validation Performed

Read-only audit validation:

- baseline: `c166f54`
- `git status --short`: only allowed Walla WEM untracked report before edits
- `Docs/DOC_MANIFEST.json`: parsed before audit
- `public/debug.html`: read-only inspected
- `tests/ui/debugConsoleLayout.test.ts`: read-only inspected
- related Roadshow / audio / MTRS tests: line-count inspected
- no `public/**`, `src/**`, or `tests/**` edits in this audit phase
- no OPC, inference, audio generation, audio read, runtime restart, endpoint change, WebSocket change, or Google Drive mirror edit

## 红线 / 14. Redlines

- no Debug Console implementation in this WP
- no observer implementation in this WP
- no `public/**` diff in this WP
- no `src/**` diff in this WP
- no `tests/**` diff in this WP
- no WebSocket schema change
- no `ServerMessage` / `ClientMessage` change
- no endpoint
- no Unity
- no playback
- no runtime trace emitter
- no OPC
- no inference
- no audio generation
- no audio binary read
- no `/data/joi-voice-lab/**` access
- no `CosyVoiceTtsProvider` change
- no `src/providers/interfaces.ts` change
- no npm dependency
- no roadshow signal
- no HIMO 8891 restart
- no Walla WEM touch
- no Google Drive mirror edit

## 非主张 / 15. Non-claims

This document does not authorize 08S implementation, extension slot implementation, Debug Console refactor, endpoint work, WebSocket work, runtime behavior change, audio playback, Unity integration, OPC execution, model download, inference, audio generation, audio read, or any public client-visible behavior change.

##

Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本文的双语格式覆盖。它不改变本文的 technical conclusion、status、baseline、validation result、artifact status、redlines 或 follow-up WP。

This addendum repairs bilingual format coverage only. It does not change this document's technical conclusion, status, baseline, validation result, artifact status, redlines, or follow-up WP.

### A. 核心含义 / Core Meaning

本文审计 `public/debug.html` 的 surface debt，并指出继续直接追加大段 observer 逻辑会扩大 monolith 风险。

This document audits `public/debug.html` surface debt and notes that directly appending more observer logic would increase monolith risk.

### B. 边界 / Boundaries

计划建议先建立 minimal extension slot，再通过 separate observer module 接入新 debug panels。

The plan recommends establishing a minimal extension slot first, then adding new debug panels through separate observer modules.

### C. 红线 / Redlines

本文仍保持 docs-only / evidence-only / plan-only 边界；除非原文已经明确授权，否则不得把本文内容升级为 runtime behavior、endpoint、WebSocket schema、provider interface、Unity integration、OPC execution、audio generation/read、real speech、reference audio、`prompt_wav`、Git binary 或 Walla WEM touch。

This document keeps its docs-only / evidence-only / plan-only boundary. Unless the original document explicitly authorized it, its content must not be upgraded into runtime behavior, endpoint changes, WebSocket schema changes, provider-interface changes, Unity integration, OPC execution, audio generation/read, real speech, reference audio, `prompt_wav`, Git binaries, or Walla WEM touch.

### D. 后续 / Follow-up

后续 Debug Console 扩展应优先使用 slot/module pattern，并保持 small `debug.html` diff。

Future Debug Console extensions should prefer the slot/module pattern and keep `debug.html` diffs small.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `Debug Console surface debt audit and modularization plan` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `Debug Console surface debt audit and modularization plan`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：Debug Console 需要 extension slot / modularization seam，避免继续向 `debug.html` 追加业务逻辑；该计划不授权 runtime or schema changes。

The stable meaning of this document is that Debug Console needs an extension slot/modularization seam to avoid continuing to append business logic into `debug.html`; the plan does not authorize runtime or schema changes.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续 extension slot implementation 必须保持 read-only、inert by default 与 no network side effects。

The follow-up extension-slot implementation must remain read-only, inert by default, and free of network side effects.
