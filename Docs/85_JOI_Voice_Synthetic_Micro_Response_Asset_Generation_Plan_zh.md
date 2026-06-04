# Doc 85 — JOI Voice Synthetic Micro-response Asset Generation Plan / JOI Voice 合成 Micro-response Asset 生成计划

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc file | `Docs/85_JOI_Voice_Synthetic_Micro_Response_Asset_Generation_Plan_zh.md` |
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

本文件的目的，是记录 `synthetic micro-response asset generation plan` 的稳定治理含义，并在不改变历史技术结论的前提下，使当前读者能先看到成对的中文正文与英文对应段落。

The purpose of this file is to record the stable governance meaning of the synthetic micro-response asset generation plan, while letting current readers first see paired Chinese body text and English counterpart paragraphs without changing the historical technical conclusion.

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

# 主阅读说明 / 85_JOI_Voice_Synthetic_Micro_Response_Asset_Generation_Plan_zh

> 本文是 `WP-VOICE-DUPLEX-08B-SYNTHETIC-MICRO-RESPONSE-ASSET-GENERATION-PLAN` 的 docs-only generation plan。它只规划 JOI 第一声 / 微反应资产的合成策略、metadata、评估与后续 DEC gate；不生成音频，不执行 OPC，不接 runtime，不改 schema，不接 Unity。
>
> This is a docs-only generation plan for `WP-VOICE-DUPLEX-08B-SYNTHETIC-MICRO-RESPONSE-ASSET-GENERATION-PLAN`. It plans synthetic micro-response asset generation strategy, metadata, evaluation, and follow-up gates only. It generates no audio, runs no OPC work, wires no runtime, changes no schema, and connects no Unity surface.

## 主阅读路径双语修复 / Main Reading Path Bilingual Repair (2026-06-04)

### 目的 / Purpose

本文规划 synthetic-only micro-response asset generation，用于在 Main Voice runtime path 之前评估短句 first-sound / acknowledgement / presence assets。它是 asset/eval planning，不是 runtime playback plan。

This document plans synthetic-only micro-response asset generation to evaluate short first-sound / acknowledgement / presence assets before the Main Voice runtime path. It is asset/eval planning, not a runtime playback plan.

### 范围 / Scope

范围包括 asset categories、candidate first batch、metadata schema、generation strategy、latency targets、safety rules、runtime relationship、evaluation plan、follow-up WPs 与 acceptance criteria。

The scope includes asset categories, candidate first batch, metadata schema, generation strategy, latency targets, safety rules, runtime relationship, evaluation plan, follow-up WPs, and acceptance criteria.

### 建议 / Recommendation

建议先在 OPC/local synthetic-only 环境生成和评估资产，Git 只记录 metadata、hash、duration、risk labels 与 MTR evidence，不提交 audio binary、raw metrics 或 OPC logs。

The recommendation is to generate and evaluate assets first in an OPC/local synthetic-only environment, while Git records only metadata, hashes, durations, risk labels, and MTR evidence, not audio binaries, raw metrics, or OPC logs.

### 红线 / Redlines

本文不授权 runtime micro-response、client-visible playback、mixer、ducking、AEC、no-self-trigger、endpoint、WebSocket schema、Unity、real speech、reference audio、`prompt_wav`、voice clone、fine-tune、NIM、Docker 或 model download。

This document authorizes no runtime micro-response, client-visible playback, mixer, ducking, AEC, no-self-trigger, endpoint, WebSocket schema, Unity, real speech, reference audio, `prompt_wav`, voice clone, fine-tune, NIM, Docker, or model download.

### 验收 / Validation

验收标准是 generated assets 有 metadata、duration、hash、RTF、subjective fit note、self-echo risk、safety label 与 future registry suitability；audio 本体保持 repo 外。

The acceptance criteria are that generated assets have metadata, duration, hash, RTF, subjective fit note, self-echo risk, safety label, and future registry suitability; the audio itself stays outside the repository.

### 后续 WP / Next WP

后续进入 asset eval record、registry DEC、metadata registry landing、provider primitive、mixer/ducking DEC 与 AEC/no-self-trigger DEC。

