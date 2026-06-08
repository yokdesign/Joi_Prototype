# Doc 181 — JOI 语音 Owner 连续体验硬化实现计划

# Doc 181 — JOI Voice Owner Continuous Experience Hardening Implementation Plan

> 文档类型：实现计划（docs-only;不实现代码;依 DEC-128/Doc 180 授权范围与真实源码定确切文件/旗标/麦克风采集/降采样/audio_chunk 复用/播放/barge-in/no-self-trigger/AEC/UI/smoke/kill switch)。
> Document type: implementation plan (docs-only; implements no code; per the DEC-128/Doc 180 authorized scope and the real source, pins exact files/flags/mic-capture/downsample/audio_chunk-reuse/playback/barge-in/no-self-trigger/AEC/UI/smoke/kill-switch).

---

## 1. 标题 / Title

`WP-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-IMPLEMENTATION-PLAN`（Sub-WP 2 of `STAGE-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-V0`)。把 DEC-128(Doc 180)授权的 dev-only 浏览器现场麦克风 Owner 体验落为可执行的精确实现蓝图。

`WP-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-IMPLEMENTATION-PLAN` (Sub-WP 2 of `STAGE-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-V0`). Turns the dev-only browser live-microphone Owner experience authorized by DEC-128 (Doc 180) into a precise, executable implementation blueprint.

---

## 2. 状态 / Status

PLAN READY（docs-only）。本计划只规划,不改代码。核心结论:Owner 现场体验可在**零冻结编辑**下交付,实现集中在 `public/debug.html`(非冻结)+ 一个新 `public/debug-console-owner-continuous-voice.js` dev 模块 + 可选一个纯 `src/voice/*` 助手(降采样/门控,纯函数可单测)+ `tests/**` + 一个 `/tmp` smoke harness。复用既有 `audio_chunk` 上行契约与 v0 的 `/audio/tts-audio` 播放 + `stop_playback` barge-in。

PLAN READY (docs-only). This plan only plans; it changes no code. Core conclusion: the Owner live experience can be delivered with **zero frozen edits**, concentrated in `public/debug.html` (non-frozen) + one new `public/debug-console-owner-continuous-voice.js` dev module + optionally one pure `src/voice/*` helper (downsample/gating, pure and unit-testable) + `tests/**` + a `/tmp` smoke harness. It reuses the existing `audio_chunk` uplink contract and the v0 `/audio/tts-audio` playback + `stop_playback` barge-in.

---

## 3. 执行上下文与基线 / Execution context and baseline

执行侧:Win11 Cursor / Opus 4.8 → HIMO-KL-JOI;仓库 `/home/agent/Joi_Prototype`。基线 `955d0ff`(= DEC-128 / Doc 180 落地后,`origin/main`)。源码行号据基线只读扫描。

Execution side: Win11 Cursor / Opus 4.8 → HIMO-KL-JOI; repo `/home/agent/Joi_Prototype`. Baseline `955d0ff` (= after DEC-128 / Doc 180 landed, `origin/main`). Source line numbers per a read-only scan at the baseline.

---

## 4. 既有可复用资产(无需改)/ Existing reusable assets (no change needed)

