# Doc 213 — JOI 语音实时双工·稳定化 R1·总体计划

# Doc 213 — JOI Voice Realtime Duplex · Stabilization R1 · Master Plan

> 文档类型：docs-only 总体计划（`WP-VOICE-REALTIME-DUPLEX-STABILIZATION-R1-PLAN`;不改代码;为 R1-A/R1-B 实现与 R1-C 规划、R1-D 验证矩阵划定边界)。
> Document type: docs-only master plan (no code; bounds R1-A/R1-B implementation, R1-C planning, and the R1-D verification matrix).

---

## 1. 标题与状态 / Title & status

**状态 / Status：`R1_PLAN_READY · R1-A/R1-B AUTHORIZED FOR IMPLEMENT · R1-C PLAN-ONLY`。**

把 JOI 实时全双工的剩余稳定化问题归并为一个分段、可回滚、可审计的 R1 计划。证据基线:

- 懒渲染门(`450e70d`,Doc 205)已移除「Debug Console full-render 主线程卡顿 → 采集损伤」这一主瓶颈;
- 起音 pre-roll(`cab28ab`,Doc 210–212 / DEC-133)已解决绝大部分「首字丢失」(现场 5/6);
- 剩余问题:**snapshot 字节偏大、END 侧中文 endpointing、长句碎片化、孤立标点 turn、空 final turn、barge-in/playback 边界清晰度**。

This plan consolidates the remaining realtime-duplex stabilization work into a segmented, rollbackable, auditable R1 with four phases.

---

## 2. 四阶段 / Four phases

### Phase R1-A — P0.1 推送快照体积边界 / Snapshot size boundary（依 DEC-132 / Doc 203）

- 目标:推送型 `debug_snapshot` 变 **WINDOWED**;显式刷新(`getSnapshot`)仍 **FULL**;`snapshotBytesRatio` 从 ~98% 降到明显更低的稳定区间;**不改顶层 WebSocket schema**。
- 机制:新增纯助手 `src/orchestrator/snapshotWindow.ts`——`windowSessionForPush(session, opts)` 返回浅克隆 session:`events` 仅留最近 ≤50、`turns` 仅最近 ≤3 个全量明细(更早 turns 截断为轻量摘要:turnId/status/时间戳/文本长度)、viseme 等重负载字段仅留最新 turn;顶层字段集不增不减。
- 接入:`duplexOrchestrator` 的**主动推送路径**(`sendDebugSnapshot` / `sendThrottledDebugSnapshot` 的 turn 级 + 节流通道)用 WINDOWED 构造;**显式请求路径**(`getSnapshot`,server.ts L324)保持 FULL。env `JOI_SNAPSHOT_PUSH_FULL=1` 恢复推送全量对照。
- 文件边界:`src/orchestrator/duplexOrchestrator.ts`(frozen)+ 新 `src/orchestrator/snapshotWindow.ts`(frozen 目录)+ tests;冻结例外 `DEC-132_SNAPSHOT_SIZE_BOUNDARY`(精确两路径)。**不改** `protocol.ts`/`types.ts`/provider/registry/public。
- 验收:10+ 分钟会话 `snapshotBytesRatio`<0.3、推送快照体积有界、`estimatedBytesPerSec` 明显下降、显式刷新仍 FULL、既有快照消费测试不破。

### Phase R1-B — P1 END 侧中文 endpointing / min-content（依 DEC-131 规则 9 + 规则 8）

- 目标:修长句碎片化、孤立 `。`、空 `transcriptTextFinal`;聚焦 `silenceMsToEnd`、中文停顿处理、min-content gate、active turn finalize 时序;**保留 `cab28ab` 起音 pre-roll 行为**;**不改 ASR provider**。
- 机制(均在已授权/非冻结或将列入例外的文件):
  1. **中文断句调参**(DEC-131 规则 9):dev/pilot preset `silenceMsToEnd` 550/500 → 实验区间 [700,1200],建议起点 **900ms**;保持 `shortPauseMax < silenceMsToEnd < longPauseMin` 序;production preset 不动。文件:`src/config/phase1.ts`(非冻结)。
  2. **VAD 句中停顿容忍**:确认 `endHysteresis` + adaptive 在句中短停(逗号级)下不提前 `isSpeechEnd`;必要时在 `src/audio/vad.ts`(非冻结)微调 hysteresis/端点判定,使「句中 <silenceMsToEnd 的停顿」不收尾。
  3. **服务端 min-content gate**(DEC-131 规则 8):在 `turnController`/`duplexOrchestrator` 的 `transcript_final` 前,对空/纯标点/单非词汇填充词跳过 LLM+TTS,turn 以轻量 `completed` + `min_content_suppressed` 收束;阈值与 DEC-128 客户端 gate 同表;**有义短词(嗯/好/对/在吗/继续)不抑制**(明确「有意处理」而非一刀切)。
  4. **孤立标点合并/抑制**:孤立 `。`(SenseVoice 把静音/换气转成的标点)归入 min-content 抑制;避免成为独立 turn。
