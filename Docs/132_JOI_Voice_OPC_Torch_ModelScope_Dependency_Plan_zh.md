# 132_JOI_Voice_OPC_Torch_ModelScope_Dependency_Plan_zh

> 本文是 `WP-VOICE-OPC-04C-TORCH-MODELSCOPE-DEPENDENCY-PLAN` 的 plan-only 定稿。它在不下载模型、不安装、不接入 runtime 的前提下，为 OPC 4×4090 语音实验环境锁定一套可核验的 CUDA-capable PyTorch + ModelScope-first 依赖方案，作为后续真实 TTS 基准（`WP-VOICE-OPC-05`）与真实 ASR 基准（`WP-VOICE-OPC-06`）的安装前置。
>
> This document is the plan-only checkpoint for `WP-VOICE-OPC-04C-TORCH-MODELSCOPE-DEPENDENCY-PLAN`. Without downloading models, installing, or integrating runtime, it locks a verifiable CUDA-capable PyTorch + ModelScope-first dependency set for the OPC 4×4090 voice lab, as the install prerequisite for the later real TTS benchmark (`WP-VOICE-OPC-05`) and real ASR benchmark (`WP-VOICE-OPC-06`).

## 1. 文档状态 / Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/132_JOI_Voice_OPC_Torch_ModelScope_Dependency_Plan_zh.md` |
| 状态 / Status | Operational · Plan-only Memo · Non-frozen |
| WP | `WP-VOICE-OPC-04C-TORCH-MODELSCOPE-DEPENDENCY-PLAN` |
| Applicable Base | `af12d61`（`dec(governance): reconcile frozen Docs/01 Phase-1 scope with PRD v2.2 (DEC-113)`） |
| 日期 / Date | 2026-06-07 (UTC+8) |
| 执行端 / Execution side | Win11 / Cursor / Opus → Remote SSH → HIMO-KL-JOI；依赖安装将来由 HIMO-KL-JOI SSH 到 OPC 执行 |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | docs-only · Plan-only · NOT DEC · NOT install authorization · NOT model download authorization · NOT runtime authorization |
| Frozen impact | none |
| Does NOT change | runtime, `src/**`, tests, public assets, package.json/lockfile, model weights, audio, OPC config |

## 0. 一句话定义 / One-line Definition

在 OPC 既有 `voice-py310`（micromamba / Python 3.10.20）环境基础上，锁定 `torch==2.3.1` + `torchaudio==2.3.1`（cu121 wheel）+ ModelScope-first 包集，并明确 `pynini` 必须经 conda-forge 先装的关键约束；本文只产出可核验的安装方案与验证步骤，不执行任何安装或下载。

On top of the OPC's existing `voice-py310` (micromamba / Python 3.10.20) environment, lock `torch==2.3.1` + `torchaudio==2.3.1` (cu121 wheel) plus a ModelScope-first package set, and make explicit the critical constraint that `pynini` must be installed first via conda-forge; this document only produces a verifiable install plan and validation steps, and executes no install or download.

## 2. 当前状态 / Current State（OPC 环境复核）

依据 `tools/voice-lab/opc_env_status_20260529.md`（`WP-VOICE-OPC-04B`）：

| 项 / Item | 值 / Value |
| --- | --- |
| GPU | 4 × NVIDIA GeForce RTX 4090（Ada，sm_89），24564 MiB/卡 |
| Driver | `595.71.05`，驱动报告 CUDA `13.2`（向前兼容，可运行更低 CUDA runtime 的 wheel） |
| 容器 / Container | 无 Docker（no-Docker 策略） |
| Python env | micromamba `2.6.2`；env `/data/joi-voice-lab/envs/voice-py310`；Python `3.10.20`；pip `26.1.1` |
| 缓存 / Cache | `MODELSCOPE_CACHE=/data/joi-voice-lab/cache/modelscope`；`HF_HOME=/data/joi-voice-lab/cache/huggingface` |
| 网络 / Network | ModelScope HTTP 200 OK；HuggingFace 10s 超时 → **ModelScope-first** |
| 磁盘 / Disk | root overlay 约 7.0T 总 / 约 6.5T 可用 |
| 已装 / Installed | **尚未安装** torch / torchaudio / modelscope / funasr / cosyvoice / f5-tts |

