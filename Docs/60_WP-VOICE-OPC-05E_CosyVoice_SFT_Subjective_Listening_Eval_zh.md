# WP-VOICE-OPC-05E CosyVoice SFT Subjective Listening Eval

Status: Historical Eval Record / Non-frozen
WP: WP-VOICE-OPC-05E-COSYVOICE-SFT-SUBJECTIVE-LISTENING-EVAL-LANDING
Execution side: Win11 / Owner local listening -> Codex -> HIMO-KL-JOI
Repo baseline: 70e3561
Date: 2026-05-30

## 1. Summary

This record documents the Owner subjective listening evaluation for the first successful synthetic-only CosyVoice SFT smoke.

The evaluated audio was generated in the previous Voice Lab run using:

- Model: `iic/CosyVoice-300M-SFT`
- Speaker: `中文女`
- Output directory: `/data/joi-voice-lab/outputs/cosyvoice-sft-smoke`
- Generated WAV count: `5`

No WAV files, model weights, cache files, or binary artifacts are added to Git by this record.

## 2. Governance Boundary

The evaluated audio was generated under the following redlines:

- no reference audio
- no `prompt_wav`
- no real user voice
- no voice clone
- no speaker adaptation
- no fine-tune
- no training
- no Joi runtime integration
- no Git binary

The ModelScope license field observed for the model remains empty.

This record does not approve commercial use, runtime integration, roadshow/public demo use, or final JOI voice identity.

## 3. Owner Scores

| Metric | Score |
|---|---:|
| Chinese naturalness / 中文自然度 | 2 / 5 |
| Softness / 柔和感 | 1 / 5 |
| JOI presence / JOI 在场感 | 1 / 5 |
| Emotional fit / 情绪贴合 | 1 / 5 |
| Suitable as JOI baseline | No |

## 4. Owner Listening Notes

Owner listened to all 5 generated WAV files.

Observed issues:

- The first line had a slight Shandong-accent impression.
- All 5 lines were too fast.
- Speech output felt incomplete.
- The voice had no meaningful emotional feeling.
- The result did not feel like JOI.
- The current speaker is not suitable as a JOI baseline.

## 5. Decision

`CosyVoice-300M-SFT / spk_id=中文女` is rejected as a JOI Voice baseline candidate.

## 6. Engineering Interpretation

The run is a technical success but a product-listening failure.

Technical success:

- The SFT/default speaker route works.
- The pipeline can generate synthetic Chinese WAV files without reference audio.
- The environment and model path are viable for controlled synthetic experiments.

Product failure:

- The selected speaker does not match JOI's intended voice personality.
- The voice lacks softness and emotional presence.
- The speech speed is too fast.
- The output completeness must be investigated.
- The accent impression and lack of emotional fit make it unsuitable for JOI.

## 7. Follow-up Requirements

The next WP should not immediately promote this model to baseline.

Recommended next WP:

`WP-VOICE-OPC-05F-COSYVOICE-SFT-FAILURE-ANALYSIS-AND-SPEAKER-SWEEP-PLAN`

Goals:

1. Determine whether incomplete speech is caused by script/save/chunk handling or model behavior.
2. Inspect all available `spk_id` values in `spk2info.pt`.
3. Select 3-5 candidate speakers for a controlled short-line sweep.
4. Test shorter, slower, punctuation-sensitive synthetic lines.
5. Score speed, completeness, accent, softness, emotional fit, and JOI presence.
6. If all SFT speakers fail, move to alternative TTS model/provider exploration.

## 8. Current Route Status

CosyVoice-300M-SFT:

- Technical baseline: PASS
- JOI voice baseline: FAIL for `中文女`
- SFT route: still viable for speaker sweep
- Current speaker: rejected

CosyVoice2-0.5B:

- Still blocked for no-reference smoke due `prompt_wav` requirement
- Future route requires voice-mode governance

## 9. Required Conclusion

CosyVoice-300M-SFT / spk_id=`中文女` is not suitable as the JOI Voice baseline.

