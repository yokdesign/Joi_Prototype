# Doc 180 — JOI 语音 Owner 连续体验硬化授权 DEC（DEC-128）

# Doc 180 — JOI Voice Owner Continuous Experience Hardening Authorization DEC (DEC-128)

> 文档类型：治理决策（docs-only DEC;授权从服务端 smoke 走向浏览器现场 Owner 体验的 dev-only 实现路径;本 WP 不实现代码)。
> Document type: governance decision (docs-only DEC; authorizes the dev-only implementation path from server-side smoke to a live browser Owner experience; this WP implements no code).

---

## 1. 标题 / Title

`WP-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-AUTHORIZATION-DEC`（Sub-WP 1 of `STAGE-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-V0`)。裁定是否、以何种安全路径授权一个 **dev-only 浏览器现场麦克风 Owner 体验**:Owner 点击启动 → 授予麦克风 → 现场说话 → 既有语音管线 → CosyVoice3 全回合回复 → 浏览器播放 → barge-in 停/让 → 杜绝自触发,全程 dev-only 旗标 + 手动控制后。

`WP-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-AUTHORIZATION-DEC` (Sub-WP 1 of `STAGE-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-V0`). Adjudicates whether and along which safe path to authorize a **dev-only browser live-microphone Owner experience**: Owner clicks start → grants mic → speaks live → existing voice pipeline → CosyVoice3 full-turn reply → browser playback → barge-in stop/yield → no self-trigger, all behind a dev-only flag + manual controls.

---

## 2. 状态 / Status

DECIDED（docs-only DEC = DEC-128）。**采纳 Option B**:授权 dev-only 浏览器现场麦克风采集 + 浏览器全回合播放,仅触碰**非冻结**表面,production/默认播放保持 BLOCKED,强制 `getUserMedia` AEC 约束(echoCancellation/noiseSuppression/autoGainControl),要求显式 Owner 手势启动,micro-response 播放仍 deferred,no-self-trigger 以结构性边界 + 浏览器 AEC(尽力而非产品级)保证,需可复现 Owner smoke,不声明产品就绪。

DECIDED (docs-only DEC = DEC-128). **Adopt Option B**: authorize dev-only browser live-mic capture + browser full-turn playback, touching only **non-frozen** surfaces, keep production/default playback BLOCKED, require `getUserMedia` AEC constraints (echoCancellation/noiseSuppression/autoGainControl), require an explicit Owner gesture to start, keep micro-response playback deferred, enforce no-self-trigger via a structural boundary + browser AEC (best-effort, not product-grade), require reproducible Owner smoke, and claim no product readiness.

本 WP 不实现代码。
This WP implements no code.

---

## 3. 执行上下文 / Execution context

执行侧:Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI;仓库 `/home/agent/Joi_Prototype`。docs-only DEC;仅写治理决策与文档文件。架构事实经一次只读源码扫描确证(见 §9 引用的文件/符号)。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI; repo `/home/agent/Joi_Prototype`. Docs-only DEC; writes only governance-decision and documentation files. The architecture facts were confirmed by a one-time read-only source scan (see the files/symbols cited in §9).

---

## 4. 基线 / Baseline

`5430fd6 docs(voice): complete realtime duplex dev loop v0 sprint review`（= `origin/main`,`STAGE-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-SPRINT` 完成,判定 `DEV_LOOP_V0_COMPLETE_DEV_ONLY`,全回合 dev-only 双工环路经真实 ASR/LLM/CosyVoice3 跑通,barge-in 在服务端 smoke 成立,no-self-trigger 在 v0 结构性成立,micro-response 播放 deferred,运行时播放仍 dev-only 默认阻塞)。

`5430fd6 docs(voice): complete realtime duplex dev loop v0 sprint review` (= `origin/main`, `STAGE-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-SPRINT` complete, verdict `DEV_LOOP_V0_COMPLETE_DEV_ONLY`, the full-turn dev-only duplex loop works through real ASR/LLM/CosyVoice3, barge-in holds in server-side smoke, no-self-trigger holds structurally in v0, micro-response playback deferred, runtime playback still dev-only and default-blocked).

