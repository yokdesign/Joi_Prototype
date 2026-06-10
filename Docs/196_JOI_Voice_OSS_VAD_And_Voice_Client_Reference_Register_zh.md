# Doc 196 — JOI 语音 OSS VAD 与语音客户端参考登记册

# Doc 196 — JOI Voice OSS VAD & Voice-Client Reference Register

> 文档类型：参考登记册（docs-only;`WP-VOICE-OSS-VAD-VOICE-CLIENT-REFERENCE-REGISTER-AND-SPIKE-PLAN`;dev-only;不安装依赖、不引包、不改 runtime/客户端）。
> Document type: reference register (docs-only; `WP-VOICE-OSS-VAD-VOICE-CLIENT-REFERENCE-REGISTER-AND-SPIKE-PLAN`; dev-only; installs no deps, imports no packages, changes no runtime/client).

---

## 1. 标题与状态 / Title & status

登记可能帮助解决 JOI 现网实时语音问题的开源参考,并为后续调试计划提供「对照目标 / 未来 spike 候选」。状态：**ACTIVE · 仅登记,未授权任何集成**。

Registers the OSS references that may help solve JOI's current realtime voice issues, providing "comparison targets / future spike candidates" for the next debugging plan. Status: **ACTIVE · register only, no integration authorized**.

---

## 2. 执行上下文 / Execution context

- 执行端 / side：Win11 Cursor · Opus 4.8 · Remote SSH → HIMO-KL-JOI · repo `/home/agent/Joi_Prototype`。
- 起始 HEAD / baseline：`8d882b8`（= `origin/main`;Doc 195 PTT baseline smoke 之后）。
- 类型 / type：docs-only。不安装 `@ricky0123/vad-web`;不加 ONNX/模型/二进制;不加 CDN 脚本;不动 Debug Console 行为;不实现 WebRTC/Unity;不迁移 Pipecat/LiveKit。

---

## 3. 为什么需要这个登记册 / Why this register exists

JOI 当前自研「能量阈值 VAD + 帧驱动 endpointing + 回声感知 barge-in」在 Owner 现场仍出现：现场麦克风捕获不稳、ASR 质量差（重复字 `我我我我…`/`在在在在…`）、continuous endpointing 卡死、回声触发假 barge-in、回复延迟。需要把成熟 OSS 作为**对照基准**,在 dev-only 面对比，再决定是否做受控 spike,避免闭门造车。

JOI's in-house "energy-threshold VAD + frame-driven endpointing + echo-aware barge-in" still shows, in Owner live tests: unstable mic capture, poor ASR (repeated chars), stuck continuous endpointing, echo-triggered false barge-in, delayed replies. Mature OSS should serve as a **comparison baseline** (dev-only) before deciding on any controlled spike, to avoid reinventing in isolation.

---

## 4. JOI 当前问题摘要 / Current JOI problem summary

- **捕获 / capture**：浏览器现场麦克风是否送出干净、有界、单实例、采样率正确的音频（Doc 194/195 PTT 基线正在隔离诊断）。Is the browser live mic sending clean/bounded/single-instance/correctly-sampled audio (Doc 194/195 PTT baseline isolates this)?
- **VAD / endpointing**：自研能量阈值 + 服务端帧驱动 `silenceMsToEnd`,在 continuous 模式 + AGC 放大的环境噪声下不能可靠收尾（Doc 191 §16 服务端 VAD endpointing stall）。In-house energy threshold + server frame-driven endpoint stalls under continuous + AGC-amplified ambient noise.
- **barge-in**：AEC 残余回声越过低门槛触发自打断（Doc 193 已加 grace/echo-aware 门槛/cooldown,待现场复测）。Residual AEC echo crosses a low bar → self-interrupt (Doc 193 added grace / echo-aware threshold / cooldown; live re-verify pending).
- **延迟 / latency**：TTS 为主瓶颈（Doc 185 ~69%）;latency marker 已按 cycle 复位（Doc 193）。TTS dominates latency; markers now reset per cycle.

---

## 5. OSS 参考表 / OSS reference table

