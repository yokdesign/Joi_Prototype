# Doc 153 — JOI 语音 Micro-Response 真实资产可听 audition 结果记录

# Doc 153 — JOI Voice Micro-Response Real-Asset Audible Audition Result Record

> 文档类型：operational audition 结果记录（docs-only，非 DEC，无代码实现）。
> Document type: operational audition result record (docs-only, not a DEC, no code implementation).

---

## 1. 标题 / Title

`WP-VOICE-MICRO-RESPONSE-REAL-ASSET-AUDIBLE-AUDITION`（Owner kickoff）。在 Doc 152 准备/阻塞记录之后，执行真实已评审 micro-response 资产的 dev-only 受控可听 audition 的**机械部分**：定位、按 sha 核验、经既有受治理 helper staging 到被 Git 忽略的本地 dev cache、产出安全播放 URL、并验证既有 dev HTTP 路由可服务该资产。

`WP-VOICE-MICRO-RESPONSE-REAL-ASSET-AUDIBLE-AUDITION` (Owner kickoff). Following the Doc 152 prep/blocker record, this executes the **mechanical part** of a dev-only controlled audible audition of a real reviewed micro-response asset: identify it, verify it by sha, stage it via the existing governed helper into the Git-ignored local dev cache, produce a safe playback URL, and verify the existing dev HTTP route can serve it.

---

## 2. 状态 / Status

COMPLETED（机械部分）/ Owner 试听结果 = PENDING。

COMPLETED (mechanical part) / Owner listening result = PENDING.

机械链路全程成功：真实已评审资产 `MRX-PRE-001`（我在。）经 OPC 窄路径取回、sha256 与 registry 记录**逐字节一致**、经既有受治理 staging helper 落入被 Git 忽略的 `artifacts/tts-audio/micro_response_dev/`、并由既有只读 dev 路由 `GET /audio/tts-audio/micro_response_dev/MRX-PRE-001.wav` 返回 `200 audio/wav`（有效 RIFF/WAVE，字节与 sha 与源一致）。但 Owner 针对**本次** dev-route audition 的亲耳试听结果未在本 WP 输入中给出，故记为 PENDING。

The mechanical chain succeeded end-to-end: the real reviewed asset `MRX-PRE-001` ("我在。") was fetched over a narrow OPC path, its sha256 matched the registry record **byte-for-byte**, it was staged via the existing governed staging helper into the Git-ignored `artifacts/tts-audio/micro_response_dev/`, and the existing read-only dev route `GET /audio/tts-audio/micro_response_dev/MRX-PRE-001.wav` returned `200 audio/wav` (valid RIFF/WAVE, bytes and sha matching the source). But the Owner's listening result for **this** dev-route audition was not provided in this WP input, so it is recorded as PENDING.

这是 dev-only 手动 audition。这不启用运行时播放。这不声明产品就绪。这不满足 DEC-111 覆盖 gate。未向 Git 提交任何音频/模型/二进制。除非 Owner 显式确认，否则 Owner 试听验收保持 pending。

This is dev-only manual audition. This does not enable runtime playback. This does not claim product readiness. This does not satisfy DEC-111 coverage gate. No audio/model/binary was committed to Git. Owner listening acceptance is pending unless explicitly confirmed.

---

## 3. 执行上下文 / Execution context

执行侧：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI，并对 OPC 4×4090 使用窄路径 SSH/scp 仅取回本次 audition 所需的单个已评审 `.wav`。不改 `src/**`/`tests/**`/`public/**`。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI, with a narrow-path SSH/scp to the OPC 4×4090 fetching only the single reviewed `.wav` needed for this audition. Changes no `src/**`/`tests/**`/`public/**`.

---

## 4. 基线 / Baseline

`684543d docs(voice): prepare micro-response real asset audible audition`（= `origin/main`，Doc 152 之后）。

`684543d docs(voice): prepare micro-response real asset audible audition` (= `origin/main`, after Doc 152).

---

## 5. 范围 / Scope

本 WP 仅完成真实资产可听 audition 的**机械部分**：资产定位 + sha 核验 + 受治理 staging + 安全播放描述符 + dev 路由验证 + Owner 试听记录准备。不做合成、不做推理、不做模型下载、不做运行时播放、不发 roadshow 信号、不重启 HIMO 8891、不广泛浏览 `/data/joi-voice-lab/**`。

