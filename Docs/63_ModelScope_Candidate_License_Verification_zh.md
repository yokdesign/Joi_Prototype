# 63_ModelScope_Candidate_License_Verification_zh.md

> 本文是 ModelScope / 魔搭候选模型的只读 license/source verification 记录。
>
> This document is a read-only license/source verification record for ModelScope candidate models.

## 1. 文档状态 / Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Status | Operational · License Verification Memo · Non-frozen |
| WP | `WP-MODEL-LICENSE-VERIFY-MODELSCOPE-CANDIDATES-01` |
| Baseline | `1598bbb` (`docs(models): add model candidate license review`) |
| Date | 2026-05-31 |
| Execution side | Win11 / Codex → SSH → HIMO-KL-JOI |
| Repo | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | docs-only · NOT DEC · NOT download authorization · NOT runtime authorization · NOT commercial-use approval |
| Canonical source | HIMO-KL-JOI canonical repo per `Docs/CURRENT_CONTEXT.md` |
| Frozen impact | none |
| Does NOT change | no `src/**`, no `tests/**`, no `public/**`, no runtime, no OPC, no model download, no model weights, no frozen docs, no `DECISION_LOG.md` |

## 2. 目的 / Purpose

本文对当前 JOI 项目中与 ModelScope / 魔搭相关的候选模型做只读 source/license verification。重点是 CosyVoice 相关候选在当前阶段是否只能作为实验候选，以及是否必须禁止进入商用、公开发布、roadshow/public demo 或 runtime integration。

This document performs read-only source and license verification for ModelScope-related candidates in the current JOI project. The focus is whether CosyVoice-related candidates can only remain experimental at this stage, and whether they must be blocked from commercial use, public release, roadshow/public demo use, or runtime integration.

本文只核验公开 metadata，不下载模型，不批准商用，也不授权 runtime integration。

This document verifies public metadata only. It does not download models, does not approve commercial use, and does not authorize runtime integration.

## 3. 适用范围 / Applicable Scope

本 WP 只覆盖公开页面和 repo 内文档证据：ModelScope / 魔搭页面、HuggingFace mirror 或 parallel public model card、GitHub / 原厂 repo 的 README、LICENSE、model card 或 release notes，以及 JOI repo 内已有的 Doc 58 / Doc 59 / Doc 60 / Doc 61 / Doc 62。

This WP covers only public pages and in-repo documentary evidence: ModelScope pages, HuggingFace mirrors or parallel public model cards, GitHub or original-vendor README/LICENSE/model-card/release-note pages, and existing JOI documents Doc 58, Doc 59, Doc 60, Doc 61, and Doc 62.

本 WP 不覆盖模型权重、dataset、checkpoint、audio/media 文件、archive 下载、OPC 运行、inference/training、voice clone、speaker adaptation、fine-tune 或 runtime provider wiring。

This WP does not cover model weights, datasets, checkpoints, audio/media files, archive downloads, OPC execution, inference/training, voice cloning, speaker adaptation, fine-tuning, or runtime provider wiring.

## 4. 当前事实基线 / Current Baseline Facts

| 事实 / Fact | 记录 / Record |
| --- | --- |
| Doc 59 | 中文：`iic/CosyVoice-300M-SFT` SFT/default speaker synthetic smoke 技术成功；生成 5 个 synthetic WAV；不等于 license 通过。<br>English: `iic/CosyVoice-300M-SFT` SFT/default-speaker synthetic smoke was technically successful and generated five synthetic WAV files; this does not mean license approval. |
| Doc 60 | 中文：Owner subjective eval rejected `spk_id=中文女` as JOI Voice baseline candidate。<br>English: The Owner subjective evaluation rejected `spk_id=中文女` as a JOI Voice baseline candidate. |
| Doc 62 | 中文：ModelScope license 缺失、空字段或不可确认时，视为授权不明确；不得写成可商用。<br>English: Missing, empty, or unconfirmed ModelScope license fields are treated as unclear authorization and must not be written as commercially allowed. |
| Win11 model depot | `K:\JOI_MODEL_DEPOT` |
| OPC model root | `/data/joi-voice-lab/models` |
| HIMO-KL-JOI | 中文：只做 SSH Bastion / Control Plane / JOI Runtime / Debug Console；不存放大模型。<br>English: Acts only as SSH Bastion / Control Plane / JOI Runtime / Debug Console; it does not store large models. |
| 本 WP / This WP | 中文：不下载模型，不连接 OPC，不运行 inference/training。<br>English: Does not download models, connect to OPC, or run inference/training. |

