# WP-VOICE-RT-P-A2 CosyVoice TTS Provider Smoke
# WP-VOICE-RT-P-A2 CosyVoice TTS Provider 烟测

---

## MTR 主阅读路径 / MTR Main Reading Path

### 摘要 / Summary

本 MTR 记录 WP-VOICE-RT-P-A2 HIMO-side CosyVoiceTtsProvider smoke。原始执行事实证明 provider 在 default-off gate 下可通过临时 tunnel 调用 A1 OPC service，并把 WAV artifact 写入 gitignored runtime path，同时保持现有 text-only StreamingTTSProvider contract。

This MTR records the WP-VOICE-RT-P-A2 HIMO-side CosyVoiceTtsProvider smoke. The original execution facts prove the provider can call the A1 OPC service through a temporary tunnel under a default-off gate and write a WAV artifact to a gitignored runtime path while preserving the existing text-only StreamingTTSProvider contract.

### 验证 / Validation

原记录中的 targeted validation、provider smoke output、OPC health、audio route evidence 与 tunnel lifecycle evidence 仍是权威证据。本次格式修复不改变 test counts、artifact bytes、sha256、sample rate、audio_s、route status 或 runtime health result。

The targeted validation, provider smoke output, OPC health, audio route evidence, and tunnel lifecycle evidence in the original record remain authoritative. This format repair changes no test count, artifact bytes, sha256, sample rate, audio_s, route status, or runtime health result.

### 红线 / Redlines

本次修复不改变 provider interface、ServerMessage、ClientMessage、WebSocket envelope、Unity-facing contract、RoadshowSignal schema 或 HIMO client-facing endpoint；不重启 runtime、不下载 model、不训练、不触 OPC container、不提交 WAV/logs/metrics。

This repair changes no provider interface, ServerMessage, ClientMessage, WebSocket envelope, Unity-facing contract, RoadshowSignal schema, or HIMO client-facing endpoint; it does not restart runtime, download a model, train, touch an OPC container, or commit WAV/log/metric artifacts.

### 下一步 / Next

A2 的历史 next step 是 A3 artifact-route transport；该 follow-up 已发生，当前修复只保持记录格式合规，不重新打开 A2 implementation。

The historical A2 next step was A3 artifact-route transport; that follow-up has already happened, and this repair only keeps the record format-compliant without reopening A2 implementation.

## 历史正文保留 / Historical Body Preserved

以下为原始 MTR 正文与此前双语附录，作为历史证据完整保留。本次修复只新增上方当前主阅读路径。

The following original MTR body and prior bilingual addendum are preserved intact as historical evidence. This repair only adds the current main reading path above.

## §0 Front-matter

| 字段 / Field | 值 / Value |
| --- | --- |
| record_id | `2026-06-02_wp-voice-rt-p-a2-cosyvoice-tts-provider_cosyvoice-provider` |
| work_package | `WP-VOICE-RT-P-A2-COSYVOICE-TTS-PROVIDER-IMPLEMENT` |
| executed_at | 2026-06-02（UTC+8） |
| archived_at | 2026-06-02（UTC+8） |
| canonical_baseline | `fa47e7a` (`docs(voice): archive OPC CosyVoice3 service smoke`) |
| executing_worker | Win11 · Codex GPT-5.5 → HIMO-KL-JOI → OPC 4×4090 |
| canonical_source | HIMO-KL-JOI VPS |
| status | `Historical · Smoke Evidence · Non-frozen` |
| supersedes | （无） |
| superseded_by | （无） |

---

## §1 Session Metadata

| 项 / Item | 值 / Value |
| --- | --- |
| DEC / Plan authority | `DEC-079` + `Docs/77_JOI_Voice_Runtime_Integration_Plan_zh.md` Phase A / P-A2 |
| HIMO repo state before execution | `HEAD = origin/main = fa47e7a`; working tree only had the allowed Walla WEM untracked report |
| Provider file | `src/providers/cosyVoiceTtsProvider.ts` |
| Factory wiring | `src/providers/providerFactory.ts` via `TTS_PROVIDER=cosyvoice` |
| Dev gate | `JOI_COSYVOICE_TTS_ENABLED=true` required; otherwise provider factory falls back to `MockTTSProvider` |
| Default OPC tunnel base URL | `http://127.0.0.1:18897` |
| OPC service target | A1 service `127.0.0.1:8897` on OPC, reached only through a temporary HIMO SSH tunnel |
| Audio artifact path | `artifacts/tts-audio/<sessionId>/<turnId>.wav` on HIMO runtime filesystem (gitignored) |
| Streaming contract | Existing text-only `StreamingTTSProvider.streamSpeak(...)`; no `interfaces.ts` signature change |

---

## §2 Test Records

