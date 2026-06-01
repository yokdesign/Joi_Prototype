# Manual Test Record — WP-VOICE-OPC-CLONE-SMOKE-01 Dual-route Local Clone Smoke

> 本文件遵循 [`Docs/51_Manual_Test_Record_System_zh.md`](../51_Manual_Test_Record_System_zh.md) §7 record schema。
>
> This record follows Doc 51 MTRS schema. It is evidence-only and does not enter `Docs/DOC_MANIFEST.json`; navigation is maintained through [`Docs/Manual_Test_Records/README.md`](./README.md) §3 Index.

---

## §0. Front-matter

| 字段 / Field | 值 / Value |
| --- | --- |
| `record_id` | `2026-06-01_wp-voice-opc-clone-smoke-01_dual-route` |
| `work_package` | `WP-VOICE-OPC-CLONE-SMOKE-01` |
| `executed_at` | 2026-06-01（UTC+8） |
| `archived_at` | 2026-06-01（UTC+8） |
| `canonical_baseline` | `fc81b7b` (`docs(voice): plan OPC local clone smoke (CosyVoice2 + GPT-SoVITS)`) |
| `executing_worker` | Win11 · Cursor · Opus → HIMO-KL-JOI → OPC 4×4090 |
| `canonical_source` | HIMO-KL-JOI VPS（per DEC-076） |
| `status` | `Historical · Smoke Evidence · Non-frozen` |
| `supersedes` | （无 / none） |
| `superseded_by` | （无 / none） |
| `landed_via` | `WP-VOICE-OPC-CLONE-SMOKE-01` |

---

## §1. Session Metadata / 会话元数据

| 维度 / Dimension | 值 / Value |
| --- | --- |
| Execution host chain / 执行链 | Win11 · Cursor · Opus → Remote SSH HIMO-KL-JOI → SSH OPC `root@111.47.157.18 -p 61268` |
| OPC GPU | 4× NVIDIA GeForce RTX 4090, all idle (1 MiB used, 0% util) at start |
| Inference env (CosyVoice) | `/data/joi-voice-lab/envs/voice-cosy-sft-py310-v2`（Python 3.10.20, torch 2.3.1+cu121, CUDA True） |
| Inference env (GPT-SoVITS) | `/data/joi-voice-lab/envs/voice-gptsovits-py310`（Python 3.10.20, torch 2.3.1+cu121；requirements.txt installed from PyPI） |
| CosyVoice code | `/data/joi-voice-lab/src/CosyVoice`（AutoModel + `inference_zero_shot`） |
| GPT-SoVITS code | `/data/joi-voice-lab/src/GPT-SoVITS`（`TTS_infer_pack.TTS`, v2 config） |
| Reference audio / 参考音色 | `CosyVoice/asset/zero_shot_prompt.wav`（demo prompt, prompt_text `希望你以后能够做的比我还好呦。`）— **一次性 / 技术验证用 / 非 JOI canonical 音色** per D-1 |
| Text set / 文本集 | Doc 72 `joi_voice_api_benchmark_safe_text_v1`：5 smoke (V1-002/003/004/005/010) + 3 main (V1-006/009/016) = 8 items |
| Output (OPC, not in Git) | `/data/joi-voice-lab/outputs/clone-smoke-01/<route>/` |
| Audio staged for Owner listening | HIMO non-repo `/tmp/joi-voice-smoke-01/`（16 WAV + summary；**不入 Git**） |
| Model download during smoke | None（模型由前置 HF→OPC depot 供给）；唯一例外见 §3 lid.176.bin |

---

## §2. Test Records / 测试记录

| Route | License | Result | sample_rate | load_s | lat_avg_s | rtf_avg | rtf_warm |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CosyVoice2-0.5B (zero-shot) | Apache-2.0 clean | **OK 8/8** | 24000 | 9.20 | 1.40 | 0.81 | — |
| Fun-CosyVoice3-0.5B (zero-shot) | Apache-2.0 clean | **BLOCKED 0/8** | — | 10.94 | — | — | — |
| GPT-SoVITS v2 (zero-shot) | code MIT；pretrained 部分 `LICENSE_UNVERIFIED` | **OK 8/8** | 32000 | 2.88 | 1.35 | 1.09 | 0.52 |

