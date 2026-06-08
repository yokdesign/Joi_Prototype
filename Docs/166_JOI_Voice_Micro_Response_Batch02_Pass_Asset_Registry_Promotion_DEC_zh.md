# Doc 166 — JOI 语音 Micro-Response Batch 02 Pass 资产 Registry 提升治理 DEC（DEC-124）

# Doc 166 — JOI Voice Micro-Response Batch 02 Pass-Asset Registry Promotion Governance DEC (DEC-124)

> 文档类型：docs-only 治理裁定（DEC-124）。结果 = COMPLETED:采纳 Option B —— 允许未来 implement WP 把 Docs/165 记录的 16 条 Batch 02 Owner-audio-pass 资产提升为 registry 治理证据标签 `audition_pass`(沿用 DEC-122 语义),显式排除 reroll 件 `MRX-PRE-004`;本 WP 不改写 registry、不创建 `audition_pass`、不动任何 runtime 标志、不满足 DEC-111。
> Document type: docs-only governance adjudication (DEC-124). Result = COMPLETED: adopts Option B — a future implement WP may promote the 16 Batch 02 Owner-audio-pass assets recorded in Docs/165 to the registry governance evidence label `audition_pass` (reusing DEC-122 semantics), explicitly excluding the reroll asset `MRX-PRE-004`; this WP rewrites no registry, creates no `audition_pass`, changes no runtime flag, and does not satisfy DEC-111.

This is a docs-only DEC.

这是一份 docs-only DEC。

This does not mutate registry metadata.

这不改动 registry 元数据。

This does not create `audition_pass` in this WP.

本 WP 不创建 `audition_pass`。

This does not promote `MRX-PRE-004`.

这不提升 `MRX-PRE-004`。

This does not enable runtime playback.

这不启用运行时播放。

This does not set runtime_ready/runtime_enabled/client_visible.

这不设置 runtime_ready/runtime_enabled/client_visible。

This does not claim product readiness.

这不声明产品就绪。

This does not satisfy DEC-111.

这不满足 DEC-111。

Owner audio pass is not runtime readiness.

Owner 音频通过不等于运行时就绪。

No audio/model/binary was committed to Git.

没有音频/模型/二进制被提交进 Git。

---

## 1. 标题 / Title

`WP-VOICE-MICRO-RESPONSE-BATCH02-PASS-ASSET-REGISTRY-PROMOTION-DEC`（DEC-124）。裁定 Docs/165 记录的 16 条 Batch 02 Owner-audio-pass 资产是否可在未来 implement WP 提升为 registry 治理证据状态 `audition_pass`。

`WP-VOICE-MICRO-RESPONSE-BATCH02-PASS-ASSET-REGISTRY-PROMOTION-DEC` (DEC-124). Adjudicates whether the 16 Batch 02 Owner-audio-pass assets recorded in Docs/165 may be promoted to the registry governance evidence state `audition_pass` in a future implementation WP.

---

## 2. 状态 / Status

COMPLETED（docs-only DEC）。采纳 Option B:允许未来 implement WP 对 16 条 pass 资产写入 `audition_pass` 治理证据,排除 `MRX-PRE-004`;拒绝 Option C/D/E;Option A 作为「证据不足时」的回退未被触发(证据充分)。本 WP 不写 registry。

COMPLETED (docs-only DEC). Adopts Option B: a future implement WP may write the `audition_pass` governance evidence for the 16 pass assets, excluding `MRX-PRE-004`; rejects Options C/D/E; Option A (the "insufficient evidence" fallback) is not triggered (evidence is sufficient). This WP writes no registry.

This is a docs-only DEC. This does not mutate registry metadata. This does not create `audition_pass` in this WP. This does not promote `MRX-PRE-004`. This does not enable runtime playback. This does not set runtime_ready/runtime_enabled/client_visible. This does not claim product readiness. This does not satisfy DEC-111. Owner audio pass is not runtime readiness. No audio/model/binary was committed to Git.

这是一份 docs-only DEC。这不改动 registry 元数据。本 WP 不创建 `audition_pass`。这不提升 `MRX-PRE-004`。这不启用运行时播放。这不设置 runtime_ready/runtime_enabled/client_visible。这不声明产品就绪。这不满足 DEC-111。Owner 音频通过不等于运行时就绪。没有音频/模型/二进制被提交进 Git。

