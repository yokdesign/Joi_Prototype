# Doc 191 — JOI 语音 Owner 连续多轮停滞·根因分析

# Doc 191 — JOI Voice Owner Continuous Multi-turn Stall · Root-cause Analysis

> 文档类型：根因分析记录（dev-only;`WP-VOICE-OWNER-CONTINUOUS-MULTITURN-STALL-ROOT-CAUSE-ANALYSIS`;docs-only;分析优先,不实现修复)。
> Document type: root-cause analysis record (dev-only; `WP-VOICE-OWNER-CONTINUOUS-MULTITURN-STALL-ROOT-CAUSE-ANALYSIS`; docs-only; analysis-first, no fix implemented).

---

## 1. 标题与判定 / Title & verdict

**初判 / Initial verdict：`NEEDS_OWNER_LOG`（已被 §16 Owner 日志取代 / superseded by §16）。**

**最终判定 / Final verdict（§16 Owner 日志已坐实 / confirmed by Owner logs）：`CONFIRMED_SERVER_SIDE_VAD_ENDPOINTING_STALL_DEC_REQUIRED`。**

Owner 导出的两份 dev-only 日志（`realtime-latency-report` + `owner-continuous-voice-log`,无音频载荷）证实:停滞**100% 发生在 `asr_final_received` 之前**,即**服务端 VAD 端点检测（`isSpeechEnd`）迟迟不触发**;一旦定版,整条 LLM→TTS→下载→播放流水线 `totalSpeechEndToPlaybackStartMs=888ms`(<1s)。客户端帧在所有间隔内**持续上行**(反证 H-A),问题在**服务端冻结路径(VAD/turnController)** → **须先起 DEC**。详见 §16。

The two Owner dev-only logs confirm the stall is **entirely before `asr_final_received`**, i.e. the **server VAD endpoint (`isSpeechEnd`) fails to fire for tens of seconds**; once finalized, the whole LLM→TTS→download→playback pipeline is `888ms` (<1s). Client frames stream **continuously throughout every gap** (refuting H-A); the defect lives on the **frozen server path (VAD/turnController)** → **a DEC is required first**. See §16.

**§17 追加(raw `debug_snapshot`)/ added from the raw `debug_snapshot`**:问题拆为三类——**A** 服务端 endpointing 停滞(§16,冻结→DEC);**B** 客户端无 active-turn/generation-id 护栏 → 陈旧/抢断播放风险(client-only);**C** TTS 文本与 wav **完整**,T4 尾句截断发生在**客户端播放抢断/打断**(client-only),另含 `。`/`嗯。` 等最小输入触发完整轮的 min-content gate 缺失。B/C 必须与 A 一并纳入下一批 WP。 Three classes: **A** server endpointing stall (frozen→DEC); **B** missing client latest-turn guard → stale/preempted playback (client-only); **C** TTS text+wav are complete, the T4 tail-sentence loss is client playback preemption (client-only) + missing min-content gate. B/C must be carried into the next WP batch alongside A.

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

> §9/§12 的「先抓 trace」步骤已由 §16 的 Owner 日志完成,根因已唯一确定为**服务端 VAD 端点检测停摆**。下一步直接进入修复授权,而非再抓 trace。
> The "capture trace first" step of §9/§12 is now satisfied by the Owner logs in §16; the cause is uniquely pinned to **server VAD endpointing**. Proceed straight to fix authorization.

**`WP-VOICE-REALTIME-DUPLEX-MULTITURN-TURN-LIFECYCLE-FIX-DEC`**（首选 / primary）—— 授权服务端冻结路径修复:在 `turnController` 引入**最大语句强制收尾**,和/或收紧 continuous 模式 endpointing 对 always-on + AGC 底噪的鲁棒性。触及 `turnController`/`vad`/`DuplexOrchestrator` → **HARD STOP,须先 DEC**。

