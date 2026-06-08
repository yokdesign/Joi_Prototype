# Doc 171 — JOI 语音 Micro-Response Batch 02 Reroll 音频审听暂存与 dev-only 审听 UI（RR-PRE-004-B）

# Doc 171 — JOI Voice Micro-Response Batch 02 Reroll Audio Audition Staging & Dev-only Review UI (RR-PRE-004-B)

> 文档类型：dev-only 审听暂存 + UI 实现记录。结果 = COMPLETED：把 Doc 170 的 3 个 `RR-PRE-004-B` attempt 暂存进 Git-ignored dev 缓存，新增 dev-only 手动审听 UI 模块，经临时只读本机服务器开页验证可播放；无运行时播放、无 registry 改动、无 Owner 裁决记录。
> Document type: dev-only audition staging + UI implementation record. Result = COMPLETED: staged the 3 `RR-PRE-004-B` attempts from Doc 170 into the Git-ignored dev cache, added a dev-only manual audition UI module, and verified playability by serving the page over a temporary read-only localhost server; no runtime playback, no registry change, no Owner verdict of record.

This is a dev-only audition staging + UI implementation record.

这是一份 dev-only 审听暂存 + UI 实现记录。

---

## 1. 标题 / Title

`WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-AUDIO-AUDITION-AND-VERDICT`（审听暂存 + UI 部分）。把 Doc 170 生成的 reroll 候选 `RR-PRE-004-B`（`我没走，就在这儿`，`MRX-PRE-004` 替换文本）的 3 个同文本 attempt 暂存进受治理 dev 缓存，并以 dev-only 手动审听 UI 暴露给 Owner 试听。**结果：3/3 暂存（sha 逐字节一致），UI 渲染 3 个 `<audio controls preload="none">`，临时服务器 3/3 音频 + 页面 200，遍历被拦。**

`WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-AUDIO-AUDITION-AND-VERDICT` (audition staging + UI part). Stage the 3 same-text attempts of the reroll candidate `RR-PRE-004-B` (`我没走，就在这儿`, the replacement text for `MRX-PRE-004`) generated in Doc 170 into the governed dev cache, and expose them to the Owner via a dev-only manual audition UI. **Result: 3/3 staged (byte-for-byte sha match), UI renders 3 `<audio controls preload="none">`, the temp server returns 200 for the page + 3/3 audio with traversal blocked.**

---

## 2. 状态 / Status

COMPLETED（dev-only 审听暂存 + UI）。3 个 attempt 暂存进 `artifacts/tts-audio/micro_response_dev/`，新增自包含 dev-only 模块 + debug.html 单行 script + 7 条测试。全部 `audition_status=pending`、`registry_status=not_promoted`、`runtime_ready=no`。

COMPLETED (dev-only audition staging + UI). 3 attempts staged into `artifacts/tts-audio/micro_response_dev/`, plus a self-contained dev-only module + a one-line debug.html script + 7 tests. All are `audition_status=pending`, `registry_status=not_promoted`, `runtime_ready=no`.

This stages audio outside Git. This does not mutate registry metadata. This does not create `audition_pass`. This does not enable runtime playback. This does not record an Owner verdict. This does not satisfy DEC-111. No audio/model/binary was committed to Git.

本次在 Git 之外暂存音频。这不改动 registry 元数据。这不创建 `audition_pass`。这不启用运行时播放。这不记录 Owner 裁决。这不满足 DEC-111。没有音频/模型/二进制被提交进 Git。

---

## 3. 执行上下文 / Execution context

执行侧：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI；repo `/home/agent/Joi_Prototype`。审听页经临时只读本机服务器 `127.0.0.1:8896` 提供（服务 `public/` 静态件 + 把 `/audio/tts-audio/micro_response_dev/<file>.wav` 映射到 Git-ignored dev 缓存）；在 Cursor 内嵌浏览器打开。无 OPC/TTS 调用，无 HIMO 8891 重启，无 roadshow 信号。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI; repo `/home/agent/Joi_Prototype`. The audition page was served over a temporary read-only localhost server `127.0.0.1:8896` (serving `public/` static files and mapping `/audio/tts-audio/micro_response_dev/<file>.wav` to the Git-ignored dev cache); opened in the Cursor embedded browser. No OPC/TTS call, no HIMO 8891 restart, no roadshow signal.

