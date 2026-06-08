# Doc 179 — JOI 语音实时双工 Dev Loop v0 完结评审

# Doc 179 — JOI Voice Realtime Duplex Dev Loop v0 Completion Review

> 文档类型：阶段完结评审（docs-only;总结 `STAGE-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-SPRINT` 五个 sub-WP;给最终判定;不改运行时;不声明 product readiness）。
> Document type: stage completion review (docs-only; summarizes the five sub-WPs of `STAGE-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-SPRINT`; renders the final verdict; changes no runtime; claims no product readiness).

---

## 1. 标题 / Title

`WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-COMPLETION-REVIEW`（Sub-WP 5 of `STAGE-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-SPRINT`)。对整条 dev-only 实时双工环路 v0 sprint 作终审与归档。

`WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-COMPLETION-REVIEW` (Sub-WP 5 of `STAGE-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-SPRINT`). Final review and archival of the whole dev-only realtime duplex loop v0 sprint.

---

## 2. 最终判定 / Final verdict

**`DEV_LOOP_V0_COMPLETE_DEV_ONLY`**。dev-only 全回合实时双工环路 v0 已交付并以真实 provider 端到端冒烟 5/5 通过(正常回合 / barge-in / no-self-trigger / 长环路 / 失败回退)。运行时播放严格 dev-only,生产/默认播放仍 BLOCKED,无 product/Unity readiness 声明。

**`DEV_LOOP_V0_COMPLETE_DEV_ONLY`**. The dev-only full-turn realtime duplex loop v0 is delivered and passes real-provider end-to-end smoke 5/5 (normal turn / barge-in / no-self-trigger / long loop / failure fallback). Runtime playback is strictly dev-only, production/default playback remains BLOCKED, and there is no product/Unity readiness claim.

---

## 3. 执行上下文与基线/最终 / Execution context, baseline and final

执行侧:Win11 Cursor / Opus 4.8 → HIMO-KL-JOI;仓库 `/home/agent/Joi_Prototype`。初始基线 `8da1a17`(= Doc 175 覆盖核算后)。最终 HEAD `7667381`(= 本 sprint Sub-WP 4 落地后,`origin/main`);本评审在其上仅追加 docs/manifest/changelog/working-on。

Execution side: Win11 Cursor / Opus 4.8 → HIMO-KL-JOI; repo `/home/agent/Joi_Prototype`. Initial baseline `8da1a17` (= after Doc 175 coverage recalculation). Final HEAD `7667381` (= after Sub-WP 4 of this sprint, `origin/main`); this review only appends docs/manifest/changelog/working-on on top.

提交范围 / Commit range:`8da1a17 → 7667381`,四个 sprint 提交 / four sprint commits:`2a4741e`(授权 DEC-127)、`9bb5dd3`(实现计划)、`5461aef`(核心实现)、`7667381`(冒烟记录)。本评审将追加第五个提交。

---

## 4. Sub-WP 完成情况 / Sub-WP completion

| Sub-WP | WP | 产物 / Output | 提交 / Commit | 状态 / Status |
| --- | --- | --- | --- | --- |
| 1 | AUTHORIZATION-DEC | DEC-127 / `Docs/176` | `2a4741e` | DONE |
| 2 | IMPLEMENTATION-PLAN | `Docs/177` | `9bb5dd3` | DONE |
| 3 | CORE-IMPLEMENT | `src/voice/realtimeDuplexDevLoopFlag.ts` + `public/debug-console-realtime-duplex-dev-loop.js` + `public/debug.html` + 2 tests | `5461aef` | DONE（零冻结编辑 / zero frozen edits） |
| 4 | SMOKE-RECORD | `Docs/178`（5/5 PASS） | `7667381` | DONE |
| 5 | COMPLETION-REVIEW | `Docs/179`（本文 / this doc） | （本提交 / this commit） | DONE |

---

## 5. v0 是否完成 / Is v0 complete

是(dev-only)。DEC-127(Doc 176)的 v0 验收要点已满足:dev-only 全回合 TTS 播放、barge-in 停播/让出、no-self-trigger、可复现 smoke、无 product readiness 声明。

Yes (dev-only). The v0 acceptance points of DEC-127 (Doc 176) are met: dev-only full-turn TTS playback, barge-in stop/yield, no-self-trigger, reproducible smoke, and no product readiness claim.

---

## 6. 确切可用项 / What exactly works

