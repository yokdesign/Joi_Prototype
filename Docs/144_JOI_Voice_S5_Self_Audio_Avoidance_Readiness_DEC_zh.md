# Doc 144 — JOI 语音 S5 Self-Audio 规避就绪边界 DEC / JOI Voice S5 Self-Audio Avoidance Readiness DEC

本文件镜像 `DECISION_LOG.md` 中的 **DEC-117**,对应工作包 `WP-VOICE-S5-AEC-NO-SELF-TRIGGER-DEC`。
This document mirrors **DEC-117** in `DECISION_LOG.md`, for the work package `WP-VOICE-S5-AEC-NO-SELF-TRIGGER-DEC`.

本 DEC 为 **docs-only**:不实现真实 AEC、不处理真实音频、不接麦克风、不改 `src/**` / `tests/**` / `public/**`。
This DEC is **docs-only**: it implements no real AEC, processes no real audio, touches no microphone, and changes no `src/**` / `tests/**` / `public/**`.

## 背景 / Background

路线图 `Docs/138` 的 S5 步骤。DEC-084(08J)已确立 no-self-trigger 的**策略边界**(Option C,primitive first),且 `src/voice/noSelfTriggerPolicy.ts` 已实现 inert policy(`should_drop_input:false`、`runtime_enabled_remains_false`)。
This is roadmap `Docs/138` step S5. DEC-084 (08J) already established the no-self-trigger **policy boundary** (Option C, primitive first), and `src/voice/noSelfTriggerPolicy.ts` already implements the inert policy (`should_drop_input:false`, `runtime_enabled_remains_false`).

本 DEC 不重复 DEC-084;它为未来的 runtime 可听 smoke(S7 / Stage 5)裁定 **self-audio 规避就绪门**:在真实 AEC 仍不存在时,Joi 如何不把自己的输出当用户输入。
This DEC does not repeat DEC-084; it adjudicates the **self-audio avoidance readiness gate** for a future runtime audible smoke (S7 / Stage 5): how Joi avoids treating its own output as user input while real AEC still does not exist.

## Problem / 问题

S7 的可听 smoke 会首次让 Joi 真正发声。若此时麦克风/上行音频在监听,Joi 可能听到自己的 TTS 或 micro-response 输出并误判为用户输入,导致假打断、假 backchannel、micro-response 自激递归、`user_speaking` 误判。当前没有真实 AEC,必须先决定无 AEC 条件下哪种播放是 self-trigger 安全的。
The S7 audible smoke makes Joi actually speak for the first time. If the mic/uplink is live, Joi may hear its own TTS or micro-response output and misclassify it as user input, causing false barge-in, false backchannel, micro-response self-trigger recursion, and false `user_speaking`. No real AEC exists, so we must first decide which playback is self-trigger-safe without AEC.

## Options / 选项

- **Option A**:docs-only 就绪 DEC——裁定 self-audio 定义 + 无-AEC 安全播放包络 + 前置门,不改 src。**采纳**。
  Option A: a docs-only readiness DEC adjudicating the self-audio definition + the AEC-free safe-playback envelope + the prerequisite gates, changing no src. **Accepted.**
- **Option B**:DEC + 实现真实 AEC / DSP / loopback。**拒绝**——越过 DEC-084 / DEC-105,且本 stage 明令不实现真实 AEC、不处理真实音频、不接麦克风。
  Option B: DEC plus a real AEC / DSP / loopback implementation. **Rejected** — it crosses DEC-084 / DEC-105 and the stage explicitly forbids real AEC / real audio / microphone.
- **Option C**:不立 DEC 直接做可听 smoke。**拒绝**——会把 self-trigger 风险带入运行时。
  Option C: no DEC, go straight to an audible smoke. **Rejected** — it imports self-trigger risk into the runtime.

## Decision / 决策(采纳 Option A,docs-only)

### 什么算 self-audio / What counts as self-audio

任何在 Joi 自己的输出通道(Main Voice TTS 或 micro-response)处于 active,或在其 `last_output_ended_at_ms` 之后的 suppression window 内、且内容/时序与该输出相关的上行音频,视为 **self-audio 嫌疑**;以 metadata 判定(输出 active 标志、通道、asset_id、起止时间、gain、transcript hash),**不**做声学指纹/DSP。
Any uplink audio while Joi's own output channel (Main Voice TTS or micro-response) is active, or within the suppression window after its `last_output_ended_at_ms`, whose content/timing correlates with that output, is treated as **suspected self-audio**; judged by metadata (output-active flag, channel, asset_id, start/end times, gain, transcript hash), NOT by acoustic fingerprinting / DSP.

