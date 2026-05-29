# 55_JOI_Voice_Micro_Response_Event_Contract_Design.md

Status: Event Contract Design Memo / Non-frozen
WP: WP-VOICE-DUPLEX-06C-MICRO-RESPONSE-EVENT-CONTRACT-DESIGN
Baseline: 1ebd165
Date: 2026-05-30
Execution side: Win11 / Codex -> HIMO-KL-JOI
Repo: /home/agent/Joi_Prototype

## 1. Purpose

This memo designs candidate event contracts for JOI realtime co-presence voice.

It extends:

- `Docs/53_JOI_Voice_Realtime_CoPresence_Design.md`
- `Docs/54_JOI_Voice_Micro_Response_Runtime_Gap_Plan.md`

This memo does not modify runtime code, WebSocket schema, provider interfaces, endpoint behavior, or implementation.

## 2. Design Principle

Micro-response must be modeled as a governed parallel expression channel, not as an uncontrolled shortcut around the main duplex runtime.

The future event model must distinguish:

- main voice output
- micro-response output
- user short feedback
- true interruption
- co-laughter
- AEC / no-self-trigger state
- audio mixing and ducking
- replay / metrics / evidence logging

The main duplex state machine should continue to own conversation flow. Micro-response should have its own small lifecycle so it can be scheduled, gated, suppressed, cancelled, replayed, and measured without exploding the top-level `DuplexStateName` set.

## 3. Existing Contract Surface

Current runtime already has useful surfaces that can inform the future design.

### 3.1 `EventEnvelope`

`src/types.ts` defines `EventEnvelope` with a closed `EnvelopeEventName` union. Relevant existing names include:

- `backchannel_triggered`
- `backchannel_suppressed`
- `pause_fill_triggered`
- `pause_fill_suppressed`
- `presence_micro_action`
- `barge_in_detected`
- `interrupt_candidate`
- `interrupt_commit`
- `interrupt_cancelled`
- `interrupt_candidate_received`
- `duplex_state_changed`
- `turn_started`
- `turn_finished`
- `tts_first_chunk`
- `tts_finished`

This is a good internal evidence surface, but adding new names is still a `src/types.ts` / protocol-boundary change and should not be done casually.

### 3.2 `ClientMessage`

Current `ClientMessage` supports audio input through `audio_chunk`, plus session, injected text, mode, debug snapshot, heartbeat, and reconnect messages.

It does not yet have first-class client messages for:

- user short feedback
- user laughter
- true interruption classification
- AEC status
- self-echo candidate reports
- user-continuing probability
- client-side audio mix state

That is acceptable for the current prototype. Future client-originating events should be introduced only when the local client or perception layer must report these signals in realtime.

### 3.3 `ServerMessage`

Current `ServerMessage` already supports:

- `tts_chunk`
- `stop_playback`
- `metrics`
- generic `event`
- `state_changed`
- `turn_started`
- `turn_finished`
- `debug_snapshot`
- `error`

This is enough for the current single main voice path, but it does not yet express:

- micro-response channel identity
- micro-response lifecycle
- micro-response stop / cancellation
- main voice ducking
- main voice soft stop
- audio mixer state
- AEC / no-self-trigger status
- co-laughter state

The generic `event` message may be enough for internal observation or debug panels. It is not enough for a client that must play, stop, duck, or mix audio in realtime.

### 3.4 `SpeechPlaybackState`, `LocalFeedback`, and `AvatarControlPacket`

These types are useful but not sufficient for realtime co-presence voice:

- `SpeechPlaybackState` models a single playback lane with `playback_id`, `state`, `elapsed_ms`, `interruptible`, and `stop_reason`. It does not model channel identity, ducking gain, overlapping playback, mix conflict, or AEC state.
- `LocalFeedback` can express local visual / avatar feedback, but it does not carry audio lifecycle, provider, safety decision, or mixer metadata.
- `AvatarControlPacket` can express face, gaze, gesture, and speech visualization, but it is presentation-oriented and does not define audio channel ownership.

### 3.5 Existing policy constraints

`src/orchestrator/duplexPolicy.ts` already governs backchannel and pause-fill with safety, cooldown, and per-turn caps. It also currently suppresses auxiliary output when playback is active or the duplex state is busy. This is safe for the current prototype, but it is a known gap for Doc 53's co-presence target.

## 4. Event Classification

### 4.1 Internal Runtime Events

Candidate internal events:

- `voice.micro_response.requested`
- `voice.micro_response.allowed`
- `voice.micro_response.suppressed`
- `voice.micro_response.started`
- `voice.micro_response.finished`
- `voice.micro_response.cancelled`
- `voice.main.duck_requested`
- `voice.main.ducked`
- `voice.main.restore_requested`
- `voice.main.restored`
- `voice.main.soft_stop_requested`
- `voice.main.soft_stopped`
- `audio.mix.conflict`
- `audio.mix.resolved`
- `audio.self_echo.detected`
- `audio.aec.active`
- `audio.aec.unavailable`
- `presence.co_laughter.requested`
- `presence.co_laughter.allowed`
- `presence.co_laughter.suppressed`

Recommendation: use these first as internal design candidates. They should live in logs / event envelopes only after a dedicated contract decision. They do not need to become WebSocket messages unless a client must act on them in realtime.

### 4.2 Client Input Event Candidates

Candidate future client-originating events:

- `input.user.short_feedback`
- `input.user.laughter`
- `input.user.backchannel_like`
- `input.user.true_interruption`
- `input.audio.self_echo_candidate`
- `input.audio.aec_status`
- `input.user.continuing_probability`

These may eventually be produced by the local client, perception layer, or audio frontend. They should not be added to `ClientMessage` until a future WP proves that the server needs them as realtime protocol inputs.

### 4.3 Server Output Event Candidates

Candidate future server-originating messages:

- `server.voice.micro_response`
- `server.voice.micro_response_stop`
- `server.voice.main_duck`
- `server.voice.main_soft_stop`
- `server.audio_mix_state`
- `server.co_laughter_state`

These affect realtime client behavior and likely require a WebSocket contract decision before implementation.

### 4.4 Replay / Metrics / Evidence Events

Candidate replay-only or metrics-only events:

- `replay.micro_response.timeline`
- `replay.audio_mix_conflict`
- `replay.aec_guard_triggered`
- `replay.co_laughter_decision`
- `metrics.micro_response_latency`
- `metrics.co_laughter_latency`
- `metrics.self_echo_suppressed`
- `metrics.micro_response_suppression_reason`

These should not automatically become realtime client protocol messages. Replay and evidence can be richer than the live protocol.

## 5. Candidate Payload Shapes

The shapes below are design candidates only. They are not runtime types and are not added to `src/types.ts` by this memo.

### 5.1 MicroResponseRequest

```ts
type MicroResponseKind =
  | "backchannel"
  | "pause_fill"
  | "soft_laugh"
  | "breath"
  | "soft_ack"
  | "presence_murmur";

type MicroResponseRequest = {
  schema_version: "0.1";
  session_id: string;
  turn_id?: string;
  request_id: string;
  kind: MicroResponseKind;
  text_hint?: string;
  audio_asset_id?: string;
  trigger_source:
    | "user_short_feedback"
    | "user_pause"
    | "user_laughter"
    | "silent_presence"
    | "emotion_fast_path"
    | "operator_debug";
  semantic_commitment: "none" | "low";
  intimacy_level: "none" | "low";
  urgency: "low" | "normal" | "high";
  interrupt_user_allowed: false;
  requires_emotion_authority: true;
  requires_safety_gate: true;
  reason: string;
};
```

### 5.2 MicroResponseDecision

```ts
type MicroResponseDecision = {
  schema_version: "0.1";
  session_id: string;
  turn_id?: string;
  request_id: string;
  allow: boolean;
  suppress_reason?:
    | "safety"
    | "cooldown"
    | "intrusiveness_budget"
    | "user_still_speaking"
    | "playback_conflict"
    | "risk_context"
    | "emotion_authority_denied"
    | "provider_unavailable"
    | "aec_self_echo_risk"
    | "mixer_unavailable";
  selected_channel?: "pre_rendered_asset" | "micro_tts" | "visual_only";
  max_duration_ms?: number;
  selected_asset_id?: string;
};
```

### 5.3 MicroResponseLifecycle

```ts
type MicroResponseLifecycle = {
  schema_version: "0.1";
  session_id: string;
  turn_id?: string;
  request_id: string;
  state:
    | "requested"
    | "allowed"
    | "started"
    | "finished"
    | "suppressed"
    | "cancelled";
  kind: MicroResponseKind;
  timestamp_ms: number;
  clock_ms: number;
  output_ref?: string;
  duration_ms?: number;
  suppress_reason?: string;
};
```

### 5.4 UserFeedbackEvent

