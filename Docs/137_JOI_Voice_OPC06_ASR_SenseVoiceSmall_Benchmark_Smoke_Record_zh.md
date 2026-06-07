# Doc 137 - JOI Voice OPC-06 ASR SenseVoiceSmall Benchmark Smoke Record / JOI 语音 OPC-06 ASR SenseVoiceSmall Benchmark Smoke 记录

Status: Operational - First synthetic-only ASR benchmark smoke on OPC - Non-DEC - Repo holds markdown metrics only - Audio/model stay on OPC
状态：Operational - OPC 首个 synthetic-only ASR benchmark smoke - 非 DEC - repo 只落 markdown - 音频/模型留 OPC

WP: `WP-VOICE-OPC-06-ASR-BENCHMARK-IMPLEMENT`
Baseline: `66459d3 docs(voice): land Batch 01 micro-response metadata-only registry (WP-VOICE-OPC-05C)`
Execution side: Opus -> HIMO -> OPC 4×4090（smoke 在 OPC GPU1）
Date: 2026-06-07（UTC+8）
Repo: `/home/agent/Joi_Prototype`
Decision class: OPC ASR benchmark evidence + docs-only record; NOT DEC; NOT runtime ASR wiring; NOT replacement of MockASRProvider
Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`（repo）；OPC `/data/joi-voice-lab/**`（音频/模型实体）

## 1. 目的与范围 / Purpose and Scope

按 PLAN-01 Route A，对主 ASR 候选 **SenseVoiceSmall（FunASR / ModelScope）** 做 OPC 首个 synthetic-only benchmark smoke：验证安装可行性、识别正确性、延迟/RTF。输入全部为已有的 Batch 01 合成微回应 WAV（已知 ground-truth 文本、纯合成、无真人语音、consent-safe）。

Per PLAN-01 Route A, this WP runs the first OPC synthetic-only benchmark smoke for the primary ASR candidate **SenseVoiceSmall (FunASR / ModelScope)**: verifying install feasibility, recognition correctness, and latency/RTF. All inputs are existing Batch 01 synthesized micro-response WAVs (known ground-truth text, fully synthetic, no real human voice, consent-safe).

## 2. 环境 / Environment

| 项 / Item | 值 / Value |
| --- | --- |
| Env | `/data/joi-voice-lab/envs/voice-asr-py310`（由 base `/opt/conda` clone，隔离于 TTS cosy envs） |
| Python | 3.10.13 |
| torch / torchaudio | 2.1.0 / 2.1.0（pip constraint 钉住，未升级） |
| funasr | 1.3.9 |
| modelscope | 1.37.1 |
| transformers | 5.10.2 |
| model | `iic/SenseVoiceSmall`（ModelScope hub，首跑自动下载，留 OPC，不入 Git） |
| device | `cuda:1`（GPU1 4090 空闲；GPU0 为 TTS 残留 5GB，未使用） |

注：clone 后该 env 的 vendored pip resolvelib 损坏，已用 `conda install -p <env> pip --force-reinstall` 修复（pip 26.1.1）后再装 funasr/modelscope。ray/click 版本冲突警告与 ASR 无关。

Note: after the clone, the env's vendored pip resolvelib was corrupted; it was repaired with `conda install -p <env> pip --force-reinstall` (pip 26.1.1) before installing funasr/modelscope. The ray/click version-conflict warning is unrelated to ASR.

## 3. 方法 / Method

FunASR `AutoModel(model="iic/SenseVoiceSmall", device="cuda:1")`，逐条 `generate(input=wav, language="zh", use_itn=True)`，输出经 `rich_transcription_postprocess` 去标签。逐条测：音频时长 `dur_s`、推理耗时 `infer_s`、`rtf=infer_s/dur_s`。`match` 为去尾标点后的严格等价比较（偏严，emoji/插入词会判 False）。

FunASR `AutoModel(model="iic/SenseVoiceSmall", device="cuda:1")`, per-clip `generate(input=wav, language="zh", use_itn=True)`, output detagged via `rich_transcription_postprocess`. Per clip we measure audio duration `dur_s`, inference time `infer_s`, and `rtf=infer_s/dur_s`. `match` is a strict equality after trimming trailing punctuation (deliberately strict; an emoji or inserted word yields False).

## 4. 结果 / Results

| matrix_id | ground-truth | ASR 输出 | match | dur(s) | infer(s) | rtf |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `MRX-PRE-001` | `我在。` | `我在。` | ✅ | 0.76 | 0.170 | 0.224* |
| `MRX-CON-001` | `慢慢说` | `然后慢慢说。` | ❌(插词) | 1.52 | 0.038 | 0.025 |
| `MRX-CON-002` | `我听着` | `我听着。` | ✅ | 1.12 | 0.041 | 0.037 |
| `MRX-REA-001` | `没关系` | `没关系。` | ✅ | 1.76 | 0.036 | 0.020 |
| `MRX-ACK-003` | `好` | `好。` | ✅ | 0.53 | 0.040 | 0.076 |
| `MRX-EMO-002` | `这不容易` | `这不容易。😔` | ❌(仅多情绪 emoji，文本正确) | 2.80 | 0.036 | 0.013 |
| `MRX-THK-002` | `让我理解一下` | `让我理解一下。` | ✅ | 1.56 | 0.039 | 0.025 |
| `MRX-RPR-002` | `我再听你说一遍` | `我再听你说一遍。` | ✅ | 2.16 | 0.036 | 0.017 |

\* 首条 RTF 含模型 warmup；暖机后单条推理稳定在 36–41ms。

\* The first-clip RTF includes model warmup; warm per-clip inference is a stable 36–41 ms.

汇总 / Summary：

- 严格匹配 6/8；按字符文本实际正确 7/8（`MRX-EMO-002` 文本完全正确，仅附带 SenseVoice 情绪标签 emoji；唯一真实识别误差是 `MRX-CON-001` 多出"然后"插入词）。
- 暖机后 RTF 中位 0.025（约音频时长的 1/40），单条推理 ~36–41ms，GPU1 单卡。
- SenseVoiceSmall 额外输出语言/情绪/事件标签（emoji 即情绪标签），对短中文微回应识别准确、延迟极低。

- Strict match 6/8; character-level text actually correct 7/8 (`MRX-EMO-002` text is fully correct with only a SenseVoice emotion-tag emoji appended; the only real recognition error is the inserted "然后" in `MRX-CON-001`).
- Warm RTF median 0.025 (~1/40 of audio duration), per-clip inference ~36–41 ms on a single GPU1 card.
- SenseVoiceSmall additionally emits language/emotion/event tags (the emoji is an emotion tag); it recognizes short Chinese micro-responses accurately with very low latency.

## 5. 结论 / Conclusion

SenseVoiceSmall 在 OPC 上**安装可行、中文短句识别准确、延迟远优于实时**，作为主 ASR 路线候选通过首个 smoke。后处理需注意：SenseVoice 会附带情绪/事件标签（emoji），下游若只要纯文本须显式 strip；极短/弱起音片段偶有插入词（如 `慢慢说`→`然后慢慢说`），未来正式 benchmark 应扩样并加 CER 统计。

SenseVoiceSmall is **installable on OPC, accurate for short Chinese utterances, and far faster than real time**, passing the first smoke as the primary ASR-route candidate. Post-processing note: SenseVoice appends emotion/event tags (emoji), so a downstream text-only consumer must strip them explicitly; very short / soft-onset clips occasionally get an inserted word (e.g. `慢慢说`→`然后慢慢说`), so a future formal benchmark should expand the sample and add CER statistics.

## 6. 非声明 / Non-claims

- 不等于 ASR 接入 runtime：当前 runtime 仍是 `MockASRProvider`；本 WP 未改 `src/**`、未实现 ASR provider、未接 WebSocket/endpoint/Unity。
- 不等于端到端语音环路打通：streaming ASR、VAD、barge-in、AEC、duplex 仍未实现/未决策。
- 不等于正式 benchmark：样本仅 8 条、仅合成音频、无 CER/噪声/远场/真人测试。
- 输入仅为合成音频，无真人语音、无真人数据上传；模型与音频实体留 OPC，不入 Git。

- Not ASR-into-runtime: the runtime is still `MockASRProvider`; this WP changes no `src/**`, implements no ASR provider, and wires no WebSocket/endpoint/Unity.
- Not an end-to-end voice loop: streaming ASR, VAD, barge-in, AEC, and duplex remain unimplemented/undecided.
- Not a formal benchmark: only 8 synthetic clips, no CER/noise/far-field/real-human testing.
- Inputs are synthetic only; no real human voice and no human-data upload; model and audio stay on OPC, not in Git.

## 7. 红线 / Redlines

本 repo 记录 WP 不改 `src/**`、`tests/**`、`public/**`、endpoint、route、WebSocket schema/message、`ClientMessage`、`ServerMessage`、`SessionRecord`、`session.payload`、`DuplexOrchestrator`、`MockASRProvider`/provider interface、artifact/audio route、Unity、playback、mixer、AEC、barge-in；不向 Git 提交任何音频/模型/二进制；OPC 仅在隔离 ASR env 安装、仅读取已存在合成音频做识别；不触 TTS cosy envs、Walla WEM、Google Drive mirror、roadshow signal、HIMO 8891 restart。

## 8. 推荐下一步 / Next Steps

1. 正式 ASR benchmark（扩样 + CER + 噪声/远场 + 流式分块延迟）——独立 WP + Owner kickoff。
2. ASR provider 接口 DEC（是否替换 `MockASRProvider`、streaming vs 整段、标签 strip 策略）——需 Owner / DEC。
3. duplex 端到端环路（ASR→意图→micro-response/main voice）规划——依赖 mixer/AEC/barge-in 决策。

## 9. 参考 / References

- `Docs/132_JOI_Voice_OPC_Torch_ModelScope_Dependency_Plan_zh.md`（依赖策略）
- `Docs/134` / `Docs/135` / `Docs/136`（Batch 01 合成/听感/registry，本 smoke 的输入与文本来源）
- OPC `/data/joi-voice-lab/envs/voice-asr-py310`（ASR env）、`/data/joi-voice-lab/tmp/asr_smoke.py`、`/data/joi-voice-lab/tmp/asr_smoke_result.json`
- `WORKING_ON.md` / `CHANGELOG.md`