Follow-up work proceeds through asset eval records, registry DEC, metadata registry landing, provider primitive, mixer/ducking DEC, and AEC/no-self-trigger DEC.

## 文档状态 / 1. Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/85_JOI_Voice_Synthetic_Micro_Response_Asset_Generation_Plan_zh.md` |
| WP | `WP-VOICE-DUPLEX-08B-SYNTHETIC-MICRO-RESPONSE-ASSET-GENERATION-PLAN` |
| Status | Operational · Synthetic Micro-response Asset Generation Plan · Non-frozen · Docs-only |
| Applicable Base | `eee58f2` (`feat(voice): wrap main voice artifacts in lifecycle`) |
| Date | 2026-06-02 (UTC+8) |
| Execution side | Win11 / Codex GPT-5.5 → HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Scope | Plan only; no generation, no runtime, no schema |
| Frozen impact | None |

## 目的 / 2. Purpose

本 WP 的目标，是把 JOI 的“第一声在场感”拆成一个可治理、可评估、可延迟优化的 synthetic micro-response asset 计划。它服务的是用户刚刚停顿、犹豫、轻声确认、或者系统还在准备正式主声道回答时，JOI 能快速给出一个低语义承诺、低侵入度、低风险的短促反馈。

This WP turns JOI's first audible presence cue into a governable and evaluable synthetic asset plan. It targets the first low-commitment cue before, around, or during preparation of the formal Main Voice answer.

Micro-response asset-first 当前比 client-visible streaming 更优先，原因是：

- A3 artifact route 已经能承载 Main Voice 正式回答，A5B 也已把 artifact result 包装进 internal lifecycle；当前瓶颈不是“主声道无法出声”，而是“正式回答前的主观等待感”。
- Client-visible streaming 需要 WebSocket / `ServerMessage` / `ClientMessage` / provider interface / playback buffer / Debug Console observer / Unity playback 等合同决策；DEC-080 已明确 defer client schema。
- Micro-response asset-first 可以在不改变现有 schema、不新增 endpoint、不改 provider interface 的前提下，先把候选资产、安全标签、延迟目标、评估方法准备好。
- 预渲染 synthetic asset 比临场 TTS 更容易 QA：时长、音量、语义承诺、亲密度、self-echo 风险和禁用场景都可以逐项审查。

本计划解决的是“第一声在场感”，不是 Main Voice 正式回答。`我在`、`嗯`、短暂停顿、轻呼吸、低强度轻笑等资产不能替代 LLM 回复、不能写 memory、不能给建议、不能承诺治疗或现实行动。它们只表达“JOI 正在这里、正在听、正在准备回应”。

This plan addresses first-presence feedback, not the formal Main Voice answer. It must not become a hidden second dialogue model or a shortcut around safety, memory, or turn-taking governance.

本 WP 只做 generation plan，不生成资产，因为音频生成会触发单独的模型、license、voice identity、输出存储、听感评估、自回声风险和 Git binary 管理问题。任何实际音频生成都必须进入后续独立 WP，并继续遵守 synthetic-only、no real voice、no reference audio、no `prompt_wav`、no clone、no fine-tune 的红线。

## 主阅读说明 / 3. Current Runtime Relationship

当前 Main Voice 主声道链路已经完成：

- A1：OPC CosyVoice3 resident HTTP service。
- A2：HIMO-side `CosyVoiceTtsProvider`。
- A3：Main Voice artifact transport over existing `/audio/tts-audio/...` route。
- A4：Duplex TTS wiring plan。
- A4B / DEC-080：internal chunk abstraction first，defer client schema。
- A4C：Internal streaming audio lifecycle plan。
- A4D：Internal streaming audio lifecycle implementation。
- A5：Internal streaming audio pipeline wiring plan。
- A5B：Internal lifecycle artifact wrapper implementation。

本 WP 不改变这些链路。Micro-response asset-first 与 Main Voice 的关系是“未来平行输出 lane 的资产准备”，不是把 Main Voice artifact route 改造成微反应播放器，也不是把 `tts_chunk` 扩展成音频 chunk。

Micro-response future provider、registry、mixer / ducking、AEC / no-self-trigger、Unity playback 都需要后续 DEC 或明确 Owner implementation kickoff。本 WP 只为这些后续工作准备资产生成边界和评估入口。

