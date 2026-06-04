# Manual Test Record — WP-VOICE-IDENTITY-GOVERNANCE-CANONICAL-01 Route B Canonical Voice v1 Locked

> 本文件遵循 [`Docs/51_Manual_Test_Record_System_zh.md`](../51_Manual_Test_Record_System_zh.md) §7 record schema。Evidence-only；不入 `DOC_MANIFEST`；导航见 [`README.md`](./README.md) §3 Index。

> Follows Doc 51 MTRS schema. Evidence-only; not in `DOC_MANIFEST`; navigation via README §3 Index.

---

## MTR 主阅读路径 / MTR Main Reading Path

### 摘要 / Summary

本 MTR 归档 Route B designed-synthetic canonical JOI Mandarin female voice v1 的锁定结论。原始记录保留配方、seed provenance、Owner listening conclusion、artifact locations 与 future-adjustable boundary；它不是 DEC，也不是 runtime integration authorization。

This MTR archives the locked conclusion for the Route B designed-synthetic canonical JOI Mandarin female voice v1. The original record preserves the recipe, seed provenance, Owner listening conclusion, artifact locations, and future-adjustable boundary; it is not a DEC and not runtime integration authorization.

### 验证 / Validation

原记录中的 locked recipe、iteration path、artifacts 与 cross-references 仍是权威证据。本次格式修复不改变 canonical seed sha256、final set path、Owner selection、baseline、route classification 或 future-adjustability statement。

The locked-recipe, iteration-path, artifact, and cross-reference sections in the original record remain the authoritative evidence. This format repair changes no canonical seed sha256, final set path, Owner selection, baseline, route classification, or future-adjustability statement.

### 红线 / Redlines

本次修复不授权真人录音、real user voice、clone、adaptation、fine-tune、training、runtime integration、Git audio binary、OPC production config change、container、8891 restart、roadshow signal、Walla WEM 或 Google Drive mirror edit。

This repair authorizes no real recording, real user voice, clone, adaptation, fine-tune, training, runtime integration, Git audio binary, OPC production config change, container, 8891 restart, roadshow signal, Walla WEM touch, or Google Drive mirror edit.

### 下一步 / Next

后续 runtime integration 仍受 DEC-079 分阶段治理；若未来更换 seed、Route A 真人授权或微调路线，必须由独立 Owner kickoff 与对应治理文件处理。

Later runtime integration remains governed by DEC-079 phases; any future seed replacement, Route A licensed voice route, or fine-tune route must be handled through an independent Owner kickoff and the corresponding governance artifact.

## 历史正文保留 / Historical Body Preserved

以下为原始 MTR 正文与此前双语附录，作为历史证据完整保留。本次修复只新增上方当前主阅读路径。

The following original MTR body and prior bilingual addendum are preserved intact as historical evidence. This repair only adds the current main reading path above.

## §0. Front-matter

| 字段 / Field | 值 / Value |
| --- | --- |
| `record_id` | `2026-06-02_wp-voice-identity-canonical-01_routeb-canonical-locked` |
| `work_package` | `WP-VOICE-IDENTITY-GOVERNANCE-CANONICAL-01`（Route B canonical lock） |
| `executed_at` | 2026-06-02（UTC+8） |
| `archived_at` | 2026-06-02（UTC+8） |
| `canonical_baseline` | `7a61103` (`docs(voice): diagnose CosyVoice3 instruct leakage and fix via zero-shot-from-seed`) |
| `executing_worker` | Win11 · Cursor · Opus + Owner listening → HIMO-KL-JOI → OPC 4×4090 |
| `canonical_source` | HIMO-KL-JOI VPS（per DEC-076） |
| `status` | `Operational · Route B Canonical Voice v1 · Non-frozen · Future-adjustable` |
| `landed_via` | `WP-VOICE-IDENTITY-GOVERNANCE-CANONICAL-01` |

---

## §1. Summary / 概要

