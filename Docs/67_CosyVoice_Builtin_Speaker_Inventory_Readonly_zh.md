# 67_CosyVoice_Builtin_Speaker_Inventory_Readonly_zh.md

> 本文是 CosyVoice built-in / SFT speaker inventory 的只读发现证据记录，用于为后续 synthetic-only speaker sweep 提供候选 speaker id 清单。

> This document is a read-only evidence record for the CosyVoice built-in / SFT speaker inventory. It provides candidate speaker IDs for a future synthetic-only speaker sweep.

## 1. 文档状态 / Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Status | Historical evidence record · Non-frozen |
| WP | `WP-COSYVOICE-BUILTIN-SPEAKER-SWEEP-INVENTORY-01` |
| Baseline | `71d0079` (`docs(voice): revise speaker sweep rubric bilingual format`) |
| Date | 2026-05-31 |
| Execution side | Win11 / Codex → SSH → HIMO-KL-JOI → OPC |
| Repo | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | docs-only evidence · NOT DEC · NOT download authorization · NOT generation authorization · NOT runtime authorization · NOT commercial-use approval |
| Canonical source | HIMO-KL-JOI canonical repo and OPC `/data/joi-voice-lab` read-only metadata |
| Frozen impact | none |
| Does NOT change | runtime, model files, generated audio, source code, tests, frozen docs, OPC files |

本文只记录一次 OPC 上已有 CosyVoice SFT speaker inventory 的只读发现。它不改变 JOI voice route 的治理边界，也不授权任何生成、下载、训练或 runtime 接入。

This document records one read-only discovery pass over the existing CosyVoice SFT speaker inventory on OPC. It does not change JOI voice-route governance boundaries and does not authorize any generation, download, training, or runtime integration.

## 2. 目的 / Purpose

本文用于只读确认 OPC 上已有的 CosyVoice built-in / SFT speaker inventory，并把可见 speaker id 记录为后续 speaker sweep 的候选输入。

The purpose is to confirm, in read-only mode, the existing CosyVoice built-in / SFT speaker inventory on OPC and record the visible speaker IDs as candidate inputs for a future speaker sweep.

本文不生成音频，不下载模型，不运行 inference/training，不选择最终 speaker，也不把任何模型、音频、cache 或二进制文件放入 Git。

This document does not generate audio, download models, run inference/training, choose a final speaker, or place any model, audio, cache, or binary artifact into Git.

## 3. 适用范围 / Applicable Scope

本文覆盖 OPC 上已有的 `iic/CosyVoice-300M-SFT` local artifact、`spk2info.pt` speaker inventory metadata、speaker id / key list / value shape summary，以及 future speaker sweep 的 candidate input。

This document covers the existing local OPC artifact for `iic/CosyVoice-300M-SFT`, the `spk2info.pt` speaker-inventory metadata, the speaker ID / key list / value-shape summary, and candidate inputs for a future speaker sweep.

本文不覆盖 `prompt_wav`、reference audio、voice clone、speaker adaptation、fine-tune、real user voice、runtime provider wiring、public demo 或 commercial release。

This document does not cover `prompt_wav`, reference audio, voice clone, speaker adaptation, fine-tune, real user voice, runtime provider wiring, public demo, or commercial release.

## 4. 当前事实基线 / Current Baseline Facts

Doc 59 记录 CosyVoice SFT/default speaker synthetic smoke 的技术成功：`iic/CosyVoice-300M-SFT` 使用内置 SFT speaker route 生成了 5 条 synthetic WAV，并且没有使用真实用户声音、reference audio、`prompt_wav`、clone/adaptation/fine-tune 或 runtime integration。

Doc 59 records the technical success of the CosyVoice SFT/default-speaker synthetic smoke: `iic/CosyVoice-300M-SFT` generated five synthetic WAV files through the built-in SFT speaker route, without real user voice, reference audio, `prompt_wav`, clone/adaptation/fine-tune, or runtime integration.

