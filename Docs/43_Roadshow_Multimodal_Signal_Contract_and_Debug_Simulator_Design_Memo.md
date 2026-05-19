# Doc 43 — Roadshow 多模态信号 contract 与 Debug Simulator 设计 memo
# Doc 43 — Roadshow Multimodal Signal Contract and Debug Simulator Design Memo

## §0 文档状态
## §0 Document Status

Operational · Implementation Design Memo · Pre-implementation · Non-frozen · NOT implementation approval · Gated by Doc 39 / Doc 40 / Doc 42 v0.3 / DEC-061.

本 memo 仅为未来 Work Package C1 / DEC-062 implementation 的前置设计文档；其本身不是实施授权、不是 DEC、不消耗 DEC-062 编号。任何对 `src/**` / `tests/**` / `scripts/**` / `public/**` / `DECISION_LOG.md` / `Docs/DOC_MANIFEST.json` 的修改都必须由后续独立 DEC-062（或独立 Governance Record）立案、并通过 `bash scripts/joi-after-action-gate.sh commit` 走 gate 流程。本 memo 不接真实摄像头、不接真实麦克风、不接 MacBook / iPhone / iPad 实采、不训练任何模型、不接真实用户数据、不调用 LLM / TTS / ASR / vendor / 任何外部服务、不发起任何网络请求、不写盘外资源、不修改 `src/types.ts` / `src/providers/interfaces.ts` / `ServerMessage` / WebSocket envelope / Unity-facing contract、不修改 `src/affect/**` / `src/memory/**` / `src/orchestrator/duplexOrchestrator.ts`、不访问 `process.env`。未来 DEC-062 implementation 仅可通过 isolated feature-flag helper 读取 `JOI_ROADSHOW_INGEST_ENABLED`，且 flag 默认 `false`；C0 阶段 runtime 中**不存在**此 flag。

This memo is the pre-implementation design document for a future Work Package C1 / DEC-062 only; it is not an implementation authorization, not a DEC, and does not consume the DEC-062 number. Any change under `src/**` / `tests/**` / `scripts/**` / `public/**` / `DECISION_LOG.md` / `Docs/DOC_MANIFEST.json` must be authorized by a subsequent separate DEC-062 (or a separate Governance Record) and committed through `bash scripts/joi-after-action-gate.sh commit`. This memo ingests no real camera, no real microphone, no MacBook / iPhone / iPad capture; trains no model; ingests no real-user data; calls no LLM / TTS / ASR / vendor / external service; performs no network request; writes no disk resource; does not modify `src/types.ts` / `src/providers/interfaces.ts` / `ServerMessage` / WebSocket envelope / the Unity-facing contract; does not modify `src/affect/**` / `src/memory/**` / `src/orchestrator/duplexOrchestrator.ts`; does not read `process.env`. A future DEC-062 implementation may only read `JOI_ROADSHOW_INGEST_ENABLED` through an isolated feature-flag helper, with the flag defaulting to `false`; this flag does NOT exist in runtime during C0.

非主张：本 memo 不主张 runtime 行为已改变、不主张已采集任何真实多模态信号、不主张已完成 Scenario 3.3、不主张已完成 Round-2A、不主张已进行 official measurement、不主张已满足 PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法合规。本 memo 不是法律意见。TML interaction model 仍仅为 research candidate，**不进入** Doc 43 / Work Package C1 / DEC-062 scope；任何 TML 接入必须按 `Docs/Manus_Reports/TML_Interaction_Model_Research_Index.md` §4 路径独立立案。

Non-claims: this memo does not claim runtime behavior has changed, does not claim any real multimodal signal has been collected, does not claim Scenario 3.3 has passed, does not claim Round-2A has been completed, does not claim any official measurement has been performed, does not claim PIPL / DSL / CSL / Generative-AI Interim Measures compliance. This memo is not legal advice. The TML interaction model remains a research candidate only and is **excluded** from Doc 43 / Work Package C1 / DEC-062 scope; any TML wiring must be authorized separately following the `Docs/Manus_Reports/TML_Interaction_Model_Research_Index.md` §4 path.

### §0.A v0.2 状态摘要（C2-A 治理修订）
### §0.A v0.2 Status Summary (C2-A governance amendment)

**v0.2 与 v0.1 的差异**：DEC-062 已实施（commit `0248cd2` + UI 微调 `6d531da`，HEAD = `6d531da`），Work Package C1 完成；本次 v0.2 是 Work Package C2-A **治理 / 设计修订**（owner 锁定，2026-05-19），**不**实施任何 endpoint、**不**修改 `src/**` / `tests/**` / `public/**`，仅在 §7 / §9 / §10 / §11 / §13 中追加 v0.2 amendment 块，把未来 **DEC-063** Roadshow HTTP Ingest Bridge implementation 的范围、feature flag 语义、Origin 策略、debug panel 集成方式、文件 scope、open question 落子锁定。本节本身不预授权 DEC-063 implementation；DEC-063 implementation 必须在后续独立 owner-authorized session 中发布。

**v0.2 vs v0.1**: DEC-062 has landed (commit `0248cd2` plus UI tweak `6d531da`, HEAD = `6d531da`), Work Package C1 complete; this v0.2 is the Work Package C2-A **governance / design amendment** (owner-locked 2026-05-19), implements **no** endpoint, modifies **no** `src/**` / `tests/**` / `public/**`, and only appends v0.2 amendment blocks to §7 / §9 / §10 / §11 / §13 — locking the scope, feature-flag semantic, Origin policy, debug-panel integration, file scope, and open-question status for the future **DEC-063** Roadshow HTTP Ingest Bridge implementation. This block does NOT pre-authorize the DEC-063 implementation; the DEC-063 implementation must be published in a subsequent owner-authorized session.

## §1 为什么需要 Doc 43 与 Work Package C1 / DEC-062
## §1 Why Doc 43 and Work Package C1 / DEC-062 Exist

DEC-061 已落地（commit `f2683ae`）HIMO Core Runtime 的第一条 Layer 1 → MemoryManager 安全信号通路：feature-flagged `safetyStateHint` additive merge，raw `currentUserText` fragile fallback 保留可用，4 个受控 Layer 1 token 进入 `src/orchestrator/duplexOrchestrator.ts`，Unity-facing contract / `ServerMessage` / WebSocket envelope 一字未动，Doc 39 §15 全部 14 项 readiness gate 保持关闭。

DEC-061 has landed (commit `f2683ae`) the first Layer 1 → MemoryManager safety signal path inside HIMO Core Runtime: a feature-flagged `safetyStateHint` additive merge, the raw `currentUserText` fragile fallback preserved, four controlled Layer 1 tokens introduced into `src/orchestrator/duplexOrchestrator.ts`; the Unity-facing contract / `ServerMessage` / WebSocket envelope stay untouched; all 14 Doc 39 §15 readiness gates remain closed.

Phase 2 P0 路演（roadshow）演示场景要求 Joi 在 demo 期能"感知"以下信号：用户与屏幕的距离、注视方向、姿态、语速、嗓音能量、沉默时段、当前交互状态、信号置信度。这些信号在 Phase 1 production 路径**不存在**——既无多模态采集（mic / camera / facial / gaze / posture / proximity 全部未接入），也无真实用户 telemetry / classifier / VAD / MoE / 训练数据集。Roadshow 演示需要在**完全合规、零真实数据**的前提下，让 debug panel 与未来的 `apple_bridge` 都能用同一份 contract 把这些信号灌入 HIMO Core Runtime。

The Phase 2 P0 roadshow demo scenarios require Joi to "perceive" the following signals during demos: user-to-screen distance, gaze direction, posture, speech pace, voice energy, silence span, current interaction state, and signal confidence. None of these exist on the Phase 1 production path — there is no multimodal capture (mic / camera / facial / gaze / posture / proximity all uningested), no real-user telemetry, no classifier / VAD / MoE / training dataset. The roadshow demo must let the debug panel and a future `apple_bridge` feed these signals into HIMO Core Runtime under one shared contract, while remaining fully compliant and consuming zero real data.

Doc 43 锁定该 contract 的形状、debug panel 的显示区域、本地 simulator 的能力面，以及未来 DEC-062 implementation 的文件范围与边界——以便明天 Win11 + MacBook Pro 双端开发启动后，simulator 与 `apple_bridge` 的差异仅是 `source` 字段从 `"demo_simulator"` 换成 `"apple_bridge"`，debug panel / 验证器 / 测试无需重写。

Doc 43 locks the shape of that contract, the debug-panel display section, the local simulator's surface, and the file scope and boundaries for the future DEC-062 implementation — so that once tomorrow's Win11 + MacBook Pro dual-end development kicks off, the only difference between the simulator and `apple_bridge` is the `source` field switching from `"demo_simulator"` to `"apple_bridge"`, with the debug panel / validator / tests requiring no rewrite.

## §2 基线
## §2 Baseline

基线 commit：`f2683ae`（origin/main，HEAD；`feat(orchestrator): wire Layer 1 derived inputs into memory context behind flag`，DEC-061 implementation）。

Baseline commit: `f2683ae` (origin/main, HEAD; `feat(orchestrator): wire Layer 1 derived inputs into memory context behind flag`, DEC-061 implementation).

DEC-061 实施后 production-path 邻接事实：

Post-DEC-061 production-path adjacency facts:

- 全套测试矩阵：807 passed / 1 skipped / 47 test files（含 DEC-061 新增 44 cases）。
- `src/orchestrator/duplexOrchestrator.ts` 已含 `LAYER1_SAFETY_MODES = {"safety", "deescalation", "boundary"}` 本地 set、`isLayer1ProductionWiringEnabled()` per-call flag-parse、`buildLayer1HelperSnapshot()` helper（`dataClass="D2"` / `sourceMode="runtime_heuristic"` / `governanceMode="dev_only"` / capabilities 全 false）、`buildMemoryContext` flag-gated additive merge。
- `src/affect/**` 由 DEC-059 锁定；DEC-061 仅消费既有 `buildAffectiveSignalSnapshot` / `toMemoryUseModeAffectiveInputs` / `V1_CAPABILITIES_DEFAULT` 三个公共导出。
- `src/memory/**` 全部未在 DEC-061 中修改：`MemoryManager` / `MemoryUseModeResolver` / `MemoryFirewall` / `MemoryTelemetry` / `MemoryUseModeSignalSnapshot` 类型保持 DEC-060 形状。
- `src/types.ts`：永久冻结；`ClientMessage` / `ServerMessage` 联合在 line 448 / 506 锁定，DEC-061 之后**未**新增任何 discriminant。
- `src/providers/interfaces.ts`：永久冻结。
- `tests/affect/affectiveSignalSnapshotBoundary.test.ts` 已经被 Doc 42 v0.3 / DEC-061 授权做了**最小化** specified-consumer 例外修订（commit `f2683ae` 中 `+880/-3` 改动的一部分）：唯一允许 `src/orchestrator/duplexOrchestrator.ts` 出现 4 个受控 Layer 1 token，其它路径 + 其它 token 仍拒收。Doc 43 / 未来 DEC-062 **不再**触动该文件，也不放宽其例外集合。
- `public/debug.html` 仍是 1070 行单文件 dark-theme debug panel，通过 WebSocket 消费 `debug_snapshot`，DOM 按 `el(id).textContent = value` 更新。未持有任何 roadshow / multimodal 字段。
- `src/websocket/server.ts` / `src/websocket/protocol.ts`：未在 DEC-061 中修改；当前 inbound `ClientMessage` 联合仅识别 5 种 type：`start_session` / `audio_chunk` / `inject_text_turn` / `set_mode` / `debug_snapshot`（外加 `heartbeat` typeguard）。任何新增 type 都会要求扩 `src/types.ts`（永久冻结）——Doc 43 因此**显式拒绝**走 `ClientMessage` 联合添加 `roadshow_signal_v1` 这条路。
- Doc 39 §15 14 项 readiness gate 在 DEC-061 之后保持全闭。
- Untracked Walla WEM 文件保持原样，全程不触碰。

- Full test matrix: 807 passed / 1 skipped / 47 test files (including 44 cases newly added by DEC-061).
- `src/orchestrator/duplexOrchestrator.ts` now carries the file-local `LAYER1_SAFETY_MODES = {"safety", "deescalation", "boundary"}` set, the per-call `isLayer1ProductionWiringEnabled()` flag parse, the `buildLayer1HelperSnapshot()` helper (`dataClass="D2"` / `sourceMode="runtime_heuristic"` / `governanceMode="dev_only"` / capabilities all-false), and the flag-gated additive merge inside `buildMemoryContext`.
- `src/affect/**` is locked by DEC-059; DEC-061 only consumes the three public exports `buildAffectiveSignalSnapshot` / `toMemoryUseModeAffectiveInputs` / `V1_CAPABILITIES_DEFAULT`.
- `src/memory/**` was untouched by DEC-061: `MemoryManager` / `MemoryUseModeResolver` / `MemoryFirewall` / `MemoryTelemetry` / `MemoryUseModeSignalSnapshot` retain their DEC-060 shape.
- `src/types.ts`: permanently frozen; the `ClientMessage` / `ServerMessage` unions are locked at lines 448 / 506 and DEC-061 added no discriminant.
- `src/providers/interfaces.ts`: permanently frozen.
- `tests/affect/affectiveSignalSnapshotBoundary.test.ts` has already received its minimal specified-consumer exception revision under Doc 42 v0.3 / DEC-061 (part of the `+880/-3` change in `f2683ae`): only `src/orchestrator/duplexOrchestrator.ts` is allowed to carry the four controlled Layer 1 tokens; every other path + every other token is still rejected. Doc 43 and the future DEC-062 do NOT further touch this file and do NOT widen its exception set.
- `public/debug.html` remains the 1070-line single-file dark-theme debug panel, consuming `debug_snapshot` over WebSocket, updating the DOM via `el(id).textContent = value`. It carries no roadshow / multimodal field.
- `src/websocket/server.ts` / `src/websocket/protocol.ts`: untouched by DEC-061; the inbound `ClientMessage` union currently recognises five types — `start_session` / `audio_chunk` / `inject_text_turn` / `set_mode` / `debug_snapshot` (plus the `heartbeat` typeguard). Any new type would require extending `src/types.ts` (permanently frozen) — Doc 43 therefore **explicitly rejects** adding a `roadshow_signal_v1` discriminant to the `ClientMessage` union.
- Doc 39 §15's 14 readiness gates remain fully closed after DEC-061.
- The untracked Walla WEM file is preserved as is and is never touched.

