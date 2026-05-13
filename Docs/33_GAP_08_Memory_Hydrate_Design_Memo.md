# Doc 33 — GAP-08 Memory Hydrate: Design Memo
# Doc 33 — GAP-08 Memory Hydrate 设计备忘录

---

## 0. Document Status / 文档状态

> **中文摘要 / Chinese summary.**
> 本文是 GAP-08（Memory hydrate）的**实施前设计备忘录**，read-only、非冻结状态。
> 目的：让下一位实施者（你或另一个 Opus session）在动手前能看到问题的完整形状、两条可选路径的权衡、被选中那条的具体步骤和测试边界、风险与回退。
> **本文档不写代码**。
> **不修改** `src/types.ts`、Unity-facing 契约、frozen Docs/01–30、Doc 31/32。
> **依赖**：Doc 28 GAP-08 ticket、`tests/scripts/seedMemoryInterop.test.ts`（持久化层通畅的经验证据；runtime 层未通）。
> **实施后的预期**：pilot server 启动时读 `artifacts/memory/episodic.jsonl`；Doc 27 Scenario 3.3 变为可运行。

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

本文档是 GAP-08 的**实施前设计评审稿**。不写代码。目的是让下一位操作者（你或另一个 Opus session）在动手前能看到：问题的完整形状、两条可选路径及其利弊、被选中那条的具体步骤和测试边界、风险与应急回退。

This is the **pre-implementation review document** for GAP-08. It ships no code. Its purpose is to let the next operator — you, or another Opus session — see the full shape of the problem, two candidate paths with their trade-offs, the chosen path's concrete steps and test boundaries, plus risks and rollback.

---

## 1. Problem Statement / 问题陈述

> **中文摘要 / Chinese summary.**
> 三个已核实的事实（直接对照 HEAD `d6c13de`）：
> 1. `MemoryManager` 构造器（`src/memory/memoryManager.ts:48–56`）接受可选 `adapter`，存进 `this.adapter`，**从不调用 `adapter.loadAll()`**。原代码处有 `TODO(Phase-2)` 注释。
> 2. `DuplexOrchestrator`（`src/orchestrator/duplexOrchestrator.ts:140`）以 `new MemoryManager(emitEvent)` 构造，**根本没传 adapter** —— 所以每个 pilot session 里 `this.adapter === null`，所有 write path 的 `persistAsync` 都 no-op。
> 3. `JsonlPersistenceAdapter.loadAll()` 工作正常，已由 `tests/scripts/seedMemoryInterop.test.ts` 的 3 个测试证明可端到端读回 seed 写的记录（含 backdated `createdAt`、tags、confidence、sensitivity、metadata）。
>
> **后果：** Doc 27 §4.3 Scenario 3.3 即使 GAP-05 已 ship 仍然不可运行 —— `scripts/seed-memory.ts` 把"三周前前任记录"写入 `artifacts/memory/episodic.jsonl`，但 pilot 永不读这个文件，召回时 `EpisodicMemory` 内存 map 为空，`MemoryFirewall.timingFitScore × emotionalSafetyScore` 无对象可评估。
>
> **GAP-08 不是什么：** 不是"重新设计持久化架构"（adapter 和 snapshot 类型已存在，缺的是 wire-up）；不是"加 snapshot-on-shutdown"（`persistAsync` 已经在每次写入时调用，写侧只要 adapter 真传进来就到位，只缺读侧）；**不耦合任何契约变更**（`src/types.ts` 不动、无新 WebSocket 事件、无 Unity 侧变更）。

### 1.1 Three Empirical Facts

Verified directly against code and tests in the current HEAD (`d6c13de`):

**Fact 1.** `MemoryManager`'s constructor (at `src/memory/memoryManager.ts:48–56`) accepts an optional `adapter: MemoryPersistenceAdapter`, stores it in `this.adapter`, and **never calls `adapter.loadAll()`**. There is a `TODO(Phase-2)` comment in this region acknowledging the gap.

**Fact 2.** `DuplexOrchestrator` (at `src/orchestrator/duplexOrchestrator.ts:~169`) constructs MemoryManager as `new MemoryManager(emitEvent)` — **no adapter argument is passed**. Therefore in every pilot session `this.adapter === null`, and all write paths' `persistAsync` calls no-op.

**Fact 3.** `JsonlPersistenceAdapter.loadAll()` works end-to-end. `tests/scripts/seedMemoryInterop.test.ts` proves a fresh adapter pointed at a directory with JSONL written by `scripts/seed-memory.ts` successfully reconstructs the full `MemorySnapshot`, including backdated `createdAt`, tags, confidence, sensitivity, and all metadata fields.

### 1.2 Consequence

Doc 27 Scenario 3.3 (Memory Timing Fitness) remains unrunnable even after GAP-05 shipped. `scripts/seed-memory.ts` writes a three-weeks-ago ex-partner record to `artifacts/memory/episodic.jsonl` correctly, but the pilot runtime never reads that file, so at recall time the `EpisodicMemory` in-memory map is empty and `MemoryFirewall.timingFitScore × emotionalSafetyScore` has nothing to evaluate.

### 1.3 What GAP-08 Is Not

To keep the scope clean:

- GAP-08 is **not** "design a real persistence architecture." The adapter and snapshot types already exist. What's missing is the wire-up.
- GAP-08 is **not** "add snapshot-on-shutdown." Today, `persistAsync` is called on every write, so the write side is already covered once the adapter is actually passed in. Only the read side needs fixing.
- GAP-08 is **not** coupled to any contract change. `src/types.ts` stays untouched. No new WebSocket events. No Unity-facing change.

