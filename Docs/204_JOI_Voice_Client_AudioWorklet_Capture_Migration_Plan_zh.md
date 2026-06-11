# Doc 204 — JOI 语音客户端·AudioWorklet 采集迁移·实现计划

# Doc 204 — JOI Voice Client · AudioWorklet Capture Migration · Implementation Plan

> 文档类型：docs-only 实现计划（`WP-VOICE-CLIENT-AUDIOWORKLET-CAPTURE-MIGRATION-PLAN`;dev-client 面(DEC-128 已授权区);**不立即实现**,待 Owner 在 low-render A/B 复测后授权)。
> Document type: docs-only implementation plan (dev-client surface under DEC-128; NOT implemented yet — authorization waits for the low-render A/B retest).

---

## 1. 标题与判定 / Title & verdict

**判定 / Verdict：`AUDIOWORKLET_MIGRATION_PLAN_READY_OWNER_GATE_PENDING`。**

把浏览器麦克风采集从已废弃的 `ScriptProcessorNode`(主线程)迁到 `AudioWorklet`(独立音频渲染线程),使录音回调对页面主线程卡顿**免疫**——根治「页面忙 → 录音坏 → ASR 烂」的损伤链。

Migrate browser mic capture from the deprecated main-thread `ScriptProcessorNode` to an `AudioWorklet` (dedicated audio rendering thread), making capture immune to page main-thread jank — the root cure for the "busy page → corrupted capture → degraded ASR" damage chain.

---

## 2. 问题 / Problem

- 现状:`public/debug-console-owner-continuous-voice.js` 的 `start()` 用 `createScriptProcessor(4096,1,1)` 采集,`onaudioprocess` 跑在**页面主线程**,每 ~170ms(4096 样本 @24kHz)必须被调度一次。
- 2026-06-11 现场实证:full render 大 JSON 重绘阻塞主线程 40–264ms(690 次),回调被饿死 → 上行音频毛刺断裂 → SenseVoice 逐词复读式退化(46 条 ASR 原文与渲染卡顿曲线同步恶化;已知 wav 直喂 ASR 逐字正确,排除服务端)。
- `ScriptProcessorNode` 自 2014 年起被规范废弃,标准替代即 `AudioWorklet`;其处理回调运行在音频渲染线程,**不受主线程阻塞影响**。

Problem: capture currently rides the deprecated `createScriptProcessor` whose callback runs on the page main thread; live evidence shows 40–264ms render stalls starving the 170ms-cadence callback and corrupting the uplink audio. `AudioWorklet` is the standard replacement and runs on the audio rendering thread, immune to main-thread jank.

---

## 3. 方案设计 / Design

1. **新 worklet 模块文件**:`public/debug-console-owner-voice-capture-worklet.js`——命名符合既有静态白名单路由 `^/(debug-console-[a-z0-9-]+\.js)$`,**无需任何 server 改动**即可被 `audioWorklet.addModule()` 加载。内容:一个极薄的 `AudioWorkletProcessor`,在 `process()` 里把输入声道 `Float32Array` копи后经 `port.postMessage`(transferable)发往主线程;不做下采样、不做判定(保持 worklet 最小化,纯搬运)。
2. **主线程接入**:`start()` 优先走 `ctx.audioWorklet.addModule(...)` + `new AudioWorkletNode(ctx, ...)`,`port.onmessage` 收到块后调用**既有** `handleSamples(float32, inRate)`——下采样/分帧/门控/capture-integrity 全部复用,零行为变化;消息在事件队列中排队,主线程忙时**迟到但不丢失**(对比 ScriptProcessor 的硬实时丢帧)。
3. **回退路径(三层)**:
   - 能力检测:`ctx.audioWorklet` 不存在(老浏览器)→ 自动回退 `createScriptProcessor`(现路径原样保留);
   - `addModule()` 失败(加载/解析错)→ 同上自动回退,并记 `audio_worklet_fallback{reason}` 日志事件;
   - 强制开关:`?audioWorkletCaptureV0=0` 或 `window.JOI_AUDIO_WORKLET_CAPTURE_V0==="false"` 强制走旧路径(A/B 对照与紧急回退);默认**新路径优先**。
4. **兼容性**:`AudioWorklet` 为 Baseline 特性(Chrome/Edge 66+、Firefox 76+、Safari 14.1+),Owner 现用桌面 Chrome 远超下限;`getUserMedia` 与 24kHz `AudioContext` 请求逻辑不变;安全上下文要求与现状一致(localhost 隧道即 secure context)。
5. **观测**:`mic_start` 日志增加 `captureBackend: "audio_worklet" | "script_processor"`;capture-integrity 报告(Docs/194 面)自然继续工作,可用 PTT 基线直接对比两后端的 chunk 速率/完整性。

