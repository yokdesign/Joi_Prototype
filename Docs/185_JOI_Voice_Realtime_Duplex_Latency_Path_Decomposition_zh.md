# Doc 185 — JOI 语音实时双工延迟路径分解

# Doc 185 — JOI Voice Realtime Duplex Latency Path Decomposition

> 文档类型：延迟路径分解记录（dev-only;`STAGE-VOICE-REALTIME-DUPLEX-LATENCY-PATH-DECOMPOSITION` 的 Sub-WP 4;docs-only;仅测量,不改运行时）。
> Document type: latency path decomposition record (dev-only; Sub-WP 4 of `STAGE-VOICE-REALTIME-DUPLEX-LATENCY-PATH-DECOMPOSITION`; docs-only; measurement only, no runtime change).

---

## 1. 标题 / Title

`WP-VOICE-REALTIME-DUPLEX-LATENCY-PATH-DECOMPOSITION-RECORD`（Sub-WP 4）。分解 `Owner 浏览器 → HIMO-KL-JOI → OPC ASR/TTS → HIMO-KL-JOI → Owner 浏览器` 全链路时延,定位主瓶颈,给出下一步工程决策。

`WP-VOICE-REALTIME-DUPLEX-LATENCY-PATH-DECOMPOSITION-RECORD` (Sub-WP 4). Decomposes the full `Owner browser → HIMO-KL-JOI → OPC ASR/TTS → HIMO-KL-JOI → Owner browser` latency path, locates the dominant bottleneck, and decides the next engineering move.

本 WP 仅测量延迟。
This WP measures latency only.

---

## 2. 状态 / Status

最终裁定 / Final verdict：**`MIXED_LATENCY_AND_BARGE_IN_FIX_NEXT`**

- TTS 合成占服务端「停止说话→可回放」时延约 69%(> 50% 阈值)→ 触发流式/分段 TTS 评估。
- 现场 barge-in 仍失败(Owner 现场,Doc 184)→ 需 barge-in 修复,与 TTS 评估并行或之前。
- TTS synthesis is ~69% of the server-side stop-speaking-to-playback latency (> 50% threshold) → triggers streaming/segmented TTS evaluation.
- Live barge-in still fails (Owner live, Doc 184) → a barge-in fix is needed, alongside or before the TTS evaluation.

---

## 3. 执行上下文 / Execution context

- 执行侧 / Execution side：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI。
- 仓库 / Repo：`/home/agent/Joi_Prototype`。
- 测量时间 / Measured：2026-06-09（UTC+8）。
- 测量脚本 / Probe script：`/tmp/joi_latency_probe.mjs`（dev-only,非 Git);原始结果 / raw result：`/tmp/joi_latency_probe_result.json`(未入库 / not committed)。
- 真实 provider / Real providers：SenseVoice ASR（`127.0.0.1:18900/recognize`,经 SSH 隧道→OPC)、CosyVoice3 TTS(`127.0.0.1:18899/synthesize`,隧道→OPC `8897`)、LLM OpenRouter(`openai/gpt-4o-mini`,与现场一致的运行时覆盖)。

---

## 4. 基线 / Baseline

- 阶段基线 / Stage baseline：`0bca136`。
- 子提交 / Sub-commits：`bbfe0d4`(Sub-WP 1 Doc 184)、`d4dc45a`(Sub-WP 2 dev-only 延迟埋点)、本记录(Sub-WP 4 Doc 185)。
- 现场热修(阶段前) / Live hotfixes (pre-stage)：`666b0e2`/`7fad8d1`/`f996912`/`0bca136`。
- 运行时(非代码) / Runtime (non-code)：`LLM_MODEL=openai/gpt-4o-mini`、`LLM_MAX_TOKENS=140`。

---

## 5. 范围 / Scope

- 仅测量与记录;不实现流式 TTS、不实现句级 TTS、不改 provider 接口、不改冻结运行时、不动 registry。
- Measurement + record only; implements no streaming TTS, no sentence-level TTS, no provider-interface change, no frozen-runtime change, no registry change.
- 浏览器↔HIMO 与「VAD 终止等待 / 音频下载 / 回放启动」属 Owner 侧链路,本无头远端无法真实测量,如实标注为未测/估计。
- Browser↔HIMO and "VAD finalization wait / audio download / playback start" are Owner-side; this headless remote cannot measure them for real and they are honestly marked as not-measured/estimated.

---

## 6. 网络拓扑 / Network topology