This WP completes only the **mechanical part** of the real-asset audible audition: asset identification + sha verification + governed staging + safe playback descriptor + dev route verification + Owner-listening-record preparation. No synthesis, no inference, no model download, no runtime playback, no roadshow signal, no HIMO 8891 restart, no broad `/data/joi-voice-lab/**` browsing.

---

## 6. Owner kickoff / Owner kickoff

Owner 已显式 kickoff 本 WP，授权一次窄、受控的 dev-only 真实资产可听 audition 流程，并授权仅对当前治理文档/registry 证据已识别的、已评审/已保留/Owner-audition 候选 micro-response 资产做窄 OPC staging。未授权广泛 `/data` 浏览、模型下载、推理、新合成、OPC 服务变更、生产播放、roadshow 信号或 HIMO 8891 重启；未授权在 Owner 未显式试听确认前声明 Owner 验收。

The Owner explicitly kicked off this WP, authorizing a narrow, controlled dev-only real-asset audible audition flow, and authorizing narrow OPC staging only for an already reviewed / retained / Owner-audition candidate micro-response asset identified by current governance docs / registry evidence. It does not authorize broad `/data` browsing, model download, inference, new synthesis, OPC service mutation, production playback, roadshow signal, or HIMO 8891 restart; it does not authorize claiming Owner acceptance unless the Owner explicitly listens and confirms.

---

## 7. 资产证据来源 / Asset evidence source

`Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` 的 `MRX-PRE-001` 条目，及其来源文档 `Docs/133/134/135`（Doc 135 记录 Owner 从 instruct-gentle final20 候选中**选定** `joi_V1-002.wav` 为 canonical「我在。」终版）。该条目 `owner_listening_status = OWNER_AUDIO_ACCEPTED`、`text_label = 我在。`、`audio_sha256 = 050b78c3…`，且「我在」属本 WP 准许的五条 Owner 已听参考短语之一。这是唯一一条同时具备「已评审 + Owner 已听音频接受 + 可由 registry 证据证明的精确 sha 与精确 OPC 文件路径」的候选。

The `MRX-PRE-001` entry in `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json`, plus its source docs `Docs/133/134/135` (Doc 135 records the Owner **selecting** `joi_V1-002.wav` from the instruct-gentle final20 candidates as the canonical "我在。" final). The entry carries `owner_listening_status = OWNER_AUDIO_ACCEPTED`, `text_label = 我在。`, `audio_sha256 = 050b78c3…`, and "我在" is one of the five Owner-heard reference phrases this WP permits. This is the only candidate that simultaneously has a reviewed status, prior Owner audio acceptance, and a registry-provable exact sha and exact OPC file path.

---

## 8. 选定资产 / Selected asset(s)

| 字段 / Field | 值 / Value |
| --- | --- |
| registry id | `MRX-PRE-001` |
| phrase label | 我在。 / "我在。" |
| category | presence |
| sample rate | 24000 Hz, mono, IEEE float (`wav_float32`) |
| duration | ~760 ms |
| 来源 / provenance | CV3 instruct-gentle canonical final20（合成参考，非真人声）/ CV3 instruct-gentle canonical final20 (designed-synthetic reference, no real human voice) |
| registry 状态 / status | `registry_candidate`, `runtime_status=not_authorized`, `runtime_ready=no`, `client_visible=false` |

---

## 9. staging 过程 / Staging process

经既有受治理两段链完成，未旁路任何 gate：

Performed through the existing governed two-stage chain, bypassing no gate:

1. 仅经窄路径 SSH/scp 从 registry 记录的精确 OPC 文件路径（受保护区，redacted）取回**单个** `.wav` 至 HIMO `/tmp`（不拷目录、不递归 `find`、不列模型目录、不广泛浏览 `/data`）。/ Via a narrow SSH/scp from the exact registry-recorded OPC file path (protected area, redacted), fetch the **single** `.wav` to HIMO `/tmp` (no directory copy, no recursive `find`, no model-directory listing, no broad `/data` browse).
2. 经 `src/voice/microResponseReviewAssetStaging.ts`（metadata-only）以**净化后的安全元数据条目** + 显式 allowlist（known/approved/ownerAccepted/retained/reviewAuthorized 均含 `MRX-PRE-001`）做 review-asset staging → 返回 `staged`、`audioRead=false`、`audioCopied=false`。/ Via `src/voice/microResponseReviewAssetStaging.ts` (metadata-only) with a **sanitized safe-metadata entry** + explicit allowlists (known/approved/ownerAccepted/retained/reviewAuthorized all include `MRX-PRE-001`) → returns `staged`, `audioRead=false`, `audioCopied=false`.
3. 经 `src/voice/microResponseReviewAssetFileStaging.ts` 以 `/tmp` 源路径（非 `/data`、非仓内）+ 四 gate 字面量 `"true"` + dev/manual/operatorConfirmed 上下文做文件 staging → `copyFile` 落入被 Git 忽略的 `artifacts/tts-audio/micro_response_dev/MRX-PRE-001.wav`，返回 `staged`、`fileCopied=true`、`audioGenerated=false`、`runtimeTriggered=false`、`playbackStarted=false`、`sourcePathExposed=false`。/ Via `src/voice/microResponseReviewAssetFileStaging.ts` with the `/tmp` source path (non-`/data`, non-repo) + the four gates literal `"true"` + dev/manual/operatorConfirmed context → `copyFile` into the Git-ignored `artifacts/tts-audio/micro_response_dev/MRX-PRE-001.wav`, returning `staged`, `fileCopied=true`, `audioGenerated=false`, `runtimeTriggered=false`, `playbackStarted=false`, `sourcePathExposed=false`.

helper 自身红线印证：file-staging helper 拒绝任何 `/data`/`joi-voice-lab` 源路径（故必须先经 `/tmp` 中转），并要求 `.wav`、≤2 MB、非符号链接、目标在 staging root 内且不预先存在——本资产全部满足。

The helper's own redlines corroborate this: the file-staging helper refuses any `/data`/`joi-voice-lab` source path (hence the mandatory `/tmp` hop) and requires `.wav`, ≤2 MB, non-symlink, destination under the staging root and not pre-existing — all satisfied by this asset.

---

## 10. SHA / 字节证据 / SHA / byte evidence

| 项 / Item | 值 / Value |
| --- | --- |
| registry `audio_sha256` | `050b78c3f6a725e7e9f22e887d3d688c8082c9b87486c2045543ae026408ddc3` |
| `/tmp` 取回件 sha256 / fetched sha256 | `050b78c3f6a725e7e9f22e887d3d688c8082c9b87486c2045543ae026408ddc3` |
| staged 件 sha256 / staged sha256 | `050b78c3f6a725e7e9f22e887d3d688c8082c9b87486c2045543ae026408ddc3` |
| 一致性 / match | 三者逐字节一致；与 registry 记录一致 / all three byte-identical; matches the registry record |
| bytes | 73040 |
| 容器 / container | RIFF/WAVE，IEEE Float，mono 24000 Hz（`file` + 头 4/8-12 字节确认）/ RIFF/WAVE, IEEE Float, mono 24000 Hz (confirmed via `file` + header bytes 0-4 / 8-12) |

注：选定资产 sha `050b78c3…` 与 Doc 152 指出的本地同名 canned 文件 sha `abac2614…` **不同**——本 WP 取回的是 registry 记录的真实已评审资产，而非那条同名 smoke-safe 参考。

Note: the selected asset's sha `050b78c3…` **differs** from the local same-name canned file sha `abac2614…` flagged in Doc 152 — this WP fetched the real registry-recorded reviewed asset, not that same-name smoke-safe reference.

---

## 11. 安全播放描述符 / URL / Safe playback descriptor / URL

`/audio/tts-audio/micro_response_dev/MRX-PRE-001.wav`

由受治理 helper 产出的安全描述符：`stagedFileName=MRX-PRE-001.wav`、`routeKind=existing-tts-audio-transport`、`devOnly=true`、`manualOnly=true`、`clientVisibleAudio=true`、`runtimeTriggered=false`、`playbackStarted=false`、`audioGenerated=false`、`bytes=73040`。未记录原始源路径，未记录原始目标绝对路径（仅记安全 URL + 被忽略的 dev cache 目录名）。

