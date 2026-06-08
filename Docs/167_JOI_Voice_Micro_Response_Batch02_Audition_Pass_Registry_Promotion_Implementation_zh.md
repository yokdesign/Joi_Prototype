# Doc 167 — JOI 语音 Micro-Response Batch 02 `audition_pass` registry 提升实现记录

# Doc 167 — JOI Voice Micro-Response Batch 02 `audition_pass` Registry Promotion Implementation Record

> 文档类型：实现记录（registry 元数据写入；DEC-124 授权范围内）。
> Document type: implementation record (registry metadata write; within the DEC-124 authorization).

---

## 1. 标题 / Title

`WP-VOICE-MICRO-RESPONSE-BATCH02-PASS-ASSET-REGISTRY-PROMOTION-IMPLEMENT`。执行 DEC-124 授权的 registry 元数据提升：将 Doc 165 中 verdict=pass 的 16 条 Batch 02 资产标注治理证据标签 `audition_pass`，并显式排除 reroll 件 `MRX-PRE-004`。

`WP-VOICE-MICRO-RESPONSE-BATCH02-PASS-ASSET-REGISTRY-PROMOTION-IMPLEMENT`. Executes the DEC-124-authorized registry metadata promotion: labels the 16 Batch 02 assets with verdict=pass in Doc 165 with the governance evidence label `audition_pass`, and explicitly excludes the reroll asset `MRX-PRE-004`.

本实现仅写入治理证据。
This implementation writes governance evidence only.

---

## 2. 状态 / Status

COMPLETED（registry 元数据写入）。新建 `Docs/Voice_Assets/micro_response_asset_registry.batch02.v1.json`，含 16 条 `audition_status=AUDITION_PASS` + `governance_labels:["audition_pass"]` + `owner_audio_verdict` 证据对象；零 runtime 标志被提升。

COMPLETED (registry metadata write). Created `Docs/Voice_Assets/micro_response_asset_registry.batch02.v1.json` with 16 entries carrying `audition_status=AUDITION_PASS` + `governance_labels:["audition_pass"]` + an `owner_audio_verdict` evidence object; zero runtime flags promoted.

本实现把 16 条 Batch 02 pass 资产提升为 `audition_pass`。
This promotes 16 Batch 02 pass assets to `audition_pass`.

本实现不提升 `MRX-PRE-004`。
This does not promote `MRX-PRE-004`.

本实现不启用运行时播放；不设置 runtime_ready/runtime_enabled/client_visible；不满足 DEC-111；不声明产品就绪；未向 Git 提交任何音频/模型/二进制。
This does not enable runtime playback. This does not set runtime_ready/runtime_enabled/client_visible. This does not satisfy DEC-111. This does not claim product readiness. No audio/model/binary was committed to Git.

---

## 3. 执行上下文 / Execution context

执行侧：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI；仓库 `/home/agent/Joi_Prototype`。仅改 registry 元数据 + 文档治理文件；不改 `src/**`/`tests/**`/`public/**`/契约/runtime；未发起任何 OPC / TTS 调用；未访问 `/data/joi-voice-lab/**`。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI; repo `/home/agent/Joi_Prototype`. Changes only registry metadata + documentation governance files; changes no `src/**`/`tests/**`/`public/**`/contract/runtime; made no OPC / TTS call; accessed no `/data/joi-voice-lab/**`.

---

## 4. 基线 / Baseline

`4e6dfe1 docs(voice): decide batch 02 pass-asset registry promotion`（= `origin/main`，DEC-124 / Doc 166 之后）。

`4e6dfe1 docs(voice): decide batch 02 pass-asset registry promotion` (= `origin/main`, after DEC-124 / Doc 166).

---

## 5. 范围 / Scope

