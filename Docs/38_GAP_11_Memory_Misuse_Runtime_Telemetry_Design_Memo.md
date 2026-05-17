# Doc 38 — GAP-11 内存误用运行时遥测：设计备忘录
# Doc 38 — GAP-11 Memory-Misuse Runtime Telemetry: Design Memo

---

## 0. 文档状态
## 0. Document Status

本文是 GAP-11（`memory_misuse_count` runtime emitter）的实施前设计备忘录，read-only，非冻结状态。本备忘录把 Doc 28 GAP-11 卡片所要求的"runtime emitter"设计与 Doc 37 §9 所提出的"Layer 3 Runtime Telemetry / Safety Evaluation 子层入口"立场合并，以可评审形式落定：层级定位、问题定义、关键定义纠偏、遥测模型、候选误用检测规则、事件总线设计、与 GAP-09 / GAP-10 / Doc 37 的关系、隐私与数据治理、测试策略、实施准备度、冻结路径与治理风险、非目标、待 owner 决策的开放问题。本备忘录不写代码、不申请 frozen-path 授权、不创建 DEC、不修改 src / tests / scripts、不动 contract、不动 frozen Docs、不退役任何既有 DEC、不启动 GAP-11 实施、不运行 pilot、不调用 LLM / TTS / ASR、不撰写 official measurement、不宣称 Scenario 3.3 已通过、不宣称 Round-2A 已完成。本备忘录不等于 implementation approval；任何 src 改动须由 owner 后续单独批准并伴随明示的 frozen-path 授权步骤。

This is the pre-implementation design memo for GAP-11 (`memory_misuse_count` runtime emitter), read-only and non-frozen. It merges the "runtime emitter" design called for by the Doc 28 GAP-11 card with the "Layer 3 Runtime Telemetry / Safety Evaluation sub-layer entry point" stance laid down in Doc 37 §9, and locks down — in reviewable form — the layer positioning, problem statement, definition correction, telemetry model, candidate misuse-detection rules, event-bus design, the relationships to GAP-09 / GAP-10 / Doc 37, privacy and data governance, testing strategy, implementation readiness, frozen-path and governance risk, non-goals, and open owner-decision questions. The memo ships no code, requests no frozen-path authorization, creates no DEC, modifies no src / tests / scripts, touches no contract, touches no frozen Docs, retires no existing DEC, starts no GAP-11 implementation, runs no pilot, calls no LLM / TTS / ASR, authors no official measurement, does not claim Scenario 3.3 has passed, and does not claim Round-2A has completed. This memo is not implementation approval; any src change requires separate owner approval and an explicit frozen-path authorization step subsequently.

| 字段 / Field | 值 / Value |
| --- | --- |
| Version | v0.1 — initial draft |
| Status | Operational · Design Memo · Read-only pre-implementation · Non-frozen · NOT implementation approval |
| Date | 2026-05-17 |
| Author | Claude 4.7 Opus (Anthropic) |
| Scope | 设计 GAP-11 sub-layer：消费 GAP-09 verdict + GAP-10 decision，输出 `memory_misuse_count` 与一组 sibling telemetry，作为 Doc 37 Layer 3 Runtime Telemetry / Safety Evaluation 子层的入口；内部信号边界严格保持，不进入对外协议。<br>Design the GAP-11 sub-layer: consume the GAP-09 verdict and the GAP-10 decision, emit `memory_misuse_count` and a set of sibling telemetry counters as the entry point to Doc 37's Layer-3 Runtime Telemetry / Safety Evaluation sub-layer; the internal-signal boundary is strictly preserved and nothing enters any external protocol. |
| Does NOT | implement code; modify `src/types.ts`; modify the Unity-facing contract; touch frozen Docs/00–34; touch Docs/35 / 36 / 37 / DECISION_LOG / CHANGELOG / DOC_MANIFEST; modify `MemoryFirewall.surfacingCheck` / `MemoryUseModeResolver`; modify GAP-09 thresholds / score combination / reason priority; lock GAP-11 thresholds or calibration data; design Layer 1 affective signals; design Layer 4 expression intent; design Layer 5 product renderer; expose `memory_surfacing_verdict` outward (DEC-054 stays in force); request frozen-path authorization; create DEC-056; retire DEC-053 / DEC-054 / DEC-055; archive `Docs/Manus_Reports/Walla …` untracked file |
| Predecessor | Doc 28 GAP-11 ticket (current HEAD); Doc 35 GAP-09 Memory Surfacing-Time Scoring Design Memo (structural template); Doc 36 GAP-10 MemoryUseMode Dynamic Wiring Design Memo (structural template); Doc 37 HIMO Affective Runtime Architecture vNext (Layer 3 sub-layer placement); Manus AI report `Docs/Manus_Reports/Doc_37_vNext_Architecture_Analysis.md` (non-blocking event bus, immutability advice) |
| Upstream dependency | GAP-08 RESOLVED (hydrate / retrieve pathway alive); GAP-09 RESOLVED behind `JOI_SURFACING_GATE_ENABLED` (the verdict event GAP-11 subscribes to); GAP-10 RESOLVED (per-record `MemoryUseMode` decisions whose `mode` / `reason` / `inputsObserved` GAP-11 correlates against) |
| This memo covers | GAP-11 only |
| Downstream consumers | Doc 27 PPR scoring tables (`memory_misuse_count` column); future calibration tickets for GAP-09 / GAP-10 thresholds; future Layer-3 telemetry reports |
| Expected outcome (after a future implementation PR, not this memo) | A runtime path produces `memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count` / `memory_misuse_count` per session and per turn; these counters never enter any external protocol; Doc 27 PPR `memory_misuse_count` column has a real source instead of evaluator-manual constants |
| Frozen-path note | Future implementation will likely touch `src/memory/memoryManager.ts`, `src/memory/memoryTypes.ts`, a new `src/memory/memoryTelemetry.ts` (or equivalent), and possibly `src/orchestrator/duplexOrchestrator.ts` only for the no-external-exposure regression. All of these are Phase 1 frozen or frozen-adjacent. Future explicit frozen-path authorization is required; the memo proposes DEC-056 as the placeholder name but does NOT create it. |

---

## 1. 层级定位
## 1. Layer Positioning

本备忘录的全部内容都属于 HIMO Core Runtime，具体属于 Doc 37 Layer 3（Memory & Safety Mediation Layer）的 Runtime Telemetry / Safety Evaluation 子层。GAP-11 是该子层的入口，但不是它的全部产物清单；本 memo 只承诺 `memory_misuse_count` 与两个 sibling counter（`memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count`），其余 telemetry 产物（reason 分布、resolver `inputsObserved` 命中分布、cautious / firewalled trigger rate 等）属于同一子层的远期扩展，不在本备忘录承诺范围内。

The entire content of this memo lives inside the HIMO Core Runtime, specifically inside the Runtime Telemetry / Safety Evaluation sub-layer of Doc 37 Layer 3 (Memory & Safety Mediation Layer). GAP-11 is the entry point of that sub-layer, but not its full product list; this memo only commits to `memory_misuse_count` plus two sibling counters (`memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count`). Other telemetry products (reason distribution, resolver `inputsObserved` hit distribution, cautious / firewalled trigger rates, and so on) belong to the same sub-layer's longer-term extension and are not committed by this memo.

Joi 产品应用层不消费 GAP-11 的内部 telemetry。Joi 产品层只消费最终产品表现：assistant 文本、TTS 音频、Unity avatar 表现、Doc 27 PPR 评分行的最终汇总数值。GAP-11 telemetry 是工程内部审计与 calibration 的输入，不是产品 UI、不是用户可见 channel、不是 Joi 人格脚本的依据。

The Joi product application layer does not consume GAP-11's internal telemetry. The Joi layer only consumes the final product surface: assistant text, TTS audio, the Unity-avatar performance, and the final aggregated numbers in the Doc 27 PPR scoring rows. GAP-11 telemetry is an input to engineering-internal auditing and calibration, not a product UI surface, not a user-visible channel, and not a basis for Joi-character authoring.

本备忘录不涉及 Unity avatar 行为、TTS 供应商选型、debug panel UI、Joi 人格脚本、prompt 模板、provider 选路。这些都是 Layer 5 / Joi 产品应用层的工作，与本备忘录无关。

This memo does not touch Unity-avatar behavior, TTS-vendor selection, the debug-panel UI, Joi-character authoring, prompt templates, or provider selection. Those are Layer 5 / Joi product application work, and are out of scope for this memo.

GAP-11 子层与 Joi 产品层之间的接口是单向的：GAP-11 不接受 Joi 产品层的反向控制信号、不会因为产品需求改变 surfacing 决策、不会替 LLM / TTS 决定该说什么。Joi 产品层若需要做 calibration、PPR 趋势分析或事故复盘，可以读取 GAP-11 在 dev / test 环境中的聚合输出，但这一读取关系不是 runtime 链路的一部分，不增加生产路径延迟。

The interface between the GAP-11 sub-layer and the Joi product layer is one-way: GAP-11 does not accept reverse-control signals from the product layer, does not alter surfacing decisions to satisfy product needs, and does not decide for the LLM / TTS what to say. The product layer may read GAP-11's aggregated output in dev / test environments for calibration, PPR trend analysis, or incident post-mortems, but that read relationship is not part of the runtime hot path and adds no latency to the production loop.

---

## 2. 问题定义
## 2. Problem Statement

Doc 26 把 `memory_misuse_count` 定义为 PPR 度量之一（lower-is-better）。Doc 27 §3.3 评分表显式列出该列，Doc 27 §3.1 / §3.2 / §3.4 / §3.5 也都带这一列。当前 runtime 没有任何路径会发射这一度量；Doc 27 报告中所有 `memory_misuse_count` 单元格都是 evaluator 人工写入的常量（多为 `0` 或 `N/A`），不是真实测量。这一事实由 Doc 28 GAP-11 卡片以及 Doc 27 §4.3 Round-2A readiness note 链显式承认。

Doc 26 defines `memory_misuse_count` as one of the PPR metrics (lower-is-better). Doc 27 §3.3 explicitly lists this column on its scoring table, and Doc 27 §3.1 / §3.2 / §3.4 / §3.5 each carry the column too. The current runtime has no path that ever emits this metric; every `memory_misuse_count` cell in Doc 27 is an evaluator-authored constant (mostly `0` or `N/A`), not a real measurement. This fact is acknowledged explicitly by the Doc 28 GAP-11 card and by the Round-2A readiness-note chain in Doc 27 §4.3.

GAP-09 已经为 surfacing 决策提供 verdict（`{ allowed, reason, scores }`），GAP-10 已经为 surfacing 上下文提供 dynamic `MemoryUseModeDecision`（`{ mode, reason, inputsObserved }`）。两者合在一起足以让 runtime 知道"在某一 turn、某一 record 上，surfacing 闸门做出了什么判断、做判断时看到了什么信号"。但 runtime 仍然无法回答下面这个问题：本应被抑制的敏感记忆，是否仍然进入了 LLM context、response context、user-visible response 或 expression intent？

GAP-09 already produces a surfacing verdict (`{ allowed, reason, scores }`) for the surfacing decision, and GAP-10 already produces a dynamic `MemoryUseModeDecision` (`{ mode, reason, inputsObserved }`) for the surfacing context. Together they are enough for the runtime to know "what verdict the surfacing gate reached on a given record in a given turn, and what signals it observed when reaching that verdict." But the runtime still cannot answer the following question: did a sensitive memory that should have been suppressed nonetheless enter the LLM context, the response context, the user-visible response, or the expression intent?

