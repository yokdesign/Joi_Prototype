# Doc 192 — JOI 语音 Owner 连续·客户端播放轮次护栏实现

# Doc 192 — JOI Voice Owner Continuous · Client Playback Turn-Guard Implementation

> 文档类型：实现记录（dev-only;`WP-VOICE-OWNER-CONTINUOUS-CLIENT-PLAYBACK-TURN-GUARD-IMPLEMENT`;仅客户端面 B+C;不起 A 服务端冻结 DEC)。
> Document type: implementation record (dev-only; `WP-VOICE-OWNER-CONTINUOUS-CLIENT-PLAYBACK-TURN-GUARD-IMPLEMENT`; client-only B+C; the A server-side frozen DEC is NOT raised here).

---

## 1. 标题与判定 / Title & verdict

**判定 / Verdict：`CLIENT_PLAYBACK_TURN_GUARD_IMPLEMENTED_OWNER_LIVE_VERIFY_PENDING`。**

本 WP 落地了 Doc 191 §17 拆出的 **B（陈旧轮/迟到响应播放护栏）** 与 **C（TTS 播放完整性 + 最小内容门）** 两类客户端修复，全部限定在 DEC-128 / DEC-130 已授权的 dev-client 面（`public/**` + 纯 `src/voice/**` 助手 + tests），**零冻结路径改动**。A（服务端 VAD endpointing 停滞）按 Owner 指示**暂不起 DEC**，待 B+C 现场验证后再判断是否仍必要。

This WP lands the **B (stale-turn / late-response playback guard)** and **C (TTS playback completeness + minimum-content gate)** client-side fixes split out in Doc 191 §17, strictly on the DEC-128 / DEC-130-authorized dev-client surface (`public/**` + pure `src/voice/**` helpers + tests), with **zero frozen-path edits**. A (server VAD endpointing stall) is **NOT raised as a DEC** per the Owner's instruction, pending live verification of B+C.

---

## 2. 当前 HEAD / 基线 / Current HEAD & baseline

- 基线 HEAD / baseline：`c8ace12`（docs(voice): fold debug_snapshot into multi-turn analysis; split into A/B/C）= `origin/main`。
- 分支 / branch：`main`，跟踪 `origin/main`。
- 工作树 / working tree：仅本 WP 范围内文件改动 + 未跟踪的 Walla WEM 报告（未触碰）。
- baseline HEAD `c8ace12` = `origin/main`; branch `main`; working tree only carries this WP's in-scope edits plus the untouched untracked Walla WEM report.

---

## 3. 目标与范围 / Goal & scope

修复客户端多轮语音状态护栏，避免：(1) 旧轮串轨（迟到的旧轮 TTS URI / 播放 / UI 更新仍生效）；(2) 播放抢断（后续 `turn_finished` 无条件替换正在播放的 `audio.src`）；(3) 最小噪声输入（`。` / `嗯。`）触发完整 LLM/TTS 轮的可听回复。

Repair the client multi-turn voice-state guards to prevent (1) stale-turn cross-talk (a delayed OLD-turn TTS URI / playback / UI update still taking effect), (2) playback preemption (a later `turn_finished` unconditionally replacing the playing `audio.src`), and (3) a trivial/noise input (`。` / `嗯。`) producing an audible full LLM/TTS reply.

### 3.1 允许修改范围 / Allowed surface

