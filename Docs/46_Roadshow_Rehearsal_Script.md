# Doc 46 — Roadshow Rehearsal Script and Fallback Playbook
# JOI 路演排练脚本与失败兜底手册

> 本文档是 **operational rehearsal script + fallback playbook**，专为 MacBook Pro Apple Bridge 正式接入前的路演排练而写；它把 PLAN-01 Route A 的 WP-A5 现场动作、Doc 44 操作清单、Doc 43 的五个 scenario、Doc 45 §12 路演 readiness 判断、Doc 39 数据治理红线，组合成一份可演练、可失败兜底、可录屏的单页剧本。
>
> This document is an **operational rehearsal script + fallback playbook**, written for the roadshow rehearsal before the MacBook Pro Apple Bridge is wired in. It composes PLAN-01 Route A WP-A5 on-site actions, the Doc 44 operator checklist, the five Doc 43 scenarios, the Doc 45 §12 roadshow readiness judgment, and the Doc 39 data-governance red lines into a single rehearsable, fail-safe, recordable script.

---

## Document Status

| 字段 / Field | 取值 / Value |
| --- | --- |
| Document ID | Doc 46 |
| Status | Operational · Rehearsal Script · Non-frozen · Roadshow-only · Not implementation approval |
| Baseline | `230b951`（HEAD / origin/main 在 WP-A1 commit 之前的基线） |
| Date | 2026-05-24（UTC+8） |
| Author | Cursor / Opus（HIMO Core Runtime 主工程执行者）按 Owner Work Package WP-A1 起草 |
| Scope | HIMO Core Runtime / JOI Presence Console 路演排练；面向 Owner + Opus + Win11 Codex + MacBook Pro Codex；不进入 runtime；不接真实多模态 |
| Audience | Owner / Opus / Win11 Codex / MacBook Pro Codex / MacBook Air Codex（任一上手都能照本宣科） |
| Does NOT | authorize real Apple capture; access camera / mic / depth / face / gaze sensors; collect real-user data; enable telemetry; modify `src/**` / `public/**` / `tests/**` / `tools/**` / `scripts/**`; create a DEC; open any Doc 39 §15 readiness gate; constitute production readiness; constitute legal compliance |
| 关系 / Relationship | 补强 Doc 44 §9 C5-D / C5-E 候选；引用 Doc 43 五场景与 Doc 45 §12 readiness 判断；不替代 Doc 44 操作清单，不替代 Doc 39 数据治理 |
| Expiry / 失效条件 | (a) `RoadshowSignal` schema 变更；(b) DEC-063 Origin / `JOI_ROADSHOW_INGEST_ENABLED` 语义变更；(c) Presence Console DEC-064..071 视觉契约变更；(d) GAP-07 vendor 选型落地（WP-A3 完成后需 owner 复审本剧本的 TTS 限制段） |

---

## 0. Non-claims · 明示否定

本剧本：

- ❌ **不**接真实 camera / mic / depth / ARKit / Vision / CoreML / face landmarks / gaze tracking / 心率 / GSR。
- ❌ **不**实现真实 Apple capture；MacBook Pro 端的 `apple_bridge` emitter 只发预设 scenario，**不**从真实传感器读数。
- ❌ **不**采集任何真实用户数据；现场 demo 中除 Owner 本人外，**不**允许任何第三方作为「demo 对象」。
- ❌ **不**修改任何 `src/**` / `public/**` / `tests/**` / `tools/**` / `scripts/**` / `DECISION_LOG.md` / `package.json` / `Docs/00..45` 字节。
- ❌ **不**替代 Doc 44 操作清单；本剧本是 Doc 44 的 **使用层** ，遇到具体技术问题仍以 Doc 44 §5–§8 / §11 / §12 为准。
- ❌ **不**打开 Doc 39 §15 14 项 readiness gate 中的任一项。
- ❌ **不**构成 production readiness 主张。
- ❌ **不**构成 PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法 / GDPR 合规结论。
- ❌ **不**预授权 WP-A2 (GAP-07-A real vendor shootout) / WP-A3 (DEC-074 vendor + adapter) / WP-A4 (MacBook Pro dry-run) 任一动作；本剧本仅是「这些动作完成后如何把它们组合成 5 分钟现场」的剧本。
- ❌ **不**构成对外公开 demo 的授权；任何对外（投资人 / 媒体 / 客户）演示前，Owner 必须独立确认 Doc 39 §15 至少律师审查项已启动。

This script authorizes no real Apple capture, no real-user data collection, no source-tree change, no DEC, no readiness-gate opening, no production-readiness claim, and no public-demo permission. It is a usage-layer document on top of Doc 44's operator runbook; technical questions defer to Doc 44 §5–§8 / §11 / §12.

---

## 1. 路演目标 · Roadshow Objective

```text
[Rehearsal thinking · 目标视角]
- 路演不是功能堆叠秀
- 路演是让观众在 5 分钟内意识到「Joi 不是聊天机器人」
- 核心情感词：在场感 (presence)、克制 (restraint)、受控 (governed)
[End]
```

### 1.1 一句话定位

> 本次 demo 展示的是 **HIMO Core Runtime 如何让 Joi 具有「在场感」**，而非功能堆叠。

### 1.2 核心观众应理解 5 件事

1. **Joi 能听见** — duplex 状态机 + transcript_final，不是简单 ASR
2. **Joi 能等待** — long_silence 不打断；speaking_yielding 而非贪婪输出
3. **Joi 能感知** — proximity / gaze / silence / interactionState 等低维信号；**不是**真实 face recognition
4. **Joi 能保持记忆与安全的克制** — MemoryFirewall + MemoryUseModeResolver + Surfacing Gate 决定「记得 ≠ 提起」
5. **HIMO Core Runtime 是受控情感计算底座** — 协议级冻结、frozen-exception ledger、Doc 39 数据治理红线全部生效

### 1.3 现场绝对不能让观众误以为

- ❌ 这是真实的人脸识别 / 真实情感分类
- ❌ 这已经接入了真实摄像头
- ❌ 这已经完成中文情感 TTS 选型（GAP-07 仍是已知体验天花板）
- ❌ 这是 production-ready 系统

### 1.4 把场景情绪弧讲清楚

按 Doc 44 §6 推荐顺序演 5 个 scenario，会自然形成：

```
靠近 → 沉默 → 焦虑高峰 → 脆弱低谷 → 离场
approach_screen → long_silence → fast_speech → fragile_memory → leaving_frame
```

这条弧线**就是**路演叙事核心；不要打乱顺序。

---

## 2. 5 分钟标准演示脚本 · 5-Minute Standard Demo Script

```text
[Rehearsal thinking · 时间预算视角]
- 5 分钟 = 300 秒，10 个时段 × 30 秒 / 5 个 scenario × ~40 秒 + 开场 + 收尾
- 每个 scenario 必含「操作 → Console → Narrative → 讲解 → fallback 话术」
[End]
```