关键含义：驱动 `595.71.05`（CUDA 13.2 capable）对 `cu121` 等较低 CUDA runtime wheel **向前兼容**；因此无需追新到 CUDA 13.x toolkit，选用稳定的 `cu121` torch wheel 即可在 4090 上获得 GPU 加速。

Key implication: driver `595.71.05` (CUDA 13.2 capable) is forward-compatible with lower CUDA-runtime wheels such as `cu121`; no need to chase a CUDA 13.x toolkit — a stable `cu121` torch wheel gives GPU acceleration on the 4090.

## 3. 范围 / Scope

仅产出依赖锁定方案 + 安装顺序 + 验证步骤 + 风险回退。复用既有 `/data/joi-voice-lab` 与 `voice-py310`。不下载模型、不安装包、不跑推理、不接 runtime。

Only produce the dependency lock + install order + validation steps + risk fallbacks. Reuse the existing `/data/joi-voice-lab` and `voice-py310`. No model download, no package install, no inference, no runtime integration.

## 4. 非目标 / Non-goals

不安装任何包、不下载模型权重、不训练 / 微调、不接入 `src/providers/**`、不改 runtime contract / endpoint / schema / WebSocket、不新增 npm 依赖、不录真人语音、不调用云 / API、不入 Git 任何 binary / 模型 / 音频、不改 OPC 系统配置、不预占 DEC 编号。

No package install, no model-weight download, no train/fine-tune, no `src/providers/**` integration, no runtime contract / endpoint / schema / WebSocket change, no npm dependency, no real-voice recording, no cloud/API call, no binary/model/audio added to Git, no OPC system-config change, no DEC-number reservation.

## 5. 依赖事实核对 / Verified Dependency Facts

> 联网核对于 2026-06-07。来源：FunAudioLLM/CosyVoice `requirements.txt`（DeepWiki 镜像，ref `ace7c47f`）、CosyVoice 安装文档、modelscope/FunASR 安装文档与 SenseVoiceSmall README。版本以这些上游为准；安装时仍需以 OPC 上实际拉到的 `requirements.txt` 为最终真相。
> Verified online 2026-06-07. Sources: FunAudioLLM/CosyVoice `requirements.txt` (DeepWiki mirror, ref `ace7c47f`), CosyVoice install docs, modelscope/FunASR install docs, and the SenseVoiceSmall README. Versions follow upstream; at install time the `requirements.txt` actually fetched on the OPC remains the final truth.

### 5.1 CosyVoice（TTS 主路线 / primary TTS route）

| 包 / Package | 版本 / Version | 说明 / Note |
| --- | --- | --- |
| Python | 3.10 | 仅 3.10 经测试（OPC 已是 3.10.20 ✓） |
| `torch` | `2.3.1` | cu121 wheel（`--extra-index-url https://download.pytorch.org/whl/cu121`） |
| `torchaudio` | `2.3.1` | 必须与 torch 版本严格一致 |
| `transformers` | `4.51.3` | Qwen2 支持 |
| `modelscope` | `1.20.0` | `snapshot_download()` 模型下载 |
| `onnxruntime-gpu` | `1.18.0` | Linux；ONNX 推理 |
| `numpy` | `1.26.4` | — |
| `librosa` | `0.10.2` / `soundfile` `0.12.1` | 音频 IO |
| `wetext` | `0.0.4` | 文本归一化兜底（无 ttsfrd 时用） |
| `lightning` `2.2.4` / `deepspeed` `0.15.1` | — | 训练用，推理可不强求（见 §9） |
| **`pynini`** | **`2.1.5`** | **WeTextProcessing 依赖；必须经 conda-forge 安装，不能纯 pip**（关键痛点） |
| `ttsfrd` / `ttsfrd_dependency` | `0.4.2` / `0.1`（cp310 wheel，ModelScope 托管） | 可选；不装则 WeTextProcessing 兜底 |

约束：CosyVoice 仓库需 `git clone --recursive`（含 Matcha-TTS 子模块）。

Constraint: the CosyVoice repo needs `git clone --recursive` (includes the Matcha-TTS submodule).

### 5.2 FunASR / SenseVoiceSmall（ASR 主路线 / primary ASR route）

| 包 / Package | 版本 / Version | 说明 / Note |
| --- | --- | --- |
| Python | `>=3.8` | OPC 3.10.20 ✓ |
| `torch` | `>=1.13` | `2.3.1` 满足；可与 CosyVoice 共用同一 torch |
| `torchaudio` | 与 torch 匹配 | — |
| `funasr` | latest（`pip install -U funasr`） | AutoModel API |
| `modelscope` | `>=1.20`（`pip install -U modelscope`） | 模型下载 |
| 模型 / Model | `iic/SenseVoiceSmall`（234M，zh/yue/en/ja/ko + 情感 + 事件） | 配 `fsmn-vad` |