### 分层防御 / Layered defense(全 inert/metadata,本 DEC 不实现真实层)

1. 调度层(DEC-116 helper):在 post-main-voice settle / post-interruption / cooldown 窗口抑制。
   Scheduling layer (DEC-116 helper): suppress during post-Main-Voice settle / post-interruption / cooldown windows.
2. no-self-trigger 策略层(DEC-084 / `noSelfTriggerPolicy.ts`):输出 active 或刚结束时,对短反馈 / micro-response-like 输入判 `suppress_as_self_echo` / `require_confirmation`。
   No-self-trigger policy layer (DEC-084 / `noSelfTriggerPolicy.ts`): mark short feedback / micro-response-like input as `suppress_as_self_echo` / `require_confirmation` while output is active or just ended.
3. 未来 AEC 层(声学消除)——尚不存在,故第 2、3 层不可作为 S7 安全的唯一依据。
   Future AEC layer (acoustic cancellation) — does not yet exist, so layers 2/3 cannot be the sole safety basis for S7.

### AEC-free 安全 smoke 包络 / AEC-free safe-playback envelope(S7 唯一可接受姿态)

在真实 AEC 出现前,任何可听 smoke 必须**结构性避免自激**而非依赖消除:无现场麦克风上行(或上行在播放窗口内被忽略)、**无 overlap**(micro-response 仅在 Main Voice idle 且 user 未说话、过 settle 窗后串行播放)、default-off、dev-only、手动/受控触发、单条不连发(经 DEC-116 cooldown)、不接 client live mic 环路。
Before real AEC exists, any audible smoke must be **structurally self-trigger-safe** rather than relying on cancellation: no live mic uplink (or uplink ignored during the playback window), **no overlap** (a micro-response plays only when Main Voice is idle and the user is not speaking, after the settle window, serialized), default-off, dev-only, manual/controlled trigger, no rapid repeats (via DEC-116 cooldown), and no client live-mic loop.

### AEC 前禁止 / Forbidden before AEC

无默认实时 overlap;Main Voice / micro-response 播放期间不得把 speech onset 直接 commit 成 interruption;不得把输出期间的短反馈 / laughter / micro-response trigger 视为 confirmed user input;不得同时开 live mic + 可听播放,除非满足上面的安全包络;不开 roadshow / Unity / production 默认。
No default realtime overlap; during Main Voice / micro-response playback, a speech onset must not be committed directly as an interruption; short feedback / laughter / micro-response triggers during output must not be treated as confirmed user input; no simultaneous live mic + audible playback unless the safe envelope holds; no roadshow / Unity / production default.

### 未来需要的 marker / telemetry / Markers and telemetry needed later(规格,本 DEC 不实现)

输出活动 marker(`output_active`、`last_output_channel`、`last_output_asset_id`、`last_output_started_at_ms`、`last_output_ended_at_ms`、`playback_gain`)、`self_echo_risk`、`suppression_window_ms`、决策 telemetry labels —— 全 metadata,**不含音频字节**,不暴露 client,不入 Git 二进制。
Output-activity markers (`output_active`, `last_output_channel`, `last_output_asset_id`, `last_output_started_at_ms`, `last_output_ended_at_ms`, `playback_gain`), `self_echo_risk`, `suppression_window_ms`, and decision telemetry labels — all metadata, NO audio bytes, not client-exposed, no binary in Git.

### metadata-only 起步 / Start metadata-only

可以,且已经如此(DEC-084 + `noSelfTriggerPolicy.ts` inert)。本 DEC 重申 no-self-trigger 在真实 AEC 前只能 metadata/policy-only,新增「就绪门」框架,不新增代码。
Yes, and it already is (DEC-084 + `noSelfTriggerPolicy.ts`, inert). This DEC reaffirms that no-self-trigger stays metadata/policy-only before real AEC and adds the readiness-gate framing without new code.

### 真实可听播放前置门 / Prerequisites before real audible playback

