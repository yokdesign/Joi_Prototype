# Doc 141 - JOI Voice Canonical CosyVoice TTS Resident Verification + Port Reconciliation / JOI 语音 canonical CosyVoice TTS 常驻验真 + 端口对齐

Status: Operational - Verification + ops record - NOT a DEC - docs-only (no src change) - corrects Doc 140 misdiagnosis
状态：Operational - 验真 + ops 记录 - 非 DEC - docs-only(不改 src)- 更正 Doc 140 误判

WP: `WP-VOICE-CANONICAL-COSYVOICE-TTS-RESIDENT-VERIFY`
Baseline: `94ec178 docs(voice): record S3 runtime e2e real ASR->LLM->TTS dev smoke`
Execution side: Opus -> HIMO-KL-JOI（runtime）+ OPC 4×4090（CosyVoice 服务）+ OpenRouter（LLM）
Date: 2026-06-07（UTC+8）
Repo: `/home/agent/Joi_Prototype`
Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`

## 1. 背景 / Context

`Docs/140`(S3)记债"canonical CosyVoice TTS(OPC 18897)未常驻,真实 TTS 走 OpenRouter probe"。本 WP 核实后**更正**该记述:canonical CosyVoice 服务**一直常驻**,误判源于**端口错误**(查的 18897/18896/18898 都不是服务端口)。

`Docs/140` (S3) recorded a debt that "canonical CosyVoice TTS (OPC 18897) is not resident, so real TTS used the OpenRouter probe path". After verification this WP **corrects** that note: the canonical CosyVoice service has been **continuously resident**; the misdiagnosis came from a **wrong port** (18897/18896/18898 were all checked, none of which is the service port).

## 2. 事实 / Facts

- OPC CosyVoice 服务 = `joi-cosyvoice3-opc-a1`,绑 **127.0.0.1:8897**(run 脚本默认 `JOI_COSYVOICE3_SERVICE_PORT=8897`),`/health` 返回 `status:ready`、uptime ~5 天、引擎 `Fun-CosyVoice3-0.5B`、`sample_rate=24000`、canonical 参考音 `joi_canonical_ref_v1.wav`。
- 服务契约与 `src/providers/cosyVoiceTtsProvider.ts` **完全对齐**:`POST /synthesize` body `{text, request_id, speed}` → 返回 `audio/wav` 字节。
- 不匹配点:`CosyVoiceTtsProvider` 默认 `baseUrl=http://127.0.0.1:18897`,而服务在 **8897**。这是默认值与服务端口的差异,不是"服务未常驻"。
- 本地 `127.0.0.1:18897` 实际被另一个**正在运行的 node(HIMO Joi runtime,`joi-phase1-prototype`)**占用,与 CosyVoice 无关(更坐实 18897 不是 cosy 端口)。

## 3. 运行时验真 / Runtime Verification

经隧道 `本地18899 → OPC8897`(canonical cosy)与 `本地18900 → OPC18900`(SenseVoice ASR),在真实 `DuplexOrchestrator`(`resolveProviders("real")`,`TTS_PROVIDER=cosyvoice` + `JOI_COSYVOICE_TTS_ENABLED=true` + `COSYVOICE_TTS_BASE_URL=http://127.0.0.1:18899`)跑一个完整 turn,输入合成 WAV「没关系。」:

| 维度 / Dimension | 观测 / Observation |
| --- | --- |
| Providers | `asr=SenseVoiceAsrProvider`,`llm=RealLLMProvider`,`tts=CosyVoiceTtsProvider`（`providerVersion=cosyvoice3-opc-a2-v1`） |
| 真实 ASR text_final | `["没关系。"]` |
| 真实 LLM assistantText | 「嗯。\n\n你现在还好吗？」 |
| CosyVoice 合成 | `[CosyVoiceTTS] completed: 111404 audio bytes`（命中真实服务，非文本回退） |
| **真实 CosyVoice artifact** | 写出 `<root>/ta-cosy/<turn>.wav`，**111404 bytes**，合法 RIFF/WAVE |
| `turn_finished.status` | `completed` |
| `tts_chunk` / `state_changed` | 3 / 7（闭合链） |

结论:**真实 canonical 链 ASR(SenseVoice)→ LLM(claude-sonnet-4.5)→ TTS(CosyVoice3-0.5B)在 runtime 端到端跑通,且产出真实 CosyVoice WAV artifact**。`Docs/140` 的"未常驻"记述据此更正为"端口误判;canonical CosyVoice 一直常驻"。

## 4. 端口对齐建议 / Port Reconciliation（不在本 WP 改 src）

- canonical CosyVoice 服务端口 = **8897**;runtime 要命中它,须设 `COSYVOICE_TTS_BASE_URL` 指向 8897(直连或经隧道映射),不要依赖 provider 默认 18897。
- `CosyVoiceTtsProvider` 默认 `18897` 与服务 `8897` 的差异是一个潜在 footgun;是否把 provider 默认改为 8897(非冻结、单文件改动)留作独立小 WP / 由 Owner 定,本 WP 不改 src。

> **更新(`WP-VOICE-COSYVOICE-TTS-DEFAULT-PORT-RECONCILE`,非 DEC,Owner 已批):** 上述 footgun 已在跟进提交中修复——`src/providers/cosyVoiceTtsProvider.ts` 默认 `baseUrl` 改为 `http://127.0.0.1:8897`(对齐 canonical 服务端口);`providerFactory.ts` 在选用 cosyvoice 时于构造期打印解析后的 `target=<baseUrl><endpoint>`(boot 可见,误配不再仅以 per-call 回退 warn 暴露);新增单测断言默认端口=8897。env `COSYVOICE_TTS_BASE_URL` 仍优先,隧道/远端部署须显式设置。

## 5. 非声明 / Non-claims

非 DEC;不改 `src/**` / `tests/**` / 接口 / 契约 / endpoint / WebSocket schema / `DuplexOrchestrator`;不接 Unity;不开 roadshow 默认;不向 Git 提交 harness / 音频 / 模型 / 二进制(artifact 落临时目录,跑完即删);不声明 micro-response 可听 / barge-in / AEC / mixer 已实现;不声明生产就绪;OPC 服务实体留 `/data/joi-voice-lab/**`;不触本地 18897 node 进程;隧道为临时通道。

## 6. 参考 / References

- `Docs/140`（S3 记录，"未常驻"于此更正）、`Docs/139` / DEC-114（S1）、`DECISION_LOG.md` DEC-080（artifact route）
- `src/providers/cosyVoiceTtsProvider.ts`、`src/providers/providerFactory.ts`、`src/voice/mainVoiceAudioArtifactWrapper.ts`
- OPC `/data/joi-voice-lab/services/cosyvoice3-http/`（服务 + run 脚本，不入 Git）
- `WORKING_ON.md` / `CHANGELOG.md`
