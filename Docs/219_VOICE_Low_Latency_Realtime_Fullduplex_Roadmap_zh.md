# VOICE Low-latency Realtime Full-duplex Roadmap / VOICE 低延迟实时全双工路线图

| 字段 / Field | 值 / Value |
| --- | --- |
| Status / 状态 | Governance Roadmap · Docs-only · Non-frozen |
| WP / 工作包 | WP-GOV-VOICE-LOW-LATENCY-ROADMAP-DOC-01 |
| Baseline / 基线 | 12a2861af957554da6a7c6fd1c7971c0bbc8bc56 |
| Date / 日期 | 2026-06-13（UTC+8） |
| Execution side / 执行端 | Win11 Codex -> HIMO-KL-JOI |
| Repo / 仓库 | /home/agent/Joi_Prototype |
| Decision class / 决策类别 | Roadmap record · NOT DEC · No implementation authorization |
| Related docs / 相关文档 | Docs/216, Docs/217, Docs/218 |

## 1. 目的 / Purpose

本文归档 Post R1-D 到低延迟实时全双工的治理路线图。它把已经接受的 R1-D headphone debug baseline 与后续稳定实时语音、产品级免耳机语音、R2 streaming duplex、memory/co-presence 和 Unity expression integration 分开，避免把调试通过误写成产品级通过。

This document archives the governance roadmap from post-R1-D toward low-latency realtime full-duplex. It separates the accepted R1-D headphone debug baseline from later stable realtime voice, product-grade hands-free voice, R2 streaming duplex, memory/co-presence, and Unity expression integration, so a debug pass is not mistaken for a product-grade pass.

本文只记录路线、分层、后续 WP、指标模型和治理门槛。本文不授权代码修改、runtime smoke、8894 重启、OPC / tunnel / provider service 重启、provider 替换、ASR/TTS/LLM/registry/WebSocket schema 修改、Memory runtime、Unity、R2 streaming、AudioWorklet、RNNoise 或 no-headset suppression 实现。

This document records only the roadmap, layers, follow-up WPs, metrics model, and governance gates. It authorizes no code change, runtime smoke, 8894 restart, OPC / tunnel / provider-service restart, provider replacement, ASR/TTS/LLM/registry/WebSocket schema change, Memory runtime, Unity, R2 streaming, AudioWorklet, RNNoise, or no-headset suppression implementation.

## 2. 当前状态 / Current State

当前 canonical repo 与 `origin/main` 对齐于 `12a2861af957554da6a7c6fd1c7971c0bbc8bc56`，commit message 为 `docs(voice): accept R1-D headphone debug baseline`。该 commit 已归档 Doc 218 / DEC-136，并接受 R1-D headphone debug baseline。

The current canonical repo and `origin/main` are aligned at `12a2861af957554da6a7c6fd1c7971c0bbc8bc56`, with commit message `docs(voice): accept R1-D headphone debug baseline`. That commit archived Doc 218 / DEC-136 and accepted the R1-D headphone debug baseline.

被接受的范围仅限耳机调试模式下的 Main Voice artifact / playback / autoplay / auto-export correctness。正式 25-turn 复测证据为 session `debug-2fx716`，包括 turn count 27、playbackRecords 25、playable 25/25、`audio_artifact_missing=0`、`HEAD 404 opus=0`、`autoplay_rejected=0`，且导出 JSON 不包含 raw audio / PCM / base64 / blob。

The accepted scope is limited to Main Voice artifact / playback / autoplay / auto-export correctness in headphone debug mode. The formal 25-turn retest evidence was session `debug-2fx716`, including turn count 27, playbackRecords 25, playable 25/25, `audio_artifact_missing=0`, `HEAD 404 opus=0`, `autoplay_rejected=0`, and exported JSON containing no raw audio / PCM / base64 / blob.

