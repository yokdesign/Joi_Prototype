# Doc 128 - JOI Voice Micro-response Owner Actual Listening Result Record / JOI 语音微回应 Owner 实际听感结果记录

## 1. 标题 / Title

本文记录 `WP-VOICE-DUPLEX-10N-MICRO-RESPONSE-OWNER-ACTUAL-LISTENING-RESULT-RECORD` 的 Owner 实际听感结果。

This document records the Owner actual listening result for `WP-VOICE-DUPLEX-10N-MICRO-RESPONSE-OWNER-ACTUAL-LISTENING-RESULT-RECORD`.

## 2. 状态 / Status

状态：Owner actual listening result recorded；Owner listening feedback: `partial_reviewed_insufficient_coverage`；Owner acceptance scope: listed canned voice items only, as partial heard/reference items。

Status: Owner actual listening result recorded; Owner listening feedback: `partial_reviewed_insufficient_coverage`; Owner acceptance scope: listed canned voice items only, as partial heard/reference items.

本 WP 是 docs-only listening result record，不是 DEC，不新增功能，不改变 runtime、Debug Console、audio route、provider、endpoint、WebSocket、Unity、mixer、AEC 或 barge-in 行为。

This WP is a docs-only listening result record. It is not a DEC, adds no functionality, and changes no runtime, Debug Console, audio route, provider, endpoint, WebSocket, Unity, mixer, AEC, or barge-in behavior.

## 3. 执行上下文 / Execution Context

执行端：Win11 Codex Goal Mode，经 Remote SSH 到 HIMO-KL-JOI，在 `/home/agent/Joi_Prototype` 进行 docs-only landing。

Execution side: Win11 Codex Goal Mode through Remote SSH to HIMO-KL-JOI, performing docs-only landing in `/home/agent/Joi_Prototype`.

HIMO-KL-JOI repo 仍是唯一工程 source of truth；本 WP 未直接编辑 Google Drive mirror。

The HIMO-KL-JOI repository remains the sole engineering source of truth; this WP did not directly edit the Google Drive mirror.

## 4. 基线 / Baseline

本 WP 的起始基线为 `265085b docs(voice): record micro-response owner listening feedback`。

The starting baseline for this WP is `265085b docs(voice): record micro-response owner listening feedback`.

该基线对应 10M，10M 将 Owner listening feedback 记录为 `pending`，因为当时没有 explicit actual listening result。

That baseline corresponds to 10M, which recorded Owner listening feedback as `pending` because no explicit actual listening result was available then.

## 5. 范围 / Scope

本 WP 只允许新增本 Owner actual listening result record，并更新 `Docs/DOC_MANIFEST.json`、`CHANGELOG.md` 与 `WORKING_ON.md`。

This WP may only add this Owner actual listening result record and update `Docs/DOC_MANIFEST.json`, `CHANGELOG.md`, and `WORKING_ON.md`.

本 WP 不修改 `src/**`、`tests/**`、`public/**`、endpoint、route、WebSocket schema/message、`ClientMessage` / `ServerMessage`、`SessionRecord` / `session.payload`、`DuplexOrchestrator`、provider interface、`CosyVoiceTtsProvider`、artifact/audio route、OPC、Unity、playback、mixer、AEC 或 barge-in path。

This WP changes no `src/**`, `tests/**`, `public/**`, endpoint, route, WebSocket schema/message, `ClientMessage` / `ServerMessage`, `SessionRecord` / `session.payload`, `DuplexOrchestrator`, provider interface, `CosyVoiceTtsProvider`, artifact/audio route, OPC, Unity, playback, mixer, AEC, or barge-in path.

## 6. Owner 听感证据 / Owner Listening Evidence

Owner 在 chat 中明确表示已经听到五个 canned voice items：`我在`、`慢慢说`、`没关系`、`我听着`、`不用急`。

The Owner explicitly stated in chat that five canned voice items were heard: `我在`, `慢慢说`, `没关系`, `我听着`, and `不用急`.

Owner 同时说明，这五项只是此前已确认 canned voice items 的一个子集，远远不够 JOI 使用。

The Owner also stated that these five items are only a subset of previously confirmed canned voice items and are far from enough for Joi.

Owner 的产品判断是：JOI 是长期陪伴产品，如果 micro-response 只有大约五种变化，会变得重复、可预测，削弱在场感，并可能触发恐怖谷 / uncanny valley 感受。