| 能力 / Capability | 位置(基线行号)/ Location (lines at baseline) | 冻结? / Frozen? | 现状 / State |
| --- | --- | --- | --- |
| 音频上行契约 / audio uplink | `src/websocket/protocol.ts`(`audio_chunk` schema L21–27:`pcm16Base64`/`sampleRate`/`channels`/`frameMs`;`toAudioFrame` L72–84) | 永久冻结(只读复用)/ permanent (reuse read-only) | 就绪 |
| 上行发送 / uplink send | `public/debug.html` `send({type:"audio_chunk", payload:{pcm16Base64, sampleRate, channels, frameMs}})`(L3311–3314) | 否 / no | 就绪(仅合成源)/ ready (synthetic source only) |
| 服务端 ingest / server ingest | `src/websocket/server.ts` `orch.ingestAudio(toAudioFrame(safe))`(L270–272) | 冻结(只读消费)/ frozen (consume only) | 就绪 |
| ASR 采样率 / ASR sample rate | `src/providers/senseVoiceAsrProvider.ts`(`DEFAULT_SAMPLE_RATE=24000`,L64;按配置采样率送 ASR,L210) | 否 / no | 就绪(目标 24000Hz)/ ready (target 24000 Hz) |
| TTS 落盘 + 路由 / TTS write + route | `src/providers/cosyVoiceTtsProvider.ts`(写 `artifacts/tts-audio/{session}/{turn}.wav`)+ `src/websocket/audioRoute.ts`(`/audio/tts-audio/`) | 否 / no | 就绪 |
| 全回合播放 + barge-in 停播 / playback + stop | `public/debug-console-realtime-duplex-dev-loop.js`(autoplay `#turnAudio` + 消费 `stop_playback`)+ `public/debug.html` `updateAudioWidget`(L2904–2944)+ WS handler(L3341–3360) | 否 / no | 就绪(v0)/ ready (v0) |
| 播放控件 / playback widget | `public/debug.html` `#turnAudio`(L2553)+ `#audioCard`(L2547)+ Arm 按钮(L2565) | 否 / no | 就绪 |
| barge-in 服务端信号 / server barge-in | `DuplexOrchestrator.handleInterrupt` 发 `stop_playback`(冻结,只消费) | 冻结 / frozen | 就绪 |

---

## 5. 缺口(本阶段要补的最小集)/ Gaps (the minimum this stage must add)

1. **现场麦克风采集**:`getUserMedia` + `AudioContext` 把麦克风音频降采样为 24000Hz 单声道 PCM16,切 20ms 帧(480 samples),base64 后经既有 `send(audio_chunk)` 上行(`sampleRate:24000, channels:1, frameMs:20`)。
2. **AEC 约束**:`getUserMedia({audio:{echoCancellation:true, noiseSuppression:true, autoGainControl:true, channelCount:1}})`;UI/日志显示已请求的约束(并尽量回读 `track.getSettings()`)。
3. **dev 旗标 / kill switch**:新增第二道显式门 `JOI_OWNER_CONTINUOUS_EXPERIENCE_V0`(`window` gate "true")或查询参数 `?ownerContinuousVoiceV0=1|true`,默认 off;关掉即回到现状(仅合成 + 手动)。
4. **UI 控件**:Start mic / Stop mic / 模式切换(push-to-talk 长按 vs 连续)/ Stop JOI playback / Clear session / Export log + 权限与状态显示。
5. **连续模式门控**:本地能量/简易 VAD 门控 + 帧上限,防失控流式;push-to-talk 为默认安全模式。
6. **no-self-trigger 三重边界**:(a) JOI 播放中(由 `state_changed`→speaking / `#turnAudio` 播放态跟踪)抑制本地输入发送,除非检测到现场 Owner 语音,记录 suppress/accept;(b) 绝不把 `#turnAudio`/扬声器输出接入麦克风流或 `audio_chunk`;(c) UI 耳机指引。
7. **日志**:mic_start/mic_stop、audio_chunk 发送计数、ASR final、LLM text、TTS audio URL、playback_start/end/stop、barge_in_detected/client_barge_in_stop、self_trigger_suppressed、fallback_text_only;Export log 导出 JSON。

1. **Live-mic capture**: `getUserMedia` + `AudioContext` downsample mic audio to 24000 Hz mono PCM16, slice into 20ms frames (480 samples), base64-encode, and uplink via the existing `send(audio_chunk)` (`sampleRate:24000, channels:1, frameMs:20`).
2. **AEC constraints**: `getUserMedia({audio:{echoCancellation:true, noiseSuppression:true, autoGainControl:true, channelCount:1}})`; show requested constraints in UI/logs (and read back `track.getSettings()` when available).
3. **Dev flag / kill switch**: add a second explicit gate `JOI_OWNER_CONTINUOUS_EXPERIENCE_V0` (`window` gate "true") or query `?ownerContinuousVoiceV0=1|true`, default off; turning it off returns to status quo (synthetic + manual).
4. **UI controls**: Start mic / Stop mic / mode toggle (push-to-talk vs continuous) / Stop JOI playback / Clear session / Export log + permission and state display.
5. **Continuous-mode gating**: local energy/simple-VAD gating + frame caps to prevent runaway streaming; push-to-talk is the default safe mode.
6. **Triple no-self-trigger boundary**: (a) while JOI plays (tracked via `state_changed`→speaking / `#turnAudio` playback state), suppress local input send unless live Owner speech is detected, logging suppress/accept; (b) never route `#turnAudio`/speaker output into the mic stream or `audio_chunk`; (c) a UI headphone hint.
7. **Logs**: mic_start/mic_stop, audio_chunk send count, ASR final, LLM text, TTS audio URL, playback_start/end/stop, barge_in_detected/client_barge_in_stop, self_trigger_suppressed, fallback_text_only; Export log dumps JSON.

