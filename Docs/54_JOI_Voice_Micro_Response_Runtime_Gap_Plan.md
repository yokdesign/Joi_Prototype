# 54_JOI_Voice_Micro_Response_Runtime_Gap_Plan.md

Status: Design Gap Plan / Non-frozen
WP: WP-VOICE-DUPLEX-06B-MICRO-RESPONSE-RUNTIME-GAP-PLAN
Baseline: eedcea5
Date: 2026-05-30
Execution side: Win11 / Codex -> HIMO-KL-JOI
Repo: /home/agent/Joi_Prototype

## 1. Purpose

This memo audits the current Joi runtime against `Docs/53_JOI_Voice_Realtime_CoPresence_Design.md`.

Doc 53 defines JOI Voice as a realtime co-presence voice system: JOI should keep listening while speaking, produce low-risk backchannels, distinguish short user feedback from true interruption, support safe co-laughter, and remain present through breath, pause, gaze, and micro-response.

This WP does not implement runtime changes. It maps current runtime support and gaps so later implementation WPs can decide which contract, provider, mixer, and AEC changes are needed.

## 2. Existing Runtime Support

The current runtime already contains a meaningful duplex skeleton.

`src/types.ts` includes:

- `backchannel_triggered` and `backchannel_suppressed` events.
- `pause_fill_triggered` and `pause_fill_suppressed` events.
- `presence_micro_action` and `presence_proactive_care` events.
- `barge_in_detected`, `interrupt_candidate`, `interrupt_commit`, and `interrupt_cancelled` event names.
- `DuplexStateName` values including `speaking_yielding`, `backchannel`, `interrupted`, `recovering`, and `silent_presence`.
- `ResponsePayload.is_backchannel_candidate`.
- `TurnMetrics` fields for TTS first chunk, interrupt detected/handled, backchannel timing, pause-fill timing, and long/short pause timing.
- `ClientMessage.audio_chunk` input.
- `ServerMessage.tts_chunk`, `ServerMessage.stop_playback`, `ServerMessage.metrics`, and event envelope output.

`src/config/phase1.ts` includes:

- `backchannelEnabled`.
- `pauseFillEnabled`.
- `allowOverlapSurvival`.
- `bargeInP95TargetMs`.
- `backchannelP95TargetMs`.
- `maxBackchannelsPerTurn`.
- `maxPauseFillsPerTurn`.
- cooldown and mutual-exclusion settings for auxiliary output.

`src/orchestrator/duplexPolicy.ts` includes:

- explicit policy decisions for `backchannel` and `pause_fill`.
- safety gating through `resolveSafetyBehavior`.
- pause-fill suppression when the user is likely continuing.
- cooldowns, per-turn caps, and auxiliary mutual exclusion.
- suppression reasons such as `playback_active`, `duplex_busy`, `preset_disabled`, `safety_policy`, `user_likely_continuing`, `turn_cap_reached`, `cooldown_active`, and `auxiliary_mutex`.

`src/duplex/stateMachine.ts` and `src/duplex/transitions.ts` include:

- legal transitions through `listening`, `thinking`, `speaking`, `speaking_yielding`, `backchannel`, `yield`, `fallback`, `interrupted`, `recovering`, and `silent_presence`.
- `allow_tts_output` for `speaking` and `backchannel`.
- `allow_full_response` for `speaking` and `recovering`.

`src/orchestrator/duplexOrchestrator.ts` includes:

- single main TTS streaming path through `responsePipeline.streamSpeak(...)` that sends `tts_chunk` messages.
- two-phase interruption handling: candidate -> `speaking_yielding`, commit -> `interrupted`, `stop_playback`, context capture, and return to `listening`.
- `tryBackchannel(...)` emitting a short `tts_chunk` with text `嗯。`.
- `tryPauseFill(...)` emitting a short `tts_chunk` with text `我在听。`.
- playback-state updates for main voice, backchannel, pause fill, and interruption.

