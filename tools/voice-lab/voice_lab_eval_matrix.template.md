# Joi Voice Lab Evaluation Matrix Template

| Field | Value |
| --- | --- |
| record_id | `<YYYY-MM-DD>_<wp-id>_<model-or-run>` |
| baseline | `<git short hash>` |
| execution_side | `HIMO-KL-JOI -> OPC` |
| opc_target | `root@111.47.157.18 -p 61268` |
| data_class | `synthetic_only` |
| binary_artifacts_location | `outside_git:<path>` |
| non_claims | no real user data; no runtime integration; no model training unless separately authorized |

## Matrix

| model name | task: TTS / ASR | model source: ModelScope / HuggingFace / local | Docker required: yes/no | Python env requirement | language | latency | VRAM | subjective presence score | emotional fit | Chinese quality | streaming support | deployment complexity | license risk | notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `<model>` | TTS | ModelScope | no | `<venv/conda/micromamba/system - avoid global install>` | zh-CN | `<first_audio_ms / full_audio_ms>` | `<peak GB>` | `<0-5>` | `<0-5>` | `<0-5>` | `<yes/no/partial>` | `<low/medium/high>` | `<low/medium/high/unknown>` | `<notes>` |
| `<model>` | ASR | ModelScope | no | `<venv/conda/micromamba/system - avoid global install>` | zh-CN | `<rtf / full latency>` | `<peak GB>` | `n/a` | `n/a` | `<0-5>` | `<yes/no/partial>` | `<low/medium/high>` | `<low/medium/high/unknown>` | `<notes>` |

## Environment Fields

- GPU: 4 x NVIDIA GeForce RTX 4090, 24564 MiB each.
- Driver / CUDA: 595.71.05 / 13.2.
- Docker: currently unavailable; do not assume container support.
- HuggingFace: timeout observed; prefer ModelScope-first planning.
- ModelScope: HTTP 200 observed.

## Required Non-claims

- No binary media is committed to Git.
- No model weight is committed to Git.
- No real user voice or transcript is used.
- No vendor API key is used unless separately authorized.
- No Joi runtime adapter is changed by this record.
- No model download or dependency install occurs unless a future Owner kickoff explicitly authorizes it.