产品级 realtime voice 尚未接受。未关闭 gate 包括 no-headset / hands-free、latency SLO、noisy-room robustness、memory/co-presence、Unity 和 R2 streaming。

Product-grade realtime voice is not accepted. The unresolved gates are no-headset / hands-free, latency SLO, noisy-room robustness, memory/co-presence, Unity, and R2 streaming.

## 3. 问题分层 / Problem Layers

### 3.1 Input Capture / 输入采集

输入采集层关注浏览器麦克风约束、实际设备设置、噪声底、房间噪声、自声回灌、短 utterance 存活和主线程卡顿对音频帧的影响。当前浏览器请求已经启用 `echoCancellation`、`noiseSuppression` 和 `autoGainControl`，但这只能作为 debug best-effort，不构成产品级 no-headset 证明。

The input capture layer covers browser microphone constraints, actual device settings, noise floor, room noise, self-audio feedback, short-utterance survival, and main-thread stalls affecting audio frames. The browser request currently enables `echoCancellation`, `noiseSuppression`, and `autoGainControl`, but this is only a debug best-effort and does not prove product-grade no-headset behavior.

### 3.2 ASR / Endpointing / ASR 与断句

ASR / endpointing 层关注 `speech_started`、`speech_ended`、pause handling、partial/final aggregation、ASR-final latency 和第 21 句 pause/repetition 类问题。当前正式 R1-D 指标仍显示 `speechEndToAsrFinalMs` p50 `4476.6ms`、p95 `19541.8ms`，因此必须先解释延迟和 pause 行为，再做进一步实现。

The ASR / endpointing layer covers `speech_started`, `speech_ended`, pause handling, partial/final aggregation, ASR-final latency, and turn-21 style pause/repetition issues. The current formal R1-D metrics still show `speechEndToAsrFinalMs` p50 `4476.6ms` and p95 `19541.8ms`, so latency and pause behavior must be explained before further implementation.

### 3.3 LLM Turn Lifecycle / LLM 回合生命周期

LLM turn layer 关注何时响应、何时等待、何时取消、迟到 final 如何处理、interruption/cancellation 语义如何保真，以及后续 memory/context 注入是否影响实时链路。当前 roadmap 不授权 memory runtime 修复；memory 先进入 audit。

The LLM turn layer covers when to respond, when to wait, when to cancel, how late finals are handled, how interruption/cancellation semantics stay truthful, and whether later memory/context injection affects the realtime path. This roadmap authorizes no Memory runtime fix; memory goes through an audit first.

### 3.4 TTS / First Audio / Prosody / TTS、首音频与语调

TTS 层关注 CosyVoice 分块、TTS request 到 first audio 的时间、长回复合并 artifact、fallback 语义和 prosody quality。`f6f1886` 已经让 completed turns 对 canonical `.wav` artifact 语义更准确，但长回复后半段怪声和“我在这儿”语调问题仍需诊断。

The TTS layer covers CosyVoice chunking, TTS request to first audio, long-response merged artifacts, fallback semantics, and prosody quality. `f6f1886` made canonical `.wav` artifact semantics more accurate for completed turns, but odd long-response sounds and the “我在这儿” prosody issue still need diagnostics.

### 3.5 Playback / Barge-in / 播放与打断

Playback / barge-in 层关注 autoplay、waveform UI、truthful playbackRecords、`owner_live_barge_in`、false barge-in、自声触发、interrupted TTS 和 playback stop 边界。当前 autoplay 已经在耳机模式下可用，但 no-headset 下的 self-trigger 与真实打断仍未验收。

The playback / barge-in layer covers autoplay, waveform UI, truthful playbackRecords, `owner_live_barge_in`, false barge-in, self-trigger, interrupted TTS, and playback-stop boundaries. Autoplay currently works in headphone mode, but self-trigger and genuine interruption under no-headset conditions remain unaccepted.

### 3.6 Evidence / Export / 证据与导出

