# Doc 170 — JOI 语音 Micro-Response Batch 02 Reroll 音频生成记录（RR-PRE-004-B）

# Doc 170 — JOI Voice Micro-Response Batch 02 Reroll Audio Generation Record (RR-PRE-004-B)

> 文档类型：dev-only 生成实现记录。结果 = COMPLETED：经 SSH 隧道调用 canonical CosyVoice3，对 Owner 选定的单条 reroll 文本 `我没走，就在这儿` 生成 3 个同文本 attempt，音频全部留在 Git 之外，待 Owner 再次审听。
> Document type: dev-only generation implementation record. Result = COMPLETED: via an SSH tunnel to the canonical CosyVoice3, generated 3 same-text attempts for the single Owner-selected reroll text `我没走，就在这儿`, with all audio kept outside Git, pending a fresh Owner audition.

This is a dev-only generation implementation record.

这是一份 dev-only 生成实现记录。

---

## 1. 标题 / Title

`WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-AUDIO-GENERATION-PLAN-OR-KICKOFF`。依 DEC-125（`Docs/168`）+ `Docs/169`（执行 Option B 文本优先），为 Owner 选定的单条 reroll 文本 `RR-PRE-004-B` = `我没走，就在这儿`（`MRX-PRE-004` 的替换文本）生成音频。**结果：1 条文本、3 个同文本 attempt 全部生成成功，均 24000 Hz mono RIFF/WAVE（PCM16），存于 Git-ignored 产物路径，待 Owner 再次审听。**

`WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-AUDIO-GENERATION-PLAN-OR-KICKOFF`. Per DEC-125 (`Docs/168`) + `Docs/169` (executing Option B, text-first), generate audio for the single Owner-selected reroll text `RR-PRE-004-B` = `我没走，就在这儿` (the replacement text for `MRX-PRE-004`). **Result: 1 text, 3 same-text attempts all generated successfully, all 24000 Hz mono RIFF/WAVE (PCM16), stored in a Git-ignored artifact path, pending a fresh Owner audition.**

---

## 2. 状态 / Status

COMPLETED（dev-only 生成）。1 条 reroll 文本，3 个同文本 attempt 全部生成为有效 RIFF/WAVE 音频，逐个记 sha256 / bytes / sample_rate / duration。全部 `audition_status=pending`、`registry_status=not_promoted`、`runtime_ready=no`。

COMPLETED (dev-only generation). 1 reroll text, 3 same-text attempts, all generated into valid RIFF/WAVE audio, each with sha256 / bytes / sample_rate / duration recorded. All are `audition_status=pending`, `registry_status=not_promoted`, `runtime_ready=no`.

This generated audio outside Git. This does not mutate registry metadata. This does not create `audition_pass`. This does not enable runtime playback. This does not satisfy DEC-111. The reroll audio remains Owner-audition pending. No audio/model/binary was committed to Git.

本次在 Git 之外生成音频。这不改动 registry 元数据。这不创建 `audition_pass`。这不启用运行时播放。这不满足 DEC-111。本次 reroll 音频仍待 Owner 审听。没有音频/模型/二进制被提交进 Git。

---

## 3. 执行上下文 / Execution context

执行侧：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI；repo `/home/agent/Joi_Prototype`。canonical CosyVoice3 在独立 OPC 主机（4×4090，`127.0.0.1:8897` localhost-only 绑定），HIMO 经临时 SSH 隧道 `本地18899 → OPC8897` 调用（OPC SSH 端口 `61268`，非 22）。未广泛浏览 `/data/joi-voice-lab/**`，未重启 HIMO 8891，未发 roadshow 信号。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI; repo `/home/agent/Joi_Prototype`. The canonical CosyVoice3 runs on a separate OPC host (4×4090, bound localhost-only at `127.0.0.1:8897`), reached by HIMO over a temporary SSH tunnel `local 18899 → OPC 8897` (OPC SSH port `61268`, not 22). No broad browsing of `/data/joi-voice-lab/**`; no HIMO 8891 restart; no roadshow signal.

