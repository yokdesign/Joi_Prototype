# 07_Workspace_Topology.md v1.2

## 1. 文档定位 / Document Purpose

`07_Workspace_Topology.md` 用于定义 Joi Phase 1 的**开发拓扑、运行拓扑与职责边界**。  
它不是单纯的服务器清单，而是描述“哪些事情在哪一层发生、为什么在那里发生、如何彼此连接”的工程文档。

`07_Workspace_Topology.md` defines the **development topology, runtime topology, and responsibility boundaries** of Joi Phase 1.  
It is not merely a server list, but an engineering document describing what happens where, why it happens there, and how the parts connect.

---

## 2. 当前现实约束 / Current Real-World Constraints

Joi 项目当前的工作环境具有明确现实约束：  
The Joi project currently operates under explicit real-world constraints:

- 核心代码主要通过 Cursor 在日本 VPS 上编写  
  core code is primarily written via Cursor on a Japan VPS
- 项目主存储位于日本 VPS  
  the primary project storage lives on the Japan VPS
- Unity 在本地 Windows 11 机器上运行  
  Unity runs on the local Windows 11 machine
- 路演与高质量表现层更依赖本地 GPU 与本地渲染  
  demo-grade presentation depends more on local GPU and rendering
- 实时语音、多模态与网络抖动会直接影响主观在场感  
  real-time voice, multimodality, and network jitter directly affect subjective presence

---

## 3. 设计目标 / Design Goals

### 3.1 清晰职责边界 / Clear Responsibility Boundaries
不要让“哪里都能跑一点”的混乱架构污染体验。  
Avoid an architecture where “a bit of everything runs everywhere.”

### 3.2 为路演版与产品版同时服务 / Serve Both Demo and Product Tracks
同一套拓扑应能支持高表现力的路演模式与更可持续的产品模式。  
The topology should support both high-impact demo mode and more sustainable product mode.

### 3.3 最小化实时链路抖动 / Minimize Real-Time Jitter
所有会伤害在场感的延迟点都必须被显式识别。  
All latency points that can hurt presence must be explicitly identified.

### 3.4 可降级 / Degradable
网络差、服务慢、模型慢时，系统不能整体崩。  
When network or services degrade, the system must not collapse as a whole.

### 3.5 跨物理边界保持整体性 / Preserve Unity Across Physical Boundaries
Joi 必须跨越本地设备、远端控制平面与公网链路仍像一个整体。  
Joi must still feel like one coherent entity across local devices, remote control planes, and public network links.

---

## 4. 总体拓扑 / Overall Topology

Joi Phase 1 建议采用如下分层拓扑：  
Joi Phase 1 should adopt the following layered topology.

```text
[ Local Windows 11 + Unity + Devices ]
        |
        |  Real-time presentation / sensing bridge
        v
[ Agent Runtime Gateway ]
        |
        |  Event stream / duplex transport
        v
[ Japan VPS - Agent Core / Services / Storage ]
        |
        |  Model APIs / external tools / logs / memory
        v
[ External Services / Providers / Optional Plugins ]
```

---

## 5. 本地层 / Local Layer

本地层是 Joi 的**存在感前线（Presence Frontline）**。  
The local layer is Joi’s **Presence Frontline**.

### 5.1 本地层职责 / Responsibilities
- Unity Avatar Runtime  
- 本地摄像头与 Kinect 类设备接入  
  local camera and Kinect-like device access
- 本地麦克风采集  
  microphone capture
- 本地 VAD / speech onset detection  
- 低延迟表现层控制  
  low-latency presentation control
- 口型、表情、注视、动作播放  
  lip-sync, expression, gaze, motion playback
- 本地 waiting / thinking / listening pose 掩护  
  local waiting / thinking / listening pose masking

### 5.2 为什么本地化 / Why Local
以下能力必须尽可能靠近本地 GPU 与设备：  
The following should stay close to the local GPU and devices:

- 高质量视觉渲染  
  high-quality visual rendering
- 微表情与口型  
  micro-expressions and lip sync
- 摄像头 / 体感数据采集  
  camera/body-sensing data acquisition
- 延迟掩护型待机动作  
  latency-masking idle motion
- 用户开始说话后的第一时间反应  
  the very first reaction when the user starts speaking

### 5.3 核心原则 / Core Principle
**本地层优先负责一切最直接决定“她就在这里”的能力。**  
**The local layer should own the capabilities that most directly determine “she is here.”**

---

## 6. Agent Runtime Gateway / 网关层

网关层用于连接本地表现层与远端 Agent Core。  
The gateway connects the local presentation layer with the remote Agent Core.

### 6.1 职责 / Responsibilities
- 本地与远端事件流桥接  
  bridging local and remote event streams