- 正常回合:用户语音 → SenseVoice ASR final → 回合管线 → LLM 产文 → 规范 CosyVoice3 合成 → dev 客户端可播(回合 WAV 落 git-ignored `artifacts/tts-audio/`)。
- barge-in:JOI 说话期间用户插话 → `barge_in_detected` → 服务端发 `stop_playback(user_barge_in)` → dev 客户端暂停+复位 `#turnAudio` → 回合 `interrupted` → 接受下一回合。
- no-self-trigger:结构性保证(dev 客户端绝不把播放回灌 WS `audio_chunk`;smoke harness 只喂受控输入)→ 无 TTS→mic→ASR→LLM 递归;inert helper 在运行时播放未开时判 `blocked_runtime_playback`。
- 长环路:连续 5 回合稳定,精确 5 个 `turn_finished`,无失控 self-trigger、无 minimal ACK 刷屏。
- 失败回退:TTS 不可达 → 安全文本回退,回合正常完成,无崩溃。
- dev kill switch:旗标 `JOI_REALTIME_DUPLEX_DEV_LOOP_V0` 默认 off → 无 autoplay,回到现状,无需重启;所有改动加性、可 `git revert`。

- Normal turn: user speech → SenseVoice ASR final → turn pipeline → LLM text → canonical CosyVoice3 synth → dev client can play (turn WAV under git-ignored `artifacts/tts-audio/`).
- Barge-in: user interrupts while JOI speaks → `barge_in_detected` → server emits `stop_playback(user_barge_in)` → dev client pauses+resets `#turnAudio` → turn `interrupted` → next turn accepted.
- No-self-trigger: structural guarantee (dev client never feeds playback back into WS `audio_chunk`; the smoke harness feeds only controlled input) → no TTS→mic→ASR→LLM recursion; the inert helper returns `blocked_runtime_playback` when runtime playback is off.
- Long loop: 5 consecutive turns stable, exactly 5 `turn_finished`, no runaway self-trigger, no minimal-ACK spam.
- Failure fallback: TTS unreachable → safe text-only fallback, turn completes normally, no crash.
- Dev kill switch: flag `JOI_REALTIME_DUPLEX_DEV_LOOP_V0` default off → no autoplay, back to status quo, no restart; all changes additive and `git revert`-able.

---

## 7. 仍阻塞/未做项 / What remains blocked / not done

- 生产/默认运行时播放:仍 BLOCKED(刻意;需后续 product readiness DEC)。
- 现场麦克风端到端:本 v0 以预合成真实语音驱动 ASR,未做现场麦克风采集 + 浏览器连续播放 + 真实声学回授/AEC。
- micro-response 播放:v0 deferred(DEC-127 设为可选/selector-gated,非 v0 必需);未启用。
- 运行时 no-self-trigger 接线:helper 仍 inert(纯函数),未接入冻结运行时;v0 以结构性边界达成,无需接线。
- ASR 短句鲁棒性:偶有截断(调参后续)。
- Unity 桥接:未触及。

- Production/default runtime playback: still BLOCKED (deliberate; needs a later product readiness DEC).
- Live-mic end-to-end: this v0 drives ASR with pre-synthesized real speech; no live-mic capture + browser continuous playback + real acoustic feedback/AEC.
- Micro-response playback: deferred in v0 (DEC-127 sets it optional/selector-gated, not required for v0); not enabled.
- Runtime no-self-trigger wiring: the helper remains inert (pure function), not wired into the frozen runtime; v0 achieves it structurally, so no wiring is needed.
- ASR short-utterance robustness: occasional truncation (tuning later).
- Unity bridge: untouched.

---

## 8. 运行时是否仍 dev-only / Is runtime playback still dev-only

是。播放仅在 dev 旗标显式开启(`?duplexDevLoopV0=1|true` 或 `window.JOI_REALTIME_DUPLEX_DEV_LOOP_V0==="true"`)且经一次用户手势 arm 后存在;旗标 off → 无 autoplay。生产 `runtime_ready/runtime_enabled/client_visible` 未提升;无 roadshow 信号;无 registry 变更。零冻结编辑(未改 `src/orchestrator/**`/`src/duplex/**`/`src/types.ts`/`src/providers/interfaces.ts`)。

Yes. Playback exists only when the dev flag is explicitly on (`?duplexDevLoopV0=1|true` or `window.JOI_REALTIME_DUPLEX_DEV_LOOP_V0==="true"`) and after a one-time user-gesture arm; flag off → no autoplay. Production `runtime_ready/runtime_enabled/client_visible` not promoted; no roadshow signal; no registry change. Zero frozen edits (`src/orchestrator/**`/`src/duplex/**`/`src/types.ts`/`src/providers/interfaces.ts` untouched).

---

## 9. Owner 连续体验前需要什么 / Needed before Owner continuous experience

- 现场麦克风采集 + WebRTC/WS 上行帧 → 真实 duplex(非预合成驱动)。
- 浏览器连续播放 + 真实声学回授处理(AEC 或 push-to-talk / 半双工降级)。
- 端点静音/能量门限调参,降低误触发与 ASR 截断。
- 一个「dev 连续会话」页面或模式(在 Debug Console 之上)。

