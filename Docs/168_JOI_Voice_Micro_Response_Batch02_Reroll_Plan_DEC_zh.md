# Doc 168 — JOI 语音 Micro-Response Batch 02 Reroll 计划 DEC

# Doc 168 — JOI Voice Micro-Response Batch 02 Reroll Plan DEC

> 文档类型：docs-only DEC（决定 `MRX-PRE-004 / 我没走开` 的安全 reroll 策略；不生成音频、不调 OPC/TTS、不改 registry）。
> Document type: docs-only DEC (decides the safe reroll strategy for `MRX-PRE-004 / 我没走开`; generates no audio, calls no OPC/TTS, mutates no registry).

> 决策编号 / Decision id：DEC-125。

---

## 1. 标题 / Title

`WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-PLAN-DEC`。决定 Owner 在 Doc 165 判为 `reroll`（tag `needs_warmer`）的唯一 Batch 02 资产 `MRX-PRE-004 / 我没走开`（presence，low，short）应如何被安全地 reroll，使其未来可能重新进入 Owner 审听并最终成为 `audition_pass`。

`WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-PLAN-DEC`. Decides how the single Batch 02 asset the Owner marked `reroll` (tag `needs_warmer`) in Doc 165 — `MRX-PRE-004 / 我没走开` (presence, low, short) — should be safely rerolled so it may, in the future, re-enter Owner audition and eventually become `audition_pass`.

本 DEC 仅决策，不生成音频。
This DEC decides only; it generates no audio.

---

## 2. 状态 / Status

COMPLETED（docs-only DEC）。选定 **Option B（先准备更温暖的文本候选，再进入音频 reroll）** 为首选路径，并把原文本 `我没走开` 作为「同文本、仅更温暖呈现」候选一并保留供 Owner 对比；拒绝 Option D（无视 reroll 直接提升）；把 Option E（跳过 reroll、在 39 计算覆盖）记为可行但不闭合缺口；对 Option A / Option C 设条件与上限。

COMPLETED (docs-only DEC). Selects **Option B (prepare warmer text candidates first, then enter audio reroll)** as the preferred path, and keeps the original text `我没走开` as a "same-text, warmer-delivery-only" candidate for Owner comparison; rejects Option D (promote despite the reroll verdict); records Option E (skip reroll, calculate coverage at 39) as feasible but non-closing; sets conditions and caps on Option A / Option C.

本 DEC 不生成音频。本 DEC 不调用 OPC / CosyVoice / TTS。本 DEC 不改动 registry。本 DEC 不启用运行时播放。本 DEC 不声明 DEC-111 满足。本 DEC 不声明产品就绪。
This DEC generates no audio. This DEC calls no OPC / CosyVoice / TTS. This DEC mutates no registry. This DEC enables no runtime playback. This DEC claims no DEC-111 satisfaction. This DEC claims no product readiness.

---

## 3. 执行上下文 / Execution context

执行侧：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI；repo `/home/agent/Joi_Prototype`。仅新增本 DEC 文档 + `DECISION_LOG.md` + manifest + CHANGELOG + WORKING_ON；未改 `src/**`/`tests/**`/`public/**`/registry/契约/runtime；未发起任何 OPC/TTS 调用；未访问 `/data/joi-voice-lab/**`。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI; repo `/home/agent/Joi_Prototype`. Adds only this DEC document + `DECISION_LOG.md` + manifest + CHANGELOG + WORKING_ON; changes no `src/**`/`tests/**`/`public/**`/registry/contract/runtime; makes no OPC/TTS call; accesses no `/data/joi-voice-lab/**`.

---

## 4. 基线 / Baseline

`fedce59 docs(voice): promote batch 02 audition_pass registry metadata`（= `origin/main`，DEC-124 实现 / Doc 167 之后）。当前 registry 状态：Batch 01 `audition_pass` 23 + Batch 02 `audition_pass` 16 = 可能合计 39；`MRX-PRE-004` 被 DEC-124 排除、未提升。

