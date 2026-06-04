# Doc 90 — JOI Voice AEC No Self Trigger DEC / JOI Voice AEC No Self Trigger DEC

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc file | `Docs/90_JOI_Voice_AEC_No_Self_Trigger_DEC_zh.md` |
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

本文件的目的，是记录 `AEC and no-self-trigger decision` 的稳定治理含义，并在不改变历史技术结论的前提下，使当前读者能先看到成对的中文正文与英文对应段落。

The purpose of this file is to record the stable governance meaning of the AEC and no-self-trigger decision, while letting current readers first see paired Chinese body text and English counterpart paragraphs without changing the historical technical conclusion.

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

# 90_JOI_Voice_AEC_No_Self_Trigger_DEC_zh

> 本文是 `WP-VOICE-DUPLEX-08J-AEC-NO-SELF-TRIGGER-DEC` 的 docs-only DEC。它只决定未来 Main Voice / micro-response 播放后，系统如何避免把 Joi 自己的声音误识别为用户声音；不实现 AEC，不实现 no-self-trigger，不接 runtime，不改 `src/**`、`public/**`、`tests/**`，不新增 endpoint，不改 WebSocket schema，不改 `ServerMessage` / `ClientMessage`，不接 Unity。

## 1. Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/90_JOI_Voice_AEC_No_Self_Trigger_DEC_zh.md` |
| DEC | `DEC-084` |
| WP | `WP-VOICE-DUPLEX-08J-AEC-NO-SELF-TRIGGER-DEC` |
| Status | Operational · DEC · Non-frozen · Docs-only |
| Applicable Base | `d5e3bf8` (`feat(voice): add micro-response mixer policy primitive`) |
| Date | 2026-06-03 (UTC+8) |
| Execution side | Win11 / Codex GPT-5.5 -> HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Implementation scope | None in this WP |
| Frozen impact | None |

## 2. Context

MicroResponseProvider primitive 已完成：它只能从 metadata registry 中选择候选，且所有候选保持 `runtime_enabled=false` / `client_visible=false`。

MicroResponseMixerPolicy primitive 已完成：它只能判断一条 micro-response 在当前上下文中应 `allow` / `suppress` / `delay` / `duck_main` / `cancel_micro_response`，且 `allow` 与 `duck_main` 都不是播放授权。

Doc 57 已定义 AEC / no-self-trigger 的设计问题：Joi 必须能边说边听，但不能把自己的 TTS / micro-response 输出当成用户输入。当前 runtime 仍没有 AEC state、self-echo event、playback reference stream、mixer conflict event 或 no-self-trigger 规则。

因此，micro-response 仍不能默认进入真实播放。08J 只决定下一层 no-self-trigger policy 的边界。

## 3. Problem

未来 Joi 播放 Main Voice 或 micro-response 时，麦克风可能收到 Joi 自己的声音。若系统把这些声音误判为用户输入，会导致：

- 假打断；
- 假用户反馈；
- 重复触发 micro-response；
- Joi 自己和自己对话；
- 状态机误判 `user_speaking`；
- co-laughter / pause-fill / backchannel 递归触发；
- replay / metrics 把输出声误记成输入事件。

这个问题不能靠“相信播放系统不会漏音”解决。Joi 需要一个内部判断层，先区分“可能是真用户输入”与“可能是 Joi 自己的输出回灌”，再允许后续 runtime scheduling 或 client playback 决策接近真实音频。

## 4. Options

### Option A: Joi 输出声音时完全关闭输入监听

Joi 只要在输出 Main Voice 或 micro-response，就关闭或忽略输入监听。

优点：实现简单，能最大限度避免自触发。

缺点：违背 realtime co-presence 目标；用户真正打断时系统会错过；会把 full-duplex 降级成严格 turn-based；也无法支持用户短反馈、共笑、自然插话。

Decision status: rejected as final architecture. It may remain an emergency fallback in later runtime scheduling, but not the primary design.

### Option B: 完全依赖客户端 / OS / WebRTC / Unity 层 AEC

把 AEC 交给客户端、操作系统、WebRTC 或 Unity audio pipeline，server/runtime 只相信客户端报告。

优点：真实 DSP / AEC 更适合在音频前端处理；未来可复用成熟平台能力。

