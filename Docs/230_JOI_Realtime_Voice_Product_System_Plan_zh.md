# JOI Realtime Voice Product System Plan
# JOI 实时语音产品系统方案

| 字段 / Field | 内容 / Value |
| --- | --- |
| 文档编号 / Doc ID | 230 |
| 文件 / File | `Docs/230_JOI_Realtime_Voice_Product_System_Plan_zh.md` |
| WP | `WP-JOI-REALTIME-VOICE-PRODUCT-SYSTEM-PLAN-AND-GAP-DISCOVERY-01` |
| 状态 / Status | Draft / Governance Plan |
| 类型 / Type | docs-only / architecture-plan / product-system-governance / autonomous gap discovery |
| 基线 / Baseline | `c5534bbf692e2b7fc38723a85957ac08c91fe869` |
| 最新提交 / Latest expected commit | `c5534bb feat(voice): enforce speakable output contract` |
| 执行侧 / Execution side | Win11 / Cursor / Codex -> Remote SSH -> HIMO-KL-JOI |
| 仓库 / Repo | `/home/agent/Joi_Prototype` |
| 语言 / Language | 中文正文为主；关键技术契约名保留 English |
| 研究状态 / Research status | WEB_RESEARCH_PERFORMED；仅使用公开规范/官方文档/成熟系统文档作架构参考 |
| 代码影响 / Code impact | None |
| 运行时影响 / Runtime impact | None |

本文档把最近的 JOI realtime voice 工作从“逐个修补症状”的工程节奏升级为一个可执行的产品系统方案。它不是新的 DEC，不授权实现，不授权 provider swap，不授权本地 LLM，不授权 runtime/browser/OPC smoke，也不改变 ASR/TTS route、模型、provider interface、raw audio retention 或 biometric enrollment 策略。

This document upgrades the current JOI realtime voice work from a sequence of local fixes into a product-system plan. It is not a DEC, does not authorize implementation, and does not authorize provider swaps, local LLM deployment, runtime/browser/OPC smoke, ASR/TTS route changes, model changes, provider-interface changes, raw-audio retention changes, or biometric enrollment.

## 1. Status / Scope

状态：Draft / Governance Plan。类型：docs-only / architecture-plan / product-system-governance / autonomous gap discovery。基线为 `c5534bbf692e2b7fc38723a85957ac08c91fe869`，即 `feat(voice): enforce speakable output contract` landed 后的 `origin/main`。

Status: Draft / Governance Plan. Type: docs-only / architecture-plan / product-system-governance / autonomous gap discovery. The baseline is `c5534bbf692e2b7fc38723a85957ac08c91fe869`, the `origin/main` state after `feat(voice): enforce speakable output contract`.

相关治理：DEC-144 `Presence audible lane`，DEC-145 `Presence/main semantic dedup`，DEC-146 `transitional sanitizer / hotfix`，DEC-147 `Presence cadence/context gating`，DEC-148 `Speakable Output Contract`。这些 DEC 已经解决“先发声、去重复、去内部话术、节奏抑制、可朗读输出契约”的一部分问题，但还没有覆盖声学前端、目标说话人、多说话人、环境声音、interrupt truth、privacy/memory eligibility 和 degraded mode 的完整产品边界。

Related governance: DEC-144 `Presence audible lane`, DEC-145 `Presence/main semantic dedup`, DEC-146 `transitional sanitizer / hotfix`, DEC-147 `Presence cadence/context gating`, and DEC-148 `Speakable Output Contract`. These decisions cover part of the “speak first, deduplicate, sanitize internal wording, gate cadence, verify speakable output” problem, but they do not yet define the full product boundary for acoustic frontend, target speaker, multi-speaker behavior, environmental audio, interrupt truth, privacy/memory eligibility, and degraded mode.

非目标：不实现代码；不切 provider；不部署 local LLM；不做 runtime smoke；不改 ASR/TTS route；不做 biometric enrollment；不改变 raw audio retention；不直接编辑 Google Drive mirror；不触 Walla WEM；不 stage/commit/push。

Non-goals: no implementation, no provider swap, no local LLM, no runtime smoke, no ASR/TTS route change, no biometric enrollment, no raw-audio retention change, no direct Google Drive mirror edit, no Walla WEM touch, and no stage/commit/push.

## 2. Product Definition

JOI Realtime Voice Product System 指的是一套完整的人机语音互动产品系统：实时 listening、embodied feedback、Presence micro-response、semantic streaming response、interruptible playback、no self-trigger、target speaker awareness、multi-speaker awareness、acoustic robustness、privacy/retention control、memory eligibility boundary、evidence-backed UX validation 与 degraded-mode behavior 必须作为同一个系统被设计。

The JOI Realtime Voice Product System is a complete human-facing voice interaction system: realtime listening, embodied feedback, Presence micro-response, semantic streaming response, interruptible playback, no self-trigger, target speaker awareness, multi-speaker awareness, acoustic robustness, privacy/retention control, memory eligibility boundary, evidence-backed UX validation, and degraded-mode behavior must be designed as one integrated system.

最小人类感不是单一“更快的模型”。它来自四个同时成立的条件：JOI 能快速给出可听的在场反馈；JOI 不把自己的声音或环境噪音误当成用户；JOI 在要打断、等待、接话、存记忆时有可解释的置信度；JOI 的每次发声、暂停、取消和降级都能被证据链复核。

The minimum human-level feel is not produced by a faster model alone. It requires four simultaneous truths: JOI can provide fast audible presence; JOI does not confuse self audio or noise for the user; JOI has explainable confidence for interrupting, waiting, responding, and writing memory; and every spoken, paused, canceled, or degraded behavior is auditable through evidence.

## 3. Why Current Work Feels Patch-Driven

过去一组 WP 都是在修真实问题：Presence 播放成功后，main TTS 又重复“我听着/我在”；sanitizer 修掉“我先接住你这一下”后，又暴露出长期 speakable contract 的必要性；canonical URL generator 修复了五件套导出缺 flag 的问题，但它只是 evidence 入口，不定义产品行为；cadence gating 降低了重复 Presence，却没有解决多说话人、噪声、interrupt classification；DEC-148 保护 TTS 文本，却不解决声学身份和 interrupt truth。

The recent WPs all fixed real problems: after Presence became audible, the main TTS repeated “我听着 / 我在”; after the sanitizer removed phrases like “我先接住你这一下,” a durable speakable contract became necessary; the canonical URL generator fixed missing export flags, but it is only an evidence entrypoint, not a behavior model; cadence gating reduced repeated Presence, but not multi-speaker, noise, or interrupt classification; DEC-148 protects TTS text, but not acoustic identity or interrupt truth.

结论：后续 voice 工作不能再只按“发现一个 UX 异样 -> 加一个过滤器/冷却/测试”的方式推进。下一阶段必须按 contract-by-contract 的产品系统推进：先定义输入、身份、状态、输出、播放、证据、隐私、降级的契约，再在各自 WP 中实现和验证。

Conclusion: future voice work should not proceed as “notice one UX artifact -> add one filter/cooldown/test.” The next phase must progress contract by contract: define input, identity, state, output, playback, evidence, privacy, and degraded-mode contracts first, then implement and verify each contract in its own WP.

## 4. Current Voice Chain Diagnosis

当前链路可概括为：Browser mic -> VAD / Owner Continuous -> ASR final -> `transcript_final` -> orchestrator -> memory -> LLM `streamReply` -> waits for `finalPayload` -> DEC-145 -> DEC-146 -> DEC-147 -> DEC-148 -> TTS `streamSpeak` -> CosyVoice artifact -> browser playback -> five-piece export。

The current chain is: Browser mic -> VAD / Owner Continuous -> ASR final -> `transcript_final` -> orchestrator -> memory -> LLM `streamReply` -> waits for `finalPayload` -> DEC-145 -> DEC-146 -> DEC-147 -> DEC-148 -> TTS `streamSpeak` -> CosyVoice artifact -> browser playback -> five-piece export.

