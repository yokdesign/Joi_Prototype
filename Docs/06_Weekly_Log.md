# 06_Weekly_Log.md v1.2

## 1. 文档定位 / Document Purpose

`06_Weekly_Log.md` 不再是传统意义上的普通周报模板。  
它是 Joi 项目的**实验记录、决策证据与失败样本归档文档**。

`06_Weekly_Log.md` is no longer a conventional weekly report template.  
It is the **experiment log, decision evidence archive, and failure sample record** for the Joi project.

---

## 2. 目标 / Goals

### 2.1 记录真实进展 / Record Real Progress
不是记录“做了很多”，而是记录“什么真正让 Joi 更像她自己”。  
It records not “how much was done,” but “what truly made Joi feel more like herself.”

### 2.2 保留失败样本 / Preserve Failure Samples
失败案例是系统成熟的重要资产。  
Failure cases are critical assets for system maturity.

### 2.3 支撑后续决策 / Support Later Decisions
所有架构、体验、参数变更都应有日志证据。  
All changes in architecture, experience, and parameters should have log evidence.

### 2.4 为固化提供依据 / Provide Basis for Stabilization
后续文档固化不应基于感觉，而应基于阶段性证据。  
Document stabilization should rely on phase evidence rather than intuition alone.

### 2.5 建立体验工程文化 / Build an Experience-Engineering Culture
Joi 的研发不能只围绕“功能完成”，还必须围绕“体验成立的证据”展开。  
Joi development must not revolve only around “feature completion,” but around evidence that the experience truly works.

---

## 3. 日志原则 / Logging Principles

### 3.1 证据优先 / Evidence First
日志优先记录数据、案例、现象与判断依据。  
Logs should prioritize data, cases, phenomena, and rationale.

### 3.2 失败不隐藏 / Do Not Hide Failure
系统抖动、打断失败、表情错位、记忆写脏等问题必须记录。  
Interrupt failure, expression mismatch, memory corruption, and similar issues must be recorded.

### 3.3 与北极星对齐 / Align with the North Star
每周记录都必须回到以下问题：  
Each weekly log must return to these questions:

- 在场感是否更强了？  
  Did presence become stronger?
- 一致性是否更稳了？  
  Did consistency become more stable?
- 关系连续性是否更真实了？  
  Did relational continuity become more believable?
- 边界是否更可信了？  
  Did boundaries become more credible?

### 3.4 坏样本是资产 / Bad Cases Are Assets
Bad case 不是“尴尬记录”，而是 Joi 成熟所依赖的训练材料与架构证据。  
Bad cases are not embarrassing notes; they are training material and architectural evidence for Joi’s maturity.

### 3.5 单周只围绕一个主问题 / One Primary Question Per Week
每周必须围绕一个唯一主问题展开，不得把日志写成功能流水账。  
Each week must revolve around a single primary question rather than becoming a feature checklist.

---

## 4. 强证据原则 / Strong Evidence Principle

关键成功样本与失败样本，应尽量附带至少一种证据附件。  
Key success samples and failure samples should include at least one evidence attachment whenever possible.

### 4.1 建议证据形式 / Suggested Evidence Types
- 音频切片  
  audio clip
- 录屏片段  
  screen recording clip
- 事件流回放片段  
  event-stream replay snippet
- snapshot / replay id  
- 关键日志片段  
  critical log excerpt
- 指标截图或统计摘要  
  metric screenshot or statistical summary

### 4.2 原则 / Rule
**没有证据附件的重要 bad case，默认不算完成归档。**  
**A major bad case without evidence attachment is considered incompletely archived.**


### 4.3 结构化证据引用 / Structured Evidence References
当系统已经具备 replay / manifest / snapshot 结构时，日志不应只写“见附件”或散乱文件名。  
Once the system has replay, manifest, and snapshot structures, weekly logs should not rely only on vague “see attachment” notes or loose filenames.

建议优先记录：  
Prefer recording:

- `replayId`
- `manifestRef`
- `snapshotRef`
- `mediaRef` / `mediaRefs`
- `eventRange`
- `impactedDocs`
- `proposedRevisionId`

