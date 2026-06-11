# Doc 210 — JOI 语音实时双工·Continuous 起音保护（pre-roll）·授权 DEC（DEC-133）

# Doc 210 — JOI Voice Realtime Duplex · Continuous Onset Preservation (Pre-roll) · Authorization DEC (DEC-133)

> 文档类型：docs-only 授权 DEC（`WP-VOICE-REALTIME-DUPLEX-CONTINUOUS-ONSET-PRESERVATION-P1-DEC`;**不改代码**;为后续 onset-preservation implement WP 划定授权边界)。
> Document type: docs-only authorization DEC (changes NO code; bounds the future onset-preservation implement WP).

---

## 1. 标题与判定 / Title & verdict

**判定 / Verdict：`ONSET_PRESERVATION_ADJUDICATED_IMPLEMENT_PENDING_OWNER_GATE`。**

裁定在 Continuous 模式为 VAD **增加 pre-roll / lookback 缓冲**,把被 `minSpeechMsToStart` 去抖窗「吃掉」的起音帧补回当前 turn 的 ASR 输入,专门解决 Owner 反馈的「**第一个字经常识别不出来**」。本阶段仅 docs-only。

Adjudicates adding a VAD pre-roll / lookback buffer in Continuous mode so the onset frames consumed by the `minSpeechMsToStart` debounce are recovered into the current turn's ASR input — fixing the Owner's "the first character is often not recognized". This stage is docs-only.

---

## 2. 问题与证据 / Problem & Evidence

- 2026-06-11 19:04–19:20 两轮 A/B(full-render `ptt-13130-lc8u` / low-render `ptt-11264-83bv`)均**明显好于** 14:08 故障轮 → 懒渲染门(`450e70d`)已修复主要的 full-render 主线程卡顿损伤。
- 两轮差异不大(`renderCostMsFull` p50≈1ms vs `renderCostMsLow` p50≈0.2ms)→ 当前**不再是** full-render 主线程卡顿主导。
- Owner 主观确认:仍存在「**第一个字无法识别**」+ 偶发识别错误 + 响应延迟;环境已安静(排除装修噪声主导识别错误)。
- 代码定位(只读 `src/audio/vad.ts` L95–103):`speaking` 帧累计到 `minSpeechMsToStart`(pilot=140ms,≈7 帧)才置 `inSpeech=true`/`isSpeechStart`;**无 pre-roll / lookback 缓冲**——这开头 ~140ms(首字起音/轻辅音)被用于「检测」语音开始,却未纳入送进 ASR 的 turn 音频;叠加 `rmsThreshold=600` + 自适应 `noiseFloor×speechFactor(2.5)`,软起音常要到元音才过阈值,前半字丢失。与「首字丢失」高度吻合。

Evidence: both A/B rounds beat the 14:08 failure run (render fix worked) and barely differ from each other (render no longer dominates), yet the Owner still loses the first character. `vad.ts` requires `minSpeechMsToStart` of above-threshold audio before `speech_started` with NO pre-roll, so the onset frames are spent on detection and never reach ASR — matching the symptom.

---

## 3. 裁定逐项 / Adjudication（覆盖 Owner 的 10 点）

### 3.1 是否增加 VAD pre-roll / lookback buffer — **是 / YES**
在 implement WP 中增加一个有界环形缓冲,持续保留「最近 N ms」的**已收到帧**(continuous 模式客户端本就逐帧上行,含起音前帧);当 `speech_started` commit 时,把缓冲中的 pre-onset 帧补进当前 turn 再接 live 帧。

### 3.2 pre-roll 建议范围 — **300–500ms(建议起点 400ms)**
须 > `minSpeechMsToStart`(140ms)以覆盖被去抖吃掉的窗口,并多留余量覆盖中文起音辅音 + 轻声起头;上界 500ms 防止把过多静音/环境带入。实现 WP 内可在 [300,500] 实验定值,以「首字保留率」为度量。

### 3.3 speech_started 后是否把 pre-roll 一并送入当前 turn — **是 / YES**
commit 瞬间一次性把保留的 pre-onset 帧 flush 进该 turn 的 ASR 输入(顺序在 live 帧之前),保证 ASR 看到完整起音。被 flush 的帧即从缓冲清出,避免重复计入下一 turn。

### 3.4 如何避免把环境噪声误带入 ASR
- **仅在真正 commit 时 flush**:孤立噪声尖峰若从未累计到 `minSpeechMsToStart`,永不触发 flush,环境帧不入 ASR。
- **有界窗口**:只保留 ≤500ms,且可裁剪到「上一段静音边界之后」,不回溯无界历史。
- pre-roll 短(≤0.5s)→ 即便含少量环境,占比小,SenseVoice 鲁棒性可吸收;且不改 `rmsThreshold`/`speechFactor`(不降阈值即不增假起音)。

### 3.5 与 minSpeechMsToStart / rmsThreshold / adaptive noise floor 的关系
pre-roll 与三者**正交**:`minSpeechMsToStart` 仍负责 START 去抖(抗噪),`rmsThreshold` + 自适应 noiseFloor 仍负责阈值;pre-roll 只是**找回**被去抖消耗的帧,**不降低任何阈值、不缩短去抖**(降阈值会增假起音,本 DEC 不走该路)。

### 3.6 与 P1 `silenceMsToEnd` / 中文断句调参的边界
本 DEC 是 **START 侧(起音)**;DEC-131 规则 9 是 **END 侧(`silenceMsToEnd` / 中文断句 [700,1200]ms)**,两者不同。本 WP **不**改 `silenceMsToEnd`、**不**解冻 DEC-131 其余 P1/P2/P3。命名含「P1」仅表「与语音质量 P1 同族」,范围严格限于起音保护。

