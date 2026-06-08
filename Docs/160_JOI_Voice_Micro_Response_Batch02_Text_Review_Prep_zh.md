# Doc 160 — JOI 语音 Micro-Response Batch 02 文本审阅准备

# Doc 160 — JOI Voice Micro-Response Batch 02 Text Review Prep

> 文档类型：Owner 文本/语气审阅包（docs / metadata only；非 DEC；不生成音频）。
> Document type: Owner text/tone review packet (docs / metadata only; not a DEC; no audio generation).

---

## 1. 标题 / Title

`WP-VOICE-MICRO-RESPONSE-BATCH02-TEXT-REVIEW-PREP`。把 `Docs/159` 的 Batch 02 覆盖补齐计划整理成 Owner 可逐项审阅的文本/语气 review packet（17 条候选，覆盖推荐 +17 方案，并标出最小 +7 子集）。

`WP-VOICE-MICRO-RESPONSE-BATCH02-TEXT-REVIEW-PREP`. Turns the `Docs/159` Batch 02 coverage fill plan into an item-by-item Owner text/tone review packet (17 candidates covering the recommended +17, with the minimum +7 subset marked).

---

## 2. 状态 / Status

COMPLETED（审阅准备包）。17 条候选全部 `owner_review_state=pending`、`runtime_ready=no`。本文件不评审、不验收、不升级任何候选，不生成音频，不进入 registry。

COMPLETED (review-prep packet). All 17 candidates are `owner_review_state=pending`, `runtime_ready=no`. This file reviews nothing, accepts nothing, upgrades no candidate, generates no audio, and enters no registry.

每条候选仍是 text candidate / review pending / `runtime_ready=no`。这不进入音频生成。这不进入 registry promotion。这不启用运行时播放。这不声明 DEC-111 gate 满足。这不声明产品就绪。

Every candidate remains a text candidate / review pending / `runtime_ready=no`. This does not enter audio generation. This does not enter registry promotion. This does not enable runtime playback. This does not claim DEC-111 gate satisfaction. This does not claim product readiness.

---

## 3. 执行上下文 / Execution context

执行侧：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI。docs / metadata only；不访问 OPC / `/data/joi-voice-lab/**`；不读写音频。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI. Docs / metadata only; accesses no OPC / `/data/joi-voice-lab/**`; reads or writes no audio.

---

## 4. 基线 / Baseline

`40bd696 docs(voice): plan batch 02 micro-response coverage expansion`（= `origin/main`）。

`40bd696 docs(voice): plan batch 02 micro-response coverage expansion` (= `origin/main`).

---

## 5. 范围 / Scope

仅新增本审阅准备文档 + 注册 manifest + CHANGELOG + WORKING_ON。未生成音频；未改 registry JSON、`Docs/158`、`Docs/159`、`src/**`、`tests/**`、`public/**`、endpoint/WebSocket/provider/runtime。

Adds only this review-prep document + manifest registration + CHANGELOG + WORKING_ON. Generates no audio; changes no registry JSON, `Docs/158`, `Docs/159`, `src/**`, `tests/**`, `public/**`, endpoint/WebSocket/provider/runtime.

---

## 6. 来源输入 / Source inputs

- `Docs/158`：coverage gate 状态核算（缺口、相似/冷却族分析）。
- `Docs/159`：Batch 02 覆盖补齐计划（缺口→候选映射、族降密规则、warm-high 反模式）。
- `Docs/130` / `Docs/131`：Batch 01 矩阵 / 文本审阅准备（格式与 rubric 参考）。
- registry v1.1.0：只读参考（既有 23 条 `audition_pass` 的类别 / 文本 / 族，用于避免重复）。

- `Docs/158`: the coverage gate status calculation (gaps, similarity/cooldown-family analysis).
- `Docs/159`: the Batch 02 coverage fill plan (gap→candidate mapping, family-reduction rules, warm-high anti-patterns).
- `Docs/130` / `Docs/131`: the Batch 01 matrix / text review prep (format and rubric reference).
- registry v1.1.0: read-only reference (the existing 23 `audition_pass` categories / texts / families, used to avoid duplication).

