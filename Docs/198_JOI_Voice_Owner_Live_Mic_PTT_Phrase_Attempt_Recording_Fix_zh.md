# Doc 198 — JOI 语音 Owner 现场麦克风 PTT 逐句记录修复

# Doc 198 — JOI Voice Owner Live-Mic PTT Phrase-Attempt Recording Fix

> 文档类型：实现记录（dev-only;`WP-VOICE-OWNER-LIVE-MIC-PTT-PHRASE-ATTEMPT-RECORDING-FIX`;仅客户端;PTT 基线由 **session-level** 升级为 **phrase-attempt-level**)。
> Document type: implementation record (dev-only; `WP-VOICE-OWNER-LIVE-MIC-PTT-PHRASE-ATTEMPT-RECORDING-FIX`; client-only; upgrades the PTT baseline from a **session-level** report to a **phrase-attempt-level** ledger).

---

## 1. 标题与判定 / Title & verdict

**判定 / Verdict：`PTT_PHRASE_ATTEMPT_RECORDING_FIXED_OWNER_LIVE_VERIFY_PENDING`。**

本 WP 修复 Doc 194/195 PTT 基线的核心缺陷：**报告只在 session 级别记录一条 ASR 结果**。现在每一次 PTT 按下/松开都会**自动**形成一条独立的 phrase attempt，append 到导出 JSON 的 `asr[]`，永不被后一次覆盖。全部限定在 DEC-128 / DEC-130 已授权的 dev-client 面（`public/**` + 纯 `src/voice/**` 助手 + tests），**零冻结路径改动**。

This WP fixes the core defect of the Doc 194/195 PTT baseline: **the report recorded only one ASR result at session level**. Now every PTT press/release **automatically** forms one independent phrase attempt, appended to the exported `asr[]` ledger and never overwritten by the next one. Strictly on the DEC-128 / DEC-130-authorized dev-client surface (`public/**` + pure `src/voice/**` helpers + tests), with **zero frozen-path edits**.

---

## 2. 为什么之前 5 句只记录了 1 条 / Why 5 phrases only produced 1 record

旧实现里，PTT 捕获是 **session 级**的：`startCaptureSession` 起一个会话，所有帧累加到同一组计数器；ASR 结果**只**通过手动点击「Record ASR result」按钮调用 `recordAsrBaseline()` 入库。它把单一的 `lastUserFinal`（最近一次 `turn_finished.transcript.text_final`）作为一条标注压入 `asrBaseline[]`。

- Owner 说了 5 句，但只点了 1 次 Record → `asrBaseline[]` 只有 1 条。
- 没有任何机制把「一次 PTT 按住-松开」绑定成「一条 attempt」，也没有自动捕获每句的 `text_final`。
- 因此报告是 session-level，不是 phrase-attempt-level。

In the old design, PTT capture was **session-scoped**: `startCaptureSession` opened one session and every frame fed the same accumulators; ASR results entered the report **only** via the manual "Record ASR result" button calling `recordAsrBaseline()`, which pushed the single `lastUserFinal` (the most recent `turn_finished.transcript.text_final`) into `asrBaseline[]`. The Owner spoke five times but clicked Record once, so only one row existed. Nothing bound a press/release pair to an attempt, and no per-phrase `text_final` was auto-captured — hence a session-level (not phrase-attempt-level) report.

---

## 3. 是否已实现 per-phrase append / Is per-phrase append implemented

**是。** 引入了一个 append-only 的 phrase-attempt 账本（ledger）。生命周期：

- **PTT 按下 → `beginPhraseAttempt()`**：分配 `phraseAttemptId`(`ptt-1`/`ptt-2`/…)、快照 `expectedPhrase`、`startedAt`、`chunkFirstSeq`，并重置 per-phrase 状态。
- **PTT 松开 → 发送 bounded 静音尾 → 静音尾排空后 `finalizeActivePhraseAttempt()`**：记录 `endedAt`、`chunkLastSeq`、`chunkCount`，并**仅**从本句的 chunk 窗口派生 per-phrase 捕获完整性（energy/silenceRatio/duplicate/clipping/seqMonotonic/spanMs/chunksPerSec），push 到 `phraseAttempts[]`，状态置 `awaiting`。
- 导出 JSON 的 `asr[]` = `phraseAttempts.slice()`，所以 5 次 PTT = 5 条，永不互相覆盖、永不只剩最后一条。

