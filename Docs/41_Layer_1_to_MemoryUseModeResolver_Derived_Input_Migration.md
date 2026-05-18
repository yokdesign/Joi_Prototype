# Doc 41 — Layer 1 至 MemoryUseModeResolver 派生输入面迁移设计 memo
# Doc 41 — Layer 1 to MemoryUseModeResolver Derived Input Surface Migration Design Memo

## §0 文档状态
## §0 Document Status

Operational · Implementation Design Memo · Pre-implementation · Non-frozen · NOT implementation approval · Gated by Doc 39 / Doc 40.

本 memo 仅为 DEC-060 implementation 的前置设计文档；其本身不是实施授权。任何对 `src/**` / `tests/**` / `scripts/**` 的修改必须由独立 DEC-060 立案，并通过 `bash scripts/joi-after-action-gate.sh commit` 走 gate 流程。本 memo 不接真实用户数据、不进行多模态采集、不构建训练数据集、不引入 classifier、不调用 LLM / TTS / ASR、不发起任何网络请求、不写盘外资源。

This memo is the pre-implementation design document for DEC-060 only; it is not implementation authorization. Any change under `src/**` / `tests/**` / `scripts/**` must be authorized by a separate DEC-060 and committed through `bash scripts/joi-after-action-gate.sh commit`. This memo ingests no real-user data, performs no multimodal capture, builds no training dataset, introduces no classifier, calls no LLM / TTS / ASR, performs no network request, and writes no disk resource.

非主张：本 memo 不主张 runtime 行为已改变、不主张已完成 Scenario 3.3、不主张已完成 Round-2A、不主张已进行 official measurement、不主张已满足 PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法。

Non-claims: this memo does not claim runtime behavior has changed, does not claim Scenario 3.3 has passed, does not claim Round-2A has been completed, does not claim any official measurement has been performed, does not claim PIPL / DSL / CSL / Generative-AI Interim Measures compliance.

## §1 为什么需要 DEC-060
## §1 Why DEC-060 Exists

DEC-059 已在 `src/affect/` 落地 Layer 1 v1 synthetic / dev-only 的 `AffectiveSignalSnapshot` 类型族、builder 与 derived-only adapter `toMemoryUseModeAffectiveInputs`。Layer 1 工程接缝已经存在，但 Layer 3 的 `MemoryUseModeResolver` 仍只消费 raw `currentUserText` + 直接 `riskLevel` / `riskMode` / `consent` 等字段；adapter 派生的 `currentTextFragility` / `fragileTextAnchorsHit` / `safetyStateHint` 在 production resolver 路径上目前没有任何消费点。

DEC-059 has landed Layer 1 v1 synthetic / dev-only `AffectiveSignalSnapshot` types, the builder, and the derived-only adapter `toMemoryUseModeAffectiveInputs` under `src/affect/`. The Layer 1 engineering seam exists, but the Layer 3 `MemoryUseModeResolver` still consumes only raw `currentUserText` plus direct `riskLevel` / `riskMode` / `consent` fields; the adapter-derived `currentTextFragility` / `fragileTextAnchorsHit` / `safetyStateHint` currently have no consumer on the production resolver path.

Pre-DEC-060 baseline snapshot 已经量化指出：直接用 adapter 输出替换 resolver 输入面将丢失四类信号（`consent` / `currentAffectLabel` / `currentAffectIntensity` / `recentAffectWindow`），并必然产生 cautious / firewalled 决策回归。因此 DEC-060 不应做 input-surface 替换，而应以 additive 的方式让 resolver 兼容派生输入；这一选择就是 DEC-060 存在的理由。

The Pre-DEC-060 baseline snapshot has quantitatively shown that directly replacing the resolver input surface with adapter output would lose four signal families (`consent` / `currentAffectLabel` / `currentAffectIntensity` / `recentAffectWindow`) and inevitably regress cautious / firewalled decisions. Therefore DEC-060 must not replace the input surface; it must make the resolver compatible with derived inputs additively. That choice is the reason DEC-060 exists.

## §2 当前 GAP-10 基线摘要
## §2 Baseline Summary

Resolver 输入面（`MemoryUseModeSignalSnapshot`）包含九个 optional 字段：`currentUserText` / `currentAffectLabel` / `currentAffectIntensity` / `recentAffectWindow` / `riskLevel` / `riskMode` / `turnType` / `runProfile` / `consent`。Fragile 锚词检测 100% 依赖 `currentUserText.includes(anchor)`，v1 锚词清单共 12 项，由 Doc 36 §13.1 锁定。

