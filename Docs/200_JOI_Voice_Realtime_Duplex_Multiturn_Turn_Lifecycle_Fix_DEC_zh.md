# Doc 200 — JOI 语音实时双工·多轮 turn 生命周期修复·授权 DEC（DEC-131）

# Doc 200 — JOI Voice Realtime Duplex · Multiturn Turn-Lifecycle Fix · Authorization DEC (DEC-131)

> 文档类型：docs-only 授权 DEC（`WP-VOICE-REALTIME-DUPLEX-MULTITURN-TURN-LIFECYCLE-FIX-DEC`;**不改代码**;为后续 frozen exception / implement WP 划定授权边界）。
> Document type: docs-only authorization DEC (changes NO code; defines the authorization boundary for the follow-up frozen-exception implement WP).

---

## 1. 背景 / Context

2026-06-11 Owner Continuous 现场复测(session `debug-tq2d17`,HEAD `508d949`)交叉比对客户端导出、TTS 产物时间戳、server log 与 Owner 提供的**原始 `debug_snapshot`**(seq 10743),确认了**三项确凿的服务端缺陷**(后经 Doc 199 下行报告于 2026-06-11 修订补入**缺陷 4**),全部位于冻结面(`src/orchestrator/**` / `src/websocket/server.ts`)。本 DEC 逐项裁定问题、状态机规则与修复授权边界;实现另起独立 implement WP,且其启动以 Doc 199(下行滞后测量)的现场复测结果为门。

The 2026-06-11 Owner continuous retest (session `debug-tq2d17`), cross-referencing client exports, TTS artifact mtimes, the server log and the Owner-provided raw `debug_snapshot` (seq 10743), confirmed THREE server-side defects, all on the frozen path. This DEC adjudicates each defect, the state-machine rules, and the repair authorization boundary; implementation goes to a separate WP gated on the Doc 199 retest evidence.

---

## 2. 问题 / Problem — 三项确凿缺陷 / The three confirmed defects

### 缺陷 1 — 悬挂 turn 与非法状态迁移 / Dangling turn & invalid transition

- snapshot 中 turn `168f0655-419b-4137-a1f6-b2cf89e7dfca`(userText=`吗？`)在快照时刻(00:23:32)仍 `status: "active"`、无 `finishedAt`、无 `turn_finished` 事件——它在 00:21:32 `speaking_started` 后,00:21:33 被新语音抢占(`duplex_state_changed: speaking → listening, reason=speech_detected`,新 turn `d1adf8b2` 随即 `turn_started`),**旧 speaking turn 未走 interrupt 路径、未被 finish,永久悬挂**;其 TTS 仍被合成落盘(`168f0655...wav`,00:21:37)= 浪费 + 状态污染。
- 同会话 00:21:28 出现显式错误事件:`error: invalid_transition:listening->interrupted:reason=interrupt_committed`(producer `duplex_state_machine`)——interrupt_commit 到达时状态机已离开 speaking,迁移被判非法,但 commit 流程仍继续(`turn_finished status=interrupted` 照发)。状态机与 interrupt 管理器对「commit 时刻状态已变」缺乏一致裁定。

小结：被抢占的 speaking turn 没有走 interrupt 路径、没有被收束,永久悬挂且 TTS 照跑;迟到的 interrupt_commit 在状态机里没有一致裁定,直接报非法迁移。

Turn `168f0655` (userText `吗？`) was still `active` with no `finishedAt` at snapshot time: after `speaking_started` it was preempted by new user speech (`speaking → listening, reason=speech_detected`) WITHOUT the interrupt path — never finished, dangling forever; its TTS was still synthesized (waste + state pollution). The same session logged `invalid_transition:listening->interrupted:reason=interrupt_committed`: the interrupt committed after the machine had already left speaking, with no consistent adjudication.

### 缺陷 2 — EventBus listener 泄漏 / EventBus listener leak

