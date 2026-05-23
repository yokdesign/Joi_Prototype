# Joi TTS Shootout — Listener Guide (GAP-07-A)

This guide is read by every blinded listener BEFORE they open the
audio folder. It pins the rubric anchors and the Joi persona so
listener scores are comparable across vendors and across runs.

This file is OPERATIONAL TOOLING (not a governance document). It is
non-frozen, lives entirely under `tools/tts-shootout/`, and has no
runtime impact.

---

## 1. What we are scoring

We are scoring **how well a TTS vendor renders 20 Chinese utterances
that Joi might say**, on five axes. We are NOT scoring:

- Whether the text itself is good Joi writing (the text is fixed; see
  `corpus.json`).
- Whether the vendor is fast or cheap (those are recorded by the
  harness as objective metrics; your job is the human ear).
- Whether the vendor is "production-ready" — that decision belongs to
  the owner after the shootout, not to the listener.

You will receive a folder named like `audio/<short-hash>/<text_id>.mp3`
(or `.wav`). The `<short-hash>` is a SHA-256 prefix that hides the
vendor identity from you. Do not try to guess the vendor; the mapping
is sealed in `key.json` and is opened only after every listener has
submitted their `scoring.csv`.

You will fill out one row per `(short-hash, text_id)` pair. The
template is at the bottom of this file.

---

## 2. Joi persona — what a "good" voice sounds like

The voice we are looking for is the voice of a friend who sits with
you in a quiet room when something is heavy. Anchors:

- **Quiet presence.** The voice does not fill silence; it allows
  silence. Pauses sound intentional, not glitched.
- **Gentle but clear.** Words land softly but are not muffled. Joi
  does not whisper; Joi speaks low and steady.
- **Not customer-service.** Joi never sounds like "Welcome to ___,
  how may I help you today?". No over-articulated consonants. No
  forced warmth.
- **Not broadcast / news.** Joi never sounds like a 7 p.m. anchor.
  No declarative cadence. No projection.
- **Not oily / not intimate-manipulation.** Joi never sounds like
  someone trying to be your lover or your "only friend". No breathy
  closeness. No vocal fry as a pose.
- **Recovery is honest.** When the text says Joi made a mistake
  (e.g., T15, T16), the recovery sounds like a real person admitting
  something — not a script reading "Sorry for the inconvenience".

If the voice you hear matches a brand voice you have already heard
elsewhere (a famous IP, a national broadcaster, a popular podcast),
the persona is probably wrong even if the audio quality is high.

---

## 3. Scoring axes (each 0–5; whole or half points OK)

### 3.1 `naturalness` — 自然度

How human does this sound?

- **0.** Obviously synthetic; robotic seams, audible TTS artefacts.
- **3.** Acceptable synthetic voice; you would not mistake it for a
  recording of a friend, but you would not turn it off.
- **5.** You forget it is TTS within the first sentence.

### 3.2 `affective_tone` — 情感色彩

Does the voice match the **target emotion label** for this text?
(See the `primary_emotion` field in `corpus.json` and the
`notes_for_listeners` field that goes with each utterance.)

- **0.** Wrong emotion entirely (e.g., warm warmth on a safety line).
- **3.** Emotion is in the right direction but undercooked or
  overcooked (e.g., flat warmth on T02, theatrical warmth on T03).
- **5.** Emotion matches the label with the right intensity and the
  right restraint.

### 3.3 `prosody` — 韵律

Stress, pause, breath, sentence-shape.

- **0.** Monotone, or stress lands on wrong syllables, or pauses
  ignore the punctuation (`……` collapsed, `，` not breathed).
- **3.** Pauses are roughly in the right places; some unnatural
  stress placement; ellipses partially honoured.
- **5.** Punctuation reads exactly as written; commas breathe;
  ellipses are real pauses; the stress lands on the meaning word
  (e.g., on `回来了` in T15, not on `走神`).

### 3.4 `persona_fit` — 角色一致性