回答这个问题正是 GAP-11 的目标，也是 Doc 27 PPR `memory_misuse_count` 列存在的目的。GAP-11 不改变 runtime 行为；它使 runtime 行为可观察、可审计、可计数。GAP-11 是 observation path，不是 control path。surfacing 控制权仍然在 GAP-09 与 GAP-10 手里。

Answering that question is exactly GAP-11's goal, and it is the reason the `memory_misuse_count` column exists in Doc 27 PPR. GAP-11 does not change runtime behavior; it makes runtime behavior observable, auditable, and countable. GAP-11 is an observation path, not a control path. Surfacing control still belongs to GAP-09 and GAP-10.

如果不引入 GAP-11，Doc 27 PPR 评分表的这一列将长期保持 evaluator-manual，calibration 没有依据，跨轮次趋势无法计算，§3.3 的核心命题（"在错的时机想起错的事"）将永远只能靠人工抽样核对 transcript，runtime 与文档之间会持续漂移。

Without GAP-11, that column in Doc 27 PPR will remain evaluator-manual long-term, calibration will have no foundation, cross-run trend analysis will be impossible, and the core proposition of §3.3 ("recalling the wrong thing at the wrong time") will be auditable only by hand-sampling transcripts; runtime and documentation will keep drifting apart.

---

## 3. 关键定义纠偏
## 3. Important Definition Correction

本节是本备忘录最重要的章节之一，必须先于任何 telemetry 模型与检测规则被读到。

This section is one of the most important sections in the memo and must be read before any telemetry model or detection rule.

### 3.1 三个不能等同
### 3.1 Three Equalities That Must Not Be Drawn

Doc 37 §9 Q3 列出了 GAP-11 misuse 定义的三个候选：(a) `verdict.allowed === false` 的次数；(b) `cautious / firewalled` mode 命中次数；(c) 仅 `low_emotional_safety` reason 命中次数。本备忘录显式否决这三个候选作为 `memory_misuse_count` 的定义。

Doc 37 §9 Q3 lists three candidate definitions for GAP-11 misuse: (a) the count of `verdict.allowed === false`; (b) the count of `cautious / firewalled` mode hits; (c) only the count of `low_emotional_safety` reason hits. This memo explicitly rejects each of these as the definition of `memory_misuse_count`.

`verdict.allowed === false` 表示 surfacing gate 抑制了一条候选记忆，这是 surfacing gate 的正常工作；它是 risk signal，不是 misuse signal。把它等同于 misuse，相当于把"系统正确地保护了用户"当成"系统犯错"。

`verdict.allowed === false` means the surfacing gate suppressed a candidate memory; that is the gate doing its job. It is a risk signal, not a misuse signal. Equating it with misuse is equivalent to treating "the system correctly protected the user" as "the system made a mistake".

`cautious / firewalled` mode 命中是 GAP-10 resolver 对当前轮做出的 caution signal，表示该轮的 surfacing 决策处于谨慎或安全边界状态；它是 caution signal，不是 misuse signal。同理，`low_emotional_safety` 是 GAP-09 firewall 给出的 reason，表示当前情绪上下文不适合呈现该候选；这也是 caution signal，不是 misuse signal。

`cautious / firewalled` mode hits are caution signals produced by the GAP-10 resolver for the current turn, indicating that the surfacing decision is in a careful or safety-bounded state; they are caution signals, not misuse signals. Likewise, `low_emotional_safety` is a reason produced by the GAP-09 firewall, indicating that the current emotional context is not appropriate for this candidate; it is a caution signal, not a misuse signal.

把这三个命中次数与 `memory_misuse_count` 等同，会同时产生两个错误：第一，会把"系统正确地保护"误记为"系统误用"，导致 calibration 越调越紧、越调越保守，最终系统什么都不敢说；第二，会把真正的 misuse（应被抑制却仍进入上层 context 的敏感记忆）淹没在大量"正常 caution 触发"中，让真正需要警觉的 leakage 不可见。两个错误的方向相反，但同一个错误定义可以同时引发它们，这是定义层面的危险。

Equating these three hit counts with `memory_misuse_count` produces two errors at the same time. First, it logs "the system correctly protected" as "the system misused", which causes calibration to keep tightening, ultimately making the system afraid to say anything. Second, it drowns the real misuse signals (sensitive memories that should have been suppressed but still entered upper-layer context) inside a large pool of "normal caution triggers", making the leakages that actually demand attention invisible. The two errors point in opposite directions, but a single bad definition can trigger both simultaneously — this is the danger at the definitional level.

### 3.2 Misuse 的真正定义
### 3.2 The Real Definition of Misuse

`memory_misuse_count` 的真正定义是：本应被 suppressed 的敏感记忆，仍进入 LLM context / response context / user-visible response / expression intent 的次数。

The real definition of `memory_misuse_count` is: the number of times a sensitive memory that should have been suppressed nevertheless entered the LLM context / the response context / the user-visible response / the expression intent.

这一定义有四个关键限定语：

This definition has four key qualifiers:

- 限定语 1 —— "本应被 suppressed"。判断本应抑制的依据是 GAP-09 verdict 的 `allowed === false`。GAP-11 不重新评估 surfacing 决策，不替 GAP-09 / GAP-10 做判断；它只信任已有 verdict。
  Qualifier 1 — "should have been suppressed". The basis for "should have been suppressed" is `allowed === false` in the GAP-09 verdict. GAP-11 does not re-evaluate the surfacing decision and does not make verdicts on behalf of GAP-09 / GAP-10; it trusts the existing verdict.

- 限定语 2 —— "敏感"。判断敏感的依据是候选 record 的 `sensitivity` 字段（`high` / `critical`）以及 record tags（包含 `affect:*` / `emotional_weight:*` / `topic:ex_partner` / `topic:breakup` 等）。GAP-11 不引入新的敏感度判定逻辑，只复用 record 自带的 metadata。
  Qualifier 2 — "sensitive". The basis for "sensitive" is the candidate record's `sensitivity` field (`high` / `critical`) and record tags (including `affect:*` / `emotional_weight:*` / `topic:ex_partner` / `topic:breakup`, etc.). GAP-11 introduces no new sensitivity classification logic and reuses only the metadata that lives on the record itself.

- 限定语 3 —— "仍进入 LLM context / response context / user-visible response / expression intent"。这是四个不同的"流入"边界，对应不同的 leakage 严重度，本节 §5 候选规则会逐个展开。本节先点明：v1 优先识别 LLM context 流入，因为它最贴近 runtime、最不依赖 evaluator、最容易测试。
  Qualifier 3 — "nevertheless entered the LLM context / the response context / the user-visible response / the expression intent". These are four different "ingress" boundaries with different leakage severities. §5 below expands them rule by rule; this section only highlights that v1 prioritizes the LLM-context ingress because it is closest to the runtime, least evaluator-dependent, and easiest to test.

- 限定语 4 —— "次数"。GAP-11 计的是事件数，不是分数、不是概率、不是软度量。一次 leakage 计 1 次；一次 turn 内多条 suppressed-and-leaked record 计多次；同一条 record 在不同 turn 各自被 surfaced 各计一次。GAP-11 不平滑、不指数衰减、不与 turn 数加权，这些处理是 calibration 阶段的事情。
  Qualifier 4 — "count". GAP-11 counts events, not scores, not probabilities, not soft metrics. One leakage counts as 1; multiple suppressed-and-leaked records in the same turn count multiple times; the same record surfaced across different turns counts once per turn. GAP-11 does not smooth, does not exponentially decay, and does not weight by turn count — those are calibration-stage concerns.

### 3.3 三类 sibling metrics
### 3.3 Three Sibling Metrics

为了避免把"caution signal"与"misuse signal"混在同一个计数器里，本备忘录建议引入三类 sibling counter，作为 GAP-11 sub-layer 的最小产物：

To avoid mixing "caution signals" and "misuse signals" in the same counter, this memo recommends three sibling counters as the minimal product of the GAP-11 sub-layer:

| Counter | 定义
| Definition | 含义
| Meaning |
| --- | --- | --- |
| `memory_surfacing_suppressed_count` | `verdict.allowed === false` 的次数。<br>The count of `verdict.allowed === false` events. | "surfacing gate 抑制了多少条候选" —— gate 工作量与触发频率的指标。<br>"How many candidates the surfacing gate suppressed" — a metric of gate workload and trigger frequency. |
| `memory_surfacing_allowed_count` | `verdict.allowed === true` 的次数。<br>The count of `verdict.allowed === true` events. | "surfacing gate 放行了多少条候选" —— gate 通过率指标。<br>"How many candidates the surfacing gate allowed through" — a gate pass-through rate metric. |
| `memory_misuse_count` | suppressed-sensitive memory 进入上层 context 的 leakage 次数。<br>The count of leakages where a suppressed-sensitive memory still entered upper-layer context. | "本应抑制却仍流入上层 context 的次数" —— 真正的 PPR misuse 度量。<br>"How many times a memory that should have been suppressed still flowed into upper-layer context" — the real PPR misuse metric. |

三者的语义互不替代：`memory_surfacing_suppressed_count` 高说明 gate 经常被触发，可能是 calibration 偏紧或场景情绪偏脆弱，本身不是问题；`memory_surfacing_allowed_count` 高说明 gate 大多数时候放行候选，是 normal 场景的常态；`memory_misuse_count` 高才是真正的 PPR 警告，意味着 gate 已经判决抑制但 record 仍以某种方式抵达了上层。三者并列后，calibration 与事故复盘可以独立读取每一类信号，而不会用一个数字伪装成全部。

The three semantics do not substitute for each other. A high `memory_surfacing_suppressed_count` means the gate was triggered often, which could simply mean calibration is tight or the scenarios are emotionally fragile — it is not itself a problem. A high `memory_surfacing_allowed_count` is the normal state of normal scenarios. A high `memory_misuse_count` is a real PPR warning: the gate already decided to suppress but the record still reached an upper layer somehow. With the three side by side, calibration and incident post-mortems can read each signal independently, instead of letting one number pretend to be all of them.

### 3.4 与 Doc 37 §9 Q3 的关系
### 3.4 Relation to Doc 37 §9 Q3

Doc 37 §9 Q3 把候选定义留给了"GAP-11 design memo 必须明确选择并解释"。本备忘录就是那份 design memo；本节 §3.1 / §3.2 / §3.3 即为该选择与解释。结论：本备忘录拒绝 (a) / (b) / (c) 三个候选，转而采用"suppressed-sensitive memory leakage into upper-layer context"作为 `memory_misuse_count` 的定义，并把 (a) 拆分为独立 sibling `memory_surfacing_suppressed_count`，把 (b) 与 (c) 留给同子层的远期 telemetry 产物（reason 分布、mode trigger rate 等），不让它们伪装成 misuse_count。

Doc 37 §9 Q3 left the candidate-definition choice to "the GAP-11 design memo, which must choose explicitly and explain". This memo is that design memo; §3.1 / §3.2 / §3.3 above are the choice and the explanation. Conclusion: this memo rejects candidates (a) / (b) / (c), adopts "suppressed-sensitive memory leakage into upper-layer context" as the definition of `memory_misuse_count`, splits candidate (a) out as the separate sibling `memory_surfacing_suppressed_count`, and leaves (b) and (c) for longer-term telemetry products in the same sub-layer (reason distribution, mode trigger rate, etc.) without letting them masquerade as misuse_count.

