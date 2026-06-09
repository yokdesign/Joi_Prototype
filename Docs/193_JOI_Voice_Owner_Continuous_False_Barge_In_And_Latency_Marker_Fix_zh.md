# Doc 193 — JOI 语音 Owner 连续·假 barge-in 与延迟标记修复

# Doc 193 — JOI Voice Owner Continuous · False Barge-in & Latency-Marker Fix

> 文档类型：实现记录（dev-only;`WP-VOICE-OWNER-CONTINUOUS-FALSE-BARGE-IN-AND-LATENCY-MARKER-FIX`;仅客户端 D + C(latency);A 服务端 VAD/ASR endpoint DEC **暂不起**）。
> Document type: implementation record (dev-only; `WP-VOICE-OWNER-CONTINUOUS-FALSE-BARGE-IN-AND-LATENCY-MARKER-FIX`; client-only D + C(latency); the A server-side VAD/ASR endpoint DEC is **NOT raised here**).

---

## 1. 标题与判定 / Title & verdict

**判定 / Verdict：`FALSE_BARGE_IN_AND_LATENCY_MARKER_FIXED_OWNER_LIVE_VERIFY_PENDING`。**

本 WP 落地两个客户端问题：**D（回声触发的假 barge-in）** 与 **C（latency marker 跨回合未复位）**。全部限定在 DEC-128 / DEC-130 已授权的 dev-client 面（`public/**` + 纯 `src/voice/**` 助手 + tests），**零冻结路径改动**。A（服务端 VAD/ASR endpointing 停滞）按 Owner 指示**暂不起 DEC**，待本 WP 现场复测后再判断是否起 `WP-VOICE-REALTIME-DUPLEX-MULTITURN-TURN-LIFECYCLE-FIX-DEC`。

This WP lands two client-side problems: **D (echo-driven false barge-in)** and **C (latency marker not reset across turns)**, strictly on the DEC-128 / DEC-130-authorized dev-client surface (`public/**` + pure `src/voice/**` helpers + tests), with **zero frozen-path edits**. A (server VAD/ASR endpointing stall) is **NOT raised as a DEC** per the Owner's instruction, pending live re-verification.

---

## 2. 现场证据 / Evidence motivating this WP

Owner 在真实 provider（SenseVoice ASR + CosyVoice3 TTS + claude-sonnet-4.5）现场会话导出的 owner log + latency report 显示：

- **D**：3 次播放**全部**以 `owner_live_barge_in` 结束，**没有一次自然播完**；播放期 `barge_in_candidate` 能量 600–1267 反复触发，同时 `self_trigger_suppressed` 也在跑 → AEC 残余回声越过了与普通语音相同的 barge-in 阈值（600）+ 仅 3 帧的低门槛，Joi 把自己打断（"没读完 / 自己打断自己"）。
- **C**：`speechEndToAsrFinalMs=192400ms` 这个绝对值不可信——`audio_chunk_last_sent` 这个 latency 标记跨回合被复用（gen3 与 gen4 复用同一 `t=450574.8`），污染了所有依赖它的判定，使得 A 类的真实定位无法可信进行。

The Owner's live-session exports (owner log + latency report) over the real provider stack showed: (D) all 3 playbacks ended `owner_live_barge_in` with NONE finishing naturally — residual AEC echo (energy 600–1267) repeatedly crossed the same low barge-in bar used for normal speech (threshold 600 + only 3 frames), so JOI interrupted itself; (C) the `audio_chunk_last_sent` latency mark was reused across turns (gen3 and gen4 share `t=450574.8`), inflating `speechEndToAsrFinalMs` to a meaningless 192400ms and making a trustworthy A-class diagnosis impossible.

---

## 3. 当前 HEAD / 基线 / Current HEAD & baseline

- 基线 HEAD / baseline：`aa4838b`（fix(voice): guard owner continuous playback by active turn）= `origin/main`（Doc 192 / B+C）。
- 分支 / branch：`main`，跟踪 `origin/main`。
- 工作树 / working tree：仅本 WP 范围内文件改动。
- baseline HEAD `aa4838b` = `origin/main`; branch `main`; working tree carries only this WP's in-scope edits.

---

## 4. 允许修改范围 / Allowed surface

| 文件 / File | 改动 / Change |
| --- | --- |
| `src/voice/ownerContinuousVoiceFrameHelper.ts` | 新增纯函数 `evaluateEchoAwareBargeIn` + 4 个常量（grace/frames-to-commit/multiplier/cooldown） / New pure `evaluateEchoAwareBargeIn` + 4 constants |
| `src/voice/realtimeLatencyReport.ts` | `RealtimeLatencyMark` 加 `cycle`/`generation`;新增 `marksForCycle` + `deriveRealtimeLatencyReportByCycle` / mark gains `cycle`/`generation`; new per-cycle derive |
| `public/debug-console-owner-continuous-voice.js` | 镜像 echo-aware 纯函数 + grace/cooldown 计时状态 + `false_barge_in_suppressed` 日志;latency mark 标 cycle + `bumpCycle`/`deriveByCycle`/`byCycle` 导出 / mirror + timing state + false-barge log + per-cycle latency |
| `public/debug.html` | onFrame 新利用 `bumpCycle()`;`turn_finished` 后复位 `ownerVoiceTurn.lastSentT` / new-utterance cycle bump; per-turn last-sent reset |
| tests | `ownerContinuousVoiceFrameHelper.test.ts`、`debugConsoleOwnerContinuousVoice.test.ts`、`realtimeLatencyReport.test.ts` 扩展 / extended |