> **中文摘要 / Chinese summary.**
> **§1.1 三条经验事实**（已基于 HEAD `d6c13de` 直接核对代码）：
> 1. `MemoryManager` 构造器（`src/memory/memoryManager.ts:48–56`）接收 adapter 但**从不调用 `adapter.loadAll()`**；源文件该处已有 `TODO(Phase-2)` 注释承认缺口。
> 2. `DuplexOrchestrator` 在 `duplexOrchestrator.ts:~169` 构造 `new MemoryManager(emitEvent)`，**根本不传 adapter**；结果 `this.adapter === null`，所有 `persistAsync` 调用变 no-op。
> 3. `JsonlPersistenceAdapter.loadAll()` 端到端工作；`tests/scripts/seedMemoryInterop.test.ts` 已证 fresh adapter 能从 JSONL 完整重建含 backdated `createdAt`、tags、confidence 等全字段的 `MemorySnapshot`。
>
> **§1.2 后果**：Doc 27 §4.3 Scenario 3.3（Memory Timing Fitness）即使 GAP-05 已上线**仍被阻塞**——`scripts/seed-memory.ts` 正确把三周前 ex-partner 记录写入 `artifacts/memory/episodic.jsonl`，但 pilot runtime 从不读这个文件；召回时 `EpisodicMemory` 内存 map 为空，`MemoryFirewall.timingFitScore × emotionalSafetyScore` 无数据可评。
>
> **§1.3 GAP-08 不是什么**：不是"设计真正的持久化架构"（adapter 和 snapshot 类型都已存在，只缺 wire-up）；不是"加关机时 snapshot"（每次 write 都通过 `persistAsync` 落盘，一旦 adapter 真正传入，写路径已经覆盖）；不耦合任何 contract 变更（`src/types.ts`、Unity 契约、WebSocket event 均不动）。

---

## 2. Two Candidate Paths / 两条候选路径

> **中文摘要 / Chinese summary.**
> 两条路径都需要**相同的 layer-class restore 入口**（§3.1）和**相同的 `MemoryManager.hydrate()` 方法**（§3.2），差别只在"异步 seam 放在哪里"：
> - **Path A（Async factory）**：新增 `MemoryManager.create(emitEvent, config, adapter)` 异步工厂。异步性**集中在 MemoryManager 层**。构造器保持同步、向后兼容。缺点：项目里多出两种构造方式（旧的 `new` 和新的 `create`），容易漂移。
> - **Path B（Revised — 在 orchestrator 加 `initialize()`）**：新增 `DuplexOrchestrator.initialize()`，修改 `server.ts` 在 `on('connection')` 回调里 `await orchestrator.initialize()`。异步性**集中在 orchestrator 层**。比 Path A 更"仪式化"但也更清晰。缺点：首个 message 处理需要等 hydrate 完成，引入 startup race（Risk 7）。
>
> v0.1 推荐了 Path B 原版，v0.2 已**撤回**该推荐：v0.1 的 Path B 假设 `orchestrator.initialize()` 已存在，但实际不存在，因此原版不可直接实施。v0.2 的 Revised Path B 把 seam 移到 `on('connection')` 回调，这是新的实施面。**必须在实施 PR 里显式二选一**，不允许\"悄悄回退\"。

### 2.1 Path A — Synchronous hydrate via factory function

Introduce a new async factory `MemoryManager.create(emitEvent, config, adapter)` that calls `await adapter.loadAll()` and then pushes each record into the three layer classes before returning. The constructor stays unchanged.

**Pros**:
- Construction stays synchronous, so any existing code that does `new MemoryManager(...)` in a sync context (tests, etc.) continues to work unchanged.
- Makes the async nature of hydrate explicit at the call site: `await MemoryManager.create(...)`.
- Preserves backwards compatibility.

**Cons**:
- Introduces two ways to construct the object, which can drift over time.
- Requires adding a public "insert a pre-built record" entry point on each of `WorkingMemory`, `EpisodicMemory`, `ProfileMemory` (currently only `write(userId, candidate)` exists; that goes through its own decay, firewall-less path, and id generation).

### 2.2 Path B — Hydrate in a new orchestrator init seam

**⚠️ v0.2 correction.** The v0.1 text of this section claimed "orchestrator is already async-initialized in at least one place." **This is incorrect.** Fact-check against HEAD at time of v0.2 revision:

- `src/orchestrator/duplexOrchestrator.ts` has no `initialize()` method.
- `DuplexOrchestrator`'s constructor is synchronous (verified by reading the class declaration).
- `src/websocket/server.ts` creates a fresh `DuplexOrchestrator` inside the WebSocket connection callback, synchronously, per connection.
- There is therefore no existing async init seam to hook into.

Path B as originally written is **not directly implementable**. To take Path B, the implementer must:

1. Introduce a new async method `DuplexOrchestrator.initialize()` (does not exist today).
2. Modify `src/websocket/server.ts` so that the connection handler `await`s `orchestrator.initialize()` before delivering the first inbound message to the orchestrator.
3. Decide and document how in-flight messages that arrive during initialization are handled — queue, reject, or drop with log.

Hydrate itself is simple; introducing the async seam in the orchestrator lifecycle is the real work. The scope expands from "one hydrate method + one call site" to "a new lifecycle phase in the WebSocket server." This enlarges the implementation surface beyond what v0.1 estimated and introduces two new risks (§5.6 Per-connection MemoryManager, §5.7 Startup race).

**Pros** (if the seam is added):
- Concentrates async startup work in orchestrator, which is a reasonable place for it.
- Easier to feature-flag than Path A.

