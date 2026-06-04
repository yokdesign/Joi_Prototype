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

## Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本文的双语格式覆盖。它不改变本文的 technical conclusion、status、baseline、validation result、artifact status、redlines 或 follow-up WP。

This addendum repairs bilingual format coverage only. It does not change this document's technical conclusion, status, baseline, validation result, artifact status, redlines, or follow-up WP.

### A. 核心含义 / Core Meaning

本文记录 08E metadata registry landing：registry 是 Git 内 metadata record，不是 runtime-readable audio asset store。

This document records the 08E metadata registry landing: the registry is an in-Git metadata record, not a runtime-readable audio asset store.

### B. 边界 / Boundaries

它保留候选解释、Owner listening status、safety labels 与 Git binary redlines，但不授权 provider、loader、endpoint、mixer 或 playback。

It preserves candidate interpretation, Owner listening status, safety labels, and Git-binary redlines, but authorizes no provider, loader, endpoint, mixer, or playback.

### C. 红线 / Redlines

本文仍保持 docs-only / evidence-only / plan-only 边界；除非原文已经明确授权，否则不得把本文内容升级为 runtime behavior、endpoint、WebSocket schema、provider interface、Unity integration、OPC execution、audio generation/read、real speech、reference audio、`prompt_wav`、Git binary 或 Walla WEM touch。

This document keeps its docs-only / evidence-only / plan-only boundary. Unless the original document explicitly authorized it, its content must not be upgraded into runtime behavior, endpoint changes, WebSocket schema changes, provider-interface changes, Unity integration, OPC execution, audio generation/read, real speech, reference audio, `prompt_wav`, Git binaries, or Walla WEM touch.

### D. 后续 / Follow-up

后续 registry consumer 或 runtime provider 仍需单独治理。

Any registry consumer or runtime provider remains separately governed.
