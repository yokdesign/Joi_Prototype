# 76_JOI_Voice_Canonical_Reference_Source_Decision_Plan_zh

> 本文是 `WP-VOICE-IDENTITY-GOVERNANCE-CANONICAL-01` 的 plan-only checkpoint。它在 `WP-VOICE-OPC-CLONE-SMOKE-01` 的 A/B/C smoke + Owner 主观评测之后，把 JOI 中文女声 baseline 的关键决策收敛为"选定一段柔暖 canonical 参考音色来源"，并待 Owner 在 A（获授权真人配音）/ B（设计合成）之间拍板。

> This document is the plan-only checkpoint for `WP-VOICE-IDENTITY-GOVERNANCE-CANONICAL-01`. After the A/B/C smoke and Owner subjective evaluation in `WP-VOICE-OPC-CLONE-SMOKE-01`, it narrows the key decision for the JOI Mandarin female baseline to selecting a soft, warm canonical reference voice source, pending an Owner decision between A (licensed voice talent) and B (designed synthetic).

## 1. 文档状态 / Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/76_JOI_Voice_Canonical_Reference_Source_Decision_Plan_zh.md` |
| Status | Operational · Plan-only Memo · Non-frozen |
| WP | `WP-VOICE-IDENTITY-GOVERNANCE-CANONICAL-01` |
| Baseline | `638043e` (`docs(voice): unblock CosyVoice3 route in clone smoke A/B/C`) |
| 日期 / Date | 2026-06-01 (UTC+8) |
| 执行端 / Execution side | Win11 / Cursor / Opus → HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | docs-only · Plan-only · governance decision under Doc 70 · NOT DEC · NOT runtime authorization |
| Frozen impact | none |
| Does NOT change | runtime, source code, tests, public assets, model weights, audio, OPC config |

## 0. 一句话定义 / One-line Definition

为 JOI 选定一段**柔暖普通话女声的 canonical 参考音色来源**，以解除 smoke 暴露的"柔和/情感不足"瓶颈；本文不下载、不录音、不生成音频、不接入 runtime，只给出决策框架与待 Owner 拍板的来源类别。

Select a soft, warm Mandarin female canonical reference voice source for JOI to remove the "insufficient softness/emotion" bottleneck exposed by the smoke; this document does not download, record, generate audio, or integrate into runtime — it only provides the decision framework and the source classes pending an Owner decision.

## 2. 前提：smoke 证明瓶颈在参考音色 / Premise: the smoke proved the bottleneck is the reference

`WP-VOICE-OPC-CLONE-SMOKE-01` 的 Owner 主观评测显示：CosyVoice2 / CosyVoice3 / GPT-SoVITS v2 三条引擎在中文自然度与一致性上都给到接近满分，但柔和感（1/5）与情感贴合（2/5）双双偏低。由于 zero-shot 会忠实复刻参考音色，而三路使用同一段中性 demo 参考，因此"不柔、缺情感"是参考音色驱动的，不是引擎能力差异。

The Owner subjective evaluation in `WP-VOICE-OPC-CLONE-SMOKE-01` showed that all three engines (CosyVoice2 / CosyVoice3 / GPT-SoVITS v2) scored near-full on Mandarin naturalness and consistency, but low on softness (1/5) and emotional fit (2/5). Because zero-shot faithfully clones the reference and all three used the same neutral demo reference, the "not soft, lacking emotion" result is reference-driven, not an engine-capability gap.

因此提升柔和/情感的唯一杠杆是获取一段本身就柔暖的 canonical 参考音色；引擎侧推荐 CosyVoice2-0.5B 为主（在场感略优 + Apache-2.0 干净 + 原生流式），CosyVoice3 为同族干净许可证备选。

Therefore the only lever to raise softness/emotion is obtaining a reference voice that is itself soft and warm; on the engine side, CosyVoice2-0.5B is recommended as primary (slightly better presence + clean Apache-2.0 + native streaming), with CosyVoice3 as a same-family clean-license alternative.

## 3. 范围 / Scope

本 WP 是治理决策：在 Doc 70 框架下，为 JOI canonical 中文女声选定参考音色来源类别（A/B），并定义其知情同意、授权、存储与重测路径。它不接入 runtime、不定最终生产部署。

This WP is a governance decision: under the Doc 70 framework, select the reference voice source class (A/B) for the JOI canonical Mandarin female voice, and define its informed consent, authorization, storage, and re-test path. It does not integrate into runtime and does not finalize production deployment.

## 4. 非目标 / Non-goals

不做真人录音本身（录音在 Owner 拍板 A 后的执行子步骤）、不做合成音色生成本身、不微调、不接入 runtime、不定商用授权、不预占 DEC 编号。

