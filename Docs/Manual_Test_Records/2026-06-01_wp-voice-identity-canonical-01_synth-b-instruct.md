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

### §2.1 CosyVoice3 同款 instruct（追加 / added）

同款 gentle instruct 也在 Fun-CosyVoice3-0.5B 上跑通：`OK 8/8`，24kHz，load 10.54s，warm RTF ~0.40–0.90，输出 `/data/joi-voice-lab/outputs/canonical-synth-b/cosyvoice3-instruct-gentle/`。**显著差异：CosyVoice3 的合成时长明显更长**（如 V1-016 7.92s vs CosyVoice2 3.72s；V1-010 6.40s vs 1.56s），即 CosyVoice3 把"缓慢/轻柔"指令执行得更强（更慢更舒缓）。好坏（更柔暖 vs 过慢拖沓）由 Owner 听感判定。

The same gentle instruct also ran on Fun-CosyVoice3-0.5B: `OK 8/8`, 24kHz, load 10.54s, warm RTF ~0.40–0.90, output at `.../cosyvoice3-instruct-gentle/`. Notable difference: CosyVoice3 produced markedly longer durations (e.g., V1-016 7.92s vs CosyVoice2 3.72s; V1-010 6.40s vs 1.56s), i.e., it executed the "slow/gentle" instruction more strongly (slower, more drawn-out). Whether this is better (warmer) or worse (too slow/dragging) is for the Owner to judge by listening.

### §2.2 Owner 反馈 + canonical 参考 retest（追加 / added）

Owner 听感反馈：**CosyVoice2 `gentle_V1-009.wav`（"没关系，今天可以不用那么紧绷。"）非常接近 JOI 的感觉**（B 路线突破点）；**CosyVoice3 gentle 错乱**——把情绪/语气指令词也读了出来（instruct 泄漏进发音），仅 `cv3-gentle_V1-010` 后半段稍接近，**CV3 gentle 暂判废**（instruct2 在 CV3 上格式不兼容，待单独修）。

Owner listening feedback: CosyVoice2 `gentle_V1-009.wav` is very close to the JOI feeling (the Route B breakthrough); CosyVoice3 gentle is garbled — it vocalized the emotion/instruction words (instruct leaked into speech), only `cv3-gentle_V1-010`'s latter half is somewhat close, so CV3 gentle is dropped for now (instruct2 format incompatibility on CV3, to be fixed separately).

据此做 canonical 参考 retest：把命中 JOI 的 `gentle_V1-009.wav` 作为 designed-synthetic canonical 参考种子，CosyVoice2 `inference_zero_shot`（prompt_text `没关系，今天可以不用那么紧绷。`）复制到 Doc 72 全 20 句 → `OK 20/20`，24kHz，load 8.19s，warm RTF ~0.40–0.75，时长自然（无 CV3 拖沓），输出 `/data/joi-voice-lab/outputs/canonical-synth-b/cv2-gentle-ref-zeroshot/`。已 staged 到 HIMO 非仓 `/tmp/joi-voice-canonical-b-retest/`（含参考种子，tarball sha256 `0378380d…`）。**Owner 一致性确认 PENDING**：JOI 软暖感是否在全 20 句（尤其短句 V1-001/002）稳定保持；若一致 → 固化为 Route B canonical 音色（engine=CosyVoice2 zero-shot，reference=该种子）。

Accordingly a canonical-reference retest was run: using the JOI-matching `gentle_V1-009.wav` as the designed-synthetic canonical reference seed, CosyVoice2 `inference_zero_shot` (prompt_text `没关系，今天可以不用那么紧绷。`) was applied across all 20 Doc 72 items → `OK 20/20`, 24kHz, load 8.19s, warm RTF ~0.40–0.75, natural durations (no CV3-style dragging), output at `.../cv2-gentle-ref-zeroshot/`. Staged to HIMO non-repo `/tmp/joi-voice-canonical-b-retest/` (including the reference seed, tarball sha256 `0378380d…`). Owner consistency confirmation PENDING: whether the JOI softness holds across all 20 items (especially short ones V1-001/002); if consistent → fix this as the Route B canonical voice (engine=CosyVoice2 zero-shot, reference=this seed).

### §2.3 CosyVoice3 instruct 泄漏诊断 + 修法（追加 / added）

针对 §2.1 的 CV3 gentle 泄漏（读出指令词）做了诊断（3 轮格式探针，以"短句时长"为泄漏代理）：根因是 **CV3 `inference_instruct2` 在此 repo build（commit `074ca6d`）上不稳定** —— 长 verbose 指令会被部分发音（如 V1-010「先停一下也可以。」8 字在长指令下达 6.40s = 把指令念出来），即使改用短指令（`温柔、轻柔、缓慢地说<|endofprompt|>`）时长仍剧烈跳动（V1-002 0.52s vs V1-016 10.68s，V1-004 4 字 3.20s），不可靠。机制：`instruct2` 把 instruct_text 当作 `frontend_zero_shot` 的 prompt_text，而 CV3 的 LLM（Qwen 系，chat 模板 + `<|endofprompt|>`）对该槽位的非标准内容会渲染成语音。

Diagnosed the §2.1 CV3 gentle leakage (vocalizing the instruction words) over 3 format probes (using short-utterance duration as a leak proxy): the root cause is that CV3 `inference_instruct2` is unstable on this repo build (commit `074ca6d`) — long verbose instructions get partially vocalized (e.g., the 8-char V1-010 reached 6.40s under the long instruction = speaking the instruction), and even a short instruction (`温柔、轻柔、缓慢地说<|endofprompt|>`) still yields wildly swinging durations (V1-002 0.52s vs V1-016 10.68s; 4-char V1-004 at 3.20s), i.e., unreliable. Mechanism: `instruct2` feeds instruct_text as the `frontend_zero_shot` prompt_text, and CV3's Qwen-based LLM (chat template + `<|endofprompt|>`) renders non-standard content in that slot as speech.

**修法 / Fix**：弃用 CV3 `instruct2`，改用 **CV3 `inference_zero_shot` 从 gentle V1-009 种子**（prompt_text 带 Codex 确认的 `You are a helpful assistant.<|endofprompt|>` 前缀）——结构上不传 instruct，**泄漏不可能发生**。验证：8 句时长全稳定（1.04–5.52s，随字数成比例，无拖沓、无截断），输出 `.../cv3-gentle-ref-zeroshot/`。CV2 vs CV3 种子渲染对比已 staged HIMO 非仓 `/tmp/joi-voice-cv2-vs-cv3-seed/`（tarball sha256 `f6daf5ab…`）。

Fix: drop CV3 `instruct2` and use CV3 `inference_zero_shot` from the gentle V1-009 seed (prompt_text with Codex's confirmed `You are a helpful assistant.<|endofprompt|>` prefix) — no instruct is passed, so leakage is structurally impossible. Verified: all 8 items have stable durations (1.04–5.52s, proportional to length, no dragging, no truncation), output at `.../cv3-gentle-ref-zeroshot/`. A CV2-vs-CV3 seed-render comparison is staged at HIMO non-repo `/tmp/joi-voice-cv2-vs-cv3-seed/` (tarball sha256 `f6daf5ab…`）.

---

## §3. Owner Subjective Comparison — PENDING

对比对象（已 staged 到 HIMO 非仓 `/tmp/joi-voice-canonical-b/`，tarball sha256 `f8df9ed3…`）：
- `cosyvoice2-instruct-gentle/` = CosyVoice2 gentle instruct
- `cosyvoice3-instruct-gentle/` = CosyVoice3 gentle instruct（时长更长更慢）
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