- 代码证据(只读审查):`src/websocket/server.ts` 持有**模块级共享** `const bus = new EventBus()` 与 `const sessions = new SessionManager()`;每个 WS 连接构造一个新的 `DuplexOrchestrator`,其构造器(duplexOrchestrator.ts L320)执行 `this.bus.on("envelope", ...)`;而 `ws.on("close")` 只调用 `cleanupSession(...)`(L365–414)——它清理 memory/emotion/router 等会话态,**从不移除该 bus listener**。
- 后果:每次刷新/重连**永久 +1** listener(`MaxListenersExceededWarning: 11 envelope listeners` 实证);每个 envelope 事件触发 K 个 listener,每个都执行 `this.sessions.nextSeq(event.session_id)`(在 `readyState` 守卫**之前**)→ **seq 每事件膨胀 K 倍**(snapshot seq=10743 vs 实际事件数百,推算 K≈17–18);存活的其它连接会把**任意 session** 的 envelope 转发到自己的 WS(listener 不按本连接 session 过滤)→ 跨会话下行污染 + 重复下行;死连接 listener 持续做无谓对象构造。
- 与「分钟级下行滞后」的关系:本 DEC **不预设**泄漏即主因——由 Doc 199 的测量分流;但泄漏本身已是独立成立的缺陷。

小结：listener 在每个连接的构造器里注册、关闭时从不移除;每次刷新永久累积一个,seq 膨胀与跨会话下行污染皆源于此。

Code evidence: server.ts holds a MODULE-LEVEL shared bus + SessionManager; every WS connection's orchestrator registers `bus.on("envelope", ...)` in its constructor, and `ws.on("close")` only calls `cleanupSession`, which never removes that listener. Every refresh permanently adds one listener (the MaxListeners warning at 11 is the smoking gun); each envelope event then runs `nextSeq` once PER listener BEFORE the readyState guard (seq inflates K×: observed seq 10743 vs a few hundred real events ⇒ K≈17–18); other LIVE connections forward ANY session's envelopes down their own WS (no session filter) — cross-session downlink pollution and duplication. Whether the leak is the prime cause of the minutes-level downlink lag is left to the Doc 199 measurement; the leak is a defect regardless.

### 缺陷 3 — Continuous 碎片化与服务端 min-content gate 缺失 / Continuous fragmentation & missing server min-content gate

- snapshot 实证:`。`(turn 1)、`吗？`(168f0655)、`你拿话就。`(d1adf8b2)、`就没有反应了，你要。`(a8eef9a7)等**碎片**全部被当作完整 turn,**每个碎片都跑了完整 LLM + TTS**(turn 1 的「。」得到完整回复「嗯。我在听。」+ TTS 落盘)——服务端没有任何 min-content gate(客户端 DEC-128 面的 gate 只能抑制 dev console 播放,拦不住服务端管线)。
- 碎片来源:pilot preset `vad.silenceMsToEnd=550ms` 对中文自然语流(句中停顿常 >550ms)过于激进,把一句话切成多个 turn;叠加 `adaptive` VAD 与 AGC 噪声地板,12 个 turn 中过半是碎片。
- 放大效应:每个碎片 turn = 一整套事件量(routing/memory/strategy/avatar/viseme 等数十条 envelope)+ LLM 调用 + TTS 合成,既放大下行事件量,又污染对话上下文(JOI 反复回应碎片:「你刚才说到一半,好像被打断了?」)。

小结：服务端没有任何 min-content gate,碎片照跑完整 LLM+TTS;550ms 断句窗对中文自然停顿过激,碎片率过半。

Fragments (`。` / `吗？` / `你拿话就。` / …) were each treated as full turns and EACH ran full LLM+TTS (the lone `。` got a complete spoken reply) — the server has NO min-content gate (the client-side DEC-128 gate only suppresses dev-console playback). The fragments come from `silenceMsToEnd=550ms` being too aggressive for natural Chinese pauses; each fragment turn amplifies event volume (dozens of envelopes + LLM + TTS) and pollutes the dialogue context.

