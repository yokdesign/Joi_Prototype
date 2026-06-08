# Doc 183 — JOI 语音 Owner 连续体验硬化完结评审

# Doc 183 — JOI Voice Owner Continuous Experience Hardening Completion Review

> 文档类型：阶段完结评审（dev-only;`STAGE-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-V0` 的 Sub-WP 5;最终判定与移交)。
> Document type: stage completion review (dev-only; Sub-WP 5 of `STAGE-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-V0`; final verdict and handoff).

---

## 1. 标题 / Title

`WP-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-COMPLETION-REVIEW`（Sub-WP 5）。复盘 `STAGE-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-V0` 全部五个 sub-WP,给出最终判定。

`WP-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-COMPLETION-REVIEW` (Sub-WP 5). Reviews all five sub-WPs of `STAGE-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-V0` and gives the final verdict.

---

## 2. 最终判定 / Final verdict

**`PARTIAL_BROWSER_MIC_READY_BARGE_IN_LIMITED`**

浏览器现场麦克风路径已实现并经自动结构冒烟 + 单测证明;AEC 约束已请求并记录;barge-in 与 no-self-trigger 在结构层成立;短连续会话在结构层无失控。唯一缺口:真实浏览器现场麦克风端到端会话(真实权限授予 + 真实声学 AEC + 真实现场 barge-in)需 Owner 在浏览器手动执行——本无头远程环境无法授予真实麦克风权限。完成该 Owner 手动会话后,可升级为 `OWNER_CONTINUOUS_EXPERIENCE_V0_READY_DEV_ONLY`。

**`PARTIAL_BROWSER_MIC_READY_BARGE_IN_LIMITED`**

The browser live-microphone path is implemented and proven by an automated structural smoke + unit tests; AEC constraints are requested and logged; barge-in and no-self-trigger hold at the structural layer; the short continuous session shows no runaway at the structural layer. The single gap: a real-browser live-mic end-to-end session (real permission grant + real acoustic AEC + real live barge-in) must be run by the Owner in a browser — this headless remote environment cannot grant a real mic permission. After that Owner-manual session, it can be upgraded to `OWNER_CONTINUOUS_EXPERIENCE_V0_READY_DEV_ONLY`.

---

## 3. 基线范围 / Baseline range

- 初始 / initial:`5430fd6`(v0 sprint 完结评审后 / after the v0 sprint review)。
- 最终 / final:`9a421f7`(Sub-WP 4 后 / after Sub-WP 4)+ 本评审提交 / + this review commit。
- 提交序列 / commit sequence:
  - `955d0ff` Sub-WP 1 DEC-128 / Doc 180（授权 / authorization）
  - `93eefa0` Sub-WP 2 Doc 181（计划 / plan）
  - `0298b51` Sub-WP 3（核心实现 / core implement）
  - `9a421f7` Sub-WP 4 Doc 182（冒烟记录 / smoke record）
  - 本评审 / this review Doc 183

---

## 4. sub-WP 完成情况 / Sub-WP completion

| Sub-WP | 名称 / Name | 状态 / Status | 产物 / Artifact |
| --- | --- | --- | --- |
| 1 | Authorization DEC | COMPLETED | DEC-128 / `Docs/180` |
| 2 | Implementation Plan | COMPLETED | `Docs/181` |
| 3 | Core Implement | COMPLETED | `public/debug-console-owner-continuous-voice.js`、`src/voice/ownerContinuousVoiceFrameHelper.ts`、`public/debug.html`、2 测试 |
| 4 | Smoke Record | COMPLETED（PARTIAL verdict）| `Docs/182` + `/tmp` harness 24/24 |
| 5 | Completion Review | COMPLETED | 本文档 / this doc `Docs/183` |

---

## 5. 哪些可用 / What works