### 原则 / Principle
**Weekly Log 应优先引用结构化证据索引，而不是散乱附件名。**  
**Weekly Logs should prefer structured evidence references rather than loose attachment names.**

---

## 5. 每周判断框架 / Weekly Judgment Framework

每周结论建议以以下四类输出总结。  
Weekly conclusions should be summarized into these four categories.

### 5.1 Confirmed
已验证成立，可进入下一阶段固定。  
Validated and stable enough to carry forward.

### 5.2 Promising
方向正确，但证据还不够。  
Promising, but not yet sufficiently validated.

### 5.3 Problematic
有明显问题，需要继续拆解。  
Clearly problematic and needs further breakdown.

### 5.4 Rejected
应明确放弃，不再浪费时间。  
Should be explicitly abandoned.

---

## 6. 坏样本优先级 / Failure Priority

随着测试增多，坏样本必须分级，否则日志会失去推动力。  
As testing expands, bad cases must be prioritized, or the log will lose decision-driving power.

### 6.1 优先级定义 / Priority Levels

#### P0 — 核心破坏 / Core-Breaking
直接破坏在场感、关系连续性、边界安全或系统稳定。  
Directly breaks presence, relational continuity, safety boundaries, or runtime stability.

示例：  
Examples:

- 打断震荡导致 Joi 抽搐  
  interruption flapping causes visible jitter
- speaking 时大面积静音张嘴  
  silent mouth motion during speaking
- recovery 后上下文重置  
  context resets after recovery

#### P1 — 显著影响体验 / Major Experience Impact
明显影响体验质量，但尚可临时容忍。  
Clearly harms the experience, but may be temporarily tolerated.

示例：  
Examples:

- 字幕轻度剧透  
  mild subtitle spoiler effect
- 情绪主态抖动  
  primary affect flicker
- memory recall 不够自然  
  memory recall feels unnatural

#### P2 — 局部问题 / Localized Issue
局部瑕疵或边缘条件问题。  
Localized imperfections or edge-case issues.

#### P3 — 工程整洁性问题 / Engineering Cleanliness Issue
不会直接伤害用户体验，但会影响长期维护。  
Does not directly harm user experience, but affects long-term maintainability.

---

## 7. 主观评分采集规范 / Subjective Scoring Protocol

Joi 的很多关键指标短期内无法完全自动化，因此必须规范主观评分。  
Many of Joi’s core metrics cannot be fully automated in the near term, so subjective scoring must be standardized.

### 7.1 每条关键测试建议记录 / For Each Key Test, Record
- 评分人 / evaluator
- 评分时机（实时交互后 / 回放后）  
  scoring timing (immediately after live interaction / after replay)
- 分值区间  
  score range
- 简短原因  
  short rationale

### 7.2 推荐评分项 / Recommended Score Fields
- Presence Score (1–5)
- Listening Score (1–5)
- Continuity Score (1–5)
- Boundary Immersion Score (1–5)
- “She feels like herself” Score (1–5)

### 7.3 原则 / Rule
所有主观评分都必须能回答“为什么是这个分”，不能只有裸数字。  
All subjective scores must answer “why this score,” not just provide a naked number.

---

## 8. 建议日志结构 / Suggested Log Structure

每周建议至少包含以下部分。  
Each weekly report should contain at least the following sections.

### 8.1 基本信息 / Basic Info
- 周次 / Week number
- 时间范围 / Time range
- 当前阶段 / Current phase
- 本周版本号 / This week’s build or branch version

### 8.2 本周目标 / Weekly Objective
- 本周要验证的唯一主问题  
  the single main question to validate this week
- 次要验证问题  
  secondary validation questions

### 8.3 已完成内容 / What Was Completed
- 代码与架构变更  
  code / architecture changes
- 表现层变更  
  presentation changes
- 参数调整  
  parameter changes
- 文档更新  
  document updates

### 8.4 关键实验 / Key Experiments
每个实验建议记录：  
For each experiment, record:

- 实验名称 / Experiment name
- 假设 / Hypothesis
- 输入条件 / Conditions
- 执行方式 / Procedure
- 观察结果 / Observed outcome
- 结论 / Conclusion

