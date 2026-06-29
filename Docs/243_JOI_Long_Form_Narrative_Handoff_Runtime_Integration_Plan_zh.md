# JOI Long-Form Narrative Handoff Runtime Integration Plan
# JOI 长文本叙事对话回接运行时集成计划

| 字段 / Field | 内容 / Value |
| --- | --- |
| 文档编号 / Doc ID | 243 |
| 文件 / File | `Docs/243_JOI_Long_Form_Narrative_Handoff_Runtime_Integration_Plan_zh.md` |
| WP | `WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-RUNTIME-INTEGRATION-PLAN-01` |
| 关联 DEC | `DEC-153_LONG_FORM_NARRATIVE_CONVERSATIONAL_HANDOFF` |
| 状态 / Status | Draft / Review Ready |
| 类型 / Type | docs-only / runtime integration plan / no code |
| 基线 / Baseline | `647e7c5bd38a98b989346a93cd1f96f17304d654` |
| 执行侧 / Execution side | Win11 Codex -> Remote SSH -> HIMO-KL-JOI |
| 仓库 / Repo | `/home/agent/Joi_Prototype` |
| 代码影响 / Code impact | None in this WP |
| 运行时影响 / Runtime impact | None in this WP |

## 1. Summary

本计划回答一个窄问题：`src/voice/longFormNarrativeHandoff.ts` 已经作为 offline policy helper 落地后，应该如何进入 JOI 真实语音链路，才能改善长故事 / 长解释像“看书”的体验，同时不破坏现有 speakable safety、delivery intent、first-speakable-chunk、CosyVoice3 streaming 和证据链。

结论：不要把 helper 直接接进 live TTS 文本重写。推荐采用分阶段路径：先把 `evaluateLongFormNarrativeHandoffPolicy()` 接入 default-off 的 runtime evaluation gate，只产出 bounded warning / evidence；再在单独授权 WP 中进入 response shaping；最后才考虑 prompt policy 或 orchestrator live shaping。默认生产行为必须保持不变。

本计划的内部追踪标签为 `Long_Form_Narrative_Handoff_Runtime_Integration`。推荐默认 gate：`JOI_LONG_FORM_NARRATIVE_HANDOFF_V0=false`。

## 2. Current Landed Assets

当前已经落地的资产：

- Doc 242: `Docs/242_JOI_Long_Form_Narrative_Conversational_Handoff_DEC_zh.md`，定义 DEC-153：长文本输出必须以 relational re-entry 结束，而不是任务完成式结束。
- Fixtures: `tests/fixtures/longFormNarrativeHandoffFixtures.ts`，覆盖 Story / Explanation / Comfort / Playful / Narrative Ending。
- Tests: `tests/voice/longFormNarrativeHandoff.test.ts`，把“像朗读”和“像对话”的区别固化成 offline contract。
- Helper: `src/voice/longFormNarrativeHandoff.ts`，导出 `evaluateLongFormNarrativeHandoffPolicy()` 与 bounded evaluation fields。

这些资产目前不影响 live prompt、不改变 orchestrator、不改变 provider route/model/interface/default，也不改变 `speakable output contract`、`deliveryIntent` 或 first speakable chunk 逻辑。

## 3. Integration Problem

Owner 反馈的核心不是 Joi 不会讲故事，而是讲完后像一个播放器完成了一段朗读：内容有了，但关系断了。若直接把 helper 接到 live 输出上，会有三个风险：

- 误伤现有 DEC-148 Speakable Output Contract，把安全清洗和表达策略混在一起。
- 误把 `deliveryIntent`、括号状态、prosody intent 或 narrator control 重新暴露给 TTS。
- 在 latency / streaming 仍在优化时，让 live response shaping 变成新的重复、截断或延迟来源。

因此本计划要求先区分 evaluation、warning、response shaping、prompt policy 四层，不把它们一次性合并。

## 4. Candidate Integration Points

### Option A: Offline Analyzer / QA Contract Only

解决什么：保持 helper 作为离线 QA contract，用于 fixtures、export analyzer 或 release gate，证明长文本是否存在 `ownerUxFeelsLikeReadingRisk`。

不解决什么：不会改变 live LLM output，也不会让真实语音自动回接用户。

风险：最低。不会影响 provider、TTS、orchestrator 或 production default。

Live output change：无。

Gate：不需要 runtime gate，或仅用于 analyzer feature flag。

Production default：不变。

Testability：最高，纯单测和 export analyzer 可覆盖。

Recommendation：保留为 Phase 1 基线，但不足以解决 Owner UX。

### Option B: Speakable Output Contract

