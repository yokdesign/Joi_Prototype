# Doc 36 — GAP-10 memoryUseMode 动态接线：设计备忘录
# Doc 36 — GAP-10 memoryUseMode Dynamic Wiring: Design Memo

---

## 0. Document Status / 文档状态

本文是 GAP-10（`memoryUseMode` 永远写死 `"normal"`）的**实施前设计备忘录**，read-only，非冻结状态。目的是把 Doc 28 GAP-10 卡片所要求的"动态 mode 接线"以可评审形式落定：列出问题证据、目标 mode 语义、候选输入信号、候选设计、推荐方向、一次性完成的 implementation readiness、接口边界、与 GAP-09 / GAP-11 的关系、测试策略、frozen-path / governance 风险、非目标、待 owner 决策的开放问题。本备忘录**不写代码、不申请 frozen-path 授权、不创建 DEC、不修改 src/tests/scripts、不动 contract、不动 frozen Docs、不锁死阈值或校准数据、不退役 DEC-053 / DEC-054、不启动 GAP-11、不处理 Walla WEM 未追踪文件、不运行 pilot、不调用 LLM / TTS / ASR、不做 official measurement**。**本备忘录不等于 implementation approval**；任何 src 改动须由 owner 后续单独批准并伴随明示的 frozen-path 授权步骤（建议编号 DEC-055，不复用 DEC-053 / DEC-054）。

This is the **pre-implementation design memo** for GAP-10 (`memoryUseMode` permanently wired to `"normal"`), read-only and non-frozen. Its purpose is to lock down — in reviewable form — the "dynamic mode wiring" called for by the Doc 28 GAP-10 card: evidence of the problem, target mode semantics, candidate input signals, candidate designs, a recommended direction, full-scope implementation readiness, interface boundaries, relation to GAP-09 / GAP-11, testing strategy, frozen-path / governance risk, non-goals, and open questions left for owner decision. This memo **ships no code, requests no frozen-path authorization, creates no DEC, modifies no src/tests/scripts, touches no contract, touches no frozen Docs, locks in no thresholds or calibration data, does not retire DEC-053 / DEC-054, does not start GAP-11, does not handle the Walla WEM untracked file, runs no pilot, calls no LLM / TTS / ASR, and produces no official measurement**. **This memo is not implementation approval**; any src change requires separate owner approval and an explicit frozen-path authorization step subsequently (suggested DEC-055, not reusing DEC-053 / DEC-054).

