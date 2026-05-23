# GAP-07-A — Chinese Emotional TTS Shootout Harness

Operational offline tool for evaluating Chinese emotional TTS
vendors. Lives entirely under `tools/tts-shootout/`. Does not modify
the Joi runtime. Does not import any module from `src/**`. Does not
ship any adapter to `src/providers/**`. Produces local-only audio +
metrics under `artifacts/tts-shootout/` (gitignored).

---

## 1. Purpose

Round 1 head-to-head evaluation of:

- **OpenAI / OpenRouter `gpt-4o-mini-tts-2025-12-15`** — current
  baseline (see `src/providers/openRouterTtsProbeProvider.ts`).
- **MiniMax Speech** — `speech-02-hd` family.
- **Fish Audio / Fish Speech** — commercial API tier.
- **Volcengine TTS** — `bigtts` family.

Round 2 candidates (Azure, ElevenLabs, Tencent Cloud TTS, iFlytek)
are deferred; the harness has no code for them in this slice.

The shootout produces evidence — audio files plus objective metrics
plus blinded human scoring — that informs whether a future GAP-07-B
/ -C / -D / -E work package should change Joi's runtime TTS
provider. **It does not, by itself, swap any provider in
production.**

---

## 2. Non-goals (out of scope for this slice)

- No runtime integration. The harness never calls
  `DuplexOrchestrator`, `ResponsePipeline`, or any
  `StreamingTTSProvider` implementation in `src/providers/**`.
- No new `src/providers/<vendor>TtsProvider.ts`. Adapters into the
  runtime live in `GAP-07-B/C/D/E` under their own DEC.
- No protocol change. `ServerMessage`, the WebSocket envelope, the
  Unity-facing avatar packet, the `RoadshowSignal` schema — all
  byte-equivalent.
- No `src/types.ts` change. No new enum value. No new event name.
- No `Docs/**` write. The shootout's human-readable comparison
  report stays under `artifacts/tts-shootout/<run_set>/` until the
  owner decides whether to promote it to a future `Doc 45`.
- No `package.json` change. The harness uses Node 20+ globals
  (`fetch`, `URL`, `crypto.subtle`, `fs/promises`) only.
- No DEC required. The harness lives outside `FROZEN_PATTERNS`.
- No production claim. No claim that any vendor here is fit for
  user-facing deployment.

---

## 3. Data governance

- **Synthetic-only.** Every utterance in `corpus.json` is authored
  for the shootout. No real user transcript, partial input, or
  derived signal is sent to any vendor endpoint.
- **No user audio.** The harness never records or transmits audio
  produced by a real user.
- **No training data contribution.** No artefact produced by the
  harness is fed back into any model or training pipeline.
- **No outbound telemetry.** The harness's only network destinations
  are the four vendor endpoints; nothing reports back to a
  Joi-controlled or third-party telemetry sink.
- **Local-only artefacts.** Audio, metrics, and scoring CSVs live
  under `artifacts/tts-shootout/<vendor>/<run_id>/`. `artifacts/**`
  is already gitignored by the repository root `.gitignore`.
- **Blinded listening.** Audio file paths use SHA-256 prefixes; the
  vendor mapping is sealed in a local `key.json` (gitignored) and
  opened only after all listener scoring is in.
- **No real-user data goes through this tool, ever.** If a future
  contributor proposes to route real user transcripts through the
  shootout for "more realistic evaluation", that is a separate
  governance question requiring a new owner-approved DEC and a
  Doc 27 amendment.

---

## 4. Secrets handling

Secrets live in a local file the owner manages outside git:

```
.env.tts-shootout      # NEVER committed; see tools/tts-shootout/.gitignore
```

Expected keys:

```
# OpenAI baseline (via OpenRouter; reused from the existing runtime probe)
OPENROUTER_API_KEY=
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1

# MiniMax Speech
MINIMAX_GROUP_ID=
MINIMAX_API_KEY=

# Fish Audio (commercial tier)
FISH_AUDIO_API_KEY=
FISH_AUDIO_ENDPOINT=https://api.fish.audio

# Volcengine TTS
VOLCENGINE_APP_ID=
VOLCENGINE_ACCESS_KEY=
VOLCENGINE_CLUSTER=
```

Behaviour:

- The harness loads `.env.tts-shootout` at startup. **It never
  prints secret values to stdout.** It never writes secret values
  to `manifest.json`, `metrics.jsonl`, or any audio file metadata.
- If a required key for the chosen vendor is missing, the harness
  reports `status: "auth_error"` for that run and exits cleanly.
  It does NOT crash, does NOT prompt for a key, and does NOT send
  the request to the vendor.
- After every file write the harness performs a **substring
  redaction scan**: it walks the run's output directory and checks
  that no file contains any loaded secret value. If a leak is
  found, the offending file is overwritten with zeros and the run
  aborts.

The agent does not source or prompt for secrets. The owner is the
sole keeper of `.env.tts-shootout`.

---

## 5. Commands

All commands are run from the repository root.

### 5.1 Help and corpus

```bash
node tools/tts-shootout/shootout.mjs --help
node tools/tts-shootout/shootout.mjs corpus list
```

### 5.2 Dry-run (no network, no audio)