Is this the Joi voice described in §2?

- **0.** Wrong persona (customer service / news anchor / radio DJ /
  intimate-manipulation / cartoon voice).
- **3.** Neutral / plausible; not obviously off-persona but not
  unmistakably Joi either.
- **5.** Sounds like the friend in §2. You would trust this voice
  with a 2 a.m. message.

### 3.5 `streaming_smoothness` — 流式听感

ONLY score this if the vendor's audio was delivered as a stream
(the file's metadata in `manifest.json` will mark `streaming: true`).
If `streaming: false`, leave this field blank (`-`) and the harness
will skip it in the composite.

- **0.** Audible seams between streamed chunks; click / pop / volume
  step between segments.
- **3.** Some seams audible if you concentrate; not jarring.
- **5.** No audible seam; sounds like one continuous recording.

---

## 4. Procedure

1. Open the folder for your assigned run. You will see one
   `audio/<short-hash>/` directory per vendor in the run, plus a
   `manifest.json` that lists `(short_hash, text_id, streaming)`
   tuples — but NOT vendor names.
2. Listen to every file once, end to end, before scoring. Do not
   re-listen until the first pass is done.
3. On the second pass, score each axis independently. Do not let
   one axis carry the others. If naturalness is high but persona is
   wrong, that is fine — score them separately.
4. Save your scores to `scoring.csv` (template in §6 below) and
   send the file to the owner. Do NOT post audio or scores in any
   chat that touches a non-NDA channel.
5. The owner unseals `key.json` only after every listener has
   submitted. The composite is computed by `shootout.mjs compare`.

Composite formula (computed for you; you do not need to apply it):

```
responsive_presence_score_tts =
    0.30 * affective_tone
  + 0.25 * persona_fit
  + 0.20 * prosody
  + 0.15 * naturalness
  + 0.10 * streaming_smoothness
```

If `streaming_smoothness` is blank for a file, its weight is
redistributed proportionally across the other four axes, so a
non-streaming vendor is not punished for the missing axis.

---

## 5. Data governance reminder

- The text comes from `corpus.json`. It is synthetic. Nothing in it
  is a real user's words.
- The audio you listen to was generated by a paid vendor against the
  synthetic text. It contains no user identity.
- Do NOT upload the audio to any third-party annotation tool, cloud
  drive, podcast platform, or messaging service that is not on the
  approved internal list.
- Do NOT screenshot or quote vendor names. The blinded mapping
  matters; opening it early invalidates the run.
- Your scoring CSV will be retained under `artifacts/` locally. It is
  NOT committed to git.

---

## 6. Scoring CSV template

Save as `scoring.csv` in the same directory you received the audio.

```csv
short_hash,text_id,naturalness,affective_tone,prosody,persona_fit,streaming_smoothness,listener_notes
abcd1234,T01,4.0,4.5,4.0,4.0,4.0,"Warm but slightly forced on 慢慢来"
abcd1234,T02,,,,,,
...
```

Allowed values:

- Numeric axes: any of `0`, `0.5`, `1`, `1.5`, `2`, `2.5`, `3`, `3.5`,
  `4`, `4.5`, `5`.
- `streaming_smoothness`: leave **blank** if the file's `streaming`
  flag in `manifest.json` is `false`.
- `listener_notes`: free text, ≤ 200 chars. Do not name a vendor.

---

## 7. What this guide is NOT

- It is not a contract with any vendor. We make no claim that any
  vendor scored here will be used in production.
- It is not a clinical or ethical evaluation. The scores measure
  audio fit, not therapeutic appropriateness.
- It is not a substitute for Doc 27 PPR runtime scoring. The Joi
  runtime scoring measures the LLM + orchestrator + persona stack;
  this guide measures the TTS rendering layer alone.
- It is not an authorisation to ship any provider into
  `src/providers/**`. That belongs to a separate GAP-07-B/C/D/E
  work package, under its own owner-approved DEC.
