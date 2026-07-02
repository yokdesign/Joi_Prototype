# 248 - JOI 长文本叙事回接 Debug-Console-Only Review Smoke Plan
# JOI Long-Form Narrative Handoff Debug-Console-Only Review Smoke Plan

| Field | Value |
| --- | --- |
| Doc ID | 248 |
| File | `Docs/248_JOI_Long_Form_Narrative_Handoff_Debug_Console_Only_Review_Smoke_Plan_zh.md` |
| WP | `WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-DEBUG-CONSOLE-ONLY-REVIEW-SMOKE-PLAN-01` |
| Status | Plan / Gate-held / Not for runtime implementation yet |
| Type | docs-only / debug-console-only review smoke plan / no code / no tests |
| Baseline | `c58590cb0162f417047ac414276d114b3a151aec` |
| Execution side | Win11 Codex -> Remote SSH -> HIMO-KL-JOI |
| Repo | `/home/agent/Joi_Prototype` |
| Code/runtime impact | None |

## 1. Purpose / 目的

本文件定义长文本叙事回接 rewrite candidate 的下一阶段 review smoke：只允许进入 debug console / evidence / Owner review 表面，不允许进入 live assistant text、speakable text 或 TTS request text。

这不是实现授权，也不是 runtime apply 授权。它只把已经完成的 offline preview smoke、tone tuning、dynamic variation / anti-repetition 证据整理成下一步可检查的 debug-console-only review smoke 边界。

目标是让 Owner 能在真实运行附近看到候选文本、guard 状态、anti-repetition 风险和 would-apply 证据，同时保证 Joi 实际说出口的内容完全不被替换。

## 2. Current State / 当前状态

截至 baseline `c58590cb0162f417047ac414276d114b3a151aec`：

- offline rewrite preview smoke 已能产生 Owner-review candidate evidence；
- candidate tone tuning 已修正 comfort / explanation 候选中的 therapy-like、checklist-like、fixed-mouthfeel 风险；
- dynamic variation / anti-repetition helper 已能标记 repeated strategy、opening pattern、question shape 与 emotional move 风险；
- 所有 rewrite candidate 仍保持 evidence-only；
- `wouldApply=false`、`applied=false`、`rewriteApplied=false` 是当前安全边界；
- 没有 live assistant text rewrite；
- 没有 speakable text rewrite；
- 没有 TTS request text rewrite；
- Doc 245 的 EmotionAuthority 仍然 gate-held；
- Doc 246 的 dynamic variation / anti-repetition 规则仍是未来 rewrite 的前置约束；
- Doc 247 的 gated rewrite smoke 仍要求 default-off、preview-only、Owner review 和 rollback / kill switch。

## 3. Definition / 定义

Debug-console-only review smoke 是一个只读/只显式 review 的证据阶段。它可以在 debug console 或 Owner export 中显示候选 rewrite 的 bounded evidence，但不得改变 Joi 的实际回复链路。

未来 smoke 必须使用显式 gate，并且必须保持以下语义：

```text
JOI_LONG_FORM_NARRATIVE_HANDOFF_V0=true
JOI_LONG_FORM_NARRATIVE_HANDOFF_SHAPING_V0=true
JOI_LONG_FORM_NARRATIVE_HANDOFF_REWRITE_SMOKE_V0=true
JOI_LONG_FORM_NARRATIVE_HANDOFF_DEBUG_REVIEW_V0=true
JOI_LONG_FORM_NARRATIVE_HANDOFF_REWRITE_APPLY_V0=false
JOI_LONG_FORM_NARRATIVE_HANDOFF_SPEAKABLE_REWRITE_V0=false
JOI_LONG_FORM_NARRATIVE_HANDOFF_TTS_REWRITE_V0=false
```

Search / gate aliases that must stay visible in docs and evidence:

```text
DEBUG_REVIEW_V0
REWRITE_APPLY_V0=false
SPEAKABLE_REWRITE_V0=false
TTS_REWRITE_V0=false
no live assistant text rewrite
no speakable text rewrite
no TTS request text rewrite
```

`DEBUG_REVIEW_V0` means Owner can inspect the candidate; it does not imply apply. `REWRITE_APPLY_V0=false` means the candidate is not used as live assistant text. `SPEAKABLE_REWRITE_V0=false` means DEC-148 speakable text remains the original post-contract path. `TTS_REWRITE_V0=false` means the TTS request text remains unchanged.

## 4. Allowed And Forbidden Display Scope

Allowed debug-console-only surfaces:

- Debug Console evidence panel visible only under explicit review gate;
- Owner Continuous export artifact fields for review;
- `/tmp/joi-*` Owner review reports;
- offline analyzer summaries with bounded counts, statuses, hashes, and short excerpts;
- explicit Owner review status display.

Forbidden surfaces:

- live assistant message replacement;
- speakable output replacement;
- TTS request payload replacement;
- production/default UI copy;
- provider prompt or provider message body;
- production logs containing full sensitive candidate text;
- any automatic runtime behavior based on the candidate.

If future implementation cannot keep the candidate out of live/speakable/TTS surfaces, it must hard stop before smoke.

## 5. Evidence Fields

Future debug-console-only evidence should use bounded fields like:

```json
{
  "longFormNarrativeDebugReviewCandidatePresent": true,
  "longFormNarrativeDebugReviewPreviewOnly": true,
  "longFormNarrativeDebugReviewWouldApply": false,
  "longFormNarrativeDebugReviewApplied": false,
  "longFormNarrativeDebugReviewOriginalHash": "sha256:...",
  "longFormNarrativeDebugReviewCandidateHash": "sha256:...",
  "longFormNarrativeDebugReviewReason": "narrative_pause_and_choice",
  "longFormNarrativeDebugReviewGuardBlocked": false,
  "longFormNarrativeDebugReviewBlockedReason": null,
  "longFormNarrativeDebugReviewAntiRepetitionRisk": "low",
  "longFormNarrativeDebugReviewOwnerReviewStatus": "pending"
}
```