- duplex 音频 / ASR / TTS 管道协调  
  duplex audio / ASR / TTS pipeline coordination
- 连接状态维护  
  connection state maintenance
- reconnect / fallback / buffer  
- 会话身份与 turn 对齐  
  session identity and turn alignment

### 6.2 原则 / Principle
网关层不承载 Joi 的核心人格逻辑。  
The gateway must not carry Joi’s core persona logic.

它是桥，不是大脑。  
It is a bridge, not the brain.

### 6.3 传输分级原则 / Transport Tiering Principle
不同类型的数据流，不应默认走同一种传输策略。  
Different kinds of data should not automatically share the same transport strategy.

建议按以下类别理解：  
Suggested categories:

- **实时媒体流**：优先低延迟  
  **real-time media streams**: low-latency first
- **关键状态事件**：优先可达、可排序  
  **critical state events**: delivery and order first
- **回放 / 证据数据**：优先完整性与可追溯性  
  **replay / evidence data**: integrity and traceability first

### 6.4 网关必须知道什么最怕什么 / The Gateway Must Know What Fears What
**网关层必须知道“什么最怕晚，什么最怕丢，什么最怕乱序”。**  
**The gateway must know what fears delay, what fears loss, and what fears disorder.**

---

## 7. 日本 VPS 层 / Japan VPS Layer

日本 VPS 是 Joi 当前阶段的**核心后端控制平面（Control Plane）**。  
The Japan VPS is the **core backend control plane** of Joi at this stage.

### 7.1 主要职责 / Main Responsibilities
- Agent Core 运行  
  Agent Core runtime
- Session Engine / Event Bus  
- Dialogue Engine  
- Emotion Authority  
- Memory Manager  
- Permission Guard  
- transcript / snapshot / replay storage  
- 插件与技能协调  
  plugin and skill coordination

### 7.2 为什么放在日本 VPS / Why Japan VPS
- 已经是当前主要开发与存储环境  
  already the primary development and storage environment
- 便于远程开发与集中式部署  
  suitable for remote development and centralized deployment
- 相较更远区域，通常具有更可控的亚洲链路延迟  
  often offers more controllable latency for Asia-linked development

### 7.3 核心原则 / Core Principle
**远端层优先负责一切决定“她是谁、她为什么这样回应”的能力。**  
**The remote layer should own the capabilities that determine “who she is and why she responds this way.”**

---

## 8. 外部服务层 / External Services Layer

Joi Phase 1 可以接入外部服务，但应将其视为**可替换部件**。  
Joi Phase 1 may connect to external services, but they must be treated as **replaceable components**.

### 8.1 可能接入的外部服务 / Potential External Services
- ASR service  
- TTS service  
- LLM APIs  
- Vision model APIs  
- 通知、日历、音乐等插件能力  
  notification, calendar, music, and similar plugin services

### 8.2 原则 / Principle
外部服务不能反向定义 Joi 的架构。  
External services must not define Joi’s architecture in reverse.

即：
- Joi 不是某个模型的壳  
- Joi 不是某家 TTS 的前端  
- Joi 不是某个外设 SDK 的拼接器  

Joi is not merely:
- a shell around one model
- a frontend to one TTS vendor
- a pile of SDK integrations

---

## 9. 语音起始本地优先原则 / Local-First Speech Onset Principle

用户开始说话后的第一时间反应，必须优先由本地层触发。  
The first reaction after the user starts speaking must be triggered locally first.

### 9.1 本地优先触发的内容 / Locally Triggered First-Response Behaviors
- `listening`
- `listening_yielding`
- 轻微 gaze 切换  
  subtle gaze shift
- 聆听态微表情  
  listening-state micro-expression

### 9.2 原则 / Principle
本地层不需要等待远端语义确认，才能先把“她听见了”成立起来。  
The local layer does not need to wait for remote semantic confirmation before making “she heard you” feel real.

### 9.3 说明 / Note
远端 ASR、Dialogue Engine、Emotion Authority 仍然决定更深层的语义与回应路径。  
Remote ASR, the Dialogue Engine, and Emotion Authority still determine deeper semantics and response strategy.

---

## 10. 开发拓扑 / Development Topology

### 10.1 当前建议开发形态 / Recommended Current Development Shape
- 代码主仓库：日本 VPS  
  main repo on Japan VPS
- 日常编辑：Cursor over SSH / remote dev  
- 本地 Unity 工程：本地 Windows 11  
  local Unity project on Windows 11
- 文档与架构文件：与主仓库保持同步  
  docs synchronized with main repo
- 回放日志 / 关键实验结果：远端归档，本地可视检查  
  replay logs archived remotely, inspectable locally