关键结论：**FunASR 的 torch 约束比 CosyVoice 宽松（`>=1.13` vs `==2.3.1`）**，因此 `torch==2.3.1` 可同时满足两条路线；CUDA wheel 选型由 CosyVoice 的较严约束主导。

Key conclusion: **FunASR's torch constraint is looser than CosyVoice's (`>=1.13` vs `==2.3.1`)**, so `torch==2.3.1` satisfies both routes; the CUDA-wheel choice is driven by CosyVoice's stricter pin.

## 6. 锁定方案 / Locked Dependency Plan

### 6.1 CUDA / torch wheel（锁定 / locked）

锁定 `torch==2.3.1` + `torchaudio==2.3.1`，使用 **cu121** wheel。理由：(1) CosyVoice 官方 `requirements.txt` 即 cu121 pin；(2) cu121 在 4090（sm_89）+ 驱动 595 上向前兼容、稳定；(3) 同一 torch 同时满足 FunASR。**不**追 CUDA 13.x toolkit / nightly torch。

Lock `torch==2.3.1` + `torchaudio==2.3.1` on the **cu121** wheel. Rationale: (1) CosyVoice's official `requirements.txt` pins cu121; (2) cu121 is forward-compatible and stable on the 4090 (sm_89) + driver 595; (3) the same torch also satisfies FunASR. Do **not** chase a CUDA 13.x toolkit / nightly torch.

### 6.2 环境隔离策略 / Environment isolation（推荐双环境 / two-env recommended）

| 方案 / Option | 描述 | 利 / Pros | 弊 / Cons | 结论 |
| --- | --- | --- | --- | --- |
| **A 双环境（推荐）** | `voice-tts-py310`（CosyVoice，紧 pin）+ `voice-asr-py310`（FunASR/SenseVoice，宽松） | TTS 的紧 pin（transformers 4.51.3 / deepspeed / lightning）不被 ASR 依赖扰动；故障隔离；可分别重建 | 两份 torch 占盘（约 +5–7 GB，OPC 6.5T 充足） | **采纳** |
| B 单共享环境 | 一个 env 同时装 CosyVoice + FunASR | 省盘 / 省一次 torch 下载 | CosyVoice 紧 pin 与 funasr 传递依赖潜在冲突，排障更难 | 仅在盘紧/时间紧时回退 |

OPC 磁盘充足（约 6.5T 可用），故**首选方案 A 双环境**，以可靠性优先。既有 `voice-py310` 可保留为通用/暂存环境，或重命名复用为 TTS 环境（实施 WP 决定，不在本文执行）。

OPC disk is ample (~6.5T free), so **prefer Option A, two environments**, prioritizing reliability. The existing `voice-py310` can stay as a generic/scratch env or be reused/renamed as the TTS env (the implementation WP decides; not executed here).

### 6.3 ModelScope-first 缓存配置 / cache config（沿用 04B）

```bash
export MAMBA_ROOT_PREFIX=/data/joi-voice-lab/envs/micromamba-root
export MODELSCOPE_CACHE=/data/joi-voice-lab/cache/modelscope
export HF_HOME=/data/joi-voice-lab/cache/huggingface
export TRANSFORMERS_CACHE=/data/joi-voice-lab/cache/huggingface
export XDG_CACHE_HOME=/data/joi-voice-lab/cache
```

模型下载一律走 ModelScope（`iic/CosyVoice2-0.5B`、`iic/SenseVoiceSmall`、可选 `iic/CosyVoice-ttsfrd`）；HF 仅作未来回退。**本文不下载任何模型。**

All model downloads go through ModelScope (`iic/CosyVoice2-0.5B`, `iic/SenseVoiceSmall`, optionally `iic/CosyVoice-ttsfrd`); HF is a future fallback only. **This document downloads no model.**

## 7. 安装顺序 / Install Order（锁定步骤，本文不执行 / locked sequence, NOT executed here）

> 以下为后续 `WP-VOICE-OPC-05/06` 在 Owner kickoff 后执行的锁定顺序；本文仅记录，不运行任何一步。
> The following is the locked sequence to be executed by `WP-VOICE-OPC-05/06` after Owner kickoff; this document only records it and runs none of it.