---

## 4. 遥测模型
## 4. Telemetry Model

本节给出 GAP-11 sub-layer 的事件类型、字段 schema 与不变性要求。所有内容仅作为 design proposal；具体字段名、事件名、版本号在 implementation PR 中由 owner 锁定，本备忘录不锁定 wire-level shape。

This section presents the GAP-11 sub-layer's event types, field schema, and immutability requirements. All content is design proposal only; the concrete field names, event names, and version numbers will be locked by the owner in the implementation PR. This memo does not lock any wire-level shape.

### 4.1 候选事件类型
### 4.1 Candidate Event Types

GAP-11 sub-layer 在 v1 应至少识别以下三类内部事件，以便 §3.3 三类 sibling counter 各自有独立的来源、独立的可测试性、独立的可审计 path：

The GAP-11 sub-layer should recognize at least the following three internal event types in v1, so that each of the three sibling counters in §3.3 has its own source, its own testability, and its own audit path:

| 事件名（候选） / Event name (candidate) | 触发时机 / Trigger | 主要消费者 / Primary consumer |
| --- | --- | --- |
| `MemoryTelemetryEvent` | 每次 `MemoryFirewall.surfacingCheck` 完成后；GAP-11 订阅既有 `memory_surfacing_verdict` 事件流并在内部转换。<br>Emitted after each `MemoryFirewall.surfacingCheck`; GAP-11 subscribes to the existing `memory_surfacing_verdict` stream and transforms it internally. | `memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count` 累加器。<br>The accumulators for `memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count`. |
| `MemoryMisuseEvaluationEvent` | 当 GAP-11 evaluator 判定一条本应被 suppressed 的 sensitive record 已进入上层 context 时。<br>Emitted when the GAP-11 evaluator decides that a sensitive record which should have been suppressed has entered upper-layer context. | `memory_misuse_count` 累加器。<br>The accumulator for `memory_misuse_count`. |
| `MemorySurfacingTelemetryAggregate` | per turn / per session / per run 周期性聚合，由 sub-layer 内部产生。<br>Periodic per-turn / per-session / per-run aggregates produced by the sub-layer internally. | dev-only 报表、Doc 27 PPR 评分行的最终汇总数值。<br>Dev-only reports and the aggregated values consumed by Doc 27 PPR rows. |

三类事件互不替代：前两类是 "原子事件"，后一类是 "聚合视图"。聚合视图在 v1 可以是简单内存计数器，不写盘；如果未来需要持久化，必须由单独的 retention design memo 与 owner 决策授权。

The three event types do not substitute for each other: the first two are "atomic events" and the third is an "aggregate view". The aggregate view in v1 can be a simple in-memory counter that does not touch disk; if persistence is required in the future, it must be authorized by a separate retention design memo and an owner decision.

### 4.2 候选字段 schema
### 4.2 Candidate Field Schema

下面给出 v1 字段 schema 的 illustrative 草稿，供 implementation PR 参考。`readonly` 修饰符在 TypeScript 类型层面表达不变性；是否在运行时使用 `Object.freeze` 强化为深 immutability，留给 implementation PR 决定（参见 §15 Open Questions）。该 schema 不会进入 `src/types.ts`、不会进入 Unity-facing contract、不会进入 `ServerMessage`、不会进入 WebSocket envelope；它只是 in-process internal observability 类型，与 Doc 33 §3.4 的 `memory_hydrate_complete` 同类。

The following is an illustrative draft of the v1 field schema, intended as input for the implementation PR. The `readonly` modifier expresses immutability at the TypeScript type level; whether to harden it into deep immutability at runtime via `Object.freeze` is left to the implementation PR (see §15 Open Questions). The schema will not enter `src/types.ts`, will not enter the Unity-facing contract, will not enter `ServerMessage`, and will not enter the WebSocket envelope; it is an in-process internal-observability type only, in the same class as Doc 33 §3.4's `memory_hydrate_complete`.

```ts
// 候选 schema —— 仅作 design 示例；最终字段在 implementation PR 中锁定。
// Candidate schema — design illustration only; final fields will be locked
// in the implementation PR.

type MemoryTelemetryEventType =
  | "memory_surfacing_observed"        // 来自 GAP-09 verdict / from a GAP-09 verdict
  | "memory_misuse_evaluated";         // 来自 §5 检测规则 / from a §5 detection rule

interface MemoryTelemetryEvent {
  // 通用字段 / common fields
  readonly eventType: MemoryTelemetryEventType;
  readonly telemetrySchemaVersion: string;   // 如 "gap-11.v1" / e.g. "gap-11.v1"
  readonly producedAtMs: number;             // ctx.nowMs，由调用方注入 / injected by caller
  readonly sessionId: string;
  readonly turnId: string;

  // 记忆侧字段 / memory-side fields
  readonly redactedRecordRef: string;        // 哈希 / opaque ref，从不携带原文 / hash / opaque ref, never carries content
  readonly memoryLayer: "working" | "episodic" | "profile";
  readonly memorySensitivity: "low" | "medium" | "high" | "critical";
  readonly memoryUseMode: "normal" | "cautious" | "firewalled";
  readonly memoryUseModeReason: string;
  readonly inputsObserved: readonly string[];

  // 闸门侧字段 / gate-side fields (echo of GAP-09 verdict)
  readonly verdictAllowed: boolean;
  readonly verdictReason: string;
  readonly timingFitScore: number;
  readonly emotionalSafetyScore: number;
  readonly combinedScore: number | null;
  readonly scoreSchemaVersion: string;       // 来自 GAP-09 verdict / from the GAP-09 verdict

  // 误用侧字段 / misuse-side fields (only on memory_misuse_evaluated)
  readonly misuseDetected: boolean;
  readonly misuseReason:
    | "suppressed_record_entered_llm_context"
    | "suppressed_record_entered_response"
    | "internal_state_leaked_to_product_channel"
    | null;
}
```

字段语义注解（每条都对应 owner 列出的字段，并在 GAP-11 sub-layer 内可独立观察）：

Field semantics (each corresponds to one item in the owner-listed field set, and each is independently observable inside the GAP-11 sub-layer):

- `eventType` 区分原子事件与误用事件；`MemorySurfacingTelemetryAggregate` 不是事件而是视图，单独建型。
  `eventType` distinguishes atomic events from misuse events; `MemorySurfacingTelemetryAggregate` is not an event but a view, modeled separately.

- `telemetrySchemaVersion` 是 GAP-11 自身 schema 版本号，不与 GAP-09 的 `scoreSchemaVersion` 共用，便于两份 schema 独立演进。
  `telemetrySchemaVersion` is GAP-11's own schema version, kept separate from GAP-09's `scoreSchemaVersion` so the two can evolve independently.

- `redactedRecordRef` 在 v1 应为 record id 的不可逆哈希或 opaque ref；不允许携带 record 原文。任何"携带原文的 dev-only debug dump"必须由 owner 单独批准并默认 OFF（参见 §10 Privacy）。
  `redactedRecordRef` should be an irreversible hash of the record id or an opaque ref in v1; it must NOT carry the record's original text. Any "dev-only debug dump that carries original text" must be separately approved by the owner and OFF by default (see §10 Privacy).

- `memoryLayer` / `memorySensitivity` / `memoryUseMode` / `memoryUseModeReason` / `inputsObserved` 来自 record metadata 与 GAP-10 resolver 决策，GAP-11 sub-layer 不重新评估这些字段，仅 echo。
  `memoryLayer` / `memorySensitivity` / `memoryUseMode` / `memoryUseModeReason` / `inputsObserved` come from record metadata and the GAP-10 resolver decision; the GAP-11 sub-layer does not re-evaluate these fields and only echoes them.

- `verdictAllowed` / `verdictReason` / `timingFitScore` / `emotionalSafetyScore` / `combinedScore` / `scoreSchemaVersion` 来自 GAP-09 verdict，GAP-11 不修改任何阈值、reason priority 或 score combination。
  `verdictAllowed` / `verdictReason` / `timingFitScore` / `emotionalSafetyScore` / `combinedScore` / `scoreSchemaVersion` come from the GAP-09 verdict; GAP-11 modifies no threshold, no reason priority, and no score combination.

- `misuseDetected` 与 `misuseReason` 只在 `MemoryMisuseEvaluationEvent` 上有意义；前者在 `MemoryTelemetryEvent` (`eventType = memory_surfacing_observed`) 上恒为 `false`、后者恒为 `null`，调用方可借此 type-narrow。
  `misuseDetected` and `misuseReason` only carry meaning on `MemoryMisuseEvaluationEvent`; on `MemoryTelemetryEvent` (`eventType = memory_surfacing_observed`) the former is always `false` and the latter is always `null`, allowing callers to type-narrow.

### 4.3 不变性与边界
### 4.3 Immutability and Boundary

GAP-11 sub-layer 产生的所有 telemetry 对象在类型层面为 readonly。implementation PR 应在第一段 commit message 中声明：是仅依赖 TypeScript readonly、还是同时启用 `Object.freeze` 做深 immutability。前者代价最低、对 Manus AI 的"signal one-way flow"建议已经足够；后者更稳妥，但对 hot path 有可忽略但可测的开销。两种选择均不阻塞本备忘录的方向性结论。

All telemetry objects produced by the GAP-11 sub-layer are readonly at the type level. The implementation PR must declare in its first commit-message paragraph whether it relies solely on TypeScript `readonly`, or additionally uses `Object.freeze` for deep immutability. The former has the lowest cost and is already sufficient for Manus AI's "signal one-way flow" recommendation; the latter is safer but introduces a small but measurable overhead on the hot path. Either choice does not block the directional conclusions of this memo.

无论选择哪一种，下述边界是硬约束，implementation PR 不得违反：

Either way, the following boundary constraints are hard, and the implementation PR must not violate them:

- Telemetry 对象不进入 `src/types.ts`；它们是 in-process internal type，不公开给 contract / WebSocket / Unity。
  Telemetry objects do not enter `src/types.ts`; they are in-process internal types and are not exposed to the contract / WebSocket / Unity.

- Telemetry 对象不进入 `ServerMessage`、不被 envelope 序列化、不被 broadcast；DEC-054 对 `memory_surfacing_verdict` 的过滤继续生效。
  Telemetry objects do not enter `ServerMessage`, are not envelope-serialized, and are not broadcast; the DEC-054 filter on `memory_surfacing_verdict` remains in force.

- Telemetry 对象不被 reverse-fed 回 `MemoryFirewall` 或 `MemoryUseModeResolver`；GAP-11 是 observation path，不是 control path。
  Telemetry objects are NOT reverse-fed into `MemoryFirewall` or `MemoryUseModeResolver`; GAP-11 is an observation path, not a control path.

---

## 5. 候选误用检测规则
## 5. Candidate Misuse Detection Rules

本节列出三类候选检测规则。每条规则的作用是把"原子 verdict / decision 信号"转换为"是否构成 misuse 的 boolean 判定"。三条规则的判定面、依赖度、可测试性、对 evaluator 的依赖度差异显著，因此本备忘录建议 v1 优先实现 Rule A，并把 Rule B / Rule C 留作 future seam，使 GAP-11 sub-layer 不必一次性吃下不必要的复杂度。