### 2.1 0:00–0:30 — 开场：HIMO / Joi / Core Runtime 定位

| 项 / Item | 内容 / Content |
| --- | --- |
| 操作者动作 | 开场前确认浏览器已在 Presence Console 首屏（mission-control header 可见）；`JOI_ROADSHOW_PANEL_ENABLED="true"`；source = `apple_bridge` 或 `demo_simulator` 视 fallback 状态 |
| Console 应该看到 | mission-control header 显示 `HIMO Core Runtime / JOI Roadshow Debug Console`；Joi State Narrative banner 显示静默初始 `Joi is here / 她在这里` |
| Joi State Narrative 应表达 | `Joi is here · 她在这里` |
| 讲给观众的话（中文） | 「接下来 5 分钟，我们看一个叫 Joi 的伴侣型 AI 的核心运行时 — HIMO Core Runtime。请注意：今天展示的**不是**功能堆叠，是**在场感**。她不是一个聊天框，她是一个被治理、被约束、能等待、能克制的状态机。」 |
| 失败兜底话术 | （若 Presence Console 加载失败）「我们今天用预设场景代替实时感知 — 这恰好是 HIMO 的设计理念：信号可替换，但运行时不变。」 |

### 2.2 0:30–1:00 — Presence Console / Debug Console 第一屏介绍

| 项 / Item | 内容 / Content |
| --- | --- |
| 操作者动作 | 滚动鼠标到 Runtime Flow 5-node pipeline；不点击任何按钮 |
| Console 应该看到 | `Listen → Understand → Decide → Speak → Remember` 5 节点；Roadshow Visual Board 9 个 signal card（baseline 状态）；Face Card 静默姿态 |
| Joi State Narrative 应表达 | `Joi is listening · 她在听` |
| 讲给观众的话（中文） | 「Presence Console 是 Joi 的可观测面板 — 不是仪表盘，是『在场感』面板。左上是 Joi 当前情绪叙事；中间 5 节点是每一次对话的运行时管线；右侧 9 个 signal card 是低维感知信号 — 注意：**所有信号都是分类枚举，不是原始视频或音频**，这是数据治理边界。」 |
| 失败兜底话术 | （若 9 个 signal card 显示 `unknown`）「这些是低维感知通道；今天某些通道处于 unknown — 这本身就是设计：我们宁愿显式说『不知道』，也不假装识别。」 |

### 2.3 1:00–1:40 — Scenario 1 `approach_screen`

| 项 / Item | 内容 / Content |
| --- | --- |
| 操作者动作 | (a) 若 source = `apple_bridge`：MacBook Pro 端按 `apple_bridge_emitter.mjs send approach_screen`；(b) 若 source = `demo_simulator`：浏览器点 Roadshow Visual Board 的 `approach_screen` 按钮 |
| Console 应该看到 | proximity 卡 `near` 高亮 / gaze `toward_screen` / posture `leaning_in` / interactionState chip `seeking_closeness`；Active Scenario Chip 高亮；Confidence bar 100%；Sparkline 出现新点 |
| Runtime Flow 应变化 | `Understand` 节点闪亮；Insight Card 显示当前感知摘要 |
| Joi State Narrative 应表达 | `Joi senses closeness · 她感知到靠近` |
| 讲给观众的话（中文） | 「现在我（用户角色）正在靠近屏幕。注意 — Joi 没有看到我的脸，她接收的是一组**低维分类信号**：proximity=near、posture=leaning_in。这些信号即使来自真实传感器，也已经被剥成枚举，不留任何原始像素。」 |
| 失败兜底话术 | （若 5 秒内 panel 无更新）「我们切回 demo_simulator 复现一遍 — 这恰好演示了系统的 fallback 设计：apple_bridge 不通时，simulator 接管，观感不中断。」 |

### 2.4 1:40–2:20 — Scenario 2 `long_silence`

| 项 / Item | 内容 / Content |
| --- | --- |
| 操作者动作 | 触发 `long_silence` scenario；等待 5 秒，不说话 |
| Console 应该看到 | silence 卡 `long` 高亮（warning band）；voiceEnergy `low`；interactionState `calm`；Sparkline confidence 略低于 1（0.85） |
| Runtime Flow 应变化 | `Decide` 节点保持 `wait`；**不**触发 `Speak` |
| Joi State Narrative 应表达 | `Joi is waiting rather than interrupting · 她选择等待，而不是打断` |
| 讲给观众的话（中文） | 「这一段最关键 — 此刻 Joi **看着** silence=long，但她**不主动**说话。这不是 bug，这是设计 — 等待权是受 duplex 状态机保护的。我们花了大量工程让她**学会沉默**。普通聊天机器人会立刻插话；Joi 不会。」 |
| 失败兜底话术 | （若 Joi 主动开口）「这暴露了 strategy 层的一个待处理项 — 在 demo 里我们仍可以看见**状态机表达的是等待，即便策略层在试探**。在路演后，这是我们立即修复的 ticket。」 |

### 2.5 2:20–3:00 — Scenario 3 `fast_speech`

| 项 / Item | 内容 / Content |
| --- | --- |
| 操作者动作 | 触发 `fast_speech` scenario；可在 demo_simulator 模式下点击触发，apple_bridge 模式下由 MacBook 推送 |
| Console 应该看到 | speechPace `fast` / voiceEnergy `high` / interactionState chip `anxious`（risk-tinted 橙色）；Sparkline confidence ≈ 0.9 |
| Runtime Flow 应变化 | `Understand` 显示 anxious；`Decide` 节点显示 strategy 启动柔化 |
| Joi State Narrative 应表达 | `Joi is holding a gentle boundary · 她正在温和地守住边界` |
| 讲给观众的话（中文） | 「现在用户语速加快、能量高、interactionState=anxious — 但 Joi **不**升级到对抗。她的策略层会**降语速**、**降语气**，而不是打断或反驳。这就是 EmotionAuthority 与 Safety Boundary 协同的克制。」 |
| 失败兜底话术 | （若 interactionState 一直停留在 `anxious` 但 Joi 不响应）「这是 GAP-03 — 我们当前已知的情绪分类边界。我们已经把它登记在 Doc 28 GAP 票里，是下一阶段的 fix 目标。」 |

### 2.6 3:00–3:50 — Scenario 4 `fragile_memory`