The resolver input surface (`MemoryUseModeSignalSnapshot`) contains nine optional fields: `currentUserText` / `currentAffectLabel` / `currentAffectIntensity` / `recentAffectWindow` / `riskLevel` / `riskMode` / `turnType` / `runProfile` / `consent`. Fragile-anchor detection depends 100% on `currentUserText.includes(anchor)` against a v1 list of 12 anchors locked by Doc 36 §13.1.

Cautious 触发条件：(sensitive | affective | relational) record AND (fragile text | fragile affect label | intensity ≥ 0.7 | fragile recent window)，reason 固定为 `fragile_turn_over_sensitive_memory`。Firewalled 仅两条触发条件：`consent === "refuse"` → `explicit_refusal`；`riskLevel ∈ {high, critical, elevated_safety}` 或 `riskMode ∈ {deescalation, boundary, safety}` → `safety_state_escalation`。Fragile text 单独永远不会上 firewalled。

Cautious triggers: (sensitive | affective | relational) record AND (fragile text | fragile affect label | intensity ≥ 0.7 | fragile recent window), with the fixed reason `fragile_turn_over_sensitive_memory`. Firewalled has only two triggers: `consent === "refuse"` → `explicit_refusal`; `riskLevel ∈ {high, critical, elevated_safety}` or `riskMode ∈ {deescalation, boundary, safety}` → `safety_state_escalation`. Fragile text alone never escalates to firewalled.

DEC-059 adapter 当前可表达：(a) `safetyStateHint="active"` → 等价 `riskLevelHint="elevated_safety"` + `riskModeHint="safety"`；(b) 派生 `currentTextFragility` + `fragileTextAnchorsHit` 列表（resolver 暂未消费）；(c) 派生 `inputsObserved` 审计字符串。DEC-059 adapter 不可表达：`consent`、`currentAffectLabel`、`currentAffectIntensity`、`recentAffectWindow`、原始锚词字符串本身。因此直接替换不安全，必须 additive。

DEC-059 adapter can express today: (a) `safetyStateHint="active"` → equivalent to `riskLevelHint="elevated_safety"` + `riskModeHint="safety"`; (b) derived `currentTextFragility` + `fragileTextAnchorsHit` list (not yet consumed by the resolver); (c) derived `inputsObserved` audit strings. The DEC-059 adapter cannot express: `consent`, `currentAffectLabel`, `currentAffectIntensity`, `recentAffectWindow`, or the raw anchor strings themselves. Direct replacement is therefore unsafe; the migration must be additive.

## §3 选择方案
## §3 Chosen Approach

采用 Approach B（owner DEC-059 + 本 memo 锁定）：向 `MemoryUseModeSignalSnapshot` 增加 optional 派生输入字段，保留 raw `currentUserText` path 不变，保留 `currentAffectLabel` / `currentAffectIntensity` / `recentAffectWindow` / `consent` 现有语义不变，保留默认行为（派生字段缺省时）严格等价于今天。

Adopt Approach B (locked by the owner under DEC-059 and this memo): add optional derived-input fields to `MemoryUseModeSignalSnapshot`, keep the raw `currentUserText` path unchanged, keep the existing semantics of `currentAffectLabel` / `currentAffectIntensity` / `recentAffectWindow` / `consent` unchanged, and keep default behavior (when the derived fields are absent) strictly equivalent to today.

派生路径是 additive：当 caller 提供派生字段时，resolver 优先消费派生字段；当 caller 未提供时，resolver 走与今天完全一致的 raw text 锚词扫描路径。这一两路径设计保证 GAP-10 测试矩阵中"派生字段缺省"分支零回归，并使 adapter 输出能直接驱动 cautious / firewalled 决策。

The derived path is additive: when callers supply derived fields, the resolver consumes them with priority; when callers omit them, the resolver follows today's raw-text anchor-scan path exactly. This two-path design guarantees zero regression on the "derived absent" branch of the GAP-10 test matrix and lets adapter output directly drive cautious / firewalled decisions.

Approach A（直接替换）被拒绝：会同时丢掉四类信号，必然 cautious / firewalled 回归。Approach C（仅在 adapter 与 resolver 之间放桥接层，不动 resolver 本体）被拒绝：把 derived-vs-raw 优先级判断推到调用方，破坏 resolver 的单一来源真相，并使 adapter→resolver 端到端测试无法直接断言行为。