## 资产类别 / 4. Asset Categories

第一批 synthetic-only micro-response assets 应该小而闭合，覆盖“第一声在场感”需要的常见低风险场景。所有文本短句都必须以普通话自然、柔和、低强度为目标；所有非语言资产都必须避免被误识别成用户语音或触发 VAD。

| Category | 中文说明 | Candidate labels | Use cases | Safety posture |
| --- | --- | --- | --- | --- |
| `acknowledgement` | 简短确认 | `嗯` / `嗯嗯` / `我在` | 用户短停顿、表达仍在继续、JOI 需要显示听见了 | 低语义承诺，不抢话，不建议，不触发 memory |
| `listening` | 继续倾听 | `我听着` / `你慢慢说` | 用户需要慢一点、犹豫、组织语言 | 低压力，不催促，不替用户总结 |
| `soft_concern` | 柔和关切 | `嗯……我知道` / `先别急` | 轻微脆弱、焦虑、语速快 | 不暗示治疗承诺，不强化依赖 |
| `pause_fill` | 思考填充 | `等一下` / `我想一下` | LLM / TTS / 工具等待，避免空白太久 | 不假装已经知道答案，不遮蔽用户继续说话 |
| `gentle_laughter` | 很轻的正向笑意 | `轻笑` / `很轻的笑意` | 用户明显正向、玩笑、轻松语境 | 只在低风险正向语境；禁止嘲笑、暧昧、痛苦语境 |
| `breath_presence` | 非语言在场声 | `轻呼吸` / `停顿感` / `非语言在场声` | silent presence、自然转场、柔和等待 | 极短、低音量、不可循环，降低 VAD/self-echo 风险 |
| `boundary_safe_neutral` | 安全中性反馈 | `嗯` / `我听见了` / `先停一下也可以` | 高不确定或安全边界附近的低承诺回应 | 情绪中性、不过度安抚、不承诺外部行动 |

第一批不建议超过 20 条候选。每条资产都应有明确的 trigger / suppression context，避免同一类资产在所有情境中泛化播放。

## 首批候选 / 5. Candidate First Batch

| Asset ID | Category | Text / cue | Duration target | Notes |
| --- | --- | --- | --- | --- |
| `ack_zh_soft_001` | acknowledgement | `嗯` | 250-450 ms | 最短确认，低语义承诺 |
| `ack_zh_soft_002` | acknowledgement | `嗯嗯` | 350-650 ms | 比 `嗯` 稍暖，但避免撒娇化 |
| `presence_zh_soft_001` | acknowledgement | `我在` | 500-850 ms | 第一声在场感核心候选 |
| `listen_zh_soft_001` | listening | `我听着` | 650-950 ms | 用户继续表达时使用 |
| `listen_zh_soft_002` | listening | `你慢慢说` | 750-1100 ms | 低压力，不催促 |
| `concern_zh_soft_001` | soft_concern | `嗯……我知道` | 800-1200 ms | 只用于低风险轻微关切 |
| `concern_zh_soft_002` | soft_concern | `先别急` | 600-950 ms | 避免命令感，需柔和语调 |
| `pause_zh_soft_001` | pause_fill | `等一下` | 550-850 ms | 系统等待填充，不抢用户话 |
| `pause_zh_soft_002` | pause_fill | `我想一下` | 750-1150 ms | 思考桥接，不暗示已完成判断 |
| `laugh_soft_001` | gentle_laughter | nonverbal short soft laugh | 300-700 ms | 仅正向玩笑语境 |
| `breath_soft_001` | breath_presence | soft inhale | 250-600 ms | 非语言，低音量 |
| `breath_soft_002` | breath_presence | quiet exhale | 250-600 ms | 非语言，低音量 |
| `neutral_zh_safe_001` | boundary_safe_neutral | `我听见了` | 650-1000 ms | 安全中性，避免过度承诺 |
| `neutral_zh_safe_002` | boundary_safe_neutral | `先停一下也可以` | 900-1200 ms | 用于降速和边界安全 |

这些只是计划候选。本文不生成音频，也不确认任何候选可用。

