# Doc 199 — JOI 语音 Owner 连续模式·下行滞后测量与 Debug Console 消费节流

# Doc 199 — JOI Voice Owner Continuous · Downlink-Lag Instrumentation & Debug-Console Consumer Throttle

> 文档类型：实现记录(dev-only;`WP-VOICE-OWNER-CONTINUOUS-DOWNLINK-LAG-INSTRUMENTATION-AND-DEBUG-CONSUMER-THROTTLE-IMPLEMENT`;仅 client/debug 面;不进入 frozen server path)。
> Document type: implementation record (dev-only; client/debug surface only; does NOT enter the frozen server path).

---

## 1. 标题与判定 / Title & verdict

**判定 / Verdict：`DOWNLINK_LAG_INSTRUMENTED_OWNER_LIVE_RETEST_PENDING`。**

本 WP 给 Debug Console 加上**逐 envelope 的下行滞后测量**与**消费端渲染节流**,用于把 Continuous 模式「回复分钟级失联」精确定位到:server→WS 发送 / 隧道传输 / 浏览器接收 / Debug Console 每消息处理与大 JSON 重绘 / EventBus 重复下行,这五层中的哪一层。零 frozen 改动;不改 WS schema;不改 server。

This WP adds per-envelope downlink-lag instrumentation and consumer-side render throttling to the Debug Console, so the Continuous-mode "minutes-late reply" can be attributed to one of: server WS emit / tunnel transport / browser receive / per-message processing + heavy JSON repaint / duplicated EventBus downlink. Zero frozen edits; no WS schema change; no server change.

---

## 2. 动机:现场证据 / Motivating live evidence

2026-06-11 00:19–00:29 Continuous 现场(session `debug-tq2d17`,HEAD `508d949`)交叉比对客户端导出、TTS 产物时间戳与原始 `debug_snapshot` 后确认:

- **服务端单 turn 流水线本身不慢**:`speech_ended → turn_finished`(含 LLM+TTS)13.5–18.8s;VAD 正常切 turn(12 个)。
- **下行投递滞后单调递增**:server 侧 `turn_finished` 发出时刻 vs 客户端收到时刻:gen1 ≈0s → gen2 +66s → gen3 +110s → gen4 +112s → gen5 +194s;且到达呈**压缩突发**(server 侧跨 11s 的事件在客户端 25ms 内连续到达)= 典型队列积压后批量泄洪。
- 客户端在 `turn_finished` 到达前持续活跃(本地事件不断)——页面没有卡死,堆积发生在「server 发出 → 客户端 onmessage」之间或消费节奏上。
- `seq` 膨胀(snapshot seq=10743 vs 实际事件数百)与 `MaxListenersExceededWarning: 11 envelope listeners` 提示 EventBus listener 泄漏(server 面,本 WP 只记录证据,不修;见 Doc 200 DEC)。
- 客户端 latency report 的 `byCycle` 出现负值(如 `llmToTtsReadyMs: -84825ms`)——cycle 在下一句首帧才递增,导致上一轮的 tts/playback 标记落入下一个 cycle 桶,被错误配对。

Cross-referencing the client exports, TTS artifact mtimes and the raw `debug_snapshot` confirmed: the per-turn server pipeline is fine (13.5–18.8s incl. LLM+TTS); the WS **delivery** lag grows monotonically (≈0s → 66s → 110s → 112s → 194s) and arrives in compressed bursts (11s of server events within 25ms) — the signature of a backlog draining in flushes. The client page stayed responsive throughout. seq inflation + the MaxListeners warning point at a server-side EventBus listener leak (evidence only here; adjudicated in Doc 200). The latency `byCycle` emitted negative durations from cross-exchange mark pairing.

---

## 3. 实现 / What was implemented

### 3.1 下行滞后测量模块(新)/ Downlink-lag instrumentation module (new)

`public/debug-console-downlink-lag.js`(经由既有 `debug-console-*.js` 静态白名单路由提供,无 server 改动),`window.__joiDownlinkLag__`:

- **独立 dev gate,默认 OFF**:`?downlinkLagV0=1|true` 或 `window.JOI_DOWNLINK_LAG_V0==="true"`;关闭时 `record()` 即返,热路径开销为一个布尔判断。
- **每条收到的 WS envelope 记录(仅元数据,绝不记 payload 正文/音频/转写)**:`seq` / `type` / `event_name` / `serverTimestampMs`(envelope 自带 server 时间)/ `receivedAtMs`(onmessage 进入时的 `Date.now()`)/ `processMs`(整个分发 handler 的耗时)/ `sessionId` / `turnId` / `generation` / 当时渲染模式。环形上限 20000 条。
- **渲染成本记录**:每次(节流后的)`updateState` 重绘记录 `costMs` + 该次合并掉的更新数(`coalescedCount`),按 full/low 渲染模式分桶。
- **`deriveDownlinkLagReport`(纯函数,可测)** 输出:
  - `serverEventToClientReceiveMs`:**时钟偏差说明**——server 与浏览器是两台机器的墙钟,原始差值含 skew;报告以观测到的**最小原始差值为基线**,输出 skew-free 的 `lagDelta` 分布(count/p50/p95/max/mean)与 `baselineRawLagMs`、`clockSkewCaveat`;
  - `clientProcessMs`(每消息处理)与 `renderCostMsFull` / `renderCostMsLow`(重绘成本,按模式)的 p50/p95/max;
  - **单调增长判定** `growth`:首/末三分之一均值对比(`growing` 布尔);
  - **批量到达判定** `batches`:接收间隔 ≤50ms 的 ≥5 条消息为一簇;输出簇数、簇内消息占比、最大簇尺寸、**最大簇的 server 发出跨度**(到达 50ms 内但 server 跨度数十秒 = 泄洪铁证);
  - 按 `type` / `event:event_name` 的消息量分布(定位是谁在刷量)。
- **导出**:Owner 卡片新增「Export downlink lag report」按钮,导出 JSON(报告 + 最近 2000 条原始元数据 + 最近 500 条渲染样本)。

### 3.2 Debug Console 消费节流 / Consumer throttle

`public/debug.html`:

- **不再每条 `debug_snapshot` 同步全量重绘**:原来 `turn_finished`/`error` 后拉到的 snapshot 直接在 WS handler 里同步执行整个 `updateState`(全 session `JSON.stringify` 进 `#freezePane` + 事件流 innerHTML 重建 + C4-D 视觉层),会话越长越贵。现在经 `scheduleUpdateState` 合并:**最新 snapshot 获胜**,trailing debounce(最小间隔 250ms;因 DEC-065 sparkline 守卫禁用 rAF 字面量,改用纯 `setTimeout` 去抖),重绘成本计入报告。
- **low-render / compact 模式**:`?lowRenderV0=1` 初始开启,或控制条上的「low-render 低渲染」复选框运行时切换。开启时保留廉价状态文本,但**跳过** `#strategyPane`/`#freezePane`/事件流/C4-D 视觉层的全部重绘(数据仍在记录,关闭即恢复);渲染模式同步打到 downlink 报告里,用于对照复测。
- **owner-voice 状态行节流**:原来每条 WS 消息(Continuous 下 ≈50/s)都重绘一次状态行,现在 trailing 节流到 ≤5/s。
- **不改变 runtime 协议**:仅消费侧观测与节奏调整。

### 3.3 latency byCycle 修正 / byCycle correction