```ts
type UserFeedbackKind =
  | "short_ack"
  | "laughter"
  | "breath"
  | "continuation"
  | "true_interruption"
  | "noise_candidate";

type UserFeedbackEvent = {
  schema_version: "0.1";
  session_id: string;
  turn_id?: string;
  kind: UserFeedbackKind;
  confidence: number;
  speech_energy?: number;
  duration_ms?: number;
  asr_partial?: string;
  should_interrupt_main_voice: boolean;
  should_trigger_micro_response: boolean;
  source: "client" | "runtime" | "perception_layer";
};
```

### 5.5 AudioControlEvent

```ts
type AudioControlEvent = {
  schema_version: "0.1";
  session_id: string;
  turn_id?: string;
  action:
    | "duck_main_voice"
    | "restore_main_voice"
    | "soft_stop_main_voice"
    | "start_micro_response"
    | "stop_micro_response"
    | "suppress_micro_response";
  reason: string;
  fade_ms?: number;
  target_gain?: number;
  channel_id?: "main_voice" | "micro_response";
};
```

### 5.6 AecStateCandidate

```ts
type AecStateCandidate = {
  schema_version: "0.1";
  session_id: string;
  active: boolean;
  available: boolean;
  self_echo_risk: "low" | "medium" | "high";
  suppression_active: boolean;
  source: "client" | "runtime" | "unknown";
};
```

### 5.7 AudioMixStateCandidate

```ts
type AudioMixStateCandidate = {
  schema_version: "0.1";
  session_id: string;
  main_voice_state: "idle" | "playing" | "ducked" | "soft_stopping";
  micro_response_state: "idle" | "queued" | "playing" | "suppressed";
  conflict?: "none" | "masking_user_speech" | "main_voice_overlap" | "aec_risk";
  main_gain?: number;
  micro_gain?: number;
};
```

### 5.8 CoLaughterDecision

```ts
type CoLaughterDecision = {
  schema_version: "0.1";
  session_id: string;
  turn_id?: string;
  request_id: string;
  allow: boolean;
  user_laughter_confidence: number;
  context_risk: "low" | "medium" | "high";
  suppress_reason?:
    | "distress_context"
    | "mocking_risk"
    | "intrusiveness_budget"
    | "user_still_speaking"
    | "emotion_authority_denied"
    | "safety";
};
```

## 6. Contract Layering Decision

### Layer A - Internal EventEnvelope

Use first for:

- micro-response request / decision / lifecycle
- co-laughter decision
- AEC state
- audio mix conflict
- suppression reasons
- latency and safety decision evidence

This layer should remain internal until a future WP decides which events must be part of a public runtime contract.

### Layer B - ServerMessage / WebSocket Candidate

Promote only when the client must act in realtime:

- play a micro-response asset
- stop a micro-response
- duck main voice
- soft-stop main voice
- update visible audio mixer state
- display co-laughter state

This likely requires a dedicated contract decision and may require DEC because it changes `ServerMessage` / WebSocket behavior.

### Layer C - Replay / Metrics / Evidence

Use for:

- micro-response latency
- co-laughter latency
- suppression reason
- mix conflicts
- self-echo suppression
- AEC availability
- safety gate outcomes

This layer can be richer than the realtime protocol. It should not force client-facing schema growth.

### Layer D - Provider Boundary

Leave provider shape to `WP-VOICE-DUPLEX-06D-MICRO-RESPONSE-PROVIDER-INTERFACE-DESIGN`.

This memo assumes a future provider split may be needed, but does not define or implement it.

## 7. State Modeling Decision

Micro-response should not replace the main duplex state machine.

Recommended approach:

- keep `DuplexStateName` for main conversational behavior
- model micro-response as a parallel channel lifecycle
- keep `backchannel` as a short-lived behavior / output mode if needed
- avoid top-level state explosion such as `speaking_with_laughter` or `listening_with_micro_response`

Future candidate:

```ts
type MicroResponseChannelState =
  | "idle"
  | "requested"
  | "gated"
  | "playing"
  | "suppressed"
  | "cancelled"
  | "finished";
```

The channel lifecycle can be observed through events without forcing a state-machine rewrite.

## 8. Safety Contract Rules

Every micro-response request must carry enough metadata for safety review:

- semantic commitment
- intimacy level
- trigger source
- risk context
- whether the user is still speaking
- whether main voice is active
- whether Emotion Authority allowed it
- whether Safety Boundary allowed it
- suppression reason when denied

Hard rules:

- no high-intimacy micro-response through Fast Path
- no laughter during user distress unless explicitly safe
- no mocking laughter
- no dependency-reinforcing backchannel
- no hidden memory write from micro-response alone
- no micro-response bypassing safety / permission / emotion authority
- no micro-response that masks user speech
- no real voice, voice clone, speaker adaptation, or fine-tune in this contract memo

