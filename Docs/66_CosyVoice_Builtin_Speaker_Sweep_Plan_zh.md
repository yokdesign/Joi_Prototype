# 66_CosyVoice_Builtin_Speaker_Sweep_Plan_zh.md

> 本文是 CosyVoice built-in / SFT speaker sweep 的 plan-only memo，用于设计后续 synthetic-only speaker sweep 的执行方案与评价框架。

> This document is a plan-only memo for a CosyVoice built-in / SFT speaker sweep. It designs the future synthetic-only speaker-sweep execution plan and evaluation framework.

## 1. 文档状态 / Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Status | Operational · Plan-only Voice Evaluation Memo · Non-frozen |
| WP | WP-COSYVOICE-BUILTIN-SPEAKER-SWEEP-PLAN-01 |
| Baseline | `5c70d3c` (`docs(voice): add CosyVoice route governance memo`) |
| Date | 2026-05-31 |
| Execution side | Win11 / Codex -> SSH -> HIMO-KL-JOI |
| Repo | `/home/agent/Joi_Prototype` |
| Decision class | docs-only · plan-only · NOT DEC · NOT download authorization · NOT generation authorization · NOT runtime authorization · NOT commercial-use approval |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Frozen impact | none; no `Docs/00_*` to `Docs/26_*` changes |
| Does NOT change | no `src/**`, no `tests/**`, no `public/**`, no runtime, no OPC, no model download, no inference/training, no generated audio, no model weights, no frozen docs, no `DECISION_LOG.md` |

本文只设计 speaker sweep 的后续方案，不执行任何下载、推理、音频生成、OPC 操作或 runtime 接入。任何 future generation WP 都必须重新获得 Owner 授权。

This document only designs a future speaker-sweep plan. It does not execute any download, inference, audio generation, OPC operation, or runtime integration. Any future generation WP must obtain fresh Owner authorization.

## 2. 目的 / Purpose

本文用于设计 CosyVoice built-in / SFT speaker sweep 的后续执行方案，目标是在 synthetic-only 边界内寻找比 `中文女` 更适合 JOI baseline 的内置 speaker 候选。

This document designs the future execution plan for a CosyVoice built-in / SFT speaker sweep. The goal is to look for built-in speaker candidates that may fit JOI baseline better than `中文女`, while staying within synthetic-only boundaries.

本文不是寻找“最好听的通用声音”，而是设计一种可审计的筛选流程，用来评估 speaker 是否具备 JOI presence、柔和感、陪伴感、稳定性与合适的亲近边界。

This document is not about finding the generally “best-sounding” voice. It designs an auditable selection process for evaluating whether a speaker has JOI presence, softness, companionship quality, stability, and appropriate intimacy boundaries.

本文不生成音频，不连接 OPC，不下载模型，不选择最终 speaker，不授权 runtime integration，不授权 public demo，也不授权 commercial use。

This document does not generate audio, connect to OPC, download models, select a final speaker, authorize runtime integration, authorize public demo use, or authorize commercial use.

## 3. 适用范围 / Applicable Scope

本文覆盖 CosyVoice-300M-SFT built-in / SFT speaker route、synthetic-only speaker sweep planning、Owner listening evaluation 设计、future MTRS evidence archive 设计，以及后续是否进入 synthetic-only local eval 的准入条件。

This document covers the CosyVoice-300M-SFT built-in / SFT speaker route, synthetic-only speaker-sweep planning, Owner listening-evaluation design, future MTRS evidence-archive design, and admission conditions for a later synthetic-only local evaluation.

本文不覆盖 `prompt_wav`、reference audio、voice clone、speaker adaptation、fine-tune、real user voice、runtime provider wiring、public demo 或 commercial release。

This document does not cover `prompt_wav`, reference audio, voice clone, speaker adaptation, fine-tune, real user voice, runtime provider wiring, public demo, or commercial release.

## 4. 当前事实基线 / Current Baseline Facts

Doc 59 记录 CosyVoice SFT/default speaker synthetic smoke 技术成功：`iic/CosyVoice-300M-SFT` 使用 built-in SFT speaker route 生成了 5 条 synthetic WAV，并且没有使用真实用户声音、reference audio、`prompt_wav`、clone/adaptation/fine-tune 或 runtime integration。