---

## 6. 确切要改的文件 / Exact files to change

| 文件 / File | 冻结? / Frozen? | 改动 / Change |
| --- | --- | --- |
| `public/debug-console-owner-continuous-voice.js`（新 / new） | 否 / no | dev 模块:`window.__joiOwnerContinuousVoice__`;`isEnabled(win)`(query/window gate);`start(opts)`/`stop()`(getUserMedia + AudioContext + 降采样 + 帧发射);push-to-talk/连续模式;能量门控;playback-state 抑制;日志缓冲 + `exportLog()`。 |
| `public/debug.html` | 否 / no | (1) 加 `<script src="debug-console-owner-continuous-voice.js">`(在 dev-loop 脚本后);(2) `#audioCard` 内加 dev 旗标门控的「Owner Continuous Voice (v0)」控件区(Start/Stop mic、模式切换、Stop playback、Clear、Export log、状态行、耳机提示);(3) 接线:Start 调模块 `start({onFrame: f => send({type:"audio_chunk", payload:{pcm16Base64:f.b64, sampleRate:24000, channels:1, frameMs:20}})})`,并在 Start 时 `arm()` v0 自动播放;(4) WS handler 把 `state_changed`/`turn_finished`/`stop_playback` 转给模块用于 playback-state 抑制与日志。 |
| `src/voice/ownerContinuousVoiceFrameHelper.ts`（新,可选 / new, optional） | 否 / no | 纯函数:`downsampleTo24kMono(float32, inRate)→Int16Array`、`sliceFrames(int16, 480)→frames`、`shouldSuppressInput({playbackActive, localSpeechDetected})→{suppress, reason}`、`evaluateContinuousGate(energy, threshold)`。纯、可单测,不接冻结运行时。 |
| `tests/ui/debugConsoleOwnerContinuousVoice.test.ts`（新 / new） | 否 / no | debug.html 引用脚本 + 接线;模块 API 稳定;默认 off、仅 query/window 开;mic UI 旗标 off 时隐藏/禁用;getUserMedia 约束含 AEC 字段;start/stop 状态机;playback 时 barge-in stop;无 Owner 动作不 autoplay。 |
| `tests/voice/ownerContinuousVoiceFrameHelper.test.ts`（新,若建助手 / new, if helper added） | 否 / no | 降采样长度/采样率正确;帧切分;suppress 决策;门控阈值。 |

**不改(冻结/永久冻结)**:`src/orchestrator/**`、`src/duplex/**`、`src/types.ts`、`src/providers/interfaces.ts`、WS schema、registry、`Docs/Voice_Assets/**`。

**Not changed (frozen/permanently frozen)**: `src/orchestrator/**`, `src/duplex/**`, `src/types.ts`, `src/providers/interfaces.ts`, the WS schema, the registry, `Docs/Voice_Assets/**`.

---

## 7. 旗标 / Flags

- 沿用 v0:`JOI_REALTIME_DUPLEX_DEV_LOOP_V0`(window gate "true")/ `?duplexDevLoopV0=1|true` — 控制全回合**播放/autoplay**。
- 新增本阶段:`JOI_OWNER_CONTINUOUS_EXPERIENCE_V0`(window gate "true")/ `?ownerContinuousVoiceV0=1|true` — 控制**现场麦克风采集 UI 与捕获**。两者均默认 off;现场体验需两者皆开(播放靠 v0 旗标,采集靠新旗标),或在 UI 文档化二者关系。
- 约定:仅字面 `"true"`(window gate)或 `1|true`(query)算开,沿用仓库既有解析风格。

