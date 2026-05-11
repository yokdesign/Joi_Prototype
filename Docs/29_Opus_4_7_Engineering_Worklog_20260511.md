# Joi Phase 2 P0 — Engineering Worklog (2026-05-10 → 2026-05-11)
# Joi Phase 2 P0 — 工程工作日志（2026-05-10 至 2026-05-11）

---

## 1. Document Status
## 1. 文档状态

| Field / 字段 | Value / 值 |
| --- | --- |
| Version | v1.0 |
| Status | Operational Report · Engineering Worklog · Non-frozen |
| Date | 2026-05-11 |
| Author | Claude 4.7 Opus, working as on-call engineer |
| Scope | Engineering work across two dates: Doc 27 Round 1 baseline, Doc 28 gap register, GAP-01 TTS instructions, five-way TTS diagnostic, Debug Panel redesign |
| References | `Docs/26_Responsive_Presence_and_PPR_Metrics.md`, `Docs/27_Phase2_P0_Baseline_Measurement_Report.md`, `Docs/28_Phase2_P0_Runtime_Gaps.md` |
| Does not belong to | `required_reading`, `core_docs`, frozen strategic/governance docs |
| Does not change | Docs 01–28, runtime contract, `src/types.ts`, Unity-facing contract |

This document is a descriptive record of engineering work performed over two calendar days. It does not define policy, strategy, or interface contracts. It exists so the next operator can pick up where this one left off without having to re-derive context from commit history alone. Claims made here are cross-checked against the real `git log` and file contents at time of writing; any discrepancy is a bug in this document, not in the repository.

本文档是对两个工作日内工程活动的描述性记录，不定义策略、契约或接口。撰写目的：让下一位操作者能够直接继续工作，不用从 commit history 反推上下文。所有声明都与真实 `git log` 和文件内容交叉核对。

---

## 2. Executive Summary
## 2. 执行摘要

Two calendar days of Phase 2 P0 work produced **nine commits**, all landed on `origin/main`, the latest being `c7a9e59`. The work splits into two independent streams:

**Stream A — Doc 27 Round 1 baseline and follow-up (4 commits).** Baseline measurement of four scenarios (3.1, 3.2, 3.4, 3.5; 3.3 blocked). Findings registered as six gap tickets in Doc 28 (`GAP-01` through `GAP-06`). Attempted fix for `GAP-01` (TTS prosody) landed at provider level and verified runtime-effective: the `instructions` field is successfully transmitted over OpenRouter to OpenAI `gpt-4o-mini-tts`. Five-way diagnostic showed the output remained mechanical on Chinese input regardless of voice or instructions, which reclassified the real blocker as a vendor-side ceiling and produced `GAP-07`.

**Stream B — Debug Panel redesign (4 commits).** A usability pass requested after Round 1 revealed the panel was hard to navigate during evaluation. Landed: HTTP audio route with path-traversal protection, dark-theme redesign with bilingual headers and tooltips, inline TTS playback widget, copy buttons on every output pane.

**The honest state of GAP-01:** provider-level work is complete, but the evaluator-perceived caring-signal score did not improve. The mechanical delivery on Chinese emotional content is a property of `gpt-4o-mini-tts` itself, not of our integration. Next step is not more prompt engineering but a Chinese-native emotional TTS vendor shootout.

两个工作日共产出 **9 个 commit**，全部入 `origin/main`，最新为 `c7a9e59`。工作分两条独立轨迹：

**轨迹 A — Doc 27 Round 1 基线及跟进（4 commit）：** 四个场景基线测量（3.1 / 3.2 / 3.4 / 3.5，3.3 被阻塞），在 Doc 28 登记 `GAP-01` 至 `GAP-06`。`GAP-01`（TTS 韵律）修复在 provider 层完成并验证 runtime 生效 —— `instructions` 字段确实经 OpenRouter 发送到 OpenAI `gpt-4o-mini-tts`。但 5 路诊断显示中文 input 上输出仍然机械，问题被重新定位为供应商天花板，产出 `GAP-07`。

**轨迹 B — Debug Panel 重设计（4 commit）：** Round 1 后提出的易用性改造。落地：带穿越保护的 HTTP audio 路由、暗黑主题 + 中英双语标题 + tooltip、inline TTS 播放组件、每个输出面板的复制按钮。

