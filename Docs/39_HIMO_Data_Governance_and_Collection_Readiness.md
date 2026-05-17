# Doc 39 — HIMO 数据治理与采集准备度
# Doc 39 — HIMO Data Governance and Collection Readiness

---

## §0 文档状态
## §0 Document Status

本文件是 HIMO Core Runtime 与 HIMO 公司治理交叉层面的设计备忘录，专门处理"在任何真实用户遥测、多模态采集或训练数据使用之前必须满足的治理准备度框架"。本文件状态为 Operational · Data Governance Memo · Pre-implementation · Non-frozen · NOT implementation approval · NOT legal advice。

This file is a design memo at the intersection of HIMO Core Runtime and HIMO company governance, dedicated to "the governance-readiness framework that must be satisfied before any real-user telemetry, multimodal collection, or training-data use is permitted." Its status is Operational · Data Governance Memo · Pre-implementation · Non-frozen · NOT implementation approval · NOT legal advice.

| 字段 / Field | 值 / Value |
| --- | --- |
| Version | v0.1 — initial draft |
| Status | Operational · Data Governance Memo · Pre-implementation · Non-frozen · NOT implementation approval · NOT legal advice |
| Date | 2026-05-18 |
| Baseline | HEAD `6ce5f97` (`chore(governance): archive completed GAP exceptions and sync doc manifest`) |
| Author | Claude 4.7 Opus (Anthropic) |
| Scope | Governance-readiness framework that must be satisfied **before** any real-user data collection / multimodal capture / training-data use is initiated. |
| Does NOT | implement telemetry; enable production logging; authorize training; authorize cross-border data export; authorize real-user collection; create DECs; modify `src/**` / `tests/**` / `scripts/**`; modify `Docs/DOC_MANIFEST.json`; modify `DECISION_LOG.md`; modify Doc 27 / 28 / 35 / 36 / 37 / 38; handle the untracked Walla WEM file; run a pilot; call any LLM / TTS / ASR provider; assert PIPL / DSL / CSL / Generative-AI compliance; replace privacy notice / user terms / consent UI; ship a training-data pipeline. |
| Relationship | Doc 26 (PPR metrics) · Doc 27 (Phase 2 P0 baseline measurement) · Doc 28 (Phase 2 P0 runtime gap register) · Doc 37 (HIMO Affective Runtime vNext direction memo, especially the future Layer 1 Affective Signal Layer) · Doc 38 (GAP-11 memory misuse runtime telemetry design memo) · DECISION_LOG DEC-057 (governance cleanup that retired DEC-053 / DEC-054 / DEC-055 / DEC-056) · `Docs/Manus_Reports/Doc_37_vNext_Architecture_Analysis.md` (external advice on future passive signal collection — to be governed by this memo, not approved by it). |
| Explicit non-claims | no real-user telemetry has been collected; no production data collection has begun; no legal compliance has been achieved; Scenario 3.3 has not passed; Round-2A has not been completed; Rule B / Rule C have not been activated; Layer 1 / Layer 4 / Layer 5 have not been implemented; no DEC has been authorized by this memo. |

本备忘录不是产品规格文档、不是隐私政策、不是用户协议、不是合规结论书，也不是律师函。任何与中华人民共和国《个人信息保护法》（PIPL）、《数据安全法》（DSL）、《网络安全法》（CSL）、《生成式人工智能服务管理暂行办法》及配套规则相关的最终结论必须由具备资质的执业律师在产品对外发布前完成审查；本备忘录仅给出工程与治理侧的高层准备度框架，作为后续律师审查与 owner DEC 的输入。

This memo is not a product specification, not a privacy policy, not a user terms-of-service document, not a compliance opinion, and not a legal letter. Any final conclusion involving the People's Republic of China Personal Information Protection Law (PIPL), Data Security Law (DSL), Cybersecurity Law (CSL), the Interim Measures for the Administration of Generative AI Services, or their supporting rules, must be made by qualified practicing counsel prior to any external product release; this memo only states a high-level engineering-and-governance readiness framework as input to subsequent legal review and owner DECs.

---

## §1 为什么需要本 memo
## §1 Why This Memo Exists

GAP-11 已经在 HEAD `6ce5f97` 落地了 in-process dev/test telemetry：`memory_misuse_count` / `memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count` 三类 sibling 计数器，per-turn 与 per-session 两级聚合，不写盘、不联网、不进入 `ServerMessage` / WebSocket / Unity 任何对外信封。这是有意为之的最小边界：GAP-11 显式将"真实用户遥测启动前必须先发布独立 Data Governance memo"列为 DEC-056 范围之外的前置条件。

GAP-11 has landed in-process dev/test telemetry at HEAD `6ce5f97`: three sibling counters (`memory_misuse_count` / `memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count`), aggregated at per-turn and per-session granularity, never persisted to disk, never sent over the network, never carried in any `ServerMessage` / WebSocket / Unity outbound envelope. This minimal boundary is intentional: GAP-11 explicitly lists "real-user telemetry must wait for a separate Data Governance memo" as a precondition outside the scope of DEC-056.

但真实用户场景下的 Joi 远不止 GAP-11 counters。Doc 37 vNext 五层架构在 Layer 1（Affective Signal Layer）中预留了语音节奏、沉默时长、打断时序、距离、摄像头、面部表情、视线、姿态、设备运动等多模态信号槽位。GAP-11 sub-layer 后续的 Rule B（LLM-as-judge / post-response classifier）与 Rule C（产品可见响应通道泄漏审计）也都隐含真实用户上下文。Joi 的"在场感"目标本身就要求数据闭环；但 HIMO 的安全边界要求"先治理、后采集"——没有 Doc 39 这一层治理前置条件，任何真实用户遥测或多模态采集都不应被打开。

But the real-user Joi setting goes far beyond GAP-11 counters. The Doc 37 vNext five-layer architecture has reserved, inside Layer 1 (the Affective Signal Layer), slots for prosody, silence duration, interruption timing, proximity, camera input, facial expression, gaze, posture, and device motion. The Rule B (LLM-as-judge / post-response classifier) and Rule C (product-visible response-channel leakage audit) extensions of the GAP-11 sub-layer also implicitly assume real-user context. Joi's "presence" goal demands a data loop by its very nature; but the HIMO safety boundary requires "govern first, collect second" — without the governance precondition that this Doc 39 layer provides, no real-user telemetry and no multimodal collection should be opened.

本 memo 因此存在的理由可以压缩为一句话：在打开任何真实数据闸门之前，把"为什么收 / 收什么 / 怎么收 / 收到哪 / 留多久 / 怎么删 / 出事怎么办 / 律师审过没有 / owner 批准没有"这套基线先写下来，避免任何团队成员或第三方 contributor 在没有清单的情况下"顺手就把生产 telemetry 打开"。

The one-sentence rationale for this memo is therefore: before any real data gate is opened, lay down the baseline answers to "why collect / what to collect / how to collect / where it lands / how long it stays / how it gets deleted / what happens when something goes wrong / has counsel reviewed it / has the owner approved it", so that no team member or third-party contributor can ever "just turn on production telemetry" without a checklist.

值得注意的是，外部 Manus 报告（`Docs/Manus_Reports/Doc_37_vNext_Architecture_Analysis.md`）已经建议"在 Layer 5 被动收集（需用户授权）语音语调特征数据，为未来 Layer 1 的模型化演进积累多模态数据"。这种建议在产品远景上是合理的，但在治理上属于本 memo §15 必须先关闭的所有 readiness gate 之后才能讨论的事情；引用外部建议本身并不等于已经授权该建议。

Notably, an external Manus report (`Docs/Manus_Reports/Doc_37_vNext_Architecture_Analysis.md`) has already suggested "passively collecting (with user authorization) prosodic feature data at Layer 5, to accumulate multimodal corpus for the future Layer-1 model evolution." Such a suggestion is reasonable from a product-roadmap angle, but governance-wise it is something that may only be discussed after all of the readiness gates in §15 of this memo are first closed; citing an external recommendation does not in itself authorize that recommendation.

---

## §2 层级定位
## §2 Layer Positioning

本 memo 的影响同时落在三个不同的责任层上，必须分别说明，以免后续 design memo 或产品 PRD 把治理事项错放到错误层。

The scope of this memo lands simultaneously on three distinct responsibility layers, each of which must be discussed separately so that future design memos or product PRDs do not file governance items in the wrong layer.

### §2.1 HIMO Core Runtime 影响
### §2.1 HIMO Core Runtime Impact

