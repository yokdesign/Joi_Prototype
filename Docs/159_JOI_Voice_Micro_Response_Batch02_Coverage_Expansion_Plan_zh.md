# Doc 159 — JOI 语音 Micro-Response Batch 02 覆盖扩充计划

# Doc 159 — JOI Voice Micro-Response Batch 02 Coverage Expansion Plan

> 文档类型：覆盖扩充计划（docs / plan only；不生成音频；不改 registry；不实现代码）。
> Document type: coverage expansion plan (docs / plan only; no audio generation; no registry change; no code implementation).

---

## 1. 标题 / Title

`WP-VOICE-MICRO-RESPONSE-BATCH02-COVERAGE-EXPANSION-PLAN`。把 `Docs/158` 核算出的 DEC-111 覆盖缺口转成 Batch 02 的可执行补齐计划：候选类别 / 数量 / 强度 / 长度 / 相似族 / 冷却族映射 + 文本候选范围 + Owner 文本评审前置说明。

`WP-VOICE-MICRO-RESPONSE-BATCH02-COVERAGE-EXPANSION-PLAN`. Turns the DEC-111 coverage gaps computed in `Docs/158` into an executable Batch 02 fill plan: a candidate category / count / intensity / length / similarity-family / cooldown-family mapping + text candidate ranges + Owner text-review prerequisites.

---

## 2. 状态 / Status

COMPLETED（计划层文档）。本计划只规划文本候选范围与目标分布，不生成音频、不接 OPC/CosyVoice/TTS、不改 registry、不评审、不验收。

COMPLETED (plan-level document). This plan only lays out text candidate ranges and target distribution; it generates no audio, calls no OPC/CosyVoice/TTS, changes no registry, reviews nothing, and accepts nothing.

每条 Batch 02 候选仍是 text candidate / review pending / `runtime_ready=no`。这不进入音频生成。这不进入 registry promotion。这不启用运行时播放。这不声明 DEC-111 gate 满足。这不声明产品就绪。

Every Batch 02 candidate remains a text candidate / review pending / `runtime_ready=no`. This does not enter audio generation. This does not enter registry promotion. This does not enable runtime playback. This does not claim DEC-111 gate satisfaction. This does not claim product readiness.

---

## 3. 执行上下文 / Execution context

执行侧：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI。docs / plan only。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI. Docs / plan only.

---

## 4. 基线 / Baseline

`460592b docs(voice): calculate batch 01 DEC-111 coverage gate status (not satisfied)`（= `origin/main`）。输入：`Docs/158` 缺口清单 + registry v1.1.0 的 23 条 `audition_pass`（只读，未改）。

`460592b docs(voice): calculate batch 01 DEC-111 coverage gate status (not satisfied)` (= `origin/main`). Input: the `Docs/158` gap list + the 23 `audition_pass` entries in registry v1.1.0 (read-only, unchanged).

---

## 5. 范围 / Scope

仅新增本计划文档 + 注册 manifest + CHANGELOG + WORKING_ON。未生成音频；未改 registry JSON、`src/**`、`tests/**`、`public/**`、endpoint/WebSocket/provider/runtime；未访问 `/data/joi-voice-lab/**`。

Adds only this plan document + manifest registration + CHANGELOG + WORKING_ON. Generates no audio; changes no registry JSON, `src/**`, `tests/**`, `public/**`, endpoint/WebSocket/provider/runtime; accesses no `/data/joi-voice-lab/**`.

---

## 6. 输入：Doc 158 缺口回顾 / Input: Doc 158 gap recap

`Docs/158` 判定首门 NOT satisfied / BLOCKED。当前 23 条 `audition_pass` 的核心类别分布：presence 3 / continue 3 / reassurance 3 / acknowledgement 3 / emotional_holding 3（5 类达 ≥3）；thinking 2 / soft_transition 2 / gentle_boundary 2 / repair 2（4 类欠）。缺口：数量 +7（→30 首门）/ +17（→40 运行时门）；4 欠类各 +1（最少）；reassurance、acknowledgement 各含 1 对 near-duplicate；跨类 CD-NO-RUSH「放慢/不急」族 5 条横跨 4 类；warm-high 强度整体缺失；silence 按 DEC-111 §18 defer。

