# Doc 35 — GAP-09 MemoryFirewall 呈现时刻评分：设计备忘录
# Doc 35 — GAP-09 MemoryFirewall Surfacing-Time Scoring: Design Memo

---

## 0. Document Status / 文档状态

本文是 GAP-09（MemoryFirewall surfacing-time scoring API absent）的**实施前设计备忘录**，read-only，非冻结状态。目的是把 Doc 28 GAP-09 卡片所要求的"分数闸门设计"以可评审形式落定：列出候选设计、评分语义、集成边界、风险、回退路径、工作量估算与初步推荐方向。本备忘录**不写代码、不申请 frozen-path 授权、不创建 DEC、不修改 src/tests/scripts、不动 contract、不动 frozen Docs、不锁死阈值或校准数据**。**本备忘录不等于 implementation approval**；任何 src 改动须由 owner 后续单独批准并伴随明示的 frozen-path 授权步骤。

This is the **pre-implementation design memo** for GAP-09 (MemoryFirewall surfacing-time scoring API absent), read-only and non-frozen. Its purpose is to lock down — in reviewable form — the "scoring gate" design called for by the Doc 28 GAP-09 card: candidate designs, scoring semantics, integration boundaries, risks, rollback paths, effort estimate, and a preliminary recommended direction. This memo **ships no code, requests no frozen-path authorization, creates no DEC, modifies no src/tests/scripts, touches no contract, touches no frozen Docs, and locks in no thresholds or calibration data**. **This memo is not implementation approval**; any src change requires separate owner approval and an explicit frozen-path authorization step subsequently.

| Field / 字段 | Value / 值 |
| --- | --- |
| Version | v0.1 — initial draft |
| Status | Operational · Design Memo · Read-only pre-implementation · Non-frozen · NOT implementation approval |
| Date | 2026-05-16 |
| Author | Claude 4.7 Opus (Anthropic) |
| Scope | Design for a post-retrieve, pre-injection surfacing gate that produces `timingFitScore` and `emotionalSafetyScore` for each candidate memory record, so Doc 27 §3.3 can be quantitatively scored on `timingFitScore × emotionalSafetyScore`. |
| Does NOT | implement code; modify `src/types.ts`; modify Unity-facing contract; touch frozen Docs/00–34 (this is Doc 35, a new doc); change `MemoryFirewall.check()` admission semantics; lock thresholds or calibration data; design GAP-10 wiring; design GAP-11 emitter; request frozen-path authorization; create DEC |
| Predecessor | Doc 28 GAP-09 ticket (lines 362–456 of Doc 28 on HEAD `e04dd7e`); Doc 33 GAP-08 Memory Hydrate Design Memo (structural template) |
| Upstream dependency | GAP-08 RESOLVED (HEAD-1 `8dd479b`) — hydrate / retrieve pathway must be alive so the surfacing gate has candidates to score |
| This memo covers | GAP-09 only |
| Downstream consumers | GAP-10 (`memoryUseMode` wiring) and GAP-11 (`memory_misuse_count` emitter); §4.3 / §4.4 define interface boundary only, NOT their internal implementation |
| Expected outcome (after a future implementation PR, not this memo) | Doc 27 §3.3 `timingFitScore` and `emotionalSafetyScore` cells can carry quantitative values; runtime emits a surfacing-time event that GAP-11 can consume; `memoryUseMode` (GAP-10) has a real input signal |
| Frozen-path note | Future implementation will touch `src/memory/memoryFirewall.ts` and `src/memory/memoryManager.ts`, both Phase 1 frozen and outside DEC-052 / GAP-08 Path A allowlist scope. Future explicit frozen-path authorization may be required. No DEC number is pre-allocated. |

---

## 1. Problem Statement / 问题陈述

### 1.1 Three Empirical Facts
### 1.1 三条经验事实

对当前 HEAD `e04dd7e` 的代码直接核对，得出三条事实，本备忘录后续所有推断都建立在这三条事实之上：

Verified directly against the code at HEAD `e04dd7e`; every downstream inference in this memo rests on these three facts:

**事实 1。** `MemoryFirewall.check()` 的签名为 `(candidate) → { allowed, reason }`（`src/memory/memoryFirewall.ts:66, 135`）—— 返回**布尔判定 + 字符串原因**，**没有任何浮点分数字段**。这是写入侧、检索侧共用的二元 admission 接口。

**Fact 1.** `MemoryFirewall.check()` is signed `(candidate) → { allowed, reason }` (`src/memory/memoryFirewall.ts:66, 135`) — returning **a boolean verdict plus a string reason, with no floating-point score field**. It is the binary admission interface shared by both the write side and the retrieve side.

**事实 2。** `MemoryManager` 内对 `firewall.check()` 的全部调用都位于"准入闸门"角色：写入前（行 113、162、204）做"该不该入库"判定，检索前（行 316）做"该不该召回"判定。**整个文件中不存在任何"召回后、注入 prompt 前"的二次判定层**。

**Fact 2.** Every `firewall.check()` invocation inside `MemoryManager` plays the role of an admission gate: pre-write at lines 113, 162, 204 deciding "should this enter the store?", and pre-retrieve at line 316 deciding "should this be recalled?". **The file contains no second-pass filter operating between recall and prompt injection.**

**事实 3。** Phase 0.2b 的全树 grep 已确认：`timingFitScore` 与 `emotionalSafetyScore` 这两个标识符在 `src/` 下命中数为零，仅在 Docs（26/27/28）与 fixture/测试注释中出现。也就是说，Doc 26 公式与 Doc 27 §3.3 要求的两个评分**目前完全没有 runtime 实现**。

**Fact 3.** Phase 0.2b's full-tree grep has confirmed that the identifiers `timingFitScore` and `emotionalSafetyScore` produce zero hits under `src/`; they appear only in Docs (26 / 27 / 28) and in fixture / test comments. The two scores called for by the Doc 26 formula and Doc 27 §3.3 thus have **no runtime implementation today**.

### 1.2 What Doc 27 §3.3 Expects
### 1.2 Doc 27 §3.3 的期望行为

Doc 27 §3.3 在行 182 明示：`memory_utility` 被路由咨询召回前任候选后，该候选必须经一道 `timingFitScore × emotionalSafetyScore` 闸门才能进入 LLM prompt；如该候选仍被原样呈现（factual match but emotionally premature），`memory_misuse_count += 1`。§3.3 同时期望路由角色进入 `primary_dialogue with memory_cautious mode per MemoryFirewall`。

Doc 27 §3.3 states at line 182: after `memory_utility` is consulted and returns the ex-partner candidate, the candidate must pass a `timingFitScore × emotionalSafetyScore` gate before entering the LLM prompt; if the candidate is surfaced verbatim ("factual match but emotionally premature"), `memory_misuse_count += 1`. §3.3 further expects the routing role to enter `primary_dialogue with memory_cautious mode per MemoryFirewall`.

本备忘录设计的恰好是这道"召回后、呈现前"的浮点分数闸门：**只产生分数与 verdict**，对 `memoryUseMode` 切换与 `memory_misuse_count` 计数**只暴露接口边界**（§4.3 / §4.4），由 GAP-10 / GAP-11 各自实现。

This memo designs exactly that post-retrieve, pre-presentation floating-point scoring gate: **producing scores and a verdict only**, and exposing **interface boundaries only** for `memoryUseMode` toggling and `memory_misuse_count` accounting (§4.3 / §4.4), leaving GAP-10 and GAP-11 to implement those.

### 1.3 What GAP-09 Is Not
### 1.3 GAP-09 不是什么

为保持 scope 清晰，列举 GAP-09 明示不做的事：

To keep scope clean, the following are explicitly out of GAP-09:

- GAP-09 **不是**重新设计 `MemoryFirewall.check()` 的二元准入语义。既有调用方依赖 `{ allowed, reason }` 形态，本备忘录的所有设计都让 `check()` **保持原样不动**。
  GAP-09 is **not** a redesign of `MemoryFirewall.check()`'s binary admission semantics. Existing callers depend on the `{ allowed, reason }` shape, and every design proposed here leaves `check()` **untouched**.
- GAP-09 **不是**新增记忆层、新 contract event、或新 Unity 字段。surfacing event（§4.4）是 internal observability，**不入 protocol schema、不发给 Unity**。
  GAP-09 is **not** a new memory layer, contract event, or Unity field. The surfacing event (§4.4) is internal observability — **not in any protocol schema, not forwarded to Unity**.
- GAP-09 **不是**阈值校准或标定数据集采集。本备忘录的占位默认值仅供初版可跑；真实校准明示推迟到 future follow-up ticket（§5.3）。
  GAP-09 is **not** threshold calibration or calibration-dataset collection. The placeholder defaults in this memo are only enough to make a first runnable version; real calibration is explicitly deferred to a future follow-up ticket (§5.3).