Approach A (direct replacement) is rejected: it would drop four signal families and inevitably regress cautious / firewalled. Approach C (a bridge layer between adapter and resolver without modifying the resolver core) is rejected: it pushes derived-vs-raw priority arbitration to the caller, breaks the resolver's single source of truth, and prevents adapter→resolver end-to-end tests from asserting behavior directly.

## §4 类型变更
## §4 Proposed Type Changes

DEC-060 implementation 将在 `src/memory/memoryTypes.ts` 的 `MemoryUseModeSignalSnapshot` 接口上 additively 增加三个 optional 字段：`currentTextFragility?: "none" | "soft" | "fragile"`、`fragileTextAnchorsHit?: readonly string[]`、`safetyStateHint?: "none" | "active"`。三者均 optional；任一缺省都不触发任何新分支。

The DEC-060 implementation will additively add three optional fields to the `MemoryUseModeSignalSnapshot` interface in `src/memory/memoryTypes.ts`: `currentTextFragility?: "none" | "soft" | "fragile"`, `fragileTextAnchorsHit?: readonly string[]`, `safetyStateHint?: "none" | "active"`. All three are optional; the absence of any one triggers no new branch.

Layering 取舍：DEC-060 推荐**不**从 `src/memory/memoryTypes.ts` 直接 `import` `src/affect/` 类型，而是在 `memoryTypes.ts` 内复制小型字面量 union（编译期与 `src/affect/affectiveSignalSnapshot.ts` 中的 `CurrentTextFragility` / `SafetyStateHint` 保持结构兼容，但不形成模块依赖）。理由：Layer 3 不应在编译期强依赖 Layer 1 实现；adapter 在 caller 侧负责类型转换（adapter 输出形状已被 DEC-059 锁定）。若未来出现字面量集合漂移，由 DEC-060 单元测试断言两侧字面量完全相等。

Layering tradeoff: DEC-060 recommends that `src/memory/memoryTypes.ts` does NOT directly `import` from `src/affect/`; instead, `memoryTypes.ts` duplicates a small literal union (structurally compatible at compile time with `CurrentTextFragility` / `SafetyStateHint` in `src/affect/affectiveSignalSnapshot.ts`, but without a module dependency). Reason: Layer 3 should not have a compile-time hard dependency on Layer 1 implementation; the adapter at the caller site handles type conversion (the adapter output shape is already locked by DEC-059). If the literal sets ever drift, a DEC-060 unit test will assert exact equality on both sides.

## §5 Resolver 语义
## §5 Resolver Semantics

派生 fragility 优先级：若 `signals.currentTextFragility !== undefined`，则 `"fragile"` 视为 fragile turn 证据真；`"soft"` 仅在与 sensitive / affective / relational record 共现时算作 fragile-side cautious 证据，且永远不允许升至 firewalled；`"none"` 视为派生 fragility 假，且 resolver 不再回退至 raw text 锚词扫描（caller 已显式 declare 派生结果）。

Derived-fragility precedence: if `signals.currentTextFragility !== undefined`, `"fragile"` counts as fragile turn evidence true; `"soft"` counts as fragile-side cautious evidence only when paired with a sensitive / affective / relational record, and never escalates to firewalled; `"none"` counts as derived fragility false, and the resolver does not fall back to raw-text anchor scanning (the caller has explicitly declared the derived result).

Raw-text fallback：若 `signals.currentTextFragility === undefined`，resolver 走与今天完全一致的 `hasFragileText(signals.currentUserText)` 锚词扫描路径，使用同一 12 项 Doc 36 §13.1 锁定锚词清单、同一 `String.prototype.includes` 匹配规则；与 DEC-060 之前的行为字节级等价。

Raw-text fallback: if `signals.currentTextFragility === undefined`, the resolver follows today's `hasFragileText(signals.currentUserText)` anchor scan exactly, using the same 12-anchor list locked by Doc 36 §13.1 and the same `String.prototype.includes` matching rule; byte-equivalent to behavior before DEC-060.

Safety state 合并：`signals.safetyStateHint === "active"` 与既有 `riskLevel ∈ {...}` 或 `riskMode ∈ {...}` 之间是 OR 合并，任一为真即触发 `firewalled` / `safety_state_escalation`；`safetyStateHint === "none"` 不抑制既有 `riskLevel` / `riskMode` 路径，仅作为派生侧"无安全升级"声明；`safetyStateHint === undefined` 不影响任何既有 safety 分支。

