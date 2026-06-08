# Doc 174 — JOI 语音 Micro-Response Batch 02 reroll `audition_pass` registry 提升实现记录

# Doc 174 — JOI Voice Micro-Response Batch 02 Reroll `audition_pass` Registry Promotion Implementation Record

> 文档类型：实现记录（registry 元数据写入；DEC-126 授权范围内）。
> Document type: implementation record (registry metadata write; within the DEC-126 authorization).

---

## 1. 标题 / Title

`WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-PASS-ASSET-REGISTRY-PROMOTION-IMPLEMENT`。执行 DEC-126 授权的 registry 元数据提升：把 reroll 件 `RR-PRE-004-B_a1`（`我没走，就在这儿`，`MRX-PRE-004` 的替代件）唯一标注治理证据标签 `audition_pass`。

`WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-PASS-ASSET-REGISTRY-PROMOTION-IMPLEMENT`. Executes the DEC-126-authorized registry metadata promotion: labels exactly the reroll asset `RR-PRE-004-B_a1` (`我没走，就在这儿`, the replacement for `MRX-PRE-004`) with the governance evidence label `audition_pass`.

本实现仅写入治理证据。
This implementation writes governance evidence only.

---

## 2. 状态 / Status

COMPLETED（registry 元数据写入）。在 `Docs/Voice_Assets/micro_response_asset_registry.batch02.v1.json` 追加 1 条 `audition_status=AUDITION_PASS` + `governance_labels:["audition_pass"]` + `owner_audio_verdict` 证据对象的 reroll entry，并将版本由 1.0.0 升至 1.1.0；零 runtime 标志被提升。

COMPLETED (registry metadata write). Appended 1 reroll entry carrying `audition_status=AUDITION_PASS` + `governance_labels:["audition_pass"]` + an `owner_audio_verdict` evidence object to `Docs/Voice_Assets/micro_response_asset_registry.batch02.v1.json`, and bumped the version from 1.0.0 to 1.1.0; zero runtime flags promoted.

本实现仅把 `RR-PRE-004-B_a1` 提升为 `audition_pass`。
This promotes only `RR-PRE-004-B_a1` to `audition_pass`.

本实现不提升 `RR-PRE-004-B_a2`、`RR-PRE-004-B_a3` 或原 `MRX-PRE-004`。
This does not promote `RR-PRE-004-B_a2`, `RR-PRE-004-B_a3`, or original `MRX-PRE-004`.

本实现不启用运行时播放；不设置 runtime_ready/runtime_enabled/client_visible；不满足 DEC-111;不声明产品就绪;未向 Git 提交任何音频/模型/二进制。
This does not enable runtime playback. This does not set runtime_ready/runtime_enabled/client_visible. This does not satisfy DEC-111. This does not claim product readiness. No audio/model/binary was committed to Git.

---

## 3. 执行上下文 / Execution context

执行侧：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI；仓库 `/home/agent/Joi_Prototype`。仅改 registry 元数据 + 文档治理文件;不改 `src/**`/`tests/**`/`public/**`/契约/runtime；未发起任何 OPC / TTS 调用；未访问 `/data/joi-voice-lab/**`。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI; repo `/home/agent/Joi_Prototype`. Changes only registry metadata + documentation governance files; changes no `src/**`/`tests/**`/`public/**`/contract/runtime; made no OPC / TTS call; accessed no `/data/joi-voice-lab/**`.

---

## 4. 基线 / Baseline

`5f37a90 docs(voice): decide batch 02 reroll pass-asset registry promotion (DEC-126)`（= `origin/main`，DEC-126 / Doc 173 之后）。

`5f37a90 docs(voice): decide batch 02 reroll pass-asset registry promotion (DEC-126)` (= `origin/main`, after DEC-126 / Doc 173).

---

## 5. 范围 / Scope