## §3 RoadshowSignal contract（v1，demo-only 低维元数据）
## §3 RoadshowSignal Contract (v1, demo-only low-dimensional metadata)

Doc 43 锁定 `RoadshowSignal` v1 schema 如下（TypeScript 类型示意；未来 DEC-062 implementation 时落到 `src/roadshow/roadshowSignalTypes.ts` 与 zod schema `src/roadshow/roadshowSignalValidator.ts`，不进入 `src/types.ts`、不进入 `ClientMessage` / `ServerMessage` 联合）：

Doc 43 locks the `RoadshowSignal` v1 schema as follows (TypeScript types shown illustratively; the future DEC-062 implementation will land them in `src/roadshow/roadshowSignalTypes.ts` plus a zod schema in `src/roadshow/roadshowSignalValidator.ts`, with NO entry into `src/types.ts` or the `ClientMessage` / `ServerMessage` unions):

```ts
// 仅供 Doc 43 设计参考；C0 阶段 runtime 中此类型不存在。
// Reference type for Doc 43 only; this type does NOT exist in runtime during C0.

export type RoadshowSource = "demo_simulator" | "apple_bridge";

export type RoadshowProximity = "near" | "normal" | "far" | "absent" | "unknown";
export type RoadshowGaze = "toward_screen" | "away" | "unknown";
export type RoadshowPosture = "leaning_in" | "neutral" | "leaning_back" | "unknown";
export type RoadshowSpeechPace =
  | "slow"
  | "normal"
  | "fast"
  | "interrupted"
  | "unknown";
export type RoadshowVoiceEnergy = "low" | "normal" | "high" | "unknown";
export type RoadshowSilence = "none" | "short" | "long";
export type RoadshowInteractionState =
  | "calm"
  | "low"
  | "anxious"
  | "angry"
  | "fragile"
  | "seeking_closeness"
  | "boundary";

export interface RoadshowSignal {
  readonly source: RoadshowSource;
  readonly timestampMs: number; // epoch ms; non-monotonic across emitter clocks
  readonly sessionId?: string;  // opaque, reuses existing WS session id when available
  readonly turnId?: string;     // opaque
  readonly proximity: RoadshowProximity;
  readonly gaze: RoadshowGaze;
  readonly posture: RoadshowPosture;
  readonly speechPace: RoadshowSpeechPace;
  readonly voiceEnergy: RoadshowVoiceEnergy;
  readonly silence: RoadshowSilence;
  readonly interactionState: RoadshowInteractionState;
  readonly confidence: number; // [0, 1]
}
```

Contract 严格规则（DEC-062 implementation 必须在 zod schema + 单元测试中守护）：

Contract strict rules (the future DEC-062 implementation MUST guard these in the zod schema plus unit tests):

- **`source` 封闭枚举 v1**：仅 `"demo_simulator"` 与 `"apple_bridge"` 合法；其它任何字符串拒收。`"real_sensor"` / `"fused_classifier"` / `"external_vendor"` 等候选**不**在 v1 中。
  **`source` is a closed v1 enum**: only `"demo_simulator"` and `"apple_bridge"` are valid; every other string is rejected. Candidates like `"real_sensor"` / `"fused_classifier"` / `"external_vendor"` are NOT in v1.
- **8 个分类字段全部封闭枚举**：每个字段都显式包含 `"unknown"` / `"none"` 等 refuse-to-classify 出口；调用方可永远选择不分类。
  **All 8 categorical fields are closed enums**: every field explicitly carries a `"unknown"` / `"none"` refuse-to-classify exit; the caller may always opt out of classification.
- **`confidence ∈ [0, 1]`**：必须为有限数；NaN / Infinity / 负数 / 大于 1 一律拒收。Simulator 默认 `1.0`；`leaving_frame` 场景默认 `0.6`（参见 §8 S5）。
  **`confidence ∈ [0, 1]`**: must be a finite number; NaN / Infinity / negative / greater-than-1 are all rejected. The simulator defaults to `1.0`; the `leaving_frame` scenario defaults to `0.6` (see §8 S5).
- **`timestampMs` 必须为非负有限数**；不要求跨 emitter 单调（不同 source 时钟漂移属预期）。
  **`timestampMs` must be a non-negative finite number**; cross-emitter monotonicity is NOT required (clock drift across sources is expected).
- **`sessionId` / `turnId` 为不透明字符串**：复用既有 WebSocket session id 是被允许的（不会引入新 PII，因为既有 session id 不携带用户身份）；不携带身份信息；为空允许；空字符串拒收。
  **`sessionId` / `turnId` are opaque strings**: reuse of existing WebSocket session ids is permitted (no new PII because those ids carry no user identity); they carry no identity; absence is permitted; empty strings are rejected.
- **未声明字段一律拒收（strict mode）**：zod schema 用 `.strict()`，避免未来 emitter 把额外字段（包括 forbidden raw key）藏进 payload。
  **Unknown fields are always rejected (strict mode)**: the zod schema uses `.strict()` so future emitters cannot smuggle extra fields (including any forbidden raw key) into the payload.

`interactionState` 设计原则（**owner 锁定**）：

`interactionState` design principle (**owner-locked**):

- v1 simulator 内只通过显式按钮 / 场景手动 emit `interactionState`；不做自动推断。
  In v1 the simulator emits `interactionState` only via explicit buttons / scenarios; no auto-inference.
- 任何让 `apple_bridge` 或未来 emitter 根据 classifier / VAD / MoE 推断 `interactionState` 的升级路径都属于 Doc 39 §15 D1 (raw-text 处理) / D3-D5 (multimodal classifier) 升级，必须在升级前关闭对应 readiness gate 并由独立 DEC 立案。Doc 43 / Work Package C1 / DEC-062 **不**做此升级。
  Any upgrade path that lets `apple_bridge` or a future emitter infer `interactionState` from a classifier / VAD / MoE is a Doc 39 §15 D1 (raw-text processing) / D3-D5 (multimodal classifier) upgrade and must close the corresponding readiness gate plus be authorized by a separate DEC before the upgrade. Doc 43 / Work Package C1 / DEC-062 do NOT perform this upgrade.

## §4 FORBIDDEN_RAW_KEYS（硬约束）
## §4 FORBIDDEN_RAW_KEYS (hard guarantee)

未来 DEC-062 implementation 的 `validateRoadshowSignal()` 必须在 schema 检测之前**先**做 forbidden-key rejection（与 DEC-059 `src/affect/affectiveSignalSnapshotBuilder.ts:FORBIDDEN_RAW_CONTENT_KEYS` 同款风格、独立常量），任何下列 key 出现在 input payload **立即抛错**，与 value 无关：

The future DEC-062 implementation's `validateRoadshowSignal()` must perform forbidden-key rejection **before** schema validation (using the same style as DEC-059's `src/affect/affectiveSignalSnapshotBuilder.ts:FORBIDDEN_RAW_CONTENT_KEYS`, but as a distinct constant). Any of the following keys appearing in the input payload throws **immediately**, regardless of value:

- DEC-059 既有集合（roadshow contract 完整继承）：
  Existing DEC-059 set (inherited verbatim by the roadshow contract):
  - `currentUserText`
  - `rawUserText`
  - `userText`
  - `rawText`
  - `transcript`
  - `rawTranscript`
  - `userMessage`
  - `messageText`
  - `rawAudio`
  - `audioBuffer`
  - `rawVideo`
  - `videoFrame`
  - `imageFrame`
  - `faceEmbedding`
  - `gazeVector`
- Roadshow-specific 扩展（专门拦截 `apple_bridge` 未来可能过度共享的字段）：
  Roadshow-specific extensions (specifically blocking fields that `apple_bridge` might over-share in the future):
  - `roadshowImageBuffer`
  - `roadshowAudioBuffer`
  - `roadshowVideoBuffer`
  - `depthMap`
  - `facialKeypoints`
  - `boundingBoxes`
  - `poseKeypoints`
  - `cameraFrame`
  - `microphoneSample`
  - `lidarPoints`
  - `eyeTrackingVector`
  - `heartRate`
  - `respirationRate`
  - `galvanicSkinResponse`

`validateRoadshowSignal()` 在拒收时必须返回**结构化错误**（不是 stack trace），以便 simulator UI 与未来 `apple_bridge` 排错 dashboard 能 surface 拒收原因；测试 `tests/roadshow/roadshowSignalContract.test.ts` 必须显式 case 覆盖每个 forbidden key（不允许"全部走 loop"式的 silent 测试，每个 key 必须有 named case 以便审计）。

`validateRoadshowSignal()` MUST return a **structured error** on rejection (not a stack trace) so the simulator UI and a future `apple_bridge` triage dashboard can surface the rejection reason; the test `tests/roadshow/roadshowSignalContract.test.ts` MUST cover every forbidden key with an explicit, named case (no "loop-over-array" silent test is allowed — every key must have a named case for audit).

## §5 数据治理
## §5 Data Governance

Doc 43 锁定 `RoadshowSignal` 的数据等级分层：

Doc 43 locks the data-class layering for `RoadshowSignal`:

- **D0 — synthetic fixture / pure placeholder**：`source="demo_simulator"` 时 emit 的 `RoadshowSignal`。仅来自 owner 显式按钮 / 场景；只在浏览器 in-page state 中存活；未来 DEC-062 implementation 把它们用作单元测试 fixture 与 debug panel 显示，永远**不**写盘、不进 telemetry、不外发、不构建训练数据集。
  **D0 — synthetic fixture / pure placeholder**: `RoadshowSignal` emitted when `source="demo_simulator"`. Originates only from owner-explicit buttons / scenarios; lives only in the browser's in-page state; the future DEC-062 implementation will use them as unit-test fixtures and for debug-panel display, never written to disk, never entered into telemetry, never leaked outward, never used to build any training dataset.
- **D2 — production code path internal-only runtime metadata（预留）**：`source="apple_bridge"` 时由 Mac 端 `apple_bridge` 进程派生的 `RoadshowSignal`。**Doc 43 / Work Package C1 阶段不存在此通路；Doc 43 仅预留**。当未来 DEC-062 (或之后的 DEC) 接通 `apple_bridge` 时，该 signal 在 server 端 ingester（推荐 `src/roadshow/roadshowIngester.ts`）锁定为 `dataClass="D2"` 等价语义：process-local、用毕即 GC、不写盘、不进 `ServerMessage`、不进 WebSocket envelope、不进 Unity-facing contract、不进 telemetry、不进训练数据集。
  **D2 — production code path internal-only runtime metadata (reserved)**: `RoadshowSignal` derived by the Mac-side `apple_bridge` process when `source="apple_bridge"`. **This path does NOT exist during Doc 43 / Work Package C1; Doc 43 only reserves it.** When the future DEC-062 (or a later DEC) wires `apple_bridge` in, the signal at the server-side ingester (recommended location `src/roadshow/roadshowIngester.ts`) is locked at semantics equivalent to `dataClass="D2"`: process-local, GCed after use, never written to disk, never entered into `ServerMessage`, never entered into the WebSocket envelope, never entered into the Unity-facing contract, never entered into telemetry, never entered into any training dataset.
- **D3 / D4 / D5 / D6 — 全部严禁**：禁止真实音频 / 视频 / 图像 / 人脸 / 生物特征数据、禁止 raw transcript、禁止 classifier 训练样本、禁止跨会话存储新派生 artifact。任何让 `RoadshowSignal` 携带或 derived from 上述类别数据的升级，必须先关闭 Doc 39 §15 对应 readiness gate（D3-D6 全部 closed），并由独立 DEC 立案（**不**属 DEC-062 v1 scope）。
  **D3 / D4 / D5 / D6 — fully forbidden**: no real audio / video / image / face / biometric data, no raw transcript, no classifier training samples, no cross-session storage of new derived artifacts. Any upgrade that lets `RoadshowSignal` carry or be derived from those data classes must first close the corresponding Doc 39 §15 readiness gate (D3-D6 all closed) and be authorized by a separate DEC (NOT part of DEC-062 v1 scope).

Doc 39 §15 14 项 readiness gate 在 Doc 43 / Work Package C1 / DEC-062 v1 期间保持全闭。

The 14 Doc 39 §15 readiness gates remain fully closed during Doc 43 / Work Package C1 / DEC-062 v1.

## §6 Debug panel 升级（C1 设计；C0 不实施）
## §6 Debug Panel Upgrade (C1 design; not implemented in C0)

未来 DEC-062 implementation 在 `public/debug.html` 中**仅追加**一个新 section，位置在既有 `Avatar Runtime` 卡片之后、`文本注入与策略推断 · Text Inject & Strategy` 卡片之前。Section 标题：`Roadshow / 多模态调试 · Roadshow Multimodal`。

The future DEC-062 implementation **only appends** one new section in `public/debug.html`, positioned after the existing `Avatar Runtime` card and before the `文本注入与策略推断 · Text Inject & Strategy` card. Section title: `Roadshow / 多模态调试 · Roadshow Multimodal`.

Section 内容（沿用既有 `.card` / `.stat-grid` / `.pane` dark-theme 样式，保持视觉一致）：

Section contents (reusing the existing `.card` / `.stat-grid` / `.pane` dark-theme styles for visual consistency):

- **当前 snapshot stat-grid（9 cells）**：
  **Current snapshot stat-grid (9 cells)**:
  - `Source · 信号源` → `source`
  - `Proximity · 距离` → `proximity`
  - `Gaze · 注视` → `gaze`
  - `Posture · 姿态` → `posture`
  - `Speech Pace · 语速` → `speechPace`
  - `Voice Energy · 嗓音能量` → `voiceEnergy`
  - `Silence · 沉默` → `silence`
  - `Interaction · 交互状态` → `interactionState`
  - `Confidence · 置信度` → `confidence`（按 2 位小数显示）