```
Owner 浏览器 (Win11)
  │  ① WS audio_chunk 上行 / HTTP 音频产物下行（Owner 本地 → HIMO 的 SSH 端口转发）
  ▼
HIMO-KL-JOI (本阶段执行侧 / dev server, 8893)
  │  ② SSH 隧道 18900→OPC ASR /recognize
  │  ② SSH 隧道 18899→OPC 8897 CosyVoice3 /synthesize
  │  ② HTTPS OpenRouter /chat/completions (LLM)
  ▼
OPC (4x4090) ASR / TTS  +  OpenRouter LLM
  │  ③ 结果回到 HIMO（ASR 文本 / LLM 文本 / TTS WAV 字节）
  ▼
HIMO-KL-JOI （落盘 WAV → 既有 /audio/tts-audio 产物路由）
  │  ④ Owner 浏览器探测/下载 WAV → 回放
  ▼
Owner 浏览器 回放 JOI 语音
```

`Owner browser → HIMO-KL-JOI → OPC ASR/TTS → HIMO-KL-JOI → Owner browser`

---

## 7. 测量方法 / Measurement method

- 隧道 / Tunnel：对 `127.0.0.1:18900`、`127.0.0.1:18899` 做 TCP connect 计时(localhost 转发,反映转发开销,非 OPC 端到端)。
- ASR：构造 1.5s 与 3.0s 的 24kHz 单声道 PCM16 正弦缓冲,base64 POST `/recognize`,计请求→响应 RTT(含隧道+OPC 推理),各 5/3 次。
- LLM：POST OpenRouter `/chat/completions`,`gpt-4o-mini`,max_tokens 140(现场)与 512(对比),短系统+用户提示,各 5/3 次。
- TTS：POST `/synthesize`(短/中/长三句),计请求→WAV 字节就绪,各 3 次;解析 WAV 采样率/时长。
- 端到端(服务端) / End-to-end (server-side)：ASR(1.5s)→LLM→TTS(回复) 串行,4 次,求和。
- 统计 / Stats：min/median/p95/max/mean。原始数组保留在 `/tmp` 结果文件。
- 局限 / Caveat：ASR 探针为单次完整缓冲,不含 Owner 现场的 VAD 终止等待(~silenceMsToEnd 550ms)与 deferred-final 轮询;端到端服务端总和不含浏览器↔HIMO 网络、音频下载与回放启动。

---

## 8. 浏览器 ↔ HIMO 结果 / Browser ↔ HIMO result

- 未在服务端测量(Owner 侧 SSH 端口转发链路)。
- Not measured server-side (this is the Owner-side SSH port-forward link).
- 该段含:WS `audio_chunk` 上行、`turn_finished` 下行、`/audio/tts-audio` WAV 下载(~40KB 短句 / ~320KB 长句)、回放启动。可由 Sub-WP 2 新增的「Export latency report」(`?realtimeLatencyV0=1`)在 Owner 浏览器实测 `audio_chunk_first_sent`→`playback_start`。
- This segment includes the WS uplink, the `turn_finished` downlink, the WAV download (~40KB short / ~320KB long), and playback start. It can be measured Owner-side via the Sub-WP 2 "Export latency report" (`?realtimeLatencyV0=1`).
- 估计 / Estimate：localhost 转发下,单条 WS/HTTP 往返主要取决于 Owner→HIMO 的网络 RTT;WAV 下载随产物大小线性增长。相对 TTS(数秒)通常为次要项,但需 Owner 侧实测确认。

---

## 9. HIMO ↔ OPC 结果 / HIMO ↔ OPC result

| 探针 / Probe | 中位 / median | p95 | 说明 / Note |
| --- | --- | --- | --- |
| ASR TCP connect | 2.2 ms | — | localhost 转发,可忽略 / negligible |
| TTS TCP connect | 0.45 ms | — | localhost 转发,可忽略 / negligible |

- 隧道建连开销可忽略;HIMO↔OPC 的真实成本已并入下文 ASR/TTS 请求 RTT,且以 OPC 推理为主。
- Tunnel connect overhead is negligible; the real HIMO↔OPC cost is folded into the ASR/TTS request RTTs below and is dominated by OPC inference.

---

## 10. ASR 时延 / ASR timing

| 音频时长 / Audio | 次数 / n | min | median | p95 | mean |
| --- | --- | --- | --- | --- | --- |
| 1.5 s | 5 | 316 | **320** | 658 | 394 |
| 3.0 s | 3 | 410 | **453** | 456 | 440 |

- 单位 ms。SenseVoice ASR 快,短句终止约 0.3–0.45s(不含 Owner 侧 VAD 终止等待)。
- In ms. SenseVoice ASR is fast: a short utterance finalizes in ~0.3–0.45s (excluding the Owner-side VAD finalization wait).

---

## 11. LLM 时延 / LLM timing

