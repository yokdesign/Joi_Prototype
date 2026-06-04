# Doc 91 — JOI Voice Micro-response Runtime Scheduling DEC / JOI Voice Micro-response Runtime Scheduling DEC

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc file | `Docs/91_JOI_Voice_Micro_Response_Runtime_Scheduling_DEC_zh.md` |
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

本文件的目的，是记录 `micro-response runtime scheduling decision` 的稳定治理含义，并在不改变历史技术结论的前提下，使当前读者能先看到成对的中文正文与英文对应段落。

The purpose of this file is to record the stable governance meaning of the micro-response runtime scheduling decision, while letting current readers first see paired Chinese body text and English counterpart paragraphs without changing the historical technical conclusion.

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

# 主阅读说明 / 91_JOI_Voice_Micro_Response_Runtime_Scheduling_DEC_zh

> 本文是 `WP-VOICE-DUPLEX-08L-NO-SELF-TRIGGER-RUNTIME-SCHEDULING-DEC` 的 docs-only DEC。它只决定 micro-response provider、mixer policy、no-self-trigger policy 未来如何组合进 runtime scheduling；不实现 scheduler，不接 runtime，不播放音频，不新增 endpoint，不改 WebSocket schema，不改 `ServerMessage` / `ClientMessage`，不接 Unity，不改 `src/**`、`public/**`、`tests/**`。

## 主阅读路径双语修复 / Main Reading Path Bilingual Repair (2026-06-04)

### 问题 / Problem

registry、provider、mixer policy 与 no-self-trigger policy 已具备内部 primitives，但 micro-response 仍不能进入 real runtime playback。需要决定是否先建立 dry-run scheduling。

Registry, provider, mixer policy, and no-self-trigger policy primitives exist internally, but micro-response still cannot enter real runtime playback. A decision is needed on whether to create dry-run scheduling first.

### 选项 / Options

选项 A 继续完全断开 runtime；选项 B 增加 internal dry-run scheduler；选项 C 接入 runtime candidate scheduling 但仍不播放；选项 D 直接 playback/WebSocket/Unity integration。本文选择 Option B。

Option A keeps primitives completely disconnected from runtime; Option B adds an internal dry-run scheduler; Option C connects runtime candidate scheduling but still does not play; Option D directly integrates playback/WebSocket/Unity. This document selects Option B.

### 决策 / Decision

决策是先做 dry-run scheduler，只记录 candidate evaluation、suppression/delay/gate reasons、policy outcome 与 metrics。它不得发 client event、不得播放 audio、不得改变 runtime behavior。

The decision is to build a dry-run scheduler first, recording only candidate evaluation, suppression/delay/gate reasons, policy outcomes, and metrics. It must not emit client events, play audio, or change runtime behavior.

### 红线 / Redlines

本文不授权 direct playback、WebSocket/client event、Unity integration、runtime audio scheduling side effect、mixer audio processing、AEC/DSP、OPC、inference、audio generation/read、real speech、reference audio 或 Git audio binary。

This document authorizes no direct playback, WebSocket/client event, Unity integration, runtime audio scheduling side effect, mixer audio processing, AEC/DSP, OPC, inference, audio generation/read, real speech, reference audio, or Git audio binary.

### 验收标准 / Acceptance Criteria

验收标准是 dry-run scheduler 能在 side-effect counters 为零时生成 traceable scheduling evidence，并保持 `runtime_effect=false`、`playback_started=false`、`client_event_emitted=false`。

The acceptance criteria are that the dry-run scheduler can produce traceable scheduling evidence while side-effect counters stay zero, preserving `runtime_effect=false`, `playback_started=false`, and `client_event_emitted=false`.

### 后续 WP / Follow-up WPs

后续进入 dry-run scheduler implementation、evidence trace、metrics collector 与 read-only debug observer；真实 playback 仍需单独 DEC。

Follow-up work proceeds to dry-run scheduler implementation, evidence trace, metrics collector, and read-only debug observer; real playback still requires a separate DEC.

## 文档状态 / 1. Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/91_JOI_Voice_Micro_Response_Runtime_Scheduling_DEC_zh.md` |
| DEC | `DEC-085` |
| WP | `WP-VOICE-DUPLEX-08L-NO-SELF-TRIGGER-RUNTIME-SCHEDULING-DEC` |
| Status | Operational · DEC · Non-frozen · Docs-only |
| Applicable Base | `75ae55f` (`feat(voice): add no-self-trigger policy primitive`) |
| Date | 2026-06-03 (UTC+8) |
| Execution side | Win11 / Codex GPT-5.5 -> HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Implementation scope | None in this WP |
| Frozen impact | None |

## 上下文 / 2. Context

The current micro-response track has four internal primitives:

- 08E-B: `microResponseAssetRegistry` parses, validates, lists, filters, selects, and explains metadata registry candidates.
- 08G: `MicroResponseProvider` wraps the registry selector and returns metadata-only selected / no-candidate / registry-invalid decisions.
- 08I: `MicroResponseMixerPolicy` decides whether a candidate is internally allowed, suppressed, delayed, duck-main, or cancelled in the current Main Voice / duplex context.
- 08K: `NoSelfTriggerPolicy` decides whether a candidate input event after JOI output should be treated as possible self echo, require confirmation, be delayed, or be allowed as user input.

All four primitives are internal. They do not play audio, do not emit WebSocket messages, do not change runtime behavior, and do not make assets client-visible.

The missing decision is where these primitives may sit in the future runtime scheduling flow.

## 问题 / 3. Problem

The primitives answer different questions:

- `MicroResponseProvider`: which micro-response candidate would be selected?
- `MicroResponseMixerPolicy`: can JOI consider saying it now?
- `NoSelfTriggerPolicy`: is the input after JOI output likely to be JOI hearing herself?

If future work wires these directly into runtime playback, it could accidentally turn metadata decisions into client-visible speech, overlap Main Voice, recurse on self echo, or change WebSocket/runtime contracts without governance.

08L decides the safe scheduling boundary: invocation order, timing, default safety gates, what may be logged as evidence, and which actions remain forbidden.

## 选项 / 4. Options

### 选项 A / Option A: Keep primitives completely disconnected from runtime

All current primitives remain library utilities only.

Pros: lowest runtime risk; no contract impact.

Cons: no runtime evidence; future workers still need to infer how the primitives should compose; no way to observe would-have-fired behavior.

Decision status: rejected as the next step, though it remains the current behavior until later implementation is authorized.

### 选项 B / Option B: Add internal dry-run scheduler first

Future implementation may add an internal dry-run scheduler that evaluates whether a micro-response would have been requested, selected, allowed, suppressed, delayed, or blocked. It produces trace / metrics / decision evidence only.

It must not play audio, enqueue playback, emit WebSocket messages, alter `ServerMessage` / `ClientMessage`, change endpoints, touch Unity, or change the user experience.

Pros: creates evidence without runtime side effects; lets provider/mixer/no-self-trigger composition be tested; preserves all client/runtime contracts.

Cons: still does not deliver audible micro-response; requires later DEC to make any client-visible behavior real.

Decision status: accepted.

### 选项 C / Option C: Connect runtime micro-response candidate scheduling, but still do not play

Runtime would begin requesting candidates during real turns and could affect internal turn scheduling, but not playback.

Pros: closer to real scheduling behavior.

Cons: too easy to create behavioral side effects before trace evidence exists; risks changing turn timing, interruption handling, or state transitions.

Decision status: deferred until dry-run evidence exists.

### Option D: Direct playback / WebSocket / Unity integration

Micro-response decisions directly become audio playback, WebSocket events, endpoint responses, or Unity presentation behavior.

Pros: fastest path to audible micro-response.

Cons: crosses every unresolved gate: playback, client contract, WebSocket schema, Unity, mixer runtime, AEC / no-self-trigger, audio packaging, and metrics.

Decision status: rejected for this stage.

## 决策 / 5. Decision

DEC-085 accepts **Option B: internal dry-run scheduler first**.

Future authorized work may implement a scheduler primitive that answers:

> If micro-response runtime were enabled, what would have happened at this point?

The answer must be evidence only. It must not produce runtime effect.

Immediate impact: none. Current runtime behavior remains unchanged.

## 未来 scheduling 顺序 / 6. Future Scheduling Order

The future dry-run scheduling order is:

1. Runtime observes a possible micro-response opportunity.
2. Scheduler builds a metadata-only context from duplex state, Main Voice state, recent output trace, user-speaking evidence, and candidate input event metadata.
3. `MicroResponseProvider` selects or suppresses a metadata candidate.
4. `MicroResponseMixerPolicy` decides whether the candidate would be allowed, suppressed, delayed, duck-main, or cancelled.
5. `NoSelfTriggerPolicy` decides whether recent JOI output creates self-echo risk for the input event.
6. Scheduler combines the three decisions into a dry-run final action.
7. Scheduler records trace / metrics / decision evidence only.
8. Future DEC / WP decides whether any result may enter a playback queue.

Provider selection must happen before mixer policy because the mixer needs candidate metadata. No-self-trigger must participate before any future playback queue because self-echo can invalidate the premise of a micro-response trigger.

## 未来 dry-run scheduler 草图 / 7. Future Dry-run Scheduler Sketch

This shape is a design sketch only. It is not implemented in 08L:

```ts
type MicroResponseRuntimeScheduleFinalAction =
  | "would_allow"
  | "would_suppress"
  | "would_delay"
  | "blocked_by_gate";

type MicroResponseRuntimeScheduleContext = {
  duplex_state: string;
  user_speaking: boolean;
  main_voice_state: "idle" | "starting" | "playing" | "ending" | "unknown";
  recent_output_trace: RecentOutputTrace | null;
  candidate_input_event: InputSignalTrace | null;
  micro_response_provider_decision: MicroResponseDecision | null;
  mixer_policy_decision: MicroResponseMixDecision | null;
  no_self_trigger_decision: NoSelfTriggerDecision | null;
};

type MicroResponseRuntimeScheduleDecision = {
  would_request_micro_response: boolean;
  selected_asset_id: string | null;
  provider_decision: MicroResponseDecision | null;
  mixer_decision: MicroResponseMixDecision | null;
  no_self_trigger_decision: NoSelfTriggerDecision | null;
  final_action: MicroResponseRuntimeScheduleFinalAction;
  reason: string;
  telemetry_labels: readonly string[];
  runtime_effect: false;
  playback_started: false;
};

declare function evaluateMicroResponseRuntimeSchedule(
  context: MicroResponseRuntimeScheduleContext,
): MicroResponseRuntimeScheduleDecision;
```

All fields are metadata. `selected_asset_id` is correlation evidence, not playback permission. Any text or transcript field must remain redaction-safe; raw audio and audio bytes are forbidden.

## 安全默认值 / 8. Safety Defaults

DEC-085 locks these defaults:

- 08L does not allow real playback.
- 08L does not allow WebSocket, endpoint, `ServerMessage`, `ClientMessage`, provider-interface, Debug Console playback, or Unity changes.
- Dry-run `would_allow` does not mean playback.
- `runtime_effect` must remain `false`.
- `playback_started` must remain `false`.
- Before AEC / no-self-trigger is genuinely integrated with client audio evidence, micro-response must not default-trigger in real playback.
- If the user is speaking, real micro-response must not trigger.
- If Main Voice is active, real overlap must not default-trigger.
- High self-echo risk or high VAD risk must not become real playback.
- Caution, deferred, rejected, excluded, or registry-invalid assets remain non-playable.
- `duck_main` remains metadata only until a later mixer / ducking runtime DEC.

## 关系 / 9. Relationship With Current Code

08E-B / 08G / 08I / 08K are already internal primitives. 08L only decides how they may be composed in future runtime scheduling.

It does not authorize changes to:

- `src/voice/microResponseProvider.ts`
- `src/voice/microResponseMixerPolicy.ts`
- `src/voice/noSelfTriggerPolicy.ts`
- `src/providers/interfaces.ts`
- `src/types.ts`
- `src/websocket/**`
- `public/**`
- `tests/**`

The next implementation candidate is `WP-VOICE-DUPLEX-08M-MICRO-RESPONSE-DRY-RUN-SCHEDULER-PRIMITIVE-IMPLEMENT`. 08M, if authorized, must still be internal-only and dry-run-only: no playback, no WebSocket change, no endpoint, no Unity, no runtime behavior change.

## 契约影响 / 10. Contract Impact

Immediate impact: none.

This DEC does not add endpoint, change WebSocket schema, change `ServerMessage` / `ClientMessage`, change provider interfaces, reinterpret `tts_chunk`, alter `turn_finished`, alter `DuplexOrchestrator`, change Debug Console, or create client-visible micro-response.

Any future outward behavior requires a separate DEC.

## 主阅读说明 / 11. Future Gates

Required future gates:

1. `WP-VOICE-DUPLEX-08M-MICRO-RESPONSE-DRY-RUN-SCHEDULER-PRIMITIVE-IMPLEMENT` - implement internal dry-run scheduler primitive only.
2. Runtime trace / metrics integration DEC - decide what dry-run evidence can be recorded and where.
3. Client-visible playback contract DEC - decide if / how micro-response can become visible or audible.
4. WebSocket / `ServerMessage` / `ClientMessage` DEC - required before any schema change.
5. Unity playback DEC - required before Unity presentation behavior.
6. Real AEC / client audio reference DEC - required before trusting client AEC state, playback reference, or loopback evidence.
7. Mixer / ducking runtime implementation DEC - required before gain or overlap behavior.
8. OPC / audio asset packaging WP - required before any asset sync, packaging, or deployment path.

None of these gates is authorized by this DEC.

## 红线 / 12. Redlines

DEC-085 locks these redlines:

- No runtime scheduling implementation in 08L.
- No playback, playback queue, or micro-response runtime effect.
- No microphone capture.
- No ASR / VAD implementation.
- No AEC / DSP implementation.
- No mixer runtime or ducking runtime.
- No endpoint, WebSocket schema, `ServerMessage`, or `ClientMessage` change.
- No provider interface or `CosyVoiceTtsProvider` change.
- No Unity integration.
- No OPC execution, inference, audio generation, or audio read.
- No `/data/joi-voice-lab/**` access.
- No model download, NVIDIA NIM, Docker, or container work.
- No real speech, reference audio, `prompt_wav`, voice clone, adaptation, or fine-tune.
- No audio binary, raw logs, or raw metrics in Git.
- No Walla WEM touch.
- No roadshow signal.
- No HIMO 8891 restart.

