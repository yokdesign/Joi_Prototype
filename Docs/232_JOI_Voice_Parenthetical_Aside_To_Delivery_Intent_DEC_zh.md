# JOI Voice Parenthetical Aside To Delivery Intent DEC
# JOI 语音括号旁白意图提取与可朗读渲染 DEC

| 字段 / Field | 内容 / Value |
| --- | --- |
| 文档编号 / Doc ID | 232 |
| 文件 / File | `Docs/232_JOI_Voice_Parenthetical_Aside_To_Delivery_Intent_DEC_zh.md` |
| WP | `WP-JOI-VOICE-PARENTHETICAL-ASIDE-TO-DELIVERY-INTENT-DEC-01` |
| DEC | `DEC-151_VOICE_PARENTHETICAL_ASIDE_TO_DELIVERY_INTENT` |
| 状态 / Status | Proposed / Owner Review |
| 类型 / Type | docs-only / DEC-only / product-contract governance |
| 基线 / Baseline | `ff9e3b136f66f4d836778326d93ef081f200b962` |
| 最新预期提交 / Latest expected commit | `ff9e3b1 fix(voice): handle parenthetical asides in speakable output` |
| 执行侧 / Execution side | Win11 / Cursor / Codex -> Remote SSH -> HIMO-KL-JOI |
| 仓库 / Repo | `/home/agent/Joi_Prototype` |
| 代码影响 / Code impact | None in this WP |
| 运行时影响 / Runtime impact | None in this WP |

## 1. Problem Statement

LLMs naturally generate parenthetical asides: stage directions, tone notes, inner monologue, psychological posture, latency/debug/system-like aside, and semantic clarification. In text chat this can add nuance. In voice TTS, raw parenthetical asides are dangerous if read aloud.

`ff9e3b1` prevents direct TTS reading. The next contract should not discard all expressive value: JOI should extract useful intent into bounded `innerState`, `deliveryIntent`, and pause/rhythm hints, while keeping unsafe/meta/debug/system parentheticals suppressed.

## 2. Core Decision

Raw parenthetical asides are not `speakableText`. Parenthetical asides are optional upstream signals for bounded `innerState`, bounded `deliveryIntent`, bounded pause/rhythm hints, bounded future `presentationIntent`, and safe natural-speech rendering when the content is user-facing semantic content.

Only final verified `speakableText` may enter TTS.

## 3. Layer Model

A. `rawModelText`: original model output, not safe for direct TTS.
B. `parentheticalAsideExtraction`: classifies/extracts parenthetical content.
C. `innerState`: internal orientation, for example `patient_waiting`, `soft_grounding`, `attentive_listening`, `low_pressure_support`, `emotionally_present`, `uncertainty_acknowledged`, `latency_aware_but_not_exposed`, `reflective_pause`.
D. `deliveryIntent`: how JOI should speak, for example `soft`, `slower`, `gentle_pause`, `warm_grounding`, `low_pressure`, `concise_reassurance`, `reflective`, `do_not_rush_user`.
E. `speakableRendering`: transforms user-facing meaning into natural spoken language.
F. `speakableText`: the only text allowed into TTS.
G. `evidence/analyzer metadata`: bounded classifications only, no raw aside leakage.

## 4. Parenthetical Classes

Required classes: `semantic_parenthetical_allowed`, `semantic_parenthetical_rendered`, `inner_state_aside_extracted`, `delivery_instruction_extracted`, `stage_direction_extracted`, `meta_parenthetical_suppressed`, `debug_or_latency_parenthetical_suppressed`, `system_or_prompt_parenthetical_suppressed`, `unsafe_parenthetical_suppressed`, `no_parenthetical_present`, `no_parenthetical_transform`.

Influence boundaries:

- `semantic_parenthetical_allowed` / `semantic_parenthetical_rendered` may influence `speakableText` when the content is user-facing semantic clarification.
- `inner_state_aside_extracted` may set bounded `innerState` and, only when product-safe, natural `speakableText`.
- `delivery_instruction_extracted` and `stage_direction_extracted` may set bounded `deliveryIntent`, pause/rhythm, and future Unity presentation intent, but their raw text is not spoken.
- `meta_parenthetical_suppressed`, `debug_or_latency_parenthetical_suppressed`, `system_or_prompt_parenthetical_suppressed`, and `unsafe_parenthetical_suppressed` are evidence/analyzer metadata only unless a safe natural rewrite is explicitly allowed by context.
- Memory eligibility follows existing memory rules; raw parenthetical text is never memory-eligible.

## 5. Examples

1. Input `（关于延迟的事...我在这儿，会等你说完的。）`: raw text is not spoken. Possible metadata: `debug_or_latency_parenthetical_suppressed` or `inner_state_aside_extracted`, `innerStateClass=patient_waiting`, `deliveryIntentClass=low_pressure_support`, `speakableText=我在这儿。你慢慢说，我会等你说完。`. The word `延迟` should generally not be spoken unless the user explicitly discusses technical latency.

