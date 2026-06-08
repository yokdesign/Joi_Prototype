# Doc 158 — JOI 语音 Micro-Response Batch 01 覆盖门状态核算

# Doc 158 — JOI Voice Micro-Response Batch 01 Coverage Gate Status Calculation

> 文档类型：覆盖门状态核算（docs / metadata analysis only；不改 registry runtime；不实现代码）。
> Document type: coverage gate status calculation (docs / metadata analysis only; no registry runtime change; no code implementation).

---

## 1. 标题 / Title

`WP-VOICE-MICRO-RESPONSE-COVERAGE-GATE-STATUS-CALCULATION`。基于 registry v1.1.0 中 23 条 `audition_pass`，核算 DEC-111 的 count / category / similarity-family / cooldown-family 覆盖状态，并诚实判定首个覆盖门是否满足。

`WP-VOICE-MICRO-RESPONSE-COVERAGE-GATE-STATUS-CALCULATION`. Based on the 23 `audition_pass` entries in registry v1.1.0, computes the DEC-111 count / category / similarity-family / cooldown-family coverage status and honestly decides whether the first coverage gate is met.

---

## 2. 状态 / Status

COMPLETED（覆盖门状态核算）。结论：**first gate NOT satisfied / BLOCKED**。

COMPLETED (coverage gate status calculation). Conclusion: **first gate NOT satisfied / BLOCKED**.

这是一次只读的元数据核算。这不改变任何 registry runtime 状态。这不启用运行时播放。这不声明产品就绪。这不提交音频/模型/二进制。

This is a read-only metadata calculation. This changes no registry runtime state. This does not enable runtime playback. This does not claim product readiness. This commits no audio/model/binary.

---

## 3. 执行上下文 / Execution context

执行侧：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI。docs / metadata analysis only；registry 文件只读，未改写。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI. Docs / metadata analysis only; the registry file is read-only and unchanged.

---

## 4. 基线 / Baseline

`234afa6 docs(voice): promote batch 01 audition_pass registry metadata (DEC-122 impl)`（= `origin/main`）。输入 registry：`Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` version `1.1.0`，23 条 `audition_pass`。

`234afa6 docs(voice): promote batch 01 audition_pass registry metadata (DEC-122 impl)` (= `origin/main`). Input registry: `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` version `1.1.0`, 23 `audition_pass` entries.

---

## 5. 范围 / Scope

仅新增本核算文档 + 注册 manifest + CHANGELOG + WORKING_ON。未改 registry JSON、`src/**`、`tests/**`、`public/**`、endpoint/WebSocket/provider/runtime；未启用运行时播放；未改 staged artifacts。

Adds only this calculation document + manifest registration + CHANGELOG + WORKING_ON. Changes no registry JSON, `src/**`, `tests/**`, `public/**`, endpoint/WebSocket/provider/runtime; enables no runtime playback; changes no staged artifacts.

---

## 6. DEC-111 覆盖门判定标准（回顾）/ DEC-111 coverage gate criteria (recap)

判定标准取自 `Docs/129`（DEC-111）§13 / §14 / §15 / §16 / §18。

The criteria are taken from `Docs/129` (DEC-111) §13 / §14 / §15 / §16 / §18.