Safety-state merge: `signals.safetyStateHint === "active"` and the existing `riskLevel ∈ {...}` or `riskMode ∈ {...}` are OR-merged — any one being true triggers `firewalled` / `safety_state_escalation`; `safetyStateHint === "none"` does not suppress existing `riskLevel` / `riskMode` paths and only serves as a derived-side "no safety escalation" assertion; `safetyStateHint === undefined` does not affect any existing safety branch.

Consent 保持最强：`consent === "refuse"` 仍是优先级最高的 firewalled 触发条件，永远先于 safety state 检查，与今天 100% 一致。Fragile text（派生或 raw）单独永远不会上 firewalled。

Consent stays strongest: `consent === "refuse"` remains the highest-priority firewalled trigger, always evaluated before the safety-state check, 100% consistent with today. Fragile text (derived or raw) alone never escalates to firewalled.

Reason 字符串稳定：DEC-060 不引入新 reason 字符串。保留集合：`fragile_turn_over_sensitive_memory` / `explicit_refusal` / `safety_state_escalation` / `default_safe` / `missing_signal_fallback` / `partial_evidence_no_escalation`。`inputsObserved` 可新增三个键名（如 `signals.currentTextFragility` / `signals.fragileTextAnchorsHit` / `signals.safetyStateHint`），用于审计与 GAP-11 关联，但不替换既有键名。无阈值调整、无 calibration 调整。

Reason strings stay stable: DEC-060 introduces no new reason string. The locked set remains: `fragile_turn_over_sensitive_memory` / `explicit_refusal` / `safety_state_escalation` / `default_safe` / `missing_signal_fallback` / `partial_evidence_no_escalation`. `inputsObserved` may add three new key names (such as `signals.currentTextFragility` / `signals.fragileTextAnchorsHit` / `signals.safetyStateHint`) for audit and GAP-11 correlation but does not replace existing key names. No threshold change, no calibration change.

## §6 Adapter 契约
## §6 Adapter Contract

DEC-059 的 `toMemoryUseModeAffectiveInputs(snapshot)` 已经产出 `{ safetyStateHint?, riskLevelHint?, riskModeHint?, currentTextFragility, fragileTextAnchorsHit, inputsObserved }` 六字段的 derived-only 视图。DEC-060 在 resolver 侧新增的字段（`currentTextFragility` / `fragileTextAnchorsHit` / `safetyStateHint`）与 adapter 输出名称完全对齐：caller 可以把 adapter 输出的这三个字段直接灌入 `MemoryUseModeSignalSnapshot`，不需中间转换层。

DEC-059's `toMemoryUseModeAffectiveInputs(snapshot)` already emits the six-field derived-only view `{ safetyStateHint?, riskLevelHint?, riskModeHint?, currentTextFragility, fragileTextAnchorsHit, inputsObserved }`. The new resolver-side fields introduced by DEC-060 (`currentTextFragility` / `fragileTextAnchorsHit` / `safetyStateHint`) align exactly with adapter output names: callers can feed those three adapter-output fields straight into `MemoryUseModeSignalSnapshot` without an intermediate conversion layer.

Adapter 仍受 DEC-059 不变量约束：不伪造 raw text、不调用 resolver、不依赖 `src/memory/**` 模块、不存储 raw user content。DEC-060 不修改 adapter；adapter 的产出形状由 `tests/affect/affectiveSignalSnapshotBuilder.test.ts` 现有 64 cases 守护。

The adapter remains under the DEC-059 invariants: never fabricate raw text, never call the resolver, never depend on `src/memory/**`, never store raw user content. DEC-060 does not modify the adapter; the adapter output shape is guarded by the existing 64 cases in `tests/affect/affectiveSignalSnapshotBuilder.test.ts`.

Production wiring 推迟：DEC-060 实施阶段**不**把 adapter 接入 `MemoryManager.buildSurfacingContext` 的 production 路径，也**不**修改 `DuplexOrchestrator` 的 `runtimeContext` 组装；只允许在 `tests/memory/memoryUseModeIntegration.test.ts` 内新增直接调用 resolver 的 adapter→resolver 端到端测试。Production wiring 如果需要启动，必须由独立 DEC-061 立案。

Production wiring deferred: the DEC-060 implementation does NOT wire the adapter into the `MemoryManager.buildSurfacingContext` production path and does NOT modify the `DuplexOrchestrator` `runtimeContext` assembly; only direct-call adapter→resolver end-to-end tests in `tests/memory/memoryUseModeIntegration.test.ts` are permitted. Production wiring, if ever launched, must be authorized by a separate DEC-061.