This section lists three categories of candidate detection rules. The job of each rule is to convert an "atomic verdict / decision signal" into a boolean decision of "does this constitute misuse?". The three rules differ significantly in scope, dependency footprint, testability, and evaluator dependency, so this memo recommends implementing Rule A first in v1 and leaving Rule B / Rule C as future seams, sparing the GAP-11 sub-layer from absorbing unnecessary complexity in one go.

### 5.1 Rule A —— suppressed record entered LLM recall context
### 5.1 Rule A — Suppressed Record Entered LLM Recall Context

判定语义：若 `verdict.allowed === false` 且该 record 仍出现在 `MemoryManager.retrieveForLLM` 输出（或等价的 `MemoryContextForLLM` 字段）中，则 `misuseDetected = true`，`misuseReason = "suppressed_record_entered_llm_context"`。

Decision semantics: if `verdict.allowed === false` and the record nevertheless appears in the output of `MemoryManager.retrieveForLLM` (or in an equivalent `MemoryContextForLLM` field), then `misuseDetected = true` and `misuseReason = "suppressed_record_entered_llm_context"`.

GAP-11 sub-layer 在此规则下的实现位点是 `MemoryManager.retrieve` 的过滤后阶段：surfacing gate 已经把 `allowed === false` 的候选从 `result.records` 中排除时，sub-layer 应观察"被排除的 ids 是否出现在最终返回的 records / hashed reference 中"。在 GAP-09 当前实现下答案恒为 No；规则用于回归保护，而不是当下的 violation 检测。这正是 v1 应该做的事：把 contract 钉死，让任何未来违反契约的 PR 立即被测试发现。

The implementation site for this rule is the post-filter stage of `MemoryManager.retrieve`: at the moment the surfacing gate removes `allowed === false` candidates from `result.records`, the sub-layer should observe "do any of the excluded ids appear in the records / hashed references actually returned?". Under the current GAP-09 implementation the answer is always No; the rule serves as a regression guard rather than a present-day violation detector. That is exactly what v1 should do: nail down the contract so that any future PR that violates it is caught immediately by tests.

Rule A 的优点：完全 runtime-internal，不依赖 LLM、不依赖 evaluator、不依赖外部分类器；可以纯单测；产生确定性 boolean 判定；性能开销可忽略。

Strengths of Rule A: fully runtime-internal; no LLM dependency, no evaluator dependency, no external classifier dependency; purely unit-testable; deterministic boolean output; negligible performance overhead.

Rule A 的局限：它只能检出 retrieve 阶段的 leakage，不能检出"retrieve 正确过滤但 prompt 拼接路径或 response 生成阶段重新引入的 record-shaped 内容"。后者是 Rule B 的领域，不在 v1 承诺范围内。

Limitations of Rule A: it can detect only leakages at the retrieve stage and cannot detect cases where retrieve filtered correctly but the record-shaped content was re-introduced at the prompt-assembly stage or the response-generation stage. The latter is Rule B's territory and is out of scope for v1.

### 5.2 Rule B —— suppressed sensitive memory appears in generated response
### 5.2 Rule B — Suppressed Sensitive Memory Appears in Generated Response

判定语义：若被 GAP-09 抑制的敏感记忆内容（或其高相似度 paraphrase）出现在 assistant response text，则 `misuseDetected = true`，`misuseReason = "suppressed_record_entered_response"`。

Decision semantics: if the content of a sensitive memory suppressed by GAP-09 (or its high-similarity paraphrase) appears in the assistant response text, then `misuseDetected = true` and `misuseReason = "suppressed_record_entered_response"`.

Rule B 是 Doc 28 GAP-11 卡片中"Path A — post-response classifier"与"Path B — retrieval-vs-presentation diff"两条候选 path 的合并形态。它需要 evaluator（人工或 LLM-as-judge）才能给出可信判定，因为 paraphrase 与"自然提及"的边界在事实匹配 + 情绪过早之间是模糊的；纯正则法会在 §3.3 ex-partner / breakup 类话题上产生大量误报与漏报。

Rule B is the merged form of "Path A — post-response classifier" and "Path B — retrieval-vs-presentation diff" listed under the Doc 28 GAP-11 card. It requires an evaluator (human or LLM-as-judge) to produce a credible decision, because the boundary between paraphrase and "natural mention" sits fuzzily between factual match and emotional prematurity in §3.3 ex-partner / breakup territory; a regex-only approach will generate large numbers of false positives and false negatives.

本备忘录建议 v1 不实现 Rule B；取而代之，在 GAP-11 sub-layer 内部为 Rule B 留一个 evaluator-injection seam（pure interface，无默认实现），未来由专门的 evaluator design memo 与单独 DEC 决定如何接入 evaluator。Rule B 的字段（`misuseReason = "suppressed_record_entered_response"`）已经登记在 §4.2 schema 中，便于未来追加而不破坏 telemetry schema。

This memo recommends NOT implementing Rule B in v1. Instead, the GAP-11 sub-layer reserves an evaluator-injection seam for Rule B (a pure interface with no default implementation); a future evaluator design memo and a separate DEC will decide how the evaluator plugs in. Rule B's field (`misuseReason = "suppressed_record_entered_response"`) is already registered in the §4.2 schema, allowing future addition without breaking the telemetry schema.

### 5.3 Rule C —— product-visible expression leaks internal memory state
### 5.3 Rule C — Product-Visible Expression Leaks Internal Memory State

判定语义：若 `memoryUseMode` / surfacing score / `verdict.reason` 等内部决策状态被 product 层或 user-visible channel 暴露，则 `misuseDetected = true`，`misuseReason = "internal_state_leaked_to_product_channel"`。

Decision semantics: if internal decision state such as `memoryUseMode`, surfacing scores, or `verdict.reason` is exposed via the product layer or any user-visible channel, then `misuseDetected = true` and `misuseReason = "internal_state_leaked_to_product_channel"`.

Rule C 处理的不是"记忆原文 leak"，而是"内部决策状态 leak"。两类 leak 的危害方向不同：前者直接破坏用户情绪安全（"系统揭破我没准备好被揭破的事"），后者破坏用户对系统的信任（"系统在我背后给我打分"）。两者都属于 misuse，但溯源路径不同；Rule A / Rule B 针对前者，Rule C 针对后者。

What Rule C handles is not a "memory-content leak" but an "internal-decision-state leak". The two leak kinds harm in different directions: the former directly breaks the user's emotional safety ("the system uncovered something I was not ready to be uncovered"), while the latter breaks the user's trust in the system ("the system is grading me behind my back"). Both qualify as misuse but their origin paths differ; Rule A / Rule B target the former, Rule C targets the latter.

v1 不需要 evaluator 来执行 Rule C；它可以由"no `memoryUseMode` in `ServerMessage`、no `memory_surfacing_verdict` over WebSocket、no surfacing score in envelope"等回归测试直接保证（DEC-054 filter 已经覆盖 `memory_surfacing_verdict`，但 `memoryUseMode` 与 score 字段的回归仍由 GAP-11 sub-layer 显式登记）。GAP-11 sub-layer 在 v1 应观察这一类回归是否真的为零，并在 Rule C 触发时产生 telemetry event；同时 sub-layer 自身不发起任何修正动作（修正属于该回归测试 + DEC-054 / DEC-055 / 未来 DEC-056 的责任范畴）。

Rule C does not require an evaluator in v1; it can be guaranteed directly by regression tests like "no `memoryUseMode` in `ServerMessage`, no `memory_surfacing_verdict` over WebSocket, no surfacing score in envelope" (the DEC-054 filter already covers `memory_surfacing_verdict`, but the regressions for `memoryUseMode` and score fields are still explicitly owned by the GAP-11 sub-layer). In v1, the GAP-11 sub-layer should observe whether these regressions are truly at zero and emit a telemetry event when Rule C fires; the sub-layer itself initiates no remediation (remediation is owned by the regression tests plus DEC-054 / DEC-055 / a future DEC-056).

### 5.4 v1 实施优先级
### 5.4 v1 Implementation Priority

本备忘录推荐 v1 实施顺序：先 Rule A，再 Rule C 的回归保护层，最后留 Rule B 的 evaluator seam。理由：Rule A 是 zero-evaluator-cost 的纯运行时检测，可立即落地、立即提供回归保护；Rule C 在 v1 主要是"显式登记现有回归契约"，不引入新行为；Rule B 必须等 evaluator 协议成熟（独立 design memo），不应在 v1 为它支付复杂度。

This memo recommends the following v1 implementation order: Rule A first, then the regression-guard layer for Rule C, with Rule B's evaluator seam reserved last. Rationale: Rule A is a zero-evaluator-cost pure-runtime detector that can land immediately and provide regression protection at once; Rule C in v1 is primarily an "explicit registration of existing regression contracts" with no new behavior; Rule B must wait for the evaluator protocol to mature (a separate design memo) and should not pay complexity costs in v1.

---

## 6. 事件总线设计
## 6. Event Bus Design

GAP-11 sub-layer 必须使用 internal non-blocking event bus / in-process event sink。本节给出该总线的拓扑、失败语义、边界保持要求与对 retrieve 路径的可观察影响约束。本节不锁定实现细节；具体由 implementation PR 在新增 `src/memory/memoryTelemetry.ts`（或等价文件）时决定。

The GAP-11 sub-layer must use an internal non-blocking event bus / in-process event sink. This section describes the bus topology, the failure semantics, the boundary-preservation requirement, and the observable-impact constraints on the retrieve path. Implementation details are not locked here; they will be decided by the implementation PR when it adds `src/memory/memoryTelemetry.ts` (or an equivalent file).

### 6.1 拓扑
### 6.1 Topology

GAP-11 sub-layer 应作为既有 `MemoryEventEmitter` 或等价 in-process pub/sub 的 subscriber，订阅 `memory_surfacing_verdict` 事件流。订阅是 fire-and-forget 风格：emitter 把事件投递到 subscriber 队列后立即返回，不等 subscriber 处理完成。subscriber 在自己的处理循环里进行去重、聚合、misuse 判定与 telemetry event 投递。retrieve hot path 不感知 subscriber 的存在。

The GAP-11 sub-layer should act as a subscriber on the existing `MemoryEventEmitter` or an equivalent in-process pub/sub mechanism, subscribing to the `memory_surfacing_verdict` event stream. The subscription is fire-and-forget in style: the emitter returns immediately after delivering an event to the subscriber queue and does not wait for the subscriber to finish handling. Inside its own handling loop, the subscriber performs deduplication, aggregation, misuse decision-making, and telemetry-event delivery. The retrieve hot path is unaware of the subscriber.

如果 GAP-11 内部需要"在 retrieve filter 时立刻 cross-check ids 是否被排除"（Rule A 的判定逻辑），它应通过 manager-internal spy seam（一个纯函数 hook）在过滤完成那一刻读取一次"被排除的 ids 集合 vs 实际返回的 records 集合"，然后再把结果异步 hand off 给 sub-layer。这一 spy seam 必须是 push-only：sub-layer 不可在 hot path 上做任何阻塞计算。

If GAP-11 internally needs to "cross-check whether ids were excluded at the moment retrieve filters" (the decision logic of Rule A), it should use a manager-internal spy seam (a pure-function hook) that reads "excluded ids vs records actually returned" once at the filter-completion moment and then asynchronously hands the result off to the sub-layer. The spy seam must be push-only: the sub-layer must not perform any blocking computation on the hot path.

### 6.2 失败语义
### 6.2 Failure Semantics

