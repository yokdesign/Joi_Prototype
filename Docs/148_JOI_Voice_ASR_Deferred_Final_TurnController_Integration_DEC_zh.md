# Doc 148 — JOI 语音 ASR 延迟 final 的 turnController 集成授权 DEC / JOI Voice ASR Deferred-Final turnController Integration DEC

本文件镜像 `DECISION_LOG.md` 中的 **DEC-121**,对应工作包 `WP-VOICE-ASR-DEFERRED-FINAL-TURNCONTROLLER-FROZEN-EXCEPTION-DEC`。
This document mirrors **DEC-121** in `DECISION_LOG.md`, for the work package `WP-VOICE-ASR-DEFERRED-FINAL-TURNCONTROLLER-FROZEN-EXCEPTION-DEC`.

本 DEC 为 **DEC + 授权 only**:裁定方向 + 建立**精确的 frozen-exception ledger**,授权未来实现 WP 触碰单一冻结文件。**本 WP 不实现 turnController 集成、不改 `src/**`/`tests/**`/`public/**`。**
This DEC is **DEC + authorization only**: it adjudicates the direction and creates a **precise frozen-exception ledger** authorizing a future implementation WP to touch one frozen file. **This WP implements no turnController integration and changes no `src/**`/`tests/**`/`public/**`.**

Baseline: `cd33ba1`（`WP-VOICE-ASR-NONBLOCKING-FLUSH-IMPLEMENT`,已推送 `origin/main`）
Roadmap: `Docs/138`（S1 技术债:ASR 异步化 → DEC-118 方向 2）
Execution side: Opus -> HIMO-KL-JOI（DEC + 授权 only）
Date: 2026-06-08（UTC+8）

## 背景 / Background

DEC-118 裁定了 ASR 非阻塞设计的两个方向。`WP-VOICE-ASR-NONBLOCKING-FLUSH-IMPLEMENT`(`cd33ba1`)落地了**方向 1**:`src/providers/senseVoiceAsrProvider.ts` 默认 recognizer 由同步 `execFileSync` curl 改为非阻塞异步 `fetch`,`flushFinal` 对异步 recognizer 立即返回**非阻塞 best-effort**(`is_final=false`、空文本),真实 final 落入 per-turn holder 并经**非接口异步桥** `awaitFinal(sessionId, turnId, timeoutMs?)` 暴露。这消除了 provider 层的 Node 事件循环阻塞。本 DEC 裁定 DEC-118 **方向 2**:如何让活动 turn 安全消费该延迟 final。
DEC-118 adjudicated two directions for non-blocking ASR. `WP-VOICE-ASR-NONBLOCKING-FLUSH-IMPLEMENT` (`cd33ba1`) landed **Direction 1**: in `src/providers/senseVoiceAsrProvider.ts` the default recognizer moved from synchronous `execFileSync` curl to a non-blocking async `fetch`, and for an async recognizer `flushFinal` returns a **non-blocking best-effort** transcript (`is_final=false`, empty text) immediately while the true final lands in a per-turn holder exposed through the **non-interface async bridge** `awaitFinal(sessionId, turnId, timeoutMs?)`. This removed the Node event-loop block in the provider layer. This DEC adjudicates DEC-118 **Direction 2**: how the active turn may safely consume that deferred final.

## 问题 / Problem

`cd33ba1` 后,真实异步 ASR 的 final transcript **可得**(`awaitFinal`),但**未接入活动 turn**:`src/orchestrator/turnController.ts` 在 `ingestAudio` 中(speech_end 分支,~L187)**同步消费** `flushFinal` 的返回作为权威 final,并据此立即构造 user-state/emotion/summary、`updateTranscript` 并推进 turn(thinking→LLM)。没有任何调用方调用 `awaitFinal`。因此真实异步 provider 下,本回合的 `text_final` 是 best-effort 空文本,真实识别结果停留在 provider holder 内。如何让 runtime 消费延迟 final 而**不破坏冻结接口、turn 隔离、默认 Mock 行为、现有 turn 时序**?
After `cd33ba1`, the real async ASR final is **available** (`awaitFinal`) but **not wired into the active turn**: `src/orchestrator/turnController.ts` in `ingestAudio` (the speech_end branch, ~L187) **synchronously consumes** `flushFinal`'s return as the authoritative final and immediately builds user-state/emotion/summary, calls `updateTranscript`, and advances the turn (thinking→LLM). Nothing calls `awaitFinal`. So under the real async provider the turn's `text_final` is best-effort empty and the real recognition stays inside the provider holder. How should the runtime consume the deferred final **without breaking the frozen interface, turn isolation, default Mock behavior, or existing turn timing**?