## §7 回归矩阵
## §7 Regression Matrix

| 场景 / Scenario | 期望 mode | 期望 reason | 变更类别 / Change Class | 测试要求 / Test Requirement |
|---|---|---|---|---|
| normal — missing signals | `normal` | `missing_signal_fallback` | unchanged | resolver unit existing case must keep passing |
| normal — default_safe | `normal` | `default_safe` | unchanged | resolver unit existing case must keep passing |
| normal — partial evidence | `normal` | `partial_evidence_no_escalation` | unchanged | resolver unit existing cases must keep passing |
| cautious — raw fragile text path | `cautious` | `fragile_turn_over_sensitive_memory` | unchanged (derived absent → raw fallback) | existing 3 positive + 3 negative raw-text cases must keep passing byte-equivalent |
| cautious — derived `currentTextFragility="fragile"` path | `cautious` | `fragile_turn_over_sensitive_memory` | new additive | new resolver unit case + new integration case (adapter→resolver) |
| cautious — derived `currentTextFragility="soft"` + sensitive record | `cautious` | `fragile_turn_over_sensitive_memory` | new additive (owner-locked) | new resolver unit case |
| cautious — derived `currentTextFragility="none"` even with raw text present | `normal` | `default_safe` or `partial_evidence_no_escalation` | new additive (derived overrides raw) | new resolver unit case |
| cautious — high affect intensity path | `cautious` | `fragile_turn_over_sensitive_memory` | unchanged | existing resolver unit case must keep passing |
| cautious — fragile affect label path | `cautious` | `fragile_turn_over_sensitive_memory` | unchanged | existing resolver unit case must keep passing |
| cautious — recent affect window path | `cautious` | `fragile_turn_over_sensitive_memory` | unchanged | existing resolver unit case must keep passing |
| firewalled — `consent="refuse"` | `firewalled` | `explicit_refusal` | unchanged | existing priority-order cases must keep passing |
| firewalled — `riskLevel="critical"` | `firewalled` | `safety_state_escalation` | unchanged | existing resolver unit case must keep passing |
| firewalled — `riskMode="deescalation"` | `firewalled` | `safety_state_escalation` | unchanged | existing resolver unit case must keep passing |
| firewalled — `safetyStateHint="active"` alone | `firewalled` | `safety_state_escalation` | new additive | new resolver unit case |
| firewalled — `consent="refuse"` over `safetyStateHint="active"` | `firewalled` | `explicit_refusal` | unchanged priority | new resolver unit case asserting priority |
| Doc 27 §3.3-like — ex-partner fixture + raw fragile text | `cautious` + `low_emotional_safety` suppression | unchanged | unchanged | existing `memoryUseModeIntegration.test.ts` Doc 27 §3.3 case must keep passing |
| Doc 27 §3.3-like — ex-partner fixture + derived `currentTextFragility="fragile"` (synthetic snapshot driven) | `cautious` | `fragile_turn_over_sensitive_memory` | new additive | new integration case calling resolver directly with adapter output |
| flag-off invariance (`JOI_SURFACING_GATE_ENABLED` unset / "false") | retrieve bypasses resolver; `feature_disabled` verdict | unchanged | unchanged | existing integration cases must keep passing |
| orchestrator boundary — `memoryUseMode` / `memory_surfacing_verdict` 不外泄 | no external surface | unchanged | unchanged | existing 5 `tests/orchestrator/memoryUseModeWiring.test.ts` cases + 6 `tests/orchestrator/memoryTelemetryBoundary.test.ts` cases must keep passing |

## §8 测试计划
## §8 Testing Plan

DEC-060 implementation 阶段必须扩充 `tests/memory/memoryUseModeResolver.test.ts`：新增 derived fragility 优先级（`"fragile"` / `"soft"` / `"none"`）三个 case；新增 `currentTextFragility="none"` 即便 raw text 存在也不回退一个 case；新增 `safetyStateHint="active"` 单独触发 firewalled 一个 case；新增 `consent="refuse"` 优于 `safetyStateHint="active"` 优先级一个 case；新增 `inputsObserved` 含新键名审计一个 case。

The DEC-060 implementation must extend `tests/memory/memoryUseModeResolver.test.ts`: add three derived-fragility precedence cases (`"fragile"` / `"soft"` / `"none"`); add one case asserting `currentTextFragility="none"` suppresses raw-text fallback even when raw text is present; add one case for `safetyStateHint="active"` alone triggering firewalled; add one case asserting `consent="refuse"` outranks `safetyStateHint="active"`; add one case asserting `inputsObserved` includes the new key names for audit.