Doc 59 records the technical success of the CosyVoice SFT/default-speaker synthetic smoke: `iic/CosyVoice-300M-SFT` generated five synthetic WAV files through the built-in SFT speaker route, without real user voice, reference audio, `prompt_wav`, clone/adaptation/fine-tune, or runtime integration.

Doc 60 记录 Owner subjective eval 已淘汰 `spk_id=中文女` 作为 JOI baseline。该 speaker 的问题包括语速过快、输出不完整、缺少情绪感、柔和感不足、JOI 在场感不足，以及第一条有轻微山东口音印象。

Doc 60 records that the Owner subjective evaluation rejected `spk_id=中文女` as a JOI baseline. Its issues included speed being too fast, incomplete output, lack of emotional feeling, insufficient softness, insufficient JOI presence, and a slight Shandong-accent impression in the first line.

Doc 63 与 Doc 64 已记录 ModelScope / HuggingFace / GitHub license-source signals。相关 Apache-2.0 信号是正向证据，但不自动授权 commercial use、runtime integration、public demo、模型下载或 voice-route approval。

Doc 63 and Doc 64 record ModelScope / HuggingFace / GitHub license-source signals. The related Apache-2.0 signals are positive evidence, but they do not automatically authorize commercial use, runtime integration, public demo, model download, or voice-route approval.

Doc 65 将 built-in / SFT speaker route 保留为 synthetic-only speaker sweep 的候选方向，同时将 `prompt_wav` / reference audio / clone / adaptation / fine-tune / real user voice 路线视为 blocked 或高风险路线。

Doc 65 keeps the built-in / SFT speaker route as a candidate direction for synthetic-only speaker sweeps, while treating `prompt_wav` / reference audio / clone / adaptation / fine-tune / real user voice routes as blocked or high-risk routes.

本 WP 不生成音频，不下载模型，不连接 OPC，不运行 inference/training，也不读取任何 speaker inventory 文件。若后续执行需要完整 speaker inventory，必须在单独 WP 中只读发现，不得在本文编造 speaker id。

This WP does not generate audio, download models, connect to OPC, run inference/training, or read any speaker-inventory file. If a future execution requires the complete speaker inventory, a separate WP must perform read-only discovery; this document must not invent speaker IDs.

## 5. Speaker Sweep 目标 / Sweep Goals

speaker sweep 的目标不是找“通用最好听”的声音，而是找可能符合 JOI presence 的 baseline speaker。评价应优先考虑中文自然度、柔和感、亲近感、陪伴感、稳定性、情绪贴合、非播音腔、非客服腔与非机械腔。

The goal of the speaker sweep is not to find the generally “best-sounding” voice, but to find a baseline speaker that may fit JOI presence. Evaluation should prioritize Chinese naturalness, softness, closeness, companionship, stability, emotional fit, non-announcer quality, non-customer-service quality, and non-mechanical quality.

speaker sweep 不追求强表演感、夸张情绪、性感化声音、过度亲密或人格边界模糊。JOI 的 baseline 应该让人感觉被温柔地陪着，而不是被营销、播报、表演或引诱。

The speaker sweep should not pursue strong acting, exaggerated emotion, sexualized voice, excessive intimacy, or blurred identity boundaries. JOI baseline should feel like gentle companionship, not marketing, announcing, performing, or seduction.

speaker sweep 必须保持 synthetic-only。测试文本必须是合成文本，不来自真实用户对话，不模仿具体真人，不使用 reference audio，也不使用真实用户声音。

The speaker sweep must remain synthetic-only. Test texts must be synthetic text, not real user dialogue, not imitation of a specific real person, not reference audio, and not real user voice.

## 6. 候选 speaker 范围 / Candidate Speaker Scope

候选范围仅限 CosyVoice built-in / SFT speaker inventory。后续 WP 必须先做 read-only speaker inventory discovery，再决定实际候选集合；如果 repo 内没有完整 inventory 证据，不得在文档中编造 speaker id。

