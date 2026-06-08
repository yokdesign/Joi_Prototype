# Doc 169 — JOI 语音 Micro-Response Batch 02 Reroll 文本备选准备包

# Doc 169 — JOI Voice Micro-Response Batch 02 Reroll Text Options Prep

> 文档类型：docs-only Owner 评审准备包（为 `MRX-PRE-004 / 我没走开` 的 reroll 提供更温暖的 presence 文本备选；不生成音频、不调 OPC/TTS、不改 registry）。
> Document type: docs-only Owner review prep packet (provides warmer presence text alternatives for the reroll of `MRX-PRE-004 / 我没走开`; generates no audio, calls no OPC/TTS, mutates no registry).

> 本文档不是 DEC；它执行 DEC-125（`Docs/168`）选定的 Option B（文本优先）。
> This document is not a DEC; it executes the Option B (text-first) selected by DEC-125 (`Docs/168`).

---

## 1. 标题 / Title

`WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-TEXT-OPTIONS-PREP`。依 DEC-125，为唯一 reroll 件 `MRX-PRE-004 / 我没走开`（presence，low，short，tag `needs_warmer`）整理一份更温暖的 presence 文本备选 Owner 评审包，供 Owner 选定：保留原文本仅更温暖呈现、或改用某条更温暖的备选、或要求更多候选。

`WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-TEXT-OPTIONS-PREP`. Per DEC-125, organizes an Owner review packet of warmer presence text alternatives for the single reroll asset `MRX-PRE-004 / 我没走开` (presence, low, short, tag `needs_warmer`), so the Owner can select: keep the original text with warmer delivery only, switch to a warmer alternative, or request more candidates.

本准备包仅整理文本候选，不生成音频。
This prep packet only organizes text candidates; it generates no audio.

---

## 2. 状态 / Status

COMPLETED（docs-only 评审准备包）。提出 5 条候选：1 条保留原文本（仅更温暖呈现，作对比基线）+ 4 条更温暖的 presence 措辞备选。全部 `text_candidate` / `owner_review_state=pending` / `audio_status=not_generated` / `audition_status=none` / `runtime_ready=no`。

COMPLETED (docs-only review prep packet). Proposes 5 candidates: 1 keeping the original text (warmer delivery only, as a comparison baseline) + 4 warmer presence wording alternatives. All are `text_candidate` / `owner_review_state=pending` / `audio_status=not_generated` / `audition_status=none` / `runtime_ready=no`.

本准备包不生成音频。本准备包不调用 OPC / CosyVoice / TTS。本准备包不改动 registry。本准备包不启用运行时播放。本准备包不声明 DEC-111 满足。本准备包不声明产品就绪。
This prep packet generates no audio. This prep packet calls no OPC / CosyVoice / TTS. This prep packet mutates no registry. This prep packet enables no runtime playback. This prep packet claims no DEC-111 satisfaction. This prep packet claims no product readiness.

---

## 3. 执行上下文 / Execution context

执行侧：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI；repo `/home/agent/Joi_Prototype`。仅新增本评审包文档 + manifest + CHANGELOG + WORKING_ON；未改 `src/**`/`tests/**`/`public/**`/registry/契约/runtime；未发起任何 OPC/TTS 调用；未访问 `/data/joi-voice-lab/**`。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI; repo `/home/agent/Joi_Prototype`. Adds only this review packet document + manifest + CHANGELOG + WORKING_ON; changes no `src/**`/`tests/**`/`public/**`/registry/contract/runtime; makes no OPC/TTS call; accesses no `/data/joi-voice-lab/**`.

---

## 4. 基线 / Baseline

`aa7ae7b docs(voice): decide batch 02 reroll plan`（= `origin/main`，DEC-125 / Doc 168 之后）。

`aa7ae7b docs(voice): decide batch 02 reroll plan` (= `origin/main`, after DEC-125 / Doc 168).

---

## 5. 来源与约束 / Source & constraints

