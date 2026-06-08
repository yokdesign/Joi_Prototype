# Doc 178 — JOI 语音实时双工 Dev Loop v0 冒烟记录

# Doc 178 — JOI Voice Realtime Duplex Dev Loop v0 Smoke Record

> 文档类型：冒烟证据记录（docs-only 记录;真实 provider 端到端;dev-only;不改运行时契约;不提交音频/模型/二进制;不声明 product readiness）。
> Document type: smoke evidence record (docs-only record; real-provider end-to-end; dev-only; changes no runtime contract; commits no audio/model/binary; claims no product readiness).

---

## 1. 标题 / Title

`WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-SMOKE-RECORD`（Sub-WP 4 of `STAGE-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-SPRINT`)。记录 dev-only 实时双工环路 v0 的可复现冒烟证据。

`WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-SMOKE-RECORD` (Sub-WP 4 of `STAGE-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-SPRINT`). Records reproducible smoke evidence for the dev-only realtime duplex loop v0.

---

## 2. 状态 / Status

PASS（5/5 场景通过）。真实 `DuplexOrchestrator` + `resolveProviders("real")` 经 SSH 隧道对接 OPC SenseVoice ASR + 规范 CosyVoice3 TTS，跑通正常回合、barge-in、no-self-trigger、长环路、TTS 失败回退五个场景。运行时播放仍为 dev-only，生产/默认播放仍 BLOCKED。

PASS (5/5 scenarios). The real `DuplexOrchestrator` + `resolveProviders("real")`, wired over SSH tunnels to OPC SenseVoice ASR + canonical CosyVoice3 TTS, passed all five scenarios: normal turn, barge-in, no-self-trigger, long loop, and TTS-failure fallback. Runtime playback remains dev-only; production/default playback remains BLOCKED.

---

## 3. 执行上下文与基线 / Execution context and baseline

执行侧:Win11 Cursor / Opus 4.8 → HIMO-KL-JOI;仓库 `/home/agent/Joi_Prototype`。冒烟运行时 HEAD = `5461aef`(= Sub-WP 3 `WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-CORE-IMPLEMENT` 落地后,`origin/main`)。本文档为 Sub-WP 4，在该 HEAD 之上仅追加 docs/manifest/changelog/working-on。

Execution side: Win11 Cursor / Opus 4.8 → HIMO-KL-JOI; repo `/home/agent/Joi_Prototype`. HEAD at smoke run time = `5461aef` (= after Sub-WP 3 `WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-CORE-IMPLEMENT` landed, `origin/main`). This document is Sub-WP 4 and only appends docs/manifest/changelog/working-on on top of that HEAD.

---

## 4. 范围 / Scope

- 在范围内:用真实 ASR/LLM/TTS provider 跑 dev-only 冒烟，记录命令、环境、旗标、日志摘要、通过/失败表、已知限制。
- 不在范围内:不改运行时契约;不开启生产播放;不动 registry;不提交 WAV/模型/二进制;不声明 product/Unity readiness;不发 roadshow 信号。

- In scope: run dev-only smoke with real ASR/LLM/TTS providers; record commands, environment, flags, log summary, pass/fail table, and known limitations.
- Out of scope: no runtime-contract change; no production playback enablement; no registry mutation; no WAV/model/binary commit; no product/Unity readiness claim; no roadshow signal.

---

## 5. 环境与旗标 / Environment and flags

| 项 / Item | 值 / Value |
| --- | --- |
| dev 旗标 / dev flag | `JOI_REALTIME_DUPLEX_DEV_LOOP_V0=true`（仅 harness 侧;客户端自动播放为浏览器侧,默认 off）/ harness-side only; client autoplay is browser-side, default off |
| LLM | `LLM_PROVIDER=real`;primary `anthropic/claude-sonnet-4.5`(OpenRouter);utility `openai/gpt-4o-mini` |
| ASR | `ASR_PROVIDER=sensevoice`,`SENSEVOICE_ASR_BASE_URL=http://127.0.0.1:18900`;后端 `iic/SenseVoiceSmall`(OPC,cuda:1) |
| TTS | `TTS_PROVIDER=cosyvoice`,`COSYVOICE_TTS_BASE_URL=http://127.0.0.1:18899`;后端 `joi-cosyvoice3-opc-a1` / `Fun-CosyVoice3-0.5B`(OPC,24000Hz) |
| 隧道 / tunnel | `ssh -p 61268 -i ~/.ssh/opc/himo_to_opc_4x4090_ed25519 -N -L 18900:127.0.0.1:18900 -L 18899:127.0.0.1:8897 root@111.47.157.18` |
| harness | `/tmp/joi_duplex_v0_smoke.mjs`（非 Git;用后删除;驱动真实 `DuplexOrchestrator` + `resolveProviders("real")`)/ non-Git; deleted after use |