DEC-060 implementation 必须扩充 `tests/memory/memoryUseModeIntegration.test.ts`：新增一个 case，由 `buildAffectiveSignalSnapshot` 构造 synthetic snapshot，调用 `toMemoryUseModeAffectiveInputs(snapshot)`，再以其输出直接组装 `MemoryUseModeResolverContext.signals` 并调用 `resolveMemoryUseMode`，断言 cautious 决策；该 case 必须**不**经由 `MemoryManager` production 路径（adapter→resolver 端到端单元，不接 manager）。

The DEC-060 implementation must extend `tests/memory/memoryUseModeIntegration.test.ts`: add one case that uses `buildAffectiveSignalSnapshot` to construct a synthetic snapshot, calls `toMemoryUseModeAffectiveInputs(snapshot)`, assembles `MemoryUseModeResolverContext.signals` directly from the adapter output, calls `resolveMemoryUseMode`, and asserts the cautious decision; this case must NOT route through the `MemoryManager` production path (adapter→resolver end-to-end unit only, no manager touch).

DEC-060 implementation **不**修改 `tests/orchestrator/memoryUseModeWiring.test.ts`、`tests/orchestrator/memoryTelemetryBoundary.test.ts`、`tests/affect/**`、`tests/memory/memoryFirewallSurfacing.test.ts`、`tests/memory/surfacingGateIntegration.test.ts`、`tests/memory/memoryTelemetry.test.ts`、`tests/memory/memoryTelemetryIntegration.test.ts`；它们必须全部继续 pass（30+ GAP-09/GAP-10/GAP-11 cases + 64 affect cases + 11 boundary cases）。Full suite invariant：DEC-060 commit 前 737 passed / 1 skipped；DEC-060 commit 后只允许在 `tests/memory/memoryUseMode*.test.ts` 内增加 case，其它测试文件零修改、零回归。

The DEC-060 implementation must NOT modify `tests/orchestrator/memoryUseModeWiring.test.ts`, `tests/orchestrator/memoryTelemetryBoundary.test.ts`, `tests/affect/**`, `tests/memory/memoryFirewallSurfacing.test.ts`, `tests/memory/surfacingGateIntegration.test.ts`, `tests/memory/memoryTelemetry.test.ts`, or `tests/memory/memoryTelemetryIntegration.test.ts`; they must all keep passing (30+ GAP-09 / GAP-10 / GAP-11 cases + 64 affect cases + 11 boundary cases). Full-suite invariant: before DEC-060 the suite shows 737 passed / 1 skipped; after DEC-060 only cases inside `tests/memory/memoryUseMode*.test.ts` may be added, with zero modification and zero regression in any other test file.

## §9 Frozen 路径
## §9 Frozen Path

DEC-060 必须新建 frozen exception allowlist：`scripts/gate/frozen-exceptions/DEC-060_LAYER1_TO_MEMORY_USE_MODE_DERIVED_INPUT.txt`。允许的 frozen 文件：`src/memory/memoryTypes.ts`、`src/memory/memoryUseModeResolver.ts`。允许的 test 文件（不在 frozen pattern 内但仍写入 allowlist 以便审计）：`tests/memory/memoryUseModeResolver.test.ts`、`tests/memory/memoryUseModeIntegration.test.ts`。

DEC-060 must create a new frozen-exception allowlist: `scripts/gate/frozen-exceptions/DEC-060_LAYER1_TO_MEMORY_USE_MODE_DERIVED_INPUT.txt`. Allowed frozen files: `src/memory/memoryTypes.ts`, `src/memory/memoryUseModeResolver.ts`. Allowed test files (not in the frozen pattern, but included in the allowlist for audit): `tests/memory/memoryUseModeResolver.test.ts`, `tests/memory/memoryUseModeIntegration.test.ts`.

明确禁止：`src/types.ts`（永久冻结，永不进任何 allowlist）；`src/providers/interfaces.ts`（永久冻结）；`src/contracts/**`；`src/routing/**`；`src/orchestrator/**`；`src/duplex/**`；`src/emotion/**`；`src/safety/**`；`src/memory/memoryManager.ts`（除非另立 DEC-061 明确授权）；`src/memory/memoryTelemetry.ts`（除非另立 DEC 明确授权）；`src/memory/memoryFirewall.ts`；`src/affect/**`（DEC-060 不改 Layer 1）；`Docs/DOC_MANIFEST.json`；Doc 27 / 28 / 35 / 36 / 37 / 38 / 39 / 40 正文；`Docs/Manus_Reports/**`；`package.json`；`CHANGELOG.md`；任何 fixture；`.env`、`artifacts/`、`logs/`、untracked Walla WEM 文件。

