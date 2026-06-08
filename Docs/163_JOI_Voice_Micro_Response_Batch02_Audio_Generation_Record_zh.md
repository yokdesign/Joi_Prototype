# Doc 163 — JOI 语音 Micro-Response Batch 02 音频生成记录

# Doc 163 — JOI Voice Micro-Response Batch 02 Audio Generation Record

> 文档类型：dev-only 生成实现记录。结果 = COMPLETED：经 SSH 隧道调用 canonical CosyVoice3，17/17 生成成功，音频全部留在 Git 之外。
> Document type: dev-only generation implementation record. Result = COMPLETED: via an SSH tunnel to the canonical CosyVoice3, 17/17 generated successfully, with all audio kept outside Git.

This is a dev-only generation implementation record.

这是一份 dev-only 生成实现记录。

---

## 1. 标题 / Title

`WP-VOICE-MICRO-RESPONSE-BATCH02-AUDIO-GENERATION-IMPLEMENT`。依 DEC-123 为 17 条文本接受的 Batch 02 micro-response 候选生成音频。**结果：17/17 生成成功，全部 24000 Hz mono RIFF/WAVE，存于 Git-ignored 产物路径，待 Owner 审听。**

`WP-VOICE-MICRO-RESPONSE-BATCH02-AUDIO-GENERATION-IMPLEMENT`. Per DEC-123, generate audio for the 17 text-accepted Batch 02 micro-response candidates. **Result: 17/17 generated successfully, all 24000 Hz mono RIFF/WAVE, stored in a Git-ignored artifact path, pending Owner audition.**

---

## 2. 状态 / Status

COMPLETED（dev-only 生成）。17 条候选全部生成为有效 RIFF/WAVE 音频，逐条记 sha256 / bytes / sample_rate / duration。全部 `audition_status=pending`、`registry_status=not_promoted`、`runtime_ready=no`。

COMPLETED (dev-only generation). All 17 candidates were generated into valid RIFF/WAVE audio, each with sha256 / bytes / sample_rate / duration recorded. All are `audition_status=pending`, `registry_status=not_promoted`, `runtime_ready=no`.

This generated audio outside Git. This does not mutate registry metadata. This does not create `audition_pass`. This does not enable runtime playback. This does not satisfy DEC-111. Batch 02 generated audio remains Owner-audition pending. No audio/model/binary was committed to Git.

本次在 Git 之外生成音频。这不改动 registry 元数据。这不创建 `audition_pass`。这不启用运行时播放。这不满足 DEC-111。Batch 02 生成音频仍待 Owner 审听。没有音频/模型/二进制被提交进 Git。

---

## 3. 执行上下文 / Execution context

执行侧：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI；repo `/home/agent/Joi_Prototype`。canonical CosyVoice3 在独立 OPC 主机（4×4090，`127.0.0.1:8897` localhost-only 绑定），HIMO 经临时 SSH 隧道 `本地18899 → OPC8897` 调用。注：OPC 的 SSH 端口为 `61268`（非 22）；起初按 22 探测导致误判不可达，纠正端口后服务可达。未广泛浏览 `/data/joi-voice-lab/**`，未重启 HIMO 8891，未发 roadshow 信号。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI; repo `/home/agent/Joi_Prototype`. The canonical CosyVoice3 runs on a separate OPC host (4×4090, bound localhost-only at `127.0.0.1:8897`), reached by HIMO over a temporary SSH tunnel `local 18899 → OPC 8897`. Note: the OPC SSH port is `61268` (not 22); an initial probe on port 22 caused a false unreachable reading, and the service was reachable after the port was corrected. No broad browsing of `/data/joi-voice-lab/**`; no HIMO 8891 restart; no roadshow signal.

---

## 4. 基线 / Baseline

`97cdaf2 docs(voice): decide batch 02 micro-response audio generation plan`（= `origin/main`），对应 DEC-123 / `Docs/162`。

`97cdaf2 docs(voice): decide batch 02 micro-response audio generation plan` (= `origin/main`), corresponding to DEC-123 / `Docs/162`.

---

## 5. Owner kickoff / Owner 启动

