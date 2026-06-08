# Doc 149 — JOI 语音 ASR 延迟 final 真实 provider 端到端 dev smoke 记录

# Doc 149 — JOI Voice ASR Deferred-Final Real-Provider End-to-End Dev Smoke Record

> 文档类型：operational dev smoke 记录（docs-only，非 DEC，无代码实现）。
> Document type: operational dev smoke record (docs-only, not a DEC, no code implementation).

---

## 1. 标题 / Title

WP-VOICE-ASR-DEFERRED-FINAL-REAL-PROVIDER-E2E-DEV-SMOKE。

本记录验证真实 SenseVoice 异步 ASR final 通过 `turnController` 延迟-final 集成进入活动 turn。

This record verifies that the real SenseVoice async ASR final is consumed by the active turn through the `turnController` deferred-final integration.

---

## 2. 状态 / Status

COMPLETED（已完成）。

一个受控真实 provider turn 成功证明：真实 SenseVoice 异步 ASR final → `turnController` 延迟-final 集成 → 活动 turn `text_final` → 真实 LLM → 真实 CosyVoice3 TTS → `turn_finished=completed`。

One controlled real-provider turn succeeded, proving: real SenseVoice async ASR final → `turnController` deferred-final integration → active turn `text_final` → real LLM → real CosyVoice3 TTS → `turn_finished=completed`.

本 smoke 验证延迟 ASR final 的运行时消费。本 smoke 仅限 dev。本 smoke 不声明生产就绪。本 smoke 不启用运行时 micro-response 播放。未向 Git 提交任何音频/模型/二进制。

This smoke verifies runtime consumption of deferred ASR final. This is dev-only. This does not claim production readiness. This does not enable runtime micro-response playback. No audio/model/binary was committed to Git.

---

## 3. 执行上下文 / Execution context

执行侧：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI（runtime）+ OPC 4×4090（SenseVoice ASR + CosyVoice3 TTS 服务，经临时隧道）+ OpenRouter（真实 LLM）。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI (runtime) + OPC 4×4090 (SenseVoice ASR + CosyVoice3 TTS services via temporary tunnels) + OpenRouter (real LLM).