| # | 项目 / Project | 类型 / Type | 与 JOI 的对照点 / Comparison hook | 优先级 / Priority |
| --- | --- | --- | --- | --- |
| 1 | `ricky0123/vad`（`@ricky0123/vad-web`） | 浏览器端 VAD（Silero VAD + ONNX Runtime Web）/ browser VAD | 对照当前自研能量阈值 VAD 的语音段检测质量 / compare speech-segment detection vs the energy-threshold logic | **P0** |
| 2 | `snakers4/silero-vad` | VAD 模型参考（ONNX-capable）/ VAD model | 模型层参考;主 8k/16k,JOI 24kHz 需重采样方案 / model ref; 8k/16k, JOI 24kHz needs a resampling plan | **P0/P1** |
| 3 | `Open-LLM-VTuber` | 免手操语音交互 / AI 伴侣架构参考 / hands-free voice + companion | 语音打断、无耳机 no-self-trigger 策略、Live2D 架构参考 / interruption, headphone-free no-self-trigger, Live2D arch | **P1** |
| 4 | `Pipecat`（`pipecat-ai/pipecat`） | 实时语音/多模态 agent pipeline（Python）/ realtime pipeline | pipeline / 打断 / transport 架构对照,非 JOI Runtime 直接替代 / pipeline·interruption·transport comparison, not a runtime replacement | **P2** |
| 5 | `LiveKit Agents`（`livekit/agents`） | 实时语音 AI agents 框架 / realtime agents | WebRTC / transport / 未来架构参考,非即时迁移 / WebRTC·transport·future arch, not an immediate migration | **P2** |
| 6 | `LiveKit Unity SDK` | 未来 Unity Thin Voice Client 参考 / Unity client | Developer Preview;后续 Unity 音频/WebRTC 调研,非当前生产基座 / Dev Preview; later Unity audio/WebRTC, not a production base | **P3** |

---

## 6. License 摘要 / License summary

> 以下为登记时核对的结论;**任何复用前必须再次核对仓库当下 LICENSE**（本 WP 不复用任何代码/模型）。
> Verified at register time; **re-verify the repo's current LICENSE before ANY reuse** (this WP reuses no code/model).

| 项目 / Project | License | 备注 / Notes |
| --- | --- | --- |
| `@ricky0123/vad-web` | **ISC**（代码）+ **MIT**（捆绑的 `silero_vad.onnx`,Silero Team）/ ISC code + MIT model | npm 标 ISC;仓库整体显示 NOASSERTION 因捆绑 MIT 模型。npm shows ISC; repo shows NOASSERTION due to the bundled MIT model. |
| `snakers4/silero-vad` | **MIT** | 模型权重 MIT。Model weights MIT. |
| `Open-LLM-VTuber`（backend） | **MIT**（v1.2.0;预计 v1.3/1.4 起改 modified Apache-2.0）/ MIT, may move to modified Apache-2.0 | 后端 MIT。Backend MIT. |
| `Open-LLM-VTuber-Web`（frontend） | **`Open-LLM-VTuber License 1.0`**（Apache-2.0 + 附加商用条件）/ Apache-2.0 + commercial conditions | 前端非纯 MIT,有商用限制;**Live2D 模型各自独立 license**。Frontend not pure MIT; Live2D models separately licensed. |
| `pipecat-ai/pipecat` | **BSD 2-Clause "Simplified"** | 宽松。Permissive. |
| `livekit/agents` | **Apache-2.0** | 宽松。Permissive. |
| `LiveKit Unity SDK` | **Apache-2.0**（待复用前核对;Developer Preview）/ verify before reuse | Dev Preview。 |

---

## 7. 可以复用什么 / What can be reused

仅在**未来获授权的 dev-only spike** 中,且复用前完成 license 核对：

Only in a **future authorized dev-only spike**, and only after a license check:

- **算法/思路层 / algorithmic ideas**：vad-web 的「Silero VAD 段检测 + 滞回阈值（start/end 概率 + redemption frames）」可作为自研能量阈值的对照思路。The Silero-based segmentation + hysteresis (start/end probability + redemption frames) as a comparison concept.
- **重采样方案 / resampling**：silero-vad 8k/16k → JOI 24kHz 的重采样设计（纯思路,不引模型）。Resampling design for the 24kHz path (concept only).
- **no-self-trigger 策略 / strategy**：Open-LLM-VTuber「无耳机也能打断、不自触发」的工程做法作为对照（仅读其策略,不取其前端代码/Live2D 资产）。Open-LLM-VTuber's headphone-free interruption + no-self-trigger approach as a reference (strategy only).
- **架构对照 / architecture**：Pipecat / LiveKit 的 pipeline·打断·transport 设计作为 JOI Runtime 的对照阅读。Pipecat / LiveKit pipeline·interruption·transport designs as comparative reading.

---

## 8. 不可复用什么 / What must NOT be reused