---

## 4. 基线 / Baseline

`dacd9a9 docs(voice): prepare batch 02 reroll text options`（= `origin/main`），对应 `Docs/169`（执行 DEC-125 的 reroll 文本选项准备）。

`dacd9a9 docs(voice): prepare batch 02 reroll text options` (= `origin/main`), corresponding to `Docs/169` (reroll text options prep executing DEC-125).

---

## 5. Owner kickoff / Owner 启动

Owner 在审阅 `Docs/169` 的 5 条候选后选定 **Option B：`我没走，就在这儿`** 作为 `MRX-PRE-004` 的 reroll 文本，并显式 kickoff 进入本生成 WP。Owner 给出边界：仅针对这一条 reroll 文本生成音频；使用 canonical CosyVoice3；不生成其它候选；不改 registry；不创建 `audition_pass`；不启用 runtime playback；不声明 DEC-111 gate 满足；不提交音频/模型/二进制；生成后仍需 Owner 再次听审，pass 后才能进入后续 registry promotion / coverage gate recalculation。本 WP 严格遵守，未越界。

After reviewing the 5 candidates in `Docs/169`, the Owner selected **Option B: `我没走，就在这儿`** as the reroll text for `MRX-PRE-004` and explicitly kicked off this generation WP. The Owner set boundaries: generate audio only for this one reroll text; use the canonical CosyVoice3; generate no other candidate; change no registry; create no `audition_pass`; enable no runtime playback; claim no DEC-111 gate satisfaction; commit no audio/model/binary; the generated audio still requires a fresh Owner audition, and only a pass may proceed to registry promotion / coverage gate recalculation. This WP adhered strictly and did not overstep.

Owner 文本属性建议（记录用，不改 registry）：category `presence`，intensity `medium-low` 或 `medium`，length_tier `short` / `medium-short`。

Owner text attribute suggestion (recorded only; no registry change): category `presence`, intensity `medium-low` or `medium`, length_tier `short` / `medium-short`.

---

## 6. 范围 / Scope

仅新增本生成记录文档 + 注册 manifest + CHANGELOG + WORKING_ON，并在 Git-ignored 产物目录写入 3 个 `.wav`。未改 registry JSON、`Docs/Voice_Assets/**`、`src/**`、`tests/**`、`public/**`、endpoint/route/WebSocket/provider/`DuplexOrchestrator`/`turnController`。

Adds only this generation record document + manifest registration + CHANGELOG + WORKING_ON, plus 3 `.wav` files written into a Git-ignored artifact directory. Changes no registry JSON, `Docs/Voice_Assets/**`, `src/**`, `tests/**`, `public/**`, endpoint/route/WebSocket/provider/`DuplexOrchestrator`/`turnController`.

---

## 7. 来源 DEC / Source DEC

DEC-125（`Docs/168`）：Batch 02 reroll 计划，选定 Option B（文本优先），承认 A1 服务契约无直接暖度/韵律旋钮、援引 PRE-001 先例、限定每条文本 ≤3 attempt。`Docs/169` 执行该决定并产出 5 条候选。Owner 选定 B 作为 reroll 文本。音频生成沿用 DEC-123（`Docs/162`）确立的 canonical CosyVoice3 / OPC 引擎、声音、输出、存储、证据、审听、registry、runtime 边界。

DEC-125 (`Docs/168`): the Batch 02 reroll plan, selected Option B (text-first), acknowledged that the A1 service contract has no direct warmth/prosody knob, cited the PRE-001 precedent, and capped attempts at ≤3 per text. `Docs/169` executed that decision and produced 5 candidates. The Owner selected B as the reroll text. The audio generation reuses the canonical CosyVoice3 / OPC engine, voice, output, storage, evidence, audition, registry, and runtime boundaries established by DEC-123 (`Docs/162`).

---

## 8. 来源文本候选 / Source text candidate

