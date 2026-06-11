# Doc 202 — JOI 语音实时双工·debug_snapshot 洪泛治理 P0·实现记录

# Doc 202 — JOI Voice Realtime Duplex · debug_snapshot Flood Governance P0 · Implementation Record

> 文档类型：实现记录（`WP-VOICE-REALTIME-DUPLEX-SNAPSHOT-FLOOD-P0-IMPLEMENT`;仅 Doc 201 P0;DEC-131 规则 10 授权的冻结例外,白名单单一精确路径;基线 `c88a21e` 全新干净实现——参考分支 `review/stale-de0f5c1-snapshot` 仅作参考,未合并、未 cherry-pick）。
> Document type: implementation record (Doc 201 P0 ONLY; frozen exception under DEC-131 rule 10 with a single-exact-path allowlist; fresh clean implementation on baseline `c88a21e` — the stale reference branch was inspected only, never merged or cherry-picked).

---

## 1. 标题与判定 / Title & verdict

**判定 / Verdict：`SNAPSHOT_FLOOD_P0_IMPLEMENTED_OWNER_LIVE_RETEST_PENDING`。**

高频 turn action 不再无条件推送全量 `debug_snapshot`:四个高频调用点改走每会话 ≥1s 的节流通道;显式客户端请求与 turn 级生命周期推送保持不节流;payload 与 WS schema 字节不变;`JOI_SNAPSHOT_PUSH_LEGACY=1` 可恢复旧行为做现场对照。P1/P2/P3 未触碰。

High-frequency turn actions no longer push full `debug_snapshot` unconditionally: the four call sites ride a per-session ≥1s throttle; explicit client requests and turn-level lifecycle pushes stay unthrottled; payload and WS schema unchanged; `JOI_SNAPSHOT_PUSH_LEGACY=1` restores legacy behavior for live comparison. P1/P2/P3 untouched.

---

## 2. 问题与依据 / Problem & authority

- 问题(Doc 200 缺陷 4):`handleTurnActions` 在 `user_turn_state`(连续模式逐帧)、`transcript_partial`、`local_feedback`、`duplex_state_changed` 上无条件 `sendDebugSnapshot`;Doc 199 下行报告实测语音期 ~33 份/s、占下行消息 93%(7021/7545),快照体积随会话变老线性膨胀(老会话 3–6MB/s),把 `turn_finished` 压在队列底部分钟级晚到(`debug-tq2d17` 事故主因机制)。
- 授权链:DEC-131(Doc 200 §4 规则 10 + §11 修订)→ Doc 201 P0 映射行 → Owner kickoff(基线 `c88a21e`,全新干净提交)。
- 冻结例外:`scripts/gate/frozen-exceptions/DEC-131_SNAPSHOT_FLOOD_P0.txt`,**仅一条精确路径** `src/orchestrator/duplexOrchestrator.ts`;显式列出 P1/P2/P3 的非白名单面;须 `JOI_FROZEN_EXCEPTION=DEC-131_SNAPSHOT_FLOOD_P0` 显式启用。

Problem: the four high-frequency actions pushed full snapshots unconditionally (~33/s = 93% of downlink, 3–6 MB/s on aged sessions — the prime mechanism of the `debug-tq2d17` outage). Authority: DEC-131 rule 10 → Doc 201 P0 → Owner kickoff. Frozen exception: a single exact path, explicitly excluding every P1/P2/P3 surface, active only via the env var.

---

## 3. 改动 / Changes（仅 `src/orchestrator/duplexOrchestrator.ts` + tests + gate 白名单 + docs）

1. 新常量 `SNAPSHOT_FLOOD_MIN_PUSH_INTERVAL_MS = 1000` 与 `SNAPSHOT_FLOOD_LEGACY_ENV = "JOI_SNAPSHOT_PUSH_LEGACY"`(带完整治理注释)。
2. 新私有成员 `snapshotFloodLastPushAt: Map<sessionId, wallMs>`——仅高频通道使用;`cleanupSession` 中删除对应条目(防 Map 泄漏)。
3. 新私有方法 `sendThrottledDebugSnapshot(sessionId, reason)`:legacy env 开启时直通旧行为;否则每会话 ≥1s 才转发一次到既有 `sendDebugSnapshot`,被抑制的推送直接丢弃(下一次 turn 级推送或显式请求总是携带最新全量状态,无队列)。
4. **四个高频调用点改道**(行号为本提交后):
   - `user_turn_state`(L672)——逐帧主因;
   - `transcript_partial`(L678);
   - `local_feedback`(L711);
   - `duplex_state_changed`(L1528)。
