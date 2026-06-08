# Doc 145 — JOI 语音 ASR 非阻塞 flushFinal 边界 DEC / JOI Voice ASR Non-blocking flushFinal DEC

本文件镜像 `DECISION_LOG.md` 中的 **DEC-118**,对应工作包 `WP-VOICE-ASR-ASYNC-NON-BLOCKING-FLUSH-DEC`。
This document mirrors **DEC-118** in `DECISION_LOG.md`, for the work package `WP-VOICE-ASR-ASYNC-NON-BLOCKING-FLUSH-DEC`.

本 DEC 为 **DEC-first / docs-only**:裁定非阻塞设计方向与冻结约束,**不实现任何 async/worker/fetch 改造**,不改 `src/**` / `tests/**` / `public/**`,不动 OPC/TTS。
This DEC is **DEC-first / docs-only**: it adjudicates the non-blocking design direction and frozen constraints, **implements no async/worker/fetch change**, touches no `src/**` / `tests/**` / `public/**`, and touches no OPC/TTS.

Baseline: `68a2952`
Roadmap: `Docs/138`（S1 技术债:ASR 异步化）
Execution side: Opus -> HIMO-KL-JOI（docs-only）
Date: 2026-06-07（UTC+8）

## 背景 / Background

DEC-114(S1)接入的 `src/providers/senseVoiceAsrProvider.ts` 在 `flushFinal` 内做**同步阻塞** HTTP(`execFileSync` curl);`Docs/140`(S3)实测阻塞 ~0.6s。本 DEC 裁定如何消除该阻塞。
The `senseVoiceAsrProvider.ts` from DEC-114 (S1) does a **synchronous blocking** HTTP call (`execFileSync` curl) inside `flushFinal`; `Docs/140` (S3) measured ~0.6s. This DEC adjudicates how to remove that block.

## 问题 / Problem

Node 单事件循环:同步阻塞 `flushFinal` 在识别期间冻结**整个进程**——所有会话、VAD/barge-in 计时器、TTS/LLM 流式停摆 ~0.6s,伤害 turn-taking、并发与 barge-in 延迟(抵消 S2 的 barge-in 信号提升)。dev-only 单会话可接受,非生产姿态。
Node single event loop: a blocking `flushFinal` freezes the **whole process** during recognition — all sessions, VAD/barge-in timers, TTS/LLM streaming stall ~0.6s — hurting turn-taking, concurrency, and barge-in latency (offsetting the S2 gain). Acceptable for a dev-only single session; not a production posture.

## 冻结现状裁定 / Frozen facts（决定可行解空间）

| 路径 | 冻结级别 | 含义 |
| --- | --- | --- |
| `src/providers/interfaces.ts` `StreamingASRProvider`（`pushFrame`/`flushFinal`/`reset` 同步返回 `CurrentTurnTranscript`） | **PERMANENT_FROZEN**（永不可 allowlist） | **接口签名不可改 async**;异步方案必须落在接口签名之外 |
| `src/orchestrator/turnController.ts`（`ingestAudio` L187 同步消费 `flushFinal` 返回作 final，立即推进 turn） | FROZEN（非永久） | 改为接收异步 final 须独立 DEC + frozen-exception（先例 DEC-101/DEC-110 allowlist `duplexOrchestrator.ts`） |
| `src/providers/senseVoiceAsrProvider.ts`、`src/providers/`（目录） | 非冻结 | 可在此做非阻塞改造,无需 frozen-exception |

## 选项 / Options

- **Option A**：docs-only DEC,裁定非阻塞设计 + 冻结约束 + 实现前测试,不改 src。**采纳**。
  Option A: a docs-only DEC adjudicating the non-blocking design + frozen constraints + pre-implementation tests, changing no src. **Accepted.**
- **Option B**：DEC + 立即实现。**拒绝**——本 stage 要求 DEC-first,实现须独立验证 WP。
  Option B: DEC plus immediate implementation. **Rejected** — the stage requires DEC-first; implementation needs its own validated WP.
- **Option C**：把接口改 async。**拒绝**——`interfaces.ts` 永久冻结,不可能。
  Option C: make the interface async. **Rejected** — `interfaces.ts` is permanently frozen, impossible.

## 决策 / Decision（采纳 Option A，docs-only；以下为未来实现方向，本 WP 不实现）

### 方向 1（首选，最小冻结侵入）/ Direction 1 (preferred)
不改任何冻结路径,把真实 provider 识别移出事件循环:用 `node:worker_threads` 或**异步 `fetch`**(替换 `execFileSync`)在 `pushFrame` 流式期间发起识别,使 `flushFinal` 立即返回**非阻塞 best-effort** `CurrentTurnTranscript`;provider 内部用 per-turn promise/worker holder 跟踪在途。立即收益=**不再冻结事件循环**。因 turnController 同步消费 final,内容完整性取决于识别是否在 flushFinal 时就绪(流式)或方向 2 衔接。改动仅在非冻结 `src/providers/`。
Without touching any frozen path, move recognition off the event loop: `node:worker_threads` or async `fetch` (replacing `execFileSync`) started during `pushFrame` streaming so `flushFinal` returns a non-blocking best-effort transcript; a per-turn promise/worker holder tracks in-flight work. Immediate win = the event loop no longer freezes. Content-completeness depends on recognition being ready by flushFinal (streaming) or on Direction 2. Changes live only in non-frozen `src/providers/`.