- **dev 门控**:现场麦克风 UI 默认隐藏,仅 `?ownerContinuousVoiceV0=1|true` / `window.JOI_OWNER_CONTINUOUS_EXPERIENCE_V0 === "true"` 时可见;播放沿用 v0 `?duplexDevLoopV0=1`。production/默认保持 BLOCKED。
- **现场麦克风采集**:`getUserMedia` + AudioContext,仅 Owner 点击后启动;降采样到 24000Hz 单声道、20ms/480 帧,经既有 `audio_chunk` 上行(无 WS schema 改动)。
- **AEC 约束**:echoCancellation/noiseSuppression/autoGainControl=true、channelCount=1,`track.getSettings()` 回读显示。
- **采集模式**:push-to-talk(默认安全)与门控连续(能量阈值防失控)。
- **全回合播放**:复用 v0 `#turnAudio` + autoplay(经 Owner Start 手势 arm),音频走 HTTP `/audio/tts-audio`。
- **barge-in**:复用服务端 `stop_playback` + v0 客户端暂停/复位;模块额外记录。
- **no-self-trigger**:播放中抑制本地输入(除非持续现场语音),绝不把播放回灌麦克风/`audio_chunk`;结构冒烟抑制有界(5 回合 100 静音帧抑制、~50 语音帧发出)。
- **可观测**:mic_start/stop、发送/抑制计数、barge-in、self-trigger 抑制日志 + Export log JSON。
- **测试**:26 聚焦单测 + 24/24 Node 结构冒烟 + `after:verify` 全绿(2461 单测)。

- **Dev gate**: the live-mic UI is hidden by default, visible only with `?ownerContinuousVoiceV0=1|true` / `window.JOI_OWNER_CONTINUOUS_EXPERIENCE_V0 === "true"`; playback reuses the v0 `?duplexDevLoopV0=1`. Production/default stays BLOCKED.
- **Live-mic capture**: `getUserMedia` + AudioContext, started only after an Owner click; downsampled to 24000 Hz mono, 20ms/480-sample frames, uplinked via the existing `audio_chunk` (no WS schema change).
- **AEC constraints**: echoCancellation/noiseSuppression/autoGainControl=true, channelCount=1, with `track.getSettings()` read-back shown.
- **Capture modes**: push-to-talk (default safe) and gated continuous (energy threshold to prevent runaway).
- **Full-turn playback**: reuses the v0 `#turnAudio` + autoplay (armed by the Owner Start gesture), audio over HTTP `/audio/tts-audio`.
- **Barge-in**: reuses the server's `stop_playback` + the v0 client pause/reset; the module additionally logs.
- **No-self-trigger**: suppresses local input during playback (unless sustained live speech), never feeds playback back into the mic/`audio_chunk`; the structural smoke shows bounded suppression (5 turns, 100 silence frames suppressed, ~50 speech frames sent).
- **Observability**: mic_start/stop, send/suppress counts, barge-in, self-trigger suppression logs + Export log JSON.
- **Tests**: 26 focused unit tests + 24/24 Node structural smoke + `after:verify` green (2461 unit tests).

---

## 6. 仍 BLOCKED / 待办 / Still blocked / pending

- **真实浏览器现场会话**:真实麦克风权限授予 + 真实声学 AEC + 真实现场 barge-in 的端到端验证,需 Owner 手动跑(Doc 182 §6 流程)。
- **真实声学 no-self-trigger**:浏览器 AEC 尽力非产品级;强外放回授仍可能自触发(建议耳机);产品级 AEC / 麦克风声学抑制接线留待未来 frozen-exception DEC(DEC-117 包络)。
- **自适应 VAD**:连续模式能量阈值为固定默认,非自适应;调参/能量校准留待硬化。
- **micro-response 播放**:仍 deferred/off。
- **production 运行时播放**:仍 dev-only、默认阻塞;未提升任何 production runtime 标志。
- **Unity 桥接 / 产品就绪**:不在本阶段。

- **Real browser live session**: end-to-end verification of real mic permission grant + real acoustic AEC + real live barge-in must be run manually by the Owner (Doc 182 §6 procedure).
- **Real acoustic no-self-trigger**: browser AEC is best-effort, not product-grade; strong loudspeaker feedback may still self-trigger (headphones recommended); product-grade AEC / mic acoustic suppression wiring is deferred to a future frozen-exception DEC (the DEC-117 envelope).
- **Adaptive VAD**: the continuous-mode energy threshold is a fixed default, not adaptive; tuning/energy calibration is deferred to hardening.
- **Micro-response playback**: still deferred/off.
- **Production runtime playback**: still dev-only, default blocked; no production runtime flag promoted.
- **Unity bridge / product readiness**: out of this stage.

---

## 7. 治理状态 / Governance status

