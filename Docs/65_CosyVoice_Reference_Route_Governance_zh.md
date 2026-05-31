# 65_CosyVoice_Reference_Route_Governance_zh.md

> 本文是 CosyVoice / CosyVoice2 voice-route governance memo，用于在任何真实模型下载、OPC 实验、speaker sweep 或 runtime 接入之前，锁定 JOI voice route 的边界。

> This document is a CosyVoice / CosyVoice2 voice-route governance memo. It locks JOI voice-route boundaries before any real model download, OPC experiment, speaker sweep, or runtime integration.

## 1. 文档状态 / Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Status | Operational · Voice Route Governance Memo · Non-frozen |
| WP | WP-MODEL-COSYVOICE-REFERENCE-ROUTE-GOVERNANCE-01 |
| Baseline | `87f770d` (`docs(models): verify HuggingFace candidate licenses`) |
| Date | 2026-05-31 |
| Execution side | Win11 / Codex -> SSH -> HIMO-KL-JOI |
| Repo | `/home/agent/Joi_Prototype` |
| Decision class | docs-only · NOT DEC · NOT download authorization · NOT runtime authorization · NOT commercial-use approval |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Frozen impact | none; no `Docs/00_*` to `Docs/26_*` changes |
| Does NOT change | no `src/**`, no `tests/**`, no `public/**`, no runtime, no OPC, no model download, no inference/training, no generated audio, no model weights, no frozen docs, no `DECISION_LOG.md` |

本文是治理备忘录，不是执行记录。它只把已经进入 repo 的 Voice Lab、Model Depot、ModelScope 与 HuggingFace 证据整理成 voice-route boundary，不新增外部事实，也不授权任何实验执行。

This is a governance memo, not an execution record. It only organizes evidence already present in the repo from Voice Lab, Model Depot, ModelScope, and HuggingFace records into voice-route boundaries; it does not add external facts or authorize any experiment.

## 2. 目的 / Purpose

本文用于明确 CosyVoice / CosyVoice2 在 JOI 项目中的语音路线治理边界，特别是 built-in speaker / SFT speaker、reference audio、`prompt_wav`、voice clone、speaker adaptation、fine-tune 与 real user voice 之间的区别。

This document clarifies voice-route governance boundaries for CosyVoice / CosyVoice2 in the JOI project, especially the differences among built-in speaker / SFT speaker, reference audio, `prompt_wav`, voice clone, speaker adaptation, fine-tune, and real user voice.

本文不下载模型，不生成音频，不连接 OPC，不运行 inference/training，不授权 runtime integration，不批准 public demo，也不批准 commercial use。

This document does not download models, generate audio, connect to OPC, run inference/training, authorize runtime integration, approve public demos, or approve commercial use.

## 3. 适用范围 / Applicable Scope

本文覆盖 CosyVoice-300M-SFT built-in / SFT speaker route、CosyVoice2 prompt_wav / reference route、synthetic-only speaker sweep、micro-response asset planning，以及未来 experimental download / OPC offline experiment 的前置治理判断。

This document covers the CosyVoice-300M-SFT built-in / SFT speaker route, the CosyVoice2 prompt_wav / reference route, synthetic-only speaker sweeps, micro-response asset planning, and pre-governance checks for future experimental downloads or OPC offline experiments.

本文不覆盖真实用户声音采集，不覆盖 voice clone 实施，不覆盖 speaker adaptation 或 fine-tune 实施，不覆盖 runtime provider wiring，也不覆盖任何法律意见或商业发布结论。

This document does not cover real user voice collection, voice-clone implementation, speaker-adaptation or fine-tune implementation, runtime provider wiring, legal advice, or commercial-release conclusions.

## 4. 当前事实基线 / Current Baseline Facts

Doc 59 记录了 CosyVoice SFT/default speaker synthetic smoke 的技术成功：`iic/CosyVoice-300M-SFT` 使用内置 SFT speaker inventory，在 OPC voice-lab 输出了 5 个 synthetic WAV；该记录同时明确 no real user voice、no reference audio、no `prompt_wav`、no clone/adaptation/fine-tune、no runtime integration。

