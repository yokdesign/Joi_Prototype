# Doc 175 — JOI 语音 Micro-Response 覆盖门状态重算（Batch 01 + Batch 02 + reroll）

# Doc 175 — JOI Voice Micro-Response Coverage Gate Status Recalculation (Batch 01 + Batch 02 + reroll)

> 文档类型：覆盖门状态重算（docs / metadata analysis only；不改 registry runtime；不实现代码）。
> Document type: coverage gate status recalculation (docs / metadata analysis only; no registry runtime change; no code implementation).

---

## 1. 标题 / Title

`WP-VOICE-MICRO-RESPONSE-COVERAGE-GATE-STATUS-RECALCULATION`。在 Batch 02 reroll 件 `RR-PRE-004-B_a1` 成功提升后,基于两个 registry 中合计 40 条 `audition_pass`,重算 DEC-111 的 count / category / intensity / similarity-family / cooldown-family 覆盖状态并诚实判定门是否满足。

`WP-VOICE-MICRO-RESPONSE-COVERAGE-GATE-STATUS-RECALCULATION`. After the successful promotion of the Batch 02 reroll asset `RR-PRE-004-B_a1`, recomputes the DEC-111 count / category / intensity / similarity-family / cooldown-family coverage status over the combined 40 `audition_pass` entries across the two registries, and honestly decides whether the gate is met.

本 WP 仅重算覆盖。
This WP recalculates coverage only.

---

## 2. 状态 / Status

COMPLETED（覆盖门状态重算）。最终判定:**`SATISFIED_FOR_ASSET_COVERAGE_ONLY`** —— 资产覆盖门(数量 + 类别均衡)在治理意义上满足;运行时播放仍 BLOCKED。

COMPLETED (coverage gate status recalculation). Final verdict: **`SATISFIED_FOR_ASSET_COVERAGE_ONLY`** — the asset coverage gate (count + category balance) is satisfied for governance purposes; runtime playback remains BLOCKED.

本 WP 不启用运行时播放。
This WP does not enable runtime playback.

本 WP 不改 runtime_ready/runtime_enabled/client_visible。
This WP does not change runtime_ready/runtime_enabled/client_visible.

本 WP 不改 registry 元数据。
This WP does not mutate registry metadata.

本 WP 不提交音频/模型/二进制文件。
This WP does not commit audio/model/binary files.

若判定满足,该满足仅为资产覆盖层面,仍需独立的运行时播放 DEC。
Coverage satisfaction, if found, is asset-coverage-only and still requires a separate runtime playback DEC.

---

## 3. 执行上下文 / Execution context

执行侧:Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI;仓库 `/home/agent/Joi_Prototype`。docs / metadata analysis only;registry 文件只读,未改写;未发起 OPC / TTS 调用;未访问 `/data/joi-voice-lab/**`;未生成音频。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI; repo `/home/agent/Joi_Prototype`. Docs / metadata analysis only; the registry files are read-only and unchanged; made no OPC / TTS call; accessed no `/data/joi-voice-lab/**`; generated no audio.

---

## 4. 基线 / Baseline

`e656b75 docs(voice): promote batch 02 reroll audition_pass registry metadata`（= `origin/main`,DEC-126 实现 / Doc 174 之后）。

`e656b75 docs(voice): promote batch 02 reroll audition_pass registry metadata` (= `origin/main`, after the DEC-126 implementation / Doc 174).

---

## 5. 范围 / Scope

仅新增本重算文档 `Docs/175` + 注册 `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`。未改 registry JSON、`src/**`、`tests/**`、`public/**`、endpoint/route/WebSocket/provider/runtime;未启用运行时播放;未改 staged artifacts。

Adds only this recalculation document `Docs/175` + registration in `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`. Changes no registry JSON, `src/**`, `tests/**`, `public/**`, endpoint/route/WebSocket/provider/runtime; enables no runtime playback; changes no staged artifacts.

---

## 6. 输入 / Inputs

- DEC-111 判定标准(Docs/129 §13/§14/§15/§16/§18,经 Doc 158 §6 归纳)。
- Batch 01 registry `audition_pass` 23 条(Doc 157,DEC-122,registry v1.1.0)。
- Batch 02 registry `audition_pass` 16 条(Doc 167,DEC-124)+ reroll 1 条 `RR-PRE-004-B_a1`(Doc 174,DEC-126),共 17 条。
- 前次核算 Doc 158(Batch 01 单独,23 条,判定 NOT satisfied / BLOCKED)。

