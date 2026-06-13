# VOICE R1-D Headphone Debug Baseline Acceptance at f6f1886 / VOICE R1-D 耳机调试基线验收 f6f1886

| 字段 / Field | 值 / Value |
| --- | --- |
| Status / 状态 | Governance Acceptance Record · Docs-only · Non-frozen |
| WP / 工作包 | WP-GOV-VOICE-R1D-DEBUG-BASELINE-ACCEPTANCE-01 |
| Baseline / 基线 | f6f188674a230d32e6cdd11da397d732df71f7f2 |
| Date / 日期 | 2026-06-13（UTC+8） |
| Execution side / 执行端 | Win11 Codex -> HIMO-KL-JOI |
| Repo / 仓库 | /home/agent/Joi_Prototype |
| Decision class / 决策类别 | Governance acceptance decision · DEC-136 · No implementation authorization |
| Related docs / 相关文档 | Docs/216, Docs/217 |

## 1. 目的 / Purpose

本文归档 `f6f1886` 之后的正式 R1-D 25-turn 浏览器复测，并将 Owner 验收结论固化为治理状态：R1-D 耳机调试基线接受，产品级实时语音不接受。

This document archives the formal R1-D 25-turn browser retest after `f6f1886` and records the Owner acceptance decision as governance state: the R1-D headphone debug baseline is accepted, while product-grade realtime voice is not accepted.

本文只记录验证事实、指标、接受范围、未接受范围和后续 gate。本文不授权代码、runtime、OPC、provider、AudioWorklet、Unity、Memory runtime 或 no-headset 实现工作。

This document records only validation facts, metrics, accepted scope, non-accepted scope, and follow-up gates. It authorizes no code, runtime, OPC, provider, AudioWorklet, Unity, Memory runtime, or no-headset implementation work.

## 2. 基线 / Baseline

本次归档基线为 `f6f188674a230d32e6cdd11da397d732df71f7f2`，commit message 为 `fix(voice): align audio artifact probe semantics`。HIMO-KL-JOI canonical repo 与 `origin/main` 在该 commit 对齐。

The archived baseline is `f6f188674a230d32e6cdd11da397d732df71f7f2`, with commit message `fix(voice): align audio artifact probe semantics`. The HIMO-KL-JOI canonical repo and `origin/main` are aligned at this commit.

该 commit 已修正 Main Voice artifact probe 语义：CosyVoice WAV path 只探测 canonical `.wav`，不再做 `.mp3` / `.opus` fallback；interrupted / canceled turns 使用 `audio_artifact_not_expected`，completed turns 仍必须有真实 WAV artifact 和 truthful playback record。

That commit fixed the Main Voice artifact-probe semantics: the CosyVoice WAV path probes only the canonical `.wav`, no longer falls back to `.mp3` / `.opus`; interrupted / canceled turns use `audio_artifact_not_expected`, while completed turns still require a real WAV artifact and truthful playback record.

## 3. 验证类型 / Validation Type

本次验证是 headphone debug browser validation：Owner 使用耳机，在 Win11 本地浏览器打开 HIMO 8894 debug voice UI，运行 formal 25-turn R1-D retest，并依赖 auto-export 生成 transcript / log / latency / downlink 四件套。

This validation was a headphone debug browser validation: the Owner used headphones, opened the HIMO 8894 debug voice UI from the Win11 local browser, ran the formal 25-turn R1-D retest, and relied on auto-export for the transcript / log / latency / downlink bundle.

本次验证不是 no-headset / hands-free 验证，不覆盖扬声器回灌、自声抑制、房间噪声鲁棒性或产品级免耳机体验。

This validation was not a no-headset / hands-free validation. It does not cover speaker feedback, self-voice suppression, room-noise robustness, or product-grade hands-free experience.

本次验证也不是 product-grade realtime voice final pass。它只接受耳机调试模式下的 R1-D debug baseline，用于后续 latency、noise、memory、no-headset 和 R2 planning 的稳定起点。

This validation is also not a product-grade realtime voice final pass. It accepts only the R1-D debug baseline in headphone mode, providing a stable starting point for later latency, noise, memory, no-headset, and R2 planning work.

## 4. Runtime 与浏览器入口 / Runtime and Browser Entry

复测时 HIMO local 8894 已健康，未重启。运行时 provider 状态为 ASR `sensevoice`、TTS `cosyvoice`、LLM `real`。

During the retest, HIMO local 8894 was healthy and was not restarted. Runtime provider state was ASR `sensevoice`, TTS `cosyvoice`, and LLM `real`.

浏览器入口为：`http://127.0.0.1:8894/?ownerContinuousVoiceV0=1&ownerContinuousAutoExportV0=1&downlinkLagV0=1&realtimeLatencyV0=1`。