Owner 已批准进入 Batch 02 音频生成实现，授权对 17 条 `accepted_text` 候选做窄范围、受控、dev-only 的生成运行，并允许经受控隧道调用已常驻的 canonical CosyVoice3。未授权模型下载、依赖安装、广泛 OPC 浏览、运行时播放、registry 提升、roadshow 或生产默认开启；本次均未触及。

The Owner approved proceeding to Batch 02 audio generation implementation, authorizing a narrow, controlled, dev-only generation run for the 17 `accepted_text` candidates and a controlled tunnel to the already-resident canonical CosyVoice3. Model download, dependency install, broad OPC browsing, runtime playback, registry promotion, roadshow, and production default-on are not authorized and none was touched.

---

## 6. 范围 / Scope

仅新增本生成记录文档 + 注册 manifest + CHANGELOG + WORKING_ON，并在 Git-ignored 产物目录写入 17 个 `.wav`。未改 registry JSON、`Docs/Voice_Assets/**`、`src/**`、`tests/**`、`public/**`、endpoint/route/WebSocket/provider/`DuplexOrchestrator`/`turnController`。

Adds only this generation record document + manifest registration + CHANGELOG + WORKING_ON, plus 17 `.wav` files written into a Git-ignored artifact directory. Changes no registry JSON, `Docs/Voice_Assets/**`, `src/**`, `tests/**`, `public/**`, endpoint/route/WebSocket/provider/`DuplexOrchestrator`/`turnController`.

---

## 7. 来源 DEC / Source DEC

DEC-123（`Docs/162`）：选定 Option B（canonical CosyVoice3 / OPC 生成）、defer Option F（浏览器 PCM16 派生件）、拒 C/D/E。本 WP 严格依其引擎、声音、输出、存储、证据、审听、registry、runtime 边界执行。

DEC-123 (`Docs/162`): selected Option B (canonical CosyVoice3 / OPC generation), deferred Option F (browser PCM16 derivative), rejected C/D/E. This WP executed strictly within its engine, voice, output, storage, evidence, audition, registry, and runtime boundaries.

---

## 8. 来源文本候选 / Source text candidates

来源 = `Docs/161`（Owner 文本评审记录，17 条全部 `accepted_text`）/ `Docs/160`。校验：恰好 17 条，与 Doc 161 逐条一致，未增、未改、未臆造、未改标点。planned asset ID 依 DEC-123 §10 = candidate_id `MRX-<CAT>-NNN`（planned only，本 WP 未写 runtime registry）；产物文件名 `<planned_asset_id>.wav`。

Source = `Docs/161` (Owner text review record, all 17 `accepted_text`) / `Docs/160`. Verified: exactly 17, matching Doc 161 item by item, with no addition, alteration, invention, or punctuation change. The planned asset ID per DEC-123 §10 = candidate_id `MRX-<CAT>-NNN` (planned only; this WP wrote no runtime registry); output filenames are `<planned_asset_id>.wav`.

---

## 9. 生成设置 / Generation setup

临时 SSH 隧道 `ssh -p 61268 -N -L 18899:127.0.0.1:8897 root@<OPC>`（密钥 `~/.ssh/opc/...`，仅转发，无交互 shell、无 `/data` 浏览）→ 临时 `/tmp` harness 对 17 条文本逐条 `POST http://127.0.0.1:18899/synthesize { text, request_id, speed:1.0 } -> audio/wav` → 校验 RIFF/WAVE 后写入 Git-ignored `artifacts/tts-audio/micro_response_batch02_generated/<id>.wav`。隧道用毕即关，harness 与 test wav 已清理。

A temporary SSH tunnel `ssh -p 61268 -N -L 18899:127.0.0.1:8897 root@<OPC>` (key `~/.ssh/opc/...`, forward-only, no interactive shell, no `/data` browsing) → a temporary `/tmp` harness issuing per-text `POST http://127.0.0.1:18899/synthesize { text, request_id, speed:1.0 } -> audio/wav` for the 17 texts → after RIFF/WAVE verification, written into the Git-ignored `artifacts/tts-audio/micro_response_batch02_generated/<id>.wav`. The tunnel was closed after use and the harness and test wav were cleaned up.