Not performing the real recording itself (recording is an execution sub-step after the Owner picks A), not performing synthetic-voice generation itself, no fine-tune, no runtime integration, no commercial-use authorization, no DEC-number reservation.

## 5. 来源类别与权衡 / Source Classes and Tradeoffs

| 维度 / Dimension | A 获授权真人配音 / Licensed voice talent | B 设计合成音色 / Designed synthetic | C 开放数据集克隆 / Open-dataset clone |
| --- | --- | --- | --- |
| 柔和/情感天花板 / Softness ceiling | 中文：最高，真人可刻意演绎温柔陪伴。<br>English: highest; a human can deliberately perform gentle companionship. | 中文：中等，合成易平淡需调。<br>English: medium; synthetic tends flat, needs tuning. | 中文：中-高但非定制。<br>English: medium-high but not custom. |
| 授权风险 / Authorization risk | 中文：低，合同写明陪伴 AI 用途。<br>English: low with a contract scoping companion-AI use. | 中文：几乎零，无真实身份。<br>English: near-zero; no real identity. | 中文：身份权灰区。<br>English: identity-rights gray zone. |
| 经费 / Cost | 中文：低，一次性小额录音。<br>English: low; one-time small recording fee. | 中文：零。<br>English: zero. | 中文：零。<br>English: zero. |
| 伦理-知情同意 / Ethics-consent | 中文：最干净，专为此用途同意。<br>English: cleanest; consent specifically for this use. | 中文：无对象。<br>English: no subject. | 中文：供声者未对此用途同意。<br>English: contributors did not consent to this use. |
| 用于 canonical / For canonical | 中文：首选。<br>English: preferred. | 中文：零预算兜底。<br>English: zero-budget fallback. | 中文：不建议。<br>English: not recommended. |

## 6. 推荐 / Recommendation

推荐 A 为主、B 为兜底，C 不用于 canonical。理由：smoke 证明柔和/情感是 JOI 关键且当前最弱维度，而真人可主动演绎温柔、低侵入、非播音腔，直接命中目标质感；zero-shot 参考仅需约 5–15 秒，可选轻量微调仅需 2–3 分钟，成本是一次性小额，与被 deprioritized 的经常性 API 订阅不是一个量级。若确无可录之人，再用 B 设计合成兜底（零身份风险）。

Recommend A as primary, B as fallback, and C not for canonical. Rationale: the smoke proved softness/emotion are JOI-critical and currently the weakest dimensions, and a real human can deliberately deliver gentle, low-intrusion, non-broadcast quality that directly hits the target; the zero-shot reference needs only about 5–15 seconds, optional light fine-tuning only 2–3 minutes, at a one-time small cost that is not in the same order as the deprioritized recurring API subscription. If no one is available to record, fall back to B designed-synthetic (zero identity risk).

## 7. 红线 / Redlines

不采集真实用户对话内容；真人录音必须专为本用途知情同意 + 书面授权；参考音频与生成音频不入 Git；不接入 8891 runtime；不预授权商用 / 生产部署 / roadshow；不用 C 类开放数据集克隆作 canonical；不触 Walla WEM；不直接编辑 Google Drive mirror；不嵌入 secret / token / key。

No real user dialogue capture; any real recording must have informed consent and written authorization specifically for this use; reference and generated audio do not enter Git; no 8891 runtime integration; no pre-authorization of commercial use / production deployment / roadshow; no open-dataset clone as canonical; no Walla WEM touch; no direct Google Drive mirror edit; no secrets / tokens / keys.

当前 WP 已触碰的表面：仅本 plan 文档与配套 governance bookkeeping。无录音、无生成、无 runtime、无 OPC mutation。

Surfaces touched by the current WP: only this plan document and accompanying governance bookkeeping. No recording, no generation, no runtime, no OPC mutation.

## 8. Decision Class 与 DEC Assessment

本文是 docs-only Plan-only Memo，受 Doc 70 治理，非 DEC。选定来源并在 Voice Lab 内使用属治理决策；将 canonical 音色接入 8891 runtime / 新增 TTS provider / 新依赖时，必须独立新 DEC。

This is a docs-only Plan-only Memo, governed by Doc 70, not a DEC. Selecting the source and using it within the Voice Lab is a governance decision; wiring the canonical voice into the 8891 runtime / adding a TTS provider / adding dependencies requires a new standalone DEC.

## 9. 风险与开放问题 / Risks and Open Questions

A 路线需确认录音者意愿、同意书措辞与最少录音量；B 路线需验证合成音色能否达到可接受柔和度（可能需多轮调参）。无论 A/B，最终都应以选定的 CosyVoice2 主引擎用新的柔暖参考重测，验证柔和/情感分确有提升。

