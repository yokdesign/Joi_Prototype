# Doc 89 — JOI Voice Micro-response Mixer Ducking DEC / JOI Voice Micro-response Mixer Ducking DEC

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc file | `Docs/89_JOI_Voice_Micro_Response_Mixer_Ducking_DEC_zh.md` |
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

本文件的目的，是记录 `micro-response mixer ducking decision` 的稳定治理含义，并在不改变历史技术结论的前提下，使当前读者能先看到成对的中文正文与英文对应段落。

The purpose of this file is to record the stable governance meaning of the micro-response mixer ducking decision, while letting current readers first see paired Chinese body text and English counterpart paragraphs without changing the historical technical conclusion.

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

# 主阅读说明 / 89_JOI_Voice_Micro_Response_Mixer_Ducking_DEC_zh

> 本文是 `WP-VOICE-DUPLEX-08H-MICRO-RESPONSE-MIXER-DUCKING-DEC` 的 docs-only DEC。它只决定 micro-response 与 Main Voice 共存时的 mixer / ducking / suppression 边界；不实现 mixer，不播放音频，不接 runtime，不改 `src/**`、`public/**`、`tests/**`，不新增 endpoint，不改 WebSocket schema，不改 `ServerMessage` / `ClientMessage`，不接 Unity，不实现 AEC / no-self-trigger。

## 主阅读路径双语修复 / Main Reading Path Bilingual Repair (2026-06-04)

### 问题 / Problem

micro-response assets 可能与 Main Voice 重叠，但没有 AEC/no-self-trigger readiness 时，默认 overlap 会带来自我触发、打断、听感混乱和 runtime safety 风险。

Micro-response assets may overlap with Main Voice, but without AEC/no-self-trigger readiness, default overlap creates self-trigger, interruption, listening-confusion, and runtime-safety risks.

### 选项 / Options

选项 A 完全禁止 overlap；选项 B 允许短 micro-response overlap 并 duck Main Voice；选项 C 先创建 internal mixer/ducking policy primitive；选项 D 直接实现 runtime mixer/ducking/client playback。本文选择 Option C。

Option A prohibits all overlap; Option B allows very short micro-response overlap with Main Voice ducking; Option C creates an internal mixer/ducking policy primitive first; Option D directly implements runtime mixer/ducking/client playback. This document selects Option C.

### 决策 / Decision

决策是先建立 metadata-only policy primitive，用 `allow`、`suppress`、`delay`、`duck_main`、`cancel_micro_response` 等 policy result 表达 future behavior。`duck_main` 在当前阶段只是 policy label，不改变 gain。

The decision is to establish a metadata-only policy primitive first, expressing future behavior through policy results such as `allow`, `suppress`, `delay`, `duck_main`, and `cancel_micro_response`. At this stage, `duck_main` is only a policy label and changes no gain.

### 红线 / Redlines

本文不授权 audio playback、real mixer、gain ducking、client transport、WebSocket schema、endpoint、Unity audio、runtime scheduling、AEC/no-self-trigger implementation、OPC、inference、audio generation/read 或 Git audio binary。

This document authorizes no audio playback, real mixer, gain ducking, client transport, WebSocket schema, endpoint, Unity audio, runtime scheduling, AEC/no-self-trigger implementation, OPC, inference, audio generation/read, or Git audio binary.

### 验收标准 / Acceptance Criteria

验收标准是 future policy primitive 能保守处理 Main Voice active、user speaking、high self-echo risk、recent duplicate、caution assets、deferred/rejected assets 与 overlap experiment gates，并保持 runtime disabled。

The acceptance criteria are that the future policy primitive can conservatively handle Main Voice active, user speaking, high self-echo risk, recent duplicates, caution assets, deferred/rejected assets, and overlap-experiment gates, while keeping runtime disabled.

### 后续 WP / Follow-up WPs

后续进入 mixer policy primitive、AEC/no-self-trigger DEC/primitive、dry-run scheduling DEC 与 runtime trace metrics，但 playback 仍需后续独立授权。

Follow-up work proceeds to mixer policy primitive, AEC/no-self-trigger DEC/primitive, dry-run scheduling DEC, and runtime trace metrics, while playback still requires later separate authorization.

## 文档状态 / 1. Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/89_JOI_Voice_Micro_Response_Mixer_Ducking_DEC_zh.md` |
| DEC | `DEC-083` |
| WP | `WP-VOICE-DUPLEX-08H-MICRO-RESPONSE-MIXER-DUCKING-DEC` |
| Status | Operational · DEC · Non-frozen · Docs-only |
| Applicable Base | `b9a8ede` (`feat(voice): add micro-response provider primitive`) |
| Date | 2026-06-03 (UTC+8) |
| Execution side | Win11 / Codex GPT-5.5 -> HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Implementation scope | None in this WP |
| Frozen impact | None |