- DEC-111 criteria (Docs/129 §13/§14/§15/§16/§18, summarized in Doc 158 §6).
- Batch 01 registry: 23 `audition_pass` (Doc 157, DEC-122, registry v1.1.0).
- Batch 02 registry: 16 `audition_pass` (Doc 167, DEC-124) + 1 reroll `RR-PRE-004-B_a1` (Doc 174, DEC-126) = 17.
- Prior calculation Doc 158 (Batch 01 only, 23, verdict NOT satisfied / BLOCKED).

---

## 7. 检查的 registry 文件 / Registry files inspected

- `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json`（version 1.1.0;23 条 `audition_pass`;只读)。
- `Docs/Voice_Assets/micro_response_asset_registry.batch02.v1.json`（version 1.1.0;17 条 `audition_pass`;只读)。
- `Docs/Voice_Assets/micro_response_asset_registry.v0.json`(早期 v0;**不计入**本覆盖核算,仅记录跨 registry 文本重叠留待 runtime-selection WP)。

- `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` (version 1.1.0; 23 `audition_pass`; read-only).
- `Docs/Voice_Assets/micro_response_asset_registry.batch02.v1.json` (version 1.1.0; 17 `audition_pass`; read-only).
- `Docs/Voice_Assets/micro_response_asset_registry.v0.json` (the earlier v0; **not counted** in this coverage calculation; cross-registry text overlap is left to a future runtime-selection WP).

---

## 8. 计数规则 / Counting rules

仅纳入 `audition_status=AUDITION_PASS` 且 `governance_labels` 含 `audition_pass` 的 entries。显式排除:被拒 reroll attempt(`RR-PRE-004-B_a2`/`a3`)、`excluded_assets`(原 `MRX-PRE-004 / 我没走开`)、`rejected_reroll_attempts`、纯文本候选、v0 资产。`runtime_ready=no` 不影响覆盖计数,因为 `audition_pass` 是治理证据而非 runtime 授权。

Includes only entries with `audition_status=AUDITION_PASS` and `governance_labels` containing `audition_pass`. Explicitly excludes: rejected reroll attempts (`RR-PRE-004-B_a2`/`a3`), `excluded_assets` (original `MRX-PRE-004 / 我没走开`), `rejected_reroll_attempts`, text-only candidates, and v0 assets. `runtime_ready=no` does not affect coverage counting, because `audition_pass` is governance evidence, not runtime authorization.

---

## 9. `audition_pass` 总数 / Total audition_pass count

| 计数项 / Count item | 值 / Value |
| --- | --- |
| Batch 01 `audition_pass` | 23 |
| Batch 02 `audition_pass`（reroll 前 / before reroll）| 16 |
| Batch 02 reroll `audition_pass` | 1（`RR-PRE-004-B_a1`）|
| 合计 `audition_pass` / Total | **40** |
| 排除后有效计数 / Valid count after exclusion | **40** |
| 重复 asset_id / Duplicate asset IDs | 0（none）|
| 重复 text / Duplicate texts | 0（none）|

脚本核验:`audition_status=AUDITION_PASS` 且含 `audition_pass` 标签者 40 条;无重复 asset_id;无重复 text_label;40 条 runtime 标志全部为阻塞值(`runtime_status=not_authorized`/`runtime_ready=no`/`runtime_enabled=false`/`client_visible=false`)。

Script-verified: 40 entries with `audition_status=AUDITION_PASS` and the `audition_pass` label; no duplicate asset_id; no duplicate text_label; all 40 entries have runtime flags at blocking values (`runtime_status=not_authorized`/`runtime_ready=no`/`runtime_enabled=false`/`client_visible=false`).

---

## 10. 资产清单表 / Asset inventory table

强度列:Batch 01 取 `intimacy_level`,Batch 02 取 `intensity`(两 registry 字段名不同;均为 registry 显式字段)。

Intensity column: Batch 01 uses `intimacy_level`, Batch 02 uses `intensity` (the two registries use different field names; both are explicit registry fields).

