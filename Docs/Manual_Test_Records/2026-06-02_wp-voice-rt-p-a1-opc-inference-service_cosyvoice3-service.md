# WP-VOICE-RT-P-A1 OPC CosyVoice3 Inference Service Smoke
# WP-VOICE-RT-P-A1 OPC CosyVoice3 推理服务烟测

---

## MTR 主阅读路径 / MTR Main Reading Path

### 摘要 / Summary

本 MTR 记录 WP-VOICE-RT-P-A1 OPC-local CosyVoice3 resident HTTP service smoke。原始执行事实证明服务在 OPC localhost 上 ready，能完成 synthetic-only POST smoke 并返回 WAV artifact metrics，同时保持 HIMO 8891 runtime 未接入、未重启。

This MTR records the WP-VOICE-RT-P-A1 OPC-local CosyVoice3 resident HTTP service smoke. The original execution facts prove the service was ready on OPC localhost, handled synthetic-only POST smoke requests, and returned WAV artifact metrics while keeping the HIMO 8891 runtime unintegrated and unrestarted.

### 验证 / Validation

原记录中的 session metadata、test records、service health、bind evidence、smoke output、tunnel/public exposure evidence 与 runtime health evidence 仍是权威证据。本次格式修复不重新执行 OPC、不改变 load_s、latency、RTF、sha256、service path 或 health result。

The session metadata, test records, service health, bind evidence, smoke output, tunnel/public exposure evidence, and runtime health evidence in the original record remain authoritative. This format repair reruns no OPC work and changes no load_s, latency, RTF, sha256, service path, or health result.

### 红线 / Redlines

本次修复不接 HIMO runtime，不新增 public endpoint，不部署 production service，不下载 model，不训练，不提交 service scripts/logs/weights/WAV，不触 OPC container、8891 restart、Walla WEM 或 Google Drive mirror。

This repair does not connect the HIMO runtime, add a public endpoint, deploy a production service, download a model, train, commit service scripts/logs/weights/WAV files, or touch an OPC container, 8891 restart, Walla WEM, or Google Drive mirror.

### 下一步 / Next

A1 的历史 next step 是 A2 HIMO-side CosyVoiceTtsProvider；该 follow-up 已发生，当前修复只保持记录格式合规，不重新打开 A1 execution。

The historical A1 next step was the A2 HIMO-side CosyVoiceTtsProvider; that follow-up has already happened, and this repair only keeps the record format-compliant without reopening A1 execution.

## 历史正文保留 / Historical Body Preserved

以下为原始 MTR 正文与此前双语附录，作为历史证据完整保留。本次修复只新增上方当前主阅读路径。

The following original MTR body and prior bilingual addendum are preserved intact as historical evidence. This repair only adds the current main reading path above.

## §0 Front-matter

| 字段 / Field | 值 / Value |
| --- | --- |
| record_id | `2026-06-02_wp-voice-rt-p-a1-opc-inference-service_cosyvoice3-service` |
| work_package | `WP-VOICE-RT-P-A1-OPC-INFERENCE-SERVICE-IMPLEMENT` |
| executed_at | 2026-06-02（UTC+8） |
| archived_at | 2026-06-02（UTC+8） |
| canonical_baseline | `93bd819` (`docs(affect): add WEM compatibility plan`) |
| executing_worker | Win11 · Codex GPT-5.5 → HIMO-KL-JOI → OPC 4×4090 |
| canonical_source | HIMO-KL-JOI VPS |
| status | `Historical · Smoke Evidence · Non-frozen` |
| supersedes | （无） |
| superseded_by | （无） |

---

## §1 Session Metadata

