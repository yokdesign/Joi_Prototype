# Doc 164 — JOI 语音 Micro-Response Batch 02 音频审听暂存与评审 UI

# Doc 164 — JOI Voice Micro-Response Batch 02 Audio Audition Staging and Review UI

> 文档类型：dev-only 审听 UI 实现记录。结果 = COMPLETED：17 条 Batch 02 生成件暂存进受治理 dev 审听缓存,经既有静态/审听机制以安全 URL 暴露在一个 dev-only 手动审听 UI,带 pass/reject/reroll/blocked 评审控件;不改 registry、不启用运行时播放。
> Document type: dev-only audition UI implementation record. Result = COMPLETED: the 17 Batch 02 generated assets are staged into the governed dev audition cache and exposed through the existing static/audition mechanism behind safe URLs in a dev-only manual audition UI with pass/reject/reroll/blocked review controls; no registry mutation; no runtime playback enablement.

This is dev-only manual audition UI.

这是一个 dev-only 手动审听 UI。

This does not enable runtime playback.

这不启用运行时播放。

This does not claim Owner verdict.

这不声称 Owner 裁决。

This does not mutate registry metadata.

这不改动 registry 元数据。

This does not satisfy DEC-111.

这不满足 DEC-111。

All Batch 02 audio assets remain Owner-audition pending.

所有 Batch 02 音频资产仍待 Owner 审听。

No audio/model/binary was committed to Git.

没有音频/模型/二进制被提交进 Git。

---

## 1. 标题 / Title

`WP-VOICE-MICRO-RESPONSE-BATCH02-AUDIO-AUDITION-STAGING-AND-REVIEW-UI`。把 Docs/163 生成的 17 条 Batch 02 音频暂存进受治理 dev 审听缓存,并在一个 dev-only 手动审听 UI 中以安全 URL 与快速评审控件暴露,供 Owner 完成审听。

`WP-VOICE-MICRO-RESPONSE-BATCH02-AUDIO-AUDITION-STAGING-AND-REVIEW-UI`. Stage the 17 Batch 02 audio assets generated in Docs/163 into the governed dev audition cache, and expose them with safe URLs and fast review controls in a dev-only manual audition UI for the Owner to complete the audition.

---

## 2. 状态 / Status

COMPLETED（dev-only 审听暂存 + UI）。17/17 暂存成功且 sha 与生成记录一致;17/17 经 8891 既有路由通过 HEAD/GET 200 与 `audio/wav` 校验;UI 列出 17 条并提供 pass/reject/reroll/blocked + 可选标签 + 备注 + JSON 导出。Owner 裁决仍为 `pending`。

COMPLETED (dev-only audition staging + UI). 17/17 staged with sha matching the generation record; 17/17 verified via the existing 8891 route with HEAD/GET 200 and `audio/wav`; the UI lists all 17 with pass/reject/reroll/blocked + optional tags + note + JSON export. Owner verdict remains `pending`.

This is dev-only manual audition UI. This does not enable runtime playback. This does not claim Owner verdict. This does not mutate registry metadata. This does not satisfy DEC-111. All Batch 02 audio assets remain Owner-audition pending. No audio/model/binary was committed to Git.

这是一个 dev-only 手动审听 UI。这不启用运行时播放。这不声称 Owner 裁决。这不改动 registry 元数据。这不满足 DEC-111。所有 Batch 02 音频资产仍待 Owner 审听。没有音频/模型/二进制被提交进 Git。

---

## 3. 执行上下文 / Execution context

执行侧：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI;repo `/home/agent/Joi_Prototype`。本 WP 全程在 HIMO 本地完成,不调用 OPC / CosyVoice / TTS,不生成或转码音频。路由检查复用 HIMO 已在运行的 8891 服务,未重启 8891。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI; repo `/home/agent/Joi_Prototype`. This WP runs entirely on HIMO locally; it does not call OPC / CosyVoice / TTS and does not generate or transcode audio. The route check reuses the already-running HIMO 8891 server; 8891 was not restarted.