### 10.2 原则 / Principle
开发拓扑应匹配运行拓扑，但不能完全等同。  
Development topology should mirror runtime topology, but not be identical.

本地可为了调试存在更多可视化工具；  
路演版可为了惊艳使用更重的本地资源；  
产品版则应更重视稳定与可迁移。  
Local dev may include richer debugging tools, the demo track may use heavier local resources for impact, while the product track should prioritize stability and portability.

---

## 11. 路演版拓扑 / Demo Track Topology

路演版应优先保证“看起来像真的在场”。  
The demo track should prioritize looking and feeling truly present.

### 11.1 路演版建议 / Recommendations
- Unity 与感知设备尽量本地化  
  keep Unity and sensing devices as local as possible
- 预热关键资源  
  prewarm critical resources
- 对外部服务设置 fallback  
  set fallbacks for external services
- 在本地层准备 waiting / thinking / listening 掩护动作  
  prepare masking poses locally
- 对关键对话桥段可进行受控预设  
  use controlled presets for critical dialogue beats

### 11.2 原则 / Principle
路演版允许为惊艳而受控，但不得伪造 Joi 的核心能力边界。  
The demo track may be controlled for wow-effect, but must not fake Joi’s core capability boundaries.

---

## 12. 产品版拓扑 / Product Track Topology

产品版应优先保证稳定、恢复与可持续扩展。  
The product track should prioritize stability, recovery, and sustainable extensibility.

### 12.1 产品版建议 / Recommendations
- 远端 Agent Core 服务化  
  service-oriented remote Agent Core
- 本地表现层与远端控制平面明确分离  
  explicit separation between local presentation and remote control plane
- 支持更稳健的 reconnect / resume  
  stronger reconnect / resume support
- 更克制地依赖高算力本地 GPU  
  rely less aggressively on heavy local GPU

---

## 13. 延迟敏感点 / Latency-Sensitive Points

Joi 拓扑中最敏感的链路包括：  
The most latency-sensitive points include:

- 麦克风采集 → 本地 VAD  
  mic capture → local VAD
- 本地 VAD → 本地 listening 外显变化  
  local VAD → local listening-state visual change
- 音频上传 → 远端 ASR partial  
  audio uplink → remote ASR partial
- 用户结束说话 → LLM first delta  
  user speech end → LLM first delta
- LLM first delta → TTS first audio  
  LLM first delta → TTS first audio
- TTS audio → lip sync  
  TTS audio → lip sync
- speaking → interruption detection  
  speaking → interruption detection
- interruption commit → avatar yield  
  interruption commit → avatar yield

这些链路必须优先监控。  
These must be top-priority monitoring paths.

---

## 14. 可靠性与降级 / Reliability and Degradation

### 14.1 必须具备 / Must Have
- jitter buffer  
- reconnect strategy  
- snapshot recovery  
- replay log  
- feature flags  
- local idle / thinking fallback states

### 14.2 降级优先级 / Degradation Priority
优先保住以下体验：  
Preserve these first:

1. 她还在听我  
   she is still listening
2. 她没有死掉  
   she has not “died” or frozen
3. 她还是她  
   she is still herself
4. 她能继续接上来  
   she can continue from here

### 14.3 本地主动降级生存能力 / Autonomous Local Fallback
当网关心跳超时、远端失联或关键服务不可用时，本地层必须具备最小自主生存能力。  
When gateway heartbeats time out, remote services disconnect, or key services fail, the local layer must retain minimum autonomous fallback ability.

最低要求包括：  
Minimum requirements include:

- 平滑退出 speaking 态  
  gracefully exit speaking state
- 回到可信的 idle / silent presence baseline  
  return to a credible idle / silent-presence baseline
- 保持 breathing / gaze / posture 的低侵入活性  
  preserve low-intrusion breathing, gaze, and posture aliveness
- 避免角色冻结在异常姿态  
  avoid freezing in a broken pose
- 用不出戏的方式提示连接中断或等待恢复  
  indicate disconnection or recovery gracefully without breaking immersion

### 14.4 核心原则 / Core Principle
**失去远端连接时，Joi 可以暂时变安静，但不能变成尸体。**  
**When remote control is lost, Joi may become quieter, but she must not become a corpse.**

---

## 15. 安全与权限边界 / Safety and Permission Boundaries

拓扑层面必须明确：  
At the topology level, it must be explicit that:

- 摄像头与体感原始数据优先在本地处理  
  raw camera/body-sensing data should preferably be processed locally
- 远端接收的是尽量抽象化的事件，而非不必要的原始隐私流  
  remote services should receive abstracted events where possible, not unnecessary raw private streams
- 长期记忆写入必须经过 Permission Guard  
  long-term memory writes must pass through Permission Guard