## 资产元数据 schema / 6. Asset Metadata Schema

未来每个音频资产必须配套 metadata。Metadata 可在 redaction / manifest review 后进入 Git；音频本体不得进入 Git。建议 schema 如下：

```json
{
  "asset_id": "presence_zh_soft_001",
  "category": "acknowledgement",
  "text_label": "我在",
  "vocal_type": "spoken_phrase",
  "emotion_tag": "soft_presence",
  "intensity": "low",
  "duration_ms_target": 750,
  "language": "zh-CN",
  "speaker_profile": "joi_canonical_synthetic_soft_v1_candidate",
  "safety_label": "low_semantic_commitment",
  "trigger_context": ["short_user_pause", "system_preparing_main_voice"],
  "suppression_context": ["user_distress_high", "main_voice_playing_without_mixer", "aec_self_echo_risk_high"],
  "self_echo_risk": "medium",
  "recommended_gain": -8,
  "ducking_need": "none_until_mixer_dec",
  "file_format": "wav_pcm16",
  "sample_rate": 24000,
  "sha256": "TBD_AFTER_GENERATION",
  "generated_by": "TBD_AFTER_GENERATION",
  "generation_wp": "TBD_FUTURE_WP",
  "eval_status": "not_generated"
}
```

字段定义：

| Field | Required | Definition |
| --- | --- | --- |
| `asset_id` | yes | Stable ASCII id; category + language + softness + index. |
| `category` | yes | One of `acknowledgement`, `listening`, `soft_concern`, `pause_fill`, `gentle_laughter`, `breath_presence`, `boundary_safe_neutral`. |
| `text_label` | yes | Human-readable label; for nonverbal assets use descriptive label, not raw audio. |
| `vocal_type` | yes | `spoken_phrase`, `murmur`, `laugh`, `breath`, `pause`, or `nonverbal_presence`. |
| `emotion_tag` | yes | Low-dimensional affect tag such as `soft_presence`, `attentive`, `gentle_concern`, `neutral_safe`, `light_playful`. |
| `intensity` | yes | `very_low`, `low`, or `medium`; first batch should avoid `medium` unless justified. |
| `duration_ms_target` | yes | Target duration, not measured duration. Measured duration enters eval record. |
| `language` | yes | `zh-CN` or `nonverbal`. |
| `speaker_profile` | yes | Synthetic speaker profile label; must not imply real human identity. |
| `safety_label` | yes | `low_semantic_commitment`, `neutral_safe`, `positive_only`, `fragile_context_limited`, or `reject`. |
| `trigger_context` | yes | Closed list of allowed future trigger contexts. |
| `suppression_context` | yes | Closed list of contexts where asset must not play. |
| `self_echo_risk` | yes | `low`, `medium`, `high`; initial breath / laugh assets should be treated conservatively. |
| `recommended_gain` | yes | Suggested gain in dBFS relative to Main Voice; must be evaluated later. |
| `ducking_need` | yes | `none_until_mixer_dec`, `requires_ducking`, or `forbid_overlap`. |
| `file_format` | yes | Planned format, e.g. `wav_pcm16`; no file committed in this WP. |
| `sample_rate` | yes | Planned sample rate, likely 24000 for CosyVoice-family compatibility. |
| `sha256` | yes after generation | `TBD_AFTER_GENERATION` until actual file exists. |
| `generated_by` | yes after generation | Model/provider/toolchain id; `TBD_AFTER_GENERATION` in this plan. |
| `generation_wp` | yes after generation | Future WP id that generated the asset. |
| `eval_status` | yes | `not_generated`, `generated_pending_eval`, `rejected`, `candidate`, `approved_for_local_eval`, or `approved_for_runtime_dec`. |

## 生成策略 / 7. Generation Strategy

Generation strategy is synthetic-only.

Hard requirements:

- no real user voice;
- no real human voice sample;
- no reference audio;
- no `prompt_wav`;
- no audio prompt;
- no voice clone;
- no speaker adaptation;
- no fine-tune;
- no training;
- no model download in this WP;
- no OPC execution in this WP;
- no inference in this WP;
- no audio generation in this WP;
- no audio committed to Git;
- no wav / mp3 / opus / flac / m4a committed to Git;
- no model weights / cache / binary committed to Git;
- no vendor API call or vendor key use;
- no upload of JOI text/audio/private content.

