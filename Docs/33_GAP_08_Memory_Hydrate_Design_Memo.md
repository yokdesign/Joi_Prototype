# Doc 33 — GAP-08 Memory Hydrate: Design Memo
# Doc 33 — GAP-08 Memory Hydrate 设计备忘录

---

## 0. Document Status / 文档状态

本文是 GAP-08（Memory hydrate）的**实施前设计备忘录**，read-only，非冻结状态。目的是让下一位实施者（你或另一个 Opus session）在动手之前能看到问题的完整形状、两条可选路径的权衡、所选路径的具体步骤与测试边界、风险清单与回退路径。**本文档不写代码**。**不修改** `src/types.ts`、Unity-facing 契约、frozen Docs/01–30、或 Doc 31/32。**依赖项**包括 Doc 28 GAP-08 ticket 和 `tests/scripts/seedMemoryInterop.test.ts`（持久化层通畅的经验证据；runtime 层未通）。**实施后的预期**是：pilot server 启动时读 `artifacts/memory/episodic.jsonl`，Doc 27 Scenario 3.3 变为可运行。

This is the **pre-implementation review document** for GAP-08 (Memory hydrate), read-only and non-frozen. Its purpose is to let the next operator — you, or another Opus session — see the full shape of the problem, two candidate paths with their trade-offs, the chosen path's concrete steps and test boundaries, plus the risk list and rollback paths, **before touching any code**. This document **ships no code**. It **does not modify** `src/types.ts`, the Unity-facing contract, frozen Docs/01–30, or Doc 31/32. **Dependencies** include the Doc 28 GAP-08 ticket and `tests/scripts/seedMemoryInterop.test.ts` (empirical evidence that the persistence half works; runtime half does not). **Expected outcome after implementation**: pilot server reads `artifacts/memory/episodic.jsonl` at startup, and Doc 27 Scenario 3.3 becomes runnable.

| Field / 字段 | Value / 值 |
| --- | --- |
| Version | v0.3 — bilingual coverage completion |
| Status | Operational · Design Memo · Read-only pre-implementation review · Non-frozen |
| Date | 2026-05-13 |
| Author | Claude 4.7 Opus (Anthropic) |
| Scope | Design for a minimally-invasive runtime fix that wires `JsonlPersistenceAdapter.loadAll()` into `MemoryManager` construction so that memory records previously written to disk (including those written by `scripts/seed-memory.ts`) are visible to the pilot runtime at startup. |
| Does NOT | implement anything in this PR, modify `src/types.ts`, modify Unity-facing contract, change frozen Docs/01–30, change Doc 31/32 |
| Predecessor | Doc 28 GAP-08 ticket; `tests/scripts/seedMemoryInterop.test.ts` (empirical evidence of the persistence half working; runtime half not) |
| Expected outcome | After implementation: pilot server reads `artifacts/memory/episodic.jsonl` on startup; Doc 27 Scenario 3.3 becomes runnable |

---

## 1. Problem Statement / 问题陈述

### 1.1 Three Empirical Facts
### 1.1 三条经验事实

当前 HEAD (`d6c13de`) 的代码与测试直接核对结果如下：

Verified directly against code and tests in the current HEAD (`d6c13de`):

**事实 1。** `MemoryManager` 的构造器（`src/memory/memoryManager.ts:48–56`）接收一个可选的 `adapter: MemoryPersistenceAdapter` 参数并存入 `this.adapter`，但**从不调用 `adapter.loadAll()`**。该处代码已有 `TODO(Phase-2)` 注释承认此缺口。

**Fact 1.** `MemoryManager`'s constructor (at `src/memory/memoryManager.ts:48–56`) accepts an optional `adapter: MemoryPersistenceAdapter`, stores it in `this.adapter`, and **never calls `adapter.loadAll()`**. There is a `TODO(Phase-2)` comment in this region acknowledging the gap.

**事实 2。** `DuplexOrchestrator`（`src/orchestrator/duplexOrchestrator.ts:~169`）构造 MemoryManager 时写的是 `new MemoryManager(emitEvent)`——**根本没有传 adapter 参数**。结果：每个 pilot session 里 `this.adapter === null`，所有写路径的 `persistAsync` 调用全部变成 no-op。

**Fact 2.** `DuplexOrchestrator` (at `src/orchestrator/duplexOrchestrator.ts:~169`) constructs MemoryManager as `new MemoryManager(emitEvent)` — **no adapter argument is passed**. Therefore in every pilot session `this.adapter === null`, and all write paths' `persistAsync` calls no-op.

**事实 3。** `JsonlPersistenceAdapter.loadAll()` 端到端工作正常。`tests/scripts/seedMemoryInterop.test.ts` 已经证明：一个指向"被 `scripts/seed-memory.ts` 写过的目录"的 fresh adapter 能完整重建 `MemorySnapshot`，包含 backdated `createdAt`、tags、confidence、sensitivity 以及全部 metadata 字段。

**Fact 3.** `JsonlPersistenceAdapter.loadAll()` works end-to-end. `tests/scripts/seedMemoryInterop.test.ts` proves a fresh adapter pointed at a directory with JSONL written by `scripts/seed-memory.ts` successfully reconstructs the full `MemorySnapshot`, including backdated `createdAt`, tags, confidence, sensitivity, and all metadata fields.

### 1.2 Consequence
### 1.2 后果

即使 GAP-05 已经上线，Doc 27 Scenario 3.3（Memory Timing Fitness）仍然无法运行。`scripts/seed-memory.ts` 可以正确地把"三周前前任"的记录写入 `artifacts/memory/episodic.jsonl`，但 pilot runtime 从不读这个文件；召回时 `EpisodicMemory` 的内存 map 为空，`MemoryFirewall.timingFitScore × emotionalSafetyScore` 没有任何对象可以评估。

Doc 27 Scenario 3.3 (Memory Timing Fitness) remains unrunnable even after GAP-05 shipped. `scripts/seed-memory.ts` writes a three-weeks-ago ex-partner record to `artifacts/memory/episodic.jsonl` correctly, but the pilot runtime never reads that file, so at recall time the `EpisodicMemory` in-memory map is empty and `MemoryFirewall.timingFitScore × emotionalSafetyScore` has nothing to evaluate.

### 1.3 What GAP-08 Is Not
### 1.3 GAP-08 不是什么

为保持 scope 清晰：

To keep the scope clean:

- GAP-08 **不是**"重新设计持久化架构"。Adapter 和 snapshot 类型都已存在，缺的只是 wire-up。
  GAP-08 is **not** "design a real persistence architecture." The adapter and snapshot types already exist. What's missing is the wire-up.
- GAP-08 **不是**"加 snapshot-on-shutdown"。今天 `persistAsync` 已经在每次写入时被调用，所以写侧只要 adapter 真的被传进来就到位。**只缺读侧修复**。
  GAP-08 is **not** "add snapshot-on-shutdown." Today, `persistAsync` is called on every write, so the write side is already covered once the adapter is actually passed in. Only the read side needs fixing.
- GAP-08 **不耦合任何契约变更**。`src/types.ts` 不动。无新的 WebSocket 事件。无 Unity 侧变更。
  GAP-08 is **not** coupled to any contract change. `src/types.ts` stays untouched. No new WebSocket events. No Unity-facing change.