Doc 59 records the technical success of the CosyVoice SFT/default-speaker synthetic smoke: `iic/CosyVoice-300M-SFT` used a built-in SFT speaker inventory and produced five synthetic WAV files under OPC voice-lab storage; the record also states no real user voice, no reference audio, no `prompt_wav`, no clone/adaptation/fine-tune, and no runtime integration.

Doc 60 记录了 Owner subjective eval：`CosyVoice-300M-SFT / spk_id=中文女` 在 JOI baseline 候选上失败，中文自然度、柔和感、JOI 在场感与情绪贴合评分均不足，必须淘汰该 speaker 作为 JOI baseline。

Doc 60 records the Owner subjective evaluation: `CosyVoice-300M-SFT / spk_id=中文女` failed as a JOI baseline candidate, with insufficient scores for Chinese naturalness, softness, JOI presence, and emotional fit; this speaker must be rejected as a JOI baseline.

Doc 58 记录 micro-response asset plan 是 synthetic-only planning。它不授权音频生成、不授权 runtime integration、不使用真实用户声音、不使用 reference audio，也不把任何 voice asset 放入正式 runtime。

Doc 58 records the micro-response asset plan as synthetic-only planning. It does not authorize audio generation, runtime integration, real user voice, reference audio, or placing any voice asset into the formal runtime.

Doc 63 记录 ModelScope / CosyVoice candidates 的只读 license/source verification。ModelScope license/source evidence 仍需 Owner/legal review，且 ModelScope 可达或页面可读不等于 download authorization、commercial approval 或 runtime authorization。

Doc 63 records read-only license/source verification for ModelScope / CosyVoice candidates. ModelScope license/source evidence still requires Owner/legal review, and ModelScope reachability or readable pages do not equal download authorization, commercial approval, or runtime authorization.

Doc 64 记录 HuggingFace / GitHub Apache-2.0 是 CosyVoice candidates 的强正向信号，但该信号不自动授权下载、商用、runtime、public demo 或 voice-route approval。

Doc 64 records HuggingFace / GitHub Apache-2.0 as a strong positive signal for CosyVoice candidates, but that signal does not automatically authorize download, commercial use, runtime use, public demo use, or voice-route approval.

Doc 61 记录 Win11 Model Depot、WSL2、HIMO-KL-JOI bastion 与 OPC offline runtime 的模型链路 runbook。该 runbook 说明链路已具备流程记录，但每个真实模型下载、传输与 OPC 实验仍需要单独 Owner kickoff。

Doc 61 records the model pipeline runbook for Win11 Model Depot, WSL2, HIMO-KL-JOI bastion, and OPC offline runtime. The runbook documents the process, but each real model download, transfer, and OPC experiment still requires a separate Owner kickoff.

本 WP 不连接 OPC，不下载模型，不生成音频，不运行 inference/training，不修改 runtime，也不修改 frozen docs。

This WP does not connect to OPC, download models, generate audio, run inference/training, modify runtime, or modify frozen docs.

## 5. 路线分类 / Route Taxonomy

本文把 CosyVoice 相关语音路线分为七类。分类的目的不是授权执行，而是让后续 WP 在开始前能明确数据输入、reference dependency、clone/adaptation risk、training risk 与 stop condition。

This document divides CosyVoice-related voice routes into seven categories. The purpose is not to authorize execution, but to let future WPs identify data input, reference dependency, clone/adaptation risk, training risk, and stop conditions before starting.

| Route | 路线 / Route | 当前治理定位 / Current governance posture |
| --- | --- | --- |
| Route A | built-in / SFT speaker route | 中文：可保留为 metadata-level synthetic-only 方向；不等于 runtime 或 download 授权。<br>English: may remain a metadata-level synthetic-only direction; not runtime or download authorization. |
| Route B | synthetic-only speaker sweep | 中文：可作为后续 plan candidate，但必须单独授权生成音频。<br>English: may be a future plan candidate, but audio generation requires separate authorization. |
| Route C | prompt_wav / reference-audio route | 中文：高风险；no-reference JOI route 当前 blocked。<br>English: high risk; the no-reference JOI route is currently blocked. |
| Route D | voice clone / speaker adaptation route | 中文：高风险；默认 blocked，除非未来 DEC/Owner/legal route 明确授权。<br>English: high risk; blocked by default unless a future DEC/Owner/legal route explicitly authorizes it. |
| Route E | fine-tune route | 中文：高风险；默认 blocked，涉及训练、数据来源与权利审查。<br>English: high risk; blocked by default because it involves training, data-source review, and rights review. |
| Route F | real user voice route | 中文：最高风险；默认 blocked，涉及 consent、privacy、personality rights 与 safety。<br>English: highest risk; blocked by default because it involves consent, privacy, personality rights, and safety. |
| Route G | micro-response synthetic asset route | 中文：只能保持 synthetic-only plan，不能使用 reference voice 或真实用户声音。<br>English: must remain a synthetic-only plan and cannot use reference voice or real user voice. |

