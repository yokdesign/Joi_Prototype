# Doc 190 — JOI 语音 Owner 连续现场 Barge-in 修复·追认 DEC

# Doc 190 — JOI Voice Owner Continuous Live Barge-in Fix · Ratification DEC

> 文档类型：追认治理裁定（dev-only;`WP-VOICE-OWNER-CONTINUOUS-LIVE-BARGE-IN-FIX-RATIFICATION-DEC`;docs-only;追认已落地的 `0b4e35d`,不改代码)。
> Document type: ratification governance decision (dev-only; `WP-VOICE-OWNER-CONTINUOUS-LIVE-BARGE-IN-FIX-RATIFICATION-DEC`; docs-only; ratifies the already-landed `0b4e35d`, changes no code).

---

## 1. 标题 / Title

`WP-VOICE-OWNER-CONTINUOUS-LIVE-BARGE-IN-FIX-RATIFICATION-DEC`（DEC-130）。对已落地的现场 barge-in 修复 `0b4e35d` 做事后治理追认:判定它是否落在 DEC-128 的 dev-only / no-self-trigger / runtime-blocked 边界内,并澄清 no-self-trigger 语义。

`WP-VOICE-OWNER-CONTINUOUS-LIVE-BARGE-IN-FIX-RATIFICATION-DEC` (DEC-130). A retroactive governance ratification of the already-landed live barge-in fix `0b4e35d`: adjudicates whether it stays within DEC-128's dev-only / no-self-trigger / runtime-blocked boundaries, and clarifies the no-self-trigger semantics.

本 DEC 为治理闭环;实现已先行落地,本 DEC 不是事前授权。
This DEC closes the governance loop; the implementation landed first, so this is not a pre-authorization.

---

## 2. 最终判定 / Final verdict

**`RATIFIED_WITHIN_DEC_128_BOUNDARY_OWNER_LIVE_VERIFY_PENDING`**

- `0b4e35d` 落在 DEC-128 授权边界内:仅改非冻结 dev 表面、保留 AEC、保留静音抑制、去抖提交、无自环、无冻结/WS/provider/registry/runtime 改动、production 播放仍阻塞。
- 唯一未决项是 Owner 现场声学验证(非合规问题,属就绪项),与 `Docs/187`/`189` 判定一致。
- `0b4e35d` stays within DEC-128's authorized boundary: it touches only non-frozen dev surfaces, retains AEC, retains silence suppression, debounces the commit, has no self-loop, makes no frozen/WS/provider/registry/runtime change, and keeps production playback blocked.
- The only open item is the Owner live acoustic verification (a readiness item, not a compliance issue), consistent with `Docs/187`/`189`.

---

## 3. 执行上下文 / Execution context

- 执行侧 / Execution side：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI（同一 Owner 跨 Opus 账号的同阶段工作）。
- 仓库 / Repo：`/home/agent/Joi_Prototype`。
- 追认对象 / Subject：commit `0b4e35d`「fix(voice): keep owner live barge-in active during playback」。
- 关联文档 / Related：`Docs/186`(计划)、`Docs/187`(冒烟)、`Docs/189`(阶段评审)、`Docs/180`/DEC-128(原授权)。

---

## 4. 基线 / Baseline

- 追认基线 / Ratification baseline：`0517b82`（= origin/main,`STAGE-VOICE-OWNER-LIVE-BARGE-IN-FIX-AND-STREAMING-TTS-EVAL` 收尾后）。
- 被追认实现 / Ratified implementation：`0b4e35d`(Sub-WP 2 of 上一阶段)。
- 本 DEC 改动范围 / This DEC's scope：`DECISION_LOG.md` + `Docs/190_*` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`。

---

## 5. 范围 / Scope

- docs-only 追认;不改 `src/**`/`tests/**`/`public/**`/registry/契约/冻结路径;不实现任何新代码。
- docs-only ratification; changes no `src/**`/`tests/**`/`public/**`/registry/contract/frozen path; implements no new code.
- 不重做实现、不回滚 `0b4e35d`;仅做合规裁定与语义澄清。
- Does not re-implement or revert `0b4e35d`; only adjudicates compliance and clarifies semantics.

---

## 6. 被追认改动摘要与问题 / Subject of ratification & Problem