## 验收标准 / 13. Acceptance Criteria

This WP is complete when:

- `Docs/91_JOI_Voice_Micro_Response_Runtime_Scheduling_DEC_zh.md` exists.
- `DECISION_LOG.md` appends `DEC-085`.
- `Docs/DOC_MANIFEST.json` parses and lists Doc 91 once.
- `CHANGELOG.md` and `WORKING_ON.md` record the docs-only landing.
- There is no `src/**`, `public/**`, or `tests/**` diff.
- There is no endpoint/schema/provider/runtime/client behavior change.
- No audio is generated or read.
- Walla WEM remains untouched.

## 非主张 / 14. Non-claims

This DEC does not claim JOI has micro-response runtime scheduling, runtime playback, client-visible micro-response, WebSocket micro-response events, Unity micro-response behavior, mixer / ducking runtime, AEC / no-self-trigger runtime integration, ASR/VAD integration, or audio asset packaging.

It only selects the next safe boundary: internal dry-run scheduler first.

##

Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本文的双语格式覆盖。它不改变本文的 DEC 编号、decision status、technical conclusion、redlines、baseline、validation result 或 follow-up WP。

This addendum repairs bilingual format coverage only. It does not change this document's DEC number, decision status, technical conclusion, redlines, baseline, validation result, or follow-up WP.

### A. 问题 / Problem

DEC-085 的问题是 micro-response primitive 是否可以进入 runtime scheduling，以及如何避免把 dry-run 当成真实播放。

DEC-085 asks whether micro-response primitives may enter runtime scheduling and how to avoid treating dry-run evidence as real playback.

### B. 选项 / Options

本文原有 Options section 仍为权威记录；本附录不新增候选路线。Options 的治理含义是比较保守保留、内部抽象/metadata-only 路线、以及 endpoint / WebSocket / playback 等高风险路线，并明确哪些路线被接受、延后或拒绝。

The original Options section remains the authoritative record; this addendum adds no new candidate route. The governance meaning of the options is to compare conservative retention, internal-abstraction or metadata-only paths, and higher-risk endpoint / WebSocket / playback paths, then state which path is accepted, deferred, or rejected.

### C. 决策 / Decision

决策选择 dry-run scheduling primitive：它可以生成内部 evidence，但不触发 audio、client event、endpoint、WebSocket 或 Unity。

The decision selects a dry-run scheduling primitive: it may produce internal evidence but triggers no audio, client event, endpoint, WebSocket message, or Unity behavior.

### D. 红线 / Redlines

本文的红线继续有效：不得把 dry-run、metadata、debug summary 或 planning text 升级为 audio playback、client-visible event、runtime behavior、endpoint、WebSocket schema、provider interface、Unity integration、OPC execution、audio generation/read、real speech、reference audio、`prompt_wav`、voice clone/adaptation/fine-tune、Git binary 或 Walla WEM touch。

The document's redlines remain in force: dry-run evidence, metadata, debug summaries, or planning text must not be upgraded into audio playback, client-visible events, runtime behavior, endpoints, WebSocket schema, provider-interface changes, Unity integration, OPC execution, audio generation/read, real speech, reference audio, `prompt_wav`, voice clone/adaptation/fine-tune, Git binaries, or Walla WEM touch.

### E. 完成标准 / Acceptance Criteria

本文完成标准保持不变：决策边界已记录，follow-up WP 已明确，scope creep 被禁止，且任何进入实现、runtime、client contract 或 audio path 的工作都必须由后续 Owner kickoff / DEC 单独授权。

The acceptance criteria remain unchanged: the decision boundary is recorded, follow-up WPs are identified, scope creep is forbidden, and any work entering implementation, runtime, client contract, or audio paths must be separately authorized by a later Owner kickoff / DEC.

### F. 后续 / Follow-up

真实 runtime playback 仍需未来 DEC，不得由 dry-run 结果自动升级。

Real runtime playback still requires a future DEC and must not be auto-upgraded from dry-run results.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `micro-response runtime scheduling DEC` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `micro-response runtime scheduling DEC`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：DEC 保持 runtime scheduling dry-run / policy-only / metrics-only 路线，不进入 playback、client event 或 live runtime effects。

The stable meaning of this document is that the DEC keeps runtime scheduling on a dry-run, policy-only, metrics-only route without entering playback, client events, or live runtime effects.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续 scheduler primitive 必须证明 dry-run counters 与 side-effect zeros。

The follow-up scheduler primitive must prove dry-run counters and zero side effects.