---

## 4. 基线 / Baseline

起始基线 `27503fc`（`docs(voice): record batch 02 micro-response audio generation`,即 Docs/163 与 17 条 Batch 02 生成件的提交）。工作树除 `Docs/Manus_Reports/` 下已知 Walla WEM 报告外干净;该文件全程未读、未加、未删、未改、未清理、未 stash。

Starting baseline `27503fc` (`docs(voice): record batch 02 micro-response audio generation`, i.e., the commit of Docs/163 and the 17 Batch 02 generated assets). The working tree is clean except for the known Walla WEM report under `Docs/Manus_Reports/`; that file was not read, added, deleted, modified, cleaned, or stashed throughout.

---

## 5. 范围 / Scope

范围内：把 17 条已生成 `.wav` 暂存进 `artifacts/tts-audio/micro_response_dev/`(保持 Git-ignored);新增/扩展 dev-only 静态 UI(`public/**`);新增 UI 测试(`tests/ui/**`);写 docs/worklog/changelog/manifest 记录。

In scope: stage the 17 generated `.wav` files into `artifacts/tts-audio/micro_response_dev/` (kept Git-ignored); add/extend dev-only static UI (`public/**`); add UI tests (`tests/ui/**`); write docs/worklog/changelog/manifest records.

范围外:不改 `src/**`、端点/路由实现、WebSocket schema、provider 接口、`DuplexOrchestrator`、`turnController`、registry JSON、`package.json`/`package-lock.json`/`tsconfig*`/scripts;不生成/转码音频;不提交音频/模型/二进制;不声称 Owner 裁决;不声称 DEC-111 满足;不声称产品就绪。

Out of scope: no changes to `src/**`, endpoint/route implementation, WebSocket schema, provider interfaces, `DuplexOrchestrator`, `turnController`, registry JSON, `package.json`/`package-lock.json`/`tsconfig*`/scripts; no audio generation/transcoding; no committing audio/model/binary; no Owner verdict claim; no DEC-111 satisfaction claim; no product readiness claim.

---

## 6. 来源生成记录 / Source generation record

来源为 Docs/163（`WP-VOICE-MICRO-RESPONSE-BATCH02-AUDIO-GENERATION-IMPLEMENT`）。该记录确认 17/17 candidate 经 canonical CosyVoice3 生成为 24000 Hz mono RIFF/WAVE,逐条记 sha256 / bytes / sample_rate / duration,文件存于 Git-ignored 路径 `artifacts/tts-audio/micro_response_batch02_generated/`。本 WP 的暂存与路由校验均以该记录的 sha256 / bytes 为权威基准。

The source is Docs/163 (`WP-VOICE-MICRO-RESPONSE-BATCH02-AUDIO-GENERATION-IMPLEMENT`). That record confirms 17/17 candidates were generated by the canonical CosyVoice3 as 24000 Hz mono RIFF/WAVE, each with sha256 / bytes / sample_rate / duration, stored in the Git-ignored path `artifacts/tts-audio/micro_response_batch02_generated/`. Staging and route checks in this WP use that record's sha256 / bytes as the authoritative baseline.

---

## 7. 暂存摘要 / Staging summary

从 `artifacts/tts-audio/micro_response_batch02_generated/` 复制 17 条到 `artifacts/tts-audio/micro_response_dev/`,asset id 取自生成记录,与 candidate id / planned asset id 一致。复制前后逐条比对 sha256:源文件 sha 与生成记录一致,目的文件 sha 与源一致;无 collision(17 个 id 均为 dev 缓存中的新文件,Batch 01 既有的 `-001/-002/-003` 系列不受影响)。