### 缺陷 4 — per-frame debug_snapshot 全量快照洪泛（2026-06-11 修订补入,Owner 授权）/ Defect 4 — per-frame full debug_snapshot flood (amendment, Owner-authorized)

- 实测证据(Doc 199 下行报告,session `debug-a7gomy`):**7021/7545 = 93%** 的下行消息是 `debug_snapshot`;连续模式语音活跃的首 60 秒约 **33 条/s**,与音频帧/状态更新节奏同步——而客户端每场只显式请求十几次快照。
- 代码定位(只读):`duplexOrchestrator.ts` `handleTurnActions` 在 `user_turn_state`(逐帧动作,L638)、`transcript_partial`(L643)、`local_feedback`(L675)及 `duplex_state_changed`(L1488)等高频 action 上**无条件主动** `sendDebugSnapshot`,不是应答客户端请求。
- 机制结论:全量 session 快照(全部 turns 含 viseme 流 + 事件日志 + freeze 契约)**随会话增长线性膨胀**;老会话单份可达 100–200KB × ~33 条/s ≈ 3–6 MB/s 下行,压垮 WS/SSH/TCP 队列,`turn_finished` 排队晚到分钟级——**这是 `debug-tq2d17` 式分钟级失联的主因机制**,并解释其全部表征:首轮正常、随会话变老恶化、到达压缩突发、新鲜会话(昨晚双轮复测)无恙、seq 膨胀(7000 份快照每份占一个 seq,叠加缺陷 2 的 K 倍 nextSeq)。

Summary: 93% of downlink messages (7021/7545) were full-session `debug_snapshot` pushes at ~33/s during active speech — `handleTurnActions` unconditionally calls `sendDebugSnapshot` on the high-frequency `user_turn_state` / `transcript_partial` / `local_feedback` / `duplex_state_changed` actions instead of replying to client requests. Snapshot size grows linearly with session age (all turns + viseme streams + event log), so an aged session pushes 3–6 MB/s and the TCP queue buries `turn_finished` minutes deep — the PRIME mechanism behind the `debug-tq2d17` minutes-level outage, explaining every observed signature.

---

## 3. 选项 / Options

- **A(拒绝/rejected)**:不动服务端,仅靠客户端缓解——缺陷 1/2 是确凿的服务端状态/资源缺陷,客户端无法修复;碎片照样消耗 LLM/TTS。
- **B(拒绝/rejected)**:大改/重写 duplex orchestrator 与 turn 流水线——风险不可控,超出当前证据所需,违反最小冻结例外原则。
- **C(采纳/adopted)**:**窄范围 frozen-exception 授权**——按 §4 的状态机规则与 §5 的文件允许清单,授权一个独立 implement WP 修复三项缺陷 + 受限 VAD 调参;启动以 Doc 199 复测分流为门。
- **D(拒绝/rejected)**:只调 VAD 参数不修生命周期/listener——悬挂 turn 与泄漏与参数无关,会再次发生。

---

## 4. 裁定:状态机与行为规则 / Adjudicated state-machine & behavior rules

