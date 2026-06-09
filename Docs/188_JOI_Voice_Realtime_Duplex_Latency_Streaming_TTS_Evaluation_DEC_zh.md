# Doc 188 — JOI 语音实时双工延迟·流式/分段 TTS 评估 DEC

# Doc 188 — JOI Voice Realtime Duplex Latency · Streaming / Segmented TTS Evaluation DEC

> 文档类型：决策评估 DEC（DEC-129;dev-only;docs-only 评估;不实现流式 TTS;不授权实现)。
> Document type: decision evaluation DEC (DEC-129; dev-only; docs-only evaluation; implements no streaming TTS; authorizes no implementation).

---

## 1. 标题 / Title

`WP-VOICE-REALTIME-DUPLEX-LATENCY-STREAMING-TTS-EVALUATION-DEC`（DEC-129;`STAGE-VOICE-OWNER-LIVE-BARGE-IN-FIX-AND-STREAMING-TTS-EVAL` 的 Sub-WP 4)。评估在现场 barge-in 修复之后,如何降低 TTS 主导的时延。

`WP-VOICE-REALTIME-DUPLEX-LATENCY-STREAMING-TTS-EVALUATION-DEC` (DEC-129; Sub-WP 4 of `STAGE-VOICE-OWNER-LIVE-BARGE-IN-FIX-AND-STREAMING-TTS-EVAL`). Evaluates how to reduce TTS-dominant latency after the live barge-in fix.

本 WP 仅评估,不实现流式 TTS。
This WP only evaluates; it does not implement streaming TTS.

---

## 2. 状态 / Status

`EVALUATION_ONLY_OPTION_B_PREFERRED_FUTURE_PENDING_OWNER_BARGE_IN_VERIFY`

- 评估完成,推荐**未来方向 Option B(首句/短句分段 TTS)**,但**暂不授权实现**:须先 Owner 现场验证 barge-in 通过(当前 `LIVE_BARGE_IN_STRUCTURAL_PASS_OWNER_VERIFY_PENDING`)。
- Evaluation complete; recommends **Option B (first-sentence / short-clause segmented TTS) as the future direction**, but **does not authorize implementation yet**: it requires the Owner to first verify live barge-in (currently `LIVE_BARGE_IN_STRUCTURAL_PASS_OWNER_VERIFY_PENDING`).

---

## 3. 背景与问题 / Context & Problem

- 来自 `Docs/185` 的实测:服务端 ASR→LLM→TTS 单轮中位 ~5065ms,TTS(CosyVoice3) 占 ~69%、LLM ~19%、ASR ~7%。
- `Docs/184` Owner 现场:延迟仍高 + 现场 barge-in 失败;`Docs/186/187`:barge-in 结构修复已落地(7/7 冒烟),Owner 现场验证待办。
- Owner 决策:先修 barge-in(已做),再以 docs-only DEC 评估降时延策略(本 DEC)。
- From `Docs/185`: server-side ASR→LLM→TTS median ~5065ms, with TTS (CosyVoice3) ~69%, LLM ~19%, ASR ~7%.
- `Docs/184` Owner live: latency still high + live barge-in failed; `Docs/186/187`: the barge-in structural fix landed (7/7 smoke), Owner live verification pending.
- **Problem / 问题**：TTS 必须等 LLM 完整回复后整段合成,合成时延随输出长度近线性增长 → 首音字节时间(TTFA)高,是 Owner 感知延迟主因;须在不破坏冻结运行时/情感连续性/barge-in 的前提下评估降低 TTFA。
- **Problem**: TTS must wait for the full LLM reply then synthesize the whole sentence, with synthesis time growing ~linearly with length → high time-to-first-audio (TTFA), the main driver of Owner-perceived latency; we must evaluate how to cut TTFA without breaking the frozen runtime / emotional continuity / barge-in.

---

## 4. 当前基线 / Current baseline

| 阶段 / Stage | 中位 / median | 占比 / share |
| --- | --- | --- |
| TTS（CosyVoice3，全句） | ~3500 ms | ~69% |
| LLM（gpt-4o-mini） | ~950 ms | ~19% |
| ASR（SenseVoice） | ~350 ms | ~7% |
| 服务端总计 / server total | ~5065 ms | 100% |

- 关键问题:TTS 必须等 LLM 完整回复后再整段合成,且合成时延随输出长度近线性增长 → 首音字节时间(TTFA)高。
- Key issue: TTS waits for the full LLM reply then synthesizes the whole sentence, and synthesis time grows ~linearly with length → high time-to-first-audio (TTFA).

---

## 5. 方案评估 / Options