落在 HIMO Core Runtime 的治理事项主要是"运行时本身如何被设计才能让治理可以被实施"，而不是"运行时何时被允许收集真实数据"。具体包括：遥测治理（Layer 3 Runtime Telemetry / Safety Evaluation sub-layer，当前 GAP-11 入口）、未来 `AffectiveSignalSnapshot` 字段集合的最小必要约束、memory telemetry 的内部边界、Rule B / Rule C evaluator 接入 seam、留存 / 脱敏 / 同意闸（runtime 内部数据流走过 redaction、consent 检查与 retention 截断的路径）、运行时审计性（每一个跨进程或跨主机的写出动作必须能被审计）。

The HIMO Core Runtime governance items are mainly about "how the runtime must be designed so that governance can be implemented", not "when the runtime is allowed to collect real data". Concretely: telemetry governance (the Layer-3 Runtime Telemetry / Safety Evaluation sub-layer whose current entry point is GAP-11); a minimum-necessity constraint on the future `AffectiveSignalSnapshot` field set; the internal boundary of memory telemetry; the evaluator-injection seam for Rule B / Rule C; the retention / redaction / consent gate (the in-runtime data path along which records pass redaction, consent checks, and retention truncation); and runtime auditability (every cross-process or cross-host write must be auditable).

### §2.2 Joi 产品应用层影响
### §2.2 Joi Product Application Impact

落在 Joi 产品应用层的治理事项主要是"用户能感知到的同意与控制如何呈现"，以及"本地设备权限如何获取与撤回"。具体包括：同意 UX（consent UX）、隐私控制面板、本地设备权限（摄像头、麦克风、距离感应等系统权限）、对摄像头 / 麦克风 / 接近度 / 沉默等高敏感数据采集的用户面解释、面向用户的删除与导出控制、信任与在场感体验设计（不能让"被监控"压过"被陪伴"）。

The Joi product application layer's governance items are mainly about "how user-perceivable consent and control are presented" and "how local-device permissions are requested and revocable". Concretely: consent UX; the privacy-control panel; local-device permissions (camera, microphone, proximity-sensor and other system-level permissions); user-facing explanations for highly sensitive data such as camera, microphone, proximity, and silence; user-facing deletion and export controls; and the trust-and-presence experience design (ensuring "I am being watched" never overshadows "I am being kept company").

### §2.3 公司治理影响
### §2.3 Company / Governance Impact

落在公司治理与合规层面的事项主要是"对外授权、对外披露、对外合规审查"等不能由工程师单独完成的事。具体包括：法律审查（PIPL / DSL / CSL / 生成式 AI 规则等）、数据处理者 / 数据控制者角色界定（HIMO 公司主体、宜昌运营主体、海外 VPS 节点之间的角色与责任分配）、国内部署与海外 VPS 之间的数据边界、训练数据授权（与产品使用授权分离）、第三方供应商 / 子处理方治理（LLM / TTS / ASR / 云 / 分析 / 崩溃报告 / 签约工具等）、可追溯的审计链。

The company-governance items are those that cannot be completed by engineers alone: legal review (PIPL / DSL / CSL / Generative-AI rules, etc.); data processor / data controller role-allocation (between the HIMO corporate entity, the Yichang operating entity, and overseas VPS nodes); the data boundary between domestic deployment and overseas VPS; training-data authorization (kept separate from product-use authorization); third-party vendor / sub-processor governance (LLM / TTS / ASR / cloud / analytics / crash reporting / contracting tools etc.); and the existence of a traceable audit trail.

三层影响在本 memo 里同时出现并不矛盾，关键是后续每条具体决策必须显式归属到正确的责任层，避免让工程团队为律师做合规结论、或让产品团队为公司治理写法律意见。

The simultaneous presence of all three layers in this memo is not a contradiction; the key is that every concrete follow-on decision must be explicitly attributed to the correct responsibility layer, so that the engineering team does not get pushed into drawing legal conclusions on counsel's behalf, and so that the product team is not asked to author legal opinions on company-governance's behalf.

---

## §3 数据分类
## §3 Data Classes

本节定义 Doc 39 全文使用的统一数据分类语言。后续每一条规则、每一个 readiness gate、每一条 retention 默认、每一种 vendor 出境讨论，都必须显式引用这里的某一个 D-class。

This section defines the unified data-classification vocabulary used throughout Doc 39. Every rule, every readiness gate, every retention default, and every vendor-egress discussion that follows must explicitly cite one of the D-classes defined here.

### §3.1 D0 — 非用户数据
### §3.1 D0 — No User Data

D0 类指完全不包含任何真实用户身份、内容、行为或派生信号的数据：源代码、文档、合成 fixture、由生成器在没有真人输入下产出的测试记录、协议示例、伪造的演示用 transcript。D0 数据只要不含密钥（API token、私钥、签名材料等）即可正常进入 GitHub、Google Drive mirror，以及代码 review 流程。

D0 covers data that contains no real-user identity, content, behavior, or derived signal whatsoever: source code, documentation, synthetic fixtures, test records produced by a generator without any human input, protocol examples, fabricated demo transcripts. D0 data may flow normally into GitHub, the Google Drive mirror, and code-review processes, provided it contains no secrets (API tokens, private keys, signing material, etc.).

### §3.2 D1 — 运维元数据
### §3.2 D1 — Operational Metadata

D1 类指与系统运行状态相关、但不绑定到任何真人身份的运维信号：时间戳、延迟、provider 在线状态、feature flag 取值、错误码、构建版本、配置版本等。D1 数据可以在 dev/test 环境记录，前提是不与任何 user identity 拼接。生产环境若要保留 D1 数据，应在 readiness gate 与 retention 默认下处理。

D1 covers operational signals tied to system runtime state but not bound to any real-user identity: timestamps, latency, provider availability, feature-flag values, error codes, build versions, configuration versions. D1 may be recorded in dev/test environments, provided it is never joined with any user identity. Production retention of D1 must go through the readiness gates and the retention defaults.

### §3.3 D2 — 交互遥测
### §3.3 D2 — Interaction Telemetry

D2 类指 runtime 内部对每一轮交互的元数据观察：`turnId`、`sessionId`、路由决策、`memoryUseMode`、surfacing verdict、GAP-11 counters 等。D2 默认 internal-only，绝不直接携带原始 user content。当前 GAP-11 telemetry 就属于 D2。即使形态上不含原始内容，D2 在与真实用户身份拼接、跨会话聚合或跨设备拼接时也可能升级到更高的敏感度等级，必须按 readiness gate 单独评估。

D2 covers the per-turn metadata that the runtime observes internally: `turnId`, `sessionId`, routing decisions, `memoryUseMode`, the surfacing verdict, GAP-11 counters, etc. D2 is internal-only by default and never carries raw user content directly. The current GAP-11 telemetry is D2. Even though D2 contains no raw content per se, it may escalate to a higher sensitivity tier when joined with real-user identity, aggregated across sessions, or cross-linked across devices, and must therefore be re-evaluated through the readiness gates in such cases.

### §3.4 D3 — 用户输入内容
### §3.4 D3 — User-Provided Content

D3 类指由真实用户主动输入的内容：聊天文本、语音转写文本、上传的图片、用户讲述的故事、用户主动写入的记忆字段。D3 受到高保护：默认不进入 GitHub、不进入 Google Drive mirror、不进入海外 VPS。任何写入路径都需要显式的最小化、redaction、retention 与 consent 检查。

D3 covers content actively provided by real users: chat text, voice transcripts, uploaded images, user-authored stories, user-authored memory fields. D3 is highly protected: by default it does not enter GitHub, does not enter the Google Drive mirror, and does not enter overseas VPS. Every write path must go through explicit minimization, redaction, retention, and consent checks.

### §3.5 D4 — 生物识别与多模态原始信号
### §3.5 D4 — Biometric and Multimodal Raw Signals

D4 类指原始音频流、原始摄像头帧、面部视频、面部表情向量、视线方向、姿态、距离感应等生物识别与多模态原始数据。D4 是最高保护级别：默认 local-first，禁止默认上传，禁止默认持久化，需要显式同意，且每一个独立 D4 modality（音、画、视线、距离等）需要独立同意。

D4 covers raw audio streams, raw camera frames, facial video, facial-expression vectors, gaze direction, posture, proximity-sensor readings, and similar biometric / multimodal raw signals. D4 is the highest protection tier: local-first by default, no upload by default, no persistence by default, explicit consent required, and each independent D4 modality (audio / image / gaze / proximity etc.) requires its own independent consent.

### §3.6 D5 — 敏感情感与关系数据
### §3.6 D5 — Sensitive Affective and Relational Data

