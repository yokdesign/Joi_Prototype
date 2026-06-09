# Doc 187 — JOI 语音 Owner 连续现场 Barge-in 修复冒烟记录

# Doc 187 — JOI Voice Owner Continuous Live Barge-in Fix Smoke Record

> 文档类型：冒烟记录（dev-only;`STAGE-VOICE-OWNER-LIVE-BARGE-IN-FIX-AND-STREAMING-TTS-EVAL` 的 Sub-WP 3;docs-only;结构冒烟 + Owner 现场验证待办)。
> Document type: smoke record (dev-only; Sub-WP 3 of `STAGE-VOICE-OWNER-LIVE-BARGE-IN-FIX-AND-STREAMING-TTS-EVAL`; docs-only; structural smoke + Owner live verification pending).

---

## 1. 标题 / Title

`WP-VOICE-OWNER-CONTINUOUS-LIVE-BARGE-IN-FIX-SMOKE-RECORD`（Sub-WP 3）。对 Sub-WP 2 的现场 barge-in 修复跑结构冒烟,并准备 Owner 现场验证步骤。

`WP-VOICE-OWNER-CONTINUOUS-LIVE-BARGE-IN-FIX-SMOKE-RECORD` (Sub-WP 3). Runs a structural smoke for the Sub-WP 2 live barge-in fix and prepares the Owner live-verification steps.

---

## 2. 判定 / Verdict

**`LIVE_BARGE_IN_STRUCTURAL_PASS_OWNER_VERIFY_PENDING`**

- 结构层(Layer A):7/7 冒烟 PASS + 单测全绿(2499)。
- 现场层(Layer B):真实浏览器现场麦克风 + 真实声学 AEC + 真实 Owner 打断需 Owner 手动跑(本无头远端无法授予真实麦克风权限)。
- Structural (Layer A): 7/7 smoke PASS + full unit suite green (2499).
- Live (Layer B): a real-browser live-mic + real acoustic AEC + real Owner interruption must be run by the Owner (this headless remote cannot grant a real mic permission).

---

## 3. 执行上下文 / Execution context

- 执行侧 / Execution side：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI。
- 基线 / Baseline：`0b4e35d`(Sub-WP 2 实现后 / after Sub-WP 2)。
- 修改面 / Surfaces：`src/voice/ownerContinuousVoiceFrameHelper.ts`、`public/debug-console-owner-continuous-voice.js`、`public/debug.html`(均 DEC-128 非冻结面)。

---

## 4. 命令 / Commands

```bash
# Layer A 结构冒烟（非 Git harness）/ structural smoke (non-Git harness)
node /tmp/joi_bargein_smoke.mjs

# 单测 / unit tests
npx vitest run tests/voice/ownerContinuousVoiceFrameHelper.test.ts \
  tests/ui/debugConsoleOwnerContinuousVoice.test.ts \
  tests/ui/debugConsoleRealtimeLatency.test.ts

# 全量 / full
npm run after:verify
```

---

## 5. 环境 / 旗标 / Env / flags

- dev 主门控 / master dev gate：`?ownerContinuousVoiceV0=1`(或 `JOI_OWNER_CONTINUOUS_EXPERIENCE_V0="true"`)。
- 回放 dev loop：`?duplexDevLoopV0=1`(JOI 出声 + 现 `<audio>` 驱动 barge-in arming)。
- 延迟埋点(可选) / latency (optional)：`?realtimeLatencyV0=1`(barge-in 标记导出)。
- production/默认:播放保持 BLOCKED;micro-response 播放 OFF;无 runtime 标志。

---

## 6. 冒烟场景与结果 / Smoke scenarios & results

| # | 场景 / Scenario | 结果 / Result | 证据 / Evidence |
| --- | --- | --- | --- |
| S1 | 默认关门控 / default-off gate | PASS | `isEnabled=false` |
| S2 | 现场麦克风需 Owner 点击 + AEC 约束 / getUserMedia gesture + AEC | PASS | `aec=true`(echo/noise/autoGain/channelCount=1) |
| S3 | 正常轮次产生上行帧 / normal turn emits frames | PASS | `framesSent=3` |
| S4 | 播放期 + 静音:无自触发、无假轮次 / playback+silence no self-trigger | PASS | `stops=0 committed=false playback=true` |
| S5 | 播放期 + Owner 语音:候选+提交+停止原因 / candidate+commit+stop | PASS | `stop reason=owner_live_barge_in`,playback→false |
| S6 | barge-in 后接受新轮帧、无递归自环 / chunks accepted, single commit | PASS | `commits=1 chunksAfter=6` |
| S7 | 延迟报告含 barge-in 标记、无音频载荷 / latency marks, no audio payload | PASS | marks 含 `barge_in_candidate`/`barge_in_commit`,无 `pcm16Base64` |