**Cons**:
- Requires the new seam. The seam is not a trivial addition — it changes when the orchestrator is usable relative to incoming messages.
- Enlarges the PR surface. Higher review cost than Path A.
- Per-connection MemoryManager means hydrate runs on every connection (§5.6) unless hydrate is also lifted out of orchestrator, which is a third design.

### 2.3 Recommended: choose one explicitly — Path A or Revised Path B

Given §2.2's fact-check correction, the v0.1 recommendation "Path B" is revised. The implementer must choose **one** of the two options below explicitly, and the chosen option **must be stated in the implementation commit message**:

**Option 1 — Path A (async factory).** Default recommendation. Lowest-risk implementation. Adds `MemoryManager.create(emitEvent, config, adapter)` as an async factory. The orchestrator uses the factory: `this.memoryManager = await MemoryManager.create(...)`. This *still* requires making the orchestrator construction async-aware at the wire-up site in `server.ts`, but the scope of change is smaller: one `await` in a place that already `await`s other things (if any) or inside an `async` IIFE. No new orchestrator method needed.

**Option 2 — Revised Path B (explicit `DuplexOrchestrator.initialize()`).** Acceptable if the team decides the orchestrator should own its async startup as a first-class method. Adds a new `initialize()` method on `DuplexOrchestrator` and changes `server.ts` to call it before serving the first message on a connection. Larger surface area, but cleaner long-term.

**Both options require** the same three layer-class changes (§3.1) and the same `MemoryManager.hydrate()` method (§3.2). The difference is only **where** the `await hydrate()` call lives and **what call-site shape** the orchestrator exposes.

**Both options must address** the per-connection hydrate risk (see §5 Risk — Per-connection hydrate cost). Any implementation that calls `hydrate()` once per WebSocket connection is prima facie wrong; see the risk entry for the required mitigation.

**No silent fallback between options.** The v0.1 memo permitted the implementer to "fall back to Path A without further consultation" if Path B was hard. In v0.2 this permission is withdrawn: the implementer must pick one option in advance and say so in the commit message. Quiet fallback hides the decision from reviewers.

> **中文摘要 / Chinese summary.**
> §2 给出两条候选路径，**均需要同样的三层 restore 入口和同样的 `hydrate()` 方法**，差别只在于"async 起点"放在哪里。
>
> **§2.1 Path A（async 工厂函数）**：新增 `MemoryManager.create(emitEvent, config, adapter)` 静态异步工厂，内部调用 `await adapter.loadAll()` 后填充三层 map 再返回。构造器不变。**优点**：同步构造器原貌保留，测试代码零改动；异步性在 call site 显式（`await MemoryManager.create(...)`）。**缺点**：引入两种构造方式，长期可能漂移。
>
> **§2.2 Path B（新增 `DuplexOrchestrator.initialize()`）——v0.1 的致命假设已纠正**：v0.1 声称"orchestrator 已在某处 async-initialized"是**错的**，当前 HEAD 中 `DuplexOrchestrator` 根本没有 `initialize()`，构造器是同步的，`server.ts` 在 WebSocket connection 回调里每连接同步 `new DuplexOrchestrator()`。要走 Path B 必须：(1) 新增 `initialize()` 方法；(2) 改 `server.ts` 让 connection handler 在接收首条消息前 `await orchestrator.initialize()`；(3) 决策 initialize 期间到达的消息如何处理（排队 / 拒绝 / 日志丢弃）。实施面明显扩大，风险高于 v0.1 估计。
>
> **§2.3 推荐路径：必须显式选择**——不再有默认回退。实施者必须在 PR commit message 里明写"本 PR 采用 Option 1 (Path A)"或"本 PR 采用 Option 2 (Revised Path B)"，**禁止 silent fallback**。v0.1 允许的"Path B 搞不下去就回退 Path A"已撤回——隐藏决策会让 reviewer 失去审查点。两条路径**都必须处理 §5 Risk 6 的 per-connection hydrate 开销问题**，任何一次连接一次 hydrate 的实现都是表面正确实则可疑。

---

## 3. Implementation Plan (Path B) / 实施计划（路径 B）

> **中文摘要 / Chinese summary.**
> §3 历史地以 Path B 为示例展开了实施细节。**v0.2 后请把本节当作"两条路径共享的实施指南"来读** —— 真实施时按 §2.3 选定的路径走 §3.3.a（Path A wire-up）或 §3.3.b（Revised Path B wire-up），其余子节（§3.1 / §3.2 / §3.4）两条路径完全一样。
>
> - **§3.1 三层 layer-class restore**：`WorkingMemory / EpisodicMemory / ProfileMemory` 各加 `restore(record): void`，**保留原 id、timestamps、所有字段**，不重新生成 id、不跑 firewall、不应用 decay、不 emit event。
> - **§3.2 `MemoryManager.hydrate()`**：无 adapter → 返回零 + emit `memory_hydrate_skipped`；有 adapter → 调 `loadAll()`、replay 三层、emit `memory_hydrate_complete`。**幂等**（内部 `this.hydrated` flag 守护）。
> - **§3.3 Wire-up**：取决于 §2.3 选 A 还是 B。详见 §3.3.a / §3.3.b。
> - **§3.4 新事件名**：`memory_hydrate_complete` / `memory_hydrate_skipped` 是**内部观察事件**，不进 `src/types.ts`、不进 Unity 契约。

### 3.1 New layer-class entry points

