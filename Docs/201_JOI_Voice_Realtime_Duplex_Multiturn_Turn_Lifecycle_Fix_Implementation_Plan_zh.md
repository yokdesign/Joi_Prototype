# Doc 201 — JOI 语音实时双工·多轮 turn 生命周期修复·实现计划

# Doc 201 — JOI Voice Realtime Duplex · Multiturn Turn-Lifecycle Fix · Implementation Plan

> 文档类型：docs-only 实现计划（`WP-VOICE-REALTIME-DUPLEX-MULTITURN-TURN-LIFECYCLE-FIX-IMPLEMENT` 的事前计划;依 DEC-131(Doc 200)§9.2 门:**本计划获 Owner 批准前不动任何代码**）。
> Document type: docs-only implementation plan (pre-plan for the implement WP per the DEC-131 gate: NO code moves before the Owner approves this plan).

---

## 1. 标题与判定 / Title & verdict

**判定 / Verdict：`LIFECYCLE_FIX_PLAN_READY_OWNER_APPROVAL_PENDING`。**

本计划把 DEC-131(Doc 200 §4)的九条裁定规则逐条映射到具体文件与函数,给出实现顺序、测试计划、kill switch 与验收标准。优先级按 2026-06-11 02:04–02:15 双轮复测结果调整:下行滞后已在消费端节流(Doc 199)后**两轮全部消失**(逐 turn ≈0–3s,无增长),故缺陷 2(EventBus listener 泄漏)降级为卫生项;缺陷 3(碎片化+服务端 min-content gate)与缺陷 1(turn 生命周期)为主修对象。

This plan maps the nine DEC-131 rules to concrete files/functions with an implementation order, test plan, kill switch and acceptance criteria. Priorities follow the 2026-06-11 two-round retest: the downlink lag vanished in BOTH rounds after the Doc 199 consumer throttle (≈0–3s per turn, no growth), so defect 2 (listener leak) is demoted to hygiene; defect 3 (fragmentation + missing server min-content gate) and defect 1 (turn lifecycle) are the primary repairs.

---

## 2. 基线与分流结果 / Baseline & triage outcome

- 基线 / baseline:`b3dee67`(= push 后 `origin/main`;Doc 199 实现 + Doc 200 DEC-131 之后)。
- 双轮复测(session `debug-wh434v` full render / `debug-a7gomy` low-render):服务端 TTS 落盘时刻 vs 客户端 `turn_finished` 到达逐 turn 对齐,滞后 ≈0–3s 恒定;9/9 与 8/9 送达——**滞后角度不再急迫**。
- 但缺陷 1 又添两例新证据:round 1 中 turn `a20364c3`(02:06:35 合成完毕,客户端从未收到 `turn_finished`)与 turn `51df128b`(**停麦 4 分钟后** 02:11:12 在旧会话凭空合成的孤儿 turn)。
- 缺陷 3 每轮仍发生:`min_content_suppressed` 客户端事件 2+2 次(静音段被 SenseVoice 转写为「。」,功能探活已直接复现),服务端对这些碎片照跑 LLM+TTS。

Baseline `b3dee67`. The two-round retest cleared the lag urgency; defect 1 gained two fresh exhibits (turn `a20364c3` synthesized but never delivered; orphan turn `51df128b` synthesized 4 minutes AFTER mic stop), and defect 3 still fires every round (silence transcribed as `。` — reproduced directly by a functional probe — with full LLM+TTS runs on fragments).

---

## 3. 规则→文件→改动映射 / Rule → file → change mapping

依 DEC-131 §5 允许清单;实际文件路径以仓库为准已逐一核对(`duplexOrchestrator.ts` 等同时存在于 `src/orchestrator/` 与 `src/duplex/` 的以下列为准)。

| DEC-131 §4 规则 / Rule | 文件 / File | 改动点 / Change point |
| --- | --- | --- |
| (8) 服务端 min-content gate | `src/orchestrator/duplexOrchestrator.ts` | `handleTurnActions` 的 `case "transcript_final"`(L646 附近):在 `void this.runAssistantTurn(...)` 之前判定 trim 后为空/纯标点/单非词汇填充词 → 跳过 LLM+TTS,turn 以 `completed` + `min_content_suppressed` 事件收束;填充词表与客户端 `OWNER_CONTINUOUS_VOICE_MIN_CONTENT_FILLERS` 同表(常量复制,不 import public) |
| (9) 中文断句有界调参 | `src/config/phase1.ts`(`PHASE1_PRESETS`) | dev/pilot preset `vad.silenceMsToEnd` 550 → 起点 900(授权区间 [700,1200]);联动校验 `shortPauseMaxMs(680) < silenceMsToEnd < longPauseMinMs(1400)` 保持成立;production preset 不动 |
| (2) 抢占即收束 | `src/orchestrator/duplexOrchestrator.ts` | `speaking → listening (speech_detected)` 两处迁移点(L611/L627 附近):迁移前若存在 speaking/active 旧 turn,先走与 `handleInterrupt`(L1265)一致的收束(`turn_finished status=interrupted` + recovery context),再激活新 turn |
| (1) 单活跃 turn 不变量 + (4) 残留收割 | `src/orchestrator/turnController.ts` + `duplexOrchestrator.ts` | 新 turn 激活入口处强制收束一切残留 active turn(标 `superseded`);新增 max-turn-lifetime reaper(建议 90s,实现时定;到期强制 finalize `interrupted, reason=max_lifetime`)——直接消灭 `168f0655`/`51df128b` 类孤儿 |
| (3) 迟到 interrupt_commit 幂等化 | `src/duplex/stateMachine.ts`(L20 throw 点)+ `src/duplex/interruptionManager.ts` + transitions 表 | commit 到达时目标 turn 已离开 speaking/已终态 → no-op + `interrupt_commit_ignored{reason}` 普通事件;不 throw `invalid_transition`、不二次 finish |
| (6) interrupted 不再播放 | `src/duplex/responsePipeline.ts` + `duplexOrchestrator.ts` | `streamSpeak` 前与 TTS 回调内的 `isActiveTurn` 检查覆盖规则 2 的抢占路径(被抢占即非 active → 取消/跳过合成;`a20364c3`/`168f0655` 类 wav 不再产生) |
| (5) interrupted 写 memory | （无改动 / no change） | 保留现行为;仅在测试中固化断言 |
| (7) listener 清理 + session 过滤 + seq 仅实际发送 | `src/orchestrator/duplexOrchestrator.ts`(构造器 L320 + 新 `dispose()`)+ `src/websocket/server.ts`(`ws.on("close")` L268 附近) | `dispose()` off 掉 envelope listener;close 钩子调用;listener 内先按本连接 session 过滤再 `nextSeq`(seq 不因 dead/异 session listener 膨胀) |