- Reuse v0: `JOI_REALTIME_DUPLEX_DEV_LOOP_V0` (window gate "true") / `?duplexDevLoopV0=1|true` — controls full-turn **playback/autoplay**.
- New this stage: `JOI_OWNER_CONTINUOUS_EXPERIENCE_V0` (window gate "true") / `?ownerContinuousVoiceV0=1|true` — controls **live-mic capture UI and capture**. Both default off; the live experience needs both on (playback via the v0 flag, capture via the new flag), or the UI documents their relationship.
- Convention: only literal `"true"` (window gate) or `1|true` (query) counts as on, following the repo's existing parsing style.

---

## 8. 事件流 / Event flow

```
Owner 点击 Start mic
  → getUserMedia({audio:{echoCancellation,noiseSuppression,autoGainControl,channelCount:1}})
  → AudioContext 采集 → 降采样 24000Hz 单声道 → 20ms/480-sample 帧 → base64
  → (push-to-talk: 仅按住时发; 连续: 能量门控 + 上限后发)
  → send({type:"audio_chunk", payload:{pcm16Base64, sampleRate:24000, channels:1, frameMs:20}})
  → 服务端 turnController VAD → speech_end → ASR final → LLM → CosyVoice3 → turn_finished
  → updateAudioWidget 设 #turnAudio src(/audio/tts-audio) → v0 maybeAutoplay 播放
Owner 播放中说话(barge-in)
  → 麦克风帧持续上行 → 服务端 handleInterrupt → stop_playback
  → 客户端 onServerMessage 暂停/复位 #turnAudio + 记录 client_barge_in_stop → 新回合
no-self-trigger
  → JOI 播放中: 模块抑制本地输入(除非现场语音)→ 记录 self_trigger_suppressed
  → 绝不把 #turnAudio 输出接入麦克风/audio_chunk
```

---

## 9. 播放队列与 barge-in / Playback queue and barge-in

单一活跃播放:沿用 v0 单 `#turnAudio` 元素,一次一个回合;新回合 `updateAudioWidget` 覆盖 src。barge-in:复用服务端 `stop_playback` → 客户端暂停/复位(v0 `onServerMessage` 已实现);本模块额外记录 `client_barge_in_stop` 与原因。若服务端在现场时序下不发 `stop_playback`(限制),客户端在检测到本地语音 + 播放中时主动 `pause()` 并记录限制。

Single active playback: reuse the v0 single `#turnAudio` element, one turn at a time; a new turn's `updateAudioWidget` overwrites src. Barge-in: reuse the server's `stop_playback` → client pause/reset (already implemented by v0 `onServerMessage`); this module additionally logs `client_barge_in_stop` and the reason. If the server does not emit `stop_playback` under live timing (a limitation), the client proactively `pause()`s when local speech is detected during playback and logs the limitation.

---

## 10. no-self-trigger 守卫 / No-self-trigger guard

- **playback-state 抑制**:模块跟踪 `playbackActive`(由 WS `state_changed`→speaking / `turn_finished` / `stop_playback` 与 `#turnAudio` 的 play/pause/ended 事件维护)。连续模式下,播放期默认抑制上行,除非本地能量超阈值持续 N 帧(视为现场 Owner barge-in)才放行,并记录 `self_trigger_suppressed` / `barge_in_accept`。
- **绝不回灌**:`#turnAudio` 与 `getUserMedia` 流物理隔离;模块不读取播放元素音频、不接 `MediaElementSource` 到麦克风路径。
- **浏览器 AEC**:作为额外尽力层;文档明确非产品级保证。
- **耳机指引**:UI 提示用耳机以最小化声学回授。
- inert `noSelfTriggerPolicyHelper` 可在客户端仅作判定日志(不接冻结运行时)。

- **Playback-state suppression**: the module tracks `playbackActive` (maintained from WS `state_changed`→speaking / `turn_finished` / `stop_playback` and the `#turnAudio` play/pause/ended events). In continuous mode, uplink is suppressed during playback by default, released only when local energy exceeds a threshold for N sustained frames (treated as a live Owner barge-in), logging `self_trigger_suppressed` / `barge_in_accept`.
- **Never feed back**: `#turnAudio` and the `getUserMedia` stream are physically isolated; the module does not read playback-element audio and does not connect a `MediaElementSource` into the mic path.
- **Browser AEC**: an additional best-effort layer; the doc states it is not a product-grade guarantee.
- **Headphone guidance**: a UI hint to use headphones to minimize acoustic feedback.
- The inert `noSelfTriggerPolicyHelper` may be used client-side as a decision logger only (not wired into the frozen runtime).