> **中文摘要 / Chinese.** 给 `WorkingMemory / EpisodicMemory / ProfileMemory` 三个类各加 `restore(record: MemoryRecord): void`。该方法**直接把预构造好的 record 放入内部 Map**，不生成新 id、不打时间戳、不跑 firewall、不 emit event、不应用 decay。与 `write(...)` 路径严格分开：`write` 是"新信息入库"的路径，`restore` 是"已有信息从磁盘恢复"的路径。`maxItems` 上限仍需遵守（满了按既定策略 evict）。

Each of `WorkingMemory`, `EpisodicMemory`, `ProfileMemory` currently exposes only `write(userId, [sessionId,] candidate)`. That path generates a new id, timestamps, and decay metadata — it is the *write* path, not the *restore* path. We need a separate **restore path** that takes a fully-constructed `MemoryRecord` (id, createdAt, updatedAt, everything already set) and places it in the internal `Map<string, MemoryRecord[]>` **as-is**.

Proposed signatures (not yet implemented — this doc is pre-implementation):

```ts
// EpisodicMemory, ProfileMemory — keyed by userId
public restore(record: MemoryRecord): void;

// WorkingMemory — keyed by (userId, sessionId)
public restore(record: MemoryRecord): void;
```

All three are small: find or create the bucket in the internal map, push the record, respect `maxItems` if at capacity. No decay application, no firewall check (already validated pre-write), no id regeneration, no event emission.

### 3.2 New `MemoryManager.hydrate()` method

> **中文摘要 / Chinese.** 新增 `public async hydrate(): Promise<HydrateResult>` 方法。行为：(1) adapter 为 null 时返回 `{working:0, episodic:0, profile:0, skipped:0}` 并 emit `memory_hydrate_skipped`（原因 `no_adapter`）—— 幂等且 safe-to-call-unconditionally；(2) 有 adapter 时调 `adapter.loadAll()` 拿 snapshot；(3) 对三层逐一调 `layer.restore(record)` 并计数；(4) emit `memory_hydrate_complete`（带计数）；(5) 返回计数。每实例最多跑一次，第二次调用为 no-op（靠内部 `this.hydrated` flag）。

```ts
// MemoryManager — new public async method
public async hydrate(): Promise<HydrateResult>;
// HydrateResult = { working: number; episodic: number; profile: number; skipped: number };
```

Behavior:
1. If `this.adapter === null`, return `{ working: 0, episodic: 0, profile: 0, skipped: 0 }` and emit a `memory_hydrate_skipped` event with reason `"no_adapter"`. Idempotent, safe to call unconditionally.
2. Call `const snapshot = await this.adapter.loadAll()`.
3. For each layer: iterate records, call the corresponding `layer.restore(record)`. Count insertions.
4. Emit `memory_hydrate_complete` event with the counts.
5. Return the counts.

Called at most once per MemoryManager instance. Calling again is a no-op (guarded by internal `this.hydrated` flag).

### 3.3 Orchestrator wire-up (depends on the path chosen in §2.3)

**The wire-up is the step where the two paths diverge.** Choose one explicitly at implementation time.

#### 3.3.a Wire-up for Path A (async factory)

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

With Path A, `DuplexOrchestrator.createAsync(...)` is a new static method that:
1. Constructs the adapter: `const adapter = new JsonlPersistenceAdapter();`
2. Calls the new `MemoryManager.create(emitEvent, {}, adapter)` async factory.
3. Builds the rest of the orchestrator synchronously the same way today's constructor does.
4. Returns the fully-hydrated orchestrator.

The synchronous `new DuplexOrchestrator(...)` constructor can be kept as-is for tests that don't need hydrate. The async factory is the production path.

#### 3.3.b Wire-up for Revised Path B (explicit `initialize()`)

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

And in `src/websocket/server.ts`:

```ts
wss.on("connection", async (ws) => {
  const orchestrator = new DuplexOrchestrator(emitEvent, /* ... */);
  await orchestrator.initialize(); // new — must complete before accepting messages
  // ... register message handlers on `ws` ...
});
```

For Path B, an open decision is: what happens to inbound messages that arrive before `initialize()` resolves? The default answer is "the WebSocket upgrade has already completed, so messages can arrive before the `message` handler is registered — Node buffers them on the socket until the handler is attached." That's acceptable. **But** if the handler is registered before `await initialize()`, the orchestrator will receive messages before it is ready. Register handlers AFTER the await, or guard inside the handler with an "initialized?" check. Pick one and document it in the commit message.

#### 3.3.c Wire-up summary

Both paths end up with the same number of lines changed in `server.ts` (roughly two). The difference is in orchestrator shape: Path A adds a static factory; Path B adds an instance method plus an `initialized` flag. Path B leaves more room for future async init work (e.g. warming caches), but introduces the startup-race decision above. Path A is mechanically simpler and does not introduce new ordering constraints.

### 3.4 New event name

> **中文摘要 / Chinese.** 新增的 `memory_hydrate_complete` 和 `memory_hydrate_skipped` 是**内部观察事件**，仅用于日志和 debug 面板观察启动状态。**不**进入 `src/types.ts`、**不**进入 Unity-facing 契约、**不**通过 WebSocket 发送给客户端。事件 payload 包含层级计数（working / episodic / profile）、耗时（ms）、adapter kind（`jsonl | sqlite`）。

`memory_hydrate_complete` payload: `{ workingCount, episodicCount, profileCount, durationMs, adapterKind: "jsonl" | "sqlite" }`.

This is a new runtime event but **not a contract event**. It's for observability only — logs, debug panel. Not sent to Unity, not in any protocol schema. Therefore no `src/types.ts` change, no frozen contract touch.