5. **保持不节流**:显式请求路径(`server.ts → getSnapshot`,未改动);turn 级生命周期推送 `session_started`(L476)/`mode_changed`(L486)/turn 完成路径(L1221)/interrupt 收束(L1384)/backchannel 完成(L1402 区)/pause-fill 完成(L1495)。
6. 不改 `getSnapshot`/payload 结构、不改 WS schema、不改 provider、不改 runtime readiness。

---

## 4. 测试 / Tests（`tests/orchestrator/debugSnapshotFloodGovernance.test.ts`,8 例全过）

| 用例 / Case | 断言 / Assertion |
| --- | --- |
| 50 帧连发 | 快照 ≤2 份(旧行为 ≥1 份/帧)——高频不再逐帧推送 |
| 窗口重开 | 1.1s 后再发 10 帧,快照数 +1..+2——非永久抑制 |
| 显式请求 | 节流窗已烧掉后 `getSnapshot` 连续两次仍返回完整快照 |
| lifecycle | `session_started` 推送仍在;`injectTextTurn` 完成后 `turn_finished` + 完成路径快照仍在 |
| legacy 对照 | `JOI_SNAPSHOT_PUSH_LEGACY=1` 下 20 帧 ≥10 份(洪泛行为可复现对照) |
| schema 不变 | 快照顶层形状(session/turns/events/freezeCoreDecisions/seq/timestamp)不变 |
| per-session | s1 烧窗不影响 s2;两会话各 1..2 份 |
| cleanup | `cleanupSession` 后重入会话窗口重置 |

字节/下行口径:客户端 downlink 报告(Doc 199/c88a21e 字节账)在现场复测时验证 `snapshotBytesRatio` 与 `estimatedBytesPerSec` 大幅下降(见 §6);服务端单测以「快照条数」为护栏断言。

---

## 5. 验证 / Verification

- `JOI_FROZEN_EXCEPTION=DEC-131_SNAPSHOT_FLOOD_P0 npm run after:verify`:**ALL CHECKS PASSED**(build tsc 0 错;全量单测通过,+8);裸跑 gate 仍会因 frozen 路径拦截(机制完好)。
- 改动面核对:`git diff --stat` 仅 `src/orchestrator/duplexOrchestrator.ts`、`tests/orchestrator/debugSnapshotFloodGovernance.test.ts`、`scripts/gate/frozen-exceptions/DEC-131_SNAPSHOT_FLOOD_P0.txt`、本文档、`Docs/DOC_MANIFEST.json`、`CHANGELOG.md`、`WORKING_ON.md`。

---

## 6. Owner 现场复测口径 / Owner live retest criteria（Doc 201 §7.0）

重启 dev server(取新代码)后,10 分钟以上 Continuous 长会话 + `?downlinkLagV0=1`:

- `typeCounts` 中 `debug_snapshot` 从 ~93% 降到 turn 级条数(每轮个位数);
- `snapshotBytesRatio` <0.3;`estimatedBytesPerSec` 大幅下降;
- full render 模式下 `lagDelta` 全程毫秒级且 `growing=false`;
- 显式「刷新实时快照」按钮仍即时返回完整快照。

---

## 7. 红线与未做项 / Redlines & explicitly-not-done

本 WP 未实现:P1 服务端 min-content gate、P1 中文断句调参(`silenceMsToEnd`)、P2 悬挂 turn / `invalid_transition` 生命周期修复、P3 EventBus listener 清理、streaming TTS、micro-response playback、Unity、registry 改动、runtime_ready/product-ready 声明。未合并/未 cherry-pick `review/stale-de0f5c1-snapshot`;不触 Walla WEM;不改 Google Drive mirror;不提交音频/二进制。

NOT done in this WP: P1 server min-content gate, P1 `silenceMsToEnd` tuning, P2 hanging-turn / invalid_transition lifecycle fix, P3 EventBus listener cleanup, streaming TTS, micro-response playback, Unity, registry changes, runtime_ready/product-ready claims. The stale reference branch was never merged or cherry-picked; Walla WEM untouched; no audio/binary committed.
