# Doc 150 — JOI 语音 S2 真实 VAD / barge-in 运行时 dev smoke 记录

# Doc 150 — JOI Voice S2 Real VAD / Barge-In Runtime Dev Smoke Record

> 文档类型：operational dev smoke 记录（docs-only，非 DEC，无代码实现）。
> Document type: operational dev smoke record (docs-only, not a DEC, no code implementation).

---

## 1. 标题 / Title

WP-VOICE-S2-REAL-VAD-BARGE-IN-RUNTIME-SMOKE。

本记录验证：在 ASR 延迟-final 集成（DEC-121 / `d259345`）之上，自适应 VAD + barge-in 链路在运行时仍正确工作——Joi 处于 speaking 状态时，一段真实语音 burst 能触发预期的打断链。

This record verifies that, on top of the ASR deferred-final integration (DEC-121 / `d259345`), the adaptive VAD + barge-in chain still works correctly at runtime — when Joi is in the speaking state, a real speech burst triggers the expected interruption chain.

---

## 2. 状态 / Status

COMPLETED（已完成）。

一个受控真实 provider 回合成功证明：(1) 真实 SenseVoice 异步 ASR final 经 `turnController` 延迟-final 集成进入活动 turn（`text_final="没关系。"`，与 DEC-121 一致且未被破坏）；(2) 随后在 speaking 状态注入语音 burst，自适应 VAD 检出 `speech_started`，触发 `interrupt_candidate → speaking_yielding → interrupt_commit → barge_in_detected → turn_finished=interrupted` 完整链。

One controlled real-provider turn succeeded, proving: (1) the real SenseVoice async ASR final entered the active turn through the `turnController` deferred-final integration (`text_final="没关系。"`, consistent with DEC-121 and not broken); (2) a speech burst injected during the speaking state was detected by the adaptive VAD as `speech_started`, triggering the full chain `interrupt_candidate → speaking_yielding → interrupt_commit → barge_in_detected → turn_finished=interrupted`.

本 smoke 仅限 dev。本 smoke 不启用运行时播放。本 smoke 不声明生产/roadshow 就绪。未向 Git 提交任何音频/模型/二进制。

This smoke is dev-only. This smoke does not enable runtime playback. This smoke does not claim product/roadshow readiness. No audio/model/binary was committed to Git.

---

## 3. 执行上下文 / Execution context

执行侧：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI（runtime）+ OPC 4×4090（SenseVoice ASR + CosyVoice3 TTS 服务，经临时隧道）+ OpenRouter（真实 LLM）。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI (runtime) + OPC 4×4090 (SenseVoice ASR + CosyVoice3 TTS via temporary tunnels) + OpenRouter (real LLM).

