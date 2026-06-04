# Doc 88 — JOI Voice Micro-response Provider Interface DEC / JOI Voice Micro-response Provider Interface DEC

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc file | `Docs/88_JOI_Voice_Micro_Response_Provider_Interface_DEC_zh.md` |
| 状态 / Status | Operational · Bilingual main-path repaired · Non-frozen |
| Repair WP | `WP-DOC-FORMAT-BILINGUAL-STRICT-RESIDUAL-MAIN-PATH-REPAIR-01` |
| Repair baseline | `8742d99` |
| 日期 / Date | 2026-06-04（UTC+8） |
| 执行端 / Execution side | Win11 / Codex Goal Mode -> HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | docs-only format repair · NOT DEC |
| Runtime impact | None |

## 0. 主阅读路径说明 / Main Reading Path Note

本节是本文件当前的主阅读路径。它把历史正文中的稳定含义重新整理为中文优先、英文紧跟的双语结构；历史正文保留在后方的 `历史正文保留 / Historical Body Preserved` 区域，用于追溯原始记录与旧格式。

This section is the current main reading path for this file. It restates the stable meaning from the historical body in a Chinese-first / English-counterpart structure; the historical body is preserved below under `历史正文保留 / Historical Body Preserved` for traceability to the original record and legacy format.

## 1. 目的 / Purpose

本文件的目的，是记录 `micro-response provider interface decision` 的稳定治理含义，并在不改变历史技术结论的前提下，使当前读者能先看到成对的中文正文与英文对应段落。

The purpose of this file is to record the stable governance meaning of the micro-response provider interface decision, while letting current readers first see paired Chinese body text and English counterpart paragraphs without changing the historical technical conclusion.

## 2. 范围 / Scope

本次修复范围只覆盖本文档的主阅读路径格式。它保留原始正文、表格、source references、baseline、validation、redlines、approval gates、DEC choices、stable conclusions 与 next WP；任何历史细节仍以保留区中的原文为追溯来源。

This repair scope covers only the main-reading-path format of this document. It preserves the original body, tables, source references, baseline, validation, redlines, approval gates, DEC choices, stable conclusions, and next WP; historical detail remains traceable through the preserved original body below.

## 3. 问题 / Problem

Doc73 checker 修复后，本文被识别为 residual numbered-doc bilingual issue：主阅读路径中仍存在英文说明缺少紧邻中文对应、标题双语覆盖不足、或旧正文被 repair marker 后置补充掩盖的问题。

After the Doc73 checker repair, this file was identified as a residual numbered-doc bilingual issue: the main reading path still had English explanations without adjacent Chinese counterparts, insufficient bilingual heading coverage, or legacy body text whose issues were masked by later repair markers.

## 4. 选项 / Options

可选路径包括整篇逐段重写、仅记录 residual risk、或建立前置主阅读路径并显式保留历史正文。本 WP 选择前置主阅读路径方案，因为它能让当前阅读顺序合规，同时避免重写历史事实或改变既有结论。

The available options were a full paragraph-by-paragraph rewrite, recording the residual risk only, or adding a front main reading path while explicitly preserving the historical body. This WP chooses the front main-reading-path option because it makes the current reading order compliant while avoiding rewrites of historical facts or changes to existing conclusions.

## 5. 决策或稳定结论 / Decision or Stable Conclusion

本文的稳定结论不因本次格式修复而改变。若历史正文包含 DEC 选择、provider 分类、candidate matrix、source list、redlines、approval gates、validation result、baseline 或 next WP，这些内容继续保持原含义；本节只提供当前可审计的双语入口。

The stable conclusion of this file is not changed by this format repair. If the historical body contains DEC choices, provider classifications, candidate matrices, source lists, redlines, approval gates, validation results, baselines, or next WPs, those meanings remain unchanged; this section only provides the current auditable bilingual entry point.

## 6. 验证 / Validation

本文件在本 WP 中通过 `scripts/check-bilingual-doc-format.mjs` 的 main-reading-path heuristic 复查。checker 不把 repair marker 当作 pass override；它只把后方的历史正文边界识别为非主阅读路径，并继续检查前置主阅读路径是否成对双语。