`0b4e35d` 根因与修复 / root cause & fix（详见 `Docs/186`/CHANGELOG）：

- 根因:JOI 真实回放是 `turn_finished` 后客户端 `<audio>` 自动播放,而 `playbackActive` 此前仅由服务端 `state_changed→"speaking"`(此时已结束)驱动 → 播放期 Owner 语音从不被当作 barge-in,本地 `<audio>` 不会停。
- Root cause: JOI's real playback is the client `<audio>` auto-played after `turn_finished`, but `playbackActive` was previously driven only by the server `state_changed→"speaking"` (already ended by then) → Owner speech during playback was never treated as barge-in and the local `<audio>` never stopped.
- 修复:新增纯 `evaluateLiveBargeIn`(`src/voice/ownerContinuousVoiceFrameHelper.ts`,去抖 3 帧≈60ms,播放期不静音、仅抑制静音/回授);客户端镜像 + 在 `<audio>` play/ended/pause 事件驱动 `setPlaybackActive` + commit 停本地播放(reason `owner_live_barge_in`)+ `onBargeIn` 回调 + 接受下一轮帧;`debug.html` 接线。
- Fix: a pure `evaluateLiveBargeIn` (debounced 3 frames ≈60ms; never mutes during playback, only suppresses silence/bleed); the client mirrors it, drives `setPlaybackActive` from `<audio>` play/ended/pause events, stops local playback on commit (reason `owner_live_barge_in`), invokes an `onBargeIn` callback, and accepts next-turn frames; `debug.html` wiring.
- 改动文件 / files changed：`src/voice/ownerContinuousVoiceFrameHelper.ts`、`public/debug-console-owner-continuous-voice.js`、`public/debug.html`、`tests/voice/ownerContinuousVoiceFrameHelper.test.ts`、`tests/ui/debugConsoleOwnerContinuousVoice.test.ts`、`CHANGELOG.md`、`WORKING_ON.md`(全程 2499 单测通过)。

- Problem（治理问题）/ Problem (governance gap)：`0b4e35d` 先于授权落地,且触及 DEC-128 no-self-trigger 不变量,产生治理缺口——需事后裁定其是否越界,而非默认放行。
- Problem (governance gap): `0b4e35d` landed before authorization and touches DEC-128's no-self-trigger invariant, creating a governance gap — its in-/out-of-bounds status must be adjudicated retroactively, not waved through.

---

## 6b. 选项 / Options

- Option A(拒绝)=回滚 `0b4e35d` 后另起事前授权 DEC(成本高、无合规必要)。
- Option B(拒绝)=不补 DEC,留治理缺口。
- Option C(采纳)=追认 `0b4e35d` 符合 DEC-128 边界 + 澄清 no-self-trigger 语义与客户端停止路径,Owner 现场验证留作就绪项。
- Option D(拒绝)=借此放宽默认门限或授权流式 TTS(应另起 DEC)。
- Options: A (rejected) revert then pre-authorize; B (rejected) leave the gap; C (adopted) ratify within DEC-128 + clarify semantics; D (rejected) relax threshold / authorize streaming TTS (separate DEC).

---

## 7. DEC-128 边界合规核对 / DEC-128 boundary compliance checklist

| DEC-128 边界 / Boundary | `0b4e35d` 表现 / Behavior | 合规 / Compliant |
| --- | --- | --- |
| (1) dev-only,旗标 + Owner 手势,production/默认 BLOCKED | 仅 `?ownerContinuousVoiceV0=1`/`JOI_OWNER_CONTINUOUS_EXPERIENCE_V0`,Owner 点击;production 播放阻塞 | ✅ |
| (3) 强制 AEC 约束并记录,声明尽力非产品级 | 保留 `echoCancellation/noiseSuppression/autoGainControl/channelCount=1` | ✅ |
| (8) no-self-trigger:播放期抑制本地输入(记录)、绝不回灌 `audio_chunk`、helper 纯 inert | 播放期保留采集,仅抑制静音/回授;不回灌播放音频;commit 单次无自环;helper 纯函数不接冻结运行时 | ✅（见 §8 澄清） |
| (9) barge-in:播放期现场说话 → 停播放/新回合;服务端事件不可得则客户端 stop + 记录限制 | 由客户端 `<audio>` 事件驱动停本地播放(`owner_live_barge_in`)+ 接受下一轮;属 DEC-128(9) 客户端 stop 兜底 | ✅（见 §9 澄清） |
| (10) 仅触非冻结表面(`public/*`、新 `src/voice/*` 纯、`tests/**`) | 仅改上述 dev 表面;零冻结编辑、无 WS schema/provider 接口改动 | ✅ |
| (11) 可复现 smoke;不提交音频/二进制;不置 runtime 标志;不声明产品/Unity 就绪 | `Docs/187` 7/7 结构冒烟;无音频/二进制;runtime 标志未提升;未声明产品就绪 | ✅ |
| registry / micro-response 播放 | registry 未变;micro-response 播放仍 off | ✅ |

