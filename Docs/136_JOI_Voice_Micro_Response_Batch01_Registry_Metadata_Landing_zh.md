# Doc 136 - JOI Voice Micro-response Batch 01 Registry Metadata Landing / JOI 语音微回应 Batch 01 Registry 元数据落地

Status: Operational - Metadata-only registry landing under DEC-081 - Non-DEC - Docs-only - No Git audio binary
状态：Operational - DEC-081 下的 metadata-only registry 落地 - 非 DEC - docs-only - 不入 Git 音频

WP: `WP-VOICE-OPC-05C-BATCH-01-REGISTRY-METADATA-IMPLEMENT`
Baseline: `701796b docs(voice): record OPC-05 Batch 01 reroll + 我在 selection final listening (WP-VOICE-OPC-05B)`
Execution side: Opus -> HIMO-KL-JOI
Date: 2026-06-07（UTC+8）
Repo: `/home/agent/Joi_Prototype`
Decision class: metadata-only registry landing under existing DEC-081; NOT a new DEC; NOT runtime acceptance; NOT playback authorization
Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`

## 1. 目的 / Purpose

把 Batch 01 已 `audio_accepted` 的 23 条微回应资产，按 DEC-081 §8 的 metadata 契约落成一个 metadata-only registry 文件，供未来 provider / 选择 / playback WP 引用。本 WP 不实现 runtime，不播放，不入 Git 音频。

This WP lands the 23 `audio_accepted` Batch 01 micro-response assets into a metadata-only registry file following the DEC-081 §8 metadata contract, for reference by future provider / selection / playback WPs. It implements no runtime, plays nothing, and commits no audio to Git.

## 2. 授权依据 / Authorization Basis

- **DEC-081**（Doc 86）授权 metadata-only micro-response asset registry，并在 §15 明确后续 `08E` 类 implement WP 可落地 text-only metadata（`runtime_status=not_authorized`，音频留 OPC）。本 WP 即该类落地的 Batch 01 实例，**无需新 DEC**。
- **DEC-111**（Doc 129）为 Batch 01 的覆盖计划来源。
- 路径 `Docs/Voice_Assets/` 非冻结（不命中 gate 的 `Docs/00_*`~`Docs/26_*`），**无需 frozen-exception**。

- **DEC-081** (Doc 86) authorizes a metadata-only micro-response asset registry, and §15 explicitly allows a follow-up `08E`-class implement WP to land text-only metadata (`runtime_status=not_authorized`, audio stays on OPC). This WP is the Batch 01 instance of that landing; **no new DEC is required**.
- **DEC-111** (Doc 129) is the coverage-plan source for Batch 01.
- Path `Docs/Voice_Assets/` is non-frozen (does not match the gate's `Docs/00_*`~`Docs/26_*`), so **no frozen-exception is needed**.

## 3. 产出 / Output

新增 `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json`（version 1.0.0），含 23 条 entries，每条按 DEC-081 §8 契约携带：`registry_id`/`matrix_id`/`asset_id`/`text_label`/`language`/`category`/`duration_ms`/`sample_rate`/`channels`/`audio_format`/`audio_sha256`/`local_audio_path`（OPC）/`provider`/`generation_route`/`owner_listening_status`/`registry_status`/`registry_tier`/`runtime_status`/`runtime_ready`/`semantic_commitment`/`intimacy_level`/`self_echo_risk`/`safety_label`/`allowed_contexts`/`suppression_contexts`/`recommended_gain_db`/`ducking_policy`/`audio_storage_policy`/`runtime_enabled`/`client_visible`/`registry_dec`/`coverage_dec`/`notes`。

Adds `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` (version 1.0.0) with 23 entries, each carrying the DEC-081 §8 contract fields (listed above).

全部 entries：`runtime_enabled=false`、`client_visible=false`、`runtime_status=not_authorized`、`runtime_ready=no`、`audio_storage_policy=opc_local_only_no_git_binary`。

All entries: `runtime_enabled=false`, `client_visible=false`, `runtime_status=not_authorized`, `runtime_ready=no`, `audio_storage_policy=opc_local_only_no_git_binary`.

## 4. 引擎与来源差异 / Engine and Provenance Divergence

22/23 条来自 A1 CosyVoice3 zero-shot（固定 "helpful assistant" 前缀、仅 speed）。`MRX-PRE-001 我在。` 是唯一来自 CV3 instruct-gentle final20 路线的条目（A1 路线对该亲密在场语三轮失败后由 Owner 选定），其文本含句号、源文件为 float32、provenance 与其余 22 条不同——registry 如实登记，不笼统标为同批同源（见 Doc 135）。

22 of 23 entries come from A1 CosyVoice3 zero-shot (fixed "helpful assistant" prefix, speed-only). `MRX-PRE-001 我在。` is the only entry from the CV3 instruct-gentle final20 route (Owner-selected after the A1 route failed three rounds for this intimate presence phrase); its text has a period, its source is float32, and its provenance differs from the other 22 — recorded honestly rather than as same-batch A1 (see Doc 135).

## 5. 与 v0 的去重 / Dedupe vs v0

Batch 01 是 DEC-111 结构化覆盖集，与早期临时的 08C/08C-R2 `micro_response_asset_registry.v0.json` 分离。部分文本与 v0 重叠（`我在。`/`我听着`/`你说`/`好`/`嗯`）；batch01 与 v0 之间的去重/取舍**推迟到未来 runtime-selection WP**，并以 `registry_id` 区分，不做静默文本合并（DEC-081 §13 规则 4/5）。

Batch 01 is the DEC-111 structured coverage set, separate from the earlier ad-hoc 08C/08C-R2 `micro_response_asset_registry.v0.json`. Some texts overlap v0 (`我在。`/`我听着`/`你说`/`好`/`嗯`); dedupe/selection between batch01 and v0 is **deferred to a future runtime-selection WP** and resolved by `registry_id`, not silent text matching (DEC-081 §13 rules 4/5).

## 6. 非声明 / Non-claims

- 不等于 runtime-readable（无 loader 消费本文件）。
- 不等于 runtime 接受（全部 `runtime_status=not_authorized` / `runtime_ready=no`）。
- 不等于可播放给用户（未授权 playback / mixer / ducking / AEC / no-self-trigger / client-visible event）。
- 4 个 anchors 仍 `partial_heard_reference`；2 个 silence 占位 `requires_audio_design=yes`，刻意不入本 registry。
- 推进 runtime 须未来 provider / mixer / AEC / client-contract DEC（DEC-081 §15）。

- Not runtime-readable (no loader consumes this file).
- Not runtime-accepted (all `runtime_status=not_authorized` / `runtime_ready=no`).
- Not playable-to-user (no playback / mixer / ducking / AEC / no-self-trigger / client-visible event authorized).
- The 4 anchors stay `partial_heard_reference`; the 2 silence placeholders stay `requires_audio_design=yes` and are intentionally absent.
- Runtime promotion requires future provider / mixer / AEC / client-contract DECs (DEC-081 §15).

## 7. 红线 / Redlines

本 WP 不改 `src/**`、`tests/**`、`public/**`、endpoint、route、WebSocket schema/message、`ClientMessage`、`ServerMessage`、`SessionRecord`、`session.payload`、`DuplexOrchestrator`、provider interface、`CosyVoiceTtsProvider`、artifact/audio route、Unity、playback、mixer、AEC、barge-in；不向 Git 提交任何音频/模型/二进制；不改冻结 `Docs/00_*`~`Docs/26_*` 或任何已生效 DEC 语义；不触 OPC 服务/`/data/joi-voice-lab/**` 变更（只读取已存在资产的指标）、Walla WEM、Google Drive mirror、roadshow signal、HIMO 8891 restart。

## 8. 推荐下一步 / Next Steps

1. `WP-VOICE-OPC-06-ASR-BENCHMARK-IMPLEMENT`（Owner 已同意）：OPC 安装 ASR 环境，跑 SenseVoiceSmall 识别 smoke/benchmark（合成/consent-only，无真人语音）。
2. 后续（需各自 Owner kickoff / DEC）：micro-response provider 接口、mixer/ducking、AEC/no-self-trigger、client contract、playback safety gate；以及 batch01↔v0 去重的 runtime-selection WP。

## 9. 参考 / References

- `Docs/86_JOI_Voice_Micro_Response_Asset_Registry_DEC_zh.md`（DEC-081）
- `Docs/87_JOI_Voice_Micro_Response_Metadata_Registry_Landing_zh.md`（v0 landing）
- `Docs/Voice_Assets/micro_response_asset_registry.v0.json`（v0 legacy）
- `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json`（本 WP 产出）
- `Docs/133` / `Docs/134` / `Docs/135`（Batch 01 文本/合成/听感链）
- `Docs/129`（DEC-111 覆盖计划）/ `Docs/130`（覆盖矩阵）
- `WORKING_ON.md` / `CHANGELOG.md`
