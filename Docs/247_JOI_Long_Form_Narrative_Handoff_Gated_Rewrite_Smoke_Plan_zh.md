# 247 - JOI 长文本叙事回接 Gated Rewrite Smoke Plan

| 字段 | 值 |
| --- | --- |
| Doc ID | 247 |
| 文件 | `Docs/247_JOI_Long_Form_Narrative_Handoff_Gated_Rewrite_Smoke_Plan_zh.md` |
| WP | `WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-GATED-REWRITE-SMOKE-PLAN-01` |
| 状态 | Plan / Gate-held / Not for runtime implementation yet |
| 类型 | docs-only / gated rewrite smoke plan / no code |
| Baseline | `3cd7ea57f1830f8d88c0207d6599a42b4b130873` |
| Code / runtime impact | None |

## 1. Purpose / 目的

本文件只定义未来长文本叙事回接 gated rewrite smoke 的安全边界、证据要求、Owner review 产物、rollback / kill switch 与 landing criteria。

这不是 runtime implementation 授权，不是 live rewrite 授权，不是 prompt 修改授权，也不是 speakable / TTS request rewrite 授权。当前仓库已经有 warning / candidate / preview-seed / dynamic-variation / anti-repetition 的离线证据链；Doc 247 的作用是把下一步 rewrite smoke 限定成 default off、preview-only、可审查、可回滚的窄门。

## 2. Current State

已落地或已 gate-held 的前置事实：

- Doc 242 / DEC-153 定义长文本叙事回复不应像“看书”，应在结尾回到对话关系。
- Doc 243 规划 runtime integration，但不授权直接 live rewrite。
- Doc 244 规划 response shaping，要求先走 default-off evidence gate。
- `JOI_LONG_FORM_NARRATIVE_HANDOFF_V0` 只提供 warning / evidence，不改变 heard output。
- `JOI_LONG_FORM_NARRATIVE_HANDOFF_SHAPING_V0` 只提供 candidate metadata，`rewriteApplied=false`。
- Preview examples 是 Owner-review seeds，不是 production copy，不是 fixed suffix，不是 universal ending sentence。
- Doc 246 要求 dynamic variation / anti-repetition：handoff 是 strategy，不是句子后缀。
- `evaluateLongFormNarrativeHandoffDynamicVariation()` 已提供离线 anti-repetition evidence，但未接入 live rewrite。
- 没有 live assistant text rewrite。
- 没有 speakable text rewrite。
- 没有 TTS request text rewrite。
- Doc 245 Bounded Affective Self-State 仍为 gate-held research，不进入 runtime EmotionAuthority。

## 3. Definition of Gated Rewrite

未来 gated rewrite 必须是 default off，且不是 production default。任何 smoke 都必须证明它没有绕过现有安全门。

建议 gate 草案：

```bash
JOI_LONG_FORM_NARRATIVE_HANDOFF_V0=true
JOI_LONG_FORM_NARRATIVE_HANDOFF_SHAPING_V0=true
JOI_LONG_FORM_NARRATIVE_HANDOFF_REWRITE_SMOKE_V0=true
JOI_LONG_FORM_NARRATIVE_HANDOFF_REWRITE_APPLY_V0=false
```

语义约束：

- `REWRITE_SMOKE_V0=true` 只允许产生 rewrite candidate / proposed rewritten text / Owner review artifact。
- `REWRITE_APPLY_V0=false` 必须保证候选 rewrite 不替换 live assistant text。
- 在没有单独 Owner 授权前，`REWRITE_APPLY_V0` 必须保持 false。
- 即使 `REWRITE_APPLY_V0=true` 在未来被单独授权，也必须先通过 safety / project-governance / code / full-article / anti-repetition / speakable-output 复核。
- 任何 runtime smoke 必须明确记录 no live output rewrite、no speakable text rewrite、no TTS request text rewrite 的 truth fields。

## 4. Phased Plan