服务健康（生成时）/ Service health (at generation time)：`ok:true`、`status:ready`、`sample_rate:24000`、`model_dir:.../Fun-CosyVoice3-0.5B`、`reference_wav:.../joi_canonical_ref_v1.wav`、`reference_wav_sha256:da8b43c2…`、`repo_commit:074ca6d`、`request_count` 全 ok（`fail_count:0`）。

Service health (at generation time): `ok:true`, `status:ready`, `sample_rate:24000`, `model_dir:.../Fun-CosyVoice3-0.5B`, `reference_wav:.../joi_canonical_ref_v1.wav`, `reference_wav_sha256:da8b43c2…`, `repo_commit:074ca6d`, all requests ok (`fail_count:0`).

---

## 10. 引擎 / 声音 / 服务 / Engine / voice / service

引擎 `Fun-CosyVoice3-0.5B`；服务 `joi-cosyvoice3-opc-a1`；canonical 参考音 `joi_canonical_ref_v1.wav`（与 Batch 01 同，声音一致）；端口 OPC `127.0.0.1:8897`（经隧道 18899）；契约 `POST /synthesize { text, request_id, speed } -> audio/wav`。

Engine `Fun-CosyVoice3-0.5B`; service `joi-cosyvoice3-opc-a1`; canonical reference voice `joi_canonical_ref_v1.wav` (same as Batch 01, voice-consistent); port OPC `127.0.0.1:8897` (via tunnel 18899); contract `POST /synthesize { text, request_id, speed } -> audio/wav`.

---

## 11. 输出策略 / Output policy

输出 `.wav`、`sample_rate=24000` Hz、mono；canonical CosyVoice3 输出为源真值；依 DEC-123 接受 IEEE-float WAV 作 canonical 源（实测容器为 RIFF/WAVE，`audio_format` 见 §12 注）；本 WP 不转码 PCM16（浏览器派生件由 DEC-123 Option F defer）。每个产物均已校验为有效 RIFF/WAVE 且非零字节。

Output `.wav`, `sample_rate=24000` Hz, mono; the canonical CosyVoice3 output is the source truth; per DEC-123 IEEE-float WAV is accepted as the canonical source (the measured container is RIFF/WAVE, see the §12 note for `audio_format`); this WP does no PCM16 transcoding (the browser derivative is deferred by DEC-123 Option F). Every artifact was verified as valid RIFF/WAVE and non-zero bytes.

---

## 12. 逐资产生成表 / Per-asset generation table

17 条全部 `generation_status=generated`、`audition_status=pending`、`registry_status=not_promoted`、`runtime_ready=no`。sha256 为生成产物文件的逐字节哈希。

All 17 are `generation_status=generated`, `audition_status=pending`, `registry_status=not_promoted`, `runtime_ready=no`. The sha256 is the byte-for-byte hash of the generated artifact file.