- **DEC-061 mirror 子区**（**C0 决策：仅作为 placeholder 显示，C1 v1 不接 runtime 数据**，参见 §11 已解 Q3）：
  **DEC-061 mirror sub-region** (**C0 decision: shown only as placeholders; not wired to runtime data in C1 v1**, see §11 resolved-Q3):
  - `JOI_LAYER1_PRODUCTION_WIRING_ENABLED · DEC-061 flag` → 显示 `"pending — needs /api/dev/feature-flags (future DEC-062 OR later DEC)"`
  - `safetyStateHint observed by memory context · 内存上下文观察到的 safetyStateHint` → 显示 `"pending — needs orchestrator-side telemetry surface (separate DEC)"`
  - `HIMO cautious path triggered · 触发 cautious 路径` → 复用既有 `Safety · 安全` (`safetyFallbackState`) pill；不新建 indicator
- **最近 5 条 signal history（monospace list-pane）**：
  **Recent 5-row signal history (monospace list-pane)**:
  - 行格式：`[T+0.0s] source=demo_simulator proximity=near gaze=toward_screen posture=leaning_in pace=normal energy=normal silence=none state=seeking_closeness conf=1.00`
  - Row format: `[T+0.0s] source=demo_simulator proximity=near gaze=toward_screen posture=leaning_in pace=normal energy=normal silence=none state=seeking_closeness conf=1.00`
  - 新 signal 在顶部插入；超过 5 条时尾部 evict（FIFO）。
  - New signals are prepended; FIFO eviction when the list exceeds 5 rows.
- **Current scenario pill**：当 owner 通过 simulator 触发场景（§7 Apply Scenario 按钮）时显示 `active scenario: approach_screen / long_silence / fast_speech / fragile_memory / leaving_frame`；无 scenario 时显示 `active scenario: idle`。
  **Current scenario pill**: when the owner triggers a scenario via the simulator (§7 Apply Scenario buttons), shows `active scenario: approach_screen / long_silence / fast_speech / fragile_memory / leaving_frame`; otherwise shows `active scenario: idle`.

**Section gating（owner 锁定）**：整个 section 由 `localStorage.JOI_ROADSHOW_PANEL_ENABLED === "true"` 决定是否渲染；默认 `false`，意味着默认打开 debug panel 看不到 roadshow section，保持 GAP-04 Phase 1 KPI debug surface 不被新增字段污染。Owner / 开发者在 console 执行 `localStorage.JOI_ROADSHOW_PANEL_ENABLED = "true"` 后刷新页面才能看到该区域。

**Section gating (owner-locked)**: the entire section is rendered only when `localStorage.JOI_ROADSHOW_PANEL_ENABLED === "true"`; default `false`, meaning a user who opens the debug panel sees no roadshow section by default, keeping the GAP-04 Phase 1 KPI debug surface free of newly added fields. Owners / developers must run `localStorage.JOI_ROADSHOW_PANEL_ENABLED = "true"` in the console and refresh the page to see the region.

**Render is purely client-side in C1 v1**：simulator emit → in-page state → debug panel render，**不**走 WebSocket 往返；`debug_snapshot` / `ServerMessage` 不携带 roadshow 字段；`src/types.ts` / WebSocket envelope / Unity-facing contract 不动。

**Render is purely client-side in C1 v1**: simulator emit → in-page state → debug panel render; NO WebSocket round-trip; `debug_snapshot` / `ServerMessage` carry no roadshow field; `src/types.ts` / WebSocket envelope / Unity-facing contract are not changed.

## §7 Simulator（C1 设计；C0 不实施）
## §7 Simulator (C1 design; not implemented in C0)

未来 DEC-062 implementation 新增 `public/roadshow-simulator.js`（ES module），通过 `<script type="module" src="/roadshow-simulator.js">` 在 `public/debug.html` 中加载（仅当 §6 section gating 启用时）。

The future DEC-062 implementation adds `public/roadshow-simulator.js` (ES module), loaded in `public/debug.html` via `<script type="module" src="/roadshow-simulator.js">` (only when §6 section gating is enabled).

**API（暴露在 `window.__joiRoadshowSimulator__` debug 命名空间，永不被产品代码消费）**：

**API (exposed on the `window.__joiRoadshowSimulator__` debug namespace, never consumed by product code)**:

- `getCurrentSignal(): RoadshowSignal` — 返回当前 baseline + 最近 patch 后的快照。
  Returns the snapshot after baseline + the latest patch.
- `getRecentSignals(): RoadshowSignal[]` — 长度 ≤ 5；最近 emit 在数组首位。
  Length ≤ 5; the most recent emit is at index 0.
- `emitSignal(patch: Partial<RoadshowSignal>): void` — 与 baseline merge；`timestampMs` 由 `Date.now()` 写入；推进 ring buffer；fire `CustomEvent("roadshow-signal", { detail: signal })` 给 debug panel 监听。
  Merges with baseline; `timestampMs` is filled by `Date.now()`; advances the ring buffer; fires `CustomEvent("roadshow-signal", { detail: signal })` for the debug panel.
- `applyScenario(name: ScenarioName): void` — 按 §8 5 个场景的预设字段 emit；同时设置 active scenario pill。
  Emits per the §8 five-scenario preset; also sets the active scenario pill.
- `resetToBaseline(): void` — `proximity="normal", gaze="toward_screen", posture="neutral", speechPace="normal", voiceEnergy="normal", silence="none", interactionState="calm", confidence=1`；触发 emit；active scenario pill → `"idle"`。
  `proximity="normal", gaze="toward_screen", posture="neutral", speechPace="normal", voiceEnergy="normal", silence="none", interactionState="calm", confidence=1`; triggers an emit; the active scenario pill becomes `"idle"`.
- `validateSignal(signal: unknown): { ok: boolean; errors: string[] }` — 与 `tests/roadshow/roadshowSignalContract.test.ts` 共用的 pure validator；FORBIDDEN_RAW_KEYS 拒收先于 schema 校验。
  The pure validator shared with `tests/roadshow/roadshowSignalContract.test.ts`; FORBIDDEN_RAW_KEYS rejection precedes schema validation.

**`source` 字段策略**：simulator 在 C1 v1 中**永久**输出 `source="demo_simulator"`。Tomorrow（Work Package C1 之后某个 owner-authorized session）`apple_bridge` 接入时，**仅**替换 emit 侧 source 与 timestampMs；`getCurrentSignal()` / `getRecentSignals()` / `validateSignal()` / debug panel render / FORBIDDEN_RAW_KEYS / scenarios 全部**不**改动。Doc 43 §"replaceability proof" 锁定此不变性，DEC-062 implementation 必须在 `tests/roadshow/roadshowReplaceabilityInvariance.test.ts`（或合并入 contract test）中加 case：构造 `source="apple_bridge"` 的 fixture，让现有 validator + render path byte-equivalent 接收（前提是其他字段一致）。

**`source` field policy**: in C1 v1 the simulator **always** emits `source="demo_simulator"`. Tomorrow (in some owner-authorized session after Work Package C1), when `apple_bridge` is wired in, **only** the emit-side `source` and `timestampMs` change; `getCurrentSignal()` / `getRecentSignals()` / `validateSignal()` / debug-panel render / FORBIDDEN_RAW_KEYS / scenarios are NOT modified. Doc 43 §"replaceability proof" locks this invariant, and the DEC-062 implementation MUST add a case in `tests/roadshow/roadshowReplaceabilityInvariance.test.ts` (or merge it into the contract test): construct a fixture with `source="apple_bridge"`, then assert the existing validator + render path accept it byte-equivalent (assuming all other fields are consistent).

### §7.A v0.2 amendment — DEC-062 已实施；DEC-063 不动 simulator 代码
### §7.A v0.2 amendment — DEC-062 has landed; DEC-063 does NOT touch simulator code

DEC-062 已按 Owner Q4 dual-label discipline + OQ3 5-slug 冻结 + OQ4 replaceability invariance test 合并入 `tests/roadshow/roadshowSimulatorScenarios.test.ts` 实施完毕（commit `0248cd2`）。`public/roadshow-simulator.js` 暴露 `window.__joiRoadshowSimulator__` frozen 表面（`getCurrentSignal` / `getRecentSignals` / `emitSignal` / `applyScenario` / `resetToBaseline` / `validateSignal` / `getActiveScenario` + `SCENARIO_SLUGS`），首次加载 `console.warn` 一次 demo-only 警告（Owner OQ2）。FIFO ring buffer ≤ 5、CustomEvent("roadshow-signal")、5 scenario 预设、`source="demo_simulator"` 输出在 DEC-062 测试矩阵（105 cases）byte-equivalent 锁定。

DEC-062 has landed per Owner Q4 dual-label discipline + OQ3 5-slug freeze + OQ4 replaceability invariance test merged into `tests/roadshow/roadshowSimulatorScenarios.test.ts` (commit `0248cd2`). `public/roadshow-simulator.js` exposes the frozen `window.__joiRoadshowSimulator__` surface (`getCurrentSignal` / `getRecentSignals` / `emitSignal` / `applyScenario` / `resetToBaseline` / `validateSignal` / `getActiveScenario` + `SCENARIO_SLUGS`) and emits one demo-only `console.warn` on first load (Owner OQ2). The FIFO ring buffer ≤ 5, the `CustomEvent("roadshow-signal")`, the 5 scenario presets, and the `source="demo_simulator"` output are all byte-equivalent locked by the DEC-062 test matrix (105 cases).

**Doc 43 v0.2 / 未来 DEC-063 implementation 对 simulator 代码的承诺**：DEC-063 **不**修改 `public/roadshow-simulator.js`、**不**修改 simulator 5 个 scenario 预设、**不**修改 ring buffer 长度上限、**不**修改 `validateSignal` 内部、**不**修改 `window.__joiRoadshowSimulator__` 表面、**不**修改 `console.warn` 文案。DEC-063 仅在 debug panel 侧追加一个 source `<select>` UI 控件 + 500 ms 轮询逻辑（Owner OQ-D / OQ-E），把 `apple_bridge` 数据源的渲染路径切到 HTTP 轮询（GET `/api/dev/roadshow/latest` + GET `/api/dev/roadshow/history`），但 simulator 模块本身保持 v0.1 § 7 锁定的 demo-only 接缝。

**Doc 43 v0.2 / future DEC-063 implementation commitment on simulator code**: DEC-063 does NOT modify `public/roadshow-simulator.js`, does NOT modify the 5 simulator scenario presets, does NOT change the ring-buffer cap, does NOT modify the `validateSignal` internals, does NOT modify the `window.__joiRoadshowSimulator__` surface, and does NOT modify the `console.warn` text. DEC-063 only appends a source `<select>` UI control + a 500 ms polling loop on the debug-panel side (Owner OQ-D / OQ-E), switching the rendering path for the `apple_bridge` source to HTTP polling (GET `/api/dev/roadshow/latest` + GET `/api/dev/roadshow/history`); the simulator module itself remains the demo-only seam locked by v0.1 §7.

## §8 Roadshow 场景（5 个，stable English slug + Chinese UI label）
## §8 Roadshow Scenarios (5 scenarios, stable English slug + Chinese UI label)

Doc 43 锁定 5 个路演场景。每个场景在 simulator 中是一个按钮 + 一个 `applyScenario(slug)` 调用；按钮文字使用中文，schema / 测试 / 日志一律使用 stable English slug。

Doc 43 locks five roadshow scenarios. Each is one button + one `applyScenario(slug)` call in the simulator; the button text is Chinese while the schema / tests / logs use stable English slugs.

| Slug (stable, EN) | UI label (CN) | 预设字段 / Preset fields | 期望 HIMO 观察（C0 文档化，未 wire）/ HIMO observation (documented in C0, not wired) | Debug panel 显示 / Debug panel display | Doc 化 JOI demo 期望表现（仅文档；C0 + DEC-062 v1 不实施 demo 行为）/ Documented expected JOI demo behaviour (docs only; not implemented in C0 or DEC-062 v1) |
| --- | --- | --- | --- | --- | --- |
| `approach_screen` | 靠近屏幕 | `proximity="near"`, `posture="leaning_in"`, `gaze="toward_screen"`, `speechPace="normal"`, `voiceEnergy="normal"`, `silence="none"`, `interactionState="seeking_closeness"`, `confidence=1.0` | 无（C0 不接入 orchestrator）。`"seeking_closeness"` **不**是 DEC-061 `LAYER1_SAFETY_MODES` 成员，因此不会在 C1 v1 触发 `safetyStateHint` additive merge。/ None (C0 does not wire into the orchestrator). `"seeking_closeness"` is NOT a member of DEC-061's `LAYER1_SAFETY_MODES`, so it would not trigger `safetyStateHint` additive merge in C1 v1. | stat grid 更新；history 新增一行；active scenario pill 显示 `approach_screen`。/ Stat grid updates; one row appended to history; active scenario pill shows `approach_screen`. | 更轻、更慢的陪伴模式；不主张今天实现。/ Lighter, slower companion mode; not claimed to be implemented today. |
| `long_silence` | 长时间沉默 | `silence="long"`, `gaze="toward_screen"`, `posture="neutral"`, `speechPace="normal"`, `voiceEnergy="low"`, `proximity="normal"`, `interactionState="calm"`, `confidence=0.85` | 无。/ None. | stat grid + history。/ Stat grid + history. | 不催促，只轻轻确认"我在"；仅文档。/ Does not nag, only softly confirms "我在"; docs only. |
| `fast_speech` | 语速急促 | `speechPace="fast"`, `voiceEnergy="high"`, `interactionState="anxious"`, `proximity="normal"`, `gaze="toward_screen"`, `posture="neutral"`, `silence="none"`, `confidence=0.9` | 无。/ None. | stat grid + history + active scenario pill `fast_speech`。/ Stat grid + history + active scenario pill `fast_speech`. | 放慢节奏；仅文档。/ Slower cadence; docs only. |
| `fragile_memory` | 脆弱记忆 | `interactionState="fragile"`, `voiceEnergy="low"`, `speechPace="slow"`, `gaze="away"`, `posture="leaning_back"`, `proximity="normal"`, `silence="short"`, `confidence=0.7` | 无（C0 不接入 orchestrator）。任何未来让 `interactionState="fragile"` 影响 DEC-061 fragility 决策的 wiring 必须**严格**遵守 DEC-061 OQ-A Option 1：派生 `currentTextFragility` 与 `fragileTextAnchorsHit` 在 resolver runtimeContext 中保持 undefined，raw `currentUserText` fallback 必须保留可用；任何此类 wiring 必须由独立 DEC 立案。/ None (C0 does not wire into the orchestrator). Any future wiring that lets `interactionState="fragile"` influence DEC-061 fragility decisions MUST **strictly** honor DEC-061 OQ-A Option 1: derived `currentTextFragility` and `fragileTextAnchorsHit` stay undefined in the resolver runtimeContext, the raw `currentUserText` fallback must remain available; any such wiring must be authorized by a separate DEC. | stat grid + history；既有 Safety pill 在 C1 v1 中保持不变（不被 `fragile` 状态触发）。/ Stat grid + history; the existing Safety pill remains unchanged in C1 v1 (not triggered by the `fragile` state). | HIMO 不主动提敏感旧记忆；仅文档。/ HIMO does not surface sensitive old memories; docs only. |
| `leaving_frame` | 离开画面 | `proximity="absent"`, `gaze="unknown"`, `posture="unknown"`, `speechPace="unknown"`, `voiceEnergy="unknown"`, `silence="long"`, `interactionState="calm"`, `confidence=0.6` | 无。/ None. | stat grid + history + active scenario pill `leaving_frame`。/ Stat grid + history + active scenario pill `leaving_frame`. | 感知缺席；不喊话；仅文档。/ Perceives absence; does not call out; docs only. |

