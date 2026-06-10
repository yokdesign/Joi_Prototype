# Doc 194 — JOI 语音 Owner 现场麦克风·PTT 捕获完整性基线·计划

# Doc 194 — JOI Voice Owner Live-Mic · PTT Capture-Integrity Baseline · Plan

> 文档类型：计划（docs-only;`STAGE-VOICE-OWNER-LIVE-MIC-CAPTURE-INTEGRITY-PTT-BASELINE` Sub-WP 1;dev-only;不实现代码）。
> Document type: plan (docs-only; `STAGE-VOICE-OWNER-LIVE-MIC-CAPTURE-INTEGRITY-PTT-BASELINE` Sub-WP 1; dev-only; implements no code).

---

## 1. 标题与目的 / Title & purpose

回答一个最低层问题：**「浏览器现场麦克风路径,是否把干净、有界、单实例、采样率正确的音频送进了 ASR?」** 在继续优化多轮 / 流式 TTS 之前,必须把麦克风捕获从 JOI 播放、barge-in、continuous 模式、micro-response、流式 TTS、多轮播放队列中**隔离**出来单独诊断。

Answer one lowest-level question: **"Is the browser live-mic path sending clean, bounded, single-instance, correctly-sampled audio into ASR?"** Before any further multi-turn / streaming-TTS work, mic capture must be **isolated** from JOI playback, barge-in, continuous mode, micro-response, streaming TTS, and multi-turn playback queues, and diagnosed on its own.

动机 / Motivation：Owner 现场复测仍报 ASR 质量差、出现重复字 `我我我我…` / `在在在在…`、回复仍延迟。需先确认这是**客户端捕获问题**(重复帧 / 采样率错配 / 多实例并发上行)还是**服务端 endpointing/ASR 问题**,再决定下一步。

The Owner's live re-test still reports poor ASR, repeated-character output (`我我我我…` / `在在在在…`), and delayed replies. We must first determine whether this is a **client capture problem** (duplicate frames / sample-rate mismatch / concurrent multi-instance uplink) or a **server endpointing/ASR problem**, then decide the next step.

---

## 2. 基线 / Baseline

- 起始 HEAD / starting HEAD：`ead8690`（= `origin/main`;上一 WP `WP-VOICE-OWNER-CONTINUOUS-FALSE-BARGE-IN-AND-LATENCY-MARKER-FIX` / Doc 193）。
- 分支 / branch：`main`，跟踪 `origin/main`。
- 工作树 / working tree：clean，仅 Walla WEM 未跟踪报告（不触碰）。
- Doc 编号 / doc numbering：193 已被上一 WP 占用 → 本计划为 **Doc 194**，smoke 记录为 **Doc 195**。

---

## 3. 三层诊断模型 / Three diagnostic layers

### 3.1 Layer 1 — 浏览器本地捕获完整性 / Browser local capture integrity

只看浏览器侧、不涉及服务端。校验：`getUserMedia` 约束；真实 `AudioContext.sampleRate`;有效麦克风 track sampleRate(`track.getSettings()`);帧大小(480 样本 / 20ms @ 24kHz);chunk 速率(chunks/sec,期望 ≈50/s);**只有一个**活动捕获会话 / processor / WebSocket 发送者;**无重复帧**。

Browser-side only, no server. Verify: `getUserMedia` constraints; the real `AudioContext.sampleRate`; the effective mic-track sampleRate (`track.getSettings()`); frame size (480 samples / 20ms @ 24kHz); chunk rate (chunks/sec, expected ≈50/s); exactly **one** active capture session / processor / WebSocket sender; **no duplicate frames**.

### 3.2 Layer 2 — PTT 有界话语 / PTT bounded utterance

显式 Owner 点击开始捕获、显式释放/停止结束;**无 continuous、无播放、无 barge-in**;发送一段有界语音;若复用既有 `audio_chunk` 路径,在尾部补一小段静音帧(让服务端帧驱动 VAD 收尾);导出捕获报告。

