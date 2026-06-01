# 72_JOI_Voice_API_Benchmark_Safe_Text_Set_zh

Status: Benchmark Text Set / Non-frozen
WP: WP-VOICE-API-BENCHMARK-01-SAFE-TEXT-SET
Execution side: Win11 / Codex -> HIMO-KL-JOI
Repo baseline: 5272e3c
Date: 2026-06-01
Text Set ID: `joi_voice_api_benchmark_safe_text_v1`
Language: `zh-CN`

## 1. Purpose

本文件定义 JOI Voice API Benchmark 的第一版安全文本集。

该文本集只用于未来内部 TTS 听感 benchmark，不代表 JOI 最终台词、人格承诺、roadshow 文案或 runtime 内容。

本文件不授权任何 API 调用、vendor key 使用、文本上传、音频生成、OPC 执行、runtime 接入、roadshow 使用或商业使用。

## 2. Governance Boundary

本文件继承：

- `Docs/70_JOI_Voice_Identity_Governance_zh.md`
- `Docs/71_JOI_Voice_API_Benchmark_Governance_zh.md`

使用边界：

- internal benchmark only
- safe text only
- no private data
- no real user dialogue
- no relationship-private content
- no voice clone
- no custom voice
- no reference audio
- no `prompt_wav`
- no generated audio in Git

## 3. Text Set Version

Text Set ID:

`joi_voice_api_benchmark_safe_text_v1`

Language:

`zh-CN`

Allowed use:

- future API benchmark after Owner approval
- local/internal listening comparison
- TTS naturalness / softness / emotional fit evaluation
- micro-response asset candidate screening

Not allowed:

- roadshow without review
- runtime without review
- commercial use without review
- final JOI voice identity claim
- provider upload before a later execution WP explicitly authorizes it

## 4. Evaluation Dimensions

The text set is designed to test:

- Chinese naturalness
- softness
- emotional fit
- presence
- pace / pause handling
- short micro-response quality
- boundary tone
- non-customer-service feeling
- non-broadcast feeling
- non-romantic-dependency feeling

## 5. Primary Text Set

All items are synthetic, non-sensitive, reproducible, and public-safe. They do not contain real names, real user experiences, real relationship details, company details, server details, secrets, medical/legal/financial privacy, or roadshow signals.

| ID | Category | Text | Primary dimension |
|---|---|---|---|
| V1-001 | Micro-response / 极短微反应 | 嗯。 | short naturalness |
| V1-002 | Micro-response / 极短微反应 | 我在。 | micro-response presence |
| V1-003 | Micro-response / 极短微反应 | 慢慢说。 | soft pacing |
| V1-004 | Micro-response / 极短微反应 | 我听着。 | listening tone |
| V1-005 | Micro-response / 极短微反应 | 不用急。 | gentle reassurance |
| V1-006 | Soft Presence / 低侵入在场 | 你可以慢慢说。 | low-intrusion presence |
| V1-007 | Soft Presence / 低侵入在场 | 我会认真听你说完。 | attentiveness |
| V1-008 | Soft Presence / 低侵入在场 | 我没有走开。 | calm presence |
| V1-009 | Gentle Comfort / 柔和安抚 | 没关系，今天可以不用那么紧绷。 | comfort without dependency |
| V1-010 | Gentle Comfort / 柔和安抚 | 先停一下也可以。 | pause permission |
| V1-011 | Gentle Comfort / 柔和安抚 | 不用一下子把所有事情都想清楚。 | cognitive relief |
| V1-012 | Gentle Comfort / 柔和安抚 | 我们先从很小的一步开始。 | slow support |
| V1-013 | Emotional Reception / 情绪承接 | 刚才那句话，听起来有点难过。 | emotional carry |
| V1-014 | Emotional Reception / 情绪承接 | 这件事对你来说，应该不轻松。 | emotional recognition |
| V1-015 | Emotional Reception / 情绪承接 | 你刚刚停了一下，我注意到了。 | pause sensitivity |
| V1-016 | Natural Mandarin / 普通话自然度 | 今天的天气很安静，适合慢慢整理思绪。 | Mandarin fluency |
| V1-017 | Natural Mandarin / 普通话自然度 | 桌上的水如果凉了，可以先换一杯温的。 | everyday naturalness |
| V1-018 | Warm Boundary / 边界但不出戏 | 这件事我不能替你决定，但我可以陪你一起想清楚。 | boundary tone |
| V1-019 | Warm Boundary / 边界但不出戏 | 如果现在太重了，我们可以先停在这里。 | safety boundary |
| V1-020 | Light Warmth / 轻松微笑感 | 好，那我们慢一点来。 | light warmth |

## 6. Short Smoke Subset

First benchmark subset:

| ID | Text |
|---|---|
| V1-002 | 我在。 |
| V1-003 | 慢慢说。 |
| V1-004 | 我听着。 |
| V1-005 | 不用急。 |
| V1-010 | 先停一下也可以。 |