| 项 / Item | 值 / Value |
| --- | --- |
| DEC / Plan authority | `DEC-079` + `Docs/77_JOI_Voice_Runtime_Integration_Plan_zh.md` Phase A / P-A1 |
| HIMO repo state before execution | `HEAD = origin/main = 93bd819`; working tree only had the allowed Walla WEM untracked report |
| OPC host path | `root@111.47.157.18 -p 61268` via HIMO key path |
| OPC service path | `/data/joi-voice-lab/services/cosyvoice3-http/`（OPC-local, not in Git） |
| Service script | `/data/joi-voice-lab/services/cosyvoice3-http/cosyvoice3_http_service.py` |
| Runner script | `/data/joi-voice-lab/services/cosyvoice3-http/run_cosyvoice3_http_service.sh` |
| Service process | PID `51516` after log-suppression restart |
| Bind policy | `127.0.0.1:8897` only; HIMO access requires SSH tunnel; public `111.47.157.18:8897` not reachable |
| Python env | `/data/joi-voice-lab/envs/voice-cosy-sft-py310-v2`（Python 3.10.20） |
| CosyVoice repo | `/data/joi-voice-lab/src/CosyVoice` commit `074ca6d` |
| Model | `/data/joi-voice-lab/models/Fun-CosyVoice3-0.5B` |
| Canonical reference seed | `/data/joi-voice-lab/assets/joi_canonical_ref_v1.wav` |
| Reference seed sha256 | `da8b43c2f5c94fafb9f46ab1b11adb8d9ce525b7ee1a1ac3f2fc4bca814e9dff` |
| Service health load | `load_s = 10.051`, `sample_rate = 24000`, `repo_commit = 074ca6d` |
| Service output metrics | `/data/joi-voice-lab/outputs/runtime-a1/cosyvoice3-service-smoke/metrics_cosyvoice3_http_a1.json` |
| Service log | `/data/joi-voice-lab/logs/cosyvoice3-service/cosyvoice3_http_8897.log` |

---

## §2 Test Records

| # | Scenario / step | Expected | Actual | Status |
| --- | --- | --- | --- | --- |
| 1 | OPC service starts with explicit dev gate | Service starts only with `JOI_COSYVOICE3_SERVICE_ENABLED=true`, no Docker/systemd/container touch | Runner started service via micromamba env; no Docker/systemd/container path used | PASS |
| 2 | Localhost-only health | `GET http://127.0.0.1:8897/health` returns ready JSON | Ready JSON: `ok=true`, service `joi-cosyvoice3-opc-a1`, `load_s=10.051`, `sample_rate=24000`, `repo_commit=074ca6d` | PASS |
| 3 | Synthetic POST smoke V1-002 | `POST /synthesize` returns 16-bit PCM WAV for `我在。` | `200 audio/wav`; latency `3.157s`, audio `1.040s`, RTF `3.036`; WAV sha256 `3e72f0cacc99832e43439a96d0fed53d030dfc347ec54e1c7e1ac4516c7a6e26` | PASS |
| 4 | Synthetic POST smoke V1-004 with speed fix | `POST /synthesize` returns 16-bit PCM WAV for `我听着。` with `speed=0.9` | `200 audio/wav`; latency `1.470s`, audio `3.540s`, RTF `0.415`; WAV sha256 `e3b573b008ba1c16d7a8eb9322f505f77a8dd825ce8ef25a546187262db7adef` | PASS |
| 5 | HIMO tunnel path | Temporary HIMO tunnel can reach OPC localhost service, then closes | `127.0.0.1:18897 -> 127.0.0.1:8897` health returned ready; tunnel closed cleanly | PASS |
| 6 | Public exposure check | Direct `http://111.47.157.18:8897/health` from HIMO is not reachable | Curl timed out after 3s: expected because service binds only `127.0.0.1` | PASS |
| 7 | 8891 runtime untouched | HIMO runtime health remains up | `GET http://127.0.0.1:8891/health` returned `{"ok":true,"service":"joi-phase1-prototype"}` | PASS |
| 8 | Log text leak check | Service log must not contain synthetic request text or reference prompt text after suppression restart | `grep` for smoke text / canonical reference sentence / prompt marker returned no matches | PASS |

---

## §3 Evidence Items

### §3.1 Service health

```text
{'ok': True, 'service': 'joi-cosyvoice3-opc-a1', 'status': 'ready', 'load_s': 10.051, 'sample_rate': 24000, 'repo_commit': '074ca6d', 'request_count': 2, 'ok_count': 2, 'fail_count': 0}
```

### §3.2 Local bind evidence

```text
LISTEN 0 5 127.0.0.1:8897 0.0.0.0:* users:(("pt_main_thread",pid=51516,fd=51))
```

### §3.3 Smoke output evidence