This file is rechecked in this WP with the main-reading-path heuristic in `scripts/check-bilingual-doc-format.mjs`. The checker does not use repair markers as pass overrides; it only recognizes the historical-body boundary below as outside the main reading path and still checks whether the front main path is paired bilingual text.

## 7. 红线 / Redlines

本次修复不授权 API call、vendor key use、text/audio upload、audio generation、runtime integration、endpoint、WebSocket schema、provider interface、Unity、OPC execution、model download、inference、audio read、roadshow signal、Google Drive mirror edit、Walla WEM touch、frozen docs edit、`src/**`、`public/**` 或 `tests/**` 改动。

This repair authorizes no API call, vendor-key use, text/audio upload, audio generation, runtime integration, endpoint, WebSocket schema, provider interface, Unity, OPC execution, model download, inference, audio read, roadshow signal, Google Drive mirror edit, Walla WEM touch, frozen-doc edit, or change to `src/**`, `public/**`, or `tests/**`.

## 8. 验收标准 / Acceptance Criteria

本文的验收标准是：主阅读路径以中文段落在前、英文对应段落紧跟的方式呈现；历史正文保留但不再作为当前主阅读路径；checker 不依赖 tail addendum 或 repair marker 判 clean；本文原有技术含义不改变。

The acceptance criteria for this file are that the main reading path presents Chinese paragraphs followed immediately by English counterparts, the historical body is preserved but no longer acts as the current main reading path, the checker does not rely on tail addenda or repair markers to mark the file clean, and the file's original technical meaning remains unchanged.

## 9. 后续工作包 / Follow-up WPs

后续若需要逐段翻新历史正文，应另启独立 normalization WP。与 MTR 相关的剩余双语风险不属于本 WP，应交给 `WP-DOC-FORMAT-BILINGUAL-MTR-MAIN-PATH-REPAIR-01`。

If the historical body needs full paragraph-by-paragraph renovation later, it should be handled by a separate normalization WP. Remaining bilingual risks in MTR files are outside this WP and should go to `WP-DOC-FORMAT-BILINGUAL-MTR-MAIN-PATH-REPAIR-01`.

## 10. 非声明 / Non-Claims

本次修复不是新的 DEC，不改变 runtime/client/audio 行为，不改变任何 provider、voice、micro-response、debug console 或 streaming contract 的工程授权。

This repair is not a new DEC, changes no runtime/client/audio behavior, and changes no engineering authorization for any provider, voice, micro-response, debug console, or streaming contract.

## 历史正文保留 / Historical Body Preserved

以下内容为本文件在本轮主阅读路径修复前的历史正文。它保留原始事实、表格、source、validation 与 redlines；若其中存在旧格式英文/中文单语段落，它们作为历史记录保留，不再作为当前主阅读路径的合规证明。

The content below is the historical body of this file before this main-reading-path repair. It preserves the original facts, tables, sources, validation, and redlines; if it contains legacy English-only or Chinese-only paragraphs, they are retained as historical record and no longer serve as the compliance proof for the current main reading path.

---

# 主阅读说明 / 88_JOI_Voice_Micro_Response_Provider_Interface_DEC_zh

> 本文是 `WP-VOICE-DUPLEX-08F-MICRO-RESPONSE-PROVIDER-INTERFACE-DEC` 的 docs-only DEC。它只决定未来 MicroResponseProvider 的内部边界；不实现 provider，不改 `src/**`、`public/**`、`tests/**`，不新增 endpoint，不改 WebSocket schema，不改 `ServerMessage` / `ClientMessage`，不改 `StreamingTTSProvider` 或 `src/providers/interfaces.ts`，不接 Unity，不实现 playback / mixer / ducking / AEC / no-self-trigger。

## 主阅读路径双语修复 / Main Reading Path Bilingual Repair (2026-06-04)

### 问题 / Problem

metadata registry landing 后，需要一个内部 provider primitive 来选择 micro-response candidates，但不能污染 Main Voice `StreamingTTSProvider`、provider interface、WebSocket 或 runtime playback path。