`public/debug-console-owner-continuous-voice.js` 的 `latencyDeriveForMarks`(浏览器镜像):同一 cycle 桶内若配对出**负时长**(= 两个标记不属于同一次交换,典型为上一轮的 tts/playback 标记落进下一个 cycle 桶),输出 `null` 并把该项列入 `unpaired[]`,不再输出负 latency。纯 `src/voice/realtimeLatencyReport.ts` 助手本 WP 范围外未动(允许范围仅 public/* + tests/ui/*),镜像差异已知,后续同步归入下一个涉及该助手的 WP。

---

## 4. 测量如何回答五个去向 / How the report answers the five candidate layers

| 候选层 / Layer | 报告信号 / Report signal |
| --- | --- |
| ① server→WS 发送 | `lagDelta` 增长但 `batches.maxClusterServerSpanMs` 小 → 发出本身迟(配合 Doc 200 server 侧裁定) |
| ② 隧道/传输 | `lagDelta` 增长 + 大簇(到达 ≤50ms、server 跨度数十秒)→ 传输/队列积压泄洪 |
| ③ 浏览器接收 | `clientProcessMs` 小而 `lagDelta` 大 → 浏览器处理不慢,堆积在上游 |
| ④ 每消息处理/大 JSON 重绘 | `clientProcessMs`/`renderCostMsFull` p95 高,且 low-render 复测后 `lagDelta` 显著下降 → 消费端是主因 |
| ⑤ EventBus 重复下行 | `typeCounts` 总量/重复 `seq` 异常膨胀 → server listener 泄漏(只记证据,修复走 Doc 200 DEC) |

---

## 5. Owner 复测步骤 / Owner retest steps

1. 硬刷新(Ctrl+Shift+R),戴耳机,页签保持前台:
   `http://127.0.0.1:8894/?duplexDevLoopV0=1&ownerContinuousVoiceV0=1&realtimeLatencyV0=1&downlinkLagV0=1`
2. **第一轮(full render)**:面板照常展开 → Start mic (Owner v0) → Continuous → 自然对话 5–8 轮(短句/长句/一次抢话/一次安静听完)→ 「Export downlink lag report」+「Export latency report」。
3. **第二轮(low-render)**:勾选「low-render 低渲染」(或 URL 加 `&lowRenderV0=1` 重进)→ 重复同样流程 → 再导出两份。
4. 回贴 4 份 JSON。判读:
   - low-render 轮 `lagDelta` 不再增长 → 消费端重绘是主因,优先继续修 Debug Console,**不急改 frozen server**;
   - 两轮 `lagDelta` 都持续增长且大簇依旧 → 堆积在 server 发送/传输,按 Doc 200 DEC 进入 server 排查(EventBus / WS 发送);
   - 仍出现 residual active turn / invalid transition → 按 Doc 200 DEC 进入 implement WP。

---

## 6. 验证 / Verification

- 新增 `tests/ui/debugConsoleDownlinkLag.test.ts`(18 用例):gate 默认关/查询与 window gate 开、关闭时 record no-op、基线纠偏、单调增长判定(增长/平稳对照)、批量泄洪判定(10 条 60s 跨度同时到达)、type 计数与 process 统计、渲染成本按模式分桶、导出无 payload/音频、`setRenderMode` 合法性、byCycle 负值→null+`unpaired`(含正值不受影响对照)、debug.html 接线断言(模块引入/接收打点/合并重绘/低渲染/状态行节流/导出按钮/rAF 字面量仍被禁)。
- 全量 `npm run test:unit` 全绿(含 DEC-065/070 既有守卫;rAF 字面量禁令通过改用纯 setTimeout 去抖保持不破)。

---

## 7. 红线 / Redlines

dev-only;不改 `turnController`/`DuplexOrchestrator`/server EventBus/WS schema/provider 接口;不启用 micro-response playback;不做 streaming TTS;不动 Unity;不触 Walla WEM;不 reset/stash/checkout/clean;EventBus listener 泄漏只记录证据,修复授权见 Doc 200(DEC)。报告只含元数据,无 payload 正文/音频/转写。

Dev-only; no `turnController` / `DuplexOrchestrator` / server EventBus / WS-schema / provider-interface change; no micro-response playback; no streaming TTS; no Unity; Walla WEM untouched; no reset/stash/checkout/clean. The EventBus listener leak is recorded as evidence only — its fix is adjudicated in Doc 200 (DEC). The report carries metadata only — no payload bodies, no audio, no transcripts.