D5 类指敏感情感与关系类内容，包含但不限于：分手、亲密关系、心理健康状态、用药、性话题与亲密细节、家庭冲突、财务困境、未成年保护相关讨论、特定身份信息（种族、宗教、政治立场、性取向等）。D5 数据默认不得用于模型训练（即使在已有产品使用授权的前提下，也不视为已有训练授权）；不得意外 surface（GAP-09 surfacing gate 是第一道防线）；必须遵循严格的 redaction 与 purpose-limitation 原则；事故响应优先级最高。

D5 covers sensitive affective and relational content, including but not limited to: breakups, intimate relationships, mental health, medication, sexual topics and intimacy details, family conflict, financial distress, content related to minor protection, and specific identity attributes (race, religion, political stance, sexual orientation, etc.). D5 is not eligible for model training by default (even when product-use consent exists, that consent is not deemed training consent); D5 must not be surfaced unintentionally (the GAP-09 surfacing gate is the first line of defense); D5 must be handled under strict redaction and purpose-limitation; incident response for D5 has the highest priority.

### §3.7 D6 — 训练数据集
### §3.7 D6 — Training Dataset

D6 类指被明确划入训练用途的数据集合。D6 只能在以下条件全部满足时才存在：显式的训练授权（与产品使用授权分离）、治理审批、可与产品记忆分离的物理或逻辑边界、可对每一条样本做删除 / 排除路径、不默认含 D5 内容。任何"产品被使用"或"telemetry 被打开"都不蕴含 D6 数据可以被创建。

D6 covers data sets that have been explicitly designated for training purposes. D6 may exist only when **all** of the following are true: explicit training consent (distinct from product-use consent), governance approval, a physical or logical boundary separable from product memory, a deletion / exclusion path for every single sample, and no default inclusion of D5 content. Neither "the product is being used" nor "telemetry is turned on" implies that D6 may be created.

---

## §4 数据状态矩阵
## §4 Data State Matrix

同一份数据可能以不同状态出现：原始（raw）、已脱敏（redacted）、已哈希 / opaque 引用（hashed / opaque ref）、聚合（aggregate）、合成（synthetic）、派生标签（derived label）、模型训练样本（model training sample）。本节为每个状态列出"是否可进入 GitHub / Google Drive mirror / 海外 VPS / 本地开发机"，"是否可用于模型训练"，"是否需要显式同意"，以及默认 retention。

The same data may appear in different states: raw, redacted, hashed / opaque-ref, aggregate, synthetic, derived label, and model training sample. For each state, this section lists "may it enter GitHub / Google Drive mirror / overseas VPS / local developer machine?", "may it be used for model training?", "is explicit consent required?", and the default retention.

| 状态 / State | 进 GitHub? / GitHub? | 进 Drive mirror? | 进 海外 VPS? / Overseas VPS? | 进 本地开发机? / Local dev? | 训练使用? / Training? | 显式同意? / Consent? | 默认 retention / Default retention |
| --- | --- | --- | --- | --- | --- | --- | --- |
| raw (D3 / D4 / D5) | 否 / No | 否 / No | 否 / No, unless separate legal review + owner approval | 否 / No by default; only when local-first dev pipeline explicitly authorized | 否 / No | 是 / Yes, per-modality | 不保留 / None (drop after in-process use) |
| redacted | 否 / No (raw 不可逆性必须先证明) | 否 / No | 否 / No | 视情况 / Case-by-case under owner authorization | 否 / No (redaction is not anonymization) | 是 / Yes | 短期 / Short-lived; sliding window only |
| hashed / opaque ref | 否（默认） / No (default) | 否（默认） / No (default) | 否（默认） / No (default) | 是，仅 dev/test 且不可被回溯 / Yes, dev/test only and only when proven non-reversible | 否 / No (hashing alone is not anonymization) | 仍需同意 / Still requires consent | 与对应原始数据同级 / Same tier as the corresponding raw data |
| aggregate | 仅在不可回溯到个人时 / Only when non-traceable to any individual | 仅在不可回溯到个人时 / Same | 仅在不可回溯到个人时 / Same | 是 / Yes | 否 / No by default | 仅基础同意 / Base consent only | 较长，但需审计 / Longer, but auditable |
| synthetic (D0) | 是（必须标注 synthetic） / Yes (must be labeled synthetic) | 是 / Yes | 是 / Yes | 是 / Yes | 视情况 / Case-by-case (must remain D0) | 不需要（无真实用户） / Not required (no real user) | 项目生命周期 / Project lifetime |
| derived label | 否（默认） / No (default; depends on underlying tier) | 否（默认） / No | 否（默认） / No | 视情况 / Case-by-case | 否 / No by default | 需要分类授权 / Requires labeled-purpose consent | 与底层数据同级 / Same tier as underlying data |
| model training sample (D6) | 否 / No | 否 / No | 否 / No | 受控环境 / Controlled environment only | 是（仅在 D6 已合规建立时） / Yes (only if D6 has been validly established) | 是，独立训练同意 / Yes, separate training consent | 由 D6 governance 决定 / Decided by D6 governance |

下列硬性规则不依赖任何 readiness gate，自本 memo 落地之日起视为默认约束：

The following hard rules do not depend on any readiness gate; they take effect as default constraints as soon as this memo lands:

- 真实用户的原始内容（D3 / D4 / D5）默认不进入 GitHub 仓库；任何"贴个 transcript 进 issue / commit message / code comment 调试"都视为事故。
  Real-user raw content (D3 / D4 / D5) does not enter the GitHub repository by default; any "paste a transcript into an issue / commit message / code comment for debugging" is treated as an incident.

- 真实用户的原始内容不进入 Google Drive mirror；mirror 的角色仅是 canonical repo 的镜像与备份，不是真实用户数据仓。
  Real-user raw content does not enter the Google Drive mirror; the mirror's role is solely a mirror-and-backup of the canonical repo, not a real-user data repository.

- 真实用户的原始内容不进入海外 VPS（包括日本节点），除非由具备资质的执业律师完成跨境审查并由 owner 通过独立 DEC 显式批准。
  Real-user raw content does not enter overseas VPS (including the Japan node) unless qualified counsel has completed a cross-border review and the owner has explicitly approved via a separate DEC.

- 合成 fixture 可以进入 GitHub，但必须在文件命名、目录、文件头注释三处至少之一显式标注 synthetic / fixture 字样，以防被后续 contributor 误认为真实数据。
  Synthetic fixtures may enter GitHub, but at least one of file name / directory / file header comment must explicitly carry the label `synthetic` or `fixture`, so that future contributors cannot mistake them for real data.

- 聚合 metric 进入文档前，必须经过"不可回溯到个人"的人工 review；样本规模过小（例如 N < 个位数熟人）时，聚合形式本身仍可能间接识别个人，应升级到下一档处理。
  Aggregate metrics entering documents must pass a "not traceable to any individual" human review prior to commit; when sample sizes are small (e.g. single-digit N involving known acquaintances), the aggregate form itself may still indirectly identify individuals and must be escalated.

- 哈希 / opaque ref 不等于自动匿名化；任何"反正我 hash 过了所以可以更宽松对待"的论证都不被接受。hashed 数据按对应底层数据同级处理。
  Hashing / opaque-ref does not equal automatic anonymization; any reasoning of the form "I hashed it so I can be more permissive" is rejected. Hashed data is handled at the same tier as the underlying source data.

---

## §5 授权与同意模型
## §5 Consent Model

任何真实用户数据采集必须基于"分层、最小、可撤回、可证明"的同意模型。本节列出必须分离的同意维度。

Any real-user data collection must rest on a "layered, minimal, revocable, provable" consent model. This section lists the consent dimensions that must remain separable.

- 产品使用同意（product-use consent）：用户决定开始使用 Joi 产品所需的最小授权；不蕴含任何其他维度的同意。
  Product-use consent: the minimum authorization a user grants to begin using the Joi product; implies no consent on any other dimension.

- 遥测同意（telemetry consent）：用户是否允许 Joi 在生产环境收集 D1 / D2 类内部 metric；与产品使用同意分离，默认可由用户拒绝且不影响基本产品功能。
  Telemetry consent: whether the user permits Joi to collect D1 / D2 internal metrics in production; separated from product-use consent, default-refusable without crippling basic product function.

- 记忆同意（memory consent）：用户是否允许 Joi 持续记忆对话内容、关系信息、user-authored 字段等 D3 内容；与产品使用同意分离；记忆同意不蕴含将 D3 用于训练或评估的同意。
  Memory consent: whether the user permits Joi to persistently remember conversational content, relational information, user-authored fields and similar D3 content; separated from product-use consent; memory consent does not imply consent to use D3 for training or evaluation.