改动文件：`Docs/Voice_Assets/micro_response_asset_registry.batch02.v1.json`（追加 reroll entry + 版本升级 + 排除痕迹更新）+ 本 `Docs/174` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`。未改 Batch 01 registry；未改任何 runtime 字段；未改 `src/**`/`tests/**`/`public/**`。

Changed files: `Docs/Voice_Assets/micro_response_asset_registry.batch02.v1.json` (appended reroll entry + version bump + excluded-trace update) + this `Docs/174` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`. Did not change the Batch 01 registry; changed no runtime field; changed no `src/**`/`tests/**`/`public/**`.

---

## 6. DEC-126 来源 / DEC-126 source

DEC-126（`Docs/173`）裁定：仅 `RR-PRE-004-B_a1` 有资格在未来 implement WP 提升为治理证据状态 `audition_pass`；`RR-PRE-004-B_a2`/`RR-PRE-004-B_a3` 与原 `MRX-PRE-004` 一律不得提升；任何 runtime 标志禁止变更；DEC-111 仍不被满足。本实现据此执行这一**唯一被授权**的 `pass → audition_pass` 迁移。

DEC-126 (`Docs/173`) adjudicated: only `RR-PRE-004-B_a1` is eligible for promotion in a future implementation WP to the governance evidence state `audition_pass`; `RR-PRE-004-B_a2`/`RR-PRE-004-B_a3` and original `MRX-PRE-004` must not be promoted; any runtime flag change is forbidden; DEC-111 remains unsatisfied. This implementation performs exactly the **only authorized** transition `pass → audition_pass`.

---

## 7. Doc 172 判定来源 / Doc 172 verdict source

`Docs/172` 记录 Owner 对 3 条 reroll 试听件的亲耳判定 = 1 pass（`RR-PRE-004-B_a1`）+ 2 reject（`a2`/`a3`），audition-only。本实现仅提升 `RR-PRE-004-B_a1`；未对 `a2`/`a3` 提升；未对原 `MRX-PRE-004` 提升；未臆造判定。

`Docs/172` records the Owner's by-ear verdict over the 3 reroll attempts = 1 pass (`RR-PRE-004-B_a1`) + 2 reject (`a2`/`a3`), audition-only. This implementation promotes only `RR-PRE-004-B_a1`; promotes no `a2`/`a3`; promotes no original `MRX-PRE-004`; invents no verdict.

---

## 8. Doc 170 生成证据来源 / Doc 170 generation evidence source

`Docs/170` 记录 3 条 reroll 件由 canonical CosyVoice3（`joi-cosyvoice3-opc-a1` / `Fun-CosyVoice3-0.5B` @ OPC 127.0.0.1:8897，canonical 参考嗓 `joi_canonical_ref_v1.wav`，依 DEC-123/DEC-125）生成的逐条证据。本实现把 `RR-PRE-004-B_a1` 的 `sha256=91b96e0302ba62945d826709f18bbc1b0d7c80e2b737348ffef113b0bc453a42`、`bytes=165164`、`sample_rate=24000`、`channels=1`、`duration_ms=3440`、`generation_speed=1`、`audio_format=wav_pcm16` 带入 registry，作为 `owner_audio_verdict.sha256_evidence` 与音频元数据，确保治理证据可审计、与生成记录字节一致。

`Docs/170` records the per-attempt generation evidence for the 3 reroll attempts produced by canonical CosyVoice3 (`joi-cosyvoice3-opc-a1` / `Fun-CosyVoice3-0.5B` @ OPC 127.0.0.1:8897, canonical reference voice `joi_canonical_ref_v1.wav`, per DEC-123/DEC-125). This implementation carries `RR-PRE-004-B_a1`'s `sha256=91b96e0302ba62945d826709f18bbc1b0d7c80e2b737348ffef113b0bc453a42`, `bytes=165164`, `sample_rate=24000`, `channels=1`, `duration_ms=3440`, `generation_speed=1`, `audio_format=wav_pcm16` into the registry as `owner_audio_verdict.sha256_evidence` and audio metadata, keeping the governance evidence auditable and byte-consistent with the generation record.

---

## 9. Registry 路径 / Registry path

`Docs/Voice_Assets/micro_response_asset_registry.batch02.v1.json`（`registry_id=joi_micro_response_asset_registry_batch02`，version 由 1.0.0 升至 1.1.0，`status=metadata_only_not_runtime_readable`）。entries 由 16 条增至 17 条。Batch 01 registry（`micro_response_asset_registry.batch01.v1.json`）**未被改动**。

`Docs/Voice_Assets/micro_response_asset_registry.batch02.v1.json` (`registry_id=joi_micro_response_asset_registry_batch02`, version bumped 1.0.0 → 1.1.0, `status=metadata_only_not_runtime_readable`). The entries grow from 16 to 17. The Batch 01 registry (`micro_response_asset_registry.batch01.v1.json`) was **not modified**.

---

## 10. 已提升资产 / Asset promoted

1 条：`RR-PRE-004-B_a1`（candidate `RR-PRE-004-B`，attempt `a1`，`reroll_for=MRX-PRE-004`，text `我没走，就在这儿`，category `presence`，intensity `medium-low`，length_tier `short-medium`，speed 1）。sha256 与 Doc 170 / Doc 172 证据逐字节一致。提升数 = 1；entries 中 `AUDITION_PASS` 总数由 16 增至 17。

1 entry: `RR-PRE-004-B_a1` (candidate `RR-PRE-004-B`, attempt `a1`, `reroll_for=MRX-PRE-004`, text `我没走，就在这儿`, category `presence`, intensity `medium-low`, length_tier `short-medium`, speed 1). sha256 byte-for-byte consistent with the Doc 170 / Doc 172 evidence. Promoted = 1; the total `AUDITION_PASS` count in entries grows from 16 to 17.

本实现仅把 `RR-PRE-004-B_a1` 提升为 `audition_pass`。
This promotes only `RR-PRE-004-B_a1` to `audition_pass`.

---

## 11. 被排除的资产 / Excluded assets

- `RR-PRE-004-B_a2`（speed 0.95，verdict reject）与 `RR-PRE-004-B_a3`（speed 0.92，verdict reject）：**不在** `entries` 中，仅在顶层 `rejected_reroll_attempts` 留痕，记 `owner_audio_verdict: reject` / `audition_status: none` / `registry_status: not_promoted` / `runtime_ready: no`；不写 `audition_pass`。
- 原 `MRX-PRE-004 / 我没走开`：仍仅在顶层 `excluded_assets` 留痕，保持 `audition_status: none` / `registry_status: not_promoted` / `runtime_ready: no`，并补记 `reroll_status: resolved_by_reroll` / `resolved_by: RR-PRE-004-B_a1` / `resolution_decision: DEC-126`，但其音频本体**永不**被提升。

- `RR-PRE-004-B_a2` (speed 0.95, verdict reject) and `RR-PRE-004-B_a3` (speed 0.92, verdict reject): **not** in `entries`; recorded only under the top-level `rejected_reroll_attempts` with `owner_audio_verdict: reject` / `audition_status: none` / `registry_status: not_promoted` / `runtime_ready: no`; receive no `audition_pass`.
- Original `MRX-PRE-004 / 我没走开`: still recorded only under the top-level `excluded_assets`, kept at `audition_status: none` / `registry_status: not_promoted` / `runtime_ready: no`, with added `reroll_status: resolved_by_reroll` / `resolved_by: RR-PRE-004-B_a1` / `resolution_decision: DEC-126`, but its audio body is **never** promoted.

本实现不提升 `RR-PRE-004-B_a2`、`RR-PRE-004-B_a3` 或原 `MRX-PRE-004`。
This does not promote `RR-PRE-004-B_a2`, `RR-PRE-004-B_a3`, or original `MRX-PRE-004`.

---

## 12. 写入的元数据字段 / Metadata fields written

promoted entry `RR-PRE-004-B_a1` 含：

The promoted entry `RR-PRE-004-B_a1` carries:

- 身份/文本：`registry_id` `asset_id` `candidate_id` `matrix_id` `attempt` `reroll_for` `text_label` `language` `category` `intensity` `length_tier`。
- 音频证据：`duration_ms` `sample_rate` `channels` `audio_format`(`wav_pcm16`) `audio_sha256` `audio_bytes` `generation_speed` `generation_route` `generated_artifact_label`（git-ignored，不提交）。
- 治理证据：`audition_status:"AUDITION_PASS"`、`governance_labels:["audition_pass"]`、`owner_audio_verdict`（`{ status:"pass", label:"audition_pass", label_alias:"owner_audio_pass", scope:"batch02_reroll_audio_audition_only", verdict_doc:Docs/172, decision_doc:Docs/173, generation_doc:Docs/170, decision:"DEC-126", sha256_evidence:<sha256>, sha256_verified_byte_for_byte:true, audition_scope_only_no_runtime:true, audition_scope_only_no_product_acceptance:true }`）。

顶层新增 `reroll_audition_pass_promotion`（wp / decision=DEC-126 / 各来源 doc / label / 别名 / promoted_count=1 / promoted_ids=[RR-PRE-004-B_a1] / excluded_ids=[RR-PRE-004-B_a2,RR-PRE-004-B_a3,MRX-PRE-004] / reroll_for=MRX-PRE-004 / resolves_excluded_asset=MRX-PRE-004 / scope / baseline=5f37a90 / non_claims），并升级 `version` 至 1.1.0、新增 `reroll_promotion_baseline`、追加一条 `non_claims`。

The top level adds `reroll_audition_pass_promotion` (wp / decision=DEC-126 / source docs / label / alias / promoted_count=1 / promoted_ids=[RR-PRE-004-B_a1] / excluded_ids=[RR-PRE-004-B_a2,RR-PRE-004-B_a3,MRX-PRE-004] / reroll_for=MRX-PRE-004 / resolves_excluded_asset=MRX-PRE-004 / scope / baseline=5f37a90 / non_claims), bumps `version` to 1.1.0, adds `reroll_promotion_baseline`, and appends one `non_claims` line.

---

## 13. 明确未改/未设的 runtime 字段 / Runtime fields explicitly NOT changed

新 entry 的 runtime 字段一律写为阻塞值并**非**提升：`runtime_status="not_authorized"`、`runtime_ready="no"`、`runtime_enabled=false`、`client_visible=false`;顶层 `runtime_enabled_default=false`、`client_visible_default=false`、`runtime_contract` 全 `not_implemented/not_authorized/false` 均未变。Batch 01 registry 的 runtime 字段未被触碰。

The new entry's runtime fields are written as blocking values and are **not** promoted: `runtime_status="not_authorized"`, `runtime_ready="no"`, `runtime_enabled=false`, `client_visible=false`; the top level keeps `runtime_enabled_default=false`, `client_visible_default=false`, and a `runtime_contract` that is all `not_implemented/not_authorized/false` unchanged. The Batch 01 registry runtime fields were not touched.

本实现不设置 runtime_ready/runtime_enabled/client_visible。
This does not set runtime_ready/runtime_enabled/client_visible.

---

## 14. DEC-111 覆盖 gate 状态 / DEC-111 coverage status

未满足。本提升前 `audition_pass` 累计 = 39（Batch 01 = 23 + Batch 02 = 16）；本提升后 = 40（追加 `RR-PRE-004-B_a1`）。但 DEC-111 不因计数到 40 自动满足：类别均衡 / similarity-family / cooldown-family 仍需在提升后重新核算;仅凭计数不充分。本 WP 不执行该核算。

Not satisfied. Before this promotion the cumulative `audition_pass` count = 39 (Batch 01 = 23 + Batch 02 = 16); after this promotion = 40 (adding `RR-PRE-004-B_a1`). But DEC-111 is not automatically satisfied by reaching 40: category balance / similarity-family / cooldown-family must be recalculated after promotion; count alone is insufficient. This WP does not perform that recalculation.

本实现不满足 DEC-111。
This does not satisfy DEC-111.

---

## 15. 产品就绪状态 / Product readiness status

未声明。`audition_pass` = audition 范围治理证据，非 runtime 可用、非最终产品接受。无资产因本实现变为 runtime-playable。runtime playback 仍 BLOCKED。

Not claimed. `audition_pass` = audition-scope governance evidence, not runtime availability and not final product acceptance. No asset becomes runtime-playable by this implementation. Runtime playback remains BLOCKED.

本实现不声明产品就绪。
This does not claim product readiness.

---

## 16. 验证 / Validation

- batch02 registry JSON 解析通过;batch01 registry JSON 解析通过;DOC_MANIFEST JSON 解析通过。
- entries 中 `audition_status=AUDITION_PASS` 数 = 17（16 + `RR-PRE-004-B_a1`）;`RR-PRE-004-B_a1` ∈ entries;`a2`/`a3`/原 `MRX-PRE-004` ∉ entries 且无 `audition_pass`。
- 原 `MRX-PRE-004` 在 `excluded_assets` 保持 `registry_status=not_promoted` / `audition_status=none`，仅补记 reroll 解决痕迹。
- runtime 标志提升正则扫描在 batch02 文件与整体 diff 上 clean（无 `runtime_ready=true/yes/enabled/ready`、无 `runtime_enabled=true/yes`、无 `client_visible=true/yes`、无 `runtime_status=enabled/ready/playable`）。
- `git diff --check` / `git diff --cached --check` 干净;forbidden-surface guard = clean;audio/model/binary guard = clean。
- `docs:check-bilingual`、`after:verify`：见 §checkpoint。
- 无音频/模型/二进制被 track/stage;被忽略的 `artifacts/tts-audio/micro_response_*` `.wav` 仍未被 track/stage/解除忽略。

- batch02 registry JSON parses; batch01 registry JSON parses; DOC_MANIFEST JSON parses.
- `audition_status=AUDITION_PASS` count in entries = 17 (16 + `RR-PRE-004-B_a1`); `RR-PRE-004-B_a1` ∈ entries; `a2`/`a3`/original `MRX-PRE-004` ∉ entries and have no `audition_pass`.
- original `MRX-PRE-004` in `excluded_assets` stays `registry_status=not_promoted` / `audition_status=none`, with only the reroll-resolution trace added.
- the runtime-flag-promotion regex scan is clean on the batch02 file and the overall diff (no `runtime_ready=true/yes/enabled/ready`, no `runtime_enabled=true/yes`, no `client_visible=true/yes`, no `runtime_status=enabled/ready/playable`).
- `git diff --check` / `git diff --cached --check` clean; forbidden-surface guard = clean; audio/model/binary guard = clean.
- `docs:check-bilingual`, `after:verify`: see the checkpoint.
- no audio/model/binary tracked/staged; the ignored `artifacts/tts-audio/micro_response_*` `.wav` remain untracked/unstaged/not-unignored.

---

## 17. Redlines / 红线

仅改 registry 元数据 + 文档治理文件;未改 `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider 接口/`DuplexOrchestrator`/`turnController`/`package*.json`/`tsconfig*`/scripts/frozen-exception ledger;未改任何 runtime 标志;未启用运行时播放;未提升 `a2`/`a3`/原 `MRX-PRE-004`;未声明产品就绪;未声明 DEC-111 gate 满足;未发起 OPC / TTS 调用;未访问 `/data/joi-voice-lab/**`;未提交音频/模型/二进制;未触 Walla WEM;未改 Google Drive mirror。

Changed only registry metadata + documentation governance files; changed no `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider interface/`DuplexOrchestrator`/`turnController`/`package*.json`/`tsconfig*`/scripts/frozen-exception ledger; changed no runtime flag; enabled no runtime playback; promoted no `a2`/`a3`/original `MRX-PRE-004`; claimed no product readiness; claimed no DEC-111 gate satisfaction; made no OPC / TTS call; accessed no `/data/joi-voice-lab/**`; committed no audio/model/binary; did not touch Walla WEM; did not edit the Google Drive mirror.

未向 Git 提交任何音频/模型/二进制。
No audio/model/binary was committed to Git.

---

## 18. 下一步建议 WP / Next recommended WP

`WP-VOICE-MICRO-RESPONSE-COVERAGE-GATE-STATUS-RECALCULATION`——在 40 条 `audition_pass` 状态下核算 count / category / similarity-family / cooldown-family，判定 DEC-111 gate 是否满足。runtime playback 不得作为下一步。

`WP-VOICE-MICRO-RESPONSE-COVERAGE-GATE-STATUS-RECALCULATION` — under the 40-asset `audition_pass` state, compute count / category / similarity-family / cooldown-family and judge whether the DEC-111 gate is satisfied. Runtime playback must not be the next step.

---

## 19. 参考 / References

- `Docs/173_..._Batch02_Reroll_Pass_Asset_Registry_Promotion_DEC_zh.md`（DEC-126;本实现的授权来源）。
- `Docs/172_..._Batch02_Reroll_Owner_Audio_Verdict_Record_zh.md`（Owner 1 pass + 2 reject 判定;提升输入）。
- `Docs/170_..._Batch02_Reroll_Audio_Generation_Record_zh.md`（生成证据：sha256/bytes/sample_rate/duration）。
- `Docs/169_..._Batch02_Reroll_Text_Options_Prep_zh.md`（Owner reroll 文本选择来源）。
- `Docs/167_..._Batch02_Audition_Pass_Registry_Promotion_Implementation_zh.md`（Batch 02 首批提升先例 / schema 范式）。
- `Docs/Voice_Assets/micro_response_asset_registry.batch02.v1.json`（本实现更新的 registry，version 1.1.0）。
- 基线 `5f37a90`。

- `Docs/173_..._Batch02_Reroll_Pass_Asset_Registry_Promotion_DEC_zh.md` (DEC-126; the authorization source for this implementation).
- `Docs/172_..._Batch02_Reroll_Owner_Audio_Verdict_Record_zh.md` (the Owner 1 pass + 2 reject verdict; the promotion input).
- `Docs/170_..._Batch02_Reroll_Audio_Generation_Record_zh.md` (the generation evidence: sha256/bytes/sample_rate/duration).
- `Docs/169_..._Batch02_Reroll_Text_Options_Prep_zh.md` (the Owner reroll text selection source).
- `Docs/167_..._Batch02_Audition_Pass_Registry_Promotion_Implementation_zh.md` (the Batch 02 first promotion precedent / schema template).
- `Docs/Voice_Assets/micro_response_asset_registry.batch02.v1.json` (the registry updated by this implementation, version 1.1.0).
- Baseline `5f37a90`.