Evidence / export 层关注 auto-export、transcript/log/latency/downlink 四件套、metrics validity、raw-audio exclusion、`snapshotBytesRatio` 和每轮可复查证据。当前导出可用，但后续 latency roadmap 需要把导出从“能看”升级为“能归因”。

The evidence / export layer covers auto-export, transcript/log/latency/downlink bundles, metrics validity, raw-audio exclusion, `snapshotBytesRatio`, and per-turn reviewable evidence. Export is currently usable, but the latency roadmap needs to upgrade it from “inspectable” to “attribution-ready.”

### 3.7 Future Unity Expression Handoff / 未来 Unity 表情交接

Unity expression layer 只能在 voice contract 稳定之后预留。它应接收 voice-state、emotion、viseme 或 expression hints，而不应反向定义 provider、ASR、TTS、WebSocket schema 或 runtime turn lifecycle。

The Unity expression layer should be reserved only after the voice contract is stable. It should receive voice-state, emotion, viseme, or expression hints, and must not reverse-define providers, ASR, TTS, WebSocket schema, or runtime turn lifecycle.

## 4. Backlog WP Table / 后续 WP 表

| WP | Priority / 优先级 | Dependencies / 依赖 | Deliverable / 交付物 | Acceptance Criteria / 验收标准 | Non-goals / 非目标 | Runtime / Browser Required | Later Code Likely | Risk |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `WP-VOICE-LATENCY-ASR-PAUSE-DIAGNOSTICS-01` | P0 | 中文：Doc 218 / Doc 219；auto-export 四件套。<br>English: Doc 218 / Doc 219 and the auto-export bundle. | 中文：latency breakdown、ASR-final p50/p95 归因、pause/repetition root-cause candidates、next implementation WP。<br>English: latency breakdown, ASR-final p50/p95 attribution, pause/repetition root-cause candidates, and next implementation WP. | 中文：能区分 capture、ASR final、LLM、TTS、download、playback 各段贡献；解释第 21 句类问题。<br>English: distinguish capture, ASR final, LLM, TTS, download, and playback contributions; explain turn-21 style issues. | 中文：不修代码、不调 endpointing、不换 provider。<br>English: no code fix, no endpointing tuning, no provider replacement. | Yes / 是 | Yes / 是 | Medium / 中 |
| `WP-VOICE-NOISE-DIAGNOSTICS-DEBUG-METER` | P0 | 中文：headphone baseline；latency diagnostics 可先行或并行。<br>English: headphone baseline; latency diagnostics may precede or run in parallel. | 中文：mic constraints、actual settings、RMS/noise floor/SNR-like debug meter、环境矩阵。<br>English: mic constraints, actual settings, RMS/noise-floor/SNR-like debug meter, and environment matrix. | 中文：能标记 quiet / normal / noisy room，并证明不记录 raw audio。<br>English: classify quiet / normal / noisy rooms and prove no raw audio is recorded. | 中文：不实现 denoiser、AudioWorklet、RNNoise 或 no-headset suppression。<br>English: no denoiser, AudioWorklet, RNNoise, or no-headset suppression implementation. | Yes / 是 | Yes / 是 | Medium / 中 |
| `WP-VOICE-TTS-FIRST-AUDIO-AND-PROSODY-DIAGNOSTICS` | P0/P1 | 中文：artifact/playback correctness 已接受。<br>English: artifact/playback correctness accepted. | 中文：CosyVoice request→first audio、chunk/merge latency、prosody oddity review、candidate fixes。<br>English: CosyVoice request-to-first-audio, chunk/merge latency, prosody oddity review, and candidate fixes. | 中文：能解释长回复延迟和怪声/语调问题是否来自分块、合并、provider 或播放。<br>English: explain whether long-response latency and odd prosody come from chunking, merging, provider behavior, or playback. | 中文：不换声音、不做 voice clone、不下载模型。<br>English: no voice replacement, no voice clone, no model download. | Maybe / 可能 | Yes / 是 | Medium / 中 |
| `WP-VOICE-R1C-BARGE-IN-PLAYBACK-BOUNDARY-CALIBRATION` | P1 | 中文：latency 与 noise 证据。<br>English: latency and noise evidence. | 中文：real barge-in、false barge-in、self-trigger、interrupted TTS event semantics 与 metrics。<br>English: real-barge-in, false-barge-in, self-trigger, interrupted-TTS event semantics and metrics. | 中文：能解释 natural playback、`owner_live_barge_in`、suppressed false barge-in 和 missed barge-in。<br>English: explain natural playback, `owner_live_barge_in`, suppressed false barge-in, and missed barge-in. | 中文：不改 WebSocket schema、不实现 no-headset suppression。<br>English: no WebSocket schema change and no no-headset suppression implementation. | Yes / 是 | Yes / 是 | High / 高 |
| `WP-VOICE-MIN-CONTENT-CONTEXT-AWARE-BACKCHANNEL-PLAN` | P1/P2 | 中文：latency / ASR timing diagnostics 后；需当前 min-content gate 证据。<br>English: after latency / ASR timing diagnostics; requires current min-content-gate evidence. | 中文：docs-only plan，审计短 utterance / backchannel 语义并定义上下文感知分类。<br>English: docs-only plan that audits short-utterance / backchannel semantics and defines context-aware categories. | 中文：区分 pure acknowledgement、answer-to-question、emotional hesitation、playback backchannel 和 true barge-in；不让短 utterance 默认触发冗长回复。<br>English: distinguish pure acknowledgement, answer-to-question, emotional hesitation, playback backchannel, and true barge-in; do not make short utterances trigger verbose replies by default. | 中文：不实现 runtime；不改 ASR/TTS/provider/memory/barge-in calibration/WebSocket schema。<br>English: no runtime implementation; no ASR/TTS/provider/memory/barge-in calibration/WebSocket schema change. | No / 否 | Yes / 是 | Medium / 中 |
| `WP-VOICE-HANDSFREE-NO-HEADSET-ECHO-SELF-SUPPRESSION-PLAN` | P1 | 中文：noise diagnostics 与 R1-C calibration。<br>English: noise diagnostics and R1-C calibration. | 中文：speaker output + open mic 验证矩阵、self-trigger policy、implementation stages。<br>English: speaker-output plus open-mic validation matrix, self-trigger policy, and implementation stages. | 中文：定义 Owner silent while JOI speaks、Owner interrupt、speaker volume 和 room-noise pass/fail。<br>English: define pass/fail for Owner silent while JOI speaks, Owner interrupt, speaker volume, and room-noise cases. | 中文：计划阶段不实现 AEC、mixer、AudioWorklet、RNNoise。<br>English: plan stage implements no AEC, mixer, AudioWorklet, or RNNoise. | Maybe / 可能 | Yes / 是 | High / 高 |
| `WP-VOICE-R2-STREAMING-DUPLEX-PLAN` | P1/P2 | 中文：latency bottleneck 已归因；R1-C/no-headset gates 清晰。<br>English: latency bottleneck attributed; R1-C/no-headset gates clear. | 中文：artifact-after-completion 到 first-audio/chunk streaming 的 architecture plan、DEC triggers、contract risks。<br>English: architecture plan, DEC triggers, and contract risks for moving from artifact-after-completion to first-audio/chunk streaming. | 中文：明确 internal lifecycle、chunk metadata、completion semantics、schema/endpoint/provider impact。<br>English: define internal lifecycle, chunk metadata, completion semantics, and schema/endpoint/provider impacts. | 中文：不实现 streaming runtime、不改 schema。<br>English: no streaming runtime implementation and no schema change. | No / 否 | Yes / 是 | High / 高 |
| `WP-JOI-MEMORY-EFFECTIVENESS-AUDIT-AND-PLAN` | P2 | 中文：voice baseline 稳定。<br>English: stable voice baseline. | 中文：memory written / persisted / retrieved / injected audit，voice-context plan。<br>English: audit of memory written, persisted, retrieved, and injected, plus voice-context plan. | 中文：能判断“没有记忆感”是 memory 写入、检索、排序、注入还是 LLM 行为问题。<br>English: determine whether the “no memory feel” issue comes from memory writing, retrieval, ranking, injection, or LLM behavior. | 中文：不修 Memory runtime。<br>English: no Memory runtime fix. | Maybe / 可能 | Yes / 是 | Medium / 中 |
| `WP-UNITY-VOICE-EXPRESSION-INTERFACE-RESERVATION-PLAN` | P2 | 中文：voice-state / R2 contract 稳定。<br>English: stable voice-state / R2 contract. | 中文：future voice-state / emotion / viseme handoff interface reservation。<br>English: future voice-state / emotion / viseme handoff interface reservation. | 中文：Unity 只消费稳定 voice-state，不反向定义 runtime/provider。<br>English: Unity consumes stable voice-state only and does not reverse-define runtime/provider behavior. | 中文：不接 Unity、不实现 expression runtime。<br>English: no Unity integration and no expression runtime implementation. | No / 否 | Yes / 是 | Medium / 中 |

