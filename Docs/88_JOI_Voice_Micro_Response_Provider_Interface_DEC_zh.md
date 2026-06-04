# 88_JOI_Voice_Micro_Response_Provider_Interface_DEC_zh

> 本文是 `WP-VOICE-DUPLEX-08F-MICRO-RESPONSE-PROVIDER-INTERFACE-DEC` 的 docs-only DEC。它只决定未来 MicroResponseProvider 的内部边界；不实现 provider，不改 `src/**`、`public/**`、`tests/**`，不新增 endpoint，不改 WebSocket schema，不改 `ServerMessage` / `ClientMessage`，不改 `StreamingTTSProvider` 或 `src/providers/interfaces.ts`，不接 Unity，不实现 playback / mixer / ducking / AEC / no-self-trigger。

## 1. Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/88_JOI_Voice_Micro_Response_Provider_Interface_DEC_zh.md` |
| DEC | `DEC-082` |
| WP | `WP-VOICE-DUPLEX-08F-MICRO-RESPONSE-PROVIDER-INTERFACE-DEC` |
| Status | Operational · DEC · Non-frozen · Docs-only |
| Applicable Base | `ea64488` (`feat(voice): add micro-response registry primitives`) |
| Date | 2026-06-03 (UTC+8) |
| Execution side | Win11 / Codex GPT-5.5 -> HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Implementation scope | None in this WP |
| Frozen impact | None |

## 2. Context

A1-A5B established the current Main Voice path: OPC CosyVoice3 resident localhost service, HIMO `CosyVoiceTtsProvider`, A3 audio artifact transport, internal Main Voice lifecycle vocabulary, and the artifact wrapper. Those WPs remain Main Voice work and do not authorize micro-response playback.

Docs 53-58 define realtime co-presence, micro-response, event-contract, provider-interface, AEC/no-self-trigger, and synthetic-asset planning. Doc 85 then planned synthetic micro-response assets; DEC-081 / Doc 86 accepted a metadata-only registry baseline; 08E landed `Docs/Voice_Assets/micro_response_asset_registry.v0.json`; 08E-B added internal parser / validator / dry-run selector primitives.

The registry now has enough metadata to select or suppress a candidate in dry-run form, but there is no explicit provider boundary for future runtime work. Without a DEC, a future implementation could accidentally merge micro-response selection into Main Voice TTS or expose asset paths as client audio.

## 3. Problem

JOI needs a MicroResponseProvider boundary before moving from registry primitives to any runtime-adjacent work.

The boundary must answer three questions:

1. Is micro-response selection part of Main Voice `StreamingTTSProvider`?
2. May provider output include playable audio, WebSocket messages, or client-visible URLs?
3. Which future WPs must exist before playback, mixer, AEC, or Unity integration?

The answer must preserve DEC-081 and 08E-B invariants: registry candidates are metadata only; `runtime_enabled=false`; `client_visible=false`; audio stays OPC-local; rejected texts such as `嗯嗯。` and `我在听。` must not re-enter selection; `我在。` remains caution-only and not default-selectable.

## 4. Options

### Option A: keep selector only

Keep `microResponseAssetRegistry` primitives as the only internal surface. Future callers use `selectMicroResponseCandidate(...)` directly.

Pros: smallest code surface; no new abstraction.

Cons: later runtime code would need to know registry details, suppression policy, and default-disabled safety rules directly. It gives no clear place to keep metadata-only decisions separate from playback.

Decision status: rejected as too loose for the next step.

### Option B: add internal-only MicroResponseProvider primitive

Create a future internal-only `MicroResponseProvider` primitive that wraps the registry parser / validator / selector and returns only metadata decisions, candidate lists, and suppression explanations.

Pros: gives a stable boundary for 08G while preserving all current contracts; keeps micro-response independent from Main Voice TTS; lets runtime/playback/mixer/AEC remain gated.

Cons: still not playable; requires a later implementation WP.

Decision status: accepted.

### Option C: modify `StreamingTTSProvider` / existing provider interfaces

Extend `StreamingTTSProvider`, `src/providers/interfaces.ts`, or Main Voice provider factory so micro-response selection becomes part of TTS provider behavior.

Pros: shares a provider concept with Main Voice.

Cons: blurs Main Voice and micro-response lanes; likely requires frozen or contract-sensitive interface changes; risks treating micro-response assets as TTS output.

Decision status: rejected for the current phase.

### Option D: wire runtime / WebSocket / client playback directly

Add runtime triggers, WebSocket messages, client playback, Unity playback, mixer, or AEC integration now.

Pros: fastest route to audible behavior.

Cons: violates this WP boundary and skips required decisions. It would require endpoint/schema/runtime/client/mixer/AEC review.

Decision status: rejected and explicitly gated.

## 5. Decision

DEC-082 accepts **Option B: internal-only MicroResponseProvider primitive, metadata-only, no runtime playback**.

The future 08G implementation may introduce an internal primitive that:

- reads or receives the metadata registry;
- validates registry safety invariants;
- lists available metadata candidates;
- selects at most one metadata candidate for a context;
- explains why candidates were suppressed;
- returns `runtime_enabled=false` and `client_visible=false` metadata only;
- performs no audio file read, no playback, no route lookup, no OPC call, no TTS synthesis, and no WebSocket/client side effect.

This DEC does **not** authorize 08G implementation by itself. 08G needs explicit Owner kickoff and its own allowed file scope.

## 6. Future Interface Sketch

The future interface shape is conceptual, not implementation in this WP:

```ts
interface MicroResponseProvider {
  requestMicroResponse(context: MicroResponseSelectionContext): MicroResponseDecision;
  listAvailableMicroResponses(context: MicroResponseSelectionContext): MicroResponseCandidate[];
  explainSuppression(context: MicroResponseSelectionContext): MicroResponseSuppression[];
  validateRegistry(): MicroResponseRegistryValidationResult;
}
```

`MicroResponseDecision` should be metadata-only and may include:

| 字段 / Field | 说明 / Meaning |
| --- | --- |
| `asset_id` | Source asset filename for traceability only. |
| `registry_id` | JOI-owned metadata registry ID. |
| `category` | Registry category such as `acknowledgement`, `presence`, `pause_fill`, or `soft_concern`. |
| `text_label` | Human-readable label; not a TTS generation request. |
| `local_audio_path` | OPC-local evidence path only; not client-visible URL. |
| `audio_sha256` | Evidence hash copied from registry metadata. |
| `duration_ms` | Evidence duration copied from registry metadata. |
| `self_echo_risk` | Registry risk label. |
| `vad_risk` | Registry risk label. |
| `recommended_gain` | Planning metadata only. |
| `ducking_need` | Must remain non-playback planning metadata until mixer DEC. |
| `selected` | Boolean metadata decision. |
| `suppressed` | Boolean or suppression record. |
| `suppression_reason` | Closed reasons from registry selector vocabulary. |
| `runtime_enabled` | Must remain `false` in 08G. |
| `client_visible` | Must remain `false` in 08G. |

The interface must not return audio bytes, base64 audio, stream chunks, playable URLs, WebSocket message payloads, Unity commands, or provider-side TTS output.

## 7. Contract Impact

Immediate contract impact: none.

This DEC does not add an endpoint, change WebSocket schema, change `ServerMessage`, change `ClientMessage`, reinterpret `tts_chunk`, add `micro_response` client messages, expose audio artifact URLs, or modify A3 Main Voice artifact transport.

Any client-visible micro-response event, playable asset URL, WebSocket chunk, HTTP route, or Unity-facing command requires a separate DEC and implementation WP.

## 8. Provider Impact

Immediate provider impact: none.

`MicroResponseProvider` must remain separate from:

- `StreamingTTSProvider`;
- `CosyVoiceTtsProvider`;
- Main Voice internal lifecycle;
- `src/providers/interfaces.ts`;
- provider factory selection for LLM/TTS/ASR.

Future 08G should treat MicroResponseProvider as a registry-decision adapter, not a TTS provider and not a playback provider.

## 9. Client / Debug Impact

Immediate client/debug impact: none.

No Debug Console panel, playback button, preload, audio probe, WebSocket observer, or Unity behavior is authorized by this DEC.

A future metadata-only debug view may be considered only if it does not expose playable audio and keeps `local_audio_path` as non-clickable evidence text.

## 10. Latency Metrics

No new latency metrics are measured in this WP.

Future 08G may report internal metadata-decision timings only:

- `registry_parse_ms`;
- `registry_validate_ms`;
- `candidate_filter_ms`;
- `selection_decision_ms`;
- `suppression_explain_ms`.

Playback-related metrics remain gated:

- `playback_start_latency_ms`;
- `first_micro_response_playable_ms`;
- `route_head_latency_ms`;
- `audio_duration_ms` as runtime playback observation;
- mixer / ducking timing;
- AEC / no-self-trigger observation.

Missing runtime metrics must remain absent, not zero.

## 11. Redlines

DEC-082 locks these redlines:

- MicroResponseProvider is not playback.
- MicroResponseProvider is not Main Voice TTS.
- Registry candidate does not mean runtime enabled.
- `local_audio_path` does not mean client-visible URL.
- `runtime_enabled=false` and `client_visible=false` remain hard invariants for 08G.
- `我在。` must not be default-selected; it may only appear through explicit caution-asset selection.
- `我在听。` and `嗯嗯。` must never appear in active candidate selection.
- No audio bytes, base64 audio, audio stream, WAV read, route probe, OPC call, inference, synthesis, or TTS request.
- No endpoint, WebSocket schema, `ServerMessage`, `ClientMessage`, provider-interface, Unity, runtime playback, mixer, ducking, AEC, or no-self-trigger implementation.
- No real speech, reference audio, `prompt_wav`, voice clone, adaptation, fine-tune, NVIDIA NIM, Docker, model download, or audio generation.

