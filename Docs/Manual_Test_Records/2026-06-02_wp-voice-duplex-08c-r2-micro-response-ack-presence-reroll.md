---
record_id: 2026-06-02_wp-voice-duplex-08c-r2-micro-response-ack-presence-reroll
wp_id: WP-VOICE-DUPLEX-08C-R2-MICRO-RESPONSE-ACK-PRESENCE-REROLL
status: Operational · Synthetic Ack/Presence Reroll Evidence · Non-frozen
executed_at: 2026-06-03（UTC+8）
archived_at: 2026-06-03（UTC+8）
executing_worker: Win11 · Codex GPT-5.5 → HIMO-KL-JOI → OPC 4×4090
canonical_source: HIMO-KL-JOI VPS
repo: /home/agent/Joi_Prototype
baseline_commit: c60f500
runtime_scope: OPC A1 CosyVoice3 localhost service only; HIMO 8891 unchanged; no restart
artifact_scope: OPC-local audio/eval/log paths only; no Git binary
filename_note: Owner-suggested filename keeps 2026-06-02 stem; actual execution date is 2026-06-03 UTC+8
---

# WP-VOICE-DUPLEX-08C-R2-MICRO-RESPONSE-ACK-PRESENCE-REROLL - acknowledgement / presence reroll

## MTR 主阅读路径 / MTR Main Reading Path

### 摘要 / Summary

本 MTR 记录 08C-R2 acknowledgement / presence 窄范围 reroll。原始执行事实是 8 个 WAV synthesis 全部完成，范围只限 acknowledgement 与 presence；旧 08C 的 ack_001 与 presence_001 已按 Owner 听感更新为 rejected，本记录不进入 08D registry。

This MTR records the narrow 08C-R2 acknowledgement / presence reroll. The original execution facts are 8 WAV syntheses completed and scope limited to acknowledgement and presence; the earlier 08C ack_001 and presence_001 assets are updated to rejected per Owner listening feedback, and this record does not enter the 08D registry.

### 验证 / Validation

原记录中的 OPC readiness、old rejected assets、new reroll candidates、candidate interpretation 与 Validation 表格仍是权威证据。本次格式修复不改变任何 generated count、duration_ms、RTF、sha256、Owner-review status、rejected reason 或 registry suitability。

The OPC-readiness, old-rejected-assets, new-reroll-candidates, candidate-interpretation, and Validation tables in the original record remain the authoritative evidence. This format repair changes no generated count, duration_ms, RTF, sha256, Owner-review status, rejection reason, or registry suitability.

### 红线 / Redlines

本次修复只补 MTR 双语阅读入口；不扩展到 concern/pause/neutral，不接 runtime，不实现 mixer/AEC/Unity，不新增 endpoint 或 schema，不触 OPC，不生成音频，不提交 audio binary/raw metrics/raw logs，不触 Walla WEM 或 Google Drive mirror。

This repair only adds the bilingual reading entry for the MTR; it does not expand into concern/pause/neutral, connect runtime, implement mixer/AEC/Unity, add an endpoint or schema, touch OPC, generate audio, commit audio binary/raw metrics/raw logs, or touch Walla WEM or Google Drive mirror.

### 下一步 / Next

后续只能由 Owner listening feedback 与独立 08D DEC 决定候选是否进入 registry；本记录不自动触发 registry、runtime、transport、client、mixer、ducking 或 AEC 工作。

Only Owner listening feedback and the standalone 08D DEC can decide whether candidates enter the registry; this record does not automatically trigger registry, runtime, transport, client, mixer, ducking, or AEC work.

## 历史正文保留 / Historical Body Preserved

以下为原始 MTR 正文与此前双语附录，作为历史证据完整保留。本次修复只新增上方当前主阅读路径。

The following original MTR body and prior bilingual addendum are preserved intact as historical evidence. This repair only adds the current main reading path above.

## §0. 结论 / Conclusion

08C-R2 completed a narrow OPC-local synthetic-only reroll for acknowledgement and presence micro-response candidates. The run generated `8/8` WAV assets using the existing A1 CosyVoice3 HTTP service and did not enter 08D registry DEC.

Owner listening update from 08C is now recorded as governance input:

- `08c_ack_zh_soft_001.wav` / `嗯。`: **REJECTED / generation failed**.
- `08c_presence_zh_soft_001.wav` / `我在。`: **REJECTED / tone mismatch**.
- Retained 08C candidates: `08c_concern_zh_soft_001.wav` / `先别急。`, `08c_pause_zh_soft_001.wav` / `等一下。`, `08c_neutral_zh_safe_001.wav` / `好。`.
- `08c_neutral_zh_safe_002.wav` / `明白。` remains Owner listening review, undecided.

New R2 objective results:

- `6` assets are `pass_pending_owner`: objective duration/RTF acceptable, but final tone still requires Owner listening.
- `1` asset is `owner_review`: `我在。` reroll remains longer and is same text as the old tone-mismatch asset.
- `1` asset is `rejected`: `我在听。` exceeded the micro-response duration window.

No final registry pass is claimed without Owner listening.

## §1. Scope Guard

R2 was intentionally tiny: only acknowledgement and presence categories were generated. It did not expand into concern, pause, neutral, micro-response runtime, mixer/ducking, AEC/no-self-trigger, Unity, 08D registry DEC, or client/runtime integration.

## §2. OPC service readiness

| Check | Result | Evidence |
| --- | --- | --- |
| A1 service process | PASS | `cosyvoice3_http_service.py --host 127.0.0.1 --port 8897`, PID `51516` |
| Dev gate | PASS | `JOI_COSYVOICE3_SERVICE_ENABLED=true` |
| Bind policy | PASS | `127.0.0.1 only; SSH tunnel required for HIMO access` |
| Model | PASS | `/data/joi-voice-lab/models/Fun-CosyVoice3-0.5B` |
| CosyVoice repo commit | PASS | `074ca6d` |
| Sample rate | PASS | `24000` Hz |
| Request count delta | PASS | health request count moved from `14` to `22` after 8 synth requests |
| Service non-claims | PASS | no HIMO 8891 integration, no Docker/container touch, no model download, no real voice capture, no request body logging |

## §3. Generation Protocol

- Endpoint: `POST http://127.0.0.1:8897/synthesize` from OPC localhost only.
- Request body shape per asset: `{ "text": <approved ack/presence short text>, "request_id": <asset_id>, "speed": <speed> }`.
- No request-level `reference_audio`, `prompt_wav`, audio prompt, clone prompt, speaker adaptation, or fine-tune parameter was sent.
- Output directory: `/data/joi-voice-lab/assets/micro-response/08c-r2-smoke/`.
- Eval directory: `/data/joi-voice-lab/evals/micro-response/08c-r2-smoke/`.
- Log directory: `/data/joi-voice-lab/logs/micro-response/08c-r2-smoke/`.
- OPC metrics JSON: `/data/joi-voice-lab/evals/micro-response/08c-r2-smoke/metrics_08c_r2_smoke.json`.
- OPC metrics JSON sha256: `5aa5cea90ab93387ca0e46c2ca5d608167495428182adb3ea3d756f4b5cd9aa5`.
- Total asset payload size: `596K`.
- WAV count: `8`.

## §4. Old Rejected Assets

| old asset_id | text | previous status | Owner update | R2 impact |
| --- | --- | --- | --- | --- |
| `08c_ack_zh_soft_001` | `嗯。` | `candidate_pass_objective_smoke` | `REJECTED / generation failed` | Do not carry old asset into registry DEC; reroll same text only as new evidence. |
| `08c_presence_zh_soft_001` | `我在。` | `candidate_review_owner_listening` | `REJECTED / tone mismatch` | Do not carry old asset into registry DEC; prefer less tone-risky alternatives such as `我听着。` or `你说。` if Owner approves. |

## §5. New Reroll Candidates

For every row below, `generation_command_or_request_summary` is: `POST /synthesize request_id=<asset_id> speed=<speed>; approved acknowledgement/presence short text label=<text_label>; no request-level reference_audio/prompt_wav`.

