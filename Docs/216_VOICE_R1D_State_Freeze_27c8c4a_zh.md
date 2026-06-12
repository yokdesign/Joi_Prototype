# VOICE R1-D State Freeze at 27c8c4a / VOICE R1-D 状态冻结 27c8c4a

| 字段 / Field | 值 / Value |
| --- | --- |
| Status / 状态 | Governance Freeze · Docs-only · Non-frozen |
| WP / 工作包 | WP-GOV-VOICE-R1D-STATE-FREEZE-01 |
| Baseline / 基线 | 27c8c4a21592a0f3935abec421ecea28893d7120 |
| Date / 日期 | 2026-06-13（UTC+8） |
| Execution side / 执行端 | Win11 Codex -> HIMO-KL-JOI |
| Repo / 仓库 | /home/agent/Joi_Prototype |
| Decision class / 决策类别 | Governance freeze record · DEC-adjacent · No implementation authorization |
| Related DEC / 相关 DEC | DEC-131, DEC-132, DEC-133, DEC-134 |

## 1. 目的 / Purpose

本文冻结 27c8c4a 时点的 JOI Voice R1-D 事实状态，避免继续把 runtime smoke、修复、产品验收和下一阶段路线混在同一个连续推进流中。本文只记录当前事实、阶段判断、未关闭风险和下一步 gate，不授权任何新的代码、runtime、OPC、provider、AudioWorklet、Unity 或 Memory runtime 工作。

This document freezes the JOI Voice R1-D factual state at commit 27c8c4a, so runtime smoke, fixes, product acceptance, and next-stage roadmap work do not keep blending into one continuous execution stream. It records only current facts, stage judgments, unresolved risks, and next gates; it authorizes no new code, runtime, OPC, provider, AudioWorklet, Unity, or Memory runtime work.

## 2. 当前基线 / Current Baseline

当前工程基线为 27c8c4a21592a0f3935abec421ecea28893d7120，commit message 为 fix(voice): synthesize long CosyVoice replies and expand turn text。该 commit 已普通 push 到 origin/main，HIMO-KL-JOI canonical repo 与 GitHub mirror 在该点对齐。

The current engineering baseline is 27c8c4a21592a0f3935abec421ecea28893d7120, with commit message fix(voice): synthesize long CosyVoice replies and expand turn text. That commit has been pushed normally to origin/main, and the HIMO-KL-JOI canonical repo and GitHub mirror are aligned at that point.

本 freeze 只固定事实状态，不声明 R1-D 已产品级完成，也不替代后续短 smoke、25-turn 复测或 no-headset 产品 gate。

This freeze records factual state only. It does not claim R1-D is product-grade complete, and it does not replace the next short smoke, the 25-turn retest, or the no-headset product gate.

## 3. 已推送栈摘要 / Pushed Stack Summary

以下栈已经进入 origin/main，构成当前 R1-D 语音链路的可验证 baseline。

The following stack has landed in origin/main and forms the current verifiable baseline for the R1-D voice path.

| 领域 / Area | 当前事实 / Current fact |
| --- | --- |
| Autoplay + waveform / 自动播放与波形 | 中文：Owner Continuous 浏览器播放已经从手动 audio control 迁移到 gated autoplay + waveform UI；Owner 已确认自动听到 JOI。<br>English: Owner Continuous browser playback has moved from manual audio controls to gated autoplay plus waveform UI; the Owner confirmed hearing JOI automatically. |
| Auto-export / 自动导出 | 中文：Owner Continuous 支持 transcript/log/latency/downlink 四件套自动导出，worker 可读 latest manifest。<br>English: Owner Continuous supports automatic export of transcript, log, latency, and downlink bundles, with a worker-readable latest manifest. |
| Runtime status cards / 运行状态卡 | 中文：Debug Console cockpit 通过安全 debug endpoint 显示真实 ASR/TTS/LLM provider 标签和 LLM 模型标签。<br>English: The Debug Console cockpit uses a safe debug endpoint to show real ASR/TTS/LLM provider labels and LLM model labels. |
| R1-A snapshot reduction / R1-A 快照缩减 | 中文：主动 debug_snapshot 推送已降低体积和频率，当前作为 R1-A baseline 接受。<br>English: Proactive debug_snapshot pushes have been reduced in size and frequency and are accepted as the current R1-A baseline. |
| R1-B opening preservation / R1-B 开头保留 | 中文：长句开头内容保留和 endpointing follow-up 已进入当前 baseline，当前作为 R1-B baseline 接受。<br>English: Long-utterance opening-content preservation and endpointing follow-up fixes are part of the current baseline and are accepted as the current R1-B baseline. |
| CosyVoice long response artifact / CosyVoice 长回复 artifact | 中文：27c8c4a 将 CosyVoice 长回复改为标点感知分块、顺序合成、合并单一 WAV artifact，并修复 Current Turn 长文本显示。<br>English: 27c8c4a changed long CosyVoice replies to punctuation-aware chunked synthesis, sequential synthesis, one merged WAV artifact, and fixed Current Turn long-text display. |