## 6. 路线字段 / Per-route Fields

每条路线在后续 WP 中至少必须记录以下字段：`route_id`、`route_name`、`input_data_required`、`real_user_voice_required`、`reference_audio_required`、`prompt_wav_required`、`clone_or_adaptation_risk`、`training_or_finetune_required`、`current_project_evidence`、`current_authorization_level`、`JOI recommendation`、`risk_level`、`required_future_wp`、`stop_conditions` 与 `notes`。

Every route in a future WP must record at least these fields: `route_id`, `route_name`, `input_data_required`, `real_user_voice_required`, `reference_audio_required`, `prompt_wav_required`, `clone_or_adaptation_risk`, `training_or_finetune_required`, `current_project_evidence`, `current_authorization_level`, `JOI recommendation`, `risk_level`, `required_future_wp`, `stop_conditions`, and `notes`.

| Field | Route A: built-in / SFT speaker route |
| --- | --- |
| route_id | `Route A` |
| route_name | built-in / SFT speaker route |
| input_data_required | synthetic text + built-in `spk_id` |
| real_user_voice_required | no |
| reference_audio_required | no |
| prompt_wav_required | no |
| clone_or_adaptation_risk | low if limited to built-in speakers; speaker identity fit remains product risk |
| training_or_finetune_required | no |
| current_project_evidence | 中文：Doc 59 技术 smoke 通过；Doc 60 淘汰 `中文女` 作为 JOI baseline。<br>English: Doc 59 technical smoke passed; Doc 60 rejected `中文女` as JOI baseline. |
| current_authorization_level | `Metadata only` for this memo; previous completed smoke remains historical evidence only |
| JOI recommendation | 中文：保留为 synthetic-only candidate direction，但必须重新选择 speaker，且不能把 `中文女` 恢复为 baseline。<br>English: keep as a synthetic-only candidate direction, but select a different speaker and do not restore `中文女` as baseline. |
| risk_level | medium |
| required_future_wp | `WP-COSYVOICE-BUILTIN-SPEAKER-SWEEP-PLAN-01` before any new generation |
| stop_conditions | 中文：任何 prompt/reference audio、真实用户声音或 runtime integration 请求。<br>English: any prompt/reference audio request, real user voice, or runtime integration request. |
| notes | 中文：Apache-2.0 signal 不消除 voice-fit 或 route-governance review。<br>English: Apache-2.0 signal does not remove voice-fit or route-governance review. |

| Field | Route B: synthetic-only speaker sweep |
| --- | --- |
| route_id | `Route B` |
| route_name | synthetic-only speaker sweep |
| input_data_required | synthetic short text; built-in speaker IDs |
| real_user_voice_required | no |
| reference_audio_required | no |
| prompt_wav_required | no |
| clone_or_adaptation_risk | low if no reference input is used |
| training_or_finetune_required | no |
| current_project_evidence | 中文：Doc 60 在 `中文女` 淘汰后建议 speaker sweep；既有 plan evidence 存在，但本文不执行。<br>English: Doc 60 recommends speaker sweep after `中文女` rejection; prior plan evidence exists, but this memo does not execute it. |
| current_authorization_level | `Synthetic-only plan` |
| JOI recommendation | 中文：可作为下一步候选计划，但必须在单独 WP 中限制数量、输出目录、redlines 与 Owner listening eval。<br>English: may be a next-step candidate plan, but a separate WP must limit count, output directory, redlines, and Owner listening evaluation. |
| risk_level | medium |
| required_future_wp | `WP-VOICE-SPEAKER-CANDIDATE-SUBJECTIVE-EVAL-02` or sweep-specific implementation WP |
| stop_conditions | 中文：任何 reference audio、`prompt_wav`、真实声音、clone、adaptation、fine-tune 或 runtime wiring 请求。<br>English: any reference audio, `prompt_wav`, real voice, clone, adaptation, fine-tune, or runtime wiring request. |
| notes | 中文：该路线仍会生成音频，因此必须有显式 generation authorization。<br>English: this route still generates audio and therefore requires explicit generation authorization. |