- 运行时播放严格 dev-only,经显式旗标 + Owner 手势;production/默认 BLOCKED。
- 全阶段**零冻结编辑**(`src/orchestrator/**`、`src/duplex/**`、`src/types.ts`、`src/providers/interfaces.ts` 未触);**无 WS schema 改动**(复用 `audio_chunk`)。
- 无 registry 变更;micro-response 40 `audition_pass` 仍 not_authorized/no/false/false。
- 未提交音频/模型/二进制(harness 在 `/tmp`、非 Git);未发 roadshow;未声明产品/Unity 就绪;未声明产品级 AEC;Walla WEM 未触碰;Google Drive mirror 未编辑。

- Runtime playback is strictly dev-only behind an explicit flag + Owner gesture; production/default BLOCKED.
- The whole stage made **zero frozen edits** (`src/orchestrator/**`, `src/duplex/**`, `src/types.ts`, `src/providers/interfaces.ts` untouched); **no WS schema change** (reuses `audio_chunk`).
- No registry change; the 40 micro-response `audition_pass` remain not_authorized/no/false/false.
- Committed no audio/model/binary (the harness is in `/tmp`, non-Git); emitted no roadshow signal; claimed no product/Unity readiness; claimed no product-grade AEC; Walla WEM untouched; the Google Drive mirror was not edited.

---

## 8. 下一步推荐 / Next recommended

1. **Owner 手动浏览器现场会话**(按 Doc 182 §6),截图/Export log 留证 → 若通过,升级判定为 `OWNER_CONTINUOUS_EXPERIENCE_V0_READY_DEV_ONLY`。
2. runtime selector/cooldown 硬化(micro-response 播放在更严旗标后,守 CD-MINIMAL-ACK/CD-NO-RUSH/CD-PRESENCE-AFFIRM)。
3. 自适应 VAD / 能量校准。
4. 产品级 AEC / no-self-trigger frozen-exception DEC(DEC-117 包络)。
5. Unity bridge / product readiness DEC(独立阶段)。

1. **Owner-manual browser live session** (per Doc 182 §6), keeping screenshots/Export log as evidence → if it passes, upgrade the verdict to `OWNER_CONTINUOUS_EXPERIENCE_V0_READY_DEV_ONLY`.
2. Runtime selector/cooldown hardening (micro-response playback behind a stricter flag, respecting CD-MINIMAL-ACK/CD-NO-RUSH/CD-PRESENCE-AFFIRM).
3. Adaptive VAD / energy calibration.
4. A product-grade AEC / no-self-trigger frozen-exception DEC (the DEC-117 envelope).
5. A Unity bridge / product readiness DEC (a separate stage).

---

## 9. Redlines / 红线

docs-only 评审;不改 `src/**`/`tests/**`/`public/**`/registry/`Docs/Voice_Assets/**`/WS schema/冻结核心;不启用 production/默认播放;不默认启用 micro-response 播放;不设 production runtime 标志;不声明产品/Unity 就绪;不声明产品级 AEC;不发 roadshow;不提交音频/模型/二进制;不触 Walla WEM/Google Drive;不建新 DEC。本 WP 仅新增 `Docs/183` + manifest + CHANGELOG + WORKING_ON。

Docs-only review; changes no `src/**`/`tests/**`/`public/**`/registry/`Docs/Voice_Assets/**`/WS schema/frozen core; enables no production/default playback; enables no micro-response playback by default; sets no production runtime flag; claims no product/Unity readiness; claims no product-grade AEC; emits no roadshow signal; commits no audio/model/binary; does not touch Walla WEM/Google Drive; creates no new DEC. This WP only adds `Docs/183` + manifest + CHANGELOG + WORKING_ON.

---

## 10. 参考 / References

- 阶段产物 / stage artifacts:`Docs/180`(DEC-128 授权)、`Docs/181`(计划)、`Docs/182`(冒烟)、本文档 `Docs/183`。
- 代码 / code:`public/debug-console-owner-continuous-voice.js`、`src/voice/ownerContinuousVoiceFrameHelper.ts`、`public/debug.html`、`public/debug-console-realtime-duplex-dev-loop.js`。
- 测试 / tests:`tests/voice/ownerContinuousVoiceFrameHelper.test.ts`、`tests/ui/debugConsoleOwnerContinuousVoice.test.ts`;harness `/tmp/joi_owner_continuous_smoke.mjs`(非 Git)。
- 前序 / prior:`Docs/176-179`(v0 sprint)、DEC-117/119/120/121。
- 基线范围 / baseline range:`5430fd6 → 9a421f7`(+ 本评审 / + this review)。