The Owner's product judgment is that Joi is a long-term companionship product; if micro-response has only around five variations, it will become repetitive and predictable, weaken presence, and may trigger an uncanny-valley feeling.

## 7. 精确听过条目 / Exact Listened Items

Owner 听过的条目是：`我在`、`慢慢说`、`没关系`、`我听着`、`不用急`。

The exact items heard by the Owner are: `我在`, `慢慢说`, `没关系`, `我听着`, and `不用急`.

本记录不声称 Owner 听过未列出的 asset，也不声称未列出 asset 被接受、拒绝、保留或进入 runtime readiness。

This record does not claim that the Owner heard any unlisted asset, nor does it claim that any unlisted asset was accepted, rejected, retained, or moved into runtime readiness.

## 8. Owner 反馈摘要 / Owner Feedback Summary

Owner listening feedback: `partial_reviewed_insufficient_coverage`。

Owner listening feedback: `partial_reviewed_insufficient_coverage`.

反馈含义是：实际听感已经发生，五个 listed items 可以作为 partial heard/reference items 记录，但 micro-response 覆盖范围明显不足。

The meaning is: actual listening occurred, and the five listed items may be recorded as partial heard/reference items, but micro-response coverage is clearly insufficient.

该反馈不是对整个 playback infrastructure 的否定；它否定的是当前 asset coverage 足以支撑 JOI 长期陪伴产品体验这一结论。

This feedback does not reject the whole playback infrastructure; it rejects the conclusion that the current asset coverage is sufficient for Joi's long-term companionship product experience.

## 9. 接受范围 / Acceptance Scope

Acceptance scope: listed canned voice items only, as partial heard/reference items。

Acceptance scope: listed canned voice items only, as partial heard/reference items.

这些条目可作为下一阶段 coverage planning 的已听过参考样本，但不能被提升为完整 micro-response library acceptance。

These items may be used as heard reference samples for the next coverage-planning stage, but must not be promoted into full micro-response library acceptance.

本 WP 不声明 runtime playback acceptance，不声明 product playback acceptance，也不声明 Unity playback、mixer、AEC、barge-in 或 runtime-triggered playback acceptance。

This WP does not claim runtime playback acceptance, product playback acceptance, Unity playback acceptance, mixer acceptance, AEC acceptance, barge-in acceptance, or runtime-triggered playback acceptance.

## 10. 覆盖判断 / Coverage Judgment

Broader asset coverage: not accepted。

Broader asset coverage: not accepted.

长期陪伴需要显著更宽的 micro-response asset library，覆盖 acknowledgement、presence、pause、concern、neutral、repair、boundary-softening、listening-continuation、silence-holding 等多个类别。

Long-term companionship requires a substantially broader micro-response asset library across categories such as acknowledgement, presence, pause, concern, neutral, repair, boundary-softening, listening-continuation, and silence-holding.

当前五项不足以覆盖真实陪伴场景中的语气、距离、情绪强度、上下文差异、冷却和重复规避需求。

The current five items are not enough to cover tone, distance, emotional intensity, contextual variation, cooldown, and repetition-avoidance needs in real companionship scenarios.

## 11. 恐怖谷与重复风险 / Uncanny Valley And Repetition Risk

少量固定 micro-response 会让 Joi 变得机械、可预测，并削弱“她真的在听”的感受。

A tiny fixed set of micro-responses can make Joi feel mechanical and predictable, weakening the sense that “she is really listening.”

重复和窄变化会把 micro-response 从 presence signal 变成 pattern signal：Owner 可能很快听出模板，从而产生距离感或 uncanny valley。

Repetition and narrow variation can turn micro-response from a presence signal into a pattern signal: the Owner may quickly hear the template, creating distance or an uncanny-valley effect.

因此，coverage expansion 应先于 runtime playback、product-level playback 或 registry promotion。

Therefore, coverage expansion should happen before runtime playback, product-level playback, or registry promotion.

## 12. 接受 / 确认事项 / What Is Accepted Or Confirmed

确认事项一：Owner 实际听过 listed five items。

Confirmed item one: the Owner actually heard the listed five items.

确认事项二：这些条目可作为 partial heard/reference subset 进入后续 coverage planning。

Confirmed item two: these items may enter later coverage planning as a partial heard/reference subset.