## 4. 当前接受状态 / Accepted Current Baseline

R1-A 已接受为当前 baseline：snapshot reduction 不代表最终 bandwidth 最优，但已从之前几乎全量、长会话膨胀的状态进入可继续验证状态。

R1-A is accepted as the current baseline: snapshot reduction does not mean final bandwidth optimality, but it has moved the system from near-full, long-session growth into a state suitable for continued validation.

R1-B 已接受为当前 baseline：长句开头保留、句中停顿和空 final / 孤立标点问题相比早期失败轮已明显改善，可作为后续 R1-D 复测基线。

R1-B is accepted as the current baseline: long-utterance opening preservation, mid-sentence pause handling, and empty-final / isolated-punctuation behavior are materially improved versus earlier failed runs, and can serve as the baseline for the next R1-D retest.

## 5. 尚未接受 / Not Yet Accepted

以下项目尚未关闭，任何 checkpoint 不得把它们写成已完成。

The following items are not closed yet, and no checkpoint should describe them as complete.

| 项目 / Item | 状态 / State |
| --- | --- |
| Full R1-D final pass / 完整 R1-D final pass | 中文：未接受；需要在 27c8c4a 之后重新执行正式 25-turn 浏览器验证。<br>English: Not accepted; the formal 25-turn browser validation must be rerun after 27c8c4a. |
| Browser playback final closure / 浏览器播放最终闭环 | 中文：未接受；27c8c4a 已通过短 smoke，但还需要 post-push 短 smoke 固化。<br>English: Not accepted; 27c8c4a passed a short smoke, but a post-push short smoke is still needed. |
| No-headset / hands-free / 无耳机免耳机 | 中文：未启动；当前戴耳机是调试 workaround，不是产品合格状态。<br>English: Not started; headphone use is a debugging workaround, not a product-grade state. |
| Memory quality / 记忆质量 | 中文：观察项；R1-D 中 memory/context 质量尚未进入修复或验收阶段。<br>English: Observational only; memory/context quality has not entered a fix or acceptance phase in R1-D. |
| Latency tuning / 延迟调优 | 中文：未关闭；TTS 主导延迟仍存在，当前未做调优。<br>English: Not closed; TTS-dominant latency remains, and no latency tuning has been done in this freeze. |

## 6. 关键证据 / Key Evidence

7ce2d97 formal retest 的关键数据为：25 turns，isolated punctuation 0，empty final 0，stale active 0，snapshotBytesRatio 0.9279526483340288，speechEndToAsrFinalMs p50 5575ms / p95 15291ms，browser playback 为 partial pass。该轮说明 R1-A/R1-B 相比早期失败已经大幅改善，但 playback 仍未完全关闭。

Key data from the 7ce2d97 formal retest: 25 turns, isolated punctuation 0, empty final 0, stale active 0, snapshotBytesRatio 0.9279526483340288, speechEndToAsrFinalMs p50 5575ms / p95 15291ms, and browser playback partial pass. That run shows R1-A/R1-B improved substantially from earlier failures, but playback was not fully closed.

27c8c4a local smoke 的关键数据为：playbackRecords 3，audio_artifact_missing 0，snapshotBytesRatio 0.8378106762437253，Owner 报告三句 JOI 均自动出声。该证据支持长回复 artifact 修复和 autoplay path 的短 smoke 通过，但仍不等于完整 R1-D final pass。