> **中文摘要 / Chinese summary.**
> **§3.1 三层 restore 入口**：`WorkingMemory` / `EpisodicMemory` / `ProfileMemory` 各加 `public restore(record: MemoryRecord): void`。语义是 **write 的反方向**——保留原 id、createdAt、updatedAt、lastAccessedAt、confidence、sensitivity、tags、metadata；**不重新生成 id、不过 firewall、不应用 decay、不 emit event**，只把 record 放回内部 map，在 maxItems 触顶时按现有策略处理。
>
> **§3.2 `MemoryManager.hydrate()`**：新增 public async 方法。无 adapter 时返回全零 counts + emit `memory_hydrate_skipped`（reason: `"no_adapter"`）；有 adapter 时调用 `adapter.loadAll()`，三层逐条 restore，累计计数，emit `memory_hydrate_complete`。通过内部 `this.hydrated` flag 实现**幂等**，重复调用直接 no-op。返回 `HydrateResult = { working, episodic, profile, skipped }`。
>
> **§3.3 Orchestrator wire-up（按 §2.3 所选路径分岔）**：
> - **3.3.a Path A**：`server.ts` connection 回调改为 `async`，调用新增的 `DuplexOrchestrator.createAsync(...)` 异步工厂；工厂内部构造 adapter、调用 `MemoryManager.create(emitEvent, {}, adapter)`、其余同步装配。同步构造器保留给测试用。
> - **3.3.b Revised Path B**：新增 `DuplexOrchestrator.initialize()` 方法（内部 `if (this.initialized) return` 幂等守卫，然后 `await this.memoryManager.hydrate()`），并修改 MemoryManager 构造传入 adapter。`server.ts` connection 回调改 async，**先 `await orchestrator.initialize()` 再注册 message handler**（顺序颠倒会触发 §5 Risk 7 的 startup race，是静默正确性 bug）。
> - **3.3.c 总结**：两条路径在 `server.ts` 的改动行数接近（约两行），差别在 orchestrator 形状——Path A 加静态工厂，Path B 加实例方法 + `initialized` flag。Path B 为未来异步启动（如缓存预热）留余地，但引入 startup-race 决策；Path A 机械上更简单，无新顺序约束。
>
> **§3.4 新 event 名**：`memory_hydrate_complete`（payload 含 workingCount / episodicCount / profileCount / durationMs / adapterKind）和 `memory_hydrate_skipped`。二者仅用于 runtime 观测（日志、debug panel），**不进入 `src/types.ts`、不进入 Unity 契约、不进入任何 protocol schema**；因此不构成 contract 变更。

---

## 4. Test Strategy / 测试策略

### 4.1 New unit tests

**`tests/memory/memoryManager.hydrate.test.ts`** (~5 tests):

1. `hydrate()` with no adapter returns zeros and emits `memory_hydrate_skipped`.
2. `hydrate()` with adapter but empty directory returns zeros, does not throw.
3. `hydrate()` with a directory containing one episodic record returns `episodicCount: 1`, and `retrieveForLLM(...)` immediately sees the record.
4. `hydrate()` called twice is idempotent — second call returns zeros.
5. `hydrate()` after `writeEpisodic(...)` does not duplicate the record — write side fills the in-memory map, so hydrate finds it already present. (This is the key correctness test; document the expected behavior here rather than implementing it ad-hoc.)

### 4.2 Extend `seedMemoryInterop.test.ts`

Today the interop test goes as far as `JsonlPersistenceAdapter.loadAll()`. After GAP-08, extend with one assertion that goes all the way through `MemoryManager` + `hydrate` + `retrieveForLLM` and confirms the seeded record is visible to the recall path. This closes the last link of the chain.

### 4.3 End-to-end scenario preflight

After implementation, run `scripts/seed-memory.ts` against the canonical Doc 27 §4.3 fixture, then launch a pilot session, and verify via the debug panel or a new smoke test script that `retrieveForLLM("default_user", <any sessionId>)` sees the seeded ex-partner record. This is manual verification, not a unit test — it's what unblocks Doc 27 §4.3.

### 4.4 What tests do NOT prove

- They do not prove Scenario 3.3 PPR score improvement — that requires human evaluators.
- They do not prove `MemoryFirewall.timingFitScore × emotionalSafetyScore` produces the right value; that's a separate quality assertion. GAP-08 only proves the recall path is connected.

> **中文摘要 / Chinese summary.**
> **§4.1 新增单元测试** `tests/memory/memoryManager.hydrate.test.ts`（约 5 个测试）：(1) 无 adapter 时返回全零并 emit `memory_hydrate_skipped`；(2) 有 adapter 但目录为空时返回全零、不抛错；(3) 目录内存在一条 episodic 记录时 `episodicCount=1`，且 `retrieveForLLM(...)` 立即能看到；(4) `hydrate()` 被调用两次幂等，第二次返回全零；(5) 写后再 hydrate **不产生重复记录**——write 路径已填入内存 map，hydrate 发现 id 已存在即跳过，这是关键正确性测试。
>
> **§4.2 延伸现有 interop 测试**：现在 `tests/scripts/seedMemoryInterop.test.ts` 只验证到 `JsonlPersistenceAdapter.loadAll()`。GAP-08 上线后补一条断言：seed → MemoryManager → hydrate → retrieveForLLM，完整跑完召回链路，确认 seed 进去的记录在召回路径上可见。这才是链路的最后一环。
>
> **§4.3 端到端场景预检**：实施完成后，用 `scripts/seed-memory.ts` 把 Doc 27 §4.3 canonical fixture 种进去，启动 pilot session，通过 debug panel 或新 smoke test 验证 `retrieveForLLM("default_user", <任意 sessionId>)` 能看到 ex-partner 记录。**手工验证，不是单元测试**——这才是真正 unblock Scenario 3.3 的动作。
>
> **§4.4 这些测试不证明的事**：(a) 不证明 Scenario 3.3 的 PPR 分数改善——那要人类评分；(b) 不证明 `MemoryFirewall.timingFitScore × emotionalSafetyScore` 计算出正确值——那是独立的质量断言。GAP-08 只证明召回路径**连通**，不证明**正确**。

