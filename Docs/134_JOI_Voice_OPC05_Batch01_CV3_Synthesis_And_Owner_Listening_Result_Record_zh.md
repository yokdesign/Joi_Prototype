# Doc 134 - JOI Voice OPC-05 Batch 01 CV3 Synthesis Run + Owner Listening Result Record / JOI 语音 OPC-05 Batch 01 CV3 合成执行 + Owner 听感验收结果记录

Status: Operational - OPC synthesis evidence + Owner listening result record - Non-DEC - Repo holds markdown metrics only - Audio stays on OPC
状态：Operational - OPC 合成证据 + Owner 听感验收结果记录 - 非 DEC - repo 只落 markdown 指标 - 音频留 OPC

WP: `WP-VOICE-OPC-05-TTS-BENCHMARK-IMPLEMENT`（Batch 01 首轮合成 + Owner 听感验收）
Baseline: `b03084a docs(voice): record Owner Batch 01 text/tone review pass (WP-VOICE-DUPLEX-10R)`
Execution side: Opus -> HIMO-KL-JOI（repo record）；synthesis on OPC 4×4090（live CosyVoice3 HTTP A1 service）
Date: 2026-06-07（执行）/ 2026-06-07（Owner 听感裁定，UTC+8）
Repo: `/home/agent/Joi_Prototype`
Decision class: OPC synthesis evidence + docs-only Owner listening-result record; NOT DEC; NOT registry acceptance; NOT runtime playback authorization
Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`（repo 记录）；OPC `/data/joi-voice-lab/outputs/micro-response-batch01/`（音频实体）

## 1. 标题与范围 / Title and Scope

本文记录两件事：(A) 在 OPC 4×4090 上用 **live CosyVoice3 HTTP A1 service**（引擎 = `Fun-CosyVoice3-0.5B`）对 Doc 133 已 `accepted_text` 的 Batch 01 文本集执行的**首轮合成**及其客观指标；(B) Owner 对这批合成音频的**听感验收结果**。

This document records two things: (A) the **first synthesis run** on the OPC 4×4090 using the **live CosyVoice3 HTTP A1 service** (engine = `Fun-CosyVoice3-0.5B`) over the Doc 133 `accepted_text` Batch 01 text set, with objective metrics; and (B) the Owner's **listening result** on this synthesized audio batch.

合成输入 = Doc 133 的 25 项 `accepted_text` **减去 2 个 silence 占位**（`MRX-SIL-001 [轻轻应一声]`、`MRX-SIL-002 [很轻的嗯]`，`requires_audio_design=yes`，不可合成）= **23 条**。音频实体留在 OPC，repo 不落任何 audio/binary。

The synthesis input = Doc 133's 25 `accepted_text` items **minus the 2 silence placeholders** (`MRX-SIL-001`, `MRX-SIL-002`, `requires_audio_design=yes`, non-synthesizable) = **23 items**. Audio artifacts stay on OPC; no audio/binary lands in the repo.

## 2. Owner 听感裁定摘要 / Owner Listening Decision Summary

Owner 逐条试听后裁定：**23 条中 18 条 `audio_accepted`，5 条 `audio_rejected`**。

After per-item listening, the Owner ruled: **of 23 items, 18 are `audio_accepted` and 5 are `audio_rejected`**.

5 条 `audio_rejected` 及原因（Owner 原话 + 客观指标印证，见 §6）：

The 5 `audio_rejected` items with reasons (Owner's words + objective-metric corroboration, see §6):

| matrix_id | text | Owner 原因 / Owner reason | 处置 / Disposition |
| --- | --- | --- | --- |
| `MRX-PRE-001` | `我在` | 「在」字拖得太长 | `reroll`（重合成 + 提速 + 裁尾静音） |
| `MRX-ACK-002` | `嗯嗯` | 两字音调重复，真人不会这样表达 | `reroll`（重合成变体） |
| `MRX-ACK-003` | `好` | 无声 | `reroll`（重合成 + 振幅校验，rms 须达标） |
| `MRX-EMO-001` | `听起来有点难受` | 未接住情绪、平淡 | `reroll`（重合成；表达力存疑，标注） |
| `MRX-BND-001` | `我们先停一下` | 语音情绪正常，但音频有明显杂音 | `reroll`（重合成去杂音） |

其余 18 条记为 `audio_accepted`（含 4 个已听 anchors，详见 §5/§8）。

The other 18 items are recorded as `audio_accepted` (including 4 heard anchors; see §5/§8).

## 3. 执行上下文 / Execution Context

- 合成在 OPC 4×4090 上通过 **live `cosyvoice3-http` A1 service** 完成（`/synthesize` HTTP API）；引擎为 **`Fun-CosyVoice3-0.5B`**（CosyVoice3 zero-shot），非 CosyVoice2。
- **CV2 / CV3 落差说明**：Owner 先前指示「OPC CosyVoice2-0.5B 已部署预热」，但登录核对发现 OPC 实际在跑的服务是 CosyVoice3；Owner 已授权按 **CV3**（canonical voice engine）推进本次合成。
- 音频实体路径（OPC）：`/data/joi-voice-lab/outputs/micro-response-batch01/<matrix_id>.wav`，共 23 个 WAV。
- repo 侧只保存本 markdown 指标与裁定记录；不复制/上传/提交任何音频。
- 试听通道：在 OPC 起临时 localhost-bound HTTP 服务（`127.0.0.1:8088`）经 HIMO SSH 隧道转发，Owner 在本机浏览器试听；通道为临时调试用途，听感完成后回收（见 §10）。

- Synthesis was performed on the OPC 4×4090 via the **live `cosyvoice3-http` A1 service** (`/synthesize` HTTP API); the engine is **`Fun-CosyVoice3-0.5B`** (CosyVoice3 zero-shot), not CosyVoice2.
- **CV2 / CV3 discrepancy note**: the Owner previously indicated "OPC CosyVoice2-0.5B is deployed and warmed up", but on-login verification found the live OPC service is CosyVoice3; the Owner authorized proceeding with **CV3** (the canonical voice engine) for this run.
- Audio artifact paths (OPC): `/data/joi-voice-lab/outputs/micro-response-batch01/<matrix_id>.wav`, 23 WAVs total.
- The repo only stores this markdown metric/decision record; no audio is copied/uploaded/committed.
- Audition channel: a temporary localhost-bound HTTP service on OPC (`127.0.0.1:8088`) forwarded over a HIMO SSH tunnel for in-browser audition; this debug channel is reclaimed after audition (see §10).

## 4. 合成客观指标 / Objective Synthesis Metrics

下表为 23 条的客观指标（OPC 本地计算）：`dur`=时长(s)，`peak`=归一化峰值，`rms`=归一化均方根（响度近似），`size`=文件字节。output sample rate 与 service 一致。指标用于**辅助**听感判断，不替代 Owner 听感。

The table below lists objective metrics for the 23 items (computed locally on OPC): `dur`=duration(s), `peak`=normalized peak, `rms`=normalized RMS (loudness proxy), `size`=file bytes. These metrics **assist** the listening judgement; they do not replace the Owner's listening.

| matrix_id | text | size(B) | dur(s) | peak | rms | listening |
| --- | --- | --- | --- | --- | --- | --- |
| `MRX-PRE-001` | `我在` | 109484 | 2.28 | 0.206 | 0.0248 | `audio_rejected` |
| `MRX-PRE-002` | `在呢` | 96044 | 2.00 | 0.259 | 0.0268 | `audio_accepted` |
| `MRX-PRE-003` | `嗯，我在` | 96044 | 2.00 | 0.379 | 0.0386 | `audio_accepted` |
| `MRX-CON-001` | `慢慢说` | 73004 | 1.52 | 0.126 | 0.0190 | `audio_accepted`（anchor） |
| `MRX-CON-002` | `我听着` | 53804 | 1.12 | 0.186 | 0.0172 | `audio_accepted`（anchor） |
| `MRX-CON-003` | `你说` | 49964 | 1.04 | 0.120 | 0.0208 | `audio_accepted` |
| `MRX-REA-001` | `没关系` | 84524 | 1.76 | 0.211 | 0.0211 | `audio_accepted`（anchor） |
| `MRX-REA-002` | `不用急` | 126764 | 2.64 | 0.135 | 0.0155 | `audio_accepted`（anchor） |
| `MRX-REA-003` | `不急` | 57644 | 1.20 | 0.130 | 0.0187 | `audio_accepted` |
| `MRX-ACK-001` | `嗯` | 63404 | 1.32 | 0.042 | 0.0077 | `audio_accepted` |
| `MRX-ACK-002` | `嗯嗯` | 92204 | 1.92 | 0.094 | 0.0170 | `audio_rejected` |
| `MRX-ACK-003` | `好` | 38444 | 0.80 | 0.056 | 0.0018 | `audio_rejected` |
| `MRX-EMO-001` | `听起来有点难受` | 103724 | 2.16 | 0.228 | 0.0275 | `audio_rejected` |
| `MRX-EMO-002` | `这不容易` | 134444 | 2.80 | 0.159 | 0.0226 | `audio_accepted` |
| `MRX-EMO-003` | `辛苦了` | 119084 | 2.48 | 0.134 | 0.0119 | `audio_accepted` |
| `MRX-THK-001` | `我想想` | 101804 | 2.12 | 0.204 | 0.0204 | `audio_accepted` |
| `MRX-THK-002` | `让我理解一下` | 74924 | 1.56 | 0.173 | 0.0271 | `audio_accepted` |
| `MRX-TRN-001` | `我们慢慢来` | 103724 | 2.16 | 0.257 | 0.0301 | `audio_accepted` |
| `MRX-TRN-002` | `先这样也可以` | 74924 | 1.56 | 0.220 | 0.0354 | `audio_accepted` |
| `MRX-BND-001` | `我们先停一下` | 126764 | 2.64 | 0.174 | 0.0221 | `audio_rejected` |
| `MRX-BND-002` | `先缓一缓` | 101804 | 2.12 | 0.185 | 0.0159 | `audio_accepted` |
| `MRX-RPR-001` | `刚刚我可能没接住` | 117164 | 2.44 | 0.256 | 0.0344 | `audio_accepted` |
| `MRX-RPR-002` | `我再听你说一遍` | 103724 | 2.16 | 0.135 | 0.0233 | `audio_accepted` |

汇总 / Tally：`audio_accepted` = 18；`audio_rejected` = 5；未合成 silence 占位 = 2（不在本表）。

## 5. 逐项听感结果 / Per-item Listening Result

`audio_accepted`（18）：`MRX-PRE-002`、`MRX-PRE-003`、`MRX-CON-001`、`MRX-CON-002`、`MRX-CON-003`、`MRX-REA-001`、`MRX-REA-002`、`MRX-REA-003`、`MRX-ACK-001`、`MRX-EMO-002`、`MRX-EMO-003`、`MRX-THK-001`、`MRX-THK-002`、`MRX-TRN-001`、`MRX-TRN-002`、`MRX-BND-002`、`MRX-RPR-001`、`MRX-RPR-002`。

`audio_rejected`（5）：`MRX-PRE-001`、`MRX-ACK-002`、`MRX-ACK-003`、`MRX-EMO-001`、`MRX-BND-001`（原因见 §2/§6）。

## 6. 不合格项详情与客观印证 / Rejected Items: Detail and Objective Corroboration

- `MRX-PRE-001 我在`：dur=2.28s（两音节却最长之一），speech 段约 1.6s → 与「『在』字拖得太长」一致。处置：`reroll`，目标缩短「在」尾音（重合成 + 提速 + 裁尾静音）。
- `MRX-ACK-002 嗯嗯`：dur=1.92s，两个相同音节被拉伸 → 与「两字音调重复、不像真人」一致。处置：`reroll` 取自然变体；若结构性不自然，回报 Owner 评估是否改文本/改类别。
- `MRX-ACK-003 好`：**rms=0.0018**，约为其余条目中位数（≈0.021）的 **1/10**，客观接近无声 → 与 Owner「无声」一致；单字「好」CV3 zero-shot 本轮生成失败。处置：`reroll` 多次取样并以 **rms 阈值（≥0.012）** 校验，确保可闻。
- `MRX-EMO-001 听起来有点难受`：信号正常（peak=0.228 / rms=0.0275）但语气平淡 → 与「未接住情绪」一致。情绪表达受 zero-shot 中性参考音色限制，单纯 reroll 不一定解决。处置：`reroll` 先试；若仍平淡，回报 Owner 评估表达力路径（换参考语气 / instruct 模式）。
- `MRX-BND-001 我们先停一下`：语气正常但 Owner 听到明显杂音（artifact，振幅指标不易显现）。处置：`reroll` 重合成，目标无杂音版本。

## 7. 这次接受不意味着什么 / Non-claims

`audio_accepted`（听感通过）**不等于**以下任一：

`audio_accepted` (listening pass) does **not** mean any of the following:

- 不等于 registry accepted（未创建/修改任何 micro-response registry JSON 或 asset identity / sha 资产身份）。
- 不等于 runtime-ready（全部 23 项 + 18 通过项仍 `runtime_ready=no`）。
- 不等于 playable-to-user（未接 runtime、未过 playback safety gate、未接 Unity/mixer/AEC/barge-in）。
- 不等于 product acceptance for anchors：4 个已听 anchors 即使本轮 `audio_accepted` 仍维持 `partial_heard_reference`（见 §8）。
- 不等于 final voice/engine 决策：本轮是 CV3 A1 单配置首轮证据，不是音色/参数/引擎的最终基准。

- Not registry accepted (no micro-response registry JSON or asset identity / sha created or modified).
- Not runtime-ready (all 23 items, including the 18 accepted, remain `runtime_ready=no`).
- Not playable-to-user (no runtime integration, no playback safety gate, no Unity/mixer/AEC/barge-in).
- Not product acceptance for anchors (the 4 heard anchors stay `partial_heard_reference` even when `audio_accepted` this round; see §8).
- Not a final voice/engine decision (this is one-config CV3 A1 first-round evidence, not a final timbre/param/engine benchmark).

## 8. anchors 与 silence 占位处理 / Anchors and Silence Placeholders

- 5 个已听 anchors：`MRX-CON-001 慢慢说`、`MRX-CON-002 我听着`、`MRX-REA-001 没关系`、`MRX-REA-002 不用急` 本轮 `audio_accepted`，但按 Doc 133 §2 边界仍维持 `partial_heard_reference`，不升级为完整产品接受；`MRX-PRE-001 我在` 本轮 `audio_rejected`，进入 reroll。
- 2 个 silence 占位：`MRX-SIL-001 [轻轻应一声]`、`MRX-SIL-002 [很轻的嗯]` 本轮**未合成**，维持 `requires_audio_design=yes`，仍不可播放。

## 9. Runtime 就绪规则 / Runtime Readiness Rule

本记录中全部项保持 `runtime_ready=no`。runtime readiness 仍需后续独立 WP 完成 asset identity（registry JSON + sha）、blocked asset policy、cooldown policy、registry governance、client contract、playback safety gate 与 Owner runtime 验收。

All items in this record remain `runtime_ready=no`. Runtime readiness still requires later independent WPs covering asset identity (registry JSON + sha), blocked asset policy, cooldown policy, registry governance, client contract, playback safety gates, and Owner runtime acceptance.

## 10. 推荐下一步 / Next Steps

1. **Reroll 5 条**（`WP-VOICE-OPC-05B-BATCH-01-REROLL`，本会话内执行）：对 5 个 `audio_rejected` 在 OPC 用 CV3 重合成（按 §6 各自策略 + 裁静音 + rms 校验），刷新试听页请 Owner 复听 5 条。
2. **18 条 `audio_accepted` 推进 registry / asset identity**（独立 WP + Owner kickoff）：为通过项建立 registry JSON + sha 资产身份，仍 `runtime_ready=no`。
3. 回收临时试听 HTTP 服务与 SSH 隧道（OPC `127.0.0.1:8088` + HIMO `18088`）。
4. `WP-VOICE-OPC-06-ASR-BENCHMARK-IMPLEMENT`（Owner 已同意推进）：安装 ASR 环境，跑 SenseVoiceSmall 识别 smoke/benchmark（合成/consent-only，无真人语音）。

## 11. 红线 / Redlines

本 repo 记录 WP 不改 `src/**`、`tests/**`、`public/**`、endpoint、route、WebSocket schema/message、`ClientMessage`、`ServerMessage`、`SessionRecord`、`session.payload`、`DuplexOrchestrator`、provider interface、`CosyVoiceTtsProvider`、artifact/audio route、Unity、playback、mixer、AEC、barge-in。

本 WP 不向 Git 提交任何音频/模型/二进制；音频实体留 OPC；不触 Walla WEM untracked report、Google Drive mirror、roadshow signal、HIMO 8891 restart。OPC 合成/试听属受控外部计算，产物留 `/data/joi-voice-lab/**`，不进 repo。

## 12. 参考 / References

- `Docs/133_JOI_Voice_Micro_Response_Batch_01_Owner_Text_Review_Record_zh.md`（文本层 `accepted_text` 来源）
- `Docs/132_JOI_Voice_OPC_Torch_ModelScope_Dependency_Plan_zh.md`（依赖锁定）
- `Docs/130_JOI_Voice_Micro_Response_Asset_Coverage_Matrix_zh.md`（矩阵）
- `Docs/128_JOI_Voice_Micro_Response_Owner_Actual_Listening_Result_Record_zh.md`（首轮 anchors 听感）
- `Docs/86_JOI_Voice_Micro_Response_Asset_Registry_DEC_zh.md`（registry DEC）
- `Docs/118_JOI_Voice_Micro_Response_Playback_Client_Visible_Audio_DEC_zh.md`（playback 边界 DEC-105）
- `tools/voice-lab/opc_env_status_20260529.md`（OPC 环境）
- `WORKING_ON.md` / `CHANGELOG.md`