---

## 3. 执行上下文 / Execution context

执行侧：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI;repo `/home/agent/Joi_Prototype`。本 WP 为 docs-only DEC:不改 registry、不生成/不 reroll 音频、不调 OPC/CosyVoice/TTS、不访问 `/data/joi-voice-lab/**`、不改 `src/**`/`tests/**`/`public/**`。registry 文件 `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` 仅在 preflight 只读查看。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI; repo `/home/agent/Joi_Prototype`. This WP is a docs-only DEC: no registry change, no audio generation/reroll, no OPC/CosyVoice/TTS call, no `/data/joi-voice-lab/**` access, no `src/**`/`tests/**`/`public/**` change. The registry file `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` was viewed read-only at preflight only.

---

## 4. 基线 / Baseline

起始基线 `585883e`（`docs(voice): record batch 02 owner audio verdict`,即 Docs/165 与 Batch 02 Owner 音频裁决 16 pass / 1 reroll）。工作树除 `Docs/Manus_Reports/` 下已知 Walla WEM 报告外干净;该文件全程未读、未加、未删、未改、未清理、未 stash。

Starting baseline `585883e` (`docs(voice): record batch 02 owner audio verdict`, i.e., Docs/165 and the Batch 02 Owner audio verdict 16 pass / 1 reroll). The working tree is clean except for the known Walla WEM report under `Docs/Manus_Reports/`; that file was not read, added, deleted, modified, cleaned, or stashed throughout.

---

## 5. 问题陈述 / Problem statement

Docs/165 记录的「Owner 音频 pass」是亲耳试听**事实**,不是 registry 状态。16 条 pass 资产当前尚未进入任何 registry(Batch 01 registry 仅含 23 条),也无 `audition_pass` 标签。若让 pass 静默写入 registry 或顺带置任何 runtime 标志,会越过 DEC-105/111/117 的播放与覆盖治理、且无可审计的提升规则。须先以 DEC 裁定「这 16 条能否、按什么证据、提升到哪一级」,再由独立 implement WP 实际写入。同时 `MRX-PRE-004` 为 reroll,绝不可在本路径获得 `audition_pass`。

The "Owner audio pass" recorded in Docs/165 is a by-ear listening **fact**, not a registry state. The 16 pass assets are not yet present in any registry (the Batch 01 registry holds only 23 entries) and carry no `audition_pass` label. Letting a pass silently write to the registry or incidentally set any runtime flag would bypass the DEC-105/111/117 playback/coverage governance with no auditable rule. A DEC must first adjudicate "whether, on what evidence, to which tier these 16 may be promoted", before a separate implement WP performs the write. Meanwhile `MRX-PRE-004` is reroll and must never receive `audition_pass` via this path.

---

## 6. 来源证据 / Source evidence

- `Docs/165`（Owner 音频裁决记录）：count 17 — pass 16 / reroll 1 / reject 0 / blocked 0 / pending 0;逐条表含 asset_id/candidate_id/text/category/intensity/length_tier/verdict/tags/note。
- `Docs/163`（音频生成记录）：17/17 canonical CosyVoice3 生成,24000 Hz mono RIFF/WAVE,逐条 sha256/bytes/duration(完整记于非 Git `/tmp/joi_b02_evidence.json`)。
- `Docs/162`（DEC-123）：生成计划与 `audition_pass` 政策(无自动 `audition_pass`,Owner 通过前不提升 registry)。
- `Docs/156`（DEC-122）+ `Docs/157`（Batch 01 提升实现）：`pass → audition_pass` 三级阶梯与 registry 字段范式。

- `Docs/165` (Owner audio verdict record): count 17 — pass 16 / reroll 1 / reject 0 / blocked 0 / pending 0; the per-asset table holds asset_id/candidate_id/text/category/intensity/length_tier/verdict/tags/note.
- `Docs/163` (audio generation record): 17/17 generated by canonical CosyVoice3, 24000 Hz mono RIFF/WAVE, per-asset sha256/bytes/duration (full evidence in the non-Git `/tmp/joi_b02_evidence.json`).
- `Docs/162` (DEC-123): the generation plan and `audition_pass` policy (no auto `audition_pass`, no registry promotion before an Owner pass).
- `Docs/156` (DEC-122) + `Docs/157` (Batch 01 promotion implementation): the `pass → audition_pass` three-tier ladder and the registry field pattern.