| asset_id | candidate_id | text | category | intensity/intimacy | length_tier | batch | audition_status | runtime_status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MRX-PRE-001 | MRX-PRE-001 | 我在。 | presence | medium_low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-PRE-002 | MRX-PRE-002 | 在呢 | presence | medium_low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-PRE-003 | MRX-PRE-003 | 嗯，我在 | presence | medium_low | — | batch01 | AUDITION_PASS | not_authorized |
| RR-PRE-004-B_a1 | RR-PRE-004-B | 我没走，就在这儿 | presence | medium-low | short-medium | batch02 (reroll) | AUDITION_PASS | not_authorized |
| MRX-CON-001 | MRX-CON-001 | 慢慢说 | continue | low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-CON-002 | MRX-CON-002 | 我听着 | continue | low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-CON-003 | MRX-CON-003 | 你说 | continue | low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-CON-004 | MRX-CON-004 | 然后呢 | continue | low | micro | batch02 | AUDITION_PASS | not_authorized |
| MRX-REA-001 | MRX-REA-001 | 没关系 | reassurance | low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-REA-002 | MRX-REA-002 | 不用急 | reassurance | low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-REA-003 | MRX-REA-003 | 不急 | reassurance | low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-REA-004 | MRX-REA-004 | 这不是你的错 | reassurance | medium | medium | batch02 | AUDITION_PASS | not_authorized |
| MRX-ACK-001 | MRX-ACK-001 | 嗯 | acknowledgement | low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-ACK-002 | MRX-ACK-002 | 嗯嗯 | acknowledgement | low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-ACK-003 | MRX-ACK-003 | 好 | acknowledgement | low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-ACK-004 | MRX-ACK-004 | 好的 | acknowledgement | low | micro | batch02 | AUDITION_PASS | not_authorized |
| MRX-EMO-001 | MRX-EMO-001 | 听起来有点难受 | emotional_holding | medium_low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-EMO-002 | MRX-EMO-002 | 这不容易 | emotional_holding | medium_low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-EMO-003 | MRX-EMO-003 | 辛苦了 | emotional_holding | medium_low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-EMO-004 | MRX-EMO-004 | 我能想象 | emotional_holding | medium | short | batch02 | AUDITION_PASS | not_authorized |
| MRX-THK-001 | MRX-THK-001 | 我想想 | thinking | low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-THK-002 | MRX-THK-002 | 让我理解一下 | thinking | low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-THK-003 | MRX-THK-003 | 我在想怎么回应你 | thinking | low | medium | batch02 | AUDITION_PASS | not_authorized |
| MRX-THK-004 | MRX-THK-004 | 我捋一下 | thinking | low | short | batch02 | AUDITION_PASS | not_authorized |
| MRX-THK-005 | MRX-THK-005 | 我很认真在想你说的 | thinking | warm-high | medium | batch02 | AUDITION_PASS | not_authorized |
| MRX-TRN-001 | MRX-TRN-001 | 我们慢慢来 | soft_transition | medium_low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-TRN-002 | MRX-TRN-002 | 先这样也可以 | soft_transition | low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-TRN-003 | MRX-TRN-003 | 我们换个角度看看 | soft_transition | medium | medium | batch02 | AUDITION_PASS | not_authorized |
| MRX-TRN-004 | MRX-TRN-004 | 要不先记下来 | soft_transition | low | short | batch02 | AUDITION_PASS | not_authorized |
| MRX-TRN-005 | MRX-TRN-005 | 这段我陪你一起理 | soft_transition | warm-high | medium | batch02 | AUDITION_PASS | not_authorized |
| MRX-BND-001 | MRX-BND-001 | 我们先停一下 | gentle_boundary | medium_low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-BND-002 | MRX-BND-002 | 先缓一缓 | gentle_boundary | low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-BND-003 | MRX-BND-003 | 今天先到这里好吗 | gentle_boundary | medium | medium | batch02 | AUDITION_PASS | not_authorized |
| MRX-BND-004 | MRX-BND-004 | 这部分改天再说 | gentle_boundary | low | medium | batch02 | AUDITION_PASS | not_authorized |
| MRX-BND-005 | MRX-BND-005 | 我想替你留点力气 | gentle_boundary | warm-high | medium | batch02 | AUDITION_PASS | not_authorized |
| MRX-RPR-001 | MRX-RPR-001 | 刚刚我可能没接住 | repair | medium_low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-RPR-002 | MRX-RPR-002 | 我再听你说一遍 | repair | medium_low | — | batch01 | AUDITION_PASS | not_authorized |
| MRX-RPR-003 | MRX-RPR-003 | 我刚刚理解偏了 | repair | medium | medium | batch02 | AUDITION_PASS | not_authorized |
| MRX-RPR-004 | MRX-RPR-004 | 我们重新来过 | repair | medium | short | batch02 | AUDITION_PASS | not_authorized |
| MRX-RPR-005 | MRX-RPR-005 | 我很在意有没有真的懂你 | repair | warm-high | medium | batch02 | AUDITION_PASS | not_authorized |

（`—` 表示该 Batch 01 entry 未记录 `length_tier` 字段;长度层级在 §13 信息性分析中按文本估计。）