### 8.5 成功样本 / Success Samples
- 哪些场景下 Joi 的在场感明显提升  
  where presence clearly improved
- 哪些反应让用户主观感觉更自然  
  which reactions felt more natural subjectively

### 8.6 失败样本 / Failure Samples
- 打断失败  
  interruption failures
- 表情错位  
  expression mismatch
- 口型不同步  
  lip-sync mismatch
- 人设漂移  
  persona drift
- 记忆写脏  
  memory corruption
- 边界表达失去沉浸感  
  boundary expression breaking immersion

### 8.7 核心指标 / Core Metrics
至少建议包括：  
At minimum, include:

- 首响应体感评分  
  perceived first-response score
- 打断成功率  
  interruption success rate
- 主情绪态抖动率  
  primary affect flicker rate
- 记忆召回准确率  
  memory recall accuracy
- 用户主观“她在听我”评分  
  user-rated “she is listening” score

### 8.8 本周关键决策 / Key Decisions
- 保留什么  
  what to keep
- 放弃什么  
  what to drop
- 下周要继续验证什么  
  what to continue validating next week

### 8.9 关联文档 / Related Docs
每周日志必须尽量指出它支撑、挑战或修订了哪些文档假设。  
Each weekly log should indicate which document assumptions it supports, challenges, or revises.


### 8.10 修订钩子 / Revision Hooks
Weekly Log 不应只记录“本周发现了什么”，还应指向“文档应该怎么改”。  
A Weekly Log should not only record what was found, but also point toward how the documents should change.

建议至少记录：  
At minimum, record:

- `impactedDocs`：本周被支持、被挑战或需要修订的文档  
  which docs were supported, challenged, or need revision
- `proposedRevisionId`：若形成修订提案，应给出 revision id  
  if a revision proposal is formed, provide its revision id
- `decisionCandidate`：若形成明确决策候选，应指向 Decision Log  
  if a clear decision candidate emerges, link it to the Decision Log

示例：  
Examples:

- Supports `03_State_Machine § interruption candidate`
- Challenges `04_Emotion_Authority § damping adequacy`
- Revises `05_Sync_Clock § fast-path trigger assumptions`

---

## 9. 单周主问题原则 / Single Falsifiable Weekly Question

每周必须存在一个**唯一主问题**，而且它必须是可证伪的。  
Each week must contain **one primary question**, and it must be falsifiable.

### 9.1 不推荐 / Not Recommended
- “优化在场感”  
- “提升体验”  
- “继续做很多功能”

- “improve presence”
- “improve the experience”
- “continue implementing many features”

### 9.2 推荐 / Recommended
- “两阶段打断能否显著降低噪音误中断？”  
- “Fast Path 是否会降低主观等待感而不增加误判？”  
- “情绪阻尼能否减少主态抖动而不损害回应灵敏度？”

- “Can two-phase interruption significantly reduce false interruption from noise?”
- “Can Fast Path reduce perceived waiting without increasing false inference?”
- “Can emotional damping reduce affect flicker without making responses feel blunt?”

### 9.3 原则 / Rule
如果一周没有一个清晰主问题，这周的日志大概率会沦为流水账。  
If a week has no clear primary question, the weekly log will likely degrade into a chronological checklist.

---

## 10. 必须记录的失败类型 / Failure Types That Must Be Logged

以下失败必须进入日志，而不是凭记忆口头处理。  
The following failures must be logged rather than handled from memory.

### 10.1 在场感失败 / Presence Failures
- 听感慢  
- 反应像工具  
- 沉默时显得死  
- thinking 时僵住  

### 10.2 全双工失败 / Duplex Failures
- 被噪音误打断  
- 用户说话时 Joi 抢话  
- 中断后失忆  
- recover 后上下文错位  

### 10.3 表现层失败 / Presentation Failures
- 口型慢半拍  
- 表情与语义不符  
- gaze 太机械  
- 呼吸节奏不自然  

### 10.4 情绪与边界失败 / Emotion and Boundary Failures
- 讨好型越界  
- 冷硬拒绝  
- 情绪主态抖动  
- 多模态冲突误判  