The browser entry point was: `http://127.0.0.1:8894/?ownerContinuousVoiceV0=1&ownerContinuousAutoExportV0=1&downlinkLagV0=1&realtimeLatencyV0=1`.

## 5. 证据包 / Evidence Bundle

本次 auto-export session 为 `debug-2fx716`，latest manifest 位于 `/tmp/joi-owner-continuous-exports/latest/manifest.json`。四个导出文件均存在、均为有效 JSON，且 latest HTTP endpoints 均返回 `200 OK`。

The auto-export session was `debug-2fx716`, and the latest manifest was `/tmp/joi-owner-continuous-exports/latest/manifest.json`. All four exported files existed, were valid JSON, and their latest HTTP endpoints returned `200 OK`.

| 证据 / Evidence | 路径或结果 / Path or Result |
| --- | --- |
| transcript | `/tmp/joi-owner-continuous-exports/debug-2fx716/1781334042301/owner-continuous-voice-transcript-1781334042301.json` |
| log | `/tmp/joi-owner-continuous-exports/debug-2fx716/1781334042301/owner-continuous-voice-log-1781334042301.json` |
| latency | `/tmp/joi-owner-continuous-exports/debug-2fx716/1781334042301/realtime-latency-report-1781334042301.json` |
| downlink | `/tmp/joi-owner-continuous-exports/debug-2fx716/1781334042301/downlink-lag-report-1781334042301.json` |
| HTTP latest endpoints | `/debug/owner-continuous-exports/latest`, `/transcript`, `/log`, `/latency`, `/downlink` all `200 OK` |
| raw audio fields / 原始音频字段 | raw audio / PCM / base64 / blob absent |

## 6. 关键指标 / Key Metrics

下表记录本轮 R1-D formal retest 的关键指标。它们支持 artifact / playback / autoplay / export correctness 的接受，但同时暴露 latency 和 snapshot ratio 仍需后续治理。

The table below records the key metrics from this formal R1-D retest. They support accepting artifact / playback / autoplay / export correctness, while also showing that latency and snapshot ratio still need follow-up governance.

| 指标 / Metric | 值 / Value |
| --- | --- |
| turn count | `27` |
| playbackRecords | `25` |
| playable records | `25/25` |
| audio_artifact_ready | `25` |
| audio_artifact_missing | `0` |
| audio_artifact_not_expected | `0` |
| HEAD 404 opus | `0` |
| completed long replies missing playback | `0` |
| natural playback | `22` |
| owner_live_barge_in | `3` |
| autoplay rejected | `0` |
| stale active turn | `0` |
| false_barge_in_suppressed | `1` |
| barge_in_commit | `3` |
| punctuation-only turns | `1` |
| empty final | `0` |
| speechEndToAsrFinalMs p50 | `4476.6ms` |
| speechEndToAsrFinalMs p95 | `19541.8ms` |
| snapshotBytesRatio | `0.9270` |

## 7. Owner 主观结果 / Owner Subjective Result

Owner 报告本轮 25-turn 测试实际超过 25 轮，所有轮次 JOI 都能正常回复；主要问题是从 Owner 发声到听见 JOI 的延迟偏高。

The Owner reported that the run actually exceeded 25 turns and JOI responded normally across the run. The main issue was high latency between Owner speech and hearing JOI.

Owner 还指出第 21 句的语音识别出现问题，证据中该 turn 的 ASR 文本确实出现了重复展开的停顿句；最后第 25 句 JOI 发出的“我在这儿”语调不对。除这些点外，整体表现正常。

The Owner also noted that turn 21 had a recognition issue; the evidence confirms that this turn's ASR text repeated and expanded the pause sentence. The Owner also noted that the final turn's “我在这儿” prosody was wrong. Apart from these issues, the overall behavior was normal.

## 8. 接受项 / Accepted Scope

R1-D headphone debug baseline 接受。该接受覆盖耳机模式下的 Main Voice artifact / playback / autoplay / auto-export correctness。

The R1-D headphone debug baseline is accepted. This acceptance covers Main Voice artifact / playback / autoplay / auto-export correctness in headphone mode.

completed assistant replies 需要真实 WAV artifact 和 truthful playback record；本轮 evidence 显示 completed long replies 没有 missing artifact，playback records 均有 `audioUri`、`played:true`、`startedAt` 和 `endedAt`。

Completed assistant replies require a real WAV artifact and a truthful playback record; this run shows no missing artifact for completed long replies, and playback records contain `audioUri`, `played:true`, `startedAt`, and `endedAt`.

auto-export evidence 接受。transcript / log / latency / downlink 四件套可由 worker 读取，且不包含 raw audio / PCM / base64 / blob。

