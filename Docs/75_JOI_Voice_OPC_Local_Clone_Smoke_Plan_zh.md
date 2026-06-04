# 75_JOI_Voice_OPC_Local_Clone_Smoke_Plan_zh

> 本文是 `WP-VOICE-OPC-CLONE-SMOKE-01` 的 plan-only checkpoint 定稿。它在 Owner 明确"经费受限、无法多候选 API 横评、仅 OPC 4×4090 可部署开源模型"的约束下，把 JOI 中文女声 baseline 的下一步收敛为 OPC 本地开源双路 zero-shot A/B 烟测（CosyVoice2-0.5B 与 GPT-SoVITS v2）。

> This document is the finalized plan-only checkpoint for `WP-VOICE-OPC-CLONE-SMOKE-01`. Under the Owner constraint that budget is limited, multi-candidate API benchmarking is not feasible, and only the OPC 4×4090 can deploy open-source models, it narrows the next step for the JOI Mandarin female voice baseline to an OPC-local open-source dual-route zero-shot A/B smoke (CosyVoice2-0.5B and GPT-SoVITS v2).

## 1. 文档状态 / Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/75_JOI_Voice_OPC_Local_Clone_Smoke_Plan_zh.md` |
| Status | Operational · Plan-only Memo · Non-frozen |
| WP | `WP-VOICE-OPC-CLONE-SMOKE-01` |
| Baseline | `bcad19c` (`docs(voice): record API benchmark provider selection`) |
| Date | 2026-06-01 (UTC+8) |
| 执行端 / Execution side | Win11 / Cursor / Opus via Remote SSH to HIMO-KL-JOI；模型下载由 Win11 / Codex 经 HF；推理 smoke 由 HIMO-KL-JOI SSH 到 OPC |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | docs-only · Plan-only · NOT DEC · NOT model download authorization (下载由独立 Win11 任务执行) · NOT inference execution authorization (执行需 Owner kickoff) · NOT runtime authorization |
| Frozen impact | none |
| Does NOT change | runtime, source code, tests, public assets, model weights, audio, OPC production config, vendor configuration |

## 0. 一句话定义 / One-line Definition

用一段一次性 demo 中文女声参考，在 OPC 本地把 CosyVoice2-0.5B 与 GPT-SoVITS v2 各跑一遍 zero-shot 推理，产出可听 WAV 供 Owner A/B 盲听，回答"开源本地能否达到可接受的中文女声陪伴质量"，不接入 runtime、不定 canonical 音色。

Using a single throwaway demo Mandarin female reference, run zero-shot inference once each for CosyVoice2-0.5B and GPT-SoVITS v2 on the OPC, produce audible WAVs for Owner A/B blind listening, and answer whether open-source local can reach acceptable Mandarin female companion-voice quality — without runtime integration and without fixing the canonical voice identity.

## 2. 前提与转向 / Premise and Pivot

Doc 68 已关闭 CosyVoice-300M-SFT 内建音色 inventory（`中文女` 被 Owner 听感淘汰），因此预置音色路线已死，可行路径是 zero-shot 克隆或少量微调。Doc 69 当时倾向"云/API 听感 benchmark 优先、本地开源并行"。本文记录一个明确转向：在 Owner 经费约束下，云/API 多候选横评（Doc 69 / 71 / 72 / 73 / 74 线）暂被 deprioritized，下一步资源集中到 OPC 本地开源路线。

Doc 68 closed the CosyVoice-300M-SFT built-in speaker inventory (`中文女` rejected by Owner listening), so the preset-speaker route is dead and the viable path is zero-shot cloning or light fine-tuning. Doc 69 previously leaned toward "cloud/API listening benchmark first, local open-source in parallel." This document records an explicit pivot: under the Owner budget constraint, the multi-candidate cloud/API benchmark line (Doc 69 / 71 / 72 / 73 / 74) is deprioritized, and the next step concentrates resources on the OPC-local open-source route.

JOI baseline voice 目标不变：普通话中文女性，gentle / soft / presence-first，避免播音腔、客服腔、机械腔、性感化、夸张表演与越界亲密感。

The JOI baseline voice target is unchanged: a Mandarin Chinese female voice that is gentle / soft / presence-first, avoiding announcer tone, customer-service tone, machine-like tone, sexualization, exaggerated acting, and boundary-crossing intimacy.

