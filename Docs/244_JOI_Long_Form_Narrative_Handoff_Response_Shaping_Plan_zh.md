# JOI Long-Form Narrative Handoff Response Shaping Plan
# JOI 长文本叙事对话回接 Response Shaping 计划

| 字段 / Field | 内容 / Value |
| --- | --- |
| 文档编号 / Doc ID | 244 |
| 文件 / File | `Docs/244_JOI_Long_Form_Narrative_Handoff_Response_Shaping_Plan_zh.md` |
| WP | `WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-RESPONSE-SHAPING-PLAN-01` |
| 关联 DEC | `DEC-153_LONG_FORM_NARRATIVE_CONVERSATIONAL_HANDOFF` |
| 状态 / Status | Draft / Review Ready |
| 类型 / Type | docs-only / response-shaping plan / no code |
| 基线 / Baseline | `d0bf657a0276a1923e232ef28722c29b57917d3d` |
| 执行侧 / Execution side | Win11 Codex -> Remote SSH -> HIMO-KL-JOI |
| 仓库 / Repo | `/home/agent/Joi_Prototype` |
| 代码影响 / Code impact | None in this WP |
| 运行时影响 / Runtime impact | None in this WP |

## 1. Summary

本计划回答一个窄问题：在 DEC-153、Doc 242、fixtures、offline helper、runtime eval gate 与 offline synthetic smoke 已经落地后，JOI 下一步如何从“只识别 long-form narrative handoff 风险”进入“可控地改善真实输出”，而不把 production voice stack 变成不可预测的全局 prompt 实验。

结论：不要直接修改全局 runtime prompt，也不要把长文本策略塞进 DEC-148 Speakable Output Contract 当成硬 sanitizer。推荐采用 staged gated shaping：先保留 `JOI_LONG_FORM_NARRATIVE_HANDOFF_V0` 的 warning-only evidence；再新增默认关闭的 shaping gate，例如 `JOI_LONG_FORM_NARRATIVE_HANDOFF_SHAPING_V0=false`；只在明确 long-form mode 且 policy warning 命中时生成 shaping candidate；先走 synthetic/text review，再进入 Owner live smoke。

本计划的内部追踪标签为 `Long_Form_Narrative_Handoff_Response_Shaping`。本 WP 不实现 shaping，不改 runtime prompt，不改 `src/**`、`public/**` 或 `tests/**`，不运行 runtime/browser/OPC E2E。

## 2. Current Landed State

当前已经落地的资产：

- Doc 242 / DEC-153：长文本输出必须以 relational re-entry 结束，而不是任务完成式结束。
- Long-form fixtures：覆盖 Story、Explanation、Comfort、Playful、Narrative Ending 的好/坏样本。
- Offline helper：`evaluateLongFormNarrativeHandoffPolicy()` 产出 bounded policy fields。
- Runtime eval gate：`JOI_LONG_FORM_NARRATIVE_HANDOFF_V0=false` 默认关闭；开启时只记录 bounded warning/evidence，不修改 assistant text、speakable text 或 TTS request text。
- Offline synthetic smoke：验证 gate off/on、no live rewrite、analyzer/export evidence。

当前系统能识别“像看书”的风险，但还不会主动把输出修成更像对话。换句话说，evaluation 已经存在，response shaping 尚未授权。

## 3. Why Response Shaping Is Not Yet Enabled

Response shaping 暂未开启有三个原因：

1. **Production safety**：JOI 的语音链路已有 DEC-146/148/149/150/151 等多层 speakable safety。直接改 live output 可能重新引入内部话术、括号旁白、echo scaffold、early/final 重复或不安全 TTS 输入。
2. **Latency / streaming coupling**：长文本通常同时触发 first-speakable chunk、CosyVoice3 streaming、WebAudio queue、segment seam 与 continuation reconciliation。若 shaping 改写 final text，必须保证 early segment 与 final continuation 一致。
3. **Persona risk**：简单模板化追加“你觉得怎么样？”会让 Joi 更像客服，而不是自然存在的对话对象。Shaping 必须是低压、场景化、可回退的。