---

## 8. no-self-trigger 语义澄清 / No-self-trigger semantics clarification

- 裁定:**no-self-trigger 不等于「播放期完全压制麦克风输入」**。DEC-128(8) 的本意是「抑制本地输入**除非检测到现场语音**」+「绝不把播放音频回灌 `audio_chunk`/麦克风」。
- Adjudication: **no-self-trigger does NOT mean "fully mute the mic during playback"**. DEC-128(8)'s intent is "suppress local input **unless live speech is detected**" + "never feed playback audio back into `audio_chunk`/the mic".
- `0b4e35d` 正体现该本意:播放期保留监听通道,仅抑制静音/回授帧,检测到持续 Owner 语音(去抖)才提交 barge-in;从不回灌播放音频;单次 commit 防自环。
- `0b4e35d` embodies exactly this: it keeps the listening channel during playback, suppresses only silence/bleed frames, commits a barge-in only on sustained Owner speech (debounced), never re-feeds playback audio, and uses a single commit to prevent self-loops.
- 故该修复与 DEC-128(8) 一致,本 DEC 据此正式确认该语义。
- The fix is therefore consistent with DEC-128(8); this DEC formally affirms that semantics.

---

## 9. barge-in 停止路径澄清 / Barge-in stop path clarification

- DEC-128(9) 设想「服务端 `stop_playback` 驱动停播放」,但真实回放发生在 `turn_finished` 之后的客户端 `<audio>`,此时服务端已离开 speaking 态、不会再发 `stop_playback`。
- DEC-128(9) envisioned the server `stop_playback` driving the stop, but real playback happens in the client `<audio>` AFTER `turn_finished`, by which time the server has left the speaking state and emits no further `stop_playback`.
- `0b4e35d` 因此改由客户端 `<audio>` 事件 + 本地 commit 停播放——这恰落在 DEC-128(9)「服务端事件不可得则客户端 stop + 记录限制」的兜底分支内,且 `Docs/186`/`187` 已记录该限制。
- `0b4e35d` therefore stops via the client `<audio>` events + a local commit — which falls squarely within DEC-128(9)'s documented "if the server event is unavailable, the client does stop + logs the limitation" fallback, recorded in `Docs/186`/`187`.
- 未改服务端 `stop_playback`/`turnController`/`DuplexOrchestrator`/WS schema,冻结边界保持。
- No server `stop_playback`/`turnController`/`DuplexOrchestrator`/WS schema change; the frozen boundary holds.

---

## 10. 未决项 / Outstanding

- Owner 现场声学验证 / Owner live acoustic verification：**待办**。URL `http://127.0.0.1:8893/?duplexDevLoopV0=1&ownerContinuousVoiceV0=1&realtimeLatencyV0=1`,戴耳机,Continuous 模式,播放中打断,导出 latency report 核对 `barge_in_candidate`/`barge_in_commit`/`playback_start`/`playback_end`。
- 通过后 / on pass：可将 `Docs/187`/`189` 升级 `LIVE_BARGE_IN_PASS_OWNER_VERIFIED`;这是就绪项,不影响本 DEC 的合规追认。
- This is a readiness item and does not affect this DEC's compliance ratification.

---

## 11. 裁定 / Decision (Adjudications)

1. `0b4e35d` 追认为**符合 DEC-128 边界**(dev-only / no-self-trigger / runtime-blocked),无需回滚。
2. 正式确认 no-self-trigger ≠ 播放期完全静音(§8)。
3. 确认客户端 `<audio>` 驱动的 barge-in 停止属 DEC-128(9) 兜底(§9)。
4. 不放宽任何其它边界;冻结路径 / WS schema / provider 接口 / registry / runtime 标志保持不变。
5. 后续若要 Owner 现场验证后再启用更激进策略(如降低门限默认、流式 TTS),须另起 DEC(参 DEC-129 Option G/B)。