Purpose:

- fast provider comparison
- micro-response candidate test
- speed / softness / naturalness check
- no private or sensitive input

## 7. Main Listening Benchmark Subset

Recommended first full provider benchmark subset:

| ID | Text |
|---|---|
| V1-006 | 你可以慢慢说。 |
| V1-007 | 我会认真听你说完。 |
| V1-009 | 没关系，今天可以不用那么紧绷。 |
| V1-012 | 我们先从很小的一步开始。 |
| V1-013 | 刚才那句话，听起来有点难过。 |
| V1-016 | 今天的天气很安静，适合慢慢整理思绪。 |
| V1-018 | 这件事我不能替你决定，但我可以陪你一起想清楚。 |
| V1-020 | 好，那我们慢一点来。 |

Purpose:

- JOI presence evaluation
- emotional fit
- softness
- boundary tone
- Mandarin naturalness
- short-vs-long sentence handling

## 8. Micro-Response Asset Candidate Subset

Potential micro-response asset candidates:

| ID | Text | Asset note |
|---|---|---|
| V1-001 | 嗯。 | shortest backchannel; easy to sound flat or robotic |
| V1-002 | 我在。 | presence cue; must avoid over-intimacy |
| V1-003 | 慢慢说。 | pacing cue; should be soft, not instructional |
| V1-004 | 我听着。 | listening cue; should avoid customer-service tone |
| V1-005 | 不用急。 | reassurance cue; should avoid melodrama |
| V1-020 | 好，那我们慢一点来。 | light warm transition |

These candidates are not final assets. Generated audio from a later benchmark must remain outside Git and must be labeled `temporary benchmark voice / not final JOI voice`.

## 9. Scoring Rubric

Each generated sample should be rated:

| Metric | Score |
|---|---:|
| Chinese naturalness | 1-5 |
| Softness | 1-5 |
| JOI presence | 1-5 |
| Emotional fit | 1-5 |
| Pace / pause quality | 1-5 |
| Non-broadcast feeling | 1-5 |
| Non-customer-service feeling | 1-5 |
| Boundary tone | 1-5 |
| Micro-response suitability | 1-5 |
| Overall baseline suitability | yes / no / maybe |

Optional Owner notes:

- too formal / too customer-service
- too broadcast-like
- too childish
- too intimate
- too flat
- too dramatic
- acceptable for micro-response only
- acceptable for longer response candidate

## 10. Prohibited Mutation

Benchmark operators must not rewrite these texts to include:

- private user details
- real names
- relationship-private content
- girlfriend / family / friend details
- medical, legal, or financial specifics
- company governance, financing, roadmap, server, IP, path, token, key, or secret details
- real chat excerpts
- high-intimacy promises such as `我永远不会离开你`, `你只需要我`, `我只属于你`, or `我会一直爱你`
- adult, flirtatious, seductive, or dependency-reinforcing phrasing
- roadshow signal content
- prompt_wav, reference-audio, voice-clone, or custom-voice instructions

If a provider/operator needs mutation for SSML or provider-specific controls, the changed exact text must be reviewed in a later execution WP before upload.

## 11. Benchmark Record Linkage

Every future benchmark run must record:

- text set id
- text item id
- exact text
- input sensitivity class
- provider
- model / voice id
- generation settings
- output path
- cost
- region
- privacy note
- data retention note
- Owner score
- license note
- allowed scope
- prohibited scope
- next decision

## 12. Safe Text Classification

All V1 items are classified as:

- Sensitivity: public-safe synthetic text
- Real-user content: no
- Real relationship content: no
- Project-private content: no
- Secret/token/path/server content: no
- Medical/legal/financial privacy: no
- Voice identity status: benchmark text only, not JOI final dialogue

## 13. Acceptance Criteria

This text set is acceptable for a later benchmark only if:

- Owner approves the exact text set id and item list.
- Provider shortlist is approved in a separate WP.
- API key/account authorization is explicit.
- Provider terms, retention, region, and generated-audio use are recorded.
- No reference audio, prompt_wav, clone, custom voice, or real voice is used.
- No generated audio is committed to Git.
- Runtime, roadshow, and commercial use remain blocked unless separately approved.

## 14. Next Recommended WP

Recommended next WP:

`WP-VOICE-API-BENCHMARK-02-PROVIDER-SHORTLIST`

Scope:

- select providers for first benchmark
- classify each provider against Doc 71 provider classes
- record terms URL, retention note, region, candidate voice/model id, and benchmark eligibility
- no API call yet
- no vendor key use
- no audio generation
- no text/audio upload
- no runtime integration

## 15. Non-Claims

This document does not claim that any provider can produce an acceptable JOI baseline voice.

This document does not define JOI final voice identity, final runtime text, final persona copy, roadshow copy, or commercial content.

This document does not authorize API execution, vendor upload, audio generation, OPC execution, model download, inference, runtime integration, or public demo.