因此本计划只规划后续 gated implementation，不在本 WP 改任何 runtime behavior。

## 4. Candidate Shaping Points

| Option | 解决什么 / Solves | 不解决什么 / Does not solve | 风险 / Risk | 改变 live output | 需要 default-off gate | 影响 production default | 影响 first speakable / TTS streaming | 测试难度 | 推荐程度 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A. Eval only / 只保留 warning | 保留现有可观测性；证明哪些长回复缺少 relational re-entry | 不改善真实输出 | 最低；不会碰 TTS/LLM/orchestrator | 否 | 否，可继续沿用 eval gate | 否 | 否 | 低 | 保留为 Phase 1 baseline，但不足以解决 UX |
| B. LLM prompt policy shaping | 从生成源头减少文章式输出；可能更自然 | 不能保证模型稳定遵守；不能替代 speakable contract | 高；可能影响所有短对话、persona、token、latency | 是，全局风险大 | 必须 | 不得默认开启 | 可能改变 first chunk 文本和 timing | 高，需要 real LLM + Owner UX | 不作为第一步 |
| C. Post-LLM text rewrite | 可在 LLM 完成后追加/替换结尾回接；实现位置清晰 | 无法改善 LLM 中段组织；可能显得机械 | 中高；可能过度 rewrite 或破坏自然文本 | 是 | 必须 | 不得默认开启 | 若在 early TTS 后 rewrite，容易 early/final mismatch | 中高 | 仅作为 bounded candidate，不可直接全局启用 |
| D. Orchestrator response shaping | 能结合 turn context、mode、policy warning、first-speakable state 做有限 shaping | 不解决模型源头与 TTS 音频自然度 | 中；需要严格顺序和 evidence | 是 | 必须 | 不得默认开启 | 必须和 firstSpeakable reconciliation 联测 | 中高 | 推荐作为首个 implementation 层 |
| E. Speakable output contract enforcement | 保证 TTS 输入仍安全；可阻止 unsafe shaped text | 不应承担 persona/narrative rewriting | 中；若变成 sanitizer 会误删自然开场 | Phase 2 应只 warning；hard enforcement 风险高 | 如果改文本则必须 | 不得默认开启 | 可能影响 early candidate 安全判定 | 中 | 作为最终 safety check，不作为主要 shaping 引擎 |
| F. deliveryIntent / mode-specific shaping | 根据 story/explanation/comfort/playful 选择不同回接策略，避免一刀切 | detector 自身不生成好文本 | 中；误判会造成不合适语气 | 仅 Phase 4 后 | 必须 | 不得默认开启 | 需要保证 mode 与 first chunk 一致 | 中 | 推荐作为 D 的输入信号 |

## 5. Recommended Shaping Strategy

推荐策略：**不直接改全局 runtime prompt；采用 staged gated shaping。**

- Phase 1：保持 eval gate，只记录 warning/evidence。当前已完成。
- Phase 2：新增 shaping gate：`JOI_LONG_FORM_NARRATIVE_HANDOFF_SHAPING_V0=false`。
- Phase 3：仅当明确 long-form mode 且 policy warning 命中时生成 shaping candidate。Candidate 先作为 evidence，不立即替换 live text。
- Phase 4：通过 synthetic/text smoke 验证 candidate 后，在单独授权 implementation WP 中允许 gated replacement。
- Phase 5：Owner text review 和 voice smoke 通过后，再考虑是否进入 prompt policy；prompt policy 仍必须单独 DEC/authorization。

推荐的首个 implementation 不应修改 provider，不应修改 global prompt，不应改变 production default。它应在 orchestrator 层或一个纯 helper 层生成 bounded shaping candidate，然后再交给 Speakable Output Contract 验证。

## 6. Gate Strategy

建议新增 gate：

```text
JOI_LONG_FORM_NARRATIVE_HANDOFF_SHAPING_V0=false
```

Gate 行为：

- Gate off：完全不改 live output；不改 assistant text；不改 speakable text；不改 TTS request text；只保留现有 eval evidence。
- Gate on, evidence-only subphase：生成 `longFormNarrativeHandoffShapingCandidate` bounded metadata，但不替换文本。
- Gate on, replacement subphase：只有单独授权 WP 才能将 candidate 替换为 final speakable candidate，并且替换后必须再次通过 Speakable Output Contract。

