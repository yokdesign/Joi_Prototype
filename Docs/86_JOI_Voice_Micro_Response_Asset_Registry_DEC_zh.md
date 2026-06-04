# Doc 86 — JOI Voice Micro-response Asset Registry DEC / JOI Voice Micro-response Asset Registry DEC

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc file | `Docs/86_JOI_Voice_Micro_Response_Asset_Registry_DEC_zh.md` |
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

本文件的目的，是记录 `micro-response asset registry decision` 的稳定治理含义，并在不改变历史技术结论的前提下，使当前读者能先看到成对的中文正文与英文对应段落。

The purpose of this file is to record the stable governance meaning of the micro-response asset registry decision, while letting current readers first see paired Chinese body text and English counterpart paragraphs without changing the historical technical conclusion.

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

# 主阅读说明 / 86_JOI_Voice_Micro_Response_Asset_Registry_DEC_zh

> 本文是 `WP-VOICE-DUPLEX-08D-MICRO-RESPONSE-ASSET-REGISTRY-DEC` 的 DEC 文档。它只决定 micro-response asset registry 的治理方向与 metadata-only baseline；不实现 runtime registry，不修改 `src/**`、`public/**`、`tests/**`，不新增 endpoint，不改 WebSocket schema，不改 `ServerMessage` / `ClientMessage`，不改 provider interface，不接 Unity，不实现 mixer / ducking / AEC / no-self-trigger。

## 主阅读路径双语修复 / Main Reading Path Bilingual Repair (2026-06-04)

### 问题 / Problem

08C/R2 产生了多个 synthetic micro-response candidates，但没有 metadata-only registry decision 就不能安全地让 future provider primitive 选择候选。

08C/R2 produced several synthetic micro-response candidates, but without a metadata-only registry decision, a future provider primitive cannot safely select candidates.

### 选项 / Options

选项 A 保持 MTRS-only 且无 registry；选项 B 立即实现 runtime registry；选项 C 决定 metadata-only registry baseline 并推迟 implementation。本文选择 Option C。

Option A keeps MTRS-only records with no registry; Option B implements a runtime registry immediately; Option C decides a metadata-only registry baseline and defers implementation. This document selects Option C.

### 决策 / Decision

决策是建立 metadata-only candidate baseline，默认 `runtime_enabled_default=false`、`client_visible_default=false`，并把 rejected/problematic assets 排除在默认候选之外。

The decision is to establish a metadata-only candidate baseline with `runtime_enabled_default=false` and `client_visible_default=false`, keeping rejected/problematic assets out of default candidates.

### 红线 / Redlines

本文不授权 runtime playback、provider primitive implementation、WebSocket/client transport、endpoint、Unity、mixer/ducking、AEC/no-self-trigger、OPC execution、inference、audio generation/read、real speech、reference audio 或 Git audio binary。

This document authorizes no runtime playback, provider primitive implementation, WebSocket/client transport, endpoint, Unity, mixer/ducking, AEC/no-self-trigger, OPC execution, inference, audio generation/read, real speech, reference audio, or Git audio binary.

### 验收标准 / Acceptance Criteria

验收标准是 registry baseline 明确 active/deferred/rejected assets、required metadata contract、governance rules、latency/readiness metrics、contract impact、runtime impact 与 follow-up WPs；同时不改变 runtime。

The acceptance criteria are that the registry baseline clearly identifies active/deferred/rejected assets, required metadata contract, governance rules, latency/readiness metrics, contract impact, runtime impact, and follow-up WPs, while changing no runtime behavior.

### 后续 WP / Follow-up WPs

后续进入 metadata registry landing、registry primitives、provider primitive、mixer/ducking policy、AEC/no-self-trigger policy 与 dry-run scheduler。

Follow-up work proceeds to metadata registry landing, registry primitives, provider primitive, mixer/ducking policy, AEC/no-self-trigger policy, and dry-run scheduler.

## 文档状态 / 1. Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/86_JOI_Voice_Micro_Response_Asset_Registry_DEC_zh.md` |
| DEC | `DEC-081` |
| WP | `WP-VOICE-DUPLEX-08D-MICRO-RESPONSE-ASSET-REGISTRY-DEC` |
| Status | Operational · DEC · Non-frozen · Docs-only landing |
| Applicable Base | `5373f49` (`docs(voice): archive micro-response owner feedback`) |
| Date | 2026-06-03 (UTC+8) |
| Execution side | Win11 / Codex GPT-5.5 → HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Implementation scope | None in this WP |
| Frozen impact | None |

