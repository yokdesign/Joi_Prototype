# Doc 182 — JOI 语音 Owner 连续体验硬化冒烟记录

# Doc 182 — JOI Voice Owner Continuous Experience Hardening Smoke Record

> 文档类型：冒烟记录（dev-only;记录 Owner 连续体验 v0 的两层冒烟证据;不提交音频/二进制)。
> Document type: smoke record (dev-only; records the two-layer smoke evidence for Owner continuous experience v0; commits no audio/binary).

---

## 1. 标题 / Title

`WP-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-SMOKE-RECORD`（Sub-WP 4 of `STAGE-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-V0`)。记录 DEC-128(Doc 180)+ Doc 181 计划 + Sub-WP 3 实现(commit `0298b51`)的 dev-only 浏览器现场麦克风 Owner 体验的冒烟证据。

`WP-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-SMOKE-RECORD` (Sub-WP 4 of `STAGE-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-V0`). Records the smoke evidence for the dev-only browser live-microphone Owner experience from DEC-128 (Doc 180) + the Doc 181 plan + the Sub-WP 3 implementation (commit `0298b51`).

---

## 2. 状态 / Status

PARTIAL（Layer A 自动结构冒烟全绿;Layer B 浏览器现场冒烟为可复现 Owner 手动流程,待 Owner 在真实浏览器执行)。本环境为无头远程 SSH,无法授予真实麦克风权限或运行真实声学 AEC,故现场麦克风端到端与真实 AEC 必须由 Owner 在浏览器手动跑。

PARTIAL (Layer A automated structural smoke all green; Layer B browser live smoke is a reproducible Owner-manual procedure, pending Owner execution in a real browser). This environment is a headless remote SSH that cannot grant a real microphone permission or run real acoustic AEC, so live-mic end-to-end and real AEC must be run manually by the Owner in a browser.

---

## 3. 执行上下文与基线 / Execution context and baseline

执行侧:Win11 Cursor / Opus 4.8 → HIMO-KL-JOI;仓库 `/home/agent/Joi_Prototype`。基线 `0298b51`(Sub-WP 3 核心实现后,`origin/main`)。Node v(仓库内置)。

Execution side: Win11 Cursor / Opus 4.8 → HIMO-KL-JOI; repo `/home/agent/Joi_Prototype`. Baseline `0298b51` (after the Sub-WP 3 core implement, `origin/main`). Node (repo-pinned).

---

## 4. 旗标与环境 / Flags and environment

- 现场麦克风采集门:`?ownerContinuousVoiceV0=1|true` 或 `window.JOI_OWNER_CONTINUOUS_EXPERIENCE_V0 === "true"`(默认 off)。
- 全回合播放/autoplay 门:`?duplexDevLoopV0=1|true` 或 `window.JOI_REALTIME_DUPLEX_DEV_LOOP_V0 === "true"`(默认 off)。
- 现场体验需两门皆开;Debug Console URL 示例:`/debug.html?duplexDevLoopV0=1&ownerContinuousVoiceV0=1`。
- 目标采样率 24000Hz 单声道、20ms/480 帧;经既有 `audio_chunk` 上行;音频回放走 HTTP `/audio/tts-audio`(DEC-119)。

- Live-mic capture gate: `?ownerContinuousVoiceV0=1|true` or `window.JOI_OWNER_CONTINUOUS_EXPERIENCE_V0 === "true"` (default off).
- Full-turn playback/autoplay gate: `?duplexDevLoopV0=1|true` or `window.JOI_REALTIME_DUPLEX_DEV_LOOP_V0 === "true"` (default off).
- The live experience needs both gates on; Debug Console URL example: `/debug.html?duplexDevLoopV0=1&ownerContinuousVoiceV0=1`.
- Target sample rate 24000 Hz mono, 20ms/480-sample frames; uplinked via the existing `audio_chunk`; playback over HTTP `/audio/tts-audio` (DEC-119).

---

## 5. Layer A — 自动结构冒烟 / Automated structural smoke

复现 / Reproduce:

```bash
cd /home/agent/Joi_Prototype
node /tmp/joi_owner_continuous_smoke.mjs          # 非 Git harness / non-Git harness
npx vitest run tests/voice/ownerContinuousVoiceFrameHelper.test.ts \
               tests/ui/debugConsoleOwnerContinuousVoice.test.ts
```

harness 加载真实模块 `public/debug-console-owner-continuous-voice.js`,以合成 PCM 驱动 capture → 降采样 → 帧 → 门控 → 上行路径。结果 **24/24 PASS**:

The harness loads the real module `public/debug-console-owner-continuous-voice.js` and drives the capture → downsample → frame → gate → uplink path with synthetic PCM. Result **24/24 PASS**:

| 场景 / Scenario | 断言 / Assertion | 结果 / Result |
| --- | --- | --- |
| S1 旗标门 / flag gate | 默认 off;query/window gate 开;`window gate "1"` 不开 | PASS (4/4) |
| S2 AEC 约束 / AEC constraints | echoCancellation/noiseSuppression/autoGainControl=true、channelCount=1 | PASS (4/4) |
| S3 启动门控 / start gating | 旗标 off 不调 getUserMedia;旗标 on + 手势调 getUserMedia(AEC);capturing 起止正确 | PASS (4/4) |
| S4 push-to-talk | 松开不发帧;按住发帧 | PASS (2/2) |
| S5 no-self-trigger | 连续模式播放中静音被抑制(无帧、suppressed>0) | PASS (1/1) |
| S6 上行载荷 / uplink payload | sampleRate=24000、channels=1、frameMs=20、pcm16Base64=960 bytes(与 `audio_chunk` 契约一致) | PASS (4/4) |
| S7 barge-in | speaking 后 playbackActive=true;播放中现场语音(loud)被接受(发帧);`stop_playback` 清除 playbackActive | PASS (3/3) |
| S8 短连续环路 / short loop | 5 回合,语音帧 ~50 发出、静音 100 抑制,无失控流式 | PASS (2/2) |

单元测试 / Unit tests:`tests/voice/ownerContinuousVoiceFrameHelper.test.ts`(13)+ `tests/ui/debugConsoleOwnerContinuousVoice.test.ts`(13)= **26/26 PASS**;`npm run after:verify` 全绿(build + 2461 单测)。

Unit tests: `tests/voice/ownerContinuousVoiceFrameHelper.test.ts` (13) + `tests/ui/debugConsoleOwnerContinuousVoice.test.ts` (13) = **26/26 PASS**; `npm run after:verify` green (build + 2461 unit tests).

---

## 6. Layer B — 浏览器现场冒烟(Owner 手动)/ Browser live smoke (Owner-manual)

本环境无法授予真实麦克风权限,以下为 Owner 在真实浏览器复现的精确流程;请截图/导出日志留证。

This environment cannot grant a real mic permission; the following is the exact procedure for the Owner to reproduce in a real browser; please keep screenshots/exported logs as evidence.