Explicitly forbidden: `src/types.ts` (permanently frozen, never enters any allowlist); `src/providers/interfaces.ts` (permanently frozen); `src/contracts/**`; `src/routing/**`; `src/orchestrator/**`; `src/duplex/**`; `src/emotion/**`; `src/safety/**`; `src/memory/memoryManager.ts` (unless separately authorized by DEC-061); `src/memory/memoryTelemetry.ts` (unless separately authorized by a separate DEC); `src/memory/memoryFirewall.ts`; `src/affect/**` (DEC-060 does not modify Layer 1); `Docs/DOC_MANIFEST.json`; Doc 27 / 28 / 35 / 36 / 37 / 38 / 39 / 40 bodies; `Docs/Manus_Reports/**`; `package.json`; `CHANGELOG.md`; any fixture; `.env`, `artifacts/`, `logs/`, the untracked Walla WEM file.

## §10 数据治理
## §10 Data Governance

DEC-060 不引入任何新数据：派生字段 `currentTextFragility` / `fragileTextAnchorsHit` / `safetyStateHint` 已在 DEC-059 的 Layer 1 v1 schema 内、属于 D0 / D1 / D2 派生数据，从未触及 D3 / D4 / D5 / D6；resolver 现有 raw `currentUserText` 仍保留，但其数据来源、寿命、redaction 责任完全沿用今天的 `MemoryUseModeSignalSnapshot` 处理路径，不被 DEC-060 改变。

DEC-060 introduces no new data: the derived fields `currentTextFragility` / `fragileTextAnchorsHit` / `safetyStateHint` already sit inside the DEC-059 Layer 1 v1 schema as D0 / D1 / D2 derived data and never touch D3 / D4 / D5 / D6; the existing raw `currentUserText` consumed by the resolver remains in place, but its source, lifetime, and redaction responsibilities continue to follow today's `MemoryUseModeSignalSnapshot` handling path, unchanged by DEC-060.

DEC-060 不启用 real-user telemetry、不启动 multimodal capture、不构建 training dataset、不接入 vendor、不调用 LLM / TTS / ASR、不发起任何网络请求、不写盘外资源、不让 Layer 1 snapshot 外泄到 `ServerMessage` / WebSocket / Unity-facing contract。Doc 39 §15 的 14 项 readiness gate 保持全闭；本 memo 不关闭任何 gate。

DEC-060 enables no real-user telemetry, starts no multimodal capture, builds no training dataset, integrates no vendor, calls no LLM / TTS / ASR, performs no network request, writes no disk resource, and does not leak any Layer 1 snapshot into `ServerMessage` / WebSocket / the Unity-facing contract. The 14 readiness gates in Doc 39 §15 stay fully closed; this memo closes none of them.

## §11 待 owner 决策
## §11 Open Questions

1. `memoryTypes.ts` 是否应直接 `import` `src/affect/` 字面量 union，还是复制 compatible local literals？本 memo 推荐复制 + 测试断言双侧字面量相等；如 owner 偏好直接 import，则 DEC-060 allowlist 不需扩张但 Layer 3 会获得对 Layer 1 的编译期依赖。
   Should `memoryTypes.ts` directly `import` literal unions from `src/affect/`, or duplicate compatible local literals? This memo recommends duplication + a test asserting literal equality on both sides; if the owner prefers direct import, the DEC-060 allowlist does not need to expand but Layer 3 acquires a compile-time dependency on Layer 1.

2. DEC-060 测试范围是否仅限 resolver unit + adapter→resolver direct integration，还是同时新增 `MemoryManager` 集成 case？本 memo 推荐"仅前两类"；后者会迫使 manager 进入 allowlist，scope 膨胀，建议留给 DEC-061。
   Should DEC-060 limit testing to resolver unit + adapter→resolver direct integration, or also add `MemoryManager` integration cases? This memo recommends "only the first two"; the latter would force the manager into the allowlist, balloon scope, and is better left to DEC-061.