## 上下文 / 2. Context

Docs 53-58 establish the realtime co-presence / micro-response / provider-interface / synthetic-asset planning bundle. They separate Main Voice from micro-response, identify the need for a future micro-response lane, and defer mixer / ducking / AEC / no-self-trigger to later decisions.

Doc 85 defines the synthetic micro-response asset generation plan. It chooses asset-first preparation because it can reduce perceived waiting without changing the Main Voice client contract, but it requires later registry, provider, mixer, and AEC decisions before runtime playback.

08C generated an OPC-local synthetic-only first batch using the existing A1 CosyVoice3 localhost service. Audio, raw metrics, and logs stayed on OPC; Git only recorded markdown evidence. Owner then rejected the initial `08c_ack_zh_soft_001.wav` / `嗯。` as generation failed and rejected the initial `08c_presence_zh_soft_001.wav` / `我在。` as tone mismatch. 08C still retained `先别急。`, `等一下。`, and one `好。` asset as current candidates, while `明白。` remained Owner-review / deferred.

08C-R2 rerolled only acknowledgement and presence assets. Owner later reported that `08c_r2_ack_zh_soft_002.wav` / `嗯嗯。` and `08c_r2_presence_zh_soft_002.wav` / `我在听。` have problems, while the other R2 files are acceptable as candidates for later registry discussion.

A1-A5B have advanced Main Voice through OPC CosyVoice3 service, HIMO `CosyVoiceTtsProvider`, A3 artifact route, internal lifecycle, internal pipeline plan, and artifact lifecycle wrapper. DEC-080 keeps outward audio transport on artifact route while reserving internal streaming lifecycle vocabulary. None of those Main Voice decisions authorize micro-response runtime playback.

## 问题 / 3. Problem

JOI now has concrete OPC-local synthetic micro-response candidates and Owner listening feedback, but it does not yet have a governed registry boundary.

Without a registry decision, the project risks one of two mistakes:

- treating MTRS evidence as runtime approval and accidentally wiring audio into product paths;
- keeping all accepted candidates only in scattered records, making later implementation unable to tell which assets are accepted, rejected, deferred, duplicated, or risky.

The registry question is not "can JOI play micro-responses now?" It is narrower: what metadata may be carried forward, what assets are excluded, what fields must exist, and which future WPs are required before any playback or transport change.

## 选项 / 4. Options

### 选项 A / Option A: keep MTRS-only, no registry decision

Keep all asset information only in 08C / 08C-R2 / Owner-feedback records.

Pros: no new governance surface; minimal churn.

Cons: later workers must reconstruct candidates from multiple records; rejected assets can be accidentally reconsidered; duplicate text labels such as `好。` have no explicit dedupe rule.

Decision status: rejected. MTRS-only is too loose now that Owner has accepted a candidate subset.

### 选项 B / Option B: implement runtime registry now

Add a concrete runtime registry under `src/**`, point it at audio assets, and make future selection/playback code consume it.

Pros: implementation-ready catalog.

Cons: violates this WP boundary; requires `src/**`; risks implying runtime playback approval; still lacks mixer / ducking / AEC / no-self-trigger decisions.

Decision status: rejected for 08D.

### 选项 C / Option C: decide metadata-only registry baseline, defer implementation

Create a DEC that accepts a metadata-only candidate baseline, excludes rejected assets, defines required registry fields, and names the follow-up WPs. Audio remains OPC-local. Git may carry only text metadata in a later explicitly authorized metadata implementation WP.

Pros: preserves evidence without crossing runtime boundaries; gives future implementation a stable candidate set and field vocabulary; separates candidate status from runtime approval; keeps audio binary and raw metrics out of Git.

Cons: does not make micro-responses playable; requires a later metadata implementation WP before repo-level registry files exist.

Decision status: accepted.

## 决策 / 5. Decision

DEC-081 accepts **Option C: metadata-only registry baseline, defer implementation**.

This DEC authorizes only the decision record below. It does not create a runtime registry file, does not commit audio, and does not permit playback.

Accepted direction:

1. Treat 08C / 08C-R2 / Owner-feedback records as evidence, not runtime approval.
2. Carry forward a small metadata-only candidate baseline for future registry implementation.
3. Exclude Owner-rejected or objectively rejected assets from the baseline.
4. Preserve deferred assets as `deferred_owner_review`, not accepted registry entries.
5. Require a future explicit `08E`-class implementation WP before any metadata registry file is committed.
6. Require later provider / mixer / AEC / client-contract decisions before any runtime playback.

Status vocabulary:

- `registry_candidate` means eligible for future metadata registry implementation.
- `registry_candidate` does not mean runtime approved.
- every asset in this DEC has `runtime_status=not_authorized`.
- every source audio file has `audio_storage_policy=opc_local_only_no_git_binary`.

## metadata-only 候选 baseline / 6. Metadata-only Candidate Baseline

The following assets may be carried forward into a future metadata registry implementation WP. The `registry_id` values are proposed stable JOI-owned IDs for metadata only; they do not imply file placement, runtime lookup, or playback.

| proposed_registry_id | source_asset_id | category | text_label | duration_ms | sha256 | owner_status | registry_status | runtime_status | caution |
| --- | --- | --- | --- | ---: | --- | --- | --- | --- | --- |
| `micro_concern_zh_soft_001` | `08c_concern_zh_soft_001.wav` | `soft_concern` | `先别急。` | 1640 | `2886e0cae3a78f2e96fa37e4a7c29ae621aaf23c6b7b158348471e825edfe045` | `OWNER_RETAINED_CANDIDATE` | `registry_candidate` | `not_authorized` | Longer than ideal first-response asset; suppress in high-distress / crisis contexts. |
| `micro_pause_zh_soft_001` | `08c_pause_zh_soft_001.wav` | `pause_fill` | `等一下。` | 1200 | `c551ceefddc71d11d27c2165b3e157696f824a4546f1cd95490eba2f02f095a7` | `OWNER_RETAINED_CANDIDATE` | `registry_candidate` | `not_authorized` | Pause-fill only; must not mask user speech or imply completed reasoning. |
| `micro_neutral_zh_safe_001` | `08c_neutral_zh_safe_001.wav` | `boundary_safe_neutral` | `好。` | 1080 | `a67d89a3f3e170ae82ca9dad04aa79720ec246112654a290ecd77bc1c71a4126` | `OWNER_RETAINED_CANDIDATE` | `registry_candidate` | `not_authorized` | Duplicate text with R2 `好。`; future 08E must keep both distinguishable or choose one. |
| `micro_ack_zh_soft_001` | `08c_r2_ack_zh_soft_001.wav` | `acknowledgement` | `嗯。` | 600 | `90255b4dd7b4227b6069caaf78fe627fd4b6aa3b691f7ec098b4499b59d71bb5` | `OWNER_ACCEPTED_CANDIDATE` | `registry_candidate` | `not_authorized` | Preferred replacement for rejected initial `嗯。`; still needs registry metadata QA. |
| `micro_ack_zh_safe_001` | `08c_r2_ack_zh_soft_003.wav` | `acknowledgement` | `好。` | 1360 | `7d84a391424a14765489c30db27a448cab1906b6063482e2eae599fb514009e0` | `OWNER_ACCEPTED_CANDIDATE` | `registry_candidate` | `not_authorized` | Duplicate text with 08C neutral `好。`; future 08E must dedupe by category/use-case. |
| `micro_ack_presence_zh_soft_001` | `08c_r2_ack_zh_soft_004.wav` | `acknowledgement_presence_bridge` | `在听。` | 1400 | `798e0b871b123932cb7c2af420ef31843badcefec0686964dc360ec090cfd8ec` | `OWNER_ACCEPTED_CANDIDATE` | `registry_candidate` | `not_authorized` | Use only as listening presence, not semantic agreement. |
| `micro_presence_zh_soft_001` | `08c_r2_presence_zh_soft_001.wav` | `presence` | `我在。` | 2280 | `22a7ec0c7eb0c827d709dca805451914c6540cd98b0fc6b481f451c190c4018f` | `OWNER_ACCEPTED_CANDIDATE_LATEST_OVERRIDE` | `registry_candidate_with_caution` | `not_authorized` | Long and had earlier tone concern; latest feedback accepts it, but future 08E should mark it review-sensitive. |
| `micro_presence_zh_soft_002` | `08c_r2_presence_zh_soft_003.wav` | `presence` | `我听着。` | 900 | `2781aafe3cc44c561b10a44ed01a73c62208eed18eb9956de9017ba19579357a` | `OWNER_ACCEPTED_CANDIDATE` | `registry_candidate` | `not_authorized` | Strongest current presence/listening fit by duration and clarity. |
| `micro_presence_prompt_zh_soft_001` | `08c_r2_presence_zh_soft_004.wav` | `presence_prompt` | `你说。` | 1600 | `0568a11815eed0a507dc365465c92185575c1e7285f9ee6195646d2175bf8e53` | `OWNER_ACCEPTED_CANDIDATE` | `registry_candidate` | `not_authorized` | Slightly directive; suppress in fragile/high-pressure contexts. |