| 选项 / Option | 描述 / Description | 评估 / Assessment |
| --- | --- | --- |
| A | 维持现状全句 CosyVoice3,不改 | 拒绝:TTFA 不降,Owner 体验不改善 / rejected: no TTFA gain |
| B | **首句/短句分段 TTS**:LLM 先给短首句,TTS 队列播放段1 同时生成段2 | **推荐未来方向**:TTFA 可由 ~3.5s 降到 ~1.5–2s,改动可控、复用 CosyVoice3 / preferred future |
| C | 流式 LLM + 句界 TTS 队列 | 强但复杂:需流式 LLM + 句界切分 + 队列;作为 B 之后的进阶 / strong but complex, follow-on to B |
| D | 快/慢双道:先放低时延短确认音,CosyVoice3 完整回复随后 | 可选补充:改善"响应感"但引入双道协调与情感连续性风险 / optional complement |
| E | 为 dev loop 接入更低时延 TTS 后端 | 留作 backend 备选:需另评 voice identity 一致性(Doc 70) / backend alt, needs identity eval |
| F | 仅拓扑优化 | 不足:TTS 推理为主,拓扑(隧道 <3ms)非瓶颈 / insufficient |
| G | 在 Owner 现场验证 barge-in 通过前不动 | **当前采纳的前置门**:先 Owner 验证再实现 B / adopted gate before B |

---

## 6. DEC 必答 / DEC must answer

- **下一步选哪个 / Which option next**：前置门 Option G(等 Owner 现场验证 barge-in)→ 通过后 Option B(首句/短句分段 TTS);C 作为 B 的进阶,D/E 作为可选补充。
  Gate Option G (await Owner barge-in verification) → then Option B; C as a follow-on, D/E optional complements.
- **实现前须满足什么 / What must be true before implementation**：(1) Owner 现场验证 barge-in 通过(`LIVE_BARGE_IN_PASS_OWNER_VERIFIED`);(2) Owner 显式授权实现;(3) 一份 docs-only 实现计划 WP。
  (1) Owner verifies live barge-in; (2) explicit Owner authorization; (3) a docs-only implementation-plan WP.
- **是否需要改冻结路径 / Frozen path changes**：Option B 的目标是**尽量不改冻结运行时**——分段在 dev-only 客户端播放队列 + provider 调用层组织;若必须改 `src/orchestrator/**`/`src/duplex/**` 或 TTS provider 契约,则 HARD STOP 申请 frozen-exception DEC。
  Option B aims to **avoid frozen-runtime changes**; if it must touch the frozen orchestrator/duplex or the TTS provider contract, HARD STOP for a frozen-exception DEC.
- **是否需要改 provider 接口 / Provider interface changes**：Option B 不强制;若走 provider 级分段(段流式返回)则需,届时单独 DEC。
  Not required for B; if provider-level segmentation is chosen, a separate DEC is needed.
- **是否需要新客户端播放队列语义 / New client playback queue semantics**：是。需 dev-only 顺序播放队列(段1→段2…),含 enqueue/clear/cancel。
  Yes — a dev-only sequential playback queue (segment1→segment2…) with enqueue/clear/cancel.
- **barge-in 如何取消已排队段 / How barge-in cancels queued segments**：复用本阶段 `evaluateLiveBargeIn` commit → 清空播放队列(取消未播段)+ 停当前段 + 记 `playback_stop{owner_live_barge_in}`,即 barge-in 对"队列"而非单文件生效。
  Reuse this stage's `evaluateLiveBargeIn` commit → clear the queue (cancel pending segments) + stop the current segment + log the stop reason; barge-in acts on the queue, not a single file.
- **情感连续性如何保持 / Emotional continuity**：分段须按句界/短句切分(不在词中断),段间 prosody 由 CosyVoice3 同 speaker/同参数保持;避免过短碎片造成顿挫;必要时段1 用完整短句而非半句。
  Segment at sentence/short-clause boundaries (never mid-word), keep the same speaker/params across segments, avoid over-short fragments; if needed make segment 1 a complete short clause.
- **段 N 失败的回退 / Fallback if segment N fails**：段失败 → 停止后续段 + 回退到"整句 CosyVoice3 重合成该段及之后"或纯文本回退(DEC-119 既有失败回退),绝不静默丢字。
  On segment failure → stop following segments + fall back to whole-sentence re-synthesis or the existing text fallback (DEC-119); never silently drop content.
- **目标时延 / Target latency**：TTFA(停止说话→首段可播)由当前 ~5s 降到 **≤ 2s**(段1 短句 TTS ~1.5–2s + ASR/LLM 已 ~1.3s,需流式/提前触发);整轮总时长不必降,但"开始出声"显著提前。
  Target TTFA ≤ 2s (segment-1 short-clause TTS ~1.5–2s); the full-turn duration need not drop, but time-to-first-audio drops sharply.
