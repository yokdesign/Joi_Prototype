# 249 - JOI 长文本叙事回接治理收口交接
# JOI Long-Form Narrative Handoff Governance Closure Handoff

| Field | Value |
| --- | --- |
| Doc ID | 249 |
| File | `Docs/249_JOI_Long_Form_Narrative_Handoff_Governance_Closure_Handoff_zh.md` |
| WP | `WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-GOVERNANCE-CLOSURE-HANDOFF-01` |
| Status | Governance Closure / Handoff / Gate-held / No runtime implementation |
| Type | docs-only / governance closure handoff / no code / no tests |
| Baseline | `c1c20b82889f6b941b6f87b542e1991ec773a0b5` |
| Execution side | Win11 Codex -> Remote SSH -> HIMO-KL-JOI |
| Repo | `/home/agent/Joi_Prototype` |
| Code/runtime impact | None |

## 1. Purpose / 目的

本文件用于阶段性收口 long-form narrative handoff 治理线。它记录这条线已经推进到哪里、最高授权边界是什么，以及下一阶段如果继续，必须从哪里重新取得 Owner 授权。

This file closes the current long-form narrative handoff governance line for now. It records what has landed, the highest authorized boundary, and where any future Owner-authorized continuation must begin.

This is not an implementation plan. It does not authorize live rewrite, speakable rewrite, TTS request rewrite, provider/default changes, runtime prompt changes, or production default behavior change.

本文件不是 implementation plan，不授权 live rewrite，不授权 speakable/TTS rewrite，不授权 provider/default change，不授权 runtime prompt change，也不授权 production default change。

## 2. Completed Capabilities / 已完成能力

The long-form narrative handoff line has completed the following governance and evidence stages:

- problem definition: long-form replies feel like reading / article / customer service ending;
- conversational handoff decision under DEC-153 / Doc 242;
- fixtures and pure policy helper;
- runtime-adjacent eval gate;
- shaping gate;
- candidate quality model;
- text smoke;
- preview examples / Owner seeds;
- Owner tone tuning;
- dynamic variation / anti-repetition design in Doc 246;
- anti-repetition fixtures;
- gated rewrite smoke plan in Doc 247;
- offline rewrite preview smoke;
- offline candidate tone tuning;
- debug-console-only review smoke plan in Doc 248;
- debug-console-only review evidence implementation.

这意味着 Joi 已经可以识别长回复像读书、文章或客服收尾的问题，并在默认关闭的证据路径中生成 bounded candidate metadata、preview examples、dynamic variation / anti-repetition 判断、offline rewritten candidate，以及 debug / Owner evidence。

It does not mean Joi may apply the candidate to user-visible or spoken output.

## 3. Current Highest Authorized Boundary / 当前最高授权边界

Current highest authorized stage: debug / Owner evidence only.

当前最高授权只到 debug / Owner evidence。

Rewritten candidates may appear only in bounded review surfaces:

- debug console review evidence;
- Owner Continuous export;
- analyzer summary;
- `/tmp/joi-*` Owner review artifacts.

The rewritten candidate must not replace live assistant text.

The rewritten candidate must not replace speakable text.

The rewritten candidate must not replace TTS request text.

The rewritten candidate must not become production copy, prompt policy, provider input, or runtime default behavior.

rewritten candidate 不得替换 live assistant text，不得替换 speakable text，不得替换 TTS request text，也不得成为 production copy、prompt policy、provider input 或 runtime default behavior。

## 4. Current Flags And Evidence Semantics / 当前 flags 与 evidence 语义

The currently relevant gates and evidence semantics are:

```text
JOI_LONG_FORM_NARRATIVE_HANDOFF_V0
JOI_LONG_FORM_NARRATIVE_HANDOFF_SHAPING_V0
JOI_LONG_FORM_NARRATIVE_HANDOFF_REWRITE_SMOKE_V0
JOI_LONG_FORM_NARRATIVE_HANDOFF_DEBUG_REVIEW_V0
REWRITE_APPLY_V0=false
SPEAKABLE_REWRITE_V0=false
TTS_REWRITE_V0=false
```

Repo-visible implementation currently uses the long names for the first four gates. The short labels `REWRITE_APPLY_V0=false`, `SPEAKABLE_REWRITE_V0=false`, and `TTS_REWRITE_V0=false` remain governance semantics: apply, speakable rewrite, and TTS request rewrite stay disabled unless a separate Owner-authorized WP explicitly changes that boundary.

The following fields must remain false at this stage:

```text
wouldApply=false
applied=false
rewriteApplied=false
```

If future evidence shows any of these as true before a new Owner-authorized apply/shadow gate, that WP must HARD STOP.

## 5. Explicitly Not Authorized / 明确未授权事项

This closure does not authorize:

- no live assistant text rewrite;
- no speakable text rewrite;
- no TTS request text rewrite;
- no production default behavior change;
- no provider route/model/interface/default change;
- no runtime prompt change;
- no EmotionAuthority runtime implementation;
- no roadshow signal;
- no prompt-chain, memory, ASR, TTS, LLM, browser, or OPC behavior change.

本收口文档只记录治理边界，不提升任何运行时权限。

## 6. Guard Status / Guard 状态

The following classes must still block candidate promotion or preserve the original output:

- safety refusal;
- project governance prompt;
- code / command / log output;
- full article / report request;
- high-risk medical / legal / financial caution;
- dependency / intimacy risk;
- anti-repetition high-risk;
- EmotionAuthority gate-held.

Guarded rows should continue to use bounded statuses such as `blocked_by_guard`, plus hashes, case ids, risk fields, and ownerDecision. Guard failure is not a tone issue; it is a stop condition.

## 7. Anti-Repetition And Dynamic Variation Status / Anti-repetition 与动态变化状态

Preview examples are seeds, not production copy.

No universal ending sentence.

No fixed suffix.

No mechanical random pick.

No nearby repeated rhythm.

No repeated opening pattern.

No repeated question shape.

High anti-repetition risk blocks promotion.

Doc 246 remains non-bypassable: handoff is a strategy, not a suffix. Any future candidate must be context-sensitive, varied, and checked against recent handoff rhythm before it can move to a later review or shadow stage.

## 8. Debug Evidence Usage Rules / Debug evidence 使用规则

Debug evidence is for Owner review only.

Owner approval of debug evidence does not authorize live apply.

Complete sensitive text should not enter ordinary logs. Prefer hash, excerpt, case id, risk field, and ownerDecision.

Allowed review surfaces remain bounded and explicit:

- debug console evidence fields;
- Owner export evidence fields;
- offline analyzer summary;
- `/tmp/joi-*` Owner review artifacts.

Forbidden uses:

- using debug evidence as production copy;
- using a candidate as live assistant text;
- using a candidate as speakable text;
- using a candidate as TTS request text;
- letting candidate text flow into raw provider logs or ordinary production logs.

## 9. Next Gate / 下一阶段 gate

If Owner chooses to continue, the recommended next WP is:

```text
WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-NON-SPEAKING-TEXT-SHADOW-SMOKE-PLAN-01
```

That WP may only plan a non-speaking text shadow smoke:

- non-speaking text shadow smoke;
- not live visible;
- not speakable;
- not TTS;
- Owner review required;
- default-off;
- bounded evidence only.

An alternative next WP is:

```text
WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-GOVERNANCE-FINAL-REVIEW-01
```

That option lets Owner decide whether to pause the line rather than continue toward shadow review.

## 10. Stop Conditions / 停止条件

If any WP tries to directly enter live apply, HARD STOP.

If any WP tries to modify speakable/TTS rewrite, HARD STOP, unless there is dedicated Owner authorization for that exact gate.

If any WP touches provider/default/prompt, HARD STOP.

If Walla WEM appears staged / modified, HARD STOP.

Additional stop conditions:

- `wouldApply=true` before a separately authorized apply/shadow gate;
- `applied=true` before a separately authorized apply/shadow gate;
- `rewriteApplied=true` before a separately authorized apply/shadow gate;
- guard false negative on safety/governance/code/report output;
- anti-repetition high-risk not blocked;
- Doc 245 EmotionAuthority gate-held boundary bypassed;
- Doc 246/247/248 boundaries weakened without a separate Owner WP.

## 11. Recommended Owner Decision / 推荐 Owner 决策

Option A: pause the narrative handoff line here as governance-complete-for-now.

Option B: continue with non-speaking text shadow smoke plan, still no live/speakable/TTS rewrite.

Recommended default: Option A unless Owner wants to review more candidate behavior. If Owner chooses Option B, the next WP must remain non-speaking, not live visible, not speakable, not TTS, and Owner-review gated.

## 12. Owner Decision Addendum - Option A Selected / Owner 决策补遗 - 已选择 Option A

Status: Accepted

Date: 2026-07-02

Decision: Option A selected.

Owner 已选择 Option A：long-form narrative handoff 线在 debug / Owner evidence 阶段暂停，视为当前治理阶段完成。

Owner selected Option A: the long-form narrative handoff line is paused at debug / Owner evidence stage and is governance-complete-for-now.

不继续 non-speaking text shadow smoke，除非 Owner 未来另开单独 WP 并明确授权。

Do not proceed to non-speaking text shadow smoke unless Owner opens a separate future WP with explicit authorization.

后续工作回到 voice chain / product experience mainline。

Next recommended workstream: return to the voice chain / product experience mainline.

Current highest authorized stage:

```text
debug / Owner evidence only
```

Rewritten candidates may appear only in:

- debug console evidence;
- Owner review artifacts;
- analyzer / export summaries.

Rewritten candidates must not replace:

- live assistant text;
- speakable text;
- TTS request text.

This addendum does not authorize production default change, provider route/model/interface/default change, runtime prompt change, EmotionAuthority runtime implementation, roadshow signal, live apply, speakable rewrite, or TTS request rewrite.

本补遗不授权 production default change、provider route/model/interface/default change、runtime prompt change、EmotionAuthority runtime implementation、roadshow signal、live apply、speakable rewrite 或 TTS request rewrite。

## 13. Closure Statement / 收口声明

This document closes the current long-form narrative handoff governance bundle at debug/Owner evidence. The line has enough evidence structure to avoid confusing candidates with production behavior, but it does not yet have authorization to affect what Joi says, what Joi speaks, or what TTS receives.

Any future worker must treat Doc 249 as the handoff boundary: debug evidence is review material, not production rewrite.