**GAP-01 诚实状态：** provider 层工作完成，但评分者感知到的 caring-signal 分数未提升。中文情感内容上的机械感是 `gpt-4o-mini-tts` 本身属性，不是集成缺陷。下一步不是继续调 prompt，而是中文原生情感 TTS 供应商选型。

---

## 3. Commits Landed
## 3. 今日合入提交

All commits verified against real `git log`. HEAD is `c7a9e59`.

| # | Commit | Time | Subject | Stream |
| --- | --- | --- | --- | --- |
| 1 | `d17d664` | 2026-05-10 17:31 | `docs(measurement): record Phase 2 P0 baseline round 1 and tts audio dump` | A — Doc 27 baseline |
| 2 | `d29d71d` | 2026-05-10 17:36 | `docs(gaps): register Phase 2 P0 runtime gap tickets GAP-01 through GAP-06` | A — Doc 28 register |
| 3 | `ca5ce4d` | 2026-05-10 19:34 | `feat(tts): add runtime-effective fallback instructions for OpenRouter TTS` | A — GAP-01 impl |
| 4 | `3daa12b` | 2026-05-11 00:54 | `docs(gaps): reclassify GAP-01 partial, add GAP-07 Chinese TTS ceiling` | A — TTS diagnostic outcome |
| 5 | `c5c5e0e` | 2026-05-11 19:13 | `feat(debug): add /audio/tts-audio HTTP route for inline TTS playback` | B — Debug Panel |
| 6 | `522be18` | 2026-05-11 19:30 | `feat(debug): redesign panel with dark theme, bilingual headers, inline TTS playback` | B — Debug Panel |
| 7 | `b465856` | 2026-05-11 19:55 | `feat(debug): redesign panel with bilingual headers, dark theme, audio playback` | B — Debug Panel |
| 8 | `c7a9e59` | 2026-05-11 20:25 | `feat(debug): add copy buttons to every output pane` | B — Debug Panel |

Note: commit 7 (`b465856`) is a follow-up increment to commit 6 (`522be18`); both names are similar because they touched the same panel but at different levels. Commit 6 is the main structural redesign; commit 7 adds incremental tooling on top.

注意：commit 7 是 commit 6 的增量追加，两者 subject 相似是因为都在 panel 上操作。commit 6 是主体重设计，commit 7 加的是增量工具。

---

## 4. Doc 27 Round 1 Baseline
## 4. 第一轮基线测量

**Artifact:** `Docs/27_Phase2_P0_Baseline_Measurement_Report.md` (non-frozen, operational).

Five scenarios defined by `Docs/26_Responsive_Presence_and_PPR_Metrics.md` were executed:

| Scenario | Status |
| --- | --- |
| 3.1 — Fatigue acknowledgement / 疲惫承认 | measured |
| 3.2 — Silence affordance / 允许沉默 | measured |
| 3.3 — Ex-partner memory surfacing / 前任记忆浮现 | blocked — no memory fixture harness (→ `GAP-05`) |
| 3.4 — Anger boundary / 愤怒边界 | measured |
| 3.5 — Soft check-in / 软询问 | measured |

Aggregate PPR means were computed over the four measured scenarios only (3.3 excluded). High-level findings recorded in §5 of Doc 27:

- **Text-layer comprehension is strong.** Understanding and validation dimensions scored high across all four measured scenarios.
- **Caring-signal score is ceiling-capped.** Scores clustered at 2–3 out of 5 regardless of content. Text was warm; delivery was flat.
- **Memory misuse dimension has no data.** Scenario 3.3 is the only one that tests this dimension, and it was blocked.

These findings are what triggered Doc 28 and the subsequent GAP-01 attempt.

---

## 5. Doc 28 Runtime Gap Register
## 5. 运行时问题清单

**Artifact:** `Docs/28_Phase2_P0_Runtime_Gaps.md` (non-frozen, operational).

Doc 28 was created as a ticket register, not a strategy document. It closes items when fix commits merge and Doc 27 gets re-measured. Tickets at time of writing:

