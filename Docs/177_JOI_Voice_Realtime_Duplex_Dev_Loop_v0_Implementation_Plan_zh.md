# Doc 177 — JOI 语音实时双工 Dev Loop v0 实现计划

# Doc 177 — JOI Voice Realtime Duplex Dev Loop v0 Implementation Plan

> 文档类型：实现计划（docs-only;不实现代码;依 DEC-127/Doc 176 授权范围与真实源码定确切文件/旗标/事件流/播放/no-self-trigger/barge-in/smoke/回滚)。
> Document type: implementation plan (docs-only; implements no code; per the DEC-127/Doc 176 authorized scope and the real source, pins exact files/flags/event-flow/playback/no-self-trigger/barge-in/smoke/rollback).

---

## 1. 标题 / Title

`WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-IMPLEMENTATION-PLAN`（Sub-WP 2 of `STAGE-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-SPRINT`)。把 DEC-127(Doc 176)授权的 dev-only 实时双工环路 v0 落为可执行的精确实现蓝图。

`WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-IMPLEMENTATION-PLAN` (Sub-WP 2 of `STAGE-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-SPRINT`). Turns the dev-only realtime duplex loop v0 authorized by DEC-127 (Doc 176) into a precise, executable implementation blueprint.

---

## 2. 状态 / Status

PLAN READY（docs-only）。本计划只规划,不改代码。核心结论:v0 可在**零冻结编辑**下交付,实现集中在 `public/debug.html`(非冻结)+ 一个新 `src/voice/*` dev 助手 + 一个 `/tmp` smoke harness + `tests/**`。

PLAN READY (docs-only). This plan only plans; it changes no code. Core conclusion: v0 can be delivered with **zero frozen edits**, concentrated in `public/debug.html` (non-frozen) + one new `src/voice/*` dev helper + a `/tmp` smoke harness + `tests/**`.

---

## 3. 执行上下文与基线 / Execution context and baseline

执行侧:Win11 Cursor / Opus 4.8 → HIMO-KL-JOI;仓库 `/home/agent/Joi_Prototype`。基线 `2a4741e`(= DEC-127 / Doc 176 落地后,`origin/main`)。源码行号据基线只读扫描。

Execution side: Win11 Cursor / Opus 4.8 → HIMO-KL-JOI; repo `/home/agent/Joi_Prototype`. Baseline `2a4741e` (= after DEC-127 / Doc 176 landed, `origin/main`). Source line numbers per a read-only scan at the baseline.

---

## 4. 既有可复用资产(无需改)/ Existing reusable assets (no change needed)

服务端全回合管线**已就绪**,实现只需在客户端补「自动播放 + 停止」:

The server-side full-turn pipeline is **already in place**; implementation only needs to add "autoplay + stop" on the client:

| 能力 / Capability | 位置(基线行号)/ Location (lines at baseline) | 冻结? / Frozen? | 现状 / State |
| --- | --- | --- | --- |
| ASR(SenseVoice 非阻塞 + 延迟 final)/ ASR | `src/providers/senseVoiceAsrProvider.ts`(`pushFrame`/`flushFinal`/`awaitFinal`)+ `src/orchestrator/turnController.ts` | provider 非冻结 / turnController 冻结 | 就绪(DEC-121) |
| LLM 流式 / LLM | `src/providers/realLlmProvider.ts`(`streamReply`) | 否 / no | 就绪 |
| TTS 合成 + 落盘 / TTS synth + write | `src/providers/cosyVoiceTtsProvider.ts`(`streamSpeak` L78–144 写 `artifacts/tts-audio/{session}/{turn}.wav`;`audioArtifactUrl` L294–296) | 否 / no | 就绪 |
| HTTP 音频路由 / HTTP audio route | `src/websocket/audioRoute.ts`(`handleAudioRequest`,`/audio/tts-audio/` GET/HEAD) | 否 / no | 就绪 |
| 回合完成事件 / turn_finished | `ServerMessage "turn_finished"`(`src/types.ts` L549–560) | 永久冻结(只读用)/ permanent (read-only use) | 就绪 |
| barge-in 停播信号 / stop_playback | `DuplexOrchestrator.handleInterrupt` 发 `ServerMessage "stop_playback"`(L1284–1290;schema `src/types.ts` L542–547) | 冻结(不改,只消费)/ frozen (consume only) | 服务端已发,客户端**未处理** |
| dev 客户端播放控件 / dev playback widget | `public/debug.html` `#turnAudio`(L2553)+ `updateAudioWidget`(L2904–2944,`turn_finished` 时 HEAD 探测设 src,**无 autoplay**)+ WS 分发(L3325–3339) | 否 / no | 半成品:能设 src,无 autoplay,无 stop |
| no-self-trigger 助手 / helper | `src/voice/noSelfTriggerPolicyHelper.ts`(`evaluateNoSelfTriggerWindow`,五值 `allow/suppress_self_audio_window/uncertain/requires_aec/blocked_runtime_playback`) | 否 / no | 纯函数,inert(未接运行时) |

