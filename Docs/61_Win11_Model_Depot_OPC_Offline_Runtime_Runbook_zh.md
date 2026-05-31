# 61_Win11_Model_Depot_OPC_Offline_Runtime_Runbook_zh.md

| 字段 / Field | 值 / Value |
| --- | --- |
| 文档状态 / Document Status | Operational · Runbook · Non-frozen |
| WP | CHORE-CONTEXT-MODEL-DEPOT-OPC-RUNBOOK-01 |
| Baseline | ffe2143 |
| Date | 2026-05-31 |
| Execution side | HIMO-KL-JOI / Codex or Cursor |
| Repo | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | docs-only runbook · NOT DEC · no runtime authorization |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Frozen impact | none |

## 1. 目的 / Purpose

本文记录当前 JOI 模型仓库与 OPC offline runtime 的操作链路，用于后续模型下载、整理、SHA256 manifest、license 登记、以及 Win11 到 OPC 的同步设计参考。

本文是 docs/governance + runbook，不执行模型下载，不连接 OPC，不修改 runtime，不授权商业发布，不替代任何 DEC。

## 2. 适用范围 / Applicable Scope

适用范围：

- Win11 模型仓库目录标准。
- WSL2 中执行本地模型整理、manifest、SHA256、网络预检的操作面。
- HIMO-KL-JOI 作为 SSH Bastion / Control Plane / JOI Runtime / Debug Console 的职责边界。
- OPC 作为 GPU Offline Runtime 的离线加载原则。
- HuggingFace / ModelScope 来源与 license 记录要求。

不适用范围：

- 不下载 HuggingFace / ModelScope 大模型。
- 不传输模型到 OPC。
- 不连接 OPC。
- 不启动推理、训练或 runtime integration。
- 不写 token、secret、password、private key。
- 不修改 `src/**`、`tests/**`、`public/**` 或 frozen docs。

## 3. 当前架构 / Current Architecture

当前模型链路为：

```text
Win11 Model Depot
  -> HIMO-KL-JOI SSH Bastion / Control Plane
  -> OPC GPU Offline Runtime
```

角色划分：

| 节点 / Endpoint | 角色 / Role | 不做什么 / Non-role |
| --- | --- | --- |
| Win11 | 模型下载端 / Model Depot owner | 不作为 JOI canonical repo；不把模型放进 OneDrive 临时目录 |
| WSL2 Ubuntu | Linux 操作面 / local tooling surface | 不直接代表 OPC；不写系统级代理配置 |
| HIMO-KL-JOI | SSH Bastion / Control Plane / JOI Runtime / Debug Console | 不存放大模型；不作为 HuggingFace cache；不作为模型仓库 |
| OPC | GPU Offline Runtime / 模型推理训练端 | 不作为 canonical repo；不写入 JOI Git 仓库 |

正式 JOI repo 仍为 HIMO-KL-JOI：

```text
/home/agent/Joi_Prototype
```

OneDrive 临时 unborn repo：

```text
C:\Users\great\OneDrive\Documentos\New project
```

该目录不是正式 repo，不是模型仓库，仅保留 review package 历史。

## 4. 执行端职责 / Endpoint Roles

### 4.1 Win11 Model Depot

Win11 是大容量模型下载与本地保存端。正式模型仓库路径为：

```text
K:\JOI_MODEL_DEPOT
```

该目录不是 Git repo，不应 `git init`，不应进入 OneDrive，不应参与 JOI runtime commit。

### 4.2 WSL2 Operating Surface

模型整理、manifest、SHA256、rsync dry-run、Linux 工具链检查，必须通过 WSL2 执行。当前 distro 为：

```text
Ubuntu
```

当前 WSL version：

```text
2
```

WSL2 路径为：

```text
/mnt/k/JOI_MODEL_DEPOT
```

当前已确认可用工具：

- `python3`
- `ssh`
- `rsync`
- `sha256sum`

Python tooling venv 目标路径：

```text
~/.venvs/joi-model-depot
```

不要把 venv 放在：

```text
/mnt/k/JOI_MODEL_DEPOT/.venv
```

### 4.3 HIMO-KL-JOI Bastion / Control Plane

HIMO-KL-JOI 只承担：

- SSH Bastion。
- Control Plane。
- JOI Runtime。
- Debug Console。
- canonical repo hosting：`/home/agent/Joi_Prototype`。

HIMO-KL-JOI 不承担：

- 不存放 HuggingFace / ModelScope 大模型。
- 不作为 HuggingFace cache。
- 不作为长期模型仓库。
- 不作为 GPU offline inference target。

### 4.4 OPC Offline Runtime

