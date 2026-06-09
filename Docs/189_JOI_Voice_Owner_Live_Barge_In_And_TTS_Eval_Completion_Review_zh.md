# Doc 189 — JOI 语音 Owner 现场 Barge-in 修复与 TTS 评估·阶段完成评审

# Doc 189 — JOI Voice Owner Live Barge-in Fix & TTS Evaluation · Stage Completion Review

> 文档类型：阶段完成评审（dev-only;`STAGE-VOICE-OWNER-LIVE-BARGE-IN-FIX-AND-STREAMING-TTS-EVAL` 的 Sub-WP 5;docs-only)。
> Document type: stage completion review (dev-only; Sub-WP 5 of `STAGE-VOICE-OWNER-LIVE-BARGE-IN-FIX-AND-STREAMING-TTS-EVAL`; docs-only).

---

## 1. 标题 / Title

`WP-VOICE-OWNER-LIVE-BARGE-IN-AND-TTS-EVAL-COMPLETION-REVIEW`（Sub-WP 5）。汇总本阶段 Track A(现场 barge-in 修复)与 Track B(流式 TTS 评估 DEC)的交付与裁定。

`WP-VOICE-OWNER-LIVE-BARGE-IN-AND-TTS-EVAL-COMPLETION-REVIEW` (Sub-WP 5). Summarizes this stage's Track A (live barge-in fix) and Track B (streaming TTS evaluation DEC) deliverables and verdict.

---

## 2. 最终判定 / Final verdict

**`LIVE_BARGE_IN_STRUCTURAL_PASS_OWNER_VERIFY_PENDING`**

- 现场 barge-in 结构修复已实现并通过结构冒烟(7/7)+ 单测(2499);真实浏览器声学打断仍待 Owner 现场验证。
- The live barge-in structural fix is implemented and passes structural smoke (7/7) + unit tests (2499); a real-browser acoustic interruption still needs Owner live verification.

候选判定对照 / Candidate verdicts considered：

| 判定 / Verdict | 是否选中 / Selected | 理由 / Reason |
| --- | --- | --- |
| `LIVE_BARGE_IN_STRUCTURAL_PASS_OWNER_VERIFY_PENDING` | ✅ | 结构修复+冒烟通过,Owner 现场未验 |
| `LIVE_BARGE_IN_PASS_OWNER_VERIFIED` | ✗ | Owner 现场尚未确认 |
| `PARTIAL_BARGE_IN_DETECTED_PLAYBACK_STOP_ONLY` | ✗ | 不止停播放:已含下一轮接受 + 无自环 |
| `BLOCKED_CLIENT_CAPTURE` | ✗ | 客户端采集路径正常 |
| `BLOCKED_SERVER_CONTRACT` | ✗ | 无需改服务端契约/WS schema |

---

## 3. 阶段子-WP 汇总 / Sub-WP summary

| Sub-WP | 交付 / Deliverable | commit |
| --- | --- | --- |
| 1 计划 / plan | `Docs/186` barge-in 修复计划 | `181cd09` |
| 2 实现 / implement | `evaluateLiveBargeIn` + 客户端现场 barge-in + 测试 | `0b4e35d` |
| 3 冒烟 / smoke | `Docs/187` 7/7 结构冒烟 | `91e0005` |
| 4 评估 DEC / eval | `Docs/188` + DEC-129 流式 TTS 评估 | `6a31dc3` |
| 5 评审 / review | 本 `Docs/189` | (本提交) |

- 基线 initial：`d26843a` → final HEAD：本提交(`Docs/189`)= origin/main。
- Baseline initial `d26843a` → final HEAD this commit = origin/main.

---

## 4. 现场 barge-in / Live barge-in

- 先前 Owner 失败已记录 / previous Owner failure recorded：是(`Docs/184`)。
- 结构修复 / structural fix：是。根因(`Docs/186`)——真实回放是 `turn_finished` 后客户端 `<audio>` 播放,而 `playbackActive` 仅由服务端 speaking 驱动 → 修复改由 `<audio>` play/ended 驱动 + commit 停本地播放。
- 播放期监听 / playback active listening：是。播放期保持采集,`evaluateLiveBargeIn` 用原始能量检测,从不静音麦克风。
- 静音抑制 / silence suppression：是。播放期低能量/回授帧 suppressed,不产生假轮次。
- Owner 语音候选 / owner speech candidate：是。首个达阈帧记 `barge_in_candidate`,连续 3 帧(~60ms)去抖后 commit。
- 播放停止原因 / playback stop reason：`owner_live_barge_in`。
- barge-in 后接受新轮帧 / chunks accepted after barge-in：是(`chunks_sent_after_barge_in`)。
- no-self-trigger：是。不把播放音频喂入 `audio_chunk`;只压静音/回授;无递归自环(单次 commit)。
- Owner 现场验证 / Owner live verification：**待办**(见 `Docs/187` §7 步骤)。