## 12. Follow-up WPs

Recommended next WPs:

1. `WP-VOICE-DUPLEX-08G-MICRO-RESPONSE-PROVIDER-PRIMITIVE-IMPLEMENT` - implement internal metadata-only provider primitive, likely around `src/voice/**` and `tests/voice/**`, with explicit Owner kickoff and no playback.
2. `WP-VOICE-DUPLEX-08H-MICRO-RESPONSE-MIXER-DUCKING-DEC` - decide whether assets may overlap with Main Voice and how gain / ducking works.
3. `WP-VOICE-DUPLEX-08I-AEC-NO-SELF-TRIGGER-DEC` - decide ASR/VAD self-echo prevention before any audible micro-response loop.
4. `WP-VOICE-DUPLEX-08J-MICRO-RESPONSE-RUNTIME-SMOKE-PLAN` - plan runtime smoke only after provider, mixer, and AEC gates are closed.
5. Optional metadata-debug viewer DEC - only if Owner wants registry observability before playback.

## 13. Acceptance Criteria

This DEC is complete when:

- `Docs/88_JOI_Voice_Micro_Response_Provider_Interface_DEC_zh.md` exists;
- `DECISION_LOG.md` appends `DEC-082`;
- `Docs/DOC_MANIFEST.json` parses and lists Doc 88 once;
- `CHANGELOG.md` and `WORKING_ON.md` record the docs-only landing;
- there is no `src/**`, `public/**`, or `tests/**` diff;
- no endpoint/schema/provider/runtime/client/audio behavior changes;
- no audio is generated or committed;
- Walla WEM remains untouched.

## 14. Non-claims

This DEC does not claim JOI has runtime micro-response playback, a mixer, AEC/no-self-trigger, Unity integration, streaming audio chunks, client-visible asset URLs, or a production-ready registry.

It only decides the internal boundary for the next possible metadata-only provider primitive.

## Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本文的双语格式覆盖。它不改变本文的 DEC 编号、decision status、technical conclusion、redlines、baseline、validation result 或 follow-up WP。

This addendum repairs bilingual format coverage only. It does not change this document's DEC number, decision status, technical conclusion, redlines, baseline, validation result, or follow-up WP.

### A. 问题 / Problem

DEC-082 的问题是如何定义 internal micro-response provider interface，同时不触碰 Main Voice TTS provider contract。

DEC-082 asks how to define an internal micro-response provider interface without touching the Main Voice TTS provider contract.

### B. 选项 / Options

本文原有 Options section 仍为权威记录；本附录不新增候选路线。Options 的治理含义是比较保守保留、内部抽象/metadata-only 路线、以及 endpoint / WebSocket / playback 等高风险路线，并明确哪些路线被接受、延后或拒绝。

The original Options section remains the authoritative record; this addendum adds no new candidate route. The governance meaning of the options is to compare conservative retention, internal-abstraction or metadata-only paths, and higher-risk endpoint / WebSocket / playback paths, then state which path is accepted, deferred, or rejected.

### C. 决策 / Decision

决策接受 internal-only provider primitive，保持 dry-run / metadata-first，并拒绝 endpoint、WebSocket、Unity、audio playback 与 `CosyVoiceTtsProvider` 改动。

The decision accepts an internal-only provider primitive, keeps it dry-run / metadata-first, and rejects endpoint, WebSocket, Unity, audio playback, and `CosyVoiceTtsProvider` changes.

### D. 红线 / Redlines

本文的红线继续有效：不得把 dry-run、metadata、debug summary 或 planning text 升级为 audio playback、client-visible event、runtime behavior、endpoint、WebSocket schema、provider interface、Unity integration、OPC execution、audio generation/read、real speech、reference audio、`prompt_wav`、voice clone/adaptation/fine-tune、Git binary 或 Walla WEM touch。

The document's redlines remain in force: dry-run evidence, metadata, debug summaries, or planning text must not be upgraded into audio playback, client-visible events, runtime behavior, endpoints, WebSocket schema, provider-interface changes, Unity integration, OPC execution, audio generation/read, real speech, reference audio, `prompt_wav`, voice clone/adaptation/fine-tune, Git binaries, or Walla WEM touch.

### E. 完成标准 / Acceptance Criteria

本文完成标准保持不变：决策边界已记录，follow-up WP 已明确，scope creep 被禁止，且任何进入实现、runtime、client contract 或 audio path 的工作都必须由后续 Owner kickoff / DEC 单独授权。

The acceptance criteria remain unchanged: the decision boundary is recorded, follow-up WPs are identified, scope creep is forbidden, and any work entering implementation, runtime, client contract, or audio paths must be separately authorized by a later Owner kickoff / DEC.

### F. 后续 / Follow-up

后续实现应只读 registry metadata，并继续保持 client invisible。

The follow-up implementation should read registry metadata only and remain client-invisible.
