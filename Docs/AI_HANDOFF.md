# AI_HANDOFF.md

## Current Project Stage

Joi is entering Phase 2 P0.

Phase 1 Freeze Candidate has established the core architecture, safety boundary, memory architecture, routing model, state machine, workspace topology, demo script, and implementation checklist.

**Current snapshot (reconciled 2026-06-02):** release line is at **v0.19.0** with a large unreleased voice/governance wave (Docs 52–77, DEC-078 MTRS File Writer, DEC-079 Voice Runtime Integration). The active engineering thread is the **local open-source voice track**: a CosyVoice3 canonical JOI Mandarin-female voice v1 is locked (Route B designed-synthetic, OPC 4×4090), and DEC-079 phases its integration into the 8891 runtime TTS path (Phase B canned playback already audible in `public/debug.html`; Phase A realtime is kickoff-gated). himo-tui Phase 1–4A landed (Phase 4A paused; 4B/5 queued). MTRS + Rehearsal Operator Panel landed. Test baseline **2336 passed | 2 skipped** (reconciled 2026-06-07 via gate verify). Note: the micro-response governance wave has since advanced through Docs 78–131 and DEC-080…DEC-112; always re-derive current facts from `WORKING_ON.md` + `scripts/joi-session-brief.sh` — this paragraph is a dated snapshot, not live state.