- ❌ 现在安装 `@ricky0123/vad-web` 或任何 npm 依赖。Installing the package or any dep now.
- ❌ 加入 `.onnx`/`.wasm`/模型权重/CDN 脚本/任何二进制。Adding ONNX/wasm/model weights/CDN scripts/binaries.
- ❌ `Open-LLM-VTuber-Web` 前端代码（非纯 MIT,有商用限制）与其 **Live2D 示例模型**（各自独立 license,需单独审查）。The frontend code (commercial conditions) and its Live2D sample models (separately licensed).
- ❌ 迁移到 Pipecat / LiveKit,或实现 WebRTC / Unity。Migrating to Pipecat/LiveKit, or implementing WebRTC/Unity.
- ❌ 触碰 frozen path（`turnController`/`DuplexOrchestrator`/WS schema/provider 接口/registry）。Touching frozen paths.

---

## 9. 风险记录 / Risk notes

- **采样率不匹配 / sample-rate mismatch**：Silero 主 8k/16k,JOI 链路 24kHz,任何 spike 必须先有重采样方案,否则会引入与当前一样的混叠/质量问题。Silero is 8k/16k; the 24kHz path needs resampling first.
- **模型体积/加载 / model size**：vad-web 解包 ~4.2MB,含 ONNX + wasm runtime,会改变客户端加载面（本 WP 一律不引入）。vad-web is ~4.2MB with ONNX+wasm; not introduced here.
- **license 漂移 / license drift**：Open-LLM-VTuber 正从 MIT 向 modified Apache-2.0/自有 license 迁移,登记结论可能过期 → 复用前必须重核。Open-LLM-VTuber's license is shifting; re-verify before reuse.
- **Live2D 资产 / Live2D assets**：示例模型有独立 license,不可随项目一并使用。Sample Live2D models are separately licensed.
- **架构耦合 / coupling**：Pipecat/LiveKit 是完整框架,直接迁移会与 JOI 冻结契约冲突,只作对照,不作替代。They are full frameworks; comparison only, not replacement.

---

## 10. 优先级排序 / Priority ranking

1. **P0** — `ricky0123/vad`（vad-web）：与 PTT 基线最相关,dev-only VAD 对照首选。Most relevant to the PTT baseline; first dev-only VAD comparison.
2. **P0/P1** — `snakers4/silero-vad`：模型层 + 24kHz 重采样方案前置。Model layer + 24kHz resampling prerequisite.
3. **P1** — `Open-LLM-VTuber`：no-self-trigger / 无耳机打断策略对照。No-self-trigger / headphone-free interruption strategy.
4. **P2** — `Pipecat`、`LiveKit Agents`：pipeline/transport 架构对照（延迟参考）。Pipeline/transport architecture (deferred).
5. **P3** — `LiveKit Unity SDK`：未来 Unity Thin Voice Client 调研。Future Unity client investigation.

---

## 11. 参考链接 / References

- `ricky0123/vad`：https://github.com/ricky0123/vad （`@ricky0123/vad-web` on npm）
- `snakers4/silero-vad`：https://github.com/snakers4/silero-vad
- `Open-LLM-VTuber`：https://github.com/Open-LLM-VTuber/Open-LLM-VTuber
- `pipecat-ai/pipecat`：https://github.com/pipecat-ai/pipecat
- `livekit/agents`：https://github.com/livekit/agents
- `LiveKit Unity SDK`：https://github.com/livekit/client-sdk-unity

---

## 12. 配套文档 / Companion docs

- `Docs/197_JOI_Voice_OSS_VAD_And_Client_Spike_Plan_zh.md`：把本登记册接入下一阶段调试计划（spike 计划）。Integrates this register into the next debugging stage (spike plan).
- `Docs/194_JOI_Voice_Owner_Live_Mic_Capture_Integrity_PTT_Baseline_Plan_zh.md`：PTT 基线计划（已新增「OSS Reference / Comparison Hooks」小节指向本登记册）。The PTT baseline plan (now carries an "OSS Reference / Comparison Hooks" section pointing here).

---

## 13. Redlines / 红线

docs-only;仅登记,未授权集成;不安装依赖、不引包、不改 runtime/客户端/Debug Console 行为;不加 ONNX/模型/二进制/CDN;不实现 WebRTC/Unity;不迁移 Pipecat/LiveKit;不改 `src/**`/`tests/**`/`public/**`/`Docs/Voice_Assets/**`/`turnController`/`DuplexOrchestrator`/WS schema/provider 接口/registry;不触 Walla WEM / Google Drive mirror;未新建 DEC。

docs-only; register only, no integration authorized; installs no deps, imports no packages, changes no runtime/client/Debug-Console behavior; adds no ONNX/model/binary/CDN; implements no WebRTC/Unity; migrates to no Pipecat/LiveKit; changes no `src/**`/`tests/**`/`public/**`/`Docs/Voice_Assets/**`/`turnController`/`DuplexOrchestrator`/WS-schema/provider-interface/registry; Walla WEM / Google Drive mirror untouched; created no new DEC.