这些事实来自 repo 内正式文档与 MTRS 归档记录。网络可达、下载成功、传输成功，都不等同于 license 许可、商用许可或 runtime integration 许可。

These facts come from formal in-repo documents and the MTRS archive record. Network reachability, successful download, and successful transfer do not equal license permission, commercial permission, or runtime integration permission.

## 5. 只读核验方法 / Read-only Verification Method

实际使用的方法是 repo 内 docs review、ModelScope page metadata read、HuggingFace model card / file-list read、GitHub original repo README / LICENSE read。所有操作都是只读核验。

The actual methods used were in-repo documentation review, ModelScope page metadata reading, HuggingFace model-card/file-list reading, and GitHub original-repo README/LICENSE reading. All actions were read-only verification.

本 WP 未调用 `snapshot_download`，未下载模型文件，未运行 `hf download`，未使用 token/login，未连接 OPC。

This WP did not call `snapshot_download`, did not download model files, did not run `hf download`, did not use token/login, and did not connect to OPC.

外部只读 URL / External read-only URLs:

| Source | URL | Observation |
| --- | --- | --- |
| ModelScope SFT page | `https://www.modelscope.cn/models/iic/CosyVoice-300M-SFT` | 中文：页面可达；本次可提取内容不足以稳定确认 license field。Doc 59 既有记录为 empty ModelScope license field。<br>English: The page was reachable; extractable content in this WP was not sufficient to stably confirm the license field. Doc 59 already recorded an empty ModelScope license field. |
| ModelScope CosyVoice2 page | `https://www.modelscope.cn/models/iic/CosyVoice2-0.5B` | 中文：页面可达；仍需以 original / HF / GitHub 交叉确认。<br>English: The page was reachable; it still requires cross-checking against original, HF, and GitHub sources. |
| HuggingFace SFT mirror/card | `https://huggingface.co/FunAudioLLM/CosyVoice-300M-SFT` | 中文：页面显示 `License: apache-2.0`，并列出 SFT model files；未下载。<br>English: The page shows `License: apache-2.0` and lists SFT model files; nothing was downloaded. |
| HuggingFace CosyVoice2 card | `https://huggingface.co/FunAudioLLM/CosyVoice2-0.5B` | 中文：页面显示 `License: apache-2.0`；示例包含 `zero_shot_prompt.wav` / prompt route；未下载。<br>English: The page shows `License: apache-2.0`; examples include `zero_shot_prompt.wav` / prompt routes; nothing was downloaded. |
| GitHub original repo | `https://github.com/FunAudioLLM/CosyVoice` | 中文：repo license 显示 Apache-2.0；README 包含 ModelScope / HuggingFace download examples，但本 WP 未执行。<br>English: The repository license shows Apache-2.0; the README includes ModelScope / HuggingFace download examples, but this WP did not execute them. |
| GitHub LICENSE | `https://github.com/FunAudioLLM/CosyVoice/blob/main/LICENSE` | 中文：Apache License 2.0 text；代码/仓库层 license signal，不自动等于 JOI commercial/runtime approval。<br>English: Apache License 2.0 text; this is a code/repository-level license signal and does not automatically equal JOI commercial or runtime approval. |

## 6. License 判断枚举 / License Judgment Enum

本文严格使用以下枚举：`verified_allow`、`verified_restrictive`、`missing`、`conflicting`、`needs_external_verification`、`blocked`。

