# Doc 184 — JOI 语音 Owner 现场会话延迟与 Barge-in 判定记录

# Doc 184 — JOI Voice Owner Live Session Latency & Barge-in Verdict Record

> 文档类型：Owner 现场观察判定记录（dev-only；`STAGE-VOICE-REALTIME-DUPLEX-LATENCY-PATH-DECOMPOSITION` 的 Sub-WP 1；docs-only；不改运行时播放授权）。
> Document type: Owner live observation verdict record (dev-only; Sub-WP 1 of `STAGE-VOICE-REALTIME-DUPLEX-LATENCY-PATH-DECOMPOSITION`; docs-only; does not change runtime playback authorization).

---

## 1. 标题 / Title

`WP-VOICE-OWNER-LIVE-SESSION-LATENCY-AND-BARGE-IN-VERDICT-RECORD`（Sub-WP 1）。记录 Owner 在浏览器现场语音会话中的真实观察，作为延迟与 barge-in 工程化的依据。

`WP-VOICE-OWNER-LIVE-SESSION-LATENCY-AND-BARGE-IN-VERDICT-RECORD` (Sub-WP 1). Records the Owner's real observations from a live browser voice session as the basis for latency / barge-in engineering.

这是一条 Owner 现场观察记录。
This is an Owner live observation record.

---

## 2. 最终判定 / Final verdict

**`PARTIAL_ASR_PROMPT_FIXED_LIVE_BARGE_IN_FAILED_LATENCY_HIGH`**

- ASR 质量改善：**pass**。
- 「打字 / 手机卡 / 错别字」幻觉修复：**pass**。
- 延迟：**仍然偏高**。
- JOI 说话时 Owner 继续说话：**未被识别**。
- 现场 barge-in：**fail**（仍是半双工行为）。

**`PARTIAL_ASR_PROMPT_FIXED_LIVE_BARGE_IN_FAILED_LATENCY_HIGH`**

- ASR quality improved: **pass**.
- typing / phone-lag / typo hallucination fixed: **pass**.
- latency: **still high**.
- continued Owner speech while JOI speaks: **not recognized**.
- live barge-in: **fail** (half-duplex behavior remains).

本记录将延迟与现场 barge-in 标识为下一步的瓶颈。
This identifies latency and live barge-in as the next bottlenecks.

---

## 3. 执行上下文 / Execution context

- 执行侧 / Execution side：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI。
- 仓库 / Repo：`/home/agent/Joi_Prototype`。
- 现场栈 / Live stack（dev-only，端口 8893）：真实 SenseVoice ASR（`127.0.0.1:18900` 经 SSH 隧道→OPC）+ 真实 LLM（运行时 `LLM_MODEL=openai/gpt-4o-mini`）+ canonical CosyVoice3 TTS（`127.0.0.1:18899`→OPC `8897`）。
- 浏览器 / Browser：Owner Win11，经本地→HIMO 端口转发访问 `http://127.0.0.1:8893/?duplexDevLoopV0=1&ownerContinuousVoiceV0=1`，麦克风 RØDE NT-USB Mini，continuous 模式。

---

## 4. 基线 / Baseline

- 阶段基线 / Stage baseline：`0bca136`（= origin/main）。
- 已提交的现场热修 / Committed live hotfixes（均在本阶段开始前完成）：
  - `666b0e2` — 服务器静态路由：提供 dev-only Debug Console 客户端模块（修复 `/debug-console-*.js` 404，使现场控件能加载）。
  - `7fad8d1` — 接线延迟到 `window load`：修复 Start mic 控件不显示。
  - `f996912` — 按真实节奏持续发帧：修复轮次无法 finalize（帧驱动 VAD + 异步 deferred-final 需后续帧轮询）。
  - `0bca136` — 24kHz AudioContext（ASR 音质）+ 系统提示词告知输入来自实时语音（修复「打字」误判）。
- 运行时（非代码）调整 / Runtime (non-code) tuning：`LLM_MODEL=openai/gpt-4o-mini`、`LLM_MAX_TOKENS=140`（缩短回复以降低延迟），服务器已重启加载。

---

## 5. 范围 / Scope

- 仅记录 Owner 现场观察判定；不做测量分解（分解见 Sub-WP 3/4 与 Doc 185）。
- docs-only：不改 `src/**`/`tests/**`/`public/**`/registry/契约/冻结路径。
- 不实现流式 TTS、不修 barge-in（本 WP 只判定）。

Scope: records the Owner live verdict only; the measured decomposition is Sub-WP 3/4 / Doc 185. Docs-only; implements no streaming TTS and no barge-in fix in this WP.