---

## 4. 实现顺序 / Implementation order

1. **Phase 1 — 缺陷 3(最高现场收益,改动面最小)**:规则 8 min-content gate + 规则 9 断句调参。预期直接效果:静音「。」碎片不再触发 LLM+TTS;中文长句不再被 550ms 切碎。
2. **Phase 2 — 缺陷 1(正确性)**:规则 2 抢占收束 → 规则 3 幂等化 → 规则 1+4 不变量与 reaper → 规则 6 TTS 取消。预期直接效果:无悬挂 active turn、无 `invalid_transition`、无孤儿 wav。
3. **Phase 3 — 缺陷 2(卫生项)**:规则 7 dispose + session 过滤 + seq 修正。预期直接效果:刷新 N 次 listener 数恒定、seq 与真实事件一致、`MaxListenersExceededWarning` 消失。

三个 phase 在**同一个 implement WP**内按序落地,每个 phase 单独 commit,便于逐段回退。

Three phases land inside ONE implement WP in order (min-content gate + endpointing tuning first; lifecycle correctness second; listener hygiene third), one commit per phase for independent rollback.

---

## 5. 测试计划 / Test plan

- **规则 8**:空/「。」/「嗯。」跳过 LLM+TTS 且 turn 以 `min_content_suppressed` 收束;`在吗`/`等一下`/`继续`/`讲故事`/`好`/`停`不被抑制(与 DEC-128 客户端 gate 用例对齐)。
- **规则 9**:preset 序断言(`shortPauseMax < silenceMsToEnd < longPauseMin`);production preset 数值不变断言。
- **规则 2**:speaking 中注入新语音 → 旧 turn 立即 `turn_finished status=interrupted`,新 turn 激活;snapshot 中无 `active` 残留。
- **规则 3**:turn 已终态后注入 interrupt_commit → 无 throw、记 `interrupt_commit_ignored`、状态不变。
- **规则 1+4**:构造残留 active turn → 新 turn 激活时被标 `superseded`;超 max-lifetime 的 turn 被 reaper 强制 finalize。
- **规则 6**:被抢占 turn 的 TTS 不产生 artifact(mock TTS 调用计数为 0)。
- **规则 5**:interrupted turn 的 memory 写入断言(固化现行为)。
- **规则 7**:两个连接先后建立再关闭 → bus listener 计数回落;B 会话事件不出现在 A 连接的发送序列;seq 增量 == 实际发送条数。
- **回归**:既有全量套件保持绿;`after:verify` 全绿。

---

## 6. Kill switch 与回退 / Kill switch & rollback

- 规则 8 min-content gate 加 env 开关(如 `JOI_SERVER_MIN_CONTENT_GATE=off` 时旁路,默认 on),现场异常可不回滚即关闭。
- 规则 9 断句值走 preset 常量,单 commit 内可独立 revert;授权区间外不取值。
- 规则 2/3/4/6 行为变更集中在 Phase 2 单 commit,异常时整段 revert 即恢复现状。
- 规则 7 为纯资源清理,无行为面;异常即 revert Phase 3 commit。

---

## 7. 验收标准 / Acceptance Criteria

1. Owner 现场 Continuous 复测(10 分钟以上长会话):无悬挂 `active` turn(快照核对)、无 `invalid_transition` 事件、无孤儿/未送达 wav;
2. 静音与碎片(「。」/「吗?」级)不再触发完整 LLM+TTS;正常短指令照常回复;
3. 中文长句一次成 turn(碎片率较 `debug-tq2d17` 基线显著下降,目标 <20%);
4. 刷新 ≥5 次后 bus listener 计数恒定,`MaxListenersExceededWarning` 不再出现,seq 与真实事件数一致;
5. 全量单测 + `after:verify` 全绿;production preset 与 WS schema 字节不变。

---

## 8. 红线 / Redlines

本计划 docs-only;实现须待 Owner 批准本计划后另行进行,且仅限 DEC-131 §5 允许清单(超出即 HARD STOP);不改 WS schema/`protocol.ts`/provider 接口与实现/`src/types.ts`/registry/runtime readiness/`public/**`/Unity;不启用 micro-response;不做 streaming TTS;不提交音频/二进制;不触 Walla WEM;不 reset/stash/checkout/clean。

This plan is docs-only; implementation waits for Owner approval and stays inside the DEC-131 §5 allowlist (anything beyond = HARD STOP); no WS schema / provider / types / registry / runtime-readiness / `public/**` / Unity change; no micro-response; no streaming TTS; no audio/binary; Walla WEM untouched.