The safe descriptor produced by the governed helper: `stagedFileName=MRX-PRE-001.wav`, `routeKind=existing-tts-audio-transport`, `devOnly=true`, `manualOnly=true`, `clientVisibleAudio=true`, `runtimeTriggered=false`, `playbackStarted=false`, `audioGenerated=false`, `bytes=73040`. No raw source path recorded, no raw destination absolute path recorded (only the safe URL + the ignored dev cache directory name).

---

## 12. HTTP 路由检查 / HTTP route check

已执行，未重启 HIMO 8891。在临时 `/tmp` harness 内以**既有路由代码** `handleAudioRequest`（`src/websocket/audioRoute.ts`，未改）于临时端口验证：`HEAD` → 200；`GET` → 200，`content-type=audio/wav`，`content-length=73040`，返回字节 73040、与 staged 件一致、sha 与 registry 一致，头部 `RIFF`/`WAVE` 有效。该验证复用既有只读路由代码，未触碰生产 HIMO 8891 运行时。

Performed, without restarting HIMO 8891. Verified in a temporary `/tmp` harness using the **existing route code** `handleAudioRequest` (`src/websocket/audioRoute.ts`, unchanged) on an ephemeral port: `HEAD` → 200; `GET` → 200, `content-type=audio/wav`, `content-length=73040`, served bytes 73040 matching the staged file, sha matching the registry, header `RIFF`/`WAVE` valid. This verification reuses the existing read-only route code and did not touch the production HIMO 8891 runtime.

---

## 13. Debug Console / 手动 review 就绪性 / Debug Console / manual review readiness

按 DEC-119（Doc 146）/ DEC-120（Doc 147），Debug Console 经 `<audio controls preload="none">`（无 autoplay）指向上述安全 URL，由 Owner **手动点击**播放，受双 gate `JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED` + `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED`（默认 off，字面量 `"true"`）控制。本 WP 不 autoplay、不 programmatic `play()`；人耳试听必须由 Owner 手动操作。

Per DEC-119 (Doc 146) / DEC-120 (Doc 147), the Debug Console points `<audio controls preload="none">` (no autoplay) at the safe URL above, with the Owner **clicking manually** to play, under the dual gate `JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED` + `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED` (default off, literal `"true"`). This WP performs no autoplay and no programmatic `play()`; the human-ear listening must be a manual Owner action.

Owner 手动 audition 指引 / Owner manual audition instruction：在 dev 环境置上述双 gate 为 `"true"`，于已运行的 dev 路由（或本 §12 同型的临时 dev serve）以浏览器打开 `/audio/tts-audio/micro_response_dev/MRX-PRE-001.wav` 或在 Debug Console 点击 `<audio controls>` 播放键，凭耳判定 pass/reject。注：该资产为 24 kHz mono IEEE-float WAV；个别浏览器对 float WAV 支持有限，若无声可改用支持 float WAV 的本地播放器（本 WP 不做转码，避免触碰音频生成红线）。

Owner manual audition instruction: in the dev environment set the dual gate above to `"true"`, then in a browser open `/audio/tts-audio/micro_response_dev/MRX-PRE-001.wav` on the already-running dev route (or a temporary dev serve of the same shape as §12) or click the `<audio controls>` play button in the Debug Console, and judge pass/reject by ear. Note: the asset is a 24 kHz mono IEEE-float WAV; some browsers have limited float-WAV support — if silent, use a local player that supports float WAV (this WP does no transcoding, to avoid touching the audio-generation redline).

---

## 14. Owner 试听结果 / Owner listening result

PENDING。本 WP 输入未包含 Owner 针对本次 dev-route audition 的显式亲耳试听确认，故不声明本次 audition 的 Owner 验收。registry 中 `MRX-PRE-001` 的 `OWNER_AUDIO_ACCEPTED` 是 Doc 135 选定时的**既往**音频接受证据（用于把该资产识别为已评审候选），并非对本次 audition 的验收。