缺点：当前没有客户端 AEC contract；AEC 可用性、质量和设备差异不可假设；即使 AEC 存在，runtime 仍需要 no-self-trigger 判断来避免递归 micro-response 和错误 interruption commit。

Decision status: deferred as a future dependency, not sufficient by itself.

### Option C: 先实现 internal no-self-trigger policy primitive

先建立一个内部 policy primitive，基于 playback timing、output channel、last output asset id、risk labels、candidate transcript hash、AEC availability 和 client AEC status 等低维 metadata，输出：

- `allow_user_input`
- `suppress_as_self_echo`
- `require_confirmation`
- `delay_decision`

该 primitive 不处理真实音频，不做 DSP / AEC，不改 WebSocket，不接 Unity，只返回“这段输入是否可能是 Joi 自己声音”的判断。

优点：先把安全判断边界建清楚；与 08I mixer policy 互补；不需要真实音频，不触 runtime contract；未来可以被测试和扩展。

缺点：它不是真实 AEC，不能消除声学回声；只能做 policy-level guard。

Decision status: accepted.

### Option D: 直接实现 runtime AEC / client audio loopback / WebRTC AEC

现在直接接真实音频回路、客户端 loopback、WebRTC AEC 或 Unity AEC。

优点：最接近真实全双工体验。

缺点：越过本 WP 边界；会触及 client audio contract、WebSocket / endpoint、runtime scheduling、真实音频处理、Unity、可能的设备权限和数据治理。

Decision status: rejected for this stage.

## 5. Decision

DEC-084 accepts **Option C: internal no-self-trigger policy primitive first, no AEC implementation**.

未来方向：

1. 在 Owner 显式 kickoff 后，可实现一个 internal-only no-self-trigger policy primitive。
2. 它只接收低维 metadata，不读取音频，不处理音频，不接麦克风，不接输出设备。
3. 它输出 `allow_user_input` / `suppress_as_self_echo` / `require_confirmation` / `delay_decision` 等内部判断。
4. 它不关闭麦克风，不删除用户输入，不提交 interruption，不触发 playback，也不修改 runtime contract。
5. 任何真实音频输入/输出处理、client AEC、WebRTC、Unity、endpoint 或 WebSocket 改动都必须后续 DEC。

Immediate impact: none. Current runtime behavior remains unchanged.

## 6. Future Policy Sketch

以下 shape 是设计草案，不在本 WP 实现：

```ts
type NoSelfTriggerAction =
  | "allow_user_input"
  | "suppress_as_self_echo"
  | "require_confirmation"
  | "delay_decision";

type NoSelfTriggerContext = {
  input_event_time_ms: number;
  output_active: boolean;
  last_output_channel: "main_voice" | "micro_response" | "unknown" | null;
  last_output_asset_id: string | null;
  last_output_started_at_ms: number | null;
  last_output_ended_at_ms: number | null;
  playback_gain: number | null;
  self_echo_risk: "low" | "medium_low" | "medium" | "high" | "unknown";
  vad_risk: "low" | "medium_low" | "medium" | "high" | "unknown";
  aec_available: boolean;
  client_aec_status: "active" | "unavailable" | "unknown";
  candidate_transcript_hash: string | null;
  micro_response_recently_played: boolean;
};

type NoSelfTriggerDecision = {
  action: NoSelfTriggerAction;
  reason: string;
  confidence: number;
  suppression_window_ms: number;
  telemetry_labels: readonly string[];
};

declare function evaluateNoSelfTriggerPolicy(context: NoSelfTriggerContext): NoSelfTriggerDecision;
```

设计说明：

- `candidate_transcript_hash` 只能是 redaction-safe hash，不是原文 transcript。
- `last_output_asset_id` 是 metadata correlation，不是音频读取许可。
- `suppression_window_ms` 是 policy window，不是删除输入或关闭麦克风。
- `confidence` 必须是 policy confidence，不得伪装成 DSP / AEC 置信度。

## 7. Default Safety Decision

默认安全姿态：