OPC 是 GPU Offline Runtime / 模型推理训练端。模型应在 OPC 本地路径中离线加载，不应依赖运行时公网下载。

OPC 侧推荐离线加载环境：

```bash
export HF_HUB_OFFLINE=1
export TRANSFORMERS_OFFLINE=1
```

代码侧加载应使用：

```python
local_files_only=True
```

## 5. 路径规范 / Path Standard

Win11 模型仓库结构：

```text
K:\JOI_MODEL_DEPOT
K:\JOI_MODEL_DEPOT\huggingface
K:\JOI_MODEL_DEPOT\modelscope
K:\JOI_MODEL_DEPOT\manifests
K:\JOI_MODEL_DEPOT\licenses
K:\JOI_MODEL_DEPOT\incoming
```

WSL2 对应路径：

```text
/mnt/k/JOI_MODEL_DEPOT
/mnt/k/JOI_MODEL_DEPOT/huggingface
/mnt/k/JOI_MODEL_DEPOT/modelscope
/mnt/k/JOI_MODEL_DEPOT/manifests
/mnt/k/JOI_MODEL_DEPOT/licenses
/mnt/k/JOI_MODEL_DEPOT/incoming
```

目录用途：

| 目录 / Directory | 用途 / Purpose |
| --- | --- |
| `huggingface` | HuggingFace 模型本地仓库 |
| `modelscope` | ModelScope / 魔搭模型本地仓库 |
| `manifests` | SHA256 manifest、dry-run report、network/tooling report |
| `licenses` | LICENSE、README、model card、授权截图或来源说明 |
| `incoming` | 临时接收 / 待整理模型与测试文件 |

## 6. Win11 模型仓库 / Win11 Model Depot

`K:\JOI_MODEL_DEPOT` 是 Win11 的正式模型仓库。它不是 Git repo，不进入 OneDrive，不承载 JOI runtime source，不写入 GitHub mirror。

模型文件、cache、large weights、generated media 不得复制进：

```text
/home/agent/Joi_Prototype
C:\Users\great\OneDrive\Documentos\New project
```

模型进入 depot 前应先记录来源、license、revision、local path、manifest path。授权不明时，只能进入本地实验，不得进入正式商业或公开发布链路。

## 7. WSL2 操作环境 / WSL2 Operating Surface

后续涉及模型下载、模型整理、SHA256 manifest、rsync、SSH 到 OPC 的任务，默认通过：

```powershell
wsl -d Ubuntu -- bash -lc "COMMAND_HERE"
```

WSL2 操作原则：

- 不在 Windows PowerShell 当前目录直接执行 Linux 命令。
- 不把模型工具链写入 JOI repo。
- 不把 venv 放在 model depot 内部。
- 不写入 `~/.bashrc`、`~/.profile`、`/etc/environment` 等全局代理配置。
- 不写 token、password、private key。

工具 venv：

```text
~/.venvs/joi-model-depot
```

## 8. HuggingFace / ModelScope 网络状态

当前观测：

| 来源 / Source | 当前状态 / Current state | 规则 / Rule |
| --- | --- | --- |
| HuggingFace | WSL2 当前直连不稳定；`huggingface.co` 曾超时 | 暂不授权大模型下载；后续需先做 network/tooling preflight |
| ModelScope / 魔搭 | 当前可达 | 可用于候选下载，但必须逐模型确认 license 与来源 |
| GitHub / 原厂仓库 | 可作为 source-of-truth reference | mirror model 必须回查 original repo |

网络可达不等于授权可用。下载成功也不等于 commercial use allowed。

## 9. License / Model Source Policy

模型准入必须记录：

- model_name。
- source_platform。
- original_repo。
- mirror_repo。
- download_date。
- revision_or_commit。
- license。
- commercial_use_allowed。
- redistribution_allowed。
- finetune_allowed。
- gated_model。
- local_path_win11。
- local_path_opc。
- sha256_manifest。
- notes。

规则：

1. license 明确且允许目标用途：可进入候选。
2. license 缺失：仅允许实验，不进入正式发布。
3. 来源为 mirror：必须回查 original repo。
4. gated model：必须记录 token 权限来源，但不得写 token 本体。
5. ModelScope 模型如果没有 LICENSE，视为授权状态不明确，不默认进入 JOI 正式商业或公开发布链路。

## 10. Manifest / SHA256 流程

每个模型目录进入候选前，应生成 manifest 与 SHA256 列表。

推荐产物：

```text
/mnt/k/JOI_MODEL_DEPOT/manifests/<model-name>.manifest.json
/mnt/k/JOI_MODEL_DEPOT/manifests/<model-name>.SHA256SUMS.txt
/mnt/k/JOI_MODEL_DEPOT/licenses/<model-name>/LICENSE
/mnt/k/JOI_MODEL_DEPOT/licenses/<model-name>/README.md
```

