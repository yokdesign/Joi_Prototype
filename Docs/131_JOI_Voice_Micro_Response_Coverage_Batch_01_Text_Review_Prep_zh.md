# Doc 131 - JOI Voice Micro-response Coverage Batch 01 Text Review Prep / JOI 语音微回应覆盖 Batch 01 文本审阅准备

Status: Operational - Owner text/tone review prep - Non-DEC - Docs/metadata-only - No audio
状态：Operational - Owner 文本/语气审阅准备 - 非 DEC - docs/metadata-only - 不生成音频

WP: `WP-VOICE-DUPLEX-10Q-MICRO-RESPONSE-COVERAGE-BATCH-01-TEXT-REVIEW-PREP`
Baseline: `e232de6 docs(voice): add micro-response coverage matrix`
Execution side: Win11 Codex -> HIMO-KL-JOI
Date: 2026-06-06
Repo: `/home/agent/Joi_Prototype`
Decision class: docs-only review-prep packet; NOT DEC; NOT runtime playback authorization
Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`

## 1. 标题 / Title

本文准备 JOI 语音 micro-response Batch 01 的 Owner 文本与语气审阅包，来源是 Doc130 coverage matrix 中 `first_batch_candidate=yes` 的 25 项。

This document prepares the Owner text and tone review packet for JOI Voice micro-response Batch 01, sourced from the 25 `first_batch_candidate=yes` rows in the Doc130 coverage matrix.

本文不是音频生成计划，不是 registry JSON，不是 runtime playback DEC，也不是 Debug Console、endpoint、route、WebSocket、provider、Unity、mixer、AEC 或 barge-in 实现。

This document is not an audio generation plan, not a registry JSON file, not a runtime playback DEC, and not a Debug Console, endpoint, route, WebSocket, provider, Unity, mixer, AEC, or barge-in implementation.

## 2. 状态 / Status

状态为 Operational，含义是 Batch 01 文本审阅材料已经整理完成，可供 Owner 对候选文本、类别、距离感、柔和度和重复风险做逐项判断。

Operational status means the Batch 01 text review material has been prepared so the Owner can judge candidate wording, category, distance, softness, and repetition risk item by item.

所有候选仍保持 `runtime_ready=no`。本文件不把任何 `pending` 项升级为 accepted，也不把五个已听 reference anchors 升级为 product acceptance。

All candidates remain `runtime_ready=no`. This file upgrades no `pending` item to accepted and does not promote the five heard reference anchors into product acceptance.

## 3. 执行上下文 / Execution Context

本 WP 由 Win11 Codex 通过 Remote SSH 在 HIMO-KL-JOI canonical repo 执行。HIMO-KL-JOI `/home/agent/Joi_Prototype` 仍是唯一工程 source of truth。

This WP is executed by Win11 Codex through Remote SSH in the HIMO-KL-JOI canonical repo. HIMO-KL-JOI `/home/agent/Joi_Prototype` remains the sole engineering source of truth.

本 WP 只处理 Markdown 与 manifest/worklog 元数据，不访问 OPC，不访问 `/data/joi-voice-lab/**`，不读取或生成任何 audio/model/binary。

This WP handles only Markdown and manifest/worklog metadata. It does not access OPC, does not access `/data/joi-voice-lab/**`, and reads or generates no audio/model/binary file.

## 4. 基线 / Baseline

起始基线为 `e232de6 docs(voice): add micro-response coverage matrix`，对应 `WP-VOICE-DUPLEX-10P-MICRO-RESPONSE-COVERAGE-MATRIX-IMPLEMENT` 的落地结果。

The starting baseline is `e232de6 docs(voice): add micro-response coverage matrix`, corresponding to the landing result of `WP-VOICE-DUPLEX-10P-MICRO-RESPONSE-COVERAGE-MATRIX-IMPLEMENT`.

Doc130 已经定义 55 项文本候选、十个 category、五个 partial heard/reference anchors、25 项 Batch 01 候选、review state 定义和 runtime readiness gate。

Doc130 already defines 55 text candidates, ten categories, five partial heard/reference anchors, 25 Batch 01 candidates, review-state definitions, and the runtime readiness gate.

## 5. 范围 / Scope

本 WP 只允许新增本审阅准备文档，并更新 `Docs/DOC_MANIFEST.json`、`CHANGELOG.md` 与 `WORKING_ON.md`。

This WP may only add this review-prep document and update `Docs/DOC_MANIFEST.json`, `CHANGELOG.md`, and `WORKING_ON.md`.

本 WP 不修改 Doc130 的结构或内容，不修改 `src/**`、`tests/**`、`public/**`，不新增 endpoint，不修改 route、WebSocket schema/message、`ClientMessage`、`ServerMessage`、`SessionRecord`、provider interface 或 runtime contract。

This WP does not change the structure or content of Doc130, does not modify `src/**`, `tests/**`, or `public/**`, adds no endpoint, and changes no route, WebSocket schema/message, `ClientMessage`, `ServerMessage`, `SessionRecord`, provider interface, or runtime contract.

## 6. 来源矩阵 / Source Matrix

来源文档是 `Docs/130_JOI_Voice_Micro_Response_Asset_Coverage_Matrix_zh.md`，本文件只提取其中 `## 12. Batch 01 候选集合 / Batch 01 Candidate Set` 的 25 行。

The source document is `Docs/130_JOI_Voice_Micro_Response_Asset_Coverage_Matrix_zh.md`; this document only extracts the 25 rows from `## 12. Batch 01 Candidate Set`.

提取结果经校验：25 项全部为 `first_batch_candidate=yes`，全部为 `runtime_ready=no`，且没有新增 Doc130 外的候选。

The extraction is verified: all 25 items are `first_batch_candidate=yes`, all remain `runtime_ready=no`, and no candidate outside Doc130 is invented.

## 7. 审阅目的 / Review Purpose

本次审阅的目的，是先在文字层面确认哪些 micro-response 候选符合 JOI 的在场感、克制感、温柔度和低打扰要求。

The purpose of this review is to first confirm at the text level which micro-response candidates fit Joi's presence, restraint, softness, and low-interruption requirements.

本次审阅也用于提前排除过客服、过治疗、过亲密、过机械、过重复、类别错配或语气错配的文本，避免后续音频生成浪费。

This review also removes text that feels too customer-service-like, too therapeutic, too intimate, too robotic, too repetitive, category-mismatched, or tone-mismatched before future audio generation spends effort on it.

## 8. Owner 审阅说明 / Review Instructions For Owner

请先只判断文本与语气方向，不判断音色、音频质量、播放体验或 runtime 行为。

Please judge only wording and tone direction first, not voice timbre, audio quality, playback experience, or runtime behavior.

每一项建议选择一个状态，并用一句话说明原因。如需要修改，请给出更自然、更短、更柔和或更低打扰的改写。

For each item, choose one state and add a short reason. If the item needs revision, provide a more natural, shorter, softer, or lower-interruption rewrite.

五个已听 anchors（`我在`、`慢慢说`、`没关系`、`我听着`、`不用急`）只能作为 partial heard/reference 项处理。它们不能因为出现在本包里就被当作完整产品接受。

The five heard anchors (`我在`, `慢慢说`, `没关系`, `我听着`, and `不用急`) must remain partial heard/reference items. Their presence in this packet must not be treated as full product acceptance.

## 9. Batch 01 候选列表 / Batch 01 Candidate List

Batch 01 共 25 项，覆盖十个 category。候选文本本身保持中文，不强行翻译；治理字段以英文枚举和中文说明并存。

Batch 01 contains 25 items across ten categories. Candidate text remains in Chinese and is not force-translated; governance fields keep English enums together with Chinese explanations.

| category / 类别 | count / 数量 |
| --- | --- |
| `continue / 继续倾听` | 3 |
| `emotional holding / 情绪接住` | 3 |
| `gentle boundary / 温柔边界` | 2 |
| `low-interruption acknowledgement / 低打扰回应` | 3 |
| `presence / 在场确认` | 3 |
| `reassurance / 安抚陪伴` | 3 |
| `repair / 关系修复` | 2 |
| `silence / 沉默陪伴` | 2 |
| `soft transition / 温柔转场` | 2 |
| `thinking / 理解与思考` | 2 |

### 9.1 MRX-PRE-001 - `我在`

中文审阅提示：此项是已听 reference anchor；本轮只能做 text/tone 审阅，不升级为 product acceptance。

English review note: This item is a heard reference anchor; this round can only review text and tone, not promote it to product acceptance.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-PRE-001` |
| category / 类别 | `presence / 在场确认` |
| candidate_text / 候选文本 | `我在` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `micro` |
| cooldown_family / 冷却族 | `presence_core` |
| similarity_family / 相似族 | `presence_i_am_here` |
| suggested_use_context / 建议场景 | 用户停顿、迟疑、确认是否仍有人听 |
| avoid_when / 避免场景 | 用户正在连续表达或需要完整沉默 |
| owner_review_state / 当前审阅状态 | `partial_heard_reference` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 10N 已听参考项；不等于完整产品接受 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.2 MRX-PRE-002 - `在呢`

中文审阅提示：此项仍为 pending 文本候选；本轮只判断文字、类别与语气方向。

English review note: This item remains a pending text candidate; this round only judges wording, category, and tone direction.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-PRE-002` |
| category / 类别 | `presence / 在场确认` |
| candidate_text / 候选文本 | `在呢` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `micro` |
| cooldown_family / 冷却族 | `presence_core` |
| similarity_family / 相似族 | `presence_soft_here` |
| suggested_use_context / 建议场景 | 轻微停顿后的低打扰确认 |
| avoid_when / 避免场景 | 正式、严肃或高压语境 |
| owner_review_state / 当前审阅状态 | `pending` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 更口语，但需确认是否过亲近 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.3 MRX-PRE-003 - `嗯，我在`

中文审阅提示：此项仍为 pending 文本候选；本轮只判断文字、类别与语气方向。

English review note: This item remains a pending text candidate; this round only judges wording, category, and tone direction.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-PRE-003` |
| category / 类别 | `presence / 在场确认` |
| candidate_text / 候选文本 | `嗯，我在` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `short` |
| cooldown_family / 冷却族 | `presence_core` |
| similarity_family / 相似族 | `presence_i_am_here` |
| suggested_use_context / 建议场景 | 用户需要确认有人接住时 |
| avoid_when / 避免场景 | 用户语速很快或正在爆发式表达 |
| owner_review_state / 当前审阅状态 | `pending` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 可替代单句我在，降低话没说完感 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.4 MRX-CON-001 - `慢慢说`

中文审阅提示：此项是已听 reference anchor；本轮只能做 text/tone 审阅，不升级为 product acceptance。

English review note: This item is a heard reference anchor; this round can only review text and tone, not promote it to product acceptance.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-CON-001` |
| category / 类别 | `continue / 继续倾听` |
| candidate_text / 候选文本 | `慢慢说` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `micro` |
| cooldown_family / 冷却族 | `continue_core` |
| similarity_family / 相似族 | `continue_slow` |
| suggested_use_context / 建议场景 | 用户停顿但可能还想继续 |
| avoid_when / 避免场景 | 用户明确要求结论或操作 |
| owner_review_state / 当前审阅状态 | `partial_heard_reference` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 10N 已听参考项；不等于完整产品接受 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.5 MRX-CON-002 - `我听着`

中文审阅提示：此项是已听 reference anchor；本轮只能做 text/tone 审阅，不升级为 product acceptance。

English review note: This item is a heard reference anchor; this round can only review text and tone, not promote it to product acceptance.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-CON-002` |
| category / 类别 | `continue / 继续倾听` |
| candidate_text / 候选文本 | `我听着` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `micro` |
| cooldown_family / 冷却族 | `continue_core` |
| similarity_family / 相似族 | `continue_listening` |
| suggested_use_context / 建议场景 | 用户需要继续叙述而非建议 |
| avoid_when / 避免场景 | 用户正在等待系统回答 |
| owner_review_state / 当前审阅状态 | `partial_heard_reference` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 10N 已听参考项；不等于完整产品接受 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.6 MRX-CON-003 - `你说`

中文审阅提示：此项仍为 pending 文本候选；本轮只判断文字、类别与语气方向。

English review note: This item remains a pending text candidate; this round only judges wording, category, and tone direction.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-CON-003` |
| category / 类别 | `continue / 继续倾听` |
| candidate_text / 候选文本 | `你说` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `micro` |
| cooldown_family / 冷却族 | `continue_prompt` |
| similarity_family / 相似族 | `continue_you_say` |
| suggested_use_context / 建议场景 | 用户短暂停住、需要一点空间继续 |
| avoid_when / 避免场景 | 用户处于压力中且不想被催促 |
| owner_review_state / 当前审阅状态 | `pending` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 略有指令感，需听感验证 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.7 MRX-REA-001 - `没关系`

中文审阅提示：此项是已听 reference anchor；本轮只能做 text/tone 审阅，不升级为 product acceptance。

English review note: This item is a heard reference anchor; this round can only review text and tone, not promote it to product acceptance.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-REA-001` |
| category / 类别 | `reassurance / 安抚陪伴` |
| candidate_text / 候选文本 | `没关系` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `micro` |
| cooldown_family / 冷却族 | `reassure_core` |
| similarity_family / 相似族 | `reassure_okay` |
| suggested_use_context / 建议场景 | 用户表达失误、暂停或轻微自责 |
| avoid_when / 避免场景 | 涉及真实风险或需要明确边界时 |
| owner_review_state / 当前审阅状态 | `partial_heard_reference` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 10N 已听参考项；不等于完整产品接受 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.8 MRX-REA-002 - `不用急`

中文审阅提示：此项是已听 reference anchor；本轮只能做 text/tone 审阅，不升级为 product acceptance。

English review note: This item is a heard reference anchor; this round can only review text and tone, not promote it to product acceptance.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-REA-002` |
| category / 类别 | `reassurance / 安抚陪伴` |
| candidate_text / 候选文本 | `不用急` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `micro` |
| cooldown_family / 冷却族 | `reassure_core` |
| similarity_family / 相似族 | `reassure_no_rush` |
| suggested_use_context / 建议场景 | 用户说不清或需要整理 |
| avoid_when / 避免场景 | 用户需要紧急处理安全问题 |
| owner_review_state / 当前审阅状态 | `partial_heard_reference` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 10N 已听参考项；不等于完整产品接受 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.9 MRX-REA-003 - `不急`

中文审阅提示：此项仍为 pending 文本候选；本轮只判断文字、类别与语气方向。

English review note: This item remains a pending text candidate; this round only judges wording, category, and tone direction.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-REA-003` |
| category / 类别 | `reassurance / 安抚陪伴` |
| candidate_text / 候选文本 | `不急` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `micro` |
| cooldown_family / 冷却族 | `reassure_core` |
| similarity_family / 相似族 | `reassure_no_rush` |
| suggested_use_context / 建议场景 | 短停顿、轻压力场景 |
| avoid_when / 避免场景 | 用户已要求快速回复 |
| owner_review_state / 当前审阅状态 | `pending` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 可作为不用急的短变体 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.10 MRX-ACK-001 - `嗯`

中文审阅提示：此项仍为 pending 文本候选；本轮只判断文字、类别与语气方向。

English review note: This item remains a pending text candidate; this round only judges wording, category, and tone direction.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-ACK-001` |
| category / 类别 | `low-interruption acknowledgement / 低打扰回应` |
| candidate_text / 候选文本 | `嗯` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `micro` |
| cooldown_family / 冷却族 | `ack_core` |
| similarity_family / 相似族 | `ack_hmm` |
| suggested_use_context / 建议场景 | 用户正在说，系统只需轻接一下 |
| avoid_when / 避免场景 | ASR 容易误触发或重复嗯过多时 |
| owner_review_state / 当前审阅状态 | `pending` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 文本项；实际音频需避免 generation failed |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.11 MRX-ACK-002 - `嗯嗯`

中文审阅提示：此项仍为 pending 文本候选；本轮只判断文字、类别与语气方向。

English review note: This item remains a pending text candidate; this round only judges wording, category, and tone direction.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-ACK-002` |
| category / 类别 | `low-interruption acknowledgement / 低打扰回应` |
| candidate_text / 候选文本 | `嗯嗯` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `micro` |
| cooldown_family / 冷却族 | `ack_core` |
| similarity_family / 相似族 | `ack_hmm` |
| suggested_use_context / 建议场景 | 用户需要一点被听见的反馈 |
| avoid_when / 避免场景 | 过度频繁会显得敷衍时 |
| owner_review_state / 当前审阅状态 | `pending` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 需避免 08C/R2 中已指出的问题版本 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.12 MRX-ACK-003 - `好`

中文审阅提示：此项仍为 pending 文本候选；本轮只判断文字、类别与语气方向。

English review note: This item remains a pending text candidate; this round only judges wording, category, and tone direction.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-ACK-003` |
| category / 类别 | `low-interruption acknowledgement / 低打扰回应` |
| candidate_text / 候选文本 | `好` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `micro` |
| cooldown_family / 冷却族 | `ack_neutral` |
| similarity_family / 相似族 | `ack_ok` |
| suggested_use_context / 建议场景 | 低风险流程确认或轻承接 |
| avoid_when / 避免场景 | 情绪脆弱时可能太硬 |
| owner_review_state / 当前审阅状态 | `pending` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 需按 category 与 neutral 好区分 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.13 MRX-EMO-001 - `听起来有点难受`

中文审阅提示：此项仍为 pending 文本候选；本轮只判断文字、类别与语气方向。

English review note: This item remains a pending text candidate; this round only judges wording, category, and tone direction.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-EMO-001` |
| category / 类别 | `emotional holding / 情绪接住` |
| candidate_text / 候选文本 | `听起来有点难受` |
| intensity / 强度 | `medium` |
| length_tier / 长度层级 | `medium` |
| cooldown_family / 冷却族 | `emotion_soft` |
| similarity_family / 相似族 | `emotion_difficult` |
| suggested_use_context / 建议场景 | 用户描述挫败、难过或压力 |
| avoid_when / 避免场景 | 用户只想快速完成任务 |
| owner_review_state / 当前审阅状态 | `pending` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 避免诊断，只做轻观察 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.14 MRX-EMO-002 - `这不容易`

中文审阅提示：此项仍为 pending 文本候选；本轮只判断文字、类别与语气方向。

English review note: This item remains a pending text candidate; this round only judges wording, category, and tone direction.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-EMO-002` |
| category / 类别 | `emotional holding / 情绪接住` |
| candidate_text / 候选文本 | `这不容易` |
| intensity / 强度 | `medium` |
| length_tier / 长度层级 | `short` |
| cooldown_family / 冷却族 | `emotion_soft` |
| similarity_family / 相似族 | `emotion_difficult` |
| suggested_use_context / 建议场景 | 用户表达负担或努力 |
| avoid_when / 避免场景 | 普通事实讨论 |
| owner_review_state / 当前审阅状态 | `pending` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 短而克制 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.15 MRX-EMO-003 - `辛苦了`

中文审阅提示：此项仍为 pending 文本候选；本轮只判断文字、类别与语气方向。

English review note: This item remains a pending text candidate; this round only judges wording, category, and tone direction.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-EMO-003` |
| category / 类别 | `emotional holding / 情绪接住` |
| candidate_text / 候选文本 | `辛苦了` |
| intensity / 强度 | `medium` |
| length_tier / 长度层级 | `micro` |
| cooldown_family / 冷却族 | `emotion_warm` |
| similarity_family / 相似族 | `emotion_tired` |
| suggested_use_context / 建议场景 | 用户描述消耗或持续努力 |
| avoid_when / 避免场景 | 用户不喜欢被安慰或是轻松话题 |
| owner_review_state / 当前审阅状态 | `pending` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 暖度较高，需冷却 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.16 MRX-THK-001 - `我想想`

中文审阅提示：此项仍为 pending 文本候选；本轮只判断文字、类别与语气方向。

English review note: This item remains a pending text candidate; this round only judges wording, category, and tone direction.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-THK-001` |
| category / 类别 | `thinking / 理解与思考` |
| candidate_text / 候选文本 | `我想想` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `micro` |
| cooldown_family / 冷却族 | `thinking_core` |
| similarity_family / 相似族 | `think_wait` |
| suggested_use_context / 建议场景 | 系统需要短暂思考或转接回答 |
| avoid_when / 避免场景 | 用户正在表达且不希望被打断 |
| owner_review_state / 当前审阅状态 | `pending` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 不能当作已完成理解 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.17 MRX-THK-002 - `让我理解一下`

中文审阅提示：此项仍为 pending 文本候选；本轮只判断文字、类别与语气方向。

English review note: This item remains a pending text candidate; this round only judges wording, category, and tone direction.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-THK-002` |
| category / 类别 | `thinking / 理解与思考` |
| candidate_text / 候选文本 | `让我理解一下` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `short` |
| cooldown_family / 冷却族 | `thinking_core` |
| similarity_family / 相似族 | `think_understand` |
| suggested_use_context / 建议场景 | 复杂语义需要整理时 |
| avoid_when / 避免场景 | 用户需要即时安全响应 |
| owner_review_state / 当前审阅状态 | `pending` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 更清晰但稍长 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.18 MRX-TRN-001 - `我们慢慢来`

中文审阅提示：此项仍为 pending 文本候选；本轮只判断文字、类别与语气方向。

English review note: This item remains a pending text candidate; this round only judges wording, category, and tone direction.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-TRN-001` |
| category / 类别 | `soft transition / 温柔转场` |
| candidate_text / 候选文本 | `我们慢慢来` |
| intensity / 强度 | `medium` |
| length_tier / 长度层级 | `short` |
| cooldown_family / 冷却族 | `transition_soft` |
| similarity_family / 相似族 | `transition_slow` |
| suggested_use_context / 建议场景 | 从倾听转向整理或下一步 |
| avoid_when / 避免场景 | 用户只是轻量问题 |
| owner_review_state / 当前审阅状态 | `pending` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 带我们感，需避免过度亲密 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.19 MRX-TRN-002 - `先这样也可以`

中文审阅提示：此项仍为 pending 文本候选；本轮只判断文字、类别与语气方向。

English review note: This item remains a pending text candidate; this round only judges wording, category, and tone direction.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-TRN-002` |
| category / 类别 | `soft transition / 温柔转场` |
| candidate_text / 候选文本 | `先这样也可以` |
| intensity / 强度 | `medium` |
| length_tier / 长度层级 | `short` |
| cooldown_family / 冷却族 | `transition_soft` |
| similarity_family / 相似族 | `transition_pause` |
| suggested_use_context / 建议场景 | 用户不知道是否继续时 |
| avoid_when / 避免场景 | 需要明确任务闭环时 |
| owner_review_state / 当前审阅状态 | `pending` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 适合自然收束 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.20 MRX-BND-001 - `我们先停一下`

中文审阅提示：此项仍为 pending 文本候选；本轮只判断文字、类别与语气方向。

English review note: This item remains a pending text candidate; this round only judges wording, category, and tone direction.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-BND-001` |
| category / 类别 | `gentle boundary / 温柔边界` |
| candidate_text / 候选文本 | `我们先停一下` |
| intensity / 强度 | `medium` |
| length_tier / 长度层级 | `short` |
| cooldown_family / 冷却族 | `boundary_pause` |
| similarity_family / 相似族 | `boundary_stop` |
| suggested_use_context / 建议场景 | 用户过载、循环或需要安全停顿 |
| avoid_when / 避免场景 | 用户还在表达未完成的关键事实 |
| owner_review_state / 当前审阅状态 | `pending` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 必须上下文触发，不随机 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.21 MRX-BND-002 - `先缓一缓`

中文审阅提示：此项仍为 pending 文本候选；本轮只判断文字、类别与语气方向。

English review note: This item remains a pending text candidate; this round only judges wording, category, and tone direction.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-BND-002` |
| category / 类别 | `gentle boundary / 温柔边界` |
| candidate_text / 候选文本 | `先缓一缓` |
| intensity / 强度 | `medium` |
| length_tier / 长度层级 | `short` |
| cooldown_family / 冷却族 | `boundary_slow` |
| similarity_family / 相似族 | `boundary_slow` |
| suggested_use_context / 建议场景 | 情绪或语速上升时 |
| avoid_when / 避免场景 | 安全紧急事项 |
| owner_review_state / 当前审阅状态 | `pending` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 与安抚类共享 similarity，需冷却 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.22 MRX-RPR-001 - `刚刚我可能没接住`

中文审阅提示：此项仍为 pending 文本候选；本轮只判断文字、类别与语气方向。

English review note: This item remains a pending text candidate; this round only judges wording, category, and tone direction.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-RPR-001` |
| category / 类别 | `repair / 关系修复` |
| candidate_text / 候选文本 | `刚刚我可能没接住` |
| intensity / 强度 | `medium` |
| length_tier / 长度层级 | `medium` |
| cooldown_family / 冷却族 | `repair_core` |
| similarity_family / 相似族 | `repair_missed` |
| suggested_use_context / 建议场景 | 系统上一轮回应偏离或没接住时 |
| avoid_when / 避免场景 | 没有实际失配时 |
| owner_review_state / 当前审阅状态 | `pending` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 只能用于真实修复上下文 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.23 MRX-RPR-002 - `我再听你说一遍`

中文审阅提示：此项仍为 pending 文本候选；本轮只判断文字、类别与语气方向。

English review note: This item remains a pending text candidate; this round only judges wording, category, and tone direction.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-RPR-002` |
| category / 类别 | `repair / 关系修复` |
| candidate_text / 候选文本 | `我再听你说一遍` |
| intensity / 强度 | `medium` |
| length_tier / 长度层级 | `short` |
| cooldown_family / 冷却族 | `repair_core` |
| similarity_family / 相似族 | `repair_repeat` |
| suggested_use_context / 建议场景 | 需要用户重新表达且关系仍温和 |
| avoid_when / 避免场景 | 用户已经很累或不想重复时 |
| owner_review_state / 当前审阅状态 | `pending` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | 可能增加负担，谨慎 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.24 MRX-SIL-001 - `[轻轻应一声]`

中文审阅提示：此项是 silence / near-verbal placeholder；只能审文本意图与治理边界，不代表可播放音频。

English review note: This item is a silence / near-verbal placeholder; review only its text intent and governance boundary, not playable audio.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-SIL-001` |
| category / 类别 | `silence / 沉默陪伴` |
| candidate_text / 候选文本 | `[轻轻应一声]` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `micro` |
| cooldown_family / 冷却族 | `silence_nonverbal` |
| similarity_family / 相似族 | `silence_soft_ack` |
| suggested_use_context / 建议场景 | 用户连续表达中需要几乎不可见的陪伴感 |
| avoid_when / 避免场景 | 当前没有非语言音频设计授权 |
| owner_review_state / 当前审阅状态 | `pending` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | requires_audio_design=yes；文本占位，不可播放 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```

### 9.25 MRX-SIL-002 - `[很轻的嗯]`

中文审阅提示：此项是 silence / near-verbal placeholder；只能审文本意图与治理边界，不代表可播放音频。

English review note: This item is a silence / near-verbal placeholder; review only its text intent and governance boundary, not playable audio.

| 字段 / Field | 值 / Value |
| --- | --- |
| matrix_id | `MRX-SIL-002` |
| category / 类别 | `silence / 沉默陪伴` |
| candidate_text / 候选文本 | `[很轻的嗯]` |
| intensity / 强度 | `low` |
| length_tier / 长度层级 | `micro` |
| cooldown_family / 冷却族 | `silence_nonverbal` |
| similarity_family / 相似族 | `silence_hmm` |
| suggested_use_context / 建议场景 | 轻度倾听反馈的未来音频设计 |
| avoid_when / 避免场景 | 当前没有音频生成或播放授权 |
| owner_review_state / 当前审阅状态 | `pending` |
| runtime_ready / 运行时就绪 | `no` |
| notes / 备注 | requires_audio_design=yes；文本占位，不可播放 |

建议 Owner 填写如下三行。

Suggested Owner fill-in uses the three lines below.

```text
- state:
- reason:
- suggested rewrite:
```


## 10. 审阅量表 / Review Rubric

Owner 可从五个维度判断：JOI persona fit、category fit、softness / distance、interruptiveness、repetition / uncanny risk。

The Owner can judge each item across five dimensions: Joi persona fit, category fit, softness / distance, interruptiveness, and repetition / uncanny risk.

好的候选应当像 JOI 在轻轻陪伴，而不是像客服确认、心理治疗话术、指令、系统保活提示或随机插话。

A good candidate should feel like Joi is gently present, not like customer-service confirmation, therapy-script wording, an instruction, a system keepalive prompt, or a random interruption.

## 11. 状态定义 / State Definitions

- `accepted_text`：文本和语气方向可以保留，后续仍需音频生成、听感、asset identity 与 registry governance。 / Text and tone direction may be retained, but later audio generation, listening review, asset identity, and registry governance are still required.
- `reroll_text`：方向可用但文字需要改写或压缩。 / The direction is usable, but the wording needs rewriting or shortening.
- `rejected_text`：文本不适合 JOI，不建议进入后续生成。 / The text does not fit Joi and should not enter later generation.
- `category_mismatch`：文本本身也许可用，但不适合当前 category。 / The wording may be usable, but it does not fit the current category.
- `tone_mismatch`：类别可能对，但语气不对。 / The category may be right, but the tone is wrong.
- `too_customer_service`：听起来像客服或流程确认。 / It sounds like customer service or process confirmation.
- `too_therapeutic`：听起来像治疗话术或诊断式回应。 / It sounds like therapy-script wording or diagnostic response.
- `too_intimate`：距离过近、承诺感过强或关系压力过高。 / It feels too close, too committal, or too relationally pressuring.
- `too_robotic`：过机械、像系统提示或模板。 / It feels too mechanical, like a system prompt or template.
- `too_repetitive`：与已有候选太近，容易造成重复。 / It is too close to existing candidates and may cause repetition.
- `needs_shorter`：含义可用，但需要更短。 / The meaning is usable, but it should be shorter.
- `needs_warmer`：含义可用，但需要更温柔。 / The meaning is usable, but it should be warmer.
- `needs_lower_interruptiveness`：含义可用，但插入感过强。 / The meaning is usable, but the interruption level is too high.

## 12. 建议审阅输出格式 / Suggested Review Output Format

建议 Owner 按每个 `matrix_id` 填写三行，便于后续 10R 直接归档。

The Owner is encouraged to fill three lines per `matrix_id` so that the next 10R record can archive the result directly.

```text
MRX-XXX-000
- state:
- reason:
- suggested rewrite:
```

如无改写建议，`suggested rewrite` 可以留空或写 `none`。

If there is no rewrite suggestion, `suggested rewrite` may be left blank or set to `none`.

## 13. 可以接受什么 / What Can Be Accepted

本轮只能接受 text-level direction，也就是文本是否值得进入未来 generation / reroll / listening batch。

This round can only accept text-level direction, meaning whether the text is worth entering a future generation, reroll, or listening batch.

`accepted_text` 不等于 audio accepted，不等于 registry accepted，不等于 runtime-ready，也不等于可以播放给用户。

`accepted_text` does not mean audio accepted, registry accepted, runtime-ready, or playable to users.

## 14. 应该 reroll 什么 / What Should Be Rerolled

如果候选方向对，但听起来太长、太近、太客服、太治疗、太机械或容易重复，应标为 `reroll_text` 或更具体的 `needs_*` 状态。

If the candidate direction is right but the wording is too long, too close, too customer-service-like, too therapeutic, too mechanical, or too repetitive, mark it as `reroll_text` or a more specific `needs_*` state.

presence 类尤其要避免“话没说完”的尾感；acknowledgement 类尤其要避免机械重复和敷衍感；repair / boundary 类必须避免无上下文自责或过强指令感。

Presence items especially need to avoid an unfinished-ending feeling; acknowledgement items especially need to avoid mechanical repetition and perfunctory tone; repair and boundary items must avoid contextless self-blame or overly strong instruction.

## 15. 应该 reject 什么 / What Should Be Rejected

如果文本让 JOI 显得像客服、医生、系统提示、过度亲密角色、或随机插话，应标为 `rejected_text` 或具体 mismatch state。

If the text makes Joi sound like customer service, a clinician, a system prompt, an overly intimate role, or a random interruption, mark it as `rejected_text` or a specific mismatch state.

如果文本无法通过改写变成低打扰、温柔、克制的 JOI micro-response，也应 reject，而不是勉强进入后续生成。

If the text cannot be rewritten into a low-interruption, soft, restrained Joi micro-response, it should be rejected instead of forced into later generation.

## 16. 仍然禁止什么 / What Remains Forbidden

本 WP 禁止 OPC、CosyVoice、TTS、inference、audio generation、audio read/copy/staging、model download、voice clone、adaptation、fine-tune、real speech、reference audio 或 prompt audio。

This WP forbids OPC, CosyVoice, TTS, inference, audio generation, audio read/copy/staging, model download, voice cloning, adaptation, fine-tuning, real speech, reference audio, or prompt audio.

本 WP 禁止新增 endpoint、修改 route、WebSocket schema/message、`ClientMessage`、`ServerMessage`、`SessionRecord`、provider interface、runtime contract、Unity、mixer、AEC、barge-in 或 playback behavior。

This WP forbids adding endpoints or changing routes, WebSocket schema/messages, `ClientMessage`, `ServerMessage`, `SessionRecord`, provider interface, runtime contract, Unity, mixer, AEC, barge-in, or playback behavior.

## 17. Runtime 就绪规则 / Runtime Readiness Rule

本文件中的所有项都保持 `runtime_ready=no`，即使 Owner 在文本层面标为 `accepted_text`。

Every item in this file remains `runtime_ready=no`, even if the Owner marks it `accepted_text` at the text level.

runtime readiness 至少需要后续独立 WP 完成 asset identity、音频生成或 retained asset evidence、Owner listening result、blocked asset policy、cooldown policy、registry governance、client contract 与 playback safety gate。

Runtime readiness requires later independent WPs covering asset identity, audio generation or retained asset evidence, Owner listening result, blocked asset policy, cooldown policy, registry governance, client contract, and playback safety gates.

## 18. 推荐下一 WP / Next Recommended WP

推荐下一 WP：`WP-VOICE-DUPLEX-10R-MICRO-RESPONSE-BATCH-01-OWNER-TEXT-REVIEW-RECORD`。

Recommended next WP: `WP-VOICE-DUPLEX-10R-MICRO-RESPONSE-BATCH-01-OWNER-TEXT-REVIEW-RECORD`.

10R 应只记录 Owner 对 Batch 01 的 text/tone decisions，默认 docs-only；除非 Owner 另行授权，否则仍不得生成音频、触 OPC、改 runtime 或创建 registry JSON。

10R should only record the Owner text/tone decisions for Batch 01 and should default to docs-only; unless separately authorized by the Owner, it must still not generate audio, touch OPC, change runtime, or create registry JSON.

## 19. 红线 / Redlines

本 WP 不改 `src/**`、`tests/**`、`public/**`、endpoint、route、WebSocket schema/message、`ClientMessage`、`ServerMessage`、`SessionRecord`、`session.payload`、`DuplexOrchestrator`、provider interface、`CosyVoiceTtsProvider`、artifact/audio route、Unity、playback、mixer、AEC 或 barge-in path。

This WP changes no `src/**`, `tests/**`, `public/**`, endpoint, route, WebSocket schema/message, `ClientMessage`, `ServerMessage`, `SessionRecord`, `session.payload`, `DuplexOrchestrator`, provider interface, `CosyVoiceTtsProvider`, artifact/audio route, Unity, playback, mixer, AEC, or barge-in path.

本 WP 不触 OPC、TTS、inference、audio generation、audio playback、audio read/copy/staging、model download、`/data/joi-voice-lab/**`、roadshow signal、HIMO 8891 restart、Google Drive mirror 或 Walla WEM untracked report。

This WP does not touch OPC, TTS, inference, audio generation, audio playback, audio read/copy/staging, model download, `/data/joi-voice-lab/**`, roadshow signal, HIMO 8891 restart, Google Drive mirror, or the Walla WEM untracked report.

## 20. 参考 / References

- `Docs/128_JOI_Voice_Micro_Response_Owner_Actual_Listening_Result_Record_zh.md`
- `Docs/129_JOI_Voice_Micro_Response_Asset_Coverage_Expansion_DEC_And_Plan_zh.md`
- `Docs/130_JOI_Voice_Micro_Response_Asset_Coverage_Matrix_zh.md`
- `Docs/86_JOI_Voice_Micro_Response_Asset_Registry_DEC_zh.md`
- `Docs/118_JOI_Voice_Micro_Response_Playback_Client_Visible_Audio_DEC_zh.md`
- `Docs/122_JOI_Voice_Micro_Response_Dev_Manual_Review_UI_DEC_zh.md`
- `DECISION_LOG.md` DEC-111
- `WORKING_ON.md`
- `CHANGELOG.md`