| 文件 / File | 改动 / Change |
| --- | --- |
| `src/voice/ownerContinuousVoiceFrameHelper.ts` | 新增纯函数 `evaluatePlaybackTurnGuard`、`evaluateMinContentGate` + 常量 `OWNER_CONTINUOUS_VOICE_MIN_CONTENT_FILLERS` / New pure `evaluatePlaybackTurnGuard`, `evaluateMinContentGate` + filler constant |
| `src/voice/realtimeLatencyReport.ts` | 新增 payload-free 枚举 `REALTIME_PLAYBACK_END_REASONS` + `isRealtimePlaybackEndReason` / New payload-free playback-end-reason enum + guard |
| `public/debug-console-owner-continuous-voice.js` | 镜像纯护栏 + active-turn/generation 状态 + `registerVoiceTurn`/`recordPlaybackStart`/`recordPlaybackEnd`/`recordPlaybackStale`/`evaluateMinContent` + post-barge 上限 + playbackRecords 导出 / Mirror guards + active-turn state + new APIs + post-barge cap + playbackRecords export |
| `public/debug.html` | `turn_finished` 注册 active turn + min-content gate；`updateAudioWidget` 加 active-turn 护栏 + supersede + 记录；播放 end 区分 natural/interrupt / Register active turn + min-content gate on `turn_finished`; guard `updateAudioWidget`; distinct end reasons |
| tests | `ownerContinuousVoiceFrameHelper.test.ts`、`debugConsoleOwnerContinuousVoice.test.ts`、`realtimeLatencyReport.test.ts` 扩展 / extended |

### 3.2 禁止项（全部遵守）/ Prohibitions (all honored)

不改 `turnController` / `DuplexOrchestrator` / WebSocket schema / provider interface / registry；不启用 production playback；不提升 `runtime_ready/runtime_enabled/client_visible`；不启用 micro-response playback；不实现 streaming TTS；不提交音频/模型/二进制；不触 Walla WEM / Google Drive mirror。

No `turnController` / `DuplexOrchestrator` / WS schema / provider-interface / registry change; no production playback; no `runtime_ready/runtime_enabled/client_visible` promotion; no micro-response playback; no streaming TTS; no audio/model/binary committed; Walla WEM / Google Drive mirror untouched.

---

## 4. B — active voice turn guard / 活跃语音轮护栏

引入客户端单调代际计数器 `activeGeneration`（`generationCounter` 每个 `turn_finished` 自增）与 `activeTurnId`。`turn_finished` 一到，`registerVoiceTurn(turnId)` 即把该轮记为最新 active 轮并自增 generation。

A monotonic client-side `activeGeneration` (the `generationCounter` increments on every `turn_finished`) plus `activeTurnId` are introduced. On `turn_finished`, `registerVoiceTurn(turnId)` records it as the latest active turn and bumps the generation.

- 纯判定 / pure decision：`evaluatePlaybackTurnGuard({candidateGeneration, activeGeneration, playingGeneration})` →
  - `candidateGeneration < activeGeneration` ⇒ `{allow:false, reason:"stale_turn_discarded"}`（旧轮迟到，丢弃）；
  - 否则 `{allow:true, reason:"active_turn_accept"}`，且若有更旧的 generation 正在播放则 `supersededGeneration` 指向它。
- `updateAudioWidget` 是 async（HTTP HEAD 探测）：在调用起点**捕获** `capturedGeneration` 与 `capturedAssistantText`；探测返回后用 `evaluatePlaybackTurnGuard(capturedGeneration)` 判定：
  - 旧轮 ⇒ `recordPlaybackStale(...)`（记 `stale_turn_discarded` + `playback_stop`），**不**设 `audio.src`、**不** autoplay；
  - 新轮且有更旧轮在播 ⇒ 先 `recordPlaybackEnd("newer_turn_superseded")` + `pause()`（**可观测**，非静默），再设新 src。
- 日志 / logs：`active_voice_turn_set`、`active_generation_set`、`stale_turn_discarded`。

This makes "the question I asked turns ago is answered now" impossible to manifest as stale audio: only the latest active turn can set src / autoplay / update playback state / be ended.

---

## 5. C-1 — playback completion guard / 播放完整性护栏

后续 `turn_finished` 不再无条件替换正在播放的 `audio.src`：若 active 护栏判定需要替换且有更旧轮在播，旧轮以 `newer_turn_superseded` **可观测停止**（先记录后 `pause`）；若来者是陈旧旧轮则直接丢弃。每次播放结束都有明确 reason：

A later `turn_finished` no longer unconditionally swaps the playing `audio.src`: when the guard accepts a newer turn over an older still-playing one, the older one is stopped OBSERVABLY as `newer_turn_superseded` (record-then-pause); a stale older arrival is discarded. Every termination carries an explicit reason:

- `playback_end_natural` — `<audio>` 自然播完（仅 `ended` 事件）。
- `playback_stop(owner_live_barge_in)` — barge-in / 手动停止 / 服务端 `stop_playback`（`pause` 事件）。
- `playback_stop(newer_turn_superseded)` — 新 active 轮取代旧播放。
- `playback_stop(stale_turn_discarded)` — 旧轮迟到产物在播放前被丢弃。

`recordPlaybackEnd` **幂等**：仅首个终止者被记录，故 barge-in 先记 `owner_live_barge_in`、随后浏览器 `pause` 不会重复计数；supersede 已记录后续 `pause` 亦 no-op。

`recordPlaybackEnd` is **idempotent**: only the first terminator is recorded, so a barge-in records `owner_live_barge_in` and the follow-up browser `pause` is a no-op; a supersede record likewise absorbs the trailing `pause`.

### 5.1 可观测字段 / Observable fields

针对「`assistantText` 完整但只播前半句」的 C 现象，每条 playback record 携带：`turnId`、`generation`、`audioUri`、`assistantText`、`ttsRequestText`、`playbackStartTurnId`、`playbackEndReason`、`played`。`assistantText` 与 `ttsRequestText` 取自 `turn_finished.payload.assistantText`（服务端整段文本，也是 TTS 请求文本）。这些经 `exportLog()` 的 `playbackRecords` 导出——**不含任何音频载荷**（无 `pcm16Base64`）。

