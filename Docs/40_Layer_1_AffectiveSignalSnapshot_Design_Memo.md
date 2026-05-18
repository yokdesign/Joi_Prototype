# Doc 40 — Layer 1 AffectiveSignalSnapshot 设计备忘录
# Doc 40 — Layer 1 AffectiveSignalSnapshot Design Memo

---

## §0 文档状态
## §0 Document Status

本文件是 HIMO Core Runtime vNext 第 1 层（Affective Signal Layer）入口契约 `AffectiveSignalSnapshot` 的实施前设计备忘录。本文件只设计 Layer 1 的 snapshot 契约方向，不撰写代码、不申请 frozen-path 授权、不创建 DEC、不修改 `src/**` / `tests/**` / `scripts/**`、不改 contract、不改其它已发布 Doc 正文、不动 `Docs/DOC_MANIFEST.json`、不启动 implementation、不启用真实用户 telemetry、不采集任何真实多模态数据、不调用 LLM / TTS / ASR、不绕过 Doc 39 §15 readiness gates。

This file is the pre-implementation design memo for the `AffectiveSignalSnapshot` entry-point contract of HIMO Core Runtime vNext Layer 1 (Affective Signal Layer). It only designs the directional shape of the Layer-1 snapshot contract; it writes no code, requests no frozen-path authorization, creates no DEC, modifies no `src/**` / `tests/**` / `scripts/**`, modifies no contract, modifies no other published Doc body, leaves `Docs/DOC_MANIFEST.json` untouched, starts no implementation, enables no real-user telemetry, captures no real multimodal data, invokes no LLM / TTS / ASR, and bypasses none of the Doc 39 §15 readiness gates.

| 字段 / Field | 值 / Value |
| --- | --- |
| Version | v0.1 — initial draft |
| Status | Operational · Design Memo · Pre-implementation · Non-frozen · NOT implementation approval · Gated by Doc 39 |
| Date | 2026-05-18 |
| Baseline | HEAD `8f99cc4` (`chore(governance): register Doc 39 in doc manifest`) |
| Author | Claude 4.7 Opus (Anthropic) |
| Scope | Design only the directional contract of `AffectiveSignalSnapshot` for Doc 37 Layer 1 (Affective Signal Layer); enumerate signal families, governance bindings, schema versioning, immutability, testing strategy, implementation readiness, and pre-real-signal gates; explicitly forbid v1 from holding any D3 / D4 / D5 real-user raw content. |
| Does NOT | implement code; modify `src/types.ts`; modify `src/routing/**`; modify the Unity-facing contract / WebSocket envelope / `ServerMessage`; create or retire any DEC; touch `MemoryFirewall` / `MemoryUseModeResolver` / `MemoryManager` / `MemoryTelemetryCollector`; enable real-user data collection; collect any real multimodal signal; introduce a VAD / MoE / biometric model / affective classifier; build a training dataset; onboard any vendor; run any pilot; call any LLM / TTS / ASR provider; modify Doc 27 / 28 / 35 / 36 / 37 / 38 / 39 body; modify `Docs/DOC_MANIFEST.json`; handle the untracked Walla WEM file; reopen any retired DEC. |
| Relationship | Doc 37 (HIMO Affective Runtime vNext direction memo, especially §5.2 Layer 1 / §7.1 Layer 1 → Layer 2 contract) · Doc 39 (Data Governance and Collection Readiness, especially §3 data classes / §15 readiness gates) · GAP-10 MemoryUseModeResolver (current ad-hoc affect-side inputs that Layer 1 will eventually replace) · GAP-11 memory misuse runtime telemetry (future correlation context) · Doc 26 (PPR) · Doc 27 (Phase 2 P0 baseline measurement) · Doc 28 (runtime gap register) · DECISION_LOG (DEC-053 / 054 / 055 / 056 retired in `_archive/`, DEC-057 governance cleanup, DEC-058 Doc 39 manifest registration) · `Docs/Manus_Reports/Doc_37_vNext_Architecture_Analysis.md` (external Manus suggestion about future passive prosody collection — gated by Doc 39, not approved here). |
| Explicit non-claims | no Layer 1 implementation has been performed; no real-user telemetry has been enabled; no multimodal collection has been started; no classifier exists; no training dataset exists; no PIPL / DSL / CSL / Generative-AI compliance has been claimed; Scenario 3.3 has not passed; Round-2A has not been completed; no official measurement has been performed. |

本备忘录显式承袭 Doc 39 关于数据治理与采集准备度的全部硬约束：v1 设计意图只允许 `D0` / `D1` / `D2` 三类数据出现在 `AffectiveSignalSnapshot` 字段值中，任何 D3 / D4 / D5 真实用户原始内容都不在 v1 范围；voice prosody 与视觉 / 距离信号在本备忘录中只占位（placeholder），不在 v1 接收真实信号。任何超出 D0 / D1 / D2 的字段填充都必须先关闭 Doc 39 §15 中相关 readiness gate，并由独立 DEC 重新立案，本备忘录不提供任何此类预授权。

This memo inherits, verbatim, every hard constraint from Doc 39 concerning data governance and collection readiness: the v1 design only permits values in classes `D0` / `D1` / `D2` to appear in `AffectiveSignalSnapshot` fields; no D3 / D4 / D5 real-user raw content is in v1 scope; voice-prosody and visual / proximity signals are present in this memo only as placeholders, not as v1 real-signal intakes. Any field population that goes beyond D0 / D1 / D2 must first close the relevant readiness gate in Doc 39 §15 and must be re-authorized by a separate DEC; this memo provides no such pre-authorization.

---

## §1 为什么需要 Layer 1
## §1 Why Layer 1 Exists

GAP-10 当前的 `MemoryUseModeResolver` 已经把 record × runtime context 映射为三态 `MemoryUseMode = "normal" | "cautious" | "firewalled"`，但它消费的"affect side 信号"目前由 `MemoryManager.retrieve` 内联组装：`currentUserText`（可能为空）、`fragileTextAnchorsHit`（resolver 内部启发式）、`record` 元数据（敏感度 / topic / 时间）、可选 `safetyState` 提示。这套组合足以验证 cautious / firewalled 升级路径，但它**不是**一个完整的 affective signal layer：它没有时间衰减、没有跨轮聚合、没有可独立单测的入口、没有可版本化的 schema、没有可独立替换的实现槽位。

The current `MemoryUseModeResolver` in GAP-10 already maps `record × runtime context` onto the tri-state `MemoryUseMode = "normal" | "cautious" | "firewalled"`, but the "affect-side signals" it consumes are today assembled inline inside `MemoryManager.retrieve`: `currentUserText` (possibly absent), `fragileTextAnchorsHit` (a resolver-internal heuristic), the `record` metadata (sensitivity / topic / time), and an optional `safetyState` hint. This bundle is sufficient to validate the cautious / firewalled escalation paths, but it is **not** a full affective signal layer: it has no time decay, no cross-turn aggregation, no independently unit-testable entry point, no versioned schema, and no independently replaceable implementation slot.

Doc 37 §4.5 已经显式登记了"Affective Signal Layer 缺失"的事实，并在 §5.2 给出了五层架构里 Layer 1 的最小职责描述。HIMO Core Runtime 想要继续演进，就必须把"什么算 affect 信号"从 orchestrator 与 resolver 的内联拼装中分离出来，集中到一个低维、可审计、可版本化、provider-中立的 snapshot 类型上；否则随着候选信号家族（沉默时长、打断时序、距离、语音韵律、视觉表情等）变多，每加一个信号就要改一次 resolver / orchestrator 边界，灾难性。

Doc 37 §4.5 already explicitly registers the fact that "the Affective Signal Layer is missing", and §5.2 gives a minimum description of Layer 1's responsibility in the five-layer architecture. For HIMO Core Runtime to keep evolving, the question "what counts as an affect signal" must be lifted out of inline assembly inside the orchestrator and the resolver, and consolidated into one low-dimensional, auditable, versioned, provider-neutral snapshot type; otherwise, as the candidate signal families grow (silence duration, interruption timing, proximity, voice prosody, visual expression, etc.), every new signal will require another resolver-orchestrator boundary change — a disaster path.

但 HIMO 不能"先把多模态信号采起来再说"。Doc 39 §15 把真实用户 telemetry、多模态采集、训练数据使用、Rule B / Rule C evaluator、Doc 37 Layer 1 真实信号采集等所有事项都 gate 在 14 道 readiness gate 之后；这意味着 Layer 1 的 v1 必须严格满足两个看似冲突但实际可调和的条件——"形状上要为未来真实多模态留位置"与"数据上不允许接触任何真实多模态信号"。本备忘录的存在目的，就是把这种"先 contract 后 data"的工程纪律写下来，让未来任何 Layer 1 实施都能直接对照本 memo 进行 design review。

But HIMO must not "just start collecting multimodal signals first and figure it out later". Doc 39 §15 gates all of real-user telemetry, multimodal collection, training-data use, Rule B / Rule C evaluators, and Doc 37 Layer 1 real-signal collection behind fourteen readiness gates; this means Layer 1 v1 must simultaneously satisfy two seemingly conflicting but actually reconcilable conditions — "the shape must leave room for future real multimodal signals" and "the data must touch no real multimodal signal". The reason this memo exists is to write down this "contract first, data second" engineering discipline, so that any future Layer 1 implementation may be design-reviewed against it directly.

简言之：Doc 40 是为未来 Layer 1 设计一份"先把容器画好、再讨论里面装什么"的契约稿，并把"什么时候才能往容器里装真实数据"这件事永远 push 回 Doc 39 §15 与独立 DEC。