- 多模态信号同意（multimodal signal consent）：用户是否允许 Joi 采集语音节奏、沉默时长、打断时序、距离、摄像头、面部、视线、姿态等 D4 信号；每一种 modality 单独授权，"全部勾选 / 一次性同意"被视为不合规的暗模式。
  Multimodal signal consent: whether the user permits Joi to capture prosody, silence duration, interruption timing, proximity, camera, facial, gaze, posture and similar D4 signals; each modality is consented to separately, and any "check-all / one-tap consent" is treated as a non-compliant dark pattern.

- 训练数据同意（training-data consent）：用户是否允许将其交互数据用于模型训练或微调；独立、显式、可撤回；不与上述任何同意捆绑；撤回训练同意后已纳入 D6 的样本必须可被排除。
  Training-data consent: whether the user permits using their interaction data for model training or fine-tuning; standalone, explicit, revocable; never bundled with any of the above consents; upon revocation, samples already incorporated into D6 must be excludable.

- 出境 / 跨境同意（export / cross-border consent）：用户是否允许其数据被传输到中国境外的处理者；前提是相应法律审查已完成；本同意维度不蕴含已有合规结论。
  Export / cross-border consent: whether the user permits their data to be transferred to processors outside Mainland China; this presupposes that the corresponding legal review has been completed; this consent dimension does not in itself imply that any compliance conclusion has been reached.

- 未成年人 / 监护人同意占位（minor / guardian consent placeholder）：本 memo 显式保留未成年人保护相关的同意流程位置；未成年人保护策略由后续独立 design memo + 律师审查 + 监管沟通决定。
  Minor / guardian consent placeholder: this memo explicitly reserves the slot for minor-protection consent flow; the minor-protection strategy is decided by a future separate design memo plus counsel review plus regulator communication.

下列若干不蕴含必须被写成产品文案与 SDK 注释，以防工程层与产品层之间出现"以为已经同意过"的错配：

The following "does NOT imply" statements must be reflected in product copy and SDK comments, to prevent any mismatch between engineering and product layers about "I thought consent was already given":

- 使用产品 不等于 同意将交互内容用于训练。
  Using the product is not consent to use interaction content for training.

- 使用语音功能 不等于 同意保存原始音频。
  Using a voice feature is not consent to retain raw audio.

- 使用摄像头 不等于 同意保存视频或人脸数据。
  Using the camera is not consent to retain video or face data.

- 开启记忆 不等于 同意将记忆用于对外训练或分享。
  Enabling memory is not consent to use memory for external training or sharing.

- 同意 telemetry 不等于 同意上传原始内容。
  Consenting to telemetry is not consent to upload raw content.

- 同意一次 不等于 永久同意；撤回必须始终可用、必须 frictionless、必须立刻生效。
  Consenting once is not perpetual consent; revocation must always be available, must be frictionless, and must take effect immediately.

---

## §6 本地优先策略
## §6 Local-first Strategy

MVP 阶段尽量保持 local-first：原始音频与视频默认只在本地短暂处理；上传前优先做特征抽取或 redaction；像 proximity、silence、interruption 这类信号尽量记录为低维事件（如 boolean、计数、桶化时长），而不是原始连续流；本地处理后默认丢弃原始数据，仅保留必要的派生标签。

In the MVP phase, the runtime stays local-first as much as possible: raw audio and video are processed only briefly on-device by default; feature extraction or redaction precedes any upload; signals such as proximity, silence, and interruption are recorded as low-dimensional events (booleans, counts, bucketed durations) instead of raw continuous streams; raw data is dropped by default after local processing, retaining only the necessary derived labels.

物理设备与节点的数据边界必须被显式约束：

The data boundaries between physical devices and nodes must be explicitly constrained:

- Windows 开发机：仅运行 dev/test，禁止接入真实用户原始数据；fixture 仅限 D0；用 git 仓库做开发同步时不得 push 任何真实用户原始内容。
  Windows developer machine: dev/test only; ingestion of real-user raw data is forbidden; fixtures must be D0 only; git-based dev sync must never push real-user raw content.

- MacBook：与 Windows 开发机同等约束，且若用于本地 LLM / TTS 试验，必须验证模型权重与日志均无真实用户数据泄漏。
  MacBook: same constraints as the Windows developer machine; if used for local LLM / TTS experiments, must verify that neither model weights nor logs leak real-user data.

- iPhone / iPad（Joi 客户端）：作为最终用户设备，按 D4 默认 local-first；任何上传都必须显式说明用途与最小化字段。
  iPhone / iPad (Joi clients): being end-user devices, default to local-first per D4; any upload must explicitly state purpose and minimal field set.

- Unity runtime（Layer 5 渲染层）：不持有 D3 / D4 / D5 默认副本；其消费的 Layer 4 `ExpressionIntent` 不包含原始用户内容。
  Unity runtime (Layer 5 renderer): does not hold default copies of D3 / D4 / D5; its consumed Layer 4 `ExpressionIntent` carries no raw user content.

- 国内 MVP 数据：默认全部留在国内合规处理路径；不进入 GitHub、不进入 Google Drive mirror、不进入海外 VPS。
  Domestic MVP data: by default stays entirely within the domestic compliant processing path; does not enter GitHub, the Google Drive mirror, or any overseas VPS.

- 日本 / 海外 VPS：仅承载代码、非真实用户 fixture、合成 test data 与不可回溯的纯聚合 metric；不承载任何 D3 / D4 / D5 原始内容。
  Japan / overseas VPS: hosts only code, non-real-user fixtures, synthetic test data, and non-traceable purely aggregate metrics; hosts no D3 / D4 / D5 raw content.

local-first 不是"永远不上云"，而是"上云之前先在本地完成最小化、redaction、用户可见同意、retention 截断"。任何绕过本地处理直接上行的路径，都视为架构 bug。

Local-first is not "never go to the cloud"; it is "before going to the cloud, complete minimization, redaction, user-visible consent, and retention truncation locally first". Any path that bypasses local processing and ships data straight upstream is treated as an architecture bug.

---

## §7 留存与删除
## §7 Retention and Deletion

每一类数据必须有明确的默认 retention 策略；缺失默认即缺失边界。

Every data class must have an explicit default retention policy; an absent default is an absent boundary.

- 原始音频 / 视频（D4）：默认不留存；进程内处理完成后立即丢弃；任何持久化都需要显式 D4 同意 + readiness gate 通过。
  Raw audio / video (D4): no retention by default; dropped immediately after in-process use; any persistence requires explicit D4 consent plus a passed readiness gate.

- 转写文本（D3 派生）：默认不留存；仅当用户开启 memory consent 时才纳入记忆系统；记忆系统内 D3 受到 §3.4 hard rules 约束。
  Transcripts (derived from D3): no retention by default; only ingested into the memory system when the user has enabled memory consent; once inside the memory system, D3 is subject to the §3.4 hard rules.

- 遥测计数器（D2）：dev/test 环境短期保留即可；生产环境上线前需走完整 readiness gate；GAP-11 当前 in-process 计数器属于此类。
  Telemetry counters (D2): short-lived retention in dev/test is sufficient; production rollout requires going through the full readiness gate; the current in-process GAP-11 counters belong to this class.

- 用户记忆（D3 in memory system）：由产品控制；用户可查看、暂停、删除；删除请求必须可在合理时间内验证执行完成。
  User memory (D3 inside the memory system): controlled by the product; users may view, pause, and delete; deletion requests must be verifiable as having completed within a reasonable time.

- 训练样本（D6）：单独同意、单独存储、可被单条排除；非默认存在；不存在时整张表为空。
  Training samples (D6): separate consent, separate storage, per-sample exclusion; non-existent by default; when not in use the table is empty.

- Debug 日志：默认 OFF；任何调试相关的写盘必须显式 opt-in，且默认 redaction；调试日志不进入生产仓库。
  Debug logs: OFF by default; any debug-related disk write must be explicitly opted in and redaction-enabled by default; debug logs do not enter the production repository.

- 崩溃日志：必须 redacted；不得含 D3 / D4 / D5 原文；崩溃栈与 metadata 可以保留，但用户上下文段必须替换为占位符。
  Crash logs: must be redacted; must not contain raw D3 / D4 / D5; crash stacks and metadata may be retained, but the user-context segments must be replaced by placeholders.