解决什么：可以把长文本回接风险作为 speakable contract 的附加 warning，确认最终给 TTS 的 text 是否仍像文章、是否 generic assistant ending、是否缺少 relational re-entry。

不解决什么：Speakable Output Contract 的首要职责是安全可读、去内部话术、去 scaffold、保留可发声文本。它不应直接承担 persona / narrative rewriting。

风险：中等。如果把策略当作 hard sanitizer，可能再次过度裁剪自然开场句。

Live output change：Phase 2 之前应为 warning only；不得默认改写文本。

Gate：`JOI_LONG_FORM_NARRATIVE_HANDOFF_V0=true` 时只产出 evidence，不 rewrite。

Production default：不变。

Testability：高，可用 existing speakable contract integration tests 加 bounded warning fields。

Recommendation：适合作为 first runtime eval location，但必须 warning-only。

### Option C: Orchestrator Response Shaping

解决什么：在 `duplexOrchestrator` 已拿到 final assistant text、delivery intent、turn context 后，可以对长文本进行 response shaping，例如要求故事结尾回到用户、避免 `故事结束`、避免 generic assistant closing。

不解决什么：如果 LLM prompt 本身持续产生文章式输出，orchestrator 后处理只能做有限修正；也不能解决 LLM first-token latency 或 TTS segment seam。

风险：中高。若 shaping 发生在 firstSpeakableChunk / early TTS 之后，可能造成 early segment 与 final continuation 不一致；若过度 rewrite，可能损害人格自然度。

Live output change：有，但必须 default-off 并另起 implementation WP。

Gate：`JOI_LONG_FORM_NARRATIVE_HANDOFF_V0=true` 后，再加更窄 live shaping gate，例如后续 WP 定义的 `JOI_LONG_FORM_NARRATIVE_HANDOFF_LIVE_SHAPING_V0=true`。

Production default：不变。

Testability：中高，需要 orchestrator integration tests 覆盖 long-form mode、first speakable chunk、deliveryIntent、speakable contract 先后顺序。

Recommendation：Phase 4 才进入，且只针对 explicit Story / Explanation / Comfort / Playful long-form scenes。

### Option D: LLM System Prompt / Prompt Policy

解决什么：从生成源头减少文章式结尾，让 LLM 原生输出更像 Joi，而不是后处理改写。

不解决什么：prompt 不能保证所有模型输出符合 contract；不能替代 speakable output validation，也不能提供独立 bounded evidence。

风险：高。可能影响所有对话风格、记忆表达、token budget、latency、persona 一致性，并需要谨慎防止 prompt-like/meta language 被 TTS 读出。

Live output change：大。

Gate：必须单独 DEC/implementation WP，且不可默认开启。

Production default：不变，直到 Owner E2E 明确通过。

Testability：中等，需要 prompt fixture、mock LLM integration、real LLM smoke 和 Owner audible UX。

Recommendation：不是第一接入点。等 warning-only + response shaping 证据稳定后再考虑。

### Option E: deliveryIntent / Long-Form Mode Detector

解决什么：把“讲故事 / 解释 / 安抚 / playful long-form / narrative ending”识别为 interaction mode，作为 response shaping 与 TTS pacing 的上游信号。它能避免把所有长文本都套同一个回接模板。

不解决什么：mode detector 本身不生成更好的文本，也不应直接向 TTS 暴露括号提示或 internal delivery intent。

风险：中等。误判会导致不合适的语气或多余回接；如果暴露给 speakable text，可能复发内部话术被读出的问题。

Live output change：Phase 3 之前无；Phase 4 后作为 shaping input。

Gate：默认 off；先 evidence-only。

Production default：不变。

Testability：高，可基于 existing fixtures + turn context 做 deterministic tests。

Recommendation：作为 Phase 3/4 的辅助输入，而不是唯一控制点。

## 5. Recommended Integration Path

推荐路径：`Option A -> Option B warning-only -> Option E detector evidence -> Option C gated shaping -> Option D prompt policy`。

具体分阶段如下：

1. Phase 1: helper 保持 offline contract，不影响 runtime。
2. Phase 2: 增加 default-off runtime evaluation gate：`JOI_LONG_FORM_NARRATIVE_HANDOFF_V0=true`。gate 开启时只记录 bounded policy result，不改 live text。
3. Phase 3: 在 debug/evidence/export 中显示 warning：长文本是否缺少 relational re-entry、是否 generic assistant ending、是否 article-like、是否 reading-risk。
4. Phase 4: 单独 WP 引入 gated response shaping，仅针对 explicit Story / Explanation / Comfort / Playful long-form scenes。
5. Phase 5: 如果 Phase 4 仍不足，再进入 prompt policy / system prompt 调整，且必须有 Owner live smoke 与 rollback plan。