In short: Doc 40 is a contract draft that paints the shape of the future Layer 1 container first and defers, indefinitely, the question of "when may we put real data into the container" back to Doc 39 §15 plus a separate DEC.

---

## §2 层级定位
## §2 Layer Positioning

本备忘录的影响同样落在三层责任面上；分别说明以便后续 design memo / 产品 PRD / 法律审查不会把决策错位。

This memo's impact lands on the same three responsibility layers as Doc 39; each is enumerated separately so that future design memos, product PRDs, and legal reviews do not mis-attribute decisions.

### §2.1 HIMO Core Runtime 影响
### §2.1 HIMO Core Runtime Impact

落在 HIMO Core Runtime 的事项包括：`AffectiveSignalSnapshot` 类型设计、信号聚合（signal aggregation）的方向性描述、`affectiveSignalSchemaVersion` 字段约定、`sourceMode` / `dataClass` / `governanceMode` 三个治理绑定字段的位置、`confidence` 与 `inputsObserved` 的语义、对未来 `MemoryUseModeResolver` 与 Layer 2 `FeelingPolicyState` 的输入面、对 GAP-11 telemetry 的相关性（correlation）通道，以及"snapshot 不参与 response generation"这条边界。Layer 1 不调用 LLM、不调用 TTS、不调用 ASR、不写盘、不联网、不持久化原始信号。

The HIMO Core Runtime items are: the design of the `AffectiveSignalSnapshot` type; the directional description of signal aggregation; the `affectiveSignalSchemaVersion` field convention; the placement of the three governance-binding fields `sourceMode` / `dataClass` / `governanceMode`; the semantics of `confidence` and `inputsObserved`; the input surface offered to the future `MemoryUseModeResolver` and the Layer 2 `FeelingPolicyState`; the correlation channel offered to GAP-11 telemetry; and the boundary "snapshot does not participate in response generation". Layer 1 invokes no LLM, no TTS, no ASR; performs no disk write, no network call, and persists no raw signal.

### §2.2 Joi 产品应用层影响
### §2.2 Joi Product Application Impact

落在 Joi 产品应用层的事项包括：未来产品在用户授权范围内为 Layer 1 提供"允许使用的派生信号"（例如经过本地特征抽取的 prosody bucket、桶化的距离事件、用户主动声明的 pacing 偏好等）、同意 UX（由 Doc 39 治理）、本地设备权限（由 Doc 39 治理）、向用户呈现"什么信号正在被使用"的透明度提示。但产品渲染层**不**消费 `AffectiveSignalSnapshot`、**不**决定 `MemoryUseMode`、**不**决定 surfacing verdict、**不**直接读取任何 Layer 1 内部字段。

The Joi product layer items are: the future product may, within the bounds of user authorization, supply Layer 1 with permitted derived signals (for example a locally-feature-extracted prosody bucket, a bucketed proximity event, or a user-declared pacing preference); the consent UX (governed by Doc 39); the local-device permissions (governed by Doc 39); and the user-facing transparency hint about "what signals are currently being used". But the product renderer **does not** consume `AffectiveSignalSnapshot`, **does not** decide `MemoryUseMode`, **does not** decide the surfacing verdict, and **does not** directly read any Layer 1 internal field.

### §2.3 公司治理影响
### §2.3 Company / Governance Impact

落在公司治理与合规层面的事项包括：在 Layer 1 真正接入任何真实用户信号之前，必须先关闭 Doc 39 §15 所列 readiness gate 中与该信号家族相关的所有项；具备资质的执业律师必须完成 PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法等相关法律的专题审查；vendor（特别是 ASR / TTS / 云存储 / 分析）必须先经过 Doc 39 §11 vendor review；任何跨境数据流必须先经过 Doc 39 §11 cross-border review；任何 v1 之后字段升级到 D3 / D4 / D5 都需要独立 DEC + 独立 design memo。

The company-governance items are: before Layer 1 actually ingests any real-user signal, all relevant readiness gates in Doc 39 §15 must be closed for that signal family; qualified counsel must complete the PIPL / DSL / CSL / Generative-AI Interim Measures topical review; vendors (especially ASR / TTS / cloud storage / analytics) must pass the Doc 39 §11 vendor review; any cross-border data flow must pass the Doc 39 §11 cross-border review; any post-v1 field upgrade into D3 / D4 / D5 requires a separate DEC and a separate design memo.

---

## §3 当前证据
## §3 Current Evidence

GAP-10 已经在 `src/memory/memoryUseModeResolver.ts` 中实现了一个纯函数 resolver；它消费的"affect side 信号"在当前 HEAD `8f99cc4` 上由 `MemoryManager.retrieve` 内联组装，包括 `currentUserText`、`fragileTextAnchorsHit`（resolver 内部启发式锚词命中清单）、`record` 元数据（敏感度、topic、时间）以及可选 `safetyState`。这条路径已经足以让 cautious / firewalled 升级被单测覆盖，但它没有"affect signal"作为独立类型存在；resolver 不知道它是从哪一类 sourceMode 拿到的信号，也不知道这些信号属于哪个 dataClass。