- 文件边界:`src/config/phase1.ts`(非冻结)+ `src/audio/vad.ts`(非冻结)+ `src/orchestrator/turnController.ts`(frozen)+ 可能 `src/orchestrator/duplexOrchestrator.ts`(frozen,min-content gate 接入)+ tests;冻结例外 `DEC-131_ENDPOINTING_MINCONTENT`(精确路径,仅列实际改的 frozen 文件)。**不改** provider/ASR/TTS/`protocol.ts`/`types.ts`/registry/public。
- 验收:句中可接受停顿内长句保持单 turn;超短「嗯/好/对」有意处理;孤立标点被抑制或合并;`JOI_ONSET_PREROLL_MS=0` 仍关 pre-roll;pre-roll 默认路径仍保首帧顺序。

### Phase R1-C — Barge-in / self-trigger / playback 边界（**本 R1 仅规划,不实现**）

记录当前风险,**不在本授权内实现**:
- **false barge-in**:回声/残余越过门槛触发自打断(Doc 193 已加 grace/echo-aware/cooldown,但现场仍有零星 `barge_in_commit`)。
- **chunks after barge-in**:抢话后 post-barge 帧计数与窗口关闭(`POST_BARGE_MAX_FRAMES`)。
- **active generation 排序**:多 turn 下 generation/turn-guard 与 stale/superseded 判定(Doc 192/DEC-131 缺陷 1)。
- **playback stop / turn_finished 时序**:自然播完 vs 抢话停 vs newer-turn-superseded 的 end-reason 一致性(Doc 193 + 自然结束误标已修)。
- R1-C 实现须另起独立 WP + Owner 授权 + 独立冻结例外。

### Phase R1-D — 验证矩阵 / Verification matrix（设计,Stage 3 执行）

20–30 轮人工现场验证(Doc 209 `Export transcript`),覆盖:短首字短语、长中文句、句中停顿、逗号级停顿、超短回应(嗯/好/对)、barge-in、full-render(+可选 low-render)。**度量**:首字保留率、长句完整率、孤立标点 turn 率、空 final 率、`speechEndToAsrFinalMs` p50/p95、`snapshotBytesRatio`、false barge-in、自然播完 vs 被打断播放。详见 §4 矩阵。

---

## 3. 实现顺序与提交策略 / Order & commit strategy（Stage 2）

R1-A 与 R1-B 在本授权内自主实现(不再逐文件请点头),但:每个 phase 单独 commit(或一次 staged commit但 checkpoint 明确区分);任何计划外 frozen 文件 / provider·ASR·TTS·registry 需求 → **HARD STOP**;若实现可能破坏 onset pre-roll → 加回归测试。每个冻结例外:带例外跑一次 + 裸跑一次证明 gate 仍拦截。

建议顺序:**R1-A(snapshot 体积,改动隔离、收益明确)→ R1-B(endpointing/min-content,逻辑更深)**,各自 commit。

---

## 4. R1-D 验证矩阵设计 / Verification matrix design

20–30 轮,示例序列(Stage 3 由 Owner 朗读):

1. 你好,我现在测试第一句话。
2. 今天我们继续测试实时全双工。
3. 现在我说一个稍微长一点的句子,中间会有一点停顿,但它不应该被切成两轮。
4. 为什么之前每句话开头容易识别不到,现在我们看看长句会不会完整。
5. 如果我在这里停一下,然后继续说,系统应该知道我还没说完。
6. 嗯。 7. 好。 8. 对。
9. 这个地方我说得很短,你也不要把它当成空白。
10. 我现在尝试打断你。(说话期间打断 JOI 播放)
11–30. 长/短/句中停顿/逗号停顿/barge-in 混合,直到 20–30 轮;另跑一轮 full-render,可选一轮 low-render。

**度量表 / metrics**(逐轮 + 汇总):首字保留率、长句完整率(单 turn 完成占比)、孤立标点 turn 率、空 final 率、`speechEndToAsrFinalMs` p50/p95、`snapshotBytesRatio`(R1-A 前/后)、false barge-in 次数、自然播完 vs 被打断。

---

## 5. 全局红线 / Global redlines

不 force push;不 reset/stash/checkout/clean;不触 Walla WEM(不读/add/删/改);不编辑 Google Drive mirror;不发 roadshow signal;不改 provider/ASR/TTS/registry/Unity;不引依赖;不做 Silero/vad-web spike;不做 AudioWorklet;不做 barge-in calibration 实现(R1-C 仅规划);任何非预期 dirty files 或计划外 frozen path → HARD STOP。R1-A/R1-B 须保留 onset pre-roll、PTT 行为、provider 行为、WebSocket schema。

No force push / reset / stash / checkout / clean; Walla WEM untouched; no Google Drive mirror edit; no roadshow signal; no provider/ASR/TTS/registry/Unity change; no new deps; no Silero/vad-web spike; no AudioWorklet; no barge-in calibration implementation (R1-C is plan-only); any unexpected dirty file or out-of-plan frozen path → HARD STOP. R1-A/R1-B must preserve onset pre-roll, PTT behavior, provider behavior, and the WebSocket schema.

---

## 6. 验收与下一步 / Acceptance & next

- Stage 1(本计划):docs-only,`after:verify` 全绿,commit + push(clean ff)。
- Stage 2:R1-A + R1-B 实现,各 phase 测试 + 冻结例外 + 带例外/裸跑 gate 双跑,commit + push(clean ff)。
- Stage 3:仅重启 8894 取新代码,Owner 跑 20–30 轮,导出 transcript/log/latency/downlink,按 §4 度量回报。
- Stage 4:停止;不进入 R1-C/AudioWorklet/barge-in calibration/provider 替换,等 Owner 决策。