来源 = `Docs/169` 候选表 B 行 + Owner 选择消息。校验：恰好 1 条文本 `我没走，就在这儿`，与 Owner 选择逐字一致，未增、未改、未臆造、未改标点。reroll candidate ID = `RR-PRE-004-B`（沿用 Doc 169 命名）。产物文件名 `RR-PRE-004-B_<attempt>.wav`。本 WP 未对此文本之外的任何候选生成。

Source = the B row of the `Docs/169` candidate table + the Owner's selection message. Verified: exactly 1 text `我没走，就在这儿`, matching the Owner's selection character-for-character, with no addition, alteration, invention, or punctuation change. The reroll candidate ID = `RR-PRE-004-B` (reusing the Doc 169 naming). Output filenames are `RR-PRE-004-B_<attempt>.wav`. This WP generated nothing for any candidate other than this text.

---

## 9. 生成设置 / Generation setup

临时 SSH 隧道 `ssh -p 61268 -N -L 18899:127.0.0.1:8897 root@<OPC>`（密钥 `~/.ssh/opc/...`，仅转发，无交互 shell、无 `/data` 浏览）→ 临时 `/tmp` harness 对同一条文本逐 attempt `POST http://127.0.0.1:18899/synthesize { text, request_id, speed } -> audio/wav` → 校验 RIFF/WAVE 后写入 Git-ignored `artifacts/tts-audio/micro_response_batch02_reroll_generated/RR-PRE-004-B_<attempt>.wav`。隧道用毕即关，harness 已清理。

A temporary SSH tunnel `ssh -p 61268 -N -L 18899:127.0.0.1:8897 root@<OPC>` (key `~/.ssh/opc/...`, forward-only, no interactive shell, no `/data` browsing) → a temporary `/tmp` harness issuing per-attempt `POST http://127.0.0.1:18899/synthesize { text, request_id, speed } -> audio/wav` for the same single text → after RIFF/WAVE verification, written into the Git-ignored `artifacts/tts-audio/micro_response_batch02_reroll_generated/RR-PRE-004-B_<attempt>.wav`. The tunnel was closed after use and the harness cleaned up.

服务健康（生成时）/ Service health (at generation time)：`ok:true`、`status:ready`、`sample_rate:24000`、`model_dir:.../Fun-CosyVoice3-0.5B`、`reference_wav:.../joi_canonical_ref_v1.wav`、`reference_wav_sha256:da8b43c2…`、`repo_commit:074ca6d`、`fail_count:0`。

Service health (at generation time): `ok:true`, `status:ready`, `sample_rate:24000`, `model_dir:.../Fun-CosyVoice3-0.5B`, `reference_wav:.../joi_canonical_ref_v1.wav`, `reference_wav_sha256:da8b43c2…`, `repo_commit:074ca6d`, `fail_count:0`.

---

## 10. Attempt 策略 / Attempt strategy

DEC-125 限定每条文本 ≤3 attempt。A1 服务契约仅 `{text, request_id, speed}`，无直接暖度/韵律旋钮；`speed` 是唯一与“呈现暖度”相邻的可调项。故本 WP 对**同一条文本**生成 3 个 attempt（不改字、不引放慢语义），用轻微 `speed` 带（1.00 / 0.95 / 0.92，避免 PRE-001 的拖沓）给 Owner 一组暖度/节奏对比，由 Owner 在审听中择优。这 3 个均为同文本 attempt，不是“其它候选文本”，符合 Owner“不生成其它候选”的边界与 DEC-125 的 ≤3 上限。

DEC-125 caps attempts at ≤3 per text. The A1 service contract is only `{text, request_id, speed}`, with no direct warmth/prosody knob; `speed` is the only delivery-warmth-adjacent lever. So this WP generated 3 attempts of the **same text** (no word change, no slow-down semantics), using a modest `speed` band (1.00 / 0.95 / 0.92, avoiding the PRE-001 drag) to give the Owner a warmth/pacing comparison set to choose from during audition. All 3 are same-text attempts, not "other candidate texts", honoring the Owner's "no other candidates" boundary and the DEC-125 ≤3 cap.

