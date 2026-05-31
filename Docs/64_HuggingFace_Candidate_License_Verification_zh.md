# 64_HuggingFace_Candidate_License_Verification_zh.md

> 本文是 HuggingFace 候选模型的只读 license / source / file-list verification 记录。
>
> This document is a read-only license, source, and file-list verification record for HuggingFace candidate models.

## 1. 文档状态 / Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Status | Operational · License Verification Memo · Non-frozen |
| WP | `WP-MODEL-LICENSE-VERIFY-HF-CANDIDATES-01` |
| Baseline | `2c62deb` (`docs(governance): codify bilingual body paragraph rule`) |
| Date | 2026-05-31 |
| Execution side | Win11 / Codex → SSH → HIMO-KL-JOI |
| Repo | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | docs-only · NOT DEC · NOT download authorization · NOT runtime authorization · NOT commercial-use approval |
| Canonical source | HIMO-KL-JOI canonical repo per `Docs/CURRENT_CONTEXT.md` |
| Frozen impact | none |
| Does NOT change | no `src/**`, no `tests/**`, no `public/**`, no runtime, no OPC, no model download, no model weights, no frozen docs, no `DECISION_LOG.md` |

## 2. 目的 / Purpose

本文对当前 JOI 项目中与 HuggingFace 相关的候选模型做只读 license、model card、file list 与 original repo verification。重点是 FunAudioLLM / CosyVoice 相关 HuggingFace model cards 是否足以支持后续 metadata-only、experimental download 或 OPC offline experiment 的分级判断。

This document performs read-only license, model-card, file-list, and original-repository verification for HuggingFace-related candidates in the current JOI project. The focus is whether FunAudioLLM / CosyVoice HuggingFace model cards provide enough evidence to support later tiered decisions for metadata-only review, experimental download, or OPC offline experiments.

本文不下载模型，不登录 HuggingFace，不写 token，不连接 OPC，不批准商用，不授权 runtime integration。

This document does not download models, does not log in to HuggingFace, does not write tokens, does not connect to OPC, does not approve commercial use, and does not authorize runtime integration.

## 3. 适用范围 / Applicable Scope

本 WP 只覆盖公开 metadata 与 repo 内证据：HuggingFace model card、HuggingFace public API metadata、HuggingFace file list metadata、GitHub / original repo README 与 LICENSE，以及 JOI repo 内已有的 Doc 58 / Doc 59 / Doc 60 / Doc 61 / Doc 62 / Doc 63。

This WP covers only public metadata and in-repo evidence: HuggingFace model cards, HuggingFace public API metadata, HuggingFace file-list metadata, GitHub or original-repository README and LICENSE pages, and existing JOI documents Doc 58, Doc 59, Doc 60, Doc 61, Doc 62, and Doc 63.

本 WP 不覆盖模型权重下载、dataset、checkpoint 下载、audio/media 文件下载、OPC 运行、inference/training、voice clone、speaker adaptation、fine-tune 或 runtime provider wiring。

This WP does not cover model-weight downloads, dataset downloads, checkpoint downloads, audio/media file downloads, OPC execution, inference/training, voice cloning, speaker adaptation, fine-tuning, or runtime provider wiring.

## 4. 当前事实基线 / Current Baseline Facts