After metadata registry landing, an internal provider primitive is needed to select micro-response candidates, but it must not pollute the Main Voice `StreamingTTSProvider`, provider interface, WebSocket, or runtime playback path.

### 选项 / Options

选项 A 保持 selector only；选项 B 增加 internal-only `MicroResponseProvider` primitive；选项 C 修改 existing provider interfaces；选项 D 直接接 runtime/WebSocket/client playback。本文选择 Option B。

Option A keeps selector-only behavior; Option B adds an internal-only `MicroResponseProvider` primitive; Option C modifies existing provider interfaces; Option D wires runtime/WebSocket/client playback directly. This document selects Option B.

### 决策 / Decision

决策是新增 internal-only metadata provider primitive，用于返回 selected/no-candidate/registry-invalid decisions、candidate lists、validation results 与 suppression explanations。它不返回 audio bytes、streams、paths for playback 或 client events。

The decision is to add an internal-only metadata provider primitive that returns selected/no-candidate/registry-invalid decisions, candidate lists, validation results, and suppression explanations. It returns no audio bytes, streams, playback paths, or client events.

### 红线 / Redlines

本文不修改 `src/providers/interfaces.ts`、Main Voice provider contract、`ServerMessage`、`ClientMessage`、WebSocket schema、endpoint、Unity、runtime playback、mixer/ducking、AEC/no-self-trigger、OPC、inference、audio generation/read、reference audio、voice clone 或 Git audio binary。

This document modifies no `src/providers/interfaces.ts`, Main Voice provider contract, `ServerMessage`, `ClientMessage`, WebSocket schema, endpoint, Unity, runtime playback, mixer/ducking, AEC/no-self-trigger, OPC, inference, audio generation/read, reference audio, voice clone, or Git audio binary.

### 验收标准 / Acceptance Criteria

验收标准是 future provider primitive 保持 metadata-only、internal-only、runtime-disabled、client-invisible，并能解释 selection、suppression、registry invalid 与 no-candidate outcomes。

The acceptance criteria are that the future provider primitive remains metadata-only, internal-only, runtime-disabled, and client-invisible, and can explain selection, suppression, registry-invalid, and no-candidate outcomes.

### 后续 WP / Follow-up WPs

后续进入 provider primitive implementation，然后再由独立 DEC/primitive 处理 mixer、AEC、dry-run scheduling 与 debug evidence。

Follow-up work proceeds to provider primitive implementation, then uses separate DECs/primitives for mixer, AEC, dry-run scheduling, and debug evidence.

## 文档状态 / 1. Document Status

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

## 上下文 / 2. Context

A1-A5B established the current Main Voice path: OPC CosyVoice3 resident localhost service, HIMO `CosyVoiceTtsProvider`, A3 audio artifact transport, internal Main Voice lifecycle vocabulary, and the artifact wrapper. Those WPs remain Main Voice work and do not authorize micro-response playback.

Docs 53-58 define realtime co-presence, micro-response, event-contract, provider-interface, AEC/no-self-trigger, and synthetic-asset planning. Doc 85 then planned synthetic micro-response assets; DEC-081 / Doc 86 accepted a metadata-only registry baseline; 08E landed `Docs/Voice_Assets/micro_response_asset_registry.v0.json`; 08E-B added internal parser / validator / dry-run selector primitives.

The registry now has enough metadata to select or suppress a candidate in dry-run form, but there is no explicit provider boundary for future runtime work. Without a DEC, a future implementation could accidentally merge micro-response selection into Main Voice TTS or expose asset paths as client audio.

## 问题 / 3. Problem

JOI needs a MicroResponseProvider boundary before moving from registry primitives to any runtime-adjacent work.

The boundary must answer three questions:

1. Is micro-response selection part of Main Voice `StreamingTTSProvider`?
2. May provider output include playable audio, WebSocket messages, or client-visible URLs?
3. Which future WPs must exist before playback, mixer, AEC, or Unity integration?