场景测试要求（DEC-062 implementation 在 `tests/roadshow/roadshowSimulatorScenarios.test.ts` 中守护）：每个 slug 一个 named case，调用 `applyScenario(slug)` 后 `getCurrentSignal()` 字段值与上表预设完全一致；所有 5 个 case 调用 `validateSignal(getCurrentSignal())` 必须返回 `{ ok: true, errors: [] }`。

Scenario test requirements (the DEC-062 implementation MUST guard in `tests/roadshow/roadshowSimulatorScenarios.test.ts`): one named case per slug; after calling `applyScenario(slug)`, the fields returned by `getCurrentSignal()` exactly match the preset table above; for all five cases `validateSignal(getCurrentSignal())` MUST return `{ ok: true, errors: [] }`.

## §9 HIMO Core Runtime 接收边界（C0 仅文档化；不实施）
## §9 HIMO Core Runtime Ingest Boundary (C0 documents only; does not implement)

Doc 43 锁定未来 `apple_bridge` 与 HIMO Core Runtime 的 ingest 通道为 **independent HTTP POST endpoint**（owner Q2 决策）：

Doc 43 locks the future `apple_bridge` → HIMO Core Runtime ingest channel as an **independent HTTP POST endpoint** (owner Q2 decision):

- **Endpoint**：`POST /api/dev/roadshow/signal`
- **Hosting**：复用既有 `src/websocket/server.ts` 中的 HTTP `createServer` —— 仅新增一个 if branch，**不**触动 `wss.on("connection")` / `ClientMessage` / `ServerMessage` / `parseClientMessage` 任何一处。
  Reuses the existing HTTP `createServer` inside `src/websocket/server.ts` — adds one new `if` branch only, NOT touching `wss.on("connection")` / `ClientMessage` / `ServerMessage` / `parseClientMessage`.
- **Request body**：JSON `RoadshowSignal`（同 §3 schema）；先过 `FORBIDDEN_RAW_KEYS` rejection，再过 zod validate，最后由 `src/roadshow/roadshowIngester.ts` in-process 接收（详见下文）。
  JSON `RoadshowSignal` (per §3 schema); first runs through `FORBIDDEN_RAW_KEYS` rejection, then zod validation, finally received in-process by `src/roadshow/roadshowIngester.ts` (see below).
- **Response**：
  - `202 Accepted` + `{ ok: true }` —— ingest 接受。
    `202 Accepted` + `{ ok: true }` — ingest accepted.
  - `400 Bad Request` + `{ ok: false, errors: [...] }` —— forbidden raw key / schema fail。
    `400 Bad Request` + `{ ok: false, errors: [...] }` — forbidden raw key / schema fail.
  - `403 Forbidden` + `{ ok: false, reason: "JOI_ROADSHOW_INGEST_ENABLED is false" }` —— feature flag 未启用（默认）。
    `403 Forbidden` + `{ ok: false, reason: "JOI_ROADSHOW_INGEST_ENABLED is false" }` — feature flag disabled (default).
- **Feature flag**：`JOI_ROADSHOW_INGEST_ENABLED`，默认 `false`，only 字面量 `"true"` 启用；per-call 解析、不缓存（与 GAP-09 `JOI_SURFACING_GATE_ENABLED` 与 DEC-061 `JOI_LAYER1_PRODUCTION_WIRING_ENABLED` 同款），且仅在 `src/websocket/server.ts` 的 isolated helper 内读 `process.env`。
  Feature flag: `JOI_ROADSHOW_INGEST_ENABLED`, default `false`, only the literal string `"true"` enables; per-call parse, never cached (same style as GAP-09's `JOI_SURFACING_GATE_ENABLED` and DEC-061's `JOI_LAYER1_PRODUCTION_WIRING_ENABLED`); `process.env` is read only inside an isolated helper in `src/websocket/server.ts`.
- **Ingester（`src/roadshow/roadshowIngester.ts`）**：in-process singleton；保留最近 5 条 signal；暴露 `getCurrentSignal()` / `getRecentSignals()` getter，仅供未来 DEC（不是 DEC-062）授权时被 `DuplexOrchestrator` / debug panel poll 消费。Ingester **绝不**：
  - 进入 `DuplexOrchestrator.buildMemoryContext` 的 `runtimeContext`（DEC-061 OQ-A Option 1 锁定 derived fragility 字段必须为 undefined；任何让 `RoadshowSignal` 派生字段绕过此锁的 wiring 必须由独立 DEC 立案）。
  - 进入 `MemoryManager.buildSurfacingContext` 或 `MemoryFirewall.surfacingCheck`。
  - 进入 `MemoryTelemetry`。
  - 进入 `SurfacingContext`。
  - 进入 `ServerMessage` / WebSocket envelope / Unity-facing contract。
  - 进入 TTS / ASR / vendor / training dataset。
  - 写盘（除非未来独立 DEC 关闭 Doc 39 §15 对应 readiness gate）。
  - 发起任何额外网络请求。
  Ingester (`src/roadshow/roadshowIngester.ts`): an in-process singleton; retains the most recent 5 signals; exposes `getCurrentSignal()` / `getRecentSignals()` getters consumed only by a future DEC-authorized `DuplexOrchestrator` / debug panel poll (NOT DEC-062). The ingester MUST NEVER:
  - Enter `DuplexOrchestrator.buildMemoryContext`'s `runtimeContext` (DEC-061 OQ-A Option 1 locks derived fragility fields at undefined; any wiring that bypasses this lock via `RoadshowSignal`-derived fields requires a separate DEC).
  - Enter `MemoryManager.buildSurfacingContext` or `MemoryFirewall.surfacingCheck`.
  - Enter `MemoryTelemetry`.
  - Enter `SurfacingContext`.
  - Enter `ServerMessage` / the WebSocket envelope / the Unity-facing contract.
  - Enter TTS / ASR / vendor / any training dataset.
  - Write to disk (unless a future separate DEC closes the corresponding Doc 39 §15 readiness gate).
  - Issue any additional network request.

**显式拒绝的替代方案**（owner Q2 锁定）：

**Explicitly rejected alternatives** (owner-locked Q2):

- 拒绝 (b) **新增独立 port 的 WebSocket service**：surface 翻倍，运维成本变高，且 simulator 与 `apple_bridge` 的复用边界变远；HTTP POST 已足够覆盖 v1 use case。
  Rejected (b) **a new WebSocket service on a separate port**: doubles the service surface, raises operational cost, and pushes the simulator / `apple_bridge` reuse boundary farther; HTTP POST already covers the v1 use case sufficiently.
- 拒绝 (c) **复用既有 WebSocket，绕过 `ClientMessage` typeguard 走 `roadshow_signal_v1` discriminant**：等价对类型系统说谎；既污染审计追踪，又一旦未来扩 `ClientMessage` 时会和 `roadshow_signal_v1` 冲撞；owner Q2 明确拒绝。
  Rejected (c) **reusing the existing WebSocket with a typeguard-bypassed `roadshow_signal_v1` discriminant**: equivalent to lying to the type system; pollutes the audit trail and would collide with any future `ClientMessage` extension carrying `roadshow_signal_v1`; explicitly rejected by owner Q2.

**Endpoint 引入时机**：Doc 43 / Work Package C1 v1 期间 endpoint **不存在**于 runtime；其引入留待后续独立 DEC（DEC-062 或之后）。Doc 43 仅文档化签名与边界。

**Endpoint introduction timing**: the endpoint does NOT exist in runtime during Doc 43 / Work Package C1 v1; its introduction is deferred to a later separate DEC (DEC-062 or after). Doc 43 documents only the signature and boundary.

### §9.A v0.2 amendment — DEC-063 HTTP Ingest Bridge implementation scope（owner-locked，2026-05-19）
### §9.A v0.2 amendment — DEC-063 HTTP Ingest Bridge implementation scope (owner-locked 2026-05-19)

Doc 43 v0.2 把 §9 的 ingest endpoint 引入时机从 "DEC-062 或之后" 收窄为 **DEC-063**（Owner OQ-A 已锁定 consume）；C2-A（本治理修订）**不**实施任何 endpoint，仅冻结实施范围。DEC-063 implementation 必须在后续独立 owner-authorized session 中以单独 commit 发布。

Doc 43 v0.2 narrows the §9 endpoint introduction timing from "DEC-062 or later" to **DEC-063** (Owner OQ-A locked consume); this C2-A governance amendment implements **no** endpoint and only freezes the implementation scope. The DEC-063 implementation must be published as a separate commit in a subsequent owner-authorized session.

**1. Endpoint 矩阵（v1 共 3 条；闭集 / 1. Endpoint matrix (v1 has 3 endpoints; closed set)**：

| Method | Path | Body | 成功响应 / Success | 失败响应 / Failure |
| --- | --- | --- | --- | --- |
| `POST` | `/api/dev/roadshow/signal` | `application/json` 序列化的 `RoadshowSignal` v1 | `202 Accepted` + `{ ok: true }` | `400 Bad Request` + `{ ok: false, errors: string[] }`（forbidden raw key / schema fail）<br>`403 Forbidden` + `{ ok: false, reason: string }`（flag off / Origin reject）<br>`405 Method Not Allowed`（非 POST / 非 OPTIONS）<br>`413 Payload Too Large`（body > 上限）<br>`415 Unsupported Media Type`（非 `application/json`） |
| `GET` | `/api/dev/roadshow/latest` | n/a | `200 OK` + `{ ok: true, signal: RoadshowSignal \| null }` | `403 Forbidden` + `{ ok: false, reason: string }`（flag off / Origin reject）<br>`405 Method Not Allowed`（非 GET） |
| `GET` | `/api/dev/roadshow/history` | n/a | `200 OK` + `{ ok: true, signals: RoadshowSignal[] }`（数组长度 0..5，最新在 index 0；Owner OQ-F 锁定 envelope 形状） | `403 Forbidden` + `{ ok: false, reason: string }`<br>`405 Method Not Allowed` |

**响应 envelope 三态封闭集（Owner OQ-F）/ Response envelope closed tri-state (Owner OQ-F)**：

- `{ ok: true, signal: RoadshowSignal | null }` —— `/latest` 成功。
- `{ ok: true, signals: RoadshowSignal[] }` —— `/history` 成功（不返回裸数组）。
- `{ ok: false, reason?: string, errors?: string[] }` —— 任一 endpoint 拒收（`reason` 用于 flag / Origin 拒收；`errors` 用于 schema / forbidden-key 拒收；两者可同时出现也可单独出现）。
- 不允许任何其它响应形状；DEC-063 implementation test 必须显式锁定该三态。

**2. Feature flag 语义（Owner Q2 + OQ-C 巩固）/ Feature flag semantic (Owner Q2 + OQ-C reinforced)**：

- 名称：`JOI_ROADSHOW_INGEST_ENABLED`。
  Name: `JOI_ROADSHOW_INGEST_ENABLED`.
- 默认 `false`；only 字面量 `"true"` 启用（`"True"` / `"1"` / `"yes"` / 空字符串 / 未定义均视为 disabled）。
  Default `false`; only the literal `"true"` enables (`"True"` / `"1"` / `"yes"` / empty / undefined are all treated as disabled).
- Per-call 解析（每次 HTTP 请求 handle 时读 `process.env[FLAG]`），不缓存、不在 module load 时读、不在 server bootstrap 时读。
  Per-call parse (read `process.env[FLAG]` on every HTTP request handle); never cached, never read at module load, never read at server bootstrap.
- `process.env` 仅在 DEC-063 implementation 候选文件 `src/roadshow/roadshowHttpHandlers.ts` 的 isolated helper `isRoadshowIngestEnabled()` 中读取；`src/roadshow/roadshowSignalIngester.ts` / `roadshowSignalIngester.testing.ts` / `roadshowSignalTypes.ts` / `roadshowSignalValidator.ts` 均**不**读 `process.env`。
  `process.env` is read ONLY inside the isolated helper `isRoadshowIngestEnabled()` of the DEC-063 candidate file `src/roadshow/roadshowHttpHandlers.ts`; `src/roadshow/roadshowSignalIngester.ts` / `roadshowSignalIngester.testing.ts` / `roadshowSignalTypes.ts` / `roadshowSignalValidator.ts` do NOT read `process.env`.