- 本地临时文件：默认自动清理；进程退出 / session 结束时不得留下未声明的副本；任何"调试方便"的临时残留视为 §14 incident。
  Local temporary files: auto-cleaned by default; no undeclared copies may persist after process exit or session end; any "kept around for debugging convenience" residue is treated as a §14 incident.

retention 默认值的变更（例如把 D2 telemetry 改为长期留存）属于本 memo §15 readiness gate 的事项，不是工程师可以临时决定的事。

Changing a default retention value (for example, moving D2 telemetry to long-term retention) is a matter for the §15 readiness gates; it is not something an individual engineer may decide ad-hoc.

---

## §8 脱敏与最小化
## §8 Redaction and Minimization

最小化是治理的底层默认：能用计数就不用原文；能用事件就不用原始流；能用 opaque ref 就不用 record id；能在本地抽特征就不上传原始信号。最小化的核心不是"少存一点点"，而是"承担举证责任"——任何选择保留更多数据的设计都必须显式说明为什么少存数据无法满足需求。

Minimization is the bottom-default of governance: prefer a counter over raw text; prefer an event over a raw stream; prefer an opaque ref over a record id; prefer a local feature over uploading a raw signal. The point of minimization is not "store slightly less"; it is to **shift the burden of proof** — any design choice to retain more data must explicitly justify why retaining less data would fail to meet the requirement.

redaction 不等于匿名化；hash 不等于匿名化；ID 替换不等于匿名化。redaction 与 anonymization 的差距是：redaction 只是不让一段内容在自身可读，但一旦联结到其他可关联字段，原始身份仍然可恢复；真正的匿名化必须在数学或物理上不可逆。本 memo 显式区分这两者；任何文档或代码注释把 redaction 当作 anonymization 都视为治理错误。

Redaction does not equal anonymization; hashing does not equal anonymization; identifier replacement does not equal anonymization. The gap is that redaction merely makes a single piece of content unreadable in isolation, but once joined with other linkable fields, the original identity may still be reconstructed; true anonymization must be mathematically or physically irreversible. This memo draws the distinction explicitly; any document or code comment treating redaction as anonymization is a governance error.

对 D5 类内容（情感 / 关系 / 健康 / 用药 / 性 / 财务 / 家庭冲突 / 未成年相关）必须做更高级别的保护：默认不进入任何派生 derived label（即使派生标签本身不含原文，标签的存在仍可推断 D5 状态）；任何 D5 相关 telemetry 的存在都必须经过额外审计；D5 不进入 D6 训练样本，除非有独立 D5-训练授权（本 memo 强烈不鼓励）。

D5 content (affective / relational / health / medication / sexual / financial / family-conflict / minor-related) must receive higher protection: no inclusion in derived labels by default (even when the label itself contains no raw text, the existence of the label may still imply a D5 state); the existence of any D5-related telemetry must pass extra audit; D5 must not enter D6 training samples unless a separate D5-training authorization exists (which this memo strongly discourages).

---

## §9 Runtime 遥测治理
## §9 Runtime Telemetry Governance

以 GAP-11 为示范性案例：GAP-11 当前 in-process only，不写盘、不联网、不调用 provider、不进入 `ServerMessage` / WebSocket / Unity 任何对外信封。其三类 sibling counter（`memory_misuse_count` / `memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count`）仅作为 dev/test internal metric，不被任何外部 channel 暴露。GAP-11 实现选择内部 collector 直连而非通过 `MemoryEventEmitter`，正是为了让 DEC-054 对 `memory_surfacing_verdict` 的对外信封过滤可以独立保持。

GAP-11 stands as the canonical case: GAP-11 today is in-process only — no disk write, no network call, no provider invocation, no presence in any `ServerMessage` / WebSocket / Unity outbound envelope. Its three sibling counters (`memory_misuse_count` / `memory_surfacing_suppressed_count` / `memory_surfacing_allowed_count`) are dev/test internal metrics only, exposed through no external channel. The implementation chose a direct internal collector rather than routing through `MemoryEventEmitter`, precisely so that the DEC-054 outbound-envelope filter on `memory_surfacing_verdict` may stand on its own.

未来若要让 GAP-11 telemetry 在真实用户环境产生数据闭环，至少必须满足以下条件，并以独立 DEC 落地：用户对 telemetry 的显式同意；明确的数据分类（仍属 D2，且不与身份拼接）；retention 默认（短期）与 deletion / export 机制；本地存储路径而非默认上行至远端；具备资质的律师对相关合规风险的审查；owner 显式 DEC 授权。任何一项缺失都构成不可上线条件。

If GAP-11 telemetry is to produce a real-user data loop in the future, at minimum the following conditions must be met and ratified by a separate DEC: explicit user consent for telemetry; explicit data classification (still D2, and never joined with identity); default short-lived retention and the deletion / export mechanism; a local storage path rather than default upstream forwarding; a counsel review of the relevant compliance risk; and an owner DEC. Missing any single item is a non-shippable condition.

未来的 Rule B（LLM-as-judge / post-response classifier）与 Rule C（产品可见响应通道泄漏审计）即使技术上仅作用于 evaluator-injection seam，也将不可避免地接触 response text 或 product-visible channel，因此同样落在本 memo §15 readiness gate 的强制范围之内：先 Doc 39 后 Rule B / Rule C。

The future Rule B (LLM-as-judge / post-response classifier) and Rule C (product-visible response-channel leakage audit), even if technically constrained to the evaluator-injection seam, will inevitably touch response text or product-visible channels, and therefore fall within the mandatory scope of the §15 readiness gates: Doc 39 first, Rule B / Rule C second.

---

## §10 多模态采集准备度
## §10 Multimodal Collection Readiness

当前不采集任何多模态信号；本节是"未来若要采集，必须先满足什么"的清单。

The runtime collects no multimodal signal today; this section is a checklist of "what must be in place first, should collection ever begin".

未来可能涉及的 modality 包括：麦克风、语音韵律（pitch / energy / speech rate / pause）、沉默时长、打断时序、摄像头、面部 / 表情、视线方向、姿态、距离感应、设备运动等。每一类 modality 都必须独立完成以下事项后才有资格进入 readiness gate 评估：

The modalities that may eventually be involved include: microphone, voice prosody (pitch / energy / speech rate / pause), silence duration, interruption timing, camera, facial / expression, gaze direction, posture, proximity-sensor, device motion, etc. Each modality must independently complete the following items before becoming eligible for readiness-gate evaluation:

- 采集目的（purpose）：单一、具体、可向用户解释；不接受"为未来研究 / 通用模型训练"这类模糊目的。
  Purpose: single, concrete, explainable to users; vague purposes like "for future research / general model training" are not accepted.

- 用户面解释（user-facing explanation）：用户在产品界面看到的实际文案；不能藏在长隐私政策末尾；必须可在主流程内即时呈现。
  User-facing explanation: the actual copy a user sees in product UI; must not be buried at the end of a long privacy notice; must be presentable inline within the main flow.

- 同意（consent）：每个 modality 单独同意；可单独撤回；撤回立即生效。
  Consent: per-modality consent; per-modality revocation; revocation takes effect immediately.

- 本地处理偏好（local processing preference）：默认本地特征抽取、本地丢弃原始信号；上传任何形式的派生数据需要二次说明。
  Local processing preference: local feature extraction by default, local raw-signal drop by default; uploading any derived form requires a second-stage explanation.

- 默认 retention：默认零保留；任何长于会话的保留需要独立批准。
  Default retention: zero retention by default; any retention longer than the session requires separate approval.

- fallback when disabled：用户关闭该 modality 时，相关产品能力的降级路径必须事先设计完毕；不允许"功能反正不能用，就强制用户同意"。
  Fallback when disabled: when the user turns the modality off, the degraded path for the dependent product capability must be designed in advance; "the feature won't work otherwise, so force consent" is not permitted.

- 安全边界（safety boundary）：明确该 modality 会不会在 D5 场景下被自动触发；如果会，需要额外安全约束（例如紧急情况下避免摄像头进一步记录）。
  Safety boundary: explicitly state whether the modality may be auto-triggered in D5 contexts; if so, add extra safety constraints (e.g. avoid further camera recording in distress contexts).

按敏感度排序的若干补充约束：

Additional constraints, ordered by sensitivity:

- 摄像头原始视频：最高限制级；默认禁止保留；任何"分析后即丢"的设计必须可被审计；不与人脸识别能力捆绑。
  Camera raw video: highest restriction; no retention by default; any "analyze and drop" design must be auditable; never bundled with face-recognition capability.

