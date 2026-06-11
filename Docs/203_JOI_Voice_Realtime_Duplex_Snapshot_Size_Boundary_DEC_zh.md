# Doc 203 — JOI 语音实时双工·推送型快照体积边界·授权 DEC（DEC-132）

# Doc 203 — JOI Voice Realtime Duplex · Pushed-Snapshot Size Boundary · Authorization DEC (DEC-132)

> 文档类型：docs-only 授权 DEC（`WP-VOICE-REALTIME-DUPLEX-SNAPSHOT-FLOOD-P0_1-SNAPSHOT-SIZE-BOUNDARY-DEC`;**不改代码**;为 P0.1 implement WP 划定授权边界;启动以 low-render A/B 复测结果为门）。
> Document type: docs-only authorization DEC (changes NO code; defines the boundary for the P0.1 implement WP; start-gated on the low-render A/B retest).

---

## 1. 标题与判定 / Title & verdict

**判定 / Verdict：`SNAPSHOT_SIZE_BOUNDARY_ADJUDICATED_IMPLEMENT_PENDING_OWNER_GATE`。**

裁定:推送型(主动)`debug_snapshot` 允许做**窗口化/瘦身**;显式客户端请求仍返回**全量**快照;不改变生产协议(消息类型与顶层字段不变,仅限制内嵌数组的长度与明细深度)。实现另起 WP,待 Owner 在 low-render A/B 复测后授权。

Adjudication: pushed (proactive) `debug_snapshot` payloads MAY be windowed/slimmed; explicit client requests still return the FULL snapshot; no production-protocol change (message type and top-level fields unchanged — only embedded array lengths/detail depth are bounded). Implementation is a separate WP, authorized after the low-render A/B retest.

---

## 2. 问题 / Problem

P0(Doc 202,commit `87acd84`)治理了推送**条数**(93%→27.9%,~33/s→~0.77/s),但 2026-06-11 13:52–14:08 的 16 分钟现场验收暴露了体积维度的遗留缺陷:

- **单份推送快照随会话变老无界膨胀**:尾窗实测 108KB → **237KB/份**(p95 messageBytes 200KB);`snapshotBytesRatio = 0.993`(验收目标 <0.3 **未达标**);`estimatedBytesPerSec ≈ 105KB/s`。
- 体积来源:快照携带**整个 session**——全部 31 个 turns(含逐字 viseme 流、avatarControlPacket)+ 事件日志 + freeze 契约,会话越长越大,无上界。
- 连带伤害链(本次 ASR 损伤的主因机制,已被双向证据钉死):大快照 × full render → `updateState` 重绘阻塞主线程 40–264ms(p95 115ms,690 次)→ 已废弃的 `ScriptProcessorNode` 录音回调(170ms 节拍,主线程)被饿死 → 上行音频毛刺断裂 → SenseVoice 输出逐词复读式退化(46 条 ASR 原文:前 5 分钟干净,13:57 起与渲染卡顿曲线同步恶化);同期 lagDelta p95 逐 2 分钟爬升 407→1471ms。**反证**:把本会话 JOI 自己的 TTS wav(已知文本)直接喂 SenseVoice `/recognize`,逐字正确——ASR 服务/隧道/服务端摄入全部健康。

小结:条数已治,**体积未治**;体积是当前残余下行负载与页面卡顿的共同来源。