剩余 serial waits：ASR endpointing 到 final 的等待、`transcript_final` 到 LLM first token 的交接、LLM finalPayload 之前无法稳定 early TTS、CosyVoice artifact-after-completion 的首音频等待、browser playback/autoplay readiness 的验证等待、Owner audible confirmation 的人工等待。仅靠更快模型不能消除这些等待；需要 pipeline、early contract、truthful segment evidence 和 cancel/rollback ownership。

Remaining serial waits include ASR endpointing to final, `transcript_final` to LLM first token, inability to safely start early TTS before a verified speakable chunk, CosyVoice artifact-after-completion delay, browser playback/autoplay readiness, and Owner audible confirmation. Faster models alone cannot remove these waits; the system needs pipelining, early contracts, truthful segment evidence, and cancellation/rollback ownership.

缺失产品系统层：acoustic event classification、multi-speaker policy、target speaker confidence、false barge-in prevention、degraded-mode behavior、voice memory eligibility policy、audio-device capability handling、environmental sound handling、network/reconnect behavior、Owner UX note normalization。

Missing product-system layers include acoustic event classification, multi-speaker policy, target speaker confidence, false barge-in prevention, degraded-mode behavior, voice memory eligibility policy, audio-device capability handling, environmental sound handling, network/reconnect behavior, and normalized Owner UX notes.

## 5. Product System Target Architecture

目标架构由 18 条 lane 组成：Acoustic Frontend Lane、Input / ASR Lane、Turn State Lane、User Interrupt Classification Lane、Target Speaker / Owner Speech Lane、Multi-Speaker Presence Lane、Environmental Audio Event Lane、Presence Lane、Semantic LLM Lane、Speakable Output Contract Lane、TTS Segment Lane、Playback Truth Lane、Barge-in / Cancel Lane、Evidence / Export Lane、Privacy / Retention Lane、Memory Eligibility Lane、Device Capability Lane、Degraded Mode Lane、Future Prosody Lane。

The target architecture has 18 lanes: Acoustic Frontend Lane, Input / ASR Lane, Turn State Lane, User Interrupt Classification Lane, Target Speaker / Owner Speech Lane, Multi-Speaker Presence Lane, Environmental Audio Event Lane, Presence Lane, Semantic LLM Lane, Speakable Output Contract Lane, TTS Segment Lane, Playback Truth Lane, Barge-in / Cancel Lane, Evidence / Export Lane, Privacy / Retention Lane, Memory Eligibility Lane, Device Capability Lane, Degraded Mode Lane, and Future Prosody Lane.

这些 lane 不能做成互不相干的 feature。比如 noise suppression 的输出会影响 VAD；VAD 与 target speaker confidence 决定 interrupt classification；interrupt classification 决定 barge-in/cancel；barge-in/cancel 决定 TTS segment stale 标记；stale 标记必须进入 playback truth；playback truth 与 speaker confidence 决定 memory eligibility；degraded mode 决定是否允许 aggressive full-duplex。

These lanes must not become isolated features. For example, noise suppression output affects VAD; VAD and target speaker confidence determine interrupt classification; interrupt classification determines barge-in/cancel; barge-in/cancel determines stale TTS segment marking; stale marking must feed playback truth; playback truth and speaker confidence affect memory eligibility; degraded mode determines whether aggressive full-duplex is allowed.

## 6. Acoustic Frontend Layer

Acoustic Frontend Layer 负责把原始浏览器麦克风输入转成“可判定、可降级、可复核”的音频事件。它必须覆盖 noise suppression、acoustic echo cancellation、automatic gain control、VAD、self-audio suppression、double-talk detection、clipping/saturation detection、microphone gain drift、sample-rate mismatch、far-field / near-field assumptions、keyboard/fan/room noise、phone/TV speaker contamination、Bluetooth/headset vs speaker mode 和 browser/platform AEC limitations。

The Acoustic Frontend Layer turns raw browser microphone input into audio events that are classifiable, degradable, and auditable. It must cover noise suppression, acoustic echo cancellation, automatic gain control, VAD, self-audio suppression, double-talk detection, clipping/saturation detection, microphone gain drift, sample-rate mismatch, far-field / near-field assumptions, keyboard/fan/room noise, phone/TV speaker contamination, Bluetooth/headset vs speaker mode, and browser/platform AEC limitations.

产品验收：JOI 不应把每一个声响都当作 user turn；不应在自己发声时被自己的 TTS 触发；不应在高噪声、sample-rate mismatch 或 clipping 时继续 aggressive full-duplex；不应把 TV/手机外放误认为 Owner。

Product acceptance: JOI should not treat every sound as a user turn; should not be triggered by its own TTS; should not continue aggressive full-duplex under high noise, sample-rate mismatch, or clipping; and should not confuse TV/phone playback with Owner speech.

未来契约：`Acoustic Frontend Contract`。输入是 browser/device/audio metadata 与 bounded acoustic features；输出是 bounded classes，例如 `clean_speech_candidate`、`noisy_uncertain`、`likely_self_audio`、`clipped_input`、`sample_rate_mismatch`、`background_media_likely`、`aec_insufficient`、`double_talk_possible`。

Future contract: `Acoustic Frontend Contract`. Inputs are browser/device/audio metadata and bounded acoustic features; outputs are bounded classes such as `clean_speech_candidate`, `noisy_uncertain`, `likely_self_audio`, `clipped_input`, `sample_rate_mismatch`, `background_media_likely`, `aec_insufficient`, and `double_talk_possible`.

## 7. User Interrupt Classification

User Interrupt Classification 必须区分：`background_noise`、`uncertain_voice`、`possible_user_speech`、`confirmed_user_speech`、`confirmed_user_interrupt`、`semantic_interrupt`、`non_interruptive_backchannel`、`self_audio_detected`、`unknown_speaker_detected`、`environment_event_detected`。

User Interrupt Classification must distinguish: `background_noise`, `uncertain_voice`, `possible_user_speech`, `confirmed_user_speech`, `confirmed_user_interrupt`, `semantic_interrupt`, `non_interruptive_backchannel`, `self_audio_detected`, `unknown_speaker_detected`, and `environment_event_detected`.

行为分级：Level 0-1 不取消 JOI speech；Level 2 可以降低播放音量或增加 listening confidence；Level 3 在置信度过阈值时可 pause/fade；Level 4 才允许 cancel 或 rollback 正确 audio/turn。Backchannel 如“嗯 / 对 / 等下”不应总是被当成完整打断。

Behavior levels: Level 0-1 should not cancel JOI speech; Level 2 may lower playback volume or increase listening confidence; Level 3 may pause/fade when confidence crosses threshold; Level 4 may cancel or rollback the correct audio/turn. Backchannels such as “嗯 / 对 / 等下” must not always become full interruptions.

未来契约：`User Interrupt Classification Contract`。所有决策都必须是 bounded metadata，不导出 raw audio，不导出 raw transcript unless already part of normal transcript evidence，不在低置信度时取消播放。

Future contract: `User Interrupt Classification Contract`. All decisions must be bounded metadata, without raw audio export, without raw transcript export beyond normal transcript evidence, and without canceling playback under low confidence.

## 8. Target Speaker / Owner Speech

Target Speaker / Owner Speech Layer 需要覆盖 Owner speech likelihood、unknown speaker likelihood、self audio likelihood、TV/phone playback likelihood、privacy-safe target speaker classification、no raw voiceprint storage by default、no non-Owner long-term memory by default、diarization vs verification 的区别、short-term session-only speaker tags 和 low-confidence fallback behavior。

The Target Speaker / Owner Speech Layer must cover Owner speech likelihood, unknown speaker likelihood, self audio likelihood, TV/phone playback likelihood, privacy-safe target speaker classification, no raw voiceprint storage by default, no non-Owner long-term memory by default, the difference between diarization and verification, short-term session-only speaker tags, and low-confidence fallback behavior.

