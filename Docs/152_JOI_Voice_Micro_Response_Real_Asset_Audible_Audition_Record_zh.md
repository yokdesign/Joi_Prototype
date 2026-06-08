# Doc 152 — JOI 语音 Micro-Response 真实资产可听 audition 准备 / 阻塞记录

# Doc 152 — JOI Voice Micro-Response Real-Asset Audible Audition Prep / Blocker Record

> 文档类型：operational 准备 / 阻塞记录（docs-only，非 DEC，无代码实现）。
> Document type: operational prep / blocker record (docs-only, not a DEC, no code implementation).

---

## 1. 标题 / Title

WP-VOICE-MICRO-RESPONSE-REAL-ASSET-AUDIBLE-AUDITION-PREP-OR-SMOKE（`STAGE-VOICE-REALTIME-INTERACTION-HARDENING-PACKAGE` sub-WP 4）。

为真实已评审 micro-response 资产准备一次 dev-only 手动可听 audition，或在真实资产不可得时明确记录阻塞。

Prepare a dev-only manual audible audition for the real reviewed micro-response assets, or explicitly record the blocker when the real assets are unavailable.

---

## 2. 状态 / Status

PARTIAL（部分完成）。

audition **路径**已就绪（DEC-119 client-visible 音频契约 + Debug Console `<audio controls preload="none">`，双 gate default-off，机制已由 DEC-120 / Doc 147 证明）。但真实已评审 micro-response 资产**本地不可得**：23 条 Batch 01 已评审资产仅存于 OPC `/data/joi-voice-lab/**`（本 stage 禁止浏览/拷贝），且 DEC-111 称覆盖仍不足。因此真实资产的**人耳 audition** 记为 PENDING / BLOCKED——不伪造、不本 WP 合成。

The audition **path** is ready (the DEC-119 client-visible audio contract + Debug Console `<audio controls preload="none">`, dual-gated default-off, mechanism already proven by DEC-120 / Doc 147). But the real reviewed micro-response assets are **not locally available**: the 23 reviewed Batch 01 assets live only on OPC `/data/joi-voice-lab/**` (browsing/copying forbidden this stage), and DEC-111 says coverage remains insufficient. Therefore the **human-ear audition** of the real assets is recorded as PENDING / BLOCKED — not faked, not synthesized in this WP.

---

## 3. 执行上下文 / Execution context

执行侧：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI。docs-only；不改 `src/**`/`tests/**`/`public/**`。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI. Docs-only; changes no `src/**`/`tests/**`/`public/**`.

---

## 4. 基线 / Baseline

`49f9472 feat(voice): add no-self-trigger policy helper`（= `origin/main`，sub-WP 3 之后）。

`49f9472 feat(voice): add no-self-trigger policy helper` (= `origin/main`, after sub-WP 3).

---

## 5. audition 路径就绪性 / Audition path readiness

DEC-119（Doc 146）裁定 client-visible 音频契约 = 既有 HTTP artifact 路由 `GET/HEAD /audio/tts-audio/<sessionId>/<filename>`（`src/websocket/audioRoute.ts`，只读，仅服务 `artifacts/tts-audio/` 下 `.wav/.mp3/.opus`）+ Debug Console `<audio controls preload="none">`（无 autoplay），受双 gate `JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED` + `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED`（默认 off，字面量 `"true"`）控制。DEC-120 / Doc 147 已用受控 smoke 证明该 serve 路径正确（GET 200 `audio/wav`、HEAD 200、路径穿越 400、非音频扩展 400、缺失 404）。

DEC-119 (Doc 146) adjudicated the client-visible audio contract = the existing HTTP artifact route `GET/HEAD /audio/tts-audio/<sessionId>/<filename>` (`src/websocket/audioRoute.ts`, read-only, serving only `.wav/.mp3/.opus` under `artifacts/tts-audio/`) + the Debug Console `<audio controls preload="none">` (no autoplay), under the dual gate `JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED` + `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED` (default off, literal `"true"`). DEC-120 / Doc 147 already proved that serve path with a controlled smoke (GET 200 `audio/wav`, HEAD 200, path traversal 400, non-audio extension 400, missing 404).

结论：**audition 路径已就绪**，缺的不是契约或机制，而是 (a) 本地可得的真实已评审资产 与 (b) Owner 亲耳试听。

Conclusion: **the audition path is ready**; what is missing is not the contract or the mechanism, but (a) a locally-available real reviewed asset and (b) the Owner listening by ear.