PENDING. This WP input contains no explicit Owner-by-ear confirmation for this dev-route audition, so no Owner acceptance of this audition is claimed. The `OWNER_AUDIO_ACCEPTED` on `MRX-PRE-001` in the registry is **prior** audio-acceptance evidence from the Doc 135 selection (used to identify the asset as a reviewed candidate), not an acceptance of this audition.

---

## 15. 验收范围 / Acceptance scope

仅声明：单条已评审资产 `MRX-PRE-001` 的可听 audition **机械链路**（取回 + sha 核验 + 受治理 staging + 安全 URL + dev 路由 serve）已 COMPLETED。不声明该资产的本次 Owner 试听验收（PENDING），不声明任何其它资产，不声明产品级 micro-response 验收，不声明覆盖充分。

Claimed only: the audible-audition **mechanical chain** (fetch + sha verification + governed staging + safe URL + dev route serve) for the single reviewed asset `MRX-PRE-001` is COMPLETED. No Owner listening acceptance of this audition for that asset (PENDING), no other asset, no product-level micro-response acceptance, and no coverage sufficiency are claimed.

---

## 16. 仍待处理 / What remains pending

(a) Owner 对本次 dev-route audition 的亲耳试听判定（pass/reject）；(b) 其余 22 条 Batch 01 已评审资产的同型 audition（如需要）；(c) DEC-111 覆盖充分性（仍 active，未解）；(d) 任何运行时播放授权（仍需独立的运行时播放 DEC + S5 AEC/DEC-117 + 覆盖/DEC-111）。

(a) The Owner's by-ear verdict (pass/reject) for this dev-route audition; (b) the same-shape audition of the remaining 22 reviewed Batch 01 assets (if needed); (c) DEC-111 coverage sufficiency (still active, unresolved); (d) any runtime playback authorization (still requires a separate runtime-playback DEC + S5 AEC/DEC-117 + coverage/DEC-111).

---

## 17. 非声明 / Non-claims

这是 dev-only 手动 audition。这不启用运行时播放。这不声明产品就绪。这不满足 DEC-111 覆盖 gate。未向 Git 提交任何音频/模型/二进制。除非 Owner 显式确认，否则 Owner 试听验收保持 pending。audition 机械就绪 ≠ Owner 已验收；安全 URL ≠ autoplay；安全 URL ≠ 运行时触发；未做 autoplay/programmatic/runtime-triggered 播放；未做合成/推理/模型下载/OPC 服务变更/roadshow 信号。

This is dev-only manual audition. This does not enable runtime playback. This does not claim product readiness. This does not satisfy DEC-111 coverage gate. No audio/model/binary was committed to Git. Owner listening acceptance is pending unless explicitly confirmed. Mechanical audition readiness ≠ Owner acceptance; a safe URL ≠ autoplay; a safe URL ≠ runtime trigger; no autoplay/programmatic/runtime-triggered playback; no synthesis/inference/model download/OPC service mutation/roadshow signal.

---

## 18. 清理 / Cleanup

临时 `/tmp` 取回件（单个 `.wav`）、临时 staging/路由验证 harness、临时日志均已删除；staged 资产保留在被 Git 忽略的本地 dev cache `artifacts/tts-audio/micro_response_dev/MRX-PRE-001.wav`（`artifacts/` gitignore，`git status --ignored` 显示为 `!!`，未 tracked/staged）。`dist/` 为被忽略的本地构建。

The temporary `/tmp` fetched file (single `.wav`), the temporary staging/route-verification harness, and temporary logs were all deleted; the staged asset remains in the Git-ignored local dev cache `artifacts/tts-audio/micro_response_dev/MRX-PRE-001.wav` (`artifacts/` gitignored, shown as `!!` by `git status --ignored`, not tracked/staged). `dist/` is an ignored local build.

---

## 19. Redlines / 红线