短期路线不做 biometric identity。先做 bounded likelihood classes：`likely_owner`、`unknown_speaker`、`likely_self_audio`、`likely_background_media`、`insufficient_confidence`。这些 class 只能用于当轮行为和证据，不应变成隐式 voiceprint enrollment。

The short-term route should not implement biometric identity. Start with bounded likelihood classes: `likely_owner`, `unknown_speaker`, `likely_self_audio`, `likely_background_media`, and `insufficient_confidence`. These classes are for current-turn behavior and evidence only, not implicit voiceprint enrollment.

未来契约：`Target Speaker / Owner Speech Contract`。它要规定哪些 class 可以触发 turn、哪些可以打断、哪些可以写 memory、哪些只能降级为“我好像听到有人说话，但不确定是不是你”这类轻量提示。

Future contract: `Target Speaker / Owner Speech Contract`. It must define which classes can create a turn, interrupt, write memory, or only downgrade to a light prompt such as “I may have heard someone speak, but I am not sure it was you.”

## 9. Multi-Speaker Presence Policy

默认建议为 Phase 1 single-owner mode：JOI primarily serves Owner；unknown speaker does not automatically become a user；unknown speaker should not enter long-term memory；group/guest mode requires explicit Owner authorization；only bounded class is recorded。

The recommended default is Phase 1 single-owner mode: JOI primarily serves Owner; an unknown speaker does not automatically become a user; unknown speaker speech should not enter long-term memory; group/guest mode requires explicit Owner authorization; only bounded classes are recorded.

需要回答的问题：JOI 是否默认只服务 Owner？第二/第三人说话时是否回应？guest 是否需要 Owner authorize？non-Owner speech 是否进入 memory？JOI 是否应该提示“旁边可能有人”？儿童或敏感第三方声音如何处理？背景家庭对话如何处理？

The policy must answer: does JOI serve only Owner by default; what happens when a second or third person speaks; does a guest require Owner authorization; does non-Owner speech enter memory; should JOI mention that another person may be present; how should child or sensitive third-party speech be handled; and how should household background conversation be handled.

未来模式：`single_owner`、`guest_aware`、`owner_authorized_group`、`privacy_strict`。未来契约：`Multi-Speaker Presence Contract`。

Future modes: `single_owner`, `guest_aware`, `owner_authorized_group`, and `privacy_strict`. Future contract: `Multi-Speaker Presence Contract`.

## 10. Environmental Audio Event Layer

Environmental Audio Event Layer 覆盖 sigh、crying/sobbing、laughter、cough、knock、keyboard/mouse、phone ring、music、pet sound、door/room event、sudden loud sound、silence after distress、repeated background media。它不应把这些事件自动送进 ASR 或创建 turn。

The Environmental Audio Event Layer covers sighs, crying/sobbing, laughter, coughs, knocks, keyboard/mouse sounds, phone rings, music, pet sounds, door/room events, sudden loud sounds, silence after distress, and repeated background media. These events should not automatically enter ASR or create a turn.

高置信度环境事件可以影响 `deliveryIntent`、listening sensitivity 或 safety posture，但必须保持 bounded metadata。比如“听到长时间哭泣”不能自动成为诊断或 memory；它最多触发低压、非侵入式、Owner-confirmed 的关怀策略。

High-confidence environmental events may influence `deliveryIntent`, listening sensitivity, or safety posture, but only as bounded metadata. For example, “heard prolonged crying” must not become a diagnosis or memory by default; it may only trigger low-pressure, non-invasive, Owner-confirmed care behavior.

未来契约：`Environmental Audio Event Contract`。

Future contract: `Environmental Audio Event Contract`.

## 11. Speakable Output Contract Integration

DEC-148 已经定义：raw LLM text 不得直接进入 TTS；`internalStrategy` / `deliveryIntent` / `speakableText` 必须分离；DEC-146 是 transitional sanitizer；early TTS 未来也必须经过同一 verifier；prosody 应该使用 bounded `deliveryIntent` class，而不是把 raw scaffold text 交给 provider。

DEC-148 defines that raw LLM text must not directly reach TTS; `internalStrategy`, `deliveryIntent`, and `speakableText` must be separated; DEC-146 is a transitional sanitizer; future early TTS must pass the same verifier; prosody should use bounded `deliveryIntent` classes, not raw scaffold text sent to providers.

在 early TTS 之前必须成立：候选 chunk 是句法上可朗读、语义上不泄漏内部策略、不会与后续 final response 自相矛盾、不会重复 Presence acknowledgement、可以被 cancel/rollback、可以被 segment evidence 追踪。如果这些条件不成立，早说只会把 latency 优化变成 UX 风险。

Before early TTS, a candidate chunk must be syntactically speakable, semantically free of internal strategy leakage, not contradicted by the later final response, not a duplicate of Presence acknowledgement, cancelable/rollbackable, and traceable through segment evidence. If these conditions are not true, speaking earlier turns latency optimization into UX risk.

## 12. Full-Duplex Turn State Machine

未来 state machine 至少应包含：`idle`、`listening`、`user_speaking`、`asr_partial`、`asr_pending`、`planning`、`presence_candidate`、`presence_playing`、`semantic_generating`、`early_tts_pending`、`early_tts_playing`、`main_tts_playing`、`interrupted`、`canceling`、`rollback`、`resumed_listening`、`degraded_mode`、`error_degraded`。

The future state machine should include at least: `idle`, `listening`, `user_speaking`, `asr_partial`, `asr_pending`, `planning`, `presence_candidate`, `presence_playing`, `semantic_generating`, `early_tts_pending`, `early_tts_playing`, `main_tts_playing`, `interrupted`, `canceling`, `rollback`, `resumed_listening`, `degraded_mode`, and `error_degraded`.

取消所有权必须绑定 `session id`、`turn id`、`audio id`、`tts segment id`、`playback queue id`、`interrupt event id`。没有这些 id 的严谨映射，就容易取消错 audio、把 stale segment 当成成功播放、或把上一个 turn 的 interrupt 误用到新 turn。

Cancellation ownership must be tied to session id, turn id, audio id, TTS segment id, playback queue id, and interrupt event id. Without rigorous id mapping, the system can cancel the wrong audio, treat stale segments as successful playback, or apply a previous turn’s interrupt to a new turn.

## 13. Barge-in / Cancel Semantics

Barge-in / Cancel 必须覆盖：interrupt during Presence、interrupt during main TTS、interrupt while early TTS is generating、interrupt during browser playback buffering、interrupt during network reconnect、cancel pending TTS、mark stale segment、do not cancel wrong audio、avoid false interrupt from noise or unknown speaker、handle double-talk between Owner and JOI、handle non-interruptive backchannel。

Barge-in / Cancel must cover: interrupt during Presence, interrupt during main TTS, interrupt while early TTS is generating, interrupt during browser playback buffering, interrupt during network reconnect, cancel pending TTS, mark stale segment, do not cancel wrong audio, avoid false interrupt from noise or unknown speaker, handle double-talk between Owner and JOI, and handle non-interruptive backchannel.

未来契约：`Barge-in / Cancel Contract`。它要把 interrupt classification、target speaker confidence、no-self-trigger evidence、state machine ownership 和 playback truth 合在一起，而不是由 browser 或 server 任一侧单独决定。

Future contract: `Barge-in / Cancel Contract`. It must combine interrupt classification, target speaker confidence, no-self-trigger evidence, state-machine ownership, and playback truth instead of letting either browser or server decide alone.

## 14. No-Self-Trigger Strategy

No-self-trigger 必须覆盖 JOI TTS heard by mic、browser playback events、server-side audio ids、ASR suppression windows、echo cancellation assumptions、self-audio confidence class、media element state、timing windows、evidence requirements 和 failure modes。

No-self-trigger must cover JOI TTS heard by mic, browser playback events, server-side audio ids, ASR suppression windows, echo cancellation assumptions, self-audio confidence class, media element state, timing windows, evidence requirements, and failure modes.

策略上不能只依赖浏览器 AEC。浏览器 AEC 是能力输入之一，不是产品真相。JOI 需要同时使用 playback state、audio id、segment timing、energy/spectral hints、ASR transcript similarity、interrupt confidence 和 Owner confirmation evidence 来防止自触发。