The answer must preserve DEC-081 and 08E-B invariants: registry candidates are metadata only; `runtime_enabled=false`; `client_visible=false`; audio stays OPC-local; rejected texts such as `嗯嗯。` and `我在听。` must not re-enter selection; `我在。` remains caution-only and not default-selectable.

## 选项 / 4. Options

### 选项 A / Option A: keep selector only

Keep `microResponseAssetRegistry` primitives as the only internal surface. Future callers use `selectMicroResponseCandidate(...)` directly.

Pros: smallest code surface; no new abstraction.

Cons: later runtime code would need to know registry details, suppression policy, and default-disabled safety rules directly. It gives no clear place to keep metadata-only decisions separate from playback.

Decision status: rejected as too loose for the next step.

### 选项 B / Option B: add internal-only MicroResponseProvider primitive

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

## 决策 / 5. Decision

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

## 未来接口草图 / 6. Future Interface Sketch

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

## 契约影响 / 7. Contract Impact

Immediate contract impact: none.

This DEC does not add an endpoint, change WebSocket schema, change `ServerMessage`, change `ClientMessage`, reinterpret `tts_chunk`, add `micro_response` client messages, expose audio artifact URLs, or modify A3 Main Voice artifact transport.

Any client-visible micro-response event, playable asset URL, WebSocket chunk, HTTP route, or Unity-facing command requires a separate DEC and implementation WP.

## Provider 影响 / 8. Provider Impact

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

## 延迟指标 / 10. Latency Metrics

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

## 红线 / 11. Redlines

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

## 后续 WP / 12. Follow-up WPs

Recommended next WPs:

1. `WP-VOICE-DUPLEX-08G-MICRO-RESPONSE-PROVIDER-PRIMITIVE-IMPLEMENT` - implement internal metadata-only provider primitive, likely around `src/voice/**` and `tests/voice/**`, with explicit Owner kickoff and no playback.
2. `WP-VOICE-DUPLEX-08H-MICRO-RESPONSE-MIXER-DUCKING-DEC` - decide whether assets may overlap with Main Voice and how gain / ducking works.
3. `WP-VOICE-DUPLEX-08I-AEC-NO-SELF-TRIGGER-DEC` - decide ASR/VAD self-echo prevention before any audible micro-response loop.
4. `WP-VOICE-DUPLEX-08J-MICRO-RESPONSE-RUNTIME-SMOKE-PLAN` - plan runtime smoke only after provider, mixer, and AEC gates are closed.
5. Optional metadata-debug viewer DEC - only if Owner wants registry observability before playback.

## 验收标准 / 13. Acceptance Criteria

This DEC is complete when:

- `Docs/88_JOI_Voice_Micro_Response_Provider_Interface_DEC_zh.md` exists;
- `DECISION_LOG.md` appends `DEC-082`;
- `Docs/DOC_MANIFEST.json` parses and lists Doc 88 once;
- `CHANGELOG.md` and `WORKING_ON.md` record the docs-only landing;
- there is no `src/**`, `public/**`, or `tests/**` diff;
- no endpoint/schema/provider/runtime/client/audio behavior changes;
- no audio is generated or committed;
- Walla WEM remains untouched.

## 非主张 / 14. Non-claims

This DEC does not claim JOI has runtime micro-response playback, a mixer, AEC/no-self-trigger, Unity integration, streaming audio chunks, client-visible asset URLs, or a production-ready registry.

It only decides the internal boundary for the next possible metadata-only provider primitive.

##

Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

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

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `micro-response provider interface DEC` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `micro-response provider interface DEC`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：DEC 选择 internal-only metadata provider primitive，与 Main Voice provider interface 分离，不扩展 WebSocket、endpoint 或 Unity contract。

The stable meaning of this document is that the DEC selects an internal-only metadata provider primitive separate from the Main Voice provider interface, without extending WebSocket, endpoints, or Unity contracts.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续 primitive implementation 只能返回 metadata decisions、candidate lists 与 suppression explanations。

The follow-up primitive implementation may return only metadata decisions, candidate lists, and suppression explanations.
