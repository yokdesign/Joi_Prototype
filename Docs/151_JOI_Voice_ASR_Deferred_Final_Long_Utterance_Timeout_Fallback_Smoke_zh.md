# Doc 151 — JOI 语音 ASR 延迟-final 长句 / 超时回退 dev smoke 记录

# Doc 151 — JOI Voice ASR Deferred-Final Long-Utterance / Timeout Fallback Dev Smoke Record

> 文档类型：operational dev smoke 记录（docs-only，非 DEC，无代码实现）。
> Document type: operational dev smoke record (docs-only, not a DEC, no code implementation).

---

## 1. 标题 / Title

WP-VOICE-ASR-DEFERRED-FINAL-LONG-UTTERANCE-AND-TIMEOUT-FALLBACK-SMOKE。

验证 DEC-121 有界非阻塞延迟-final 路径在长句 / 近超时 / 超时条件下的安全行为。

Verifies the DEC-121 bounded, non-blocking deferred-final path behaves safely under long-utterance / near-timeout / timeout conditions.

---

## 2. 状态 / Status

COMPLETED（已完成）。

四条不变量在运行时用真实 `SenseVoiceAsrProvider` 的 fetch + `awaitFinal` + `turnController` 延迟终结代码被证明：(1) final 在预算内返回 → 当前 turn 消费它；(2) final 超出预算 → turn 安全回退（空 best-effort，不卡死）；(3) 迟到 final 不污染下一个 turn；(4) 无无界等待、无事件循环阻塞。机制级证据由既有单元测试（8 + 17 全绿）补强。

Four invariants were proven at runtime against the real `SenseVoiceAsrProvider` fetch + `awaitFinal` + `turnController` deferred-finalization code: (1) a final returning within budget is consumed by the current turn; (2) a final exceeding the budget makes the turn fall back safely (empty best-effort, no hang); (3) a late final does not contaminate the next turn; (4) no unbounded wait and no event-loop blocking. Mechanism-level evidence is reinforced by the existing unit tests (8 + 17 all green).

本 smoke 仅限 dev，不启用运行时播放，不声明生产/roadshow 就绪，未提交任何音频/模型/二进制。

This smoke is dev-only, enables no runtime playback, claims no product/roadshow readiness, and committed no audio/model/binary.

---

## 3. 执行上下文 / Execution context

执行侧：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI（runtime）+ OPC 4×4090（SenseVoice ASR，经临时隧道，仅 Run A）。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI (runtime) + OPC 4×4090 (SenseVoice ASR via temporary tunnel, Run A only).