| 事实 / Fact | 记录 / Record |
| --- | --- |
| Doc 59 | 中文：`iic/CosyVoice-300M-SFT` SFT/default speaker synthetic smoke 技术成功；生成 5 个 synthetic WAV；这不等于 license 通过。<br>English: `iic/CosyVoice-300M-SFT` SFT/default-speaker synthetic smoke was technically successful and generated five synthetic WAV files; this does not mean license approval. |
| Doc 60 | 中文：Owner subjective eval 已拒绝 `spk_id=中文女` 作为 JOI Voice baseline candidate。<br>English: The Owner subjective evaluation rejected `spk_id=中文女` as a JOI Voice baseline candidate. |
| Doc 62 | 中文：模型准入字段与下载授权等级已经建立；无 license 或 license 不明时不得写成可商用。<br>English: Model admission fields and download authorization levels have been established; missing or unclear license evidence must not be described as commercially allowed. |
| Doc 63 | 中文：ModelScope / CosyVoice license/source 只读核验已完成；即使 HuggingFace / GitHub 出现 Apache-2.0 正向信号，JOI 仍保守要求 Owner/legal review。<br>English: ModelScope / CosyVoice license/source read-only verification has been completed; even where HuggingFace / GitHub show Apache-2.0 positive signals, JOI still conservatively requires Owner/legal review. |
| Win11 model depot | `K:\JOI_MODEL_DEPOT` |
| OPC model root | `/data/joi-voice-lab/models` |
| HuggingFace network note | 中文：Win11 / WSL2 曾需 v2rayN temporary proxy 才能稳定访问 HuggingFace；本 WP 的 repo 文档落地发生在 HIMO-KL-JOI。<br>English: Win11 / WSL2 previously required a v2rayN temporary proxy for stable HuggingFace access; this WP lands only repo documentation on HIMO-KL-JOI. |
| 本 WP / This WP | 中文：不下载模型，不连接 OPC，不运行 inference/training。<br>English: Does not download models, connect to OPC, or run inference/training. |

这些事实来自 repo 内正式文档、MTRS 归档记录与本 WP 的只读公开 metadata 检查。网络可达、metadata 可见、README 出现下载示例，都不等于 JOI download authorization、commercial approval 或 runtime integration authorization。

These facts come from formal in-repo documents, the MTRS archive record, and this WP's read-only public metadata checks. Network reachability, metadata visibility, and README download examples do not equal JOI download authorization, commercial approval, or runtime integration authorization.

## 5. 只读核验方法 / Read-only Verification Method

实际使用的方法是 repo 内 docs review、HuggingFace public API metadata read、HuggingFace model-card README read、HuggingFace file-list metadata read、GitHub original repo README / LICENSE read。所有操作都是只读 metadata/license verification。

The actual methods used were in-repo documentation review, HuggingFace public API metadata reading, HuggingFace model-card README reading, HuggingFace file-list metadata reading, and GitHub original-repository README/LICENSE reading. All actions were read-only metadata/license verification.

本 WP 未运行 `hf download`，未调用 `snapshot_download`，未执行 git-lfs clone，未下载模型文件，未使用 token/login，未连接 OPC。

This WP did not run `hf download`, did not call `snapshot_download`, did not perform a git-lfs clone, did not download model files, did not use token/login, and did not connect to OPC.

外部只读 URL / External read-only URLs:

| Source | URL | Observation |
| --- | --- | --- |
| HuggingFace SFT API | `https://huggingface.co/api/models/FunAudioLLM/CosyVoice-300M-SFT?blobs=true` | 中文：public API 可达；`cardData.license=apache-2.0`；`gated=false`；file list metadata 可见；未下载文件。<br>English: The public API was reachable; `cardData.license=apache-2.0`; `gated=false`; file-list metadata was visible; no file was downloaded. |
| HuggingFace CosyVoice2 API | `https://huggingface.co/api/models/FunAudioLLM/CosyVoice2-0.5B?blobs=true` | 中文：public API 可达；`cardData.license=apache-2.0`；`gated=false`；file list metadata 可见；未下载文件。<br>English: The public API was reachable; `cardData.license=apache-2.0`; `gated=false`; file-list metadata was visible; no file was downloaded. |
| HuggingFace tiny GPT-2 API | `https://huggingface.co/api/models/sshleifer/tiny-gpt2?blobs=true` | 中文：public API 可达；`gated=false`；未观察到 license field；file list metadata 可见；未下载文件。<br>English: The public API was reachable; `gated=false`; no license field was observed; file-list metadata was visible; no file was downloaded. |
| HuggingFace SFT README | `https://huggingface.co/FunAudioLLM/CosyVoice-300M-SFT/raw/main/README.md` | 中文：front matter 显示 `license: apache-2.0`；README 包含 `snapshot_download` 示例；本 WP 未执行。<br>English: The front matter shows `license: apache-2.0`; the README contains `snapshot_download` examples; this WP did not execute them. |
| HuggingFace CosyVoice2 README | `https://huggingface.co/FunAudioLLM/CosyVoice2-0.5B/raw/main/README.md` | 中文：front matter 显示 `license: apache-2.0`；示例包含 `zero_shot_prompt.wav` / prompt route；本 WP 未执行。<br>English: The front matter shows `license: apache-2.0`; examples include `zero_shot_prompt.wav` / prompt routes; this WP did not execute them. |
| GitHub original repo API | `https://api.github.com/repos/FunAudioLLM/CosyVoice` | 中文：repo license metadata 显示 Apache-2.0；代码/仓库层 license signal 不自动等于模型权重或 JOI use-case approval。<br>English: Repository license metadata shows Apache-2.0; this code/repository-level license signal does not automatically equal model-weight approval or JOI use-case approval. |
| GitHub LICENSE | `https://raw.githubusercontent.com/FunAudioLLM/CosyVoice/main/LICENSE` | 中文：Apache License 2.0 text；本 WP 只读前缀验证，未复制完整 license。<br>English: Apache License 2.0 text; this WP verified the prefix read-only and did not copy the full license. |