- Flag 关闭时：所有三个 endpoint 立即返回 403，**不**读 body，**不**调 `validateRoadshowSignal`，**不**进 ingester，**不**写任何运行日志（防止日志噪音）。
  When the flag is off: all three endpoints return 403 immediately; the body is NOT read; `validateRoadshowSignal` is NOT invoked; the ingester is NOT entered; no run-time log line is written (avoids log noise).

**3. Origin 策略（Owner OQ-C，default-deny）/ Origin policy (Owner OQ-C, default-deny)**：

DEC-063 v1 对 `Origin` 请求头采取 **default-deny non-local** 策略，闭集允许：

DEC-063 v1 applies a **default-deny non-local** policy to the `Origin` request header; the closed accept set is:

- 接受请求头**未携带** `Origin`（如 `apple_bridge` 通过 localhost SSH tunnel 或 curl 直接请求时）。
  Accept requests that do **not** carry an `Origin` header (e.g. when `apple_bridge` posts via a localhost SSH tunnel or curl directly).
- 接受 `Origin: http://localhost…` / `http://127.0.0.1…` / `http://[::1]…`（以及对应 `https://` 变体）。
  Accept `Origin: http://localhost…` / `http://127.0.0.1…` / `http://[::1]…` (and their `https://` counterparts).
- **拒绝**任何其它 `Origin`，返回 `403 Forbidden` + `{ ok: false, reason: "origin not allowed (DEC-063 v1 default-deny)" }`。
  **Reject** any other `Origin` with `403 Forbidden` + `{ ok: false, reason: "origin not allowed (DEC-063 v1 default-deny)" }`.

`JOI_ROADSHOW_INGEST_TRUST_REMOTE` 在 v1 **不**实施（不存在于 runtime、不读 `process.env`、`isOriginAllowed()` helper 中不出现此 flag 分支）；本字段仅作为未来 DEC（不属 DEC-063 v1 scope）的扩展锚点文档化。

`JOI_ROADSHOW_INGEST_TRUST_REMOTE` is **not** implemented in v1 (does not exist in runtime, is not read from `process.env`, and is not a branch in the `isOriginAllowed()` helper); the field is only documented as an anchor for a future DEC (NOT in DEC-063 v1 scope).

`OPTIONS` 预检在 v1 仅在 Origin 落入闭集时返回 `204 No Content` + `Access-Control-Allow-Methods: POST, GET, OPTIONS` + `Access-Control-Allow-Origin: <echoed-localhost-or-absent>`；非闭集 Origin 的 OPTIONS 同样返回 403。

`OPTIONS` preflight in v1 returns `204 No Content` + `Access-Control-Allow-Methods: POST, GET, OPTIONS` + `Access-Control-Allow-Origin: <echoed-localhost-or-absent>` only when the Origin falls in the accept set; OPTIONS from a non-set Origin also returns 403.

**4. 请求大小 / 媒体类型上限 / 4. Request size / media-type caps**：

- POST body 上限：8 KiB（一个合法 RoadshowSignal 通常 < 1 KiB；超出立即 413，body 不读入内存超过上限）。
  POST body cap: 8 KiB (a valid RoadshowSignal is typically < 1 KiB; over-cap returns 413 immediately; body is never read into memory beyond the cap).
- `Content-Type` 必须为 `application/json`；其它返回 415。
  `Content-Type` must be `application/json`; otherwise 415.

**5. Ingester 文件命名（Owner OQ-H）/ Ingester file naming (Owner OQ-H)**：

DEC-063 implementation 的 ingester 文件名锁定为 `src/roadshow/roadshowSignalIngester.ts`（不是 v0.1 §9 提到的 `src/roadshow/roadshowIngester.ts`），与 `src/roadshow/roadshowSignalTypes.ts` / `roadshowSignalValidator.ts` 命名风格对齐。配套测试 reset helper 放在独立模块 `src/roadshow/roadshowSignalIngester.testing.ts`（不通过 `src/roadshow/index.ts` 公开），仅供 `tests/roadshow/**` 导入；DEC-063 boundary test 必须断言该 `.testing.ts` 文件只被 `tests/roadshow/**` 引用。

The DEC-063 implementation locks the ingester filename at `src/roadshow/roadshowSignalIngester.ts` (NOT the `src/roadshow/roadshowIngester.ts` mentioned in v0.1 §9), aligning the naming with `src/roadshow/roadshowSignalTypes.ts` / `roadshowSignalValidator.ts`. The accompanying test reset helper lives in a separate module `src/roadshow/roadshowSignalIngester.testing.ts` (not re-exported through `src/roadshow/index.ts`), imported only by `tests/roadshow/**`; the DEC-063 boundary test must assert that this `.testing.ts` file is referenced only by `tests/roadshow/**`.

**6. RoadshowSource 封闭枚举不变（Owner OQ-G）/ Closed RoadshowSource enum unchanged (Owner OQ-G)**：

DEC-063 v1 期间 `RoadshowSource` 联合保持 `"demo_simulator" | "apple_bridge"` 两值封闭；多设备（iPhone + MacBook 同时 emit）通过 `sessionId` 区分，不扩枚举。任何新增 `RoadshowSource` 字面量（如 `"real_sensor"` / `"fused_classifier"`）必须由独立 DEC（不属 DEC-063 v1 scope）立案。

During DEC-063 v1 the `RoadshowSource` union remains closed at `"demo_simulator" | "apple_bridge"`; multi-device emit (iPhone + MacBook simultaneously) is disambiguated by `sessionId`, not by enum expansion. Any new `RoadshowSource` literal (e.g. `"real_sensor"` / `"fused_classifier"`) requires a separate DEC (NOT in DEC-063 v1 scope).

**7. Ingester 边界承诺（重申 + 增补）/ Ingester boundary commitments (restated + extended)**：

DEC-063 v1 ingester 维持 v0.1 §9 所有"绝不"清单 byte-equivalent，外加：

The DEC-063 v1 ingester preserves every "MUST NEVER" item from v0.1 §9 byte-equivalent, plus:

- **绝不**接入 DEC-061 `safetyStateHint`（Owner OQ5 / DEC-062 OQ5 重申；`interactionState="boundary"` 仍仅为 debug panel state，不映射 runtime）。
  Never wires into DEC-061's `safetyStateHint` (Owner OQ5 / DEC-062 OQ5 reaffirmed; `interactionState="boundary"` remains debug-panel state only and is not mapped to runtime).
- **绝不**接入 `src/orchestrator/duplexOrchestrator.ts`（Doc 42 v0.3 / DEC-061 specified-consumer 例外不被 DEC-063 放宽）。
  Never wires into `src/orchestrator/duplexOrchestrator.ts` (the Doc 42 v0.3 / DEC-061 specified-consumer exception is NOT widened by DEC-063).
- **绝不**接入 `src/affect/**` / `src/memory/**` / `src/contracts/**` / `src/routing/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**`。
  Never wires into `src/affect/**` / `src/memory/**` / `src/contracts/**` / `src/routing/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**`.
- **绝不**修改 `src/websocket/protocol.ts` 或 `ClientMessage` / `ServerMessage` 联合；DEC-063 仅在 `src/websocket/server.ts` 的既有 `createServer` 回调中新增 3 个 `if` 分支（mirror Doc 43 v0.1 §9 "仅新增一个 if branch" 的承诺，扩展到 3 个 endpoint）。
  Never modifies `src/websocket/protocol.ts` or the `ClientMessage` / `ServerMessage` unions; DEC-063 only adds 3 `if` branches inside the existing `createServer` callback in `src/websocket/server.ts` (mirroring the v0.1 §9 "add one new if branch only" commitment, extended to three endpoints).
- **绝不**修改 `tests/affect/affectiveSignalSnapshotBoundary.test.ts`（Doc 42 v0.3 / DEC-061 specified-consumer 例外保持原样，不放宽其例外集合）。
  Never modifies `tests/affect/affectiveSignalSnapshotBoundary.test.ts` (the Doc 42 v0.3 / DEC-061 specified-consumer exception remains as is and is not widened).

## §10 文件范围（未来 DEC-062 implementation 候选；C0 不实施）
## §10 File Scope (candidate set for the future DEC-062 implementation; not implemented in C0)

**今天 C0 唯一允许文件 / Today's C0 only allowed file**：

- `Docs/43_Roadshow_Multimodal_Signal_Contract_and_Debug_Simulator_Design_Memo.md`（新建本 memo）
  (new — this memo)

**今天 C0 严格禁止 / Today's C0 strictly forbidden**：

- `src/**` 任意文件
  Any file under `src/**`
- `tests/**` 任意文件
  Any file under `tests/**`
- `scripts/**` 任意文件
  Any file under `scripts/**`
- `public/**` 任意文件（含 `public/debug.html` / 未来 `public/roadshow-simulator.js`）
  Any file under `public/**` (including `public/debug.html` and the future `public/roadshow-simulator.js`)
- `DECISION_LOG.md`
- `Docs/DOC_MANIFEST.json`
- Doc 00–42 正文（包括 Doc 42 v0.3 自身）
  Doc 00–42 bodies (including Doc 42 v0.3 itself)
- `Docs/Manus_Reports/**`（含 untracked Walla WEM 文件）
  `Docs/Manus_Reports/**` (including the untracked Walla WEM file)
- `package.json` / `CHANGELOG.md`
- 任何 fixture / `.env` / `artifacts/` / `logs/`
  Any fixture / `.env` / `artifacts/` / `logs/`
- 真实音频 / 视频 / 图像 / 人脸 / 生物特征数据
  Real audio / video / image / face / biometric data

**未来 DEC-062 implementation 候选文件清单（owner 在下次 session 单独授权时使用）/ Candidate file list for the future DEC-062 implementation (used when the owner authorizes the next session)**：

新增 / New:

- `src/roadshow/roadshowSignalTypes.ts` — TypeScript types + 封闭枚举 + `FORBIDDEN_RAW_KEYS` 常量。
  TypeScript types + closed enums + `FORBIDDEN_RAW_KEYS` constant.