`Docs/158` judged the first gate NOT satisfied / BLOCKED. The current 23 `audition_pass` core-category distribution: presence 3 / continue 3 / reassurance 3 / acknowledgement 3 / emotional_holding 3 (5 categories at ≥3); thinking 2 / soft_transition 2 / gentle_boundary 2 / repair 2 (4 short). Gaps: count +7 (→30 first gate) / +17 (→40 runtime gate); the 4 short categories +1 each (minimum); reassurance and acknowledgement each hold a near-duplicate pair; the cross-category CD-NO-RUSH "slow-down" family spans 5 entries across 4 categories; the warm-high intensity tier is entirely missing; the silence category is deferred per DEC-111 §18.

---

## 7. Batch 02 目标 / Batch 02 objective

- 最小目标（首门）：净增 **+7** 个相异 reviewed-accepted 候选，使 `audition_pass` 总数达到 **≥30**，且 9 核心类各 ≥3。
- Minimum objective (first gate): a net **+7** distinct reviewed-accepted candidates so the `audition_pass` total reaches **≥30**, with each of the 9 core categories at ≥3.
- 推荐目标（运行时门）：净增 **+17** 个相异候选，使总数接近 **40**，并把每个核心类推进到 4–6 的 reviewed-accepted 带宽。
- Recommended objective (runtime gate): a net **+17** distinct candidates so the total approaches **40**, pushing each core category into the 4–6 reviewed-accepted band.

本计划以**推荐目标 +17** 为主线规划，同时标出最小 +7 子集，供 Owner 选择批量大小。

This plan is organized around the **recommended +17** target, while marking the minimum +7 subset, so the Owner can choose the batch size.

---

## 8. 缺口 → 候选映射（推荐 +17）/ Gap → candidate mapping (recommended +17)

下表把每个核心类的当前数、目标数、Batch 02 新增数、强度补充、长度倾向、相似/冷却族约束列清。"min" 列标出最小 +7 子集（达首门所需的最小新增）。

The table lists, per core category, the current count, target count, Batch 02 additions, intensity to add, length tendency, and similarity/cooldown-family constraints. The "min" column marks the minimum +7 subset (the smallest additions to reach the first gate).

| 核心类 / Core category | 当前 / now | 目标 / target | +Batch02 | min +7 子集 | 补强度 / add intensity | 长度倾向 / length | 相似/冷却族约束 / family constraint |
| --- | --- | --- | --- | --- | --- | --- | --- |
| thinking | 2 | 5 | +3 | +2 | +warm-high ×1 | short/medium | 与 presence「我在」式区隔；不并入放慢族 |
| soft_transition | 2 | 5 | +3 | +2 | +warm-high ×1 | medium | **不再加「慢慢/缓」**，离开 CD-NO-RUSH |
| gentle_boundary | 2 | 5 | +3 | +2 | +warm-high ×1 | short/medium | 「停/缓」仅保留必要，新增走「改天/留白」语义 |
| repair | 2 | 5 | +3 | +1 | +warm-high ×1 | medium | 走「理解偏差/重听」语义，独立于放慢族 |
| emotional_holding | 3 | 4 | +1 | 0 | +warm-high ×1 | medium | 走「感受到/能想象」，不与 reassurance 重叠 |
| presence | 3 | 4 | +1 | 0 | +warm-high ×1 | micro/short | **不再加「我在」式**，走「没走开/听着呢」 |
| continue | 3 | 4 | +1 | 0 | （low/medium 为主）| micro/short | **不加「慢慢说」**，走「然后呢/接着说」 |
| reassurance | 3 | 4 | +1 | 0 | +warm-high ×1 | short | **不加「不急」式**，走「不是你的错/这很正常」 |
| acknowledgement | 3 | 4 | +1 | 0 | （保持 micro 克制）| micro | 打散「嗯/嗯嗯」，走「好的/知道了」 |
| 合计 / total | 23 | 40 | **+17** | **+7** | warm-high 覆盖 8 类 | — | CD-NO-RUSH 不再扩张 |

最小 +7 子集集中在 4 个欠类（thinking +2、soft_transition +2、gentle_boundary +2、repair +1），先把它们抬到 3–4 并达成数量 30；推荐 +17 再把全部核心类推进到 4–6 带宽并补 warm-high。

