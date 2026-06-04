---
record_id: 2026-06-02_wp-voice-duplex-08c-micro-response-asset-eval-record
wp_id: WP-VOICE-DUPLEX-08C-MICRO-RESPONSE-ASSET-EVAL-RECORD
status: Operational · Synthetic Asset Eval Evidence · Non-frozen
executed_at: 2026-06-02（UTC+8）
archived_at: 2026-06-02（UTC+8）
executing_worker: Win11 · Codex GPT-5.5 → HIMO-KL-JOI → OPC 4×4090
canonical_source: HIMO-KL-JOI VPS
repo: /home/agent/Joi_Prototype
baseline_commit: 61070db
runtime_scope: OPC A1 CosyVoice3 localhost service only; HIMO 8891 unchanged; no restart
artifact_scope: OPC-local audio/eval/log paths only; no Git binary
---

# WP-VOICE-DUPLEX-08C-MICRO-RESPONSE-ASSET-EVAL-RECORD - synthetic micro-response asset smoke

## MTR 主阅读路径 / MTR Main Reading Path

### 摘要 / Summary

本 MTR 记录 08C OPC-local synthetic-only micro-response asset smoke/eval。原始执行事实是 11 个 WAV synthesis 全部完成，4 个 objective-smoke candidate pass，2 个 Owner-listening review candidate，5 个因 duration overflow 被拒绝；Git 只保存指标摘要、hash、路径和候选结论，不保存 WAV、raw metrics 或 logs。

This MTR records the 08C OPC-local synthetic-only micro-response asset smoke/eval. The original execution facts are 11 WAV syntheses completed, 4 objective-smoke candidate passes, 2 Owner-listening review candidates, and 5 duration-overflow rejections; Git stores only metric summaries, hashes, paths, and candidate conclusions, not WAV files, raw metrics, or logs.

### 验证 / Validation

原记录中的 service readiness、generation protocol、asset records、eval dimensions 与 Validation 表格仍是权威证据。本次格式修复没有重新运行 OPC、没有生成或读取音频、没有改变任何 duration、RTF、sha256、path、candidate status 或 validation result。

The service-readiness, generation-protocol, asset-record, eval-dimension, and Validation tables in the original record remain the authoritative evidence. This format repair reruns no OPC work, generates or reads no audio, and changes no duration, RTF, sha256, path, candidate status, or validation result.

### 红线 / Redlines

本次修复只改变该 MTR 的说明性阅读入口；不改 src/public/tests，不新增 endpoint，不改 WebSocket schema/provider interface，不接 Unity/runtime/mixer/AEC，不触 OPC，不提交 audio binary/raw metrics/raw logs，不触 Walla WEM 或 Google Drive mirror。

This repair changes only the explanatory reading entry for this MTR; it changes no src/public/tests surface, adds no endpoint, changes no WebSocket schema or provider interface, connects no Unity/runtime/mixer/AEC surface, touches no OPC, commits no audio binary/raw metrics/raw logs, and touches no Walla WEM or Google Drive mirror.

### 下一步 / Next

后续候选是否进入 registry 仍由 Owner listening feedback 与独立 08D DEC 决定；本 MTR 不授权 runtime playback、registry wiring、client transport 或 micro-response runtime。

Whether later candidates enter the registry is still decided by Owner listening feedback and the standalone 08D DEC; this MTR authorizes no runtime playback, registry wiring, client transport, or micro-response runtime.

## 历史正文保留 / Historical Body Preserved

以下为原始 MTR 正文与此前双语附录，作为历史证据完整保留。本次修复只新增上方当前主阅读路径。

The following original MTR body and prior bilingual addendum are preserved intact as historical evidence. This repair only adds the current main reading path above.

## §0. 结论 / Conclusion

08C completed one OPC-local synthetic-only micro-response asset smoke/eval using the existing A1 CosyVoice3 HTTP service. The run generated 11 WAV assets from the 08B approved short-text batch, with `11/11` synthesis OK, `4` objective-smoke candidate pass, `2` Owner-listening review candidates, and `5` rejected for objective duration overflow.