---

## 5. Risks and Open Questions / 风险与开放问题

### 5.1 Identified risks

> **中文摘要（Risk 1 / 2 / 4 / 5 / 6 / 7；Risk 3 已逐条双语见下） / Chinese summary.**
>
> **风险 1 — userId 不匹配。** `DuplexOrchestrator:174` 硬编码 `userId: "default_user"`，canonical fixture 写 `userId: "doc27-evaluator"`。hydrate 把记录放进 `doc27-evaluator` bucket，pilot 却请求 `default_user` —— 两者错过。**Scenario 3.3 运行前必须缓解：** 两个选项——(a) 把 fixture userId 改为 `default_user`（一行改动，零风险）；(b) 让 Debug Panel 的 `start_session` 接收 userId 参数（工作面更大，属于独立 PR）。**推荐立即采用 (a)**，(b) 记为未来改进。
>
> **风险 2 — 后续写入重复计数。** hydrate 跑完后若同 session 再写一条 recordId 相同的记录（UUID 冲突概率极低），由 layer 类的 `maxItems` 淘汰策略决定结果。§4.1 test 5 覆盖。
>
> **风险 4 — 大文件。** JSONL 若增长到数十 MB，同步 `readFileSync` 会阻塞启动。当前文件为零字节，非现实问题。**记作未来 follow-up：** 文件超 10 MB 时要么切 SQLite adapter（`src/memory/persistence/sqliteAdapter.ts` 已有 stub），要么实现流式读取器。
>
> **风险 5 — Hydrate 时的衰减策略。** 21 天前写的 `decayPolicy: "exponential"` 记录此刻可能已衰减到检索阈值以下。hydrate **不应**在加载时应用 decay —— decay 在 retrieve 时应用（`EpisodicMemory.applyDecay`，已由 `episodicMemory.ts:129` 核实）。hydrate 只负责还原记录，可见性由 retrieve 决定。测试断言这个顺序。
>
> **风险 6 — Per-connection hydrate 开销 / Per-connection MemoryManager（v0.2 新增）。** 事实：`server.ts` 在 `wss.on("connection", ...)` 回调里构造新 `DuplexOrchestrator`，`DuplexOrchestrator` 构造器又构造新 `MemoryManager` —— 所以**每个 WebSocket 连接都拥有独立 MemoryManager**，仅通过磁盘 JSONL 文件共享状态。**naive 连连 hydrate 的后果：** 每个连接都触发一次完整 `loadAll()` + 三层 map 重放，当前数据量下几乎无感，**上规模时代价不可忽略**；两个并发连接各持一份 hydrate 副本，互相的新写入在下次磁盘重读前不可见。**缓解选项（从轻到重）：** (1) 接受当前开销，在 README 里写明跨连接一致性仅靠磁盘（pilot 是单连接，可接受）；(2) 把 MemoryManager 构造上提到 `server.ts` 模块单例，启动时 hydrate 一次，注入每个 orchestrator —— refactor 较大；(3) 模块级懒加载 snapshot 缓存，首次 load 后共享 —— 中间态，若外部写入（`scripts/seed-memory.ts` 在 pilot 运行时执行）则 cache 会过期。**推荐 GAP-08 PR 里采用 (1)**，不要机会主义地做 (2)。
>
> **风险 7 — Startup race（v0.2 新增，仅影响 Revised Path B）。** 事实：`server.ts` 当前在 connection 回调里**同步**构造 `DuplexOrchestrator` + 同步注册 `ws.on("message", handler)`，无任何 `await`。若把回调改 async 并把 `await orch.initialize()` 放在 handler 注册**之前**，Node 会在 socket 上缓冲入站消息直到 handler 注册完（安全，只是首消息延迟增加 = hydrate 耗时）；**若放在 handler 注册之后**，handler 可能在 hydrate 未完成时被调用，操作半 hydrate 的 MemoryManager —— **静默正确性 bug**。缓解：Path B 下**必须在 `await orch.initialize()` 之后**再注册 handler；若首消息延迟不可接受，则加显式 `initialized` flag，handler 在 `initialized !== true` 时返回"稍后重试"（代码更多、测试更多，优先前者）。Path A 绕开此风险——工厂 promise resolve 前 orchestrator 不可见给调用方，这是 Path A 风险更低的一个原因。

**Risk 1 — userId mismatch after seeding.** `DuplexOrchestrator:174` hardcodes `userId: "default_user"`. The canonical fixture uses `userId: "doc27-evaluator"`. Hydrate will load the record into the `doc27-evaluator` bucket, but the pilot asks for `default_user` — they miss each other. **Mitigation before running Scenario 3.3**: either (a) update the fixture's userId to `default_user`, or (b) make Debug Panel's `start_session` accept a userId parameter. Option (a) is one-line, zero-risk. Option (b) is larger and belongs to its own PR. Recommend (a) for the immediate unblock, track (b) as a future improvement if needed.

**Risk 2 — Double-counting on subsequent writes.** If hydrate runs and then a new write happens in the same session that targets the same recordId (should not happen, ids are UUIDs), the layer class's `maxItems` eviction would decide the outcome. Low probability, tested in §4.1 test 5.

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

