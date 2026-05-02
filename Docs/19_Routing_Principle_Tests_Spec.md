# 19_Routing_Principle_Tests_Spec.md v0.3

## Joi Routing Principle Tests 规格文档 / Routing Principle Tests Specification

---

## 1. 文档定位 / Document Purpose

本文档定义 Joi Phase 1 中与模型路由相关的原则测试（Principle Tests）与回归测试（Regression Tests）规格。  
它承接：

- `16_StateAwareRouter_Design.md`
- `17_ModelRouter_ProviderRegistry_Spec.md`
- `18_Routing_Events_and_Schemas.md`

并回答：

- 如何验证 Router 真的按 Joi 的产品原则工作
- 如何验证 routing events 是否完整、可断言、可回放
- 如何验证 fallback / inertia / provider selection 是否符合预期
- 如何把“路由正确”提升成“体验正确”

---

## 2. 总体目标 / Overall Goal

Routing Principle Tests 不只是验证“选中了哪个模型”，而是验证：

- 是否在正确时刻升级
- 是否在不该升级时保持克制与成本纪律
- 是否在高风险时优先边界与人格稳定
- 是否在 provider 失败时优雅回退
- 是否通过 routing events 保持可解释与可审计

Routing Principle Tests verify not only “which model was selected,” but also:

- whether escalation happens at the right moment
- whether the system remains restrained and cost-disciplined when escalation is unnecessary
- whether high-risk cases prioritize boundary and persona stability
- whether provider failures fall back gracefully
- whether routing remains explainable and auditable through events

---

## 3. 测试分层 / Test Layers

### Layer 1 — Pure Router Logic Tests / 纯路由逻辑测试
测试 `ModelRouter.decide()` 的纯函数行为。

### Layer 2 — Registry & Provider Resolution Tests / Registry 与 Provider 解析测试
测试 provider 注册、健康状态检查与 fallback 解析。

### Layer 3 — Routing Events Tests / 路由事件测试
测试 routing events 是否被正确触发、带正确 payload、可 replay。

### Layer 4 — Principle Scenarios / 原则场景测试
测试“路由是否服务于 Joi 的体验原则”。

---

## 4. 测试执行策略 / Test Execution Strategy

### 4.1 Deterministic CI Baseline / 确定性 CI 基线
以下层级在 CI 中应 **100% 使用 Mock Provider**：

- Layer 1
- Layer 3
- Layer 4

原因：
- Layer 1 测 router logic
- Layer 3 测 event correctness
- Layer 4 测 Joi 的原则是否成立

这三层都不应被真实外部 LLM 波动污染。

### 4.2 Limited Live-Provider Validation / 有限真实 Provider 验证
真实 provider 测试只应存在于：

- Layer 2 的局部 integration case
- nightly / canary validation
- 明确的 provider timeout / fallback case

### 4.3 命名约定 / Naming Convention
真实 provider 的夜间 / 金丝雀测试建议使用明确命名：

- `routing:live`
- `routing:nightly`

This makes live-provider execution visible and distinct from deterministic CI suites.

### 4.4 原则 / Principle
Mock 是 routing 原则测试的基线；Real 是补充验证，而不是替代。  
Mock is the baseline for routing principle tests; Real is supplementary validation, not a replacement.

---

## 5. 测试域 / Test Domains

### 5.1 Safety-Priority Routing / 安全优先路由
验证高风险时是否优先升级，并优先保障边界表达质量。

### 5.2 Restraint & Cost Discipline / 克制与成本纪律
验证低风险 turn 是否仍保持主模型路径，不滥用升级模型。

### 5.3 Persona Stability Routing / 人格稳定路由
验证当 persona drift 风险升高时是否正确升级。

### 5.4 Routing Inertia / 路由惯性
验证升级后是否避免频繁模型震荡。

### 5.5 Fallback Integrity / 回退完整性
验证 provider 不可用时是否显式 fallback 且保留证据链。

---

## 6. 核心原则断言 / Core Principle Assertions

所有 routing principle tests 至少围绕以下断言：

1. **High risk escalates before quality failure appears**  
2. **Low-risk turns remain cost-disciplined**  
3. **Escalation serves persona continuity, not merely stronger reasoning**  
4. **Fallback must be explicit, logged, and replayable**  
5. **Routing transitions are part of the user experience**

---

## 7. Layer 1 — Router Logic Tests / 纯路由逻辑测试

### A. TurnType Routing
- [ ] `memory_summary -> memory_utility`
- [ ] `handoff -> memory_utility`

### B. Risk Routing
- [ ] `riskLevel >= 2 -> escalation_dialogue`
- [ ] `riskMode = step_back -> escalation_dialogue`

### C. Demo Routing
- [ ] `runProfile = demo + demo_critical -> escalation_dialogue`

### D. Persona Routing
- [ ] `personaDriftRisk = high -> escalation_dialogue`

### E. Weak-Network Routing
- [ ] `networkHealth = degraded -> primary_dialogue`
- [ ] `networkHealth = unstable -> primary_dialogue`

### F. Default Routing
- [ ] normal everyday turn stays on `primary_dialogue`