## Long-Form Narrative Handoff Governance Closure

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-GOVERNANCE-CLOSURE-HANDOFF-01` is REVIEW READY / NO_COMMIT on baseline `c1c20b82889f6b941b6f87b542e1991ec773a0b5`. It adds Doc 249: `Docs/249_JOI_Long_Form_Narrative_Handoff_Governance_Closure_Handoff_zh.md`.

Long-form narrative handoff governance is closed at debug/Owner evidence stage. The highest authorized boundary remains evidence only: rewritten candidates may appear in debug console, Owner export, analyzer summary, and `/tmp` review artifacts, but they are not production copy and must not be treated as production rewrite.

Do not treat rewritten candidates as production copy. Do not apply rewrite to live assistant text, speakable text, or TTS request text. `wouldApply=false`, `applied=false`, and `rewriteApplied=false` remain mandatory at this stage. Preview examples are seeds, not fixed suffixes or universal ending sentences.

Owner selected Option A for the long-form narrative handoff line. This line is paused at debug/Owner evidence stage and is governance-complete-for-now. Do not proceed to non-speaking text shadow smoke, live assistant text rewrite, speakable rewrite, or TTS request rewrite without a new explicit Owner authorization. Next work should return to the voice chain / product experience mainline.

No live output rewrite, speakable rewrite, TTS request rewrite, provider/default change, runtime prompt change, EmotionAuthority runtime implementation, roadshow signal, Doc 245 advancement, or Doc 246/247/248 change is authorized by this closure handoff or the Option A addendum. This WP is docs-only. It changes no `src/**`, `tests/**`, `public/**`, or `scripts/**`; does not run runtime/browser/OPC E2E; does not call `/recognize`, `/synthesize`, or `/stream_synthesize`; changes no provider route/model/interface/default or production default; touches no `.env`, secrets, persistent tunnels, Gemma tmux, stage/commit/push, or Walla WEM.

## Long-Form Narrative Handoff Debug-Console-Only Review Smoke

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-DEBUG-CONSOLE-ONLY-REVIEW-SMOKE-01` is REVIEW READY / NO_COMMIT on baseline `bfbc526f565b0de79b67f2e894c22a90cd8e3add`. It implements the Doc 248 debug-console-only Owner review smoke as default-off evidence integration.

New gates are `JOI_LONG_FORM_NARRATIVE_HANDOFF_REWRITE_SMOKE_V0` and `JOI_LONG_FORM_NARRATIVE_HANDOFF_DEBUG_REVIEW_V0`. Runtime debug-review evidence appears only when the existing eval/shaping gates plus both new review gates are explicitly enabled. The evidence maps the existing offline rewrite preview helper into bounded `longFormNarrativeDebugReview*` responseTiming fields: candidate presence, preview-only state, original/candidate hashes, bounded candidate preview, reason, anti-repetition risk, guard/block reason, ownerDecision, and explicit false rewrite/apply flags.

Owner Continuous export and `scripts/debug/analyzeOwnerVoiceLatencyExport.mjs` surface debug-review candidate counts, guard-blocked counts, anti-repetition high-risk blocked counts, and ownerDecision counts. The browser/analyzer evidence remains bounded; complete candidate text is reserved for explicit Owner review artifacts. `longFormNarrativeDebugReviewWouldApply=false`, `longFormNarrativeDebugReviewApplied=false`, `longFormNarrativeDebugReviewRewriteApplied=false`, and `rewriteApplied=false` remain hard false.

This WP does not rewrite live assistant text, speakable text, or TTS request text. It does not change provider route/model/interface/defaults, production defaults, Doc 245/246/247/248, runtime prompts, TTS/ASR/LLM providers, EmotionAuthority, `.env`, secrets, persistent tunnels, Gemma tmux, or Walla WEM. It did not run runtime/browser/OPC E2E and did not call `/recognize`, `/synthesize`, or `/stream_synthesize`.

## Long-Form Narrative Handoff Debug-Console-Only Review Smoke Plan

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-DEBUG-CONSOLE-ONLY-REVIEW-SMOKE-PLAN-01` is REVIEW READY / NO_COMMIT on baseline `c58590cb0162f417047ac414276d114b3a151aec`. It adds Doc 248: `Docs/248_JOI_Long_Form_Narrative_Handoff_Debug_Console_Only_Review_Smoke_Plan_zh.md`.

Doc 248 defines the next safe review step after the offline rewrite preview smoke and tone tuning. The future smoke is debug-console-only: rewrite candidates may be visible only in debug/evidence/Owner review surfaces, never as live assistant text, speakable text, or TTS request text. The required gate posture is `JOI_LONG_FORM_NARRATIVE_HANDOFF_DEBUG_REVIEW_V0=true` only for review, with `REWRITE_APPLY_V0=false`, `SPEAKABLE_REWRITE_V0=false`, and `TTS_REWRITE_V0=false`.

Allowed future surfaces are bounded debug console evidence, Owner-only export artifacts, `/tmp/joi-*` review reports, and analyzer summaries. Forbidden surfaces are user-visible assistant reply replacement, speakable output, TTS request payload, production UI copy, provider prompts/messages, and production logs containing full sensitive candidate text. Owner review status values include `pending`, `approved_for_next_shadow_smoke`, `needs_tone_tuning`, `rejected`, and `blocked_by_guard`; Owner approval of a debug-console candidate does not authorize live apply.

Safety refusal, project governance prompt, code/command/log, full article/report, explicit complete-text, high-risk advice, dependency/intimacy, EmotionAuthority, and anti-repetition high-risk cases must remain blocked before any later shadow/live path is considered. This WP is docs-only and not for runtime implementation: it changes no `src/**`, `tests/**`, `public/**`, or `scripts/**`; runs no runtime/browser/OPC E2E; calls no `/recognize`, `/synthesize`, or `/stream_synthesize`; changes no provider route/model/interface/default or production default; touches no `.env`, secrets, persistent tunnels, Gemma tmux, stage/commit/push, or Walla WEM.

## Long-Form Narrative Handoff Offline Rewrite Candidate Tone Tuning

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-OFFLINE-REWRITE-CANDIDATE-TONE-TUNING-01` is REVIEW READY / NO_COMMIT on baseline `27eab39999858d0c4112fd87673b6837b20b4bb0`. It follows the report-only tone review and tunes only the offline Owner-review rewrite preview candidates.

The Comfort candidate no longer uses the old therapy-like fixed phrasing `不用马上处理成任务。你可以缓一口气，想说一点也可以，不说也没关系。`; it now keeps a low-pressure handoff while reducing checklist/task framing and dependency/intimacy risk. The Explanation candidate also avoids the repeated `继续拆下去 / 慢慢理解` mouthfeel while keeping an understanding-check direction.

TDD RED was observed first against the old candidate strings, then the focused offline rewrite preview suite passed. The helper still returns preview evidence only: `longFormNarrativeRewriteSmokePreviewOnly=true`, `longFormNarrativeRewriteSmokeWouldApply=false`, `longFormNarrativeRewriteSmokeApplied=false`, and `rewriteApplied=false`. It does not rewrite live assistant text, speakable text, or TTS request text.

This WP does not touch runtime/orchestrator/debug UI/provider paths, does not change provider route/model/interface/default or production default, does not implement EmotionAuthority, does not modify Docs 245/246/247, does not run runtime/browser/OPC E2E, does not call `/recognize`, `/synthesize`, or `/stream_synthesize`, touches no `.env` or secrets, touches no persistent tunnels/Gemma tmux, does not stage/commit/push, and leaves Walla WEM unread and untouched.

## Long-Form Narrative Handoff Offline Rewrite Preview Smoke

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-OFFLINE-REWRITE-PREVIEW-SMOKE-01` is REVIEW READY / NO_COMMIT on baseline `c8c0532afca7632ba02a06422676d3e3b762da83`. It follows Doc 247 by adding an offline-only preview smoke path before any live rewrite can be considered.

The pure helper `evaluateLongFormNarrativeHandoffOfflineRewritePreviewSmoke()` consumes existing shaping-gate metadata plus optional dynamic-variation evidence and returns bounded owner-review fields only: preview candidate presence, preview-only/apply/applied flags, source, original/candidate hashes, candidate text, guard-blocked reason, and anti-repetition risk. It never returns `speakableText`, `ttsRequestText`, `replacementText`, or any live output replacement field.

The fixture suite covers Story, Explanation, Comfort, Playful, good handoff no-candidate, forbidden-output guards, anti-repetition high-risk blocking, and preview-not-production-copy. TDD RED was observed first on the missing offline preview helper; the implementation remains isolated from runtime/orchestrator/debug UI.

This WP does not rewrite live assistant text, speakable text, or TTS request text, and keeps `rewriteApplied=false`. It does not run runtime/browser/OPC E2E, does not call `/recognize`, `/synthesize`, or `/stream_synthesize`, changes no provider route/model/interface/default or production default, does not implement EmotionAuthority, does not modify Docs 245/246/247, touches no `.env` or secrets, touches no persistent tunnels/Gemma tmux, does not stage/commit/push, and leaves Walla WEM unread and untouched.

## Long-Form Narrative Handoff Gated Rewrite Smoke Plan

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-GATED-REWRITE-SMOKE-PLAN-01` is REVIEW READY / NO_COMMIT on baseline `3cd7ea57f1830f8d88c0207d6599a42b4b130873`. It adds Doc 247: `Docs/247_JOI_Long_Form_Narrative_Handoff_Gated_Rewrite_Smoke_Plan_zh.md`.

Doc 247 defines a future default-off gated rewrite smoke path for long-form narrative handoff, but it does not authorize runtime rewrite. `REWRITE_SMOKE_V0` is preview-only: it may produce rewrite candidates, hashes, anti-repetition risk, guard decisions, and Owner review artifacts under `/tmp/joi-*`. `REWRITE_APPLY_V0=false` means no live output rewrite, no speakable text rewrite, and no TTS request text rewrite.

The plan makes Doc 246 non-bypassable for any future rewrite smoke: handoff is a strategy, not a suffix; preview examples are seeds, not production copy; no universal ending sentence; no mechanical random pick; anti-repetition and context-sensitive variation are required before any apply path. Safety refusal, project governance prompt, code/command/log, full article/report, explicit complete-text, high-risk advice, dependency/intimacy, and EmotionAuthority gates must block or preserve output as appropriate.

This WP is docs-only. It changes no `src/**`, `tests/**`, `public/**`, or `scripts/**`; does not run runtime/browser/OPC E2E; does not call `/recognize`, `/synthesize`, or `/stream_synthesize`; changes no provider route/model/interface/default or production default; does not implement EmotionAuthority; keeps Doc 245 gate-held and Doc 246 unchanged; touches no `.env`, secrets, persistent tunnels, Gemma tmux, stage/commit/push, or Walla WEM. Recommended next: `WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-OFFLINE-REWRITE-PREVIEW-SMOKE-01`.

## Long-Form Narrative Handoff Dynamic Variation Fixtures

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-DYNAMIC-VARIATION-FIXTURES-01` is REVIEW READY / NO_COMMIT on baseline `1a61693cfe2c7ec4886c405e56592ffb62734661`. It turns Doc 246 into offline fixtures and a pure helper before any future gated live rewrite is considered.

The new helper `evaluateLongFormNarrativeHandoffDynamicVariation()` consumes existing shaping candidate metadata only. It fingerprints each candidate rhythm as bounded `openingPattern`, `questionShape`, and `emotionalMove`, counts candidate turns, and flags nearby repeated strategy/opening/question-shape/emotional-move risk. It also records whether preview examples collapse into a single mechanical seed or contain universal assistant endings. It does not generate or apply user-visible text.

The fixture suite covers repeated story handoff risk, story-then-comfort variation, repeated article-like explanation risk, repeated low-pressure comfort risk, repeated playful mouthfeel risk, mixed story -> explanation -> comfort -> playful variation, guard no-candidate sequence, and preview seed not production copy. TDD RED was observed first on missing `evaluateLongFormNarrativeHandoffDynamicVariation`; after adding the pure helper, the focused dynamic variation suite passed.

This WP remains offline-only. It does not wire into runtime/orchestrator decision flow, does not rewrite live assistant text, does not rewrite speakable text, does not rewrite TTS request text, and keeps `rewriteApplied=false`. Preview examples remain seeds only. No provider route/model/interface/default change, production default change, EmotionAuthority runtime implementation, Doc 245 advancement, Doc 246 edit, runtime/browser/OPC E2E, provider calls, `.env`/secret touch, persistent tunnel/Gemma tmux action, stage/commit/push, or Walla WEM touch occurred. Recommended next: Owner review/landing, then a separate gated implementation design only if fixtures remain acceptable.

## Long-Form Narrative Handoff Dynamic Variation Anti-Repetition Design

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-DYNAMIC-VARIATION-ANTI-REPETITION-DESIGN-01` is REVIEW READY / NO_COMMIT on baseline `54d3eb6d7be3218a956ddf1e5ad650207360df52`. It adds Doc 246: `Docs/246_JOI_Long_Form_Narrative_Handoff_Dynamic_Variation_Anti_Repetition_Design_zh.md`.

The design rule is: 长回复回接是一种策略，不是一句后缀. Future shaping must treat long-form narrative handoff as dynamic variation plus anti-repetition, not as a fixed suffix or a reusable production sentence. Preview examples are seeds, not production copy, not fixed suffix, and no universal ending sentence.

Doc 246 defines required future runtime ingredients before any live replacement can be authorized: recent handoff memory, candidate pools, semantic distance checks, scenario-sensitive selection, user-state-sensitive intimacy/pressure control, safety and explicit-report guards, and evidence for repeated-ending risk. The future helper may propose candidate classes, but no live output rewrite, no speakable text rewrite, and no TTS request text rewrite are authorized by this WP.

This remains docs-only and not for runtime implementation. It does not modify `src/**`, `tests/**`, `public/**`, or `scripts/**`; does not advance Doc 245 / EmotionAuthority into runtime; does not change provider route/model/interface/default or production defaults; does not run runtime/browser/OPC E2E; does not call `/recognize`, `/synthesize`, or `/stream_synthesize`; touches no `.env`, secrets, persistent tunnels, Gemma tmux, or Walla WEM; and does not stage/commit/push. Recommended next WP: `WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-DYNAMIC-VARIATION-FIXTURES-01`.



## Long-Form Narrative Handoff Preview Tone Tuning Owner

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-PREVIEW-TONE-TUNING-OWNER-01` is REVIEW READY / NO_COMMIT on baseline `db92c8b5065296984b072a86f18433246e33a01f`. It tunes the landed preview examples after Owner review clarified that preview seeds may be acceptable only if they do not train Joi into fixed, repeated endings.

The helper still returns `longFormNarrativeHandoffProposedEndingPreviewExamples: readonly string[]` and still treats the examples as Owner-review seeds only. Each candidate kind keeps three examples, but the wording now avoids repeated `先` / `我先` openings and meta-template phrases such as `说得更像聊天`, `不一本正经`, `公式化结尾`, and `皮一点`; it also avoids customer-service closure, article-ending tone, over-intimacy, dependency wording, over-promising, and therapist/checklist language.

This remains evidence-only and preview-only. It does not apply response shaping, does not rewrite live assistant text, does not rewrite speakable text, does not rewrite TTS request text, and keeps `rewriteApplied=false` on every path. It does not implement EmotionAuthority, does not advance Doc 245 beyond gate-held research, does not run runtime/browser/OPC E2E, does not call `/recognize`, `/synthesize`, or `/stream_synthesize`, touches no `.env` or secrets, changes no provider route/model/interface/default, touches no persistent tunnels/Gemma tmux, does not stage/commit/push, and leaves Walla WEM unread and untouched.

## Long-Form Narrative Handoff Shaping Candidate Preview Text

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-SHAPING-CANDIDATE-PREVIEW-TEXT-01` is REVISED REVIEW READY / NO_COMMIT on baseline `4e3265bb4ae7f0cb03b6d6a53fe076256dee2169`. Owner review held landing because a single proposed ending per kind could be mistaken for a fixed reusable user-facing suffix.

The corrected principle is: long-form narrative handoff is a strategy, not a fixed suffix. The shaping helper now returns `longFormNarrativeHandoffProposedEndingPreviewExamples: readonly string[]`. Candidate paths with `wouldRewrite=true` receive multiple bounded owner-review seed examples by `proposedEndingKind`; policy-ok, disabled, and forbidden-output guard paths return `[]`. These examples are explicitly not production copy, not a universal ending sentence, and not a sentence family to replay verbatim. Any future gated rewrite must be context-sensitive and separately authorized.

TDD RED was observed first on the old single-preview field and missing examples. The revised text-smoke suite proves candidate examples are non-empty and unique for bad story, article-like explanation, comfort advice list, and playful generic closure, while good conversational samples and guards for short confirmation, code/command, full article/report, safety refusal, and project governance return an empty examples array. Tests also assert that no `longFormNarrativeHandoffProposedEndingPreview`, `replacementText`, `speakableText`, `ttsRequestText`, `productionSuffixText`, or `finalProductCopy` field is emitted.

This remains evidence-only. It does not apply response shaping, does not rewrite live assistant text, does not rewrite speakable text, does not rewrite TTS request text, and keeps `rewriteApplied=false` on every path. It does not implement EmotionAuthority and does not advance Doc 245 beyond gate-held research. It does not run runtime/browser/OPC E2E, does not call `/recognize`, `/synthesize`, or `/stream_synthesize`, touches no `.env` or secrets, changes no provider route/model/interface/default, touches no persistent tunnels/Gemma tmux, does not stage/commit/push, and leaves Walla WEM unread and untouched.

## Long-Form Narrative Handoff Text Smoke

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-TEXT-SMOKE-01` is REVIEW READY / NO_COMMIT on baseline `60737d984f0960ba9554f142e1e1e4bb9d203360`. It resumes after the root-space untracked quarantine cleanup and adds offline text-smoke coverage for the long-form narrative handoff shaping candidate path.

The new fixture suite covers twelve Owner-requested categories: `story_like_reading_bad`, `story_handoff_good`, `explanation_article_like_bad`, `explanation_conversational_good`, `comfort_advice_list_bad`, `comfort_low_pressure_good`, `playful_customer_service_bad`, `short_confirmation_guard`, `code_or_command_guard`, `full_article_or_report_guard`, `safety_refusal_guard`, and `project_governance_prompt_guard`. Candidate-quality assertions cover specific `proposedEndingKind`, `proposedAction`, `candidateTone`, `candidateRisk`, `wouldRewrite`, and `rewriteApplied=false` behavior.

TDD RED was observed first: safety refusal text was incorrectly shaped as a comfort candidate, and project governance text was incorrectly shaped as a relational re-entry candidate. The minimal helper change adds forbidden-output guards for safety refusals and project governance prompts. Full article/report output remains guarded with `candidateRisk=high`; safety refusal now also records `candidateRisk=high`; project governance prompt remains `candidateRisk=not_applicable`.

This WP remains candidate/evidence only. It does not apply response shaping, does not rewrite live assistant text, does not rewrite speakable text, does not rewrite TTS request text, and keeps both `JOI_LONG_FORM_NARRATIVE_HANDOFF_V0` and `JOI_LONG_FORM_NARRATIVE_HANDOFF_SHAPING_V0` default-off. It does not implement EmotionAuthority and does not advance Doc 245 beyond gate-held research. It does not run runtime/browser/OPC E2E, does not call `/recognize`, `/synthesize`, or `/stream_synthesize`, touches no `.env` or secrets, changes no provider route/model/interface/default, touches no persistent tunnels/Gemma tmux, does not stage/commit/push, and leaves Walla WEM unread and untouched.


## Bounded Affective Self-State Research Record

`WP-JOI-BOUNDED-AFFECTIVE-SELF-STATE-RESEARCH-RECORD-01` is REVIEW READY / NO_COMMIT on baseline `7fadd19d814a313e85182e4aa224ade877df9525`. It adds Doc 245: `Docs/245_JOI_Bounded_Affective_Self_State_Research_zh.md`.

Bounded Affective Self-State is a research record only. Do not implement EmotionAuthority before the voice-chain completion gate and explicit Owner authorization. The preserved conclusion is: JOI may have bounded system affect, but JOI must not use her affect to solicit, control, retain, or create obligation for the user.

The record is gate-held and not for runtime implementation yet. It does not authorize changes to `duplexOrchestrator`, TTS providers, browser queue, prompt main chain, provider routes/models/interfaces/defaults, production defaults, emotion state machine, roadshow signal, frozen paths, persistent tunnels, or Gemma tmux. It also does not authorize runtime/browser/OPC E2E or provider calls (`/recognize`, `/synthesize`, `/stream_synthesize`).

Recommended next after landing: keep this as future Emotion Authority input until voice-chain completion is stable; then open a separate evaluation WP before any runtime design or implementation.

## Long-Form Narrative Handoff Shaping Fixtures 02

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-SHAPING-FIXTURES-02` is REVIEW READY / NO_COMMIT on baseline `d0437e868ba00c1dab2eea7d0eecc43254467272`. It follows the landed shaping gate by expanding offline fixtures and bounded candidate-quality evidence before any live output rewrite is considered.

The shaping result remains evidence-only: `rewriteApplied=false` for every path, and runtime assistant text, speakable text, and TTS request text are unchanged. Candidate metadata now distinguishes mode-specific proposed ending/action classes plus bounded `candidateTone` and `candidateRisk` fields. Story task-completion endings map to `narrative_pause_and_choice` / `soften_task_completion_ending` with warm low-risk evidence; article-like explanations map to `understanding_check` / `split_article_like_monologue`; comfort advice-list endings map to `comfort_low_pressure_handoff` / `add_low_pressure_continue_choice`; playful generic closures map to `playful_light_handoff` / `replace_generic_assistant_ending`.

Guarded no-candidate paths now cover short confirmations, code/command-like output, and explicit full-article/report requests. The explicit article/report guard records `candidateRisk=high` while preserving `proposedAction=preserve_as_is`. Owner Continuous responseTiming, debug timeline export, and `scripts/debug/analyzeOwnerVoiceLatencyExport.mjs` surface the new candidate-quality fields without raw prompt, raw memory, provider body, raw audio, PCM, base64, or blob leakage.

This WP does not perform live output rewrite, speakable text rewrite, response shaping application, prompt changes, provider route/model/interface/default changes, or production default behavior changes. It does not run runtime/browser/OPC E2E, does not call `/recognize`, `/synthesize`, or `/stream_synthesize`, touches no `.env` or secrets, touches no persistent tunnels/Gemma tmux, does not stage/commit/push, and leaves Walla WEM unread and untouched. Recommended next after landing: an Owner-authorized text-smoke or later live shaping WP only after these candidate-quality fixtures land.

## Long-Form Narrative Handoff Shaping Gate

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-SHAPING-GATE-01` is REVIEW READY / NO_COMMIT on baseline `8ddf2b38f3c63ff749bf3a31e5d0aaf5af2b74c9`. It implements the Doc 244 recommendation as a separate default-off runtime evidence gate: `JOI_LONG_FORM_NARRATIVE_HANDOFF_SHAPING_V0=false`.

The existing `JOI_LONG_FORM_NARRATIVE_HANDOFF_V0` eval gate remains warning-only. With shaping disabled, runtime assistant text, speakable text, and TTS request text remain byte-for-byte unchanged and no shaping candidate is emitted. With eval enabled but shaping disabled, the system may record existing DEC-153 warning evidence but still emits no candidate and applies no rewrite. With both gates enabled, the orchestrator can record bounded candidate metadata only: candidate presence, mode, reason, SHA-256 original text hash, proposed ending kind, proposed action, `wouldRewrite`, and `rewriteApplied=false`.

The shaping helper refuses to produce candidates for forbidden output classes such as code/command-like output, explicit article/report/debug output, empty text, or policy-clean short answers. Candidate fields are surfaced through `responseTiming`, Owner Continuous export, the debug UI timeline, and `scripts/debug/analyzeOwnerVoiceLatencyExport.mjs`. The offline analyzer adds bounded candidate counts and action counts; it does not print raw prompts, raw memory, provider bodies, raw audio, PCM, base64, or blobs.

This WP intentionally does not perform live output rewrite, speakable text rewrite, response shaping application, prompt changes, provider route/model/interface/default changes, or production default behavior changes. It does not run runtime/browser/OPC E2E, does not call `/recognize`, `/synthesize`, or `/stream_synthesize`, touches no `.env` or secrets, touches no persistent tunnels/Gemma tmux, does not stage/commit/push, and leaves Walla WEM unread and untouched. Recommended next after landing: a narrow fixtures/text-smoke WP that exercises candidate evidence before any Owner-authorized live shaping smoke.

## Long-Form Narrative Handoff Response Shaping Plan

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-RESPONSE-SHAPING-PLAN-01` is REVIEW READY / NO_COMMIT on baseline `d0bf657a0276a1923e232ef28722c29b57917d3d`. It adds Doc 244: `Docs/244_JOI_Long_Form_Narrative_Handoff_Response_Shaping_Plan_zh.md`.

The plan recommends not changing the global runtime prompt as the first step. Keep the landed `JOI_LONG_FORM_NARRATIVE_HANDOFF_V0` path as warning-only evidence, then add a separate default-off future gate `JOI_LONG_FORM_NARRATIVE_HANDOFF_SHAPING_V0=false`. Future shaping should first generate bounded candidate evidence only; replacement of live text should require a separate implementation WP and must rerun the shaped text through DEC-148 Speakable Output Contract before first-speakable/final TTS handoff.

Doc 244 compares six shaping points: eval-only, LLM prompt policy, post-LLM text rewrite, orchestrator response shaping, speakable output contract enforcement, and deliveryIntent / long-form mode specific shaping. Recommendation: staged gated orchestrator/helper-level shaping with deliveryIntent/mode input, not global prompt changes and not speakable-contract hard rewriting. Short confirmations, safety refusals, system errors, factual short answers, code/command output, explicit article/report requests, and debug/analyzer output must not be shaped.

Recommended next WP after landing: `WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-SHAPING-GATE-01`, followed by fixtures, text smoke, and only later an Owner-authorized live smoke. This current WP is docs-only; it changes no `src/**`, `public/**`, or `tests/**`, does not run runtime/browser/OPC E2E, does not call `/recognize`, `/synthesize`, or `/stream_synthesize`, changes no provider route/model/interface/default, touches no `.env` or secrets, touches no persistent tunnels/Gemma tmux, and leaves Walla WEM unread and untouched.

## Long-Form Narrative Handoff Runtime Eval Gate

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-RUNTIME-EVAL-GATE-01` is REVIEW READY / NO_COMMIT on baseline `1b8562b9aefc4986f036427871235ec9a5155bb4`. It wires the landed DEC-153 helper into runtime-adjacent evidence only, behind default-off `JOI_LONG_FORM_NARRATIVE_HANDOFF_V0`.

When enabled, the orchestrator evaluates post-contract assistant text with `evaluateLongFormNarrativeHandoffPolicy()` and records bounded `responseTiming` fields for mode, policy status, warning classes, relational re-entry, task-completion endings, article-like structure, reading-risk signal, and monologue/sentence metrics. Owner Continuous export and the offline latency analyzer surface the same bounded fields. The gate does not rewrite LLM text, does not change assistant text, does not change TTS request text, and does not change heard output or provider routes/models/interfaces/defaults.

Recommended next after landing is a separate Owner E2E or response-shaping WP only if the warning evidence proves useful. This WP does not run runtime/browser/OPC E2E, does not call `/recognize`, `/synthesize`, or `/stream_synthesize`, touches no `.env` or secrets, touches no persistent tunnels/Gemma tmux, and leaves Walla WEM unread and untouched.

## Long-Form Narrative Handoff Runtime Integration Plan

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-RUNTIME-INTEGRATION-PLAN-01` is REVIEW READY / NO_COMMIT on baseline `647e7c5bd38a98b989346a93cd1f96f17304d654`. It adds Doc 243: `Docs/243_JOI_Long_Form_Narrative_Handoff_Runtime_Integration_Plan_zh.md`.

The plan answers how the landed DEC-153 helper should enter live voice without breaking speakable safety or first-speakable streaming behavior. Recommendation: do not wire `evaluateLongFormNarrativeHandoffPolicy()` directly into live text rewriting. Keep the helper as offline contract first, then add default-off `JOI_LONG_FORM_NARRATIVE_HANDOFF_V0` runtime evaluation that only emits bounded warnings/evidence. Only a later, separately authorized WP should enable gated response shaping; prompt policy changes come even later.

Doc 243 compares five integration points: offline analyzer / QA contract, speakable output contract, orchestrator response shaping, LLM system prompt / prompt policy, and `deliveryIntent` / long-form mode detector. It recommends a phased path: warning-only evidence, detector evidence, response shaping for explicit Story / Explanation / Comfort / Playful long-form scenes, then Owner live smoke. Production default remains unchanged.

Recommended next WP after landing: `WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-RUNTIME-EVAL-GATE-01`. This current WP is docs-only; it changes no `src/**`, `public/**`, or `tests/**`, does not run runtime/browser/OPC E2E, does not call `/recognize`, `/synthesize`, or `/stream_synthesize`, changes no provider route/model/interface/default, touches no `.env` or secrets, touches no persistent tunnels/Gemma tmux, and leaves Walla WEM unread and untouched.

## Long-Form Narrative Handoff Implementation

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-IMPLEMENT-01` is REVIEW READY / NO_COMMIT on baseline `f5126f1a73c2c806b6ed61e717762464e394fa28`. It follows the landed fixtures commit `f5126f1` and turns DEC-153 from test-local fixture heuristics into a pure offline voice policy helper: `src/voice/longFormNarrativeHandoff.ts`.

The helper exports `LONG_FORM_NARRATIVE_HANDOFF_POLICY_VERSION = dec-153-v0`, `evaluateLongFormNarrativeHandoffPolicy()`, and bounded result fields for `storyConversationalHandoffPresent`, `longFormRelationalReentryPresent`, `endingReturnsToUser`, `genericAssistantEndingDetected`, `articleLikeStructureDetected`, `ownerUxFeelsLikeReadingRisk`, `ownerUxFeelsConversationalSignal`, `softOpeningPresent`, `emotionalClosurePresent`, `lowPressureContinuationInvitationPresent`, `maxContinuousMonologueSentenceCount`, `speakableSentenceLengthP95`, `detectedBadPatterns`, and `detectedGoodPatterns`.

The existing fixtures now delegate to the source helper, so Story / Explanation / Comfort / Playful / Narrative Ending tests constrain actual policy code. TDD RED was observed first with the helper missing; after adding the pure helper, the focused fixture suite passed. This WP intentionally does not wire the helper into runtime prompts or orchestrator behavior. It changes no ASR/TTS/LLM provider route, model, interface, default, production behavior, `.env`, secrets, persistent tunnels, Gemma tmux, or Walla WEM; it does not run runtime/browser/OPC E2E or call `/recognize`, `/synthesize`, or `/stream_synthesize`.

Recommended next after landing: a separate, explicitly authorized runtime integration WP if Owner wants this policy to shape live LLM output; otherwise keep it as an offline contract for future prompt / response-shaping work.

## Long-Form Narrative Handoff Fixtures

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-FIXTURES-01` is REVIEW READY / NO_COMMIT on baseline `e07815ca0c371b1114cb04be0cf6762073f9e2df`. It follows Doc 242 / `DEC-153_LONG_FORM_NARRATIVE_CONVERSATIONAL_HANDOFF` and turns the policy into offline fixtures plus contract tests before any prompt/runtime implementation work.

The new fixture module covers Story, Explanation, Comfort, Playful, and Narrative Ending cases. Good fixtures must end with relational re-entry instead of task completion; bad fixtures intentionally model `故事结束`, article-like `首先/其次/最后`, and generic assistant endings such as `如果你还有其他问题，请随时问我`. The evaluator emits bounded, non-provider evidence only: `storyConversationalHandoffPresent`, `longFormRelationalReentryPresent`, `endingReturnsToUser`, `genericAssistantEndingDetected`, `articleLikeStructureDetected`, `ownerUxFeelsLikeReadingRisk`, `ownerUxFeelsConversationalSignal`, `softOpeningPresent`, `emotionalClosurePresent`, `lowPressureContinuationInvitationPresent`, `maxContinuousMonologueSentenceCount`, `speakableSentenceLengthP95`, `detectedBadPatterns`, and `detectedGoodPatterns`.

TDD RED was observed first with missing relational re-entry expectations, then the focused fixture suite passed. This WP does not modify runtime prompts, provider routes, provider interfaces, ASR/TTS/LLM models, production defaults, `.env`, secrets, persistent tunnels, Gemma tmux, or Walla WEM; it does not run runtime/browser/OPC E2E or call `/recognize`, `/synthesize`, or `/stream_synthesize`. Recommended next step after landing is a narrow implementation WP that routes long-form responses through the DEC-153 policy, followed by Owner E2E only when the voice test environment is suitable.

## Long-Form Narrative Conversational Handoff

`WP-JOI-LONG-FORM-NARRATIVE-CONVERSATIONAL-HANDOFF-DEC-01` is REVIEW READY / NO_COMMIT on baseline `2e59e6ea3b0040ed745bc2e7e8b2ee835d22ccaa`. It adds Doc 242 and `DEC-153_LONG_FORM_NARRATIVE_CONVERSATIONAL_HANDOFF` as a docs-only / DEC-only policy after Owner reported that Joi can tell a story, but when she simply finishes the story and stops, the experience feels less like conversation and more like `像看书` / listening to a reading.

Decision: long-form output must end with relational re-entry, not task completion. In Chinese project terms: 长回复的终点不是内容结束，而是重新回到用户。This is not classified as a TTS queue bug, CosyVoice3 chunk bug, WebAudio seam bug, ASR bug, or a simple prompt-length issue. It is a missing long-form narrative interaction policy.

Doc 242 defines Story Mode, Explanation Mode, and Comfort / Soothing Mode. Each mode specifies the applicable context, output structure, soft opening, middle organization, final handoff back to the user, forbidden behavior, and examples. It also defines speakable constraints: avoid dense written paragraphs, avoid over-strong article structure, keep sentences speakable, allow natural pauses, and preserve space for continued interaction.

Acceptance metrics proposed for later fixtures include `storyConversationalHandoffPresent`, `longFormRelationalReentryPresent`, `articleLikeStructureDetected`, `genericAssistantEndingDetected`, `maxContinuousMonologueSentenceCount`, `speakableSentenceLengthP95`, `endingReturnsToUser`, `ownerUxFeelsLikeReading`, and `ownerUxFeelsConversational`.

Recommended next WP: `WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-FIXTURES-01`, followed by a narrow implementation WP and later Owner E2E only when the voice test environment is suitable. This WP did not run runtime/browser/OPC E2E, did not call `/recognize`, `/synthesize`, or `/stream_synthesize`, changed no code/provider route/model/interface/default, touched no `.env` or secrets, touched no persistent tunnels/Gemma tmux, and left Walla WEM unread and untouched.

## Browser WebAudio Streaming Seam Scheduler

`WP-JOI-BROWSER-WEBAUDIO-STREAMING-SEAM-SCHEDULER-01` is REVIEW READY / NO_COMMIT on baseline `16df1abebb362594543430b876b784edf444df08`. It follows the boundary-click triage and Owner E2E reports that CosyVoice3 streaming first-audio latency improved, but each turn still contains a `咔塔` / click-pop artifact and some segment transitions feel stitched.

The implementation is a default-off browser experiment only. `debug.html` keeps the existing HTMLAudio streaming segment queue as the default path; when `webAudioStreamingSeamSchedulerV0=1` or `window.JOI_WEB_AUDIO_STREAMING_SEAM_SCHEDULER_V0 === "true"`, streaming segment WAVs are fetched, decoded into an `AudioContext`, and scheduled with a small bounded boundary ramp. Decode, scheduled start, actual start, schedule lead, transition gap/overlap, playback engine, fallback reason, and bounded decode error evidence are exported through Owner Continuous `segmentPlaybackRecords[]`. If WebAudio is unavailable or decode/start fails, the client resets the scheduler state and falls back to the existing HTMLAudio path.

The offline analyzer now summarizes `browserPlaybackEngineCounts`, WebAudio enabled counts, decode timing, schedule lead, transition gap, fallback reasons, and decode-error counts. Historical exports without the flag remain classified as non-WebAudio / unknown-engine evidence; this WP does not retroactively claim an audio fix.

Canonical rerun URL must be generated rather than hand-written:

```bash
node scripts/debug/ownerContinuousUrl.mjs cosyvoice3-webaudio-seam-e2e --port 8894
node scripts/debug/ownerContinuousUrl.mjs runtime-env cosyvoice3-webaudio-seam-e2e
```

This WP does not run runtime/browser/OPC E2E, does not call `/recognize`, `/synthesize`, or `/stream_synthesize`, and does not change provider route, model, interface, defaults, production defaults, PCM streaming, silence trim, `.env`, secrets, persistent tunnels, Gemma tmux, or Walla WEM. Recommended next WP after landing: rerun `WP-JOI-COSYVOICE3-STREAMING-BROWSER-QUEUE-E2E-SMOKE-01` using the canonical WebAudio seam scheduler preset and compare click/pop plus transition-gap evidence against the HTMLAudio baseline.

## CosyVoice3 Boundary Click Artifact Triage

`WP-JOI-COSYVOICE3-BOUNDARY-CLICK-ARTIFACT-TRIAGE-01` is REVIEW READY / NO_COMMIT on baseline `74ea91382e204d3141637ea83b8be0354ece007a`. It follows Owner's E2E report that CosyVoice3 streaming replies still have a repeated `咔` / click / pop artifact on each turn even after the server-to-browser first-segment relay improved first-audio latency.

Root cause evidence: the Owner Continuous five-piece export records streaming segment `audioUri` metadata but does not copy WAV bytes into the export bundle. Historical session `debug-nrpygr` therefore previously showed only `missing` waveform evidence even though the corresponding WAV files remained in repo-local `artifacts/tts-audio/debug-nrpygr/`. The analyzer now safely resolves canonical `/audio/tts-audio/<session>/<file>.wav` routes to retained local artifacts when present, without exporting raw audio blobs or provider payloads.

Analyzer changes: each streaming WAV segment can now report bounded PCM16 evidence status (`present`, `unresolved_audio_uri`, `artifact_file_missing`, `unsupported_wav_format`, `unreadable_wav`, `too_large_wav`), sample rate / bit depth / channels / duration, start/end 0-100ms edge peaks and RMS, first/last sample ratios, near-zero -> high-amplitude jumps, max adjacent delta, clipping suspicion as a waveform-only fact, and inter-segment transition sample deltas. Suspected classes are explicit: `COSYVOICE3_CHUNK_BOUNDARY_AUDIO_ARTIFACT_SUSPECTED` and `BROWSER_SEGMENT_TRANSITION_CLICK_ARTIFACT_SUSPECTED`; Owner listening alone is never converted into clipping proof.

This WP is evidence/analyzer only. It does not implement WebAudio crossfade/fade-in/fade-out, PCM streaming, silence trimming, speed/prosody tuning, provider route/model/interface/default changes, production default changes, runtime/browser/OPC E2E, `/recognize`, `/synthesize`, `/stream_synthesize`, `.env`/secret touch, persistent tunnel lifecycle action, Gemma tmux action, or Walla WEM touch. If evidence points to clean independent WAVs but transition discontinuity, next likely WP is `WP-JOI-BROWSER-WEBAUDIO-STREAMING-SEAM-SCHEDULER-01`; if each WAV has boundary discontinuity, next likely WP is a CosyVoice3 chunk boundary artifact fix.

## CosyVoice3 Streaming Server-to-Browser First Segment Relay

`WP-JOI-COSYVOICE3-STREAMING-SERVER-TO-BROWSER-FIRST-SEGMENT-RELAY-FIX-01` is REVIEW READY / NO_COMMIT on baseline `1db7d8bc462fa9fb4974348cb0a0f1d7ed1dcfc2`. It follows Doc 241 / DEC-152's first recommended engineering step after historical session `debug-hdeb6v` showed the long-form turn `50a9c0b6-3f33-4272-965a-3a6751b2c72c` with `asrFinalToFirstActualPlaybackStartMs=25326`, `serverFirstStreamingChunkToBrowserFirstSegmentReadyMs=14343`, `browserFirstSegmentReadyToFinalArtifactReadyMs=156`, and blocker `STREAMING_SEGMENTS_BUFFERED_UNTIL_FINAL_ARTIFACT`.

Root cause: the CosyVoice3 provider wrote per-segment WAV files during the HTTP streaming response, but `tryCosyVoice3StreamingSynthesize()` returned only after the full stream completed. The caller then replayed all collected segment artifacts through `onChunk`, so the browser did not receive `tts_chunk.streamingSegment` until the final merged artifact was nearly ready. The browser queue and orchestrator relay path were already capable of carrying explicit `streamingSegment` metadata; the missing piece was provider-side immediate segment callback emission.

Fix: `CosyVoiceTtsProvider` now remembers each streaming segment artifact and invokes a bounded per-segment callback immediately after `dumpSegmentAudioFile()` succeeds. The first callback carries the display text and later callbacks carry empty text with segment metadata, while the final empty `isFinal=true` callback is a terminal marker. `duplexOrchestrator` now recognizes that empty final marker as terminal-only, avoiding a duplicate playable segment or chunk-count inflation while still updating playback state.

TDD RED was observed with a delayed two-frame streaming response: the first callback was not visible before stream completion. After implementation, the focused RED test passed and the targeted provider/orchestrator/UI/analyzer suite passed. Historical analyzer output for `debug-hdeb6v` remains a before-fix artifact and still reports the old blocker; the required real validation is a fresh CosyVoice3 streaming browser E2E rerun after landing.

This WP does not run runtime/browser/OPC E2E, does not call `/recognize`, `/synthesize`, or `/stream_synthesize`, and does not change provider route, model, interface, defaults, production defaults, `.env`, secrets, persistent tunnels, Gemma tmux, or Walla WEM. Recommended next WP after landing: rerun `WP-JOI-COSYVOICE3-STREAMING-BROWSER-QUEUE-E2E-SMOKE-01`; if click/pop remains, use `WP-JOI-COSYVOICE3-BOUNDARY-CLICK-ARTIFACT-TRIAGE-01` or `WP-JOI-BROWSER-WEBAUDIO-STREAMING-SEAM-SCHEDULER-01`.

## Realtime Voice UX Architecture DEC

`WP-JOI-VOICE-REALTIME-UX-ARCHITECTURE-DEC-01` is REVIEW READY / NO_COMMIT on baseline `2ba3c91da1f1171d4cfdc0aebe8c196095b26ad7`. It adds Doc 241: `Docs/241_JOI_Realtime_Voice_UX_Architecture_DEC_zh.md`, with DEC id `DEC-152_VOICE_REALTIME_UX_ARCHITECTURE`.

Decision summary: do not immediately replace the current CosyVoice3 streaming / HTMLAudio segment queue architecture. The current evidence shows duplicate audioUri groups, lane replay overlap, prefix duplicate, early->main replay, and segment replay after ended are now clean. The remaining product blockers are first playable relay (`STREAMING_SEGMENTS_BUFFERED_UNTIL_FINAL_ARTIFACT`), click/pop audio-boundary evidence, long-form stutter, and narrative/story handoff quality.

Recommended route: first implement `WP-JOI-COSYVOICE3-STREAMING-SERVER-TO-BROWSER-FIRST-SEGMENT-RELAY-FIX-01`; separately run `WP-JOI-COSYVOICE3-BOUNDARY-CLICK-ARTIFACT-TRIAGE-01`; then rerun real E2E and conditionally enter `WP-JOI-BROWSER-WEBAUDIO-STREAMING-SEAM-SCHEDULER-01` or PCM boundary smoothing only if evidence warrants it. Story/long-form UX should go to `WP-JOI-VOICE-LONG-FORM-NARRATIVE-HANDOFF-DEC-01`, not another TTS queue bugfix.

This WP is docs-only / DEC-only. It does not change `src/`, `public/`, `tests/`, provider route/model/interface/defaults, runtime behavior, `.env`, tunnels, Gemma tmux, or Walla WEM; it does not run runtime/browser/OPC E2E or call `/recognize`, `/synthesize`, or `/stream_synthesize`.

## TTS First Audio Actual Streaming First Playable

`WP-JOI-TTS-FIRST-AUDIO-ACTUAL-STREAMING-FIRST-PLAYABLE-FIX-01` is REVIEW READY / NO_COMMIT on baseline `d36a1468dd433005f381a637a8c49cb508281806`. It follows the post-seam E2E where Owner reported long-form first audio still felt too slow even though duplicate/replay and segment seams were mostly improved.

Historical five-piece re-analysis of `debug-hdeb6v` / `/tmp/joi-owner-continuous-exports/debug-hdeb6v/1782632351293` now writes `/tmp/joi-first_audio_actual_streaming_first_playable_d36a146_20260628T080433Z/analyzer_after_boundary/20260628T084736Z/analysis.json`. The long-form turn `50a9c0b6-3f33-4272-965a-3a6751b2c72c` shows `asrFinalToFirstActualPlaybackStartMs=25326`, `serverFirstStreamingChunkToBrowserFirstSegmentReadyMs=14343`, `browserFirstSegmentReadyToFinalArtifactReadyMs=156`, and `firstPlayableBlocker=STREAMING_SEGMENTS_BUFFERED_UNTIL_FINAL_ARTIFACT`.

The analyzer now separates server first streaming chunk readiness from browser first streaming segment readiness and browser queue/playback startup. This prevents a false latency win: the browser queue itself was not the main blocker on the long story turn; streaming segments reached the browser only near the final artifact. Next engineering should make generated streaming chunks become browser-playable immediately, then separately address LLM opening latency and conversational story handoff / persona quality.

Owner addendum for the same WP: Owner heard a repeated `咔` / click / pop artifact in real speech. The analyzer now supports bounded WAV-boundary evidence when local segment WAV files are present: start/end 0-100ms edge peaks, start/end discontinuity, near-zero -> high-amplitude jumps, previous-segment-end -> next-segment-start deltas, suspect count, suspect segment keys, and class/location counts. It must not infer clipping from Owner listening alone. If WAV files are absent, evidence remains `missing`; the historical `debug-hdeb6v` export has no WAV files, so this WP records `audioBoundaryEvidenceStatusCounts.missing=11` on the long-form turn and no waveform-proven `COSYVOICE3_CHUNK_BOUNDARY_AUDIO_ARTIFACT` or `BROWSER_SEGMENT_TRANSITION_CLICK_ARTIFACT` for that bundle. If a future export confirms boundary-click evidence, use `WP-JOI-COSYVOICE3-BOUNDARY-CLICK-ARTIFACT-TRIAGE-01` or `WP-JOI-BROWSER-WEBAUDIO-STREAMING-SEAM-SCHEDULER-01`; this WP does not implement crossfade/fade-in/fade-out.

This WP did not run runtime/browser/OPC E2E, did not call `/recognize`, `/synthesize`, or `/stream_synthesize`, and did not change provider route, model, interface, defaults, production behavior, `.env`, secrets, persistent tunnels, Gemma tmux, or Walla WEM. Recommended next WP: `WP-JOI-COSYVOICE3-STREAMING-SERVER-TO-BROWSER-FIRST-SEGMENT-RELAY-FIX-01`.

## TTS Streaming Segment Seam / Long-form TTFA Reduction

`WP-JOI-TTS-STREAMING-SEGMENT-SEAM-AND-LONG-FORM-TTFA-REDUCTION-01` is REVIEW READY / NO_COMMIT on baseline `0e935f17c6cc1d9452e356501690d365654d721e`. It continues from the prior uncommitted streaming playback-truth / lifecycle work and addresses Owner's latest post-E2E report: first response latency still feels high, long-form replies still sound stitched, some first characters catch at boundaries, and one final turn produced a perceived sudden laugh before "我在这里".

`WP-JOI-TTS-STREAMING-SEGMENT-SEAM-AND-LONG-FORM-TTFA-REDUCTION-01` 当前处于 REVIEW READY / NO_COMMIT，baseline 为 `0e935f17c6cc1d9452e356501690d365654d721e`。它承接上一轮未提交的 streaming playback-truth / lifecycle 工作，并处理 Owner 最新 E2E 后反馈：首响延迟仍偏高，长文本回复仍有拼接感，部分首字在边界处卡顿，最后一轮还听到类似突然笑声后接“我在这里”。

The fix does not fake latency wins. Owner Continuous now records per streaming segment `queuedAt`, `preloadStartAt`, metadata/canplay/canplaythrough timestamps, `playbackStartRequestedAt`, `startedAt`, `endedAt`, and `browserStartLagMs`. `debug.html` preloads the next queued streaming segment and calls `playNextStreamingSegment()` immediately after the current segment ends, while preserving queued/played/completed segment guards and duplicate suppression.

本修复不伪造延迟收益。Owner Continuous 现在按 streaming segment 记录 `queuedAt`、`preloadStartAt`、metadata/canplay/canplaythrough 时间戳、`playbackStartRequestedAt`、`startedAt`、`endedAt` 与 `browserStartLagMs`。`debug.html` 会预热下一条 queued streaming segment，并在当前 segment ended 后立即调用 `playNextStreamingSegment()`，同时保留 queued/played/completed segment guard 与 duplicate suppression。

The offline analyzer now distinguishes long-form TTFA and seam causes with bounded fields: `asrFinalToLlmFirstTokenMs`, `llmFirstTokenToFirstTtsArtifactReadyMs`, `firstTtsArtifactReadyToPlaybackStartMs`, `asrFinalToFirstPlaybackStartMs`, `fullTurnTtsArtifactDurationMs`, `longFormMainTtsSegmentCount`, `segmentSeamGapMs`, `segmentSeamGapP95Ms`, `segmentSeamGapMaxMs`, `segmentSeamGapOver150Count`, `segmentGapSourceCounts`, `segmentLowEnergyWarningCounts`, and bounded Owner-note `COSYVOICE3_PROSODY_OR_BOUNDARY_ARTIFACT_SUSPECTED_BY_OWNER_NOTE`. It also accepts `--out /tmp/joi-*` as an alias for `--output-root`.

Offline analyzer 现在用 bounded fields 区分 long-form TTFA 与 seam 成因：`asrFinalToLlmFirstTokenMs`、`llmFirstTokenToFirstTtsArtifactReadyMs`、`firstTtsArtifactReadyToPlaybackStartMs`、`asrFinalToFirstPlaybackStartMs`、`fullTurnTtsArtifactDurationMs`、`longFormMainTtsSegmentCount`、`segmentSeamGapMs`、`segmentSeamGapP95Ms`、`segmentSeamGapMaxMs`、`segmentSeamGapOver150Count`、`segmentGapSourceCounts`、`segmentLowEnergyWarningCounts`，以及有界 Owner-note `COSYVOICE3_PROSODY_OR_BOUNDARY_ARTIFACT_SUSPECTED_BY_OWNER_NOTE`。同时支持 `--out /tmp/joi-*` 作为 `--output-root` alias。

Historical five-piece re-analysis of `debug-py0kcm` wrote `/tmp/joi-tts_streaming_segment_seam_ttfa_reduction_0e935f1_20260628T070656Z/analyzer-output/20260628T071337Z/analysis.json` plus bounded summary `/tmp/joi-tts_streaming_segment_seam_ttfa_reduction_0e935f1_20260628T070656Z/bounded-interesting-turns.json`. Replay correctness remained clean, while the long story turn `3e160f46-1dfa-4923-8b86-ba0c929b1ab7` had 16 main TTS segments, 13 seams over 150ms, p50 seam 191ms, p95/max 376ms, and `long_form_tts_segmentation_seam_risk`. First-audio latency attribution points mainly to `LLM_FIRST_TOKEN_OR_OPENING_CHUNK_LATENCY` plus TTS first-artifact delay, not to browser playback startup alone.

对 `debug-py0kcm` 的历史五件套复跑写入 `/tmp/joi-tts_streaming_segment_seam_ttfa_reduction_0e935f1_20260628T070656Z/analyzer-output/20260628T071337Z/analysis.json` 与 bounded summary `/tmp/joi-tts_streaming_segment_seam_ttfa_reduction_0e935f1_20260628T070656Z/bounded-interesting-turns.json`。Replay correctness 仍保持干净；长故事轮 `3e160f46-1dfa-4923-8b86-ba0c929b1ab7` 有 16 个 main TTS segments、13 个超过 150ms 的 seam、p50 seam 191ms、p95/max 376ms，并标记 `long_form_tts_segmentation_seam_risk`。首音频延迟主要归因于 `LLM_FIRST_TOKEN_OR_OPENING_CHUNK_LATENCY` 加 TTS first-artifact delay，而不是单纯 browser playback startup。

This WP did not run runtime/browser/OPC E2E, did not call `/recognize`, `/synthesize`, or `/stream_synthesize`, did not enable PCM16 edge-silence trim, and did not change provider route, model, interface, defaults, `.env`, secrets, persistent tunnels, Gemma tmux, or Walla WEM. If this lands and E2E still shows audible seams, use `WP-JOI-BROWSER-WEBAUDIO-STREAMING-SEAM-SCHEDULER-01`; if first-audio remains high, use a separate LLM opening-chunk / short-ack bridge WP.

本 WP 未运行 runtime/browser/OPC E2E，未调用 `/recognize`、`/synthesize` 或 `/stream_synthesize`，未启用 PCM16 edge-silence trim，未改变 provider route、model、interface、defaults、`.env`、secrets、persistent tunnels、Gemma tmux 或 Walla WEM。如果 landing 后 E2E 仍有明显拼接 seam，进入 `WP-JOI-BROWSER-WEBAUDIO-STREAMING-SEAM-SCHEDULER-01`；如果首音频仍偏高，则另开 LLM opening-chunk / short-ack bridge WP。


## CosyVoice3 Streaming Segment Lifecycle / Silence Trim Guard

`WP-JOI-COSYVOICE3-STREAMING-SEGMENT-LIFECYCLE-AND-SILENCE-TRIM-GUARD-01` is REVIEW READY / NO_COMMIT on baseline `a995657fd7ef303d70e8f5c1a26ac08f92711df0`. It regularizes the unlanded fix prepared after Owner reported that one or more first sentences were visible as text but not heard, streaming playback had intermittent gaps, and generated speech sometimes sounded mechanically noisy.

`WP-JOI-COSYVOICE3-STREAMING-SEGMENT-LIFECYCLE-AND-SILENCE-TRIM-GUARD-01` 当前处于 REVIEW READY / NO_COMMIT，baseline 为 `a995657fd7ef303d70e8f5c1a26ac08f92711df0`。它整理 Owner 报告后的未落地修复：一轮或多轮首句文字可见但未听到、streaming playback 有间歇性空档、生成语音偶发机械感杂音。

Bounded five-piece analysis of session `debug-q4sexm` found no missing WAVs, no clipping, no near-clipping, and no extreme adjacent sample jumps across the inspected WAV set. The actionable evidence was instead twofold: the browser/export path could allow already-ended streaming segment identities to re-enter playback lifecycle, and 20/39 segment playback artifacts had leading low-energy spans above 500ms, with the worst early-TTS artifact around 2.26s.

对 session `debug-q4sexm` 的 bounded 五件套分析未发现 WAV 缺失、削波、近削波或极端相邻采样跳变。可执行证据主要有两类：browser/export path 可能允许已经 ended 的 streaming segment identity 再次进入 playback lifecycle；同时 39 个 segment playback artifacts 中有 20 个开头低能量超过 500ms，最严重 early-TTS artifact 约 2.26s。

The segment lifecycle fix is default-preserving: `debug.html` now tracks queued and already-played streaming segment identities (`queuedSegmentKeys`, `playedSegmentKeys`) in addition to audioUri keys, suppresses duplicate segment queue entries, and refuses to replay a segment after it has ended. Owner Continuous playback truth now keeps a completed-segment guard so repeated attempt/start/end calls for the same segment identity are logged as bounded suppression instead of becoming duplicate playback records.

Segment lifecycle 修复保持默认行为：`debug.html` 除 audioUri key 外，新增 queued 与 already-played streaming segment identity tracking（`queuedSegmentKeys`、`playedSegmentKeys`），抑制重复 segment 入队，并拒绝 ended segment 再次播放。Owner Continuous playback truth 现在有 completed-segment guard；同一 segment identity 的重复 attempt/start/end 会被记录为 bounded suppression，而不是进入重复 playback records。

PCM16 edge-silence trimming is now explicit default-off behind `JOI_COSYVOICE_PCM16_EDGE_SILENCE_TRIM_V0=true/1`. When enabled, it only applies to clearly PCM16 mono/stereo 24kHz WAV, does not trim short natural boundary silence, preserves leading/trailing safety margins, and refuses to trim if remaining audio would become too short. Artifact fallback and non-streaming behavior are unchanged by default.

PCM16 edge-silence trimming 现在由 `JOI_COSYVOICE_PCM16_EDGE_SILENCE_TRIM_V0=true/1` 显式 default-off gate 控制。开启时，它只作用于明确的 PCM16 mono/stereo 24kHz WAV，不裁短自然边界静音，保留前后 safety margin，并在剩余音频过短时拒绝裁剪。Artifact fallback 与 non-streaming behavior 默认不变。

This WP did not run runtime/browser/OPC E2E, did not call `/recognize`, `/synthesize`, or `/stream_synthesize`, and did not change provider route, model, interface, default behavior, `.env`, secrets, persistent tunnels, Gemma tmux, or Walla WEM. After landing, rerun CosyVoice3 streaming browser E2E with trim gate off first; only enable the trim gate in a separate explicitly authorized smoke if Owner wants to evaluate first-sentence audibility and gap reduction.

本 WP 未运行 runtime/browser/OPC E2E，未调用 `/recognize`、`/synthesize` 或 `/stream_synthesize`，未改变 provider route、model、interface、default behavior、`.env`、secrets、persistent tunnels、Gemma tmux 或 Walla WEM。Landing 后应先在 trim gate 关闭状态下重跑 CosyVoice3 streaming browser E2E；若 Owner 要评估首句可闻性与 gap reduction，再通过单独授权 smoke 显式开启 trim gate。


## Wan-Streamer v0.1 Realtime AV Research / Wan-Streamer v0.1 实时音视频研究

`WP-JOI-WAN-STREAMER-V0_1-REALTIME-AV-FOUNDATION-MODEL-RESEARCH-01` is REVIEW READY / NO_COMMIT on resolved baseline `bb37bae1a95f3c48cbe80d5402ef9d25994e54a1`. It adds Doc 240: `Docs/240_JOI_Wan_Streamer_v0_1_Real_Time_AV_Research_And_Learning_zh.md`.

`WP-JOI-WAN-STREAMER-V0_1-REALTIME-AV-FOUNDATION-MODEL-RESEARCH-01` 当前处于 REVIEW READY / NO_COMMIT，resolved baseline 为 `bb37bae1a95f3c48cbe80d5402ef9d25994e54a1`。本 WP 新增 Doc 240：`Docs/240_JOI_Wan_Streamer_v0_1_Real_Time_AV_Research_And_Learning_zh.md`。

The research conclusion is that Wan-Streamer v0.1 matters because it treats realtime interaction as a native interleaved audio-video-text causal stream, not as ASR -> LLM -> TTS -> avatar post-processing. The paper/site report a 160ms streaming unit, 25 FPS, about 200ms model-side latency, about 550ms total latency with a 350ms bidirectional network budget, and a 192p v0.1 demo boundary; these are author-reported and not independently reproduced by JOI.

研究结论是：Wan-Streamer v0.1 的价值在于它把实时交互当作原生 interleaved audio-video-text causal stream，而不是 ASR -> LLM -> TTS -> avatar 的后处理拼接。论文/官网报告了 160ms streaming unit、25 FPS、约 200ms model-side latency、含 350ms 双向网络预算的约 550ms total latency，以及 192p v0.1 demo 边界；这些是 author-reported，JOI 没有独立复现。

JOI should learn the architecture patterns: Unified Interaction Clock, streamability contract, Thinker-Performer separation, active listening as output, shared delivery/presentation state, full-duplex scenarios, pipeline overlap, long-horizon stability tests, and strict latency-boundary measurement. JOI should not replace governance, memory grounding, Speakable Contract, playback truth, provider abstraction, or evidence auditability with a black-box native AV model.

JOI 应重点学习架构模式：Unified Interaction Clock、streamability contract、Thinker-Performer 分离、把 active listening 当作输出、共享 delivery/presentation state、full-duplex 场景、pipeline overlap、long-horizon stability tests，以及严格的 latency-boundary measurement。JOI 不应把 governance、memory grounding、Speakable Contract、playback truth、provider abstraction 或 evidence auditability 直接替换成黑箱 native AV model。

This WP does not authorize Unity, video generation, visual performer work, Wan training, model download, API/provider calls, runtime/browser/OPC smoke, `/recognize`, `/synthesize`, provider route/model/interface changes, `.env` edits, persistent tunnel lifecycle action, roadshow signal, stage, commit, or push. The allowed follow-up is Owner review and a separate landing authorization if Doc 240 is accepted.

本 WP 不授权 Unity、video generation、visual performer、Wan training、model download、API/provider calls、runtime/browser/OPC smoke、`/recognize`、`/synthesize`、provider route/model/interface 变更、`.env` edits、persistent tunnel lifecycle action、roadshow signal、stage、commit 或 push。允许的后续动作是 Owner review；若接受 Doc 240，需要单独 landing authorization。



## CosyVoice3 Streaming Playback Truth / Continuation Gap

`WP-JOI-COSYVOICE3-STREAMING-CONTINUATION-GAP-AND-PLAYBACK-TRUTH-FIX-01` is REVIEW READY / NO_COMMIT on baseline `a3f953d56d49780a61728f672f762c602fd021a1`. It follows post-dedup E2E session `debug-glsybk` / `/tmp/joi-owner-continuous-exports/debug-glsybk/1782453226586`, where duplicate `audioUri` replay was no longer present (`duplicate groups=0`, `lane replay overlap=0`, `artifact fallback=0`) but Owner still heard intermittent streaming gaps.

`WP-JOI-COSYVOICE3-STREAMING-CONTINUATION-GAP-AND-PLAYBACK-TRUTH-FIX-01` 当前处于 REVIEW READY / NO_COMMIT，baseline 为 `a3f953d56d49780a61728f672f762c602fd021a1`。它承接 post-dedup E2E session `debug-glsybk` / `/tmp/joi-owner-continuous-exports/debug-glsybk/1782453226586`：重复 `audioUri` replay 已不再出现（`duplicate groups=0`、`lane replay overlap=0`、`artifact fallback=0`），但 Owner 仍听到流式衔接空档。

Root cause: the analyzer and handoff summary were over-weighting full-artifact `playbackRecords[]` (`playbackRecordCount=0`, `playedTrue=0`) even though browser streaming `segmentPlaybackRecords[]` carried 44 played segment records. The fix separates full artifact playback truth from browser-observed streaming segment playback truth, adds top-level `segmentPlayedTrueCount`, `streamingSegmentPlayedTrueCount`, and `streamingSegmentPlaybackTruthStatus`, and keeps future Owner Continuous exports from coercing absent early-TTS server truth booleans into false.

根因：analyzer 与 handoff 摘要过度依赖 full-artifact `playbackRecords[]`（`playbackRecordCount=0`、`playedTrue=0`），但浏览器 streaming `segmentPlaybackRecords[]` 已有 44 条 played segment records。修复后 full artifact playback truth 与 browser-observed streaming segment playback truth 分离，新增顶层 `segmentPlayedTrueCount`、`streamingSegmentPlayedTrueCount`、`streamingSegmentPlaybackTruthStatus`，并避免未来 Owner Continuous export 把缺省 early-TTS server truth boolean 强行压成 false。

Historical re-analysis now reports `SEGMENT_PLAYED_TRUE_COUNT=44`, `STREAMING_SEGMENT_PLAYED_TRUE_COUNT=44`, and `STREAMING_SEGMENT_PLAYBACK_TRUTH_STATUS=browser_segment_truth_observed`. It still correctly warns `early_tts_playback_truth_server_evidence_missing` for an ambiguous legacy turn and `early_tts_final_continuation_gap` for audible gaps. New per-turn gap fields include `earlyToNextAudioReadyGapMs`, `earlyToNextPlaybackStartGapMs`, `queueWaitMs`, `upstreamWaitMs`, `gapSource`, and `gapWarning`; the historical export splits between `BROWSER_QUEUE_SCHEDULING_GAP` and `UPSTREAM_MAIN_REMAINDER_AUDIO_NOT_READY`.

历史五件套复跑现在报告 `SEGMENT_PLAYED_TRUE_COUNT=44`、`STREAMING_SEGMENT_PLAYED_TRUE_COUNT=44`、`STREAMING_SEGMENT_PLAYBACK_TRUTH_STATUS=browser_segment_truth_observed`。同时仍正确保留 `early_tts_playback_truth_server_evidence_missing`（一轮 legacy ambiguity）与 `early_tts_final_continuation_gap`（可听见衔接空档）。新增 per-turn gap 字段包括 `earlyToNextAudioReadyGapMs`、`earlyToNextPlaybackStartGapMs`、`queueWaitMs`、`upstreamWaitMs`、`gapSource`、`gapWarning`；历史 export 中 gap 主要分为 `BROWSER_QUEUE_SCHEDULING_GAP` 与 `UPSTREAM_MAIN_REMAINDER_AUDIO_NOT_READY`。

This WP did not run runtime/browser/OPC E2E, did not call `/recognize`, `/synthesize`, or `/stream_synthesize`, and did not change provider route, model, interface, default behavior, `.env`, secrets, persistent tunnels, Gemma tmux, or Walla WEM. After landing, rerun the CosyVoice3 streaming browser E2E; if gaps persist with clean playback truth, continue with `WP-JOI-TTS-FIRST-SEGMENT-STREAMING-CONTINUATION-GAP-REDUCTION-01`.

本 WP 未运行 runtime/browser/OPC E2E，未调用 `/recognize`、`/synthesize` 或 `/stream_synthesize`，未改变 provider route、model、interface、default behavior、`.env`、secrets、persistent tunnels、Gemma tmux 或 Walla WEM。Landing 后应重跑 CosyVoice3 streaming browser E2E；若 playback truth 已清楚但 gap 仍存在，继续 `WP-JOI-TTS-FIRST-SEGMENT-STREAMING-CONTINUATION-GAP-REDUCTION-01`。

## CosyVoice3 Streaming Dedup / CosyVoice3 流式重复播放修复

`WP-JOI-COSYVOICE3-STREAMING-CALLBACK-QUEUE-DEDUP-AND-LANE-ARBITRATION-FIX-01` is REVIEW READY / NO_COMMIT on baseline `c900fb3585382fcfacc622399e99339d9b60606b`. It follows Owner report that the latest real E2E produced repeated replies, sometimes three plays per turn, and incomplete playback.

`WP-JOI-COSYVOICE3-STREAMING-CALLBACK-QUEUE-DEDUP-AND-LANE-ARBITRATION-FIX-01` 当前处于 REVIEW READY / NO_COMMIT，baseline 为 `c900fb3585382fcfacc622399e99339d9b60606b`。它承接 Owner 报告：最新真实 E2E 中回复语音重复发送，部分轮次每轮重复约三遍，并出现无法完整播放。

Bounded evidence from session `debug-1f1lgq` and analyzer output showed `segmentPlaybackRecords=13` but only `uniqueAudioUris=7`, with six duplicated audioUri groups across `early_tts`, `continuation_tts`, and `main_tts`. The likely root cause was that CosyVoice3 sidecar chunk indexes may be one-based while the browser callback segment order is zero-based; the provider could return the same `seg-001.wav` for more than one callback segment index, and the browser/export path had no audioUri idempotency layer.

来自 session `debug-1f1lgq` 与 analyzer output 的有界证据显示：`segmentPlaybackRecords=13`，但 `uniqueAudioUris=7`，有 6 组 duplicated audioUri，横跨 `early_tts`、`continuation_tts` 与 `main_tts`。可能根因是 CosyVoice3 sidecar 的 chunk index 可为 one-based，而浏览器 callback segment order 为 zero-based；provider 可能把同一个 `seg-001.wav` 返回给多个 callback segment index，且 browser/export path 缺少 audioUri 幂等层。

The fix is layered and default-preserving: `CosyVoiceTtsProvider.getStreamingSegmentArtifact()` now resolves by callback array order first and only falls back to chunkIndex lookup for diagnostics compatibility; `debug.html` suppresses duplicate streaming `audioUri` queue entries per session/parent turn; Owner Continuous export suppresses duplicate CosyVoice3 segment playback records before they enter the five-piece evidence; and the offline analyzer now reports `duplicatedStreamingAudioUriGroupCount`, `duplicateStreamingAudioUriPlayed`, and `cosyVoice3StreamingLaneReplayOverlapCount` with warnings `cosyvoice3_streaming_duplicate_audio_uri_played` and `cosyvoice3_streaming_lane_replay_overlap`.

修复是分层且保持默认行为不变：`CosyVoiceTtsProvider.getStreamingSegmentArtifact()` 现在先按 callback array order 解析，仅为诊断兼容保留 chunkIndex fallback；`debug.html` 按 session/parent turn 抑制重复 streaming `audioUri` 入队；Owner Continuous export 在五件套证据写入前抑制重复 CosyVoice3 segment playback records；offline analyzer 新增 `duplicatedStreamingAudioUriGroupCount`、`duplicateStreamingAudioUriPlayed`、`cosyVoice3StreamingLaneReplayOverlapCount`，并输出 `cosyvoice3_streaming_duplicate_audio_uri_played` 与 `cosyvoice3_streaming_lane_replay_overlap` warnings。

Validation so far: TDD RED was observed first, then targeted provider/UI/analyzer vitest passed (`189 passed`). No runtime/browser/OPC execution, `/recognize`, `/synthesize`, provider API calls, provider route/model/interface/default change, `.env`/secret touch, persistent tunnel lifecycle, commit, push, or Walla WEM touch. After landing, rerun the CosyVoice3 streaming E2E smoke; remaining first-audio latency, prosody/noise, and memory/persona quality issues should remain separate WPs.

当前验证：先观察到 TDD RED，随后 targeted provider/UI/analyzer vitest 通过（`189 passed`）。未运行 runtime/browser/OPC，未调用 `/recognize` 或 `/synthesize`，未调用 provider API，未改 provider route/model/interface/default，未触 `.env`/secret、persistent tunnel lifecycle、commit、push 或 Walla WEM。Landing 后应重跑 CosyVoice3 streaming E2E smoke；剩余首音频延迟、语气/杂音、记忆/persona 质量问题应作为独立 WP 推进。

## Browser Streaming WAV Chunk Queue / 浏览器流式 WAV Chunk 队列

`WP-JOI-BROWSER-STREAMING-WAV-CHUNK-QUEUE-01` is REVIEW READY / NO_COMMIT on baseline `c3372fa30483cf4e6de257449ea0c2ca29ffcc7a`. It follows the default-off CosyVoice3 HTTP chunked complete-WAV provider vertical slice and fixes the missing browser playback truth path: historical export `debug-dz2myg` had server CosyVoice3 streaming chunks but zero `segmentPlaybackRecords` because `debug.html` guessed legacy `*-seg-000.wav` paths and repeatedly HEAD-probed 404s.

`WP-JOI-BROWSER-STREAMING-WAV-CHUNK-QUEUE-01` 当前处于 REVIEW READY / NO_COMMIT，baseline 为 `c3372fa30483cf4e6de257449ea0c2ca29ffcc7a`。它承接 default-off CosyVoice3 HTTP chunked complete-WAV provider vertical slice，修复 browser playback truth 缺口：历史 export `debug-dz2myg` 中服务端已有 CosyVoice3 streaming chunks，但 `segmentPlaybackRecords=0`，因为 `debug.html` 仍在猜旧的 `*-seg-000.wav` 路径并反复 HEAD 404。

The provider now exposes bounded `getStreamingSegmentArtifact(sessionId, turnId, chunkIndex)` diagnostics without changing `StreamingTTSProvider`. The orchestrator duck-types that optional method and attaches safe `payload.streamingSegment` metadata to `tts_chunk`: session/turn/parent ids, lane, segment/chunk index, explicit `audioUri`, provider mode, chunk format class, audio format, byte length, and chunk timing. No raw prompt, raw memory, provider body, audio bytes, PCM/base64/blob, or secrets are attached.

Provider 现在通过 bounded `getStreamingSegmentArtifact(sessionId, turnId, chunkIndex)` 暴露 chunk artifact 诊断，但不改变 `StreamingTTSProvider`。Orchestrator 以 duck typing 读取该可选方法，并在 `tts_chunk.payload.streamingSegment` 附带安全 metadata：session/turn/parent ids、lane、segment/chunk index、显式 `audioUri`、provider mode、chunk format class、audio format、byte length 与 chunk timing。不会附带 raw prompt、raw memory、provider body、audio bytes、PCM/base64/blob 或 secrets。

`debug.html` now prefers explicit server-provided streaming chunk URLs and only falls back to synthetic legacy HEAD probes when no explicit URL exists. Owner Continuous segment playback records preserve bounded chunk identity (`chunkIndex`, `providerMode`, `chunkFormatClass`, `audioFormat`, `byteLength`) and the offline analyzer now distinguishes `serverStreamingChunkCount` from `browserStreamingChunkPlaybackCount`, warning `cosyvoice3_streaming_server_chunks_without_browser_playback` only when server chunks exist but browser playback records are absent.

`debug.html` 现在优先使用服务端显式下发的 streaming chunk URL；只有没有显式 URL 时，才回退到旧的 synthetic HEAD probe。Owner Continuous segment playback records 保留 bounded chunk identity（`chunkIndex`、`providerMode`、`chunkFormatClass`、`audioFormat`、`byteLength`），offline analyzer 现在区分 `serverStreamingChunkCount` 与 `browserStreamingChunkPlaybackCount`，仅在服务端 chunk 存在但浏览器播放记录缺失时标记 `cosyvoice3_streaming_server_chunks_without_browser_playback`。

Validation so far: provider vitest `14 passed`, Owner Continuous UI vitest `136 passed`, latency analyzer vitest `34 passed`, `git diff --check`, and `npm run build`. No runtime/browser/OPC execution, `/recognize`, `/synthesize`, provider API calls, provider route/model/interface/default change, `.env`/secret touch, persistent tunnel lifecycle, commit, push, or Walla WEM touch.

当前验证：provider vitest `14 passed`，Owner Continuous UI vitest `136 passed`，latency analyzer vitest `34 passed`，`git diff --check` 与 `npm run build` 已通过。未运行 runtime/browser/OPC，未调用 `/recognize` 或 `/synthesize`，未调用 provider API，未改 provider route/model/interface/default，未触 `.env`/secret、persistent tunnel lifecycle、commit、push 或 Walla WEM。


## CosyVoice3 Streaming Vertical Slice / CosyVoice3 流式垂直切片

`WP-JOI-TTS-COSYVOICE3-STREAMING-VERTICAL-SLICE-01` is REVIEW READY / NO_COMMIT on baseline `742a85d6330726c8892c1a9d984757a042b242eb`. Phase 0 first landed Doc 238 at commit `742a85d6330726c8892c1a9d984757a042b242eb`, then this WP implemented a default-off HIMO consumer for the Doc 238 OPC temporary streaming sidecar protocol.

`WP-JOI-TTS-COSYVOICE3-STREAMING-VERTICAL-SLICE-01` 当前处于 REVIEW READY / NO_COMMIT，baseline 为 `742a85d6330726c8892c1a9d984757a042b242eb`。Phase 0 已先以 commit `742a85d6330726c8892c1a9d984757a042b242eb` 落地 Doc 238；随后本 WP 实现了一个 default-off HIMO adapter，用来消费 Doc 238 OPC 临时 streaming sidecar 的 complete-WAV chunk 协议。

The new path is gated by `JOI_COSYVOICE3_STREAMING_VERTICAL_SLICE_V0=true/1` and `JOI_COSYVOICE3_STREAMING_TTS_URL`. It consumes `JOI-CHUNK <index> <byteLength> wav` frames plus `JOI-END`, writes per-chunk segment WAV artifacts, writes a final merged compatibility WAV after stream completion, and exports bounded timing/evidence fields such as provider mode, first byte, first chunk, first playable, chunk format class, chunk size classes, fallback status, and artifact-route use.

新路径由 `JOI_COSYVOICE3_STREAMING_VERTICAL_SLICE_V0=true/1` 与 `JOI_COSYVOICE3_STREAMING_TTS_URL` 控制。它消费 `JOI-CHUNK <index> <byteLength> wav` frame 与 `JOI-END`，按 chunk 写 segment WAV artifact，在流结束后写 final merged compatibility WAV，并导出 bounded timing/evidence 字段，例如 provider mode、first byte、first chunk、first playable、chunk format class、chunk size classes、fallback status 与 artifact-route use。

Bounded fixed-text smoke passed against a temporary local-only OPC sidecar and temporary HIMO forward. Final passing probes used `cosyvoice3_http_chunked_wav`, produced one- and two-segment results, recorded first playable before full response completion, and did not use the artifact route. Browser/Owner E2E was not run. The current artifact `/synthesize` route remains the default and fallback, provider interfaces and providerFactory defaults are unchanged, and no ASR/LLM provider route/model, `.env`, secrets, persistent tunnels, `/recognize`, or Walla WEM were touched.

固定公开短句的 bounded smoke 已通过：使用一个 temporary local-only OPC sidecar 与 temporary HIMO forward。最终通过的 probes 使用 `cosyvoice3_http_chunked_wav`，产出一段与两段 segment 结果，记录 first playable before full response completion，且未使用 artifact route。Browser/Owner E2E 未运行。当前 artifact `/synthesize` 路径仍是默认与 fallback；provider interface 与 providerFactory default 未变；未触 ASR/LLM provider route/model、`.env`、secrets、persistent tunnels、`/recognize` 或 Walla WEM。

Recommended next step after landing: `WP-JOI-COSYVOICE3-STREAMING-BROWSER-QUEUE-E2E-SMOKE-01`, using the default-off streaming gate to prove browser playback truth and Owner UX. If the browser path proves earlier first audio but continuation gaps remain, follow with `WP-JOI-TTS-COSYVOICE3-STREAMING-PLAYBACK-GAP-REDUCTION-01`.

Landing 后推荐下一步：`WP-JOI-COSYVOICE3-STREAMING-BROWSER-QUEUE-E2E-SMOKE-01`，用 default-off streaming gate 验证 browser playback truth 与 Owner UX。如果浏览器路径证明首音频更早但 continuation gap 仍长，则进入 `WP-JOI-TTS-COSYVOICE3-STREAMING-PLAYBACK-GAP-REDUCTION-01`。

## TTFA Synthetic Harness / TTFA 合成测量工具

`WP-JOI-TTS-TTFA-SYNTHETIC-HARNESS-01` is REVIEW READY / NO_COMMIT on baseline `bb8a746a41adb6adadebfec8874f5c674e427fdb`. It adds `scripts/debug/ttsTtfaSyntheticHarness.mjs` plus `tests/scripts/ttsTtfaSyntheticHarness.test.ts` as the P0 follow-up recommended by Doc 234.

`WP-JOI-TTS-TTFA-SYNTHETIC-HARNESS-01` 当前处于 REVIEW READY / NO_COMMIT，baseline 为 `bb8a746a41adb6adadebfec8874f5c674e427fdb`。它新增 `scripts/debug/ttsTtfaSyntheticHarness.mjs` 与 `tests/scripts/ttsTtfaSyntheticHarness.test.ts`，作为 Doc 234 推荐的 P0 follow-up。

The harness is deterministic and synthetic only. It models provider modes `artifact`, `chunked`, `streaming`, `realtime`, and `unknown`, with built-in scenarios for CosyVoice artifact baseline, shorter artifact chunks, artifact prefetch, streaming low TTFA, realtime transport target, slow-LLM/fast-TTS, and fast-LLM/fast-TTS. It computes the Doc 234 target bands for speech end -> first semantic audio, TTS request -> first playable, early/continuation queue gap, and mid-turn hard failure, plus bounded segment timing, underrun, prefetch, and cancel-latency metrics.

该 harness 仅为 deterministic synthetic 工具。它建模 `artifact`、`chunked`、`streaming`、`realtime` 与 `unknown` provider modes，并内置 CosyVoice artifact baseline、shorter artifact chunks、artifact prefetch、streaming low TTFA、realtime transport target、slow-LLM/fast-TTS 与 fast-LLM/fast-TTS 场景。它计算 Doc 234 的 speech end -> first semantic audio、TTS request -> first playable、early/continuation queue gap、mid-turn hard failure 分级，并输出有界 segment timing、underrun、prefetch 与 cancel-latency metrics。

The CLI supports `node scripts/debug/ttsTtfaSyntheticHarness.mjs --scenario all` and `--json-out /tmp/joi-*/out.json`. Output is bounded JSON only: no raw transcript, prompt, memory, provider body, audio bytes, base64, secrets, or provider request payloads. It does not call real providers, does not run runtime/browser/OPC, does not call `/recognize` or `/synthesize`, and changes no ASR/TTS/LLM route, model, or provider interface.

CLI 支持 `node scripts/debug/ttsTtfaSyntheticHarness.mjs --scenario all` 与 `--json-out /tmp/joi-*/out.json`。输出仅为 bounded JSON：不含 raw transcript、prompt、memory、provider body、audio bytes、base64、secrets 或 provider request payload。本 WP 不调用真实 provider，不运行 runtime/browser/OPC，不调用 `/recognize` 或 `/synthesize`，也不改变 ASR/TTS/LLM route、model 或 provider interface。

Recommended next step after landing: use the harness output to choose between `WP-JOI-TTS-COSYVOICE-STREAMING-FEASIBILITY-SPIKE-01` and `WP-JOI-VOICE-LLM-FIRST-TOKEN-LATENCY-NETWORK-ATTRIBUTION-01`, depending on whether Owner wants to attack provider TTFA or LLM first-speakable latency first.

Landing 后推荐下一步：用该 harness 输出在 `WP-JOI-TTS-COSYVOICE-STREAMING-FEASIBILITY-SPIKE-01` 与 `WP-JOI-VOICE-LLM-FIRST-TOKEN-LATENCY-NETWORK-ATTRIBUTION-01` 之间选择，取决于 Owner 想先打 provider TTFA 还是 LLM first-speakable latency。

## TTS First Audio TTFA / Provider Spike DEC

`WP-JOI-TTS-FIRST-AUDIO-TTFA-AND-CONTINUATION-GAP-PROVIDER-SPIKE-DEC-01` is REVIEW READY / NO_COMMIT on baseline `e01eacd77d66ffc590c2f07f45e86f75fec32d06`. It adds Doc 234 as a docs-only DEC / spike plan after the latest real E2E session `debug-kob8pc` / `/tmp/joi-owner-continuous-exports/debug-kob8pc/1782400683494/` and analyzer output `/tmp/joi-e2e-asr-abort-guard-rerun-analysis/20260625T151000Z/analysis.json`.

`WP-JOI-TTS-FIRST-AUDIO-TTFA-AND-CONTINUATION-GAP-PROVIDER-SPIKE-DEC-01` 当前处于 REVIEW READY / NO_COMMIT，baseline 为 `e01eacd77d66ffc590c2f07f45e86f75fec32d06`。它在最新真实 E2E session `debug-kob8pc` / `/tmp/joi-owner-continuous-exports/debug-kob8pc/1782400683494/` 与 analyzer `/tmp/joi-e2e-asr-abort-guard-rerun-analysis/20260625T151000Z/analysis.json` 之后新增 Doc 234，作为 docs-only DEC / spike plan。

Latest evidence: ASR abort / timeout / failed-empty is clean in the latest run, ASR final p50 is about `344ms`, LLM first token p50 is about `1.9s`, LLM final p50 is about `3.3s`, CosyVoice first artifact p50 is about `3.5s`, final artifact p95 is about `14s`, and the worst artifact turn is about `20s`. Early -> continuation and continuation -> main mechanics improved, but the user-visible blocker is now first audible semantic latency and mid-turn artifact/queue gaps.

最新证据：ASR abort / timeout / failed-empty 在最新运行中为 clean，ASR final p50 约 `344ms`，LLM first token p50 约 `1.9s`，LLM final p50 约 `3.3s`，CosyVoice first artifact p50 约 `3.5s`，final artifact p95 约 `14s`，最慢 artifact turn 约 `20s`。Early -> continuation 与 continuation -> main 机械链路已改善，但用户可感知阻塞已经转移到 first audible semantic latency 与 mid-turn artifact/queue gaps。

Doc 234 proposes TTFA bands: Green `<1000ms`, Yellow `1000-1800ms`, Red `>1800ms` for common turns, and hard failure for mid-turn gap `>2000ms` after early audio. It compares five paths: keep CosyVoice artifact mode and optimize orchestration, test CosyVoice local streaming feasibility, add a second low-TTFA TTS provider, evaluate realtime voice provider as transport rather than JOI governance replacement, and reduce LLM first-token/opening latency. It recommends P0 `WP-JOI-TTS-TTFA-SYNTHETIC-HARNESS-01`, then CosyVoice streaming feasibility, then second-provider low-TTFA spike, then LLM opening strategy, then barge-in/cancel hardening only after first-audio latency is bounded.

Doc 234 提议 TTFA 分级：Green `<1000ms`，Yellow `1000-1800ms`，常规轮次 `>1800ms` 为 Red，early audio 后 mid-turn gap `>2000ms` 为 hard failure。它比较五条路线：保留 CosyVoice artifact mode 并优化 orchestration、验证 CosyVoice local streaming feasibility、加入第二个低 TTFA TTS provider、把 realtime voice provider 作为 transport 而非 JOI governance replacement 来评估、以及降低 LLM first-token/opening latency。推荐顺序是 P0 `WP-JOI-TTS-TTFA-SYNTHETIC-HARNESS-01`，随后 CosyVoice streaming feasibility，再 second-provider low-TTFA spike，再 LLM opening strategy，最后在 first-audio latency 有界后推进 barge-in/cancel hardening。

This WP does not implement provider integration, does not call provider APIs, does not run runtime/browser/OPC, does not call `/recognize` or `/synthesize`, does not change ASR/TTS/LLM route/model/interface, does not wire Gemma into JOI runtime, does not edit `.env`, and does not touch persistent tunnels or Walla WEM.

本 WP 不实现 provider integration，不调用 provider API，不运行 runtime/browser/OPC，不调用 `/recognize` 或 `/synthesize`，不改变 ASR/TTS/LLM route/model/interface，不把 Gemma 接入 JOI runtime，不编辑 `.env`，也不触 persistent tunnels 或 Walla WEM。


## Early TTS Playback Truth / 提前 TTS 播放真值

`WP-JOI-EARLY-TTS-FINAL-PREFIX-RECONCILIATION-SERVER-TRUTH-FIX-02` is REVIEW READY / NO_COMMIT on baseline `c76a890`. It follows Owner E2E export `debug-q18ghl` / `/tmp/joi-owner-continuous-exports/debug-q18ghl/1782116508952`. Owner addendum clarified the product failure: early TTS plays A, then after a gap final/main TTS can replay A+B/C as if starting the turn again. The target behavior is early A -> continuation B+C, or skip final/main TTS when early already covered the full final speakable text.

`WP-JOI-EARLY-TTS-FINAL-PREFIX-RECONCILIATION-SERVER-TRUTH-FIX-02` 当前处于 REVIEW READY / NO_COMMIT，baseline 为 `c76a890`。它承接 Owner E2E export `debug-q18ghl` / `/tmp/joi-owner-continuous-exports/debug-q18ghl/1782116508952`。Owner addendum 明确了产品失败形态：Early TTS 先播放 A，随后隔了一段 gap，final/main TTS 又像重新开始整轮一样播放 A+B/C。目标行为是 early A -> continuation B+C；如果 early 已覆盖完整 final speakable text，则 final/main TTS 应 skip/no-op。

Root cause is timing plus evidence semantics, not identity routing. The WebSocket `early_tts_playback_truth` path accepts matching parent-owned early segment truth, but the observed export showed about `1758ms` from early artifact readiness to browser playback start while the server only waited `1500ms`. The fix raises the bounded wait to `2200ms`, keeps the same-turn / same-segment / early-lane guard, and records bounded continuation semantics: `finalTtsContinuationMode`, `finalTtsDuplicateType`, `finalTtsContinuationTextGenerated`, `finalTtsSkippedBecauseEarlyCoveredFullFinal`, text length classes, and server-side wait/match status.

根因是 timing 加 evidence semantics，不是 identity routing。WebSocket `early_tts_playback_truth` 路径可以消费匹配的 parent-owned early segment truth，但该 export 显示 early artifact ready 到 browser playback start 约 `1758ms`，而服务器之前只等 `1500ms`。修复把 bounded wait 提到 `2200ms`，保持 same-turn / same-segment / early-lane guard，并记录有界 continuation 语义：`finalTtsContinuationMode`、`finalTtsDuplicateType`、`finalTtsContinuationTextGenerated`、`finalTtsSkippedBecauseEarlyCoveredFullFinal`、text length classes，以及 server-side wait/match status。

The offline latency analyzer now distinguishes `early_tts_final_prefix_duplicate`, `early_tts_final_multi_sentence_duplicate`, `early_tts_final_whole_turn_replay`, and `early_tts_final_continuation_gap`. Re-analyzing `debug-q18ghl` reports the problematic turn as `whole_turn_replay`, with early played text length `43`, final/main text length `62`, and early segment end -> main playback start gap `2566ms`. Other turns also show gap risk even when de-dup succeeds, so if the next E2E confirms de-dup but the pause still feels unnatural, open `WP-JOI-TTS-FIRST-SEGMENT-STREAMING-CONTINUATION-GAP-REDUCTION-01`.

Offline latency analyzer 现在区分 `early_tts_final_prefix_duplicate`、`early_tts_final_multi_sentence_duplicate`、`early_tts_final_whole_turn_replay` 与 `early_tts_final_continuation_gap`。重跑 `debug-q18ghl` 后，问题轮被标为 `whole_turn_replay`，early played text length 为 `43`，final/main text length 为 `62`，early segment end -> main playback start gap 为 `2566ms`。其他轮即使 de-dup 成功，也可能存在 gap risk；所以下一轮 E2E 如果 de-dup 已通过但停顿仍显得不自然，应进入 `WP-JOI-TTS-FIRST-SEGMENT-STREAMING-CONTINUATION-GAP-REDUCTION-01`。

Validation passed: TDD RED covered observed `1750ms` lag, exact-prefix continuation, multi-sentence continuation, whole-final skip/no-op, missing playback truth, wrong turn/segment/lane truth, and the `你好` vs `你好像` boundary guard. `git diff --check`, `npm run build`, targeted vitest `92 passed`, and `JOI_FROZEN_EXCEPTION=DEC-150_FIRST_SPEAKABLE_CHUNK_EARLY_TTS npm run after:verify` passed with `2948 passed | 2 skipped`. No provider route/model/interface, public debug console, runtime/browser/OPC, `/recognize`, `/synthesize`, `.env`, secrets, persistent tunnel lifecycle, commit, push, or Walla WEM touch.

Validation 已通过：TDD RED 覆盖 observed `1750ms` lag、exact-prefix continuation、multi-sentence continuation、whole-final skip/no-op、missing playback truth、wrong turn/segment/lane truth，以及 `你好` vs `你好像` boundary guard。`git diff --check`、`npm run build`、targeted vitest `92 passed` 与 `JOI_FROZEN_EXCEPTION=DEC-150_FIRST_SPEAKABLE_CHUNK_EARLY_TTS npm run after:verify` 均通过，结果为 `2948 passed | 2 skipped`。未触 provider route/model/interface、public debug console、runtime/browser/OPC、`/recognize`、`/synthesize`、`.env`、secrets、persistent tunnel lifecycle、commit、push 或 Walla WEM。


## Parenthetical Aside Intent Extraction / 括号旁白意图提取

DEC-151 (`VOICE_PARENTHETICAL_ASIDE_TO_DELIVERY_INTENT`) is drafted as Doc 232 after `ff9e3b1`. It keeps the safety baseline that raw parenthetical aside is never `speakableText` and must not enter TTS, spoken preview, memory, public debug output, Unity raw text, or user-visible transcript.

DEC-151（`VOICE_PARENTHETICAL_ASIDE_TO_DELIVERY_INTENT`）已作为 Doc 232 起草，承接 `ff9e3b1`。它保留安全 baseline：raw parenthetical aside 永远不是 `speakableText`，不得进入 TTS、spoken preview、memory、public debug output、Unity raw text 或 user-visible transcript。

Useful parenthetical intent may only become bounded `innerStateClass`, `deliveryIntentClass`, pause/rhythm hint, future `presentationIntent`, or safe natural rendering for user-facing semantic parentheticals. Metadata must be bounded class names only; no prompt/system/tool/provider/debug/latency/raw memory leakage.

有用括号意图只能成为 bounded `innerStateClass`、`deliveryIntentClass`、pause/rhythm hint、future `presentationIntent`，或 user-facing semantic parenthetical 的安全自然渲染。Metadata 只能是 bounded class names；不得泄漏 prompt/system/tool/provider/debug/latency/raw memory。

Relationship: DEC-148 remains the TTS speakable-output gate, DEC-149 scaffold echo suppression remains required, DEC-150 early TTS may only use verified speakable candidates, DEC-146 remains a transitional sanitizer, and `ff9e3b1` remains the safety baseline. Existing code named `parentheticalAsideSuppression` may remain as safety-layer naming; product architecture should say Parenthetical Aside Intent Extraction and Speakable Rendering.

`WP-JOI-VOICE-PARENTHETICAL-ASIDE-TO-DELIVERY-INTENT-IMPLEMENT-01` is now REVIEW READY / NO_COMMIT on baseline `8a7f857`. The implementation keeps raw parenthetical aside out of TTS while extracting useful delivery/stage/inner-state intent into bounded metadata classes and rendering semantic user-facing parentheticals into natural speakable punctuation. The bounded responseTiming surface now carries `parentheticalAsideDecision`, `parentheticalAsideClass`, `innerStateClass`, `deliveryIntentClass`, `pauseRhythmClass`, `presentationIntentClass`, and `speakableRenderingClass`; the offline Owner Continuous latency analyzer counts those bounded classes without exposing raw aside text. Public debug UI, provider routes/models/interfaces, `.env`, runtime, browser smoke, OPC, `/recognize`, and `/synthesize` were not touched in this WP.

`WP-JOI-VOICE-PARENTHETICAL-ASIDE-TO-DELIVERY-INTENT-IMPLEMENT-01` 目前处于 REVIEW READY / NO_COMMIT，baseline 为 `8a7f857`。实现继续禁止 raw parenthetical aside 进入 TTS，同时把有用的 delivery/stage/inner-state 意图提取为 bounded metadata classes，并把 user-facing semantic parenthetical 渲染为自然可朗读标点。Bounded responseTiming 现在携带 `parentheticalAsideDecision`、`parentheticalAsideClass`、`innerStateClass`、`deliveryIntentClass`、`pauseRhythmClass`、`presentationIntentClass` 与 `speakableRenderingClass`；offline Owner Continuous latency analyzer 只统计这些 bounded classes，不暴露 raw aside text。本 WP 未触 public debug UI、provider routes/models/interfaces、`.env`、runtime、browser smoke、OPC、`/recognize` 或 `/synthesize`。

## Realtime Voice One-Week Demo Gate Plan / 实时语音一周 Demo Gate 冲刺计划

Doc 231 (`Docs/231_JOI_Realtime_Voice_One_Week_Demo_Gate_Plan_zh.md`) is the current one-week sprint gate extraction from Doc 230. It does not replace Doc 230; it compresses the next seven days into a controlled single-Owner demo path.

Doc 231（`Docs/231_JOI_Realtime_Voice_One_Week_Demo_Gate_Plan_zh.md`）是当前从 Doc 230 提取的一周冲刺 gate 计划。它不替代 Doc 230；它只把未来七天压缩为受控 single-Owner demo path。

The critical path is: Day 1 DEC-148 Speakable Output Contract E2E smoke, Day 2 realtime voice latency baseline, Day 3 First Speakable Chunk / Early TTS DEC, Day 4 minimal early TTS implementation, Day 5 first segment / browser playback evidence, Day 6 minimal controlled barge-in/cancel hardening, and Day 7 final Owner E2E demo gate.

关键路径为：Day 1 DEC-148 Speakable Output Contract E2E smoke，Day 2 realtime voice latency baseline，Day 3 First Speakable Chunk / Early TTS DEC，Day 4 minimal early TTS implementation，Day 5 first segment / browser playback evidence，Day 6 minimal controlled barge-in/cancel hardening，Day 7 final Owner E2E demo gate。

The sprint explicitly forbids local LLM route swaps, broad provider comparisons, new TTS providers, multi-speaker/group mode, biometric speaker ID, full AEC/noise-suppression implementation, raw audio retention, prosody provider fields, and product-system backlog expansion unless a future WP separately authorizes them.

该 sprint 明确禁止 local LLM route swap、broad provider comparison、new TTS provider、multi-speaker/group mode、biometric speaker ID、full AEC/noise suppression implementation、raw audio retention、prosody provider fields，以及未经后续 WP 授权的 product-system backlog 扩张。

## First Speakable Chunk / Early TTS / 首个可朗读语义块与提前 TTS

DEC-150 (`FIRST_SPEAKABLE_CHUNK_EARLY_TTS`) has been prepared as the Day 3 governance gate for the one-week realtime voice demo sprint. It is based on the Day 2 latency baseline `debug-iym7wv` / `/tmp/joi-owner-continuous-exports/debug-iym7wv/1782025533469`, where speech end -> main playback start measured about `10057ms` p50 and `20228ms` max, TTS request -> artifact ready measured about `5024ms` p50 and `13784ms` max, LLM request -> final measured about `2545ms` p50, and browser artifact-ready -> playback start measured about `2ms` p50.

DEC-150（`FIRST_SPEAKABLE_CHUNK_EARLY_TTS`）已作为一周 realtime voice demo sprint 的 Day 3 governance gate 起草。它基于 Day 2 latency baseline `debug-iym7wv` / `/tmp/joi-owner-continuous-exports/debug-iym7wv/1782025533469`：speech end -> main playback start 约 `10057ms` p50、`20228ms` max；TTS request -> artifact ready 约 `5024ms` p50、`13784ms` max；LLM request -> final 约 `2545ms` p50；browser artifact-ready -> playback start 约 `2ms` p50。

The key decision is that future early TTS may start from the first verified safe speakable semantic chunk before full LLM finalPayload, but it must never speak raw LLM deltas. Every early chunk must pass DEC-145 Presence/main dedup when relevant, DEC-146 transitional sanitizer, DEC-148 Speakable Output Contract, and DEC-149 scaffold/echo suppression before TTS handoff.

核心决策是：未来 early TTS 可以在 full LLM finalPayload 完成前，从第一个已验证安全的 speakable semantic chunk 开始；但绝不得朗读 raw LLM delta。每个 early chunk 在进入 TTS handoff 前，必须按需通过 DEC-145 Presence/main dedup、DEC-146 transitional sanitizer、DEC-148 Speakable Output Contract 与 DEC-149 scaffold/echo suppression。

The future implementation must prove early TTS request and first segment / first artifact truth, define early segment ids that cannot collide with final turn ids, reconcile early speech with the final answer, mark stale/canceled audio honestly, and avoid fake streaming claims if the current CosyVoice route only exposes a final artifact.

未来实现必须证明 early TTS request 与 first segment / first artifact truth，定义不会与 final turn id 冲突的 early segment id，把 early speech 与 final answer reconciliation，诚实标记 stale/canceled audio，并且如果当前 CosyVoice 路线只能暴露 final artifact，不得伪造 streaming claims。

DEC-150 implementation landed in commit `d8fdd82` as `WP-JOI-FIRST-SPEAKABLE-CHUNK-EARLY-TTS-IMPLEMENT-01`. It is intentionally default-off behind `JOI_FIRST_SPEAKABLE_CHUNK_EARLY_TTS_V0=true`. The pure helper `src/voice/firstSpeakableChunk.ts` detects only the first semantically complete safe sentence/utterance and rejects incomplete fragments, internal strategy language, transcript echo scaffolds, prompt/AI-meta language, too-short/too-long candidates, and duplicate Presence acknowledgements.

DEC-150 implementation 已作为 `WP-JOI-FIRST-SPEAKABLE-CHUNK-EARLY-TTS-IMPLEMENT-01` 在 commit `d8fdd82` landed。它有意保持 default-off，需要 `JOI_FIRST_SPEAKABLE_CHUNK_EARLY_TTS_V0=true`。纯 helper `src/voice/firstSpeakableChunk.ts` 只检测第一个语义完整且安全的句子/短句，并拒绝 incomplete fragment、internal strategy language、transcript echo scaffold、prompt/AI-meta language、too-short/too-long candidate，以及重复 Presence acknowledgement。

The orchestrator path keeps provider interfaces unchanged. When the gate is enabled, it accumulates streamed LLM text, verifies the candidate through the existing DEC-145/146/147/148/149-compatible text guards, starts early TTS with a derived `turnId:early:0` identity before full LLM finalPayload, then reconciles final TTS by removing an already-spoken exact prefix when safe. Final TTS still continues with the remainder; no raw LLM delta is spoken directly.

Orchestrator path 保持 provider interface 不变。gate 开启时，它累计 LLM streamed text，经现有 DEC-145/146/147/148/149-compatible text guards 验证 candidate，用 derived `turnId:early:0` identity 在 full LLM finalPayload 前发起 early TTS，然后在安全 exact-prefix 匹配时从 final TTS 中移除已提前说过的首句。Final TTS 仍继续朗读剩余内容；不会直接朗读 raw LLM delta。

`WP-JOI-VOICE-SPEAKABLE-CONTRACT-OVERTRIM-OPENING-SENTENCE-FIX-01` tightens that reconciliation after Owner E2E session `debug-rv257j` showed a safe natural opening retained in LLM/assistant preview but missing from `ttsRequestTextPreview`. Root cause: final TTS prefix removal used the selected `earlyTtsText` candidate, not proof that the early TTS segment actually produced chunks. The fix only removes a final exact prefix when the early segment has a successful server-side TTS chunk count and no early TTS error; if the early segment is silent or unavailable, final TTS keeps the full safe natural opening.

`WP-JOI-VOICE-SPEAKABLE-CONTRACT-OVERTRIM-OPENING-SENTENCE-FIX-01` 在 Owner E2E session `debug-rv257j` 后收紧该 reconciliation：当时安全自然开场仍在 LLM/assistant preview 中，但从 `ttsRequestTextPreview` 消失。根因是 final TTS prefix removal 使用被选中的 `earlyTtsText` candidate，而不是 early TTS segment 已实际产出 chunk 的证据。修复后，只有 early segment 有成功的 server-side TTS chunk count 且没有 early TTS error 时，才移除 final exact prefix；如果 early segment 静默或不可用，final TTS 会保留完整安全自然开场。

`WP-JOI-EARLY-TTS-PLAYBACK-TRUTH-AND-RECONCILIATION-FIX-01` supersedes the remaining server-chunk assumption after E2E session `debug-obbykl` / `/tmp/joi-owner-continuous-exports/debug-obbykl/1782049557231`: the server produced early `turnId:early:0` TTS chunks and downlink saw them, but the browser exported no early `segmentPlaybackRecords`, so the Owner did not hear earlier semantic audio and the final natural opening was still removed. Final exact-prefix removal must now require authoritative browser playback truth (`playback_started` / `playback_ended` or an approved future equivalent); selected early text, server completion, server chunk emission, and downlink delivery alone are not audible truth.

`WP-JOI-EARLY-TTS-PLAYBACK-TRUTH-AND-RECONCILIATION-FIX-01` 在 E2E session `debug-obbykl` / `/tmp/joi-owner-continuous-exports/debug-obbykl/1782049557231` 后取代剩余的 server-chunk 假设：server 产出了 early `turnId:early:0` TTS chunk，downlink 也看到了它们，但 browser export 没有 early `segmentPlaybackRecords`，因此 Owner 没有更早听到 semantic audio，而 final natural opening 仍被删除。Final exact-prefix removal 现在必须要求权威 browser playback truth（`playback_started` / `playback_ended` 或未来批准的等价事件）；选中的 early text、server completion、server chunk emission、downlink delivery 本身都不是 audible truth。

Bounded responseTiming now records first-speakable and early-TTS truth fields: decision/reason/policy version, detected/verified timestamps, rejected/transform classes, safe text length only, early request/chunk/end timing, early segment id, text class, suppression reason, before-final truth, server completion, chunk emission, playback truth status/timestamps, final reconciliation decision/reason, prefix-removal permission, and reconciliation status. It does not export raw prompt, raw memory, provider messages/body, secrets, raw audio, PCM, base64, or blobs.

Bounded responseTiming 现在记录 first-speakable 与 early-TTS truth fields：decision/reason/policy version、detected/verified timestamps、rejected/transform classes、仅安全文本长度、early request/chunk/end timing、early segment id、text class、suppression reason、before-final truth、server completion、chunk emission、playback truth status/timestamps、final reconciliation decision/reason、prefix-removal permission 与 reconciliation status。不导出 raw prompt、raw memory、provider messages/body、secrets、raw audio、PCM、base64 或 blob。

P0 non-audio synthetic evidence harness landed in commit `eb20122`. P1 canonical Owner Continuous `early-tts-e2e` URL preset landed in commit `18d466d`. `WP-JOI-EARLY-TTS-BROWSER-SEGMENT-PLAYBACK-WIRING-FIX-01` corrected that preset and client playback truth path after E2E session `debug-aic6vh` proved `streamingVoiceRequested=false` / `segmentPlaybackDisabledReason=streaming_flag_absent`: the canonical URL includes `ownerContinuousVoiceV0=1`, `ttsStreamingVerticalSliceV0=1`, `realtimeLatencyV0=1`, `downlinkLagV0=1`, and `ownerContinuousAutoExportV0=1`.

`WP-JOI-EARLY-TTS-BACKEND-STREAMING-GATE-ALIGNMENT-FIX-01` closes the next mismatch found in E2E session `debug-79ihwh`: the browser requested streaming and probed `*-seg-000.wav`, but backend segment artifact writing was not enabled because `JOI_TTS_STREAMING_VERTICAL_SLICE_V0=true` was missing. Future `early-tts-e2e` runtime setup must use both backend gates together: `JOI_FIRST_SPEAKABLE_CHUNK_EARLY_TTS_V0=true` and `JOI_TTS_STREAMING_VERTICAL_SLICE_V0=true`. Use `node scripts/debug/ownerContinuousUrl.mjs runtime-env early-tts-e2e` to print the non-secret gate lines.

Owner Continuous segment playback records now parent-own early ids and export bounded evidence only: `sessionId`, `turnId`, `parentTurnId`, `segmentId` / `earlyTtsSegmentId`, `lane`, requested/attempted/started/ended timestamps, `status`, and bounded disabled/error classes. The offline analyzer indexes records by parent turn and early segment id, so future exports with parent-owned early playback truth should not falsely warn `early_tts_playback_truth_missing`; historical exports without `segmentPlaybackRecords` should still warn. If frontend streaming was requested, early TTS/downlink evidence exists, segment probes hit `HEAD 404`, and no backend segment-writer metadata is present, the analyzer additionally warns `early_tts_backend_streaming_gate_missing`.

P0 non-audio synthetic evidence harness 已在 commit `eb20122` landed。P1 canonical Owner Continuous `early-tts-e2e` URL preset 已在 commit `18d466d` landed。`WP-JOI-EARLY-TTS-BROWSER-SEGMENT-PLAYBACK-WIRING-FIX-01` 在 E2E session `debug-aic6vh` 证明 `streamingVoiceRequested=false` / `segmentPlaybackDisabledReason=streaming_flag_absent` 后修正 preset 与 client playback truth path：canonical URL 现在携带 `ownerContinuousVoiceV0=1`、`ttsStreamingVerticalSliceV0=1`、`realtimeLatencyV0=1`、`downlinkLagV0=1`、`ownerContinuousAutoExportV0=1`。

`WP-JOI-EARLY-TTS-BACKEND-STREAMING-GATE-ALIGNMENT-FIX-01` 关闭 E2E session `debug-79ihwh` 暴露的下一层 mismatch：browser 已请求 streaming 并探测 `*-seg-000.wav`，但 backend segment artifact writer 没有开启，因为 runtime 缺少 `JOI_TTS_STREAMING_VERTICAL_SLICE_V0=true`。未来 `early-tts-e2e` runtime setup 必须同时使用两个 backend gates：`JOI_FIRST_SPEAKABLE_CHUNK_EARLY_TTS_V0=true` 与 `JOI_TTS_STREAMING_VERTICAL_SLICE_V0=true`。用 `node scripts/debug/ownerContinuousUrl.mjs runtime-env early-tts-e2e` 打印非 secret 的 gate 行。

Owner Continuous segment playback records 现在把 early id 归属回 parent turn，只导出 bounded evidence：`sessionId`、`turnId`、`parentTurnId`、`segmentId` / `earlyTtsSegmentId`、`lane`、requested/attempted/started/ended timestamps、`status`、bounded disabled/error classes。离线 analyzer 会同时按 parent turn 与 early segment id 建索引，因此未来带 parent-owned early playback truth 的 export 不应误报 `early_tts_playback_truth_missing`；历史没有 `segmentPlaybackRecords` 的 export 仍应继续 warning。如果 frontend streaming 已请求、early TTS/downlink evidence 存在、segment probe 命中 `HEAD 404`，且没有 backend segment-writer enabled metadata，analyzer 会额外 warning `early_tts_backend_streaming_gate_missing`。

## Realtime Voice Product System Plan / 实时语音产品系统方案

Doc 230 (`Docs/230_JOI_Realtime_Voice_Product_System_Plan_zh.md`) is the current canonical docs-only product-system plan for JOI realtime voice after DEC-144 through DEC-148. It is not a DEC and does not authorize implementation, but it should guide the next 1-2 months of voice WPs.

Doc 230（`Docs/230_JOI_Realtime_Voice_Product_System_Plan_zh.md`）是 DEC-144 至 DEC-148 之后 JOI realtime voice 的当前 canonical docs-only 产品系统方案。它不是 DEC，也不授权实现，但应指导未来 1-2 个月的 voice WP。

The plan reframes the work as an integrated system rather than separate latency/TTS/playback fixes. Required lanes include Acoustic Frontend, Input/ASR, Turn State, User Interrupt Classification, Target Speaker / Owner Speech, Multi-Speaker Presence, Environmental Audio Event, Presence, Semantic LLM, Speakable Output Contract, TTS Segment, Playback Truth, Barge-in / Cancel, Evidence / Export, Privacy / Retention, Voice Memory Eligibility, Device Capability, Degraded Mode, and Future Prosody.

该方案把 voice 工作从零散 latency/TTS/playback 修补重构为一体化产品系统。必要 lane 包括 Acoustic Frontend、Input/ASR、Turn State、User Interrupt Classification、Target Speaker / Owner Speech、Multi-Speaker Presence、Environmental Audio Event、Presence、Semantic LLM、Speakable Output Contract、TTS Segment、Playback Truth、Barge-in / Cancel、Evidence / Export、Privacy / Retention、Voice Memory Eligibility、Device Capability、Degraded Mode 与 Future Prosody。

Immediate recommendation: do not continue feature-level patching, do not start local LLM first, and do not start early TTS before speakable/E2E and product-system contracts are landed. After Doc 230 lands, the next technical WP should be a speakable contract E2E smoke/regression path or `WP-JOI-REALTIME-VOICE-LATENCY-BASELINE-V2-01`; First Speakable Chunk / Early TTS governance has now been prepared as DEC-150 after checking `DECISION_LOG.md`.

即时建议：不要继续 feature-level patching，不要先启动 local LLM，也不要在 speakable/E2E 与产品系统契约 landing 前启动 early TTS。Doc 230 landing 后，下一技术 WP 应为 speakable contract E2E smoke/regression path 或 `WP-JOI-REALTIME-VOICE-LATENCY-BASELINE-V2-01`；First Speakable Chunk / Early TTS governance 已在检查 `DECISION_LOG.md` 后以 DEC-150 起草。

## Speakable Output Contract / 可朗读输出契约

DEC-148 (`VOICE_SPEAKABLE_OUTPUT_CONTRACT`) has landed as the durable Speakable Output Contract layer for JOI realtime voice. It answers the post-DEC-146 problem: a sanitizer hotfix can block confirmed leaked phrases, but long-term product-grade voice needs a contract that separates internal response strategy from what JOI may actually say aloud.

DEC-148（`VOICE_SPEAKABLE_OUTPUT_CONTRACT`）已作为 JOI realtime voice 的长期可朗读输出契约层 landed。它回应 DEC-146 之后的问题：sanitizer hotfix 可以拦住已证实泄漏的话术，但长期产品级语音需要把内部回应策略与 JOI 真正可朗读的文本分开治理。

The contract defines three layers: `internalStrategy` is model-side planning / therapeutic or safety scaffolding and is never sent to TTS or exported raw; `deliveryIntent` is a bounded class such as `soft_grounding`, `warm_presence`, `low_pressure`, or `concerned_but_calm`; `speakableText` is the only user-facing text safe for TTS handoff.

该契约定义三层：`internalStrategy` 是模型侧计划、治疗/安全脚手架，永不进入 TTS 或 raw export；`deliveryIntent` 是 bounded class，例如 `soft_grounding`、`warm_presence`、`low_pressure`、`concerned_but_calm`；`speakableText` 是唯一允许交给 TTS 的用户可听文本。

TTS handoff and future first-speakable-chunk early TTS must not use raw LLM final text or raw LLM deltas directly. The intended path is: LLM stream/final text -> candidate speakable segmentation -> internalStrategy / deliveryIntent / speakableText separation -> DEC-145 semantic dedup if Presence exists -> DEC-146 transitional sanitizer -> DEC-148 contract verifier -> TTS handoff -> playback evidence.

TTS handoff 与未来 first-speakable-chunk early TTS 不得直接使用 raw LLM final text 或 raw LLM deltas。目标路径为：LLM stream/final text -> candidate speakable segmentation -> internalStrategy / deliveryIntent / speakableText separation -> DEC-145 semantic dedup if Presence exists -> DEC-146 transitional sanitizer -> DEC-148 contract verifier -> TTS handoff -> playback evidence。

DEC-146 remains valid as a transitional sanitizer and hotfix guard, but DEC-148 supersedes blacklist-as-architecture. Future implementation must classify categories such as `internal_strategy_language`, `therapeutic_technique_description`, `analysis_scaffold`, `meta_response_strategy`, `ai_or_system_meta_language`, `prompt_like_language`, `unsafe_partial_fragment`, `acknowledgement_duplicate_after_presence`, `internal_boundary_disclaimer`, and `raw_tool_or_provider_artifact` rather than endlessly adding exact phrases.

DEC-146 仍作为 transitional sanitizer 与 hotfix guard 有效，但 DEC-148 取代“把 blacklist 当 architecture”的做法。未来实现必须分类识别 `internal_strategy_language`、`therapeutic_technique_description`、`analysis_scaffold`、`meta_response_strategy`、`ai_or_system_meta_language`、`prompt_like_language`、`unsafe_partial_fragment`、`acknowledgement_duplicate_after_presence`、`internal_boundary_disclaimer`、`raw_tool_or_provider_artifact` 等类别，而不是无限追加精确短语。

DEC-149 (`VOICE_MAIN_TTS_SCAFFOLD_RESPONSE_SUPPRESSION`) now extends the same contract for the Day 1 E2E failure where main TTS audibly said scaffold or echo phrases such as `你刚刚说的是...`, `你说的是...`, and `我在，你可以继续说`. The implementation keeps the route/provider/interface unchanged and adds bounded `userIntentClass` handling plus scaffold classes before TTS handoff. Non-allowed scaffold replies are transformed to the product fallback `我在，你可以慢慢说。`; transcript confirmation wording is allowed only when a bounded transcript-confirmation intent explicitly requests it.

DEC-149（`VOICE_MAIN_TTS_SCAFFOLD_RESPONSE_SUPPRESSION`）现已在同一契约层扩展 Day 1 E2E 失败项：主 TTS 曾可听见 `你刚刚说的是...`、`你说的是...`、`我在，你可以继续说` 这类 scaffold / echo phrase。实现保持 route / provider / interface 不变，在 TTS handoff 前增加 bounded `userIntentClass` 与 scaffold classes。非授权 scaffold 回复会被转换为产品 fallback `我在，你可以慢慢说。`；只有 bounded transcript-confirmation intent 明确要求时，才允许 transcript confirmation 句式通过。

`WP-JOI-VOICE-EVIDENCE-PREVIEW-SEMANTICS-REDACTION-IMPLEMENT-01` narrows responseTiming / latency preview semantics after DEC-149. User-facing playback previews must represent post-contract speakable / actual playback text, not raw pre-contract candidates. `assistantTextPreview` is now rewritten at TTS handoff to the verified playback text; unsafe raw LLM preview fields are emptied and represented by bounded `llmOutputPreviewRedactionClass` values such as `internal_strategy_language`, `main_tts_echo_scaffold`, `prompt_like_language`, or `raw_tool_or_provider_artifact`. The offline latency analyzer no longer uses `assistantTextPreview` as a playback fallback, but still reports forbidden marker class/count summaries without printing full raw text. Public debug console was intentionally left unchanged.

`WP-JOI-VOICE-EVIDENCE-PREVIEW-SEMANTICS-REDACTION-IMPLEMENT-01` 已在 DEC-149 之后收窄 responseTiming / latency preview 语义。面向用户的 playback preview 必须表示 post-contract speakable / actual playback text，而不是 raw pre-contract candidate。`assistantTextPreview` 现在会在 TTS handoff 时改写为已验证 playback text；不安全的 raw LLM preview 会清空，并用 bounded `llmOutputPreviewRedactionClass`（如 `internal_strategy_language`、`main_tts_echo_scaffold`、`prompt_like_language`、`raw_tool_or_provider_artifact`）表示类别。离线 latency analyzer 不再用 `assistantTextPreview` 作为 playback fallback，但仍保留 forbidden marker class/count summary，且不打印完整 raw text。公共 debug console 有意未改。

Day 1 voice gate has since passed after DEC-149 implementation landed and the real LLM Speakable Output Contract E2E smoke was rerun with explicit Owner audible confirmation.

Day 1 voice gate 已在 DEC-149 implementation landing 后，通过 real LLM Speakable Output Contract E2E smoke 重跑与 Owner 明确听感确认。

`WP-JOI-VOICE-SPEAKABLE-CONTRACT-PARENTHETICAL-ASIDE-SUPPRESSION-01` closes a later DEC-148 gap found in Early TTS E2E session `debug-24omuz`: one turn placed a parenthetical aside in both assistant text and `ttsRequestText`, so CosyVoice correctly spoke it. The contract now suppresses non-speakable parentheticals before TTS handoff, including stage directions, internal/debug/latency/process annotations, and meta parentheticals, while preserving natural semantic parentheses. The same shared guard is used by DEC-150 first-speakable chunk detection so early TTS cannot start from a parenthetical aside.

`WP-JOI-VOICE-SPEAKABLE-CONTRACT-PARENTHETICAL-ASIDE-SUPPRESSION-01` 关闭了 Early TTS E2E session `debug-24omuz` 暴露的 DEC-148 缺口：某一轮把括号旁白同时放进 assistant text 与 `ttsRequestText`，因此 CosyVoice 按请求正常读出。当前 contract 会在 TTS handoff 前抑制不可朗读括号内容，包括 stage direction、internal/debug/latency/process annotation 与 meta parenthetical，同时保留自然语义括号。DEC-150 first-speakable chunk detection 也复用同一 guard，避免 early TTS 从括号旁白启动。

## TTS First-audio Latency Diagnostics / TTS 首音频延迟诊断

Doc 226 / DEC-140 covers `WP-VOICE-TTS-FIRST-AUDIO-LATENCY-DIAGNOSTICS-01`. The current implementation adds bounded CosyVoice TTS diagnostics for first chunk start/completion, chunk duration distribution, slowest chunk, WAV merge, artifact write, artifact readiness, and the artifact-after-completion limitation.

Doc 226 / DEC-140 覆盖 `WP-VOICE-TTS-FIRST-AUDIO-LATENCY-DIAGNOSTICS-01`。当前实现新增有界 CosyVoice TTS diagnostics，覆盖 first chunk start/completion、chunk duration distribution、slowest chunk、WAV merge、artifact write、artifact readiness，以及 artifact-after-completion 限制。

This is diagnostics only. It changes no CosyVoice synthesis behavior, chunk size, timeout, speed, voice, output format, provider interface, ASR/LLM behavior, WebSocket schema, playback semantics, TTS streaming, R2 streaming, AudioWorklet, Unity, `.env`, or raw-audio export.

这只是 diagnostics。它不改变 CosyVoice synthesis behavior、chunk size、timeout、speed、voice、output format、provider interface、ASR/LLM behavior、WebSocket schema、playback semantics、TTS streaming、R2 streaming、AudioWorklet、Unity、`.env` 或 raw-audio export。

Runtime smoke `debug-lu6vl7` is complete. The Owner ran the five-line short script in the Win11 local browser with headphones; all five replies autoplayed, waveform UI stayed visible, and there was no silence, truncation, or odd noise. Auto-export produced valid transcript/log/latency/downlink JSON, five truthful playback records, `audio_artifact_missing=0`, `autoplay_rejected=0`, and no raw audio / PCM / base64 / blob fields.

Runtime smoke `debug-lu6vl7` 已完成。Owner 在 Win11 本地浏览器、耳机模式下完成五句短测；五句全部自动出声，waveform UI 可见，没有无声、截断或怪声。Auto-export 产出 valid transcript/log/latency/downlink JSON，5 条真实 playback record，`audio_artifact_missing=0`，`autoplay_rejected=0`，且无 raw audio / PCM / base64 / blob 字段。

The key finding is architectural: Turn 3 took about `11.5s` LLM plus `36.7s` TTS. The first CosyVoice chunk completed at about `5.1s`, but playback could not start until all seven chunks were synthesized, merged, and written as a final WAV artifact. Turn 4 showed the same pattern at a smaller scale, about `8.6s` LLM plus `22.4s` TTS. Treat the next voice-latency step as a TTS first-audio optimization predecision or R2 streaming predecision, not an ASR, endpointing, LLM truncation, or browser playback fix.

关键发现是架构性的：第三句约 `11.5s` LLM 加 `36.7s` TTS。首个 CosyVoice chunk 约 `5.1s` 已完成，但当前路径必须等待 7 个 chunk 全部串行合成、merge 并写成最终 WAV artifact 后才能开始播放。第四句也呈现同一模式，只是规模较小，约 `8.6s` LLM 加 `22.4s` TTS。下一步语音延迟工作应视为 TTS first-audio optimization predecision 或 R2 streaming predecision，而不是 ASR、endpointing、LLM truncation 或浏览器播放修复。

Codex's in-app browser is still not suitable for microphone authorization; browser voice validation must use the Win11 local browser.

Codex 内置浏览器仍不适合麦克风授权；browser voice validation 必须使用 Win11 本地浏览器。

Doc 227 adds the docs-only TTS first-audio optimization predecision. It recommends `WP-VOICE-TTS-FIRST-PLAYABLE-CHUNK-PROTOTYPE-PRECHECK` as the next primary WP, followed by `WP-VOICE-R2-STREAMING-PREDECISION` only after first playable chunk contract boundaries are understood. Response length policy and CosyVoice prosody/artifact diagnostics remain parallel candidates.

Doc 227 新增 docs-only TTS first-audio optimization predecision。推荐下一主线 WP 为 `WP-VOICE-TTS-FIRST-PLAYABLE-CHUNK-PROTOTYPE-PRECHECK`，只有在 first playable chunk contract 边界被理解后，才进入 `WP-VOICE-R2-STREAMING-PREDECISION`。Response length policy 与 CosyVoice prosody/artifact diagnostics 保持为并行候选。


Doc 228 adds the docs-only first playable chunk prototype precheck. The conclusion is cautiously feasible: a tiny behind-flag prototype may write each successful CosyVoice synthesis chunk as a segment-level WAV artifact and queue it in the browser, but only if playback truthfulness, ordering, barge-in cancellation, auto-export evidence, no-raw-audio export, and rollback stay intact. `audio_artifact_ready` should remain final merged artifact readiness; segment readiness needs separate metadata such as `audio_segment_ready` or `first_playable_segment_ready`.

Doc 228 新增 docs-only first playable chunk prototype precheck。结论是谨慎可行：一个极小 behind-flag prototype 可以把每个成功的 CosyVoice synthesis chunk 写成 segment-level WAV artifact 并在浏览器排队播放，但前提是 playback truthfulness、顺序、barge-in cancellation、auto-export evidence、不导出 raw audio 和 rollback 全部保持 intact。`audio_artifact_ready` 应继续表示最终 merged artifact ready；segment readiness 需要独立 metadata，例如 `audio_segment_ready` 或 `first_playable_segment_ready`。

Recommended next WP: `WP-VOICE-TTS-FIRST-PLAYABLE-CHUNK-PROTOTYPE-01`, starting with RED contract tests and a HARD STOP if schema, endpoint, or provider-interface changes are required. Alternative: `WP-VOICE-R2-STREAMING-PREDECISION-01` if Owner prefers defining streaming contract first.

推荐下一 WP：`WP-VOICE-TTS-FIRST-PLAYABLE-CHUNK-PROTOTYPE-01`，先做 RED contract tests；若发现必须改 schema、endpoint 或 provider interface，则 HARD STOP。备选为 `WP-VOICE-R2-STREAMING-PREDECISION-01`，适用于 Owner 想先定义 streaming contract 的情况。

## LLM + TTS Streaming Vertical Slice Prototype / LLM + TTS 流式纵切原型

Doc 229 covers `WP-VOICE-LLM-TTS-STREAMING-VERTICAL-SLICE-PROTOTYPE-01`. It implements a tiny, debug-only, behind-flag first-playable-segment prototype on top of Doc 228's precheck. The default route remains the accepted final-WAV artifact route.

Doc 229 覆盖 `WP-VOICE-LLM-TTS-STREAMING-VERTICAL-SLICE-PROTOTYPE-01`。它在 Doc 228 precheck 之后实现一个极小、debug-only、behind-flag 的 first-playable-segment 原型。默认路线仍然是已接受的 final-WAV artifact route。

The prototype requires both `?ttsStreamingVerticalSliceV0=1` in the Win11 local browser and `JOI_TTS_STREAMING_VERTICAL_SLICE_V0=1` in the HIMO local `8894` runtime. CosyVoice writes per-segment WAV artifacts such as `<turn>-seg-000.wav`, while still writing the final merged `<turn>.wav`; `audio_artifact_ready` still means final merged artifact readiness.

该原型需要 Win11 本地浏览器 URL 中的 `?ttsStreamingVerticalSliceV0=1`，以及 HIMO local `8894` runtime 中的 `JOI_TTS_STREAMING_VERTICAL_SLICE_V0=1`。CosyVoice 会写入 `<turn>-seg-000.wav` 这类 per-segment WAV artifact，同时仍写入最终 merged `<turn>.wav`；`audio_artifact_ready` 仍表示最终 merged artifact ready。

This WP changes no WebSocket schema, endpoint, provider interface, ASR/endpointing, LLM prompt/routing, memory behavior, TTS voice/model route, OPC provider service, R2 streaming contract, Unity, AudioWorklet, no-headset behavior, or raw-audio export. Segment playback evidence is separate from final `playbackRecords[]` and must not be used to fake turn-level `played=true`.

本 WP 不改变 WebSocket schema、endpoint、provider interface、ASR/endpointing、LLM prompt/routing、memory behavior、TTS voice/model route、OPC provider service、R2 streaming contract、Unity、AudioWorklet、no-headset behavior 或 raw-audio export。Segment playback evidence 与最终 `playbackRecords[]` 分离，不能用来伪造 turn-level `played=true`。

Runtime evidence has passed under deterministic multi-chunk mode. Final session `debug-t51zn7` exported evidence at `/tmp/joi-owner-continuous-exports/debug-t51zn7/1781703901511`: turn count `1`, `streamingVoiceRequested=true`, `streamingVoiceEnabled=true`, TTS chunk count `4` with lengths `5, 7, 9, 10`, `segmentPlaybackRecords=4`, `playbackRecords=0`, all four segments `attempted=true` / `played=true` / `state=ended`, first segment playback at `1781703868601`, final/audio artifact ready at `1781703875920`, and first segment before final artifact by `7319ms`.

Runtime evidence 已在 deterministic multi-chunk 模式下通过。最终 session `debug-t51zn7` 的 evidence export 位于 `/tmp/joi-owner-continuous-exports/debug-t51zn7/1781703901511`：turn count `1`，`streamingVoiceRequested=true`，`streamingVoiceEnabled=true`，TTS chunk count `4`（lengths `5, 7, 9, 10`），`segmentPlaybackRecords=4`，`playbackRecords=0`，四个 segment 全部 `attempted=true` / `played=true` / `state=ended`，first segment playback at `1781703868601`，final/audio artifact ready at `1781703875920`，first segment 比 final artifact 早 `7319ms`。

Acceptance statement: Streaming segment playback was proven in real browser playback path under deterministic multi-chunk mode. Raw audio / PCM / base64 / blob scan found `0` payload hits; OPC TTS request count increased from `6` to `10`, matching the four chunks; OPC ASR stayed healthy; targeted tests/build/diff-check passed.

验收陈述：在 deterministic multi-chunk 模式下，streaming segment playback 已经在真实浏览器播放路径中被证实。Raw audio / PCM / base64 / blob scan 为 `0` payload hits；OPC TTS request count 从 `6` 增至 `10`，与四个 chunk 匹配；OPC ASR 保持健康；targeted tests/build/diff-check 通过。

Current baseline is `48463f8`; the dirty set is the Owner-authorized streaming vertical-slice WIP plus the Walla WEM untracked exception. DEC-141 now authorizes the current frozen-path landing via `scripts/gate/frozen-exceptions/DEC-141_LLM_TTS_STREAMING_VERTICAL_SLICE_LANDING.txt`, exact path `src/orchestrator/duplexOrchestrator.ts`, limited to the existing responseTiming / evidence export path. Gate verification passed with `JOI_FROZEN_EXCEPTION=DEC-141_LLM_TTS_STREAMING_VERTICAL_SLICE_LANDING npm run after:verify`; plain `npm run after:verify` should still block frozen edits without an explicit exception. This landing WP performs no commit and no push. MemoryManager `EACCES` evidence-persistence warning remains a separate follow-up and is not part of this WP acceptance unless it affects future evidence persistence.

当前 baseline 为 `48463f8`；dirty set 为 Owner-authorized streaming vertical-slice WIP 加 Walla WEM untracked exception。DEC-141 现在通过 `scripts/gate/frozen-exceptions/DEC-141_LLM_TTS_STREAMING_VERTICAL_SLICE_LANDING.txt` 授权当前 frozen-path landing，精确路径为 `src/orchestrator/duplexOrchestrator.ts`，范围限定在既有 responseTiming / evidence export path。Gate verification 已使用 `JOI_FROZEN_EXCEPTION=DEC-141_LLM_TTS_STREAMING_VERTICAL_SLICE_LANDING npm run after:verify` 通过；没有显式 exception 的 plain `npm run after:verify` 仍应阻塞 frozen edits。本 landing WP 不提交、不推送。MemoryManager `EACCES` evidence-persistence warning 是独立后续项，不属于本 WP acceptance，除非它影响后续 evidence persistence。

## Memory Evidence Instrumentation / 记忆证据埋点

Doc 225 / DEC-139 归档 `WP-JOI-MEMORY-EVIDENCE-INSTRUMENTATION-01`。当前 debug 路径通过既有 `turn_finished.payload.transcript.responseTiming` 与 `latency.turnTimelines[]` 导出有界证据，覆盖 memory 写入、memory 检索、`MemoryContextForLLM` 构造和 provider handoff。

Doc 225 / DEC-139 archives `WP-JOI-MEMORY-EVIDENCE-INSTRUMENTATION-01`. The current debug path exports bounded evidence for memory write, memory retrieval, `MemoryContextForLLM` construction, and provider handoff through existing `turn_finished.payload.transcript.responseTiming` and `latency.turnTimelines[]`.

`WP-JOI-REALTIME-MEMORY-VOICE-FUSION-PROMPT-INJECTION-V0-01` 在 provider 层新增了第一个 memory prompt injection V0。默认行为保持不变：未设置 `JOI_REALTIME_MEMORY_PROMPT_INJECTION_V0=true` 时，`RealLlmProvider` 不把 `memoryContext` 放进 prompt/messages，`providerMemoryContextUsedInPrompt=false`，并继续用 `not_injected_current_provider` / `real_llm_provider_ignores_memory_context` 描述旧语义。

`WP-JOI-REALTIME-MEMORY-VOICE-FUSION-PROMPT-INJECTION-V0-01` adds the first provider-level memory prompt injection V0. The default behavior is unchanged: unless `JOI_REALTIME_MEMORY_PROMPT_INJECTION_V0=true` is set, `RealLlmProvider` does not place `memoryContext` into prompt/messages, keeps `providerMemoryContextUsedInPrompt=false`, and continues to report the old semantics with `not_injected_current_provider` / `real_llm_provider_ignores_memory_context`.

当该 flag 开启且 memory context 有可用安全内容时，provider 会追加一个独立的 system message，标题为 `Relevant JOI Memory Context`。该 section 有 1200 字符上限、会折叠空白、脱敏 secret-like token / Authorization / raw-audio-like fields，并明确要求把记忆当成 contextual hints：只在相关时使用，冲突时服从当前用户消息，不过度提及记忆，不暴露内部 memory/evidence metadata。

When the flag is enabled and usable safe memory content exists, the provider appends a separate system message titled `Relevant JOI Memory Context`. The section is capped at 1200 characters, collapses whitespace, redacts secret-like tokens / Authorization / raw-audio-like fields, and frames memory as contextual hints: use only when relevant, prefer the current user message on conflict, do not over-mention memories, and do not reveal internal memory/evidence metadata.

Provider diagnostics 现在包含安全元数据：`memoryPromptInjectionEnabled`、`memoryContextProvided`、`memoryPromptInjectionStatus`、`memoryPromptInjectionReason`、`memoryPromptSectionCount`、`memoryPromptCharLength`、`memoryPromptFingerprint`、`memoryPromptSourceCounts`、`memoryPromptTruncated` 与 `memoryPromptMaxChars`。这些 diagnostics 不包含 raw injected prompt text、raw provider messages、raw provider request bodies、raw memory dumps、secrets、raw audio、PCM、base64 或 blobs。

Provider diagnostics now include safe metadata: `memoryPromptInjectionEnabled`, `memoryContextProvided`, `memoryPromptInjectionStatus`, `memoryPromptInjectionReason`, `memoryPromptSectionCount`, `memoryPromptCharLength`, `memoryPromptFingerprint`, `memoryPromptSourceCounts`, `memoryPromptTruncated`, and `memoryPromptMaxChars`. These diagnostics do not include raw injected prompt text, raw provider messages, raw provider request bodies, raw memory dumps, secrets, raw audio, PCM, base64, or blobs.

Runtime fusion smoke `debug-37tjcx` 已证明真实语音回合中 memory 被 provider 用进 prompt：memory retrieve observed、memory context built/provided、episodic recalls `2`、`providerMemoryContextUsedInPrompt=true`、status/reason 为 `injected` / `memory_prompt_injection_enabled`，并且 streaming voice segment playback succeeded。安全扫描显示 raw prompt/request/messages keys `0`、raw audio/base64 blob `0`、secret-like values `0`。

Runtime fusion smoke `debug-37tjcx` proved that memory was used in the provider prompt during a real voice turn: memory retrieve observed, memory context built/provided, episodic recalls `2`, `providerMemoryContextUsedInPrompt=true`, status/reason `injected` / `memory_prompt_injection_enabled`, and streaming voice segment playback succeeded. The safety scan found raw prompt/request/messages keys `0`, raw audio/base64 blob `0`, and secret-like values `0`.


`WP-JOI-REALTIME-MEMORY-VOICE-FUSION-PROMPT-INJECTION-EVIDENCE-IMPLEMENT-01` 已完成 DEC-142 授权的 evidence mapping。`src/orchestrator/duplexOrchestrator.ts` 现在只把已经安全的 provider diagnostics 映射进既有 `turn_finished.payload.transcript.responseTiming`；`public/debug-console-owner-continuous-voice.js` 把同一批 bounded fields 投影进 Owner Continuous `latency.turnTimelines[]`。导出字段限于 enabled/context/status/reason、`providerMemoryContextUsedInPrompt` truth、section count/length、SHA-256 fingerprint、source counts、truncation、max chars。

`WP-JOI-REALTIME-MEMORY-VOICE-FUSION-PROMPT-INJECTION-EVIDENCE-IMPLEMENT-01` completed the DEC-142 evidence mapping. `src/orchestrator/duplexOrchestrator.ts` now maps only already-safe provider diagnostics into the existing `turn_finished.payload.transcript.responseTiming`; `public/debug-console-owner-continuous-voice.js` projects the same bounded fields into Owner Continuous `latency.turnTimelines[]`. The exported fields are limited to enabled/context/status/reason, `providerMemoryContextUsedInPrompt` truth, section count/length, SHA-256 fingerprint, source counts, truncation, and max chars.

`VERIFY-JOI-REALTIME-MEMORY-VOICE-FUSION-PROMPT-INJECTION-EVIDENCE-RUNTIME-RESMOKE-01` 已通过。Owner browser export `/tmp/joi-owner-continuous-exports/debug-bfm229/1781774500635` 中的完成 turn `76ed88c3-be30-442b-b1a2-f1bfc18347c0` 证明：`memoryRetrieveStatus=observed`、`memoryContextBuilt=true`、`memoryPromptInjectionEnabled=true`、`memoryPromptInjectionStatus=injected`、`providerReceivedMemoryContext=true`、`providerMemoryContextUsedInPrompt=true`、prompt sections `6`、prompt chars `649`、truncated `false`、real LLM provider used、TTS chunks `3`、segment playback records `3`。安全扫描仍为 OK：无 raw prompt、raw memory、provider messages/body、secrets、raw audio、PCM、base64、WAV 或 blob export。

`VERIFY-JOI-REALTIME-MEMORY-VOICE-FUSION-PROMPT-INJECTION-EVIDENCE-RUNTIME-RESMOKE-01` passed. Owner browser export `/tmp/joi-owner-continuous-exports/debug-bfm229/1781774500635` contains completed turn `76ed88c3-be30-442b-b1a2-f1bfc18347c0` with `memoryRetrieveStatus=observed`, `memoryContextBuilt=true`, `memoryPromptInjectionEnabled=true`, `memoryPromptInjectionStatus=injected`, `providerReceivedMemoryContext=true`, `providerMemoryContextUsedInPrompt=true`, prompt sections `6`, prompt chars `649`, truncated `false`, real LLM provider use, TTS chunks `3`, and segment playback records `3`. The safety scan remained OK: no raw prompt, raw memory, provider messages/body, secrets, raw audio, PCM, base64, WAV, or blob export.

HIMO->OPC voice tunnels are now persistent systemd user services: `joi-opc-voice-tts-tunnel.service` is enabled/active at `127.0.0.1:18897 -> OPC 127.0.0.1:8897`, and `joi-opc-voice-asr-tunnel.service` is enabled/active at `127.0.0.1:18900 -> OPC 127.0.0.1:18900`. Future runtime WPs should set `COSYVOICE_TTS_BASE_URL=http://127.0.0.1:18897` and `SENSEVOICE_ASR_BASE_URL=http://127.0.0.1:18900`; they should not create/cleanup temporary HIMO->OPC tunnels for these ports. HIMO runtime `8894` remains per-WP only and must not be made persistent.