确认事项三：10D -> 10F -> 10C -> 10H -> 10J -> 10G 的 dev-only manual review chain 没有因本次听感反馈被整体否定。

Confirmed item three: the 10D -> 10F -> 10C -> 10H -> 10J -> 10G dev-only manual review chain is not rejected wholesale by this listening feedback.

## 13. 仍待确认事项 / What Remains Pending

完整 micro-response asset coverage 仍待扩展和 Owner 分批评审。

Complete micro-response asset coverage remains pending and requires expansion plus batched Owner review.

每类 micro-response 的最低 variants、情绪强度层级、冷却规则、重复规避策略和接受阈值仍待定义。

Minimum variants per category, emotional intensity levels, cooldown rules, repetition-avoidance strategy, and acceptance thresholds remain undefined.

runtime playback readiness、client-visible product playback、Unity playback、mixer / AEC / barge-in 行为仍待独立 DEC / WP。

Runtime playback readiness, client-visible product playback, Unity playback, and mixer / AEC / barge-in behavior remain pending separate DEC / WP work.

## 14. 明确不接受事项 / What Is Explicitly Not Accepted

不接受把五个 heard items 当作 JOI micro-response product coverage 的充分证据。

It is not accepted to treat five heard items as sufficient evidence of JOI micro-response product coverage.

不接受把本次 feedback 解读为 runtime playback、product playback、Unity playback、mixer、AEC、barge-in、OPC / CosyVoice / TTS generation 或 inference acceptance。

It is not accepted to interpret this feedback as acceptance of runtime playback, product playback, Unity playback, mixer, AEC, barge-in, OPC / CosyVoice / TTS generation, or inference.

不接受声称 Owner 已接受 micro-response product experience。

It is not accepted to claim that the Owner accepted the micro-response product experience.

## 15. 当前“现在可以”摘要 / Current Now Can Summary

工程链路现在可以产生并暴露 safe dev-only manual review descriptor。

The engineering chain can now produce and expose a safe dev-only manual review descriptor.

Debug Console 可以渲染 manual review states，包括 absent、disabled、blocked、not-staged 与 ready。

Debug Console can render manual review states, including absent, disabled, blocked, not-staged, and ready.

当 ready descriptor 存在时，Debug Console 可以渲染 manual `<audio controls preload="none">` control。

When a ready descriptor exists, Debug Console can render a manual `<audio controls preload="none">` control.

UI 需要手动用户操作，不会 autoplay，也不会 programmatic `play()`。

The UI requires manual user action, does not autoplay, and does not call programmatic `play()`.

该链路仍是 dev-only/manual-review oriented，Owner 已听过五个 listed canned items。

The chain remains dev-only/manual-review oriented, and the Owner has heard the five listed canned items.

## 16. 当前“仍然不能”摘要 / Current Still Cannot Summary

系统不能被认为已经足够支撑 Joi 长期陪伴产品体验。

The system cannot be considered sufficient for Joi's long-term companionship product experience.

系统不能依赖只有五种 micro-response variations。

The system cannot rely on only five micro-response variations.

系统不能 runtime-trigger playback，不能 autoplay，不能 programmatic `play()`。

The system cannot runtime-trigger playback, autoplay, or call programmatic `play()`.

系统不能调用 OPC、CosyVoice、TTS 或 inference，不能生成音频，不能访问 `/data/joi-voice-lab/**`。

The system cannot call OPC, CosyVoice, TTS, or inference, cannot generate audio, and cannot access `/data/joi-voice-lab/**`.

系统不能暴露 raw source/destination path、transcript、audio、path、client/server/session payload。

The system cannot expose raw source/destination paths, transcripts, audio, paths, or client/server/session payloads.

系统不能发送 client-visible runtime playback events，不能驱动 Unity playback，不能实现 mixer、AEC 或 barge-in behavior。

The system cannot send client-visible runtime playback events, drive Unity playback, or implement mixer, AEC, or barge-in behavior.

## 17. Gate 矩阵 / Gate Matrix

`JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED=true` 只启用 10D metadata staging helper，不授权音频读写或 playback。

`JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED=true` enables only the 10D metadata staging helper and does not authorize audio reads/writes or playback.

`JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED=true` 只启用 10F dev/operator file staging helper，并且仅适用于独立 operator-provided file staging flow。

`JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED=true` enables only the 10F dev/operator file staging helper and only for a separate operator-provided file-staging flow.

`JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true` 启用 dev-only manual playback descriptor boundary，不授权 runtime playback。

`JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true` enables the dev-only manual playback descriptor boundary and does not authorize runtime playback.

`JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true` 允许 dev/manual review descriptor 暴露 safe client-visible audio URL metadata。

`JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true` allows dev/manual review descriptors to expose safe client-visible audio URL metadata.

`JOI_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENABLED=true` 允许 10H source 生成 diagnostics-ready descriptor，并允许 10J snapshot path 附加 safe descriptor。

`JOI_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENABLED=true` allows the 10H source to produce diagnostics-ready descriptors and allows the 10J snapshot path to attach safe descriptors.

`JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` 仍保留给未来 runtime playback DEC；它不是当前 dev-only manual review path 的必需 gate。

`JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` remains reserved for a future runtime playback DEC; it is not required for the current dev-only manual review path.

## 18. 手动评审链 / Manual Review Chain

当前链路为：`10D metadata staging -> 10F file staging helper -> 10C safe playback descriptor -> 10H descriptor source -> 10J debug_snapshot diagnostics -> 10G Debug Console manual review UI`。

The current chain is: `10D metadata staging -> 10F file staging helper -> 10C safe playback descriptor -> 10H descriptor source -> 10J debug_snapshot diagnostics -> 10G Debug Console manual review UI`.

该链路验证的是 dev-only manual review surface，不验证 product-level micro-response coverage。

This chain validates the dev-only manual review surface; it does not validate product-level micro-response coverage.

## 19. 已知限制 / Known Limitations

本记录只归档 Owner chat feedback，不播放音频，不重新评测音色，不读取 audio binary，也不访问 project audio 或 `/data/joi-voice-lab/**`。

This record only archives Owner chat feedback; it plays no audio, does not re-evaluate voice quality, reads no audio binaries, and accesses no project audio or `/data/joi-voice-lab/**` path.

五个 heard items 的文本级 listing 不等于完整 asset identity acceptance；后续 10O 应把 asset ids、category coverage 和 Owner review batch policy 重新梳理清楚。

The text-level listing of five heard items is not equivalent to complete asset-identity acceptance; follow-up 10O should clarify asset ids, category coverage, and Owner review batch policy.

## 20. 延后工作 / Deferred Work

micro-response asset coverage expansion 延后到 `WP-VOICE-DUPLEX-10O-MICRO-RESPONSE-ASSET-COVERAGE-EXPANSION-DEC-AND-PLAN`。

Micro-response asset coverage expansion is deferred to `WP-VOICE-DUPLEX-10O-MICRO-RESPONSE-ASSET-COVERAGE-EXPANSION-DEC-AND-PLAN`.

runtime-triggered playback、client-visible product playback、Unity playback、mixer、AEC、barge-in、registry promotion 与 runtime readiness 都保持 deferred。

Runtime-triggered playback, client-visible product playback, Unity playback, mixer, AEC, barge-in, registry promotion, and runtime readiness all remain deferred.

## 21. 推荐下一 WP / Recommended Next WP

推荐下一 WP：`WP-VOICE-DUPLEX-10O-MICRO-RESPONSE-ASSET-COVERAGE-EXPANSION-DEC-AND-PLAN`。

Recommended next WP: `WP-VOICE-DUPLEX-10O-MICRO-RESPONSE-ASSET-COVERAGE-EXPANSION-DEC-AND-PLAN`.

10O 应定义 required categories、minimum variants per category、emotional intensity levels、cooldown / repetition avoidance needs、Owner review batches、acceptance thresholds、asset generation / reroll strategy，以及 future runtime playback readiness gating。

10O should define required categories, minimum variants per category, emotional intensity levels, cooldown / repetition-avoidance needs, Owner review batches, acceptance thresholds, asset generation / reroll strategy, and future runtime playback readiness gating.

## 22. 红线 / Redlines

本 WP 不改 `src/**`、`tests/**`、`public/**`、endpoint、route、WebSocket schema/message、`ClientMessage` / `ServerMessage`、`SessionRecord` / `session.payload`、`DuplexOrchestrator`、provider interface、`CosyVoiceTtsProvider` 或 artifact/audio route。