隧道健康自检（运行前）:`/health` 两端均 OK(CosyVoice3 `status: ready`;SenseVoice `status: ok`)。

Tunnel health pre-check (before run): both `/health` endpoints OK (CosyVoice3 `status: ready`; SenseVoice `status: ok`).

---

## 6. 复现命令 / Reproduction commands

```bash
# 1) 建立 OPC 隧道（ASR 18900;TTS 18899←8897）/ open OPC tunnels
ssh -p 61268 -i ~/.ssh/opc/himo_to_opc_4x4090_ed25519 \
  -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 \
  -N -L 18900:127.0.0.1:18900 -L 18899:127.0.0.1:8897 root@111.47.157.18 &

# 2) 健康自检 / health check
curl -s http://127.0.0.1:18899/health
curl -s http://127.0.0.1:18900/health

# 3) 构建并跑 dev-only 冒烟 harness / build then run the dev-only smoke harness
cd /home/agent/Joi_Prototype
npm run build
node /tmp/joi_duplex_v0_smoke.mjs
```

harness 用 20ms 连续帧泵(`FramePump`)把预合成的真实语音 PCM16 喂进 `orch.ingestAudio`;空闲时填静音以触发 VAD 的 speech-end;barge-in 场景在 JOI 进入 `thinking/speaking` 后注入第二段真实语音。

The harness uses a 20ms continuous frame pump (`FramePump`) to feed pre-synthesized real-speech PCM16 into `orch.ingestAudio`; it pads idle time with silence to trigger VAD speech-end; the barge-in scenario injects a second real-speech segment after JOI enters `thinking/speaking`.

---

## 7. 场景与证据 / Scenarios and evidence

### 7.1 场景 1：正常回合 / Scenario 1: normal turn

用户语音 → ASR final 进入回合 → JOI 产文 → CosyVoice3 合成 → dev 客户端可播(回合落盘 WAV)。

User speech → ASR final enters the turn → JOI produces text → CosyVoice3 synthesizes → dev client can play (turn WAV written to disk).

- 证据 / Evidence:`asr="你好。"`,`reply="你好。 今天怎么样？"`,`tts_chunks=3`,`turn=completed`,artifact=written(`artifacts/tts-audio/smoke-normal/<turnId>.wav`,197804 bytes,git-ignored)。
- 状态流 / state flow:`backchannel → listening → thinking → (fallback) → speaking → speaking_started → speaking_stopped → turn_finished(completed) → listening`。

### 7.2 场景 2：barge-in / Scenario 2: barge-in

JOI 说话期间用户插话 → 停播/让出 → 当前回合按既有语义标记 interrupted → 新用户语音被接受为下一回合。

While JOI is speaking, the user interrupts → playback stops/yields → the active turn is marked interrupted per existing semantics → new user speech is accepted as the next turn.

- 证据 / Evidence:`reached=thinking`,`injected=true`,`saw_speaking=true`,`barge_in_detected=true`,`stop_playback(reason=user_barge_in)=true`,`turn_finished(status=interrupted)=true`。
- 状态流 / state flow:`speaking → speaking_started → interrupt_candidate_received → speaking_yielding → listening → speech_started → barge_in_detected → stop_playback → turn_finished(interrupted)`。
- 客户端侧 / client side:`public/debug-console-realtime-duplex-dev-loop.js` 的 `onServerMessage` 在收到 `stop_playback` 时 `pause()` 并复位 `#turnAudio`（已由 Sub-WP 3 单测覆盖）。

### 7.3 场景 3：no-self-trigger（结构性）/ Scenario 3: no-self-trigger (structural)

JOI 自身播放不得制造假用户回合;无 TTS→mic→ASR→LLM 递归;无失控自答链。