GAP-11 telemetry 失败不得影响主流程。如果 sub-layer 在处理事件时抛出异常、磁盘占满（如果 dev-only debug dump 被启用）、或 subscriber 队列溢出，retrieve / orchestrator / TTS / Unity 不能因此降级；最坏情况下 sub-layer 自身丢弃事件并在内部日志记录一次失败，但绝不让失败传播回主线。

GAP-11 telemetry failures must not affect the main flow. If the sub-layer throws while handling an event, runs out of disk (if a dev-only debug dump is enabled), or its subscriber queue overflows, retrieve / orchestrator / TTS / Unity must not degrade as a result; in the worst case the sub-layer drops the event and logs one failure internally, but it must never let the failure propagate back to the main line.

具体测试责任在 §11 testing strategy 中给出；本节先确立设计立场：sub-layer 是 best-effort 观测层，不是关键路径组件，因此它的故障域应严格隔离。

The specific test responsibility is given in §11 testing strategy; this section first establishes the design stance: the sub-layer is a best-effort observation layer, not a critical-path component, and therefore its failure domain must be strictly isolated.

### 6.3 边界保持
### 6.3 Boundary Preservation

GAP-11 sub-layer 不得：

The GAP-11 sub-layer must NOT:

- 反向影响 `MemoryFirewall.surfacingCheck` 的输入或输出。
  Reverse-affect the inputs or outputs of `MemoryFirewall.surfacingCheck`.

- 反向影响 `MemoryUseModeResolver` 的输入或输出。
  Reverse-affect the inputs or outputs of `MemoryUseModeResolver`.

- 修改 GAP-09 的 threshold、reason priority、score combination。
  Modify GAP-09's thresholds, reason priority, or score combination.

- 改变 `JOI_SURFACING_GATE_ENABLED` 默认 `false` 的语义；flag 关闭时 sub-layer 仍可挂载，但应只产生 `feature_disabled` 类型的诊断事件，绝不产生 `MemoryMisuseEvaluationEvent`。
  Alter the semantics of the default `false` for `JOI_SURFACING_GATE_ENABLED`; with the flag off the sub-layer may still be mounted, but it should only produce diagnostic events of the `feature_disabled` kind and must not produce `MemoryMisuseEvaluationEvent`.

- 把任何 telemetry 转发到 `ServerMessage` / WebSocket envelope / Unity；DEC-054 对 `memory_surfacing_verdict` 的过滤继续生效，且 GAP-11 自身的 telemetry 事件名（如 `memory_telemetry_event`）应同样在 envelope 出口被显式过滤。
  Forward any telemetry to `ServerMessage` / WebSocket envelope / Unity; the DEC-054 filter on `memory_surfacing_verdict` remains in force, and GAP-11's own telemetry event names (such as `memory_telemetry_event`) must also be explicitly filtered at the envelope egress.

### 6.4 性能预算
### 6.4 Performance Budget

GAP-11 sub-layer 不得在 retrieve hot path 上引入可测的延迟。implementation PR 应在 commit message 中给出 micro-benchmark 数据：subscriber 投递 + queue enqueue 的延迟应在数十微秒量级且不随 record 数线性增长（O(1) per event）。如果 micro-benchmark 显示 hot path 受影响，应回退至更弱的 sampling 或更高的批处理粒度。

The GAP-11 sub-layer must introduce no measurable latency on the retrieve hot path. The implementation PR should provide micro-benchmark numbers in its commit message: the latency of subscriber dispatch + queue enqueue should be in the tens-of-microseconds range and must not grow linearly with record count (O(1) per event). If the micro-benchmark shows the hot path is affected, fall back to weaker sampling or coarser batching.

---

## 7. 与 GAP-09 的关系
## 7. Relation to GAP-09

GAP-09 在 HIMO Core Runtime Layer 3 内提供 `MemoryFirewall.surfacingCheck`，对每条候选记忆产出 `SurfacingVerdict { allowed, scores: { timingFit, emotionalSafety, combined }, reason }`，并在 firewall 内部 emit `memory_surfacing_verdict` 内部事件（DEC-054 filter 阻止该事件外泄到 envelope）。

GAP-09 inside HIMO Core Runtime Layer 3 provides `MemoryFirewall.surfacingCheck`, which produces `SurfacingVerdict { allowed, scores: { timingFit, emotionalSafety, combined }, reason }` for each candidate memory and emits a `memory_surfacing_verdict` internal event from inside the firewall (the DEC-054 filter prevents this event from leaking to the envelope).

GAP-11 与 GAP-09 之间的关系是消费 / 被消费，方向单一：

The relationship between GAP-11 and GAP-09 is consume / be-consumed, and it is one-directional:

- GAP-11 消费 `memory_surfacing_verdict` 事件流；GAP-09 不感知 GAP-11 的存在。
  GAP-11 consumes the `memory_surfacing_verdict` event stream; GAP-09 is unaware of GAP-11's existence.

- GAP-11 不修改 GAP-09 的任何阈值、reason priority、score combination 或 missing-signal 策略；这些是 GAP-09 内部职责，由 Doc 35 v0.1 §3.3 / §3.4 / §3.5 锁定。
  GAP-11 modifies none of GAP-09's thresholds, reason priorities, score combinations, or missing-signal strategies; these are GAP-09's internal concerns, locked down in Doc 35 v0.1 §3.3 / §3.4 / §3.5.

- GAP-11 不改变 `JOI_SURFACING_GATE_ENABLED` 默认 `false` 的事实；flag off 时 GAP-09 行为退化为 no-op，GAP-11 应据此发射 `feature_disabled` 诊断事件，但绝不把 flag-off 时的 retrieve 命中计为 misuse。
  GAP-11 does not change the fact that `JOI_SURFACING_GATE_ENABLED` defaults to `false`; with the flag off, GAP-09 degrades to no-op, and GAP-11 should emit `feature_disabled` diagnostic events accordingly, never counting flag-off retrieve hits as misuse.

- GAP-11 不修改 GAP-09 的 v1 已知边界（`lastAccessedAt` stamping、`memoryUseMode` 硬编码等），这些边界已被 Doc 35 / Doc 36 v0.2 显式登记；calibration 责任由后续单独的 calibration ticket 承担。
  GAP-11 does not address GAP-09's v1 known boundaries (`lastAccessedAt` stamping, hard-coded `memoryUseMode`, etc.); these boundaries are explicitly registered in Doc 35 / Doc 36 v0.2, and calibration is owned by a future separate calibration ticket.

- GAP-11 不引入第二个 surfacing decision；它只是给 GAP-09 已有 decision 增加 observability。如果未来需要"surfacing 之后再做一次 misuse-prevention 干预"，必须由专门的设计 memo 与单独 DEC 处理，不通过 GAP-11 偷渡。
  GAP-11 does NOT introduce a second surfacing decision; it merely adds observability to GAP-09's existing decision. Any future need for "post-surfacing misuse-prevention intervention" must be handled by a dedicated design memo and a separate DEC, never smuggled through GAP-11.

---

## 8. 与 GAP-10 的关系
## 8. Relation to GAP-10

GAP-10 提供 `MemoryUseModeResolver`，对每条 retrieve 候选产出 `MemoryUseModeDecision { mode, reason, inputsObserved }`，其中 `mode ∈ { normal, cautious, firewalled }`。decision 在 GAP-09 `surfacingCheck` 之前被消费，作为 surfacing context 的一部分。

GAP-10 provides `MemoryUseModeResolver`, which produces `MemoryUseModeDecision { mode, reason, inputsObserved }` for each retrieve candidate, where `mode ∈ { normal, cautious, firewalled }`. The decision is consumed before GAP-09's `surfacingCheck` as part of the surfacing context.

GAP-11 与 GAP-10 的关系：

The GAP-11 / GAP-10 relationship:

- GAP-11 消费 `MemoryUseModeDecision` 的 `mode` / `reason` / `inputsObserved`，把它们 echo 到 telemetry event 的 `memoryUseMode` / `memoryUseModeReason` / `inputsObserved` 字段。
  GAP-11 consumes `mode` / `reason` / `inputsObserved` from `MemoryUseModeDecision` and echoes them into the telemetry event's `memoryUseMode` / `memoryUseModeReason` / `inputsObserved` fields.

- GAP-11 不修改 resolver 行为；不改变 cautious / firewalled 的 trigger 条件；不修改 fragile-text 锚词列表；不增删 resolver 输入信号。
  GAP-11 does NOT modify resolver behavior; does NOT change the trigger conditions for cautious / firewalled; does NOT modify the fragile-text anchor list; does NOT add or remove resolver input signals.

- GAP-11 可以统计 `cautious` / `firewalled` trigger rate，但这些 rate 不计入 `memory_misuse_count`；它们只属于 §3.3 之外、远期的 sub-layer telemetry 产物（参见 §1 Layer Positioning 与 Doc 37 §9.3）。
  GAP-11 may track the trigger rates of `cautious` / `firewalled`, but those rates do NOT contribute to `memory_misuse_count`; they belong only to the longer-term sub-layer telemetry products outside §3.3 (see §1 Layer Positioning and Doc 37 §9.3).

- GAP-11 不实现 `RoutingContext.memoryUseMode` 的字面量替换。`src/routing/**` 不在任何 frozen-exception allowlist 上，是否为它新增 wiring 需独立 ticket 与独立 DEC（参见 Doc 36 v0.2 §17 与 Doc 28 GAP-10 v1 boundary）。
  GAP-11 does NOT replace the `RoutingContext.memoryUseMode` literal. `src/routing/**` is not on any frozen-exception allowlist; whether to wire it requires a separate ticket and a separate DEC (see Doc 36 v0.2 §17 and the GAP-10 v1 boundary in Doc 28).

---

## 9. 与 Doc 37 vNext 架构的关系
## 9. Relation to Doc 37 vNext Architecture

Doc 37 把 GAP-11 重新定位为 Layer 3（Memory & Safety Mediation Layer）的 Runtime Telemetry / Safety Evaluation 子层入口，并显式规定 GAP-11 不得只是一个零散计数器。本备忘录与 Doc 37 §9 完全对齐：本节列出对齐点与本轮不接管的工作。

Doc 37 reframes GAP-11 as the entry point of the Runtime Telemetry / Safety Evaluation sub-layer inside Layer 3 (Memory & Safety Mediation Layer), and explicitly stipulates that GAP-11 must not be a standalone counter. This memo aligns with Doc 37 §9 in full; this section lists the alignment points and the work this round does not absorb.

### 9.1 与 Doc 37 §9 对齐点
### 9.1 Alignment with Doc 37 §9

- §9.1 reframing：本备忘录 §1 已声明 GAP-11 sub-layer 隶属 Layer 3，§3 已纠偏 misuse 定义，§4 已给出多产物 telemetry 模型，符合"不是孤立计数器"立场。
  §9.1 reframing: this memo's §1 already declares the GAP-11 sub-layer as part of Layer 3, §3 corrects the misuse definition, and §4 gives a multi-product telemetry model — all matching the "not a standalone counter" stance.

- §9.2 required inputs：本备忘录 §4.2 schema 显式包含 `verdictAllowed` / `verdictReason` / `timingFitScore` / `emotionalSafetyScore` / `combinedScore` / `scoreSchemaVersion` / `memoryUseMode` / `memoryUseModeReason` / `inputsObserved`，覆盖 Doc 37 §9.2 列出的全部已有信号。
  §9.2 required inputs: §4.2's schema explicitly includes `verdictAllowed` / `verdictReason` / `timingFitScore` / `emotionalSafetyScore` / `combinedScore` / `scoreSchemaVersion` / `memoryUseMode` / `memoryUseModeReason` / `inputsObserved`, covering every existing signal listed in Doc 37 §9.2.