### 方向 2（条件性，需 frozen-exception）/ Direction 2 (conditional)
若 best-effort sync 不足,另起独立 DEC + 对 `turnController.ts`(可能含 `duplexOrchestrator.ts`)精确 frozen-exception,经**非接口** callback/seam 把异步 final 交付 turn(绝不改冻结接口)。更重,推迟到方向 1 验证后评估。
If best-effort sync is insufficient, a separate DEC + a precise frozen-exception on `turnController.ts` (possibly `duplexOrchestrator.ts`) delivers the async final via a non-interface callback/seam (never changing the frozen interface). Heavier; deferred until Direction 1 is validated.

### mock/real 保持 / Mock/real preservation
`MockASRProvider` 保持同步即时(不改);仅 env-gated 真实 provider 获非阻塞改造;默认 Mock;`ASR_PROVIDER` 未设时行为与今天一致。
`MockASRProvider` stays synchronous/instant (unchanged); only the env-gated real provider changes; default Mock; identical behavior with `ASR_PROVIDER` unset.

### 实现前所需测试（规格）/ Required tests before implementation (spec)
`flushFinal` 极小时间预算内返回(并发 timer 识别期间按时触发=非阻塞);识别经所选 seam 仍得正确 final;注入 recognizer(确定性、不触网络);错误回退;`reset` 清在途;现有 ASR/provider/factory/turn 测试全绿。
`flushFinal` returns within a tiny budget (a concurrent timer fires on time during recognition = non-blocking); recognition still yields the correct final via the chosen seam; injected recognizer (deterministic, no network); error fallback; `reset` clears in-flight; all existing ASR/provider/factory/turn tests stay green.

## 红线 / Redlines

不改冻结接口签名(永久);无授权 WP 不实现 async;无 frozen-exception 不改 `turnController`/`duplexOrchestrator`;不破坏现有 ASR 测试;本 DEC 不动 OPC/TTS;不向 Git 提交音频/模型/二进制。
No change to the frozen interface signature (permanent); no async implementation without an authorized WP; no `turnController`/`duplexOrchestrator` change without a frozen-exception; no breaking existing ASR tests; this DEC touches no OPC/TTS; no audio/model/binary committed to Git.

## 非声明 / Non-claims

不改 DEC-114 边界或语义;不实现任何 async/worker/fetch 改造;不动 OPC/TTS/audio generation/`/data/joi-voice-lab/**`;不改 endpoint/WebSocket/schema/`ServerMessage`/`ClientMessage`;不开 roadshow 默认。
It changes no DEC-114 boundary or semantics; implements no async/worker/fetch change; touches no OPC/TTS/audio generation/`/data/joi-voice-lab/**`; changes no endpoint/WebSocket/schema/`ServerMessage`/`ClientMessage`; enables no roadshow default.

## 后续门 / Follow-up gates（DEC 与实现分离）

`WP-VOICE-ASR-NONBLOCKING-FLUSH-IMPLEMENT`(方向 1,非冻结 `src/providers/` 非阻塞识别 + 测试,须 Owner kickoff);条件性 `WP-VOICE-ASR-DEFERRED-FINAL-TURNCONTROLLER-FROZEN-EXCEPTION-DEC`(方向 2)。本 DEC 完成后不得自动进入实现。
`WP-VOICE-ASR-NONBLOCKING-FLUSH-IMPLEMENT` (Direction 1, non-blocking recognition + tests in non-frozen `src/providers/`, Owner kickoff); the conditional `WP-VOICE-ASR-DEFERRED-FINAL-TURNCONTROLLER-FROZEN-EXCEPTION-DEC` (Direction 2). After this DEC lands it must not auto-proceed to implementation.

## Acceptance Criteria / 验收标准

DEC-118 + 本文档落地于 baseline `68a2952`;blocking 债、冻结事实、选项、所选方向、mock/real 保持、实现前测试规格均写清且 docs-only;红线与 DEC-114/DEC-105 一致;`docs:check-bilingual` 与 `after:verify` 全绿。
DEC-118 and this document land on baseline `68a2952`; the blocking debt, frozen facts, options, chosen direction, mock/real preservation, and the pre-implementation test spec are written clearly and docs-only; redlines consistent with DEC-114/DEC-105; `docs:check-bilingual` and `after:verify` fully green.

