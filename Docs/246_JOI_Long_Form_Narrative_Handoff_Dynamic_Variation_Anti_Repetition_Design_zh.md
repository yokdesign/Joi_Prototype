# 246 - JOI 长文本叙事回接动态变体与防复读设计说明
# JOI Long-Form Narrative Handoff Dynamic Variation Anti-Repetition Design

| 字段 / Field | 内容 / Value |
| --- | --- |
| 文档编号 / Doc ID | 246 |
| 文件 / File | `Docs/246_JOI_Long_Form_Narrative_Handoff_Dynamic_Variation_Anti_Repetition_Design_zh.md` |
| WP | `WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-DYNAMIC-VARIATION-ANTI-REPETITION-DESIGN-01` |
| 状态 / Status | Design Note / Review Ready |
| 类型 / Type | docs-only / design note / anti-repetition architecture / no code |
| 基线 / Baseline | `54d3eb6d7be3218a956ddf1e5ad650207360df52` |
| 执行侧 / Execution side | Win11 Codex -> Remote SSH -> HIMO-KL-JOI |
| 仓库 / Repo | `/home/agent/Joi_Prototype` |
| 代码影响 / Code impact | None in this WP |
| 运行时影响 / Runtime impact | None in this WP |

## 1. Purpose

本设计说明补上 Doc 242-244 与后续 preview examples 之间缺少的一层：长回复回接不是一句可以到处粘贴的结尾，而是一种动态、场景化、可避重复的对话策略。

核心结论：**长回复回接是一种策略，不是一句后缀**。任何未来的 live response shaping 都必须先满足 dynamic variation、anti-repetition、防复读、场景敏感、用户状态敏感与安全边界，而不是把 Owner-review preview examples 直接变成生产话术。

本 WP 只新增文档和 manifest/governance 摘要。它 is not for runtime implementation，不授权 no live rewrite、no speakable text rewrite、no TTS request text rewrite 的任何反向变更，也不授权 provider、prompt、TTS、ASR、LLM、browser queue 或 EmotionAuthority runtime 修改。

## 2. Background

Owner 在长回复语音测试中指出两类 UX 问题：

- 如果 JOI 只是把故事讲完然后结束，体验像在听朗读或看书，而不是和一个人在交流。
- 如果系统用固定结尾来修这个问题，JOI 又会变成复读机，反复输出相似的口头禅、客服式回访或模板化安慰。

已落地状态：

- Doc 242 / DEC-153 定义 long-form narrative handoff 的目标：长文本要回到关系空间，不只是任务完成。
- Doc 243 规划 runtime integration，先 warning/evidence，再考虑 gated shaping。
- Doc 244 规划 response shaping，要求 default-off、candidate-first、不可改 production default。
- 后续 fixtures/text-smoke/preview-tone 工作把 `longFormNarrativeHandoffProposedEndingPreviewExamples` 限定为 Owner-review seed examples。
- Doc 245 仍是 gate-held research record，不授权 EmotionAuthority runtime。

本设计将这些结论合并成未来实现前的强约束：Preview examples are seeds, not production copy, not fixed suffix, no universal ending sentence。

## 3. Core Principles

1. **策略优先**：long-form handoff 是 conversation strategy，不是 literal suffix。
2. **动态变体**：dynamic variation 必须根据场景、用户输入、上一轮结尾、候选池与语气目标选择表达。
3. **防复读**：anti-repetition 必须在 runtime gate 之前成为测试和 evidence 的一部分，避免 JOI 被训练成复读机。
4. **低压回接**：回接应给用户空间，不强行索取情绪、不制造义务、不把对话关进心理咨询式问卷。
5. **安全优先**：安全拒绝、代码/命令、完整报告、项目治理文本、debug/analyzer 输出不得被对话化改写。
6. **默认不改输出**：在单独 implementation WP 之前，no live rewrite、no speakable text rewrite、no TTS request text rewrite。
7. **可观测但有界**：future evidence 只能记录 bounded classes、hash、counts、risk labels，不导出 raw prompt、raw memory、provider body、provider messages、raw audio 或 secrets。

## 4. Anti-Repetition Risk

固定结尾的风险不是小问题，而是会直接破坏 JOI 的存在感：

- 每个故事后都问同一句，用户会感到 JOI 在套模板。
- 每次解释后都说同类理解检查，会像客服脚本。
- 每次安慰后都把话题推回用户情绪，会产生压力。
- 每次 playful 场景都用同一种俏皮收尾，会显得刻意。
- 一旦这类模式进入 TTS，重复会比文本更明显，听感上更像复读机。

因此未来 implementation 至少要记录：

- recent handoff class history；
- recent surface phrase hash；
- recent semantic intent class；
- repeated opening / repeated ending count；
- fixed-template suspicion；
- Owner-note 里的 `复读` / `复读机` / `template feel` 类 evidence；
- candidate 被 anti-repetition gate 拒绝的原因。

## 5. Dynamic Variation Dimensions

未来 candidate selection 至少应考虑以下维度：