This document strictly uses these enum values: `verified_allow`, `verified_restrictive`, `missing`, `conflicting`, `needs_external_verification`, and `blocked`.

如果无法确认，必须写 `needs_external_verification` 或 `missing`，不得写“可商用”。

If verification cannot be completed, the status must be `needs_external_verification` or `missing`; it must not be written as commercially allowed.

## 7. 候选清单 / Candidate List

### 7.1 `iic/CosyVoice-300M-SFT`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `modelscope-iic-cosyvoice-300m-sft` |
| model_name | `iic/CosyVoice-300M-SFT` |
| task_type | Chinese TTS / SFT default speaker route |
| source_platform | ModelScope / 魔搭 |
| ModelScope page / repo id | `iic/CosyVoice-300M-SFT` |
| original_repo | `https://github.com/FunAudioLLM/CosyVoice` |
| mirror_repo | `https://huggingface.co/FunAudioLLM/CosyVoice-300M-SFT` |
| README observed | 中文：yes，通过 ModelScope / HuggingFace / GitHub public pages；未下载。<br>English: yes, via ModelScope / HuggingFace / GitHub public pages; no download. |
| LICENSE observed | 中文：GitHub repo license: Apache-2.0；HuggingFace card: `apache-2.0`；ModelScope field 本 WP 未稳定提取，Doc 59 observed empty field。<br>English: GitHub repo license: Apache-2.0; HuggingFace card: `apache-2.0`; the ModelScope field was not stably extracted in this WP, and Doc 59 observed an empty field. |
| model card license field observed | 中文：HuggingFace: `apache-2.0`；ModelScope: not confirmed from extractable page content。<br>English: HuggingFace: `apache-2.0`; ModelScope: not confirmed from extractable page content. |
| license_verification_status | `needs_external_verification` |
| commercial_use_allowed | unclear; not approved for JOI |
| redistribution_allowed | unclear for JOI model-weight redistribution; needs legal/Owner review |
| finetune_allowed | unclear for JOI use; not authorized here |
| gated_model | 中文：未从公开页面观察到 gated/login requirement。<br>English: no gated/login requirement observed from public pages. |
| model_size_estimate if visible without download | 中文：HuggingFace file list indicates multi-GB model artifacts；future download WP must check exact operational size。<br>English: the HuggingFace file list indicates multi-GB model artifacts; a future download WP must check exact operational size. |
| download_authorization_level | `Metadata/license review only` |
| JOI recommendation | 中文：保留为 experimental metadata candidate only；不是 runtime candidate，不是 commercial/public candidate。<br>English: keep as an experimental metadata candidate only; not a runtime candidate and not a commercial/public candidate. |
| risk_level | 中文：high，因为 license/source 仍需 Owner/legal review，且当前 voice quality candidate failed。<br>English: high, because license/source still needs Owner/legal review and the current voice-quality candidate failed. |
| evidence_refs | Doc 59, Doc 60, Doc 61, Doc 62, public ModelScope/HF/GitHub pages |
| open_questions | 中文：ModelScope page 是否存在稳定 explicit license field？哪个 original repo/release governs model weights？model weights、examples 与 generated output 是否同属同一可用权限？<br>English: Does the ModelScope page expose a stable explicit license field? Which original repo/release governs the model weights? Do model weights, examples, and generated outputs share the same usable permission scope? |

结论：该候选已有技术 smoke evidence，但 license/source verification 仍不足以进入商用、公开发布或 runtime integration。后续即使继续实验，也必须另开 WP。

Conclusion: This candidate has technical smoke evidence, but license/source verification remains insufficient for commercial use, public release, or runtime integration. Any further experiment still requires a separate WP.