1. S7 处于上面的 AEC-free 安全包络内。/ S7 sits inside the AEC-free safe envelope above.
2. client-visible 音频契约(S6 / DEC,后续)已定且 default-off。/ The client-visible audio contract (S6 / DEC, later) is decided and default-off.
3. playback safety gate(DEC-105 / Doc 118)满足。/ The playback safety gate (DEC-105 / Doc 118) is satisfied.
4. asset coverage 足够或经 DEC 显式 defer(DEC-111 称覆盖仍不足)。/ Asset coverage is sufficient or explicitly deferred by DEC (DEC-111 says coverage is still insufficient).
5. dev-only + 双 gate + 手动。任一不满足 → 不得真实可听播放。/ Dev-only + dual gate + manual. If any is unmet, no real audible playback.

## Redlines / 红线

no-self-trigger decision ≠ 关麦克风;policy ≠ DSP AEC;suppression ≠ 删用户输入;self-audio 判定 ≠ 声学指纹;就绪门 ≠ 播放授权;不实现真实 AEC / 真实音频处理 / 麦克风访问 / loopback / WebRTC-OS AEC;不改 WebSocket / endpoint / public UI / `ClientMessage` / `ServerMessage`;AEC 前无默认 overlap;不开 roadshow / Unity / production 默认;不向 Git 提交音频/模型/二进制。
A no-self-trigger decision ≠ muting the mic; policy ≠ DSP AEC; suppression ≠ deleting user input; self-audio judgement ≠ acoustic fingerprinting; the readiness gate ≠ a playback permission; no real AEC / real-audio processing / microphone access / loopback / WebRTC-OS AEC; no change to WebSocket / endpoint / public UI / `ClientMessage` / `ServerMessage`; no default overlap before AEC; no roadshow / Unity / production default; no audio/model/binary committed to Git.

## 非声明 / Non-claims

不改 DEC-084 / DEC-105 / DEC-111 / DEC-116 任一边界或语义;不实现 AEC/self-echo/loopback/任何音频处理;不接 runtime playback / Unity / client-visible audio;不动 OPC / TTS / audio generation / `/data/joi-voice-lab/**`;不声明 asset 覆盖充分(DEC-111 称仍不足)。
It changes no DEC-084 / DEC-105 / DEC-111 / DEC-116 boundary or semantics; implements no AEC/self-echo/loopback/any audio processing; connects no runtime playback / Unity / client-visible audio; touches no OPC / TTS / audio generation / `/data/joi-voice-lab/**`; claims no sufficient asset coverage (DEC-111 says still insufficient).

## Follow-up gates / 后续门(DEC 与实现分离)

未来 `WP-VOICE-S5-SELF-AUDIO-MARKERS-INERT-HELPER-IMPLEMENT`(在非冻结 `src/voice/` 实现 output-activity marker / self-audio inert 判定 helper,`runtime_enabled_remains_false`,须 Owner kickoff);S6 = client-visible 契约 + playback safety gate DEC;S7 = AEC-free 安全包络下的受控可听 smoke。本 DEC 完成后不得自动进入实现。
A future `WP-VOICE-S5-SELF-AUDIO-MARKERS-INERT-HELPER-IMPLEMENT` (implement output-activity markers / a self-audio inert decision helper in non-frozen `src/voice/`, `runtime_enabled_remains_false`, requires Owner kickoff); S6 = client-visible contract + playback safety gate DEC; S7 = a controlled audible smoke inside the AEC-free safe envelope. After this DEC lands it must not auto-proceed to implementation.

## 实现落地 / Implementation landed（WP-VOICE-S5-AEC-NO-SELF-TRIGGER-HELPER-DEC-AND-IMPLEMENT）