经过 smoke → 主观评测 → Route B 设计合成 → instruct/引擎/短句多轮迭代与 Owner 听感确认，**JOI canonical 中文女声 v1（Route B，设计合成，零成本零授权）已锁定**。Owner 确认 18 句直接可用，2 条短语按选定变体替换；音色**将来可调整**（换种子 / 上 Route A 真人 / 微调），本次仅固化一个"现在可用"的 JOI 音色，非不可替换的最终身份。

After smoke → subjective evaluation → Route B designed-synthetic → multiple instruct/engine/short-phrase iterations with Owner listening, the JOI canonical Mandarin female voice v1 (Route B, designed-synthetic, zero-cost, zero authorization) is locked. The Owner confirmed 18 items directly usable, with 2 short phrases replaced by chosen variants; the voice is future-adjustable (swap seed / Route A real voice / fine-tune), and this only fixes a "usable now" JOI voice, not an irreplaceable final identity.

No WAV / weights / binary in Git. 音频与种子留 OPC + staged HIMO 非仓。

---

## §2. Locked Recipe / 锁定配方

| 字段 / Field | 值 / Value |
| --- | --- |
| Engine | CosyVoice3（`Fun-CosyVoice3-0.5B`）`inference_zero_shot` |
| Reference seed (OPC asset) | `/data/joi-voice-lab/assets/joi_canonical_ref_v1.wav`（sha256 `da8b43c2f5c94fafb9f46ab1b11adb8d9ce525b7ee1a1ac3f2fc4bca814e9dff`） |
| Seed origin | CosyVoice2 `inference_instruct2` gentle（`用非常温柔、轻柔、缓慢…轻声地说<|endofprompt|>`）over `CosyVoice/asset/zero_shot_prompt.wav` — **designed-synthetic，无真人，一次性 demo 种源** |
| prompt_text | `You are a helpful assistant.<|endofprompt|>没关系，今天可以不用那么紧绷。` |
| Per-phrase fix | `V1-001 嗯。` → reroll2（1.08s）；`V1-004 我听着。` → speed 0.9 / slow（1.82s）；其余 18 句 = CV3 zero-shot 默认 |
| Final set | Doc 72 全 20 句，`/data/joi-voice-lab/outputs/canonical-synth-b/joi-canonical-v1-final20/`（`MANIFEST.sha256` + `RECIPE.txt` 同目录） |

---

## §3. 迭代路径回顾 / Iteration Path

1. Smoke A/B/C（CV2 / CV3 / GPT-SoVITS，demo 参考）→ 三引擎自然度+一致性满分，柔和/情感低（参考音色驱动，非引擎）。
2. Route B 设计合成：CosyVoice2 `instruct2` gentle → `gentle_V1-009` 被 Owner 评"非常接近 JOI"。
3. 固化参考 retest：以 `gentle_V1-009` 为种子 zero-shot 复制到全句。
4. CV3 instruct 泄漏诊断与修法：弃 `instruct2`，改 CV3 zero-shot from seed（结构上免疫泄漏）。
5. Owner 听感：CV3 整体更好 → 选 CV3 引擎。
6. 短语修复：`V1-001` / `V1-004` 多策略 → Owner 选 reroll2 / slow。
7. 本记录：锁定 Route B canonical v1。

---

## §4. Redline Confirmation

不录真人 / 不采集真实用户语音 / 不微调 / 不训练 / 不接入 runtime / 不入 Git binary（种子与音频留 OPC + HIMO 非仓）/ 不改 OPC 生产配置 / 不起容器 / 不重启 8891 / 不发 roadshow signal / 不触 camera-mic-sensor / 不触 Walla WEM / 不编辑 Google Drive mirror / 不新增 npm 依赖 / 不下载新模型。

No real recording / no real user voice / no fine-tune / no training / no runtime integration / no Git binary / no OPC production config change / no container / no 8891 restart / no roadshow signal / no camera-mic-sensor / no Walla WEM touch / no Google Drive mirror edit / no npm dependency / no new model download.

---

## §5. 非声明 + 可调整性 / Non-claims + Adjustability

