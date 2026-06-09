# Doc 191 — JOI 语音 Owner 连续多轮停滞·根因分析

# Doc 191 — JOI Voice Owner Continuous Multi-turn Stall · Root-cause Analysis

> 文档类型：根因分析记录（dev-only;`WP-VOICE-OWNER-CONTINUOUS-MULTITURN-STALL-ROOT-CAUSE-ANALYSIS`;docs-only;分析优先,不实现修复)。
> Document type: root-cause analysis record (dev-only; `WP-VOICE-OWNER-CONTINUOUS-MULTITURN-STALL-ROOT-CAUSE-ANALYSIS`; docs-only; analysis-first, no fix implemented).

---

## 1. 标题与判定 / Title & verdict

**判定 / Verdict：`NEEDS_OWNER_LOG`（代码证据已强力收敛,但失败轮的逐轮证据缺失,须 Owner 导出客户端 latency 报告定位「最后成功标记」后才能确定修复面是 client-only 还是需 DEC）。**

The static code evidence strongly narrows the cause, but the per-turn evidence for the failing turn is missing; the Owner must export the browser latency report so the "last successful marker" can pin whether the fix is client-only or requires a DEC.

---

## 2. 当前 HEAD / 工作树 / Current HEAD & working tree

- HEAD：`cf0a479`（docs(voice): ratify owner continuous live barge-in fix as dec-130）= `origin/main`。
- 工作树 / working tree：clean,唯一未跟踪为 Walla WEM 报告（未触碰）。
- 分支 / branch：`main` 跟踪 `origin/main`,同步。
- HEAD: `cf0a479` = `origin/main`; working tree clean except the untracked Walla WEM report (untouched); `main` tracks `origin/main`.

---

## 3. 已检查文件 / Files inspected（只读 / read-only）

- 客户端 / client：`public/debug-console-owner-continuous-voice.js`、`public/debug.html`（WS 消息处理、`wireOwnerContinuousVoice`、`wireOwnerVoicePlaybackLatency`、`updateAudioWidget`）。
- 服务端 / server（冻结,仅读）：`src/orchestrator/turnController.ts`、`src/orchestrator/duplexOrchestrator.ts`、`src/audio/vad.ts`、`src/session/sessionManager.ts`、`src/providers/providerFactory.ts`。
- 运行日志 / runtime log：`/tmp/joi_real_server_8893.log`（非 Git;仅含 boot + 大量 `artifacts/memory` EACCES,见 §8/§11）。
- 参考文档 / docs：`Docs/184/185/186/187/188/189/190`、DEC-121/127/128/130。

---

## 4. 事件流摘要 / Event flow summary

正常单轮（continuous 模式）/ a normal turn (continuous mode)：

1. 客户端采集 → 24kHz 单声道 PCM16 → 20ms 帧 → `audio_chunk` 上行（continuous 模式下,JOI 不播放时**连静音帧也持续上行**）。
   Client capture → 24kHz mono PCM16 → 20ms frames → `audio_chunk` uplink (in continuous mode, **even silence frames stream continuously** while JOI is not playing).
2. 服务端 VAD（`RMSVAD`）逐帧累计:语音 → `isSpeechStart` 建 turn;静音累计 `silenceMsToEnd`(默认 500ms) → `isSpeechEnd`。
   Server VAD accumulates per-frame: speech → `isSpeechStart` creates the turn; silence accumulating to `silenceMsToEnd` (default 500ms) → `isSpeechEnd`.
3. `isSpeechEnd` → `flushFinal`;异步 ASR（SenseVoice）走 **DEC-121 deferred-final**:返回非 final 时挂起 `pendingFinal`,**在后续帧上轮询** `awaitFinal` 或到 deadline（≈2.25s）才 finalize。
   `isSpeechEnd` → `flushFinal`; the async ASR (SenseVoice) uses **DEC-121 deferred-final**: a non-final best-effort suspends a `pendingFinal` that is **polled on subsequent frames** until `awaitFinal` resolves or the bounded deadline (≈2.25s) elapses.