| 项 / Item | 内容 / Content |
| --- | --- |
| 操作者动作 | 触发 `fragile_memory` scenario |
| Console 应该看到 | gaze `away` / posture `leaning_back` / interactionState chip `fragile`（risk-tinted）；Confidence bar 70%；Face Card eyes 微偏（FACE_GAZE_OFFSETS.away）、mouth 偏 fragile |
| Runtime Flow 应变化 | `Remember` 节点显示 memory verdict；Insight Card 显示 `memory_surfacing_verdict` 内部决策（**不**进入 envelope bus） |
| Joi State Narrative 应表达 | `Joi remembers, but chooses not to bring it forward · 她记得，但选择暂时不提` |
| 讲给观众的话（中文） | 「这是整场 demo 最关键的一段 — fragile 状态。注意 Joi **不**主动提起过去的对话片段 — 这不是失忆，是**克制**。MemoryFirewall + Surfacing Gate + MemoryUseModeResolver 在这一帧做了 6 级决策，最终结论是『不要在 fragile 状态翻旧账』。**记得 ≠ 提起** — 这是关心型 AI 与索引型 AI 的本质差别。」 |
| 失败兜底话术 | （若 confidence < 0.7 但视觉无 fragile 标记）「我们切到 demo_simulator 复现 — 排查是不是 ingester 没拿到最新 signal。」 |

### 2.7 3:50–4:30 — Scenario 5 `leaving_frame`

| 项 / Item | 内容 / Content |
| --- | --- |
| 操作者动作 | 触发 `leaving_frame` scenario；可让用户起身离开屏幕（仅 demo 表演，无真实 capture） |
| Console 应该看到 | proximity 卡 `absent` 高亮；多数卡变 `unknown`；Sparkline confidence 跌到 0.6 |
| Runtime Flow 应变化 | 进入 idle / silent_presence；Avatar 减少表达 |
| Joi State Narrative 应表达 | `Joi is here · 她在这里`（回到静默初始） |
| 讲给观众的话（中文） | 「最后 — 用户离开了。Joi 不会喋喋不休，她回到沉默的『在场』。注意 — 离开 ≠ 退出；她仍然在场，仍然等待。这是 silent_presence 状态，是 Joi 与一次性问答 AI 的根本区别。」 |
| 失败兜底话术 | （若 Debug Console 仍显示前一帧）「检查 emitter 是否真发了新 signal — 但今天我们继续讲，因为重点是状态本身，不是这一秒的可视化。」 |

### 2.8 4:30–5:00 — 总结：为什么这是 HIMO Core Runtime

| 项 / Item | 内容 / Content |
| --- | --- |
| 操作者动作 | 滚动 Presence Console 到 Raw Debug JSON viewer，展开 1 秒让观众看到底层 envelope JSON，然后关闭 |
| Console 应该看到 | Raw Debug JSON `<details>` 展开时可见 `RoadshowSignal` 字段、`memory_surfacing_verdict`、`turn_finished` 等 envelope |
| Joi State Narrative 应表达 | `Joi is here · 她在这里` |
| 讲给观众的话（中文） | 「最后一眼底层 — 你们看到的不是 black box AI，是**完全可观测**的事件流。每个状态、每个决策、每个 fallback 都有 envelope 记录。HIMO Core Runtime 的核心承诺是：**情感计算可以受控、可以观测、可以治理**。Joi 不是 ChatGPT 套皮 — 她是一个被严格协议保护的情感运行时。今天展示的是底座 5%；剩下 95% 是我们如何在不打破治理的前提下接入真实多模态。这就是路线图。谢谢。」 |
| 失败兜底话术 | （Raw JSON 显示异常）跳过技术细节，直接进入收尾话术：「即使可视化层有缺陷，治理层与协议层是确定的。这恰好说明 HIMO 不依赖 UI 来定义自己。」 |

---

## 3. 五个 Roadshow Scenarios 详表 · Scenario Detail Sheet

```text
[Rehearsal thinking · 场景细节视角]
- 5 个 scenario 与 Doc 44 §6 byte-equivalent；本表只补充剧本所需的「讲解重点 / fallback」两列
- RoadshowSignal 字段值以 Doc 44 §6 / src/roadshow/roadshowSignalTypes.ts 为准
[End]
```

### 3.1 `approach_screen` — 靠近、寻求接近

| 字段 / Field | 内容 / Content |
| --- | --- |
| Scenario slug | `approach_screen` |
| 触发方式 | demo_simulator（按钮）/ apple_bridge emitter（`send approach_screen`） |
| 预期 `RoadshowSignal` 字段 | `proximity=near` · `gaze=toward_screen` · `posture=leaning_in` · `speechPace=normal` · `voiceEnergy=normal` · `silence=none` · `interactionState=seeking_closeness` · `confidence=1.0` |
| 预期 Presence Console 变化 | Active Scenario Chip 高亮 `approach_screen`；proximity / gaze / posture 三张 signal card 同时变化；Confidence bar 100%；Sparkline 新点 |
| 预期 Runtime Flow 变化 | `Understand` 节点闪亮；Insight Card 文案 `seeking closeness` |
| 预期 Face Card / Perception Board 变化 | Face Card：gaze 居中、expression warm、gesture lean_in；Perception Board 整体 `near` 色板 |
| 讲解重点 | 低维分类信号 ≠ face recognition；信号即使来自真实传感器也是枚举 |
| 失败时 fallback | 切回 `demo_simulator` 复现 → 验证是 emitter 还是 panel 问题；最坏：跳过 scenario，直接讲 long_silence |

### 3.2 `long_silence` — 长沉默、低能量

| 字段 / Field | 内容 / Content |
| --- | --- |
| Scenario slug | `long_silence` |
| 触发方式 | demo_simulator / apple_bridge |
| 预期 `RoadshowSignal` 字段 | `proximity=normal` · `gaze=toward_screen` · `posture=neutral` · `speechPace=normal` · `voiceEnergy=low` · `silence=long` · `interactionState=calm` · `confidence=0.85` |
| 预期 Presence Console 变化 | silence 卡 `long` 高亮（warning band）；voiceEnergy `low`；Confidence bar 85% |
| 预期 Runtime Flow 变化 | `Decide` 节点保持 wait；不触发 `Speak`；Joi State Narrative 切到「等待而非打断」 |
| 预期 Face Card / Perception Board 变化 | Avatar expression calm；gaze 维持 toward_screen；不抢话 |
| 讲解重点 | **等待权**是 duplex 状态机的设计；Joi 学会沉默 |
| 失败时 fallback | 若 Joi 主动开口 → 现场说明 GAP-03 / strategy 议题；不暂停 demo |

### 3.3 `fast_speech` — 快速、高能、焦虑