可并行的低风险 dev 缓解(若 Owner 同意,落在 DEC-128/130 已授权的非冻结 dev-client 面)**`WP-VOICE-OWNER-CONTINUOUS-AGC-AND-SILENCE-UPLINK-DEV-MITIGATION`**:continuous profile 关闭 `autoGainControl` 并在自判静音时上行真零 PCM,使服务端确定性收尾;与 no-self-trigger 相邻,须 Owner 拍板。

**`WP-VOICE-REALTIME-DUPLEX-MULTITURN-TURN-LIFECYCLE-FIX-DEC`** (primary) — authorize the frozen server-path fix (max-utterance forced finalize and/or hardened continuous endpointing); HARD STOP, DEC first. Optional parallel low-risk dev mitigation on the authorized client surface: `WP-VOICE-OWNER-CONTINUOUS-AGC-AND-SILENCE-UPLINK-DEV-MITIGATION` (disable AGC + true-zero-PCM uplink on judged silence), pending Owner nod.

---

## 13. Owner 需要的操作 / Owner action needed

- 导出 latency 报告 / export latency report：**已完成 / done**（§16 已分析两份 `/tmp/` 日志,根因已坐实)。
- 待 Owner 决策 / Owner decision needed：是否授权 **`WP-VOICE-REALTIME-DUPLEX-MULTITURN-TURN-LIFECYCLE-FIX-DEC`**(服务端冻结修复:最大语句强制收尾 + 收紧 continuous endpointing),以及是否并行允许 dev-client 缓解(关 AGC + 真零 PCM 上行)。
- export latency report: **done** (§16 analyzed the two `/tmp/` logs; root cause confirmed). Owner decision needed: authorize the server-frozen fix DEC and/or the parallel dev-client mitigation.

---

## 14. 红线遵守 / Redlines

- 只读分析(含只读读取 Owner 在 `/tmp/` 的两份 dev-only JSON 日志 + Owner 在对话中提供的 raw `debug_snapshot`,均无音频载荷,未提交);未改 `src/**`/`public/**`/`tests/**`;未动 frozen runtime / `turnController` / `DuplexOrchestrator` / WS schema / provider 接口 / registry / runtime 标志;未启用 production / micro-response 播放;未实现流式 TTS;未提交音频/模型/二进制;未触 Walla WEM;未改 Google Drive 镜像;未 reset/stash/checkout/clean。
- Read-only analysis; no change to `src/**`/`public/**`/`tests/**`; no frozen runtime / `turnController` / `DuplexOrchestrator` / WS schema / provider-interface / registry / runtime-flag change; no production / micro-response playback; no streaming TTS; no audio/model/binary committed; Walla WEM untouched; Google Drive mirror not edited; no reset/stash/checkout/clean.

---

## 15. 参考 / References

- `Docs/184`(Owner 现场判定)、`Docs/185`(延迟分解)、`Docs/186/187`(barge-in 计划/冒烟)、`Docs/188`(DEC-129 流式 TTS 评估)、`Docs/190`(DEC-130 barge-in 追认)。
- DEC-121（deferred-final ASR）、DEC-127（duplex dev loop）、DEC-128/130（Owner 连续体验 / barge-in）。
- 代码 / code：`src/orchestrator/turnController.ts`、`src/audio/vad.ts`、`src/orchestrator/duplexOrchestrator.ts`、`src/session/sessionManager.ts`、`public/debug-console-owner-continuous-voice.js`、`public/debug.html`。

---

## 16. Owner 日志证据与确认根因 / Owner-log evidence & confirmed root cause

Owner 于 `/tmp/` 提供两份 dev-only 导出（无音频载荷）：
- `realtime-latency-report-1781008054819.json`（标记时间线 + `derived`）;
- `owner-continuous-voice-log-1781008046939.json`（593 条客户端事件）。

Owner provided two dev-only exports in `/tmp/` (no audio payload): the realtime latency report (marker timeline + `derived`) and the owner-continuous-voice log (593 client events).

### 16.1 逐轮间隔（墙钟,相对 mic_start）/ Per-turn gaps (wall-clock, rel. to mic_start)