`fedce59 docs(voice): promote batch 02 audition_pass registry metadata` (= `origin/main`, after the DEC-124 implementation / Doc 167). Current registry state: Batch 01 `audition_pass` 23 + Batch 02 `audition_pass` 16 = possible total 39; `MRX-PRE-004` was excluded by DEC-124 and is not promoted.

---

## 5. 问题陈述 / Problem statement

`MRX-PRE-004 / 我没走开` 的文本在 Doc 161 已被 Owner 判为 `accepted_text`；其音频在 Doc 165 被判为 `reroll`，tag 仅 `needs_warmer`，note 为空。问题是：在「文本已接受、音频偏冷」的前提下，如何安全地重做出一个更温暖的版本，而当前唯一可用的生成通道——canonical CosyVoice3 A1 服务 `joi-cosyvoice3-opc-a1`——的契约只有 `POST /synthesize { text, request_id, speed } -> audio/wav`，**没有任何直接的暖度 / 语气 / 情感 / instruct / 参考音切换参数**，只有 `speed`。这意味着「仅靠同一文本在 A1 服务上重试」对暖度的可控性很低。

The text of `MRX-PRE-004 / 我没走开` was already judged `accepted_text` by the Owner in Doc 161; its audio was judged `reroll` in Doc 165 with the single tag `needs_warmer` and an empty note. The problem is: given "text accepted, audio too cold," how to safely redo a warmer rendition when the only available generation channel — the canonical CosyVoice3 A1 service `joi-cosyvoice3-opc-a1` — exposes the contract `POST /synthesize { text, request_id, speed } -> audio/wav` only, with **no direct warmth / tone / emotion / instruct / reference-voice-swap parameter**, only `speed`. This means "merely retrying the same text on the A1 service" has low controllability over warmth.

关键先例 / Key precedent：Batch 01 的 `MRX-PRE-001 / 我在。`（同为亲密 presence 短语）在 A1 zero-shot 路线连败 3 轮（拖音 / 平淡 / 机械，见 Doc 135），根因是 A1 服务用 `inference_zero_shot` + 固定 "helpful assistant" 前缀 + 仅速度调节，对亲密在场短语天生偏冷；最终改用**另一条** CV3 instruct-gentle final20 路线才被接受（见 registry batch01 的 `engine_note`：23 条中仅 `MRX-PRE-001` 出自该路线）。`MRX-PRE-004` 极可能落入同一根因。

Key precedent: Batch 01's `MRX-PRE-001 / 我在。` (also an intimate presence phrase) failed the A1 zero-shot route for 3 rounds (drag / flat / mechanical, see Doc 135); the root cause is that the A1 service uses `inference_zero_shot` + a fixed "helpful assistant" prefix + speed-only, which is inherently cold for an intimate presence phrase; it was accepted only via a **different** CV3 instruct-gentle final20 route (see the batch01 registry `engine_note`: of 23 entries only `MRX-PRE-001` came from that route). `MRX-PRE-004` very likely falls under the same root cause.

---

## 6. 来源证据 / Source evidence

- `Docs/165`（Owner 音频裁决记录）：`MRX-PRE-004` verdict `reroll`，tag `needs_warmer`，note 空；reroll 范围记为「仅音频呈现，文本不变」。
- `Docs/163`（生成记录）：`MRX-PRE-004` 已生成（88364 bytes，24000 Hz，1.84 s，sha256 `b3a382778c53…`）；服务契约 `{ text, request_id, speed }`；参考音 `joi_canonical_ref_v1.wav`。
- `Docs/162`（DEC-123 生成计划）：引擎 `Fun-CosyVoice3-0.5B`，仅速度 + canonical 参考音，无暖度参数。
- `Docs/135` + registry batch01 `engine_note`：A1 zero-shot 对亲密 presence 短语不适配的先例（PRE-001 改 instruct-gentle 路线）。
- `Docs/158`（覆盖门核算）：首门 presence 已达 3（满足 ≥3）；warm-high 强度层整体缺失；SIM-PRESENCE-AFFIRM（我在。/在呢/嗯，我在）已 3 条同族。
- `Docs/166/167`（DEC-124 + 实现）：`MRX-PRE-004` 被显式排除、留痕于 `excluded_assets`，未获 `audition_pass`。