- 首个门（§18 recommended first gate）：至少 `30` 个 accepted/retained variants；且 presence / continue / reassurance / low-interruption acknowledgement / emotional holding / thinking / soft transition / gentle boundary / repair 这 9 个核心类别**各至少 3 个**可用候选；silence 类别可在治理未成熟时 defer。
- First gate (§18): at least `30` accepted/retained variants; and at least `3` usable candidates **each** for the 9 core categories presence / continue / reassurance / low-interruption acknowledgement / emotional holding / thinking / soft transition / gentle boundary / repair; the silence category may be deferred while governance is immature.
- 运行时就绪门（§18 / §13）：至少 `40` 个 accepted variants；核心类别每类 `4–6` 个 reviewed accepted variants；外加明确 cooldown policy 与 blocked-asset policy。
- Runtime-readiness gate (§18 / §13): at least `40` accepted variants; `4–6` reviewed accepted variants per core category; plus an explicit cooldown policy and blocked-asset policy.
- 强度层级（§14）：每个核心类别至少覆盖 low / medium / warm-high 三档强度。
- Intensity tiers (§14): each core category should cover at least low / medium / warm-high intensity.
- 长度层级（§15）：micro（1–2 音节）/ short（2–5 字）/ medium（短句）。
- Length tiers (§15): micro (1–2 syllables) / short (2–5 chars) / medium (short sentence).
- 冷却 / 族（§16）：近期 turn 内不得重复同一 asset；短窗口内不得连续重复同一 category；同一 text family 应有更长 cooldown。
- Cooldown / families (§16): no repeat of the same asset within recent turns; no continuous repeat of the same category in a short window; a longer cooldown for the same text family.

---

## 7. 输入数据 / Input data

23 条 `audition_pass`（registry v1.1.0），按 registry_id / 类别 / 文本 / 时长(ms) / 强度 / tier：

The 23 `audition_pass` entries (registry v1.1.0), by registry_id / category / text / duration(ms) / intimacy / tier:

| registry_id | category | text | dur_ms | intimacy | tier |
| --- | --- | --- | --- | --- | --- |
| MRX-PRE-001 | presence | 我在。 | 760 | medium_low | tier_b_distinct_provenance |
| MRX-PRE-002 | presence | 在呢 | 2000 | medium_low | tier_a_metadata_candidate |
| MRX-PRE-003 | presence | 嗯，我在 | 2000 | medium_low | tier_a_metadata_candidate |
| MRX-CON-001 | continue | 慢慢说 | 1520 | low | tier_a_metadata_candidate |
| MRX-CON-002 | continue | 我听着 | 1120 | low | tier_a_metadata_candidate |
| MRX-CON-003 | continue | 你说 | 1040 | low | tier_a_metadata_candidate |
| MRX-REA-001 | reassurance | 没关系 | 1760 | low | tier_a_metadata_candidate |
| MRX-REA-002 | reassurance | 不用急 | 2640 | low | tier_b_context_limited_candidate |
| MRX-REA-003 | reassurance | 不急 | 1200 | low | tier_a_metadata_candidate |
| MRX-ACK-001 | acknowledgement | 嗯 | 1320 | low | tier_a_metadata_candidate |
| MRX-ACK-002 | acknowledgement | 嗯嗯 | 1527 | low | tier_a_metadata_candidate |
| MRX-ACK-003 | acknowledgement | 好 | 525 | low | tier_a_metadata_candidate |
| MRX-EMO-001 | emotional_holding | 听起来有点难受 | 2862 | medium_low | tier_b_context_limited_candidate |
| MRX-EMO-002 | emotional_holding | 这不容易 | 2800 | medium_low | tier_b_context_limited_candidate |
| MRX-EMO-003 | emotional_holding | 辛苦了 | 2480 | medium_low | tier_b_context_limited_candidate |
| MRX-THK-001 | thinking | 我想想 | 2120 | low | tier_a_metadata_candidate |
| MRX-THK-002 | thinking | 让我理解一下 | 1560 | low | tier_a_metadata_candidate |
| MRX-TRN-001 | soft_transition | 我们慢慢来 | 2160 | medium_low | tier_b_context_limited_candidate |
| MRX-TRN-002 | soft_transition | 先这样也可以 | 1560 | low | tier_a_metadata_candidate |
| MRX-BND-001 | gentle_boundary | 我们先停一下 | 1216 | medium_low | tier_b_context_limited_candidate |
| MRX-BND-002 | gentle_boundary | 先缓一缓 | 2120 | low | tier_b_context_limited_candidate |
| MRX-RPR-001 | repair | 刚刚我可能没接住 | 2440 | medium_low | tier_b_context_limited_candidate |
| MRX-RPR-002 | repair | 我再听你说一遍 | 2160 | medium_low | tier_b_context_limited_candidate |