- 面部 / 表情数据（含特征向量）：最高限制级；属于生物识别；任何上行都需要单独跨境审查。
  Facial / expression data (including feature vectors): highest restriction; biometric in nature; any upstream transmission requires a dedicated cross-border review.

- 语音原始音频：高限制级；优先本地韵律抽取；上传仅当 ASR 必须由远端 provider 处理且已完成 vendor 审查。
  Voice raw audio: high restriction; local prosody extraction preferred; uploads are permissible only when ASR must be performed by a remote provider and the corresponding vendor review has been completed.

- 沉默 / 接近度 / 打断时序：相对低侵入，但仍 context-sensitive；不与精细位置或生物识别字段联结，仅作 affect-side signal。
  Silence / proximity / interruption timing: relatively low intrusion but still context-sensitive; must not be joined with fine-grained location or biometric fields, and must serve only as affect-side signals.

---

## §11 供应商与处理方治理
## §11 Vendor / Subprocessor Governance

下列供应商 / 处理方类别必须在 beta 之前由 owner 完成完整清单与审查：LLM provider、TTS provider、ASR provider、云托管商、分析服务、崩溃报告服务、对象存储、签约 / e-contract 工具（若产品流程内使用）、Google Drive mirror、GitHub。每个 vendor 必须列出：所涉数据类别（D0..D6）、数据流方向、是否跨境、日志与 retention 政策、子处理方链、合规资质（境内 / 境外）、终止与数据归还机制。

The following vendor / sub-processor categories must be fully enumerated and reviewed by the owner before beta: LLM provider, TTS provider, ASR provider, cloud hosting, analytics, crash reporting, object storage, contract / e-contracting tools (if used in-product), Google Drive mirror, GitHub. For each vendor, the following must be listed: data classes touched (D0..D6), data-flow direction, cross-border or not, log / retention policy, sub-processor chain, compliance qualifications (domestic / overseas), and termination / data-return mechanism.

下列硬性规则适用于全部 vendor：

The following hard rules apply to all vendors:

- 真实用户数据不进入 GitHub；GitHub 视为 D0 仓库（代码 / synthetic / 公开文档）。
  Real-user data does not enter GitHub; GitHub is treated as a D0 repository (code / synthetic / public docs).

- 真实用户数据不进入 Google Drive mirror；mirror 仅作 canonical repo 的镜像与备份，不持有真实数据。
  Real-user data does not enter the Google Drive mirror; the mirror is solely a mirror-and-backup of the canonical repo and holds no real data.

- beta 上线前必须存在已审查的 vendor 清单；缺失即视为未就绪。
  An owner-reviewed vendor list must exist before beta; its absence equals "not ready".

- 发送给 provider 的数据必须最小化；prompt 内的 D3 / D5 内容应被压缩为业务必要的最少字段。
  Data sent to providers must be minimized; D3 / D5 content inside prompts must be reduced to the minimum business-necessary fields.

- 必须审查 provider 自身的日志与 retention 政策；不接受"我们也不知道 provider 留多久"。
  Provider-side log and retention policies must be reviewed; "we don't know how long the provider keeps it" is not accepted.

- 跨境传输风险必须由具备资质的执业律师审查；本 memo 不替代该审查。
  Cross-border transfer risk must be reviewed by qualified counsel; this memo does not substitute for that review.

- 任何 production-vendor 接入都需要 owner 显式批准；不存在"工程师顺手切个 API key 上生产"的默认路径。
  Any production-vendor onboarding requires explicit owner approval; there is no default path along which an engineer can "just swap an API key into production".

---

## §12 训练数据治理
## §12 Training Data Governance

下列原则一旦写入本 memo 即视为默认；任何与之冲突的下游 design memo 必须显式覆盖并解释理由。

The following principles take effect as defaults once written here; any downstream design memo that conflicts with them must override explicitly and explain why.

- 产品被使用 不等于 用户授权将其交互用于训练。
  Product use is not training consent.

- 记忆系统 不等于 训练数据集；D3 在记忆系统内的存在不蕴含其可进入 D6。
  The memory system is not a training dataset; the presence of D3 inside the memory system does not imply eligibility for D6.

- 遥测 不等于 训练数据集；D2 计数器与派生标签不蕴含其可进入 D6。
  Telemetry is not a training dataset; D2 counters and derived labels do not imply eligibility for D6.

- D6 必须单独建立、单独存储、单独授权；非默认存在。
  D6 must be separately established, separately stored, and separately authorized; non-existent by default.

- D6 仅 opt-in；撤回训练同意后已纳入 D6 的样本必须可被排除，并以可审计方式记录排除事实。
  D6 is opt-in only; upon withdrawal, samples already in D6 must be excludable, and the exclusion must be recorded in an auditable form.

- 默认情况下，D5 不进入 D6；任何含 D5 内容的 D6 子集都需要 owner 独立批准、律师审查与额外风险评估。
  D5 must not enter D6 by default; any D6 subset containing D5 requires an owner-level separate approval, counsel review, and additional risk assessment.

- 优先采用 synthetic 数据进行训练 / 评估准备；synthetic ≠ D3 / D5；synthetic 必须显式标注。
  Synthetic data is preferred for training / evaluation preparation; synthetic data is not D3 / D5; synthetic must be explicitly labeled.

- 允许在严格条件下使用人工策展的 evaluation set：不含真实用户身份、不含 D5 原文、来源可追溯、与 D6 物理或逻辑分离。
  A manually curated evaluation set is permitted under strict conditions: contains no real-user identity, contains no raw D5, has traceable origin, and is physically or logically separated from D6.

- 任何 model fine-tuning 都需要单独的 DEC，并明确所用数据集 ID、数据类别、同意范围、合规审查记录。
  Any model fine-tuning requires a separate DEC, with an explicit dataset ID, data classes used, consent scope, and compliance-review record.

---

## §13 用户权利与控制
## §13 User Rights and Controls

本节列出未来产品层必须具备的能力槽位；不实现，只写 readiness requirement，避免与 Joi 产品 PRD 重复。

This section lists the capability slots the future product layer must provide; no implementation is performed here, only readiness requirements, so as not to duplicate the Joi product PRD.

- 查看记忆（view memory）：用户可以查阅 Joi 当前在自己账户下保存的记忆条目。
  View memory: users may inspect the memory entries Joi currently holds under their account.

- 删除记忆（delete memory）：用户可以单条或批量删除自己账户下的记忆条目，删除可被验证。
  Delete memory: users may delete entries individually or in batches under their account, with verifiable deletion.

- 暂停记忆（pause memory）：用户可暂停记忆写入，期间交互不入记忆系统。
  Pause memory: users may pause memory writes; during the pause, interactions do not enter the memory system.

- 导出记忆（export memory）：用户可导出自己账户下的记忆数据，导出格式与字段范围对用户透明。
  Export memory: users may export the memory data under their account, with format and field scope transparent to the user.

- 关闭遥测（disable telemetry）：用户可关闭 D2 类内部遥测，关闭后产品基础功能不退化。
  Disable telemetry: users may disable D2 internal telemetry, and disabling does not degrade core product function.

- 关闭摄像头 / 麦克风（disable camera / microphone）：用户可在产品内独立关闭单一 modality，且本地系统权限层可同步关闭。
  Disable camera / microphone: users may independently disable a single modality from within the product, with local system-permission state staying in sync.

- 本地模式（local-only mode）：用户可选择本地优先模式，限制所有非必要上行；该模式必须始终是合规的退路。
  Local-only mode: users may choose a local-first mode that restricts all non-essential upstream flows; this mode must always be a compliant fallback.

- 训练 opt-in / opt-out：用户可独立选择是否参与训练数据集；默认 opt-out。
  Training opt-in / opt-out: users may independently decide whether to contribute to the training dataset; opt-out by default.

- 删除账户数据（delete account data）：用户可注销账户并请求删除其所有可识别数据；删除范围、时间窗口与例外（法定留存）必须事先声明。
  Delete account data: users may deactivate the account and request deletion of all their identifiable data; deletion scope, time window, and any exceptions (statutory retention) must be declared in advance.

- 请求副本 / 更正 / 删除占位（request copy / correction / deletion placeholder）：占位项，最终形式由律师审查与产品 PRD 决定。
  Request copy / correction / deletion placeholder: a slot reserved here; final form decided by counsel review and the product PRD.

- 未成年人保护占位（minor protection placeholder）：占位项，最终形式由律师审查、监管沟通与产品 PRD 决定。
  Minor-protection placeholder: a slot reserved here; final form decided by counsel review, regulator communication, and the product PRD.

---