---

## 11. AEC 约束 / AEC constraints

`getUserMedia` 约束:`{ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1, sampleRate: 48000 } }`(浏览器原生率常为 48000,模块负责降采样到 24000)。Start 后回读 `track.getSettings()` 显示实际生效约束;若浏览器不支持某约束,记录降级并继续(仍 dev-only)。

`getUserMedia` constraints: `{ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1, sampleRate: 48000 } }` (the browser native rate is usually 48000; the module downsamples to 24000). After start, read back `track.getSettings()` to show the effective constraints; if the browser does not support a constraint, log the degradation and continue (still dev-only).

---

## 12. UI 控件 / UI controls

`#audioCard` 内新增「Owner Continuous Voice (v0)」区(旗标 off 时隐藏/禁用):Start mic、Stop mic、模式切换(push-to-talk / continuous)、Stop JOI playback(调 v0 `stopPlayback(#turnAudio)`)、Clear session(`send(start_session)` 重置)、Export log(下载 JSON)、状态行(权限/采集/播放/抑制计数)、耳机提示。

A new "Owner Continuous Voice (v0)" region inside `#audioCard` (hidden/disabled when the flag is off): Start mic, Stop mic, mode toggle (push-to-talk / continuous), Stop JOI playback (calls v0 `stopPlayback(#turnAudio)`), Clear session (`send(start_session)` reset), Export log (download JSON), a status line (permission/capture/playback/suppression counts), and a headphone hint.

---

## 13. smoke harness / Smoke harness

`/tmp/joi_owner_continuous_smoke.mjs`(非 Git):由于现场麦克风需浏览器人工授权,smoke 分两层:(a) **节点层结构 smoke**——复用 v0 harness 模式,用预合成真实语音经 `audio_chunk`-等价路径驱动真实 `DuplexOrchestrator`,断言降采样/帧助手、playback-state 抑制决策、barge-in;(b) **浏览器层人工 smoke**——在 Debug Console(`?duplexDevLoopV0=1&ownerContinuousVoiceV0=1`)由 Owner 点击 Start mic、现场说话,截图/日志记录权限、AEC 回读、ASR final、播放、barge-in、抑制、短连续会话、回退。Doc 182 记录两层证据。

`/tmp/joi_owner_continuous_smoke.mjs` (non-Git): because live mic requires manual browser authorization, the smoke is two-layer: (a) a **Node structural smoke** reusing the v0 harness pattern, driving the real `DuplexOrchestrator` with pre-synthesized real speech through the `audio_chunk`-equivalent path, asserting the downsample/frame helper, playback-state suppression decisions, and barge-in; (b) a **browser manual smoke** in the Debug Console (`?duplexDevLoopV0=1&ownerContinuousVoiceV0=1`) where the Owner clicks Start mic and speaks live, with screenshots/logs capturing permission, AEC read-back, ASR final, playback, barge-in, suppression, a short continuous session, and fallback. Doc 182 records both layers.

---

## 14. 回滚 / kill switch / Rollback / kill switch

两旗标默认 off → 现场麦克风 UI 隐藏、无采集、无 autoplay,回到现状(合成 + 手动)。所有改动加性、可 `git revert`。新模块不挂载即 no-op(`public/debug.html` 仅在旗标开时初始化)。无服务端/契约/冻结改动,故无运行时回滚风险。

Both flags default off → live-mic UI hidden, no capture, no autoplay, back to status quo (synthetic + manual). All changes additive and `git revert`-able. The new module is a no-op if not mounted (`public/debug.html` initializes it only when the flag is on). No server/contract/frozen change, so no runtime rollback risk.

---

## 15. 测试计划 / Test plan