1. **单活跃 turn 不变量 / Single-active-turn invariant**:任一时刻每 session 至多一个 `active` turn。新 `turn_started` 激活前,任何仍 `active`/`speaking` 的旧 turn **必须先到达终态**(`completed` / `interrupted` / `superseded`),并发出对应 `turn_finished`。
2. **抢占即收束 / Preemption closes the old turn**:`speaking → listening (speech_detected)` 这类「新语音抢占旧 speaking turn」的迁移,必须等价于 interrupt:旧 turn 立即 `turn_finished status=interrupted`(含 `recovery_context_saved` 语义),**不允许**旧 turn 留在 `active`。缺陷 1 的 `168f0655` 路径即此规则的反例。
3. **迟到的 interrupt_commit 幂等化 / Late interrupt_commit is idempotent**:interrupt_commit 到达时,若目标 turn 已离开 speaking/已终态,则 commit 为 **no-op + 记录一条普通事件**(如 `interrupt_commit_ignored{reason}`),不得产生 `invalid_transition` error、不得二次 finish、不得改变现状态。
4. **残留 active turn 收割 / Residual active-turn reaper**:防御性兜底——(a) 新 turn 激活时强制收束一切残留 active turn(标 `superseded`);(b) 任何 turn 存活超过 max-turn-lifetime(实现 WP 内定,建议 60–120s)由 reaper 强制 finalize(状态 `interrupted`,reason `max_lifetime`),呼应 Doc 191 §16 的 max-utterance 强制收尾。
5. **interrupted turn 写 memory / Memory for interrupted turns**:**写**——保留现行为(userText + 终态入 memory/episodic;`recovery_context_saved` 保留),供 recovery 与上下文连续性;不新增豁免。
6. **interrupted turn 不再播放 / No playback for interrupted turns**:turn 一旦进入 `interrupted`/`superseded`,其 TTS 合成**必须取消或跳过**(`isActiveTurn` 检查必须覆盖规则 2 的抢占路径——缺陷 1 中被抢占的 turn 仍合成了 wav),已合成的 artifact 不下发播放(客户端 stale-generation 守卫为第二道防线)。
7. **EventBus listener 清理责任 / Listener-cleanup responsibility**:**注册方负责**——`DuplexOrchestrator` 在构造器注册,就必须提供显式 `dispose()`(off 该 envelope listener);`src/websocket/server.ts` 的 `ws.on("close")` 在 `cleanupSession` 之外**必须调用 `dispose()`**。并裁定两条伴随规则:(a) envelope 下行**必须按本连接的 session 过滤**(`event.session_id` 不属于本连接的不转发);(b) `nextSeq` 只对**实际发送**的消息递增(seq 不得因 dead/异 session listener 膨胀)。
8. **服务端 min-content gate / Server-side min-content gate**:在 **ASR final 之后、LLM 派发之前**加 gate:trim 后为空、纯标点、或单个非词汇填充词(`嗯`/`啊`/`哦`/`呃` + 标点,与客户端 `OWNER_CONTINUOUS_VOICE_MIN_CONTENT_FILLERS` 同表)→ **跳过 LLM+TTS**,turn 以轻量终态收束(`completed` + `min_content_suppressed` 标记;可选轻 backchannel,不做完整回复)。真实短指令(`在吗`/`等一下`/`继续`/`讲故事`)与有义单字(`好`/`停`/`对`)**不得**被抑制——阈值语义与 DEC-128 客户端 gate 完全一致,保证两层判断不打架。
9. **Continuous 中文断句调参 / Chinese continuous endpointing tuning**:授权在 implement WP 内对 **dev/pilot preset** 的 `vad.silenceMsToEnd` 做**有界实验**:550ms → 实验区间 **[700, 1200]ms**(建议起点 900ms),可联动 `shortPauseMaxMs`/`longPauseMinMs` 保持 `shortPause < silenceMsToEnd < longPause` 的序;每档以现场转写碎片率为验收度量。**不得**改 frozen 契约文档里的 KPI 定义;production preset 不在本授权内。
10. **debug_snapshot 发送策略 / Snapshot emission policy（2026-06-11 修订补入 / amendment）**:`debug_snapshot` 全量快照**只允许**在(a)客户端显式请求(`type:"debug_snapshot"` 请求消息)与(b)turn 级生命周期节点(`session_started` / `mode_changed` / `turn_finished`)发送;`user_turn_state` / `transcript_partial` / `local_feedback` / `duplex_state_changed` 等高频 action **不得**再无条件推送全量快照。如实现 WP 评估认为高频侧仍需可观测性,只允许两种形态之一:节流后的快照(主动推送间隔 ≥1s)或轻量增量事件(不携带全量 session);并保留 env 开关可恢复旧行为以便对照(默认新行为)。快照 payload 结构不变(非 schema 改动,仅发送时机)。