The minimum +7 subset concentrates on the 4 short categories (thinking +2, soft_transition +2, gentle_boundary +2, repair +1), lifting them to 3–4 and reaching count 30; the recommended +17 then pushes all core categories into the 4–6 band and adds warm-high.

---

## 9. Batch 02 文本候选范围 / Batch 02 text candidate ranges

以下为**候选文本范围与示例**，全部 subject to Owner text review，未生成、未评审、未验收。示例仅示意语义方向，最终文本以 Owner 评审为准。

The following are **candidate text ranges and examples**, all subject to Owner text review, not generated, not reviewed, not accepted. The examples only illustrate the semantic direction; the final text is decided by Owner review.

| 核心类 / Category | 候选语义方向 / Candidate semantic direction | 候选示例（待评审）/ Example candidates (review-pending) | 须避开的既有 / Avoid existing |
| --- | --- | --- | --- |
| thinking | 表达「正在跟上 / 正在理解」，非放慢 | `我在跟你的话`、`我先理一理`、`我认真想想你说的`（warm-high）| 我想想 / 让我理解一下 |
| soft_transition | 转向整理 / 换角度 / 暂存，非「慢慢来」 | `我们换个角度看看`、`要不先记下来`、`这段我陪你一起理`（warm-high）| 我们慢慢来 / 先这样也可以 |
| gentle_boundary | 留白 / 改期 / 保护节奏，非「停/缓」复用 | `今天先到这里好吗`、`这部分改天再说`、`你不用一次全说完`（warm-high 带边界）| 我们先停一下 / 先缓一缓 |
| repair | 承认理解偏差 / 请求重听，非放慢 | `我刚刚理解偏了`、`我们重新来过`、`我很在意有没有懂你`（warm-high）| 刚刚我可能没接住 / 我再听你说一遍 |
| emotional_holding | 接住感受 / 共情但不解决，非安抚词复用 | `我感受到了`、`我能想象`、`这份难我陪着你`（warm-high 带边界）| 听起来有点难受 / 这不容易 / 辛苦了 |
| presence | 在场确认，非「我在」式 | `我没走开`、`听着呢`、`我一直都在`（warm-high）| 我在。/ 在呢 / 嗯，我在 |
| continue | 邀请继续，非「慢慢说」 | `然后呢`、`接着说`、`我想听` | 你说 / 我听着 / 慢慢说 |
| reassurance | 安抚但非「不急 / 放慢」 | `这不是你的错`、`这很正常`、`我懂这种感觉`（warm-high 带边界）| 没关系 / 不用急 / 不急 |
| acknowledgement | 最小确认，打散叠字 | `好的`、`知道了`、`嗯，明白` | 嗯 / 嗯嗯 / 好 |

候选数量与上表 §8 的 +Batch02 列对应；每类示例多于目标数，留 Owner 评审筛选空间。

The candidate counts correspond to the +Batch02 column in §8; each category lists more examples than its target so the Owner has room to select during review.

---

## 10. warm-high 强度指引（含反模式）/ Warm-high intensity guidance (with anti-patterns)

warm-high = 更明确的陪伴温度，但**仍保持 Joi 的克制、边界与清醒**。它服务「明确需要更强陪伴感」的场景，而非默认语气。

Warm-high = a clearer warmth of companionship, but it **still preserves Joi's restraint, boundaries, and clarity**. It serves contexts clearly needing stronger companionship, not the default tone.

反模式（必须避免）：过度亲密 / 黏腻依赖（`我永远不离开你`）；治疗化 / 诊断式（`你这是焦虑症`、`你需要的是…`）；客服化 / 脚本化（`很高兴为您服务`、`请问还有什么可以帮您`）；讨好 / 哄劝（`乖`、`别怕嘛`）；承诺式保证（`一切都会好的`）。

Anti-patterns (must avoid): over-intimacy / clingy dependency (`I'll never leave you`); therapized / diagnostic (`you have anxiety`, `what you need is …`); customer-service / scripted (`happy to serve you`, `is there anything else I can help with`); placating / coaxing (`there there`, `don't be scared`); promissory guarantees (`everything will be fine`).

warm-high 每个核心类至多 1 条，且须可被 Owner 单独 reject 而不影响该类的 low/medium 候选。

