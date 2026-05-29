# 56_JOI_Voice_Micro_Response_Provider_Interface_Design.md

Status: Provider Interface Design Memo / Non-frozen
WP: WP-VOICE-DUPLEX-06D-MICRO-RESPONSE-PROVIDER-INTERFACE-DESIGN
Baseline: 0e389e7
Date: 2026-05-30
Execution side: Win11 / Codex -> HIMO-KL-JOI
Repo: /home/agent/Joi_Prototype

## 1. Purpose

This memo designs the future provider-interface split required by JOI realtime co-presence voice.

It extends:

- `Docs/53_JOI_Voice_Realtime_CoPresence_Design.md`
- `Docs/54_JOI_Voice_Micro_Response_Runtime_Gap_Plan.md`
- `Docs/55_JOI_Voice_Micro_Response_Event_Contract_Design.md`

This memo does not modify `src/**`, provider interfaces, WebSocket schema, endpoint behavior, or runtime behavior.

## 2. Design Problem

The current runtime has one generic `StreamingTTSProvider` concept:

```ts
streamSpeak(sessionId, turnId, text, onChunk?)
stop(sessionId, turnId)
```

That interface is enough for the current text-chunk compatible prototype. It is not enough for Doc 53's realtime co-presence target because that target needs at least two voice output channels:

1. Main Voice Channel
   - full sentence / phrase
   - streaming TTS
   - lip-sync alignment
   - subtitle alignment
   - interruptible playback
   - progress metadata

2. Micro-response Channel
   - short low-risk utterances
   - soft `嗯`
   - `嗯哼`
   - soft laugh
   - breath-like cues
   - pause fill
   - non-semantic presence sounds
   - very low latency
   - safety-gated and intrusiveness-limited

The provider layer must not treat these as the same thing forever.

## 3. Current Runtime Findings

Current source review confirms:

- `src/providers/interfaces.ts` exposes `StreamingASRProvider`, `StreamingLLMProvider`, and one `StreamingTTSProvider`.
- `src/orchestrator/responsePipeline.ts` owns a single `streamSpeak(...)` path.
- `src/orchestrator/duplexOrchestrator.ts` sends main voice through `responsePipeline.streamSpeak(...)` and emits `ServerMessage.tts_chunk`.
- Backchannel and pause fill are currently direct short `tts_chunk` messages: `嗯。` and `我在听。`.
- `src/orchestrator/duplexPolicy.ts` suppresses auxiliary output when playback is active or duplex state is busy.
- `src/types.ts` has `SpeechPlaybackState`, but it does not carry audio channel identity, ducking gain, mixer state, or micro-response lifecycle.

This means the current implementation is single-lane. That is safe for today, but insufficient for micro-response overlay, co-laughter, or asset-first micro cues.

## 4. Recommended Interface Split

Future candidate interfaces:

```ts
type MainVoiceProvider = {
  synthesizeMain(request: MainVoiceRequest): AsyncIterable<MainVoiceChunk>;
  cancelMain(playbackId: string, reason: string): Promise<void>;
};

type MicroResponseProvider = {
  synthesizeMicro(request: MicroResponseRequest): Promise<MicroResponseOutput>;
  listAvailableAssets?(): Promise<MicroResponseAsset[]>;
};

type AudioMixerAdapter = {
  playMain(chunk: MainVoiceChunk): Promise<void>;
  playMicro(output: MicroResponseOutput): Promise<void>;
  duckMain(request: DuckMainVoiceRequest): Promise<void>;
  restoreMain(request: RestoreMainVoiceRequest): Promise<void>;
  softStopMain(request: SoftStopRequest): Promise<void>;
  stopMicro(request: StopMicroRequest): Promise<void>;
};
```

This memo does not implement these types.

## 5. MainVoiceProvider Responsibilities

Main voice provider should handle:

- long or medium utterances
- TTS chunk streaming
- playback progress metadata
- sentence segment metadata
- lip-sync timing hints
- subtitle alignment
- interruptibility
- soft-stop compatibility
- voice style and prosody hints

It should not decide:

- whether to interrupt the user
- whether co-laughter is allowed
- whether a micro-response is safe
- whether to write memory
- relationship boundary decisions
- audio mixer priority
- AEC / self-echo classification

Main voice is expressive, but it is not the policy authority.

## 6. MicroResponseProvider Responsibilities

Micro-response provider should handle:

- short acknowledgements
- soft laugh
- breath / murmur assets
- low semantic commitment sounds
- fast output path
- pre-rendered synthetic assets
- optional micro TTS in a later phase

It should always require upstream gating:

- Emotion Authority
- Safety Boundary
- Permission Guard
- intrusiveness budget
- cooldown
- user still speaking / not speaking state
- AEC / no-self-trigger guard
- audio mixer availability

Micro-response provider must not become a hidden second dialogue model. It only renders an already-approved tiny expression.

## 7. AudioMixerAdapter Responsibilities

The mixer adapter is not a TTS provider. It is the owner of playback coordination.

Future responsibilities:

- identify `main_voice` versus `micro_response` output
- apply channel priority
- duck main voice
- restore main voice
- soft-stop main voice
- stop micro-response
- prevent a micro-response from masking user speech
- expose timing and gain metadata for replay
- surface mix conflict state
- cooperate with AEC / no-self-trigger state

The adapter should not decide semantic safety. It should enforce audio-level constraints after policy allows a response.

## 8. Asset-first vs TTS-first

Recommended Phase 1 strategy:

1. Asset-first for micro-response
   - safer
   - lower latency
   - easier to QA
   - avoids unpredictable generated intimacy
   - easier to keep synthetic-only
   - easier to license-review as a bounded asset set

2. TTS-first for main voice
   - flexible
   - supports sentence-level content
   - integrates with dialogue planner
   - can later use provider-specific style controls

3. Hybrid later
   - micro TTS may be explored after the asset baseline works
   - only after contract and safety rules are proven

## 9. CosyVoice Boundary

CosyVoice / CosyVoice2 should be treated as MainVoiceProvider candidates first.

Do not assume CosyVoice2 can provide default / safe micro-response without reference audio.

Current Voice Lab evidence from previous WPs:

- CosyVoice2-0.5B weights were downloaded for local offline research prep.
- No-reference synthetic smoke was blocked because the public inference path required `prompt_wav` and the model directory did not expose a default speaker table.
- Reference audio, real user voice, voice clone, speaker adaptation, and fine-tune remain out of scope.
- CosyVoice2 is not approved for commercial/runtime use.

SFT/default speaker models may be evaluated later for synthetic baseline, but that belongs to a separate OPC WP.

## 10. Provider Decision Matrix

| Requirement | MainVoiceProvider | MicroResponseProvider | AudioMixerAdapter |
| --- | --- | --- | --- |
| full sentence TTS | yes | no | no |
| streaming chunks | yes | optional | playback only |
| lip sync | yes | optional / limited | timing pass-through |
| subtitle | yes | no or minimal | no |
| soft laugh | rare | yes | play / mix only |
| breath / murmur | no | yes | play / mix only |
| very low latency | important | critical | critical |
| safety gating | upstream | mandatory upstream | enforce audio constraints |
| voice clone risk | avoid | strictly avoid | n/a |
| default speaker need | yes | asset-controlled preferred | n/a |
| duck / restore | metadata only | no | yes |
| self-trigger guard | metadata only | metadata only | cooperate with AEC |

## 11. Future Runtime Implications

Future implementation may require:

- new provider interfaces or request discriminants
- a micro-response asset registry
- audio mixer adapter
- playback channel identity
- separate metrics for main voice and micro-response
- contract decisions for WebSocket messages
- safety metadata on every micro-response request
- no-self-trigger metadata on every output channel

These changes are not part of this WP.

## 12. DEC Assessment

This design memo does not require DEC.

Likely DEC required for:

- runtime provider interface implementation
- `src/providers/interfaces.ts` changes
- `src/types.ts` changes
- WebSocket contract changes
- audio mixer runtime
- roadshow / Unity runtime integration
- any use of real voice, reference audio, clone, adaptation, or fine-tune

No DEC likely required for:

- docs-only interface design
- synthetic-only micro-response asset plan
- local provider spike without runtime integration
- offline eval summary without audio binaries in Git

## 13. Follow-up WPs

- `WP-VOICE-DUPLEX-06E-MICRO-RESPONSE-CONTRACT-DECISION`
- `WP-VOICE-DUPLEX-07B-AUDIO-MIXER-RUNTIME-PROTOTYPE`
- `WP-VOICE-DUPLEX-08B-SYNTHETIC-MICRO-RESPONSE-ASSET-GENERATION-PLAN`

## 14. Acceptance Criteria

This memo is accepted if it:

- defines the future MainVoiceProvider / MicroResponseProvider / AudioMixerAdapter boundary
- keeps policy decisions outside provider code
- recommends asset-first micro-response strategy
- records CosyVoice / CosyVoice2 boundaries
- identifies DEC triggers
- does not modify runtime code
- does not modify provider interfaces
- does not modify frozen docs, `DOC_MANIFEST`, or `DECISION_LOG`