Problem: P0 governed the COUNT (93%→27.9%) but each pushed snapshot still carries the ENTIRE session and grows without bound (108→237KB observed; bytes ratio 0.993 vs the <0.3 target; ~105KB/s). The size drives the residual downlink load AND the full-render main-thread stalls (40–264ms) that starved the main-thread `ScriptProcessorNode` capture and corrupted the uplink audio (today's ASR damage chain — while feeding known TTS wavs to SenseVoice transcribed verbatim, proving the service healthy).

---

## 3. 选项 / Options

- **A(拒绝/rejected)**:维持全量推送——体积无界,长会话必然重现卡顿与带宽占用。
- **B(采纳/adopted)**:**推送瘦身 + 请求全量**——主动推送的快照对内嵌明细做窗口化封顶;显式请求(`type:"debug_snapshot"` 请求消息 → `getSnapshot`)保持全量;消息类型与顶层字段不变。
- **C(拒绝/rejected)**:完全停掉主动推送——Debug Console 失去被动可观测性,且 turn 级推送(P0 保留面)价值已被验证。
- **D(拒绝/rejected)**:新增增量/delta 消息类型——改 WS schema,违反 DEC-131 §5 禁区。

---

## 4. 决策 / Decision（采纳 Option B / adopt Option B）

1. **双形态裁定**:`debug_snapshot` 自此区分两种 payload 形态——**FULL**(全量,现状)与 **WINDOWED**(窗口化)。形态由**发送路径**决定:
   - 显式客户端请求(`server.ts → getSnapshot`)→ **FULL**(不变,字节级兼容);
   - 主动推送(turn 级生命周期 + P0 节流通道)→ **WINDOWED**。
2. **WINDOWED 的封顶规则**(实现 WP 内定具体常量,以下为授权上界):
   - `session.events`:仅保留**最近 ≤50 条**(Debug Console 事件流本就只渲染最近 30 条);
   - `session.turns`:仅保留**最近 ≤3 个 turn 的全量明细**;更早 turns 以轻量摘要(turnId/status/时间戳/文本长度)或直接截断;逐字 `viseme_stream` 等重负载字段仅保留在最新 turn;
   - `freezeCoreDecisions`:静态契约,允许在 WINDOWED 推送中**省略或只发一次**(客户端已有缓存;显式请求仍全量携带);
   - 顶层字段集不增不减;被窗口化的数组仍是同名同型数组——**这不是 schema 改动,是内容长度边界**(本 DEC 正式裁定此解释)。
3. **不改变生产协议**:`ServerMessage` 类型定义、`protocol.ts`、客户端契约零改动;Unity 面不受影响。
4. **env 开关**:`JOI_SNAPSHOT_PUSH_FULL=1` 恢复推送全量(对照/排障用,默认 WINDOWED);沿用 P0 的 `JOI_SNAPSHOT_PUSH_LEGACY` 不变。
5. **文件边界**(后续 implement WP):允许 `src/orchestrator/duplexOrchestrator.ts`(WINDOWED 构造与路径分流)+ 相关 `tests/**` + 记录文档;如需独立纯函数允许新增 `src/orchestrator/` 内辅助文件并列入新的冻结例外白名单(单独审计文件,沿 DEC-131_SNAPSHOT_FLOOD_P0 先例);**不允许** `protocol.ts`/`types.ts`/provider/registry/`public/**`(客户端如需适配显示属 dev-client 面,另行处理)。
6. **需要独立 implement WP:是**;启动门 = Owner low-render A/B 复测回报后明确授权(若 A/B 证实主线程卡顿即 ASR 损伤主因,P0.1 与 AudioWorklet 迁移(Doc 204)并行推进)。

---

## 5. 红线 / Redlines

DEC 阶段不改代码;不改 frozen path;不改 WS schema/`protocol.ts`/`types.ts`;不改 provider;不改 registry;不启用 micro-response playback;不做 streaming TTS;不做 P1(min-content/断句)/P2(lifecycle)/P3(listener)/barge-in calibration;不声明 runtime ready;不触 Walla WEM;不预占除 DEC-132 外的编号。DEC 不是实现。

No code in the DEC stage; no frozen-path / WS-schema / provider / registry change; no micro-response playback; no streaming TTS; no P1/P2/P3 / barge-in calibration; no runtime-ready claim; Walla WEM untouched; reserves no number beyond DEC-132. A DEC is not an implementation.

---

## 6. 验收标准 / Acceptance Criteria（对后续 implement WP / for the implement WP）

1. 10 分钟以上 Continuous 长会话,downlink 报告:`snapshotBytesRatio` **<0.3**、推送快照单份体积**有界**(不随会话变老增长)、`estimatedBytesPerSec` 较 105KB/s 显著下降、lagDelta p95 不随会话爬升;
2. 显式「刷新实时快照」返回**全量** payload(turns/events/freezeCoreDecisions 齐全,与现状字节级同构);
3. WINDOWED 推送的顶层字段集与 FULL 一致(仅数组长度/明细深度受限);既有快照消费测试不破;
4. `JOI_SNAPSHOT_PUSH_FULL=1` 可恢复全量推送对照;
5. 全量单测 + 带冻结例外的 `after:verify` 全绿;P1/P2/P3 面零改动。

---

## 7. 后续门 / Follow-up gates

1. Owner low-render A/B 复测回报(本 DEC 启动门);
2. implement WP 起步前出 docs-only 简短映射(调用点 → FULL/WINDOWED 分流表 + 测试清单)并获 Owner 批准;
3. 任何超出 §4.5 文件边界的需求 → HARD STOP 另批。