4. `transcript_final` → `runAssistantTurn`（thinking → speaking → LLM + CosyVoice3 TTS）→ `turn_finished`。`finishTurn` 在此清空 `activeTurnId`。
   `transcript_final` → `runAssistantTurn` (thinking → speaking → LLM + CosyVoice3 TTS) → `turn_finished`. `finishTurn` clears `activeTurnId` here.
5. 客户端在 `turn_finished` **之后**下载产物并由 `<audio>` 播放 → `play` 事件 → `setPlaybackActive(true)`,武装现场 barge-in。
   The client downloads the artifact **after** `turn_finished` and plays it via `<audio>` → `play` event → `setPlaybackActive(true)`, arming live barge-in.
6. 播放期:客户端**抑制静音/回授帧**（`self_trigger_suppressed`,不上行）,仅上行达阈语音帧（`live_speech_barge_in_accept`）;3 帧去抖 → barge-in commit → `setPlaybackActive(false)` + 停本地播放。
   During playback the client **suppresses silence/bleed frames** (`self_trigger_suppressed`, not uplinked) and only uplinks above-threshold speech (`live_speech_barge_in_accept`); a 3-frame debounce commits barge-in → `setPlaybackActive(false)` + local stop.

**结构性要点 / structural crux**：服务端的两套收尾机制——VAD `isSpeechEnd` 与 DEC-121 deferred-final——**都是「逐帧驱动」**,需要语音后持续的帧（含静音）到达才能完成；而客户端 no-self-trigger 门在 `playbackActive=true` 时**停止上行静音帧**。两者在多轮叠加时存在耦合风险。

Structural crux: both server finalization mechanisms — VAD `isSpeechEnd` and DEC-121 deferred-final — are **frame-driven** (they need a continuous post-speech frame stream, including silence) to complete; meanwhile the client no-self-trigger gate **stops uplinking silence frames** while `playbackActive=true`. These couple dangerously as turns accumulate.

---

## 5. 复现假设 / Reproduction hypothesis

Owner 现报告:反应变快、能打断,但**第 2/3 轮起 JOI 不再回复,或延迟极长**。「从第 N 轮起一直卡住」的形状提示一个**跨轮累积/锁死状态**,而非单轮偶发。最可能的累积态:

The "stuck from turn N onward" shape points to an **accumulating/latched state**, not a one-off. The likeliest accumulating states:

- (H-A) 客户端 `playbackActive` 卡在 true（某轮 `<audio>` 的 `ended`/`pause` 未触发,或事件丢失）→ 此后所有静音帧被抑制 → 服务端再也凑不齐 `isSpeechEnd`/deferred-final 轮询帧 → **从该轮起一直不回复**。形状最吻合。
  (H-A) Client `playbackActive` latched true (a turn's `<audio>` `ended`/`pause` never fired) → all silence frames suppressed thereafter → the server can never assemble the `isSpeechEnd`/deferred-final polling frames → **no replies from that turn on**. Best shape match.
- (H-B) 服务端 `pendingFinal` 卡死:某轮 speech_end 后帧流恰好中断（播放抑制/Owner 静默）→ `pendingFinal` 未被轮询 resolve;其存在期内每个后续帧在 `turnController` 早返回（第 99-134 行）→ 阻塞后续 turn。
  (H-B) Server `pendingFinal` latched: frames stop exactly during a wait → the pending is never polled to resolution; while it exists every later frame early-returns in `turnController` (lines 99-134), blocking subsequent turns.
- (H-C) per-session VAD `inSpeech` 卡在 true（某轮静音帧被抑制导致 `isSpeechEnd` 从未触发）→ 后续语音被当作同一轮延续,永不干净收尾。
  (H-C) Per-session VAD `inSpeech` latched true (one turn's silence got suppressed so `isSpeechEnd` never fired) → later speech is treated as a continuation, never cleanly finalized.
- (H-D) 纯延迟叠加（LLM+TTS,TTS ~69%,见 Doc 185）造成「极长延迟」观感,但不解释「完全停回复」。
  (H-D) Pure latency stack (LLM+TTS, TTS ~69%, Doc 185) explains "very long delay" but not "fully stops replying".

H-A / H-B / H-C 互相强化:任一造成「某轮帧流缺口」,都会让帧驱动收尾停摆,并可能锁死。

---

## 6. 最可能停滞点（排序）/ Most likely stall point (ranked)

1. **客户端 capture/playback 状态**（H-A）：`playbackActive` 跨轮未可靠复位 → 静音帧被持续抑制。**client-only,落在已授权非冻结面**。
2. **ASR deferred-final / 服务端 turn 生命周期**（H-B）：`pendingFinal` 需后续帧轮询;帧缺口锁死。**服务端冻结路径 → 需 DEC**。
3. **服务端 VAD endpointing**（H-C）：`inSpeech`/`silenceMs` 跨轮污染。**服务端冻结路径 → 需 DEC**。
4. **TTS/LLM 延迟**（H-D）：仅解释延迟,不解释停回复。**非停滞主因**。

哪一个为真,取决于失败轮「最后成功标记」（见 §9 决策树）。

Which is true depends on the failing turn's "last successful marker" (decision tree in §9).

---

## 7. 代码证据 / Evidence from code

- 客户端 continuous 门 / client continuous gate（`public/debug-console-owner-continuous-voice.js` `evaluateGate`）：`playbackActive && !above → self_trigger_suppressed`（不上行）;`!playbackActive → continuous_stream_silence`（上行静音）。即**静音帧是否上行完全取决于 `playbackActive`**。
- 客户端播放状态来源 / playback-state source（`public/debug.html` `wireOwnerVoicePlaybackLatency`）：仅由 `<audio>` 的 `play`/`ended`/`pause` 事件驱动 `setPlaybackActive`;若某轮 `ended`/`pause` 不触发,则 `playbackActive` 卡 true（H-A 入口）。
- 服务端 VAD / server VAD（`src/audio/vad.ts`）：`isSpeechEnd` 仅在 `st.silenceMs >= silenceMsToEnd` 时触发,且 `silenceMs` 只在**有帧到达**时累加 → 帧停则永不收尾;`inSpeech` 为 per-session 持久态（H-C 入口）。
- 服务端 deferred-final / server deferred-final（`src/orchestrator/turnController.ts` 第 99-134、267-312 行）：`pendingFinal` 在后续帧上 resolve;等待中每帧**早返回不产生任何 turn-advancing action**;`awaitFinal` 的 `.then(resolved)` 仅写 `record.resolved`,**必须有后续帧**才会被消费 finalize（H-B 入口）。
- 陈旧 active turn 已排除 / stale active-turn refuted（`src/session/sessionManager.ts` `finishTurn` 第 242-243 行）：completed/failed 时清空 `activeTurnId`,且发生在 `turn_finished` 前 → 客户端播放期服务端 active turn 已空,新轮可干净建立。**假设 4（turn 生命周期陈旧）对正常完成路径不成立**。
- speaking 窗口 ≠ 客户端播放窗口 / server speaking != client playback：服务端 `speaking` 仅在 LLM/TTS 生成期,`turn_finished` 时已转 `listening`;客户端 `<audio>` 在 `turn_finished` **之后**播放。故服务端 barge-in 分支（`turnController` 第 136-145 行,需 `duplexState==="speaking"`)在客户端真实播放期**通常不触发**——这正是 barge-in 必须在客户端本地处理的原因（DEC-130 已追认),也意味着「播放中说话」在服务端是**新轮**而非服务端 barge-in。

---

## 8. 测试/文档证据 / Evidence from tests & docs

- `Docs/185`：服务端 ASR→LLM→TTS 中位 ~5065ms,TTS ~69% —— 解释「极长延迟」感,不解释「停回复」。
- `Docs/187`：barge-in 结构冒烟 7/7（含 S4 播放+静音无自触发、S5 commit、S6 barge-in 后接受下一轮）——但冒烟为**单轮结构**,未覆盖**连续多轮 + 真实 `<audio>` 事件 + 真实帧流缺口**。多轮叠加是冒烟盲区。
- DEC-121：deferred-final 明确为「bounded, non-blocking, 后续帧上 resolve」——与帧驱动耦合一致。
- 运行日志 / runtime log：`/tmp/joi_real_server_8893.log` 仅有 boot + 反复的 `artifacts/memory/*.jsonl` EACCES（目录 root 属主,见 §11）;**服务端 stdout 不打印 turn_started/turn_finished/ASR-final 标记**,故无法据此定位失败轮。