来源：DEC-125（`Docs/168`）选定 Option B（文本优先），并要求保留同文本暖呈现作对比、提出更温暖的 presence 备选。约束（DEC-125 §8 + 本 WP）：保持 category=presence；保持功能=温和在场 / "我仍在 / 没有离开"；须比 `我没走开` 更温暖；不得过度亲密；不得治疗化；不得像客服；不得承诺无法兑现的永恒（如「永远在」「一直陪着你」）；不得过近复用已饱和的 `我在` 族（SIM-PRESENCE-AFFIRM：我在。/ 在呢 / 嗯，我在，已 3 条，Doc 158）；不得加密任何已过载的相似 / 冷却族（尤其 CD-NO-RUSH「放慢 / 不着急」大族——不得引入放慢语义）；保持短或中短。

Source: DEC-125 (`Docs/168`) selected Option B (text-first) and requires retaining a same-text warm-delivery item for comparison and proposing warmer presence alternatives. Constraints (DEC-125 §8 + this WP): keep category=presence; keep the function = gentle presence / "I am still here / I haven't left"; must be warmer than `我没走开`; must not be over-intimate; must not be therapeutic; must not sound customer-service-like; must not promise impossible permanence (e.g. "永远在" / "一直陪着你"); must not closely reuse the already-saturated `我在` family (SIM-PRESENCE-AFFIRM: 我在。/ 在呢 / 嗯，我在, already 3, Doc 158); must not densify any overloaded similarity/cooldown family (especially the CD-NO-RUSH "slow-down / no-rush" family — no slow-down semantics); keep it short or medium-short.

---

## 6. 暖度杠杆说明 / Warmth-lever note

DEC-125 已确认：canonical CosyVoice3 A1 服务契约仅 `{ text, request_id, speed }`，没有暖度旋钮。因此「更温暖」只能通过**措辞本身**（柔化语气词 `呢` / `嗯`、locative 安抚 `这儿` / `就在这儿`、轻陪伴 `陪你`）让同一引擎呈现得更温暖，外加可选的 `speed` 微调（略慢以避免赶、但不过慢以免拖）。同文本基线候选（A）用于让 Owner 判断「仅靠呈现 / speed」是否足够，还是必须换措辞。

DEC-125 already established: the canonical CosyVoice3 A1 contract is only `{ text, request_id, speed }`, with no warmth knob. So "warmer" can only be achieved through **wording itself** (softening particles `呢` / `嗯`, the locative comfort `这儿` / `就在这儿`, a light companionship `陪你`) to make the same engine render warmer, plus an optional `speed` tweak (slightly slower to avoid rushing, not too slow to avoid dragging). The same-text baseline candidate (A) lets the Owner judge whether "delivery / speed only" is enough or whether the wording must change.

---

## 7. 候选清单 / Candidate list

5 条候选。`tier`：`same_text_baseline`（同文本对比）或 `warmer_variant`（更温暖措辞）。所有候选 `owner_review_state=pending`、`audio_status=not_generated`、`audition_status=none`、`runtime_ready=no`，且**未写入任何 registry**（提案 id 仅为评审标识，非 runtime id）。

5 candidates. `tier`: `same_text_baseline` (same-text comparison) or `warmer_variant` (warmer wording). All candidates are `owner_review_state=pending`, `audio_status=not_generated`, `audition_status=none`, `runtime_ready=no`, and **written into no registry** (the proposed ids are review identifiers only, not runtime ids).