CosyVoice2 与 GPT-SoVITS v2 均在 OPC 本地用同一 demo 参考 + 同一 8 条安全文本端到端跑通 zero-shot 推理，各产 8 条 WAV，预热后 RTF < 1（实时可用）。CosyVoice3 在当前 CosyVoice repo 版本下对全部 8 条失败。

CosyVoice2 and GPT-SoVITS v2 both completed zero-shot inference end-to-end on the OPC using the same demo reference and the same 8 safe-text items, each producing 8 WAVs, with post-warmup RTF < 1 (real-time capable). CosyVoice3 failed on all 8 items under the current CosyVoice repo checkout.

---

## §3. Evidence Items / 证据项

- **GPU / 环境**：4×4090 全 idle；CosyVoice env import `CosyVoice2` OK；GPT-SoVITS env torch 2.3.1+cu121 CUDA True。/ All 4 GPUs idle; CosyVoice env imports `CosyVoice2` OK; GPT-SoVITS env torch CUDA available.
- **CosyVoice2 逐句**（lat/dur/rtf）：V1-002 2.29/1.04/2.20(cold) · V1-003 0.94/1.32/0.71 · V1-004 1.04/1.60/0.65 · V1-005 0.93/1.24/0.75 · V1-010 1.20/2.04/0.59 · V1-006 1.14/1.88/0.61 · V1-009 1.71/3.56/0.48 · V1-016 1.96/4.28/0.46。
- **GPT-SoVITS v2 逐句**（lat/dur/rtf）：V1-002 4.98/0.98/5.08(cold) · V1-003 0.78/1.06/0.73 · V1-004 0.97/1.18/0.82 · V1-005 0.56/1.02/0.55 · V1-010 0.77/1.74/0.44 · V1-006 0.68/1.42/0.48 · V1-009 1.01/3.10/0.33 · V1-016 1.03/3.54/0.29。
- **CosyVoice3 阻塞根因**：`RuntimeError: Calculated padded input size per channel: (3). Kernel size: (4)` in `cosyvoice/hifigan/f0_predictor.py` CausalConv1d，对全部 8 条触发；该 CosyVoice repo checkout 的 `example.py` 无 cosyvoice3 路径，判定为 repo 版本对 Fun-CosyVoice3-0.5B 的 hift/vocoder 维度不兼容，非短输入问题。/ CosyVoice3 blocked by a repo-version hift/vocoder dimension incompatibility (not a short-input issue); the checkout lacks a cosyvoice3 example path.
- **GPT-SoVITS 运行时补件**：文本预处理需 fast_langdetect `lid.176.bin`（126MB，未在 v2 子集内），从 fasttext 官方源 `dl.fbaipublicfiles.com` 下载到 repo `GPT_SoVITS/pretrained_models/fast_langdetect/`。该文件为语言检测辅助（fasttext, CC-BY-SA-3.0），非语音/音色模型。/ GPT-SoVITS text preprocessing required the fast_langdetect `lid.176.bin` (126MB, not in the v2 subset), fetched from the official fasttext source; it is a language-detection helper (fasttext, CC-BY-SA-3.0), not a voice/timbre model.
- **产物**：CosyVoice2 8 WAV（1.6M）/ GPT-SoVITS 8 WAV（900K）；指标 JSON 三份 + summary 一份在 OPC；16 WAV 复制到 HIMO `/tmp/joi-voice-smoke-01/` 供 Owner 取回盲听，**未进任何 git 仓**。

---

## §4. Redline Confirmation / 红线确认

| # | 红线 / Redline | 状态 / Status |
| --- | --- | --- |
| 1 | 不接入 runtime（`src/**` 未改）/ No runtime integration | ✅ |
| 2 | 不微调 / 不训练 / No fine-tune or training | ✅（仅 zero-shot 推理） |
| 3 | 不采集真实用户语音 / No real user voice | ✅（demo 参考，非真实用户） |
| 4 | 不定 canonical 音色 / Not fixing canonical voice | ✅（demo 一次性参考） |
| 5 | 不把权重 / 音频 / binary 入 Git / No weights/audio/binary in Git | ✅（产物留 OPC + HIMO /tmp 非仓） |
| 6 | 不改 OPC 生产配置 / 不起容器 / 不用 Docker | ✅ |
| 7 | 不重启 8891 runtime / 不发 roadshow signal | ✅ |
| 8 | 不触 camera / mic / sensor | ✅ |
| 9 | 不嵌入 secret / token / key（HF token 由前置下载使用，未进本记录）/ No secrets | ✅ |
| 10 | 不触 Walla WEM untracked report | ✅ |
| 11 | 不直接编辑 Google Drive mirror | ✅ |
| 12 | 不新增 npm 依赖 / No npm dependency | ✅ |