## 十六问裁定 / Sixteen-question adjudication

1. **方向 1 解决了什么 / What did Direction 1 solve?** 消除 provider 层事件循环阻塞:`execFileSync`(~0.6s 冻结整个进程,Doc 140 实测)→ 非阻塞异步 `fetch`;`flushFinal` 不再阻塞;新增 `awaitFinal` 桥暴露真实 final。
   Removed the provider-layer event-loop block: `execFileSync` (~0.6s freezing the whole process, measured in Doc 140) → non-blocking async `fetch`; `flushFinal` no longer blocks; the new `awaitFinal` bridge exposes the true final.
2. **`cd33ba1` 后仍未解决什么 / What remains unsolved after `cd33ba1`?** 活动 turn 不消费 `awaitFinal`,故真实异步 ASR 的本回合文本仍是 best-effort 空;真实 final 不进入 SessionRecord / LLM 输入。
   The active turn does not consume `awaitFinal`, so the real async ASR turn text is still best-effort empty; the true final does not reach the SessionRecord / LLM input.
3. **为何异步 recognizer 下 `flushFinal` 返回 best-effort/pending / Why does `flushFinal` return best-effort/pending for an async recognizer?** 因 `StreamingASRProvider.flushFinal` 签名为**同步**返回 `CurrentTurnTranscript`(`interfaces.ts` 永久冻结,见 Q9),无法在其内 await;识别在事件循环外异步进行,flushFinal 在识别就绪前必须立即返回。
   Because `StreamingASRProvider.flushFinal` is a **synchronous** `CurrentTurnTranscript` return (`interfaces.ts` permanently frozen, see Q9), it cannot await; recognition proceeds async off the loop, and flushFinal must return immediately before recognition is ready.
4. **为何 `awaitFinal(...)` 尚未被活动 turn 消费 / Why is `awaitFinal(...)` not yet consumed by the active turn?** 因消费它须在 `turnController`(冻结路径)内增加一个对 holder 的有界等待/接入逻辑,属 DEC-118 方向 2,需独立 DEC + frozen-exception;方向 1 实现 WP 刻意未做。
   Because consuming it requires adding a bounded wait/seam to the holder inside `turnController` (a frozen path) — DEC-118 Direction 2, requiring a separate DEC + frozen-exception; the Direction 1 WP intentionally did not do it.
5. **为何消费延迟 final 很可能需要 turnController 集成 / Why does consuming the deferred final likely require turnController integration?** `turnController.ingestAudio` 是 final transcript 的**装配点**:它把 `flushFinal` 结果喂给 user-state/emotion/summary、`updateTranscript` 并触发 thinking→LLM。延迟 final 要影响本回合,必须在此处(或其下游 turn-advance 时序)被接入,无法在 provider 层单独完成(见 Q C)。
   `turnController.ingestAudio` is the **assembly point** for the final transcript: it feeds `flushFinal`'s result to user-state/emotion/summary, `updateTranscript`, and triggers thinking→LLM. For the deferred final to affect the turn it must be wired in here (or in the downstream turn-advance timing); it cannot be done in the provider layer alone (see Option C).
6. **turnController 冻结吗 / Is turnController frozen?** 是。`src/orchestrator/turnController.ts` 命中 gate 的 `FROZEN_PATTERNS` 项 `src/orchestrator/`。但它**不在** `PERMANENT_FROZEN_PATHS`(仅 `src/types.ts`、`src/providers/interfaces.ts` 为绝对冻结),故可经精确 ledger 授权单文件修改。
   Yes. `src/orchestrator/turnController.ts` matches the gate's `FROZEN_PATTERNS` entry `src/orchestrator/`. But it is **not** in `PERMANENT_FROZEN_PATHS` (only `src/types.ts` and `src/providers/interfaces.ts` are absolute-frozen), so a precise ledger can authorize a single-file edit.
