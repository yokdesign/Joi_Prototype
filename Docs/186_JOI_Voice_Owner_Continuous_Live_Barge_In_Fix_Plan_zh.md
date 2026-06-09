# Doc 186 — JOI 语音 Owner 连续现场 Barge-in 修复计划

# Doc 186 — JOI Voice Owner Continuous Live Barge-in Fix Plan

> 文档类型：实现计划（dev-only;`STAGE-VOICE-OWNER-LIVE-BARGE-IN-FIX-AND-STREAMING-TTS-EVAL` 的 Sub-WP 1;docs-only 计划,不改代码)。
> Document type: implementation plan (dev-only; Sub-WP 1 of `STAGE-VOICE-OWNER-LIVE-BARGE-IN-FIX-AND-STREAMING-TTS-EVAL`; docs-only plan, no code change).

---

## 1. 标题 / Title

`WP-VOICE-OWNER-CONTINUOUS-LIVE-BARGE-IN-FIX-PLAN`（Sub-WP 1）。在实现前,审查当前浏览器现场麦克风/回放代码,定位现场 barge-in 失败根因并给出修复计划。

`WP-VOICE-OWNER-CONTINUOUS-LIVE-BARGE-IN-FIX-PLAN` (Sub-WP 1). Before implementing, review the current browser live-mic / playback code, locate the root cause of the live barge-in failure, and produce a fix plan.

---

## 2. 现场 barge-in 失败的根因 / Current reason live barge-in fails

核心根因(客户端时序错配)/ Core root cause (client-side timing mismatch)：