1. Ratify `0b4e35d` as **compliant with DEC-128** (dev-only / no-self-trigger / runtime-blocked); no revert needed.
2. Formally affirm no-self-trigger ≠ full mute during playback (§8).
3. Confirm the client `<audio>`-driven barge-in stop is within DEC-128(9)'s fallback (§9).
4. Relax no other boundary; frozen path / WS schema / provider interface / registry / runtime flags stay unchanged.
5. Any future, more aggressive strategy after Owner live verification (e.g. lowering the default threshold, streaming TTS) requires a separate DEC (cf. DEC-129 Option G/B).

---

## 12. 红线 / Redlines

- docs-only 追认 DEC;不实现代码;不改 `src/**`/`tests/**`/`public/**`;不改冻结 `src/orchestrator/**`/`src/duplex/**`/`src/types.ts`/`src/providers/interfaces.ts`;不改 WS schema;不启用 production/默认播放;不开 micro-response 播放;不置 `runtime_ready`/`runtime_enabled`/`client_visible`;不动 registry/`Docs/Voice_Assets/**`;不提交音频/模型/二进制;不触 Walla WEM;不改 Google Drive 镜像;不发 roadshow 信号;不改 DEC-105/111/115/119/127/128/129 边界。
- docs-only ratification DEC; implements no code; changes no `src/**`/`tests/**`/`public/**`; changes no frozen path; changes no WS schema; enables no production/default playback; enables no micro-response playback; sets no `runtime_ready`/`runtime_enabled`/`client_visible`; mutates no registry/`Docs/Voice_Assets/**`; commits no audio/model/binary; Walla WEM untouched; Google Drive mirror not edited; emits no roadshow signal; changes no DEC-105/111/115/119/127/128/129 boundary.

---

## 13. 非声明 / Non-claims

- 未重新实现或回滚 `0b4e35d`;未声明 barge-in 已 Owner 现场验证;未声明产品/Unity 就绪;未声明浏览器 AEC 为产品级保证;未放宽默认门限;未授权流式 TTS;不预占除 DEC-130 外的编号。DEC 不是实现。
- Did not re-implement or revert `0b4e35d`; claims no Owner-verified live barge-in; claims no product/Unity readiness; claims no product-grade browser AEC; relaxed no default threshold; authorized no streaming TTS; reserves no number beyond DEC-130. A DEC is not an implementation.

---

## 14. 验收标准 / Acceptance Criteria

- DEC-130 + `Docs/190`(bilingual 中文先行)落地,baseline `0517b82`,追认对象 `0b4e35d`。
- 采纳 Option C、拒 A/B/D;DEC-128 七项边界核对齐备;no-self-trigger 语义(§8)+ 客户端停止路径(§9)澄清写明。
- `docs:check-bilingual`(Doc 190 干净)、manifest parse、`git diff --check`、`after:verify`(2499 测试)全绿;audio/binary guard clean;registry 未触;Walla WEM 未触。
- DEC-130 + `Docs/190` (bilingual Chinese-first) land on `0517b82`, ratifying `0b4e35d`; Option C adopted, A/B/D rejected; the seven DEC-128 boundary checks + the §8/§9 clarifications present; `docs:check-bilingual` (Doc 190 clean), manifest parse, `git diff --check`, `after:verify` (2499 tests) all green; audio/binary guard clean; registry and Walla WEM untouched.

---

## 15. 参考 / References

- `Docs/186`(barge-in 修复计划)、`Docs/187`(冒烟)、`Docs/189`(阶段评审)、`Docs/180`(DEC-128 授权)、`Docs/185`(延迟分解)、`Docs/184`(Owner 现场判定)。
- DEC-128（原授权）、DEC-129（流式 TTS 评估）、DEC-127、DEC-119、DEC-115。
- 追认对象 commit / ratified commit：`0b4e35d`;实现细节亦见 `src/voice/ownerContinuousVoiceFrameHelper.ts` 的 `evaluateLiveBargeIn`。