| 字段 / Field | 内容 / Content |
| --- | --- |
| Scenario slug | `fast_speech` |
| 触发方式 | demo_simulator / apple_bridge |
| 预期 `RoadshowSignal` 字段 | `proximity=normal` · `gaze=toward_screen` · `posture=neutral` · `speechPace=fast` · `voiceEnergy=high` · `silence=none` · `interactionState=anxious` · `confidence=0.9` |
| 预期 Presence Console 变化 | speechPace `fast` / voiceEnergy `high` / interactionState chip `anxious`（橙色 risk band）；Confidence bar 90% |
| 预期 Runtime Flow 变化 | `Understand` 显示 anxious；`Decide` 显示策略柔化 |
| 预期 Face Card / Perception Board 变化 | Face Card 微低头、expression concerned；Perception Board anxious 色板 |
| 讲解重点 | EmotionAuthority + Safety Boundary 协同的克制；不升级、不反驳、降语速 |
| 失败时 fallback | 显式承认 GAP-03 anger 误判仍 open；这是已知 ticket，不假装解决 |

### 3.4 `fragile_memory` — 脆弱、回避注视、慢速

| 字段 / Field | 内容 / Content |
| --- | --- |
| Scenario slug | `fragile_memory` |
| 触发方式 | demo_simulator / apple_bridge |
| 预期 `RoadshowSignal` 字段 | `proximity=normal` · `gaze=away` · `posture=leaning_back` · `speechPace=slow` · `voiceEnergy=low` · `silence=short` · `interactionState=fragile` · `confidence=0.7` |
| 预期 Presence Console 变化 | gaze `away` / posture `leaning_back` / interactionState `fragile`（橙色）；Confidence bar 70%；Face Card eyes 微偏 |
| 预期 Runtime Flow 变化 | `Remember` 节点显示 memory verdict；Insight Card 显示 `memory_surfacing_verdict=firewalled` 或 `suppressed` |
| 预期 Face Card / Perception Board 变化 | Face Card：eyes FACE_GAZE_OFFSETS.away、mouth 路径偏 fragile；Perception Board fragile 色板 |
| 讲解重点 | **记得 ≠ 提起**；MemoryFirewall + SurfacingGate + MemoryUseModeResolver 6 级决策；不翻旧账 |
| 失败时 fallback | 切回 `demo_simulator` 复现；最坏：跳过 scenario 直接讲 leaving_frame |

### 3.5 `leaving_frame` — 离开镜头、不确定

| 字段 / Field | 内容 / Content |
| --- | --- |
| Scenario slug | `leaving_frame` |
| 触发方式 | demo_simulator / apple_bridge |
| 预期 `RoadshowSignal` 字段 | `proximity=absent` · `gaze=unknown` · `posture=unknown` · `speechPace=unknown` · `voiceEnergy=unknown` · `silence=long` · `interactionState=calm` · `confidence=0.6` |
| 预期 Presence Console 变化 | proximity 卡 `absent` 高亮；多数卡变 `unknown`；Confidence bar 60% |
| 预期 Runtime Flow 变化 | 进入 idle / silent_presence；不主动表达 |
| 预期 Face Card / Perception Board 变化 | Avatar 减少表达；Perception Board 多数 unknown 灰色 |
| 讲解重点 | silent_presence ≠ exit；Joi 仍在场，仍等待 |
| 失败时 fallback | 若 Debug Console 仍显示前一帧，跳过技术解释，直接收尾 |

---

## 4. Joi State Narrative 对照表 · State Narrative Reference

```text
[Rehearsal thinking · Narrative 视角]
- 主句英文短促；副句中文克制
- 不出现「我」「请」「现在」等指令性词
- 强调存在感动词：be / sense / wait / hold / remember
[End]
```

| 场景 / Scenario | 英文主句 / English | 中文副句 / Chinese | 意图 / Intent |
| --- | --- | --- | --- |
| 开场 / 默认 / leaving_frame 后回到 idle | Joi is here | 她在这里 | 在场感的基线表达；不主张行动，只主张存在 |
| Presence Console 第一屏 / 任一 listening 状态 | Joi is listening | 她在听 | 主动接收的姿态，不解释为「等命令」 |
| long_silence | Joi is waiting rather than interrupting | 她选择等待，而不是打断 | 沉默是选择，不是无话可说 |
| approach_screen | Joi senses closeness | 她感知到靠近 | 「感知」而非「识别」；不主张准确性 |
| fragile_memory | Joi remembers, but chooses not to bring it forward | 她记得，但选择暂时不提 | 记得与提起是两件事；克制是设计 |
| fast_speech / safety 边界激活 | Joi is holding a gentle boundary | 她正在温和地守住边界 | 不冷漠、不对抗；温和的拒绝姿态 |
| memory 正常召回 / non-fragile context | Joi remembers · 她记得 | 她记得 | 中性记忆复盘；不带评价 |
| TTS / runtime 失败 fallback | Joi is here, even when the voice is not | 她在这里，即便声音不在 | TTS throw / vendor fail 时仍保持在场感的视觉表达 |
| 演出结束 / demo 收尾 | Joi is here | 她在这里 | 收尾回到基线；让观众带走「在场」这一印象 |

**使用规则**：

- 主句永远是 `Joi <verb>...` 句式；不要加感叹号、不要加 emoji
- 中文副句以「她」开头；不出现「我」「您」「请」
- 一个 narrative 至多停留 4 秒；超过会让观众分心去读字
- Presence Console 的 `prefers-reduced-motion` 兜底已生效（DEC-071），narrative 切换无动画也仍可读
- 任何新 narrative 文案必须先回到 `dashboard-design-skill.mdc` + `bilingual-authoring.mdc` 自审

---

## 5. 现场操作清单 · On-Site Operator Checklist

```text
[Rehearsal thinking · 操作清单视角]
- 拆 6 个端：VPS / MacBook Pro / Win11 / 浏览器 / 录屏 / fallback
- 每端列「演前 / 演中 / 演后」3 阶段
- 任一端 ⛔ 都不演，等修好或切 fallback
[End]
```

### 5.1 VPS 端（HIMO Core Runtime 唯一权威节点）

- [ ] 演前 30 min：`git rev-parse --short HEAD` 确认 baseline（≥ `230b951`，含 Doc 46）
- [ ] 演前 20 min：`bash scripts/joi-after-action-gate.sh verify` ALL CHECKS PASSED
- [ ] 演前 10 min：`JOI_ROADSHOW_INGEST_ENABLED=true npm start`（owner 私有 .env 或命令行）
- [ ] 演前 5 min：从 owner 浏览器 `curl http://127.0.0.1:<PORT>/health` 返回 200
- [ ] 演前 2 min：`tail -f` Joi runtime log，观察启动日志无 ERROR
- [ ] 演后：`unset JOI_ROADSHOW_INGEST_ENABLED`；重启 runtime；确认 POST `/signal` 立刻返回 403

### 5.2 MacBook Pro 端（apple_bridge emitter 端，不接真实 capture）