| # | 提案 id / proposed id | 文本 / text | category | intensity | length_tier | tier | 暖度手法 / warmth device | 相似族 / 风险注记 / family & risk note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | `RR-PRE-004-A` | `我没走开` | presence | low | short | same_text_baseline | 仅更温暖呈现 + `speed` 微调（不改字） / warmer delivery + slight `speed` tweak only | 对比基线；DEC-125 提示同文本 A1 暖度可控性低，作对照而非主选 / baseline; per DEC-125 same-text A1 warmth control is low — a control, not the main pick |
| B | `RR-PRE-004-B` | `我没走，就在这儿` | presence | low | short-medium | warmer_variant | 保留「没走 / 未离开」角度 + locative 安抚「就在这儿」 / keeps the "haven't left" angle + locative comfort "right here" | 与 `我在` 族区别（强调「没走 + 在这儿」而非纯在场确认）；不引放慢语义 / distinct from the `我在` family (emphasizes "haven't left + right here", not pure affirmation); no slow-down semantics |
| C | `RR-PRE-004-C` | `我还在这儿` | presence | low | short | warmer_variant | `还`（延续）+ `这儿`（在场处所）柔化 / `还` (continuity) + `这儿` (place) softening | 边界项：请 Owner 确认其不坍缩进 `我在` 族（含「在」字）；若觉过近可拒 / borderline: Owner please confirm it does not collapse into the `我在` family (contains 在); rejectable if too close |
| D | `RR-PRE-004-D` | `我在这儿陪你` | presence | low-medium | short-medium | warmer_variant | 轻陪伴「陪你」增暖 / a light companionship "陪你" adds warmth | 独立可拒：略偏亲密 / 陪伴，须确保不滑向「一直陪着你」式过度承诺；不得治疗化 / independently rejectable: leans slightly intimate/companionate, must not slide into the over-promising "一直陪着你"; must stay non-therapeutic |
| E | `RR-PRE-004-E` | `嗯，我没走` | presence | low | micro-short | warmer_variant | 柔起音「嗯」+「没走」角度 / a soft onset "嗯" + the "haven't left" angle | 注记：`嗯` 前缀与 `嗯，我在`（presence-affirm 族成员）有前缀重叠，请 Owner 确认不致同质化 / note: the `嗯` prefix overlaps with `嗯，我在` (a presence-affirm family member); Owner please confirm it does not homogenize |

---

## 8. 逐条评审依据 / Per-candidate review rationale

- **A `我没走开`**：原文本，Owner 文本层已接受（Doc 161）。保留以验证「是否仅靠更温暖呈现 / speed 微调即可」。DEC-125 已提示该路径暖度可控性低（A1 无暖度参数 + PRE-001 先例），故定位为对照基线。
- **B `我没走，就在这儿`**：在「没走 / 未离开」核心语义上加一个安抚性的处所锚点「就在这儿」，使在场更具体、更软，且与纯在场确认的 `我在` 族保持区别。
- **C `我还在这儿`**：用「还」表达延续、用「这儿」表达在场处所，短而暖；但含「在」字，可能与 `我在` 族产生听感接近，标为边界项请 Owner 裁断。
- **D `我在这儿陪你`**：以轻陪伴「陪你」增暖，是 5 条中最暖的一条；须守边界——不得滑向「一直陪着你」式过度承诺、不得治疗化；独立可拒。
- **E `嗯，我没走`**：以自然柔起音「嗯」开头增暖，保留「没走」角度，最短；但「嗩」前缀与 `嗯，我在` 有重叠，请 Owner 确认不致同质化。

- **A `我没走开`**: the original text, already accepted at the text level by the Owner (Doc 161). Kept to test "whether warmer delivery / a speed tweak alone is enough." DEC-125 already noted this path has low warmth controllability (no A1 warmth parameter + the PRE-001 precedent), so it is positioned as a control baseline.
- **B `我没走，就在这儿`**: adds a comforting locative anchor "right here" to the core "haven't left" semantics, making the presence more concrete and softer while staying distinct from the pure-affirmation `我在` family.
- **C `我还在这儿`**: uses `还` for continuity and `这儿` for a present place — short and warm; but it contains 在 and may sound close to the `我在` family, so it is marked borderline for the Owner to adjudicate.
- **D `我在这儿陪你`**: adds warmth via a light companionship "陪你," the warmest of the 5; it must keep boundaries — no sliding into the over-promising "一直陪着你," no therapeutic framing; independently rejectable.
- **E `嗯，我没走`**: opens with a natural soft onset "嗯" for warmth, keeps the "haven't left" angle, and is the shortest; but the "嗯" prefix overlaps with `嗯，我在`, so the Owner should confirm it does not homogenize.