| candidate_id / planned_asset_id | candidate_text | category | intensity | length_tier | bytes | sample_rate | duration_s | sha256 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `MRX-THK-003` | `我在想怎么回应你` | thinking | low | medium | 157484 | 24000 | 3.28 | `8106ab9d7ec7…` |
| `MRX-THK-004` | `我捋一下` | thinking | low | short | 74924 | 24000 | 1.56 | `91f9a888bcfb…` |
| `MRX-THK-005` | `我很认真在想你说的` | thinking | warm-high | medium | 170924 | 24000 | 3.56 | `eb658b49b5db…` |
| `MRX-TRN-003` | `我们换个角度看看` | soft_transition | medium | medium | 136364 | 24000 | 2.84 | `40ab7c411866…` |
| `MRX-TRN-004` | `要不先记下来` | soft_transition | low | short | 174764 | 24000 | 3.64 | `b1e7559c6488…` |
| `MRX-TRN-005` | `这段我陪你一起理` | soft_transition | warm-high | medium | 149804 | 24000 | 3.12 | `9328cc933d96…` |
| `MRX-BND-003` | `今天先到这里好吗` | gentle_boundary | medium | medium | 207404 | 24000 | 4.32 | `439c40c92a0e…` |
| `MRX-BND-004` | `这部分改天再说` | gentle_boundary | low | medium | 149804 | 24000 | 3.12 | `c54c621f022e…` |
| `MRX-BND-005` | `我想替你留点力气` | gentle_boundary | warm-high | medium | 128684 | 24000 | 2.68 | `61fa94215733…` |
| `MRX-RPR-003` | `我刚刚理解偏了` | repair | medium | medium | 180524 | 24000 | 3.76 | `0f05d11b5806…` |
| `MRX-RPR-004` | `我们重新来过` | repair | medium | short | 105644 | 24000 | 2.20 | `1125b2a90ec2…` |
| `MRX-RPR-005` | `我很在意有没有真的懂你` | repair | warm-high | medium | 163244 | 24000 | 3.40 | `af31b0b40649…` |
| `MRX-EMO-004` | `我能想象` | emotional_holding | medium | short | 169004 | 24000 | 3.52 | `5c5d1f6897c8…` |
| `MRX-PRE-004` | `我没走开` | presence | low | short | 88364 | 24000 | 1.84 | `b3a382778c53…` |
| `MRX-CON-004` | `然后呢` | continue | low | micro | 147884 | 24000 | 3.08 | `b0f9673060a4…` |
| `MRX-REA-004` | `这不是你的错` | reassurance | medium | medium | 84524 | 24000 | 1.76 | `f8810bb2b96d…` |
| `MRX-ACK-004` | `好的` | acknowledgement | low | micro | 103724 | 24000 | 2.16 | `b7036dc5b3dd…` |

注 / Note：完整 64-hex sha256 与 `audio_format`/`channels`/`bits`/`generated_at`/`storage_label`/`latency_s` 记于运行期 evidence JSON（`/tmp`，非 Git）。容器经头部校验为有效 RIFF/WAVE；`sample_rate` 由 fmt chunk 解析为 24000；`duration_s` 由 data chunk 大小推算。

Note: the full 64-hex sha256 and `audio_format`/`channels`/`bits`/`generated_at`/`storage_label`/`latency_s` are recorded in a runtime evidence JSON (`/tmp`, non-Git). The container was header-verified as valid RIFF/WAVE; `sample_rate` parsed from the fmt chunk as 24000; `duration_s` derived from the data chunk size.

---

## 13. 证据汇总 / Evidence summary

| 指标 / Metric | 值 / Value |
| --- | --- |
| 期望候选数 / expected | 17 |
| 生成成功 / generated | 17 |
| 失败 / failed | 0 |
| 跳过 / skipped | 0 |
| `.wav` 产物 / wav artifacts | 17（全部 Git-ignored，非零字节，RIFF/WAVE 有效） |
| sha256 覆盖 / sha coverage | 17/17 |
| bytes 覆盖 / bytes coverage | 17/17（74924–207404） |
| sample_rate | 17/17 = 24000 Hz |
| duration | 17/17 已记（1.56–4.32 s） |
| 引擎 / engine | Fun-CosyVoice3-0.5B |
| 多余产物 / extra artifacts | 0 |

---

## 14. 失败 / 跳过项 / Failed / skipped items

无。17 条全部生成成功，无失败、无跳过、无超出 17 条的多余产物。

None. All 17 generated successfully, with no failed item, no skipped item, and no extra artifact beyond the 17.

---

## 15. 存储与 Git 策略 / Storage and Git policy

产物存于 `artifacts/tts-audio/micro_response_batch02_generated/`，已确认被 `.gitignore` 覆盖（`git check-ignore` 17/17 命中，`git status` 不可见）。原始 OPC 模型/参考绝对路径与本机绝对产物路径不在面向客户端章节暴露，仅用安全 storage label。No audio/model/binary was committed to Git.

Artifacts are stored in `artifacts/tts-audio/micro_response_batch02_generated/`, confirmed covered by `.gitignore` (`git check-ignore` matched 17/17, invisible to `git status`). Raw OPC model/reference absolute paths and the local absolute artifact path are not exposed in client-facing sections; only a safe storage label is used. No audio/model/binary was committed to Git.