## 上下文 / 2. Context

Main Voice A1-A5B has established the CosyVoice3 service, HIMO `CosyVoiceTtsProvider`, A3 artifact route, internal lifecycle observation, and artifact wrapper. This is the Main Voice lane.

Micro-response 08B-08G has established synthetic asset planning, OPC-local evaluation, Owner listening feedback, metadata registry, registry parser / validator / selector, and the internal metadata-only `MicroResponseProvider` primitive. This is not playback.

Docs 53-57 repeatedly identify the same gap: JOI needs a governed micro-response lane, but overlap, mixer, ducking, and AEC/no-self-trigger are not implemented. Current runtime deliberately suppresses auxiliary output when playback is active. That conservative behavior remains correct until a policy and later implementation gates exist.

## 问题 / 3. Problem

08G gives JOI an internal metadata provider, but it does not answer playback conflict questions:

- Is micro-response allowed while Main Voice is playing?
- May micro-response duck Main Voice?
- Is overlap allowed?
- When must micro-response be suppressed?
- When should it be delayed?
- When should it be cancelled?
- Which behaviors are forbidden until AEC / no-self-trigger is ready?

The decision must prevent an easy mistake: treating a `MicroResponseProvider` metadata decision as permission to play audio. It must also preserve the AEC boundary: JOI must not let her own output create fake user input, false interruption, or recursive micro-response.

## 选项 / 4. Options

### 选项 A / Option A: prohibit all overlap; micro-response only when Main Voice is idle

This option keeps runtime behavior simple: if Main Voice is active, every micro-response is suppressed or delayed.

Pros: safest default; compatible with current runtime; no mixer or AEC assumptions.

Cons: too rigid as the long-term design; cannot support gentle co-presence, co-laughter, or soft overlap after a future mixer is ready.

Decision status: rejected as the final architecture, but accepted as the default safety posture before AEC/no-self-trigger is complete.

### 选项 B / Option B: allow very short micro-response overlap with light Main Voice ducking

This option would allow very short, low-risk assets to play over Main Voice after Main Voice gain is reduced.

Pros: closer to Doc 53 realtime co-presence target.

Cons: requires mixer timing, gain envelopes, client playback control, AEC/no-self-trigger evidence, and runtime scheduling. Those are not present.

Decision status: deferred. It may be reconsidered only after future gates.

### Option C: create an internal mixer / ducking policy primitive first

This option defines a future internal policy primitive that evaluates context and outputs an internal decision: `allow`, `suppress`, `delay`, `duck_main`, or `cancel_micro_response`. It does not play audio, does not command a client, and does not modify WebSocket schema.

Pros: creates a clear policy boundary before playback; lets later implementation test safety decisions without changing runtime behavior; preserves DEC-082 metadata-only provider semantics.

Cons: still not audible and still requires later implementation.

Decision status: accepted.

### Option D: directly implement runtime mixer / ducking / client playback

This option would wire runtime scheduling, audio playback, ducking, client transport, or Unity behavior now.

Pros: fastest route to audible micro-response.

Cons: violates this WP boundary and skips required AEC, contract, runtime, and client decisions.

Decision status: rejected.

## 决策 / 5. Decision

DEC-083 accepts **Option C: internal mixer / ducking policy primitive first, no playback**.

The future implementation direction is:

1. Add an internal policy primitive only after explicit Owner kickoff.
2. The primitive may output `allow`, `suppress`, `delay`, `duck_main`, or `cancel_micro_response` as internal decisions.
3. Those decisions are not client events, not Unity commands, not audio operations, and not runtime scheduling by themselves.
4. Before AEC / no-self-trigger is complete, default policy must prohibit default overlap.
5. Runtime playback, client-visible transport, Unity playback, mixer implementation, and AEC/no-self-trigger remain gated by later WPs.

Immediate impact: none. Current runtime behavior remains unchanged.

## 主阅读说明 / 6. Future Policy Object Sketch

The following shape is conceptual only and is not implemented in this WP:

```ts
type MicroResponseMixAction =
  | "allow"
  | "suppress"
  | "delay"
  | "duck_main"
  | "cancel_micro_response";

type MicroResponseMixContext = {
  main_voice_state: "idle" | "starting" | "playing" | "ducking" | "stopping" | "ended" | "unknown";
  micro_response_candidate: MicroResponseDecision | null;
  duplex_state: string;
  playback_active: boolean;
  recent_micro_response_ids: readonly string[];
  self_echo_risk: "low" | "medium_low" | "medium" | "high" | "unknown";
  vad_risk: "low" | "medium_low" | "medium" | "high" | "unknown";
  aec_available: boolean;
  no_self_trigger_ready: boolean;
  user_speaking: boolean;
  interruption_candidate: boolean;
};

type MicroResponseMixDecision = {
  action: MicroResponseMixAction;
  reason: string;
  target_gain: number | null;
  fade_ms: number | null;
  max_overlap_ms: number;
  required_aec_state: "not_required" | "aec_available" | "no_self_trigger_ready";
  telemetry_labels: readonly string[];
};

declare function evaluateMicroResponseMixPolicy(context: MicroResponseMixContext): MicroResponseMixDecision;
```

Design notes:

- `duck_main` is a policy recommendation only until a later mixer implementation exists.
- `allow` is not playback until a later runtime scheduling and client-visible playback WP exists.
- `target_gain`, `fade_ms`, and `max_overlap_ms` are policy metadata, not Unity `AudioMixer` commands.

## 默认安全决策 / 7. Default Safety Decision

Until AEC / no-self-trigger is implemented and validated, the default policy is conservative:

- Main Voice active -> suppress or delay micro-response.
- User speaking -> suppress micro-response.
- `interruption_candidate=true` -> suppress or cancel micro-response.
- `self_echo_risk=high` or `vad_risk=high` -> suppress.
- `aec_available=false` while output is active -> suppress overlap.
- `no_self_trigger_ready=false` while output is active -> suppress overlap.
- caution asset -> suppress by default.
- rejected asset -> always suppress.
- deferred asset -> suppress until Owner and registry state change.
- recent duplicate or cooldown-active candidate -> suppress or delay.

Only a very short, Owner accepted, low-risk, metadata-valid candidate may enter future runtime consideration, and only when Main Voice is idle and the user is not speaking. Even then, this DEC does not authorize playback.

## 契约影响 / 8. Contract Impact

Immediate contract impact: none.

This DEC does not add endpoint, change WebSocket schema, change `ServerMessage`, change `ClientMessage`, reinterpret `tts_chunk`, add micro-response client messages, expose audio artifact URLs, or alter A3 Main Voice artifact transport.

Any client-visible playback, WebSocket micro-response event, ducking command, stop command, Unity command, or audio route change requires a later DEC.

## 主阅读说明 / 9. Provider and Runtime Impact

Immediate provider/runtime impact: none.

`MicroResponseProvider` remains metadata-only. Its decision is input to a future policy primitive, not permission to play. `StreamingTTSProvider`, `CosyVoiceTtsProvider`, `src/providers/interfaces.ts`, Main Voice lifecycle, and current runtime scheduling remain unchanged.

Future runtime work must keep three boundaries separate:

- metadata selection: `MicroResponseProvider`;
- mix/suppression policy: future internal policy primitive;
- actual playback / client transport: later runtime and client WPs.

## 红线 / 10. Redlines

DEC-083 locks these redlines:

- MicroResponseProvider decision does not equal playback.
- Registry entry does not equal runtime enabled.
- Mixer policy decision does not equal client event.
- Ducking policy does not equal Unity `AudioMixer` implementation.
- `duck_main` does not imply Main Voice gain is changed.
- `allow` does not imply audio starts.
- AEC incomplete means no default realtime overlap.
- No client-visible playback / WebSocket / Unity contract without later DEC.
- No runtime scheduling, mixer, ducking, AEC/no-self-trigger, endpoint, WebSocket schema, `ServerMessage`, `ClientMessage`, provider interface, or Unity implementation in this WP.
- No OPC execution, inference, audio generation, audio read, `/data/joi-voice-lab/**` access, model download, Docker/NVIDIA NIM, real speech, reference audio, `prompt_wav`, voice clone, adaptation, or fine-tune.

## 后续 gates / 11. Follow-up Gates

Required future gates:

1. `WP-VOICE-DUPLEX-08I-MICRO-RESPONSE-MIXER-POLICY-PRIMITIVE-IMPLEMENT` - implement internal policy primitive only, no playback.
2. `WP-VOICE-DUPLEX-08J-AEC-NO-SELF-TRIGGER-DEC` - decide AEC/no-self-trigger runtime requirements.
3. Runtime scheduling DEC - decide when policy decisions may affect runtime behavior.
4. Client-visible playback DEC - decide WebSocket / artifact / playback contract.
5. Unity playback DEC - decide Unity audio lane and presentation behavior.
6. Audio asset sync / packaging WP - decide how OPC-local assets become runtime-accessible without Git binaries.