### 10.5 记忆失败 / Memory Failures
- 记住了不该记的  
- 没记住该记的  
- 自信地记错  
- 情绪模式被永久化  

---

## 11. 与其他文档的关系 / Relationship to Other Documents

`06_Weekly_Log.md` 是所有固化文档的证据后端。  
`06_Weekly_Log.md` is the evidence backend for all stabilization documents.

- 对 01：验证北极星是否真被强化  
  for 01: whether the north star is truly being strengthened
- 对 02：验证技术栈是否支撑体验  
  for 02: whether the tech stack supports the experience
- 对 03：验证状态机是否稳定  
  for 03: whether the state machine is stable
- 对 04：验证情绪裁决是否可信  
  for 04: whether affect arbitration is credible
- 对 05：验证同步系统是否消除系统味  
  for 05: whether sync eliminates system-lag feel
- 对 10 / 11：验证记忆与安全是否真正工作  
  for 10/11: whether memory and safety actually work

---

## 12. 推荐每周模板 / Recommended Weekly Template

```md
# Joi Weekly Log - Week XX

## A. Basic Info
- Week:
- Date Range:
- Branch / Build:
- Current Phase:

## B. Weekly Objective
- Primary Question:
- Secondary Questions:

## C. What Changed
- Architecture:
- Presentation:
- Prompt / Policy:
- Memory / Safety:
- Documents:

## D. Related Docs
- Supports:
- Challenges:
- Revises:

## E. Key Experiments
### Experiment 1
- Hypothesis:
- Method:
- Result:
- Conclusion:
- replayId:
- manifestRef:
- snapshotRef:
- mediaRefs:
- eventRange:
- Evidence Attachments:

### Experiment 2
- Hypothesis:
- Method:
- Result:
- Conclusion:
- replayId:
- manifestRef:
- snapshotRef:
- mediaRefs:
- eventRange:
- Evidence Attachments:

## F. Success Samples
- Sample 1:
- Sample 2:

## G. Failure Samples
- Failure 1:
  - Priority:
  - replayId:
  - manifestRef:
  - Evidence:
  - impactedDocs:
  - proposedRevisionId:
- Failure 2:
  - Priority:
  - replayId:
  - manifestRef:
  - Evidence:
  - impactedDocs:
  - proposedRevisionId:

## H. Metrics
- Presence score:
- Interruption success rate:
- Memory recall accuracy:
- Affect flicker rate:
- “She is listening” score:

## I. Subjective Ratings
- Evaluator:
- Timing:
- Presence:
- Listening:
- Continuity:
- Boundary Immersion:
- “She feels like herself”:
- Why:

## J. Weekly Decisions
- Confirmed:
- Promising:
- Problematic:
- Rejected:

## K. Next Week Focus
- Focus 1:
- Focus 2:
```

---

## 13. Appendix A — Sample Weekly Log (Week 1) / 附录 A：首周示例日志