### 7.2 `CosyVoice-300M-SFT / spk_id=中文女`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `cosyvoice-300m-sft-speaker-zh-female` |
| model_name | `CosyVoice-300M-SFT / spk_id=中文女` |
| task_type | SFT speaker candidate |
| source_platform | ModelScope model speaker inventory |
| ModelScope page / repo id | `iic/CosyVoice-300M-SFT` |
| original_repo | `https://github.com/FunAudioLLM/CosyVoice` |
| mirror_repo | `https://huggingface.co/FunAudioLLM/CosyVoice-300M-SFT` |
| README observed | 中文：yes，同 7.1 model-level evidence。<br>English: yes, same model-level evidence as 7.1. |
| LICENSE observed | 中文：same model-level evidence as 7.1。<br>English: same model-level evidence as 7.1. |
| model card license field observed | 中文：same as 7.1；未观察到 speaker-level separate license field。<br>English: same as 7.1; no separate speaker-level license field was observed. |
| license_verification_status | `needs_external_verification` |
| commercial_use_allowed | unclear; not approved for JOI |
| redistribution_allowed | unclear |
| finetune_allowed | unclear; not authorized |
| gated_model | 中文：未从公开页面观察到 gated/login requirement。<br>English: no gated/login requirement observed for public page access. |
| model_size_estimate if visible without download | 中文：same underlying model；no download performed。<br>English: same underlying model; no download was performed. |
| download_authorization_level | `No download` for this speaker as JOI baseline; `Metadata/license review only` for model-level audit |
| JOI recommendation | rejected as JOI Voice baseline candidate |
| risk_level | blocked for JOI baseline quality; high for license/commercial use |
| evidence_refs | Doc 59 smoke record; Doc 60 subjective listening eval |
| open_questions | 中文：当前 speaker baseline decision 无开放问题；该 speaker 已被拒绝。<br>English: no open question remains for the current speaker baseline decision; this speaker is rejected. |

结论：`中文女` 的产品听感已被淘汰。即使后续 license 复核通过，也不应把该 speaker 推为 JOI baseline。

Conclusion: The product listening result for `中文女` has already failed. Even if a later license review improves, this speaker should not be promoted as the JOI baseline.

### 7.3 `iic/CosyVoice2-0.5B`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `modelscope-iic-cosyvoice2-0-5b` |
| model_name | `iic/CosyVoice2-0.5B` |
| task_type | TTS / zero-shot / cross-lingual / instruct-capable route per public examples |
| source_platform | ModelScope / 魔搭 |
| ModelScope page / repo id | `iic/CosyVoice2-0.5B` |
| original_repo | `https://github.com/FunAudioLLM/CosyVoice` |
| mirror_repo | `https://huggingface.co/FunAudioLLM/CosyVoice2-0.5B` |
| README observed | 中文：yes，通过公开页面；未下载。<br>English: yes, via public pages; no download. |
| LICENSE observed | 中文：GitHub repo license: Apache-2.0；HuggingFace card: `apache-2.0`；ModelScope-specific field still needs direct Owner/legal confirmation。<br>English: GitHub repo license: Apache-2.0; HuggingFace card: `apache-2.0`; the ModelScope-specific field still needs direct Owner/legal confirmation. |
| model card license field observed | 中文：HuggingFace: `apache-2.0`；ModelScope: not treated as sufficient alone in this WP。<br>English: HuggingFace: `apache-2.0`; ModelScope is not treated as sufficient by itself in this WP. |
| license_verification_status | `needs_external_verification` |
| commercial_use_allowed | unclear; not approved for JOI |
| redistribution_allowed | unclear for JOI redistribution |
| finetune_allowed | unclear; not authorized here |
| gated_model | 中文：未从 public metadata pages 观察到 gated/login requirement。<br>English: no gated/login requirement observed from public metadata pages. |
| model_size_estimate if visible without download | 中文：public page indicates large model artifacts；exact size must be bounded before any future download WP。<br>English: public pages indicate large model artifacts; exact size must be bounded before any future download WP. |
| download_authorization_level | `Metadata/license review only` |
| JOI recommendation | 中文：保留为 governance-sensitive candidate；若 prompt/reference audio is required，no-reference JOI route remains blocked。<br>English: keep as a governance-sensitive candidate; if prompt/reference audio is required, the no-reference JOI route remains blocked. |
| risk_level | high, because voice-mode governance and prompt/reference audio boundary are unresolved |
| evidence_refs | Doc 60 notes CosyVoice2-0.5B still blocked for no-reference smoke due `prompt_wav` requirement; public HF/GitHub pages |
| open_questions | 中文：是否存在不使用 real user voice、reference audio、prompt_wav、clone、adaptation 或 fine-tune 的 JOI-safe route？哪个 license governs weights and generated output？<br>English: Is there a JOI-safe route that avoids real user voice, reference audio, prompt_wav, cloning, adaptation, or fine-tuning? Which license governs weights and generated output? |