该后续门已由 Owner kickoff 的 `WP-VOICE-S5-AEC-NO-SELF-TRIGGER-HELPER-DEC-AND-IMPLEMENT`（`STAGE-VOICE-REALTIME-INTERACTION-HARDENING-PACKAGE` sub-WP 3）实现：DEC-117 已充分,无需新增/精化 DEC,直接在非冻结 `src/voice/noSelfTriggerPolicyHelper.ts` 落地一个**纯函数、inert、metadata-only** 的自音频窗口重叠决策 helper（`evaluateNoSelfTriggerWindow`,version `no-self-trigger-policy-helper-v1`）。它接收显式 metadata（playback window 起止/通道/source_kind/request_id/turn_id、ASR 段时间戳、可选 pre/post-roll 安全余量、`runtime_playback_enabled`、`aec_trusted`）并返回 DEC-117 的五值词汇：`allow` / `suppress_self_audio_window` / `uncertain` / `requires_aec` / `blocked_runtime_playback`。决策优先级：输入元数据缺失→`uncertain`;运行时播放未启用（默认 false）→`blocked_runtime_playback`（inert 默认）;窗口元数据全无效→`uncertain`;无重叠→`allow`;同 request/turn id→`suppress_self_audio_window`;可信 AEC→`allow`;命中核心窗口（active/closed）→`suppress_self_audio_window`;仅命中余量护带→`requires_aec`。每个决策都带 `should_drop_input:false`、`runtime_enabled_remains_false:true`、`processes_audio:false`、`side_effect:"none"`。无 I/O、无 timer、无全局单例、无随机、无音频处理,未接任何 runtime（无 `DuplexOrchestrator`/provider 接口/endpoint/WebSocket/public UI 变更）。与既有 `noSelfTriggerPolicy.ts`（更丰富的 risk/echo 策略）互补而非替代。新增 `tests/voice/noSelfTriggerPolicyHelper.test.ts`（16 测,覆盖五值 + 纯/inert/不可变/确定性不变量）。验真:`build` 通过、全量 `test:unit` 零回归、`after:verify` 绿。

This follow-up gate was implemented by the Owner-kickoff `WP-VOICE-S5-AEC-NO-SELF-TRIGGER-HELPER-DEC-AND-IMPLEMENT` (`STAGE-VOICE-REALTIME-INTERACTION-HARDENING-PACKAGE` sub-WP 3): DEC-117 was sufficient (no new/refined DEC needed), so a **pure, inert, metadata-only** self-audio window-overlap decision helper landed directly in non-frozen `src/voice/noSelfTriggerPolicyHelper.ts` (`evaluateNoSelfTriggerWindow`, version `no-self-trigger-policy-helper-v1`). It takes explicit metadata (playback window start/end/channel/source_kind/request_id/turn_id, ASR segment timestamp, optional pre/post-roll safety margins, `runtime_playback_enabled`, `aec_trusted`) and returns the DEC-117 five-value vocabulary: `allow` / `suppress_self_audio_window` / `uncertain` / `requires_aec` / `blocked_runtime_playback`. Decision precedence: missing input metadata → `uncertain`; runtime playback not enabled (default false) → `blocked_runtime_playback` (the inert default); all windows invalid → `uncertain`; no overlap → `allow`; same request/turn id → `suppress_self_audio_window`; trusted AEC → `allow`; core-window (active/closed) overlap → `suppress_self_audio_window`; guard-band-only overlap → `requires_aec`. Every decision carries `should_drop_input:false`, `runtime_enabled_remains_false:true`, `processes_audio:false`, `side_effect:"none"`. No I/O, no timer, no global singleton, no randomness, no audio processing, not wired into any runtime (no `DuplexOrchestrator` / provider interface / endpoint / WebSocket / public UI change). It complements (does not replace) the existing `noSelfTriggerPolicy.ts` (the richer risk/echo policy). Adds `tests/voice/noSelfTriggerPolicyHelper.test.ts` (16 tests covering the five values + the pure/inert/immutability/determinism invariants). Verified: `build` clean, full `test:unit` zero regression, `after:verify` green.

## Acceptance Criteria / 验收标准

DEC-117 + 本文档落地于 baseline `89cea48`;self-audio 定义、分层防御、AEC-free 安全包络、AEC 前禁止集、未来 marker/telemetry 规格、真实可听播放前置门均写清且明确 docs-only/inert;红线与 DEC-084 / DEC-105 / Doc 118 一致;`docs:check-bilingual` 与 `after:verify` 全绿。
DEC-117 and this document land on baseline `89cea48`; the self-audio definition, layered defense, AEC-free safe envelope, pre-AEC forbidden set, future marker/telemetry spec, and audible-playback prerequisites are written clearly and explicitly docs-only/inert; redlines are consistent with DEC-084 / DEC-105 / Doc 118; `docs:check-bilingual` and `after:verify` are fully green.