The strategy must not rely only on browser AEC. Browser AEC is one capability input, not product truth. JOI should combine playback state, audio id, segment timing, energy/spectral hints, ASR transcript similarity, interrupt confidence, and Owner confirmation evidence to prevent self-trigger.

## 15. Latency Budget

目标预算：visible/embodied feedback `<300ms`；Presence audio `300-700ms`；first semantic audible chunk 初始 `<2500ms`、stretch `<1500ms`；VAD/endpointing `100-300ms`；ASR final `300-900ms`；action handoff `<150ms`；memory `<100ms`；LLM first token `<800ms`；first speakable chunk detection `<150ms after usable tokens`；early TTS first segment `500-1200ms`；browser ready/playback startup `<150-200ms`。

Target budget: visible/embodied feedback `<300ms`; Presence audio `300-700ms`; first semantic audible chunk initial `<2500ms`, stretch `<1500ms`; VAD/endpointing `100-300ms`; ASR final `300-900ms`; action handoff `<150ms`; memory `<100ms`; LLM first token `<800ms`; first speakable chunk detection `<150ms after usable tokens`; early TTS first segment `500-1200ms`; browser ready/playback startup `<150-200ms`.

这需要 pipelining，不只是 faster models。MVP 目标是让用户体感“JOI 在听、在场、接得上”，而不是每一步都达到最终低延迟。早期可以接受 main TTS 较慢，但不能接受无声、误触发、重复口头禅、读内部话术、取消错音频或没有证据。

This requires pipelining, not merely faster models. The MVP goal is for the user to feel that JOI is listening, present, and able to respond fluidly. Early versions may tolerate slower main TTS, but must not tolerate silence, self-trigger, repeated verbal tics, internal scaffold leakage, canceling the wrong audio, or missing evidence.

## 16. Evidence and Export Standard

每个真实 E2E smoke 必须使用 canonical URL generator，包含 `ownerContinuousAutoExportV0=1`，产生 fresh session id，确认 latest pointer 指向当前 session，导出五件套，包含 latency ledger、playback truth、相关 interrupt classification、相关 speaker class、相关 no-self-trigger evidence、forbidden payload scan，并确认无 raw audio/PCM/base64/blob、无 raw prompt/memory/provider body、final git status 仅允许 Walla WEM 未跟踪例外。

Every real E2E smoke must use the canonical URL generator, include `ownerContinuousAutoExportV0=1`, produce a fresh session id, verify that the latest pointer matches the current session, export the five-piece set, include latency ledger, playback truth, relevant interrupt classification, relevant speaker class, relevant no-self-trigger evidence, forbidden payload scan, no raw audio/PCM/base64/blob, no raw prompt/memory/provider body, and final git status clean except the allowed Walla WEM untracked exception.

Owner audible / UX PASS 必须来自 Owner 显式听感确认。自动导出可以支持 `PASS_SERVER_EVIDENCE_ONLY`，但不能替代 Owner 听到且符合预期的声明。

Owner audible / UX PASS must come from explicit Owner listening confirmation. Auto-export may support `PASS_SERVER_EVIDENCE_ONLY`, but it cannot replace the Owner’s statement that the result was heard and matched expectation.

## 17. Privacy and Retention

默认策略：raw audio 不保留；non-Owner speech 不进入 long-term memory；multi-speaker class 是 bounded metadata；guest/group mode 需要 Owner authorization；不做 hidden biometric enrollment；不导出 raw voice identity；只保留结构化事件；child/third-party speech 高谨慎；可行时优先 local-only acoustic processing。

Default policy: raw audio is not retained; non-Owner speech does not enter long-term memory; multi-speaker classes are bounded metadata; guest/group mode requires Owner authorization; no hidden biometric enrollment; no raw voice identity export; retain structured events only; treat child/third-party speech with high caution; prefer local-only acoustic processing where feasible.

未来契约：`Privacy & Retention Contract`。它必须把 audio、transcript、speaker class、environment event、memory write、evidence export、debug artifacts 的生命周期分别定义清楚。

Future contract: `Privacy & Retention Contract`. It must define the lifecycle of audio, transcripts, speaker classes, environmental events, memory writes, evidence exports, and debug artifacts separately.

## 18. Voice Memory Eligibility Boundary

voice content 只有在以下条件同时满足时才有资格进入 memory：confirmed Owner speech、足够 ASR confidence、足够 speaker confidence、not self-audio、not unknown speaker、not environment event、not low-confidence transcript、not raw audio、not guest/group unless Owner-authorized mode、not sensitive third-party speech without explicit policy。

Voice content is eligible for memory only when these conditions are simultaneously true: confirmed Owner speech, sufficient ASR confidence, sufficient speaker confidence, not self-audio, not unknown speaker, not environmental event, not low-confidence transcript, not raw audio, not guest/group unless Owner-authorized mode, and not sensitive third-party speech without explicit policy.

未来契约：`Voice Memory Eligibility Contract`。它要把 memory write gate 放在 ASR、target speaker、privacy、Owner mode、conversation state 之后，而不是把 transcript final 自动当成 memory candidate。

Future contract: `Voice Memory Eligibility Contract`. It should place the memory-write gate after ASR, target speaker, privacy, Owner mode, and conversation state, instead of treating every transcript final as a memory candidate.

## 19. Device Capability and Degraded Mode

Degraded Mode 必须覆盖 mic permission denied、autoplay blocked、no AEC support、Bluetooth latency、headset vs speaker mode、network jitter、reconnect behavior、ASR provider unavailable、TTS provider unavailable、export unavailable、audio output device switched、sample rate mismatch、noisy room mode、quiet mode / do-not-disturb。

Degraded Mode must cover mic permission denied, autoplay blocked, no AEC support, Bluetooth latency, headset vs speaker mode, network jitter, reconnect behavior, ASR provider unavailable, TTS provider unavailable, export unavailable, audio output device switched, sample rate mismatch, noisy room mode, and quiet mode / do-not-disturb.

降级行为：text-only fallback；Presence disabled but main TTS allowed；AEC insufficient 时 listening disabled while speaking；aggressive full-duplex 需要 headset mode；low confidence 下不写 memory；export unavailable 时不标完整 PASS；unknown speaker 下不做 long-term personalization。

Degraded behaviors: text-only fallback; Presence disabled while main TTS remains allowed; disable listening while speaking when AEC is insufficient; require headset mode for aggressive full-duplex; avoid memory writes under low confidence; do not mark full PASS when export is unavailable; and do not personalize long-term behavior from unknown speakers.

## 20. Owner List vs Codex Discovered Requirements

下表显式列出 Owner 已提及项与 Codex 额外发现/细化项。`No` 表示 Owner 初始清单没有直接点名，但它是产品级 full-duplex voice 的必要边界；`Yes/refined` 表示 Owner 已提到方向，但这里补充了更具体的 contract/milestone 形态。本轮识别 36 个 Codex-discovered/refined requirements。

The table explicitly compares Owner-mentioned items against Codex-discovered or refined requirements. `No` means the Owner outline did not directly name the item, but it is a necessary boundary for product-grade full-duplex voice. `Yes/refined` means the Owner named the area, and this plan adds a more specific contract or milestone shape. This pass identifies 36 Codex-discovered/refined requirements.