HIMO→OPC voice tunnels 现在是 persistent systemd user services：`joi-opc-voice-tts-tunnel.service` enabled/active at `127.0.0.1:18897 -> OPC 127.0.0.1:8897`，`joi-opc-voice-asr-tunnel.service` enabled/active at `127.0.0.1:18900 -> OPC 127.0.0.1:18900`。后续 runtime WP 应设置 `COSYVOICE_TTS_BASE_URL=http://127.0.0.1:18897` 与 `SENSEVOICE_ASR_BASE_URL=http://127.0.0.1:18900`，不再为这些端口创建/清理临时 HIMO→OPC tunnel。HIMO runtime `8894` 仍保持 per-WP，不应持久化。

本轮没有修改 provider interface、runtime schema、WebSocket contract、endpoint、`src/providers/interfaces.ts`、`src/memory/**` 或 `.env`；没有导出 raw memory、raw prompt、provider messages、provider request body、secrets、raw audio、PCM、base64、WAV 或 blob。Landing 前 gates 仍需通过 targeted tests、build、DEC-142 `after:verify`、diff checks、staged diff check 与 push verification。

This round changes no provider interface, runtime schema, WebSocket contract, endpoint, `src/providers/interfaces.ts`, `src/memory/**`, or `.env`; it exports no raw memory, raw prompt, provider messages, provider request body, secrets, raw audio, PCM, base64, WAV, or blob. Landing still requires targeted tests, build, DEC-142 `after:verify`, diff checks, staged diff check, and push verification.



