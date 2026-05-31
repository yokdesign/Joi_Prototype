# Manual Test Record — JOI Model Depot HIMO-mediated Transfer Smoke

> 本文件遵循 [`Docs/51_Manual_Test_Record_System_zh.md`](../51_Manual_Test_Record_System_zh.md) §7 record schema。
>
> This record follows Doc 51 MTRS schema. It is evidence-only and does not enter `Docs/DOC_MANIFEST.json`; navigation is maintained through [`Docs/Manual_Test_Records/README.md`](./README.md) §3 Index.

---

## §0. Front-matter

| 字段 / Field | 值 / Value |
| --- | --- |
| `record_id` | `2026-05-31_wp-joi-model-depot-himo-mediated-transfer-smoke` |
| `work_package` | `WP-JOI-MODEL-DEPOT-HIMO-MEDIATED-TINY-TRANSFER-SMOKE-01` |
| `executed_at` | 2026-05-31（UTC+8） |
| `archived_at` | 2026-05-31（UTC+8） |
| `canonical_baseline` | `6920b89` (`docs(ops): add Win11 model depot OPC runbook`) |
| `executing_worker` | Win11 · Codex → WSL2 → HIMO-KL-JOI → OPC |
| `canonical_source` | HIMO-KL-JOI VPS（per DEC-076） |
| `status` | `Historical · Smoke Evidence · Non-frozen` |
| `supersedes` | （无） |
| `superseded_by` | （无） |
| `landed_via` | `WP-JOI-MODEL-DEPOT-HIMO-MEDIATED-TINY-TRANSFER-MTRS-ARCHIVE-01-REMOTE-RESUME` |

---

## §1. Session Metadata / 会话元数据

| 维度 / Dimension | 值 / Value |
| --- | --- |
| Source side / 源端 | Win11 / WSL2 model depot |
| Bastion side / 跳板端 | HIMO-KL-JOI |
| Target side / 目标端 | OPC 4x4090 offline runtime host |
| Model / 模型 | `sshleifer/tiny-gpt2` |
| Source path / 源路径 | `/mnt/k/JOI_MODEL_DEPOT/huggingface/smoke/sshleifer-tiny-gpt2` |
| Target path / 目标路径 | `/data/joi-voice-lab/models/smoke/sshleifer-tiny-gpt2` |
| Transfer method / 传输方式 | WSL2 `tar` stdout → `ssh himo-kl-joi` → HIMO nested SSH → OPC `tar` extract |
| HIMO landing / HIMO 落盘 | No model file or tar archive intentionally landed on HIMO |
| OPC private key handling / OPC 私钥处理 | OPC key stayed on HIMO; it was not copied to WSL2 and was not read by Codex |
| Model download / 模型下载 | No new model download during transfer smoke |
| Runtime activity / Runtime 行为 | No OPC inference, no training, no runtime integration |
| Git activity during smoke / smoke 期间 Git 行为 | No Git operation during transfer smoke |

---

## §2. Test Records / 测试记录

| # | scenario / step | endpoint or command class | expected | actual | status |
| --- | --- | --- | --- | --- | --- |
| 1 | HF tiny download smoke | HuggingFace public tiny model download to Win11/WSL2 depot | `sshleifer/tiny-gpt2` only; no login/token; size below 100 MB | Completed earlier; local source about `4.6M`; no token/login | PASS |
| 2 | Local manifest / SHA256 | Local `SHA256SUMS.txt` and JSON manifest generation | Manifest and SHA256 evidence available before transfer | `SHA256SUMS.txt` present; manifest path recorded under `K:\JOI_MODEL_DEPOT\manifests` | PASS |
| 3 | HIMO explicit OPC SSH verification | HIMO explicit `ssh -i <approved HIMO-side OPC key>` hostname marker | HIMO can reach OPC read-only without exposing key content | OPC hostname `notebook-20260520-172330-fa8c-7c6d87f895-9kxrg`; marker `OPC_CONNECT_OK` | PASS |
| 4 | HIMO-mediated tar stream transfer | Stream tar from WSL2 through HIMO nested SSH to OPC target directory | Data may pass through HIMO but must not land on HIMO | First quoted command shape failed before writing files; OPC target verified still empty; direct tar stream rerun succeeded with `TAR_STREAM_EXTRACT_OK` | PASS |
| 5 | OPC target verification | OPC `du`, `find`, and `sha256sum -c SHA256SUMS.txt` | Target has expected tiny model files; SHA256 passes | Target size `4.7M`; file count `21`; SHA256 check `pass` | PASS |

---

## §3. Evidence Items / 证据项