---

## 4. 基线 / Baseline

`6c3f347 docs(voice): generate batch 02 reroll audio (RR-PRE-004-B)`（= `origin/main`），对应 Doc 170（reroll 音频生成记录）。

`6c3f347 docs(voice): generate batch 02 reroll audio (RR-PRE-004-B)` (= `origin/main`), corresponding to Doc 170 (reroll audio generation record).

---

## 5. 范围 / Scope

新增本记录文档 + manifest + CHANGELOG + WORKING_ON；新增 dev-only UI 模块 `public/debug-console-micro-response-batch02-reroll-audition-review.js`；`public/debug.html` 追加 1 行 script；新增测试 `tests/ui/debugConsoleMicroResponseBatch02RerollAuditionReview.test.ts`；在 Git-ignored dev 缓存写入 3 个 `.wav`。未改 registry JSON、`Docs/Voice_Assets/**`、`src/**`、endpoint/route/WebSocket/provider/`DuplexOrchestrator`/`turnController`。

Adds this record document + manifest + CHANGELOG + WORKING_ON; adds the dev-only UI module `public/debug-console-micro-response-batch02-reroll-audition-review.js`; appends 1 script line to `public/debug.html`; adds the test `tests/ui/debugConsoleMicroResponseBatch02RerollAuditionReview.test.ts`; writes 3 `.wav` into the Git-ignored dev cache. Changes no registry JSON, `Docs/Voice_Assets/**`, `src/**`, endpoint/route/WebSocket/provider/`DuplexOrchestrator`/`turnController`.

---

## 6. 来源 / Source

- 资产来源：Doc 170（reroll 音频生成记录），3 个 attempt `RR-PRE-004-B_a1/a2/a3`，sha256 a1 `91b96e03…` / a2 `d559976e…` / a3 `d33b8b51…`，均 24000 Hz mono PCM16。
- 设计对齐：Doc 164（Batch 02 审听 UI），复用其 staging + dev 路由 + 安全 URL 校验 + 无 autoplay/无编程播放 + localStorage + JSON 导出模式。
- 上游决定：DEC-125（Doc 168，≤3 attempt）、DEC-123（Doc 162，审听走受治理 staging + 只读 dev 路由 + 手动）。

- Asset source: Doc 170 (reroll audio generation record), 3 attempts `RR-PRE-004-B_a1/a2/a3`, sha256 a1 `91b96e03…` / a2 `d559976e…` / a3 `d33b8b51…`, all 24000 Hz mono PCM16.
- Design alignment: Doc 164 (Batch 02 audition UI), reusing its staging + dev route + safe-URL validation + no-autoplay/no-programmatic-play + localStorage + JSON export pattern.
- Upstream decisions: DEC-125 (Doc 168, ≤3 attempts), DEC-123 (Doc 162, audition via governed staging + read-only dev route + manual).

---

## 7. 暂存 / Staging

把 3 个 attempt 从 `artifacts/tts-audio/micro_response_batch02_reroll_generated/` 复制进 dev 缓存 `artifacts/tts-audio/micro_response_dev/`（复制后逐个 sha256 比对源=目标，3/3 一致；dev 缓存计数 40 → 43）。两目录均在 `.gitignore` `artifacts/` 下（`git check-ignore` 命中，`git status` 不可见）。

The 3 attempts were copied from `artifacts/tts-audio/micro_response_batch02_reroll_generated/` into the dev cache `artifacts/tts-audio/micro_response_dev/` (post-copy sha256 compared source==target, 3/3 match; dev cache count 40 → 43). Both directories are under the `.gitignore` `artifacts/` rule (`git check-ignore` matched, invisible to `git status`).

---

## 8. UI 模块 / UI module