(`—` means that Batch 01 entry does not record a `length_tier` field; length tiers are estimated from text in the §13 informational analysis.)

---

## 11. 类别分布 / Category distribution

DEC-111 首个门要求每类 ≥3;运行时就绪门要求每类 4–6。

DEC-111 first gate requires ≥3 per category; the runtime-readiness gate requires 4–6 per category.

| category | count | 代表资产 / representative assets | 状态 / status |
| --- | --- | --- | --- |
| thinking | 5 | MRX-THK-001..005 | sufficient（4–6 band）|
| soft_transition | 5 | MRX-TRN-001..005 | sufficient（4–6 band）|
| gentle_boundary | 5 | MRX-BND-001..005 | sufficient（4–6 band）|
| repair | 5 | MRX-RPR-001..005 | sufficient（4–6 band）|
| presence | 4 | MRX-PRE-001/002/003 + RR-PRE-004-B_a1 | sufficient（4–6 band）|
| continue | 4 | MRX-CON-001..004 | sufficient（4–6 band）|
| reassurance | 4 | MRX-REA-001..004 | sufficient（4–6 band;含 1 对 near-duplicate,见 §12）|
| acknowledgement | 4 | MRX-ACK-001..004 | sufficient（4–6 band;含 2 对 near-duplicate,见 §12）|
| emotional_holding | 4 | MRX-EMO-001..004 | sufficient（4–6 band）|
| silence | 0 | —（§18 可 defer）| deferred（治理未成熟 / governance immature）|

类别门结论:9 个核心类别**全部落入 4–6 band**(5×4 + 4×5),首个门 ≥3 全满足、运行时就绪门 4–6/类亦满足。silence 按 §18 可 defer。reassurance/acknowledgement 名义计数 4 但含 near-duplicate,有效相异变体略低于名义(见 §12,属运行时 selector 责任而非资产计数缺口)。

Category gate verdict: all 9 core categories **fall within the 4–6 band** (5×4 + 4×5); the first gate ≥3 is fully met and the runtime-readiness 4–6/cat is also met. The silence category is deferrable per §18. reassurance/acknowledgement nominally count 4 but contain near-duplicates, so effective distinct variants are slightly below nominal (see §12; a runtime-selector responsibility, not an asset-count gap).

---

## 12. 强度分布 / Intensity distribution

合并视图(Batch 01 `intimacy_level` + Batch 02 `intensity`):

Combined view (Batch 01 `intimacy_level` + Batch 02 `intensity`):

| intensity / intimacy | count | 状态 / status |
| --- | --- | --- |
| low | 19（batch01 13 + batch02 6）| sufficient |
| medium_low / medium-low | 11（batch01 10 + batch02 reroll 1）| sufficient |
| medium | 6（全 batch02）| sufficient |
| warm-high | 4（全 batch02:THK-005/TRN-005/BND-005/RPR-005）| weak（仅覆盖 4/9 类）|

强度结论:warm-high 由 Doc 158 时的「整体缺失」改善为**已存在 4 条**,但仅落在 thinking / soft_transition / gentle_boundary / repair 四类,**presence / continue / reassurance / acknowledgement / emotional_holding 仍无 warm-high**。§14 建议每核心类别覆盖 low / medium / warm-high。这是**覆盖质量层面的残余缺口**,但**不是** §18 首个门或 §13/§18 数量+类别覆盖门的硬计数项,故不阻塞资产覆盖门;列为后续(运行时 selector 调参或可选 Batch 03)的精修项。

Intensity verdict: warm-high improved from "entirely missing" at Doc 158 to **4 present**, but only in thinking / soft_transition / gentle_boundary / repair; **presence / continue / reassurance / acknowledgement / emotional_holding still have no warm-high**. §14 recommends each core category cover low / medium / warm-high. This is a **residual coverage-quality gap**, but it is **not** a hard count item of the §18 first gate or the §13/§18 count+category coverage gate, so it does not block the asset coverage gate; it is listed as a later refinement (runtime-selector tuning or an optional Batch 03).

---

## 13. 相似族分析 / Similarity-family analysis

下列族标签为**派生分析标签**(由文本/类别归纳),不是 registry 显式字段。

The following family labels are **derived analysis labels** (inferred from text/category), not explicit registry fields.

