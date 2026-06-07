# Doc 138 - JOI Voice Runtime Integration Roadmap Plan / JOI 语音 runtime 集成路线规划

Status: Operational - Sequencing/roadmap plan - Non-DEC - Docs-only - No src/runtime change
状态：Operational - 排序/路线规划 - 非 DEC - docs-only - 不改 src/runtime

WP: `WP-VOICE-RUNTIME-INTEGRATION-ROADMAP-PLAN-01`
Baseline: `38d45ac docs(voice): record OPC-06 ASR SenseVoiceSmall benchmark smoke (WP-VOICE-OPC-06)`
Execution side: Opus -> HIMO-KL-JOI
Date: 2026-06-07（UTC+8）
Repo: `/home/agent/Joi_Prototype`
Decision class: docs-only sequencing plan; NOT a DEC; NOT runtime change; NOT implementation authorization
Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`

## 1. 目的 / Purpose

把语音轨从"离线证据期"过渡到"受治理的 runtime 集成期"。本文不改 src、不做决策授权，只把现在散落在 Docs 53–58 / DEC-080..DEC-111 / OPC benchmark 里的依赖，整理成一条**有序、可决策**的解锁链，并给出推荐的第一刀。每一环最终的真正动 src，仍须各自的 Owner kickoff / DEC。

This doc transitions the voice track from an offline-evidence phase to a governed runtime-integration phase. It changes no `src`, authorizes no decision, and only sequences the dependencies that are currently scattered across Docs 53–58 / DEC-080..DEC-111 / OPC benchmarks into an ordered, decision-ready unlock chain, with a recommended first move. Any actual `src` change still requires its own Owner kickoff / DEC.

## 2. 现状分层 / Current State, Layered

经核源码与 DEC：很多基础件已就位，缺口是被治理边界**有意挡住**的几处，而非尚未设计。

Verified against source and DECs: much of the foundation already exists; the gaps are a few points **intentionally blocked by governance boundaries**, not undesigned.

### 2.1 已就位 / In place

- **Duplex 骨架**：`src/duplex/stateMachine.ts`、`duplexOrchestrator.ts`、`duplexPolicy.ts`、`turnController.ts`——含 backchannel / pause-fill / barge-in / interrupt / silent-presence 状态与策略、安全 gating、cooldown/互斥。
- **Provider 接口**：`src/providers/interfaces.ts` 定义 `StreamingASRProvider` / `StreamingLLMProvider` / `StreamingTTSProvider`（version 1.1）。
- **真实管线（real 模式，`providerFactory.ts`）**：LLM = `RealLLMProvider`（含 escalation/utility）；TTS = 配置的 `CosyVoiceTtsProvider`（外发走 artifact route，DEC-080）；**ASR = 仍强制 `MockASRProvider`**。
- **Micro-response 轨（很深）**：metadata `MicroResponseProvider`（`runtime_side_effect:"none"`、`runtime_enabled:false`）、registry（v0 + batch01 v1，23 条已 `audio_accepted`）、live-hook 集成边界（DEC-100/101）、debug console 观察者（DEC-102/104/117）、manual review UI/descriptor（DEC-108/109/110）、playback/client-visible 边界（DEC-105 / Doc 118）、coverage 扩展（DEC-111）。
- **离线候选已验证**：TTS = CosyVoice3（Doc 134/135）；ASR = SenseVoiceSmall（Doc 137，RTF≈0.025，中文短句准确）。

### 2.2 被边界挡住 / Blocked by boundary（缺口）

- **ASR 真实化**：real 模式里 ASR 仍 Mock——真实管线里**唯一**还在 mock 的核心原语。候选已验证（SenseVoiceSmall），但接口形态/部署/延迟预算/标签 strip 未决、未接。
- **Micro-response 可听播放**：metadata/dev/observability 已深，但**真正发声给用户**被 mixer/ducking + AEC/no-self-trigger + client 可见契约 + playback safety gate 一并挡住（DEC-105 明确边界）。
- **VAD / barge-in 真实信号**：状态机有事件名与策略，但真实 VAD/打断信号依赖真实 ASR 输入与音频上行。
- **端到端 dev smoke**：尚无 ASR→LLM→TTS 的真实闭环联调记录。

## 3. 关键判断 / Critical-path Insight

```text
real 模式里 LLM 已真、TTS 已真，唯独 ASR 还是 Mock。
=> 真实端到端语音环路的唯一硬阻塞 = 真实 ASR 接入。
=> 且 ASR 候选(SenseVoiceSmall)刚验证通过，杠杆最高、依赖最少。
```

Micro-response 可听播放是另一条链，价值高但前置多（mixer + AEC + client 契约 + safety），适合在主环路打通后并行推进。

## 4. 解锁链与排序 / Unlock Chain and Sequencing

下表为推荐顺序。`轨` A = 主 duplex 环路；B = micro-response 可听。`需 DEC` 指动 src/契约前是否要独立决策。

| # | 阶段 / Stage | 轨 | 前置 / Depends | 需 DEC | 验收要点 / Acceptance |
| --- | --- | --- | --- | --- | --- |
| S1 | **ASR provider 接入 DEC + 最小实现**（替换 real 模式的 MockASR） | A | Doc 137（候选已验证） | 是 | 决定 streaming vs 整段、部署（OPC 服务 vs in-proc）、延迟预算、情绪标签 strip、`StreamingASRProvider` 实现形态；dev-only，可回退 Mock |
| S2 | 真实 VAD / barge-in 信号接入 | A | S1 | 是 | 真实上行音频驱动 `barge_in_detected` / interrupt；P95 延迟达标 |
| S3 | 端到端 dev smoke（ASR→LLM→TTS） | A | S1（+S2 可选） | 否（dev-only 联调记录） | 真实一问一答闭环；记录首响/打断指标；非 roadshow 默认开 |
| S4 | micro-response **mixer/ducking** DEC（08G） | B | Doc 56 设计 | 是 | overlap/gain/queue/cooldown/interruption 规则 |
| S5 | micro-response **AEC / no-self-trigger** DEC（08H） | B | Doc 57 设计、S1（真实 ASR 才有自激风险） | 是 | 播放不回触 ASR/VAD；mic+playback 环路安全 |
| S6 | micro-response **client 可见契约 + playback safety gate** | B | DEC-105/Doc118、S4、S5 | 是 | 微回应事件/音频指针与主 turn 生命周期分离；client 可见播放授权 |
| S7 | 首个 micro-response 可听 dev smoke（08I） | B | S4–S6 | 否（dev-only） | 本地/dev-only 首次发声；无默认开、无 roadshow |

依赖要点：S1 独立且最高价值，先做。B 轨（S4→S5→S6→S7）整体在 S1 之后才有真实自激/打断语境，宜在主环路打通后并行。

## 5. 推荐第一刀 / Recommended First Move

**S1：ASR provider 接入 DEC（含最小实现计划）**。理由：唯一还 mock 的核心原语、候选已验证、依赖最少、直接解锁真实端到端 demo。

建议 S1 DEC 需回答：
- 部署：SenseVoiceSmall 跑在 OPC 常驻服务（HTTP/gRPC）还是 HIMO in-process？（延迟 vs 运维）
- 模式：整段 `flushFinal` 先行，还是直接 streaming `pushFrame` 分块？
- 契约：`StreamingASRProvider.pushFrame/flushFinal` 已有签名，是否够用、是否动 `AudioFrame`/`CurrentTurnTranscript`？
- 后处理：SenseVoice 情绪/事件标签 strip 策略（下游只要纯文本）。
- 回退：保留 `MockASRProvider` 作 fallback / env 开关，dev-only 默认。
- red line：不改 WebSocket schema/ServerMessage/ClientMessage（除非 DEC 明确）、不接 Unity、不默认开 roadshow。

## 6. 非声明 / Non-claims

- 本文不是 DEC、不授权任何 src/契约/runtime 改动。
- 不改变现有任何 DEC（DEC-080/081/105/111…）的边界与语义。
- 不声明任何阶段已实现；S1–S7 均为未来工作，须各自 kickoff/DEC。
- 不接 Unity、不开 roadshow 默认、不动冻结 `Docs/00_*`~`Docs/26_*`。

- This is not a DEC and authorizes no `src`/contract/runtime change.
- It changes no existing DEC boundary or semantics (DEC-080/081/105/111…).
- It claims no stage is implemented; S1–S7 are future work, each needing its own kickoff/DEC.
- No Unity, no roadshow-default-on, no frozen `Docs/00_*`~`Docs/26_*` edit.

## 7. 红线 / Redlines

本规划 WP 不改 `src/**`、`tests/**`、`public/**`、endpoint、route、WebSocket schema/message、`ClientMessage`、`ServerMessage`、`SessionRecord`、`session.payload`、`DuplexOrchestrator`、provider interface、`MockASRProvider`、`CosyVoiceTtsProvider`、artifact/audio route、Unity、playback、mixer、AEC、barge-in；不向 Git 提交音频/模型/二进制；不触 OPC 服务变更、Walla WEM、Google Drive mirror、roadshow signal、HIMO 8891 restart。

## 8. 参考 / References

- `Docs/53`–`Docs/58`（co-presence / runtime gap / event contract / provider interface / AEC / synthetic asset 设计）
- `Docs/118`（DEC-105 playback / client-visible audio 边界）
- `Docs/132`（OPC 依赖策略）/ `Docs/134`/`Docs/135`/`Docs/136`（TTS 资产链 + registry）/ `Docs/137`（ASR benchmark smoke）
- `DECISION_LOG.md` DEC-080 / DEC-081 / DEC-100..DEC-111
- `src/providers/interfaces.ts`、`src/providers/providerFactory.ts`、`src/providers/mockAsrProvider.ts`、`src/orchestrator/duplexOrchestrator.ts`、`src/orchestrator/turnController.ts`
- `WORKING_ON.md` / `CHANGELOG.md`