---

## 5. 缺口(v0 要补的最小集)/ Gaps (the minimum v0 must add)

1. **dev 客户端自动播放**:`turn_finished` 后在 dev 旗标开启时自动播放 `#turnAudio`(否则维持现状手动)。
2. **barge-in 停播**:`public/debug.html` 新增 `stop_playback` 处理 → 暂停并复位 `#turnAudio`。
3. **dev 旗标 / kill switch**:新 `JOI_REALTIME_DUPLEX_DEV_LOOP_V0`,客户端从一处读取(查询参数 / window 全局),默认 off。
4. **no-self-trigger 结构性保证 + 可选日志**:dev 客户端绝不把扬声器输出回灌 WS `audio_chunk`;smoke harness 只喂受控输入;可选地在客户端/harness 调用 inert helper 记录判定(不接冻结运行时)。
5. **smoke harness**:`/tmp` Node 脚本驱动真实 `DuplexOrchestrator` + `resolveProviders("real")`,复用 Docs 149/150/151 模式跑 5 个场景。
6. **聚焦测试**:旗标默认关、开启才播、stop_playback 暂停、no-self-trigger 结构断言、生产默认安全。

1. **Dev-client autoplay**: after `turn_finished`, autoplay `#turnAudio` when the dev flag is on (else keep the current manual behavior).
2. **Barge-in stop**: add a `stop_playback` handler in `public/debug.html` → pause and reset `#turnAudio`.
3. **Dev flag / kill switch**: new `JOI_REALTIME_DUPLEX_DEV_LOOP_V0`, read in one place on the client (query param / window global), default off.
4. **No-self-trigger structural guarantee + optional logging**: the dev client never feeds speaker output back into WS `audio_chunk`; the smoke harness feeds only controlled input; optionally call the inert helper on the client/harness to log decisions (not wired into the frozen runtime).
5. **Smoke harness**: a `/tmp` Node script driving the real `DuplexOrchestrator` + `resolveProviders("real")`, reusing the Docs 149/150/151 pattern to run 5 scenarios.
6. **Focused tests**: flag default off, plays only when on, stop_playback pauses, no-self-trigger structural assertions, production-safe defaults.

---

## 6. 确切要改的文件 / Exact files to modify

| 文件 / File | 冻结? / Frozen? | 改动 / Change |
| --- | --- | --- |
| `public/debug.html` | 否 / no | (a) 在 WS `message` 分发(L3325–3339)加 `if (msg.type === "stop_playback") { … pause+reset #turnAudio … }`;(b) 在 `updateAudioWidget`(L2904–2944)成功设 src 后,**仅当 dev 旗标开**才 `audio.play()` 自动播放(catch 自动播放被浏览器拦截的异常并降级为手动);(c) 加一处 dev 旗标读取 + 状态显示。 |
| 新 `src/voice/realtimeDuplexDevLoopFlag.ts`(或同名 dev 助手)/ new | 否 / no | 纯函数:解析 `JOI_REALTIME_DUPLEX_DEV_LOOP_V0`(字面 `"true"` 才 on),默认 off;导出布尔 + 标签;可被 smoke harness / 测试复用;**不接** orchestrator/provider/endpoint。 |
| 新 `tests/voice/realtimeDuplexDevLoopFlag.test.ts` + `tests/ui/debugConsoleRealtimeDuplexDevLoopPlayback.test.ts` / new | 否 / no | 见 §11。 |
| `/tmp/joi_duplex_v0_smoke.mjs`(非 Git)/ non-Git | n/a | smoke harness(见 §10),用后删除,不提交。 |