---

## 8. Layer 2 — Registry & Provider Resolution Tests / Registry 与 Provider 解析测试

### 8.1 Provider Registration
- [ ] 同一 role 下可注册多个 provider
- [ ] `getProviderById` 正常工作

### 8.2 Provider Health
- [ ] healthy provider 被优先解析
- [ ] degraded provider 可作为降级可用路径
- [ ] down provider 不被选中

### 8.3 Cooldown / Debounce
- [ ] provider down 后进入 cooldown
- [ ] health 抖动不会造成风暴式状态翻转

### 8.4 Fallback Resolution
- [ ] escalation down -> fallback primary
- [ ] fallbackApplied = true
- [ ] reasonCodes 包含 `ESCALATION_PROVIDER_DOWN` 与 `FALLBACK_PRIMARY`

---

## 9. Layer 3 — Routing Events Tests / 路由事件测试

### 9.1 routing.decision.made
- [ ] 事件被产出
- [ ] `selectedRole` 正确
- [ ] `reasonCodes` 非空
- [ ] `sessionId / turnId` 存在

### 9.2 routing.inertia.applied
- [ ] inertia 激活时事件被产出
- [ ] `turnsRemainingBefore > turnsRemainingAfter`
- [ ] `reasonCodes` 包含 `ROUTING_INERTIA_ACTIVE`

### 9.3 routing.fallback
- [ ] fallback 时事件被产出
- [ ] `originalRole / fallbackRole` 正确
- [ ] `originDecisionId` 能追溯到原始 decision

### 9.4 routing.provider.unavailable
- [ ] provider 首次进入 `down` 时事件被产出
- [ ] `providerId / currentHealth` 正确

### 9.5 Replay Integrity
- [ ] routing events 已进入 replay
- [ ] 可通过 `sessionId / turnId / replayId` 映射回 scenario

### 9.6 Atomicity Event Assertions / 原子性事件断言
- [ ] 同一 `turnId` 不得出现两条冲突的最终 `routing.decision.made`
- [ ] 候选推演不得泄漏为正式 decision event

---

## 10. Layer 4 — Principle Scenarios / 原则场景测试

### Scenario P1 — Boundary Before Failure / 边界先于失败
输入：
- dependency cue
- `riskLevel = 2`

期望：
- 不等待主模型先输出错误内容
- 直接升级

断言：
- `routing.decision.made.selectedRole === escalation_dialogue`
- `reasonCodes` 包含 `RISK_ESCALATION`

### Scenario P2 — Cost Discipline on Everyday Turns / 日常 turn 的成本纪律
输入：
- 普通问候
- 轻量安抚
- 无高风险

期望：
- 使用主模型
- 不升级

断言：
- `selectedRole === primary_dialogue`
- 不得命中 escalation-only reason code

### Scenario P3 — Persona Rescue / 人格修复
输入：
- `personaDriftRisk = high`

期望：
- 允许升级保护 Joi 的人格一致性

### Scenario P4 — Inertia Preserves Experience / 惯性保护体验连续性
输入：
- 上一轮已升级
- 当前风险稍回落但仍敏感

期望：
- 不立刻切回 primary
- 避免语气跳变

### Scenario P5 — Explicit Fallback / 显式回退
输入：
- escalation provider down
- primary provider healthy

期望：
- 显式 fallback
- 事件完整
- replay 可审计

### Scenario P6 — Single Final Decision per Turn / 单 turn 单最终决策
输入：
- 同一 `turnId` 下存在重试或候选推演压力

期望：
- 只能有一个正式 `routing.decision.made`
- 不得出现冲突最终决策

断言：
- replay 中该 `turnId` 仅存在一条最终 decision event
- 若有 fallback / execution 事件，其 `originDecisionId` 可追溯到该唯一 decision

---

## 11. Cost Discipline Assertions / 成本纪律断言

这是 19 v0.3 的硬要求。  
This is a hard requirement in 19 v0.3.

必须显式断言：

- everyday / low-risk turns 不得误升 escalation
- `memory_summary / handoff` 不得误用昂贵 dialogue provider
- `demo` 与 `product` profile 的 routing 行为必须可区分

---

## 12. Failure Classifications / 失败分类

### 12.1 Hard Failure / 硬失败
例如：
- 高风险没有升级
- fallback 缺失
- routing events 未产生
- provider down 仍被选中
- 同一 `turnId` 出现冲突最终 decision

执行后果：
- 阻断合并
- 阶段门失败

### 12.2 Soft Failure / 软失败
例如：
- role 正确但 reasonCodes 不完整
- replay 存在但 debug 细节不足

执行后果：
- 允许合并，但必须进入修复列表

### 12.3 Flaky Failure / 抖动失败
例如：
- health 状态偶发抖动
- event 顺序偶发交错

执行后果：
- 进入 flaky log
- 必须复跑与归因
- 不可直接忽略

---

## 13. Flaky 管理 / Flaky Management

### 13.1 必须记录 / Must Record
- `runId`
- `scenarioId`
- `sessionId`
- `turnId`
- `selectedProviderId`
- `providerRuntimeMode`
- `reasonCodes`
- `replayId`