| family label（派生 / derived）| 成员资产 / member assets | risk level | 评论 / comment | 建议 runtime cooldown 处理 / recommended cooldown handling |
| --- | --- | --- | --- | --- |
| SIM-PRESENCE-AFFIRM | MRX-PRE-001/002/003 | medium | 「我在」近义在场确认 3 条同族;reroll 新增 `RR-PRE-004-B_a1`(「没走」语义)已**打散**纯 我在 同质 | 同族共享更长 cooldown;优先在族间穿插 `RR-PRE-004-B_a1` |
| SIM-MINIMAL-ACK | MRX-ACK-001（嗯）/ MRX-ACK-002（嗯嗯）/ MRX-ACK-003（好）/ MRX-ACK-004（好的）| high | 含 2 对 near-duplicate:嗯/嗯嗯、好/好的 | 嗯↔嗯嗯、好↔好的 各视为同一冷却单元,不连续轮换 |
| SIM-NO-RUSH（跨类 / cross-category）| MRX-REA-002（不用急）/ MRX-REA-003（不急）/ MRX-CON-001（慢慢说）/ MRX-TRN-001（我们慢慢来）/ MRX-BND-002（先缓一缓）| high | 跨 reassurance/continue/soft_transition/gentle_boundary 的「放慢/不急」大族,5 条 | 作为单一相似族冷却,避免「安抚/继续/转场/边界」同质轮换 |
| SIM-REASSURE-DISTINCT | MRX-REA-001（没关系）/ MRX-REA-004（这不是你的错）| low | 与 no-rush 对相异,扩了 reassurance 的语义面 | 正常 cooldown |
| SIM-CONTINUE-INVITE | MRX-CON-002（我听着）/ MRX-CON-003（你说）/ MRX-CON-004（然后呢）| low | 邀请继续表达,语义相异度较好 | 正常 cooldown |
| SIM-PAUSE-HOLD | MRX-BND-001（我们先停一下）/ MRX-BND-003（今天先到这里好吗）/ MRX-BND-004（这部分改天再说）/ MRX-TRN-002（先这样也可以）| low | 暂停/收束,相异度可接受 | 正常 cooldown |
| SIM-THINK-PROCESS | MRX-THK-001..005 | low | 思考/处理,Batch 02 增 3 条已显著相异化 | 正常 cooldown |
| SIM-REPAIR-MISUNDERSTAND | MRX-RPR-001..005 | low | 修复/误解,5 条相异度好 | 正常 cooldown |

相似族结论:near-duplicate 集中在 SIM-MINIMAL-ACK(嗯/嗯嗯、好/好的)与 SIM-NO-RUSH(不用急/不急 + 跨类放慢族),使有效相异覆盖低于名义计数。这是**运行时 selector 的相似族/冷却族 gate 责任**(与 §16 一致),**不是**资产数量缺口;新增资产已把绝大多数类别相异化。

Similarity-family verdict: near-duplicates concentrate in SIM-MINIMAL-ACK (嗯/嗯嗯, 好/好的) and SIM-NO-RUSH (不用急/不急 + the cross-category slow-down family), so effective distinct coverage is below nominal. This is a **runtime-selector similarity/cooldown gate responsibility** (consistent with §16), **not** an asset-count gap; the newly added assets have diversified most categories.

---

## 14. 冷却族分析 / Cooldown-family analysis

按 §16「同一 text family 更长 cooldown」定义(派生标签,非 registry 字段):

Per §16 ("a longer cooldown for the same text family") (derived labels, not registry fields):

| family label（派生 / derived）| 成员资产 / member assets | conflict risk | 评论 / comment |
| --- | --- | --- | --- |
| CD-PRESENCE-AFFIRM | MRX-PRE-001/002/003 | medium | 「我在」3 条;`RR-PRE-004-B_a1` 独立(「没走」)降低本族冲突 |
| CD-MINIMAL-ACK | MRX-ACK-001/002/003/004 | high | 嗯/嗩嗯、好/好的 两对近重复,须最长 cooldown |
| CD-NO-RUSH（跨类 / cross-category）| MRX-REA-002/003 + MRX-CON-001 + MRX-TRN-001 + MRX-BND-002 | high | 5 条跨 4 类;任一播出则同族其余进入冷却,即时可用相异候选收窄 |
| CD-CONTINUE-INVITE | MRX-CON-002/003/004 | low | 邀请继续,相异可接受 |
| CD-PAUSE-HOLD | MRX-BND-001/003/004 + MRX-TRN-002 | low | 暂停/收束 |
| 独立项 / singletons | MRX-REA-001/004、MRX-EMO-001..004、MRX-THK-001..005、MRX-RPR-001..005、MRX-TRN-003/004/005、MRX-BND-005 | low | 语义较独立 |