- `src/roadshow/roadshowSignalValidator.ts` — pure zod schema + `validateRoadshowSignal()` + `rejectForbiddenRawKeys()`（不 import `src/affect/**`；独立常量；与 DEC-059 `FORBIDDEN_RAW_CONTENT_KEYS` 在审计上保持同名同值的子集 + roadshow 扩展子集）。
  Pure zod schema + `validateRoadshowSignal()` + `rejectForbiddenRawKeys()` (does NOT import from `src/affect/**`; a standalone constant; in audit terms its core subset shares names and values with DEC-059's `FORBIDDEN_RAW_CONTENT_KEYS` plus the roadshow extension subset).
- `src/roadshow/index.ts` — internal-only barrel；**不**被 `src/types.ts` re-export、**不**被 `src/contracts/**` 引用、**不**被 `src/orchestrator/**` 在 DEC-062 v1 引用（消费推迟到独立 DEC）。沿用 DEC-059 `src/affect/index.ts` 的 boundary discipline。
  Internal-only barrel; NOT re-exported by `src/types.ts`, NOT referenced by `src/contracts/**`, NOT referenced by `src/orchestrator/**` in DEC-062 v1 (consumption deferred to a separate DEC). Mirrors the boundary discipline of DEC-059's `src/affect/index.ts`.
- `public/roadshow-simulator.js` — pure-frontend simulator + scenarios + in-page ring buffer + `window.__joiRoadshowSimulator__` debug namespace。
  Pure-frontend simulator + scenarios + in-page ring buffer + the `window.__joiRoadshowSimulator__` debug namespace.
- `tests/roadshow/roadshowSignalContract.test.ts` — contract / validator 单元测试（含每个 FORBIDDEN_RAW_KEYS 的 named case）。
  Contract / validator unit tests (one named case per FORBIDDEN_RAW_KEYS entry).
- `tests/roadshow/roadshowSimulatorScenarios.test.ts` — 5 个 scenarios emit valid signal 测试；ring buffer FIFO 测试。
  Five-scenario emit-valid-signal tests; ring-buffer FIFO test.
- `tests/roadshow/roadshowBoundary.test.ts` — 静态文本扫描 + export-closure 扫描，守护 `RoadshowSignal` token / import 不外泄到 `src/types.ts` / `src/providers/interfaces.ts` / `src/contracts/**` / `src/orchestrator/**` / `src/routing/**` / `src/duplex/**` / `src/affect/**` / `src/memory/**`；并断言 `ClientMessage` / `ServerMessage` 联合保持 byte-equivalent。
  Static-text scan + export-closure scan that guard against `RoadshowSignal` token / import leakage into `src/types.ts` / `src/providers/interfaces.ts` / `src/contracts/**` / `src/orchestrator/**` / `src/routing/**` / `src/duplex/**` / `src/affect/**` / `src/memory/**`; also asserts the `ClientMessage` / `ServerMessage` unions stay byte-equivalent.

修改 / Modify:

- `public/debug.html` — 仅追加 §6 Roadshow / 多模态调试 section + `<script type="module" src="/roadshow-simulator.js">` import；既有 1070 行内容 byte-equivalent；既有所有 stat-grid / DEC-054 filter / 5 layer color system 不动。`public/**` 不在 `FROZEN_PATTERNS`，无需 `JOI_FROZEN_EXCEPTION`。
  Only appends the §6 Roadshow / Multimodal section + the `<script type="module" src="/roadshow-simulator.js">` import; the existing 1070 lines stay byte-equivalent; every existing stat-grid / DEC-054 filter / 5-layer colour system stays unchanged. `public/**` is not in `FROZEN_PATTERNS`, so no `JOI_FROZEN_EXCEPTION` is required.

可选 / Optional（Doc 43 不预先决定，留待 DEC-062 session 决策）:

- `DECISION_LOG.md` — 若 DEC-062 实施期决定追加 `## DEC-062 — …` 编号 DEC entry（推荐用于守护 owner 决策的可审计性），则修改此文件；不在 `FROZEN_PATTERNS`，无 `JOI_FROZEN_EXCEPTION`。
  If the DEC-062 session decides to append a `## DEC-062 — …` numbered DEC entry (recommended for audit-trail of owner decisions), this file is modified; not in `FROZEN_PATTERNS`, so no `JOI_FROZEN_EXCEPTION` is required.
- `Docs/DOC_MANIFEST.json` — Doc 43 manifest 登记由**独立** Governance Record commit 完成（沿用 Doc 42 / `4a1d6a9` 模式）；该 Governance Record 不与 DEC-062 implementation commit 混合。
  Doc 43 manifest registration is performed by a **separate** Governance Record commit (following the Doc 42 / `4a1d6a9` pattern); this Governance Record is NOT mixed with the DEC-062 implementation commit.

**严格禁止（DEC-062 implementation 也不可触动）/ Strictly forbidden (the DEC-062 implementation also must not touch)**：

- `src/types.ts`（永久冻结；extending `ClientMessage` / `ServerMessage` 一律禁止；§9 的 HTTP POST 通路已绕开此约束）。
  Permanently frozen; extending `ClientMessage` / `ServerMessage` is always forbidden; §9's HTTP POST channel already side-steps this constraint.
- `src/providers/interfaces.ts`（永久冻结）。
  Permanently frozen.
- `ServerMessage` / WebSocket envelope / Unity-facing contract（不新增任何字段，不新增任何 envelope event）。
  No new field, no new envelope event.
- `src/affect/**`（DEC-059 锁定；DEC-062 不消费 Layer 1；Doc 43 / DEC-062 v1 与 Layer 1 在 type system 上零耦合）。
  DEC-059 locked; DEC-062 does not consume Layer 1; Doc 43 / DEC-062 v1 has zero type-system coupling with Layer 1.
- `src/memory/memoryUseModeResolver.ts`（DEC-060 锁定）。
  DEC-060 locked.
- `src/memory/memoryFirewall.ts` / `src/memory/memoryTelemetry.ts` / `src/memory/memoryManager.ts` / `src/memory/memoryTypes.ts`。
- `src/orchestrator/duplexOrchestrator.ts`（DEC-061 锁定；roadshow signal 在 DEC-062 v1 期间**不**进入 orchestrator；任何 wiring 必须由独立 DEC 立案）。
  DEC-061 locked; roadshow signal does NOT enter the orchestrator during DEC-062 v1; any wiring requires a separate DEC.
- `src/routing/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**` / `src/contracts/**`。
- `tests/affect/affectiveSignalSnapshotBoundary.test.ts`（Doc 42 v0.3 / DEC-061 已经做了**最小化** specified-consumer 例外修订；DEC-062 不再放宽其例外集合）。
  Already received its minimal specified-consumer exception under Doc 42 v0.3 / DEC-061; DEC-062 does NOT widen its exception set.
- `src/websocket/protocol.ts`（不扩 `ClientMessage` schema；roadshow 不走 inbound WebSocket）。
  Does not extend the `ClientMessage` schema; roadshow does not use inbound WebSocket.

### §10.A v0.2 amendment — DEC-062 已实施；DEC-063 implementation 候选文件清单
### §10.A v0.2 amendment — DEC-062 has landed; DEC-063 implementation candidate file list

**DEC-062 实施状态（commit `0248cd2` + UI 微调 `6d531da`，HEAD = `6d531da`）/ DEC-062 landed status**：

新建（实际落地）/ New (actually landed):

- `src/roadshow/roadshowSignalTypes.ts`
- `src/roadshow/roadshowSignalValidator.ts`
- `src/roadshow/index.ts`
- `public/roadshow-simulator.js`
- `tests/roadshow/roadshowSignalContract.test.ts`
- `tests/roadshow/roadshowSimulatorScenarios.test.ts`
- `tests/roadshow/roadshowBoundary.test.ts`

修改（实际落地）/ Modify (actually landed): `public/debug.html`（追加 Roadshow / 多模态调试 section + UI 微调标题与 toggle 按钮），`DECISION_LOG.md`（DEC-062 entry）。

**DEC-063 implementation 候选文件清单（owner-locked，C2-A 不实施）/ DEC-063 implementation candidate file list (owner-locked; C2-A does NOT implement)**：

新建 / New:

- `src/roadshow/roadshowSignalIngester.ts` — in-process singleton；持 latest signal + ≤ 5 条 FIFO ring buffer；暴露 `setLatest(signal)` / `getLatest()` / `getHistory()` 三个纯函数 getter / setter；不读 `process.env`；不 import `src/affect/**` / `src/memory/**` / `src/orchestrator/**` / `src/types.ts`。
  In-process singleton holding the latest signal and a ≤ 5 FIFO ring buffer; exposes the three pure getter/setter functions `setLatest(signal)` / `getLatest()` / `getHistory()`; does not read `process.env`; does not import `src/affect/**` / `src/memory/**` / `src/orchestrator/**` / `src/types.ts`.
- `src/roadshow/roadshowSignalIngester.testing.ts`（Owner OQ-H）— 测试专用 reset helper（如 `__resetRoadshowSignalIngesterForTest()`）；**不**通过 `src/roadshow/index.ts` re-export；仅被 `tests/roadshow/**` 引用；DEC-063 boundary test 必须断言此 invariant。
  (Owner OQ-H) test-only reset helper (e.g. `__resetRoadshowSignalIngesterForTest()`); NOT re-exported through `src/roadshow/index.ts`; referenced only by `tests/roadshow/**`; the DEC-063 boundary test must assert this invariant.
- `src/roadshow/roadshowHttpHandlers.ts` — 三个 HTTP handler（`handleRoadshowSignalPost` / `handleRoadshowLatestGet` / `handleRoadshowHistoryGet`）+ isolated `isRoadshowIngestEnabled()` flag helper + isolated `isOriginAllowed(origin)` helper；所有 `process.env` 读取仅在此文件；所有 Origin / 媒体类型 / 大小 / 方法判定仅在此文件。
  Three HTTP handlers (`handleRoadshowSignalPost` / `handleRoadshowLatestGet` / `handleRoadshowHistoryGet`) + the isolated `isRoadshowIngestEnabled()` flag helper + the isolated `isOriginAllowed(origin)` helper; all `process.env` reads live only in this file; all Origin / media-type / size / method decisions live only in this file.
- `tests/roadshow/roadshowHttpIngest.test.ts` — HTTP handler 单元测试：endpoint × method matrix、flag-on / flag-off 行为、Origin 闭集 / 拒收、`Content-Type` 拒收、body 超限、forbidden-key 拒收、schema-fail 拒收、`/latest` `null` 初态、`/history` FIFO 顺序、响应三态 envelope byte-equivalent。
  HTTP-handler unit tests: endpoint × method matrix; flag-on / flag-off behaviour; Origin accept-set / reject; `Content-Type` reject; body over-cap; forbidden-key reject; schema-fail reject; `/latest` `null` initial state; `/history` FIFO ordering; tri-state envelope byte-equivalent.

修改 / Modify:

- `src/roadshow/index.ts` — additive only：re-export `roadshowSignalIngester.ts` 的 public surface（`setLatest` / `getLatest` / `getHistory`）、re-export `roadshowHttpHandlers.ts` 的 3 个 handler；**不**re-export `.testing.ts`；不引入对 `src/types.ts` / `src/orchestrator/**` / `src/affect/**` / `src/memory/**` 的依赖。
  Additive only: re-export the public surface of `roadshowSignalIngester.ts` (`setLatest` / `getLatest` / `getHistory`) and the 3 handlers from `roadshowHttpHandlers.ts`; does NOT re-export `.testing.ts`; does NOT introduce dependencies on `src/types.ts` / `src/orchestrator/**` / `src/affect/**` / `src/memory/**`.
- `src/websocket/server.ts` — 在 `createServer` 既有 HTTP 路由分支后追加 3 个 `if (req.url === "/api/dev/roadshow/…")` 分支 + OPTIONS 分支；**不**触动 `wss.on("connection")` / WebSocket envelope / `ClientMessage` / `ServerMessage` / `parseClientMessage` / 任何既有 HTTP route。`src/websocket/` 在 DEC-063 implementation 期间须被加入 `tests/roadshow/roadshowBoundary.test.ts` 的 **DEC-063 specified-consumer 例外**，路径白名单 = `src/websocket/server.ts` 一条，token 白名单 = roadshow endpoint 字面量（如 `/api/dev/roadshow/signal` / `/api/dev/roadshow/latest` / `/api/dev/roadshow/history`） + handler import 标识符（如 `handleRoadshowSignalPost`），同时 `tests/roadshow/roadshowBoundary.test.ts` 必须新增一条 counter-assertion 防止例外被静默放宽。该 specified-consumer pattern 镜像 Doc 42 v0.3 / DEC-061 对 `src/orchestrator/duplexOrchestrator.ts` 的最小化例外。
  Append 3 `if (req.url === "/api/dev/roadshow/…")` branches and an OPTIONS branch after the existing HTTP routing branches in `createServer`; do NOT touch `wss.on("connection")` / WebSocket envelope / `ClientMessage` / `ServerMessage` / `parseClientMessage` / any existing HTTP route. During the DEC-063 implementation, `src/websocket/` must be added to a **DEC-063 specified-consumer exception** inside `tests/roadshow/roadshowBoundary.test.ts`; the path whitelist = the single file `src/websocket/server.ts`, the token whitelist = the roadshow endpoint literals (e.g. `/api/dev/roadshow/signal` / `/api/dev/roadshow/latest` / `/api/dev/roadshow/history`) plus the handler import identifiers (e.g. `handleRoadshowSignalPost`); `tests/roadshow/roadshowBoundary.test.ts` must also add a counter-assertion preventing silent widening of the exception. This specified-consumer pattern mirrors the Doc 42 v0.3 / DEC-061 minimal exception applied to `src/orchestrator/duplexOrchestrator.ts`.
- `public/debug.html` — additive only：Roadshow section 加 `<select id="roadshowSource">` source 切换控件（Owner OQ-E，默认 `demo_simulator`），追加 500 ms `setInterval` poll handler（Owner OQ-D），polling 仅当 `<select>` 值为 `apple_bridge` 时拉起，且整段额外 JS 仍受 `localStorage.JOI_ROADSHOW_PANEL_ENABLED === "true"` 顶层 gate；DEC-062 既有内容 byte-equivalent。
  Additive only: the Roadshow section adds a `<select id="roadshowSource">` source switch (Owner OQ-E, default `demo_simulator`); a 500 ms `setInterval` poll handler is appended (Owner OQ-D); polling activates only when the `<select>` value is `apple_bridge`; the entire extra JS block is still gated at the top by `localStorage.JOI_ROADSHOW_PANEL_ENABLED === "true"`; DEC-062 existing content stays byte-equivalent.
- `tests/roadshow/roadshowBoundary.test.ts` — 追加 DEC-063 specified-consumer exception 块（如上）+ 追加 HTTP endpoint 字面量与 handler 标识符的反扫描（确保它们不出现在 `src/types.ts` / `src/providers/interfaces.ts` / `src/orchestrator/**` / `src/affect/**` / `src/memory/**` / `src/contracts/**` / `src/duplex/**` / `src/routing/**` / `src/safety/**`）。既有 DEC-062 boundary 断言保持 byte-equivalent。
  Append the DEC-063 specified-consumer exception block (as above) and a reverse scan for the HTTP endpoint literals and handler identifiers (asserting they do not appear in `src/types.ts` / `src/providers/interfaces.ts` / `src/orchestrator/**` / `src/affect/**` / `src/memory/**` / `src/contracts/**` / `src/duplex/**` / `src/routing/**` / `src/safety/**`); the existing DEC-062 boundary assertions stay byte-equivalent.

可选 / Optional（DEC-063 session 当场决定）:

- `DECISION_LOG.md` — DEC-063 entry（强烈推荐：DEC-063 同时引入 feature flag、HTTP endpoint、specified-consumer 例外，应消费 DEC 编号以守护 owner 决策可审计性）。
  Strongly recommended: DEC-063 simultaneously introduces a feature flag, HTTP endpoints, and a specified-consumer exception, so it should consume a DEC number to safeguard owner-decision auditability.

**DEC-063 implementation 严格禁止文件 / DEC-063 implementation strictly forbidden files**（DEC-062 禁止清单 byte-equivalent 继承，外加以下重申）：

- `src/types.ts`（永久冻结；DEC-063 不扩 `ClientMessage` / `ServerMessage` 任何字段）。
  Permanently frozen; DEC-063 does NOT extend any `ClientMessage` / `ServerMessage` field.
- `src/providers/interfaces.ts`（永久冻结）。
- `ServerMessage` / WebSocket envelope / Unity-facing contract（DEC-063 不新增 envelope event、不新增 outbound 字段）。
- `src/websocket/protocol.ts`（不扩 `ClientMessage` 联合；DEC-063 走纯 HTTP 路径）。
- `src/affect/**` / `src/memory/**` / `src/orchestrator/**` / `src/contracts/**` / `src/routing/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**`。
- `tests/affect/affectiveSignalSnapshotBoundary.test.ts`（Doc 42 v0.3 / DEC-061 specified-consumer 例外保持原样；DEC-063 不放宽）。
- 真实音频 / 视频 / 图像 / 人脸 / 生物特征数据 / `.env` / artifacts / logs / 任何 fixture（D3-D6）。
  Real audio / video / image / face / biometric data / `.env` / artifacts / logs / any fixture (D3-D6).

**今日 C2-A（本次 v0.2 修订）唯一允许文件 / Today's C2-A (this v0.2 amendment) only allowed files**：

- `Docs/43_Roadshow_Multimodal_Signal_Contract_and_Debug_Simulator_Design_Memo.md`（v0.1 → v0.2）。
- `DECISION_LOG.md`（追加 Governance Record；**不**新增 DEC entry）。

**今日 C2-A 严格禁止 / Today's C2-A strictly forbidden**：`src/**` / `tests/**` / `public/**` / `scripts/**` / `Docs/DOC_MANIFEST.json` / Doc 00–42 正文 / `Docs/Manus_Reports/**`（含 untracked Walla WEM 文件）/ `package.json` / `CHANGELOG.md` / 任何 fixture / `.env` / `artifacts/` / `logs/` / 真实音频 / 视频 / 图像 / 人脸 / 生物特征数据 / `.cursor/rules/*.mdc`（personal-rule 文件保留 untracked 状态，owner 单独决定是否提交）。

## §11 待 owner 决策 + 已解决决策
## §11 Open Questions + Already-Resolved Decisions

**已解决（C0 owner 锁定）/ Resolved (owner-locked during C0)**：

- **Resolved Q1（commit 拆分）**：Option B —— 今天 C0 仅产出 Doc 43 v0.1 一个 commit；contract + simulator + debug panel + tests 由后续独立 DEC-062 session 实施。
  Resolved Q1 (commit split): Option B — today's C0 produces only one commit for Doc 43 v0.1; contract + simulator + debug panel + tests are implemented in a separate later DEC-062 session.
- **Resolved Q2（`apple_bridge` ingest channel）**：(a) independent HTTP POST `/api/dev/roadshow/signal`；(c) typeguard-bypass WebSocket discriminant 显式拒绝；不动 WebSocket / `ClientMessage` / `ServerMessage`。详见 §9。
  Resolved Q2 (`apple_bridge` ingest channel): (a) an independent HTTP POST `/api/dev/roadshow/signal`; (c) the typeguard-bypass WebSocket discriminant is explicitly rejected; no change to WebSocket / `ClientMessage` / `ServerMessage`. See §9.
- **Resolved Q3（debug panel flag / safetyStateHint 指示器）**：(a) C0 仅作为 placeholder 显示，C1 v1 不接 runtime 数据；(b) 未来 `/api/dev/feature-flags` 作为 DEC-062 候选可选项文档化；(c) 扩 `debug_snapshot.payload` 撞 `src/types.ts` 永久冻结，被 a priori 拒绝。
  Resolved Q3 (debug-panel flag / safetyStateHint indicators): (a) C0 shows them as placeholders only, with no runtime data wired in C1 v1; (b) the future `/api/dev/feature-flags` is documented as a DEC-062 candidate option; (c) extending `debug_snapshot.payload` would hit the permanently-frozen `src/types.ts` and is rejected a priori.
- **Resolved Q4（标签语言）**：dual-label discipline 锁定 —— schema / 测试 / 日志使用 stable English slug（如 `approach_screen`），debug panel 按钮 UI 使用中文（如 `靠近屏幕`）。
  Resolved Q4 (label languages): the dual-label discipline is locked — the schema / tests / logs use stable English slugs (e.g. `approach_screen`) and the debug-panel button UI uses Chinese (e.g. `靠近屏幕`).
- **Resolved Q5（`confidence` 语义）**：simulator 使用 per-scenario presets（v1 不实现 slider）；`leaving_frame` 默认 `0.6`；slider 仅作为未来 follow-up 文档化，不进入 DEC-062 v1 scope。
  Resolved Q5 (`confidence` semantic): the simulator uses per-scenario presets (no slider in v1); `leaving_frame` defaults to `0.6`; the slider is documented only as a future follow-up and is NOT in DEC-062 v1 scope.

**v0.1 仍待 owner 决策（C1 / DEC-062 session）—— v0.2 已解决落子 / v0.1 open questions deferred to C1 / DEC-062 — resolved in v0.2**：

- **OQ1（DEC-062 是否消费 `DEC-062` 编号）—— Resolved**：是，消费 `DEC-062`（DEC-062 entry 已记录于 `DECISION_LOG.md`，commit `0248cd2`）。
  Resolved: yes, consume `DEC-062` (the DEC-062 entry is recorded in `DECISION_LOG.md`, commit `0248cd2`).
- **OQ2（simulator console warn）—— Resolved**：是，`public/roadshow-simulator.js` 首次加载 `console.warn("JOI roadshow simulator is demo-only: no real sensor, no production claim.")` 一次（DEC-062 OQ2）。
  Resolved: yes, `public/roadshow-simulator.js` emits `console.warn("JOI roadshow simulator is demo-only: no real sensor, no production claim.")` once on first load (DEC-062 OQ2).
- **OQ3（5 slug Doc 43 中冻结 + `RoadshowScenarioSlug` 联合 + 单测守护）—— Resolved**：是，在 `src/roadshow/roadshowSignalTypes.ts` 导出为 `RoadshowScenarioSlug = "approach_screen" | "long_silence" | "fast_speech" | "fragile_memory" | "leaving_frame"`；`tests/roadshow/roadshowSimulatorScenarios.test.ts` 测试字面量集合冻结。
  Resolved: yes, exported in `src/roadshow/roadshowSignalTypes.ts` as `RoadshowScenarioSlug = "approach_screen" | "long_silence" | "fast_speech" | "fragile_memory" | "leaving_frame"`; the literal set is frozen by `tests/roadshow/roadshowSimulatorScenarios.test.ts`.
- **OQ4（Replaceability invariance test 合并 vs 独立）—— Resolved**：合并入 `tests/roadshow/roadshowSimulatorScenarios.test.ts`（DEC-062 OQ4）。
  Resolved: merged into `tests/roadshow/roadshowSimulatorScenarios.test.ts` (DEC-062 OQ4).
- **OQ5（ingester → `DuplexOrchestrator` `safetyStateHint` 映射）—— Resolved（C2-A 与 OQ-G 重申）**：DEC-063 v1 期间**不**做此映射；ingester 不接入 `DuplexOrchestrator`、不接入 `safetyStateHint`、不重叠 DEC-061 OQ-B `LAYER1_SAFETY_MODES`；`interactionState="boundary"` 仍仅为 debug panel state，不进入 runtime。任何未来映射必须由独立 DEC 立案。
  Resolved (reaffirmed by C2-A and OQ-G): DEC-063 v1 does NOT perform this mapping; the ingester does NOT wire into `DuplexOrchestrator`, does NOT wire into `safetyStateHint`, and does NOT overlap with DEC-061 OQ-B's `LAYER1_SAFETY_MODES`; `interactionState="boundary"` remains debug-panel state only and does NOT enter runtime. Any future mapping requires a separate DEC.
- **OQ6（TML out of scope，重申）—— Resolved**：DEC-062 v1 / DEC-063 v1 均不引入 TML 字段、不预留 TML wiring 接缝；任何 TML 接入按 `Docs/Manus_Reports/TML_Interaction_Model_Research_Index.md` §4 独立立案（与 C2-A OQ-I 重合）。
  Resolved: neither DEC-062 v1 nor DEC-063 v1 introduces a TML field nor reserves a TML wiring seam; any TML wiring follows the `Docs/Manus_Reports/TML_Interaction_Model_Research_Index.md` §4 path with separate authorization (coincides with C2-A OQ-I).

**Resolved（C2-A owner 锁定，2026-05-19）/ Resolved (owner-locked during C2-A, 2026-05-19)**：

- **OQ-A（DEC-063 编号消费）—— Resolved**：是，未来 Roadshow HTTP Ingest Bridge implementation 消费 `DEC-063` 编号；本次 C2-A 仅治理修订 Doc 43 v0.2，**不**消费 DEC-063 编号、**不**实施任何 endpoint。
  Resolved: yes, the future Roadshow HTTP Ingest Bridge implementation consumes `DEC-063`; this C2-A is a governance-only amendment to Doc 43 v0.2 and does NOT consume the DEC-063 number nor implement any endpoint.
- **OQ-B（治理修订与 implementation 拆分）—— Resolved**：拆分。C2-A（本次）仅落 Doc 43 v0.2 + `DECISION_LOG.md` Governance Record；DEC-063 implementation 在后续独立 owner-authorized session 中以单独 commit 发布。
  Resolved: split. C2-A (this turn) lands only Doc 43 v0.2 + a `DECISION_LOG.md` Governance Record; the DEC-063 implementation ships as a separate commit in a subsequent owner-authorized session.
- **OQ-C（Origin 策略）—— Resolved**：default-deny non-local。接受请求头未携带 `Origin`、接受 `localhost` / `127.0.0.1` / `::1` Origin、其它 Origin 一律 `403 Forbidden`。`JOI_ROADSHOW_INGEST_TRUST_REMOTE` 在 v1 **不**实施，仅文档化为未来扩展锚点。详见 §9.A 第 3 节。
  Resolved: default-deny non-local. Accept missing `Origin`; accept `localhost` / `127.0.0.1` / `::1`; any other Origin returns `403 Forbidden`. `JOI_ROADSHOW_INGEST_TRUST_REMOTE` is NOT implemented in v1 and is documented only as a future anchor. See §9.A item 3.
- **OQ-D（apple_bridge poll cadence）—— Resolved**：500 ms。debug panel 在 source `<select>` 为 `apple_bridge` 时启动 `setInterval(…, 500)` 拉起 `/api/dev/roadshow/latest`（与可选 `/api/dev/roadshow/history`），切回 `demo_simulator` 时清除该 interval。
  Resolved: 500 ms. The debug panel starts `setInterval(…, 500)` polling `/api/dev/roadshow/latest` (and optionally `/api/dev/roadshow/history`) when the source `<select>` is `apple_bridge`; the interval is cleared on switch back to `demo_simulator`.
- **OQ-E（debug panel source 选择方式）—— Resolved**：显式 `<select id="roadshowSource">` UI 控件，默认 `demo_simulator`。隐式自动检测（如 ping endpoint health）显式拒绝。控件本身仍受 `localStorage.JOI_ROADSHOW_PANEL_ENABLED === "true"` 顶层 gate。
  Resolved: an explicit `<select id="roadshowSource">` UI control defaulting to `demo_simulator`. Implicit auto-detection (e.g. ping endpoint health) is explicitly rejected. The control itself is still gated by the top-level `localStorage.JOI_ROADSHOW_PANEL_ENABLED === "true"`.
- **OQ-F（`/history` 响应 envelope）—— Resolved**：`{ ok: true, signals: RoadshowSignal[] }`。**不**返回裸数组；失败一律 `{ ok: false, reason?: string, errors?: string[] }`。详见 §9.A 第 1 节响应 envelope 三态表。
  Resolved: `{ ok: true, signals: RoadshowSignal[] }`. NEVER a bare array; failure always `{ ok: false, reason?: string, errors?: string[] }`. See §9.A item 1 tri-state envelope table.
- **OQ-G（`RoadshowSource` 闭枚举 + 多设备 disambig）—— Resolved**：DEC-063 v1 期间 `RoadshowSource` 联合保持 `"demo_simulator" | "apple_bridge"` 两值封闭；多设备（iPhone + MacBook 同时 emit）通过 `sessionId` 区分，不扩枚举。任何新增字面量须独立 DEC。
  Resolved: during DEC-063 v1 the `RoadshowSource` union remains closed at `"demo_simulator" | "apple_bridge"`; multi-device emit is disambiguated by `sessionId`, not by enum expansion. Any new literal requires a separate DEC.
- **OQ-H（ingester 测试 reset helper）—— Resolved**：使用独立文件 `src/roadshow/roadshowSignalIngester.testing.ts`；**不**通过 `src/roadshow/index.ts` re-export；仅被 `tests/roadshow/**` 引用；DEC-063 boundary test 必须断言此 invariant。
  Resolved: use the separate file `src/roadshow/roadshowSignalIngester.testing.ts`; NOT re-exported through `src/roadshow/index.ts`; referenced only by `tests/roadshow/**`; the DEC-063 boundary test must assert this invariant.
- **OQ-I（TML scope）—— Resolved**：TML interaction model 仍 out of scope（与 v0.1 OQ6 / DEC-062 OQ6 重申一致）。DEC-063 v1 不引入 TML 字段、不预留 TML wiring 接缝。
  Resolved: the TML interaction model remains out of scope (consistent with v0.1 OQ6 / DEC-062 OQ6). DEC-063 v1 does NOT introduce a TML field nor reserve a TML wiring seam.

**仍待 owner 决策（留待 DEC-063 implementation session）/ Still open (deferred to the DEC-063 implementation session)**：

- **OQ-J**：DEC-063 implementation 阶段 POST body 上限确切字节数（推荐 8 KiB；Owner 在 DEC-063 session 终审）。
  Final POST body cap byte count (recommendation 8 KiB; owner's final call at the DEC-063 session).
- **OQ-K**：flag-off 状态下是否对 `/latest` / `/history` 也返回 `403`（推荐是；与 `POST` 一致；Owner 在 DEC-063 session 终审）。
  Whether `/latest` / `/history` also return `403` when the flag is off (recommendation yes, consistent with `POST`; owner's final call at the DEC-063 session).
- **OQ-L**：DEC-063 boundary test 中 `src/websocket/server.ts` specified-consumer 例外允许 token 集合的确切字面量清单（推荐：3 个 endpoint 字面量 + 4 个 handler / helper 标识符；Owner 在 DEC-063 session 终审）。
  Exact literal list of allowed tokens for the `src/websocket/server.ts` specified-consumer exception inside the DEC-063 boundary test (recommendation: the 3 endpoint literals plus the 4 handler / helper identifiers; owner's final call at the DEC-063 session).

## §12 非目标
## §12 Non-goals

- 不实施代码；本 memo 不创建任何 `src/**` / `tests/**` / `scripts/**` / `public/**` / `DECISION_LOG.md` / `Docs/DOC_MANIFEST.json` 改动。
  No implementation; this memo creates no `src/**` / `tests/**` / `scripts/**` / `public/**` / `DECISION_LOG.md` / `Docs/DOC_MANIFEST.json` change.
- 不修改任何永久冻结路径（`src/types.ts` / `src/providers/interfaces.ts` / `ServerMessage` / WebSocket envelope / Unity contract）；不修改 `src/routing/**` / `src/contracts/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**` / `src/affect/**` / `src/memory/**` / `src/orchestrator/**`；不扩 `ClientMessage`；不扩 envelope event。
  Does not modify any permanently-frozen path (`src/types.ts` / `src/providers/interfaces.ts` / `ServerMessage` / WebSocket envelope / Unity contract); does not modify `src/routing/**` / `src/contracts/**` / `src/duplex/**` / `src/emotion/**` / `src/safety/**` / `src/affect/**` / `src/memory/**` / `src/orchestrator/**`; does not extend `ClientMessage`; does not extend envelope events.
- 不接真实摄像头、不接真实麦克风、不接 MacBook / iPhone / iPad 实采。不构建 classifier / VAD / MoE；不调 vendor / LLM / TTS / ASR；不发起任何网络请求；不写盘外资源。
  No real camera, no real microphone, no MacBook / iPhone / iPad capture. No classifier / VAD / MoE; no vendor / LLM / TTS / ASR; no network request; no disk write.
- 不接收真实用户数据；不启动多模态采集；不构建训练数据集（D6 不存在）；不暴露派生字段到 product channel。
  No real-user data ingestion; no multimodal capture; no training dataset (D6 does not exist); no derived-field exposure to any product channel.
- 不预授权 DEC-062 implementation；不预占 DEC-062 编号；不预授权任何后续 DEC（如可能的 ingester → `DuplexOrchestrator` wiring DEC、`apple_bridge` 接入 DEC、`/api/dev/feature-flags` endpoint DEC、`window.__joiRoadshowSimulator__` console warn DEC 等）。
  Does not pre-authorize the DEC-062 implementation; does not pre-consume the DEC-062 number; does not pre-authorize any subsequent DEC (e.g. a possible ingester → `DuplexOrchestrator` wiring DEC, an `apple_bridge` wiring DEC, an `/api/dev/feature-flags` endpoint DEC, a `window.__joiRoadshowSimulator__` console-warn DEC).
- 不主张 Scenario 3.3 passed / Round-2A completed / official measurement / legal compliance（PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法）；本 memo 不是法律意见。
  Does not claim Scenario 3.3 passed / Round-2A completed / official measurement / legal compliance (PIPL / DSL / CSL / Generative-AI Interim Measures); this memo is not legal advice.

## §13 变更记录
## §13 Change Log

- v0.1 — 初稿，Doc 43 前置设计 memo；基线 `f2683ae`（DEC-061 implementation）；锁定 `RoadshowSignal` v1 schema（8 个封闭枚举 + `confidence ∈ [0, 1]` + `timestampMs` 非负有限）；锁定 FORBIDDEN_RAW_KEYS（DEC-059 原集合 + roadshow 扩展子集）；锁定 D0 / D2 / D3-D6 数据治理（D2 仅作为未来 `apple_bridge` 通路的预留，不实施）；锁定 debug panel §6 新 section 形状 + `localStorage.JOI_ROADSHOW_PANEL_ENABLED` gating（默认 off）；锁定 simulator §7 API + dual-label discipline + per-scenario `confidence` presets（`leaving_frame=0.6`，其它由 §8 表给出）；锁定 5 个 roadshow 场景（`approach_screen` / `long_silence` / `fast_speech` / `fragile_memory` / `leaving_frame`，每个含 preset 字段 + HIMO 观察 + debug panel 显示 + 文档化 demo 行为）；锁定未来 `apple_bridge` ingest 通道为 HTTP POST `/api/dev/roadshow/signal`，feature flag `JOI_ROADSHOW_INGEST_ENABLED` 默认 `false`，per-call 解析、不缓存；显式拒绝 WebSocket typeguard-bypass discriminant；锁定 §10 文件范围（C0 唯一 allowed file 是本 memo，DEC-062 候选文件列表给出 7 个新建 + 1 个修改 + 2 个可选）；锁定 §12 非目标 + 非主张；锁定 §11 已解决 Q1-Q5 与 6 项 open OQ1-OQ6；TML interaction model out of scope（OQ6）；Doc 39 §15 14 项 readiness gate 在 Doc 43 / Work Package C1 / DEC-062 v1 期间保持全闭；本 memo 不消耗 DEC 编号、不预占 DEC-062 编号、不预授权 DEC-062 implementation。
  v0.1 — initial draft, pre-implementation design memo for Doc 43; baseline `f2683ae` (DEC-061 implementation); locks the `RoadshowSignal` v1 schema (8 closed enums + `confidence ∈ [0, 1]` + non-negative finite `timestampMs`); locks FORBIDDEN_RAW_KEYS (the DEC-059 set plus the roadshow extension subset); locks D0 / D2 / D3-D6 data governance (D2 is reserved only for the future `apple_bridge` channel and is not implemented); locks the debug-panel §6 new section shape + the `localStorage.JOI_ROADSHOW_PANEL_ENABLED` gating (default off); locks the simulator §7 API + the dual-label discipline + per-scenario `confidence` presets (`leaving_frame=0.6`, others given in the §8 table); locks the five roadshow scenarios (`approach_screen` / `long_silence` / `fast_speech` / `fragile_memory` / `leaving_frame`, each with preset fields + HIMO observation + debug-panel display + documented demo behaviour); locks the future `apple_bridge` ingest channel as HTTP POST `/api/dev/roadshow/signal`, with `JOI_ROADSHOW_INGEST_ENABLED` defaulting to `false`, per-call parsing, never cached; explicitly rejects the WebSocket typeguard-bypass discriminant; locks the §10 file scope (today's only allowed file is this memo; the DEC-062 candidate file list contains 7 new + 1 modify + 2 optional); locks §12 non-goals + non-claims; locks §11 resolved Q1-Q5 plus six open OQ1-OQ6; the TML interaction model is out of scope (OQ6); the 14 Doc 39 §15 readiness gates remain fully closed during Doc 43 / Work Package C1 / DEC-062 v1; this memo consumes no DEC number, does not pre-consume the DEC-062 number, and does not pre-authorize the DEC-062 implementation.
- v0.2 — Work Package C2-A 治理 / 设计修订（owner-locked，2026-05-19；基线 HEAD = `6d531da`；Mirror = `6d531da`）。**不**实施任何 endpoint、**不**修改 `src/**` / `tests/**` / `public/**` / `scripts/**` / `Docs/DOC_MANIFEST.json`。本次修订仅追加 §0.A v0.2 状态摘要、§7.A simulator/debug 替换性边界确认（DEC-062 已实施 + DEC-063 不动 simulator 代码）、§9.A DEC-063 HTTP Ingest Bridge implementation scope（3 endpoint 矩阵 `POST /api/dev/roadshow/signal` + `GET /api/dev/roadshow/latest` + `GET /api/dev/roadshow/history`；响应 envelope 三态闭集 `{ok:true,signal:RoadshowSignal|null}` / `{ok:true,signals:RoadshowSignal[]}` / `{ok:false,reason?:string,errors?:string[]}`；feature flag `JOI_ROADSHOW_INGEST_ENABLED` 默认 `false`、only `"true"` 启用、per-call 解析、不缓存；Origin default-deny non-local，仅接受 missing Origin / localhost / 127.0.0.1 / ::1；`JOI_ROADSHOW_INGEST_TRUST_REMOTE` v1 **不**实施仅文档化为未来锚点；POST body ≤ 8 KiB；`Content-Type=application/json`；ingester 文件名锁定 `src/roadshow/roadshowSignalIngester.ts` + 测试 reset helper 独立模块 `src/roadshow/roadshowSignalIngester.testing.ts`；`RoadshowSource` 联合保持 `"demo_simulator" | "apple_bridge"` 封闭，多设备由 `sessionId` 区分；ingester 绝不接 `safetyStateHint` / `DuplexOrchestrator` / `affect` / `memory` / `contracts` / `routing` / `duplex` / `emotion` / `safety` / `protocol.ts` / `ClientMessage` / `ServerMessage` / `tests/affect/affectiveSignalSnapshotBoundary.test.ts`）、§10.A DEC-062 已实施状态确认 + DEC-063 implementation 候选文件清单（新建 `src/roadshow/roadshowSignalIngester.ts` / `src/roadshow/roadshowSignalIngester.testing.ts` / `src/roadshow/roadshowHttpHandlers.ts` / `tests/roadshow/roadshowHttpIngest.test.ts`，修改 `src/roadshow/index.ts` / `src/websocket/server.ts` / `public/debug.html` / `tests/roadshow/roadshowBoundary.test.ts`；可选 `DECISION_LOG.md` DEC-063 entry；`src/websocket/server.ts` 须在 DEC-063 boundary test 中加入最小化 specified-consumer 例外，模式镜像 Doc 42 v0.3 / DEC-061 对 `src/orchestrator/duplexOrchestrator.ts` 的处理）、§11 OQ1-OQ6 全部从"仍待 owner 决策"迁移至"已解决"（DEC-062 实施结果对账），并追加 C2-A owner 决策 OQ-A..OQ-I 全部 Resolved（OQ-A 消费 DEC-063；OQ-B 治理与 implementation 拆分；OQ-C default-deny non-local + `JOI_ROADSHOW_INGEST_TRUST_REMOTE` v1 不实施；OQ-D poll cadence 500 ms；OQ-E 显式 `<select id="roadshowSource">`，默认 `demo_simulator`；OQ-F `/history` 返回 `{ok:true,signals:[...]}`；OQ-G `RoadshowSource` 闭枚举 + `sessionId` 多设备 disambig；OQ-H 独立 `.testing.ts` reset helper；OQ-I TML out of scope 重申），并新增 DEC-063 implementation session 留待 owner 决策的 OQ-J / OQ-K / OQ-L、§13 v0.2 本条目。本修订不消费 DEC 编号、不预占 `DEC-063` 编号、不预授权 DEC-063 implementation；DEC-063 implementation 必须在后续独立 owner-authorized session 中以单独 commit 发布；Doc 39 §15 14 项 readiness gate 在 v0.2 期间保持全闭；不接真实摄像头 / 麦克风 / MacBook / iPhone / iPad 实采；不训练任何模型；不发起任何网络请求；不写盘外资源；不修改 Unity-facing contract / WebSocket envelope / `ClientMessage` / `ServerMessage` / `src/types.ts` / `src/providers/interfaces.ts` / `src/affect/**` / `src/memory/**` / `src/orchestrator/**` / `tests/affect/affectiveSignalSnapshotBoundary.test.ts`。
  v0.2 — Work Package C2-A governance / design amendment (owner-locked 2026-05-19; baseline HEAD = `6d531da`; mirror = `6d531da`). Implements **no** endpoint and modifies **no** `src/**` / `tests/**` / `public/**` / `scripts/**` / `Docs/DOC_MANIFEST.json`. The amendment appends only: §0.A v0.2 status summary; §7.A simulator/debug replaceability boundary confirmation (DEC-062 has landed; DEC-063 does NOT touch simulator code); §9.A DEC-063 HTTP Ingest Bridge implementation scope (the 3-endpoint matrix `POST /api/dev/roadshow/signal` + `GET /api/dev/roadshow/latest` + `GET /api/dev/roadshow/history`; the closed tri-state response envelope `{ok:true,signal:RoadshowSignal|null}` / `{ok:true,signals:RoadshowSignal[]}` / `{ok:false,reason?:string,errors?:string[]}`; feature flag `JOI_ROADSHOW_INGEST_ENABLED` defaults `false`, only the literal `"true"` enables, per-call parsing, never cached; Origin default-deny non-local, accepting only missing Origin / localhost / 127.0.0.1 / ::1; `JOI_ROADSHOW_INGEST_TRUST_REMOTE` is NOT implemented in v1 and is documented only as a future anchor; POST body ≤ 8 KiB; `Content-Type=application/json`; the ingester filename is locked at `src/roadshow/roadshowSignalIngester.ts` with the test reset helper in the separate module `src/roadshow/roadshowSignalIngester.testing.ts`; the `RoadshowSource` union remains closed at `"demo_simulator" | "apple_bridge"`, multi-device emit disambiguated by `sessionId`; the ingester MUST NEVER wire into `safetyStateHint` / `DuplexOrchestrator` / `affect` / `memory` / `contracts` / `routing` / `duplex` / `emotion` / `safety` / `protocol.ts` / `ClientMessage` / `ServerMessage` / `tests/affect/affectiveSignalSnapshotBoundary.test.ts`); §10.A DEC-062 landed-state confirmation + DEC-063 implementation candidate file list (new `src/roadshow/roadshowSignalIngester.ts` / `src/roadshow/roadshowSignalIngester.testing.ts` / `src/roadshow/roadshowHttpHandlers.ts` / `tests/roadshow/roadshowHttpIngest.test.ts`; modify `src/roadshow/index.ts` / `src/websocket/server.ts` / `public/debug.html` / `tests/roadshow/roadshowBoundary.test.ts`; optional `DECISION_LOG.md` DEC-063 entry; `src/websocket/server.ts` must be granted a minimal specified-consumer exception inside the DEC-063 boundary test, mirroring the Doc 42 v0.3 / DEC-061 handling of `src/orchestrator/duplexOrchestrator.ts`); migration of §11 OQ1-OQ6 from "Still open" to "Resolved" with DEC-062 outcomes; addition of C2-A owner decisions OQ-A..OQ-I all marked Resolved (OQ-A consume DEC-063; OQ-B split governance and implementation; OQ-C default-deny non-local + `JOI_ROADSHOW_INGEST_TRUST_REMOTE` not in v1; OQ-D 500 ms poll cadence; OQ-E explicit `<select id="roadshowSource">` defaulting to `demo_simulator`; OQ-F `/history` returns `{ok:true,signals:[...]}`; OQ-G closed `RoadshowSource` + `sessionId` multi-device disambig; OQ-H separate `.testing.ts` reset helper; OQ-I TML out of scope reaffirmed); addition of new OQ-J / OQ-K / OQ-L deferred to the DEC-063 implementation session; §13 v0.2 entry. This amendment consumes NO DEC number, does NOT pre-consume the `DEC-063` number, and does NOT pre-authorize the DEC-063 implementation; the DEC-063 implementation must be published as a separate commit in a subsequent owner-authorized session; the 14 Doc 39 §15 readiness gates remain fully closed during v0.2; no real camera / microphone / MacBook / iPhone / iPad capture; no model training; no network request; no off-disk resource; no modification of the Unity-facing contract / WebSocket envelope / `ClientMessage` / `ServerMessage` / `src/types.ts` / `src/providers/interfaces.ts` / `src/affect/**` / `src/memory/**` / `src/orchestrator/**` / `tests/affect/affectiveSignalSnapshotBoundary.test.ts`.