---

## 5. 文件边界 / File boundary（对后续 implement WP / for the follow-up implement WP）

**允许修改 / Allowed（冻结例外,仅此清单 / frozen exception, this list ONLY）**:

- `src/orchestrator/duplexOrchestrator.ts`（dispose/listener off、抢占收束、min-content gate 接入、TTS 前 active 检查补全）
- `src/orchestrator/turnController.ts`（turn 终态/收割/抢占路径;VAD 参数消费）
- `src/duplex/**` 中的状态机/协调器文件(`invalid_transition` 幂等化;若实际路径在 `src/orchestrator/` 下的对应文件,以仓库实际为准,逐文件列入 implement WP 计划)
- `src/websocket/server.ts`（close 时调用 dispose）
- VAD preset 常量所在文件（仅 §4.9 的有界调参;如 `src/audio/vad.ts` / preset 定义处）
- 相关 `tests/**`（新增/调整覆盖上述规则的单测）
- 文档:implement WP 的 plan/record 文档、`DECISION_LOG.md`(如需补充)、`Docs/DOC_MANIFEST.json`、`CHANGELOG.md`、`WORKING_ON.md`

**不允许修改 / NOT allowed**:

- `src/websocket/protocol.ts` 的 WS schema / `ClientMessage` / `ServerMessage`（不加不减消息类型与字段）
- `src/providers/interfaces.ts` 及任何 provider 实现
- `src/types.ts` 契约 schema
- registry JSON / `Docs/Voice_Assets/**`
- runtime readiness 标志（`runtime_ready`/`runtime_enabled`/`client_visible` 不提升）
- `public/**`（客户端面由 Doc 199 等 dev-only WP 单独管理）
- Unity / Walla WEM / Google Drive mirror

---

## 6. 决策 / Decision（采纳 Option C / adopt Option C）

1. 确认三项缺陷成立(§2),全部位于冻结面,**授权**一个独立的 frozen-exception implement WP:`WP-VOICE-REALTIME-DUPLEX-MULTITURN-TURN-LIFECYCLE-FIX-IMPLEMENT`(名称可由 Owner 调整),按 §4 规则与 §5 文件边界执行。
2. **是否允许修改 frozen path:允许**,但仅限 §5 允许清单,且 implement WP 必须先出 docs-only plan(逐文件、逐规则映射),Owner 批准后才动代码。
3. **启动门 / Start gate**:implement WP 的启动顺序遵 Owner 既定分流——先看 Doc 199 双轮复测:(a) low-render 下滞后消失 → 优先继续修 Debug Console,implement WP 中与下行量相关的部分(缺陷 2)仍成立但优先级降;(b) 下行仍堆积 → 缺陷 2 升为首位;(c) 复测再现悬挂 turn / invalid transition → 缺陷 1 升为首位。缺陷 3(min-content + 断句)独立于分流,随 implement WP 一并落地。
4. **需要独立 implement WP:是**(本 DEC docs-only,不含任何代码)。
5. 本 DEC 不声明 product-ready,不改变 runtime 播放授权,不动 registry。

---

## 7. 红线 / Redlines

DEC 阶段不改代码;不改 frozen path;不改 provider;不改 registry;不改 runtime readiness;不声明 product-ready;不提交音频/模型/二进制;不触 Walla WEM;不改 Google Drive mirror;不预占除 DEC-131 外的编号。DEC 不是实现。

No code in the DEC stage; no frozen-path change; no provider change; no registry change; no runtime-readiness change; no product-ready claim; no audio/model/binary; Walla WEM untouched; Google Drive mirror not edited; reserves no number beyond DEC-131. A DEC is not an implementation.

---