合计 / Total：**7/7 PASS**;单测 2499 passed | 2 skipped;`after:verify` ALL CHECKS PASSED。
Total: **7/7 PASS**; unit suite 2499 passed | 2 skipped; `after:verify` ALL CHECKS PASSED.

---

## 7. Owner 现场验证步骤 / Owner live verification steps

1. SSH 端口转发(Owner Win11)/ port-forward：将本地端口映射到 HIMO dev server(8893)。
2. 浏览器打开 / open：`http://127.0.0.1:8893/?duplexDevLoopV0=1&ownerContinuousVoiceV0=1&realtimeLatencyV0=1`。
3. 硬刷新 / hard refresh：Ctrl+F5(确保加载新 `debug-console-owner-continuous-voice.js` 与 `debug.html`)。
4. 戴耳机 / use headphones(最小化声学回授;浏览器 AEC 为尽力而为)。
5. 点击 Start mic(Owner v0),选 Continuous(gated)模式,授予麦克风权限。
6. 说一句让 JOI 回应 → JOI 开始播放。
7. 在 JOI 播放中**继续说话**(打断)→ 预期:本地 `<audio>` 立即停止,状态显示 `barge-in✓`,你的新话成为下一轮。
8. 点击「Export latency report」导出 JSON,检查 `barge_in_candidate`/`barge_in_commit`/`playback_start`/`playback_end` 标记与无音频载荷。

---

## 8. 预期 Owner 硬刷新要点 / Expected Owner hard-refresh notes

- 必须硬刷新,否则浏览器可能缓存旧客户端模块,barge-in 不生效。
- Hard refresh is required, otherwise the browser may cache the old client module and barge-in won't take effect.
- 若 Start mic 卡片不显示:确认 URL 含 `?ownerContinuousVoiceV0=1` 且已硬刷新。
- If the Start mic card is hidden: confirm the URL has `?ownerContinuousVoiceV0=1` and you hard-refreshed.

---

## 9. 已知限制 / Known limitations

- 浏览器 AEC 为尽力而为,非产品级:回授强或不戴耳机时,JOI 自声可能被误判为 Owner 语音(去抖 3 帧降低但不消除)。
- Browser AEC is best-effort, not product-grade: with strong bleed or no headphones, JOI's own voice may be mis-detected as Owner speech (the 3-frame debounce reduces but does not eliminate this).
- 能量阈值固定(默认 600);极轻声打断可能不过门。自适应阈值属未来工作。
- The energy threshold is fixed (default 600); a very soft interruption may not pass. Adaptive threshold is future work.
- 浏览器↔HIMO 网络与 VAD 终止等待属 Owner 侧,未在结构冒烟覆盖。
- Browser↔HIMO network and VAD finalization wait are Owner-side and not covered by the structural smoke.

---

## 10. 现场验证是否仍待办 / Is live Owner verification still pending

- 是。结构层已证明 barge-in 逻辑、停止原因、下一轮接受、无递归自环、无音频载荷;真实声学打断仍需 Owner 手动确认,完成后可升级 `LIVE_BARGE_IN_PASS_OWNER_VERIFIED`。
- Yes. The structural layer proves the barge-in logic, stop reason, next-turn acceptance, no self-loop, and no audio payload; a real acoustic interruption still needs Owner confirmation, after which it can be upgraded to `LIVE_BARGE_IN_PASS_OWNER_VERIFIED`.

---

## 11. 红线 / Redlines

- docs-only 记录;不改代码(本 WP);不实现流式/句级 TTS;不启用 production 播放;不设 `runtime_ready`/`runtime_enabled`/`client_visible`;不开 micro-response 播放;不动 registry;不提交音频/二进制(harness 仅在 `/tmp`);不触 Walla WEM;不编辑 Google Drive 镜像。
- Docs-only record; no code change (this WP); no streaming/sentence-level TTS; no production playback; no runtime flags; no micro-response playback; no registry mutation; no audio/binary committed (harness lives under `/tmp`); Walla WEM untouched; Google Drive mirror not edited.

---

## 12. 参考 / References

- `Docs/186`(修复计划)、`Docs/185`(延迟分解)、`Docs/184`(Owner 现场判定)、`Docs/182`(连续体验冒烟)。
- DEC-128、DEC-127、DEC-115、DEC-119。
- 提交 / Commits：`181cd09`(计划)、`0b4e35d`(实现)、本记录(Doc 187)。
- harness：`/tmp/joi_bargein_smoke.mjs`(未入库 / not committed)。