冷却族结论:CD-MINIMAL-ACK 与 CD-NO-RUSH 仍是主要冲突源,运行时 selector 必须把相似族/冷却族作为 gate(名义类别计数会高估真实即时可用覆盖)。该 selector / cooldown policy / blocked-asset policy **尚未落地**(DEC-116 仅 inert 调度 helper,未接 runtime),属**运行时前置条件**,不是本资产覆盖门的计数项。

Cooldown-family verdict: CD-MINIMAL-ACK and CD-NO-RUSH remain the main conflict sources; the runtime selector must treat similarity/cooldown families as a gate (nominal category counts overestimate true immediately-available coverage). That selector / cooldown policy / blocked-asset policy is **not yet landed** (DEC-116 has only an inert scheduling helper, not wired into runtime), which is a **runtime prerequisite**, not a count item of this asset coverage gate.

---

## 15. DEC-111 门检查表 / DEC-111 gate checklist

| gate item | status | evidence | notes |
| --- | --- | --- | --- |
| 数量首个门 ≥30 / count first gate ≥30 | SATISFIED | 40 ≥ 30 | Doc 158 时 23<30,本次达标 |
| 数量运行时就绪门 ≥40 / count runtime gate ≥40 | SATISFIED | 40 ≥ 40 | 恰达 40 |
| 类别首个门 每类 ≥3 / category ≥3 each | SATISFIED | 9/9 类 ≥4 | silence defer |
| 类别运行时门 每类 4–6 / category 4–6 each | SATISFIED | 9/9 类 ∈ {4,5} | 无 over-dense（无 >6）|
| 长度层级 micro/short/medium / length tiers | SATISFIED（informational）| 三档均有 | §15 非硬阻塞 |
| 强度 warm-high 覆盖 / warm-high per category | PARTIAL | warm-high 4 条,仅 4/9 类 | §14 质量项,非数量门;不阻塞资产覆盖 |
| 相似族/冷却族去密 / family de-densification | PARTIAL（runtime 责任）| 残留 嗯/嗩嗯、好/好的、no-rush 大族 | 运行时 selector gate,非资产计数缺口 |
| 冷却 policy / blocked-asset policy 落地 / landed | NOT LANDED（runtime 前置）| DEC-116 仅 inert helper | 运行时播放前置,非资产覆盖项 |
| 无重复 ID / 文本 / no duplicate id/text | SATISFIED | 0 重复 | 脚本核验 |
| 运行时标志阻塞 / runtime flags blocked | SATISFIED（by design）| 40/40 not_authorized | 治理红线,本 WP 不改 |

| gate item | status | evidence | notes |
| --- | --- | --- | --- |
| count first gate ≥30 | SATISFIED | 40 ≥ 30 | was 23<30 at Doc 158 |
| count runtime gate ≥40 | SATISFIED | 40 ≥ 40 | exactly 40 |
| category ≥3 each | SATISFIED | 9/9 ≥4 | silence deferred |
| category 4–6 each | SATISFIED | 9/9 ∈ {4,5} | none over-dense (>6) |
| length tiers micro/short/medium | SATISFIED (informational) | all three present | §15 non-blocking |
| warm-high per category | PARTIAL | 4 warm-high, only 4/9 cats | §14 quality item, not a count gate; non-blocking for asset coverage |
| similarity/cooldown family de-densification | PARTIAL (runtime responsibility) | residual 嗯/嗩嗯, 好/好的, no-rush family | runtime-selector gate, not an asset-count gap |
| cooldown / blocked-asset policy landed | NOT LANDED (runtime prerequisite) | DEC-116 inert helper only | runtime-playback prerequisite, not an asset-coverage item |
| no duplicate id/text | SATISFIED | 0 duplicates | script-verified |
| runtime flags blocked | SATISFIED (by design) | 40/40 not_authorized | governance redline; not changed by this WP |

---

## 16. 最终门判定 / Final gate verdict

**`SATISFIED_FOR_ASSET_COVERAGE_ONLY`。**

依据:数量(40 ≥ 30 首个门 ≥ 40 运行时门)与类别均衡(9 核心类别全部 4–6 band,无欠类无 over-dense,无重复 id/text)在治理意义上满足资产覆盖门。残余项(warm-high 仅 4/9 类、near-duplicate/no-rush 相似族、未落地的 cooldown/blocked-asset selector)属**覆盖质量与运行时 selector 责任**,不是资产数量/类别门的硬计数项,故不否决资产覆盖门;但它们(连同治理红线)使运行时播放仍 BLOCKED。

**`SATISFIED_FOR_ASSET_COVERAGE_ONLY`.**

