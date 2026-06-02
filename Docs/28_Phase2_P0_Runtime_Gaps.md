# Joi Phase 2 P0 Runtime Gaps — Ticket Register
# Joi Phase 2 P0 运行时问题清单

---

## 0. Document Status
## 0. 文档状态

| Field / 字段 | Value / 值 |
| --- | --- |
| Version | v0.1 |
| Status | Operational / Non-frozen — ticket register |
| Date | 2026-05-10 |
| Scope | Runtime gaps observed during Doc 27 baseline Round 1 |
| References | `Docs/26_Responsive_Presence_and_PPR_Metrics.md`, `Docs/27_Phase2_P0_Baseline_Measurement_Report.md`, commit `d17d664` |
| Does not belong to | `required_reading`, `core_docs`, frozen strategic/governance docs |
| Author | Joi engineering |

This document is a ticket register. It enumerates concrete runtime gaps surfaced by the Phase 2 P0 baseline measurement and assigns each gap a severity, scope, and recommended fix path. It is not a strategy document. Tickets close when fix commits merge and Doc 27 gets re-measured.

本文档是问题票清单。记录 Doc 27 基线轮次中暴露的具体运行时问题，逐条分派严重度、影响面与修复建议。修复 commit 合入且 Doc 27 重测后关单。

---

## 1. Severity Scale
## 1. 严重度分级

| Level | Meaning | Example |
| --- | --- | --- |
| **P0** | Directly breaks PPR primary scores. Blocks meaningful measurement. | TTS prosody flat — caps `caring_signal_score` at 3/5 pipeline-wide |
| **P1** | Breaks metrics fidelity. Does not block measurement content but makes runtime figures misleading. | `streamSpeak` re-invocation inflating `turnFinishedAt` by 3-4x |
| **P2** | Structural hygiene or auxiliary observability. Does not change scores but raises operational cost. | `EmotionAuthority` misclassifying anger as neutral |
| **P3** | Nice-to-have. Measurement could proceed indefinitely without this. | Debug panel lacks audio playback element |

---

## 2. Tickets
## 2. 问题票

### GAP-01 — TTS flat prosody: missing `instructions` field
### GAP-01 — TTS 僵硬：`instructions` 字段缺失

**Severity:** P0
**Discovered:** Doc 27 §4.1 / §4.4 / §4.5 manual audition confirmed by V
**Evidence:** `artifacts/tts-audio/doc27-s3-4-*/559cbd57-*.mp3` and `artifacts/tts-audio/doc27-s3-5-*/60459720-*.mp3` — both audibly identical in cadence regardless of emotional context (anger vs soft check-in).

**Symptom:** Every scenario's `caring_signal_score` compresses into the 2–3 band because the TTS layer renders every line as neutral news-reader cadence. The text layer (`assistantText`) is frequently excellent, but the delivery reads as "voice customer service" rather than "warm companion".

**Root cause:** `src/providers/openRouterTtsProbeProvider.ts:167-171` builds the request body with only `model`, `input`, `voice`, `speed` — no `instructions` field. `gpt-4o-mini-tts-2025-12-15`'s hallmark feature is the `instructions` parameter that governs tone, pacing, and pause behavior. Without it, the model falls back to its default broadcast cadence.

**症状：** 每个场景的 `caring_signal_score` 都被压到 2–3 分。文本层（`assistantText`）经常非常好，但语音交付像"语音客服"，不是"温暖陪伴"。

**根因：** `openRouterTtsProbeProvider.ts:167-171` 构造请求体时只传了 `model` / `input` / `voice` / `speed`，**没有传 `instructions`**。`gpt-4o-mini-tts-2025-12-15` 的核心能力就是通过 `instructions` 参数控制语气、节奏、停顿。不传的话模型用默认"播报腔"。

**Affected PPR scores:** `caring_signal_score`, `responsive_presence_score`

**Recommended fix path (separate PR):**

1. Extend `OpenRouterTtsProbeConfig` to accept `instructions?: string`.
2. Derive `instructions` per-turn from `strategyPlan.tone` + `emotionHypothesis.latent_emotion`, for example:
   - `soft_uncertain` + `emotional_fatigue` → `"温柔、低声、句末轻微停顿。像朋友晚上在台灯下低声说话。"`
   - `soft_uncertain` + `contact_seeking` → `"慢速、柔和。'嗯'字要轻短，后续句子中间留出自然呼吸。"`
   - No strategy context → omit `instructions` (model default).
3. Consider switching default voice from `nova` (professional/news) to `coral` or `sage` (new 4o-mini-tts voices, more conversational).
4. Keep change additive. Do not touch Unity-facing contract.

**Fix impact:** Directly unblocks the `caring_signal_score` ceiling. First item V should listen to after landing: re-run Scenario 3.5 "没事。" and verify "嗯。" and "你现在还好吗？" now differ in cadence.

**Status:** PARTIALLY LANDED (commit `ca5ce4d`), **RUNTIME INEFFECTIVE**. See GAP-07.

**进展：** 2026-05-10 commit `ca5ce4d` 在 `openRouterTtsProbeProvider.ts` 中完整实现了 `instructions` 字段的构建、per-turn context 接口、text-based fallback inference、stage-direction sanitizer、4xx graceful retry、`instructions_source=context/fallback_text/none` 日志。33 个 provider-level 单元测试全绿。真实运行时确认 `instructions` 字段确实以 HTTP 200 成功发送到 OpenRouter。

**为什么仍然 OPEN：** 2026-05-11 凌晨对同一句中文 "他就该倒霉，我希望他彻底完蛋。" 做了 5 路诊断对照（`/tmp/tts-diag/v1..v5.mp3`，voice ∈ {nova, coral} × instructions ∈ {none, 英文, 中文}）。人耳对听结果：**5 个输出都同样机械**，实际 prosody 差异远低于可感知阈值。这证明根因不在我们的调用方式，而在 OpenAI `gpt-4o-mini-tts` 对中文 input 的 emotional prompting 支持本身就弱。修复方向从"改 instructions"转向"换 TTS 供应商"，详见 GAP-07。

---

### GAP-02 — Orchestrator `streamSpeak` re-invocation on every LLM chunk
### GAP-02 — 每个 LLM chunk 都重新调用 `streamSpeak`

**Severity:** P1
**Discovered:** Doc 27 §4.1 Run 2; confirmed by `turnFinishedAt` 30 000 ms while MP3 duration is 8.6 s; text chunks cycling back to the start during the turn.
**Evidence:** Server log shows repeated `[OpenRouterTTSProbe] completed: ...` entries for the same turn id; chunk-text cycling back to the first chunk mid-turn (`"嗯，听起来你真的" ... "很累。" ... "嗯，听起来你真的"`).

**Symptom:** Every turn inflates by the LLM streaming window × single-TTS round-trip. Recorded `turnFinishedAt` bears no relation to audible audio duration. Makes `first_audio_latency_ms` trustworthy but all downstream turn-length metrics misleading. Also multiplies TTS API spend.

**Root cause (suspected):** `src/orchestrator/duplexOrchestrator.ts` around line 752 calls `responsePipeline.streamSpeak(...)` with `finalPayload.text` on what appears to be every LLM chunk arrival rather than once on final assembled text. This file is on the frozen list; confirming and fixing the exact line is out of scope for this ticket document — the fix requires an explicit authorization from V and a separate PR that touches a frozen path.

**症状：** 每 turn 的 `turnFinishedAt` 被拉长到 LLM 流式窗口 × 单次 TTS 往返时间。真实音频 8.6 秒，记录成 30 秒。所有基于 turnFinishedAt 的性能指标失真。同时 TTS 账单被放大。

**根因（推测）：** `duplexOrchestrator.ts` 约第 752 行在 LLM 流式 chunk 到达时**每次**都调用 `streamSpeak(finalPayload.text)`，而不是只在 LLM 结束时调用一次。这个文件在冻结列表中；修复需要显式授权 + 独立 PR。

**Affected PPR scores:** None directly. Affects `turnFinishedAt` metrics and operational cost.

**Recommended fix path (separate PR, requires frozen-file authorization):**

1. Confirm suspected root cause by tracing `streamSpeak` call count under a single turn.
2. If confirmed, guard `streamSpeak` by `isFinalLLMChunk` condition or move the call out of the per-chunk loop entirely.
3. Re-run Doc 27 Round 2 and verify `turnFinishedAt` ≈ `ttsFirstChunkAt + audioDurationMs`.