**Yes.** An append-only phrase-attempt ledger was introduced. On PTT press, `beginPhraseAttempt()` assigns `phraseAttemptId`, snapshots `expectedPhrase` / `startedAt` / `chunkFirstSeq`, and resets per-phrase state. On PTT release, the bounded silence tail is sent and, once it drains, `finalizeActivePhraseAttempt()` records `endedAt` / `chunkLastSeq` / `chunkCount`, derives per-phrase capture integrity from **only this phrase's chunk window**, pushes to `phraseAttempts[]` with status `awaiting`. The exported `asr[]` is the ledger slice, so five presses yield five entries — never overwritten, never last-only.

每条 phrase attempt 字段 / Each phrase attempt carries:

```json
{
  "phraseAttemptId": "ptt-2",
  "expectedPhrase": "你叫什么名字",
  "startedAt": 1739000000000,
  "endedAt": 1739000003200,
  "chunkFirstSeq": 60,
  "chunkLastSeq": 178,
  "chunkCount": 119,
  "chunksPerSec": 49.7,
  "spanMs": 2380,
  "seqMonotonic": true,
  "duplicateFrameSuspect": 0,
  "duplicateFrameSuspicion": false,
  "energy": { "min": 90, "max": 8800, "mean": 2600 },
  "clippingCount": 0,
  "silenceRatio": 0.41,
  "asrText": "你叫什么名字",
  "asrFinalMs": null,
  "asrStatus": "received",
  "degenerate": { "repeatedCharRun": false, "repeatedTokenRun": false, "mostlyPunctuation": false, "emptyFinal": false },
  "subjective": "pass",
  "notes": "",
  "autoRecorded": true
}
```

`asrStatus` 取值 / values：`awaiting`（已发送、未收到 final）→ `received` / `empty` / `degenerate`（收到 final 后按转写分类）/ `timeout`（bounded 等待窗内无 final）。

---

## 4. 是否自动记录 ASR result / Is the ASR result auto-recorded

**是，自动。** `debug.html` 的 `turn_finished` 处理器在拿到 `transcript.text_final` 后调用 `voice.resolvePhraseAttemptAsr({ asrText })`，把该 final 绑定到**当前 pending** 的 attempt，自动写入 `asrText` + degenerate flags + 终态 `asrStatus`，无需点击任何按钮。

- 「Record ASR result」按钮已改名为 **「Annotate last attempt」**，降级为**补记/加注**通道：给最近一条 attempt 加 `notes` / 主观判定;仅当该 attempt 仍缺转写（`awaiting`/`timeout`）时才允许手动补填文本。它不再是唯一入库路径。
- bounded 等待超时 `ASR_ATTEMPT_TIMEOUT_MS = 12000ms`：松开后若 12s 内无 final，attempt 自动标 `timeout`（仍是独立一条，不丢）。

**Yes, automatically.** The `debug.html` `turn_finished` handler calls `voice.resolvePhraseAttemptAsr({ asrText })` on each `transcript.text_final`, binding it to the currently pending attempt and writing `asrText` + degenerate flags + final `asrStatus` with no clicks. The old "Record ASR result" button is renamed **"Annotate last attempt"** and demoted to a supplement path (notes / subjective; manual transcript fill only when the attempt is still `awaiting`/`timeout`). A bounded `ASR_ATTEMPT_TIMEOUT_MS = 12000ms` wait flips an unanswered attempt to `timeout` (still its own row, never dropped).

---

## 5. 是否仍无原始音频导出 / Is there still no raw audio export

**仍然没有。** 报告**只**含 metadata（seq / 时间戳 / 轻量 checksum / energy / peak）+ ASR 转写文本 + 派生统计。从不写 `pcm16Base64` / base64 / 任何音频负载。新增单测断言多-attempt 报告里**不出现** `pcm16Base64` 与 `base64`。本 WP 不提交任何音频/模型/二进制。