7. **未来实现需要触碰的确切文件路径 / Exact file path future implementation would need to touch?** `src/orchestrator/turnController.ts`(由本 DEC 的 ledger 精确授权)。
   `src/orchestrator/turnController.ts` (precisely authorized by this DEC's ledger).
8. **能否不改 `StreamingASRProvider` 实现 / Implementable without changing `StreamingASRProvider`?** 能。`awaitFinal` 是具体类上的**非接口**方法;消费方按 duck-typing/类型守卫探测它,接口签名不变。
   Yes. `awaitFinal` is a **non-interface** method on the concrete class; the consumer probes it via duck-typing/type-guard, leaving the interface signature unchanged.
9. **能否不改 `src/providers/interfaces.ts` 实现 / Implementable without changing `src/providers/interfaces.ts`?** 能,且**必须**——它属 `PERMANENT_FROZEN_PATHS`,永不可进入任何 allowlist。
   Yes, and it **must** — it is in `PERMANENT_FROZEN_PATHS` and may never enter any allowlist.
10. **能否不改 WebSocket/endpoint/client 契约实现 / Implementable without changing WebSocket/endpoint/client contracts?** 能。延迟 final 经现有 `SessionRecord`/`updateTranscript` 流转,不新增任何 WS 消息/字段;`ServerMessage`/`ClientMessage`/`tts_chunk` 在 `src/types.ts`(永久冻结)不变。
    Yes. The deferred final flows through the existing `SessionRecord`/`updateTranscript`; no new WS message/field; `ServerMessage`/`ClientMessage`/`tts_chunk` in `src/types.ts` (permanently frozen) stay unchanged.
11. **timeout/迟到 final/reset/turn 隔离应如何 / How should timeout / late final / reset / turn isolation behave?** 有界 timeout(`awaitFinal` 的 `timeoutMs`,小预算);超时则退回当前 best-effort,**绝不**无限期挂起 turn;`reset` 或 turn-id 不匹配后到达的迟到 final 必须丢弃(provider 已在 `reset` 置 `aborted` 并删 holder);所有 holder 以 `sessionId:turnId` 为键,跨 turn 永不串扰。
    A bounded timeout (`awaitFinal`'s `timeoutMs`, a small budget); on timeout fall back to the current best-effort and **never** stall the turn indefinitely; a late final arriving after `reset` or a turn-id mismatch must be discarded (the provider already sets `aborted` and drops the holder on `reset`); all holders are keyed by `sessionId:turnId` and never cross turns.
12. **如何保持 MockASRProvider 默认行为不变 / How should MockASRProvider default behavior remain unchanged?** Mock 同步即返且**无** `awaitFinal`;集成须仅在 provider 同时暴露 `awaitFinal` 且 `flushFinal` 返回非 final(pending)时才走等待路径;Mock 路径同步拿到 final、不进入等待,时序与今天逐字一致。
    Mock returns synchronously and has **no** `awaitFinal`; the integration must take the wait path only when the provider both exposes `awaitFinal` and `flushFinal` returns a non-final (pending) result; the Mock path gets its final synchronously, never waits, and its timing is byte-for-byte identical to today.
13. **SenseVoice gate 关闭时应如何 / What should happen when the SenseVoice gate is off?** `ASR_PROVIDER` 非 `sensevoice` 或 `JOI_SENSEVOICE_ASR_ENABLED!=true` → factory 返回 `MockASRProvider`,无 `awaitFinal` 消费,行为与今天一致(default Mock)。
    With `ASR_PROVIDER` not `sensevoice` or `JOI_SENSEVOICE_ASR_ENABLED!=true`, the factory returns `MockASRProvider`, no `awaitFinal` consumption, behavior identical to today (default Mock).
14. **未来实现须证明哪些测试 / What tests must future implementation prove?** 真实异步 final 在有界预算内到达本回合(注入异步 recognizer,确定性、不触网络);turn 隔离;`reset`/turn 不匹配后迟到 final 被丢弃;超时回退路径;Mock 时序不变;gate-off fallback 不变;barge-in/interruption 仍工作;现有 turn/orchestrator/provider/factory 测试全绿、零回归。
    The real async final reaches the turn within a bounded budget (injected async recognizer, deterministic, no network); turn isolation; a late final after `reset`/turn mismatch is discarded; the timeout fallback path; Mock timing unchanged; gate-off fallback unchanged; barge-in/interruption still works; existing turn/orchestrator/provider/factory tests stay green with zero regression.
15. **实现需要的 frozen exception / What frozen exception is required for the implementation WP?** ledger `scripts/gate/frozen-exceptions/DEC-121_ASR_DEFERRED_FINAL_TURNCONTROLLER_INTEGRATION.txt`,**仅**授权 `src/orchestrator/turnController.ts`;未来实现须以 `JOI_FROZEN_EXCEPTION=DEC-121_ASR_DEFERRED_FINAL_TURNCONTROLLER_INTEGRATION npm run after:verify` 运行 gate。
    The ledger `scripts/gate/frozen-exceptions/DEC-121_ASR_DEFERRED_FINAL_TURNCONTROLLER_INTEGRATION.txt`, authorizing **only** `src/orchestrator/turnController.ts`; future implementation must run the gate as `JOI_FROZEN_EXCEPTION=DEC-121_ASR_DEFERRED_FINAL_TURNCONTROLLER_INTEGRATION npm run after:verify`.
16. **仍延后什么 / What remains deferred?** 实际实现(独立 WP `WP-VOICE-ASR-DEFERRED-FINAL-TURNCONTROLLER-INTEGRATION-IMPLEMENT`);任何 `duplexOrchestrator.ts` 改动(本 ledger 不授权,须另起授权);流式部分 final;多会话/生产就绪;client-visible 音频。
    The actual implementation (separate WP `WP-VOICE-ASR-DEFERRED-FINAL-TURNCONTROLLER-INTEGRATION-IMPLEMENT`); any `duplexOrchestrator.ts` change (not authorized by this ledger; needs its own authorization); streaming partials; multi-session/production readiness; client-visible audio.

## 选项 / Options

- **Option A — 什么都不做,延迟 final 仅 source-only / Do nothing; keep deferred final source-only.** 最安全,但真实异步 ASR final 永远无法被活动 turn 使用,turn 文本停留 best-effort 空,真实 ASR 在 runtime 形同未接入。**拒绝**(除非冻结风险过高;此处风险可控,见 Q6/Q15)。
  Safest, but the real async ASR final stays unusable by the active turn; turn text remains best-effort empty and real ASR is effectively unwired at runtime. **Rejected** (unless frozen risk is too high; here the risk is bounded — see Q6/Q15).
- **Option B — 未来冻结路径 turnController 集成,消费 `awaitFinal(...)` / Future frozen-path turnController integration consuming `awaitFinal(...)`.** 证据显示 `turnController.ingestAudio` 是 final 的装配点(Q5);未来实现可在有界 timeout 内 await/poll 延迟 final;**不改** `StreamingASRProvider` 接口、WS/endpoint/client 契约;需精确 frozen-exception ledger。**采纳。**
  Evidence shows `turnController.ingestAudio` is the final's assembly point (Q5); future implementation may await/poll the deferred final within a bounded timeout; **changes no** `StreamingASRProvider` interface or WS/endpoint/client contracts; requires a precise frozen-exception ledger. **Accepted.**
- **Option C — 仅在 providerFactory/ASR provider 外包一层非冻结 wrapper / Non-frozen wrapper around providerFactory / ASR provider only.** 仅当能证明活动 turn 不碰 `turnController` 即可消费时可用。**拒绝**——活动 turn 流程由 `turnController` 控制,final 装配与 turn-advance 时序都在其内,provider 外包无法把延迟 final 注入本回合的 user-state/emotion/summary/LLM 触发。
  Usable only if it can be proven the active turn can consume it without touching `turnController`. **Rejected** — the active turn flow is controlled by `turnController`; both final assembly and turn-advance timing live there, and a provider-side wrapper cannot inject the deferred final into the turn's user-state/emotion/summary/LLM trigger.
- **Option D — 把 `StreamingASRProvider.flushFinal` 改为 async / Change `StreamingASRProvider.flushFinal` to async.** **拒绝**——`interfaces.ts` 属 `PERMANENT_FROZEN_PATHS`,永不可 allowlist;且为 Unity-facing 宽接口,会触发大范围契约迁移。
  **Rejected** — `interfaces.ts` is in `PERMANENT_FROZEN_PATHS` and may never be allowlisted; it is also a broad Unity-facing interface, forcing a large contract migration.
- **Option E — 真实 ASR 保持同步 final / Keep synchronous final for real ASR.** **拒绝**——会重新引入 `execFileSync` 式事件循环阻塞,直接回退 DEC-118 方向 1 的成果。
  **Rejected** — it reintroduces `execFileSync`-style event-loop blocking, undoing the DEC-118 Direction 1 gain.

## 决策 / Decision（采纳 Option B；DEC + 授权 only,本 WP 不实现）

采纳 **Option B**。未来实现 WP(`WP-VOICE-ASR-DEFERRED-FINAL-TURNCONTROLLER-INTEGRATION-IMPLEMENT`,须 Owner kickoff)在本 DEC 的精确 ledger 下,于唯一冻结文件 `src/orchestrator/turnController.ts` 接入延迟 final。核心权衡:用一个**有界**的非阻塞等待(await `awaitFinal` 至小超时预算)换取正确的本回合文本;await 不阻塞事件循环(仅延迟该 turn 的 LLM 触发至多到预算上限),超时即退回 best-effort。这是 DEC-118 已预告的方向 2。
Adopt **Option B**. A future implementation WP (`WP-VOICE-ASR-DEFERRED-FINAL-TURNCONTROLLER-INTEGRATION-IMPLEMENT`, Owner-kickoff-gated) wires the deferred final into the single frozen file `src/orchestrator/turnController.ts` under this DEC's precise ledger. Core trade-off: a **bounded** non-blocking wait (await `awaitFinal` up to a small timeout budget) buys correct turn text; the await does not block the event loop (it only delays that turn's LLM trigger up to the budget) and on timeout falls back to best-effort. This is the Direction 2 foreshadowed by DEC-118.

## 未来实现边界 / Future implementation boundary

未来实现 **可以** / future implementation MAY:
- 仅触碰 ledger 命名的确切冻结文件 `src/orchestrator/turnController.ts`;
- 从 SenseVoice provider 或一个**窄的 provider 侧 helper** 消费 `awaitFinal(sessionId, turnId, timeoutMs?)`;
- 使用有界 timeout;保持 turn 隔离;`reset`/turn 不匹配后丢弃迟到 final;保持 Mock 行为;保持 gate-off fallback。
- touch only the exact frozen file named in the ledger, `src/orchestrator/turnController.ts`; consume `awaitFinal(sessionId, turnId, timeoutMs?)` from the SenseVoice provider or a narrow provider-side helper; use a bounded timeout; preserve turn isolation; discard a late final after reset / turn mismatch; preserve Mock behavior; preserve gate-off fallback.

未来实现 **不得** / future implementation MUST NOT:
- 改 `src/providers/interfaces.ts`、`src/types.ts`、WebSocket schema、endpoint/route、`DuplexOrchestrator`;
- 直接调用 OPC;访问 `/data/joi-voice-lab/**`;新增音频/模型/二进制;改 public UI;改 provider 接口或 client/server 消息契约。
- change `src/providers/interfaces.ts`, `src/types.ts`, the WebSocket schema, endpoint/route, or `DuplexOrchestrator`; call OPC directly; access `/data/joi-voice-lab/**`; add audio/model/binary files; change public UI; change the provider interface or client/server message contracts.

## 授权 / Authorization（frozen-exception ledger）

- Exception ID:`DEC-121_ASR_DEFERRED_FINAL_TURNCONTROLLER_INTEGRATION`
- Ledger:`scripts/gate/frozen-exceptions/DEC-121_ASR_DEFERRED_FINAL_TURNCONTROLLER_INTEGRATION.txt`
- 允许的冻结路径(精确、唯一)/ Allowed frozen path (exact, single):`src/orchestrator/turnController.ts`
- 默认无效:仅当 `JOI_FROZEN_EXCEPTION=DEC-121_ASR_DEFERRED_FINAL_TURNCONTROLLER_INTEGRATION` 显式设置时,ledger 才生效;否则任何 `src/orchestrator/**` 改动照常 FAIL。
  Default-off: the ledger has effect only when `JOI_FROZEN_EXCEPTION=DEC-121_ASR_DEFERRED_FINAL_TURNCONTROLLER_INTEGRATION` is explicitly set; otherwise any `src/orchestrator/**` change still FAILs.
- 未来 env var(实现 WP 用)/ Future env var (for the implementation WP):`JOI_FROZEN_EXCEPTION=DEC-121_ASR_DEFERRED_FINAL_TURNCONTROLLER_INTEGRATION npm run after:verify`。
- 不授权 / NOT authorized:广义 `src/**`、`tests/**`、`src/providers/interfaces.ts`、`src/types.ts`、`src/orchestrator/**`(目录)、endpoint/WebSocket/public/provider 接口/package 文件、`duplexOrchestrator.ts`。

## 红线 / Redlines

本 DEC 不实现 turnController 集成;不改 `src/**`/`tests/**`/`public/**`;不改任何 provider 接口、`interfaces.ts`、`types.ts`、WebSocket/endpoint/client 契约、`DuplexOrchestrator`;不触 OPC;不跑模型;不访问 `/data/joi-voice-lab/**`;不提交音频/模型/二进制;不触 Walla WEM;不改 Google Drive 镜像。ledger 仅授权单一精确路径,严禁广义目录或永久冻结路径。
This DEC implements no turnController integration; changes no `src/**`/`tests/**`/`public/**`; changes no provider interface, `interfaces.ts`, `types.ts`, WebSocket/endpoint/client contract, or `DuplexOrchestrator`; touches no OPC; runs no model; accesses no `/data/joi-voice-lab/**`; commits no audio/model/binary; does not touch the Walla WEM; does not edit the Google Drive mirror. The ledger authorizes one exact path only, never a broad directory or any permanent-frozen path.

## 非声明 / Non-claims

不实现异步 final 入 turn(留独立实现 WP);不声明真实 ASR 已在 runtime 可用本回合文本;不改 DEC-118 边界或语义;不预占后续 DEC 编号;ledger 的存在不等于已实现,仅在显式 env var 下对单文件解冻。
It implements no async-final-into-turn (left to a separate implementation WP); claims no real-ASR-turn-text availability at runtime; changes no DEC-118 boundary or semantics; reserves no future DEC number; the ledger's existence is not implementation — it merely unfreezes a single file under an explicit env var.

## Acceptance Criteria / 验收标准

DEC-121 + 本文档落地于 baseline `cd33ba1`;十六问、选项 A–E、所选 Option B、未来实现边界(MAY/MUST NOT)、授权(精确 ledger + env var + 不授权清单)、红线均写清且明确 DEC+授权-only;`scripts/gate/frozen-exceptions/DEC-121_ASR_DEFERRED_FINAL_TURNCONTROLLER_INTEGRATION.txt` 仅含一条精确路径 `src/orchestrator/turnController.ts`,不含 `types.ts`/`interfaces.ts`/广义目录;`docs:check-bilingual`(Doc 148 干净)、manifest parse、`git diff --check`、`after:verify` 全绿。
DEC-121 and this document land on baseline `cd33ba1`; the sixteen questions, options A–E, the chosen Option B, the future implementation boundary (MAY/MUST NOT), the authorization (precise ledger + env var + not-authorized list), and the redlines are written clearly and explicitly DEC+authorization-only; `scripts/gate/frozen-exceptions/DEC-121_ASR_DEFERRED_FINAL_TURNCONTROLLER_INTEGRATION.txt` contains exactly one precise path `src/orchestrator/turnController.ts` and no `types.ts`/`interfaces.ts`/broad directory; `docs:check-bilingual` (Doc 148 clean), manifest parse, `git diff --check`, and `after:verify` are all green.

## 后续门 / Follow-up gates

`WP-VOICE-ASR-DEFERRED-FINAL-TURNCONTROLLER-INTEGRATION-IMPLEMENT`(方向 2 实现,在 ledger 下仅改 `src/orchestrator/turnController.ts` + 新增 `tests/**` 覆盖,须 Owner kickoff)。本 DEC 完成后**不得**自动进入实现。
`WP-VOICE-ASR-DEFERRED-FINAL-TURNCONTROLLER-INTEGRATION-IMPLEMENT` (Direction 2 implementation, changing only `src/orchestrator/turnController.ts` plus new `tests/**` coverage under the ledger, Owner-kickoff-gated). After this DEC lands it must **not** auto-proceed to implementation.

## 参考 / References

- `DECISION_LOG.md` DEC-121、DEC-118(非阻塞 flushFinal,方向 1/2)、DEC-114(S1 ASR 接入)、DEC-101/DEC-110(orchestrator frozen-exception ledger 先例)
- `Docs/145`(DEC-118 镜像 + 方向 1 实现落地)、`Docs/140`(S3 实测 ~0.6s)、`Docs/138`(roadmap)
- `src/orchestrator/turnController.ts`(冻结,本 DEC 授权目标)、`src/providers/senseVoiceAsrProvider.ts`(`awaitFinal` 桥)、`src/providers/interfaces.ts`(永久冻结)、`src/types.ts`(永久冻结)
- `scripts/joi-after-action-gate.sh`(`FROZEN_PATTERNS` 含 `src/orchestrator/`;`PERMANENT_FROZEN_PATHS`;`JOI_FROZEN_EXCEPTION` 机制)
- `scripts/gate/frozen-exceptions/DEC-121_ASR_DEFERRED_FINAL_TURNCONTROLLER_INTEGRATION.txt`(本 DEC 新增)