结论：CosyVoice2 具有技术探索价值，但当前 no-reference JOI 路线受到 prompt/reference audio governance 阻塞。本文不批准下载、runtime 或 public demo。

Conclusion: CosyVoice2 may be technically worth exploring, but the current no-reference JOI route is blocked by prompt/reference-audio governance. This document does not approve download, runtime use, or public demo use.

### 7.4 `CosyVoice` GitHub repository / codebase

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `github-funaudiollm-cosyvoice-codebase` |
| model_name | `FunAudioLLM/CosyVoice` |
| task_type | upstream code / examples / model family reference |
| source_platform | GitHub |
| ModelScope page / repo id | n/a |
| original_repo | `https://github.com/FunAudioLLM/CosyVoice` |
| mirror_repo | ModelScope / HuggingFace model repos are related publication channels |
| README observed | yes |
| LICENSE observed | Apache License 2.0 in GitHub repo |
| model card license field observed | n/a for code repo |
| license_verification_status | `verified_allow` for code license only; not model-weight commercial approval |
| commercial_use_allowed | not approved for JOI; code license alone is insufficient for model/use-case approval |
| redistribution_allowed | unclear for model weights; code license does not settle model artifacts |
| finetune_allowed | not authorized here |
| gated_model | n/a |
| model_size_estimate if visible without download | n/a |
| download_authorization_level | `Metadata/license review only` |
| JOI recommendation | use as source-of-truth reference for docs/license comparison only |
| risk_level | medium for docs reference; high if used to justify model weights without separate review |
| evidence_refs | GitHub README / LICENSE |
| open_questions | 中文：所有 ModelScope/HuggingFace model weights 与 demos 是否共享同一可用 license scope for JOI target use。<br>English: whether all ModelScope/HuggingFace model weights and demos share the same usable license scope for JOI target use. |

结论：GitHub repo 的 Apache-2.0 是代码/仓库层面的重要正向信号，但不能单独作为 JOI 使用模型权重、生成音频、商用发布或 runtime integration 的批准依据。

Conclusion: The GitHub repository's Apache-2.0 license is an important positive signal at the code/repository layer, but by itself it cannot approve JOI use of model weights, generated audio, commercial release, or runtime integration.

## 8. License 判断规则 / License Judgment Rules

- ModelScope 页面缺失或不可提取的 license 字段，不能转换成 `verified_allow`。 / A missing or non-extractable ModelScope license field does not become `verified_allow`.
- HuggingFace `apache-2.0` 与 GitHub Apache-2.0 是强正向信号，但 JOI 的商用、公开发布或 runtime 使用仍需要 Owner/legal review。 / HuggingFace `apache-2.0` and GitHub Apache-2.0 are strong positive signals, but JOI still needs Owner/legal review for commercial, public, or runtime use.
- 代码 license 与模型权重 license 不能被合并成同一个假设。 / Code license and model-weight license must not be collapsed into one assumption.
- speaker quality 的淘汰独立于 license 状态；即使后续 license review 改善，`中文女` 仍然是 rejected。 / A speaker-quality rejection is independent of license status; `中文女` remains rejected even if later license review improves.
- reference audio 或 prompt_wav 需求是独立于 source license 的 voice-governance blocker。 / Reference-audio or prompt_wav requirements are voice-governance blockers independent of source license.
- 任何 gated、token 或 login 需求都会让候选进入 `blocked`，直到 Owner 明确批准访问路径。 / Any gated, token, or login requirement moves the candidate to `blocked` until Owner explicitly approves the access path.