## Post-ASR Handoff Latency Instrumentation / 后 ASR 交接延迟埋点

`WP-JOI-REALTIME-VOICE-POST-ASR-HANDOFF-INSTRUMENTATION-DEC-01` creates DEC-143 and the default-off frozen exception `DEC-143_POST_ASR_HANDOFF_LATENCY_INSTRUMENTATION`. It authorizes a later implementation WP to add bounded post-ASR handoff timing metadata through the existing `turn_finished.payload.transcript.responseTiming` evidence surface.

`WP-JOI-REALTIME-VOICE-POST-ASR-HANDOFF-INSTRUMENTATION-DEC-01` 创建 DEC-143 与默认关闭的 frozen exception `DEC-143_POST_ASR_HANDOFF_LATENCY_INSTRUMENTATION`。它授权后续 implementation WP 通过既有 `turn_finished.payload.transcript.responseTiming` 证据面添加有界 post-ASR handoff timing metadata。

The trigger evidence is that memory voice fusion now works, but perceived latency is still high. Recent diagnostics show ASR provider inference and memory retrieval are already fast, while ASR final -> LLM request remains about `2069-2247ms`, LLM first token about `1943-2126ms`, and speech end -> first audible about `7185-8540ms`. The OpenAI fast-route A/B did not materially improve first token, so the next step is attribution around the handoff gap rather than model-route replacement.