本记录不是 DEC；**不接入 runtime**（runtime 接入需独立新 DEC）；这是 Route B 设计合成的"现在可用"JOI 音色 v1，**非不可替换的最终身份**。音色**将来可调整**：(a) 换更优种子重生成全部；(b) 有合适人选时上 Route A 获授权真人配音替换种子；(c) 微调 / 调参；已落地句子随时可用同配方重生成。GPT-SoVITS 若未来入选仍需先过 `WP-VOICE-LICENSE-CLEARANCE-01`。

This record is not a DEC; does not integrate into runtime (runtime integration needs a new standalone DEC); this is the Route B designed-synthetic "usable now" JOI voice v1, not an irreplaceable final identity. The voice is future-adjustable: (a) swap a better seed and regenerate all; (b) upgrade to Route A licensed voice talent when a suitable person is available; (c) fine-tune / re-parameterize; landed lines can always be regenerated with the same recipe. If GPT-SoVITS is later adopted, `WP-VOICE-LICENSE-CLEARANCE-01` must clear its pretrained licenses first.

---

## §6. Artifacts / 产物

- OPC final set: `/data/joi-voice-lab/outputs/canonical-synth-b/joi-canonical-v1-final20/`（20 WAV + `RECIPE.txt` + `MANIFEST.sha256`）。
- OPC canonical seed asset: `/data/joi-voice-lab/assets/joi_canonical_ref_v1.wav`。
- HIMO staged (非 Git): `/tmp/joi-canonical-v1-final20/`（tarball sha256 `1ad123de9138b6a5e2adaa81a13867b999167d91de4c7e93433a5f7ddc9bcbbb`）。

---

## §7. Cross-references

- [`Docs/76_JOI_Voice_Canonical_Reference_Source_Decision_Plan_zh.md`](../76_JOI_Voice_Canonical_Reference_Source_Decision_Plan_zh.md) — 来源决策（Owner 选 B）。
- [`Docs/Manual_Test_Records/2026-06-01_wp-voice-identity-canonical-01_synth-b-instruct.md`](./2026-06-01_wp-voice-identity-canonical-01_synth-b-instruct.md) — Route B attempt 1 + CV3 instruct-leak fix + retest（前序证据）。
- [`Docs/Manual_Test_Records/2026-06-01_wp-voice-opc-clone-smoke-01_subjective-ab.md`](./2026-06-01_wp-voice-opc-clone-smoke-01_subjective-ab.md) — smoke 主观评测。
- [`Docs/70_JOI_Voice_Identity_Governance_zh.md`](../70_JOI_Voice_Identity_Governance_zh.md) — 音色身份治理。

文档结束 / End of record.

## Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本 MTRS record 的双语说明覆盖。它不改变原始执行结果、metrics、hash、artifact path、Owner feedback、validation result、baseline 或 follow-up gate。

This addendum repairs bilingual explanatory coverage for this MTRS record only. It does not change the original execution result, metrics, hashes, artifact paths, Owner feedback, validation result, baseline, or follow-up gate.

### A. Summary / 摘要

本记录归档 Route B designed-synthetic canonical JOI voice v1 的锁定结论与配方边界。

This record archives the locked conclusion and recipe boundary for the Route B designed-synthetic canonical JOI voice v1.

### B. Redlines / 红线

它不包含真人录音授权、不声明商用可用、不授权 clone/adaptation/fine-tune，也不把 audio binary 放进 Git。

It contains no real-voice recording authorization, makes no commercial-use claim, authorizes no clone/adaptation/fine-tune, and puts no audio binary into Git.

### C. Validation / 验证

原有 Validation / Evidence 表格仍为权威记录；本附录不新增或伪造任何命令输出、测试结果、音频结果或 OPC 结果。

The original Validation / Evidence tables remain authoritative. This addendum adds or fabricates no command output, test result, audio result, or OPC result.

### D. Next WP / 后续 WP

后续 runtime integration 已由 DEC-079 分阶段治理，任何变更仍需独立 kickoff。

Runtime integration is governed separately by DEC-079 phases, and any change still requires an independent kickoff.