---

## 7. 资产裁决汇总 / Asset verdict summary

| 指标 / Metric | 值 / Value |
| --- | --- |
| count | 17 |
| pass（可提升候选 / promotion-eligible candidates） | 16 |
| reroll（排除 / excluded） | 1（`MRX-PRE-004`） |
| reject | 0 |
| blocked | 0 |
| pending | 0 |

16 条 pass 可作为未来 `audition_pass` 提升候选;`MRX-PRE-004 / 我没走开`(presence,tag `needs_warmer`)为 reroll,被排除。

The 16 pass assets are eligible as future `audition_pass` promotion candidates; `MRX-PRE-004 / 我没走开` (presence, tag `needs_warmer`) is reroll and is excluded.

---

## 8. 决策选项 / Decision options

- **Option A — 不提升任何 Batch 02 pass 资产 / Do not promote any Batch 02 pass asset**：最稳妥但阻塞覆盖进度;仅当证据不足时采用。Docs/165 + Docs/163 证据充分,故不采用。
  Safest but blocks coverage progress; use only if evidence is insufficient. Docs/165 + Docs/163 evidence is sufficient, so not adopted.
- **Option B（采纳 / adopted）— 套用 DEC-122 语义,允许未来对 16 条 pass 资产 `audition_pass` 提升 / Apply DEC-122 semantics and allow future `audition_pass` promotion for the 16 pass assets**：证据充分时首选;排除 `MRX-PRE-004`;不改任何 runtime 标志;本 WP 不写 registry。
  Preferred when evidence is sufficient; exclude `MRX-PRE-004`; no runtime flag changes; no registry mutation in this WP.
- **Option C — 直接提升全部 17 条(含 reroll 件)/ Directly promote all 17 assets including the reroll item**：必须拒绝(会把 `MRX-PRE-004` reroll 件误升)。
  Must be rejected (would wrongly promote the `MRX-PRE-004` reroll item).
- **Option D — 提升并标 runtime-ready / Promote and mark runtime-ready**：必须拒绝(越过 DEC-105/111/117,Owner 音频通过不等于运行时就绪)。
  Must be rejected (bypasses DEC-105/111/117; Owner audio pass is not runtime readiness).
- **Option E — 提升 pass 资产并立即声明 DEC-111 gate 满足 / Promote pass assets and immediately claim DEC-111 gate satisfied**：必须拒绝(覆盖门需 promotion 后独立重算,且 39 < ~40)。
  Must be rejected (the coverage gate needs a separate recalculation after promotion, and 39 < ~40).

---

## 9. 所选选项 / Selected option

采纳 **Option B**。已检阅 Docs/155/156/157/165 与 Batch 01 registry 范式:Docs/165 能精确识别 16 pass + 1 reroll,Docs/163 提供逐条 sha256/bytes 生成证据,DEC-122 已确立 `pass → audition_pass` 的可审计提升语义。证据充分,故允许未来 implement WP 对这 16 条做 `audition_pass` 提升,排除 `MRX-PRE-004`。本 WP 不改写 registry。

Adopt **Option B**. Having inspected Docs/155/156/157/165 and the Batch 01 registry pattern: Docs/165 identifies exactly 16 pass + 1 reroll, Docs/163 provides per-asset sha256/bytes generation evidence, and DEC-122 already established the auditable `pass → audition_pass` promotion semantics. Evidence is sufficient, so a future implement WP may apply the `audition_pass` promotion to these 16 assets, excluding `MRX-PRE-004`. This WP rewrites no registry.

---

## 10. 决策理由 / Decision rationale

(1) DEC-122 已为 Batch 01 确立同一证据级别的 `pass → audition_pass` 提升,Batch 02 的 Owner 音频 pass 与之同性质,语义可一致套用。(2) `audition_pass` 仅为治理证据标签,不解锁 runtime、不等于 accepted,故提升 16 条不触发任何播放/产品风险。(3) reroll 件 `MRX-PRE-004` 音频呈现未达标,排除即可保持「pass 才提升」的纪律。(4) DEC 与 implement 分离可保留 baseline、可审计、可回滚;本 WP 仅裁定,写入留 implement WP。

