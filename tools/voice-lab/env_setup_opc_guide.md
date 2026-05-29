# OPC Voice Lab environment setup guide

Scope: `WP-VOICE-OPC-04B-ENV-SETUP-IMPLEMENT` establishes the minimal no-Docker Python environment for Joi Private Speech Lab on the external OPC 4x4090 target. It does not download model weights, train models, connect to HIMO Core Runtime, or use real voice data.

## Access path

- Execution path: Win11 / Codex -> Remote SSH -> HIMO-KL-JOI -> OPC.
- Canonical repo remains `/home/agent/Joi_Prototype` on HIMO-KL-JOI.
- OPC target: `root@111.47.157.18 -p 61268`.
- HIMO-side key path: `/home/agent/.ssh/opc/himo_to_opc_4x4090_ed25519`.
- Never print, copy, cat, grep, or otherwise expose the private key content.

## Installed layout on OPC

The environment lives outside the Git repo under `/data/joi-voice-lab`:

| Path | Purpose |
| --- | --- |
| `/data/joi-voice-lab/models` | Future model weight storage; not used in this WP. |
| `/data/joi-voice-lab/datasets` | Future synthetic or consent-based datasets; not used in this WP. |
| `/data/joi-voice-lab/outputs` | Future generated audio / transcripts / benchmark outputs; never commit binaries. |
| `/data/joi-voice-lab/logs` | Future run logs. |
| `/data/joi-voice-lab/evals` | Future small evaluation summaries and scorer notes. |
| `/data/joi-voice-lab/envs` | User-space tooling and Python environments. |
| `/data/joi-voice-lab/cache/modelscope` | ModelScope cache root. |
| `/data/joi-voice-lab/cache/huggingface` | HuggingFace cache root, reserved for later because HF currently times out. |
| `/data/joi-voice-lab/tmp` | Temporary scratch for future voice-lab jobs. |

## micromamba and Python environment

- micromamba install prefix: `/data/joi-voice-lab/envs/micromamba`
- micromamba root prefix: `/data/joi-voice-lab/envs/micromamba-root`
- environment path: `/data/joi-voice-lab/envs/voice-py310`
- Python version: `3.10.20`
- pip version: `26.1.1`

Use `micromamba run` for repeatable one-shot commands:

```bash
export MAMBA_ROOT_PREFIX=/data/joi-voice-lab/envs/micromamba-root
export MODELSCOPE_CACHE=/data/joi-voice-lab/cache/modelscope
export HF_HOME=/data/joi-voice-lab/cache/huggingface
export TRANSFORMERS_CACHE=/data/joi-voice-lab/cache/huggingface
export XDG_CACHE_HOME=/data/joi-voice-lab/cache

/data/joi-voice-lab/envs/micromamba/bin/micromamba run   -p /data/joi-voice-lab/envs/voice-py310   python --version
```

Interactive activation is also possible inside an OPC shell:

```bash
export MAMBA_ROOT_PREFIX=/data/joi-voice-lab/envs/micromamba-root
source /data/joi-voice-lab/envs/micromamba/etc/profile.d/micromamba.sh
micromamba activate /data/joi-voice-lab/envs/voice-py310
```

## Guardrails

- No Docker install, no docker pull, no container smoke in this WP.
- No `apt install`, no system Python replacement, no global `pip install`.
- No torch / torchaudio / modelscope / funasr / cosyvoice / f5-tts install in this WP.
- No model download, no model cache population, no training, no benchmark run.
- No real user voice, no unauthorized voice clone, no vendor API key.
- No `.wav`, `.mp3`, `.flac`, `.m4a`, `.pt`, `.pth`, `.safetensors`, `.onnx`, cache, or model weights in Git.
- HIMO Core Runtime remains untouched; this environment is external compute prep only.

## Next dependency decision

The next implementation WP should first produce a dependency lock plan for CUDA-capable PyTorch and the chosen ModelScope-first package set. If torch compatibility cannot be determined confidently, stop at the plan rather than installing.