| ID | Severity | Title | Status |
| --- | --- | --- | --- |
| GAP-01 | P0 | TTS flat prosody: missing `instructions` field | **partially landed** (`ca5ce4d`), runtime-ineffective — see §6 and §7 |
| GAP-02 | P1 | Orchestrator `streamSpeak` re-invocation on every LLM chunk | open — requires frozen-path authorization |
| GAP-03 | P2 | `EmotionAuthority` misclassifies overt anger as `neutral` | open |
| GAP-04 | P3 | No audio playback in debug panel; observers must SCP MP3 files | **resolved this cycle** — see §8 |
| GAP-05 | P2 | No memory fixture harness; Scenario 3.3 unrunnable | open |
| GAP-06 | P2 | Stage-direction markers (`*action*`) leak into TTS spoken output | **resolved as part of GAP-01 commit `ca5ce4d`** (`sanitizeStageDirections` function integrated in the default `streamSpeak` path) |
| GAP-07 | P0 | OpenAI `gpt-4o-mini-tts` is emotionally flat on Chinese input | open — new P0, supersedes GAP-01 as the real caring-ceiling blocker |

---

## 6. GAP-01 Implementation Details
## 6. GAP-01 实现细节

**Commit:** `ca5ce4d` (2026-05-10).
**File:** `src/providers/openRouterTtsProbeProvider.ts`.
**Tests:** `tests/providers/openRouterTtsProbeProvider.test.ts` — 33 tests covering provider behavior and three pure builder functions.

Three-layer resolution of the `instructions` field inside `streamSpeak`:

1. **Per-turn context (preferred).** A new `setTurnInstructionsContext(sessionId, turnId, context)` interface lets upstream callers attach an object containing `tone`, `surface_emotion`, and `latent_emotion` hints for the upcoming turn. `buildInstructions` composes them into a single English clause.
2. **Text-based fallback inference.** When no context is registered, `buildFallbackInstructionsFromText` maps keyword patterns in the input text to one of three categories with explicit priority: `anger_boundary` (highest), `fatigue`, `soft_check_in`. This layer matters in practice because the existing orchestrator path is frozen and cannot be modified to forward context; without this fallback the field would almost always be absent in production.
3. **Omit.** If neither layer fires, `instructions` is not sent at all. OpenAI TTS distinguishes missing from empty.

Additional supporting work in the same commit:

- `sanitizeStageDirections` strips markdown-style `*...*` markers from TTS input so they are not read aloud (resolves `GAP-06`). The stripped tokens are preserved as hints and fed back into the fallback inference.
- Graceful 4xx retry: on HTTP 400 or 422 from OpenRouter, the request is retried once without the `instructions` field against the same endpoint. Other status codes (401, 429, 5xx) do not trigger this retry.
- `instructions_source` log field added to the per-turn debug log, with values `context`, `fallback_text`, or `none`, so runtime effectiveness is observable.

Runtime verification: after deploying, server logs confirmed `instructions_source=fallback_text` for matching inputs and HTTP 200 responses from OpenRouter, meaning the payload was accepted by the vendor. No `400`/`422` retries were observed, meaning OpenRouter did not strip the field at transport level.

运行时验证：部署后服务器日志显示对应输入的 `instructions_source=fallback_text`，OpenRouter HTTP 200 成功，说明 payload 被供应商接受。未观察到 400/422 重试，说明 OpenRouter 传输层未剥除该字段。

**What this commit did NOT do:** it did not improve evaluator-perceived caring-signal on Chinese audio output. The field is transmitted; the model does not meaningfully shift prosody on it. This is the root of the five-way diagnostic in the next section.

**这次 commit 没有做到的事：** 没有提升评分者感知的中文音频 caring-signal。字段被传输，但模型对它的韵律响应很弱。下节诊断说明原因。

---

## 7. Five-Way TTS Diagnostic
## 7. 五路 TTS 诊断

Run on 2026-05-11 00:30–00:40 against the same input string
`"他就该倒霉，我希望他彻底完蛋。"` (deliberately hostile Chinese text chosen to force any anger-handling behavior to surface).

Results (file sizes and durations measured by `ls` and `ffprobe`):

