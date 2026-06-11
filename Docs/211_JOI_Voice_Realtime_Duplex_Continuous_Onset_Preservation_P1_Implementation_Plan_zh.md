# Doc 211 — JOI 语音实时双工·Continuous 起音保护（pre-roll）·实现计划

# Doc 211 — JOI Voice Realtime Duplex · Continuous Onset Preservation (Pre-roll) · Implementation Plan

> 文档类型：docs-only 实现计划（`WP-VOICE-REALTIME-DUPLEX-CONTINUOUS-ONSET-PRESERVATION-P1-IMPLEMENT-PLAN`;**不改代码**;依 Doc 210 / DEC-133;为后续 implement WP 划定设计与冻结例外边界)。
> Document type: docs-only implementation plan (changes NO code; per Doc 210 / DEC-133; bounds the future implement WP).

---

## 1. 标题与判定 / Title & verdict

**判定 / Verdict：`ONSET_PRESERVATION_PLAN_READY_IMPLEMENT_PENDING_OWNER_GATE`。**

把 Doc 210 / DEC-133 裁定的「Continuous 模式 VAD 起音 pre-roll」落成可执行实现计划:环形缓冲保留起音前帧,`speech_started` commit 时按序补进当前 turn 的 ASR 输入,专门解决「第一个字经常识别不出来」。本阶段仅 docs-only,不动代码。

Turns the DEC-133 onset pre-roll ruling into an executable plan: a ring buffer retains pre-onset frames and flushes them, in order, into the current turn's ASR input on `speech_started` commit — fixing the lost first character. Docs-only.

---

## 2. 代码现状（只读核对）/ Current code path (read-only)

关键修正(对 Doc 210 §3.9 的精确化):**起音帧丢失发生在 `src/orchestrator/turnController.ts`,不在 `src/audio/vad.ts`**。

- `RMSVAD.evaluate(frame)`(`src/audio/vad.ts`)**只算 RMS** 与状态,**从不持有 PCM**;起音帧累计到 `minSpeechMsToStart` 才置 `inSpeech`/`isSpeechStart`。
- `turnController.ingestAudio(frame)`(L84+):`vad.evaluate` 后,**只有** `detection.isSpeechStart || detection.state === "speech_active"` 时才 `this.asr.pushFrame(sessionId, turnId, frame)`(L186–189)。
- 因此:起音前那 ~140ms 帧(`inSpeech` 翻转前、state 仍 `silent`)**到了 turnController 但从未 pushFrame 进 ASR** → 首字丢失。continuous 模式客户端虽逐帧上行(含起音前帧),这些帧到 turnController 后被丢弃。

结论:pre-roll 缓冲应落在 **turnController**(它持有 `frame` 的 PCM 且调用 `asr.pushFrame`);`vad.ts` **可不改**(起音判定逻辑不变)——这与 Doc 210「可能含 turnController 接缝」一致,本计划将其精确为**主改文件 = turnController.ts**。

---

## 3. 设计 / Design（覆盖 DEC-133 / kickoff 13 点）

### 3.1 pre-roll ring buffer（点 1）
在 turnController 维护 per-session 环形缓冲 `onsetPreRollBySession: Map<sessionId, AudioFrame[]>`:
- 每帧进入 `ingestAudio` 时,若**当前未在 speech**(无 active turn 的 speech_active 推流),把该 `frame` 入缓冲;
- 缓冲按累计时长裁剪:丢弃超过 `preRollMs` 的最旧帧(用各帧 `frameMs` 累加,典型 20ms/帧 → 400ms≈20 帧);
- 一旦进入 speech 推流期,缓冲停止增长(或继续滚动但不影响,见 3.3 flush 后清空)。

### 3.2 默认时长（点 2）
`PRE_ROLL_MS` 默认 **400ms**,可配置范围 **[300,500]ms**(常量 + 可选 env/preset 覆盖,实现 WP 定);须 > `minSpeechMsToStart`(140ms)以覆盖被去抖消耗的窗口并留中文起音余量;上界 500ms 防带入过多静音/环境。