---

## 6. 资产现实（关键诚实判定）/ Asset reality (key honest finding)

### 6.1 真实已评审 Batch 01 资产仅在 OPC / The real reviewed Batch 01 assets are OPC-only

`Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` 的 23 条已评审条目均为：`local_audio_path = /data/joi-voice-lab/...`、`audio_storage_policy = opc_local_only_no_git_binary`、`runtime_status = not_authorized`、`runtime_ready = no`、`registry_status = registry_candidate`。即真实已评审音频字节只存在于 OPC `/data/joi-voice-lab/**`，本 stage 红线禁止浏览/拷贝该目录。

All 23 reviewed entries in `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` carry `local_audio_path = /data/joi-voice-lab/...`, `audio_storage_policy = opc_local_only_no_git_binary`, `runtime_status = not_authorized`, `runtime_ready = no`, `registry_status = registry_candidate`. That is, the real reviewed audio bytes exist only on OPC `/data/joi-voice-lab/**`, and this stage's redline forbids browsing/copying that directory.

### 6.2 本地同名文件并非已评审资产（sha 不符）/ A local same-name file is NOT the reviewed asset (sha mismatch)

本地存在 `artifacts/tts-audio/canned/joi_V1-002.wav`（36558 bytes，有效 RIFF/WAVE）。但其 sha256 起始 `abac2614…` 与 registry 记录的已评审 MRX-PRE-001 资产 sha256 `050b78c3…`（该资产在 OPC）**不一致**。故本地文件是一个**同名 smoke-safe 参考**（与 Doc 147 的定性一致），**不是** Owner 已评审的 MRX-PRE-001 资产；用它做 audition 会误导，故**不**以它冒充真实已评审资产。`artifacts/` 本身 gitignore（无 Git 二进制）。