Auto-export evidence is accepted. The transcript / log / latency / downlink bundle is worker-readable and contains no raw audio / PCM / base64 / blob.

## 9. 未接受项 / Not Accepted Scope

产品级 realtime voice 不接受。当前结论不得写成 product-grade pass，也不得绕过 no-headset product gate。

Product-grade realtime voice is not accepted. The current conclusion must not be described as a product-grade pass and must not bypass the no-headset product gate.

no-headset / hands-free 未接受。当前验证仍使用耳机，因此没有证明扬声器输出 + 开放麦克风下的 self-trigger、AEC、barge-in 与 transcript pollution 行为。

No-headset / hands-free is not accepted. This validation still used headphones, so it does not prove self-trigger, AEC, barge-in, or transcript-pollution behavior with speaker output plus an open microphone.

noisy-room robustness 未接受。Owner 之前已经观察到开窗和楼上噪声会影响识别；本轮不把 noisy-room 行为纳入 pass。

Noisy-room robustness is not accepted. The Owner previously observed that open-window and upstairs noise affected recognition; this run does not include noisy-room behavior in the pass.

latency SLO 未接受。`speechEndToAsrFinalMs` p50 / p95 较高，Owner 主观也确认延迟偏高，因此 latency 仍需单独诊断。

Latency SLO is not accepted. `speechEndToAsrFinalMs` p50 / p95 are high, and the Owner also subjectively confirmed high latency, so latency still needs separate diagnosis.

memory / co-presence 未接受。R1-D 中 memory/context 只作为观察项，不作为修复或验收完成项。

Memory / co-presence is not accepted. Memory/context quality in R1-D remains observational only, not a completed fix or acceptance item.

Unity / R2 streaming 未接受。当前 baseline 不授权 Unity 接入或 R2 streaming work。

Unity / R2 streaming is not accepted. This baseline authorizes no Unity integration or R2 streaming work.

## 10. 后续 WP / Follow-up WPs

下一步建议优先处理 latency / snapshot / ASR pause diagnostics，因为本轮 artifact/playback 已稳定，但 ASR-final latency p95 和 snapshotBytesRatio 仍偏高。

The recommended next step is latency / snapshot / ASR pause diagnostics, because artifact/playback is now stable while ASR-final latency p95 and snapshotBytesRatio remain high.

| 优先级 / Priority | WP / Gate | 目的 / Purpose |
| --- | --- | --- |
| P0 | `WP-VOICE-LATENCY-ASR-PAUSE-DIAGNOSTICS-01` | 中文：分析高延迟、ASR pause 重复、snapshot ratio 与 downlink 关系。<br>English: Analyze high latency, ASR pause repetition, snapshot ratio, and downlink relationships. |
| P0 | `WP-VOICE-NOISE-DIAGNOSTICS-DEBUG-METER` | 中文：在不实现降噪的前提下建立噪声诊断与环境判定。<br>English: Establish noise diagnostics and environment classification without implementing noise suppression. |
| P1 | CosyVoice prosody artifact review | 中文：复查长回复后半段怪声和“我在这儿”语调问题。<br>English: Review odd long-response artifacts and the “我在这儿” prosody issue. |
| P1 | VOICE_HANDSFREE_NO_HEADSET_GATE | 中文：另起 no-headset 产品门计划与验证矩阵。<br>English: Start the separate no-headset product-gate plan and validation matrix. |
| P1 | Memory effectiveness audit | 中文：单独评估记忆感和上下文召回质量。<br>English: Separately evaluate memory feel and context-recall quality. |

## 11. Redlines / 红线

本文不授权代码修改、runtime smoke、8894 重启、OPC / tunnel / provider service 重启、`.env` 修改、provider 替换、ASR/TTS/LLM/registry/WebSocket schema 变更、Memory runtime、Unity、R2、AudioWorklet、Walla WEM 触碰、Google Drive mirror 直接编辑或 roadshow signal。

This document authorizes no code change, runtime smoke, 8894 restart, OPC / tunnel / provider-service restart, `.env` edit, provider replacement, ASR/TTS/LLM/registry/WebSocket schema change, Memory runtime, Unity, R2, AudioWorklet, Walla WEM touch, Google Drive mirror direct edit, or roadshow signal.

## 12. Non-claims / 非声明

本文不声明 JOI voice 已产品可用，不声明 no-headset 已通过，不声明 latency 达标，不声明 noisy-room 可用，不声明 memory/co-presence 可接受，不声明 Unity 或 R2 streaming 可以启动。

This document does not claim JOI voice is product-ready, does not claim no-headset is passed, does not claim latency meets target, does not claim noisy-room usability, does not claim memory/co-presence is acceptable, and does not claim Unity or R2 streaming may start.