(1) DEC-122 already established the same-evidence-level `pass → audition_pass` promotion for Batch 01; the Batch 02 Owner audio pass is of the same nature, so the semantics apply consistently. (2) `audition_pass` is a governance evidence label only — it unlocks no runtime and does not equal accepted — so promoting the 16 triggers no playback/product risk. (3) the reroll item `MRX-PRE-004` did not meet the audio bar, and excluding it preserves the "promote only on pass" discipline. (4) separating DEC from implement preserves baseline, auditability, and reversibility; this WP adjudicates only, and the write is left to the implement WP.

---

## 11. 可提升资产 / Eligible assets

16 条(未来 `audition_pass` 提升候选,本 WP 不写入):

The 16 assets (future `audition_pass` promotion candidates; this WP writes none):

`MRX-THK-003`, `MRX-THK-004`, `MRX-THK-005`, `MRX-TRN-003`, `MRX-TRN-004`, `MRX-TRN-005`, `MRX-BND-003`, `MRX-BND-004`, `MRX-BND-005`, `MRX-RPR-003`, `MRX-RPR-004`, `MRX-RPR-005`, `MRX-EMO-004`, `MRX-CON-004`, `MRX-REA-004`, `MRX-ACK-004`。

---

## 12. 排除资产 / Excluded asset

`MRX-PRE-004 / 我没走开`(presence,verdict `reroll`,tag `needs_warmer`)被排除,不得在本路径获得 `audition_pass`。This does not promote `MRX-PRE-004`.

`MRX-PRE-004 / 我没走开` (presence, verdict `reroll`, tag `needs_warmer`) is excluded and must not receive `audition_pass` via this path. This does not promote `MRX-PRE-004`.

---

## 13. 未来 registry 提升范围 / Future registry promotion scope

若 Option B 落地,未来 implement WP **可以**:

If Option B lands, a future implement WP **may**:

- 仅对这 16 条 pass 资产写入/更新 registry 元数据(因 Batch 02 资产尚未进入任何 registry,implement WP 须先按 registry 风格为这 16 条建立条目——可扩展 Batch 01 registry 或新建 `micro_response_asset_registry.batch02.v1.json`,具体文件/字段由 implement WP 依 registry 风格决定,如 DEC-122 先例);
- 增加治理标签 `audition_pass`(及等价 `audition_status: AUDITION_PASS`);
- 增加引用 Docs/165 的 Owner 音频裁决证据对象(verdict=pass、scope=batch02_audio_audition_only、verdict_doc=Docs/165);
- 增加引用本 DEC(DEC-124)的 decision 来源;
- 保留既有 sha256 / bytes / 资产证据(来自 Docs/163);
- 保持所有 runtime 标志不变。

- write/update registry metadata for these 16 pass assets only (because the Batch 02 assets are not yet in any registry, the implement WP must first create entries for these 16 per registry style — either extend the Batch 01 registry or create `micro_response_asset_registry.batch02.v1.json`; the exact file/fields are decided by the implement WP per registry style, as in the DEC-122 precedent);
- add the governance label `audition_pass` (and the equivalent `audition_status: AUDITION_PASS`);
- add an Owner audio verdict evidence object referencing Docs/165 (verdict=pass, scope=batch02_audio_audition_only, verdict_doc=Docs/165);
- add the decision source referencing this DEC (DEC-124);
- preserve existing sha256 / bytes / asset evidence (from Docs/163);
- leave all runtime flags unchanged.

提升证据(implement 必须满足)= 每条可审计,至少绑定 asset_id + candidate_id + text + Docs/165 verdict + Docs/163 生成证据(sha256/bytes);仅文件名匹配不足以提升。

Promotion evidence (the implement WP must satisfy) = every promotion auditable, binding at least asset_id + candidate_id + text + the Docs/165 verdict + the Docs/163 generation evidence (sha256/bytes); a filename-only match is insufficient.

---

## 14. 禁止的 registry / runtime 变更 / Forbidden registry & runtime changes

未来 implement WP **不得**:

A future implement WP **must not**:

- 提升 `MRX-PRE-004` / promote `MRX-PRE-004`;
- 置 `runtime_ready=true` / set `runtime_ready=true`;
- 置 `runtime_enabled=true` / set `runtime_enabled=true`;
- 置 `client_visible=true` / set `client_visible=true`;
- 改 `runtime_status` 为 enabled/ready/playable / change `runtime_status` to enabled/ready/playable;
- 标产品就绪 / mark product readiness;
- 启用播放 / enable playback;
- 改动这 16 条 pass 列表以外的任何资产 / mutate any asset outside the 16 pass list。

所有资产在提升后仍须 `runtime_ready=no`、`runtime_enabled=false`、`client_visible=false`、`runtime_status=not_authorized`。

After promotion all assets must still be `runtime_ready=no`, `runtime_enabled=false`, `client_visible=false`, `runtime_status=not_authorized`.

---

## 15. Reroll 政策 / Reroll policy

- `MRX-PRE-004 / 我没走开` 保持 `reroll_required`,tag `needs_warmer`。
- 应进入独立的 reroll 计划 / 生成 WP(更温暖语气)。
- 不得获得 `audition_pass`。
- 在重做、重新审听、并提升之前,不计入覆盖门。

- `MRX-PRE-004 / 我没走开` remains `reroll_required`, tag `needs_warmer`.
- It should go to a separate reroll plan / generation WP (warmer tone).
- It must not receive `audition_pass`.
- It must not count toward the coverage gate until rerolled, re-auditioned, and promoted.

---

## 16. 覆盖门状态 / Coverage gate status

- Batch 01 当前 `audition_pass` 计数：23。
- Batch 02 可能未来提升计数：16。
- 提升后可能计数：23 + 16 = **39**。
- DEC-111 更强门约 40 仍**不自动满足**(39 < ~40)。
- 类别 / 相似族 / 冷却族须在提升后**重算**;本 DEC 不做该计算。
- 运行时播放仍 BLOCKED。

- Batch 01 current `audition_pass` count: 23.
- Batch 02 possible future promotion count: 16.
- Possible future count after promotion: 23 + 16 = **39**.
- The DEC-111 stronger gate around 40 is still **not automatically satisfied** (39 < ~40).
- Category / similarity-family / cooldown-family must be **recalculated** after promotion; this DEC does not perform that calculation.
- Runtime playback remains BLOCKED.

This does not satisfy DEC-111. / 这不满足 DEC-111。

---

## 17. 运行时播放状态 / Runtime playback status

运行时播放仍 BLOCKED。本 DEC 不启用运行时播放、不提升任何 runtime 标志、不触碰 `DuplexOrchestrator` / `turnController` / WebSocket schema / 端点;受 DEC-105/111/117 + 独立 runtime-playback DEC 管辖。This does not enable runtime playback.

Runtime playback remains BLOCKED. This DEC does not enable runtime playback, promotes no runtime flag, and touches no `DuplexOrchestrator` / `turnController` / WebSocket schema / endpoint; it is governed by DEC-105/111/117 + a separate runtime-playback DEC. This does not enable runtime playback.

---

## 18. 产品就绪状态 / Product readiness status

未声明产品就绪。`audition_pass` 仅治理证据,不等于 accepted、不等于 runtime 可用、不等于产品接受。This does not claim product readiness. Owner audio pass is not runtime readiness.

Product readiness is not claimed. `audition_pass` is governance evidence only, not equal to accepted, not runtime availability, not product acceptance. This does not claim product readiness. Owner audio pass is not runtime readiness.

---

## 19. 验收标准 / Acceptance Criteria

- DEC-124 + `Docs/166` 落地于 baseline `585883e`;Option B 采纳、C/D/E 拒绝、A 未触发,理由基于 Docs/165 + Docs/163 证据。
- 16 条可提升资产与 1 条排除资产(`MRX-PRE-004`)写明;DEC-122 语义被显式套用;`audition_pass` 明确为治理证据。
- 未来 implement 的可做 / 禁止字段清单写清;runtime 标志保持阻塞;reroll 政策与覆盖门(39 < ~40)状态写清。
- registry JSON 未改;`docs:check-bilingual`(Doc 166 干净)、manifest parse、`git diff --check`、`after:verify` 全绿;audio/binary guard clean。