Activation 约束：

```text
JOI_LONG_FORM_NARRATIVE_HANDOFF_V0=true
AND JOI_LONG_FORM_NARRATIVE_HANDOFF_SHAPING_V0=true
AND detectedMode in [story, explanation, comfort, playful, narrative_ending]
AND longFormNarrativeHandoffPolicyStatus == warning
AND not safety_refusal
AND not code_or_command_output
AND not explicit_article_report_request
```

## 7. Mode Detection

允许 shaping 的 long-form modes：

- `story`: 用户要求讲故事、睡前故事、寓言、场景叙述。
- `explanation`: 用户要求长解释、架构说明、原因分析。
- `comfort`: 用户显露疲惫、焦虑、失落，或要求陪伴/安慰。
- `playful`: 用户要求轻松、调皮、想象性互动。
- `narrative_ending`: assistant 已明显进入叙事结尾，但缺少回到用户的关系空间。

Mode detection 输入必须是 bounded turn context、user text class、assistant text shape、policy evaluation result、deliveryIntent summary。不得读取或导出 raw prompt、raw memory、provider body、provider messages 或 secrets。

Mode detection 输出只能作为 internal evidence / shaping input；不得直接拼入 speakable text，也不得被 TTS 读出。

## 8. Rewrite Boundaries

允许 shaping 的情况：

- story request。
- long-form explanation。
- comfort / soothing response。
- playful long-form response。
- narrative ending。
- policy warning 命中，且原文缺少 relational re-entry 或以 task-completion ending 结束。

不允许 shaping 的情况：

- 短确认，例如“好”“可以”“我知道了”。
- 安全拒绝、边界声明、de-escalation。
- 系统错误、provider error、网络错误、fallback。
- 事实性短答。
- 代码/命令输出、日志、diff、配置文本。
- 用户明确要求完整文章、报告、列表、原文朗读或不要打断。
- E2E analyzer/debug output。
- 已经通过 `ownerUxFeelsConversationalSignal=true` 的自然结尾。

Shaping 不得：

- 删除自然开场句。
- 插入内部策略名、prompt-like language、括号旁白或 deliveryIntent 字段。
- 让 Joi 重复“我在 / 我听着”类旧 Presence opening。
- 让 early TTS 已播放文本与 final continuation 不一致。
- 绕过 Speakable Output Contract。

## 9. Speakable Output Compatibility

Speakable Output Contract 仍是 TTS 前最后一道安全门。推荐顺序：

1. LLM assistant text 生成。
2. Long-form eval gate 记录 bounded policy result。
3. Optional shaping candidate 生成。
4. Optional gated replacement。
5. Speakable Output Contract 验证 shaped text。
6. firstSpeakableChunk / final TTS reconciliation。
7. TTS provider。

若 shaping candidate 不能通过 Speakable Output Contract，应降级为原文 + warning evidence，或使用更窄的 safe fallback candidate。不得把 policy helper 当 sanitizer，也不得把 speakable contract 扩展成 persona rewriting 引擎。

## 10. Failure Modes

可能失败模式与处理：

- **Template ending loop**：每个故事都变成“你现在感觉怎么样？”；处理：mode-specific candidate，限制重复结尾模板。
- **Overtrim / overrewrite**：自然开场被误删；处理：shaping 只追加/轻改结尾，默认不改开头。
- **Early/final mismatch**：early chunk 已播放 A，final shaped text 变 A'；处理：replacement 必须在 final TTS reconciliation 前记录 affected prefix，并测试 early/final continuation。
- **Safety regression**：安全拒绝被温柔化或绕过；处理：safety refusal 禁止 shaping。
- **Article request regression**：用户明确要完整报告时被强行对话化；处理：explicit article/report request 禁止 shaping。
- **Latency regression**：等待 full final text 增加首响；处理：Phase 2/3 只 evidence，不影响 first audio；Phase 4 要测 firstSpeakable timing。
- **Internal phrase leak**：candidate 中出现 policy/prompt/delivery intent；处理：Speakable Output Contract 与 forbidden marker tests。

