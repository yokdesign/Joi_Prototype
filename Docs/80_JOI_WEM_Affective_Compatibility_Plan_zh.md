# Doc 80 — JOI WEM Affective Compatibility Plan / JOI WEM 情感兼容计划

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc file | `Docs/80_JOI_WEM_Affective_Compatibility_Plan_zh.md` |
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

本文件的目的，是记录 `WEM affective compatibility plan` 的稳定治理含义，并在不改变历史技术结论的前提下，使当前读者能先看到成对的中文正文与英文对应段落。

The purpose of this file is to record the stable governance meaning of the WEM affective compatibility plan, while letting current readers first see paired Chinese body text and English counterpart paragraphs without changing the historical technical conclusion.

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

# Doc 80 — JOI / WEM Affective Compatibility Plan
# Doc 80 — JOI / WEM 情感架构兼容性计划

---

## 0. 文档状态 / Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| File | `Docs/80_JOI_WEM_Affective_Compatibility_Plan_zh.md` |
| WP | `WP-AFFECT-WEM-COMPATIBILITY-PLAN-01` |
| Status | Operational · Compatibility Plan · Docs-only · Non-frozen · NOT implementation approval |
| Date | 2026-06-02 |
| Baseline | HEAD `80468aa` |
| Trigger | Owner authorized reading the Walla WEM report and asked for comparison with the current JOI architecture plus a recommendation. |
| Scope | Record how the WEM-style affective architecture should be interpreted against the current JOI / HIMO Core Runtime architecture, and define the next safe work package boundary. |
| Does NOT | modify `src/**`, `public/**`, `tests/**`, `tools/**`, `scripts/**`, frozen `Docs/00_*` through `Docs/26_*`, `DECISION_LOG.md`, runtime config, provider contracts, WebSocket schema, or Unity-facing contracts. |
| Does NOT | authorize OPC work, model download, inference, audio generation, API calls, vendor keys, real user data collection, microphone/camera access, WEM model training, MoE, or runtime integration. |
| Source handling | The Walla WEM report remains an Owner-domain external/local artifact. This document does not stage, delete, rename, move, or promote that report into source-of-truth. |

本文件是对 Walla WEM 风格情感架构的兼容性计划，而不是新的情绪权威文档。JOI 当前的 canonical authority 仍然由 `Docs/04_Emotion_Authority.md`、`Docs/37_HIMO_Affective_Runtime_Architecture_vNext.md`、`Docs/39_HIMO_Data_Governance_and_Collection_Readiness.md`、`Docs/40_Layer_1_AffectiveSignalSnapshot_Design_Memo.md`、`Docs/11_Safety_Boundary.md`、`Docs/17_ModelRouter_ProviderRegistry_Spec.md` 与 DECISION_LOG 中已生效的 DEC 共同约束。

This document is a compatibility plan for WEM-style affective architecture, not a new emotion-authority document. Current JOI authority remains governed by the existing canonical and operational documents plus active DEC records.

---

## 1. Executive Conclusion / 结论

**Recommendation:** absorb WEM as a vocabulary and compatibility reference, not as a replacement architecture and not as a runtime controller.

**建议：**吸收 WEM 的分层语言与工程约束，但不要把 WEM 作为替代架构，也不要把它实现成新的 runtime controller。

WEM 的 useful signal is the same one already visible in JOI architecture: fast low-dimensional affective signals should be separated from slower semantic reasoning and from final product rendering. This is already present in JOI as:

- `Emotion Authority` three-layer affective structure (`Docs/04`).
- HIMO Core Runtime vNext five-layer model (`Docs/37`).
- `AffectiveSignalSnapshot` low-dimensional, internal-only, non-classifier contract (`Docs/40`).
- Local-before-remote / provider-neutral routing discipline (`Docs/15`, `Docs/17`).
- Data-governed prohibition on real multimodal collection before readiness gates (`Docs/39`).

因此，WEM 不是一个需要推翻现有架构的理由。它更像一份外部对照材料，帮助我们确认：JOI 已经走在“signal → policy state → safety/memory mediation → expression intent → renderer”的正确方向上。

---

## 2. Architecture Mapping / 架构对位