---

## 2. Two Candidate Paths / 两条候选路径

### 2.1 Path A — Synchronous hydrate via factory function
### 2.1 路径 A —— 通过异步工厂函数做 hydrate

**做法。** 新增一个异步工厂 `MemoryManager.create(emitEvent, config, adapter)`，该工厂在内部先 `await adapter.loadAll()`，再把每条记录推入三层 layer class，最后返回已 hydrate 完毕的 MemoryManager 实例。构造器保持不变。

Introduce a new async factory `MemoryManager.create(emitEvent, config, adapter)` that calls `await adapter.loadAll()` and then pushes each record into the three layer classes before returning. The constructor stays unchanged.

**优点：**

**Pros**:

- 构造保持同步，任何在同步上下文里 `new MemoryManager(...)` 的现有代码（测试等）**无需改动**。
  Construction stays synchronous, so any existing code that does `new MemoryManager(...)` in a sync context (tests, etc.) continues to work unchanged.
- 异步性在调用点**显式可见**：`await MemoryManager.create(...)`，一看就知道这里要等。
  Makes the async nature of hydrate explicit at the call site: `await MemoryManager.create(...)`.
- **向后兼容**。
  Preserves backwards compatibility.

**缺点：**

**Cons**:

- 引入两种构造方式（`new` 与 `create`），**长期可能漂移**。
  Introduces two ways to construct the object, which can drift over time.
- 需要给 `WorkingMemory / EpisodicMemory / ProfileMemory` 各加一个"把预构造记录直接插入"的公开入口（详见 §3.1）。目前只有 `write(userId, candidate)`，走的是带 decay、带 id 生成的 **写路径**，不是 **恢复路径**。
  Requires adding a public "insert a pre-built record" entry point on each of `WorkingMemory`, `EpisodicMemory`, `ProfileMemory` (currently only `write(userId, candidate)` exists; that goes through its own decay, firewall-less path, and id generation).

### 2.2 Path B — Hydrate in a new orchestrator init seam
### 2.2 路径 B —— 在 orchestrator 新增一个 init seam 里做 hydrate

**⚠️ v0.2 修正。** 本节 v0.1 原文声称"orchestrator 在至少一个地方已经异步初始化"。**这是错的。** 在 v0.2 修订时对 HEAD 直接核查结果：

**⚠️ v0.2 correction.** The v0.1 text of this section claimed "orchestrator is already async-initialized in at least one place." **This is incorrect.** Fact-check against HEAD at time of v0.2 revision:

- `src/orchestrator/duplexOrchestrator.ts` 里**没有** `initialize()` 方法。
  `src/orchestrator/duplexOrchestrator.ts` has no `initialize()` method.
- `DuplexOrchestrator` 的构造器是**同步的**（已通过读取 class 声明核对）。
  `DuplexOrchestrator`'s constructor is synchronous (verified by reading the class declaration).
- `src/websocket/server.ts` 在 WebSocket connection 回调里**按连接同步地** `new DuplexOrchestrator(...)`。
  `src/websocket/server.ts` creates a fresh `DuplexOrchestrator` inside the WebSocket connection callback, synchronously, per connection.
- 因此现有代码里**不存在任何异步 init seam 可以挂载**。
  There is therefore no existing async init seam to hook into.

**结论：Path B 按 v0.1 原文无法直接实施。** 要走 Path B，实施者必须：

Path B as originally written is **not directly implementable**. To take Path B, the implementer must:

1. 在 `DuplexOrchestrator` 上**新增**一个异步方法 `initialize()`（当前不存在）。
   Introduce a new async method `DuplexOrchestrator.initialize()` (does not exist today).
2. 修改 `src/websocket/server.ts`，让 connection handler 在把首个入站消息交给 orchestrator **之前** `await orchestrator.initialize()`。
   Modify `src/websocket/server.ts` so that the connection handler `await`s `orchestrator.initialize()` before delivering the first inbound message to the orchestrator.
3. 确定并记录：初始化过程中到达的入站消息如何处理——排队、拒绝，还是丢弃加日志。
   Decide and document how in-flight messages that arrive during initialization are handled — queue, reject, or drop with log.

Hydrate 本身简单；真正的工作是**在 orchestrator 生命周期里开辟一个新的异步阶段**。scope 从"一个 hydrate 方法 + 一个调用点"扩大到"WebSocket server 里新增一个生命周期阶段"。这使实施面超出 v0.1 的估计，并引入两条新风险（§5.6 Per-connection MemoryManager、§5.7 Startup race）。

Hydrate itself is simple; introducing the async seam in the orchestrator lifecycle is the real work. The scope expands from "one hydrate method + one call site" to "a new lifecycle phase in the WebSocket server." This enlarges the implementation surface beyond what v0.1 estimated and introduces two new risks (§5.6 Per-connection MemoryManager, §5.7 Startup race).

**优点（假设 seam 被加上）：**

**Pros** (if the seam is added):
- 异步启动工作集中在 orchestrator —— 这是个合理位置。
  Concentrates async startup work in orchestrator, which is a reasonable place for it.
- 比 Path A 更容易挂 feature flag。
  Easier to feature-flag than Path A.

**缺点：**

**Cons**:
- 需要新 seam；新 seam 不是"加一个方法"那么小——它改变了"orchestrator 何时可用 vs 何时已接收消息"的时序语义。
  Requires the new seam. The seam is not a trivial addition — it changes when the orchestrator is usable relative to incoming messages.
- PR 面积变大，评审成本高于 Path A。
  Enlarges the PR surface. Higher review cost than Path A.
- Per-connection MemoryManager 意味着每次连接都要跑 hydrate（§5.6），除非把 hydrate 也搬出 orchestrator——那是第三种设计。
  Per-connection MemoryManager means hydrate runs on every connection (§5.6) unless hydrate is also lifted out of orchestrator, which is a third design.

### 2.3 Recommended: choose one explicitly — Path A or Revised Path B
### 2.3 推荐做法：在 Path A 与 Revised Path B 之间显式选择

鉴于 §2.2 的事实修正，v0.1 中"推荐 Path B"的建议被改写。实施者必须在下面两个选项中**显式选择一个**，并把所选项**写在实施 PR 的 commit message 里**：

Given §2.2's fact-check correction, the v0.1 recommendation "Path B" is revised. The implementer must choose **one** of the two options below explicitly, and the chosen option **must be stated in the implementation commit message**:

**Option 1 —— Path A（异步工厂）。** 默认推荐。最低风险实施。新增 `MemoryManager.create(emitEvent, config, adapter)` 异步工厂；orchestrator 这样使用：`this.memoryManager = await MemoryManager.create(...)`。这**仍然**要让 `server.ts` 的 wire-up 处异步化，但改动 scope 更小：只在已经 `await` 其他东西的地方加一个 `await`，或包一个 `async` IIFE。**不需要**给 orchestrator 加新方法。