| Field | Route C: prompt_wav / reference-audio route |
| --- | --- |
| route_id | `Route C` |
| route_name | prompt_wav / reference-audio route |
| input_data_required | prompt wav or reference audio |
| real_user_voice_required | possible; depends on source of reference audio |
| reference_audio_required | yes |
| prompt_wav_required | yes or likely for relevant public examples |
| clone_or_adaptation_risk | high |
| training_or_finetune_required | no training may be required, but adaptation-like identity risk remains |
| current_project_evidence | 中文：Doc 64 记录 CosyVoice2 public README examples 包含 prompt/reference routes；Doc 59/60 的 no-reference SFT path 未使用该路线。<br>English: Doc 64 notes that CosyVoice2 public README examples include prompt/reference routes; the Doc 59/60 no-reference SFT path did not use this route. |
| current_authorization_level | `Blocked` for no-reference JOI route |
| JOI recommendation | 中文：默认不进入 JOI 实验，除非未来专门治理 WP 处理 reference source、consent、rights 与 identity risk。<br>English: do not enter JOI experiments by default unless a future dedicated governance WP handles reference source, consent, rights, and identity risk. |
| risk_level | high |
| required_future_wp | `WP-COSYVOICE-REFERENCE-AUDIO-REDLINE-DECISION-01` |
| stop_conditions | 中文：任何读取、上传、使用或派生真实用户声音/第三方声音的请求。<br>English: any request to read, upload, use, or derive from real user voice or third-party voice. |
| notes | 中文：license approval 与 reference-audio governance 是两个独立问题。<br>English: license approval and reference-audio governance are separate concerns. |

| Field | Route D: voice clone / speaker adaptation route |
| --- | --- |
| route_id | `Route D` |
| route_name | voice clone / speaker adaptation route |
| input_data_required | target speaker audio or speaker identity material |
| real_user_voice_required | likely or possible |
| reference_audio_required | likely yes |
| prompt_wav_required | possible |
| clone_or_adaptation_risk | very high |
| training_or_finetune_required | may or may not be required, depending on method |
| current_project_evidence | 中文：当前没有 JOI authorization；既有 Voice Lab 工作明确避开 clone/adaptation。<br>English: no current JOI authorization exists; prior Voice Lab work explicitly avoided clone/adaptation. |
| current_authorization_level | `Blocked` |
| JOI recommendation | 中文：不要作为当前 JOI baseline 路线推进；必须先有 DEC/Owner/legal review。<br>English: do not advance this as the current JOI baseline route; it first requires DEC/Owner/legal review. |
| risk_level | very high |
| required_future_wp | `WP-VOICE-LEGAL-RISK-REVIEW-PREP-01` before any technical plan |
| stop_conditions | 中文：任何 clone、impersonation、第三方声音、伴侣声音、未成年人声音或 rights 不明来源。<br>English: any clone, impersonation, third-party voice, partner voice, minor voice, or unclear-rights source. |
| notes | 中文：本文不授权 exploratory implementation。<br>English: this memo does not authorize exploratory implementation. |