- `Docs/165` (Owner audio verdict record): `MRX-PRE-004` verdict `reroll`, tag `needs_warmer`, empty note; the reroll scope is recorded as "audio rendition only, text unchanged."
- `Docs/163` (generation record): `MRX-PRE-004` was generated (88364 bytes, 24000 Hz, 1.84 s, sha256 `b3a382778c53…`); service contract `{ text, request_id, speed }`; reference voice `joi_canonical_ref_v1.wav`.
- `Docs/162` (DEC-123 generation plan): engine `Fun-CosyVoice3-0.5B`, speed + canonical reference voice only, no warmth parameter.
- `Docs/135` + the batch01 registry `engine_note`: the precedent that A1 zero-shot is unfit for intimate presence phrases (PRE-001 switched to the instruct-gentle route).
- `Docs/158` (coverage gate calculation): presence already meets ≥3 at the first gate; the warm-high intensity tier is entirely missing; SIM-PRESENCE-AFFIRM (我在。/在呢/嗯，我在) already has 3 same-family members.
- `Docs/166/167` (DEC-124 + implementation): `MRX-PRE-004` is explicitly excluded, recorded under `excluded_assets`, with no `audition_pass`.

---

## 7. 八问回答 / Answers to the eight questions

1. **问题主要是音频暖度、文本措辞，还是两者？** 直接证据（Doc 165 tag `needs_warmer`）指向**音频暖度**；但因 A1 服务无暖度控制、且先例证明同类短语在该路线天生偏冷，**可控的补救杠杆事实上落在文本措辞与/或更换生成路线上**。故工程上视为「暖度问题为主、但需经文本（和/或路线）来兑现」。
2. **当前 CosyVoice 服务契约能否直接影响暖度？** 不能直接控制。契约仅 `{ text, request_id, speed }`；`speed` 仅改语速（过慢=拖、过快=赶），不是暖度旋钮；无 instruct / emotion / prosody / 参考音切换参数。
3. **未来 reroll 是否保留原文本 `我没走开`？** 保留为**一个候选**（"同文本、仅更温暖呈现"），但不作为唯一路径；因仅靠 A1 同文本重试对暖度可控性低。
4. **是否提出更温暖的 presence 备选文本？** 是。触发 Sub-WP 2，提出 3–5 条更温暖的 presence 备选供 Owner 评审。
5. **未来生成一条还是多条？** 由 Owner 在评审后选定：可选 1 条文本生成，或批准同文本更温暖重做，或要求更多候选。本 DEC 不预先批准批量生成。
6. **允许多少次 reroll？** 每个被选文本上限 **3 次** A1 尝试（对齐 PRE-001 的 3 轮先例）；3 次仍不被接受则升级为换文本或换生成路线（如 instruct-gentle），而非无限重试。
7. **进入 `audition_pass` 前需要什么证据？** 须沿用 DEC-122/124 阶梯：rerolled 资产经 Owner 音频审听判 `pass` + 逐条 sha256/bytes/duration 证据 + 本 reroll 计划 DEC 引用 + 裁决记录 + 未来 registry 提升 implement；未获 Owner pass 的 reroll 不得进入 `audition_pass`。
8. **仍然禁止什么？** 见 §10 决策选项中被拒项与 §14 红线。

