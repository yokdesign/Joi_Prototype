# Doc 33 — GAP-08 Memory Hydrate: Design Memo
# Doc 33 — GAP-08 Memory Hydrate 设计备忘录

---

## 0. Document Status / 文档状态

| Field / 字段 | Value / 值 |
| --- | --- |
| Version | v0.1 — draft for review |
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

### 2.2 Path B — Hydrate in `DuplexOrchestrator.initialize()`

Orchestrator is already async-initialized in at least one place. Do the hydrate there: create the adapter, create MemoryManager with it, then in an explicit post-construction `await manager.hydrate()` call replay the snapshot before returning control to the WebSocket server.

**Pros**:
- Keeps `MemoryManager`'s constructor simple.
- Centralizes async startup in orchestrator, which already handles other async initialization.
- Easier to gate with a config flag (`memoryHydrateEnabled`) in case we want to roll out carefully.

**Cons**:
- Slightly more ceremony at the call site (two-step init: `new MemoryManager(...)` then `await manager.hydrate()`).
- Still requires the same record-insert entry points on the layer classes.

### 2.3 Recommended: Path B

Both paths need the same set of layer-class entry points (see §3). Path B concentrates the async seam in one orchestrator method that already exists for this kind of startup work, rather than inventing a new static factory pattern that's inconsistent with the rest of the codebase. Path B is also easier to feature-flag.

**Deviation from recommendation is acceptable** if we discover during implementation that orchestrator construction is deeply synchronous today. In that case, fall back to Path A and document the reason in the implementation commit message.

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

### 3.3 Orchestrator wire-up

In `DuplexOrchestrator` initialization:

```ts
// Before:
this.memoryManager = new MemoryManager(emitEvent);

// After:
const adapter = new JsonlPersistenceAdapter(); // default baseDir: artifacts/memory
this.memoryManager = new MemoryManager(emitEvent, {}, adapter);
await this.memoryManager.hydrate();
```

The adapter is **always** created — no feature flag, no env-var toggle. This matches how the adapter is already designed (its constructor is safe when the directory is empty — it calls `mkdirSync({ recursive: true })`). There is no cost to "always hydrate": if nothing is on disk, hydrate returns zeros.

If orchestrator's construction is currently synchronous and cannot be made async without cascading changes, use Path A instead (§2.1). The line-by-line diff becomes different but the layer-class changes stay the same.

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

**Risk 3 — JSONL corruption.** If the file contains a malformed line, `JsonlPersistenceAdapter.loadAll()` currently (per `loadLayer` in its source) needs to be re-read for whether it throws or skips. Before implementation, verify this behavior with a unit test that seeds a deliberately malformed line and asserts hydrate either skips-and-logs or throws-clean. Do not silently drop lines without a log line.

**Risk 4 — Large files.** If JSONL grows to tens of MB, a synchronous `readFileSync` at startup could block. Today the file is zero bytes in practice. Document a future follow-up: "if file > 10MB, either switch to SQLite adapter (already exists as a stub at `src/memory/persistence/sqliteAdapter.ts`) or implement a streaming reader."

**Risk 5 — Decay policies at hydrate time.** A record written 21 days ago with `decayPolicy: "exponential"` may by now have decayed to below the retrieval threshold. Hydrate should NOT apply decay at load time — decay is applied at retrieve time (`EpisodicMemory.applyDecay`). Confirmed by reading `episodicMemory.ts:129`. Hydrate just restores the record; retrieve decides visibility. Include a test asserting this ordering.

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

Implement Path B as specified. If during implementation the orchestrator construction turns out to be hard to make async at this point, fall back to Path A without further consultation — the layer-class entry points and the `hydrate()` method shape are the same in both paths, only the call-site pattern differs.

After GAP-08 lands:
1. Apply Risk 1 mitigation (fixture userId → `default_user`).
2. Run the manual preflight in §4.3.
3. If preflight succeeds: Doc 27 Scenario 3.3 is now runnable. Queue it as the next work item.
4. If preflight fails: the failure will be specific (fixture userId mismatch, retrieval filter thresholds, something else). Fix in a follow-up commit.

本文档**不提交任何代码**。下一步由操作者选择：(a) 采纳此备忘录并实施 GAP-08；(b) 提出修改意见后再实施；(c) 搁置 GAP-08，优先做 GAP-07（Chinese TTS vendor shootout）。

This memo **ships no code**. The next step is up to the operator: (a) accept this memo and implement GAP-08; (b) propose modifications and then implement; (c) defer GAP-08 and prioritize GAP-07 (Chinese TTS vendor shootout) instead.

---

## 9. Change Log / 变更记录

| Date | Version | Change |
| --- | --- | --- |
| 2026-05-13 | v0.1 | Initial draft for review. No code written. |

---

*End of document.*