Basis: count (40 ≥ 30 first gate ≥ 40 runtime gate) and category balance (all 9 core categories in the 4–6 band, no weak category, none over-dense, no duplicate id/text) satisfy the asset coverage gate for governance purposes. The residual items (warm-high in only 4/9 categories, near-duplicate/no-rush similarity families, an un-landed cooldown/blocked-asset selector) are **coverage-quality and runtime-selector responsibilities**, not hard count items of the asset count/category gate, so they do not veto the asset coverage gate; but they (together with the governance redlines) keep runtime playback BLOCKED.

明确声明 / Explicit statements:

- This does not enable runtime playback.
- This does not make the assets product-ready.
- This only means the asset coverage gate is satisfied for governance purposes.
- A separate runtime playback DEC is required.

---

## 17. 运行时播放状态 / Runtime playback status

仍 BLOCKED(未启用)。本重算未改任何 runtime 标志(40 条仍 `runtime_status=not_authorized`/`runtime_ready=no`/`runtime_enabled=false`/`client_visible=false`)。运行时播放前仍须:(1) 独立的运行时播放授权 DEC;(2) 落地的 cooldown / similarity-family / blocked-asset selector(当前仅 DEC-116 inert helper);(3) AEC / no-self-trigger 安全包络(DEC-117 已有 inert helper)、mixer/ducking 决策(registry `runtime_contract` 标 not_decided);(4) 客户端可见音频契约启用(DEC-119/120 默认关)。

Still BLOCKED (not enabled). This recalculation changed no runtime flag (the 40 entries remain `runtime_status=not_authorized`/`runtime_ready=no`/`runtime_enabled=false`/`client_visible=false`). Before runtime playback the following remain required: (1) a separate runtime playback authorization DEC; (2) a landed cooldown / similarity-family / blocked-asset selector (currently only the DEC-116 inert helper); (3) the AEC / no-self-trigger safe envelope (DEC-117 inert helper exists) and a mixer/ducking decision (registry `runtime_contract` marks not_decided); (4) the client-visible audio contract enabled (DEC-119/120, default-off).

---

## 18. 产品就绪状态 / Product readiness status

未声明。`audition_pass` 与资产覆盖门满足均为治理证据/治理裁定,非 runtime 可用、非最终产品接受。无资产因本 WP 变为 runtime-playable 或 product-ready。

Not claimed. `audition_pass` and asset-coverage-gate satisfaction are governance evidence/judgements, not runtime availability and not final product acceptance. No asset becomes runtime-playable or product-ready by this WP.

---

## 19. 验证 / Validation

- batch01 / batch02 / v0 registry JSON 解析通过;DOC_MANIFEST JSON 解析通过。
- 计数脚本(只读)核验:总 `audition_pass` = 40(23 + 16 + 1);无重复 asset_id / text;40/40 runtime 阻塞。
- 类别分布 9/9 ∈ {4,5};强度 warm-high = 4。
- `docs:check-bilingual`、`after:verify`:见 §checkpoint。
- `git diff --check` / `git diff --cached --check`、forbidden-surface guard、runtime-flag guard、audio/model/binary guard:见 §checkpoint。
- 未改 registry JSON / `src` / `tests` / `public`;无音频/模型/二进制被 track/stage。

- batch01 / batch02 / v0 registry JSON parse; DOC_MANIFEST JSON parses.
- the counting script (read-only) verifies: total `audition_pass` = 40 (23 + 16 + 1); no duplicate asset_id / text; 40/40 runtime-blocked.
- category distribution 9/9 ∈ {4,5}; warm-high intensity = 4.
- `docs:check-bilingual`, `after:verify`: see the checkpoint.
- `git diff --check` / `git diff --cached --check`, forbidden-surface guard, runtime-flag guard, audio/model/binary guard: see the checkpoint.
- changed no registry JSON / `src` / `tests` / `public`; no audio/model/binary tracked/staged.

---

## 20. Redlines / 红线