触发证据是 memory voice fusion 已经工作，但体感延迟仍高。最近 diagnostics 显示 ASR provider inference 与 memory retrieval 已经很快，而 ASR final -> LLM request 仍约 `2069-2247ms`，LLM first token 约 `1943-2126ms`，speech end -> first audible 约 `7185-8540ms`。OpenAI fast-route A/B 没有显著改善 first token，因此下一步是归因 handoff gap，而不是替换模型路线。

Authorized fields are metadata-only: `transcriptFinalActionReceivedAt`, `asrFinalAcceptedAt`, `assistantTurnDispatchQueuedAt`, `assistantTurnDispatchStartedAt`, `runAssistantTurnStartedAt`, `postAsrHandoffDurationMs`, `asrFinalToRunAssistantTurnMs`, `runAssistantTurnToLlmRequestMs`, `postAsrHandoffAttributionStatus`, and `postAsrHandoffAttributionReason`. The frozen-sensitive file is only `src/orchestrator/duplexOrchestrator.ts`; the non-frozen Owner Continuous projection file may be touched only if needed to project the same bounded fields into `latency.turnTimelines[]`.

授权字段仅限 metadata：`transcriptFinalActionReceivedAt`、`asrFinalAcceptedAt`、`assistantTurnDispatchQueuedAt`、`assistantTurnDispatchStartedAt`、`runAssistantTurnStartedAt`、`postAsrHandoffDurationMs`、`asrFinalToRunAssistantTurnMs`、`runAssistantTurnToLlmRequestMs`、`postAsrHandoffAttributionStatus` 与 `postAsrHandoffAttributionReason`。frozen-sensitive 文件仅为 `src/orchestrator/duplexOrchestrator.ts`；非冻结 Owner Continuous projection 文件只有在需要把同一批 bounded fields 投影进 `latency.turnTimelines[]` 时才可触碰。