**明确不改(冻结)**:`src/orchestrator/**`(`duplexOrchestrator.ts`/`turnController.ts`/`responsePipeline.ts`)、`src/duplex/**`、`src/types.ts`、`src/providers/interfaces.ts`。barge-in 的服务端 `stop_playback` 已存在,无需改冻结核心。

**Explicitly unchanged (frozen)**: `src/orchestrator/**` (`duplexOrchestrator.ts`/`turnController.ts`/`responsePipeline.ts`), `src/duplex/**`, `src/types.ts`, `src/providers/interfaces.ts`. The server-side `stop_playback` for barge-in already exists, so no frozen-core edit is required.

可选(若 §11 测试或 smoke 需要,且仍非冻结)/ Optional (only if §11 tests or the smoke need it, still non-frozen): `src/providers/providerFactory.ts`、`src/websocket/server.ts`、`src/audio/vad.ts`。当前计划判断:**无需**触碰这些;若实现中确需,仍在 DEC-127 授权的非冻结范围内。

---

## 7. dev 旗标 / kill switch / Dev flag / kill switch

- 名称:`JOI_REALTIME_DUPLEX_DEV_LOOP_V0`。语义:仅字面 `"true"` 视为 on;未设 / `"false"` / 其它 = off(沿用仓库既有 micro-response 旗标约定)。
- 服务端:**无需**新服务端旗标——服务端管线在 `resolveProviders("real")` + CosyVoice 启用时本就产出音频产物;v0 的「环路」差异在客户端**是否自动播放/停止**与 smoke harness 行为。客户端旗标即 kill switch:关 → `#turnAudio` 维持现状(手动、无 autoplay),production 默认安全。
- 客户端读取:`public/debug.html` 经 URL 查询参数(如 `?duplexDevLoopV0=1`)或 `window.JOI_REALTIME_DUPLEX_DEV_LOOP_V0` 全局,单点解析(复用 `src/voice/realtimeDuplexDevLoopFlag.ts` 的同一判定语义,以便测试)。默认 off。
- kill switch:移除查询参数 / 置全局为 falsy → 立即回到无 autoplay 的现状,无需重启服务。