| 轮 / Turn | `asr_final` 时刻 | 距上一轮播放结束的间隔 / Gap from prev playback_end | 该轮是否含 barge-in |
| --- | --- | --- | --- |
| T1 | 14.8s | —（首轮,含说话）| 否 / no |
| T2 | 63.4s | **34.4s** | **否 / no** |
| T3 | 127.2s | **56.4s** | 是（commit @70.3s）|
| T4 | 152.7s | **19.1s** | 是（candidates,无 commit）|
| T5 | 256.3s | **96.9s** | 是（commit @159.4s）|
| T6 | 331.5s | **68.7s** | 是（commit @262.7s）|

**关键 1**：每轮间隔 19-96s,且 **T2 在完全没有 barge-in 的情况下也卡 34s** → 停滞与 barge-in **无关**(barge-in 本身 4 次 commit 全部正常,DEC-130 追认成立)。
**Key 1**: every gap is 19-96s and **T2 stalls 34s with no barge-in at all** → the stall is **independent of barge-in** (the 4 barge-in commits all worked).

### 16.2 停滞发生在 `asr_final` 之前 / The stall is before `asr_final`

`realtime-latency-report` 的 `derived`(取自最后一轮 T6):

```
speechEndToAsrFinalMs:        292.5
asrFinalToLlmMs:                0
llmToTtsReadyMs:              509.2
ttsReadyToPlaybackStartMs:     86.9
audioDownloadMs:              509.1
totalSpeechEndToPlaybackStartMs: 888.6   ← 端点之后整条流水线 < 1s
playbackDurationMs:           6143
```

**关键 2**：一旦 `isSpeechEnd` 触发,`speech_end → asr_final → llm → tts → 下载 → 播放` 仅 **888ms**。故 19-96s 的停滞**不可能**来自 ASR 推理(~0.6s)、deferred-final deadline(≤2.25s)、LLM 或 TTS(Doc 185 中位 ~5s),它们全部远小于观测间隔且在端点之后。停滞 **100% 在到达 `isSpeechEnd`/`asr_final` 之前**。
**Key 2**: once `isSpeechEnd` fires, the whole tail is **888ms**. The 19-96s stall therefore cannot come from ASR inference, the deferred-final deadline (≤2.25s), LLM, or TTS — all are post-endpoint and far smaller. The stall is **100% before reaching `isSpeechEnd`/`asr_final`**.

### 16.3 客户端帧在间隔内持续上行 → 反证 H-A / Client frames stream throughout the gap → H-A refuted

`owner-continuous-voice-log` 事件计数:`chunks_sent_after_barge_in` **477 条采样**(每 25 帧采 1 → ≈ 1.19 万帧 ≈ 238s 帧)、`playback_active`×12、`barge_in_armed`×12、`barge_in_commit`×4、`playback_stop`×4、`client_barge_in_stop`×6。`playback_active` 与 `turn_finished`(`client_barge_in_stop`) **成对正常循环**,间隔期内帧一直在发。

**关键 3**:客户端 **没有** 卡在 `playbackActive=true`、**没有** 停发帧。原排序第一的 H-A(客户端静音抑制锁死)**被实测反证**。服务端在整段间隔内**持续收到帧**,却 19-96s 不产出 `asr_final`。
**Key 3**: the client never latched `playbackActive=true` and never stopped sending frames — **H-A is empirically refuted**. The server keeps receiving frames across the entire gap yet emits no `asr_final` for 19-96s.

### 16.4 确认根因 / Confirmed root cause

落在 §9 决策树的「**有 `audio_chunk_*` 但无 `asr_final_received`**」一行 → 服务端收尾停摆(H-B/H-C),**冻结路径 → 需 DEC**。结合代码:

- 唯一的 turn 定版闸门是 `turnController` 的 `detection.isSpeechEnd`(`src/audio/vad.ts` 第 115-118 行:`st.inSpeech && st.silenceMs >= silenceMsToEnd`)。
- **`turnController`/VAD 中不存在任何「最大语句时长」或基于时间的强制收尾**(全仓 grep `maxUtterance`/`forceFinal`/`maxSpeechMs` 无命中)→ 一旦 `isSpeechEnd` 不触发,turn **无上限地拖**。
- continuous 模式下客户端始终上行(JOI 不播放时连环境噪声也发),且 `getUserMedia` 的 `autoGainControl:true`(见日志 `mic_start.effectiveConstraints`)会在句间**放大环境底噪**;服务端 VAD 须 RMS 连续 `silenceMsToEnd`(dev 预设 500ms)低于结束阈值才收尾。
- **自适应 VAD 默认开启**(`src/config/phase1.ts` 第 74 行 `JOI_VAD_ADAPTIVE !== "false"`,本次启动未关):句中 `inSpeech=true` 时 `noiseFloor` 冻结、结束阈值 = `startThreshold*0.6`;AGC 放大的句间底噪很容易**间歇超过结束阈值**,使 `silenceMs` 反复清零 → `isSpeechEnd` 迟迟不触发。
- deferred-final(H-B)为**次要放大器**:等待期内任一帧被判 `speech_active`(噪声尖峰)即 `turnController` 第 106-111 行 abort pending、退回语音流 → 端点时钟重置。

**确认根因**:**continuous 模式下,服务端 VAD 端点检测(`isSpeechEnd`)在「always-on 上行 + AGC 放大的句间底噪」下无法可靠地凑齐连续 `silenceMsToEnd` 的低能量窗口;由于不存在最大语句强制收尾,turn 被无上限拖到环境噪声终于 settle 才定版——表现为第 2 轮起的 19-96s 停滞乃至「完全不回复」。** 这是**服务端冻结路径**(VAD endpointing / turn 生命周期)缺陷,非客户端、非 barge-in、非 LLM/TTS 延迟。

**Confirmed root cause**: in continuous mode the server VAD endpoint (`isSpeechEnd`) cannot reliably assemble a contiguous sub-threshold `silenceMsToEnd` window under "always-on uplink + AGC-amplified inter-utterance ambient"; with **no max-utterance forced finalize**, the turn is dragged unboundedly until ambient finally settles — i.e. the 19-96s stalls (and occasional "no reply") from turn 2 on. This is a **frozen server-path** defect (VAD endpointing / turn lifecycle), not client, not barge-in, not LLM/TTS latency.

### 16.5 修复面(更新)/ Fix surface (updated)

- **服务端(冻结 → 须 DEC)**,二选一或组合:(a) `turnController` 增加**最大语句时长强制收尾**(到时强制 `flushFinal`);(b) 收紧 continuous 模式的 endpointing(如 server 侧对 always-on 流采用更鲁棒的静音判定 / 提高 `silenceMsToEnd` 对噪声的鲁棒性)。两者均触及冻结运行时 → **HARD STOP**,起 `WP-VOICE-REALTIME-DUPLEX-MULTITURN-TURN-LIFECYCLE-FIX-DEC`。
- **客户端(已授权非冻结面,可作为低风险缓解,但与 DEC-128 no-self-trigger 相邻,建议 Owner 拍板)**:(a) continuous profile 关闭 `autoGainControl`(直接消除句间底噪放大,一行 constraint);(b) 客户端在自判静音时上行**真零 PCM**而非 AGC 底噪,使服务端 RMS=0 必然在 500ms 后收尾。两者都**不放宽** no-self-trigger(反而更保守),落在 `public/debug-console-owner-continuous-voice.js`/`public/debug.html`。

- **Server (frozen → DEC required)**: (a) add a **max-utterance forced finalize** in `turnController`; and/or (b) harden continuous-mode endpointing. Both touch frozen runtime → HARD STOP, open `WP-VOICE-REALTIME-DUPLEX-MULTITURN-TURN-LIFECYCLE-FIX-DEC`.
- **Client (authorized non-frozen surface; low-risk mitigation, but no-self-trigger-adjacent → Owner nod advised)**: (a) disable `autoGainControl` in the continuous profile; (b) uplink true-zero PCM when the client judges silence so server RMS=0 deterministically endpoints after 500ms. Both make uplink **more** conservative (no relaxation of no-self-trigger).