| Dimension | 作用 | 示例 bounded class |
| --- | --- | --- |
| Scenario | 区分 story、explanation、comfort、playful、narrative ending | `story`, `explanation`, `comfort`, `playful` |
| User intent | 用户是要听完、讨论、休息、被陪伴、还是要报告 | `listen_mode`, `discuss_mode`, `report_requested` |
| User state | 控制亲密度、压力、是否要追问 | `tired`, `curious`, `low_energy`, `unknown` |
| Recent handoff | 避免上一轮刚用过的结尾类别 | `recent_same_kind`, `recent_safe` |
| Surface variation | 避免相同词组、相同开头、相同节奏 | `phrase_hash_distance_ok` |
| Safety class | 拒绝不该改写的输出 | `safety_refusal`, `code_output`, `full_report` |
| Voice shape | 避免长尾句、硬转折、过度情绪化 | `low_pressure`, `brief`, `soft` |

动态变体不是随机换词。它应该是 bounded selection：先过滤不允许改写的场景，再选择语义合适的回接动作，最后用 anti-repetition constraints 排除刚出现过或过于相似的表达。

## 6. Future Runtime Design Sketch

未来 runtime 设计可以分为五层，但本 WP 不实现：

1. **Evaluation layer**
   - 复用 `JOI_LONG_FORM_NARRATIVE_HANDOFF_V0` warning/evidence。
   - 输入是 bounded text shape 和 mode signal，不是 raw prompt/provider body。

2. **Candidate layer**
   - 仅在 `JOI_LONG_FORM_NARRATIVE_HANDOFF_SHAPING_V0=true` 时产生 candidate metadata。
   - Candidate 应包含 `candidateKind`、`candidateAction`、`toneClass`、`pressureClass`、`riskClass`、`antiRepetitionDecision`。

3. **Variation layer**
   - 使用 scenario-sensitive pools 和 recent-history avoidance。
   - 对候选做 surface hash / semantic class / opening phrase 检查。

4. **Safety layer**
   - 先检查 forbidden output class，再检查 Speakable Output Contract。
   - 如果不安全，保持原文并记录 bounded warning。

5. **Replacement layer**
   - 默认不存在；只有单独 Owner 授权 implementation 才能进入。
   - 即使授权，也必须证明 no live rewrite 默认关闭、no speakable text rewrite 默认关闭、no TTS request text rewrite 默认关闭，并验证 first-speakable/final TTS handoff 不重复。

## 7. Relationship to Existing Preview Examples

`longFormNarrativeHandoffProposedEndingPreviewExamples` 的地位必须保持清楚：

- Preview examples are seeds。
- They are Owner-review preview seeds。
- They are not production copy。
- They are not fixed suffix。
- They are not universal ending sentence。
- They are not live output。
- They are not speakable text。
- They are not TTS request text。

这些 preview examples 可以帮助 Owner 判断“方向是否像 JOI”，但不能被未来 implementation 原样放进 TTS。未来 candidate generator 应把它们视为 tonal reference / fixture seeds，而不是 runtime sentence library。

## 8. Required Gates Before Implementation

任何实现 WP 之前，至少需要以下 gate：

- `JOI_LONG_FORM_NARRATIVE_HANDOFF_V0` 仍为 warning/evidence gate。
- `JOI_LONG_FORM_NARRATIVE_HANDOFF_SHAPING_V0` 仍默认关闭。
- 新增 anti-repetition evidence：recent class、surface hash、semantic class、重复风险。
- 新增 dynamic variation fixtures：同一 scenario 多次运行不得总选同一表达。
- 新增 guard fixtures：安全拒绝、代码/命令、完整报告、项目治理 prompt 不改写。
- 新增 user-state-sensitive pressure tests：疲惫/低能量时不强追问，不制造义务。
- 新增 no-template tests：不得固定使用同一个开头、同一尾句、同一客服式回访。
- 新增 no live rewrite / no speakable text rewrite / no TTS request text rewrite assertions。
- Owner review 只能评估方向，不能把 preview seed 当作 production acceptance。

## 9. Non-goals

本 WP 不做：

- runtime implementation。
- response shaping replacement。
- prompt rewrite。
- live assistant text rewrite。
- speakable text rewrite。
- TTS request text rewrite。
- provider route/model/interface/default change。
- production default behavior change。
- EmotionAuthority runtime implementation。
- Doc 245 gate advancement。
- runtime/browser/OPC E2E。
- `/recognize`、`/synthesize`、`/stream_synthesize` 调用。
- Walla WEM 读取或改动。

## 10. Recommended Next WP

推荐下一步：

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-DYNAMIC-VARIATION-FIXTURES-01`

该 WP 应只做 fixtures / tests / bounded candidate quality evidence，不做 live rewrite。建议优先覆盖：

- story 连续多轮不能重复同一 handoff kind；
- explanation 不能总是同一句理解检查；
- comfort 不能强行总结用户情绪；
- playful 不能变成客服或固定俏皮句；
- explicit report / code / safety refusal / governance prompts must remain unchanged；
- preview examples remain seeds and not production wording；
- `rewriteApplied` remains false until a separate Owner authorization。

只有这些通过后，才应该讨论更窄的 runtime implementation WP。
