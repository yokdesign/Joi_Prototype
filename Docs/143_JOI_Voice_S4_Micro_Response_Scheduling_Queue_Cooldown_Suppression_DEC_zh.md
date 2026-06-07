# Doc 143 - JOI Voice S4 Micro-response Scheduling: Queue / Cooldown / Suppression Governance Boundary (DEC-116) / JOI 语音 S4 micro-response 调度:queue/cooldown/suppression 治理边界(DEC-116)

Status: Operational - DEC-116 mirror - docs-only - NO src/tests/public change - implements no code
状态：Operational - DEC-116 镜像 - docs-only - 不改 src/tests/public - 不实现代码

WP: `WP-VOICE-S4-MIXER-DUCKING-SCHEDULING-DEC`
DEC: `DEC-116`
Baseline: `eccda33 fix(voice): reconcile CosyVoice TTS default port to canonical 8897`
Roadmap: `Docs/138` S4（micro-response mixer/ducking DEC，验收 overlap/gain/queue/cooldown/interruption）
Execution side: Opus -> HIMO-KL-JOI（docs-only）
Date: 2026-06-07（UTC+8）
Repo: `/home/agent/Joi_Prototype`
Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`
Decision class: governance DEC, docs-only; NOT a runtime change; NOT an implementation authorization

## 1. 目的 / Purpose

路线图 S4 要求 micro-response「mixer/ducking DEC」。本 WP 为 **docs-only 治理 DEC**:裁定 DEC-083 既有 inert mixer/ducking 策略的适用范围,并把 S4 真正缺口——**跨多次机会/跨时间的调度治理**(queue / cooldown / recent-turn suppression / category cooldown / post-main-voice settle / micro-response 间隔 / interruption flush)——写成明确的治理边界与未来 inert 规格。**不实现任何代码**,不引入任何可听/runtime/overlap/client-visible 行为。

## 2. 现状裁定 / Adjudication of the Existing Policy

| 维度 | DEC-083 + `src/voice/microResponseMixerPolicy.ts` 是否已覆盖 | DEC-116 增量 |
| --- | --- | --- |
| overlap（单次） | 是（`allow_overlap_experiment`、`main_voice_active_overlap_disabled`、`duck_main`） | 不重复;沿用 |
| gain / fade（单次） | 是（`ducking_plan.target_gain=0.35`/`fade_ms=120`/`max_overlap_ms=450`） | 不重复;沿用 |
| interruption（单次） | 是（`user_speaking`/`interruption_candidate`/`duplex_interrupted_cancel`） | 扩展为队列 flush 语义（见 §3.4） |
| risk suppression（单次） | 是（self-echo/vad/caution/rejected/deferred/duplicate-id） | recent-turn 窗口扩展（见 §3.3） |
| **queue（跨机会）** | **否** | **本 DEC 定义** |
| **cooldown（跨时间）** | **否** | **本 DEC 定义** |

裁定结论:DEC-083 primitive 是**无状态、单候选的瞬时决策**;`duck_main` 仍仅 metadata、`allow`/`safe_to_play_now` 仍 ≠ playback、`runtime_enabled_remains_false` 不变。DEC-116 在其之上新增**调度治理层**,不改写 DEC-083 任一语义。

## 3. 未来 inert 调度规则规格 / Future Inert Scheduling Rules（本 WP 仅定义，不实现）

### 3.1 Queue 规则
- 有界**单槽队列**(max depth 默认 1):至多一个待定 micro-response。
- 同窗口重复 asset/category **合并去重**。
- 排序:category 优先级 + recency(同级 FIFO)。
- **staleness 过期**:`max_wait_ms` 后队列项语境过期 → 丢弃(micro-response 时效敏感)。
- 队满:**drop-newest** 默认(保留更早、语境更贴近者)。
- 队列决策**仅产 metadata**,不触发播放。

### 3.2 Cooldown 规则
- 全局 inter-micro-response 最小间隔 `min_gap_ms`。
- **per-category 冷却**:每类各自冷却,避免重复腔调。
- **post-main-voice settle**:Main Voice 结束后须等 `post_main_voice_settle_ms` 才考虑 micro-response。
- **post-interruption/barge-in 冷却**:打断后 `post_interruption_cooldown_ms` 内抑制。
- 所有冷却为**抑制条件**,不创造播放。

### 3.3 Recent-turn suppression
- 把 DEC-083「精确 asset-id duplicate」抑制扩展为**按 turn/时间窗口**:最近 `recent_turn_window` 个 turn 内用过的 asset_id 或 category 抑制,降低重复感。

### 3.4 Scheduling / interruption flush + 抑制优先级
- barge-in / 新用户 turn / `duplex_interrupted` 时,待定队列项**立即作废**(DEC-083 cancel 语义扩展到队列)。
- 固定抑制优先级:**safety(user_speaking/interruption/risk) > 资产有效性 > cooldown > queue 容量 > overlap gating**。

> 上述参数名(`max_wait_ms`/`min_gap_ms`/`post_main_voice_settle_ms`/`post_interruption_cooldown_ms`/`recent_turn_window` 等)为**治理占位**,具体数值与实现留下一个 WP 的 inert helper 决定。

## 4. 红线 / Redlines

micro-response 调度 decision ≠ playback;queue 项 ≠ runtime enabled;cooldown/suppression ≠ client event;`duck_main` ≠ 真实 gain;`allow`/`safe_to_play_now` ≠ audio start;**不实现真实混音/overlap/runtime playback**(DEC-105/Doc 118,留 S5/S6/S7);不暴露 client-visible 音频/WebSocket 命令(需后续 contract DEC);AEC/no-self-trigger 未完成前无默认实时 overlap(DEC-084)。

## 5. 授权边界 / Authorization Boundary（docs-only）

仅:`DECISION_LOG.md`(DEC-116)、本 `Docs/143`、`Docs/DOC_MANIFEST.json`、`CHANGELOG.md`、`WORKING_ON.md`。**不改** `src/**` / `tests/**` / `public/**` / endpoint / WebSocket / schema。Frozen-path impact:**无**,无需 frozen-exception。

## 6. 后续闸门 / Follow-up Gates（DEC 与实现分离，不得自动进入）

- `WP-VOICE-S4-MIXER-SCHEDULING-INERT-HELPER-IMPLEMENT`:在非冻结 `src/voice/` 实现 queue/cooldown inert helper + 测试(`runtime_enabled_remains_false`),须 Owner 显式 kickoff。
- S5 = AEC/no-self-trigger runtime DEC(DEC-084 后续)。
- S6 = client-visible 契约 + playback safety gate。
- S7 = 首个可听 dev smoke。

本 S4 DEC 完成后**不得**自动进入上述任一实现。

## 7. 非声明 / Non-claims

不改 DEC-083/DEC-084/DEC-105/DEC-111 任一边界或语义;不实现 mixer/ducking/queue/cooldown 代码;不接 runtime playback / Unity / client-visible audio;不动 OPC/TTS/audio generation;不改 endpoint/WebSocket/schema/`ServerMessage`/`ClientMessage`;不开 roadshow 默认;不向 Git 提交音频/模型/二进制;不预占后续 DEC 编号。

## 8. 参考 / References

- `DECISION_LOG.md` DEC-116、DEC-083(mixer/ducking policy boundary)、DEC-084(AEC/no-self-trigger)、DEC-105(playback/client-visible 边界)、DEC-111(coverage)
- `Docs/138` S4、`Docs/89`(DEC-083 mirror)、`Docs/118`(DEC-105 mirror)、`Docs/53`–`Docs/58`(co-presence/gap/event-contract/provider-interface/AEC/synthetic-asset 设计)
- `src/voice/microResponseMixerPolicy.ts`、`src/voice/microResponseProvider.ts`、`src/voice/microResponseDryRunScheduler.ts`、`src/voice/noSelfTriggerPolicy.ts`
- `WORKING_ON.md` / `CHANGELOG.md`