JOI's own playback must not create a fake user turn; no TTS→mic→ASR→LLM recursion; no runaway self-response chain.

- 证据 / Evidence:首回合完成后,只喂静音(harness 从不把扬声器输出回灌 WS),`turns_after_first=1`,`turns_after_silence=1`(无新回合 = 无递归)。
- inert helper:`evaluateNoSelfTriggerWindow({ runtime_playback_enabled:false, ... })` → `decision="blocked_runtime_playback"`（运行时播放未开启时不做重叠判定,纯函数,不改运行时)。

### 7.4 场景 4：长环路（≥5 回合）/ Scenario 4: long loop (>=5 turns)

连续 ≥5 回合;无失控 self-trigger;无 minimal ACK 刷屏。

At least 5 consecutive turns; no runaway self-trigger; no minimal-ACK spam.

- 证据 / Evidence:`turns_finished=5/5`,`total_turn_finished=5`(精确等于 5 = 无多余/失控回合)。
- 各回合 ASR / per-turn ASR:`你好。` / `想说话。` / `你好。` / `有点累。` / `你好。`(均 completed)。

### 7.5 场景 5：失败回退 / Scenario 5: failure fallback

TTS 失败(指向死端口)→ 安全文本回退 → 不崩溃。

TTS failure (pointed at a dead port) → safe text-only fallback → no crash.

- 证据 / Evidence:`[CosyVoiceTTS] OPC synth unavailable; falling back to text chunks ... reason=fetch failed`,`turn=completed`,`text_fallback_reply="你好。 今天过得怎么样？"`,`tts_chunks=3`,无异常退出(no crash)。

---

## 8. 通过/失败表 / Pass/fail table

| # | 场景 / Scenario | 结果 / Result | 关键证据 / Key evidence |
| --- | --- | --- | --- |
| S1 | 正常回合 / normal turn | PASS | asr="你好。";reply 非空;tts_chunks=3;turn=completed;artifact written |
| S2 | barge-in | PASS | barge_in_detected=true;stop_playback(user_barge_in)=true;turn=interrupted |
| S3 | no-self-trigger | PASS | turns_after_first=1 → turns_after_silence=1(无递归);helper=blocked_runtime_playback |
| S4 | 长环路 / long loop | PASS | 5/5 completed;total_turn_finished=5(无失控) |
| S5 | 失败回退 / failure fallback | PASS | text-only fallback;turn=completed;no crash |

合计 / Total:**5/5 PASS**。

---

## 9. 日志摘要 / Log summary

- provider 选择 / provider selection:`TTS=cosyvoice target=http://127.0.0.1:18899/synthesize`;`real multi-model mode: primary=anthropic/claude-sonnet-4.5, utility=openai/gpt-4o-mini`。
- 每回合可见 / per turn visible:ASR final(回合 transcript `text_final`)、LLM 文本(`assistantText`)、TTS 请求与字节数(`[CosyVoiceTTS] completed: <n> audio bytes`)、播放起止(`speaking_started`/`speaking_stopped`)、barge-in 停播(`stop_playback reason=user_barge_in`)、no-self-trigger 判定(inert helper)、所选路由/旗标(`dev loop flag enabled: true`)。
- 全量日志 / full log:`/tmp/joi_duplex_v0_smoke.log`(非 Git)。

- provider selection: `TTS=cosyvoice ...`; `real multi-model mode: primary=anthropic/claude-sonnet-4.5, utility=openai/gpt-4o-mini`.
- per-turn visibility: ASR final (turn transcript `text_final`), LLM text (`assistantText`), TTS request + byte count (`[CosyVoiceTTS] completed: <n> audio bytes`), playback start/stop (`speaking_started`/`speaking_stopped`), barge-in stop (`stop_playback reason=user_barge_in`), no-self-trigger decision (inert helper), selected route/flag (`dev loop flag enabled: true`).
- full log: `/tmp/joi_duplex_v0_smoke.log` (non-Git).

---

## 10. 产物与红线 / Artifacts and redlines