## 6. License 判断枚举 / License Judgment Enum

本文严格使用以下枚举：`verified_allow`、`verified_restrictive`、`missing`、`conflicting`、`needs_external_verification`、`blocked`。

This document strictly uses these enum values: `verified_allow`, `verified_restrictive`, `missing`, `conflicting`, `needs_external_verification`, and `blocked`.

如果无法确认，必须写 `needs_external_verification` 或 `missing`，不得写“可商用”。

If verification cannot be completed, the status must be `needs_external_verification` or `missing`; it must not be written as commercially allowed.

## 7. 候选清单 / Candidate List

### 7.1 `FunAudioLLM/CosyVoice-300M-SFT`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `hf-funaudiollm-cosyvoice-300m-sft` |
| model_name | `FunAudioLLM/CosyVoice-300M-SFT` |
| task_type | Chinese / multilingual TTS, SFT default speaker route |
| source_platform | HuggingFace |
| HuggingFace model id / URL | `FunAudioLLM/CosyVoice-300M-SFT` / `https://huggingface.co/FunAudioLLM/CosyVoice-300M-SFT` |
| original_repo | `https://github.com/FunAudioLLM/CosyVoice` |
| mirror_or_parallel_repo | 中文：ModelScope parallel repo `iic/CosyVoice-300M-SFT`；HuggingFace card links CosyVoice family resources。<br>English: ModelScope parallel repo `iic/CosyVoice-300M-SFT`; the HuggingFace card links CosyVoice family resources. |
| README observed | 中文：yes，HF README front matter 与 usage section 可读；包含 `snapshot_download` 示例但未执行。<br>English: yes, the HF README front matter and usage section were readable; it contains `snapshot_download` examples but they were not executed. |
| LICENSE observed | 中文：HF card `apache-2.0`；GitHub repo license metadata Apache-2.0；GitHub LICENSE text Apache License 2.0。<br>English: HF card `apache-2.0`; GitHub repository license metadata Apache-2.0; GitHub LICENSE text Apache License 2.0. |
| HuggingFace model card license field observed | `apache-2.0` |
| HuggingFace file list observed, metadata only | 中文：yes，14 files；known total size from metadata `2,624,573,911` bytes；includes `llm.pt`, `flow.pt`, `hift.pt`, `spk2info.pt`, ONNX files, README/config/yaml。<br>English: yes, 14 files; known total size from metadata `2,624,573,911` bytes; includes `llm.pt`, `flow.pt`, `hift.pt`, `spk2info.pt`, ONNX files, README/config/yaml. |
| license_verification_status | `needs_external_verification` |
| commercial_use_allowed | unclear; not approved for JOI |
| redistribution_allowed | unclear for JOI model-weight redistribution; needs Owner/legal review |
| finetune_allowed | unclear for JOI use; not authorized here |
| gated_model | `false` observed from HuggingFace public API |
| model_size_estimate if visible without download | 中文：metadata total约 `2.62GB` decimal；future download WP must re-check size before any transfer。<br>English: metadata total is about `2.62GB` decimal; a future download WP must re-check size before any transfer. |
| download_authorization_level | `Metadata/license review only` |
| JOI recommendation | 中文：保留为 experimental metadata candidate only；不是 runtime candidate，不是 commercial/public candidate。<br>English: keep as an experimental metadata candidate only; not a runtime candidate and not a commercial/public candidate. |
| risk_level | 中文：medium-high；license signals are positive, but JOI use-case approval, model-weight redistribution, speaker quality, and runtime authority remain unresolved。<br>English: medium-high; license signals are positive, but JOI use-case approval, model-weight redistribution, speaker quality, and runtime authority remain unresolved. |
| evidence_refs | Doc 59, Doc 60, Doc 61, Doc 62, Doc 63, HF API/card, GitHub repo API/LICENSE |
| open_questions | 中文：HF model card Apache-2.0 与 GitHub repo Apache-2.0 是否足以覆盖 model weights、generated output、fine-tuning 与 JOI target use？是否需要 Owner/legal review before any download tier upgrade？<br>English: Are the HF model-card Apache-2.0 and GitHub repo Apache-2.0 sufficient for model weights, generated output, fine-tuning, and JOI target use? Is Owner/legal review required before any download-tier upgrade? |