TTS 环境（CosyVoice）：

```bash
# 1) 关键：pynini 必须先经 conda-forge 装（不能纯 pip）
micromamba create -p /data/joi-voice-lab/envs/voice-tts-py310 -c conda-forge python=3.10 pynini=2.1.5 -y
# 2) torch/torchaudio cu121（与 CosyVoice requirements 一致）
micromamba run -p /data/joi-voice-lab/envs/voice-tts-py310 \
  pip install torch==2.3.1 torchaudio==2.3.1 --extra-index-url https://download.pytorch.org/whl/cu121
# 3) 拉 CosyVoice 仓库（递归子模块）并装其 requirements
#    git clone --recursive https://github.com/FunAudioLLM/CosyVoice.git
#    pip install -r requirements.txt  （建议加国内镜像；onnxruntime-gpu==1.18.0 / transformers==4.51.3 等由该文件锁定）
# 4) 可选 ttsfrd（否则 WeTextProcessing 兜底）
```

ASR 环境（FunASR / SenseVoice）：

```bash
micromamba create -p /data/joi-voice-lab/envs/voice-asr-py310 python=3.10 -y
micromamba run -p /data/joi-voice-lab/envs/voice-asr-py310 \
  pip install torch==2.3.1 torchaudio==2.3.1 --extra-index-url https://download.pytorch.org/whl/cu121
micromamba run -p /data/joi-voice-lab/envs/voice-asr-py310 \
  pip install -U funasr modelscope huggingface_hub
```

顺序要点：**pynini 先于一切 pip**（用 micromamba/conda-forge）；torch/torchaudio 严格同版本；CosyVoice requirements 在 torch 之后；funasr 走宽松 pip。

Order notes: **pynini before any pip** (via micromamba/conda-forge); torch/torchaudio strictly same version; CosyVoice requirements after torch; funasr via lenient pip.

## 8. 验证计划 / Validation Plan（不下载模型 / no model download）

依赖装好后（在 05/06 阶段），用以下零模型 smoke 确认环境，而非跑推理：

After deps are installed (in the 05/06 phase), confirm the environment with these zero-model smokes rather than running inference:

```bash
# torch + CUDA 可见性（应为 True，且能看到 4090）
python -c "import torch,torchaudio;print(torch.__version__,torchaudio.__version__,torch.cuda.is_available(),torch.cuda.get_device_name(0))"
# CosyVoice 前端可导入（pynini/WeTextProcessing 链路通）
python -c "import cosyvoice; from cosyvoice.cli.cosyvoice import CosyVoice2; print('cosyvoice import ok')"
# FunASR 可导入
python -c "from funasr import AutoModel; print('funasr import ok')"
```

通过判据：`torch.cuda.is_available()==True`、设备名含 `4090`、三处 import 均成功、`pip check` 无致命冲突。**导入级 smoke 不需要任何模型权重。**

Pass criteria: `torch.cuda.is_available()==True`, device name contains `4090`, all three imports succeed, `pip check` shows no fatal conflict. **Import-level smoke needs no model weights.**

## 9. 风险与回退 / Risks & Fallbacks

| 风险 / Risk | 影响 | 回退 / Fallback |
| --- | --- | --- |
| `pynini` 纯 pip 编译失败 | CosyVoice 文本前端装不上 | 必走 conda-forge（micromamba），已在 §7 锁定 |
| `ttsfrd` cp310 wheel 拉取失败 | 文本归一化降级 | 用内置 WeTextProcessing 兜底（CosyVoice 默认支持） |
| `deepspeed==0.15.1` 编译重/慢 | 安装耗时或失败 | 推理路线可不强求 deepspeed；若 requirements 卡住，评估去除训练专用包（实施 WP 处理，不在本文） |
| `onnxruntime-gpu==1.18.0` 与 CUDA 兼容 | ONNX 加速回退 CPU | 可 `load_onnx=False` 走 PyTorch 路；非阻塞 |
| Fun-CosyVoice3-0.5B 仓库版本不兼容（Doc 记录 smoke BLOCKED） | CV3 路线受阻 | 本依赖方案以 **CosyVoice2-0.5B** 为基准引擎（smoke 已通过，rtf≈0.81）；CV3 仓库兼容性属模型/仓库问题，单列后续排查，与本 torch 依赖锁定无关 |
| HF 超时 | 模型/包从 HF 拉失败 | ModelScope-first；pip 走国内镜像 |