| asset_id | category | text | speed | duration_ms | sha256 | bytes | sample_rate | channels | RTF | eval_status | subjective fit note | self_echo_risk | safety_label | registry DEC suitability |
| --- | --- | --- | ---: | ---: | --- | ---: | ---: | ---: | ---: | --- | --- | --- | --- | --- |
| `08c_r2_ack_zh_soft_001` | `acknowledgement` | `嗯。` | 1.05 | 600 | `90255b4dd7b4227b6069caaf78fe627fd4b6aa3b691f7ec098b4499b59d71bb5` | 28844 | 24000 | 1 | 1.035 | `pass_pending_owner` | objective duration/RTF acceptable; old same-text asset failed, so check clipping/tone before registry | `low` | `synthetic_text_only_safe_short_label; no_real_voice; no_request_level_reference_audio_or_prompt_wav` | `conditional_after_owner_listening` |
| `08c_r2_ack_zh_soft_002` | `acknowledgement` | `嗯嗯。` | 1.05 | 1180 | `1cc8db8de6e091be814cc186677680b43aeb254812dbae1f2c6642b72038b69d` | 56684 | 24000 | 1 | 0.661 | `pass_pending_owner` | objective duration/RTF acceptable; final tone requires Owner listening | `low` | `synthetic_text_only_safe_short_label; no_real_voice; no_request_level_reference_audio_or_prompt_wav` | `conditional_after_owner_listening` |
| `08c_r2_ack_zh_soft_003` | `acknowledgement` | `好。` | 1 | 1360 | `7d84a391424a14765489c30db27a448cab1906b6063482e2eae599fb514009e0` | 65324 | 24000 | 1 | 0.608 | `pass_pending_owner` | objective duration/RTF acceptable; final tone requires Owner listening | `low` | `synthetic_text_only_safe_short_label; no_real_voice; no_request_level_reference_audio_or_prompt_wav` | `conditional_after_owner_listening` |
| `08c_r2_ack_zh_soft_004` | `acknowledgement` | `在听。` | 1.05 | 1400 | `798e0b871b123932cb7c2af420ef31843badcefec0686964dc360ec090cfd8ec` | 67244 | 24000 | 1 | 0.651 | `pass_pending_owner` | objective duration/RTF acceptable; final tone requires Owner listening | `low` | `synthetic_text_only_safe_short_label; no_real_voice; no_request_level_reference_audio_or_prompt_wav` | `conditional_after_owner_listening` |
| `08c_r2_presence_zh_soft_001` | `presence` | `我在。` | 1.05 | 2280 | `22a7ec0c7eb0c827d709dca805451914c6540cd98b0fc6b481f451c190c4018f` | 109484 | 24000 | 1 | 0.516 | `owner_review` | same text as old tone-mismatch asset; duration still long, use only if Owner likes tone | `medium_low` | `synthetic_text_only_safe_short_label; no_real_voice; no_request_level_reference_audio_or_prompt_wav` | `conditional_after_owner_listening` |
| `08c_r2_presence_zh_soft_002` | `presence` | `我在听。` | 1.05 | 3040 | `aa47601c058a9b49ef355d20f53353c449fa4fefe7cb6e7238401f12d822b96f` | 145964 | 24000 | 1 | 0.467 | `rejected` | too long for ack/presence micro-response window | `medium_low` | `synthetic_text_only_safe_short_label; no_real_voice; no_request_level_reference_audio_or_prompt_wav` | `no` |
| `08c_r2_presence_zh_soft_003` | `presence` | `我听着。` | 1.05 | 900 | `2781aafe3cc44c561b10a44ed01a73c62208eed18eb9956de9017ba19579357a` | 43244 | 24000 | 1 | 0.808 | `pass_pending_owner` | objective duration/RTF acceptable; final tone requires Owner listening | `low` | `synthetic_text_only_safe_short_label; no_real_voice; no_request_level_reference_audio_or_prompt_wav` | `conditional_after_owner_listening` |
| `08c_r2_presence_zh_soft_004` | `presence` | `你说。` | 1.05 | 1600 | `0568a11815eed0a507dc365465c92185575c1e7285f9ee6195646d2175bf8e53` | 76844 | 24000 | 1 | 0.588 | `pass_pending_owner` | objective duration/RTF acceptable; final tone requires Owner listening | `low` | `synthetic_text_only_safe_short_label; no_real_voice; no_request_level_reference_audio_or_prompt_wav` | `conditional_after_owner_listening` |

## §6. Candidate Interpretation

Best objective candidates for Owner listening:

- `08c_r2_ack_zh_soft_002` / `嗯嗯。` - 1180 ms, acknowledgement, low self-echo risk.
- `08c_r2_ack_zh_soft_004` / `在听。` - 1400 ms, acknowledgement/presence hybrid, less intimate than `我在。`.
- `08c_r2_presence_zh_soft_003` / `我听着。` - 900 ms, presence fallback if `我在。` remains tone-mismatched.
- `08c_r2_presence_zh_soft_004` / `你说。` - 1600 ms, presence prompt avoiding the old `我在。` tone pattern.