1. **Is the problem primarily audio warmth, text wording, or both?** The direct evidence (Doc 165 tag `needs_warmer`) points to **audio warmth**; but because the A1 service has no warmth control and the precedent proves such phrases are inherently cold on that route, **the controllable remedy lever in practice falls on text wording and/or switching the generation route**. Engineering-wise it is treated as "primarily a warmth problem, but one that must be realized through text (and/or route)."
2. **Can the current CosyVoice service contract influence warmth directly?** No direct control. The contract is `{ text, request_id, speed }` only; `speed` changes pace only (too slow = drag, too fast = rushed), not a warmth knob; there is no instruct / emotion / prosody / reference-voice-swap parameter.
3. **Should the future reroll keep the original text `我没走开`?** Keep it as **one candidate** ("same text, warmer delivery only"), but not as the sole path, because same-text A1 retries have low warmth controllability.
4. **Should warmer presence alternatives be proposed?** Yes. Triggers Sub-WP 2 to propose 3–5 warmer presence alternatives for Owner review.
5. **Generate one or multiple in the future?** Decided by the Owner after review: choose one text for generation, or approve a same-text warmer redo, or request more candidates. This DEC pre-approves no batch generation.
6. **How many reroll attempts are allowed?** Up to **3** A1 attempts per chosen text (mirroring the PRE-001 3-round precedent); if still not accepted after 3, escalate to changing the text or the generation route (e.g. instruct-gentle), rather than retrying indefinitely.
7. **What evidence is required before entering `audition_pass`?** The DEC-122/124 ladder applies: the rerolled asset must get an Owner audio `pass` + per-asset sha256/bytes/duration evidence + a reference to this reroll plan DEC + a verdict record + a future registry promotion implement; a reroll without an Owner pass must not enter `audition_pass`.
8. **What remains forbidden?** See the rejected options in §10 and the redlines in §14.

---

## 8. 强度 / 相似族约束 / Intensity & similarity-family constraints

`MRX-PRE-004 / 我没走开` 的语义角度是「我仍在 / 没有离开（continuity / staying）」，与 presence 已饱和的 SIM-PRESENCE-AFFIRM 族（我在。/在呢/嗯，我在，纯在场确认）**不同**。任何 reroll 文本备选都须**保持这一「未离开 / 仍在陪」的区别角度，避免坍缩回 `我在` 族**，以免加密已过载的相似族（Doc 158）。强度保持 low～medium-short：更温暖 ≠ 更甜 / 更黏 / 过度亲密 / 治疗化（warm-high 层的扩充属另一独立计划，不在本 reroll 内强行拔高）。

The semantic angle of `MRX-PRE-004 / 我没走开` is "I am still here / I haven't left (continuity / staying)," which is **distinct** from presence's already-saturated SIM-PRESENCE-AFFIRM family (我在。/在呢/嗯，我在, pure presence affirmation). Any reroll text alternative must **preserve this distinct "haven't left / still here with you" angle and avoid collapsing back into the `我在` family**, so as not to densify the already-overloaded similarity family (Doc 158). Intensity stays low~medium-short: warmer ≠ sweeter / clingier / over-intimate / therapeutic (expanding the warm-high tier is a separate plan and is not force-elevated within this reroll).

---

## 9. 覆盖价值定位 / Coverage value framing

presence 在首门已达 3（≥3 满足）；故 `MRX-PRE-004` 的 reroll **不是**首门类别均衡的必需项。其价值在于：(a) 把可能 `audition_pass` 计数从 39 推向 ~40（更强运行时就绪门的最短计数路径）；(b) 为 presence 增加一个「未离开」区别变体。即便 reroll 暂不成功，覆盖仍可在 39 计算（Option E），只是不闭合 ~40 缺口。

presence already meets 3 at the first gate (≥3 satisfied); so the reroll of `MRX-PRE-004` is **not** required for first-gate category balance. Its value is: (a) pushing the possible `audition_pass` count from 39 toward ~40 (the shortest count path to the stronger runtime-readiness gate); (b) adding a distinct "haven't left" presence variant. Even if the reroll does not immediately succeed, coverage can still be computed at 39 (Option E), merely without closing the ~40 gap.

---

## 10. 决策选项 / Decision options