GAP-10 has already implemented a pure-function resolver in `src/memory/memoryUseModeResolver.ts`; the "affect-side signals" it consumes are today assembled inline inside `MemoryManager.retrieve` at HEAD `8f99cc4`, including `currentUserText`, `fragileTextAnchorsHit` (the resolver's internal heuristic anchor-hit list), `record` metadata (sensitivity / topic / time), and optional `safetyState`. This path is already sufficient to give the cautious / firewalled escalation paths unit-test coverage, but it has no "affect signal" as an independent type; the resolver does not know which `sourceMode` produced the signals it consumes, nor which `dataClass` those signals belong to.

GAP-11 已经在 `src/memory/memoryTelemetry.ts` 中实现了 in-process Rule A 检测与三类 sibling counter（`memory_misuse_count` / `memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count`），但它**不**收集真实用户内容（只持有 `redactedRecordRef`），也**不**与任何 affect signal snapshot 做 correlation。Doc 27 §3.3 的核心命题"在错的时机想起错的事"正需要这一 correlation 通道，否则 GAP-11 与 Layer 1 各自孤立运行；calibration 与 trend analysis 都无法在 runtime 层完成。

GAP-11 has already implemented in-process Rule A detection and three sibling counters (`memory_misuse_count` / `memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count`) in `src/memory/memoryTelemetry.ts`, but it does **not** collect real-user content (only a `redactedRecordRef`), and it does **not** correlate with any affect-signal snapshot. The core proposition of Doc 27 §3.3 — "recalling the wrong thing at the wrong time" — needs exactly this correlation channel; otherwise GAP-11 and Layer 1 run in isolation, and calibration / trend analysis cannot complete at the runtime level.

Doc 37 §5.2 已经把 Layer 1 描述为"聚合 / 采样 / 衰减 / 归一化即时 affect 信号 / 不做语义推理 / 不调用 LLM / 纯启发式或轻量级模型 / 可观察、可单测、可关闭"。Doc 37 §7.1 给出过 `AffectiveSignalSnapshot` 的最早字段提议（`currentUserText` / `fragileTextAnchorsHit` / `coarseLabel?` / `intensityProxy?` / `recentWindow?` / `interruptionRecent` / `producedAtMs`）。本 Doc 40 在保留 Doc 37 §7.1 精神的同时，按 Doc 39 治理框架重新审视字段——把 `coarseLabel` / `intensityProxy` 这两个潜在的分类器倾向字段降级为可选 placeholder（仍受 §7 "非分类器原则"约束），新增 `sourceMode` / `dataClass` / `governanceMode` / `confidence` 等治理与可审计字段。

Doc 37 §5.2 has already described Layer 1 as "aggregate / sample / decay / normalize in-the-moment affect signals / no semantic reasoning / no LLM call / pure heuristics or lightweight models / observable, unit-testable, switchable". Doc 37 §7.1 has already offered an initial field proposal for `AffectiveSignalSnapshot` (`currentUserText` / `fragileTextAnchorsHit` / `coarseLabel?` / `intensityProxy?` / `recentWindow?` / `interruptionRecent` / `producedAtMs`). This Doc 40, while preserving the spirit of Doc 37 §7.1, re-examines fields under the Doc 39 governance framework — demoting `coarseLabel` / `intensityProxy` (which carry classifier overtones) to optional placeholders (still bound by the §7 "non-classifier principle"), and adding governance-and-auditability fields such as `sourceMode` / `dataClass` / `governanceMode` / `confidence`.

Doc 39 已经把"真实用户信号必须 gate 在 14 道 readiness gate 之后"写入 §15。Doc 40 不会试图绕过这些 gate；Doc 40 的 v1 设计目标是"在不接触任何真实多模态信号的前提下，把容器画好、把单测路径准备好、把未来真实信号接入的位置留好"。

Doc 39 has already written "real-user signals must be gated behind fourteen readiness gates" into §15. Doc 40 will not attempt to bypass these gates; Doc 40 v1's design goal is "without touching any real multimodal signal, paint the container, prepare the unit-test path, and reserve the slot for future real-signal ingestion".

---

## §4 AffectiveSignalSnapshot 是什么
## §4 What AffectiveSignalSnapshot Is

`AffectiveSignalSnapshot` 是一个低维、版本化、只读、internal-only 的 signal bundle。它**不是**情绪标签（emotion label）、**不是**精神健康诊断（diagnosis）、**不是**用户画像（user profile）、**不是**训练样本（training sample）、**不是**产品 UI 状态（product-facing state）。它**不**决定 Joi 说什么、**不**决定 avatar 表情、**不**决定 TTS prosody；它只汇总当前轮可用于 runtime policy 决策的信号。

`AffectiveSignalSnapshot` is a low-dimensional, versioned, readonly, internal-only signal bundle. It is **not** an emotion label, **not** a mental-health diagnosis, **not** a user profile, **not** a training sample, **not** a product-facing state. It does **not** decide what Joi says, does **not** decide avatar expression, does **not** decide TTS prosody; it only summarizes the signals available for runtime policy decisions in the current turn.

### §4.1 v1 候选字段
### §4.1 Candidate Fields for v1

下表列出 v1 候选字段。所有字段在 v1 阶段都只允许填入 D0 / D1 / D2 等级数据；任何字段一旦被填入 D3 / D4 / D5 等级数据，即视为"v2 实施"，必须先关闭 Doc 39 §15 中相应 readiness gate 并由独立 DEC 立案。所有字段在最终 TypeScript 实现里都应为 `readonly`。

The following table lists v1 candidate fields. In v1, every field may only contain values at the D0 / D1 / D2 tier; the moment any field is populated with D3 / D4 / D5 data, that act counts as "v2 implementation" and must first close the relevant Doc 39 §15 readiness gate and be authorized by a separate DEC. In the final TypeScript implementation, every field should be `readonly`.

| 字段 / Field | 类型方向 / Tentative type | v1 允许数据等级 / v1 allowed data class | 用途简述 / Purpose summary |
| --- | --- | --- | --- |
| `affectiveSignalSchemaVersion` | string literal, suggested `"affective-signal-v1"` | D0 | 防止 schema 静默漂移 / Prevent silent schema drift |
| `producedAtMs` | number (epoch ms) | D1 | 跨轮聚合时基 / Time base for cross-turn aggregation |
| `turnId` | string | D1 | 与 GAP-11 telemetry 做 per-turn 关联 / Per-turn correlation with GAP-11 |
| `sessionId` | string | D1 | 与 GAP-11 telemetry 做 per-session 关联 / Per-session correlation with GAP-11 |
| `sourceMode` | `"synthetic" \| "dev_mock" \| "runtime_heuristic" \| "future_real_user"` | D0 (literal only; `future_real_user` 不进 v1 / not in v1) | 数据来源类别 / Source mode of the snapshot |
| `dataClass` | `"D0" \| "D1" \| "D2"` (v1 only) | D0 (literal only) | 当前 snapshot 整体所属数据类别 / The overall data class this snapshot belongs to |
| `governanceMode` | `"dev_only" \| "synthetic_only" \| "real_user_gated"` | D0 (literal only) | 治理模式；v1 仅前两个，第三个仅作占位 / Governance mode; v1 limited to the first two |
| `currentTextFragility` | `"none" \| "soft" \| "fragile"` 等枚举 / enum | D0 / D1 / D2 derived (no raw D3 text) | 当前轮文本脆弱性等级；只在 synthetic / dev mock / 派生标签上工作 / Per-turn text-fragility bucket; only over synthetic / dev mock / derived labels |
| `fragileTextAnchorsHit` | `readonly string[]` | D0 / D1 (literal anchor name only) | 触发的 fragile 锚词名称清单，不含原始 user 文本 / List of fragile anchor names that fired; never contains raw user text |
| `silenceDurationBucket` | `"short" \| "medium" \| "long" \| undefined` | D0 / D1 / D2 derived | 沉默时长桶化结果；v1 仅 synthetic / dev mock 输入 / Bucketed silence duration; v1 driven only by synthetic / dev mock |
| `interruptionRecent` | `boolean` | D0 / D1 / D2 derived | 近期是否有打断事件；v1 仅 synthetic / dev mock 输入 / Whether a recent interruption event occurred; v1 driven only by synthetic / dev mock |
| `userPacingHint` | `"slower" \| "normal" \| "faster" \| undefined` | D0 / D1 derived | 用户节奏提示；v1 仅来源于显式 dev mock / Pacing hint; v1 only from explicit dev mock |
| `proximityBucket` | `"near" \| "mid" \| "far" \| undefined` | D0 / D1 derived | 距离桶化；v1 仅 placeholder，永不接收真实 D4 信号 / Bucketed proximity; v1 placeholder only, never accepts real D4 signal |
| `voiceProsodyPlaceholder` | `undefined` (v1) | n/a | v1 永远为 `undefined`；任何非空值都构成 v2 工作 / Always `undefined` in v1; any non-undefined value constitutes v2 work |
| `visualSignalPlaceholder` | `undefined` (v1) | n/a | v1 永远为 `undefined`；任何非空值都构成 v2 工作 / Always `undefined` in v1; any non-undefined value constitutes v2 work |
| `safetyStateHint` | `"none" \| "active" \| undefined` | D1 | 与现有 `safetyState` 兼容的轻量 hint / Lightweight hint compatible with the existing `safetyState` |
| `confidence` | `number` in `[0, 1]` | D0 | 启发式自评信心度，不是 ML 概率 / Heuristic self-confidence, not an ML probability |
| `inputsObserved` | `readonly string[]` | D0 / D1 | 实际触发了哪些信号源，用于 calibration / 调试 / Which signal sources actually fired, for calibration / debugging |

### §4.2 明确不属于 v1 字段的内容
### §4.2 What Explicitly Does NOT Belong in v1 Fields

`AffectiveSignalSnapshot` v1 字段**不**承载：原始 user 文本（D3）；原始音频 / 视频 / 表情 / 视线 / 姿态等多模态原始信号（D4）；情感 / 关系 / 心理健康 / 用药 / 性 / 财务 / 家庭冲突 / 未成年相关原始内容或可推断该类状态的派生标签（D5）；模型训练样本（D6）。`voiceProsodyPlaceholder` 与 `visualSignalPlaceholder` 在 v1 永远是 `undefined`；任何把真实 prosody 或视觉信号填入这两个字段的实现都自动构成 v2 工作，必须先满足 Doc 39 §15 相应 gate。

`AffectiveSignalSnapshot` v1 fields do **not** carry: raw user text (D3); raw audio / video / facial / gaze / posture / similar multimodal raw signals (D4); raw affective / relational / mental-health / medication / sexual / financial / family-conflict / minor-related content, nor derived labels that may imply such states (D5); model training samples (D6). `voiceProsodyPlaceholder` and `visualSignalPlaceholder` are always `undefined` in v1; any implementation that fills real prosody or visual signals into these fields automatically counts as v2 work and must first satisfy the relevant Doc 39 §15 gates.

特别地：`currentTextFragility` 在 v1 中**不**直接读取真实用户原文；它只能消费 synthetic fixture 上的派生 bucket、或显式 dev mock；任何在生产环境直接读取 `currentUserText` 真实内容并据此产出 `currentTextFragility` 的设计都属于 v2 工作。

In particular: `currentTextFragility` in v1 does **not** directly read real-user raw text; it may only consume derived buckets over synthetic fixtures, or explicit dev mocks; any production-environment design that reads real `currentUserText` and produces `currentTextFragility` from it counts as v2 work.

---

## §5 数据分类与治理绑定
## §5 Data Classes and Governance Binding

本节把 Doc 39 §3 的 D0–D6 分类显式绑定到 `AffectiveSignalSnapshot` 的 v1 边界。任何与下表冲突的字段填充都视为治理违规。

This section binds the D0–D6 classes from Doc 39 §3 explicitly to the v1 boundary of `AffectiveSignalSnapshot`. Any field population that conflicts with this table is a governance violation.

| 数据类别 / Class | v1 是否允许 / Allowed in v1 | v1 内的可能形态 / Allowed form in v1 |
| --- | --- | --- |
| D0 — 非用户数据 / No user data | 允许 / Yes | synthetic fixture / 字面 literal / 配置常量 / configuration constants |
| D1 — 运维元数据 / Operational metadata | 允许 / Yes | `producedAtMs` / `turnId` / `sessionId` / `safetyStateHint` / version constant |
| D2 — 交互遥测 / Interaction telemetry | 允许 / Yes | `inputsObserved` / `confidence` 等 dev/test 内部使用 |
| D3 — 用户输入内容 / User-provided content | **禁止** / **Forbidden** | n/a — 不在 v1 收纳 |
| D4 — 多模态原始信号 / Multimodal raw signals | **禁止** / **Forbidden** | `voiceProsodyPlaceholder` / `visualSignalPlaceholder` 必须为 `undefined` |
| D5 — 敏感情感与关系数据 / Sensitive affective-relational | **禁止** / **Forbidden** | n/a — v1 不产出可推断 D5 状态的派生标签 |
| D6 — 训练数据集 / Training dataset | **禁止** / **Forbidden** | n/a — Layer 1 v1 不与 D6 接触 |

下列硬规则在 Doc 40 立项之日起即生效：

The following hard rules take effect as soon as Doc 40 lands:

- v1 允许且仅允许 synthetic fixture（D0）、dev mock（D0 / D1）、runtime 派生 metadata（D1 / D2）作为 `AffectiveSignalSnapshot` 字段来源。
  v1 allows, and allows only, synthetic fixtures (D0), dev mocks (D0 / D1), and runtime-derived metadata (D1 / D2) as sources for `AffectiveSignalSnapshot` fields.

- `sourceMode = "future_real_user"` 在 v1 中只作为类型字面量保留，运行时永远不被任何 builder 设置为该值。
  `sourceMode = "future_real_user"` exists in v1 only as a reserved literal in the type; no builder may set it at runtime in v1.

- 任何后续把字段升级到 D3 / D4 / D5 的工作都必须先完成 Doc 39 §15 相关 gate；至少包括：consent UX、隐私通知、retention 默认、删除 / 导出路径、vendor 审查（若涉及云端处理）、跨境审查（若涉及海外 VPS）、安全审查、法律审查、owner DEC。
  Any subsequent work that upgrades a field to D3 / D4 / D5 must first close the relevant Doc 39 §15 gates; minimally including consent UX, privacy notice, retention defaults, deletion / export paths, vendor review (if cloud processing is involved), cross-border review (if overseas VPS is involved), security review, legal review, and owner DEC.

- 任何 `AffectiveSignalSnapshot` 的实际内容都**不**进入 GitHub commit、**不**进入 Google Drive mirror、**不**进入海外 VPS 持久化路径，**除非**该 snapshot 已经通过 Doc 39 §4 数据状态矩阵中 synthetic / aggregate 等可允许形态确认。
  No actual content of any `AffectiveSignalSnapshot` shall enter GitHub commits, the Google Drive mirror, or any overseas-VPS persistence path, **unless** that snapshot is already in an allowable form (synthetic / aggregate) per the Doc 39 §4 data-state matrix.

---

## §6 候选信号族
## §6 Candidate Signal Families

本节按家族（family）枚举 v1 候选信号，并对每一族强调"为什么 v1 阶段仍然只允许 synthetic / dev / derived 输入"。

This section enumerates v1 candidate signals by family, and for each family emphasizes "why v1 still allows only synthetic / dev / derived inputs".

### §6.1 文本脆弱性信号族
### §6.1 Text Fragility Signals

包含：fragile anchor 命中（如自我安慰式 minimization "没事 / 不重要 / 算了"等模板）、不确定性短语（"也许 / 大概 / 我不知道"）、情感压力短语（"撑不住 / 太累 / 不想说了"）、自我保护式收缩等。**v1 仅在 synthetic fixture 或显式 dev mock 上工作**；不在生产环境读取真实 `currentUserText` 原文做脆弱性判定。`fragileTextAnchorsHit` 字段只承载 anchor 名称字面量（如 `"minimization"` / `"uncertainty"`），不承载用户原文。

Includes: fragile-anchor hits (such as self-soothing minimization templates like "it's fine / it doesn't matter / never mind"), uncertainty phrases ("maybe / probably / I don't know"), emotional-pressure phrases ("can't hold on / too tired / don't want to talk anymore"), self-protective shrinkage, and so on. **v1 operates only over synthetic fixtures or explicit dev mocks**; it does not read real `currentUserText` in production to make fragility judgments. The `fragileTextAnchorsHit` field carries only literal anchor names (e.g. `"minimization"` / `"uncertainty"`), never raw user text.

### §6.2 时序信号族
### §6.2 Timing Signals

包含：沉默 / 停顿时长 bucket（`short` / `medium` / `long`）、turn 间隔延迟、近期是否发生打断、用户主动声明的 pacing 偏好（来自产品 UI 设置或显式 dev mock）。**v1 桶化必须先发生，绝不存储原始连续时长流**；任何 sub-second 精度的真实测量都进入 D4 范畴，需要 Doc 39 §15 gate。

Includes: silence / pause duration buckets (`short` / `medium` / `long`), inter-turn latency, whether a recent interruption occurred, user-declared pacing preferences (from product UI settings or explicit dev mocks). **v1 must bucket before storing; raw continuous duration streams are never stored**; any sub-second-resolution real measurement falls into D4 and requires Doc 39 §15 gates.

### §6.3 记忆上下文信号族
### §6.3 Memory Context Signals

包含：候选 record 的 sensitivity 标签、relational topic 标签、emotional weight、`lastSurfacedAt`、`lastAccessedAt` 等已存在于 memory metadata 中的字段。这一族**不**构成新的用户数据采集；它只是把 memory 子系统已经持有的字段引用进 snapshot，方便 Layer 2 / Layer 3 与 Layer 1 共享同一份上下文视图。

Includes: candidate-record sensitivity tags, relational topic tags, emotional weight, `lastSurfacedAt`, `lastAccessedAt`, and similar fields already present in memory metadata. This family does **not** constitute new user-data collection; it merely references fields already held by the memory subsystem into the snapshot, so that Layer 2 / Layer 3 and Layer 1 share a single context view.

### §6.4 安全边界信号族
### §6.4 Safety Boundary Signals

包含：现有 `safetyState` 提示（active / none）、refusal hint、consent hint、boundary hint。**v1 不引入新的安全分类器**；只把现有 safety-fallback state 以 `safetyStateHint` 形式传入 snapshot，供 Layer 2 / Layer 3 在 surfacing 决策时统一读取。

Includes: the existing `safetyState` hint (active / none), refusal hint, consent hint, boundary hint. **v1 introduces no new safety classifier**; it only carries the existing safety-fallback state into the snapshot as `safetyStateHint`, so that Layer 2 / Layer 3 may consume it consistently during surfacing decisions.

### §6.5 未来语音韵律信号族
### §6.5 Future Voice Prosody Signals

包含：pitch / energy / speaking rate / 颤抖 proxy（如 jitter / shimmer）等。**v1 仅以 `voiceProsodyPlaceholder = undefined` 形式存在**；任何把真实 prosody 填入 snapshot 的实现都构成 v2 工作，必须先关闭 Doc 39 §10 中麦克风相关 modality consent、§15 中 local-first 与 vendor review、§11 vendor governance（若 ASR / 韵律抽取依赖云端 provider）。

Includes: pitch / energy / speaking rate / tremor proxy (e.g. jitter / shimmer), and the like. **v1 exists only as `voiceProsodyPlaceholder = undefined`**; any implementation that fills real prosody into the snapshot counts as v2 work and must first close microphone-modality consent in Doc 39 §10, the local-first and vendor review items in §15, and §11 vendor governance (if ASR / prosody extraction depends on a cloud provider).

### §6.6 未来视觉 / 距离信号族
### §6.6 Future Visual / Proximity Signals

包含：摄像头 / 面部表情 / 视线方向 / 姿态 / 距离感应。**v1 仅以 `visualSignalPlaceholder = undefined` / `proximityBucket = undefined` 形式存在**。摄像头与面部表情属于 Doc 39 §10 最高限制级；任何接入都需要单独 camera-modality consent、最高保护级 retention 默认、最严格 vendor governance、最严格跨境审查、owner DEC。`proximityBucket` 即使作为低维事件，也仍属于 context-sensitive 信号，v1 同样不接收真实输入。

Includes: camera / facial expression / gaze direction / posture / proximity sensing. **v1 exists only as `visualSignalPlaceholder = undefined` / `proximityBucket = undefined`**. Camera and facial-expression data are the highest-restriction tier in Doc 39 §10; any integration requires standalone camera-modality consent, the strictest retention defaults, the strictest vendor governance, the strictest cross-border review, and an owner DEC. `proximityBucket`, even as a low-dimensional event, remains context-sensitive; v1 likewise does not accept real input.

---

## §7 非分类器原则
## §7 Non-classifier Principle

Layer 1 v1 输出**不**是分类器输出。这意味着 `AffectiveSignalSnapshot` 不应作为下列任何主张的依据：用户当前是 sad / angry / anxious / depressed / 焦虑 / 恐慌；用户具有某种人格特质；用户应当被诊断为某种精神或身体健康状态；用户的生物识别特征落在某一档区间。任何把上述主张写入 snapshot 字段的实现都视为治理违规。

Layer 1 v1 output is **not** a classifier output. This means `AffectiveSignalSnapshot` must not back any of the following claims: the user is currently sad / angry / anxious / depressed / panicked; the user has a particular personality trait; the user should be diagnosed with a mental or physical health condition; the user's biometric features fall into a specific tier. Any implementation that encodes such claims into snapshot fields is a governance violation.

正确的表达方式是用 signal bucket 而非心理 / 医学 / 人格主张。下列范式必须遵守：

The correct mode of expression is signal buckets, not psychological / medical / personality claims. The following paradigms must be followed:

- 可接受 / Acceptable："当前轮文本脆弱性 = `fragile`"——这是对**信号**的桶化描述。
  "Current-turn text fragility = `fragile`" — this is a bucketed description of a **signal**.

- 不可接受 / Not acceptable："用户处于抑郁状态" —— 这是对**个人**的医学性主张。
  "The user is in a depressive state" — this is a medical claim about a **person**.

- 可接受 / Acceptable："`silenceDurationBucket = long`"——这是对**时序信号**的桶化描述。
  "`silenceDurationBucket = long`" — this is a bucketed description of a **timing signal**.

- 不可接受 / Not acceptable："用户具有情感回避型依恋风格" —— 这是对**人格**的画像主张。
  "The user has an emotionally avoidant attachment style" — this is a personality claim about a **person**.

- 可接受 / Acceptable："`fragileTextAnchorsHit` 包含 `minimization`"——这是对**触发了哪条启发式**的事实陈述。
  "`fragileTextAnchorsHit` contains `minimization`" — this is a factual statement about **which heuristic fired**.

- 不可接受 / Not acceptable："用户正在压抑真实情绪" —— 这是对**用户内心状态**的主观推断。
  "The user is suppressing their real emotions" — this is a subjective inference about the **user's inner state**.

Layer 1 v1 输出应当 policy-useful，而非 identity-defining：它存在的目的是支撑 surfacing / mode resolution / telemetry correlation，而不是定义用户是谁。

Layer 1 v1 output should be **policy-useful**, not **identity-defining**: it exists to support surfacing / mode resolution / telemetry correlation, not to define who the user is.

---

## §8 与 GAP-10 的关系
## §8 Relationship to GAP-10

GAP-10 当前的 `MemoryUseModeResolver` 已经在 HEAD `8f99cc4` 上 RESOLVED 并落地（详见 DEC-055 与 `_archive/DEC-055_GAP-10_MEMORY_USE_MODE_DYNAMIC_WIRING.txt`）。Doc 40 的 v1 设计**不**修改 resolver 行为，**不**改变 `cautious` / `firewalled` 触发条件，**不**修改 `RoutingContext.memoryUseMode` 字面量（即 Doc 37 §11 Q7 仍保持为 open question），**不**触动 `MemoryManager.retrieve` 内联组装 affect 信号的现有路径。

GAP-10's `MemoryUseModeResolver` is already RESOLVED at HEAD `8f99cc4` (see DEC-055 and `_archive/DEC-055_GAP-10_MEMORY_USE_MODE_DYNAMIC_WIRING.txt`). Doc 40 v1 design does **not** modify resolver behavior, does **not** change the `cautious` / `firewalled` trigger conditions, does **not** modify the `RoutingContext.memoryUseMode` literal (i.e. Doc 37 §11 Q7 stays as an open question), and does **not** touch the existing path inside `MemoryManager.retrieve` that assembles affect signals inline.

未来 Layer 1 实施完成后，`AffectiveSignalSnapshot` 可能成为 resolver 的输入面替代物：现在 resolver 直接消费 `currentUserText` / `fragileTextAnchorsHit` / `record metadata` / `safetyState`；未来这些信号被 Layer 1 builder 先打包为 snapshot，resolver 改为消费 snapshot 字段。但这一替代过程**必须**走独立 design memo + 独立 DEC + 独立 frozen-path 授权；本备忘录不预先批准其中任何一步。

After a future Layer 1 implementation lands, `AffectiveSignalSnapshot` may become a replacement input surface for the resolver: today the resolver consumes `currentUserText` / `fragileTextAnchorsHit` / `record metadata` / `safetyState` directly; in the future these signals are packaged into a snapshot by the Layer-1 builder first, and the resolver shifts to consuming snapshot fields. But this replacement **must** proceed through a separate design memo plus a separate DEC plus a separate frozen-path authorization; this memo pre-approves none of those steps.

替代发生时还必须保留向后兼容性：单测层面 `MemoryUseModeResolver` 的现有行为不允许在没有显式标定决定的前提下被默默改变；任何对 cautious / firewalled 阈值的真正调整都必须由独立 calibration design memo + 单独 DEC 推进。

When the replacement does happen, backward compatibility must also be preserved: at the unit-test level, the existing behavior of `MemoryUseModeResolver` must not be silently altered without an explicit calibration decision; any real adjustment to cautious / firewalled thresholds must be driven by a separate calibration design memo plus a separate DEC.

---

## §9 与 GAP-11 的关系
## §9 Relationship to GAP-11

GAP-11 当前在 HEAD `8f99cc4` 上以 in-process collector 形态运行（见 DEC-056 与 `_archive/DEC-056_GAP-11_MEMORY_MISUSE_RUNTIME_TELEMETRY.txt`），三类 sibling counter 与 Rule A 检测均已落地，但 GAP-11 当前**不**消费任何 affect-side 信号；它消费的是 GAP-09 verdict + GAP-10 decision + returned record id 集合，输出 in-process counter。

GAP-11 is currently running at HEAD `8f99cc4` as an in-process collector (see DEC-056 and `_archive/DEC-056_GAP-11_MEMORY_MISUSE_RUNTIME_TELEMETRY.txt`); the three sibling counters and the Rule A detector are already landed, but GAP-11 currently does **not** consume any affect-side signal — it consumes the GAP-09 verdict plus the GAP-10 decision plus the returned record-id set, and emits in-process counters.

未来 Layer 1 实施完成后，`AffectiveSignalSnapshot` 可作为 GAP-11 的 correlation context（即"在某 turn 发生 misuse 时，当时的 affect 信号 snapshot 是什么"），用于 calibration 与趋势分析。但这一 correlation 通道**仍然必须保留 GAP-11 的 in-process 边界**：snapshot 不被 emit 到 `MemoryEventEmitter`、不进入 `ServerMessage`、不进入 WebSocket / Unity envelope；`memory_misuse_count` 仍然只被 dev/test 路径读取；Rule B（LLM-as-judge / post-response classifier）与 Rule C（产品可见响应通道审计）继续保持 seam-only。

After a future Layer 1 implementation lands, `AffectiveSignalSnapshot` may serve as the correlation context for GAP-11 (i.e. "what was the affect-signal snapshot at the time a misuse occurred in a given turn"), enabling calibration and trend analysis. But this correlation channel **must still preserve GAP-11's in-process boundary**: the snapshot is not emitted via `MemoryEventEmitter`, does not enter `ServerMessage`, and does not enter WebSocket / Unity envelopes; `memory_misuse_count` continues to be read only via the dev / test path; Rule B (LLM-as-judge / post-response classifier) and Rule C (product-visible response-channel audit) remain seam-only.

任何让真实用户的 snapshot correlation 数据离开内存的设想都必须先关闭 Doc 39 §15 中真实用户 telemetry 相关 gate 与 §9 runtime telemetry governance 中关于"local storage path、deletion / export mechanism、legal review、owner DEC"的全部条件。

Any design that lets real-user snapshot correlation data leave memory must first close the real-user-telemetry-related gates in Doc 39 §15 and the full set of conditions in §9 runtime-telemetry governance about "local storage path, deletion / export mechanism, legal review, owner DEC".

---

## §10 与 Layer 4 / ExpressionIntent 的关系
## §10 Relationship to Layer 4 / ExpressionIntent

Layer 1 v1 设计明确**不**产出 expression intent。Doc 37 §5.5 已经把 `ExpressionIntent` 与 Layer 5 产品渲染层之间的契约描述为 HIMO Core Runtime 与 Joi 产品层之间**唯一**的对接面；Layer 1 不直接喂数据给 Layer 4，也不直接控制 TTS / Unity。未来 Layer 4 `ExpressionIntent` 实施时，预期消费的是 Layer 2 `FeelingPolicyState`（由 Layer 1 snapshot 经过 policy 推理后得到的决策态），而不是原始 Layer 1 snapshot。

The Layer 1 v1 design explicitly does **not** emit expression intent. Doc 37 §5.5 has already described the `ExpressionIntent`-to-Layer-5 contract as the **single** interface surface between HIMO Core Runtime and the Joi product layer; Layer 1 does not feed data to Layer 4 directly, nor does it directly control TTS / Unity. When Layer 4 `ExpressionIntent` is eventually implemented, its expected input is the Layer 2 `FeelingPolicyState` (the decision state derived from a Layer 1 snapshot via policy reasoning), not the raw Layer 1 snapshot.

产品渲染层（Layer 5）**不**读取 `AffectiveSignalSnapshot` 任何字段；不订阅 `inputsObserved` / `confidence` / `fragileTextAnchorsHit`；不直接呈现"哪个 anchor 触发"给用户。任何"在 UI 上提示用户'我们认为你现在 fragile'"的设计都属于跨层越权，违反 Doc 37 §10.2，并且会让 Doc 39 §13 用户权利与控制相关需求变得更复杂；应当被拒绝。

The product renderer layer (Layer 5) does **not** read any field of `AffectiveSignalSnapshot`; it does not subscribe to `inputsObserved` / `confidence` / `fragileTextAnchorsHit`; it does not directly surface "which anchor fired" to the user. Any design that "shows the user a UI hint saying 'we think you are fragile right now'" crosses layer boundaries, violates Doc 37 §10.2, and would complicate the user-rights-and-controls items in Doc 39 §13; such designs must be refused.

Layer 1 与 Layer 4 之间的依赖方向永远是 Layer 1 → Layer 2 → Layer 3 → Layer 4，单向不可逆。Layer 1 不会因为 Layer 4 / Layer 5 想要某个表达效果而反过来修改 snapshot 字段；如果出现这种需求，应当扩展 Layer 4 `ExpressionIntent` 字段或在 Layer 2 增加新 policy state，而不是污染 Layer 1 信号语义。

The dependency direction between Layer 1 and Layer 4 is always Layer 1 → Layer 2 → Layer 3 → Layer 4, one-way and irreversible. Layer 1 must not modify snapshot fields in response to a desired expression effect from Layer 4 / Layer 5; should such a need arise, the response is to extend Layer 4 `ExpressionIntent` fields or to add a new policy state at Layer 2, never to contaminate Layer 1 signal semantics.

---

## §11 Schema 版本策略
## §11 Schema Versioning

`affectiveSignalSchemaVersion` 是 v1 snapshot 的必填字段（D0 字面量）。建议 v1 字面量为 `"affective-signal-v1"`。该字段的存在目的是防止 schema 静默漂移：任何下游消费者（包括未来的 GAP-10 resolver 替代、Layer 2 `FeelingPolicyState`、GAP-11 telemetry correlation）都应当显式校验 schema version 后再读取字段，避免在字段语义变更后被错误解读。

`affectiveSignalSchemaVersion` is a mandatory field on the v1 snapshot (a D0 literal). The suggested v1 literal is `"affective-signal-v1"`. The field exists to prevent silent schema drift: every downstream consumer (including the future replacement of the GAP-10 resolver, the Layer 2 `FeelingPolicyState`, and the GAP-11 telemetry correlation) should explicitly validate the schema version before reading fields, so that consumers cannot misinterpret fields after their semantics change.

下列变更必须触发 schema version 升级（即 v1 → v2 → ...）：

The following changes must trigger a schema-version bump (i.e. v1 → v2 → ...):

- 新增信号家族（例如首次加入真实 prosody 字段）。
  Adding a new signal family (e.g. introducing real prosody fields for the first time).

- 允许 D3 / D4 / D5 真实用户来源数据进入任何字段。
  Allowing D3 / D4 / D5 real-user-sourced data into any field.

- `confidence` 字段语义变化（例如从启发式自评变成 ML 概率）。
  Changing the semantics of `confidence` (e.g. moving from a heuristic self-confidence to an ML probability).

- `governanceMode` 枚举集合变化（新增 / 删除字面量）。
  Changing the `governanceMode` enum set (adding / removing literals).

- 字段被移除或重命名。
  Removing or renaming a field.

- `sourceMode` 枚举允许新值（例如启用 `"future_real_user"`）。
  Allowing a new value in the `sourceMode` enum (e.g. activating `"future_real_user"`).

下列变更**不**触发 schema version 升级（仅作为可加字段的 minor 演进，仍受 Doc 39 治理约束）：

The following changes do **not** trigger a schema bump (they are minor additive evolutions still subject to Doc 39 governance):

- 在 `inputsObserved` 中加入新的字面量名称（保持现有字段类型）。
  Adding new literal names inside `inputsObserved` (keeping the existing field type).

- `fragileTextAnchorsHit` 中新增已合规的 synthetic-only 锚词名（不引入真实文本）。
  Adding a governance-approved synthetic-only anchor name to `fragileTextAnchorsHit` (without introducing real text).

任何"试探性"地把 D3 / D4 / D5 数据偷偷放进字段而不升级 schema version 的实现都视为治理违规，等同于 §14 描述的 incident。

Any implementation that quietly slips D3 / D4 / D5 data into a field without bumping the schema version is a governance violation, equivalent to a §14-style incident in Doc 39 vocabulary.

---

## §12 只读与不可变
## §12 Readonly and Immutability

`AffectiveSignalSnapshot` 在最终 TypeScript 实现中所有字段都应为 `readonly`；数组字段应使用 `readonly T[]` 形式，禁止 `T[]`。`Object.freeze` 不在 v1 设计中强制要求（与 GAP-11 telemetry types 保持一致，参见 DEC-056 / Doc 38 v0.1 中 owner 关于 "readonly + regression 优先于 Object.freeze" 的决定）；但 builder 必须保证 snapshot 一旦创建即不被原地修改。

In the final TypeScript implementation, every field of `AffectiveSignalSnapshot` should be `readonly`; array fields should use `readonly T[]`, never `T[]`. `Object.freeze` is not mandated in the v1 design (mirroring the GAP-11 telemetry types — see DEC-056 / Doc 38 v0.1, where the owner decided "readonly + regression takes precedence over `Object.freeze`"); but the builder must guarantee that, once created, a snapshot is never mutated in place.

下游层（未来的 resolver / FeelingPolicyState / telemetry collector）只能以 by-value 或 by-reference read-only 方式接收 snapshot；任何下游修改 snapshot 字段的行为视为架构 bug。telemetry 层若需要保存 snapshot 的某个派生视图，必须先按 Doc 39 §4 数据状态矩阵把它转成 redacted / aggregate / synthetic / derived-label 之一，不得直接存储 snapshot 原貌。

Downstream layers (the future resolver / `FeelingPolicyState` / telemetry collector) may receive the snapshot only by value or by read-only reference; any downstream mutation of snapshot fields is treated as an architectural bug. If the telemetry layer needs to retain a derived view of a snapshot, it must first convert it into one of the redacted / aggregate / synthetic / derived-label forms per the Doc 39 §4 data-state matrix; it must never store the snapshot verbatim.

snapshot 的 `producedAtMs` 一旦写入即不可被覆盖；若下游需要"现在时间"，应当在它自己的视角下重新取时间戳，而不是篡改 snapshot。这一约束保证 snapshot 在跨进程边界（即使本 memo 不期望它跨进程）也是 idempotent 的。

`producedAtMs` is write-once; if a downstream component needs "now", it must take its own timestamp in its own view, never mutate the snapshot. This constraint keeps the snapshot idempotent even across process boundaries (even though this memo does not expect it to cross any process boundary).

---

## §13 测试策略
## §13 Testing Strategy

本节只设计**未来**的测试，**不**编写测试代码。任何未来 Layer 1 实施 PR 都应当至少覆盖下列测试家族；测试家族下的具体用例可由实施 design memo 进一步展开。

This section designs **future** tests only; it does **not** write test code. Any future Layer 1 implementation PR should at minimum cover the following test families; concrete cases under each family may be elaborated by the implementation design memo.

- snapshot builder 单测：给定 synthetic fixture，builder 应该产出预期 snapshot；字段顺序无关紧要，字段值必须精确。
  Snapshot builder unit tests: given a synthetic fixture, the builder must produce the expected snapshot; field order is irrelevant, but field values must be exact.

- schema version 存在性测试：所有 builder 输出必须含 `affectiveSignalSchemaVersion = "affective-signal-v1"`。
  Schema-version presence test: every builder output must contain `affectiveSignalSchemaVersion = "affective-signal-v1"`.

- 不含原始内容回归：snapshot 中任何字段都不允许含有 `currentUserText` 真实原文（即使 synthetic fixture 提供了 raw 字符串，也只能产生 derived bucket / anchor name）。
  No-raw-content regression: no snapshot field is allowed to contain raw `currentUserText` (even when a synthetic fixture provides a raw string, only derived buckets / anchor names may be produced).

- D3 / D4 / D5 拒绝回归：builder 在被显式传入 D3 / D4 / D5 模拟来源时必须拒绝并 throw / 返回 error 形式由实施 design memo 决定。
  D3 / D4 / D5 rejection regression: when a builder is explicitly invoked with a simulated D3 / D4 / D5 source, it must refuse (the precise throw / error shape is to be decided by the implementation design memo).

- 占位字段保护：`voiceProsodyPlaceholder` / `visualSignalPlaceholder` 在 v1 必须始终为 `undefined`；任何非 undefined 值都使测试失败。
  Placeholder-field guard: `voiceProsodyPlaceholder` / `visualSignalPlaceholder` must always be `undefined` in v1; any non-undefined value fails the test.

- resolver 行为不变性测试：在 snapshot 被引入 resolver 之前，resolver 的所有现有单测必须仍然通过，零行为漂移。
  Resolver behavior-invariance test: until the snapshot is wired into the resolver, all existing resolver unit tests must continue to pass with zero behavior drift.

- resolver 行为对照测试（替代发生后）：把现有 resolver 的输入从内联 affect 信号切换为 snapshot 字段时，每一个原 cautious / firewalled 触发样例必须仍然命中相同 mode；任何偏差需独立 calibration design memo + 单独 DEC。
  Resolver behavior-parity test (after the swap): when the resolver is switched from inline affect signals to snapshot fields, every existing cautious / firewalled trigger sample must still hit the same mode; any deviation requires a separate calibration design memo and a separate DEC.

- 无外部暴露 boundary regression：序列化后的 `ServerMessage` / WebSocket envelope / Unity 协议中不允许出现 `affective-signal-v1` 字面量、`affectiveSignalSchemaVersion` 字段名、`AffectiveSignalSnapshot` 中任何 unique 字段名。
  No-external-exposure boundary regression: the literal `affective-signal-v1`, the field name `affectiveSignalSchemaVersion`, and any field name unique to `AffectiveSignalSnapshot` must not appear in any serialized `ServerMessage` / WebSocket envelope / Unity protocol payload.

- 不调用 provider：测试用 builder 在被 dry-run 时不得调用任何 LLM / TTS / ASR provider；任何 vendor 客户端必须被 mock。
  No-provider-call: when the builder is dry-run in tests, it must not invoke any LLM / TTS / ASR provider; every vendor client must be mocked.

- 不接触真实用户数据：测试 fixture 仅限 `tests/fixtures/**/synthetic/**` 形态，且必须显式标注 `synthetic`；真实用户数据永远不应出现在 fixture 中。
  No real-user-data: test fixtures are restricted to `tests/fixtures/**/synthetic/**` shapes and must be explicitly labeled `synthetic`; real user data must never appear in any fixture.

- Doc 27 §3.3 兼容性：现有 §3.3 synthetic fixture 路径在 Layer 1 引入后必须仍然可重放；任何兼容性破坏需在 implementation memo 中专门解释。
  Doc 27 §3.3 compatibility: the existing §3.3 synthetic-fixture path must remain replayable after Layer 1 is introduced; any compatibility break must be addressed explicitly in the implementation memo.

---

## §14 实施准备度
## §14 Implementation Readiness

本备忘录**不**授权任何实施。下列条目只描述未来 implementation PR 需要满足的最小集合，作为后续 implementation design memo + DEC 的输入清单。

This memo authorizes **no** implementation. The following items only describe the minimum set a future implementation PR must satisfy, as input checklist for a subsequent implementation design memo and DEC.

- 新建独立 DEC（建议命名为 DEC-059 或当时下一个空号），授权对应 frozen-path 修改；DEC 必须显式引用 Doc 37 / Doc 39 / Doc 40。
  Create a separate DEC (suggested name DEC-059, or the next free number at that time) authorizing the corresponding frozen-path changes; the DEC must explicitly cite Doc 37 / Doc 39 / Doc 40.

- 实施目录归属待定：候选包括 `src/memory/`（与现有 resolver / firewall / telemetry 同包）、新增 `src/affect/`（独立子层）、或 `src/runtime/`（更通用入口）。最终选择由实施 design memo 与 owner 决定；本备忘录列出待 owner 决策项见 §16 Q1。
  Implementation directory is TBD: candidates include `src/memory/` (same package as the existing resolver / firewall / telemetry), a new `src/affect/` (independent sub-layer), or `src/runtime/` (a more general entry). The final choice is decided by the implementation design memo and the owner; see §16 Q1 for the corresponding open question.

- 新建 `AffectiveSignalSnapshot` 类型族；所有字段 `readonly`；schema version 字面量为 `"affective-signal-v1"`。
  Add the `AffectiveSignalSnapshot` type family; every field `readonly`; the schema version literal is `"affective-signal-v1"`.

- 新建 builder 模块；只接收 synthetic / dev mock / runtime metadata（D0 / D1 / D2）；显式拒绝 D3 / D4 / D5 来源。
  Add a builder module; accept only synthetic / dev mock / runtime metadata (D0 / D1 / D2); explicitly refuse D3 / D4 / D5 sources.

- 新建 synthetic fixture 测试集；不引入任何真实用户数据；fixture 必须显式标 `synthetic`。
  Add a synthetic-fixture test set; introduce no real-user data; fixtures must be explicitly labeled `synthetic`.

- 不修改 `src/types.ts`、`src/providers/interfaces.ts`、`src/contracts/**`、Unity-facing contract、WebSocket envelope、`ServerMessage`。
  Do not modify `src/types.ts`, `src/providers/interfaces.ts`, `src/contracts/**`, the Unity-facing contract, the WebSocket envelope, or `ServerMessage`.

- 不修改 `src/routing/**`，除非未来某个独立 DEC 显式允许（与 Doc 37 §11 Q7 保持一致）。
  Do not modify `src/routing/**` unless a future separate DEC explicitly allows it (consistent with Doc 37 §11 Q7).

- 文档更新：Doc 28 GAP register 增加对应 GAP-12（或当时下一个 GAP 编号）卡片；Doc 37 §4.5 / §5.2 / §7.1 视情况由 implementation memo 触发的 status 更新；Doc 27 / Doc 38 仅在 implementation 触动相关字段时才更新。
  Documentation updates: Doc 28 GAP register gains a corresponding GAP-12 (or whatever is the next free GAP number at that time) card; Doc 37 §4.5 / §5.2 / §7.1 status updates as triggered by the implementation memo; Doc 27 / Doc 38 are updated only when the implementation touches the relevant fields.

- gate verify 必须通过；frozen-path 例外清单按当时实际触动的 src 路径申请。
  `gate verify` must pass; the frozen-path exception list is requested based on the actually-touched src paths at the time.

- 实施过程中若发现 v1 字段集合不足以承载真实使用场景，应停止并发起 schema v2 升级议题，而非偷偷扩张 v1 字段语义。
  If during implementation the v1 field set is found insufficient for the real usage scenario, halt and raise a schema-v2 upgrade ticket, rather than silently widening v1 field semantics.

---

## §15 真实信号前置门槛
## §15 Governance Gates Before Real Signals

本节把 Doc 39 §15 的 14 道 readiness gate 与 §10 多模态采集准备度按"信号家族"重新组织，作为未来 Layer 1 v2 / v3 接入真实信号时必须分别完成的前置门槛。

This section reorganizes the fourteen readiness gates from Doc 39 §15 and the multimodal collection readiness items from §10 into a "signal-family" view, as the family-specific preconditions a future Layer 1 v2 / v3 must satisfy before ingesting real signals.

- 接入真实用户文本（D3）以驱动 `currentTextFragility` 之前：用户必须明确同意 telemetry consent 与 memory consent 中相关项；retention 默认必须文档化；删除 / 导出路径必须设计完毕；具备资质的执业律师必须完成相关合规审查；owner DEC 必须落地。
  Before ingesting real user text (D3) to drive `currentTextFragility`: the user must explicitly grant the relevant items inside telemetry consent and memory consent; retention defaults must be documented; the deletion / export path must be designed; qualified counsel must complete the relevant compliance review; the owner DEC must land.

- 接入麦克风 / 韵律（D4 voice）以填充 `voiceProsodyPlaceholder` 之前：必须满足独立 microphone-modality consent；本地优先抽取 prosody 特征并立刻丢弃原始音频；任何上传须最小化；vendor（特别是 ASR）必须已通过 Doc 39 §11 vendor review；若涉及海外 VPS，跨境审查必须先完成。
  Before ingesting microphone / prosody (D4 voice) to populate `voiceProsodyPlaceholder`: standalone microphone-modality consent must be granted; prosody features must be extracted locally and raw audio must be dropped immediately; any upload must be minimized; vendors (notably ASR) must have passed Doc 39 §11 vendor review; if overseas VPS is involved, cross-border review must be completed first.

- 接入摄像头 / 表情（D4 visual）以填充 `visualSignalPlaceholder` 之前：必须满足独立 camera-modality consent；按 Doc 39 §10 最高限制级处理；默认本地、默认不留存；与人脸识别能力不得捆绑；面部特征向量也属于生物识别，上行必须独立跨境审查。
  Before ingesting camera / facial (D4 visual) to populate `visualSignalPlaceholder`: standalone camera-modality consent must be granted; handle at the strictest tier per Doc 39 §10; default local, default no retention; must never be bundled with face-recognition capability; facial-feature vectors are biometric, and any upstream transmission requires a separate cross-border review.

- 接入距离 / 沉默（D4 low-intrusion）以填充 `proximityBucket` / `silenceDurationBucket` 之前：用户必须看到清晰、上下文相关的解释；提供独立 opt-out；信号桶化必须发生在采集源头；禁止与精细位置或生物识别字段联结。
  Before ingesting proximity / silence (D4 low-intrusion) to populate `proximityBucket` / `silenceDurationBucket`: the user must see a clear, context-relevant explanation; standalone opt-out must be available; bucketing must happen at the source; joining with fine-grained location or biometric fields is forbidden.

- 将 snapshot 数据用于训练（D6）之前：必须已经满足产品使用同意之外的独立 training-data consent；D6 必须与产品记忆与 telemetry 分离存储；样本级排除路径必须实现；默认禁止 D5 数据进入 D6；任何 model fine-tuning 需要独立 DEC。
  Before using snapshot data for training (D6): a standalone training-data consent distinct from product-use consent must exist; D6 must be stored separately from product memory and telemetry; per-sample exclusion paths must be implemented; D5 must not enter D6 by default; any model fine-tuning requires a separate DEC.

- 跨境 / 海外 VPS 持久化 snapshot 派生数据之前：必须由具备资质的执业律师完成跨境数据审查；vendor / subprocessor 已审查；owner DEC 落地；同意 UX 中必须显式呈现 cross-border consent。
  Before persisting snapshot-derived data on cross-border / overseas VPS: cross-border data review by qualified counsel must be completed; the vendor / subprocessor must have been reviewed; the owner DEC must land; cross-border consent must be explicitly surfaced in the consent UX.

- vendor 处理（例如 ASR / 云端韵律抽取）之前：vendor 清单必须经 owner 审查；发给 provider 的数据已最小化；provider retention 与 log 政策已审查；provider 必须已落到生产白名单。
  Before vendor processing (e.g. ASR / cloud-side prosody extraction): the vendor list must be owner-reviewed; data sent to the provider must be minimized; the provider's retention and log policies must be reviewed; the provider must already be on the production allow-list.

- 路演 / 投资人 demo 真实采集之前：必须存在专门 demo-data policy（同意脚本 / retention / 删除路径 / 参与者范围 / 未成年规避等）；按 §15 单独评估。
  Before roadshow / investor-demo real-data capture: a dedicated demo-data policy must exist (consent script / retention / deletion path / participant scope / minor avoidance, etc.); evaluated separately per §15.

任何一项缺失都构成不可上线条件；Doc 40 v1 实施本身也必须确保上述每一道 gate 在 v1 阶段都没有被实际打开。

Any single missing item is a non-shippable condition; the Doc 40 v1 implementation itself must ensure that none of the above gates is actually opened in the v1 phase.

---

## §16 待 owner 决策
## §16 Open Questions

下列问题留待 owner 决策；本备忘录不预设答案。

The following questions are left for owner decision; this memo presumes no answers.

- Q1：Layer 1 在工程层应该落到 `src/memory/`、新建 `src/affect/`、还是 `src/runtime/`？三者各有取舍：`src/memory/` 与现有 resolver / firewall / telemetry 同包，演化阻力最小；`src/affect/` 独立子层，符合 Doc 37 五层架构语义；`src/runtime/` 更通用，便于未来扩展到 routing-side 信号聚合。
  Q1: Should Layer 1 land under `src/memory/`, a new `src/affect/`, or `src/runtime/` at the engineering level? Trade-offs: `src/memory/` shares the package with the existing resolver / firewall / telemetry and has the lowest evolution friction; `src/affect/` is an independent sub-layer aligned with Doc 37's five-layer semantics; `src/runtime/` is more general and accommodates future routing-side signal aggregation.

- Q2：`AffectiveSignalSnapshot` 是先被 `MemoryUseModeResolver` 直接消费（替代当前内联 affect 信号），还是先由未来 Layer 2 `FeelingPolicyState` 消费、resolver 再消费 `FeelingPolicyState`？前者改动更小但跳过 Layer 2；后者更符合 Doc 37 §5 架构方向但工作量更大。
  Q2: Should `AffectiveSignalSnapshot` first be consumed directly by `MemoryUseModeResolver` (replacing the current inline affect signals), or should it first be consumed by a future Layer 2 `FeelingPolicyState` with the resolver then consuming `FeelingPolicyState`? The former is a smaller change but skips Layer 2; the latter aligns with Doc 37 §5 but takes more work.

- Q3：v1 是否保留 `currentTextFragility`？保留意味着 builder 至少需要某种 fragility 派生逻辑，存在不慎触发 D3 处理的风险；不保留则 v1 与现有 GAP-10 资源面更窄。
  Q3: Should v1 keep `currentTextFragility`? Keeping it means the builder needs some kind of fragility derivation logic, with a non-trivial risk of inadvertently processing D3; dropping it leaves v1's signal surface narrower than the existing GAP-10 path.

- Q4：v1 是否应当严格 synthetic-only，直到 consent UX 草案与 Privacy Notice 草案存在为止？这是一个 caution-side 决策，正向收益是把治理风险降到最低，反向代价是 v1 阶段无法对真实交互做任何 calibration 输入。
  Q4: Should v1 be strictly synthetic-only until the consent UX draft and the Privacy Notice draft exist? This is a caution-side decision: the upside is minimizing governance risk, the downside is that no calibration input from real interactions is possible during v1.

- Q5：Doc 27 §3.3 评分场景所需的最小信号集是什么？候选包括（a）只需 `fragileTextAnchorsHit` + `silenceDurationBucket`；（b）再加 `interruptionRecent`；（c）再加 `userPacingHint`。最终选择应由 Doc 27 evaluator 与 implementation memo 共同决定。
  Q5: What is the minimum signal set needed by Doc 27 §3.3 scoring scenarios? Candidates include (a) only `fragileTextAnchorsHit` + `silenceDurationBucket`; (b) plus `interruptionRecent`; (c) plus `userPacingHint`. The final choice should be made jointly by the Doc 27 evaluator and the implementation memo.

- Q6：silence / proximity 是否永远只以 bucket 形式存在？还是允许在 v3+ 阶段保留更精细分辨率（同时满足 Doc 39 §10 / §15）？bucket-only 路径更治理友好。
  Q6: Should silence / proximity always exist only in bucket form? Or, in v3+, may finer resolutions be retained (subject to Doc 39 §10 / §15)? The bucket-only path is more governance-friendly.

- Q7：voice / visual placeholder 应当现在就存在于类型定义中，还是等到 Doc 39 §15 相关 gate 接近关闭时才加入？前者好处是显式提醒未来扩展点；后者好处是避免"类型存在但永远 undefined"的认知负担。
  Q7: Should the voice / visual placeholders exist in the type definition now, or be added only when the relevant Doc 39 §15 gates approach closure? The former benefits future-extension visibility; the latter avoids the cognitive load of "the type exists but is always undefined".

- Q8：snapshot 是否应当包含 `governanceMode` 字段？包含意味着每个 snapshot 自带治理标识，便于审计；不包含则依赖外部上下文判定。
  Q8: Should the snapshot include a `governanceMode` field? Including it gives every snapshot a self-carried governance label that aids audit; excluding it defers governance-mode determination to external context.

- Q9：Layer 1 实施是否必须等到 Privacy Notice / Consent Form 草案落地之后？严格 synthetic-only 的 v1 是否可以不依赖这些草案？
  Q9: Must Layer 1 implementation wait until the Privacy Notice / Consent Form drafts have landed? Or can a strictly synthetic-only v1 proceed without depending on those drafts?

- Q10：Doc 35（GAP-09 design memo）与 Doc 36（GAP-10 design memo）是否应当在 Layer 1 实施之前补录入 `Docs/DOC_MANIFEST.json`，以确保 implementation review 视野完整？
  Q10: Should Doc 35 (GAP-09 design memo) and Doc 36 (GAP-10 design memo) be added to `Docs/DOC_MANIFEST.json` before Layer 1 implementation, to ensure the implementation review covers a complete document set?

---

## §17 非目标
## §17 Non-goals

本备忘录显式不做下列任何事，避免被任何下游 contributor 错误解读为"已被批准 / 已被覆盖"。

This memo explicitly does NOT do any of the following, so that no downstream contributor may mistakenly read it as "already approved / already covered".

- 不实现任何代码（no implementation）。
  No implementation.

- 不收集任何真实用户数据（no real-user data）。
  No real-user data.

- 不启用任何 telemetry（no telemetry enablement）。
  No telemetry enablement.

- 不进行任何多模态采集（no multimodal capture）。
  No multimodal capture.

- 不构建任何分类器 / 模型（no classifier）。
  No classifier.

- 不进行任何诊断（no diagnosis）。
  No diagnosis.

- 不引入 VAD / MoE 模型（no VAD / MoE）。
  No VAD / MoE.

- 不构建训练数据集（no training dataset）。
  No training dataset.

- 不接入任何 vendor（no vendor integration）。
  No vendor integration.

- 不修改 `src/types.ts`（no `src/types.ts` change）。
  No `src/types.ts` change.

- 不修改 WebSocket / Unity / `ServerMessage`（no WebSocket / Unity / `ServerMessage` change）。
  No WebSocket / Unity / `ServerMessage` change.

- 不实现 Layer 4 / Layer 5（no Layer 4 / Layer 5 implementation）。
  No Layer 4 / Layer 5 implementation.

- 不启动 Rule B / Rule C（no Rule B / Rule C activation）。
  No Rule B / Rule C activation.

- 不执行 official measurement（no official measurement）。
  No official measurement.

- 不主张任何合规结论（no legal compliance claim）。
  No legal compliance claim.

- 不创建任何 DEC（no DEC）。
  No DEC.

- 不修改 DOC_MANIFEST（no DOC_MANIFEST modification）。
  No DOC_MANIFEST modification.

- 不退役任何既有 DEC（no DEC retirement）。
  No DEC retirement.

- 不处理 Walla WEM 未追踪文件（no handling of the untracked Walla WEM file）。
  No handling of the untracked Walla WEM file.

---

## §18 变更记录
## §18 Change Log

| 日期 / Date | 版本 / Version | 变更 / Change |
| --- | --- | --- |
| 2026-05-18 | v0.1 | Initial draft. Pre-implementation design memo for HIMO Core Runtime vNext Layer 1 `AffectiveSignalSnapshot`. Status `Operational · Design Memo · Pre-implementation · Non-frozen · NOT implementation approval · Gated by Doc 39`. Bilingual throughout: Chinese paragraph first, English paragraph follows, no language-prefix labels. Sections covered: §0 status & metadata; §1 why Layer 1 exists (decoupling affect-signal aggregation from orchestrator / resolver inline assembly, while inheriting Doc 39 hard constraints); §2 three-layer positioning (HIMO Core Runtime / Joi product application / company governance); §3 current evidence (GAP-10 resolver inline path, GAP-11 in-process counters, Doc 37 §4.5 / §5.2 / §7.1, Doc 39 §15); §4 what `AffectiveSignalSnapshot` is (low-dimensional / versioned / readonly / internal-only) plus a v1 candidate field table; §5 data classes and governance binding (D0 / D1 / D2 only in v1; D3 / D4 / D5 / D6 forbidden); §6 candidate signal families (text fragility / timing / memory-context / safety boundary / future voice prosody placeholder / future visual & proximity placeholder); §7 non-classifier principle (signal buckets, not psychological / medical / personality claims; policy-useful, not identity-defining); §8 relationship to GAP-10 (resolver behavior unchanged in v1; future replacement requires separate DEC); §9 relationship to GAP-11 (future correlation context only, in-process boundary preserved); §10 relationship to Layer 4 / `ExpressionIntent` (no expression intent; product layer does not read snapshot); §11 schema versioning (`affective-signal-v1`; explicit bump-triggering changes); §12 readonly and immutability (`readonly` fields; `Object.freeze` not required; no in-place mutation); §13 testing strategy (snapshot builder unit tests / schema-version presence / no-raw-content regression / D3-D4-D5 rejection / placeholder guard / resolver invariance and parity / no-external-exposure boundary regression / no-provider-call / no real user data / Doc 27 §3.3 compatibility); §14 implementation readiness (DEC-059 placeholder; src directory TBD; type family; builder; synthetic-fixture tests; no `src/types.ts` / `src/routing/**` changes); §15 governance gates before real signals (per-signal-family preconditions inheriting Doc 39 §15); §16 open questions Q1–Q10 for owner decision; §17 non-goals; §18 this change log. No code written. No DEC created. No frozen-path authorization requested. No retirement of any DEC. No modification of `src/**`, `tests/**`, `scripts/**`, `package.json`, `CHANGELOG.md`, `Docs/DOC_MANIFEST.json`, or Doc 27 / 28 / 35 / 36 / 37 / 38 / 39 bodies. No real-user telemetry enabled. No multimodal collection started. No vendor onboarded. No LLM / TTS / ASR call. No official measurement. No legal compliance claim. The untracked file `Docs/Manus_Reports/Walla 情感模型（WEM）在 HIMO Core Runtime 中的技术实现蓝图.md` remains untracked. External Manus advice about future passive prosody collection is acknowledged in §1 / §6.5 but is gated by Doc 39 §15, not approved by this memo. |

---

*End of document.*
