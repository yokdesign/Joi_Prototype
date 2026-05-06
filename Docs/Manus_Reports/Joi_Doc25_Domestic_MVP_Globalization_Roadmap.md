# Doc 25：Joi 国内 MVP 与未来全球化路线图

**文档编号**：Doc 25
**版本**：v1.0
**归属项目**：HIMO / Joi 项目
**文档性质**：战略方向与工程规范文件
**关联文档**：`00_SOURCE_OF_TRUTH.md`、`AI_HANDOFF.md`、`Doc 11`、`Doc 15`、`Doc 24`

---

## 1. 当前战略方向

Joi 当前阶段将优先完成国内 MVP，验证产品体验，并寻求国内融资、产业资源或战略支持。现阶段暂不优先设立新加坡或其他境外主体。

当前核心目标如下：

- 完成 MVP，验证"在场感优先"的交互闭环
- 打磨具备说服力的路演 Demo
- 寻求国内融资与产业支持
- 在中国市场建立产品、团队和技术可信度
- 为未来合规出海保留路径

---

## 2. 工程事实源策略

当前工程工作流继续有效，各节点职责如下：

| 节点 | 路径 | 职责 |
|------|------|------|
| JP VPS | `/home/agent/Joi_Prototype` | 工程基础设施与版本事实源 |
| GitHub 私有仓库 | `git@github.com:yokdesign/Joi_Prototype.git` | 版本治理与多 AI 协作 |
| Windows 本地工作副本 | `K:\JOI\JoiPrototype_canonical` | 本地开发环境 |
| Google Drive 镜像 | — | 仅用于文档查看与临时上下文导出 |

**重要说明**：JP VPS 和 GitHub 是工程基础设施与版本事实源，而不是法律意义上的境外技术来源证明。该工程结构不应被描述为规避中国技术出口审查的安排。

---

## 3. 国内 MVP 定位

MVP 阶段应被定位为中国市场优先的产品验证阶段。

**可以使用的资源：**
- 中文交互场景与国内演示环境
- 国内融资叙事与本地路演资源
- 中国市场产品反馈

**应当避免的行为：**在 MVP 阶段，应避免过早将真实敏感用户数据混入核心 runtime、训练流程或长期记忆系统。

---

## 4. MVP 阶段数据边界

在 Phase 2 和 MVP 开发期间，以下数据**不得**提交到 GitHub、不得存放在 JP VPS 的代码仓库中，也不得进入 Google Drive 文档镜像：

**用户隐私数据：**
- 真实用户语音录音、视频录像、聊天记录
- 人脸数据、生物识别数据
- 心理或情绪诊断数据
- 长期用户记忆记录

**工程敏感数据：**
- API keys 与环境变量
- 模型 provider 凭证
- 训练数据集、微调数据集、模型权重

可以使用合成数据、mock 数据、Demo 脚本和经过明确授权的测试素材，但必须清晰标注其来源和用途。

---

## 5. Joi Core Runtime 与 Joi China MVP 的边界

Joi 应持续区分两个层面，防止数据污染。

### 5.1 Joi Core Runtime（可复用工程底座）

Joi Core Runtime 是可复用的产品和工程底座，包含以下核心组件：

| 组件 | 说明 |
|------|------|
| 状态机（State Machine） | 驱动 Joi 行为的核心运行时 |
| 情绪权限系统（Emotion Authority） | 管理情绪状态的权限与边界 |
| 同步时钟（Sync Clock） | 多模态时序对齐 |
| 记忆架构（Memory Architecture） | 四层记忆与凝练机制 |
| 安全边界（Safety Boundary） | 风险级别判定与降级策略 |
| Runtime Routing | 多模型路由决策 |
| Provider Abstraction | 服务商统一抽象层 |
| Unity-facing Contracts | 渲染层接口协议 |
| Demo Experience Structure | 演示体验结构 |