## 11. Implementation Sequence

建议后续 WP sequence：

1. `WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-SHAPING-GATE-01`
   - 新增 default-off `JOI_LONG_FORM_NARRATIVE_HANDOFF_SHAPING_V0`。
   - 生成 bounded shaping candidate evidence，不替换 live text。
   - 验证 gate off 无行为变化，gate on 只产出 candidate metadata。

2. `WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-SHAPING-FIXTURES-02`
   - 扩展 story/explanation/comfort/playful fixtures。
   - 固化好/坏 candidate，包括避免模板化回接、避免安全拒绝 rewrite、避免 report/code 输出 rewrite。
   - 不运行 live provider。

3. `WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-TEXT-SMOKE-01`
   - 使用 synthetic text flow 检查 candidate -> Speakable Output Contract -> firstSpeakable compatibility。
   - 仍不启动 runtime/browser/OPC。

4. `WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-LIVE-SMOKE-01`
   - Owner 单独授权后运行真实语音 smoke。
   - 只在 Owner 环境适合时做 audible UX confirmation。
   - 若无 Owner 明确听感确认，不得标 PASS_UX。

## 12. Test Plan

后续 implementation WP 至少覆盖：

- Gate off：assistant text、speakable text、TTS request text 完全不变。
- Gate on candidate-only：bad story 产生 candidate 和 warning，但不替换 live text。
- Gate on replacement：仅授权后替换，替换后再次通过 Speakable Output Contract。
- Good story / comfort fixture：不误报 reading-risk，不追加多余结尾。
- Generic assistant ending：产生 warning 与 candidate。
- Article-like explanation：若用户没要求 report，产生 warning；若用户明确要求 report，不 shaping。
- Safety refusal：不 shaping。
- Code/command output：不 shaping。
- Short factual answer：不 shaping。
- firstSpeakable early/final reconciliation：不重复、不冲突。
- Analyzer/export：只记录 bounded classes，不输出 raw prompt/provider body/memory/audio。

## 13. Acceptance Criteria

后续 shaping implementation 进入 live smoke 前必须满足：

- `JOI_LONG_FORM_NARRATIVE_HANDOFF_SHAPING_V0=false` 时所有现有 tests 通过，live text 不变。
- `JOI_LONG_FORM_NARRATIVE_HANDOFF_SHAPING_V0=true` 时 only targeted long-form scenes 产生 candidate。
- Replacement subphase 默认关闭，除非 Owner 单独授权。
- Shaped output 通过 Speakable Output Contract。
- No raw prompt / raw memory / provider body / provider messages / secrets exported。
- No internal phrase / deliveryIntent / policy marker spoken。
- firstSpeakable / final TTS reconciliation tests 通过。
- Owner live smoke 只能在明确听感确认后标 `PASS_UX`。

## 14. Non-Goals

本计划不实现：

- runtime prompt 修改。
- LLM provider/model/route 切换。
- TTS/ASR provider 修改。
- source code / public UI / tests 修改。
- runtime/browser/OPC E2E。
- `/recognize`、`/synthesize`、`/stream_synthesize` 调用。
- response shaping live replacement。
- production default behavior change。
- 长文本语音速度、click/pop、segment seam、ASR miss、TTFA 优化。

## 15. Open Questions

- Shaping candidate 是只追加结尾，还是允许轻微改写最后一句？推荐先只追加/替换结尾窗口，不改开头和中段。
- Story mode 的自然回接是否需要 persona-specific variants，避免模板感？推荐 fixtures 先定义 5-8 个 low-pressure variants。
- Comfort mode 是否应更谨慎，避免把用户情绪强行总结？推荐 comfort shaping 只提供空间，不做诊断。
- Explanation mode 如何区分“用户要报告”与“用户想聊天式解释”？推荐由 explicit article/report request guard 控制。
- Live smoke 是否应和 latency/streaming smoke 分开？推荐分开，避免把文本 UX 与 TTS 音频问题混在一起。