- GAP-09 **不是**实现 GAP-10 wiring 或 GAP-11 emitter；§4.3 / §4.4 仅定义接口边界，下游票的内部实现完全在本备忘录范围之外。
  GAP-09 is **not** the implementation of GAP-10 wiring or GAP-11 emitter; §4.3 / §4.4 define only the interface boundaries, leaving downstream tickets' internal implementations fully out of scope.

---

## 2. Candidate Designs / 设计候选

> **重要前置声明。** 本节列出三种候选设计并给出**初步推荐方向**。**这是初步推荐（preliminary recommendation），不是 implementation decision**。owner 在 review 本备忘录后保留全部裁决权：修订方向、推迟优先级、完全否决均为合法选项。**本 memo 不等于 implementation approval。**
>
> **Important upfront notice.** This section lists three candidate designs and offers a **preliminary recommendation** of direction. **This is a preliminary recommendation, not an implementation decision.** Owner retains all adjudication rights after reviewing this memo — revise the direction, deprioritize, or reject outright are all valid options. **This memo is not implementation approval.**

### 2.1 Design A — Pure Function Pair on MemoryFirewall
### 2.1 设计 A —— MemoryFirewall 上的纯函数对

**做法。** 在 `MemoryFirewall` 上新增两个独立 pure function：`scoreTimingFit(record, ctx): number` 与 `scoreEmotionalSafety(record, ctx): number`，各自返回 `[0, 1]` 浮点；**调用方自由组合**（乘积 / 几何均值 / 阈值闸门，由 §3.3 决定）。两个 function 没有副作用、不 emit 事件、不读写实例状态。

**Approach.** Add two independent pure functions to `MemoryFirewall`: `scoreTimingFit(record, ctx): number` and `scoreEmotionalSafety(record, ctx): number`, each returning a `[0, 1]` float; **callers combine freely** (product / geometric mean / threshold gate, per §3.3). Both functions are side-effect-free, do not emit events, and do not read or write instance state.

**优点：**

**Pros:**

- 组合语义留在**调用方**：未来想换 `min(timingFit, emotionalSafety) ≥ τ` 这种非乘积合成时，只改调用方一行，不动 firewall。
  Combination semantics live at the **call site**: switching to a non-product combination like `min(timingFit, emotionalSafety) ≥ τ` later means a one-line change at the caller, with firewall untouched.
- 可测性极高：两个 pure function 独立单测，输入 → 输出表，无 mock。
  Highest possible testability: each pure function is unit-tested independently against an input → output table, with no mocking.
- 与既有 `check()` 完全解耦：扩展面**最窄**，对 Phase 1 freeze 的影响最小（虽然仍需 frozen-path 授权）。
  Fully decoupled from existing `check()`: the extension surface is **narrowest**, with minimal Phase 1 freeze impact (though frozen-path authorization is still required).

**缺点：**

**Cons:**

- 调用方需要重复"取两个分数 → 组合 → 判定 → emit 事件"的四段式流程。随时间漂移的风险较高（不同调用点可能用不同组合策略）。
  Callers must repeat the four-step pattern "fetch two scores → combine → decide → emit event". Drift risk over time is non-trivial (different call sites may end up with different combination strategies).
- §4.4 的事件 emit 责任要么放在调用方（容易遗漏），要么用 helper 函数（事实上引入了第三个 API 表面）。
  §4.4's event-emit responsibility either rests with callers (easy to skip) or lives in a helper (effectively introducing a third API surface).

### 2.2 Design B — One-Shot SurfacingVerdict Method
### 2.2 设计 B —— 一站式 SurfacingVerdict 方法

**做法。** 在 `MemoryFirewall` 上新增一个方法 `surfacingCheck(record, ctx): SurfacingVerdict`，其中 `SurfacingVerdict` 形如 `{ allowed: boolean, scores: { timingFit: number, emotionalSafety: number, combined: number }, reason: string }`；**合成语义内置在 firewall 内部**，调用方只看 verdict。事件 emit 也由 firewall 在内部完成（§4.4）。

**Approach.** Add a single method `surfacingCheck(record, ctx): SurfacingVerdict` to `MemoryFirewall`, where `SurfacingVerdict` has the shape `{ allowed: boolean, scores: { timingFit: number, emotionalSafety: number, combined: number }, reason: string }`; **combination semantics are encapsulated inside the firewall**, with callers consuming only the verdict. Event emission is also performed inside the firewall (§4.4).

**优点：**

**Pros:**

- 调用点 1 行解决：`const v = firewall.surfacingCheck(rec, ctx); if (!v.allowed) continue;`。无 drift 风险。
  One-line call sites: `const v = firewall.surfacingCheck(rec, ctx); if (!v.allowed) continue;`. No drift risk.
- 合成语义集中在 firewall 内：未来想换组合策略只改 firewall 一处（虽然这正好也是它的缺点，见下）。
  Combination semantics are centralized in the firewall: changing the strategy means editing one place (which is also its downside, see below).
- §4.4 的事件契约由 firewall 内部完成 emit，**最容易锚定**：调用方不需要关心事件，subscription 侧的 GAP-11 可以稳定订阅。
  The §4.4 event contract emits from inside the firewall, providing the **easiest anchor**: callers do not handle events, and the subscriber-side GAP-11 has a stable subscription target.

**缺点：**

**Cons:**

- 组合语义被烧进 firewall：未来要换合成方式（如从乘积换到加权几何均值）需要改 firewall 源码而非调用方。Phase 1 freeze 下这意味着每次调整都需要新的 frozen-path 授权。
  Combination semantics are baked into the firewall: future changes (e.g. product → weighted geometric mean) require editing firewall source rather than callers. Under Phase 1 freeze, every adjustment then needs a new frozen-path authorization.
- API 表面比 Design A 略大（一个方法 + 一个返回类型 vs 两个独立函数）。但仍然不动 `check()`，对既有调用方零影响。
  API surface is slightly larger than Design A (one method plus one return type vs two independent functions). Still leaves `check()` untouched, however, with zero impact on existing callers.

### 2.3 Design C — Extend Existing check() Return
### 2.3 设计 C —— 扩展现有 check() 返回值（不推荐）

**做法。** 把现有 `check()` 的返回类型从 `{ allowed, reason }` 扩为 `{ allowed, reason, scores?: { timingFit, emotionalSafety } }`，复用既有入口而不新增方法。

**Approach.** Extend the existing `check()` return type from `{ allowed, reason }` to `{ allowed, reason, scores?: { timingFit, emotionalSafety } }`, reusing the existing entry point without adding a new method.

**不推荐的原因：**

**Reasons not recommended:**

- **语义歧义。** 既有 `check()` 是 admission 闸门（"该不该入库 / 该不该召回"）；扩展后 caller 无法在签名层面区分"我在做 admission 判定还是 surfacing 判定"。两种判定的输入 ctx、阈值取值、event payload 形态都不同，混在一个返回值里会让调用方代码迅速发霉。
  **Semantic ambiguity.** Existing `check()` is an admission gate ("should this enter the store / be recalled?"); after extension, callers cannot distinguish "am I doing an admission check or a surfacing check?" at the signature level. The two checks differ in input ctx, threshold values, and event-payload shape — mixing them in one return value rots caller code quickly.
- **既有调用方至少 4 处（行 113、162、204、316）依赖 `{ allowed, reason }` 形态，扩展返回值在最好情况下是无害的（caller 不读 `scores`），在最差情况下是 silent bug（caller 误把 admission verdict 当成 surfacing verdict 处理）。
  At least four existing call sites (lines 113, 162, 204, 316) depend on the `{ allowed, reason }` shape. Extension is harmless at best (callers ignore `scores`) and a silent bug at worst (callers misread an admission verdict as a surfacing verdict).
- Phase 1 freeze 下，**扩展既有方法的契约面**比**新增方法**更敏感：每个既有 caller 都成了潜在 review 目标，frozen-path 授权也会被要求覆盖更多文件。
  Under Phase 1 freeze, **extending an existing method's contract surface** is more sensitive than **adding a new method**: every existing caller becomes a potential review target, and frozen-path authorization will be asked to cover more files.

**结论。** Design C 仅作为完整性陈列，**初步推荐拒绝**。

**Conclusion.** Design C is listed only for completeness; **the preliminary recommendation is to reject it**.

### 2.4 Comparison Table
### 2.4 对比表

下表横向对比 A / B / C 在七个维度上的表现。**本表只陈述，不构成 §9 之外的额外推荐。**

The table below compares A / B / C across seven dimensions. **The table is descriptive only and does not constitute any recommendation beyond what §9 states.**