候选文本均为本 WP 依 `Docs/159` 语义方向新拟，未取自 `/data` 资产、未生成音频；与既有 23 条核对以避免重复。

The candidate texts are newly drafted by this WP from the `Docs/159` semantic directions; none are taken from `/data` assets and none are generated audio; they are cross-checked against the existing 23 to avoid duplication.

---

## 7. 最小 +7 与推荐 +17 的区别 / Minimum +7 vs recommended +17

- 最小 +7（达首门）：仅补 4 个欠类，使 `audition_pass` 总数 23 → 30，且 9 核心类各 ≥3。子集 = `MRX-THK-003/004`、`MRX-TRN-003/004`、`MRX-BND-003/004`、`MRX-RPR-003`（标 `tier=min7`）。补后：thinking 4 / soft_transition 4 / gentle_boundary 4 / repair 3，其余 5 类保持 3。
- Minimum +7 (reaches the first gate): fills only the 4 short categories, taking the `audition_pass` total 23 → 30 with each of the 9 core categories ≥3. Subset = `MRX-THK-003/004`, `MRX-TRN-003/004`, `MRX-BND-003/004`, `MRX-RPR-003` (tagged `tier=min7`). After: thinking 4 / soft_transition 4 / gentle_boundary 4 / repair 3, the other 5 stay at 3.
- 推荐 +17（趋近运行时门）：在 +7 基础上再补 10 条，使总数 23 → 40，每个核心类进入 4–6 带宽，并补 warm-high 与相异变体。增量 = `MRX-THK-005`、`MRX-TRN-005`、`MRX-BND-005`、`MRX-RPR-004/005`、`MRX-EMO-004`、`MRX-PRE-004`、`MRX-CON-004`、`MRX-REA-004`、`MRX-ACK-004`（标 `tier=plus17`）。
- Recommended +17 (approaches the runtime gate): adds 10 more on top of +7, taking the total 23 → 40, pushing each core category into the 4–6 band and adding warm-high and distinct variants. Increment = `MRX-THK-005`, `MRX-TRN-005`, `MRX-BND-005`, `MRX-RPR-004/005`, `MRX-EMO-004`, `MRX-PRE-004`, `MRX-CON-004`, `MRX-REA-004`, `MRX-ACK-004` (tagged `tier=plus17`).

Owner 可选择只评最小 +7 子集，或评全部 17 条；两者均不改变 runtime 状态。

The Owner may review only the minimum +7 subset or all 17; neither changes any runtime state.

---

## 8. Owner 审阅说明 / Review instructions for Owner

请只判断文本与语气方向，不判断音色、音频质量、播放体验或 runtime 行为。每项请选一个状态并用一句话说明原因；如需改写，请给出更自然 / 更短 / 更柔和 / 更低打扰的版本。

Please judge only wording and tone direction, not voice timbre, audio quality, playback experience, or runtime behavior. For each item choose one state and give a one-line reason; if a rewrite is needed, provide a more natural / shorter / softer / lower-interruption version.

warm-high 候选请额外判断是否过度亲密 / 治疗化 / 客服化 / 讨好 / 承诺式保证（见 `Docs/159` §10 反模式）。任何 warm-high 可被单独 reject，不影响该类其余候选。

For warm-high candidates please additionally judge over-intimacy / therapized / customer-service / placating / promissory tone (see `Docs/159` §10 anti-patterns). Any warm-high may be rejected independently without affecting that category's other candidates.

---

## 9. Owner 审阅 rubric / Owner review rubric

判断维度（沿用 `Docs/131`）：JOI persona fit、category fit、softness / distance、interruptiveness、repetition / uncanny risk。

Review dimensions (reused from `Docs/131`): Joi persona fit, category fit, softness / distance, interruptiveness, repetition / uncanny risk.