## 6. Runtime Gate Strategy

默认策略：`JOI_LONG_FORM_NARRATIVE_HANDOFF_V0=false`。

Gate off：不改变 live LLM output、TTS request text、provider route/model/interface/default、first speakable chunk 或 CosyVoice3 streaming queue。

Gate on，Phase 2：只产出 bounded evaluation evidence；不 rewrite、不裁剪、不追加句子；不把 internal policy、delivery intent、括号提示、prompt hint 发给 TTS。

Gate on，Phase 4 以后：只有单独授权 WP 才能启用 live response shaping；若 shape 后 text 与 firstSpeakableChunk / early TTS 已播放内容冲突，必须 HARD STOP 或降级为 warning-only。

## 7. Interaction Mode Detection

建议先定义只读 detector，不直接改写文本：

- `story`: 用户明确要求讲故事、睡前故事、编一个场景。
- `explanation`: 用户要求解释系统、原因、架构、技术判断。
- `comfort`: 用户疲惫、焦虑、沮丧，或要求陪伴。
- `playful`: 用户要求轻松、俏皮、想象性互动。
- `narrative_ending`: 当前 assistant text 明显进入长叙事结尾，但缺少回接。

检测输入应来自 bounded turn context、user request class、assistant text shape、deliveryIntent summary，而不是 raw prompt、raw memory、provider messages 或 secrets。检测输出只能是 internal evidence / shaping input，不可直接进入 speakable text。

## 8. Relationship With Speakable Output Contract

DEC-148 的 Speakable Output Contract 继续是 TTS 前最后一道安全门。长文本 handoff policy 不能绕过它。

推荐顺序：

1. LLM output / assistant text 生成。
2. Optional long-form evaluation warning。
3. Optional gated response shaping。
4. Speakable Output Contract 处理 internal phrase、scaffold、echo、parenthetical aside、unsafe speakable fragments。
5. firstSpeakableChunk / delivery / TTS。

注意：如果 live shaping 会追加回接句，追加后的文本仍必须再过 Speakable Output Contract。不要把 `evaluateLongFormNarrativeHandoffPolicy()` 当作 sanitizer；它是 conversational policy evaluator。

## 9. Relationship With deliveryIntent / firstSpeakableChunk

`deliveryIntent` 应该表达“如何说”，不应该变成“要读出来的内容”。长文本 handoff 可以读取 deliveryIntent 的 bounded summary，但不能把 deliveryIntent 原样拼入 speakable text。

`firstSpeakableChunk` 的目标是降低首发声延迟。长文本 handoff 的目标是改善长回复结尾的关系回接。两者关系如下：

- firstSpeakableChunk 可以先播放自然开场，但不能播放 internal policy hint。
- 如果后续 response shaping 改写 final text，必须保证 early segment 与 final continuation 不重复、不冲突。
- 对 story/explanation/comfort 长回复，first chunk 可以是 soft opening，但完整 handoff 通常在结尾。
- 如果 early TTS 已发出 story opening，final continuation 不得重新朗读 opening。

因此 Phase 4 的 runtime shaping 必须与 firstSpeakableChunk reconciliation tests 一起改，不能孤立实现。

## 10. Non-Goals

本计划不做以下事情：

- 不修改 `src/**`、`public/**`、`tests/**`。
- 不运行 runtime/browser/OPC E2E。
- 不调用 `/recognize`、`/synthesize`、`/stream_synthesize`。
- 不改变 LLM provider、TTS provider、ASR provider、route、model、interface、default。
- 不修改 `.env`，不读取或打印 secrets。
- 不启用 production live shaping。
- 不改变 CosyVoice3 streaming、WebAudio scheduler、PCM trim、silence trim。
- 不把 raw prompt、raw memory、provider body、provider messages 写入 export。
- 不处理长文本语音速度、机械杂音、click/pop、ASR miss。这些已有独立证据路径。
- 不承诺立即达到产品级实时体验。

## 11. Risks

- Overtrim risk: 如果把 policy 当 sanitizer，可能再次误删自然开场句。
- Persona flattening risk: 模板式回接会让 Joi 像客服而不是陪伴者。
- Latency risk: response shaping 若等待 full final text，可能增加首响或 continuation gap。
- Early/final mismatch risk: early TTS 已播放 A，final shaping 后变成 A'，会造成重复或语义断裂。
- Prompt leakage risk: 若把 mode / intent / policy 作为文本拼接，可能被 TTS 读出。
- Memory overreach risk: 为了显得“有关系”，错误引用记忆或假装经历。
- Evaluation drift risk: helper 的 pattern-based tests 不等于真实 Owner UX。