`WP-JOI-REALTIME-VOICE-POST-ASR-HANDOFF-INSTRUMENTATION-IMPLEMENT-01` has now implemented this DEC-143 instrumentation. It records the authorized markers inside existing `turn_finished.payload.transcript.responseTiming`, derives `postAsrHandoffDurationMs`, `asrFinalToRunAssistantTurnMs`, and `runAssistantTurnToLlmRequestMs`, and labels complete / partial / unavailable attribution with bounded status and reason strings.

`WP-JOI-REALTIME-VOICE-POST-ASR-HANDOFF-INSTRUMENTATION-IMPLEMENT-01` 现已实现 DEC-143 instrumentation。它把授权 marker 写入既有 `turn_finished.payload.transcript.responseTiming`，派生 `postAsrHandoffDurationMs`、`asrFinalToRunAssistantTurnMs` 与 `runAssistantTurnToLlmRequestMs`，并用 bounded status/reason string 标记 complete / partial / unavailable attribution。

Owner Continuous now projects the same bounded fields into existing `latency.turnTimelines[]`. Tests cover successful complete markers, partial/missing-marker export safety, and no raw prompt / memory / request / audio payload leakage. Validation passed with targeted orchestrator/export tests, `npm run build`, `git diff --check`, and `JOI_FROZEN_EXCEPTION=DEC-143_POST_ASR_HANDOFF_LATENCY_INSTRUMENTATION npm run after:verify` (`2786 passed | 2 skipped`).

Owner Continuous 现在把同一批 bounded fields 投影进既有 `latency.turnTimelines[]`。测试覆盖 complete marker 成功路径、partial/missing-marker export safety，以及无 raw prompt / memory / request / audio payload 泄漏。验证通过 targeted orchestrator/export tests、`npm run build`、`git diff --check` 与 `JOI_FROZEN_EXCEPTION=DEC-143_POST_ASR_HANDOFF_LATENCY_INSTRUMENTATION npm run after:verify`（`2786 passed | 2 skipped`）。

DEC-143 does not authorize raw prompt, raw memory, provider messages, provider request body, secrets, raw audio, PCM, base64, WAV/blob bytes, provider interface changes, schema/runtime contract changes, ASR/TTS/LLM behavior changes, LLM route changes, OPC execution, runtime restart, browser smoke, commit, or push.

DEC-143 不授权 raw prompt、raw memory、provider messages、provider request body、secrets、raw audio、PCM、base64、WAV/blob bytes、provider interface change、schema/runtime contract change、ASR/TTS/LLM behavior change、LLM route change、OPC execution、runtime restart、browser smoke、commit 或 push。

`VERIFY-JOI-REALTIME-VOICE-POST-ASR-HANDOFF-INSTRUMENTATION-RUNTIME-RESMOKE-01` has now passed. Owner browser session `debug-k2jbe5` exported `/tmp/joi-owner-continuous-exports/debug-k2jbe5/1781788306944`; completed non-suppressed turns `7621befe-571a-4892-9bae-7203d46ac9ea` and `b402db42-a036-42dc-aa05-d93e28850c04` showed the DEC-143 handoff markers in existing `latency.turnTimelines[]` with `postAsrHandoffAttributionStatus=complete` and `postAsrHandoffAttributionReason=all_markers_present`. Raw `responseTiming` objects are not retained in the exported JSON, but the projected timeline fields are present.

`VERIFY-JOI-REALTIME-VOICE-POST-ASR-HANDOFF-INSTRUMENTATION-RUNTIME-RESMOKE-01` 现已通过。Owner browser session `debug-k2jbe5` 导出 `/tmp/joi-owner-continuous-exports/debug-k2jbe5/1781788306944`；完成且未 suppress 的 turns `7621befe-571a-4892-9bae-7203d46ac9ea` 与 `b402db42-a036-42dc-aa05-d93e28850c04` 在既有 `latency.turnTimelines[]` 中显示 DEC-143 handoff markers，`postAsrHandoffAttributionStatus=complete` 且 `postAsrHandoffAttributionReason=all_markers_present`。导出的 JSON 不保留 raw `responseTiming` object，但 timeline projection fields 已可见。

The old `~2.1-2.2s` ASR-final -> LLM-request gap reproduced, but the new split attributes almost all of it before server acceptance: ASR final received -> `transcript_final` action received was about `2233-2234ms`, while ASR accepted -> LLM request start was only `4-7ms`. Memory retrieval stayed about `1ms`; LLM request -> first token was `2095-2562ms`; speech end -> first audible was `7180-14870ms`. Memory prompt injection remained active and the export safety scan stayed clean for raw prompt, raw memory, provider messages/body, secrets, raw audio, PCM, base64, WAV, and blob.

旧的 `~2.1-2.2s` ASR-final -> LLM-request gap 已复现，但新的拆分显示几乎全部发生在 server acceptance 之前：ASR final received -> `transcript_final` action received 约 `2233-2234ms`，而 ASR accepted -> LLM request start 仅 `4-7ms`。Memory retrieval 约 `1ms`；LLM request -> first token 为 `2095-2562ms`；speech end -> first audible 为 `7180-14870ms`。Memory prompt injection 仍 active，export safety scan 对 raw prompt、raw memory、provider messages/body、secrets、raw audio、PCM、base64、WAV 与 blob 仍 clean。

Recommended next WP: `WP-JOI-REALTIME-VOICE-ASR-FINAL-TO-TRANSCRIPT-FINAL-ACTION-ATTRIBUTION-01`. It should attribute the client/browser path between ASR final receipt and `transcript_final` action delivery without changing ASR/TTS/LLM behavior, model routes, provider interfaces, schema/runtime contracts, or exporting raw audio/prompt/memory.

推荐下一 WP：`WP-JOI-REALTIME-VOICE-ASR-FINAL-TO-TRANSCRIPT-FINAL-ACTION-ATTRIBUTION-01`。该 WP 应归因 ASR final received 到 `transcript_final` action delivery 之间的 client/browser 路径，不得改变 ASR/TTS/LLM behavior、模型路线、provider interface、schema/runtime contract，且不得导出 raw audio/prompt/memory。


## Presence Micro-response Audible Lane DEC / Presence 微回应可听声道 DEC

`WP-JOI-REALTIME-VOICE-PRESENCE-MICRO-RESPONSE-AUDIBLE-LANE-DEC-01` creates DEC-144 and the default-off frozen exception `DEC-144_PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE`. It authorizes a later implementation WP to explore a cached, pre-approved, cancellable audible Presence micro-response lane for Owner Continuous realtime voice.

`WP-JOI-REALTIME-VOICE-PRESENCE-MICRO-RESPONSE-AUDIBLE-LANE-DEC-01` 创建 DEC-144 与默认关闭的 frozen exception `DEC-144_PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE`。它授权后续 implementation WP 探索一个 cached、pre-approved、cancellable 的可听 Presence micro-response lane，用于 Owner Continuous realtime voice。

The latency strategy is now layered. `JOI_ASR_FINAL_CONTINUATION_GRACE_MS=1000` remains the safer endpointing candidate; `800ms` can reduce waiting but carries fragmentation and min-content suppression risk. The full serial path remains insufficient for felt presence, so the cached Presence lane is the next layer; first speakable chunk -> TTS remains a second layer after the presence gap is addressed.

当前 latency strategy 变为分层处理。`JOI_ASR_FINAL_CONTINUATION_GRACE_MS=1000` 仍是更安全的 endpointing candidate；`800ms` 可以减少等待，但有 fragmentation 与 min-content suppression 风险。完整串行路径仍不足以提供“她在”的体感，所以 cached Presence lane 是下一层；first speakable chunk -> TTS 是在 presence gap 处理之后的第二层。

Existing micro-response code is still dry-run/observer only: runtime/client/playback fields remain false, and no audible micro-response is enabled by this DEC WP. Later implementation must preserve no-self-trigger, cooldown, risk gate, barge-in, cancel, rollback, min-content safety, main-response independence, and client playback truth evidence.

现有 micro-response 代码仍是 dry-run/observer only：runtime/client/playback 字段保持 false，本 DEC WP 不启用任何可听微回应。后续实现必须保留 no-self-trigger、cooldown、risk gate、barge-in、cancel、rollback、min-content safety、main-response independence 与 client playback truth evidence。

Future runtime WPs should use the persistent HIMO->OPC voice tunnels at `127.0.0.1:18897` for TTS and `127.0.0.1:18900` for ASR. HIMO runtime `8894` remains per-WP only and must not be made persistent by this governance authorization.

后续 runtime WP 应使用 persistent HIMO→OPC voice tunnels：TTS 为 `127.0.0.1:18897`，ASR 为 `127.0.0.1:18900`。HIMO runtime `8894` 仍保持 per-WP，本治理授权不得把它持久化。

DEC-144 does not authorize raw prompt, raw memory, provider messages, provider request body, secrets, raw audio, PCM, base64, WAV/blob export, provider interface changes, schema/runtime contract changes, ASR/TTS/LLM behavior changes, model-route changes, local LLM deployment, cloud provider swap, OPC execution, runtime start, browser smoke, commit, or push.

DEC-144 不授权 raw prompt、raw memory、provider messages、provider request body、secrets、raw audio、PCM、base64、WAV/blob export、provider interface change、schema/runtime contract change、ASR/TTS/LLM behavior change、model-route change、local LLM deployment、cloud provider swap、OPC execution、runtime start、browser smoke、commit 或 push。


## Presence/Main Semantic Dedup DEC / Presence 与主回复语义去重 DEC

`WP-JOI-PRESENCE-MICRO-RESPONSE-SEMANTIC-DEDUP-DEC-01` creates DEC-145 and the default-off frozen exception `DEC-145_PRESENCE_MAIN_RESPONSE_SEMANTIC_DEDUP`. It authorizes a later narrow implementation WP to prevent the main semantic response from repeating the acknowledgement already carried by audible Presence micro-response.

`WP-JOI-PRESENCE-MICRO-RESPONSE-SEMANTIC-DEDUP-DEC-01` 创建 DEC-145 与默认关闭的 frozen exception `DEC-145_PRESENCE_MAIN_RESPONSE_SEMANTIC_DEDUP`。它授权后续窄 implementation WP，避免主语义回复重复 audible Presence micro-response 已经表达过的 acknowledgement。

Runtime evidence basis: E2E session `debug-tux2dx`, turn `ff894ba6-c512-40a0-a0c0-642fa0392412`, export `/tmp/joi-owner-continuous-exports/debug-tux2dx/1781858380199`. The audible lane worked: Owner heard Presence before main TTS and the main response continued. The product issue is semantic duplication: `我听着` followed by `在的。怎么了？` felt like two systems speaking.

运行证据基础：E2E session `debug-tux2dx`，turn `ff894ba6-c512-40a0-a0c0-642fa0392412`，export `/tmp/joi-owner-continuous-exports/debug-tux2dx/1781858380199`。可听声道已经工作：Owner 听到 Presence 在主 TTS 前播放，且主回复继续播放。产品问题是语义重复：`我听着` 后接 `在的。怎么了？`，体感像两个系统在先后说话。

Recommended implementation route: use an orchestrator-level policy as the primary control, linking the Presence decision/asset class to the main-response opening policy. A tiny fixed-pattern Chinese opening fallback may be used only for acknowledgement-class openings. Do not broaden this into arbitrary assistant-text rewriting or personality/prompt policy changes.

推荐实现路线：以 orchestrator-level policy 作为主控制，把 Presence decision / asset class 与 main-response opening policy 连接起来。极小固定中文 opening fallback 只能用于 acknowledgement-class openings。不得扩展成任意 assistant text rewrite 或 personality / prompt policy change。

DEC-145 does not authorize raw prompt, raw memory, provider messages, provider request body, secrets, raw audio, PCM, base64, WAV/blob export, model-route/provider/schema/runtime-contract changes, TTS asset synthesis, OPC execution, runtime/browser smoke, `/synthesize`, `/recognize`, commit, or push.

DEC-145 不授权 raw prompt、raw memory、provider messages、provider request body、secrets、raw audio、PCM、base64、WAV/blob export、model-route/provider/schema/runtime-contract change、TTS asset synthesis、OPC execution、runtime/browser smoke、`/synthesize`、`/recognize`、commit 或 push。



## Speakable Text Internal Phrase Sanitizer DEC / 可朗读文本内部话术过滤 DEC

`WP-JOI-VOICE-SPEAKABLE-TEXT-INTERNAL-PHRASE-SANITIZER-DEC-01` creates DEC-146 and the default-off frozen exception `DEC-146_VOICE_SPEAKABLE_TEXT_INTERNAL_PHRASE_SANITIZER`. It authorizes a later narrow implementation WP to sanitize internal strategy / meta / analysis scaffold phrases after DEC-145 semantic dedup and before TTS handoff.

`WP-JOI-VOICE-SPEAKABLE-TEXT-INTERNAL-PHRASE-SANITIZER-DEC-01` 创建 DEC-146 与默认关闭的 frozen exception `DEC-146_VOICE_SPEAKABLE_TEXT_INTERNAL_PHRASE_SANITIZER`。它授权后续窄 implementation WP，在 DEC-145 semantic dedup 之后、TTS handoff 之前，过滤 internal strategy / meta / analysis scaffold 类话术。

Evidence basis: after semantic dedup, the main response no longer repeated the audible Presence opening, but TTS still spoke internal-style text such as `我先接住你现在的这一下`. The product issue is not content safety; it is that internal therapeutic/strategy phrasing sounds like a hidden plan being read aloud instead of natural JOI speech.

证据基础：semantic dedup 后，主回复不再重复 audible Presence opening，但 TTS 仍读出了 `我先接住你现在的这一下` 这类 internal-style text。产品问题不是内容安全，而是 internal therapeutic / strategy phrasing 被读出来后，听感像隐藏策略外露，而不是自然的 JOI 说话。

Recommended implementation order is LLM text -> DEC-145 semantic dedup -> DEC-146 sanitizer -> TTS handoff. DEC-146 must preserve emotional intent and substantive content, rewrite only small fixed classes into natural companion speech, and coordinate with Presence so it does not reintroduce repeated acknowledgements.

推荐实现顺序是 LLM text -> DEC-145 semantic dedup -> DEC-146 sanitizer -> TTS handoff。DEC-146 必须保留情绪意图与实质内容，只把小范围固定类别改写为自然陪伴式表达，并与 Presence 协调，避免重新引入 acknowledgement 重复。

DEC-146 does not authorize implementation in this WP, runtime/browser/OPC execution, `/recognize`, `/synthesize`, prompt/personality/safety policy changes, provider/interface/model-route changes, raw prompt/memory/provider payload export, raw audio export, `.env` or secret access, or persistent tunnel kill/recreate/cleanup.

DEC-146 在本 WP 不授权实现，不授权 runtime/browser/OPC execution、`/recognize`、`/synthesize`、prompt/personality/safety policy change、provider/interface/model-route change、raw prompt/memory/provider payload export、raw audio export、`.env` 或 secret access，也不授权 kill/recreate/cleanup persistent tunnels。

Implementation note for `WP-JOI-VOICE-SPEAKABLE-TEXT-INTERNAL-PHRASE-SANITIZER-IMPLEMENT-01`: the sanitizer should keep scaffolding intent as bounded class metadata only. DEC-146 authorizes `speakableTextSanitizerMatchedClass` and `speakableTextSanitizerReplacementClass`; it does not authorize a provider-facing prosody hint field or actual TTS prosody wiring. Future prosody control should use a separate DEC.

`WP-JOI-VOICE-SPEAKABLE-TEXT-INTERNAL-PHRASE-SANITIZER-IMPLEMENT-01` implementation note：sanitizer 应只把 scaffold intent 保存在 bounded class metadata 中。DEC-146 授权 `speakableTextSanitizerMatchedClass` 与 `speakableTextSanitizerReplacementClass`；它不授权 provider-facing prosody hint field 或实际 TTS prosody wiring。未来 prosody control 应单独走 DEC。

## Presence Micro-response Cadence / Context Gating DEC / Presence 微回应节奏与上下文门控 DEC

`WP-JOI-PRESENCE-MICRO-RESPONSE-CADENCE-AND-CONTEXT-GATING-DEC-01` creates DEC-147 and the default-off frozen exception `DEC-147_PRESENCE_MICRO_RESPONSE_CADENCE_CONTEXT_GATING`. It authorizes a later narrow implementation WP to add bounded cadence and context gating around audible Presence micro-responses.

`WP-JOI-PRESENCE-MICRO-RESPONSE-CADENCE-AND-CONTEXT-GATING-DEC-01` 创建 DEC-147 与默认关闭的 frozen exception `DEC-147_PRESENCE_MICRO_RESPONSE_CADENCE_CONTEXT_GATING`。它授权后续窄 implementation WP，为 audible Presence micro-response 增加 bounded cadence 与 context gating。

Evidence basis: P1 sanitizer E2E second-round export `debug-2pq0q3` at `/tmp/joi-owner-continuous-exports/debug-2pq0q3/1781931559373`. Owner confirmed audio playback worked and DEC-146 succeeded: JOI did not speak internal phrases such as `我先接住你这一下` or `我先回应你`. The remaining UX failure is cadence/context: both turns played `micro_presence_zh_soft_002` / `我听着。` before the main reply, and the second main reply offered a `待一会儿` style option after similar wording had just been judged odd.

证据基础：P1 sanitizer E2E 第二轮导出 `debug-2pq0q3`，路径 `/tmp/joi-owner-continuous-exports/debug-2pq0q3/1781931559373`。Owner 确认语音播放正常，且 DEC-146 成功：JOI 没有读出 `我先接住你这一下` 或 `我先回应你` 这类内部话术。剩余 UX 失败是节奏与上下文：两个 turn 的主回复前都播放了 `micro_presence_zh_soft_002` / `我听着。`，第二个主回复又提供了刚被认为异样的 `待一会儿` 类选项。