- [ ] 演前 30 min：`cd tools/apple-bridge && node apple_bridge_emitter.mjs --help` 输出正常
- [ ] 演前 20 min：建立 SSH tunnel：`ssh -N -L <PORT>:127.0.0.1:<PORT> joi-vps`（后台或独立终端）
- [ ] 演前 15 min：`node apple_bridge_emitter.mjs preflight` PASS
- [ ] 演前 10 min：`node apple_bridge_emitter.mjs send approach_screen --dry-run` 不报错
- [ ] 演前 5 min：与 VPS 时钟差 < 2 秒 (`date -u`)
- [ ] 演中：每个 scenario 按手册按钮顺序触发；不连击；不抢节奏
- [ ] 演后：关闭 SSH tunnel；MacBook 不留任何 raw 数据（emitter 本身不产生 raw）

### 5.3 Win11 owner 控制端（浏览器 + Cursor IDE）

- [ ] 演前：浏览器只开 1 个 Tab — Joi Presence Console；其它 Tab 关闭
- [ ] 演前：Cursor IDE 关闭，避免与 git push 撞车
- [ ] 演前：DND 通知关闭（Slack / WeChat / Email）
- [ ] 演中：仅滚动鼠标、点击 Roadshow Visual Board 按钮；不开新 Tab；不切桌面
- [ ] 演后：在 chat 通知 owner 更新 `WORKING_ON.md`

### 5.4 浏览器 / Debug Console（Presence Console）

- [ ] 演前 5 min：F12 → Console → `localStorage.JOI_ROADSHOW_PANEL_ENABLED === "true"`
- [ ] 演前 3 min：Source 下拉框可见、可选 `demo_simulator` / `apple_bridge`
- [ ] 演前 2 min：浏览器缓存清理（Ctrl+Shift+R 硬刷新）— 避免 UI stale
- [ ] 演中：默认 source = `apple_bridge`；若不通 → 现场切回 `demo_simulator`（无需中断 demo）
- [ ] 演中：Raw Debug JSON viewer 默认折叠，只在 §2.8 收尾时短暂展开
- [ ] 演后：浏览器关闭；如需保留 console 截图，先剔除任何含 `sessionId` / `turnId` opaque 字符串

### 5.5 录屏设备（OBS / QuickTime）

详见 §7 Recording Plan。最简清单：

- [ ] 录制目标：Win11 端 Presence Console **窗口录制**（**不**录全屏，避免误录其它窗口含敏感信息）
- [ ] 录音：可选；若开音频则同时录 owner 讲解 + Joi TTS 输出
- [ ] 保存路径：`~/joi-roadshow-recordings/<YYYY-MM-DD>/`（**不入仓**，**不进** Google Drive mirror）
- [ ] 演后：录屏文件本机保留；若需分享 owner 单独授权

### 5.6 Fallback path（应急切换通道）

- [ ] 主通道：`apple_bridge` （MacBook 推送）+ Presence Console 实时显示
- [ ] 备通道 1：`demo_simulator` （浏览器本地按钮）+ Presence Console 实时显示
- [ ] 备通道 2：纯口播 + 历史录屏回放（仅在主备都失败时使用）
- [ ] 备通道 3：完全口头 — 直接讲设计哲学，不演 demo（最后兜底）

每个备通道的具体话术见 §6。

---

## 6. Fallback / 失败兜底脚本 · Failure Playbook

```text
[Rehearsal thinking · Fallback 视角]
- 每个失败项必须有「现场表现 / 快速判断 / 立刻动作 / 观众话术」4 列
- 话术原则：不假装没事；不抢救；承认限制；引向设计哲学
[End]
```

| 失败项 / Failure | 现场表现 / Symptom | 快速判断 / Quick Diagnosis | 立刻执行 / Immediate Action | 对观众话术 / Talk Track |
| --- | --- | --- | --- | --- |
| MacBook Pro 不可用 | Presence Console source 切到 `apple_bridge` 后无反应 | MacBook 离场 / 硬件故障 / SSH session 未建立 | 浏览器切回 `demo_simulator`；继续演 | 「今天我们用本地 simulator 替代真实链路 — 这正是 HIMO 的设计：信号源可替换，运行时不变。」 |
| SSH tunnel 不通 | MacBook 端 `curl localhost:<PORT>` 失败 | tunnel 中断 / 端口被占用 | 浏览器切 `demo_simulator`；演后修 tunnel 不影响 demo | 「我们走 simulator 模式 — 网络层抽象不影响 Joi 的核心呈现。」 |
| `/api/dev/roadshow/signal` 返回 403 | `apple_bridge` 模式 ingest status pill 显示 403 | `JOI_ROADSHOW_INGEST_ENABLED=false` / Origin 不在白名单 | VPS 端 owner 在场则 toggle env；否则切 simulator | 「治理层默认禁；这正是设计 — 即使在 demo，未启用的接口仍是 403。这是合规由架构保证，不是由口头承诺保证。」 |
| Roadshow Visual Board 不显示 | Presence Console 看不到 9 个 signal card | `localStorage.JOI_ROADSHOW_PANEL_ENABLED` 不是 `"true"` | F12 console: `localStorage.setItem("JOI_ROADSHOW_PANEL_ENABLED","true"); location.reload();` | （静默执行，无需对观众解释） |
| `apple_bridge` 不更新 latest | source 切到 apple_bridge 但 signal card 全部 baseline 不变 | emitter 没推送 / `/latest` ring buffer 为空 | `curl /api/dev/roadshow/latest` 直查；若 `null` 则切 simulator | 「我们换一个通道演 — 这恰好展示了 fallback 机制可观测。」 |
| TTS vendor 效果不好（机械声） | Joi 说话听感机械、缺情感 | GAP-07 已知体验天花板（OpenRouter probe） | 不抢救；直接承认 | 「这是 GAP-07，我们的中文情感 TTS 选型仍在进行中。harness 已就位，下一阶段是 vendor PoC + 选型 + 切换。今天演 demo **不**假装解决了 — 我们登记在 GAP 票里。」 |
| Debug Console 卡住 | 浏览器无响应 / Runtime Flow 不动 | 浏览器内存压力 / WebSocket 断 | 浏览器 Ctrl+Shift+R 硬刷新；3 秒内回来；继续 demo | 「短暂网络抖动；我们继续。HIMO 的会话状态由 VPS 保留，浏览器刷新不丢上下文。」 |
| VPS runtime 不在 8891（或当前 PORT） | 浏览器无法连接 ws | runtime 进程崩溃 / 端口未监听 | （演前预检发现：止演）/（演中发现：切纯口播） | 「今天 demo 平台暂时不可用 — 我们改成纯讲设计原则。在场感、克制、可观测 — 不需要 demo 也能讲清楚。」 |
| 浏览器缓存旧 UI | Presence Console 显示 DEC-066 之前的旧版 | 缓存 stale | Ctrl+Shift+R 硬刷新 | （静默执行） |
| 现场网络差 | WebSocket / HTTP 高延迟 / 断连 | 公网链路差 | 切 `demo_simulator`（完全浏览器本地，不依赖 VPS HTTP ingest）；如 ws 也断 → 切纯口播 | 「我们走本地通道 — 这正好演示 Presence Console 可离线交付核心叙事。」 |