## 3. 范围 / Scope

本 WP 仅做 OPC 本地双模型 zero-shot 推理 smoke 与 Owner 主观 A/B。它复用既有 `/data/joi-voice-lab` 环境、复用 Doc 72 安全文本集、复用 Doc 60（05E）听感 rubric。产物（WAV / 指标 JSON）只留 OPC，repo 只落 markdown 指标记录。

This WP only performs an OPC-local dual-model zero-shot inference smoke and an Owner subjective A/B. It reuses the existing `/data/joi-voice-lab` environment, the Doc 72 safe text set, and the Doc 60 (05E) listening rubric. Artifacts (WAVs / metric JSON) stay on the OPC; only a markdown metrics record lands in the repo.

## 4. 非目标 / Non-goals / Out-of-scope

不微调、不训练、不接入 runtime（`src/providers/**`）、不下载真实人声数据集、不定 JOI canonical 音色、不做云/API 调用、不引入 npm 依赖、不改 runtime contract / endpoint / schema / WebSocket。

No fine-tuning, no training, no runtime integration (`src/providers/**`), no real-voice dataset download, no fixing of the JOI canonical voice identity, no cloud/API calls, no npm dependency, and no changes to runtime contract / endpoint / schema / WebSocket.

## 5. 候选集与选型理由 / Candidate Set and Selection Rationale

经 2026-06-01 联网核对，按 JOI 实时陪伴场景（低延迟可流式 + 中文情感自然 + 许可证干净 + 已在/易上 OPC）加权，锁定两路并排除 IndexTTS2。

Verified online on 2026-06-01 and weighted for the JOI real-time companion scenario (low-latency streaming + natural Mandarin emotion + clean license + already on / easy to bring to OPC), two routes are locked and IndexTTS2 is excluded.

| 模型 / Model | 角色 / Role | 关键理由 / Key reason | License |
| --- | --- | --- | --- |
| CosyVoice2-0.5B | 主路线 / Primary | 中文：中文情感自然度高 + 原生流式 ~150ms + 与 05D 同族环境最低摩擦。<br>English: high Mandarin emotional naturalness + native streaming ~150ms + lowest friction with the 05D same-family environment. | Apache-2.0 |
| GPT-SoVITS (v2) | 对照 / Comparison | 中文：中文音质最强项之一 + 5 秒参考即可克隆 + 后续可轻量微调锁人格音色。<br>English: among the strongest for Mandarin timbre fidelity + clones from ~5s reference + supports later light fine-tuning to lock a persona voice. | code MIT；pretrained 组件多来源需逐项核 / code MIT; pretrained components multi-source, verify per component |
| IndexTTS2 | 排除 / Excluded | 中文：无流式（自回归，实时对话体验差）+ Apache-2.0 附带额外限制，与 license 洁癖冲突；仅留作质量天花板参照。<br>English: no streaming (autoregressive, poor for real-time dialogue) + Apache-2.0 with additional restrictions conflicting with the license posture; kept only as a quality-ceiling reference. | Apache-2.0 (+restrictions) |

## 6. 决策点 / Decision Points

| 决策 / Decision | 内容 / Content | 状态 / Status |
| --- | --- | --- |
| D-1 | 参考音色来源 / Reference voice source | 已确认 / Confirmed：smoke 用模型自带 demo 中文女声参考（两模型同一段），标注"一次性、技术验证用、非 JOI canonical 音色"；canonical 身份延后到独立治理 WP（配合 Doc 70），首选 A 获授权真人配音 / 兜底 B 设计合成 / 不用 C 开放数据集克隆。 |
| D-2 | 授权下载 CosyVoice2 + GPT-SoVITS（HF 源逐组件核 license）/ Authorize HF download with per-component license verification | 建议 ✓ / Recommended（下载由独立 Win11 / Codex 任务执行）。 |
| D-3 | 本 WP 是否微调 / Fine-tune in this WP | 建议否 / Recommended no；仅 zero-shot 推理；微调留后续 WP。 |
| D-4 | 模型范围 / Model scope | CosyVoice2 + GPT-SoVITS v2；IndexTTS2 排除。 |
| D-5 | 产物处置 / Artifact handling | OPC-only；MTRS 仅指标无音频 / metrics only, no audio。 |

## 7. 模型供给路径 / Model Supply Path