- 在没有 AEC / no-self-trigger 前，不允许 micro-response 默认进入真实播放。
- 如果输出刚刚发生，输入又很短、很像 micro-response，应默认 `suppress_as_self_echo` 或 `require_confirmation`。
- 如果 Main Voice 正在播放，用户输入判断必须更保守，不能从 speech onset 直接 commit interruption。
- micro-response 刚播放后的短输入默认进入 self-echo guard，禁止直接触发下一条 micro-response。
- `self_echo_risk=high` 或 `vad_risk=high` 的 asset 不得默认播放。
- `aec_available=false` 且输出 active 时，禁止把短反馈 / laughter / micro-response trigger 当成 confirmed user input。
- no-self-trigger policy 只做判断，不等于真实 AEC。

允许真实用户输入的最低条件，未来也必须基于多信号确认：输出时序、AEC 状态、ASR/输入 evidence、风险标签、以及与 Joi 当前输出的相似度或相关性。单一 VAD onset 不足以确认。

## 8. Relationship With 08I

08I mixer policy 负责：“这句 micro-response 现在能不能说、要不要等、是否需要 duck_main policy metadata。”

08J no-self-trigger policy 负责：“如果 Joi 说了，后续输入不要把 Joi 自己当成用户。”

两者都是 internal policy primitive 前置层：

- 08I 不播放音频；
- 08J 不处理音频；
- 08I 的 `allow` 不等于播放；
- 08J 的 `allow_user_input` 不等于 interruption commit；
- 两者都不改 WebSocket / endpoint / Unity / runtime playback；
- 真正 runtime scheduling、client-visible playback、AEC / no-self-trigger integration 仍需后续 DEC。

## 9. Contract / Provider / Runtime Impact

Immediate impact: none.

本 DEC 不新增 endpoint；不改 WebSocket schema；不改 `ServerMessage` / `ClientMessage`；不新增 AEC event；不新增 self-echo event；不改 `StreamingTTSProvider`；不改 `CosyVoiceTtsProvider`；不接 Unity；不改 Debug Console；不改 runtime behavior；不读取 audio binary；不访问 `/data/joi-voice-lab/**`。

未来若要把 no-self-trigger decision 放入 runtime scheduling、input classification、client AEC status、Unity audio pipeline 或 WebRTC AEC，必须另开 DEC / implementation WP。

## 10. Redlines

DEC-084 locks these redlines:

- no-self-trigger decision 不等于关闭麦克风。
- no-self-trigger policy 不等于 DSP AEC。
- `suppress_as_self_echo` 不等于删除用户输入。
- `require_confirmation` 不等于 interruption commit。
- `allow_user_input` 不等于用户输入已经可信。
- 任何真实音频输入/输出处理必须后续 DEC。
- 任何 WebSocket / Unity / endpoint 改动必须后续 DEC。
- 任何 client AEC / OS AEC / WebRTC AEC / loopback reference / playback reference stream 必须后续 DEC。
- 本 WP 不改 `src/**` / `public/**` / `tests/**`。
- 本 WP 不实现 AEC、不实现 no-self-trigger、不接 runtime、不实现 playback、不实现 mixer runtime。
- 本 WP 不触 OPC、不 inference、不 audio generation、不读取 audio binary、不访问 `/data/joi-voice-lab/**`、不下载模型、不 Docker/NVIDIA NIM、不使用 real speech / reference audio / `prompt_wav`、不做 clone/adaptation/fine-tune。

## 11. Follow-up Gates

Required future gates:

1. `WP-VOICE-DUPLEX-08K-NO-SELF-TRIGGER-POLICY-PRIMITIVE-IMPLEMENT` - implement internal policy primitive only, no audio processing.
2. Runtime scheduling DEC - decide when 08I / 08K policy decisions may affect runtime behavior.
3. Client audio / AEC contract DEC - decide whether client reports AEC state, playback reference, or echo-risk metadata.
4. Unity playback / AEC DEC - decide Unity audio lane, mixer, and AEC/no-self-trigger presentation behavior.
5. WebRTC / OS AEC spike - only if needed and only after explicit authorization.
6. Mixer / ducking runtime implementation - decide how `duck_main` becomes actual gain behavior, if ever.
7. Client-visible playback contract - decide WebSocket / artifact / audio playback surface for micro-response.

None of these gates is authorized by this DEC.

## 12. Acceptance Criteria

This WP is complete when:

- `Docs/90_JOI_Voice_AEC_No_Self_Trigger_DEC_zh.md` exists;
- `DECISION_LOG.md` appends `DEC-084`;
- `Docs/DOC_MANIFEST.json` parses and lists Doc 90 once;
- `CHANGELOG.md` and `WORKING_ON.md` record the docs-only landing;
- there is no `src/**`, `public/**`, or `tests/**` diff;
- there is no endpoint/schema/provider/runtime/client behavior change;
- no audio is generated or read;
- Walla WEM remains untouched.

## 13. Non-claims

This DEC does not claim JOI has AEC, no-self-trigger runtime integration, audio loopback, playback reference stream, client AEC status, Unity AEC, WebRTC AEC, microphone suppression, client-visible micro-response playback, or runtime scheduling.

It only selects the next safe boundary: internal no-self-trigger policy primitive first.

## Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本文的双语格式覆盖。它不改变本文的 DEC 编号、decision status、technical conclusion、redlines、baseline、validation result 或 follow-up WP。

This addendum repairs bilingual format coverage only. It does not change this document's DEC number, decision status, technical conclusion, redlines, baseline, validation result, or follow-up WP.

### A. 问题 / Problem

DEC-084 的问题是如何防止 JOI 自己的输出声音被再次当作用户输入触发响应。

DEC-084 asks how JOI should prevent its own output audio from being re-ingested as user input and triggering responses.

### B. 选项 / Options

本文原有 Options section 仍为权威记录；本附录不新增候选路线。Options 的治理含义是比较保守保留、内部抽象/metadata-only 路线、以及 endpoint / WebSocket / playback 等高风险路线，并明确哪些路线被接受、延后或拒绝。

The original Options section remains the authoritative record; this addendum adds no new candidate route. The governance meaning of the options is to compare conservative retention, internal-abstraction or metadata-only paths, and higher-risk endpoint / WebSocket / playback paths, then state which path is accepted, deferred, or rejected.

### C. 决策 / Decision

决策保留 AEC / no-self-trigger 作为 future safety layer，但当前不启用 mic、ASR、AEC、DSP、sensor capture 或 real audio ingestion。

The decision reserves AEC / no-self-trigger as a future safety layer, but enables no microphone, ASR, AEC, DSP, sensor capture, or real-audio ingestion now.

### D. 红线 / Redlines

本文的红线继续有效：不得把 dry-run、metadata、debug summary 或 planning text 升级为 audio playback、client-visible event、runtime behavior、endpoint、WebSocket schema、provider interface、Unity integration、OPC execution、audio generation/read、real speech、reference audio、`prompt_wav`、voice clone/adaptation/fine-tune、Git binary 或 Walla WEM touch。

The document's redlines remain in force: dry-run evidence, metadata, debug summaries, or planning text must not be upgraded into audio playback, client-visible events, runtime behavior, endpoints, WebSocket schema, provider-interface changes, Unity integration, OPC execution, audio generation/read, real speech, reference audio, `prompt_wav`, voice clone/adaptation/fine-tune, Git binaries, or Walla WEM touch.

### E. 完成标准 / Acceptance Criteria

本文完成标准保持不变：决策边界已记录，follow-up WP 已明确，scope creep 被禁止，且任何进入实现、runtime、client contract 或 audio path 的工作都必须由后续 Owner kickoff / DEC 单独授权。

The acceptance criteria remain unchanged: the decision boundary is recorded, follow-up WPs are identified, scope creep is forbidden, and any work entering implementation, runtime, client contract, or audio paths must be separately authorized by a later Owner kickoff / DEC.

### F. 后续 / Follow-up

后续任何真实 capture 或 self-trigger policy implementation 都必须单独授权。

Any future real capture or self-trigger policy implementation must be authorized separately.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `AEC / no-self-trigger DEC` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `AEC / no-self-trigger DEC`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：DEC 只允许 internal no-self-trigger policy primitive；真正 AEC、audio processing、microphone/ASR/VAD 与 runtime playback 都未授权。

The stable meaning of this document is that the DEC allows only an internal no-self-trigger policy primitive; real AEC, audio processing, microphone/ASR/VAD, and runtime playback are not authorized.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续 implementation 必须把 policy 与 DSP AEC 明确分离。

Follow-up implementation must keep policy clearly separate from DSP AEC.