| Requirement area | Already mentioned by Owner | Codex discovered addition | Why it matters for JOI | Product risk if ignored | Suggested contract or milestone |
| --- | --- | --- | --- | --- | --- |
| Browser AEC limitations | Yes/refined | Treat AEC as capability signal, not truth | JOI may hear itself through speakers | self-trigger and false interrupt | Acoustic Frontend Contract |
| Double-talk detection | Yes/refined | Distinguish Owner-over-JOI from echo | Enables safe barge-in | cancels wrong audio or ignores Owner | Interrupt Contract / M4 |
| Target speaker confidence | Yes/refined | Use bounded likelihood classes before biometrics | Protects single-owner behavior | unknown speaker controls JOI | Target Speaker Contract / M6 |
| Diarization vs verification | No | Separate “who spoke when” from “is this Owner” | Avoids false identity claims | hidden biometric assumption | Target Speaker Contract |
| Non-verbal vocal events | Yes/refined | Sigh/laugh/cough/crying are not ASR turns by default | Makes JOI emotionally aware without overreacting | awkward or unsafe response | Environmental Audio Event Contract |
| Environmental non-speech events | Yes/refined | Door/phone/music/keyboard event classes | Prevents turn creation from room noise | phantom conversations | Acoustic + Environmental Contract |
| Audio device switching | No | Track input/output device changes and sink switches | Browser devices change mid-session | silence or self-trigger | Device Capability Contract |
| Bluetooth/headset latency | No | Add mode-specific latency budgets | Bluetooth can shift echo/interrupt timing | late cancel and UX drift | Degraded Mode / M5 |
| Autoplay and permission states | No | Evidence must classify blocked `play()`/permission failures | Browser policy changes UX truth | false PASS_AUDIBLE | Playback Truth Contract |
| Mic gain drift | No | Detect rising/falling noise floor and AGC effects | Affects VAD threshold | missed speech or false speech | Acoustic Frontend Contract |
| Clipping/saturation | No | Treat clipping as degraded input | ASR can hallucinate under clipping | bad transcript/memory write | Acoustic Frontend Contract |
| Network jitter/reconnect | No | Add reconnect state and stale audio ids | Full duplex is fragile across network drops | stale playback after reconnect | Degraded Mode + Turn State |
| Packet loss/playout buffer | No | Track buffer-induced late audio | Playback truth needs timing truth | cancel/interrupt misattribution | Playback Truth Contract |
| Wake/sleep/listening affordance | No | Define explicit voice state to Owner | User must know if JOI is listening | privacy discomfort | Product UX / M8 |
| Privacy indicators | Yes/refined | Local visible indicator for recording/listening | Builds trust | hidden recording perception | Privacy & Retention Contract |
| Guest consent boundary | Yes/refined | Guest mode must be Owner-authorized | Household use is likely | non-owner data misuse | Multi-Speaker Contract |
| Child/third-party speech | No | Conservative no-memory default | High privacy/safety risk | sensitive retention | Privacy Contract |
| Local-only acoustic classification | No | Prefer local processing for raw audio features | Minimizes raw audio exposure | governance escalation | Research / Acoustic Contract |
| Memory exclusion for non-Owner speech | Yes/refined | Make exclusion a hard memory gate | Prevents third-party memory | privacy breach | Voice Memory Eligibility |
| Low-confidence fallback | No | Say/act less, ask clarification, avoid memory | Keeps uncertainty honest | confident wrong response | Degraded Mode |
| Code-switching/dialect | No | Multilingual names and mixed speech fixtures | Owner speech may mix languages | ASR/memory errors | Test Fixture Backlog |
| Emotional prosody vs semantic content | Yes/refined | Use bounded `deliveryIntent`, not raw strategy text | Avoids “read the prompt” failure | internal scaffold leak | Speakable Output Contract |
| Unsafe partial output | Yes/refined | Early chunks need contract-safe verifier | Early TTS can speak wrong text | irreversible awkward speech | First Speakable Chunk Contract |
| Correction/rollback after early speech | No | Define audible rollback and apology boundary | Human conversation includes corrections | uncanny self-contradiction | Early TTS / Turn State |
| Interrupt while TTS in-flight | Yes/refined | Cancel pending synthesis by ids | Saves latency and prevents stale audio | old audio plays after interruption | Barge-in / Cancel Contract |
| Stale audio id cancellation | Yes/refined | Every segment needs stale reason | Supports truth ledger | fake playback success | TTS Segment Contract |
| Presence/main queue priority | Yes/refined | Define priority and suppression rules | Presence should not fight main TTS | repeated “我听着” | Presence Lane / DEC-147 follow-up |
| Duplicate acknowledgement across turns | Yes/refined | Session cadence, semantic class, per-turn memory | Repetition kills naturalness | mechanical persona | Cadence Contract |
| Silence and awkward pauses | No | Distinguish caring pause from dead system | Human-level pacing | user thinks it froze | Presence + Latency Milestone |
| Backchannel handling | No | “嗯/对/等下” can be non-interruptive | Natural dialogue has backchannels | over-cancel | Interrupt Contract |
| Conversational floor management | No | Track who holds floor, who yielded, who overlapped | Required for full duplex | chaotic overlap | Turn State Contract |
| UX telemetry and listening notes | No | Normalize subjective Owner notes with evidence ids | Bridges human UX and logs | unverifiable regressions | Evidence Contract |
| Near-field vs far-field mode | No | Require mode-specific thresholds | Desktop and room mic differ | unstable VAD | Device Capability Contract |
| Household background media | No | Detect likely TV/phone speech | Avoids non-human/remote speech turns | phantom replies | Target Speaker / Environmental |
| Quiet mode / DND | No | Voice state where JOI listens less or does not speak | Product comfort and privacy | intrusive behavior | Degraded / Product Mode |
| ASR partial hypothesis churn | No | Early TTS must ignore unstable partials | Prevents speaking discarded text | wrong early phrase | First Speakable Chunk Contract |
| Owner correction handling | No | “不是这个意思” should update current turn, not memory blindly | Product learning must be safe | reinforcing mistakes | Memory Eligibility / UX |

## 21. Reference Architecture Patterns

以下 patterns 不是要把 JOI 迁移到外部系统，而是提炼成熟 realtime audio / conversational AI 的架构经验。它们用于指导后续 DEC 与 WP，不导入外部代码或依赖。

The following patterns are not a migration plan. They extract architectural lessons from mature realtime audio and conversational AI systems. They should guide future DECs and WPs without importing external code or dependencies.

| Pattern name | Where commonly used | What JOI can borrow | What JOI should avoid | MVP / post-MVP / research |
| --- | --- | --- | --- | --- |
| full-duplex RTC pipeline | WebRTC calls, realtime agents | Separate capture, transport, inference, playout clocks | Treating chat completion as the whole voice loop | MVP architecture |
| acoustic frontend pipeline | WebRTC, smart speakers, hearing aids | AEC/NS/AGC/VAD as an input-quality lane | Assuming browser defaults are enough | MVP then harden |
| double-talk / barge-in handling | calls, in-car assistants | Confidence-gated interrupt levels | Immediate cancel on any speech energy | MVP before aggressive barge-in |
| first-token vs first-audio latency pipeline | realtime assistants | Measure LLM token, speakable chunk, TTS segment separately | Optimizing only first token | MVP |
| diarization / target speaker separation | meeting transcription, call centers | Separate speaker turns from Owner likelihood | Implicit biometric identity | post-MVP / DEC first |
| playback truth and media event verification | browsers, media apps | Use `play()` promise, ended/pause/error, media ids | Inferring audible PASS from server success | MVP |
| privacy-preserving audio event classification | privacy-sensitive devices | Local/bounded class first | Raw audio retention for convenience | research -> MVP gate |
| bounded metadata evidence ledger | JOI existing exports, regulated logs | Keep reproducible structured evidence | Exporting raw prompt/audio/provider body | MVP |
| early TTS rollback / prefix consistency | streaming voice systems | Contract-safe prefix, cancel, stale reason | Speaking unstable LLM deltas | before early TTS |
| single-owner vs group conversation mode | companion devices, smart speakers | Mode declaration and Owner authorization | Silent group-mode inference | MVP default single-owner |
| wake/sleep/listening affordance | smart speakers, in-car systems | Visible/listenable state and privacy feedback | Hidden always-listening UX | MVP product gate |
| degraded-mode / reconnect handling | RTC apps, live streaming | Explicit fallback states | Pretending full duplex still works | MVP |
| conversational floor management | meetings, game voice, assistants | Track floor ownership and yielding | Treating all overlap as interruption | post-MVP but design now |
| audio-device capability and mode switching | browser RTC, conferencing | Detect device/sink changes and mode limits | Hardcoding headset assumptions | MVP evidence gate |
| call-center realtime agent assist | live transcription/assist | Confidence and timing ledgers | Overwriting user intent with low confidence | research |
| game voice chat interruption systems | multiplayer voice | Push-to-talk/backchannel/separate teams analogies | Group-chat assumptions for private companion | research |
| in-car voice assistants | noisy far-field environments | High threshold for safety-impacting action | Treating road-noise robustness as desktop default | post-MVP research |