```bash
node tools/tts-shootout/shootout.mjs run --vendor openai     --text-ids T01 --dry-run
node tools/tts-shootout/shootout.mjs run --vendor minimax    --text-ids T01,T03 --dry-run
node tools/tts-shootout/shootout.mjs run --vendor fish       --text-ids T01     --dry-run
node tools/tts-shootout/shootout.mjs run --vendor volcengine --text-ids T01     --dry-run
```

A dry-run prints the request shape that *would* have been sent,
records a `metrics.jsonl` entry with `status: "dry_run"`, and
writes a placeholder file under `audio/`. No vendor endpoint is
contacted.

### 5.3 Real runs

```bash
# Load secrets in the current shell BEFORE invoking the harness.
set -a
source tools/tts-shootout/.env.tts-shootout
set +a

# Run every vendor against the full 20-utterance corpus.
node tools/tts-shootout/shootout.mjs run --vendor openai
node tools/tts-shootout/shootout.mjs run --vendor minimax
node tools/tts-shootout/shootout.mjs run --vendor fish
node tools/tts-shootout/shootout.mjs run --vendor volcengine
```

If a vendor's real-mode request path is not yet implemented in the
v1 harness (currently: Volcengine WebSocket-binary signing), the
vendor's real-mode invocation returns `status: "not_implemented_v1"`
with an explanatory error message. The CLI does not pretend the run
succeeded.

### 5.4 Reports

```bash
node tools/tts-shootout/shootout.mjs report  --run <vendor>/<run_id>
node tools/tts-shootout/shootout.mjs compare --runs <v1>/<r1>,<v2>/<r2>,...
```

Reports read the run's `metrics.jsonl` and `manifest.json` and
produce a human-readable summary. `compare` merges multiple runs
into a single ranked table.

---

## 6. Output directory

```
artifacts/tts-shootout/
└── <vendor>/
    └── <run_id>/                     # ISO-8601 timestamp UTC, ms precision
        ├── audio/
        │   ├── <sha256-prefix>/
        │   │   ├── T01.mp3 | T01.wav | T01.bin   # vendor-native format
        │   │   ├── T02....
        │   │   └── ...
        ├── metrics.jsonl              # one JSON object per utterance
        ├── manifest.json              # run-level summary (no secrets)
        └── key.json                   # GITIGNORED; opens vendor mapping after scoring
```

`artifacts/**` is already in the repository's root `.gitignore`. The
harness never writes outside `artifacts/tts-shootout/` and the
`tools/tts-shootout/` source directory.

---

## 7. Scoring procedure

See `listener-guide.md` for the full rubric. The short version:

1. Each listener receives the run's `audio/` folder + `manifest.json`
   (vendor names hidden behind SHA-256 prefixes).
2. Each listener fills `scoring.csv` independently along five axes:
   `naturalness`, `affective_tone`, `prosody`, `persona_fit`,
   `streaming_smoothness`. Anchors at 0 / 3 / 5 are pinned in the
   guide.
3. The owner unseals `key.json` only after every listener submits.
4. `shootout.mjs compare` produces the composite ranking with
   weights `0.30 affective_tone + 0.25 persona_fit + 0.20 prosody
   + 0.15 naturalness + 0.10 streaming_smoothness`. Non-streaming
   vendors have the `streaming_smoothness` weight redistributed
   proportionally so they are not punished for the missing axis.

---

## 8. Decision criteria

A vendor is eligible to win Round 1 if it passes ALL hard floors:

- `success_rate >= 0.95` across the 20-utterance corpus.
- `ttfa_p95_ms <= 1500`.
- `streaming_supported == true`.
- `cn_voice_count >= 2`.
- `persona_freezable == true` (commercial agreement permits pinning
  one voice as the Joi persona long-term).

Among floor-passers the highest composite TTS responsive-presence
score wins, with the owner breaking ties under 0.3 difference on
strategic / persona grounds.

If no vendor passes all floors, the OpenAI baseline is retained and
a Round 2 (Azure, ElevenLabs, Tencent, iFlytek) is opened in a
separate work package.

A winner here triggers a separate, owner-approved GAP-07-B/C/D/E
work package for runtime integration. Winning the shootout does
NOT, on its own, ship any vendor into `src/providers/**`.

---

## 9. No runtime impact (audit trail)

- `src/**` byte-equivalent.
- `tests/**` byte-equivalent.
- `public/**` byte-equivalent.
- `Docs/**` byte-equivalent.
- `Docs/DOC_MANIFEST.json` byte-equivalent.
- `DECISION_LOG.md` byte-equivalent.
- `package.json` / `package-lock.json` byte-equivalent.
- `scripts/**` byte-equivalent.
- `CHANGELOG.md` byte-equivalent.
- The Joi `DuplexOrchestrator`, `ResponsePipeline`,
  `MockTTSProvider`, `OpenRouterTtsProbeProvider`,
  `MockLLMProvider`, `RealLLMProvider`, `StageDirectionSanitizer`
  are NOT touched and NOT imported by the harness.
- The DEC-072 / DEC-073 frozen-exception ledgers are
  byte-equivalent and not reused.

If a future contributor wants to import shootout code from runtime
or vice versa, that is a contract change that needs its own
owner-approved DEC.