新增/改动文件：`Docs/Voice_Assets/micro_response_asset_registry.batch02.v1.json`（新建）+ 本 `Docs/167` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`。未改 Batch 01 registry；未改任何 runtime 字段；未改 `src/**`/`tests/**`/`public/**`。

New/changed files: `Docs/Voice_Assets/micro_response_asset_registry.batch02.v1.json` (new) + this `Docs/167` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`. Did not change the Batch 01 registry; changed no runtime field; changed no `src/**`/`tests/**`/`public/**`.

---

## 6. DEC-124 来源 / DEC-124 source

DEC-124（`Docs/166`）裁定：16 条 Batch 02 Owner-audio-pass 资产可在未来 implement WP 提升为治理证据状态 `audition_pass`（沿用 DEC-122 语义）；reroll 件 `MRX-PRE-004` 明确排除；任何 runtime 标志一律禁止变更；DEC-111 仍不被满足。本实现据此执行 `pass → audition_pass` 这一**唯一被授权**的迁移。

DEC-124 (`Docs/166`) adjudicated: the 16 Batch 02 Owner-audio-pass assets may be promoted in a future implementation WP to the governance evidence state `audition_pass` (applying DEC-122 semantics); the reroll asset `MRX-PRE-004` is explicitly excluded; any runtime flag change is forbidden; DEC-111 remains unsatisfied. This implementation performs exactly the **only authorized** transition `pass → audition_pass`.

---

## 7. Doc 165 判定来源 / Doc 165 verdict source

`Docs/165` 记录 Owner 对 17 条 Batch 02 生成资产的亲耳试听判定 = 16 pass + 1 reroll（`MRX-PRE-004`，tag `needs_warmer`），audition-only。本实现仅提升 Doc 165 中 verdict=pass 的 16 条；未对其外任何资产提升；未臆造缺失 ID；未提升纯文本候选；未提升 reroll 件。

`Docs/165` records the Owner's by-ear listening verdict over the 17 generated Batch 02 assets = 16 pass + 1 reroll (`MRX-PRE-004`, tag `needs_warmer`), audition-only. This implementation promotes only the 16 with verdict=pass in Doc 165; promotes no asset beyond them; invents no missing ID; promotes no text-only candidate; promotes no reroll asset.

---

## 8. Doc 163 生成证据来源 / Doc 163 generation evidence source

`Docs/163` 记录 17 条 Batch 02 候选由 canonical CosyVoice3（`joi-cosyvoice3-opc-a1` / `Fun-CosyVoice3-0.5B` @ OPC 127.0.0.1:8897，canonical 参考嗓 `joi_canonical_ref_v1.wav`，依 DEC-123）生成的逐条证据（bytes / sample_rate / duration / sha256）。本实现把这 16 条 pass 资产的 `sha256` / `bytes` / `sample_rate` / `duration_ms` 逐条带入 registry，作为 `owner_audio_verdict.sha256_evidence` 与音频元数据，确保治理证据可审计、与生成记录字节一致。

`Docs/163` records the per-asset generation evidence (bytes / sample_rate / duration / sha256) for the 17 Batch 02 candidates produced by canonical CosyVoice3 (`joi-cosyvoice3-opc-a1` / `Fun-CosyVoice3-0.5B` @ OPC 127.0.0.1:8897, canonical reference voice `joi_canonical_ref_v1.wav`, per DEC-123). This implementation carries the `sha256` / `bytes` / `sample_rate` / `duration_ms` of the 16 pass assets into the registry as `owner_audio_verdict.sha256_evidence` and audio metadata, keeping the governance evidence auditable and byte-consistent with the generation record.

---

## 9. Registry 路径 / Registry path(s)

新建：`Docs/Voice_Assets/micro_response_asset_registry.batch02.v1.json`（`registry_id=joi_micro_response_asset_registry_batch02`，`version=1.0.0`，`status=metadata_only_not_runtime_readable`，16 条 entries）。Batch 01 registry（`micro_response_asset_registry.batch01.v1.json`）**未被改动**。由于 Batch 02 资产此前不在任何 registry，依 DEC-124 / 仓库 batch 命名风格选择新建独立 batch02 registry 文件，结构尽量对齐 batch01。

New: `Docs/Voice_Assets/micro_response_asset_registry.batch02.v1.json` (`registry_id=joi_micro_response_asset_registry_batch02`, `version=1.0.0`, `status=metadata_only_not_runtime_readable`, 16 entries). The Batch 01 registry (`micro_response_asset_registry.batch01.v1.json`) was **not modified**. Because the Batch 02 assets were previously absent from any registry, a separate new batch02 registry file was created per DEC-124 / the repo batch naming style, with structure kept as consistent with batch01 as possible.

---

## 10. 已提升资产 / Assets promoted

16 条，全部 verdict=pass，sha256 与 Doc 163 / Doc 165 证据逐字节一致：

16 entries, all verdict=pass, sha256 byte-for-byte consistent with the Doc 163 / Doc 165 evidence:

`MRX-THK-003` `MRX-THK-004` `MRX-THK-005` · `MRX-TRN-003` `MRX-TRN-004` `MRX-TRN-005` · `MRX-BND-003` `MRX-BND-004` `MRX-BND-005` · `MRX-RPR-003` `MRX-RPR-004` `MRX-RPR-005` · `MRX-EMO-004` · `MRX-CON-004` · `MRX-REA-004` · `MRX-ACK-004`。

提升数 = 16；未提升数 = 1（`MRX-PRE-004`，reroll，排除）。registry entries 仅含这 16 条 pass 资产。

Promoted = 16; not-promoted = 1 (`MRX-PRE-004`, reroll, excluded). The registry entries contain only these 16 pass assets.

---

## 11. 被排除的 reroll 资产 / Excluded reroll asset

`MRX-PRE-004 / 我没走开`（category=presence，intensity=low）Owner audio verdict = `reroll`，tag = `needs_warmer`。该件**不在** `entries` 中，仅在顶层 `excluded_assets` 留痕，记 `owner_audio_verdict: reroll` / `tag: needs_warmer` / `reroll_required: true` / `audition_status: none` / `registry_status: not_promoted` / `runtime_ready: no`；不写 `audition_pass`、不写 `AUDITION_PASS`、不写 `runtime_enabled`、不写 `client_visible`。它在 reroll → 重新试听 → 提升完成前不计入覆盖。

`MRX-PRE-004 / 我没走开` (category=presence, intensity=low) has Owner audio verdict = `reroll`, tag = `needs_warmer`. This asset is **not** in `entries`; it is recorded only under the top-level `excluded_assets` with `owner_audio_verdict: reroll` / `tag: needs_warmer` / `reroll_required: true` / `audition_status: none` / `registry_status: not_promoted` / `runtime_ready: no`; it receives no `audition_pass`, no `AUDITION_PASS`, no `runtime_enabled`, no `client_visible`. It does not count toward coverage until rerolled, re-auditioned, and promoted.

本实现不提升 `MRX-PRE-004`。
This does not promote `MRX-PRE-004`.

---

## 12. 写入的元数据字段 / Metadata fields written

每条 promoted entry 含：

Each promoted entry carries:

- 身份/文本：`registry_id` `asset_id` `candidate_id` `matrix_id` `text_label` `language` `category` `intensity` `length_tier`。
- 音频证据：`duration_ms` `sample_rate` `channels` `audio_format`(`wav_pcm16`) `audio_sha256` `audio_bytes` `generation_route` `generated_artifact_label`（git-ignored，不提交）。
- 治理证据：`audition_status:"AUDITION_PASS"`、`governance_labels:["audition_pass"]`、`owner_audio_verdict`（`{ status:"pass", label:"audition_pass", label_alias:"owner_audio_pass", scope:"batch02_audio_audition_only", verdict_doc:Docs/165, decision_doc:Docs/166, generation_doc:Docs/163, decision:"DEC-124", sha256_evidence:<该条 sha256>, sha256_verified_byte_for_byte:true, audition_scope_only_no_runtime:true, audition_scope_only_no_product_acceptance:true }`）。

顶层含 `audition_pass_promotion`（wp / decision=DEC-124 / 各来源 doc / label / 别名 / promoted_count=16 / promoted_ids / excluded_ids=[MRX-PRE-004] / scope / baseline=4e6dfe1 / non_claims）。

The top level carries `audition_pass_promotion` (wp / decision=DEC-124 / source docs / label / alias / promoted_count=16 / promoted_ids / excluded_ids=[MRX-PRE-004] / scope / baseline=4e6dfe1 / non_claims).

---

## 13. 明确未改/未设的 runtime 字段 / Runtime fields explicitly NOT changed

每条 promoted entry 的 runtime 字段一律写为阻塞值并**非**提升：`runtime_status="not_authorized"`、`runtime_ready="no"`、`runtime_enabled=false`、`client_visible=false`；顶层 `runtime_enabled_default=false`、`client_visible_default=false`、`runtime_contract` 全 `not_implemented/not_authorized/false`。Batch 01 registry 的 runtime 字段未被触碰。

Every promoted entry's runtime fields are written as blocking values and are **not** promoted: `runtime_status="not_authorized"`, `runtime_ready="no"`, `runtime_enabled=false`, `client_visible=false`; the top level keeps `runtime_enabled_default=false`, `client_visible_default=false`, and a `runtime_contract` that is all `not_implemented/not_authorized/false`. The Batch 01 registry runtime fields were not touched.

本实现不设置 runtime_ready/runtime_enabled/client_visible。
This does not set runtime_ready/runtime_enabled/client_visible.

---

## 14. DEC-111 覆盖 gate 状态 / DEC-111 coverage status

未满足。本提升后 `audition_pass` 累计：Batch 01 = 23 + Batch 02 = 16 → 可能合计 39。DEC-111 更强 gate（约 40）不因本 WP 自动满足；类别均衡 / similarity-family / cooldown-family 仍需重新核算；且 `MRX-PRE-004` reroll 仍 pending。

Not satisfied. After this promotion the cumulative `audition_pass` count is Batch 01 = 23 + Batch 02 = 16 → possible total 39. The DEC-111 stronger gate (around 40) is not automatically satisfied by this WP; category balance / similarity-family / cooldown-family recalculation remains required; and the `MRX-PRE-004` reroll remains pending.

本实现不满足 DEC-111。
This does not satisfy DEC-111.

---

## 15. 产品就绪状态 / Product readiness status

未声明。`audition_pass` = audition 范围治理证据，非 runtime 可用、非最终产品接受。无资产因本实现变为 runtime-playable。

Not claimed. `audition_pass` = audition-scope governance evidence, not runtime availability and not final product acceptance. No asset becomes runtime-playable by this implementation.

本实现不声明产品就绪。
This does not claim product readiness.

---

## 16. 验证 / Validation

- batch02 registry JSON 解析通过；batch01 registry JSON 解析通过；DOC_MANIFEST JSON 解析通过。
- `audition_status=AUDITION_PASS` entry 数 = 16；entries 总数 = 16；无其他资产被提升。
- `MRX-PRE-004` 不在 entries、无 `audition_pass`、无 runtime 提升；仅在 `excluded_assets` 留痕。
- runtime 标志提升正则扫描在 batch02 文件与整体 diff 上 clean（无 `runtime_ready=true/yes/enabled/ready`、无 `runtime_enabled=true/yes`、无 `client_visible=true/yes`、无 `runtime_status=enabled/ready/playable`）。
- `git diff --check` / `git diff --cached --check` 干净；forbidden-surface guard = clean；audio/model/binary guard = clean。
- `docs:check-bilingual`、`after:verify`：见 §checkpoint。
- 无音频/模型/二进制被 track/stage；被忽略的 `artifacts/tts-audio/micro_response_*` `.wav` 仍未被 track/stage/解除忽略。

- batch02 registry JSON parses; batch01 registry JSON parses; DOC_MANIFEST JSON parses.
- `audition_status=AUDITION_PASS` entry count = 16; total entries = 16; no other asset promoted.
- `MRX-PRE-004` is not in entries, has no `audition_pass`, and has no runtime promotion; it is recorded only under `excluded_assets`.
- the runtime-flag-promotion regex scan is clean on the batch02 file and the overall diff (no `runtime_ready=true/yes/enabled/ready`, no `runtime_enabled=true/yes`, no `client_visible=true/yes`, no `runtime_status=enabled/ready/playable`).
- `git diff --check` / `git diff --cached --check` clean; forbidden-surface guard = clean; audio/model/binary guard = clean.
- `docs:check-bilingual`, `after:verify`: see the checkpoint.
- no audio/model/binary tracked/staged; the ignored `artifacts/tts-audio/micro_response_*` `.wav` remain untracked/unstaged/not-unignored.

---

## 17. Redlines / 红线

仅改 registry 元数据（新建 batch02 文件)+ 文档治理文件；未改 `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider 接口/`DuplexOrchestrator`/`turnController`/`package*.json`/`tsconfig*`/scripts/frozen-exception ledger；未改任何 runtime 标志；未启用运行时播放；未提升 `MRX-PRE-004`；未声明产品就绪；未声明 DEC-111 gate 满足；未发起 OPC / TTS 调用；未访问 `/data/joi-voice-lab/**`；未提交音频/模型/二进制；未触 Walla WEM；未改 Google Drive mirror。

Changed only registry metadata (a new batch02 file) + documentation governance files; changed no `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider interface/`DuplexOrchestrator`/`turnController`/`package*.json`/`tsconfig*`/scripts/frozen-exception ledger; changed no runtime flag; enabled no runtime playback; promoted no `MRX-PRE-004`; claimed no product readiness; claimed no DEC-111 gate satisfaction; made no OPC / TTS call; accessed no `/data/joi-voice-lab/**`; committed no audio/model/binary; did not touch Walla WEM; did not edit the Google Drive mirror.

未向 Git 提交任何音频/模型/二进制。
No audio/model/binary was committed to Git.

---

## 18. 下一步建议 WP / Next recommended WP

首选 `WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-PLAN-DEC`——针对 `MRX-PRE-004 / 我没走开`（reroll，needs_warmer）制定重生成/重试听计划；因为一条已知 reroll 件阻塞更强 gate。备选 `WP-VOICE-MICRO-RESPONSE-COVERAGE-GATE-STATUS-RECALCULATION`——核算 39 条状态下的 count / category / similarity-family / cooldown-family。runtime playback 不得作为下一步。

Preferred: `WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-PLAN-DEC` — plan the reroll/re-audition for `MRX-PRE-004 / 我没走开` (reroll, needs_warmer), because one known reroll asset blocks the stronger gate. Alternative: `WP-VOICE-MICRO-RESPONSE-COVERAGE-GATE-STATUS-RECALCULATION` — compute the count / category / similarity-family / cooldown-family under the 39-asset state. Runtime playback must not be the next step.

---

## 19. 参考 / References

- `Docs/166_..._Batch02_Pass_Asset_Registry_Promotion_DEC_zh.md`（DEC-124；本实现的授权来源）。
- `Docs/165_..._Batch02_Owner_Audio_Verdict_Record_zh.md`（Owner 16 pass + 1 reroll 判定；提升输入）。
- `Docs/163_..._Batch02_Audio_Generation_Record_zh.md`（生成证据：sha256/bytes/sample_rate/duration）。
- `Docs/162_..._Batch02_Audio_Generation_Plan_DEC_zh.md`（DEC-123 生成策略）。
- `Docs/161_..._Batch02_Owner_Text_Review_Record_zh.md`（文本接受来源）。
- `Docs/157_..._Batch01_Audition_Pass_Registry_Promotion_Implementation_zh.md`（Batch 01 提升先例 / schema 范式）。
- `Docs/Voice_Assets/micro_response_asset_registry.batch02.v1.json`（本实现新建的 registry，version 1.0.0）。
- 基线 `4e6dfe1`。

- `Docs/166_..._Batch02_Pass_Asset_Registry_Promotion_DEC_zh.md` (DEC-124; the authorization source for this implementation).
- `Docs/165_..._Batch02_Owner_Audio_Verdict_Record_zh.md` (the Owner 16 pass + 1 reroll verdict; the promotion input).
- `Docs/163_..._Batch02_Audio_Generation_Record_zh.md` (the generation evidence: sha256/bytes/sample_rate/duration).
- `Docs/162_..._Batch02_Audio_Generation_Plan_DEC_zh.md` (the DEC-123 generation policy).
- `Docs/161_..._Batch02_Owner_Text_Review_Record_zh.md` (the text acceptance source).
- `Docs/157_..._Batch01_Audition_Pass_Registry_Promotion_Implementation_zh.md` (the Batch 01 promotion precedent / schema template).
- `Docs/Voice_Assets/micro_response_asset_registry.batch02.v1.json` (the registry created by this implementation, version 1.0.0).
- Baseline `4e6dfe1`.