- **Option A — 仅重生成同一文本（same text only）。** 仅在 service/prosody 行为能带来有意义的暖度变化时使用。结论：**有条件保留为次选**——`speed` 微调可缓解「拖 / 赶」，但不是暖度旋钮；同文本 A1 重试对暖度可控性低（PRE-001 先例）。可作为 Owner 对比项，但不单独依赖。
- **Option B — 先准备更温暖的文本备选，再进入音频 reroll。** 若服务只接受 `{text, request_id, speed}`、无显式暖度/韵律控制，这是最稳妥的路径。结论：**选定（首选）**。
- **Option C — 同一文本不改、生成多次音频尝试。** 若非确定性未被证明，应拒绝或谨慎对待。结论：**谨慎、设上限**——非确定性未经证明，仅允许在 §7-6 的「每文本 ≤3 次」预算内作为 Option A 的附属，不得无界重抽。
- **Option D — 无视 reroll 判决直接提升现有 `MRX-PRE-004`。** 结论：**拒绝**（违反 Doc 165 裁决与 DEC-124 排除）。
- **Option E — 跳过 reroll、在 39 计算覆盖。** 结论：**记为可行但不闭合缺口**——可随时在 39 状态重算覆盖门，但 ~40 更强门的计数缺口与 presence「未离开」变体仍空缺。

- **Option A — regenerate same text only.** Use only if service/prosody behavior yields meaningful warmth variation. Verdict: **conditionally retained as secondary** — a `speed` tweak can ease "drag / rush" but is not a warmth knob; same-text A1 retries have low warmth controllability (the PRE-001 precedent). Usable as an Owner comparison item but not relied on alone.
- **Option B — prepare warmer text alternatives before audio reroll.** Likely safest if the service only takes `{text, request_id, speed}` and has no explicit warmth/prosody control. Verdict: **selected (preferred)**.
- **Option C — generate several audio attempts from the same text without text change.** Should be rejected or treated cautiously if non-determinism is not proven. Verdict: **cautious, capped** — non-determinism is unproven; allowed only as an adjunct to Option A within the "≤3 per text" budget of §7-6, with no unbounded resampling.
- **Option D — promote the existing `MRX-PRE-004` despite the reroll verdict.** Verdict: **rejected** (violates the Doc 165 verdict and the DEC-124 exclusion).
- **Option E — skip reroll and calculate coverage at 39.** Verdict: **recorded as feasible but non-closing** — coverage can be recomputed at the 39 state at any time, but the ~40 stronger-gate count gap and the "haven't left" presence variant remain unfilled.

---

## 11. 所选选项 / Selected option

**Option B（先准备更温暖的文本备选，再进入音频 reroll）为首选**，并：保留 Option A 的「同文本 + 仅更温暖呈现 / speed 微调」作为 Owner 对比候选；把 Option C 限制在每文本 ≤3 次的有界预算内；拒绝 Option D；把 Option E 记为可随时执行的回退（在 39 计算覆盖）。下一步因此触发 Sub-WP 2（reroll 文本备选准备包）。

**Option B (prepare warmer text alternatives before audio reroll) is preferred**, and: Option A's "same text + warmer delivery only / speed tweak" is retained as an Owner comparison candidate; Option C is bounded to ≤3 attempts per text; Option D is rejected; Option E is recorded as an always-available fallback (compute coverage at 39). The next step therefore triggers Sub-WP 2 (the reroll text options prep packet).

---

## 12. 决策理由 / Decision rationale

A1 服务契约 `{text, request_id, speed}` 无暖度杠杆，且 PRE-001 先例证明同类亲密 presence 短语在该路线天生偏冷——因此把赌注押在「同文本 A1 重试」上风险最高、可控性最低。把可控变量前移到**文本措辞**（Owner 可审、可对比、可拒绝），既尊重 Owner「audio needs_warmer」的本意，又承认当前工具链的现实约束；同时保留同文本对比项与有界重试，避免过度反应。这样在不调用 OPC/TTS、不生成音频、不改 registry 的前提下，把决策权干净地交回 Owner。