| Field | Route E: fine-tune route |
| --- | --- |
| route_id | `Route E` |
| route_name | fine-tune route |
| input_data_required | training dataset, target voice material, labels, or adaptation corpus |
| real_user_voice_required | possible |
| reference_audio_required | possible |
| prompt_wav_required | not necessarily, but dataset risk remains |
| clone_or_adaptation_risk | high to very high |
| training_or_finetune_required | yes |
| current_project_evidence | 中文：当前 repo records 中没有 training authorization。<br>English: no training authorization exists in current repo records. |
| current_authorization_level | `Blocked` |
| JOI recommendation | 中文：不得进入当前 voice baseline workstream；任何 fine-tune 必须先做 dataset rights、license、privacy、safety 与 compute governance。<br>English: must not enter the current voice baseline workstream; any fine-tune first requires dataset-rights, license, privacy, safety, and compute governance. |
| risk_level | very high |
| required_future_wp | separate DEC or Owner-approved governance WP before any implementation |
| stop_conditions | 中文：任何 dataset collection、real voice ingestion、training run 或 OPC training request。<br>English: any dataset collection, real voice ingestion, training run, or OPC training request. |
| notes | 中文：Apache-2.0 code/model signals 不批准 training dataset。<br>English: Apache-2.0 code/model signals do not approve a training dataset. |

| Field | Route F: real user voice route |
| --- | --- |
| route_id | `Route F` |
| route_name | real user voice route |
| input_data_required | real user audio, voice sample, or derived voice features |
| real_user_voice_required | yes |
| reference_audio_required | likely yes |
| prompt_wav_required | possible |
| clone_or_adaptation_risk | very high |
| training_or_finetune_required | possible |
| current_project_evidence | 中文：当前 repo redlines 多次禁止 real user voice 与 reference audio use。<br>English: current repo redlines repeatedly prohibit real user voice and reference audio use. |
| current_authorization_level | `Blocked` |
| JOI recommendation | 中文：当前阶段完全禁止；不得把真实用户声音用于 CosyVoice route exploration。<br>English: fully prohibited at the current stage; real user voice must not be used for CosyVoice route exploration. |
| risk_level | highest |
| required_future_wp | Owner/legal/privacy review before any technical task |
| stop_conditions | 中文：任何 consent handling、未成年人声音、亲密伴侣声音、第三方声音、copyright 或 personality-rights risk。<br>English: any need for consent handling, minor voice, intimate partner voice, third-party voice, or copyright/personality-rights risk. |
| notes | 中文：该路线不属于当前 synthetic-only voice-lab scope。<br>English: this route is outside current synthetic-only voice-lab scope. |

| Field | Route G: micro-response synthetic asset route |
| --- | --- |
| route_id | `Route G` |
| route_name | micro-response synthetic asset route |
| input_data_required | synthetic micro-response lines and design metadata |
| real_user_voice_required | no |
| reference_audio_required | no |
| prompt_wav_required | no |
| clone_or_adaptation_risk | low if synthetic-only and built-in voice only; product-fit risk remains |
| training_or_finetune_required | no |
| current_project_evidence | 中文：Doc 58 建立 synthetic-only micro-response asset planning，且不授权 runtime。<br>English: Doc 58 establishes synthetic-only micro-response asset planning and no runtime authorization. |
| current_authorization_level | `Synthetic-only plan` |
| JOI recommendation | 中文：保持 planning route；任何 audio generation、asset selection 或 runtime use 都必须另开 WP。<br>English: keep as a planning route; any audio generation, asset selection, or runtime use requires a separate WP. |
| risk_level | medium |
| required_future_wp | micro-response generation/eval WP with explicit synthetic-only redlines |
| stop_conditions | 中文：任何 reference voice、real voice、runtime integration 或 public demo request。<br>English: any reference voice, real voice, runtime integration, or public demo request. |
| notes | 中文：synthetic text design 可作为 planning；audio generation 不由本文授权。<br>English: synthetic text design is allowed as planning; audio generation is not authorized by this memo. |

## 7. 初步治理判断 / Preliminary Governance Findings

`中文女` speaker 已被 Owner subjective eval 淘汰，不再作为 JOI Voice baseline 候选。后续 speaker sweep 不应恢复它作为 baseline，也不应把一次技术成功误写成产品通过。

The `中文女` speaker has been rejected by the Owner subjective evaluation and is no longer a JOI Voice baseline candidate. Future speaker sweeps should not restore it as baseline and should not describe one technical success as product approval.

built-in / SFT speaker route 可以保留为 synthetic-only speaker sweep 的候选方向，但这不等于已批准模型下载、音频生成、OPC 实验、runtime integration、public demo 或 commercial use。

The built-in / SFT speaker route may remain a candidate direction for synthetic-only speaker sweeps, but this does not equal approval for model download, audio generation, OPC experiments, runtime integration, public demo, or commercial use.