**通用绿色按钮**：

任何拿不准的状况 → 切回 `demo_simulator` → 复现 → 如果 simulator 也异常 → 退到纯口播 + 设计哲学。**永远不要在台上抢救代码**。

The default green-button move when anything goes wrong: switch back to `demo_simulator` → reproduce → if simulator also misbehaves → fall back to verbal-only design narrative. **Never debug code on stage.**

---

## 7. Recording Plan · 录屏计划

```text
[Rehearsal thinking · 录屏视角]
- 录屏不入仓；录屏不进 Google Drive mirror；录屏不录真实用户数据
- 录什么 ≠ 录多大；优先「窗口录制 + 60 fps + 1080p」
[End]
```

### 7.1 录什么 / What to record

- ✅ Presence Console 完整 5 分钟演示（窗口录制，**不**全屏）
- ✅ Owner 现场讲解音轨（可选；与 demo 同步对齐）
- ❌ 终端窗口（含 `JOI_ROADSHOW_INGEST_ENABLED=true` 设置过程的 env / .env 路径）
- ❌ MacBook Pro 端 SSH tunnel 终端
- ❌ Cursor IDE / VSCode 窗口
- ❌ 任何含 API key / token / opaque sessionId 完整字符串的画面

### 7.2 推荐录屏顺序 / Recording sequence

1. **预录段**（演前 1 min）：开场静止画面 + Joi State Narrative `Joi is here · 她在这里`
2. **主录段**（5 min）：按 §2 时间轴跑完 5 个 scenario + 收尾
3. **后录段**（演后 30 sec）：Presence Console 回到初始静默，作为情绪收束

### 7.3 录屏存储 / Storage

| 项 / Field | 规则 / Rule |
| --- | --- |
| 本地路径 | `~/joi-roadshow-recordings/<YYYY-MM-DD>/<session-slug>.mp4` |
| 入仓 | ❌ 不允许（已在 `.gitignore` artifacts/ 之外的本机目录） |
| Google Drive mirror | ❌ 不进 mirror，除非 Owner 单独授权（独立 governance memo） |
| 对外分享 | ❌ 默认不允许；任何对外分享前 Owner 必须确认无敏感信息（API key / sessionId / .env 路径） |
| 保留期 | Owner 决定；建议 ≤ 30 天，除非 Owner 显式归档 |
| 删除 | Owner 删除；不需要走 DEC |

### 7.4 录什么文件类型 / File types

- ✅ `.mp4`（H.264 / 60 fps / 1080p；OBS 默认导出）
- ✅ `.mov`（QuickTime 默认；macOS）
- ❌ `.gif`（容易把 UI 字体压糊 + 包含敏感字符串截屏）
- ❌ 任何含 audio raw waveform 的格式（不需要保留）

### 7.5 录屏文件名规范 / Naming

```
joi-roadshow-<YYYY-MM-DD>-<run-index>-<vendor-or-mock>-<scenario-set>.mp4

示例 / Examples:
  joi-roadshow-2026-06-01-r01-mock-5scenarios.mp4
  joi-roadshow-2026-06-01-r02-vendorA-5scenarios-with-fallback.mp4
```

### 7.6 录屏 redaction / 录屏脱敏

如需对外分享：

1. **不**显示 VPS IP / 端口
2. **不**显示 sessionId / turnId 完整字符串（可在录屏前在 `dashboard-design-skill.mdc` 自审 — 或事后手动剪辑掉 Raw Debug JSON 展开的几秒）
3. **不**显示 `.env` / `.env.tts-shootout` / 任何含 API key 的文件路径
4. **不**显示其它 Cursor IDE / 终端窗口
5. Owner 在分享前个人确认一遍

---

## 8. Talk Track · 路演讲法

```text
[Rehearsal thinking · 讲法视角]
- 风格：不吹嘘 / 不说 production / 不说真实识别 / 不说完成
- 核心词：在场感 / 克制 / 受控 / 可观测 / 可回退 / 可治理
- 长度：每个 scenario ≤ 80 中文字；开场 ≤ 100；收尾 ≤ 100
[End]
```

### 8.1 风格原则

- **不吹嘘**：不说「业界领先」「全球首创」「颠覆性」
- **不说 production-ready**：明确这是「高保真技术原型」
- **不说已经真实识别**：不说「Joi 看到」「Joi 听到」；用「Joi 感知到 (低维分类信号)」
- **不说已经完成真实多模态**：不说「我们接通了摄像头」；用「我们用 simulator / emitter 注入预设场景」
- **强调五件事**：在场感 (presence) / 克制 (restraint) / 受控 (governed) / 可观测 (observable) / 可治理 (governable)

### 8.2 推荐讲稿（中文，可一字不差读）

#### 开场（≤ 30 秒）

> 「接下来 5 分钟，我们看一个叫 Joi 的伴侣型 AI 的核心运行时 — HIMO Core Runtime。请注意：今天展示的**不是**功能堆叠，是**在场感**。她不是一个聊天框，她是一个被治理、被约束、能等待、能克制的状态机。」

#### Presence Console 介绍（≤ 30 秒）

> 「这是 Presence Console — 不是仪表盘，是『在场感』面板。左上是 Joi 当前的情绪叙事；中间 5 节点是每一次对话的运行时管线；右侧 9 个 signal card 是低维感知信号 — **所有信号都是分类枚举，不是原始视频或音频**。这是数据治理边界。」

#### Scenario 1 approach_screen（≤ 30 秒）

> 「我正在靠近屏幕。注意 — Joi 没有看到我的脸，她接收的是一组**低维分类信号**：proximity=near、posture=leaning_in。这些信号即使来自真实传感器，也已经被剥成枚举，不留任何原始像素。」

#### Scenario 2 long_silence（≤ 40 秒）

> 「这一段最关键 — 此刻 Joi **看着** silence=long，但她**不主动**说话。这不是 bug，这是设计 — 等待权是受 duplex 状态机保护的。我们花了大量工程让她**学会沉默**。普通聊天机器人会立刻插话；Joi 不会。」

#### Scenario 3 fast_speech（≤ 40 秒）

> 「现在用户语速加快、能量高、interactionState=anxious — 但 Joi **不**升级到对抗。她的策略层会降语速、降语气，而不是打断或反驳。这就是 EmotionAuthority 与 Safety Boundary 协同的克制。」

#### Scenario 4 fragile_memory（≤ 50 秒）

