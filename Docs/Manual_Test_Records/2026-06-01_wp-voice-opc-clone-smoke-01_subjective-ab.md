# Manual Test Record — WP-VOICE-OPC-CLONE-SMOKE-01 Subjective A/B Listening Eval

> 本文件遵循 [`Docs/51_Manual_Test_Record_System_zh.md`](../51_Manual_Test_Record_System_zh.md) §7 record schema，并沿用 Doc 60 (05E) 主观听感 rubric。
>
> This record follows the Doc 51 MTRS schema and reuses the Doc 60 (05E) subjective listening rubric. It is evidence-only and does not enter `Docs/DOC_MANIFEST.json`; navigation via [`README.md`](./README.md) §3 Index.

---

## §0. Front-matter

| 字段 / Field | 值 / Value |
| --- | --- |
| `record_id` | `2026-06-01_wp-voice-opc-clone-smoke-01_subjective-ab` |
| `work_package` | `WP-VOICE-OPC-CLONE-SMOKE-01`（subjective A/B follow-up） |
| `executed_at` | 2026-06-01（UTC+8） |
| `archived_at` | 2026-06-01（UTC+8） |
| `canonical_baseline` | `3615a3f` (`docs(voice): archive OPC dual-route local clone smoke`) |
| `executing_worker` | Win11 · Owner local listening → HIMO-KL-JOI · Opus |
| `canonical_source` | HIMO-KL-JOI VPS（per DEC-076） |
| `status` | `Historical · Subjective Eval · Non-frozen` |
| `supersedes` | （无 / none） |
| `superseded_by` | （无 / none） |
| `landed_via` | `WP-VOICE-OPC-CLONE-SMOKE-01` |

---

## §1. Summary

本记录是 OPC 本地双路 zero-shot clone smoke 的 Owner 主观听感评测。被评音频用同一段 demo 中文女声参考（`CosyVoice/asset/zero_shot_prompt.wav`，一次性 / **非 JOI canonical 音色**）+ Doc 72 安全文本 8 条生成；Route A = CosyVoice2-0.5B（24kHz），Route B = GPT-SoVITS v2（32kHz）；Fun-CosyVoice3-0.5B 本轮 BLOCKED 无音频不评。

This record is the Owner subjective listening evaluation of the OPC-local dual-route zero-shot clone smoke. The evaluated audio used one throwaway demo Mandarin female reference (not the JOI canonical voice) plus the Doc 72 safe text set (8 items); Route A = CosyVoice2-0.5B (24kHz), Route B = GPT-SoVITS v2 (32kHz); Fun-CosyVoice3-0.5B was BLOCKED this round and is not scored.

No WAV / weights / binary added to Git by this record. 音频留 OPC + HIMO 非仓 `/tmp/joi-voice-smoke-01/`。

---

## §2. Governance Boundary

- demo 参考音色 = 一次性技术验证，**非 JOI canonical 音色**。/ Demo reference is throwaway technical validation, not the JOI canonical voice.
- GPT-SoVITS pretrained 含 `LICENSE_UNVERIFIED` 项（hubert + v2 训练数据），仅评测用；产品/runtime 采用前须 license-clearance。/ GPT-SoVITS pretrained has `LICENSE_UNVERIFIED` items, eval-only; license-clearance required before product/runtime adoption.
- 本记录不批准 commercial use / runtime integration / roadshow / final JOI voice identity。/ This record does not approve commercial use, runtime integration, roadshow, or final JOI voice identity.

---

## §3. Owner Scores（1-5）

### Route A — CosyVoice2-0.5B

| Metric | Score |
| --- | ---: |
| Chinese naturalness / 中文自然度 | 5 / 5 |
| Softness / 柔和感 | 1 / 5 |
| JOI presence / JOI 在场感 | 3 / 5 |
| Emotional fit / 情绪贴合 | 2 / 5 |
| Consistency / 一致性 | 5 / 5 |
| **Average** | **3.2 / 5** |

### Route B — GPT-SoVITS v2

| Metric | Score |
| --- | ---: |
| Chinese naturalness / 中文自然度 | 5 / 5 |
| Softness / 柔和感 | 1 / 5 |
| JOI presence / JOI 在场感 | 2 / 5 |
| Emotional fit / 情绪贴合 | 2 / 5 |
| Consistency / 一致性 | 5 / 5 |
| **Average** | **3.0 / 5** |

---

## §4. Engineering Interpretation / 工程解读