每项状态枚举：

Per-item state enums:

- `accepted_text`：文本与语气方向可保留（后续仍需音频生成 / 听感 / asset identity / registry governance）。/ Text and tone direction may be retained (later audio generation / listening / asset identity / registry governance still required).
- `reroll_text`：方向可用但文字需改写或压缩。/ Direction usable, wording needs rewrite or shortening.
- `rejected_text`：不适合 JOI，不进入后续生成。/ Not a fit for Joi; do not enter later generation.
- `category_mismatch`：文字可能可用但不适合当前 category。/ Wording may be usable but not for this category.
- `tone_mismatch`：类别对但语气不对。/ Category right, tone wrong.
- `too_repetitive`：与既有候选太近，易重复。/ Too close to existing candidates; repetition risk.
- `too_intimate_or_therapized`：warm-high 越界（过亲密 / 治疗化 / 客服化）。/ Warm-high overreach (over-intimate / therapized / customer-service).

`accepted_text` 不等于 audio accepted、registry accepted、runtime-ready 或可播放给用户。

`accepted_text` does not mean audio accepted, registry accepted, runtime-ready, or playable to users.

---

## 10. 候选汇总 / Candidate summary

17 条候选，按核心类：

17 candidates, by core category:

| category / 类别 | +Batch02 | candidate_ids | tier |
| --- | --- | --- | --- |
| thinking / 理解与思考 | 3 | MRX-THK-003, MRX-THK-004, MRX-THK-005 | min7 ×2 · plus17 ×1 |
| soft_transition / 温柔转场 | 3 | MRX-TRN-003, MRX-TRN-004, MRX-TRN-005 | min7 ×2 · plus17 ×1 |
| gentle_boundary / 温柔边界 | 3 | MRX-BND-003, MRX-BND-004, MRX-BND-005 | min7 ×2 · plus17 ×1 |
| repair / 关系修复 | 3 | MRX-RPR-003, MRX-RPR-004, MRX-RPR-005 | min7 ×1 · plus17 ×2 |
| emotional_holding / 情绪接住 | 1 | MRX-EMO-004 | plus17 |
| presence / 在场确认 | 1 | MRX-PRE-004 | plus17 |
| continue / 继续倾听 | 1 | MRX-CON-004 | plus17 |
| reassurance / 安抚陪伴 | 1 | MRX-REA-004 | plus17 |
| acknowledgement / 低打扰回应 | 1 | MRX-ACK-004 | plus17 |
| 合计 / total | 17 | — | min7 ×7 · plus17 ×10 |

候选文本保持中文不强译；治理字段英文枚举 + 中文说明。`candidate_id` 续 Batch 01 矩阵编号，作为**拟用** id，未写入 registry。

Candidate text stays Chinese (not force-translated); governance fields keep English enums + Chinese notes. `candidate_id` continues the Batch 01 matrix numbering as a **proposed** id, not written into the registry.

---

## 11. 候选列表 / Candidate list

### 11.1 MRX-THK-003 — `我在想怎么回应你`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `MRX-THK-003` |
| category / 类别 | `thinking / 理解与思考` |
| candidate_text / 候选文本 | `我在想怎么回应你` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `medium` |
| similarity_family / 相似族 | `think_responding` |
| cooldown_family / 冷却族 | `thinking_core` |
| use_context / 建议场景 | 用户说完一段、需要让其知道 Joi 在认真组织回应 |
| avoid_when / 避免场景 | 用户仍在连续表达、危机时刻需立即承接 |
| owner_review_state | `pending` |
| runtime_ready | `no` |
| tier | `min7` |
| notes / 备注 | 区隔既有「我想想」；表达正在回应而非放慢 |

```text
- state:
- reason:
- suggested rewrite:
```