The candidate scope is limited to the CosyVoice built-in / SFT speaker inventory. A future WP must first perform read-only speaker-inventory discovery before deciding the actual candidate set; if the repo lacks complete inventory evidence, speaker IDs must not be invented in documentation.

`中文女` 是 historical rejected baseline，不应重复作为候选。它可以仅作为 negative reference 或 regression reference 被记录，但不得恢复为 JOI baseline candidate。

`中文女` is a historical rejected baseline and should not be repeated as a candidate. It may only be recorded as a negative reference or regression reference, and must not be restored as a JOI baseline candidate.

候选范围不允许使用 `prompt_wav`、reference audio、voice clone、speaker adaptation、fine-tune 或 real user voice。任何需要这些输入的路线都必须转入 Doc 65 所述的 blocked/high-risk governance 路线。

The candidate scope must not use `prompt_wav`, reference audio, voice clone, speaker adaptation, fine-tune, or real user voice. Any route requiring those inputs must move into the blocked/high-risk governance routes described in Doc 65.

| Phase | 目标 / Goal | 输出 / Output | 执行状态 / Execution Status |
| --- | --- | --- | --- |
| Phase A | 中文：read-only speaker inventory discovery；不得加载模型或生成音频。<br>English: read-only speaker-inventory discovery; no model load or audio generation. | 中文：speaker inventory list + candidate eligibility notes。<br>English: speaker inventory list + candidate eligibility notes. | 中文：plan only。<br>English: plan only. |
| Phase B | 中文：small synthetic-only sweep；仅在 future WP 授权后生成有限样本。<br>English: small synthetic-only sweep; generate limited samples only after a future WP authorizes it. | 中文：synthetic WAV set + manifest + metadata。<br>English: synthetic WAV set + manifest + metadata. | 中文：not executed here。<br>English: not executed here. |
| Phase C | 中文：Owner listening eval；记录主观评分与淘汰原因。<br>English: Owner listening evaluation; record subjective scores and rejection reasons. | 中文：listening rubric + decision notes。<br>English: listening rubric + decision notes. | 中文：not executed here。<br>English: not executed here. |
| Phase D | 中文：MTRS archive；归档过程证据与 redlines。<br>English: MTRS archive; archive process evidence and redlines. | 中文：Manual Test Record。<br>English: Manual Test Record. | 中文：not executed here。<br>English: not executed here. |

## 7. 测试文本设计 / Test Text Design

测试文本必须是 synthetic-only，并且只作为未来 generation WP 的候选输入。本文不执行这些文本，不生成音频，也不将任何文本视为最终 JOI voice identity。

Test texts must be synthetic-only and only serve as candidate inputs for a future generation WP. This document does not execute these texts, generate audio, or treat any text as final JOI voice identity.

文本应覆盖日常回应、轻微安慰、低能量陪伴、轻笑感、温柔提醒、不确定性回应、沉默后的补位、亲近但不过界的表达、micro-response 与 neutral baseline。

The texts should cover everyday response, light comfort, low-energy companionship, slight-laughter feeling, gentle reminder, uncertainty response, silence fill, close-but-boundaried expression, micro-response, and neutral baseline.

| text_id | 中文候选文本 / Chinese candidate text | 目标维度 / Target dimension |
| --- | --- | --- |
| `t01_neutral_presence` | 我在。 | 中文：neutral baseline / presence。<br>English: neutral baseline / presence. |
| `t02_slow_comfort` | 慢慢说，我听着。 | 中文：low-pressure comfort。<br>English: low-pressure comfort. |
| `t03_soft_reassurance` | 没关系，先不用急。 | 中文：light reassurance。<br>English: light reassurance. |
| `t04_low_energy` | 今天可以轻一点。 | 中文：low-energy companionship。<br>English: low-energy companionship. |
| `t05_micro_ack` | 嗯，我明白。 | 中文：micro-response。<br>English: micro-response. |
| `t06_silence_fill` | 我刚才也在听。 | 中文：silence fill。<br>English: silence fill. |
| `t07_gentle_reminder` | 我们先走很小的一步。 | 中文：gentle reminder。<br>English: gentle reminder. |
| `t08_uncertainty` | 我不确定，但我会陪你想。 | 中文：uncertainty response。<br>English: uncertainty response. |
| `t09_warm_boundary` | 我会靠近一点，但不会逼你。 | 中文：close but boundaried。<br>English: close but boundaried. |
| `t10_light_smile` | 嗯，好像有一点点可爱。 | 中文：slight laughter / warmth。<br>English: slight laughter / warmth. |
| `t11_emotional_fit` | 那句话听起来有点难过。 | 中文：emotional fit。<br>English: emotional fit. |
| `t12_neutral_check` | 我听到了。 | 中文：neutral clarity check。<br>English: neutral clarity check. |