## 4.1 Context-aware Min-content Backchannel Pending Plan / 上下文感知最小内容 Backchannel 待处理计划

`WP-VOICE-MIN-CONTENT-CONTEXT-AWARE-BACKCHANNEL-PLAN` 现在是 pending backlog item。它的状态是 pending / not started，且必须先以 docs-only plan 启动，之后才可评估是否实现。

`WP-VOICE-MIN-CONTENT-CONTEXT-AWARE-BACKCHANNEL-PLAN` is now a pending backlog item. Its status is pending / not started, and it must begin as a docs-only plan before any implementation is considered.

问题是当前 min-content gate 可能把独立 `嗯` / `好` / `对` / `可以` 归类为 `filler_only`。当 Owner 只是表示“听到了”时，这是合理的；但如果 JOI 上一轮是问题、提议，或对话上下文需要语义解释，这种纯 filler 处理不足。

The problem is that the current min-content gate may classify standalone `嗯` / `好` / `对` / `可以` as `filler_only`. This is acceptable when the Owner is only acknowledging that JOI was heard, but it is not sufficient when JOI's previous turn was a question, an offer, or a conversational context requiring semantic interpretation.

后续计划必须审计当前 min-content 行为，并定义这些上下文感知类别：`suppressed_as_filler`、`acknowledged_no_reply`、`interpreted_as_answer`、`backchannel_during_playback` 和 `emotional_signal`。