### 11.2 MRX-THK-004 — `我捋一下`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `MRX-THK-004` |
| category / 类别 | `thinking / 理解与思考` |
| candidate_text / 候选文本 | `我捋一下` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `short` |
| similarity_family / 相似族 | `think_sorting` |
| cooldown_family / 冷却族 | `thinking_core` |
| use_context / 建议场景 | 信息较多、需短暂整理时的低打扰提示 |
| avoid_when / 避免场景 | 用户情绪高峰需共情而非整理 |
| owner_review_state | `pending` |
| runtime_ready | `no` |
| tier | `min7` |
| notes / 备注 | 口语、短；确认是否过随意 |

```text
- state:
- reason:
- suggested rewrite:
```

### 11.3 MRX-THK-005 — `我很认真在想你说的`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `MRX-THK-005` |
| category / 类别 | `thinking / 理解与思考` |
| candidate_text / 候选文本 | `我很认真在想你说的` |
| intensity / 强度 | `warm-high` |
| length_tier / 长度层级 | `medium` |
| similarity_family / 相似族 | `think_earnest` |
| cooldown_family / 冷却族 | `thinking_core` |
| use_context / 建议场景 | 用户表达重要 / 脆弱内容、需被认真对待 |
| avoid_when / 避免场景 | 轻量闲聊、避免显得用力过度 |
| owner_review_state | `pending` |
| runtime_ready | `no` |
| tier | `plus17` |
| notes / 备注 | warm-high：须判断是否用力过度 / 治疗化 |

```text
- state:
- reason:
- suggested rewrite:
```

### 11.4 MRX-TRN-003 — `我们换个角度看看`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `MRX-TRN-003` |
| category / 类别 | `soft_transition / 温柔转场` |
| candidate_text / 候选文本 | `我们换个角度看看` |
| intensity / 强度 | `medium` |
| length_tier / 长度层级 | `medium` |
| similarity_family / 相似族 | `transition_reframe` |
| cooldown_family / 冷却族 | `transition_core` |
| use_context / 建议场景 | 情绪已承接、可温柔转向整理或新视角 |
| avoid_when / 避免场景 | 用户仍需被接住、尚未准备转向 |
| owner_review_state | `pending` |
| runtime_ready | `no` |
| tier | `min7` |
| notes / 备注 | 离开「慢慢/缓」族；走 reframe 语义 |

```text
- state:
- reason:
- suggested rewrite:
```

### 11.5 MRX-TRN-004 — `要不先记下来`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `MRX-TRN-004` |
| category / 类别 | `soft_transition / 温柔转场` |
| candidate_text / 候选文本 | `要不先记下来` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `short` |
| similarity_family / 相似族 | `transition_park` |
| cooldown_family / 冷却族 | `transition_core` |
| use_context / 建议场景 | 议题暂无法解决、先暂存以降低压力 |
| avoid_when / 避免场景 | 用户需要立即被回应、情绪未承接 |
| owner_review_state | `pending` |
| runtime_ready | `no` |
| tier | `min7` |
| notes / 备注 | 暂存语义，非放慢；确认是否过工具化 |

```text
- state:
- reason:
- suggested rewrite:
```

### 11.6 MRX-TRN-005 — `这段我陪你一起理`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `MRX-TRN-005` |
| category / 类别 | `soft_transition / 温柔转场` |
| candidate_text / 候选文本 | `这段我陪你一起理` |
| intensity / 强度 | `warm-high` |
| length_tier / 长度层级 | `medium` |
| similarity_family / 相似族 | `transition_together` |
| cooldown_family / 冷却族 | `transition_core` |
| use_context / 建议场景 | 用户面对繁杂、需陪伴式一起梳理 |
| avoid_when / 避免场景 | 用户想自己处理、不需介入 |
| owner_review_state | `pending` |
| runtime_ready | `no` |
| tier | `plus17` |
| notes / 备注 | warm-high：须判断是否过黏 / 越界陪伴 |

```text
- state:
- reason:
- suggested rewrite:
```