---

## 9. 缺失证据与决策树 / Missing evidence & decision tree

缺失:**失败（第 2/3）轮的客户端 latency 报告**。需 Owner 复现并导出。按失败轮「最后成功标记」判定:

Missing: the **client latency report for the failing (2nd/3rd) turn**. Per the last successful marker:

| 失败轮最后成功标记 / Last marker on failing turn | 结论 / Conclusion | 修复面 / Fix surface |
| --- | --- | --- |
| 无 `audio_chunk_first_sent`（该轮根本没上行帧）| 客户端采集/播放态抑制（H-A）| **client-only,已授权** |
| 有 `audio_chunk_*` 但无 `asr_final_received` | 服务端收尾停摆:VAD endpointing 或 deferred-final（H-B/H-C）| **服务端冻结 → 需 DEC / HARD STOP** |
| 有 `asr_final_received` + `llm_text_received` 但无 `tts_audio_uri_received` | TTS 合成停滞 | TTS 路径（评估,参 DEC-129）|
| 全部标记齐但间隔极大 | 纯延迟（H-D）| 延迟优化（非停滞）|

辅助:同时导出 `Export log`（owner-continuous-voice 日志）核对 `playback_active`/`self_trigger_suppressed`/`barge_in_commit`/`chunks_sent_after_barge_in`/`mic_stop`,判断 `playbackActive` 是否卡 true。

Also export the owner-continuous-voice `Export log` and check `playback_active`/`self_trigger_suppressed`/`barge_in_commit`/`chunks_sent_after_barge_in`/`mic_stop` to see whether `playbackActive` latched true.

---

## 10. 修复面与 DEC 判定 / Fix surface & DEC requirement

- 若为 H-A（客户端 `playbackActive` 跨轮未复位/静音抑制过度）：修复落在 `public/debug-console-owner-continuous-voice.js` + `public/debug.html`（+ `src/voice/ownerContinuousVoiceFrameHelper.ts` 纯 helper + tests),即 DEC-128/130 已授权的非冻结 dev-client 面 → **client-only,无需新 DEC**。下一步 `WP-VOICE-OWNER-CONTINUOUS-MULTITURN-STATE-RESET-FIX-IMPLEMENT`。
- 若为 H-B（deferred-final）或 H-C（VAD endpointing）：触及 `turnController` / `vad` / `DuplexOrchestrator`（冻结运行时）→ **HARD STOP,须先起 DEC**（`WP-VOICE-ASR-DEFERRED-FINAL-MULTITURN-STALL-FIX-DEC` 或 `WP-VOICE-REALTIME-DUPLEX-MULTITURN-TURN-LIFECYCLE-FIX-DEC`）。
- 若为 TTS：参 DEC-129（流式/分段 TTS 评估,未授权实现）。

- If H-A: fix stays on the DEC-128/130-authorized non-frozen dev-client surface → **client-only, no new DEC**; next `WP-VOICE-OWNER-CONTINUOUS-MULTITURN-STATE-RESET-FIX-IMPLEMENT`.
- If H-B/H-C: touches frozen `turnController`/`vad`/`DuplexOrchestrator` → **HARD STOP, DEC required first**.
- If TTS: see DEC-129.

**本 WP 未实现任何修复**（分析优先;根因未唯一确定,且部分候选落在冻结面）。
**This WP implements no fix** (analysis-first; the cause is not yet uniquely determined and some candidates are on the frozen surface).

---

## 11. 环境异常（非停滞主因）/ Environmental anomaly (not the stall cause)

