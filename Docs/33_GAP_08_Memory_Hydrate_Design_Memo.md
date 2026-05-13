# Doc 33 — GAP-08 Memory Hydrate: Design Memo
# Doc 33 — GAP-08 Memory Hydrate 设计备忘录

---

## 0. Document Status / 文档状态

| Field / 字段 | Value / 值 |
| --- | --- |
| Version | v0.2 — revised after fact-check against runtime code |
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

---

## 2. Two Candidate Paths / 两条候选路径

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

---

## 3. Implementation Plan (Path B) / 实施计划（路径 B）

### 3.1 New layer-class entry points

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

`memory_hydrate_complete` payload: `{ workingCount, episodicCount, profileCount, durationMs, adapterKind: "jsonl" | "sqlite" }`.

This is a new runtime event but **not a contract event**. It's for observability only — logs, debug panel. Not sent to Unity, not in any protocol schema. Therefore no `src/types.ts` change, no frozen contract touch.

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

---

## 5. Risks and Open Questions / 风险与开放问题

### 5.1 Identified risks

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

**Q1.** Should hydrate be gated by an env-var for safety during the first production rollout? Recommendation: no. The operation is read-only on disk, idempotent, and the worst-case behavior (disk empty → zero records loaded) is identical to today's behavior.

**Q2.** Should `SqlitePersistenceAdapter` also support hydrate? Looking at its current stub (`src/memory/persistence/sqliteAdapter.ts` is ~30 lines), it doesn't implement `loadAll` yet. Out of scope for this PR; the implementation uses the `MemoryPersistenceAdapter` interface so SQLite gains hydrate automatically once its `loadAll` is implemented.

**Q3.** Does the Unity-facing path need any change? No. Hydrate runs before the WebSocket accepts its first connection. By the time Unity sees any event, memory is already populated. No contract change, no schema change, no event-name change on the Unity side.

**Q4.** What if multiple pilot processes hit the same `artifacts/memory/` directory? Today's JSONL appender is not concurrency-safe. GAP-08 does not make this worse — it only reads. But it's worth documenting that running two pilots against the same directory has always been unsupported. Track as a separate note, not a blocker.

---

## 6. Rollback / 回退路径

If after landing, GAP-08 causes a regression (startup crash on a malformed JSONL, unexpected memory leak, etc.):

1. Short-term rollback: revert the orchestrator wire-up (§3.3). MemoryManager keeps its new `hydrate()` method but nobody calls it. Behavior returns to pre-GAP-08 exactly.
2. Longer-term rollback: `git revert` the full commit, which also removes the `restore(...)` methods and the new event. This is clean because no contract was extended.

Both rollbacks are O(single-commit) and do not touch frozen scope.

---

## 7. Effort Estimate / 工作量估算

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

| Date | Version | Change |
| --- | --- | --- |
| 2026-05-13 | v0.1 | Initial draft for review. No code written. |
| 2026-05-13 | v0.2 | Fact-check revision against runtime code (HEAD `d6c13de`). Corrections: (1) **§2.2 Path B retracted as-is** — v0.1 assumed an `orchestrator.initialize()` method that does not exist; `DuplexOrchestrator` constructor is synchronous and `new DuplexOrchestrator(...)` runs per WebSocket connection in `websocket/server.ts:122`. Revised Path B moves the async seam to `on('connection')`. (2) **Risk 3 upgraded from "requires verification" to verified** — `jsonlAdapter.ts:128–130` confirmed as empty-catch silent drop. Implementer must replace this behavior explicitly. (3) **Risk 6 added (per-connection hydrate cost)** — each new WebSocket connection constructs a fresh MemoryManager and would re-hydrate; today this is tolerable at <10 connections/hour, future scale is not. (4) **Risk 7 added (hydrate-vs-first-write race)** — hydrate must complete before any write goes through `writeEpisodic`/`writeProfile` in the same session. (5) **§8 Recommendation rewritten** — v0.1's "try B, fall back to A without consultation" is retracted; v0.2 requires an explicit choice of async seam with the 6 actions listed in §8. (6) **Bilingual coverage NOT yet done in v0.2** — §1–§7 bodies remain primarily English (§8 has bilingual coverage as a side-effect of the rewrite, §0 table has bilingual headers). Self-audit at v0.2 close confirmed §1/§2/§3/§4/§6/§7 bodies have <0.05 Chinese ratio; §5 has 0.03. A future v0.3 should do this properly rather than v0.2 falsely claiming it. No code written, no contract touched. |

---

*End of document.*