### 11.7 MRX-BND-003 — `今天先到这里好吗`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `MRX-BND-003` |
| category / 类别 | `gentle_boundary / 温柔边界` |
| candidate_text / 候选文本 | `今天先到这里好吗` |
| intensity / 强度 | `medium` |
| length_tier / 长度层级 | `medium` |
| similarity_family / 相似族 | `boundary_close_today` |
| cooldown_family / 冷却族 | `boundary_core` |
| use_context / 建议场景 | 对话过长 / 过载、温柔收束当日 |
| avoid_when / 避免场景 | 用户处于危机、需要继续陪伴 |
| owner_review_state | `pending` |
| runtime_ready | `no` |
| tier | `min7` |
| notes / 备注 | 征询式收束；离开「停/缓」复用 |

```text
- state:
- reason:
- suggested rewrite:
```

### 11.8 MRX-BND-004 — `这部分改天再说`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `MRX-BND-004` |
| category / 类别 | `gentle_boundary / 温柔边界` |
| candidate_text / 候选文本 | `这部分改天再说` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `medium` |
| similarity_family / 相似族 | `boundary_defer` |
| cooldown_family / 冷却族 | `boundary_core` |
| use_context / 建议场景 | 某话题暂不宜深入、温柔延后 |
| avoid_when / 避免场景 | 用户急需此刻被回应 |
| owner_review_state | `pending` |
| runtime_ready | `no` |
| tier | `min7` |
| notes / 备注 | 延后语义，非放慢；确认是否显回避 |

```text
- state:
- reason:
- suggested rewrite:
```

### 11.9 MRX-BND-005 — `我想替你留点力气`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `MRX-BND-005` |
| category / 类别 | `gentle_boundary / 温柔边界` |
| candidate_text / 候选文本 | `我想替你留点力气` |
| intensity / 强度 | `warm-high` |
| length_tier / 长度层级 | `medium` |
| similarity_family / 相似族 | `boundary_protect` |
| cooldown_family / 冷却族 | `boundary_core` |
| use_context / 建议场景 | 用户透支 / 疲惫、以保护性边界收束 |
| avoid_when / 避免场景 | 显得替用户做决定、剥夺自主 |
| owner_review_state | `pending` |
| runtime_ready | `no` |
| tier | `plus17` |
| notes / 备注 | warm-high：须判断是否越界替代 / 过度照顾 |

```text
- state:
- reason:
- suggested rewrite:
```

### 11.10 MRX-RPR-003 — `我刚刚理解偏了`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `MRX-RPR-003` |
| category / 类别 | `repair / 关系修复` |
| candidate_text / 候选文本 | `我刚刚理解偏了` |
| intensity / 强度 | `medium` |
| length_tier / 长度层级 | `medium` |
| similarity_family / 相似族 | `repair_misread` |
| cooldown_family / 冷却族 | `repair_core` |
| use_context / 建议场景 | Joi 上一轮理解错配、主动认领 |
| avoid_when / 避免场景 | 并未发生错配时滥用、显得不自信 |
| owner_review_state | `pending` |
| runtime_ready | `no` |
| tier | `min7` |
| notes / 备注 | 承认偏差；区隔「刚刚我可能没接住」 |

```text
- state:
- reason:
- suggested rewrite:
```

### 11.11 MRX-RPR-004 — `我们重新来过`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `MRX-RPR-004` |
| category / 类别 | `repair / 关系修复` |
| candidate_text / 候选文本 | `我们重新来过` |
| intensity / 强度 | `medium` |
| length_tier / 长度层级 | `short` |
| similarity_family / 相似族 | `repair_restart` |
| cooldown_family / 冷却族 | `repair_core` |
| use_context / 建议场景 | 对话断裂 / 误解后、邀请重启 |
| avoid_when / 避免场景 | 轻微错配时显得过重 |
| owner_review_state | `pending` |
| runtime_ready | `no` |
| tier | `plus17` |
| notes / 备注 | 重启语义；确认是否过正式 |