---

## 8. 数量门核算 / Count gate calculation

`audition_pass` 总数 = **23**。首个门要求 ≥ `30`，运行时就绪门要求 ≥ `40`。

Total `audition_pass` = **23**. The first gate requires ≥ `30`; the runtime-readiness gate requires ≥ `40`.

数量门结论：**未满足**。距首个门缺 `7`，距运行时就绪门缺 `17`。

Count gate verdict: **NOT met**. Short of the first gate by `7`, short of the runtime-readiness gate by `17`.

---

## 9. 类别分布与类别门 / Category distribution and category gate

| # | 核心类别 / Core category | audition_pass 数 / count | 首个门 ≥3 / first gate ≥3 | 缺口 / gap |
| --- | --- | --- | --- | --- |
| 1 | presence | 3 | 满足 / met | 0 |
| 2 | continue | 3 | 满足 / met | 0 |
| 3 | reassurance | 3 | 满足 / met | 0 |
| 4 | acknowledgement（低打扰）| 3 | 满足 / met | 0 |
| 5 | emotional_holding | 3 | 满足 / met | 0 |
| 6 | thinking | 2 | 未满足 / not met | 1 |
| 7 | soft_transition | 2 | 未满足 / not met | 1 |
| 8 | gentle_boundary | 2 | 未满足 / not met | 1 |
| 9 | repair | 2 | 未满足 / not met | 1 |
| 10 | silence | 0 | 可 defer / deferrable | — |

类别门结论：9 个核心类别中 **5 个满足 ≥3**，**4 个未满足**（thinking / soft_transition / gentle_boundary / repair 各只有 2 条）。silence 按 §18 可 defer。类别均衡**未满足**；仅把这 4 类各补到 3 需 `+4`，但要同时达到数量门 30 需 `+7`。

Category gate verdict: of the 9 core categories, **5 meet ≥3** and **4 do not** (thinking / soft_transition / gentle_boundary / repair have only 2 each). The silence category is deferrable per §18. Category balance is **NOT met**; reaching ≥3 for those 4 alone needs `+4`, while also reaching the count gate of 30 needs `+7`.

---

## 10. 长度层级分布（信息性）/ Length tier distribution (informational)

按 §15 粗分：

Coarse split per §15:

- micro（1–2 音节）：好 / 嗯 / 嗯嗯 / 你说 / 不急（约 5）。
- micro (1–2 syllables): 好 / 嗯 / 嗯嗯 / 你说 / 不急 (~5).
- short（2–5 字）：在呢 / 慢慢说 / 我听着 / 没关系 / 不用急 / 我想想 / 辛苦了 / 这不容易 / 先缓一缓（约 9）。
- short (2–5 chars): 在呢 / 慢慢说 / 我听着 / 没关系 / 不用急 / 我想想 / 辛苦了 / 这不容易 / 先缓一缓 (~9).
- medium（短句）：我在。/ 嗯，我在 / 听起来有点难受 / 让我理解一下 / 我们慢慢来 / 先这样也可以 / 我们先停一下 / 刚刚我可能没接住 / 我再听你说一遍（约 9）。
- medium (short sentence): 我在。/ 嗯，我在 / 听起来有点难受 / 让我理解一下 / 我们慢慢来 / 先这样也可以 / 我们先停一下 / 刚刚我可能没接住 / 我再听你说一遍 (~9).

长度层级在三档均有分布，不是首个门的硬阻塞项，仅作记录。

The three length tiers are all populated; this is not a hard first-gate blocker and is recorded for information only.

---

## 11. 强度层级覆盖（信息性 + 缺口）/ Intensity tier coverage (informational + gap)

23 条的 `intimacy_level` 全部为 `low` 或 `medium_low`，**无 warm-high** 强度变体。§14 要求每个核心类别覆盖 low / medium / warm-high。