新增自包含 dev-only 模块 `public/debug-console-micro-response-batch02-reroll-audition-review.js`（注册 `micro_response_batch02_reroll_audition_review`，version `micro-response-batch02-reroll-audition-review-v1`），经既有 debug-console 扩展槽渲染。UI：标题 `Batch 02 reroll audition · RR-PRE-004-B（我没走，就在这儿）` + 「Reroll for MRX-PRE-004 / Dev-only / Manual audition / No runtime playback」+ 引导语「listen to the 3 same-text attempts and pass at most one … reject all or reroll if none is warm enough (DEC-125 ≤3 budget)」；3 张卡片，每张含 category/speed/intensity/length pill、安全 URL 文本、`<audio controls preload="none">`（无 autoplay、无 loop、无编程 `play()`）、verdict 下拉（pending/pass/reject/reroll/blocked）、可选标签（warmer_ok/still_too_flat/too_robotic/too_intimate/too_therapeutic/needs_shorter/needs_warmer）、备注；底部 JSON 导出（含 `wp`/`candidate_id`/`reroll_for`/`guidance`/counts）。verdict 仅存 localStorage（key `joi.microResponse.batch02.reroll.auditionVerdicts.v1`），不写后端。playback URL 经 `validatePlaybackUrl` 强校验（前缀、`..`/反斜杠/百分号转义/协议/`/data`/绝对盘符全拒，文件名须匹配 `^[A-Za-z0-9_-]{3,96}\.wav$`）。

Added the self-contained dev-only module `public/debug-console-micro-response-batch02-reroll-audition-review.js` (registers `micro_response_batch02_reroll_audition_review`, version `micro-response-batch02-reroll-audition-review-v1`), rendered through the existing debug-console extension slot. UI: title `Batch 02 reroll audition · RR-PRE-004-B（我没走，就在这儿）` + "Reroll for MRX-PRE-004 / Dev-only / Manual audition / No runtime playback" + guidance "listen to the 3 same-text attempts and pass at most one … reject all or reroll if none is warm enough (DEC-125 ≤3 budget)"; 3 cards, each with category/speed/intensity/length pills, safe-URL text, `<audio controls preload="none">` (no autoplay, no loop, no programmatic `play()`), a verdict dropdown (pending/pass/reject/reroll/blocked), optional tags (warmer_ok/still_too_flat/too_robotic/too_intimate/too_therapeutic/needs_shorter/needs_warmer), and a note; a JSON export at the bottom (with `wp`/`candidate_id`/`reroll_for`/`guidance`/counts). Verdicts persist only in localStorage (key `joi.microResponse.batch02.reroll.auditionVerdicts.v1`), with no backend write. The playback URL is strictly validated by `validatePlaybackUrl` (prefix; `..`/backslash/percent-escape/protocol/`/data`/absolute-drive all rejected; filename must match `^[A-Za-z0-9_-]{3,96}\.wav$`).

`public/debug.html` 在 batch02 审听 script 后追加 1 行 `<script src="/debug-console-micro-response-batch02-reroll-audition-review.js"></script>`。

`public/debug.html` appends one line `<script src="/debug-console-micro-response-batch02-reroll-audition-review.js"></script>` after the batch02 audition script.

---

## 9. 服务与开页验证 / Serving & open verification

临时只读本机服务器 `/tmp/joi_reroll_audition_server.py`（`127.0.0.1:8896`，仅 GET/HEAD，no-store，遍历/不安全名拒绝）。验证：`GET /debug.html` 200 `text/html`；`GET /debug-console-micro-response-batch02-reroll-audition-review.js` 200 `application/javascript`；3 个 attempt `GET …/RR-PRE-004-B_a{1,2,3}.wav` 200 `audio/wav`（165164/153644/156524 B，与 Doc 170 字节一致）；遍历 `…/../../../etc/passwd` → 404。Cursor 内嵌浏览器打开后，CDP 探测确认 reroll 区块渲染：`audios=3`、`selects=3`、heading 正确、3 条 src 指向 dev 路由。

A temporary read-only localhost server `/tmp/joi_reroll_audition_server.py` (`127.0.0.1:8896`, GET/HEAD only, no-store, traversal/unsafe-name rejected). Verified: `GET /debug.html` 200 `text/html`; `GET /debug-console-micro-response-batch02-reroll-audition-review.js` 200 `application/javascript`; the 3 attempts `GET …/RR-PRE-004-B_a{1,2,3}.wav` 200 `audio/wav` (165164/153644/156524 B, matching Doc 170 bytes); traversal `…/../../../etc/passwd` → 404. After opening in the Cursor embedded browser, a CDP probe confirmed the reroll section rendered: `audios=3`, `selects=3`, correct heading, and 3 srcs pointing to the dev route.

