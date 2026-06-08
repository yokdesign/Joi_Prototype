# Doc 156 — JOI 语音 Micro-Response Batch 01 已通过资产 registry 提升治理裁定（DEC-122）

# Doc 156 — JOI Voice Micro-Response Batch 01 Accepted-Asset Registry Promotion Governance DEC (DEC-122)

> 文档类型：治理 DEC（docs-only，不写 registry，不实现代码）。
> Document type: governance DEC (docs-only, no registry write, no code implementation).

---

## 1. 标题 / Title

`WP-VOICE-MICRO-RESPONSE-BATCH01-ACCEPTED-ASSET-REGISTRY-PROMOTION-DEC`（DEC-122）。裁定 Owner 音频 audition `pass` 判定（Doc 155）未来如何提升为 registry 治理标签 / 状态，而**本 WP 不改写 registry**。

`WP-VOICE-MICRO-RESPONSE-BATCH01-ACCEPTED-ASSET-REGISTRY-PROMOTION-DEC` (DEC-122). Adjudicates how an Owner audio-audition `pass` verdict (Doc 155) may, in the future, be promoted into registry governance labels / states, while **this WP does not rewrite the registry**.

---

## 2. 状态 / Status

COMPLETED（docs-only DEC）。裁定确立 `verdict → audition_pass → retained/accepted` 的提升阶梯与边界。

COMPLETED (docs-only DEC). The decision establishes the `verdict → audition_pass → retained/accepted` promotion ladder and its boundaries.

这是一个 docs-only 治理 DEC。这不改写 registry 运行时状态。这不启用运行时播放。这不声明产品就绪。这不满足 DEC-111 覆盖 gate。音频 audition `pass` 判定仅为 audition 范围的接受。未向 Git 提交任何音频/模型/二进制。

This is a docs-only governance DEC. This does not mutate registry runtime state. This does not enable runtime playback. This does not claim product readiness. This does not satisfy the DEC-111 coverage gate. An audio-audition `pass` verdict is audition-scope acceptance only. No audio/model/binary was committed to Git.

---

## 3. 执行上下文 / Execution context

执行侧：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI。docs-only；不改 `src/**`/`tests/**`/`public/**`；不改 registry JSON（`Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` 本 WP 只读）。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI. Docs-only; changes no `src/**`/`tests/**`/`public/**`; changes no registry JSON (`Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` is read-only this WP).

---

## 4. 基线 / Baseline

`97275f6 docs(voice): record batch 01 owner listening verdict`（= `origin/main`，Doc 155 之后）。registry 路径 `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` 经 preflight 确认存在（只读）。

`97275f6 docs(voice): record batch 01 owner listening verdict` (= `origin/main`, after Doc 155). The registry path `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` was confirmed present at preflight (read-only).

---

## 5. 决策摘要 / Decision summary

确立三级提升阶梯：`Owner verdict = pass`（原始事实判定）→ `audition_pass`（治理证据标签，未来 implement WP 可写）→ `retained` / `accepted`（更强 registry 提升状态，需未来显式 implement 规则）。任何 runtime 标志（`runtime_ready` / `runtime_enabled` / `client_visible` / `runtime_status` / playback gate）**一律不变**。本 DEC 只定义语义与授权边界，不写 registry、不解锁播放、不声明覆盖充分。

Establish a three-tier promotion ladder: `Owner verdict = pass` (the raw factual verdict) → `audition_pass` (a governance evidence label a future implement WP may write) → `retained` / `accepted` (stronger registry promotion states requiring future explicit implement rules). Every runtime flag (`runtime_ready` / `runtime_enabled` / `client_visible` / `runtime_status` / playback gate) stays **unchanged**. This DEC only defines the semantics and the authorization boundary; it writes no registry, unlocks no playback, and claims no coverage sufficiency.

---

## 6. 问题 / 背景 / Problem / context