Joi Core Runtime 应尽量保持通用性，不绑定未经治理的中国真实用户数据。

### 5.2 Joi China MVP（国内验证与落地层）

Joi China MVP 是国内验证与落地层，可以包括：
- 中文 Demo 脚本与本地路演场景
- 国内 provider 测试与市场反馈
- 本地融资材料与中国特定合规要求

China MVP 可以用于验证产品市场匹配度，但不应将未经治理的个人数据污染到可复用核心 runtime 中。

---

## 6. 未来全球化原则

Joi 未来可以追求全球化，但不应通过过早设立境外主体来制造形式上的隔离。未来路径应按以下顺序推进：

1. **完成 MVP**，验证产品核心体验
2. **建立国内产品与团队可信度**，形成可背书的商业案例
3. **明确 IP 归属**，完成知识产权权属梳理
4. **明确数据来源**，建立数据血缘追踪机制
5. **分离数据与技术**，将中国用户数据与全球可复用技术模块隔离
6. **咨询专业律师**，在海外融资、授权、并购或主体重组前完成法律尽调
7. **依法申请审查**，如有需要，依法申请技术出口、数据出境或安全审查相关程序

---

## 7. 当前决策汇总

| 决策项 | 结论 |
|--------|------|
| 新加坡主体 | 现阶段不优先设立 |
| 工程基础设施 | 继续使用 JP VPS 与 GitHub |
| 境外基础设施定性 | 不得描述为 Joi 非中国来源的法律证明 |
| 全球化路径 | 保留未来合规全球化的可选路径 |
| 真实用户数据 | 不得进入代码仓库 |
| 下一步工程任务 | 进入 Phase 2 P0 Real Provider Integration |

---

## 8. 实际开发规则

在 MVP 阶段，所有 AI assistant、开发工具和协作者都应遵守以下规则：

**允许进入 Git 仓库的内容：**
- 代码、文档、测试和 runtime contract

**禁止进入 Git 仓库的内容：**
- 真实用户数据
- API key 和 provider credentials（只能放在本地 `.env` 或受控 secret 管理系统中）

**工作流规范：**
- Google Drive 镜像只用于文档查看、分享和临时上下文导出
- ChatGPT Project 上传文件只作为上下文快照，不作为事实源
- 正式修改必须进入 Git commit
- **禁止使用 `git add .`**
- 未经批准不得修改 `Docs/01` 至 `Docs/24`

---

## 9. 下一步

在本文档提交并同步到 GitHub、JP VPS 和 Google Drive 镜像后，Joi 将进入：

**Phase 2 P0 Real Provider Integration**

重点任务包括：

| 任务 | 说明 |
|------|------|
| Real LLM Provider Integration | 接入真实大语言模型服务商，替换 MockLLMProvider |
| Real TTS Provider Integration | 接入真实语音合成服务商，替换 MockTTSProvider |
| Real ASR Provider Integration | 接入真实语音识别服务商，替换 MockASRProvider |
| Runtime Baseline | 建立真实 provider 环境下的运行时基线 |
| Provider Failure Fallback | 实现服务商故障时的平滑降级策略 |
| Event Schema Stability | 确保事件 Schema 在真实 provider 下的稳定性 |
| Unity-facing Contract Preservation | 保持 Unity 渲染层接口协议不变 |

---

## 10. 与既有文档的关系

本文档不覆盖 Phase 1 已冻结的架构文档（v0.14.4）。本文档补充并与以下文件协同生效：

- `Docs/00_SOURCE_OF_TRUTH.md`
- `Docs/AI_HANDOFF.md`
- `Docs/DOC_MANIFEST.json`
- `Docs/11_Safety_Boundary.md`
- `Docs/15_Runtime_Multi_Model_Routing.md`
- `Docs/24_Phase2_P0_Real_Provider_Integration_and_Runtime_Baseline.md`

**Joi 的产品北极星保持不变：**

> **在场感优先，而不是功能堆叠。**