结论：该候选拥有比 ModelScope 空 license field 更强的 HuggingFace / GitHub Apache-2.0 正向信号，但本文仍不把它升级为 JOI 商用、公开发布、runtime 或 download-authorized candidate。

Conclusion: This candidate has stronger HuggingFace / GitHub Apache-2.0 positive signals than the empty ModelScope license field, but this document still does not upgrade it into a JOI commercial, public-release, runtime, or download-authorized candidate.

### 7.2 `FunAudioLLM/CosyVoice2-0.5B`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `hf-funaudiollm-cosyvoice2-0-5b` |
| model_name | `FunAudioLLM/CosyVoice2-0.5B` |
| task_type | TTS / zero-shot / cross-lingual / instruct-capable route per public examples |
| source_platform | HuggingFace |
| HuggingFace model id / URL | `FunAudioLLM/CosyVoice2-0.5B` / `https://huggingface.co/FunAudioLLM/CosyVoice2-0.5B` |
| original_repo | `https://github.com/FunAudioLLM/CosyVoice` |
| mirror_or_parallel_repo | 中文：ModelScope parallel repo `iic/CosyVoice2-0.5B`；HF card links CosyVoice family resources。<br>English: ModelScope parallel repo `iic/CosyVoice2-0.5B`; the HF card links CosyVoice family resources. |
| README observed | 中文：yes，HF README front matter 与 usage section 可读；contains `snapshot_download` examples and prompt-wav based usage examples；未执行。<br>English: yes, the HF README front matter and usage section were readable; it contains `snapshot_download` examples and prompt-wav based usage examples; nothing was executed. |
| LICENSE observed | 中文：HF card `apache-2.0`；GitHub repo license metadata Apache-2.0；GitHub LICENSE text Apache License 2.0。<br>English: HF card `apache-2.0`; GitHub repository license metadata Apache-2.0; GitHub LICENSE text Apache License 2.0. |
| HuggingFace model card license field observed | `apache-2.0` |
| HuggingFace file list observed, metadata only | 中文：yes，19 files；known total size from metadata `4,856,505,002` bytes；includes `model.safetensors`, `llm.pt`, `flow.pt`, `hift.pt`, ONNX files, README/config/yaml。<br>English: yes, 19 files; known total size from metadata `4,856,505,002` bytes; includes `model.safetensors`, `llm.pt`, `flow.pt`, `hift.pt`, ONNX files, README/config/yaml. |
| license_verification_status | `needs_external_verification` |
| commercial_use_allowed | unclear; not approved for JOI |
| redistribution_allowed | unclear for JOI model-weight redistribution; needs Owner/legal review |
| finetune_allowed | unclear for JOI use; not authorized here |
| gated_model | `false` observed from HuggingFace public API |
| model_size_estimate if visible without download | 中文：metadata total约 `4.86GB` decimal；future download WP must re-check size before any transfer。<br>English: metadata total is about `4.86GB` decimal; a future download WP must re-check size before any transfer. |
| download_authorization_level | `Metadata/license review only` |
| JOI recommendation | 中文：保留为 governance-sensitive metadata candidate；prompt/reference-audio route 未清除 voice-governance 红线。<br>English: keep as a governance-sensitive metadata candidate; the prompt/reference-audio route has not cleared the voice-governance redlines. |
| risk_level | high, because voice-mode governance and prompt/reference-audio boundary remain unresolved |
| evidence_refs | Doc 60, Doc 61, Doc 62, Doc 63, HF API/card, GitHub repo API/LICENSE |
| open_questions | 中文：是否存在不使用 real user voice、reference audio、prompt_wav、voice clone、speaker adaptation 或 fine-tune 的 JOI-safe route？HF/GitHub license signals 是否覆盖 weights and generated output for JOI target use？<br>English: Is there a JOI-safe route that avoids real user voice, reference audio, prompt_wav, voice cloning, speaker adaptation, or fine-tuning? Do the HF/GitHub license signals cover weights and generated output for JOI target use? |

