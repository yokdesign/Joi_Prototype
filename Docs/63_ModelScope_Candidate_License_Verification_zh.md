# 63_ModelScope_Candidate_License_Verification_zh.md

> 本文是 ModelScope / 魔搭候选模型的只读 license/source verification 记录。
> This is a read-only license/source verification record for ModelScope candidate models.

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

本文对当前 JOI 项目中与 ModelScope / 魔搭相关的候选模型做只读 source/license verification，重点是 CosyVoice 相关候选在当前阶段是否只能作为实验候选，以及是否禁止进入商用、公开发布、roadshow/public demo 或 runtime integration。

This memo verifies public metadata only. It does not download models, does not approve commercial use, and does not authorize runtime integration.

## 3. 适用范围 / Applicable Scope

本 WP 只覆盖以下只读材料：

- ModelScope / 魔搭公开模型页面。
- HuggingFace mirror / parallel public model card。
- GitHub / 原厂 repo 的 README、LICENSE、model card 或 release notes。
- JOI repo 内已有证据：Doc 58 / Doc 59 / Doc 60 / Doc 61 / Doc 62。

本 WP 不覆盖：模型权重、dataset、checkpoint、audio/media 文件、archive 下载、OPC 运行、inference/training、voice clone、speaker adaptation、fine-tune 或 runtime provider wiring。

## 4. 当前事实基线 / Current Baseline Facts

| 事实 / Fact | 记录 / Record |
| --- | --- |
| Doc 59 | `iic/CosyVoice-300M-SFT` SFT/default speaker synthetic smoke 技术成功；生成 5 个 synthetic WAV；不等于 license 通过。 |
| Doc 60 | Owner subjective eval rejected `spk_id=中文女` as JOI Voice baseline candidate。 |
| Doc 62 | ModelScope license 缺失、空字段或不可确认时，视为授权不明确；不得写成可商用。 |
| Win11 model depot | `K:\JOI_MODEL_DEPOT` |
| OPC model root | `/data/joi-voice-lab/models` |
| HIMO-KL-JOI | 只做 SSH Bastion / Control Plane / JOI Runtime / Debug Console；不存放大模型。 |
| 本 WP | 不下载模型，不连接 OPC，不运行 inference/training。 |

## 5. 只读核验方法 / Read-only Verification Method

实际使用的方法：

- repo 内 docs review：Doc 58 / 59 / 60 / 61 / 62、MTRS 记录、CHANGELOG、WORKING_ON。
- ModelScope page metadata read：只访问公开模型页面，不调用 `snapshot_download`。
- HuggingFace model card / file-list read：只读页面，不执行 `hf download`。
- GitHub original repo README / LICENSE read：只读页面，不克隆 repo。
- no snapshot download。
- no model file download。
- no token/login。
- no OPC connection。

外部只读 URL / External read-only URLs:

| Source | URL | Observation |
| --- | --- | --- |
| ModelScope SFT page | `https://www.modelscope.cn/models/iic/CosyVoice-300M-SFT` | 页面可达；本次可提取内容不足以稳定确认 license field。Doc 59 既有记录为 empty ModelScope license field。 |
| ModelScope CosyVoice2 page | `https://www.modelscope.cn/models/iic/CosyVoice2-0.5B` | 页面可达；仍需以 original/HF/GitHub 交叉确认。 |
| HuggingFace SFT mirror/card | `https://huggingface.co/FunAudioLLM/CosyVoice-300M-SFT` | 页面显示 `License: apache-2.0`，并列出 SFT model files；未下载。 |
| HuggingFace CosyVoice2 card | `https://huggingface.co/FunAudioLLM/CosyVoice2-0.5B` | 页面显示 `License: apache-2.0`；示例包含 `zero_shot_prompt.wav` / prompt route；未下载。 |
| GitHub original repo | `https://github.com/FunAudioLLM/CosyVoice` | repo license 显示 Apache-2.0；README 包含 ModelScope/HuggingFace download examples，但本 WP 未执行。 |
| GitHub LICENSE | `https://github.com/FunAudioLLM/CosyVoice/blob/main/LICENSE` | Apache License 2.0 text；代码/仓库层 license signal，不自动等于 JOI commercial/runtime approval。 |

## 6. License 判断枚举 / License Judgment Enum

本文严格使用以下枚举：

