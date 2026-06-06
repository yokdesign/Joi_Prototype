# Doc 129 - JOI Voice Micro-response Asset Coverage Expansion DEC And Plan / JOI 语音微回应资产覆盖扩展决策与计划

Status: Accepted - DEC-111 - Option B selected - Docs-only DEC + plan - No implementation
状态：已接受 - DEC-111 - 选择 Option B - 仅文档 DEC 与计划 - 不实现

WP: `WP-VOICE-DUPLEX-10O-MICRO-RESPONSE-ASSET-COVERAGE-EXPANSION-DEC-AND-PLAN`
Baseline: `e848443 docs(voice): record partial micro-response listening result`
Execution side: Win11 Codex -> HIMO-KL-JOI
Date: 2026-06-06
Repo: `/home/agent/Joi_Prototype`
Decision class: docs-only governance DEC and asset coverage plan; NOT runtime playback authorization
Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`

## 1. 摘要 / Summary

本 DEC 决定 micro-response 不能基于当前五个已听过条目直接进入 runtime playback 或 product playback。当前五项只构成 Owner partial heard/reference subset，不构成完整 asset coverage acceptance。

This DEC decides that micro-response must not proceed directly to runtime playback or product playback from the current five heard items. The five items form only an Owner partial heard/reference subset and do not constitute full asset coverage acceptance.

选择 Option B：在任何 runtime playback DEC 恢复之前，先建立结构化 minimum coverage set，包括类别、变体数量、情绪强度、长度层级、重复冷却、Owner 分批评审和验收阈值。本 WP 不生成音频、不调用 OPC、不接 TTS、不读取音频、不修改 runtime 或 UI。

Option B is selected: before any runtime playback DEC resumes, Joi must first define a structured minimum coverage set covering categories, variant counts, emotional intensity, length tiers, repetition cooldown, batched Owner review, and acceptance thresholds. This WP generates no audio, calls no OPC, connects no TTS path, reads no audio, and changes no runtime or UI surface.

## 2. 状态 / Status

本文件是 DEC-111 与 coverage expansion plan。Accepted 表示治理结论已落地，不表示任何新资产已经生成、reviewed、accepted、staged、playable 或 runtime-enabled。

This file is DEC-111 plus the coverage expansion plan. Accepted means the governance conclusion has landed; it does not mean any new asset has been generated, reviewed, accepted, staged, made playable, or runtime-enabled.

10O 是 docs-only。所有 asset matrix、generation batch、Owner listening batch、file staging、Debug Console playback、runtime playback、Unity、mixer、AEC 或 barge-in 工作都必须另起 Owner kickoff。

10O is docs-only. Any asset matrix, generation batch, Owner listening batch, file staging, Debug Console playback, runtime playback, Unity, mixer, AEC, or barge-in work must start through a separate Owner kickoff.

## 3. 执行上下文 / Execution Context

本 WP 由 Win11 Codex 通过 Remote SSH 在 HIMO-KL-JOI canonical repo 执行。HIMO-KL-JOI `/home/agent/Joi_Prototype` 是唯一工程真相源，GitHub、Win11 local clone 与 Google Drive mirror 都不是 canonical。

This WP is executed by Win11 Codex through Remote SSH against the HIMO-KL-JOI canonical repo. HIMO-KL-JOI `/home/agent/Joi_Prototype` is the sole engineering source of truth; GitHub, Win11 local clones, and the Google Drive mirror are not canonical.

起始基线为 `e848443 docs(voice): record partial micro-response listening result`。preflight 确认 `main` 与 `origin/main` 对齐，工作区只有允许的 Walla WEM untracked report，且本 WP 不读取、不修改、不 stage、不删除该文件。

The starting baseline is `e848443 docs(voice): record partial micro-response listening result`. Preflight confirmed that `main` matched `origin/main`, and the only working-tree exception was the allowed Walla WEM untracked report, which this WP did not read, modify, stage, or delete.

## 4. 范围 / Scope

本 WP 只允许新增本 DEC + plan，并更新 `DECISION_LOG.md`、`Docs/DOC_MANIFEST.json`、`CHANGELOG.md` 与 `WORKING_ON.md`。

This WP may only add this DEC + plan and update `DECISION_LOG.md`, `Docs/DOC_MANIFEST.json`, `CHANGELOG.md`, and `WORKING_ON.md`.

本 WP 不修改 `src/**`、`tests/**`、`public/**`、endpoint、route、WebSocket schema/message、`ClientMessage` / `ServerMessage`、`SessionRecord` / `session.payload`、`DuplexOrchestrator`、provider interface、`CosyVoiceTtsProvider`、artifact/audio route、Unity、playback、mixer、AEC 或 barge-in path。

This WP changes no `src/**`, `tests/**`, `public/**`, endpoint, route, WebSocket schema/message, `ClientMessage` / `ServerMessage`, `SessionRecord` / `session.payload`, `DuplexOrchestrator`, provider interface, `CosyVoiceTtsProvider`, artifact/audio route, Unity, playback, mixer, AEC, or barge-in path.

## 5. Owner 反馈摘要 / Owner Feedback Summary

10N 记录了 Owner 已实际听过五个 canned voice items：`我在`、`慢慢说`、`没关系`、`我听着`、`不用急`。

10N recorded that the Owner actually heard five canned voice items: `我在`, `慢慢说`, `没关系`, `我听着`, and `不用急`.

Owner 的判断是：五项远远不够长期陪伴产品。过少的 micro-response variations 会变得重复、可预测，削弱在场感，并可能触发恐怖谷 / uncanny valley 感受。

The Owner's judgment is that five items are far from enough for a long-term companionship product. Too few micro-response variations become repetitive and predictable, weaken presence, and may trigger an uncanny-valley feeling.

因此，10N 的反馈状态是 `partial_reviewed_insufficient_coverage`。它确认了 partial heard/reference subset，但明确不接受 broader micro-response asset coverage、runtime playback readiness 或 product playback acceptance。

Therefore, the 10N feedback state is `partial_reviewed_insufficient_coverage`. It confirms a partial heard/reference subset but explicitly does not accept broader micro-response asset coverage, runtime playback readiness, or product playback acceptance.

## 6. 问题陈述 / Problem Statement

问题不是“这五句能不能被浏览器播放”。问题是 Joi 作为长期陪伴产品，在被允许自动或产品化播放微回应前，是否拥有足够多、足够分散、足够可审计的低打扰回应资产。

The problem is not whether these five lines can be played by a browser. The problem is whether Joi, as a long-term companionship product, has enough numerous, distributed, and auditable low-intrusion response assets before automatic or product-level micro-response playback is allowed.

如果只靠五项，系统会在真实陪伴场景中反复发出同样的 pattern。用户会先听见“模板”，而不是感到 Joi 在持续、灵活、克制地陪伴。

If Joi relies on only five items, the system will repeatedly emit the same pattern in real companionship contexts. The user will hear the template before feeling that Joi is continuously, flexibly, and gently present.

## 7. 产品风险分析 / Product Risk Analysis

窄覆盖会制造重复风险：同一 asset 或同一 category 在短时间内反复出现，会把 presence signal 变成 mechanical signal。

Narrow coverage creates repetition risk: if the same asset or the same category appears repeatedly within a short window, a presence signal becomes a mechanical signal.

窄覆盖会制造语气错配风险：同一句“我在”可能适合轻微停顿，但不适合深度难过、需要边界、需要修复或需要沉默陪伴的上下文。

Narrow coverage creates tone-mismatch risk: the same `我在` may fit a light pause but not contexts involving deeper sadness, boundaries, repair, or silence-holding.

窄覆盖会制造恐怖谷风险：Joi 越接近真实陪伴，固定模板越容易暴露“她其实没有在听”的裂缝。对 Joi 来说，micro-response 的可信度来自变化、克制和上下文贴合，而不是播放次数。

Narrow coverage creates uncanny-valley risk: the closer Joi gets to real companionship, the more fixed templates expose the gap that “she is not actually listening.” For Joi, micro-response credibility comes from variation, restraint, and contextual fit, not from the number of times playback occurs.

## 8. 定义 / Definitions

Micro-response asset coverage 指已治理、已评审、可按 category / intensity / length / cooldown 规则选择的微回应资产集合。它不是 raw text list，也不是单次 generation batch。

Micro-response asset coverage means a governed and reviewed set of micro-response assets that can be selected by category, intensity, length, and cooldown rules. It is not a raw text list and not a one-time generation batch.

Sufficient coverage before runtime playback 指在 runtime playback DEC 恢复前，至少有足够的 accepted variants、类别分布、Owner review evidence、cooldown policy 和 blocked-asset policy。它不等于“生成很多 WAV”。

Sufficient coverage before runtime playback means that enough accepted variants, category distribution, Owner review evidence, cooldown policy, and blocked-asset policy exist before a runtime playback DEC resumes. It is not the same as “generate many WAV files.”

Runtime playback readiness 指 micro-response 可以被 runtime 根据 turn context 自动选择或触发的状态。10O 明确不授予这个状态。

Runtime playback readiness means micro-response can be automatically selected or triggered by runtime from turn context. 10O explicitly does not grant that state.

## 9. 决策选项 / Decision Options

### Option A - 保持当前五项子集 / Keep The Current Five-item Subset

Option A 是继续把 `我在`、`慢慢说`、`没关系`、`我听着`、`不用急` 当作足够基础。此选项被拒绝，因为它无法支撑长期陪伴，也无法降低重复、可预测和 uncanny valley 风险。

Option A is to continue treating `我在`, `慢慢说`, `没关系`, `我听着`, and `不用急` as a sufficient baseline. This option is rejected because it cannot support long-term companionship and cannot reduce repetition, predictability, or uncanny-valley risk.

### Option B - runtime playback 前扩展结构化 minimum coverage set / Expand A Structured Minimum Coverage Set Before Runtime Playback

Option B 是在 runtime playback 之前先定义类别、变体、强度、长度、冷却、review batch 与 acceptance thresholds。此选项被选择，因为它把 Owner 的听感反馈转换为可执行但仍然安全的治理计划。

Option B is to define categories, variants, intensity, length, cooldown, review batches, and acceptance thresholds before runtime playback. This option is selected because it turns the Owner's listening feedback into an actionable but still safe governance plan.

### Option C - 延后 asset expansion，继续 runtime playback engineering / Delay Asset Expansion And Continue Runtime Playback Engineering

Option C 是继续推进 runtime playback engineering，把 coverage 问题留到以后。此选项被拒绝或至少 deferred，因为 playback 能力会放大窄覆盖问题，而不是解决它。

Option C is to continue runtime playback engineering while leaving coverage for later. This option is rejected or at least deferred because playback capability amplifies narrow-coverage problems instead of solving them.

### Option D - 立即通过 OPC / CosyVoice / TTS 生成大量 assets / Generate Many Assets Immediately Through OPC / CosyVoice / TTS

Option D 是立即生成大量音频。此选项在本 WP 被拒绝，因为它会跨越 OPC、TTS、inference、audio generation、asset storage、hashing、listening batch 和 no-binary governance 边界。

Option D is to immediately generate many audio assets. This option is rejected in this WP because it crosses OPC, TTS, inference, audio generation, asset storage, hashing, listening batch, and no-binary governance boundaries.

### Option E - 使用动态 LLM text 直接生成 micro-response / Use Dynamic LLM-generated Text Directly For Micro-response

Option E 是让 LLM 动态生成微回应文本，绕过 curated asset coverage。此选项在近阶段被拒绝，因为它会制造 tone inconsistency、unreviewed content、category drift 和 playback safety 风险。

Option E is to let an LLM dynamically generate micro-response text and bypass curated asset coverage. This option is rejected for the near term because it creates tone inconsistency, unreviewed content, category drift, and playback safety risk.

## 10. 选择结论 / Selected Option

选择 Option B：先扩展结构化 minimum coverage set，再考虑 runtime playback DEC 是否可以恢复。

Selected Option B: expand a structured minimum coverage set first, then decide whether a runtime playback DEC may resume.

该选择不授权任何 generation、reroll、OPC call、CosyVoice call、TTS provider call、audio read/copy、file staging、Debug Console change、route change、WebSocket change 或 runtime playback。

This decision authorizes no generation, reroll, OPC call, CosyVoice call, TTS provider call, audio read/copy, file staging, Debug Console change, route change, WebSocket change, or runtime playback.

## 11. 决策理由 / Decision Rationale

Option B 最符合当前证据：10N 已证明 Owner 真正听过部分样本，但也明确指出覆盖不足。先扩展 coverage，能把听感问题变成可治理的 category / variant / threshold 问题。

Option B best fits the current evidence: 10N proves the Owner actually heard part of the samples, but also clearly states that coverage is insufficient. Expanding coverage first turns the listening issue into governable category, variant, and threshold work.

Option B 也最小化技术风险：它不需要改 runtime contract，不需要新增 endpoint，不需要读取 audio，不需要接 OPC，也不需要把未评审内容推给用户。

Option B also minimizes technical risk: it needs no runtime contract change, no new endpoint, no audio reads, no OPC access, and no unreviewed content sent to users.

## 12. 覆盖类别 / Coverage Categories

第一批 coverage matrix 至少必须覆盖十类 micro-response。每类都需要清楚标注使用场景、避免场景、情绪强度和长度层级。

The first coverage matrix must cover at least ten micro-response categories. Each category must clearly mark use contexts, avoid contexts, emotional intensity, and length tier.

| # | 类别 / Category | 示例 / Examples | 覆盖意图 / Coverage intent |
| --- | --- | --- | --- |
| 1 | Presence / 在场确认 | `我在`, `在呢`, `嗯，我在`, `我还在` | 中文：确认 Joi 仍在场，但不抢话。<br>English: confirm Joi is still present without taking over the turn. |
| 2 | Continue / 继续倾听 | `你说`, `继续`, `慢慢说`, `我听着` | 中文：鼓励用户继续表达，适合轻微停顿。<br>English: invite the user to continue, suitable for light pauses. |
| 3 | Reassurance / 安抚陪伴 | `没关系`, `不急`, `慢慢来`, `我陪着你` | 中文：降低压力，适合焦虑或自责语境。<br>English: lower pressure, suitable for anxious or self-blaming contexts. |
| 4 | Low-interruption acknowledgement / 低打扰回应 | `嗯`, `嗯哼`, `好`, `知道了` | 中文：提供最小声学反馈，避免主导内容。<br>English: provide minimal acoustic feedback without steering the content. |
| 5 | Emotional holding / 情绪接住 | `听起来有点难受`, `辛苦了`, `我懂`, `这不容易` | 中文：接住情绪而不急着解决问题。<br>English: hold emotion without rushing into problem solving. |
| 6 | Thinking / 理解与思考 | `我想想`, `让我理解一下`, `等一下`, `我在想` | 中文：表达正在理解，适合需要短暂停顿的回应。<br>English: signal active processing when a brief pause is appropriate. |
| 7 | Soft transition / 温柔转场 | `我们慢慢来`, `先这样也可以`, `我陪你整理一下` | 中文：把对话从情绪承接转向整理或下一步。<br>English: move from emotional holding toward organization or a next step. |
| 8 | Gentle boundary / 温柔边界 | `我们先停一下`, `先缓一缓`, `不用急着说完` | 中文：温柔降低强度，保护节奏和边界。<br>English: gently reduce intensity while protecting pace and boundaries. |
| 9 | Repair / 关系修复 | `刚刚我可能没接住`, `我再听你说一遍`, `我会认真听` | 中文：用于回应错配、断裂或需要修复的时刻。<br>English: respond to mismatch, rupture, or moments requiring repair. |
| 10 | Silence / 沉默陪伴 | near-verbal cues or very short non-verbal-like cues | 中文：只有在 asset governance 允许时才纳入；否则用极短近语言 cue 替代。<br>English: include only if asset governance permits; otherwise use very short near-verbal cues. |

## 13. 变体目标 / Variant Targets

第一阶段 expansion target 是至少 `30-50` 个 reviewed variants，且不应集中在一两个类别。核心类别在第一批中每类不应少于 `4-6` 个 reviewed variants。

The first expansion target is at least `30-50` reviewed variants, and they should not cluster into only one or two categories. Each core category should have no fewer than `4-6` reviewed variants in the first batch.

中期目标是约 `80-120` 个 variants，用于长期陪伴测试、repetition stress test、category balance test 和 Owner extended listening review。

The medium target is around `80-120` variants for long-term companionship testing, repetition stress testing, category balance testing, and extended Owner listening review.

五个已听过条目可以作为 reference items，但不能自动计入 accepted coverage，除非后续 matrix 明确绑定 asset identity、category、Owner acceptance state 和 review evidence。

The five heard items may serve as reference items, but they must not automatically count toward accepted coverage unless a later matrix explicitly binds asset identity, category, Owner acceptance state, and review evidence.

## 14. 情绪强度层级 / Emotional Intensity Tiers

每个核心类别至少应覆盖 low、medium、warm-high 三个强度层级。low 适合轻触与低打扰，medium 适合普通安抚，warm-high 只用于明确需要更强陪伴感的场景。

Each core category should cover at least low, medium, and warm-high intensity tiers. Low fits light-touch and low-intrusion use, medium fits normal reassurance, and warm-high is reserved for contexts clearly requiring stronger companionship.

warm-high 不等于更甜、更近或更黏。它必须保持 Joi 的克制、边界和清醒，不能制造依赖、讨好或过度亲密。

Warm-high does not mean sweeter, closer, or more clingy. It must preserve Joi's restraint, boundaries, and clarity, and must not create dependency, appeasement, or over-intimacy.

## 15. 长度层级 / Length Tiers

Micro tier 是 1-2 个音节或极短 cue，例如 `嗯`、`好`。它适合低打扰 acknowledgement，但必须防止机械重复。

The micro tier is one or two syllables or a very short cue, such as `嗯` or `好`. It fits low-intrusion acknowledgement but must be protected from mechanical repetition.

Short tier 是 2-5 个汉字或短词组，例如 `慢慢说`、`不急`、`我听着`。它适合轻微 presence 和继续倾听。

The short tier is two to five Chinese characters or a short phrase, such as `慢慢说`, `不急`, or `我听着`. It fits light presence and continuation listening.

Medium tier 是一句短句，例如 `我陪你整理一下`、`听起来有点难受`。它适合更明确的情绪承接或温柔转场。

The medium tier is one short sentence, such as `我陪你整理一下` or `听起来有点难受`. It fits clearer emotional holding or soft transition.

## 16. 重复与冷却要求 / Repetition And Cooldown Requirements

runtime playback readiness 之前必须定义 cooldown policy。最小规则是：近期 turn 内不得重复同一 asset；短窗口内不得连续重复同一 category；同一 text family 应有更长 cooldown。

A cooldown policy must be defined before runtime playback readiness. The minimum rule is: do not repeat the same asset within recent turns, do not repeat the same category continuously in a short window, and apply a longer cooldown to the same text family.

未来 selector 不应只随机抽取。它需要根据 category、intensity、length、recent history、user speaking state、Main Voice state 和 no-self-trigger readiness 过滤候选。

A future selector should not simply pick randomly. It must filter candidates by category, intensity, length, recent history, user speaking state, Main Voice state, and no-self-trigger readiness.

10O 不实现 selector。它只要求未来 coverage matrix 和 runtime playback DEC 把 cooldown 作为 gate，而不是后补优化。

10O does not implement a selector. It only requires future coverage matrix and runtime playback DEC work to treat cooldown as a gate, not as a later optimization.

## 17. Owner 分批评审流程 / Owner Review Batch Process

Owner review 应按 `20-30` 个 items 一批进行。每批应记录 accepted、reroll、rejected、category mismatch、tone mismatch、duration concern、uncanny risk 和 repetition concern。

Owner review should happen in batches of `20-30` items. Each batch should record accepted, reroll, rejected, category mismatch, tone mismatch, duration concern, uncanny risk, and repetition concern.

每个 review item 应至少绑定 safe id、text label、category、intensity tier、length tier、duration_ms、hash prefix、review state 和 subjective fit note。audio binary 不进入 Git。

Each review item should bind at least safe id, text label, category, intensity tier, length tier, duration_ms, hash prefix, review state, and subjective fit note. Audio binaries must not enter Git.

## 18. 验收阈值 / Acceptance Thresholds

runtime playback DEC 恢复前，最低验收阈值是：至少 `30-50` 个 reviewed variants 中有足够数量被 Owner accepted 或 retained-for-review，且核心类别分布不能失衡。

Before a runtime playback DEC resumes, the minimum threshold is that enough of the `30-50` reviewed variants are Owner accepted or retained-for-review, and core category distribution must not be imbalanced.

建议的 first gate 是：至少 `30` 个 accepted or retained variants，且 presence、continue、reassurance、low-interruption acknowledgement、emotional holding、thinking、soft transition、gentle boundary、repair 至少各有 `3` 个可用候选；silence category 可以在 governance 未成熟时 defer。

The recommended first gate is: at least `30` accepted or retained variants, with at least `3` usable candidates each for presence, continue, reassurance, low-interruption acknowledgement, emotional holding, thinking, soft transition, gentle boundary, and repair; the silence category may be deferred until governance matures.

建议的 runtime-readiness gate 是：至少 `40` 个 accepted variants，且核心类别每类 `4-6` 个 reviewed accepted variants，外加明确 cooldown policy 和 blocked-asset policy。

The recommended runtime-readiness gate is: at least `40` accepted variants, with `4-6` reviewed accepted variants per core category, plus an explicit cooldown policy and blocked-asset policy.

## 19. Runtime 播放就绪门 / Runtime Playback Readiness Gate

runtime playback 保持 blocked，直到 coverage threshold、cooldown strategy、Owner review evidence、no-self-trigger policy alignment、mixer/AEC readiness 与 client contract DEC 全部被接受。

Runtime playback remains blocked until coverage threshold, cooldown strategy, Owner review evidence, no-self-trigger policy alignment, mixer/AEC readiness, and client contract DEC are all accepted.

10O 不允许把 Debug Console manual review readiness、browser audio control readiness 或 five-item listening result 解释为 runtime playback readiness。

10O does not allow Debug Console manual review readiness, browser audio control readiness, or the five-item listening result to be interpreted as runtime playback readiness.

## 20. Asset Generation Policy / 资产生成策略

下一次 generation / reroll 应该由单独 WP 授权，并从 coverage matrix 中选择 batch。该 WP 必须明确文本清单、category、intensity、length、目标数量、输出路径、hash / duration metrics、Owner review batch 以及 no-Git-binary guard。

The next generation or reroll must be authorized by a separate WP and should select a batch from the coverage matrix. That WP must define the text list, category, intensity, length, target count, output path, hash / duration metrics, Owner review batch, and no-Git-binary guard.

优先 reroll 的方向包括：presence 中 `我在` 的尾音完整性和语气收束，acknowledgement 中 `嗯` / `嗯嗯` 的 generation reliability，continue 中 `我听着` / `你说` 的低亲密、低机械版本，以及 emotional holding 的短句自然度。

Priority reroll directions include: complete ending and tone closure for presence `我在`, generation reliability for acknowledgement `嗯` / `嗯嗯`, low-intimacy and low-mechanical versions of continue `我听着` / `你说`, and naturalness for short emotional-holding lines.

本 WP 不生成、不下载、不推送、不读取、不打包、不播放任何 audio/model/binary。

This WP generates, downloads, transfers, reads, packages, or plays no audio/model/binary file.

## 21. Asset Review Policy / 资产评审策略

所有候选必须先以 metadata-only 或 safe descriptor evidence 进入 review。rejected、tone mismatch、generation failed、incomplete、uncanny、category mismatch 或 problem assets 必须被 block，不得自动回流到 runtime allowlist。

All candidates must enter review first as metadata-only or safe descriptor evidence. Rejected, tone-mismatched, generation-failed, incomplete, uncanny, category-mismatched, or problem assets must be blocked and must not automatically return to a runtime allowlist.

Owner review 结论必须区分 text-level feedback 与 asset-identity feedback。听过某个文本不等于接受所有同文本音频资产。

Owner review conclusions must distinguish text-level feedback from asset-identity feedback. Hearing a text does not mean accepting every audio asset with that text.

## 22. 仍保持 dev-only / Remains Dev-only

10D metadata staging、10F file staging helper、10C descriptor adapter、10H descriptor source、10J snapshot diagnostics 与 10G Debug Console manual review UI 仍然只服务 dev-only manual review。

10D metadata staging, 10F file staging helper, 10C descriptor adapter, 10H descriptor source, 10J snapshot diagnostics, and 10G Debug Console manual review UI remain limited to dev-only manual review.

这些链路不能被解读为 runtime micro-response playback、product playback、Unity playback、mixer readiness、AEC readiness 或 barge-in readiness。

These chains must not be interpreted as runtime micro-response playback, product playback, Unity playback, mixer readiness, AEC readiness, or barge-in readiness.

## 23. 必须阻止进入 runtime 的情况 / Runtime-blocked Cases

任一 rejected、tone mismatch、generation failed、incomplete、problem、unreviewed、raw-path-bearing、unclear-license、unclear-owner-feedback 或 uncategorized asset 都必须阻止进入 runtime playback。

Any rejected, tone-mismatched, generation-failed, incomplete, problem, unreviewed, raw-path-bearing, unclear-license, unclear-owner-feedback, or uncategorized asset must be blocked from runtime playback.

任一缺少 cooldown policy、category distribution、Owner review evidence、safe descriptor boundary、no-self-trigger alignment 或 client contract DEC 的路径，也必须阻止进入 runtime playback。

Any path missing cooldown policy, category distribution, Owner review evidence, safe descriptor boundary, no-self-trigger alignment, or a client contract DEC must also be blocked from runtime playback.

## 24. 后续 WP / Follow-up WPs

推荐下一 WP 是 `WP-VOICE-DUPLEX-10P-MICRO-RESPONSE-COVERAGE-MATRIX-IMPLEMENT`，目标是 docs/metadata-only coverage matrix，不生成音频、不创建 runtime registry、不改 `src/**`、`public/**` 或 `tests/**`。

The recommended next WP is `WP-VOICE-DUPLEX-10P-MICRO-RESPONSE-COVERAGE-MATRIX-IMPLEMENT`, targeting a docs/metadata-only coverage matrix with no audio generation, no runtime registry, and no `src/**`, `public/**`, or `tests/**` changes.

第二个后续 WP 可为 `WP-VOICE-DUPLEX-10Q-MICRO-RESPONSE-ASSET-GENERATION-BATCH-PLAN`，只写 generation batch plan，不执行 generation。它应把 10P matrix 转成可授权的 batch plan。

A second follow-up may be `WP-VOICE-DUPLEX-10Q-MICRO-RESPONSE-ASSET-GENERATION-BATCH-PLAN`, limited to writing a generation batch plan without performing generation. It should turn the 10P matrix into an authorizable batch plan.

第三个后续 WP 可为 `WP-VOICE-DUPLEX-10R-MICRO-RESPONSE-OWNER-LISTENING-BATCH-01`，只在 assets 已存在且 Owner 授权后记录第一批 Owner listening result。

A third follow-up may be `WP-VOICE-DUPLEX-10R-MICRO-RESPONSE-OWNER-LISTENING-BATCH-01`, which records the first Owner listening batch only after assets exist and the Owner authorizes review.

## 25. 红线 / Redlines

本 WP 不改 `src/**`、`tests/**`、`public/**`、endpoint、route、WebSocket schema/message、`ClientMessage` / `ServerMessage`、`SessionRecord` / `session.payload`、`DuplexOrchestrator`、provider interface、`CosyVoiceTtsProvider` 或 artifact/audio route。

This WP changes no `src/**`, `tests/**`, `public/**`, endpoint, route, WebSocket schema/message, `ClientMessage` / `ServerMessage`, `SessionRecord` / `session.payload`, `DuplexOrchestrator`, provider interface, `CosyVoiceTtsProvider`, or artifact/audio route.

本 WP 不实现 runtime-triggered playback，不 autoplay，不 programmatic play，不 staging/copying/playback during snapshot，不接 Unity，不实现 mixer、ducking、AEC、no-self-trigger 或 barge-in。

This WP implements no runtime-triggered playback, no autoplay, no programmatic play, no staging/copying/playback during snapshot, no Unity, and no mixer, ducking, AEC, no-self-trigger, or barge-in behavior.

本 WP 不触 OPC、CosyVoice、TTS、inference、audio generation、model download、voice clone、adaptation、fine-tune 或 `/data/joi-voice-lab/**`。

This WP touches no OPC, CosyVoice, TTS, inference, audio generation, model download, voice clone, adaptation, fine-tune, or `/data/joi-voice-lab/**`.

本 WP 不读取、不提交、不 stage audio/model/binary 文件，不暴露 raw transcript/audio/path/message payload，不触 Walla WEM untracked report，不直接编辑 Google Drive mirror。

This WP does not read, commit, or stage audio/model/binary files, exposes no raw transcript/audio/path/message payload, does not touch the Walla WEM untracked report, and does not directly edit the Google Drive mirror.

本 WP 不臆造 broad Owner acceptance，不声明 product playback acceptance，不声明 runtime playback acceptance，不声明未列出 asset 被听过或接受。

This WP does not invent broad Owner acceptance, does not claim product playback acceptance, does not claim runtime playback acceptance, and does not claim that unlisted assets were heard or accepted.

## 26. 验收标准 / Acceptance Criteria

Doc129 必须作为 DEC-111 落地，并在 `DECISION_LOG.md` 与 `Docs/DOC_MANIFEST.json` 中登记。

Doc129 must land as DEC-111 and be registered in `DECISION_LOG.md` and `Docs/DOC_MANIFEST.json`.

验收要求包括：明确拒绝当前五项作为完整覆盖；选择结构化 coverage expansion；定义类别、变体目标、强度层级、长度层级、冷却规则、Owner review batch、acceptance thresholds 与 runtime playback readiness gate。

Acceptance requires clearly rejecting the current five items as full coverage, selecting structured coverage expansion, and defining categories, variant targets, intensity tiers, length tiers, cooldown rules, Owner review batches, acceptance thresholds, and the runtime playback readiness gate.

验收还要求本 WP 保持 docs-only，不生成音频，不触 OPC / TTS / inference，不访问 `/data/joi-voice-lab/**`，不修改 `src/**`、`tests/**`、`public/**` 或任何 runtime/client contract surface。

Acceptance also requires this WP to remain docs-only, generate no audio, touch no OPC / TTS / inference path, access no `/data/joi-voice-lab/**`, and change no `src/**`, `tests/**`, `public/**`, or runtime/client contract surface.

## 27. 验证要求 / Validation Requirements

本 WP 必须通过 bilingual docs check、`Docs/DOC_MANIFEST.json` JSON parse、diff whitespace checks、after-action verify、forbidden surface guard 与 audio/model/binary guard。

This WP must pass the bilingual docs check, `Docs/DOC_MANIFEST.json` JSON parse, diff whitespace checks, after-action verify, forbidden-surface guard, and audio/model/binary guard.

因为本 WP 是 docs-only，不修改 `src/**`、`tests/**` 或 `public/**`，build 与 full unit tests 不是技术必要条件；如果 `npm run after:verify` 内部运行它们并通过，则记录为额外验证。

Because this WP is docs-only and changes no `src/**`, `tests/**`, or `public/**`, build and full unit tests are not technically required; if `npm run after:verify` runs them internally and passes, record that as additional validation.

## 28. 参考 / References

`Docs/118_JOI_Voice_Micro_Response_Playback_Client_Visible_Audio_DEC_zh.md` / DEC-105 定义 dev-only manual playback boundary，但不授权 runtime playback。

`Docs/118_JOI_Voice_Micro_Response_Playback_Client_Visible_Audio_DEC_zh.md` / DEC-105 defines the dev-only manual playback boundary but does not authorize runtime playback.

`Docs/120_JOI_Voice_Micro_Response_Review_Asset_Staging_DEC_zh.md` / DEC-106 定义 metadata-only review asset staging boundary。

`Docs/120_JOI_Voice_Micro_Response_Review_Asset_Staging_DEC_zh.md` / DEC-106 defines the metadata-only review asset staging boundary.

`Docs/122_JOI_Voice_Micro_Response_Dev_Manual_Review_UI_DEC_zh.md` / DEC-108 定义 Debug Console dev manual review UI boundary。

`Docs/122_JOI_Voice_Micro_Response_Dev_Manual_Review_UI_DEC_zh.md` / DEC-108 defines the Debug Console dev manual review UI boundary.

`Docs/127_JOI_Voice_Micro_Response_Owner_Listening_Feedback_Record_zh.md` 与 `Docs/128_JOI_Voice_Micro_Response_Owner_Actual_Listening_Result_Record_zh.md` 记录 Owner feedback 从 pending 到 partial reviewed insufficient coverage 的更新。

`Docs/127_JOI_Voice_Micro_Response_Owner_Listening_Feedback_Record_zh.md` and `Docs/128_JOI_Voice_Micro_Response_Owner_Actual_Listening_Result_Record_zh.md` record the Owner feedback transition from pending to partial reviewed insufficient coverage.

`Docs/Voice_Assets/README.md` 说明 voice asset directory 只保存 metadata，audio binaries 不允许进入 Git，registry files 不是 runtime-readable。

`Docs/Voice_Assets/README.md` states that the voice asset directory stores metadata only, audio binaries are not allowed in Git, and registry files are not runtime-readable.