1. 启动 dev 服务端(真实 OPC providers:SenseVoice ASR / OpenRouter LLM / CosyVoice3 TTS,同 Doc 178 v0 环境)。
2. 浏览器打开 `/debug.html?duplexDevLoopV0=1&ownerContinuousVoiceV0=1`(建议戴耳机)。
3. 确认「Owner Continuous Voice (v0)」控件区可见(旗标 off 时应隐藏)。
4. 点击 **Start mic** → 浏览器弹出麦克风权限;授予 → 状态行显示 capturing + 生效约束(`track.getSettings()`)。
5. push-to-talk:按住「Hold to talk」说话、松开 → 观察 ASR final、LLM 文本、TTS 音频 URL、浏览器播放(#turnAudio)。
6. barge-in:JOI 播放中再次说话 → 播放应停/让(`stop_playback`),新语音成为下一回合。
7. no-self-trigger:JOI 播放期间不说话 → 不应产生失控的新用户回合(日志 `self_trigger_suppressed`)。
8. 短连续会话:连续 ≥5 回合或 ≥5 分钟 → 不崩、无自触发环、无 autoplay 违规。
9. 失败回退:断开/置坏 TTS → 应纯文本回退、不崩。
10. 点击 **Export log** 导出 JSON 证据;切到连续模式重复 5–8。

1. Start the dev server (real OPC providers: SenseVoice ASR / OpenRouter LLM / CosyVoice3 TTS, same as the Doc 178 v0 environment).
2. Open `/debug.html?duplexDevLoopV0=1&ownerContinuousVoiceV0=1` in a browser (headphones recommended).
3. Confirm the "Owner Continuous Voice (v0)" control region is visible (hidden when the flag is off).
4. Click **Start mic** → the browser prompts for mic permission; grant it → the status line shows capturing + effective constraints (`track.getSettings()`).
5. Push-to-talk: hold "Hold to talk", speak, release → observe ASR final, LLM text, TTS audio URL, browser playback (#turnAudio).
6. Barge-in: speak again while JOI plays → playback should stop/yield (`stop_playback`), new speech becomes the next turn.
7. No-self-trigger: stay silent during JOI playback → no runaway new user turn should appear (log `self_trigger_suppressed`).
8. Short continuous session: ≥5 consecutive turns or ≥5 minutes → no crash, no self-trigger loop, no autoplay violation.
9. Failure fallback: disconnect/break TTS → should fall back to text-only, no crash.
10. Click **Export log** to export JSON evidence; switch to continuous mode and repeat 5–8.

---

## 7. 必需场景对照 / Required-scenario mapping

| # 场景 / Scenario | Layer A(自动)/ automated | Layer B(Owner 手动)/ Owner-manual |
| --- | --- | --- |
| 1 UI 门控 / UI gate | PASS(S1 + 单测)/ PASS (S1 + unit) | 步骤 3 / step 3 |
| 2 麦克风权限 + AEC / mic permission + AEC | PASS(S2/S3 约束 + getUserMedia 调用)/ PASS (S2/S3 constraints + getUserMedia call) | 步骤 4(真实授权)/ step 4 (real grant) |
| 3 正常 Owner 回合 / normal turn | PASS(S6 上行载荷契约一致)/ PASS (S6 uplink contract match) | 步骤 5(真实 ASR/LLM/TTS/播放)/ step 5 (real ASR/LLM/TTS/playback) |
| 4 barge-in | PASS(S7 客户端)/ PASS (S7 client-side) | 步骤 6(真实现场)/ step 6 (real live) |
| 5 no-self-trigger | PASS(S5/S7/S8 抑制有界)/ PASS (S5/S7/S8 bounded) | 步骤 7 / step 7 |
| 6 短连续会话 / short session | PASS(S8 5 回合无失控)/ PASS (S8 5 turns no runaway) | 步骤 8 / step 8 |
| 7 回退 / fallback | 模块无 AudioContext 工厂时不崩;管线回退同 Doc 178 v0 S5 / module no-crash without AudioContext factory; pipeline fallback as Doc 178 v0 S5 | 步骤 9 / step 9 |

---

## 8. 已知限制 / Known limitations

- 无头远程环境无法授予真实麦克风权限或运行真实声学 AEC;Layer B 必须由 Owner 在真实浏览器执行。
- 浏览器 AEC 为尽力而为,**非产品级 AEC 保证**;强声学回授环境(扬声器外放)仍可能自触发,故建议耳机。
- 现场 barge-in 是否经服务端 `stop_playback` 触发,取决于真实时序/VAD;若未触发,客户端在检测到本地语音 + 播放中时主动停播并记录限制。
- 连续模式能量阈值为固定默认值(600 mean-abs),非自适应 VAD;调参留待后续硬化。
- micro-response 播放仍 off;全回合 TTS 为唯一播放模式。

- The headless remote environment cannot grant a real mic permission or run real acoustic AEC; Layer B must be run by the Owner in a real browser.
- Browser AEC is best-effort, **not a product-grade AEC guarantee**; strong acoustic-feedback setups (loudspeaker) may still self-trigger, so headphones are recommended.
- Whether live barge-in is triggered via the server's `stop_playback` depends on real timing/VAD; if not triggered, the client proactively stops playback when local speech is detected during playback and logs the limitation.
- The continuous-mode energy threshold is a fixed default (600 mean-abs), not adaptive VAD; tuning is deferred to later hardening.
- Micro-response playback stays off; full-turn TTS is the only playback mode.

---

## 9. Redlines / 红线

dev-only;不提交音频/模型/二进制(harness 在 `/tmp`、非 Git);不改 registry/`Docs/Voice_Assets/**`/WS schema/冻结核心;不启用 production/默认播放;不默认启用 micro-response 播放;不设 production runtime 标志;不声明产品/Unity 就绪;不声明产品级 AEC;不发 roadshow;不触 Walla WEM/Google Drive;不建新 DEC。本 WP 仅新增 `Docs/182` + manifest + CHANGELOG + WORKING_ON。

Dev-only; commits no audio/model/binary (the harness lives in `/tmp`, non-Git); changes no registry/`Docs/Voice_Assets/**`/WS schema/frozen core; enables no production/default playback; enables no micro-response playback by default; sets no production runtime flag; claims no product/Unity readiness; claims no product-grade AEC; emits no roadshow signal; does not touch Walla WEM/Google Drive; creates no new DEC. This WP only adds `Docs/182` + manifest + CHANGELOG + WORKING_ON.

---

## 10. 验收 / Acceptance

Layer A harness `node /tmp/joi_owner_continuous_smoke.mjs` 24/24 PASS;单测 26/26 PASS;`after:verify` 全绿;7 项必需场景已映射(自动层全绿 + 浏览器手动层有可复现流程);已知限制如实记录;`docs:check-bilingual`(Doc 182 干净)、manifest parse、diff check 通过;不提交音频/二进制;不改冻结/registry/WS schema。

Layer A harness `node /tmp/joi_owner_continuous_smoke.mjs` 24/24 PASS; unit tests 26/26 PASS; `after:verify` green; the 7 required scenarios are mapped (automated layer all green + a reproducible browser-manual layer); known limitations honestly recorded; `docs:check-bilingual` (Doc 182 clean), manifest parse, and diff check pass; commits no audio/binary; changes no frozen/registry/WS schema.

---

## 11. 参考 / References

- DEC-128 / `Docs/180`(授权)、`Docs/181`(计划)、Sub-WP 3 commit `0298b51`(实现)。
- 代码 / code:`public/debug-console-owner-continuous-voice.js`、`src/voice/ownerContinuousVoiceFrameHelper.ts`、`public/debug.html`(控件 + 接线)、`public/debug-console-realtime-duplex-dev-loop.js`(v0 播放/barge-in)。
- 测试 / tests:`tests/voice/ownerContinuousVoiceFrameHelper.test.ts`、`tests/ui/debugConsoleOwnerContinuousVoice.test.ts`。
- harness:`/tmp/joi_owner_continuous_smoke.mjs`(非 Git / non-Git)。
- 先例 / precedent:`Docs/178`(v0 服务端冒烟,真实 provider e2e 5/5)。
- 基线 `0298b51`。