This WP changes no `src/**`, `tests/**`, `public/**`, endpoint, route, WebSocket schema/message, `ClientMessage` / `ServerMessage`, `SessionRecord` / `session.payload`, `DuplexOrchestrator`, provider interface, `CosyVoiceTtsProvider`, or artifact/audio route.

本 WP 不触 OPC、CosyVoice、TTS、inference、audio generation、audio playback、Unity、mixer、AEC、barge-in、roadshow signal、HIMO 8891 restart 或 `/data/joi-voice-lab/**`。

This WP does not touch OPC, CosyVoice, TTS, inference, audio generation, audio playback, Unity, mixer, AEC, barge-in, roadshow signal, HIMO 8891 restart, or `/data/joi-voice-lab/**`.

本 WP 不读取、不提交、不 stage audio/model/binary 文件，不触 Walla WEM untracked report，不直接编辑 Google Drive mirror。

This WP does not read, commit, or stage audio/model/binary files, does not touch the Walla WEM untracked report, and does not directly edit the Google Drive mirror.

本 WP 不臆造 broad Owner acceptance，不声明 product-level acceptance，不声明 runtime playback acceptance，不声明未列出 asset 被听过或接受。

This WP does not invent broad Owner acceptance, does not claim product-level acceptance, does not claim runtime playback acceptance, and does not claim unlisted assets were heard or accepted.

## 23. 参考 / References

`Docs/118_JOI_Voice_Micro_Response_Playback_Client_Visible_Audio_DEC_zh.md` 记录 10A / DEC-105 的 dev-only manual playback boundary。

`Docs/118_JOI_Voice_Micro_Response_Playback_Client_Visible_Audio_DEC_zh.md` records the 10A / DEC-105 dev-only manual playback boundary.

`Docs/119_JOI_Voice_Micro_Response_Dev_Only_Manual_Playback_Route_Fit_Plan_zh.md` 记录 10B route-fit plan。

`Docs/119_JOI_Voice_Micro_Response_Dev_Only_Manual_Playback_Route_Fit_Plan_zh.md` records the 10B route-fit plan.

`Docs/120_JOI_Voice_Micro_Response_Review_Asset_Staging_DEC_zh.md` 与 `Docs/121_JOI_Voice_Micro_Response_Review_Asset_File_Staging_DEC_zh.md` 记录 10D / 10F staging governance。

`Docs/120_JOI_Voice_Micro_Response_Review_Asset_Staging_DEC_zh.md` and `Docs/121_JOI_Voice_Micro_Response_Review_Asset_File_Staging_DEC_zh.md` record 10D / 10F staging governance.

`Docs/122_JOI_Voice_Micro_Response_Dev_Manual_Review_UI_DEC_zh.md`、`Docs/123_JOI_Voice_Micro_Response_Manual_Review_Descriptor_Source_DEC_zh.md` 与 `Docs/124_JOI_Voice_Micro_Response_Manual_Review_Descriptor_Snapshot_Integration_DEC_zh.md` 记录 10G / 10H / 10J 的 UI、source 与 snapshot integration boundary。

`Docs/122_JOI_Voice_Micro_Response_Dev_Manual_Review_UI_DEC_zh.md`, `Docs/123_JOI_Voice_Micro_Response_Manual_Review_Descriptor_Source_DEC_zh.md`, and `Docs/124_JOI_Voice_Micro_Response_Manual_Review_Descriptor_Snapshot_Integration_DEC_zh.md` record the 10G / 10H / 10J UI, source, and snapshot integration boundaries.

`Docs/125_JOI_Voice_Micro_Response_Manual_Review_Debug_Console_Owner_Validation_zh.md`、`Docs/126_JOI_Voice_Micro_Response_Owner_Manual_Listening_Review_zh.md` 与 `Docs/127_JOI_Voice_Micro_Response_Owner_Listening_Feedback_Record_zh.md` 记录 10K / 10L / 10M 的 Owner validation、manual listening review package 与 pending feedback state。

`Docs/125_JOI_Voice_Micro_Response_Manual_Review_Debug_Console_Owner_Validation_zh.md`, `Docs/126_JOI_Voice_Micro_Response_Owner_Manual_Listening_Review_zh.md`, and `Docs/127_JOI_Voice_Micro_Response_Owner_Listening_Feedback_Record_zh.md` record the 10K / 10L / 10M Owner validation, manual listening review package, and pending feedback state.