- `verified_allow`
- `verified_restrictive`
- `missing`
- `conflicting`
- `needs_external_verification`
- `blocked`

如果无法确认，必须写 `needs_external_verification` 或 `missing`，不得写“可商用”。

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
| README observed | yes, via ModelScope/HuggingFace/GitHub public pages; no download |
| LICENSE observed | GitHub repo license: Apache-2.0; HuggingFace card: `apache-2.0`; ModelScope field not stably extractable in this WP and Doc 59 observed empty field |
| model card license field observed | HuggingFace: `apache-2.0`; ModelScope: not confirmed from extractable page content |
| license_verification_status | `needs_external_verification` |
| commercial_use_allowed | unclear; not approved for JOI |
| redistribution_allowed | unclear for JOI model-weight redistribution; needs legal/Owner review |
| finetune_allowed | unclear for JOI use; not authorized here |
| gated_model | no gated/login requirement observed from public pages in this WP |
| model_size_estimate if visible without download | HuggingFace file list indicates multi-GB model artifacts; exact operational size should be checked before any future download WP |
| download_authorization_level | `Metadata/license review only` |
| JOI recommendation | keep as experimental metadata candidate only; not runtime candidate, not commercial/public candidate |
| risk_level | high, because license/source still requires Owner/legal review and current voice quality candidate failed |
| evidence_refs | Doc 59, Doc 60, Doc 61, Doc 62, public ModelScope/HF/GitHub pages |
| open_questions | Does ModelScope page have a stable explicit license field? Which original repo/release governs model weights? Are model weights, examples, and generated output all under the same permissions? |

结论：该候选已有技术 smoke evidence，但 license/source verification 仍不足以进入商用、公开发布或 runtime integration。后续即使继续实验，也必须另开 WP。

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
| README observed | yes, same model-level evidence as 7.1 |
| LICENSE observed | same model-level evidence as 7.1 |
| model card license field observed | same as 7.1; speaker-level license field not separately observed |
| license_verification_status | `needs_external_verification` |
| commercial_use_allowed | unclear; not approved for JOI |
| redistribution_allowed | unclear |
| finetune_allowed | unclear; not authorized |
| gated_model | no gated/login requirement observed for public page access |
| model_size_estimate if visible without download | same underlying model; no download performed |
| download_authorization_level | `No download` for this speaker as JOI baseline; `Metadata/license review only` for model-level audit |
| JOI recommendation | rejected as JOI Voice baseline candidate |
| risk_level | blocked for JOI baseline quality; high for license/commercial use |
| evidence_refs | Doc 59 smoke record; Doc 60 subjective listening eval |
| open_questions | none for current speaker baseline decision; this speaker is rejected regardless of license status |

结论：`中文女` 的产品听感已被淘汰。即使后续 license 复核通过，也不应把该 speaker 推为 JOI baseline。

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
| README observed | yes, via public pages; no download |
| LICENSE observed | GitHub repo license: Apache-2.0; HuggingFace card: `apache-2.0`; ModelScope-specific field still needs direct owner/legal confirmation |
| model card license field observed | HuggingFace: `apache-2.0`; ModelScope: not treated as sufficient alone in this WP |
| license_verification_status | `needs_external_verification` |
| commercial_use_allowed | unclear; not approved for JOI |
| redistribution_allowed | unclear for JOI redistribution |
| finetune_allowed | unclear; not authorized here |
| gated_model | no gated/login requirement observed for public metadata pages |
| model_size_estimate if visible without download | public page indicates large model artifacts; exact size must be bounded before any future download WP |
| download_authorization_level | `Metadata/license review only` |
| JOI recommendation | keep as governance-sensitive candidate; no-reference JOI route remains blocked if prompt/reference audio is required |
| risk_level | high, because voice-mode governance and prompt/reference audio boundary are unresolved |
| evidence_refs | Doc 60 notes CosyVoice2-0.5B still blocked for no-reference smoke due `prompt_wav` requirement; public HF/GitHub pages |
| open_questions | Can a JOI-safe route operate without real user voice, reference audio, prompt_wav, clone, adaptation, or fine-tune? Which license governs weights and generated output? |

结论：CosyVoice2 may be technically interesting, but the current no-reference JOI route is blocked by prompt/reference audio governance. It is not approved for download, runtime, or public demo.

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
| open_questions | Whether all ModelScope/HuggingFace model weights and demos share the same usable license scope for JOI target use. |

