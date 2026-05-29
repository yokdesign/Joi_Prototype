# OPC Voice Lab environment status - 2026-05-29

WP: `WP-VOICE-OPC-04B-ENV-SETUP-IMPLEMENT`

Execution timestamp: `2026-05-29T17:04:01+03:00` on OPC.

## OPC target

- Host: `root@111.47.157.18 -p 61268`
- Access path: Win11 / Codex -> HIMO-KL-JOI -> OPC
- Hostname: `notebook-20260520-172330-fa8c-7c6d87f895-9kxrg`
- User: `root`
- Kernel: Ubuntu `6.8.0-111-generic`

## Hardware / driver summary

- GPU: 4 x NVIDIA GeForce RTX 4090
- VRAM: 24564 MiB per GPU
- Driver: `595.71.05`
- CUDA reported by driver: `13.2`
- GPU state during probe: idle, no running GPU processes
- Memory: 251 GiB total, about 243 GiB available

## Storage and directories

Created on OPC:

```text
/data/joi-voice-lab
/data/joi-voice-lab/cache
/data/joi-voice-lab/cache/huggingface
/data/joi-voice-lab/cache/modelscope
/data/joi-voice-lab/datasets
/data/joi-voice-lab/envs
/data/joi-voice-lab/evals
/data/joi-voice-lab/logs
/data/joi-voice-lab/models
/data/joi-voice-lab/outputs
/data/joi-voice-lab/tmp
```

Disk summary after setup: root overlay `7.0T` total, about `6.5T` available.

Approximate environment sizes after setup:

- `/data/joi-voice-lab/envs/micromamba`: 25M
- `/data/joi-voice-lab/envs/micromamba-root`: 192M
- `/data/joi-voice-lab/envs/voice-py310`: 62M

## Python environment

- micromamba path: `/data/joi-voice-lab/envs/micromamba/bin/micromamba`
- micromamba version: `2.6.2`
- micromamba root prefix: `/data/joi-voice-lab/envs/micromamba-root`
- Python env path: `/data/joi-voice-lab/envs/voice-py310`
- Python version: `3.10.20`
- pip version: `26.1.1`

Smoke output confirmed:

```text
executable: /data/joi-voice-lab/envs/voice-py310/bin/python
MODELSCOPE_CACHE: /data/joi-voice-lab/cache/modelscope
HF_HOME: /data/joi-voice-lab/cache/huggingface
TRANSFORMERS_CACHE: /data/joi-voice-lab/cache/huggingface
XDG_CACHE_HOME: /data/joi-voice-lab/cache
```

## Network limitation

- ModelScope: HTTP 200 OK during probe.
- HuggingFace: timed out after 10 seconds during probe.
- Route remains ModelScope-first.

## What was not done

- No Docker install or use.
- No docker pull.
- No long-running service.
- No torch / torchaudio / modelscope / funasr / cosyvoice / f5-tts install.
- No model download.
- No model training or fine-tune.
- No real user voice, no unauthorized voice clone, no vendor API key.
- No Joi runtime integration and no runtime restart.
- No binary media or model weights added to Git.
- No Node project dependency change.
- No OPC system configuration change.

## Recommended next WP

`WP-VOICE-OPC-04C-TORCH-MODELSCOPE-DEPENDENCY-PLAN` should select a CUDA-compatible PyTorch / torchaudio / ModelScope installation route without downloading models. If the dependency lock is clear, follow with `WP-VOICE-OPC-05-TTS-BENCHMARK-IMPLEMENT` using one ModelScope-first synthetic TTS candidate.