## 9. Audit Answers

1. `EventEnvelope` can already express existing backchannel, pause-fill, presence micro-action, barge-in, interrupt, and duplex-state events, but the event-name union is closed. New micro-response / mixer / AEC names would require a future code and contract decision.
2. `ClientMessage` does not need immediate change for this docs-only WP. Future realtime clients may need typed messages for user short feedback, laughter, true interruption, AEC status, and self-echo candidates.
3. `ServerMessage` does not yet have first-class micro-response lifecycle, main-voice ducking, soft stop, or mix-conflict messages. Generic `event` is acceptable for debug or evidence, not for guaranteed client audio behavior.
4. Internal-first events should include micro-response request / decision / lifecycle, co-laughter decision, suppression reasons, AEC state, and audio mix conflict.
5. WebSocket candidates should be limited to events requiring immediate client action: play / stop micro-response, duck / restore / soft-stop main voice, and mixer state.
6. Replay-only events should include timeline, latency, suppression reason, self-echo suppression, and co-laughter decision evidence.
7. DEC is likely required for `src/types.ts`, `ClientMessage`, `ServerMessage`, WebSocket schema, audio mixer runtime, AEC / microphone capture, Unity integration, roadshow integration, real voice storage, voice clone, speaker adaptation, or fine-tune.
8. Docs-only design candidates, internal event names, replay metric names, and synthetic-only asset planning do not require DEC by themselves.
9. `LocalFeedback`, `AvatarControlPacket`, and `SpeechPlaybackState` are useful but not enough for audio channel lifecycle, mixer, ducking, and AEC state.
10. Future candidate types may include `MicroResponseChannelState`, `AudioMixStateCandidate`, and `AecStateCandidate`, but this memo does not add them to runtime code.
11. Micro-response should be a parallel channel lifecycle, not a replacement duplex state.
12. Micro-response must carry safety metadata and must pass Emotion Authority / Safety Boundary / intrusiveness budget before playback.
13. Provider-interface decisions are intentionally left to `WP-VOICE-DUPLEX-06D-MICRO-RESPONSE-PROVIDER-INTERFACE-DESIGN`.

## 10. DEC Assessment

This memo does not require DEC because it is docs-only and does not change runtime code, WebSocket schema, provider interfaces, endpoint behavior, or stored real-user media.

Likely DEC required for:

- adding new `ClientMessage` or `ServerMessage` types
- changing WebSocket contract / schema
- adding runtime audio mixer behavior
- adding AEC / microphone capture changes
- changing provider interfaces in `src/**`
- Unity realtime audio integration
- roadshow integration
- real user voice capture or stored media evidence
- voice clone / speaker adaptation / fine-tune

Likely no DEC required for:

- docs-only contract memo
- internal event-name candidates
- replay-only metric definitions
- synthetic-only micro-response asset planning
- non-runtime OPC evaluation logs

## 11. Recommended Follow-up WPs

1. `WP-VOICE-DUPLEX-06D-MICRO-RESPONSE-PROVIDER-INTERFACE-DESIGN`
   - define main voice vs micro-response provider split
   - no implementation

2. `WP-VOICE-DUPLEX-06E-MICRO-RESPONSE-CONTRACT-DECISION`
   - decide which events remain internal vs WebSocket
   - decide whether DEC is needed before code changes

3. `WP-VOICE-DUPLEX-07A-AEC-NO-SELF-TRIGGER-DESIGN`
   - design AEC, self-echo prevention, and mic/speaker isolation

4. `WP-VOICE-DUPLEX-07B-AUDIO-MIXER-RUNTIME-PROTOTYPE`
   - implementation only after contract decision / DEC if required

5. `WP-VOICE-DUPLEX-08A-SYNTHETIC-MICRO-RESPONSE-ASSET-PLAN`
   - synthetic-only assets
   - no real voice
   - no clone

## 12. Acceptance Criteria

This WP is accepted if:

- It lands a non-frozen event contract design memo.
- It separates internal events, WebSocket candidates, and replay / metrics events.
- It proposes candidate payload shapes without implementing them.
- It explains why micro-response should be a parallel channel lifecycle.
- It identifies DEC boundaries.
- It does not modify runtime code.
- It does not modify frozen docs.
- It does not modify `Docs/DOC_MANIFEST.json` or `DECISION_LOG.md`.
- It does not touch Walla WEM, Google Drive mirror, OPC, runtime, roadshow signal, model download, inference, or audio generation.