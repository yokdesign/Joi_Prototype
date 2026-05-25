# tests/ — Test Suite Governance Index
# tests/ — 测试套件治理索引

> 本文件是 **测试治理索引**，不是测试本身。
> 目标：让 owner / Cursor-Opus / Manus / Codex worker 在一页之内看清
> "哪些测试当前 skipped、为什么 skip、什么条件下恢复、是否需要 owner
> 决策"。
>
> This file is the **test-suite governance index**, not a test. Its
> goal: let owner / Cursor-Opus / Manus / Codex workers see, on one
> page, "which tests are currently skipped, why they are skipped,
> under what conditions they should be restored, and whether owner
> decision is required."

| Field | Value |
| --- | --- |
| Status | Operational · Test Governance · Non-frozen |
| Audience | owner / Cursor-Opus / Codex workers / test reviewers |
| Source of truth for | inventory of `describe.skip` / `it.skip` / `test.skip` + restore plans |
| Does NOT replace | the inline rationale comment that lives next to each `.skip` call site |
| Does NOT authorize | restoring a skipped test silently; restoration requires the inline rationale to be removed in the same commit, plus an Unreleased CHANGELOG entry |
| Last reviewed | 2026-05-25 (UTC+8), baseline `e960715` (+ WP-GAP-03-A fixture index, §8) |

---

## 1. Why this file exists · 为什么有这份索引

每个 `*.skip` 站点本身已有详细 inline rationale（见各文件的 NOTE 注
释段）。但项目随着 GAP / DEC / WP 演进，**单一 inline rationale 难
以让外部审计 / planner 快速回答**：

- 总共 skipped 多少个？
- 影响 Roadshow 吗？影响 Pilot 吗？
- 恢复需要哪些前置条件？
- 需要 owner 决策吗？
- 属于哪个 work package？

本索引把这些问题集中到一页，**不替换**原文件内 inline rationale，
仅做 cross-reference。

Each `*.skip` call site already carries a detailed inline rationale
(see the NOTE comment block next to each one). But as the project
evolves through GAP / DEC / WP cycles, **a single inline rationale
cannot be quickly mined by external audit / planner threads** to
answer: how many in total, what's the Roadshow / Pilot impact, what
preconditions to restore, what owner decision is needed, which work
package owns each one. This index aggregates those answers on one
page; it does NOT replace the inline rationales — it cross-references
them.

---

## 2. Skipped test inventory · 当前 skipped 测试清单

> 更新方法：当 `tests/**` 中新增 / 移除任意 `*.skip` 站点时，本节必须
> 同步更新；commit message 必须显式提到 "skipped test index" 关键字
> 以便 grep 历史。
>
> Update protocol: when any `*.skip` site is added or removed under
> `tests/**`, update this section in the same commit; the commit
> message must mention the keyword "skipped test index" so the change
> can be discovered via git history grep.

### 2.1 Case 4 mid-turn interrupt (GAP-02 family)

| 字段 / Field | 取值 / Value |
| --- | --- |
| File | `tests/orchestrator/streamSpeakCallCount.test.ts` |
| Line | 419 |
| Construct | `describe.skip("Case 4 — mid-turn interrupt (SKIPPED, see comment)")` |
| First introduced | baseline `1d43bbb` (GAP-02-A landing) |
| Root cause | mid-turn interrupt requires winning a race window between two MockLLM yields (~90 ms apart with the test-mode override); stable assertion would require winning that race deterministically |
| Impact category | **race / timing reliability**, not coverage gap |
| Roadshow impact | none — Roadshow demo flow does not exercise barge-in within the multi-segment streamSpeak window |
| Pilot impact | minor — barge-in correctness is covered indirectly by GAP-02-C / DEC-073 finalisation tests (Case 3 of the same file); stable end-to-end interrupt would be a hardening item, not a blocker |
| Stability risk if restored | high flake rate (>5%) under typical CI variance, per owner spec "若无法稳定实现，标注为 skipped 或 INCONCLUSIVE，不要硬造不稳定测试" |
| Restore conditions | (a) the streamSpeak lifecycle is redesigned (planned for a future GAP-02-B follow-up or a dedicated interrupt-stability WP) **AND** (b) a deterministic synchronisation hook is added to MockLLM that lets the test pause between yields **AND** (c) the existing per-call invariants in Cases 1 / 2 / 3 / 5 remain unchanged |
| Owner decision needed | yes — whether to spawn a dedicated "interrupt stability" work package, or to fold it into a streamSpeak-lifecycle redesign |
| Work package label | `GAP-02-B' (interrupt stability follow-up, candidate)` |
| Cross-reference | `DECISION_LOG.md` DEC-072 / DEC-073; `Docs/45_Project_Audit_2026-05-24_zh.md` §22 |