- dev 旗标默认 off;mic UI 仅旗标开时可见/可用。
- `getUserMedia` 约束含 `echoCancellation/noiseSuppression/autoGainControl`。
- start/stop 状态机正确(start 后 active、stop 后 inactive、track 停止)。
- 播放时 barge-in 停播(`stop_playback`/客户端)。
- 无 Owner 动作不 autoplay、不采集。
- 降采样助手:48000→24000 长度正确、24000 直通、帧 480。
- playback-state 抑制:播放中默认抑制、现场语音放行。
- micro-response 播放保持 off;production 默认安全。

- Dev flag default off; mic UI visible/usable only when the flag is on.
- `getUserMedia` constraints include `echoCancellation/noiseSuppression/autoGainControl`.
- start/stop state machine correct (active after start, inactive after stop, tracks stopped).
- Barge-in stops playback during playback (`stop_playback`/client).
- No autoplay and no capture without an Owner action.
- Downsample helper: 48000→24000 length correct, 24000 passthrough, frame 480.
- Playback-state suppression: suppressed during playback by default, released on live speech.
- Micro-response playback stays off; production-safe defaults.

---

## 16. Redlines / 红线

docs-only plan;不实现代码;实现仅限 §6 非冻结文件;不改冻结 `src/orchestrator/**`/`src/duplex/**`/`src/types.ts`/`src/providers/interfaces.ts`;不改 WS schema(复用 `audio_chunk`);不启用 production/默认播放;不默认启用 micro-response 播放;不置 production runtime 标志;不声明产品/Unity 就绪;不声明产品级 AEC;不发 roadshow;不变更 registry;不访问 `/data/joi-voice-lab/**`;不提交音频/模型/二进制;不触 Walla WEM/Google Drive;不建除 DEC-128 外新 DEC。

Docs-only plan; implements no code; implementation is limited to the §6 non-frozen files; changes no frozen `src/orchestrator/**`/`src/duplex/**`/`src/types.ts`/`src/providers/interfaces.ts`; changes no WS schema (reuses `audio_chunk`); enables no production/default playback; enables no micro-response playback by default; sets no production runtime flag; claims no product/Unity readiness; claims no product-grade AEC; emits no roadshow signal; mutates no registry; accesses no `/data/joi-voice-lab/**`; commits no audio/model/binary; does not touch Walla WEM/Google Drive; creates no new DEC beyond DEC-128.

---

## 17. 验收 / Acceptance Criteria

Doc 181(bilingual 中文先行)落地于 baseline `955d0ff`;§6 精确文件表 + 冻结标注、§7 旗标、§8 事件流、§10 no-self-trigger、§11 AEC、§13 smoke、§15 测试计划齐备且与真实源码一致;确认零冻结编辑且 `audio_chunk`/`/audio/tts-audio`/`stop_playback` 复用无需改契约;`docs:check-bilingual`(Doc 181 干净)、manifest parse、`git diff --check`、`after:verify` 全绿;不改 `src/**`/`tests/**`/`public/**`/registry。

Doc 181 (bilingual, Chinese-first) lands on baseline `955d0ff`; the §6 exact file table + frozen annotations, §7 flags, §8 event flow, §10 no-self-trigger, §11 AEC, §13 smoke, and §15 test plan are present and consistent with the real source; zero frozen edits confirmed and reuse of `audio_chunk`/`/audio/tts-audio`/`stop_playback` requires no contract change; `docs:check-bilingual` (Doc 181 clean), manifest parse, `git diff --check`, and `after:verify` all green; no `src/**`/`tests/**`/`public/**`/registry change.

---

## 18. 参考 / References

- DEC-128 / `Docs/180`（授权 / authorization）
- `Docs/176/177/178/179`（v0 授权/计划/smoke/复盘 / v0 authorization/plan/smoke/review）
- 源码 / source:`public/debug.html`(`send(audio_chunk)` L3311–3314、`#audioCard` L2547、`#turnAudio` L2553、`updateAudioWidget` L2904–2944、WS handler L3341–3360)、`public/debug-console-realtime-duplex-dev-loop.js`、`src/websocket/protocol.ts`(`audio_chunk`/`toAudioFrame`)、`src/websocket/server.ts`(`ingestAudio`)、`src/providers/senseVoiceAsrProvider.ts`(24000)、`src/providers/cosyVoiceTtsProvider.ts`、`src/websocket/audioRoute.ts`、`src/voice/noSelfTriggerPolicyHelper.ts`(inert)
- 基线 `955d0ff`。