**Risk 5 — Decay policies at hydrate time.** A record written 21 days ago with `decayPolicy: "exponential"` may by now have decayed to below the retrieval threshold. Hydrate should NOT apply decay at load time — decay is applied at retrieve time (`EpisodicMemory.applyDecay`). Confirmed by reading `episodicMemory.ts:129`. Hydrate just restores the record; retrieve decides visibility. Include a test asserting this ordering.

**Risk 6 — Per-connection hydrate cost / per-connection MemoryManager (new in v0.2).**

Fact, verified against current HEAD:

- `src/websocket/server.ts` creates a new `DuplexOrchestrator` inside the `wss.on("connection", ...)` callback.
- `DuplexOrchestrator`'s constructor creates a new `MemoryManager`.
- Therefore every WebSocket connection today gets its own independent `MemoryManager`. They do not share state in-memory — they share only the on-disk JSONL files.

Consequence if hydrate is wired naively per-orchestrator:

- Every WebSocket connection triggers a full `JsonlPersistenceAdapter.loadAll()` + replay into three layer maps. For a small disk state (today's situation) this is cheap. At scale it is not.
- Two connections active simultaneously each hold their own hydrated copy of the same records, and writes on one are invisible to the other until the next connection reads disk again. This is already the current architecture's behavior — GAP-08 does not make it worse — but hydrate makes it more visible because now there is a cost associated with bringing each orchestrator to a consistent starting state.

Mitigation options, listed from cheapest to most invasive:

1. **Accept current per-connection cost** as an acceptable baseline for Phase 2 P0. Add a one-line note in the implementation README that cross-connection consistency is eventually-via-disk only. Acceptable because pilot workloads are single-connection.
2. **Module-level shared MemoryManager**: hoist MemoryManager construction out of `DuplexOrchestrator` into a module singleton in `server.ts`, hydrate once at server boot, inject into each orchestrator. Smaller per-connection cost, better cross-connection consistency. Larger refactor — touches the orchestrator constructor signature.
3. **Lazy hydrate cache**: keep hydrate in the orchestrator but cache the loaded snapshot at module level on first load, so subsequent orchestrators use the cached snapshot. Middle-ground; risks staleness if disk is modified by external writers (e.g. `scripts/seed-memory.ts` running during a pilot session).

**Recommended**: option 1 for the GAP-08 PR. If Phase 2 P1 measurement shows the hydrate cost is significant, open a follow-up ticket for option 2. Do **not** implement option 2 opportunistically inside GAP-08 — it enlarges the diff beyond what this memo scopes.

**Risk 7 — Startup race (new in v0.2).**

Only applies to Revised Path B (§3.3.b). Fact, verified against current HEAD:

- In `server.ts`'s connection callback, the current pattern is (schematically): `const orch = new DuplexOrchestrator(...); ws.on("message", handler);`. The `ws.on("message", ...)` registration happens synchronously, before any `await`.
- If the callback becomes `async` and we place `await orch.initialize()` **before** the message handler registration, Node buffers inbound messages on the socket — they get delivered only when the handler is registered. This is safe but introduces latency equal to the hydrate duration on the first message of a new connection.
- If `await orch.initialize()` is placed **after** the handler registration, the handler may be invoked on inbound messages before hydrate resolves. The handler would then operate against a half-hydrated MemoryManager. This is a silent correctness bug.

Mitigation: in Path B, **register the message handler AFTER `await orch.initialize()`**. If this ordering is unacceptable because of the added first-message latency, add an explicit `initialized` flag on the orchestrator and have the handler return "please retry in a moment" for any message that arrives before `initialized === true`. The latter is more code and more to test; prefer the former.

Path A (async factory) sidesteps this risk because the orchestrator is never observable to callers until the factory promise resolves. This is one reason Path A is lower-risk.

### 5.2 Open questions

> **中文摘要 / Chinese summary.**
> **Q1.** 首次上线是否用 env-var 开关 hydrate？**推荐不用**。操作是只读磁盘 + 幂等，最坏情况（磁盘空 → 零记录）与现状一致。
>
> **Q2.** `SqlitePersistenceAdapter` 也要支持 hydrate 吗？现在它是 stub（约 30 行），`loadAll` 未实现。**GAP-08 PR 不覆盖**；因为实现依赖 `MemoryPersistenceAdapter` interface，SQLite 补齐 `loadAll` 后自动获得 hydrate 能力。
>
> **Q3.** Unity 那边要改吗？**不要**。hydrate 在首个 WebSocket 连接之前完成，Unity 看到任何事件时内存已填好——无契约变更、无 schema 变更、无 event 名变更。
>
> **Q4.** 多个 pilot 进程同时写 `artifacts/memory/`？当前 JSONL appender 非并发安全。GAP-08 不使此问题加剧——它只读。值得写成独立 note："两个 pilot 共用一个目录" 从来就不被支持；不是 blocker。

**Q1.** Should hydrate be gated by an env-var for safety during the first production rollout? Recommendation: no. The operation is read-only on disk, idempotent, and the worst-case behavior (disk empty → zero records loaded) is identical to today's behavior.

**Q2.** Should `SqlitePersistenceAdapter` also support hydrate? Looking at its current stub (`src/memory/persistence/sqliteAdapter.ts` is ~30 lines), it doesn't implement `loadAll` yet. Out of scope for this PR; the implementation uses the `MemoryPersistenceAdapter` interface so SQLite gains hydrate automatically once its `loadAll` is implemented.

**Q3.** Does the Unity-facing path need any change? No. Hydrate runs before the WebSocket accepts its first connection. By the time Unity sees any event, memory is already populated. No contract change, no schema change, no event-name change on the Unity side.

**Q4.** What if multiple pilot processes hit the same `artifacts/memory/` directory? Today's JSONL appender is not concurrency-safe. GAP-08 does not make this worse — it only reads. But it's worth documenting that running two pilots against the same directory has always been unsupported. Track as a separate note, not a blocker.

---

## 6. Rollback / 回退路径

> **中文摘要 / Chinese summary.**
> 若 GAP-08 上线后出问题（启动崩溃于 malformed JSONL、内存泄漏等），两条回退路径：
> 1. **短期回退**：撤销 orchestrator wire-up（§3.3）。`MemoryManager` 保留新的 `hydrate()` 方法但**没有调用方**，行为完全回到 GAP-08 前。
> 2. **长期回退**：`git revert` 整个 commit，也撤掉 `restore(...)` 方法和新 event。**干净**，因为没有扩展任何契约。
>
> 两种回退都是单 commit 操作，**不触 frozen scope**。

If after landing, GAP-08 causes a regression (startup crash on a malformed JSONL, unexpected memory leak, etc.):

1. Short-term rollback: revert the orchestrator wire-up (§3.3). MemoryManager keeps its new `hydrate()` method but nobody calls it. Behavior returns to pre-GAP-08 exactly.
2. Longer-term rollback: `git revert` the full commit, which also removes the `restore(...)` methods and the new event. This is clean because no contract was extended.

Both rollbacks are O(single-commit) and do not touch frozen scope.

---

## 7. Effort Estimate / 工作量估算

> **中文摘要 / Chinese summary.**
> - **§3.1 三层 restore 入口**：约 20 LOC × 3 文件 ≈ 60 LOC，加约 3 个 unit test。
> - **§3.2 `hydrate()` 方法**：约 25 LOC，加约 5 个 unit test（见 §4.1）。
> - **§3.3 Orchestrator wire-up**：约 4 LOC，加上任何构造 orchestrator 的测试需要调整。
> - **§4.2 延伸 interop test**：约 15 LOC。
> - **§4.3 手工验证**：约 15 分钟 operator 时间。
>
> **合计**：约 120 LOC 生产代码，约 10 个新 unit test，**无契约变更、无 frozen 文档变更**。单 commit、单 PR。

- §3.1 layer-class entry points: **~20 LOC × 3 files = ~60 LOC** plus ~3 unit tests.
- §3.2 `hydrate()` method: **~25 LOC** plus ~5 unit tests (§4.1).
- §3.3 orchestrator wire-up: **~4 LOC** plus adjustments to any test that constructs the orchestrator.
- §4.2 extend interop test: **~15 LOC**.
- §4.3 manual verification: **~15 min operator time**.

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

> **中文说明 / Chinese note.** 本节记录本文档的版本变更。每次 v 号升级须附本节一行新条目，说明变更内容、原因、涉及章节。版本号规则：v0.x 为非冻结草案；v1.0 为"实施 PR 采纳本文档作为设计依据"后的定版；v1.x 为实施期间的增补。v0.1 为首稿；v0.2 修正 Path B 的错误前提并新增两条风险；v0.3 完成双语覆盖（本次）。

| Date | Version | Change |
| --- | --- | --- |
| 2026-05-13 | v0.1 | Initial draft for review. No code written. |
| 2026-05-13 | v0.2 | Fact-check revision against runtime code (HEAD `d6c13de`). Corrections: (1) **§2.2 Path B retracted as-is** — v0.1 assumed an `orchestrator.initialize()` method that does not exist; `DuplexOrchestrator` constructor is synchronous and `new DuplexOrchestrator(...)` runs per WebSocket connection in `websocket/server.ts:122`. Revised Path B moves the async seam to `on('connection')`. (2) **Risk 3 upgraded from "requires verification" to verified** — `jsonlAdapter.ts:128–130` confirmed as empty-catch silent drop. Implementer must replace this behavior explicitly. (3) **Risk 6 added (per-connection hydrate cost)** — each new WebSocket connection constructs a fresh MemoryManager and would re-hydrate; today this is tolerable at <10 connections/hour, future scale is not. (4) **Risk 7 added (hydrate-vs-first-write race)** — hydrate must complete before any write goes through `writeEpisodic`/`writeProfile` in the same session. (5) **§8 Recommendation rewritten** — v0.1's "try B, fall back to A without consultation" is retracted; v0.2 requires an explicit choice of async seam with the 6 actions listed in §8. (6) **Bilingual coverage NOT yet done in v0.2** — §1–§7 bodies remain primarily English (§8 has bilingual coverage as a side-effect of the rewrite, §0 table has bilingual headers). Self-audit at v0.2 close confirmed §1/§2/§3/§4/§6/§7 bodies have <0.05 Chinese ratio; §5 has 0.03. A future v0.3 should do this properly rather than v0.2 falsely claiming it. No code written, no contract touched. |
| 2026-05-13 | v0.3 | 双语覆盖补全 / bilingual coverage completion. v0.2 在 change log 中诚实承认"Bilingual coverage NOT yet done"，v0.3 补全该缺口：给 §1/§2/§3/§4/§5/§6/§7/§9 各添加"中文摘要 / Chinese summary"段（§8 在 v0.2 重写时已为双语，§0 是表格结构），使每章中文字符占比达到 ≥0.08。内容是关键点的高密度中文复述，让中文读者能独立理解核心决策而不必回读英文主体——不是逐句机译。自审数据：10 个章节全部通过审计，最低 ratio 0.092（§2 / §3），最高 0.169（§9）。不改 `src/`、不改 `tests/`、不改 `Docs/01–32`、不改 contract、不碰 frozen scope、无代码变更、无测试变更。 |

---

*End of document.*