## 12. Staged Implementation Plan

### WP 1: Runtime Eval Gate

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-RUNTIME-EVAL-GATE-01`

目标：在 runtime/debug evidence 中 default-off 调用 `evaluateLongFormNarrativeHandoffPolicy()`，只记录 bounded warning，不改变 live output。

验收：gate off 无行为变化；gate on 只产出 evidence；无 TTS text rewrite。

### WP 2: Response Shaping

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-RESPONSE-SHAPING-01`

目标：在 explicit long-form scenes 中 default-off 生成更自然的 relational re-entry，避免 story/explanation 结束后像读完文章。

要求：必须保持 Speakable Output Contract 后置；必须和 firstSpeakableChunk reconciliation 一起测试；必须禁止 generic assistant ending。

### WP 3: Live Smoke

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-LIVE-SMOKE-01`

目标：Owner 真实语音验证故事、解释、安抚各一轮，收集五件套和 Owner audible UX note。

PASS 条件：Owner 明确确认更像对话而不是朗读；无内部话术；无 scaffold；无重复 opening；无 new latency regression。

## 13. Test Plan

单测：

- mode detector 对 story / explanation / comfort / playful / narrative_ending 分类稳定。
- `evaluateLongFormNarrativeHandoffPolicy()` 在 runtime eval path 中只产出 bounded result。
- gate off 不调用 live shaping。
- gate on warning-only 不改 assistant text / TTS request text。
- generic assistant endings 和 article-like structure 被 warning 标记。
- relational re-entry good fixture 不被误报。

集成测试：

- Speakable Output Contract 仍在 final TTS text 之前生效。
- `deliveryIntent` 不进入 speakable text。
- firstSpeakableChunk 已播放的 opening 不被 final shaping 重复。
- long story final handoff 不引入 prompt-like/meta language。

E2E smoke：仅在 Owner 明确授权后运行；必须使用真实 LLM provider，不能 mock；必须收集五件套与 Owner audible confirmation；没有 Owner 听感确认时不能标 PASS_UX。

## 14. Acceptance Criteria

Runtime Eval Gate 的接受标准：

- `JOI_LONG_FORM_NARRATIVE_HANDOFF_V0=false` 时 production default 完全不变。
- `JOI_LONG_FORM_NARRATIVE_HANDOFF_V0=true` 时只增加 bounded evidence。
- 不读取、不导出 raw prompt、raw memory、provider body、provider messages。
- 不改变 `/recognize`、`/synthesize`、`/stream_synthesize` 行为。
- 不改变 provider route/model/interface/default。
- 不改变 firstSpeakableChunk delivery behavior。
- 不把 `deliveryIntent` 或 internal policy 读出来。

Response Shaping 的接受标准：

- Story mode 结尾能自然回到用户。
- Explanation mode 不像老师考试，也不泛化成客服结尾。
- Comfort mode 低压力，不逼用户回答。
- Playful mode 可轻一点，但不模板化。
- Owner 不再把长故事体验描述为“像看书”。
- 没有新增重复、截断、内部话术、prompt leakage、opening overtrim。

## 15. Open Questions

- 长文本 handoff 的 live shaping 应放在 LLM 后、Speakable Contract 前，还是作为 LLM prompt policy 的一部分？本计划推荐先放在 LLM 后的 default-off shaping。
- 是否需要独立 `deliveryIntent` enum 扩展，还是先用 bounded detector summary？本计划推荐先不扩展 provider-facing interface。
- 对讲故事场景，Joi 应默认讲完整小段再回接，还是更频繁询问方向？需要 Owner live UX 选择。
- 对“谢谢你 / 嗯谢谢你”这类结束语，是否应纳入同一 handoff policy，还是另开 gratitude / closing response WP？
- 是否需要把 long-form handoff metrics 并入 Owner Continuous export 的标准摘要？推荐 Phase 2 先加 debug-only evidence。

## 16. Recommendation

下一步不要直接改 prompt 或 live response。先执行：

```text
WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-RUNTIME-EVAL-GATE-01
```

该 WP 应只做 default-off runtime evaluation evidence。若 evidence 与 Owner 体验一致，再进入：

```text
WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-RESPONSE-SHAPING-01
```

最后通过：

```text
WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-LIVE-SMOKE-01
```

做真实语音验证。任何 live text 改写都必须保持 default-off，且不能改变 production default。