None of these gates is authorized by this DEC.

## 验收标准 / 12. Acceptance Criteria

This WP is complete when:

- `Docs/89_JOI_Voice_Micro_Response_Mixer_Ducking_DEC_zh.md` exists;
- `DECISION_LOG.md` appends `DEC-083`;
- `Docs/DOC_MANIFEST.json` parses and lists Doc 89 once;
- `CHANGELOG.md` and `WORKING_ON.md` record the docs-only landing;
- there is no `src/**`, `public/**`, or `tests/**` diff;
- there is no endpoint/schema/provider/runtime/client behavior change;
- no audio is generated or committed;
- Walla WEM remains untouched.

## 非主张 / 13. Non-claims

This DEC does not claim JOI has a mixer, ducking, overlap playback, AEC/no-self-trigger, Unity audio lane, client-visible micro-response contract, runtime scheduler, or packaged audio asset route.

It only decides the conservative mixer / ducking policy boundary and selects the next internal policy-primitive path.

##

Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本文的双语格式覆盖。它不改变本文的 DEC 编号、decision status、technical conclusion、redlines、baseline、validation result 或 follow-up WP。

This addendum repairs bilingual format coverage only. It does not change this document's DEC number, decision status, technical conclusion, redlines, baseline, validation result, or follow-up WP.

### A. 问题 / Problem

DEC-083 的问题是 micro-response 与 Main Voice 是否、何时以及如何允许重叠或 ducking。

DEC-083 asks whether, when, and how micro-response may overlap with Main Voice or use ducking.

### B. 选项 / Options

本文原有 Options section 仍为权威记录；本附录不新增候选路线。Options 的治理含义是比较保守保留、内部抽象/metadata-only 路线、以及 endpoint / WebSocket / playback 等高风险路线，并明确哪些路线被接受、延后或拒绝。

The original Options section remains the authoritative record; this addendum adds no new candidate route. The governance meaning of the options is to compare conservative retention, internal-abstraction or metadata-only paths, and higher-risk endpoint / WebSocket / playback paths, then state which path is accepted, deferred, or rejected.

### C. 决策 / Decision

决策保守处理 mixer / ducking：当前不实现真实 mixer，不播放 micro-response，不允许绕过 Main Voice safety 与 no-self-trigger 规则。

The decision treats mixer / ducking conservatively: no real mixer is implemented now, no micro-response is played, and Main Voice safety plus no-self-trigger rules cannot be bypassed.

### D. 红线 / Redlines

本文的红线继续有效：不得把 dry-run、metadata、debug summary 或 planning text 升级为 audio playback、client-visible event、runtime behavior、endpoint、WebSocket schema、provider interface、Unity integration、OPC execution、audio generation/read、real speech、reference audio、`prompt_wav`、voice clone/adaptation/fine-tune、Git binary 或 Walla WEM touch。

The document's redlines remain in force: dry-run evidence, metadata, debug summaries, or planning text must not be upgraded into audio playback, client-visible events, runtime behavior, endpoints, WebSocket schema, provider-interface changes, Unity integration, OPC execution, audio generation/read, real speech, reference audio, `prompt_wav`, voice clone/adaptation/fine-tune, Git binaries, or Walla WEM touch.

### E. 完成标准 / Acceptance Criteria

本文完成标准保持不变：决策边界已记录，follow-up WP 已明确，scope creep 被禁止，且任何进入实现、runtime、client contract 或 audio path 的工作都必须由后续 Owner kickoff / DEC 单独授权。

The acceptance criteria remain unchanged: the decision boundary is recorded, follow-up WPs are identified, scope creep is forbidden, and any work entering implementation, runtime, client contract, or audio paths must be separately authorized by a later Owner kickoff / DEC.

### F. 后续 / Follow-up

任何真实 ducking、gain、mixing 或 playback 需要后续实现 WP 与验证。

Any real ducking, gain, mixing, or playback requires a later implementation WP and validation.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `micro-response mixer / ducking DEC` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `micro-response mixer / ducking DEC`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：DEC 只允许 internal mixer/ducking policy primitive，真实 playback、gain ducking、overlap experiment、WebSocket/client transport 与 Unity audio 都保持 gated。

The stable meaning of this document is that the DEC allows only an internal mixer/ducking policy primitive; real playback, gain ducking, overlap experiments, WebSocket/client transport, and Unity audio remain gated.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续 policy primitive 必须保持 metadata-only 与 runtime disabled。

The follow-up policy primitive must remain metadata-only and runtime disabled.