- DEC-124 + `Docs/166` land on baseline `585883e`; Option B adopted, C/D/E rejected, A not triggered, with rationale based on Docs/165 + Docs/163 evidence.
- The 16 eligible assets and the 1 excluded asset (`MRX-PRE-004`) are stated; DEC-122 semantics are explicitly applied; `audition_pass` is clearly governance evidence.
- The future implement WP's allowed / forbidden field lists are clear; runtime flags stay blocked; the reroll policy and the coverage gate status (39 < ~40) are clear.
- The registry JSON is unchanged; `docs:check-bilingual` (Doc 166 clean), manifest parse, `git diff --check`, and `after:verify` are all green; the audio/binary guard is clean.

---

## 20. 红线 / Redlines

docs-only;不改 registry JSON(只读);不改 `src/**`/`tests/**`/`public/**`/端点·路由·WebSocket schema/`ClientMessage`/`ServerMessage`/provider 接口/`DuplexOrchestrator`/`turnController`/`package*.json`/`tsconfig*`/scripts/frozen exception ledger;不生成/不 reroll 音频;不调 OPC/CosyVoice/TTS;不访问 `/data/joi-voice-lab/**`;不改任何 runtime 标志;不启用运行时播放;不声明产品就绪;不声明 DEC-111 满足;不提交音频/模型/二进制;不触 Walla WEM;不改 Google Drive 镜像;不改 DEC-105/111/116/117/119/120/122/123 边界。

docs-only; changes no registry JSON (read-only); changes no `src/**`/`tests/**`/`public/**`/endpoint·route·WebSocket schema/`ClientMessage`/`ServerMessage`/provider interface/`DuplexOrchestrator`/`turnController`/`package*.json`/`tsconfig*`/scripts/frozen exception ledger; generates/rerolls no audio; calls no OPC/CosyVoice/TTS; accesses no `/data/joi-voice-lab/**`; changes no runtime flag; enables no runtime playback; claims no product readiness; claims no DEC-111 satisfaction; commits no audio/model/binary; does not touch Walla WEM; does not edit the Google Drive mirror; changes no DEC-105/111/116/117/119/120/122/123 boundary.

---

## 21. 推荐下一步 WP / Next recommended WP

`WP-VOICE-MICRO-RESPONSE-BATCH02-PASS-ASSET-REGISTRY-PROMOTION-IMPLEMENT`：依本 DEC,为 16 条 pass 资产写入 `audition_pass` 治理证据(仍无 runtime playback)。其后:`WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-PLAN-DEC`(reroll `MRX-PRE-004`),再 `WP-VOICE-MICRO-RESPONSE-COVERAGE-GATE-STATUS-RECALCULATION`(提升与 reroll 路径明确后重算)。运行时播放不是下一步。

`WP-VOICE-MICRO-RESPONSE-BATCH02-PASS-ASSET-REGISTRY-PROMOTION-IMPLEMENT`: per this DEC, write the `audition_pass` governance evidence for the 16 pass assets (still no runtime playback). Then: `WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-PLAN-DEC` (reroll `MRX-PRE-004`), then `WP-VOICE-MICRO-RESPONSE-COVERAGE-GATE-STATUS-RECALCULATION` (recalculate once the promotion and reroll paths are known). Runtime playback is not the next WP.

---

## 22. 参考 / References

- `Docs/165_JOI_Voice_Micro_Response_Batch02_Owner_Audio_Verdict_Record_zh.md`（Owner 音频裁决 / Owner audio verdict）
- `Docs/163_JOI_Voice_Micro_Response_Batch02_Audio_Generation_Record_zh.md`（生成证据 / generation evidence）
- `Docs/162_JOI_Voice_Micro_Response_Batch02_Audio_Generation_Plan_DEC_zh.md`（DEC-123）
- `Docs/156_JOI_Voice_Micro_Response_Batch01_Accepted_Asset_Registry_Promotion_DEC_zh.md`（DEC-122,`pass → audition_pass` 语义 / semantics）
- `Docs/157_JOI_Voice_Micro_Response_Batch01_Audition_Pass_Registry_Promotion_Implementation_zh.md`（Batch 01 提升实现范式 / promotion implementation pattern）
- `Docs/158_JOI_Voice_Micro_Response_Batch01_Coverage_Gate_Status_Calculation_zh.md`（DEC-111 覆盖门核算 / coverage gate calculation）
- `DECISION_LOG.md`（DEC-124 条目 / DEC-124 entry）