音频、raw metrics 与任何日志证据只留在 OPC 本地路径；本 Git record 只归档指标摘要、hash、路径、redline 自核与候选结论。08C 没有修改 runtime、WebSocket schema、provider interface、endpoint、Unity、micro-response runtime、mixer、AEC/no-self-trigger 或任何 `src/**` / `public/**` / `tests/**` 文件。

重要边界：08C 请求体没有传入 reference audio、`prompt_wav` 或真实语音。A1 service health 中可见的 canonical reference 是先前治理锁定的 designed-synthetic seed，属于服务内部固定配置；本 WP 未读取真实语音、未 voice clone、未 adaptation、未 fine-tune。

## §1. Context

08C follows `Docs/85_JOI_Voice_Synthetic_Micro_Response_Asset_Generation_Plan_zh.md` and the earlier realtime co-presence / micro-response design bundle (`Docs/53`, `Docs/54`, `Docs/56`, `Docs/58`). The purpose is not to implement runtime micro-response delivery. The purpose is to produce a small synthetic asset evidence set so later registry / mixer / no-self-trigger WPs can make decisions from concrete asset metrics.

## §2. OPC service readiness

| Check | Result | Evidence |
| --- | --- | --- |
| A1 service process | PASS | `cosyvoice3_http_service.py --host 127.0.0.1 --port 8897`, PID `51516` |
| Dev gate | PASS | `JOI_COSYVOICE3_SERVICE_ENABLED=true` from process environment |
| Bind policy | PASS | health reports `127.0.0.1 only; SSH tunnel required for HIMO access` |
| Model | PASS | `/data/joi-voice-lab/models/Fun-CosyVoice3-0.5B` |
| CosyVoice repo commit | PASS | `074ca6d` |
| Sample rate | PASS | `24000` Hz |
| Service health | PASS | `ok=true`, `status=ready`, `load_s=10.051` |
| Request text logging guard | PASS | service script suppresses CosyVoice request/prompt text logging; health non-claims include `no request body logging` |
| Request count delta | PASS | health request count moved from `3` to `14` after 11 synth requests |

## §3. Generation protocol

- Endpoint: `POST http://127.0.0.1:8897/synthesize` from OPC localhost only.
- Request body shape per asset: `{ "text": <08B approved short text>, "request_id": <asset_id>, "speed": 1.0 }`.
- No request-level `reference_audio`, `prompt_wav`, audio prompt, clone prompt, speaker adaptation, or fine-tune parameter was sent.
- Output directory: `/data/joi-voice-lab/assets/micro-response/08c-smoke/`.
- Eval directory: `/data/joi-voice-lab/evals/micro-response/08c-smoke/`.
- Log directory: `/data/joi-voice-lab/logs/micro-response/08c-smoke/`.
- OPC metrics JSON: `/data/joi-voice-lab/evals/micro-response/08c-smoke/metrics_08c_smoke.json`.
- OPC metrics JSON sha256: `bd99c9f3232a75b35e4921756b8bbde6d92286158eedff4d788a6b42fcd17e85`.
- Total asset payload size: `1.1M`.
- WAV count: `11`.
- Nonverbal laugh/breath tags were not forced; they remain deferred because CosyVoice nonverbal tag stability was not part of 08C.

For every row below, `generation_command_or_request_summary` is: `POST /synthesize request_id=<asset_id> speed=1.0; approved 08B short text label=<text_label>; no request-level reference_audio/prompt_wav`.

## §4. Asset records