实测发现：`speed` 与时长非单调（a1=3.44s、a2=3.20s、a3=3.26s），表明 A1 的韵律/节奏在很大程度上是随机采样，三次为真实不同的呈现——正是采样多条供选的价值所在。`speed` 仅作呈现微调，非确定性时长控制。

Observed: `speed` is non-monotonic with duration (a1=3.44s, a2=3.20s, a3=3.26s), indicating A1's prosody/pacing is largely stochastic and the three are genuinely different renditions — exactly the value of sampling several to choose from. `speed` is only a delivery tweak, not deterministic duration control.

---

## 11. 引擎 / 声音 / 服务 / Engine / voice / service

引擎 `Fun-CosyVoice3-0.5B`；服务 `joi-cosyvoice3-opc-a1`；canonical 参考音 `joi_canonical_ref_v1.wav`（与 Batch 01/02 同，声音一致）；端口 OPC `127.0.0.1:8897`（经隧道 18899）；契约 `POST /synthesize { text, request_id, speed } -> audio/wav`。

Engine `Fun-CosyVoice3-0.5B`; service `joi-cosyvoice3-opc-a1`; canonical reference voice `joi_canonical_ref_v1.wav` (same as Batch 01/02, voice-consistent); port OPC `127.0.0.1:8897` (via tunnel 18899); contract `POST /synthesize { text, request_id, speed } -> audio/wav`.

---

## 12. 输出策略 / Output policy

输出 `.wav`、`sample_rate=24000` Hz、mono；canonical CosyVoice3 输出为源真值。实测容器为 RIFF/WAVE，`fmt` chunk `audio_format_code=1`（PCM）、`bits=16`，即 `wav_pcm16`（恰为浏览器友好格式，利于审听）。每个产物均已校验为有效 RIFF/WAVE 且非零字节。

Output `.wav`, `sample_rate=24000` Hz, mono; the canonical CosyVoice3 output is the source truth. The measured container is RIFF/WAVE with `fmt` chunk `audio_format_code=1` (PCM) and `bits=16`, i.e. `wav_pcm16` (conveniently browser-friendly for audition). Every artifact was verified as valid RIFF/WAVE and non-zero bytes.

---

## 13. 逐 attempt 生成表 / Per-attempt generation table

3 个 attempt 全部 `generation_status=generated`、`audition_status=pending`、`registry_status=not_promoted`、`runtime_ready=no`。sha256 为生成产物文件的逐字节哈希。

All 3 attempts are `generation_status=generated`, `audition_status=pending`, `registry_status=not_promoted`, `runtime_ready=no`. The sha256 is the byte-for-byte hash of the generated artifact file.

| candidate_id | attempt | candidate_text | category | speed | bytes | sample_rate | bits | duration_s | sha256 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `RR-PRE-004-B` | a1 | `我没走，就在这儿` | presence | 1.00 | 165164 | 24000 | 16 | 3.44 | `91b96e0302ba…` |
| `RR-PRE-004-B` | a2 | `我没走，就在这儿` | presence | 0.95 | 153644 | 24000 | 16 | 3.20 | `d559976e4ec3…` |
| `RR-PRE-004-B` | a3 | `我没走，就在这儿` | presence | 0.92 | 156524 | 24000 | 16 | 3.26 | `d33b8b517e44…` |

注 / Note：完整 64-hex sha256 与 `channels`/`audio_format`/`latency_s`/`request_id`/`file` 记于运行期 evidence JSON（`/tmp/joi_reroll_evidence.json`，非 Git）。容器经头部校验为有效 RIFF/WAVE；`sample_rate` 由 fmt chunk 解析为 24000；`duration_s` 由帧数推算；`channels=1`。