Key data from the 27c8c4a local smoke: playbackRecords 3, audio_artifact_missing 0, snapshotBytesRatio 0.8378106762437253, and the Owner reported all three JOI responses auto-played. This evidence supports the long-response artifact fix and the autoplay path short smoke, but it is not the full R1-D final pass.

## 7. 为什么暂停测试 / Why Testing Is Paused

测试现在暂停，是因为 Codex 已连续推进多轮 runtime 修复，从 autoplay、auto-export、runtime status、R1-A/R1-B 到 CosyVoice artifact 都已经进入同一长链路。继续无边界测试会把观察、修复和验收混在一起，增加误判风险。

Testing is paused because Codex has already advanced multiple runtime fixes in one long chain, including autoplay, auto-export, runtime status, R1-A/R1-B, and CosyVoice artifacts. Continuing unbounded tests would mix observation, fixing, and acceptance, increasing the risk of false closure.

下一次 runtime action 必须明确授权、短边界、证据优先。默认下一步不是继续编码，而是先做 27c8c4a post-push short smoke。

The next runtime action must be explicitly authorized, tightly bounded, and evidence-first. The default next step is not more coding; it is the 27c8c4a post-push short smoke.

## 8. 推荐后续顺序 / Recommended Next Order

推荐顺序是：先做 27c8c4a post-push short smoke，再做正式 25-turn R1-D retest，然后单独起 no-headset / hands-free plan，再做 memory effectiveness audit，最后只有在 R1-D gates 稳定后才进入 R2 streaming。

The recommended order is: run the 27c8c4a post-push short smoke first, then rerun the formal 25-turn R1-D validation, then start a separate no-headset / hands-free plan, then run a memory effectiveness audit, and only enter R2 streaming after the R1-D gates are stable.

| 顺序 / Order | WP / Gate | 边界 / Boundary |
| --- | --- | --- |
| 1 | VERIFY-VOICE-R1-D-LONG-RESPONSE-PLAYBACK-POST-PUSH-27C8C4A | 中文：短 smoke；不编码；只确认 post-push 8894/browser/audio evidence。<br>English: Short smoke; no coding; only confirm post-push 8894/browser/audio evidence. |
| 2 | Formal 25-turn R1-D retest | 中文：完整 R1-D 验证；仍是 validation-only。<br>English: Full R1-D validation; still validation-only. |
| 3 | VOICE_HANDSFREE_NO_HEADSET_GATE plan | 中文：先出计划与验收矩阵，不实现 AEC/mixer/AudioWorklet。<br>English: Plan and validation matrix first; no AEC/mixer/AudioWorklet implementation. |
| 4 | Memory effectiveness audit | 中文：只评估记忆/上下文质量，不混入 voice transport 修复。<br>English: Evaluate memory/context quality only; do not mix with voice transport fixes. |
| 5 | R2 streaming | 中文：仅在 R1-D gates 稳定后进入。<br>English: Enter only after R1-D gates are stable. |

## 9. Redlines / 红线

本 freeze 不授权代码修改、runtime smoke、8894 重启、OPC / tunnel / provider service 重启、provider 替换、ASR/TTS/LLM/registry/WebSocket schema 变更、R1-C / Memory runtime / Unity / R2 / AudioWorklet 工作、Walla WEM 触碰、Google Drive mirror 直接编辑或 roadshow signal。

This freeze authorizes no code change, runtime smoke, 8894 restart, OPC / tunnel / provider service restart, provider replacement, ASR/TTS/LLM/registry/WebSocket schema change, R1-C / Memory runtime / Unity / R2 / AudioWorklet work, Walla WEM touch, Google Drive mirror direct edit, or roadshow signal.

## 10. Non-claims / 非声明

本文不声明 JOI realtime voice 已产品可用，不声明 no-headset 已通过，不声明 latency 已达标，不声明 memory 质量已接受，不声明 R2 streaming 可以启动。

This document does not claim JOI realtime voice is product-ready, does not claim no-headset is passed, does not claim latency meets target, does not claim memory quality is accepted, and does not claim R2 streaming may start.