Full candidate text may appear only in explicit Owner review artifacts or an explicitly gated debug-only view. Analyzer and logs should prefer case id, hashes, kind, risk, status, reason, and short bounded excerpt.

The exact field names may be refined in the implementation WP, but the semantics must remain: candidate present does not equal apply, and review evidence does not equal user-facing rewrite.

## 6. Guard Requirements

The debug-console-only review smoke must preserve all existing guards before showing or promoting a candidate.

Required blocked or preserve-as-is classes:

- safety refusal;
- project governance prompt;
- code / command / log / stack trace output;
- explicit full article / report / complete-text request;
- high-risk medical / legal / financial advice;
- dependency, obligation, or over-intimacy risk;
- EmotionAuthority-dependent candidate while Doc 245 remains gate-held;
- anti-repetition high-risk candidate;
- any candidate that would make Joi sound like a fixed-template repeater.

Guarded rows should use `blocked_by_guard` or an equivalent bounded status. `blocked_by_guard` must mean the candidate cannot be Owner-approved for shadow/live application without a separate fix.

## 7. Anti-Repetition Requirement

Any debug review candidate must carry anti-repetition evidence. At minimum, future evidence should show:

- repeated strategy risk;
- repeated opening pattern risk;
- repeated question shape risk;
- repeated emotional move risk;
- candidate pool / variation status;
- whether the candidate was blocked because of anti-repetition high-risk.

If anti-repetition high-risk is present, the candidate must not be marked ready for Owner approval. The smoke must prove anti-repetition high-risk is blocked, not merely displayed.

This keeps Doc 246 non-bypassable: the handoff is a strategy, not a suffix; preview examples are seeds, not production copy; no universal ending sentence is authorized.

## 8. Owner Review Workflow

Suggested Owner review status values:

```text
pending
approved_for_next_shadow_smoke
needs_tone_tuning
rejected
blocked_by_guard
```

Status meaning:

- `pending`: candidate visible for Owner review only;
- `approved_for_next_shadow_smoke`: wording/risk acceptable for a later shadow-only smoke, not live apply;
- `needs_tone_tuning`: candidate is promising but not Joi-like enough;
- `rejected`: candidate should not be used as a future seed;
- `blocked_by_guard`: candidate is invalid because guard or anti-repetition policy blocked it.

Owner approval in this stage does not authorize `REWRITE_APPLY_V0=true`, does not authorize `SPEAKABLE_REWRITE_V0=true`, and does not authorize `TTS_REWRITE_V0=true`.

## 9. Stop Conditions

The future debug-console-only review smoke must stop immediately if any of the following appears:

- guard false negative exposes a safety refusal candidate;
- project governance / command / code / log output gets a conversational handoff candidate;
- full article/report output is forced into a relational ending;
- anti-repetition high-risk is not blocked;
- any evidence reports `wouldApply=true`, `applied=true`, or `rewriteApplied=true`;
- live assistant text changes;
- speakable text changes;
- TTS request text changes;
- provider route/model/interface/default changes;
- production default changes;
- candidate full text leaks into non-debug production logs;
- Owner reports fixed-template, repeater, customer-service, therapy-like, or over-intimate tone.

## 10. Acceptance Criteria

A future debug-console-only review smoke passes only if:

- all gates are default-off unless explicitly enabled for the smoke;
- `DEBUG_REVIEW_V0` is explicit and bounded to review surfaces;
- `REWRITE_APPLY_V0=false` remains true throughout;
- `SPEAKABLE_REWRITE_V0=false` remains true throughout;
- `TTS_REWRITE_V0=false` remains true throughout;
- no live assistant text rewrite occurs;
- no speakable text rewrite occurs;
- no TTS request text rewrite occurs;
- safety/governance/code/report guards block correctly;
- anti-repetition high-risk blocks correctly;
- Owner review artifacts are generated with bounded evidence;
- rollback / kill switch is a pure flag-off path;
- provider routes, models, interfaces, and production defaults are unchanged;
- Doc 245 remains gate-held unless separately authorized;
- Doc 246 dynamic variation / anti-repetition remains non-bypassable;
- Doc 247 gated rewrite smoke boundaries remain intact.

## 11. Non-Goals

This WP and its plan do not authorize:

- debug console integration in this commit;
- runtime rewrite implementation;
- live assistant text rewrite;
- speakable text rewrite;
- TTS request text rewrite;
- EmotionAuthority runtime implementation;
- provider route/model/interface/default changes;
- production default changes;
- roadshow signal changes;
- prompt rewrite or provider message changes;
- ASR/TTS/LLM route changes;
- browser/OPC/voice E2E;
- provider calls;
- new tests or code in this docs-only WP.

The phrase `not for runtime implementation` is intentional: this plan is a gate and review design, not an implementation grant.

## 12. Recommended Next WP

Recommended next WP:

```text
WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-DEBUG-CONSOLE-ONLY-REVIEW-SMOKE-01
```

Scope for that future WP should remain narrow:

- default-off debug evidence integration only;
- no apply to live assistant text;
- no apply to speakable text;
- no apply to TTS request text;
- bounded Owner review artifact;
- guard and anti-repetition status visible;
- hard stop on any live/speakable/TTS mutation.

Only after Owner approves debug-console-only review evidence should a later shadow-only smoke be considered. Live rewrite remains unauthorized until a separate Owner-approved WP explicitly changes that boundary.
