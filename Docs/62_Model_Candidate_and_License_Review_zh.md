# 62_Model_Candidate_and_License_Review_zh.md

> 本文是模型候选与 license 审查备忘录。
> This is a model candidate and license review memo.

## 1. 文档状态 / Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Status | Operational · Review Memo · Non-frozen |
| WP | `WP-JOI-MODEL-DEPOT-MODEL-SELECTION-AND-LICENSE-REVIEW-01` |
| Baseline | `9bbc8bb` (`docs(mtrs): archive model depot OPC transfer smoke`) |
| Date | 2026-05-31 |
| Execution side | Win11 / Codex → SSH → HIMO-KL-JOI |
| Repo | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | docs-only · NOT DEC · NOT implementation authorization · NOT download authorization |
| Canonical source | HIMO-KL-JOI canonical repo per `Docs/CURRENT_CONTEXT.md` |
| Frozen impact | none |
| Does NOT change | no `src/**`, no `tests/**`, no `public/**`, no runtime, no OPC, no model download, no model weights, no frozen docs, no `DECISION_LOG.md` |

## 2. 目的 / Purpose

本文用于在真实模型进入 Win11 model depot 与 OPC offline runtime 之前，建立 JOI 模型候选的准入字段、license 审查规则与下载授权等级。

This memo defines admission fields, license review rules, and download authorization levels before any real model enters the Win11 model depot or OPC offline runtime.

本文不下载模型，不授权商用，不授权 runtime integration，不替代法律审查，也不把任何候选模型声明为 JOI 正式可用。

## 3. 适用范围 / Applicable Scope

适用来源 / Source platforms:

- HuggingFace。
- ModelScope / 魔搭。
- GitHub model repositories。
- 原厂模型仓库 / Original vendor repositories。

适用模型类型 / Candidate task types:

- 中文 TTS / Chinese TTS。
- ASR / Speech Recognition。
- embedding / reranker。
- small LLM / local routing。
- affect / intent / safety classifier。
- micro-response asset tooling。

审查维度 / Review dimensions:

- 来源与 mirror 关系 / source and mirror relationship。
- license 与 model card / license and model card。
- gated model / token 权限来源。
- 模型大小、下载方式、local path、SHA256 manifest。
- 实验用途、商用风险、runtime integration 风险。

## 4. 当前事实基线 / Current Baseline Facts

| 项目 / Item | 当前事实 / Current fact |
| --- | --- |
| Win11 model depot | `K:\JOI_MODEL_DEPOT` |
| WSL2 path | `/mnt/k/JOI_MODEL_DEPOT` |
| OPC offline target root | `/data/joi-voice-lab/models` |
| HIMO-KL-JOI role | SSH Bastion / Control Plane / JOI Runtime / Debug Console only; 不存放大模型 |
| HuggingFace tiny smoke | 已完成；`sshleifer/tiny-gpt2` 下载与 manifest 流程通过 |
| HIMO-mediated transfer smoke | 已完成；WSL2 → HIMO nested SSH → OPC tar stream 成功 |
| MTRS evidence | 已归档为 `Docs/Manual_Test_Records/2026-05-31_wp-joi-model-depot-himo-mediated-transfer-smoke.md` |
| HuggingFace network | WSL2 直连曾 timeout；需要 v2rayN temporary proxy 才可访问 |
| ModelScope network | 当前可达；但 license 必须逐模型确认 |
| HIMO storage policy | 不作为 HuggingFace cache，不作为 model depot，不落盘大模型 |
| OPC policy | 仅在明确授权的 WP 中作为 GPU Offline Runtime 使用；默认离线加载 |

这些事实来自 Doc 61 与 MTRS 归档记录。网络可达、下载成功、传输成功，都不等同于 license 许可、商用许可或 runtime integration 许可。

## 5. 模型准入字段 / Model Admission Fields

后续每个候选模型进入下载或 OPC 实验前，至少需要记录以下字段。