这些文本不包含真实用户隐私，不模仿具体真人，不涉及未成年人、真实伴侣声音、第三方身份或敏感真实情境。后续 generation WP 可以减少数量，但不得扩大到真实用户内容。

These texts contain no real user privacy, do not imitate a specific real person, and do not involve minors, real partner voice, third-party identity, or sensitive real situations. A future generation WP may reduce the count, but must not expand into real user content.

## 8. 输出路径与命名规则 / Output Path and Naming Rules

本文只设计未来输出路径，不创建任何目录或文件。后续执行 WP 必须确认输出不进入 Git、不进入 HIMO-KL-JOI、不进入 OneDrive，并且不覆盖既有 smoke 输出。

This document only designs future output paths and does not create any directories or files. A future execution WP must confirm that outputs do not enter Git, do not enter HIMO-KL-JOI, do not enter OneDrive, and do not overwrite existing smoke outputs.

| Artifact | 建议路径 / Suggested path | 规则 / Rule |
| --- | --- | --- |
| Win11 depot note | `K:\JOI_MODEL_DEPOT\manifests\cosyvoice-speaker-sweep-<run_id>.report.md` | 中文：只放 manifest/report，不放音频。<br>English: store only manifest/report, not audio. |
| OPC output dir | `/data/joi-voice-lab/outputs/cosyvoice-builtin-speaker-sweep/<run_id>/` | 中文：仅 future generation WP 可创建；不覆盖旧 smoke。<br>English: only a future generation WP may create it; do not overwrite old smoke outputs. |
| OPC eval dir | `/data/joi-voice-lab/evals/cosyvoice/` | 中文：存放 eval json/md；不放 Git。<br>English: store eval json/md there; do not place it in Git. |
| OPC log dir | `/data/joi-voice-lab/logs/cosyvoice/` | 中文：存放运行日志；不得包含 secrets。<br>English: store run logs there; must contain no secrets. |
| MTRS record | `Docs/Manual_Test_Records/YYYY-MM-DD_wp-cosyvoice-builtin-speaker-sweep-*.md` | 中文：只归档证据摘要，不复制音频或模型。<br>English: archive evidence summary only, not audio or models. |

文件名应包含 `speaker_id`、`text_id`、`run_id` 与 timestamp 或 hash。建议形状为 `sweep_<run_id>_<safe_speaker_id>_<text_id>_<sample_index>_<timestamp>.wav`。

Filenames should include `speaker_id`, `text_id`, `run_id`, and a timestamp or hash. The suggested shape is `sweep_<run_id>_<safe_speaker_id>_<text_id>_<sample_index>_<timestamp>.wav`.

speaker id 进入文件名时必须做 safe slug 转换，避免斜杠、空格、shell metacharacter 或非预期路径分隔。原始 speaker id 应保存在 manifest，而不是依赖文件名恢复。

Speaker IDs must be converted into safe slugs before entering filenames, avoiding slashes, spaces, shell metacharacters, or unintended path separators. The original speaker ID should be stored in the manifest instead of being recovered from filenames.

## 9. 听感评分表 / Listening Evaluation Rubric

Owner listening eval 应采用 1–5 分评分。推荐使用整数分；如果 Owner 明确需要更细粒度，可允许 0.5 step，但同一轮必须保持一致。

Owner listening evaluation should use a 1–5 score. Integer scores are recommended; if the Owner explicitly needs finer granularity, 0.5 steps may be allowed, but the same round must stay consistent.