---

## 5. 禁止项（全部遵守）/ Prohibitions (all honored)

不改 `turnController` / `DuplexOrchestrator` / WebSocket schema / provider interface / registry；不启用 production playback；不提升 `runtime_ready/runtime_enabled/client_visible`；不启用 micro-response playback；不实现 streaming TTS；不提交音频/模型/二进制；不触 Walla WEM / Google Drive mirror。

No `turnController` / `DuplexOrchestrator` / WS schema / provider-interface / registry change; no production playback; no `runtime_ready/runtime_enabled/client_visible` promotion; no micro-response playback; no streaming TTS; no audio/model/binary committed; Walla WEM / Google Drive mirror untouched.

---

## 6. D — echo-aware 假 barge-in 抑制 / echo-aware false-barge-in suppression

纯函数 `evaluateEchoAwareBargeIn`（`src/voice/ownerContinuousVoiceFrameHelper.ts`，镜像于 `evaluateEchoAwareBargeInPure`）在保留真正 Owner 抢话能力的前提下，加四道护栏（调用方传时间差，函数本身不读时钟）：

1. **grace period**：播放起始 `PLAYBACK_BARGE_IN_GRACE_MS=1000ms` 内不允许 commit（回声在起始最强）。
2. **echo-aware threshold**：播放期 commit 阈值 = `playbackBargeInThreshold` 覆盖值 或 `baseThreshold * PLAYBACK_BARGE_IN_ENERGY_MULTIPLIER(2)`——普通回声通常落在它之下。
3. **frames-to-commit**：需 `PLAYBACK_BARGE_IN_FRAMES_TO_COMMIT=6` 帧（≈120ms）连续证据，单帧尖峰无法 commit。
4. **cooldown**：上次 commit 后 `BARGE_IN_COOLDOWN_MS=800ms` 内封锁再次 commit。

`suppressedFalseBarge=true`（帧高于 base 语音阈值但被护栏拒绝）即调用方记 `false_barge_in_suppressed`（采样防刷屏）的可观测信号。

The pure `evaluateEchoAwareBargeIn` adds four guards while preserving a genuine Owner barge-in (caller passes elapsed-time deltas; the function reads no clock): (1) a 1000ms grace window at playback onset; (2) an echo-aware commit threshold = override or `base * 2`; (3) 6 sustained frames (~120ms) required so a single spike cannot commit; (4) an 800ms post-commit cooldown. `suppressedFalseBarge` is the observable signal the caller logs as `false_barge_in_suppressed`.

`public/debug-console-owner-continuous-voice.js`：`setPlaybackActive(true, nowMsOverride?)` 记 `playbackStartedAtMs`、清 `lastBargeCommitAtMs`；`handleSamples(float32, rate, nowMsOverride?)` 用 echo-aware 纯函数评估，commit 时记 `lastBargeCommitAtMs`。时钟可注入（`nowMsOverride`）使测试确定化;真实 `onaudioprocess` 用 `performance.now()`。

`handleSamples` drives the echo-aware pure function with `msSincePlaybackStart` / `msSinceLastCommit`; the clock is injectable (`nowMsOverride`) for deterministic tests and uses `performance.now()` in the real `onaudioprocess` path.

---

## 7. C — natural playback completion / 自然播放完整收尾

播放结束 reason 保持可观测：`playback_end_natural`（`<audio>` 自然结束 → `ended` → `recordPlaybackEnd("natural")`）、`playback_stop(owner_live_barge_in)`（被真 barge-in/手动停 → `pause`）、`newer_turn_superseded`、`stale_turn_discarded`（Doc 192）。新增 `false_barge_in_suppressed` 事件（**非** playback end reason——播放并未停止，是"或类似记录"）。目标：下一轮现场测试应至少出现一次自然播完，而不再全是 `owner_live_barge_in`。

Playback-end reasons stay observable (`playback_end_natural` via `ended`; `owner_live_barge_in` via `pause`; plus `newer_turn_superseded` / `stale_turn_discarded` from Doc 192). A new `false_barge_in_suppressed` log event is added (NOT a playback-end reason — playback is not stopped; it is the "or similar record" the WP asked for). Goal: the next live test should show at least one natural completion instead of all `owner_live_barge_in`.

---

## 8. C — latency marker per-turn / 延迟标记按回合复位

