# 25_Domestic_MVP_and_Globalization_Roadmap.md

# Joi 国内 MVP 与未来全球化路线图  
# Joi Domestic MVP and Future Globalization Roadmap

---

## 1. 当前战略方向  
## 1. Current Strategic Direction

Joi 当前阶段将优先完成国内 MVP，验证产品体验，并寻求国内融资、产业资源或战略支持。

At the current stage, Joi will prioritize completing a domestic MVP, validating the product experience, and seeking domestic financing, industrial resources, or strategic support.

现阶段暂不优先设立新加坡或其他境外主体。

At this stage, Joi will not prioritize setting up a Singapore or other overseas entity.

当前核心目标是：

The immediate goals are:

- 完成 MVP  
  Complete the MVP

- 验证“在场感优先”的交互闭环  
  Validate the presence-first interaction loop

- 打磨具备说服力的路演 Demo  
  Build a convincing roadshow demo

- 寻求国内融资与产业支持  
  Seek domestic financing and industrial support

- 在中国市场建立产品、团队和技术可信度  
  Establish product, team, and technical credibility in China

- 为未来合规出海保留路径  
  Preserve a future compliant globalization path

---

## 2. 工程事实源策略  
## 2. Engineering Source Policy

当前工程工作流继续有效：

The current engineering workflow remains valid:

- JP VPS: `/home/agent/Joi_Prototype`
- GitHub Private Repo: `git@github.com:yokdesign/Joi_Prototype.git`
- Windows local working copy: `K:\JOI\JoiPrototype_canonical`
- Google Drive mirror: documentation mirror only

该工作流的目的包括：

This workflow is used for:

- 提升工程开发效率  
  Engineering efficiency

- 统一版本治理  
  Version governance

- 支持多 AI 协作  
  Multi-AI collaboration

- 提高远程开发稳定性  
  Remote development stability

- 建立清晰的 canonical source control  
  Establishing clear canonical source control

该工程结构不应被描述为规避中国技术出口审查的安排。

This engineering setup should not be described as a structure designed to evade Chinese technology export review.

JP VPS 和 GitHub 是工程基础设施与版本事实源，而不是法律意义上的境外技术来源证明。

The JP VPS and GitHub are engineering infrastructure and version-control sources of truth, not legal proof that the technology is foreign-originated.

---

## 3. 国内 MVP 定位  
## 3. Domestic MVP Positioning

MVP 阶段应被定位为中国市场优先的产品验证阶段。

The MVP phase should be treated as a China-first product validation stage.

Joi 可以使用：

Joi may use:

- 中文交互场景  
  Chinese-language interaction scenarios

- 国内演示环境  
  Domestic demo environments

- 国内融资叙事  
  Domestic financing narratives

- 本地路演资源  
  Local roadshow resources

- 中国市场产品反馈  
  China-based product feedback

但在 MVP 阶段，应避免过早将真实敏感用户数据混入核心 runtime、训练流程或长期记忆系统。

However, during the MVP phase, Joi should avoid prematurely mixing sensitive real user data into the core runtime, training pipeline, or long-term memory system.

---

## 4. MVP 阶段数据边界  
## 4. Data Boundary During MVP

在 Phase 2 和 MVP 开发期间，以下数据不得提交到 GitHub，不得存放在 JP VPS 的代码仓库中，也不得进入 Google Drive 文档镜像：

During Phase 2 and MVP development, the following data must not be committed to GitHub, stored in the JP VPS code repository, or included in the Google Drive documentation mirror:

- 真实用户语音录音  
  Real user voice recordings

- 真实用户视频录像  
  Real user video recordings

- 真实用户聊天记录  
  Real user chat logs

- 人脸数据  
  Face data

- 生物识别数据  
  Biometric data

- 心理或情绪诊断数据  
  Psychological or emotional diagnosis data

- 长期用户记忆记录  
  Long-term user memory records

- API keys  
  API keys

- 环境变量  
  Environment variables

- 模型 provider 凭证  
  Model provider credentials

- 训练数据集  
  Training datasets

- 微调数据集  
  Fine-tuning datasets

- 模型权重  
  Model weights

可以使用合成数据、mock 数据、Demo 脚本和经过明确授权的测试素材，但必须清晰标注其来源和用途。

Synthetic data, mock data, demo scripts, and explicitly authorized test assets may be used, but their source and purpose must be clearly labeled.

---

## 5. Joi Core Runtime 与 Joi China MVP 的边界  
## 5. Boundary Between Joi Core Runtime and Joi China MVP

Joi 应持续区分两个层面：

Joi should maintain a clear distinction between two layers:

### 5.1 Joi Core Runtime

Joi Core Runtime 是可复用的产品和工程底座。

Joi Core Runtime is the reusable product and engineering foundation.

它包括：

It includes:

- 状态机  
  State machine

- 情绪权限系统  
  Emotion authority

- 同步时钟  
  Sync clock

- 记忆架构  
  Memory architecture

- 安全边界  
  Safety boundary

- runtime routing  
  Runtime routing

- provider abstraction  
  Provider abstraction

- Unity-facing contracts  
  Unity-facing contracts

- Demo experience structure  
  Demo experience structure

Joi Core Runtime 应尽量保持通用性，不绑定未经治理的中国真实用户数据。