## 8. License 判断规则 / License Judgment Rules

1. ModelScope page missing or non-extractable license field does not become `verified_allow`.
2. HuggingFace `apache-2.0` and GitHub Apache-2.0 are strong positive signals, but JOI still needs Owner/legal review for commercial/public/runtime use.
3. Code license and model-weight license must not be collapsed into one assumption.
4. A speaker-quality rejection is independent of license status: `中文女` remains rejected even if later license review improves.
5. Reference-audio or prompt-wav requirements are voice-governance blockers independent of source license.
6. Any gated, token, or login requirement moves the candidate to `blocked` until Owner explicitly approves the access path.

## 9. 初步结论 / Preliminary Findings

- `iic/CosyVoice-300M-SFT` remains a technical experiment candidate only. It is not a runtime candidate and not a commercial/public candidate.
- `CosyVoice-300M-SFT / spk_id=中文女` is rejected as JOI baseline due Owner listening evaluation.
- `iic/CosyVoice2-0.5B` remains governance-sensitive because current public inference routes may require `prompt_wav` / reference audio; no-reference JOI use is not cleared.
- `sshleifer/tiny-gpt2` is not a ModelScope candidate and not a JOI runtime candidate; it remains pipeline smoke evidence only.
- Candidate evaluation must separate four axes: license/source, speaker quality, prompt/reference-audio requirement, and runtime integration authority.
- Any move from `Metadata/license review only` to `Experimental local download` requires a new Owner-approved WP.

## 10. 红线 / Redlines

- 不下载模型。
- 不连接 OPC。
- 不运行 inference / training。
- 不写 token / secret / password。
- 不读取、复制或输出 private key。
- 不把模型权重、cache、generated media 或 intermediate artifacts 放入 Git。
- 不把模型放入 HIMO-KL-JOI。
- 不把模型放入 OneDrive 或临时 unborn repo。
- 不修改 runtime / `src/**` / `tests/**` / `public/**`。
- 不修改 frozen docs (`Docs/00_*` 到 `Docs/26_*`)。
- 不把未验证 license 写成可商用。
- 不直接编辑 Google Drive mirror。
- 不触碰 Walla WEM untracked report。

## 11. Future WP Stop Conditions

后续任何模型 WP 遇到以下情况必须停止并报告 Owner：

- license 缺失或字段为空。
- ModelScope mirror 找不到 original repo。
- 原始 repo license 与 model card 冲突。
- gated model 需要 token / login / approval。
- 需要下载真实模型，但 WP 未授权。
- 需要使用 reference audio / prompt_wav / speaker adaptation / voice clone。
- 需要商用判断、公开发布判断或法律解释。
- 需要 runtime integration、provider wiring、endpoint/schema/WebSocket change。
- 需要 legal review。

## 12. 非声明 / Non-claims

- 本文不是 DEC。
- 本文不授权下载任何模型。
- 本文不授权商用、公开发布、roadshow/public demo use。
- 本文不授权 runtime integration。
- 本文不替代法律审查。
- 本文不声明任何候选模型已经适合 JOI 正式使用。
- 本文不替代 Doc 62。
- 本文不修改 `required_reading` / `core_docs`。
- 本文不授权 OPC / model depot 操作。
- 本文不修改 MTRS、Doc 61、Doc 62 的治理边界。

## 13. 下一步建议 / Next Steps

可选后续 WP，只能在 Owner 单独 kickoff 后执行：

1. `WP-MODEL-LICENSE-VERIFY-HF-CANDIDATES-01`
   - 对 HuggingFace 候选只读核验 license、model card、file list 与 original repo。

2. `WP-MODEL-COSYVOICE-REFERENCE-ROUTE-GOVERNANCE-01`
   - 独立治理 `prompt_wav`、reference audio、voice clone、speaker adaptation、real user voice redlines。

3. `WP-MODEL-DOWNLOAD-EXPERIMENTAL-CANDIDATE-01`
   - 仅在 license/source/size/path 都通过后，对单个明确候选做 Win11 depot experimental local download。

4. `WP-VOICE-SPEAKER-CANDIDATE-SUBJECTIVE-EVAL-02`
   - 若未来只使用 built-in SFT/default speaker route，继续进行 synthetic-only speaker sweep listening eval，不使用 reference audio。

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