Doc 155 记录 Owner 对 23 条 Batch 01 真实资产「all pass」。但 `Owner verdict = pass` 是一条**亲耳试听事实**，不是 registry 状态。若让 pass 判定**静默**改变 registry 运行时状态（如直接置 `runtime_ready=yes` 或 `accepted`），会越过 DEC-105/111/117 的播放与覆盖治理，且无可审计的提升规则。因此需要先以 DEC 裁定「pass 如何、按什么证据、提升到哪一级」，再由独立 implement WP 实际写入。

Doc 155 records the Owner's "all pass" over the 23 Batch 01 real assets. But `Owner verdict = pass` is a **by-ear listening fact**, not a registry state. Letting a pass verdict **silently** mutate registry runtime state (e.g. directly setting `runtime_ready=yes` or `accepted`) would bypass the DEC-105/111/117 playback and coverage governance and leave no auditable promotion rule. Hence a DEC must first adjudicate "how, on what evidence, and to which tier a pass promotes", before a separate implement WP performs the actual write.

---

## 7. 定义 / Definitions

- `Owner verdict = pass`：Doc 155 记录的原始 Owner 亲耳试听判定，audition-only，纯事实，不含 registry 语义。/ The raw Owner by-ear listening verdict recorded in Doc 155, audition-only, a pure fact with no registry semantics.
- `audition_pass`（首选标签；别名 / registry 命名参考 `owner_audio_pass`）：治理**证据标签**，表示「该资产已通过 Owner 音频 audition」。本 DEC 仅定义其语义并授权未来写入；它**不**等于 runtime 可用，也**不**等于最终 accepted。未来 implement WP 依 registry 风格决定实际字段与值（如 `audition_status: AUDITION_PASS` 或等价形式）。/ A governance **evidence label** meaning "this asset has passed the Owner audio audition". This DEC only defines its meaning and authorizes a future write; it is **not** runtime availability and **not** final accepted. A future implement WP decides the actual field/value per registry style (e.g. `audition_status: AUDITION_PASS` or equivalent).
- `retained` / `accepted`：更强的 registry 提升状态（保留 / 正式接受），需未来 implement WP 的**显式规则**单独裁定写入，不在本 DEC 自动发生。/ Stronger registry promotion states (retained / formally accepted), requiring a future implement WP's **explicit rules** to write, not automatic under this DEC.
- runtime 标志（`runtime_ready` / `runtime_enabled` / `client_visible` / `runtime_status` / playback gate）：运行时可用性开关。本 DEC 及任何 pass/`audition_pass`/`retained`/`accepted` 提升**均不得**改变它们。/ Runtime availability switches. Neither this DEC nor any pass/`audition_pass`/`retained`/`accepted` promotion may change them.

为何选 `audition_pass` 而非 `owner_audio_pass` 作为首选：`audition_pass` 更清楚表达「审听通过」，不易被误读为 runtime/product accepted；`owner_audio_pass` 虽贴近现有 `owner_listening_status` 命名，但易与既有值 `OWNER_AUDIO_ACCEPTED` 混淆，让人误以为已是最终 accepted。`owner_audio_pass` 保留为别名 / registry 命名参考。

Why `audition_pass` is preferred over `owner_audio_pass`: `audition_pass` more clearly conveys "passed the audition" and resists being misread as runtime/product accepted; `owner_audio_pass`, though close to the existing `owner_listening_status` naming, is easily confused with the existing value `OWNER_AUDIO_ACCEPTED`, which could be mistaken for a final accepted state. `owner_audio_pass` is kept as an alias / registry naming reference.

---

## 8. 备选方案 / Options considered