Note: the full 64-hex sha256 and `channels`/`audio_format`/`latency_s`/`request_id`/`file` are recorded in a runtime evidence JSON (`/tmp/joi_reroll_evidence.json`, non-Git). The container was header-verified as valid RIFF/WAVE; `sample_rate` parsed from the fmt chunk as 24000; `duration_s` derived from frame count; `channels=1`.

---

## 14. 证据汇总 / Evidence summary

| 指标 / Metric | 值 / Value |
| --- | --- |
| reroll 文本数 / reroll texts | 1（`我没走，就在这儿`） |
| attempt 数 / attempts | 3（DEC-125 ≤3 上限内） |
| 生成成功 / generated | 3 |
| 失败 / failed | 0 |
| 跳过 / skipped | 0 |
| `.wav` 产物 / wav artifacts | 3（全部 Git-ignored，非零字节，RIFF/WAVE 有效） |
| sha256 覆盖 / sha coverage | 3/3 |
| bytes 覆盖 / bytes coverage | 3/3（153644–165164） |
| sample_rate | 3/3 = 24000 Hz |
| 格式 / format | 3/3 = mono PCM16（`audio_format_code=1`） |
| duration | 3/3 已记（3.20–3.44 s） |
| 引擎 / engine | Fun-CosyVoice3-0.5B |
| 其它候选产物 / other-candidate artifacts | 0 |

---

## 15. 失败 / 跳过项 / Failed / skipped items

无。3 个 attempt 全部生成成功，无失败、无跳过、无超出本文本/3 attempt 的多余产物。

None. All 3 attempts generated successfully, with no failed item, no skipped item, and no extra artifact beyond this text / 3 attempts.

---

## 16. 存储与 Git 策略 / Storage and Git policy

产物存于 `artifacts/tts-audio/micro_response_batch02_reroll_generated/`，已确认被 `.gitignore` 覆盖（`git check-ignore` 命中，`git status` 不可见）。原始 OPC 模型/参考绝对路径与本机绝对产物路径不在面向客户端章节暴露，仅用安全 storage label。No audio/model/binary was committed to Git.

Artifacts are stored in `artifacts/tts-audio/micro_response_batch02_reroll_generated/`, confirmed covered by `.gitignore` (`git check-ignore` matched, invisible to `git status`). Raw OPC model/reference absolute paths and the local absolute artifact path are not exposed in client-facing sections; only a safe storage label is used. No audio/model/binary was committed to Git.

---

## 17. 清理 / Cleanup

临时 SSH 隧道用毕即关（`curl localhost:18899/health` 确认关闭）。临时 harness `/tmp/joi_reroll_generate.py` 与隧道日志 `/tmp/joi_reroll_tunnel.log` 已删除。运行期 evidence JSON 保留于 `/tmp/joi_reroll_evidence.json`（非 Git）供下一审听 WP 参考。生成的 3 个 `.wav` 保留于 Git-ignored 产物目录，供下一审听 WP 使用，不提交。

The temporary SSH tunnel was closed after use (`curl localhost:18899/health` confirmed closed). The temporary harness `/tmp/joi_reroll_generate.py` and the tunnel log `/tmp/joi_reroll_tunnel.log` were deleted. The runtime evidence JSON is kept at `/tmp/joi_reroll_evidence.json` (non-Git) for the next audition WP. The 3 generated `.wav` files are kept in the Git-ignored artifact directory for the next audition WP and are not committed.

---

## 18. Owner 审听状态 / Owner audition status

3 个 attempt 全部 `audition_status=pending`。本次 reroll 音频仍待 Owner 审听。审听须经受治理 staging helper + Git-ignored dev cache + 只读 dev 路由 + 手动判定，由下一 WP 处理；本 WP 未做 staging、未起 dev 路由、未臆造 Owner 接受。Owner 须从 3 个 attempt 中择优 pass，或全部 reject/再 reroll（仍受 DEC-125 ≤3 总预算约束）。