### 3.7 与 PTT baseline 的关系
PTT baseline(Doc 194/195)是显式按住、**绕开 continuous VAD 起音判定**,故 PTT 不以同样方式丢首字,仍作干净捕获参照。pre-roll 改动**只作用于 continuous VAD 路径**,**不得改变 PTT baseline 行为**。

### 3.8 如何测试「首字是否保留」
- **逐轮 transcript 原文**:复用已落地的 `WP-VOICE-OWNER-CONTINUOUS-TRANSCRIPT-EXPORT-IMPLEMENT`(Doc 209,HEAD `de01d00`,「Export transcript」按钮)导出每轮 `text_final`,对照已知首字短语(如「你好」「今天」「现在」),核对首字保留率。
- **单测**:对 VAD pre-roll 环形缓冲喂合成帧——验证 commit 时 pre-onset 帧被保留并按序 flush、孤立噪声不 flush、窗口上界生效;turn 音频包含起音帧。
- **现场**:实现后 Owner 重测,首字识别率明显上升,无新增假起音。

### 3.9 是否需要 frozen exception 改 `src/audio/vad.ts` 或音频缓冲路径 — **是 / YES**
起音帧缓冲与 flush 落在冻结面(`src/audio/vad.ts`,可能含 `src/orchestrator/turnController.ts` 的音频摄入接缝)。implement WP 须新建**单独审计的 frozen-exception 白名单**(精确路径,沿 `DEC-131_SNAPSHOT_FLOOD_P0` 先例),并以 `JOI_FROZEN_EXCEPTION=...` 显式启用门。本 DEC 授权该边界;实现另起 WP。

### 3.10 本阶段只做 docs-only,不改代码 — **确认**
本 DEC 不改任何代码;不改 `vad.ts`;实现待 Owner 批准独立 implement WP 后进行。

---

## 4. 文件边界 / File boundary（对后续 implement WP）

**允许 / Allowed（frozen exception,仅此清单）**:`src/audio/vad.ts`(pre-roll 环形缓冲 + commit-flush);如确需,`src/orchestrator/turnController.ts`(音频摄入接缝,逐文件列入白名单)+ 一个可选的纯辅助文件(同目录);相关 `tests/**`;记录文档 + manifest/CHANGELOG/WORKING_ON。

**不允许 / NOT allowed**:`silenceMsToEnd` / DEC-131 其余 P1·P2·P3;Silero/vad-web spike;AudioWorklet;barge-in calibration;ASR/TTS provider;WS schema/`protocol.ts`/`types.ts`;registry;`public/**`(PTT baseline 路径不得被改);Unity;Walla WEM / Google Drive mirror。

---

## 5. 选项 / Options

- **A(拒绝)**:降低 `rmsThreshold` / `minSpeechMsToStart` 以少丢首字——会显著增加假起音与噪声误触发,治标致副作用。
- **B(采纳)**:**pre-roll / lookback 缓冲**——找回起音帧而不动阈值/去抖,精准解决首字丢失。
- **C(拒绝)**:直接上 Silero/vad-web 概率 VAD——范围过大、需引模型/依赖,属另一条 spike 线(Doc 196/197),非本问题最小解。

---

## 6. 决策 / Decision（采纳 Option B / adopt Option B）

确认首字丢失根因为「VAD 起音去抖无 pre-roll」,**授权**一个独立 frozen-exception implement WP(`WP-VOICE-REALTIME-DUPLEX-CONTINUOUS-ONSET-PRESERVATION-P1-IMPLEMENT`,名称可由 Owner 定),按 §3 裁定 + §4 文件边界执行;implement 须先出 docs-only plan 获 Owner 批准;启动门 = Owner 批准。允许修改 frozen path,但仅限 §4 清单。本 DEC 不声明 product-ready,不改 runtime readiness。

---

## 7. 红线 / Redlines

DEC 阶段不改代码;不改 `src/audio/vad.ts`;不解冻整个 P1;不做 Silero/vad-web spike;不做 AudioWorklet;不做 barge-in calibration;不改 ASR/TTS provider;不改 registry;不改 WS schema;不声明 runtime ready;不触 Walla WEM / Google Drive mirror;不预占除 DEC-133 外的编号。DEC 不是实现。

No code in the DEC stage; no `vad.ts` change; no full-P1 unfreeze; no Silero/vad-web spike; no AudioWorklet; no barge-in calibration; no ASR/TTS provider change; no registry/WS-schema change; no runtime-ready claim; Walla WEM / Google Drive mirror untouched; reserves no number beyond DEC-133. A DEC is not an implementation.

---

## 8. 验收标准 / Acceptance Criteria（对 implement WP）

1. Continuous 现场:已知首字短语的首字保留率明显上升(对照 Doc 209 transcript 导出);无新增假起音/噪声误触发。
2. PTT baseline 行为不变(回归断言)。
3. 不改 `silenceMsToEnd` 与阈值;pre-roll 在 [300,500]ms 有界。
4. VAD pre-roll 单测 + 全量单测 + 带 frozen-exception 的 `after:verify` 全绿。
5. 仅触 §4 允许清单;P1 其余 / P2 / P3 / provider / schema / registry / public 零改动。

---

## 9. 后续门 / Follow-up gates

1. Owner 批准本 DEC → implement WP 先出 docs-only plan(pre-roll 缓冲设计 + flush 时序 + 测试 + frozen-exception 白名单)→ Owner 批准 → 实现;
2. 实现后 Owner 现场 + transcript 导出验收首字保留;
3. 任何超出 §4 清单的需求 → HARD STOP 另批。