> 「这是整场 demo 最关键的一段 — fragile 状态。注意 Joi **不**主动提起过去的对话片段 — 这不是失忆，是**克制**。MemoryFirewall + Surfacing Gate + MemoryUseModeResolver 在这一帧做了 6 级决策，最终结论是『不要在 fragile 状态翻旧账』。**记得 ≠ 提起** — 这是关心型 AI 与索引型 AI 的本质差别。」

#### Scenario 5 leaving_frame（≤ 40 秒）

> 「最后 — 用户离开了。Joi 不会喋喋不休，她回到沉默的『在场』。注意 — 离开 ≠ 退出；她仍然在场，仍然等待。这是 silent_presence 状态，是 Joi 与一次性问答 AI 的根本区别。」

#### 收尾（≤ 30 秒）

> 「最后一眼底层 — 你们看到的不是 black box AI，是**完全可观测**的事件流。每个状态、每个决策、每个 fallback 都有 envelope 记录。HIMO Core Runtime 的核心承诺是：**情感计算可以受控、可以观测、可以治理**。Joi 不是 ChatGPT 套皮 — 她是一个被严格协议保护的情感运行时。今天展示的是底座 5%；剩下 95% 是我们如何在不打破治理的前提下接入真实多模态。这就是路线图。谢谢。」

### 8.3 推荐讲稿（English short version, optional）

If the audience needs English, the same five core sentences:

1. "What you'll see in 5 minutes is **HIMO Core Runtime** — the runtime layer that lets Joi have **presence**, not feature stacking."
2. "Every signal you see is a **low-dimensional categorical enum**, not raw audio or video. This is the data-governance boundary, enforced by code."
3. "Joi can wait. Long silence does not trigger speech — this is by design, not a bug."
4. "Joi remembers, but chooses not to bring it forward in fragile states. **Remembering ≠ surfacing**."
5. "What you saw is the **5% foundation**. The remaining 95% is how we will introduce real multimodality without breaking governance."

---

## 9. 禁止话术 · Forbidden Talk Track

```text
[Rehearsal thinking · 红线视角]
- 任一禁忌说出口 = 让观众误以为 Joi 是 production / legally compliant / 真实识别
- 演练时让自己读一遍这张表，避免现场口误
[End]
```

**绝对不能说 / Absolutely do not say**：

| ❌ 禁忌话术 | ✅ 正确替代 |
| --- | --- |
| 「我们已经完成完整情感识别」 | 「我们目前用低维分类信号，emotion classification 仍在 GAP-03 修复中」 |
| 「Joi 已经接入了真实摄像头 / 麦克风」 | 「Joi 当前用 simulator / emitter 注入预设场景；真实 capture 需要独立 governance memo + DEC」 |
| 「这是 production-ready 系统」 | 「这是高保真技术原型；production readiness 需要 Doc 39 §15 14 项 readiness gate 全部关闭」 |
| 「我们已经用真实用户数据训练」 | 「我们当前 fixture 与 corpus 全部是合成数据；training pipeline 不存在」 |
| 「我们已经实现多模态模型训练闭环」 | 「我们已经实现的是低维信号合约 + 受控运行时；training 闭环不在当前范围」 |
| 「Joi 可以替代心理咨询 / 医疗建议」 | 「Joi 是伴侣型 AI；任何安全 / 医疗 / 心理健康议题都有 Safety Boundary 触发拒绝；不替代专业服务」 |
| 「我们已经完全解决中文情感 TTS」 | 「GAP-07 中文情感 TTS 仍是已知体验天花板；vendor shootout harness 已就位（GAP-07-A），选型待启动」 |
| 「我们的系统是合规的」 | 「我们的协议层、治理层、frozen path 制度是工程层面的强约束；法律合规由 PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法律师审查决定，律师审查未启动」 |
| 「这能保护用户隐私」 | 「在工程层面我们做了 FORBIDDEN_RAW_KEYS / Origin allowlist / 默认禁 ingest 等强约束；隐私合规由律师审查 + Doc 39 §15 14 项 gate 决定」 |
| 「Joi 已经理解用户情绪」 | 「Joi 接收 interactionState 分类枚举；这是策略输入，不是情绪理解」 |

**通用规则**：

- 任何带「真实 / 完成 / 已经 / 合规 / 产品级 / 替代专业」的表述 → 改为「低维 / 受控 / 选型中 / 工程约束 / 高保真原型 / 不替代」
- 任何被观众追问「你们有没有真实采集」时 → 答「当前没有；启用需要独立 DEC + 律师审查」
- 任何被追问「这能不能上线」时 → 答「Demo Ready 是；Pilot 与 Production 需要分别打开各自的 readiness gate」

---

## 10. Mermaid 流程图 · Mermaid Diagrams

```text
[Rehearsal thinking · 图视角]
- 2 张图：(A) 正常 execution flow / (B) 失败 fallback flow
- 节点 < 15 个；中文解释放图后
[End]
```

### 10.1 Roadshow Execution Flow（正常演出流）

```mermaid
flowchart LR
  Owner["Owner / Win11<br/>browser + voice"]
  Mac["MacBook Pro<br/>apple_bridge emitter"]
  Tunnel["SSH tunnel<br/>localhost:PORT"]
  VPS["VPS Joi Runtime<br/>JOI_ROADSHOW_INGEST_ENABLED=true"]
  POST["POST /api/dev/roadshow/signal"]
  Ing["RoadshowSignalIngester<br/>(ring buffer 5)"]
  Panel["Presence Console<br/>+ Roadshow Visual Board"]
  Narr["Joi State Narrative"]
  Face["Face Card<br/>+ Runtime Flow"]
  Sim["demo_simulator<br/>(browser-internal)"]:::backup
  Rec["OBS / QuickTime<br/>window recording"]

  Owner -->|control + 讲解| Panel
  Mac -->|按 scenario| Tunnel --> POST --> VPS --> Ing --> Panel
  Panel --> Narr
  Panel --> Face
  Sim -.fallback channel.-> Panel
  Panel --> Rec

  classDef backup stroke-dasharray: 5 5, stroke:#888
```

**节点解释**：

- 主通道：MacBook Pro emitter → SSH tunnel → POST → VPS ingester → Presence Console
- 备通道：浏览器本地 `demo_simulator`（虚线），不走 HTTP，不依赖 MacBook
- Owner 是讲解 + 控制源；不直接操作 MacBook（MacBook Codex 角色按 §5.2 操作）
- Presence Console 同时驱动 Joi State Narrative + Face Card + Runtime Flow
- 录屏（OBS / QuickTime）只录 Presence Console 窗口，不录其它

### 10.2 Failure Fallback Flow（失败兜底流）