---

## §5. Status

`Historical · Smoke Evidence · Non-frozen`。本记录证明 OPC 本地开源双路 zero-shot 推理管线可跑通并产出可听 WAV + 实时性指标；**Owner 主观 A/B 盲听评分尚未进行**（音频已 staged 待取回），将作为后续独立 evidence record（05E 式）归档。

`Historical · Smoke Evidence · Non-frozen`. This record evidences that the OPC-local open-source dual-route zero-shot inference pipeline runs and produces audible WAVs plus real-time metrics; **the Owner subjective A/B blind listening score has not yet been performed** (audio is staged for retrieval) and will be archived as a separate follow-up evidence record (05E-style).

---

## §6. Redaction Notes / 脱敏自核（R1-R10）

- R1 secret prefix：无 `sk-` / `gh[pousr]_` 命中（HF token 未写入本记录）。
- R2 token / cookie / deploy key：无。
- R3 PEM / PGP / SSH key 形态：无（OPC 私钥仅在 HIMO 使用，未读取内容、未写入）。
- R4 / R5 macOS / Windows 个人 home 路径：无（仅 OPC `/data/...` 与 HIMO `/tmp/...` 工程路径）。
- R6 `.env` 引用：无。
- R7 base64 长 blob：无。
- R8 sessionId / turnId / UUID：无（无真实会话）。
- R9 data URI inline binary：无（音频不入 Git）。
- R10 冒充 authoritative：无（status 为 Smoke Evidence，非 Authoritative）。

无真实用户数据、无真实第三方人声身份、无生成音频入 Git。/ No real user data, no real third-party voice identity, no generated audio in Git.

---

## §7. Non-claims / 非声明

本记录不是 DEC；不接入 runtime；不定 JOI canonical 音色（demo 参考为一次性技术验证）；不预授权微调 / 生产部署 / 真实人声采集；GPT-SoVITS 的 `LICENSE_UNVERIFIED` 项（`TencentGameMate/chinese_speech_pretrain` hubert 源 + v2 权重训练数据条款）仅按**评测用途**使用，**产品/runtime 采用前必须另过 license-clearance**；CosyVoice3 阻塞为 repo 版本问题，非该模型本身的能力结论。

This record is not a DEC; does not integrate into runtime; does not fix the JOI canonical voice (the demo reference is a throwaway technical validation); does not pre-authorize fine-tuning / production deployment / real-voice capture; the GPT-SoVITS `LICENSE_UNVERIFIED` items (the `TencentGameMate/chinese_speech_pretrain` hubert source + v2 weight training-data terms) are used for evaluation only and must pass a separate license-clearance before any product/runtime adoption; the CosyVoice3 block is a repo-version issue and is not a capability conclusion about the model itself.

---

## §8. Cross-references / 交叉引用

- [`Docs/75_JOI_Voice_OPC_Local_Clone_Smoke_Plan_zh.md`](../75_JOI_Voice_OPC_Local_Clone_Smoke_Plan_zh.md) — 本 smoke 的 plan-only checkpoint。
- [`Docs/72_JOI_Voice_API_Benchmark_Safe_Text_Set_zh.md`](../72_JOI_Voice_API_Benchmark_Safe_Text_Set_zh.md) — 复用的安全文本集。
- [`Docs/60_WP-VOICE-OPC-05E_CosyVoice_SFT_Subjective_Listening_Eval_zh.md`](../60_WP-VOICE-OPC-05E_CosyVoice_SFT_Subjective_Listening_Eval_zh.md) — 复用的主观听感 rubric；后续 A/B 盲听将沿用。
- [`Docs/68_CosyVoice_Builtin_Speaker_Inventory_Baseline_Decision_zh.md`](../68_CosyVoice_Builtin_Speaker_Inventory_Baseline_Decision_zh.md) — 关闭内建预置音色，转 zero-shot 克隆路线的前提。
- [`Docs/70_JOI_Voice_Identity_Governance_zh.md`](../70_JOI_Voice_Identity_Governance_zh.md) — canonical 音色身份治理（D-1 延后项）。
- [`Docs/2026-05-31 model depot transfer record`](./2026-05-31_wp-joi-model-depot-himo-mediated-transfer-smoke.md) — depot 传输 sibling 证据。