**Still none.** The report contains ONLY metadata (seq / timestamp / lightweight checksum / energy / peak) + ASR transcript text + derived stats. It never writes `pcm16Base64` / base64 / any audio payload. A new unit test asserts a multi-attempt export contains neither `pcm16Base64` nor `base64`. No audio/model/binary is committed.

---

## 6. 允许修改范围与实际改动 / Allowed surface & actual edits

允许 / Allowed：`public/debug-console-owner-continuous-voice.js`、`public/debug.html`、`src/voice/liveMicCaptureIntegrityReport.ts`、相关 UI/voice tests、本新文档、`Docs/DOC_MANIFEST.json`、`CHANGELOG.md`、`WORKING_ON.md`。

- `src/voice/liveMicCaptureIntegrityReport.ts`：新增 `AsrAttemptStatus` 类型与纯函数 `classifyAsrAttemptStatus(asrText, flags?)`（empty / degenerate / received 分类）。
- `public/debug-console-owner-continuous-voice.js`：新增 phrase-attempt 账本与生命周期函数（`beginPhraseAttempt` / `finalizeActivePhraseAttempt` / `resolvePhraseAttemptAsr` / `markPendingAsrTimeout` / `annotatePhraseAttempt` / `setExpectedPhrase` / `setSubjective` / `getPhraseAttempts`）；`setPttHeld` 接入按下→begin、松开→（静音尾排空后）finalize;`exportCaptureReport.asr` 改为账本切片;`getCaptureState` 暴露 `attemptCount` / `targetAttempts` / `lastAttempt` / pending 状态;`recordAsrBaseline` 改为补记/兜底入口;`resetCaptureCounters` 一并清空账本。timer 助手对无 `setTimeout` 的测试沙箱安全降级。
- `public/debug.html`：`turn_finished` 自动 `resolvePhraseAttemptAsr`;PTT 按下前 stage 期望短语 + 主观判定;新增「Attempt N/5 + 当前句状态」进度行（`#pttBaselineAttempt`）与 notes 输入（`#pttBaselineNotes`）;Record 按钮改为「Annotate last attempt」。
- tests：`tests/voice/liveMicCaptureIntegrityReport.test.ts` 增加 `classifyAsrAttemptStatus` 用例;`tests/ui/debugConsoleOwnerContinuousVoice.test.ts` 增加 phrase-attempt 套件（5 条独立 attempt 不覆盖、分类、超时、自动入库、补记不覆盖、进度、无原始音频、debug.html 接线断言）。

禁止项均遵守 / All prohibitions honored：未改 `turnController` / `DuplexOrchestrator` / WebSocket schema / provider interface / registry;未启用 production playback;未提交音频/模型/二进制;未触 Walla WEM;未 reset / stash / clean / checkout。

---

## 7. 验证 / Verification

- 单元测试 / unit tests：`npm run test:unit` → **119 files, 2601 passed, 2 skipped**（含新增 phrase-attempt 套件与纯分类用例）。
- Lint：edited files 无 lint 错误。
- 治理 / governance：production 默认仍 `false`;micro-response 仍 off;报告无原始音频。

---

## 8. Owner 下一轮测试步骤 / Owner next live-test steps

1. 确认真实 provider 链路已恢复（SenseVoice ASR + CosyVoice TTS 隧道在线;否则 `asr` 文本会空）。
2. 真浏览器戴耳机打开
   `http://127.0.0.1:<PORT>/?duplexDevLoopV0=1&ownerContinuousVoiceV0=1&realtimeLatencyV0=1&liveMicPttBaselineV0=1`。