A local `artifacts/tts-audio/canned/joi_V1-002.wav` exists (36558 bytes, valid RIFF/WAVE). But its sha256 prefix `abac2614…` does **not** match the registry-recorded reviewed MRX-PRE-001 asset sha256 `050b78c3…` (which is on OPC). So the local file is a **same-name smoke-safe reference** (consistent with Doc 147's characterization), **not** the Owner-reviewed MRX-PRE-001 asset; auditing it would mislead, so it is **not** passed off as the real reviewed asset. `artifacts/` itself is gitignored (no Git binary).

### 6.3 覆盖仍不足 / Coverage still insufficient

DEC-111 明示 micro-response 覆盖仍不足；本记录不声明覆盖充分、不声明产品验收。

DEC-111 explicitly states micro-response coverage is still insufficient; this record claims no sufficient coverage and no product acceptance.

---

## 7. 为未来授权 audition 准备的流程 / Prepared procedure for a future authorized audition

待 Owner 显式授权（OPC 资产 staging + 人耳试听）后，可按下列既有受控路径执行（本 WP 不执行）：

After explicit Owner authorization (OPC asset staging + human listening), the following existing controlled path can be executed (NOT executed in this WP):

1. 经既有受治理 staging 把一条已评审资产（按 sha 核对 = registry 记录）从 OPC 取到 HIMO 的 `artifacts/tts-audio/<session>/<file>.wav`（dev-only，不入 Git，不改契约代码）。/ Via the existing governed staging, bring one reviewed asset (sha-verified against the registry) from OPC into HIMO's `artifacts/tts-audio/<session>/<file>.wav` (dev-only, not committed to Git, no contract-code change).
2. 在 dev 环境置双 gate 为字面量 `"true"`（`JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED` + `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED`）。/ In the dev environment set both gates to the literal `"true"`.
3. Debug Console 中通过 `<audio controls preload="none">` 指向 `/audio/tts-audio/<session>/<file>.wav`，由 Owner **手动点击**播放（无 autoplay、无 programmatic play、无 runtime-triggered 播放）。/ In the Debug Console point `<audio controls preload="none">` at `/audio/tts-audio/<session>/<file>.wav` and have the Owner **manually click** to play (no autoplay, no programmatic play, no runtime-triggered playback).
4. Owner 试听后记录 per-asset 主观判定（pass / reroll / reject）；在 Owner 亲耳确认前，audition 结果保持 PENDING。/ After the Owner listens, record the per-asset subjective verdict (pass / reroll / reject); until the Owner confirms by ear, the audition result stays PENDING.

该姿态满足 DEC-117 AEC-free 安全包络：静态资产手动播放、无 live mic 环路、无 overlap、串行、dev-only、双 gate、手动。

This posture satisfies the DEC-117 AEC-free safe envelope: a static asset played manually, no live-mic loop, no overlap, serialized, dev-only, dual-gated, manual.

---

## 8. 人耳 audition 判定 / Human-ear audition verdict

PENDING / BLOCKED（本 stage）。真实已评审资产本地不可得（仅 OPC，禁触）+ Owner 亲耳试听属感官判断（不可由 AI 代为声明）。不伪造通过、不本 WP 合成新资产。

PENDING / BLOCKED (this stage). The real reviewed assets are not locally available (OPC-only, forbidden to touch) + the Owner listening by ear is sensory judgement (cannot be claimed on the Owner's behalf by AI). No fabricated pass; no new assets synthesized in this WP.

---

## 9. 非声明 / Non-claims

这不是产品验收；不是运行时播放就绪；不是覆盖充分（DEC-111 称仍不足）；不是 roadshow 就绪；本地同名 canned 文件不是已评审资产；audition 路径就绪 ≠ 已 audition；未启用运行时播放;未做 autoplay / programmatic / runtime-triggered 播放。

This is not product acceptance; not runtime-playback readiness; not sufficient coverage (DEC-111 says still insufficient); not roadshow readiness; the local same-name canned file is not the reviewed asset; an audition path being ready ≠ an audition having happened; no runtime playback enabled; no autoplay / programmatic / runtime-triggered playback.

---

## 10. Redlines / 红线

未做 runtime-triggered 播放 / autoplay / programmatic play / production default-on；未经授权未做 OPC/TTS 合成；未浏览/拷贝 `/data/joi-voice-lab/**`；未提交音频/模型/二进制；未改 `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider 接口/`DuplexOrchestrator`/`turnController`；未改 DEC-105/111/117/119/120 边界；未声明覆盖充分；未重启 HIMO 8891；未发 roadshow 信号；未触碰 Walla WEM；未改 Google Drive mirror。

No runtime-triggered playback / autoplay / programmatic play / production default-on; no unauthorized OPC/TTS synthesis; did not browse/copy `/data/joi-voice-lab/**`; committed no audio/model/binary; changed no `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider interface/`DuplexOrchestrator`/`turnController`; changed no DEC-105/111/117/119/120 boundary; claimed no sufficient coverage; did not restart HIMO 8891; sent no roadshow signal; did not touch Walla WEM; did not edit the Google Drive mirror.

---

## 11. 下一步建议 WP / Next recommended WP

`WP-VOICE-MICRO-RESPONSE-REAL-ASSET-AUDIBLE-AUDITION`（Owner kickoff + OPC 资产 staging 授权 + Owner 亲耳试听），按 §7 流程执行。

`WP-VOICE-MICRO-RESPONSE-REAL-ASSET-AUDIBLE-AUDITION` (Owner kickoff + OPC asset-staging authorization + Owner listening by ear), executed per the §7 procedure.

---

## 12. 参考 / References

- `Docs/146_JOI_Voice_Client_Visible_Audio_Contract_DEC_zh.md`（DEC-119，client-visible 音频契约）。
- `Docs/147_JOI_Voice_Micro_Response_Controlled_Dev_Only_Audible_Smoke_DEC_zh.md`（DEC-120，受控 dev-only 可听 smoke，serve 机制已证明）。
- `Docs/144_JOI_Voice_S5_Self_Audio_Avoidance_Readiness_DEC_zh.md`（DEC-117，AEC-free 安全包络）。
- `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json`（23 条已评审条目,OPC-only）；`Docs/135_*`（MRX-PRE-001 我在。 选定 + 来源分歧）；DEC-111（覆盖不足）。
- 基线 `49f9472`。

- `Docs/146_JOI_Voice_Client_Visible_Audio_Contract_DEC_zh.md` (DEC-119, client-visible audio contract).
- `Docs/147_JOI_Voice_Micro_Response_Controlled_Dev_Only_Audible_Smoke_DEC_zh.md` (DEC-120, controlled dev-only audible smoke; serve mechanism proven).
- `Docs/144_JOI_Voice_S5_Self_Audio_Avoidance_Readiness_DEC_zh.md` (DEC-117, AEC-free safe envelope).
- `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` (23 reviewed entries, OPC-only); `Docs/135_*` (MRX-PRE-001 "我在。" selection + provenance divergence); DEC-111 (coverage insufficient).
- Baseline `49f9472`.