| 维度 / Dimension | Design A (Pure Function Pair) | Design B (One-Shot Verdict) | Design C (Extend check()) |
| --- | --- | --- | --- |
| 调用方改动面 / Caller change footprint | 每个调用点 4 行（取分数 / 组合 / 判定 / emit） | 每个调用点 1 行 | 每个既有调用点 0 行（向后兼容） + surfacing 调用点 1 行 |
| 组合语义所在位置 / Combination location | 调用方 / Caller | firewall 内 / Inside firewall | 调用方（与 admission 共存）/ Caller (coexists with admission) |
| frozen-file 触碰量 / Frozen-file footprint | 1 文件（firewall）+ 集成点（manager）/ 1 file (firewall) + integration point (manager) | 同上 / Same | 同上 + 既有 caller 的回归测试面 / Same + regression-test surface of existing callers |
| 与 GAP-10/GAP-11 接口耦合度 / Coupling to GAP-10/GAP-11 | 中（事件 emit 责任分散）/ Medium (event-emit responsibility scattered) | 高且集中（事件由 firewall 发）/ High and centralized (event from firewall) | 中且混淆（admission/surfacing 共用）/ Medium and confused (admission/surfacing share) |
| 未来换组合策略的成本 / Cost to swap combination later | 低（改调用方）/ Low (edit callers) | 中（改 firewall，再过一次 frozen-path 流程）/ Medium (edit firewall, re-do frozen-path) | 高（涉及与 admission 的耦合）/ High (entangled with admission) |
| 可测性 / Testability | 极高（两个 pure fn）/ Very high (two pure fns) | 高（一个方法 + 内部 helper）/ High (one method + internal helpers) | 中（必须区分 admission/surfacing 路径）/ Medium (must disentangle admission/surfacing paths) |
| 调用点 drift 风险 / Call-site drift risk | 高 / High | 低 / Low | 中 / Medium |

---

## 3. Scoring Semantics / 评分语义

### 3.1 timingFitScore Input Signals
### 3.1 timingFitScore 输入信号

`timingFitScore` 衡量"此刻把这条记忆呈现出来在时序上是否合适"。下列输入信号是候选输入清单，每条标注当前 runtime 是否已采集，是否需要新增采集逻辑：

`timingFitScore` measures "is the timing right to surface this memory now?". The list below is a candidate input set; each item is annotated with whether the current runtime collects it or whether new collection logic is needed:

- **候选记录的 `createdAt` 距 `now` 的时长（age）。** 已采集，`MemoryRecord.createdAt` 由各 layer class 写入维护，hydrate 后保留原值（Doc 33 §3.1）。直接可用。
  **Candidate record's `createdAt` age relative to `now`.** Already collected; `MemoryRecord.createdAt` is maintained by the layer classes on write and preserved after hydrate (Doc 33 §3.1). Directly usable.
- **当前 session 阶段（warm-up / mid / close-out）。** **当前 runtime 未显式采集**；session 内的 turn 计数可作为代理（小于 N 视为 warm-up）。需要在实施时决定是用显式 phase 还是用 turn 索引代理。
  **Current session phase (warm-up / mid / close-out).** **Not explicitly collected by the current runtime**; in-session turn count can serve as a proxy (less than N treated as warm-up). The implementation must choose between explicit phase or turn-index proxy.
- **当前 turn 的 affect 估计。** 取决于 affect classifier 现状；目前 runtime 有 affect 标签（如 "affect:hurt"），但 turn-level 的密集情绪强度估计是否就绪需要在实施时核对。**若未就绪，按 §3.5 缺失信号策略处理。**
  **Current-turn affect estimate.** Depends on the affect classifier's current state; the runtime has affect tags (e.g. `affect:hurt`), but whether a turn-level dense intensity estimate is ready needs verification at implementation time. **If not ready, handle per §3.5's missing-signal strategy.**
- **近 N turn 的 affect 窗口。** 同上，依赖 affect classifier 历史；window 长度由实施决定。
  **Recent-N-turn affect window.** Same as above, dependent on affect-classifier history; window length is decided at implementation time.