- A（采纳）：定义 `verdict → audition_pass → retained/accepted` 三级阶梯 + 证据要求 + 顺序，本 DEC 只裁定语义，registry 写入留给 implement WP。/ (Adopted) Define the three-tier ladder + evidence requirements + ordering; this DEC adjudicates semantics only, leaving the registry write to an implement WP.
- B（拒绝）：pass 判定直接静默提升为 `accepted` 并置 runtime 标志。拒绝——越过 DEC-105/111/117 治理，无审计规则，可能误解锁播放。/ (Rejected) Let a pass verdict silently promote to `accepted` and set runtime flags. Rejected — bypasses DEC-105/111/117 governance, lacks an auditable rule, and risks unlocking playback.
- C（拒绝）：本 WP 直接改写 registry JSON 落地 `audition_pass`。拒绝——本 WP 为 docs-only DEC，registry 写入需独立 implement WP 以保留 baseline/审计。/ (Rejected) Have this WP directly rewrite the registry JSON to land `audition_pass`. Rejected — this WP is a docs-only DEC; the registry write needs a separate implement WP to preserve baseline/audit.
- D（拒绝）：跳过中间标签，直接定义 pass→retained/accepted。拒绝——缺少「审听通过但未达运行时/覆盖」的中间语义层，易混淆。/ (Rejected) Skip the intermediate label and define pass→retained/accepted directly. Rejected — loses the intermediate "passed audition but not runtime/coverage-ready" semantic layer and invites confusion.

---

## 9. 决策 / Decision

采纳 Option A。裁定如下提升策略：

Adopt Option A. The promotion policy is adjudicated as follows:

- **允许的迁移（未来 implement WP 可执行）/ Allowed transitions (a future implement WP may perform):** `pass → audition_pass`——对每条在 Doc 155 中 verdict=pass 的资产，未来 implement WP 可在 registry 写入治理证据标签 `audition_pass`（具体字段/值由该 WP 依 registry 风格定）。/ `pass → audition_pass` — for each asset with verdict=pass in Doc 155, a future implement WP may write the governance evidence label `audition_pass` into the registry (exact field/value decided by that WP per registry style).
- **需未来显式规则的迁移 / Transitions requiring future explicit rules:** `audition_pass → retained` 与 `audition_pass → accepted` 不在本 DEC 自动发生；其条件（如保留策略、相似族去重、类别配额）由后续 implement / coverage WP 显式裁定。/ `audition_pass → retained` and `audition_pass → accepted` do not happen automatically under this DEC; their conditions (retention policy, similarity-family dedup, category quotas) are adjudicated explicitly by a later implement / coverage WP.
- **禁止的迁移（任何 WP 均不得因 pass/标签提升而触发）/ Forbidden transitions (no WP may trigger via a pass/label promotion):** 改变 `runtime_ready` / `runtime_enabled` / `client_visible` / `runtime_status` / 任何 playback gate。任何资产**不因本 DEC 变为 runtime-playable**。运行时播放仍由 DEC-105/111/117 + 独立 runtime-playback DEC 治理。/ Changing `runtime_ready` / `runtime_enabled` / `client_visible` / `runtime_status` / any playback gate. No asset becomes runtime-playable because of this DEC. Runtime playback remains governed by DEC-105/111/117 + a separate runtime-playback DEC.
- **提升所需证据（未来 implement WP 必须满足）/ Evidence required for a future promotion (a future implement WP must satisfy):** 每条提升必须可审计，至少绑定：registry_id + sha256 字节匹配（与 registry 记录一致）+ Doc 155 verdict 引用 + Doc 153 audition 路径证据。仅文件名匹配不足以提升。/ Every promotion must be auditable, binding at least: registry_id + sha256 byte-match (consistent with the registry record) + a Doc 155 verdict reference + the Doc 153 audition path evidence. A filename-only match is insufficient to promote.
- **顺序 / Ordering:** 本 DEC（策略）→ `...PROMOTION-IMPLEMENT`（registry 写入 `audition_pass`，仍无 runtime playback）→ `...COVERAGE-GATE-STATUS-CALCULATION`（promotion 后核算 DEC-111）。本 DEC 自身不做任何 JSON 写入。/ This DEC (policy) → `...PROMOTION-IMPLEMENT` (registry write of `audition_pass`, still no runtime playback) → `...COVERAGE-GATE-STATUS-CALCULATION` (compute DEC-111 after promotion). This DEC performs no JSON write itself.