- 生成的 WAV 落在 `artifacts/tts-audio/<session>/<turn>.wav`,**git-ignored**(已 `git check-ignore` 确认);不入库。
- 未提交任何音频/模型/二进制;未改 registry;未改运行时契约/端点/WebSocket/provider 接口;未动 `DuplexOrchestrator`/`turnController`(只读消费);未碰 Walla WEM;未编辑 Google Drive 镜像;未发 roadshow 信号。
- 运行时旗标未提升:`runtime_ready/runtime_enabled/client_visible` 维持。生产/默认播放仍 BLOCKED;播放仅在 dev 旗标显式开启时存在。
- 不声明 product readiness;不声明 Unity readiness;不声明 DEC-111 product gate 满足。

- Generated WAVs live under `artifacts/tts-audio/<session>/<turn>.wav`, **git-ignored** (confirmed via `git check-ignore`); never committed.
- No audio/model/binary committed; no registry change; no runtime-contract/endpoint/WebSocket/provider-interface change; `DuplexOrchestrator`/`turnController` untouched (read-only consumption); Walla WEM untouched; Google Drive mirror not edited; no roadshow signal.
- Runtime flags not promoted: `runtime_ready/runtime_enabled/client_visible` preserved. Production/default playback remains BLOCKED; playback exists only when the dev flag is explicitly on.
- No product readiness claim; no Unity readiness claim; no DEC-111 product-gate satisfaction claim.

---

## 11. 已知限制 / Known limitations

- 输入为预合成的真实语音(CosyVoice3)而非现场麦克风;现场麦克风端到端体验属后续 Owner continuous experience 硬化。
- ASR 在短句上偶有截断(如长环路里 `我最近有点累，不太想说话。` 被识别为 `想说话。`/`有点累。`);不影响回合管线正确性,属 ASR 调参后续。
- barge-in 在服务端 `speaking` 窗口内注入触发;真实浏览器端连续播放时的停播由 `stop_playback` 客户端处理覆盖(Sub-WP 3 单测已验证),本冒烟未做真实声学回授/AEC。
- micro-response 播放在 v0 仍关闭(DEC-127 将其设为 deferred/selector-gated,非 v0 必需)。

- Inputs are pre-synthesized real speech (CosyVoice3), not a live microphone; the live-mic end-to-end experience belongs to later Owner continuous-experience hardening.
- ASR occasionally truncates short utterances (e.g., `我最近有点累，不太想说话。` recognized as `想说话。`/`有点累。` in the long loop); this does not affect turn-pipeline correctness and is left to later ASR tuning.
- Barge-in is triggered by injecting within the server-side `speaking` window; real browser continuous-playback stop is covered by the `stop_playback` client handler (verified by Sub-WP 3 unit tests); this smoke did not exercise real acoustic feedback/AEC.
- Micro-response playback remains off in v0 (DEC-127 sets it deferred/selector-gated, not required for v0).

---

## 12. 下一步建议 WP / Next recommended WP

`WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-COMPLETION-REVIEW`（Sub-WP 5）:出 stage 终审与最终 checkpoint。后续硬化方向:Owner continuous experience(现场麦克风 + 浏览器连续播放)、Unity 桥接、runtime selector 硬化、product readiness DEC。

`WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-COMPLETION-REVIEW` (Sub-WP 5): produce the stage final review and the final checkpoint. Later hardening: Owner continuous experience (live mic + browser continuous playback), Unity bridge, runtime selector hardening, product readiness DEC.

---

## 13. 参考 / References

- DEC-127 / `Docs/176_JOI_Voice_Realtime_Duplex_Dev_Loop_v0_Authorization_DEC_zh.md`（授权 / authorization）
- `Docs/177_JOI_Voice_Realtime_Duplex_Dev_Loop_v0_Implementation_Plan_zh.md`（实现计划 / implementation plan）
- `Docs/149/150/151`（ASR / barge-in / 超时回退既有冒烟模式 / prior ASR / barge-in / timeout-fallback smoke patterns）
- 源码 / source:`src/orchestrator/duplexOrchestrator.ts`、`src/orchestrator/turnController.ts`、`src/providers/cosyVoiceTtsProvider.ts`、`src/providers/senseVoiceAsrProvider.ts`、`src/voice/realtimeDuplexDevLoopFlag.ts`、`src/voice/noSelfTriggerPolicyHelper.ts`、`public/debug.html`、`public/debug-console-realtime-duplex-dev-loop.js`