## 22. Critical Missing Capabilities Before Product-Grade Full Duplex

Must-have before early TTS：DEC-148 E2E smoke、First Speakable Chunk Contract、unsafe partial detector、prefix consistency evidence、segment stale/cancel ids、early chunk rollback policy、main/final consistency check、forbidden internal phrase scan on chunks。

Must-have before early TTS: DEC-148 E2E smoke, First Speakable Chunk Contract, unsafe partial detector, prefix consistency evidence, segment stale/cancel ids, early chunk rollback policy, main/final consistency check, and forbidden internal phrase scan on chunks.

Must-have before aggressive barge-in：Acoustic Frontend Contract、User Interrupt Classification Contract、no-self-trigger evidence、double-talk detection、target speaker likelihood、false barge-in suppression、cancel ownership by ids、backchannel handling。

Must-have before aggressive barge-in: Acoustic Frontend Contract, User Interrupt Classification Contract, no-self-trigger evidence, double-talk detection, target speaker likelihood, false barge-in suppression, cancellation ownership by ids, and backchannel handling.

Must-have before multi-speaker mode：Target Speaker / Owner Speech Contract、Multi-Speaker Presence Contract、privacy mode、guest authorization UX、unknown speaker memory exclusion、session-only speaker tags、child/third-party caution。

Must-have before multi-speaker mode: Target Speaker / Owner Speech Contract, Multi-Speaker Presence Contract, privacy mode, guest authorization UX, unknown speaker memory exclusion, session-only speaker tags, and child/third-party caution.

Must-have before memory integration：Voice Memory Eligibility Contract、confirmed Owner speech、ASR confidence、speaker confidence、not self-audio、not environment event、sensitive third-party exclusion、memory write evidence reason。

Must-have before memory integration: Voice Memory Eligibility Contract, confirmed Owner speech, ASR confidence, speaker confidence, not self-audio, not environmental event, sensitive third-party exclusion, and memory-write evidence reason.

Can defer to post-MVP：biometric verification、full group conversation、far-field room robustness beyond desktop、advanced environmental sound taxonomy、automatic output-device switching UX、adaptive prosody provider controls。

Can defer to post-MVP: biometric verification, full group conversation, far-field room robustness beyond desktop, advanced environmental sound taxonomy, automatic output-device switching UX, and adaptive prosody provider controls.

Research-only：target speaker extraction、privacy-preserving local acoustic models、robust double-talk ML classifiers、black-box emotion detection replacement、hearing-aid-grade AEC、full RTC migration。

Research-only: target speaker extraction, privacy-preserving local acoustic models, robust double-talk ML classifiers, replacements for black-box emotion detection, hearing-aid-grade AEC, and full RTC migration.

## 23. Milestones

| Milestone | Definition | Pass/fail evidence |
| --- | --- | --- |
| M0 governed single-owner voice prototype | Current line: Owner Continuous, Presence lane, DEC-148 contract, five-piece export | clean five-piece export, no raw payloads, Owner explicit UX note |
| M1 stable single-owner realtime voice with Presence + speakable contract | Presence helps but does not repeat; main TTS is contract-safe | DEC-148 E2E smoke + cadence rerun PASS |
| M2 playback truth + reliable no-self-trigger | JOI can speak without triggering itself in headset/speaker modes | playback records, self-audio suppression metadata, Owner audible confirmation |
| M3 first semantic chunk early TTS | First safe chunk plays before final artifact | segment evidence, rollback/cancel, no unsafe partial |
| M4 barge-in/cancel state machine | Owner interruption cancels correct audio only | interrupt event id + stale segment evidence |
| M5 acoustic robustness baseline | Noise/device conditions produce bounded classes and degraded behavior | fixture corpus, degraded-mode decisions |
| M6 target speaker / unknown speaker bounded classification | Unknown speaker is not Owner by default | bounded speaker class, no memory write |
| M7 guest-aware mode with Owner authorization | Guest mode exists only when Owner permits | mode evidence + privacy boundary |
| M8 product-grade realtime voice demo gate | Single-owner demo is fast, audible, interruptible, truthful, private | gate checklist below |

Minimum Lovable Realtime Voice：必须 work：Owner 说一句话，JOI 在 `<700ms` 内给 Presence 或清晰 embodied feedback，随后给出不读内部话术、不重复 acknowledgement 的主语音；playback truth 和五件套能证明它真的播放。可以 imperfect：主 TTS 仍可慢，unknown speaker 先只降级，环境事件先只做少量 bounded class。绝不能 fail：自触发、错误 memory write、raw audio export、读 prompt/internal scaffold、取消错音频、没有 Owner audible evidence 却标 UX PASS。

Minimum Lovable Realtime Voice: must work: Owner speaks once, JOI provides Presence or clear embodied feedback within `<700ms`, then speaks a main reply that does not leak internal wording or repeat acknowledgement; playback truth and the five-piece export prove it actually played. May be imperfect: main TTS may remain slow, unknown speakers may only degrade behavior, environmental events may use a small bounded taxonomy. Must not fail: self-trigger, wrong memory writes, raw audio export, prompt/internal scaffold leakage, canceling the wrong audio, or marking UX PASS without Owner audible evidence.

Product-Grade Demo Gate：latency budget within target/stretch；no-self-trigger evidence clean；Owner interrupt works once without false cancel；speaker confidence at least bounded class；no internal scaffold；five-piece export fresh；privacy boundary respected；degraded-mode response if browser/device/provider fails；Walla/Git status clean；Owner says audible UX matches expectation。

Product-Grade Demo Gate: latency within target/stretch, clean no-self-trigger evidence, one Owner interrupt works without false cancel, speaker confidence at least bounded, no internal scaffold, fresh five-piece export, privacy boundary respected, degraded-mode response for browser/device/provider failure, clean Walla/Git status, and Owner says the audible UX matches expectation.

## 24. Contract Map

| Contract | Purpose | Current status | Existing DEC/WP | Future WP | Required evidence | Risk if missing |
| --- | --- | --- | --- | --- | --- | --- |
| Acoustic Frontend Contract | Classify input quality and self/noise risk | Missing | none | Acoustic Frontend / Interrupt DEC | noise/device/acoustic classes | phantom turns |
| User Interrupt Classification Contract | Decide interrupt level | Missing | DEC-144/147 adjacent | Interrupt Classification DEC | level + reason + confidence | false barge-in |
| Target Speaker / Owner Speech Contract | Bound Owner/unknown/self classes | Missing | none | Target Speaker DEC | speaker class, no biometric | unknown speaker control |
| Multi-Speaker Presence Contract | Define single/guest/group modes | Missing | none | Multi-Speaker Policy DEC | mode + Owner authorization | privacy breach |
| Environmental Audio Event Contract | Classify non-speech events | Missing | none | Environmental Audio DEC | bounded event class | overreaction |
| Turn State Contract | Own full-duplex states and ids | Partial | DEC-144..148 adjacent | Full-Duplex State DEC | state transitions/id ownership | wrong cancel |
| Speakable Output Contract | Verify TTS-safe text | Implemented | DEC-148 | E2E smoke follow-up | sanitizer/contract metadata | internal speech leak |
| First Speakable Chunk Contract | Safe early TTS chunks | Missing | Doc 228/229 adjacent | Early TTS DEC | safe prefix + rollback | unsafe partial |
| TTS Segment Contract | Segment readiness/truth | Partial prototype | Doc 229 | Segment Evidence WP | segment ids/stale reasons | fake playback |
| Playback Truth Contract | Prove audible behavior | Partial | Owner Continuous | Playback Truth DEC/WP | media events + Owner UX | false PASS |
| Barge-in / Cancel Contract | Correct cancellation | Partial | DEC-144/147 adjacent | Barge-in DEC | interrupt ids/stale segments | wrong audio canceled |
| No-self-trigger Contract | Suppress JOI self audio | Partial | previous false-barge work | No-self-trigger WP | self-audio class/evidence | JOI talks to itself |
| Evidence / Export Contract | Canonical smoke evidence | Partial | URL generator WP | Evidence Contract WP | fresh five-piece export | unverifiable UX |
| Privacy & Retention Contract | Bound storage/export | Partial | Memory governance adjacent | Privacy DEC | retention class | hidden retention |
| Voice Memory Eligibility Contract | Gate memory writes | Missing | DEC-142 adjacent | Memory Eligibility DEC | write/no-write reason | third-party memory |
| Device Capability / Degraded Mode Contract | Handle browser/device/provider failure | Missing | none | Degraded Mode DEC | device/error class | silent failure |
| Prosody Hint Contract | Use bounded prosody intent | Research | DEC-148 mentions deliveryIntent | Prosody Hint DEC | bounded class only | provider prompt leak |