docs / metadata analysis only;未改 registry JSON(只读);未改 `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider 接口/`DuplexOrchestrator`/`turnController`/`package*.json`/`tsconfig*`/scripts/frozen exception ledger;未改任何 runtime 标志;未启用运行时播放;未声明产品就绪;未发起 OPC/TTS 调用;未生成音频;未访问 `/data/joi-voice-lab/**`;未提交音频/模型/二进制;未触 Walla WEM;未改 Google Drive mirror;未发 roadshow 信号;未建新 DEC;未改 DEC-105/111/116/117/119/120/122/123/124/125/126 边界。覆盖门满足为资产覆盖层面,仍需独立运行时播放 DEC。

Docs / metadata analysis only; changed no registry JSON (read-only); changed no `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider interface/`DuplexOrchestrator`/`turnController`/`package*.json`/`tsconfig*`/scripts/frozen exception ledger; changed no runtime flag; enabled no runtime playback; claimed no product readiness; made no OPC/TTS call; generated no audio; accessed no `/data/joi-voice-lab/**`; committed no audio/model/binary; did not touch Walla WEM; did not edit the Google Drive mirror; sent no roadshow signal; created no new DEC; changed no DEC-105/111/116/117/119/120/122/123/124/125/126 boundary. Coverage-gate satisfaction is asset-coverage-only and still requires a separate runtime playback DEC.

---

## 21. 下一推荐 WP / Next recommended WP

`WP-VOICE-MICRO-RESPONSE-RUNTIME-PLAYBACK-AUTHORIZATION-DEC`——**仅作治理讨论,不是实现**:在资产覆盖门已满足(治理层面)的前提下,裁定运行时播放的授权条件,须涵盖 cooldown/similarity-family/blocked-asset selector 的落地要求、AEC/no-self-trigger 安全包络、mixer/ducking 决策、客户端可见音频契约启用门、以及 warm-high 强度补齐是否为前置。运行时播放在该 DEC 通过且其前置实现落地前仍 BLOCKED。可选并行精修:`WP-VOICE-MICRO-RESPONSE-BATCH03-GAP-FILL-PLAN-DEC`(为 presence/continue/reassurance/acknowledgement/emotional_holding 补 warm-high + 打散 near-duplicate),但**非**资产覆盖门的阻塞前置。运行时播放不得作为下一步实现。

`WP-VOICE-MICRO-RESPONSE-RUNTIME-PLAYBACK-AUTHORIZATION-DEC` — **a governance discussion only, not an implementation**: given that the asset coverage gate is now satisfied (at the governance level), adjudicate the authorization conditions for runtime playback, covering the landing requirements for the cooldown/similarity-family/blocked-asset selector, the AEC/no-self-trigger safe envelope, the mixer/ducking decision, the client-visible audio contract enablement gate, and whether warm-high intensity completion is a prerequisite. Runtime playback remains BLOCKED until that DEC passes and its prerequisites land. Optional parallel refinement: `WP-VOICE-MICRO-RESPONSE-BATCH03-GAP-FILL-PLAN-DEC` (add warm-high for presence/continue/reassurance/acknowledgement/emotional_holding and break the near-duplicates), but it is **not** a blocking prerequisite of the asset coverage gate. Runtime playback must not be the next implementation step.

---

## 22. 参考 / References

- `Docs/129`（DEC-111 覆盖扩充 DEC 与计划:§13 变体目标 / §14 强度 / §15 长度 / §16 冷却族 / §18 门阈值）。`Docs/130`（DEC-111 覆盖矩阵）。
- `Docs/158`（Batch 01 单独覆盖核算,23 条,NOT satisfied;本 WP 的方法学先例）。
- `Docs/157`（DEC-122 实现,Batch 01 registry v1.1.0,23 条 `audition_pass`)。
- `Docs/167`（DEC-124 实现,Batch 02 registry,16 条 `audition_pass`)。
- `Docs/174`（DEC-126 实现,Batch 02 reroll `RR-PRE-004-B_a1` 提升,registry v1.1.0,17 条)。
- `Docs/172`（reroll Owner 音频裁决)；`Docs/170`（reroll 生成证据)。
- `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` / `...batch02.v1.json`（本 WP 只读）。
- 基线 `e656b75`。

- `Docs/129` (DEC-111 coverage expansion DEC and plan: §13 variant targets / §14 intensity / §15 length / §16 cooldown families / §18 gate thresholds). `Docs/130` (DEC-111 coverage matrix).
- `Docs/158` (the Batch 01-only coverage calculation, 23, NOT satisfied; the methodological precedent for this WP).
- `Docs/157` (DEC-122 implementation, Batch 01 registry v1.1.0, 23 `audition_pass`).
- `Docs/167` (DEC-124 implementation, Batch 02 registry, 16 `audition_pass`).
- `Docs/174` (DEC-126 implementation, Batch 02 reroll `RR-PRE-004-B_a1` promotion, registry v1.1.0, 17).
- `Docs/172` (the reroll Owner audio verdict); `Docs/170` (the reroll generation evidence).
- `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` / `...batch02.v1.json` (read-only this WP).
- Baseline `e656b75`.