The A1 contract `{text, request_id, speed}` has no warmth lever, and the PRE-001 precedent proves such intimate presence phrases are inherently cold on that route — so betting on "same-text A1 retry" is the highest-risk, lowest-controllability path. Moving the controllable variable forward to **text wording** (which the Owner can review, compare, and reject) respects the Owner's "audio needs_warmer" intent while acknowledging the toolchain's real constraint; meanwhile the same-text comparison item and bounded retries avoid over-correction. This hands the decision cleanly back to the Owner without calling OPC/TTS, generating audio, or mutating the registry.

---

## 13. 验收标准 / Acceptance Criteria

本 docs-only DEC 的验收标准 / Acceptance criteria for this docs-only DEC:

- 明确判定 reroll 问题的性质（暖度为主、需经文本/路线兑现），并以服务契约 + PRE-001 先例为据。
- 给出 Option A–E 的逐项裁定（选 B；A 次选；C 设限；拒 D；E 记为回退）。
- 明确未来 reroll 的尝试上限（每文本 ≤3）与升级路径（换文本 / 换路线）。
- 明确进入 `audition_pass` 所需证据（Owner pass + sha/bytes/duration + DEC + 裁决记录 + registry 提升）。
- 明确仍被阻塞的项（DEC-111 ~40 强门、类别/相似族/冷却族重算、`MRX-PRE-004` 未重做前不计覆盖）。
- 不生成音频、不调 OPC/TTS、不改 registry、不启用运行时播放、不声明 DEC-111 满足、不声明产品就绪。

- Clearly diagnose the nature of the reroll problem (primarily warmth, to be realized via text/route), grounded in the service contract + the PRE-001 precedent.
- Give a per-option adjudication of Options A–E (select B; A secondary; C capped; reject D; E as fallback).
- Specify the future reroll attempt cap (≤3 per text) and the escalation path (change text / change route).
- Specify the evidence required to enter `audition_pass` (Owner pass + sha/bytes/duration + DEC + verdict record + registry promotion).
- Specify what remains blocked (the DEC-111 ~40 stronger gate, category/similarity-family/cooldown-family recalculation, `MRX-PRE-004` not counted toward coverage until rerolled).
- Generate no audio, call no OPC/TTS, mutate no registry, enable no runtime playback, claim no DEC-111 satisfaction, claim no product readiness.

---

## 14. 红线 / Redlines