## 25. Revised Roadmap

| Priority | WP | Type | Runtime | `/recognize` | `/synthesize` | Likely files | Success criteria | Dependency | Future DEC? |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P0 | This document | docs | no | no | no | `Docs/230`, manifest, changelog, handoff, working-on | REVIEW READY / NO_COMMIT | c5534bb | no |
| P1 | Speakable Output Contract E2E smoke | smoke | yes | only via WP if specified | only via WP if specified | no repo edits expected | no internal phrases, contract-safe TTS, five-piece export | DEC-148 landed | no |
| P2 | cadence/context E2E rerun | smoke | yes | only via WP | only via WP | no repo edits expected | no repeated “我听着” across adjacent turns | DEC-147 landed | no |
| P3 | Realtime Voice Latency Baseline V2 | evidence | yes | only via WP | only via WP | `/tmp/joi-*` only | latency ledger with server evidence, no UX PASS without Owner | URL generator | no |
| P4 | Acoustic Frontend / Interrupt Classification DEC | DEC | no | no | no | governance docs/ledger | authorize bounded acoustic+interrupt classes | Doc 230 | yes |
| P5 | Target Speaker / Multi-Speaker Policy DEC | DEC | no | no | no | governance docs/ledger | single-owner/guest/group policy locked | Doc 230 | yes |
| P6 | Voice Memory Eligibility / Privacy DEC | DEC | no | no | no | governance docs/ledger | memory write eligibility locked | P5 | yes |
| P7 | Full-Duplex Turn State Machine DEC | DEC | no | no | no | governance docs/ledger | state ids/cancel ownership locked | P4/P5 | yes |
| P8 | First Speakable Chunk / Early TTS DEC | DEC | no | no | no | governance docs/ledger | next DEC id after DECISION_LOG check, likely DEC-149 | DEC-148 E2E + P7 | yes |
| P9 | First Speakable Chunk implementation | code | no runtime by default | no | no | orchestrator/TTS segment/tests | contract-safe first chunk tests pass | P8 | uses P8 |
| P10 | TTS segment streaming evidence | evidence/code | maybe | no | maybe if WP authorizes | TTS provider/orchestrator/export tests | segment truth/stale/cancel evidence | P9 | maybe |
| P11 | Browser audio pre-arm | code | no browser smoke in implement WP | no | no | public/tests | autoplay readiness metadata | Playback Truth DEC | maybe |
| P12 | Barge-in/cancel hardening | code/smoke split | yes in smoke only | only via WP | only via WP | orchestrator/public/tests | cancel correct audio only | P4/P7 | yes |
| P13 | ASR continuation grace guarded A/B | smoke | yes | only via WP | maybe via WP | `/tmp/joi-*` only | 1000ms default, 800ms guarded | latency baseline | no |
| P14 | Prosody hint research/DEC | research/DEC | no | no | no | `/tmp/joi-*`, docs if DEC | bounded `deliveryIntent` route | DEC-148 | DEC before impl |
| P15 | acoustic fixture/test corpus design | docs/tests plan | no | no | no | docs/test fixture plan | fixtures defined without raw private audio | P4 | maybe |
| P16 | provider/model spikes only after Owner authorization | research | no by default | no | no | `/tmp/joi-*` only | license/privacy/governance clear | Owner decision | likely |

## 26. Test Fixture Backlog

建议 fixtures：silence、fan noise、keyboard noise、phone playback、JOI self-audio、Owner interrupt over JOI TTS、unknown speaker speech、two-speaker overlap、cough/laugh/sigh、music background、Bluetooth/headset latency simulation、low confidence ASR、network reconnect、stale audio cancel、early TTS rollback、multilingual/code-switching Owner speech。

Proposed fixtures: silence, fan noise, keyboard noise, phone playback, JOI self-audio, Owner interrupt over JOI TTS, unknown speaker speech, two-speaker overlap, cough/laugh/sigh, music background, Bluetooth/headset latency simulation, low confidence ASR, network reconnect, stale audio cancel, early TTS rollback, and multilingual/code-switching Owner speech.

这些 fixtures 不应收集真实私人音频作为默认路线。优先使用 synthetic metadata、approved cached assets、Owner 手动听感记录、或完全本地的临时 `/tmp/joi-*` 证据；任何真实人声数据集下载、上传或长期保留都需要单独治理。

These fixtures should not default to collecting private real audio. Prefer synthetic metadata, approved cached assets, Owner manual listening notes, or temporary local `/tmp/joi-*` evidence; any real voice dataset download, upload, or retention requires separate governance.

## 27. Do Not Build Yet

不要现在做：local LLM route swap、broad provider/model comparison、biometric speaker ID enrollment、group conversation memory、aggressive barge-in without interrupt classifier、early TTS without contract-safe chunks、prosody provider fields before `deliveryIntent` governance、long-term storage of non-Owner speech、raw audio retention、black-box “emotion detection” without evidence、always-on memory writes from voice。

Do not build yet: local LLM route swap, broad provider/model comparison, biometric speaker ID enrollment, group conversation memory, aggressive barge-in without interrupt classifier, early TTS without contract-safe chunks, prosody provider fields before `deliveryIntent` governance, long-term storage of non-Owner speech, raw audio retention, black-box “emotion detection” without evidence, or always-on memory writes from voice.

这些项目很诱人，因为它们看起来像“一步到位”的能力提升；但在当前阶段，它们会绕过证据、隐私、目标说话人、cancel ownership 和 speakable output 的基础契约。

These items are tempting because they look like step-change capability upgrades; at the current stage, they would bypass the evidence, privacy, target-speaker, cancellation-ownership, and speakable-output foundations.

## 28. Future Research Backlog

研究 backlog：WebRTC audio processing / AEC constraints、VAD options、diarization vs speaker verification、target-speaker extraction、local-only acoustic classification、double-talk detection、no-self-trigger under speakers vs headset、environmental sound classification、low-latency TTS segmenting、prefix-consistent early TTS、privacy-preserving voice memory。

Research backlog: WebRTC audio processing / AEC constraints, VAD options, diarization vs speaker verification, target-speaker extraction, local-only acoustic classification, double-talk detection, no-self-trigger under speakers vs headset, environmental sound classification, low-latency TTS segmenting, prefix-consistent early TTS, and privacy-preserving voice memory.

研究输出必须是 plan/decision/evidence，不应直接变成模型下载、provider 调用、API key 使用、真实音频上传或 runtime route 变更。

Research output must be plan/decision/evidence, not direct model downloads, provider calls, API key use, real-audio upload, or runtime route changes.

## 29. High-Risk Assumptions to Validate

