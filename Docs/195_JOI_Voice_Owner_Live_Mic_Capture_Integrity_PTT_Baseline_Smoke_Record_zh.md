# Doc 195 — JOI 语音 Owner 现场麦克风·PTT 捕获完整性基线·Smoke 记录

# Doc 195 — JOI Voice Owner Live-Mic · PTT Capture-Integrity Baseline · Smoke Record

> 文档类型：smoke 记录（docs-only;`STAGE-VOICE-OWNER-LIVE-MIC-CAPTURE-INTEGRITY-PTT-BASELINE` Sub-WP 3;dev-only;不提交音频/二进制）。
> Document type: smoke record (docs-only; `STAGE-VOICE-OWNER-LIVE-MIC-CAPTURE-INTEGRITY-PTT-BASELINE` Sub-WP 3; dev-only; commits no audio/binary).

---

## 1. 范围与基线 / Scope & baseline

记录 Doc 194 计划、Sub-WP 2 实现（commit `7dc5c77`）的两层 smoke：Layer A 自动结构 smoke（无浏览器、无真麦克风）+ Layer B Owner 真浏览器手测（需 Owner 执行,本无头环境无法授权真麦克风）。

Records the two-layer smoke for the Doc 194 plan + Sub-WP 2 implementation (commit `7dc5c77`): Layer A automated structural smoke (no browser, no real mic) + Layer B Owner real-browser manual test (must be run by the Owner — this headless environment cannot grant a real mic permission).

- 起始 HEAD / starting HEAD：`ead8690`;Sub-WP 1 `7991619`（Doc 194）;Sub-WP 2 `7dc5c77`（实现）。
- 验证 / verify：`after:verify` 全绿（build tsc 0 错;2586 unit passed / 2 skipped）。

---

## 2. Layer A — 自动结构 smoke / Automated structural smoke

非 Git 工具 `/tmp/joi_ptt_baseline_smoke.mjs`（用后删除,不入库）在 vm 沙箱中加载**真实** `public/debug-console-owner-continuous-voice.js`,用合成 PCM 元数据驱动 dev-only 基线捕获路径。不产生音频。

A non-Git harness `/tmp/joi_ptt_baseline_smoke.mjs` (deleted after use, never committed) loads the REAL `public/debug-console-owner-continuous-voice.js` in a vm sandbox and drives the dev-only baseline capture path with synthetic PCM metadata. No audio is produced.

命令 / Command：

```bash
node /tmp/joi_ptt_baseline_smoke.mjs
```

结果 / Result：**7/7 PASS**

| 用例 / Case | 断言 / Assertion | 结果 / Result |
| --- | --- | --- |
| S1 | 独立 gate 默认 OFF;`?liveMicPttBaselineV0=1` 才 ON / separate gate default OFF, ON only via the query | PASS |
| S2 | baseline 模式强制 `push_to_talk` 且拒绝播放（`setPlaybackActive(true)`→false,记 `playback_suppressed_baseline`） / baseline forces PTT + refuses playback | PASS |
| S3 | 捕获会话 id（`ptt-…`）;再次 start 关闭旧 track（单实例,`capture_session_replaced`）;track sampleRate 读取 / session id; restart closes old tracks; track sampleRate captured | PASS |
| S4 | 51 个发送 chunk,span 1000ms,≈50/s,序号单调 / 51 sent chunks, 1000ms span, ~50/s, monotonic | PASS（`chunksPerSec=50.00`） |
| S5 | 比特相同的非静音帧被标记为重复嫌疑 / bit-identical non-silent frames flagged | PASS（`duplicateFrameSuspect=3`） |
| S6 | 退化文本标志（重复字/重复 token/纯标点/空）命中,正常短语不命中 / degenerate-text flags hit, normal phrase does not | PASS |
| S7 | 报告无音频载荷（无 `pcm16Base64`/base64）;ASR 标注 + 退化标志在报告中 / report has NO audio payload; ASR annotation + degenerate flags present | PASS |