---

## 4. 测试方式 / Test plan

- **单测(vm 沙箱,无真实音频线程)**:能力检测分支(有/无 `audioWorklet` 对象)、`addModule` reject 时的自动回退 + `audio_worklet_fallback` 事件、强制开关解析(query/window gate)、`port.onmessage → handleSamples` 接线(注入 mock port)、worklet 模块文件结构断言(`registerProcessor`/`process`/`port.postMessage` 存在,无音频持久化、无 `pcm16Base64` 字面量)。
- **既有回归**:`tests/ui/debugConsoleOwnerContinuousVoice.test.ts` 全部用例(走 mock 路径,不受影响)保持绿。
- **现场 A/B(Owner)**:同一长会话流程分别用 `?audioWorkletCaptureV0=0`(旧)与默认(新)各跑一轮 full render——新后端在重绘卡顿下 ASR 应保持干净;PTT 基线复跑确认 chunk ~50/s、零重复帧。

---

## 5. 回退与风险 / Rollback & risks

- 单 commit 落地,revert 即回旧路径;运行时强制开关无需回滚即可切换。
- 风险:worklet 与主线程的消息节拍(128 样本/process 调用)比 ScriptProcessor 细,postMessage 频率更高——在 worklet 内做**小块聚合**(如 ≥2048 样本再 post)控制消息率;聚合逻辑属搬运缓冲,不改判定语义。
- 风险:`addModule` 受 CSP/路径影响——三层回退兜底,且模块经既有白名单路由提供。

### 5.1 先例参考:vad-web(Owner 授权注记,2026-06-11)/ Precedent: vad-web (Owner-authorized note)

`ricky0123/vad-web`(Doc 196 登记册 P0 条目,ISC 代码 license)的采集层采用 `processorType: "auto" | "AudioWorklet" | "ScriptProcessor"` 策略——**auto 优先 AudioWorkletNode、不可用时自动回退 ScriptProcessorNode**;其官方 API 文档并明确标注 ScriptProcessor 已 deprecated 且 "less reliable"(独立佐证本计划 §2 的损伤机制判断)。其 worklet 亦以独立静态文件(`vad.worklet.bundle.min.js`)由页面自行 serve,与本计划 §3.1 的白名单路由做法同路。该实现可作为 JOI 后续 AudioWorklet capture migration 的**实现阅读参考先例**;**本阶段不引包、不引模型、不复制依赖**——仅作为实现阅读参考,任何代码/资产复用前须按 Doc 196 §6 重核 license。

Precedent: `ricky0123/vad-web` (the Doc 196 P0 register entry; ISC code license) captures via a `processorType: "auto" | "AudioWorklet" | "ScriptProcessor"` strategy — auto prefers AudioWorkletNode and falls back to ScriptProcessorNode, with its API docs explicitly marking ScriptProcessor as deprecated and "less reliable" (independent corroboration of this plan's damage-mechanism diagnosis). Its worklet also ships as a separately-served static file, mirroring this plan's allowlist-route approach. It serves as a reading-only implementation precedent for the JOI migration; this stage imports NO package, NO model, NO copied dependency — any future reuse requires a fresh license check per Doc 196 §6.

---

## 6. 边界 / Boundary

允许(获授权后):`public/debug-console-owner-continuous-voice.js`、新 `public/debug-console-owner-voice-capture-worklet.js`、`public/debug.html`(如需状态行显示 backend)、`tests/ui/**`、记录文档、manifest/CHANGELOG/WORKING_ON。
**不允许**:任何 `src/**` 改动(零 server 面)、WS schema、provider、registry、Unity、Walla WEM;不启用 micro-response;不做 streaming TTS;不动 P1/P2/P3。

Allowed (once authorized): the dev-client module + a new worklet file (served by the existing static allowlist route — zero server change) + debug.html status display + UI tests + docs. NOT allowed: any `src/**` change, WS schema, providers, registry, Unity, Walla WEM, micro-response, streaming TTS, P1/P2/P3.

---

## 7. 启动门 / Start gate

Owner low-render A/B 复测回报后授权:若 low-render 下长句恢复 → 按 Owner 裁决「优先进入 P0.1(Doc 203)+ 本迁移」;若仍失败 → 先查采集链路/设备约束/AEC/AGC/noiseSuppression 对长句的影响,本计划顺延。

Authorization comes after the Owner's low-render A/B retest: if long sentences recover under low-render, P0.1 (Doc 203) + this migration proceed with priority; if not, capture-chain / device-constraint / AEC-AGC investigation comes first and this plan waits.