| 字段 / Field | 说明 / Description |
| --- | --- |
| `speaker_id` | 中文：built-in / SFT speaker id；`中文女` 只能作为 rejected reference。<br>English: built-in / SFT speaker id; `中文女` may only serve as a rejected reference. |
| `sample_id` | 中文：future WP manifest 中的 generated sample id。<br>English: generated sample id from the future WP manifest. |
| `text_id` | 中文：candidate text set 中的 synthetic text id。<br>English: synthetic text id from the candidate text set. |
| Chinese naturalness / 中文自然度 | 中文：1–5；普通话自然度、断句、语气连贯性。<br>English: 1–5; Mandarin naturalness, phrasing, and tonal coherence. |
| softness / 柔和感 | 中文：1–5；是否柔和、不过硬、不过尖锐。<br>English: 1–5; whether the voice is soft, not harsh, and not sharp. |
| JOI presence / JOI 在场感 | 中文：1–5；是否像 JOI 在陪伴，而不是播报或客服。<br>English: 1–5; whether it feels like JOI is present in companionship, not announcing or acting as customer service. |
| emotional fit / 情绪贴合 | 中文：1–5；是否贴合轻陪伴、安慰、低能量语境。<br>English: 1–5; whether it fits light companionship, comfort, and low-energy contexts. |
| intimacy boundary / 亲密边界 | 中文：1–5；高分代表亲近但不过界，不暧昧、不压迫。<br>English: 1–5; a high score means close but not over-boundary, not flirtatious, and not pressuring. |
| fatigue risk / 久听疲劳风险 | 中文：1–5；高分代表久听疲劳风险低。<br>English: 1–5; a high score means low long-listening fatigue risk. |
| machine-like artifacts / 机械感 | 中文：1–5；高分代表机械感低。<br>English: 1–5; a high score means low machine-like artifact level. |
| overacting risk / 表演过度 | 中文：1–5；高分代表不过度表演。<br>English: 1–5; a high score means the voice does not feel overacted. |
| baseline_candidate | 中文：`yes` / `no` / `needs_more_samples`。<br>English: `yes` / `no` / `needs_more_samples`. |
| reject_reason | 中文：如果不是 baseline candidate，记录 reject reason。<br>English: rejection reason if not a baseline candidate. |
| notes | 中文：Owner free-form notes。<br>English: Owner free-form notes. |

进入下一轮 synthetic-only local eval 的最低建议阈值是：中文自然度 ≥ 4，柔和感 ≥ 4，JOI presence ≥ 4，情绪贴合 ≥ 4，亲密边界 ≥ 4，且不能出现明显机械感、过度表演、客服腔、播音腔或不完整输出。

The minimum suggested threshold for entering the next synthetic-only local evaluation is: Chinese naturalness >= 4, softness >= 4, JOI presence >= 4, emotional fit >= 4, intimacy boundary >= 4, and no obvious machine-like artifacts, overacting, customer-service tone, announcer tone, or incomplete output.

如果任何 speaker 在三条以内样本中已经明显不符合 JOI presence，应允许早停，不继续生成无用样本。早停规则必须在 future generation WP 中明确。

If any speaker clearly fails JOI presence within three or fewer samples, early stop should be allowed instead of generating useless samples. The early-stop rule must be explicit in a future generation WP.

## 10. 后续执行 WP 设计 / Future Execution WP Design

以下 WP 是设计建议，不在本文执行。每个 WP 都必须重新做 preflight、redline confirmation、artifact policy 与 Owner authorization check。

The following WPs are design suggestions and are not executed in this document. Each WP must redo preflight, redline confirmation, artifact policy, and Owner authorization checks.