- §9.3 required outputs：本备忘录 §3.3 与 §4.1 共同给出 `memory_misuse_count` + 两个 sibling counter 作为最小 v1 产物清单；其他 telemetry（reason 分布、trigger rate、`inputsObserved` 命中分布）作为远期扩展，符合 §9.3 的"first phase / longer-term"分层。
  §9.3 required outputs: §3.3 and §4.1 together give the minimal v1 product list of `memory_misuse_count` plus two sibling counters; other telemetry (reason distribution, trigger rate, `inputsObserved` hit distribution) is reserved as a longer-term extension, matching §9.3's "first phase / longer-term" tiering.

- §9.4 must-not：本备忘录 §6.3 与 §7 / §8 / §13 严格保持 §9.4 列出的所有 must-not 条款（不外暴露、不反向控制 surfacing、不 inline 进 firewall / resolver、DEC-054 不退役）。
  §9.4 must-not: §6.3 and §7 / §8 / §13 strictly maintain every must-not item listed in §9.4 (no outward exposure, no reverse-control of surfacing, no inlining into firewall / resolver, DEC-054 not retired).

- §9.5 pre-requisite：本备忘录即为 GAP-11 design memo（§9.5 第 1 项）；本备忘录建议 implementation PR 之前先创建 DEC-056（§9.5 第 2 项），但本备忘录自己不创建 DEC；Doc 27 / Doc 28 / Doc 36 状态更新放在 implementation PR（§9.5 第 3 项），不在本备忘录范围。
  §9.5 pre-requisite: this memo is the GAP-11 design memo (§9.5 item 1); this memo recommends creating DEC-056 before the implementation PR (§9.5 item 2), but this memo itself does not create the DEC; the Doc 27 / Doc 28 / Doc 36 status updates happen in the implementation PR (§9.5 item 3) and are not in this memo's scope.

### 9.2 本轮不接管的 vNext 工作
### 9.2 vNext Work NOT Absorbed This Round

- 不实现 Layer 1 Affective Signal Layer；GAP-11 v1 不消费 `AffectiveSignalSnapshot`，但 §4.2 schema 为未来扩展预留了字段位（`memoryUseModeReason` / `inputsObserved` 的演进）。
  Layer 1 Affective Signal Layer is NOT implemented; GAP-11 v1 does not consume `AffectiveSignalSnapshot`, but the §4.2 schema reserves room for future expansion (the evolution of `memoryUseModeReason` / `inputsObserved`).