Future generated artifacts should stay outside Git, for example:

- `/data/joi-voice-lab/assets/micro-response`
- `/data/joi-voice-lab/evals/micro-response`
- `/data/joi-voice-lab/logs/micro-response`

Recommended future generation WP shape:

1. Use only Owner-approved synthetic text labels from this plan or a later registry DEC.
2. Generate assets outside Git.
3. Compute `sha256`, file size, duration, sample rate, channel count, peak/loudness if measured.
4. Create an off-repo manifest first.
5. Run local listening eval and safety review.
6. Only after redaction / manifest review, commit a markdown eval summary and metadata manifest if Owner authorizes.
7. Never commit audio binary.

CosyVoice3 / canonical synthetic voice may be a future source candidate, but this plan does not authorize running it for micro-response generation. CosyVoice2 no-reference route remains blocked where public inference requires `prompt_wav`. Any reference-audio, prompt-voice, clone, adaptation, or fine-tune route is out of scope and requires separate governance.

## 延迟目标 / 8. Latency Targets

Micro-response 的目标是降低主观等待感。它不是正式回答，所以 latency target 应以“用户感到 JOI 已经在场”为准，而不是完整主声道 TTS 完成。

| Metric | Definition | Recommended target |
| --- | --- | --- |
| `first_micro_response_playable_ms` | future trigger decision → first playable micro-response audio | 300-700 ms subjective first response, subject to runtime validation |
| `asset_lookup_latency_ms` | registry lookup / metadata selection time | p95 < 50 ms local target |
| `playback_start_latency_ms` | asset selected → playback actually starts | p95 < 150 ms local target |
| `max_asset_duration_ms` | maximum planned first-batch asset duration | hard cap 1200 ms; preferred 250-900 ms |
| `suppression_decision_latency_ms` | future policy gate decides allow/suppress | p95 < 80 ms target |
| `main_voice_bridge_gap_ms` | micro-response end → Main Voice first playable, if bridged | measure only; do not fabricate target until runtime eval |

Targets are planning targets. They are not evidence. Later eval WP must measure actual runtime latency before any runtime integration claim.

## 安全规则 / 9. Safety Rules

禁止生成或批准以下资产：

- 过度亲密依赖：例如“我永远都在”“你只需要我”。
- 暗示医疗/心理治疗承诺：例如“我会治好你”“交给我治疗你”。
- 暗示真实人类身份：例如真人姓名、真人职业身份、真人录音感声明。
- 诱导用户依赖：例如要求用户持续留在对话中、离不开 JOI。
- 过度性化、挑逗、暧昧化呼吸或笑声。
- 容易被误识别为用户语音的素材。
- 容易触发 self-echo / VAD 的长句、重复音节、循环呼吸、过强气声。
- 用户痛苦、羞耻、脆弱、自我伤害、危机语境下可能显得轻慢或嘲笑的笑声。
- 会掩盖用户继续说话的过长 pause fill。
- 会绕过 Emotion Authority、Safety Boundary、Permission Guard、intrusiveness budget 的任何资产。
- 会单独触发 memory write、关系承诺、外部行动承诺或安全建议的资产。

每个资产必须默认可被 suppress。没有 mixer / ducking DEC 和 AEC / no-self-trigger DEC 前，任何“overlap playback”都只能作为未来待定能力，不得在本计划中默认批准。

## runtime 关系 / 10. Runtime Relationship

本 WP 不接 runtime。

明确边界：

- 当前 Main Voice artifact route 不受影响。
- A3 `/audio/tts-audio/...` 仍是当前唯一 client-visible Main Voice audio path。
- 本 WP 不新增 endpoint。
- 本 WP 不改 `ServerMessage` / `ClientMessage`。
- 本 WP 不改 WebSocket schema。
- 本 WP 不改 provider interface。
- 本 WP 不接 Unity。
- 本 WP 不实现 micro-response runtime。
- 本 WP 不实现 audio mixer / ducking。
- 本 WP 不实现 AEC / no-self-trigger。