## 9. 初步结论 / Preliminary Findings

`iic/CosyVoice-300M-SFT` 仍只能作为技术实验候选。它不是 runtime candidate，也不是 commercial/public candidate。

`iic/CosyVoice-300M-SFT` remains a technical experiment candidate only. It is not a runtime candidate and not a commercial/public candidate.

`CosyVoice-300M-SFT / spk_id=中文女` 已根据 Owner subjective listening evaluation 被拒绝为 JOI baseline。

`CosyVoice-300M-SFT / spk_id=中文女` has been rejected as a JOI baseline based on the Owner subjective listening evaluation.

`iic/CosyVoice2-0.5B` 仍是 governance-sensitive candidate，因为公开推理路线可能涉及 `prompt_wav` / reference audio；no-reference JOI use 尚未清除红线。

`iic/CosyVoice2-0.5B` remains a governance-sensitive candidate because public inference routes may involve `prompt_wav` / reference audio; no-reference JOI use has not cleared the redlines.

`sshleifer/tiny-gpt2` 不是 ModelScope 候选，也不是 JOI runtime candidate；它仍然只是 pipeline smoke evidence。

`sshleifer/tiny-gpt2` is not a ModelScope candidate and not a JOI runtime candidate; it remains pipeline smoke evidence only.

候选评估必须拆分四个轴：license/source、speaker quality、prompt/reference-audio requirement、runtime integration authority。

Candidate evaluation must separate four axes: license/source, speaker quality, prompt/reference-audio requirement, and runtime integration authority.

任何从 `Metadata/license review only` 进入 `Experimental local download` 的动作，都必须由新的 Owner-approved WP 授权。

Any movement from `Metadata/license review only` to `Experimental local download` must be authorized by a new Owner-approved WP.

## 10. 红线 / Redlines

- 不下载模型。 / Do not download models.
- 不连接 OPC。 / Do not connect to OPC.
- 不运行 inference / training。 / Do not run inference or training.
- 不写 token / secret / password。 / Do not write tokens, secrets, or passwords.
- 不读取、复制或输出 private key。 / Do not read, copy, or output private keys.
- 不把模型权重、cache、generated media 或 intermediate artifacts 放入 Git。 / Do not put model weights, cache, generated media, or intermediate artifacts into Git.
- 不把模型放入 HIMO-KL-JOI。 / Do not place models on HIMO-KL-JOI.
- 不把模型放入 OneDrive 或临时 unborn repo。 / Do not place models in OneDrive or the temporary unborn repo.
- 不修改 runtime / `src/**` / `tests/**` / `public/**`。 / Do not modify runtime, `src/**`, `tests/**`, or `public/**`.
- 不修改 frozen docs (`Docs/00_*` 到 `Docs/26_*`)。 / Do not modify frozen docs (`Docs/00_*` through `Docs/26_*`).
- 不把未验证 license 写成可商用。 / Do not describe an unverified license as commercially allowed.
- 不直接编辑 Google Drive mirror。 / Do not directly edit the Google Drive mirror.
- 不触碰 Walla WEM untracked report。 / Do not touch the Walla WEM untracked report.

## 11. Future WP Stop Conditions