All 23 entries have `intimacy_level` `low` or `medium_low`; there is **no warm-high** intensity variant. §14 requires each core category to cover low / medium / warm-high.

强度覆盖结论：warm-high 层级**整体缺失**。这不是首个门 §18 的显式计数项，但属运行时就绪门与覆盖质量的已知缺口，应在后续批次补齐（须保持 Joi 的克制与边界，warm-high ≠ 更甜/更黏）。

Intensity coverage verdict: the warm-high tier is **entirely missing**. This is not an explicit count item of the §18 first gate, but it is a known gap for the runtime-readiness gate and for coverage quality, to be filled in a later batch (while preserving Joi's restraint and boundaries — warm-high ≠ sweeter/clingier).

---

## 12. 相似族分析 / Similarity-family analysis

按文本 / 语义近似把 23 条聚为相似族（同族成员在同一短窗口内轮换会快速暴露重复感）：

Grouping the 23 by text/semantic proximity into similarity families (rotating same-family members within a short window quickly exposes repetition):

- SIM-PRESENCE-AFFIRM：我在。/ 在呢 / 嗯，我在（presence 全部 3 条同族，近义在场确认）。
- SIM-PRESENCE-AFFIRM: 我在。/ 在呢 / 嗯，我在 (all 3 presence entries are one family, near-synonymous presence affirmations).
- SIM-MINIMAL-ACK：嗯 / 嗯嗯（近重复，仅叠字差异）；好 略疏离但仍属最小确认。
- SIM-MINIMAL-ACK: 嗯 / 嗯嗯 (near-duplicates differing only by reduplication); 好 is slightly apart but still minimal acknowledgement.
- SIM-NO-RUSH：不用急 / 不急（near-duplicate）；与 continue 的 慢慢说、soft_transition 的 我们慢慢来、gentle_boundary 的 先缓一缓 共享「放慢 / 不着急」语义（跨类相似族）。
- SIM-NO-RUSH: 不用急 / 不急 (near-duplicate); shares the "slow down / no rush" semantics with continue 慢慢说, soft_transition 我们慢慢来, and gentle_boundary 先缓一缓 (a cross-category similarity family).
- SIM-CONTINUE-INVITE：你说 / 我听着 / 慢慢说（邀请继续表达）。
- SIM-CONTINUE-INVITE: 你说 / 我听着 / 慢慢说 (inviting the user to continue).
- SIM-PAUSE-HOLD：我们先停一下 / 先缓一缓 / 先这样也可以（暂停 / 收束）。
- SIM-PAUSE-HOLD: 我们先停一下 / 先缓一缓 / 先这样也可以 (pause / wind-down).

相似族结论：reassurance 与 acknowledgement 两类虽各有 3 条，但分别含 1 对 near-duplicate（不用急/不急；嗯/嗯嗯），其**有效相异变体数低于名义计数**；且存在跨类「放慢」大族，运行时若不按相似族冷却，会在「安抚 / 继续 / 转场 / 边界」之间产生同质轮换。

Similarity-family verdict: although reassurance and acknowledgement have 3 entries each, each contains one near-duplicate pair (不用急/不急; 嗯/嗯嗯), so their **effective distinct variant count is below the nominal count**; and a large cross-category "slow-down" family exists, so without similarity-family cooldown the runtime would rotate homogeneously across reassurance / continue / transition / boundary.

---

## 13. 冷却族分析 / Cooldown-family analysis

按 §16「同一 text family 更长 cooldown」定义冷却族（同族应共享一个更长的冷却计时，而非各自独立计时）：

Per §16 ("a longer cooldown for the same text family"), the cooldown families (a family should share one longer cooldown timer rather than each member timing independently):

- CD-PRESENCE-AFFIRM = { MRX-PRE-001, MRX-PRE-002, MRX-PRE-003 }
- CD-MINIMAL-ACK = { MRX-ACK-001, MRX-ACK-002, MRX-ACK-003 }
- CD-NO-RUSH = { MRX-REA-002, MRX-REA-003, MRX-CON-001, MRX-TRN-001, MRX-BND-002 }
- CD-CONTINUE-INVITE = { MRX-CON-002, MRX-CON-003 }
- CD-PAUSE-HOLD = { MRX-BND-001, MRX-BND-002, MRX-TRN-002 }
- 独立项 / singletons：MRX-REA-001（没关系）、emotional_holding 3 条、thinking 2 条、repair 2 条等语义较独立。
- singletons: MRX-REA-001 (没关系), the 3 emotional_holding, the 2 thinking, the 2 repair, etc. are more semantically independent.

冷却族结论：CD-NO-RUSH 横跨 4 个类别共 5 条，若按 text-family 冷却，则当任一「放慢」回应播放后，该族其余 4 条都进入冷却 → 实际可立即轮换的相异候选进一步收窄。这说明**仅靠名义类别计数会高估真实覆盖**，运行时 selector 必须把相似族 / 冷却族作为 gate（与 §16 一致）。

Cooldown-family verdict: CD-NO-RUSH spans 4 categories with 5 members; under text-family cooldown, once any "slow-down" response plays, the other 4 in the family enter cooldown → the set of distinct candidates immediately available narrows further. This shows that **nominal category counts overestimate true coverage**, and the runtime selector must treat similarity/cooldown families as a gate (consistent with §16).

---

## 14. v0 registry 文本重叠（信息性）/ v0 registry text overlap (informational)

registry v1.1.0 顶层 `v0_overlap_note` 记录：Batch 01 与早期 `micro_response_asset_registry.v0.json` 在 我在。/ 我听着 / 你说 / 好 / 嗯 等文本上重叠；batch01↔v0 去重 / 选择留待未来 runtime-selection WP，以 registry_id（非静默文本匹配）解析。

The registry v1.1.0 top-level `v0_overlap_note` records that Batch 01 overlaps the earlier `micro_response_asset_registry.v0.json` on texts such as 我在。/ 我听着 / 你说 / 好 / 嗯; batch01↔v0 dedupe/selection is deferred to a future runtime-selection WP, resolved by registry_id (not silent text matching).

重叠结论：本核算只计 Batch 01 的 23 条 `audition_pass`，不把 v0 同文本资产计入覆盖；跨 registry 去重不在本 WP 范围。

Overlap verdict: this calculation counts only the 23 Batch 01 `audition_pass` entries and does not count v0 same-text assets toward coverage; cross-registry dedupe is out of scope for this WP.

---

## 15. 首个门判定 / First gate verdict

**首个门：NOT satisfied / BLOCKED。**

**First gate: NOT satisfied / BLOCKED.**

依据：(1) 数量 23 < 30；(2) 9 核心类别中 4 类（thinking / soft_transition / gentle_boundary / repair）< 3；(3) 相似族 / 冷却族使有效相异覆盖低于名义计数（reassurance、acknowledgement 各含 1 对 near-duplicate，跨类 CD-NO-RUSH 大族）；(4) warm-high 强度层级整体缺失（运行时就绪门相关）。silence 按 §18 可 defer，不计为阻塞。

Basis: (1) count 23 < 30; (2) 4 of the 9 core categories (thinking / soft_transition / gentle_boundary / repair) < 3; (3) similarity/cooldown families make effective distinct coverage lower than nominal (reassurance and acknowledgement each contain one near-duplicate pair; the cross-category CD-NO-RUSH family is large); (4) the warm-high intensity tier is entirely missing (relevant to the runtime-readiness gate). The silence category is deferrable per §18 and is not counted as a blocker.

---

## 16. 运行时就绪门判定 / Runtime-readiness gate verdict

**运行时就绪门：NOT satisfied。**

**Runtime-readiness gate: NOT satisfied.**

依据：数量 23 < 40；无类别达到每类 4–6 reviewed accepted；尚无落地的 cooldown policy 与 blocked-asset policy 实现（DEC-116 仅有 inert 调度 helper，selector 未接 runtime）；warm-high 强度缺失。运行时播放仍 blocked。

Basis: count 23 < 40; no category reaches the 4–6 reviewed-accepted band; no landed cooldown policy or blocked-asset policy implementation yet (DEC-116 has only an inert scheduling helper, the selector is not wired into runtime); the warm-high tier is missing. Runtime playback remains blocked.

---

## 17. 缺口清单 / Gap list

- 数量缺口：首个门 `+7`（23 → 30）；运行时就绪门 `+17`（23 → 40）。
- Count gap: first gate `+7` (23 → 30); runtime-readiness gate `+17` (23 → 40).
- 类别缺口（首个门 ≥3）：thinking `+1`、soft_transition `+1`、gentle_boundary `+1`、repair `+1`（最少 `+4`）。
- Category gap (first gate ≥3): thinking `+1`, soft_transition `+1`, gentle_boundary `+1`, repair `+1` (minimum `+4`).
- 类别缺口（运行时就绪门 4–6/类）：9 个核心类别均需补到 4–6（当前 presence/continue/reassurance/ack/emo=3、其余=2）。
- Category gap (runtime gate 4–6/cat): all 9 core categories need to reach 4–6 (currently presence/continue/reassurance/ack/emo=3, the rest=2).
- 相似族缺口：reassurance、acknowledgement 各需 1 个**语义相异**新变体以打散 near-duplicate；跨类 CD-NO-RUSH 大族需引入相异语气以降低同质轮换。
- Similarity-family gap: reassurance and acknowledgement each need one **semantically distinct** new variant to break the near-duplicate pair; the cross-category CD-NO-RUSH family needs distinct tones added to reduce homogeneous rotation.
- 强度缺口：各核心类别补 warm-high 变体（保持克制 / 边界）。
- Intensity gap: add warm-high variants per core category (preserving restraint / boundaries).
- silence 类别：按 §18 defer（治理未成熟）。
- silence category: deferred per §18 (governance immature).

---

## 18. 下一批补齐建议 / Next-batch fill suggestion

建议 Batch 02 扩充（docs / 计划层先行，generation 须独立 Owner-kickoff WP，遵 §20）：

Suggested Batch 02 expansion (plan-level first; generation requires a separate Owner-kickoff WP per §20):

- 优先补 4 个未达 3 的类别：thinking / soft_transition / gentle_boundary / repair，每类各 `+2~4`（先达 3，再向 4–6 推进）。
- Prioritize the 4 sub-3 categories: thinking / soft_transition / gentle_boundary / repair, `+2~4` each (reach 3 first, then push toward 4–6).
- 为 reassurance、acknowledgement 引入语义相异变体（避免再生 不用急/不急、嗯/嗯嗯 这类 near-duplicate）。
- Introduce semantically distinct variants for reassurance and acknowledgement (avoid re-creating near-duplicates like 不用急/不急, 嗯/嗯嗯).
- 为各核心类别引入 warm-high 强度档（克制、有边界、不黏腻）。
- Introduce a warm-high intensity tier per core category (restrained, bounded, non-clingy).
- 目标净增 `+7~17` 个相异 reviewed variants，使其同时满足数量与类别均衡，并降低相似族集中度。
- Target a net `+7~17` distinct reviewed variants so that count and category balance are met together and similarity-family concentration drops.
- 暂不处理 batch01↔v0 文本重叠去重（留 runtime-selection WP）；暂不纳入 silence。
- Do not yet handle batch01↔v0 text-overlap dedupe (leave to the runtime-selection WP); do not yet include silence.

补齐后须复跑本核算（或其后继）以重判 gate；本 WP 不授权 generation、不授权 runtime playback。

After filling, re-run this calculation (or a successor) to re-decide the gate; this WP authorizes no generation and no runtime playback.

---

## 19. 运行时播放 / 产品就绪状态 / Runtime playback / product readiness status

运行时播放：仍 blocked（未启用）。产品就绪：未声明。本核算未改变任何 runtime 标志（registry 中 23 条仍 `runtime_status=not_authorized`、`runtime_ready=no`、`runtime_enabled=false`、`client_visible=false`）。

Runtime playback: still blocked (not enabled). Product readiness: not claimed. This calculation changed no runtime flag (the 23 entries remain `runtime_status=not_authorized`, `runtime_ready=no`, `runtime_enabled=false`, `client_visible=false` in the registry).

---

## 20. Redlines / 红线

docs / metadata analysis only；未改 registry JSON（只读）；未改 `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider 接口/`DuplexOrchestrator`/`turnController`；未改任何 runtime 标志；未启用运行时播放；未声明产品就绪；未声明 DEC-111 gate 满足（恰相反：诚实判定为 not satisfied / blocked）；未改 staged artifacts（`artifacts/tts-audio/micro_response_dev/*.wav` 仍 gitignored、未 track/stage）；未提交音频/模型/二进制；未触 Walla WEM；未改 Google Drive mirror；未建新 DEC；未改 DEC-105/111/116/117/119/120/122 边界。

Docs / metadata analysis only; changed no registry JSON (read-only); changed no `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider interface/`DuplexOrchestrator`/`turnController`; changed no runtime flag; enabled no runtime playback; claimed no product readiness; claimed no DEC-111 gate satisfaction (the opposite: honestly judged not satisfied / blocked); changed no staged artifacts (`artifacts/tts-audio/micro_response_dev/*.wav` remain gitignored, untracked/unstaged); committed no audio/model/binary; did not touch Walla WEM; did not edit the Google Drive mirror; created no new DEC; changed no DEC-105/111/116/117/119/120/122 boundary.

---

## 21. 下一推荐 WP / Next recommended WP

`WP-VOICE-MICRO-RESPONSE-BATCH02-COVERAGE-EXPANSION-PLAN`——docs / 计划层 WP，依本核算的缺口清单把 Batch 02 扩充（4 个欠类 + warm-high + 相异变体，净增 `+7~17`）转成可授权的文本 / 类别 / 强度 / 长度 / 目标数量 batch plan；不生成音频、不接 OPC/TTS、不启用 runtime playback。runtime playback 不得作为下一步。

`WP-VOICE-MICRO-RESPONSE-BATCH02-COVERAGE-EXPANSION-PLAN` — a docs/plan-level WP that, per this calculation's gap list, turns the Batch 02 expansion (the 4 short categories + warm-high + distinct variants, net `+7~17`) into an authorizable text / category / intensity / length / target-count batch plan; generates no audio, touches no OPC/TTS, enables no runtime playback. Runtime playback must not be the next step.

---

## 22. 参考 / References

- `Docs/129`（DEC-111 覆盖扩充 DEC 与计划：§13 变体目标 / §14 强度 / §15 长度 / §16 冷却族 / §18 门阈值）。
- `Docs/130`（DEC-111 覆盖矩阵）。
- `Docs/156`（DEC-122：`audition_pass` 提升治理裁定）；`Docs/157`（DEC-122 实现，registry v1.1.0）。
- `Docs/155`（Owner all-pass 判定）；`Docs/153`（MRX-PRE-001 audition）。
- `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json`（version 1.1.0，23 条 `audition_pass`；本 WP 只读）。
- 基线 `234afa6`。

- `Docs/129` (DEC-111 coverage expansion DEC and plan: §13 variant targets / §14 intensity / §15 length / §16 cooldown families / §18 gate thresholds).
- `Docs/130` (DEC-111 coverage matrix).
- `Docs/156` (DEC-122: the `audition_pass` promotion governance DEC); `Docs/157` (DEC-122 implementation, registry v1.1.0).
- `Docs/155` (the Owner all-pass verdict); `Docs/153` (the MRX-PRE-001 audition).
- `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` (version 1.1.0, 23 `audition_pass`; read-only this WP).
- Baseline `234afa6`.