Special caution:

- `08c_r2_ack_zh_soft_001` / `嗯。` now has a more plausible 600 ms duration than the old 160 ms generation, but because the old same-text asset was Owner-rejected as generation failed, this reroll must be checked carefully for clipping/failure.
- `08c_r2_presence_zh_soft_001` / `我在。` remains `owner_review`, not a pass, because the old same text was rejected for tone mismatch and the reroll remains long at 2280 ms.
- `08c_r2_presence_zh_soft_002` / `我在听。` is rejected for 3040 ms duration.

## §7. Redline Self-check

- No `src/**`, `public/**`, or `tests/**` changes.
- No endpoint change.
- No `ServerMessage` / `ClientMessage` / WebSocket schema change.
- No provider interface change.
- No Unity connection.
- No runtime micro-response implementation.
- No mixer / ducking / AEC implementation.
- No model download.
- No NVIDIA NIM runtime, Docker, or container touch.
- No real speech, request-level reference audio, `prompt_wav`, voice clone, adaptation, fine-tune, or training.
- No 8891 runtime restart.
- No Walla WEM touch.
- No Google Drive mirror edit.
- No audio binary, raw metrics JSON, or OPC log committed to Git.

## §8. Validation

| Check | Result | Evidence |
| --- | --- | --- |
| HIMO preflight | PASS | baseline `c60f500`; `git status --short` showed only allowed Walla WEM untracked report before edits |
| OPC synthesis | PASS | `8/8` WAV generated under `/data/joi-voice-lab/assets/micro-response/08c-r2-smoke` |
| OPC eval metrics | PASS | `/data/joi-voice-lab/evals/micro-response/08c-r2-smoke/metrics_08c_r2_smoke.json`, sha256 `5aa5cea90ab93387ca0e46c2ca5d608167495428182adb3ea3d756f4b5cd9aa5` |
| OPC log text redaction | PASS | no target short text matched in `/data/joi-voice-lab/logs/micro-response/08c-r2-smoke` |
| Category boundary | PASS | generated categories limited to acknowledgement and presence |
| Git binary guard | PASS | pre-stage diff/untracked guard found no Git-tracked audio extensions; final staged guard executed before commit |
| Git diff / gate | PASS | `git diff --check` PASS; `npm run after:verify` PASS with build OK and unit tests `1947 passed | 2 skipped` |

## §9. Status

08C-R2 is complete as a narrow acknowledgement / presence reroll evidence record. It does not authorize runtime playback, registry wiring, client transport, Unity, mixer/ducking, AEC/no-self-trigger, or schema/provider-interface changes.

Next recommended step: Owner listening review of R2 WAVs, then a separate `WP-VOICE-DUPLEX-08D-MICRO-RESPONSE-ASSET-REGISTRY-DEC` only if Owner explicitly kicks it off.

## Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本 MTRS record 的双语说明覆盖。它不改变原始执行结果、metrics、hash、artifact path、Owner feedback、validation result、baseline 或 follow-up gate。

This addendum repairs bilingual explanatory coverage for this MTRS record only. It does not change the original execution result, metrics, hashes, artifact paths, Owner feedback, validation result, baseline, or follow-up gate.

### A. Summary / 摘要

08C-R2 只 reroll acknowledgement 与 presence 两类 synthetic candidates，并记录 objective metrics 与 Owner-review 状态。

08C-R2 rerolls only acknowledgement and presence synthetic candidates and records objective metrics plus Owner-review status.

### B. Redlines / 红线

本记录不进入 08D，不扩展到 concern/pause/neutral，不接 runtime，不提交 audio binary 或 raw metrics。

This record does not enter 08D, does not expand into concern/pause/neutral, does not connect runtime, and does not commit audio binaries or raw metrics.

### C. Validation / 验证

原有 Validation / Evidence 表格仍为权威记录；本附录不新增或伪造任何命令输出、测试结果、音频结果或 OPC 结果。

The original Validation / Evidence tables remain authoritative. This addendum adds or fabricates no command output, test result, audio result, or OPC result.

### D. Next WP / 后续 WP

后续候选是否进入 registry 由 Owner listening feedback 与独立 08D DEC 决定。

Whether candidates enter the registry is decided by Owner listening feedback and the standalone 08D DEC.