> 本次 §16 仍为 **docs-only**;未实现任何修复(服务端候选在冻结面须 DEC;客户端候选虽在授权面但与 no-self-trigger 相邻,留待 Owner 决策)。
> §16 remains **docs-only**; no fix implemented (server candidates are frozen → DEC; the client candidate, though on the authorized surface, is no-self-trigger-adjacent and left for the Owner to decide).

---

## 17. Debug snapshot 证据与三类问题拆分 / Debug-snapshot evidence & A/B/C split

Owner 追加提供同一会话(`debug-5fdtpm`, **mode=pilot**)的 raw `debug_snapshot`(seq 6350, 截取于 wall `1781007845374`, 含前 6 个 server turn 与完整 event log)。纳入分析后,把问题拆为 A/B/C 三类(不止 A)。

Owner additionally supplied the raw `debug_snapshot` for the same session (`debug-5fdtpm`, **mode=pilot**, captured at wall `1781007845374`, first 6 server turns + full event log). It splits the problem into three classes (not just A).

### 17.1 逐轮事实 / Per-turn facts

| # | turnId(short) | trace | status | startedAt | finishedAt | userText | assistantText | segs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | f0c7713b | :2 | completed | 702580 | 710565 | `。` | 你好，我在这里。有什么想说的或者分享的呢？ | 2 |
| 2 | a717ac25 | :7 | completed | 730837 | 738905 | 能不能给我讲个什么什么？ | 听起来你想听个故事或分享一些东西。你有没有特别想要的主题或者类型呢？ | 2 |
| 3 | 98cdba63 | :12 | completed | 766152 | 770830 | `嗯。` | 你好。听起来你在思考些什么？ | 2 |
| 4 | f8a861f6 | :17 | completed | 775406 | 785071 | 是啊，你给我讲个故事。 | 当然可以。你喜欢什么样的故事呢？温暖、冒险还是奇幻的？ | **3** |
| 5 | 856d8945 | :22 | completed | 811792 | 817753 | 还在吗？jory。 | 我在的。你有什么想说的呢？ | 2 |
| 6 | 67f8f108 | :27 | completed | 834259 | 843130 | 说请你给我讲个故事，你听得清楚吗？ | 我听得清楚。你想听个什么样的故事呢？ | 2 |

### 17.2 Q1 turn 顺序 / Turn ordering — 服务端干净 / server clean

`startedAt` 严格递增;`finishedAt[i] < startedAt[i+1]` 对所有 i 成立;trace seq 2/7/12/17/22/27(每轮 5 事件)连续无交错。每轮 `turn_started → speech_started → speech_ended → thinking → fallback(cloud_delay) → speaking_started → speaking_stopped → turn_finished → listening` 完整闭合,无「旧 turn 后完成/后播放」。**服务端 turn 生命周期无 stale。** 注:每轮都进 `thinking → fallback → speaking`(LLM 慢于 500ms fallback 阈值后 recover),属预期。

Server-side ordering is strictly monotonic with no overlap and no late-completing old turn. (Every turn passes through a `cloud_delay` fallback before speaking — expected given LLM > 500ms.)

### 17.3 Q2 userText↔assistantText 对齐 / Alignment

- 每个 `assistantText` 都对应**同轮**的 `userText`,无「前几轮的问题后几轮才回答」的服务端错位。
- **但**:`空/标点/最小输入也会触发完整 turn+LLM+TTS`:T1 `userText="。"`、T3 `userText="嗯。"` 都生成了完整回复(且多为问候/非续接:T1→"你好，我在这里"、T3→"你好。听起来…"),打断了故事话题线。这正是 Owner 担心的「空 userText / 标点 userText / ASR 噪声也触发 assistantText」——**已确认**。无最小内容门(min-content gate)。
- Owner 感知的「答非所问/答得晚」主要来自:(a) 最小输入轮插入的问候/非续接;(b) A 类巨大间隔让回复迟到;(c) B 类客户端无最新轮护栏的潜在串轨。**不是**服务端把旧问题排到后面回答。