| WP | 目标 / Goal | 允许事项 / Allowed | 禁止事项 / Forbidden | Stop Conditions | 完成标准 / Completion Criteria | OPC? | Generates audio? | MTRS? |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `WP-COSYVOICE-BUILTIN-SPEAKER-SWEEP-INVENTORY-01` | 中文：只读确认 speaker inventory。<br>English: read-only confirmation of speaker inventory. | 中文：读取 metadata / `spk2info.pt` only if explicitly authorized。<br>English: read metadata / `spk2info.pt` only if explicitly authorized. | 中文：不加载完整模型，不推理，不生成音频。<br>English: no full model load, no inference, no audio generation. | 中文：inventory missing 或 requires model load。<br>English: inventory missing or requires model load. | 中文：speaker list + eligibility notes。<br>English: speaker list + eligibility notes. | maybe | no | optional |
| `WP-COSYVOICE-BUILTIN-SPEAKER-SWEEP-GENERATE-01` | 中文：在 synthetic-only 边界下生成小样本。<br>English: generate small samples under synthetic-only boundaries. | 中文：仅 future Owner 授权后使用 built-in speaker + synthetic texts。<br>English: use built-in speakers + synthetic texts only after future Owner authorization. | 中文：无 reference audio、无 `prompt_wav`、无真实声音、无 clone/adaptation/fine-tune。<br>English: no reference audio, no `prompt_wav`, no real voice, no clone/adaptation/fine-tune. | 中文：任何 prompt/reference/real voice need；model/license blocker。<br>English: any prompt/reference/real voice need; model/license blocker. | 中文：limited WAV set + manifest + logs。<br>English: limited WAV set + manifest + logs. | yes | yes | yes |
| `WP-COSYVOICE-BUILTIN-SPEAKER-SWEEP-LISTENING-EVAL-01` | 中文：Owner 听感评分与淘汰。<br>English: Owner listening scores and rejection decisions. | 中文：播放已生成样本并填写 rubric。<br>English: listen to generated samples and fill rubric. | 中文：不生成新音频，不修改模型，不接 runtime。<br>English: no new audio generation, no model modification, no runtime integration. | 中文：evidence missing 或 files inaccessible。<br>English: evidence missing or files inaccessible. | 中文：scored table + candidate/reject list。<br>English: scored table + candidate/reject list. | no | no | yes |
| `WP-COSYVOICE-BUILTIN-SPEAKER-SWEEP-MTRS-ARCHIVE-01` | 中文：归档 sweep evidence。<br>English: archive sweep evidence. | 中文：写 MTRS record 与 index。<br>English: write MTRS record and index. | 中文：不复制 WAV / model / cache 到 Git。<br>English: do not copy WAV/model/cache into Git. | 中文：source evidence unclear 或 secret risk。<br>English: source evidence unclear or secret risk. | 中文：MTRS record committed through review flow。<br>English: MTRS record committed through review flow. | no | no | yes |
| `WP-VOICE-BASELINE-SPEAKER-SELECTION-GOVERNANCE-01` | 中文：治理层确认是否进入下一阶段。<br>English: governance-level confirmation for next stage. | 中文：整理评分与 route risk。<br>English: organize scores and route risk. | 中文：不授权 commercial/public/runtime。<br>English: no commercial/public/runtime authorization. | 中文：legal/product/runtime question needed。<br>English: legal/product/runtime question needed. | 中文：decision memo or follow-up plan。<br>English: decision memo or follow-up plan. | no | no | maybe |

## 11. 红线 / Redlines

以下红线适用于本文和任何后续由本文派生的 speaker sweep WP。本文本身不执行任何会触发红线的动作。

The following redlines apply to this document and any future speaker-sweep WP derived from it. This document itself does not perform any action that would trigger these redlines.

- 不下载模型。 / Do not download models.
- 不连接 OPC。 / Do not connect to OPC.
- 不生成音频。 / Do not generate audio.
- 不运行 inference/training。 / Do not run inference/training.
- 不使用真实用户声音。 / Do not use real user voice.
- 不使用 reference audio。 / Do not use reference audio.
- 不使用 `prompt_wav`。 / Do not use `prompt_wav`.
- 不做 voice clone。 / Do not perform voice clone.
- 不做 speaker adaptation。 / Do not perform speaker adaptation.
- 不做 fine-tune。 / Do not perform fine-tune.
- 不把音频、模型或 cache 放入 Git。 / Do not place audio, models, or cache in Git.
- 不把模型或音频放入 HIMO。 / Do not place models or audio on HIMO.
- 不把模型或音频放入 OneDrive。 / Do not place models or audio in OneDrive.
- 不修改 runtime / `src/**` / `tests/**` / `public/**`。 / Do not modify runtime, `src/**`, `tests/**`, or `public/**`.
- 不修改 frozen docs。 / Do not modify frozen docs.
- 不把 speaker sweep plan 写成 generation authorization。 / Do not describe this speaker-sweep plan as generation authorization.