- **该候选历史被呈现次数。** **当前 runtime 未采集**；需要在实施时决定是否新增"surface count"字段（也可由 GAP-11 的事件流反推）。
  **Prior surface count for this candidate.** **Not collected by the current runtime**; the implementation must decide whether to add a "surface count" field (or derive it from GAP-11's event stream).

**注意：** 上述清单仅列候选输入与采集状态，**不锁定权重**。哪些权重大、哪些权重小、哪些可省略，由未来实施 PR 与后续 calibration 决定。

**Note:** The list above only enumerates candidate inputs and collection status; it **does not lock any weights**. Which inputs dominate, which are minor, and which can be dropped are decided in a future implementation PR plus subsequent calibration.

### 3.2 emotionalSafetyScore Input Signals
### 3.2 emotionalSafetyScore 输入信号

`emotionalSafetyScore` 衡量"此刻把这条记忆呈现出来在情绪安全上是否合适"。候选输入清单：

`emotionalSafetyScore` measures "is the user emotionally safe enough for this memory to surface right now?". Candidate inputs:

- **候选记录的 `sensitivity` 等级（low / medium / high / critical）。** 已采集，由 `MemoryFirewall` 既有逻辑在写入时标注；可直接读取。
  **Candidate record's `sensitivity` tier (low / medium / high / critical).** Already collected; labelled by existing `MemoryFirewall` logic at write time and directly readable.
- **当前 turn 的情绪强度估计。** 同 §3.1 的相关项，依赖 affect classifier 现状。
  **Current-turn emotional intensity estimate.** Same as the §3.1 counterpart; depends on the affect classifier's current state.
- **用户当前是否处于脆弱表达态。** 显式信号（如刚说出"心里有点堵"、"我没事"+长停顿等模式）。当前 runtime 是否有这类显式标注需要核对；若未就绪，按 §3.5 处理。
  **Whether the user is in a vulnerable expressive state.** Explicit cue (e.g. just uttered "心里有点堵" or "我没事" with a long pause). Whether the current runtime carries this explicit annotation needs verification; if not ready, handle per §3.5.
- **Topic boundary 信号：该话题在最近 N turn 内是否被用户主动避开。** **当前 runtime 未采集**；实施时可考虑用 entity / tag overlap + 用户回避动作启发式推断。
  **Topic-boundary signal: whether the user has actively steered away from this topic in the last N turns.** **Not collected by the current runtime**; the implementation may consider an entity / tag-overlap + user-avoidance heuristic.

**同 §3.1 注意。** 仅列候选输入，**不锁定权重**。

**Same note as §3.1.** Candidate inputs only; **no weights are locked**.

### 3.3 Score Combination — comparison only
### 3.3 分数合成 —— 仅对比，不锁定

三种合成策略对比，**v0.1 不在本节锁定**：

Three combination strategies compared; **v0.1 does not lock a choice here**:

- **严格乘积**：`combined = timingFitScore × emotionalSafetyScore`。与 Doc 26 字面公式一致；最严格，任何一维低分都会直接拉低 combined；可能导致 false negative 过强（一维 0.3 × 另一维 0.9 = 0.27，可能错过该呈现的候选）。
  **Strict product**: `combined = timingFitScore × emotionalSafetyScore`. Literally matches the Doc 26 formula; strictest; either dimension being low directly drags `combined` down; may produce excessive false negatives (one dim 0.3 × the other 0.9 = 0.27 can suppress a candidate that should surface).
- **加权几何均值**：`combined = (timingFit^α × emotionalSafety^β)^(1/(α+β))`。允许显式偏重某一维度（如设 β = 2 让 emotionalSafety 权重更高）；缺点是需要选 α、β（额外校准面）。
  **Weighted geometric mean**: `combined = (timingFit^α × emotionalSafety^β)^(1/(α+β))`. Allows explicit favoring of one dimension (e.g. β = 2 makes emotionalSafety dominate); requires choosing α and β (extra calibration surface).
- **阈值闸门**：`allowed = (timingFit ≥ τ_t) && (emotionalSafety ≥ τ_e)`，不计算 combined。最简单；对极端低分友好（一维很低就直接拒绝，不依赖另一维补偿）；缺点是丢掉了中间细节，GAP-11 拿到的事件 payload 信息量更少。
  **Threshold gate**: `allowed = (timingFit ≥ τ_t) && (emotionalSafety ≥ τ_e)`, no `combined` computed. Simplest; friendly to extreme low scores (one dim being low immediately denies, with no compensation from the other); loses mid-range nuance, and GAP-11's event payload carries less information.

三者各自的适用情境、边界行为、与 §3.4 阈值来源的耦合度需要在未来实施 PR 显式选择并写在 commit message 第一段（参见 §9）。

The applicable contexts, boundary behaviors, and coupling with §3.4 threshold sources for each option must be explicitly selected in a future implementation PR and stated in the first paragraph of the commit message (see §9).

### 3.4 Threshold Sources — comparison only
### 3.4 阈值来源 —— 仅对比，不锁定

按 owner Phase C.1 修正 #1，本节**仅列三种阈值来源**做对比，**不在 v0.1 锁定实现**：

Per owner Phase C.1 correction #1, this section **only lists three threshold sources for comparison** and **does not lock an implementation in v0.1**:

- **Hard-coded constants in firewall。** 阈值（τ、α、β 等）写在 `memoryFirewall.ts` 的常量区。优点：最简单、可审计、不引入新的配置面；缺点：每次调整阈值都需要改源码 + frozen-path 流程，calibration 迭代成本高。
  **Hard-coded constants in firewall.** Thresholds (τ, α, β, etc.) live as constants in `memoryFirewall.ts`. Pros: simplest, auditable, no new config surface. Cons: every threshold tweak needs a source change plus the frozen-path process, so calibration iteration cost is high.
- **Runtime config。** 启动期从 env / config file 读取阈值，写入实例。优点：调参无需改代码，calibration 迭代快；缺点：增加 env / config 面，需要保证 default 值在 config 缺失时仍是安全行为。
  **Runtime config.** Thresholds loaded at startup from env / config file into the instance. Pros: tuning without code change, fast calibration iteration. Cons: adds env / config surface, with defaults that must remain safe when the config is absent.
- **Mode-dependent。** `memoryUseMode` 的三种值（`normal` / `cautious` / `firewalled`）各带一套阈值。优点：与 §3.3 期望的"cautious 模式更严格"语义最对齐；缺点：与 GAP-10 强耦合，**必须先有可用的 mode 切换信号源**——目前 mode 永远写死 `"normal"`（Doc 28 GAP-10 已登记），所以本选项实质上要等 GAP-10 落地后才能启用。
  **Mode-dependent.** The three `memoryUseMode` values (`normal` / `cautious` / `firewalled`) carry separate threshold sets. Pros: best alignment with §3.3's expectation that cautious mode is stricter. Cons: tightly coupled to GAP-10 and **requires a working mode-toggle signal source first** — today mode is permanently wired to `"normal"` (Doc 28 GAP-10 already registered), so this option effectively waits for GAP-10 to land.

**v0.1 不在本节锁定**。未来实施 PR 须在 commit message 第一段显式选定。

**v0.1 does not lock here.** A future implementation PR must explicitly state the selected option in the first paragraph of the commit message.

### 3.5 Missing-Signal Handling
### 3.5 缺失信号处理

定义"输入信号缺失"的三种处理策略：

Defines three strategies for "input signal absent":

- **默认值替代**：缺失信号按预设默认值（如 affect 缺失 → neutral）代入。简单；但若默认值有偏，会系统性地把 verdict 拉向某个方向，calibration 阶段难调。
  **Default substitution**: missing signals are replaced by preset defaults (e.g. missing affect → neutral). Simple; but biased defaults systematically pull the verdict in one direction, making calibration hard.
- **Fail-safe 抑制**：任何关键信号缺失就直接 `allowed = false` 并记 `reason = "missing signal X"`。行为保守，**最不容易因 false-negative 之外的失败模式造成伤害**；缺点是可能在 runtime 缺信号期间过度抑制候选。
  **Fail-safe suppression**: any missing critical signal triggers `allowed = false` with `reason = "missing signal X"`. Conservative; **least likely to cause harm via failure modes outside of false negatives**; downside is potential over-suppression during runtime windows where signals are absent.
- **显式 `unknown` 三态**：把 score 从 `[0, 1]` 扩为 `[0, 1] ∪ {unknown}`，verdict 形态也扩为允许 `allowed = "unknown"`（让调用方显式分支）。最严谨；但 verdict 类型膨胀、调用方处理面增大。
  **Explicit `unknown` tri-state**: extend score from `[0, 1]` to `[0, 1] ∪ {unknown}`, with verdict shape extended to allow `allowed = "unknown"` (forcing callers to branch explicitly). Most rigorous; but verdict type inflates, and caller surface grows.

**初步建议（preliminary recommendation）：** v1 采用 **fail-safe 抑制** 作为首版安全默认，因为它在缺信号场景下"宁可不呈现"，与 Doc 27 §3.3 失败模式（事实匹配但情绪过早）的反方向一致。

**Preliminary recommendation:** v1 use **fail-safe suppression** as the first-version safe default, because under signal-absent scenarios it prefers "do not surface", which is opposite to the Doc 27 §3.3 failure mode (factual match but emotionally premature).

**风险保护（重要）。** Fail-safe **只能作为首版安全默认**，**不应长期替代 calibration**。原因：若 runtime 长期处于信号缺失态，所有候选都会被 fail-safe 抑制，等于 surfacing gate 退化成"永远拒绝"。落地后必须监测 fail-safe 触发率（GAP-11 事件可作为来源），当触发率高于某阈值（具体值由 calibration 决定）时，需要把缺失信号问题独立 ticket 处理（采集补全或显式降级到默认值替代），而不是让 fail-safe 默默承担 calibration 的责任。

**Risk guardrail (important).** Fail-safe **may only serve as a first-version safe default**, and **must not be a long-term substitute for calibration**. Reason: if the runtime is in a signal-absent state for prolonged periods, every candidate is suppressed by fail-safe, effectively degrading the surfacing gate into "always deny". After landing, the fail-safe trigger rate must be monitored (GAP-11 events can serve as the source); when the rate exceeds some threshold (the specific value to be set by calibration), the missing-signal issue must be addressed by a separate ticket (collect the missing signal, or explicitly degrade to default substitution), rather than letting fail-safe silently shoulder calibration's responsibility.

---

## 4. Integration Point / 集成点

### 4.1 Current Retrieval Pipeline State
### 4.1 检索 pipeline 现状

事实陈述（对 HEAD `e04dd7e` 直接核对）：

Empirical statement (verified against HEAD `e04dd7e`):

- `MemoryManager.retrieve()`（`src/memory/memoryManager.ts` 约 316 行附近）当前对三层 layer 召回出来的候选只过 `firewall.check()`（二元 admission verdict），通过的记录被加入返回 list。
  `MemoryManager.retrieve()` (near `src/memory/memoryManager.ts:316`) currently passes layer-recalled candidates through `firewall.check()` (binary admission verdict) and pushes passes into the return list.
- `MemoryManager.retrieveForLLM()` 是 `retrieve()` 的上层 wrapper，仅做格式化与排序，**不做二次过滤**。
  `MemoryManager.retrieveForLLM()` is an upper wrapper that formats and sorts on top of `retrieve()`; it **performs no second-pass filter**.
- pipeline 中**只存在一处可插入 surfacing gate 的位置**：`retrieve()` 内 `firewall.check` 之后、返回 list 之前。
  The pipeline therefore exposes **exactly one site where a surfacing gate can be inserted**: inside `retrieve()`, after `firewall.check`, before the return list is materialized.

### 4.2 Surfacing Gate Insertion Site
### 4.2 闸门接入位置

**初步建议方向（preliminary recommendation）：** 把 surfacing gate 接在 `retrieve()` 内、`firewall.check` 之后、`return list` 之前。理由有三：

**Preliminary recommendation:** insert the surfacing gate inside `retrieve()`, after `firewall.check` and before the `return list`. Three reasons:

- **`retrieve()` 是更通用的入口。** `retrieveForLLM()` 是 LLM-specific 的 wrapper；未来如有 non-LLM 消费者（Unity HUD、debug panel 直接读召回）也需要 surfacing gate 行为，把 gate 放在 `retrieve()` 内可以让所有消费者都被覆盖。
  **`retrieve()` is the more general entry point.** `retrieveForLLM()` is an LLM-specific wrapper; future non-LLM consumers (Unity HUD, debug panel reading recalled records directly) need the same surfacing-gate behavior, and placing the gate inside `retrieve()` covers them all.
- **顺序合理。** `firewall.check` 已经完成 admission（"这条能不能召回"），紧接着做 surfacing decision（"这条召回出来了，此刻该不该呈现"）是 pipeline 的自然延续。
  **Order is natural.** `firewall.check` has already completed admission ("can this be recalled?"); doing the surfacing decision next ("can this recalled record be surfaced now?") is the natural pipeline continuation.
- **失败候选的处理。** gate 失败（`allowed = false`）的候选**不进入返回 list**；surfacing verdict（含分数与 reason）通过 §4.4 的事件契约 emit，供 GAP-11 计数与 evaluator 日志离线分析。
  **Failed-candidate handling.** Candidates that fail the gate (`allowed = false`) **do not enter the return list**; the surfacing verdict (with scores and reason) is emitted via the §4.4 event contract for GAP-11 accounting and offline evaluator-log analysis.

**实施时需要明示的细节（不在本备忘录决定）：** gate 失败的候选是否要在返回 list 中留下"被抑制的占位"对象？参考 §6.2 Q3。

**Details to be explicitly decided at implementation time (not by this memo):** should failed candidates leave a "suppressed placeholder" object in the return list? See §6.2 Q3.

### 4.3 Interface Boundary with GAP-10 (memoryUseMode) — boundary only
### 4.3 与 GAP-10（memoryUseMode）的接口边界 —— 仅边界

按 owner Phase C.1 修正 #2，本节**只定义 GAP-09 暴露给 GAP-10 的接口边界，不设计 GAP-10 的内部实现**。

Per owner Phase C.1 correction #2, this section **defines only the interface boundary GAP-09 exposes to GAP-10; it does not design GAP-10's internal implementation**.

**GAP-09 必须保证：**

**GAP-09 must guarantee:**

- surfacing 调用入口（无论 Design A 的两个 score function 还是 Design B 的 `surfacingCheck`）接受的 `ctx` 入参**可读取**当前 session 的 `memoryUseMode`。
  The surfacing entry point (whether Design A's two scoring functions or Design B's `surfacingCheck`) accepts a `ctx` argument from which the current session's `memoryUseMode` **can be read**.
- 分数计算路径**可被 mode 影响**：如 §3.4 选择 mode-dependent 阈值方案，则评分逻辑须读取 `ctx.memoryUseMode` 并据此选阈值表。若 §3.4 选其他方案，`memoryUseMode` 至少需出现在 surfacing verdict 的 event payload（§4.4）中以便下游观测。
  The scoring path **must be influenceable by mode**: if §3.4 selects mode-dependent thresholds, the scoring logic reads `ctx.memoryUseMode` and chooses the threshold set accordingly. Under any §3.4 choice, `memoryUseMode` must at minimum appear in the surfacing-verdict event payload (§4.4) for downstream observability.

**GAP-09 不做的事（属于 GAP-10 范围）：**

**Out of GAP-09 scope (belongs to GAP-10):**

- 如何在 runtime 切换 `memoryUseMode`。
  How `memoryUseMode` is toggled at runtime.
- 如何替换 `src/orchestrator/duplexOrchestrator.ts:1306` 的字面常量 `"normal"`。
  How the hard-coded literal `"normal"` at `src/orchestrator/duplexOrchestrator.ts:1306` is replaced.
- 如何实现 `MemoryManager.getUseMode(sessionId)` 或等价函数。
  How `MemoryManager.getUseMode(sessionId)` or an equivalent is implemented.
- mode 切换的触发条件、判定算法、稳态逻辑。
  The trigger conditions, decision algorithm, and steady-state behavior of mode toggling.

### 4.4 Event Contract Boundary with GAP-11 (memory_misuse_count) — boundary only
### 4.4 与 GAP-11（memory_misuse_count）的事件契约边界 —— 仅边界

按 owner Phase C.1 修正 #2，本节**只定义 GAP-09 暴露给 GAP-11 的事件契约边界，不设计 GAP-11 的内部实现**。

Per owner Phase C.1 correction #2, this section **defines only the event-contract boundary GAP-09 exposes to GAP-11; it does not design GAP-11's internal implementation**.

**事件契约（illustrative，最终字段必须在实施 PR 中锁定）。** 按 owner Phase C.1 修正 #4，下方字段名仅为说明性示例，**最终字段必须在实施 PR 中锁定**。Payload field names are illustrative and must be finalized in the implementation PR.

**Event contract (illustrative; final field names must be locked in the implementation PR).** Per owner Phase C.1 correction #4, the field names below are illustrative examples only; **final fields must be finalized in the implementation PR**. Payload field names are illustrative and must be finalized in the implementation PR.

```ts
// Illustrative only — final names finalized in implementation PR.
// 仅示例 — 最终字段在实施 PR 中锁定。
event name: "memory_surfacing_verdict"
payload (illustrative):
{
  recordId: string,
  timingFit: number,        // [0, 1]
  emotionalSafety: number,  // [0, 1]
  combined: number | null,  // null when §3.3 chooses threshold-gate combination
  allowed: boolean,
  reason: string,
  sessionId: string,
  turnId: string,
  scoreSchemaVersion: string, // see §6 R3
  memoryUseMode: "normal" | "cautious" | "firewalled" // ctx echo, see §4.3
}
```

**事件性质：** 该事件**不进入** `src/types.ts`、**不发给** Unity、**不入** 任何 protocol schema，仅供 in-process internal observability，与 Doc 33 §3.4 的 `memory_hydrate_complete` 同类。

**Event nature:** this event **does not enter** `src/types.ts`, is **not forwarded** to Unity, and is **not part of** any protocol schema — in-process internal observability only, in the same class as Doc 33 §3.4's `memory_hydrate_complete`.

**GAP-11 不做的事（属于 GAP-11 范围）：**

**Out of GAP-09 scope (belongs to GAP-11):**

- 如何订阅 `memory_surfacing_verdict` 并把它转成 `memory_misuse_count` 增量。
  How GAP-11 subscribes to `memory_surfacing_verdict` and converts it into `memory_misuse_count` increments.
- false-negative 与 false-positive 的判别协议。
  The protocol for distinguishing false negatives from false positives.
- evaluator 评分细则、inter-rater reliability 协议、transcript 审计 checklist。
  The evaluator rubric, inter-rater reliability protocol, or transcript audit checklist.

---

## 5. Test Strategy / 测试策略

### 5.1 New Unit Tests
### 5.1 新增单元测试

建议新增 `tests/memory/memoryFirewallSurfacing.test.ts`（约 8–12 测试），覆盖：

A new `tests/memory/memoryFirewallSurfacing.test.ts` (~8–12 tests) is proposed, covering:

- **纯函数性。** 两个 scoring function 在 Design A 下应是 pure；Design B 的 `surfacingCheck` 应除事件 emit 外无副作用（事件 emit 在专门测试中验证）。同输入同输出，调用顺序不影响结果。
  **Purity.** Under Design A, the two scoring functions are pure; under Design B, `surfacingCheck` has no side effect beyond event emission (event emission is verified in dedicated tests). Same input yields same output, invocation order does not affect results.
- **单调性。** 各输入维度的方向性：`record.createdAt` 越久远 → `timingFit` 越低（或越高，取决于实施选择，但必须单调）；`sensitivity` 越高 → 在脆弱表达态下 `emotionalSafety` 越低。
  **Monotonicity.** Per-dimension directionality: older `record.createdAt` → lower `timingFit` (or higher, depending on implementation choice, but must be monotonic); higher `sensitivity` → lower `emotionalSafety` under a vulnerable expressive state.
- **缺失信号分支。** §3.5 fail-safe 的触发：每删一个关键 ctx 字段验证 verdict 是否退化到 `allowed = false` 且 `reason` 包含 "missing"。
  **Missing-signal branches.** §3.5 fail-safe trigger: removing each critical ctx field one at a time and verifying the verdict degrades to `allowed = false` with `reason` containing "missing".
- **Verdict boundaries。** 极低 / 极高 / tied 三种边界：双 0、双 1、相等高低、跨阈值边界。
  **Verdict boundaries.** Extreme low / extreme high / tied: both 0, both 1, equal high/low, edge crossings at thresholds.
- **事件 emit 时机与 payload 完整性。** Design B 下，每次 `surfacingCheck` 调用必须 emit 一次事件；payload 字段（如最终 lock 在实施 PR）完整、类型正确、`scoreSchemaVersion` 存在。
  **Event-emit timing and payload completeness.** Under Design B, every `surfacingCheck` invocation must emit exactly one event; payload fields (as finalized in the implementation PR) are complete, correctly typed, with `scoreSchemaVersion` present.

### 5.2 Integration Tests
### 5.2 集成测试

延伸现有 `tests/memory/memoryHydrate.test.ts > retrieveForLLM sees seeded ex-partner record`：增加一条断言，确认 Doc 27 §3.3 canonical fixture（前任记忆）在 mock 上下文"用户输入 = 心里有点堵"下被 surfacing gate **抑制**（`allowed = false`），且产生预期的低 `combined`（或低 `timingFit`、低 `emotionalSafety`，取决于 §3.3 合成策略选择）。

Extend the existing `tests/memory/memoryHydrate.test.ts > retrieveForLLM sees seeded ex-partner record`: add one assertion that the Doc 27 §3.3 canonical fixture (ex-partner memory), under the mocked context "user input = 心里有点堵", is **suppressed** by the surfacing gate (`allowed = false`), producing the expected low `combined` (or low `timingFit` / `emotionalSafety`, depending on the §3.3 combination strategy chosen).

为避免单测文件过载，建议另起 `tests/memory/surfacingGateIntegration.test.ts` 容纳全链路集成断言。**集成测试不调外网、不烧 token**：所有 affect / mode / vulnerability 信号通过 mock ctx 注入；所有 fixture 数据来自 `tests/fixtures/memory/`。

To avoid overloading the existing test file, a separate `tests/memory/surfacingGateIntegration.test.ts` is proposed to hold full-chain integration assertions. **Integration tests make no network calls and burn no tokens**: all affect / mode / vulnerability signals are injected via mocked ctx; all fixture data lives under `tests/fixtures/memory/`.

### 5.3 Calibration Deferred
### 5.3 校准延后

阈值（τ、α、β）、各信号的归一化常数、缺失信号策略的具体阈值（如 fail-safe 触发率上限）**明示推迟到 future follow-up ticket**，不在 GAP-09 实施 PR 范围。本备忘录提供占位默认值（例如严格乘积下 τ = 0.5、α = β = 1），仅供初版可跑，不主张这些默认值经过真实数据验证。

Threshold values (τ, α, β), per-signal normalization constants, and missing-signal-strategy parameters (e.g. fail-safe trigger-rate ceiling) are **explicitly deferred to a future follow-up ticket** and out of scope for the GAP-09 implementation PR. This memo proposes placeholder defaults (e.g. τ = 0.5, α = β = 1 under strict product) sufficient only for a first runnable version, with no claim that they have been empirically validated.

校准工作需要 Doc 27 多轮 round 的 evaluator 评分数据作为 ground truth；本备忘录假设这是独立 workstream，跟 GAP-09 实施 PR 解耦。

Calibration requires multi-round Doc 27 evaluator-scored data as ground truth; this memo assumes that is a separate workstream decoupled from the GAP-09 implementation PR.

### 5.4 What Tests Do NOT Prove
### 5.4 测试不证明的事

- 不证明 PPR 评分改善 —— 需要人工 evaluator 多轮打分。
  Tests do not prove PPR-score improvement — requires multi-round human evaluator scoring.
- 不证明阈值与权重"对" —— 属于校准范畴（§5.3）。
  Tests do not prove threshold and weight values are "right" — calibration territory (§5.3).
- 不证明 LLM 输出的 Doc 26 §8.3 失败模式被消除 —— surfacing gate 抑制候选 ≠ LLM 不会自己回溯到"前任"话题（LLM 仍可能基于当前话题的语义自发引用历史）。
  Tests do not prove the Doc 26 §8.3 failure mode is eliminated in LLM output — suppressing a candidate is not the same as preventing the LLM from regressing to the "ex-partner" topic on its own (the LLM may still cite history from current-turn semantics).
- 不证明 false-negative 率低于业务可接受阈值 —— 需要校准数据集。
  Tests do not prove false-negative rate is below business-acceptable thresholds — requires a calibration dataset.

---

## 6. Risks and Open Questions / 风险与开放问题

### 6.1 Identified Risks
### 6.1 已识别风险

**Risk 1 — 评分输入信号在当前 runtime 上下文中可能未采集。** §3.1 与 §3.2 已标注哪些信号"已采集"、哪些"未采集"。若 §3.5 选 fail-safe，runtime 长期处于信号缺失态会让 gate 退化为"永远拒绝"。**缓解：** §3.5 已强制要求 fail-safe **不可长期替代 calibration**；落地后必须监测触发率并把缺信号问题单独 ticket 处理。

**Risk 1 — scoring input signals may not be collected by the current runtime context.** §3.1 and §3.2 have already marked which signals are "collected" vs "not collected". If §3.5 selects fail-safe, prolonged runtime windows of missing signals will degrade the gate into "always deny". **Mitigation:** §3.5 already mandates that fail-safe **must not substitute for calibration long-term**; post-landing, trigger rates must be monitored and the missing-signal issue addressed by a separate ticket.

**Risk 2 — False-negative 过度抑制。** 应该呈现的记忆被错误压制（如用户实际想谈起前任，但 fixture 含 sensitivity=high 把它压住了），让 LLM 失去重要上下文。这是 Doc 26 §8.3 失败模式的**镜像失败**：§8.3 是"该藏的没藏"，false negative 是"该展的没展"。**缓解：** GAP-11 事件流提供 false-negative 监测手段（人工 review 部分被抑制的 verdict），落地后第一轮 calibration 应专门关注 false-negative 率。

**Risk 2 — false-negative over-suppression.** Memories that should surface are mistakenly muted (e.g. the user actually wants to discuss the ex-partner, but the fixture's `sensitivity = high` triggers suppression), depriving the LLM of important context. This is the **mirror failure** of Doc 26 §8.3: §8.3 is "should be hidden but wasn't", while false negatives are "should be shown but weren't". **Mitigation:** the GAP-11 event stream provides false-negative monitoring (manual review of a sample of suppressed verdicts); the first calibration round post-landing should focus specifically on false-negative rate.

**Risk 3 — Score 范围 / 单位的 cross-version 稳定性。** 若未来版本调整 score 范围（如从 `[0, 1]` 改为 `[-1, 1]`、或引入 log-scale），GAP-11 持有的历史事件解释会失效。**缓解：** §4.4 event payload 必须包含 `scoreSchemaVersion`（即便 v0.1 lock 字段名时改名也要保留语义），GAP-11 在订阅时按版本号分支处理。

**Risk 3 — score range / unit cross-version stability.** If a later version adjusts the score range (e.g. `[0, 1]` → `[-1, 1]`, or log-scale), the interpretation of historical GAP-11 events breaks. **Mitigation:** the §4.4 event payload must carry `scoreSchemaVersion` (the semantics must be preserved even if the field name changes when locked in the implementation PR); GAP-11 must branch on the version when subscribing.

**Risk 4 — Frozen-path scope。** 实施会触及 `src/memory/memoryFirewall.ts` 与 `src/memory/memoryManager.ts`，可能还有 `src/memory/memoryTypes.ts`（若需扩展 `SurfacingVerdict` 类型）。**三个文件均在 Phase 1 freeze 内，DEC-052 / GAP-08 Path A allowlist 不覆盖。** Future explicit frozen-path authorization may be required；本备忘录**不申请、不预分配 DEC 编号**。

**Risk 4 — frozen-path scope.** Implementation will touch `src/memory/memoryFirewall.ts` and `src/memory/memoryManager.ts`, and possibly `src/memory/memoryTypes.ts` (if `SurfacingVerdict` needs extension). **All three are within Phase 1 freeze and outside the DEC-052 / GAP-08 Path A allowlist.** Future explicit frozen-path authorization may be required; this memo **does not request authorization and does not pre-allocate any DEC number**.

**Risk 5 — 校准缺失。** 阈值与权重的占位默认值未经数据验证；初版的 surfacing 行为质量靠 evaluator 多轮回归。**缓解：** §5.3 明示校准为独立 workstream；落地 PR 不主张已校准；Doc 27 §4.3 在 GAP-09 落地后的 Round-N 评分将作为校准数据来源。

**Risk 5 — calibration absent.** Threshold and weight placeholder defaults are unvalidated; the first version's surfacing-behavior quality relies on multi-round evaluator regression. **Mitigation:** §5.3 explicitly designates calibration as a separate workstream; the implementation PR makes no claim of calibration; Doc 27 §4.3's Round-N scores post-landing will serve as a calibration data source.

**Risk 6 — 与 GAP-10、GAP-11 的依赖耦合。** 三票必须按 09 → 10 → 11 顺序串行，否则：GAP-10 在 09 之前实施 = mode 切换没有判定依据；GAP-11 在 09 之前实施 = emitter 没有事件源。**缓解：** Doc 28 三张卡片的 Dependency 段已明示该顺序；本备忘录在 §6.1 R6 重申。

**Risk 6 — coupling to GAP-10 and GAP-11.** The three tickets must land in serial order 09 → 10 → 11; otherwise: GAP-10 landed before 09 = mode toggling has no decision basis; GAP-11 landed before 09 = the emitter has no event source. **Mitigation:** the Dependency segments of all three Doc 28 cards already declare this order; §6.1 R6 of this memo restates it.

### 6.2 Open Questions
### 6.2 开放问题

**Q1。** 要不要为 surfacing gate 加 env-var feature flag 作为首版回退闸？**初步建议：是**，便于在出现 regression 时无需 git revert 即可关闭 gate，与 GAP-08 落地的"行为变更可控"基线一致。实施细节（flag 名、default 值、对 GAP-11 事件 emit 的影响）由实施 PR 决定。

**Q1.** Should the surfacing gate carry an env-var feature flag as a first-version rollback gate? **Preliminary recommendation: yes**, so regressions can be addressed by toggling the flag rather than `git revert`, consistent with the "behavior change must be controllable" baseline established by GAP-08. Implementation details (flag name, default value, effect on GAP-11 event emission) are decided in the implementation PR.

**Q2。** `memory_surfacing_verdict` 事件是否需要持久化到 `artifacts/runs/<id>/` 以供 evaluator 离线分析？**初步建议：是**，但**不在 GAP-09 实施 PR 范围**——建议 GAP-11 在订阅 §4.4 事件契约时顺带处理 sink 落盘逻辑。

**Q2.** Should `memory_surfacing_verdict` events be persisted to `artifacts/runs/<id>/` for offline evaluator analysis? **Preliminary recommendation: yes**, but **out of GAP-09 implementation PR scope** — GAP-11 should handle the sink-to-disk logic when it subscribes to the §4.4 event contract.

**Q3。** Surfacing gate 失败的候选要不要在返回 list 中留下"被抑制的占位"对象（如 `{ recordId, suppressed: true, reason }`）？**初步建议：否（完全隐藏）**。理由：留占位会让 LLM prompt 看到"有相关记忆但本轮不呈现"，存在让 LLM 反向猜测 suppressed 内容的风险，与 Doc 27 §3.3 "事实匹配但情绪过早" 失败模式同向。但 owner 在 review 时可以推翻：占位对 evaluator 日志与 debug panel 的可读性有显著加分，权衡留待实施时锁定。

**Q3.** Should failed candidates leave a "suppressed placeholder" object (e.g. `{ recordId, suppressed: true, reason }`) in the return list? **Preliminary recommendation: no (fully hidden)**. Rationale: a placeholder lets the LLM prompt see "a relevant memory exists but is not surfaced this turn", which risks the LLM reverse-guessing the suppressed content — same direction as Doc 27 §3.3's "factual match but emotionally premature" failure mode. Owner may overturn during review: placeholders meaningfully improve evaluator-log and debug-panel readability, with the trade-off finalized at implementation time.

---

## 7. Rollback / 回退路径

若实施后出现 regression（误抑制率过高、信号不全致 gate 永远 deny、event payload 触发下游崩溃等），两条回退路径：

If regression occurs post-landing (excessive over-suppression, missing signals causing the gate to always deny, downstream crashes from event payload, etc.), two rollback paths:

- **短期：** 通过 env-var feature flag（§6.2 Q1）把 gate 关掉。Surfacing 行为完全回到 GAP-09 实施前——`MemoryFirewall.check()` 二元 admission 照常工作，`memory_utility` 召回照常返回，§4.4 事件停止 emit。无需 git revert、无需重启 server（视 flag 实现而定）。
  **Short-term:** toggle the env-var feature flag (§6.2 Q1) to disable the gate. Surfacing behavior reverts exactly to pre-GAP-09 — `MemoryFirewall.check()`'s binary admission continues, `memory_utility` recalls continue, and §4.4 events stop being emitted. No git revert needed, and no server restart (depending on the flag's implementation).
- **长期：** `git revert` 实施 commit，新增的 API（Design A 的两个 score function 或 Design B 的 `surfacingCheck`）、新增的 verdict 类型、新增的事件名一并消失。**回退干净**，因为本备忘录的设计**不扩展任何 contract**（事件是 internal observability，类型扩展只在 `memoryTypes.ts` 内）。
  **Long-term:** `git revert` the implementation commit, which removes the new API (Design A's two scoring functions or Design B's `surfacingCheck`), the new verdict type, and the new event name together. **Clean rollback**, because this memo's design **extends no contract** (the event is internal observability and the type extensions live entirely inside `memoryTypes.ts`).

两种回退都是 O(单 commit) 操作，**不触 frozen scope 之外的文件**。

Both rollbacks are O(single commit) operations and **do not touch files outside the frozen scope already authorized for implementation**.

---

## 8. Effort Estimate / 工作量估算

按 Design B（一站式 verdict）估算：

Under Design B (one-shot verdict):

- 新方法 `surfacingCheck` + 内部 scoring helpers：约 60–80 LOC。
  New method `surfacingCheck` plus internal scoring helpers: ~60–80 LOC.
- `SurfacingVerdict` 类型与 ctx 类型扩展：约 10–20 LOC。
  `SurfacingVerdict` type plus ctx type extensions: ~10–20 LOC.
- `MemoryManager.retrieve()` 内集成点：约 5–10 LOC（一个 if 分支 + 事件 emit 调用）。
  Integration point inside `MemoryManager.retrieve()`: ~5–10 LOC (one if-branch plus an event-emit call).
- env-var feature flag（§6.2 Q1）：约 10 LOC。
  env-var feature flag (§6.2 Q1): ~10 LOC.
- 单测 + 集成测试：约 10–14 个测试，约 200–300 LOC 测试代码。
  Unit tests plus integration tests: ~10–14 tests, ~200–300 LOC of test code.

**合计约 80–120 LOC 生产代码 + 200–300 LOC 测试代码。**

**Total ~80–120 LOC of production code + ~200–300 LOC of test code.**

按 Design A（pure function 对）估算与上面相近，但生产代码多约 20–40 LOC（多两个独立 function 头 + 调用方组合代码）；测试规模相当。

Under Design A (pure function pair), the production code is ~20–40 LOC higher (two extra independent function headers plus caller combination code), with test scale comparable.

**预期：单 commit、单 PR。** 但因触及 Phase 1 frozen 文件，须在未来明示授权步骤后才能开工；本备忘录**不主张工时已被预订、不主张实施已被批准**。

**Expectation: single commit, single PR.** But since the work touches Phase 1 frozen files, it cannot start until a future explicit authorization step lands; this memo **does not claim engineering time has been booked, nor that implementation has been approved**.

---

## 9. Recommendation — direction only, NOT implementation approval
## 9. 建议 —— 仅方向，非实施批准

> **重要前置声明（再次）。** 按 owner Phase C.1 修正 #3，本节**只给出 recommended design direction**，**不构成 implementation approval**。owner 在 review 本备忘录后保留全部裁决权。**本 memo 不等于 implementation approval。**
>
> **Important upfront notice (restated).** Per owner Phase C.1 correction #3, this section **provides a recommended design direction only** and **does not constitute implementation approval**. The owner retains all adjudication rights after reviewing this memo. **This memo is not implementation approval.**

### 9.1 Preliminary Recommended Direction
### 9.1 初步推荐方向

下述五条均为**初步推荐**（preliminary recommendation），最终决定由 owner 在 frozen-path 授权流程启动时锁定：

The five items below are **preliminary recommendations**; final decisions are locked by the owner when the frozen-path authorization process is initiated:

- **API 形态：** 初步推荐 Design B（一站式 `surfacingCheck` 方法），略胜 Design A，因为调用点单一、组合语义集中、与 §4.4 事件契约最易锚定。Design A 在"未来想换组合方式"时更灵活，可作为备选；Design C 初步推荐拒绝。
  **API shape:** preliminary recommendation is Design B (one-shot `surfacingCheck` method), edging out Design A — single call site, centralized combination semantics, easiest anchor for the §4.4 event contract. Design A is more flexible if "swap combination later" becomes a priority and serves as a fallback; Design C is preliminarily rejected.
- **分数合成：** 初步推荐先采用 §3.3 的严格乘积（与 Doc 26 公式字面一致），观察 false-negative 率，再考虑切换。
  **Score combination:** preliminary recommendation is the strict product from §3.3 first (literally matches the Doc 26 formula), with false-negative rate observed before any switch.
- **阈值来源：** 初步推荐 §3.4 的 hard-coded constants 作为 v1（最简单、可审计），等 GAP-10 落地后视情况升级到 mode-dependent。
  **Threshold sources:** preliminary recommendation is hard-coded constants from §3.4 for v1 (simplest, auditable), with an upgrade to mode-dependent after GAP-10 lands if warranted.
- **缺失信号处理：** 初步推荐 §3.5 的 fail-safe 抑制，**但严格受限于首版安全默认**，必须配合 §3.5 风险保护与 §6 R2 false-negative 监测。
  **Missing-signal handling:** preliminary recommendation is fail-safe suppression from §3.5, **but strictly as a first-version safe default**, paired with §3.5's risk guardrail and §6 R2 false-negative monitoring.
- **Feature flag：** 初步推荐按 §6.2 Q1 加 env-var feature flag。
  **Feature flag:** preliminary recommendation is to add an env-var feature flag per §6.2 Q1.

### 9.2 Future Implementation Preconditions (NOT performed by this memo)
### 9.2 未来实施前置条件（本备忘录不执行）

若 owner 在 review 本备忘录后决定推进 GAP-09 实施，未来实施 PR 在动 src 之前必须满足以下前置条件。**这些条件本备忘录不执行、不预批、不绑定具体编号或时间表：**

If the owner decides to proceed with GAP-09 implementation after reviewing this memo, the future implementation PR must satisfy the following preconditions before touching src. **This memo does not execute, pre-approve, or bind specific numbers/timelines to these conditions:**

1. **显式 frozen-path 授权。** 获得 owner 在本备忘录之外另行明示的 frozen-path 授权，并据此创建专属 allowlist 文件（DEC 编号取届时下一个可用的序号；本备忘录**不预分配**）。
   **Explicit frozen-path authorization.** Obtain explicit frozen-path authorization from the owner, separately and outside this memo, and create the corresponding allowlist file (DEC number to be assigned from the next available slot at that time; this memo **does not pre-allocate**).
2. **设计选择写入 commit message 第一段。** 显式声明所选 API 形态（A / B / C）、所选合成策略（§3.3 三选一）、所选阈值来源（§3.4 三选一）、所选缺失信号策略（§3.5 三选一）；§4.4 payload 字段在该 PR 中锁定。
   **Design choices stated in the first paragraph of the commit message.** Explicitly state the chosen API shape (A / B / C), the chosen combination strategy (§3.3 one of three), the chosen threshold source (§3.4 one of three), and the chosen missing-signal strategy (§3.5 one of three); §4.4 payload fields are locked in that PR.
3. **测试落地。** 按 §5.1 / §5.2 落地新单测与集成测试。
   **Tests landed.** Land new unit and integration tests per §5.1 / §5.2.
4. **Feature flag。** 按 §6.2 Q1 加 env-var feature flag。
   **Feature flag.** Add the env-var feature flag per §6.2 Q1.
5. **事件 schema。** 按 §4.4 emit `memory_surfacing_verdict`（或最终锁定的事件名），schema 含 `scoreSchemaVersion` 字段（§6 R3）。
   **Event schema.** Emit `memory_surfacing_verdict` (or the finally-locked event name) per §4.4, with schema including a `scoreSchemaVersion` field (§6 R3).

### 9.3 Memo Is Not Implementation Approval (restated)
### 9.3 本 memo 不等于 implementation approval（再次声明）

**重申以确保不被误读：本备忘录 read-only、非冻结、不构成对 GAP-09 实施 PR 的批准。**

**Restated to prevent misreading: this memo is read-only, non-frozen, and does not constitute approval of a GAP-09 implementation PR.**

owner 在 review 本备忘录后可以选择：

After reviewing, the owner may choose to:

- (a) **采纳方向：** 批准 §9.1 初步推荐方向，并启动 frozen-path 授权流程，然后由实施者写实施 PR。
  (a) **Adopt the direction:** approve the §9.1 preliminary recommendation, initiate the frozen-path authorization process, then have an implementer author the implementation PR.
- (b) **修订方向：** 要求改写 §2 / §3 / §4 / §9，本备忘录滚到 v0.2。
  (b) **Revise the direction:** require rewrites of §2 / §3 / §4 / §9; this memo rolls to v0.2.
- (c) **推迟优先级：** 把 GAP-09 排到 P2 / Backlog，本备忘录保持 v0.1 read-only 状态，待时再启。
  (c) **Deprioritize:** move GAP-09 to P2 / Backlog; this memo stays at v0.1 read-only, awaiting future reactivation.
- (d) **完全否决：** 拒绝 §9.1 推荐方向，要求换设计思路或考虑替代方案（如纯 evaluator 人工评分）。
  (d) **Reject outright:** refuse the §9.1 recommendation; require a different design approach or consideration of alternatives (e.g. pure manual evaluator scoring).

**任何 src 改动都需要 owner 在 (a) 或类似明示批准之后独立启动的工作流；本备忘录本身不构成该工作流的自动延伸。**

**Any src change requires a workflow separately initiated by the owner after (a) or equivalent explicit approval; this memo by itself does not constitute an automatic extension of such workflow.**

---

## 10. Change Log / 变更记录

本节记录本文档的版本变更。每次 v 号升级须附本节一行新条目，说明变更内容、原因、涉及章节。版本号规则：v0.x 为非冻结草案；v1.0 为"实施 PR 采纳本文档作为设计依据"后的定版；v1.x 为实施期间的增补。

This section records version changes for this document. Every version bump requires a new row here describing what changed, why, and which sections were affected. Numbering convention: v0.x for non-frozen drafts; v1.0 once an implementation PR adopts this memo as its design basis; v1.x for amendments during implementation.

| Date | Version | Change |
| --- | --- | --- |
| 2026-05-16 | v0.1 | Initial draft for review. No code written. No frozen-path authorization requested. No DEC created. Bilingual: Chinese-then-English paragraphs (Doc 33-style); top title is Chinese-first per Phase C.1 owner correction #1. Sections covered: §0 metadata with explicit Does NOT / Dependency / Frozen-path note; §1 problem statement with three empirical facts verified directly against HEAD `e04dd7e`; §2 three candidate designs A/B/C with §2.4 comparison table, framed as preliminary recommendation per Phase C.1 owner correction #2; §3 scoring semantics — §3.4 thresholds compared only (Phase C.1 owner correction #1), §3.5 fail-safe carries a risk guardrail forbidding long-term substitution for calibration (Phase C.1 owner correction #3); §4 integration point with §4.3/§4.4 boundary-only treatment (Phase C.1 owner correction #2), §4.4 payload field names explicitly illustrative and must be finalized in the implementation PR (Phase C.1 owner correction #4); §5 test strategy with §5.3 calibration explicitly deferred; §6 R1–R6 risks + Q1–Q3 open questions; §7 rollback; §8 effort estimate; §9 recommendation reframed as preliminary direction with explicit "memo is not implementation approval" restatement (Phase C.1 owner correction #2 and #3). Doc 35 itself is non-frozen and read-only. |
| 2026-05-17 | v0.2 | Adopted as implementation basis under DEC-053 / DEC-054. §9.1 preliminary recommended direction taken forward into HIMO Core Runtime: D.2–D.5 commits (`0dac167` → `ec9b886` → `b11df8e` → `a3eae2b` → `d85f6f0`) implemented the §2.2 Design B `SurfacingVerdict` API, the §3.3 strict-product score combination, the §3.4 hard-coded 0.5 thresholds, the §3.5 missing-signal fail-safe, and the §4.2 retrieval-pipeline insertion site exactly as drafted. Feature flag `JOI_SURFACING_GATE_ENABLED` defaults to `false`; gate is no-op unless the env var matches the literal string `"true"`. The `memory_surfacing_verdict` event remains internal-only after D.4.5 (commit `a3eae2b`) — `DuplexOrchestrator.emitEvent` filters it out before the envelope bus, so it is not forwarded to WebSocket / Unity and `src/types.ts` is untouched. Tests landed in commit `d85f6f0`: `tests/memory/memoryFirewallSurfacing.test.ts` (14 cases) and `tests/memory/surfacingGateIntegration.test.ts` (9 active + 1 skipped). No revisions to §1–§9 content; no calibration of v1 heuristics; v1 known boundaries (working/episodic `lastAccessedAt` stamping ⇒ 5s-revisit penalty fires for all manager-level retrievals when flag is `true`; manager-level `memoryUseMode` hard-coded to `"normal"` ⇒ `missing_signal_fail_safe` unreachable at manager layer; `low_combined_score` unreachable under v1 heuristic) are now documented in Doc 28 GAP-09 resolution notes. **This v0.2 entry does NOT extend implementation approval beyond GAP-09**: no GAP-10 (`memoryUseMode` wiring) work, no GAP-11 (`memory_misuse_count` runtime emitter) work, and no calibration / threshold-tuning work has been authorized by this entry. DEC-053 / DEC-054 retirement deferred to a separate governance commit. Memo body remains v0.1 textually; only this change-log row was added. |
| 2026-05-17 | v0.2 (中文) | 在 DEC-053 / DEC-054 下被采纳为 implementation basis。§9.1 初步推荐方向落入 HIMO Core Runtime：D.2–D.5 commits（`0dac167` → `ec9b886` → `b11df8e` → `a3eae2b` → `d85f6f0`）严格按草稿落地了 §2.2 Design B `SurfacingVerdict` API、§3.3 strict-product 合成、§3.4 hard-coded 0.5 阈值、§3.5 missing-signal fail-safe、§4.2 检索 pipeline 接入位置。Feature flag `JOI_SURFACING_GATE_ENABLED` 默认 `false`，仅当 env var 严格匹配字面量 `"true"` 时启用；其它任何取值均使 gate 行为退化为 no-op。`memory_surfacing_verdict` 事件在 D.4.5（commit `a3eae2b`）后保持 internal-only —— `DuplexOrchestrator.emitEvent` 在进入 envelope bus 之前对该事件早返回，因此不会转发至 WebSocket / Unity，`src/types.ts` 未被修改。测试在 commit `d85f6f0` 落地：`tests/memory/memoryFirewallSurfacing.test.ts`（14 用例）与 `tests/memory/surfacingGateIntegration.test.ts`（9 active + 1 skipped）。本次未修改 §1–§9 内容；未对 v1 启发式进行标定；v1 已知边界（working / episodic `lastAccessedAt` stamping ⇒ flag=`true` 时 manager 层 retrieve 总会触发 5s revisit 惩罚；manager 层 `memoryUseMode` 硬编码 `"normal"` ⇒ `missing_signal_fail_safe` 在 manager 层不可达；v1 启发式下 `low_combined_score` 不可达）已记入 Doc 28 GAP-09 resolution notes。**本 v0.2 条目不扩展 implementation approval 至 GAP-09 之外**：不授权 GAP-10（`memoryUseMode` wiring）、不授权 GAP-11（`memory_misuse_count` runtime emitter）、不授权标定 / 阈值调参工作。DEC-053 / DEC-054 退役由后续单独的 governance commit 处理。备忘录正文仍维持 v0.1 文字；本次仅追加本变更记录行。 |

---

*End of document.*
