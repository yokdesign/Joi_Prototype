# Doc 197 — JOI 语音 OSS VAD 与客户端 Spike 计划

# Doc 197 — JOI Voice OSS VAD & Client Spike Plan

> 文档类型：spike 计划（docs-only;`WP-VOICE-OSS-VAD-VOICE-CLIENT-REFERENCE-REGISTER-AND-SPIKE-PLAN`;dev-only;不实现代码、不安装依赖）。
> Document type: spike plan (docs-only; `WP-VOICE-OSS-VAD-VOICE-CLIENT-REFERENCE-REGISTER-AND-SPIKE-PLAN`; dev-only; implements no code, installs no deps).

---

## 1. 标题与状态 / Title & status

把 Doc 196 登记的 OSS 参考接入下一阶段调试：作为 PTT 基线的**对照目标**与**未来受控 spike 候选**。状态：**ACTIVE · 仅计划,未授权任何 spike 实现**。

Integrates the Doc 196 OSS references into the next debugging stage as **comparison targets** + **future controlled-spike candidates** for the PTT baseline. Status: **ACTIVE · plan only, no spike implementation authorized**.

---

## 2. 执行上下文 / Execution context

- 执行端 / side：Win11 Cursor · Opus 4.8 · Remote SSH → HIMO-KL-JOI。
- 起始 HEAD / baseline：`8d882b8`（Doc 195 之后）。
- 依赖登记册 / depends on：`Docs/196_JOI_Voice_OSS_VAD_And_Voice_Client_Reference_Register_zh.md`。
- 类型 / type：docs-only。本计划不实现任何 spike,不安装 `@ricky0123/vad-web`,不引模型/二进制。

---

## 3. 下一阶段集成计划 / Next-stage integration plan

当前阶段仍为 `STAGE-VOICE-OWNER-LIVE-MIC-CAPTURE-INTEGRITY-PTT-BASELINE`。OSS 参考以**只读对照**方式接入,顺序：

The current stage remains the PTT baseline. OSS references attach as **read-only comparison**, in order:

1. 先完成 Doc 194/195 PTT 基线的 **Owner 现场手测**,拿到真实 `capture report`（采样率/重复帧/chunk 速率/退化标志）。Finish the Owner live PTT run first; collect the real capture report.
2. 据 Doc 194 §12 决策树定位问题层（捕获 / VAD endpointing / 回声 barge-in / 服务端 turn-lifecycle）。Localize the problem layer via the Doc 194 §12 decision tree.
3. **仅当**问题定位在「VAD / 段检测质量」时,才提议一个**受控 dev-only VAD 对照 spike**（见 §5）。Only if the problem is "VAD / segmentation quality" do we propose a controlled dev-only VAD comparison spike (§5).
4. spike 仍需单独 WP + 明确授权 + license 复核 + 不触冻结面;若需引依赖/模型 → 先 HARD STOP 起 DEC。Any spike needs its own WP + authorization + license re-check + no frozen-path touch; deps/models → HARD STOP + DEC.

---

## 4. 对 PTT 基线的影响 / How this affects the PTT baseline

- PTT 基线本身**不变**：仍是隔离捕获诊断（无 continuous/播放/barge-in），先回答「捕获是否干净」。The PTT baseline is unchanged: isolated capture diagnosis first.
- 新增**对照锚点**：把 PTT 报告里的 `chunksPerSec`/`duplicateFrameSuspect`/`seqMonotonic`/采样率/退化标志,作为后续与 `vad-web` 对照时的 JOI 基准数据。The PTT report fields become the JOI baseline numbers for a later `vad-web` comparison.
- Doc 194 已新增「OSS Reference / Comparison Hooks」小节指向 Doc 196/197（不改任何运行逻辑）。Doc 194 now carries an "OSS Reference / Comparison Hooks" section (no logic change).

---

## 5. 如何对照「JOI 能量阈值逻辑」与 `vad-web` / Comparing JOI energy-threshold logic with `vad-web`

**仅为未来 spike 的设计,不在本 WP 实现。** Design for a future spike only; not implemented here.

- **JOI 现状 / current**：`frameEnergy`（均值绝对幅度 0..32768）≥ `DEFAULT_ENERGY_THRESHOLD(600)`,帧驱动 `silenceMsToEnd`,无概率模型、无滞回 redemption。
- **vad-web 对照 / comparison**：Silero VAD 输出每帧语音概率 + start/end 概率阈值 + redemption frames（滞回）→ 段级 `onSpeechStart`/`onSpeechEnd`。
- **对照方法（dev-only,未来）/ method**：同一段 PCM 同时跑 JOI 能量门 与 vad-web,比较段边界、误触发率、对回声/AGC 噪声的鲁棒性;**只比对、不替换运行逻辑**。Run both over the same PCM, compare segment boundaries / false-trigger rate / robustness; compare only, never swap runtime logic.
- **前置 / prerequisites**：24kHz→16k/8k 重采样方案;ONNX runtime web 仅在受控 dev 页加载（不进 Debug Console 默认面）;独立 dev gate;license 复核。Resampling plan; ONNX runtime loaded only on a controlled dev page; separate gate; license re-check.