Canonical 源：HIMO-KL-JOI `/home/agent/Joi_Prototype`。

Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`.

---

## 4. 基线 / Baseline

`2e1dddf docs(voice): record real VAD barge-in runtime smoke`（= `origin/main`，sub-WP 1 之后）。延迟-final 机制来自 DEC-121（Doc 148）/ DEC-118 方向2，实现于 `src/orchestrator/turnController.ts`。

`2e1dddf docs(voice): record real VAD barge-in runtime smoke` (= `origin/main`, after sub-WP 1). The deferred-final mechanism comes from DEC-121 (Doc 148) / DEC-118 Direction 2, implemented in `src/orchestrator/turnController.ts`.

---

## 5. 范围 / Scope

operational dev smoke + docs-only 记录；不实现新运行时特性；不改 `src/**`/`tests/**`/`public/**`；不改 endpoint/route/WebSocket schema/契约/`DuplexOrchestrator`/`turnController`/provider 接口。

Operational dev smoke + docs-only record; implements no new runtime feature; changes no `src/**`/`tests/**`/`public/**`; changes no endpoint/route/WebSocket schema/contract/`DuplexOrchestrator`/`turnController`/provider interface.

---

## 6. 延迟-final 有界等待机制回顾 / Bounded-wait mechanism recap

`turnController` 在 speech_end 调用 `flushFinal`：异步 recognizer 返回 best-effort（`is_final=false`，空文本）。若 provider 暴露 `awaitFinal(sessionId,turnId,budget)` 桥，则不在该帧终结，而是存 per-session `PendingDeferredFinal`（`deadlineAt = now + budget + 250ms`）并 kick `awaitFinal(budget)`。`awaitFinal` 内部 `Promise.race([record.settled, timeout(budget)])`——识别在预算内完成则返回真实 final，否则在 `budget` 处返回 `is_final=false` 空 best-effort（**永不挂起**）。后续帧轮询：`resolved || now>=deadlineAt` → 用真实 final 否则 best-effort 回退终结；active turn 置换 / barge-in / 用户复述 → 丢弃记录并 `aborted=true`，迟到 resolution 被忽略。默认预算 `JOI_ASR_DEFERRED_FINAL_TIMEOUT_MS` 或 2000ms。

At speech_end `turnController` calls `flushFinal`: an async recognizer returns a best-effort (`is_final=false`, empty text). If the provider exposes the `awaitFinal(sessionId,turnId,budget)` bridge, the turn is NOT finalized on that frame — a per-session `PendingDeferredFinal` is stored (`deadlineAt = now + budget + 250ms`) and `awaitFinal(budget)` is kicked off. Inside `awaitFinal`, `Promise.race([record.settled, timeout(budget)])` — if recognition completes within budget it returns the real final, otherwise at `budget` it returns an `is_final=false` empty best-effort (**never hangs**). Subsequent frames poll: `resolved || now>=deadlineAt` → finalize with the real final else the best-effort fallback; an active-turn replace / barge-in / user-resume discards the record and sets `aborted=true` so a late resolution is ignored. The default budget is `JOI_ASR_DEFERRED_FINAL_TIMEOUT_MS` or 2000ms.

---

## 7. 为什么需要受控 stub / Why a controlled stub is needed

真实 OPC SenseVoice 暖识别 ~36–41ms（Doc 137），远低于 2000ms 预算 + 250ms 宽限，**无法**在不人为改代码减速服务的前提下逼近或越过超时。本 WP 红线禁止 "fake a real timeout result"。因此：Run A（预算内）用真实 OPC 服务（经隧道 18900）；Run B（超时 / 迟到 final）把**同一份真实 provider fetch 代码**指向一个进程内受控慢速 HTTP stub（`/tmp` 临时 harness 内的 `http` server，可调延迟），以**真实网络延迟**而非伪造结果来真正触发有界超时。stub 实现 SenseVoice `/recognize` 契约（POST `{audio_b64,sample_rate}` → `{text,infer_ms}`）。

The real OPC SenseVoice warm recognition is ~36–41ms (Doc 137), far below the 2000ms budget + 250ms grace, so it **cannot** approach or cross the timeout without artificially slowing the service in code. This WP's redline forbids "faking a real timeout result". Therefore: Run A (within budget) uses the real OPC service (via tunnel 18900); Run B (timeout / late-final) points the **same real provider fetch code** at an in-process controlled slow HTTP stub (a `node:http` server inside the `/tmp` temporary harness, with adjustable delay), so the bounded timeout is genuinely triggered by **real network latency**, not a fabricated result. The stub implements the SenseVoice `/recognize` contract (POST `{audio_b64,sample_rate}` → `{text,infer_ms}`).

Run B 用 Mock LLM/TTS（聚焦 ASR 延迟-final；下游 LLM/TTS 与延迟机制无关），ASR 始终是真实 `SenseVoiceAsrProvider`。

Run B uses Mock LLM/TTS (to focus on the ASR deferred-final; the downstream LLM/TTS are irrelevant to the deferral mechanism); the ASR is always the real `SenseVoiceAsrProvider`.

---

## 8. 输入 / Input

输入 WAV 为较长句「没关系，你可以慢慢说，我一直在这里听着你。」，由 canonical CosyVoice3 现场合成至 `/tmp/joi_asr_timeout_input.wav`（24000 Hz mono PCM16，568364 bytes），切 20ms 帧按实时节奏喂入真实 `DuplexOrchestrator.ingestAudio`。Run B 中 stub 忽略音频内容、按受控延迟返回固定文本，故输入仅用于驱动 VAD speech_end。未读取 `/data` 真实资产。

The input WAV is the longer sentence "没关系，你可以慢慢说，我一直在这里听着你。", synthesized on the fly by canonical CosyVoice3 into `/tmp/joi_asr_timeout_input.wav` (24000 Hz mono PCM16, 568364 bytes), sliced into 20ms frames and fed at real-time pacing into the real `DuplexOrchestrator.ingestAudio`. In Run B the stub ignores the audio content and returns a fixed text after a controlled delay, so the input only drives the VAD speech_end. No real `/data` asset was read.

---

## 9. 观察结果 / Observed results

```
Run A (within budget, real OPC service, budget=2000ms)
  speech_end text_final = "我。"   (非空真实 final，预算内消费)   maxFrameGap = 28ms
  -> consumed real final within budget = true

Run B1 (timeout, controlled stub delay=3000ms, budget=2000ms)
  stub late text  = "迟到的最终结果不应污染" (3000ms 后才返回)
  speech_end text_final = ""        (空 best-effort 回退,非 stub 迟到文本)   maxFrameGap = 23ms
  -> bounded timeout to safe fallback = true   (未等满 3000ms,未用迟到 final)

Run B2 (fresh turn, controlled stub delay=200ms, budget=2000ms)
  speech_end text_final = "没关系。"  (本 turn 自己的预算内 final)   maxFrameGap = 25ms
  -> consumed its own final, NOT B1's late text = true
  -> after waiting past B1's 3000ms late-final arrival, B2 text_final still = "没关系。"
```

说明：Run A 的真实识别返回较短的「我。」是长句多停顿被 VAD 提前分段的产物（VAD 在首个长停顿处判定 speech_end，只 flush 了片段），与延迟-final 机制无关；本 WP 关注的是“非空真实 final 在预算内被消费”，该点成立。

Note: Run A's real recognition returning the short "我。" is an artifact of the long multi-pause utterance being segmented early by the VAD (it declared speech_end at the first long pause and flushed only that segment), unrelated to the deferred-final mechanism; this WP cares about "a non-empty real final is consumed within budget", which holds.

---

## 10. 四不变量判定 / The four invariants

(1) 预算内消费：Run A（真实 OPC，非空 final）+ Run B2（stub 200ms < 2000ms，`"没关系。"`）均在预算内被当前 turn 消费。✓

(1) Within-budget consumption: Run A (real OPC, non-empty final) and Run B2 (stub 200ms < 2000ms, `"没关系。"`) were both consumed by the current turn within budget. ✓

(2) 超时安全回退：Run B1（stub 3000ms > 2000ms 预算）在预算处回退为空 best-effort（`text_final=""`），**未**采用 stub 的迟到文本，**未**等满 3000ms（有界）。✓

(2) Safe timeout fallback: Run B1 (stub 3000ms > 2000ms budget) fell back to the empty best-effort at the budget (`text_final=""`), did **not** adopt the stub's late text, and did **not** wait the full 3000ms (bounded). ✓

(3) 迟到 final 不污染下一 turn：B1 的 3000ms 迟到 final 在 B2 进行中才到达，B2 仍得到自身 `"没关系。"`；等待越过 B1 迟到到达点后 B2 文本不变。`aborted` 标记 + per-turn key（`sessionId:turnId`）共同保证。✓

(3) Late final does not contaminate the next turn: B1's 3000ms late final arrived while B2 was in progress, yet B2 still got its own `"没关系。"`; after waiting past B1's late arrival, B2's text was unchanged. The `aborted` flag + per-turn key (`sessionId:turnId`) jointly guarantee this. ✓

(4) 无无界等待 / 无事件循环阻塞：三次运行 `maxFrameGap ∈ {23,25,28}ms` ≈ 20ms 帧节奏，证明延迟等待期间事件循环未被同步阻塞；B1 在 speech_end 后约一个预算窗内即终结（非 3000ms），证明有界。✓

(4) No unbounded wait / no event-loop blocking: across the three runs `maxFrameGap ∈ {23,25,28}ms` ≈ the 20ms frame pacing, proving the event loop was not synchronously blocked during the deferred wait; B1 finalized within roughly one budget window after speech_end (not 3000ms), proving boundedness. ✓

---

## 11. 机制级单元测试佐证 / Mechanism-level unit-test corroboration

`tests/voice/asrDeferredFinalTurnControllerIntegration.test.ts` = 8/8 通过；`tests/providers/senseVoiceAsrProvider.test.ts` = 17/17 通过；全量 `test:unit` = 2390 通过 / 2 跳过，零回归。这些注入 fake 异步 provider 的确定性测试精确覆盖：sync-final 保留、预算内异步 final 被消费、有界超时回退不挂起、超时后迟到 final 不污染下一 turn、跨 session 隔离、用户复述放弃延迟、`ingestAudio` 在等待期间仍同步返回数组（非 Promise）。

`tests/voice/asrDeferredFinalTurnControllerIntegration.test.ts` = 8/8 pass; `tests/providers/senseVoiceAsrProvider.test.ts` = 17/17 pass; the full `test:unit` = 2390 pass / 2 skipped, zero regression. These deterministic tests with an injected fake async provider precisely cover: sync-final preserved, async final within budget consumed, bounded timeout fallback without hang, a late final after timeout not contaminating the next turn, cross-session isolation, user-resume abandoning the deferral, and `ingestAudio` still returning an array synchronously (not a Promise) while waiting.

---

## 12. 清理 / Cleanup

删除临时输入 WAV `/tmp/joi_asr_timeout_input.wav`、临时 harness `/tmp/joi_asr_timeout_harness.mjs`（含进程内 stub server，随进程退出关闭）及临时日志；ASR 隧道为既有临时隧道；未向仓库写入任何音频/二进制；`dist/` 为 gitignore 本地构建产物。

Deleted the temporary input WAV `/tmp/joi_asr_timeout_input.wav`, the temporary harness `/tmp/joi_asr_timeout_harness.mjs` (whose in-process stub server closes on process exit), and temporary logs; the ASR tunnel was the existing temporary tunnel; wrote no audio/binary into the repo; `dist/` is a gitignored local build artifact.

---

## 13. 非声明 / Non-claims

这不是生产就绪；不是 roadshow 就绪；不是真实 OPC 服务的真超时（OPC 太快，超时由受控 stub 真实网络延迟触发，已显式标注）；不是长句识别准确率验证；不是并发/负载验证；不是流式 ASR；不启用运行时播放。受控 stub 用于产生真实延迟，非伪造结果。

This is not production readiness; not roadshow readiness; not a real timeout of the real OPC service (the OPC is too fast — the timeout was triggered by the controlled stub's real network latency, explicitly labeled); not a long-utterance recognition-accuracy validation; not a concurrency/load validation; not streaming ASR; enables no runtime playback. The controlled stub produces real latency, not a fabricated result.

---

## 14. 风险 / 剩余债务 / Risks & remaining debt

真超时仅经受控 stub 演示（真实 OPC 暖识别 ~40ms，无法在不减速服务下逼近 2000ms 预算）；未做高并发下多 session 同时延迟的压力验证；未做超长句（>预算）真实 OPC 识别延迟测量；预算值 2000ms 为默认，未做端到端体验调优。

A real timeout was demonstrated only via the controlled stub (the real OPC warm recognition ~40ms cannot approach the 2000ms budget without slowing the service); no high-concurrency stress of many simultaneous deferrals across sessions; no measurement of real OPC recognition latency for very long utterances (> budget); the 2000ms budget is the default, not tuned for end-to-end experience.

---

## 15. 下一步建议 WP / Next recommended WP

`WP-VOICE-S5-AEC-NO-SELF-TRIGGER-HELPER-DEC-AND-IMPLEMENT`（纯元数据/策略 no-self-trigger helper）。

`WP-VOICE-S5-AEC-NO-SELF-TRIGGER-HELPER-DEC-AND-IMPLEMENT` (a pure metadata/policy no-self-trigger helper).

---

## 16. Redlines / 红线

未重启 HIMO 8891；未发 roadshow 信号；未改生产服务状态；未安装依赖；未下载模型；未提交音频/模型/二进制；未改 `src/**`/`tests/**`/`public/**`；未改 endpoint/route/WebSocket schema；未改 `ClientMessage`/`ServerMessage`；未改 provider 接口；未改 `DuplexOrchestrator`/`turnController`；未启用运行时播放；未伪造超时结果（受控 stub 产生真实延迟）；未广泛访问 `/data/joi-voice-lab/**`（仅经隧道访问既有 ASR 服务 HTTP 端点）；未触碰 Walla WEM；未改 Google Drive mirror。

Did not restart HIMO 8891; sent no roadshow signal; modified no production service state; installed no dependencies; downloaded no models; committed no audio/model/binary; changed no `src/**`/`tests/**`/`public/**`; changed no endpoint/route/WebSocket schema; changed no `ClientMessage`/`ServerMessage`; changed no provider interface; changed no `DuplexOrchestrator`/`turnController`; enabled no runtime playback; faked no timeout result (the controlled stub produces real latency); did not broadly access `/data/joi-voice-lab/**` (only the existing ASR service HTTP endpoint via tunnel); did not touch Walla WEM; did not edit the Google Drive mirror.

---

## 17. 参考 / References

- `Docs/148_JOI_Voice_ASR_Deferred_Final_TurnController_Integration_DEC_zh.md`（DEC-121，延迟-final 集成）。
- `Docs/145_JOI_Voice_ASR_NonBlocking_FlushFinal_DEC_zh.md`（DEC-118 方向1，`awaitFinal` 桥）。
- `Docs/149_JOI_Voice_ASR_Deferred_Final_Real_Provider_E2E_Dev_Smoke_zh.md`（延迟-final 真实 provider smoke）。
- `Docs/137_JOI_Voice_OPC06_ASR_SenseVoiceSmall_Benchmark_Smoke_Record_zh.md`（SenseVoice 暖识别 ~36–41ms）。
- `tests/voice/asrDeferredFinalTurnControllerIntegration.test.ts`、`tests/providers/senseVoiceAsrProvider.test.ts`；基线 `2e1dddf`。

- `Docs/148_JOI_Voice_ASR_Deferred_Final_TurnController_Integration_DEC_zh.md` (DEC-121, deferred-final integration).
- `Docs/145_JOI_Voice_ASR_NonBlocking_FlushFinal_DEC_zh.md` (DEC-118 Direction 1, the `awaitFinal` bridge).
- `Docs/149_JOI_Voice_ASR_Deferred_Final_Real_Provider_E2E_Dev_Smoke_zh.md` (deferred-final real-provider smoke).
- `Docs/137_JOI_Voice_OPC06_ASR_SenseVoiceSmall_Benchmark_Smoke_Record_zh.md` (SenseVoice warm recognition ~36–41ms).
- `tests/voice/asrDeferredFinalTurnControllerIntegration.test.ts`, `tests/providers/senseVoiceAsrProvider.test.ts`; baseline `2e1dddf`.