未重启 HIMO 8891；未发 roadshow 信号；未安装依赖；未下载模型；未运行推理；未生成新音频；未调用 CosyVoice/TTS 合成；未改 `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider 接口/`DuplexOrchestrator`/`turnController`；未改 DEC-105/111/117/119/120 边界；未提交音频/模型/二进制；未触 Walla WEM；未改 Google Drive mirror；未广泛浏览 `/data/joi-voice-lab/**`（仅取回 registry 证据指明的单个精确 `.wav`）；未暴露原始源路径。

Did not restart HIMO 8891; sent no roadshow signal; installed no dependency; downloaded no model; ran no inference; generated no new audio; called no CosyVoice/TTS synthesis; changed no `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider interface/`DuplexOrchestrator`/`turnController`; changed no DEC-105/111/117/119/120 boundary; committed no audio/model/binary; did not touch Walla WEM; did not edit the Google Drive mirror; did not browse `/data/joi-voice-lab/**` broadly (fetched only the single exact `.wav` indicated by registry evidence); exposed no raw source path.

---

## 20. 下一步建议 WP / Next recommended WP

`WP-VOICE-MICRO-RESPONSE-REAL-ASSET-OWNER-LISTEN-VERDICT-RECORD`（Owner 亲耳试听本资产后记录 per-asset pass/reject 判定），或在 Owner 确认需要更多资产时 `WP-VOICE-MICRO-RESPONSE-REVIEWED-BATCH-AUDITION-EXPANSION`（同型 audition 扩展到其余已评审资产）。运行时播放仍受 DEC-111 覆盖 gate + 运行时播放 DEC + S5 AEC/DEC-117 约束，不在本线内。

`WP-VOICE-MICRO-RESPONSE-REAL-ASSET-OWNER-LISTEN-VERDICT-RECORD` (record the per-asset pass/reject verdict after the Owner listens to this asset by ear), or, if the Owner confirms more assets are needed, `WP-VOICE-MICRO-RESPONSE-REVIEWED-BATCH-AUDITION-EXPANSION` (extend the same-shape audition to the remaining reviewed assets). Runtime playback remains gated by DEC-111 coverage + a runtime-playback DEC + S5 AEC/DEC-117, out of this track.

---

## 21. 参考 / References

- `Docs/152_JOI_Voice_Micro_Response_Real_Asset_Audible_Audition_Record_zh.md`（本 WP 的准备/阻塞前置记录）。
- `Docs/146_JOI_Voice_Client_Visible_Audio_Contract_DEC_zh.md`（DEC-119，client-visible 音频契约）；`Docs/147_*`（DEC-120，受控 dev-only 可听 smoke，serve 机制已证明）。
- `Docs/144_JOI_Voice_S5_Self_Audio_Avoidance_Readiness_DEC_zh.md`（DEC-117，AEC-free 安全包络）。
- `Docs/135_JOI_Voice_OPC05_Batch01_Reroll_And_PRE001_Selection_Final_Listening_Record_zh.md`（MRX-PRE-001 我在。 选定 + sha `050b78c3…`）；`Docs/133/134`（Batch 01 文本/合成/试听）。
- `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json`（`MRX-PRE-001` 条目）；DEC-111（覆盖不足，仍 active）。
- `src/voice/microResponseReviewAssetStaging.ts` / `src/voice/microResponseReviewAssetFileStaging.ts`（既有受治理 staging helper）；`src/websocket/audioRoute.ts`（既有只读音频路由）。
- 基线 `684543d`。

- `Docs/152_JOI_Voice_Micro_Response_Real_Asset_Audible_Audition_Record_zh.md` (this WP's prep/blocker predecessor record).
- `Docs/146_JOI_Voice_Client_Visible_Audio_Contract_DEC_zh.md` (DEC-119, client-visible audio contract); `Docs/147_*` (DEC-120, controlled dev-only audible smoke; serve mechanism proven).
- `Docs/144_JOI_Voice_S5_Self_Audio_Avoidance_Readiness_DEC_zh.md` (DEC-117, AEC-free safe envelope).
- `Docs/135_JOI_Voice_OPC05_Batch01_Reroll_And_PRE001_Selection_Final_Listening_Record_zh.md` (MRX-PRE-001 "我在。" selection + sha `050b78c3…`); `Docs/133/134` (Batch 01 text/synthesis/listening).
- `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` (`MRX-PRE-001` entry); DEC-111 (coverage insufficient, still active).
- `src/voice/microResponseReviewAssetStaging.ts` / `src/voice/microResponseReviewAssetFileStaging.ts` (existing governed staging helpers); `src/websocket/audioRoute.ts` (existing read-only audio route).
- Baseline `684543d`.
