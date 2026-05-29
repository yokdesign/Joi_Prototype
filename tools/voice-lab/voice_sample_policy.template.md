# Joi Voice Sample Policy Template

## Purpose

Define what samples may be used in Joi Private Speech Lab benchmarks and what must never enter the lab.

## Hard Rules

- No unauthorized voice.
- No unauthorized voice clone.
- No real user data.
- No real user data in Git.
- No binary media in repo.
- No `.wav`, `.mp3`, `.flac`, or `.m4a` in Git.
- No model weights in Git.
- Consent required before any non-synthetic voice sample is used.
- A 30s consent sample is allowed only with explicit consent, written scope, storage path, retention period, and Owner-approved WP.
- Store samples outside Git.
- Redact names, identifiers, paths, and operational secrets from records.
- Define retention before collecting or generating samples.
- Use allowed synthetic samples by default.
- Future DEC trigger: training, fine-tune, real-person voice use, voice cloning, speaker adaptation, dataset construction, runtime integration, public endpoint, or model-weight download.

## Allowed Now

- Synthetic text prompts authored for Joi voice evaluation.
- Synthetic audio generated during an authorized benchmark, stored outside Git.
- Public-domain samples only after Owner approval and license capture.
- Aggregate Markdown summaries that contain no binary media, no secrets, no real-user data.

## Not Allowed Now

- Real user utterances.
- Real chat transcripts.
- Unconsented voice samples.
- Impersonation / unauthorized voice clone.
- Uploading samples to vendor APIs without a separate Owner-approved WP.
- Storing `.wav`, `.mp3`, `.flac`, `.m4a`, `.pt`, `.pth`, `.safetensors`, `.onnx`, `.ckpt`, `.bin`, `.gguf`, `.env`, or credentials in Git.

## Retention Placeholder

| Sample class | Storage | Retention | Deletion owner |
| --- | --- | --- | --- |
| synthetic text | Git allowed if text-only | project lifetime | Owner |
| synthetic audio | outside Git | `<define per WP>` | Owner |
| 30s consent sample | not allowed until explicit consent + future WP | `<define per WP>` | Owner |
| consented voice | not allowed until DEC / explicit WP | n/a | n/a |
| real user audio | prohibited | n/a | n/a |
