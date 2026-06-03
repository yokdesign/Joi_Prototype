# 87_JOI_Voice_Micro_Response_Metadata_Registry_Landing_zh

> 本文是 `WP-VOICE-DUPLEX-08E-MICRO-RESPONSE-ASSET-REGISTRY-METADATA-IMPLEMENT` 的 metadata registry landing 说明。它只把 08D / DEC-081 授权的 micro-response asset metadata 落到 Git；不读取音频、不提交音频、不接 runtime、不实现 provider、不改 schema、不接 Unity。

## 1. Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/87_JOI_Voice_Micro_Response_Metadata_Registry_Landing_zh.md` |
| WP | `WP-VOICE-DUPLEX-08E-MICRO-RESPONSE-ASSET-REGISTRY-METADATA-IMPLEMENT` |
| Decision | `DEC-081` |
| Status | Operational · Metadata Registry Landing · Non-frozen · Docs-only |
| Applicable Base | `fe8ee0d` (`dec(voice): decide micro-response asset registry`) |
| Date | 2026-06-03 (UTC+8) |
| Execution side | Win11 / Codex GPT-5.5 → HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Frozen impact | None |

## 2. Landing Scope

08E lands a metadata-only registry at:

- `Docs/Voice_Assets/README.md`
- `Docs/Voice_Assets/micro_response_asset_registry.v0.json`

The registry records text labels, hashes, OPC-local evidence paths, audio SHA-256 values, duration/sample-rate/channel metadata, source MTR references, Owner listening status, risk labels, suppression context, and future gate notes.

It does not contain audio content, base64, binary payloads, raw OPC metrics JSON, or raw logs.

## 3. Registry Is Not Runtime

The registry is not readable by runtime today.

Locked defaults:

- `runtime_enabled_default=false`
- `client_visible_default=false`
- every entry has `runtime_enabled=false`
- every entry has `client_visible=false`

08E does not implement:

- MicroResponseProvider
- asset registry runtime loader
- runtime playback
- endpoint
- WebSocket schema change
- `ServerMessage` / `ClientMessage` change
- provider interface change
- Unity connection
- mixer / ducking
- AEC / no-self-trigger

## 4. Candidate Interpretation

The active metadata `entries` list contains eight candidate entries:

- `嗯。`
- `我听着。`
- `等一下。`
- 08C neutral `好。`
- `先别急。`
- R2 acknowledgement `好。`
- `在听。`
- `你说。`

These are metadata candidates only. Tier labels are governance tiers, not runtime readiness.

`我在。` is not Tier A. It is placed in `caution_entries` as `tier_c_caution_reroll_required` because the old same-text 08C asset was rejected for tone mismatch and the R2 asset remains long. It may not be promoted without reroll or explicit Owner clearance.

`明白。` remains in `deferred_entries` because Owner review is unresolved.

`我在听。` and `嗯嗯。` are excluded per Owner feedback and do not enter the accepted candidate pool.

## 5. Audio Storage Policy

All audio stays on OPC-local paths recorded in the MTRs:

- `/data/joi-voice-lab/assets/micro-response/08c-smoke/`
- `/data/joi-voice-lab/assets/micro-response/08c-r2-smoke/`

Git stores metadata only. Git must not store WAV / MP3 / OPUS / FLAC / PCM / M4A / ZIP files for this registry.

## 6. Future Gates

Future work requires separate Owner kickoff:

1. `WP-VOICE-DUPLEX-08F-MICRO-RESPONSE-PROVIDER-INTERFACE-DEC`
2. `WP-VOICE-DUPLEX-08G-MICRO-RESPONSE-MIXER-DUCKING-DEC`
3. `WP-VOICE-DUPLEX-08H-AEC-NO-SELF-TRIGGER-DEC`
4. `WP-VOICE-DUPLEX-08I-MICRO-RESPONSE-RUNTIME-SMOKE-PLAN`
5. asset sync / packaging / Unity playback WP, if Owner later authorizes it

Until those gates close, the registry remains governance metadata only.

## 7. Validation Requirements

08E validation must include:

- `Docs/DOC_MANIFEST.json` parse pass
- registry JSON parse pass
- `git diff --check` pass
- `npm run after:verify` pass
- staged audio/binary guard pass before commit
- forbidden path guard pass
- Walla WEM untouched
- no `src/**`, `public/**`, or `tests/**` diff

## 8. Non-claims

08E does not claim runtime availability, playback readiness, product readiness, Unity readiness, roadshow readiness, or safety readiness. It only makes the current candidate metadata easier to inspect and govern.