### 3.3 speech_started commit 时 flush（点 3）
在 L136 `if (detection.isSpeechStart)` 分支内、**创建/取得 active turn 之后、L188 推 live frame 之前**:
- 取缓冲中最近 `preRollMs` 的 pre-onset 帧(已按到达顺序);
- 逐帧 `this.asr.pushFrame(sessionId, activeTurn.turnId, preFrame)`,**顺序在当前 commit 帧之前**;
- flush 完**清空该 session 缓冲**,避免重复计入或漏到下一 turn;
- 当前 commit 帧仍按原 L188 推流一次(不重复 push)。
- 仅对**新建 turn 的真起音**做 flush;barge-in 路径(L137 旧 turn 被抢占)按实现 WP 评估是否同样补起音(默认也补,因新 turn 同样需要首字)。

### 3.4 避免孤立噪声进入 ASR（点 4）
- **仅在真 `isSpeechStart` commit 时 flush**:孤立噪声尖峰若从未累计到 `minSpeechMsToStart`,`isSpeechStart` 不触发 → 永不 flush,缓冲帧随滚动被丢弃,不入 ASR;
- **有界窗口** ≤500ms;
- 可选增强(实现 WP 评估):flush 前按帧 RMS 裁掉缓冲最前端明显低于 `noiseFloor`/`rmsThreshold` 的纯静音帧,只补「起音上升沿」段;默认保留完整窗口(简单、首字优先)。

### 3.5 与 `minSpeechMsToStart=140ms` 的关系（点 5）
正交。`minSpeechMsToStart` 仍负责起音去抖(抗噪、防假起音),**不变**;pre-roll 只**找回**被该去抖消耗的帧。两者叠加效果 = 既保留抗噪去抖,又不丢首字。

### 3.6 与 `rmsThreshold` / adaptive noise floor 的关系（点 6）
不改 `rmsThreshold`、不改 `speechFactor`/`noiseFloorAlpha`/adaptive 逻辑(改阈值会增假起音,本计划不走)。pre-roll 是 turnController 层的帧补发,与 vad.ts 的阈值/噪声地板互不干扰;adaptive noiseFloor 仍只在非 speech 帧更新(vad.ts L124,不变)。

### 3.7 与 END 侧 `silenceMsToEnd` / 中文断句的边界（点 7）
本计划是 **START 侧(起音)**;`silenceMsToEnd` / 中文断句 [700,1200]ms 是 **END 侧(DEC-131 规则 9)**。本 WP **不**改 `silenceMsToEnd`、**不**解冻 DEC-131 其余 P1/P2/P3。

### 3.8 PTT 路径不受影响（点 8）
PTT baseline(Doc 194/195)走显式按住、不依赖 continuous VAD 起音判定。pre-roll 逻辑挂在 continuous 的 `isSpeechStart` 路径;实现 WP 须确保 PTT 路径(按住即推流)**不经过** pre-roll flush 或经过但语义等价无副作用——以回归断言锁定 PTT 行为不变。

### 3.9 候选文件清单（点 9）
- **主改 / primary**：`src/orchestrator/turnController.ts`(环形缓冲 + commit-flush;持有 PCM 与 `asr.pushFrame`)。
- **可选 / optional**：`src/audio/vad.ts` —— **默认不改**;仅当需要 VAD 暴露「本次起音消耗了多少帧」以精确裁窗时才动(尽量避免,保持 vad.ts frozen)。
- **可选纯助手 / optional pure helper**：`src/orchestrator/` 内新增一个纯函数文件(如 `onsetPreRollBuffer.ts`)封装环形缓冲裁剪逻辑,便于单测(无 I/O、无时钟)。
- **测试 / tests**：`tests/orchestrator/**`(新增 pre-roll 单测)。
- **文档**:实现记录 + manifest/CHANGELOG/WORKING_ON。

### 3.10 frozen-exception 白名单草案（点 10）
新建 `scripts/gate/frozen-exceptions/DEC-133_ONSET_PREROLL.txt`(沿 `DEC-131_SNAPSHOT_FLOOD_P0` 先例;默认 off,须 `JOI_FROZEN_EXCEPTION=DEC-133_ONSET_PREROLL` 显式启用),精确路径仅:
```
src/orchestrator/turnController.ts
src/orchestrator/onsetPreRollBuffer.ts   # 若采用纯助手
```
`src/audio/vad.ts` **仅当确需才加入**(实现 WP 评估后,若动则补入并在白名单注明)。显式非白名单:`silenceMsToEnd`/preset、provider、`protocol.ts`/`types.ts`、registry、`public/**`、Unity。`src/types.ts` 与 `src/providers/interfaces.ts` 永久禁止入白名单。