Doc 60 记录 Owner subjective eval 已淘汰 `spk_id=中文女` 作为 JOI baseline。该 speaker 的问题包括语速过快、输出不完整、缺少情绪感、柔和感不足与 JOI 在场感不足。

Doc 60 records the Owner subjective evaluation rejecting `spk_id=中文女` as a JOI baseline. The speaker issues included overly fast speed, incomplete output, lack of emotional feeling, insufficient softness, and insufficient JOI presence.

Doc 65 明确 `prompt_wav` / reference audio / clone / adaptation / fine-tune / real user voice 路线当前 blocked 或高风险；built-in / SFT speaker route 只能在 synthetic-only 边界下继续被评估。

Doc 65 states that `prompt_wav` / reference audio / clone / adaptation / fine-tune / real user voice routes are currently blocked or high-risk; the built-in / SFT speaker route may only continue evaluation within synthetic-only boundaries.

Doc 66 已完成 speaker sweep plan，但当时尚未发现完整 inventory。本文补齐这一只读 inventory evidence，不执行 Doc 66 中规划的生成或听感步骤。

Doc 66 completed the speaker-sweep plan, but the complete inventory had not yet been discovered at that time. This document fills that read-only inventory evidence gap without executing the generation or listening steps planned in Doc 66.

## 5. 只读发现方法 / Read-only Discovery Method

本 WP 从 Win11 / Codex 发起，通过 WSL2 SSH 到 HIMO-KL-JOI，再由 HIMO 使用已验证的 explicit SSH route 只读连接 OPC。HIMO read-only SSH 与 OPC read-only SSH 均成功。

This WP was initiated from Win11 / Codex, connected through WSL2 SSH to HIMO-KL-JOI, and then used the already verified explicit SSH route from HIMO to OPC in read-only mode. Both HIMO read-only SSH and OPC read-only SSH succeeded.

只读查找范围是 OPC `/data/joi-voice-lab`，查找关键词包括 CosyVoice、cosy、spk 与 `spk2info.pt`。发现的相关 model root 是 `/data/joi-voice-lab/models/CosyVoice-300M-SFT`。

The read-only search scope was OPC `/data/joi-voice-lab`, using CosyVoice, cosy, spk, and `spk2info.pt` as discovery terms. The relevant discovered model root was `/data/joi-voice-lab/models/CosyVoice-300M-SFT`.

发现的 speaker inventory 文件是 `/data/joi-voice-lab/models/CosyVoice-300M-SFT/spk2info.pt`。文件 metadata 为 mode `644`、owner `root`、group `root`、size `7772` bytes、mtime `2026-05-29 22:51:17.375303676 +0300`。

The discovered speaker-inventory file was `/data/joi-voice-lab/models/CosyVoice-300M-SFT/spk2info.pt`. Its metadata was mode `644`, owner `root`, group `root`, size `7772` bytes, and mtime `2026-05-29 22:51:17.375303676 +0300`.

本次 speaker inventory metadata 通过已有 pinned env `/data/joi-voice-lab/envs/voice-cosy-sft-py310-v2` 与 PyTorch `2.3.1+cu121` 读取，读取方式为 `torch.load(path, map_location="cpu", weights_only=True)`。

Speaker inventory metadata was read through the existing pinned environment `/data/joi-voice-lab/envs/voice-cosy-sft-py310-v2` with PyTorch `2.3.1+cu121`, using `torch.load(path, map_location="cpu", weights_only=True)`.

本 WP 未使用不安全 pickle fallback，未加载完整 CosyVoice 模型，未运行 inference/training，未生成音频，未修改 OPC 文件。

This WP did not use an unsafe pickle fallback, did not load the full CosyVoice model, did not run inference/training, did not generate audio, and did not modify OPC files.

## 6. 说话人清单结果 / Speaker Inventory Result