OPC 对 HuggingFace 超时、对 ModelScope HTTP 200，但 ModelScope 许多模型 license 字段为空（05D 已踩过）。因此模型由 Win11 / Codex 从 HF 官方源下载并逐组件核验 license，再经已配置的"本地 → HIMO-KL-JOI → OPC" depot 路径推送到 `/data/joi-voice-lab/models/`（Doc 61 runbook + 2026-05-31 model depot transfer smoke 已验证）。

The OPC times out to HuggingFace but returns HTTP 200 to ModelScope, yet many ModelScope models have empty license fields (already hit in 05D). Therefore models are downloaded by Win11 / Codex from official HF sources with per-component license verification, then pushed through the configured "local → HIMO-KL-JOI → OPC" depot path into `/data/joi-voice-lab/models/` (validated by the Doc 61 runbook and the 2026-05-31 model depot transfer smoke).

| 组件 / Component | HF 官方源 / Official HF source | License |
| --- | --- | --- |
| CosyVoice2-0.5B | `FunAudioLLM/CosyVoice2-0.5B` | Apache-2.0 |
| CosyVoice-ttsfrd | `FunAudioLLM/CosyVoice-ttsfrd` | Apache-2.0（资源 / resource） |
| GPT-SoVITS 代码 / code | `RVC-Boss/GPT-SoVITS` (GitHub) | MIT |
| GPT-SoVITS v2 pretrained | `lj1995/GPT-SoVITS`（`chinese-hubert-base` / `chinese-roberta-wwm-ext-large` / `gsv-v2final-pretrained`）+ `G2PWModel` | 逐组件回源核验 / verify per upstream component |

## 8. 执行步骤 / Procedure（kickoff 后才执行 / executes only after kickoff）

```text
阶段 0  前置检查（只读）：OPC SSH / 4×4090 idle / 磁盘 / 模型已落 /data/joi-voice-lab/models/ / demo 参考可定位
阶段 1  CosyVoice2-0.5B zero-shot：按官方仓校准推理 API（与 300M-SFT 不同）；demo 参考 + Doc 72 文本集 → 5-8 条 WAV；采集 load/latency/RTF
阶段 2  GPT-SoVITS v2：新 env；克隆 RVC-Boss/GPT-SoVITS；放置 v2 pretrained + G2PWModel；同一 demo 参考 + 同一文本集 → 5-8 条 WAV；采集 load/latency/RTF
阶段 3  指标汇总（OPC 本地 json/md，不入 Git）
阶段 4  Owner A/B 盲听：套 Doc 60（05E）rubric（自然度 / 柔和度 / 情感贴合 / 可懂度 / 一致性 1-5）
阶段 5  归档 1 份 MTRS eval record（仅指标 + 主观分 + 红线自核 + R1-R10 脱敏；无音频）
阶段 6  产物处置：权重留 OPC 供下一轮；清理 tmp；repo 回到仅 Walla WEM untracked
```

技术风险（执行前验证）：CosyVoice2 推理 API 与 300M-SFT 不同，可能需不同 repo tag / 依赖；GPT-SoVITS v2 pretrained 多组件，放置结构需对齐仓库期望；CUDA 13.2 + torch 2.3.1+cu121 在 05D 验证可用，GPT-SoVITS 若需特定 torch 另建 env。

Technical risks (to verify before execution): CosyVoice2 inference API differs from 300M-SFT and may need a different repo tag / dependencies; GPT-SoVITS v2 pretrained has multiple components whose placement must match the repo's expectations; CUDA 13.2 + torch 2.3.1+cu121 worked in 05D, and GPT-SoVITS may need a separate env if it requires a specific torch.

## 9. 存储 / 路径 / 产物 / Storage / Paths / Artifacts

模型权重 → `/data/joi-voice-lab/models/<model>/`（OPC）。生成 WAV 与指标 JSON → `/data/joi-voice-lab/outputs/` 与 `/data/joi-voice-lab/evals/`（OPC，不入 Git）。repo 只落 1 份 markdown 指标记录。

Model weights → `/data/joi-voice-lab/models/<model>/` (OPC). Generated WAVs and metric JSON → `/data/joi-voice-lab/outputs/` and `/data/joi-voice-lab/evals/` (OPC, not in Git). Only one markdown metrics record lands in the repo.

## 10. 评估 / Evaluation

