# Doc 176 — JOI 语音实时双工 Dev Loop v0 授权 DEC（DEC-127）

# Doc 176 — JOI Voice Realtime Duplex Dev Loop v0 Authorization DEC (DEC-127)

> 文档类型：治理决策（docs-only DEC;授权 dev-only 实时双工实现路径;本 WP 不实现代码)。
> Document type: governance decision (docs-only DEC; authorizes a dev-only realtime duplex implementation path; this WP implements no code).

---

## 1. 标题 / Title

`WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-AUTHORIZATION-DEC`（Sub-WP 1 of `STAGE-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-SPRINT`)。裁定是否、以何种安全路径授权一个 **dev-only 实时双工语音环路 v0**:用户说话 → ASR → LLM → canonical CosyVoice3 TTS → dev 客户端播放,支持 barge-in 停/让,杜绝自触发,全程 dev-only 旗标后。

`WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-AUTHORIZATION-DEC` (Sub-WP 1 of `STAGE-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-SPRINT`). Adjudicates whether and along which safe path to authorize a **dev-only realtime duplex voice loop v0**: user speech → ASR → LLM → canonical CosyVoice3 TTS → dev-client playback, with barge-in stop/yield, no self-trigger, all behind a dev-only flag.

---

## 2. 状态 / Status

DECIDED（docs-only DEC = DEC-127）。**采纳 Option B**:授权 dev-only 全回合 TTS 播放环路,仅触碰**非冻结**运行时表面,production/默认播放保持 BLOCKED,micro-response 播放 deferred(不在 v0 范围),no-self-trigger / barge-in / cooldown 安全要求写明,需可复现 smoke 证据,不声明产品就绪。

DECIDED (docs-only DEC = DEC-127). **Adopt Option B**: authorize a dev-only full-turn TTS playback loop touching only **non-frozen** runtime surfaces, keep production/default playback BLOCKED, defer micro-response playback (out of v0 scope), state the no-self-trigger / barge-in / cooldown safety requirements, require reproducible smoke evidence, and claim no product readiness.

本 WP 不实现代码。
This WP implements no code.

---

## 3. 执行上下文 / Execution context

执行侧:Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI;仓库 `/home/agent/Joi_Prototype`。docs-only DEC;仅写治理决策与文档文件。架构事实经一次只读源码扫描确证(见 §9 引用的文件/符号)。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI; repo `/home/agent/Joi_Prototype`. Docs-only DEC; writes only governance-decision and documentation files. The architecture facts were confirmed by a one-time read-only source scan (see the files/symbols cited in §9).

---

## 4. 基线 / Baseline

`8da1a17 docs(voice): recalculate micro-response coverage gate status`（= `origin/main`,Doc 175 之后,micro-response 资产覆盖判定 `SATISFIED_FOR_ASSET_COVERAGE_ONLY`、`audition_pass`=40、运行时播放仍 BLOCKED)。

`8da1a17 docs(voice): recalculate micro-response coverage gate status` (= `origin/main`, after Doc 175, micro-response asset coverage verdict `SATISFIED_FOR_ASSET_COVERAGE_ONLY`, `audition_pass`=40, runtime playback still BLOCKED).

---

## 5. 范围 / Scope

docs-only DEC。改动:本 `Docs/176` + `DECISION_LOG.md`(DEC-127)+ `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`。不改 `src/**`/`tests/**`/`public/**`/registry JSON/runtime;不启用任何播放。