```md
# Joi Weekly Log - Week 1: 核心链路与双层状态机验证

## A. Basic Info
- Week: 1 (2026年4月第一周)
- Date Range: 2026.04.01 - 2026.04.07
- Branch / Build: `feature/core-state-machine-v0.1`
- Current Phase: Phase 1 (Agent Core 骨架搭建)

## B. Weekly Objective
- Primary Question: 基于 XState 的双层状态机能否稳定支撑“听-想-说”的流转，并在遇到用户声音时正确切入 `interrupted`？
- Secondary Questions:
  - VAD 的灵敏度是否会导致“打断震荡”？
  - LLM 生成延迟是否能被表现层的“思考态”有效掩护？

## C. What Changed
- Architecture: 引入 XState 实现 `03_State_Machine` 中定义的行为层与情绪层。
- Presentation: Unity 端接入 `sessionTs` 时钟同步机制，实现基础的 `idle`、`listening` 和 `thinking` 姿态切换。
- Prompt / Policy: 无（本周专注链路，未调优 Prompt）。
- Memory / Safety: 暂未接入。
- Documents: 更新 `05_Sync_Clock`，补充了“音频缓冲饥饿”的边缘场景处理。

## D. Related Docs
- Supports:
  - `03_State_Machine § dual-layer state separation`
  - `05_Sync_Clock § two-phase interruption`
- Challenges:
  - `04_Emotion_Authority § damping adequacy`
- Revises:
  - `05_Sync_Clock § interruption candidate tuning assumptions`

## E. Key Experiments

### Experiment 1: VAD 防抖与两阶段打断
- Hypothesis: 引入 300ms 的 `interrupt_candidate` 阶段可以有效过滤环境噪音（如咳嗽声），避免 TTS 被错误切断。
- Method: 在 Joi 说话时，测试者在背景中制造咳嗽声、敲击键盘声，以及真实的抢话（“等等，不是这样的”）。
- Result: 咳嗽声触发了 candidate 阶段（Joi 声音变小），但在 300ms 后 ASR 判定为无效音频，Joi 恢复正常音量。真实抢话在 450ms 时被成功 commit，TTS 停止。
- Conclusion: Confirmed
- Evidence Attachments:
  - `[audio] 04-04-10:20-candidate-filter.wav`
  - `[replay] session_001_interrupt_case_a`

### Experiment 2: LLM 延迟掩护
- Hypothesis: 当 LLM 首包延迟超过 1000ms 时，强制 Unity 切入 `thinking` 姿态，能降低用户的卡顿感。
- Method: 人为在 Agent Core 注入 1500ms 的网络延迟，观察交互体感。
- Result: 延迟发生时，Joi 微微皱眉并移开视线（思考态），测试者主观感觉“她正在想怎么回答”，而非“系统死机了”。
- Conclusion: Confirmed
- Evidence Attachments:
  - `[video] 04-05-15:11-thinking-mask.mp4`

## F. Success Samples
- Sample 1: 打断恢复的连续性。测试者在 Joi 念长句时打断说“我不想听这个”，Joi 立刻停住，进入 `listening`，随后用 `soothing` 的情绪回复“好，那我们聊点别的”。在场感极强。

## G. Failure Samples
- Failure 1: 打断震荡（Edge Case）
  - Priority: P0
  - Evidence:
    - `[audio] 04-05-11:08-noisy-flapping.wav`
    - `[replay] session_004_flapping`
- Failure 2: 情绪惯性不足
  - Priority: P1
  - Evidence:
    - `[video] 04-05-18:43-affect-flicker.mp4`

## H. Metrics
- Presence score (1-5): 3.8
- Interruption success rate: 85%
- Memory recall accuracy: N/A
- Affect flicker rate: High
- “She is listening” score: 4.2

## I. Subjective Ratings
- Evaluator: internal tester A
- Timing: immediate after live interaction
- Presence: 4
- Listening: 5
- Continuity: 4
- Boundary Immersion: N/A
- “She feels like herself”: 3
- Why: interruption felt strong, but affect flicker still made her unstable

## J. Weekly Decisions
- Confirmed: XState 双层状态机架构、两阶段打断机制、表现层掩护规则。
- Promising: Fast Path（未语先应）机制，下周需加大测试样本。
- Problematic: VAD 在持续底噪下的鲁棒性太差。
- Rejected: 放弃简单的求平均值来决定情绪，必须引入阻尼。

## K. Next Week Focus
- Focus 1: 落实 `04_Emotion_Authority` 中的情绪阻尼机制，解决表情抽搐问题。
- Focus 2: 优化 VAD 参数，引入动态噪声抑制。
```

---

## 14. Phase 1 非目标 / Phase 1 Non-Goals

以下内容不是本日志文档的目标：  
The following are not the goals of this log document:

- 形式化汇报好看  
  looking polished for reporting alone
- 隐藏失败  
  hiding failures
- 用“完成度”替代真实体验判断  
  replacing real experiential judgment with completion percentage
- 写成无法追溯的情绪感想  
  writing vague impressions without traceability

---

## 15. 最终约束 / Final Constraint

如果一个改动无法在日志中解释它为何让 Joi 更接近“她真的在这里”，那么这个改动就不算真正进入 Joi 的核心演进。  
If a change cannot be explained in the log in terms of how it makes Joi feel closer to “she was really here,” then it has not truly entered Joi’s core evolution.