单测覆盖 / Unit coverage：`tests/voice/liveMicCaptureIntegrityReport.test.ts` + `tests/ui/debugConsoleOwnerContinuousVoice.test.ts` 新块（合计 83 通过）;完整 `after:verify` 全绿（2586 passed / 2 skipped）。

Unit coverage: the new pure-helper test + the new UI block (83 passing); full `after:verify` green (2586 passed / 2 skipped).

---

## 3. Layer B — Owner 真浏览器手测步骤 / Owner real-browser manual steps

本无头环境无法授权真麦克风 / 跑真声学,故 Layer B 由 Owner 在本地浏览器执行。

This headless environment cannot grant a real mic / run real acoustics, so Layer B must be run by the Owner in a local browser.

1. 以真实 provider dev server 启动（SenseVoice ASR;LLM/TTS 非必需,baseline 禁播放）。Start a real-provider dev server (SenseVoice ASR; LLM/TTS optional; playback disabled in baseline).
2. SSH 隧道把本地端口转发到该 dev server 端口（与启动端口一致）。SSH-tunnel the local port to the dev server port (matching the launch port).
3. 浏览器打开 / Open in the browser：
   `http://127.0.0.1:<PORT>/?duplexDevLoopV0=1&ownerContinuousVoiceV0=1&realtimeLatencyV0=1&liveMicPttBaselineV0=1`
4. 戴**耳机** / wear headphones,在「Live Mic PTT Baseline」卡片点 **Start mic (baseline)**（显式授权）。Click Start mic (baseline) (explicit grant).
5. 用 PTT（按住 **Hold PTT** → 说一条短语 → 松开）依次测五条短语 / use PTT for each of the five phrases：
   - `你听得到我吗`
   - `你叫什么名字`
   - `给我讲个故事`
   - `等一下，我换个说法`
   - `我现在说一句比较长的话，看看你能不能听清楚`
6. 每条：在「期望短语」输入框填期望短语、选 pass/fail、点 **Record ASR result**（读取最近一次 `transcript.text_final`）。For each: fill the expected phrase, pick pass/fail, click Record ASR result.
7. 点 **Export mic capture report** 导出 JSON;（若想看延迟）再点 owner 卡片的 **Export latency report**。Click Export mic capture report (and optionally Export latency report).
8. 回贴：capture report JSON + 每条短语的「期望 / ASR / pass-fail」。Paste back: the capture-report JSON + per-phrase expected/ASR/pass-fail.

观察清单 / Watch list（对照 Doc 194 §10 判据 / against the Doc 194 §10 criteria）：

- `audioContextSampleRate` 是否 24000（或经重采样到 24000）/ is it 24000 (or resampled to it)?
- `micTrackSampleRate` 是多少 / what is it?
- `chunksPerSec` 是否 ≈50 / ≈50?
- `duplicateFrameSuspect` 是否 0 / zero?（>0 = 疑似双实例上行 / suspected double-instance uplink）
- `seqMonotonic` 是否 true / true?
- `degenerateFlags`：是否出现 `repeatedCharRun`/`repeatedTokenRun`（即 `我我我…`/`在在在…`）/ do the repeated-run flags fire?
- 每条 `asr` 的主观 pass/fail / per-phrase subjective verdict.

---

## 4. 判据映射 / Pass-fail mapping

| Doc 194 §10 项 / Item | Layer A | Layer B（Owner）|
| --- | --- | --- |
| 单会话不变量 / single session | PASS（S3）| 待 Owner / pending |
| 再次 start 关旧 / restart closes old | PASS（S3）| 待 Owner / pending |
| 序号单调 / monotonic seq | PASS（S4）| 待 Owner / pending |
| chunk 速率 / chunk rate | PASS（S4, 50/s）| 待 Owner / pending |
| 重复帧 / duplicate frames | 检测可用（S5）/ detector works | 待 Owner 真实数据 / pending |
| 采样率 / sample rate | track 读取可用（S3）/ readable | 待 Owner（真实浏览器值）/ pending |
| 无原始音频导出 / no raw audio | PASS（S7）| PASS（导出格式相同）/ same export |
| 播放禁用 / playback off | PASS（S2）| 待 Owner / pending |
| ASR 文本 / ASR text | 退化检测可用（S6）/ detector works | 待 Owner 真实 ASR / pending |