All 3 attempts are `audition_status=pending`. The reroll audio remains Owner-audition pending. Audition must follow the governed staging helper + Git-ignored dev cache + read-only dev route + manual verdict, handled by the next WP; this WP performed no staging, started no dev route, and invented no Owner acceptance. The Owner must pass the best of the 3 attempts, or reject all / reroll again (still bound by the DEC-125 ≤3 total budget).

---

## 19. Registry 状态 / Registry status

registry 未改。This does not mutate registry metadata. 3 个 attempt 均 `registry_status=not_promoted`，无 `audition_pass`。`MRX-PRE-004` 在 `micro_response_asset_registry.batch02.v1.json` 中仍为 `excluded_assets`（reroll）状态，本 WP 未改其状态。

The registry is unchanged. This does not mutate registry metadata. All 3 attempts are `registry_status=not_promoted`, with no `audition_pass`. `MRX-PRE-004` remains in the `excluded_assets` (reroll) state in `micro_response_asset_registry.batch02.v1.json`; this WP did not change its state.

---

## 20. 运行时播放状态 / Runtime playback status

运行时播放保持 BLOCKED。3 个 attempt 均 `runtime_ready=no`。This does not enable runtime playback.

Runtime playback remains BLOCKED. All 3 attempts are `runtime_ready=no`. This does not enable runtime playback.

---

## 21. DEC-111 覆盖门状态 / DEC-111 coverage status

DEC-111 仍未满足。`audition_pass` 计数仍 39（Batch 01 的 23 + Batch 02 的 16；< gate 阈值）：reroll 生成音频不是 `audition_pass`，须经 Owner 审听 pass + registry 提升后才计入。This does not satisfy DEC-111。

DEC-111 is still not satisfied. The `audition_pass` count is still 39 (Batch 01's 23 + Batch 02's 16; below the gate threshold): reroll-generated audio is not `audition_pass`, and counts only after an Owner audition pass + registry promotion. This does not satisfy DEC-111.

---

## 22. 非声明 / Non-claims

未创建 `audition_pass`；未改 registry；未启用运行时播放；未声明产品就绪；未声明 DEC-111 满足；reroll 文本被选不是音频接受，生成成功也不是音频被接受；未臆造 Owner 音频接受；未对本文本之外的任何候选生成；未声明音色/听感/暖度合格（待 Owner 审听判定）；未声明 `MRX-PRE-004` 已恢复（须 reroll 音频 pass 后另行处理）。

Created no `audition_pass`; changed no registry; enabled no runtime playback; claimed no product readiness; claimed no DEC-111 satisfaction; selecting the reroll text is not audio acceptance, and a successful generation is not audio acceptance; invented no Owner audio acceptance; generated nothing for any candidate beyond this text; claimed no timbre/listening/warmth pass (left to the Owner audition); claimed no recovery of `MRX-PRE-004` (to be handled separately only after the reroll audio passes).

---

## 23. Redlines / 红线