## §14 事件响应
## §14 Incident Response

事件类型清单（不穷举）：误将真实数据 commit 进仓库；真实用户数据进入 GitHub 或 Google Drive mirror；vendor 收到未授权数据；遥测留存超过策略；用户删除请求执行失败；原始音频 / 视频被意外保留；敏感情感记忆出现在 debug 日志；prompt 内泄漏 D5 原文；跨境出境未经审查发生；测试 fixture 中混入真实数据。

Incident-type catalog (non-exhaustive): real data accidentally committed; real-user data enters GitHub or the Google Drive mirror; a vendor receives unauthorized data; telemetry retention exceeds policy; a user deletion request fails to execute; raw audio / video is unexpectedly retained; sensitive affective memory appears in debug logs; raw D5 leaks into a prompt; an unreviewed cross-border egress occurs; real data is mixed into a test fixture.

事件响应基线流程（最终 SOP 由 owner + 律师确认）：立即停止相关采集与处理；隔离受影响系统、freeze 相关 commit 与 deployment；尽量从 repo / mirror 移除暴露内容（注意 git 历史不可真正删除，需评估 rewrite / 强制保护与披露策略）；如涉及密钥 / token 必须旋转；通知 owner 与相关负责人；启动法律审查；完成事故复盘并补写防御性测试或 gate 校验。

Incident-response baseline (the final SOP is confirmed by owner + counsel): immediately stop the related collection and processing; isolate affected systems, freeze related commits and deployments; remove exposed content from repo / mirror as much as possible (noting that git history cannot truly be deleted and history rewrite / forced protection / disclosure must be evaluated); rotate any keys / tokens implicated; notify the owner and the relevant responsible parties; initiate legal review; complete the post-mortem and add defensive tests or gate checks to prevent recurrence.

事故响应不是个人英雄行为：默认禁止"先自己处理一下再告诉 owner"；事故的可见性与可追溯性高于个人面子。

Incident response is not a heroic individual act: "let me silently clean this up before telling the owner" is forbidden by default; visibility and traceability of incidents outweigh individual face-saving.

---

## §15 开启真实采集前的门槛
## §15 Readiness Gates Before Any Real-User Collection

下列 14 项 readiness gate 必须**全部**通过，才能讨论"是否打开任何真实用户数据采集"。任何缺项均视为未就绪；任何一项可由后续独立 design memo + owner DEC 单独推进，但单一 gate 通过不蕴含其他 gate 也通过。

The following fourteen readiness gates must **all** be closed before "should we open any real-user data collection?" can even be discussed. Any missing item means "not ready"; any single item may be advanced by a separate downstream design memo plus an owner DEC, but a single passed gate does not imply that other gates have passed.

1. 数据分类已落地（Data classification implemented）：本 memo §3 / §4 的 D0..D6 分类与状态矩阵在工程实现侧有明确归属（代码注释、字段命名、目录划分）。
   Data classification implemented: the §3 / §4 D0..D6 classes and state matrix are explicitly attributed on the engineering side (in code comments, field naming, directory layout).

2. 同意 UX 草案已就绪（Consent UX drafted）：分层、分 modality、可撤回的同意 UX 草案已存在并经过 owner 审阅。
   Consent UX drafted: a layered, per-modality, revocable consent UX draft exists and has been reviewed by the owner.

3. 隐私通知草案已就绪（Privacy notice drafted）：与同意 UX 配套的隐私通知草案已存在；最终文本由律师审定。
   Privacy notice drafted: a privacy notice draft accompanying the consent UX exists; final wording is to be set by counsel.

4. 本地优先路径已记录（Local-first path documented）：每一类待采集数据在工程层都标明了"本地处理 / 本地丢弃 / 派生上行"的路径。
   Local-first path documented: for every data class to be collected, the engineering side has documented the "local processing / local drop / derived upstream" path.

5. retention 默认已记录（Retention defaults documented）：每一类数据的默认 retention 在工程与产品文档中均一致。
   Retention defaults documented: the default retention for every data class is consistent between engineering and product docs.

6. 删除 / 导出路径已设计（Deletion / export path designed）：用户可查、可删、可导，删除可审计、可验证完成。
   Deletion / export path designed: users may inspect, delete, and export; deletions are auditable and verifiable.

7. vendor 清单已审查（Vendor list reviewed）：本 memo §11 的 vendor 清单与每个 vendor 的数据类别 / 跨境 / retention / 子处理方均经过 owner 审查。
   Vendor list reviewed: the §11 vendor list with each vendor's data classes / cross-border posture / retention / sub-processors has been owner-reviewed.

8. 跨境审查已完成（Cross-border review completed）：所有跨境数据流由具备资质的执业律师完成评估，输出可引用的审查记录。
   Cross-border review completed: all cross-border data flows have been assessed by qualified counsel, with a citable review record.

9. 安全审查已完成（Security review completed）：加密、密钥管理、访问控制、日志保护、备份策略均通过安全审查；漏洞响应流程到位。
   Security review completed: encryption, key management, access control, log protection, and backup strategy have all passed security review; the vulnerability-response process is in place.

10. 法律审查已完成（Legal review completed）：与 PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法相关的最终意见由具备资质的执业律师出具；本 memo 不替代该意见。
    Legal review completed: final opinions related to PIPL / DSL / CSL / the Interim Measures for the Administration of Generative AI Services are issued by qualified counsel; this memo does not substitute for those opinions.

11. owner DEC 已批准（Owner DEC approved）：对应的 owner-level DEC 已经创建并记录在 `DECISION_LOG.md`；frozen path（若触及）已显式授权。
    Owner DEC approved: the corresponding owner-level DEC has been created and logged in `DECISION_LOG.md`; any frozen paths touched are explicitly authorized.

12. 测试数据与生产数据分离已验证（Test data separation verified）：CI / 本地 dev / fixture 与生产数据完全分离；存在 gate 校验防止误用。
    Test data separation verified: CI / local dev / fixtures are fully separated from production data; gate checks prevent accidental misuse.

13. GitHub / Drive 排除已验证（GitHub / Drive exclusion verified）：通过自动化 + 人工 review，已验证仓库与 mirror 不会持有任何 D3 / D4 / D5 真实数据。
    GitHub / Drive exclusion verified: automated checks plus human review confirm that repository and mirror hold no D3 / D4 / D5 real data.

14. 调试日志 redaction 已验证（Debug log redaction verified）：debug 与 crash 日志的 redaction 实现经过单测与人工 review，已确认不泄漏 D3 / D4 / D5 原文。
    Debug log redaction verified: redaction in debug and crash logs has been unit-tested and human-reviewed, with confirmation that no raw D3 / D4 / D5 leaks through.

任何 gate 的通过都必须有可审计的记录（设计 memo、commit hash、DEC 编号、审查报告 ID 等），不接受"已经做过了大概差不多"。

Every passed gate must carry an auditable record (design memo, commit hash, DEC ID, review-report ID, etc.); "we did something like that already, more or less" is not accepted.

---

## §16 与后续工作的关系
## §16 Relation to Future Work

Doc 39 是若干未来重大工作的前置条件，但 Doc 39 本身不批准其中任何一项。

Doc 39 is a precondition for several future major workstreams, but Doc 39 itself authorizes none of them.

- 作为 Doc 37 Layer 1（Affective Signal Layer）的前置条件：在 Layer 1 进入"消费真实多模态信号"阶段前，必须先关闭本 memo §15 中所有相关 gate。
  As a precondition for Doc 37 Layer 1 (the Affective Signal Layer): before Layer 1 enters its "consume real multimodal signals" phase, all relevant §15 gates must be closed.

- 作为 GAP-11 sub-layer 中 Rule B / Rule C evaluator 的前置条件：Rule B（LLM-as-judge / post-response classifier）与 Rule C（产品可见响应通道泄漏审计）即使技术上仅 evaluator-injection seam，落到真实产品上下文仍要满足 §15。
  As a precondition for the Rule B / Rule C evaluators in the GAP-11 sub-layer: Rule B (LLM-as-judge / post-response classifier) and Rule C (product-visible response-channel leakage audit), even when technically confined to the evaluator-injection seam, must satisfy §15 once they touch real product context.

- 作为真实用户 telemetry 的前置条件：把 GAP-11 in-process counter 升级为真实用户 telemetry 的任何路径都要先经过 §15。
  As a precondition for real-user telemetry: any path that promotes the GAP-11 in-process counters into real-user telemetry must first pass §15.