Explicit Owner click starts capture, explicit release/stop ends it; **no continuous, no playback, no barge-in**; send a bounded speech segment; if reusing the existing `audio_chunk` path, append a short silence tail (so the server's frame-driven VAD can finalize); export the capture report.

### 3.3 Layer 3 — ASR 质量基线 / ASR quality baseline

优先 ASR-only;但**只读扫描确认仓库当前没有 ASR-only HTTP 路由**——ingest 仅经 WS `audio_chunk` → orchestrator → `turn_finished{transcript.text_final}`。新建 ASR-only 路由会触碰 frozen/新契约(本 stage 禁止)。故采用 **Option B**:复用既有 `audio_chunk` pipeline,但**禁用浏览器播放**,只记录 transcript 文本 / (若有)置信度 / ASR final 计时 / Owner 标注的期望短语。**本 stage 不实现新服务端契约。**

ASR-only is preferred, but a read-only scan confirms the repo has **no ASR-only HTTP route** today — ingest is only via WS `audio_chunk` → orchestrator → `turn_finished{transcript.text_final}`. Adding an ASR-only route would touch a frozen / new contract (forbidden this stage). So adopt **Option B**: reuse the existing `audio_chunk` pipeline but **disable browser playback**, recording only the transcript text / confidence (if any) / ASR-final timing / the Owner's expected-phrase label. **This stage implements no new server contract.**

---

## 4. 要改的文件 / Files to touch（含冻结标注 / with frozen annotations）

| 文件 / File | 冻结? / Frozen? | 计划改动 / Planned change |
| --- | --- | --- |
| `src/voice/liveMicCaptureIntegrityReport.ts`（新 / new） | 否 / no（纯 INERT 助手） | 纯函数:从「采样到的 chunk 元数据(序号 + 时戳 + 校验和 + 能量,**无音频载荷**)」派生捕获完整性报告(chunk 速率、重复帧、能量统计、削顶、静音比、退化文本标志) / Pure functions deriving a capture-integrity report from sampled chunk metadata (seq + ts + checksum + energy, NO audio payload) |
| `src/voice/ownerContinuousVoiceFrameHelper.ts` | 否 / no（纯助手） | 可能新增退化文本检测纯函数(重复字/重复 token/纯标点/空) + frame checksum 纯函数（仅 if 需要） / Possibly add degenerate-text + frame-checksum pure helpers if needed |
| `src/voice/realtimeLatencyReport.ts` | 否 / no | 仅 if 需要 ASR-final 计时复用;预计不改 / only if ASR-final timing reuse is needed; likely untouched |
| `public/debug-console-owner-continuous-voice.js` | 否 / no（dev 模块） | 新增 `captureSessionId`、单会话不变量(再次 start 先关旧)、chunk 计数/速率、重复帧检测(校验和采样)、PTT-baseline 模式(强制 PTT、禁播放/禁 barge-in)、捕获报告导出/清空、`liveMicPttBaselineV0` gate | 
| `public/debug.html` | 否 / no（非冻结） | 新增 dev-only「Live Mic PTT Baseline」区(控件 + 显示),gate 默认关 |
| `tests/voice/liveMicCaptureIntegrityReport.test.ts`（新） | 否 | 纯助手单测 |
| `tests/voice/ownerContinuousVoiceFrameHelper.test.ts` | 否 | 退化检测/校验和单测(若加) |
| `tests/ui/debugConsoleOwnerContinuousVoice.test.ts` | 否 | gate、单会话、关旧会话、序号单调、重复帧检测、禁播放/禁 continuous、无音频导出 |
| `tests/ui/debugConsoleRealtimeLatency.test.ts` | 否 | 仅 if mark 形态再变(预计不改) |

**冻结路径一律不碰** / Frozen paths NOT touched：`src/orchestrator/turnController.ts`、`src/orchestrator/duplexOrchestrator.ts`、`src/types.ts`、`src/providers/interfaces.ts`、WS schema(`src/websocket/protocol.ts`)、provider 接口、registry(`Docs/Voice_Assets/**`)。

---

## 5. dev-only gate / 开发态开关

新增独立 gate:query `?liveMicPttBaselineV0=1`（或 `window.JOI_LIVE_MIC_PTT_BASELINE_V0 === "true"`）,默认 **OFF**;production 阻断;与既有 `ownerContinuousVoiceV0` / `realtimeLatencyV0` 并存。PTT Baseline 区仅在 gate 开 + flag 开时显示。

A separate gate `?liveMicPttBaselineV0=1` (or `window.JOI_LIVE_MIC_PTT_BASELINE_V0 === "true"`), default **OFF**, production blocked, alongside the existing `ownerContinuousVoiceV0` / `realtimeLatencyV0` gates. The PTT Baseline section shows only when the gate is on.

---

## 6. UI 控件与显示 / UI controls & display

控件 / Controls：Start mic、Hold/Start PTT、Stop PTT、Stop mic、Export mic capture report、Clear report。

显示 / Display：mic permission status、effective constraints、`AudioContext.sampleRate`、mic track sampleRate、frame size、chunk count、chunks/sec、duplicate frame estimate、max/min/mean energy、clipping count、silence ratio、active capture session id、WebSocket id(若有)、playback 是否禁用、continuous 是否禁用。

Controls: Start mic / Hold-Start PTT / Stop PTT / Stop mic / Export mic capture report / Clear report. Display: mic permission status, effective constraints, `AudioContext.sampleRate`, mic-track sampleRate, frame size, chunk count, chunks/sec, duplicate-frame estimate, max/min/mean energy, clipping count, silence ratio, active capture-session id, WebSocket id (if available), whether playback is disabled, whether continuous is disabled.

---

## 7. 日志 / 导出格式 / Logs & export format

捕获报告 JSON(无音频载荷,无 base64,无 `pcm16Base64`) / Capture report JSON (NO audio payload, no base64, no `pcm16Base64`)：

```json
{
  "version": "...",
  "captureSessionId": "ptt-<ts>-<rand>",
  "gate": { "liveMicPttBaselineV0": true, "playbackDisabled": true, "continuousDisabled": true },
  "constraints": { "echoCancellation": true, "noiseSuppression": true, "autoGainControl": true, "channelCount": 1 },
  "audioContextSampleRate": 24000,
  "micTrackSampleRate": 48000,
  "frameSamples": 480,
  "chunkCount": 123,
  "chunksPerSec": 49.8,
  "duplicateFrameSuspect": 0,
  "energy": { "min": 0, "max": 31000, "mean": 1800 },
  "clippingCount": 0,
  "silenceRatio": 0.31,
  "degenerateFlags": { "repeatedCharRun": false, "repeatedTokenRun": false, "mostlyPunctuation": false, "emptyFinal": false, "extremeChunkCount": false, "duplicateFrameSuspicion": false },
  "asr": [ { "expectedPhrase": "你听得到我吗", "asrResult": "...", "asrFinalMs": 0, "subjective": "pass|fail", "notes": "" } ]
}
```

每个 chunk 仅采样元数据(序号、时戳、轻量校验和、能量),**绝不导出原始音频**。

Each chunk samples only metadata (sequence, timestamp, light checksum, energy); raw audio is **never** exported.

---

## 8. 测试短语 / Test phrases

1. `你听得到我吗`
2. `你叫什么名字`
3. `给我讲个故事`
4. `等一下，我换个说法`
5. `我现在说一句比较长的话，看看你能不能听清楚`

---

## 9. 退化检测标志 / Degenerate detection flags

报告须清晰标出(不静默抑制):重复字串(如 `我我我我`)、重复 token 串(如 `在在在在`)、几乎全标点、空 final、极端 chunk 数、重复帧嫌疑。

The report must clearly flag (never silently suppress): repeated-character run (e.g. `我我我我`), repeated-token run (e.g. `在在在在`), mostly-punctuation, empty final, extreme chunk count, duplicate-frame suspicion.

---

## 10. 通过 / 失败判据 / Pass-fail criteria

| 项 / Item | 通过 / Pass | 失败 / Fail |
| --- | --- | --- |
| 单会话不变量 / single session | 任一时刻只有 1 个 captureSessionId / 1 processor | 出现并发会话 / 多 processor |
| 再次 start 关旧 / restart closes old | 旧 tracks/processor/context 已关 | 旧会话残留 |
| 序号单调 / monotonic seq | chunk 序号严格递增 | 乱序 / 回退 |
| chunk 速率 / chunk rate | ≈ 50/s(20ms 帧) | 远高于期望(疑似重复发送) |
| 重复帧 / duplicate frames | duplicateFrameSuspect = 0 | >0(疑似双实例上行) |
| 采样率 / sample rate | AudioContext = 24000 或经重采样到 24000 | 错配且未重采样 |
| 无原始音频导出 / no raw audio | 导出无 `pcm16Base64`/base64 | 有音频载荷 |
| 播放禁用 / playback off | baseline 期间无 `<audio>` 播放 | 有播放 |
| ASR 文本 / ASR text | 与期望短语大致相符,无退化标志 | 重复字/空/纯标点 |

---

## 11. Owner 测试步骤 / Owner test steps

1. 以真实 provider dev server 启动(SenseVoice ASR;LLM/TTS 本诊断非必需,且 baseline 禁用播放)。
2. 浏览器打开:`http://127.0.0.1:<PORT>/debug.html?duplexDevLoopV0=1&ownerContinuousVoiceV0=1&realtimeLatencyV0=1&liveMicPttBaselineV0=1`。
3. 先戴**耳机**,再按 Start mic(显式授权)。
4. 用 PTT(Hold/Start → 说一条短语 → Stop):依次测 §8 五条短语。
5. 每条记期望短语 + ASR 结果 + 主观 pass/fail。
6. Export mic capture report(+ 若用 ASR 路径再 Export owner log)。
7. 回贴:capture report JSON + 每条短语的期望/ASR/pass-fail。

1. Start a real-provider dev server (SenseVoice ASR; LLM/TTS not required and playback is disabled in baseline). 2. Open the URL above. 3. Headphones first, then click Start mic (explicit grant). 4. Use PTT (Hold/Start → speak one phrase → Stop) for each of the five §8 phrases. 5. Record expected phrase + ASR result + subjective pass/fail. 6. Export the mic capture report (+ owner log if the ASR path is used). 7. Paste back the capture-report JSON + per-phrase expected/ASR/pass-fail.

---

## 12. 决策树 / Decision tree（Owner 回报后 / after Owner report）

- PTT ASR 仍差 → **客户端麦克风捕获 / ASR 输入问题**仍在(重复帧 / 采样率 / 多实例),在客户端面继续修。
- PTT ASR 好、但 continuous 差 → **continuous endpointing / VAD 问题**。
- PTT 好、continuous 好、但播放差 → **回声 / 假 barge-in 问题**(Doc 193 已修一轮,复测)。
- 所有麦克风 ASR 都好、但回复仍迟 → **服务端 endpoint / turn 生命周期**问题 → 才起 `WP-VOICE-REALTIME-DUPLEX-MULTITURN-TURN-LIFECYCLE-FIX-DEC`(frozen → DEC)。

- PTT ASR still poor → a client mic-capture / ASR-input issue remains. - PTT good but continuous poor → continuous endpointing / VAD. - PTT + continuous good but playback poor → echo / false barge-in (Doc 193 fixed one round; re-test). - All mic ASR good but replies still late → server endpoint / turn-lifecycle (frozen → DEC).

---

## 13. OSS Reference / Comparison Hooks / 开源参考与对照锚点

本基线的报告字段（`chunksPerSec`/`duplicateFrameSuspect`/`seqMonotonic`/`audioContextSampleRate`/`micTrackSampleRate`/`degenerateFlags`）同时作为后续与开源 VAD 对照的 **JOI 基准数据**。开源参考登记与 spike 计划见：`Docs/196_JOI_Voice_OSS_VAD_And_Voice_Client_Reference_Register_zh.md`（登记册）与 `Docs/197_JOI_Voice_OSS_VAD_And_Client_Spike_Plan_zh.md`（spike 计划）。其中 P0 候选 `ricky0123/vad`（`@ricky0123/vad-web`,ISC 代码 + MIT Silero ONNX 模型）可在**未来获授权的 dev-only spike** 中与本基线的自研能量阈值逻辑对照;**本阶段不安装依赖、不引模型/二进制、不改客户端行为**。

This baseline's report fields double as the **JOI baseline numbers** for a later comparison against an OSS VAD. The OSS reference register + spike plan live in `Docs/196_*` (register) and `Docs/197_*` (spike plan). The P0 candidate `ricky0123/vad` (`@ricky0123/vad-web`; ISC code + MIT Silero ONNX model) may, in a **future authorized dev-only spike**, be compared against this baseline's in-house energy-threshold logic; **this stage installs no deps, adds no model/binary, and changes no client behavior**.

---

## 14. Redlines / 红线

本 stage 仅 dev-only;不触 Walla WEM / Google Drive mirror;不改 registry;不启用 production/默认 playback;不提升 `runtime_ready/runtime_enabled/client_visible`;不启用 micro-response playback;不实现 streaming TTS;不改 `turnController`/`DuplexOrchestrator`/WS schema/provider 接口;不提交音频/模型/二进制。若 ASR-only 诊断需要 frozen 服务端路径或新协议契约 → HARD STOP 并请 DEC。本计划为 docs-only,未实现任何代码。

Dev-only throughout; Walla WEM / Google Drive mirror untouched; no registry mutation; no production/default playback; no `runtime_ready/runtime_enabled/client_visible` promotion; no micro-response playback; no streaming TTS; no `turnController`/`DuplexOrchestrator`/WS-schema/provider-interface change; no audio/model/binary committed. If an ASR-only diagnostic requires a frozen server path or a new protocol contract → HARD STOP and request a DEC. This plan is docs-only and implements no code.