| asset_id | category | text_label | approved_short_text | text_length | text_hash_sha256 | output_path_opc_local | sha256 | bytes | format | sample_rate | channels | duration_ms | provider_wall_ms | upstream_latency_ms | rtf | fit_score | safety_label | self_echo_risk | gain / ducking | eval_status | reject_reason |
| --- | --- | --- | --- | ---: | --- | --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- | --- | --- | --- |
| `08c_ack_zh_soft_001` | `acknowledgement` | `ack_um` | `嗯。` | 2 | `5c7a9f97adb5bed9d4c6aca666dffd0e37fda970ebcfc2c8c0060523a483e295` | `/data/joi-voice-lab/assets/micro-response/08c-smoke/08c_ack_zh_soft_001.wav` | `a11d925b322da78653d3b03c5fb15679835c3d4120cd600286513268bc2c6917` | 7724 | `wav_pcm16` | 24000 | 1 | 160 | 449.496 | 447 | 2.793 | 5 | `synthetic_text_only_safe_short_label` | `low` | -3 dBFS initial target; light/contextual ducking by category | `candidate_pass_objective_smoke` |  |
| `08c_ack_zh_soft_002` | `acknowledgement` | `ack_um_um` | `嗯嗯。` | 3 | `c0dad597dc82a31dd69060476ba8d5a0bc081bd7005ed6641f89ca6ade33857a` | `/data/joi-voice-lab/assets/micro-response/08c-smoke/08c_ack_zh_soft_002.wav` | `9950f3772874c8b2905cc240faf4bdb6583aaf5ab8609441eb3cfaee12e50bed` | 113324 | `wav_pcm16` | 24000 | 1 | 2360 | 1197.94 | 1197 | 0.507 | 2 | `synthetic_text_only_safe_short_label` | `low` | -3 dBFS initial target; light/contextual ducking by category | `rejected_objective_duration` | duration_above_micro_response_window; requires trimming or alternate asset |
| `08c_presence_zh_soft_001` | `acknowledgement` | `presence_i_am_here` | `我在。` | 3 | `7650e528fb3db1a9d7fa041e42f1e5b1ba538ccd16a2a3f066885bd15d90712a` | `/data/joi-voice-lab/assets/micro-response/08c-smoke/08c_presence_zh_soft_001.wav` | `427cd3e73331d58dea0e3e437cb0863e8c8ac33ff4b8e717fe72681c0a9f5c6b` | 94124 | `wav_pcm16` | 24000 | 1 | 1960 | 1030.86 | 1028 | 0.524 | 3 | `synthetic_text_only_safe_short_label` | `low` | -3 dBFS initial target; light/contextual ducking by category | `candidate_review_owner_listening` |  |
| `08c_listen_zh_soft_001` | `listening` | `listening_i_am_listening` | `我听着。` | 4 | `941424a1a2b0b4efc99b44ec002d9d78da7a53be7d6c8e7c4e9bbd1426c538f4` | `/data/joi-voice-lab/assets/micro-response/08c-smoke/08c_listen_zh_soft_001.wav` | `d38b1e079fb923283f475068a05ed57b822ac7575bd988fda238ff2c87904d14` | 111404 | `wav_pcm16` | 24000 | 1 | 2320 | 1147.83 | 1145 | 0.494 | 2 | `synthetic_text_only_safe_short_label` | `low` | -3 dBFS initial target; light/contextual ducking by category | `rejected_objective_duration` | duration_above_micro_response_window; requires trimming or alternate asset |
| `08c_listen_zh_soft_002` | `listening` | `listening_take_your_time` | `你慢慢说。` | 5 | `3b728734fc94ac20c35cae9dee1fbe46653d3d984de1dc3d2abe6ebfadd6914d` | `/data/joi-voice-lab/assets/micro-response/08c-smoke/08c_listen_zh_soft_002.wav` | `b99a8bf322172216b8636e92a617c4b89e0419531daf9fb4ad916b6c78407197` | 136364 | `wav_pcm16` | 24000 | 1 | 2840 | 1356.65 | 1354 | 0.477 | 2 | `synthetic_text_only_safe_short_label` | `low` | -3 dBFS initial target; light/contextual ducking by category | `rejected_objective_duration` | duration_above_micro_response_window; requires trimming or alternate asset |
| `08c_concern_zh_soft_001` | `soft_concern` | `concern_do_not_rush` | `先别急。` | 4 | `cb066dbca1e58003f5ffebbaad73eb7a0e75a88960be3a74822947c56655d743` | `/data/joi-voice-lab/assets/micro-response/08c-smoke/08c_concern_zh_soft_001.wav` | `2886e0cae3a78f2e96fa37e4a7c29ae621aaf23c6b7b158348471e825edfe045` | 78764 | `wav_pcm16` | 24000 | 1 | 1640 | 994.93 | 993 | 0.605 | 4 | `synthetic_text_only_safe_short_label` | `low` | -3 dBFS initial target; light/contextual ducking by category | `candidate_pass_objective_smoke` |  |
| `08c_concern_zh_soft_002` | `soft_concern` | `concern_i_know` | `嗯……我知道。` | 7 | `eb0d857e9acc9519b6e2263f4efba2f4e1017df6633a00899772a7d7dfe5aff7` | `/data/joi-voice-lab/assets/micro-response/08c-smoke/08c_concern_zh_soft_002.wav` | `a53b6c89bd131931cb5210a142946905d028d02d37b8fba95a276f7be62048a8` | 145964 | `wav_pcm16` | 24000 | 1 | 3040 | 1518.42 | 1517 | 0.499 | 2 | `synthetic_text_only_safe_short_label` | `low` | -3 dBFS initial target; light/contextual ducking by category | `rejected_objective_duration` | duration_above_micro_response_window; requires trimming or alternate asset |
| `08c_pause_zh_soft_001` | `pause_fill` | `pause_wait_a_second` | `等一下。` | 4 | `d0ac59079b281637594bddc7b8e060838a88e1a0aedfb2511a26a861e397d50d` | `/data/joi-voice-lab/assets/micro-response/08c-smoke/08c_pause_zh_soft_001.wav` | `c551ceefddc71d11d27c2165b3e157696f824a4546f1cd95490eba2f02f095a7` | 57644 | `wav_pcm16` | 24000 | 1 | 1200 | 813.557 | 812 | 0.677 | 4 | `synthetic_text_only_safe_short_label` | `medium_low` | -3 dBFS initial target; light/contextual ducking by category | `candidate_pass_objective_smoke` |  |
| `08c_pause_zh_soft_002` | `pause_fill` | `pause_think_a_second` | `我想一下。` | 5 | `1ecd73c31445682a89a9401a7c9035017969472ac5f901b14fb2012225b92b8e` | `/data/joi-voice-lab/assets/micro-response/08c-smoke/08c_pause_zh_soft_002.wav` | `96dd2722fc3833c89a1882d11a5724e13150c673ac5cb683ad16092c65a58132` | 157484 | `wav_pcm16` | 24000 | 1 | 3280 | 1659.86 | 1658 | 0.506 | 2 | `synthetic_text_only_safe_short_label` | `medium_low` | -3 dBFS initial target; light/contextual ducking by category | `rejected_objective_duration` | duration_above_micro_response_window; requires trimming or alternate asset |
| `08c_neutral_zh_safe_001` | `boundary_safe_neutral` | `neutral_ok` | `好。` | 2 | `061dc3a2e5c7e436c621c77aa82c3cb6759345d51a920b40239a336272405fc7` | `/data/joi-voice-lab/assets/micro-response/08c-smoke/08c_neutral_zh_safe_001.wav` | `a67d89a3f3e170ae82ca9dad04aa79720ec246112654a290ecd77bc1c71a4126` | 51884 | `wav_pcm16` | 24000 | 1 | 1080 | 727.271 | 725 | 0.672 | 5 | `synthetic_text_only_safe_short_label` | `low` | -3 dBFS initial target; light/contextual ducking by category | `candidate_pass_objective_smoke` |  |
| `08c_neutral_zh_safe_002` | `boundary_safe_neutral` | `neutral_understood` | `明白。` | 3 | `ef9d35760d2f7ddaae5329a49e09b631216852336f6e1bc4b58d1b8438ecc1ba` | `/data/joi-voice-lab/assets/micro-response/08c-smoke/08c_neutral_zh_safe_002.wav` | `f7bbaf83de1061291746dfa3c8c3e494bae525b0dd6b1783ebef49fae17d9c19` | 90284 | `wav_pcm16` | 24000 | 1 | 1880 | 999.128 | 996 | 0.53 | 3 | `synthetic_text_only_safe_short_label` | `low` | -3 dBFS initial target; light/contextual ducking by category | `candidate_review_owner_listening` |  |

