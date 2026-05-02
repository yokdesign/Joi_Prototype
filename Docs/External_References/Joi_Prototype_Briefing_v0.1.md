# Joi_Prototype 精简汇报文档 v0.1

## 1. 项目当前结论

`Joi_Prototype` 已完成核心技术原型搭建，当前系统已经具备：

- 单用户中文语音双工原型能力
- 可打断的实时交互主链路
- 短停顿 backchannel / 长停顿 pause fill 能力
- 安全模式与风险约束能力
- Avatar 控制语义输出能力
- 结构化日志、回放、KPI 统计与回归验证能力

`Joi_Prototype` 的当前定位不是生产系统，而是一个：

> **可运行、可观测、可回放、可验证、可继续接真实 Provider 的高保真技术原型。**

---

## 2. 已完成的核心能力

### 2.1 双工交互主链路

已完成：

- WebSocket 会话启动
- 音频帧接入
- VAD 检测
- turn 生命周期管理
- 回复生成与 TTS 模拟输出
- 用户打断（barge-in）
- speaking / yield / fallback / listening 状态切换

这意味着 Joi 的“能听、能回、能被打断”的基础链路已经跑通。

---

### 2.2 节奏型交互能力

当前系统已经不只是“问一句答一句”，还支持：

- **短停顿触发 backchannel**
  - 例如在用户讲话过程中给出轻量反馈
- **长停顿触发 pause fill**
  - 在用户停顿较久时进行承接
- **云侧延迟触发 fallback**
  - 在生成过慢时进入降级响应

这意味着项目已经开始体现 Joi 想要的“持续在场感”和“自然节奏感”。

---

### 2.3 安全与边界控制

当前系统已内建安全约束能力，可根据风险标记切换行为模式。

已覆盖风险类型包括：

- self_harm
- suicide
- extreme_dependency
- over_intimacy
- minor
- other

安全策略已真实影响：

- 是否允许双工插入
- 是否允许 backchannel / pause fill
- 是否允许完整回复
- 回复输出模式
- Avatar 可动性与表现强度

这意味着系统已经具备“识别风险并收缩行为”的基础能力，而不是只做风险标签展示。

---

### 2.4 Avatar 控制语义

当前已完成 Avatar 侧的控制语义设计与运行时映射，包括：

- gaze / expression / gesture 状态映射
- speaking / fallback / yield / listening 的控制切换
- 安全模式下降低 Avatar 表现强度

虽然尚未接真实 Unity 运行时，但控制契约已经准备好，可直接作为后续接入基础。

---

### 2.5 可观测与验证体系

`Joi_Prototype` 已经具备比较完整的研发验证闭环：

- 事件日志记录
- 指标日志记录
- 快照日志记录
- run 级 artifacts 存储
- session replay 回放
- KPI 汇总报告
- regression 回归测试
- 长时模拟脚本

这意味着当前系统不是“只能手工感受”，而是可以用数据和回放来验证行为是否符合预期。

---

## 3. 当前工程能力概况

`Joi_Prototype` 已经形成清晰模块分层：

- `websocket`：协议与会话入口
- `audio`：音频帧与 VAD
- `session`：会话与 turn 管理
- `duplex`：状态机与状态切换
- `orchestrator`：主编排、策略、安全、fallback、节奏控制
- `providers`：ASR / LLM / TTS 抽象与 Mock 实现
- `avatar`：Avatar runtime 与控制映射
- `logging / metrics / tools`：记录、回放、KPI 与回归验证

说明 `Joi_Prototype` 已经具备继续工程化扩展的结构基础。

---

## 4. 当前已经具备的交付价值

从阶段成果角度看，`Joi_Prototype` 已经交付了以下价值：

### 4.1 对产品方向的验证价值

已验证 Joi 的关键方向不是空想，而是能够通过原型落地：

- 双工节奏是可以实现和测量的
- 风险约束是可以真实生效的
- Avatar 表现可以形成结构化输出
- 用户体验可以通过 backchannel / pause fill / fallback 显著改善

### 4.2 对后续研发的基础价值

已为下一阶段打好了基础：

- 协议基本清晰
- Provider 接口已抽象
- 状态与策略层已有落点
- Replay / KPI / regression 工具已形成

### 4.3 对联调与对外展示的价值

`Joi_Prototype` 当前已经适合：

- 内部阶段汇报
- 技术验证演示
- Unity / Web 客户端并行接入
- 后续真实 Provider 替换验证

---

## 5. 当前边界与未完成项

`Joi_Prototype` 仍是原型系统，以下能力尚未完成：

- 真实 ASR 接入
- 真实 LLM 接入
- 真实低延迟流式 TTS 接入
- Unity 客户端真实联调
- 浏览器端真实麦克风与播放 ACK
- 视觉输入
- 长期记忆系统
- 多用户会话
- 生产级部署与监控

因此当前系统的准确定位应为：

> **高保真原型，不是生产版。**

---

## 6. 下一步建议

建议优先推进以下方向之一：

### 方向 A：接真实 Provider

优先替换：

- 实时 ASR
- 流式 LLM
- 低延迟 TTS

这是从“原型可演示”走向“真实体验验证”的关键一步。

### 方向 B：接 Unity / Web 客户端

优先补齐：

- 真实播放状态回传
- Avatar runtime 联调
- 调试面板增强

这是从“后端原型”走向“完整交互体验”的关键一步。

### 方向 C：强化实验闭环

继续完善：

- 更长时长模拟
- KPI 可视化
- 回归数据集
- fallback / 安全场景测试覆盖

---

## 7. 一句话汇报版结论

`Joi_Prototype` 当前已经完成一个**可运行、可观测、可验证、可继续扩展**的双工陪伴 AI 原型：

- 主链路已跑通
- 节奏型交互已落地
- 安全约束已生效
- Avatar 控制语义已建立
- 回放与 KPI 工具已具备

下一阶段最值得投入的方向，是**接真实 Provider** 与 **接真实客户端**。