复用 Doc 60（05E）主观 rubric，五维 1-5：自然度 / 柔和度 / 情感贴合 / 可懂度 / 一致性；并记录客观 load time / per-utterance latency / RTF。两模型用同一 demo 参考与同一文本集保证 A/B 公平。

Reuse the Doc 60 (05E) subjective rubric on five 1-5 dimensions: naturalness / softness / emotional fit / intelligibility / consistency; and record objective load time / per-utterance latency / RTF. Both models use the same demo reference and the same text set to keep the A/B fair.

## 11. 红线 / Redlines

本 WP 不下载真实人声数据集、不微调、不训练、不接入 runtime、不改 OPC 生产配置、不起容器、不用 Docker、不新增 npm 依赖、不重启 8891 runtime、不发 roadshow signal、不触 camera / mic / sensor、不嵌入 secret / token / key、不触 Walla WEM untracked report、不直接编辑 Google Drive mirror、不把权重 / 音频 / binary 入 Git。

This WP does not download real-voice datasets, does not fine-tune, does not train, does not integrate into runtime, does not change OPC production config, does not start containers, does not use Docker, does not add npm dependencies, does not restart the 8891 runtime, does not send roadshow signals, does not touch camera / mic / sensor, does not embed secrets / tokens / keys, does not touch the Walla WEM untracked report, does not directly edit the Google Drive mirror, and does not commit weights / audio / binaries into Git.

当前 WP 已触碰的表面：仅本 plan 文档与配套 governance bookkeeping（`Docs/DOC_MANIFEST.json` / `WORKING_ON.md` / `CHANGELOG.md`）。OPC 推理、模型下载与 runtime 接入均未在本 plan 中执行。

Surfaces touched by the current WP: only this plan document and the accompanying governance bookkeeping (`Docs/DOC_MANIFEST.json` / `WORKING_ON.md` / `CHANGELOG.md`). OPC inference, model download, and runtime integration are not executed in this plan.

## 12. Decision Class 与 DEC Assessment

本文是 docs-only Plan-only Memo，不是 DEC，不授权实现。模型下载由独立 Win11 任务执行；OPC 推理 smoke 的执行需 Owner kickoff（仍非 DEC，因为不接入 runtime、不改 contract、不引依赖到 `src/**`）。未来若把某条 TTS 路线接入 runtime（新 provider / 新依赖 / 新 endpoint）则需独立新 DEC。

This is a docs-only Plan-only Memo, not a DEC, and does not authorize implementation. Model download is executed by a separate Win11 task; executing the OPC inference smoke requires Owner kickoff (still not a DEC, since it does not integrate into runtime, change contracts, or add dependencies to `src/**`). Wiring any TTS route into runtime in future (new provider / new dependency / new endpoint) would require a new standalone DEC.

## 13. 后续 WP / Follow-up WPs

- `WP-VOICE-OPC-CLONE-SMOKE-01`（本 plan 的执行）：Owner kickoff 后在 OPC 跑双路 A/B。/ The execution of this plan: run the dual-route A/B on the OPC after Owner kickoff.
- `WP-VOICE-IDENTITY-GOVERNANCE-CANONICAL-01`（建议 / proposed，DEC 性质待评）：smoke 出 go 后定 JOI canonical 音色身份，首选 A 真人配音 / 兜底 B 设计合成。/ After a go from the smoke, decide the JOI canonical voice identity, preferring A licensed voice talent, with B designed-synthetic as fallback.
- `WP-VOICE-OPC-FINETUNE-LOCK-01`（建议 / proposed）：若选 GPT-SoVITS 路线，用授权参考做轻量微调锁人格音色。/ If the GPT-SoVITS route is chosen, light fine-tune with a licensed reference to lock the persona voice.
- 未来 runtime 接入需独立新 DEC。/ Future runtime integration requires a new standalone DEC.

## 14. 完成标准 / Acceptance Criteria

本 plan WP 的完成标准：Doc 75 落地 + `DOC_MANIFEST` / `WORKING_ON` / `CHANGELOG` 配套更新 + D-1 已记录 + 候选与红线明确。执行 smoke 的完成标准（后续）：两模型各产 5-8 条 WAV、采集 load/latency/RTF、Owner 完成 A/B 盲听并给出 go/no-go。