结论：CosyVoice2 的 HF license signal 是正向的，但公开 README 示例继续显示 prompt/reference-audio routes。该候选不能进入 no-reference JOI 路线、runtime integration 或 public demo，除非另开 voice-governance WP 并通过 Owner review。

Conclusion: CosyVoice2 has a positive HF license signal, but public README examples still show prompt/reference-audio routes. This candidate cannot enter the no-reference JOI route, runtime integration, or public demo use unless a separate voice-governance WP passes Owner review.

### 7.3 `FunAudioLLM/CosyVoice` GitHub original repo / codebase

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `github-funaudiollm-cosyvoice-codebase` |
| model_name | `FunAudioLLM/CosyVoice` |
| task_type | upstream code / examples / model family reference |
| source_platform | GitHub |
| HuggingFace model id / URL | n/a |
| original_repo | `https://github.com/FunAudioLLM/CosyVoice` |
| mirror_or_parallel_repo | 中文：HuggingFace / ModelScope model repositories are related publication channels。<br>English: HuggingFace / ModelScope model repositories are related publication channels. |
| README observed | yes |
| LICENSE observed | Apache License 2.0 in GitHub repo metadata and raw LICENSE text |
| HuggingFace model card license field observed | n/a for code repo |
| HuggingFace file list observed, metadata only | n/a for code repo |
| license_verification_status | `verified_allow` for code license only; not model-weight commercial approval |
| commercial_use_allowed | not approved for JOI; code license alone is insufficient for model/use-case approval |
| redistribution_allowed | unclear for model weights; code license does not settle model artifacts |
| finetune_allowed | not authorized here |
| gated_model | n/a |
| model_size_estimate if visible without download | n/a |
| download_authorization_level | `Metadata/license review only` |
| JOI recommendation | use as source-of-truth reference for docs/license comparison only |
| risk_level | medium for docs reference; high if used to justify model weights without separate review |
| evidence_refs | GitHub repo API, GitHub raw LICENSE, Doc 62, Doc 63 |
| open_questions | 中文：所有 HuggingFace / ModelScope model weights、examples、speaker inventories 与 generated output 是否共享同一可用 license scope for JOI target use。<br>English: Whether all HuggingFace / ModelScope model weights, examples, speaker inventories, and generated output share the same usable license scope for JOI target use remains open. |