dev-only 生成记录；在 Git 之外生成音频；未自愈（未安装依赖、未启动/重启服务、未下载模型）；仅经 SSH 隧道用既有 `/synthesize` 端点，未广泛浏览 `/data/joi-voice-lab/**`（未运行递归 `find /data`、未列模型目录、未复制模型/参考文件）；未改 registry JSON / `Docs/Voice_Assets/**`；未改 `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider 接口/`DuplexOrchestrator`/`turnController`/`package.json`/`package-lock.json`/`tsconfig*`/scripts/frozen exception ledger；未重启 HIMO 8891；未发 roadshow 信号；未启用运行时播放；未提升 `runtime_ready`/`runtime_enabled`/`client_visible`；未声明产品就绪；未声明 DEC-111 满足；未提交音频/模型/二进制（3 个 `.wav` 仍 gitignored，未 track/stage）；未触 Walla WEM；未改 Google Drive mirror；未建新 DEC；未改 DEC-105/111/116/117/119/120/122/123/124/125 边界。

dev-only generation record; generated audio outside Git; performed no self-heal (installed no dependency, started/restarted no service, downloaded no model); used only the existing `/synthesize` endpoint over an SSH tunnel and did not broadly browse `/data/joi-voice-lab/**` (ran no recursive `find /data`, listed no model directory, copied no model/reference file); changed no registry JSON / `Docs/Voice_Assets/**`; changed no `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider interface/`DuplexOrchestrator`/`turnController`/`package.json`/`package-lock.json`/`tsconfig*`/scripts/frozen exception ledger; did not restart HIMO 8891; sent no roadshow signal; enabled no runtime playback; promoted no `runtime_ready`/`runtime_enabled`/`client_visible`; claimed no product readiness; claimed no DEC-111 satisfaction; committed no audio/model/binary (the 3 `.wav` remain gitignored, untracked/unstaged); did not touch Walla WEM; did not edit the Google Drive mirror; created no new DEC; changed no DEC-105/111/116/117/119/120/122/123/124/125 boundary.

---

## 24. 下一推荐 WP / Next recommended WP

`WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-AUDIO-AUDITION-AND-VERDICT`：把这 3 个 `RR-PRE-004-B` attempt 经受治理 staging + Git-ignored dev cache + 只读 dev 路由暴露给 Owner 手动审听，记录 Owner 对 reroll 的判定（择优 pass / 全 reject / 再 reroll，受 DEC-125 ≤3 预算）；若 pass，再进入 `WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-PASS-REGISTRY-PROMOTION`（将 `MRX-PRE-004` 用选定 reroll attempt 替换并提升 `audition_pass`），随后 coverage gate 重算。不得直接进入 registry promotion 或 runtime playback。

`WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-AUDIO-AUDITION-AND-VERDICT`: expose the 3 `RR-PRE-004-B` attempts to the Owner for manual audition via governed staging + Git-ignored dev cache + read-only dev route, and record the Owner's reroll verdict (pass the best / reject all / reroll again, bound by the DEC-125 ≤3 budget); if a pass, proceed to `WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-PASS-REGISTRY-PROMOTION` (replace `MRX-PRE-004` with the selected reroll attempt and promote `audition_pass`), then recompute the coverage gate. Must not jump directly to registry promotion or runtime playback.

---

## 25. 参考 / References

- `Docs/168`（DEC-125：Batch 02 reroll 计划，选 Option B 文本优先，≤3 attempt）。
- `Docs/169`（Batch 02 reroll 文本选项准备：5 条候选，Owner 选 B）。
- `Docs/162`（DEC-123：Batch 02 音频生成计划；引擎/声音/输出/存储/审听/registry/runtime 边界）。
- `Docs/165`（Batch 02 Owner 音频判定：`MRX-PRE-004` = reroll）。
- `Docs/167`（Batch 02 audition_pass registry promotion 实现：`MRX-PRE-004` 列为 excluded）。
- `Docs/141`（canonical CosyVoice3 常驻验真：`joi-cosyvoice3-opc-a1` @ 8897、`Fun-CosyVoice3-0.5B`、24000 Hz、参考音）。
- 运行期 evidence：`/tmp/joi_reroll_evidence.json`（非 Git）。
- 基线 `dacd9a9`。

- `Docs/168` (DEC-125: Batch 02 reroll plan, Option B text-first, ≤3 attempts).
- `Docs/169` (Batch 02 reroll text options prep: 5 candidates, Owner selected B).
- `Docs/162` (DEC-123: Batch 02 audio generation plan; engine/voice/output/storage/audition/registry/runtime boundaries).
- `Docs/165` (Batch 02 Owner audio verdict: `MRX-PRE-004` = reroll).
- `Docs/167` (Batch 02 audition_pass registry promotion implementation: `MRX-PRE-004` listed as excluded).
- `Docs/141` (canonical CosyVoice3 resident verification: `joi-cosyvoice3-opc-a1` @ 8897, `Fun-CosyVoice3-0.5B`, 24000 Hz, reference voice).
- Runtime evidence: `/tmp/joi_reroll_evidence.json` (non-Git).
- Baseline `dacd9a9`.