- **需要什么证据 / Evidence required**：实现计划须含分段切分规则、队列语义、barge-in 取消、失败回退、TTFA 实测(用本阶段 latency instrumentation 的 `tts_audio_uri_received`→`playback_start`)、情感连续性 Owner 听感判定。
  The plan must include segmentation rules, queue semantics, barge-in cancellation, failure fallback, measured TTFA (via this stage's latency instrumentation), and an Owner listening verdict on emotional continuity.

---

## 7. 决策 / Decision

- 采纳前置门 **Option G**,推荐未来方向 **Option B**;**本 DEC 不授权实现**。
- Adopt gate **Option G**, recommend future direction **Option B**; **this DEC authorizes no implementation**.
- 在 Owner 现场验证 barge-in 通过且 Owner 显式授权前,Option B/C/D/E 均为 future work。
- Until the Owner verifies live barge-in and explicitly authorizes, Options B/C/D/E remain future work.

---

## 8. 覆盖 / 运行时 / 产品就绪 / Coverage / runtime / product readiness

- 不改 registry、不改任何 runtime 标志(40 条 `audition_pass` 仍 not_authorized/no/false/false)、不启用产品播放、不声明产品/Unity 就绪。
- Changes no registry, changes no runtime flag (the 40 `audition_pass` remain not_authorized/no/false/false), enables no product playback, claims no product/Unity readiness.

---

## 9. 红线 / Redlines

- docs-only DEC;不实现流式/句级 TTS;不实现代码;不改 `src/**`/`tests/**`/`public/**`(本 WP);不改冻结路径/WS schema/provider 接口;不启用 production 播放;不设 `runtime_ready`/`runtime_enabled`/`client_visible`;不开 micro-response 播放;不动 registry;不提交音频/模型/二进制;不触 Walla WEM;不编辑 Google Drive 镜像。
- docs-only DEC; implements no streaming/sentence-level TTS; implements no code; changes no `src/**`/`tests/**`/`public/**` (this WP); changes no frozen path / WS schema / provider interface; enables no production playback; sets no runtime flags; enables no micro-response playback; mutates no registry; commits no audio/model/binary; Walla WEM untouched; Google Drive mirror not edited.

---

## 10. 非声明 / Non-claims

- 未实现任何分段/流式 TTS(仅评估);未授权实现;未改 runtime 标志;未声明产品/Unity 就绪;未声明 barge-in 已 Owner 现场验证。DEC 不是实现。
- Implemented no segmented/streaming TTS (evaluation only); authorized no implementation; changed no runtime flag; claimed no product/Unity readiness; claimed no Owner-verified live barge-in. A DEC is not an implementation.

---

## 11. Follow-up gates / 后续门

1. Owner 现场验证 barge-in → 升级 `LIVE_BARGE_IN_PASS_OWNER_VERIFIED`(Doc 187 §7 步骤)。
2. 若 Owner 授权:`WP-VOICE-REALTIME-DUPLEX-SEGMENTED-TTS-IMPLEMENTATION-PLAN`(docs-only 计划)。
3. 再:`WP-VOICE-REALTIME-DUPLEX-SEGMENTED-TTS-CORE-IMPLEMENT`(仅非冻结面)+ smoke + 评审。

---

## 12. 验收标准 / Acceptance Criteria

- DEC-129 + 本 Doc 188(bilingual 中文先行)落地,baseline `91e0005`;评估 A–G 全;必答 10 项齐;采纳 Option G 门 + 推荐 Option B 未来;不授权实现写明;`docs:check-bilingual`(Doc 188 干净)、manifest parse、`git diff --check`、`after:verify` 全绿;audio/binary guard clean;registry 未触。
- DEC-129 + this Doc 188 land on baseline `91e0005`; Options A–G evaluated; all 10 must-answers present; gate Option G + preferred Option B stated; no-implementation-authorization stated; validations green.

---

## 13. Lifecycle / 生命周期

- docs-only DEC landing,改动范围 `DECISION_LOG.md` + `Docs/188_...` + `Docs/DOC_MANIFEST.json` + `CHANGELOG.md` + `WORKING_ON.md`;不触 `src/**`/`tests/**`/`public/**`/registry/frozen 核心;实现须等 Owner 现场验证 + 显式授权 + 实现计划 WP。
- docs-only DEC landing, scope `DECISION_LOG.md` + `Docs/188_...` + manifest + CHANGELOG + WORKING_ON; touches no code/registry/frozen core; implementation awaits Owner verification + explicit authorization + a plan WP.

---

## 14. 参考 / References

- `Docs/185`(延迟分解)、`Docs/184`(Owner 现场判定)、`Docs/186`(barge-in 计划)、`Docs/187`(barge-in 冒烟)、`Docs/70`(voice identity governance)。
- DEC-128、DEC-127、DEC-119、DEC-115、DEC-111。
- 基线 / Baseline：`91e0005`。