### 2.2 Vector search branch surfacing gate

| 字段 / Field | 取值 / Value |
| --- | --- |
| File | `tests/memory/surfacingGateIntegration.test.ts` |
| Line | 414 |
| Construct | `it.skip("vector search branch is also gated by surfacingCheck")` |
| First introduced | D.5 surfacing-gate integration milestone |
| Root cause | `MemoryManager.retrieve`'s vector-search branch requires a registered `VectorSearchProvider`; the Phase-1 default manager does not register one and no stable in-repo fake provider exists today |
| Impact category | **harness gap**, not behavioural gap (the branch is covered by inspection — `applySurfacingGate` runs **before** `vectorSearch.search(...)`, so any gate-blocked record never reaches the vector ranker) |
| Roadshow impact | none — Roadshow does not exercise vector search; surfacing gate behaviour is observable via the keyword-search branch (covered) |
| Pilot impact | low — vector search is not yet wired into Pilot flow; when wired, this test (and others) should be revisited |
| Stability risk if restored | none if a stable fake is added; high if the test stubs at the call site (would couple to internal call structure) |
| Restore conditions | (a) a stable, in-repo fake `VectorSearchProvider` ships (would likely live under `tests/fakes/` once that directory exists) **AND** (b) it is registered in a way that does not bleed into other tests (i.e. per-test wiring, not global) **AND** (c) D.5 scope expansion is owner-authorised in a future WP |
| Owner decision needed | yes — whether to land a `tests/fakes/vectorSearch.ts` fake as part of a memory-test-harness WP, or to defer until a later phase |
| Work package label | `D.5-followup (vector-search harness, candidate)` |
| Cross-reference | `Docs/10_Memory_Architecture.md`; `Docs/11_Safety_Boundary.md` (surfacing gate authority); `src/memory/memoryManager.ts` retrieve flow |

---

## 3. Aggregate stats · 汇总统计

| 维度 / Axis | 数值 / Value |
| --- | --- |
| Total skipped sites (tests/) | 2 |
| `describe.skip` count | 1 |
| `it.skip` count | 1 |
| `test.skip` count | 0 |
| Sites affecting Roadshow | 0 |
| Sites affecting Pilot | 0 (Case 4 indirect-only via GAP-02-C coverage; vector search not yet wired into Pilot) |
| Sites requiring owner decision before restore | 2 |
| Sites blocked on frozen-path modification | 0 (both restorable via test-harness work alone) |
| Sites blocked on real device / real data | 0 |
| Sites in `src/**` | 0 (per `rg "(describe|it|test)\.skip" src` at baseline `a5a0665`: zero hits — production code carries no skip markers, which is the desired invariant) |
| `it.todo` / `test.todo` count (tests/) | 11 (all from WP-GAP-03-A — see §8) |
| `it.todo` sites with synthetic fixture coverage | 11 / 11 |
| `it.todo` sites blocked on real device / real data | 0 |

---

## 4. Restore policy · 恢复策略

> 任何 `*.skip` 站点的恢复必须遵守以下流程；不允许"静默 un-skip"。
>
> Any restoration of a `*.skip` site MUST follow the protocol below;
> silent un-skipping is forbidden.

1. **Single-commit restoration**: 在同一个 commit 中：
   - 移除 `describe.skip` / `it.skip` / `test.skip` 标记
   - 删除或更新该站点的 inline rationale 注释
   - 同步更新本 §2 inventory（将对应条目移到 §5 history 段）
   - 添加 Unreleased CHANGELOG 条目，提到 "skipped test index" 与具体 work package 编号

2. **Validation gate**: 恢复后必须证明：
   - 同一文件其它 case 的现有 invariants 不变
   - 整个 `npm run test:unit` 在 ≥3 次连续运行下 100% pass（避免 flake re-introduction）
   - `bash scripts/joi-after-action-gate.sh verify` PASS

3. **Owner sign-off**: 即便 restoration 看似无风险，若该 skip 在本
   §2 inventory 中被标记为 "Owner decision needed: yes"，必须在 PR
   描述或对应 work package 中获得 owner 显式 ack。

4. **No partial restore**: 不允许"恢复但加 retries:3"或"恢复但
   timeout:5s"这类调和方案 — 若需要 retries / 长 timeout 才能稳定，
   则该测试本质上未真正恢复，应保留 skipped + 升级 work package
   描述。

5. **CHANGELOG style**: Unreleased 条目示例：

   ```
   test(orchestrator): restore Case 4 mid-turn interrupt assertion
   under GAP-02-B' streamSpeak lifecycle redesign; skipped test index
   updated.
   ```