Acceptance for this plan WP: Doc 75 lands + `DOC_MANIFEST` / `WORKING_ON` / `CHANGELOG` updated + D-1 recorded + candidates and redlines explicit. Acceptance for executing the smoke (later): both models each produce 5-8 WAVs, load/latency/RTF captured, and the Owner completes A/B blind listening with a go/no-go.

## 15. 风险与开放问题 / Risks and Open Questions

GPT-SoVITS pretrained 子组件 license 多来源（hubert / roberta / G2PWModel / 自训权重），需下载时逐项核验，任一不明标 LICENSE_UNVERIFIED 交 Owner 判定。demo 参考音色仅验证质量天花板，最终 canonical 音色质量需用真实授权参考另测。

GPT-SoVITS pretrained sub-component licenses are multi-source (hubert / roberta / G2PWModel / self-trained weights) and must be verified item by item at download time, marking any unclear one as LICENSE_UNVERIFIED for Owner judgment. The demo reference only validates the quality ceiling; final canonical voice quality must be re-tested with a real licensed reference.

## 16. 非声明 / Non-claims

本文不是 DEC；不接入 runtime；不定 JOI canonical 音色（smoke 参考是一次性技术验证，非身份决策）；不预授权微调 / 生产部署 / 真实人声采集 / 多 API 横评（云路线已 deprioritized）；产物不入 Git；不触 frozen path；不需 frozen-exception ledger；不触 Walla WEM untracked report（仅在 `git status` 中可见其名）；不直接编辑 Google Drive mirror。

This document is not a DEC; does not integrate into runtime; does not fix the JOI canonical voice identity (the smoke reference is a throwaway technical validation, not an identity decision); does not pre-authorize fine-tuning / production deployment / real-voice capture / multi-API benchmarking (the cloud route is deprioritized); artifacts do not enter Git; does not touch any frozen path; needs no frozen-exception ledger; does not touch the Walla WEM untracked report (only its name is visible in `git status`); and does not directly edit the Google Drive mirror.

## 17. 交叉引用 / Cross-references

- `Docs/59_WP-VOICE-OPC-05D_CosyVoice_SFT_Eval_Record_zh.md` — 首次 OPC TTS smoke（CosyVoice-300M-SFT）。
- `Docs/60_WP-VOICE-OPC-05E_CosyVoice_SFT_Subjective_Listening_Eval_zh.md` — Owner 听感 rubric + `中文女` 否决。
- `Docs/68_CosyVoice_Builtin_Speaker_Inventory_Baseline_Decision_zh.md` — 关闭内建音色 inventory。
- `Docs/69_JOI_Voice_Alt_TTS_Route_Selection_Plan_zh.md` — 原路线选择计划（本文转向其中云优先结论）。
- `Docs/70_JOI_Voice_Identity_Governance_zh.md` — canonical 音色身份治理。
- `Docs/72_JOI_Voice_API_Benchmark_Safe_Text_Set_zh.md` — 复用的安全文本集。
- `Docs/61_Win11_Model_Depot_OPC_Offline_Runtime_Runbook_zh.md` — 模型 depot 推送 runbook。
- `tools/voice-lab/` — readiness / env / eval 模板。
- `Docs/CURRENT_CONTEXT.md` §3 — 12 红线。

## 18. 版本策略 / Versioning

本文是 non-frozen plan-only memo。smoke 执行结果以独立 MTRS eval record 落地，不回写本 plan；canonical 音色决策以后续治理 WP 落地。

This is a non-frozen plan-only memo. Smoke execution results land as a separate MTRS eval record and are not written back into this plan; the canonical voice decision lands via a later governance WP.

文档结束 / End of document.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `OPC-local CosyVoice / GPT-SoVITS clone-smoke plan` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `OPC-local CosyVoice / GPT-SoVITS clone-smoke plan`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：OPC local clone smoke 是隔离 benchmark 计划，权重、音频与 raw metrics 不进 Git，且不代表 voice identity、runtime 接入或 public-use 授权。

The stable meaning of this document is that the OPC local clone smoke is an isolated benchmark plan; weights, audio, and raw metrics stay out of Git, and the plan does not authorize voice identity, runtime integration, or public use.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续必须继续区分 synthetic/demo reference evaluation、canonical voice governance 与 runtime integration。

Follow-up work must keep synthetic/demo-reference evaluation, canonical voice governance, and runtime integration separate.
