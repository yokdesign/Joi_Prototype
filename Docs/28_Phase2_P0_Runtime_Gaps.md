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

**Status:** OPEN, blocked on frozen-path authorization.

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

**Status:** OPEN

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

**Status:** OPEN, separate PR track.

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

**Status:** OPEN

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

**Status:** OPEN. Next action: schedule shootout PoC PR before resuming Doc 27 Round 2. Until then, `caring_signal_score` measurements on Chinese scenarios should be annotated with "supplier-limited ceiling" in Doc 27.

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

## 3. Priority Order for Next PR Cycle
## 3. 下一个 PR 周期的优先顺序

| Order | Ticket | Rationale |
| --- | --- | --- |
| 1 | GAP-07 | P0. Real caring-ceiling blocker — supplier change required. GAP-01 landed but upstream `gpt-4o-mini-tts` cannot deliver Chinese emotional prosody regardless of prompting. |
| 2 | GAP-06 | P2 but cheap and already partially landed with GAP-01 (`sanitizeStageDirections` exists as a pure function; integration into default `streamSpeak` path remains). |
| 3 | GAP-04 (Option A minimal audio tag) | P3 but makes every subsequent round of Doc 27 faster. |
| 4 | GAP-03 | P2 classifier fix. Add test fixtures, retrain or re-rule. |
| 5 | ~~GAP-08~~ | **RESOLVED** 2026-05-16 (Path A applied; see ticket above and §5 change log). |
| 6 | GAP-05 verification | Harness landed in `1e03f59`. Verification (writing fixture → pilot restart → 3.3 input → observe correct firewall gating) becomes meaningful only after GAP-08 lands. |
| 7 | GAP-02 | P1 but requires frozen-path authorization. Gather data first, then escalate. |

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