---

## 6. 如何评估 Open-LLM-VTuber 的 no-self-trigger 策略 / Evaluating Open-LLM-VTuber no-self-trigger

**只读其工程策略,不取其前端代码/Live2D 资产（license 有商用限制 + 资产独立 license）。** Read strategy only; do not take frontend code / Live2D assets.

- 关注点 / focus：无耳机条件下如何避免播放被自身麦克风重新拾取（声学回授）→ 与 JOI 现有「playback-state 抑制 + echo-aware barge-in（Doc 193）」对照。How it avoids self-pickup without headphones, vs JOI's playback-state suppression + echo-aware barge-in.
- 评估方式 / method：对照其打断时序、VAD 门、是否依赖服务端/客户端 AEC、是否用半双工，写一份「策略差异 + 可借鉴点」对照（docs-only）。Compare interruption timing / VAD gate / AEC location / half-duplex; produce a strategy-diff doc.
- 不做 / not doing：不引入其代码,不改 JOI barge-in 运行逻辑。No code import, no runtime change.

---

## 7. Pipecat / LiveKit 为延迟架构参考 / Deferred architecture references

- `Pipecat`（BSD-2-Clause）、`LiveKit Agents`（Apache-2.0）作为 **pipeline / 打断 / transport** 的架构阅读对照,帮助评估 JOI Runtime 未来是否需要更清晰的「转录→推理→合成→播放」流水线与可取消（cancellation）模型。Architecture reading for pipeline/interruption/transport; not adopted.
- **明确不做 / explicitly not**：不迁移、不实现 WebRTC、不把 JOI Runtime 替换为这些框架;JOI 冻结契约（WS schema/provider 接口/orchestrator）保持不变。No migration, no WebRTC, no runtime replacement; JOI frozen contracts unchanged.

---

## 8. Unity Thin Voice Client 含义 / Unity Thin Voice Client implications

- `LiveKit Unity SDK`（Apache-2.0;Developer Preview）作为**未来** Unity 瘦语音客户端的音频/WebRTC 调研参考,**非当前生产基座**。Future reference for a Unity thin voice client; not a production base now.
- 任何 Unity 工作都属于独立的、后续的、需 DEC 的方向（与当前 PTT 基线无关）。Any Unity work is a separate, later, DEC-gated direction.

---

## 9. 暂不实现清单 / Do-not-implement-yet list

- ❌ 安装 `@ricky0123/vad-web` 或任何 npm 依赖。
- ❌ 加 `.onnx`/`.wasm`/模型/CDN/二进制。
- ❌ 在 Debug Console 接入 vad-web 或改其行为。
- ❌ 改 JOI 能量阈值/endpointing/barge-in 运行逻辑。
- ❌ 实现 WebRTC / Unity。
- ❌ 迁移 Pipecat / LiveKit。
- ❌ 使用 Open-LLM-VTuber 前端代码或 Live2D 模型。
- ❌ 触碰任何冻结面。

---

## 10. 下一步推荐 WP / Next recommended WP

继续既定阶段：**`STAGE-VOICE-OWNER-LIVE-MIC-CAPTURE-INTEGRITY-PTT-BASELINE`**（Owner 现场手测 → 拿真实 capture report → 决策树定位）。仅当定位到 VAD/段检测质量问题、且 Owner 明确授权后,才另起受控 dev-only VAD 对照 spike WP（届时含 license 复核 + 重采样方案 + 独立 dev gate,不触冻结面）。

Continue the existing stage. Only after the Owner live PTT run localizes a VAD/segmentation-quality problem AND grants explicit authorization should a separate controlled dev-only VAD comparison spike WP be raised (with license re-check + resampling plan + a separate dev gate, no frozen-path touch).

---

## 11. Redlines / 红线

docs-only;仅计划,未授权任何 spike;不安装依赖、不引包、不改 runtime/客户端/Debug Console;不加 ONNX/模型/二进制/CDN;不实现 WebRTC/Unity;不迁移 Pipecat/LiveKit;不用 Open-LLM-VTuber 前端/Live2D;不改 `src/**`/`tests/**`/`public/**`/`Docs/Voice_Assets/**`/冻结面;不触 Walla WEM / Google Drive mirror;未新建 DEC。

docs-only; plan only, no spike authorized; installs no deps, imports no packages, changes no runtime/client/Debug-Console; adds no ONNX/model/binary/CDN; implements no WebRTC/Unity; migrates to no Pipecat/LiveKit; uses no Open-LLM-VTuber frontend/Live2D; changes no `src/**`/`tests/**`/`public/**`/`Docs/Voice_Assets/**`/frozen surface; Walla WEM / Google Drive mirror untouched; created no new DEC.