- `RealtimeLatencyMark` 新增 `cycle`（每次新用户话语 +1）与 `generation`（记录时的 turn-guard 代际，仅交叉引用，不用于分组）。
- 客户端 `latencyMark` 自动给每个标记打 `cycle` + `generation`；`bumpCycle()` 在新话语首帧（onFrame `firstSent` false→true）自增。
- `deriveRealtimeLatencyReportByCycle` / `latencyDeriveByCycle` 按 `cycle` 分组，**严格只用本 cycle 自己的标记**：某轮没有 `audio_chunk_last_sent` 时 `speechEndToAsrFinalMs=null`（诚实），绝不回填上一轮的 last_sent。
- `public/debug.html`：`turn_finished` 消费 `ownerVoiceTurn.lastSentT` 后立即复位为 `null`——下一轮无新帧则不打 `audio_chunk_last_sent`（→null），不再复用陈旧时间戳。
- 导出 `latencyExport()` 新增 `byCycle` 分回合明细;旧 `derived`（全局，会跨回合污染）保留作对照，复测 A 应看 `byCycle`。

`RealtimeLatencyMark` gains `cycle` (incremented per new user utterance) and `generation` (turn-guard generation cross-reference only). `deriveRealtimeLatencyReportByCycle` groups strictly by `cycle` so a turn with no `audio_chunk_last_sent` reports `speechEndToAsrFinalMs: null` instead of reusing the previous turn's last-sent. `debug.html` resets `ownerVoiceTurn.lastSentT = null` right after consuming it on `turn_finished`. Export now carries a `byCycle` breakdown; the legacy global `derived` is kept only as the (polluted) cross-cycle contrast — judge A from `byCycle`.

---

## 9. 测试 / Tests

`tests/voice/ownerContinuousVoiceFrameHelper.test.ts`：grace 抑制、echo-aware 阈值（base<能量<base*2 永不 commit）、单帧尖峰不 commit、持续语音 commit、cooldown 封锁、阈值/帧数覆盖。
`tests/ui/debugConsoleOwnerContinuousVoice.test.ts`：grace 抑制即时回声（集成 + `false_barge_in_suppressed` 可观测）、grace 后真 barge-in 仍 commit、纯函数镜像、自然播完可观测、latency marks 带 cycle、`bumpCycle`、`deriveByCycle` 不跨回合复用 last_sent、`byCycle` 导出无音频载荷、reset 清 cycle、debug.html 接线（`LL.bumpCycle()` / `lastSentT = null`）、production/micro-response 仍封锁。
`tests/voice/realtimeLatencyReport.test.ts`：`marksForCycle`、`deriveRealtimeLatencyReportByCycle`（分回合 vs 全局污染对照）、generation 交叉引用、null cycle 桶。

三文件合计 108 passed（含既有用例,受 grace 影响的旧 barge-in 用例已按 WP 意图更新为 grace-aware 时钟注入）。另 `tests/ui/debugConsoleRealtimeLatency.test.ts` 的 mark 字段回归断言同步更新为 `['cycle','generation','name','t','wall']`。完整 `npm run after:verify` + `vitest run` 全绿（2558 passed / 2 skipped）。

---

## 10. 现场复测建议 / Owner live re-test

Owner 用 `?duplexDevLoopV0=1&ownerContinuousVoiceV0=1&realtimeLatencyV0=1` 硬刷新 + 耳机，跑多轮 + barge-in + `。`/`嗯。`，导出 owner log（含 `false_barge_in_suppressed`）+ latency report（含 `byCycle`）。判定要点：

- 是否出现 `playback_end_natural`（不再全是 `owner_live_barge_in`）；
- 真 Owner 抢话是否仍能 commit；
- `byCycle` 的 `speechEndToAsrFinalMs` 是否可信（不再 192s 级污染）。

若播放能自然完成、且 `byCycle` 可信并显示停在 `asr_final` 之前长期无值 → 才起 `WP-VOICE-REALTIME-DUPLEX-MULTITURN-TURN-LIFECYCLE-FIX-DEC`（A 服务端）。

---

## 11. Redlines / 红线

仅改 `src/voice/{ownerContinuousVoiceFrameHelper,realtimeLatencyReport}.ts` + `public/{debug-console-owner-continuous-voice.js,debug.html}` + 四测试（含同步更新的 `tests/ui/debugConsoleRealtimeLatency.test.ts` mark 字段回归）+ `Docs/193_*` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`;不改 turnController / DuplexOrchestrator / WS schema / provider / registry / 冻结路径;不启用 production / 默认 / micro-response playback;不提升 runtime flags;不实现 streaming TTS;不提交音频/模型/二进制;不触 Walla WEM / Google Drive mirror;未起新 DEC。

Changed only the four in-scope source/public files + four tests (incl. the `tests/ui/debugConsoleRealtimeLatency.test.ts` mark-shape regression synced to the new tags) + `Docs/193_*` + manifest + `CHANGELOG.md` + `WORKING_ON.md`; no frozen / WS-schema / provider / registry change; no production/default/micro-response playback; no runtime-flag promotion; no streaming TTS; no audio/model/binary committed; Walla WEM / Google Drive mirror untouched; created no new DEC.