manifest 至少包含：

- root_path。
- generated_at。
- source metadata。
- files[]。
- relative_path。
- size_bytes。
- sha256。

失败恢复原则：

- 断线后优先用 `rsync --partial` 续传。
- 校验 manifest。
- 重新生成 SHA256。
- 不从头重传，除非 manifest 显示本地文件损坏。

## 11. rsync / ProxyJump 同步原则

正式同步链路：

```text
Win11 Model Depot -> HIMO-KL-JOI Bastion -> OPC Offline Runtime
```

HIMO-KL-JOI 只做 ProxyJump，不落盘大模型。

推荐原则：

- 先传 1GB 测试文件观察链路与流量，再传大模型。
- 使用 manifest 与 SHA256 校验完整性。
- 使用 `rsync -avP --partial` 支持断点续传。
- 不在脚本中硬编码 password、token、private key。
- 不将 model weights、cache、generated media 放入 Git。

示例形态，具体 host alias 与 key 管理由 Owner 单独配置：

```bash
rsync -avP --partial \
  /mnt/k/JOI_MODEL_DEPOT/huggingface/MODEL_NAME/ \
  opc:/data/joi-voice-lab/models/MODEL_NAME/
```

## 12. 红线 / Redlines

本 runbook 不授权：

- 下载任何模型。
- 连接 OPC。
- 传输模型到 OPC。
- 启动 inference / training。
- 接入 JOI runtime。
- 修改 `src/**`、`tests/**`、`public/**`。
- 修改 `Docs/00_*` 到 `Docs/26_*`。
- 修改 `package.json` 或 lockfile。
- 写入 secret、token、password、private key。
- 编辑 Google Drive mirror。
- 读取、修改、stage、删除、移动 Walla WEM untracked report。
- 将 wav、model weights、cache、intermediate output 放入 Git。

## 13. Stop Conditions

遇到以下情况应停止并回报 Owner：

1. 需要真实下载模型。
2. 需要连接 OPC 或修改 OPC 环境。
3. 需要读取或写入 secret / token / private key。
4. 模型 license 缺失但任务要求进入正式发布链路。
5. 模型来源为 mirror 但无法确认 original repo。
6. 需要修改 frozen docs、runtime、src、tests、public 或 package metadata。
7. 需要新增 dependency。
8. 需要把模型、cache、generated media 放入 Git。
9. HIMO-KL-JOI 被要求存放大模型或作为 HuggingFace cache。
10. Walla WEM untracked report 需要被读取或触碰。

## 14. Validation / Evidence

本 docs-only runbook landing 应验证：

```bash
git status --short
python3 -m json.tool Docs/DOC_MANIFEST.json >/dev/null && echo DOC_MANIFEST_JSON_OK
git diff --check
git diff --stat
```

同时执行 Owner 指定的工具层残留关键词检查，以及旧式人工工时表述检查。为避免文档自命中，本 runbook 不内嵌这些 grep pattern 的字面量。

运行模型下载或远程同步前，应另开 WP 并重新验证：

- model source 与 license。
- model depot path。
- WSL2 tooling。
- network status。
- manifest generator。
- OPC target path。
- rsync dry-run 或 small-file smoke。

## 15. 非声明 / Non-claims

本文不是 DEC。

本文不替代：

- `DECISION_LOG.md`。
- `Docs/DOC_MANIFEST.json`。
- `Docs/AI_DOCUMENT_FORMAT_STANDARD_zh.md`。
- `Docs/CURRENT_CONTEXT.md`。

本文不声明：

- HuggingFace 当前可稳定下载大模型。
- ModelScope 模型默认可商用。
- 任何模型可进入 JOI 正式商业或公开发布链路。
- HIMO-KL-JOI 可以存放大模型。
- OPC 已经接入 JOI runtime。
- 当前 WP 已完成任何模型下载、模型传输、模型加载、inference 或 training。

## 16. Handoff / Checkpoint

后续相关 WP 应在 checkpoint 中报告：

- 使用的 model depot path。
- source_platform 与 original_repo。
- license 观察值与 Owner review 状态。
- SHA256 manifest path。
- Win11 local path。
- OPC local path。
- 是否使用 ProxyJump。
- 是否使用 `HF_HUB_OFFLINE=1` / `TRANSFORMERS_OFFLINE=1` / `local_files_only=True`。
- 是否下载模型、传输模型、加载模型、运行 inference。
- 是否触碰 JOI runtime、Git、Walla WEM、Google Drive mirror、secrets。

End of runbook.