3. 「③ 现场麦克风 PTT 基线」卡片 → 先**强制刷新**（取新前端）→ Start mic (baseline)。
4. 依 Doc 194 §8 逐条：在「期望短语」填入本句 → 选 pass/fail → **按住 Hold PTT 说一句 → 松开** → 看进度行从 `attempt N/5` 自增、`last ptt-N [received/…]` 出现（自动入库，**无需点按钮**）。重复 5 句。
5. 如需补记主观判定/notes，点「Annotate last attempt」。
6. Export mic capture report → 回贴 JSON：应有 **5 条 `asr[]`**，每条含 `phraseAttemptId` / `expectedPhrase` / `asrText` / `asrStatus` / chunk 计数 / 时间 / degenerate / duplicate / notes。
7. 决策树 / decision tree：
   - 若 PTT 每句 `asrStatus` 多为 `empty`/`degenerate`/`timeout` 且 chunk/energy 正常 → 客户端捕获到 ASR 之间的链路问题（服务端 endpointing 或 provider）。
   - 若 5 句 `asrStatus=received` 且转写正确，但连续对话仍迟/卡 → 指向**服务端 endpointing**，届时才起 `WP-VOICE-REALTIME-DUPLEX-MULTITURN-TURN-LIFECYCLE-FIX-DEC`(frozen → DEC)。

Open `…&liveMicPttBaselineV0=1` in a real browser with headphones, hard-refresh, Start mic (baseline), then for each Doc 194 §8 phrase: type the expected phrase, pick pass/fail, press-and-hold Hold PTT, speak, release — the progress line auto-increments `attempt N/5` and shows `last ptt-N [received/…]` with no button click. Export and paste the JSON: it must contain five `asr[]` rows, each with the full per-attempt fields. If most attempts are `empty`/`degenerate`/`timeout` while chunk/energy look healthy, the break is between client capture and ASR (server endpointing / provider); if all five are `received` with correct text yet continuous dialog still stalls, that points to server endpointing — only then raise `WP-VOICE-REALTIME-DUPLEX-MULTITURN-TURN-LIFECYCLE-FIX-DEC`.

---

## 9. 现场首测勘误与绑定加固 / Live first-run erratum & binding hardening

Owner 第一轮现场 5 句导出（session `ptt-3634-8be5`）暴露了首版实现的一个真实缺陷。**好消息**：5 条 attempt 全部独立入库（per-phrase append 生效），服务端日志确认 5 个 turn 全部完成（session `debug-fv8ad8`，5 条 `[CosyVoiceTTS] completed`）。**坏消息**：只有 ptt-1/ptt-5 拿到转写，ptt-2/3/4 全是 `timeout`。

**关键证据 / Key evidence**：ptt-2/3/4 的 `endedAt` 与下一条的 `startedAt` **逐毫秒相同** → 这三句不是在静音尾排空后正常 finalize，而是被「下一次按下」的安全路径强制 finalize 的。同时全程 chunk 速率仅 14–30/s（期望 ~50/s）→ 浏览器对非聚焦页签的定时器/音频回调节流，把 2.4s 静音尾拉长了数秒。首版把 finalize 挂在「静音尾排空」的 `setInterval` 上：节流时 attempt 长期不 finalize → 服务端 `text_final` 到达时 `pendingAsrAttemptId` 为空被丢弃 → 强制 finalize 后再等 12s 等一个早已路过的 final → `timeout`。

The Owner's first live 5-phrase export exposed a real defect: all five attempts WERE independently recorded and the server log confirms all five turns completed, but only ptt-1/ptt-5 carried text. ptt-2/3/4's `endedAt` equals the NEXT attempt's `startedAt` to the millisecond — they were force-finalized by the next press, not by the silence-tail drain, because background-tab throttling stretched the 2.4s tail (chunk rates 14–30/s vs ~50/s expected). The server final then arrived with no pending attempt and was dropped; the forced finalize armed a 12s wait for a final that had already passed → `timeout`.

**加固 / Hardening（同 WP 范围内的修复）**：