| item | text class | speed | wav path (OPC only) | bytes | wav format | latency_s | audio_s | rtf | sha256 |
| --- | --- | ---: | --- | ---: | --- | ---: | ---: | ---: | --- |
| V1-002 | synthetic Doc 72 / canonical micro-response | 1.0 | `/data/joi-voice-lab/outputs/runtime-a1/cosyvoice3-service-smoke/a1_V1-002.wav` | 49,964 | mono / 16-bit PCM / 24kHz | 3.157 | 1.040 | 3.036 | `3e72f0cacc99832e43439a96d0fed53d030dfc347ec54e1c7e1ac4516c7a6e26` |
| V1-004 | synthetic Doc 72 / canonical micro-response | 0.9 | `/data/joi-voice-lab/outputs/runtime-a1/cosyvoice3-service-smoke/a1_V1-004.wav` | 169,964 | mono / 16-bit PCM / 24kHz | 1.470 | 3.540 | 0.415 | `e3b573b008ba1c16d7a8eb9322f505f77a8dd825ce8ef25a546187262db7adef` |

### §3.4 Tunnel and public exposure evidence

```text
HIMO tunnel health: {'ok': True, 'service': 'joi-cosyvoice3-opc-a1', 'status': 'ready', 'load_s': 10.051, 'sample_rate': 24000, 'repo_commit': '074ca6d', 'request_count': 2}
TUNNEL_CLOSED_OK
PUBLIC_8897_NOT_REACHABLE_EXPECTED
```

### §3.5 HIMO runtime evidence

```text
{"ok":true,"service":"joi-phase1-prototype"}
HIMO_8891_HEALTH_OK
```

---

## §4 Redaction Notes

- No secrets, tokens, API keys, cookies, private key contents, PEM blocks, or vendor credentials are included.
- The OPC private key content was not read; this record only mentions the pre-existing key path pattern already documented in prior OPC runbooks.
- The two synthesized texts are synthetic, previously governed JOI micro-response test phrases, not real user utterances.
- No binary media is committed. WAV files and metrics JSON remain on OPC under `/data/joi-voice-lab/outputs/runtime-a1/`.
- No raw sensor data, camera, microphone capture, real voice recording, or real user audio was used.
- The Walla WEM untracked report was not read, staged, modified, moved, or deleted.
- The temporary HIMO SSH tunnel was closed after verification.

---

## §5 Non-claims

- This record does not claim HIMO 8891 runtime integration.
- This record does not claim `CosyVoiceTtsProvider` exists yet.
- This record does not add a HIMO client-facing endpoint, WebSocket schema, provider contract, or Unity-facing contract.
- This record does not claim production deployment or availability SLA.
- This record does not authorize ASR, multi-turn voice capture, camera/mic/sensor capture, GPT-SoVITS runtime adoption, model download, training, fine-tune, or vendor API use.
- This record does not put model weights, generated WAVs, service scripts, logs, or metrics JSON into Git.

---

## §6 Next Recommended WP

`WP-VOICE-RT-P-A2-COSYVOICE-TTS-PROVIDER-IMPLEMENT`

A2 should create the HIMO-side `CosyVoiceTtsProvider` behind `JOI_COSYVOICE_TTS_ENABLED` default-off, use Node built-in `fetch`, call this OPC service only through an SSH tunnel or equivalent local-only path, and gracefully fall back to `mockTtsProvider` on timeout or OPC unreachability.

## Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本 MTRS record 的双语说明覆盖。它不改变原始执行结果、metrics、hash、artifact path、Owner feedback、validation result、baseline 或 follow-up gate。

This addendum repairs bilingual explanatory coverage for this MTRS record only. It does not change the original execution result, metrics, hashes, artifact paths, Owner feedback, validation result, baseline, or follow-up gate.

### A. Summary / 摘要

A1 记录 OPC-local CosyVoice3 resident HTTP service smoke，证明服务可在 OPC 内部完成 synthetic-only request 并返回 artifact metrics。

A1 records the OPC-local CosyVoice3 resident HTTP service smoke, proving the service can handle synthetic-only requests inside OPC and return artifact metrics.

### B. Redlines / 红线

本记录不接 HIMO runtime、不新增 public endpoint、不部署生产服务、不下载模型、不训练、不提交 service scripts/logs/weights。

This record does not connect HIMO runtime, add a public endpoint, deploy production service, download models, train, or commit service scripts, logs, or weights.

### C. Validation / 验证

原有 Validation / Evidence 表格仍为权威记录；本附录不新增或伪造任何命令输出、测试结果、音频结果或 OPC 结果。

The original Validation / Evidence tables remain authoritative. This addendum adds or fabricates no command output, test result, audio result, or OPC result.

### D. Next WP / 后续 WP

后续 A2 通过 default-off provider gate 在 HIMO 侧调用该服务。

The A2 follow-up calls this service from HIMO through a default-off provider gate.