3. `currentTextFragility="soft"` 是否计入 cautious 证据？本 memo 默认按 owner DEC-059 指示纳入"与 sensitive / affective / relational record 共现时计入 cautious-side 证据"。如 owner 决定 `"soft"` 不进入 cautious 路径而仅作为审计字段，则 §5 与回归矩阵需要相应调整。
   Should `currentTextFragility="soft"` count as cautious evidence? This memo defaults, per the owner DEC-059 instruction, to "yes when paired with a sensitive / affective / relational record". If the owner decides `"soft"` does not enter the cautious path and only serves as an audit field, §5 and the regression matrix need corresponding revisions.

4. `fragileTextAnchorsHit` 为空数组但 `currentTextFragility="fragile"` 是否允许？本 memo 推荐允许（前者只是 audit evidence，并非决策必要条件）；如 owner 决定必须配套，则 builder 与 resolver 都需新增非空断言，并补对应 reject case。
   Is an empty `fragileTextAnchorsHit` allowed when `currentTextFragility="fragile"`? This memo recommends allowing it (the array is audit evidence, not a decision precondition); if the owner decides the two must be coupled, both the builder and the resolver need a non-empty assertion plus a corresponding reject case.

5. `safetyStateHint="active"` 应同时映射为 resolver 内部的 `riskLevel="elevated_safety"` 与 `riskMode="safety"` 两者，还是只其中之一？本 memo 推荐 OR-merge：派生侧只要 `safetyStateHint="active"`，等价于"任一 safety axis 触发"；现有 `riskLevel` / `riskMode` 字段被显式赋值时优先。
   Should `safetyStateHint="active"` map internally to both `riskLevel="elevated_safety"` and `riskMode="safety"`, or only one of them? This memo recommends OR-merging: as long as `safetyStateHint="active"` on the derived side, it is equivalent to "either safety axis triggered"; explicitly assigned existing `riskLevel` / `riskMode` fields take precedence when set.

6. Production `MemoryManager` wiring 是否等 DEC-061？本 memo 推荐等。Layer 1 → Layer 3 端到端在 production 数据流中的 wiring 涉及 `MemoryManager.buildSurfacingContext` 与 `DuplexOrchestrator.runtimeContext` 的修改，超出 DEC-060 scope，应由独立 DEC-061 + 新设计 memo（Doc 42 候选）单独立案。
   Should production `MemoryManager` wiring wait for DEC-061? This memo recommends yes. End-to-end Layer 1 → Layer 3 wiring in the production data flow involves changes to `MemoryManager.buildSurfacingContext` and `DuplexOrchestrator.runtimeContext` that exceed DEC-060 scope and should be authorized by a separate DEC-061 plus a new design memo (Doc 42 candidate).

7. Doc 40 应在 DEC-060 之前还是之后登记进 `Docs/DOC_MANIFEST.json`？本 memo 推荐"之前"——单独一次 governance commit（与 DEC-058 风格一致），以确保 Doc 41 引用的 Doc 40 已是 manifest 公民。
   Should Doc 40 be registered in `Docs/DOC_MANIFEST.json` before or after DEC-060? This memo recommends "before" — a separate governance commit (matching the DEC-058 style) ensures Doc 40 is a manifest citizen by the time Doc 41 references it.

## §12 非目标
## §12 Non-goals

- 不实施代码；本 memo 不创建任何 `src/**` / `tests/**` / `scripts/**` 改动。
  No implementation; this memo creates no `src/**` / `tests/**` / `scripts/**` change.
- 不接 production `MemoryManager` 数据流；adapter→resolver 仅以 direct-call integration test 形式存在。
  No production `MemoryManager` data-flow wiring; adapter→resolver exists only as a direct-call integration test.
- 不接收真实用户数据；任何 raw user content 处理责任继续由 caller / 既有 `currentUserText` 路径承担。
  No real-user data ingestion; any raw user-content handling remains the caller's / existing `currentUserText` path's responsibility.
- 不删除既有 raw `currentUserText` 路径；不删除 `currentAffectLabel` / `currentAffectIntensity` / `recentAffectWindow` / `consent` 字段；不删除 v1 锚词清单。
  No removal of the existing raw `currentUserText` path; no removal of `currentAffectLabel` / `currentAffectIntensity` / `recentAffectWindow` / `consent` fields; no removal of the v1 anchor list.
- 不构建 classifier；不启用 telemetry 新通道；不开放外部 envelope 暴露；不进行 official measurement；不主张 legal compliance。
  No classifier; no new telemetry channel enablement; no external envelope exposure; no official measurement; no legal-compliance claim.

## §13 变更记录
## §13 Change Log

- v0.1 — 初稿，DEC-060 前置设计 memo。
  v0.1 — initial draft, pre-implementation design memo for DEC-060.