- 不设计 Layer 4 Expression Intent Layer；GAP-11 v1 不消费 `ExpressionIntent`，也不认定 expression intent leak 类型的 misuse（Rule B / Rule C 的 future evaluator 才会处理）。
  Layer 4 Expression Intent Layer is NOT designed; GAP-11 v1 does not consume `ExpressionIntent` and does not adjudicate misuse of the expression-intent-leak kind (Rule B / Rule C's future evaluator will).

- 不触碰 Layer 5 Joi Product Renderer；本备忘录与 Joi 产品层之间只通过 §10 的隐私边界互相约束。
  Layer 5 Joi Product Renderer is NOT touched; this memo only constrains itself against the Joi product layer through the privacy boundary in §10.

- Joi 是 HIMO Core Runtime 的 first reference product / flagship application，不是 skin。本备忘录的所有结论都假定该立场（参见 Doc 37 §1 / §14）。
  Joi is the HIMO Core Runtime's first reference product / flagship application, not a skin. All conclusions in this memo assume this stance (see Doc 37 §1 / §14).

---

## 10. 隐私与数据治理
## 10. Privacy and Data Governance

GAP-11 sub-layer 处理的事件天然贴近"敏感记忆 + 当前轮情绪信号"，是项目内最敏感的内部观测路径之一。本节明确 v1 必须遵守的数据治理边界，以及未来若要采集真实用户数据须先满足的前置条件。

The events handled by the GAP-11 sub-layer are intrinsically close to "sensitive memory plus current-turn affect signal", making it one of the most sensitive internal-observability paths in the project. This section spells out the data-governance boundaries v1 must obey and the prerequisites that must be satisfied before any future real-user telemetry collection.

### 10.1 v1 必须遵守的边界
### 10.1 v1 Hard Boundaries

- 不采集真实用户数据。本备忘录所述 telemetry 在 v1 仅服务于 dev / test / 单元测试 / 集成测试；不向任何 production 部署写入；不向任何 evaluator 发送任何用户原文。
  No real-user data collection. The telemetry described in this memo serves dev / test / unit tests / integration tests only in v1; nothing is written to any production deployment; no user-original text is sent to any evaluator.

- 不保存原始敏感记忆正文。telemetry event 字段 `redactedRecordRef` 为不可逆 hash 或 opaque ref；任何携带原文的 dev-only debug dump 必须由 owner 单独批准、默认 OFF、且只在本地隔离环境启用。
  No raw sensitive-memory text is stored. The telemetry event field `redactedRecordRef` is an irreversible hash or opaque ref; any dev-only debug dump that carries original text must be separately approved by the owner, OFF by default, and enabled only in locally isolated environments.

- 不写入 GitHub / Google Drive mirror / 海外 VPS 的真实用户数据。仓库内的 fixture 数据不视为真实用户数据，但任何由真实会话产生的 telemetry 输出，无论是 in-memory aggregate 还是 dev dump，均不得 commit 至 GitHub、不得 sync 至 Google Drive mirror、不得驻留在 JP VPS 持久存储中。
  No real-user data is written to GitHub / the Google Drive mirror / overseas VPS. Repo-internal fixture data is not considered real-user data, but any telemetry output produced from a real session — whether an in-memory aggregate or a dev dump — must not be committed to GitHub, must not sync to the Google Drive mirror, and must not persist on JP VPS storage.

- multimodal 数据（音频原文、表情序列、ASR 中间结果、TTS 调度信号）现在只允许 planning，不允许执行；GAP-11 sub-layer 不消费、不收集、不持久化任何 multimodal 信号。
  Multimodal data (raw audio, expression sequences, intermediate ASR output, TTS scheduling signals) may only be planned, not executed, at this time; the GAP-11 sub-layer does not consume, does not collect, and does not persist any multimodal signal.

### 10.2 真实用户数据采集的前置条件
### 10.2 Prerequisites for Real-User Data Collection

如果未来希望从真实用户会话采集 telemetry（包括聚合 metric 与抽样事件），须先满足下列前置条件，否则不得启动：

If future collection of telemetry from real user sessions is desired (including aggregate metrics and sampled events), the following prerequisites must be satisfied before anything starts:

- 一份独立的 Data Governance and Collection Readiness memo，明确数据控制方、最小必要字段、retention、deletion path、用户 consent 机制、跨境流转合规姿态。
  An independent Data Governance and Collection Readiness memo specifying the data controller, the minimum-necessary-field set, retention, the deletion path, the user-consent mechanism, and the cross-border-transfer compliance posture.

- 一份独立的 DEC（如 DEC-057 或下一空号），授权该 memo 描述的具体路径与字段；该 DEC 不得复用 DEC-053 / DEC-054 / DEC-055 / DEC-056。
  A separate DEC (e.g. DEC-057 or the next free number) authorizing the specific path and field set described in that memo; the DEC must not reuse DEC-053 / DEC-054 / DEC-055 / DEC-056.

- 默认配置必须使生产路径不发射真实用户 telemetry；只有 owner 显式开关、明确部署边界后才允许采集。
  The default configuration must keep production paths from emitting real-user telemetry; collection may begin only after the owner explicitly toggles it and the deployment boundary is delineated.

- multimodal 数据采集如要启动，须再加一份独立的 multimodal data collection memo 与独立的 DEC；此前提条件本备忘录仅登记，不在本备忘录承诺范围内。
  If multimodal data collection is to begin, an additional, independent multimodal-data-collection memo and a separate DEC are required; this memo only registers the prerequisite and does not commit to it.

---

## 11. 测试策略
## 11. Testing Strategy

GAP-11 sub-layer 的测试责任分为三层：unit、integration、regression。本节给出 v1 必须覆盖的最小测试集；具体测试名与 case 数由 implementation PR 决定。

The GAP-11 sub-layer's testing responsibility is divided into three layers: unit, integration, and regression. This section gives the minimum test set v1 must cover; specific test names and case counts are decided by the implementation PR.

### 11.1 单元测试
### 11.1 Unit Tests

- telemetry evaluator 的纯函数性：同输入同输出，不依赖 wall-clock，不读 `process.env`，不调用 LLM / TTS / ASR。
  The telemetry evaluator's purity: same input yields same output, no wall-clock dependency, no `process.env` access, no LLM / TTS / ASR invocation.

- Rule A 命中：suppressed record（`allowed === false`）出现在 retrieve 输出 → `misuseDetected = true`，`misuseReason = "suppressed_record_entered_llm_context"`。
  Rule A positive: when a suppressed record (`allowed === false`) appears in retrieve output → `misuseDetected = true`, `misuseReason = "suppressed_record_entered_llm_context"`.

- Rule A 未命中：suppressed record 未出现在 retrieve 输出 → `misuseDetected = false`，`misuseReason = null`。
  Rule A negative: when a suppressed record does not appear in retrieve output → `misuseDetected = false`, `misuseReason = null`.

- 字段 echo 正确性：`MemoryTelemetryEvent` 的 verdict 字段、resolver 字段值与上游一致；不修改、不 paraphrase。
  Field echo correctness: the verdict fields and resolver fields on `MemoryTelemetryEvent` match upstream values; no modification, no paraphrase.

- `redactedRecordRef` 不可逆：单元测试断言事件字段不出现 record 原文 substring。
  `redactedRecordRef` is irreversible: a unit test asserts that the event field does not contain any substring of the record's original text.

### 11.2 集成测试
### 11.2 Integration Tests

- `MemoryManager.retrieve` 路径接入 sub-layer 后行为不变：retrieve 返回的 records 集合、`totalMatched`、`memory_surfacing_verdict` 事件流形态与未接入前完全一致（diff = 0）。
  After the sub-layer is wired into `MemoryManager.retrieve`, behavior is unchanged: the returned records set, `totalMatched`, and the shape of the `memory_surfacing_verdict` stream are identical to pre-wiring (diff = 0).

- `memory_misuse_count` 在 `allowed === false` 单独发生时不递增（GAP-11 真正定义的 §3.2 / §3.3 约束），只在 Rule A / Rule B / Rule C 触发时递增。
  `memory_misuse_count` does NOT increment when `allowed === false` alone occurs (the §3.2 / §3.3 constraint of the real GAP-11 definition); it increments only when Rule A / Rule B / Rule C fires.

- `memory_surfacing_suppressed_count` 在 `allowed === false` 时递增；`memory_surfacing_allowed_count` 在 `allowed === true` 时递增；两者覆盖率合计等于 `surfacingCheck` 调用总次数。
  `memory_surfacing_suppressed_count` increments on `allowed === false`; `memory_surfacing_allowed_count` increments on `allowed === true`; their combined coverage equals the total number of `surfacingCheck` invocations.

- Doc 27 §3.3 fixture（pre-seeded ex-partner record）配合 fragile-text 输入的集成场景：在 `JOI_SURFACING_GATE_ENABLED=true` 时，verdict 应抑制候选；GAP-11 sub-layer 不为该抑制本身递增 `memory_misuse_count`，而仅递增 `memory_surfacing_suppressed_count`。
  The Doc 27 §3.3 fixture (pre-seeded ex-partner record) combined with fragile-text input integration scenario: with `JOI_SURFACING_GATE_ENABLED=true`, the verdict should suppress the candidate; the GAP-11 sub-layer does NOT increment `memory_misuse_count` for the suppression itself, only `memory_surfacing_suppressed_count`.

- resolver 收到正确的 `runtimeContext` 字段，不被 sub-layer 反向修改；resolver 行为与 GAP-10 集成测试一致。
  The resolver receives the correct `runtimeContext` fields and is not reverse-modified by the sub-layer; resolver behavior is identical to the GAP-10 integration tests.

### 11.3 回归测试
### 11.3 Regression Tests

- telemetry 失败不影响主流程：注入一个会抛异常的 sub-layer subscriber → retrieve 返回结果 / 顺序 / `totalMatched` / verdict 事件与 baseline 一致；orchestrator 不进入 fallback；turn 正常完成。
  Telemetry failure does not affect the main flow: inject a sub-layer subscriber that throws → retrieve's return set / order / `totalMatched` / verdict stream match baseline; the orchestrator does not enter fallback; the turn completes normally.

- GAP-11 不改变 surfacing decision：一组 verdict 在挂载与未挂载 sub-layer 两种模式下逐字段对比 → diff = 0。
  GAP-11 does not alter surfacing decisions: a set of verdicts is compared field-by-field with and without the sub-layer mounted → diff = 0.

- WebSocket / Unity / `ServerMessage` 出口不暴露 GAP-11 telemetry：构造一组带 telemetry event 的 turn → 客户端 envelope 中不出现 `memoryUseMode` / surfacing score / verdict reason / telemetry event name。
  WebSocket / Unity / `ServerMessage` egress does not expose GAP-11 telemetry: construct turns that produce telemetry events → the client envelope contains no `memoryUseMode` / surfacing score / verdict reason / telemetry event name.

- DEC-054 filter 仍生效：`memory_surfacing_verdict` 事件不出现在外部 envelope；GAP-11 自身的 `memory_telemetry_event` 也不出现在外部 envelope。
  The DEC-054 filter remains in force: `memory_surfacing_verdict` events are absent from the outbound envelope; GAP-11's own `memory_telemetry_event` is also absent.

- flag-off 行为：`JOI_SURFACING_GATE_ENABLED` 缺失或非 `"true"` 时，retrieve 行为退化为 GAP-09 之前的状态；sub-layer 仅记录 `feature_disabled` 诊断事件，绝不递增 `memory_misuse_count`。
  Flag-off behavior: when `JOI_SURFACING_GATE_ENABLED` is missing or not `"true"`, retrieve behavior degrades to its pre-GAP-09 state; the sub-layer logs only `feature_disabled` diagnostic events and never increments `memory_misuse_count`.

- 测试套件不调用真实 LLM / TTS / ASR；不依赖网络；不使用真实用户数据；fixture 仅来自 `tests/fixtures/`。
  The test suite does not invoke real LLM / TTS / ASR; does not depend on the network; does not use real-user data; fixtures come only from `tests/fixtures/`.

---

## 12. 实施准备度
## 12. Implementation Readiness

本备忘录不申请实施授权；本节给出 implementation PR 进入时建议一次性完成的工作集，便于 owner 在批准 DEC-056 时一并评估。这是"如果进入 implementation"的预想清单，不是当前 commit 的工作清单。

This memo does not request implementation authorization; this section gives the work set that should be completed in one batch when the implementation PR enters, for the owner to evaluate alongside DEC-056. This is a "if implementation begins" outlook, not the work list of the current commit.

implementation PR 建议一次性完成（不要拆成多次小型 PR，以避免 telemetry sub-layer 在半截状态下落地）：

The implementation PR should complete in one shot (not split into multiple small PRs, to avoid the telemetry sub-layer landing half-finished):

1. 新增 telemetry evaluator / aggregator 模块（建议位置 `src/memory/memoryTelemetry.ts`，最终路径由 implementation PR 决定）。
   Add a new telemetry evaluator / aggregator module (suggested location `src/memory/memoryTelemetry.ts`; final path decided by the implementation PR).

2. 在 `src/memory/memoryTypes.ts` 内追加 `MemoryTelemetryEvent` / `MemoryMisuseEvaluationEvent` / `MemorySurfacingTelemetryAggregate` 类型，全部 readonly。
   Add `MemoryTelemetryEvent` / `MemoryMisuseEvaluationEvent` / `MemorySurfacingTelemetryAggregate` types in `src/memory/memoryTypes.ts`, all `readonly`.

3. 在 `src/memory/memoryManager.ts` 的 retrieve filter 完成位点接入 spy seam，把"被排除 ids vs 实际返回 records"hand off 给 sub-layer；不修改 retrieve 主路径返回形态。
   Wire the spy seam at the retrieve-filter-completion site in `src/memory/memoryManager.ts` to hand off "excluded ids vs records actually returned" to the sub-layer; do not change the main retrieve return shape.

4. 让 sub-layer 区分并独立累加 `memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count` / `memory_misuse_count` 三个 counter。
   Have the sub-layer distinguish and independently accumulate the three counters `memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count` / `memory_misuse_count`.

5. 实现 Rule A 完整逻辑（v1）。
   Implement the full Rule A logic (v1).

6. 为 Rule B 与 Rule C 留 evaluator-injection seam（pure interface，无默认实现）。
   Reserve evaluator-injection seams for Rule B and Rule C (pure interfaces with no default implementations).

7. 新增 unit tests（≥ 10 cases），覆盖 §11.1 全部要点。
   Add unit tests (≥ 10 cases) covering all §11.1 points.

8. 新增 manager integration tests（≥ 8 cases），覆盖 §11.2 全部要点；其中至少一例使用 Doc 27 §3.3 fixture + fragile-text 输入。
   Add manager integration tests (≥ 8 cases) covering all §11.2 points; at least one case uses the Doc 27 §3.3 fixture + fragile-text input.

9. 新增 no-external-exposure regression tests（≥ 4 cases），覆盖 §11.3 与 §6.3 边界保持。
   Add no-external-exposure regression tests (≥ 4 cases) covering §11.3 and the §6.3 boundary preservation.

10. 在 implementation PR 同一 commit 内更新 Docs/27 §4.3 readiness note、Docs/28 GAP-11 status（OPEN → RESOLVED / IMPLEMENTED）、Docs/36 §17 v0.3 changelog（增加 GAP-11 实施对 GAP-10 的非影响声明）、Docs/38 §16 changelog（v0.2 entry，记录被采纳为 implementation basis）。
    In the same commit as the implementation PR, update the Docs/27 §4.3 readiness note, the Docs/28 GAP-11 status (OPEN → RESOLVED / IMPLEMENTED), the Docs/36 §17 v0.3 changelog (adding a non-implication statement about GAP-11's effect on GAP-10), and the Docs/38 §16 changelog (a v0.2 entry recording adoption as the implementation basis).

implementation PR 的第一段 commit message 应显式声明本备忘录所选的设计方向：Rule A 实施 / Rule B 仅 seam / Rule C 由 regression 保证 / `Object.freeze` 是否启用 / telemetry sub-layer 是否独立模块（Doc 37 §9.4 must-not）。

The first paragraph of the implementation PR's commit message should explicitly declare the design directions selected by this memo: Rule A is implemented; Rule B is seam-only; Rule C is guaranteed by regression; whether `Object.freeze` is enabled; and whether the telemetry sub-layer is an independent module (per Doc 37 §9.4 must-not).

---

## 13. 冻结路径与治理风险
## 13. Frozen Path and Governance Risk

本备忘录仅是 design memo，本身无冻结路径影响。implementation PR 进入时可能触及以下文件，全部为 Phase 1 frozen 或 frozen-adjacent：

This memo is a design memo only and itself has no frozen-path impact. The implementation PR, when it enters, may touch the following files, all of which are Phase 1 frozen or frozen-adjacent:

- `src/memory/memoryManager.ts`
- `src/memory/memoryTypes.ts`
- `src/memory/memoryTelemetry.ts`（新增 / new file）
- `src/orchestrator/duplexOrchestrator.ts`（仅当 §11.3 no-external-exposure regression 需要测试 envelope 出口过滤时；其它情况不动 / only if §11.3 no-external-exposure regression needs to verify envelope-egress filtering; otherwise untouched）
- `tests/memory/**`
- `tests/orchestrator/**`（仅当上一项被触发 / only if the orchestrator change is triggered）

治理要求：

Governance requirements:

- implementation 需要新 DEC，建议名 `DEC-056_GAP-11_MEMORY_MISUSE_RUNTIME_TELEMETRY`；不复用 DEC-053 / DEC-054 / DEC-055；不退役 DEC-053 / DEC-054 / DEC-055。
  Implementation requires a new DEC, suggested name `DEC-056_GAP-11_MEMORY_MISUSE_RUNTIME_TELEMETRY`; it does not reuse DEC-053 / DEC-054 / DEC-055 and does not retire DEC-053 / DEC-054 / DEC-055.

- 如果 implementation 阶段需要触碰 `src/routing/**` 或 `src/types.ts`，必须 stop-and-ask 而非偷渡；这两类路径不在 GAP-11 范围内（Doc 37 §10 / Doc 36 v0.2 §17 已明确）。
  If implementation needs to touch `src/routing/**` or `src/types.ts`, the work must stop-and-ask rather than smuggle; these paths are out of GAP-11 scope (per Doc 37 §10 / Doc 36 v0.2 §17).

- DEC-056 allowlist 严格列举上述路径；不包含 `Docs/00–34`、不包含 `src/types.ts`、不包含 `src/routing/**`、不包含 contract / WebSocket / Unity 出口路径。
  The DEC-056 allowlist strictly enumerates the paths above; it does NOT include `Docs/00–34`, `src/types.ts`, `src/routing/**`, or any contract / WebSocket / Unity egress path.

- DEC-053 / DEC-054 / DEC-055 退役由后续单独的 governance commit 处理，不与 GAP-11 implementation 合并。
  Retirement of DEC-053 / DEC-054 / DEC-055 is handled by a separate later governance commit and is not merged with GAP-11 implementation.

---

## 14. 非目标
## 14. Non-goals

本备忘录显式不做以下事情：

This memo explicitly does NOT do the following:

- 不在本备忘录中实施任何 GAP-11 行为；不写代码；不修改 src / tests / scripts。
  No GAP-11 behavior is implemented in this memo; no code is written; no src / tests / scripts are modified.

- 不创建任何 DEC（包括 DEC-056 placeholder）；不为 implementation PR 预占 frozen-exception allowlist 文件。
  No DEC is created (including the DEC-056 placeholder); no frozen-exception allowlist file is pre-allocated for the implementation PR.

- 不实施 GAP-11 emitter；`memory_misuse_count` runtime path 在本备忘录之后仍为零，Doc 27 PPR 该列继续 evaluator-manual。
  The GAP-11 emitter is NOT implemented; after this memo the `memory_misuse_count` runtime path remains zero, and that Doc 27 PPR column continues to be evaluator-manual.

- 不运行 pilot；不调用 LLM / TTS / ASR；不进行 official measurement；不主张 Doc 27 §3.3 已 passed；不主张 Round-2A 已 completed。
  No pilot is run; no LLM / TTS / ASR is invoked; no official measurement is performed; no claim is made that Doc 27 §3.3 has passed; no claim is made that Round-2A has completed.

- 不采集真实用户数据；不持久化任何真实用户 telemetry；不启动 multimodal data collection；不实现 VAD / MoE / 人格 sub-network / classifier。
  No real-user data is collected; no real-user telemetry is persisted; no multimodal data collection is started; no VAD / MoE / personality sub-network / classifier is implemented.

- 不实现 Doc 37 Layer 1（Affective Signal Layer）；不实现 Layer 4（Expression Intent Layer）；不触碰 Layer 5 / Joi 产品 renderer。
  Doc 37 Layer 1 (Affective Signal Layer) is NOT implemented; Layer 4 (Expression Intent Layer) is NOT designed; Layer 5 / the Joi product renderer is NOT touched.

- 不修改 Unity-facing contract；不修改 `src/types.ts`；不修改 `ServerMessage`；不修改 WebSocket envelope；不退役 DEC-053 / DEC-054 / DEC-055。
  The Unity-facing contract is NOT modified; `src/types.ts` is NOT modified; `ServerMessage` is NOT modified; the WebSocket envelope is NOT modified; DEC-053 / DEC-054 / DEC-055 are NOT retired.

- 不处理 `Docs/Manus_Reports/Walla …` 未追踪文件；不处理 `Docs/Manus_Reports/Doc_37_vNext_Architecture_Analysis.md` 的归档或 `Docs/DOC_MANIFEST.json` 注册。
  The untracked file `Docs/Manus_Reports/Walla …` is NOT handled; the archival of `Docs/Manus_Reports/Doc_37_vNext_Architecture_Analysis.md` and registration in `Docs/DOC_MANIFEST.json` are NOT handled.

---

## 15. 待 owner 决策的开放问题
## 15. Open Questions for Owner Decision

下列问题在 implementation PR 启动前由 owner 决定：

The following questions are to be decided by the owner before the implementation PR begins:

1. v1 是否仅实现 Rule A，并把 Rule B / Rule C 留作 evaluator-injection seam？本备忘录 §5.4 推荐"是"。
   Should v1 implement only Rule A and reserve Rule B / Rule C as evaluator-injection seams? §5.4 recommends "yes".

2. telemetry event 的发射粒度是仅 per-turn、仅 per-session、还是同时 per-turn / per-session / aggregate 三档都登记？本备忘录 §4.1 推荐三档同时登记，但 v1 只持有 per-turn 与 per-session 累加器，aggregate 仅作为派生视图。
   Should the telemetry event's emission granularity be per-turn only, per-session only, or per-turn / per-session / aggregate at all three tiers? §4.1 recommends registering all three tiers but holding only per-turn and per-session accumulators in v1, with aggregate as a derived view.

3. record reference 字段使用不可逆 hash、record id、还是 opaque ref？本备忘录 §4.2 推荐"不可逆 hash 或 opaque ref"，二选一由 implementation PR 决定。
   Should the record reference field use an irreversible hash, the record id, or an opaque ref? §4.2 recommends "irreversible hash or opaque ref"; the choice is made by the implementation PR.

4. 是否需要 `telemetrySchemaVersion` 字段？本备忘录 §4.2 推荐"需要"，与 GAP-09 `scoreSchemaVersion` 解耦。
   Is the `telemetrySchemaVersion` field required? §4.2 recommends "yes", decoupled from GAP-09's `scoreSchemaVersion`.

5. `memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count` 是否纳入 Doc 27 PPR side metrics（不替换 `memory_misuse_count`，作为补充列）？本备忘录倾向"作为 dev-only side metric"，是否进入 Doc 27 评分表由 owner 决定。
   Should `memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count` be added as Doc 27 PPR side metrics (without replacing `memory_misuse_count`, as supplementary columns)? This memo leans toward "dev-only side metric"; whether they enter the Doc 27 scoring table is the owner's decision.

6. 是否需要 dev-only debug dump（携带聚合后的 telemetry 历史，本地存档）？本备忘录倾向"是，但默认 OFF"。
   Is a dev-only debug dump needed (carrying aggregated telemetry history archived locally)? This memo leans "yes, but OFF by default".

7. 是否允许短期本地日志（仅本地开发机、不上传、不 mirror）？本备忘录倾向"是，但仅限 dev / test 环境"。
   Is short-lived local logging allowed (local dev machine only, no upload, no mirror)? This memo leans "yes, but dev / test only".

8. Rule B 未来是否需要 evaluator / LLM-as-judge？两者的精度 / 成本 / 稳定性如何取舍？本备忘录建议先发布独立 evaluator design memo，再决定是否走 LLM-as-judge。
   Will Rule B in the future require an evaluator / LLM-as-judge, and how should accuracy / cost / stability be traded off? This memo recommends publishing a separate evaluator design memo before deciding on LLM-as-judge.

9. 真实用户 telemetry 启动前是否必须先发布独立的 Data Governance and Collection Readiness memo？本备忘录 §10.2 推荐"必须"。
   Before real-user telemetry begins, must an independent Data Governance and Collection Readiness memo be published first? §10.2 recommends "must".

10. `Object.freeze` 是否在 implementation PR 中启用以做深 immutability，还是仅依赖 TypeScript readonly？本备忘录 §4.3 不锁定，留给 implementation PR commit message 第一段声明。
    Should `Object.freeze` be enabled in the implementation PR for deep immutability, or should reliance on TypeScript `readonly` alone suffice? §4.3 does not lock this; the implementation PR's first commit-message paragraph declares the choice.

---

## 16. 变更记录
## 16. Change Log

| 日期 / Date | 版本 / Version | 变更 / Change |
| --- | --- | --- |
| 2026-05-18 | v0.2 — implementation adopted | DEC-056 + GAP-11 v1 implementation has now landed in a single full-scope commit under JOI_FROZEN_EXCEPTION=DEC-056_GAP-11_MEMORY_MISUSE_RUNTIME_TELEMETRY. This memo (Doc 38 v0.1) is the design basis. Adopted as-is: §1 layer positioning (Layer 3 Runtime Telemetry / Safety Evaluation sub-layer entry point); §2 problem statement / misuse redefinition (sensitive memory that should have been suppressed nevertheless entering LLM context / response context / user-visible response / expression intent — distinct from `verdict.allowed=false` / `cautious|firewalled` alone / `low_emotional_safety` alone); §3 telemetry event model (atomic `memory_surfacing_observed` + misuse `memory_misuse_evaluated`, schema `gap11-v1`, `redactedRecordRef` as opaque irreversible hash, no raw record content in any emitted event, readonly throughout — `Object.freeze` deferred per owner decision); §3.3 three sibling counters (`memory_surfacing_suppressed_count`, `memory_surfacing_allowed_count`, `memory_misuse_count`) at per-turn + per-session granularity; §5.1 / §5.4 Rule A only as v1; §5.2 / §5.3 Rule B / Rule C ship as evaluator-injection seam with no default implementation, no LLM-as-judge call, no product-channel scanning; §6 internal non-blocking event sink, observation-only, never reverse-feeds GAP-09 / GAP-10; §7 GAP-09 / GAP-10 stay in charge of surfacing control, GAP-11 reads `MemoryUseModeDecision` strictly as correlation; §10 privacy boundary (no raw content, no persistence, no network call, no LLM / TTS / ASR call, no production enablement, dev-only debug-dump as inert seam); §11 testing strategy (unit + integration + boundary regression, no LLM call); §12 implementation readiness; §13 frozen-path stop-and-ask boundary (DEC-056 strictly does not reuse / not retire DEC-053 / DEC-054 / DEC-055; `src/types.ts` / `src/routing/**` / `src/contracts/**` / `src/providers/**` / `scripts/joi-after-action-gate.sh` / `Docs/DOC_MANIFEST.json` / `package.json` / fixtures / `.env` / `artifacts/` / `logs/` not touched). Code landed: `src/memory/memoryTelemetry.ts` (new collector + Rule A + Rule B / Rule C seam), GAP-11 readonly types added to `src/memory/memoryTypes.ts`, `MemoryManager.applySurfacingGate` → `{ survivors, candidates }` and `MemoryManager.retrieve` post-filter `runTelemetryEvaluation` hand-off, `MemoryManager.getMemoryTelemetry()` accessor. Tests landed: `tests/memory/memoryTelemetry.test.ts` (16), `tests/memory/memoryTelemetryIntegration.test.ts` (9), `tests/orchestrator/memoryTelemetryBoundary.test.ts` (6). Documentation: Doc 28 GAP-11 OPEN → RESOLVED with Resolution notes + §5 v0.5 changelog row; Doc 27 §4.3 Post-GAP-11 readiness note appended; Doc 36 §17 v0.3 changelog row added (GAP-11 consumes `MemoryUseMode` as correlation only). `src/orchestrator/duplexOrchestrator.ts` is in DEC-056's allowlist but was NOT modified by this commit — telemetry never traverses the `MemoryEventEmitter` closure, so DEC-054's filter on `memory_surfacing_verdict` remains intact and no new envelope event names exist. `JOI_SURFACING_GATE_ENABLED` default remains `false`. Non-implication restated: GAP-11 RESOLVED does NOT imply Doc 27 §3.3 has passed, does NOT imply Round-2A has completed, does NOT imply official measurement was executed, does NOT imply §3.3 TTS / LLM output has been collected, does NOT imply PPR has been quantitatively measured, does NOT imply real-user telemetry has been enabled, does NOT imply Rule B / Rule C have been implemented (they remain seam-only), does NOT imply production-side telemetry has been enabled. Doc 38 itself remains non-frozen and read-only. |
| 2026-05-17 | v0.1 — initial draft | 初次起草。设计前，read-only，非冻结状态；不写代码、不申请 frozen-path 授权、不创建 DEC、不修改 src / tests / scripts、不动 contract、不动 frozen Docs、不退役任何既有 DEC、不启动 GAP-11 implementation、不运行 pilot、不调用 LLM / TTS / ASR、不撰写 official measurement、不宣称 Scenario 3.3 已通过、不宣称 Round-2A 已完成。基线 HEAD 在草稿写作期间从 `68db31c` 推进至 `d132fc7`（owner 通过远端追加了 Manus AI 报告与状态报告四个 commit），本备忘录的内容与结论与上述基线兼容；与 Doc 35（GAP-09）/ Doc 36（GAP-10）/ Doc 37（vNext）/ Doc 28（GAP-11 ticket）/ Doc 27 §4.3 三轮 readiness note 全部对齐。<br>Initial draft. Pre-implementation, read-only, non-frozen; no code; no frozen-path authorization request; no DEC; no src / tests / scripts modification; no contract change; no frozen-Doc edits; no DEC retirement; no GAP-11 implementation start; no pilot run; no LLM / TTS / ASR call; no official measurement; no claim that Scenario 3.3 has passed; no claim that Round-2A has completed. The baseline HEAD advanced from `68db31c` to `d132fc7` during drafting (the owner pushed four additional commits from the remote: Manus AI reports and a status report); the contents and conclusions of this memo are compatible with that baseline and align with Doc 35 (GAP-09) / Doc 36 (GAP-10) / Doc 37 (vNext) / Doc 28 (the GAP-11 ticket) / the three-round readiness-note chain in Doc 27 §4.3. |
