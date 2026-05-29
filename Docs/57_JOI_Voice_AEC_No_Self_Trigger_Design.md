# 57_JOI_Voice_AEC_No_Self_Trigger_Design.md

Status: AEC / No-self-trigger Design Memo / Non-frozen
WP: WP-VOICE-DUPLEX-07A-AEC-NO-SELF-TRIGGER-DESIGN
Baseline: 0e389e7
Date: 2026-05-30
Execution side: Win11 / Codex -> HIMO-KL-JOI
Repo: /home/agent/Joi_Prototype

## 1. Purpose

This memo defines the future AEC and no-self-trigger requirements for JOI realtime co-presence voice.

JOI must be able to listen while speaking, but she must not mistake her own voice for the user's voice.

This memo is docs-only and does not implement AEC, microphone capture, audio routing, WebSocket schema, or runtime behavior.

## 2. Core Problem

Realtime co-presence voice requires simultaneous input and output:

- microphone remains active while JOI speaks
- user may interrupt while JOI speaks
- user may laugh or short-ack while JOI speaks
- JOI may soft-stop, duck, or continue
- JOI may produce a small micro-response while still listening

Without AEC / no-self-trigger protection:

- JOI may hear her own TTS output
- VAD may falsely trigger
- ASR may transcribe JOI's own speech as user speech
- interruption logic may flap
- backchannel may trigger recursively
- co-laughter may become unstable
- replay evidence may confuse JOI output with user input

## 3. Current Runtime Findings

Current source review confirms:

- `ClientMessage.audio_chunk` is the current audio input path.
- `ServerMessage.tts_chunk` and `ServerMessage.stop_playback` are the current output control path.
- `SpeechPlaybackState` tracks one playback lane but has no AEC or echo-risk fields.
- `TurnController.ingestAudio(...)` treats speech onset during `speaking` or `backchannel` as barge-in.
- `DuplexPolicy` suppresses auxiliary output while playback is active.
- There is no runtime AEC state, self-echo event, playback reference stream, mixer conflict event, or no-self-trigger rule.

This is acceptable for the current prototype, but it is not enough for the Doc 53 target.

## 4. Required Concepts

### 4.1 AEC

Acoustic Echo Cancellation reduces speaker-output leakage in microphone input.

AEC may live in the client, operating system, WebRTC layer, native shell, Unity layer, or a future local audio frontend. The HIMO runtime should not assume it is always available.

### 4.2 No-self-trigger Rule

Even if AEC is not perfect, JOI runtime must avoid treating its own output as user input.

The rule is:

> JOI output must never directly create a user-input event, interruption commit, co-laughter trigger, or follow-up micro-response.

### 4.3 Self-echo Risk

A runtime signal representing whether current input is likely contaminated by JOI output.

Candidate levels:

- `low`
- `medium`
- `high`

## 5. Signal Sources

Future no-self-trigger logic may use:

- playback state
- main voice output timestamp
- micro-response output timestamp
- speaker output energy
- microphone input energy
- known TTS text
- ASR partial similarity to current JOI speech
- channel timing correlation
- client-side AEC status
- audio device loopback hints
- mixer state
- gain / ducking state

No single signal should be trusted alone. AEC availability is helpful but not sufficient.

## 6. Candidate Events

Internal events:

- `audio.aec.active`
- `audio.aec.unavailable`
- `audio.self_echo.detected`
- `audio.self_echo.suppressed`
- `audio.self_echo.risk_changed`
- `input.audio.echo_contaminated`
- `input.audio.echo_cleared`

Input classification events:

- `input.user.short_feedback`
- `input.user.true_interruption`
- `input.user.noise_candidate`
- `input.user.echo_candidate`

Playback correlation events:

- `voice.main.output_active`
- `voice.micro_response.output_active`
- `audio.output.energy_changed`
- `audio.mix.conflict`

These events are design candidates only. This memo does not add them to `src/types.ts`.

## 7. Candidate State Shape

```ts
type AecRuntimeState = {
  schema_version: "0.1";
  session_id: string;
  active: boolean;
  available: boolean;
  self_echo_risk: "low" | "medium" | "high";
  suppression_active: boolean;
  last_output_channel?: "main_voice" | "micro_response";
  last_output_started_at_ms?: number;
  last_output_ended_at_ms?: number;
  source: "client" | "runtime" | "unknown";
};
```