- JOI 的真实浏览器回放是**客户端 `<audio>`(#turnAudio)** 在 `turn_finished` 之后由 `updateAudioWidget()`→`maybeAutoplay()` 自动播放的(DEC-127 dev loop)。
- JOI's real browser playback is the **client-side `<audio>` (#turnAudio)** auto-played by `updateAudioWidget()` → `maybeAutoplay()` AFTER `turn_finished` (DEC-127 dev loop).
- 但模块的 `playbackActive` 仅由服务端 `state_changed → "speaking"` 驱动(`onServerMessage`)。当 `<audio>` 真正出声时,服务端轮次已结束、早已离开 "speaking" 态,故 `playbackActive` 在真实回放窗口里基本为 false。
- But the module's `playbackActive` is driven ONLY by the server `state_changed → "speaking"` (`onServerMessage`). When the `<audio>` is actually audible, the server turn has already finished and left "speaking", so `playbackActive` is effectively false during the real playback window.
- 因此:(a) Owner 在 `<audio>` 播放期间说话不被当作 barge-in;(b) 即便帧被当作新轮次上行,**没有任何机制去停止本地正在播放的 `<audio>`**(服务端没有「正在播放的轮次」可中断,不会发 `stop_playback`)。Owner 听到旧 WAV 继续播放 → 半双工。
- Hence: (a) Owner speech during `<audio>` playback is not treated as barge-in; (b) even if frames uplink as a new turn, **nothing stops the locally-playing `<audio>`** (the server has no in-flight playback turn to interrupt and emits no `stop_playback`). The Owner hears the old WAV keep playing → half-duplex.

次要因素 / Secondary factors：

- 默认模式是 push-to-talk;连续模式下 `evaluateGate` 在 `playbackActive && above` 时本已 `live_speech_barge_in_accept`(send=true),但因上面的 `playbackActive` 错配,该分支在真实回放期几乎不触发。
- The default mode is push-to-talk; in continuous mode `evaluateGate` already returns `live_speech_barge_in_accept` (send=true) when `playbackActive && above`, but due to the `playbackActive` mismatch above, that branch rarely fires during real playback.
- 浏览器 AEC(echoCancellation/autoGain)会衰减经扬声器回授的 JOI 声音,也可能衰减 Owner 真实语音,使能量低于阈值。属尽力而为,非本修复主线。
- Browser AEC attenuates JOI's speaker bleed and may also attenuate the Owner's voice below threshold. Best-effort, not the main line of this fix.

---

## 3. 播放期间麦克风是否被抑制 / Is mic processing suppressed during playback

- 采集本身不停:`getUserMedia`/AudioContext/ScriptProcessor 在播放期间继续运行,`handleSamples` 持续被调用。
- Capture itself does not stop: `getUserMedia` / AudioContext / ScriptProcessor keep running during playback; `handleSamples` keeps being called.
- 被抑制的是**上行门控**:`evaluateGate` 在 `playbackActive && !above` 返回 `self_trigger_suppressed`(send=false)。但因 §2 的错配,真实回放期 `playbackActive` 多为 false,反而不抑制——问题不是「抑制过度」,而是「没有把客户端播放纳入 barge-in 判定 + 没有停止本地 `<audio>`」。
- What is suppressed is the **uplink gate**: `evaluateGate` returns `self_trigger_suppressed` (send=false) when `playbackActive && !above`. But due to the §2 mismatch, `playbackActive` is mostly false during real playback, so it is not over-suppressing — the problem is "client playback is not part of the barge-in decision + the local `<audio>` is never stopped", not over-suppression.

---

## 4. no-self-trigger 是否过宽 / Is playback-state no-self-trigger too broad

- 设计意图正确:no-self-trigger 只应**抑制静音/低能量**,不应「JOI 说话时静音全部麦克风输入」。
- The intent is correct: no-self-trigger should only **suppress silence / low energy**, not "mute all mic input while JOI speaks".
- 现状的 `shouldSuppressInput`/`evaluateCaptureGate` 已经允许「播放中 + 持续语音 = barge-in 接受」,逻辑面没有过宽;真正缺的是**用客户端 `<audio>` 播放态来驱动该判定**,并在判定 commit 时**停止本地 `<audio>`**。
- The current `shouldSuppressInput` / `evaluateCaptureGate` already allow "during playback + sustained speech = barge-in accept"; the logic is not too broad. What's missing is **driving that decision from the client `<audio>` playback state** and **stopping the local `<audio>` on commit**.

---

## 5. 待修改文件 / Exact files to modify (Sub-WP 2)

| 文件 / File | 改动 / Change |
| --- | --- |
| `src/voice/ownerContinuousVoiceFrameHelper.ts` | 新增纯函数 `evaluateLiveBargeIn`(持续帧去抖:候选/提交/抑制),不改既有导出语义 |
| `public/debug-console-owner-continuous-voice.js` | 镜像 `evaluateLiveBargeIn`;在 `handleSamples` 播放态下检测 barge-in 候选/提交;新增 `onBargeIn` 回调 + setter;新增日志;commit 时 `latencyMark("barge_in_commit")`、停止本地播放 |
| `public/debug.html` | 用 `<audio>` 的 play/ended/pause 驱动 `setPlaybackActive(true/false)`;注入 `onBargeIn` 回调→调用 `__joiRealtimeDuplexDevLoop__.stopPlayback(#turnAudio)`;状态展示 |
| `src/voice/realtimeLatencyReport.ts` | 仅在需要时极小扩展(预计不改;已有 `barge_in_candidate`/`barge_in_commit` 标记) |
| `tests/voice/ownerContinuousVoiceFrameHelper.test.ts` | `evaluateLiveBargeIn` 单测 |
| `tests/ui/debugConsoleOwnerContinuousVoice.test.ts` | 播放态 barge-in 接线/停止/默认关 |
| `tests/ui/debugConsoleRealtimeLatency.test.ts` | 如需,补 barge-in 标记导出无音频 |

---

## 6. 是否在 DEC-128 非冻结面内 / Within DEC-128 non-frozen surfaces

- 是。全部改动落在 dev-only Owner 连续语音客户端面(`public/debug-console-owner-continuous-voice.js`、`public/debug.html`)与纯 helper(`src/voice/*.ts`)+ 测试,均为 DEC-128 授权的非冻结面。
- Yes. All changes land on the dev-only Owner-continuous-voice client surfaces + pure helpers + tests, all DEC-128-authorized non-frozen surfaces.

---

## 7. 是否避免 WebSocket schema / 冻结路径 / WS schema & frozen paths avoided

- 是。修复完全在客户端:用既有 `audio_chunk` 上行(无新字段)与既有 `<audio>` 本地停止(`pause()`+`currentTime=0`);不改 `src/orchestrator/**`、`src/duplex/**`、`src/types.ts`、`src/providers/interfaces.ts`、WS schema。
- Yes. The fix is entirely client-side: existing `audio_chunk` uplink (no new field) + existing local `<audio>` stop; no change to the frozen orchestrator/duplex/types/provider interfaces or the WS schema.
- 若实现中发现必须改冻结路径/WS schema/provider 契约 → HARD STOP 并申请 DEC/例外。
- If implementation turns out to require frozen-path / WS-schema / provider-contract changes → HARD STOP and request a DEC / exception.

---

## 8. 事件模型 / Event model

| 事件 / Event | 触发 / Trigger |
| --- | --- |
| `playback_active` | 客户端 `<audio>` 开始播放(play 事件)→ `setPlaybackActive(true)` |
| `barge_in_armed` | 采集中 + 播放激活 → barge-in 检测就绪 |
| `barge_in_candidate` | 播放期间首个达到阈值的帧(持续计数开始) |
| `barge_in_commit` | 连续达阈帧数 ≥ requiredConsecutive(去抖)→ 提交 barge-in |
| `playback_stop(owner_live_barge_in)` | commit 时停止本地 `<audio>`,停止原因记为 `owner_live_barge_in` |
| `chunks_sent_after_barge_in` | commit 后,Owner 帧作为下一轮继续上行的计数 |
| `self_trigger_suppressed` | 播放期间低能量/静音帧被抑制(不上行、不误触) |

requiredConsecutive 默认 3 帧(~60ms)去抖,避免回授瞬态误触。
requiredConsecutive defaults to 3 frames (~60ms) debounce to avoid transient-bleed false triggers.

---

## 9. 测试计划 / Test plan

helper 单测 / helper tests：

- 播放激活不会完全关闭 barge-in 检测 / playback active does not fully disable barge-in detection。
- 播放期间静音被抑制 / silence during playback is suppressed。
- 播放期间强 Owner 语音 → 候选→提交 / strong speech → candidate → commit。
- self-trigger 抑制不会压制 Owner barge-in 候选 / self-trigger suppression does not suppress the Owner barge-in candidate。
- barge-in 提交携带停止原因 `owner_live_barge_in` / commit carries the stop reason。

UI 单测 / UI tests：

- dev gate 默认关 / dev gate default off。
- 控件门控 / controls gated。
- Owner 现场 barge-in 调用本地播放停止 / playback stop called on owner live barge-in。
- 无 Owner 手势不自动播放 / no autoplay without an Owner gesture。
- micro-response 播放保持关 / micro-response playback remains off。
- 延迟报告不导出音频载荷 / no audio payload exported。
- production 默认阻塞 / production defaults blocked。

---

## 10. 回滚 / 终止开关 / Rollback / kill switch

- 主开关 / Master gate：`?ownerContinuousVoiceV0=1` 或 `JOI_OWNER_CONTINUOUS_EXPERIENCE_V0==="true"`。关闭即全部 barge-in 行为不生效(卡片隐藏、无采集)。
- Master gate: `?ownerContinuousVoiceV0=1` or `JOI_OWNER_CONTINUOUS_EXPERIENCE_V0==="true"`. Off → all barge-in behavior inert (card hidden, no capture).
- 回滚 / Rollback：barge-in commit 仅调用既有 `stopPlayback`(本地 `<audio>` pause/reset)与日志;`git revert` 单个实现提交即可完全恢复;无运行时标志、无 registry、无冻结改动需要回退。
- Rollback: barge-in commit only calls the existing `stopPlayback` + logs; a single `git revert` of the implement commit fully restores; no runtime flag / registry / frozen change to undo.

---

## 11. 红线 / Redlines

- docs-only 计划;不改代码、不实现流式/句级 TTS、不改 provider 接口、不改冻结路径/WS schema、不启用 production 播放、不设 `runtime_ready`/`runtime_enabled`/`client_visible`、不开 micro-response 播放、不动 registry、不提交音频/二进制、不触 Walla WEM、不编辑 Google Drive 镜像。
- Docs-only plan; no code change, no streaming/sentence-level TTS, no provider-interface change, no frozen-path/WS-schema change, no production playback, no runtime flags, no micro-response playback, no registry mutation, no audio/binary commit, Walla WEM untouched, Google Drive mirror not edited.

---

## 12. 参考 / References

- `Docs/185`(延迟分解,裁定 `MIXED_LATENCY_AND_BARGE_IN_FIX_NEXT`)、`Docs/184`(Owner 现场判定)、`Docs/182`/`183`(连续体验硬化)、`Docs/178`(v0 dev loop 冒烟)。
- DEC-128(Owner 连续体验授权)、DEC-127(v0 dev loop 授权)、DEC-115(VAD)、DEC-119(音频走 HTTP)。
- 基线 / Baseline：`d26843a`。