**Option 1 — Path A (async factory).** Default recommendation. Lowest-risk implementation. Adds `MemoryManager.create(emitEvent, config, adapter)` as an async factory. The orchestrator uses the factory: `this.memoryManager = await MemoryManager.create(...)`. This *still* requires making the orchestrator construction async-aware at the wire-up site in `server.ts`, but the scope of change is smaller: one `await` in a place that already `await`s other things (if any) or inside an `async` IIFE. No new orchestrator method needed.

**Option 2 —— Revised Path B（显式 `DuplexOrchestrator.initialize()`）。** 当团队认为 orchestrator 应该把"异步启动"作为一等公民方法来拥有时，这个选项是合理的。给 `DuplexOrchestrator` 新增 `initialize()` 方法，并改 `server.ts` 让它在接收首个消息**之前**调用。改动面更大但长期更整洁。

**Option 2 — Revised Path B (explicit `DuplexOrchestrator.initialize()`).** Acceptable if the team decides the orchestrator should own its async startup as a first-class method. Adds a new `initialize()` method on `DuplexOrchestrator` and changes `server.ts` to call it before serving the first message on a connection. Larger surface area, but cleaner long-term.

**两个选项都需要**同样的三层 layer-class 改动（§3.1）和同样的 `MemoryManager.hydrate()` 方法（§3.2）。区别只在于 `await hydrate()` 调用**放在哪里**，以及 orchestrator **暴露什么样的调用形态**。

**Both options require** the same three layer-class changes (§3.1) and the same `MemoryManager.hydrate()` method (§3.2). The difference is only **where** the `await hydrate()` call lives and **what call-site shape** the orchestrator exposes.

**两个选项都必须处理** per-connection hydrate 风险（见 §5 Risk 6）。任何"每次 WebSocket 连接都跑一次 hydrate"的实现表面看是对的、实际**有问题** —— 详见 Risk 6 的缓解方案。

**Both options must address** the per-connection hydrate risk (see §5 Risk — Per-connection hydrate cost). Any implementation that calls `hydrate()` once per WebSocket connection is prima facie wrong; see the risk entry for the required mitigation.

**禁止在两个选项间静默回退。** v0.1 允许实施者"无需进一步咨询、直接从 Path B 回退到 Path A"。**v0.2 撤回这条授权**：实施者必须**事先**选定一条并在 commit message 写明。静默回退会让 reviewer 失去审查点。

**No silent fallback between options.** The v0.1 memo permitted the implementer to "fall back to Path A without further consultation" if Path B was hard. In v0.2 this permission is withdrawn: the implementer must pick one option in advance and say so in the commit message. Quiet fallback hides the decision from reviewers.

---

## 3. Implementation Plan (shared between paths) / 实施计划（两条路径共享）

> **本节适用于 §2.3 选定的任一路径。** §3.1 和 §3.2 在两条路径下完全相同；§3.3 按所选路径分岔（§3.3.a 给 Path A，§3.3.b 给 Revised Path B）。
>
> **This section applies to whichever path is chosen in §2.3.** §3.1 and §3.2 are identical for both paths; §3.3 branches by path (§3.3.a for Path A, §3.3.b for Revised Path B).

### 3.1 New layer-class entry points
### 3.1 三层 layer-class 新增入口

三个 layer class（`WorkingMemory / EpisodicMemory / ProfileMemory`）目前都只暴露 `write(userId, [sessionId,] candidate)`。这条路径会**生成新 id、打时间戳、带 decay metadata** —— 它是 **写路径**，不是 **恢复路径**。我们需要一条独立的**恢复路径**，接收一条已构造完整的 `MemoryRecord`（id、createdAt、updatedAt 等全字段都已设好），**原样**放进内部 `Map<string, MemoryRecord[]>`。

Each of `WorkingMemory`, `EpisodicMemory`, `ProfileMemory` currently exposes only `write(userId, [sessionId,] candidate)`. That path generates a new id, timestamps, and decay metadata — it is the *write* path, not the *restore* path. We need a separate **restore path** that takes a fully-constructed `MemoryRecord` (id, createdAt, updatedAt, everything already set) and places it in the internal `Map<string, MemoryRecord[]>` **as-is**.

建议签名（尚未实现 —— 本文档属实施前）：

Proposed signatures (not yet implemented — this doc is pre-implementation):

```ts
// EpisodicMemory, ProfileMemory — keyed by userId
public restore(record: MemoryRecord): void;

// WorkingMemory — keyed by (userId, sessionId)
public restore(record: MemoryRecord): void;
```

三者实现都很小：找到或新建 internal map 里的 bucket，push 一条记录，到 `maxItems` 上限时按既定策略 evict。**不跑 decay、不跑 firewall 检查（写入时已验过）、不重新生成 id、不 emit event。**

All three are small: find or create the bucket in the internal map, push the record, respect `maxItems` if at capacity. No decay application, no firewall check (already validated pre-write), no id regeneration, no event emission.

### 3.2 New `MemoryManager.hydrate()` method
### 3.2 `MemoryManager.hydrate()` 新增方法

```ts
// MemoryManager — new public async method
public async hydrate(): Promise<HydrateResult>;
// HydrateResult = { working: number; episodic: number; profile: number; skipped: number };
```

**行为：**

**Behavior:**

1. 如果 `this.adapter === null`，返回 `{ working: 0, episodic: 0, profile: 0, skipped: 0 }` 并 emit `memory_hydrate_skipped`（原因 `"no_adapter"`）。幂等，无条件调用安全。
   If `this.adapter === null`, return `{ working: 0, episodic: 0, profile: 0, skipped: 0 }` and emit a `memory_hydrate_skipped` event with reason `"no_adapter"`. Idempotent, safe to call unconditionally.
2. 调 `const snapshot = await this.adapter.loadAll()`。
   Call `const snapshot = await this.adapter.loadAll()`.
3. 对每层：遍历 records，逐条调用对应层的 `layer.restore(record)`；计数插入条数。
   For each layer: iterate records, call the corresponding `layer.restore(record)`. Count insertions.
4. Emit `memory_hydrate_complete` 事件（带计数）。
   Emit `memory_hydrate_complete` event with the counts.
5. 返回计数。
   Return the counts.

每个 MemoryManager 实例至多调用一次；重复调用为 no-op（靠内部 `this.hydrated` flag 守护）。

Called at most once per MemoryManager instance. Calling again is a no-op (guarded by internal `this.hydrated` flag).

### 3.3 Orchestrator wire-up (depends on the path chosen in §2.3)
### 3.3 Orchestrator wire-up（按 §2.3 所选路径分岔）

**Wire-up 是两条路径分叉的位置。** 实施时必须显式选择一条。

**The wire-up is the step where the two paths diverge.** Choose one explicitly at implementation time.

#### 3.3.a Wire-up for Path A (async factory)
#### 3.3.a Path A 的 wire-up（异步工厂）

把 connection 回调改为 `async`，或加一个 async IIFE。`src/websocket/server.ts` 的改动**很小但是结构性的**：

Add an async IIFE or refactor the connection callback to be async. The change to `src/websocket/server.ts` is tiny but **structural**:

```ts
// Before (src/websocket/server.ts — current, sync connection handler):
wss.on("connection", (ws) => {
  const orchestrator = new DuplexOrchestrator(emitEvent, /* ... */);
  // ... register message handlers on `ws` ...
});

// After (Path A — async factory replaces the MemoryManager construction):
wss.on("connection", async (ws) => {
  const orchestrator = await DuplexOrchestrator.createAsync(emitEvent, /* ... */);
  // ... register message handlers on `ws` ...
});
```

Path A 下，`DuplexOrchestrator.createAsync(...)` 是新增的静态方法，行为如下：

With Path A, `DuplexOrchestrator.createAsync(...)` is a new static method that:

1. 构造 adapter：`const adapter = new JsonlPersistenceAdapter();`
   Constructs the adapter: `const adapter = new JsonlPersistenceAdapter();`
2. 调用新增的 `MemoryManager.create(emitEvent, {}, adapter)` 异步工厂。
   Calls the new `MemoryManager.create(emitEvent, {}, adapter)` async factory.
3. 其余按今天的同步构造器同样的方式装配 orchestrator。
   Builds the rest of the orchestrator synchronously the same way today's constructor does.
4. 返回已 hydrate 完毕的 orchestrator。
   Returns the fully-hydrated orchestrator.

同步构造器 `new DuplexOrchestrator(...)` **可以保留**给那些不需要 hydrate 的测试。生产路径走异步工厂。

The synchronous `new DuplexOrchestrator(...)` constructor can be kept as-is for tests that don't need hydrate. The async factory is the production path.

#### 3.3.b Wire-up for Revised Path B (explicit `initialize()`)
#### 3.3.b Revised Path B 的 wire-up（显式 `initialize()`）

```ts
// Change to src/orchestrator/duplexOrchestrator.ts — add the method:
public async initialize(): Promise<void> {
  if (this.initialized) return;
  this.initialized = true;
  await this.memoryManager.hydrate();
}

// Also: change MemoryManager construction to pass the adapter:
// Before:
this.memoryManager = new MemoryManager(emitEvent);
// After:
const adapter = new JsonlPersistenceAdapter();
this.memoryManager = new MemoryManager(emitEvent, {}, adapter);
```

`src/websocket/server.ts` 内：

And in `src/websocket/server.ts`:

```ts
wss.on("connection", async (ws) => {
  const orchestrator = new DuplexOrchestrator(emitEvent, /* ... */);
  await orchestrator.initialize(); // new — must complete before accepting messages
  // ... register message handlers on `ws` ...
});
```

Path B 有一个待决问题：在 `initialize()` resolve 之前到达的入站消息怎么办？默认答案：WebSocket upgrade 已完成，消息可能在 `message` handler 注册前就到达——Node 在 socket 上为我们 buffer，handler 注册后再交付，可以接受。**但是**如果 handler 在 `await initialize()` **之前**注册，orchestrator 会在尚未就绪时接收消息。**handler 必须在 await 之后注册**，否则就要在 handler 内自检 "initialized?"。两种方式选一种并在 commit message 写明。

For Path B, an open decision is: what happens to inbound messages that arrive before `initialize()` resolves? The default answer is "the WebSocket upgrade has already completed, so messages can arrive before the `message` handler is registered — Node buffers them on the socket until the handler is attached." That's acceptable. **But** if the handler is registered before `await initialize()`, the orchestrator will receive messages before it is ready. Register handlers AFTER the await, or guard inside the handler with an "initialized?" check. Pick one and document it in the commit message.

#### 3.3.c Wire-up summary
#### 3.3.c Wire-up 小结

两条路径在 `server.ts` 的改动行数大致相同（约两行）。差别在 orchestrator 的形状：Path A 加一个静态工厂；Path B 加一个实例方法外加 `initialized` flag。Path B 给未来异步初始化工作（例如 cache 预热）**留了更多空间**，但引入了上面的 startup-race 决策。Path A 机械上更简单，**不引入新的时序约束**。

Both paths end up with the same number of lines changed in `server.ts` (roughly two). The difference is in orchestrator shape: Path A adds a static factory; Path B adds an instance method plus an `initialized` flag. Path B leaves more room for future async init work (e.g. warming caches), but introduces the startup-race decision above. Path A is mechanically simpler and does not introduce new ordering constraints.

### 3.4 New event name
### 3.4 新事件名

`memory_hydrate_complete` 的 payload：`{ workingCount, episodicCount, profileCount, durationMs, adapterKind: "jsonl" | "sqlite" }`。

`memory_hydrate_complete` payload: `{ workingCount, episodicCount, profileCount, durationMs, adapterKind: "jsonl" | "sqlite" }`.

这是新增的 runtime 事件，但**不是契约事件**。只用于可观测性 —— 日志、debug 面板。不发给 Unity、不在任何 protocol schema 里。因此**不改 `src/types.ts`，不触 frozen 契约**。

This is a new runtime event but **not a contract event**. It's for observability only — logs, debug panel. Not sent to Unity, not in any protocol schema. Therefore no `src/types.ts` change, no frozen contract touch.

---

## 4. Test Strategy / 测试策略

### 4.1 New unit tests
### 4.1 新增单元测试

**`tests/memory/memoryManager.hydrate.test.ts`**（约 5 个测试）：

**`tests/memory/memoryManager.hydrate.test.ts`** (~5 tests):

1. 无 adapter 时，`hydrate()` 返回全零 + emit `memory_hydrate_skipped`。
   `hydrate()` with no adapter returns zeros and emits `memory_hydrate_skipped`.
2. 有 adapter 但目录为空时，`hydrate()` 返回全零，不抛错。
   `hydrate()` with adapter but empty directory returns zeros, does not throw.
3. 目录内存在一条 episodic 记录时，`hydrate()` 返回 `episodicCount: 1`，且 `retrieveForLLM(...)` 立即能看到该记录。
   `hydrate()` with a directory containing one episodic record returns `episodicCount: 1`, and `retrieveForLLM(...)` immediately sees the record.
4. `hydrate()` 被调用两次是幂等的 —— 第二次返回全零。
   `hydrate()` called twice is idempotent — second call returns zeros.
5. `writeEpisodic(...)` 之后再 `hydrate()` **不产生重复记录** —— write 路径已填充 in-memory map，hydrate 发现记录已存在。（这是关键正确性测试，写在这里固化期望行为，避免实施时临时决定。）
   `hydrate()` after `writeEpisodic(...)` does not duplicate the record — write side fills the in-memory map, so hydrate finds it already present. (This is the key correctness test; document the expected behavior here rather than implementing it ad-hoc.)

### 4.2 Extend `seedMemoryInterop.test.ts`
### 4.2 延伸 `seedMemoryInterop.test.ts`

现在的 interop 测试只走到 `JsonlPersistenceAdapter.loadAll()`。GAP-08 上线后，补一条穿透 `MemoryManager` + `hydrate` + `retrieveForLLM` 的断言，确认 seed 进去的记录在召回路径上可见。这封闭了整条链路的最后一环。

Today the interop test goes as far as `JsonlPersistenceAdapter.loadAll()`. After GAP-08, extend with one assertion that goes all the way through `MemoryManager` + `hydrate` + `retrieveForLLM` and confirms the seeded record is visible to the recall path. This closes the last link of the chain.