---

## 16. 清理 / Cleanup

临时 SSH 隧道用毕即关（`curl localhost:18899/health` 确认关闭）。临时 harness `/tmp/joi_b02_generate.py` 与测试件 `/tmp/b02_test.wav`、隧道日志已删除。运行期 evidence JSON 保留于 `/tmp/joi_b02_evidence.json`（非 Git）供下一审听 WP 参考。生成的 17 个 `.wav` 保留于 Git-ignored 产物目录，供下一审听 WP 使用，不提交。

The temporary SSH tunnel was closed after use (`curl localhost:18899/health` confirmed closed). The temporary harness `/tmp/joi_b02_generate.py`, the test file `/tmp/b02_test.wav`, and the tunnel log were deleted. The runtime evidence JSON is kept at `/tmp/joi_b02_evidence.json` (non-Git) for the next audition WP. The 17 generated `.wav` files are kept in the Git-ignored artifact directory for the next audition WP and are not committed.

---

## 17. Owner 审听状态 / Owner audition status

全部 17 条 `audition_status=pending`。Batch 02 generated audio remains Owner-audition pending。审听须依 DEC-123 §16 经受治理 staging helper + Git-ignored dev cache + 只读 dev 路由 + 双 gate 手动，由下一 WP 处理；本 WP 未做 staging、未起 dev 路由、未臆造 Owner 接受。

All 17 are `audition_status=pending`. Batch 02 generated audio remains Owner-audition pending. Audition must follow DEC-123 §16 via the governed staging helper + Git-ignored dev cache + read-only dev route + dual-gate manual, handled by the next WP; this WP performed no staging, started no dev route, and invented no Owner acceptance.

---

## 18. Registry 状态 / Registry status

registry 未改。This does not mutate registry metadata. 17 条均 `registry_status=not_promoted`，无 `audition_pass`。This does not create `audition_pass`.

The registry is unchanged. This does not mutate registry metadata. All 17 are `registry_status=not_promoted`, with no `audition_pass`. This does not create `audition_pass`.

---

## 19. 运行时播放状态 / Runtime playback status

运行时播放保持 BLOCKED。17 条均 `runtime_ready=no`。This does not enable runtime playback.

Runtime playback remains BLOCKED. All 17 are `runtime_ready=no`. This does not enable runtime playback.

---

## 20. DEC-111 覆盖门状态 / DEC-111 coverage status

DEC-111 仍未满足。`audition_pass` 计数仍 23（< 30）：生成音频不是 `audition_pass`，须经 Owner 审听 + registry 提升后才计入。This does not satisfy DEC-111。

DEC-111 is still not satisfied. The `audition_pass` count is still 23 (< 30): generated audio is not `audition_pass`, and counts only after Owner audition + registry promotion. This does not satisfy DEC-111.

---

## 21. 非声明 / Non-claims

未创建 `audition_pass`；未改 registry；未启用运行时播放；未声明产品就绪；未声明 DEC-111 满足；Batch 02 文本接受不是音频接受，生成成功也不是音频被接受；未臆造 Owner 音频接受；未对 17 条之外的候选生成；未声明音色/听感质量合格（待 Owner 审听判定）。

Created no `audition_pass`; changed no registry; enabled no runtime playback; claimed no product readiness; claimed no DEC-111 satisfaction; Batch 02 text acceptance is not audio acceptance, and a successful generation is not audio acceptance; invented no Owner audio acceptance; generated nothing beyond the 17; claimed no timbre/listening-quality pass (left to the Owner audition).

---

## 22. Redlines / 红线

