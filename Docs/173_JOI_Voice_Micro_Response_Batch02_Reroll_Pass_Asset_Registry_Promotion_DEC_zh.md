# Doc 173 — JOI 语音 Micro-Response Batch 02 Reroll Pass-Asset Registry 提升裁定（DEC-126）

# Doc 173 — JOI Voice Micro-Response Batch 02 Reroll Pass-Asset Registry Promotion Decision (DEC-126)

> 文档类型：docs-only DEC（治理裁定）。结果 = COMPLETED：裁定唯一通过审听的 reroll attempt `RR-PRE-004-B_a1` 可在未来 implement WP 提升为 `audition_pass`；`a2`/`a3` 与原 `MRX-PRE-004` 不得提升；不改 registry JSON、不改任何 runtime 标志、运行时播放仍 BLOCKED、不声明 DEC-111 满足。
> Document type: docs-only DEC (governance adjudication). Result = COMPLETED: adjudicates that the only audition-passed reroll attempt `RR-PRE-004-B_a1` may be promoted to `audition_pass` in a future implement WP; `a2`/`a3` and the original `MRX-PRE-004` must not be promoted; changes no registry JSON, changes no runtime flag, runtime playback remains BLOCKED, claims no DEC-111 satisfaction.

This is a docs-only DEC.

这是一份 docs-only DEC。

---

## 1. 标题 / Title

`WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-PASS-ASSET-REGISTRY-PROMOTION-DEC`（DEC-126）。裁定 Owner reroll 音频裁决（`Docs/172`）中唯一 `pass` 的 attempt `RR-PRE-004-B_a1`（`我没走，就在这儿`，`MRX-PRE-004` 的替换文本）能否在未来 implement WP 提升为 registry 治理证据标签 `audition_pass`。**本 WP 不改写 registry JSON、不实现代码。**

`WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-PASS-ASSET-REGISTRY-PROMOTION-DEC` (DEC-126). Adjudicates whether the only `pass` attempt `RR-PRE-004-B_a1` (`我没走，就在这儿`, the replacement text for `MRX-PRE-004`) in the Owner reroll audio verdict (`Docs/172`) may be promoted to the registry governance evidence label `audition_pass` in a future implement WP. **This WP rewrites no registry JSON and implements no code.**

---

## 2. 状态 / Status

COMPLETED（docs-only DEC）。采纳 Option B：允许未来 implement WP 仅对 `RR-PRE-004-B_a1` 提升 `audition_pass`，排除 `a2`/`a3` 与原 `MRX-PRE-004`，不改任何 runtime 标志，本 WP 不写 registry。

COMPLETED (docs-only DEC). Adopts Option B: allow a future implement WP to promote `audition_pass` for `RR-PRE-004-B_a1` only, excluding `a2`/`a3` and the original `MRX-PRE-004`, changing no runtime flag, writing no registry in this WP.

This is a docs-only governance adjudication. This does not mutate registry metadata. This does not create `audition_pass` yet. This does not enable runtime playback. This does not satisfy DEC-111. This does not claim product readiness.

这是一份 docs-only 治理裁定。这不改动 registry 元数据。这暂不创建 `audition_pass`。这不启用运行时播放。这不满足 DEC-111。这不声明产品就绪。

---

## 3. 执行上下文 / Execution context

执行侧：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI；repo `/home/agent/Joi_Prototype`。本 WP 仅 docs：未调 OPC/CosyVoice/TTS、未生成/重 roll 音频、未跑推理、未访问 `/data/joi-voice-lab/**`、未改 registry / `src` / `tests` / `public`。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI; repo `/home/agent/Joi_Prototype`. This WP is docs only: no OPC/CosyVoice/TTS call, no audio generation/reroll, no inference, no `/data/joi-voice-lab/**` access, no registry / `src` / `tests` / `public` change.

---

## 4. 基线 / Baseline

`677b8a6 docs(voice): record batch 02 reroll owner audio verdict`（= `origin/main`），对应 `Docs/172`（reroll Owner 音频裁决记录）。

`677b8a6 docs(voice): record batch 02 reroll owner audio verdict` (= `origin/main`), corresponding to `Docs/172` (reroll Owner audio verdict record).