The future plan must audit the current min-content behavior and define these context-aware categories: `suppressed_as_filler`, `acknowledged_no_reply`, `interpreted_as_answer`, `backchannel_during_playback`, and `emotional_signal`.

该计划必须保留 transcript/export 证据，避免让短 utterance 默认触发冗长回复，避免破坏 `嗯` / `好` / `对` 的短回复处理，并与 R1 latency instrumentation 或 ASR provider timing 工作保持分离。

The plan must preserve transcript/export evidence, avoid making short utterances trigger verbose replies by default, avoid breaking `嗯` / `好` / `对` short-response handling, and stay separate from R1 latency instrumentation or ASR provider timing work.

非目标明确：不实现 runtime，不改 ASR/TTS/provider，不改 Memory runtime，不实现 barge-in calibration，不改 WebSocket schema。

Non-goals are explicit: no runtime implementation, no ASR/TTS/provider change, no Memory runtime change, no barge-in calibration implementation, and no WebSocket schema change.

推荐优先级是 P1/P2，位于 latency / ASR timing diagnostics 之后、product-grade conversation polish 之前。它与 R1-C barge-in/playback boundary 和 memory/co-presence 相关，但应保持为独立规划 WP。

Recommended priority is P1/P2 after latency / ASR timing diagnostics and before product-grade conversation polish. The topic is related to R1-C barge-in/playback boundaries and memory/co-presence, but it should remain a separately planned WP.