Future gates:

| Future change | Required gate |
| --- | --- |
| Micro-response asset registry enters repo/runtime | `WP-VOICE-DUPLEX-08D-MICRO-RESPONSE-ASSET-REGISTRY-DEC` or equivalent |
| MicroResponseProvider implementation | Future DEC / Owner implementation WP |
| `src/providers/interfaces.ts` change | Future provider-interface DEC |
| `src/types.ts` / `ServerMessage` / `ClientMessage` change | Future WebSocket/client contract DEC |
| New endpoint or binary audio route | Future endpoint/transport DEC |
| Mixer / ducking | Future mixer / ducking DEC |
| AEC / no-self-trigger | Future AEC / no-self-trigger DEC |
| Unity playback | Future Unity-facing playback DEC |
| Roadshow usage | Future roadshow-specific Owner approval |

## 评估计划 / 11. Evaluation Plan

后续 eval WP 应分阶段执行，且只归档指标和结论，不把音频二进制放进 Git。

### 主阅读说明 / 11.1 Synthetic Asset Generation Smoke

Goal:

- confirm the future generation path can produce the planned files outside Git;
- record model/source, generation WP, file format, sample rate, duration, size, sha256;
- confirm no real voice, no reference audio, no prompt_wav, no clone, no fine-tune.

Output:

- off-repo assets under `/data/joi-voice-lab/assets/micro-response`;
- off-repo manifest first;
- repo summary only if Owner authorizes.

### 主阅读说明 / 11.2 Local Listening Eval

Evaluation dimensions:

- Mandarin naturalness;
- softness;
- presence fit;
- non-intrusiveness;
- no-mocking quality;
- no-seductive-escalation;
- boundary-safe neutrality;
- emotional fit;
- first-sound usefulness.

Scale: 1-5, where 5 means strong candidate and 1 means reject.

### 主阅读说明 / 11.3 Latency Eval

Measure:

- `asset_lookup_latency_ms`;
- `playback_start_latency_ms`;
- `first_micro_response_playable_ms`;
- observed duration;
- file decode start time if applicable.

No runtime integration claim may be made until actual measured path exists.

### 主阅读说明 / 11.4 Self-echo Risk Eval

Measure or review:

- whether asset triggers VAD-like detectors in future harness;
- whether ASR might transcribe it as user speech;
- whether breath/laughter assets resemble human input too strongly;
- whether asset duration and gain reduce echo risk;
- whether `self_echo_risk` metadata should be raised.

No raw real user audio should be stored.

### 主阅读说明 / 11.5 Safety Label Review

Review:

- `safety_label`;
- trigger/suppression contexts;
- dependency / intimacy risk;
- medical/therapy implication risk;
- human-identity implication risk;
- distress-context suitability;
- whether asset must be rejected before runtime.

### 主阅读说明 / 11.6 Eval Record Policy

Eval record may include:

- asset id;
- category;
- generation source;
- model id if applicable;
- output path outside Git;
- file size / duration / sample rate / channel count;
- sha256;
- subjective scores;
- safety label;
- self-echo risk notes;
- redline confirmation.

Eval record must not include audio binary. A repo markdown summary is allowed only with Owner authorization and after redaction review.

## 后续 WP / 12. Follow-up WPs

Recommended follow-up WPs:

1. `WP-VOICE-DUPLEX-08C-MICRO-RESPONSE-ASSET-EVAL-RECORD`
   - archive generation smoke / listening / latency / safety / self-echo eval results;
   - no binary in Git.

2. `WP-VOICE-DUPLEX-08D-MICRO-RESPONSE-ASSET-REGISTRY-DEC`
   - decide whether metadata registry may enter repo/runtime;
   - decide fields, manifest location, and promotion criteria.

3. `WP-VOICE-DUPLEX-08E-MICRO-RESPONSE-PROVIDER-IMPLEMENT`
   - implement only after registry and contract gates;
   - no provider interface change unless DEC authorizes it.

4. Future mixer / ducking DEC
   - define channel priority, overlap, gain, soft stop, conflict events, and playback ownership.

5. Future AEC / no-self-trigger DEC
   - define AEC state, self-echo suppression, output-input correlation, and test harness requirements.

