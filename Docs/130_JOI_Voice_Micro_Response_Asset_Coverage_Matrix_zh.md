# Doc 130 - JOI Voice Micro-response Asset Coverage Matrix / JOI 语音微回应资产覆盖矩阵

Status: Operational - Coverage matrix implementation - Non-DEC - Docs/metadata-only - No audio
状态：Operational - 覆盖矩阵落地 - 非 DEC - docs/metadata-only - 不生成音频

WP: `WP-VOICE-DUPLEX-10P-MICRO-RESPONSE-COVERAGE-MATRIX-IMPLEMENT`
Baseline: `38d6696 docs(voice): plan micro-response coverage expansion`
Execution side: Win11 Codex -> HIMO-KL-JOI
Date: 2026-06-06
Repo: `/home/agent/Joi_Prototype`
Decision class: docs/metadata-only implementation of DEC-111 coverage plan; NOT a new DEC
Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`

## 1. 标题 / Title

本文是 JOI 语音微回应资产覆盖矩阵，用于把 DEC-111 / 10O 的 coverage expansion 结论落成可审阅、可扩展、可追踪的文本候选表。

This document is the Joi Voice micro-response asset coverage matrix. It turns the DEC-111 / 10O coverage expansion decision into a reviewable, extensible, and traceable candidate text matrix.

本文不是音频生成记录，不是 registry JSON，不是 runtime playback 授权，也不是新的 endpoint、WebSocket、provider、Unity、mixer、AEC 或 barge-in 设计。

This document is not an audio generation record, not a registry JSON file, not runtime playback authorization, and not a new endpoint, WebSocket, provider, Unity, mixer, AEC, or barge-in design.

## 2. 状态 / Status

状态为 Operational，含义是 coverage matrix 已作为 docs/metadata-only artifact 落地，供后续 Owner 文本语气审阅、候选批次准备和 runtime readiness gate 评估使用。

Operational status means this coverage matrix has landed as a docs/metadata-only artifact for future Owner text/tone review, candidate batch preparation, and runtime readiness gate evaluation.

所有候选在本 WP 中默认 `runtime_ready=no`。任何 candidate 被列入本矩阵，都不代表它已经生成音频、通过 Owner 听感、进入 registry、可被 UI 播放、或可由 runtime 自动触发。

Every candidate in this WP defaults to `runtime_ready=no`. Listing a candidate in this matrix does not mean it has generated audio, passed Owner listening, entered a registry, become UI-playable, or become runtime-triggerable.

## 3. 执行上下文 / Execution Context

本 WP 由 Win11 Codex 通过 Remote SSH 在 HIMO-KL-JOI canonical repo 执行。HIMO-KL-JOI `/home/agent/Joi_Prototype` 是唯一工程 source of truth。

This WP is executed by Win11 Codex through Remote SSH in the HIMO-KL-JOI canonical repo. HIMO-KL-JOI `/home/agent/Joi_Prototype` is the sole engineering source of truth.

本 WP 不访问 `/data/joi-voice-lab/**`，不触 OPC，不调用 TTS，不运行 inference，不生成或读取任何音频，不接 runtime，不修改任何实现文件。

This WP does not access `/data/joi-voice-lab/**`, touch OPC, call TTS, run inference, generate or read audio, connect runtime, or modify any implementation file.

## 4. 基线 / Baseline

起始基线为 `38d6696 docs(voice): plan micro-response coverage expansion`，对应 `WP-VOICE-DUPLEX-10O-MICRO-RESPONSE-ASSET-COVERAGE-EXPANSION-DEC-AND-PLAN`。

The starting baseline is `38d6696 docs(voice): plan micro-response coverage expansion`, corresponding to `WP-VOICE-DUPLEX-10O-MICRO-RESPONSE-ASSET-COVERAGE-EXPANSION-DEC-AND-PLAN`.

该基线中的 Doc129 / DEC-111 已决定：当前五个已听过条目只构成 partial heard/reference subset，长期陪伴产品必须先扩展结构化 coverage set，再讨论 runtime playback。

Doc129 / DEC-111 at that baseline decided that the current five heard items are only a partial heard/reference subset. A long-term companionship product must expand a structured coverage set before runtime playback can be reconsidered.

## 5. 范围 / Scope

本 WP 只新增本 coverage matrix 文档，并更新 `Docs/DOC_MANIFEST.json`、`CHANGELOG.md` 与 `WORKING_ON.md`。

This WP only adds this coverage matrix document and updates `Docs/DOC_MANIFEST.json`, `CHANGELOG.md`, and `WORKING_ON.md`.

本 WP 不修改 `src/**`、`tests/**`、`public/**`、endpoint、route、WebSocket schema/message、`ClientMessage` / `ServerMessage`、`SessionRecord` / `session.payload`、`DuplexOrchestrator`、provider interface、`CosyVoiceTtsProvider`、artifact/audio route、Unity、playback、mixer、AEC 或 barge-in path。

This WP changes no `src/**`, `tests/**`, `public/**`, endpoint, route, WebSocket schema/message, `ClientMessage` / `ServerMessage`, `SessionRecord` / `session.payload`, `DuplexOrchestrator`, provider interface, `CosyVoiceTtsProvider`, artifact/audio route, Unity, playback, mixer, AEC, or barge-in path.

## 6. DEC-111 / 10O 依据 / DEC-111 / 10O Rationale

10O / DEC-111 选择 Option B：在任何 runtime playback DEC 恢复之前，先建立结构化 micro-response minimum coverage set。

10O / DEC-111 selected Option B: before any runtime playback DEC resumes, Joi must first establish a structured micro-response minimum coverage set.

该决定的关键理由是，五项已听条目会在长期陪伴场景中快速重复、可预测，并削弱在场感。coverage 不足本身就是产品风险，而不是单纯的音频数量问题。

The key rationale is that five heard items would quickly become repetitive and predictable in long-term companionship, weakening presence. Insufficient coverage is a product risk, not merely an audio count issue.

本矩阵把 DEC-111 的目标拆成十个 category、五十五个候选文本、Batch 01 审阅集合、review state 定义、cooldown policy、acceptance threshold 与 runtime readiness gate。

This matrix decomposes the DEC-111 target into ten categories, fifty-five candidate texts, a Batch 01 review set, review state definitions, cooldown policy, acceptance thresholds, and a runtime readiness gate.

## 7. 已吸收的 Owner 反馈 / Owner Feedback Incorporated

Owner 已实际听过五个 canned voice items：`我在`、`慢慢说`、`没关系`、`我听着`、`不用急`。

The Owner has actually heard five canned voice items: `我在`, `慢慢说`, `没关系`, `我听着`, and `不用急`.

这些条目在本矩阵中保留为 anchors，但标记为 `owner_review_state=partial_heard_reference`、`runtime_ready=no`。它们不被升级为 full product acceptance。

These items are retained as anchors in this matrix, but they are marked `owner_review_state=partial_heard_reference` and `runtime_ready=no`. They are not upgraded into full product acceptance.

Owner 的核心反馈是：五个变化远远不够长期陪伴产品，重复和可预测会造成 presence 弱化与 uncanny-valley 风险。

The Owner's core feedback is that five variations are far from enough for a long-term companionship product; repetition and predictability would weaken presence and raise uncanny-valley risk.

## 8. 覆盖目标 / Coverage Goals

第一目标是建立 `30-50` 个可进入 Owner 审阅的 variants。本 WP 先给出 55 个文本候选，以便后续从中筛出 20-30 项 Batch 01。

The first target is to establish `30-50` variants that can enter Owner review. This WP proposes 55 text candidates so the next WP can prepare a 20-30 item Batch 01 from them.

中期目标是 `80-120` 个 variants，覆盖更长的陪伴场景、更细的情绪强度、更丰富的 similarity family 与更可靠的 cooldown 分布。

The medium-term target is `80-120` variants, covering longer companionship scenarios, finer emotional intensity, richer similarity families, and more reliable cooldown distribution.

runtime playback 重新考虑的首个 gate 至少需要 30 个 accepted/retained reviewed variants，且 category 分布不能失衡。更稳的 gate 约为 40 个 accepted variants，并要求 category 与 intensity 平衡。

The first runtime playback reconsideration gate requires at least 30 accepted/retained reviewed variants with balanced category distribution. A stronger gate is around 40 accepted variants with both category and intensity balance.

## 9. 类别分类 / Category Taxonomy

本矩阵覆盖十类：presence / 在场确认、continue / 继续倾听、reassurance / 安抚陪伴、low-interruption acknowledgement / 低打扰回应、emotional holding / 情绪接住、thinking / 理解与思考、soft transition / 温柔转场、gentle boundary / 温柔边界、repair / 关系修复、silence / 沉默陪伴。

This matrix covers ten categories: presence, continue, reassurance, low-interruption acknowledgement, emotional holding, thinking, soft transition, gentle boundary, repair, and silence.

每个 category 至少 5 项，前五类各 6 项，后五类各 5 项，总计 55 项。这样可以避免第一批审阅只集中在“我在 / 好 / 嗯”这类窄模式上。

Each category has at least 5 items; the first five categories have 6 items each, and the last five categories have 5 items each, for a total of 55 items. This avoids a first review set that only concentrates on narrow patterns such as `我在`, `好`, or `嗯`.

## 10. 矩阵字段 / Matrix Fields

每行包含 `matrix_id`、`category`、`intent`、`candidate_text`、`intensity`、`length_tier`、`interruptiveness`、`relationship_function`、`suggested_use_context`、`avoid_when`、`cooldown_family`、`similarity_family`、`first_batch_candidate`、`owner_review_state`、`runtime_ready` 与 `notes`。

Each row includes `matrix_id`, `category`, `intent`, `candidate_text`, `intensity`, `length_tier`, `interruptiveness`, `relationship_function`, `suggested_use_context`, `avoid_when`, `cooldown_family`, `similarity_family`, `first_batch_candidate`, `owner_review_state`, `runtime_ready`, and `notes`.

`intensity` 使用 low / medium / warm-high；`length_tier` 使用 micro / short / medium；`interruptiveness` 使用 very-low / low / medium。这些字段服务于未来审阅和冷却策略，不是 runtime implementation。

`intensity` uses low / medium / warm-high; `length_tier` uses micro / short / medium; `interruptiveness` uses very-low / low / medium. These fields support future review and cooldown policy; they are not runtime implementation.

## 11. 第一扩展矩阵 / First Expansion Matrix

下表是 10P 的第一版 coverage matrix。它只记录文本候选与治理 metadata，不记录音频文件、路径、sha256、duration、provider payload 或 runtime state。

The table below is the first 10P coverage matrix. It records only candidate text and governance metadata, not audio files, paths, sha256 values, duration, provider payloads, or runtime state.

| matrix_id | category | intent | candidate_text | intensity | length_tier | interruptiveness | relationship_function | suggested_use_context | avoid_when | cooldown_family | similarity_family | first_batch_candidate | owner_review_state | runtime_ready | notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MRX-PRE-001 | presence / 在场确认 | 确认 Joi 仍在场 | 我在 | low | micro | very-low | presence | 用户停顿、迟疑、确认是否仍有人听 | 用户正在连续表达或需要完整沉默 | presence_core | presence_i_am_here | yes | partial_heard_reference | no | 10N 已听参考项；不等于完整产品接受 |
| MRX-PRE-002 | presence / 在场确认 | 轻声在场 | 在呢 | low | micro | very-low | presence | 轻微停顿后的低打扰确认 | 正式、严肃或高压语境 | presence_core | presence_soft_here | yes | pending | no | 更口语，但需确认是否过亲近 |
| MRX-PRE-003 | presence / 在场确认 | 在场并轻微承接 | 嗯，我在 | low | short | low | presence | 用户需要确认有人接住时 | 用户语速很快或正在爆发式表达 | presence_core | presence_i_am_here | yes | pending | no | 可替代单句我在，降低话没说完感 |
| MRX-PRE-004 | presence / 在场确认 | 持续在场 | 我还在 | low | short | low | presence | 长停顿后防止掉线感 | 刚开始对话或用户没有寻找在场确认 | presence_core | presence_still_here | no | pending | no | 需要避免像系统保活提示 |
| MRX-PRE-005 | presence / 在场确认 | 更明确的位置感 | 我在这里 | medium | short | low | presence | 用户显得孤独或寻找陪伴时 | 过度亲密会造成压力的语境 | presence_warm | presence_location | no | pending | no | 暖度更高，冷却应更长 |
| MRX-PRE-006 | presence / 在场确认 | 不离开感 | 我没有走开 | medium | medium | low | presence | 用户担心被忽略或中断后回来 | 普通闲聊或首次回应 | presence_warm | presence_not_left | no | pending | no | 承诺感较强，需谨慎使用 |
| MRX-CON-001 | continue / 继续倾听 | 允许用户慢慢继续 | 慢慢说 | low | micro | very-low | hold | 用户停顿但可能还想继续 | 用户明确要求结论或操作 | continue_core | continue_slow | yes | partial_heard_reference | no | 10N 已听参考项；不等于完整产品接受 |
| MRX-CON-002 | continue / 继续倾听 | 表明正在倾听 | 我听着 | low | micro | very-low | hold | 用户需要继续叙述而非建议 | 用户正在等待系统回答 | continue_core | continue_listening | yes | partial_heard_reference | no | 10N 已听参考项；不等于完整产品接受 |
| MRX-CON-003 | continue / 继续倾听 | 邀请继续 | 你说 | low | micro | low | hold | 用户短暂停住、需要一点空间继续 | 用户处于压力中且不想被催促 | continue_prompt | continue_you_say | yes | pending | no | 略有指令感，需听感验证 |
| MRX-CON-004 | continue / 继续倾听 | 给继续空间 | 继续说也可以 | low | short | low | hold | 用户犹豫是否还可以继续 | 用户已经明确想停下 | continue_core | continue_allowed | no | pending | no | 更柔和，但长度稍长 |
| MRX-CON-005 | continue / 继续倾听 | 慢节奏表达支持 | 可以慢慢讲 | low | short | low | hold | 用户讲述复杂或情绪化内容 | 需要立刻执行命令的任务流 | continue_core | continue_slow | no | pending | no | 适合慢速表达场景 |
| MRX-CON-006 | continue / 继续倾听 | 完整听完承诺 | 我会听完 | medium | short | low | hold | 用户担心被打断或不被听完 | 轻量闲聊或需要快速反馈 | continue_warm | continue_finish | no | pending | no | 承诺感较强，需低频 |
| MRX-REA-001 | reassurance / 安抚陪伴 | 降低压力 | 没关系 | low | micro | very-low | soothe | 用户表达失误、暂停或轻微自责 | 涉及真实风险或需要明确边界时 | reassure_core | reassure_okay | yes | partial_heard_reference | no | 10N 已听参考项；不等于完整产品接受 |
| MRX-REA-002 | reassurance / 安抚陪伴 | 解除时间压力 | 不用急 | low | micro | very-low | soothe | 用户说不清或需要整理 | 用户需要紧急处理安全问题 | reassure_core | reassure_no_rush | yes | partial_heard_reference | no | 10N 已听参考项；不等于完整产品接受 |
| MRX-REA-003 | reassurance / 安抚陪伴 | 更短不急 | 不急 | low | micro | very-low | soothe | 短停顿、轻压力场景 | 用户已要求快速回复 | reassure_core | reassure_no_rush | yes | pending | no | 可作为不用急的短变体 |
| MRX-REA-004 | reassurance / 安抚陪伴 | 慢速安抚 | 慢慢来 | low | micro | low | soothe | 用户紧绷或表达混乱时 | 用户厌恶被安慰或需要事实答案 | reassure_core | reassure_slow | no | pending | no | 常见但安全，需避免重复 |
| MRX-REA-005 | reassurance / 安抚陪伴 | 先降速 | 先缓一缓 | medium | short | low | soothe | 用户速度过快或情绪上升时 | 用户还在连续说话、不能插入时 | reassure_pause | reassure_slow | no | pending | no | 可兼作轻边界 |
| MRX-REA-006 | reassurance / 安抚陪伴 | 接纳当前状态 | 这样也可以 | medium | short | low | soothe | 用户担心自己表达不够好时 | 用户需要纠错或事实澄清时 | reassure_accept | reassure_okay | no | pending | no | 避免用于错误事实认可 |
| MRX-ACK-001 | low-interruption acknowledgement / 低打扰回应 | 极短承接 | 嗯 | low | micro | very-low | acknowledge | 用户正在说，系统只需轻接一下 | ASR 容易误触发或重复嗯过多时 | ack_core | ack_hmm | yes | pending | no | 文本项；实际音频需避免 generation failed |
| MRX-ACK-002 | low-interruption acknowledgement / 低打扰回应 | 轻微连续承接 | 嗯嗯 | low | micro | very-low | acknowledge | 用户需要一点被听见的反馈 | 过度频繁会显得敷衍时 | ack_core | ack_hmm | yes | pending | no | 需避免 08C/R2 中已指出的问题版本 |
| MRX-ACK-003 | low-interruption acknowledgement / 低打扰回应 | 中性确认 | 好 | low | micro | very-low | acknowledge | 低风险流程确认或轻承接 | 情绪脆弱时可能太硬 | ack_neutral | ack_ok | yes | pending | no | 需按 category 与 neutral 好区分 |
| MRX-ACK-004 | low-interruption acknowledgement / 低打扰回应 | 信息接收 | 知道了 | low | short | low | acknowledge | 用户提供事实或偏好后 | 情绪表达中可能像客服 | ack_neutral | ack_understood | no | pending | no | 客服感风险需听感确认 |
| MRX-ACK-005 | low-interruption acknowledgement / 低打扰回应 | 倾听中 | 在听 | low | micro | very-low | acknowledge | 用户连续表达时的短反馈 | 用户明确要求沉默或不要插话 | ack_presence | ack_listening | no | pending | no | 兼具 presence，但保持低打扰 |
| MRX-ACK-006 | low-interruption acknowledgement / 低打扰回应 | 理解到位 | 明白 | low | micro | low | acknowledge | 用户给出明确信息后 | 复杂情绪尚未被接住时 | ack_understanding | ack_understood | no | pending | no | 可能过理性，需控制场景 |
| MRX-EMO-001 | emotional holding / 情绪接住 | 轻识别难受 | 听起来有点难受 | medium | medium | medium | hold | 用户描述挫败、难过或压力 | 用户只想快速完成任务 | emotion_soft | emotion_difficult | yes | pending | no | 避免诊断，只做轻观察 |
| MRX-EMO-002 | emotional holding / 情绪接住 | 承认困难 | 这不容易 | medium | short | low | hold | 用户表达负担或努力 | 普通事实讨论 | emotion_soft | emotion_difficult | yes | pending | no | 短而克制 |
| MRX-EMO-003 | emotional holding / 情绪接住 | 辛苦承接 | 辛苦了 | medium | micro | low | hold | 用户描述消耗或持续努力 | 用户不喜欢被安慰或是轻松话题 | emotion_warm | emotion_tired | yes | pending | no | 暖度较高，需冷却 |
| MRX-EMO-004 | emotional holding / 情绪接住 | 有限理解 | 我懂一点 | medium | short | low | hold | 用户想被理解但不需要长回答 | 用户质疑系统是否真正理解时 | emotion_warm | emotion_understand | no | pending | no | 避免过度声称完全理解 |
| MRX-EMO-005 | emotional holding / 情绪接住 | 承认疲惫 | 这会让人累 | medium | short | low | hold | 用户讲长期压力或反复消耗 | 用户需要解决方案优先时 | emotion_soft | emotion_tired | no | pending | no | 自然但需避免替用户定性过重 |
| MRX-EMO-006 | emotional holding / 情绪接住 | 温暖肯定支撑 | 你已经撑了一会儿 | warm-high | medium | medium | hold | 用户明显疲惫、持续忍耐后 | 轻量闲聊或早期关系 | emotion_warm | emotion_endurance | no | pending | no | warm-high，必须长冷却 |
| MRX-THK-001 | thinking / 理解与思考 | 思考占位 | 我想想 | low | micro | low | think | 系统需要短暂思考或转接回答 | 用户正在表达且不希望被打断 | thinking_core | think_wait | yes | pending | no | 不能当作已完成理解 |
| MRX-THK-002 | thinking / 理解与思考 | 理解中 | 让我理解一下 | low | short | low | think | 复杂语义需要整理时 | 用户需要即时安全响应 | thinking_core | think_understand | yes | pending | no | 更清晰但稍长 |
| MRX-THK-003 | thinking / 理解与思考 | 短暂停顿 | 等一下 | low | micro | low | think | 需要极短转场或确认时 | 用户高焦虑且不应被命令暂停 | thinking_pause | think_wait | no | pending | no | 已有历史候选语义，但本矩阵不声明新接受 |
| MRX-THK-004 | thinking / 理解与思考 | 正在思考 | 我在想 | low | micro | low | think | 需要表达仍在处理 | 用户等待明确执行结果时 | thinking_core | think_wait | no | pending | no | 可降低空白延迟感 |
| MRX-THK-005 | thinking / 理解与思考 | 整理思路 | 我整理一下 | low | short | low | think | 用户内容复杂，系统准备组织回应 | 用户不需要元说明时 | thinking_core | think_organize | no | pending | no | 不应频繁出现 |
| MRX-TRN-001 | soft transition / 温柔转场 | 共同慢下来 | 我们慢慢来 | medium | short | low | transition | 从倾听转向整理或下一步 | 用户只是轻量问题 | transition_soft | transition_slow | yes | pending | no | 带我们感，需避免过度亲密 |
| MRX-TRN-002 | soft transition / 温柔转场 | 接受暂止 | 先这样也可以 | medium | short | low | transition | 用户不知道是否继续时 | 需要明确任务闭环时 | transition_soft | transition_pause | yes | pending | no | 适合自然收束 |
| MRX-TRN-003 | soft transition / 温柔转场 | 陪伴整理 | 我陪你整理一下 | warm-high | medium | medium | transition | 用户需要从情绪进入梳理 | 关系温度不足或用户抗拒陪伴时 | transition_warm | transition_organize | no | pending | no | warm-high，必须低频 |
| MRX-TRN-004 | soft transition / 温柔转场 | 逐步处理 | 我们一点点看 | medium | short | low | transition | 复杂问题拆解前 | 用户只需要简短答案时 | transition_soft | transition_step | no | pending | no | 偏协作，适合整理任务 |
| MRX-TRN-005 | soft transition / 温柔转场 | 从当前点开始 | 先从这里开始 | medium | short | medium | transition | 转向具体步骤或定位问题 | 用户仍在倾诉且没请求推进 | transition_direct | transition_start | no | pending | no | 指向性更强，避免误打断 |
| MRX-BND-001 | gentle boundary / 温柔边界 | 暂停边界 | 我们先停一下 | medium | short | medium | boundary | 用户过载、循环或需要安全停顿 | 用户还在表达未完成的关键事实 | boundary_pause | boundary_stop | yes | pending | no | 必须上下文触发，不随机 |
| MRX-BND-002 | gentle boundary / 温柔边界 | 降速边界 | 先缓一缓 | medium | short | low | boundary | 情绪或语速上升时 | 安全紧急事项 | boundary_slow | boundary_slow | yes | pending | no | 与安抚类共享 similarity，需冷却 |
| MRX-BND-003 | gentle boundary / 温柔边界 | 不强迫说完 | 不用急着说完 | medium | short | low | boundary | 用户觉得必须一次讲完时 | 用户要求快速完整陈述时 | boundary_soft | boundary_no_rush | no | pending | no | 长一点但自然 |
| MRX-BND-004 | gentle boundary / 温柔边界 | 允许不说 | 可以先不说 | medium | short | low | boundary | 用户明显不想继续某话题时 | 需要明确收集信息或安全排查时 | boundary_soft | boundary_opt_out | no | pending | no | 尊重边界，但可能降低推进 |
| MRX-BND-005 | gentle boundary / 温柔边界 | 放慢交互 | 我们放慢一点 | medium | short | low | boundary | 系统需要降低节奏避免压迫 | 用户要求快节奏执行 | boundary_slow | boundary_slow | no | pending | no | 适合作为节奏调节 |
| MRX-RPR-001 | repair / 关系修复 | 承认没接住 | 刚刚我可能没接住 | medium | medium | medium | repair | 系统上一轮回应偏离或没接住时 | 没有实际失配时 | repair_core | repair_missed | yes | pending | no | 只能用于真实修复上下文 |
| MRX-RPR-002 | repair / 关系修复 | 邀请重说 | 我再听你说一遍 | medium | short | medium | repair | 需要用户重新表达且关系仍温和 | 用户已经很累或不想重复时 | repair_core | repair_repeat | yes | pending | no | 可能增加负担，谨慎 |
| MRX-RPR-003 | repair / 关系修复 | 认真倾听承诺 | 我会认真听 | medium | short | low | repair | 对方觉得没被认真听见后 | 普通场景会显得过重 | repair_warm | repair_listen | no | pending | no | 承诺感较强，低频 |
| MRX-RPR-004 | repair / 关系修复 | 承认理解不足 | 我刚刚理解得不够好 | medium | medium | medium | repair | 系统误解用户后 | 系统没有错误时 | repair_core | repair_understand | no | pending | no | 避免无依据自责 |
| MRX-RPR-005 | repair / 关系修复 | 重新开始 | 我们重新来一遍 | medium | short | medium | repair | 明显跑偏后需要重置 | 用户只需要继续原话题时 | repair_reset | repair_restart | no | pending | no | 指令感强，需上下文控制 |
| MRX-SIL-001 | silence / 沉默陪伴 | 轻非语言应声 | [轻轻应一声] | low | micro | very-low | acknowledge | 用户连续表达中需要几乎不可见的陪伴感 | 当前没有非语言音频设计授权 | silence_nonverbal | silence_soft_ack | yes | pending | no | requires_audio_design=yes；文本占位，不可播放 |
| MRX-SIL-002 | silence / 沉默陪伴 | 很轻的嗯 | [很轻的嗯] | low | micro | very-low | acknowledge | 轻度倾听反馈的未来音频设计 | 当前没有音频生成或播放授权 | silence_nonverbal | silence_hmm | yes | pending | no | requires_audio_design=yes；文本占位，不可播放 |
| MRX-SIL-003 | silence / 沉默陪伴 | 短暂停顿 | [短暂停顿] | low | micro | very-low | hold | 用户需要空间而非语言插入时 | 需要明确回应或安全确认时 | silence_pause | silence_pause | no | pending | no | requires_audio_design=yes；文本占位，不可播放 |
| MRX-SIL-004 | silence / 沉默陪伴 | 安静停一下 | [安静停一下] | low | short | very-low | hold | 系统应选择不说话但保留在场感 | 用户明确等待语言反馈时 | silence_pause | silence_quiet | no | pending | no | requires_audio_design=yes；文本占位，不可播放 |
| MRX-SIL-005 | silence / 沉默陪伴 | 很轻回应 | [很轻地回应] | low | micro | very-low | acknowledge | 未来非语言极轻回应 | 当前没有音频设计授权 | silence_nonverbal | silence_soft_ack | no | pending | no | requires_audio_design=yes；文本占位，不可播放 |

## 12. Batch 01 候选集合 / Batch 01 Candidate Set

Batch 01 建议包含 25 项，保持跨 category 平衡，并把五个已听 reference items 只作为 anchors。Batch 01 仍是文本/语气审阅准备，不是音频生成批次。

Batch 01 is recommended to include 25 items, balanced across categories, with the five heard reference items used only as anchors. Batch 01 remains text/tone review preparation, not an audio generation batch.

> 审阅结果同步 / Review-result sync：Owner 已于 2026-06-07（`WP-VOICE-DUPLEX-10R`）裁定 Batch 01 全部 25 项文本/语气 `accepted_text`，详见 `Docs/133_JOI_Voice_Micro_Response_Batch_01_Owner_Text_Review_Record_zh.md`。自此，下表 Batch 01 行的 `owner_review_state` 以 Doc 133 为准（全数 `accepted_text`；五个 anchors 维持 `partial_heard_reference` 语义、未升级为产品接受；两个 silence 占位维持 `requires_audio_design=yes`、不可播放）；全部仍 `runtime_ready=no`。下表行内字段为历史快照，未逐行改写。
>
> Review-result sync: On 2026-06-07 (`WP-VOICE-DUPLEX-10R`) the Owner ruled all 25 Batch 01 items `accepted_text` at the text/tone level; see `Docs/133_JOI_Voice_Micro_Response_Batch_01_Owner_Text_Review_Record_zh.md`. From now on the `owner_review_state` of the Batch 01 rows below is governed by Doc 133 (all `accepted_text`; the five anchors retain `partial_heard_reference` semantics and are not promoted to product acceptance; the two silence placeholders retain `requires_audio_design=yes` and remain non-playable); all stay `runtime_ready=no`. The in-row fields below are a historical snapshot and are not rewritten row by row.

| matrix_id | category | intent | candidate_text | intensity | length_tier | interruptiveness | relationship_function | suggested_use_context | avoid_when | cooldown_family | similarity_family | first_batch_candidate | owner_review_state | runtime_ready | notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MRX-PRE-001 | presence / 在场确认 | 确认 Joi 仍在场 | 我在 | low | micro | very-low | presence | 用户停顿、迟疑、确认是否仍有人听 | 用户正在连续表达或需要完整沉默 | presence_core | presence_i_am_here | yes | partial_heard_reference | no | 10N 已听参考项；不等于完整产品接受 |
| MRX-PRE-002 | presence / 在场确认 | 轻声在场 | 在呢 | low | micro | very-low | presence | 轻微停顿后的低打扰确认 | 正式、严肃或高压语境 | presence_core | presence_soft_here | yes | pending | no | 更口语，但需确认是否过亲近 |
| MRX-PRE-003 | presence / 在场确认 | 在场并轻微承接 | 嗯，我在 | low | short | low | presence | 用户需要确认有人接住时 | 用户语速很快或正在爆发式表达 | presence_core | presence_i_am_here | yes | pending | no | 可替代单句我在，降低话没说完感 |
| MRX-CON-001 | continue / 继续倾听 | 允许用户慢慢继续 | 慢慢说 | low | micro | very-low | hold | 用户停顿但可能还想继续 | 用户明确要求结论或操作 | continue_core | continue_slow | yes | partial_heard_reference | no | 10N 已听参考项；不等于完整产品接受 |
| MRX-CON-002 | continue / 继续倾听 | 表明正在倾听 | 我听着 | low | micro | very-low | hold | 用户需要继续叙述而非建议 | 用户正在等待系统回答 | continue_core | continue_listening | yes | partial_heard_reference | no | 10N 已听参考项；不等于完整产品接受 |
| MRX-CON-003 | continue / 继续倾听 | 邀请继续 | 你说 | low | micro | low | hold | 用户短暂停住、需要一点空间继续 | 用户处于压力中且不想被催促 | continue_prompt | continue_you_say | yes | pending | no | 略有指令感，需听感验证 |
| MRX-REA-001 | reassurance / 安抚陪伴 | 降低压力 | 没关系 | low | micro | very-low | soothe | 用户表达失误、暂停或轻微自责 | 涉及真实风险或需要明确边界时 | reassure_core | reassure_okay | yes | partial_heard_reference | no | 10N 已听参考项；不等于完整产品接受 |
| MRX-REA-002 | reassurance / 安抚陪伴 | 解除时间压力 | 不用急 | low | micro | very-low | soothe | 用户说不清或需要整理 | 用户需要紧急处理安全问题 | reassure_core | reassure_no_rush | yes | partial_heard_reference | no | 10N 已听参考项；不等于完整产品接受 |
| MRX-REA-003 | reassurance / 安抚陪伴 | 更短不急 | 不急 | low | micro | very-low | soothe | 短停顿、轻压力场景 | 用户已要求快速回复 | reassure_core | reassure_no_rush | yes | pending | no | 可作为不用急的短变体 |
| MRX-ACK-001 | low-interruption acknowledgement / 低打扰回应 | 极短承接 | 嗯 | low | micro | very-low | acknowledge | 用户正在说，系统只需轻接一下 | ASR 容易误触发或重复嗯过多时 | ack_core | ack_hmm | yes | pending | no | 文本项；实际音频需避免 generation failed |
| MRX-ACK-002 | low-interruption acknowledgement / 低打扰回应 | 轻微连续承接 | 嗯嗯 | low | micro | very-low | acknowledge | 用户需要一点被听见的反馈 | 过度频繁会显得敷衍时 | ack_core | ack_hmm | yes | pending | no | 需避免 08C/R2 中已指出的问题版本 |
| MRX-ACK-003 | low-interruption acknowledgement / 低打扰回应 | 中性确认 | 好 | low | micro | very-low | acknowledge | 低风险流程确认或轻承接 | 情绪脆弱时可能太硬 | ack_neutral | ack_ok | yes | pending | no | 需按 category 与 neutral 好区分 |
| MRX-EMO-001 | emotional holding / 情绪接住 | 轻识别难受 | 听起来有点难受 | medium | medium | medium | hold | 用户描述挫败、难过或压力 | 用户只想快速完成任务 | emotion_soft | emotion_difficult | yes | pending | no | 避免诊断，只做轻观察 |
| MRX-EMO-002 | emotional holding / 情绪接住 | 承认困难 | 这不容易 | medium | short | low | hold | 用户表达负担或努力 | 普通事实讨论 | emotion_soft | emotion_difficult | yes | pending | no | 短而克制 |
| MRX-EMO-003 | emotional holding / 情绪接住 | 辛苦承接 | 辛苦了 | medium | micro | low | hold | 用户描述消耗或持续努力 | 用户不喜欢被安慰或是轻松话题 | emotion_warm | emotion_tired | yes | pending | no | 暖度较高，需冷却 |
| MRX-THK-001 | thinking / 理解与思考 | 思考占位 | 我想想 | low | micro | low | think | 系统需要短暂思考或转接回答 | 用户正在表达且不希望被打断 | thinking_core | think_wait | yes | pending | no | 不能当作已完成理解 |
| MRX-THK-002 | thinking / 理解与思考 | 理解中 | 让我理解一下 | low | short | low | think | 复杂语义需要整理时 | 用户需要即时安全响应 | thinking_core | think_understand | yes | pending | no | 更清晰但稍长 |
| MRX-TRN-001 | soft transition / 温柔转场 | 共同慢下来 | 我们慢慢来 | medium | short | low | transition | 从倾听转向整理或下一步 | 用户只是轻量问题 | transition_soft | transition_slow | yes | pending | no | 带我们感，需避免过度亲密 |
| MRX-TRN-002 | soft transition / 温柔转场 | 接受暂止 | 先这样也可以 | medium | short | low | transition | 用户不知道是否继续时 | 需要明确任务闭环时 | transition_soft | transition_pause | yes | pending | no | 适合自然收束 |
| MRX-BND-001 | gentle boundary / 温柔边界 | 暂停边界 | 我们先停一下 | medium | short | medium | boundary | 用户过载、循环或需要安全停顿 | 用户还在表达未完成的关键事实 | boundary_pause | boundary_stop | yes | pending | no | 必须上下文触发，不随机 |
| MRX-BND-002 | gentle boundary / 温柔边界 | 降速边界 | 先缓一缓 | medium | short | low | boundary | 情绪或语速上升时 | 安全紧急事项 | boundary_slow | boundary_slow | yes | pending | no | 与安抚类共享 similarity，需冷却 |
| MRX-RPR-001 | repair / 关系修复 | 承认没接住 | 刚刚我可能没接住 | medium | medium | medium | repair | 系统上一轮回应偏离或没接住时 | 没有实际失配时 | repair_core | repair_missed | yes | pending | no | 只能用于真实修复上下文 |
| MRX-RPR-002 | repair / 关系修复 | 邀请重说 | 我再听你说一遍 | medium | short | medium | repair | 需要用户重新表达且关系仍温和 | 用户已经很累或不想重复时 | repair_core | repair_repeat | yes | pending | no | 可能增加负担，谨慎 |
| MRX-SIL-001 | silence / 沉默陪伴 | 轻非语言应声 | [轻轻应一声] | low | micro | very-low | acknowledge | 用户连续表达中需要几乎不可见的陪伴感 | 当前没有非语言音频设计授权 | silence_nonverbal | silence_soft_ack | yes | pending | no | requires_audio_design=yes；文本占位，不可播放 |
| MRX-SIL-002 | silence / 沉默陪伴 | 很轻的嗯 | [很轻的嗯] | low | micro | very-low | acknowledge | 轻度倾听反馈的未来音频设计 | 当前没有音频生成或播放授权 | silence_nonverbal | silence_hmm | yes | pending | no | requires_audio_design=yes；文本占位，不可播放 |

## 13. Batch 02 与后续占位 / Batch 02 And Later Placeholders

Batch 02 应补齐 Batch 01 审阅后暴露的 category gap，优先增加低打扰 acknowledgements、presence alternatives、reassurance alternatives 与被 Owner 认为自然的 silence/non-verbal placeholders。

Batch 02 should fill category gaps exposed after Batch 01 review, prioritizing low-interruption acknowledgements, presence alternatives, reassurance alternatives, and silence/non-verbal placeholders that the Owner finds natural.

Batch 03 及以后应扩展 repair、gentle boundary、soft transition 与 warm-high emotional holding，但这些类别必须更强依赖 context，不应被随机或高频使用。

Batch 03 and later should expand repair, gentle boundary, soft transition, and warm-high emotional holding, but these categories must depend more strongly on context and should not be used randomly or frequently.

silence / non-verbal 类当前只能保留为 text placeholders。任何实际非语言音频设计、生成、听感评估或播放都必须另起 WP，并重新声明红线。

The silence / non-verbal category currently remains text placeholders only. Any real non-verbal audio design, generation, listening evaluation, or playback must start in a separate WP with redlines restated.

## 14. 审阅状态定义 / Review State Definitions

`pending` 表示候选仅为文本提案，尚未经过 Owner 文本语气审阅或听感接受。

`pending` means the candidate is only a text proposal and has not passed Owner text/tone review or listening acceptance.

`partial_heard_reference` 表示该文本出现在 Owner 已听过的五项中，可作为参考 anchor，但不构成 broader asset coverage acceptance 或 runtime readiness。

`partial_heard_reference` means the text appeared in the five Owner-heard items and may be used as a reference anchor, but it does not constitute broader asset coverage acceptance or runtime readiness.

`accepted`、`reroll`、`rejected`、`category_mismatch` 与 `tone_mismatch` 保留给后续 Owner review WP。10P 不使用这些状态升级任何新项。

`accepted`, `reroll`, `rejected`, `category_mismatch`, and `tone_mismatch` are reserved for later Owner review WPs. 10P does not upgrade any new item into those states.

## 15. 验收标准 / Acceptance Criteria

10P 的验收标准是：新增一个双语 coverage matrix 文档，包含至少 50 个候选、十类 category、五个已听 reference anchors、Batch 01 候选集合、review state 定义、cooldown policy、runtime readiness gate 与红线声明。

The acceptance criteria for 10P are: add one bilingual coverage matrix document containing at least 50 candidates, ten categories, the five heard reference anchors, a Batch 01 candidate set, review state definitions, cooldown policy, runtime readiness gate, and redline statements.

本 WP 的验收不要求音频、OPC、TTS、inference、registry JSON、runtime playback、UI、endpoint、schema 或 provider 变化。任何这类需求出现都应 hard stop。

Acceptance for this WP does not require audio, OPC, TTS, inference, registry JSON, runtime playback, UI, endpoint, schema, or provider changes. Any such requirement should hard stop.

## 16. 重复与冷却要求 / Repetition And Cooldown Requirements

同一 exact asset 在 recent turns 中不得重复。同一 `similarity_family` 也应有冷却，避免 `我在`、`嗯，我在`、`我还在` 这类近似语义连续出现。

The same exact asset must not repeat in recent turns. The same `similarity_family` should also cool down so near-equivalent meanings such as `我在`, `嗯，我在`, and `我还在` do not appear consecutively.

同一 category 不应支配连续 turns。presence、continue 与 acknowledgement 可以低打扰，但如果连续出现，也会变成 mechanical pattern。

The same category should not dominate consecutive turns. Presence, continue, and acknowledgement can be low-interruption, but if they appear consecutively they still become mechanical patterns.

warm-high items、repair items 与 boundary items 必须拥有更长 cooldown，并且只能在 context 支持时出现。silence / non-verbal placeholders 必须稀疏使用。

Warm-high items, repair items, and boundary items must have longer cooldown and should appear only when context supports them. Silence / non-verbal placeholders must be sparse.

## 17. Runtime Readiness Gate / Runtime Readiness Gate

本矩阵所有行都保持 `runtime_ready=no`。原因是 10P 没有合成音频、没有 Owner 接受新项、没有实现 cooldown logic，也没有授权 runtime playback。

Every row in this matrix remains `runtime_ready=no`. The reason is that 10P synthesizes no audio, obtains no Owner acceptance for new items, implements no cooldown logic, and authorizes no runtime playback.

runtime playback DEC 只能在至少 30 个 accepted/retained reviewed variants、category 分布平衡、冷却策略明确、manual review evidence 完整、mixer/AEC/no-self-trigger/redaction 安全边界仍然成立后重新考虑。

A runtime playback DEC can only be reconsidered after at least 30 accepted/retained reviewed variants, balanced category distribution, explicit cooldown policy, complete manual review evidence, and preserved mixer/AEC/no-self-trigger/redaction safety boundaries.

更稳的 runtime gate 约为 40 个 accepted variants，并要求 category、intensity、length_tier 与 similarity_family 均衡。中期 companionship testing 目标仍为 80-120 variants。

A stronger runtime gate is around 40 accepted variants, with category, intensity, length_tier, and similarity_family balance. The medium-term companionship testing target remains 80-120 variants.

## 18. 仍然禁止的内容 / What Remains Forbidden

本 WP 禁止音频生成、音频读取、OPC、CosyVoice、TTS、inference、`/data/joi-voice-lab/**`、audio/model/binary 文件、runtime playback、autoplay、programmatic play、staging/copying/playback during snapshot、raw transcript/audio/path/message payload 暴露。

This WP forbids audio generation, audio reading, OPC, CosyVoice, TTS, inference, `/data/joi-voice-lab/**`, audio/model/binary files, runtime playback, autoplay, programmatic play, staging/copying/playback during snapshot, and raw transcript/audio/path/message payload exposure.

本 WP 禁止修改 `src/**`、`tests/**`、`public/**`、endpoint/route、WebSocket schema/message、`ClientMessage` / `ServerMessage`、`SessionRecord` / `session.payload`、`DuplexOrchestrator`、provider interface、`CosyVoiceTtsProvider`、Unity、mixer、AEC 或 barge-in path。

This WP forbids modifying `src/**`, `tests/**`, `public/**`, endpoint/route, WebSocket schema/message, `ClientMessage` / `ServerMessage`, `SessionRecord` / `session.payload`, `DuplexOrchestrator`, provider interface, `CosyVoiceTtsProvider`, Unity, mixer, AEC, or barge-in path.

本 WP 禁止把五个已听 reference items 夸大成 broader Owner acceptance、product acceptance、runtime readiness 或全部 micro-response coverage 接受。

This WP forbids inflating the five heard reference items into broader Owner acceptance, product acceptance, runtime readiness, or acceptance of the full micro-response coverage set.

## 19. 下一推荐 WP / Next Recommended WP

下一推荐 WP 是 `WP-VOICE-DUPLEX-10Q-MICRO-RESPONSE-COVERAGE-BATCH-01-TEXT-REVIEW-PREP`。

The next recommended WP is `WP-VOICE-DUPLEX-10Q-MICRO-RESPONSE-COVERAGE-BATCH-01-TEXT-REVIEW-PREP`.

10Q 的目的应是准备 Batch 01 的 Owner 文本/语气审阅包，先筛文本、类别与语气，不生成音频，不触 OPC，不进入 runtime playback。

The purpose of 10Q should be to prepare the Batch 01 Owner text/tone review package, first reviewing text, category, and tone without generating audio, touching OPC, or entering runtime playback.

## 20. 红线 / Redlines

本 WP 没有 `src/**`、`tests/**`、`public/**`、endpoint、route、WebSocket、message type、provider、orchestrator、Unity、playback、mixer、AEC、barge-in、OPC、TTS、inference、audio generation/read 或 `/data/joi-voice-lab/**` 变更。

This WP has no `src/**`, `tests/**`, `public/**`, endpoint, route, WebSocket, message type, provider, orchestrator, Unity, playback, mixer, AEC, barge-in, OPC, TTS, inference, audio generation/read, or `/data/joi-voice-lab/**` change.

本 WP 不提交 audio/model/binary，不读取或触碰 Walla WEM untracked report，不直接编辑 Google Drive mirror，不发送 roadshow signal，不重启 HIMO 8891。

This WP commits no audio/model/binary file, does not read or touch the Walla WEM untracked report, does not directly edit the Google Drive mirror, sends no roadshow signal, and does not restart HIMO 8891.

## 21. 引用 / References

- `Docs/128_JOI_Voice_Micro_Response_Owner_Actual_Listening_Result_Record_zh.md`
- `Docs/129_JOI_Voice_Micro_Response_Asset_Coverage_Expansion_DEC_And_Plan_zh.md`
- `Docs/86_JOI_Voice_Micro_Response_Asset_Registry_DEC_zh.md`
- `Docs/118_JOI_Voice_Micro_Response_Playback_Client_Visible_Audio_DEC_zh.md`
- `Docs/122_JOI_Voice_Micro_Response_Dev_Manual_Review_UI_DEC_zh.md`
- `Docs/123_JOI_Voice_Micro_Response_Manual_Review_Descriptor_Source_DEC_zh.md`
- `Docs/124_JOI_Voice_Micro_Response_Manual_Review_Descriptor_Snapshot_Integration_DEC_zh.md`
- `Docs/125_JOI_Voice_Micro_Response_Manual_Review_Debug_Console_Owner_Validation_zh.md`
- `Docs/126_JOI_Voice_Micro_Response_Owner_Manual_Listening_Review_zh.md`
- `Docs/127_JOI_Voice_Micro_Response_Owner_Listening_Feedback_Record_zh.md`
- `DECISION_LOG.md` DEC-111
- `WORKING_ON.md`
- `CHANGELOG.md`