- Live-mic capture + WebRTC/WS uplink frames → real duplex (not pre-synth driven).
- Browser continuous playback + real acoustic feedback handling (AEC or push-to-talk / half-duplex degrade).
- Endpoint silence/energy threshold tuning to cut false triggers and ASR truncation.
- A "dev continuous session" page or mode (on top of the Debug Console).

---

## 10. Unity 前需要什么 / Needed before Unity

- 稳定的客户端音频契约(已有 `/audio/tts-audio` HTTP 路由 + `stop_playback`),在 Unity 侧实现等价播放/停播。
- avatar 口型/状态同步契约对齐(`syncAvatar` 状态已存在)。
- 运行时 no-self-trigger 在非浏览器客户端的等价保证(可能需 AEC 或硬件回授控制)。

- A stable client audio contract (the `/audio/tts-audio` HTTP route + `stop_playback` already exist), with equivalent play/stop on the Unity side.
- Alignment of the avatar lip/state sync contract (`syncAvatar` states already exist).
- An equivalent runtime no-self-trigger guarantee on a non-browser client (may need AEC or hardware feedback control).

---

## 11. Product readiness 前需要什么 / Needed before product readiness

- 一个 product runtime playback DEC,显式裁定 production 播放开启路径与门槛。
- runtime selector / cooldown 硬化(若启用 micro-response 播放)。
- 真实声学环境下的 barge-in / no-self-trigger 验证(含 AEC)。
- DEC-111 的 product gate(非仅 asset coverage)重新评估。
- 隐私/同意、延迟 SLO、失败模式、回滚演练。

- A product runtime playback DEC explicitly adjudicating the production playback enablement path and thresholds.
- Runtime selector / cooldown hardening (if micro-response playback is enabled).
- Barge-in / no-self-trigger validation under real acoustics (incl. AEC).
- Re-assessment of the DEC-111 product gate (not just asset coverage).
- Privacy/consent, latency SLO, failure modes, rollback drills.

---

## 12. 验证 / Validation

- `npm run docs:check-bilingual`:Doc 178/179 clean(仅历史 139/142/143 仍 WARN,与本 sprint 无关)。
- `Docs/DOC_MANIFEST.json`:`python3 -m json.tool` 解析通过。
- `Docs/Voice_Assets/*.json`:解析通过(未变更)。
- `git diff --check` / `--cached --check`:clean。
- `npm run after:verify`:PASS(tsc 0 错;unit 2435 通过/2 skip;无回归)。
- 禁改面 / 音频二进制守卫:本 sprint 未提交音频/模型/二进制;WAV 仍 git-ignored;Walla WEM 未触碰。

- `npm run docs:check-bilingual`: Doc 178/179 clean (only historical 139/142/143 still WARN, unrelated to this sprint).
- `Docs/DOC_MANIFEST.json`: parses via `python3 -m json.tool`.
- `Docs/Voice_Assets/*.json`: parse OK (unchanged).
- `git diff --check` / `--cached --check`: clean.
- `npm run after:verify`: PASS (tsc 0 errors; unit 2435 passed / 2 skipped; no regression).
- Forbidden-surface / audio-binary guards: this sprint committed no audio/model/binary; WAVs remain git-ignored; Walla WEM untouched.

---

## 13. 已知限制 / Known limitations

见 Doc 178 §11(输入为预合成真实语音、ASR 短句偶有截断、barge-in 在服务端 speaking 窗口注入触发、micro-response v0 关闭)。本评审不引入新限制。

See Doc 178 §11 (inputs are pre-synthesized real speech; ASR occasionally truncates short utterances; barge-in is triggered by injection in the server-side speaking window; micro-response off in v0). This review introduces no new limitations.

---

## 14. 下一步建议 WP / Next recommended WP

按优先级:Owner 连续体验硬化(现场麦克风 + 浏览器连续播放 + AEC)→ runtime selector / cooldown 硬化 → Unity 桥接 → product readiness DEC。

By priority: Owner continuous-experience hardening (live mic + browser continuous playback + AEC) → runtime selector / cooldown hardening → Unity bridge → product readiness DEC.

---

## 15. 参考 / References

- DEC-127 / `Docs/176`（授权 / authorization）
- `Docs/177`（实现计划 / implementation plan）
- `Docs/178`（冒烟记录 / smoke record）
- `Docs/175`（覆盖核算 / coverage recalculation,sprint 初始基线 / sprint initial baseline）
- 源码 / source:`src/voice/realtimeDuplexDevLoopFlag.ts`、`public/debug-console-realtime-duplex-dev-loop.js`、`public/debug.html`、`src/orchestrator/duplexOrchestrator.ts`、`src/orchestrator/turnController.ts`、`src/providers/cosyVoiceTtsProvider.ts`、`src/providers/senseVoiceAsrProvider.ts`、`src/voice/noSelfTriggerPolicyHelper.ts`