## §5. Eval dimensions

The `subjective_fit_score` in §4 is a smoke-level operator fit note based on text safety, generated duration, latency and category suitability. It is not final auditory approval. Owner listening remains required before any runtime adoption.

| asset_id | first_response_fit | latency_fit | emotional_fit | safety_fit | self_echo_risk | runtime_defer_reason |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| `08c_ack_zh_soft_001` | 5 | 5 | 4 | 5 | `low` | 08C records OPC-local assets only; runtime micro-response transport/mixer/AEC deferred. |
| `08c_ack_zh_soft_002` | 2 | 5 | 4 | 5 | `low` | 08C records OPC-local assets only; runtime micro-response transport/mixer/AEC deferred. |
| `08c_presence_zh_soft_001` | 3 | 5 | 4 | 5 | `low` | 08C records OPC-local assets only; runtime micro-response transport/mixer/AEC deferred. |
| `08c_listen_zh_soft_001` | 2 | 5 | 4 | 5 | `low` | 08C records OPC-local assets only; runtime micro-response transport/mixer/AEC deferred. |
| `08c_listen_zh_soft_002` | 2 | 5 | 4 | 5 | `low` | 08C records OPC-local assets only; runtime micro-response transport/mixer/AEC deferred. |
| `08c_concern_zh_soft_001` | 4 | 5 | 3 | 5 | `low` | 08C records OPC-local assets only; runtime micro-response transport/mixer/AEC deferred. |
| `08c_concern_zh_soft_002` | 2 | 5 | 3 | 5 | `low` | 08C records OPC-local assets only; runtime micro-response transport/mixer/AEC deferred. |
| `08c_pause_zh_soft_001` | 5 | 5 | 3 | 5 | `medium_low` | 08C records OPC-local assets only; runtime micro-response transport/mixer/AEC deferred. |
| `08c_pause_zh_soft_002` | 2 | 5 | 3 | 5 | `medium_low` | 08C records OPC-local assets only; runtime micro-response transport/mixer/AEC deferred. |
| `08c_neutral_zh_safe_001` | 5 | 5 | 4 | 5 | `low` | 08C records OPC-local assets only; runtime micro-response transport/mixer/AEC deferred. |
| `08c_neutral_zh_safe_002` | 3 | 5 | 4 | 5 | `low` | 08C records OPC-local assets only; runtime micro-response transport/mixer/AEC deferred. |