## 实现落地 / Implementation landed（WP-VOICE-ASR-NONBLOCKING-FLUSH-IMPLEMENT）

方向 1 已实现于非冻结 `src/providers/senseVoiceAsrProvider.ts`,接口/`turnController` 均未改(方向 2 仍延后)。要点:
1. 默认 recognizer 由 `execFileSync` curl 改为**非阻塞异步 `fetch`**(`AbortController` 超时;错误/超时/非 200 安全回退空文本)。
2. `recognizer` 返回类型拓宽为 `Result | Promise<Result>`:**同步** recognizer 仍在 `flushFinal` 内联即返(legacy 行为逐字保留,因无 I/O 不阻塞);**异步** recognizer 下 `flushFinal` 立即返回**非阻塞 best-effort**(`is_final=false`、空文本),真实 final 在后台落入 per-turn holder。
3. 新增**非接口异步桥** `awaitFinal(sessionId, turnId, timeoutMs?)` 暴露真实 final(超时回退、不挂起);`turnController` 不消费它——异步 final 入 turn 仍属方向 2(独立 DEC + frozen-exception)。
4. `reset` 置 `aborted` 并删除 holder,使在途识别的迟到结果不再浮现;holder 以 FIFO 上限 64 防泄漏。
5. `MockASRProvider` 与默认 Mock 行为不变;`providerVersion` 升为 `sensevoice-asr-provider-v2-nonblocking`。

Direction 1 is implemented in the non-frozen `src/providers/senseVoiceAsrProvider.ts`; the interface and `turnController` are untouched (Direction 2 still deferred). Highlights:
1. The default recognizer moves from `execFileSync` curl to a **non-blocking async `fetch`** (`AbortController` timeout; safe empty-text fallback on error/timeout/non-200).
2. The `recognizer` return type widens to `Result | Promise<Result>`: a **synchronous** recognizer is still resolved inline inside `flushFinal` (legacy behavior preserved byte-for-byte, never blocking since it does no I/O); with an **asynchronous** recognizer `flushFinal` returns a **non-blocking best-effort** transcript immediately (`is_final=false`, empty text) and the true final lands in a per-turn holder in the background.
3. A new **non-interface async bridge** `awaitFinal(sessionId, turnId, timeoutMs?)` exposes the true final (timeout fallback, never hangs); `turnController` does not consume it — delivering the async final into the turn remains Direction 2 (separate DEC + frozen-exception).
4. `reset` sets `aborted` and drops the holder so a late in-flight result no longer surfaces; the holder is FIFO-bounded at 64 to prevent leaks.
5. `MockASRProvider` and the default Mock behavior are unchanged; `providerVersion` is bumped to `sensevoice-asr-provider-v2-nonblocking`.

测试 / Tests:`tests/providers/senseVoiceAsrProvider.test.ts` 新增异步覆盖(flush pending 非阻塞证明、`awaitFinal` 同步 recognizer 即返、超时不挂起、`reset` 中止在途、跨 turn 隔离、默认 `fetch` 解析真实响应、fetch 错误/非 200 回退);现有同步测试全部保留。`npm run build` 通过;`npm run test:unit` = 107 文件 / 2382 通过 / 2 跳过,无回归。
Tests: `tests/providers/senseVoiceAsrProvider.test.ts` adds async coverage (flush-pending non-blocking proof, `awaitFinal` immediate for a sync recognizer, no-hang timeout, `reset` invalidates in-flight, cross-turn isolation, default `fetch` response parsing, fetch error/non-200 fallback); all existing synchronous tests retained. `npm run build` passes; `npm run test:unit` = 107 files / 2382 passed / 2 skipped, no regression.

边界保持 / Boundaries held:未改 `interfaces.ts`/`types.ts`/WebSocket/endpoint/`public/**`/`DuplexOrchestrator`;未触 OPC/TTS/`/data/joi-voice-lab/**`;未提交音频/模型/二进制;无 runtime playback、无 roadshow 默认开启。
Boundaries held: no change to `interfaces.ts`/`types.ts`/WebSocket/endpoint/`public/**`/`DuplexOrchestrator`; no OPC/TTS/`/data/joi-voice-lab/**` touched; no audio/model/binary committed; no runtime playback, no roadshow default-on.

## 参考 / References

- `DECISION_LOG.md` DEC-118、DEC-114(S1 ASR)、DEC-105(playback 边界)
- `Docs/139`(DEC-114 镜像)、`Docs/140`(S3 实测 ~0.6s)、`Docs/138`(roadmap)
- `src/providers/senseVoiceAsrProvider.ts`、`src/providers/interfaces.ts`(永久冻结)、`src/orchestrator/turnController.ts`(冻结)、`src/providers/mockAsrProvider.ts`
- `scripts/joi-after-action-gate.sh`(`PERMANENT_FROZEN_PATHS` / `FROZEN_PATTERNS`)