| Evidence / 证据 | Value / 值 |
| --- | --- |
| Final transfer report | `K:\JOI_MODEL_DEPOT\manifests\himo-mediated-tiny-transfer-smoke-001.report.md` |
| HF tiny download report | `K:\JOI_MODEL_DEPOT\manifests\hf-tiny-download-smoke-001.report.md` |
| HF tiny download manifest | `K:\JOI_MODEL_DEPOT\manifests\hf-tiny-download-smoke-001.manifest.json` |
| Local SHA256SUMS | `K:\JOI_MODEL_DEPOT\huggingface\smoke\sshleifer-tiny-gpt2\SHA256SUMS.txt` |
| HIMO explicit OPC SSH verify report | `K:\JOI_MODEL_DEPOT\manifests\himo-opc-explicit-ssh-verify-001.report.md` |
| OPC target size | `4.7M` |
| OPC target file count | `21` |
| OPC SHA256 result | `pass`; every entry in `SHA256SUMS.txt` verified OK on OPC |
| Command class / 命令类别 | directory existence checks, target emptiness check, mkdir target smoke dir, streaming tar extract, size/list/SHA256 verification |
| Raw command disclosure / 原始命令披露 | Command classes are summarized; no private key content, token, or password is embedded |

### §3.1 关键事实摘要 / Key Fact Summary

- Source: `/mnt/k/JOI_MODEL_DEPOT/huggingface/smoke/sshleifer-tiny-gpt2`
- Target: `/data/joi-voice-lab/models/smoke/sshleifer-tiny-gpt2`
- Transfer method: WSL2 tar stream → HIMO nested SSH → OPC tar extract
- HIMO model landing: no
- OPC inference/training: no
- Token/login/private key read or copied: no
- Initial tar command shape failed before writing files; OPC target was verified still empty before retry.

---

## §4. Redaction Notes / 脱敏说明

| Redaction / 脱敏项 | Status / 状态 | Notes / 说明 |
| --- | --- | --- |
| No private key content | PASS | No private key content, PEM block, or key material is included. |
| No private key copy | PASS | OPC private key was not copied to WSL2 by this smoke or this archive. |
| No token | PASS | No HuggingFace token, GitHub token, cookie, or vendor credential is included. |
| No password | PASS | No password or passphrase is included. |
| No binary media | PASS | No `.wav`, `.mp3`, `.png`, `.mp4`, model binary, tar archive, or cache file is added to Git. |
| No model weights in Git | PASS | This record stores text evidence only; transferred model files remain outside Git. |
| Secret path handling | PASS | Path references are limited to already-approved operational paths and evidence paths. |
| Walla WEM | PASS | The Walla WEM untracked report was not read, staged, modified, moved, or deleted. |

---

## §5. Non-claims / 非声明

本 record / This record:

- 不授权大模型下载 / does not authorize large model downloads.
- 不授权 HuggingFace gated/private model download / does not prove or authorize gated/private model download.
- 不授权 OPC inference 或 training / does not authorize OPC inference or training.
- 不授权 Joi runtime integration / does not authorize runtime integration.
- 不授权 commercial use of any model / does not authorize commercial use of any model.
- 不复制 OPC key 到 WSL2 / does not copy the OPC key to WSL2.
- 不声明 HIMO-KL-JOI 可作为模型仓库 / does not make HIMO-KL-JOI a model depot.
- 不声明 HIMO 存放了模型文件 / does not store model files on HIMO-KL-JOI.
- 不修改 `src/**`、`tests/**`、`public/**`、frozen docs、`DECISION_LOG.md` 或 `Docs/DOC_MANIFEST.json`。
- 不替代 Doc 61 runbook；它只是一次 tiny transfer smoke 的 evidence record。

---

## §6. Cross-references / 交叉引用

- Doc 51: [`Docs/51_Manual_Test_Record_System_zh.md`](../51_Manual_Test_Record_System_zh.md)
- MTRS index: [`Docs/Manual_Test_Records/README.md`](./README.md)
- AI document format standard: [`Docs/AI_DOCUMENT_FORMAT_STANDARD_zh.md`](../AI_DOCUMENT_FORMAT_STANDARD_zh.md)
- Doc 61 Win11 Model Depot / OPC runbook: [`Docs/61_Win11_Model_Depot_OPC_Offline_Runtime_Runbook_zh.md`](../61_Win11_Model_Depot_OPC_Offline_Runtime_Runbook_zh.md)
- Local evidence directory: `K:\JOI_MODEL_DEPOT\manifests`
- Related reports:
  - `himo-mediated-tiny-transfer-smoke-001.report.md`
  - `himo-opc-explicit-ssh-verify-001.report.md`
  - `hf-tiny-download-smoke-001.report.md`
  - `hf-tiny-download-smoke-001.manifest.json`