This shape is a design candidate only.

## 8. No-self-trigger Decision Flow

Recommended future flow:

1. User audio starts.
2. Runtime checks whether JOI output is currently active or recently active.
3. If output is active, classify input as one of:
   - possible self-echo
   - possible user interruption
   - possible short feedback
   - possible noise
4. Do not commit interruption from `input.audio.started` alone.
5. Require additional confirmation:
   - meaningful ASR partial
   - confidence threshold
   - energy pattern not matching output
   - user proximity / focus if available
   - AEC low-risk state
   - timing not strongly correlated with JOI output
6. If self-echo is likely, suppress interruption and log event.
7. If true interruption is likely, enter `speaking_yielding` and then `interrupted`.

## 9. Interaction with Existing State Machine

The design is compatible with existing states:

- `speaking`
- `speaking_yielding`
- `interrupted`
- `recovering`
- `listening`
- `silent_presence`
- `backchannel`

No-self-trigger should not add many top-level states. It should act as a guard and classifier before interruption qualification.

The current `speaking -> speaking_yielding -> interrupted` path remains the right skeleton. The missing piece is better qualification before commit.

## 10. Interaction with Micro-response

Micro-response must not create recursive triggers.

Rules:

- micro-response output should be tagged as JOI output
- mic input shortly after micro-response must be echo-checked
- soft laugh must not trigger user laughter event
- breath / murmur assets must not trigger VAD as user speech
- micro-response cannot trigger another micro-response directly
- co-laughter must not be inferred from JOI's own laugh
- pause-fill must not create a fake user continuation

## 11. Echo Risk Policy

Suggested first policy:

| Condition | Echo risk | Runtime behavior |
| --- | --- | --- |
| no output active, no recent output | low | normal input path |
| main voice playing | medium/high | require confirmation before interruption |
| micro-response just played | medium | suppress recursive micro-response |
| AEC unavailable and output active | high | avoid co-laughter and soft backchannel overlay |
| ASR partial matches JOI output | high | suppress as self-echo candidate |
| user speech energy clearly independent | lower | allow interruption candidate |

This table should become testable in a future harness, but not in this WP.

## 12. Metrics

Recommended metrics:

- `self_echo_candidate_count`
- `self_echo_suppressed_count`
- `false_barge_in_count`
- `confirmed_barge_in_count`
- `aec_unavailable_count`
- `echo_risk_high_ms`
- `interruption_commit_after_output_ms`
- `short_feedback_classification_latency_ms`
- `micro_response_self_trigger_suppressed_count`

Metrics should not store raw audio.

## 13. Data Governance

AEC / no-self-trigger evidence must obey:

- no raw audio storage by default
- no real user voice stored in Git
- no audio binary in repo
- no model training dataset construction
- no vendor upload without Owner authorization
- no camera / mic capture expansion without DEC and explicit Owner kickoff

Timing, counters, and suppression reasons can be stored as low-dimensional metadata if future governance allows it.

## 14. DEC Assessment

Docs-only AEC design does not require DEC.

Likely DEC required for:

- microphone capture changes
- client-side AEC integration
- WebSocket schema changes for AEC state
- storing raw audio evidence
- roadshow integration
- Unity audio pipeline changes
- runtime implementation in `src/**`

No DEC likely required for:

- internal design memo
- synthetic test planning
- metric definitions without raw audio storage
- local non-runtime evaluation notes

## 15. Follow-up WPs

- `WP-VOICE-DUPLEX-07A1-AEC-CONTRACT-DECISION`
- `WP-VOICE-DUPLEX-07B-AUDIO-MIXER-RUNTIME-PROTOTYPE`
- `WP-VOICE-DUPLEX-07C-NO-SELF-TRIGGER-TEST-HARNESS`

## 16. Acceptance Criteria

This memo is accepted if it:

- explains the AEC / no-self-trigger problem
- identifies current runtime gaps
- defines candidate events and state shape
- keeps AEC as guard/classifier logic, not a new top-level conversation state
- prevents recursive micro-response triggers
- avoids raw audio and real voice storage
- identifies DEC triggers
- does not modify runtime code or frozen docs