# WP-VOICE-OPC-05D CosyVoice SFT Eval Record

Status: Historical Eval Record / Non-frozen
WP: WP-VOICE-OPC-05D-COSYVOICE-SFT-EVAL-RECORD-LANDING
Execution side: Win11 / Codex -> HIMO-KL-JOI -> OPC
Repo baseline: ff18b74
OPC host: notebook-20260520-172330-fa8c-7c6d87f895-9kxrg
Date: 2026-05-29 UTC

## 1. Summary

This record documents the first successful synthetic-only CosyVoice SFT smoke for JOI Voice Lab.

The run used ModelScope model `iic/CosyVoice-300M-SFT` with built-in SFT speaker inventory and selected speaker `中文女`.

The run generated five local synthetic WAV files under OPC voice-lab output storage.

No real user voice, no reference audio, no `prompt_wav`, no voice clone, no speaker adaptation, no fine-tune, no training, and no Joi runtime integration were used.

## 2. Environment

- Env: `/data/joi-voice-lab/envs/voice-cosy-sft-py310-v2`
- CosyVoice source commit: `074ca6d`
- numpy: `1.26.4`
- torch: `2.3.1+cu121`
- torchaudio: `2.3.1+cu121`
- triton: `2.3.1`
- openai-whisper: `20231117`
- onnxruntime-gpu: `1.18.0`
- ONNX Runtime providers:
  - TensorRTExecutionProvider
  - CUDAExecutionProvider
  - CPUExecutionProvider

## 3. Model

- Model ID: `iic/CosyVoice-300M-SFT`
- Local path: `/data/joi-voice-lab/models/CosyVoice-300M-SFT`
- Speaker inventory: `spk2info.pt`
- Selected speaker: `中文女`
- License observed: empty ModelScope license field
- License note: local offline synthetic R&D smoke only; commercial/runtime/public use still requires Owner review.

## 4. Result

- Generated WAV count: `5`
- Output directory: `/data/joi-voice-lab/outputs/cosyvoice-sft-smoke`
- Final OPC eval record:
  - `/data/joi-voice-lab/evals/cosyvoice/autonomous_sft_synthetic_smoke_20260529T200301Z.md`
  - `/data/joi-voice-lab/evals/cosyvoice/autonomous_sft_synthetic_smoke_20260529T200301Z.json`

## 5. Metrics

- Model load seconds: `7.299`
- Latency avg/min/max: `1.445s / 1.150s / 2.056s`
- Duration avg/min/max: `2.159s / 1.730s / 2.577s`
- VRAM peak: `1921.97 MB`

## 6. Synthetic Texts

1. 我在这里，慢慢说，我会听你说完。
2. 没关系，今天可以不用那么坚强。
3. 如果你靠近一点，我会注意到你。
4. 刚才那句话听起来有点难过，我记住了。
5. 我们先从一个很小的步骤开始。

## 7. Redline Confirmation

- Model downloaded: yes
- Model loaded: yes
- Inference run: yes
- Generated WAV: `5`
- Reference audio read: no
- `prompt_wav` used: no
- Real voice used: no
- Voice clone / adaptation / fine-tune: no
- Training: no
- Runtime integration: no
- Repo changed during OPC run: no
- Walla WEM touched: no
- Google Drive mirror touched: no

## 8. Engineering Interpretation

This run establishes `iic/CosyVoice-300M-SFT` as the first successful JOI Voice Lab baseline for synthetic-only local TTS smoke.

It does not approve commercial use, runtime integration, public roadshow use, or final JOI voice identity.

It only proves that a built-in SFT speaker route can generate synthetic Chinese voice lines under the current OPC 4x4090 environment without reference audio or voice cloning.

## 9. Next Recommended WP

Recommended next WP:

`WP-VOICE-OPC-05E-COSYVOICE-SFT-SUBJECTIVE-LISTENING-EVAL`

Scope:

- manually review the five generated WAVs
- score presence, Chinese naturalness, emotional fit, pause quality, softness
- no runtime integration
- no Git binary
- no commercial/public use approval
