# VOICE No-Headset Handsfree Product Gate / VOICE 无耳机免耳机产品门

| 字段 / Field | 值 / Value |
| --- | --- |
| Status / 状态 | Governance Gate · Docs-only · Non-frozen |
| WP / 工作包 | WP-GOV-VOICE-R1D-STATE-FREEZE-01 |
| Baseline / 基线 | 27c8c4a21592a0f3935abec421ecea28893d7120 |
| Date / 日期 | 2026-06-13（UTC+8） |
| Execution side / 执行端 | Win11 Codex -> HIMO-KL-JOI |
| Repo / 仓库 | /home/agent/Joi_Prototype |
| Decision class / 决策类别 | Product gate definition · DEC-134 · No implementation authorization |
| Gate name / Gate 名称 | VOICE_HANDSFREE_NO_HEADSET_GATE |

## 1. 目的 / Purpose

本文定义 JOI Voice 的未来无耳机 / 免耳机产品级验收门。它把当前“戴耳机避免 JOI 听见自己声音”的调试 workaround 与真正产品形态分开，防止耳机模式短测通过被误写为 product-grade realtime voice closure。

This document defines the future no-headset / hands-free product-grade acceptance gate for JOI Voice. It separates the current debugging workaround of wearing headphones to prevent JOI from hearing itself from the actual product shape, so headphone-mode short tests are not mistaken for product-grade realtime voice closure.

## 2. Owner 观察 / Owner Observation

Owner 已指出：当前测试仍需要戴耳机，以避免扬声器输出回灌进麦克风并让 JOI 听见自己的声音。这对调试是合理的临时措施，但不是最终产品合格状态。

The Owner has observed that current testing still requires headphones to avoid speaker output feeding back into the microphone and making JOI hear its own voice. This is a reasonable temporary debugging measure, but it is not an acceptable final product state.

当前 R1-D 浏览器验证可以继续使用 headphones baseline 来减少变量，但任何产品级实时语音结论必须单独通过 no-headset gate。

Current R1-D browser validation may continue using a headphones baseline to reduce variables, but any product-grade realtime voice conclusion must separately pass the no-headset gate.

## 3. 产品要求 / Product Requirement

产品形态要求 JOI 能在扬声器输出和开放麦克风同时存在时工作；JOI 不应把自己的 TTS 转写为 Owner speech，也不应因为自己的声音触发错误 barge-in 或虚假的 user turn。

The product shape requires JOI to work with speaker output and an open microphone at the same time. JOI must not transcribe its own TTS as Owner speech, and it must not trigger false barge-in or fake user turns from its own voice.

产品形态还要求 Owner 的真实打断仍然有效。也就是说，自声抑制不能把真实 Owner speech 一并压掉。

The product shape also requires real Owner barge-in to keep working. In other words, self-audio suppression must not suppress genuine Owner speech.

## 4. Gate 名称 / Gate Name

未来 gate 名称固定为 VOICE_HANDSFREE_NO_HEADSET_GATE。该 gate 是 R1-D 之后产品级实时语音验收的必要门，不是当前 WP 的实现授权。

The future gate name is fixed as VOICE_HANDSFREE_NO_HEADSET_GATE. This gate is required for product-grade realtime voice acceptance after R1-D, but it is not implementation authorization in this WP.

## 5. 验证矩阵 / Validation Matrix

验证矩阵必须覆盖耳机 baseline、不同扬声器音量、Owner 静默、Owner 打断、长 JOI 回复和不同房间噪声。该矩阵应在未来独立 WP 中细化执行脚本和 pass/fail 阈值。

The validation matrix must cover headphone baseline, multiple speaker volumes, Owner silence, Owner interruption, long JOI replies, and different room-noise conditions. A future separate WP should refine the execution script and pass/fail thresholds.

