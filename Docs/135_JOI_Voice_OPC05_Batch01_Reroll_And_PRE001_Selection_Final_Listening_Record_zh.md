# Doc 135 - JOI Voice OPC-05 Batch 01 Reroll + 我在 Selection Final Listening Record / JOI 语音 OPC-05 Batch 01 Reroll + 我在 选音 最终听感记录

Status: Operational - Reroll + selection outcome + final Owner listening result - Non-DEC - Repo holds markdown metrics only - Audio stays on OPC
状态：Operational - reroll + 选音结果 + 最终 Owner 听感 - 非 DEC - repo 只落 markdown - 音频留 OPC

WP: `WP-VOICE-OPC-05B-BATCH-01-REROLL-AND-PRE001-SELECTION`
Baseline: `c44900c docs(voice): record OPC-05 Batch 01 CV3 synthesis + Owner listening result (WP-VOICE-OPC-05)`
Execution side: Opus -> HIMO-KL-JOI（repo 记录）；reroll / 选音 on OPC 4×4090
Date: 2026-06-07（UTC+8）
Repo: `/home/agent/Joi_Prototype`
Decision class: OPC reroll/selection evidence + docs-only Owner listening-result record; NOT DEC; NOT registry acceptance; NOT runtime playback authorization
Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`（repo）；OPC `/data/joi-voice-lab/outputs/**`（音频实体）

## 1. 标题与范围 / Title and Scope

承接 Doc 134：对 5 个 `audio_rejected` 项做处置（reroll / 选音），并记录 Owner 复听最终结果。结论：**Batch 01 全部 23 条 `audio_accepted` 闭环**。

Following Doc 134: this document dispositions the 5 `audio_rejected` items (reroll / selection) and records the Owner's final re-listening result. Conclusion: **all 23 Batch 01 items are now `audio_accepted`**.

## 2. 最终裁定摘要 / Final Decision Summary

| 阶段 / Stage | 数量 / Count | 来源 / Source |
| --- | --- | --- |
| A1 首轮 `audio_accepted`（Doc 134） | 18 | OPC A1 zero-shot 服务（CV3，无句号文本） |
| A1 reroll `audio_accepted` | 4 | `MRX-ACK-002`/`MRX-ACK-003`/`MRX-EMO-001`/`MRX-BND-001` |
| 我在 选音 `audio_accepted` | 1 | `MRX-PRE-001` = instruct-gentle canonical 终版（非 A1） |
| **合计 `audio_accepted`** | **23** | — |
| 未合成 silence 占位 | 2 | `MRX-SIL-001`/`MRX-SIL-002`（`requires_audio_design=yes`） |

## 3. 关键工程结论：A1 路线不适用于"我在" / Key Finding: A1 Route Unfit for "我在"

`MRX-PRE-001 我在` 在 A1 服务上连续三轮失败，三种不同失败方向：

`MRX-PRE-001 我在` failed three rounds on the A1 service, each with a different failure mode:

- 第 1 轮（A1, speed=1.0, 2.28s）：`audio_rejected` — 「在」字拖音过长。
- 第 2 轮（A1 reroll, speed=1.0, 0.51s）：`audio_rejected` — 情绪平淡（压短后丢暖度）。
- 第 3 轮（A1 reroll, speed=0.9, 0.98s）：`audio_rejected` — 机械感。

**根因（已核源码）**：A1 服务 `cosyvoice3_http_service.py` 用 `inference_zero_shot` + 固定参考音 + 固定前缀 `"You are a helpful assistant.<|endofprompt|>"`，仅暴露 `speed`（0.8–1.1），**不支持 instruct、不支持换参考音**。其"助手"人设对"我在"这种亲密在场短语天然偏冷，机械/平淡是该路线属性，非参数可调出。继续 reroll 只在「拖/平淡/机械」间循环。

**Root cause (verified in source)**: the A1 service `cosyvoice3_http_service.py` uses `inference_zero_shot` with a fixed reference and the fixed prefix `"You are a helpful assistant.<|endofprompt|>"`, exposing only `speed` (0.8–1.1); it supports **no instruct and no reference swap**. Its "assistant" persona is inherently cold for an intimate presence phrase like "我在"; mechanical/flat is a property of the route, not tunable by parameters.

**处置**：改用此前已建好的 **CosyVoice instruct-gentle（温柔指令）路线**资产。该短语 canonical 编号 = `V1-002`，文本为「我在**。**」（带句号，韵律更自然）。Owner 在 7 个 instruct-gentle 候选中选定 **`final20`（canonical 终版）**。

**Disposition**: switch to the pre-existing **CosyVoice instruct-gentle route** assets. The phrase's canonical id = `V1-002`, text "我在**。**" (with a period, more natural prosody). From 7 instruct-gentle candidates the Owner selected **`final20` (the canonical final set)**.

## 4. 定版资产清单 / Resolved Asset Manifest（OPC）

下列为 5 个处置项的定版来源与 sha256（音频实体留 OPC，未入 Git）：

The resolved source and sha256 for the 5 dispositioned items (audio stays on OPC, not in Git):

| matrix_id | text | route | OPC source | sha256 |
| --- | --- | --- | --- | --- |
| `MRX-PRE-001` | `我在。` | **CV3 instruct-gentle final20**（选音） | `canonical-synth-b/joi-canonical-v1-final20/joi_V1-002.wav` | `050b78c3f6a7…6408ddc3` |
| `MRX-ACK-002` | `嗯嗯` | CV3 A1 reroll（sp1.05） | `micro-response-batch01/MRX-ACK-002__reroll.wav` | `510852c0dd9c…5478eb1` |
| `MRX-ACK-003` | `好` | CV3 A1 reroll（rms 校验，原 rms0.0018→0.0365） | `micro-response-batch01/MRX-ACK-003__reroll.wav` | `b79960482529…cc9237fb` |
| `MRX-EMO-001` | `听起来有点难受` | CV3 A1 reroll（sp0.95） | `micro-response-batch01/MRX-EMO-001__reroll.wav` | `c92190bf2b7b…eeacf4e` |
| `MRX-BND-001` | `我们先停一下` | CV3 A1 reroll（sp1.05） | `micro-response-batch01/MRX-BND-001__reroll.wav` | `8b67a5b3031b…fd15c0` |

注：`MRX-PRE-001` 选音定版的 PCM16 试听副本为 `micro-response-batch01/MRX-PRE-001__cand_final20.wav`（sha `2a00428d6e32…a9ca0b18`），源文件为上表 float32 终版。

Note: the PCM16 audition copy of the selected `MRX-PRE-001` is `micro-response-batch01/MRX-PRE-001__cand_final20.wav` (sha `2a00428d6e32…a9ca0b18`); the source is the float32 final-set file in the table above.

## 5. 来源差异说明 / Provenance Divergence

`MRX-PRE-001 我在` 的定版与本批其余 22 条**来源不同**：其余为 A1 zero-shot（文本无句号「我在」），`MRX-PRE-001` 为 instruct-gentle 终版（文本「我在。」）。registry / asset identity WP 须把此来源、引擎、文本差异如实登记，不可笼统标为"同批同源"。

`MRX-PRE-001 我在` has a **different provenance** from the other 22 items: the rest are A1 zero-shot (text "我在" without a period), while `MRX-PRE-001` is the instruct-gentle final set (text "我在。"). The registry / asset-identity WP must record this source/engine/text difference faithfully, not lump it as "same batch, same source".

## 6. 非声明 / Non-claims

- 不等于 registry accepted（尚未创建/修改任何 micro-response registry JSON 或 asset identity）。
- 不等于 runtime-ready（全部 23 项仍 `runtime_ready=no`）。
- 不等于 playable-to-user（未接 runtime / playback safety gate / Unity / mixer / AEC / barge-in）。
- 4 个通过的已听 anchors（`慢慢说`/`我听着`/`没关系`/`不用急`）仍 `partial_heard_reference`，不升级为完整产品接受。
- 2 个 silence 占位仍 `requires_audio_design=yes`，未合成、不可播放。
- A1 路线结论为工程观察，**非 DEC**；是否将 instruct-gentle 定为微回应/canonical 的标准引擎路线，留作后续单独决策。

- Not registry accepted (no micro-response registry JSON or asset identity created/modified yet).
- Not runtime-ready (all 23 remain `runtime_ready=no`).
- Not playable-to-user (no runtime / playback safety gate / Unity / mixer / AEC / barge-in).
- The 4 passing heard anchors stay `partial_heard_reference` (not promoted to full product acceptance).
- The 2 silence placeholders stay `requires_audio_design=yes` (not synthesized, non-playable).
- The A1-route finding is an engineering observation, **not a DEC**; whether to standardize instruct-gentle as the micro-response/canonical engine route is a separate later decision.

## 7. 推荐下一步 / Next Steps

1. **回收临时试听通道**：OPC `127.0.0.1:8088` http.server + HIMO `18088` SSH 隧道。
2. **23 条进入 registry / asset identity**（独立 WP + Owner kickoff）：建 registry JSON + sha 资产身份，如实登记 `MRX-PRE-001` 的 instruct-gentle 来源差异；仍 `runtime_ready=no`。
3. **WP-VOICE-OPC-06-ASR-BENCHMARK-IMPLEMENT**（Owner 已同意）：安装 ASR 环境，跑 SenseVoiceSmall 识别 smoke/benchmark（合成/consent-only，无真人语音）。

## 8. 红线 / Redlines

本 repo 记录 WP 不改 `src/**`、`tests/**`、`public/**`、endpoint、route、WebSocket schema/message、`ClientMessage`、`ServerMessage`、`SessionRecord`、`session.payload`、`DuplexOrchestrator`、provider interface、`CosyVoiceTtsProvider`、artifact/audio route、Unity、playback、mixer、AEC、barge-in；不向 Git 提交任何音频/模型/二进制；音频实体留 OPC `/data/joi-voice-lab/**`；不触 Walla WEM untracked report、Google Drive mirror、roadshow signal、HIMO 8891 restart。

## 9. 参考 / References

- `Docs/134_JOI_Voice_OPC05_Batch01_CV3_Synthesis_And_Owner_Listening_Result_Record_zh.md`
- `Docs/133_JOI_Voice_Micro_Response_Batch_01_Owner_Text_Review_Record_zh.md`
- `Docs/130_JOI_Voice_Micro_Response_Asset_Coverage_Matrix_zh.md`
- `Docs/86_JOI_Voice_Micro_Response_Asset_Registry_DEC_zh.md`
- `Docs/118_JOI_Voice_Micro_Response_Playback_Client_Visible_Audio_DEC_zh.md`
- OPC `outputs/canonical-synth-b/joi-canonical-v1-final20/RECIPE.txt`（instruct-gentle 终版配方）
- `WORKING_ON.md` / `CHANGELOG.md`