---

## 5. 决策树（Owner 回报后）/ Decision tree (after Owner report)

复述 Doc 194 §12 / restating Doc 194 §12：

- PTT ASR 仍差 → 客户端麦克风捕获 / ASR 输入问题仍在（重复帧 / 采样率 / 多实例）。client mic-capture / ASR-input issue remains.
- PTT ASR 好、continuous 差 → continuous endpointing / VAD 问题。
- PTT + continuous 好、播放差 → 回声 / 假 barge-in（Doc 193 已修一轮,复测）。echo / false barge-in.
- 所有麦克风 ASR 都好、回复仍迟 → 服务端 endpoint / turn 生命周期 → 才起 `WP-VOICE-REALTIME-DUPLEX-MULTITURN-TURN-LIFECYCLE-FIX-DEC`（frozen → DEC）。server endpoint / turn-lifecycle → only then raise the frozen DEC.

---

## 6. 裁定 / Verdict

**`PTT_CAPTURE_INTEGRITY_STRUCTURAL_PASS_OWNER_LIVE_VERIFY_PENDING`**

Layer A 结构 smoke 7/7 PASS + 单测全绿,证明 dev-only PTT 捕获完整性诊断已实现且逻辑正确（单会话、序号、速率、重复帧、采样率读取、退化标志、无音频导出、播放隔离）。Layer B 真浏览器现场会话（真授权 + 真声学 + 真 ASR）须 Owner 手动执行后,才能据真实 `capture report` 判断是客户端捕获问题还是服务端 endpointing 问题。

Layer A structural smoke 7/7 PASS + unit suite green prove the dev-only PTT capture-integrity diagnostic is implemented and logically correct. Layer B (real grant + real acoustics + real ASR) must be run by the Owner before the real capture report can decide between a client capture problem and a server endpointing problem.

---

## 7. Layer B 现场结果补录（2026-06-10）/ Layer B live-run results addendum (2026-06-10)

Owner 已完成两轮真浏览器现场 PTT 测试（真麦克风授权 + 真声学 + 真 SenseVoice ASR,dev server 8894,claude-sonnet-4.5 + CosyVoice3）。

The Owner has completed two real-browser live PTT runs (real mic grant + real acoustics + real SenseVoice ASR; dev server 8894; claude-sonnet-4.5 + CosyVoice3).

**第一轮（session `ptt-3634-8be5`,HEAD `7aeb5fe`）/ Run 1**：5 条 attempt 全部独立入库（per-phrase append 生效）,服务端 5 turn 全部完成;但 ptt-2/3/4 `timeout` 且 `endedAt`==下一条 `startedAt`（逐毫秒）→ 暴露「finalize 挂在静音尾定时器上,后台页签节流导致 final 无人认领」的绑定缺陷（详见 Doc 198 §9）,已由 `4b2b42b` 修复（finalize 移到松开瞬间 + 早到暂存/迟到回收/superseded 定级）。

**第二轮（session `ptt-6510-88ig`,HEAD `4b2b42b`,页签前台聚焦）/ Run 2**——对照 §3 观察清单逐项:

| 观察项 / Item | 实测 / Measured | 判定 / Verdict |
| --- | --- | --- |
| `audioContextSampleRate` | 24000 | PASS |
| `micTrackSampleRate` | 48000（浏览器重采样到 24k 直出）| PASS |
| per-attempt `chunksPerSec` | 41.4 / 46.7 / 50.8 / 51.3 / 50.7 | PASS（≈50/s;session 级 11.8/s 为含句间空闲的稀释值;句间 gap 恰为 120 chunks = 静音尾,符合设计）|
| `duplicateFrameSuspect` | 0 | PASS（无双实例上行）|
| `seqMonotonic` | true | PASS |
| `clippingCount` | 0 | PASS |
| `degenerateFlags` | 全 false（无 `我我我…`/`在在在…`）| PASS |
| `asr.length` | **5**,且 **5/5 `received`**（ptt-3/ptt-5 经 `late_final_after_timeout` 回收,final 在松开后 >12s 到达）| PASS（记账层面零丢失）|