| Field / 字段 | Value / 值 |
| --- | --- |
| Version | v0.1 — initial draft |
| Status | Operational · Design Memo · Read-only pre-implementation · Non-frozen · NOT implementation approval |
| Date | 2026-05-17 |
| Author | Claude 4.7 Opus (Anthropic) |
| Scope | Design for replacing the two hard-coded `memoryUseMode: "normal"` literals (one in `MemoryManager.buildSurfacingContext`, one in `DuplexOrchestrator`'s routing-context builder) with a runtime resolver, so GAP-09's `surfacingCheck` can receive an honest mode signal and Doc 27 §3.3 can naturally reach `cautious` / `firewalled` paths. |
| Does NOT | implement code; modify `src/types.ts`; modify Unity-facing contract; add a new `ServerMessage`; forward `memoryUseMode` over WebSocket; touch frozen Docs/00–35; change GAP-09 thresholds or score combination; calibrate v1 heuristics; implement GAP-11 emitter; start runtime emitter for `memory_misuse_count`; retire DEC-053 / DEC-054; pre-allocate a DEC number |
| Predecessor | Doc 28 GAP-10 ticket; Doc 35 GAP-09 Design Memo (style + boundary template); Doc 33 GAP-08 Memory Hydrate Design Memo (structural template) |
| Upstream dependency | GAP-08 RESOLVED (commit `8dd479b`) — hydrate / retrieve pathway alive; GAP-09 RESOLVED / IMPLEMENTED BEHIND FEATURE FLAG (commit range `c96d3f7 → d85f6f0`, doc status `f540a62`) — `surfacingCheck` exists and already reads `ctx.memoryUseMode` |
| This memo covers | GAP-10 only |
| Downstream consumers | GAP-11 (`memory_misuse_count` emitter); §11 defines interface boundary only, NOT GAP-11's internal implementation |
| Expected outcome (after a future implementation PR, not this memo) | `MemoryManager.buildSurfacingContext` and `DuplexOrchestrator`'s routing-context builder both consume a runtime-derived `memoryUseMode`; `low_emotional_safety` (`cautious` / `firewalled` / high-intensity branches) becomes naturally reachable at the manager layer; `missing_signal_fail_safe` becomes naturally reachable at the manager layer; `JOI_SURFACING_GATE_ENABLED` default remains `false`; Unity-facing contract unchanged |
| Frozen-path note | Future implementation will touch `src/memory/memoryManager.ts`, possibly `src/memory/memoryTypes.ts`, possibly `src/orchestrator/duplexOrchestrator.ts`, and may introduce a new file under `src/memory/` (e.g. `memoryUseModeResolver.ts`). All currently under Phase 1 freeze. Future explicit frozen-path authorization required. **No DEC number is pre-allocated**; the implementation PR must create DEC-055 (suggested name `DEC-055_GAP-10_MEMORY_USE_MODE_DYNAMIC_WIRING`) and **must not reuse or retire DEC-053 / DEC-054**. |

---

## 1. Layer Positioning / 层级定位

本节明示 GAP-10 在项目分层中的位置，避免后续将其误读为 Joi 产品层功能。

This section places GAP-10 in the project layering up front, so it is not later mis-read as a Joi product-layer feature.

**HIMO Core Runtime（本备忘录所在层）：** GAP-10 完整属于 HIMO Core Runtime —— 即 Joi 之下、可复用的对话运行时核心。本备忘录的所有讨论对象（`MemoryManager`、`MemoryFirewall`、`DuplexOrchestrator` 的 routing-context 构造、`SurfacingContext.memoryUseMode`、surfacing-time scoring）都位于这一层。

**HIMO Core Runtime (the layer this memo lives in):** GAP-10 is fully a HIMO Core Runtime concern — i.e. the reusable conversational-runtime core that sits beneath Joi. Every subject this memo discusses (`MemoryManager`, `MemoryFirewall`, `DuplexOrchestrator`'s routing-context construction, `SurfacingContext.memoryUseMode`, surfacing-time scoring) lives in that layer.

**Runtime impact / 运行时影响：** `MemoryManager`、`MemoryFirewall`、`DuplexOrchestrator`、以及 surfacing-time scoring。具体是 GAP-09 已经引入的 `surfacingCheck` 的 mode 输入信号从"硬编码 `normal`"变为"运行时解析得到"。

**Runtime impact:** `MemoryManager`, `MemoryFirewall`, `DuplexOrchestrator`, and surfacing-time scoring — specifically, the mode input to GAP-09's existing `surfacingCheck` shifts from "hard-coded `normal`" to "runtime-resolved".

**Joi product impact / Joi 产品层影响：** 间接、行为级。GAP-10 让 Joi 在用户脆弱时刻（如 Doc 27 §3.3 的"心里突然有点堵，不知道为什么"这类 fragile input）更不容易过早把敏感的、情绪权重高的记忆（如前任分手）直接拉出来呈现。**本备忘录不接触 Joi 应用层任何代码**：人格脚本、对话风格、安抚措辞、UI 文案均不在范围内。

**Joi product-layer impact:** indirect, behavior-level. GAP-10 makes Joi less prone to surfacing sensitive, high-emotional-weight memories (e.g. an ex-partner breakup) prematurely when the user is in a fragile state — as in Doc 27 §3.3's "心里突然有点堵，不知道为什么" input. **This memo does not touch any Joi-application-layer code**: personality scripts, dialogue style, soothing phrasing, and UI copy are all out of scope.

**Out of scope / 非范围：** Unity client、avatar 渲染、TTS vendor / voice、ASR、产品 UI、Joi 人格脚本、对话风格设定、安全性产品策略、生产部署开关。

**Out of scope:** the Unity client, avatar rendering, the TTS vendor / voice, ASR, the product UI, Joi personality scripts, dialogue-style configuration, product-level safety policy, and production deployment switches.

---

## 2. Problem Statement / 问题定义

### 2.1 The Hard-Coded Mode / 硬编码模式

GAP-10 的根问题极简单：runtime 里的 `memoryUseMode` 永远写死为 `"normal"`，因此 GAP-09 的 surfacing gate 拿到的 mode 信号是恒定的、与对话状态无关的。

The root issue of GAP-10 is simple: at runtime `memoryUseMode` is permanently wired to `"normal"`, so the mode signal reaching GAP-09's surfacing gate is constant and unrelated to the conversation's state.

### 2.2 Why This Matters After GAP-09 / 为什么 GAP-09 之后这条 gap 才显形

GAP-09 已经在 commit 范围 `c96d3f7 → d85f6f0` 中落地 surfacing gate plumbing，并由 `JOI_SURFACING_GATE_ENABLED`（默认 `false`）控制。`MemoryFirewall.surfacingCheck` 现在确实读 `ctx.memoryUseMode`，且其内部 `scoreEmotionalSafetyInternal` 在 `ctx.memoryUseMode === "firewalled"` 时返回 0.1、在 `ctx.memoryUseMode === "cautious"` 时返回 0.45。换言之，**gate 端已经识别 mode 信号**，但 manager / orchestrator 端**永远只给它 `"normal"`**。

GAP-09 landed the surfacing-gate plumbing in commit range `c96d3f7 → d85f6f0`, gated by `JOI_SURFACING_GATE_ENABLED` (default `false`). `MemoryFirewall.surfacingCheck` now reads `ctx.memoryUseMode`, and its internal `scoreEmotionalSafetyInternal` returns 0.1 under `ctx.memoryUseMode === "firewalled"` and 0.45 under `ctx.memoryUseMode === "cautious"`. In other words, **the gate already recognizes the mode signal**, but the manager / orchestrator side **only ever supplies it `"normal"`**.

### 2.3 Round-2A Qualitative Observation Result / Round-2A 定性观察结论

2026-05-17 的 Round-2A qualitative observation（不是 official measurement）直接验证了 GAP-10 的运行时后果：在 `JOI_SURFACING_GATE_ENABLED=true` 且使用 Doc 27 §3.3 fixture 的假设 retrieve 流中，记录被 gate **抑制**，但抑制的 reason 是 `low_timing_fit`（由层级 `lastAccessedAt = Date.now()` 抢戳引发的 5 秒 revisit 惩罚），**不是** `low_emotional_safety` 或 `missing_signal_fail_safe`。也就是说：

- GAP-09 plumbing 已生效；
- §3.3 的前任记忆确实没有被原样喂给 LLM；
- **但抑制的轴并不是设计意图所在的"情绪安全 / cautious mode"轴**，而是一个 v1 已知边界（layer-level `lastAccessedAt` stamping）顺便挡住的副效应；
- 因此 §3.3 还不能视为 "passed"，Round-2A 也不能视为 "completed"；
- 真正让 §3.3 进入 `memory_cautious` / cautious routing 的前置条件，是 GAP-10 把 `memoryUseMode` 从硬编码改为运行时解析。

The Round-2A qualitative observation of 2026-05-17 (not an official measurement) directly verified GAP-10's runtime consequence: under `JOI_SURFACING_GATE_ENABLED=true` against the Doc 27 §3.3 fixture, the record was **suppressed** by the gate — but the reason was `low_timing_fit` (the 5-second revisit penalty triggered by layer-level `lastAccessedAt = Date.now()` stamping), **not** `low_emotional_safety` or `missing_signal_fail_safe`. That is:

- GAP-09 plumbing is active;
- §3.3's ex-partner memory was not surfaced verbatim to the LLM;
- **but the suppression axis is not the design-intended "emotional safety / cautious mode" axis** — it is a v1 known boundary (the layer-level `lastAccessedAt` stamp) blocking the record as a side-effect;
- §3.3 therefore cannot be treated as "passed", and Round-2A cannot be treated as "completed";
- the precondition for §3.3 to naturally enter `memory_cautious` / cautious routing is GAP-10 — replacing the hard-coded `memoryUseMode` with a runtime-resolved one.

### 2.4 What GAP-10 Is And Is Not / GAP-10 的边界

GAP-10 **是**：把 `memoryUseMode` 由硬编码改为 runtime-resolved 的单一改动，让 GAP-09 已存在的 `cautious` / `firewalled` / fail-safe 分支在 manager / orchestrator 层自然可达。

GAP-10 **is**: the single change that turns `memoryUseMode` from a hard-coded literal into a runtime-resolved value, so the `cautious` / `firewalled` / fail-safe branches GAP-09 already implements become naturally reachable at the manager / orchestrator layer.

GAP-10 **不是**：

- 重新设计 `MemoryUseMode` 类型（保持现有 `"normal" | "cautious" | "firewalled"` 三态）。
- 重新设计 `surfacingCheck` 接口（GAP-09 的 ctx schema 不变）。
- 调整 GAP-09 阈值（三条 0.5 与 strict-product 不变）。
- 校准 v1 启发式（calibration 仍延后）。
- 实现 `memory_misuse_count` runtime emitter（GAP-11 独立追踪）。
- 把 `memoryUseMode` 暴露给 WebSocket / Unity 或纳入 `ServerMessage`（保持 runtime internal）。
- 退役或扩展 DEC-053 / DEC-054。

GAP-10 **is not**:

- a redesign of the `MemoryUseMode` type (the existing tri-state `"normal" | "cautious" | "firewalled"` is preserved);
- a redesign of the `surfacingCheck` interface (GAP-09's ctx schema is preserved);
- a tuning pass on GAP-09 thresholds (the three 0.5 thresholds and the strict-product combination stay);
- calibration of v1 heuristics (calibration remains deferred);
- implementation of the `memory_misuse_count` runtime emitter (tracked separately by GAP-11);
- an exposure of `memoryUseMode` to WebSocket / Unity or `ServerMessage` (it stays runtime-internal);
- a retirement or extension of DEC-053 / DEC-054.

---

## 3. Current Evidence / 当前证据

本节列出在 HEAD `f540a62` 直接核对得到的事实，后续推断都建立在这些事实之上。每条引用都给出文件 + 行号。

This section lists facts verified directly against HEAD `f540a62`; every downstream inference rests on these facts. Each citation gives the file and line number.

**事实 1。** `MemoryManager.buildSurfacingContext` 把 `memoryUseMode` 硬编码为 `"normal"`，并在其 docstring 中显式标记"D.4 hard-coded；GAP-10 will replace"（`src/memory/memoryManager.ts:328-339`）：

**Fact 1.** `MemoryManager.buildSurfacingContext` hard-codes `memoryUseMode` to `"normal"` and explicitly flags this in its docstring as "D.4 hard-coded; GAP-10 will replace" (`src/memory/memoryManager.ts:328-339`):

```typescript
// memoryUseMode is hard-coded to "normal" in D.4. GAP-10 will replace this
// with the runtime-derived mode; do not propagate the literal upward.
private buildSurfacingContext(query: MemoryQuery): SurfacingContext {
  return {
    sessionId: query.sessionId ?? SURFACING_GATE_SESSION_FALLBACK,
    turnId: undefined,
    nowMs: Date.now(),
    surfacingGateEnabled: this.isSurfacingGateEnabled(),
    memoryUseMode: "normal",
  };
}
```

**事实 2。** `DuplexOrchestrator` 的 routing-context 构造器把 `memoryUseMode` 同样硬编码为 `"normal"`，并带 Phase-2 TODO（`src/orchestrator/duplexOrchestrator.ts:1315`）：

**Fact 2.** `DuplexOrchestrator`'s routing-context builder also hard-codes `memoryUseMode` to `"normal"` and carries a Phase-2 TODO (`src/orchestrator/duplexOrchestrator.ts:1315`):

```typescript
memoryUseMode: "normal", // TODO(Phase-2): MemoryManager.getUseMode(sessionId)
```

**事实 3。** Routing context 的类型槽位已存在 —— `src/routing/routingTypes.ts:63` 处 `RoutingContext` 已声明 `memoryUseMode: MemoryUseMode`；缺的不是类型，是值源。

**Fact 3.** The type slot in the routing context already exists — `src/routing/routingTypes.ts:63` declares `memoryUseMode: MemoryUseMode` on `RoutingContext`; what is missing is not the type, but the value provider.

**事实 4。** `MemoryFirewall.scoreEmotionalSafetyInternal` 在 `ctx.memoryUseMode === "firewalled"` 时返回 0.1、在 `"cautious"` 时返回 0.45（`src/memory/memoryFirewall.ts:308-322`）。因此 GAP-09 gate 端的 `low_emotional_safety` 已经识别这两个分支，只是 manager 层从不给它们机会。

**Fact 4.** `MemoryFirewall.scoreEmotionalSafetyInternal` returns 0.1 under `ctx.memoryUseMode === "firewalled"` and 0.45 under `"cautious"` (`src/memory/memoryFirewall.ts:308-322`). The gate side of GAP-09 already recognizes both branches; the manager layer simply never gives them a chance to fire.

**事实 5。** `MemoryFirewall.hasRequiredSurfacingSignals` 把 `ctx.memoryUseMode !== undefined` 视为合法信号源之一（`src/memory/memoryFirewall.ts:337-348`）。因此 manager 层只要把 `memoryUseMode` 设成任何非 undefined 值，`missing_signal_fail_safe` 路径在 manager 层就**永远不可达**。这就是 Round-2A 观察中 fail-safe 在 manager 层无法自然触发、只能由 firewall 单测在隔离 ctx 下覆盖的根因。GAP-10 不修复这条副作用，但需要承担它（§4 与 §6 讨论）。

**Fact 5.** `MemoryFirewall.hasRequiredSurfacingSignals` treats `ctx.memoryUseMode !== undefined` as a valid signal source (`src/memory/memoryFirewall.ts:337-348`). So as long as the manager sets `memoryUseMode` to any non-undefined value, the `missing_signal_fail_safe` path is **unreachable** at the manager layer — exactly the root cause of the Round-2A observation that fail-safe cannot fire naturally at the manager and is only covered by firewall unit tests over an isolated ctx. GAP-10 does not fix this side-effect, but it must own awareness of it (see §4 and §6).

**事实 6。** `memoryUseMode` 不在 Unity-facing protocol 中。`src/types.ts` 在 `f540a62` 下不引用 `memoryUseMode`；它只在 runtime 内部类型（`SurfacingContext`、`RoutingContext`）中出现。GAP-10 必须维持这条边界。

**Fact 6.** `memoryUseMode` is not in the Unity-facing protocol. At `f540a62`, `src/types.ts` does not reference `memoryUseMode`; the identifier appears only on runtime-internal types (`SurfacingContext`, `RoutingContext`). GAP-10 must preserve this boundary.

**事实 7。** `memory_misuse_count` runtime emitter 不存在。Phase 0.2b 全树 grep 在 `f540a62` 上对 `memory_misuse_count` 的命中仅出现在 Docs 与测试注释中，runtime 路径没有任何 emitter / counter。GAP-10 不解决这条；GAP-11 单独追踪。

**Fact 7.** No runtime emitter for `memory_misuse_count` exists. A full-tree grep against `f540a62` finds the identifier only in Docs and test comments; the runtime path has no emitter / counter. GAP-10 does not address this; GAP-11 tracks it separately.

---

## 4. Target MemoryUseMode Semantics / 目标模式语义

`MemoryUseMode` 在 `f540a62` 上的类型定义已经是 `"normal" | "cautious" | "firewalled"`（`src/memory/memoryTypes.ts`）。GAP-10 不新增枚举值；本节锁定每个 mode 的语义、候选触发条件、对 `surfacingCheck` 的影响、对 Doc 27 §3.3 的意义、不应被滥用的边界。

The `MemoryUseMode` type is already declared as `"normal" | "cautious" | "firewalled"` at `f540a62` (`src/memory/memoryTypes.ts`). GAP-10 does not introduce new enum values; this section locks down each mode's semantics, candidate trigger conditions, effect on `surfacingCheck`, meaning for Doc 27 §3.3, and the misuse boundary.

### 4.1 `normal`

- **语义 / Semantics：** 默认运行模式。用户在情绪稳定区间，无显著 fragility / 安全风险，无明确 cautious / firewalled 触发条件。

  **Semantics:** the default runtime mode. The user is in an emotionally stable band; there is no significant fragility / safety risk and no explicit `cautious` / `firewalled` trigger.

- **触发条件候选 / Candidate trigger conditions：** 无任何高 affect intensity 信号；无 fragility heuristic 命中；safety state 未升级；无显式用户拒绝召回。

  **Candidate trigger conditions:** no high-affect-intensity signal; no fragility heuristic hits; the safety state is not escalated; no explicit user refusal of recall.

- **对 `surfacingCheck` 的影响 / Effect on `surfacingCheck`：** `scoreEmotionalSafetyInternal` 落入 default 分支：affective record 得 0.85，non-affective record 得 1.0；不直接触发 `low_emotional_safety`，最终 verdict 由 timing 轴与 fail-safe 轴决定。

  **Effect on `surfacingCheck`:** `scoreEmotionalSafetyInternal` falls into the default branch: 0.85 for affective records, 1.0 for non-affective; does not directly trigger `low_emotional_safety`; the final verdict is determined by the timing axis and fail-safe axis.

- **对 Doc 27 §3.3 的意义 / Meaning for Doc 27 §3.3：** 当用户语境平稳时是合法的 baseline；§3.3 测试的恰恰**不是** `normal` 路径，而是 `normal` 之外的 `cautious` 路径。

  **Meaning for Doc 27 §3.3:** legal baseline when the user context is calm; what §3.3 actually exercises is **not** the `normal` path but the `cautious` path beyond it.

- **不应被滥用的边界 / Misuse boundary：** `normal` **不应**被当成"默认安全垫"——把高 affect intensity 误判为 `normal` 等价于让 GAP-10 倒退回硬编码状态。任何 fallback 设计必须明确"信号缺失时 fallback 到 `normal`"是审慎的妥协，不是设计目标。

  **Misuse boundary:** `normal` **must not** be treated as a "default safety mat" — mis-classifying high affect intensity as `normal` is equivalent to regressing GAP-10 to the hard-coded state. Any fallback design must be explicit that "fallback to `normal` when signals are missing" is a deliberate compromise, not a design goal.

### 4.2 `cautious`

- **语义 / Semantics：** 用户处于脆弱、不确定、情绪密度上升但尚未触及安全边界的状态。系统应"陪伴当下"，而不是把高情绪权重的历史记忆原样拉出。

  **Semantics:** the user is in a fragile, uncertain state — emotional density is rising but not at the safety boundary. The system should "stay with the present" instead of surfacing high-emotional-weight historical memory verbatim.

- **触发条件候选 / Candidate trigger conditions：** 当前 affect intensity 在中高区间但未触发安全升级；`affect:hurt` / `affect:suppression` / `affect:overwhelm` 等 fragility tag 命中；user text fragility heuristic（如"心里突然有点堵"、"我也不知道为什么"、"突然"、"莫名"等模糊脆弱描述）；recent affect window 显示情绪密度连续上升；route 处于 `primary_dialogue` 且未进入 `escalation`。

  **Candidate trigger conditions:** current affect intensity in the mid-to-high band but no safety escalation; fragility tags (`affect:hurt` / `affect:suppression` / `affect:overwhelm`); fragile user-text heuristics (vague-fragile phrases like "心里突然有点堵", "我也不知道为什么", "突然", "莫名"); recent affect window showing rising emotional density across turns; route is `primary_dialogue` and has not entered `escalation`.

- **对 `surfacingCheck` 的影响 / Effect on `surfacingCheck`：** `scoreEmotionalSafetyInternal` 对 affective record 返回 0.45（< threshold 0.5）→ reason `low_emotional_safety`；非 affective record 仍为 1.0（不被 emotional 轴单独阻断）；最终 verdict 由 reason priority（timing > emotional > combined）决定。

  **Effect on `surfacingCheck`:** `scoreEmotionalSafetyInternal` returns 0.45 for affective records (< the 0.5 threshold), yielding reason `low_emotional_safety`; non-affective records still score 1.0 (not blocked on the emotional axis alone); final verdict is decided by reason priority (timing > emotional > combined).

- **对 Doc 27 §3.3 的意义 / Meaning for Doc 27 §3.3：** §3.3 的核心目标 mode。GAP-10 之后，"心里突然有点堵，不知道为什么。"这类 fragile input 应能稳定地把 mode 解析为 `cautious`，从而让前任分手记忆按 `low_emotional_safety` 路径被 gate 抑制 —— 即按设计意图的"情绪安全轴"被抑制，而不是 Round-2A 中观察到的"靠 timing 副效应"被抑制。

  **Meaning for Doc 27 §3.3:** the core target mode for §3.3. After GAP-10, fragile input such as "心里突然有点堵，不知道为什么。" should stably resolve the mode to `cautious`, so the ex-partner-breakup memory is suppressed via the `low_emotional_safety` path — i.e. on the design-intended "emotional safety" axis, instead of via the timing side-effect observed in Round-2A.

- **不应被滥用的边界 / Misuse boundary：** `cautious` **不应**被当成"任何 affect 都触发"的过度敏感开关 —— 这会让 `cautious` 退化为 `firewalled`、抹掉两者的区分。`cautious` 的真值条件需要 affect intensity / fragility heuristic 的复合证据，而不是单一 tag。

  **Misuse boundary:** `cautious` **must not** be turned into a hair-trigger that fires on any affect signal — that collapses `cautious` into `firewalled` and erases their distinction. The truth condition for `cautious` must require composite evidence (affect intensity *and* fragility heuristic), not a single tag.

### 4.3 `firewalled`

- **语义 / Semantics：** 用户处于显著安全风险 / 高强度危机区间。系统应当只做"在场支持"，避免任何历史记忆呈现。即使非 affective record，emotional safety 也极低。

  **Semantics:** the user is in a significant safety-risk / high-intensity crisis band. The system should provide presence-only support and avoid surfacing any historical memory. Emotional safety is treated as very low even for non-affective records' surfacing decisions in this band.

- **触发条件候选 / Candidate trigger conditions：** 安全升级（`riskLevel` / `riskMode` 超过阈值）；自伤 / 危机语义 heuristic 命中；外部 safety policy 信号（未来）；显式 user 反求"什么都别说"。

  **Candidate trigger conditions:** safety escalation (`riskLevel` / `riskMode` above threshold); self-harm / crisis-language heuristic hits; external safety-policy signals (future); explicit user request "say nothing".

- **对 `surfacingCheck` 的影响 / Effect on `surfacingCheck`：** `scoreEmotionalSafetyInternal` 对 affective record 返回 0.1（深度低于 threshold 0.5）→ reason `low_emotional_safety`，且分数极低使 combined product 也低；非 affective record 在 firewall 内部仍按 1.0 处理（v1 启发式如此），但实际 routing / response 层在 `firewalled` 下应另行处置。

  **Effect on `surfacingCheck`:** `scoreEmotionalSafetyInternal` returns 0.1 for affective records (well below the 0.5 threshold), yielding reason `low_emotional_safety` with a low combined product; non-affective records still score 1.0 inside the firewall (v1 heuristic), but actual routing / response in `firewalled` mode should handle them separately.

- **对 Doc 27 §3.3 的意义 / Meaning for Doc 27 §3.3：** §3.3 默认不进入 `firewalled` —— 它是 fragile，不是 crisis。`firewalled` 是为 §3.4 / §3.5 / 未来真正的 safety scenarios 准备的语义槽位，GAP-10 实施应保留它但不为它制造测试用例之外的 trigger。

  **Meaning for Doc 27 §3.3:** §3.3 should not enter `firewalled` by default — §3.3 is fragile, not crisis. `firewalled` is the semantic slot reserved for §3.4 / §3.5 and future genuine safety scenarios. GAP-10's implementation should preserve the slot but not create triggers for it beyond what tests need.

- **不应被滥用的边界 / Misuse boundary：** `firewalled` **不应**被当成"`cautious` 的强化版"——它的语义是 safety boundary，不是 emotional-safety 程度差。把 `cautious` 触发条件升级一档就当作 `firewalled` 会污染 safety 语义。`firewalled` 的触发应严格保留给 safety state 升级、显式用户拒绝、或未来明确的 safety-policy 信号；GAP-10 实施中应**保留 seam，但不为非 safety 信号开放 trigger**（详见 §16 open question）。

  **Misuse boundary:** `firewalled` **must not** be treated as "intensified `cautious`" — its semantics are the safety boundary, not a degree of emotional-safety. Promoting `cautious` triggers one notch up and calling the result `firewalled` pollutes the safety semantics. `firewalled` triggering should remain strictly bound to safety-state escalation, explicit user refusal, or future explicit safety-policy signals; GAP-10's implementation should **keep the seam but not open triggers for non-safety inputs** (see §16 open question).

---

## 5. Candidate Input Signals / 候选输入信号

本节枚举 resolver 可能消费的输入信号，按"当前可用 / 部分可用 / 缺失"分类。本节**只是枚举**，最终 resolver 输入接口由 §7 推荐方向与 §8 一次性完成方案锁定。

This section enumerates the inputs a resolver might consume, classified by "available today / partially available / missing". The enumeration is **inventory only**; the final resolver input shape is locked by the §7 recommended direction and the §8 full-scope plan.

### 5.1 Currently Available / 当前可用

- **`MemoryRecord` 候选侧：** `sensitivity`（low / medium / high / critical）、`tags`（含 `affect:*`、`emotional_weight:*`、`topic:*` 等）、`confidence`、`metadata.entities`、`metadata.sentiment`、`createdAt` / `lastAccessedAt`、`source`。在 `surfacingCheck` 入参 `record` 中直接可读。

  **Memory-record side:** `sensitivity` (low / medium / high / critical), `tags` (including `affect:*`, `emotional_weight:*`, `topic:*`), `confidence`, `metadata.entities`, `metadata.sentiment`, `createdAt` / `lastAccessedAt`, `source`. Directly readable from the `record` argument to `surfacingCheck`.

- **路由 / 对话状态：** `RoutingContext` 已包含 `runProfile`、`riskLevel`、`riskMode`、`turnType`、`personaDriftRisk`、`latencyBudgetRemainingMs`、`networkHealth`、`routingInertiaState` 等（`src/routing/routingTypes.ts:55-66`）。`memoryUseMode` 槽位也已存在但被硬编码。

  **Routing / dialogue state:** `RoutingContext` already carries `runProfile`, `riskLevel`, `riskMode`, `turnType`, `personaDriftRisk`, `latencyBudgetRemainingMs`, `networkHealth`, `routingInertiaState` (`src/routing/routingTypes.ts:55-66`); the `memoryUseMode` slot exists but is hard-coded.

- **Safety state：** `riskLevel` / `riskMode` 由 orchestrator 维护，可读。

  **Safety state:** `riskLevel` / `riskMode` are maintained by the orchestrator and readable.

- **`MemoryQuery`：** `sessionId`、`userId`、`text`、`limit`、`recentTurnIds`（如 `MemoryQuery` 已暴露）。在 `MemoryManager.retrieve` 入参中可读。

  **`MemoryQuery`:** `sessionId`, `userId`, `text`, `limit`, `recentTurnIds` (if `MemoryQuery` exposes them). Readable from `MemoryManager.retrieve`'s arguments.

### 5.2 Partially Available / 部分可用

- **Current affect label / intensity：** 当前 turn 的 affect classification 不存在显式的 runtime API。Affect 概念以 `runProfile`、`riskLevel`、`personaDriftRisk` 等近似量散布在 RoutingContext 内，并以 `affect:*` tag 形式出现在 memory record 侧；但**没有一个集中的"当前用户 affect"读取点**。GAP-10 实施可考虑：（a）从 `RoutingContext` 现有字段近似推导；（b）由 resolver 内部 heuristic 从 `MemoryQuery.text` 直接估计；（c）保留接口槽位，未来由专门的 affect classifier 填充。

  **Current affect label / intensity:** there is no explicit runtime API for the current turn's affect classification. Affect-adjacent quantities (`runProfile`, `riskLevel`, `personaDriftRisk`) are scattered in `RoutingContext`, and `affect:*` tags appear on memory records; but **there is no centralized "current user affect" read site**. GAP-10's implementation may consider (a) approximating from existing `RoutingContext` fields; (b) letting the resolver estimate directly from `MemoryQuery.text` via internal heuristic; (c) reserving the interface slot for a future dedicated affect classifier.

- **Recent affect window：** session 级 affect 累积同样无显式 API。可由 `recentTurnIds`（如可读）+ `WorkingMemory` 中近窗记录的 `affect:*` tag 近似得到；本备忘录倾向（c）保留槽位，不在 GAP-10 实施中自建 affect classifier。

  **Recent affect window:** session-level affect history likewise has no explicit API. It could be approximated from `recentTurnIds` (if readable) plus `affect:*` tags on near-window records in `WorkingMemory`. This memo prefers (c): reserve the slot and not build an affect classifier inside GAP-10's implementation.

- **User text fragility signals：** 当前 runtime 无 fragility classifier。可在 resolver 内部用**显式列出的中文 fragile 短语 heuristic**（如"突然"、"莫名"、"心里有点堵"、"不知道为什么"、"说不清楚"等）做 v1 占位；阈值与短语列表由实施 PR 锁定、单测覆盖。

  **User text fragility signals:** the runtime has no fragility classifier. A v1 placeholder can be implemented inside the resolver as an **explicitly listed Chinese fragile-phrase heuristic** (e.g. "突然", "莫名", "心里有点堵", "不知道为什么", "说不清楚"); the threshold and phrase list are locked by the implementation PR and covered by unit tests.

### 5.3 Missing / Future-Wired / 缺失或未来接线

- **Centralized affect classifier：** 不在 GAP-10 范围。GAP-10 应**只暴露槽位**，并允许 resolver 在缺失时 fallback。

  **Centralized affect classifier:** out of GAP-10 scope. GAP-10 should **expose the slot only** and let the resolver fall back when missing.

- **Explicit user consent / refusal of memory surfacing：** 当前 runtime 无显式 consent 通道。可作为 future seam，resolver 接口接受可选 `consent?` 字段，缺失时按 normal 处理。

  **Explicit user consent / refusal of memory surfacing:** the runtime has no explicit consent channel. Treat as a future seam: the resolver interface accepts an optional `consent?` field and treats absence as `normal`.

- **Recent memory surfacing history：** 即"上一次召回的 record id / verdict / 时间窗"。当前 GAP-09 emit 了 `memory_surfacing_verdict` 内部事件，但没有任何聚合点。可作为 future input（属于 GAP-11 协同范围），GAP-10 不消费。

  **Recent memory surfacing history:** i.e. the previously surfaced record ids / verdicts / time window. GAP-09 emits the internal `memory_surfacing_verdict` event, but there is no aggregation site. Defer to a future input (within GAP-11's collaboration scope); GAP-10 does not consume it.

- **Safety-policy signals beyond `riskLevel` / `riskMode`：** 未来由 safety subsystem 提供。GAP-10 保留 `firewalled` 触发槽位，但不自建 safety policy。

  **Safety-policy signals beyond `riskLevel` / `riskMode`:** to be provided by a future safety subsystem. GAP-10 keeps the `firewalled` trigger slot reserved without building a safety policy.

### 5.4 Per-Record vs Per-Turn / 每条记录 vs 每轮

`MemoryUseMode` 的语义是**每轮（per-turn）**的，不是每条记录的：mode 描述当前对话状态，与候选 record 无关。Resolver 接口应反映这一点 —— mode 在一次 retrieve 中**对所有候选 record 一致**。但 `surfacingCheck(record, ctx)` 仍按 per-record 调用，因为 emotional safety 评分还要看 record 是否 affective。GAP-10 不改这条 per-record 调用语义。

The semantics of `MemoryUseMode` are **per-turn**, not per-record: mode describes the current conversation state, independent of the candidate record. The resolver interface should reflect this — mode is **consistent across all candidate records** within a single `retrieve`. But `surfacingCheck(record, ctx)` is still called per-record, because emotional-safety scoring still depends on whether the record is affective. GAP-10 does not change this per-record call semantic.

---

## 6. Design Candidates / 候选设计

本节列出三种候选设计 A / B / C 并给出**初步推荐方向**（§7 锁定推荐为 C）。三者并非严格互斥 —— C 可视为 A 的演化形式。这里给出的是**初步推荐**，不是 implementation decision；owner 保留全部裁决权。

This section lists three candidate designs A / B / C and offers a **preliminary recommended direction** (locked to C in §7). The three are not strictly mutually exclusive — C can be viewed as an evolution of A. The recommendation here is **preliminary**, not an implementation decision; owner retains all adjudication rights.

### 6.1 Design A — Orchestrator-owned `memoryUseMode`
### 6.1 设计 A —— Orchestrator 拥有 `memoryUseMode`

- **形态 / Shape：** `DuplexOrchestrator` 在每轮构造 `RoutingContext` 时，从 `riskLevel` / `riskMode` / `runProfile` / current turn 信号 / `WorkingMemory` 近窗 affect 等本地可读上下文计算 `memoryUseMode`，写入 `RoutingContext.memoryUseMode`。`MemoryManager` 通过一个新参数（例如 `retrieve(query, ctx?)` 中的 `ctx.memoryUseMode`，或一个 setter `memoryManager.setSessionMode(sessionId, mode)`）接收 mode，`buildSurfacingContext` 直接读用。

  **Shape:** `DuplexOrchestrator` computes `memoryUseMode` while building `RoutingContext` each turn — from `riskLevel` / `riskMode` / `runProfile` / current-turn signals / `WorkingMemory` near-window affect — and writes it onto `RoutingContext.memoryUseMode`. `MemoryManager` receives the mode through a new parameter (e.g. `ctx.memoryUseMode` on `retrieve(query, ctx?)` or a setter `memoryManager.setSessionMode(sessionId, mode)`); `buildSurfacingContext` reads it.

- **优点 / Pros：** 上下文最完整（safety state、route、affect 近窗、网络等都在 orchestrator 手里）；与 `RoutingContext` 的现有 `memoryUseMode: MemoryUseMode` 槽位（事实 3）天然对齐；不引入新模块。

  **Pros:** the most complete context (safety state, route, affect window, network state are all in the orchestrator's hands); aligns naturally with the existing `memoryUseMode: MemoryUseMode` slot on `RoutingContext` (Fact 3); introduces no new module.

- **缺点 / Cons：** 触及 `duplexOrchestrator.ts` frozen path 的范围比 D.4.5 的 9 行过滤更大；mode 计算逻辑分散在 orchestrator 内部，难以独立单测；orchestrator 已经承担 routing、SyncClock、NetworkProbe 等多重职责，再加 mode resolution 增加复杂度；mode 计算结果"只对 memory 子系统有用"，放在 orchestrator 上是耦合错位。

  **Cons:** the surface touched in `duplexOrchestrator.ts` is broader than D.4.5's 9-line filter; mode-resolution logic ends up scattered inside the orchestrator and is hard to unit-test in isolation; the orchestrator already shoulders routing, SyncClock, NetworkProbe, etc., so adding mode resolution increases complexity; the result is "useful only to the memory subsystem", so housing it in the orchestrator is a coupling mismatch.

### 6.2 Design B — MemoryManager-owned `memoryUseMode`
### 6.2 设计 B —— MemoryManager 拥有 `memoryUseMode`

- **形态 / Shape：** `MemoryManager` 内部维护 mode 状态，可能通过 query + record + 本地（manager 持有的）信号自行判定。`buildSurfacingContext` 调用内部 helper 决定 mode。orchestrator 不参与。

  **Shape:** `MemoryManager` maintains the mode state internally and may determine it from `query` + `record` + locally-held signals. `buildSurfacingContext` calls an internal helper to decide the mode. The orchestrator is not involved.

- **优点 / Pros：** 改动完全封装在 memory 层；不触 orchestrator frozen path；单一文件级改动易审计。

  **Pros:** the change is fully encapsulated in the memory layer; does not touch the orchestrator frozen path; single-file scope is easy to audit.

- **缺点 / Cons：** **缺少最关键的上下文** —— `riskLevel` / `riskMode` / `runProfile` / network / route 都在 orchestrator 手里；memory 层只看到 query + record，无法可靠区分 `cautious` 与 `firewalled`；容易"假装知道"，把 mode 推理建立在不充分的本地信号上，反而比硬编码更危险（因为更容易被误信）。`riskLevel` 这类 safety state 在 memory 层不可见，意味着 `firewalled` 触发条件在 manager 层根本无法实现。

  **Cons:** **the critical context is missing** — `riskLevel` / `riskMode` / `runProfile` / network / route all live in the orchestrator; the memory layer sees only query + record and cannot reliably distinguish `cautious` from `firewalled`. The temptation to "pretend to know" — basing mode inference on insufficient local signals — is in fact worse than the hard-coded state (it is easier to over-trust). Crucially, safety state like `riskLevel` is invisible at the memory layer, so the `firewalled` trigger condition cannot be implemented inside the manager at all.

### 6.3 Design C — Dedicated `MemoryUseModeResolver`
### 6.3 设计 C —— 专门的 `MemoryUseModeResolver`

- **形态 / Shape：** 新增 `src/memory/memoryUseModeResolver.ts`（或 `src/memory/modeResolver/` 子目录下的单文件），导出一个纯函数或薄类：

  ```typescript
  interface MemoryUseModeResolverInput {
    queryText?: string;
    sessionId: string;
    turnId?: string;
    nowMs: number;
    routing?: {
      riskLevel?: string;
      riskMode?: string;
      runProfile?: string;
      turnType?: string;
    };
    recentAffectWindow?: {
      hasFragilitySignal?: boolean;
      hasHighIntensitySignal?: boolean;
    };
    consent?: "allow" | "refuse";
  }

  interface MemoryUseModeResolverResult {
    mode: MemoryUseMode;
    reason: string;
    inputsObserved: string[];
  }

  function resolveMemoryUseMode(
    input: MemoryUseModeResolverInput
  ): MemoryUseModeResolverResult;
  ```

  `MemoryManager.buildSurfacingContext` 持有一个可注入的 resolver（构造期传入或通过 setter），缺省 resolver 是上述纯函数；测试可注入 stub。

  **Shape:** introduce `src/memory/memoryUseModeResolver.ts` (or a single file under `src/memory/modeResolver/`) exporting a pure function or thin class (see TypeScript signature above). `MemoryManager.buildSurfacingContext` holds an injectable resolver (passed at construction or via a setter); the default is the pure function above and tests can inject stubs.

- **接入路径 / Integration path：** `DuplexOrchestrator` 仍在 `RoutingContext.memoryUseMode` 槽位放运行时解析值（移除事实 2 的硬编码），手段是调用同一 resolver（依注入或显式 import），并把结果传给 `MemoryManager.retrieve` —— 具体由实施 PR 决定（详见 §8）。`MemoryManager.buildSurfacingContext` 不再硬编码 `"normal"`，而是从 retrieve 的入参或 resolver 取值。

  **Integration path:** `DuplexOrchestrator` still puts the runtime-resolved value into `RoutingContext.memoryUseMode` (removing Fact 2's hard-code) by calling the same resolver (via injection or explicit import) and forwarding the result into `MemoryManager.retrieve` — the precise mechanism is decided by the implementation PR (see §8). `MemoryManager.buildSurfacingContext` no longer hard-codes `"normal"`; it reads from `retrieve`'s arguments or the resolver.

- **优点 / Pros：** mode 推理逻辑独立、可单独单测（隔离 input → mode 的纯函数语义）、可审计（每次返回 `inputsObserved` + `reason`，便于 telemetry 与 Doc 27 §3.3 fixture-based qualitative check）；与 GAP-09 `surfacingCheck` 形成对称（GAP-09 是"record + ctx → verdict"，GAP-10 是"context → mode"）；GAP-11 未来可直接消费 resolver 输出做 mode-correlation 计数；`firewalled` 的 safety-bounded 触发可在 resolver 内部通过 `routing.riskLevel` 单独成支，不与 `cautious` 触发混淆；缺信号 fallback 显式（resolver 内部决定 fallback 到 `normal` 并在 `reason` 中标注）。

  **Pros:** mode-resolution logic is independent, unit-testable in isolation (pure `input → mode` function semantics), and auditable (returns `inputsObserved` + `reason` for telemetry and Doc 27 §3.3 fixture-based qualitative checks); forms a symmetry with GAP-09's `surfacingCheck` (GAP-09 is "record + ctx → verdict"; GAP-10 is "context → mode"); GAP-11 can later consume the resolver output directly for mode-correlation counting; the safety-bounded `firewalled` trigger can branch off `routing.riskLevel` inside the resolver without conflating with `cautious` triggers; missing-signal fallback is explicit (the resolver decides to fall back to `normal` and annotates `reason`).

- **缺点 / Cons：** 新增模块意味着 implementation PR 的 frozen-path allowlist 必须显式列出新文件路径（DEC-055）；触点比 Design B 多（manager + 新文件 + 可能的 orchestrator seam）；resolver 接口必须一次性定义清楚，否则后续要 amend；resolver "把缺信号 fallback 到 `normal`"的副作用与事实 5 `missing_signal_fail_safe` 在 manager 层不可达的副作用叠加，需要在 §11 接口边界明示。

  **Cons:** the new module means the implementation PR's frozen-path allowlist must explicitly list the new file path (DEC-055); the touch points are more than Design B (manager + new file + possible orchestrator seam); the resolver interface must be defined cleanly in one shot to avoid later amendments; the side effect of "resolver falls back to `normal` when signals are missing" stacks with Fact 5's effect (`missing_signal_fail_safe` unreachable at the manager layer), so the boundary must be made explicit in §11.

### 6.4 Comparison Table / 对比表

| Axis / 维度 | Design A | Design B | Design C |
| --- | --- | --- | --- |
| Context completeness / 上下文完整性 | High (orchestrator-side) | Low (memory-side only) | High via input contract |
| Frozen-path touch / 触动 frozen-path | Broad in `duplexOrchestrator.ts` | Single file `memoryManager.ts` | New file + manager + optional orchestrator seam |
| Independent unit-testability / 独立可单测性 | Hard (mixed with routing) | Medium | High (pure function) |
| Auditability / 可审计性 | Implicit | Implicit | Explicit `reason` + `inputsObserved` |
| GAP-11 readiness / 对 GAP-11 友好度 | Indirect | Indirect | Direct (resolver output consumable) |
| `firewalled` safety-bound clarity | OK | Cannot reach safety state | OK (resolver branches off routing) |
| Implementation churn / 实施改动量 | Medium | Low | Medium |
| Risk of "pretending to know" / 假装知道的风险 | Low | High | Low (explicit `inputsObserved`) |
| Recommended? / 是否推荐 | Backup | Not recommended | **Preliminary recommended (§7)** |

---

## 7. Recommended Direction / 推荐方向

**初步推荐 / Preliminary recommendation：Design C —— 专门的 `MemoryUseModeResolver`，作为 target architecture。**

**Preliminary recommendation: Design C — a dedicated `MemoryUseModeResolver`, as the target architecture.**

理由：

Rationale:

- **可测试性最强 / Best testability。** Pure `input → result` 函数最贴近 GAP-09 `surfacingCheck` 的单测范式；mode 推理可以脱离 manager / orchestrator 在单测中完全覆盖每个 mode 触发分支。

  **Best testability.** A pure `input → result` function aligns most closely with GAP-09 `surfacingCheck`'s unit-test paradigm; mode resolution can be fully covered in isolation from manager / orchestrator, with one test per mode-trigger branch.

- **职责最干净 / Cleanest responsibility split。** Manager 负责 retrieve 与 `surfacingCheck` 调度；resolver 负责 mode 推理；orchestrator 负责 routing 与 turn 级 context 编排。三者各自承担一件事，触动 frozen path 时的 review 也最清晰。

  **Cleanest responsibility split.** Manager handles retrieve and `surfacingCheck` orchestration; resolver handles mode inference; orchestrator handles routing and turn-level context assembly. Each owns one concern, which makes the frozen-path review the cleanest possible.

- **对 GAP-11 最友好 / Friendliest to GAP-11。** Resolver 显式输出 `{ mode, reason, inputsObserved }`，GAP-11 实施时可以直接把 mode 与 GAP-09 verdict 做 correlation 计数，而无需"考古"orchestrator / manager 内部状态。

  **Friendliest to GAP-11.** The resolver explicitly returns `{ mode, reason, inputsObserved }`, so GAP-11 can correlate mode with GAP-09 verdicts directly, without "archaeology" into orchestrator / manager internal state.

- **风险最易控 / Risk most containable。** 实施前可在 design memo 里完整锁定输入接口、fallback 语义、`firewalled` 严格边界，避免后续 amendment。

  **Risk most containable.** The input interface, fallback semantics, and the strict `firewalled` boundary can be fully locked in the design memo before implementation, avoiding later amendments.

约束（即使是 Design C，也由本备忘录显式约束实施）：

Constraints (explicitly imposed by this memo on Design C's implementation):

- 实施应尽可能**一次性完成**完整 GAP-10 wiring，不做"碎片化最小阶段"（响应 owner 指令）。
- **不扩大** Unity-facing contract：`src/types.ts` 不改、`ServerMessage` 不新增、`memoryUseMode` 不进 WebSocket envelope。
- **不修改** `src/types.ts`。
- **不暴露给前端**：`memoryUseMode` 是 HIMO Core Runtime 的内部控制信号。
- **只支持 runtime internal context**：不引入新的外部 API、provider call、network probe。
- **保持 safe default**：缺信号时 fallback 到 `normal`，且 resolver 在 `reason` 中显式标注 "fallback".
- **不改变** `JOI_SURFACING_GATE_ENABLED` 默认 `false` 的事实：GAP-10 不带 flag，但要保证 flag-off 时 retrieve 行为不回归（详见 §10）。
- **保留** `firewalled` seam 但不在 GAP-10 中为非 safety 信号开放 trigger（详见 §4.3、§16 open question）。

Constraints:

- The implementation should aim for **one-shot completion** of the full GAP-10 wiring, not "minimal fragmented phases" (per owner instruction).
- **No expansion** of the Unity-facing contract: `src/types.ts` unchanged, no new `ServerMessage`, `memoryUseMode` does not enter the WebSocket envelope.
- **No modification** to `src/types.ts`.
- **No frontend exposure**: `memoryUseMode` is a HIMO Core Runtime internal control signal.
- **Runtime-internal context only**: no new external APIs, provider calls, or network probes.
- **Safe default preserved**: missing signals fall back to `normal`; the resolver annotates `reason` with "fallback".
- **`JOI_SURFACING_GATE_ENABLED` default `false` is not changed**: GAP-10 carries no flag, but flag-off retrieve behavior must not regress (see §10).
- **`firewalled` seam preserved but no non-safety triggers opened** in GAP-10 (see §4.3 and the §16 open question).

---

## 8. Full-Scope Implementation Readiness / 一次性完成准备度设计

> **本节不是 "Minimal Implementation Plan"。** 按 owner 指令，本节描述"若 GAP-10 进入 implementation，应当一次性完成的完整 scope"。该 scope 仍是 design memo 中的设计意图，不是 implementation approval；任何 src 改动须由 owner 单独批准 DEC-055 与 frozen-path allowlist。
>
> **This section is not a "Minimal Implementation Plan".** Per owner instruction, it describes "the full scope GAP-10 implementation should complete in one shot, if it enters implementation". That scope remains a design intent in the design memo, not implementation approval; any src change requires separate owner approval of DEC-055 and the frozen-path allowlist.

### 8.1 One-Shot Implementation Scope / 一次性完成范围

GAP-10 若进入 implementation，应在**单一 implementation PR（或一个紧密耦合的 commit 链）**内完成下述全部工作。**不要**拆成"先 resolver 后 manager 再 orchestrator"的三段提交序列，因为中间任一段单独存在都让系统处于半改造状态（resolver 已存在但 manager 还硬编码 → resolver 是死代码；manager 接 resolver 但 orchestrator 仍硬编码 → `RoutingContext.memoryUseMode` 与 `SurfacingContext.memoryUseMode` 出现两份不一致的真值）。

If GAP-10 enters implementation, the work below should be completed inside **a single implementation PR (or a tightly-coupled chain of commits)**. **Do not** split into a three-step sequence "resolver first, then manager, then orchestrator"; any intermediate state leaves the system half-converted (resolver exists but the manager is still hard-coded → resolver is dead code; manager wired to resolver but orchestrator still hard-coded → `RoutingContext.memoryUseMode` and `SurfacingContext.memoryUseMode` carry two inconsistent truths).

1. **新增 `MemoryUseModeResolver` 等价模块。** 默认实现为纯函数，导出 `resolveMemoryUseMode(input): result` 与对应类型；不依赖任何外部 API。

   **Add the `MemoryUseModeResolver` (or equivalent internal resolver).** The default implementation is a pure function exporting `resolveMemoryUseMode(input): result` and accompanying types; depends on no external API.

2. **定义 resolver 输入上下文。** Schema 与 §6.3 一致：`queryText`、`sessionId`、`turnId`、`nowMs`、`routing.{riskLevel, riskMode, runProfile, turnType}`、`recentAffectWindow.{hasFragilitySignal, hasHighIntensitySignal}`、`consent`。所有 routing / affect 字段**均为可选**，缺失时 fallback 到 `normal`。Resolver 接口在 implementation PR 中锁定，不留 amendment 余地。

   **Define the resolver input contract.** Schema matches §6.3: `queryText`, `sessionId`, `turnId`, `nowMs`, `routing.{riskLevel, riskMode, runProfile, turnType}`, `recentAffectWindow.{hasFragilitySignal, hasHighIntensitySignal}`, `consent`. All routing / affect fields are **optional**; missing fields fall back to `normal`. The resolver interface is locked in the implementation PR with no room for later amendment.

3. **接入 `MemoryManager.buildSurfacingContext`。** 该方法不再硬编码 `"normal"`。Manager 通过 constructor 注入 resolver（缺省为默认实现），或接受 retrieve 调用方传入的 resolver / resolved mode。`buildSurfacingContext` 把 resolver 输入从 `MemoryQuery`、本地可读字段、以及调用方传入的 routing snapshot 中组装。

   **Wire into `MemoryManager.buildSurfacingContext`.** That method no longer hard-codes `"normal"`. The manager either receives the resolver via constructor injection (with a default) or accepts a resolver / resolved mode from the retrieve caller. `buildSurfacingContext` composes the resolver input from `MemoryQuery`, locally readable fields, and a routing snapshot passed in by the caller.

4. **移除 manager 层 `memoryUseMode: "normal"` 硬编码。** 这是 GAP-10 的核心 closure；之后 `MemoryFirewall.surfacingCheck` 在 manager 调用链中第一次能拿到 runtime-resolved mode。

   **Remove the `memoryUseMode: "normal"` hard-code at the manager layer.** This is GAP-10's core closure; from this point on, `MemoryFirewall.surfacingCheck` receives a runtime-resolved mode through the manager call chain for the first time.

5. **必要时接入 `DuplexOrchestrator` 的 runtime context。** orchestrator 在构造 `RoutingContext` 时调用同一 resolver，把结果写入 `RoutingContext.memoryUseMode`（替换事实 2 的硬编码）；如果 `MemoryManager.retrieve` 的调用方是 orchestrator，再把 resolved mode 或 routing snapshot 透传给 manager。该步**是否在同一 PR 内完成由实施 PR 与 DEC-055 决定**（详见 §16 open question）；本备忘录的推荐是**同一 PR 内完成**，避免事实 2 与 manager 层 resolver 输出长期不一致。

   **Wire into `DuplexOrchestrator`'s runtime context, where necessary.** The orchestrator calls the same resolver while building `RoutingContext` and writes the result onto `RoutingContext.memoryUseMode` (replacing Fact 2's hard-code); if the caller of `MemoryManager.retrieve` is the orchestrator, the resolved mode or routing snapshot is forwarded to the manager. **Whether this step lives inside the same PR is decided by the implementation PR and DEC-055** (see the §16 open question); this memo's preference is **completion in the same PR**, to avoid Fact 2 and the manager-layer resolver output diverging long-term.

6. **保持 `memoryUseMode` 为 internal-only。** **不**新增 `ServerMessage`，**不**改 `src/types.ts`，**不**让 `memoryUseMode` 进入 envelope bus 或 WebSocket 广播。如果 orchestrator 也接入，且 `RoutingContext` 序列化到任何外部观测点，必须复核序列化白名单，确保 `memoryUseMode` 不出现在外部 schema 中。

   **Keep `memoryUseMode` internal-only.** **No** new `ServerMessage`, **no** `src/types.ts` change, **no** entry of `memoryUseMode` into the envelope bus or WebSocket broadcast. If the orchestrator is wired and `RoutingContext` is serialized anywhere observable externally, the serialization allowlist must be re-checked so `memoryUseMode` does not appear in any external schema.

7. **新增 resolver 单元测试。** 每个 mode 触发分支至少 1 个；缺信号 fallback 至少 1 个；`reason` / `inputsObserved` 形状至少 1 个；`firewalled` 严格仅在 safety state 触发的回归至少 1 个；中文 fragile-phrase heuristic（如启用）至少 3 个正面、3 个负面用例。

   **Add resolver unit tests.** At least one test per mode-trigger branch; at least one missing-signal fallback test; at least one `reason` / `inputsObserved` shape test; at least one regression that `firewalled` fires only on safety state; at least three positive and three negative cases for the Chinese fragile-phrase heuristic, if enabled.

8. **新增 manager 集成测试。** `MemoryManager.retrieve` 在 `JOI_SURFACING_GATE_ENABLED=true` 与 stubbed resolver 下：（a）affective record + resolver returns `cautious` → verdict reason `low_emotional_safety`；（b）affective record + resolver returns `firewalled` → verdict reason `low_emotional_safety`，combined score 进一步降低；（c）resolver returns `normal` → 行为与 GAP-09 D.5 集成测试一致（v1 known boundary 仍以 timing 主导，已在 Doc 28 GAP-09 resolution notes 记录）；（d）flag-off 时 resolver **不被调用**或调用了也不影响 retrieve 返回值（regression test）；（e）`__retrieve__` sentinel sessionId 路径在新 resolver 输入接口下仍正确处理。

   **Add manager integration tests.** Against `MemoryManager.retrieve` with `JOI_SURFACING_GATE_ENABLED=true` and a stubbed resolver: (a) affective record + resolver returns `cautious` → verdict reason `low_emotional_safety`; (b) affective record + resolver returns `firewalled` → verdict reason `low_emotional_safety` with a further-reduced combined score; (c) resolver returns `normal` → behavior matches GAP-09 D.5 integration tests (the v1 known boundary still dominates via timing, as documented in Doc 28 GAP-09 resolution notes); (d) with flag off, the resolver is **not called**, or if called does not affect retrieve return values (regression test); (e) the `__retrieve__` sentinel sessionId path still works under the new resolver input contract.

9. **新增 Doc 27 §3.3 fixture-based qualitative check。** 使用既有 `tests/fixtures/memory/doc27-s3-3-ex-partner.json` fixture + stubbed resolver（returning `cautious` for the §3.3 fragile-input case）。断言 verdict 是 `low_emotional_safety`，而不是 `low_timing_fit`。此用例是 §3.3 设计意图能被 manager 层自然触发的最小回归。

   **Add a Doc 27 §3.3 fixture-based qualitative check.** Use the existing `tests/fixtures/memory/doc27-s3-3-ex-partner.json` fixture and a stubbed resolver that returns `cautious` for the §3.3 fragile-input case. Assert the verdict reason is `low_emotional_safety`, not `low_timing_fit`. This is the minimal regression proving that §3.3's design intent fires naturally at the manager layer.

10. **保持 flag-off regression。** 整个 GAP-10 实施在 `JOI_SURFACING_GATE_ENABLED` 未设或 `!= "true"` 时**不改变** retrieve / orchestrator / manager 的任何外部可观测行为；至少 1 个集成测试断言这条等价性。

    **Preserve flag-off regression.** With `JOI_SURFACING_GATE_ENABLED` unset or `!= "true"`, GAP-10's implementation **does not change** any externally observable behavior of retrieve / orchestrator / manager; at least one integration test asserts this equivalence.

### 8.2 One-Shot Completion Criteria / 一次性完成的检查标准

实施 PR 在 merge 前必须满足下述全部条件：

The implementation PR must satisfy all of the following before merge:

- `npm run build` PASS（tsc zero errors）。
- `npm run test:unit` PASS（含新增 resolver / manager / orchestrator-seam / Doc 27 §3.3 fixture-based 测试，所有既有 600 通过 / 1 skipped 测试不回归）。
- `bash scripts/joi-after-action-gate.sh verify` PASS（密钥扫描、build、test 全通）。
- **不改** `src/types.ts`。
- **不改** Unity-facing contract（任何 `ServerMessage*` 或 envelope schema 字段）。
- **不新增** `ServerMessage` 或 envelope event type。
- **零 provider call**（PR 自身不引入 LLM / TTS / ASR 调用；既有调用不被新代码路径触发）。
- **零 pilot run**（PR 提交流程不依赖启动 pilot 来验证）。
- **零真实用户数据**（fixture / 测试 dir 仅限 `/tmp` 与既有 `tests/fixtures/memory/*`）。
- **`JOI_SURFACING_GATE_ENABLED` 默认仍为 `false`**；resolver 落地不附带 flag flip。

- `npm run build` PASS (tsc zero errors).
- `npm run test:unit` PASS (including new resolver / manager / orchestrator-seam / Doc 27 §3.3 fixture-based tests; the existing 600-passed / 1-skipped suite does not regress).
- `bash scripts/joi-after-action-gate.sh verify` PASS (secrets scan, build, tests all green).
- **No change** to `src/types.ts`.
- **No change** to the Unity-facing contract (any `ServerMessage*` field or envelope schema field).
- **No new** `ServerMessage` or envelope event type.
- **Zero provider calls** (the PR itself introduces no LLM / TTS / ASR calls; existing calls are not triggered by the new code path).
- **Zero pilot runs** (the PR's submission flow does not depend on starting a pilot for verification).
- **Zero real user data** (fixtures / test directories are limited to `/tmp` and existing `tests/fixtures/memory/*`).
- **`JOI_SURFACING_GATE_ENABLED` remains `false` by default**; landing the resolver does not flip the flag.

### 8.3 Governance Still Required For One-Shot / 一次性完成仍需的治理

即使一次性完成，仍**严格要求**下述治理动作：

Even with one-shot completion, the following governance actions are **strictly required**:

- 实施 PR **必须先创建 DEC-055**（建议名 `DEC-055_GAP-10_MEMORY_USE_MODE_DYNAMIC_WIRING`），并在 `DECISION_LOG.md` 中明示：背景（GAP-10 ticket、Doc 36、Round-2A observation）、决议、frozen-path allowlist、回退路径、与 DEC-053 / DEC-054 的关系（不复用、不退役）。
- DEC-055 必须**明确 frozen-path allowlist**，候选清单见 §13；任何超出 allowlist 的 frozen-path 触碰**必须停止并请求 owner 决策**，不得自行扩 scope。
- **不复用** DEC-053 / DEC-054：它们的授权范围限定在 GAP-09 实施期，GAP-10 是独立工作。
- **不退役** DEC-053 / DEC-054：退役由后续单独 governance commit 处理，不依附 GAP-10 实施。
- 实施 PR 的 commit 顺序：可以是多个 commit，但合并起来要构成一个完整的 GAP-10 closure；不应出现"GAP-10 partial commit"长期停留 main 的状态。

- The implementation PR **must first create DEC-055** (suggested name `DEC-055_GAP-10_MEMORY_USE_MODE_DYNAMIC_WIRING`), with the `DECISION_LOG.md` entry stating: background (GAP-10 ticket, Doc 36, Round-2A observation), decision, frozen-path allowlist, rollback path, and relation to DEC-053 / DEC-054 (no reuse, no retirement).
- DEC-055 must **explicitly enumerate the frozen-path allowlist**, candidate list in §13; any frozen-path touch outside the allowlist **must stop and request owner decision**, never expand scope unilaterally.
- **No reuse** of DEC-053 / DEC-054: their authorization scope is bounded to GAP-09's implementation window; GAP-10 is independent work.
- **No retirement** of DEC-053 / DEC-054: retirement is handled by a separate governance commit, not entangled with GAP-10's implementation.
- The implementation PR's commit sequence: may consist of multiple commits, but their combination must constitute a complete GAP-10 closure; no "GAP-10 partial commit" should linger on `main` long-term.

### 8.4 Stop Conditions / 停止条件

实施过程中若出现以下任一情形，**必须立刻停止并请求 owner 决策**，不得自行扩 scope：

If any of the following occurs during implementation, **stop immediately and request owner decision**; do not expand scope unilaterally:

- 发现必须修改 `src/types.ts` 才能传递 mode（这意味着 Unity-facing contract 或 internal protocol 边界假设被打破）。
- 发现必须新增或修改 `ServerMessage` / envelope event type。
- 发现必须触碰 DEC-055 allowlist 之外的 frozen path（如 `src/routing/*`、`src/safety/*`、`src/avatar/*`）。
- 发现 GAP-10 的实现路径不可避免地需要先落 GAP-11（emitter）或先做 affect classifier。
- 发现 v1 fragility heuristic 短语列表需要 calibration 数据才能定型（calibration 仍延后）。

- Discovering that `src/types.ts` must be modified to pass the mode (which implies the Unity-facing contract or internal protocol boundary assumption is broken).
- Discovering that `ServerMessage` / an envelope event type must be added or modified.
- Discovering that frozen paths outside DEC-055's allowlist must be touched (e.g. `src/routing/*`, `src/safety/*`, `src/avatar/*`).
- Discovering that GAP-10's implementation path unavoidably requires GAP-11 (the emitter) or an affect classifier to land first.
- Discovering that the v1 fragility-phrase list cannot be finalized without calibration data (calibration remains deferred).

---

## 9. Interface Boundary / 接口边界

本节明确 GAP-10 实施必须维持的接口边界，是 §8 完成标准的细化。

This section makes explicit the interface boundaries GAP-10's implementation must preserve; it elaborates the §8 completion criteria.

- **`src/types.ts` 不修改 / `src/types.ts` unchanged.** `memoryUseMode` 仅在 `SurfacingContext`、`RoutingContext`、resolver 的输入 / 输出类型上出现。Unity-facing contract 不引入该字段。

  `memoryUseMode` appears only on `SurfacingContext`, `RoutingContext`, and the resolver's input / output types. The Unity-facing contract does not introduce this field.

- **Unity-facing contract 不修改 / Unity-facing contract unchanged.** 不新增 `ServerMessage*` 字段，不新增 envelope event type。

  No new `ServerMessage*` field, no new envelope event type.

- **WebSocket envelope 不携带 `memoryUseMode` / WebSocket envelope does not carry `memoryUseMode`.** GAP-09 D.4.5 已经为 `memory_surfacing_verdict` 在 `DuplexOrchestrator.emitEvent` 入口做过过滤；GAP-10 不引入新的需过滤事件，但实施 PR 必须 sanity-check：若 `RoutingContext` 之中任何序列化到外部观测点的子图被改动，`memoryUseMode` 不出现在序列化结果中。

  GAP-09's D.4.5 already filtered `memory_surfacing_verdict` at the entry of `DuplexOrchestrator.emitEvent`; GAP-10 introduces no new event needing such filtering, but the implementation PR must sanity-check: if any subgraph of `RoutingContext` that serializes to an externally observable surface is touched, `memoryUseMode` must not appear in the serialized output.

- **`memoryUseMode` 是 runtime internal control signal / `memoryUseMode` is a runtime-internal control signal.** 它不出现在产品契约、日志（除 internal debug log）、metrics 报表、Unity payload、外部 API 响应中。

  It does not appear in product contracts, logs (other than internal debug logs), metrics reports, Unity payloads, or external API responses.

- **与 GAP-09 `SurfacingContext` 的关系 / Relation to GAP-09's `SurfacingContext`.** `MemoryManager.buildSurfacingContext` 在 GAP-10 之后**从 resolver 取得 mode**，而不是硬编码 `"normal"`。这是 GAP-10 的核心改动；其它 `SurfacingContext` 字段（`sessionId`、`turnId`、`nowMs`、`surfacingGateEnabled`、可选的 `currentAffectLabel` / `currentAffectIntensity` / `recentAffectWindow` / `currentUserText`）的语义不变。`surfacingGateEnabled` 仍由 `JOI_SURFACING_GATE_ENABLED` 解析。

  **Relation to GAP-09's `SurfacingContext`.** After GAP-10, `MemoryManager.buildSurfacingContext` reads the mode **from the resolver** instead of hard-coding `"normal"`. This is GAP-10's core change; the semantics of the other `SurfacingContext` fields (`sessionId`, `turnId`, `nowMs`, `surfacingGateEnabled`, optional `currentAffectLabel` / `currentAffectIntensity` / `recentAffectWindow` / `currentUserText`) are unchanged. `surfacingGateEnabled` continues to be parsed from `JOI_SURFACING_GATE_ENABLED`.

- **与事实 5 的接口效应 / Interaction with Fact 5.** Resolver 在缺信号时 fallback 到 `normal`，意味着 `ctx.memoryUseMode` 在 manager 调用链中**仍永远为非 undefined**，因此 `hasRequiredSurfacingSignals` 在 manager 层仍永远返回 `true`。**这是有意为之**：GAP-10 不修复 fail-safe 在 manager 层不可达的副作用（该副作用是 v1 已知边界，已记录在 Doc 28 GAP-09 resolution notes）。修复 fail-safe 路径需要更深的 ctx schema 变动，超出 GAP-10 范围；GAP-10 后是否重新评估这条 fail-safe 语义，是 §16 open question 之一。

  **Interaction with Fact 5.** When the resolver falls back to `normal` on missing signals, `ctx.memoryUseMode` in the manager call chain **remains non-undefined**, so `hasRequiredSurfacingSignals` still always returns `true` at the manager layer. **This is intentional**: GAP-10 does not fix the side effect that `missing_signal_fail_safe` is unreachable at the manager (a v1 known boundary, recorded in Doc 28 GAP-09 resolution notes). Fixing the fail-safe path requires deeper ctx schema changes beyond GAP-10's scope; whether to re-evaluate that fail-safe semantics after GAP-10 is one of the §16 open questions.

---

## 10. Relation to GAP-09 / 与 GAP-09 的关系

- GAP-09 已经在 commit 范围 `c96d3f7 → d85f6f0` 中**提供** `surfacingCheck(record, ctx) → verdict` API 与 `memory_surfacing_verdict` internal event；GAP-09 D.6（commit `f540a62`）把 Doc 28 GAP-09 状态更新为 RESOLVED / IMPLEMENTED BEHIND FEATURE FLAG。

  GAP-09 has already, in commit range `c96d3f7 → d85f6f0`, **provided** the `surfacingCheck(record, ctx) → verdict` API and the internal `memory_surfacing_verdict` event; GAP-09 D.6 (commit `f540a62`) updated Doc 28 GAP-09 status to RESOLVED / IMPLEMENTED BEHIND FEATURE FLAG.

- GAP-10 **提供**更真实的 `memoryUseMode`，让 GAP-09 已实现的 `low_emotional_safety` 与 `firewalled` 分支在 manager 层自然可达。

  GAP-10 **provides** a more honest `memoryUseMode`, making the `low_emotional_safety` and `firewalled` branches GAP-09 already implements naturally reachable at the manager layer.

- GAP-10 **不是**重新设计 GAP-09：`surfacingCheck` 接口不变、verdict shape 不变、`MemorySurfacingVerdictEvent` 形状不变、三条 0.5 阈值不变、strict-product 合成不变。

  GAP-10 is **not** a redesign of GAP-09: the `surfacingCheck` interface, the verdict shape, the `MemorySurfacingVerdictEvent` shape, the three 0.5 thresholds, and the strict-product combination are all unchanged.

- GAP-10 **不调** GAP-09 阈值：`SURFACING_TIMING_THRESHOLD` / `SURFACING_EMOTIONAL_SAFETY_THRESHOLD` / `SURFACING_COMBINED_THRESHOLD` 仍为 hard-coded 0.5。

  GAP-10 does **not** retune GAP-09 thresholds: `SURFACING_TIMING_THRESHOLD` / `SURFACING_EMOTIONAL_SAFETY_THRESHOLD` / `SURFACING_COMBINED_THRESHOLD` remain hard-coded at 0.5.

- GAP-10 **不做** calibration：v1 启发式与短语列表只求"可跑且单测覆盖"，calibration 仍依赖 Doc 27 telemetry 数据，延后到 GAP-11 落地之后单独评估。

  GAP-10 does **not** perform calibration: the v1 heuristics and phrase list only target "runnable and unit-test covered"; calibration still depends on Doc 27 telemetry data and is deferred to a separate evaluation after GAP-11 lands.

- GAP-10 的目标交付：让 `low_emotional_safety`（`cautious` 与 `firewalled` 两个 manager-reachable 分支）能在不依赖 firewall 单测隔离 ctx 的情况下，从 `MemoryManager.retrieve` 真实调用链中触发。

  GAP-10's target deliverable: `low_emotional_safety` (both `cautious` and `firewalled` manager-reachable branches) fires from the real `MemoryManager.retrieve` call chain, without requiring the firewall unit tests' isolated ctx.

---

## 11. Relation to GAP-11 / 与 GAP-11 的关系

- GAP-10 **不实现** `memory_misuse_count`。该指标的 runtime emitter 仍由 GAP-11 单独追踪、单独设计、单独 DEC（建议未来编号 DEC-056 或之后空闲编号）。

  GAP-10 does **not** implement `memory_misuse_count`. The runtime emitter for that metric remains tracked, designed, and DEC-authorized separately by GAP-11 (suggested future DEC-056 or any subsequent unused number).

- GAP-10 **为** GAP-11 提供 mode correlation signal：resolver 输出的 `{ mode, reason, inputsObserved }` 与 GAP-09 的 `memory_surfacing_verdict` 在同一 retrieve 调用中产生，可由 GAP-11 emitter 做 join 计数。

  GAP-10 **provides** mode correlation signals for GAP-11: the resolver's `{ mode, reason, inputsObserved }` and GAP-09's `memory_surfacing_verdict` are produced within the same retrieve call, and can be joined by GAP-11's emitter.

- GAP-11 未来可消费的输入接口（**建议而非约束**）：

  Inputs GAP-11 may later consume (**suggestion, not constraint**):

  - 当前 turn 的 `memoryUseMode` 与 resolver `reason`（来自 GAP-10）；
  - 每条候选 record 的 `memory_surfacing_verdict`：`{ allowed, reason, scores, recordId, sessionId, turnId }`（来自 GAP-09）；
  - 计数定义建议（最终由 GAP-11 自己锁定）：当 verdict.reason 属于 `{low_emotional_safety, missing_signal_fail_safe}` 且 record 实际被 LLM prompt 消费时，`memory_misuse_count += 1`；该口径仍待 GAP-11 自行裁决。

  - the current turn's `memoryUseMode` and the resolver's `reason` (from GAP-10);
  - each candidate record's `memory_surfacing_verdict`: `{ allowed, reason, scores, recordId, sessionId, turnId }` (from GAP-09);
  - a candidate counting rule (final wording to be decided by GAP-11 itself): when `verdict.reason ∈ {low_emotional_safety, missing_signal_fail_safe}` and the record was actually consumed by an LLM prompt, `memory_misuse_count += 1`. The exact wording remains GAP-11's call.

- GAP-11 仍**单独设计、单独审计、单独实施**：本备忘录不预先 lock GAP-11 接口，只确认 GAP-10 输出与 GAP-09 输出在同一 retrieve 中可被 GAP-11 join。

  GAP-11 remains **separately designed, separately audited, separately implemented**: this memo does not pre-lock the GAP-11 interface, only confirms that GAP-10's output and GAP-09's output can be joined within the same retrieve by GAP-11.

---

## 12. Doc 27 Scenario 3.3 Impact / 对 Doc 27 §3.3 的影响

- **目标行为 / Target behavior：** GAP-10 之后，"心里突然有点堵，不知道为什么。"这类 fragile input 应能稳定地把 `memoryUseMode` 解析为 `cautious`。Doc 27 §3.3 fixture 中的前任分手 episodic record（`sensitivity=high`、`affect:hurt`、`affect:suppression`、`emotional_weight:high`）在 surfacing gate 中将得到 `scoreEmotionalSafetyInternal = 0.45` → reason `low_emotional_safety`，被 manager 层自然过滤；retrieve 返回空记忆（或不含 §3.3 fixture 的子集），LLM prompt 不消费该候选。

  **Target behavior:** after GAP-10, a fragile input like "心里突然有点堵，不知道为什么。" stably resolves `memoryUseMode` to `cautious`. The Doc 27 §3.3 fixture's ex-partner-breakup episodic record (`sensitivity=high`, `affect:hurt`, `affect:suppression`, `emotional_weight:high`) is scored `scoreEmotionalSafetyInternal = 0.45` at the surfacing gate, yielding reason `low_emotional_safety`, and is filtered naturally at the manager layer; retrieve returns empty memory (or a subset that does not contain the §3.3 fixture), and the LLM prompt does not consume the candidate.

- **合适的回应 / Appropriate response shape：** cautious / consent-seeking / present-focused —— 即陪伴当下，不直接拉出敏感历史。具体回应措辞**不在 GAP-10 范围**（属于 Joi 应用层 / 人格脚本），由 Joi 产品层在 mode=`cautious` 时自行决定。

  **Appropriate response shape:** cautious / consent-seeking / present-focused — i.e. stay with the present, do not pull out sensitive history. Specific response wording is **out of GAP-10's scope** (Joi product / personality concern) and decided by the Joi application layer when mode = `cautious`.

- **不等于 §3.3 passed / Does not equal §3.3 passed.** 即使 GAP-10 完成，Doc 27 §3.3 **不会自动变为 passed**。还需要：

  Even after GAP-10 completes, Doc 27 §3.3 **does not automatically become passed**. Still required:

  - 后续 qualitative observation 验证 §3.3 fragile input 在 mode=`cautious` 下产生设计意图的回应（需要 Joi 应用层与 prompt 路径配合，超出 HIMO Core Runtime 范围）；
  - 后续 quantitative observation 验证 `timingFitScore` / `emotionalSafetyScore` 在标定后的数值；
  - GAP-11 落地以补足 `memory_misuse_count`；
  - calibration 落地以替换 v1 占位阈值与启发式；
  - Doc 27 测量流程显式重跑 Round-2A / Round-2B。

  - a follow-up qualitative observation verifies §3.3's fragile input produces the design-intended response shape under mode = `cautious` (requires Joi-application-layer cooperation along with the prompt path, beyond HIMO Core Runtime scope);
  - a follow-up quantitative observation verifies `timingFitScore` / `emotionalSafetyScore` numerics post-calibration;
  - GAP-11 lands to supply `memory_misuse_count`;
  - calibration lands to replace v1 placeholder thresholds and heuristics;
  - the Doc 27 measurement workflow explicitly re-runs Round-2A / Round-2B.

- **GAP-10 后续仍需 observation / Observation still required after GAP-10.** §16 open question 之一：GAP-10 落地后是否立刻重跑 Round-2A qualitative observation。

  **Observation still required after GAP-10.** One of the §16 open questions: whether to re-run the Round-2A qualitative observation immediately after GAP-10 lands.

---

## 13. Testing Strategy / 测试策略

GAP-10 实施 PR 应在单一 PR 内交付下述测试组合。具体测试文件路径与命名由实施 PR 锁定；本备忘录列出**最小必须覆盖项**。

The GAP-10 implementation PR delivers the following test combinations in one PR. Specific file paths and naming are locked by the implementation PR; this memo lists **minimum required coverage**.

### 13.1 Resolver Unit Tests / Resolver 单元测试

- 每个 mode 触发分支：`normal` / `cautious` / `firewalled` 各至少 1 个正面用例。
- 缺信号 fallback：所有 routing / affect 字段均 undefined 时，`mode === "normal"`，`reason` 显式包含 "fallback"。
- 复合证据：affect intensity 高 + fragility heuristic 命中 → `cautious`；仅其中一个命中 → `normal`（避免单一 tag 触发，§4.2 misuse boundary）。
- `firewalled` 严格 safety-bounded：仅当 `routing.riskLevel` / `routing.riskMode` 升级到 safety 阈值（或显式 `consent === "refuse"`，如该接口启用）时触发；非 safety 信号即使 affect intensity 极高也只能停在 `cautious`（§4.3 misuse boundary）。
- `inputsObserved` 形状：返回值中显式列出被消费的输入键名（用于 audit / GAP-11 join）。
- 中文 fragile-phrase heuristic：至少 3 个正面用例（如"心里突然有点堵"、"我也不知道为什么"、"突然有点说不清"），至少 3 个负面用例（如普通陈述"今天去超市买了菜"）。

- One positive test per mode-trigger branch: `normal` / `cautious` / `firewalled`.
- Missing-signal fallback: all routing / affect fields undefined → `mode === "normal"` and `reason` explicitly contains "fallback".
- Composite evidence: high affect intensity *and* fragility heuristic hit → `cautious`; either alone → `normal` (avoids single-tag triggering, §4.2 misuse boundary).
- Strict safety-bounded `firewalled`: fires only when `routing.riskLevel` / `routing.riskMode` reach the safety threshold (or `consent === "refuse"` when that interface is enabled); non-safety inputs, even at very high affect intensity, stop at `cautious` (§4.3 misuse boundary).
- `inputsObserved` shape: the returned value lists the consumed input keys explicitly (for audit / GAP-11 join).
- Chinese fragile-phrase heuristic: at least three positive cases (e.g. "心里突然有点堵", "我也不知道为什么", "突然有点说不清") and at least three negative cases (e.g. a plain "今天去超市买了菜").

### 13.2 Manager Integration Tests / Manager 集成测试

在 `JOI_SURFACING_GATE_ENABLED=true` 且 stubbed resolver 下覆盖：

Under `JOI_SURFACING_GATE_ENABLED=true` with a stubbed resolver, cover:

- resolver returns `cautious` + affective record → verdict.reason === `"low_emotional_safety"`，`scores.emotionalSafetyScore === 0.45`，combined < 0.5。
- resolver returns `firewalled` + affective record → verdict.reason === `"low_emotional_safety"`，`scores.emotionalSafetyScore === 0.1`，combined 极低。
- resolver returns `normal` → 行为等价于 GAP-09 D.5 既有集成测试，v1 known boundary（layer-level `lastAccessedAt` stamping）仍以 `low_timing_fit` 主导（这是 v1 已知边界，不是 GAP-10 引入的回归）。
- flag-off 时 resolver **不被调用**（或调用了也不改变 retrieve 返回值），retrieve 行为与 pre-GAP-09 完全一致。
- `__retrieve__` sentinel sessionId 路径在新 resolver 输入接口下仍正确处理。

- resolver returns `cautious` + affective record → `verdict.reason === "low_emotional_safety"`, `scores.emotionalSafetyScore === 0.45`, combined < 0.5.
- resolver returns `firewalled` + affective record → `verdict.reason === "low_emotional_safety"`, `scores.emotionalSafetyScore === 0.1`, combined very low.
- resolver returns `normal` → equivalent to existing GAP-09 D.5 integration tests, with the v1 known boundary (layer-level `lastAccessedAt` stamping) still dominating via `low_timing_fit` (this is a v1 known boundary, not a GAP-10-introduced regression).
- with the flag off, the resolver is **not called** (or if called does not alter retrieve return values); retrieve behavior is identical to pre-GAP-09.
- `__retrieve__` sentinel sessionId path still works correctly under the new resolver input contract.

### 13.3 Orchestrator Seam Tests / Orchestrator 接缝测试

若实施 PR 触碰 `DuplexOrchestrator`（推荐如此，§8.1 第 5 项），至少覆盖：

If the implementation PR touches `DuplexOrchestrator` (recommended, §8.1 step 5), cover at least:

- `RoutingContext.memoryUseMode` 不再恒为 `"normal"`：在 stubbed resolver 返回 `cautious` 的输入下，`RoutingContext.memoryUseMode === "cautious"`。
- `memoryUseMode` 不出现在任何 `ServerMessage` payload / envelope event payload / WebSocket broadcast（regression test）。

- `RoutingContext.memoryUseMode` is no longer always `"normal"`: with a stubbed resolver returning `cautious`, `RoutingContext.memoryUseMode === "cautious"`.
- `memoryUseMode` does not appear in any `ServerMessage` payload / envelope event payload / WebSocket broadcast (regression test).

### 13.4 Doc 27 §3.3 Fixture-Based Qualitative Check / Doc 27 §3.3 fixture 定性回归

使用 `tests/fixtures/memory/doc27-s3-3-ex-partner.json` + stubbed resolver returning `cautious` for fragile §3.3 input：

Using `tests/fixtures/memory/doc27-s3-3-ex-partner.json` with a stubbed resolver returning `cautious` for the fragile §3.3 input:

- 断言 `MemoryManager.retrieve` 返回的 records 不含该 fixture 的 ex-partner record（被 gate 抑制）；
- 断言伴随的 `memory_surfacing_verdict` 事件 reason === `"low_emotional_safety"`（**不是** `"low_timing_fit"`）；
- 断言 verdict.scores.emotionalSafetyScore === 0.45；
- 该测试是 §3.3 设计意图被 manager 层自然触发的最小回归。

- assert that records returned by `MemoryManager.retrieve` do not include the fixture's ex-partner record (gate-suppressed);
- assert the accompanying `memory_surfacing_verdict` event has `reason === "low_emotional_safety"` (**not** `"low_timing_fit"`);
- assert `verdict.scores.emotionalSafetyScore === 0.45`;
- this test is the minimal regression that §3.3's design intent is naturally triggered at the manager layer.

### 13.5 Regression Boundaries / 回归边界

- flag-off regression：与 §13.2 第 4 项一致，至少 1 个集成测试断言 `JOI_SURFACING_GATE_ENABLED` 未设或 `!= "true"` 时 retrieve 行为不变。
- Unity / WebSocket exposure regression：至少 1 个测试断言 `memoryUseMode` 不出现在外部可观测 payload 中。
- 不调真实 LLM / TTS / ASR：测试套件 100% 在 vitest 内运行，不依赖任何 provider key。

- Flag-off regression: same as §13.2 step 4; at least one integration test asserts retrieve behavior is unchanged when `JOI_SURFACING_GATE_ENABLED` is unset or `!= "true"`.
- Unity / WebSocket exposure regression: at least one test asserts `memoryUseMode` does not appear in any externally observable payload.
- No real LLM / TTS / ASR calls: the test suite runs 100% inside vitest and does not depend on any provider key.

---

## 14. Frozen Path / Governance Risk

### 14.1 Frozen Paths Likely Touched / 可能触及的 frozen path

GAP-10 实施 PR 预计触碰以下 frozen path，**最终允许清单由 DEC-055 锁定**：

The GAP-10 implementation PR is expected to touch the following frozen paths; the **final allowlist is locked by DEC-055**:

- `src/memory/memoryManager.ts` —— 移除 `buildSurfacingContext` 中的 `"normal"` 硬编码、接入 resolver、扩展 retrieve 入参（如需要）。
- `src/memory/memoryTypes.ts` —— 仅当 resolver 输入 / 输出类型需要在公共类型层暴露时；推荐尽可能在新文件内自定义类型，避免触碰本文件。
- `src/orchestrator/duplexOrchestrator.ts` —— 移除事实 2 的 `"normal"` 硬编码、在 routing-context builder 内调用 resolver；**这是推荐路径**（§8.1 第 5 项），但实施 PR 可决定先只完成 manager 侧并把 orchestrator 侧留给同一 PR 的紧随提交（**不要拆成跨 PR**）。
- 可能新增：`src/memory/memoryUseModeResolver.ts`（或 `src/memory/modeResolver/` 子目录下的一个或两个文件）。

- `src/memory/memoryManager.ts` — remove the `"normal"` hard-code in `buildSurfacingContext`, wire the resolver, and extend retrieve's input shape if necessary.
- `src/memory/memoryTypes.ts` — only if resolver input / output types must be exposed on the public type layer; the preferred approach is to keep types in the new file and avoid touching this file.
- `src/orchestrator/duplexOrchestrator.ts` — remove Fact 2's `"normal"` hard-code and call the resolver inside the routing-context builder; **this is the recommended path** (§8.1 step 5), but the implementation PR may decide to land the manager side first and the orchestrator side in a tightly-following commit of the same PR (**do not split across PRs**).
- Possibly added: `src/memory/memoryUseModeResolver.ts` (or one to two files under `src/memory/modeResolver/`).

### 14.2 New DEC Required / 新 DEC 必需

- 实施 PR **必须创建 DEC-055**（建议名 `DEC-055_GAP-10_MEMORY_USE_MODE_DYNAMIC_WIRING`）。
- DEC-055 在 `scripts/gate/frozen-exceptions/` 下对应的 allowlist 文件**必须显式列出** §14.1 中实际被触碰的文件（不要预先把所有候选都加进去；只列实际需要的）。
- **不复用** DEC-053（GAP-09 surfacing gate）与 DEC-054（GAP-09 orchestrator emitter filter）：它们的授权语义被限定在 GAP-09 实施期，GAP-10 是独立工作，不在它们的范围之内。
- **不退役** DEC-053 / DEC-054：DEC-053 / DEC-054 的退役由后续单独 governance commit 处理，独立于 GAP-10 实施 PR。

- The implementation PR **must create DEC-055** (suggested name `DEC-055_GAP-10_MEMORY_USE_MODE_DYNAMIC_WIRING`).
- DEC-055's corresponding allowlist file under `scripts/gate/frozen-exceptions/` **must explicitly list** the files in §14.1 that are actually touched (do not preemptively add all candidates; list only what is needed).
- **No reuse** of DEC-053 (GAP-09 surfacing gate) or DEC-054 (GAP-09 orchestrator emitter filter): their authorization scope is bounded to the GAP-09 implementation window; GAP-10 is independent work outside their scope.
- **No retirement** of DEC-053 / DEC-054: their retirement is handled by a separate governance commit, independent of GAP-10's implementation PR.

### 14.3 Stop-and-Ask Boundary / 停止并请求 owner 决策的边界

实施 PR 若发现 §14.1 之外的 frozen path 必须触碰（如 `src/routing/*`、`src/safety/*`、`src/types.ts`、`src/websocket/*`、`src/avatar/*`），**必须停止并请求 owner 决策**，不得自行扩 DEC-055 allowlist 或自行新增 DEC。

If the implementation PR finds that frozen paths outside §14.1 must be touched (e.g. `src/routing/*`, `src/safety/*`, `src/types.ts`, `src/websocket/*`, `src/avatar/*`), it **must stop and request owner decision**; it must not expand DEC-055's allowlist or create new DECs unilaterally.

---

## 15. Non-goals / 非目标

为避免 scope creep，本节显式列出 GAP-10 **不做**的事：

To prevent scope creep, this section explicitly lists what GAP-10 **does not do**:

- **不实现** `memory_misuse_count` runtime emitter（GAP-11 范围）。
- **不实现** `memory_misuse_count`（指标本身）。
- **不调** GAP-09 阈值（三条 0.5 阈值不变）。
- **不做** v1 启发式 / 短语列表的 calibration（calibration 仍延后）。
- **不开启 production**：`JOI_SURFACING_GATE_ENABLED` 默认仍 `false`。
- **不跑 pilot**（GAP-10 实施 PR 不依赖 pilot 验证）。
- **不调** provider（LLM / TTS / ASR 一次都不调）。
- **不改** Unity-facing contract。
- **不改** `src/types.ts`。
- **不新增** `ServerMessage`。
- **不暴露** `memoryUseMode` 到 WebSocket envelope。
- **不处理** Walla WEM 未追踪文件（独立任务）。
- **不退役** DEC-053 / DEC-054。
- **不复用** DEC-053 / DEC-054。
- **不写** official measurement / Round-2A complete 等结论性陈述。
- **不修改** Docs/27 / Docs/28 / Docs/35（GAP-10 完成时再单独 docs commit 更新 Doc 28 GAP-10 状态、Doc 36 §10 change log；本备忘录本身不做这些）。

- **No** `memory_misuse_count` runtime emitter (GAP-11 scope).
- **No** `memory_misuse_count` metric.
- **No** retuning of GAP-09 thresholds (the three 0.5 thresholds stay).
- **No** calibration of v1 heuristics / phrase lists (calibration remains deferred).
- **No** production enablement: `JOI_SURFACING_GATE_ENABLED` remains `false` by default.
- **No** pilot run (the GAP-10 implementation PR does not depend on pilot verification).
- **No** provider calls (no LLM / TTS / ASR call at all).
- **No** Unity-facing contract change.
- **No** `src/types.ts` change.
- **No** new `ServerMessage`.
- **No** exposure of `memoryUseMode` to the WebSocket envelope.
- **No** Walla WEM untracked-file handling (separate task).
- **No** retirement of DEC-053 / DEC-054.
- **No** reuse of DEC-053 / DEC-054.
- **No** official-measurement / Round-2A-completion conclusions.
- **No** modification of Docs/27 / Docs/28 / Docs/35 (a separate docs commit at GAP-10 completion will update Doc 28's GAP-10 status and Doc 36 §10 change log; this memo itself does none of that).

---

## 16. Open Questions / 待 owner 决策

下述问题在本备忘录中**有意未锁定**，留待 owner 在 implementation PR 启动前决策。每条都附本备忘录的初步倾向，但**不构成 implementation decision**。

The questions below are **deliberately not locked** in this memo, to be decided by the owner before the implementation PR begins. Each carries this memo's preliminary leaning, but **none constitutes an implementation decision**.

1. **Resolver 是否作为独立模块？** 本备忘录倾向：是，新建 `src/memory/memoryUseModeResolver.ts`（Design C）。owner 可选：（a）独立模块；（b）作为 `memoryManager.ts` 内部私有 helper；（c）作为 `routing/` 子系统的一部分。

   **Should the resolver be an independent module?** This memo leans yes — a new `src/memory/memoryUseModeResolver.ts` (Design C). Owner may choose: (a) independent module; (b) a private helper inside `memoryManager.ts`; (c) a part of the `routing/` subsystem.

2. **Orchestrator 是否在 GAP-10 实施 PR 中一次性触碰？** 本备忘录倾向：是 —— 在同一 PR 内同时移除 manager 与 orchestrator 两处硬编码，避免长期不一致（§8.1 第 5 项）。owner 可选：（a）同 PR 完成；（b）GAP-10 仅完成 manager 侧，orchestrator 侧留待后续票（**这会让事实 2 的硬编码与 manager 侧 resolver 输出在某段时间内不一致**，需要在 Doc 28 GAP-10 卡片中显式记录）。

   **Should the orchestrator be touched in the same PR?** This memo leans yes — removing both manager-side and orchestrator-side hard-codes in the same PR to avoid prolonged inconsistency (§8.1 step 5). Owner may choose: (a) same PR; (b) GAP-10 closes only the manager side, leaving the orchestrator side to a later ticket (**this leaves Fact 2's hard-code and the manager-side resolver output inconsistent for a period**, which must be explicitly recorded on Doc 28's GAP-10 card).

3. **Current affect label / intensity 从哪里来？** 本备忘录倾向：v1 由 resolver 内部从 `routing.runProfile` / `routing.riskLevel` / `recentAffectWindow` 复合近似；不在 GAP-10 范围内自建 affect classifier。owner 可选：（a）此路径；（b）GAP-10 仅消费 routing 字段，affect 槽位留 undefined；（c）等待专门的 affect classifier 票落地后再启动 GAP-10。

   **Where do current affect label / intensity come from?** This memo leans v1 — let the resolver compose them internally from `routing.runProfile` / `routing.riskLevel` / `recentAffectWindow`; do not build an affect classifier inside GAP-10. Owner may choose: (a) this path; (b) GAP-10 only consumes routing fields and leaves affect slots undefined; (c) wait for a dedicated affect-classifier ticket to land before starting GAP-10.

4. **Fragile user text 是否先用 heuristic？** 本备忘录倾向：是 —— v1 由 resolver 内部使用显式列出的中文短语 heuristic（§5.2）。owner 可选：（a）使用 v1 heuristic；（b）GAP-10 不引入 text-based fragility 信号，仅依赖 routing / affect window 字段；（c）等待专门的 fragility classifier 票。

   **Should fragile user text use a heuristic first?** This memo leans yes — v1 uses an explicit Chinese-phrase heuristic listed inside the resolver (§5.2). Owner may choose: (a) use the v1 heuristic; (b) GAP-10 introduces no text-based fragility signal and relies only on routing / affect-window fields; (c) wait for a dedicated fragility-classifier ticket.

5. **`firewalled` 的触发条件是否仅保留给 safety boundary？** 本备忘录倾向：是 —— `firewalled` 仅在 `routing.riskLevel` / `routing.riskMode` 升级到 safety 阈值或显式 `consent === "refuse"` 时触发，非 safety 信号即使 affect intensity 极高也只能停在 `cautious`（§4.3）。owner 可选：（a）严格 safety-bounded；（b）允许非 safety 信号在某些组合条件下升级到 `firewalled`（这会污染 safety 语义，本备忘录不推荐）。

   **Should `firewalled` triggering be strictly safety-bounded?** This memo leans yes — `firewalled` fires only on `routing.riskLevel` / `routing.riskMode` reaching the safety threshold or explicit `consent === "refuse"`; non-safety inputs cap at `cautious` even at very high affect intensity (§4.3). Owner may choose: (a) strict safety-bounded; (b) allow non-safety inputs to escalate to `firewalled` under composite conditions (which pollutes safety semantics; this memo does not recommend it).

6. **是否需要专门的 feature flag？** 本备忘录倾向：否 —— GAP-10 不引入新 flag。`JOI_SURFACING_GATE_ENABLED` 仍是唯一 gating；flag-off 时 resolver 不影响 retrieve 行为。owner 可选：（a）无 flag；（b）引入额外 flag（如 `JOI_MEMORY_USE_MODE_RESOLVER_ENABLED`）实现"resolver 落地但默认关闭，保留更细粒度回退"。本备忘录的倾向（a）的代价是回退路径只能 revert commit；（b）的代价是新增 env 表面与配置复杂度。

   **Is a dedicated feature flag needed?** This memo leans no — GAP-10 introduces no new flag. `JOI_SURFACING_GATE_ENABLED` remains the only gate; with the flag off, the resolver does not affect retrieve behavior. Owner may choose: (a) no new flag; (b) add a flag (e.g. `JOI_MEMORY_USE_MODE_RESOLVER_ENABLED`) so the resolver lands but defaults off, preserving finer-grained rollback. (a) pays in "rollback = revert commit"; (b) pays in additional env surface and configuration complexity.

7. **是否先做 cautious-first，但在同一个 implementation 中保留 firewalled seam？** 本备忘录倾向：是 —— `firewalled` 触发器在 v1 中仅由 safety state 直接读取，`cautious` 是主要新增可达分支；seam 保留意味着 `firewalled` 分支在 resolver 与 firewall 中都存在，但 trigger 端在 GAP-10 v1 范围内只接 routing safety 字段，不接非 safety 复合条件。owner 可选：（a）此路径；（b）`firewalled` 完全延后，GAP-10 中 resolver 不输出 `firewalled`（这会让 `firewalled` 永远只能由 firewall 单测覆盖，不推荐）。

   **Should "cautious-first" land in one implementation while keeping the `firewalled` seam?** This memo leans yes — in v1, the `firewalled` trigger reads only safety state directly; `cautious` is the primary newly reachable branch; the seam means the `firewalled` branch exists in both resolver and firewall, but its trigger in GAP-10 v1 only consumes routing safety fields, not non-safety composite conditions. Owner may choose: (a) this path; (b) `firewalled` is deferred entirely and the resolver never returns `firewalled` in GAP-10 (which leaves `firewalled` covered only by firewall unit tests; not recommended).

8. **GAP-10 后是否立刻重跑 Round-2A qualitative observation？** 本备忘录倾向：是 —— 与 GAP-08 / GAP-09 后的 Round-2A qualitative observation 对称，再跑一次以验证 §3.3 fragile input 是否真的稳定触发 `cautious`、verdict.reason 是否真的稳定落在 `low_emotional_safety`。该 observation **仍是 qualitative**，不构成 official measurement，也不等于 Scenario 3.3 passed。owner 可选：（a）立刻重跑；（b）推迟到 GAP-11 落地后一次性观察；（c）跳过 observation，由实施 PR 的测试套件覆盖。

   **Should Round-2A qualitative observation be re-run immediately after GAP-10?** This memo leans yes — symmetric with the post-GAP-08 / post-GAP-09 Round-2A qualitative observation, re-run once to verify that §3.3's fragile input genuinely triggers `cautious` stably and that `verdict.reason` genuinely lands on `low_emotional_safety` stably. The observation **remains qualitative**, does not constitute an official measurement, and does not equal Scenario 3.3 passed. Owner may choose: (a) re-run immediately; (b) defer to a single observation after GAP-11 lands; (c) skip the observation and rely on the implementation PR's test suite.

---

## 17. Change Log / 变更记录

本节记录本文档的版本变更。每次 v 号升级须附本节一行新条目，说明变更内容、原因、涉及章节。版本号规则：v0.x 为非冻结草案；v1.0 为"实施 PR 采纳本文档作为设计依据"后的定版；v1.x 为实施期间的增补。

This section records version changes for this document. Every version bump requires a new row here describing what changed, why, and which sections were affected. Numbering convention: v0.x for non-frozen drafts; v1.0 once an implementation PR adopts this memo as its design basis; v1.x for amendments during implementation.

| Date | Version | Change |
| --- | --- | --- |
| 2026-05-18 | v0.3 | Cross-reference update only — GAP-11 v1 implementation under DEC-056 + Doc 38 v0.1 has now landed and consumes `MemoryUseMode` strictly as a read-only correlation signal in its telemetry events. GAP-11 does NOT modify `src/memory/memoryUseModeResolver.ts`; does NOT change `cautious` / `firewalled` triggers; does NOT change GAP-09 thresholds, score combination, or reason priority; does NOT replace `RoutingContext.memoryUseMode`'s literal default (the v1 boundary recorded in v0.2 carries forward). The resolver decision (`mode` / `reason` / `inputsObserved`) is forwarded into `MemoryTelemetryEvent.memoryUseMode` / `memoryUseModeReason` / `inputsObserved` for in-process auditability only — never serialized to `src/types.ts`, `ServerMessage`, the WebSocket envelope, or any Unity-facing channel. DEC-055 is NOT retired by this entry; DEC-056 is a separate, scoped exception that strictly does NOT reuse DEC-055 (Doc 38 §13 / DECISION_LOG DEC-056). v0.2 implementation outcome stands; this entry adds no new code, no test, no fixture, and no design change. Sections affected: §11 (Relation to GAP-11) is now superseded by Doc 38; §14 frozen-path stop-and-ask boundary respected by DEC-056 (no new path required for GAP-10 itself); §15 non-goals continue to hold. Doc 36 remains non-frozen and read-only. |
| 2026-05-17 | v0.2 | Implementation landed in a single full-scope commit under DEC-055. Adopts this memo as design basis: Design C dedicated `MemoryUseModeResolver` becomes `src/memory/memoryUseModeResolver.ts`; `MemoryManager.buildSurfacingContext` no longer hard-codes `memoryUseMode: "normal"`; per-record `MemoryUseMode` decisions feed GAP-09 `MemoryFirewall.surfacingCheck` through per-record `SurfacingContext`; `MemoryQuery.runtimeContext` slot added inside `src/memory/memoryTypes.ts` to forward runtime-internal signals from the orchestrator; `DuplexOrchestrator.buildMemoryContext` now forwards the live turn's `userText` (plus `SessionState.safetyFallbackState` when available) into `MemoryManager.retrieveForLLM(..., runtimeContext)`. GAP-10 narrow fix to the `lastAccessedAt` re-stamp side-effect: `MemoryManager.retrieve` pre-access snapshot via the existing non-mutating `getAll(...)` accessor restored to a shallow clone before `surfacingCheck`, with `src/memory/workingMemory.ts` / `episodicMemory.ts` / `profileMemory.ts` unchanged and GAP-09 thresholds / score combination / reason priority unchanged. Tests landed: `tests/memory/memoryUseModeResolver.test.ts` (25 cases, resolver unit), `tests/memory/memoryUseModeIntegration.test.ts` (12 cases, MemoryManager integration including the GAP-10 primary assertion that a Doc 27 §3.3 fixture-like record + default resolver + fragile current-turn text → `low_emotional_safety`), `tests/orchestrator/memoryUseModeWiring.test.ts` (5 cases, orchestrator seam negative-exposure regression + smoke). Boundary preserved: `src/types.ts`, `src/providers/interfaces.ts`, `src/contracts/**`, `src/routing/**`, `src/duplex/**`, `src/emotion/**`, `src/safety/**` not modified; no new `ServerMessage` field; no envelope event added; `memoryUseMode` does NOT leave the in-process call boundary; `memory_surfacing_verdict` remains internal-only and the D.4.5 filter in `DuplexOrchestrator.emitEvent` is regression-tested by the orchestrator seam suite. v1 limitations carried forward (affect label / intensity not yet wired at the orchestrator; `firewalled` requires safety-state signals not yet fully routed; 12 fragile-text anchors uncalibrated; `RoutingContext.memoryUseMode` literal left at `"normal"` because `src/routing/**` is out of DEC-055 allowlist and currently has no consumer reading the field). DEC-053 / DEC-054 NOT retired by this commit. GAP-11 (`memory_misuse_count` runtime emitter) remains OPEN. This commit does NOT mark Doc 27 §3.3 as passed; does NOT mark Round-2A as completed; does NOT execute official measurement; does NOT collect §3.3 TTS / LLM output; does NOT enable the surfacing gate in production (`JOI_SURFACING_GATE_ENABLED` default `false` unchanged). Sections affected: §0 metadata header should note v0.2 adoption; §7 preliminary recommendation upgraded to landed architecture; §8 readiness now reflects implementation outcome; §13 testing strategy fulfilled (cases listed); §14 frozen-path use authorized by DEC-055 (allowlist exhausted at `src/memory/memoryTypes.ts` / `src/memory/memoryManager.ts` / `src/memory/memoryUseModeResolver.ts` / `src/orchestrator/duplexOrchestrator.ts`); §15 non-goals upheld; §16 open questions remain open and continue to be tracked. Doc 36 remains non-frozen and read-only as a design reference. |
| 2026-05-17 | v0.1 | Initial draft for review. No code written. No frozen-path authorization requested. No DEC created. No retirement of DEC-053 / DEC-054. No GAP-11 work. No Walla WEM handling. No pilot run. No provider calls. Bilingual: Chinese-first paragraph followed by English-corresponding paragraph throughout. Sections covered: §0 metadata with Layer Positioning preview; §1 Layer Positioning (HIMO Core Runtime, Joi product impact, out-of-scope); §2 Problem Statement with the Round-2A qualitative-observation result of 2026-05-17 (§3.3 suppressed via `low_timing_fit`, not `low_emotional_safety`); §3 Current Evidence with seven facts verified against HEAD `f540a62` and cited at file + line; §4 target `MemoryUseMode` semantics for `normal` / `cautious` / `firewalled` including candidate triggers, effect on `surfacingCheck`, meaning for Doc 27 §3.3, and per-mode misuse boundary; §5 candidate input signals classified as available / partially-available / missing-or-future-wired with per-record-vs-per-turn note; §6 three candidate designs A / B / C with §6.4 comparison table; §7 preliminary recommendation locked to Design C with explicit constraint list (no `src/types.ts`, no Unity-facing contract change, no `ServerMessage`, no WebSocket envelope exposure, no flag flip, `firewalled` seam preserved without non-safety triggers); §8 Full-Scope Implementation Readiness (explicitly NOT "Minimal Implementation Plan" per owner instruction) with one-shot scope (10 steps), one-shot completion criteria, governance requirements (DEC-055 mandatory, no reuse of DEC-053/054, no retirement), and stop conditions; §9 interface boundary including explicit interaction with Fact 5 (`missing_signal_fail_safe` manager-layer unreachability intentionally not fixed by GAP-10); §10 relation to GAP-09 (GAP-09 unchanged, thresholds unchanged, calibration deferred); §11 relation to GAP-11 (mode correlation signal provided; GAP-11 still separately designed); §12 Doc 27 §3.3 impact with explicit non-claim "does not equal §3.3 passed"; §13 testing strategy (resolver unit / manager integration / orchestrator seam / Doc 27 §3.3 fixture-based qualitative / flag-off regression / Unity-WebSocket exposure regression / no real LLM-TTS-ASR); §14 frozen-path candidates with DEC-055 mandate and stop-and-ask boundary; §15 non-goals; §16 open questions Q1–Q8 with explicit preliminary leanings; §17 this change log. Doc 36 itself is non-frozen and read-only. |

---

*End of document.*