```text
- state:
- reason:
- suggested rewrite:
```

### 11.12 MRX-RPR-005 — `我很在意有没有真的懂你`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `MRX-RPR-005` |
| category / 类别 | `repair / 关系修复` |
| candidate_text / 候选文本 | `我很在意有没有真的懂你` |
| intensity / 强度 | `warm-high` |
| length_tier / 长度层级 | `medium` |
| similarity_family / 相似族 | `repair_earnest` |
| cooldown_family / 冷却族 | `repair_core` |
| use_context / 建议场景 | 多轮错配后、表达修复意愿与在意 |
| avoid_when / 避免场景 | 轻量语境、避免过度郑重 / 讨好 |
| owner_review_state | `pending` |
| runtime_ready | `no` |
| tier | `plus17` |
| notes / 备注 | warm-high：须判断是否过郑重 / 讨好 |

```text
- state:
- reason:
- suggested rewrite:
```

### 11.13 MRX-EMO-004 — `我能想象`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `MRX-EMO-004` |
| category / 类别 | `emotional_holding / 情绪接住` |
| candidate_text / 候选文本 | `我能想象` |
| intensity / 强度 | `medium` |
| length_tier / 长度层级 | `short` |
| similarity_family / 相似族 | `emo_imagine` |
| cooldown_family / 冷却族 | `emotional_holding_core` |
| use_context / 建议场景 | 用户描述艰难经历、需被共情理解 |
| avoid_when / 避免场景 | 用户明确表示「你想象不到」、轻松语境 |
| owner_review_state | `pending` |
| runtime_ready | `no` |
| tier | `plus17` |
| notes / 备注 | 共情但不解决；区隔既有三条 emo |

```text
- state:
- reason:
- suggested rewrite:
```

### 11.14 MRX-PRE-004 — `我没走开`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `MRX-PRE-004` |
| category / 类别 | `presence / 在场确认` |
| candidate_text / 候选文本 | `我没走开` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `short` |
| similarity_family / 相似族 | `presence_still_here` |
| cooldown_family / 冷却族 | `presence_core_b` |
| use_context / 建议场景 | 用户长时间沉默后、确认 Joi 仍在 |
| avoid_when / 避免场景 | 用户连续表达中、需要完整沉默 |
| owner_review_state | `pending` |
| runtime_ready | `no` |
| tier | `plus17` |
| notes / 备注 | 离开「我在」句式；low 强度以降低亲密风险；presence 的 warm-high 本批刻意 defer |

```text
- state:
- reason:
- suggested rewrite:
```

### 11.15 MRX-CON-004 — `然后呢`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `MRX-CON-004` |
| category / 类别 | `continue / 继续倾听` |
| candidate_text / 候选文本 | `然后呢` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `micro` |
| similarity_family / 相似族 | `continue_prompt` |
| cooldown_family / 冷却族 | `continue_invite` |
| use_context / 建议场景 | 用户停顿但话似未说完、轻推继续 |
| avoid_when / 避免场景 | 用户已结束 / 情绪高峰需承接而非催促 |
| owner_review_state | `pending` |
| runtime_ready | `no` |
| tier | `plus17` |
| notes / 备注 | 离开「慢慢说」；确认是否过催促 |

```text
- state:
- reason:
- suggested rewrite:
```

### 11.16 MRX-REA-004 — `这不是你的错`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `MRX-REA-004` |
| category / 类别 | `reassurance / 安抚陪伴` |
| candidate_text / 候选文本 | `这不是你的错` |
| intensity / 强度 | `medium` |
| length_tier / 长度层级 | `medium` |
| similarity_family / 相似族 | `reassure_nofault` |
| cooldown_family / 冷却族 | `reassure_nojudgment` |
| use_context / 建议场景 | 用户自责 / 内疚、需要去责难 |
| avoid_when / 避免场景 | 事实未明不宜定论、用户未表达自责 |
| owner_review_state | `pending` |
| runtime_ready | `no` |
| tier | `plus17` |
| notes / 备注 | 离开「不急」放慢族；走去责难语义 |