---

## 5. 范围 / Scope

仅改 `DECISION_LOG.md` + 本 DEC 文档 `Docs/173_...` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`。未改 registry JSON、`Docs/Voice_Assets/**`、`src/**`、`tests/**`、`public/**`、endpoint/route/WebSocket/provider/`DuplexOrchestrator`/`turnController`。

Changes only `DECISION_LOG.md` + this DEC document `Docs/173_...` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`. Changes no registry JSON, `Docs/Voice_Assets/**`, `src/**`, `tests/**`, `public/**`, endpoint/route/WebSocket/provider/`DuplexOrchestrator`/`turnController`.

---

## 6. 输入事实 / Input facts

- 原资产 `MRX-PRE-004 / 我没走开` 在 `Docs/165` 判 `reroll`（tag `needs_warmer`），并被 DEC-124（`Docs/166/167`）排除出 Batch 02 registry 提升（列为 `excluded_assets`）。
- DEC-125（`Docs/168`）选 Option B（文本优先），Owner 在 `Docs/169` 选定 reroll 文本 `我没走，就在这儿`（candidate `RR-PRE-004-B`）。
- `Docs/170` 经 canonical CosyVoice3 生成 3 个同文本 attempt（DEC-125 ≤3 上限）：`a1`（speed 1）、`a2`（speed 0.95）、`a3`（speed 0.92），均 24000 Hz mono PCM16。
- `Docs/172` 记录 Owner reroll 音频裁决：`a1` pass、`a2` reject、`a3` reject（count 3 — pass 1 / reject 2 / reroll 0 / blocked 0 / pending 0）。
- 当前 registry `audition_pass` 计数仍为 **39**（Batch 01 的 23 + Batch 02 的 16）。

- The original asset `MRX-PRE-004 / 我没走开` was judged `reroll` (tag `needs_warmer`) in `Docs/165` and excluded from the Batch 02 registry promotion by DEC-124 (`Docs/166/167`) (listed as `excluded_assets`).
- DEC-125 (`Docs/168`) selected Option B (text-first), and in `Docs/169` the Owner selected the reroll text `我没走，就在这儿` (candidate `RR-PRE-004-B`).
- `Docs/170` generated 3 same-text attempts via the canonical CosyVoice3 (DEC-125 ≤3 cap): `a1` (speed 1), `a2` (speed 0.95), `a3` (speed 0.92), all 24000 Hz mono PCM16.
- `Docs/172` recorded the Owner reroll audio verdict: `a1` pass, `a2` reject, `a3` reject (count 3 — pass 1 / reject 2 / reroll 0 / blocked 0 / pending 0).
- The current registry `audition_pass` count remains **39** (Batch 01's 23 + Batch 02's 16).

---

## 7. 问题 / Problem

`Docs/172` 的「Owner 音频 pass」是亲耳事实，不是 registry 状态。`RR-PRE-004-B_a1` 目前不在任何 registry，也无 `audition_pass`；原 `MRX-PRE-004` 仍是 batch02 registry 的 `excluded_assets`（reroll）。若让 pass 静默写 registry、顺带置任何 runtime 标志、或误把被拒的 `a2`/`a3` 或原冷呈现 `MRX-PRE-004` 一并提升，会越过 DEC-105/111/117 治理且无可审计规则。须先 DEC 裁定，再由独立 implement WP 写入。

The "Owner audio pass" in `Docs/172` is a by-ear fact, not a registry state. `RR-PRE-004-B_a1` is not yet in any registry and carries no `audition_pass`; the original `MRX-PRE-004` remains an `excluded_assets` (reroll) entry in the batch02 registry. Letting a pass silently write to the registry, set any runtime flag, or wrongly promote the rejected `a2`/`a3` or the original cold rendition `MRX-PRE-004` would bypass DEC-105/111/117 with no auditable rule. A DEC must adjudicate first, before a separate implement WP writes.

---

## 8. 选项 / Options

- **A**＝不提升 `RR-PRE-004-B_a1`（最稳妥但使 reroll 努力白费、PRE-004 缺口持续——仅在证据不足时用；本例 `Docs/170`+`Docs/172` 证据充分，故不采用）。
- **B（采纳）**＝套用 DEC-122/124 语义，允许未来 implement WP 仅对 `RR-PRE-004-B_a1` 提升 `audition_pass`，排除 `a2`/`a3` 与原 `MRX-PRE-004`，不改 runtime 标志，本 WP 不写 registry。
- **C（拒绝）**＝提升全部 3 个 attempt（含被拒 `a2`/`a3`）。
- **D（拒绝）**＝提升 `a1` 并标 runtime-ready / 启用播放。
- **E（拒绝）**＝提升 `a1` 并立即声明 DEC-111 满足。

- **A** = do not promote `RR-PRE-004-B_a1` (safest but wastes the reroll effort and leaves the PRE-004 gap — for insufficient evidence only; evidence in `Docs/170`+`Docs/172` is sufficient here, so not adopted).
- **B (adopted)** = apply DEC-122/124 semantics, allow a future implement WP to promote `audition_pass` for `RR-PRE-004-B_a1` only, excluding `a2`/`a3` and the original `MRX-PRE-004`, changing no runtime flag, writing no registry in this WP.
- **C (rejected)** = promote all 3 attempts (including the rejected `a2`/`a3`).
- **D (rejected)** = promote `a1` and mark runtime-ready / enable playback.
- **E (rejected)** = promote `a1` and immediately claim DEC-111 satisfied.

---

## 9. 决策（采纳 Option B）/ Decision (adopt Option B)

**允许迁移**（未来 implement WP 可执行）= 仅对 `RR-PRE-004-B_a1` 写入 `audition_pass`（及等价 `audition_status: AUDITION_PASS`）+ 引用 `Docs/172` 的 owner_audio_verdict（pass）证据对象 + 引用本 DEC（DEC-126）的 decision 来源，并保留 `Docs/170` 的 sha256/bytes/duration 资产证据。因 `RR-PRE-004-B_a1` 是 `MRX-PRE-004` 的替换音频，implement WP 须在 batch02 registry 中以可审计方式记录该替换关系：把 `MRX-PRE-004` 的 `excluded_assets`（reroll）状态更新为「已由 reroll 解决」，并加入提升后的 reroll 资产条目（registry id / 是否沿用 `MRX-PRE-004` 槽位由 implement 依 registry 风格定，如 DEC-122/124 先例）。

**Allowed transition** (a future implement WP may perform) = write `audition_pass` (and the equivalent `audition_status: AUDITION_PASS`) for `RR-PRE-004-B_a1` only + an owner_audio_verdict (pass) evidence object referencing `Docs/172` + the decision source referencing this DEC (DEC-126), preserving the `Docs/170` sha256/bytes/duration asset evidence. Because `RR-PRE-004-B_a1` is the replacement audio for `MRX-PRE-004`, the implement WP must record the replacement relationship auditably in the batch02 registry: update the `MRX-PRE-004` `excluded_assets` (reroll) state to "resolved by reroll" and add the promoted reroll asset entry (the registry id / whether to reuse the `MRX-PRE-004` slot decided by implement per registry style, as in the DEC-122/124 precedent).

**禁止迁移**（任何 WP 不得）= 提升被拒的 `RR-PRE-004-B_a2` / `RR-PRE-004-B_a3`；提升原冷呈现 `MRX-PRE-004 / 我没走开`（原音频）；置 `runtime_ready=true`/`runtime_enabled=true`/`client_visible=true`；改 `runtime_status` 为 enabled/ready/playable；标产品就绪；启用播放；改动 `RR-PRE-004-B_a1` 与该 `MRX-PRE-004` 替换记录之外的资产。

**Forbidden transitions** (no WP may do) = promote the rejected `RR-PRE-004-B_a2` / `RR-PRE-004-B_a3`; promote the original cold rendition `MRX-PRE-004 / 我没走开` (the original audio); set `runtime_ready=true`/`runtime_enabled=true`/`client_visible=true`; change `runtime_status` to enabled/ready/playable; mark product readiness; enable playback; mutate any asset other than `RR-PRE-004-B_a1` and that `MRX-PRE-004` replacement record.

---

## 10. 提升证据（implement 必须满足）/ Promotion evidence (the implement WP must satisfy)

每次提升须可审计，至少绑定：`asset_id`（`RR-PRE-004-B_a1`）+ `candidate_id`（`RR-PRE-004-B`）+ `attempt`（a1）+ `text`（`我没走，就在这儿`）+ `Docs/172` 的 Owner verdict（pass）+ `Docs/170` 的生成证据（sha256 `91b96e0302ba62945d826709f18bbc1b0d7c80e2b737348ffef113b0bc453a42`、bytes 165164、24000 Hz、mono、PCM16、duration 3.44s、speed 1）。仅文件名匹配不足。提升后该资产仍 `runtime_ready=no`/`runtime_enabled=false`/`client_visible=false`/`runtime_status=not_authorized`。

Every promotion must be auditable, binding at least: `asset_id` (`RR-PRE-004-B_a1`) + `candidate_id` (`RR-PRE-004-B`) + `attempt` (a1) + `text` (`我没走，就在这儿`) + the `Docs/172` Owner verdict (pass) + the `Docs/170` generation evidence (sha256 `91b96e0302ba62945d826709f18bbc1b0d7c80e2b737348ffef113b0bc453a42`, bytes 165164, 24000 Hz, mono, PCM16, duration 3.44s, speed 1). A filename-only match is insufficient. After promotion the asset remains `runtime_ready=no`/`runtime_enabled=false`/`client_visible=false`/`runtime_status=not_authorized`.

---

## 11. 资产资格 / Asset eligibility

- 仅 `RR-PRE-004-B_a1` 有资格进入未来 promotion implement（唯一 Owner-audio-pass）。
- `RR-PRE-004-B_a2`、`RR-PRE-004-B_a3` 不得提升（Owner reject）。
- 原 `MRX-PRE-004 / 我没走开`（原冷呈现音频）不得提升；其 `excluded_assets` 痕迹仅可由 implement 更新为「已由 reroll 解决」，不得赋 `audition_pass` 给原音频。

- Only `RR-PRE-004-B_a1` is eligible for a future promotion implement (the only Owner-audio-pass).
- `RR-PRE-004-B_a2` and `RR-PRE-004-B_a3` must not be promoted (Owner reject).
- The original `MRX-PRE-004 / 我没走开` (the original cold-rendition audio) must not be promoted; its `excluded_assets` trace may only be updated by implement to "resolved by reroll", and the original audio must not receive `audition_pass`.

---

## 12. `audition_pass` 语义 / `audition_pass` semantics

`audition_pass` 仍只是治理证据（Owner 音频审听通过），不是 runtime-ready、不是 registry 运行时可加载、不是最终产品接受。三级阶梯不变：`Owner verdict=pass` → `audition_pass` → `retained/accepted`（后者仍需后续 WP）。

`audition_pass` remains governance evidence only (Owner audio audition passed); it is not runtime-ready, not registry-runtime-loadable, and not final product acceptance. The three-tier ladder is unchanged: `Owner verdict=pass` → `audition_pass` → `retained/accepted` (the latter still needs a later WP).

---

## 13. 运行时状态 / Runtime status

不得变更 `runtime_ready` / `runtime_enabled` / `client_visible` / `runtime_status`。运行时播放仍 BLOCKED。本 DEC 不授权播放/mixer/ducking/AEC/no-self-trigger/client-visible 事件。

`runtime_ready` / `runtime_enabled` / `client_visible` / `runtime_status` must not change. Runtime playback remains BLOCKED. This DEC authorizes no playback/mixer/ducking/AEC/no-self-trigger/client-visible event.

---

## 14. 覆盖 gate 状态 / Coverage gate status

DEC-111 不在本 WP 中声明满足。当前 `audition_pass`=39；若未来 `RR-PRE-004-B_a1` 被提升，可能达 **40**。即便 40，DEC-111 仍要求提升后独立重算 category / similarity-family / cooldown-family（含 presence 族与强度层），本 DEC 不做该计算。`MRX-PRE-004` 缺口在 `a1` 成功提升前不算填补。

This WP claims no DEC-111 satisfaction. The current `audition_pass`=39; if `RR-PRE-004-B_a1` is later promoted, the count may reach **40**. Even at 40, DEC-111 still requires a separate post-promotion recalculation of category / similarity-family / cooldown-family (including the presence family and intensity tiers), which this DEC does not perform. The `MRX-PRE-004` gap is not considered filled until `a1` is successfully promoted.

---

## 15. Registry 发现 / Registry discovery

预期路径 `Docs/Voice_Assets/micro_response_asset_registry.batch02.v1.json`（16 条 `audition_pass` + `MRX-PRE-004` 列为 `excluded_assets`），preflight 知其存在；本 WP 不读取其内容做修改，也不修改任何 registry 文件。implement WP 将在该文件按风格落地 `RR-PRE-004-B_a1` 与替换记录。

Expected path `Docs/Voice_Assets/micro_response_asset_registry.batch02.v1.json` (16 `audition_pass` + `MRX-PRE-004` listed as `excluded_assets`), known present at preflight; this WP neither reads its content for modification nor modifies any registry file. The implement WP will land `RR-PRE-004-B_a1` and the replacement record in that file per style.

---

## 16. 验收标准与范围 / Acceptance Criteria & Scope

### 验收标准 / Acceptance Criteria

- 选定 Option B，拒 C/D/E，A 未触发（证据充分），理由基于 `Docs/170`+`Docs/172` 证据与 DEC-122/124 先例。
- 明确：仅 `RR-PRE-004-B_a1` 有资格提升；`a2`/`a3` 与原 `MRX-PRE-004` 不得提升。
- 明确：`audition_pass` 是治理证据、非 runtime-ready；不得改任何 runtime 标志；运行时播放仍 BLOCKED；DEC-111 不在本 WP 声明满足。
- 提升证据要求写明（asset/candidate/attempt/text/verdict/sha256/bytes）。
- `docs:check-bilingual`（Doc 173 干净）、manifest parse、`git diff --check`、`after:verify` 全绿；audio/binary guard clean；registry JSON 未改。

### Acceptance Criteria

- Option B selected, C/D/E rejected, A not triggered (sufficient evidence), with rationale grounded in the `Docs/170`+`Docs/172` evidence and the DEC-122/124 precedent.
- Stated: only `RR-PRE-004-B_a1` is eligible for promotion; `a2`/`a3` and the original `MRX-PRE-004` must not be promoted.
- Stated: `audition_pass` is governance evidence, not runtime-ready; no runtime flag may change; runtime playback remains BLOCKED; DEC-111 is not claimed satisfied in this WP.
- The promotion evidence requirement is written (asset/candidate/attempt/text/verdict/sha256/bytes).
- `docs:check-bilingual` (Doc 173 clean), manifest parse, `git diff --check`, and `after:verify` all green; audio/binary guard clean; the registry JSON is unchanged.

### 范围 / Scope

仅 docs（`DECISION_LOG.md` + `Docs/173_...` + manifest + CHANGELOG + WORKING_ON）；不触实现/registry/runtime 面。

Docs only (`DECISION_LOG.md` + `Docs/173_...` + manifest + CHANGELOG + WORKING_ON); touches no implementation/registry/runtime surface.

---

## 17. Redlines / 红线

docs-only DEC；不改 registry JSON；不改 `Docs/Voice_Assets/**`；不改 `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider 接口/`DuplexOrchestrator`/`turnController`/`package.json`/`package-lock.json`/`tsconfig*`/scripts/frozen exception ledger；不生成/不 reroll 音频；不调 OPC/CosyVoice/TTS；不访问 `/data/joi-voice-lab/**`；不改任何 runtime 标志；不启用运行时播放；不声明产品就绪；不声明 DEC-111 满足；不提交音频/模型/二进制；不触 Walla WEM；不改 Google Drive mirror；不改 DEC-105/111/116/117/119/120/122/123/124/125 边界。

docs-only DEC; changes no registry JSON; changes no `Docs/Voice_Assets/**`; changes no `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider interface/`DuplexOrchestrator`/`turnController`/`package.json`/`package-lock.json`/`tsconfig*`/scripts/frozen exception ledger; generates/rerolls no audio; calls no OPC/CosyVoice/TTS; accesses no `/data/joi-voice-lab/**`; changes no runtime flag; enables no runtime playback; claims no product readiness; claims no DEC-111 satisfaction; commits no audio/model/binary; does not touch Walla WEM; does not edit the Google Drive mirror; changes no DEC-105/111/116/117/119/120/122/123/124/125 boundary.

---

## 18. 非声明 / Non-claims

未提升任何资产到 `audition_pass`（本 WP 不写 registry）；未创建任何 registry 条目；`a2`/`a3` 未提升；原 `MRX-PRE-004` 未提升；未授权运行时播放；未声明产品就绪；未声明覆盖充分；未声明 DEC-111 满足；未对 `RR-PRE-004-B_a1` 之外资产做提升声明；不预占除 DEC-126 外的编号。Owner 音频 pass 不等于运行时就绪。

No asset is promoted to `audition_pass` (this WP writes no registry); no registry entry is created; `a2`/`a3` are not promoted; the original `MRX-PRE-004` is not promoted; no runtime playback authorized; no product readiness claimed; no coverage sufficiency claimed; no DEC-111 satisfaction claimed; no promotion claim about assets beyond `RR-PRE-004-B_a1`; reserves no number beyond DEC-126. Owner audio pass is not runtime readiness.

---

## 19. Follow-up gates / 后续门

1. `WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-PASS-ASSET-REGISTRY-PROMOTION-IMPLEMENT`（为 `RR-PRE-004-B_a1` 写 `audition_pass` 并记录 `MRX-PRE-004` 替换，仍无 runtime playback）。
2. `WP-VOICE-MICRO-RESPONSE-COVERAGE-GATE-STATUS-RECALCULATION`（提升后重算 DEC-111 的 count / category / similarity-family / cooldown-family）。
runtime playback 不得作为下一步。

1. `WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-PASS-ASSET-REGISTRY-PROMOTION-IMPLEMENT` (write `audition_pass` for `RR-PRE-004-B_a1` and record the `MRX-PRE-004` replacement, still no runtime playback).
2. `WP-VOICE-MICRO-RESPONSE-COVERAGE-GATE-STATUS-RECALCULATION` (recalculate DEC-111's count / category / similarity-family / cooldown-family after promotion).
Runtime playback must not be the next step.

---

## 20. 生命周期 / Lifecycle

docs-only DEC landing，改动范围 `DECISION_LOG.md` + `Docs/173_...` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`；不触 `src/**`/`tests/**`/`public/**`/registry JSON/frozen Docs/00-26；完成后不得自动进入 registry promotion 实现或 runtime playback。

docs-only DEC landing, scope `DECISION_LOG.md` + `Docs/173_...` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`; touches no `src/**`/`tests/**`/`public/**`/registry JSON/frozen Docs/00-26; after landing it must not auto-proceed to registry promotion implementation or runtime playback.

---

## 21. 参考 / References

- `Docs/172`（Batch 02 reroll Owner 音频裁决：`a1` pass / `a2`、`a3` reject）。
- `Docs/170`（Batch 02 reroll 音频生成记录：3 个 `RR-PRE-004-B` attempt + sha256/bytes/duration）。
- `Docs/169`（Batch 02 reroll 文本选项准备：Owner 选 B）。
- `Docs/168`（DEC-125：Batch 02 reroll 计划，≤3 attempt）。
- `Docs/166`/`Docs/167`（DEC-124 + 实现：Batch 02 audition_pass 提升，`MRX-PRE-004` 列为 excluded）。
- `Docs/156`（DEC-122：Batch 01 audition_pass 提升语义）。
- 基线 `677b8a6`。

- `Docs/172` (Batch 02 reroll Owner audio verdict: `a1` pass / `a2`, `a3` reject).
- `Docs/170` (Batch 02 reroll audio generation record: 3 `RR-PRE-004-B` attempts + sha256/bytes/duration).
- `Docs/169` (Batch 02 reroll text options prep: Owner selected B).
- `Docs/168` (DEC-125: Batch 02 reroll plan, ≤3 attempts).
- `Docs/166`/`Docs/167` (DEC-124 + implementation: Batch 02 audition_pass promotion, `MRX-PRE-004` listed as excluded).
- `Docs/156` (DEC-122: Batch 01 audition_pass promotion semantics).
- Baseline `677b8a6`.