At most 1 warm-high per core category, and it must be independently rejectable by the Owner without affecting that category's low/medium candidates.

---

## 11. 相似族 / 冷却族降密规则 / Similarity-family / cooldown-family reduction rules

- 规则 1：Batch 02 **不得新增「放慢 / 不急 / 缓一缓 / 慢慢」语义**条目，避免 CD-NO-RUSH 族继续膨胀（当前已 5 条横跨 4 类）。
- Rule 1: Batch 02 must add **no "slow-down / no-rush / ease-off / take-it-slow" semantics**, to stop the CD-NO-RUSH family from growing (already 5 entries across 4 categories).
- 规则 2：reassurance、acknowledgement 的新增须与既有 near-duplicate 语义相异（reassurance 离开「急」，acknowledgement 离开「嗯」叠字）。
- Rule 2: reassurance and acknowledgement additions must be semantically distinct from the existing near-duplicates (reassurance leaves "rush", acknowledgement leaves the "嗯" reduplication).
- 规则 3：presence 新增须离开「我在」句式（改用「没走开 / 听着呢 / 一直都在」），降低 SIM-PRESENCE-AFFIRM 族密度。
- Rule 3: presence additions must leave the "我在" pattern (use "没走开 / 听着呢 / 一直都在"), reducing the SIM-PRESENCE-AFFIRM family density.
- 规则 4：每个 Batch 02 候选在评审时须标注其所属 similarity-family / cooldown-family，便于后续 selector 按族冷却（DEC-111 §16）。
- Rule 4: each Batch 02 candidate must, at review time, be tagged with its similarity-family / cooldown-family so a later selector can apply per-family cooldown (DEC-111 §16).
- 规则 5：增加语义相异变体，而非同义重复——评审应优先 reject 与既有条目高重叠的候选。
- Rule 5: add semantically distinct variants rather than synonymous repeats — review should preferentially reject candidates that overlap heavily with existing entries.

---

## 12. 每条候选状态规则 / Per-candidate status rule

每个 Batch 02 候选在本计划与后续评审前置阶段一律保持：`candidate_status=text_candidate`、`review_state=review_pending`、`runtime_ready=no`、`runtime_status=not_authorized`、`audition_status=none`（未 audition）。任何候选在 Owner 文本评审通过前，不得进入音频生成、不得进入 registry、不得标 `audition_pass`。

Every Batch 02 candidate, in this plan and the subsequent review-prep stage, stays: `candidate_status=text_candidate`, `review_state=review_pending`, `runtime_ready=no`, `runtime_status=not_authorized`, `audition_status=none` (not auditioned). No candidate may enter audio generation, enter the registry, or be labeled `audition_pass` before passing Owner text review.

---

## 13. Owner 文本评审前置说明 / Owner text review prerequisites

下一步 `WP-VOICE-MICRO-RESPONSE-BATCH02-TEXT-REVIEW-PREP` 应把本计划的候选范围整理成可评审清单，每条至少绑定：safe candidate id、text label、category、target intensity tier（含是否 warm-high）、length tier、similarity-family、cooldown-family、与既有条目的重叠说明、初步 use/avoid context。Owner 评审按 DEC-111 §17 的 20–30 条/批，记录 accepted / reroll / rejected / category mismatch / tone mismatch / uncanny risk / repetition concern。

The next WP `WP-VOICE-MICRO-RESPONSE-BATCH02-TEXT-REVIEW-PREP` should organize this plan's candidate ranges into a reviewable list, each binding at least: a safe candidate id, text label, category, target intensity tier (including whether warm-high), length tier, similarity-family, cooldown-family, an overlap note vs existing entries, and a preliminary use/avoid context. Owner review follows DEC-111 §17 in batches of 20–30, recording accepted / reroll / rejected / category mismatch / tone mismatch / uncanny risk / repetition concern.

文本评审是音频生成的前置门：只有 Owner 文本 accepted 的候选才进入未来的 generation batch plan（另起 Owner-kickoff WP，遵 DEC-111 §20）。

Text review is the gate before audio generation: only Owner-text-accepted candidates enter a future generation batch plan (a separate Owner-kickoff WP per DEC-111 §20).

---

## 14. 本计划不做的事 / What this plan does NOT do