Recommended implementation route: decide Presence playback with a session-level cadence window before the cached asset is queued, and attach only bounded metadata. The policy should avoid the same acknowledgement asset on adjacent turns, use cooldown / variation / suppression for short windows, keep the first eligible Presence available, avoid suppressing after a long gap, and track recently rejected soothing strategy classes such as `quiet_wait_option_rejected` so main speech does not immediately re-offer the same strategy.

推荐实现路线：在 cached asset 入队前，用 session-level cadence window 决定 Presence 是否播放，并只附加 bounded metadata。该 policy 应避免相邻 turn 重复同一个 acknowledgement asset，在短窗内做 cooldown / variation / suppression，保留第一个 eligible Presence，长间隔后不应误 suppress，并记录近期被否定的安抚策略类，例如 `quiet_wait_option_rejected`，避免主回复马上重提同一策略。

DEC-147 does not authorize implementation in this WP, runtime/browser/OPC execution, `/recognize`, `/synthesize`, prompt/personality/safety policy changes, provider/interface/model-route changes, raw prompt/memory/provider payload export, raw audio export, `.env` or secret access, or persistent tunnel kill/recreate/cleanup.

DEC-147 在本 WP 不授权实现，不授权 runtime/browser/OPC execution、`/recognize`、`/synthesize`、prompt/personality/safety policy change、provider/interface/model-route change、raw prompt/memory/provider payload export、raw audio export、`.env` 或 secret access，也不授权 kill/recreate/cleanup persistent tunnels。

Implementation note for `WP-JOI-PRESENCE-MICRO-RESPONSE-CADENCE-AND-CONTEXT-GATING-IMPLEMENT-01`: the implementation adds `presenceMicroResponseCadenceContextGating` as a pure bounded helper, suppresses repeated acknowledgement-class Presence assets inside a `120000ms` session cadence window after the older `1500ms` cooldown has already passed, and removes recently rejected quiet-wait wording before TTS handoff. The ordering is now LLM text -> DEC-145 semantic dedup -> DEC-146 internal phrase sanitizer -> DEC-147 context gate -> TTS handoff. The helper exports class/reason/status metadata only; it does not export raw prompt, raw memory, provider messages, provider request body, raw audio, PCM, base64, or WAV/blob bytes.

`WP-JOI-PRESENCE-MICRO-RESPONSE-CADENCE-AND-CONTEXT-GATING-IMPLEMENT-01` implementation note：实现新增纯有界 helper `presenceMicroResponseCadenceContextGating`，在旧 `1500ms` cooldown 已经通过后，仍用 `120000ms` session cadence window 抑制重复 acknowledgement-class Presence asset，并在 TTS handoff 前移除近期被拒绝的 quiet-wait 话术。当前顺序为 LLM text -> DEC-145 semantic dedup -> DEC-146 internal phrase sanitizer -> DEC-147 context gate -> TTS handoff。helper 只导出 class/reason/status metadata；不导出 raw prompt、raw memory、provider messages、provider request body、raw audio、PCM、base64 或 WAV/blob bytes。

## Current Voice R1-D Headphone Debug Baseline / 当前语音 R1-D 耳机调试基线

当前 canonical repo 基线为 `07ac5a2 docs(voice): mark context-aware min-content backchannel plan pending`。当前语音调试证据基线仍为 `f6f188674a230d32e6cdd11da397d732df71f7f2`（`f6f1886 fix(voice): align audio artifact probe semantics`）。正式 R1-D 25-turn 浏览器复测已经归档为 Doc 218 / DEC-136；结论是 R1-D headphone debug baseline accepted，但 product-grade realtime voice not accepted。

The current canonical repo baseline is `07ac5a2 docs(voice): mark context-aware min-content backchannel plan pending`. The current voice-debug evidence baseline remains `f6f188674a230d32e6cdd11da397d732df71f7f2` (`f6f1886 fix(voice): align audio artifact probe semantics`). The formal R1-D 25-turn browser retest is archived in Doc 218 / DEC-136; the decision is that the R1-D headphone debug baseline is accepted, while product-grade realtime voice is not accepted.

接受范围仅限耳机调试模式下的 artifact / playback / autoplay / auto-export correctness。关键证据为 session `debug-2fx716`：turn count 27，playbackRecords 25，playable 25/25，`audio_artifact_missing=0`，`HEAD 404 opus=0`，`autoplay_rejected=0`，raw audio / PCM / base64 / blob absent。

The accepted scope is limited to artifact / playback / autoplay / auto-export correctness in headphone debug mode. Key evidence is session `debug-2fx716`: turn count 27, playbackRecords 25, playable 25/25, `audio_artifact_missing=0`, `HEAD 404 opus=0`, `autoplay_rejected=0`, and raw audio / PCM / base64 / blob absent.

不得把当前状态称为 product-grade voice pass。no-headset / hands-free、noisy-room robustness、latency SLO、memory/co-presence、Unity 和 R2 streaming 均未接受，必须等待各自独立 kickoff。

Do not describe the current state as a product-grade voice pass. No-headset / hands-free, noisy-room robustness, latency SLO, memory/co-presence, Unity, and R2 streaming are not accepted and must wait for their own independent kickoffs.

推荐下一步是 `WP-VOICE-LATENCY-ASR-PAUSE-DIAGNOSTICS-01` 或 `WP-VOICE-NOISE-DIAGNOSTICS-DEBUG-METER`。若继续 voice runtime 工作，必须从 Doc 218 / DEC-136 的边界重新 kickoff。

The recommended next step is `WP-VOICE-LATENCY-ASR-PAUSE-DIAGNOSTICS-01` or `WP-VOICE-NOISE-DIAGNOSTICS-DEBUG-METER`. Any further voice runtime work must be kicked off again from the boundaries in Doc 218 / DEC-136.

## Low-latency Realtime Duplex Roadmap / 低延迟实时全双工路线图

Doc 219 归档了 Post R1-D 到低延迟实时全双工的治理路线图。它把当前耳机调试基线、稳定实时语音基线、产品级 no-headset / hands-free voice、R2 streaming duplex、memory/co-presence 和 Unity expression integration 分层处理；该路线图不授权任何实现。

Doc 219 archives the governance roadmap from post-R1-D toward low-latency realtime full-duplex. It separates the current headphone debug baseline, stable realtime voice baseline, product-grade no-headset / hands-free voice, R2 streaming duplex, memory/co-presence, and Unity expression integration into distinct stages; the roadmap authorizes no implementation.

Doc 220 已完成 `WP-VOICE-LATENCY-ASR-PAUSE-DIAGNOSTICS-01` 的第一轮 docs-only 诊断闭环：正式 R1-D 的 ASR-final p50/p95 仍高，最新 instrumentation smoke 显示 ASR provider infer 只有几十毫秒，因此下一步应做带 `turnTimelines[]` 的正式 20-30 turn latency retest，重点归因 speech-end / ASR finalization / turn orchestration。随后可做 `WP-VOICE-NOISE-DIAGNOSTICS-DEBUG-METER`，在不实现降噪的前提下建立噪声与浏览器麦克风诊断面。

Doc 220 has completed the first docs-only diagnostic closure for `WP-VOICE-LATENCY-ASR-PAUSE-DIAGNOSTICS-01`: the formal R1-D ASR-final p50/p95 remains high, while the latest instrumentation smoke shows ASR provider inference in tens of milliseconds. The next step should be a formal 20-30 turn latency retest with `turnTimelines[]`, focused on attributing speech-end / ASR finalization / turn orchestration. After that, `WP-VOICE-NOISE-DIAGNOSTICS-DEBUG-METER` can establish noise and browser microphone diagnostics without implementing denoising.

## Latency / ASR Pause Diagnostics Round 1 / 延迟与 ASR 停顿诊断第一轮

Doc 220 归档了低延迟路线图后的第一轮诊断记录。它不授权实现，但给出一个关键方向：最新短测中 SenseVoice provider infer 约 `42.9-54.4ms`，而 `speechEndToAsrFinalMs` 仍为 `2142.4-4946.6ms`，所以优先排查 speech-end / ASR finalization / turn orchestration，而不是优先替换 ASR provider。

Doc 220 archives the first diagnostic record after the low-latency roadmap. It authorizes no implementation, but gives one key direction: in the latest short smoke, SenseVoice provider inference was about `42.9-54.4ms`, while `speechEndToAsrFinalMs` remained `2142.4-4946.6ms`, so prioritize speech-end / ASR finalization / turn orchestration before replacing the ASR provider.

`WP-VOICE-LOW-LATENCY-AUTONOMOUS-ROUND-01` 在 Doc 220 之后继续推进 attribution instrumentation：`turnTimelines[]` 现在会区分 client-derived ASR-final timing 与 server-observed ASR timing，并在两者冲突时标记 `client_server_speech_end_conflict`。该变更只影响 dev/debug latency export，不改变 runtime 行为。

`WP-VOICE-LOW-LATENCY-AUTONOMOUS-ROUND-01` continued after Doc 220 with attribution instrumentation: `turnTimelines[]` now separates client-derived ASR-final timing from server-observed ASR timing and marks `client_server_speech_end_conflict` when they disagree. This change affects only dev/debug latency export and changes no runtime behavior.

下一步应是短 smoke 或 formal retest：安静环境、耳机模式、auto-export 四件套、读取 `latency.turnTimelines[]`、ASR provider timing、partial/final sequence、downlink ratio、min-content suppression evidence，以及新增的 client/server ASR-final conflict fields。

The next step should be a short smoke or formal retest: quiet environment, headphone mode, the four-file auto-export bundle, and review of `latency.turnTimelines[]`, ASR provider timing, partial/final sequence, downlink ratio, min-content suppression evidence, and the new client/server ASR-final conflict fields.



Round 01 short smoke `debug-31rnc8` confirmed the new attribution fields in real auto-export. All five turns autoplayed and had `audio_artifact_missing=0`; server-observed `speechEndToAsrFinalMs` was `362-1164ms`, while 4/5 turns flagged `client_server_speech_end_conflict` because client-derived values were materially inflated. Treat remaining Owner-perceived latency as a post-ASR attribution problem next: LLM / TTS / first-audio / playback-start timing is still insufficiently populated and should be instrumented before endpointing tuning.

Round 01 短测 `debug-31rnc8` 已确认新 attribution 字段真实写入 auto-export。5 个 turn 全部自动出声且 `audio_artifact_missing=0`；server-observed `speechEndToAsrFinalMs` 为 `362-1164ms`，同时 4/5 个 turn 标记 `client_server_speech_end_conflict`，因为 client-derived 值明显虚高。剩余 Owner 体感延迟下一步应视为 post-ASR attribution 问题：LLM / TTS / first-audio / playback-start timing 仍不够完整，应先补 instrumentation，再考虑 endpointing tuning。


## Post-ASR LLM/TTS First-audio Timing Attribution / 后 ASR LLM/TTS 首音频计时归因

Doc 221 归档了 `WP-VOICE-POST-ASR-LLM-TTS-FIRST-AUDIO-TIMING-ATTRIBUTION-01`。Owner Continuous latency export 现在会在 `turnTimelines[]` 中拆出 ASR-final -> LLM request/text-ready、LLM timing status、assistant text ready、TTS request -> WAV artifact ready、artifact -> playback start、dominant post-ASR bucket 和 unobserved first-token / first-chunk warning。

Doc 221 archives `WP-VOICE-POST-ASR-LLM-TTS-FIRST-AUDIO-TIMING-ATTRIBUTION-01`. Owner Continuous latency export now decomposes ASR-final -> LLM request/text-ready, LLM timing status, assistant-text readiness, TTS request -> WAV artifact readiness, artifact -> playback start, dominant post-ASR bucket, and unobserved first-token / first-chunk warnings in `turnTimelines[]`.

本实现修正两个 attribution 陷阱：post-ASR duration 不再混用 server wall-clock ASR timestamps 与 browser performance marks；同一 generation 的 artifact/playback marks 即使落在下一 latency cycle，也会合并到同一个 turn timeline。这是 dev/debug instrumentation only，不改变 ASR、endpointing、TTS、LLM、provider routing、registry、WebSocket schema、runtime behavior 或 artifact playback semantics。

The implementation fixes two attribution traps: post-ASR durations no longer mix server wall-clock ASR timestamps with browser performance marks, and artifact/playback marks for the same generation are joined into the same turn timeline even when they land in the next latency cycle. This is dev/debug instrumentation only and changes no ASR, endpointing, TTS, LLM, provider routing, registry, WebSocket schema, runtime behavior, or artifact playback semantics.

Owner 最新 5 句短测反馈：五句均自动出声，waveform UI 可见，没有明显识别错误、拆轮或无声；第三句明显最慢，整体延迟仍偏高。latest pre-fix bundle `debug-xwvyvx` 有 5 个 playback records、`audio_artifact_missing=0`、`autoplay_rejected=0`，但暴露巨大 TTS attribution 与跨 cycle nulls；这正是 Doc 221 回归测试覆盖的修复点。

The latest Owner five-turn short-smoke feedback was that all five turns autoplayed, the waveform UI was visible, and there was no obvious recognition error, split turn, or silence; the third turn was clearly the slowest and overall latency remains high. The latest pre-fix bundle `debug-xwvyvx` had five playback records, `audio_artifact_missing=0`, and `autoplay_rejected=0`, but exposed huge TTS attribution and cross-cycle nulls; those are exactly the fix points covered by Doc 221 regression tests.

推荐下一步是 `VERIFY-VOICE-POST-ASR-TIMING-5TURN-REFRESHED-SMOKE`：刷新浏览器页面后重跑相同 5 句，读取最新 auto-export，确认 `turnTimelines[]` 不再出现巨大 wall/performance 混算值，并把第三句慢的 dominant bucket 作为下一实现 WP 的入口。

The recommended next step is `VERIFY-VOICE-POST-ASR-TIMING-5TURN-REFRESHED-SMOKE`: refresh the browser page, rerun the same five turns, read the latest auto-export, confirm `turnTimelines[]` no longer has huge wall/performance mixed values, and use the slower third turn's dominant bucket as the entry point for the next implementation WP.

## Server LLM/TTS Provider Timing Attribution / 服务端 LLM/TTS Provider 计时归因

`WP-VOICE-SERVER-LLM-TTS-PROVIDER-TIMING-INSTRUMENTATION-01` 在 Doc 221 的 browser-side post-ASR attribution 之上继续补服务端 provider timing。DEC-137 授权极小 frozen exception，只允许 `src/orchestrator/duplexOrchestrator.ts` 在既有 `turn_finished.payload.transcript` 中附加 bounded debug-only `responseTiming` metadata。

`WP-VOICE-SERVER-LLM-TTS-PROVIDER-TIMING-INSTRUMENTATION-01` extends Doc 221 browser-side post-ASR attribution with server-side provider timing. DEC-137 authorizes a minimal frozen exception that only allows `src/orchestrator/duplexOrchestrator.ts` to attach bounded debug-only `responseTiming` metadata inside the existing `turn_finished.payload.transcript`.

Owner Continuous latency export now prefers server evidence for LLM request start/end, LLM first chunk when observable, assistant text readiness, TTS request start/end, first audio chunk when observable, chunk duration summary, audio artifact readiness, dominant post-ASR bucket, warning, and completeness. The fallback browser-side approximation remains available when server evidence is incomplete.

Owner Continuous latency export 现在优先使用服务端 evidence：LLM request start/end、可观测时的 LLM first chunk、assistant text ready、TTS request start/end、可观测时的 first audio chunk、chunk duration summary、audio artifact ready、dominant post-ASR bucket、warning 和 completeness。服务端 evidence 不完整时，仍保留 browser-side 近似 fallback。

This is dev/debug instrumentation only. It changes no WebSocket schema, `ServerMessage` / `ClientMessage`, provider interface, ASR/TTS/LLM behavior, endpointing, registry, playback semantics, R2 streaming, AudioWorklet, Unity, Memory runtime, no-headset behavior, OPC, or raw-audio export.

这只是 dev/debug instrumentation。它不改变 WebSocket schema、`ServerMessage` / `ClientMessage`、provider interface、ASR/TTS/LLM behavior、endpointing、registry、playback semantics、R2 streaming、AudioWorklet、Unity、Memory runtime、no-headset behavior、OPC 或 raw-audio export。

短测 session `debug-1525u0` 已证明 server LLM/TTS timing fields 可见：6 个 playable turns 均有 observed LLM/TTS timing，`audio_artifact_missing=0`，raw audio/base64 absent。Root-cause evidence：Turn 3 长回复在进入 TTS 前已由 LLM 文本截断（停在 `- 播放缓冲:`），且长回复 dominant bucket 为 `tts_synthesis`（TTS 约 44.85s，首音频约 42.19s）；generation 5 有一次 `owner_live_barge_in` 停止短回复，两个 punctuation-only `。` turn 被 min-content suppressed。

Smoke session `debug-1525u0` proved the server LLM/TTS timing fields are visible: all six playable turns had observed LLM/TTS timing, `audio_artifact_missing=0`, and raw audio/base64 absent. Root-cause evidence: the long Turn 3 reply was already truncated in LLM text before TTS (ending at `- 播放缓冲:`), and its dominant bucket was `tts_synthesis` (about 44.85s TTS, about 42.19s to first audio); generation 5 had one `owner_live_barge_in` that stopped a short reply, and two punctuation-only `。` turns were min-content suppressed.

推荐下一步不是继续调 ASR，而是分两条：一条补 LLM finish_reason / token-usage / output-truncation diagnostics，另一条进入 `WP-VOICE-TTS-FIRST-AUDIO-LATENCY-DIAGNOSTICS-01` 分析 CosyVoice long-response first-audio / chunking / artifact route；barge-in transient/click 需单独做 calibration diagnostics，不能从四件套证明真实声源。

The recommended next step is not more ASR tuning. Split follow-up into two tracks: add LLM finish-reason / token-usage / output-truncation diagnostics, and start `WP-VOICE-TTS-FIRST-AUDIO-LATENCY-DIAGNOSTICS-01` for CosyVoice long-response first-audio / chunking / artifact-route analysis; barge-in transient/click cases need separate calibration diagnostics because the four-file bundle cannot prove the raw sound source.


## LLM Finish Reason / Token Truncation Diagnostics / LLM 完成原因与 token 截断诊断

`WP-VOICE-LLM-FINISH-REASON-TOKEN-TRUNCATION-DIAGNOSTICS-01` has implemented bounded debug-only LLM completion metadata on top of `72a5a02`. It adds provider finish reason, token usage status, max-output-token visibility, bounded output previews, truncation heuristics, and assistant-vs-TTS handoff equality into the existing `turn_finished.payload.transcript.responseTiming`, then maps those fields into Owner Continuous `latency.turnTimelines[]`.

`WP-VOICE-LLM-FINISH-REASON-TOKEN-TRUNCATION-DIAGNOSTICS-01` 已在 `72a5a02` 之上实现有界 debug-only LLM completion metadata。它把 provider finish reason、token usage status、max-output-token visibility、有界输出预览、truncation heuristic，以及 assistant-vs-TTS handoff equality 写入既有 `turn_finished.payload.transcript.responseTiming`，并映射到 Owner Continuous `latency.turnTimelines[]`。

This is diagnostics-only. It changes no prompt, memory, routing policy, provider interface, WebSocket schema, ASR/TTS/LLM behavior, playback semantics, R2 streaming, AudioWorklet, Unity, Memory runtime, no-headset behavior, or raw-audio export. DEC-138 authorizes only the narrow frozen exception for `src/orchestrator/duplexOrchestrator.ts`.

这是 diagnostics-only。它不改变 prompt、memory、routing policy、provider interface、WebSocket schema、ASR/TTS/LLM behavior、playback semantics、R2 streaming、AudioWorklet、Unity、Memory runtime、no-headset behavior 或 raw-audio export。DEC-138 只授权 `src/orchestrator/duplexOrchestrator.ts` 的窄 frozen exception。

Runtime smoke is deferred because the Owner environment is currently unsuitable for voice testing. The next required step is a quiet-room headphone browser smoke that reads the auto-export bundle and confirms the new fields are visible before any LLM output-cap diagnostics or `WP-VOICE-TTS-FIRST-AUDIO-LATENCY-DIAGNOSTICS-01`.

运行时 smoke 因 Owner 当前环境不适合语音测试而延期。下一步必须在安静环境、耳机模式下做 browser smoke，读取 auto-export 四件套并确认新增字段可见，然后再决定是否进入 LLM output-cap diagnostics 或 `WP-VOICE-TTS-FIRST-AUDIO-LATENCY-DIAGNOSTICS-01`。

Combined smoke `debug-0gw9gf` later showed that memory evidence and TTS timing were present in the auto-export bundle, but the LLM finish / usage / truncation fields were absent from `latency.turnTimelines[]`. The root cause is client-side projection: the existing `responseTiming` fields were copied into diagnostics but not emitted by `buildLatencyTurnTimelines()`. `WP-VOICE-LLM-FINISH-DIAGNOSTICS-EXPORT-WIRING-FIX-01` maps those existing fields into the timeline export; it changes no prompt, provider behavior, model routing, schema, memory runtime behavior, or raw-audio export. Runtime smoke must confirm field visibility before the fix is considered complete.

后续综合 smoke `debug-0gw9gf` 显示 memory evidence 与 TTS timing 已进入 auto-export，但 LLM finish / usage / truncation 字段没有出现在 `latency.turnTimelines[]`。根因是客户端投影层：既有 `responseTiming` 字段已经复制到 diagnostics，但 `buildLatencyTurnTimelines()` 没有把它们输出到 timeline export。`WP-VOICE-LLM-FINISH-DIAGNOSTICS-EXPORT-WIRING-FIX-01` 只把这些既有字段映射进 timeline export；不改变 prompt、provider behavior、model routing、schema、memory runtime behavior 或 raw-audio export。该修复完成前必须用 runtime smoke 确认字段可见。

Short runtime smoke `debug-rjpbte` confirmed the export wiring fix: 5 turn timelines contain `llmFinishReason`, usage, truncation, assistant-vs-TTS equality, and memory evidence; all five playback records are truthful and natural, `audio_artifact_missing=0`, `autoplay_rejected=0`, and raw audio / PCM / base64 / blob remain absent. The slow third turn is attributable to long-response TTS synthesis (`ttsRequestDurationMs` about 31.4s), not ASR finalization or playback-start delay. Any audible artifact should be handled by a later TTS/prosody diagnostics WP.

短 browser smoke `debug-rjpbte` 已确认本次 export wiring fix：5 条 turn timeline 均包含 `llmFinishReason`、usage、truncation、assistant-vs-TTS equality 和 memory evidence；5 条 playback record 都真实且自然结束，`audio_artifact_missing=0`，`autoplay_rejected=0`，raw audio / PCM / base64 / blob 仍 absent。第三句慢点归因于 long-response TTS synthesis（`ttsRequestDurationMs` 约 31.4s），不是 ASR finalization 或 playback-start delay。听感中的轻微怪音应交给后续 TTS/prosody diagnostics WP 单独处理。

## Memory Effectiveness Audit and Walla WEM Comparison / 记忆有效性审计与 Walla WEM 对比

`WP-JOI-MEMORY-EFFECTIVENESS-AUDIT-AND-WALLA-WEM-COMPARISON-01` has been archived in Doc 224. The audit was docs-only and used the Owner-authorized Walla WEM report as a read-only architecture reference; the Walla file remains untracked, unstaged, unmodified, and not canonical for JOI decisions.

`WP-JOI-MEMORY-EFFECTIVENESS-AUDIT-AND-WALLA-WEM-COMPARISON-01` 已归档到 Doc 224。本次审计为 docs-only，并仅把 Owner 授权的 Walla WEM 报告作为只读架构参照；Walla 文件仍未跟踪、未 stage、未修改，也不是 JOI 决策的 canonical source。

The key finding is that JOI does not lack all memory infrastructure. Working, episodic, profile, JSONL persistence, hydrate, consolidation, retrieval, and voice-path memory writes exist. The primary break is that `DuplexOrchestrator` builds `MemoryContextForLLM`, but `RealLlmProvider` currently does not inject `input.memoryContext` into the OpenAI-compatible request messages.

关键发现是 JOI 并非完全没有记忆基础设施。working、episodic、profile、JSONL persistence、hydrate、consolidation、retrieval 和 voice-path memory writes 都存在。主断点是 `DuplexOrchestrator` 会构造 `MemoryContextForLLM`，但 `RealLlmProvider` 当前没有把 `input.memoryContext` 注入 OpenAI-compatible request messages。

`WP-JOI-MEMORY-EVIDENCE-INSTRUMENTATION-01` has now been implemented and archived in Doc 225 / DEC-139. It adds bounded debug/export evidence for memory write, retrieve, context construction, and provider handoff without changing prompt behavior, provider routing, LLM model, memory runtime, ASR/TTS, WebSocket schema, or voice playback semantics.

`WP-JOI-MEMORY-EVIDENCE-INSTRUMENTATION-01` 现已实现并归档到 Doc 225 / DEC-139。它只增加 memory write、retrieve、context construction 和 provider handoff 的有界 debug/export 证据，不改变 prompt behavior、provider routing、LLM model、memory runtime、ASR/TTS、WebSocket schema 或 voice playback semantics。

The recommended next step is `VERIFY-JOI-MEMORY-EVIDENCE-AUTO-EXPORT-SMOKE-01` in a quiet headphone environment. That smoke validates field visibility only; it is not a memory quality pass because provider prompt use still reports `providerMemoryContextUsedInPrompt=false`.

推荐下一步是在安静耳机环境中执行 `VERIFY-JOI-MEMORY-EVIDENCE-AUTO-EXPORT-SMOKE-01`。该 smoke 只验证字段可见性；它不是 memory quality pass，因为 provider prompt use 仍报告 `providerMemoryContextUsedInPrompt=false`。

## Pending Context-aware Min-content / Backchannel Plan / 待处理的上下文感知最小内容与 backchannel 计划

`WP-VOICE-MIN-CONTENT-CONTEXT-AWARE-BACKCHANNEL-PLAN` 已标记为 pending / not started。它必须先以 docs-only plan 启动；本标记不授权任何实现。

`WP-VOICE-MIN-CONTENT-CONTEXT-AWARE-BACKCHANNEL-PLAN` is pending and not started. It must begin as a docs-only plan; no implementation is authorized by this marker.

当前 min-content gate 可能把独立 `嗯` / `好` / `对` / `可以` 归类为 filler-only 或短内容信号。当 Owner 只是表示“听到了”时，这是合理的；但如果 JOI 上一轮是问题句、提议句，或上下文需要语义解释，这还不够。

The current min-content gate may classify standalone `嗯` / `好` / `对` / `可以` as filler-only or short-content signals. That is acceptable when the Owner is merely acknowledging that JOI was heard, but it is insufficient when the previous JOI turn was a question, an offer, or a context that requires semantic interpretation.

后续计划必须区分 `suppressed_as_filler`、`acknowledged_no_reply`、`interpreted_as_answer`、`backchannel_during_playback` 和 `emotional_signal`，同时保留 transcript/export 证据，并避免让每个短 utterance 默认触发冗长回复。该计划必须与 R1 latency instrumentation 和 ASR provider timing 工作分离。