- 作为 TTS / ASR provider shootout 用真实数据测试的前置条件：用真实用户音频或 transcript 做 vendor shootout 测试，必须先经过 vendor 审查（§11）与 §15 相关 gate。
  As a precondition for real-data testing in any TTS / ASR provider shootout: testing vendor shootouts with real-user audio or transcripts must first pass vendor review (§11) and the relevant §15 gates.

- 作为 roadshow demo 真实采集的前置条件：在路演 / 投资人 demo 场景下做任何真实数据采集，必须先有专门的 demo-data policy（同意脚本、retention、删除路径、参与者范围、未成年规避等），并按 §15 单独评估。
  As a precondition for roadshow-demo real-data collection: any real-data collection in roadshow / investor-demo scenarios must first have a dedicated demo-data policy (consent script, retention, deletion path, participant scope, minor-avoidance, etc.) and be separately assessed against §15.

Doc 39 本身不批准上述任何一项工作；每一项都必须由各自的 design memo + 律师审查 + owner DEC 单独推进。

Doc 39 in itself authorizes none of the above; each must be advanced by its own design memo plus counsel review plus owner DEC.

---

## §17 待 owner 决策
## §17 Open Questions

以下问题留待 owner 决策；本 memo 不在此预设答案。

The following questions are left for owner decision; this memo presumes no answers.

- 国内 MVP 数据是否必须全本地？是否允许任何形式的合规云后端？
  Must domestic MVP data stay entirely local? Is any form of compliant cloud back-end permitted?

- 是否允许任何真实用户 transcript 存到海外 VPS？若允许，在何种最小化与跨境审查条件下？
  Is real-user transcript storage on overseas VPS permitted at all? If so, under what minimization and cross-border review conditions?

- 是否允许海外 VPS 处理真实用户音频 / 文本，哪怕只是中转？
  Is overseas VPS allowed to process real-user audio / text, even merely as a relay?

- 是否先做 local-only alpha，把整套同意 UX、retention、删除路径在不联网条件下打磨？
  Should a local-only alpha be the first step, polishing consent UX / retention / deletion path entirely off-network?

- 是否允许 dev-only 本地 telemetry dump（不进生产、不上行、仅工程师机器），作为 calibration 输入？
  Is a dev-only local telemetry dump permitted (never in production, never upstream, only on engineer machines) as a calibration input?

- 是否需要为石梓彦等熟人测试单独签署 consent / 内测协议？测试期数据是否进入 D6 候选池？
  Do friendly-tester sessions (e.g. with Shi Ziyan and similar acquaintances) require separately signed consent / internal-test agreements? Does test-period data enter the D6 candidate pool?

- 是否优先撰写 Privacy Notice / Consent Form 草案，作为 §15 gate 2 / gate 3 的输入？
  Should drafting the Privacy Notice / Consent Form be prioritized, as input to §15 gates 2 and 3?

- 是否启动律师对 PIPL / DSL / CSL / 生成式 AI 管理办法的专题审查，且审查范围是否覆盖宜昌 / 海外双站点架构？
  Should counsel review of PIPL / DSL / CSL / the Interim Measures for the Administration of Generative AI Services be initiated, and should it cover the dual-site Yichang / overseas architecture?

- 是否所有训练数据 opt-in？是否允许任何形式的 opt-out 默认？
  Is all training data opt-in? Is any opt-out default permitted at all?

- 是否允许 D5 数据进入人工策展 evaluation set？若允许，能否仅以 derived label 形式存在？
  May D5 enter a manually curated evaluation set? If so, may it appear only in derived-label form?

- 是否设计未成年人禁止 / 限制策略？产品定位是否完全排除未成年用户？
  Should a minor-prohibition / restriction strategy be designed? Does the product positioning entirely exclude minors?

- 是否为 roadshow demo 单独创建 demo-data policy？路演现场是否做任何录制？
  Should a dedicated demo-data policy be created for roadshow demos? Will any recording occur on-site?

---

## §18 非目标
## §18 Non-goals

本 memo 显式不做下列任何事，避免被任何下游 contributor 错误解读为"已被批准 / 已被覆盖"。

This memo explicitly does NOT do any of the following, so that no downstream contributor may mistakenly read it as "already approved / already covered".

- 不实现任何代码（no implementation）。
  No implementation.

- 不启用任何 telemetry（no telemetry enablement）。
  No telemetry enablement.

- 不进行任何真实用户数据采集（no real-user data collection）。
  No real-user data collection.

- 不接入任何 vendor（no vendor integration）。
  No vendor integration.

- 不主张任何合规结论（no legal compliance claim）。
  No legal compliance claim.

- 不替代隐私政策（no privacy policy）。
  Not a privacy policy.

- 不替代用户协议（no user terms）。
  Not a user terms-of-service.

- 不实现同意 UI（no consent UI）。
  No consent UI implementation.

- 不构建训练数据管线（no training-data pipeline）。
  No training-data pipeline.

- 不进行 model fine-tuning（no model fine-tuning）。
  No model fine-tuning.

- 不实现 Doc 37 Layer 1 / Layer 4 / Layer 5（no Layer 1 / Layer 4 / Layer 5 implementation）。
  No Layer 1 / Layer 4 / Layer 5 implementation.

- 不修改 src 或 tests（no src / tests modification）。
  No src or tests modification.

- 不创建任何 DEC（no DEC）。
  No DEC.

- 不执行 official measurement（no official measurement）。
  No official measurement.

- 不宣称 Scenario 3.3 已 passed（no Scenario 3.3 pass claim）。
  No claim that Scenario 3.3 has passed.

- 不宣称 Round-2A 已 completed（no Round-2A completion claim）。
  No claim that Round-2A has been completed.

- 不退役任何既有 DEC（no DEC retirement）。
  No retirement of any existing DEC.

- 不修改 DOC_MANIFEST（no DOC_MANIFEST modification）。
  No DOC_MANIFEST modification.

- 不处理 Walla WEM 未追踪文件（no handling of the untracked Walla WEM file）。
  No handling of the untracked Walla WEM file.

---

## §19 变更记录
## §19 Change Log

| 日期 / Date | 版本 / Version | 变更 / Change |
| --- | --- | --- |
| 2026-05-18 | v0.1 | Initial draft. HIMO Data Governance and Collection Readiness memo at the intersection of HIMO Core Runtime and HIMO company governance. Status `Operational · Data Governance Memo · Pre-implementation · Non-frozen · NOT implementation approval · NOT legal advice`. Bilingual throughout: Chinese paragraph first, English paragraph follows, no language-prefix labels. Sections covered: §0 status & metadata; §1 why this memo exists; §2 three-layer positioning (HIMO Core Runtime / Joi product application / company governance); §3 data classes D0–D6; §4 data state matrix (raw / redacted / hashed / aggregate / synthetic / derived label / training sample) with hard rules on GitHub / Drive mirror / overseas VPS exclusion; §5 consent model (product-use / telemetry / memory / multimodal / training / cross-border / minor placeholder) with explicit non-implications; §6 local-first strategy with device-and-node boundaries; §7 retention & deletion defaults; §8 redaction & minimization (redaction ≠ anonymization; hash ≠ anonymization; D5 extra protection); §9 runtime telemetry governance using GAP-11 as the worked example and forward path for Rule B / Rule C; §10 multimodal collection readiness with per-modality consent and a sensitivity ordering (camera > facial > voice > silence / proximity); §11 vendor / subprocessor governance with hard rules; §12 training data governance (product use ≠ training consent; memory ≠ D6; telemetry ≠ D6; D5 not in D6 by default; synthetic preferred; fine-tuning requires DEC); §13 user rights and controls (capability slots only, no implementation); §14 incident response catalog & baseline flow; §15 fourteen readiness gates that must all be closed before any real-user collection; §16 relation to future work (Layer 1 / Rule B / Rule C / real-user telemetry / TTS-ASR shootout / roadshow demo all gated on §15); §17 open questions for owner decision; §18 non-goals; §19 this change log. No code written. No DEC created or retired. No src / tests / scripts modification. No DOC_MANIFEST modification. No legal opinion drawn. No compliance claim made. No real-user data collected. No multimodal collection started. Doc 27 / Doc 28 / Doc 35 / Doc 36 / Doc 37 / Doc 38 body unchanged. `JOI_SURFACING_GATE_ENABLED` default unchanged at `false`. The untracked file `Docs/Manus_Reports/Walla 情感模型（WEM）在 HIMO Core Runtime 中的技术实现蓝图.md` remains untracked. External Manus advice about future passive prosodic-feature collection is acknowledged in §1 but is explicitly gated on §15, not approved by this memo. |

---

*End of document.*