Source path policy:

- 08C source assets remain under OPC-local `/data/joi-voice-lab/assets/micro-response/08c-smoke/`.
- 08C-R2 source assets remain under OPC-local `/data/joi-voice-lab/assets/micro-response/08c-r2-smoke/`.
- No source WAV / MP3 / OPUS / FLAC / PCM / M4A / ZIP file may be committed to Git.
- This DEC records hashes and metadata only.

## deferred/rejected assets / 7. Deferred and Rejected Assets

Deferred, not accepted into the baseline:

| source_asset_id | text_label | reason | future path |
| --- | --- | --- | --- |
| `08c_neutral_zh_safe_002.wav` | `明白。` | Owner listening review remained unresolved in the 08C context. | Keep `deferred_owner_review`; may enter later only after explicit Owner acceptance. |
| nonverbal laugh / breath assets | nonverbal | Not generated in 08C and not evaluated. | Requires separate synthetic-only generation/eval WP. |

Rejected / do-not-carry-forward:

| source_asset_id | text_label | rejection reason |
| --- | --- | --- |
| `08c_ack_zh_soft_001.wav` | `嗯。` | Owner updated to `REJECTED / generation failed`. |
| `08c_presence_zh_soft_001.wav` | `我在。` | Owner updated to `REJECTED / tone mismatch`. |
| `08c_ack_zh_soft_002.wav` | `嗯嗯。` | Objective duration rejection in 08C. |
| `08c_listen_zh_soft_001.wav` | `我听着。` | Objective duration rejection in 08C; superseded by shorter R2 candidate. |
| `08c_listen_zh_soft_002.wav` | `你慢慢说。` | Objective duration rejection in 08C. |
| `08c_concern_zh_soft_002.wav` | `嗯……我知道。` | Objective duration rejection in 08C. |
| `08c_pause_zh_soft_002.wav` | `我想一下。` | Objective duration rejection in 08C. |
| `08c_r2_ack_zh_soft_002.wav` | `嗯嗯。` | Owner listening problem. |
| `08c_r2_presence_zh_soft_002.wav` | `我在听。` | Owner reports utterance incomplete / hard to hear; also too long objectively. |

## 必需元数据 / 8. Required Metadata Contract for Future 08E

A future metadata registry implementation may commit text-only metadata after explicit Owner kickoff. It should use a stable schema with at least these fields:

| Field | Required | Purpose |
| --- | --- | --- |
| `registry_id` | yes | JOI-owned stable ID, independent of source filename. |
| `source_asset_id` | yes | OPC-local source filename for traceability. |
| `source_wp` | yes | Generation/eval WP. |
| `source_mtr` | yes | Manual Test Record path that contains evidence. |
| `text_label` | yes | Human-readable text/cue label. |
| `language` | yes | `zh-CN` or `nonverbal`. |
| `category` | yes | Closed enum, e.g. `acknowledgement`, `presence`, `pause_fill`, `soft_concern`, `boundary_safe_neutral`. |
| `duration_ms` | yes | Measured audio duration from eval record. |
| `sha256` | yes | Source asset SHA-256. |
| `format` | yes | Example: `wav_pcm16`. |
| `sample_rate` | yes | Example: `24000`. |
| `channels` | yes | Example: `1`. |
| `rtf` | yes | Evidence metric only; not a runtime promise. |
| `owner_listening_status` | yes | Owner/eval status, not runtime approval. |
| `registry_status` | yes | `registry_candidate`, `registry_candidate_with_caution`, `deferred_owner_review`, or `rejected`. |
| `runtime_status` | yes | Must remain `not_authorized` until later playback WP. |
| `semantic_commitment` | yes | `very_low`, `low`, or `medium_low`; first registry should avoid higher commitment. |
| `intimacy_level` | yes | `low` / `medium_low`; no over-intimate phrasing. |
| `self_echo_risk` | yes | `low`, `medium_low`, `medium`, or `high`. |
| `safety_label` | yes | `synthetic_text_only_safe_short_label`, `neutral_safe`, or stricter labels. |
| `allowed_contexts` | yes | Future use hints; not current triggers. |
| `suppression_contexts` | yes | Required blocks, including `main_voice_playing_without_mixer` and `aec_self_echo_risk_unknown`. |
| `recommended_gain_db` | yes | Conservative planning value only. |
| `ducking_policy` | yes | Must be `forbid_overlap_until_mixer_dec` or stricter in the first implementation. |
| `audio_storage_policy` | yes | `opc_local_only_no_git_binary`. |
| `notes` | yes | Tone/duration/dedupe cautions. |

Future 08E should prefer a metadata file under a docs or governance-controlled path, not `src/**`, unless Owner explicitly authorizes runtime implementation. If a runtime-consumable registry is desired, it requires an implementation WP with code scope explicitly opened.

## 契约影响 / 9. Contract Impact

Immediate contract impact: none.

This DEC does not add endpoint, change WebSocket schema, change `ServerMessage`, change `ClientMessage`, reinterpret `tts_chunk`, reinterpret `turn_finished`, alter A3 Main Voice artifact route, expose micro-response events, add audio bytes or audio URLs to WebSocket payloads, or add Unity-facing behavior.

Future contract rule: any client-visible micro-response message, audio chunk, audio artifact pointer, registry lookup result, or playback command requires a separate contract DEC. Micro-response must remain separate from Main Voice conversation-turn lifecycle.

## 主阅读说明 / 10. Provider and Runtime Impact

Immediate provider/runtime impact: none.

This DEC does not change `StreamingTTSProvider`, `CosyVoiceTtsProvider`, A4D internal Main Voice lifecycle, A5B artifact wrapper, or any provider interface.

Future provider direction:

- Micro-response provider should be asset-first, not live TTS-first.
- Provider work should read metadata only after an explicit implementation WP.
- Provider work must remain default-off until mixer / AEC / trigger policy are decided.
- No provider may use real speech, reference audio, `prompt_wav`, voice clone, adaptation, fine-tune, or request-level audio prompt for these assets.

Future runtime direction:

- Registry metadata may exist before playback.
- Playback must wait for a separate micro-response provider/runtime WP.
- Overlap with Main Voice must wait for mixer / ducking DEC.
- Self-trigger prevention must wait for AEC / no-self-trigger DEC.

## 11. Client / Debug Impact

Immediate client/debug impact: none.

Debug Console may not play micro-response assets under this DEC. It may not expose a micro-response registry panel, preload assets, create a playback queue, or add any schema-driven UI until a future WP explicitly authorizes it.

Future debug direction:

- A metadata-only registry viewer could be considered later as docs/debug tooling, but only if it reads text metadata and does not expose playable audio.
- Any playable asset preview requires a separate UI/audio playback WP and must remain local/dev-only unless later product governance says otherwise.
- Unity remains out of scope.

## 主阅读说明 / 12. Latency and Readiness Metrics

This DEC carries over metrics vocabulary from 08C / 08C-R2 evidence and Doc 85 planning, but it does not produce new measurements.

| Metric | Meaning | Current status |
| --- | --- | --- |
| `duration_ms` | measured source asset duration | available in 08C / 08C-R2 records |
| `rtf` | synthesis real-time factor from eval | evidence only, not runtime promise |
| `asset_lookup_latency_ms` | future registry lookup time | not measured; future 08E/08F only |
| `playback_start_latency_ms` | future selected asset → audible playback | not measured; future playback WP only |
| `first_micro_response_playable_ms` | future trigger decision → playable audio | not measured; future runtime WP only |
| `self_echo_observation` | whether playback risks re-triggering ASR/VAD | not measured; future AEC/no-self-trigger WP only |

Rules:

- Missing metrics must remain absent / unavailable, not zero.
- Registry metadata may quote measured 08C / 08C-R2 values only from existing records.
- Runtime latency claims require a runtime WP and fresh evidence.

## 治理规则 / 13. Governance Rules

1. Audio binaries stay outside Git.
2. OPC-local paths are evidence anchors, not repo assets.
3. SHA-256 and duration metadata may be committed as text.
4. Owner-rejected assets must not silently re-enter registry via duplicate text.
5. Duplicate text labels must be resolved by `registry_id`, category, source asset, and listening status.
6. `registry_candidate_with_caution` must remain visibly marked until a future Owner listening pass clears it.
7. No asset may be used in high-risk distress / crisis contexts without future safety policy.
8. No asset may imply therapeutic promise, external action, exclusive attachment, or memory write.
9. No asset may play over Main Voice until mixer / ducking is decided.
10. No asset may be connected to ASR/live mic loops until AEC / no-self-trigger is decided.

## 红线 / 14. Redlines

DEC-081 locks the following redlines:

- Do not modify `src/**`, `public/**`, or `tests/**` in this WP.
- Do not add endpoint.
- Do not change WebSocket schema.
- Do not change `ServerMessage` / `ClientMessage`.
- Do not change provider interface.
- Do not connect Unity.
- Do not implement micro-response runtime.
- Do not implement mixer / ducking.
- Do not implement AEC / no-self-trigger.
- Do not execute OPC work.
- Do not run inference.
- Do not generate audio.
- Do not download models.
- Do not deploy NVIDIA NIM.
- Do not use Docker or containers.
- Do not use real speech, reference audio, `prompt_wav`, or audio prompt.
- Do not do voice clone / adaptation / fine-tune.
- Do not commit WAV / MP3 / OPUS / FLAC / PCM / M4A / ZIP / raw metrics / OPC logs to Git.
- Do not touch Walla WEM.
- Do not edit Google Drive mirror.
- Do not touch frozen docs `Docs/00_*` through `Docs/26_*`.

## 后续 WP / 15. Follow-up WPs

Recommended sequence:

1. `WP-VOICE-DUPLEX-08E-MICRO-RESPONSE-ASSET-REGISTRY-METADATA-IMPLEMENT`
   - Implement text-only metadata registry, if Owner authorizes.
   - No audio binary.
   - Prefer docs/governance metadata unless runtime code scope is explicitly opened.
   - Keep every entry `runtime_status=not_authorized`.

2. `WP-VOICE-DUPLEX-08F-MICRO-RESPONSE-PROVIDER-INTERFACE-DEC`
   - Decide whether micro-response needs a separate provider interface or adapter.
   - Must not assume Main Voice `StreamingTTSProvider` can carry micro-response playback.

3. `WP-VOICE-DUPLEX-08G-MICRO-RESPONSE-MIXER-DUCKING-DEC`
   - Decide overlap, gain, ducking, queueing, cooldown, and interruption rules.

4. `WP-VOICE-DUPLEX-08H-AEC-NO-SELF-TRIGGER-DEC`
   - Decide no-self-trigger / AEC safeguards before any mic-adjacent loop.

5. `WP-VOICE-DUPLEX-08I-MICRO-RESPONSE-RUNTIME-SMOKE-PLAN`
   - Only after registry/provider/mixer/AEC decisions.
   - Plan first local/dev-only smoke; no product or roadshow default-on behavior.

6. Optional Owner listening refresh
   - Re-listen to `micro_presence_zh_soft_001` (`我在。`) because it is accepted by latest override but marked caution.
   - Dedupe the two `好。` candidates before runtime adoption.

## 非主张 / 16. Non-claims

This DEC does not implement a registry. It does not implement playback. It does not make any asset production-ready, roadshow-ready, Unity-ready, or runtime-approved. It does not alter Main Voice. It does not authorize micro-response provider work, mixer, ducking, AEC, no-self-trigger, endpoint changes, WebSocket schema changes, or any code changes.

## 交叉引用 / 17. Cross-references