| 字段 / Field | 说明 / Description |
| --- | --- |
| `model_name` | 模型名称或 repo id。 |
| `task_type` | TTS / ASR / embedding / reranker / small LLM / classifier / tooling。 |
| `source_platform` | HuggingFace / ModelScope / GitHub / original vendor。 |
| `original_repo` | 原始仓库；mirror 来源必须回查。 |
| `mirror_repo` | 若使用 mirror，记录 mirror 地址与平台。 |
| `license` | 明确 license 文本或 license 字段；空值即授权不明确。 |
| `license_verification_status` | `verified` / `missing` / `conflicting` / `needs_external_verification`。 |
| `commercial_use_allowed` | `yes` / `no` / `unclear`；不得用下载成功推断。 |
| `redistribution_allowed` | `yes` / `no` / `unclear`。 |
| `finetune_allowed` | `yes` / `no` / `unclear`。 |
| `gated_model` | 是否需要登录、token、approval 或访问门禁。 |
| `model_size_estimate` | 下载前预估大小；超过预期必须 stop。 |
| `download_method` | `hf download` / ModelScope `snapshot_download` / git-lfs / vendor package 等。 |
| `local_path_win11` | Win11 depot 目标路径，禁止 OneDrive。 |
| `local_path_opc` | OPC offline runtime 目标路径。 |
| `sha256_manifest_required` | 默认 `yes`。 |
| `risk_level` | `low` / `medium` / `high` / `blocked`。 |
| `recommendation` | `reject` / `metadata_only` / `tiny_smoke_only` / `experimental_local_download` / `opc_experiment_candidate` / `runtime_candidate_later`。 |
| `notes` | 证据、红线、open questions。 |

## 6. 初始候选类型 / Candidate Categories

本 WP 不强行决定最终模型，只建立候选池分类。

| 类型 / Category | 当前状态 / Current state | 下一步 / Next step |
| --- | --- | --- |
| 中文 TTS / Chinese TTS | CosyVoice SFT 路线已有 repo evidence；`中文女` 已被淘汰为 JOI baseline | 继续 license / speaker / quality 分离审查；不要直接进入 runtime |
| ASR / Speech Recognition | repo 内未形成具体下载候选清单 | Needs external verification |
| embedding / reranker | repo 内未形成具体下载候选清单 | Needs external verification |
| small LLM / local routing | `sshleifer/tiny-gpt2` 仅是 smoke artifact，不是 runtime 候选 | 另开 candidate review |
| affect / intent / safety classifier | repo 中已有 affect / safety governance，但无本 WP 可下载模型候选 | Needs external verification |
| micro-response asset tooling | Doc 58 定义 synthetic asset plan；不等同于模型准入 | 需要独立 source/license review |

## 7. 已知候选与项目内证据 / Known Candidates from Repo Evidence

本节只记录 repo 内已有证据；未验证外部事实不得写成已确认。

| 模型 / Model | 类型 / Type | Repo evidence | License 状态 / License status | 当前判断 / Current recommendation |
| --- | --- | --- | --- | --- |
| `iic/CosyVoice-300M-SFT` | Chinese TTS / SFT default speaker | Doc 59 记录 OPC synthetic-only SFT smoke 成功；Doc 60 记录 Owner 听感评估 | ModelScope license field observed empty；授权不明确 | 技术路线可继续实验；`spk_id=中文女` 已被淘汰；不得进入商用、公开发布或 runtime integration |
| `CosyVoice-300M-SFT / spk_id=中文女` | SFT speaker candidate | Doc 60：中文自然度 `2/5`，柔和感 `1/5`，JOI 在场感 `1/5`，情绪贴合 `1/5` | 同上，license unclear | rejected as JOI Voice baseline candidate |
| `CosyVoice2-0.5B` | Voice / TTS route | Doc 60：no-reference smoke 仍因 `prompt_wav` requirement blocked | Needs external verification | blocked for current no-reference route; any future use needs voice-mode governance |
| `sshleifer/tiny-gpt2` | HuggingFace tiny smoke / small LLM fixture | MTRS record：Win11/WSL2 download smoke + HIMO-mediated transfer smoke + SHA256 pass | License not reviewed in this WP; not treated as candidate | 仅为 pipeline smoke artifact；not JOI runtime candidate |
| 未列名 ASR / embedding / reranker / classifier candidates | Candidate categories | 当前 repo evidence 不足以列为具体模型 | Needs external verification | metadata/license review only before any download |

## 8. License 审查规则 / License Review Rules

1. **无 LICENSE = 授权不明确 / Missing LICENSE means unclear authorization.** 不能把无 license 字段的模型写成免费商用。
2. **ModelScope mirror 必须回查 original repo.** 只看 mirror 页面不够。
3. **HuggingFace model card license 必须交叉确认.** 需要与 original repo、官方 README、paper 或 vendor license 对齐。
4. **gated model 必须记录权限来源，但不得写 token.** 记录 approval source，不记录 token 本体。
5. **可下载不等于可商用.** Downloadable does not mean commercial-use allowed.
6. **可实验不等于可发布.** Experimental use does not mean public release allowed.
7. **可微调不等于可再分发.** Finetune permission does not imply redistribution permission.
8. **未验证不得进入正式商业或公开发布链路.** Unverified models cannot enter commercial or public release paths.
9. **license 冲突时取更保守结论.** If source pages conflict, treat as blocked until Owner/legal review.
10. **模型权重不得进入 Git.** Weights, cache, generated media, and intermediate artifacts stay outside the repo.

