# 53_JOI_Voice_Realtime_CoPresence_Design.md

Status: Design Memo / Non-frozen
WP: WP-VOICE-DUPLEX-06A-REALTIME-COPRESENCE-VOICE-DESIGN
Baseline: 0f343ae
Date: 2026-05-30
Execution side: Win11 / Codex -> HIMO-KL-JOI
Repo: /home/agent/Joi_Prototype

## 0. Numbering Note

`Docs/51_*` is already occupied by the Manual Test Record System charter, and `Docs/52_*` is already occupied by the OPC Private Speech Lab readiness memo. This memo uses `Docs/53_*` to avoid overwriting or creating an ambiguous duplicate-number operational document. It is intentionally not registered in `Docs/DOC_MANIFEST.json` in this WP.

## 1. Purpose

This memo formalizes JOI Voice as a realtime co-presence voice system.

JOI Voice is not only a TTS layer and not only turn-based speech interaction. Its target is a human-like co-presence experience:

- JOI keeps listening while she is speaking.
- JOI can give low-risk backchannels while the user is still speaking.
- JOI can distinguish short user feedback from real interruption.
- JOI can laugh softly with the user when context is safe.
- JOI can stop, yield, and listen when the user truly interrupts.
- JOI can remain present through gaze, breath, pause, and micro-response.

This memo is docs-only. It does not modify runtime contracts, endpoints, schemas, source code, tests, frozen docs, or provider behavior.

## 2. Existing Design Coverage

The canonical design already covers the foundation for realtime voice co-presence:

- `Docs/01_Project_Goal.md` defines presence-first companionship and lists full-duplex voice as a Phase 1 core capability, including interruptibility, short reactive backchannels, low-latency turn continuation, and natural continuation during pauses.
- `Docs/02_Tech_Stack.md` defines event-stream-first architecture and separates Agent Core logic from presentation concerns such as TTS playback, subtitle rendering, lip sync, facial expressions, body motion, and scene UI.
- `Docs/03_State_Machine.md` defines listening, thinking, speaking, speaking_yielding, interrupted, recovering, silent_presence, and the principle that interruptions must be debounced against noise, coughs, door slams, echo, and false triggers.
- `Docs/04_Emotion_Authority.md` defines vocal affect cues including laughter, low-risk Emotion Fast Path, and governance over voice tone, pace, micro-expressions, gaze, and boundary expression.
- `Docs/05_Sync_Clock.md` defines full-duplex timing anchors, Fast Path timing rules, interruption candidate / commit timing, ducking / yielding / recovering, and replay requirements.
- `Docs/12_Demo_Experience_Script.md` defines listening, interruption/recovery, silent presence, and low-risk Fast Path micro-reactions as demo beats.
- `Docs/24_Phase2_P0_Real_Provider_Integration_and_Runtime_Baseline.md` defines TTS first-audio latency, interruption/yield timing, backchannel / pause_fill cost baseline, and the need to test real TTS behavior under interruption.

## 3. Existing Code Coverage

The current runtime skeleton already contains important pieces:

- `src/types.ts` includes events such as `backchannel_triggered`, `backchannel_suppressed`, `pause_fill_triggered`, `pause_fill_suppressed`, `presence_micro_action`, `barge_in_detected`, `interrupt_candidate`, and `interrupt_commit`.
- `src/types.ts` includes the `backchannel` duplex state and `speaking_yielding`, `interrupted`, `recovering`, and `silent_presence` states.
- `src/duplex/stateMachine.ts` derives `allow_tts_output` for `speaking` and `backchannel` only, which currently treats backchannel as a TTS-producing state rather than a separate micro-response audio lane.
- `src/duplex/transitions.ts` allows transitions among listening, thinking, speaking, backchannel, yield, fallback, interrupted, recovering, and silent_presence.
- `src/orchestrator/duplexPolicy.ts` implements backchannel / pause_fill governance, including safety gating, cooldowns, per-turn caps, continuing-user suppression for pause fill, and auxiliary mutual exclusion.
- `src/orchestrator/duplexPolicy.ts` currently denies auxiliary responses while playback is active (`playback_active`) or while duplex state is already speaking / backchannel (`duplex_busy`).
- `src/config/phase1.ts` defines mode-specific duplex knobs for backchannel, pause fill, overlap survival, barge-in targets, backchannel targets, cooldowns, and caps.
- `src/orchestrator/silentPresenceController.ts` already emits `presence_micro_action` and `presence_proactive_care` in the silent-presence lane.

## 4. Gap

The existing system has the skeleton, but it does not yet fully define realtime co-presence voice.

Missing or incomplete:

- A dedicated micro-response audio channel separate from the main TTS voice channel.
- Laughter co-response policy.
- Breath, soft "嗯", "嗯哼", tiny affective sounds, and non-verbal vocal cues as governed assets.
- Main voice channel versus micro-response channel separation.
- Audio mixer, ducking, overlap priority, and conflict rules.
- Echo cancellation / AEC and no-self-trigger policy.
- Classifier boundary between user short feedback and true interruption.
- Backchannel while the user is speaking or while JOI is speaking.
- Safe laughter versus mocking, dismissive, seductive, or manipulative laughter boundary.
- CosyVoice / TTS role boundary versus pre-rendered or ultra-low-latency micro-response assets.
- Runtime contract impact analysis for future implementation.