结论：GitHub repo 的 Apache-2.0 是代码/仓库层面的重要正向信号，但不能单独批准 JOI 使用模型权重、生成音频、商用发布、public demo 或 runtime integration。

Conclusion: The GitHub repository's Apache-2.0 license is an important positive signal at the code/repository layer, but by itself it cannot approve JOI use of model weights, generated audio, commercial release, public demo use, or runtime integration.

### 7.4 `sshleifer/tiny-gpt2`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `hf-sshleifer-tiny-gpt2-smoke-artifact` |
| model_name | `sshleifer/tiny-gpt2` |
| task_type | HuggingFace tiny public model download / transfer pipeline smoke artifact |
| source_platform | HuggingFace |
| HuggingFace model id / URL | `sshleifer/tiny-gpt2` / `https://huggingface.co/sshleifer/tiny-gpt2` |
| original_repo | HuggingFace hosted model repo; no separate original repo reviewed in this WP |
| mirror_or_parallel_repo | n/a |
| README observed | 中文：HF README raw endpoint returned no useful model-card body in this WP。<br>English: The HF README raw endpoint returned no useful model-card body in this WP. |
| LICENSE observed | missing in HF public API metadata for this WP |
| HuggingFace model card license field observed | missing / not observed |
| HuggingFace file list observed, metadata only | 中文：yes，9 files；known total size from metadata `4,734,064` bytes。<br>English: yes, 9 files; known total size from metadata `4,734,064` bytes. |
| license_verification_status | `missing` |
| commercial_use_allowed | no; not approved and not relevant to JOI runtime |
| redistribution_allowed | unclear; not reviewed for JOI |
| finetune_allowed | not authorized here |
| gated_model | `false` observed from HuggingFace public API |
| model_size_estimate if visible without download | about `4.7MB` from metadata |
| download_authorization_level | `Pipeline smoke artifact only`; no JOI candidate authorization |
| JOI recommendation | 中文：保持为 pipeline smoke evidence only；不是 JOI runtime candidate，不是 model selection candidate。<br>English: keep as pipeline smoke evidence only; not a JOI runtime candidate and not a model-selection candidate. |
| risk_level | low for already-completed pipeline smoke evidence; not applicable as JOI model candidate |
| evidence_refs | Doc 61, Doc 62, MTRS transfer smoke record, HF API metadata |
| open_questions | 中文：无需要为 JOI runtime 继续推进的问题；若未来要作为真实 candidate，必须另开 license review。<br>English: no question needs to be advanced for JOI runtime; if it is ever treated as a real candidate, a separate license review is required. |

结论：`sshleifer/tiny-gpt2` 只证明 Win11 / WSL2 / HIMO-mediated / OPC pipeline 可以处理 tiny public artifact。它不是 JOI runtime candidate，也不能用作正式模型 license precedent。

Conclusion: `sshleifer/tiny-gpt2` only proves that the Win11 / WSL2 / HIMO-mediated / OPC pipeline can handle a tiny public artifact. It is not a JOI runtime candidate and must not be used as a formal model-license precedent.

## 8. License 判断规则 / License Judgment Rules

- HuggingFace `apache-2.0` 与 GitHub Apache-2.0 是强正向信号，但 JOI 的商用、公开发布、roadshow/public demo 或 runtime 使用仍需要 Owner/legal review。 / HuggingFace `apache-2.0` and GitHub Apache-2.0 are strong positive signals, but JOI still needs Owner/legal review for commercial, public, roadshow/public-demo, or runtime use.
- HuggingFace model card license 与 GitHub repo license 应交叉确认；二者一致仍不自动替代 JOI use-case approval。 / HuggingFace model-card license and GitHub repository license should be cross-checked; even when they agree, they do not automatically replace JOI use-case approval.
- 代码 license 与模型权重 license 不能被合并成同一个假设。 / Code license and model-weight license must not be collapsed into one assumption.
- file list metadata 可见不等于下载授权。 / Visible file-list metadata does not equal download authorization.
- README 中出现 `snapshot_download` 或 `hf download` 示例不等于本 WP 可以执行下载。 / The presence of `snapshot_download` or `hf download` examples in README text does not mean this WP may execute downloads.
- speaker quality 的淘汰独立于 license 状态；`中文女` 仍然是 rejected。 / A speaker-quality rejection is independent of license status; `中文女` remains rejected.
- reference audio、prompt_wav、voice clone、speaker adaptation 或 fine-tune 需求是独立于 source license 的 voice-governance blocker。 / Reference audio, prompt_wav, voice cloning, speaker adaptation, or fine-tuning requirements are voice-governance blockers independent of source license.
- 任何 gated、token、login 或 approval 需求都会让候选进入 `blocked`，直到 Owner 明确批准访问路径。 / Any gated, token, login, or approval requirement moves the candidate to `blocked` until Owner explicitly approves the access path.

