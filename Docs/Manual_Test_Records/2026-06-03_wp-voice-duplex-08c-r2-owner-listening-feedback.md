---
record_id: 2026-06-03_wp-voice-duplex-08c-r2-owner-listening-feedback
wp_id: WP-VOICE-DUPLEX-08C-R2-OWNER-LISTENING-FEEDBACK-RECORD
status: Owner Listening Feedback · Non-frozen · Docs-only
executed_at: 2026-06-03（UTC+8）
archived_at: 2026-06-03（UTC+8）
executing_worker: Win11 · Codex GPT-5.5 → HIMO-KL-JOI
canonical_source: HIMO-KL-JOI VPS
repo: /home/agent/Joi_Prototype
baseline_commit: f62da65
runtime_scope: no OPC execution; no audio generation; no runtime restart
artifact_scope: feedback record only; no Git binary
---

# WP-VOICE-DUPLEX-08C-R2-OWNER-LISTENING-FEEDBACK-RECORD - Owner feedback on R2 ack/presence assets

## MTR 主阅读路径 / MTR Main Reading Path

### 摘要 / Summary

本 MTR 只归档 Owner 对 08C-R2 acknowledgement/presence package 的听感反馈。原始结论是 exactly two files have problems：presence_002 与 ack_002；其余 R2 files 作为 Owner-accepted candidates 进入未来 registry discussion 的输入，但仍需独立 08D DEC。

This MTR only archives Owner listening feedback for the 08C-R2 acknowledgement/presence package. The original conclusion is that exactly two files have problems: presence_002 and ack_002; the other R2 files become Owner-accepted candidate inputs for future registry discussion, but still require a standalone 08D DEC.

### 验证 / Validation

原记录中的 feedback scope、Owner listening table、candidate set after feedback、Validation 表格与 status statement 仍是权威证据。本次格式修复不改变任何 Owner status、duration、RTF、sha256、accepted/rejected classification 或 future registry suitability。

The feedback scope, Owner listening table, candidate set after feedback, Validation table, and status statement in the original record remain the authoritative evidence. This format repair changes no Owner status, duration, RTF, sha256, accepted/rejected classification, or future registry suitability.

### 红线 / Redlines

本次修复不生成音频、不运行 OPC、不接 runtime、不改变 registry、provider、mixer、ducking、AEC、client contract、endpoint 或 WebSocket schema；不提交 audio binary/raw metrics/raw logs，不触 Walla WEM 或 Google Drive mirror。

This repair generates no audio, runs no OPC work, connects no runtime, and changes no registry, provider, mixer, ducking, AEC, client contract, endpoint, or WebSocket schema; it commits no audio binary/raw metrics/raw logs and touches no Walla WEM or Google Drive mirror.

### 下一步 / Next

后续 08D registry DEC 可使用本反馈作为候选输入，但必须由 Owner 明确 kickoff；本记录不会自动触发 registry/runtime/transport/client/mixer/ducking/AEC action。

The future 08D registry DEC may use this feedback as candidate input, but it must be explicitly kicked off by the Owner; this record does not automatically trigger registry/runtime/transport/client/mixer/ducking/AEC action.

## 历史正文保留 / Historical Body Preserved

以下为原始 MTR 正文与此前双语附录，作为历史证据完整保留。本次修复只新增上方当前主阅读路径。

The following original MTR body and prior bilingual addendum are preserved intact as historical evidence. This repair only adds the current main reading path above.

## §0. 结论 / Conclusion

Owner completed a listening pass on the 08C-R2 acknowledgement / presence reroll package and reported that exactly two files have problems:

- `08c_r2_presence_zh_soft_002.wav` / `我在听。` has a problem; prior Owner note says the utterance is incomplete / hard to hear.
- `08c_r2_ack_zh_soft_002.wav` / `嗯嗯。` has a problem.

Owner also said the other R2 files are acceptable. This record therefore treats the remaining six R2 files as Owner-accepted candidates for later registry discussion, while still requiring a separate 08D DEC before any registry/runtime use.

No audio was generated in this WP. No OPC inference was run. No runtime, schema, endpoint, provider interface, Unity, mixer, ducking, or AEC work was performed.

## §1. Feedback Scope

This record updates only the Owner listening status for the R2 package:

- Source package: `joi_08c_r2_ack_presence_assets_20260603.zip` delivered to Owner on Win11.
- Source MTRS: `Docs/Manual_Test_Records/2026-06-02_wp-voice-duplex-08c-r2-micro-response-ack-presence-reroll.md`.
- OPC source asset dir: `/data/joi-voice-lab/assets/micro-response/08c-r2-smoke/`.
- OPC source metrics: `/data/joi-voice-lab/evals/micro-response/08c-r2-smoke/metrics_08c_r2_smoke.json`.

The latest Owner statement is treated as the current authority for R2 listening status. In particular, the latest "other files are acceptable" statement supersedes the earlier provisional concern about `08c_r2_presence_zh_soft_001.wav` / `我在。` for purposes of this feedback record.

## §2. Owner Listening Table

| asset_id | category | text | duration_ms | RTF | sha256 | Owner listening status | note | future registry DEC suitability |
| --- | --- | --- | ---: | ---: | --- | --- | --- | --- |
| `08c_r2_ack_zh_soft_001` | `acknowledgement` | `嗯。` | 600 | 1.035 | `90255b4dd7b4227b6069caaf78fe627fd4b6aa3b691f7ec098b4499b59d71bb5` | `OWNER_ACCEPTED_CANDIDATE` | Latest Owner feedback: other files are acceptable; keep as acknowledgement candidate. | `conditional_yes_for_08D` |
| `08c_r2_ack_zh_soft_002` | `acknowledgement` | `嗯嗯。` | 1180 | 0.661 | `1cc8db8de6e091be814cc186677680b43aeb254812dbae1f2c6642b72038b69d` | `REJECTED_OWNER_LISTENING_PROBLEM` | Owner reports this file has a problem; do not include in registry candidate set unless rerolled. | `no` |
| `08c_r2_ack_zh_soft_003` | `acknowledgement` | `好。` | 1360 | 0.608 | `7d84a391424a14765489c30db27a448cab1906b6063482e2eae599fb514009e0` | `OWNER_ACCEPTED_CANDIDATE` | Latest Owner feedback: other files are acceptable; keep as acknowledgement candidate. | `conditional_yes_for_08D` |
| `08c_r2_ack_zh_soft_004` | `acknowledgement` | `在听。` | 1400 | 0.651 | `798e0b871b123932cb7c2af420ef31843badcefec0686964dc360ec090cfd8ec` | `OWNER_ACCEPTED_CANDIDATE` | Latest Owner feedback: other files are acceptable; keep as acknowledgement/presence-bridge candidate. | `conditional_yes_for_08D` |
| `08c_r2_presence_zh_soft_001` | `presence` | `我在。` | 2280 | 0.516 | `22a7ec0c7eb0c827d709dca805451914c6540cd98b0fc6b481f451c190c4018f` | `OWNER_ACCEPTED_CANDIDATE_LATEST_OVERRIDE` | Latest Owner feedback says only presence_002 and ack_002 have problems; this supersedes the prior provisional concern for this file. | `conditional_yes_for_08D_with_caution` |
| `08c_r2_presence_zh_soft_002` | `presence` | `我在听。` | 3040 | 0.467 | `aa47601c058a9b49ef355d20f53353c449fa4fefe7cb6e7238401f12d822b96f` | `REJECTED_GENERATION_INCOMPLETE` | Owner reports the utterance is incomplete / hard to hear; this reinforces the prior objective duration rejection. | `no` |
| `08c_r2_presence_zh_soft_003` | `presence` | `我听着。` | 900 | 0.808 | `2781aafe3cc44c561b10a44ed01a73c62208eed18eb9956de9017ba19579357a` | `OWNER_ACCEPTED_CANDIDATE` | Latest Owner feedback: other files are acceptable; keep as presence candidate. | `conditional_yes_for_08D` |
| `08c_r2_presence_zh_soft_004` | `presence` | `你说。` | 1600 | 0.588 | `0568a11815eed0a507dc365465c92185575c1e7285f9ee6195646d2175bf8e53` | `OWNER_ACCEPTED_CANDIDATE` | Latest Owner feedback: other files are acceptable; keep as presence prompt candidate. | `conditional_yes_for_08D` |