`src/metrics/metricsCollector.ts` and `src/logging/logTypes.ts` include:

- `interruptDelayMs`.
- `backchannelDelayMs`.
- `pauseFillDelayMs`.
- counts for triggered/suppressed backchannel and pause-fill events.

`src/orchestrator/silentPresenceController.ts` includes:

- silent-presence micro-actions such as `subtle_gaze_shift`, `breathing_rhythm_change`, and `soft_posture_adjust`.
- `presence_micro_action` and `presence_proactive_care` emission.

## 3. Main Gap: Micro-response Is Not Yet A Separate Audio Channel

Current runtime treats backchannel and pause fill as short TTS-like outputs inside the main duplex path. It does not yet model Doc 53's Micro-response Channel as a separate audio lane.

Doc 53 requires a governed channel for:

- soft `嗯`.
- `嗯哼`.
- tiny acknowledgements.
- breath-like cues.
- soft laugh.
- pause fill.
- low-risk presence sounds.

Current runtime does not yet appear to support:

- a separate micro-response audio playback path.
- independent micro-response asset/provider selection.
- concurrent or near-concurrent main voice plus micro-response scheduling.
- channel priority between main TTS and micro-response.
- mixer-level ducking policy for micro-response.
- micro-response cancellation semantics.
- a micro-response lifecycle distinct from the main turn lifecycle.

The current `backchannel` state is useful, but it is a behavior/output mode rather than a true parallel channel.

## 4. Playback Conflict Gap

`src/orchestrator/duplexPolicy.ts` intentionally denies auxiliary output when playback is already active:

```ts
if (session.speechPlaybackState.state === "playing" || session.speechPlaybackState.state === "starting") {
  return deny("playback_active");
}
if (session.duplexState.state === "speaking" || session.duplexState.state === "backchannel") {
  return deny("duplex_busy");
}
```

This is safe and appropriate for the current prototype because it prevents chaotic overlap and repeated auxiliary output.

It is also a known gap for Doc 53's target:

- JOI cannot co-laugh while the main voice is fading, ducked, or ending.
- JOI cannot emit a soft micro-response during user speech as a separate lane.
- JOI cannot schedule non-disruptive backchannel independently from full response playback.
- JOI cannot mix a very short vocal cue under, before, or after main TTS with explicit priority rules.

Conclusion: current behavior is conservative by design. It should not be rolled back, but future realtime co-presence work must replace this single-lane suppression with a governed multi-channel scheduler.

## 5. Missing Audio Mixer / AEC Layer

Doc 53 requires an Audio Control Layer with:

- audio mixer.
- channel priority.
- main voice ducking.
- soft stop.
- micro-response overlay.
- echo cancellation / AEC.
- no-self-trigger rule.

Current runtime has:

- inbound `audio_chunk`.
- outbound `tts_chunk`.
- outbound `stop_playback`.
- `SpeechPlaybackState`.
- interruption candidate and commit events.
- playback state updates.

Current runtime does not yet define:

- AEC state.
- self-echo detection.
- mixer conflict event.
- audio channel identity.
- microphone input versus speaker output isolation.
- playback reference stream.
- no-self-trigger guard.
- co-laughter overlay rules.

The search surface confirms that AEC, `audio.self_echo`, `voice.micro_response`, co-laughter, mixer, and micro-response lifecycle names currently exist in Doc 53 only, not as runtime code.

## 6. Event Contract Gap

Doc 53 proposes future event names such as:

- `input.user.short_feedback`.
- `input.user.laughter`.
- `input.user.backchannel_like`.
- `input.user.true_interruption`.
- `audio.self_echo.detected`.
- `audio.aec.active`.
- `voice.micro_response.requested`.
- `voice.micro_response.started`.
- `voice.micro_response.finished`.
- `voice.micro_response.suppressed`.
- `voice.main.ducked`.
- `voice.main.soft_stopped`.
- `voice.mix.conflict`.
- `presence.co_laughter.allowed`.
- `presence.co_laughter.suppressed`.