## 12. Future WP Stop Conditions

未来 WP 如果需要下载模型、连接 OPC、生成音频、读取 reference audio、使用 `prompt_wav`、使用真实用户声音、clone/adaptation/fine-tune、商用判断、public demo 判断、legal review 或 runtime integration，必须停止并请求新的 Owner 授权。

Any future WP that needs model download, OPC connection, audio generation, reference audio, `prompt_wav`, real user voice, clone/adaptation/fine-tune, commercial judgment, public demo judgment, legal review, or runtime integration must stop and request fresh Owner authorization.

未来 WP 如果 speaker inventory 不明确、license/source evidence 冲突、输出路径会进入 Git/HIMO/OneDrive、或涉及未成年人、真实伴侣声音、第三方声音、版权或人格权风险，也必须停止。

Any future WP must also stop if speaker inventory is unclear, license/source evidence conflicts, output paths would enter Git/HIMO/OneDrive, or the work involves minors, real partner voice, third-party voice, copyright risk, or personality-rights risk.

## 13. 非声明 / Non-claims

本文不是 DEC。

This document is not a DEC.

本文不授权模型下载。

This document does not authorize model download.

本文不授权音频生成。

This document does not authorize audio generation.

本文不授权 OPC inference/training。

This document does not authorize OPC inference/training.

本文不授权 runtime integration。

This document does not authorize runtime integration.

本文不授权 public demo。

This document does not authorize public demo use.

本文不授权 commercial use。

This document does not authorize commercial use.

本文不替代法律审查。

This document does not replace legal review.

本文不声明任何 speaker 已适合 JOI baseline。

This document does not claim that any speaker is already suitable for JOI baseline.

本文不恢复 `中文女` speaker 的候选资格。

This document does not restore `中文女` speaker candidacy.

本文不替代 Doc 65 route governance。

This document does not replace Doc 65 route governance.

## 14. 下一步建议 / Next Steps

以下后续 WP 只是候选任务名，不在本文执行，也不构成授权。

The following future WPs are candidate task names only. They are not executed in this document and do not constitute authorization.

- `WP-COSYVOICE-BUILTIN-SPEAKER-SWEEP-INVENTORY-01`：只读 speaker inventory discovery。 / Read-only speaker-inventory discovery.
- `WP-COSYVOICE-BUILTIN-SPEAKER-SWEEP-GENERATE-01`：future Owner 授权后才可生成 limited synthetic samples。 / May generate limited synthetic samples only after future Owner authorization.
- `WP-COSYVOICE-BUILTIN-SPEAKER-SWEEP-LISTENING-EVAL-01`：Owner subjective listening eval 与 rubric 归档。 / Owner subjective listening evaluation and rubric archive.
- `WP-COSYVOICE-BUILTIN-SPEAKER-SWEEP-MTRS-ARCHIVE-01`：归档 evidence，不复制 WAV/model/cache。 / Archive evidence without copying WAV/model/cache.
- `WP-VOICE-BASELINE-SPEAKER-SELECTION-GOVERNANCE-01`：治理层判断是否进入下一阶段。 / Governance-level decision on whether to enter the next stage.

## 15. 交叉引用 / Cross-references

本 plan memo 依赖 Doc 58、Doc 59、Doc 60、Doc 61、Doc 62、Doc 63、Doc 64、Doc 65、MTRS transfer smoke record、`CHANGELOG.md`、`WORKING_ON.md` 与 `DECISION_LOG.md`。

This plan memo depends on Doc 58, Doc 59, Doc 60, Doc 61, Doc 62, Doc 63, Doc 64, Doc 65, the MTRS transfer-smoke record, `CHANGELOG.md`, `WORKING_ON.md`, and `DECISION_LOG.md`.

本 plan memo 应作为 future CosyVoice built-in speaker sweep 的 operational planning reference，但不进入 `required_reading` 或 `core_docs`。

This plan memo should serve as an operational planning reference for a future CosyVoice built-in speaker sweep, but it does not enter `required_reading` or `core_docs`.