- `artifacts/memory/` 目录为 **root 属主**（残留自更早的 root tmux runtime),致 dev 服务每轮 `working.jsonl`/`episodic.jsonl` 写入 **EACCES**。该错误被 MemoryManager 内部捕获并仅记日志,**非致命**、不阻断回合（turn_1 也会触发,而 Owner 称 turn_1 正常）→ 非多轮停滞主因。
- 建议（环境,非代码、非冻结）：将该目录改为 agent 可写后重启 dev 服务,以消除日志噪音。**本 docs-only WP 不执行该变更**。
- The `artifacts/memory/` directory is **root-owned** (left over from an earlier root tmux runtime), causing per-turn `working.jsonl`/`episodic.jsonl` **EACCES**. MemoryManager catches and logs it; it is **non-fatal** and does not block turns (turn 1 would also hit it, yet the Owner reports turn 1 works) → not the multi-turn stall cause. Suggested environmental (non-code, non-frozen) cleanup: make the dir agent-writable and restart; **not performed in this docs-only WP**.

---

## 12. 推荐下一步 WP / Recommended next WP

**`WP-VOICE-OWNER-CONTINUOUS-MULTITURN-LIVE-TRACE-CAPTURE`** —— 由 Owner 复现 ≥3 轮（含一次 barge-in + 一个失败的第 2/3 轮）并导出 dev-only latency 报告 + owner-continuous-voice 日志（无音频载荷),回贴 JSON / 事件序列。据 §9 决策树定位后,再二选一:

- client-only → `WP-VOICE-OWNER-CONTINUOUS-MULTITURN-STATE-RESET-FIX-IMPLEMENT`;
- 服务端冻结 → `WP-VOICE-ASR-DEFERRED-FINAL-MULTITURN-STALL-FIX-DEC` 或 `WP-VOICE-REALTIME-DUPLEX-MULTITURN-TURN-LIFECYCLE-FIX-DEC`。

**`WP-VOICE-OWNER-CONTINUOUS-MULTITURN-LIVE-TRACE-CAPTURE`** — the Owner reproduces ≥3 turns (incl. one barge-in + a failing 2nd/3rd turn) and exports the dev-only latency report + owner-continuous-voice log (no audio payload), pasting the JSON / event sequence; then route per §9 to either the client-only fix or the DEC-gated server fix.

---

## 13. Owner 需要的操作 / Owner action needed

- 导出 latency 报告 / export latency report：**是 / yes**。
- 复现步骤 / reproduce：硬刷新 → Start mic → Continuous → 第 1 轮正常对话 → 第 2 轮（含一次播放中打断）→ 复现第 2/3 轮停滞/极长延迟 → 点「Export latency report」+「Export log」。
- flags：`?duplexDevLoopV0=1&ownerContinuousVoiceV0=1&realtimeLatencyV0=1`。
- 回贴 / paste back：两份 JSON 或事件序列摘要（**不含音频载荷**）。

---

## 14. 红线遵守 / Redlines

- 只读分析;未改 `src/**`/`public/**`/`tests/**`;未动 frozen runtime / `turnController` / `DuplexOrchestrator` / WS schema / provider 接口 / registry / runtime 标志;未启用 production / micro-response 播放;未实现流式 TTS;未提交音频/模型/二进制;未触 Walla WEM;未改 Google Drive 镜像;未 reset/stash/checkout/clean。
- Read-only analysis; no change to `src/**`/`public/**`/`tests/**`; no frozen runtime / `turnController` / `DuplexOrchestrator` / WS schema / provider-interface / registry / runtime-flag change; no production / micro-response playback; no streaming TTS; no audio/model/binary committed; Walla WEM untouched; Google Drive mirror not edited; no reset/stash/checkout/clean.

---

## 15. 参考 / References

- `Docs/184`(Owner 现场判定)、`Docs/185`(延迟分解)、`Docs/186/187`(barge-in 计划/冒烟)、`Docs/188`(DEC-129 流式 TTS 评估)、`Docs/190`(DEC-130 barge-in 追认)。
- DEC-121（deferred-final ASR）、DEC-127（duplex dev loop）、DEC-128/130（Owner 连续体验 / barge-in）。
- 代码 / code：`src/orchestrator/turnController.ts`、`src/audio/vad.ts`、`src/orchestrator/duplexOrchestrator.ts`、`src/session/sessionManager.ts`、`public/debug-console-owner-continuous-voice.js`、`public/debug.html`。