- license 缺失或字段为空。 / Stop if the license is missing or empty.
- ModelScope mirror 找不到 original repo。 / Stop if a ModelScope mirror cannot be traced to the original repo.
- 原始 repo license 与 model card 冲突。 / Stop if the original repo license conflicts with the model card.
- gated model 需要 token / login / approval。 / Stop if a gated model requires token, login, or approval.
- 需要下载真实模型，但 WP 未授权。 / Stop if real model download is needed but not authorized by the WP.
- 需要使用 reference audio / prompt_wav / speaker adaptation / voice clone。 / Stop if reference audio, prompt_wav, speaker adaptation, or voice clone is needed.
- 需要商用判断、公开发布判断或法律解释。 / Stop if commercial judgment, public-release judgment, or legal interpretation is needed.
- 需要 runtime integration、provider wiring、endpoint/schema/WebSocket change。 / Stop if runtime integration, provider wiring, endpoint/schema change, or WebSocket change is needed.
- 需要 legal review。 / Stop if legal review is required.

## 12. 非声明 / Non-claims

- 本文不是 DEC。 / This document is not a DEC.
- 本文不授权下载任何模型。 / This document does not authorize downloading any model.
- 本文不授权商用、公开发布、roadshow/public demo use。 / This document does not authorize commercial use, public release, or roadshow/public demo use.
- 本文不授权 runtime integration。 / This document does not authorize runtime integration.
- 本文不替代法律审查。 / This document does not replace legal review.
- 本文不声明任何候选模型已经适合 JOI 正式使用。 / This document does not claim that any candidate model is ready for formal JOI use.
- 本文不替代 Doc 62。 / This document does not replace Doc 62.
- 本文不修改 `required_reading` / `core_docs`。 / This document does not modify `required_reading` or `core_docs`.
- 本文不授权 OPC / model depot 操作。 / This document does not authorize OPC or model-depot operations.
- 本文不修改 MTRS、Doc 61、Doc 62 的治理边界。 / This document does not change the governance boundaries of MTRS, Doc 61, or Doc 62.

## 13. 下一步建议 / Next Steps

- `WP-MODEL-LICENSE-VERIFY-HF-CANDIDATES-01`：对 HuggingFace 候选只读核验 license、model card、file list 与 original repo。 / Read-only verification of license, model card, file list, and original repo for HuggingFace candidates.
- `WP-MODEL-COSYVOICE-REFERENCE-ROUTE-GOVERNANCE-01`：独立治理 `prompt_wav`、reference audio、voice clone、speaker adaptation、real user voice redlines。 / Separate governance for `prompt_wav`, reference audio, voice clone, speaker adaptation, and real-user-voice redlines.
- `WP-MODEL-DOWNLOAD-EXPERIMENTAL-CANDIDATE-01`：仅在 license/source/size/path 都通过后，对单个明确候选做 Win11 depot experimental local download。 / Experimental local download to the Win11 depot for one explicit candidate only after license, source, size, and path checks pass.
- `WP-VOICE-SPEAKER-CANDIDATE-SUBJECTIVE-EVAL-02`：若未来只使用 built-in SFT/default speaker route，继续进行 synthetic-only speaker sweep listening eval，不使用 reference audio。 / If the future path uses only the built-in SFT/default-speaker route, continue synthetic-only speaker-sweep listening evaluation without reference audio.

## 14. 交叉引用 / Cross-references

- `Docs/58_JOI_Voice_Synthetic_Micro_Response_Asset_Plan.md`
- `Docs/59_WP-VOICE-OPC-05D_CosyVoice_SFT_Eval_Record_zh.md`
- `Docs/60_WP-VOICE-OPC-05E_CosyVoice_SFT_Subjective_Listening_Eval_zh.md`
- `Docs/61_Win11_Model_Depot_OPC_Offline_Runtime_Runbook_zh.md`
- `Docs/62_Model_Candidate_and_License_Review_zh.md`
- `https://www.modelscope.cn/models/iic/CosyVoice-300M-SFT`
- `https://www.modelscope.cn/models/iic/CosyVoice2-0.5B`
- `https://huggingface.co/FunAudioLLM/CosyVoice-300M-SFT`
- `https://huggingface.co/FunAudioLLM/CosyVoice2-0.5B`
- `https://github.com/FunAudioLLM/CosyVoice`
- `https://github.com/FunAudioLLM/CosyVoice/blob/main/LICENSE`