| 字段 / Field | 值 / Value |
| --- | --- |
| inventory discovered | yes |
| inventory_file_path | `/data/joi-voice-lab/models/CosyVoice-300M-SFT/spk2info.pt` |
| inventory_file_size | `7772` bytes |
| safe load used | yes, `weights_only=True` |
| unsafe pickle load used | no |
| inventory type | `dict` |
| inventory_key_count | `7` |
| value shape summary | each visible value is `dict:embedding` |

本次只读发现确认 `spk2info.pt` 中共有 7 个 speaker id。`中文女` 仍然是 historical rejected speaker，不应恢复为 JOI baseline candidate。

This read-only discovery confirmed seven speaker IDs in `spk2info.pt`. `中文女` remains a historical rejected speaker and must not be restored as a JOI baseline candidate.

| speaker_id | eligibility note / 候选资格说明 |
| --- | --- |
| `中文女` | 中文：已在 Doc 60 中被 Owner 淘汰为 JOI baseline；只可作为 historical rejected reference。<br>English: rejected by Owner as a JOI baseline in Doc 60; may only serve as a historical rejected reference. |
| `中文男` | 中文：可作为 future synthetic-only sweep candidate，但不代表适合 JOI、不代表可生成、不代表 runtime approval。<br>English: may be a future synthetic-only sweep candidate, but this does not mean it fits JOI, authorize generation, or approve runtime use. |
| `日语男` | 中文：可作为 future synthetic-only sweep candidate；因语言/风格不确定，后续生成前必须明确测试目标。<br>English: may be a future synthetic-only sweep candidate; because language/style fit is uncertain, a future generation WP must define the test objective first. |
| `粤语女` | 中文：可作为 future synthetic-only sweep candidate；普通话自然度与 JOI presence 必须在后续听感评估中验证。<br>English: may be a future synthetic-only sweep candidate; Mandarin naturalness and JOI presence must be verified in later listening evaluation. |
| `英文女` | 中文：可作为 future synthetic-only sweep candidate；中文台词适配与 JOI presence 必须单独验证。<br>English: may be a future synthetic-only sweep candidate; Chinese-line fit and JOI presence must be separately verified. |
| `英文男` | 中文：可作为 future synthetic-only sweep candidate；是否符合 JOI baseline personality 完全未验证。<br>English: may be a future synthetic-only sweep candidate; fit with JOI baseline personality is entirely unverified. |
| `韩语女` | 中文：可作为 future synthetic-only sweep candidate；中文台词适配、发音稳定性与柔和感必须后续验证。<br>English: may be a future synthetic-only sweep candidate; Chinese-line fit, pronunciation stability, and softness must be verified later. |

除 `中文女` 之外，其余 speaker 没有在本 WP 中被批准或淘汰。它们只是 inventory-visible candidates，进入后续 generation WP 前仍需 Owner 明确授权。

Except for `中文女`, no other speaker was approved or rejected by this WP. They are only inventory-visible candidates, and future generation still requires explicit Owner authorization.

## 7. Speaker Eligibility Rules

`中文女` 不应作为 JOI baseline candidate。它可以保留为 negative reference 或历史对照，但不得被包装成“重新进入 baseline 评估”的候选。

`中文女` should not be treated as a JOI baseline candidate. It may remain a negative reference or historical comparison, but must not be framed as re-entering baseline evaluation.

built-in / SFT speaker 只是 candidate，不代表适合 JOI。speaker id 存在不等于 generation authorization、license approval、commercial approval、runtime approval 或 public demo approval。

A built-in / SFT speaker is only a candidate and does not mean it fits JOI. The existence of a speaker ID does not equal generation authorization, license approval, commercial approval, runtime approval, or public-demo approval.

后续 generation WP 必须限制样本数量、输出路径、manifest、MTRS evidence 与 Owner listening eval，并继续禁止 reference audio、`prompt_wav`、真实用户声音、clone、adaptation 与 fine-tune。

Any future generation WP must limit sample count, output path, manifest, MTRS evidence, and Owner listening evaluation, while continuing to prohibit reference audio, `prompt_wav`, real user voice, clone, adaptation, and fine-tune.