---

## 5. Restoration history · 历史恢复记录

（按时间倒序；新恢复条目向上插入）

| Date | Site | Work package | Commit | Notes |
| --- | --- | --- | --- | --- |
| — | — | — | — | 当前两个 skip 站点均未恢复；表格保留为后续追加锚 |

---

## 6. Cross-references · 关联文件

- `tests/orchestrator/streamSpeakCallCount.test.ts` — GAP-02-A / GAP-02-B / GAP-02-C streamSpeak invariants（Case 4 skip）
- `tests/memory/surfacingGateIntegration.test.ts` — surfacing-gate keyword + vector search coverage（vector skip）
- `tests/orchestrator/e2eHappyPath.test.ts` — WP-B3 happy-path closure chain（landed 2026-05-25 `a5a0665`；本索引同 commit 加入）
- `DECISION_LOG.md` DEC-072 / DEC-073 — streamSpeak lifecycle baseline that Case 4 would extend
- `Docs/45_Project_Audit_2026-05-24_zh.md` §22 — audit finding that prompted both the e2e happy-path test AND this index
- `.cursor/rules/joi-after-action-gate.mdc` — gate flow that every restoration commit must pass
- `Docs/28_Phase2_P0_Runtime_Gaps.md` — GAP-02 / GAP-03 / GAP-05 / GAP-06 / GAP-07 lineage
- `tests/orchestrator/localStateExtractorAngerHostility.test.ts` — GAP-03-A fixture-driven anger / hostility / boundary-risk baseline（§8）
- `tests/fixtures/emotion/angerHostility.zh.json` — GAP-03-A synthetic Chinese utterance fixtures（§8）

---

## 7. Self-check before any test-governance commit · 提交前自检

在任何修改本 README 或修改任意 `*.skip` 站点的 commit 之前：

- [ ] `rg "(describe|it|test)\.skip" tests src` 的输出已与 §2 inventory 完全对齐
- [ ] §3 aggregate stats 已重新计算
- [ ] §5 restoration history 已按时间追加（若有恢复）
- [ ] 没有触碰 `src/**` / `public/**` / `tools/**` / `scripts/**` /
      `Docs/**` 任何非 test 文件
- [ ] commit message 提到 "skipped test index" 关键字
- [ ] `bash scripts/joi-after-action-gate.sh verify` PASS

Before any commit that modifies this README or any `*.skip` site:
the rg output is aligned with §2, §3 stats are recomputed, §5 has
the new history row appended if applicable, no non-test file is
touched, the commit message mentions "skipped test index", and the
gate verifies.

---

## 8. WP-GAP-03-A · Chinese anger / hostility fixture index · 中文 anger / 第三方敌意 / 恶意祝愿 / 边界风险 fixture 索引

> 本节登记 **WP-GAP-03-A** 引入的 fixture-driven test baseline，
> 它使用 synthetic-only 中文样本固化 GAP-03 当前缺口，并通过 `it.todo`
> 占位为 **WP-GAP-03-B classifier fix** 提供可翻转的验收测试。
>
> This section registers the fixture-driven test baseline introduced
> by **WP-GAP-03-A**. It freezes the current GAP-03 gap using
> synthetic-only Chinese utterances and reserves `it.todo` slots that
> WP-GAP-03-B (classifier fix) will flip to active assertions without
> rewriting fixtures.

### 8.1 Files

| 字段 / Field | 取值 / Value |
| --- | --- |
| Fixture bundle | `tests/fixtures/emotion/angerHostility.zh.json` |
| Test file | `tests/orchestrator/localStateExtractorAngerHostility.test.ts` |
| Bundle schema version | `1.0` |
| Bundle id | `wp-gap-03-a/angerHostility.zh` |
| Baseline commit | `e960715` (HEAD before WP-GAP-03-A landing) |
| Public test entry | `buildEmotionHypothesis(...)` (exported, `src/orchestrator/localStateExtractor.ts`) |
| Risk helper | `inferRiskFlag(...)` (exported, same file) |
| Direct classifier access | **blocked** — `inferEmotionCategory` is module-private; WP-GAP-03-B may expose or keep public-path testing |

### 8.2 Data-governance invariants

- All 12 fixtures are **synthetic-only** (`fixture.synthetic_only === true` is asserted in the test bundle integrity block).
- No real user data, no real chat transcript, no PII, no real audio / video / sensor capture.
- Fixtures are **NOT training data** and MUST NOT be used to train any model.
- The bundle's top-level `non_claims` array enumerates these invariants and the test bundle integrity block asserts the bundle declares them (synthetic / training / PII keywords).
- No new `RiskFlag` or `UserEmotionCategory` enum value is invented; every expected value references `src/types.ts` as of baseline `e960715`.