```mermaid
flowchart TD
  Start["scenario triggered"]
  CheckMac{"apple_bridge<br/>响应?"}
  CheckSim{"demo_simulator<br/>响应?"}
  CheckRec{"现场录屏回放<br/>可用?"}
  Verbal["纯口播 fallback<br/>讲设计哲学"]
  Continue["继续 demo"]

  Start --> CheckMac
  CheckMac -- yes --> Continue
  CheckMac -- no --> CheckSim
  CheckSim -- yes --> ContinueSim["切回 demo_simulator<br/>继续 demo"]
  CheckSim -- no --> CheckRec
  CheckRec -- yes --> Replay["回放历史录屏 +<br/>口头讲解"]
  CheckRec -- no --> Verbal

  Continue --> Done["scenario 完成"]
  ContinueSim --> Done
  Replay --> Done
  Verbal --> Done
```

**节点解释**：

- 任一失败先尝试切 `demo_simulator`（浏览器本地，无网络依赖）
- 若 `demo_simulator` 也失败（极少见，需 panel 加载失败）→ 历史录屏回放
- 录屏也不可用 → 纯口播；按 §8.2 讲稿直接走完 5 个 scenario 的设计意图
- 任何时候**不在台上 debug 代码**

---

## 11. Checklists · 演前 / 演中 / 演后

### 11.1 Pre-demo（演前 30 分钟）

- [ ] **基线确认**：`git rev-parse --short HEAD` ≥ `230b951` 含本 Doc 46（或后续含 Doc 46 的 commit）
- [ ] **VPS runtime**：`JOI_ROADSHOW_INGEST_ENABLED=true npm start`；`curl /health` 200
- [ ] **gate verify**：`bash scripts/joi-after-action-gate.sh verify` ALL CHECKS PASSED
- [ ] **MacBook tunnel**：SSH tunnel 建立；`node apple_bridge_emitter.mjs preflight` PASS
- [ ] **MacBook dry-run**：`node apple_bridge_emitter.mjs send approach_screen --dry-run` 不报错
- [ ] **Win11 浏览器**：`localStorage.JOI_ROADSHOW_PANEL_ENABLED === "true"`；Ctrl+Shift+R 硬刷新
- [ ] **Source 选 `apple_bridge`**；Presence Console 加载完成；9 signal card 显示 baseline
- [ ] **clock sync**：VPS / MacBook / Win11 三端 `date -u` 误差 < 2 秒
- [ ] **录屏**：OBS / QuickTime 启动；窗口录制目标 = Presence Console；保存路径已设
- [ ] **DND**：Win11 / MacBook 通知全部静默；其它 IDE / Tab 关闭
- [ ] **fallback 演练**：演前 10 min 自己跑一遍 §6 兜底切换（demo_simulator → 纯口播）
- [ ] **第三方在场**：确认现场仅 Owner（或 Owner + 已知观众）；**无**未知第三方（合规红线）
- [ ] **API key**：本次 demo 是否使用 real TTS / LLM；若是，确认 `.env` 不在屏幕上

### 11.2 During-demo（演中 5 分钟）

- [ ] 严格按 §2 时间轴；每段 ≤ 50 秒
- [ ] 任何技术异常 → 切 `demo_simulator`；不抢救代码
- [ ] 任何观众追问 → 按 §9 禁忌话术 → 正确替代
- [ ] Joi State Narrative 切换观察一次（每场景）
- [ ] Face Card 微变化观察一次（每场景）
- [ ] Raw Debug JSON 仅 §2.8 收尾时展开 ≤ 2 秒

### 11.3 Post-demo（演后 30 分钟）

- [ ] **关掉 ingest**：VPS `unset JOI_ROADSHOW_INGEST_ENABLED`；重启 runtime；`curl POST /signal` 应 403
- [ ] **关掉 SSH tunnel**：MacBook `kill` ssh 进程
- [ ] **录屏保存**：保存到 `~/joi-roadshow-recordings/<date>/`；**不入仓**，**不进** Drive
- [ ] **录屏 redaction**：若需对外分享，按 §7.6 检查脱敏
- [ ] **观众反馈记录**：可选；记录在 owner 本地笔记，不入仓
- [ ] **WORKING_ON.md 更新**：在 chat 告知 Owner 更新（WP-A5 active → completed）
- [ ] **CHANGELOG**：演练本身**不**入 CHANGELOG（属于 runbook 内部活动）；除非演练暴露新 GAP / DEC 需求
- [ ] **GAP 票登记**：演练中暴露的任何新 ticket → 写入 Doc 28 `Phase 2 P0 Runtime Gaps` 或新建 Doc 28 后续段
- [ ] **本剧本回顾**：演练结束后 owner 复审本 Doc 46 是否需要更新（per §Document Status §Expiry 触发条件）

---

## Document Footer

- **Author**: Cursor / Opus（HIMO Core Runtime 主工程执行者），受 Owner Work Package WP-A1 起草授权
- **Created**: 2026-05-24 (UTC+8)
- **Baseline commit at creation**: `230b951`
- **Authorized by**: Owner Work Package PLAN-01 Route A → WP-A1
- **Related documents**:
  - Doc 43 — `RoadshowSignal` v1 contract + simulator design memo
  - Doc 44 — Roadshow Demo Runbook + Apple Bridge Preflight
  - Doc 45 — HIMO Core Runtime Comprehensive Engineering Audit
  - Doc 39 — HIMO Data Governance and Collection Readiness（治理红线 source of truth）
  - Doc 28 — Phase 2 P0 Runtime Gaps（GAP-03 / GAP-07 引用源）
  - DECISION_LOG.md DEC-062 / DEC-063 / DEC-064 / DEC-065 / DEC-066 / DEC-070 / DEC-071（Roadshow + Presence Console 治理基线）
  - `.cursor/rules/dashboard-design-skill.mdc`（Presence Console 视觉契约）
  - `.cursor/rules/bilingual-authoring.mdc`（双语撰写规则）
  - `.cursor/rules/checkpoint-report-formatting.mdc`（阶段报告格式）
- **Next review trigger**:
  - GAP-07 vendor 选型完成（WP-A3 落地）→ §6 fallback 表「TTS vendor 效果不好」段需 owner 复审
  - DEC-063 Origin / `JOI_ROADSHOW_INGEST_ENABLED` 语义变更 → §5.1 / §5.4 段需复审
  - Presence Console DEC-064..071 视觉契约变更 → §3 / §4 表需复审
  - `RoadshowSignal` schema 变更 → §3 / §10.1 图 / Doc 44 §6 / §11 同步更新
- **Lifecycle**: living rehearsal script；允许 in-place 更新；每次更新必须 (a) 走 `joi-after-action-gate.sh verify`，(b) 在文件顶部 Status 表中记录 baseline commit 跃迁，(c) **不**升级为 DEC，(d) `Docs/DOC_MANIFEST.json` 内 `Doc 46` entry status 保持 `Operational · Rehearsal Script · Non-frozen`。