The A route needs to confirm the recorder's willingness, consent wording, and minimum recording length; the B route needs to verify whether a synthetic voice can reach acceptable softness (may need multiple tuning rounds). For either A/B, the final step should re-test with the chosen CosyVoice2 primary engine using the new soft reference, verifying that softness/emotion scores actually improve.

## 10. 后续 WP / Follow-up WPs

- Owner 拍板 A → 执行子步骤：知情同意书 + 柔和中文脚本（可取 Doc 72）+ 5–15s 录音 → canonical 参考落 OPC（非 Git）。/ After Owner picks A: consent form + gentle Mandarin script (may reuse Doc 72) + 5–15s recording → canonical reference lands on OPC (not Git).
- Owner 拍板 B → 设计合成 canonical 参考并固化。/ After Owner picks B: design and fix a synthetic canonical reference.
- `WP-VOICE-OPC-CANONICAL-REFERENCE-RETEST-01`（建议）：用选定参考 + CosyVoice2 重跑 Doc 72 + 新 05E 评测。/ Re-run Doc 72 with the chosen reference + CosyVoice2 and a new 05E evaluation.
- 若选 GPT-SoVITS → `WP-VOICE-LICENSE-CLEARANCE-01`。/ If GPT-SoVITS is adopted → license clearance.
- runtime 接入 → 独立新 DEC。/ Runtime integration → new standalone DEC.

## 11. 完成标准 / Acceptance Criteria

本 plan WP 的完成标准：Doc 76 落地 + `DOC_MANIFEST` / `WORKING_ON` / `CHANGELOG` 配套更新 + 来源类别与推荐明确 + 待 Owner A/B 决策点清晰。源决策本身的完成由 Owner 拍板触发，不在本 plan 内。

Acceptance for this plan WP: Doc 76 lands + `DOC_MANIFEST` / `WORKING_ON` / `CHANGELOG` updated + source classes and recommendation explicit + a clear Owner A/B decision point. The source decision itself is triggered by the Owner and is not within this plan.

## 12. 非声明 / Non-claims

本文不是 DEC；不接入 runtime；不录音、不生成音频；不定商用授权；不预占 DEC 编号；不预授权真实用户数据采集；不用 C 类开放数据集克隆作 canonical；不触 frozen path；不需 frozen-exception ledger；不触 Walla WEM untracked report（仅在 `git status` 中可见其名）；不直接编辑 Google Drive mirror。

This document is not a DEC; does not integrate into runtime; does not record or generate audio; does not authorize commercial use; does not reserve a DEC number; does not pre-authorize real user data capture; does not use open-dataset cloning as canonical; does not touch any frozen path; needs no frozen-exception ledger; does not touch the Walla WEM untracked report (only its name is visible in `git status`); and does not directly edit the Google Drive mirror.

## 13. 交叉引用 / Cross-references

- `Docs/70_JOI_Voice_Identity_Governance_zh.md` — 音色身份治理章程（本 WP 的上位治理框架）。
- `Docs/75_JOI_Voice_OPC_Local_Clone_Smoke_Plan_zh.md` — 本决策的上游 smoke 计划。
- `Docs/Manual_Test_Records/2026-06-01_wp-voice-opc-clone-smoke-01_dual-route.md` — 三路技术 smoke 证据（含 §9 CosyVoice3 unblock）。
- `Docs/Manual_Test_Records/2026-06-01_wp-voice-opc-clone-smoke-01_subjective-ab.md` — Owner 主观评测（柔和/情感瓶颈来源）。
- `Docs/72_JOI_Voice_API_Benchmark_Safe_Text_Set_zh.md` — 可复用的柔和中文脚本来源。
- `Docs/60_WP-VOICE-OPC-05E_CosyVoice_SFT_Subjective_Listening_Eval_zh.md` — 主观 rubric。
- `Docs/CURRENT_CONTEXT.md` §3 — 12 红线。

## 14. 版本策略 / Versioning

本文是 non-frozen plan-only memo。Owner 拍板 A/B 后，源决策结果以执行子步骤 + 重测 record 落地，不回写本 plan。

This is a non-frozen plan-only memo. After the Owner picks A/B, the source-decision result lands via execution sub-steps and a re-test record, and is not written back into this plan.

文档结束 / End of document.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `canonical voice reference source decision plan` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `canonical voice reference source decision plan`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：canonical reference source 必须通过 governance route 决定，不能把任意 demo/reference/prompt voice 直接升级为 JOI identity。

The stable meaning of this document is that the canonical reference source must be selected through a governance route; arbitrary demo/reference/prompt voices cannot be promoted directly into JOI identity.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续 voice identity WP 必须记录 source provenance、consent/licensing posture、storage boundary 与 future-adjustable status。

Follow-up voice identity WPs must record source provenance, consent/licensing posture, storage boundary, and future-adjustable status.