---

## 5. 延迟 / TTS / Latency / TTS

- 当前主导瓶颈 / current dominant bottleneck：TTS(CosyVoice3),服务端时延 ~69%(`Docs/185`)。
- 流式 TTS 是否实现 / streaming TTS implemented：否(本阶段仅评估)。
- 选定/推荐策略 / selected / recommended strategy：前置门 Option G(等 Owner 现场验证 barge-in)+ 推荐未来 Option B(首句/短句分段 TTS),**未授权实现**(DEC-129/`Docs/188`)。
- 目标时延 / target latency：TTFA ≤ 2s(Option B)。
- 下一必需 WP / next required WP:见 §8。

---

## 6. 延迟埋点是否仍工作 / Latency instrumentation still working

- 是。`?realtimeLatencyV0=1` 仍 dev-gated 默认关;barge-in 标记(`barge_in_candidate`/`barge_in_commit`)+ 回放标记(`playback_start`/`playback_end`)导出正常,无音频载荷(冒烟 S7 PASS)。
- Yes. `?realtimeLatencyV0=1` stays dev-gated default-off; barge-in + playback marks export correctly with no audio payload (smoke S7 PASS).

---

## 7. 运行时安全 / Runtime safety

| 项 / Item | 状态 / State |
| --- | --- |
| production/默认播放 / production/default playback | BLOCKED(dev-gate only) |
| `runtime_ready`/`runtime_enabled`/`client_visible` | 未提升 / not promoted |
| micro-response 播放 / micro-response playback | OFF |
| registry 变更 / registry mutation | 无 / none |
| 音频/模型/二进制 / audio/model/binary | 未提交 / none committed |
| Walla WEM | 未触碰 / untouched |
| 冻结路径/WS schema/provider 接口 / frozen path / WS schema / provider | 未改 / unchanged |

---

## 8. 下一步 Owner 行动与 WP / Next Owner action & WP

**Owner 现场验证步骤 / Owner live verification**：

- 硬刷新 URL / hard refresh URL：`http://127.0.0.1:8893/?duplexDevLoopV0=1&ownerContinuousVoiceV0=1&realtimeLatencyV0=1`。
- flags：`duplexDevLoopV0=1` + `ownerContinuousVoiceV0=1` + `realtimeLatencyV0=1`。
- 现场测试步骤 / live test steps：戴耳机 → Start mic → Continuous 模式 → 说话让 JOI 回应 → JOI 播放中继续说话(打断)→ 预期本地 `<audio>` 立即停止、状态 `barge-in✓`、新话成下一轮。
- 导出日志 / export logs：点「Export latency report」,检查 `barge_in_candidate`/`barge_in_commit`/`playback_start`/`playback_end`、无音频载荷。

**下一推荐 WP / next recommended WP**：

1. 通过 → 升级 `LIVE_BARGE_IN_PASS_OWNER_VERIFIED`(回写 `Docs/187`/`189`)。
2. 若 Owner 授权流式 TTS:`WP-VOICE-REALTIME-DUPLEX-SEGMENTED-TTS-IMPLEMENTATION-PLAN`(docs-only 计划,落 DEC-129 Option B)。
3. 再:`...-CORE-IMPLEMENT`(仅非冻结面)+ smoke + 评审。

---

## 9. 验证 / Validation

- `docs:check-bilingual`:Doc 186/187/188/189 干净(历史 139/142/143 既存 WARN,非本阶段)。
- manifest parse / registry parse / `git diff --check` / `after:verify`(build 零错 + 2499 测试)/ 全绿。
- runtime flag guard / audio-model-binary guard / Walla WEM guard:clean。

---

## 10. 红线 / Redlines

- docs-only 评审;不改代码(本 WP);不实现流式/句级 TTS;不启用 production 播放;不设 runtime 标志;不开 micro-response 播放;不动 registry;不提交音频/二进制;不触 Walla WEM;不编辑 Google Drive 镜像。
- Docs-only review; no code change (this WP); no streaming/sentence-level TTS; no production playback; no runtime flags; no micro-response playback; no registry mutation; no audio/binary committed; Walla WEM untouched; Google Drive mirror not edited.

---

## 11. 参考 / References

- `Docs/186`(计划)、`Docs/187`(冒烟)、`Docs/188`(流式 TTS 评估 DEC-129)、`Docs/185`(延迟分解)、`Docs/184`(Owner 现场判定)。
- DEC-129、DEC-128、DEC-127、DEC-119、DEC-115。
- commits：`181cd09`、`0b4e35d`、`91e0005`、`6a31dc3`、本提交。