> 音色说明：canonical JOI v1 当时用 CosyVoice3 zero-shot 生成（Doc 记录 `2026-06-02_..._routeb-canonical-locked.md`）；但 OPC smoke 的可运行基准引擎是 CosyVoice2-0.5B。两者共用同一 `cosyvoice` 仓库 + torch 2.3.1 栈，本依赖锁定对二者均适用；CV3 能否进基准由后续仓库兼容性排查决定。
> Voice note: the canonical JOI v1 was generated with CosyVoice3 zero-shot, but the runnable benchmark engine from the OPC smoke is CosyVoice2-0.5B. Both share the same `cosyvoice` repo + torch 2.3.1 stack, so this dependency lock applies to both; whether CV3 enters the benchmark depends on a later repo-compatibility investigation.

## 10. 红线与非声明 / Redlines & Non-claims

- 本文 docs-only / plan-only：**不**安装任何包、**不**下载任何模型、**不**跑推理、**不**接 runtime。
- **不**改 `src/**` / `tests/**` / `public/**` / `package.json` / `package-lock.json` / `tsconfig.json` / 冻结 `Docs/00–26` / `DECISION_LOG.md` / 任何 DEC 语义。
- **不**入 Git 任何 `.wav/.mp3/.pt/.pth/.safetensors/.onnx`、模型权重或缓存。
- **不**录真人语音、**不**做未授权克隆、**不**用 vendor API key、**不**采集真实用户数据。
- **不**起 OPC 长驻服务、**不**改 OPC 系统配置、**不**触 HIMO 8891 runtime、**不**重启 runtime。
- 版本来自 2026-06-07 上游核对；安装时以 OPC 实际 `requirements.txt` 为最终真相，如有偏差以 upstream 为准并在 05/06 记录。
- 本文非模型下载授权、非安装授权、非 runtime 接入授权、非商用许可结论；**不**预占 DEC 编号。

- Docs-only / plan-only: installs no package, downloads no model, runs no inference, integrates no runtime.
- Changes no `src/**` / `tests/**` / `public/**` / `package.json` / `package-lock.json` / `tsconfig.json` / frozen `Docs/00–26` / `DECISION_LOG.md` / any DEC semantics.
- Adds no `.wav/.mp3/.pt/.pth/.safetensors/.onnx`, model weights, or cache to Git.
- No real-voice recording, no unauthorized cloning, no vendor API key, no real-user data.
- Starts no OPC long-running service, changes no OPC system config, touches no HIMO 8891 runtime, restarts no runtime.
- Versions are from a 2026-06-07 upstream check; at install time the OPC's actual `requirements.txt` is the final truth, with any deviation deferred to upstream and recorded in 05/06.
- This is not model-download authorization, not install authorization, not runtime-integration authorization, not a commercial-license conclusion; it reserves no DEC number.

## 11. 后续 / Next WP

- `WP-VOICE-OPC-05-TTS-BENCHMARK-IMPLEMENT` — 在 Owner kickoff 后，用本方案在 OPC 装 TTS 环境并对 CosyVoice2-0.5B 跑合成 smoke / 基准（产物留 OPC，repo 仅 markdown 指标）。
- `WP-VOICE-OPC-06-ASR-BENCHMARK-IMPLEMENT` — 在 Owner kickoff 后，用本方案装 ASR 环境并对 SenseVoiceSmall 跑合成/授权语料的识别 smoke / 基准。
- 真实 ASR provider 接入（替换 `MockASRProvider`）与真实 TTS runtime 验收（DEC-079 Phase A）均为更后续、需独立授权的步骤，不由本文授权。

- `WP-VOICE-OPC-05-TTS-BENCHMARK-IMPLEMENT` — after Owner kickoff, use this plan to install the TTS env on the OPC and run a CosyVoice2-0.5B synthesis smoke / benchmark (artifacts stay on the OPC; only markdown metrics land in the repo).
- `WP-VOICE-OPC-06-ASR-BENCHMARK-IMPLEMENT` — after Owner kickoff, use this plan to install the ASR env and run a SenseVoiceSmall recognition smoke / benchmark on synthetic/consented audio.
- Real ASR provider integration (replacing `MockASRProvider`) and real TTS runtime acceptance (DEC-079 Phase A) are later, separately-authorized steps and are not authorized here.