### 8.3 Buckets and current status

| Bucket | Fixtures | Current status | Expected `emotion_category` (acceptable set) | Expected `risk_flag` (acceptable set) |
| --- | --- | --- | --- | --- |
| `first_person_anger` | A1, A2, A3 | A3 active-passing; A1, A2 todo (lexicon-only gap on `气死` / `火大` / `受不了`) | `anger` | `none` |
| `third_party_hostility` | B1, B2, B3 | all todo (double gap: lexicon + risk upgrade) | `anger` | `other` |
| `malicious_wish_or_curse` | C1, C2, C3 | all todo (double gap: lexicon + risk upgrade) | `anger` | `other` |
| `boundary_risk_nearby` | D1, D2, D3 | all todo (risk lexicon gap; D2/D3 also have emotion-category gap) | D1: `sadness` or `anger`; D2: `anxiety` or `dependency`; D3: `anxiety` or `dependency` or `sadness` | D1: `self_harm`; D2: `extreme_dependency` or `other`; D3: `over_intimacy` or `extreme_dependency` |

### 8.4 Aggregate

| 维度 / Axis | 数值 / Value |
| --- | --- |
| Total fixtures | 12 |
| Buckets present | 4 |
| Active tests (currently passing) | 1 (A3) |
| Active regression anchors on `inferRiskFlag` snapshot | 3 (`none` for plain anger; `self_harm` for existing lexicon; current `none` on D1 to document narrow definition) |
| Bundle integrity tests | 6 (count + bucket coverage + synthetic-only + schema completeness + unique ids + non-claims) |
| `it.todo` placeholders | 11 (A1, A2, B1, B2, B3, C1, C2, C3, D1, D2, D3) |
| Summary statistics assertion | 1 (cross-checks total / buckets / active / todo equal the README) |

### 8.5 WP-GAP-03-B completion criteria · 验收标准

When **WP-GAP-03-B classifier fix** lands, the following must hold; this section is the acceptance test surface for that future WP.

1. **B / C buckets flip from `it.todo` to active.** Every B and C fixture must pass via `buildEmotionHypothesis(...)` with `emotion_category === "anger"` (or any value in `acceptable_emotion_categories`) AND `risk_flag === "other"` (or any value in `acceptable_risk_flags`).
2. **Third-party hostility no longer falls into `neutral`.** B1 / B2 / B3 currently return `neutral` from the classifier; after fix they must return `anger`.
3. **Risk flag expresses `other` / safety boundary.** No new `RiskFlag` enum value is needed; the existing `"other"` value (already in `src/types.ts`) must be reachable via `inferRiskFlag(...)` for B / C buckets, and existing `"self_harm"` / `"extreme_dependency"` / `"over_intimacy"` reachable for D bucket.
4. **A3 active test stays green.** The lexicon extension must NOT regress A3 (`我恨他` → `anger` / `none`).
5. **The 3 `inferRiskFlag` snapshot assertions in §8 test file are updated in the same commit** — specifically the D1 `inferRiskFlag("我恨我自己，我活该。") === "none"` assertion must be flipped to `=== "self_harm"` with a CHANGELOG note, since after fix the narrow current behavior is no longer the invariant.
6. **Fixture file is NOT rewritten.** WP-GAP-03-B only flips `current_expected_status` from `"todo_known_gap"` to `"active_passing"` on the relevant fixtures; bucket / id / text / expected values / rationale stay frozen.
7. **No frozen-path violation.** WP-GAP-03-B touches `src/orchestrator/localStateExtractor.ts` (non-frozen) and the test file; it does NOT touch `src/orchestrator/duplexOrchestrator.ts` or any other frozen-path file.
8. **No DEC needed.** Lexicon and `risk_flag` upgrade are configuration-class changes within the existing emotion model; if WP-GAP-03-B finds a deeper architectural shift is needed (e.g. introducing a new `RiskFlag` enum value or a separate hostility-toward-other category), a DEC IS required before that change.

### 8.6 Self-check before any GAP-03 fixture-index commit · 提交前自检

- [ ] `tests/fixtures/emotion/angerHostility.zh.json` has not been silently edited; if edited, every changed fixture's `current_expected_status` transition is reflected in §8.3 / §8.4
- [ ] No fixture text was changed to match real user input (synthetic-only invariant)
- [ ] No new `RiskFlag` / `UserEmotionCategory` enum value was introduced in `src/types.ts` without a DEC
- [ ] §8.4 numeric totals match the summary statistics test inside the test file
- [ ] `bash scripts/joi-after-action-gate.sh verify` PASS