不生成音频；不调用 OPC/CosyVoice/TTS/inference；不访问 `/data/joi-voice-lab/**`；不改 registry JSON；不评审、不验收任何候选；不标 `audition_pass`；不进入 registry promotion；不启用运行时播放；不声明 DEC-111 gate 满足；不声明产品就绪；不臆造 Owner 接受。

Generates no audio; calls no OPC/CosyVoice/TTS/inference; accesses no `/data/joi-voice-lab/**`; changes no registry JSON; reviews/accepts no candidate; labels no `audition_pass`; enters no registry promotion; enables no runtime playback; claims no DEC-111 gate satisfaction; claims no product readiness; invents no Owner acceptance.

---

## 15. Redlines / 红线

docs / plan only；未生成音频；未调用 OPC/CosyVoice/TTS；未访问 `/data/joi-voice-lab/**`；未改 registry JSON（只读）；未改 `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider 接口/`DuplexOrchestrator`/`turnController`；未启用运行时播放；未声明 DEC-111 gate 满足；未声明产品就绪；未改 staged artifacts（`artifacts/tts-audio/micro_response_dev/*.wav` 仍 gitignored，未 track/stage）；未提交音频/模型/二进制；未触 Walla WEM；未改 Google Drive mirror；未建新 DEC；未改 DEC-105/111/116/117/119/120/122 边界。

Docs / plan only; generated no audio; called no OPC/CosyVoice/TTS; accessed no `/data/joi-voice-lab/**`; changed no registry JSON (read-only); changed no `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider interface/`DuplexOrchestrator`/`turnController`; enabled no runtime playback; claimed no DEC-111 gate satisfaction; claimed no product readiness; changed no staged artifacts (`artifacts/tts-audio/micro_response_dev/*.wav` remain gitignored, untracked/unstaged); committed no audio/model/binary; did not touch Walla WEM; did not edit the Google Drive mirror; created no new DEC; changed no DEC-105/111/116/117/119/120/122 boundary.

---

## 16. 下一推荐 WP / Next recommended WP

`WP-VOICE-MICRO-RESPONSE-BATCH02-TEXT-REVIEW-PREP`——把本计划的候选范围整理成可评审的 text candidate 清单（每条绑定 id/category/intensity/length/similarity-family/cooldown-family/overlap/use-avoid context），供 Owner 按 DEC-111 §17 分批文本评审；docs/metadata only，不生成音频、不接 OPC/TTS、不改 registry、不启用 runtime playback。不得直接进入音频生成或 registry promotion。

`WP-VOICE-MICRO-RESPONSE-BATCH02-TEXT-REVIEW-PREP` — organizes this plan's candidate ranges into a reviewable text-candidate list (each binding id/category/intensity/length/similarity-family/cooldown-family/overlap/use-avoid context) for Owner text review in DEC-111 §17 batches; docs/metadata only, generates no audio, touches no OPC/TTS, changes no registry, enables no runtime playback. Must not jump directly to audio generation or registry promotion.

---

## 17. 参考 / References

- `Docs/158`（Batch 01 覆盖门状态核算：缺口清单、相似/冷却族分析、Batch 02 建议）。
- `Docs/129`（DEC-111：§13 变体目标 / §14 强度 / §15 长度 / §16 冷却族 / §17 评审分批 / §18 门阈值 / §20 generation policy）。
- `Docs/130`（DEC-111 覆盖矩阵）。
- `Docs/156`（DEC-122 提升治理）；`Docs/157`（registry v1.1.0 实现）。
- `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json`（v1.1.0，23 条 `audition_pass`；本 WP 只读）。
- 基线 `460592b`。

- `Docs/158` (Batch 01 coverage gate status calculation: gap list, similarity/cooldown-family analysis, Batch 02 suggestion).
- `Docs/129` (DEC-111: §13 variant targets / §14 intensity / §15 length / §16 cooldown families / §17 review batches / §18 gate thresholds / §20 generation policy).
- `Docs/130` (DEC-111 coverage matrix).
- `Docs/156` (DEC-122 promotion governance); `Docs/157` (registry v1.1.0 implementation).
- `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` (v1.1.0, 23 `audition_pass`; read-only this WP).
- Baseline `460592b`.