两路打分高度一致：自然度与一致性均满分（5/5），但柔和感均为 1/5、情绪贴合均为 2/5。CosyVoice2 在场感（3）略高于 GPT-SoVITS（2）。

Both routes scored almost identically: full marks on naturalness and consistency (5/5), but softness 1/5 and emotional fit 2/5 for both. CosyVoice2 presence (3) was slightly higher than GPT-SoVITS (2).

关键解读：zero-shot 会忠实复刻参考音色，两路使用同一段中性 demo 参考，因此"不柔、缺情感"是**参考音色驱动的**，而非模型能力差异。两个模型在技术维度（自然度、清晰度、一致性、实时性 RTF < 1）都达标。这与 Doc 60（05E）`中文女` 的失败模式一致——根因是音色来源不柔不暖，不是合成引擎。

Key interpretation: zero-shot faithfully clones the reference timbre, and both routes used the same neutral demo reference, so the "not soft, lacking emotion" result is reference-driven, not a model-capability gap. Both models meet the technical dimensions (naturalness, intelligibility, consistency, real-time RTF < 1). This matches the Doc 60 (05E) `中文女` failure mode — the root cause is a non-soft, non-warm voice source, not the synthesis engine.

因此下一步的杠杆是**获取一段柔暖的 canonical 参考音色**，而非继续比较模型。在两条引擎中，CosyVoice2 因（在场感略优 + Apache-2.0 干净许可证 + 原生流式 + 与现有 env 最低摩擦）被推荐为主引擎。

Therefore the next lever is obtaining a soft, warm canonical reference voice, not further model comparison. Between the two engines, CosyVoice2 is recommended as the primary engine (slightly better presence + clean Apache-2.0 license + native streaming + lowest friction with the existing env).

---

## §5. Decision

- demo 参考下两路输出**均未达 JOI 可接受标准**（柔和感/情绪贴合过低），但这是 demo 参考的预期局限，**非模型否决**。/ Under the demo reference, neither route's output meets JOI acceptability (softness/emotional fit too low), but this is the expected limitation of the demo reference, not a model rejection.
- 推荐主引擎 / Recommended primary engine: **CosyVoice2-0.5B**（pending Owner 确认 / pending Owner confirmation）。
- gating 下一步 / Gating next step: **canonical 柔暖参考音色**（独立治理 WP，配合 Doc 70）。

---

## §6. Redline Confirmation

不接入 runtime / 不微调 / 不训练 / 不定 canonical 音色 / 不采集真实用户语音 / 不入 Git binary / 不改 OPC 生产配置 / 不起容器 / 不重启 8891 / 不发 roadshow signal / 不触 camera-mic-sensor / 不触 Walla WEM / 不编辑 Google Drive mirror / 不新增 npm 依赖。

No runtime integration / no fine-tune / no training / no canonical-voice decision / no real user voice / no Git binary / no OPC production config change / no container / no 8891 restart / no roadshow signal / no camera-mic-sensor / no Walla WEM touch / no Google Drive mirror edit / no npm dependency.

---

## §7. Follow-up Requirements

1. `WP-VOICE-IDENTITY-GOVERNANCE-CANONICAL-01`（最高优先 / highest priority）：定 JOI canonical 柔暖中文女声来源（首选 A 获授权真人配音 / 兜底 B 设计合成 / 不用 C 开放数据集克隆），再用选定的 CosyVoice2 主引擎以**柔暖参考**重测。
2. 若后续改用 GPT-SoVITS → `WP-VOICE-LICENSE-CLEARANCE-01`（清 hubert + v2 训练数据条款）。
3. 可选 CosyVoice3 repo 更新后重跑对照。
4. 选定后 → CosyVoice2 zero-shot 固化参考 或 GPT-SoVITS 轻量微调锁音色（`WP-VOICE-OPC-FINETUNE-LOCK-01`）。

---

## §8. Required Conclusion / 必备结论

开源本地 zero-shot 路线**技术可行且实时可用**；当前 demo 参考下的"柔和/情感不足"由参考音色而非合成引擎导致。推荐 CosyVoice2-0.5B 作为主引擎，真正的下一步是获取一段柔暖的 canonical 参考音色（独立治理 WP）。

The open-source local zero-shot route is technically viable and real-time capable; the "insufficient softness/emotion" under the current demo reference is caused by the reference voice, not the synthesis engine. CosyVoice2-0.5B is recommended as the primary engine, and the real next step is obtaining a soft, warm canonical reference voice (separate governance WP).

文档结束 / End of record.