### 3.11 单元测试计划（点 11）
- 纯助手(若采用):环形缓冲按 `preRollMs` 裁剪正确(添加/超界丢弃/累计时长)。
- turnController:
  - 喂「N 帧静音上升沿 + 触发 isSpeechStart」→ 断言 commit 时**先按序 pushFrame 了 pre-onset 帧**再推 live 帧(mock ASR 记录 pushFrame 调用序列与帧数)；
  - 孤立噪声(单帧/未达 `minSpeechMsToStart`)→ 断言**零 flush**、ASR 未收到这些帧;
  - flush 后缓冲清空 → 下一 turn 不重复补旧帧;
  - `preRollMs` 上界:超窗的最旧帧不被补;
  - PTT/非 continuous 路径回归:行为不变(无意外 flush)。
- 全量回归 + 带 frozen-exception 的 `after:verify` 全绿。

### 3.12 现场验证步骤（点 12）
1. 实现后重启 8894 dev server 取新代码,Owner 戴耳机 Continuous 复测;
2. 说一组**已知首字短语**(如「你好」「今天」「现在」「为什么」);
3. 用 **Doc 209 的「Export transcript」** 导出每轮 `turnTranscripts[].transcriptTextFinal`,核对首字是否保留(对照期望首字);
4. 通过判据:首字保留率明显上升,无新增假起音/噪声误触发;并与本次 A/B(`ptt-13130-lc8u`/`ptt-11264-83bv`)对照。

### 3.13 回滚方案（点 13）
- `PRE_ROLL_MS=0`(或 env `JOI_ONSET_PREROLL_MS=0`)即关闭 pre-roll,行为字节等价回退到现状——现场异常可不回滚代码即关闭;
- 单 commit 落地,`git revert` 即回退;
- frozen-exception 仅本 WP 一次性使用,实现合入后白名单可归档。

---

## 4. 实现顺序 / Implementation order（对 implement WP）

1. 纯助手 `onsetPreRollBuffer`(若采用)+ 单测;
2. turnController 接入环形缓冲 + commit-flush + `PRE_ROLL_MS`/env 开关 + 单测;
3. PTT/回归断言;
4. frozen-exception 白名单 + 带例外 `after:verify`;
5. 实现记录文档 + manifest/CHANGELOG/WORKING_ON。
单 commit(或按上述分步,便于回退),实现前先经本计划 Owner 批准。

---

## 5. 验收标准 / Acceptance Criteria（对 implement WP）

1. Continuous 现场已知首字短语保留率明显上升(Doc 209 transcript 导出核对),无新增假起音;
2. PTT baseline 行为不变(回归断言);
3. 不改 `silenceMsToEnd`/阈值;pre-roll∈[300,500]ms,默认 400ms;`PRE_ROLL_MS=0` 可关;
4. pre-roll 单测 + 全量单测 + 带 frozen-exception `after:verify` 全绿;
5. 仅触 §3.10 白名单;`vad.ts` 尽量不改;P1 其余/P2/P3/provider/schema/registry/public 零改动。

---

## 6. 红线 / Redlines

本计划 docs-only,不改任何代码;不改 `src/audio/vad.ts`/`src/orchestrator/turnController.ts`;不改 provider/ASR/TTS;不做 Silero/vad-web spike;不做 AudioWorklet;不做 barge-in calibration;不做 P0.1 snapshot size implement;不解冻整个 P1;不触 Walla WEM;不 reset/stash/checkout/clean。实现须待 Owner 批准本计划后另起 implement WP。

This plan is docs-only; no code change; no `vad.ts`/`turnController.ts` edit; no provider/ASR/TTS change; no Silero/vad-web spike; no AudioWorklet; no barge-in calibration; no P0.1 implement; no full-P1 unfreeze; Walla WEM untouched. Implementation waits for Owner approval of this plan.