The future plan must separate `suppressed_as_filler`, `acknowledged_no_reply`, `interpreted_as_answer`, `backchannel_during_playback`, and `emotional_signal`, while preserving transcript/export evidence and avoiding verbose replies for every short utterance. It must stay separate from R1 latency instrumentation and ASR provider timing work.

推荐优先级为 P1/P2：在 latency / ASR timing diagnostics 之后、product-grade conversation polish 之前。它与 R1-C barge-in/playback boundary 以及 memory/co-presence 相关，但应独立规划。

Recommended priority is P1/P2: after latency / ASR timing diagnostics, before product-grade conversation polish. It is related to R1-C barge-in/playback boundaries and memory/co-presence, but should be planned independently.

## Voice Main TTS Scaffold Response Suppression / 主 TTS 脚手架式回复抑制

`WP-JOI-VOICE-MAIN-TTS-SCAFFOLD-RESPONSE-SUPPRESSION-DEC-01` has prepared DEC-149 after the Day 1 Speakable Output Contract E2E smoke failed product UX. The failed session was `debug-sqfnab`: ASR/TTS recovered (`sensevoice` and `cosyvoice` health OK), the auto-export bundle existed, and four playback records were present, but the Owner audibly confirmed that all four main TTS replies sounded like a debug echo harness: `你刚刚说的是 xxxx` / `你说的是 xxxx`, followed by `我在，你可以继续说`.

`WP-JOI-VOICE-MAIN-TTS-SCAFFOLD-RESPONSE-SUPPRESSION-DEC-01` 已在 Day 1 Speakable Output Contract E2E smoke 因产品 UX 失败后起草 DEC-149。失败 session 为 `debug-sqfnab`：ASR/TTS 已恢复（`sensevoice` 与 `cosyvoice` health OK），auto-export bundle 存在，且有 4 条 playback records；但 Owner 明确听到四轮主 TTS 都像 debug echo harness：`你刚刚说的是 xxxx` / `你说的是 xxxx`，然后接 `我在，你可以继续说`。

DEC-149 extends DEC-148. It treats product-invalid echo/debug/test scaffold responses as bounded rejection/transform classes such as `main_tts_echo_scaffold`, `debug_echo_response`, `low_semantic_echo_response`, `transcript_confirmation_without_need`, and `scaffold_acknowledgement_loop`. Legitimate transcript confirmation remains allowed only when the user explicitly asks what JOI heard, ASR confidence is low and confirmation is needed, or a safety-critical clarification is required.

DEC-149 扩展 DEC-148。它把产品无效的 echo/debug/test scaffold responses 归为有界 rejection/transform classes，例如 `main_tts_echo_scaffold`、`debug_echo_response`、`low_semantic_echo_response`、`transcript_confirmation_without_need` 与 `scaffold_acknowledgement_loop`。合法转写确认仅在用户明确询问 JOI 听到了什么、ASR confidence 低且需要确认、或安全关键澄清必要时允许。

DEC-149 also records a preview-semantics issue: latency/export raw preview fields must not present raw pre-contract or pre-sanitizer candidate text as product playback text. Future export evidence should distinguish safe bounded `candidateTextPreview`, verified `speakableTextPreview`, `transformClass`, `rejectedClass`, `contractDecision`, and `evidenceSource`, while avoiding raw prompt, raw memory, provider messages, provider request body, raw internal strategy, or ambiguous user-facing raw preview fields.

DEC-149 还记录 preview semantics 问题：latency/export raw preview 字段不得把 raw pre-contract 或 pre-sanitizer candidate text 呈现为 product playback text。未来 export evidence 应区分 safe bounded `candidateTextPreview`、已验证 `speakableTextPreview`、`transformClass`、`rejectedClass`、`contractDecision` 与 `evidenceSource`，并避免 raw prompt、raw memory、provider messages、provider request body、raw internal strategy 或含糊的 user-facing raw preview 字段。

Day 1 has since passed after DEC-149 landed, `WP-JOI-VOICE-MAIN-TTS-SCAFFOLD-RESPONSE-SUPPRESSION-IMPLEMENT-01` fixed the main TTS scaffold output, and the real LLM E2E smoke was rerun with Owner audible confirmation. Day 2 latency baseline also passed with warnings, making DEC-150 the current Day 3 governance step.

Day 1 已在 DEC-149 landing、`WP-JOI-VOICE-MAIN-TTS-SCAFFOLD-RESPONSE-SUPPRESSION-IMPLEMENT-01` 修复主 TTS scaffold output、并以 real LLM E2E smoke 重跑且获得 Owner 听感确认后通过。Day 2 latency baseline 也已带 warning 通过，因此 DEC-150 是当前 Day 3 governance step。

## OPC Gemma-4-31B Local Model Service / OPC Gemma-4-31B 本地模型服务

Doc 233 (`Docs/233_JOI_OPC_Gemma31B_Local_Model_Service_Handoff_zh.md`) records the current OPC Gemma-4-31B local model service as an experimental persona/model candidate only. The service is `llama-server`, model alias `gemma-4-31b-jang-crack-Q8_0`, bound locally on OPC at `127.0.0.1:8088`, and reachable from Win11 / Cherry Studio through `http://127.0.0.1:18088/v1`.

Doc 233（`Docs/233_JOI_OPC_Gemma31B_Local_Model_Service_Handoff_zh.md`）记录当前 OPC Gemma-4-31B 本地模型服务，定位仅为实验性 persona/model candidate。服务为 `llama-server`，模型别名 `gemma-4-31b-jang-crack-Q8_0`，在 OPC 仅绑定 `127.0.0.1:8088`，Win11 / Cherry Studio 通过 `http://127.0.0.1:18088/v1` 访问。

The service currently runs under tmux session `joi-gemma31b-llama-8088` with logs at `/data/joi-voice-lab/logs/gemma31b-llama-server.log`. OPC container `systemd` is offline, so restart after container reboot is manual until a separate tmux runbook WP canonicalizes start/stop/restart commands.

当前服务运行在 tmux session `joi-gemma31b-llama-8088`，日志位于 `/data/joi-voice-lab/logs/gemma31b-llama-server.log`。OPC container 的 `systemd` 为 offline，因此容器重启后的恢复仍是手动流程；在单独 tmux runbook WP canonicalize start/stop/restart 命令前，不把它当作已固化 service procedure。

Do not wire this service to JOI runtime, replace the current real LLM provider, change provider route/model/interface, run voice E2E, expose it publicly, or use it for roadshow without a separate WP and Owner authorization. Recommended next evaluation WP: `WP-JOI-VOICE-PERSONA-MODEL-CANDIDATE-EVAL-01`; provider-spike work, if any, should stay separate as `WP-JOI-LOCAL-OPENAI-COMPATIBLE-LLM-PROVIDER-SPIKE-01`.

不得在没有单独 WP 与 Owner 授权的情况下把该服务接入 JOI runtime、替换当前真实 LLM provider、改变 provider route/model/interface、运行 voice E2E、公开暴露或用于 roadshow。推荐下一评估 WP 为 `WP-JOI-VOICE-PERSONA-MODEL-CANDIDATE-EVAL-01`；如果需要 provider spike，应另立 `WP-JOI-LOCAL-OPENAI-COMPATIBLE-LLM-PROVIDER-SPIKE-01`。


## Voice Low-latency Streaming Provider And Duplex Spike / 低延迟流式 Provider 与 Duplex Spike

`WP-JOI-VOICE-LOW-LATENCY-STREAMING-PROVIDER-AND-DUPLEX-SPIKE-BUNDLE-01` has produced Doc 235 as a REVIEW READY / NO_COMMIT findings package. It used bounded evidence only: current TTFA synthetic harness output, latest `debug-kob8pc` analyzer metrics, one fixed short CosyVoice `/synthesize` metadata probe, two tiny real LLM timing probes, and code inspection of the current CosyVoice / real LLM / OpenRouter TTS probe paths.

`WP-JOI-VOICE-LOW-LATENCY-STREAMING-PROVIDER-AND-DUPLEX-SPIKE-BUNDLE-01` 已产出 Doc 235，状态为 REVIEW READY / NO_COMMIT findings package。它只使用有界证据：当前 TTFA synthetic harness output、最新 `debug-kob8pc` analyzer metrics、一次固定短文本 CosyVoice `/synthesize` metadata probe、两次极小 real LLM timing probe，以及现有 CosyVoice / real LLM / OpenRouter TTS probe path 的代码检查。

Key conclusion: current CosyVoice `/synthesize` is artifact-mode for JOI. The HTTP probe can receive first bytes before total download for a tiny request, but `CosyVoiceTtsProvider` still waits for full `arrayBuffer()` before segment/final artifact playback. Real LLM first delta is also product-blocking: two tiny real-provider probes returned first delta at about `2051ms` and `3376ms`, so TTS optimization alone cannot reach speech-end -> first semantic audio `<1000ms`.

关键结论：当前 CosyVoice `/synthesize` 对 JOI 来说是 artifact-mode。HTTP 探针在极短请求上能先收到首字节，但 `CosyVoiceTtsProvider` 仍等待完整 `arrayBuffer()` 后才生成 segment/final artifact 供播放。Real LLM first delta 也阻塞产品级体验：两次极小 real-provider probe 的 first delta 约为 `2051ms` 与 `3376ms`，所以只优化 TTS 无法把 speech-end -> first semantic audio 压到 `<1000ms`。

Recommended next order: first `WP-JOI-VOICE-LLM-FIRST-TOKEN-LATENCY-OPENING-CHUNK-SPIKE-01`, then `WP-JOI-TTS-SECOND-PROVIDER-LOW-TTFA-SPIKE-IMPLEMENT-01`; keep full-duplex/barge-in hardening to synthetic cancel/queue harness until first-audio and queue latency have a Green/Yellow path. No provider route/model/interface, runtime route, `.env`, persistent tunnel, `src/**`, `public/**`, or `tests/**` change was made by this findings WP.

推荐下一顺序：先 `WP-JOI-VOICE-LLM-FIRST-TOKEN-LATENCY-OPENING-CHUNK-SPIKE-01`，再 `WP-JOI-TTS-SECOND-PROVIDER-LOW-TTFA-SPIKE-IMPLEMENT-01`；在 first-audio 与 queue latency 有 Green/Yellow 路线前，full-duplex/barge-in hardening 只进入 synthetic cancel/queue harness。本 findings WP 没有改变 provider route/model/interface、runtime route、`.env`、persistent tunnel、`src/**`、`public/**` 或 `tests/**`。


### Voice - CosyVoice3 bi-streaming runtime spike (Doc 236)

- WP `WP-JOI-TTS-COSYVOICE3-BISTREAMING-RUNTIME-SPIKE-01` is **REVIEW READY / NO_COMMIT**.
- Doc 236: `Docs/236_JOI_CosyVoice3_BiStreaming_Runtime_Spike_Findings_zh.md`.
- Primary classification: `COSYVOICE3_UPSTREAM_STREAMING_SUPPORTED_BUT_DEPLOYMENT_ARTIFACT_ONLY`.
- Current OPC TTS service is reachable and ready, but the discovered route is artifact `/synthesize` (`audio/wav`, fixed `Content-Length`) rather than a true streaming / bi-streaming endpoint.
- Current HIMO `CosyVoiceTtsProvider` waits for `response.arrayBuffer()` and browser playback consumes completed artifact URIs, so config-only streaming enablement is not viable.
- Recommended next WP: `WP-JOI-OPC-COSYVOICE3-STREAMING-SERVICE-BRINGUP-01`, followed by a gated HIMO/browser streaming vertical slice only after service proof.

### Voice - OPC CosyVoice3 streaming service bringup findings (Doc 237)

- WP `WP-JOI-OPC-COSYVOICE3-STREAMING-SERVICE-BRINGUP-01` is **REVIEW READY / NO_COMMIT**.
- Doc 237: `Docs/237_JOI_OPC_CosyVoice3_Streaming_Service_Bringup_Findings_zh.md`.
- Primary classification: `OPC_COSYVOICE3_STREAMING_CODE_PRESENT_BUT_SERVICE_BRINGUP_BLOCKED`.
- Existing OPC artifact service `joi-cosyvoice3-opc-a1` at `127.0.0.1:8897` was health-checked and left untouched; HIMO persistent tunnel `127.0.0.1:18897 -> OPC 8897` remained untouched.
- OPC local CosyVoice3 code contains `stream=True` / bi-streaming primitives, but the resident service wrapper calls `inference_zero_shot(..., stream=False)` and returns full `audio/wav` with `Content-Length`.
- No temporary streaming service was started because no existing safe local-only streaming endpoint/script was available; starting Gradio or a new wrapper would duplicate-load the model and belongs to a separate OPC implementation WP.
- Recommended next WP: `WP-JOI-OPC-COSYVOICE3-STREAMING-SERVICE-BRINGUP-IMPLEMENT-01` before HIMO streaming vertical slice.

### Voice - OPC CosyVoice3 streaming service bringup implementation findings (Doc 238)

- WP `WP-JOI-OPC-COSYVOICE3-STREAMING-SERVICE-BRINGUP-IMPLEMENT-01` is **REVIEW READY / NO_COMMIT**.
- Doc 238: `Docs/238_JOI_OPC_CosyVoice3_Streaming_Service_Bringup_Implement_Findings_zh.md`.
- Primary classification: `OPC_COSYVOICE3_STREAMING_TEMP_SERVICE_WORKS_BUT_CHUNK_FORMAT_NEEDS_ADAPTER`.
- A temporary local-only sidecar was started on OPC `127.0.0.1:8898` from `/tmp/joi-opc-cosyvoice3-streaming-implement-20260625T184821Z`, using the existing CosyVoice3 model and `stream=True`; it was stopped cleanly before final.
- Existing OPC artifact service `joi-cosyvoice3-opc-a1` at `127.0.0.1:8897` stayed ready and its counters stayed `request_count=274`, `ok_count=274`, `fail_count=0`; no artifact `/synthesize` call was made by this WP.
- The temp sidecar exposed `POST /stream_synthesize` with HTTP chunked binary frames. Each `JOI-CHUNK` payload carried one complete WAV byte sequence, followed by `JOI-END`.
- Two bounded synthetic streaming probes completed. Probe 1: first playable `3338ms`, total `3645ms`, `2/2` playable WAV chunks. Probe 2: first playable `1433ms`, total `3608ms`, `3/3` playable WAV chunks.
- HIMO persistent tunnels `18897` and `18900` were not killed/recreated/cleaned and remained listening after cleanup.
- Recommended next WP: `WP-JOI-TTS-COSYVOICE3-STREAMING-VERTICAL-SLICE-01`, adding a default-off HIMO adapter for the temporary chunk protocol while keeping the artifact route as fallback.
## Current Priority

The current engineering priority is:

1. Replace mock providers with real LLM / TTS / ASR providers
2. Establish runtime baseline
3. Preserve Phase 1 architectural constraints
4. Prevent provider-specific architecture drift
5. Keep Unity presentation behavior governed by shared contracts

## Current Canonical Path

`/home/agent/Joi_Prototype`

This path is the canonical working repository on **HIMO-KL-JOI VPS** — the sole engineering source of truth for the project (per DEC-076). GitHub `origin/main` is a **mirror / sync channel** (used for CI, cross-worker sync, and web-UI browsing), **not** canonical. The Google Drive mirror is a read-only backup, **not** canonical. Win11 / MacBook clones are mirror / worker clones; the Win11 Cursor environment, when connected via Remote SSH to HIMO-KL-JOI, acts as a **remote operating surface** on top of the canonical working tree. Historical note (pre-DEC-076): a previous Japan VPS hosted the project prior to DEC-076 and was retired during the canonical-source realign; its identifier is preserved in `Docs/00_SOURCE_OF_TRUTH.md` §0 legacy-wording reconciliation and is **not** canonical today.

## Non-Negotiable Principles

- Presence first, not feature stacking
- Relationship continuity over isolated answer quality
- Unity / local presentation layer must not be reverse-defined by providers
- Provider failure must degrade gracefully
- Memory, emotion, safety, routing, and runtime behavior must remain governed by shared contracts
- Safety is architectural, not a patch
- Boundary expression must preserve persona immersion
- All important changes must be reflected in `CHANGELOG.md`
- Architecture-level decisions must be reflected in `DECISION_LOG.md`

## Required Reading Before Phase 2 P0 Work

- `Docs/00_SOURCE_OF_TRUTH.md`
- `README.md`
- `CHANGELOG.md`
- `DECISION_LOG.md`
- `Docs/DOC_MANIFEST.json`
- `Docs/01_Project_Goal.md`
- `Docs/02_Tech_Stack.md`
- `Docs/03_State_Machine.md`
- `Docs/04_Emotion_Authority.md`
- `Docs/05_Sync_Clock.md`
- `Docs/07_Workspace_Topology.md`
- `Docs/10_Memory_Architecture.md`
- `Docs/11_Safety_Boundary.md`
- `Docs/15_Runtime_Multi_Model_Routing.md`
- `Docs/17_ModelRouter_ProviderRegistry_Spec.md`
- `Docs/18_Routing_Events_and_Schemas.md`
- `Docs/20_Routing_Implementation_Checklist.md`
- `Docs/24_Phase2_P0_Real_Provider_Integration_and_Runtime_Baseline.md`
- `Docs/27_Phase2_P0_Baseline_Measurement_Report.md`
- `Docs/28_Phase2_P0_Runtime_Gaps.md`
- `Docs/33_GAP_08_Memory_Hydrate_Design_Memo.md`
- `Docs/34_Project_Audit_2026-05-15_zh.md`

## Current GAP State (reconciled 2026-06-02 — authoritative detail in `Docs/28_Phase2_P0_Runtime_Gaps.md` v0.6)

- **GAP-02 / GAP-03 / GAP-04 / GAP-06** RESOLVED — single `streamSpeak` per turn (DEC-072 / DEC-073), Chinese anger + third-party-hostility lexicon (DEC-074 / WP-GAP-03-B in `localStateExtractor.ts`), GAP-04 audio route (`src/websocket/audioRoute.ts` serving `GET /audio/tts-audio/...`, played inline in `public/debug.html`), and stage-direction sanitizer (`src/providers/stageDirectionSanitizer.ts` integrated into the TTS providers).
- **GAP-05** RESOLVED — fixture harness `scripts/seed-memory.ts`.
- **GAP-08** RESOLVED (2026-05-16, DEC-052 Path A) — `MemoryManager.create` async factory + `hydrate()`; `DuplexOrchestrator.createAsync` is the runtime entry point (sync constructor demoted to TEST-ONLY). Doc 27 Scenario 3.3 is unblocked at the runtime layer; Round-2 re-measurement is a separate Doc 27 follow-up.
- **GAP-10 / GAP-11** RESOLVED — memory surfacing time-scoring + misuse telemetry behind `JOI_SURFACING_GATE_ENABLED` (DEC-056). See Docs/28 §5.
- **GAP-07** OPEN — the original OpenAI `gpt-4o-mini-tts` Chinese emotional-prosody ceiling stands. **Active mitigation = the local open-source voice track** (Docs 52–77, DEC-078 / DEC-079): a CosyVoice3 canonical JOI voice v1 is locked (Route B designed-synthetic; `Docs/Manual_Test_Records/2026-06-02_wp-voice-identity-canonical-01_routeb-canonical-locked.md`), runtime integration is authorized + phased under DEC-079 / Doc 77, and Phase B canned playback is already audible in `public/debug.html`. GAP-07 closes when the CosyVoice path reaches the 8891 runtime (DEC-079 Phase A).

## Recommended Next Sequence

1. **DEC-079 Phase A** — OPC CosyVoice3 inference service → `CosyVoiceTtsProvider` → audio transport → duplex wiring (each phase Owner-kickoff-gated). This is the path that finally closes GAP-07 inside the runtime and replaces mock/text TTS with the locked canonical voice.
2. **Real ASR provider** — no real ASR exists yet (`providerFactory` still returns mock ASR even in `mode=real`); a prerequisite for a full end-to-end real voice loop.
3. **Doc 27 Scenario 3.3 re-measurement** — runtime layer unblocked by GAP-08; needs a focused measurement session (separate from this handoff).

## AI Working Rule

Cursor, Codex, Manus, Claude, ChatGPT, or any other AI assistant must not assume its local context is complete.

If a document appears missing, outdated, or contradictory, stop and request the canonical version from `/home/agent/Joi_Prototype`.

## Session Bootstrap Protocol

Any newly-opened ChatGPT / Opus / Codex / Cursor / Manus / Claude conversation window MUST perform the following bootstrap before doing any work. Stale chat context from prior conversations is NOT a valid substitute — Joi moves at multiple commits per day and any "I remember from last time" assertion must be re-verified against the current canonical repo state.

**Step 1 — Read `Docs/CURRENT_CONTEXT.md`** (required, first action). This file is the new-session bootstrap anchor; it enumerates canonical source, multi-endpoint roles, the 12 hard red lines, the standard startup procedure, current key project facts (release / TUI / MTRS / Rehearsal Operator / Roadshow / governance / queued WPs), the kickoff request protocol, and working-tree sanity rules. The file is non-frozen and is maintained per-chore (look at its trailing `git log` timestamp).

**Step 2 — Run `bash scripts/joi-session-brief.sh`** (required, second action). This script is strictly read-only (no file writes, no commits, no pushes, no POSTs, no signals, no runtime restart) and emits a one-screen brief: execution host, git HEAD vs origin/main parity, `git status --short` classification, package version, latest 10 commits, WORKING_ON Active / Queued / Recently Completed top, CHANGELOG Unreleased / latest release header, DECISION_LOG latest 5 DECs, DOC_MANIFEST counts, optional runtime `/health` probe, and Walla WEM untracked-report presence. Treat its output — not stale chat context — as ground truth.

**Step 3 — Scan the four governance anchors** in order: `WORKING_ON.md` (Active / Queued / Recently Completed top 3), `CHANGELOG.md` (Unreleased + latest release section header), `DECISION_LOG.md` (latest 5 DECs), `Docs/DOC_MANIFEST.json` (verify it parses; check `required_reading` / `core_docs` / `operational_docs` / `historical_docs` counts).

**Step 4 — Request Owner kickoff** using the template in `Docs/CURRENT_CONTEXT.md` §6 before starting any WP. Do NOT auto-start work just because a prior chat window said "continue with X" — that authorization does not survive across windows.

**Do NOT rely on stale ChatGPT / Opus / Codex context** for any of: which WP is active, which baseline commit is current, which files were modified last, which DEC has been issued, what Phase the himo-tui is in, whether the rehearsal operator panel is gated, whether Walla WEM is untracked. Always re-derive these from §1–§4 above.

**Working-Tree Sanity Rules** (mirrored from `Docs/CURRENT_CONTEXT.md` §7):

- `git status --short` empty (clean) → safe to continue with Owner kickoff.
- Only `?? Docs/Manus_Reports/Walla*WEM*.md` (the Walla WEM untracked Manus report) → may continue, but DO NOT read / `git add` / modify / delete the file; only its name being visible to `git status` is acceptable.
- Any `M public/debug.html` / other `M` / `A` / `D` / non-Walla `??` → **HARD STOP**. Report to Owner in chat and wait for explicit confirmation that the changes belong to the current WP. Do NOT `git reset` / `git checkout` / `git stash` / `git clean` / `git rm` under any circumstance.
- Staged changes (capital letter in column 1) → **HARD STOP**, same as above.
- Detached HEAD / branch ≠ `main` → **HARD STOP**, ask Owner.
- "Your branch is behind 'origin/main'" / "ahead" / "diverged" → DO NOT auto-pull / auto-push; ask Owner.

**Hard red lines reminder** (full list in `Docs/CURRENT_CONTEXT.md` §3): no Google Drive direct edit · no Walla WEM touch · no frozen-path touch without DEC + frozen-exception ledger · no roadshow signal without Owner authorization · no camera / mic / sensor without DEC + Owner authorization · no runtime restart · no OPC container touch · no real user data · no secrets / tokens / keys in any commit · no new npm dependency without DEC · no new HTTP / WebSocket endpoint without DEC · no `--force` / destructive git commands.

## Repository Organization Rule

Use `Docs/External_References/` for non-authoritative briefings, implementation summaries, integration notes, and imported reference material. External references must not override canonical numbered docs or frozen architecture decisions unless promoted through `DECISION_LOG.md`.

## Output Rule For AI Changes

Any proposed change must include:

1. Files changed
2. Why the change is needed
3. Summary of the diff
4. Whether it requires a CHANGELOG entry
5. Whether it requires a DECISION_LOG entry
6. Whether it affects Phase 1 frozen principles

## Standards Preload Enforcement / 规范预加载强制项 (2026-06-04)

每个 WP 开始前，worker 必须读取并在 checkpoint 中报告以下标准源：`Docs/AI_WORKFLOW_PROMPTS.md`、`Docs/AI_DOCUMENT_FORMAT_STANDARD_zh.md`、`Docs/AI_SYNC_WORKFLOW.md`、`Docs/CURRENT_CONTEXT.md`、`Docs/51_Manual_Test_Record_System_zh.md`、`Docs/00_SOURCE_OF_TRUTH.md`、`Docs/AI_HANDOFF.md`，以及 `DECISION_LOG.md` 中最新相关 DEC。不得只依赖 chat memory 或上一轮口头约定。

Before each WP starts, the worker must read and report these standards sources in the checkpoint: `Docs/AI_WORKFLOW_PROMPTS.md`, `Docs/AI_DOCUMENT_FORMAT_STANDARD_zh.md`, `Docs/AI_SYNC_WORKFLOW.md`, `Docs/CURRENT_CONTEXT.md`, `Docs/51_Manual_Test_Record_System_zh.md`, `Docs/00_SOURCE_OF_TRUTH.md`, `Docs/AI_HANDOFF.md`, and the latest relevant DEC in `DECISION_LOG.md`. The worker must not rely only on chat memory or a previous conversational convention.

worker 必须先分类 WP：docs-only、DEC-only、MTR-only、code-only、mixed docs+code、runtime/client contract sensitive、或 frozen-path sensitive。分类结果决定允许触碰的 surface、验证 gates、是否需要 DEC / Owner approval、以及最终 checkpoint 的治理字段。

The worker must first classify the WP as docs-only, DEC-only, MTR-only, code-only, mixed docs+code, runtime/client contract sensitive, or frozen-path sensitive. That classification determines the authorized surfaces, validation gates, DEC / Owner-approval needs, and governance fields in the final checkpoint.

文档改动前后必须报告 files checked、files repaired、bilingual rule applied、skipped files and reasons、remaining bilingual risks。代码改动前后必须报告 authorized surfaces、touched surfaces、tests added/updated、dependency change or no dependency change、endpoint/WebSocket/provider/runtime/client changes or no such changes、after:verify/build/unit result、forbidden path check。

Before and after documentation changes, the worker must report files checked, files repaired, the bilingual rule applied, skipped files and reasons, and remaining bilingual risks. Before and after code changes, the worker must report authorized surfaces, touched surfaces, tests added/updated, dependency change or no dependency change, endpoint/WebSocket/provider/runtime/client changes or no such changes, after:verify/build/unit result, and forbidden-path checks.

每个 final checkpoint 必须包含 standards files read、WP classification、documentation compliance result、code governance compliance result。若任一标准源与本 prompt 冲突，应先报告冲突并请求 Owner 决策，不得自行扩大 scope。

Every final checkpoint must include standards files read, WP classification, documentation compliance result, and code governance compliance result. If any standards source conflicts with the prompt, the worker must report the conflict and request Owner direction instead of expanding scope.
