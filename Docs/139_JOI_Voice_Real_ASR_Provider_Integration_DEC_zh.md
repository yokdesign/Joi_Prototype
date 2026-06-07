# Doc 139 - JOI Voice Real ASR Provider Integration DEC / JOI 语音真实 ASR Provider 接入 DEC

Status: Operational - DEC-114 - Non-frozen src (no frozen path touched) - Dev-only, env-gated, Mock default
状态：Operational - DEC-114 - 非冻结 src（不触任何冻结路径）- dev-only、env-gated、Mock 默认

WP: `WP-VOICE-S1-ASR-PROVIDER-INTEGRATION-DEC-AND-IMPLEMENT`
DEC: `DEC-114`
Baseline: `564aa69 docs(voice): add voice runtime integration roadmap plan (WP-VOICE-RUNTIME-INTEGRATION-ROADMAP-PLAN-01)`
Execution side: Opus -> HIMO-KL-JOI（src）+ OPC 4×4090（ASR 服务）
Date: 2026-06-07（UTC+8）
Repo: `/home/agent/Joi_Prototype`
Decision class: DEC + minimal dev-only implementation; touches no frozen path; no frozen-exception ledger required
Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`

## 1. 背景 / Context

路线图 `Docs/138` S1。核源码确认：real 模式下 LLM 已真、TTS 已真（CosyVoice3 + artifact route，DEC-080），唯独 ASR 仍强制 `MockASRProvider`。候选 SenseVoiceSmall 已在 `Docs/137` 验证（中文短句准确、RTF≈0.025）。本 DEC 把真实 ASR 作为 env-gated、dev-only、可回退的 provider 接入。

Roadmap `Docs/138` stage S1. Verified against source: in real mode the LLM and TTS are real (CosyVoice3 + artifact route, DEC-080) while ASR stays forced to `MockASRProvider`. The candidate SenseVoiceSmall was validated in `Docs/137` (accurate short Chinese, RTF≈0.025). This DEC integrates a real ASR as an env-gated, dev-only, reversible provider.

## 2. 关键约束:flushFinal 同步 / Key Constraint: synchronous flushFinal

`turnController.ingestAudio`（`src/orchestrator/turnController.ts`）同步调用 `this.asr.pushFrame(...)` 与 `this.asr.flushFinal(...)`，且 `StreamingASRProvider`（`src/providers/interfaces.ts`）**绝对冻结**、不可改为 async。因此真实 ASR 只能在 `flushFinal` 内做**同步**识别。采用整段缓冲 + flushFinal 内**同步阻塞** HTTP（`execFileSync` curl 调 OPC 服务）。明确为 dev-only 单会话 smoke 限制；阻塞 event loop 不适合生产，生产级 streaming/异步留待 S2+。

`turnController.ingestAudio` calls `this.asr.pushFrame(...)` and `this.asr.flushFinal(...)` synchronously, and `StreamingASRProvider` is absolutely frozen and cannot become async. So real ASR must recognize synchronously inside `flushFinal`: whole-utterance buffering plus a synchronous-blocking HTTP call (`execFileSync` curl to the OPC service). This is explicitly a dev-only single-session smoke limitation; blocking the event loop is unfit for production, and production streaming/async is deferred to S2+.

## 3. 决策与边界 / Decision and Boundary

授权（仅以下，全部非冻结）/ Authorized (only the following, all non-frozen):

- 新增 `src/providers/senseVoiceAsrProvider.ts`：实现既有 `StreamingASRProvider`（pushFrame 缓冲 / flushFinal 识别 / reset 清空），识别函数 `recognizer` 可注入；默认实现 = 同步 HTTP（execFileSync curl）调 OPC SenseVoiceSmall 服务；HIMO 侧 strip SenseVoice 情绪/事件标签。
- 改 `src/providers/providerFactory.ts`（非冻结）：新增 `resolveAsrProvider()`，由 `ASR_PROVIDER=sensevoice` + `JOI_SENSEVOICE_ASR_ENABLED=true` 双开关激活，否则默认 `MockASRProvider`。
- 新增 `tests/providers/senseVoiceAsrProvider.test.ts`，扩 `tests/providers/providerFactory.test.ts`。
- env 键（`ASR_PROVIDER` / `JOI_SENSEVOICE_ASR_ENABLED` / `SENSEVOICE_ASR_BASE_URL` / `SENSEVOICE_ASR_ENDPOINT_PATH` / `SENSEVOICE_ASR_SAMPLE_RATE` / `SENSEVOICE_ASR_TIMEOUT_MS`）记录于本文与 `providerFactory`/provider JSDoc；因 gate forbidden-file 守卫禁止 `.env.*` 改动，**不**写入 `.env.example`。
- OPC：SenseVoiceSmall HTTP 服务（`/data/joi-voice-lab/**`，不入 Git）。

## 4. Frozen-path impact

**无**。`src/providers/` 目录非冻结；仅 `src/providers/interfaces.ts` 永久冻结且本 DEC 不改它；`src/orchestrator/`、`src/types.ts`、`src/contracts/`、`src/routing/`、`src/duplex/` 均不改。**不需要 frozen-exception ledger**。

**None.** The `src/providers/` directory is not frozen; only `src/providers/interfaces.ts` is permanently frozen and is not changed here; `src/orchestrator/`, `src/types.ts`, `src/contracts/`, `src/routing/`, `src/duplex/` are untouched. **No frozen-exception ledger is required.**

## 5. 非声明 / Non-claims

不改接口 / `src/types.ts` / `DuplexOrchestrator` / WebSocket schema / `ServerMessage` / `ClientMessage` / endpoint / routing / duplex；不接 Unity；不开 roadshow 默认（默认 Mock）；不实现 streaming ASR（同步阻塞、dev-only）；不改 TTS / micro-response / playback / mixer / AEC；不向 Git 提交音频/模型/二进制；OPC 服务实体留 `/data/joi-voice-lab/**`；不触 Walla WEM / Google Drive mirror / roadshow signal / HIMO 8891 restart。

Changes no interface / `src/types.ts` / `DuplexOrchestrator` / WebSocket schema / `ServerMessage` / `ClientMessage` / endpoint / routing / duplex; no Unity; no roadshow default (Mock default); no streaming ASR (synchronous-blocking, dev-only); no TTS / micro-response / playback / mixer / AEC change; commits no audio/model/binary to Git; the OPC service stays under `/data/joi-voice-lab/**`; touches no Walla WEM / Google Drive mirror / roadshow signal / HIMO 8891 restart.

## 6. 验收 / Acceptance

- `ASR_PROVIDER` 未设或开关未开 → 行为与今天一致（MockASR）。
- 开关开启 → 真实 SenseVoiceSmall 经 OPC 服务返回 final transcript。
- 单测覆盖 buffer / flush / reset / tag-strip / 注入 recognizer / 回退。
- gate verify 全绿（build 0 error、tests pass、无冻结/禁止文件、无 secret）。

## 7. 参考 / References

- `DECISION_LOG.md` DEC-114
- `Docs/138`（路线图）/ `Docs/137`（ASR smoke）/ `Docs/132`（依赖）
- `src/providers/interfaces.ts`（既有 `StreamingASRProvider`，不改）、`src/providers/mockAsrProvider.ts`、`src/providers/providerFactory.ts`、`src/orchestrator/turnController.ts`
- `WORKING_ON.md` / `CHANGELOG.md`