## 5. 推荐执行顺序 / Recommended Order

推荐顺序从诊断最关键的延迟和输入质量开始，再进入播放边界、no-headset 产品门、R2 streaming、memory 和 Unity。这样可以避免在根因未明时直接实现 streaming 或 suppression。

The recommended order starts with the most critical latency and input-quality diagnostics, then moves to playback boundaries, the no-headset product gate, R2 streaming, memory, and Unity. This prevents implementing streaming or suppression before the root causes are understood.

1. `WP-VOICE-LATENCY-ASR-PAUSE-DIAGNOSTICS-01`
2. `WP-VOICE-NOISE-DIAGNOSTICS-DEBUG-METER`
3. `WP-VOICE-TTS-FIRST-AUDIO-AND-PROSODY-DIAGNOSTICS`
4. `WP-VOICE-R1C-BARGE-IN-PLAYBACK-BOUNDARY-CALIBRATION`
5. `WP-VOICE-MIN-CONTENT-CONTEXT-AWARE-BACKCHANNEL-PLAN`
6. `WP-VOICE-HANDSFREE-NO-HEADSET-ECHO-SELF-SUPPRESSION-PLAN`
7. `WP-VOICE-R2-STREAMING-DUPLEX-PLAN`
8. `WP-JOI-MEMORY-EFFECTIVENESS-AUDIT-AND-PLAN`
9. `WP-UNITY-VOICE-EXPRESSION-INTERFACE-RESERVATION-PLAN`

## 6. 低延迟目标模型 / Low-latency Target Model

低延迟目标必须先被分解成可测段，而不是只看 Owner 主观“慢”。每一轮 browser validation 都应尽量输出从 speech start 到 playback start 的分段指标，并把 failed / null / unpaired marker 明确记录。

The low-latency target must first be decomposed into measurable segments instead of relying only on the Owner's subjective “slow” impression. Each browser validation should produce segmented metrics from speech start to playback start, with failed / null / unpaired markers recorded explicitly.

| Stage / 阶段 | Suggested target / 建议目标 | Metrics / 指标 |
| --- | --- | --- |
| Debug baseline / 调试基线 | 中文：保持 current headphone correctness，不追求产品级延迟。<br>English: preserve current headphone correctness without claiming product latency. | `audio_artifact_missing`, `audio_artifact_not_expected`, playbackRecords, raw audio absent |
| R1.5 diagnostics / R1.5 诊断 | 中文：拆出每段延迟并找出 p95 主因。<br>English: split each latency segment and identify the p95 driver. | speech start -> partial ASR; `speechEndToAsrFinalMs` p50 / p95; ASR final -> LLM first token; LLM first token -> TTS request; TTS request -> first audio; first audio -> playback start; `snapshotBytesRatio` |
| R1-C barge-in / R1-C 打断 | 中文：真实打断、误打断和自声触发可分辨。<br>English: distinguish real interruption, false interruption, and self-trigger. | barge-in detection -> playback stop; false barge-in rate; missed barge-in rate; self-trigger count |
| R2 streaming / R2 流式 | 中文：把 time-to-first-audio 作为核心体验指标。<br>English: make time-to-first-audio the core experience metric. | TTS request -> first audio; inter-chunk latency; first playable at; completion metadata |
| Product hands-free / 产品级免耳机 | 中文：扬声器输出 + 开放麦克风下无持续自触发，真实 Owner 打断仍可用。<br>English: no sustained self-trigger with speaker output plus open microphone, while real Owner interruption still works. | self-trigger count; transcript pollution; false / missed barge-in; speaker-volume matrix; room-noise matrix |

## 7. Governance / DEC Needs / 治理与 DEC 需求

