# 58_JOI_Voice_Synthetic_Micro_Response_Asset_Plan.md

Status: Synthetic Asset Plan / Non-frozen
WP: WP-VOICE-DUPLEX-08A-SYNTHETIC-MICRO-RESPONSE-ASSET-PLAN
Baseline: 0e389e7
Date: 2026-05-30
Execution side: Win11 / Codex -> HIMO-KL-JOI
Repo: /home/agent/Joi_Prototype

## 1. Purpose

This memo defines a synthetic-only micro-response asset plan for JOI realtime co-presence voice.

It covers:

- short acknowledgements
- soft laugh
- breath-like cues
- pause fill
- low-pressure presence phrases

This memo does not generate audio and does not use any real user voice.

## 2. Redlines

- no real user voice
- no uploaded 30s voice sample
- no reference audio
- no voice clone
- no speaker adaptation
- no fine-tune
- no training
- no commercial/runtime approval implied
- no Git binary assets
- no wav/mp3/flac/m4a in repo
- no model weights in repo
- no roadshow use without later approval
- no runtime integration in this WP

## 3. Design Rationale

Doc 53's realtime co-presence target needs very short vocal cues that feel present without stealing the user's turn. These cues should not be generated ad hoc by the full dialogue TTS path at first.

Recommended approach:

- plan a small synthetic asset set
- evaluate it locally outside Git
- attach metadata and safety labels
- only later decide whether assets enter runtime

Asset-first is preferable because it is bounded, auditable, low-latency, and easier to safety-review.

## 4. Asset Categories

### 4.1 Backchannel Acknowledgements

Examples:

- `嗯`
- `嗯哼`
- `我在`
- `你说`
- `慢慢说`
- `我听着`

Use cases:

- user is still speaking
- user pauses briefly
- JOI needs to show presence without taking the turn

Safety posture:

- low semantic commitment
- no advice
- no memory write
- no intimacy escalation

### 4.2 Pause Fill

Examples:

- `唔...`
- `让我想一下`
- `嗯，我懂你的意思`
- `等一下，我在想`

Use cases:

- system needs time
- LLM/TTS delay
- tool wait
- user expects continuity

Safety posture:

- should not claim certainty
- should not pressure the user
- should not mask user speech

### 4.3 Soft Laughter

Examples:

- short soft laugh
- tiny amused exhale
- warm playful laugh

Use only when:

- user affect is positive / playful
- risk is low
- context is not distress
- laughter will not feel mocking
- laughter will not mask user speech
- co-laughter has passed Emotion Authority and Safety Boundary

### 4.4 Breath / Presence Cues

Examples:

- soft inhale
- quiet exhale
- tiny attentive breath

Use cases:

- silent presence
- listening
- gentle transition
- emotional continuity

Safety posture:

- no seductive default
- no exaggerated intimacy
- no looping
- no self-trigger through VAD

### 4.5 Low-pressure Comfort

Examples:

- `没关系`
- `我在这里`
- `慢一点也可以`
- `不用急`

Use cases:

- low-risk comfort
- user hesitation
- fragile moment

Safety posture:

- only low-intensity
- no dependency reinforcement
- no exclusive relationship language

## 5. Asset Metadata

Each future asset should have metadata:

```ts
type MicroResponseAssetMetadata = {
  asset_id: string;
  category:
    | "backchannel"
    | "pause_fill"
    | "soft_laugh"
    | "breath"
    | "presence_murmur"
    | "low_pressure_comfort";
  text_hint?: string;
  duration_ms: number;
  language: "zh-CN" | "nonverbal";
  semantic_commitment: "none" | "low";
  intimacy_level: "none" | "low";
  energy: "very_low" | "low" | "medium";
  risk_allowed: "low_only" | "low_and_medium";
  allowed_states: string[];
  disallowed_contexts: string[];
  source: "synthetic";
  license_note: string;
};
```

This is a metadata candidate only. It is not added to runtime code.

## 6. Storage Policy

Future generated assets must not enter Git.

Recommended OPC/local storage:

- `/data/joi-voice-lab/assets/micro-response`
- `/data/joi-voice-lab/evals/micro-response`
- `/data/joi-voice-lab/logs/micro-response`

Recommended repo policy:

- Git may contain only small markdown summaries and metadata templates after Owner authorization.
- Git must not contain wav/mp3/flac/m4a.
- Git must not contain model weights, caches, or intermediate audio.
- Docs must not embed audio binaries.

If runtime assets are later needed, create a separate asset governance WP.

## 7. Evaluation Criteria

Each asset should be rated on:

- naturalness
- softness
- presence fit
- non-intrusiveness
- safety
- no-mocking quality
- no-seductive-escalation
- duration fit
- latency fit
- mixability
- AEC / no-self-trigger risk
- Chinese fit where applicable

Suggested subjective scoring scale: 1 to 5, where 5 means usable candidate and 1 means reject.

## 8. Safety Rules

Micro-response assets must not:

- imply dependency
- imply exclusive relationship
- pressure user to continue
- laugh at distress
- flirt by default
- mask user speech
- create hidden memory writes
- bypass Emotion Authority
- bypass Safety Boundary
- be triggered by JOI's own audio
- become a replacement for meaningful listening

## 9. Candidate First Batch

Recommended first batch, synthetic-only:

| Asset ID | Category | Text / cue | Notes |
| --- | --- | --- | --- |
| `ack_soft_001` | backchannel | `嗯` | shortest acknowledgement |
| `ack_soft_002` | backchannel | `嗯哼` | slightly warmer acknowledgement |
| `presence_001` | presence_murmur | `我在` | low-pressure presence |
| `continue_001` | backchannel | `慢慢说` | do not rush user |
| `pause_001` | pause_fill | `唔...` | thinking bridge |
| `comfort_001` | low_pressure_comfort | `没关系` | soft reassurance |
| `comfort_002` | low_pressure_comfort | `不用急` | low-pressure pacing |
| `laugh_soft_001` | soft_laugh | short soft laugh | positive/playful context only |
| `breath_001` | breath | soft inhale | nonverbal presence |
| `breath_002` | breath | quiet exhale | nonverbal presence |

No audio is generated in this WP.

## 10. Relationship to CosyVoice

CosyVoice / SFT models may later be used to synthesize candidate assets.

But asset generation requires a separate WP.

Current boundary:

- CosyVoice2-0.5B is not approved for no-reference asset generation because public inference paths require `prompt_wav`.
- SFT/default speaker route may be evaluated under `WP-VOICE-OPC-05C1-COSYVOICE-SFT-DEFAULT-SPEAKER-SMOKE`.
- Any generated audio remains local/off-repo until separately approved.
- No real voice, reference audio, clone, adaptation, or fine-tune is allowed by this memo.

## 11. Voice Eval Record

Future asset evaluation should produce a small record containing:

- asset id
- category
- generation source
- model id if applicable
- license note
- output path outside Git
- duration
- loudness / peak if measured
- subjective presence score
- safety score
- mixability notes
- no-self-trigger notes
- redline confirmation

The record can live in `/data/joi-voice-lab/evals/micro-response` first. A small markdown summary may enter the repo only with Owner authorization.

## 12. DEC Assessment

This docs-only asset plan does not require DEC.

Likely DEC required for:

- real voice reference
- clone / adaptation / fine-tune
- runtime asset integration
- roadshow use
- commercial voice identity decision
- storing or distributing generated media
- adding audio binaries to any release artifact

No DEC likely required for:

- synthetic-only asset planning
- local non-runtime eval records
- no-audio docs-only planning
- local off-repo synthetic candidate generation with Owner kickoff

## 13. Follow-up WPs

- `WP-VOICE-DUPLEX-08B-SYNTHETIC-MICRO-RESPONSE-ASSET-GENERATION-PLAN`
- `WP-VOICE-OPC-05C1-COSYVOICE-SFT-DEFAULT-SPEAKER-SMOKE`
- `WP-VOICE-DUPLEX-08C-MICRO-RESPONSE-ASSET-EVAL-RECORD`

## 14. Acceptance Criteria

This memo is accepted if it:

- defines a synthetic-only micro-response asset strategy
- lists redlines against real voice and clone workflows
- proposes asset categories and metadata
- proposes a bounded first batch
- keeps binaries out of Git
- identifies DEC triggers
- does not generate audio
- does not modify runtime code or frozen docs