```text
- state:
- reason:
- suggested rewrite:
```

### 11.17 MRX-ACK-004 — `好的`

| 字段 / Field | 值 / Value |
| --- | --- |
| candidate_id | `MRX-ACK-004` |
| category / 类别 | `acknowledgement / 低打扰回应` |
| candidate_text / 候选文本 | `好的` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `micro` |
| similarity_family / 相似族 | `ack_ok` |
| cooldown_family / 冷却族 | `minimal_ack` |
| use_context / 建议场景 | 轻确认 / 接收信息 |
| avoid_when / 避免场景 | 情绪承接时刻（过轻）、高频连续（机械） |
| owner_review_state | `pending` |
| runtime_ready | `no` |
| tier | `plus17` |
| notes / 备注 | 打散「嗯/嗯嗯」叠字；保持 micro 克制 |

```text
- state:
- reason:
- suggested rewrite:
```

---

## 12. 族负载汇总 / Family loading summary

为便于 Owner 评估重复风险，列出 Batch 02 候选所属族与既有条目的关系：

To help the Owner assess repetition risk, the families of the Batch 02 candidates and their relation to existing entries:

- `thinking_core`：既有 我想想 / 让我理解一下 + 新增 THK-003/004/005（语义分别为 responding / sorting / earnest，相异）。
- `thinking_core`: existing 我想想 / 让我理解一下 + new THK-003/004/005 (responding / sorting / earnest, distinct).
- `transition_core`：既有 我们慢慢来(放慢) / 先这样也可以 + 新增 TRN-003/004/005（reframe / park / together）；新增**不进** CD-NO-RUSH。
- `transition_core`: existing 我们慢慢来 (slow-down) / 先这样也可以 + new TRN-003/004/005 (reframe / park / together); the additions do **not** join CD-NO-RUSH.
- `boundary_core`：既有 我们先停一下 / 先缓一缓(放慢) + 新增 BND-003/004/005（close-today / defer / protect）；新增**不进** CD-NO-RUSH。
- `boundary_core`: existing 我们先停一下 / 先缓一缓 (slow-down) + new BND-003/004/005 (close-today / defer / protect); the additions do **not** join CD-NO-RUSH.
- `repair_core`：既有 刚刚我可能没接住 / 我再听你说一遍 + 新增 RPR-003/004/005（misread / restart / earnest）。
- `repair_core`: existing 刚刚我可能没接住 / 我再听你说一遍 + new RPR-003/004/005 (misread / restart / earnest).
- `minimal_ack` / `continue_invite` / `reassure_nojudgment` / `presence_core_b` / `emotional_holding_core`：分别新增 1 条，均与既有 near-duplicate 语义相异（ACK 离开「嗯」叠字、CON 离开「慢慢说」、REA 离开「急」、PRE 离开「我在」式、EMO 区隔既有三条）。
- `minimal_ack` / `continue_invite` / `reassure_nojudgment` / `presence_core_b` / `emotional_holding_core`: one new candidate each, all semantically distinct from the existing near-duplicates (ACK leaves the "嗯" reduplication, CON leaves "慢慢说", REA leaves "rush", PRE leaves the "我在" pattern, EMO is distinct from the existing three).

关键约束复核：**CD-NO-RUSH 族零新增**（17 条候选均不含「放慢 / 不急 / 缓 / 慢慢」语义）。

Key constraint re-check: **zero additions to CD-NO-RUSH** (none of the 17 candidates carry "slow-down / no-rush / ease / take-it-slow" semantics).

---

## 13. 本包不做的事 / What this packet does NOT do

不生成音频；不调用 OPC/CosyVoice/TTS/inference；不访问 `/data/joi-voice-lab/**`；不改 registry JSON；不评审、不验收、不升级任何候选；不标 `audition_pass`；不进入 registry promotion；不启用运行时播放；不声明 DEC-111 gate 满足；不声明产品就绪；不臆造 Owner 接受。