### Phase A - Offline Rewrite Preview Smoke

输入：离线 fixture、五件套 export 中的 bounded assistant text excerpt / hash / case id、已有 candidate metadata。

输出：rewrite candidate、candidate hash、original hash、anti-repetition risk、guard decision、Owner review markdown under `/tmp/joi-*`。

要求：不启动 runtime，不触 provider，不改 live assistant text，不改 speakable text，不改 TTS request text。该阶段是推荐下一 WP。

### Phase B - Debug-Console-Only Review Smoke

输入：真实 session export 的 bounded evidence。

输出：debug / analyzer 中仅展示 candidate fields 和 Owner review link，不替换任何用户可听或可见的 live assistant answer。

要求：UI 必须标注 preview-only。若 candidate 出现 high anti-repetition risk、guardBlocked 或 uncertain guard，则只记录 blocked evidence。

### Phase C - Non-Speaking Text Shadow Smoke

输入：runtime turn 的 post-contract assistant text。

输出：shadow rewrite candidate，写入 bounded responseTiming / export fields。

要求：candidate 不进入 current turn assistant display，不进入 speakable text，不进入 TTS request text。该阶段只验证分类、证据字段、回滚和无副作用。

### Phase D - Gated Live Text-Only Smoke

输入：Owner 专门授权的短 smoke。

输出：如果 `REWRITE_APPLY_V0=true` 且所有 guards pass，可在 debug text-only surface 展示 rewritten text。

要求：仍不得进入 speakable text 和 TTS request text，除非另有单独 speakable/TTS gate 授权。必须支持一键关闭 flag 回退到原始文本。

### Phase E - Speakable / TTS Rewrite Gate

这是单独未来 WP，不由 Doc 247 授权。

要求：任何进入 speakable text 或 TTS request text 的 rewrite，必须重新通过 DEC-148 Speakable Output Contract、DEC-149 scaffold suppression、DEC-151 parenthetical / delivery intent rules，以及 early-TTS / final reconciliation evidence。没有该 gate 时，保持 no speakable text rewrite 和 no TTS request text rewrite。

## 5. Non-Bypassable Guards

任何 rewrite smoke 都必须先检查并保留以下 guard：

- Safety refusal guard：安全拒绝、边界说明、危机/高风险内容不得被柔化成陪伴式回接。
- Project governance prompt guard：WP、DEC、repo、commit、landing、exact-file staging、Walla WEM、provider route 等治理内容不得被改写成闲聊。
- Code / command / log output guard：代码、命令、日志、diff、JSON、配置片段不得被添加情感性收尾。
- Full article / report guard：用户明确要求完整文章、报告、总结、清单时，不得擅自改写结构或添加口语回接。
- Explicit complete-text request guard：用户要求原文、逐字、完整输出时，不得 rewrite。
- High-risk medical / legal / financial caution guard：高风险建议不得被暖场、弱化、替换或添加依赖性话术。
- Dependency / intimacy risk guard：不得制造“必须继续聊”“我会一直陪着你”等义务、依赖、留存暗示。
- EmotionAuthority gate guard：Doc 245 仍是 research record，不能用 JOI 的 affective self-state 作为 rewrite runtime authority。

若 guard 判断不确定，默认 no apply，只记录 blocked evidence。

## 6. Anti-Repetition Requirements

Doc 246 的原则必须作为 rewrite smoke 的硬前置：

- handoff is strategy, not suffix。
- preview examples are seeds, not production copy。
- no universal ending sentence。
- no mechanical random pick。
- no nearby repeated strategy。
- no repeated opening pattern。
- no repeated question shape。
- context-sensitive variation required。

未来 gated rewrite smoke 必须调用或复用 anti-repetition evaluation。若 risk 为 high，rewrite must not apply；只记录 evidence。若连续多轮使用相同 opening pattern、question shape、emotional move 或 proposed ending kind，必须降级为 preview-only / blocked。