## 9. 初步结论 / Preliminary Findings

`FunAudioLLM/CosyVoice-300M-SFT` 的 HuggingFace card 与 original GitHub repo 均提供 Apache-2.0 正向信号；它可以保留为 metadata-level experimental candidate，但不能因此进入 JOI 商用、公开发布、runtime 或 download-authorized 状态。

`FunAudioLLM/CosyVoice-300M-SFT` has Apache-2.0 positive signals from both the HuggingFace card and the original GitHub repo. It may remain a metadata-level experimental candidate, but it must not therefore enter JOI commercial, public-release, runtime, or download-authorized status.

`CosyVoice-300M-SFT / spk_id=中文女` 已根据 Owner subjective listening evaluation 被拒绝为 JOI baseline；HF license signal 不改变该产品听感结论。

`CosyVoice-300M-SFT / spk_id=中文女` has been rejected as a JOI baseline based on the Owner subjective listening evaluation; the HF license signal does not change that product-listening decision.

`FunAudioLLM/CosyVoice2-0.5B` 的 HF license signal 是正向的，但 README 示例继续暴露 `zero_shot_prompt.wav` / prompt routes。该候选的 no-reference JOI 路线仍需要独立 voice-governance review。

`FunAudioLLM/CosyVoice2-0.5B` has a positive HF license signal, but README examples still expose `zero_shot_prompt.wav` / prompt routes. Its no-reference JOI route still needs a separate voice-governance review.

`sshleifer/tiny-gpt2` 不是 JOI runtime candidate；它仍然只是 pipeline smoke artifact。

`sshleifer/tiny-gpt2` is not a JOI runtime candidate; it remains a pipeline smoke artifact only.

任何从 `Metadata/license review only` 进入 `Experimental local download` 的动作，都必须由新的 Owner-approved WP 授权，并重新检查 license、size、path、manifest 与 redlines。

Any movement from `Metadata/license review only` to `Experimental local download` must be authorized by a new Owner-approved WP and must re-check license, size, path, manifest, and redlines.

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
- 不把 HuggingFace metadata 可见性写成下载授权。 / Do not describe HuggingFace metadata visibility as download authorization.
- 不直接编辑 Google Drive mirror。 / Do not directly edit the Google Drive mirror.
- 不触碰 Walla WEM untracked report。 / Do not touch the Walla WEM untracked report.

## 11. Future WP Stop Conditions

- license 缺失。 / Stop if the license is missing.
- HuggingFace model card 与 original repo license 冲突。 / Stop if the HuggingFace model card conflicts with the original repository license.
- model card 标注 gated / private / requires approval。 / Stop if the model card is gated, private, or requires approval.
- file list 显示模型大小超出预期。 / Stop if the file list shows a model size beyond the expected envelope.
- 需要下载真实模型。 / Stop if the task needs to download a real model.
- 需要 token / login / approval。 / Stop if token, login, or approval is required.
- 需要 reference audio / prompt_wav / speaker adaptation / voice clone。 / Stop if reference audio, prompt_wav, speaker adaptation, or voice cloning is required.
- 需要商用判断、公开发布判断或法律解释。 / Stop if commercial judgment, public-release judgment, or legal interpretation is required.
- 需要 runtime integration、provider wiring、endpoint/schema/WebSocket change。 / Stop if runtime integration, provider wiring, or endpoint/schema/WebSocket changes are required.
- 需要 legal review。 / Stop if legal review is required.