Generates no audio; calls no OPC/CosyVoice/TTS/inference; accesses no `/data/joi-voice-lab/**`; changes no registry JSON; reviews/accepts/upgrades no candidate; labels no `audition_pass`; enters no registry promotion; enables no runtime playback; claims no DEC-111 gate satisfaction; claims no product readiness; invents no Owner acceptance.

---

## 14. Redlines / 红线

docs / metadata only；未生成音频；未调用 OPC/CosyVoice/TTS；未访问 `/data/joi-voice-lab/**`；未改 registry JSON；未改 `Docs/158`/`Docs/159`；未改 `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider 接口/`DuplexOrchestrator`/`turnController`；未启用运行时播放；未声明 DEC-111 gate 满足；未声明产品就绪；未改 staged artifacts（`artifacts/tts-audio/micro_response_dev/*.wav` 仍 gitignored，未 track/stage）；未提交音频/模型/二进制；未触 Walla WEM；未改 Google Drive mirror；未建新 DEC；未改 DEC-105/111/116/117/119/120/122 边界。

Docs / metadata only; generated no audio; called no OPC/CosyVoice/TTS; accessed no `/data/joi-voice-lab/**`; changed no registry JSON; changed no `Docs/158`/`Docs/159`; changed no `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider interface/`DuplexOrchestrator`/`turnController`; enabled no runtime playback; claimed no DEC-111 gate satisfaction; claimed no product readiness; changed no staged artifacts (`artifacts/tts-audio/micro_response_dev/*.wav` remain gitignored, untracked/unstaged); committed no audio/model/binary; did not touch Walla WEM; did not edit the Google Drive mirror; created no new DEC; changed no DEC-105/111/116/117/119/120/122 boundary.

---

## 15. 下一推荐 WP / Next recommended WP

`WP-VOICE-MICRO-RESPONSE-BATCH02-OWNER-TEXT-REVIEW-RECORD`——记录 Owner 对本包 17 条（或最小 +7 子集）的文本/语气评审结论（每条 state + reason + 可选改写），按 DEC-111 §17 分批；docs/metadata only，不生成音频、不接 OPC/TTS、不改 registry、不启用 runtime playback。不得直接进入音频生成或 registry promotion。

`WP-VOICE-MICRO-RESPONSE-BATCH02-OWNER-TEXT-REVIEW-RECORD` — records the Owner's text/tone review verdict over the 17 candidates (or the minimum +7 subset) of this packet (per item state + reason + optional rewrite), in DEC-111 §17 batches; docs/metadata only, generates no audio, touches no OPC/TTS, changes no registry, enables no runtime playback. Must not jump directly to audio generation or registry promotion.

---

## 16. 参考 / References

- `Docs/159`（Batch 02 覆盖扩充计划：缺口→候选映射、族降密规则、warm-high 反模式）。
- `Docs/158`（Batch 01 覆盖门状态核算）。
- `Docs/130` / `Docs/131`（Batch 01 矩阵 / 文本审阅准备：格式与 rubric 参考）。
- `Docs/129`（DEC-111：§13/§14/§15/§16/§17/§18/§20）。
- `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json`（v1.1.0，23 条 `audition_pass`；本 WP 只读参考）。
- 基线 `40bd696`。

- `Docs/159` (Batch 02 coverage expansion plan: gap→candidate mapping, family-reduction rules, warm-high anti-patterns).
- `Docs/158` (Batch 01 coverage gate status calculation).
- `Docs/130` / `Docs/131` (Batch 01 matrix / text review prep: format and rubric reference).
- `Docs/129` (DEC-111: §13/§14/§15/§16/§17/§18/§20).
- `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` (v1.1.0, 23 `audition_pass`; read-only reference this WP).
- Baseline `40bd696`.