| 模型 / Model | max_tokens | 次数 / n | min | median | p95 | 回复字数 / reply |
| --- | --- | --- | --- | --- | --- | --- |
| `openai/gpt-4o-mini` | 140（现场） | 5 | 840 | **1017** | 1343 | ~15 |
| `openai/gpt-4o-mini` | 512（对比） | 3 | 873 | **896** | 979 | ~15 |

- 单位 ms。LLM ~1.0s;因模型本身回复短,140 与 512 的 cap 差异不显著(cap 主要兜底最坏情形)。
- In ms. LLM ~1.0s; since the model already replies briefly, the 140 vs 512 cap makes little difference (the cap mainly bounds the worst case).

---

## 12. TTS 时延 / TTS timing

| 句长 / Sample | 字符 / chars | 音频时长 / audio | 次数 / n | min | median | p95 |
| --- | --- | --- | --- | --- | --- | --- |
| 短 / short（你好。） | 3 | 840 ms | 3 | 1258 | **1778** | 2282 |
| 中 / medium | 12 | 5080 ms | 3 | 1813 | **2999** | 3308 |
| 长 / long | 25 | 6680 ms | 3 | 3391 | **3583** | 4499 |

- 单位 ms(请求→WAV 字节就绪)。CosyVoice3 为最重阶段,随输出文本/音频长度近似线性增长(~1.8s 短句 → ~3.6s 长句)。
- In ms (request → WAV bytes ready). CosyVoice3 is the heaviest stage and grows ~linearly with output text/audio length (~1.8s short → ~3.6s long).

---

## 13. 音频返回 / 浏览器回放时延 / Audio return / browser playback timing

- 服务端落盘 WAV 后,经既有 `/audio/tts-audio/{session}/{turn}.wav` 产物路由由浏览器 HEAD 探测+GET 下载;WAV 大小:短句 ~40KB、中句 ~244KB、长句 ~321KB。
- After the server writes the WAV, the browser HEAD-probes + GETs it via the existing `/audio/tts-audio/{session}/{turn}.wav` artifact route; WAV sizes: ~40KB short, ~244KB medium, ~321KB long.
- 下载+回放启动属 Owner 侧(见 §8),未在服务端测量;可由 `audio_download_start`→`audio_download_ready`→`playback_start` 三个埋点在 Owner 浏览器实测。
- Download + playback start are Owner-side (see §8), not measured server-side; measurable Owner-side via the `audio_download_start` → `audio_download_ready` → `playback_start` markers.

---

## 14. 端到端时延 / End-to-end timing

服务端串行总和(ASR 1.5s → LLM → TTS 回复),4 次 / server-side serial sum, 4 runs：

| 运行 / Run | ASR ms | LLM ms | TTS ms | 服务端总计 / server total ms |
| --- | --- | --- | --- | --- |
| 1 | 243 | 1005 | 3681 | 4929 |
| 2 | 361 | 980 | 3892 | 5233 |
| 3 | 365 | 962 | 3874 | 5201 |
| 4 | 368 | 830 | 2463 | 3661 |

- 中位服务端总计 / median server total ≈ **5065 ms**（范围 / range 3661–5233 ms,回复约 13 字、音频约 5s）。
- Owner 感知总时延 ≈ 服务端总计 + VAD 终止等待(~550ms) + 浏览器↔HIMO 网络 + 音频下载 + 回放启动,即明显高于 5s,与 Owner「延迟仍高」一致。
- Owner-perceived total ≈ server total + VAD finalization wait (~550ms) + browser↔HIMO + audio download + playback start, i.e. clearly > 5s, consistent with the Owner's "latency still high".

---

## 15. 瓶颈排名 / Bottleneck ranking

代表性轮次(回复 ~13 字 / ~5s 音频,服务端总计 ~5065ms)/ representative turn：

| 排名 / Rank | 阶段 / Stage | 时延 / Latency | 占比 / Share |
| --- | --- | --- | --- |
| 1 | TTS（CosyVoice3） | ~3500 ms | **~69%** |
| 2 | LLM（gpt-4o-mini） | ~950 ms | ~19% |
| 3 | ASR（SenseVoice） | ~350 ms | ~7% |
| 4 | 隧道建连 / tunnel connect | < 3 ms | ~0% |
| — | VAD 终止等待 / browser↔HIMO / 下载 / 回放 | Owner 侧未测 / Owner-side, not measured | 额外 / extra |

- TTS 单阶段即占服务端可回放前时延约 69%,超过 50% 阈值,是首要瓶颈。
- TTS alone is ~69% of the pre-playback server-side latency, over the 50% threshold; it is the primary bottleneck.