## §3. Candidate Set After Feedback

Owner-accepted candidates for possible future 08D registry discussion:

- `08c_r2_ack_zh_soft_001.wav` / `嗯。`
- `08c_r2_ack_zh_soft_003.wav` / `好。`
- `08c_r2_ack_zh_soft_004.wav` / `在听。`
- `08c_r2_presence_zh_soft_001.wav` / `我在。`
- `08c_r2_presence_zh_soft_003.wav` / `我听着。`
- `08c_r2_presence_zh_soft_004.wav` / `你说。`

Rejected / do-not-carry-forward assets:

- `08c_r2_ack_zh_soft_002.wav` / `嗯嗯。` - Owner listening problem.
- `08c_r2_presence_zh_soft_002.wav` / `我在听。` - generation incomplete / hard to hear, and already too long objectively.

Minimum category coverage is now available for a future registry DEC: acknowledgement has accepted candidates and presence has accepted candidates. 08D is still not entered automatically.

## §4. Redline Self-check

- No `src/**`, `public/**`, or `tests/**` changes.
- No endpoint change.
- No `ServerMessage` / `ClientMessage` / WebSocket schema change.
- No provider interface change.
- No Unity connection.
- No runtime micro-response implementation.
- No mixer / ducking / AEC implementation.
- No OPC execution.
- No model download.
- No NVIDIA NIM runtime, Docker, or container touch.
- No real speech, request-level reference audio, `prompt_wav`, voice clone, adaptation, fine-tune, or training.
- No 8891 runtime restart.
- No Walla WEM touch.
- No Google Drive mirror edit.
- No audio binary, raw metrics JSON, or OPC log committed to Git.

## §5. Validation

| Check | Result | Evidence |
| --- | --- | --- |
| HIMO preflight | PASS | baseline `f62da65`; `git status --short` showed only allowed Walla WEM untracked report before edits |
| Docs-only scope | PASS | no OPC command required after feedback intake; no audio generation |
| README index | PASS | README index links this record |
| Forbidden path guard | PASS | no `src/**`, `public/**`, `tests/**`, frozen path, manifest, or decision log changes |
| Git binary guard | PASS | pre-stage diff/untracked guard found no Git-tracked audio extensions; final staged guard executed before commit |
| Git diff / gate | PASS | `git diff --check` PASS; `npm run after:verify` PASS with build OK and unit tests `1947 passed | 2 skipped` |

## §6. Status

08C-R2 Owner listening feedback is recorded. The project now has a six-file accepted R2 candidate set for future registry discussion, but no registry, runtime, transport, client, mixer, ducking, or AEC action is authorized here.

Next recommended step: `WP-VOICE-DUPLEX-08D-MICRO-RESPONSE-ASSET-REGISTRY-DEC`, only after explicit Owner kickoff.

## Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本 MTRS record 的双语说明覆盖。它不改变原始执行结果、metrics、hash、artifact path、Owner feedback、validation result、baseline 或 follow-up gate。

This addendum repairs bilingual explanatory coverage for this MTRS record only. It does not change the original execution result, metrics, hashes, artifact paths, Owner feedback, validation result, baseline, or follow-up gate.

### A. Summary / 摘要

本记录只归档 Owner 对 08C-R2 acknowledgement / presence package 的听感反馈，并更新候选/拒绝状态。

This record only archives Owner listening feedback for the 08C-R2 acknowledgement / presence package and updates candidate/rejection status.

### B. Redlines / 红线

它不生成音频、不运行 OPC、不接 runtime、不改变 registry、provider、mixer、ducking、AEC 或 client contract。

It generates no audio, runs no OPC work, connects no runtime, and changes no registry, provider, mixer, ducking, AEC, or client contract.

### C. Validation / 验证

原有 Validation / Evidence 表格仍为权威记录；本附录不新增或伪造任何命令输出、测试结果、音频结果或 OPC 结果。

The original Validation / Evidence tables remain authoritative. This addendum adds or fabricates no command output, test result, audio result, or OPC result.

### D. Next WP / 后续 WP

后续 08D registry DEC 可使用该反馈作为候选输入，但不会由本记录自动触发。

The future 08D registry DEC may use this feedback as candidate input, but this record does not trigger it automatically.