## 9. 下载授权等级 / Download Authorization Levels

每一级都需要 Owner 在具体 WP 中明确授权；本文不授予任何一级的实际执行权限。

| 等级 / Level | 含义 / Meaning | 需要的 Owner approval / Required approval |
| --- | --- | --- |
| `No download` | 只记录候选名或拒绝项 | 当前默认状态 |
| `Tiny smoke only` | 仅下载极小公开测试模型验证链路 | 明确指定 model id、大小上限、路径与 manifest |
| `Metadata/license review only` | 只读检查 model card / license / file list | 明确禁止 snapshot/download |
| `Experimental local download` | 下载到 Win11 depot，仅本地实验 | license 不阻塞、大小预估、manifest 路径、proxy 策略 |
| `OPC offline experiment` | 同步到 OPC 并离线加载或实验 | 前置 transfer smoke、OPC path、no runtime integration、redlines |
| `Runtime integration candidate` | 可进入未来 runtime design / provider evaluation | 需要独立 Design Memo / DEC assessment；不得自动接入 |
| `Commercial/public release candidate` | 可考虑商用或公开发布候选 | 需要 Owner + legal review；license 必须明确允许目标用途 |

## 10. 红线 / Redlines

- 不下载大模型。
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

## 11. Stop Conditions

后续任何模型 WP 遇到以下情况必须停止并报告 Owner：

- license 缺失、空字段或无法确认。
- 来源是 mirror 但找不到 original repo。
- gated model 需要 token、login、approval 或 secret。
- 模型大小超出预期或下载路径不明确。
- WP 未明确授权但步骤需要连接 OPC。
- WP 未明确授权但步骤需要下载真实模型。
- 需要使用用户真实声音、reference audio、`prompt_wav`、voice clone、speaker adaptation 或 fine-tune。
- 需要商用判断、公开发布判断或法律解释。
- 需要 runtime integration、provider wiring、endpoint/schema/WebSocket change。
- 需要修改 HIMO / OPC / Windows / WSL 系统代理或 SSH config。

## 12. 非声明 / Non-claims

- 本文不是 DEC。
- 本文不授权下载任何模型。
- 本文不授权商用、公开发布或 roadshow/public demo use。
- 本文不授权 runtime integration。
- 本文不替代法律审查或 Owner commercial-use review。
- 本文不声明任何候选模型已经适合 JOI 正式使用。
- 本文不替代 Doc 61 runbook。
- 本文不修改 MTRS 规则，不替代 Doc 51。
- 本文不修改 `DOC_MANIFEST.json` 的 `required_reading` 或 `core_docs`。
- 本文不授权 OPC / model depot 操作、model download、generated media 或 external compute work。

## 13. 下一步建议 / Next Steps

可选后续 WP，只能在 Owner 单独 kickoff 后执行：

1. `WP-MODEL-LICENSE-VERIFY-HF-CANDIDATES-01`
   对 HuggingFace 候选只读检查 model card、license、file list 与 original repo，不下载模型。

2. `WP-MODEL-LICENSE-VERIFY-MODELSCOPE-CANDIDATES-01`
   对 ModelScope / 魔搭候选只读检查 license 与 mirror/original repo 关系，不下载模型。

3. `WP-MODEL-DOWNLOAD-EXPERIMENTAL-CANDIDATE-01`
   在 license 与大小预检通过后，针对单个明确候选执行 Win11 depot experimental local download，并生成 SHA256 manifest；不得默认连接 OPC。

## 14. 交叉引用 / Cross-references

- `Docs/CURRENT_CONTEXT.md`
- `Docs/AI_DOCUMENT_FORMAT_STANDARD_zh.md`
- `Docs/61_Win11_Model_Depot_OPC_Offline_Runtime_Runbook_zh.md`
- `Docs/Manual_Test_Records/2026-05-31_wp-joi-model-depot-himo-mediated-transfer-smoke.md`
- `Docs/59_WP-VOICE-OPC-05D_CosyVoice_SFT_Eval_Record_zh.md`
- `Docs/60_WP-VOICE-OPC-05E_CosyVoice_SFT_Subjective_Listening_Eval_zh.md`