Current `ServerMessage` can send generic `event` envelopes and text-only `tts_chunk` messages, but it cannot express a separate audio channel identity, micro-response lifecycle, mixer priority, AEC state, or co-laughter decision as first-class contract fields.

This memo does not add these events. Future contract changes should be handled in a dedicated design WP and may require DEC if `src/types.ts`, WebSocket schema, provider interface, or runtime protocol changes.

## 7. Provider Interface Gap

`src/providers/interfaces.ts` currently exposes one `StreamingTTSProvider`:

```ts
streamSpeak(sessionId, turnId, text, onChunk?)
stop(sessionId, turnId)
```

That interface is intentionally simple and matches the current text-chunk compatibility layer. It does not distinguish:

- main voice TTS.
- micro-response TTS.
- pre-rendered micro-response assets.
- low-latency non-semantic vocal cues.
- laughter/breath asset playback.
- playback metadata needed for mixer decisions.
- cancellation, soft-stop, or ducking metadata.
- channel identity or channel priority.

Future provider design may need either separate interfaces or a discriminated request model, for example:

```ts
MainVoiceProvider
MicroResponseProvider
AudioMixerAdapter
```

or an equivalent design that keeps policy decisions outside provider code.

This memo does not implement provider changes.

## 8. State Machine Gap

Current code and docs are broadly compatible.

Current code already has `backchannel` as a duplex state. Frozen docs describe full-duplex, interruption, yielding, recovery, and silent presence, but they do not fully define Doc 53's separate Micro-response Channel.

Recommendation:

- Do not add many new top-level duplex states immediately.
- Keep `backchannel` as a short-lived behavior/output mode for now.
- Model Micro-response Channel as a governed parallel output channel with its own lifecycle.
- Keep the main Session Behavior State Machine focused on listening, thinking, speaking, yielding, interrupted, recovering, and silent presence.

Potential principle:

`backchannel` can remain a short-lived state, while the future Micro-response Channel becomes a governed output lane that can be requested, allowed, started, finished, suppressed, or cancelled without taking over the entire session behavior state.

## 9. User Feedback vs True Interruption Gap

`src/orchestrator/turnController.ts` currently treats speech onset during `speaking` or `backchannel` as a barge-in action. This gives the prototype a clear interruption path, but it does not yet distinguish all Doc 53 cases:

- listener feedback such as `嗯`, `对`, or a tiny laugh.
- soft pause where the user has not yielded the floor.
- true semantic interruption.
- noise, cough, door slam, or self-echo.

`Docs/03_State_Machine.md` already states that `input.audio.started` is not sufficient for `interrupted`, and the runtime already has two-phase interruption. The missing layer is a classifier that combines VAD, ASR partials, timing, current playback, AEC confidence, semantic content, and context before choosing between short feedback, laughter, interruption candidate, or suppression.

## 10. Safety / Boundary Gap

Micro-response must not bypass:

- Emotion Authority.
- Safety Boundary.
- Permission Guard.
- intrusiveness budget.
- relationship-boundary rules.
- memory-write governance.

Future implementation must prevent:

- seductive or high-intimacy Fast Path output.
- laughter during user distress.
- mocking or dismissive laughter.
- dependency-reinforcing backchannels.
- micro-response causing hidden memory writes.
- micro-response being used as manipulation or retention pressure.

Current `duplexPolicy.ts` and `safetyGuard.ts` already give useful gating concepts. Future work should extend that governance rather than letting an audio asset path bypass it.

## 11. Compatibility Assessment

### Compatible

Doc 53 is compatible with:

- `Docs/01_Project_Goal.md` presence-first and interruptible companionship goals.
- `Docs/02_Tech_Stack.md` event-stream-first architecture and logic/presentation separation.
- `Docs/03_State_Machine.md` full-duplex, interruption debounce, yielding, recovery, and silent presence design.
- `Docs/04_Emotion_Authority.md` Fast Path and affect-governance model.
- `Docs/05_Sync_Clock.md` timing anchors and interruption / replay requirements.
- `Docs/12_Demo_Experience_Script.md` listening, interruption, silent-presence, and Fast Path beats.
- `Docs/24_Phase2_P0_Real_Provider_Integration_and_Runtime_Baseline.md` latency, TTS, ASR, backchannel, pause-fill, and cost baseline needs.
- current code skeleton for state, events, playback, auxiliary policy, and metrics.

### Known Gaps

- no separate micro-response audio channel.
- no audio mixer.
- no AEC.
- no self-echo guard.
- no co-laughter runtime policy.
- current auxiliary output is suppressed during playback.
- no provider split for main voice versus micro-response.
- no WebSocket schema for micro-response lifecycle.
- no runtime metrics specific to co-laughter, mixer conflict, or micro-response overlay.
- no classifier for short feedback versus true interruption.

### Current Code Conflict

No hard conflict requires rollback.

The runtime is conservative by design. It blocks overlapping auxiliary output, which is safe for the current prototype but insufficient for Doc 53's realtime co-presence target.

## 12. DEC Assessment

This docs-only gap plan does not require DEC.

Likely DEC or standalone design approval is required for:

- WebSocket contract / schema changes.
- runtime state contract changes.
- `src/types.ts` event or message changes.
- provider interface changes that affect runtime behavior.
- audio mixer implementation.
- AEC / microphone capture changes.
- Unity audio integration.
- roadshow integration.
- persistent media evidence involving real voice.
- voice clone / speaker adaptation / fine-tune.

Likely no DEC is required for:

- docs-only design memo / audit memo.
- local synthetic TTS eval.
- pre-rendered synthetic micro-response asset planning.
- non-runtime OPC evaluation logs.

Frozen docs should remain unchanged unless Owner explicitly starts a frozen-doc promotion path with the normal governance process.

## 13. Recommended Follow-up WPs

1. `WP-VOICE-DUPLEX-06C-MICRO-RESPONSE-EVENT-CONTRACT-DESIGN`
   - design candidate event/schema additions.
   - decide whether DEC is required before touching `src/types.ts` or WebSocket schemas.
   - no runtime implementation.

2. `WP-VOICE-DUPLEX-06D-MICRO-RESPONSE-PROVIDER-INTERFACE-DESIGN`
   - define main voice versus micro-response provider split.
   - decide whether pre-rendered assets, generated micro TTS, or both are allowed.
   - no implementation.

3. `WP-VOICE-DUPLEX-07A-AEC-NO-SELF-TRIGGER-DESIGN`
   - define AEC, self-echo detection, mic/speaker isolation, and no-self-trigger rule.
   - no implementation.

4. `WP-VOICE-DUPLEX-07B-AUDIO-MIXER-RUNTIME-PROTOTYPE`
   - implement only after contract/design approval if runtime contract changes.
   - define channel priority, ducking, soft stop, and conflict telemetry.

5. `WP-VOICE-DUPLEX-08A-SYNTHETIC-MICRO-RESPONSE-ASSET-PLAN`
   - synthetic-only asset plan.
   - no real voice.
   - no clone.
   - no runtime integration until separately authorized.

## 14. Acceptance Criteria

This WP is accepted if:

- It lands a non-frozen docs-only runtime gap plan.
- It identifies current support in code.
- It identifies current runtime gaps against Doc 53.
- It confirms that current suppression of auxiliary output is safe for now but insufficient for realtime co-presence.
- It does not modify runtime code.
- It does not modify frozen docs.
- It does not modify `Docs/DOC_MANIFEST.json` or `DECISION_LOG.md`.
- It gives clear follow-up WPs.