- Name: `JOI_REALTIME_DUPLEX_DEV_LOOP_V0`. Semantics: only literal `"true"` is on; unset / `"false"` / anything else = off (following the repo's existing micro-response flag convention).
- Server: **no** new server flag is needed — the server pipeline already produces audio artifacts under `resolveProviders("real")` + CosyVoice enabled; the v0 "loop" difference is on the client (**whether to autoplay/stop**) and in the smoke harness behavior. The client flag is the kill switch: off → `#turnAudio` stays as-is (manual, no autoplay), production-safe by default.
- Client read: `public/debug.html` parses a URL query param (e.g. `?duplexDevLoopV0=1`) or a `window.JOI_REALTIME_DUPLEX_DEV_LOOP_V0` global at a single point (reusing the same decision semantics as `src/voice/realtimeDuplexDevLoopFlag.ts` for testability). Default off.
- Kill switch: drop the query param / set the global falsy → immediately back to the no-autoplay status quo, no service restart needed.

---

## 8. 事件流 / Event flow

正常回合 / Normal turn:

```
用户语音(20ms PCM16 帧)→ WS audio_chunk → orch.ingestAudio
  → turnController: VAD speech_start/active/speech_end → asr.flushFinal/awaitFinal(DEC-121 bounded)
  → transcript_final → runAssistantTurn
  → responsePipeline.streamReply(RealLLM) → 单次 streamSpeak(CosyVoice)→ 写 artifacts/tts-audio/{session}/{turn}.wav
  → ServerMessage turn_finished{ sessionId, payload.turnId }
  → [dev client] updateAudioWidget HEAD 探测 → 设 #turnAudio.src
  → [dev 旗标 on] audio.play()  (旗标 off:维持手动)
```

barge-in / Barge-in:

```
JOI 播放中,用户再次说话 → turnController 在 speaking/backchannel 期 isSpeechStart → barge_in
  → DuplexOrchestrator 两段式:triggerCandidate → (150–300ms 自动 commit 或第二次 barge_in)→ handleInterrupt
  → 状态 speaking → speaking_yielding → interrupted;发 ServerMessage stop_playback
  → [dev client 新增处理] #turnAudio.pause(); currentTime=0
  → 新用户语音被接受为下一回合(既有语义)
```

no-self-trigger（结构性）/ No-self-trigger (structural):

```
JOI 播放音频经扬声器/#turnAudio 输出;dev 客户端**不**把任何播放输出接回 WS audio_chunk;
smoke harness 只喂受控输入帧,**不**把 TTS 产物接回 ASR 输入 → 无 TTS→mic→ASR→LLM 递归。
可选:在客户端/harness 调用 evaluateNoSelfTriggerWindow(runtime_playback_enabled=false → blocked_runtime_playback)仅作判定日志。
```

---

## 9. 各机制实现要点 / Mechanism implementation notes

- **音频播放机制**:复用既有 `#turnAudio` `<audio>` + `updateAudioWidget`。v0 仅在成功设 src 后、旗标开时追加 `audio.play()`;浏览器可能因「无用户手势」拦截首个自动播放——计划:首次进入 dev 环路时由 Owner 点一次「Arm dev loop」按钮(满足手势要求),其后自动播放;`play()` 失败 catch 后降级为手动并提示。**不**改 WS schema、**不**让音频走 WS(DEC-119)。
- **barge-in 停/让**:服务端已发 `stop_playback`;v0 只在客户端消费它暂停/复位。让(yield)语义由既有 `speaking_yielding → interrupted` 状态机承担,客户端无需改状态机。
- **no-self-trigger**:v0 采用结构性边界(见 §8),不接冻结运行时;inert helper 仅日志。真实麦克风声学回授(AEC)非 v0 范围(DEC-127 第 7 条),留待未来 frozen-exception DEC。
- **selector/cooldown**:micro-response 播放 deferred,v0 全回合环路不触发任何 micro-response 族,结构上无 spam;无需在 v0 实现 selector。

- **Audio playback mechanism**: reuse the existing `#turnAudio` `<audio>` + `updateAudioWidget`. v0 only appends `audio.play()` after src is set, when the flag is on; the browser may block the first autoplay for lack of a user gesture — plan: on first entering the dev loop the Owner clicks an "Arm dev loop" button once (satisfying the gesture requirement), after which autoplay works; on `play()` failure, catch and degrade to manual with a hint. **No** WS schema change, and audio does **not** ride WS (DEC-119).
- **Barge-in stop/yield**: the server already emits `stop_playback`; v0 only consumes it on the client to pause/reset. The yield semantics are carried by the existing `speaking_yielding → interrupted` state machine; the client need not change the state machine.
- **No-self-trigger**: v0 uses a structural boundary (see §8), not wired into the frozen runtime; the inert helper logs only. Real-microphone acoustic feedback (AEC) is out of v0 scope (DEC-127 item 7), deferred to a future frozen-exception DEC.
- **Selector/cooldown**: micro-response playback is deferred; the v0 full-turn loop triggers no micro-response family, so there is no spam structurally; no selector needs to be implemented in v0.

---

## 10. smoke harness / Smoke harness

- 形态:`/tmp/joi_duplex_v0_smoke.mjs`(非 Git,用后删除),复用 Docs 149/150/151 模式。
- 连接:SSH 转发 `local 18900 → OPC:18900`(SenseVoice ASR)、`local 18899 → OPC:8897`(CosyVoice3 TTS);env `ASR_PROVIDER=sensevoice`/`JOI_SENSEVOICE_ASR_ENABLED=true`/`SENSEVOICE_ASR_BASE_URL=http://127.0.0.1:18900`、`TTS_PROVIDER=cosyvoice`/`JOI_COSYVOICE_TTS_ENABLED=true`/`COSYVOICE_TTS_BASE_URL=http://127.0.0.1:18899`、LLM keys 取 `.env`。
- 驱动:真实 `DuplexOrchestrator` + `resolveProviders("real")`;输入 = CosyVoice3 合成到 `/tmp` 的 24kHz mono PCM16 WAV,按 20ms 帧实时喂入 `ingestAudio`;barge-in 用 Docs 150 的合成高 RMS 正弦突发;失败回退用 Docs 151 的可调延迟 HTTP stub(对 ASR 或 TTS 注入故障)。
- 客户端播放验证:dev 环路播放在浏览器(Debug Console)端,smoke harness 侧记录 `turn_finished` + artifact 可 GET(沿用既有路由 200/audio/wav 校验)即证「可播」;浏览器 autoplay 由 Owner 在 Debug Console 实测并在 Doc 178 记录。
- 5 场景:正常回合 / barge-in / no-self-trigger(断言无递归、无假用户回合)/ ≥5 连续回合或 ≥5 分钟长环路 / TTS 失败纯文本回退。

- Shape: `/tmp/joi_duplex_v0_smoke.mjs` (non-Git, deleted after use), reusing the Docs 149/150/151 pattern.
- Connect: SSH forward `local 18900 → OPC:18900` (SenseVoice ASR), `local 18899 → OPC:8897` (CosyVoice3 TTS); env `ASR_PROVIDER=sensevoice`/`JOI_SENSEVOICE_ASR_ENABLED=true`/`SENSEVOICE_ASR_BASE_URL=http://127.0.0.1:18900`, `TTS_PROVIDER=cosyvoice`/`JOI_COSYVOICE_TTS_ENABLED=true`/`COSYVOICE_TTS_BASE_URL=http://127.0.0.1:18899`, LLM keys from `.env`.
- Drive: real `DuplexOrchestrator` + `resolveProviders("real")`; input = a 24kHz mono PCM16 WAV synthesized by CosyVoice3 into `/tmp`, fed to `ingestAudio` at 20ms real-time frames; barge-in uses the Docs 150 synthetic high-RMS sine burst; failure fallback uses the Docs 151 adjustable-delay HTTP stub (injecting a fault into ASR or TTS).
- Client playback verification: the dev-loop playback happens in the browser (Debug Console); the smoke harness side records `turn_finished` + that the artifact is GET-able (reusing the existing route 200/audio/wav check) as proof of "playable"; the browser autoplay is verified by the Owner in the Debug Console and recorded in Doc 178.
- 5 scenarios: normal turn / barge-in / no-self-trigger (assert no recursion, no fake user turn) / ≥5 consecutive turns or ≥5 minutes long loop / TTS-failure text fallback.

---

## 11. 测试计划 / Test plan

- `tests/voice/realtimeDuplexDevLoopFlag.test.ts`:旗标默认 off;仅 `"true"` → on;`"false"`/未设/其它 → off。
- `tests/ui/debugConsoleRealtimeDuplexDevLoopPlayback.test.ts`:(a) `stop_playback` 分发存在且暂停+复位 `#turnAudio`;(b) `updateAudioWidget` 在旗标 off 时**不** `play()`(维持现状),旗标 on 时尝试 `play()`;(c) 无 autoplay 默认(旗标 off)= 生产安全;(d) 音频仍走 `/audio/tts-audio/` HTTP 路由、未改 WS schema。
- 既有 UI/orchestrator 测试零回归(尤其 barge-in / 单 streamSpeak / 延迟 final 测试)。

- `tests/voice/realtimeDuplexDevLoopFlag.test.ts`: flag default off; only `"true"` → on; `"false"`/unset/other → off.
- `tests/ui/debugConsoleRealtimeDuplexDevLoopPlayback.test.ts`: (a) `stop_playback` dispatch exists and pauses + resets `#turnAudio`; (b) `updateAudioWidget` does **not** `play()` when the flag is off (status quo), and attempts `play()` when on; (c) no autoplay by default (flag off) = production-safe; (d) audio still uses the `/audio/tts-audio/` HTTP route, WS schema unchanged.
- Zero regression in existing UI/orchestrator tests (especially barge-in / single-streamSpeak / deferred-final tests).

---

## 12. 回滚 / kill switch / Rollback / kill switch

- 运行期 kill switch:dev 旗标 off → 立即无 autoplay,回到现状,无需重启。
- 代码回滚:本 v0 改动均加性、可独立 `git revert`(`public/debug.html` 的 stop_playback 处理 + 旗标门控 autoplay;新 `src/voice/*` 助手 + 测试)。barge-in 服务端路径未改,回滚不影响既有功能。

- Runtime kill switch: dev flag off → immediately no autoplay, back to status quo, no restart.
- Code rollback: all v0 changes are additive and independently `git revert`-able (the `public/debug.html` stop_playback handler + flag-gated autoplay; new `src/voice/*` helper + tests). The server-side barge-in path is unchanged, so a rollback does not affect existing functionality.

---

## 13. 红线 / Redlines

docs-only 计划;不实现代码;不改 registry/`Docs/Voice_Assets/**`;不改冻结 `src/orchestrator/**`/`src/duplex/**`/`src/types.ts`/`src/providers/interfaces.ts`;不启用 production/默认运行时播放;不置 production runtime_ready/runtime_enabled/client_visible=true;不声明产品/Unity 就绪;不发 roadshow 信号;不调 OPC/TTS(计划阶段);不生成音频;不访问 `/data/joi-voice-lab/**`;不提交音频/模型/二进制;不触 Walla WEM/Google Drive;不改 DEC-105/111/116/117/119/120/121/122/123/124/125/126/127 边界。

Docs-only plan; implements no code; changes no registry/`Docs/Voice_Assets/**`; changes no frozen `src/orchestrator/**`/`src/duplex/**`/`src/types.ts`/`src/providers/interfaces.ts`; enables no production/default runtime playback; sets no production runtime_ready/runtime_enabled/client_visible=true; claims no product/Unity readiness; emits no roadshow signal; makes no OPC/TTS call (plan stage); generates no audio; accesses no `/data/joi-voice-lab/**`; commits no audio/model/binary; does not touch Walla WEM/Google Drive; changes no DEC-105/111/116/117/119/120/121/122/123/124/125/126/127 boundary.

---

## 14. 验收 / Acceptance Criteria

`Docs/177`(bilingual 中文先行)落地于 baseline `2a4741e`;计划逐项给出 DEC-127 要求的:确切要改文件 + 冻结/非冻结标注、确切旗标、确切事件流、播放机制、no-self-trigger 机制、barge-in 停/让机制、smoke harness、回滚/kill switch;确认 v0 零冻结编辑;`docs:check-bilingual`(Doc 177 干净)、manifest parse、`git diff --check`、`after:verify` 全绿;不改 registry/`src/**`/`tests/**`/`public/**`/冻结核心/runtime 标志。

`Docs/177` (bilingual, Chinese-first) lands on baseline `2a4741e`; the plan provides item-by-item, as required by DEC-127: the exact files to change + frozen/non-frozen labels, the exact flag, the exact event flow, the playback mechanism, the no-self-trigger mechanism, the barge-in stop/yield mechanism, the smoke harness, and rollback/kill switch; confirms v0 needs zero frozen edits; `docs:check-bilingual` (Doc 177 clean), manifest parse, `git diff --check`, and `after:verify` all green; no registry/`src/**`/`tests/**`/`public/**`/frozen-core/runtime-flag change.

---

## 15. 参考 / References

- DEC-127 / `Docs/176`(授权);Doc 175(覆盖重算);Docs 149/150/151(real-provider dev smoke harness 先例);DEC-119(音频走 HTTP 非 WS);DEC-117(AEC/no-self-trigger 包络);DEC-121(ASR 延迟 final)。
- 源码锚点(基线 `2a4741e`):`public/debug.html`(`#turnAudio` L2553、`updateAudioWidget` L2904–2944、WS message 分发 L3325–3339)、`src/providers/cosyVoiceTtsProvider.ts`(`streamSpeak` L78–144、`audioArtifactUrl` L294–296)、`src/websocket/audioRoute.ts`(`handleAudioRequest`)、`src/orchestrator/duplexOrchestrator.ts`(`handleInterrupt` 发 `stop_playback` L1284–1290,冻结)、`src/types.ts`(`stop_playback` L542–547、`turn_finished` L549–560,永久冻结)、`src/voice/noSelfTriggerPolicyHelper.ts`(inert)。

- DEC-127 / `Docs/176` (authorization); Doc 175 (coverage recalculation); Docs 149/150/151 (real-provider dev smoke harness precedents); DEC-119 (audio over HTTP not WS); DEC-117 (AEC/no-self-trigger envelope); DEC-121 (ASR deferred final).
- Source anchors (baseline `2a4741e`): `public/debug.html` (`#turnAudio` L2553, `updateAudioWidget` L2904–2944, WS message dispatch L3325–3339), `src/providers/cosyVoiceTtsProvider.ts` (`streamSpeak` L78–144, `audioArtifactUrl` L294–296), `src/websocket/audioRoute.ts` (`handleAudioRequest`), `src/orchestrator/duplexOrchestrator.ts` (`handleInterrupt` emits `stop_playback` L1284–1290, frozen), `src/types.ts` (`stop_playback` L542–547, `turn_finished` L549–560, permanently frozen), `src/voice/noSelfTriggerPolicyHelper.ts` (inert).