高风险假设：browser AEC 足够好；Owner 使用 headset 或稳定 speaker/mic path；SenseVoice ASR final latency 稳定；CosyVoice first segment latency 可达目标；no-self-trigger 能从 synthetic 扩展到真实房间；unknown speaker 可以安全忽略；ASR transcript 足够可靠可用于 memory；early TTS 不会说出后面被推翻的文本；auto-export 总能捕获足够证据；Owner UX notes 可以系统化。

High-risk assumptions: browser AEC is good enough; Owner uses headset or a stable speaker/mic path; SenseVoice ASR final latency remains stable; CosyVoice first segment latency can meet targets; no-self-trigger scales from synthetic evidence to real rooms; unknown speaker can be safely ignored; ASR transcript is reliable enough for memory; early TTS will not speak text later contradicted; auto-export always captures enough evidence; and Owner UX notes can be made systematic.

每条假设都应绑定未来 evidence WP 或 DEC，而不是在实现里默认成立。

Each assumption should be tied to a future evidence WP or DEC, not silently assumed inside implementation.

## 30. Owner Decisions Required

Owner 需要明确决策：strict single-owner default yes/no；guest-aware mode 是否进入 MVP；group mode 是否后置；unknown speaker interrupt policy；unknown speaker 是否可能触发 JOI response；environment events 只影响 emotion 还是也影响 turn state；non-Owner voice privacy policy；local-only acoustic processing requirement；headset recommendation for full-duplex testing；memory eligibility threshold。

Owner decisions required: strict single-owner default yes/no; whether guest-aware mode belongs in MVP; whether group mode is deferred; unknown speaker interrupt policy; whether unknown speaker may ever trigger JOI response; whether environment events affect only emotion or also turn state; privacy policy for non-Owner voice; local-only acoustic processing requirement; headset recommendation for full-duplex testing; and memory eligibility threshold.

在这些决策前，工程默认值应保守：single-owner、unknown speaker no-memory、low-confidence no interrupt/no memory、no biometric enrollment、no raw audio retention。

Before these decisions, engineering defaults should stay conservative: single-owner, unknown speaker no-memory, low-confidence no interrupt/no memory, no biometric enrollment, and no raw audio retention.

## 31. DEC Required Before Implementation

未来 DEC candidates：`Acoustic Frontend / Interrupt Classification DEC`、`Target Speaker / Multi-Speaker Policy DEC`、`Voice Memory Eligibility / Privacy DEC`、`Full-Duplex Turn State Machine DEC`、`First Speakable Chunk / Early TTS DEC`、`Barge-in / Cancel Contract DEC`、`Prosody Hint Lane DEC`。

Future DEC candidates: `Acoustic Frontend / Interrupt Classification DEC`, `Target Speaker / Multi-Speaker Policy DEC`, `Voice Memory Eligibility / Privacy DEC`, `Full-Duplex Turn State Machine DEC`, `First Speakable Chunk / Early TTS DEC`, `Barge-in / Cancel Contract DEC`, and `Prosody Hint Lane DEC`.

重要编号说明：DEC-148 已用于 `VOICE_SPEAKABLE_OUTPUT_CONTRACT`。First Speakable Chunk / Early TTS governance 必须先检查 `DECISION_LOG.md` 的最新编号，预计使用下一个可用编号，可能是 DEC-149，但不得未经检查复用编号。

Important numbering note: DEC-148 is already assigned to `VOICE_SPEAKABLE_OUTPUT_CONTRACT`. First Speakable Chunk / Early TTS governance must check the latest `DECISION_LOG.md` number first, likely use the next available DEC id such as DEC-149, and must never reuse a number without verification.

## 32. Immediate Recommendation

不要继续 feature-level patching；不要先启动 local LLM；不要在 speakable/E2E 与产品系统契约完成前启动 early TTS；本文件 landing 后，下一技术 WP 应是 `WP-JOI-VOICE-SPEAKABLE-TEXT-INTERNAL-PHRASE-SANITIZER-E2E-REGRESSION-FIX-01` / DEC-148 相关 speakable E2E smoke，或 `WP-JOI-REALTIME-VOICE-LATENCY-BASELINE-V2-01`，而不是直接扩展模型路线。

Do not continue feature-level patching; do not start with a local LLM; do not start early TTS before speakable/E2E and product-system contracts are documented. After this document lands, the next technical WP should be a speakable E2E smoke/regression path around DEC-148 or `WP-JOI-REALTIME-VOICE-LATENCY-BASELINE-V2-01`, not a direct model-route expansion.

本计划应指导未来 1–2 个月 voice work：先把“能安全说、能证明说了、能知道是不是 Owner、能知道该不该打断、能知道该不该存记忆”这些基础契约补齐，再追求更激进的 full-duplex latency、early TTS、prosody 和 multi-speaker。

This plan should guide the next 1–2 months of voice work: first complete the foundational contracts for safe speech, truthful playback evidence, Owner likelihood, interruption eligibility, and memory eligibility; then pursue more aggressive full-duplex latency, early TTS, prosody, and multi-speaker behavior.

## Reference Notes / 参考资料

本节只记录公开资料对架构的启发，不导入外部代码，不复制长文本，不改变 JOI 当前实现。重点结论：浏览器和 RTC 标准把 echo cancellation、noise suppression、AGC、device capabilities、autoplay/playback promise、device switching、connection state、stats 等都作为可观测能力和失败面；成熟 speech/diarization 文档把“分离说话人”和“确认身份”视为不同问题；realtime API/RTC 架构强调 audio event、turn detection 和 transport state 应独立于最终文本生成。

This section records only architectural takeaways from public sources. It imports no external code, copies no long passages, and changes no JOI implementation. The key lesson is that browser and RTC standards treat echo cancellation, noise suppression, AGC, device capabilities, autoplay/playback promises, device switching, connection state, and stats as observable capabilities and failure surfaces; mature speech/diarization docs separate “speaker separation” from “identity verification”; realtime API/RTC architectures separate audio events, turn detection, and transport state from final text generation.

| Source | URL | JOI takeaway |
| --- | --- | --- |
| W3C Media Capture and Streams | https://www.w3.org/TR/mediacapture-streams/ | Browser capture has constraints/capabilities; JOI should evidence actual device/audio mode instead of assuming it. |
| MDN `HTMLMediaElement.play()` | https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/play | Playback is asynchronous and can reject; server-side TTS success is not audible truth. |
| MDN Autoplay guide | https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay | Browser autoplay policy is a product failure mode requiring explicit UX/evidence handling. |
| MDN `HTMLMediaElement.setSinkId()` | https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/setSinkId | Output device selection/switching is a real browser capability and failure surface. |
| MDN `MediaDevices.enumerateDevices()` | https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/enumerateDevices | Device enumeration is permission-sensitive; degraded behavior must handle missing labels/devices. |
| MDN `devicechange` event | https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/devicechange_event | Device changes can occur mid-session; JOI needs mode revalidation. |
| IETF RFC 7874 WebRTC Audio | https://datatracker.ietf.org/doc/html/rfc7874 | WebRTC audio systems treat echo cancellation/noise suppression/codec behavior as core audio requirements, not optional UX polish. |
| W3C WebRTC Statistics | https://www.w3.org/TR/webrtc-stats/ | Jitter, packets, and media stats are evidence surfaces for degraded-mode decisions. |
| MDN `RTCPeerConnection.getStats()` | https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/getStats | RTC pipelines expose transport/media stats that JOI can mirror conceptually even before RTC migration. |
| MDN `RTCPeerConnection.connectionState` | https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/connectionState | Connection state should drive degraded/reconnect behavior instead of hidden stalls. |
| Microsoft Azure Speech diarization documentation | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/get-started-stt-diarization | Diarization identifies speaker turns; it is not the same as Owner verification. |
| Google Cloud Speech-to-Text speaker diarization | https://cloud.google.com/speech-to-text/docs/multiple-voices | Speaker labels are useful evidence but must not become implicit identity or memory eligibility. |
| OpenAI Realtime API guide | https://platform.openai.com/docs/guides/realtime | Realtime voice systems separate session/audio events, turn detection, model output, and playback concerns. |