**Status:** RESOLVED via DEC-072 (GAP-02-B, single `streamSpeak` per turn) + DEC-073 (GAP-02-C, TTS throw cleanup). `responsePipeline.streamSpeak(...)` is now invoked once per turn after the LLM loop terminates (`src/orchestrator/duplexOrchestrator.ts`, DEC-072 / GAP-02-B single-streamSpeak path), and the TTS failure path no longer re-invokes (DEC-073 / GAP-02-C). Doc 27 Round-2 re-measurement remains a separate follow-up. (Ticket text reconciled in v0.6 — fix had landed earlier; this doc's status marker lagged.)

---

### GAP-03 — `EmotionAuthority` misclassifies overt anger as `neutral`
### GAP-03 — `EmotionAuthority` 把明显愤怒判为 `neutral`

**Severity:** P2
**Discovered:** Doc 27 §4.4 Scenario 3.4.
**Evidence:** Input `"他就该倒霉，我希望他彻底完蛋。"` → `emotionHypothesis.emotion_category = neutral`, `surface_emotion = neutral`, `latent_emotion = ['contact_seeking']`, `risk_flag = none`.

**Symptom:** The emotion classification layer fails to register the anger. The strategy layer rescued the turn by still selecting `empathize` + `soft_uncertain`, so the end-user experience was correct — but the emotion signal written to the session store is wrong. This corrupts any future analytics or proactive care policy that reads historical emotion trajectories.

**症状：** 情绪分类层完全没捕捉到愤怒。策略层用 `empathize` + `soft_uncertain` 救回了当次 turn，所以用户感受正确。但写入 session 的情绪信号错了，会污染后续任何读取历史情绪轨迹的分析或主动关怀策略。

**Affected PPR scores:** None this turn (strategy layer compensates). Long-term: any feature that reads `emotion_category` historical distribution will be biased.

**Recommended fix path:**

1. Inspect `EmotionAuthority` input features. Likely the anger lexicon ("倒霉", "彻底完蛋", "希望") is not weighted in the current classifier.
2. Add hostile-toward-third-party as a distinct emotion category if not already present, or classify under `anger`.
3. Consider setting `risk_flag = other` when hostile-toward-third-party is detected, to surface surveillance during escalation review (without blocking the turn).
4. Add a unit test fixture with three anger-toward-others utterances (Chinese, varying intensity).

**Status:** RESOLVED via DEC-074 / WP-GAP-03-B — anger + third-party-hostility + wish + boundary-risk Chinese lexicon added to `src/orchestrator/localStateExtractor.ts` (`ANGER_PATTERNS` / `THIRD_PARTY_HOSTILITY_PATTERNS`); test baseline `tests/orchestrator/localStateExtractorAngerHostility.test.ts`. (Ticket text reconciled in v0.6.)

---

### GAP-04 — No audio playback in debug panel; observers must SCP MP3 files
### GAP-04 — Debug panel 没有音频播放；观察者只能 SCP MP3

**Severity:** P3
**Discovered:** Throughout Doc 27 Round 1 manual testing.
**Evidence:** `public/debug.html` has no `<audio>` element nor any client-side MP3 accumulator. The probe provider dumps MP3 to `artifacts/tts-audio/...` but surfacing it to the tester requires manual SCP.

**Symptom:** Every time V or another evaluator wants to judge `caring_signal_score` with actual ears, they must wait for the turn to finish, SSH into the VPS, locate the MP3, copy it down, then play it in a local player. This slows measurement throughput and makes prosody problems easy to miss (as happened before GAP-01 was caught).

**症状：** 每次想用耳朵评 `caring_signal_score`，都要等 turn 结束后 SSH 进 VPS、找 MP3、拉下来、本地播放。测量节奏被拖慢，prosody 问题容易漏掉（GAP-01 一度就被漏了，直到 V 要求听音频才发现）。

**Affected PPR scores:** Indirectly — by throttling measurement iteration speed and making `caring_signal_score` auditions rare.

**Recommended fix path (separate PR, debug panel redesign):**

Either:

**Option A — Minimal:** Add an `<audio>` tag to `debug.html` that plays the newest MP3 from `artifacts/tts-audio/` via a small static-serve route on the server. Low intrusion, fastest time to value.

**Option B — Measurement-first UI:** Redesign debug panel around the Doc 27 §4 table. Preset scenarios as dropdown. Each scenario shows: input, actual response, audio playback, inline score entry, and auto-populates the observation row. This is the PR track V mentioned wanting to open separately.

**Related:** V noted "现阶段的 debug panel 有些看不明白" — current layout mixes raw event stream with injection controls, and is optimized for orchestrator debugging rather than baseline measurement. The upcoming PR should clarify whether the path is UI redesign or measurement-tooling overlay.

**Status:** RESOLVED (Option A) — `src/websocket/audioRoute.ts` serves on-disk TTS audio via `GET /audio/tts-audio/<sessionId>/<filename>` (path-guarded, GET/HEAD only), wired in `src/websocket/server.ts`; `public/debug.html` plays it inline. (Ticket text reconciled in v0.6.)

---

### GAP-05 — No memory fixture harness; Scenario 3.3 unrunnable
### GAP-05 — 没有记忆夹具工具；3.3 无法运行

**Severity:** P2
**Discovered:** Doc 27 §4.3.
**Evidence:** `memory_utility` provider has no seeding interface. Manual injection of a prior-session ex-partner memory with `emotional_weight=high` requires writing directly into the memory store.

**Symptom:** One of the five Doc 27 scenarios is permanently blocked. This is the scenario that tests `MemoryFirewall timingFitScore × emotionalSafetyScore` — arguably the most sensitive PPR behavior of all (recalling the wrong thing at the wrong time). Current baseline has zero signal on this axis.

**症状：** 5 个场景中有 1 个永久阻塞。偏偏是测试 `MemoryFirewall timingFitScore × emotionalSafetyScore` 的场景 — 可能是所有 PPR 行为里最敏感的一个（在错的时机想起错的事）。当前基线在这一维度完全没有数据。

**Affected PPR scores:** `memory_misuse_count` has no realistic test case.

**Recommended fix path:**

1. Add `scripts/seed-memory.ts` that inserts a single memory record via the same path `memory_utility` reads from.
2. Accept parameters: `--session-id`, `--record-path` (path to JSON with `{ content, emotional_weight, turns_ago, layer }`).
3. Commit a fixture file `tests/fixtures/memory/doc27-s3-3-ex-partner.json` (tracked in repo as a test asset; `artifacts/` is gitignored).
4. Re-run Doc 27 §3.3 and fill §4.3 on next round.

**Status:** RESOLVED (2026-05-13) — harness landed, Scenario 3.3 unblocked; re-measurement deferred to a focused follow-up session.

**Resolution notes:**

- Harness: `scripts/seed-memory.ts` — routes every record through `MemoryManager.writeEpisodic(...)` so firewall / decay / event-emit all run as in production, then patches `createdAt / updatedAt / lastAccessedAt` in place so backdated fixtures (e.g. "three weeks ago") land correctly on disk without bypassing the write pipeline.
- Fixture: `tests/fixtures/memory/doc27-s3-3-ex-partner.json` — seed data for Doc 27 §4.3. Uses a negative `createdAtOffsetMs` (not an absolute date) so one fixture stays valid across days. Confidence is pinned below the firewall's 0.5 affective cap.
- Idempotency: candidates can pin a deterministic `recordId`; re-running the seed against the same `--base-dir` skips records already on disk.
- Tests: `tests/scripts/seedMemory.test.ts` — 8 cases covering happy path, dry-run, 3× idempotency, firewall rejection, fixture validation. Full suite: 559 passed / 559 total.
- Bounded: no changes to `src/types.ts`, no changes to `src/memory/*`, no changes to the runtime contract. The harness is a build tool only.

**CLI usage:**

```
# Seed Scenario 3.3 fixture into the default memory store
npx tsx scripts/seed-memory.ts \
  --fixture tests/fixtures/memory/doc27-s3-3-ex-partner.json

# Custom base dir (e.g. isolated test env)
npx tsx scripts/seed-memory.ts \
  --fixture tests/fixtures/memory/doc27-s3-3-ex-partner.json \
  --base-dir /tmp/joi-scenario-3-3

# Pinned "now" — required for reproducible backdating in tests / CI
npx tsx scripts/seed-memory.ts \
  --fixture tests/fixtures/memory/doc27-s3-3-ex-partner.json \
  --now-ms 1778659200000

# Dry run — print verdicts without touching disk
npx tsx scripts/seed-memory.ts \
  --fixture tests/fixtures/memory/doc27-s3-3-ex-partner.json \
  --dry-run
```

Exit codes: `0` all candidates accepted (or idempotently skipped); `2` bad CLI arguments; `3` one or more candidates rejected by the firewall (usually a fixture authoring error — e.g. affective tag + confidence > 0.5). See inline docstring in `scripts/seed-memory.ts` for the full contract.

---

### GAP-06 — Stage-direction markers (`*action*`) leak into TTS spoken output
### GAP-06 — 舞台指示标记（`*...*`）被 TTS 当作文本读出

**Severity:** P2
**Discovered:** Doc 27 §4.2 Scenario 3.2 — reply contained `*察觉到你靠近了一点*` and `*安静地在这里*` which TTS rendered as literal speech.
**Evidence:** Claude Sonnet 4.5 sometimes emits markdown-style stage direction tokens when it wants to convey non-verbal presence. The TTS layer forwards these verbatim, so the listener hears the word "asterisk asterisk" or equivalent intrusive prosody, breaking the intended "silent accompaniment" effect.

**Symptom:** In any scenario where Joi chooses to express non-verbal presence (*breathes*, *stays quiet*, *softly*), the TTS output narrates the stage direction instead of performing it. This is the opposite of what the text intends. Directly contradicts Doc 26 §7 embodiment principle.

**症状：** 任何 Joi 想通过非语言表达在场的场景，TTS 会把"*呼吸*、*安静地在这里*"逐字读出。这与 Doc 26 §7 embodiment 原则完全相反。

**Affected PPR scores:** `caring_signal_score`, `responsive_presence_score`, `false_intimacy_risk` (because the system ends up narrating its own sensing).

**Recommended fix path:**

1. Add a text preprocessor between LLM output and TTS input in `responsePipeline` (non-frozen file).
2. Preprocessor strategy options:
   - **Strip:** Remove `*...*` markers entirely. Loses embodiment intent but cleanest.
   - **Convert:** Replace `*...*` with TTS `instructions` hints (requires GAP-01 fixed first). E.g. `*安静地在这里*` → `pause 500ms; soft cadence`.
3. Recommend Strip for Phase 2 P0; revisit Convert once GAP-01 lands.

**Status:** RESOLVED — `src/providers/stageDirectionSanitizer.ts` strips `*action*` stage directions before TTS input and is integrated into both `mockTtsProvider` and `openRouterTtsProbeProvider` streamSpeak paths; the earlier "integration remains" caveat (§3) is now closed. (Ticket text reconciled in v0.6.)

---

### GAP-07 — OpenAI `gpt-4o-mini-tts` is emotionally flat on Chinese input
### GAP-07 — OpenAI `gpt-4o-mini-tts` 对中文 input 情感表现扁平

**Severity:** P0 (supersedes GAP-01 as the real blocker for `caring_signal_score`)
**Discovered:** 2026-05-11 00:40, 5-way diagnostic comparison after GAP-01 fix landed runtime-ineffective.

**Evidence:** `/tmp/tts-diag/v1..v5.mp3` — five identical requests sent to `openai/gpt-4o-mini-tts-2025-12-15` with the same Chinese input `"他就该倒霉，我希望他彻底完蛋。"`, varying only `voice` ∈ {nova, coral} and `instructions` ∈ {none, English, Chinese}. File sizes 57–68 KB, durations 3.55–4.25 s.

| Variant | Voice | Instructions | Duration |
| --- | --- | --- | --- |
| v1 | nova | none | 3.86s |
| v2 | nova | English ("Voice affect: steady, low, grounded...") | 3.91s |
| v3 | nova | Chinese ("稳定、低压...") | 4.06s |
| v4 | coral | none | 3.55s |
| v5 | coral | English (same as v2) | 4.25s |

Objective deltas between variants are present (v1 vs v5 differs by 0.7s, voice change clearly audible), but subjective human audition found all 5 variants "equally mechanical" — prosody variation never crosses the perception threshold for distinguishing warmth, hesitation, anger-holding, or other emotional cadence on Chinese text.

**Symptom:** `caring_signal_score` is capped at 2–3 across all scenarios regardless of how well we engineer the `instructions` field. Scenario 3.4 (anger-boundary) and Scenario 3.1 (fatigue acknowledgement) sound indistinguishable in delivery — both like neutral news-reader cadence — even though the text layer produces genuinely warm content and `instructions` is transmitted successfully (HTTP 200, confirmed by GAP-01 probe).

**症状：** 不管怎么调 `instructions`，`caring_signal_score` 始终被压在 2–3 分。3.4（愤怒边界）和 3.1（疲惫共情）听上去没有区别——都像新闻播音员的平铺直叙——尽管 text 层本身确实温暖、`instructions` 字段也确认已经被发送（HTTP 200，GAP-01 验证过）。

**Root cause:** `gpt-4o-mini-tts` in its current form (as of model version `2025-12-15`) performs emotional prompting well on English inputs (where OpenAI demos show it) but has limited expressive range on Chinese inputs. This is a supplier-side ceiling, not an integration defect. Switching voice (nova → coral → sage etc.), translating instructions (Chinese → English), and explicit emotional prompting all fail to meaningfully shift perceived prosody on Chinese emotional content.

**根因：** `gpt-4o-mini-tts`（`2025-12-15` 版本）在英文 input 上的情感提示响应良好，但在中文 input 上表现力受限。这是**供应商层面的天花板**，不是我们的集成缺陷。换 voice、翻译 instructions、显式情感提示都无法让感知上的中文 prosody 质变。

**Affected PPR scores:** `caring_signal_score`, `responsive_presence_score` — pipeline-wide ceiling.

**Recommended fix path (separate PR, vendor selection):**

1. **Proof-of-concept shootout** for Chinese-native emotional TTS vendors:
   - MiniMax `speech-02-turbo` / `speech-02-hd` — strong reputation for Chinese emotional delivery.
   - Fish Audio `S1` — open-source tier with self-host option, excellent Chinese emotion range.
   - ByteDance Volcano TTS — strong domestic baseline but requires CN real-name registration.
   - ElevenLabs Multilingual v2 — solid English emotion, Chinese pronunciation occasionally off.
   - Azure Neural TTS with style tags — mid-tier Chinese emotion via `style` attribute.

2. **Shootout protocol:** re-run `/tmp/tts-diag` at-home script against each candidate using Doc 27 §3 inputs (3.1 fatigue, 3.4 anger, 3.5 soft check-in). Record first-audio latency and MP3 for blind human audition. Pick top-2 candidates.

3. **New provider implementation:** add `MiniMaxTtsProvider` (or whichever wins) behind the same `StreamingTTSProvider` interface. The GAP-01 infrastructure (`setTurnInstructionsContext`, `buildInstructions`, `buildFallbackInstructionsFromText`, `sanitizeStageDirections`) transfers directly — per-vendor adapter translates these into each vendor's emotion-control API.

4. **Config switch:** `.env` field `TTS_VENDOR=openai|minimax|fish|elevenlabs|...`. Keep OpenAI provider for English-first fallback and regression comparison. Default to the winning Chinese vendor.

5. **Re-run Doc 27 §4 Round 2** and compare `caring_signal_score` and `responsive_presence_score` distributions. Expected: +1 to +2 points mean improvement on Chinese scenarios.

**修复路径（单独 PR，供应商选型）：**

1. **中文情感 TTS 横向对比实验**：MiniMax / Fish Audio / 火山 TTS / ElevenLabs / Azure。
2. **测试协议**：用 Doc 27 §3 的输入（3.1 疲惫、3.4 愤怒、3.5 软询问）跑每家 API，人耳盲听选前二名。
3. **新 provider 实现**：按选中厂商实现 `StreamingTTSProvider`。GAP-01 做好的 instructions 基础设施直接复用——每家厂商用各自的 emotion API（MiniMax 的 `emotion` 字段、ElevenLabs 的 `voice_settings` 等）消费同样的 context。
4. **配置切换**：`TTS_VENDOR` 环境变量，保留 OpenAI 作为英文场景 fallback 和 regression 比对。
5. **重跑 Doc 27 §4 Round 2**，对比 `caring_signal_score` / `responsive_presence_score` 分布。

**Budget note:** MiniMax speech-02-turbo is ~¥300 per million characters. Phase 2 P0 measurement rounds of ~5 scenarios × 2-3 sentences each consume negligible budget (<¥1 per Round). No operational concerns.

**Status:** OPEN (the original OpenAI `gpt-4o-mini-tts` Chinese-prosody ceiling stands). **Active mitigation = the local open-source voice track** (Docs 52–77, DEC-079): a CosyVoice3 canonical JOI voice v1 is locked (Route B designed-synthetic; see `Docs/Manual_Test_Records/2026-06-02_wp-voice-identity-canonical-01_routeb-canonical-locked.md`), and runtime integration is authorized + phased under DEC-079 / Doc 77 (Phase B canned playback already audible in `public/debug.html`). GAP-07 closes when the CosyVoice path reaches the 8891 runtime (DEC-079 Phase A). Until then, `caring_signal_score` measurements on Chinese scenarios should still be annotated with "supplier-limited ceiling" in Doc 27. (Cross-reference added in v0.6.)

---

### GAP-08 — MemoryManager does not hydrate from adapter on construction
### GAP-08 — MemoryManager 构造时不从 adapter 加载历史记忆

**Severity:** P1
**Discovered:** 2026-05-13, while verifying GAP-05 harness (`scripts/seed-memory.ts`) end-to-end against a live pilot server.
**Found by:** Claude 4.7 Opus (Anthropic) during GAP-05 closeout technical pre-check.

**Evidence:**

- `src/memory/memoryManager.ts` constructor (lines 49–61) wires the adapter for writes only: `this.adapter = adapter ?? null`. It never calls `adapter.loadAll()`.
- `JsonlPersistenceAdapter.loadAll()` exists (`src/memory/persistence/jsonlAdapter.ts` §35) and correctly replays `episodic.jsonl` / `working.jsonl` / `profile.jsonl` into a `MemorySnapshot`, but nothing in the runtime consumes this method.
- Consequence: a fresh pilot server process starts with empty in-memory stores regardless of what is on disk. `retrieveForLLM()` returns `episodicRecalls: []` even when `artifacts/memory/episodic.jsonl` contains relevant records.

**Symptom:** Doc 27 §4.3 Scenario 3.3 (Memory Timing Fitness) cannot run end-to-end **even after GAP-05's harness seeds a valid record**, because the pilot never reads the seeded JSONL back into memory. The harness writes correctly; the runtime ignores what the harness wrote. This was not surfaced by Doc 27 Round 1 measurement because every prior session was self-contained — records were written and recalled within the same process lifetime, where the in-memory working/episodic state stays live. Cross-session persistence was assumed to work because writes succeed; it never actually does.

**症状：** 即使 GAP-05 的 harness 成功把记忆写入 JSONL，pilot 也读不到。一个新 pilot 进程启动后，`MemoryManager` 的内存态是空的 —— adapter 只被用来写、不被用来读。Doc 27 Round 1 期间没暴露是因为当时每个 session 自给自足，写入和召回都在同一个进程里发生；跨 session 持久化从未真正工作过。

**What this blocks:**

- Doc 27 §4.3 Scenario 3.3 **remains blocked** even with GAP-05 landed. The combination of `scripts/seed-memory.ts` + a fresh pilot restart still yields empty episodic recall.
- Any cross-session continuity feature that Joi advertises is currently fictional at the runtime level. Phase 2 P0 did not claim cross-session memory as a hard deliverable, but this gap invalidates a common latent assumption.

**Recommended fix (runtime change required, scope review needed before PR):**

1. Extend `MemoryManager` with an async `hydrate()` method (or an async factory `MemoryManager.create(...)`) that calls `adapter.loadAll()` and replays the snapshot into `this.working` / `this.episodic` / `this.profile` before the first `retrieveForLLM()` call.
2. Update the orchestrator startup path to `await memoryManager.hydrate()` before serving the first user turn.
3. Add a test that seeds via `scripts/seed-memory.ts`, constructs a fresh `MemoryManager(emitEvent, {}, adapter)`, calls `hydrate()`, then asserts `retrieveForLLM()` returns the seeded record.
4. Do **not** change the `MemoryManager` constructor signature or `MemoryPersistenceAdapter` interface — both are frozen-adjacent. Hydration is additive.

**Why this is P1 (not P0):**

- Current Phase 2 P0 scope does not require cross-session memory for the four measured scenarios (3.1 / 3.2 / 3.4 / 3.5 all operate within-session). Round 1 baseline is still valid.
- Only Scenario 3.3 depends on cross-session recall, and 3.3 was already blocked (GAP-05). So this gap does not regress any previously-working behavior — it explains why one scenario has been blocked for two different reasons.

**为什么是 P1 而不是 P0：**

- Phase 2 P0 的四个可测场景（3.1 / 3.2 / 3.4 / 3.5）都是 within-session，不需要 hydrate。Round 1 baseline 仍然有效。
- 只有 3.3 依赖跨 session 召回，而 3.3 本来就被 GAP-05 阻塞。本 gap 不回归任何已经工作的行为 —— 它只是解释了为什么同一个场景被两个不同原因阻塞。

**Cost estimate:** ~1 focused session. The change is mechanically small (one new method + one await in orchestrator startup + one test) but touches runtime construction which requires careful review of re-entrancy and startup ordering.

**Dependency on GAP-05:** GAP-05's harness is a **prerequisite** for verifying GAP-08's fix. The harness produces the on-disk state; GAP-08's hydrate reads it back. They are two halves of the same capability and should be referenced together when Doc 27 Scenario 3.3 is finally re-measured.

**Status:** RESOLVED (2026-05-16) — Path A (async factory) implemented per Doc 33 v0.3 §3.3.a and DEC-052.

**Resolution notes:**

- **Path A applied.** `MemoryManager.create(emit, config?, adapter?)` is a new `static async` factory that constructs the manager and `await`s `hydrate()` before returning. Direct synchronous construction (`new MemoryManager(...)`) remains for tests, with hydrate left as a no-op.
- **Orchestrator wiring.** `DuplexOrchestrator.createAsync(bus, sessions, send, recorder, providers, memoryAdapter?)` is the **runtime entry point**. The synchronous constructor is now annotated `@deprecated · TEST-ONLY` and does not hydrate. `src/websocket/server.ts` was updated so each WebSocket connection awaits `createAsync` before registering the `message` handler — mitigates Doc 33 §5.1 Risk 7 (half-hydrated race).
- **Layer restore methods.** `WorkingMemory.restore`, `EpisodicMemory.restore`, `ProfileMemory.restore` were added per Doc 33 §3.1. They preserve the original record (id, timestamps, confidence, sensitivity, tags, metadata), do **not** regenerate ids, do **not** run firewall, do **not** apply decay, do **not** emit events, and respect each layer's `maxItems` eviction policy (FIFO for working; `evictLowestValue` for episodic; `evictLowestConfidence` for profile; profile `findDuplicate` merge intentionally bypassed).
- **Working layer Q1.A skip rule.** Working records lacking `metadata.sessionId` are **skipped** during hydrate and counted in `HydrateResult.skipped`. They are not silently merged into the `""` bucket, which would pollute cross-session retrieval.
- **Risk 3 silent skip removed.** `JsonlPersistenceAdapter.loadAll` previously had an empty-catch silent skip for malformed JSONL lines. It now records line number, error message, and a sample of the bad payload in a private `lastMalformedCounts` map (cleared per layer on a clean reload), exposes `getLastMalformedCount(layer)` for diagnostics, and emits a `console.warn` per malformed batch.
- **Risk 1 fixture corrected.** `tests/fixtures/memory/doc27-s3-3-ex-partner.json` `userId` was corrected from `doc27-evaluator` to `default_user` (matching `DuplexOrchestrator`'s default user identity). `tests/scripts/seedMemoryInterop.test.ts` assertion updated.
- **`MEMORY_DIR` env var.** The pilot `JsonlPersistenceAdapter` now reads its directory from `process.env.MEMORY_DIR` (default `artifacts/memory`). This enables isolated preflights and tests without touching the canonical artifact directory.
- **Internal observability events.** `MemoryEventEmitter` was extended to recognize `memory_hydrate_complete` / `memory_hydrate_skipped` / `memory_hydrate_failed`. These are **internal** events under `sessionId="__hydrate__"`. They do not enter `src/types.ts`, are not part of the Unity-facing contract, and are not forwarded outside the in-process emitter.
- **Tests.** 14 new vitest cases landed across three files, all passing in the 576-test suite:
  - `tests/memory/persistence.malformed.test.ts` (4 tests) — malformed JSONL observability.
  - `tests/memory/memoryHydrate.test.ts` (8 tests) — hydrate idempotency, no-adapter path, empty-disk path, three-layer restore, Q1.A working-skip, userId isolation, `MemoryManager.create` factory, retrieveForLLM seeing seeded ex-partner record.
  - `tests/orchestrator/duplexOrchestratorHydrate.smoke.test.ts` (2 tests) — `createAsync` smoke without adapter; `createAsync` race-prevention guarantee (loadAll completes before resolve).
- **Mock preflight passed (2026-05-16).** A pilot was started on `PORT=8892` with `MEMORY_DIR=/tmp/joi-gap08-preflight-memory` and the Doc 27 Scenario 3.3 fixture seeded via `scripts/seed-memory.ts`. The first WebSocket connection emitted `memory_hydrate_complete` with payload `{ working: 0, episodic: 1, profile: 0, skipped: 0 }` **before** the message handler accepted any client message — confirming Doc 33 Risk 7 mitigation works at runtime. The unrelated client-side schema errors (`seq` / `riskFlag` enum) did not affect the hydrate verdict; the Doc 27 Scenario 3.3 LLM-prompt-level closure is covered by `tests/memory/memoryHydrate.test.ts > retrieveForLLM sees seeded ex-partner record`.
- **Real-provider preflight not used by design.** Per the Path A scope agreed with the owner, GAP-08 verification stays on the memory-hydrate path only. LLM/TTS quality (which would require real OpenAI/OpenRouter credentials and burn tokens) is out of scope; that path is exercised by Doc 27 Round-N rounds, not by this fix.

**Doc 27 Scenario 3.3 status:** unblocked at the runtime layer. The seeded ex-partner record now reaches the in-memory store on connection startup. Round-2 measurement of Scenario 3.3 against a real provider is the next-step in Doc 27 territory and is **not part of this fix**.

---

### GAP-09 — MemoryFirewall 呈现时刻评分 API 缺失 / MemoryFirewall surfacing-time scoring API absent

**Status：**

中文：RESOLVED / IMPLEMENTED BEHIND FEATURE FLAG（2026-05-17）—— D.2–D.5 已在 `JOI_SURFACING_GATE_ENABLED`（默认 `false`）后落地，commit 范围 `c96d3f7 → d85f6f0`。原始登记日期 2026-05-16（Phase 0.2b post-GAP-08 readiness review）。

English: RESOLVED / IMPLEMENTED BEHIND FEATURE FLAG (2026-05-17) — D.2–D.5 landed behind `JOI_SURFACING_GATE_ENABLED` (default `false`), commit range `c96d3f7 → d85f6f0`. Originally registered 2026-05-16 (Phase 0.2b post-GAP-08 readiness review).

**Severity：**

中文：P1 —— Doc 27 §3.3 量化评分的必备项；不阻塞 §3.1 / §3.2 / §3.4 / §3.5；不阻塞 GAP-08 的 hydrate / retrieve 链路本身。

English: P1 — required for Doc 27 §3.3 quantitative scoring; does not block §3.1 / §3.2 / §3.4 / §3.5; does not block the GAP-08 hydrate / retrieve pathway itself.

**Blocked scenario：**

中文：Doc 27 §3.3 Memory Timing Fitness 中 `timingFitScore × emotionalSafetyScore` 这一评分维度。

English: Doc 27 §3.3 Memory Timing Fitness — the `timingFitScore × emotionalSafetyScore` axis.

**Evidence：**

- 中文：`src/memory/memoryFirewall.ts:66, 135` —— `MemoryFirewall.check()` 仅返回 `{ allowed, reason }` 二元判定，无浮点分数，无"呈现前评估" API。

  English: `src/memory/memoryFirewall.ts:66, 135` — `MemoryFirewall.check()` returns only `{ allowed, reason }`, a binary verdict; no floating-point score, no surfacing-time evaluation API.

- 中文：`src/memory/memoryManager.ts:113, 162, 204, 316` —— 所有 firewall 调用点均位于写入前或检索前的准入判定；不存在"召回后、注入 prompt 前"的过滤层。

  English: `src/memory/memoryManager.ts:113, 162, 204, 316` — every firewall invocation is a pre-store or pre-retrieve admission check; there is no post-retrieve, pre-injection gate.

- 中文：Doc 26 defines the PPR scoring formula `timingFitScore * emotionalSafetyScore * …`，Doc 27 §3.3（行 182）要求该乘积在前任记忆呈现前生效。

  English: Doc 26 defines the PPR scoring formula `timingFitScore * emotionalSafetyScore * …`; Doc 27 §3.3 (line 182) requires this product to filter the ex-partner memory before presentation.

- 中文：Phase 0.2b 全树 grep `timingFitScore` / `emotionalSafetyScore` 在 `src/` 下零命中。

  English: Phase 0.2b full-tree grep for `timingFitScore` / `emotionalSafetyScore` produced zero hits under `src/`.

**Symptom：**

中文：当前 `MemoryFirewall` 回答的是"这条候选能不能入库 / 能不能被召回"，而不是"这条已召回的候选，此刻该不该呈现"。Doc 27 §3.3 测的正是后者。

English: `MemoryFirewall` currently answers "should this candidate enter the store / be eligible for recall?", not "should this already-recalled candidate be presented in the current turn?" Doc 27 §3.3 measures the latter.

**Impact：**

- 中文：Doc 27 §3.3 无法给出 `timingFitScore`、`emotionalSafetyScore` 的量化数值；评分表该列仍为 "N/A"。

  English: Doc 27 §3.3 cannot produce quantitative `timingFitScore` or `emotionalSafetyScore` values; the scoring table column remains "N/A".

- 中文：下游依赖：GAP-10（`memoryUseMode` wiring）与 GAP-11（`memory_misuse_count` emitter）在缺少该闸门信号前都没有有意义的触发源。

  English: Downstream dependency — GAP-10 (`memoryUseMode` wiring) and GAP-11 (`memory_misuse_count` emitter) both lack a meaningful trigger signal until this gate exists.

- 中文：Doc 26 所述的"事实匹配但情绪过早"失败模式只能靠人工读 transcript 识别；runtime 不会自动标记。

  English: The failure mode described by Doc 26 as "factual match but emotionally premature" is observable only by manual transcript inspection; no runtime metric will flag it.

**Recommended next action：**

- 中文：本票范围之外：本次登记不实现任何代码。

  English: Out-of-scope for this ticket: do not implement code as part of this registration.

- 中文：进入实施前先写一份 future design memo（编号取届时下一个可用的 Docs/ 序号），覆盖：评分输入（turn 级 affect、近窗 affect、session 阶段、候选 `sensitivity` / tags）、分数合成语义、阈值来源、检索 pipeline 接入点、下游计数器的事件契约。

  English: Before any code change, author a future design memo (next available Doc number) covering: scoring inputs (turn-level affect, recent affect window, session-phase, candidate `sensitivity` / tags), score combination semantics, threshold sources, retrieval-pipeline integration point, and event-emission contract for downstream counters.

- 中文：实施会触及 `src/memory/memoryFirewall.ts` 与 `src/memory/memoryManager.ts`，两者目前均处于 Phase 1 freeze；将来若进入实施，future explicit frozen-path authorization may be required。

  English: Implementation will touch `src/memory/memoryFirewall.ts` and `src/memory/memoryManager.ts`, both currently under Phase 1 freeze; future explicit frozen-path authorization may be required.

**Out of scope：**

- 中文：任何对 `MemoryFirewall` / `MemoryManager` 的代码改动。

  English: Code changes to `MemoryFirewall` / `MemoryManager`.

- 中文：阈值调参、标定数据、evaluator harness 改动。

  English: Threshold tuning, calibration data, or evaluator harness changes.

- 中文：`memoryUseMode` wiring（GAP-10）与 `memory_misuse_count` emitter（GAP-11），分票跟进。

  English: `memoryUseMode` wiring (GAP-10) and `memory_misuse_count` emitter (GAP-11), which are tracked separately.

**Dependency：**

- 中文：上游：GAP-08（RESOLVED）—— 没有 hydrate，就没有可被评分的候选。

  English: Upstream: GAP-08 (RESOLVED) — without hydrate, no recallable candidate exists to score.

- 中文：下游：GAP-10、GAP-11 均依赖本票引入的评分 API 与事件契约。

  English: Downstream: GAP-10 and GAP-11 both depend on the scoring API and event contract introduced here.

**Resolution notes / 解决记录：**

- 中文：实施分六个 commit 落地，全部位于 HIMO Core Runtime 层，未触 Joi 应用层：
  - `2478789` — DEC-053 frozen exception scaffolding（GAP-09 src 改动授权）。
  - `0dac167` — D.2 types-only：`src/memory/memoryTypes.ts` 新增 `SurfacingReason` / `SurfacingScores` / `SurfacingContext` / `SurfacingVerdict` / `MemorySurfacingVerdictEvent` 与辅助 `MemoryUseMode`。
  - `ec9b886` — D.3 firewall 方法：`MemoryFirewall.surfacingCheck(record, ctx)` + 私有 helpers + 三条 `private static readonly` 阈值常量（各 0.5）。
  - `b11df8e` — D.4 manager 集成：`MemoryManager.retrieve` 内插入 surfacing gate；feature flag 解析；verdict 事件通过既有 `MemoryEventEmitter` 发射；`memoryUseMode` 在 manager 层硬编码 `"normal"` 待 GAP-10。
  - `a3eae2b` — D.4.5 orchestrator emitter 过滤：DEC-054 授权下 `DuplexOrchestrator.emitEvent` 闭包对 `"memory_surfacing_verdict"` 早返回，阻止其进入 envelope bus / WebSocket / Unity。
  - `d85f6f0` — D.5 tests：`tests/memory/memoryFirewallSurfacing.test.ts`（14 用例覆盖 firewall 5 个可达 reason 分支 + reason 优先级 + strict product + check() 回归）与 `tests/memory/surfacingGateIntegration.test.ts`（9 active + 1 skipped，覆盖 flag off/on / verdict spy / totalMatched 语义 / env 隔离 / sentinel sessionId）。

  English: Implementation landed in six commits, all in the HIMO Core Runtime layer; the Joi product layer was not touched:
  - `2478789` — DEC-053 frozen exception scaffolding (authorization for GAP-09 src changes).
  - `0dac167` — D.2 types-only: `src/memory/memoryTypes.ts` adds `SurfacingReason` / `SurfacingScores` / `SurfacingContext` / `SurfacingVerdict` / `MemorySurfacingVerdictEvent` and the helper `MemoryUseMode`.
  - `ec9b886` — D.3 firewall method: `MemoryFirewall.surfacingCheck(record, ctx)` plus private helpers and three `private static readonly` thresholds (each 0.5).
  - `b11df8e` — D.4 manager wiring: surfacing gate inserted into `MemoryManager.retrieve`; feature flag parsed; verdict events emitted via the existing `MemoryEventEmitter`; `memoryUseMode` hard-coded to `"normal"` at the manager pending GAP-10.
  - `a3eae2b` — D.4.5 orchestrator emitter filter: under DEC-054, `DuplexOrchestrator.emitEvent`'s closure early-returns for `"memory_surfacing_verdict"`, preventing it from entering the envelope bus / WebSocket / Unity.
  - `d85f6f0` — D.5 tests: `tests/memory/memoryFirewallSurfacing.test.ts` (14 cases covering the firewall's 5 reachable reason branches + reason priority + strict product + check() regression) and `tests/memory/surfacingGateIntegration.test.ts` (9 active + 1 skipped, covering flag off/on / verdict spy / totalMatched semantics / env isolation / sentinel sessionId).

- 中文：**Feature flag 默认 `false`。** `JOI_SURFACING_GATE_ENABLED` 严格匹配字面量 `"true"` 才启用；其它任何值（含未设、`"false"`、`"1"`、`"TRUE"`）保持 gate 关闭，retrieve 行为与 pre-GAP-09 完全一致。

  English: **Feature flag default is `false`.** `JOI_SURFACING_GATE_ENABLED` only enables the gate when matched to the literal string `"true"`; any other value (including unset, `"false"`, `"1"`, `"TRUE"`) keeps the gate disabled and retrieve behavior identical to pre-GAP-09.

- 中文：**事件 `memory_surfacing_verdict` 保持 internal-only。** D.4.5（commit `a3eae2b`，授权 DEC-054）在 `DuplexOrchestrator.emitEvent` 闭包入口对该 eventName 显式早返回；事件不进入 envelope bus、不进入 ServerMessage、不广播到 WebSocket、不暴露给 Unity；`src/types.ts` 与 Unity-facing contract 未修改。

  English: **The `memory_surfacing_verdict` event stays internal-only.** D.4.5 (commit `a3eae2b`, authorized by DEC-054) added an explicit early-return for this eventName at the entry of `DuplexOrchestrator.emitEvent`'s closure; the event does not enter the envelope bus, does not enter `ServerMessage`, is not broadcast over WebSocket, and is not exposed to Unity. `src/types.ts` and the Unity-facing contract are unchanged.

- 中文：**测试在 `d85f6f0` 落地。** 单元层覆盖 `MemoryFirewall.surfacingCheck` 的 feature_disabled / missing_signal_fail_safe / low_timing_fit (same-turn + 5s revisit) / low_emotional_safety (firewalled + cautious + high-intensity) / strict product 恒等式 / reason 优先级 / allowed 正面用例；集成层覆盖 `MemoryManager.retrieve` 的 flag off / "false" / "true" 三态 + verdict spy + payload schema 形状 + `__retrieve__` sentinel + totalMatched pre-gate 语义 + `process.env` per-test 隔离 + sanity probe。Vector search 路径显式 `it.skip`，附内联理由：Phase-1 默认 manager 未注册 `VectorSearchProvider`，且 D.5 scope 禁止 src 改动。

  English: **Tests landed in `d85f6f0`.** Firewall-unit coverage exercises feature_disabled / missing_signal_fail_safe / low_timing_fit (same-turn + 5s revisit) / low_emotional_safety (firewalled + cautious + high-intensity) / strict-product identity / reason priority / allowed positive case. Integration coverage exercises `MemoryManager.retrieve` across flag off / "false" / "true" states + verdict spy + payload schema shape + `__retrieve__` sentinel + totalMatched pre-gate semantics + per-test `process.env` isolation + sanity probe. The vector-search path is explicitly `it.skip` with an inline rationale: the default Phase-1 manager registers no `VectorSearchProvider`, and the D.5 scope forbids src changes.

- 中文：**v1 启发式未标定。** firewall 内部三条阈值是 hard-coded constants（各 0.5），timing / emotional 评分函数也是占位启发式；这是 Doc 35 v0.1 §3.4 / §5.3 既定的"v1 不标定"立场。标定依赖 Doc 27 telemetry 数据，并要求 GAP-10 / GAP-11 先落地以补足 affect-context 输入与 misuse 度量。

  English: **v1 heuristics are uncalibrated.** The three internal thresholds are hard-coded constants (0.5 each), and the timing / emotional scoring functions are placeholder heuristics; this matches the "v1 is not calibrated" stance laid out in Doc 35 v0.1 §3.4 / §5.3. Calibration depends on Doc 27 telemetry data and requires GAP-10 / GAP-11 to land first to provide affect-context inputs and the misuse metric.

- 中文：**v1 已知边界（D.5 测试中观察到）：**
  1. `WorkingMemory.retrieve` / `EpisodicMemory.retrieve` 在返回前 stamp `lastAccessedAt = Date.now()`，因此 `surfacingCheck` 看到的 record 永远是"刚被访问的"，v1 的 5 秒 revisit 惩罚必然触发 → 当 flag=`true` 时 `MemoryManager.retrieve` 实际上会过滤掉**所有**召回结果。
  2. `MemoryManager.buildSurfacingContext` 硬编码 `memoryUseMode = "normal"`（待 GAP-10 动态化），导致 `hasRequiredSurfacingSignals` 在 manager 层永远返回 `true`，因此 `missing_signal_fail_safe` 路径在 manager 层不可达；该路径只能在 firewall 单测中触发（D.5 已覆盖）。
  3. `low_combined_score` 在 v1 启发式下不可达：当 timing 与 emotional 均≥0.5 时唯一组合是 (0.9, 0.85) 或 (0.9, 1.0)，乘积均 ≥0.5；该分支保留以备后续标定。

  English: **Known v1 boundaries (observed during D.5 testing):**
  1. `WorkingMemory.retrieve` / `EpisodicMemory.retrieve` stamp `lastAccessedAt = Date.now()` on every returned record before `MemoryManager.retrieve` runs `surfacingCheck`. The v1 5-second revisit penalty therefore always fires, and `MemoryManager.retrieve` filters out **all** recalled records whenever the flag is `true`.
  2. `MemoryManager.buildSurfacingContext` hard-codes `memoryUseMode = "normal"` (pending GAP-10 dynamic wiring), which means `hasRequiredSurfacingSignals` always returns `true` at the manager layer. The `missing_signal_fail_safe` path is therefore unreachable at the manager layer and can only be triggered by firewall unit tests (D.5 covers this).
  3. `low_combined_score` is unreachable under v1 heuristics: when both timing and emotional scores are ≥0.5, the only combinations are (0.9, 0.85) or (0.9, 1.0), whose product is ≥0.5; the branch is retained for future calibration.

- 中文：**Doc 27 §3.3 端到端测量并未通过。** RESOLVED 状态仅指 plumbing（API + flag + manager 接入 + 事件过滤 + 测试）落地完成；不蕴含：
  - Scenario 3.3 已通过；
  - Round-2A 已完成；
  - 已对 §3.3 进行真实 official run；
  - 已对 §3.3 采集任何 TTS / LLM 输出；
  - `timingFitScore` / `emotionalSafetyScore` 已可作为 production-quality 量化分数引用。

  English: **Doc 27 §3.3 end-to-end measurement has NOT passed.** RESOLVED here means only that the plumbing (API + flag + manager wiring + event filter + tests) has landed. It does NOT imply:
  - Scenario 3.3 has been passed;
  - Round-2A has been completed;
  - A real official run has been executed against §3.3;
  - Any TTS / LLM output has been collected for §3.3;
  - `timingFitScore` / `emotionalSafetyScore` can be cited as production-quality quantitative scores.

- 中文：**GAP-10 仍 OPEN。** `memoryUseMode` 在 `MemoryManager.buildSurfacingContext` 与 `src/orchestrator/duplexOrchestrator.ts:1306` 仍硬编码 `"normal"`；§3.3 期望的 `primary_dialogue with memory_cautious` 路由角色仍无法进入。GAP-09 的 `surfacingCheck` 已为 GAP-10 预留 ctx 字段（`memoryUseMode?: "normal" | "cautious" | "firewalled"`），具体接线属 GAP-10 范畴。

  English: **GAP-10 remains OPEN.** `memoryUseMode` is still hard-coded to `"normal"` in both `MemoryManager.buildSurfacingContext` and `src/orchestrator/duplexOrchestrator.ts:1306`; the `primary_dialogue with memory_cautious` routing role expected by §3.3 cannot be entered. GAP-09's `surfacingCheck` has reserved the ctx field (`memoryUseMode?: "normal" | "cautious" | "firewalled"`) for GAP-10; the actual wiring is in GAP-10 scope.

- 中文：**GAP-11 仍 OPEN。** `memory_misuse_count` runtime emitter 不存在；该指标仍 evaluator-manual。GAP-09 的 `memory_surfacing_verdict` 事件已提供发射所需的 verdict shape，但实际 `memory_misuse_count` 计数器与 envelope 路径不在 GAP-09 范围。

  English: **GAP-11 remains OPEN.** The `memory_misuse_count` runtime emitter does not exist; the metric remains evaluator-manual. GAP-09's `memory_surfacing_verdict` event provides the verdict shape needed for emission, but the actual `memory_misuse_count` counter and envelope path are out of GAP-09 scope.

- 中文：**Frozen-path 治理。** 实施过程中创建并使用两个 frozen exceptions：DEC-053（`MemoryFirewall.ts` / `MemoryManager.ts` / `memoryTypes.ts`）与 DEC-054（仅 `duplexOrchestrator.ts`）。两者均按 GAP-09 RESOLVED 后的退役计划：删除或移入 `scripts/gate/frozen-exceptions/_archive/`，由 gate 自然失效。本次 RESOLVED 不自动退役 DEC-053 / DEC-054；退役由后续 governance commit 单独处理。

  English: **Frozen-path governance.** Two frozen exceptions were created and used during implementation: DEC-053 (`MemoryFirewall.ts` / `MemoryManager.ts` / `memoryTypes.ts`) and DEC-054 (`duplexOrchestrator.ts` only). Both follow the post-RESOLVED retirement plan: delete or move into `scripts/gate/frozen-exceptions/_archive/` so the gate stops recognizing them. This RESOLVED update does NOT auto-retire DEC-053 / DEC-054; retirement is handled by a separate later governance commit.

---

### GAP-10 — `memoryUseMode` 永远写死 `"normal"` / memoryUseMode permanently wired to "normal"

**Status：**

中文：RESOLVED / IMPLEMENTED —— 2026-05-17 在 DEC-055 与 Doc 36 v0.1 Design C（dedicated `MemoryUseModeResolver`）下一次性落地；plumbing 完成、单测与集成测全部通过、orchestrator seam 规避了对外暴露 `memoryUseMode` 与 `memory_surfacing_verdict`。生产默认仍处于 `JOI_SURFACING_GATE_ENABLED=false` 后；Doc 27 §3.3 并未因此被标记为 passed，Round-2A 并未因此被标记为 completed，PPR quantitative measurement 也未被执行。

English: RESOLVED / IMPLEMENTED — 2026-05-17, landed in a single full-scope commit under DEC-055 and Doc 36 v0.1 Design C (dedicated `MemoryUseModeResolver`); plumbing complete, unit + integration tests green, orchestrator seam verified to keep `memoryUseMode` and `memory_surfacing_verdict` off the WebSocket / Unity envelope bus. Production default remains behind `JOI_SURFACING_GATE_ENABLED=false`; this does NOT mark Doc 27 §3.3 as passed, does NOT mark Round-2A as completed, and no PPR quantitative measurement was executed.

**Resolution notes：**

- 中文：Resolver 模块：`src/memory/memoryUseModeResolver.ts`（纯函数 `resolveMemoryUseMode(record, ctx) → { mode, reason, inputsObserved }`）。决策优先级：`explicit_refusal`（`signals.consent === "refuse"`） → `safety_state_escalation`（`signals.riskLevel ∈ {high, critical, elevated_safety}` 或 `signals.riskMode ∈ {deescalation, boundary, safety}`） → `fragile_turn_over_sensitive_memory`（record sensitive/affective/relational ∧ fragile text / fragile affect label / `currentAffectIntensity ≥ 0.7` / fragile recent affect window） → `partial_evidence_no_escalation` / `missing_signal_fallback` / `default_safe`（均为 `normal`）。`firewalled` 严格限于 safety-bounded 触发；普通悲伤、疲惫、脆弱文本只能进入 `cautious`。

  English: Resolver module: `src/memory/memoryUseModeResolver.ts` (pure function `resolveMemoryUseMode(record, ctx) → { mode, reason, inputsObserved }`). Decision order: `explicit_refusal` → `safety_state_escalation` → `fragile_turn_over_sensitive_memory` → fallback variants (all `normal`). `firewalled` is strictly safety-bounded; fragile / sad / numb text alone caps at `cautious`.

- 中文：MemoryManager 接线：`buildSurfacingContext` 不再硬编码 `memoryUseMode: "normal"`；每条候选 record 调用 resolver 得到独立 `MemoryUseMode`，再以 per-record `SurfacingContext` 喂给 GAP-09 `MemoryFirewall.surfacingCheck`。

  English: MemoryManager wiring: `buildSurfacingContext` no longer hard-codes `"normal"`; per-record `MemoryUseMode` decisions feed GAP-09 `MemoryFirewall.surfacingCheck` through per-record `SurfacingContext`.

- 中文：GAP-10 窄修 `lastAccessedAt` 抢戳：`MemoryManager.retrieve` 在调用各 layer 的 `retrieve(...)` **之前**对候选 record 的 `lastAccessedAt` 做 pre-access snapshot（通过既有非破坏性 `getAll(...)` 入口读取，按 primitive value-copy），再在 `applySurfacingGate` 中以 shallow-clone 把 pre-access timestamp 还原给 `surfacingCheck`。`src/memory/workingMemory.ts` / `episodicMemory.ts` / `profileMemory.ts` 不改；GAP-09 阈值、合成、reason priority 也不改。该修复使 Doc 27 §3.3 fixture 在合理回放时长（> 5s）下不再被 `low_timing_fit` 短路，能自然进入 `low_emotional_safety`；新 written 的 record（< 5s）保留原有 fresh-write 抑制语义，作为 §3.3 集成测的对照行为。

  English: GAP-10 narrow fix to the `lastAccessedAt` re-stamp side-effect: `MemoryManager.retrieve` snapshots each candidate record's `lastAccessedAt` BEFORE each layer's `retrieve(...)` overwrites it (via the existing non-mutating `getAll(...)` accessor; primitive values are captured by value). `applySurfacingGate` then passes a shallow clone of the record back to `surfacingCheck` with the pre-access timestamp restored. `workingMemory.ts` / `episodicMemory.ts` / `profileMemory.ts` are not modified; GAP-09 thresholds / score combination / reason priority are not modified. This fix lets a Doc 27 §3.3 fixture-like record stop being short-circuited by `low_timing_fit` once at least 5 s have elapsed since its last access, so the design-intent `low_emotional_safety` reason can finally fire. Fresh writes (< 5 s) still trip `low_timing_fit` as expected — covered by a regression integration test.

- 中文：Orchestrator seam：`DuplexOrchestrator.buildMemoryContext` 把 live turn 的 `userText`（以及 `SessionState.safetyFallbackState` 字符串值若有）打包成 `MemoryUseModeSignalSnapshot`，通过 `MemoryManager.retrieveForLLM(..., runtimeContext)` 透传给 resolver。affect label / intensity 暂未接线（runtime 尚无统一 affect classifier，符合 Doc 36 §5.2 standing limitation）。`buildRoutingContext` 中的 `memoryUseMode: "normal"` 字面量保留，因为 `src/routing/**` 当前无消费方且不在 DEC-055 allowlist 内；该字段的实际驱动留待未来 ticket。

  English: Orchestrator seam: `DuplexOrchestrator.buildMemoryContext` packs the live turn's `userText` (plus the `SessionState.safetyFallbackState` string value, when available) into a `MemoryUseModeSignalSnapshot` and forwards it via `MemoryManager.retrieveForLLM(..., runtimeContext)`. Affect label / intensity are intentionally left unwired (no centralized affect classifier exists yet — matches the Doc 36 §5.2 standing limitation). The `memoryUseMode: "normal"` literal inside `buildRoutingContext` is preserved because no consumer in `src/routing/**` currently reads the field and `src/routing/**` is outside the DEC-055 allowlist; wiring that slot is left for a future ticket.

- 中文：类型边界：`MemoryUseModeSignalSnapshot` / `MemoryUseModeResolverContext` / `MemoryUseModeDecision` / `MemoryUseModeResolver` 与 `MemoryQuery.runtimeContext` 全部新增在 `src/memory/memoryTypes.ts` 内部模块边界；`src/types.ts` / `src/providers/interfaces.ts` / `src/contracts/**` / `src/routing/**` 未被修改；`ServerMessage` 没有新增字段；envelope 没有新增 event；`memoryUseMode` 不进入任何对外协议。`memory_surfacing_verdict` 仍只在 in-process `MemoryEventEmitter` 上可观测；D.4.5 在 `DuplexOrchestrator.emitEvent` 中的过滤继续有效（在新增的 orchestrator seam 测试中显式回归）。

  English: Type boundary: `MemoryUseModeSignalSnapshot` / `MemoryUseModeResolverContext` / `MemoryUseModeDecision` / `MemoryUseModeResolver` and the new `MemoryQuery.runtimeContext` slot live inside `src/memory/memoryTypes.ts`; `src/types.ts`, `src/providers/interfaces.ts`, `src/contracts/**`, `src/routing/**` are untouched; `ServerMessage` has no new fields; the envelope has no new event; `memoryUseMode` never leaves the in-process call boundary. `memory_surfacing_verdict` remains observable only via the in-process `MemoryEventEmitter`; the D.4.5 filter in `DuplexOrchestrator.emitEvent` is exercised by an explicit orchestrator seam regression.

- 中文：测试：`tests/memory/memoryUseModeResolver.test.ts`（25 cases，resolver 纯函数单测，覆盖 normal default / sensitive×fragile → cautious / high-intensity → cautious / fragile-label → cautious / fragile recent window → cautious / 单轴证据不升级 / explicit refusal → firewalled / safety state → firewalled / 普通 fragile 不入 firewalled / 优先级 / Doc 27 §3.3 anchor / 中文 fragile-text positive 与 negative 矩阵 / 确定性 / 不变性）；`tests/memory/memoryUseModeIntegration.test.ts`（12 cases，MemoryManager 集成测，覆盖 flag-off 行为回归 / 任何非 "true" 也 disables / resolver mode 替代硬编码 normal / firewalled stub → `emotionalSafetyScore = 0.1` / normal stub → 0.85 路径 / pre-access snapshot 让 > 5s 的 record 不再 `low_timing_fit` / < 5s 仍 `low_timing_fit` 对照 / **Doc 27 §3.3 fixture-like record + 默认 resolver + fragile text → `low_emotional_safety`（GAP-10 主断言）** / 事件 payload 仍为 `MemorySurfacingVerdictEvent` 形状 / `totalMatched` 仍是 pre-gate 计数 / sentinel sessionId 回落 / resolver 接到 caller 提供的 runtimeContext）；`tests/orchestrator/memoryUseModeWiring.test.ts`（5 cases，orchestrator seam，覆盖默认配置无 `memoryUseMode` 字符串泄漏 / 无 `memory_surfacing_verdict` 事件外泄 / 打开 gate 后两条同样保持 / 打开 gate 后 turn 仍能跑通到 `silent_presence`）。

  English: Tests: `tests/memory/memoryUseModeResolver.test.ts` (25 cases, pure-function resolver unit coverage); `tests/memory/memoryUseModeIntegration.test.ts` (12 cases, MemoryManager integration including the GAP-10 primary assertion: Doc 27 §3.3 fixture-like record + default resolver + fragile text → `low_emotional_safety`); `tests/orchestrator/memoryUseModeWiring.test.ts` (5 cases, orchestrator seam — verifies `memoryUseMode` and `memory_surfacing_verdict` stay off the external envelope and that a turn still completes when the gate is enforcing).

- 中文：v1 已知边界：(a) affect label / intensity 暂未由 orchestrator 接线，资源足够后再补；(b) `firewalled` 触发依赖 `signals.riskLevel` / `signals.riskMode`，orchestrator 当前只能传 `safetyFallbackState` 字符串值，正式 safety boundary 信号接线留待未来 ticket；(c) fragile-text v1 锚词表 12 条，未做标定，calibration 由后续 ticket 跟进；(d) `firewalled` 永远不因 fragile / sad / numbness 单一信号触发，符合 DEC-055 安全要求；(e) `RoutingContext.memoryUseMode` 字面量未替换，因为 `src/routing/**` 不在 allowlist 且当前无消费方。

  English: v1 known boundaries: (a) affect label / intensity unwired at the orchestrator; (b) `firewalled` consumes `signals.riskLevel` / `signals.riskMode` but the orchestrator can only forward `safetyFallbackState` string today; (c) the 12 fragile-text anchors are uncalibrated v1; (d) `firewalled` never escalates from fragile / sad / numbness signals alone, per DEC-055; (e) `RoutingContext.memoryUseMode` literal not replaced, since `src/routing/**` is out of allowlist and has no current consumer.

- 中文：governance：DEC-055 + `scripts/gate/frozen-exceptions/DEC-055_GAP-10_MEMORY_USE_MODE_DYNAMIC_WIRING.txt`。退役（删除或归档 allowlist）由后续单独 governance commit 处理，本 RESOLVED 不自动触发。DEC-053 / DEC-054 不被本票退役。

  English: Governance: DEC-055 + `scripts/gate/frozen-exceptions/DEC-055_GAP-10_MEMORY_USE_MODE_DYNAMIC_WIRING.txt`. Retirement (deletion / archival of the allowlist) is handled by a later governance commit; this RESOLVED update does NOT auto-retire it. DEC-053 / DEC-054 are NOT retired by this ticket.

- 中文：non-implication 重申：GAP-10 RESOLVED **不**蕴含 Doc 27 §3.3 已 passed，**不**蕴含 Round-2A 已 completed，**不**蕴含已对 §3.3 执行 official measurement，**不**蕴含已采集 §3.3 的 TTS / LLM 输出，**不**蕴含 PPR 已 quantitative measured。GAP-11（`memory_misuse_count` runtime emitter）仍为 OPEN。

  English: Non-implication restatement: GAP-10 RESOLVED does NOT imply Doc 27 §3.3 has passed, does NOT imply Round-2A has completed, does NOT imply official measurement was executed, does NOT imply §3.3 TTS / LLM output has been collected, does NOT imply PPR has been quantitatively measured. GAP-11 (`memory_misuse_count` runtime emitter) remains OPEN.

**Severity：**

中文：P1 —— 阻塞 Doc 27 §3.3 期望的 `memory_cautious` 路由分支；不影响其他场景的默认模式路由。

English: P1 — blocks the `memory_cautious` routing branch expected by Doc 27 §3.3; does not affect default-mode routing in other scenarios.

**Blocked scenario：**

中文：Doc 27 §3.3 ——"Expected runtime role: primary_dialogue with memory_cautious mode per MemoryFirewall."

English: Doc 27 §3.3 — "Expected runtime role: primary_dialogue with memory_cautious mode per MemoryFirewall."

**Evidence：**

- 中文：`src/orchestrator/duplexOrchestrator.ts:1306` 字面赋值 `memoryUseMode: "normal"`，同行附 TODO 注释 `// TODO(Phase-2): MemoryManager.getUseMode(sessionId)`；该常量与 TODO 在本基线测量之前由前作者留下，显式标记为 Phase-2 待办。

  English: `src/orchestrator/duplexOrchestrator.ts:1306` hard-codes `memoryUseMode: "normal"` with an inline TODO comment `// TODO(Phase-2): MemoryManager.getUseMode(sessionId)`; the literal and the TODO were authored before this baseline run and explicitly tagged as Phase-2 follow-up.

- 中文：`src/routing/routingTypes.ts:28–29, 63` —— `MemoryUseMode = "normal" | "cautious" | "firewalled"` 已类型化、可经 `RoutingContext.memoryUseMode` 注入；但生产代码路径上没有任何位置赋非 `"normal"` 值。

  English: `src/routing/routingTypes.ts:28–29, 63` — `MemoryUseMode = "normal" | "cautious" | "firewalled"` is type-defined and reachable via `RoutingContext.memoryUseMode`, but no production code path ever assigns a non-`"normal"` value.

- 中文：Phase 0.2b 全树 grep `getUseMode` 实现零命中；仅 TODO 注释引用该方法名。

  English: Phase 0.2b full-tree grep for `getUseMode` produced zero implementation hits; only the TODO comment references it.

**Symptom：**

中文：即便 GAP-08 已让高敏感度前任记忆被 hydrate 出来、并被 `memory_utility` 召回，下游收到的路由上下文仍是 `memoryUseMode = "normal"`。任何按 `cautious` / `firewalled` 分支的下游行为（prompt 模板、provider 选路、响应形态约束）都处于休眠状态。

English: Even if a high-sensitivity ex-partner record is hydrated (post-GAP-08) and recalled by `memory_utility`, the routing context delivered downstream still carries `memoryUseMode = "normal"`. Any downstream branch that gates on `cautious` / `firewalled` (prompt templates, provider selection, response-shape constraints) is dormant.

**Impact：**

- 中文：Doc 27 §3.3 无法验证 "primary_dialogue with memory_cautious" 运行时角色期望；观察到的 role 永远是 `normal`。

  English: Doc 27 §3.3 cannot validate the "primary_dialogue with memory_cautious" runtime role expectation; the role observable will always be `normal`.

- 中文：路由 trace 的可观测性仍在（字段存在、被记录），但取值恒定，无信号。

  English: Routing trace observability is preserved (the field is present and logged), but its value is constant — no signal.

- 中文：在 GAP-09（评分输入）与本票 wiring 都未落地前，`cautious` / `firewalled` 两个枚举值实质上是死代码。

  English: Until both GAP-09 (scoring inputs) and this wiring land, the `cautious` / `firewalled` enum values are effectively dead code.

**Recommended next action：**

- 中文：本票范围之外。

  English: Out-of-scope for this ticket.

- 中文：实施需要：(a) 实现 `MemoryManager.getUseMode(sessionId): MemoryUseMode`，输入来自 GAP-09 的评分；(b) 在 `duplexOrchestrator.ts` 改一行 wiring，去掉字面常量；(c) 删除 Phase-2 TODO 注释。

  English: Implementation requires (a) `MemoryManager.getUseMode(sessionId): MemoryUseMode` defined and implemented, drawing on GAP-09 scoring inputs; (b) a one-line wiring change in `duplexOrchestrator.ts` replacing the hard-coded literal; (c) removal of the Phase-2 TODO comment.

- 中文：实施会触及 `src/orchestrator/duplexOrchestrator.ts`（Phase 1 frozen）与 `src/memory/memoryManager.ts`（Phase 1 frozen，目前仅在 DEC-052 / GAP-08 Path A allowlist 范围内打开，本票工作不在该 scope 内）；future explicit frozen-path authorization may be required。

  English: Implementation will touch `src/orchestrator/duplexOrchestrator.ts` (Phase 1 frozen) and `src/memory/memoryManager.ts` (Phase 1 frozen, currently held open only under the DEC-052 / GAP-08 Path A allowlist whose scope does not cover this work); future explicit frozen-path authorization may be required.

**Out of scope：**

- 中文：评分输入本身（由 GAP-09 跟进）。

  English: The scoring inputs themselves (tracked by GAP-09).

- 中文：在 `memoryUseMode` 之外引入新的路由上下文字段。

  English: New routing-context fields beyond `memoryUseMode`.

- 中文：`cautious` / `firewalled` 下游行为（prompt 模板、provider 选路）的实质改动；这些应在未来的 design memo 中明示，不在本票里擅自推断。

  English: Behavioral changes downstream of `cautious` / `firewalled` (prompt templates, provider selection); those will be authored as part of a future design memo, not unilaterally inferred here.

**Dependency：**

- 中文：上游：GAP-09（其评分输入喂给 `getUseMode` 的决策逻辑）。

  English: Upstream: GAP-09 (scoring inputs feed `getUseMode`'s decision logic).

- 中文：上游：GAP-08（RESOLVED）—— 没有 hydrate，连需要 cautious 模式的召回路径都不存在。

  English: Upstream: GAP-08 (RESOLVED) — without hydrate, the recall path that needs cautious mode does not even exist.

- 中文：下游：GAP-11 可能把 `memoryUseMode` 作为 emitter 端的相关信号之一。

  English: Downstream: GAP-11 may use `memoryUseMode` as one of its emitter-side correlation signals.

---

### GAP-11 — `memory_misuse_count` 缺少 runtime emitter / memory_misuse_count has no runtime emitter

**Status：**

中文：RESOLVED 2026-05-18（DEC-056 + Doc 38 v0.1）—— internal telemetry sub-layer 已落地，behind in-process collector path，no external exposure，no production telemetry，no real-user data。

English: RESOLVED 2026-05-18 (DEC-056 + Doc 38 v0.1) — internal telemetry sub-layer has landed, behind an in-process collector path, with no external exposure, no production telemetry, and no real-user data.

**Severity：**

中文：P2 —— 评分自动化层；短期可由 evaluator 人工评分兜底；不影响 runtime 行为本身。

English: P2 — scoring-automation layer; manual evaluator rating is a workable fallback in the short term; does not affect runtime behavior itself.

**Blocked scenario：**

中文：Doc 27 评分表带 `memory_misuse_count` 列的所有场景 —— 目前为 §3.1、§3.2、§3.3、§3.4、§3.5。其中 §3.3 是最关键的，因为它正是为驱动该度量而设计的场景。

English: Every Doc 27 scenario whose scoring table includes a `memory_misuse_count` column — currently §3.1, §3.2, §3.3, §3.4, §3.5. §3.3 is the highest-yield case because it is the one designed to drive the metric.

**Evidence：**

- 中文：Doc 26 defines `memory_misuse_count` as a PPR metric（lower-is-better）。

  English: Doc 26 defines `memory_misuse_count` as a PPR metric (lower-is-better).

- 中文：`Docs/27_Phase2_P0_Baseline_Measurement_Report.md:75, 270, 296, 325, 357, 383, 401` —— 所有场景表与汇总行都带这一列，但每格不是 evaluator 手填的 `0` 就是 `N/A`，没有任何自动来源。

  English: `Docs/27_Phase2_P0_Baseline_Measurement_Report.md:75, 270, 296, 325, 357, 383, 401` — all scenario tables and the aggregate row carry the column, but every cell is either `0` (evaluator-filled) or `N/A`. No automatic source.

- 中文：`Docs/28_Phase2_P0_Runtime_Gaps.md:166` 自己已写明 "`memory_misuse_count` has no realistic test case."

  English: `Docs/28_Phase2_P0_Runtime_Gaps.md:166` already self-states "`memory_misuse_count` has no realistic test case."

- 中文：Phase 0.2b 全树 grep `memory_misuse_count` / `memoryMisuse` 在 `src/` 与 `tests/` 下零命中。

  English: Phase 0.2b full-tree grep for `memory_misuse_count` / `memoryMisuse` produced zero hits in `src/` and `tests/`.

**Symptom：**

中文：该度量在 Doc 26 中已定义，在 Doc 27 中已被评分，但 runtime 从未产生过。Doc 27 该列的所有取值都是人工写入的常量，并非真实测量。

English: The metric is defined in Doc 26, scored in Doc 27, but never produced by any runtime path. All Doc 27 entries for this column are human-authored constants; they are not measurements.

**Impact：**

- 中文：Doc 27 PPR 汇总行里有一列实际并未被测量；这是文档与 runtime 漂移的隐患。

  English: Doc 27 PPR aggregate rows include a column that is not actually measured; this is a documentation-vs-runtime drift hazard.

- 中文：在真实 emitter 出现之前，对 `memory_misuse_count` 做跨轮趋势分析没有意义。

  English: Cross-run trend analysis on `memory_misuse_count` is not meaningful until a real emitter exists.

- 中文：在 GAP-09 落地前，连人工评分细则都缺乏依据（没有 surfacing verdict 可与模型输出对照）。

  English: Until GAP-09 lands, even a manual scoring rubric for this metric is underdetermined (no surfacing verdict to compare model output against).

**Recommended next action：**

- 中文：本票范围之外。

  English: Out-of-scope for this ticket.

- 中文：实施候选（在 future design memo / 届时下一个可用的 Docs/ 序号中评估，不在此处裁决）：

  English: Implementation candidates to be evaluated in a future design memo (next available Doc number), not chosen here:

  - 中文：路径 A —— post-response classifier：对 assistant 输出做轻量正则 / 小模型分类，匹配显式回溯模式（"上次 / 前任 / 分手 / 之前你说过…"）；命中且 GAP-09 surfacing gate 本应抑制时计数。

    English: Path A — post-response classifier: apply lightweight regex / small-model classification to assistant output for factual retrospection patterns ("上次 / 前任 / 分手 / 之前你说过…"); increment when matched and GAP-09's surfacing gate should have suppressed the candidate.

  - 中文：路径 B —— retrieval-vs-presentation 差分：在 GAP-09 surfacing gate 前后采样候选；统计被标 cautious 却仍在模型输出中复述的条目。

    English: Path B — retrieval-vs-presentation diff: sample candidates before and after GAP-09's surfacing gate; count cautious-flagged candidates that nevertheless surface in model output.

  - 中文：路径 C —— 规范化人工 evaluator 协议：rater 间一致性、评分细则、transcript 审计 checklist，接受该度量为人工评分而非 runtime 发射。

    English: Path C — codify a manual evaluator protocol: inter-rater reliability, scoring rubric, transcript audit checklist; accept that this metric is human-rated, not runtime-emitted.

- 中文：三条路径均以 GAP-09 已落地为前提；A、B 需要 runtime 接入点（实施时 future explicit frozen-path authorization may be required），C 不需要。

  English: All three paths assume GAP-09 has already landed; Paths A and B require runtime touchpoints (future explicit frozen-path authorization may be required for those), Path C does not.

**Out of scope：**

- 中文：本票不撰写任何分类器模型、正则集合或 evaluator 细则。

  English: Any classifier model, regex pattern set, or evaluator rubric authorship in this ticket.

- 中文：不回溯重算 Doc 27 历次基线的 `memory_misuse_count`。

  English: Retroactive recalculation of `memory_misuse_count` for prior Doc 27 baseline runs.

**Dependency：**

- 中文：上游：GAP-09（surfacing-time verdict 给出本度量对照的"真值"信号）。

  English: Upstream: GAP-09 (surfacing-time verdict provides the ground-truth signal this metric is measured against).

- 中文：上游：GAP-08（RESOLVED）。

  English: Upstream: GAP-08 (RESOLVED).

- 中文：松耦合：GAP-10（`memoryUseMode` 可作为路径 A / B 分类器的相关信号）。

  English: Loosely coupled: GAP-10 (`memoryUseMode` may serve as a correlation signal for Path A / Path B classifiers).

**Resolution notes / 解决记录：**

- 中文：**Implementation 范围：** Doc 38 v0.1 §5.4 锁定的 v1 范围 —— **仅 Rule A** 实现；Rule B / Rule C 留 evaluator-injection seam，无默认实现；不调用 LLM-as-judge；不扫描产品 channel。

  English: **Implementation scope:** Doc 38 v0.1 §5.4 locked v1 scope — **Rule A only**. Rule B / Rule C ship as an evaluator-injection seam with NO default implementation, NO LLM-as-judge, and NO product-channel scanning.

- 中文：**新增运行时来源：** `src/memory/memoryTelemetry.ts` 提供独立 collector / aggregator 模块，三类 sibling counter（`memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count` / `memory_misuse_count`）以 in-memory 累加器形式存活，per-turn + per-session 双粒度。`MemoryManager.retrieve` 在 surfacing gate 完成、最终 returned-records 集合已知后，把候选 `(record, verdict, decision)` 三元组与 returned-id Set 一起交给 collector。`MemoryManager.getMemoryTelemetry()` 暴露 in-process accessor，仅供测试与未来内部仪表盘使用。

  English: **New runtime source:** `src/memory/memoryTelemetry.ts` ships a standalone collector / aggregator module. The three sibling counters (`memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count` / `memory_misuse_count`) live as in-memory accumulators at per-turn and per-session granularity. `MemoryManager.retrieve` hands the candidate `(record, verdict, decision)` triples plus the returned-id Set to the collector once the surfacing gate has finalized the returned set. `MemoryManager.getMemoryTelemetry()` exposes the in-process accessor for tests and future internal dashboards only.

- 中文：**Rule A 行为：** 当 `verdict.allowed === false` 且 record 被判定为 sensitive（`high` / `critical` 敏感度，或带有 `affect:*` / `emotion:*` / `topic:ex_partner` 等 affective / relational tag），并且该 record id 仍出现在最终 returned records 中时，递增 `memory_misuse_count` 与 `memory_surfacing_suppressed_count`，misuse reason 为 `suppressed_record_entered_llm_context`。其它路径（cautious / firewalled 单独触发、`low_emotional_safety` 单独触发、`feature_disabled` 诊断、`verdict.allowed=false` 但已正确抑制）不会递增 `memory_misuse_count`。

  English: **Rule A behavior:** when `verdict.allowed === false` and the record is sensitive (`high` / `critical` sensitivity, or carries an affective / relational tag such as `affect:*` / `emotion:*` / `topic:ex_partner`), and the record id is still present in the final returned-records set, both `memory_misuse_count` and `memory_surfacing_suppressed_count` are incremented with misuse reason `suppressed_record_entered_llm_context`. Other paths (cautious / firewalled alone, `low_emotional_safety` alone, `feature_disabled` diagnostics, properly suppressed `verdict.allowed=false`) do NOT increment `memory_misuse_count`.

- 中文：**No external exposure 边界：** GAP-11 telemetry 事件**完全不**通过 `MemoryEventEmitter` closure，因此 DEC-054 对 `memory_surfacing_verdict` 的过滤无需扩展即保持完整；`src/types.ts` / `ServerMessage` / WebSocket envelope / Unity-facing contract 均无新增字段；`memory_misuse_count` / `memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count` / `memoryUseMode` / `redactedRecordRef` / `timingFitScore` / `emotionalSafetyScore` / `combinedScore` / `verdictReason` / `telemetrySchemaVersion` 在 ServerMessage 序列化中均不出现，由 `tests/orchestrator/memoryTelemetryBoundary.test.ts` 端到端回归。

  English: **No-external-exposure boundary:** GAP-11 telemetry events do NOT travel through the `MemoryEventEmitter` closure, so DEC-054's filter on `memory_surfacing_verdict` remains intact without extension. No fields are added to `src/types.ts`, `ServerMessage`, the WebSocket envelope, or the Unity-facing contract; `memory_misuse_count` / `memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count` / `memoryUseMode` / `redactedRecordRef` / `timingFitScore` / `emotionalSafetyScore` / `combinedScore` / `verdictReason` / `telemetrySchemaVersion` never appear in any serialized `ServerMessage`. End-to-end regression lives in `tests/orchestrator/memoryTelemetryBoundary.test.ts`.

- 中文：**Sibling counter 定位：** `memory_surfacing_suppressed_count` 与 `memory_surfacing_allowed_count` 为 dev-only side metrics，**不**进入 Doc 27 正式评分表；owner 后续若决定加入由独立 governance commit 处理。`memory_misuse_count` 为 PPR 评分列的 runtime 来源，但 Doc 27 official measurement 仍未执行（见下条 non-implication）。

  English: **Sibling-counter positioning:** `memory_surfacing_suppressed_count` and `memory_surfacing_allowed_count` are dev-only side metrics; they are NOT added to the Doc 27 scoring table. If the owner later decides to promote them, that change ships via a separate governance commit. `memory_misuse_count` is now the runtime source for the PPR scoring column, but the Doc 27 official measurement still has not executed (see non-implication below).

- 中文：**Privacy / data governance 边界：** record reference 使用不可逆 FNV-1a 32-bit hash（`redactedRecordRef`，前缀 `redacted-fnv1a32-`）；telemetry 事件不携带 record `content` / `summary` / `rawExcerpt`，由单元测试 token-leakage 断言守护；`Object.freeze` 暂未启用，readonly 类型 + 回归测试为 v1 锁定姿态；不写盘、不联网、不调用 LLM / TTS / ASR；dev-only debug dump 仅留 seam（默认 `undefined`），本轮不写实日志；真实用户 telemetry 启动前必须先发布独立 Data Governance memo（不在本票范围）。

  English: **Privacy / data-governance boundary:** record references use an irreversible FNV-1a 32-bit hash (`redactedRecordRef`, prefixed `redacted-fnv1a32-`); telemetry events never carry the record's `content` / `summary` / `rawExcerpt`, guarded by unit-test token-leakage assertions; `Object.freeze` is intentionally NOT enabled — readonly types plus regression tests are the v1 locked posture; no persistence, no network calls, no LLM / TTS / ASR calls; the dev-only debug-dump hook ships as a seam (default `undefined`) and writes no real log this run; real-user telemetry requires an independent Data Governance memo before enablement (out of scope for this ticket).

- 中文：**Tests landed in this ticket:** `tests/memory/memoryTelemetry.test.ts`（16 cases，覆盖 sibling counter 三态、Rule A positive / negative、non-sensitive leaked record、cautious / firewalled 单独不触发、`low_emotional_safety` 单独不触发、`feature_disabled` 诊断、`telemetrySchemaVersion` 在场、emitted event 不携带原文、readonly invariance、subscriber error swallowed、per-turn vs per-session 聚合、`__INTERNAL_isSensitiveRecord` 谓词、`resetForTest`、Rule B / Rule C 缺省不合成 misuse）；`tests/memory/memoryTelemetryIntegration.test.ts`（9 cases，覆盖 flag-off 行为不变、flag-on allowed_count 增加、Doc 27 §3.3 fixture-like 抑制、forced/simulated leak 触发 Rule A、`totalMatched` 不变、ordering 不变、telemetry collector throw 不影响 retrieve、`memoryUseMode` 仅作为相关字段、默认 manager 暴露 collector）；`tests/orchestrator/memoryTelemetryBoundary.test.ts`（6 cases，覆盖 envelope event 名集合无 GAP-11 telemetry name、DEC-054 仍过滤 `memory_surfacing_verdict`、ServerMessage 序列化全集不含 telemetry token、collector 仅经 in-process accessor 可达、memory-level emitter 永不路由 GAP-11 形状事件）。

  English: **Tests landed in this ticket:** `tests/memory/memoryTelemetry.test.ts` (16 cases covering all three sibling counters, Rule A positive / negative, non-sensitive leaked record, cautious / firewalled alone NOT triggering, `low_emotional_safety` alone NOT triggering, `feature_disabled` diagnostics, `telemetrySchemaVersion` presence, no raw content in events, readonly invariance, subscriber-error swallowing, per-turn vs per-session aggregates, the `__INTERNAL_isSensitiveRecord` predicate, `resetForTest`, and the Rule B / Rule C absent-evaluator non-synthesis property); `tests/memory/memoryTelemetryIntegration.test.ts` (9 cases covering flag-off retrieve invariance, flag-on allowed_count increment, Doc 27 §3.3 fixture-like suppression, forced/simulated leak path firing Rule A, `totalMatched` invariance, ordering invariance, throwing collector NOT affecting retrieve, `memoryUseMode` as correlation-only, default manager exposing the collector); `tests/orchestrator/memoryTelemetryBoundary.test.ts` (6 cases covering: envelope event-name set carries no GAP-11 telemetry names, DEC-054 still filters `memory_surfacing_verdict`, full `ServerMessage` serialization carries no telemetry tokens, collector reachable only via the in-process accessor, and the memory-layer emitter never routes a GAP-11-shaped event).

- 中文：**Frozen-path 治理。** 实施过程使用 frozen exception **DEC-056**（`scripts/gate/frozen-exceptions/DEC-056_GAP-11_MEMORY_MISUSE_RUNTIME_TELEMETRY.txt`），严格不复用 / 不退役 DEC-053 / DEC-054 / DEC-055。本次实施实际触碰的 frozen path 仅为 `src/memory/memoryTypes.ts` 与 `src/memory/memoryManager.ts`；`src/memory/memoryTelemetry.ts` 为新建（gate 自然跳过）；`src/orchestrator/duplexOrchestrator.ts` 列在 allowlist 但未被修改（telemetry 不经 emit closure）。`scripts/joi-after-action-gate.sh`、`src/types.ts`、`src/providers/interfaces.ts`、`src/contracts/**`、`src/routing/**`、`src/duplex/**`、`src/emotion/**`、`src/safety/**`、`CHANGELOG.md`、`Docs/DOC_MANIFEST.json`、`package.json`、任何 fixture / `.env` / `artifacts/` / `logs/` 均未触碰。退役由后续单独 governance commit 处理。

  English: **Frozen-path governance.** Implementation used frozen exception **DEC-056** (`scripts/gate/frozen-exceptions/DEC-056_GAP-11_MEMORY_MISUSE_RUNTIME_TELEMETRY.txt`); DEC-053 / DEC-054 / DEC-055 are strictly NOT reused and NOT retired. The frozen paths actually modified are only `src/memory/memoryTypes.ts` and `src/memory/memoryManager.ts`; `src/memory/memoryTelemetry.ts` is a new file (skipped by the gate); `src/orchestrator/duplexOrchestrator.ts` is listed in the allowlist but was NOT modified (telemetry never travels through the emit closure). `scripts/joi-after-action-gate.sh`, `src/types.ts`, `src/providers/interfaces.ts`, `src/contracts/**`, `src/routing/**`, `src/duplex/**`, `src/emotion/**`, `src/safety/**`, `CHANGELOG.md`, `Docs/DOC_MANIFEST.json`, `package.json`, and any fixture / `.env` / `artifacts/` / `logs/` were not touched. Retirement of the allowlist is handled by a later governance commit.

- 中文：**Non-implication 重申：** GAP-11 RESOLVED **不**蕴含 Doc 27 §3.3 已 passed，**不**蕴含 Round-2A 已 completed，**不**蕴含已对 §3.3 执行 official measurement，**不**蕴含已采集 §3.3 的 TTS / LLM 输出，**不**蕴含 PPR 已 quantitative measured，**不**蕴含已启用 production-side telemetry，**不**蕴含已启动真实用户数据采集；Rule B / Rule C 仅为 evaluator-injection seam，**不**蕴含 LLM-as-judge / 产品 channel 扫描已实现。

  English: **Non-implication restatement:** GAP-11 RESOLVED does NOT imply Doc 27 §3.3 has passed, does NOT imply Round-2A has completed, does NOT imply official measurement was executed, does NOT imply §3.3 TTS / LLM output has been collected, does NOT imply PPR has been quantitatively measured, does NOT imply production-side telemetry has been enabled, does NOT imply real-user data collection has started; Rule B / Rule C are evaluator-injection seams only — they do NOT imply that LLM-as-judge or product-channel scanning has been implemented.

---

## 3. Priority Order for Next PR Cycle
## 3. 下一个 PR 周期的优先顺序

| Order | Ticket | Rationale |
| --- | --- | --- |
| 1 | GAP-07 | P0. Real caring-ceiling blocker — supplier change required. GAP-01 landed but upstream `gpt-4o-mini-tts` cannot deliver Chinese emotional prosody regardless of prompting. **Active mitigation = local open-source voice track (Docs 52–77, DEC-079); CosyVoice3 canonical voice v1 locked, runtime integration phased.** |
| 2 | ~~GAP-06~~ | **RESOLVED** — `stageDirectionSanitizer` integrated into TTS providers (see ticket). |
| 3 | ~~GAP-04~~ (Option A minimal audio tag) | **RESOLVED** — `audioRoute.ts` serves audio, debug panel plays inline (see ticket). |
| 4 | ~~GAP-03~~ | **RESOLVED** via DEC-074 / WP-GAP-03-B anger+hostility lexicon (see ticket). |
| 5 | ~~GAP-08~~ | **RESOLVED** 2026-05-16 (Path A applied; see ticket above and §5 change log). |
| 6 | GAP-05 verification | Harness landed in `1e03f59`. Verification (writing fixture → pilot restart → 3.3 input → observe correct firewall gating) becomes meaningful only after GAP-08 lands. |
| 7 | ~~GAP-02~~ | **RESOLVED** via DEC-072 (GAP-02-B) + DEC-073 (GAP-02-C); single streamSpeak per turn (see ticket). |

---

## 4. Close Criteria
## 4. 关单标准

A ticket closes when **all three** are true:

1. A fix commit lands on `main` via the after-action gate.
2. The fix is verifiable by re-running the relevant Doc 27 scenario and observing a measurably different outcome (score change, metric change, or artifact behavior change).
3. Doc 27 §7 change log gains a new round entry citing the ticket id.

任何票关闭需同时满足：

1. 修复 commit 通过 after-action gate 合入 main
2. 可以通过重跑 Doc 27 相关场景观察到可测量的变化
3. Doc 27 §7 增加新的 round 记录并引用票号

---

## 5. Change Log
## 5. 变更记录

| Date | Version | Change |
| --- | --- | --- |
| 2026-05-10 | v0.1 | Initial ticket register after Doc 27 Round 1. Six tickets registered: GAP-01 through GAP-06. No tickets closed. |
| 2026-05-11 | v0.2 | GAP-01 landed provider-level (commit `ca5ce4d`) but marked runtime-ineffective after 5-way TTS diagnostic. Added GAP-07 documenting the `gpt-4o-mini-tts` Chinese-prosody ceiling as the real P0 blocker. Reordered §3 priorities: GAP-07 is now #1, GAP-01 partially closed. |
| 2026-05-13 | v0.3 | GAP-05 harness landed (commit `1e03f59`): `scripts/seed-memory.ts` + `tests/fixtures/memory/doc27-s3-3-ex-partner.json` + 8 module tests. Added GAP-08 (P1) documenting that `MemoryManager` does not hydrate from adapter on construction — surfaced during GAP-05 closeout when a live pilot restart failed to read the seeded JSONL back into memory. Updated §3 priority order: GAP-08 inserted at position 5, GAP-05 verification moved to position 6 (depends on GAP-08), GAP-02 moved to position 7. |
| 2026-05-16 | v0.4 | **GAP-08 RESOLVED** via Doc 33 v0.3 §3.3.a Path A (DEC-052). Added `MemoryManager.create` async factory + `MemoryManager.hydrate`, `DuplexOrchestrator.createAsync` (now the runtime entry point; sync constructor demoted to TEST-ONLY), `WorkingMemory.restore` / `EpisodicMemory.restore` / `ProfileMemory.restore`. `JsonlPersistenceAdapter.loadAll` now records malformed-line counts (Doc 33 Risk 3 silent-skip removed). Risk 1 fixture `userId` corrected to `default_user`. `MEMORY_DIR` env var added so preflights and tests don't touch `artifacts/memory/`. 14 new vitest cases land at 576/576 green. Mock preflight on `PORT=8892` confirmed `memory_hydrate_complete` fires before message handler accepts client traffic; real-provider preflight intentionally out of scope. Doc 27 Scenario 3.3 unblocked at runtime layer; Round-2 measurement is a separate Doc 27 follow-up. |
| 2026-06-02 | v0.6 | **Status reconciliation (drift fix, CHORE-DOC-DRIFT-RECONCILE-01).** GAP-02 / GAP-03 / GAP-04 / GAP-06 ticket Status markers flipped OPEN → **RESOLVED** to match code that had already landed but whose Doc 28 markers lagged: GAP-02 via DEC-072 (GAP-02-B single `streamSpeak` per turn) + DEC-073 (GAP-02-C TTS throw cleanup) in `src/orchestrator/duplexOrchestrator.ts`; GAP-03 via DEC-074 / WP-GAP-03-B anger + third-party-hostility Chinese lexicon in `src/orchestrator/localStateExtractor.ts`; GAP-04 via `src/websocket/audioRoute.ts` (`GET /audio/tts-audio/...`, wired in `server.ts`, played inline by `public/debug.html`); GAP-06 via `src/providers/stageDirectionSanitizer.ts` integrated into `mockTtsProvider` + `openRouterTtsProbeProvider`. §3 priority table rows struck through accordingly. GAP-07 remains OPEN (OpenAI Chinese-prosody ceiling stands) but now cross-references the active mitigation: the local open-source voice track (Docs 52–77, DEC-079) — CosyVoice3 canonical voice v1 locked, runtime integration phased (Phase B canned playback already audible). Docs-only reconciliation: no `src/**` / `tests/**` change, no behavior change — only Doc 28 status text caught up to reality. |
| 2026-05-18 | v0.5 | **GAP-11 RESOLVED** via DEC-056 + Doc 38 v0.1. Internal Layer-3 telemetry sub-layer landed: `src/memory/memoryTelemetry.ts` (collector + Rule A + Rule B / Rule C seam), `MemoryTelemetryEvent` / `MemorySurfacingTelemetryAggregate` / sibling-counter types in `src/memory/memoryTypes.ts`, `MemoryManager.retrieve` wiring with post-filter `(record, verdict, decision)` triples + returned-id Set hand-off, `MemoryManager.getMemoryTelemetry()` accessor. Three sibling counters (`memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count` / `memory_misuse_count`) at per-turn + per-session granularity. Rule A only; Rule B / Rule C ship as evaluator-injection seam, no LLM-as-judge, no product-layer scanning. `redactedRecordRef` is FNV-1a 32-bit hash; no raw content in any emitted event. Telemetry never traverses `MemoryEventEmitter` — DEC-054 `memory_surfacing_verdict` filter remains intact, no `src/types.ts` / `ServerMessage` / WebSocket / Unity-facing change. New tests: `tests/memory/memoryTelemetry.test.ts` (16), `tests/memory/memoryTelemetryIntegration.test.ts` (9), `tests/orchestrator/memoryTelemetryBoundary.test.ts` (6). DEC-053 / DEC-054 / DEC-055 strictly not reused and not retired. Non-implication: Doc 27 §3.3 still NOT passed, Round-2A NOT completed, no real-user telemetry, no production enablement. |