| 场景 / Scenario | 目标 / Goal |
| --- | --- |
| Headphones baseline / 耳机 baseline | 中文：确认无回灌条件下链路本身正常。<br>English: Confirm the path itself works without acoustic feedback. |
| Speaker low volume / 扬声器低音量 | 中文：低音量外放时无自触发。<br>English: No self-trigger at low speaker volume. |
| Speaker medium volume / 扬声器中音量 | 中文：常规产品音量下无明显 transcript pollution。<br>English: No obvious transcript pollution at normal product volume. |
| Speaker high volume / 扬声器高音量 | 中文：压力场景；可降级但必须记录。<br>English: Stress scenario; degradation is allowed only if recorded. |
| Owner silent while JOI speaks / JOI 说话时 Owner 静默 | 中文：JOI 不应把自己的话识别成 Owner speech。<br>English: JOI must not recognize its own voice as Owner speech. |
| Owner interrupts while JOI speaks / JOI 说话时 Owner 打断 | 中文：真实 barge-in 必须成功进入用户 turn。<br>English: Real barge-in must successfully enter a user turn. |
| Long JOI response / 长 JOI 回复 | 中文：长 TTS 输出下仍不得发生持续自触发。<br>English: Long TTS output must not cause sustained self-triggering. |
| Quiet room / 安静房间 | 中文：低噪声 baseline。<br>English: Low-noise baseline. |
| Normal room noise / 正常房间噪声 | 中文：接近日常使用条件。<br>English: Closer to everyday use conditions. |

## 6. 指标 / Metrics

future gate 至少应记录 self-trigger false ASR turns、false_barge_in_suppressed、real barge_in_commit success、missed barge-in、JOI 自己话语污染 transcript 的情况，以及 Owner 主观 no-headset 体验。

The future gate should record at minimum self-trigger false ASR turns, false_barge_in_suppressed, real barge_in_commit success, missed barge-in, transcript pollution from JOI's own words, and the Owner's subjective no-headset experience.

| 指标 / Metric | 说明 / Meaning |
| --- | --- |
| self-trigger false ASR turns | 中文：Owner 静默时由 JOI 自声触发的虚假 ASR turn 数。<br>English: Count of false ASR turns triggered by JOI's own voice while the Owner is silent. |
| false_barge_in_suppressed | 中文：系统抑制的疑似自声打断数量。<br>English: Count of suspected self-audio interruptions suppressed by the system. |
| real barge_in_commit success | 中文：Owner 真实打断被正确提交的数量。<br>English: Count of genuine Owner interruptions correctly committed. |
| missed barge-in | 中文：Owner 真实打断未被系统接住的数量。<br>English: Count of genuine Owner interruptions missed by the system. |
| transcript pollution | 中文：transcript 中出现 JOI 自己 TTS 词句的次数和严重程度。<br>English: Frequency and severity of JOI's own TTS words appearing in transcript. |
| Owner subjective result | 中文：Owner 对免耳机体验是否自然、可信、可持续的主观判断。<br>English: Owner judgment of whether the no-headset experience is natural, trustworthy, and sustainable. |

## 7. 重要区分 / Important Distinction

Headphone mode 可以继续作为 debug mode 使用，因为它减少声学变量，有利于定位 ASR、TTS、LLM、playback 和 endpointing 问题。但 headphone mode 不能关闭 product-grade realtime voice。

Headphone mode may remain a debug mode because it reduces acoustic variables and helps isolate ASR, TTS, LLM, playback, and endpointing issues. But headphone mode cannot close product-grade realtime voice.

未来可以存在 half-duplex speaker-safe fallback，例如 JOI 播放时暂停开放麦克风或降低捕获敏感度。但这种 fallback 不是 true full-duplex，不能代替 full-duplex hands-free gate。

A future half-duplex speaker-safe fallback may exist, for example pausing open-mic capture or reducing capture sensitivity while JOI speaks. But that fallback is not true full-duplex and cannot replace the full-duplex hands-free gate.

## 8. Redlines / 红线

本 gate 文档不授权 AEC、mixer、AudioWorklet、provider 替换、ASR/TTS/LLM/registry 修改、WebSocket schema 修改、Unity 接入、OPC 执行、runtime smoke、8894 重启或真实音频采集。

This gate document authorizes no AEC, mixer, AudioWorklet, provider replacement, ASR/TTS/LLM/registry modification, WebSocket schema change, Unity integration, OPC execution, runtime smoke, 8894 restart, or real audio capture.

## 9. Non-claims / 非声明

本文不声明当前无耳机体验可用，不声明 browser AEC 足够，不声明 no-self-trigger policy 已实现产品级能力，也不声明 R2 streaming 可以绕过该 gate。

This document does not claim the current no-headset experience is usable, does not claim browser AEC is sufficient, does not claim no-self-trigger policy has product-grade capability, and does not claim R2 streaming can bypass this gate.