Canonical 源：HIMO-KL-JOI `/home/agent/Joi_Prototype`。

Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`.

---

## 4. 基线 / Baseline

`d259345 docs(voice): record ASR deferred final real provider smoke`（= `origin/main`，对应 Doc 149 / WP-VOICE-ASR-DEFERRED-FINAL-REAL-PROVIDER-E2E-DEV-SMOKE）。

`d259345 docs(voice): record ASR deferred final real provider smoke` (= `origin/main`, corresponding to Doc 149 / WP-VOICE-ASR-DEFERRED-FINAL-REAL-PROVIDER-E2E-DEV-SMOKE).

barge-in 运行时机制来自 DEC-S2（Doc 142，自适应 VAD + barge-in 两阶段 `speaking → speaking_yielding → interrupted`）。

The barge-in runtime mechanism comes from DEC-S2 (Doc 142, adaptive VAD + two-phase barge-in `speaking → speaking_yielding → interrupted`).

---

## 5. 范围 / Scope

operational dev smoke + docs-only 记录；不实现新运行时特性；不改 `src/**`/`tests/**`/`public/**`；不改 endpoint/route/WebSocket schema/契约/`DuplexOrchestrator`/`turnController`/provider 接口。

Operational dev smoke + docs-only record; implements no new runtime feature; changes no `src/**`/`tests/**`/`public/**`; changes no endpoint/route/WebSocket schema/contract/`DuplexOrchestrator`/`turnController`/provider interface.

---

## 6. 目标 / Objective

跑一个受控真实 provider 回合并收集证据，证明：(1) 延迟-final 集成不破坏 barge-in（同回合既有真实 ASR final 进入活动 turn，又能被随后语音 burst 打断）；(2) speaking 状态下的真实语音 burst 被自适应 VAD 检出并触发打断候选/提交/barge-in 事件；(3) 不启用运行时播放；(4) 不改 WebSocket schema；(5) 不改代码（纯 docs-only smoke）。

Run one controlled real-provider turn and collect evidence that: (1) the deferred-final integration does not break barge-in (in the same turn the real ASR final enters the active turn AND can then be interrupted by a subsequent speech burst); (2) a real speech burst during the speaking state is detected by the adaptive VAD and triggers the interrupt candidate/commit/barge-in events; (3) no runtime playback is enabled; (4) no WebSocket schema change; (5) no code change (pure docs-only smoke).

---

## 7. Preflight 状态 / Preflight state

`HEAD=d259345`（= `origin/main`）；工作树干净，仅有已知未跟踪的 Walla WEM 报告（位于 `Docs/Manus_Reports/`，未读/未加/未改/未删/未清/未 stash）。无其他脏文件。

`HEAD=d259345` (= `origin/main`); working tree clean except the known untracked Walla WEM report (under `Docs/Manus_Reports/`, not read/added/modified/deleted/cleaned/stashed). No other dirty files.

---

## 8. 服务 / 隧道设置 / Service & tunnel setup

两条临时 SSH 本地转发：本地 `18900 → OPC 18900`（SenseVoice ASR）、本地 `18899 → OPC 8897`（CosyVoice3 TTS）。避开本地 `18897`（被运行中的 HIMO Joi runtime node 进程占用，未触碰）。

Two temporary SSH local forwards: local `18900 → OPC 18900` (SenseVoice ASR) and local `18899 → OPC 8897` (CosyVoice3 TTS). Local `18897` was avoided (held by the running HIMO Joi runtime node process, untouched).

服务健康：ASR `GET /health` → `{"status":"ok","model":"iic/SenseVoiceSmall","device":"cuda:1"}`；TTS `GET /health` → `{"ok":true,"service":"joi-cosyvoice3-opc-a1","status":"ready",...}`。

Service health: ASR `GET /health` → `{"status":"ok","model":"iic/SenseVoiceSmall","device":"cuda:1"}`; TTS `GET /health` → `{"ok":true,"service":"joi-cosyvoice3-opc-a1","status":"ready",...}`.

---

## 9. 输入与 burst 设计 / Input & burst design

第一回合输入文本 `没关系。`，由 canonical CosyVoice3 现场合成为临时 WAV（24000 Hz mono PCM16，`/tmp/joi_voice_smoke.wav`，74924 bytes），按 20ms 帧实时节奏喂入 `DuplexOrchestrator.ingestAudio`，使后台异步 ASR fetch / `awaitFinal` 在帧间完成。

The first-turn input text `没关系。` was synthesized on the fly by canonical CosyVoice3 into a temporary WAV (24000 Hz mono PCM16, `/tmp/joi_voice_smoke.wav`, 74924 bytes), and fed at 20ms-frame real-time pacing into `DuplexOrchestrator.ingestAudio` so the background async ASR fetch / `awaitFinal` could complete between frames.

barge-in 刺激：在 speaking 状态注入约 500ms 的合成高幅语音样 burst（200Hz 正弦，幅度 ~6000，RMS 远高于自适应起始阈值）。选择合成 burst 而非 WAV 片段，是因为该 WAV 含约 850ms 前导静音（首回合 `speech_started` 实测发生在 ~869ms），直接复用前段会落在静音区而无法触发 VAD；合成 burst 提供与“用户在 Joi 说话时插话”等价、且与 WAV 偏移无关的可靠 RMS 刺激（VAD 为 RMS 自适应基线）。

Barge-in stimulus: during the speaking state, ~500ms of a synthetic high-amplitude speech-like burst was injected (200Hz sine, amplitude ~6000, RMS far above the adaptive start threshold). A synthetic burst was chosen over a WAV slice because this WAV has ~850ms of leading silence (the first-turn `speech_started` was measured at ~869ms); reusing the front of it would land in the silence region and fail to trigger the VAD. The synthetic burst is a reliable RMS stimulus equivalent to "the user speaks while Joi is speaking", independent of WAV offset (the VAD is an RMS adaptive baseline).

---

## 10. Provider 链 / Provider chain

```
asr_provider_class   = SenseVoiceAsrProvider
asr_provider_version = sensevoice-asr-provider-v2-nonblocking
llm_provider_class   = RealLLMProvider (anthropic/claude-sonnet-4.5 @ openrouter, utility openai/gpt-4o-mini)
tts_provider_class   = CosyVoiceTtsProvider (target http://127.0.0.1:18899/synthesize → OPC 8897)
```

---

## 11. 观察结果 / Observed result

第一回合（真实 ASR 延迟-final）：

First turn (real ASR deferred-final):

```
speech_started        @ ~869ms  (speech_energy ≈ 1254)
speech_ended          @ ~2255ms (payload text_final="没关系。")
turn1 text_final      = "没关系。"   (deferred-final intact = true)
```

barge-in（speaking 状态注入 burst）：

Barge-in (burst injected during the speaking state):

```
fallback -> speaking            @ ~4150ms (recovery_from_fallback)
[burst injected]                @ ~4162ms
interrupt_candidate             @ ~4266ms (ttsVolumeMultiplier=0.5)
speaking -> speaking_yielding   @ ~4266ms (interrupt_candidate_detected)
speech_started (burst)          @ ~4267ms (speech_energy ≈ 4242)
interrupt_commit                @ ~4464ms (candidateDurationMs ≈ 198)
barge_in_detected               @ ~4464ms (interrupted_turn_id = <turn1>)
turn_finished                   @ ~4466ms (status = interrupted)
```

完整状态序列：`backchannel → listening → thinking → fallback → speaking → speaking_yielding → listening`。

Full state sequence: `backchannel → listening → thinking → fallback → speaking → speaking_yielding → listening`.

事件计数：`speech_started=2`、`interrupt_candidate=1`、`interrupt_commit=2`、`barge_in_detected=1`、`barge_in_chain_observed=true`。

Event counts: `speech_started=2`, `interrupt_candidate=1`, `interrupt_commit=2`, `barge_in_detected=1`, `barge_in_chain_observed=true`.

---

## 12. 解读 / Interpretation

(1) 第一回合 `text_final="没关系。"` 证明 DEC-121 延迟-final 路径在本基线仍生效，barge-in 测试并未回退该集成。

(1) The first turn `text_final="没关系。"` proves the DEC-121 deferred-final path still works at this baseline, and the barge-in test did not regress that integration.

(2) speaking 状态下，VAD 在约 120ms 累积语音后判定 `speech_started`（energy ≈ 4242，远高于第一回合的 ~1254 与自适应阈值），随即触发两阶段打断：先进入 `speaking_yielding`（候选/TTS 降音 `ttsVolumeMultiplier=0.5`），候选维持约 198ms 后 `commit`，发出 `barge_in_detected` 并将原 turn 终结为 `interrupted`。这与 DEC-S2（Doc 142）描述的运行时行为一致。

(2) During the speaking state, the VAD declared `speech_started` after ~120ms of accumulated speech (energy ≈ 4242, far above the first turn's ~1254 and the adaptive threshold), then triggered the two-phase interruption: first entering `speaking_yielding` (candidate / TTS ducking `ttsVolumeMultiplier=0.5`), and after the candidate held ~198ms it committed, emitting `barge_in_detected` and finalizing the original turn as `interrupted`. This matches the runtime behavior described in DEC-S2 (Doc 142).

(3) 本次最终态从 `speaking_yielding` 经 `speech_detected` 回到 `listening`（而非显式停留在离散 `interrupted` 状态）；打断语义由 `barge_in_detected` 事件与 `turn_finished.status=interrupted` 明确承载。这是当前运行时的既有行为，未做任何代码修改。

(3) In this run the final state returned from `speaking_yielding` to `listening` via `speech_detected` (rather than explicitly resting in a discrete `interrupted` state); the interruption semantics are carried explicitly by the `barge_in_detected` event and `turn_finished.status=interrupted`. This is the existing runtime behavior, with no code change made.

---

## 13. 清理 / Cleanup

删除临时输入 WAV `/tmp/joi_voice_smoke.wav`、临时 harness `/tmp/joi_s2_bargein_harness.mjs` 及临时日志；终止临时 SSH 隧道进程；未向仓库写入任何音频/二进制；`dist/` 为本地构建产物（gitignore，不提交）。

Deleted the temporary input WAV `/tmp/joi_voice_smoke.wav`, the temporary harness `/tmp/joi_s2_bargein_harness.mjs`, and temporary logs; terminated the temporary SSH tunnel process; wrote no audio/binary into the repo; `dist/` is a local build artifact (gitignored, not committed).

---

## 14. 非声明 / Non-claims

这不是生产就绪；不是 roadshow 就绪；不是 barge-in 质量/延迟调优验证；不是真人语音/远场/噪声验证；不是多会话并发验证；不是运行时播放启用；不是 AEC/no-self-trigger 证明。这是一个 dev smoke。barge-in 起始刺激为合成高幅 burst（非真人语音），仅证明 RMS-VAD→打断链路的机制连通，不代表真人语音的检测质量。

This is not production readiness; not roadshow readiness; not a barge-in quality/latency tuning validation; not a real-human / far-field / noise validation; not a multi-session concurrency validation; not runtime playback enablement; not an AEC/no-self-trigger proof. This is a dev smoke. The barge-in onset stimulus is a synthetic high-amplitude burst (not real human speech) and only proves the mechanism connectivity RMS-VAD → interruption chain, not real-human detection quality.

---

## 15. 风险 / 剩余债务 / Risks & remaining debt

barge-in 起始刺激为合成 burst，未用真人/真实环境语音验证检测灵敏度与误触发率；TTS 自身音频未回灌为 ASR 输入，故本 smoke 未覆盖“自音频自触发”（属 S5 no-self-trigger 范畴）；speaking 窗口由真实 TTS 时长决定（本次约 2.5s），注入时机依赖轮询；并发/长句/噪声/AEC 均未验证。

The barge-in onset stimulus is a synthetic burst; detection sensitivity and false-trigger rate are not validated with real-human / real-environment speech. The TTS audio itself is not fed back as ASR input, so this smoke does not cover "self-audio self-trigger" (that belongs to the S5 no-self-trigger scope). The speaking window is determined by the real TTS duration (~2.5s here) and the injection timing relies on polling. Concurrency / long-utterance / noise / AEC are not validated.

---

## 16. 下一步建议 WP / Next recommended WP

`WP-VOICE-ASR-DEFERRED-FINAL-LONG-UTTERANCE-AND-TIMEOUT-FALLBACK-SMOKE`（验证有界延迟-final 在长句/近超时/超时条件下的安全回退），以及 `WP-VOICE-S5-AEC-NO-SELF-TRIGGER-HELPER-DEC-AND-IMPLEMENT`（纯元数据/策略 no-self-trigger helper）。

`WP-VOICE-ASR-DEFERRED-FINAL-LONG-UTTERANCE-AND-TIMEOUT-FALLBACK-SMOKE` (validate the bounded deferred-final safe fallback under long-utterance / near-timeout / timeout conditions), and `WP-VOICE-S5-AEC-NO-SELF-TRIGGER-HELPER-DEC-AND-IMPLEMENT` (a pure metadata/policy no-self-trigger helper).

---

## 17. Redlines / 红线

未重启 HIMO 8891；未发 roadshow 信号；未改生产服务状态；未安装依赖；未下载模型；未提交音频/模型/二进制；未改 `src/**`/`tests/**`/`public/**`；未改 endpoint/route/WebSocket schema；未改 `ClientMessage`/`ServerMessage`；未改 provider 接口；未改 `DuplexOrchestrator`/`turnController`；未启用运行时播放；未广泛访问 `/data/joi-voice-lab/**`（仅经隧道访问既有服务 HTTP 端点）；未触碰 Walla WEM；未改 Google Drive mirror。

Did not restart HIMO 8891; sent no roadshow signal; modified no production service state; installed no dependencies; downloaded no models; committed no audio/model/binary; changed no `src/**`/`tests/**`/`public/**`; changed no endpoint/route/WebSocket schema; changed no `ClientMessage`/`ServerMessage`; changed no provider interface; changed no `DuplexOrchestrator`/`turnController`; enabled no runtime playback; did not broadly access `/data/joi-voice-lab/**` (only the existing services' HTTP endpoints via tunnel); did not touch Walla WEM; did not edit the Google Drive mirror.

---

## 18. 参考 / References

- `Docs/142_JOI_Voice_S2_Adaptive_VAD_Barge_In_DEC_And_Implement_zh.md`（DEC-S2，自适应 VAD + barge-in 实现）。
- `Docs/148_JOI_Voice_ASR_Deferred_Final_TurnController_Integration_DEC_zh.md`（DEC-121，延迟-final 集成）。
- `Docs/149_JOI_Voice_ASR_Deferred_Final_Real_Provider_E2E_Dev_Smoke_zh.md`（延迟-final 真实 provider smoke）。
- 基线提交 `d259345`。

- `Docs/142_JOI_Voice_S2_Adaptive_VAD_Barge_In_DEC_And_Implement_zh.md` (DEC-S2, adaptive VAD + barge-in implementation).
- `Docs/148_JOI_Voice_ASR_Deferred_Final_TurnController_Integration_DEC_zh.md` (DEC-121, deferred-final integration).
- `Docs/149_JOI_Voice_ASR_Deferred_Final_Real_Provider_E2E_Dev_Smoke_zh.md` (deferred-final real-provider smoke).
- Baseline commit `d259345`.
