# Manual Test Record — WP-VOICE-IDENTITY-GOVERNANCE-CANONICAL-01 Route B (Designed-Synthetic, instruct) Attempt 1

> 本文件遵循 [`Docs/51_Manual_Test_Record_System_zh.md`](../51_Manual_Test_Record_System_zh.md) §7 record schema。Evidence-only；不入 `DOC_MANIFEST`；导航见 [`README.md`](./README.md) §3 Index。

> Follows Doc 51 MTRS schema. Evidence-only; not in `DOC_MANIFEST`; navigation via README §3 Index.

---

## §0. Front-matter

| 字段 / Field | 值 / Value |
| --- | --- |
| `record_id` | `2026-06-01_wp-voice-identity-canonical-01_synth-b-instruct` |
| `work_package` | `WP-VOICE-IDENTITY-GOVERNANCE-CANONICAL-01`（Route B execution attempt 1） |
| `executed_at` | 2026-06-01（UTC+8） |
| `archived_at` | 2026-06-01（UTC+8） |
| `canonical_baseline` | `f8b9ea7` (`docs(voice): plan canonical reference voice source decision`) |
| `executing_worker` | Win11 · Cursor · Opus → HIMO-KL-JOI → OPC 4×4090 |
| `canonical_source` | HIMO-KL-JOI VPS（per DEC-076） |
| `status` | `Historical · Smoke Evidence · Non-frozen` |
| `landed_via` | `WP-VOICE-IDENTITY-GOVERNANCE-CANONICAL-01` |

---

## §1. Summary

Owner 选定 Doc 76 的 **Route B（设计合成 / designed-synthetic，零成本、零身份风险）**。本 attempt 1 用 CosyVoice2-0.5B 的 **instruct 风格控制**注入"温柔/轻柔/缓慢/关怀"语气，测试能否在**不录真人**的前提下提升 smoke 暴露的柔和（1/5）/情感（2/5）短板。

Owner selected Doc 76 Route B (designed-synthetic, zero-cost, zero identity-risk). This attempt 1 uses CosyVoice2-0.5B instruct-style control to inject a gentle/soft/slow/caring tone, testing whether softness (1/5) and emotional fit (2/5) — the gaps exposed by the smoke — can be raised without recording a real human.

- Engine: CosyVoice2-0.5B（Doc 76 推荐主引擎 / recommended primary）
- Mode: `inference_instruct2(text, instruct, prompt_wav)`
- Instruct: `用非常温柔、轻柔、缓慢的语气，带着关怀和陪伴感，像在安慰一个需要被理解的人一样轻声地说<|endofprompt|>`
- prompt_wav: `CosyVoice/asset/zero_shot_prompt.wav`（demo seed，非 canonical）
- Text: Doc 72 8 items（V1-002/003/004/005/010/006/009/016）

No WAV / weights / binary in Git. 音频留 OPC + HIMO 非仓 `/tmp/joi-voice-canonical-b/`。

---

## §2. Result / 结果

| 维度 / Dimension | 值 / Value |
| --- | --- |
| Result | OK 8/8 |
| env | `/data/joi-voice-lab/envs/voice-cosy-sft-py310-v2` |
| sample_rate | 24000 |
| load_s | 8.18 |
| lat_avg_s | ~1.25 |
| rtf | warm ~0.46–1.17（含 1 冷启动 5.44） |
| Output (OPC) | `/data/joi-voice-lab/outputs/canonical-synth-b/cosyvoice2-instruct-gentle/` |

instruct 风格合成技术跑通，8 条全部产出；实时性预热后大致可用。柔和/情感是否实际提升，需 Owner 主观对比（见 §3）。

The instruct-style synthesis ran successfully, producing all 8 items; real-time roughly viable after warmup. Whether softness/emotion actually improved requires Owner subjective comparison (see §3).

---

## §3. Owner Subjective Comparison — PENDING

对比对象（已 staged 到 HIMO 非仓 `/tmp/joi-voice-canonical-b/`，tarball sha256 `84ac77d6…`）：
- `cosyvoice2-instruct-gentle/` = 本 attempt（temperature 风格软暖）
- `baseline-cosyvoice2-zeroshot/` = smoke plain zero-shot（Owner 评分 柔和 1 / 情感 2）

Owner 待听感判断：instruct 温柔风格相对 plain baseline，柔和感/情感贴合是否提升、音色是否可接受、是否值得固化为 B 路线 canonical 合成参考。

Owner pending judgment: relative to the plain baseline, does the gentle instruct style raise softness/emotional fit, is the timbre acceptable, and is it worth fixing as the Route B canonical synthetic reference.

---

## §4. Redline Confirmation

不录真人 / 不采集真实用户语音 / 不微调 / 不训练 / 不接入 runtime / 不定最终 canonical（attempt 1 候选）/ 不入 Git binary / 不改 OPC 生产配置 / 不起容器 / 不重启 8891 / 不发 roadshow signal / 不触 camera-mic-sensor / 不触 Walla WEM / 不编辑 Google Drive mirror / 不新增 npm 依赖 / 不下载模型（复用已在位）。

No real recording / no real user voice / no fine-tune / no training / no runtime integration / not a final canonical decision (attempt-1 candidate) / no Git binary / no OPC production config change / no container / no 8891 restart / no roadshow signal / no camera-mic-sensor / no Walla WEM touch / no Google Drive mirror edit / no npm dependency / no model download (reused in place).

---

## §5. Non-claims / 非声明

本记录不是 DEC；不接入 runtime；instruct gentle 输出是 Route B 的 attempt-1 候选，**非 JOI 最终 canonical 音色**；instruct 模式可能改变音色,最终取舍以 Owner 听感为准；不预授权商用 / 生产部署；A 路线（获授权真人配音）仍是质量上限选项,可后续并行。

This record is not a DEC; no runtime integration; the gentle instruct output is a Route B attempt-1 candidate, not the final JOI canonical voice; instruct mode may shift timbre and the final choice is the Owner's by listening; no commercial-use/production-deployment authorization; Route A (licensed voice talent) remains the quality-ceiling option and may proceed in parallel later.

---

## §6. Follow-up

- Owner 听感对比 → 若 instruct 软暖可接受：固化为 Route B canonical 合成参考 + `WP-VOICE-OPC-CANONICAL-REFERENCE-RETEST-01`（用其做 zero-shot 重测 Doc 72 + 新 05E 评分）。
- 若仍不够柔暖：调 instruct 措辞再试 / 或升级到 Route A 真人录音。
- runtime 接入 → 独立新 DEC。

---

## §7. Cross-references

- [`Docs/76_JOI_Voice_Canonical_Reference_Source_Decision_Plan_zh.md`](../76_JOI_Voice_Canonical_Reference_Source_Decision_Plan_zh.md) — 来源决策 plan（Owner 选 B）。
- [`Docs/Manual_Test_Records/2026-06-01_wp-voice-opc-clone-smoke-01_subjective-ab.md`](./2026-06-01_wp-voice-opc-clone-smoke-01_subjective-ab.md) — baseline 柔和=1 来源。
- [`Docs/70_JOI_Voice_Identity_Governance_zh.md`](../70_JOI_Voice_Identity_Governance_zh.md) — 音色身份治理。
- [`Docs/72_JOI_Voice_API_Benchmark_Safe_Text_Set_zh.md`](../72_JOI_Voice_API_Benchmark_Safe_Text_Set_zh.md) — 文本集。

文档结束 / End of record.