| # | Scenario / step | Expected | Actual | Status |
| --- | --- | --- | --- | --- |
| 1 | Factory default-off behavior | `TTS_PROVIDER=cosyvoice` without `JOI_COSYVOICE_TTS_ENABLED=true` returns Mock | Unit test confirms Mock fallback + warning | PASS |
| 2 | Factory gated behavior | `TTS_PROVIDER=cosyvoice` with gate enabled returns `CosyVoiceTtsProvider` | Unit test confirms provider instance | PASS |
| 3 | Provider mock-fetch unit behavior | No real OPC/API call; validates POST body, stage-direction stripping, truncation, WAV artifact write, fallback | `tests/providers/cosyVoiceTtsProvider.test.ts` 5/5 passed | PASS |
| 4 | Build | TypeScript build succeeds | `npm run build` zero errors | PASS |
| 5 | Real A2 provider smoke | HIMO provider calls OPC through temporary local tunnel and writes WAV artifact | `a2-smoke/V1-002.wav` written, `65324` bytes, mono 16-bit PCM 24kHz | PASS |
| 6 | Existing GAP-04 audio route serves provider artifact | `HEAD /audio/tts-audio/a2-smoke/V1-002.wav` returns 200 | `200 audio/wav`, `content-length: 65324` | PASS |
| 7 | OPC service request evidence | A1 service records A2 request without exposing text | OPC health `request_count=3`, last_request `a2-smoke-V1-002`, `latency_s=0.835`, `audio_s=1.36`, `rtf=0.614` | PASS |
| 8 | Tunnel lifecycle | Temporary tunnel closes after smoke | HIMO `ss` shows no listener on `127.0.0.1:18897` after smoke | PASS |
| 9 | HIMO runtime untouched | 8891 stays healthy, no restart | `GET /health` returned `{"ok":true,"service":"joi-phase1-prototype"}` | PASS |
| 10 | OPC log text leak check | Service log must not contain synthetic request text or reference prompt marker | `LOG_TEXT_REDACTION_OK` | PASS |

---

## §3 Evidence Items

### §3.1 Targeted automated validation

```text
npm run test:unit -- tests/providers/cosyVoiceTtsProvider.test.ts tests/providers/providerFactory.test.ts
Test Files 2 passed
Tests 29 passed

npm run build
TypeScript build succeeded with zero errors
```

### §3.2 A2 provider smoke output

```json
{
  "providerVersion": "cosyvoice3-opc-a2-v1",
  "sessionId": "a2-smoke",
  "turnId": "V1-002",
  "chunks": [{ "text": "我在。", "isFinal": true }],
  "wall_s": 1.214,
  "wav": "artifacts/tts-audio/a2-smoke/V1-002.wav",
  "wav_bytes": 65324,
  "sha256": "3243d10dc0338d5627c8fcf762645b9c25be7a32d668db6cc8b660dc8c35c902",
  "sampleRate": 24000,
  "channels": 1,
  "bitsPerSample": 16,
  "audio_s": 1.36
}
```

### §3.3 OPC service health after A2 smoke

```text
request_count=3
ok_count=3
fail_count=0
last_request.request_id=a2-smoke-V1-002
last_request.latency_s=0.835
last_request.audio_s=1.36
last_request.rtf=0.614
last_request.wav_bytes=65324
```

### §3.4 Existing audio route evidence

```text
HTTP/1.1 200 OK
content-type: audio/wav
content-length: 65324
cache-control: private, max-age=60
```

---

## §4 Redaction Notes

- No secrets, tokens, API keys, cookies, private key contents, PEM blocks, or vendor credentials are included.
- The OPC private key content was not read; this record only mentions the pre-existing key path pattern already documented in prior OPC runbooks.
- The synthesized text is a governed synthetic JOI micro-response test phrase, not a real user utterance.
- No binary media is committed. The generated WAV is runtime-local under gitignored `artifacts/tts-audio/`.
- No raw sensor data, camera, microphone capture, real voice recording, or real user audio was used.
- The Walla WEM untracked report was not read, staged, modified, moved, or deleted.
- The temporary HIMO SSH tunnel was closed after verification.

---

## §5 Non-claims

- This record does not claim duplex wiring is complete.
- This record does not change the `StreamingTTSProvider` interface, `ServerMessage`, `ClientMessage`, WebSocket envelope, Unity-facing contract, or RoadshowSignal schema.
- This record does not add a new HIMO client-facing HTTP endpoint.
- This record does not restart HIMO runtime `8891`.
- This record does not download a model, train, fine-tune, use Docker, touch an OPC container, or call a vendor API.
- This record does not put model weights, generated WAVs, service scripts, logs, or metrics JSON into Git.

---

## §6 Next Recommended WP

`WP-VOICE-RT-P-A3-AUDIO-TRANSPORT-IMPLEMENT`

A3 should decide how the existing text-only `tts_chunk` flow exposes or schedules the out-of-band WAV artifact for client playback without changing frozen contracts unless DEC-079 is explicitly extended.

## Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本 MTRS record 的双语说明覆盖。它不改变原始执行结果、metrics、hash、artifact path、Owner feedback、validation result、baseline 或 follow-up gate。

This addendum repairs bilingual explanatory coverage for this MTRS record only. It does not change the original execution result, metrics, hashes, artifact paths, Owner feedback, validation result, baseline, or follow-up gate.

### A. Summary / 摘要

A2 记录 HIMO-side `CosyVoiceTtsProvider` smoke：provider 在 dev gate 下调用 OPC tunnel，并把 WAV artifact 写入 gitignored runtime path。

A2 records the HIMO-side `CosyVoiceTtsProvider` smoke: under a dev gate, the provider calls OPC through a tunnel and writes a WAV artifact to a gitignored runtime path.

### B. Redlines / 红线

本记录不改变 provider interface、WebSocket schema、ServerMessage/ClientMessage、Unity 或 runtime production path。

This record changes no provider interface, WebSocket schema, ServerMessage/ClientMessage, Unity boundary, or runtime production path.

### C. Validation / 验证

原有 Validation / Evidence 表格仍为权威记录；本附录不新增或伪造任何命令输出、测试结果、音频结果或 OPC 结果。

The original Validation / Evidence tables remain authoritative. This addendum adds or fabricates no command output, test result, audio result, or OPC result.

### D. Next WP / 后续 WP

后续 A3 负责通过既有 artifact route 承载 Main Voice audio transport。

The A3 follow-up carries Main Voice audio transport through the existing artifact route.