## 8. 红线 / Redlines

| 红线 / Redline | 确认 / Confirmation |
| --- | --- |
| 不下载模型 / No model download | yes |
| 不生成音频 / No audio generation | yes |
| 不运行 inference/training / No inference or training | yes |
| 不使用 reference audio / No reference audio | yes |
| 不使用 `prompt_wav` / No `prompt_wav` | yes |
| 不使用真实用户声音 / No real user voice | yes |
| 不做 voice clone / No voice clone | yes |
| 不做 speaker adaptation / No speaker adaptation | yes |
| 不做 fine-tune / No fine-tune | yes |
| 不复制 private key / No private-key copy | yes |
| 不读取 private key 内容 / No private-key content read | yes |
| 不把模型、音频、cache 或二进制文件放入 Git / No model, audio, cache, or binary artifact in Git | yes |
| 不把模型或音频放入 HIMO / No model or audio landing on HIMO | yes |
| 不修改 runtime / src / tests / public / No runtime, src, tests, or public modification | yes |
| 不修改 frozen docs / No frozen-doc modification | yes |

## 9. 后续 WP 停止条件 / Future WP Stop Conditions

如果 inventory 文件缺失、需要不安全 pickle load、需要加载完整模型、需要下载模型、需要生成音频，或需要 reference audio / `prompt_wav` / 真实用户声音 / clone / adaptation / fine-tune，后续 WP 必须停止。

A future WP must stop if the inventory file is missing, unsafe pickle loading is required, full model loading is required, model download is required, audio generation is required, or reference audio / `prompt_wav` / real user voice / clone / adaptation / fine-tune is required.

如果 future WP 需要 commercial、public、legal 或 runtime 判断，必须走单独治理审批，不得由本 inventory evidence 自动授权。

If a future WP requires commercial, public, legal, or runtime judgment, it must go through separate governance approval and must not be automatically authorized by this inventory evidence.

## 10. 非声明 / Non-claims

本文不是 DEC，不授权模型下载，不授权音频生成，不授权 OPC inference/training，不授权 runtime integration，不授权 public demo，也不授权 commercial use。

This document is not a DEC and does not authorize model download, audio generation, OPC inference/training, runtime integration, public demo use, or commercial use.

本文不声明任何 speaker 已适合 JOI baseline，不恢复 `中文女` speaker 的候选资格，也不替代 Doc 66 speaker sweep plan。

This document does not claim that any speaker is already suitable for JOI baseline, does not restore `中文女` as a candidate, and does not replace the Doc 66 speaker-sweep plan.

## 11. 下一步建议 / Next Steps

推荐的后续 WP 是 `WP-COSYVOICE-BUILTIN-SPEAKER-SWEEP-GENERATE-01`，但它必须重新获得 Owner 授权，限制样本数量，保持 synthetic-only，并记录 manifest / output path / redlines。

The recommended next WP is `WP-COSYVOICE-BUILTIN-SPEAKER-SWEEP-GENERATE-01`, but it must obtain fresh Owner authorization, limit sample count, remain synthetic-only, and record manifest / output path / redlines.

后续可选 WP 还包括 `WP-COSYVOICE-BUILTIN-SPEAKER-SWEEP-LISTENING-EVAL-01`、`WP-COSYVOICE-BUILTIN-SPEAKER-SWEEP-MTRS-ARCHIVE-01` 与 `WP-VOICE-BASELINE-SPEAKER-SELECTION-GOVERNANCE-01`。这些 WP 不在本文中执行。

Other optional follow-up WPs include `WP-COSYVOICE-BUILTIN-SPEAKER-SWEEP-LISTENING-EVAL-01`, `WP-COSYVOICE-BUILTIN-SPEAKER-SWEEP-MTRS-ARCHIVE-01`, and `WP-VOICE-BASELINE-SPEAKER-SELECTION-GOVERNANCE-01`. None of those WPs are executed by this document.