Copied 17 assets from `artifacts/tts-audio/micro_response_batch02_generated/` into `artifacts/tts-audio/micro_response_dev/`; asset ids come from the generation record and equal candidate id / planned asset id. sha256 was compared per asset before and after copy: source sha matches the generation record and destination sha matches the source; no collision (all 17 ids are new files in the dev cache, and Batch 01's existing `-001/-002/-003` series is untouched).

验证结论:17 文件已暂存;17 文件被 Git 忽略;17 个安全 URL;17 个 sha 与生成记录一致;无额外文件被 track/stage。暂存后 dev 缓存共 40 条 `.wav`(23 Batch 01 + 17 Batch 02)。

Verification: 17 files staged; 17 files ignored by Git; 17 safe URLs; 17 sha values match the generation record; no extra files are tracked/staged. After staging the dev cache holds 40 `.wav` files (23 Batch 01 + 17 Batch 02).

17 条 asset id：

The 17 asset ids:

`MRX-THK-003`, `MRX-THK-004`, `MRX-THK-005`, `MRX-TRN-003`, `MRX-TRN-004`, `MRX-TRN-005`, `MRX-BND-003`, `MRX-BND-004`, `MRX-BND-005`, `MRX-RPR-003`, `MRX-RPR-004`, `MRX-RPR-005`, `MRX-EMO-004`, `MRX-PRE-004`, `MRX-CON-004`, `MRX-REA-004`, `MRX-ACK-004`。

---

## 8. UI 复用 / 更新摘要 / UI reuse / update summary

复用既有 debug console extension slot 机制(`public/debug-console-extension-slot.js`)与 `public/debug.html` 加载链,沿用既有 micro-response manual review observer 的安全 URL 校验范式。新增一个自包含的 dev-only 静态模块 `public/debug-console-micro-response-batch02-audition-review.js`,在 slot 中注册扩展 `micro_response_batch02_audition_review`,并在 `public/debug.html` 中于 manual review observer 之后追加一行 `<script>` 加载。未改任何 `src/**`、端点、WebSocket schema 或 provider 接口。

Reused the existing debug console extension slot mechanism (`public/debug-console-extension-slot.js`) and the `public/debug.html` load chain, following the existing micro-response manual review observer's safe-URL validation pattern. Added one self-contained dev-only static module `public/debug-console-micro-response-batch02-audition-review.js` that registers the extension `micro_response_batch02_audition_review` in the slot, with one `<script>` line appended in `public/debug.html` after the manual review observer. No `src/**`, endpoint, WebSocket schema, or provider interface was changed.

UI 列出全部 17 条 Batch 02 资产,每张卡片包含:asset id / candidate id、文本、category、intensity、length tier、安全 URL、`<audio controls preload="none">` 手动播放控件、评审选择器、可选标签复选框、备注输入。

The UI lists all 17 Batch 02 assets; each card shows: asset id / candidate id, text, category, intensity, length tier, safe URL, a `<audio controls preload="none">` manual control, a verdict selector, optional tag checkboxes, and a note input.

---

## 9. 评审控件 / Review controls

每条资产的评审选择器提供 `pending`(默认)、`pass`、`reject`、`reroll`、`blocked`。可选标签:`too_robotic`、`too_flat`、`too_intimate`、`too_therapeutic`、`needs_shorter`、`needs_warmer`。备注输入用于 reason / rewrite / issue,上限 500 字符。所有输入在 export 前经归一化:非法 verdict 归为 `pending`,未知标签丢弃,非字符串备注归为空串。

Each asset's verdict selector offers `pending` (default), `pass`, `reject`, `reroll`, `blocked`. Optional tags: `too_robotic`, `too_flat`, `too_intimate`, `too_therapeutic`, `needs_shorter`, `needs_warmer`. The note input is for reason / rewrite / issue, capped at 500 characters. All inputs are normalized before export: invalid verdicts become `pending`, unknown tags are dropped, and non-string notes become an empty string.

播放安全:仅渲染 `<audio controls preload="none">`,无 autoplay,无 `audio.play()` 编程调用,无隐藏播放。安全 URL 必须以 `/audio/tts-audio/micro_response_dev/` 开头;含 `..`、`/data`、协议头、反斜杠、`%2e/%2f/%5c/%00`、`data:`、绝对盘符路径者一律拒渲染。

Playback safety: only `<audio controls preload="none">` is rendered; no autoplay, no programmatic `audio.play()`, no hidden playback. Safe URLs must start with `/audio/tts-audio/micro_response_dev/`; anything containing `..`, `/data`, protocol prefixes, backslashes, `%2e/%2f/%5c/%00`, `data:`, or absolute drive paths is rejected from rendering.

---

## 10. 导出/复制结果格式 / Export/copy result format

UI 提供「Build / refresh export JSON」与「Copy export JSON」两个按钮,生成一个只读 textarea 的 JSON 块,涵盖全部 17 条。导出结构:`wp`、`source_generation_doc`、`scope`、`count`、`counts`(各 verdict 计数)、`exported_at_ms`(本地时间戳)、`assets[]`(每条含 `asset_id`、`candidate_id`、`text`、`category`、`intensity`、`length_tier`、`verdict`、`tags`、`note`)。导出不含任何原始路径、绝对产物路径或 `/data/joi-voice-lab/**`。

The UI provides "Build / refresh export JSON" and "Copy export JSON" buttons that produce a read-only textarea JSON block covering all 17 assets. Export shape: `wp`, `source_generation_doc`, `scope`, `count`, `counts` (per-verdict tallies), `exported_at_ms` (local timestamp), and `assets[]` (each with `asset_id`, `candidate_id`, `text`, `category`, `intensity`, `length_tier`, `verdict`, `tags`, `note`). The export contains no raw paths, no absolute artifact paths, and no `/data/joi-voice-lab/**`.

持久化:评审状态写入浏览器 `localStorage`(key `joi.microResponse.batch02.auditionVerdicts.v1`),不引入任何后端写入。本 WP 禁止服务端持久化。

Persistence: review state is written to browser `localStorage` (key `joi.microResponse.batch02.auditionVerdicts.v1`); no backend write is introduced. Server-side persistence is forbidden in this WP.

---

## 11. HTTP 路由检查 / HTTP route check

复用 HIMO 已在运行的 8891 服务(未重启),对全部 17 条做检查:HEAD=200、GET=200、`content-type: audio/wav`、字节数与 sha256 均与生成记录一致 → 17/17 OK。该路由仅为 dev 审听用途,不构成运行时播放。

Reusing the already-running HIMO 8891 server (not restarted), all 17 assets were checked: HEAD=200, GET=200, `content-type: audio/wav`, and bytes and sha256 both match the generation record → 17/17 OK. This route is for dev audition only and does not constitute runtime playback.

---

## 12. Owner 裁决状态 / Owner verdict status

Owner 裁决仍为 `pending`。本 WP 不在 docs 中设置 pass/reject/reroll/blocked。Owner 将在 UI 中填写并导出评审结果,由下一个 record WP 记录。

Owner verdict remains `pending`. This WP does not set pass/reject/reroll/blocked in docs. The Owner will fill the UI and export the review result, which the next record WP will record.

---

## 13. 仍待处理 / What remains pending

待 Owner 在 UI 完成 17 条审听并导出 JSON 结果;随后由 record WP 记录裁决;再据此决定哪些进入 `audition_pass` 提升与 registry,以及 DEC-111 覆盖重算。

Pending: the Owner completes the 17-asset audition in the UI and exports the JSON result; then a record WP records the verdict; then it decides which assets proceed to `audition_pass` promotion and registry, and triggers a DEC-111 coverage recalculation.

---

## 14. 运行时播放状态 / Runtime playback status

未启用运行时播放。无 autoplay、无编程 `audio.play()`、无隐藏播放;未改 `DuplexOrchestrator`、`turnController`、WebSocket schema 或任何端点/路由实现。This does not enable runtime playback.

No runtime playback is enabled. No autoplay, no programmatic `audio.play()`, no hidden playback; no changes to `DuplexOrchestrator`, `turnController`, WebSocket schema, or any endpoint/route implementation. This does not enable runtime playback.

---

## 15. DEC-111 覆盖状态 / DEC-111 coverage status

DEC-111 覆盖 gate 仍未满足。Batch 02 音频须经 Owner 审听、提升、再重算 gate 后方有可能满足。This does not satisfy DEC-111.

The DEC-111 coverage gate is still not satisfied. The Batch 02 audio must be auditioned by the Owner, promoted, and have the gate recalculated before it could be satisfied. This does not satisfy DEC-111.

---

## 16. 红线 / Redlines

本 WP 严守:不生成音频;不转码;不改 registry;不改 `src/**`;不改端点/路由/WebSocket;不启用运行时播放;不 autoplay / 编程播放;不声称产品就绪;不声称 DEC-111 满足;不提交音频/模型/二进制;不触碰 Walla WEM;不编辑 Google Drive 镜像。

This WP strictly holds: no audio generation; no transcoding; no registry mutation; no `src/**` change; no endpoint/route/WebSocket change; no runtime playback enablement; no autoplay / programmatic play; no product readiness claim; no DEC-111 satisfaction claim; no audio/model/binary committed; no Walla WEM touch; no Google Drive mirror edit.

---

## 17. 验证 / Validation

- `npm run build`：通过。
- `npm run test:unit -- tests/ui/debugConsoleMicroResponseBatch02AuditionReview.test.ts`：通过(7/7)。
- `npm run test:unit`：通过(全量)。
- `npm run docs:check-bilingual`：通过。
- `python3 -m json.tool Docs/DOC_MANIFEST.json`:解析通过。
- `git diff --check` / `git diff --cached --check`:无空白错误。
- `npm run after:verify`:全部通过。
- forbidden surface guard / redline term scan / audio·model·binary guard / ignored artifact check:均通过。

- `npm run build`: passed.
- `npm run test:unit -- tests/ui/debugConsoleMicroResponseBatch02AuditionReview.test.ts`: passed (7/7).
- `npm run test:unit`: passed (full suite).
- `npm run docs:check-bilingual`: passed.
- `python3 -m json.tool Docs/DOC_MANIFEST.json`: parses.
- `git diff --check` / `git diff --cached --check`: no whitespace errors.
- `npm run after:verify`: all passed.
- forbidden surface guard / redline term scan / audio·model·binary guard / ignored artifact check: all clean.

---

## 18. 下一步推荐 WP / Next recommended WP

`WP-VOICE-MICRO-RESPONSE-BATCH02-OWNER-AUDIO-VERDICT-RECORD`：在 Owner 通过本 UI 完成审听并提供导出结果后,记录 Batch 02 的 Owner 音频裁决。

`WP-VOICE-MICRO-RESPONSE-BATCH02-OWNER-AUDIO-VERDICT-RECORD`: record the Batch 02 Owner audio verdict after the Owner completes the audition through this UI and provides the exported result.

---

## 19. 参考 / References

- `Docs/163_JOI_Voice_Micro_Response_Batch02_Audio_Generation_Record_zh.md`（来源生成记录 / source generation record）
- `Docs/162_JOI_Voice_Micro_Response_Batch02_Audio_Generation_Plan_DEC_zh.md`（DEC-123）
- `Docs/161_JOI_Voice_Micro_Response_Batch02_Owner_Text_Review_Record_zh.md`（文本接受记录 / text-accepted record）
- `Docs/122_JOI_Voice_Micro_Response_Dev_Manual_Review_UI_DEC_zh.md`（dev 手动审听 UI 治理 / dev manual review UI governance）
- `Docs/120_JOI_Voice_Micro_Response_Review_Asset_Staging_DEC_zh.md`（审听资产暂存治理 / review asset staging governance）
- `public/debug-console-micro-response-batch02-audition-review.js`（本 WP 新增 UI 模块 / new UI module）
- `tests/ui/debugConsoleMicroResponseBatch02AuditionReview.test.ts`（UI 测试 / UI test）