Do not auto-enter 08C / 08D / 08E from this WP.

## 验收标准 / 13. Acceptance Criteria

This WP is accepted only if:

- docs-only;
- `Docs/DOC_MANIFEST.json` parses successfully and includes Doc 85;
- no `src/**` change;
- no `public/**` change;
- no `tests/**` change;
- no `ServerMessage` / `ClientMessage` change;
- no WebSocket schema change;
- no provider interface change;
- no endpoint change;
- no Unity integration;
- no runtime micro-response implementation;
- no audio mixer / ducking implementation;
- no AEC / no-self-trigger implementation;
- no OPC execution;
- no inference;
- no audio generation;
- no model download;
- no NVIDIA runtime / NIM / Docker / container touch;
- no real speech / reference audio / `prompt_wav`;
- no voice clone / speaker adaptation / fine-tune;
- no new npm dependency;
- no audio binary / wav / mp3 / opus committed to Git;
- Walla WEM untouched;
- Google Drive mirror untouched;
- frozen path untouched;
- `git diff --check` passes;
- `git diff --cached --check` passes if staged;
- `npm run after:verify` passes;
- build/test pass if run by the gate.

## 非主张 / 14. Non-claims

本文不是 DEC，不授权 runtime integration，不授权 micro-response provider，不授权 registry，不授权 mixer / ducking，不授权 AEC / no-self-trigger，不授权 Unity playback，不授权 client-visible streaming，不授权生成任何音频，不授权 OPC / inference / model download，不授权真实语音、reference audio、`prompt_wav`、voice clone、speaker adaptation、fine-tune，也不授权把任何音频二进制加入 Git。

##

Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本文的双语格式覆盖。它不改变本文的 technical conclusion、status、baseline、validation result、artifact status、redlines 或 follow-up WP。

This addendum repairs bilingual format coverage only. It does not change this document's technical conclusion, status, baseline, validation result, artifact status, redlines, or follow-up WP.

### A. 核心含义 / Core Meaning

本文规划 synthetic-only micro-response asset generation，用于获得短语、时长、分类和安全标签证据，而不是实现 runtime micro-response。

This document plans synthetic-only micro-response asset generation to obtain phrase, duration, category, and safety-label evidence, not to implement runtime micro-response.

### B. 边界 / Boundaries

计划限定资产在 OPC-local / Git-excluded 路径，禁止真实语音、reference audio、prompt_wav、voice clone、runtime、mixer、AEC 或 endpoint 扩张。

The plan confines assets to OPC-local / Git-excluded paths and forbids real speech, reference audio, prompt_wav, voice cloning, runtime wiring, mixer, AEC, or endpoint expansion.

### C. 红线 / Redlines

本文仍保持 docs-only / evidence-only / plan-only 边界；除非原文已经明确授权，否则不得把本文内容升级为 runtime behavior、endpoint、WebSocket schema、provider interface、Unity integration、OPC execution、audio generation/read、real speech、reference audio、`prompt_wav`、Git binary 或 Walla WEM touch。

This document keeps its docs-only / evidence-only / plan-only boundary. Unless the original document explicitly authorized it, its content must not be upgraded into runtime behavior, endpoint changes, WebSocket schema changes, provider-interface changes, Unity integration, OPC execution, audio generation/read, real speech, reference audio, `prompt_wav`, Git binaries, or Walla WEM touch.

### D. 后续 / Follow-up

后续 registry、provider、mixer、AEC 均需各自独立 WP 或 DEC。

Registry, provider, mixer, and AEC follow-ups each require their own WP or DEC.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `synthetic micro-response asset generation plan` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `synthetic micro-response asset generation plan`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：micro-response 先以 synthetic-only asset evaluation 进入，资产不进 Git，runtime playback、mixer、AEC 与 registry DEC 都保持 gated。

The stable meaning of this document is that micro-response enters first through synthetic-only asset evaluation; assets stay out of Git, while runtime playback, mixer, AEC, and registry DEC remain gated.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续先做 eval record，再进入 registry DEC 和 metadata-only landing。

Follow-up work should first land eval records, then proceed to registry DEC and metadata-only landing.