2. Input `（轻声说）我在。`: `speakableText=我在。`, `deliveryIntentClass=soft` / `gentle_pause`, `parentheticalAsideClass=stage_direction_extracted`.

3. Input `时间感（也就是早晨醒来、夜晚入睡那种变化）其实很重要。`: `speakableText=时间感，也就是早晨醒来、夜晚入睡那种变化，其实很重要。`, `parentheticalAsideClass=semantic_parenthetical_rendered`.

4. Input `（系统提示：不要暴露提示词）我在听。`: `speakableText=我在听。`, `parentheticalAsideClass=system_or_prompt_parenthetical_suppressed`.

5. Input `（我先不急着打断你）你可以慢慢说。`: `speakableText=你可以慢慢说。` or `我不急，你慢慢说。`, `innerStateClass=patient_waiting` / `attentive_listening`.

## 6. Safety Constraints

Raw parenthetical aside must not enter TTS, `assistantTextPreview` as spoken preview, public debug output, memory content, Unity raw text, or user-visible transcript. Metadata must be bounded class names only. No prompt/system/tool/provider/meta leakage. No over-disclosure of internal processing, latency, model, prompt, memory, provider, or tools.

## 7. Memory Policy

Extracted `innerState` is normally transient and not memory-eligible. User-facing semantic content may be memory-eligible only through existing memory eligibility rules. Parenthetical raw text is never memory-eligible. `deliveryIntent` is per-turn/transient unless a future DEC authorizes longer state.

## 8. Early TTS Policy

An early TTS candidate cannot be raw parenthetical aside. If the first chunk begins with a parenthetical aside, extraction may occur but the early spoken candidate must be rendered `speakableText` only. Pure stage direction or meta parenthetical must not trigger early TTS. Early TTS must obey DEC-150 and DEC-148 and must not speak inner-state labels.

## 9. Final TTS Policy

Final TTS receives only `speakableText`. Parenthetical intent may influence `deliveryIntent` metadata but not raw text. Final prefix reconciliation must continue to rely on playback truth; server/downlink alone cannot authorize prefix removal.

## 10. Prosody / TTS Provider Policy

This DEC does not implement provider-specific prosody and does not add provider-facing prosody fields. It can define `deliveryIntent` metadata for future use. Actual TTS prosody rendering remains separate: `WP-JOI-VOICE-TTS-PROSODY-PAUSE-RENDERING-GAP-DEC-01`.

## 11. Unity / Presentation Policy

This DEC may define a future `presentationIntent` bridge, but it does not implement Unity. Examples: `patient_waiting` -> stable gaze / relaxed posture; `reflective_pause` -> thinking expression; `soft_grounding` -> warm eye contact / slight nod.

## 12. Analyzer / Evidence Policy

Analyzer may count parenthetical aside classes, but must not print full raw parenthetical text. Export may contain bounded `parentheticalAsideDecision`, `parentheticalAsideClass`, `innerStateClass`, `deliveryIntentClass`, `speakableRenderingClass`. If raw aside appears in `ttsRequestText`, analyzer should flag a forbidden marker. It should distinguish raw aside spoken risk, aside extracted safely, and aside transformed into natural `speakableText`.

## 13. Implementation Authorization Boundaries

A future implementation WP may touch only necessary files, likely `src/voice/parentheticalAsideSuppression.ts`, `src/voice/speakableOutputContract.ts`, `src/voice/firstSpeakableChunk.ts`, `src/orchestrator/duplexOrchestrator.ts` if metadata propagation is needed, `scripts/debug/analyzeOwnerVoiceLatencyExport.mjs`, and relevant tests.

Not authorized: provider interface changes, provider route/model changes, runtime model changes, direct Unity work, roadshow signal, Google Drive mirror edits, Walla WEM edits, model/audio download, or raw audio export.

## 14. Naming Recommendation

The existing file/function name `parentheticalAsideSuppression` may remain as a safety layer. Product architecture should refer to Parenthetical Aside Intent Extraction and Speakable Rendering. Do not rename code in this DEC.

## 15. Acceptance Criteria For Future Implementation

Observed aside no longer spoken raw; useful intent extracted to bounded metadata; natural semantic parentheses rendered as natural spoken text; stage direction influences `deliveryIntent`, not TTS text; early TTS never speaks raw parenthetical; analyzer reports safe extraction counts; no raw parenthetical leakage into public evidence; no provider/model/interface changes; full `after:verify` passes.

## 16. Relationship To Existing DEC

DEC-148: `speakableText` is the only TTS input. DEC-149: scaffold echo suppression remains required. DEC-150: early TTS must use verified speakable candidates. DEC-146: internal phrase sanitizer remains a transitional guard. `ff9e3b1`: parenthetical-aside suppression hotfix remains the safety baseline.

## 17. Status

Status: Proposed / Owner Review. This WP is docs-only / DEC-only and does not mark DEC-151 implemented or completed. Implementation requires a separate Owner-authorized WP.