For the C symptom ("complete `assistantText`, only first half spoken"), every playback record carries `turnId` / `generation` / `audioUri` / `assistantText` / `ttsRequestText` / `playbackStartTurnId` / `playbackEndReason` / `played`. `assistantText` and `ttsRequestText` come from `turn_finished.payload.assistantText` (the server's whole-turn text, which is also the TTS request text). They export via `exportLog()`'s `playbackRecords` — with **no audio payload** (no `pcm16Base64`).

---

## 6. C-2 — minimum content gate / 最小内容门

纯文本分类器 `evaluateMinContentGate(text)` 判定：空白 ⇒ `empty`；纯标点（`。`、`，。！？`、`...`、`、`）⇒ `punctuation_only`；单个非词性填充（`嗯`/`呃`/`唔`/`额`/`uh`/`um`/`erm`/`hmm`/`mm`/`mhm`，`嗯。`→核心`嗯`）⇒ `filler_only`；其余 `accept`。客户端在 `turn_finished` 时对 `transcript.text_final` 跑该门：若 `suppress` ⇒ 记 `min_content_suppressed`、**跳过** `updateAudioWidget`（即跳过产物探测 + autoplay），Owner 听不到对噪声的回复。

A pure text classifier `evaluateMinContentGate(text)`: whitespace ⇒ `empty`; pure punctuation (`。`, `，。！？`, `...`, `、`) ⇒ `punctuation_only`; a single non-lexical filler (`嗯`/`呃`/`唔`/`额`/`uh`/`um`/`erm`/`hmm`/`mm`/`mhm`; `嗯。`→core `嗯`) ⇒ `filler_only`; else `accept`. On `turn_finished` the client runs this gate over `transcript.text_final`: if `suppress`, it records `min_content_suppressed` and **skips** `updateAudioWidget` (skipping the artifact probe + autoplay), so the Owner hears no reply to noise.

**不误杀正常短句 / no false suppression**：`在吗`、`等一下`、`继续`、`讲故事`、`你好`，以及有意义的单字 `好`/`停`/`对` 与双字 `嗯嗯` 均 `accept`（已单测覆盖）。

**治理说明 / governance note**：禁止改服务端，故本门是**客户端等价实现**——它抑制的是 dev-console 的**可听回复**，并不阻止服务端已经跑过的 LLM/TTS（那需要触碰冻结的 VAD / turn lifecycle，属 A 的服务端 DEC）。从 Owner 体验看，`。`/`嗯。` 不再产生可听回复，正是 C 要求的现象消除。

The gate is the **client-side equivalent**: it suppresses the dev-console **audible reply**, it does not prevent the server LLM/TTS that already ran (that would touch the frozen VAD / turn lifecycle → the A server DEC). From the Owner's experience, `。`/`嗯。` no longer produce an audible reply, which is exactly the C symptom being removed.

---

## 7. post-barge state hygiene / barge-in 后状态收敛

- barge-in commit 后已 `setPlaybackActive(false)`（既有）；浏览器 `pause` 事件经 `recordPlaybackEnd("owner_live_barge_in")` 收敛播放记录。
- `chunks_sent_after_barge_in` 不再无界增长：`registerVoiceTurn` 在新轮到来时关闭 post-barge 窗口（`bargeInCommitted=false`、计数清零、记 `post_barge_window_closed{reason:turn_registered}`）；若窗口内迟迟无新轮，`handleSamples` 在累计达 `POST_BARGE_MAX_FRAMES`(1500≈30s) 时自动关闭（`reason:max_frames`）。
- 仅当前 post-barge utterance 驱动下一轮；未在客户端实现需要服务端 schema / 冻结路径的短 utterance end（保持 HARD STOP 边界，转 A DEC 处理）。

- After a barge-in commit `setPlaybackActive(false)` already fires; the browser `pause` then converges the playback record via `recordPlaybackEnd("owner_live_barge_in")`.
- `chunks_sent_after_barge_in` can no longer grow unbounded: `registerVoiceTurn` closes the post-barge window when a new turn arrives (`bargeInCommitted=false`, counter reset, `post_barge_window_closed{reason:turn_registered}`); if no new turn arrives, `handleSamples` auto-closes at `POST_BARGE_MAX_FRAMES` (1500 ≈ 30s, `reason:max_frames`).
- Only the current post-barge utterance drives the next turn; a client-only short-utterance end that would need server schema / a frozen path was NOT implemented (HARD STOP preserved → A DEC).

---

## 8. 测试 / Tests

| 用例 / Case | 位置 / Location |
| --- | --- |
| stale older turn cannot set audio src | `evaluatePlaybackTurnGuard` 纯测 + module 测 |
| newer active turn can set audio src | 纯测 + module 测 |
| current playing audio not silently replaced by stale turn | module 测（playingGeneration 不变 + 旧轮 discard） |
| barge-in stops only current active turn | module `recordPlaybackEnd("owner_live_barge_in")` 幂等测 |
| stale turn playback event ignored | `recordPlaybackStale` played=false 测 |
| pure punctuation / empty / filler suppressed | 纯测 + module 测（`min_content_suppressed`） |
| normal short commands not suppressed | 纯测 + module 测 |
| playback end reason recorded | module natural / supersede / barge-in 测 |
| production default blocked | `productionPlaybackEnabled===false` |
| micro-response off | 无 micro-response 启用 API |
| no audio payload exported | exportLog 无 `pcm16Base64` |
| debug.html wiring | `registerVoiceTurn` / `evaluateMinContent` / `evaluatePlaybackTurnGuard` / `recordPlayback*` / 区分 natural vs interrupt / 无 `audioUrl`/`audio_url` |
| playback-end-reason 枚举 | `realtimeLatencyReport.test.ts` |

6 个受影响测试文件 468 passed（+30）；完整 `npm test` 与 `after:verify` 见 §9。

6 affected test files: 468 passed (+30); the full `npm test` + `after:verify` are recorded in §9.

---

## 9. 验证 / Validation

见 CHANGELOG 同条与提交记录。命令：`npm test`、`npm run docs:check-bilingual`、`python3 -m json.tool Docs/DOC_MANIFEST.json`、`Docs/Voice_Assets/*.json` 校验、`git diff --check`、`npm run after:verify`。

See the matching CHANGELOG entry + the commit. Commands: `npm test`, `npm run docs:check-bilingual`, `python3 -m json.tool Docs/DOC_MANIFEST.json`, `Docs/Voice_Assets/*.json` validation, `git diff --check`, `npm run after:verify`.

---

## 10. 完成 checkpoint / Completion checkpoint

- `activeVoiceTurnId` / `generationId`：**已落地**（`activeTurnId` + 单调 `activeGeneration`/`generationCounter`，`registerVoiceTurn` 每轮自增）。
  `activeVoiceTurnId` / `generationId`: **landed** (`activeTurnId` + monotonic `activeGeneration`/`generationCounter`, bumped per turn by `registerVoiceTurn`).
- stale turn discard：**是**（`evaluatePlaybackTurnGuard` 对 `candidate<active` 返回 `stale_turn_discarded`，`updateAudioWidget` 据此不设 src / 不 autoplay）。
  stale turn discard: **yes**.
- 播放抢断被阻止：**是**（更旧轮被 `newer_turn_superseded` 可观测停止后才换 src；陈旧来者直接丢弃；无静默抢断）。
  playback preemption blocked: **yes** (observable supersede, never silent).
- min-content gate：**已落地**（客户端 `evaluateMinContent`，记 `min_content_suppressed`）。
  min-content gate: **landed**.
- `。` / `嗯。` 不再触发完整回复：**是**（被门抑制，跳过产物探测 + autoplay；从 Owner 体验看无可听回复；正常短句不误杀）。
  `。` / `嗯。` no longer trigger an audible reply: **yes** (suppressed before playback; real short phrases unaffected).
- TTS request text 与 assistantText 可观测：**是**（playback record 的 `assistantText` + `ttsRequestText`，源自 `turn_finished.payload.assistantText`）。
  TTS request text & assistantText observable: **yes**.
- playbackEndReason 可观测：**是**（`playback_end_natural` / `owner_live_barge_in` / `newer_turn_superseded` / `stale_turn_discarded`，经 `exportLog().playbackRecords`）。
  playbackEndReason observable: **yes**.
- 是否仍需 A 服务端 DEC：**可能仍需**。本 WP 仅消除客户端 B+C；Doc 191 §16 已坐实 A 是**服务端 VAD endpointing 停滞**（停滞 100% 在 `asr_final` 之前，客户端帧持续上行）。B+C 不能修复服务端迟迟不收尾导致的**长间隔/无回复**。建议 Owner 现场再验：若多轮间隔仍 19–96s，则 A 服务端 DEC（max-utterance 强制收尾 + 收紧 continuous endpointing）仍必要。
  A server DEC still needed: **likely yes** — B+C only remove client symptoms; A (server VAD endpointing stall, confirmed in Doc 191 §16) still needs its own DEC if the long inter-turn gaps persist.
- 是否需 Owner 再导出一轮 live log：**是**。请 Owner 用 `?duplexDevLoopV0=1&ownerContinuousVoiceV0=1&realtimeLatencyV0=1` 硬刷新、戴耳机，跑多轮 + 噪声输入 + barge-in，导出 owner-continuous-voice log（含新 `playbackRecords`）+ latency report，用于确认 B+C 现场生效并判断 A 是否仍需起 DEC。
  Owner live-log re-export: **yes** — hard-refresh with the three dev flags, headphones, run multi-turn + noise + barge-in, export the owner-continuous-voice log (now incl. `playbackRecords`) + latency report.

---

## 11. Redlines / 红线

- 仅改 `src/voice/ownerContinuousVoiceFrameHelper.ts`、`src/voice/realtimeLatencyReport.ts`、`public/debug-console-owner-continuous-voice.js`、`public/debug.html`、`tests/voice/ownerContinuousVoiceFrameHelper.test.ts`、`tests/ui/debugConsoleOwnerContinuousVoice.test.ts`、`tests/voice/realtimeLatencyReport.test.ts`、`Docs/192_*`、`Docs/DOC_MANIFEST.json`、`CHANGELOG.md`、`WORKING_ON.md`。
- 未改 `turnController` / `DuplexOrchestrator` / WebSocket schema / `ClientMessage` / `ServerMessage` / provider interface / registry / 任何冻结路径。
- 未启用 production / 默认 / micro-response playback；未提升 `runtime_ready/runtime_enabled/client_visible`；未实现 streaming TTS。
- 未提交音频/模型/二进制；未触 Walla WEM / Google Drive mirror；未新建 DEC。
- Changed only the files above; no frozen path / WS schema / provider-interface / registry change; no production/default/micro-response playback; no runtime-flag promotion; no streaming TTS; no audio/model/binary committed; Walla WEM / Google Drive mirror untouched; no new DEC.