The most important current code gap is that `DuplexPolicy` suppresses auxiliary responses while playback is active. That is correct for the current runtime's safety posture, but it means the current implementation does not yet support true overlapping micro-response, soft co-laughter, or a separate always-low-risk audio lane.

## 5. JOI Voice North Star

JOI Voice aims to make the user feel:

> She is listening while she speaks.

The goal is not:

- user says one sentence -> JOI answers one sentence

The goal is:

- user speaks -> JOI listens continuously
- user pauses -> JOI may softly acknowledge
- user laughs -> JOI may softly laugh with them
- user says "嗯" -> JOI should not always stop
- user truly interrupts -> JOI yields and listens
- user becomes quiet -> JOI stays present without forcing speech

## 6. Layered Architecture

### 6.1 Listening and Turn-Taking Layer

Responsibilities:

- consume microphone stream
- detect speech onset
- detect short feedback
- detect laughter
- detect true interruption
- maintain user-continuing probability
- protect against noise, cough, door slam, and self-echo

Inputs:

- VAD
- ASR partial
- speech energy
- pause duration
- user laughter cue
- user proximity / focus
- current JOI speaking state
- playback reference / AEC status

Outputs:

- `user_feedback.short`
- `user_feedback.laughter`
- `interruption.candidate`
- `interruption.confirmed`
- `user_continuing.true`
- `user_pause.soft`
- `audio.self_echo.detected`

### 6.2 Main Voice Channel

Responsibilities:

- full sentence or phrase output
- TTS streaming
- lip sync
- subtitle timing
- emotionally coherent response

Candidate provider:

- CosyVoice2 or another low-latency TTS provider, depending on benchmark and licensing results

Constraints:

- interruptible by confirmed barge-in
- duckable under speaking_yielding
- must expose playback progress and stop/soft-stop state
- must not own dialogue state
- must not decide safety or memory writes

### 6.3 Micro-Response Channel

Responsibilities:

- very short low-risk responses
- backchannel
- soft laugh
- breath
- nod-like vocal cue
- pause fill

Examples:

- "嗯"
- "嗯哼"
- "我在"
- soft laugh
- breath
- tiny "没关系"
- low-pressure "慢慢说"

Constraints:

- low semantic commitment
- low intimacy by default
- emotion-authority gated
- safety gated
- intrusiveness budget limited
- cooldown limited
- must not interrupt user expression
- must not bypass boundary rules
- must not trigger memory write by itself

### 6.4 Audio Control Layer

Responsibilities:

- playback start / stop
- soft stop
- ducking
- channel priority
- audio mixer
- echo cancellation / AEC
- no-self-trigger policy
- timing metadata for replay

Required future capabilities:

- prevent JOI TTS from triggering user speech detection
- allow main voice to duck when user starts speaking
- allow safe micro-response only when it will not mask user speech
- record enough timing metadata for replay

### 6.5 Presence State Integration

JOI Voice must integrate with:

- Session Behavior State
- Emotional Presentation State
- Safety Boundary
- Permission Guard
- Sync Clock
- Replay / Evidence infrastructure

Micro-response is not a shortcut around the core system. It is a governed expression path.

## 7. User Feedback vs True Interruption

Realtime co-presence requires separating at least four cases:

| User signal | Example | Preferred JOI behavior |
| --- | --- | --- |
| Listener feedback | "嗯", "对", tiny laugh | Keep speaking or gently continue; do not always stop |
| Soft pause | user pauses without yielding the floor | Optional low-risk backchannel; do not seize the turn |
| True interruption | user starts a new semantic turn over JOI | Duck / soft-stop / yield / listen |
| Noise / self-echo | TTS leakage, cough, chair, door | Suppress; do not treat as user intent |

A future classifier should use VAD, ASR partial, energy, timing, semantic content, current JOI playback state, AEC confidence, and context. A single `input.audio.started` event is not enough.

## 8. Event Model Proposal

Future event names to consider:

- `input.user.short_feedback`
- `input.user.laughter`
- `input.user.backchannel_like`
- `input.user.true_interruption`
- `audio.self_echo.detected`
- `audio.aec.active`
- `voice.micro_response.requested`
- `voice.micro_response.started`
- `voice.micro_response.finished`
- `voice.micro_response.suppressed`
- `voice.main.ducked`
- `voice.main.soft_stopped`
- `voice.mix.conflict`
- `presence.co_laughter.allowed`
- `presence.co_laughter.suppressed`

This memo does not modify the current runtime contract. These are design candidates for a future WP.

## 9. Safety and Boundary Rules

Micro-responses must remain safe:

- no high-intimacy expression through Fast Path
- no dependency-reinforcing backchannel
- no laughter in user distress unless clearly appropriate
- no mocking or dismissive laughter
- no seductive escalation by default
- no relationship pressure
- no external action commitment
- no memory write triggered only by micro-response
- no bypassing Emotion Authority or Safety Boundary

Laughter co-response is allowed only when:

- user affect appears positive or playful
- risk level is low
- context is not vulnerability, distress, humiliation, or self-disclosure that requires care
- JOI's laugh is short, soft, and non-dominating
- it does not mask user speech
- it is logged as a governed micro-response

## 10. CosyVoice / TTS Boundary

CosyVoice2 and other TTS candidates are candidates for the main voice channel and perhaps some generated micro-responses, but they should not own turn-taking policy.

Recommended boundary:

- Main TTS provider: synthesizes semantically meaningful response text.
- Micro-response asset layer: may use pre-rendered, synthetic, low-risk assets for "嗯", soft breath, short laugh, and pause-fill cues.
- Policy layer: decides whether a micro-response is allowed.
- Audio control layer: decides whether it can be mixed, ducked, delayed, or suppressed.

The current CosyVoice2 work remains offline benchmark and research-prep. It does not connect to runtime, does not authorize voice clone, and does not approve commercial/runtime use.

## 11. Conflict / Compatibility Analysis

### Existing design compatibility

Compatible with:

- `Docs/01_Project_Goal.md` presence-first goal
- `Docs/02_Tech_Stack.md` event-stream-first architecture and logic/presentation separation
- `Docs/03_State_Machine.md` interruptible / recoverable behavior model
- `Docs/04_Emotion_Authority.md` Emotion Fast Path and affect-governance model
- `Docs/05_Sync_Clock.md` timing anchors, Fast Path, and interruption timing rules
- `Docs/12_Demo_Experience_Script.md` listening, interruption, and silent-presence beats
- `Docs/24_Phase2_P0_Real_Provider_Integration_and_Runtime_Baseline.md` TTS latency, interruption, and backchannel cost baselines

### Current code compatibility

Existing code already has:

- backchannel state
- `backchannel_triggered` / `backchannel_suppressed` events
- `pause_fill_triggered` / `pause_fill_suppressed` events
- `presence_micro_action` event
- `barge_in_detected`, `interrupt_candidate`, and `interrupt_commit` events
- basic backchannel / pause_fill policy
- latency KPI fields and duplex presets

Current gap:

- `DuplexPolicy` denies auxiliary response while playback is active.
- `DuplexStateMachine` only allows TTS output in `speaking` and `backchannel`, not in a separate micro-response lane.
- There is no AEC / audio mixer / no-self-trigger implementation.
- There is no code path for co-laughter while user speech continues.

These gaps do not conflict with current code. They are future design / implementation work.

## 12. DEC Assessment

This docs-only memo does not require DEC.

Future DEC or standalone design memo likely required for:

- runtime contract changes
- WebSocket schema changes
- audio mixer implementation
- microphone / AEC capture
- new runtime endpoints
- Unity integration
- roadshow signal integration
- real user voice recording
- voice clone / speaker adaptation / fine-tune

No DEC required for:

- this design memo landing
- synthetic-only local TTS benchmark
- non-runtime voice eval notes

Frozen docs should not be modified for this WP. If the north-star language later needs to be promoted into frozen docs, that should be handled by a separate Owner decision and the normal frozen-path process.

## 13. Implementation Roadmap

Suggested follow-up WPs:

1. `WP-VOICE-DUPLEX-06B-MICRO-RESPONSE-RUNTIME-GAP-PLAN`
   - audit current runtime and propose minimal code changes
   - no implementation yet

2. `WP-VOICE-DUPLEX-06C-MICRO-RESPONSE-EVENT-CONTRACT-DESIGN`
   - define candidate event/schema changes
   - decide whether DEC is needed

3. `WP-VOICE-DUPLEX-07A-AEC-BARGE-IN-DESIGN`
   - design echo cancellation, self-trigger prevention, and barge-in classification

4. `WP-VOICE-DUPLEX-07B-AUDIO-MIXER-PROTOTYPE`
   - prototype main voice plus micro-response channel mixing

5. `WP-VOICE-DUPLEX-08A-LAUGHTER-BACKCHANNEL-ASSET-PLAN`
   - define safe micro-response asset set
   - no real user voice
   - no clone

6. `WP-VOICE-DUPLEX-08B-TTS-MICRO-RESPONSE-PROVIDER-BOUNDARY`
   - decide which micro-response sounds should be pre-rendered assets versus generated by TTS
   - keep runtime adapter out of scope unless separately authorized

## 14. Acceptance Criteria

This memo is accepted if it:

- documents JOI Voice realtime co-presence north star
- distinguishes main voice channel from micro-response channel
- defines laughter / backchannel safety boundaries
- identifies AEC and audio mixer as future requirements
- confirms compatibility with current docs
- identifies current code gap without modifying runtime
- proposes follow-up WPs
- does not modify frozen docs
- does not modify runtime code