| WEM concept | JOI / HIMO current counterpart | Compatibility judgement | Required boundary |
| --- | --- | --- | --- |
| Affective Processing Engine | Doc 37 Layer 1; Doc 40 `AffectiveSignalSnapshot`; Local Zero-Token signal layer | Compatible as a low-dimensional signal source | Must stay internal-only, low-confidence, non-classifier, D0/D1/D2 only in v1 |
| Valence / Arousal vector | Possible future bounded signal bucket inside Layer 1 | Useful only as advisory signal vocabulary | Must not become a user diagnosis, memory profile, or direct renderer driver |
| Cognitive-Feeling Fusion Layer | Doc 04 Emotion Authority; Doc 37 Layer 2 Feeling / Policy State; MemoryUseModeResolver path | Already structurally aligned | Must remain governed by safety/memory rules; no new psychological-state authority |
| Multimodal Emotion Renderer | JOI product renderer, avatar, TTS prosody, debug console surface | Product-layer concern, not HIMO Core Runtime authority | Runtime may emit expression intent; renderer decides presentation downstream |
| Fast Track / Slow Track | Local signal layer + orchestrator/provider routing + existing timing/presence discipline | Compatible | Fast track may only emit low-risk advisory signals before full semantic generation |
| MoE multimodal fusion | No current JOI implementation | Defer | Requires real multimodal data, model training, governance gates, and owner DEC |
| Disentangled personality subnetworks | No current JOI implementation | Reject for now | Conflicts with provider-neutral runtime and would couple persona to model internals |
| Direct TTS/Unity emotion control | Not allowed as runtime authority | Defer / route through expression intent only | Any voice prosody control touches voice governance and DEC-079 style runtime gates |

---

## 3. What Should Be Adopted / 可吸收内容

### 3.1 三层分离语言 / Three-layer separation language

WEM 的“raw affective signal / interpreted feeling state / external emotion rendering”三层语言可以作为解释 JOI 现有架构的辅助词汇。它不替代 Doc 04 的 Emotion Authority，但可以帮助 future WPs 更清楚地避免“识别即表达”的错误。

### 3.2 Fast-track advisory signal discipline

WEM 的 fast-track idea 与 JOI 的 local-first、low-latency presence 目标兼容。可吸收的部分是：fast track 只能输出低风险、低维、可审计、可关闭的 signal bucket。它不能输出“用户正在抑郁 / 用户就是愤怒 / 用户需要某种治疗性回应”这类心理或医学主张。

### 3.3 Bounded V/A vocabulary

Valence / Arousal 可作为未来 Layer 1 的 bounded vocabulary，但只能以 advisory bucket 形式出现，例如 `valenceBucket = low|neutral|warm`、`arousalBucket = low|steady|elevated`。它不能直接决定 JOI 的表情、声音、记忆使用或安全边界。

### 3.4 Expression intent before renderer

WEM 的 renderer idea 应被降级为 JOI product-layer renderer concern。HIMO Core Runtime 若要受益，只能先产出结构化 `expressionIntent`，再由 JOI 产品层决定 voice style、pause、gaze、micro-expression、debug UI 表达。

---

## 4. What Must Not Be Adopted Now / 现在不应吸收内容

- 不引入 WEM 作为新的 runtime authority。
- 不让 V/A 向量直接驱动 avatar、TTS prosody、memory surfacing 或 safety boundary。
- 不新增 microphone / camera / gaze / face / posture / proximity collection。
- 不训练 VAD / CNN / RNN / MoE / personality subnetworks。
- 不把 WEM-derived affect 写入 persistent memory、Google Drive mirror、GitHub committed fixtures 或 overseas VPS 持久化路径。
- 不把 WEM 报告本体纳入 source-of-truth，除非 Owner 另行发起 governance commit。
- 不修改 `EmotionAuthority`、`ModelRouter`、provider registry、WebSocket envelope、Unity-facing contracts 或 voice runtime contract。

---

## 5. Governance Assessment / 治理判断

### 5.1 DEC requirement

This Doc 80 landing itself does **not** require a DEC: it is docs-only, compatibility-only, and makes no runtime change.

以下动作一旦被提出，必须新开 DEC 或进入已存在 DEC 的 phase-gated implementation path：

- 接入真实用户文本以外的任何真实 multimodal signal。
- 接入 mic/camera/prosody/visual/proximity/gaze/posture signal。
- 将 affective signal 写入 persistent memory 或 telemetry store。
- 使用 WEM signal 调整 TTS prosody、voice identity、avatar 表情或 roadshow output。
- 使用 cloud provider 处理 affective / voice / multimodal signal。
- 训练或部署任何 WEM-like affect model、MoE、VAD classifier、personality subnet。

### 5.2 Voice governance relationship