---

## 16. 现场 barge-in 影响 / Live barge-in impact

- Owner 现场(Doc 184):JOI 说话时 Owner 继续说话未被识别,现场 barge-in 未发生(半双工)。
- 即便 TTS 提速,长回复期间若不能现场打断,Owner 仍被迫等待整段播放结束,体验仍非真双工。
- Even if TTS is sped up, without live interruption during a long reply the Owner must wait for the whole playback; the experience is still not true duplex.
- 故 barge-in 修复与 TTS 评估互补:前者改善「可打断性」,后者改善「首音字节时间」。
- Hence the barge-in fix and the TTS evaluation are complementary: the former improves interruptibility, the latter improves time-to-first-audio.

---

## 17. 决策矩阵 / Decision matrix

| 条件 / Condition | 命中 / Hit | 推荐 / Recommendation |
| --- | --- | --- |
| TTS 合成 > 50% 时延 / TTS > 50% | 是 / yes (~69%) | `WP-VOICE-REALTIME-DUPLEX-LATENCY-STREAMING-TTS-EVALUATION-DEC` |
| 现场 barge-in 仍失败 / live barge-in failed | 是 / yes | `WP-VOICE-OWNER-CONTINUOUS-LIVE-BARGE-IN-FIX-IMPLEMENT`（并行/之前 / alongside or before） |
| HIMO↔OPC 高或不稳 / high or unstable | 否 / no（隧道建连 < 3ms,推理为主） | — |
| 浏览器↔HIMO 高或不稳 / high or unstable | 未测 / not measured | Owner 侧用 Export latency report 实测 / measure Owner-side |
| 数据不足 / insufficient | 否 / no | — |

---

## 18. 推荐下一步 WP / Recommended next WP

1. `WP-VOICE-OWNER-CONTINUOUS-LIVE-BARGE-IN-FIX-IMPLEMENT`：修复浏览器路径现场 barge-in(JOI 说话时 Owner 真实语音→`stop_playback`),先解决「可打断性」与半双工。
2. `WP-VOICE-REALTIME-DUPLEX-LATENCY-STREAMING-TTS-EVALUATION-DEC`:评估流式/分段 TTS 以降低首音字节时间(TTS 占 ~69%);本阶段不实现,仅评估授权。
3. 可选 / optional：Owner 侧用 `?realtimeLatencyV0=1` 的「Export latency report」补测浏览器↔HIMO 与下载/回放,确认次要项。

1. `WP-VOICE-OWNER-CONTINUOUS-LIVE-BARGE-IN-FIX-IMPLEMENT`: fix browser-path live barge-in first (interruptibility / half-duplex).
2. `WP-VOICE-REALTIME-DUPLEX-LATENCY-STREAMING-TTS-EVALUATION-DEC`: evaluate streaming/segmented TTS to cut time-to-first-audio (TTS is ~69%); evaluation only, not implemented in this stage.
3. Optional: Owner-side measure browser↔HIMO + download/playback via the "Export latency report".

---

## 19. 红线 / Redlines

本 WP 不实现流式 TTS。
This WP does not implement streaming TTS.

本 WP 不启用 production 播放。
This WP does not enable production playback.

本 WP 不声明产品就绪。
This WP does not claim product readiness.

本 WP 不变更 registry 元数据。
This WP does not mutate registry metadata.

本 WP 不提交音频/模型/二进制文件。
This WP does not commit audio/model/binary files.

- 另:不实现句级 TTS、不改 provider 接口、不改冻结运行时、未发 roadshow、未设 `runtime_ready`/`runtime_enabled`/`client_visible`、未触 Walla WEM、未编辑 Google Drive 镜像。
- Also: no sentence-level TTS, no provider-interface change, no frozen-runtime change, no roadshow signal, no `runtime_ready`/`runtime_enabled`/`client_visible`, Walla WEM untouched, Google Drive mirror not edited.

---

## 20. 参考 / References

- `Docs/184`（Owner 现场延迟与 barge-in 判定）、`Docs/183`/`182`/`180`/`178`/`179`（连续体验硬化 / v0 dev loop）。
- DEC-128(Owner 连续体验授权)、DEC-127(v0 授权)、DEC-121(ASR deferred-final)、DEC-119(音频走 HTTP)、DEC-115(VAD)、Doc 141(CosyVoice3 端口对账 8897)。
- 提交 / Commits：`bbfe0d4`(Doc 184)、`d4dc45a`(延迟埋点)、本记录(Doc 185)。
- 测量产物(未入库) / Probe artifacts (not committed)：`/tmp/joi_latency_probe.mjs`、`/tmp/joi_latency_probe_result.json`。