Each `assistantText` matches its own turn's `userText` (no server-side cross-turn displacement). BUT empty/punctuation/minimal inputs (`。`, `嗯。`) still trigger full LLM+TTS turns (mostly greetings/non-sequiturs that break the topic thread) — the "empty/punctuation/noise triggers a reply" concern is **confirmed**; there is no min-content gate.

### 17.4 Q3 late response / stale turn — 服务端无,客户端有潜在风险 / server none, client latent risk

- 服务端:见 §17.2,无 stale。
- 客户端:**关键缺陷——无 active-turn / generation-id 护栏**。`public/debug.html`:每个 `turn_finished` 都无条件 `updateAudioWidget(turnId)` → `audio.src = url` → `maybeAutoplay`(`public/debug-console-realtime-duplex-dev-loop.js` 第 83-104 行,仅 `audio.play()`,不判 turnId)。
- 且 `updateAudioWidget` 是 **async**(HEAD 探测 + 下载),**无顺序护栏**:若旧轮下载慢、新轮下载快,旧轮的 `audio.src=` 可能**最后**生效 → 播放陈旧音频;反之新 `turn_finished` 会用新 src **抢断**正在播放的旧轮音频。
- 服务端 `speaking_stopped`(如 T1 `710565`,生成结束)远早于客户端 `<audio>` 实际播放结束(latency report T1 `playback_end 722993`,约 +12s)→ **服务端 speaking 窗口 ≠ 客户端播放窗口**,客户端播放滞后,放大串轨/抢断窗口。
- 结论:**需要 client-side active voice turn id / generation id,只允许「最新 active turn」驱动 `<audio>` src 与播放**;旧轮的 `turn_finished`/迟到下载不得覆盖或抢断更新轮。本会话 turn 间隔较宽,B 未剧烈显现,但属**结构性必需护栏**。

Client has **no active-turn/generation-id guard**: every `turn_finished` unconditionally swaps `audio.src` and autoplays (turnId-agnostic), and `updateAudioWidget` is async with no ordering guard → a slow old-turn download can win the src race (stale playback) while a new `turn_finished` preempts in-flight playback. Server `speaking_stopped` precedes client `<audio>` end by ~12s, widening the window. A client-side latest-turn guard is structurally required.

### 17.5 Q4 TTS 完整性 / TTS completeness — 文本与 wav 完整,截断在客户端播放 / text & wav complete, cut at client playback

现象:`assistantText="当然可以。你喜欢什么样的故事呢？温暖、冒险还是奇幻的？"`(T4),实际只播到 `…你喜欢什么样的故事呢？`,丢第 3 句枚举 `温暖、冒险还是奇幻的？`。

- snapshot `assistantText` **完整**;`responsePayload.text` **完整**;`responsePayload.sentence_segments` 完整列出 3 句。
- TTS 合成:`duplexOrchestrator` 第 1008 行 `streamSpeak(sessionId, turnId, tts_finalPayload.text, …)`(DEC-072 单轮单次合成)传**整段文本**;`cosyVoiceTtsProvider.streamSpeak` 对**整段**一次性 `trySynthesize`,写**单个** `{turn}.wav`;`maxCharsPerCall=240`(T4 ~25 字,远未触发)→ **无 first-sentence / 句子截断 / 多问号顿号枚举导致的服务端截断**;`sentence_segments` 仅用于文本 chunk 回显,不分多次 TTS。
- 故 **wav 是完整的**。截断只能在客户端播放被提前结束:(a) `barge_in_commit` → `onBargeIn` → `stopPlayback(#turnAudio)`(`debug.html` 第 3519-3521;`pause()`+`currentTime=0`);或 (b) 后续 `turn_finished`(可能由噪声/最小输入触发的新轮)→ `updateAudioWidget` **替换 src 抢断**正在播放的 T4。两者都在 §17.4 的「无最新轮护栏 + 无播放完成保证」之下。
- 本会话伴随大量 barge-in(latency report 4 次 commit + 多次 candidate)与最小输入轮(T1/T3),二者都能切掉 T4 尾句。**结论:C 是客户端播放完成/抢断问题,非 TTS 合成 bug。**