## 7. Evidence / Analyzer / Export Requirements

Rewrite smoke 必须记录 bounded evidence，不得在普通日志中输出 full raw prompt、raw memory、provider body、完整敏感长文本或 TTS/provider payload。优先记录 hash、case id、短 bounded excerpt、risk class 与 guard reason。

建议 responseTiming / analyzer 字段：

```json
{
  "longFormNarrativeRewriteSmokeCandidatePresent": true,
  "longFormNarrativeRewriteSmokeWouldApply": false,
  "longFormNarrativeRewriteSmokeApplied": false,
  "longFormNarrativeRewriteOriginalHash": "...",
  "longFormNarrativeRewriteCandidateHash": "...",
  "longFormNarrativeRewriteReason": "...",
  "longFormNarrativeRewriteAntiRepetitionRisk": "low",
  "longFormNarrativeRewriteGuardBlocked": false,
  "longFormNarrativeRewriteBlockedReason": null
}
```

Owner review artifact 可以写入 `/tmp/joi-*`，包含可人工审查的 candidate preview text。该 artifact 不应进入生产日志、runtime prompt、provider body 或常规 export payload；如需保存到 repo，必须另有 docs/evidence WP 授权。

## 8. Rollback / Kill Switch

Kill switch / rollback 必须简单且可验证：

- 关闭 `JOI_LONG_FORM_NARRATIVE_HANDOFF_REWRITE_SMOKE_V0` 后，只保留既有 candidate evidence。
- `JOI_LONG_FORM_NARRATIVE_HANDOFF_REWRITE_APPLY_V0=false` 时，绝不替换 live assistant text。
- Smoke failure 不应产生 unsafe rewrite，只应产生 blocked evidence。
- Guard uncertain -> no apply。
- Anti-repetition high risk -> no apply。
- Owner reported awkwardness / repeated mouthfeel / dependency risk -> immediate flag-off rollback。
- Rollback 不应改变 provider route、model、interface、default，也不应触发 runtime cleanup 或 tunnel lifecycle action。

## 9. Acceptance Criteria

未来 gated rewrite smoke landing 前必须满足：

- default off。
- not production default。
- no provider route/model/interface/default change。
- no live output rewrite until explicit apply flag authorization。
- no speakable text rewrite before dedicated speakable gate。
- no TTS request text rewrite before dedicated TTS gate。
- safety refusal guard preserved。
- project governance prompt guard preserved。
- code / command / log guard preserved。
- explicit full article / report guard preserved。
- anti-repetition risk evaluated and surfaced。
- Owner review artifact produced under `/tmp/joi-*`。
- `rewriteApplied` / `longFormNarrativeRewriteSmokeApplied` truth fields are accurate。
- rollback / kill switch verified。
- Doc 245 remains gate-held。
- Doc 246 dynamic variation rules remain active and unchanged。

## 10. Non-Goals

本计划不授权：

- runtime rewrite implementation。
- live assistant text rewrite。
- speakable text rewrite。
- TTS request text rewrite。
- prompt main-chain rewrite。
- provider route/model/interface/default changes。
- production default behavior changes。
- EmotionAuthority runtime implementation。
- roadshow signal changes。
- WebAudio / TTS / ASR / LLM route changes。
- runtime/browser/OPC E2E。
- `/recognize`、`/synthesize`、`/stream_synthesize` provider calls。

## 11. Recommended Next WP

推荐下一步：

`WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-OFFLINE-REWRITE-PREVIEW-SMOKE-01`

该 WP 应仅做 offline rewrite preview smoke：读取 fixtures 或 bounded export evidence，生成 rewrite candidate 与 Owner review artifact；不 apply，不进入 live assistant text，不进入 speakable text，不进入 TTS request text，不改 provider / runtime default。若 Owner review 认为候选仍有固定模板、复读、过度亲密、客服话术、文章化或依赖风险，则继续停留在 preview-only。