如果 CosyVoice2 路线依赖 `prompt_wav` 或 reference audio，则 no-reference JOI route 当前 blocked。任何 prompt/reference 路线都必须先处理 source、consent、rights、identity 与 safety 风险。

If the CosyVoice2 route depends on `prompt_wav` or reference audio, the no-reference JOI route is currently blocked. Any prompt/reference route must first handle source, consent, rights, identity, and safety risks.

reference audio、`prompt_wav`、real user voice、voice clone、speaker adaptation 与 fine-tune 都必须作为高风险路线处理，不得因为模型 license 信号较好而降级。

Reference audio, `prompt_wav`, real user voice, voice clone, speaker adaptation, and fine-tune must all be treated as high-risk routes and must not be downgraded merely because model-license signals are positive.

micro-response asset route 必须保持 synthetic-only。它可以规划短句、情绪意图与评估字段，但不得使用真实用户声音、reference voice、clone/adaptation 或 runtime 接入。

The micro-response asset route must remain synthetic-only. It may plan short lines, emotional intent, and evaluation fields, but must not use real user voice, reference voice, clone/adaptation, or runtime integration.

Apache-2.0 license signal 是 source/license 层面的正向信号，但它不消除 voice governance risk，也不自动批准 JOI voice identity、public demo、commercial use 或 runtime route。

The Apache-2.0 license signal is a positive source/license-layer signal, but it does not remove voice-governance risk and does not automatically approve JOI voice identity, public demo, commercial use, or runtime routes.

## 8. 路线授权等级 / Route Authorization Levels

以下等级只定义语言，不授权执行。任何等级提升都需要 Owner 单独 kickoff，并且可能需要 DEC、legal review、runtime design、MTRS evidence 或 model-depot workflow。

The following levels define terminology only and do not authorize execution. Any level upgrade requires a separate Owner kickoff and may require a DEC, legal review, runtime design, MTRS evidence, or model-depot workflow.

| Level | 含义 / Meaning |
| --- | --- |
| `Blocked` | 中文：当前不得推进；触发 stop condition 或红线。<br>English: must not proceed now; a stop condition or redline is triggered. |
| `Metadata only` | 中文：只允许 repo/public metadata 只读整理。<br>English: only read-only repo/public metadata organization is allowed. |
| `Synthetic-only plan` | 中文：只允许 synthetic text / plan，不生成音频。<br>English: only synthetic text / planning is allowed; no audio generation. |
| `Synthetic-only local eval candidate` | 中文：可在单独 WP 中生成少量 synthetic audio 并做本地评估。<br>English: may generate limited synthetic audio and local evaluation only in a separate WP. |
| `OPC offline experiment candidate` | 中文：可在单独 WP 中走 OPC offline experiment，但仍不等于 runtime 或 public approval。<br>English: may go through an OPC offline experiment in a separate WP, but still not runtime or public approval. |
| `Runtime design candidate` | 中文：只允许设计 runtime 接入方案，不代表实现。<br>English: only allows designing a runtime integration approach, not implementing it. |
| `Public demo candidate` | 中文：需要 Owner/legal/product review；本文不授权。<br>English: requires Owner/legal/product review; this document does not authorize it. |
| `Commercial candidate` | 中文：需要 Owner/legal/commercial review；本文不授权。<br>English: requires Owner/legal/commercial review; this document does not authorize it. |

## 9. 红线 / Redlines

以下红线适用于后续 CosyVoice / CosyVoice2 voice-route WP。任何一条被触发，都必须 HARD STOP 并回到 Owner 决策。

The following redlines apply to future CosyVoice / CosyVoice2 voice-route WPs. If any one is triggered, the WP must HARD STOP and return to Owner decision.