- 外部服务访问必须可追踪  
  external service access must be traceable

---

## 16. Replay Data Topology / 回放数据拓扑

Joi 的回放系统跨越本地层与远端层，因此必须明确哪些证据由谁产出、存在哪、如何关联。  
Because Joi’s replay system spans both local and remote layers, it must be explicit which evidence is produced where, where it is stored, and how it is linked.

### 16.1 本地产出 / Local Outputs
- Unity 录屏  
  Unity screen recordings
- 本地音频切片  
  local audio clips
- 本地表现层状态切片  
  local presentation-state slices
- 本地设备采集原始或半抽象化片段  
  raw or semi-abstracted local sensing segments

### 16.2 远端产出 / Remote Outputs
- Agent Core 事件流  
  Agent Core event stream
- session snapshot  
- transcript  
- replay manifest  
- metrics / timing budget records

### 16.3 归档原则 / Archival Principle
- 回放主索引优先放远端  
  replay master indices should live remotely
- 大媒体可本地缓存后异步上传  
  large media may be cached locally and uploaded asynchronously
- Weekly Log 优先引用 `replayId / manifestRef`，而不是散乱文件名  
  Weekly Logs should reference `replayId / manifestRef` rather than loose filenames

### 16.4 目的 / Purpose
这套拓扑用于把：

- 02 中的 Replay & Evidence Infrastructure  
- 05 中的 Replay-Time Reconstruction  
- 06 中的 Evidence Attachments  

真正连接成一个可操作的证据系统。  
This topology connects the replay/evidence infrastructure in 02, replay-time reconstruction in 05, and evidence attachments in 06 into one operational evidence system.

---

## 17. Shared Contract Layer / 共享契约层

Joi 是分布式陪伴系统，不允许本地层、网关层、远端层各自理解不同的“真相”。  
Joi is a distributed companion system; the local layer, gateway layer, and remote layer must not drift into different “truths.”

### 17.1 必须共享的核心契约 / Shared Core Contracts
- `JoiTimedEvent`
- state enums
- permission enums
- safety risk enums
- de-escalation mode enums
- emotion output schema
- memory category enums
- memory write disposition enums
- replay manifest schema

### 17.2 原则 / Principle
这些契约必须作为共享定义维护，而不是由各层自行复制并演化。  
These contracts must be maintained as shared definitions rather than copied and evolved independently by each layer.

### 17.3 最终警告 / Final Warning
**没有共享契约的分布式陪伴系统，最终一定会漂移成多个真相。**  
**A distributed companion system without shared contracts will drift into multiple truths.**

---

## 18. 建议目录映射 / Suggested Topology-to-Repo Mapping

```text
/local-unity/
  avatar/
  scenes/
  animation/
  sensors/
  runtime-bridge/

/agent-core/
  session/
  events/
  dialogue/
  emotion/
  memory/
  permissions/
  recovery/

/infra/
  storage/
  replay/
  metrics/
  configs/

/shared-contracts/
  events/
  schemas/
  enums/
  replay/
```

---

## 19. 评价指标 / Evaluation Metrics

工作区与运行拓扑至少以以下指标评估：  
The topology should be evaluated with at least:

- 本地表现层首响应延迟  
  local presentation first-response latency
- 远端事件流往返延迟  
  remote event-stream round-trip latency
- reconnect 成功率  
  reconnect success rate
- recovery completeness  
- 本地设备采集稳定性  
  local device capture stability
- 路演模式连续运行时长  
  demo-mode continuous runtime stability
- 本地 fallback 成功率  
  local fallback success rate
- replay evidence linkage completeness  
  回放证据链完整度

---

## 20. Phase 1 非目标 / Phase 1 Non-Goals

以下内容不是本阶段拓扑目标：  
The following are not topology goals for this phase:

- 一次性设计全球生产级大规模微服务网格  
  a fully global production microservice mesh from day one
- 让所有端都具备完全同等能力  
  making every client endpoint equally capable
- 在拓扑层过度追求“云原生完整性”而伤害体验  
  over-optimizing cloud-native purity at the expense of presence
- 在没有验证体验前过早扩展复杂基础设施  
  expanding complex infrastructure before the experience is validated

---

## 21. 最终约束 / Final Constraint

拓扑不是为了“看起来专业”，而是为了保证：  
The topology is not for looking sophisticated, but for ensuring:

- Joi 的大脑清楚  
  Joi’s brain is well-defined
- Joi 的身体不迟钝  
  Joi’s body is not sluggish
- Joi 的关系不断裂  
  Joi’s relational continuity does not break
- Joi 的边界可控  
  Joi’s boundaries remain controllable
- Joi 跨越物理边界仍像一个整体  
  Joi still feels like one coherent being across physical boundaries