## 8. 非声明 / Non-claims

- 未声明 EventBus 泄漏即「分钟级下行滞后」的主因(由 Doc 199 测量分流);
- 未声明 VAD 调参数值已定(仅授权有界实验区间);
- 未声明修复后 Continuous 即产品可用;
- 未授权 streaming TTS(仍由 DEC-129 Option G/B 管辖);
- 未授权 micro-response playback。

小结：以上即本 DEC 的全部非声明边界。

Not claimed: that the EventBus leak is THE prime cause of the minutes-level downlink lag (Doc 199 decides); that the VAD tuning values are final (only a bounded experiment range is authorized); that continuous mode is product-usable after the fix; streaming TTS (still governed by DEC-129); micro-response playback.

---

## 9. 后续门 / Follow-up gates

1. Owner 按 Doc 199 §5 双轮复测并回贴报告 → 按 §6.3 分流确定 implement WP 的优先序;
2. implement WP 先出 docs-only plan(逐文件/逐规则映射 + 测试计划 + kill switch)→ Owner 批准 → 实现;
3. 实现后 Continuous 现场复测:验收 = 无悬挂 active turn、无 invalid_transition error、刷新 N 次后 listener 数恒定、seq 与真实事件数一致、碎片 turn 不再触发完整 LLM+TTS、转写碎片率明显下降;
4. 任何超出 §5 清单的文件需求 → HARD STOP,回到 Owner 另批。

---

## 10. 验收标准 / Acceptance Criteria（本 DEC / this DEC）

DEC-131 + 本文档(bilingual 中文先行)落地于 baseline `de09ec8`(Doc 199 之后);三缺陷证据链(snapshot turn `168f0655` / `invalid_transition` 事件 / L320 `bus.on` vs L365–414 `cleanupSession` 无 off / seq 10743 膨胀 / `MaxListenersExceededWarning: 11` / 碎片 turn 全量跑 LLM+TTS)写明;§4 九条规则 + §5 允许/禁止清单 + §6 启动门齐备;`docs:check-bilingual`、manifest parse、`after:verify` 全绿;不触 `src/**`/`public/**`/registry/Walla WEM。

DEC-131 + this document land on baseline `de09ec8`; the three-defect evidence chain is stated; the nine §4 rules + the §5 allow/deny lists + the §6 start gate are present; bilingual check / manifest parse / after:verify green; no `src/**`/`public/**`/registry/Walla-WEM touch.

---

## 11. 修订记录 / Amendment record

**2026-06-11(Owner 授权)**:依 Doc 199 下行滞后报告(session `debug-a7gomy`,93% 消息为 `debug_snapshot`、语音期 ~33 条/s)补入 **缺陷 4(per-frame debug_snapshot 全量快照洪泛)** 与 **§4 规则 10(snapshot 发送策略)**,并裁定其为 `debug-tq2d17` 分钟级失联的主因机制。implement WP 优先级相应调整为:**P0 snapshot 洪泛治理 → P1 服务端 min-content gate + 中文断句调参 → P2 turn lifecycle(悬挂 turn / invalid_transition)→ P3 EventBus listener 清理**(详见 Doc 201)。文件允许清单(§5)无需扩——`duplexOrchestrator.ts` 已在清单内。本修订 docs-only,不改任何代码。

Amendment (2026-06-11, Owner-authorized): defect 4 (per-frame full debug_snapshot flood) + §4 rule 10 (snapshot emission policy) added per the Doc 199 downlink report (93% of messages were snapshots at ~33/s during speech), adjudicated as the PRIME mechanism of the `debug-tq2d17` minutes-level outage. Implement-WP priorities re-ordered to P0 snapshot-flood governance → P1 server min-content gate + endpointing tuning → P2 turn lifecycle → P3 listener cleanup (see Doc 201). The §5 allowlist needs no expansion (`duplexOrchestrator.ts` already listed). This amendment is docs-only; no code changed.