---

## 10. 验收标准与范围 / Acceptance Criteria & scope

本 DEC 确立的是**提升语义与授权边界**，不是任何资产的 registry 状态变更。音频 audition `pass`（含未来 `audition_pass` 标签）= audition 范围接受，**非**产品接受、**非**覆盖充分、**非**运行时就绪。

What this DEC establishes is the **promotion semantics and authorization boundary**, not a registry state change for any asset. An audio-audition `pass` (and the future `audition_pass` label) = audition-scope acceptance, **not** product acceptance, **not** coverage sufficiency, **not** runtime readiness.

验收标准 / Acceptance Criteria：DEC-122 + `Docs/156` 落地于基线 `97275f6`；三级阶梯（verdict / `audition_pass` / retained-accepted）、允许-需规则-禁止迁移、提升证据、执行顺序、覆盖 gate 未满足理由、红线均写清且明确 docs-only；registry JSON 未改（只读）；`docs:check-bilingual`（Doc 156 干净）、manifest parse、`git diff --check`、`after:verify` 全绿。

Acceptance Criteria: DEC-122 + `Docs/156` land on baseline `97275f6`; the three-tier ladder (verdict / `audition_pass` / retained-accepted), the allowed/rules-required/forbidden transitions, the promotion evidence, the execution ordering, the coverage-gate-not-met reasons, and the redlines are written clearly and explicitly docs-only; the registry JSON is unchanged (read-only); `docs:check-bilingual` (Doc 156 clean), manifest parse, `git diff --check`, and `after:verify` are all green.

---

## 11. 覆盖 gate 状态 / Coverage gate status

DEC 明确：23 条通过的资产**不自动满足** DEC-111。理由：

The DEC states clearly: the 23 passed assets do **not** automatically satisfy DEC-111. Reasons:

1. DEC-111 不仅要求**数量**，还要求**类别均衡（category balance）**与**相似族分布（similarity-family distribution）**。/ DEC-111 requires not only **count** but also **category balance** and **similarity-family distribution**.
2. 已接受的音频资产必须在**应用 registry promotion 规则之后**才计数。/ Accepted audio assets must be counted only **after** the registry promotion rules are applied.
3. 相似或重复变体可能需先做 **cooldown-family / similarity-family** 处理，才能计入 runtime readiness。/ Similar or duplicate variants may need **cooldown-family / similarity-family** treatment before counting toward runtime readiness.
4. 因此覆盖 gate 核算必须是 promotion 策略裁定**之后**的独立 WP。当前计数 23 < 首批 gate 约 30，故首个覆盖 gate **未达标**。/ Therefore coverage gate calculation must be a separate WP **after** the promotion policy is decided. The current count 23 < the first-batch gate of ~30, so the first coverage gate is **not met**.

---

## 12. 已接受的内容 / What is accepted

仅：确立提升阶梯的语义、允许/禁止迁移、证据要求与执行顺序。这把 Doc 155 的 Owner pass 判定接上一条可审计的、不越权的未来提升路径。

Only: the establishment of the promotion ladder's semantics, the allowed/forbidden transitions, the evidence requirements, and the execution ordering. This connects Doc 155's Owner pass verdict to an auditable, non-overreaching future promotion path.

---

## 13. 未被接受的内容 / What is not accepted

未提升任何资产到 `audition_pass`/`retained`/`accepted`（本 WP 不写 registry）；未声明覆盖充分；未授权运行时播放；未声明产品就绪；未对这 23 条之外的资产做任何声明。

No asset is promoted to `audition_pass`/`retained`/`accepted` (this WP writes no registry); no coverage sufficiency claimed; no runtime playback authorized; no product readiness claimed; no claim about assets beyond these 23.

---

## 14. 本 DEC 不做的事 / What this DEC does NOT do

