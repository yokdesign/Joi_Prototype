# Doc 140 - JOI Voice S3 Runtime End-to-End Real ASR→LLM→TTS Dev Smoke Record / JOI 语音 S3 运行时端到端真实 ASR→LLM→TTS dev smoke 记录

Status: Operational - Dev smoke record - NOT a DEC - docs-only (no src change) - dev-only single-turn
状态：Operational - dev smoke 记录 - 非 DEC - docs-only(不改 src)- dev-only 单 turn

WP: `WP-VOICE-S3-RUNTIME-E2E-DEV-SMOKE`
Roadmap: `Docs/138` S3（在 S1 = DEC-114 真实 ASR 接入之后）
Baseline: `e34e994 feat(voice): integrate real ASR provider (DEC-114, roadmap S1)`
Execution side: Opus -> HIMO-KL-JOI（runtime）+ OPC 4×4090（ASR 服务,隧道）+ OpenRouter（LLM/TTS）
Date: 2026-06-07（UTC+8）
Repo: `/home/agent/Joi_Prototype`
Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`

## 1. 目的 / Purpose

把 S1 的 provider 层证据升级为**运行时真值**:在真实 `DuplexOrchestrator` 里跑通一个完整 turn —— 真实 ASR(SenseVoiceSmall)→真实 LLM→真实 TTS,确认装配链(VAD→ASR→transcript_final→响应管线→LLM→TTS→turn_finished)端到端闭合。

Upgrade the S1 provider-level evidence to **runtime truth**: drive one complete turn through the real `DuplexOrchestrator` — real ASR (SenseVoiceSmall) → real LLM → real TTS — confirming the assembled chain (VAD → ASR → transcript_final → response pipeline → LLM → TTS → turn_finished) closes end-to-end.

## 2. 装配 / Setup

- Providers（经 `resolveProviders("real")`,DEC-114 + 既有 real 配置）:
  - ASR = `SenseVoiceAsrProvider`(真实),`ASR_PROVIDER=sensevoice` + `JOI_SENSEVOICE_ASR_ENABLED=true`,`SENSEVOICE_ASR_BASE_URL=http://127.0.0.1:18900`,经 SSH 隧道指向 OPC 常驻 SenseVoiceSmall 服务(cuda:1)。
  - LLM = `RealLLMProvider`,primary = `anthropic/claude-sonnet-4.5` @ `https://openrouter.ai/api/v1`,utility = `openai/gpt-4o-mini`(取自仓库既有 `.env`)。
  - TTS = 两趟:`MockTTSProvider` 与 `OpenRouterTtsProbeProvider`(真实 OpenRouter 路径)。
- 输入:一条已有合成 WAV `MRX-REA-001.wav`(文本「没关系。」,24000 Hz,纯合成、consent-safe)。
- 驱动:WAV 切 20ms 帧逐帧 `orchestrator.ingestAudio(...)`,尾部补 ~800ms 静音帧,以触发 dev preset VAD(`rmsThreshold=550`、`silenceMsToEnd=500`)的 speech_end → `flushFinal` → 真实 ASR 识别。
- harness 为一次性 dev 脚本(临时 `/tmp`,跑完即删,**不入 Git**;比照 S1 dev smoke 先例)。

## 3. 结果 / Result

| 维度 / Dimension | 观测 / Observation |
| --- | --- |
| Providers 实例 | `asr=SenseVoiceAsrProvider`,`llm=RealLLMProvider`,`tts=MockTTSProvider`/`OpenRouterTtsProbeProvider` |
| 真实 ASR text_final（深扫消息载荷） | **`["没关系。"]`**（runtime 内识别正确，与输入文本一致） |
| 真实 LLM assistantText | **「嗯。\n\n你现在还好吗？」**（对「没关系」的连贯、persona 一致回应） |
| `turn_finished.status` | **`completed`**（两趟均是） |
| `state_changed` 数 | 7（含 listening→thinking→speaking→listening 闭合链） |
| `tts_chunk` 数 | 3（mock 与 real TTS 两趟均产出） |
| 单 turn 墙钟 | ~数秒（含真实 LLM 调用；ASR flushFinal 同步阻塞 ~0.6s） |