Canonical 源：HIMO-KL-JOI `/home/agent/Joi_Prototype`。

Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`.

---

## 4. 基线 / Baseline

`b65b295 feat(voice): consume deferred ASR final in turn controller`（`origin/main`）。

`b65b295 feat(voice): consume deferred ASR final in turn controller` (`origin/main`).

链条：`cd33ba1`（SenseVoice 非阻塞异步 fetch，`flushFinal` 返回 best-effort pending/empty，真实 final 经 `awaitFinal` 暴露）→ `fc5859d`（DEC-121 授权 turnController 集成 + 精确冻结 ledger）→ `b65b295`（turnController 经有界非阻塞跨帧终结消费延迟 final）。

Chain: `cd33ba1` (SenseVoice non-blocking async fetch; `flushFinal` returns best-effort pending/empty; the true final is exposed via `awaitFinal`) → `fc5859d` (DEC-121 authorizing the turnController integration + exact frozen ledger) → `b65b295` (turnController consumes the deferred final via bounded non-blocking cross-frame finalization).

---

## 5. 范围 / Scope

operational dev smoke + docs-only 记录；不实现新运行时特性；不改 `src/**`/`tests/**`/`public/**`；不改 endpoint/route/WebSocket schema/契约/`DuplexOrchestrator`/`turnController`/provider 接口。

Operational dev smoke + docs-only record; implements no new runtime feature; changes no `src/**`/`tests/**`/`public/**`; changes no endpoint/route/WebSocket schema/contract/`DuplexOrchestrator`/`turnController`/provider interface.

---

## 6. 目标 / Objective

跑一个受控真实 provider turn，收集证据证明：(1) ASR 是真实 SenseVoice 而非 Mock；(2) ASR 走异步延迟-final 桥；(3) 活动 turn 收到真实 ASR final 文本；(4) `text_final` 不是此前的 best-effort 空回退；(5) 收到真实 final 后 turn 推进到 LLM；(6) turn 完成；(7) 不涉及运行时 schema/契约变更；(8) 不提交音频/模型/二进制；(9) 任何临时产物留在 Git 外并删除/明确记为临时。

Run one controlled real-provider turn and collect evidence that: (1) ASR is real SenseVoice, not Mock; (2) ASR uses the async deferred-final bridge; (3) the active turn receives the real ASR final text; (4) `text_final` is not the previous best-effort empty fallback; (5) the turn proceeds to LLM after the real final; (6) the turn completes; (7) no runtime schema/contract changes are involved; (8) no audio/model/binary is committed; (9) any temporary artifact is kept outside Git and deleted / explicitly documented as temporary.

---

## 7. 为什么需要这个 smoke / Why this smoke is needed

在 Direction 2（`b65b295`）之前，真实异步 SenseVoice final 存在于 provider 的 per-turn holder，但不会进入活动 turn——`turnController` 仅同步消费 `flushFinal` 的返回（异步 recognizer 下该返回为 `is_final=false` 空 best-effort）。因此真实 ASR 文本无法到达 LLM，本回合实际以空文本驱动。

Before Direction 2 (`b65b295`), the real async SenseVoice final lived in the provider's per-turn holder but did not enter the active turn — `turnController` consumed only `flushFinal`'s synchronous return (which, for an async recognizer, is an `is_final=false` empty best-effort). So the real ASR text could not reach the LLM and the turn was effectively driven by empty text.

`b65b295` 之后，活动 turn 应在有界超时内拿到真实 ASR final。本 smoke 用真实 provider 证明该修复在运行时确实生效，而不仅是单元测试中的注入假 provider。

After `b65b295`, the active turn should receive the real ASR final within a bounded timeout. This smoke proves the fix actually works at runtime with real providers, not only with an injected fake provider in unit tests.

---

## 8. Preflight 状态 / Preflight state

`HEAD=b65b295`（= `origin/main`）；工作树干净，仅有已知未跟踪的 Walla WEM 报告（位于 `Docs/Manus_Reports/`，未读/未加/未改/未删/未清/未 stash）。无其他脏文件。无活动隧道/终端。

`HEAD=b65b295` (= `origin/main`); working tree clean except the known untracked Walla WEM report (under `Docs/Manus_Reports/`, not read/added/modified/deleted/cleaned/stashed). No other dirty files. No pre-existing tunnels/terminals.

---

## 9. 服务 / 隧道设置 / Service & tunnel setup

OPC 经 `tools/voice-lab/opc_readiness_check.sh` 记录的连接信息（`root@111.47.157.18:61268`，key `~/.ssh/opc/himo_to_opc_4x4090_ed25519`）可达。两条临时 SSH 本地转发：本地 `18900 → OPC 18900`（SenseVoice ASR）、本地 `18899 → OPC 8897`（CosyVoice3 TTS）。避开本地 `18897`（被运行中的 HIMO Joi runtime node 进程占用，未触碰）。

OPC is reachable via the connection info recorded in `tools/voice-lab/opc_readiness_check.sh` (`root@111.47.157.18:61268`, key `~/.ssh/opc/himo_to_opc_4x4090_ed25519`). Two temporary SSH local forwards: local `18900 → OPC 18900` (SenseVoice ASR) and local `18899 → OPC 8897` (CosyVoice3 TTS). Local `18897` was avoided (held by the running HIMO Joi runtime node process, untouched).

服务健康（经隧道 / 直连均核实）：ASR `GET /health` → `{"status":"ok","model":"iic/SenseVoiceSmall","device":"cuda:1"}`；TTS `GET /health` → `{"ok":true,"service":"joi-cosyvoice3-opc-a1","status":"ready","sample_rate":24000,...}`。

Service health (verified via tunnel / direct): ASR `GET /health` → `{"status":"ok","model":"iic/SenseVoiceSmall","device":"cuda:1"}`; TTS `GET /health` → `{"ok":true,"service":"joi-cosyvoice3-opc-a1","status":"ready","sample_rate":24000,...}`.

---

## 10. Env gates / 环境开关

```
ASR_PROVIDER=sensevoice
JOI_SENSEVOICE_ASR_ENABLED=true
SENSEVOICE_ASR_BASE_URL=http://127.0.0.1:18900
SENSEVOICE_ASR_SAMPLE_RATE=24000
TTS_PROVIDER=cosyvoice
JOI_COSYVOICE_TTS_ENABLED=true
COSYVOICE_TTS_BASE_URL=http://127.0.0.1:18899
# 真实 LLM 凭据从仓库 .env 读取（OPENAI_API_KEY / OPENROUTER_API_KEY / LLM_MODEL 等）
```

真实 LLM 经 `resolveProviders("real")` 装配（primary `anthropic/claude-sonnet-4.5` @ OpenRouter，utility `openai/gpt-4o-mini`）。

The real LLM is wired through `resolveProviders("real")` (primary `anthropic/claude-sonnet-4.5` @ OpenRouter, utility `openai/gpt-4o-mini`).

---

## 11. 输入音频 / 文本来源 / Input audio & text source

文本：`没关系。`（与既往 dev smoke 一致：短、已知识别行为、无新增内容风险）。

Text: `没关系。` (consistent with prior dev smoke: short, known recognition behavior, no new content-risk).

输入 WAV 由 canonical CosyVoice3 服务现场合成（`POST /synthesize`，24000 Hz mono PCM16，69164 bytes），写入临时文件 `/tmp/joi_asr_smoke_input.wav`，smoke 后删除。未读取 `/data` 下任何真实音频资产。

The input WAV was synthesized on the fly by the canonical CosyVoice3 service (`POST /synthesize`, 24000 Hz mono PCM16, 69164 bytes), written to the temporary file `/tmp/joi_asr_smoke_input.wav`, and deleted after the smoke. No real audio asset under `/data` was read.

---

## 12. Provider 链 / Provider chain

```
asr_provider_class   = SenseVoiceAsrProvider
asr_provider_version = sensevoice-asr-provider-v2-nonblocking
llm_provider_class   = RealLLMProvider (anthropic/claude-sonnet-4.5 @ openrouter)
tts_provider_class   = CosyVoiceTtsProvider (target http://127.0.0.1:18899/synthesize → OPC 8897)
```

输入 WAV 被切成 20ms 帧（24000 Hz → 480 samples/帧），按实时节奏（每帧 await ~20ms）喂入真实 `DuplexOrchestrator.ingestAudio`，使后台异步 ASR fetch 与 `awaitFinal` 可在帧间完成。

The input WAV was sliced into 20ms frames (24000 Hz → 480 samples/frame) and fed at real-time pacing (await ~20ms per frame) into the real `DuplexOrchestrator.ingestAudio`, so the background async ASR fetch and `awaitFinal` could complete between frames.

---

## 13. 观察到的 ASR 结果 / Observed ASR result

真实 SenseVoice 识别结果：`没关系。`（与输入文本逐字一致）。

Real SenseVoice recognition result: `没关系。` (character-for-character identical to the input text).

`speech_ended` 事件 payload `text_final="没关系。"`；会话记录中本回合 `transcript.text_final="没关系。"`、`is_final=true`。

The `speech_ended` event payload `text_final="没关系。"`; in the session record the turn's `transcript.text_final="没关系。"`, `is_final=true`.

---

## 14. 活动 turn 消费真实延迟 final 的证据 / Evidence the active turn consumed the real deferred final

关键架构事实：异步 recognizer 下 `SenseVoiceAsrProvider.flushFinal` 返回 `is_final=false` 的空 best-effort，真实 final 只经非接口 `awaitFinal(sessionId,turnId,timeoutMs?)` 暴露。因此活动 turn 中出现非空 `text_final` 的唯一路径，就是 `b65b295` 在 `turnController` 中实现的延迟-final（`awaitFinal`）消费。

Key architectural fact: for an async recognizer, `SenseVoiceAsrProvider.flushFinal` returns an `is_final=false` empty best-effort, and the true final is exposed only through the non-interface `awaitFinal(sessionId, turnId, timeoutMs?)`. Therefore the only path by which a non-empty `text_final` can appear in the active turn is the deferred-final (`awaitFinal`) consumption implemented by `b65b295` in `turnController`.

观察结果：`speech_ended_text_final="没关系。"` 且 `last_turn_text_final="没关系。"`（非空、非 best-effort 回退），并据此驱动了真实 LLM 的上下文化回复。`fallback_avoided = YES`。由此推断（架构 + 非空 final 共同佐证）`awaitFinal` 延迟路径确实被走通——这正是修复前不成立、修复后成立的差异点。

Observed: `speech_ended_text_final="没关系。"` and `last_turn_text_final="没关系。"` (non-empty, not the best-effort fallback), and this drove a contextual real-LLM reply. `fallback_avoided = YES`. From this it is inferred (corroborated by architecture + the non-empty final) that the `awaitFinal` deferred path was indeed exercised — exactly the difference that did not hold before the fix and holds after it.

> 说明：`awaitFinal` 的命中是“推断+架构佐证”，非源码内打点直接观测（本 WP 不改 `src/**`）。但由于异步 `flushFinal` 必返回空，非空活动-turn `text_final` 在 `b65b295` 代码下必然来自 `awaitFinal` 延迟桥。

> Note: the `awaitFinal` hit is "inferred + architecturally corroborated", not directly observed via in-source instrumentation (this WP does not modify `src/**`). But because async `flushFinal` necessarily returns empty, a non-empty active-turn `text_final` under the `b65b295` code must have come through the `awaitFinal` deferred bridge.

---

## 15. LLM 结果 / LLM result

真实 LLM（`RealLLMProvider`，primary `anthropic/claude-sonnet-4.5` @ OpenRouter）助手回复：`嗯。\n\n你现在还好吗？`（连贯、persona 一致，明显是对“没关系。”的上下文化回应，而非空文本驱动的退化输出）。

Real LLM (`RealLLMProvider`, primary `anthropic/claude-sonnet-4.5` @ OpenRouter) assistant reply: `嗯。\n\n你现在还好吗？` (coherent, persona-consistent, clearly a contextual response to "没关系。", not a degenerate output driven by empty text).

---

## 16. TTS 结果 / TTS result

真实 canonical CosyVoice3（`CosyVoiceTtsProvider` → OPC `8897`）：`[CosyVoiceTTS] completed: 119084 audio bytes`（命中真实服务，非文本-chunk 回退）。本回合 3 个 `tts_chunk`，`turn_finished.status=completed`。

Real canonical CosyVoice3 (`CosyVoiceTtsProvider` → OPC `8897`): `[CosyVoiceTTS] completed: 119084 audio bytes` (hit the real service, not the text-chunk fallback). The turn produced 3 `tts_chunk`, `turn_finished.status=completed`.

TTS 非本 WP 的主证明对象；本 WP 主证明是延迟 ASR final 进入活动 turn。TTS 走 canonical CosyVoice3 路径，已记录清楚。

TTS is not the primary proof of this WP; the primary proof is the deferred ASR final entering the active turn. TTS used the canonical CosyVoice3 path, recorded clearly.

---

## 17. 时序观察 / Timing observations

运行 1（完整链）相对时间（`t0`=首帧）：`speech_started≈706ms` → `speech_ended（已携带真实 final "没关系。"）≈2237ms` → `thinking≈2236ms` → `fallback（cloud_delay）≈2502ms` → `speaking≈4328ms` → `turn_finished≈6521ms`；总计 ~6.5s。

Run 1 (full chain) relative times (`t0` = first frame): `speech_started≈706ms` → `speech_ended (already carrying the real final "没关系。")≈2237ms` → `thinking≈2236ms` → `fallback (cloud_delay)≈2502ms` → `speaking≈4328ms` → `turn_finished≈6521ms`; total ~6.5s.

延迟-final 等待时长：在本设计中 `speech_ended` 事件与 `transcript_final` 一起只在“延迟终结”那一帧发出，因此该事件本身已携带真实 final——延迟等待发生在事件之前。由于 SenseVoice 暖识别极快（Doc 137 实测 warm ~36–41ms），在 VAD 判定 speech_end（静音 ~500ms 后）时 `awaitFinal` 早已 resolve，观测到的额外延迟在 1–2 个 20ms 帧量级，远低于 2000ms 有界预算。消息级扫描粒度无法更细地测“speech_end→final”，此处如实标注。

Deferred-final wait duration: in this design the `speech_ended` event is emitted together with `transcript_final` only on the "deferred-finalize" frame, so the event itself already carries the real final — the deferred wait happened before the event. Because SenseVoice warm recognition is very fast (Doc 137 measured warm ~36–41ms), by the time VAD declared speech_end (after ~500ms silence) `awaitFinal` had already resolved, so the observed added latency was on the order of 1–2 of the 20ms frames, far below the 2000ms bounded budget. Message-scan granularity cannot measure "speech_end→final" more finely; noted honestly here.

运行 2（复现）：再次得到 `last_turn_text_final="没关系。"` 与 `speech_ended_text_final="没关系。"`，证明 ASR-final 进入活动 turn 可复现；该次下游 LLM 因 OpenRouter 云端延迟波动未在静音窗口内完成（环境因素，与 Direction 2 无关）。

Run 2 (reproducibility): again produced `last_turn_text_final="没关系。"` and `speech_ended_text_final="没关系。"`, proving the ASR-final entry into the active turn is reproducible; in that run the downstream LLM did not complete within the silence window due to OpenRouter cloud latency variance (environmental, unrelated to Direction 2).

---

## 18. 清理 / Cleanup

删除临时输入 WAV `/tmp/joi_asr_smoke_input.wav`、临时 harness `/tmp/joi_asr_smoke_harness.mjs` 及临时日志 `/tmp/joi_asr_smoke_run*.log`；终止临时 SSH 隧道进程；未向仓库写入任何音频/二进制；`dist/` 为本地构建产物（gitignore，不提交）。

Deleted the temporary input WAV `/tmp/joi_asr_smoke_input.wav`, the temporary harness `/tmp/joi_asr_smoke_harness.mjs`, and the temporary logs `/tmp/joi_asr_smoke_run*.log`; terminated the temporary SSH tunnel process; wrote no audio/binary into the repo; `dist/` is a local build artifact (gitignored, not committed).

---

## 19. 非声明 / Non-claims

这不是生产就绪；不是流式 ASR；不是多会话负载验证；不是 roadshow 就绪；不是 micro-response 运行时播放；不是 AEC/no-self-trigger 证明；不是 client-visible audio 契约实现。这是一个 dev smoke。

This is not production readiness; not streaming ASR; not multi-session load validation; not roadshow readiness; not micro-response runtime playback; not an AEC/no-self-trigger proof; not a client-visible audio contract implementation. This is a dev smoke.

本 smoke 仅限 dev。本 smoke 不声明生产就绪。本 smoke 不启用运行时 micro-response 播放。未向 Git 提交任何音频/模型/二进制。

This is dev-only. This does not claim production readiness. This does not enable runtime micro-response playback. No audio/model/binary was committed to Git.

---

## 20. 风险 / 剩余债务 / Risks & remaining debt

单会话、单 turn、单短句；未做并发/长句/噪声/远场/真人语音验证。下游真实 LLM 经云端（OpenRouter），延迟波动较大（运行 2 即受此影响），与 ASR 延迟-final 修复无关，但影响端到端总时长的确定性。VAD 为 RMS 自适应基线；流式 ASR、barge-in 质量、AEC/no-self-trigger、mixer/ducking、micro-response 可听播放仍未实现。

Single session, single turn, single short phrase; no concurrency / long-sentence / noise / far-field / real-human validation. The downstream real LLM goes through the cloud (OpenRouter) with notable latency variance (run 2 was affected by this), unrelated to the ASR deferred-final fix but affecting the determinism of total end-to-end time. The VAD is the RMS adaptive baseline; streaming ASR, barge-in quality, AEC/no-self-trigger, mixer/ducking, and micro-response audible playback remain unimplemented.

---

## 21. 下一步建议 WP / Next recommended WP

`WP-VOICE-S2-REAL-VAD-BARGE-IN-RUNTIME-SMOKE`（用真实 ASR + 自适应 VAD 验证 barge-in 链路），或 `WP-VOICE-ASR-DEFERRED-FINAL-LONG-UTTERANCE-AND-TIMEOUT-FALLBACK-SMOKE`（验证长句识别延迟接近预算时的有界超时回退行为）。两者均为 Owner kickoff + OPC 隧道。

`WP-VOICE-S2-REAL-VAD-BARGE-IN-RUNTIME-SMOKE` (validate the barge-in chain with real ASR + adaptive VAD), or `WP-VOICE-ASR-DEFERRED-FINAL-LONG-UTTERANCE-AND-TIMEOUT-FALLBACK-SMOKE` (validate the bounded-timeout fallback when long-utterance recognition latency approaches the budget). Both require Owner kickoff + OPC tunnel.

---

## 22. Redlines / 红线

未重启 HIMO 8891；未发 roadshow 信号；未改生产服务状态；未安装依赖；未下载模型；未提交音频/模型/二进制；未改 `src/**`/`tests/**`/`public/**`；未改 endpoint/route/WebSocket schema；未改 `ClientMessage`/`ServerMessage`；未改 provider 接口；未改 `DuplexOrchestrator`/`turnController`；未广泛访问 `/data/joi-voice-lab/**`（仅经隧道访问既有服务 HTTP 端点，未浏览模型/资产目录，未读取 `/data` 真实音频）；未触碰 Walla WEM；未改 Google Drive mirror。

Did not restart HIMO 8891; sent no roadshow signal; modified no production service state; installed no dependencies; downloaded no models; committed no audio/model/binary; changed no `src/**`/`tests/**`/`public/**`; changed no endpoint/route/WebSocket schema; changed no `ClientMessage`/`ServerMessage`; changed no provider interface; changed no `DuplexOrchestrator`/`turnController`; did not broadly access `/data/joi-voice-lab/**` (only the existing services' HTTP endpoints via tunnel; did not browse model/asset directories; did not read real audio from `/data`); did not touch Walla WEM; did not edit the Google Drive mirror.

---

## 23. 参考 / References

- `Docs/145_JOI_Voice_ASR_Async_Non_Blocking_Flush_DEC_zh.md`（DEC-118 方向1，非阻塞 `flushFinal` + `awaitFinal` 桥）。
- `Docs/148_JOI_Voice_ASR_Deferred_Final_TurnController_Integration_DEC_zh.md`（DEC-121，授权 turnController 集成）。
- `Docs/140_JOI_Voice_S3_Runtime_E2E_Real_ASR_LLM_TTS_Dev_Smoke_Record_zh.md`（S3 首个真实 ASR→LLM→TTS dev smoke）。
- `Docs/141_JOI_Voice_Canonical_CosyVoice_TTS_Resident_Verification_And_Port_Reconciliation_zh.md`（canonical CosyVoice3 OPC 8897 常驻核实）。
- 提交 `cd33ba1` / `fc5859d` / `b65b295`；`scripts/gate/frozen-exceptions/DEC-121_ASR_DEFERRED_FINAL_TURNCONTROLLER_INTEGRATION.txt`。

- `Docs/145_JOI_Voice_ASR_Async_Non_Blocking_Flush_DEC_zh.md` (DEC-118 Direction 1, non-blocking `flushFinal` + `awaitFinal` bridge).
- `Docs/148_JOI_Voice_ASR_Deferred_Final_TurnController_Integration_DEC_zh.md` (DEC-121, authorizing the turnController integration).
- `Docs/140_JOI_Voice_S3_Runtime_E2E_Real_ASR_LLM_TTS_Dev_Smoke_Record_zh.md` (the S3 first real ASR→LLM→TTS dev smoke).
- `Docs/141_JOI_Voice_Canonical_CosyVoice_TTS_Resident_Verification_And_Port_Reconciliation_zh.md` (canonical CosyVoice3 OPC 8897 residency verification).
- Commits `cd33ba1` / `fc5859d` / `b65b295`; `scripts/gate/frozen-exceptions/DEC-121_ASR_DEFERRED_FINAL_TURNCONTROLLER_INTEGRATION.txt`.