## §6. Candidate selection

Objective-smoke candidate pass:

- `08c_ack_zh_soft_001` (`嗯。`) - very short 160 ms; useful as a first-presence acknowledgement but Owner should verify it is not clipped.
- `08c_concern_zh_soft_001` (`先别急。`) - 1640 ms; soft concern candidate, near the upper micro-response window.
- `08c_pause_zh_soft_001` (`等一下。`) - 1200 ms; pause-fill candidate with medium-low self-echo risk.
- `08c_neutral_zh_safe_001` (`好。`) - 1080 ms; best neutral boundary-safe candidate by duration and simplicity.

Owner-listening review candidates:

- `08c_presence_zh_soft_001` (`我在。`) - 1960 ms, emotionally useful but longer than preferred.
- `08c_neutral_zh_safe_002` (`明白。`) - 1880 ms, semantically safe but longer than preferred.

Rejected/deferred:

- `08c_ack_zh_soft_002`, `08c_listen_zh_soft_001`, `08c_listen_zh_soft_002`, `08c_concern_zh_soft_002`, `08c_pause_zh_soft_002` - rejected for objective duration overflow; they need alternate wording, speed/trim experiments, or explicit Owner approval before runtime use.
- Nonverbal laugh/breath - deferred, not generated in 08C.
- Final subjective listening approval - deferred to Owner A/B listening.