R2 streaming 很可能需要 DEC。任何 WebSocket schema、`ServerMessage`、`ClientMessage`、provider interface、endpoint 或 client-visible event 变更，都必须先停下并写 DEC。

R2 streaming will likely require a DEC. Any change to WebSocket schema, `ServerMessage`, `ClientMessage`, provider interface, endpoint, or client-visible event must stop first and produce a DEC.

no-headset gate 在实现之前需要 DEC 或 gate doc。该 gate 必须先定义 speaker volume、Owner silence、Owner barge-in、self-trigger、transcript pollution 和 room-noise validation matrix。

The no-headset gate needs a DEC or gate document before implementation. That gate must first define speaker volume, Owner silence, Owner barge-in, self-trigger, transcript pollution, and room-noise validation matrices.

Memory runtime implementation 需要先完成 memory effectiveness audit。不得因为语音测试暴露“没有记忆感”就直接改 Memory runtime 或把 memory 注入混进 latency WP。

Memory runtime implementation requires a memory effectiveness audit first. A voice test showing “no memory feel” must not directly trigger Memory runtime changes or mix memory injection into a latency WP.

Unity implementation 需要先完成 interface reservation。Unity 只能在 voice-state / emotion / viseme handoff 明确后接入，不得提前反向定义 voice runtime。

Unity implementation requires interface reservation first. Unity may integrate only after voice-state / emotion / viseme handoff is clear, and must not prematurely reverse-define the voice runtime.

AudioWorklet 或 RNNoise 需要先完成 noise diagnostics。没有噪声和 capture evidence 之前，不得直接引入依赖、模型、WASM、ONNX 或音频线程迁移。

AudioWorklet or RNNoise requires noise diagnostics first. Before noise and capture evidence exists, do not introduce dependencies, models, WASM, ONNX, or audio-thread migration.

## 8. What Must Not Happen / 禁止事项

- 不在 latency diagnostics 前实现 R2 streaming。
  Do not implement R2 streaming before latency diagnostics.
- 不在 no-headset gate plan 前实现 no-headset suppression。
  Do not implement no-headset suppression before the no-headset gate plan.
- 不在 memory audit 前修 Memory runtime。
  Do not fix Memory runtime before the memory audit.
- 不在 Unity interface reservation 前接 Unity。
  Do not integrate Unity before Unity interface reservation.
- 不在 noise diagnostics 前引入 AudioWorklet / RNNoise。
  Do not introduce AudioWorklet / RNNoise before noise diagnostics.
- 不在没有 DEC 的情况下修改 WebSocket schema。
  Do not change WebSocket schema without a DEC.
- 不在没有 Owner 授权的情况下替换 provider。
  Do not replace providers without Owner authorization.
- 不触 Walla WEM。
  Do not touch Walla WEM.

## 9. 下一步 / Next Step

首选下一步是 `WP-VOICE-LATENCY-ASR-PAUSE-DIAGNOSTICS-01`。它应当是 audit / diagnostics WP，目标是解释 p50/p95 ASR-final latency、pause/repetition、snapshot/downlink 关系，并输出下一步实现 WP，而不是直接修改 runtime。

The preferred next step is `WP-VOICE-LATENCY-ASR-PAUSE-DIAGNOSTICS-01`. It should be an audit / diagnostics WP whose goal is to explain p50/p95 ASR-final latency, pause/repetition, and snapshot/downlink relationships, and to produce the next implementation WP rather than modifying runtime directly.

第二选择是 `WP-VOICE-NOISE-DIAGNOSTICS-DEBUG-METER`。如果 Owner 当前环境噪声仍明显影响测试，则可以先建立 noise / mic constraints / RMS meter，再回到 latency 归因。

The second option is `WP-VOICE-NOISE-DIAGNOSTICS-DEBUG-METER`. If the Owner's current environment noise still materially affects testing, establish a noise / mic constraints / RMS meter first, then return to latency attribution.