1. **finalize 移到松开瞬间**：`setPttHeld(false)` 立即 `finalizeActivePhraseAttempt()`（话语窗口=按下→松开），静音尾只作为服务端 VAD 收尾粮，不再承担记账职责;pending 窗口在 final 到达前 3–6s 就已就位。
2. **早到 final 暂存**：final 在 attempt 仍 ACTIVE 时到达（按住中服务端提前断句）→ 暂存 `pendingEarlyFinal`,finalize 时立即套用,不丢弃。
3. **迟到 final 回收**：final 在超时后到达 → 回收到最近一条无转写的 `timeout`/`awaiting` attempt,标注 `late_final_after_timeout`,证据不静默丢失;空文本不回收（防误绑）。
4. **pending 被取代时立即定级**：下一条 finalize 时,上一条仍 `awaiting` → 立即标 `timeout` + `superseded_by_next_attempt`,不再永久悬挂。
5. **timer 安全降级**：静音尾/超时定时器在无 timer 环境（测试沙箱）下安全跳过,finalize 不受影响。

Hardening (within this WP's surface): finalize now fires AT release (the tail is server-VAD food only); a final arriving while the attempt is still active is stashed and applied at finalize; a late final is recovered onto the most recent transcript-less timed-out attempt with a `late_final_after_timeout` note (empty late finals are dropped, never misbound); a superseded pending flips to `timeout` + `superseded_by_next_attempt` immediately; timers degrade safely. New regression tests cover all five paths.

**对 Owner 的提示 / Owner note**：测试期间请保持页签前台聚焦——节流也会拉低 chunk 速率并推迟服务端收尾;本次 14–30/s 的低速率即此环境效应,非麦克风捕获缺陷（ptt-5 的长句转写完全正确佐证了捕获质量）。

### 9.1 加固后第二轮现场结果（2026-06-10,HEAD `4b2b42b`）/ Post-hardening live run 2

Owner 页签前台聚焦重跑 5 句（session `ptt-6510-88ig`）,加固全部按设计生效:

- **`asr.length` = 5,5/5 `received`,0 timeout**——ptt-3/ptt-5 经 `late_final_after_timeout` 回收（整条 `turn_finished` 含 LLM+TTS 在松开后 >12s 到达,与 Doc 185 TTS 主导时延一致,非 ASR endpointing 卡住）。
- per-attempt chunk 速率 41.4–51.3/s ≈ 标称 50/s（聚焦后恢复）;句间 gap 恰为 120 chunks = 静音尾,在 attempt 窗口之外,符合 finalize-at-release 设计。
- 零重复帧、零削顶、seq 单调、无 `我我我/在在在` 退化。
- ASR:ptt-3/4/5 逐字正确;ptt-1「哇。」/ ptt-2「什么原是吧。」疑似短句识别不佳——原话**按 Owner 预设测试顺序推定为「你听得到我吗」「你叫什么名字」,待 Owner 最终确认**（本轮 `expectedPhrase` 为空,Owner 未填输入框）。
- 结论:本 WP 的逐句记录 + 绑定加固**现场验证通过**;客户端捕获路径排除;PTT 路径无 endpointing stall 证据。下一步进入 **Continuous 模式现场复测**（详见 Doc 195 §7 / Doc 194 决策树）。

Run 2 with the tab focused (session `ptt-6510-88ig`, HEAD `4b2b42b`): 5/5 attempts `received` (two via late-final recovery — whole-pipeline latency >12s, TTS-dominant, not an endpointing stall); per-attempt chunk rates ≈50/s; zero duplicates/clipping/degenerate output; ptt-3/4/5 verbatim correct, ptt-1/2 suspected poor short-phrase ASR (spoken phrases inferred from the Owner's preset test order, **pending Owner confirmation**). The per-phrase recording + binding hardening is live-verified; client capture is ruled out; next is the Owner continuous-mode retest.

---

## 10. 红线 / Redlines

- 本 WP **不**对服务端 VAD/ASR endpointing 下结论，也**不**起 frozen DEC;只把客户端 PTT 基线证据从 session 级精确到逐句级。
- 在 ASR/TTS provider 未恢复前，任何 `asrStatus` 多为 `empty`/`timeout` 的报告**不能**用于判定 ASR 模型质量。
- This WP draws **no** server-side endpointing conclusion and raises **no** frozen DEC; it only sharpens client PTT baseline evidence from session-level to per-phrase. Reports dominated by `empty`/`timeout` are NOT valid ASR-quality evidence until the provider link is confirmed up.