- 不使用真实用户声音。 / Do not use real user voice.
- 不使用用户上传 reference audio。 / Do not use user-uploaded reference audio.
- 不使用未授权 `prompt_wav`。 / Do not use unauthorized `prompt_wav`.
- 不做 voice clone。 / Do not perform voice clone.
- 不做 speaker adaptation。 / Do not perform speaker adaptation.
- 不做 fine-tune。 / Do not perform fine-tune.
- 不生成新音频。 / Do not generate new audio.
- 不下载模型。 / Do not download models.
- 不连接 OPC。 / Do not connect to OPC.
- 不运行 inference/training。 / Do not run inference/training.
- 不写 token。 / Do not write tokens.
- 不复制 private key。 / Do not copy private keys.
- 不把模型或音频放入 Git。 / Do not place models or audio in Git.
- 不把模型放入 HIMO。 / Do not place models on HIMO.
- 不把模型放入 OneDrive。 / Do not place models in OneDrive.
- 不修改 runtime / `src/**` / `tests/**` / `public/**`。 / Do not modify runtime, `src/**`, `tests/**`, or `public/**`.
- 不修改 frozen docs。 / Do not modify frozen docs.
- 不把 license 正向信号写成 voice route approval。 / Do not describe positive license signals as voice-route approval.

## 10. Future WP Stop Conditions

未来 WP 如果需要 reference audio、`prompt_wav`、真实用户声音、speaker adaptation、voice clone、fine-tune、音频生成、OPC 连接、模型下载、commercial judgment、public demo judgment、legal review、runtime provider wiring，必须停止并重新请求 Owner 授权。

Any future WP that needs reference audio, `prompt_wav`, real user voice, speaker adaptation, voice clone, fine-tune, audio generation, OPC connection, model download, commercial judgment, public demo judgment, legal review, or runtime provider wiring must stop and request fresh Owner authorization.

未来 WP 如果涉及未成年人声音、真实伴侣声音、第三方声音、版权风险、人格权风险、consent 不明或来源不明的 audio sample，也必须停止。

Any future WP that involves a minor's voice, real partner voice, third-party voice, copyright risk, personality-rights risk, unclear consent, or an unclear-source audio sample must also stop.

## 11. 非声明 / Non-claims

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

本文不声明任何 CosyVoice route 已适合 JOI 正式使用。

This document does not claim that any CosyVoice route is already suitable for formal JOI use.

本文不替代 Doc 63 / Doc 64 license review。

This document does not replace Doc 63 / Doc 64 license review.

## 12. 下一步建议 / Next Steps

以下后续 WP 只是候选任务名，不在本文中执行，也不构成授权。

The following future WPs are candidate task names only. They are not executed in this document and do not constitute authorization.

- `WP-VOICE-SPEAKER-CANDIDATE-SUBJECTIVE-EVAL-02`：用于 Owner listening eval 归档，不生成未授权音频。 / For archiving Owner listening evaluation, without generating unauthorized audio.
- `WP-MODEL-DOWNLOAD-EXPERIMENTAL-CANDIDATE-01`：用于单独审查某一模型是否可进入 experimental download。 / For separately reviewing whether one model may enter experimental download.
- `WP-COSYVOICE-BUILTIN-SPEAKER-SWEEP-PLAN-01`：用于 plan-only 设计 built-in speaker sweep，不执行 inference。 / For plan-only design of a built-in speaker sweep, without running inference.
- `WP-COSYVOICE-REFERENCE-AUDIO-REDLINE-DECISION-01`：用于专门处理 reference audio / `prompt_wav` redline，不执行技术实验。 / For specifically handling the reference audio / `prompt_wav` redline, without technical experiments.
- `WP-VOICE-LEGAL-RISK-REVIEW-PREP-01`：用于准备 legal / rights / consent 风险清单，不作法律结论。 / For preparing a legal / rights / consent risk checklist, without making legal conclusions.

## 13. 交叉引用 / Cross-references

本备忘录依赖以下 repo 内证据：Doc 58、Doc 59、Doc 60、Doc 61、Doc 62、Doc 63、Doc 64、`CHANGELOG.md`、`WORKING_ON.md` 与 `DECISION_LOG.md`。

This memo depends on the following in-repo evidence: Doc 58, Doc 59, Doc 60, Doc 61, Doc 62, Doc 63, Doc 64, `CHANGELOG.md`, `WORKING_ON.md`, and `DECISION_LOG.md`.

本备忘录应作为后续 CosyVoice route planning 的 operational reference，但不进入 `required_reading` 或 `core_docs`。

This memo should serve as an operational reference for later CosyVoice route planning, but it does not enter `required_reading` or `core_docs`.
