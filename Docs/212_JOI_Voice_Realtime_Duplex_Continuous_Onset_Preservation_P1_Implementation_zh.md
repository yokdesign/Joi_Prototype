# Doc 212 — JOI 语音实时双工·Continuous 起音保护（pre-roll）·实现记录

# Doc 212 — JOI Voice Realtime Duplex · Continuous Onset Preservation (Pre-roll) · Implementation Record

> 文档类型：实现记录（`WP-VOICE-REALTIME-DUPLEX-CONTINUOUS-ONSET-PRESERVATION-P1-IMPLEMENT`;依 Doc 211 / DEC-133;冻结例外 `DEC-133_ONSET_PREROLL`)。
> Document type: implementation record (per Doc 211 / DEC-133; frozen exception `DEC-133_ONSET_PREROLL`).

---

## 1. 标题与判定 / Title & verdict

**判定 / Verdict：`ONSET_PREROLL_IMPLEMENTED_OWNER_LIVE_VERIFY_PENDING`。**

按 Doc 211 在 `turnController` 增加 per-session 起音 pre-roll 环形缓冲:`speech_started` commit 时把被 `minSpeechMsToStart` 去抖丢弃的 pre-onset 帧按序补进当前 turn 的 ASR 输入,解决「第一个字/音节被截掉」。默认 400ms,`JOI_ONSET_PREROLL_MS=0` 可关。`src/audio/vad.ts` 未改。

---

## 2. 基线 / Baseline

`ba5ffa9`(= `origin/main`;Doc 211 之后)。

---

## 3. 改动 / Changes

| 文件 / File | 改动 / Change |
| --- | --- |
| `src/orchestrator/onsetPreRollBuffer.ts`（新）| 纯助手:`clampOnsetPreRollMs`(钳到 [0,500])、`resolveOnsetPreRollMs`(读 `JOI_ONSET_PREROLL_MS`,默认 400)、`appendOnsetPreRollFrame`(环形缓冲按 `frameMs` 裁到 ≤ preRollMs)。无 I/O / 无时钟 / 无音频解码。|
| `src/orchestrator/turnController.ts`（改）| 新增 `onsetPreRollBySession: Map` + `onsetPreRollMs`(构造器从 env/option 解析钳制);**buffering**:无 active turn 且本帧未推 ASR 的帧入缓冲;**flush**:`isSpeechStart` commit、取得 active turn 后、推 live 帧前,按序 `asr.pushFrame` 缓冲帧再 `delete` 清空。|
| `scripts/gate/frozen-exceptions/DEC-133_ONSET_PREROLL.txt`（新）| 审计白名单,精确两路径(`turnController.ts` + `onsetPreRollBuffer.ts`);默认 off,须 `JOI_FROZEN_EXCEPTION=DEC-133_ONSET_PREROLL` 启用。|
| `tests/orchestrator/onsetPreRollBuffer.test.ts`（新）| 纯助手单测。|
| `tests/orchestrator/onsetPreRollTurnControllerIntegration.test.ts`（新）| turnController 集成单测。|

pre-roll 实现位置:**`turnController.ts`**(持有 PCM + 调 `asr.pushFrame`);`vad.ts` **未改**(只算 RMS、不持 PCM,起音帧丢失本就在 turnController)。

---

## 4. 行为 / Behavior（对应 DEC-133 / kickoff 要点）

- 默认 `400ms`;`JOI_ONSET_PREROLL_MS=0` 关闭(行为等价旧逻辑);钳制范围 [0,500]。
- 非 speech-active、无 active turn 的连续帧入缓冲但**不推 ASR**;`isSpeechStart` commit 时按**原始顺序**先 flush pre-onset 帧再推 live 帧;flush 后清空,**不重复**送帧。
- **孤立噪声**未形成真 `isSpeechStart` → 永不 flush,随窗口老化丢弃,**不入 ASR**。
- **不改** `minSpeechMsToStart` / `rmsThreshold` / adaptive noise floor / END 侧 `silenceMsToEnd` / 中文断句 / provider / ASR / TTS / WS schema / registry / runtime readiness。
- **PTT 说明**:服务端无法区分 PTT 与 continuous(二者都走同一 `audio_chunk → turnController` 路径)。pre-roll 对 PTT 同样只是**找回起音帧**(同一受益机制),turn 生命周期语义不变;集成测试锁定 PTT-style「直接说话→释放静音」仍正常 finalize。`JOI_ONSET_PREROLL_MS=0` 可完全恢复旧行为。

---

## 5. 测试 / Tests（12 例全过）

- 纯助手:钳制 / env 解析 / 环形裁剪(20ms 帧 400ms→20 帧)/ 上界(≤preRoll+1 帧)/ 关闭(0→空)/ 单超长帧保留 1。
- 集成:commit 时 pre-onset 帧按序早于 live 帧入 ASR;孤立噪声零推送;flush 后下一 turn 不重放;`onsetPreRollMs=0` 等价旧逻辑(无 pre-onset 入 ASR);窗口上界生效(40 帧→≤16);PTT-style 仍正常 finalize。
- 回归:DEC-121 deferred-final 集成测试通过;全量 `JOI_FROZEN_EXCEPTION=DEC-133_ONSET_PREROLL npm run after:verify` ALL CHECKS PASSED(build tsc 0 错;**2673 passed / 2 skipped**,+12)。
- 机制完好:**裸跑 gate 仍拦截** frozen 改动(`Frozen files detected … FAIL`),无 exception 不放行。

---

## 6. 现场验证步骤 / Owner live verification

1. 重启 8894 dev server 取新代码(server 侧改动,需重启);
2. Continuous 复测,说已知首字短语(「你好」「今天」「现在」「为什么」);
3. 用 Doc 209「Export transcript」核对 `turnTranscripts[].transcriptTextFinal` 首字保留率较 A/B(`ptt-13130-lc8u`/`ptt-11264-83bv`)明显上升;
4. 确认无新增假起音 / 噪声误触发;如需对照可临时 `JOI_ONSET_PREROLL_MS=0` 重启对比。

---

## 7. 回滚 / Rollback

- 运行时:`JOI_ONSET_PREROLL_MS=0` 重启即字节等价关闭 pre-roll;
- 代码:单 commit `git revert`;
- 治理:`DEC-133_ONSET_PREROLL` 一次性白名单,合入后可归档。

---

## 8. 红线确认 / Redlines

未做:P0.1 snapshot size implement、AudioWorklet、P1 END 侧(`silenceMsToEnd`/中文断句)、P2、P3、barge-in calibration、Silero/vad-web spike、provider/ASR/TTS/WS schema/registry/runtime readiness 改动;未改 `src/audio/vad.ts`;未触 Walla WEM / Google Drive mirror;未 reset/stash/checkout/clean;未 push。

NOT done: P0.1, AudioWorklet, P1 END-side, P2/P3, barge-in calibration, Silero/vad-web spike, provider/ASR/TTS/WS-schema/registry/runtime-readiness changes; `src/audio/vad.ts` unchanged; Walla WEM / Google Drive mirror untouched; no reset/stash/checkout/clean; not pushed.