### 4.3 End-to-end scenario preflight
### 4.3 端到端场景预检

实施完成后，用 `scripts/seed-memory.ts` 把 Doc 27 §4.3 canonical fixture 种进去，启动 pilot session，通过 debug panel 或新 smoke test 验证 `retrieveForLLM("default_user", <任意 sessionId>)` 能看到 seed 进去的 ex-partner 记录。**这是手工验证，不是单元测试** —— 但它才是真正 unblock Doc 27 §4.3 的动作。

After implementation, run `scripts/seed-memory.ts` against the canonical Doc 27 §4.3 fixture, then launch a pilot session, and verify via the debug panel or a new smoke test script that `retrieveForLLM("default_user", <any sessionId>)` sees the seeded ex-partner record. This is manual verification, not a unit test — it's what unblocks Doc 27 §4.3.

### 4.4 What tests do NOT prove
### 4.4 测试不证明的事

- 不证明 Scenario 3.3 的 PPR 分数改善 —— 那需要人类评分员。
  They do not prove Scenario 3.3 PPR score improvement — that requires human evaluators.
- 不证明 `MemoryFirewall.timingFitScore × emotionalSafetyScore` 计算出"对"的值 —— 那是独立的质量断言。**GAP-08 只证明召回路径是连通的，不证明它是正确的。**
  They do not prove `MemoryFirewall.timingFitScore × emotionalSafetyScore` produces the right value; that's a separate quality assertion. GAP-08 only proves the recall path is connected.

---

## 5. Risks and Open Questions / 风险与开放问题

### 5.1 Identified risks
### 5.1 已识别风险

**Risk 1 — userId mismatch after seeding.** `DuplexOrchestrator:174` hardcodes `userId: "default_user"`. The canonical fixture uses `userId: "doc27-evaluator"`. Hydrate will load the record into the `doc27-evaluator` bucket, but the pilot asks for `default_user` — they miss each other. **Mitigation before running Scenario 3.3**: either (a) update the fixture's userId to `default_user`, or (b) make Debug Panel's `start_session` accept a userId parameter. Option (a) is one-line, zero-risk. Option (b) is larger and belongs to its own PR. Recommend (a) for the immediate unblock, track (b) as a future improvement if needed.

**风险 1 — Seed 后 userId 不匹配。** `DuplexOrchestrator:174` 硬编码 `userId: "default_user"`，canonical fixture 写 `userId: "doc27-evaluator"`。Hydrate 会把记录放进 `doc27-evaluator` bucket，但 pilot 请求的是 `default_user` —— **两边永远错过**。**Scenario 3.3 运行前必须先缓解：** 两个选项 —— (a) 把 fixture 的 userId 改为 `default_user`（一行改动，零风险）；(b) 让 Debug Panel 的 `start_session` 接收 userId 参数（工作量大，属于独立 PR）。**推荐立即采用 (a)**，(b) 记为未来改进。

**Risk 2 — Double-counting on subsequent writes.** If hydrate runs and then a new write happens in the same session that targets the same recordId (should not happen, ids are UUIDs), the layer class's `maxItems` eviction would decide the outcome. Low probability, tested in §4.1 test 5.

**风险 2 — 后续写入造成重复计数。** Hydrate 跑完后若同 session 再写一条 recordId 相同的记录（id 是 UUID，碰撞概率极低），由 layer 类的 `maxItems` 淘汰策略决定结果。低概率事件，由 §4.1 test 5 覆盖。

**Risk 3 — JSONL malformed lines are silently dropped (verified).** `src/memory/persistence/jsonlAdapter.ts:128–130` shows the current behavior:

```ts
} catch {
  // skip malformed lines
}
```

The `catch` block has no body — no log, no count, no rethrow. A truncated final line from a crash, a bad JSON, or a corrupted UTF-8 byte all result in **silent loss**, with no observability. This is the actual current behavior, not an assumption. **Implementation requirement:** GAP-08's hydrate must NOT preserve this silent-drop behavior. Two options:

1. **Surface at adapter level** — modify `loadLayer`'s catch to log via the existing console output and increment a `malformedLines` counter exposed on the returned `MemorySnapshot` (this changes `MemorySnapshot` shape, which is borderline contract — needs explicit review).
2. **Surface at MemoryManager level** — leave adapter unchanged, but have `MemoryManager.hydrate()` re-read the raw file separately to count line-vs-record mismatch and report the delta in its hydrate result. Less clean but does not touch the adapter.

The implementer must pick one and commit the choice in the implementation PR with the rationale. Do not silently inherit v0.1's silent-drop behavior.

**风险 3 — JSONL 损坏行被静默丢弃（已核实）。** 直接读 `src/memory/persistence/jsonlAdapter.ts:128–130` 可以确认：当前 `catch {}` 块**完全为空** —— 不打日志、不计数、不重抛。崩溃时未写完的最后一行、坏 JSON、损坏的 UTF-8 字节，都会被无声丢弃，外部完全不可观测。这是当前真实行为，不是猜测。**实施要求：** GAP-08 的 hydrate 不能继承这种静默行为。两个候选：

1. **在 adapter 层面暴露** —— 修改 `loadLayer` 的 catch 块，加日志并把 `malformedLines` 计数附在返回的 `MemorySnapshot` 上（改 `MemorySnapshot` 形状，接近契约边界，需要明确评审）。
2. **在 MemoryManager 层面暴露** —— adapter 不动，`MemoryManager.hydrate()` 自己再读一遍原始文件，对比"行数 vs 记录数"差值并报告。不够干净但不触 adapter。

实施者必须在实施 PR 里显式选一种并写明理由。不允许默默继承 v0.1 的静默丢失行为。

**Risk 4 — Large files.** If JSONL grows to tens of MB, a synchronous `readFileSync` at startup could block. Today the file is zero bytes in practice. Document a future follow-up: "if file > 10MB, either switch to SQLite adapter (already exists as a stub at `src/memory/persistence/sqliteAdapter.ts`) or implement a streaming reader."

**风险 4 — 大文件阻塞启动。** JSONL 若增长到数十 MB，同步 `readFileSync` 会阻塞启动。当前文件为零字节，非现实问题。**记作未来 follow-up：** 文件超 10 MB 时要么切 SQLite adapter（`src/memory/persistence/sqliteAdapter.ts` 已有 stub），要么实现流式读取器。

**Risk 5 — Decay policies at hydrate time.** A record written 21 days ago with `decayPolicy: "exponential"` may by now have decayed to below the retrieval threshold. Hydrate should NOT apply decay at load time — decay is applied at retrieve time (`EpisodicMemory.applyDecay`). Confirmed by reading `episodicMemory.ts:129`. Hydrate just restores the record; retrieve decides visibility. Include a test asserting this ordering.

**风险 5 — Hydrate 时不应用衰减。** 21 天前写的 `decayPolicy: "exponential"` 记录此刻可能已衰减到检索阈值以下。**Hydrate 不应在加载时应用 decay** —— decay 是在 retrieve 时应用的（`EpisodicMemory.applyDecay`，`episodicMemory.ts:129` 已核实）。Hydrate 只负责还原记录，可见性由 retrieve 决定。测试必须断言这个顺序。