本 DEC 严守：不生成音频；不调用 OPC / CosyVoice / TTS；不访问 `/data/joi-voice-lab/**`；不改 registry JSON / `Docs/Voice_Assets/**`；不改 `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider 接口/`DuplexOrchestrator`/`turnController`/`package*.json`/`tsconfig*`/scripts/frozen ledger；不启用运行时播放；不提升任何 runtime 标志；不无视 reroll 判决提升 `MRX-PRE-004`；不声明产品就绪；不声明 DEC-111 满足；不提交音频/模型/二进制；不触 Walla WEM；不编辑 Google Drive 镜像。

This DEC strictly holds: generates no audio; calls no OPC / CosyVoice / TTS; accesses no `/data/joi-voice-lab/**`; changes no registry JSON / `Docs/Voice_Assets/**`; changes no `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider interface/`DuplexOrchestrator`/`turnController`/`package*.json`/`tsconfig*`/scripts/frozen ledger; enables no runtime playback; promotes no runtime flag; does not promote `MRX-PRE-004` despite the reroll verdict; claims no product readiness; claims no DEC-111 satisfaction; commits no audio/model/binary; does not touch Walla WEM; does not edit the Google Drive mirror.

---

## 15. 覆盖门状态 / Coverage gate status

DEC-111 仍未满足，本 DEC 不改变这一结论。可能 `audition_pass` = 39（Batch 01 23 + Batch 02 16），低于 ~40 更强门；类别均衡（presence 首门已达 3）、相似族 / 冷却族分布、warm-high 强度层仍需在未来重算 WP 处理；`MRX-PRE-004` 在成功 reroll + Owner pass + registry 提升前不计入覆盖。This does not satisfy DEC-111.

DEC-111 remains unsatisfied; this DEC does not change that conclusion. Possible `audition_pass` = 39 (Batch 01 23 + Batch 02 16), below the ~40 stronger gate; category balance (presence already meets 3 at the first gate), similarity-family / cooldown-family distribution, and the warm-high intensity tier still require a future recalculation WP; `MRX-PRE-004` does not count toward coverage until a successful reroll + Owner pass + registry promotion. This does not satisfy DEC-111.

---

## 16. 运行时播放状态 / Runtime playback status

运行时播放仍 BLOCKED。本 DEC 不启用运行时播放，不提升任何 runtime 标志，不触碰 `DuplexOrchestrator` / `turnController` / WebSocket schema / 端点。This does not enable runtime playback.

Runtime playback remains BLOCKED. This DEC enables no runtime playback, promotes no runtime flag, and touches no `DuplexOrchestrator` / `turnController` / WebSocket schema / endpoints. This does not enable runtime playback.

---

## 17. 产品就绪状态 / Product readiness status

未声明。reroll 计划 = audition 范围治理决策，非产品接受。This does not claim product readiness.

Not claimed. A reroll plan = an audition-scope governance decision, not product acceptance. This does not claim product readiness.

---

## 18. 推荐下一步 WP / Next recommended WP

`WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-TEXT-OPTIONS-PREP`（Sub-WP 2，docs-only）：依本 DEC 提出 3–5 条更温暖的 presence 文本备选 + 保留同文本暖呈现项，整理为 Owner 评审包；Owner 选定前不得进入音频生成。其后（须 Owner 显式 kickoff）才进入 `WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-AUDIO-GENERATION-PLAN-OR-KICKOFF`。运行时播放不是下一步。

`WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-TEXT-OPTIONS-PREP` (Sub-WP 2, docs-only): per this DEC, propose 3–5 warmer presence text alternatives + retain the same-text warm-delivery item, organized into an Owner review packet; audio generation must not start until the Owner selects. Only afterward (with explicit Owner kickoff) does `WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-AUDIO-GENERATION-PLAN-OR-KICKOFF` begin. Runtime playback is not the next step.

---

## 19. 参考 / References

- `Docs/165`（Owner 音频裁决记录：`MRX-PRE-004` reroll / needs_warmer）。
- `Docs/163`（Batch 02 生成记录：服务契约 `{text, request_id, speed}`、PRE-004 证据）。
- `Docs/162`（DEC-123 生成计划：引擎 / 参考音 / 仅速度）。
- `Docs/135` + `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` `engine_note`（PRE-001 A1-route-unfit 先例 + instruct-gentle 路线）。
- `Docs/158`（覆盖门核算：presence 首门已达 3、warm-high 缺失、SIM-PRESENCE-AFFIRM 已 3 条）。
- `Docs/166/167`（DEC-124 + 实现：`MRX-PRE-004` 排除）。
- 基线 `fedce59`。

- `Docs/165` (Owner audio verdict record: `MRX-PRE-004` reroll / needs_warmer).
- `Docs/163` (Batch 02 generation record: service contract `{text, request_id, speed}`, PRE-004 evidence).
- `Docs/162` (DEC-123 generation plan: engine / reference voice / speed only).
- `Docs/135` + the `engine_note` of `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` (the PRE-001 A1-route-unfit precedent + the instruct-gentle route).
- `Docs/158` (coverage gate calculation: presence already meets 3 at the first gate, warm-high missing, SIM-PRESENCE-AFFIRM already 3).
- `Docs/166/167` (DEC-124 + implementation: `MRX-PRE-004` exclusion).
- Baseline `fedce59`.