---

## 6. Owner 现场观察 / Owner live observations

| # | 观察 / Observation | 判定 / Verdict |
| --- | --- | --- |
| 1 | ASR 现在更准确 / ASR now more accurate | pass |
| 2 | JOI 不再说 Owner 在打字 / 手机卡 / 错别字 / no longer says typing-phone-lag-typo | pass |
| 3 | 从停止说话到 JOI 回放仍需较长时间 / stop-speaking-to-playback latency still long | fail（待优化） |
| 4 | JOI 说话时 Owner 继续说话，未被识别 / Owner speech during JOI playback not recognized | fail |
| 5 | 现场 barge-in 未发生 / no live barge-in occurred | fail |

---

## 7. 解读 / Interpretation

- ASR 音质修复（24kHz AudioContext，避免朴素 2:1 抽取的混叠）与提示词来源修复（告知输入来自实时 ASR）均已生效，Owner 确认。
- ASR audio-quality + prompt-source fixes are confirmed by the Owner.
- 延迟仍高：v0 为整轮非流式链路（ASR final → 完整 LLM → 完整 TTS → 回放），各阶段串行、网络受限，需测量分解定位主瓶颈。
- Latency remains high because v0 is a full-turn, non-streaming, sequential path; a measured decomposition is required.
- 现场 barge-in 失败：JOI 说话时 Owner 语音未进入新轮次。可能原因（待 Sub-WP 3/4 验证）：
- Live barge-in failed (half-duplex); candidate causes (to be verified in Sub-WP 3/4):
  - 浏览器播放经扬声器被麦克风拾取，AEC/no-self-trigger 门控可能压制 Owner 真实语音。
  - Acoustic capture + AEC/no-self-trigger gating may suppress the Owner's live voice.
  - 播放态（`playbackActive`）下连续模式仅发送高于能量阈值的帧，Owner 声音若被 AEC 衰减则不过门。
  - Continuous mode only forwards above-threshold frames during playback; an AEC-attenuated voice may not pass the gate.
  - 服务端在 `speaking` 态的 barge-in 检测是否经浏览器路径触发 `stop_playback` 尚未现场验证（v0 冒烟为进程内注入，未走浏览器）。
  - The browser-path barge-in → `stop_playback` was never live-verified (the v0 smoke injected barge-in in-process, not through the browser).

---

## 8. 治理与红线 / Governance & redlines

本记录不改变运行时播放授权。
This does not change runtime playback authorization.

本记录不声明产品就绪。
This does not claim product readiness.

- 运行时播放仍严格 dev-only / 默认阻塞；未设 `runtime_ready`/`runtime_enabled`/`client_visible`。
- Runtime playback stays strictly dev-only / default-blocked; no production runtime flags set.
- 未变更 registry；40 个 micro-response `audition_pass` 仍 not_authorized/no/false/false。
- No registry change; the 40 micro-response `audition_pass` remain not_authorized/no/false/false.
- 未发 roadshow 信号；未提交音频/模型/二进制；Walla WEM 未触碰；Google Drive 镜像未编辑；未建新 DEC。
- No roadshow signal; no audio/model/binary committed; Walla WEM untouched; Google Drive mirror not edited; created no new DEC.

---

## 9. 下一步 / Next recommended WP

- `WP-VOICE-REALTIME-DUPLEX-LATENCY-INSTRUMENTATION-IMPLEMENT`（Sub-WP 2，dev-only 延迟埋点）。
- `WP-VOICE-REALTIME-DUPLEX-LATENCY-PATH-PROBES`（Sub-WP 3，测量探针）。
- `WP-VOICE-REALTIME-DUPLEX-LATENCY-PATH-DECOMPOSITION-RECORD`（Sub-WP 4，Doc 185 分解记录与瓶颈裁定）。
- barge-in 修复（`WP-VOICE-OWNER-CONTINUOUS-LIVE-BARGE-IN-FIX-IMPLEMENT`）依据 Doc 185 决策矩阵排定。

---

## 10. 参考 / References

- `Docs/183`（Owner 连续体验硬化完结评审）、`Docs/182`（冒烟记录）、`Docs/180`（DEC-128 授权）、`Docs/178`/`179`（v0 冒烟/评审）。
- DEC-128（Owner 连续体验硬化授权）、DEC-127（v0 授权）、DEC-121（ASR deferred-final）、DEC-119（音频走 HTTP）、DEC-115（VAD）。
- 提交 / Commits：`666b0e2`、`7fad8d1`、`f996912`、`0bca136`。