## 12. 非声明 / Non-claims

本文不是 DEC。

This document is not a DEC.

本文不授权下载任何模型。

This document does not authorize downloading any model.

本文不授权商用、公开发布、roadshow/public demo use。

This document does not authorize commercial use, public release, or roadshow/public demo use.

本文不授权 runtime integration。

This document does not authorize runtime integration.

本文不替代法律审查。

This document does not replace legal review.

本文不声明任何候选模型已经适合 JOI 正式使用。

This document does not claim that any candidate model is already suitable for formal JOI use.

本文不替代 Doc 62 或 Doc 63。

This document does not replace Doc 62 or Doc 63.

本文不修改 `required_reading` / `core_docs`。

This document does not modify `required_reading` or `core_docs`.

本文不授权 OPC / model depot 操作。

This document does not authorize OPC or model-depot operations.

## 13. 下一步建议 / Next Steps

`WP-MODEL-COSYVOICE-REFERENCE-ROUTE-GOVERNANCE-01`：分析 CosyVoice2 / prompt-reference route 是否存在 JOI-safe no-real-voice path；本 WP 不执行。

`WP-MODEL-COSYVOICE-REFERENCE-ROUTE-GOVERNANCE-01`: Analyze whether CosyVoice2 / prompt-reference routes have any JOI-safe no-real-voice path; this WP does not execute it.

`WP-MODEL-DOWNLOAD-EXPERIMENTAL-CANDIDATE-01`：仅在 Owner 明确批准后，对单个候选执行 Win11 depot experimental local download、SHA256 manifest 与 license archive；本 WP 不执行。

`WP-MODEL-DOWNLOAD-EXPERIMENTAL-CANDIDATE-01`: Only after explicit Owner approval, perform Win11 depot experimental local download, SHA256 manifest generation, and license archiving for one candidate; this WP does not execute it.

`WP-VOICE-SPEAKER-CANDIDATE-SUBJECTIVE-EVAL-02`：如有新的无 reference audio speaker candidate，进入短句主观听感评估；本 WP 不生成音频。

`WP-VOICE-SPEAKER-CANDIDATE-SUBJECTIVE-EVAL-02`: If a new no-reference-audio speaker candidate exists, run short-line subjective listening evaluation; this WP does not generate audio.

`WP-MODEL-LICENSE-LEGAL-REVIEW-PREP-01`：整理 Apache-2.0 signals、model-card evidence、original repo evidence 与 open questions，供 Owner/legal review；本 WP 不给法律结论。

`WP-MODEL-LICENSE-LEGAL-REVIEW-PREP-01`: Prepare Apache-2.0 signals, model-card evidence, original-repo evidence, and open questions for Owner/legal review; this WP gives no legal conclusion.

## 14. 交叉引用 / Cross-references

- `Docs/58_JOI_Voice_Synthetic_Micro_Response_Asset_Plan.md`
- `Docs/59_WP-VOICE-OPC-05D_CosyVoice_SFT_Eval_Record_zh.md`
- `Docs/60_WP-VOICE-OPC-05E_CosyVoice_SFT_Subjective_Listening_Eval_zh.md`
- `Docs/61_Win11_Model_Depot_OPC_Offline_Runtime_Runbook_zh.md`
- `Docs/62_Model_Candidate_and_License_Review_zh.md`
- `Docs/63_ModelScope_Candidate_License_Verification_zh.md`
- `https://huggingface.co/FunAudioLLM/CosyVoice-300M-SFT`
- `https://huggingface.co/FunAudioLLM/CosyVoice2-0.5B`
- `https://huggingface.co/sshleifer/tiny-gpt2`
- `https://github.com/FunAudioLLM/CosyVoice`