Docs-only DEC. Changes: this `Docs/176` + `DECISION_LOG.md` (DEC-127) + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`. Changes no `src/**`/`tests/**`/`public/**`/registry JSON/runtime; enables no playback.

---

## 6. 问题 / Problem

Owner 要冲刺 `JOI Realtime Duplex Dev Loop v0`,这是运行时集成任务,而非资产覆盖任务。但 JOI 的语音运行时核心(`src/orchestrator/**`、`src/duplex/**`、`src/types.ts`、`src/providers/interfaces.ts`)处于**冻结**治理下,且 DEC-105/111/117/119/120 严禁默认/产品级运行时播放与自触发递归。因此运行时播放只能在 DEC 显式授权确切安全路径后,且仅在授权的确切文件/范围内推进;尤其要确认能否在**不**改冻结核心、不动 WebSocket 音频契约、不启用产品播放的前提下交付 v0。

The Owner wants to sprint `JOI Realtime Duplex Dev Loop v0`, a runtime integration task, not an asset coverage task. But Joi's voice runtime core (`src/orchestrator/**`, `src/duplex/**`, `src/types.ts`, `src/providers/interfaces.ts`) is under **frozen** governance, and DEC-105/111/117/119/120 strictly forbid default/product-level runtime playback and self-trigger recursion. Runtime playback may therefore proceed only after a DEC explicitly authorizes the exact safe path, and only within the authorized exact files/scopes; in particular it must be confirmed whether v0 can be delivered **without** editing the frozen core, without touching the WebSocket audio contract, and without enabling product playback.

关键架构事实(只读扫描确证)/ Key architecture facts (confirmed by read-only scan):

- 服务端**已**:`CosyVoiceTtsProvider.streamSpeak` 把合成 WAV 写入 `artifacts/tts-audio/{sessionId}/{turnId}.wav`(非冻结 `src/providers/cosyVoiceTtsProvider.ts`);HTTP 路由 `/audio/tts-audio/`(非冻结 `src/websocket/audioRoute.ts`,GET/HEAD 流式)对外暴露;barge-in 时冻结的 `DuplexOrchestrator.handleInterrupt` **已**发送 `stop_playback` WS 消息(无需改动)。
- The server side **already**: `CosyVoiceTtsProvider.streamSpeak` writes the synthesized WAV to `artifacts/tts-audio/{sessionId}/{turnId}.wav` (non-frozen `src/providers/cosyVoiceTtsProvider.ts`); the HTTP route `/audio/tts-audio/` (non-frozen `src/websocket/audioRoute.ts`, GET/HEAD streaming) exposes it; on barge-in the frozen `DuplexOrchestrator.handleInterrupt` **already** sends a `stop_playback` WS message (no change needed).
- Dev 客户端 `public/debug.html`(非冻结)**已**在 `turn_finished` 时经 `updateAudioWidget` HEAD 探测并设置 `#turnAudio` 的 `src`(无 autoplay),但**缺**对 `stop_playback` 的处理(barge-in 时不会暂停播放)。
- The dev client `public/debug.html` (non-frozen) **already** probes and sets `#turnAudio`'s `src` via `updateAudioWidget` on `turn_finished` (no autoplay), but **lacks** a `stop_playback` handler (it does not pause playback on barge-in).
- `noSelfTriggerPolicyHelper`(非冻结 `src/voice/noSelfTriggerPolicyHelper.ts`)是纯函数但 **inert**(未接入运行时);把它接入运行时判定点(`turnController`/`duplexOrchestrator`)会触碰**冻结**目录。
- `noSelfTriggerPolicyHelper` (non-frozen `src/voice/noSelfTriggerPolicyHelper.ts`) is a pure but **inert** function (not wired to runtime); wiring it into a runtime decision point (`turnController`/`duplexOrchestrator`) would touch the **frozen** directories.
- WebSocket schema(`src/types.ts`、`ServerMessage`/`ClientMessage`)**永久冻结且永不可加入 allowlist**;音频不得走 WS,须走 HTTP artifact 路由(DEC-119)。
- The WebSocket schema (`src/types.ts`, `ServerMessage`/`ClientMessage`) is **permanently frozen and never allowlistable**; audio must not ride WS and must use the HTTP artifact route (DEC-119).

---

## 7. 选项 / Options

- **Option A(拒绝)**:继续保持运行时播放完全 BLOCKED,不做 v0。否决理由:Owner 显式要冲刺 v0,且可在不破坏治理的前提下安全交付。
- **Option A (rejected)**: keep runtime playback fully BLOCKED and do no v0. Rejected because the Owner explicitly wants the v0 sprint and it can be delivered safely without breaking governance.
- **Option B(采纳)**:授权 **dev-only 全回合 TTS 播放环路**,仅触碰非冻结表面(`public/debug.html`、新 `src/voice/*` dev 助手、必要时 `src/websocket/*` 与非冻结 providers、`tests/**`、`/tmp` smoke harness),production/默认播放保持阻塞,micro-response 播放 deferred,no-self-trigger 以 dev-client + harness 结构性边界保证(不把播放回灌 ingest),barge-in 复用服务端既有 `stop_playback` + 新增客户端处理,需可复现 smoke。
- **Option B (adopted)**: authorize a **dev-only full-turn TTS playback loop** touching only non-frozen surfaces (`public/debug.html`, new `src/voice/*` dev helpers, `src/websocket/*` and non-frozen providers if needed, `tests/**`, a `/tmp` smoke harness), keep production/default playback blocked, defer micro-response playback, enforce no-self-trigger via a dev-client + harness structural boundary (never feed playback back into ingest), reuse the server's existing `stop_playback` for barge-in plus a new client handler, and require reproducible smoke.
- **Option C(拒绝)**:为 v0 直接改冻结的 `turnController`/`duplexOrchestrator` 接入 no-self-trigger / 播放协调。否决理由:v0 不需要——服务端 barge-in 已就绪,自触发可在 dev-client/harness 层结构性杜绝;改冻结核心应留给确有必要时的独立 frozen-exception DEC。
- **Option C (rejected)**: directly edit the frozen `turnController`/`duplexOrchestrator` to wire no-self-trigger / playback coordination for v0. Rejected because v0 does not need it — server-side barge-in is ready and self-trigger can be structurally prevented at the dev-client/harness layer; editing the frozen core should be reserved for a separate frozen-exception DEC only when genuinely required.
- **Option D(拒绝)**:把 micro-response 资产播放纳入 v0。否决理由:Doc 175 已判定 micro-response 仅资产覆盖满足、运行时 selector/cooldown 未落地;v0 应聚焦全回合 TTS,micro-response 播放 deferred。
- **Option D (rejected)**: include micro-response asset playback in v0. Rejected because Doc 175 found micro-response satisfied only at asset coverage with the runtime selector/cooldown not landed; v0 should focus on full-turn TTS and defer micro-response playback.
- **Option E(拒绝)**:v0 顺带置 production `runtime_ready/enabled/client_visible=true` 或声明产品/Unity 就绪。否决理由:违反全局红线;v0 仅 dev-only。
- **Option E (rejected)**: have v0 also set production `runtime_ready/enabled/client_visible=true` or claim product/Unity readiness. Rejected because it violates the global redlines; v0 is dev-only.

---

## 8. 决策 / Decision（采纳 Option B / adopt Option B）

逐条裁定 Sub-WP 1 要求的 10 项 / Item-by-item adjudication of the 10 required decisions:

1. **运行时播放是否可在 dev-only 模式推进 / May runtime playback proceed in dev-only mode**:可以,**仅 dev-only**。授权 dev-only 全回合 TTS 播放;production/默认保持 BLOCKED。
   Yes, **dev-only only**. Authorize dev-only full-turn TTS playback; production/default stays BLOCKED.
2. **播放是否须在显式旗标后 / Must playback be behind explicit flags**:是。新增 dev-only 旗标(建议 `JOI_REALTIME_DUPLEX_DEV_LOOP_V0`),**默认 off**,仅 dev 环境显式置 `"true"` 时生效;遵循「字面 `"true"` 才算开」约定。无该旗标时,`#turnAudio` 维持现状(手动、无 autoplay)。
   Yes. Add a dev-only flag (suggested `JOI_REALTIME_DUPLEX_DEV_LOOP_V0`), **default off**, effective only when a dev environment explicitly sets it to `"true"`; follow the "literal `"true"` means on" convention. Without the flag, `#turnAudio` stays as-is (manual, no autoplay).
3. **可触碰哪些运行时表面 / Which runtime surfaces may be touched**:仅**非冻结**表面——`public/**`(尤其 `public/debug.html`)、新 `src/voice/*` dev 助手、必要时 `src/websocket/{server,audioRoute,protocol}.ts` 与非冻结 providers(`cosyVoiceTtsProvider.ts`/`senseVoiceAsrProvider.ts`/`realLlmProvider.ts`/`providerFactory.ts`)、`src/audio/vad.ts`、`tests/**`、`/tmp` smoke harness。
   Only **non-frozen** surfaces — `public/**` (especially `public/debug.html`), new `src/voice/*` dev helpers, and if needed `src/websocket/{server,audioRoute,protocol}.ts` and the non-frozen providers (`cosyVoiceTtsProvider.ts`/`senseVoiceAsrProvider.ts`/`realLlmProvider.ts`/`providerFactory.ts`), `src/audio/vad.ts`, `tests/**`, and a `/tmp` smoke harness.
4. **冻结路径是否需要 exception ledger / Do frozen paths require exception ledger entries**:v0 **不授权任何冻结编辑**,故**不需要** frozen exception。`src/orchestrator/**`、`src/duplex/**` 维持原样;`src/types.ts`、`src/providers/interfaces.ts` 永久冻结且永不可 allowlist(故不改 WS schema)。若实现阶段发现确需改动某冻结文件,**HARD STOP**,另起独立 frozen-exception DEC,不得在本授权下擅自改冻结核心。
   v0 **authorizes no frozen edits**, so **no** frozen exception is required. `src/orchestrator/**`, `src/duplex/**` stay as-is; `src/types.ts`, `src/providers/interfaces.ts` are permanently frozen and never allowlistable (so no WS schema change). If implementation finds a genuine need to edit a frozen file, **HARD STOP** and raise a separate frozen-exception DEC; do not edit the frozen core under this authorization.
5. **micro-response 播放是否在 v0 范围 / Is micro-response playback in v0 scope**:**deferred,不在 v0 范围**。micro-response 播放保持 disabled;v0 全回合环路不得依赖 micro-response 播放。
   **Deferred, out of v0 scope.** Micro-response playback stays disabled; the v0 full-turn loop must not depend on micro-response playback.
6. **全回合 TTS 播放是否 v0 优先 / Is full-turn TTS playback the v0 priority**:是。v0 优先交付「用户说话 → ASR final → LLM 文本 → CosyVoice3 TTS → dev 客户端播放」全回合环路。
   Yes. v0 prioritizes the full-turn loop "user speech → ASR final → LLM text → CosyVoice3 TTS → dev-client playback".
7. **no-self-trigger 如何强制 / How must no-self-trigger be enforced**:v0 以**结构性边界**强制:(a) dev 客户端播放经扬声器/`#turnAudio`,**绝不**把播放音频回灌到 WS `audio_chunk`/`ingestAudio`;(b) smoke harness 只喂受控输入,不把 TTS 输出接回 ASR 输入,杜绝 TTS→mic→ASR→LLM 递归;(c) 既有两段式 barge-in 路径保留。inert 的 `noSelfTriggerPolicyHelper` 可在 dev-client/harness 层**仅作判定日志**使用,但 v0 **不**把它接入冻结运行时。真实麦克风声学回授的 AEC/no-self-trigger 接线留待未来 frozen-exception DEC(DEC-117 包络)。
   v0 enforces no-self-trigger via a **structural boundary**: (a) the dev client plays through speakers/`#turnAudio` and **never** feeds playback audio back into WS `audio_chunk`/`ingestAudio`; (b) the smoke harness feeds only controlled input and never routes TTS output back into the ASR input, preventing a TTS→mic→ASR→LLM recursion; (c) the existing two-phase barge-in path is preserved. The inert `noSelfTriggerPolicyHelper` may be used at the dev-client/harness layer **only as a decision logger**, but v0 does **not** wire it into the frozen runtime. Real-microphone acoustic AEC/no-self-trigger wiring is deferred to a future frozen-exception DEC (the DEC-117 envelope).
8. **barge-in 如何停/让播放 / How must barge-in stop/yield playback**:服务端**已**在 barge-in commit 时由 `DuplexOrchestrator.handleInterrupt` 发 `stop_playback`(冻结,不改);v0 在**非冻结**的 `public/debug.html` 新增 `stop_playback` 处理:暂停并复位 `#turnAudio`(`pause()` + `currentTime=0`)。既有 `speaking → speaking_yielding → interrupted` 语义保留;新用户说话被接受为下一回合。
   The server **already** emits `stop_playback` via `DuplexOrchestrator.handleInterrupt` at barge-in commit (frozen, unchanged); v0 adds a `stop_playback` handler in the **non-frozen** `public/debug.html` that pauses and resets `#turnAudio` (`pause()` + `currentTime=0`). The existing `speaking → speaking_yielding → interrupted` semantics are preserved; new user speech is accepted as the next turn.
9. **须守哪些相似/冷却族 / Which similarity/cooldown families must be guarded**:因 micro-response 播放 deferred,v0 全回合环路**不会**触发 minimal-ACK / no-rush / presence 族,故 v0 内**结构上无 spam 可能**。若未来在更严旗标后启用 micro-response 播放,必须遵守(Doc 175 / DEC-116):CD-MINIMAL-ACK(嗯/嗯嗯、好/好的)、CD-NO-RUSH(跨类放慢族)、CD-PRESENCE-AFFIRM(我在族)冷却 + speaking-state 抑制 + family blocking。v0 要求:micro-response 保持 off。
   Because micro-response playback is deferred, the v0 full-turn loop **does not** trigger the minimal-ACK / no-rush / presence families, so within v0 **spam is structurally impossible**. If micro-response playback is later enabled behind a stricter flag, it must respect (Doc 175 / DEC-116): CD-MINIMAL-ACK (嗯/嗯嗯, 好/好的), CD-NO-RUSH (the cross-category slow-down family), CD-PRESENCE-AFFIRM (the 我在 family) cooldown + speaking-state suppression + family blocking. v0 requirement: micro-response stays off.
10. **v0 完成需要什么证据 / What evidence is required for v0 completion**:可复现的 dev-only smoke,覆盖:(1) 正常回合(用户音频→ASR final→LLM→CosyVoice TTS→播放起止);(2) barge-in(播放中用户插话→停/让→新回合被接受);(3) no-self-trigger(自身播放不产生假用户回合、无递归);(4) 长环路(≥5 连续回合或 ≥5 分钟、无失控自触发、无 ACK spam);(5) 失败回退(TTS 失败/播放阻塞→安全纯文本回退、不崩)。证据须含命令/环境/旗标/日志摘要/pass-fail 表;不提交音频/二进制;不置 runtime_ready/enabled/client_visible;不声明产品/Unity 就绪。
    Reproducible dev-only smoke covering: (1) a normal turn (user audio → ASR final → LLM → CosyVoice TTS → playback start/end); (2) barge-in (user speaks during playback → stop/yield → new turn accepted); (3) no-self-trigger (own playback creates no fake user turn, no recursion); (4) a long loop (≥5 consecutive turns or ≥5 minutes, no runaway self-trigger, no ACK spam); (5) failure fallback (TTS failure / playback blocked → safe text-only fallback, no crash). The evidence must include commands/environment/flags/log summary/pass-fail table; commit no audio/binary; set no runtime_ready/enabled/client_visible; claim no product/Unity readiness.

---

## 9. 授权的运行时表面与冻结边界 / Authorized runtime surfaces and frozen boundary

**授权可改(非冻结)/ Authorized to edit (non-frozen)**:

- `public/debug.html`(新增 `stop_playback` 处理 + dev-only 旗标门控的播放 / autoplay 行为)、`public/` 下新 dev 模块(经 extension-slot)。
- 新 `src/voice/*` dev-only 助手(旗标解析 / 播放协调 / no-self-trigger 决策日志 / 不接冻结运行时)。
- 必要时 `src/websocket/{server.ts,audioRoute.ts,protocol.ts}`、`src/providers/{cosyVoiceTtsProvider.ts,senseVoiceAsrProvider.ts,realLlmProvider.ts,providerFactory.ts}`、`src/audio/vad.ts`。
- `tests/**`(聚焦测试)、`/tmp` smoke harness(非 Git)。

- `public/debug.html` (add a `stop_playback` handler + dev-only-flag-gated playback / autoplay behavior); new dev modules under `public/` (via the extension slot).
- New `src/voice/*` dev-only helpers (flag parsing / playback coordination / no-self-trigger decision logging / not wired into the frozen runtime).
- If needed `src/websocket/{server.ts,audioRoute.ts,protocol.ts}`, `src/providers/{cosyVoiceTtsProvider.ts,senseVoiceAsrProvider.ts,realLlmProvider.ts,providerFactory.ts}`, `src/audio/vad.ts`.
- `tests/**` (focused tests), a `/tmp` smoke harness (non-Git).

**禁止改(冻结 / 永久冻结)/ Forbidden to edit (frozen / permanently frozen)**:

- `src/orchestrator/**`(含 `duplexOrchestrator.ts`、`turnController.ts`、`responsePipeline.ts`)、`src/duplex/**`(含 `stateMachine.ts`、`transitions.ts`、`interruptionManager.ts`):v0 不授权改动;如确需,HARD STOP + 独立 frozen-exception DEC。
- `src/types.ts`、`src/providers/interfaces.ts`:永久冻结、永不可 allowlist;不得改 WS schema / provider 接口。

- `src/orchestrator/**` (incl. `duplexOrchestrator.ts`, `turnController.ts`, `responsePipeline.ts`), `src/duplex/**` (incl. `stateMachine.ts`, `transitions.ts`, `interruptionManager.ts`): v0 authorizes no edits; if genuinely required, HARD STOP + a separate frozen-exception DEC.
- `src/types.ts`, `src/providers/interfaces.ts`: permanently frozen, never allowlistable; no WS schema / provider interface change.

---

## 10. 覆盖 / 运行时 / 产品就绪状态 / Coverage / runtime / product readiness status

本 DEC 不改 registry、不改任何 runtime 标志(40 条 `audition_pass` 仍 not_authorized/no/false/false)、不启用产品播放、不声明 DEC-111 运行时门满足(Doc 175 仅资产覆盖满足)、不声明产品或 Unity 就绪。v0 的播放是 dev-only,经显式旗标,production/默认保持 BLOCKED。

This DEC changes no registry, changes no runtime flag (the 40 `audition_pass` remain not_authorized/no/false/false), enables no product playback, claims no DEC-111 runtime-gate satisfaction (Doc 175 satisfied asset coverage only), and claims no product or Unity readiness. v0 playback is dev-only behind an explicit flag; production/default stays BLOCKED.

---

## 11. Redlines / 红线

docs-only DEC;不实现代码;不改 registry JSON/`Docs/Voice_Assets/**`;不改 `src/**`/`tests/**`/`public/**`(本 WP);不改冻结 `src/orchestrator/**`/`src/duplex/**`/`src/types.ts`/`src/providers/interfaces.ts`;不启用 production/默认运行时播放;不置 production `runtime_ready/runtime_enabled/client_visible=true`;不声明产品就绪;不声明 Unity 就绪;不发 roadshow 信号;不调 OPC/TTS;不生成音频;不访问 `/data/joi-voice-lab/**`;不提交音频/模型/二进制;不触 Walla WEM;不改 Google Drive mirror;不改 DEC-105/111/116/117/119/120/121/122/123/124/125/126 边界。

Docs-only DEC; implements no code; changes no registry JSON/`Docs/Voice_Assets/**`; changes no `src/**`/`tests/**`/`public/**` (this WP); changes no frozen `src/orchestrator/**`/`src/duplex/**`/`src/types.ts`/`src/providers/interfaces.ts`; enables no production/default runtime playback; sets no production `runtime_ready/runtime_enabled/client_visible=true`; claims no product readiness; claims no Unity readiness; emits no roadshow signal; makes no OPC/TTS call; generates no audio; accesses no `/data/joi-voice-lab/**`; commits no audio/model/binary; does not touch Walla WEM; does not edit the Google Drive mirror; changes no DEC-105/111/116/117/119/120/121/122/123/124/125/126 boundary.

---

## 12. 非声明 / Non-claims

未实现任何运行时环路(本 WP 仅授权);未启用任何播放;未改任何 runtime 标志;未接入 no-self-trigger 到冻结运行时;未纳入 micro-response 播放;未声明 v0 已完成;未声明产品/Unity 就绪;不预占除 DEC-127 外的编号。DEC 不是实现。

Implemented no runtime loop (this WP only authorizes); enabled no playback; changed no runtime flag; wired no no-self-trigger into the frozen runtime; included no micro-response playback; claimed no v0 completion; claimed no product/Unity readiness; reserves no number beyond DEC-127. A DEC is not an implementation.

---

## 13. 后续 sub-WP / Follow-up sub-WPs

1. `WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-IMPLEMENTATION-PLAN`(docs-only;依本 DEC 授权范围与真实源码定确切文件/旗标/事件流/播放/no-self-trigger/barge-in/smoke/回滚)。
2. `WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-CORE-IMPLEMENT`(仅在本 DEC + 计划授权的非冻结文件内实现;若需冻结编辑则 HARD STOP)。
3. `WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-SMOKE-RECORD`(可复现 dev-only smoke;不提交音频/二进制)。
4. `WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-COMPLETION-REVIEW`(stage 复盘 + WORKING_ON 更新 + 最终判定)。

1. `WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-IMPLEMENTATION-PLAN` (docs-only; per this DEC's authorized scope and the real source, pin exact files/flags/event-flow/playback/no-self-trigger/barge-in/smoke/rollback).
2. `WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-CORE-IMPLEMENT` (implement only within the non-frozen files authorized by this DEC + plan; HARD STOP if a frozen edit is needed).
3. `WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-SMOKE-RECORD` (reproducible dev-only smoke; commit no audio/binary).
4. `WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-COMPLETION-REVIEW` (stage review + WORKING_ON update + final verdict).

---

## 14. 验收 / Acceptance Criteria

DEC-127 + `Docs/176`(bilingual 中文先行)落地于 baseline `8da1a17`;采纳 Option B、拒 A/C/D/E;Sub-WP 1 要求的 10 项裁定齐备;授权的非冻结表面与冻结边界明确写明;`docs:check-bilingual`(Doc 176 干净)、`Docs/DOC_MANIFEST.json` parse、`git diff --check`、`git diff --cached --check`、`after:verify` 全绿;audio/model/binary guard clean;DECISION_LOG 追加 DEC-127、manifest 注册 Doc 176、CHANGELOG/WORKING_ON 更新;不改 registry/`src/**`/`tests/**`/`public/**`/冻结核心/runtime 标志。

DEC-127 + `Docs/176` (bilingual, Chinese-first) land on baseline `8da1a17`; Option B adopted, A/C/D/E rejected; all 10 adjudications required by Sub-WP 1 present; the authorized non-frozen surfaces and the frozen boundary are explicitly stated; `docs:check-bilingual` (Doc 176 clean), `Docs/DOC_MANIFEST.json` parse, `git diff --check`, `git diff --cached --check`, and `after:verify` all green; the audio/model/binary guard is clean; DECISION_LOG appends DEC-127, the manifest registers Doc 176, and CHANGELOG/WORKING_ON are updated; no registry/`src/**`/`tests/**`/`public/**`/frozen-core/runtime-flag change.

---

## 15. 参考 / References

- 运行时:`src/orchestrator/duplexOrchestrator.ts`(`handleInterrupt` 发 `stop_playback`)、`src/orchestrator/turnController.ts`(ASR 延迟 final / VAD / barge-in)、`src/duplex/{stateMachine,transitions,interruptionManager}.ts`(冻结)。
- 非冻结:`src/providers/cosyVoiceTtsProvider.ts`(写 `artifacts/tts-audio/{session}/{turn}.wav` + `/audio/tts-audio/` URL)、`src/websocket/audioRoute.ts`(`handleAudioRequest`)、`src/websocket/server.ts`、`public/debug.html`(`#turnAudio`/`updateAudioWidget`,缺 `stop_playback` 处理)、`src/voice/noSelfTriggerPolicyHelper.ts`(inert)。
- 治理:DEC-105/111(覆盖与运行时重审门)、DEC-117(AEC / no-self-trigger 包络)、DEC-119(客户端可见音频契约:音频走 HTTP 非 WS)、DEC-120(dev-only 可听 smoke)、DEC-121(ASR 延迟 final 集成)、Doc 175(覆盖重算 `SATISFIED_FOR_ASSET_COVERAGE_ONLY`)、Docs 149/150/151(真实 provider dev smoke harness 先例)。
- 基线 `8da1a17`。

- Runtime: `src/orchestrator/duplexOrchestrator.ts` (`handleInterrupt` emits `stop_playback`), `src/orchestrator/turnController.ts` (ASR deferred final / VAD / barge-in), `src/duplex/{stateMachine,transitions,interruptionManager}.ts` (frozen).
- Non-frozen: `src/providers/cosyVoiceTtsProvider.ts` (writes `artifacts/tts-audio/{session}/{turn}.wav` + `/audio/tts-audio/` URL), `src/websocket/audioRoute.ts` (`handleAudioRequest`), `src/websocket/server.ts`, `public/debug.html` (`#turnAudio`/`updateAudioWidget`, missing a `stop_playback` handler), `src/voice/noSelfTriggerPolicyHelper.ts` (inert).
- Governance: DEC-105/111 (coverage and runtime-reconsideration gates), DEC-117 (AEC / no-self-trigger envelope), DEC-119 (client-visible audio contract: audio over HTTP not WS), DEC-120 (dev-only audible smoke), DEC-121 (ASR deferred-final integration), Doc 175 (coverage recalculation `SATISFIED_FOR_ASSET_COVERAGE_ONLY`), Docs 149/150/151 (real-provider dev smoke harness precedents).
- Baseline `8da1a17`.