dev-only 生成记录；在 Git 之外生成音频；未自愈（未安装依赖、未启动/重启服务、未下载模型）；仅经 SSH 隧道用既有 `/synthesize` 端点，未广泛浏览 `/data/joi-voice-lab/**`（未运行递归 `find /data`、未列模型目录、未复制模型/参考文件）；未改 registry JSON / `Docs/Voice_Assets/**`；未改 `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider 接口/`DuplexOrchestrator`/`turnController`/`package.json`/`package-lock.json`/`tsconfig*`/scripts/frozen exception ledger；未重启 HIMO 8891；未发 roadshow 信号；未启用运行时播放；未提升 `runtime_ready`/`runtime_enabled`/`client_visible`；未声明产品就绪；未声明 DEC-111 满足；未提交音频/模型/二进制（17 个 `.wav` 仍 gitignored，未 track/stage）；未触 Walla WEM；未改 Google Drive mirror；未建新 DEC；未改 DEC-105/111/116/117/119/120/122/123 边界。

dev-only generation record; generated audio outside Git; performed no self-heal (installed no dependency, started/restarted no service, downloaded no model); used only the existing `/synthesize` endpoint over an SSH tunnel and did not broadly browse `/data/joi-voice-lab/**` (ran no recursive `find /data`, listed no model directory, copied no model/reference file); changed no registry JSON / `Docs/Voice_Assets/**`; changed no `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider interface/`DuplexOrchestrator`/`turnController`/`package.json`/`package-lock.json`/`tsconfig*`/scripts/frozen exception ledger; did not restart HIMO 8891; sent no roadshow signal; enabled no runtime playback; promoted no `runtime_ready`/`runtime_enabled`/`client_visible`; claimed no product readiness; claimed no DEC-111 satisfaction; committed no audio/model/binary (the 17 `.wav` remain gitignored, untracked/unstaged); did not touch Walla WEM; did not edit the Google Drive mirror; created no new DEC; changed no DEC-105/111/116/117/119/120/122/123 boundary.

---

## 23. 下一推荐 WP / Next recommended WP

`WP-VOICE-MICRO-RESPONSE-BATCH02-AUDIO-AUDITION-STAGING-AND-UI`：把这 17 个已生成 `.wav` 经受治理 staging helper 落入 Git-ignored dev cache，建安全 audition 列表，并验证浏览器能否播放 canonical 24 kHz WAV（DEC-123 §14）；随后 `WP-VOICE-MICRO-RESPONSE-BATCH02-OWNER-AUDIO-VERDICT-RECORD`（Owner pass/reject/reroll）。不得直接进入 registry promotion 或 runtime playback。

`WP-VOICE-MICRO-RESPONSE-BATCH02-AUDIO-AUDITION-STAGING-AND-UI`: stage the 17 generated `.wav` via the governed staging helper into a Git-ignored dev cache, build a safe audition list, and verify whether browsers can play the canonical 24 kHz WAV (DEC-123 §14); then `WP-VOICE-MICRO-RESPONSE-BATCH02-OWNER-AUDIO-VERDICT-RECORD` (Owner pass/reject/reroll). Must not jump directly to registry promotion or runtime playback.

---

## 24. 参考 / References

- `Docs/162`（DEC-123：Batch 02 音频生成计划）。
- `Docs/161`（Batch 02 Owner 文本评审记录：17 条 `accepted_text`）。
- `Docs/160`（Batch 02 文本审阅准备包）。
- `Docs/141`（canonical CosyVoice3 常驻验真：`joi-cosyvoice3-opc-a1` @ 8897、`Fun-CosyVoice3-0.5B`、24000 Hz、参考音；OPC 经 SSH 隧道访问）。
- `Docs/153`（Batch 01 资产可听 audition：staging helper、dev 路由、float WAV 浏览器风险）。
- 运行期 evidence：`/tmp/joi_b02_evidence.json`（非 Git）。
- 基线 `97cdaf2`。

- `Docs/162` (DEC-123: Batch 02 audio generation plan).
- `Docs/161` (Batch 02 Owner text review record: 17 `accepted_text`).
- `Docs/160` (Batch 02 text review prep packet).
- `Docs/141` (canonical CosyVoice3 resident verification: `joi-cosyvoice3-opc-a1` @ 8897, `Fun-CosyVoice3-0.5B`, 24000 Hz, reference voice; OPC reached over an SSH tunnel).
- `Docs/153` (Batch 01 audible audition: staging helper, dev route, float-WAV browser risk).
- Runtime evidence: `/tmp/joi_b02_evidence.json` (non-Git).
- Baseline `97cdaf2`.