两趟(mock TTS / real OpenRouter TTS)均 `completed`,说明环路闭合**不依赖 TTS 厂商**;真实 TTS provider 路径已被走通(turn 正常收尾)。

## 4. 结论 / Conclusion

S1 接入在真实运行时成立:真实 ASR 文本正确流入 orchestrator,触发真实 LLM 产出连贯回复,turn 干净收尾。这是真实管线里 ASR→LLM→TTS 首次端到端跑通(此前仅 provider 层单测 + 一次隧道 smoke)。

## 5. 观察到的工程债 / Observed debt（供后续阶段排序）

- **ASR 同步阻塞(S1 已记)**:`flushFinal` 同步 HTTP 在 speech_end 时阻塞 event loop ~0.6s。单会话 dev smoke 无碍;多会话 / 生产需异步化(留待后续阶段,先有 S3 真值再动手)。
- **canonical 真实 TTS(CosyVoice)未常驻**:OPC 上 CosyVoice TTS(18897)当前未运行,本次真实 TTS 走 OpenRouter probe 路径;若要验证 DEC-080 的 CosyVoice artifact route,需另起 OPC CosyVoice 服务(独立 WP)。
- **VAD 为 RMS 基线**:用 dev preset RMSVAD 足以驱动单 turn;barge-in / 真实 VAD 质量是 S2 的范围。
- **未验证真实 TTS 音频字节**:本记录只断言「真实 TTS provider 路径走通 + turn completed」,未抓取/聆听真实 TTS 返回的音频字节真伪。

## 6. 非声明 / Non-claims

非 DEC;不改 `src/**` / `tests/**` / 接口 / 契约 / endpoint / WebSocket schema / `DuplexOrchestrator`;不接 Unity;不开 roadshow 默认;不向 Git 提交 harness / 音频 / 模型 / 二进制;不声明 barge-in / AEC / mixer / micro-response 可听播放已实现;不声明生产就绪(同步阻塞 ASR、单会话、单 turn);OPC 服务实体留 `/data/joi-voice-lab/**`;隧道为临时通道,跑完已回收。

Not a DEC; changes no `src/**` / `tests/**` / interface / contract / endpoint / WebSocket schema / `DuplexOrchestrator`; no Unity; no roadshow default; commits no harness / audio / model / binary to Git; claims no barge-in / AEC / mixer / micro-response audible playback implemented; claims no production readiness (synchronous-blocking ASR, single session, single turn); the OPC service stays under `/data/joi-voice-lab/**`; the tunnel was a temporary channel and has been recycled.

## 7. 下一步候选 / Next candidates

- **S2** 真实 VAD / barge-in 质量(本次用 RMS 基线已够驱动 turn,质量提升另算)。
- **S4** mixer/ducking DEC(通向 micro-response 可听)。
- **ASR 异步化**(还 S1 债)/ **正式 ASR benchmark**(扩样 + CER + 流式延迟)。
- 由 Owner 选定下一刀。

## 8. 参考 / References

- `Docs/138`（路线图）、`Docs/139` / `DECISION_LOG.md` DEC-114（S1）、`Docs/137`（ASR smoke）
- `src/orchestrator/duplexOrchestrator.ts`（`ingestAudio` / 构造 ProviderSet）、`src/orchestrator/turnController.ts`、`src/audio/vad.ts`、`src/config/phase1.ts`、`src/providers/providerFactory.ts`、`src/providers/senseVoiceAsrProvider.ts`
- `tests/orchestrator/e2eHappyPath.test.ts`（端到端驱动参考）
- `WORKING_ON.md` / `CHANGELOG.md`