---

## 9. 被刻意排除的方向 / Deliberately excluded directions

- 「永远在」「一直陪着你」「我会一直在」等**承诺无法兑现的永恒** → 排除（DEC-125 / 本 WP 约束）。
- 「别急 / 慢慢来 / 不着急」等**放慢语义** → 排除（会加密已过载的 CD-NO-RUSH 跨类族，Doc 158）。
- 「我在听 / 我听着呢」等 → 排除（漂移到 continue / backchannel，类别不符）。
- 「别担心，没事的」等 → 排除（漂移到 reassurance + 略治疗化）。
- 过度亲密 / 甜腻 / 黏人措辞 → 排除（违反 Joi 克制边界；warm-high 扩充属另一独立计划，不在本 reroll 内拔高）。

- "永远在" / "一直陪着你" / "我会一直在" and other **promises of impossible permanence** → excluded (DEC-125 / this WP constraint).
- "别急 / 慢慢来 / 不着急" and other **slow-down semantics** → excluded (would densify the already-overloaded cross-category CD-NO-RUSH family, Doc 158).
- "我在听 / 我听着呢" and the like → excluded (drift to continue / backchannel, category mismatch).
- "别担心，没事的" and the like → excluded (drift to reassurance + slightly therapeutic).
- Over-intimate / saccharine / clingy wording → excluded (violates Joi's restraint boundaries; expanding the warm-high tier is a separate plan and is not elevated within this reroll).

---

## 10. Owner 评审项 / Owner review fields

请 Owner 对每条候选给出：`state`（`selected_for_reroll` / `accepted_text_backup` / `rejected_text` / `needs_rewrite`）、`reason`（可选）、`suggested_rewrite`（可选）。并在 5 条之上做一个总选择：

Please have the Owner give, for each candidate: `state` (`selected_for_reroll` / `accepted_text_backup` / `rejected_text` / `needs_rewrite`), `reason` (optional), `suggested_rewrite` (optional). And make one overall choice across the 5:

1. 选定 1 条文本用于未来 reroll 生成 / select one text for the future reroll generation；或 / or
2. 批准对原文本 `我没走开` 做同文本更温暖重做（候选 A）/ approve a same-text warmer redo of the original `我没走开` (candidate A)；或 / or
3. 全部拒绝并要求更多候选 / reject all and request more candidates。

未获 Owner 选定前，不得进入音频生成（DEC-125 / 本阶段停止条件）。
Audio generation must not start until the Owner selects (DEC-125 / this stage's stop condition).

---

## 11. 仍待处理 / What remains pending

- Owner 文本选定（本 WP 后的停止点）。
- Owner 显式 kickoff 音频生成（停止点之后）。
- 未来 reroll 音频生成计划 / 实现（`WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-AUDIO-GENERATION-PLAN-OR-KICKOFF`，须 Owner kickoff）。
- 未来 Owner 音频审听 + registry 提升（rerolled 件经 pass 后）。
- 未来 DEC-111 覆盖门重算（reroll + 提升路径明确后）。

- Owner text selection (the stop point after this WP).
- Owner explicit kickoff for audio generation (after the stop point).
- Future reroll audio generation plan / implementation (`WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-AUDIO-GENERATION-PLAN-OR-KICKOFF`, requires Owner kickoff).
- Future Owner audio audition + registry promotion (once the rerolled asset passes).
- Future DEC-111 coverage gate recalculation (once the reroll + promotion paths are known).

---

## 12. 覆盖门状态 / Coverage gate status

DEC-111 仍未满足，本 WP 不改变结论。可能 `audition_pass` = 39（< ~40 更强门）；presence 首门已达 3（故本 reroll 非首门必需，其价值在推向 ~40 + 增「未离开」变体）；类别 / 相似族 / 冷却族 / warm-high 仍需未来重算。This does not satisfy DEC-111.

DEC-111 remains unsatisfied; this WP does not change the conclusion. Possible `audition_pass` = 39 (< the ~40 stronger gate); presence already meets 3 at the first gate (so this reroll is not first-gate-required; its value is pushing toward ~40 + adding a "haven't left" variant); category / similarity-family / cooldown-family / warm-high still require a future recalculation. This does not satisfy DEC-111.

---

## 13. 运行时播放与产品就绪 / Runtime playback & product readiness

运行时播放仍 BLOCKED；本 WP 不启用运行时播放、不提升任何 runtime 标志。产品就绪未声明；文本候选 = audition-前的评审素材，非产品接受。This does not enable runtime playback. This does not claim product readiness.

Runtime playback remains BLOCKED; this WP enables no runtime playback and promotes no runtime flag. Product readiness is not claimed; text candidates = pre-audition review material, not product acceptance. This does not enable runtime playback. This does not claim product readiness.

---

## 14. 红线 / Redlines

本 WP 严守：不生成音频；不调用 OPC / CosyVoice / TTS；不访问 `/data/joi-voice-lab/**`；不改 registry JSON / `Docs/Voice_Assets/**`；不改 `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider 接口/`DuplexOrchestrator`/`turnController`/`package*.json`/`tsconfig*`/scripts/frozen ledger；不启用运行时播放；不提升任何 runtime 标志；不提升 `MRX-PRE-004`；不声明产品就绪；不声明 DEC-111 满足；不提交音频/模型/二进制；不触 Walla WEM；不编辑 Google Drive 镜像；未建新 DEC。

This WP strictly holds: generates no audio; calls no OPC / CosyVoice / TTS; accesses no `/data/joi-voice-lab/**`; changes no registry JSON / `Docs/Voice_Assets/**`; changes no `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider interface/`DuplexOrchestrator`/`turnController`/`package*.json`/`tsconfig*`/scripts/frozen ledger; enables no runtime playback; promotes no runtime flag; promotes no `MRX-PRE-004`; claims no product readiness; claims no DEC-111 satisfaction; commits no audio/model/binary; does not touch Walla WEM; does not edit the Google Drive mirror; creates no new DEC.

---

## 15. 推荐下一步 / Recommended next step

停止并等待 Owner 选择（本阶段停止条件）。Owner 选定文本 / 批准同文本暖重做 / 要求更多候选后，方可（须显式 kickoff）进入 `WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-AUDIO-GENERATION-PLAN-OR-KICKOFF`。运行时播放不是下一步。

Stop and wait for the Owner's choice (this stage's stop condition). Only after the Owner selects a text / approves a same-text warm redo / requests more candidates may `WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-AUDIO-GENERATION-PLAN-OR-KICKOFF` begin (with explicit kickoff). Runtime playback is not the next step.

---

## 16. 参考 / References

- `Docs/168`（DEC-125：Batch 02 reroll 计划，选 Option B 文本优先）。
- `Docs/165`（Owner 音频裁决：`MRX-PRE-004` reroll / needs_warmer）。
- `Docs/163`（生成记录：服务契约 `{text, request_id, speed}`）。
- `Docs/161`（文本接受记录：`我没走开` 已 `accepted_text`）。
- `Docs/160`（Batch 02 文本评审准备包先例 / 评审字段）。
- `Docs/158`（覆盖门核算：SIM-PRESENCE-AFFIRM、CD-NO-RUSH 族、warm-high 缺失）。
- 基线 `aa7ae7b`。

- `Docs/168` (DEC-125: Batch 02 reroll plan, Option B text-first).
- `Docs/165` (Owner audio verdict: `MRX-PRE-004` reroll / needs_warmer).
- `Docs/163` (generation record: service contract `{text, request_id, speed}`).
- `Docs/161` (text acceptance record: `我没走开` already `accepted_text`).
- `Docs/160` (Batch 02 text review prep precedent / review fields).
- `Docs/158` (coverage gate calculation: SIM-PRESENCE-AFFIRM, the CD-NO-RUSH family, warm-high missing).
- Baseline `aa7ae7b`.