---

## 5. 范围 / Scope

docs-only DEC。改动:本 `Docs/180` + `DECISION_LOG.md`(DEC-128)+ `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`。不改 `src/**`/`tests/**`/`public/**`/registry JSON/runtime;不启用任何播放;不接入麦克风。本阶段目标为 **Owner 现场体验硬化,而非产品就绪**。

Docs-only DEC. Changes: this `Docs/180` + `DECISION_LOG.md` (DEC-128) + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`. Changes no `src/**`/`tests/**`/`public/**`/registry JSON/runtime; enables no playback; wires no microphone. This stage targets **Owner live-experience hardening, not product readiness**.

---

## 6. 问题 / Problem

上一阶段(DEC-127 / v0)证明了全回合双工环路在真实 provider 下可跑通,但输入是**预合成的真实语音**而非现场麦克风,且 barge-in 由在服务端 speaking 窗口注入触发、未走真实声学回授/AEC。Owner 现在要的是「在浏览器里连续体验 JOI 语音」:现场麦克风采集 → 上行既有管线 → 浏览器播放 → 现场插话停播。难点在于:(a) Joi 语音运行时核心(`src/orchestrator/**`、`src/duplex/**`、`src/types.ts`、`src/providers/interfaces.ts`)冻结;(b) DEC-105/111/117/119 严禁默认/产品级播放与自触发递归;(c) 现场麦克风 + 浏览器播放会引入**真实声学回授**(扬声器声被麦克风拾取 → 假用户回合 → 递归),必须以浏览器 AEC + 结构性边界(+ 可选耳机/静音指引)约束,但浏览器 AEC 只能尽力,不构成产品级保证。

The previous stage (DEC-127 / v0) proved the full-turn duplex loop works with real providers, but the input was **pre-synthesized real speech**, not a live microphone, and barge-in was triggered by injection inside the server-side speaking window without exercising real acoustic feedback/AEC. The Owner now wants "to continuously experience JOI voice in the browser": live-mic capture → uplink into the existing pipeline → browser playback → live interruption stops playback. The difficulties: (a) Joi's voice runtime core (`src/orchestrator/**`, `src/duplex/**`, `src/types.ts`, `src/providers/interfaces.ts`) is frozen; (b) DEC-105/111/117/119 forbid default/product playback and self-trigger recursion; (c) live mic + browser playback introduces **real acoustic feedback** (speaker sound picked up by the mic → fake user turn → recursion), which must be bounded by browser AEC + a structural boundary (+ optional headphone/mute guidance), but browser AEC is only best-effort and is not a product-grade guarantee.

关键架构事实(只读扫描确证)/ Key architecture facts (confirmed by read-only scan):

- `public/debug.html`(非冻结)**已**通过 `send({type:"audio_chunk", payload:{pcm16Base64, sampleRate, channels, frameMs}})` 上行音频,但目前仅来自合成 `simulateSpeech/makeFrame`(噪声帧),**无现场麦克风**(无 `getUserMedia`/`MediaRecorder`/`AudioContext`)。
- `public/debug.html` (non-frozen) **already** uplinks audio via `send({type:"audio_chunk", payload:{pcm16Base64, sampleRate, channels, frameMs}})`, but today only from the synthetic `simulateSpeech/makeFrame` (noise frames); there is **no live microphone** (no `getUserMedia`/`MediaRecorder`/`AudioContext`).
- `audio_chunk` 客户端消息 schema(`src/websocket/protocol.ts`)**已**含 `pcm16Base64`/`sampleRate`/`channels`/`frameMs`,现场麦克风可**直接复用**该既有契约,**无需改 WS schema**;服务端经 `toAudioFrame` → `orch.ingestAudio`(冻结,仅消费)。
- The `audio_chunk` client-message schema (`src/websocket/protocol.ts`) **already** carries `pcm16Base64`/`sampleRate`/`channels`/`frameMs`; live mic can **directly reuse** this existing contract with **no WS schema change**; the server consumes via `toAudioFrame` → `orch.ingestAudio` (frozen, consume-only).
- SenseVoice ASR provider(非冻结 `src/providers/senseVoiceAsrProvider.ts`)按**配置采样率**(默认 24000,`SENSEVOICE_ASR_SAMPLE_RATE` 可覆盖)送 ASR,故浏览器麦克风须降采样到该目标(24000Hz 单声道 PCM16)。
- The SenseVoice ASR provider (non-frozen `src/providers/senseVoiceAsrProvider.ts`) sends to ASR at the **configured sample rate** (default 24000, overridable via `SENSEVOICE_ASR_SAMPLE_RATE`), so the browser mic must downsample to that target (24000 Hz mono PCM16).
- 全回合播放 + barge-in 停播**已**由 v0 的 `public/debug-console-realtime-duplex-dev-loop.js`(autoplay `#turnAudio` + 消费 `stop_playback`)+ `updateAudioWidget` 落地;现场体验**复用**之,音频走 HTTP `/audio/tts-audio`(DEC-119),不走 WS。
- Full-turn playback + barge-in stop **already** exist via the v0 `public/debug-console-realtime-duplex-dev-loop.js` (autoplay `#turnAudio` + consume `stop_playback`) + `updateAudioWidget`; the live experience **reuses** them, with audio over HTTP `/audio/tts-audio` (DEC-119), not WS.

---

## 7. 选项 / Options

- **Option A(拒绝)**:不做现场麦克风,继续只用预合成语音 smoke。否决理由:Owner 明确要在浏览器现场连续体验,预合成无法满足。
- **Option A (rejected)**: no live mic, keep using pre-synthesized-speech smoke only. Rejected because the Owner explicitly wants a live continuous browser experience, which pre-synth cannot satisfy.
- **Option B(采纳)**:授权 **dev-only 浏览器现场麦克风 + 浏览器全回合播放**,仅触碰非冻结表面(`public/debug.html`、新/扩展 `public/*` dev 模块、必要时新 `src/voice/*` dev 助手、`tests/**`、`/tmp` smoke harness),复用既有 `audio_chunk` 契约与 `/audio/tts-audio` 播放,强制 `getUserMedia` AEC 约束,显式 Owner 手势启动,production/默认播放保持阻塞,micro-response 播放 deferred,no-self-trigger 以结构性边界 + 浏览器 AEC + 可选耳机指引保证,需可复现 Owner smoke。
- **Option B (adopted)**: authorize a **dev-only browser live-mic + browser full-turn playback** touching only non-frozen surfaces (`public/debug.html`, new/extended `public/*` dev modules, if needed a new `src/voice/*` dev helper, `tests/**`, a `/tmp` smoke harness), reuse the existing `audio_chunk` contract and `/audio/tts-audio` playback, require `getUserMedia` AEC constraints, require an explicit Owner gesture to start, keep production/default playback blocked, defer micro-response playback, enforce no-self-trigger via a structural boundary + browser AEC + optional headphone guidance, and require reproducible Owner smoke.
- **Option C(拒绝)**:为现场体验把音频/播放协调接入冻结 `turnController`/`duplexOrchestrator` 或改 WS schema 传音频。否决理由:不需要——`audio_chunk` 契约与服务端 barge-in 已就绪,音频走 HTTP(DEC-119);改冻结核心 / WS schema 应留给确有必要时的独立 frozen-exception DEC。
- **Option C (rejected)**: wire audio/playback coordination into the frozen `turnController`/`duplexOrchestrator` or change the WS schema to carry audio for the live experience. Rejected because it is unnecessary — the `audio_chunk` contract and server-side barge-in are ready, audio goes over HTTP (DEC-119); editing the frozen core / WS schema must be reserved for a separate frozen-exception DEC only when genuinely required.
- **Option D(拒绝)**:把 micro-response 资产播放纳入现场体验。否决理由:Doc 175 判定 micro-response 仅资产覆盖满足、运行时 selector/cooldown 未落地;现场体验聚焦全回合 TTS,micro-response 播放 deferred。
- **Option D (rejected)**: include micro-response asset playback in the live experience. Rejected because Doc 175 found micro-response satisfied only at asset coverage with the runtime selector/cooldown not landed; the live experience focuses on full-turn TTS and defers micro-response playback.
- **Option E(拒绝)**:现场体验顺带置 production `runtime_ready/enabled/client_visible=true` 或声明产品/Unity 就绪。否决理由:违反全局红线;本阶段仅 dev-only,目标为 Owner 体验硬化非产品就绪。
- **Option E (rejected)**: have the live experience also set production `runtime_ready/enabled/client_visible=true` or claim product/Unity readiness. Rejected because it violates the global redlines; this stage is dev-only and targets Owner experience hardening, not product readiness.

---

## 8. 决策 / Decision（采纳 Option B / adopt Option B）

逐条裁定 Sub-WP 1 要求的 11 项 / Item-by-item adjudication of the 11 required decisions:

1. **现场浏览器麦克风是否可在 dev-only 模式使用 / May live browser mic be used in dev-only mode**:可以,**仅 dev-only**,经显式旗标 + 显式 Owner 手势;production/默认保持 BLOCKED。
   Yes, **dev-only only**, behind an explicit flag + an explicit Owner gesture; production/default stays BLOCKED.
2. **是否可向 Debug Console 加 `getUserMedia` / May `getUserMedia` be added to the Debug Console**:可以,加在非冻结 `public/debug.html` / 新 `public/*` dev 模块,仅在 dev 旗标开 + Owner 点击后调用。
   Yes, added in the non-frozen `public/debug.html` / a new `public/*` dev module, invoked only after the dev flag is on + an Owner click.
3. **是否强制 AEC 约束 / Are AEC constraints required**:**是,强制**。`getUserMedia` 音频约束必须含 `echoCancellation: true`、`noiseSuppression: true`、`autoGainControl: true`,并在 UI/日志记录所请求的约束。明确声明:浏览器 AEC 为尽力而为,非产品级 AEC 保证。
   **Yes, required.** The `getUserMedia` audio constraints must include `echoCancellation: true`, `noiseSuppression: true`, `autoGainControl: true`, and the requested constraints must be shown in UI/logs. Explicitly stated: browser AEC is best-effort, not a product-grade AEC guarantee.
4. **采集是否须显式 Owner 点击 / Must capture require an explicit Owner click**:**是**。无 Owner 点击不得请求麦克风权限、不得采集、不得自动播放。
   **Yes.** Without an Owner click, no mic-permission request, no capture, and no autoplay.
5. **连续流式还是回合制采集属 v0 范围 / Is continuous streaming or turn-based capture in v0 scope**:**两种均授权**,但默认须为安全模式:提供 push-to-talk(按住说话/回合制)与连续采集(带本地 VAD/chunk 门控)两种,且必须防止失控流式(连续模式须有本地能量/VAD 门控与上限)。v0 至少须证明其一可用。
   **Both authorized**, but the default must be the safe mode: provide push-to-talk (turn-based) and continuous capture (with local VAD/chunk gating), and runaway streaming must be prevented (continuous mode must have local energy/VAD gating and caps). v0 must demonstrate at least one working.
6. **全回合播放是否唯一播放模式 / Is full-turn playback the only playback mode**:**是**。现场体验只用全回合 TTS 播放(经 `/audio/tts-audio` + `#turnAudio`);micro-response 播放不在本阶段。
   **Yes.** The live experience uses full-turn TTS playback only (via `/audio/tts-audio` + `#turnAudio`); micro-response playback is out of this stage.
7. **micro-response 播放是否仍 deferred / Does micro-response playback remain deferred**:**是,仍 deferred、默认 off**;现场全回合环路不得依赖 micro-response 播放,且不得默认启用 micro-response 播放。
   **Yes, still deferred and default off**; the live full-turn loop must not depend on micro-response playback, and micro-response playback must not be enabled by default.
8. **浏览器中 no-self-trigger 如何处理 / How must no-self-trigger be handled in browser**:三重边界:(a) **playback-state 抑制**——JOI 播放中,客户端对本地输入处理须门控(除非检测到现场 Owner 语音作为输入),并记录抑制/接受决策;(b) **绝不**把播放音频(`#turnAudio`/扬声器输出)以任何方式喂入 `audio_chunk`/麦克风流;(c) **可选静音扬声器/耳机指引**,UI 提示 Owner 用耳机以最小化声学回授。浏览器 `getUserMedia` AEC 作为额外尽力层。inert `noSelfTriggerPolicyHelper` 可在 dev-client/harness 层仅作判定日志,不接冻结运行时。
   A triple boundary: (a) **playback-state suppression** — while JOI plays, the client must gate local input processing (unless live Owner speech is detected as input), logging the suppress/accept decision; (b) **never** feed playback audio (`#turnAudio`/speaker output) into `audio_chunk`/the mic stream by any means; (c) **optional mute-speaker/headphone guidance**, with a UI hint to use headphones to minimize acoustic feedback. Browser `getUserMedia` AEC acts as an additional best-effort layer. The inert `noSelfTriggerPolicyHelper` may be used at the dev-client/harness layer only as a decision logger, not wired into the frozen runtime.
9. **barge-in 如何用现场麦克风测试 / How must barge-in be tested with live mic**:JOI 播放中,Owner 现场说话(或等价的 live-mic-like 路径)→ 麦克风帧持续上行 → 服务端检测 barge-in → 既有 `stop_playback` → 客户端暂停/复位 `#turnAudio` → 新语音成为下一回合。若服务端直连事件不可得,则客户端实现 stop + 日志并记录服务端限制。
   While JOI plays, the Owner speaks live (or an equivalent live-mic-like path) → mic frames keep uplinking → the server detects barge-in → the existing `stop_playback` → the client pauses/resets `#turnAudio` → new speech becomes the next turn. If a direct server event is unavailable, the client implements stop + logging and documents the server limitation.
10. **可触碰哪些文件 / Which files may be touched**:仅非冻结——`public/debug.html`、`public/debug-console-realtime-duplex-dev-loop.js`、新 `public/*` dev 模块、必要时新 `src/voice/*` dev 助手(纯/非接冻结运行时)、`tests/ui/**` 与 `tests/voice/**`、`/tmp` smoke harness(非 Git)。
    Only non-frozen — `public/debug.html`, `public/debug-console-realtime-duplex-dev-loop.js`, new `public/*` dev modules, if needed a new `src/voice/*` dev helper (pure / not wired into the frozen runtime), `tests/ui/**` and `tests/voice/**`, and a `/tmp` smoke harness (non-Git).
11. **声明 Owner 连续体验 v0 ready 前需要什么证据 / What evidence is required before declaring Owner continuous experience v0 ready**:可复现的 dev-only Owner smoke,覆盖:(1) UI 门控(默认 off、仅 query/window 开);(2) 现场麦克风权限(须 Owner 点击、浏览器报告麦克风激活、请求 AEC 约束);(3) 正常 Owner 回合(现场/等价采集 → ASR final → LLM → CosyVoice TTS → 浏览器播放);(4) barge-in(播放中现场说话 → 停/让 → 新回合被接受或记录限制);(5) no-self-trigger(自身播放不产生失控新回合、无递归链);(6) 短连续会话(≥5 回合或 ≥5 分钟、不崩、无自触发环、无 autoplay 违规);(7) 失败回退(TTS/播放失败 → 纯文本回退、不崩)。证据含命令/环境/旗标/日志摘要/pass-fail 表/已知限制;不提交音频/二进制;不置 runtime_ready/enabled/client_visible;不声明产品/Unity 就绪。
    Reproducible dev-only Owner smoke covering: (1) the UI gate (default off, on only via query/window); (2) live-mic permission (Owner click required, the browser reports mic active, AEC constraints requested); (3) a normal Owner turn (live/equivalent capture → ASR final → LLM → CosyVoice TTS → browser playback); (4) barge-in (live speech during playback → stop/yield → next turn accepted or the limitation documented); (5) no-self-trigger (own playback produces no runaway new turn, no recursion chain); (6) a short continuous session (≥5 turns or ≥5 minutes, no crash, no self-trigger loop, no autoplay violation); (7) failure fallback (TTS/playback failure → text-only fallback, no crash). The evidence includes commands/environment/flags/log summary/pass-fail table/known limitations; commits no audio/binary; sets no runtime_ready/enabled/client_visible; claims no product/Unity readiness.

---

## 9. 授权的运行时表面与冻结边界 / Authorized runtime surfaces and frozen boundary

**授权可改(非冻结)/ Authorized to edit (non-frozen)**:

- `public/debug.html`(新增现场麦克风采集 UI + getUserMedia AEC 约束 + push-to-talk/连续模式 + 停播/清会话/导出日志控件,经 dev 旗标门控)。
- `public/debug-console-realtime-duplex-dev-loop.js` 及新 `public/*` dev 模块(麦克风捕获/降采样/帧门控/no-self-trigger 抑制日志,经 extension-slot)。
- 必要时新 `src/voice/*` dev-only 助手(纯函数:旗标解析 / 降采样 / 门控决策日志 / 不接冻结运行时)。
- `tests/ui/**`、`tests/voice/**`(聚焦测试);`/tmp` smoke harness(非 Git)。

- `public/debug.html` (add live-mic capture UI + getUserMedia AEC constraints + push-to-talk/continuous modes + stop-playback/clear-session/export-log controls, behind the dev flag).
- `public/debug-console-realtime-duplex-dev-loop.js` and new `public/*` dev modules (mic capture / downsample / frame gating / no-self-trigger suppression logging, via the extension slot).
- If needed a new `src/voice/*` dev-only helper (pure functions: flag parsing / downsampling / gating decision logging / not wired into the frozen runtime).
- `tests/ui/**`, `tests/voice/**` (focused tests); a `/tmp` smoke harness (non-Git).

**禁止改(冻结 / 永久冻结)/ Forbidden to edit (frozen / permanently frozen)**:

- `src/orchestrator/**`、`src/duplex/**`:本阶段不授权改动;如确需,HARD STOP + 独立 frozen-exception DEC。
- `src/types.ts`、`src/providers/interfaces.ts`:永久冻结、永不可 allowlist;不得改 WS schema(`audio_chunk` 已含所需字段,直接复用)/ provider 接口。

- `src/orchestrator/**`, `src/duplex/**`: this stage authorizes no edits; if genuinely required, HARD STOP + a separate frozen-exception DEC.
- `src/types.ts`, `src/providers/interfaces.ts`: permanently frozen, never allowlistable; no WS schema change (`audio_chunk` already has the needed fields, reuse directly) / no provider-interface change.

---

## 10. 覆盖 / 运行时 / 产品就绪状态 / Coverage / runtime / product readiness status

本 DEC 不改 registry、不改任何 runtime 标志(40 条 `audition_pass` 仍 not_authorized/no/false/false)、不启用产品播放、不声明 DEC-111 运行时门满足、不声明产品或 Unity 就绪。现场体验的播放是 dev-only,经显式旗标 + Owner 手势,production/默认保持 BLOCKED。

This DEC changes no registry, changes no runtime flag (the 40 `audition_pass` remain not_authorized/no/false/false), enables no product playback, claims no DEC-111 runtime-gate satisfaction, and claims no product or Unity readiness. The live-experience playback is dev-only behind an explicit flag + Owner gesture; production/default stays BLOCKED.

---

## 11. Redlines / 红线

docs-only DEC;不实现代码;不改 registry JSON/`Docs/Voice_Assets/**`;不改 `src/**`/`tests/**`/`public/**`(本 WP);不改冻结 `src/orchestrator/**`/`src/duplex/**`/`src/types.ts`/`src/providers/interfaces.ts`;不改 WS schema;不启用 production/默认运行时播放;不默认启用 micro-response 播放;不置 production `runtime_ready/runtime_enabled/client_visible=true`;不声明产品就绪;不声明 Unity 就绪;不发 roadshow 信号;不变更 micro-response registry;不访问 `/data/joi-voice-lab/**`(除非后续显式 Owner 授权);不提交音频/模型/二进制;不触 Walla WEM;不改 Google Drive mirror;不改 DEC-105/111/116/117/119/120/121/122/123/124/125/126/127 边界。

Docs-only DEC; implements no code; changes no registry JSON/`Docs/Voice_Assets/**`; changes no `src/**`/`tests/**`/`public/**` (this WP); changes no frozen `src/orchestrator/**`/`src/duplex/**`/`src/types.ts`/`src/providers/interfaces.ts`; changes no WS schema; enables no production/default runtime playback; enables no micro-response playback by default; sets no production `runtime_ready/runtime_enabled/client_visible=true`; claims no product readiness; claims no Unity readiness; emits no roadshow signal; mutates no micro-response registry; accesses no `/data/joi-voice-lab/**` (unless a later explicit Owner authorization requires it); commits no audio/model/binary; does not touch Walla WEM; does not edit the Google Drive mirror; changes no DEC-105/111/116/117/119/120/121/122/123/124/125/126/127 boundary.

---

## 12. 非声明 / Non-claims

未实现任何现场麦克风或浏览器播放(本 WP 仅授权);未启用任何播放;未改任何 runtime 标志;未接 no-self-trigger 到冻结运行时;未纳入 micro-response 播放;未声明 Owner 连续体验 v0 已 ready;未声明产品/Unity 就绪;未声明浏览器 AEC 为产品级保证;不预占除 DEC-128 外的编号。DEC 不是实现。

Implemented no live mic or browser playback (this WP only authorizes); enabled no playback; changed no runtime flag; wired no no-self-trigger into the frozen runtime; included no micro-response playback; claimed no Owner-continuous-experience v0 readiness; claimed no product/Unity readiness; claimed no product-grade browser AEC guarantee; reserves no number beyond DEC-128. A DEC is not an implementation.

---

## 13. 后续 sub-WP / Follow-up sub-WPs

1. `WP-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-IMPLEMENTATION-PLAN`(docs-only;依本 DEC 授权范围与真实源码定确切文件/旗标/麦克风采集/降采样/audio_chunk 复用/播放队列/barge-in/no-self-trigger/AEC/UI 控件/smoke/kill switch)。
2. `WP-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-CORE-IMPLEMENT`(仅在本 DEC + 计划授权的非冻结文件内实现;若需冻结编辑则 HARD STOP)。
3. `WP-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-SMOKE-RECORD`(可复现 dev-only Owner smoke;不提交音频/二进制)。
4. `WP-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-COMPLETION-REVIEW`(stage 复盘 + WORKING_ON 更新 + 最终判定)。

1. `WP-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-IMPLEMENTATION-PLAN` (docs-only; per this DEC's authorized scope and the real source, pin exact files/flags/mic-capture/downsample/audio_chunk-reuse/playback-queue/barge-in/no-self-trigger/AEC/UI-controls/smoke/kill-switch).
2. `WP-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-CORE-IMPLEMENT` (implement only within the non-frozen files authorized by this DEC + plan; HARD STOP if a frozen edit is needed).
3. `WP-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-SMOKE-RECORD` (reproducible dev-only Owner smoke; commit no audio/binary).
4. `WP-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-COMPLETION-REVIEW` (stage review + WORKING_ON update + final verdict).

---

## 14. 验收 / Acceptance Criteria

DEC-128 + `Docs/180`(bilingual 中文先行)落地于 baseline `5430fd6`;采纳 Option B、拒 A/C/D/E;Sub-WP 1 要求的 11 项裁定齐备;强制 AEC 约束(echoCancellation/noiseSuppression/autoGainControl)、显式 Owner 手势、micro-response deferred、no-self-trigger 三重边界、可复现 smoke 要求均写明;授权的非冻结表面与冻结边界明确;`docs:check-bilingual`(Doc 180 干净)、`Docs/DOC_MANIFEST.json` parse、`git diff --check`、`git diff --cached --check`、`after:verify` 全绿;audio/model/binary guard clean;DECISION_LOG 追加 DEC-128、manifest 注册 Doc 180、CHANGELOG/WORKING_ON 更新;不改 registry/`src/**`/`tests/**`/`public/**`/冻结核心/runtime 标志。

DEC-128 + `Docs/180` (bilingual, Chinese-first) land on baseline `5430fd6`; Option B adopted, A/C/D/E rejected; all 11 adjudications required by Sub-WP 1 present; the required AEC constraints (echoCancellation/noiseSuppression/autoGainControl), the explicit Owner gesture, deferred micro-response, the triple no-self-trigger boundary, and the reproducible-smoke requirement are all stated; the authorized non-frozen surfaces and the frozen boundary are explicit; `docs:check-bilingual` (Doc 180 clean), `Docs/DOC_MANIFEST.json` parse, `git diff --check`, `git diff --cached --check`, and `after:verify` all green; the audio/model/binary guard is clean; DECISION_LOG appends DEC-128, the manifest registers Doc 180, and CHANGELOG/WORKING_ON are updated; no registry/`src/**`/`tests/**`/`public/**`/frozen-core/runtime-flag change.

---

## 15. 参考 / References

- 非冻结复用:`public/debug.html`(`send(audio_chunk)`、`simulateSpeech/makeFrame`、`updateAudioWidget`、WS message handler)、`public/debug-console-realtime-duplex-dev-loop.js`(autoplay + `stop_playback`)、`src/websocket/protocol.ts`(`audio_chunk` schema + `toAudioFrame`)、`src/websocket/server.ts`(`orch.ingestAudio`)、`src/providers/senseVoiceAsrProvider.ts`(配置采样率默认 24000)、`src/providers/cosyVoiceTtsProvider.ts`(写 `artifacts/tts-audio` + `/audio/tts-audio` URL)、`src/websocket/audioRoute.ts`。
- 冻结(只读):`src/orchestrator/duplexOrchestrator.ts`(`handleInterrupt` 发 `stop_playback`)、`src/orchestrator/turnController.ts`、`src/duplex/**`、`src/types.ts`、`src/providers/interfaces.ts`。
- 治理:DEC-105/111(覆盖与运行时重审门)、DEC-117(AEC / no-self-trigger 包络)、DEC-119(客户端可见音频契约:音频走 HTTP 非 WS)、DEC-120(dev-only 可听 smoke)、DEC-121(ASR 延迟 final)、DEC-127 / Doc 176(v0 授权)、Docs 177/178/179(v0 计划/smoke/复盘)、Doc 175(覆盖重算)。
- 基线 `5430fd6`。

- Non-frozen reuse: `public/debug.html` (`send(audio_chunk)`, `simulateSpeech/makeFrame`, `updateAudioWidget`, the WS message handler), `public/debug-console-realtime-duplex-dev-loop.js` (autoplay + `stop_playback`), `src/websocket/protocol.ts` (`audio_chunk` schema + `toAudioFrame`), `src/websocket/server.ts` (`orch.ingestAudio`), `src/providers/senseVoiceAsrProvider.ts` (configured sample rate, default 24000), `src/providers/cosyVoiceTtsProvider.ts` (writes `artifacts/tts-audio` + `/audio/tts-audio` URL), `src/websocket/audioRoute.ts`.
- Frozen (read-only): `src/orchestrator/duplexOrchestrator.ts` (`handleInterrupt` emits `stop_playback`), `src/orchestrator/turnController.ts`, `src/duplex/**`, `src/types.ts`, `src/providers/interfaces.ts`.
- Governance: DEC-105/111 (coverage and runtime-reconsideration gates), DEC-117 (AEC / no-self-trigger envelope), DEC-119 (client-visible audio contract: audio over HTTP not WS), DEC-120 (dev-only audible smoke), DEC-121 (ASR deferred final), DEC-127 / Doc 176 (v0 authorization), Docs 177/178/179 (v0 plan/smoke/review), Doc 175 (coverage recalculation).
- Baseline `5430fd6`.