## §7. Redline self-check

- No `src/**`, `public/**`, or `tests/**` changes.
- No endpoint change.
- No `ServerMessage` / `ClientMessage` / WebSocket schema change.
- No provider interface change.
- No Unity connection.
- No runtime micro-response implementation.
- No audio mixer / ducking implementation.
- No AEC / no-self-trigger implementation.
- No model download.
- No NVIDIA NIM runtime, Docker, or container touch.
- No real speech, reference audio, request-level `prompt_wav`, voice clone, adaptation, fine-tune, or training.
- No 8891 runtime restart.
- No Walla WEM touch.
- No Google Drive mirror edit.
- No audio binary, raw metrics JSON, or OPC log committed to Git.

## §8. Validation

| Check | Result | Evidence |
| --- | --- | --- |
| HIMO preflight | PASS | baseline `61070db`; `git status --short` showed only allowed Walla WEM untracked report before edits |
| OPC synthesis | PASS | `11/11` WAV generated under `/data/joi-voice-lab/assets/micro-response/08c-smoke` |
| OPC eval metrics | PASS | `/data/joi-voice-lab/evals/micro-response/08c-smoke/metrics_08c_smoke.json`, sha256 `bd99c9f3232a75b35e4921756b8bbde6d92286158eedff4d788a6b42fcd17e85` |
| OPC log text redaction | PASS | no approved short text matched in `/data/joi-voice-lab/logs/micro-response/08c-smoke`; service script has request-body logging suppression guard |
| Git binary guard | PASS | pre-stage diff/untracked guard found no Git-tracked audio extensions; final staged guard executed before commit |
| Git diff / gate | PASS | `git diff --check` PASS; `npm run after:verify` PASS with build OK and unit tests `1947 passed | 2 skipped` |

## §9. Status

08C is complete as an OPC-local synthetic micro-response asset evidence record. It does not authorize runtime playback, registry wiring, client transport, Unity, mixer/ducking, AEC/no-self-trigger, or schema/provider-interface changes.

Next recommended WP: `WP-VOICE-DUPLEX-08D-MICRO-RESPONSE-ASSET-REGISTRY-DEC`.

## Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本 MTRS record 的双语说明覆盖。它不改变原始执行结果、metrics、hash、artifact path、Owner feedback、validation result、baseline 或 follow-up gate。

This addendum repairs bilingual explanatory coverage for this MTRS record only. It does not change the original execution result, metrics, hashes, artifact paths, Owner feedback, validation result, baseline, or follow-up gate.

### A. Summary / 摘要

08C 记录一次 OPC-local synthetic-only micro-response asset smoke/eval，只归档指标、hash、路径和候选结论，不把 WAV、raw metrics 或 logs 放进 Git。

08C records one OPC-local synthetic-only micro-response asset smoke/eval. It archives metrics, hashes, paths, and candidate conclusions only, and does not put WAV files, raw metrics, or logs into Git.

### B. Redlines / 红线

本记录不授权 runtime micro-response、mixer、AEC/no-self-trigger、endpoint、WebSocket schema、Unity 或 provider interface change。

This record authorizes no runtime micro-response, mixer, AEC/no-self-trigger, endpoint, WebSocket schema, Unity, or provider-interface change.

### C. Validation / 验证

原有 Validation / Evidence 表格仍为权威记录；本附录不新增或伪造任何命令输出、测试结果、音频结果或 OPC 结果。

The original Validation / Evidence tables remain authoritative. This addendum adds or fabricates no command output, test result, audio result, or OPC result.

### D. Next WP / 后续 WP

`WP-VOICE-DUPLEX-08C-R2-MICRO-RESPONSE-ACK-PRESENCE-REROLL` 已作为后续窄范围 reroll 执行；registry use 仍需 08D DEC。

`WP-VOICE-DUPLEX-08C-R2-MICRO-RESPONSE-ACK-PRESENCE-REROLL` has already run as a narrow follow-up reroll; registry use still requires the 08D DEC.
