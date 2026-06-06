# External References

This directory contains non-authoritative reference material, briefings, implementation summaries, and integration notes.

Files here may support review, onboarding, or planning, but they do not override the canonical numbered documents, `CHANGELOG.md`, `DECISION_LOG.md`, or `Docs/00_SOURCE_OF_TRUTH.md`.

External references become authoritative only if promoted by an explicit `DECISION_LOG.md` entry and reflected in the affected canonical documents.

## Index / 索引

Reverse-chronological. Each entry is non-authoritative. Per-file divergence notes vs the frozen north star (`Docs/01_Project_Goal.md`) are embedded at the top of the imported file and summarized below.

### 2026-06-07 — Product / Architecture intake (registered at baseline `d468299`)

- **`Joi_Master_PRD_v2.2.md`** — Joi 产品需求文档 PRD v2.2（Confirmed Draft）。导入自仓库根目录外部文件。
- **`Joi_System_Architecture_v1.0.md`** — Joi 系统架构设计 v1.0（Architecture Draft），服务于上面的 PRD v2.2。导入自根目录 `joi_system_architecture_v_1.md`。

Known divergences vs frozen `Docs/01_Project_Goal.md` (read-only diff, do NOT treat as resolved):

| ID | 维度 / Dimension | PRD v2.2 / 架构 | 冻结 `Docs/01` | 备注 |
| --- | --- | --- | --- | --- |
| C1 | 多模态感知范围 | 视觉/距离/注意力感知 **Deferred**，聚焦夜间独处纯语音 (§2.3/§2.4) | §6.2 摄像头/Kinect/姿态感知列为 Phase 1 **固定**范围 | 代码现实与 PRD 一致；scope 名义以 Docs/01 为准，收窄须另开 DEC |
| C2 | 长期记忆 | 正式长期记忆 **Deferred**，仅会话级短上下文 (§2.3/§3.7) | §6.5 "积极写入长期记忆"列为 Phase 1 **核心刚需** | 代码介于两者、偏 PRD |
| C3 | 关系定位语气 | "清醒的温柔 / 独立存在 / 清晰边界" (§1.3/§3.6) | §3 "暧昧陪伴型" | 同向但语气重心不同，须 Owner 裁定 |

术语提示：PRD 的 "Phase 2/3/4/5" 为产品能力阶段，与仓库工程子阶段 "Phase 2 P0" 重名不同义。

> 注：根目录尚有其它配套外部文件（如 Interface & Event Contract v0.1 / Avatar Runtime Spec v0.1 / Duplex Test Plan v0.1 / Technical Task Breakdown v0.1），本轮未导入，留待后续单独 intake。