逐句 ASR / Per-phrase ASR（`expectedPhrase` 本轮为空——Owner 未填输入框;前两句原话**按 Owner 预设测试顺序推定,待 Owner 最终确认**）:

| attempt | 原话（推定/确认）/ Spoken | `asrText` | 判定 / Verdict |
| --- | --- | --- | --- |
| ptt-1 | 你听得到我吗（**推定,待确认**）| 「哇。」 | 疑似短句识别不佳 / suspected poor short-phrase ASR |
| ptt-2 | 你叫什么名字（**推定,待确认**）| 「什么原是吧。」 | 疑似短句识别不佳 / suspected poor short-phrase ASR |
| ptt-3 | 等一下我换个说法 | 「等一下我换个说法。」 | 正确 / correct |
| ptt-4 | 给我讲个故事 | 「给我讲个故事。」 | 正确 / correct |
| ptt-5 | 现在说一句比较长的话,看看你能不能听清楚 | 逐字正确 / verbatim | 正确 / correct |

**第二轮结论 / Run-2 conclusions**:

1. **客户端捕获结构合格**（单实例、单调、≈50/s、零重复帧、零削顶、无退化）→ 按 §5 决策树,**排除客户端麦克风捕获问题**。
2. **PTT 路径上没有 endpointing stall 证据**——5/5 turn 服务端正常收尾并发回 final。
3. ptt-3/ptt-5 的 `late_final_after_timeout` 说明整条 `turn_finished`（含 LLM+TTS）在松开后 >12s 才到,与 Doc 185 已知 TTS 主导时延一致,**非 ASR endpointing 卡住**。
4. 残余疑点:短句（ptt-1/2 推定为「你听得到我吗」「你叫什么名字」）识别不佳,待 Owner 确认原话后再判定为 ASR 质量项。
5. **下一步**:进入 **Continuous 模式现场复测**（带 Doc 192/193 修复 + 可信 latency `byCycle`）,按 §5 决策树分流;仅当 continuous 多轮仍停在 `asr_final` 前,才起 `WP-VOICE-REALTIME-DUPLEX-MULTITURN-TURN-LIFECYCLE-FIX-DEC`（frozen → DEC）。

Run 2 (tab focused, HEAD `4b2b42b`): capture integrity PASS on every §3 watch-list item; 5/5 attempts `received` (two via late-final recovery — whole-pipeline `turn_finished` latency >12s, consistent with the known TTS-dominant latency, NOT an ASR endpointing stall); client mic capture is ruled out per the §5 decision tree. Residual suspicion: poor short-phrase ASR on ptt-1/2 (spoken phrases inferred from the Owner's preset test order, **pending Owner confirmation**). Next: the Owner continuous-mode live retest; only a continuous multi-turn stall before `asr_final` would raise the frozen DEC.

裁定更新 / Verdict update：Layer B 捕获完整性部分由「待 Owner」转为 **PASS**;整体阶段裁定升级为 **`PTT_CAPTURE_INTEGRITY_LIVE_PASS_CONTINUOUS_RETEST_NEXT`**。

---

## 8. Redlines / 红线

dev-only;不触 Walla WEM / Google Drive mirror;不改 registry;未加 ASR-only 服务端路由;不启用 production/默认/micro-response playback;不提升 runtime flags;不实现 streaming TTS;不改 `turnController`/`DuplexOrchestrator`/WS schema/provider 接口;不提交音频/模型/二进制（harness 在 `/tmp`,已删除）;未新建 DEC。

Dev-only; Walla WEM / Google Drive mirror untouched; no registry mutation; no ASR-only server route added; no production/default/micro-response playback; no runtime-flag promotion; no streaming TTS; no `turnController`/`DuplexOrchestrator`/WS-schema/provider-interface change; commits no audio/model/binary (the harness lives under `/tmp` and is deleted); created no new DEC.