---

## 10. 测试 / Tests

新增 `tests/ui/debugConsoleMicroResponseBatch02RerollAuditionReview.test.ts`（7 条，全过）：debug.html script 顺序；api 暴露 + 恰好 3 个 attempt + 安全 URL；不安全/遍历/协议/绝对/lab URL 全拒；导出默认全 pending；verdict/tags/note 归一；渲染 3 个 `preload=none` 控件且从不 autoplay/`play()`；扩展槽恰好注册一次。回归：既有 `debugConsoleMicroResponseBatch02AuditionReview.test.ts` 仍 7/7 通过（合计 14/14）。

Added `tests/ui/debugConsoleMicroResponseBatch02RerollAuditionReview.test.ts` (7 tests, all pass): debug.html script order; api exposure + exactly 3 attempts + safe URLs; unsafe/traversal/protocol/absolute/lab URLs all rejected; export defaults to all pending; verdict/tags/note normalization; renders 3 `preload=none` controls and never autoplays/`play()`; the extension slot registers exactly once. Regression: the existing `debugConsoleMicroResponseBatch02AuditionReview.test.ts` still passes 7/7 (14/14 total).

---

## 11. 清理 / Cleanup

临时审听服务器在 Owner 完成审听后关闭；`/tmp/joi_reroll_audition_server.py` 为临时件（非 Git）。Doc 170 的运行期 evidence `/tmp/joi_reroll_evidence.json` 保留供 Owner 裁决记录 WP。3 个 `.wav` 保留于 Git-ignored dev 缓存与生成目录，供审听/裁决使用，不提交。

The temporary audition server is closed after the Owner finishes auditioning; `/tmp/joi_reroll_audition_server.py` is a temporary file (non-Git). Doc 170's runtime evidence `/tmp/joi_reroll_evidence.json` is retained for the Owner verdict record WP. The 3 `.wav` are kept in the Git-ignored dev cache and the generation directory for audition/verdict use and are not committed.

---

## 12. Owner 审听状态 / Owner audition status

3 个 attempt 全部 `audition_status=pending`。本 UI 仅供手动试听并本地暂存草稿裁决，**不是** Owner 裁决记录（of record）。Owner 须从 3 个 attempt 择优 pass（至多 1 个），或全拒 / 再 reroll（受 DEC-125 ≤3 预算）。导出 JSON 后由下一 WP `…-OWNER-AUDIO-VERDICT-RECORD` 落档。

All 3 attempts are `audition_status=pending`. This UI is for manual audition and local draft verdicts only; it is **not** the Owner verdict of record. The Owner must pass the best of the 3 attempts (at most 1), or reject all / reroll again (bound by the DEC-125 ≤3 budget). After exporting the JSON, the next WP `…-OWNER-AUDIO-VERDICT-RECORD` records it.

---

## 13. Registry / 运行时 / DEC-111 状态 / Registry / Runtime / DEC-111 status

registry 未改：`MRX-PRE-004` 仍为 batch02 registry 的 `excluded_assets`（reroll）。运行时播放保持 BLOCKED，3 个 attempt 均 `runtime_ready=no`。DEC-111 仍未满足（`audition_pass` 仍 39；reroll 音频须 Owner pass + registry 提升后才计入）。

The registry is unchanged: `MRX-PRE-004` remains an `excluded_assets` (reroll) entry in the batch02 registry. Runtime playback remains BLOCKED; all 3 attempts are `runtime_ready=no`. DEC-111 is still not satisfied (`audition_pass` still 39; reroll audio counts only after an Owner pass + registry promotion).

---

## 14. 非声明 / Non-claims

未创建 `audition_pass`；未改 registry；未启用运行时播放；未记录 Owner 裁决（of record）；未声明产品就绪；未声明 DEC-111 满足；未臆造 Owner 接受；UI 渲染/可播放不是音频被接受；未声明 `MRX-PRE-004` 已恢复；未对本文本之外候选暂存或渲染。