WEM 本身不是 voice identity governance。它只有在影响 TTS prosody、voice route、canonical voice behavior、voice benchmark text, 或 realtime voice provider 时，才进入 voice governance 范围。

Current voice priority remains DEC-079: integrate the locked CosyVoice canonical voice through Phase B then Phase A. WEM must not displace the GAP-07 / voice baseline track.

### 5.3 Data governance relationship

Doc 39 remains controlling. Any real affective, relational, prosodic, visual, or biometric signal must pass Doc 39 readiness gates before implementation. This Doc 80 provides no exception.

---

## 6. Recommended Next Work / 推荐后续工作

### Primary next WP / 主线

`WP-VOICE-RT-P-A1-OPC-INFERENCE-SERVICE-IMPLEMENT`

Reason: GAP-07 / Chinese emotional TTS remains the active product bottleneck. DEC-079 already defines Phase A as the realtime OPC inference route after Phase B canned playback. Voice integration should remain the next practical runtime path.

### Secondary parallel WP / 并行支线

`WP-AFFECT-WEM-TERMINOLOGY-MAP-01`

Suggested scope:

- docs-only;
- no runtime;
- no sensor;
- no OPC;
- no model download;
- no inference;
- no API call;
- no real user data;
- no Walla report file handling;
- no frozen doc edits unless Owner explicitly authorizes.

Expected output:

- a mapping table from WEM terms to JOI/HIMO terms;
- a glossary for `signal`, `policy state`, `expression intent`, `renderer`, `V/A bucket`, and `confidence`;
- a list of phrases that must not appear in future docs, such as diagnostic emotion claims or personality-state claims;
- explicit DEC triggers for any future implementation.

### Optional later WP / 后续可选

`WP-AFFECT-LAYER1-SYNTHETIC-VA-BUCKET-PLAN-01`

This would be a test/design-only plan for synthetic fixtures representing bounded V/A buckets. It must use synthetic-only examples and must not read real text, audio, video, or personal history.

---

## 7. Go / No-Go Matrix

| Candidate action | Status | Reason |
| --- | --- | --- |
| Use WEM as comparison vocabulary | GO | Compatible with Docs 04 / 37 / 40 |
| Add docs-only terminology map | GO | Low risk, clarifies boundaries |
| Add synthetic-only V/A bucket fixtures plan | CONDITIONAL GO | Requires narrow scope and no real data |
| Feed real prosody into Layer 1 | NO-GO now | Requires Doc 39 gates + DEC |
| Feed camera/visual signal into Layer 1 | NO-GO now | Highest governance burden |
| Use MoE / personality subnetworks | NO-GO now | Data-heavy, provider-coupled, not needed |
| Use WEM output to drive TTS/Unity directly | NO-GO now | Violates authority boundaries |
| Replace Emotion Authority with WEM controller | NO-GO | Duplicates and confuses canonical authority |

---

## 8. Non-claims / 非主张

This document does not claim:

- WEM is implemented in JOI.
- WEM is source-of-truth for JOI.
- The Walla WEM report is authoritative.
- JOI has a real VAD / emotion classifier.
- JOI collects real multimodal signals.
- JOI can infer user mental state.
- JOI can diagnose user emotion or health.
- JOI has approved voice prosody control from affect signals.
- JOI has approved any new vendor, API, model, data collection, training, or runtime integration.

---

## 9. Final Recommendation / 最终建议

Keep WEM as a compatibility reference and vocabulary source. Do not implement it as a separate controller. Continue the voice runtime path as the primary next work because it is the active GAP-07 mitigation. If Owner wants to keep the WEM thread alive, open `WP-AFFECT-WEM-TERMINOLOGY-MAP-01` as a docs-only companion WP before any code, tests, sensors, models, or runtime changes.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `WEM affective compatibility plan` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `WEM affective compatibility plan`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：WEM 只作为 compatibility vocabulary / comparison reference，不成为 JOI runtime authority，不读取 Walla report，不接 sensor、model、TTS prosody 或 Unity expression path。

The stable meaning of this document is that WEM remains only compatibility vocabulary and a comparison reference; it does not become JOI runtime authority and does not connect to the Walla report, sensors, models, TTS prosody, or Unity expression paths.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续若要推进 affect terminology 或 synthetic V/A bucket，只能以独立 docs-only 或 synthetic-only WP 启动。

Any future affect terminology or synthetic V/A-bucket work must start as a separate docs-only or synthetic-only WP.
