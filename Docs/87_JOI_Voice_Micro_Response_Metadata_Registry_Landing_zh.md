# Doc 87 — JOI Voice Micro-response Metadata Registry Landing / JOI Voice Micro-response Metadata Registry 落地

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc file | `Docs/87_JOI_Voice_Micro_Response_Metadata_Registry_Landing_zh.md` |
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

本文件的目的，是记录 `micro-response metadata registry landing` 的稳定治理含义，并在不改变历史技术结论的前提下，使当前读者能先看到成对的中文正文与英文对应段落。

The purpose of this file is to record the stable governance meaning of the micro-response metadata registry landing, while letting current readers first see paired Chinese body text and English counterpart paragraphs without changing the historical technical conclusion.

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

# 主阅读说明 / 87_JOI_Voice_Micro_Response_Metadata_Registry_Landing_zh

> 本文是 `WP-VOICE-DUPLEX-08E-MICRO-RESPONSE-ASSET-REGISTRY-METADATA-IMPLEMENT` 的 metadata registry landing 说明。它只把 08D / DEC-081 授权的 micro-response asset metadata 落到 Git；不读取音频、不提交音频、不接 runtime、不实现 provider、不改 schema、不接 Unity。

## 主阅读路径双语修复 / Main Reading Path Bilingual Repair (2026-06-04)

### 目的 / Purpose

本文记录 micro-response metadata registry landing。它把 OPC-local audio assets 的 metadata、hash、duration、risk labels、source MTR links 与 future gates 写入 Git，但不提交 audio 本体。

This document records the micro-response metadata registry landing. It commits metadata, hashes, durations, risk labels, source MTR links, and future gates for OPC-local audio assets to Git, but not the audio itself.

### 范围 / Scope

范围包括 landing scope、registry-is-not-runtime boundary、candidate interpretation、audio storage policy、future gates、validation requirements 与 non-claims。

The scope includes landing scope, registry-is-not-runtime boundary, candidate interpretation, audio storage policy, future gates, validation requirements, and non-claims.

### 建议 / Recommendation

registry 应保持 metadata-only、runtime-disabled、client-invisible。future provider primitives 只能读取 metadata decisions，不能读取、播放、生成或传输 audio。

The registry should remain metadata-only, runtime-disabled, and client-invisible. Future provider primitives may read only metadata decisions and must not read, play, generate, or transport audio.

### 红线 / Redlines

本文不授权 `src/**`、`public/**`、`tests/**`、endpoint、WebSocket schema、provider interface、Unity、runtime loader、playback、mixer、ducking、AEC/no-self-trigger、OPC execution、inference、model download、real speech、reference audio 或 Git audio binary。

This document authorizes no `src/**`, `public/**`, `tests/**`, endpoint, WebSocket schema, provider interface, Unity, runtime loader, playback, mixer, ducking, AEC/no-self-trigger, OPC execution, inference, model download, real speech, reference audio, or Git audio binary.

### 验收 / Validation

验收标准是 metadata registry 可追踪 candidate status、duration、hash、source evidence、risk labels、suppression context 与 future gates，并且 repo 中没有 audio binary/raw metrics/raw logs。

The acceptance criteria are that the metadata registry can trace candidate status, duration, hash, source evidence, risk labels, suppression context, and future gates, and the repo contains no audio binary, raw metrics, or raw logs.

### 后续 WP / Next WP

后续可以进入 registry primitives 与 provider primitive，但仍必须保持 metadata-only，runtime playback 继续 gated。

Follow-up work may enter registry primitives and provider primitive, but must remain metadata-only; runtime playback remains gated.

## 文档状态 / 1. Document Status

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

## 落地范围 / 2. Landing Scope

08E lands a metadata-only registry at:

- `Docs/Voice_Assets/README.md`
- `Docs/Voice_Assets/micro_response_asset_registry.v0.json`

The registry records text labels, hashes, OPC-local evidence paths, audio SHA-256 values, duration/sample-rate/channel metadata, source MTR references, Owner listening status, risk labels, suppression context, and future gate notes.

It does not contain audio content, base64, binary payloads, raw OPC metrics JSON, or raw logs.

## registry 不是 runtime / 3. Registry Is Not Runtime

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

## 候选解释 / 4. Candidate Interpretation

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

## audio 存储政策 / 5. Audio Storage Policy

All audio stays on OPC-local paths recorded in the MTRs:

- `/data/joi-voice-lab/assets/micro-response/08c-smoke/`
- `/data/joi-voice-lab/assets/micro-response/08c-r2-smoke/`

Git stores metadata only. Git must not store WAV / MP3 / OPUS / FLAC / PCM / M4A / ZIP files for this registry.

## 主阅读说明 / 6. Future Gates

Future work requires separate Owner kickoff:

1. `WP-VOICE-DUPLEX-08F-MICRO-RESPONSE-PROVIDER-INTERFACE-DEC`
2. `WP-VOICE-DUPLEX-08G-MICRO-RESPONSE-MIXER-DUCKING-DEC`
3. `WP-VOICE-DUPLEX-08H-AEC-NO-SELF-TRIGGER-DEC`
4. `WP-VOICE-DUPLEX-08I-MICRO-RESPONSE-RUNTIME-SMOKE-PLAN`
5. asset sync / packaging / Unity playback WP, if Owner later authorizes it

Until those gates close, the registry remains governance metadata only.

## 验证要求 / 7. Validation Requirements

08E validation must include:

- `Docs/DOC_MANIFEST.json` parse pass
- registry JSON parse pass
- `git diff --check` pass
- `npm run after:verify` pass
- staged audio/binary guard pass before commit
- forbidden path guard pass
- Walla WEM untouched
- no `src/**`, `public/**`, or `tests/**` diff

## 非主张 / 8. Non-claims

08E does not claim runtime availability, playback readiness, product readiness, Unity readiness, roadshow readiness, or safety readiness. It only makes the current candidate metadata easier to inspect and govern.

##

Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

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

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `micro-response metadata registry landing` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `micro-response metadata registry landing`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：metadata registry landing 只把 OPC-local audio 的 metadata、hash、duration、risk labels 与 gates 写入 Git，不提交 audio binary 或 raw metrics。

The stable meaning of this document is that metadata registry landing commits only metadata, hashes, durations, risk labels, and gates for OPC-local audio, not audio binaries or raw metrics.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续 provider primitive 只能消费 metadata registry，不能读取实际音频。

The follow-up provider primitive may consume only the metadata registry and must not read actual audio.