Joi Core Runtime should remain as general-purpose as possible and should not be bound to uncontrolled real user data from China.

### 5.2 Joi China MVP

Joi China MVP 是国内验证与落地层。

Joi China MVP is the domestic validation and deployment layer.

它可以包括：

It may include:

- 中文 Demo 脚本  
  Chinese demo scripts

- 本地路演场景  
  Local roadshow scenarios

- 国内 provider 测试  
  Domestic provider testing

- 国内市场反馈  
  Domestic market feedback

- 本地融资材料  
  Local financing materials

- 中国特定合规要求  
  China-specific compliance requirements

China MVP 可以用于验证产品市场匹配度，但不应将未经治理的个人数据污染到可复用核心 runtime 中。

The China MVP may validate product-market fit, but it should not contaminate the reusable core runtime with uncontrolled personal data.

---

## 6. 未来全球化原则  
## 6. Future Globalization Principle

Joi 未来可以追求全球化，但不应通过过早设立境外主体来制造形式上的隔离。

Joi may pursue globalization in the future, but it should not rely on premature offshore restructuring to create only formal separation.

未来路径应是：

The future path should be:

1. 完成 MVP  
   Complete the MVP

2. 建立国内产品与团队可信度  
   Establish domestic product and team credibility

3. 明确 IP 归属  
   Clarify IP ownership

4. 明确数据来源  
   Clarify data provenance

5. 将中国用户数据与全球可复用技术模块分离  
   Separate China user data from globally reusable technology modules

6. 在海外融资、授权、并购或主体重组前咨询专业律师  
   Consult legal professionals before overseas financing, licensing, acquisition, or entity restructuring

7. 如有需要，依法申请技术出口、数据出境或安全审查相关程序  
   Apply for any required technology export, data export, or security review procedures if needed

---

## 7. 当前决策  
## 7. Current Decision

当前决策如下：

The current decision is as follows:

- 现阶段不优先设立新加坡主体。  
  Do not prioritize setting up a Singapore entity at this stage.

- 先继续推进国内 MVP。  
  Continue domestic MVP development first.

- 继续使用 JP VPS 与 GitHub 作为工程基础设施。  
  Continue using the JP VPS and GitHub as engineering infrastructure.

- 不将境外基础设施描述为 Joi 非中国来源的法律证明。  
  Do not describe overseas infrastructure as legal proof that Joi is not China-originated.

- 保留未来合规全球化的可选路径。  
  Preserve future compliant globalization optionality.

- 真实用户数据不得进入代码仓库。  
  Keep real user data out of the code repository.

- 完成本路线文档后，进入 Phase 2 P0 real provider integration。  
  Proceed to Phase 2 P0 real provider integration after this roadmap is committed.

---

## 8. 与既有文档的关系  
## 8. Relationship to Existing Documents

本文档不覆盖 Phase 1 已冻结的架构文档。

This document does not override the frozen Phase 1 architecture documents.

本文档补充以下文件：

It complements the following documents:

- `Docs/00_SOURCE_OF_TRUTH.md`
- `Docs/AI_HANDOFF.md`
- `Docs/DOC_MANIFEST.json`
- `Docs/11_Safety_Boundary.md`
- `Docs/15_Runtime_Multi_Model_Routing.md`
- `Docs/24_Phase2_P0_Real_Provider_Integration_and_Runtime_Baseline.md`

Joi 的产品北极星保持不变：

Joi's product north star remains unchanged:

**在场感优先，而不是功能堆叠。**  
**Presence first, not feature stacking.**

---

## 9. Practical Development Rule

## 9. 实际开发规则

在 MVP 阶段，所有 AI assistant、开发工具和协作者都应遵守以下规则：

During the MVP phase, all AI assistants, development tools, and collaborators should follow these rules:

- 代码、文档、测试和 runtime contract 可以进入 Git 仓库。  
  Code, documentation, tests, and runtime contracts may enter the Git repository.

- 真实用户数据不得进入 Git 仓库。  
  Real user data must not enter the Git repository.

- API key 和 provider credentials 只能放在本地 `.env` 或受控 secret 管理系统中。  
  API keys and provider credentials must only be stored in local `.env` files or controlled secret-management systems.

- Google Drive mirror 只用于文档查看、分享和临时上下文导出。  
  The Google Drive mirror is only for documentation review, sharing, and temporary context export.

- ChatGPT Project 上传文件只作为上下文快照，不作为事实源。  
  ChatGPT Project uploads are only context snapshots and must not be treated as the source of truth.

- 正式修改必须进入 Git commit。  
  Formal changes must enter Git commits.

- 不得使用 `git add .`。  
  Do not use `git add .`.

- 不得未经批准修改 `Docs/01` 至 `Docs/24`。  
  Do not modify `Docs/01` through `Docs/24` without explicit approval.

---

## 10. Next Step

## 10. 下一步

在本文档提交并同步到 GitHub、JP VPS 和 Google Drive mirror 后，Joi 将进入：

After this document is committed and synchronized to GitHub, the JP VPS, and the Google Drive mirror, Joi will enter:

**Phase 2 P0 Real Provider Integration**

重点任务包括：

Key tasks include:

- Real LLM provider integration
- Real TTS provider integration
- Real ASR provider integration
- Runtime baseline
- Provider failure fallback
- Event schema stability
- Unity-facing contract preservation