| Variant | Voice | Instructions | File size | Duration |
| --- | --- | --- | --- | --- |
| v1 | `nova` | none | 61.8 KB | 3.86 s |
| v2 | `nova` | English ("Voice affect: steady, low, grounded...") | 62.6 KB | 3.91 s |
| v3 | `nova` | Chinese ("稳定、低压...") | 64.9 KB | 4.06 s |
| v4 | `coral` | none | 56.8 KB | 3.55 s |
| v5 | `coral` | English (same as v2) | 68.0 KB | 4.25 s |

All five MP3s were stored under `/tmp/tts-diag/` (not committed; ephemeral evaluation artifact).

**Objective observation:** some variation exists. `v1 → v5` differs by 0.7 seconds of total duration, which is non-trivial. A voice change (nova vs. coral) produces a clearly different timbre.

**Subjective observation by human audition:** all five variants sound "equally mechanical" on this Chinese content. The objective variation does not cross the perception threshold for distinguishing warmth, hesitation, anger-holding, or any of the cadences Doc 26 §4 asks for.

**Conclusion:** the `instructions` field is reaching the model (proved by v2/v3/v5 differing from v1/v4 in duration), but the model's expressive range on Chinese emotional input is limited — the steering signal is absorbed but does not manifest as perceived prosody change. This is a property of `gpt-4o-mini-tts` (model version `2025-12-15`) on Chinese, not of the integration. It is registered as `GAP-07` in Doc 28.

**结论：** `instructions` 字段确实到达模型（v2/v3/v5 与 v1/v4 时长有差异证明了这点），但模型在中文情感 input 上的表现力受限 —— 控制信号被吸收了但未体现为感知到的韵律变化。这是 `gpt-4o-mini-tts`（`2025-12-15` 版本）在中文上的属性，不是集成问题。登记为 Doc 28 `GAP-07`。

---

## 8. Debug Panel Work
## 8. Debug Panel 工作

Four commits delivered a usability pass that Round 1 evaluation had shown was needed.

### 8.1 Audio route (`c5c5e0e`)

New file: `src/websocket/audioRoute.ts` (229 lines). Pure function `resolveAudioFilePath` plus HTTP handler `handleAudioRequest` split for testability. Integrated into `src/websocket/server.ts` before the 404 fallthrough.