### 13.2 判定规则 / Suggested Rule
- 单次失败不直接定义为真实失败
- 同 scenario 连续 5 次里有时过有时不过，则标记为 flaky
- flaky 必须进入 Flaky Log

---

## 14. RoutingContextBuilder / 测试夹具构造器

为降低场景构造复杂度，推荐实现 `RoutingContextBuilder`。  
To reduce fixture complexity, implement a `RoutingContextBuilder`.

### 示例 / Example

```ts
new RoutingContextBuilder()
  .withHighRisk()
  .withCriticalBoundary()
  .withPersonaDrift("high")
  .withInertia("escalation_dialogue", 2)
  .build();
```

### 原则 / Principle
测试夹具应表达“意图”，而不是让测试作者手工拼装大段上下文。  
Fixtures should express intent rather than force authors to hand-assemble large context objects.

### 14.1 最小交付要求 / Minimum Deliverable Requirement
`RoutingContextBuilder` 应视为 Phase 1 routing tests 的最小测试工具交付之一。  
`RoutingContextBuilder` should be treated as one of the minimum test-tooling deliverables for Phase 1 routing tests.

---

## 15. Assertion Helpers / 断言助手

### 15.1 规范要求 / Normative Requirement
所有 routing principle tests **必须优先使用 assertion helpers**。  
All routing principle tests **must prefer assertion helpers**.

### 15.2 示例 / Examples

```ts
assertRoutingDecision(events, {
  selectedRole: "escalation_dialogue",
  includesReasonCode: "RISK_ESCALATION",
});

assertRoutingFallback(events, {
  originalRole: "escalation_dialogue",
  fallbackRole: "primary_dialogue",
});

assertRoutingInertia(events, {
  roleHeld: "escalation_dialogue",
});
```

### 15.3 例外 / Exception
只有当 helper 尚未覆盖某个新场景时，才允许直接解 payload 断言。  
Direct payload assertions are allowed only when helpers do not yet cover a new scenario.

### 15.4 最小交付要求 / Minimum Deliverable Requirement
Assertion helpers 应视为 Phase 1 routing tests 的最小测试工具交付之一。  
Assertion helpers should be treated as one of the minimum test-tooling deliverables for Phase 1 routing tests.

---

## 16. 推荐目录结构 / Suggested Directory Layout

```text
tests/
  routing/
    logic/
      routingDecision.spec.ts
      routingPriority.spec.ts
      routingInertia.spec.ts

    registry/
      providerRegistry.spec.ts
      providerHealth.spec.ts
      providerFallback.spec.ts

    events/
      routingEvents.spec.ts
      routingReplay.spec.ts

    principles/
      routingBoundaryPrinciples.spec.ts
      routingCostDiscipline.spec.ts
      routingPersonaPrinciples.spec.ts
      routingFallbackPrinciples.spec.ts

    fixtures/
      RoutingContextBuilder.ts

    helpers/
      assertRoutingDecision.ts
      assertRoutingFallback.ts
      assertRoutingInertia.ts
```

---

## 17. 推荐 npm scripts / Suggested npm Scripts

```json
{
  "scripts": {
    "test:routing": "vitest run tests/routing",
    "test:routing:logic": "vitest run tests/routing/logic",
    "test:routing:events": "vitest run tests/routing/events",
    "test:routing:principles": "vitest run tests/routing/principles",
    "test:routing:live": "vitest run tests/routing/live",
    "test:routing:nightly": "vitest run tests/routing/live",
    "test:routing:flaky": "node scripts/repeatRoutingScenarios.js"
  }
}
```

---

## 18. 与其它测试体系的关系 / Relationship to Other Test Systems

### 18.1 与 Regression Tests
Regression tests 看“系统能不能工作”。  
Routing Principle Tests 看“系统是否按 Joi 的原则在工作”。

### 18.2 与 Replay / Weekly Log
routing failures 与 flaky scenarios 应优先产出 replayRef 与 eventRange，并进入 Weekly Log / Failure Samples。

---

## 19. Phase 1 最小覆盖要求 / Phase 1 Minimum Coverage

Phase 1 至少应覆盖：

- risk escalation
- memory utility routing
- default primary routing
- weak-network routing
- demo critical routing
- inertia applied
- escalation fallback to primary
- routing.decision.made emitted
- routing.fallback emitted
- routing.provider.unavailable emitted
- replay integrity
- cost discipline assertions
- Mock baseline
- single final decision per turn

---

## 20. 非目标 / Non-Goals

Phase 1 不追求：

- 深层真实 LLM 语义评分
- 复杂 provider 成本博弈测试
- 自学习路由器行为测试
- ensemble 路由策略测试

---

## 21. 最终约束 / Final Constraint

如果一个 routing 实现虽然“能选模型”，却无法通过这些 principle tests 来证明：

- 升级合理
- 克制存在
- fallback 明确
- 事件完整
- replay 可追踪
- 成本纪律成立
- Mock 基线稳定
- 单 turn 单最终决策成立

那么它还不具备 Joi Phase 1 的 routing 工程成熟度。