不写 / 不改 registry JSON；不改任何 runtime 标志；不解锁运行时播放；不声明 DEC-111 满足；不声明产品就绪；不改 `src/**`/`tests/**`/`public/**`/契约/runtime；不提交音频/模型/二进制；不预占除 DEC-122 外的编号。

Does not write/modify the registry JSON; changes no runtime flag; unlocks no runtime playback; claims no DEC-111 satisfaction; claims no product readiness; changes no `src/**`/`tests/**`/`public/**`/contract/runtime; commits no audio/model/binary; reserves no number beyond DEC-122.

---

## 15. Redlines / 红线

docs-only：未改 registry JSON（只读）；未改 `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider 接口/`DuplexOrchestrator`/`turnController`；未改任何 runtime 标志；未启用运行时播放；未声明产品就绪；未声明 DEC-111 gate 满足；未提交音频/模型/二进制；未重启 HIMO 8891；未发 roadshow 信号；未触 Walla WEM；未改 Google Drive mirror；未改 DEC-105/111/117/119/120 边界。

Docs-only: changed no registry JSON (read-only); changed no `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider interface/`DuplexOrchestrator`/`turnController`; changed no runtime flag; enabled no runtime playback; claimed no product readiness; claimed no DEC-111 gate satisfaction; committed no audio/model/binary; did not restart HIMO 8891; sent no roadshow signal; did not touch Walla WEM; did not edit the Google Drive mirror; changed no DEC-105/111/117/119/120 boundary.

---

## 16. 下一步建议 WP / Next recommended WP

固定后续顺序（不得把 runtime playback 列为下一步）：

Fixed follow-up sequence (runtime playback must not be the next WP):

1. `WP-VOICE-MICRO-RESPONSE-BATCH01-ACCEPTED-ASSET-REGISTRY-PROMOTION-IMPLEMENT`——把本 DEC 批准的治理标签/状态变更（`audition_pass`）写入 registry 元数据；**仍无 runtime playback**。/ Apply the DEC-approved governance label/state change (`audition_pass`) to registry metadata; **still no runtime playback**.
2. `WP-VOICE-MICRO-RESPONSE-COVERAGE-GATE-STATUS-CALCULATION`——promotion 后核算 DEC-111 的 count / category / similarity-family 覆盖状态，判定首个覆盖 gate 是否达标或仍阻塞。/ After promotion, compute the DEC-111 count / category / similarity-family coverage status and decide whether the first coverage gate is met or still blocked.

---

## 17. 参考 / References

- `Docs/155_JOI_Voice_Micro_Response_Batch01_Owner_Listening_Verdict_Record_zh.md`（Owner all-pass 判定；本 DEC 的输入）。
- `Docs/153`（MRX-PRE-001 真实资产 audition 结果）；`Docs/152`（audition 准备/阻塞）。
- `Docs/129/130`（DEC-111 覆盖扩充计划 + 覆盖矩阵：count + category balance + similarity-family + 首批 gate ~30）。
- `Docs/146/147`（DEC-119/120 client-visible 音频契约 + 受控 dev-only 可听 smoke）；`Docs/144`（DEC-117 AEC-free 安全包络）。
- `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json`（23 条；本 WP 只读，未改）。
- 基线 `97275f6`。

- `Docs/155_JOI_Voice_Micro_Response_Batch01_Owner_Listening_Verdict_Record_zh.md` (the Owner all-pass verdict; the input to this DEC).
- `Docs/153` (MRX-PRE-001 real-asset audition result); `Docs/152` (audition prep/blocker).
- `Docs/129/130` (DEC-111 coverage expansion plan + coverage matrix: count + category balance + similarity-family + first gate ~30).
- `Docs/146/147` (DEC-119/120 client-visible audio contract + controlled dev-only audible smoke); `Docs/144` (DEC-117 AEC-free safe envelope).
- `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` (23 entries; read-only this WP, unchanged).
- Baseline `97275f6`.