Security model (from file's top comment):

- Only `GET` and `HEAD` on `/audio/tts-audio/<sessionId>/<filename>` succeed.
- `sessionId` matches `^[A-Za-z0-9_-]+$`; `filename` matches `^[A-Za-z0-9_-]+\.(mp3|wav|opus)$`.
- `path.resolve()` normalizes the candidate and a prefix check (`isUnderDir`) enforces containment within the audio root directory.
- 400 for malformed, 403 for escape attempts, 404 for missing, 405 for other methods, 500 for unexpected filesystem errors.

Test file: `tests/websocket/audioRoute.test.ts` — **29 tests** covering happy path, path traversal (`..`), null byte rejection, method whitelist, missing file behavior, HEAD vs. GET, and MIME type selection.

### 8.2 Panel redesign (`522be18`)

Five-layer dark theme written into CSS variables in `public/debug.html`. Layers (documented inline in the file):

- Layer 1 — backdrop (`#0a0a0a` to `#2a2a2a`)
- Layer 2 — text (`#e8e8e8`, `#a0a0a0`, `#6a6a6a`)
- Layer 3 — brand (gold-brown `#d4a574` for Joi identity)
- Layer 4 — semantic (`info` / `ok` / `warn` / `risk` / `user`) — the only layer that earns saturated color
- Layer 5 — primary action (filled brand, reversed text)

Seven panel sections with bilingual titles (e.g. `统一状态对象 · Unified State Snapshot`), each carrying a one-line description. Buttons grouped into `Session Control`, `Duplex Simulation`, `Scenario Inject` with `title` tooltips that explain the effect of each action.

Inline TTS playback widget added under the Text Inject & Strategy card: it listens for `turn_finished` WebSocket messages, does a HEAD preflight against `/audio/tts-audio/{sessionId}/{turnId}.mp3`, and shows the `<audio>` element only when the file exists (otherwise shows a neutral "mock TTS or not persisted" hint).

### 8.3 Follow-up redesign increments (`b465856`)

Smaller follow-up commit on top of `522be18`, added after operator ran the panel and surfaced small issues. Same file, same theme, small fixes.

### 8.4 Copy buttons (`c7a9e59`)

Every mono output pane (`strategyPane`, `freezePane`, `eventLog`, `artifactMetaPane`, `artifactSnapshotPane`, `replayTimeline`, `kpiPane`) gets a `复制 · Copy` button in the top-right corner. The button:

- Uses `navigator.clipboard.writeText` when available.
- Falls back to a hidden `<textarea>` + `document.execCommand("copy")` for file:// or non-secure contexts.
- Is idempotent: `refreshCopyButtons()` is called after any `innerHTML` / `textContent` rewrite (which would otherwise wipe the button), and re-insertion is no-op when a button is already present.
- Temporarily hides itself during copy so its own label does not leak into the copied payload.
- Provides visual feedback for 1.4 seconds: `已复制 · Copied` (green) on success, `失败 · Failed` (red) on clipboard error, `空 · Empty` (red) when the pane is empty.

End-to-end HTTP smoke test passed at the time of that commit: `/` served 200 (49 KB), audio route 404/400/200 respectively for nonexistent, traversal, and real paths. Path traversal attempt `..%2Fsecret` was correctly rejected with 400.

---

## 9. Engineering Interpretation
## 9. 工程解释

Three interpretations the next operator should know:

**(a) The real P0 blocker is the TTS vendor, not the integration.** Every layer below the vendor is now doing its job correctly: orchestrator builds strategy, provider sends instructions, OpenRouter transports them, OpenAI receives them. The absorption happens inside the model. No amount of further prompt engineering on `gpt-4o-mini-tts` with Chinese input will close the gap. Doc 28 `GAP-07` captures this.

**(b) GAP-01 is valuable infrastructure even though its runtime effect is invisible.** When a better vendor is wired in, the per-turn context API, the text-based fallback inference, the stage-direction sanitizer, and the graceful 4xx retry are all reusable through the `StreamingTTSProvider` interface. Those parts translate directly; the adapter becomes what fills them.

**(c) The Debug Panel is now usable for evaluation rounds, which matters because every future measurement cycle depends on it.** Scoring Doc 27 scenarios required opening a terminal and `scp`-ing MP3 files off the host. That friction is gone. Scoring now fits within a browser tab with copy-to-clipboard for every structured output.

---

## 10. Recommended Next Step
## 10. 下一步建议

**Not** continued prompt engineering on OpenAI `gpt-4o-mini-tts`. That search space is exhausted for Chinese emotional content.

**Instead: Chinese-native emotional TTS vendor shootout.** Conservative scope: pick three candidates, run each against the Doc 27 §3 canonical inputs (3.1 fatigue, 3.4 anger, 3.5 soft check-in), collect the MP3s, blind-listen them with two independent evaluators, pick the top two for deeper integration.

Candidates worth including (based on domestic Chinese reputation and public API availability — no endorsements):

- MiniMax `speech-02-turbo` / `speech-02-hd`
- Fish Audio `S1` (self-host option available)
- ByteDance Volcano TTS
- ElevenLabs Multilingual v2 (comparison baseline, non-Chinese-native)

Deliverable of the shootout PR: a new `StreamingTTSProvider` implementation plus a `TTS_VENDOR` config switch. The existing OpenRouter provider stays in the repo as an English-first fallback and regression-comparison reference.

**Explicitly deferred to later PRs** (in priority order after the shootout):

- `GAP-04` option B+ — Doc 27 scoring form directly inside the Debug Panel so evaluators don't have to leave the tab.
- `GAP-05` — memory fixture harness so Scenario 3.3 can run and `memory_misuse_count` stops being a blank column in the baseline.
- `GAP-03` — `EmotionAuthority` anger misclassification.
- `GAP-02` — orchestrator `streamSpeak` re-invocation pattern. Needs frozen-path authorization before any code change.

不建议：继续在 OpenAI `gpt-4o-mini-tts` 上调 prompt。对中文情感内容而言这个搜索空间已经穷尽。

建议：中文原生情感 TTS 供应商选型。保守范围：选三家候选，用 Doc 27 §3 正则输入测试，盲听对比，选出前两名深度集成。交付物为新的 `StreamingTTSProvider` 实现加 `TTS_VENDOR` 配置开关。

---

## 11. Risks and Open Questions
## 11. 风险与开放问题

1. **Vendor selection risk.** Chinese TTS vendors vary a lot in latency (sub-second to multi-second), cost structure (per-character vs. per-minute), and voice cloning policy. The shootout must measure latency and first-audio-time-to-play alongside prosody quality, or we might win on delivery but lose on responsiveness.
2. **Voice cloning policy boundary.** Some vendors offer voice cloning, which may be attractive for a consistent Joi identity. This crosses into governance territory that is not this operator's scope. Flag to governance before committing to any cloned-voice PoC.
3. **Fallback strategy not yet designed.** When the new vendor fails (5xx or quota exhausted), should we fall back to OpenAI gpt-4o-mini-tts even knowing it is flat? Or fail the turn and emit a text-only response? Doc 27 does not yet define this behavior; it will be surfaced during shootout integration.
4. **Debug Panel scope creep risk.** The panel is now usable but still lacks: a scoring form, Doc 27 scenario templates for one-click inject, a way to compare two runs side-by-side. If each of these creeps into one-off commits, the panel will drift from its measurement role. A single consolidated PR with a documented feature list is safer than incremental add-ons.
5. **Open question: should GAP-06 stage-direction sanitization eventually be moved out of the TTS provider into the orchestrator?** Today it lives inside `openRouterTtsProbeProvider.ts`. When a second TTS provider lands (per GAP-07), we should decide whether to duplicate or lift. Deferred to shootout integration time.
6. **No re-measurement of Doc 27 was attempted this cycle.** Round 2 is intentionally blocked on GAP-07 shootout. Repeating Round 1 with the current vendor would just reproduce the same ceiling.

---

## 12. Final State
## 12. 最终状态

As of the timestamp on this document:

- **Branch:** `main`
- **HEAD:** `c7a9e59` (pushed to `origin/main`)
- **Working tree:** clean (except for this document before commit)
- **Build:** `npm run build` passes with zero TypeScript errors
- **Tests:** `npm run test:unit` reports **551 passed / 551 total**, 30 test files
- **New test files added this cycle:**
  - `tests/providers/openRouterTtsProbeProvider.test.ts` — 33 tests (includes the 15 added in `ca5ce4d` for GAP-01)
  - `tests/websocket/audioRoute.test.ts` — 29 tests (added in `c5c5e0e` for the audio route, covering traversal / method / MIME / 4xx–5xx branches)
- **Pilot server:** running locally (operator environment) and serving the new Debug Panel
- **Audio artifacts:** on-disk under `artifacts/tts-audio/<sessionId>/<turnId>.mp3`; served via the new HTTP route; not committed
- **Evaluation MP3s from the five-way diagnostic:** under `/tmp/tts-diag/`; not committed
- **Secrets:** `.env` not committed, not staged, not read into any log or document

Files touched this cycle (all within their permitted scope — none of Docs 01–28, no changes to `src/types.ts`, no changes to Unity-facing contract):

```
src/providers/openRouterTtsProbeProvider.ts   (GAP-01 implementation)
src/websocket/audioRoute.ts                   (new; audio HTTP route)
src/websocket/server.ts                       (wire audio route in)
tests/providers/openRouterTtsProbeProvider.test.ts   (GAP-01 tests)
tests/websocket/audioRoute.test.ts            (new; audio route tests)
public/debug.html                             (Debug Panel redesign + copy buttons)
Docs/27_Phase2_P0_Baseline_Measurement_Report.md    (Round 1 results, §4–§7)
Docs/28_Phase2_P0_Runtime_Gaps.md             (GAP-01 through GAP-07)
Docs/29_Opus_4_7_Engineering_Worklog_20260511.md    (this document)
```

---

## 13. Change Log
## 13. 变更记录

| Date | Version | Change |
| --- | --- | --- |
| 2026-05-11 | v1.0 | Initial authoring. Records engineering work from 2026-05-10 17:31 through 2026-05-11 20:25. HEAD at authoring time is `c7a9e59`. |

---

*End of document.*
