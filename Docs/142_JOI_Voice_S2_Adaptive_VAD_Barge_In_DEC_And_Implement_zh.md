# Doc 142 - JOI Voice S2 Adaptive VAD + Barge-in Signal Quality (DEC-115) / JOI 语音 S2 自适应 VAD + barge-in 信号质量(DEC-115)

Status: Operational - DEC-115 mirror + implementation/smoke record - src change (non-frozen only)
状态：Operational - DEC-115 镜像 + 实现/smoke 记录 - 改 src(仅非冻结)

WP: `WP-VOICE-S2-REAL-VAD-BARGE-IN`
DEC: `DEC-115`
Baseline: `0fcfabc docs(voice): verify canonical CosyVoice TTS resident + reconcile port`
Roadmap: `Docs/138` S2（真实上行音频驱动 barge_in / interrupt）
Execution side: Opus -> HIMO-KL-JOI
Date: 2026-06-07（UTC+8）
Repo: `/home/agent/Joi_Prototype`
Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`

## 1. 目的 / Purpose

路线图 S2:让真实上行音频更可靠地驱动 barge-in。核源码确认 barge-in 判定链已就位,缺口是**驱动它的 VAD 信号**仍是固定阈值能量 VAD(易误触/早断)。本 WP 在不动冻结 `turnController` / barge-in 判定逻辑的前提下,把 VAD 升级为**自适应、带滞回的能量 VAD**,并验真真实上行音频驱动完整 barge-in 链。

Roadmap S2: make real uplink audio drive barge-in more reliably. The barge-in decision chain already exists; the gap is the **VAD signal driving it**, still a fixed-threshold energy VAD (false triggers / premature ends). Without touching the frozen `turnController` or the barge-in decision logic, this WP upgrades the VAD to an **adaptive, hysteretic energy VAD** and verifies that real uplink audio drives the full barge-in chain.

## 2. barge-in 现状链 / Existing barge-in chain（不改）

`turnController.ingestAudio` → `RMSVAD.evaluate(frame)` → 若 `isSpeechStart` 且 duplex 状态 ∈ {speaking, backchannel} → `barge_in` action → `InterruptionManager.triggerCandidate`(candidate)→ 150–300ms 窗口**自动 commit** → `DuplexOrchestrator.handleInterrupt`:`barge_in_detected` 事件 + pipeline abort + 状态 interrupted→listening。

本 WP 不改其中任一环;只替换最前端的 VAD 信号质量。

## 3. 决策与实现 / Decision and Implementation（DEC-115）

在 `src/audio/vad.ts` `RMSVAD` 内实现自适应 VAD(无 ML 依赖),config 控制,`adaptive=false` 时逐字节等价于旧固定阈值 VAD:

| 机制 / Mechanism | 实现 / Implementation |
| --- | --- |
| 环境噪声地板 / Noise floor | 按会话 EMA(`noiseFloorAlpha=0.05`),**仅在非语音帧更新**,首个非语音帧 bootstrap;永不追逐语音能量 |
| 起始阈值 / Start threshold | `max(rmsThreshold, noiseFloor × speechFactor)`(`speechFactor=2.5`)——onset 须明显高于环境噪声 |
| 滞回结束阈值 / Hysteresis end | 进入语音后用 `startThreshold × endHysteresis`(`endHysteresis=0.6`)——句内短暂下降不提前结束 |
| 开关 / Switch | `src/config/phase1.ts` 三 preset 默认开,env kill-switch `JOI_VAD_ADAPTIVE=false` 可回退 |

授权边界(全部非冻结):`src/audio/vad.ts`、`src/config/phase1.ts`、新增 `tests/audio/vad.test.ts`。冻结影响:**无**——`turnController`(冻结 `src/orchestrator/`)把 `preset.vad` 原样传入 `new RMSVAD(...)`,升级经此非冻结接缝生效;`interfaces.ts` / `types.ts` / WebSocket schema 不改。**不需要 frozen-exception**。

## 4. 验真 / Verification

### 4.1 单测 / Unit tests（`tests/audio/vad.test.ts`，6 passed）

- legacy(非自适应)起始/结束行为不变;`700-rms` 帧在 legacy 下正常启动(>固定 550)。
- 自适应噪声地板:把地板建到 ~400 后,起始阈值升到 `max(550, 400×2.5=1000)`,`700-rms` **不再误启动**;`3000-rms` 明确语音仍启动。
- 滞回:语音中 `400-rms`(< 550 起始,> 330 结束)保持 `speech_active` 且 `pauseDurationMs=0`;legacy 同输入则累积静音(对比)。
- barge-in onset 抗噪:地板 ~500 时,`900-rms` 环境级 burst **不产生 speech start**(防误 barge-in)。

### 4.2 dev smoke（mock providers，临时 harness，已删）

进入 speaking 态后喂真实上行语音 burst(`9000-rms`×12 帧):

| 观测 / Observation | 结果 |
| --- | --- |
| reached_speaking | true |
| `interrupt_candidate` | ✅ |
| `interrupt_commit`（窗口自动 commit） | ✅ |
| `barge_in_detected` | ✅ |

结论:**真实上行音频经自适应 VAD 驱动完整 barge-in 链**,满足 S2 验收。

### 4.3 回归 / Regression

全量套件 **106 文件 / 2355 测试通过(2 skipped),零回归**;`tsc --noEmit` 0 error。

## 5. 非声明 / Non-claims

不改 barge-in/interrupt 判定逻辑、`turnController` / `InterruptionManager` / `DuplexStateMachine` / provider 接口 / `src/types.ts` / WebSocket schema / endpoint;不接 Unity;不开 roadshow 默认发声;不实现 ML VAD / Silero / WebRTC-VAD;不实现 AEC / no-self-trigger(S5)、mixer/ducking(S4)、micro-response 可听播放;不改 ASR / TTS;不向 Git 提交音频/模型/二进制(smoke harness 跑完即删);不触 Walla WEM / Google Drive mirror / roadshow signal / HIMO 8891 restart。

## 6. 参考 / References

- `DECISION_LOG.md` DEC-115、`Docs/138` S2、`Docs/139`/DEC-114(S1)、`Docs/140`(S3)、`Docs/141`(canonical CosyVoice 验真)
- `src/audio/vad.ts`、`src/config/phase1.ts`、`src/orchestrator/turnController.ts`、`src/duplex/interruptionManager.ts`、`src/orchestrator/duplexOrchestrator.ts`
- `tests/audio/vad.test.ts`
- `WORKING_ON.md` / `CHANGELOG.md`
