# Joi Private Speech Lab Tools

This directory contains text-only, read-only tooling for `WP-VOICE-OPC-01-PRIVATE-SPEECH-LAB-READINESS`.

## Purpose

Prepare a safe lab lane for evaluating private TTS / ASR candidates on external OPC compute without touching Joi runtime contracts or processing real user data.

## Current OPC Target

- Access path: Win11 / Codex -> Remote SSH to HIMO-KL-JOI -> OPC
- OPC SSH: `root@111.47.157.18 -p 61268`
- HIMO key path: `/home/agent/.ssh/opc/himo_to_opc_4x4090_ed25519`
- Rule: reference the key path only; never `cat`, `less`, `head`, `tail`, grep, copy, print, or commit private key content.
- Superseded address: `root@172.16.10.28 -p 31352` is historical and should not be used for current work.

Latest readiness checkpoint:

- SSH: OK
- GPU: 4 x NVIDIA GeForce RTX 4090, 24564 MiB VRAM each
- Driver / CUDA: 595.71.05 / 13.2
- Python / pip: 3.8.10 / 20.0.2
- Docker: not available (`docker: command not found`)
- Container smoke: `BLOCKED_BY_DOCKER_ABSENCE`
- HuggingFace: timeout after 10s
- ModelScope: HTTP 200 OK

## Files

- `opc_readiness_check.sh` — read-only HIMO-KL-JOI -> OPC readiness probe.
- `voice_lab_eval_matrix.template.md` — benchmark summary table template.
- `voice_sample_policy.template.md` — sample/data governance template.

## Boundaries

- No model training.
- No model weight download.
- No `docker pull`.
- No dependency install.
- No global Python pollution.
- No vendor API key.
- No real user audio.
- No unauthorized voice clone.
- No binary media in Git.
- No model weights in Git.
- No runtime integration.
- No `src/**`, `public/**`, `tests/**`, endpoint, schema, or WebSocket change.
- No long-running service.
- No public port exposure.

Run the readiness probe from HIMO-KL-JOI canonical repo:

```bash
bash tools/voice-lab/opc_readiness_check.sh   --host 111.47.157.18   --port 61268   --user root   --key /home/agent/.ssh/opc/himo_to_opc_4x4090_ed25519
```

Expected current warnings:

- Docker may report `WARN docker unavailable`.
- HuggingFace may report `WARN huggingface egress unavailable`.
- ModelScope should report HTTP 200 when egress is healthy.

## Next WP

Recommended next WP: `WP-VOICE-OPC-03-TTS-ASR-BENCHMARK-PLAN`.

The plan should be non-Docker, ModelScope-first, synthetic-only, and should not download models or install dependencies until Owner explicitly authorizes a specific environment and storage policy.