- `Docs/53_JOI_Voice_Realtime_CoPresence_Design.md`
- `Docs/54_JOI_Voice_Micro_Response_Runtime_Gap_Plan.md`
- `Docs/56_JOI_Voice_Micro_Response_Provider_Interface_Design.md`
- `Docs/58_JOI_Voice_Synthetic_Micro_Response_Asset_Plan.md`
- `Docs/82_JOI_Voice_Streaming_Audio_Contract_DEC_zh.md` / DEC-080
- `Docs/85_JOI_Voice_Synthetic_Micro_Response_Asset_Generation_Plan_zh.md`
- `Docs/Manual_Test_Records/2026-06-02_wp-voice-duplex-08c-micro-response-asset-eval-record.md`
- `Docs/Manual_Test_Records/2026-06-02_wp-voice-duplex-08c-r2-micro-response-ack-presence-reroll.md`
- `Docs/Manual_Test_Records/2026-06-03_wp-voice-duplex-08c-r2-owner-listening-feedback.md`
- `DECISION_LOG.md` DEC-081

##

Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本文的双语格式覆盖。它不改变本文的 DEC 编号、decision status、technical conclusion、redlines、baseline、validation result 或 follow-up WP。

This addendum repairs bilingual format coverage only. It does not change this document's DEC number, decision status, technical conclusion, redlines, baseline, validation result, or follow-up WP.

### A. 问题 / Problem

DEC-081 的问题是 micro-response 候选资产是否可以从 MTRS evidence 进入一个 metadata-only registry。

DEC-081 asks whether micro-response candidate assets may move from MTRS evidence into a metadata-only registry.

### B. 选项 / Options

本文原有 Options section 仍为权威记录；本附录不新增候选路线。Options 的治理含义是比较保守保留、内部抽象/metadata-only 路线、以及 endpoint / WebSocket / playback 等高风险路线，并明确哪些路线被接受、延后或拒绝。

The original Options section remains the authoritative record; this addendum adds no new candidate route. The governance meaning of the options is to compare conservative retention, internal-abstraction or metadata-only paths, and higher-risk endpoint / WebSocket / playback paths, then state which path is accepted, deferred, or rejected.

### C. 决策 / Decision

决策接受 metadata-only registry，但拒绝 runtime registry、audio binary in Git、loader、provider、mixer、ducking 或 AEC 授权。

The decision accepts a metadata-only registry while rejecting runtime registry behavior, Git-tracked audio binaries, loaders, providers, mixer, ducking, or AEC authorization.

### D. 红线 / Redlines

本文的红线继续有效：不得把 dry-run、metadata、debug summary 或 planning text 升级为 audio playback、client-visible event、runtime behavior、endpoint、WebSocket schema、provider interface、Unity integration、OPC execution、audio generation/read、real speech、reference audio、`prompt_wav`、voice clone/adaptation/fine-tune、Git binary 或 Walla WEM touch。

The document's redlines remain in force: dry-run evidence, metadata, debug summaries, or planning text must not be upgraded into audio playback, client-visible events, runtime behavior, endpoints, WebSocket schema, provider-interface changes, Unity integration, OPC execution, audio generation/read, real speech, reference audio, `prompt_wav`, voice clone/adaptation/fine-tune, Git binaries, or Walla WEM touch.

### E. 完成标准 / Acceptance Criteria

本文完成标准保持不变：决策边界已记录，follow-up WP 已明确，scope creep 被禁止，且任何进入实现、runtime、client contract 或 audio path 的工作都必须由后续 Owner kickoff / DEC 单独授权。

The acceptance criteria remain unchanged: the decision boundary is recorded, follow-up WPs are identified, scope creep is forbidden, and any work entering implementation, runtime, client contract, or audio paths must be separately authorized by a later Owner kickoff / DEC.

### F. 后续 / Follow-up

后续实现只可落地 registry metadata；runtime 使用必须另开 WP/DEC。

The follow-up may land registry metadata only; runtime use requires a separate WP/DEC.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `micro-response asset registry DEC` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `micro-response asset registry DEC`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：DEC 接受 metadata-only registry baseline，默认 runtime disabled 与 client invisible，拒绝/problematic assets 不进入默认候选。

The stable meaning of this document is that the DEC accepts a metadata-only registry baseline with runtime disabled and client invisible by default, keeping rejected/problematic assets out of default candidates.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续 registry landing 与 primitives 必须继续不读取音频、不播放、不接 runtime。

Follow-up registry landing and primitives must continue to avoid audio reads, playback, and runtime wiring.