The snapshot `assistantText`, `responsePayload.text`, and the synthesized single wav are all **complete**: TTS gets the whole text (one `streamSpeak` per turn, whole-text `trySynthesize`, one `{turn}.wav`, `maxCharsPerCall=240` not hit, `sentence_segments` not used for separate TTS calls). The dropped 3rd sentence is a **client playback preemption** (barge-in `stopPlayback`, or a later `turn_finished` swapping `audio.src`), i.e. no playback-completion guarantee — not a synthesis truncation.

### 17.6 三类结论与下一 WP / A/B/C conclusions & next WP

- **A — post-barge / continuous endpointing 停滞**(§16):服务端 VAD endpointing 在 AGC 放大的 always-on 流下迟迟不收尾 → 19-96s 停滞。**冻结路径 → DEC**(`WP-VOICE-REALTIME-DUPLEX-MULTITURN-TURN-LIFECYCLE-FIX-DEC`:最大语句强制收尾 + 收紧 continuous endpointing)。并行可选 dev-client 缓解(关 AGC + 自判静音上行真零 PCM)。
- **B — stale turn / late-response playback guard**(§17.4):客户端无 active-turn/generation-id 护栏,async `updateAudioWidget` 无顺序护栏 → 陈旧播放/抢断风险。**修复落客户端已授权非冻结面**(`public/debug.html` + `public/debug-console-realtime-duplex-dev-loop.js`):引入 client-side `activeVoiceTurnId`/`generationId`,仅最新轮可 set src+autoplay,旧轮 `turn_finished`/迟到下载忽略;**client-only,无需新 DEC**(但建议与 A 同批规划)。
- **C — TTS text completeness / playback completion**(§17.5):wav 完整,客户端提前抢断/打断。**修复落客户端**:播放完成保证 + 仅最新轮可被 barge-in 切;区分「真 barge-in 切断」与「被新轮 src 替换切断」并记录 stop reason。**client-only**(与 B 同一面,可合并为一个客户端 WP)。另需 min-content gate 抑制 `。`/`嗯。`/纯标点触发完整轮(turn-admission;若放服务端则冻结→DEC,若放客户端 uplink gate 则非冻结)。

- **A** server endpointing stall → frozen → DEC (+ optional dev-client AGC/zero-PCM mitigation).
- **B** client stale/late playback → add a client `activeVoiceTurnId`/`generationId` guard so only the latest turn drives `<audio>` src/autoplay → **client-only, no DEC**.
- **C** client playback-completion/preemption (wav is complete) → guarantee completion + only the latest turn is barge-in-cut + record stop reason → **client-only** (same surface as B). Plus a min-content gate for `。`/`嗯。`/punctuation-only turns (turn-admission; client uplink-gate = non-frozen, server-side = frozen→DEC).

下一步建议:A 起服务端 DEC;B+C(含 min-content 的客户端部分)合并为一个客户端 WP `WP-VOICE-OWNER-CONTINUOUS-CLIENT-PLAYBACK-TURN-GUARD-IMPLEMENT`(落 `public/debug.html` + dev-loop 模块 + tests,DEC-128/130 已授权面)。

Next: A → server DEC; B+C (plus the client part of the min-content gate) → one client WP `WP-VOICE-OWNER-CONTINUOUS-CLIENT-PLAYBACK-TURN-GUARD-IMPLEMENT` on the DEC-128/130-authorized client surface.