---

## §9. Addendum — CosyVoice3 route unblocked（同日 follow-up / same-day follow-up）

§2/§3 记录的 CosyVoice3 `BLOCKED 0/8` 为 smoke 当时状态；同日由 Win11 · Codex → HIMO → OPC 修复并复跑 `OK 8/8`，本 §9 更新该路线结论（保留 §2 的历史 BLOCKED 记录）。

The CosyVoice3 `BLOCKED 0/8` in §2/§3 was the state at smoke time; it was fixed the same day by Win11 · Codex → HIMO → OPC and rerun to `OK 8/8`. This §9 updates that route's conclusion (the §2 historical BLOCKED entry is retained).

**根因 / Root cause**：CosyVoice repo commit `074ca6d` 本就支持 CosyVoice3，缺的不是权重而是 **prompt 格式** —— CosyVoice3 zero-shot 要求在参考 prompt 文本前加 `You are a helpful assistant.<|endofprompt|>`；缺 `<|endofprompt|>` 时 LLM 断言失败，HiFT 收到非法短 token 序列，遂抛 `padded input size / kernel size` 错。补上前缀后正常。

Root cause: CosyVoice repo commit `074ca6d` already supports CosyVoice3; the missing piece was prompt formatting, not weights — CosyVoice3 zero-shot requires `You are a helpful assistant.<|endofprompt|>` before the reference prompt text; without `<|endofprompt|>` the LLM assertion fails and HiFT receives an invalid short token sequence, raising the padded-input/kernel error. Adding the prefix resolves it.

**CosyVoice3 结果**：`OK 8/8`，env `voice-cosy-sft-py310-v2`，sample_rate 24000，load 10.43s，lat_avg 1.32s，rtf_avg 1.136（含冷启动；warm ~0.47–0.86）。逐句 rtf：V1-002 4.65(cold) · V1-003 0.77 · V1-004 0.61 · V1-005 0.86 · V1-010 0.54 · V1-006 0.63 · V1-009 0.47 · V1-016 0.56。

**CosyVoice2 回归**：用未改脚本复跑 `OK 8/8`（load 8.51s，rtf_avg 0.804）→ 既有 setup 未被破坏。

### 三路对照（更新后 / updated A/B/C）

| Route | License | Result | sample_rate | load_s | rtf (warm) |
| --- | --- | --- | --- | --- | --- |
| CosyVoice2-0.5B | Apache-2.0 clean | OK 8/8 | 24000 | 9.20 / 8.51(regr) | 0.81(avg) |
| Fun-CosyVoice3-0.5B | Apache-2.0 clean | **OK 8/8（fixed）** | 24000 | 10.43 | ~0.47–0.86 |
| GPT-SoVITS v2 | code MIT + pretrained LICENSE_UNVERIFIED | OK 8/8 | 32000 | 2.88 | 0.52(warm) |

三路均技术可行且预热后实时（RTF < 1）。CosyVoice3 与 CosyVoice2 同为 Apache-2.0 干净许可证。8 条 CosyVoice3 WAV 已 staged 到 HIMO 非仓 `/tmp/joi-voice-smoke-01/cosyvoice3/`，供 Owner 可选 A/B/C 盲听（仍受同一 demo 参考的"柔和/情感"上限约束，per §4/§5 解读）。

All three routes are technically viable and real-time after warmup (RTF < 1). CosyVoice3 and CosyVoice2 are both clean Apache-2.0. The 8 CosyVoice3 WAVs are staged to HIMO non-repo `/tmp/joi-voice-smoke-01/cosyvoice3/` for optional Owner A/B/C blind listening (still bounded by the same demo reference's softness/emotion ceiling, per the §4/§5 interpretation).

**Controls**：no model redownload / no fine-tune / no training / no Docker / no 8891 restart / no Git binary / existing CosyVoice2 setup intact。

文档结束 / End of record.