Created no `audition_pass`; changed no registry; enabled no runtime playback; recorded no Owner verdict of record; claimed no product readiness; claimed no DEC-111 satisfaction; invented no Owner acceptance; UI rendering/playability is not audio acceptance; claimed no recovery of `MRX-PRE-004`; staged or rendered no candidate beyond this text.

---

## 15. Redlines / 红线

dev-only 审听暂存 + UI；在 Git 之外暂存音频；未调 OPC/CosyVoice/TTS；未访问 `/data/joi-voice-lab/**`；未改 registry JSON / `Docs/Voice_Assets/**`；未改 `src/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider 接口/`DuplexOrchestrator`/`turnController`/`package.json`/`package-lock.json`/`tsconfig*`/scripts/frozen exception ledger（仅改 `public/**` dev-only UI + `tests/**`）；未重启 HIMO 8891；未发 roadshow 信号；未启用运行时播放；未提升 `runtime_ready`/`runtime_enabled`/`client_visible`；未声明产品就绪；未声明 DEC-111 满足；未提交音频/模型/二进制（dev 缓存 `.wav` 仍 gitignored，未 track/stage）；未触 Walla WEM；未改 Google Drive mirror；未建新 DEC；未改 DEC-105/111/116/117/119/120/122/123/124/125 边界。

dev-only audition staging + UI; staged audio outside Git; called no OPC/CosyVoice/TTS; accessed no `/data/joi-voice-lab/**`; changed no registry JSON / `Docs/Voice_Assets/**`; changed no `src/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider interface/`DuplexOrchestrator`/`turnController`/`package.json`/`package-lock.json`/`tsconfig*`/scripts/frozen exception ledger (changed only `public/**` dev-only UI + `tests/**`); did not restart HIMO 8891; sent no roadshow signal; enabled no runtime playback; promoted no `runtime_ready`/`runtime_enabled`/`client_visible`; claimed no product readiness; claimed no DEC-111 satisfaction; committed no audio/model/binary (the dev cache `.wav` remain gitignored, untracked/unstaged); did not touch Walla WEM; did not edit the Google Drive mirror; created no new DEC; changed no DEC-105/111/116/117/119/120/122/123/124/125 boundary.

---

## 16. 下一推荐 WP / Next recommended WP

`WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-OWNER-AUDIO-VERDICT-RECORD`：忠实记录 Owner 从本 UI 导出的 reroll 裁决（择优 pass / 全拒 / 再 reroll）。若有 1 个 attempt pass，再进入 `…-REROLL-PASS-REGISTRY-PROMOTION`（用选定 attempt 替换 `MRX-PRE-004` 并提升 `audition_pass`），随后 coverage gate 重算。不得直接进入 registry promotion 或 runtime playback。

`WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-OWNER-AUDIO-VERDICT-RECORD`: faithfully record the Owner's reroll verdict exported from this UI (pass the best / reject all / reroll again). If one attempt passes, proceed to `…-REROLL-PASS-REGISTRY-PROMOTION` (replace `MRX-PRE-004` with the selected attempt and promote `audition_pass`), then recompute the coverage gate. Must not jump directly to registry promotion or runtime playback.

---

## 17. 参考 / References

- `Docs/170`（Batch 02 reroll 音频生成记录：3 个 `RR-PRE-004-B` attempt）。
- `Docs/168`（DEC-125：Batch 02 reroll 计划，≤3 attempt）。
- `Docs/164`（Batch 02 审听 UI：staging + dev 路由 + 安全 URL + 无 autoplay 模式）。
- `Docs/162`（DEC-123：审听走受治理 staging + 只读 dev 路由 + 手动）。
- 临时审听服务器：`/tmp/joi_reroll_audition_server.py`（非 Git）。
- 基线 `6c3f347`。

- `Docs/170` (Batch 02 reroll audio generation record: 3 `RR-PRE-004-B` attempts).
- `Docs/168` (DEC-125: Batch 02 reroll plan, ≤3 attempts).
- `Docs/164` (Batch 02 audition UI: staging + dev route + safe URL + no-autoplay pattern).
- `Docs/162` (DEC-123: audition via governed staging + read-only dev route + manual).
- Temporary audition server: `/tmp/joi_reroll_audition_server.py` (non-Git).
- Baseline `6c3f347`.