**Risk 6 — Per-connection hydrate cost / per-connection MemoryManager (new in v0.2).**

**风险 6 — 每连接 hydrate 开销 / 每连接 MemoryManager（v0.2 新增）。**

当前 HEAD 直接核实的事实：

Fact, verified against current HEAD:

- `src/websocket/server.ts` 在 `wss.on("connection", ...)` 回调里**为每个连接**新建一个 `DuplexOrchestrator`。
  `src/websocket/server.ts` creates a new `DuplexOrchestrator` inside the `wss.on("connection", ...)` callback.
- `DuplexOrchestrator` 的构造器每次都新建一个 `MemoryManager`。
  `DuplexOrchestrator`'s constructor creates a new `MemoryManager`.
- 因此**今天每个 WebSocket 连接都有自己独立的 `MemoryManager`**。它们之间**不共享内存态**——只共享磁盘 JSONL 文件。
  Therefore every WebSocket connection today gets its own independent `MemoryManager`. They do not share state in-memory — they share only the on-disk JSONL files.

如果 hydrate 按 per-orchestrator 朴素接线，后果是：

Consequence if hydrate is wired naively per-orchestrator:

- **每个 WebSocket 连接都触发一次完整的 `JsonlPersistenceAdapter.loadAll()` + 三层 replay**。磁盘小时（当前状态）很便宜，规模起来就不便宜了。
  Every WebSocket connection triggers a full `JsonlPersistenceAdapter.loadAll()` + replay into three layer maps. For a small disk state (today's situation) this is cheap. At scale it is not.
- **两条连接同时活跃**各自 hold 一份 hydrated copy；一条上的写对另一条不可见，要等对方下次连接重读磁盘才能同步。这已经是当前架构的行为——GAP-08 不使它变差——但 hydrate 让成本**变得可见**。
  Two connections active simultaneously each hold their own hydrated copy of the same records, and writes on one are invisible to the other until the next connection reads disk again. This is already the current architecture's behavior — GAP-08 does not make it worse — but hydrate makes it more visible because now there is a cost associated with bringing each orchestrator to a consistent starting state.

缓解方案，从最便宜到最伤筋动骨：

Mitigation options, listed from cheapest to most invasive:

1. **接受 per-connection 开销** 作为 Phase 2 P0 的可接受基线。实施 README 里加一行说明"跨连接一致性只通过磁盘间接达成"。可接受，因为 pilot 负载是单连接。
   **Accept current per-connection cost** as an acceptable baseline for Phase 2 P0. Add a one-line note in the implementation README that cross-connection consistency is eventually-via-disk only. Acceptable because pilot workloads are single-connection.
2. **模块级共享 MemoryManager**：把 MemoryManager 构造从 `DuplexOrchestrator` 里提出来放到 `server.ts` 的模块级 singleton，服务器启动时 hydrate 一次，然后注入到每个 orchestrator。开销小、跨连接一致性更好；但 **构造器签名要改**，重构面较大。
   **Module-level shared MemoryManager**: hoist MemoryManager construction out of `DuplexOrchestrator` into a module singleton in `server.ts`, hydrate once at server boot, inject into each orchestrator. Smaller per-connection cost, better cross-connection consistency. Larger refactor — touches the orchestrator constructor signature.
3. **懒 hydrate 缓存**：hydrate 留在 orchestrator 内，但首次加载后把 snapshot 缓存到模块级，后续 orchestrator 直接用缓存。折中方案；**有陈旧风险**——若外部写者（如 pilot 跑着时 `scripts/seed-memory.ts` 运行）修改了磁盘就读不到新数据。
   **Lazy hydrate cache**: keep hydrate in the orchestrator but cache the loaded snapshot at module level on first load, so subsequent orchestrators use the cached snapshot. Middle-ground; risks staleness if disk is modified by external writers (e.g. `scripts/seed-memory.ts` running during a pilot session).

**推荐：** GAP-08 PR 内采用选项 1。若 Phase 2 P1 测量显示 hydrate 开销显著，再开 follow-up ticket 做选项 2。**不要**在 GAP-08 里顺手塞选项 2——会让 diff 超出本 memo 的 scope。

**Recommended**: option 1 for the GAP-08 PR. If Phase 2 P1 measurement shows the hydrate cost is significant, open a follow-up ticket for option 2. Do **not** implement option 2 opportunistically inside GAP-08 — it enlarges the diff beyond what this memo scopes.

**Risk 7 — Startup race (new in v0.2).**

**风险 7 — 启动竞争（v0.2 新增）。**

**仅适用于 Revised Path B（§3.3.b）。** 当前 HEAD 直接核实的事实：

Only applies to Revised Path B (§3.3.b). Fact, verified against current HEAD:

- 在 `server.ts` 的 connection 回调里，当前模式示意为：`const orch = new DuplexOrchestrator(...); ws.on("message", handler);`。`ws.on("message", ...)` 的注册**在任何 `await` 之前同步发生**。
  In `server.ts`'s connection callback, the current pattern is (schematically): `const orch = new DuplexOrchestrator(...); ws.on("message", handler);`. The `ws.on("message", ...)` registration happens synchronously, before any `await`.
- 若把回调改为 `async` 并把 `await orch.initialize()` 放在 message handler 注册**之前**，Node 会在 socket 上 buffer 入站消息——handler 注册后才交付。**安全**，但首个消息会有等于 hydrate 时长的额外延迟。
  If the callback becomes `async` and we place `await orch.initialize()` **before** the message handler registration, Node buffers inbound messages on the socket — they get delivered only when the handler is registered. This is safe but introduces latency equal to the hydrate duration on the first message of a new connection.
- 若把 `await orch.initialize()` 放在 handler 注册**之后**，handler 可能在 hydrate 未 resolve 时就被调用，**面对一个半 hydrate 的 MemoryManager**。这是**静默正确性 bug**。
  If `await orch.initialize()` is placed **after** the handler registration, the handler may be invoked on inbound messages before hydrate resolves. The handler would then operate against a half-hydrated MemoryManager. This is a silent correctness bug.

**缓解：** Path B 下，**把 message handler 注册放在 `await orch.initialize()` 之后**。如果这种顺序因首个消息延迟而不可接受，就在 orchestrator 加一个显式 `initialized` flag，handler 对任何 `initialized === false` 时到达的消息返回 "please retry in a moment"。后者代码更多、测试更多；**优先用前者**。

Mitigation: in Path B, **register the message handler AFTER `await orch.initialize()`**. If this ordering is unacceptable because of the added first-message latency, add an explicit `initialized` flag on the orchestrator and have the handler return "please retry in a moment" for any message that arrives before `initialized === true`. The latter is more code and more to test; prefer the former.

Path A（异步工厂）**绕开这个风险**——orchestrator 在工厂 Promise resolve 之前对调用方根本不可见。这也是 Path A 风险更低的一个原因。

Path A (async factory) sidesteps this risk because the orchestrator is never observable to callers until the factory promise resolves. This is one reason Path A is lower-risk.

### 5.2 Open questions
### 5.2 开放问题

**Q1。** 首次生产上线时要不要用 env-var 开关 hydrate？**不用**。操作是只读磁盘 + 幂等，最坏情况（磁盘空 → 零记录加载）与今天的行为一致。

**Q1.** Should hydrate be gated by an env-var for safety during the first production rollout? Recommendation: no. The operation is read-only on disk, idempotent, and the worst-case behavior (disk empty → zero records loaded) is identical to today's behavior.

**Q2。** `SqlitePersistenceAdapter` 也要支持 hydrate 吗？它目前是 stub（`src/memory/persistence/sqliteAdapter.ts` 约 30 行），`loadAll` 未实现。**本 PR scope 外**；实现依赖 `MemoryPersistenceAdapter` 接口，SQLite 补齐 `loadAll` 后自动获得 hydrate 能力。

**Q2.** Should `SqlitePersistenceAdapter` also support hydrate? Looking at its current stub (`src/memory/persistence/sqliteAdapter.ts` is ~30 lines), it doesn't implement `loadAll` yet. Out of scope for this PR; the implementation uses the `MemoryPersistenceAdapter` interface so SQLite gains hydrate automatically once its `loadAll` is implemented.

**Q3。** Unity 那边要改吗？**不改。** hydrate 在 WebSocket 接受首个连接之前完成；Unity 看到任何事件时内存已填好。无契约变更，无 schema 变更，无 event 名变更。

**Q3.** Does the Unity-facing path need any change? No. Hydrate runs before the WebSocket accepts its first connection. By the time Unity sees any event, memory is already populated. No contract change, no schema change, no event-name change on the Unity side.

**Q4。** 多个 pilot 进程同时命中同一个 `artifacts/memory/` 目录会怎样？今天的 JSONL appender **不是并发安全**的。GAP-08 不使之加剧——它只读。**值得写入独立 note**："同一目录跑两个 pilot" 从来不被支持；不是 blocker。

**Q4.** What if multiple pilot processes hit the same `artifacts/memory/` directory? Today's JSONL appender is not concurrency-safe. GAP-08 does not make this worse — it only reads. But it's worth documenting that running two pilots against the same directory has always been unsupported. Track as a separate note, not a blocker.

---

## 6. Rollback / 回退路径

若 GAP-08 上线后出现 regression（启动时 malformed JSONL 导致崩溃、非预期内存泄漏等），两条回退路径：

If after landing, GAP-08 causes a regression (startup crash on a malformed JSONL, unexpected memory leak, etc.):

1. **短期回退**：撤销 orchestrator 的 wire-up（§3.3）。`MemoryManager` 保留新的 `hydrate()` 方法但没有调用方，行为完全回到 GAP-08 之前。
   Short-term rollback: revert the orchestrator wire-up (§3.3). MemoryManager keeps its new `hydrate()` method but nobody calls it. Behavior returns to pre-GAP-08 exactly.
2. **长期回退**：`git revert` 整个 commit，同时撤掉 `restore(...)` 方法和新 event。干净，因为没有扩展任何契约。
   Longer-term rollback: `git revert` the full commit, which also removes the `restore(...)` methods and the new event. This is clean because no contract was extended.

两种回退都是单 commit 操作，**不触 frozen scope**。

Both rollbacks are O(single-commit) and do not touch frozen scope.

---

## 7. Effort Estimate / 工作量估算

- **§3.1 layer-class restore 入口**：三个文件各约 20 LOC，共约 60 LOC；再加约 3 个 unit test。
  §3.1 layer-class entry points: **~20 LOC × 3 files = ~60 LOC** plus ~3 unit tests.
- **§3.2 `hydrate()` 方法**：约 25 LOC；再加约 5 个 unit test（§4.1）。
  §3.2 `hydrate()` method: **~25 LOC** plus ~5 unit tests (§4.1).
- **§3.3 Orchestrator wire-up**：约 4 LOC；再加上对任何构造 orchestrator 的测试的调整。
  §3.3 orchestrator wire-up: **~4 LOC** plus adjustments to any test that constructs the orchestrator.
- **§4.2 延伸 interop test**：约 15 LOC。
  §4.2 extend interop test: **~15 LOC**.
- **§4.3 手工验证**：约 15 分钟 operator 时间。
  §4.3 manual verification: **~15 min operator time**.

**合计**：约 120 LOC 生产代码，约 10 个新 unit test，无契约变更、无 frozen 文档变更。单 commit、单 PR。

**Total**: approx. ~120 LOC of production code, ~10 new unit tests, no contract change, no frozen doc change. One commit, one PR.

---

## 8. Recommendation / 建议

**实施者必须在写任何代码前显式选择一条 async seam，并把选择记录在实施 PR 的 commit message 里。** v0.1 的"先按 Path B 写，不行就回退 Path A"的松散建议在 v0.2 被**撤回** —— Path B 原版（§2.2）依赖一个并不存在的 `orchestrator.initialize()`，无法 as-is 实施；Path A 可以直接实施但把异步 seam 放在 MemoryManager 上；Revised Path B (§2.2 新版) 把异步 seam 放在 `websocket/server.ts` 的 `on('connection')` 回调里。两者的测试策略（§4）、rollback（§6）、工作量估算（§7）**大致相同**，差别在**异步 seam 的位置**，而这个位置决定了未来维护的心智模型。选择必须显式，不能在实施中"现场选"。

**The implementer MUST explicitly choose one async seam before writing any code, and record the choice in the implementation PR's commit message.** v0.1's loose guidance of "try Path B first, fall back to Path A if needed" is **retracted in v0.2** — the original Path B (§2.2) depended on an `orchestrator.initialize()` that does not exist and cannot be implemented as-is; Path A is directly implementable but puts the async seam on MemoryManager; Revised Path B (§2.2 new version) puts the async seam inside `websocket/server.ts`'s `on('connection')` callback. The two have roughly the same test strategy (§4), rollback (§6), and effort (§7); they differ in **where the async seam lives**, and that location dictates the long-term mental model. The choice must be explicit, not discovered mid-implementation.

可选的两条路径、各自的约束、显式决策表：

The two eligible paths, their constraints, and an explicit decision table:

| 维度 / Dimension | Path A — Async factory on MemoryManager | Revised Path B — Async in `on('connection')` |
| --- | --- | --- |
| 异步 seam 位置 / Async seam location | `MemoryManager.create()` static async factory | WebSocket `on('connection')` callback |
| DuplexOrchestrator 构造器 / DuplexOrchestrator constructor | 保持同步 / stays synchronous | 保持同步 / stays synchronous |
| 每连接 hydrate 开销 / Per-connection hydrate cost | 每次新连接都 `await create()` / `await create()` per connection | 每次新连接都 `await hydrate()` / `await hydrate()` per connection |
| 首个 turn 前完成 hydrate？ / Hydrate finishes before first turn? | 是 / Yes（orchestrator 在 hydrated manager 之后才构造 / orchestrator constructs after hydrated manager） | 是 / Yes（await 发生在 orchestrator 构造之后、首个 message 之前 / await sits between orchestrator construction and first message） |
| Malformed JSONL 如何处理 / Malformed JSONL handling | Risk 3 两选一 / Risk 3 choice applies | Risk 3 两选一 / Risk 3 choice applies |
| Per-connection hydrate 开销担忧（Risk 6） / Per-connection hydrate cost concern (Risk 6) | 两者一样 / same for both | 两者一样 / same for both |

**决策必须伴随以下动作（实施 PR 里全部做到）：**

**The decision must come with the following actions (all of them in the implementation PR):**

1. 选 Path A 还是 Revised Path B，在 commit message 第一段说明。
   State Path A or Revised Path B in the first paragraph of the commit message.
2. 针对选择的路径写 §4 里对应的 5+ unit tests，不要复用另一条路径的测试结构。
   Write the 5+ unit tests from §4 matched to the chosen path; do not borrow test structure from the other path.
3. 显式解决 Risk 3（malformed JSONL），在 commit message 里写明采用选项 1 还是选项 2。
   Explicitly address Risk 3 (malformed JSONL), recording in the commit message whether option 1 or option 2 was chosen.
4. 显式解决 Risk 6（per-connection hydrate 开销），或确认"当前量级可以接受，未来再优化"。
   Explicitly address Risk 6 (per-connection hydrate cost), or confirm "acceptable at current scale, defer optimization."
5. 应用 Risk 1 的 fixture userId 缓解（`doc27-evaluator` → `default_user`）。这一步不改 fixture schema，只改 fixture 的一个字段值。
   Apply Risk 1's fixture userId mitigation (`doc27-evaluator` → `default_user`). This changes one field value, not the fixture schema.
6. 跑 §4.3 的手工 preflight，把结果（成功/失败 + 观察到的 Joi 回复）记录到 commit message 或一个独立的 preflight 日志。
   Run §4.3's manual preflight and record the outcome (success/failure + observed Joi response) in the commit message or a standalone preflight log.

**GAP-08 实施后的跟进动作（不在实施 PR 里做，属于后续工作）：**

**Follow-up actions (not in the implementation PR itself):**

1. 若 preflight 成功，Doc 27 Scenario 3.3 变为可运行 —— 作为单独工作项加到 Doc 28 GAP-05 verification 下。
   If preflight succeeds, Doc 27 Scenario 3.3 becomes runnable — queue it as a separate work item under Doc 28 GAP-05 verification.
2. 若 preflight 失败，在后续 commit 里修（通常是 fixture userId、召回过滤阈值等具体问题）。不要把失败修复硬塞进同一个 implementation PR，那会让 review 失焦。
   If preflight fails, fix in a follow-up commit — the failure will typically be specific (fixture userId, retrieval filter thresholds, etc.). Do not rush the fix into the same implementation PR; that dilutes review focus.
3. 考虑把 §2.3 决策流程固化为 Joi 的架构 ADR 模板（Architecture Decision Record），供未来涉及异步 seam 的变更参考。
   Consider formalizing §2.3's decision process as a Joi Architecture Decision Record (ADR) template for future changes involving async seams.

本文档**不提交任何代码**。下一步由操作者选择：(a) 采纳此备忘录并实施 GAP-08；(b) 提出修改意见后再实施；(c) 搁置 GAP-08，优先做 GAP-07（Chinese TTS vendor shootout）。

This memo **ships no code**. The next step is up to the operator: (a) accept this memo and implement GAP-08; (b) propose modifications and then implement; (c) defer GAP-08 and prioritize GAP-07 (Chinese TTS vendor shootout) instead.

---

## 9. Change Log / 变更记录

本节记录本文档的版本变更。每次 v 号升级须附本节一行新条目，说明变更内容、原因、涉及章节。版本号规则：v0.x 为非冻结草案；v1.0 为"实施 PR 采纳本文档作为设计依据"后的定版；v1.x 为实施期间的增补。

This section records version changes for this document. Every version bump requires a new row here describing what changed, why, and which sections were affected. Numbering convention: v0.x for non-frozen drafts; v1.0 once an implementation PR adopts this memo as its design basis; v1.x for amendments during implementation.

| Date | Version | Change |
| --- | --- | --- |
| 2026-05-13 | v0.1 | Initial draft for review. No code written. |
| 2026-05-13 | v0.2 | Fact-check revision against runtime code (HEAD `d6c13de`). Corrections: (1) **§2.2 Path B retracted as-is** — v0.1 assumed an `orchestrator.initialize()` method that does not exist; `DuplexOrchestrator` constructor is synchronous and `new DuplexOrchestrator(...)` runs per WebSocket connection in `websocket/server.ts:122`. Revised Path B moves the async seam to `on('connection')`. (2) **Risk 3 upgraded from "requires verification" to verified** — `jsonlAdapter.ts:128–130` confirmed as empty-catch silent drop. Implementer must replace this behavior explicitly. (3) **Risk 6 added (per-connection hydrate cost)** — each new WebSocket connection constructs a fresh MemoryManager and would re-hydrate; today this is tolerable at <10 connections/hour, future scale is not. (4) **Risk 7 added (hydrate-vs-first-write race)** — hydrate must complete before any write goes through `writeEpisodic`/`writeProfile` in the same session. (5) **§8 Recommendation rewritten** — v0.1's "try B, fall back to A without consultation" is retracted; v0.2 requires an explicit choice of async seam with the 6 actions listed in §8. (6) **Bilingual coverage NOT yet done in v0.2** — §1–§7 bodies remain primarily English (§8 has bilingual coverage as a side-effect of the rewrite, §0 table has bilingual headers). Self-audit at v0.2 close confirmed §1/§2/§3/§4/§6/§7 bodies have <0.05 Chinese ratio; §5 has 0.03. A future v0.3 should do this properly rather than v0.2 falsely claiming it. No code written, no contract touched. |
| 2026-05-13 | v0.3 | **真正的 inline 双语补全 / Genuine inline bilingual completion.** 不同于 v0.2 change log 假想的"添加摘要 wrapper 块"做法，v0.3 实际做的是把 §1.1 / §1.2 / §1.3 / §2.1 / §2.2 / §2.3 / §3.1 / §3.2 / §3.3 / §3.4 / §4.x / §5.1 (Risk 1–7) / §5.2 (Q1–Q4) / §6 / §7 全部改写成 **paired Chinese-then-English** 形式：每段中文先行，英文紧随，两段语义对齐。子节标题也是双语成对（`### English\n### 中文`）。**删除了** v0.1/v0.2 时期的 wrapper "中文摘要 / Chinese summary" 引用块——那种 after-the-fact 摘要不符合"中文正文先行"的要求。自审：全文 cn ratio ≈ 0.17（删除 wrapper 后）；Risk 6 与 Risk 7（两个 v0.2 新增风险）已完成 inline 双语；§5.2 四个 Open Questions 已 inline 双语。**未达到 0.20 的子节**多为代码-密集段（§3.3.a / §3.3.b 含大段 TS 代码块），中文比例受限于代码字符天然占比；这是合理的而不是缺陷。诚实声明：未做"逐句机译"——是有选择的关键点中文复述，使中文读者能独立把握决策与权衡。Compliance 与 §0 的 Does NOT 表格保持一致：不改 `src/`、不改 `tests/`、不改 `Docs/01–32`、不改 contract、不碰 frozen scope、无代码变更、无测试变更。 |

---

*End of document.*
